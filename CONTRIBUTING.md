# Contributing

Thanks for helping! Bug reports, TV compatibility reports, docs fixes and code are all welcome.

## Dev loop

```sh
npm install
npm run dev        # desktop preview with mocked luna calls (arrow keys + Enter = remote)
npm test           # unit tests (vitest)
npm run lint
npm run deploy     # build + install + launch on your TV (see docs/install.md)
```

## Ground rules

- **Target Chromium 68** (webOS 5). The build down-levels syntax, but runtime APIs newer than Chrome 68 need a polyfill in `src/polyfills.ts`. CI fails if the bundle uses syntax newer than ES2019.
- **No ES modules at runtime.** webOS loads the app from `file://`, so the build emits one classic script (see `vite.config.ts`). Don't add code that relies on dynamic `import()` or `fetch()` of local files.
- **Surface errors.** If something fails (bad config, luna call refused, feed down), show it on screen. Never leave a blank screen.
- **Everything visual goes through CSS variables** in `src/theme/default.css`.
- All TV system calls go through `src/platform/luna.ts`. Add a matching mock in `luna.mock.ts` so desktop dev keeps working.

## Adding a widget or tile action

1. Add its definition to `src/config/schema.json` (as a branch of the `widget` or action `oneOf`) and its type to `src/config/types.ts`.
2. Add a test case to `src/config/validate.test.ts` and an example to `examples/config.full.json`.
3. Implement it (widgets: `src/widgets/`, actions: `src/tiles/actions.ts`) and register it.
4. Document it in `docs/config.md`.

## Pull requests

- Keep PRs focused, and say what you tested and on which TV (or "desktop only").
- CI must pass (lint, tests, `.ipk` build).

## Releases (maintainers)

Every merge to `main` (except docs-only changes) publishes a release: the Release workflow builds the `.ipk`, versions it `MAJOR.MINOR.<run number>` and attaches it with a SHA256SUMS file. TVs with the [auto-updater](docs/auto-update.md) install it on their own. To start a new minor version, bump `version` in `package.json` (for example to `0.1.0`) and update `CHANGELOG.md`.

## Code of conduct

Be kind and assume good intent. See [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).
