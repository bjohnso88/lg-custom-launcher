# lg-custom-launcher

A config-driven home screen for a rooted LG webOS TV. Vite + React + TypeScript, built
to a single classic IIFE bundle and loaded from `file://` on the TV.

## docs

`docs/` is a wiki maintained by an LLM. Page format, which page to update, and the
`/docs-sync` workflow all live in [`docs/CLAUDE.md`](docs/CLAUDE.md).
Start at [`docs/index.md`](docs/index.md).

The wiki is in **grow mode**: it covers the areas worked in so far. When you finish work
in an area no page covers, add one.

## Gotchas worth knowing before you start

- **The build target is Chromium 68** (webOS 5). No optional chaining in output, no
  `gap` on flexbox, no `aspect-ratio`. See [[compatibility]].
- **Case-insensitive filesystems.** A component file and a data file that differ only in
  case (`Sports.tsx` / `sports.ts`) collide on macOS and break `tsc`, `vite build` and
  the React tests, while Linux CI stays green. Do not reintroduce that pattern.
- **`localStorage` is `undefined`** in this project's jsdom test setup, so anything using
  it is silently inert in tests unless stubbed. See [[recent-row-focus]].

## Commands

```sh
npm test          # vitest
npm run build     # tsc --noEmit + vite build + stage
npm run package   # build + ares-package -> out/
npm run dev       # dev server; R reloads config, I toggles the info panel
```
