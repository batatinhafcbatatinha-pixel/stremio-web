# Performance notes

## 2026-12-16 — production bundle and service worker precache

Builds on the earlier pass in a301b4c0 (screens loaded on demand, lazy
translations, woff2 font, HTML splash, wasm prefetch), which is not redone here.

| Metric | Before | After |
| --- | --- | --- |
| `main.js` (minified) | 1,569,915 B | 1,447,860 B (-7.8%) |
| `main.js` (gzip -9) | 454,938 B | 443,600 B (-2.5%) |
| `route-*.js` total | 959,735 B | 800,275 B (-16.6%) |
| All JS except translations | 12,623,639 B | 12,372,198 B |
| Service worker precache on first visit | 172 files, 28.8 MiB | 73 files, 10.9 MiB (11,401,495 B) |

### What changed

1. **TypeScript compiled to ES modules for webpack.** `tsconfig.json` uses
   `module: nodenext`, so ts-loader emitted `require()` for every `.ts`/`.tsx`
   file. That disabled tree shaking and module concatenation for all TypeScript.
   `webpack.config.js` now overrides `module: esnext` / `moduleResolution: bundler`
   for ts-loader only (tsc, eslint and jest still use the tsconfig as is).
   `useFacebookLogin.ts` assigned `module.exports` inside an ES module, which
   webpack turns into a runtime throw; it now uses `export default` (two callers
   updated). The build output was checked to contain no other `__webpack_require__.hmd` (harmony module decorator).
2. **Smaller install-time precache.** Workbox precached every emitted file:
   all 50 translation chunks (8.5 MB, only one is ever used), the ASS subtitle
   renderer (8.5 MB, only for `.ass` subtitles; now a named `libass` chunk) and
   46 iOS launch images (1.3 MB). These are excluded from the precache; a
   `CacheFirst` runtime route (`lazy-scripts`) caches any hashed script on first
   use, so the chosen language still works offline after one visit.

### Method

- `npx webpack --mode production --json=stats.json` before and after; sizes from
  the emitted files and `gzip -9c main.js | wc -c`. Per-package attribution was
  done from `main.js.map` (source-map-js). Sizes are deterministic, so one build
  each.
- Precache size: summed the sizes of every `url` in `build/service-worker.js`.
- Verification: `jest` (58 suites, 289 tests pass), `tsc --noEmit`, eslint on
  the touched folders. The built app was served locally and driven with headless
  Chrome over CDP through `/`, `/intro`, `/discover`, `/library`, `/addons`,
  `/settings`, `/search`, `/calendar`: every screen rendered, no exceptions; the
  service worker activated with 73 precached entries and, after a reload,
  `lazy-scripts` held `i18n-pt-BR-json.js`.

### Not changed, and why

- **Babel targets / helpers.** No browserslist, so preset-env compiles to ES5 and
  inlines helpers per module (~30 copies of `_typeof` in `main.js`). Raising
  targets could break older TVs (Tizen, webOS Chrome 94); deduplicating helpers
  needs a new dev dependency (`@babel/plugin-transform-runtime`) for a modest gain.
- **`@stremio/stremio-icons` (~178 KB of `main.js`)**: icons are looked up by
  name at runtime, so they cannot be tree-shaken without changing upstream code.
- **`stremio/components` barrel**: `App.js` and others `require()` the whole
  barrel, so components used only by lazy routes stay in `main.js`. Fixing it
  means touching many upstream files.
- **English translation (155 KB) in `main.js`**: it is the fallback language and
  must be available synchronously.
- Startup/parse time on real TVs and phones was not measured here.
