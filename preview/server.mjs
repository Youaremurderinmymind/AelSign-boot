// Serves AelSign's page with a scripted run, so the UI can be opened without
// an iPhone. Same protocol as src/web.rs: GET /events (server-sent events),
// POST /answer, POST /stop. Questions auto-answer after a few seconds.
//
//   node preview/server.mjs [port]
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const PAGE = readFileSync(join(here, "../minis/src/web.html"), "utf8");
const PORT = Number(process.argv[2] || process.env.PORT || 8788);

// ---------------------------------------------------------------- the run

let nextId = 0;
const history = [];
const listeners = new Set();
let pending = null; // { id, resolve }
let stopped = false;

function emit(event) {
  const e = { ...event, at: Date.now() };
  if (e.t === "ask") e.id = ++nextId;
  history.push(e);
  const line = `id: ${history.length}\ndata: ${JSON.stringify(e)}\n\n`;
  for (const res of listeners) res.write(line);
  return e;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function ask(payload, fallback, autoMs = 9000) {
  return new Promise((resolve) => {
    const e = emit({ t: "ask", ...payload });
    pending = { id: e.id, resolve };
    setTimeout(() => {
      if (pending && pending.id === e.id) {
        pending = null;
        emit({ t: "answered", id: e.id });
        resolve(fallback);
      }
    }, autoMs);
  });
}
function answered(body) {
  if (!pending || pending.id !== body.id) return false;
  const { id, resolve } = pending;
  pending = null;
  emit({ t: "answered", id });
  resolve(body);
  return true;
}

async function run() {
  emit({ t: "header", version: "0.22.0",
    tagline: "Installs SideInstaller on this iPhone, signed with your own Apple ID.",
    note: "Keep Minis open until AelSign is done: iOS pauses it in the background." });
  emit({ t: "plan", steps: ["Check", "Pairing", "Connect", "Apple ID", "Sign", "Install", "Handover"] });
  await sleep(900);

  emit({ t: "step", n: 1, title: "Checking this iPhone" });
  await sleep(1200);
  emit({ t: "ok", text: "iPhone 17,2 · iOS 27.1 · Developer Mode on" });
  emit({ t: "ok", text: "LocalDevVPN is connected (10.7.0.1)" });
  await sleep(900);
  emit({ t: "done", summary: "Ready to pair" });

  emit({ t: "step", n: 2, title: "Pairing with this iPhone" });
  emit({ t: "pin", code: "418502", title: "Pairing code",
    note: "Settings › Privacy & Security › Developer Mode › Pair with AelSign" });
  const go = await ask({
    kind: "ready", question: "Pair this iPhone with AelSign",
    steps: ["Open Settings › Privacy & Security › Developer Mode",
            "Scroll to the bottom and tap Pair with AelSign",
            "Enter your passcode, then the 6-digit code above"],
    notes: ["A player opens over Minis meanwhile: leave it open while you are in Settings."],
    button: "Start pairing",
  }, { go: true });
  emit({ t: "pin_end" });
  if (go.cancel) return fail("Pairing was cancelled.");
  emit({ t: "status", text: "Waiting for Settings to finish pairing" });
  await sleep(2200);
  emit({ t: "ok", text: "Paired; the pairing file is saved" });
  emit({ t: "done", summary: "Paired" });

  emit({ t: "step", n: 3, title: "Connecting over the tunnel" });
  emit({ t: "warn", text: "The pairing service was on port 54666, not 49152" });
  for (let i = 0; i <= 11; i++) {
    emit({ t: "progress", label: "Downloading SideInstaller", done: i * 950000, total: 11400000, bytes: true });
    await sleep(260);
  }
  emit({ t: "progress_end" });
  emit({ t: "ok", text: "Tunnel up; installation_proxy answered" });
  emit({ t: "done", summary: "Tunnel up" });

  emit({ t: "step", n: 4, title: "Signing in to Apple" });
  const email = await ask({ kind: "text", question: "Apple ID email", label: "Email", placeholder: "you@example.com" }, { value: "you@example.com" });
  if (email.cancel) return fail("Sign-in was cancelled.");
  const pass = await ask({ kind: "secret", question: "Apple ID password", label: "Password" }, { value: "hunter2" });
  if (pass.cancel) return fail("Sign-in was cancelled.");
  const code = await ask({ kind: "code", question: "Enter the verification code", label: "6-digit code",
    hints: [{ text: "Sent to your trusted devices" }, { text: "It can take a minute to arrive", warning: true }],
    more: true }, { value: "123456" });
  if (code.cancel) return fail("Sign-in was cancelled.");
  emit({ t: "ok", text: "Signed in to Apple as you@example.com" });
  emit({ t: "done", summary: "Signed in" });

  emit({ t: "step", n: 5, title: "Preparing the signature" });
  const team = await ask({ kind: "choose", question: "Which developer team signs SideInstaller?",
    options: ["Personal Team — free, renews in 7 days", "Ael Dev — paid, lasts a year"] }, { index: 0 });
  if (team.cancel) return fail("Signing was cancelled.");
  emit({ t: "ok", text: "Certificate ready; App ID registered" });
  for (let i = 0; i <= 10; i++) {
    emit({ t: "progress", label: "Signing SideInstaller", done: i, total: 10 });
    await sleep(180);
  }
  emit({ t: "progress_end" });
  emit({ t: "done", summary: "Signed for Personal Team" });

  emit({ t: "step", n: 6, title: "Installing SideInstaller" });
  for (let i = 0; i <= 14; i++) {
    emit({ t: "progress", label: "Installing SideInstaller", done: i, total: 14 });
    await sleep(200);
  }
  emit({ t: "progress_end" });
  emit({ t: "ok", text: "Installed; the icon is on your Home Screen" });
  emit({ t: "done", summary: "Installed" });

  emit({ t: "step", n: 7, title: "Handing over" });
  await sleep(900);
  emit({ t: "ok", text: "Pairing file written into SideInstaller's container" });
  emit({ t: "done", summary: "Handover done" });
  emit({ t: "link", label: "Open SideInstaller", url: "sideinstaller://" });
  await sleep(500);
  emit({ t: "finish", title: "AelSign is done", took: "1:12",
    paragraphs: ["SideInstaller is installed. Open it and trust your Apple ID in Settings › General › VPN & Device Management.",
      "Free accounts last 7 days; SideInstaller renews itself from then on."] });
  emit({ t: "end" });
}

function fail(advice) {
  emit({ t: "failure", took: "0:31", advice, cause: "demo: stopped in the preview run" });
  emit({ t: "end" });
}

// ---------------------------------------------------------------- the server

function readBody(req) {
  return new Promise((resolve) => {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => resolve(body));
  });
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, "http://127.0.0.1");

  if (req.method === "GET" && (url.pathname === "/" || url.pathname === "/index.html")) {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store",
      "Content-Security-Policy": "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; img-src data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'" });
    return res.end(PAGE);
  }

  if (req.method === "GET" && url.pathname === "/events") {
    res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-store", Connection: "keep-alive" });
    res.write("retry: 1000\n\n");
    for (let i = 0; i < history.length; i++) {
      if (stopped && history[i].t === "end") continue;
      res.write(`id: ${i + 1}\ndata: ${JSON.stringify(history[i])}\n\n`);
    }
    listeners.add(res);
    const ping = setInterval(() => res.write(`event: ping\ndata: ${JSON.stringify({ at: Date.now() })}\n\n`), 5000);
    req.on("close", () => { clearInterval(ping); listeners.delete(res); });
    return;
  }

  if (req.method === "POST" && url.pathname === "/answer") {
    const body = JSON.parse((await readBody(req)) || "{}");
    const ok = answered(body);
    res.writeHead(ok ? 204 : 409);
    return res.end();
  }

  if (req.method === "POST" && url.pathname === "/stop") {
    stopped = true;
    if (pending) { const p = pending; pending = null; emit({ t: "answered", id: p.id }); p.resolve({ cancel: true }); }
    emit({ t: "end" });
    res.writeHead(204);
    return res.end();
  }

  res.writeHead(404);
  res.end();
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`AelSign preview: http://127.0.0.1:${PORT}/`);
  run();
});
