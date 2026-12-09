---
title: config.json reference
type: reference
created: 2026-12-07
updated: 2026-12-09
sources:
  - code: src/config/schema.json
  - code: src/config/default.json
  - code: examples/config.full.json
verified_at: de441ac
---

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
| `theme` | no | `vars` (CSS variable overrides), `background` (color or image URL). The launcher is always dark; `"preset": "dark"` is still accepted so older configs load. |
| `layout` | no | `columns` (1–12, default 6), `widgetArea` (`top` / `left` / `none`, default `top`). |
| `startup` | no | `focusTileId`: which tile has focus when the launcher opens. |
| `favorites` | no | Tile ids to pin to a Favorites row above the grid. |
| `recent` | no | `show` (true), `max` (6), `title` (`"Recent"`). |

## Tiles

```json
{ "id": "netflix", "label": "Netflix", "icon": "https://…/netflix.png", "color": "#221f1f",
  "action": { "type": "launchApp", "appId": "netflix" } }
```

`id` must be unique (letters, numbers, `-`, `_`). `icon` and `color` are optional.

- **Logos come for free.** A tile with no `icon` shows the logo of the app it opens, taken from the app installed on the TV, on that app's own brand color. HDMI tiles use the TV's input icon. If an app's logo can't be read directly, the launcher reads it as root through Homebrew Channel. A tile whose app has no logo shows the label's first letter.
- **`icon`** (optional, to use your own image instead): an image URL, an absolute path on the TV, or a path relative to the config folder (`"icons/netflix.png"` means `/home/root/.lg-custom-launcher/icons/netflix.png`). If it can't load, the app's own logo is used, then the first letter.
- **`color`** (optional): overrides the app's brand color behind the tile.
- **`color`**: the tile's background, any CSS color.

`startup.focusTileId` picks the tile that has focus when the launcher opens. If it doesn't match a tile, the first tile of the grid gets focus — never a tile from the Recent row, whose order changes as you use the TV.

## Rows: favorites, recent and groups

Tiles are drawn as a stack of labelled rows, in this order: **Favorites**, **Recent**, then one row per group.

```json
"favorites": ["xbox", "youtube", "netflix"],
"recent": { "show": true, "max": 6 },
"tiles": [
  { "id": "xbox", "label": "Xbox", "group": "System", "action": { "type": "switchInput", "input": "HDMI_1" } },
  { "id": "hulu", "label": "Hulu", "group": "Watch",  "action": { "type": "launchApp", "appId": "hulu" } }
]
```

- **`favorites`**: tile ids, in the order you want them. Every id must name a real tile or the config is rejected. A favorite is *moved* out of its group row, not copied, so it is never drawn twice.
- **`recent`**: a row of the tiles you launched most recently, newest first. Favorites are left out of it — they are already pinned one row up. Set `"show": false` to turn the row off and get that screen space back.
- **`group`** (per tile): the row a tile belongs to. Rows appear in the order their first tile appears in `tiles`. Tiles with no `group` form one unlabelled row.

**Space is the real constraint.** On a 1080p TV the widget area and the scoreboard bar leave roughly 530px for tiles — about three rows before you have to scroll. A row costs the same whether it holds one tile or six, so a group of one wastes a whole row. Prefer a few full groups, and remember that pinning a group's main tile into `favorites` can leave the rest of that group behind as an orphan.

### Actions

| `type` | Fields | What it does |
| --- | --- | --- |
| `launchApp` | `appId`, optional `params` | Opens the app. |
| `switchInput` | `input`: `HDMI_1`…`HDMI_4` | Switches to that HDMI input (opens the TV's own `com.webos.app.hdmiN` input app). When the TV reports nothing plugged into that port, the tile turns gray with an ✕ (checked every 15 seconds). It still works, so a console in standby can wake up. |
| `openUrl` | `url` (`http://` or `https://`) | Opens a web page full screen in the TV's browser, such as a dashboard. Back on the remote returns to the launcher. |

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
| `sports` | `leagues` (required), `teams`, `display` (`box` / `bar`), `title` (`"Scores"`), `maxGames`, `refreshMin` (2). Live scores from ESPN's public scoreboard, no API key. |

### Sports scores

```json
{ "type": "sports", "leagues": ["nfl", "nhl", "nba"], "teams": ["Vikings", "Capitals", "Wild", "Timberwolves"], "display": "bar" }
```

- `leagues`: any of `nfl`, `ncaaf`, `nba`, `wnba`, `ncaab`, `mlb`, `nhl`, `mls`, `epl`.
- `teams`: optional. Only games with these teams, most important first, by name (`"Vikings"`) or abbreviation (`"KC"`). Names are safer, since abbreviations repeat across leagues (`MIN` is the Vikings, Wild, Timberwolves and Twins). Leave it out for every game.
- `display`: `"box"` (default) sits in the widget area like the others. `"bar"` is a tall scoreboard across the bottom of the screen: one card per game with team logos and scores. It scrolls slowly when there are more games than fit. Change its height with the `--bar-h` theme variable.
- Games show live first (red dot and outline), then upcoming, then finished. Within each group, games follow the order of your `teams` list.

Weather, feeds and scores refresh every `refreshMin` minutes. If a refresh fails, the widget keeps showing the last good data.

**Feed example:** for a response like `{"data": {"items": [{"title": "…", "score": 3}]}}`, use `"itemsPath": "data.items"` and `"template": "{title} ({score})"`. The URL must allow cross-origin requests from the TV.

## Trying a config without a TV

`npm run dev`, then open the printed URL with `?config=` pointing at a config file the dev server can serve, for example `http://localhost:5173/?config=/examples/config.full.json`. In a desktop browser, `R` reloads the config and `I` toggles the info panel (the red and blue buttons on the TV). App launches and input switches are mocked and logged to the console.
