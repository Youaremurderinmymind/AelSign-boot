#!/bin/sh
# Builds bin/aelsign-aarch64 and writes its checksum into minis/install.sh.
set -eu
root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
cd "$root"

if [ ! -f SideInstaller/rust-core/vendor/idevice/Cargo.toml ]; then
  git submodule update --init SideInstaller
fi

if ! rustup target list --installed 2>/dev/null | grep -qx aarch64-unknown-linux-musl; then
  rustup target add aarch64-unknown-linux-musl
fi

cd minis
cargo build --release --target aarch64-unknown-linux-musl --bin aelsign
cd "$root"
cp minis/target/aarch64-unknown-linux-musl/release/aelsign minis/bin/aelsign-aarch64
sh tools/update-checksum.sh
echo "built minis/bin/aelsign-aarch64"
