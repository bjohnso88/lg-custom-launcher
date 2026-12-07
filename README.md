# lg-custom-launcher

A clean, config-driven home screen for **rooted LG webOS TVs**. Install one `.ipk`, drop in a `config.json`, and get your own launcher: tiles that open apps or switch HDMI inputs, plus a widget strip (clock, weather, your own JSON feeds). It can start automatically when the TV boots.

> **Status: early development (v0.0.x).** Right now the app is a "hello world" that proves install, remote navigation, luna calls and config loading on the TV. The real launcher UI is next. See the [roadmap](#roadmap).

![Hello world build, desktop preview](docs/screenshots/hello-world-desktop.png)

<!-- TODO: replace with photos from a real TV once the launcher UI lands -->

## Requirements

- An LG TV running webOS, **rooted** (for example with [RootMyTV](https://rootmy.tv) or another current method for your firmware) with **[Homebrew Channel](https://github.com/webosbrew/webos-homebrew-channel)** installed and its root SSH server enabled.
- Developed and tested on an **LG CX (webOS 5.x)**. Other models: see the [compatibility table](docs/compatibility.md). Reports are welcome.

Not rooted? This app needs root for input switching, reading your config file and autostart. It won't do much on a stock TV.

## Install

1. Download the latest `.ipk` from [Releases](../../releases).
2. Install it with **one** of:
   - **ares-cli** (from a computer): `ares-install -d <your-tv> io.github.bjohnso88.lgcustomlauncher_<version>_all.ipk`
   - **SSH**: copy the file to the TV, then run
     ```sh
     scp lg-custom-launcher.ipk root@<tv-ip>:/tmp/
     ssh root@<tv-ip> "luna-send -n 1 'luna://com.webos.appInstallService/dev/install' '{\"id\":\"io.github.bjohnso88.lgcustomlauncher\",\"ipkUrl\":\"/tmp/lg-custom-launcher.ipk\",\"subscribe\":false}'"
     ```
3. Open **Custom Launcher** from the TV's app list.

Full walkthrough, including setting up ares-cli on macOS: [docs/install.md](docs/install.md).

## Automatic updates

Install the auto-updater once and the TV keeps itself up to date: every merge to `main` publishes a release, and the TV installs it at boot or within 6 hours.

```sh
sh scripts/install-updater.sh <tv-ip>
```

Details, including the token needed while the repo is private: [docs/auto-update.md](docs/auto-update.md).

## Configure

Put your config at **`/home/root/.lg-custom-launcher/config.json`** on the TV. That folder survives app updates.

```sh
sh scripts/install-config.sh <tv-ip> my-config.json
```

```jsonc
{
  "$schema": "https://raw.githubusercontent.com/bjohnso88/lg-custom-launcher/main/src/config/schema.json",
  "version": 1,
  "tiles": [
    { "id": "youtube", "label": "YouTube", "action": { "type": "launchApp", "appId": "youtube.leanback.v4" } },
    { "id": "ps5", "label": "PS5", "action": { "type": "switchInput", "input": "HDMI_2" } }
  ],
  "widgets": [
    { "type": "clock" },
    { "type": "weather", "lat": 44.98, "lon": -93.27, "units": "imperial" }
  ]
}
```

With the `$schema` line, editors like VS Code autocomplete and check the file as you type. If the file has a mistake, the TV shows exactly what's wrong instead of a blank screen. Full reference: [docs/config.md](docs/config.md). Examples: [`examples/`](examples).

**Finding app IDs:** `ssh root@<tv-ip> "luna-send -n 1 luna://com.webos.applicationManager/listApps '{}'" | grep '"id"'`

## Theming

Everything visual is a CSS variable (`--bg`, `--surface`, `--accent`, `--radius`, `--tile-w`, …; full list in [`src/theme/default.css`](src/theme/default.css)). Override any of them from the config:

```json
"theme": { "preset": "dark", "vars": { "--accent": "#9ece6a" }, "background": "#000" }
```

## Start on boot

See [docs/autostart.md](docs/autostart.md). Short version: `sh scripts/install-autostart.sh <tv-ip>`.

**Known limitation:** the remote's **Home** button still opens LG's own home bar. The launcher opens at boot and you can pin it as your first app, but taking over the Home button isn't solved yet.

## Roadmap

- [x] Repo, build to `.ipk`, CI, releases
- [x] Auto-updater: TVs install new releases on their own
- [x] Config schema + validation with on-screen errors
- [x] D-pad / magic-remote focus engine
- [ ] Launcher UI: tile grid + widget area
- [ ] Tile actions: launch app, switch HDMI input
- [ ] Widgets: clock, weather (Open-Meteo), custom JSON feed
- [ ] Autostart verified on a cold boot
- [ ] In-app app-ID browser
- [ ] Research: Home button takeover

## Contributing

PRs and TV compatibility reports are very welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE). Not affiliated with LG Electronics. "LG" and "webOS" are trademarks of their owners. Rooting a TV can void its warranty; you do it at your own risk.
