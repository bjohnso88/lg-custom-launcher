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

### Actions

| `type` | Fields | What it does |
| --- | --- | --- |
| `launchApp` | `appId`, optional `params` | Opens the app. |
| `switchInput` | `input`: `HDMI_1`…`HDMI_4` | Switches to that HDMI input. |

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

**Feed example:** for a response like `{"data": {"items": [{"title": "…", "score": 3}]}}`, use `"itemsPath": "data.items"` and `"template": "{title} ({score})"`. The URL must allow cross-origin requests from the TV.
