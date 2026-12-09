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
  - code: src/launcher/availability.ts
  - code: src/platform/keys.ts
verified_at: 430913a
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

A single-row section costs ~162px, so exactly **three rows** fit. The default config
spends all three: Favorites, Watch, System — measured at 531px of content in 531px of
space, with nothing to spare.

Those three rows are why `--tile-w` is 196px and `layout.columns` is 8. At the original
240px/6 columns the eight Watch tiles wrapped onto a second line, pushing the total to
1308px against the same 531px of space: Paramount+ and ESPN were clipped behind the
scoreboard bar and the whole System row sat below the fold, invisible on the TV. Widening
the grid so a group fits on one line is what buys the row back.

> ⚠️ Every group gets its own heading and its own grid, so a group holding one tile
> costs the same ~162px as a group holding eight. Three single-tile groups once spent
> 570px — more than the entire visible area — to show three tiles. When grouping, prefer
> few full groups over many thin ones, and remember that pinning a group's headline tile
> into Favorites is what leaves the orphan behind.

> ⚠️ Adding a tile is never free and the overflow is **silent** — the content simply
> scrolls under the scoreboard bar, so on the dev server everything looks fine while on
> the TV a row is missing. A group crossing `columns` costs a whole extra row. Measure
> after adding tiles: `document.querySelector('.tiles-wrap')` and compare `scrollHeight`
> with `clientHeight`; anything above zero is a row the user cannot see.

Section chrome is deliberately cheap for this reason (`src/theme/default.css:94-103`); treat a
larger heading or margin there as spending tiles, not whitespace.

`--safe: 64px` (`src/theme/default.css:22`) is what keeps content clear of TV overscan.

## Number-key shortcuts

The remote's digit keys fire a tile directly. `shortcutIndexByFocusId` in
`src/launcher/sections.ts` assigns the slots and `useNumberKeyShortcuts` in
`src/launcher/Launcher.tsx` listens for the keys; `keyToShortcutIndex` in
`src/platform/keys.ts` maps key codes 48-57, so **1-9 are the first nine slots and 0 is
the tenth**.

Slots go to Favorites first, then the group rows, in render order — the same order the
eye travels. Each tile that has one shows its digit in the corner, so the mapping needs
no explaining and no documentation to use.

> ⚠️ The Recent row is skipped when assigning slots, and must stay skipped. It reorders
> itself every time something is launched, so if it took part, the digits would quietly
> mean different apps from one day to the next — and pressing "2" out of habit would
> launch whatever happened to float up. Tiles beyond the tenth simply get no digit.

Pressing a digit does the same thing as selecting the tile, including recording it in
Recent, so a number press reorders the Recent row exactly as a click does.

## Tiles that can't do anything

`unavailableReason` in `src/launcher/availability.ts` decides whether a tile is greyed
out, and returns the short reason shown under it when focused:

| Tile | Greyed out when | Reason shown |
| --- | --- | --- |
| `switchInput` | the TV reports nothing on that input | `Nothing connected` |
| `launchApp` | the app is missing from the installed list | `Not installed` |
| `openUrl` | never | — |

A greyed tile is **still selectable**. An HDMI tile wakes a console that is in standby,
and pressing a missing app gives a clearer error than a tile that ignores the remote.

> ⚠️ An empty app list means "assume everything is fine", never "nothing is installed".
> `apps` is empty until `listApps` answers and stays empty if that call fails, so
> treating empty as uninstalled would grey out the entire home screen on every cold
> start, and permanently on a TV where the call is blocked. The guard is the
> `apps.size === 0` check, and a test covers exactly that case.

`openUrl` is never marked, because the browser id is resolved against the installed list
at launch with a fallback — see [[tile-actions]].
