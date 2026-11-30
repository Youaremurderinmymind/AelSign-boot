#!/bin/sh
# Builds AelSign on this iPhone's iSH, with the Rust 1.100 toolchain unpacked
# to /opt/rust-edge (Alpine edge packages) and cargo from rustup. iSH has no
# init to swap, so the toolchain is driven directly here instead of by rustup.
#
# Run it after a fresh start of the app (iSH leaks memory and caches nothing):
#   nohup sh tools/build-here.sh > /tmp/aelsign-build.log 2>&1 &
set -eu
root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)

RUSTC=/opt/rust-edge/usr/bin/rustc
CARGO=/root/.rustup/toolchains/stable-aarch64-unknown-linux-musl/bin/cargo
[ -x "$RUSTC" ] || { echo "no rustc at $RUSTC" >&2; exit 1; }
[ -x "$CARGO" ] || { echo "no cargo at $CARGO" >&2; exit 1; }

export LD_LIBRARY_PATH=/opt/rust-edge/usr/lib:/opt/rust-edge/usr/lib/llvm23/lib
export RUSTC
export CARGO_BUILD_JOBS=${CARGO_BUILD_JOBS:-1}
export CARGO_PROFILE_RELEASE_LTO=false
export CARGO_PROFILE_RELEASE_OPT_LEVEL=2
export CARGO_PROFILE_RELEASE_CODEGEN_UNITS=16
export CARGO_PROFILE_RELEASE_INCREMENTAL=false
export CARGO_NET_RETRY=5

echo "rustc: $($RUSTC --version)"
echo "cargo: $($CARGO --version)"
echo "free:  $(grep MemFree /proc/meminfo)"

cd "$root/minis"
"$CARGO" build --release --bin aelsign
cp target/release/aelsign "$root/minis/bin/aelsign-aarch64"
cd "$root"
sh tools/update-checksum.sh
echo "done: $(sha256sum minis/bin/aelsign-aarch64)"
