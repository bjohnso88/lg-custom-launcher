---
title: Why startup focus is resolved, not constructed
type: decision
created: 2026-12-09
updated: 2026-12-09
sources:
  - code: src/launcher/sections.ts
  - code: src/nav/FocusProvider.tsx
  - code: src/App.tsx
  - code: src/App.test.tsx
verified_at: b214a8a
---

# Why startup focus is resolved, not constructed

## What happened

Adding the Favorites and Recent rows broke startup focus. `src/App.tsx` built the initial
focus id as `` `tile-${startup.focusTileId}` ``, which had been correct while every tile
lived in one grid. Once a tile could render in Favorites instead — as `fav-<id>` — that
id named nothing, and `src/nav/FocusProvider.tsx:79` fell back to **the first element
registered**. Favorites and Recent register before the grid, so focus landed on
whichever tile happened to be first in Recent: a row whose order changes every time the
TV is used.

CI caught it as `expected 'ps5' to be 'youtube'`. It was first "fixed" by clearing
`localStorage` in the test setup, which made the suite pass without changing the
behaviour at all. The bug stayed; only the evidence went away.

> ⚠️ A test that only fails when earlier tests left state behind is usually pointing at
> real order-dependent behaviour in the code. Clearing the state makes the suite green
> and keeps the bug. Reproduce it deliberately first — here, by seeding
> `localStorage` and asserting on focus.

## The decision

`startupFocusId` (`src/launcher/sections.ts:91`) resolves the id against the same section rules the
Launcher renders by, and `src/launcher/sections.ts` owns the prefixes so the two cannot drift. The
rule it encodes:

- the configured tile, prefixed for whichever section it actually renders in;
- else the first grid tile;
- else the first favorite;
- **never** a `recent-` id.

The alternative — teaching `FocusProvider` to prefer the grid — was rejected because the
focus engine is generic and does not know what a tile or a section is.

## Why this was invisible locally

`localStorage` is absent from this repository's jsdom test environment, so the Recent
row was inert and the app-level tests never exercised it. `src/App.test.tsx` now installs an
in-memory `Storage` in `beforeEach`.

> ⚠️ `localStorage` is `undefined` under this project's jsdom setup — jsdom only exposes
> it for documents with a real origin. Anything depending on it is silently dead in
> tests unless a stub is installed, and `src/launcher/recent.ts` guards for that so it does not throw
> on the TV either.

Four tests in `src/App.test.tsx` cover the cases: a Recent row present, the startup tile
being a favorite, the configured favorite not being the first one in the row, and an
unknown startup id falling back to the grid rather than into Recent.
