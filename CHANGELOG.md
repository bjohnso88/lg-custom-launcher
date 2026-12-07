# Changelog

## Unreleased

- Auto-updater for the TV: checks GitHub Releases at boot and every 6 hours, verifies the checksum and installs newer versions on its own (`scripts/install-updater.sh`, `docs/auto-update.md`).
- Every merge to `main` now publishes a release automatically.

## 0.0.1

- Project scaffold: Vite + React + TypeScript app targeting webOS 5 (Chromium 68), packaged as an `.ipk` with ares-cli.
- Config schema v1 (tiles with `launchApp` / `switchInput` actions; `clock` / `weather` / `feed` widgets; theme; layout) with on-screen validation errors.
- D-pad / magic-remote focus engine.
- "Hello world" screen for checking install, focus, luna calls and config loading on the TV.
- Deploy, config-install and autostart scripts; CI and release workflows.
