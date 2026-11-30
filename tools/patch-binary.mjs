// Puts AelSign's page into an upstream siboot static build, without compiling.
//
// The upstream binary embeds its page as one 30019-byte string. This replaces
// those bytes with the loader from tools/pack-page.mjs (gzip + base64, which
// decompresses back to minis/src/web.html byte for byte) and pads the rest of
// the slot with spaces. The binary still reports "siboot" in the terminal until
// it is rebuilt from source.
//
//   node tools/pack-page.mjs
//   node tools/patch-binary.mjs <upstream-binary> minis/bin/aelsign-aarch64
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";

const [src, out] = process.argv.slice(2);
if (!src || !out) {
  console.error("usage: node tools/patch-binary.mjs <upstream-binary> <output>");
  process.exit(1);
}
const binary = readFileSync(src);
const page = readFileSync(new URL("../preview/web.embedded.html", import.meta.url));
const start = binary.indexOf("<!doctype html>");
const end = binary.indexOf("</html>", start) + "</html>".length;
if (start < 0 || end < start) throw new Error("no embedded page in " + src);
const slot = end - start;
if (page.length > slot) throw new Error(`page is ${page.length} bytes, slot is ${slot}`);
const patched = Buffer.concat([binary.subarray(0, start), page, Buffer.alloc(slot - page.length, 0x20), binary.subarray(end)]);
writeFileSync(out, patched, { mode: 0o755 });
console.log("slot", slot, "page", page.length, "sha256", createHash("sha256").update(patched).digest("hex"));
