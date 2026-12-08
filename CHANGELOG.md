# Changelog

## Unreleased

- Launcher UI: tile grid from `config.json` (columns, colors, icons with a letter fallback, startup focus) and a widget area on top, on the left, or hidden.
- Tile actions: open an app, or switch HDMI input via the TV's input apps.
- Widgets: clock, weather (Open-Meteo, no API key), and custom JSON feeds; they keep the last good data if a refresh fails.
- Red button reloads the config, blue button shows an info panel; config mistakes get a readable error screen with a reload button.
- Fixed: layout no longer relies on flexbox `gap`, which webOS 5's Chromium 68 doesn't support.
- Desktop preview can load any config with `?config=`.

- Auto-updater for the TV: checks GitHub Releases at boot and every 6 hours, verifies the checksum and installs newer versions on its own (`scripts/install-updater.sh`, `docs/auto-update.md`).
- Every merge to `main` now publishes a release automatically.

## 0.0.1

- Project scaffold: Vite + React + TypeScript app targeting webOS 5 (Chromium 68), packaged as an `.ipk` with ares-cli.
- Config schema v1 (tiles with `launchApp` / `switchInput` actions; `clock` / `weather` / `feed` widgets; theme; layout) with on-screen validation errors.
- D-pad / magic-remote focus engine.
- "Hello world" screen for checking install, focus, luna calls and config loading on the TV.
- Deploy, config-install and autostart scripts; CI and release workflows.
