# The shipped binary

`aelsign-aarch64` is upstream siboot's static Alpine build with AelSign's page
written into the slot its page came from: the loader from `tools/pack-page.mjs`,
which gunzips back to `minis/src/web.html` byte for byte in the browser. The
program itself is uncompiled upstream code, so the terminal still says "siboot"
and its live screen keeps the old colours; only the page in Minis is AelSign.

Rebuild properly (recommended, Rust 1.85+):

    sh tools/build.sh

That compiles the renamed crate for `aarch64-unknown-linux-musl`, writes
`bin/aelsign-aarch64` and stamps its checksum into `install.sh`. Until then the
patched binary is what `install.sh` serves, with its checksum already set.

To regenerate the patched binary from a fresh upstream download:

    node tools/pack-page.mjs
    node tools/patch-binary.mjs /path/to/upstream-siboot bin/aelsign-aarch64
    sh tools/update-checksum.sh
