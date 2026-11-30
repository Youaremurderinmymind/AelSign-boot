// Builds static, self-contained snapshots of AelSign's page for each screen,
// so the page can be previewed without the real run (no loopback needed).
// Run: node preview/build-scenes.mjs
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const page = readFileSync(join(here, "../minis/src/web.html"), "utf8");

const T0 = Date.UTC(2026, 10, 30, 0, 0, 0);
const at = (s) => T0 + s * 1000;
const HEADER = { t: "header", version: "0.22.0", tagline: "Installs SideInstaller on this iPhone, signed with your own Apple ID.",
  note: "Keep Minis open until AelSign is done: iOS pauses it in the background." };
const PLAN = { t: "plan", steps: ["Check", "Pairing", "Connect", "Apple ID", "Sign", "Install", "Handover"] };
const doneStep = (n, title, summary, s) => [
  { t: "step", n, title, at: at(s) },
  { t: "done", summary, at: at(s + 4) },
];

const scenes = {};

scenes.running = [
  HEADER, PLAN,
  ...doneStep(1, "Checking this iPhone", "iPhone 17,2 · iOS 27.1 · Developer Mode on", 0),
  { t: "ok", text: "LocalDevVPN is connected (10.7.0.1)", at: at(3) },
  { t: "step", n: 2, title: "Pairing with this iPhone", at: at(6) },
  { t: "done", summary: "Paired; the pairing file is saved", at: at(9) },
  { t: "step", n: 3, title: "Connecting over the tunnel", at: at(12) },
  { t: "status", text: "Opening the remote service discovery tunnel", at: at(14) },
  { t: "warn", text: "The pairing service was on port 54666, not 49152", at: at(13) },
  { t: "progress", label: "Downloading SideInstaller", done: 7_600_000, total: 11_400_000, bytes: true, at: at(16) },
  { t: "ok", text: "Tunnel up; installation_proxy answered", at: at(18) },
  { t: "detail", text: "rsd handshake 6f2a91c4 · cdtunnel mtu 8192 · afc opened", at: at(18) },
  { t: "detail", text: "GET https://github.com/FrizzleM/SideInstaller/releases/latest → 200", at: at(17) },
];

scenes.pairing = [
  HEADER, PLAN,
  ...doneStep(1, "Checking this iPhone", "iPhone 17,2 · iOS 27.1 · Developer Mode on", 0),
  { t: "step", n: 2, title: "Pairing with this iPhone", at: at(4) },
  { t: "status", text: "Waiting for the code in Settings", at: at(5) },
  { t: "pin", code: "418502", title: "Pairing code", note: "Settings › Privacy & Security › Developer Mode › Pair with AelSign", at: at(6) },
  { t: "ask", id: 1, kind: "ready", question: "Pair this iPhone with AelSign", steps: [
      "Open Settings › Privacy & Security › Developer Mode",
      "Scroll to the bottom and tap Pair with AelSign",
      "Enter your passcode, then the 6-digit code above",
    ], notes: ["A player opens over Minis meanwhile: leave it open while you are in Settings."], button: "Start pairing", at: at(7) },
];

scenes.code = [
  HEADER, PLAN,
  ...doneStep(1, "Checking this iPhone", "iPhone 17,2 · iOS 27.1 · Developer Mode on", 0),
  ...doneStep(2, "Pairing with this iPhone", "Paired; the pairing file is saved", 3),
  ...doneStep(3, "Connecting over the tunnel", "Tunnel up; installation_proxy answered", 7),
  { t: "step", n: 4, title: "Signing in to Apple", at: at(11) },
  { t: "status", text: "Apple sent a verification code", at: at(13) },
  { t: "ask", id: 2, kind: "code", question: "Enter the verification code", label: "6-digit code",
    hints: [{ text: "Sent to your trusted devices", warning: false }, { text: "It can take a minute to arrive", warning: true }],
    more: true, at: at(14) },
];

scenes.choose = [
  HEADER, PLAN,
  ...doneStep(1, "Checking this iPhone", "iPhone 17,2 · iOS 27.1 · Developer Mode on", 0),
  ...doneStep(2, "Pairing with this iPhone", "Paired; the pairing file is saved", 3),
  ...doneStep(3, "Connecting over the tunnel", "Tunnel up; installation_proxy answered", 7),
  ...doneStep(4, "Signing in to Apple", "you@example.com · signed in", 11),
  { t: "step", n: 5, title: "Preparing the signature", at: at(15) },
  { t: "ask", id: 3, kind: "choose", question: "Which developer team signs SideInstaller?", options: [
      "Personal Team — free, renews in 7 days",
      "Ael Dev — paid, lasts a year",
    ], at: at(16) },
];

scenes.done = [
  HEADER, PLAN,
  ...doneStep(1, "Checking this iPhone", "iPhone 17,2 · iOS 27.1 · Developer Mode on", 0),
  ...doneStep(2, "Pairing with this iPhone", "Paired; the pairing file is saved", 4),
  ...doneStep(3, "Connecting over the tunnel", "Tunnel up; installation_proxy answered", 9),
  ...doneStep(4, "Signing in to Apple", "you@example.com · signed in", 14),
  ...doneStep(5, "Preparing the signature", "Signed for Personal Team", 22),
  ...doneStep(6, "Installing SideInstaller", "Installed; the icon is on your Home Screen", 31),
  { t: "step", n: 7, title: "Handing over", at: at(40) },
  { t: "done", summary: "Pairing file written into SideInstaller", at: at(42) },
  { t: "link", label: "Open SideInstaller", url: "sideinstaller://" },
  { t: "finish", title: "AelSign is done", took: "0:46",
    paragraphs: ["SideInstaller is installed. Open it and trust your Apple ID in Settings › General › VPN & Device Management.",
      "Free accounts last 7 days; SideInstaller renews itself from then on."], at: at(46) },
  { t: "end", at: at(47) },
];

scenes.fail = [
  HEADER, PLAN,
  ...doneStep(1, "Checking this iPhone", "iPhone 17,2 · iOS 27.1 · Developer Mode on", 0),
  ...doneStep(2, "Pairing with this iPhone", "Paired; the pairing file is saved", 4),
  ...doneStep(3, "Connecting over the tunnel", "Tunnel up; installation_proxy answered", 9),
  { t: "step", n: 4, title: "Signing in to Apple", at: at(13) },
  { t: "ask", id: 4, kind: "text", question: "Apple ID email", label: "Email", placeholder: "you@example.com", at: at(14) },
  { t: "answered", id: 4, at: at(20) },
  { t: "failure", took: "0:31",
    advice: "Apple turned the sign-in down. Check the password, or sign in once at appleid.apple.com and try again.",
    cause: "isideload: authentication failed (-20101)", at: at(31) },
];

// The stub: replays the events on load, no network.
const stub = (events) => `<script>
window.__AELEVENTS__ = ${JSON.stringify(events)};
(function(){
  class FakeSource {
    constructor(){
      this.listeners = {};
      setTimeout(() => {
        if (this.onopen) this.onopen();
        (async () => {
          for (const e of window.__AELEVENTS__) {
            if (this.onmessage) this.onmessage({ data: JSON.stringify(e) });
            await new Promise(r => setTimeout(r, 40));
          }
        })();
      }, 120);
      setInterval(() => {
        const last = window.__AELEVENTS__[window.__AELEVENTS__.length - 1];
        const ping = { data: JSON.stringify({ at: last && last.at ? last.at : Date.now() }) };
        (this.listeners.ping || []).forEach((f) => f(ping));
      }, 4000);
    }
    addEventListener(type, f){ (this.listeners[type] ||= []).push(f); }
    close(){}
  }
  window.EventSource = FakeSource;
  window.fetch = async () => ({ ok: true, status: 200 });
})();
</script>`;

const outDir = join(here, "scenes");
mkdirSync(outDir, { recursive: true });
for (const [name, events] of Object.entries(scenes)) {
  const html = page.replace("<script>\n(() => {", stub(events) + "\n<script>\n(() => {");
  if (html === page) throw new Error("stub insertion failed");
  writeFileSync(join(outDir, `${name}.html`), html);
  console.log("wrote", `scenes/${name}.html`, events.length, "events");
}
