---
title: Home screen layout and focus
type: subsystem
created: 2026-12-09
updated: 2026-12-09
sources:
  - code: src/launcher/Launcher.tsx
  - code: src/launcher/sections.ts
  - code: src/launcher/recent.ts
  - code: src/nav/FocusProvider.tsx
  - code: src/theme/default.css
verified_at: de441ac
---

# Home screen layout and focus

The home screen is a widget area above a vertical stack of **tile sections**, with an
optional scoreboard bar pinned along the bottom. `src/launcher/Launcher.tsx:130` builds the section
list in a fixed order:

1. **Favorites** — tile ids listed in `config.favorites`, in config order.
2. **Recent** — tiles ordered by last launch, newest first.
3. **Groups** — everything else, grouped by each tile's `group` field.

A tile can appear in more than one section, so a bare tile id is not unique on screen.
Each section therefore namespaces its focus ids with a prefix (`tile-`, `fav-`,
`recent-`), defined once in `src/launcher/sections.ts:8-10` and used nowhere else by literal.

See [[tile-actions]] for what happens when one is selected, and
[`config.md`](../config.md) for the config fields.

## Favorites and Recent

A favorite is **moved**, not copied: `src/launcher/Launcher.tsx:119` filters favorites out of the
group rows so they are not drawn twice.

Recent is derived from `localStorage`, written on every launch by
`recordRecent` (`src/launcher/recent.ts:25`) and capped at 30 entries. It is filtered against the
favorites (`src/launcher/Launcher.tsx:121`) and so asks for extra ids up front
(`src/launcher/Launcher.tsx:116`) to avoid coming back short.

> ⚠️ Favorites are the tiles that get launched the most, so without that filter the
> Recent row renders as a near-copy of the Favorites row directly above it — the same
> four or five tiles, costing a full 180px row to show nothing new.

`useRecentTileIds` (`src/launcher/Launcher.tsx:63`) re-reads storage on `visibilitychange` and
`focus`, not only on mount.

> ⚠️ The launcher is **not** torn down when the TV switches to another app — it keeps
> running in the background. Without those listeners the Recent row would still show
> whatever it held when the app first started, and would never reorder.

## Startup focus

`startupFocusId` (`src/launcher/sections.ts:48`) resolves which focus id holds focus on open, and
`src/App.tsx` passes the result to `FocusProvider` as `initialId`. It returns the configured
`startup.focusTileId` **with the prefix of whichever section that tile renders in**, else
the first grid tile, else the first favorite.

> ⚠️ Never build the startup id as `` `tile-${id}` ``. When that tile is a favorite it
> renders as `fav-<id>` and the `tile-` id does not exist, so focus silently falls
> through to the fallback below.

> ⚠️ `startupFocusId` must never return a `recent-` id. When `initialId` names something
> unregistered, `src/nav/FocusProvider.tsx:79` falls back to *the first element registered*, and
> Favorites and Recent register before the grid. Since Recent is ordered by use, that
> fallback makes the opening focus land on a different tile every time the TV is used.
> This was a real bug — see [[recent-row-focus]].

## The vertical budget

On a 1080p panel the tile area is far smaller than it looks. Measured in a real render
at 1920x1080 with the default config:

| | px |
|---|---|
| Screen | 1080 |
| Safe margins (`--safe`, top and bottom) | 128 |
| Widget area (clock + weather) | 195 |
| Scoreboard bar (`--bar-h`) | 210 |
| **Left for tiles** | **~530** |

A single-row section costs ~180px, so roughly **three rows** are visible before the
user has to scroll.

> ⚠️ Every group gets its own heading and its own grid, so a group holding one tile
> costs the same ~180px as a group holding six. Three single-tile groups once spent
> 570px — more than the entire visible area — to show three tiles. When grouping, prefer
> few full groups over many thin ones, and remember that pinning a group's headline tile
> into Favorites is what leaves the orphan behind.

Section chrome is deliberately cheap for this reason (`src/theme/default.css:94-103`); treat a
larger heading or margin there as spending tiles, not whitespace.

`--safe: 64px` (`src/theme/default.css:22`) is what keeps content clear of TV overscan.
