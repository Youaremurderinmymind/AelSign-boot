#!/bin/sh
# Writes the binary's SHA-256 and size into minis/install.sh.
set -eu
root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
bin="$root/minis/bin/aelsign-aarch64"
[ -f "$bin" ] || { echo "no $bin: run tools/build.sh first" >&2; exit 1; }
sum=$(sha256sum "$bin" | cut -d ' ' -f 1)
size=$(wc -c < "$bin" | tr -d ' ')
tmp="$root/minis/install.sh.tmp"
sed -e "s/^SHA256=\"[0-9a-f]*\"/SHA256=\"$sum\"/" \
    -e "s/^SIZE=[0-9]*/SIZE=$size/" \
    "$root/minis/install.sh" > "$tmp"
mv "$tmp" "$root/minis/install.sh"
chmod 755 "$root/minis/install.sh"
echo "SHA256=$sum"
echo "SIZE=$size"
