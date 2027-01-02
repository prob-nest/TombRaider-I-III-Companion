# Tomb Raider I–III Companion

An unofficial dual-screen HUD by **Prob Nest** for Tomb Raider I–III Remastered Starring Lara Croft, using DroidDeck on compatible dual-screen Android handhelds.

[Italiano](README.it.md) · [Build and testing](BUILD.md) · [Changelog](CHANGELOG.md)
<p align="center">
  <img src="docs/tomb-raider-i-iii.png" alt="Tomb Raider I–III Companion on AYN Thor" width="650">
</p>

## Features

- Automatically detects the active chapter and switches between the main menu and gameplay.
- Live health and air bars.
- Current weapon, weapon state and ammunition, including the harpoon gun's loaded rounds and reserve in TR II/III.
- Live small and large medipack counts in all three chapters.
- Flare counts in TR II/III.
- Local 3D inventory icons and title artwork, loaded on demand from your installed copy of the game.
- TR I level statistics: collected items, discovered secrets, defeated enemies and play time. Totals appear only when available; the initial version does not supply reliable totals.
- Italian and English UI. The Android WebView locale is used initially; tap the footer language button to override it or return to automatic selection.

## Compatibility

- **Game:** Steam edition, app ID 2478970, Windows x64 game binaries running through DroidDeck.
- **Test device:** AYN Thor. The current native telemetry comes from the previously tested development builds; support for other devices or game editions has not been established.
- The companion verifies SHA-256 fingerprints of the launcher and the three chapter DLLs before displaying live gameplay values. It intentionally refuses unknown builds.

## Installation

1. Install the game in DroidDeck.
2. Download the `.ddcompanion` file from this repository's release when available, or install the companion through DroidDeck's Companions catalog once listed.
3. In DroidDeck, open the Companions screen and import the file if installing manually. Enable it for the game.
4. Close and restart the game completely.
5. The bottom-screen panel should open automatically. If not, choose Companion in the bottom-screen panel picker.

To disable or uninstall it, turn the companion off in DroidDeck. No manual replacement of the game EXE is needed.

## Troubleshooting and limitations

- If the panel reports an unverified game version, open Diagnostics and retry verification. A Steam update may need a new companion version; please report the supported-build mismatch rather than bypassing the check.
- Unknown or stale values are displayed as `—`; menu and gameplay detection is based on observed state fields and may not recognize every transition.
- The statistics tab is currently available only for TR I.
- If an inventory model is unavailable, the text and counts remain visible.
- The MP5 side orientation and large-medipack view are the newest visual changes; the MP5 requires device confirmation with its actual local model.

## How it works

The companion contains a small, native Windows launcher that starts the original game executable and reads selected memory fields from that game process. Telemetry is sent to DroidDeck at authenticated loopback only. The WebView renders the native data, checks the game versions and loads artwork and models locally. There are no game memory writes, save modifications or external telemetry services in this companion. Enabling the companion changes the launch target through DroidDeck and adds its own launcher file.

This repository does not include Tomb Raider binaries, models, textures, music, or save files. A separate, legitimate game installation is required.

## Credits

Developed by Prob Nest — [YouTube](https://www.youtube.com/@prob-nest).

DDS decoding uses [bcdec](https://github.com/iOrange/bcdec) by Sergii Kudlai; see [third-party notices](THIRD_PARTY_NOTICES.md).

This is an independent fan companion, not an official product of the game developers, publisher or DroidDeck. Tomb Raider and the game assets belong to their respective owners.
