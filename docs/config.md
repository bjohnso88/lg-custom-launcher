# config.json reference

The source of truth is [`src/config/schema.json`](../src/config/schema.json). Add this line to your config and editors will check it as you type:

```json
"$schema": "https://raw.githubusercontent.com/bjohnso88/lg-custom-launcher/main/src/config/schema.json"
```

**Location on the TV:** `/home/root/.lg-custom-launcher/config.json`. If there's no file there, the built-in default config is used. If the file has an error, the launcher lists the problems on screen.

## Top level

| Key | Required | Description |
| --- | --- | --- |
| `version` | yes | Always `1` for now. |
| `tiles` | yes | Array of tiles, in display order. |
| `widgets` | no | Array of widgets for the widget area. |
| `theme` | no | `preset` (`dark` / `light`), `vars` (CSS variable overrides), `background` (color or image URL). |
| `layout` | no | `columns` (1–12, default 6), `widgetArea` (`top` / `left` / `none`, default `top`). |
| `startup` | no | `focusTileId`: which tile has focus when the launcher opens. |

## Tiles

```json
{ "id": "netflix", "label": "Netflix", "icon": "https://…/netflix.png", "color": "#221f1f",
  "action": { "type": "launchApp", "appId": "netflix" } }
```

`id` must be unique (letters, numbers, `-`, `_`). `icon` and `color` are optional.

- **`icon`**: an image URL, an absolute path on the TV, or a path relative to the config folder (`"icons/netflix.png"` means `/home/root/.lg-custom-launcher/icons/netflix.png`). If the image can't load, the tile shows the label's first letter instead.
- **`color`**: the tile's background, any CSS color.

`startup.focusTileId` picks the tile that has focus when the launcher opens. If it doesn't match a tile, the first tile gets focus.

### Actions

| `type` | Fields | What it does |
| --- | --- | --- |
| `launchApp` | `appId`, optional `params` | Opens the app. |
| `switchInput` | `input`: `HDMI_1`…`HDMI_4` | Switches to that HDMI input (opens the TV's own `com.webos.app.hdmiN` input app). |

Some common app IDs: YouTube `youtube.leanback.v4`, Netflix `netflix`, Prime Video `amazon`, Plex `cdp-30`, Homebrew Channel `org.webosbrew.hbchannel`. IDs can differ by region and firmware. List the ones on your TV with:

```sh
ssh root@<tv-ip> "luna-send -n 1 luna://com.webos.applicationManager/listApps '{}'" | grep '"id"'
```

## Widgets

| `type` | Fields (defaults) |
| --- | --- |
| `clock` | `hour12` (true), `showDate` (true) |
| `weather` | `lat`, `lon` (required), `label`, `units` (`imperial`), `refreshMin` (15). Uses [Open-Meteo](https://open-meteo.com), so no API key is needed. |
| `feed` | `title`, `url` (required), `itemsPath` (`""`), `template` (`"{title}"`), `maxItems` (5), `refreshMin` (5) |

Weather and feeds refresh every `refreshMin` minutes. If a refresh fails, the widget keeps showing the last good data.

**Feed example:** for a response like `{"data": {"items": [{"title": "…", "score": 3}]}}`, use `"itemsPath": "data.items"` and `"template": "{title} ({score})"`. The URL must allow cross-origin requests from the TV.

## Trying a config without a TV

`npm run dev`, then open the printed URL with `?config=` pointing at a config file the dev server can serve, for example `http://localhost:5173/?config=/examples/config.full.json`. In a desktop browser, `R` reloads the config and `I` toggles the info panel (the red and blue buttons on the TV). App launches and input switches are mocked and logged to the console.
