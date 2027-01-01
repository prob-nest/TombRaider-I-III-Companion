# Build and test

The native launcher is written in portable Windows C (x86-64) and the UI is HTML/CSS/JavaScript served by the DroidDeck bridge. A lightweight WASM module decodes BC7 DDS textures. The repository includes the prebuilt launcher and decoder used by the companion. Recompilation with Zig 0.13.0 succeeded during release preparation, but the rebuilt files were not byte-identical to the tested binaries. The initial candidate deliberately retains the original tested binaries; the ZIP is deterministic for fixed input files.

## Build from source

Requirements: Zig 0.13.0, Python 3, Node.js (tests), and a C compiler for host-side native tests. Run from the repository root in a terminal:

```sh
zig cc -target x86_64-windows-gnu -O2 -Wall -Wextra -Werror -Wl,--subsystem,windows -s source/probe.c -lws2_32 -luser32 -o game/probnest-tr-probe.exe
zig cc -target wasm32-freestanding -O3 -nostdlib -Wl,--no-entry -Wl,--export-memory source/bc7_wasm.c -o page/bc7.wasm
python3 tools/package.py
```

The Python packer creates a ZIP-format `.ddcompanion` archive in `dist/`, with `companion.json` at its root. It prints its SHA-256 and size for catalog submission. It intentionally excludes local game files, raw research reports, screenshots, and unlisted files. Version and ID are in `companion.json`; keep the ID unchanged between releases.

## Host regression tests

```sh
node source/test-ui.cjs
node source/test-orientation.cjs
for name in context scene inventory medkit-layout flares; do
  cc -std=c11 -O2 "source/test-$name.c" -o "/tmp/tr-companion-test-$name"
  "/tmp/tr-companion-test-$name" || exit 1
done
```

The fixtures for these tests are non-identifying numeric telemetry and synthetic inputs. They contain no game binaries, models, textures or user save data.

Optional integration tests require files from a locally owned compatible game installation. Copy the following into a temporary local fixture directory, matching the test filenames. Do not commit this directory.

- TR II: `GUN_OPTION.TRM`, `HARPOON_OPTION.TRM`, `MEDI_OPTION.TRM`, `BIGMEDI_OPTION.TRM` and corresponding textures `5000.DDS`, `5001.DDS`, `5021.DDS`, `5024.DDS`.
- Title artwork fixtures: `TITLE_EU.DDS` from chapter I and `TITLE_US.DDS` from chapters II/III, locally renamed to `TITLE_US(1).DDS` and `TITLE_US(2).DDS`.

```sh
node source/test-items.cjs /path/to/fixtures
node source/test-art.cjs /path/to/fixtures
```

Hardware test: install the resulting package in DroidDeck and check all three chapters, menu transitions, damage/healing, swimming, ammunition and reload counts, flares, stat visibility, language selection, and uninstall. Host tests do not establish device compatibility.

## Release checklist

- Run tests and validate on a real device.
- Keep package ID and app ID stable.
- Verify package name/version, file list, generated ZIP hash and size.
- Publish the package as a release asset, not a game asset.
- Update the DroidDeck companion catalog entry with its new version, size and SHA-256. Catalog approval is separate from publishing a GitHub release.
