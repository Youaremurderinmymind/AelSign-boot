// Builds the page that goes into the shipped binary. The binary embeds the
// page as a fixed 30019-byte string, and the readable page is bigger than
// that, so this packs the whole page into a small loader: gzip + base64 in an
// inline script, decompressed by the browser (DecompressionStream, Safari
// 16.4+, so every iOS that runs AelSign has it) and written back out with
// document.write. The page that ends up running is byte-for-byte
// minis/src/web.html, relative URLs and all.
//
//   node tools/pack-page.mjs            # writes preview/web.embedded.html
import { readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
const page = readFileSync(join(root, "minis/src/web.html"));
const b64 = gzipSync(page, { level: 9 }).toString("base64");

const loader = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="referrer" content="no-referrer"><title>AelSign</title>
<style>html{background:#05060b;color:#a8aebf;font:15px/1.5 -apple-system,sans-serif}body{margin:0;display:grid;place-items:center;min-height:100dvh}p{padding:0 24px;text-align:center}</style>
</head><body><p id="m">Loading AelSign…</p><script>
(() => {
  const b64 = "${b64}";
  const done = (t) => { document.open(); document.write(t); document.close(); };
  if (!window.DecompressionStream) { document.getElementById("m").textContent = "This iPhone needs iOS 16.4 or newer to show AelSign's page."; return; }
  try {
    const raw = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream("gzip")))
      .text().then(done, (e) => { document.getElementById("m").textContent = "AelSign could not open its page: " + e; });
  } catch (e) { document.getElementById("m").textContent = "AelSign could not open its page: " + e; }
})();
</script></body></html>`;

const bytes = Buffer.byteLength(loader);
writeFileSync(join(root, "preview/web.embedded.html"), loader);
console.log("loader bytes", bytes, "(limit 30019, slack", 30019 - bytes + ")",
  "| page", page.length, "-> gzip", gzipSync(page, { level: 9 }).length);
if (bytes > 30019) process.exit(1);
