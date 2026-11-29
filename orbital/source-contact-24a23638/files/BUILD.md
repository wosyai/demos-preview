# Build the Orbital Wosy engine

This archive contains the complete Wosy engine source, package/export manifest, browser-target linker script and WASI entry point for the versioned Orbital contact-clearance build. It is not the original public build or a substitute for its separate source archive. It does not bundle the Wosy compiler, browser JavaScript, renderer, audio, image/model assets, or third-party binaries. These are not needed to produce the WebAssembly file. The playable page already supplies its browser host and assets. This is a build-only package; use the playable page, not the historical test runner from the manifest, to play.

From the extracted root, point to an installed Wosy compiler and LLVM tools:

```sh
cd orbital
CLANG=clang WASM_LD=wasm-ld wosy build app --profile dev
sha256sum .wosy/artifacts/app/dev/main/main
```

Expected SHA-256:

```
24a23638e51fce903993a113c1974d155521b3840dba1fb634bfbe9081eeabd6
```

The clean Linux rebuild used a Wosy executable SHA-256 `3b15ab82dc47a7315997a103f48dc749bfee3052f44c150817054f0939ba7420`, Clang 18.1.8 and LLD 22.1.8 (LLVM commit `52ed14fcd56afc30f9cccd8ca8ce237c2eef7e04`). A different Wosy or LLVM build can emit different binary bytes; compare the digest before claiming identity. The exact compiler executable is identified, not supplied in this source archive. No asset downloads are performed by the build script.

Apache 2.0 applies to the source, not to third-party art. Credits and existing notices are included under `credits/`; no actual third-party art is redistributed.
