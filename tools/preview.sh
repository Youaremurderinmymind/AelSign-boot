#!/bin/sh
# Serves the page with a scripted run, so it can be opened in a browser.
#   sh tools/preview.sh [port]
set -eu
root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
port=${1:-8788}
exec node "$root/preview/server.mjs" "$port"
