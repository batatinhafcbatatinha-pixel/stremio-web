# Stremio Extensions

Extensions are small JavaScript programs that add features to the app itself.
They are **not add-ons**: an add-on only gives the app content (catalogs, streams,
subtitles); an extension uses parts of the app (the player, the screen) through
an API, and only the parts the user allowed.

Install: **Settings → Integrations → Extensions**, paste the link to the
`extension.json` (or to its folder) and approve the permissions it asks for.

## Files

`extension.json`

```json
{
    "id": "my.extension",
    "name": "My extension",
    "version": "1.0.0",
    "description": "What it does, in one line.",
    "main": "extension.js",
    "permissions": ["player.read", "ui.notify"]
}
```

- `id`: letters, digits, `.`, `_`, `-` (2–64). Installing the same id again is an update.
- `main`: the script, relative to the `extension.json` (or an absolute http(s) URL).
- The script is downloaded at install/update time and kept; it never changes
  behind the user's back. An update that asks for new permissions is approved again.

## Isolation

Each extension runs in its own `<iframe sandbox="allow-scripts">`: an opaque
origin with no access to the app, the account, the library, cookies, storage or
other extensions. The only way out is the `stremio` API below, and the app
checks every call against the permissions the user granted. Without the
`network` permission the page's Content-Security-Policy also blocks `fetch`,
`XMLHttpRequest` and WebSockets.

## Permissions

| Permission | Gives |
|---|---|
| `player.read` | `stremio.player.getState()`; events `time`, `state`, `ended` |
| `player.control` | `play()`, `pause()`, `seek(seconds)` |
| `metadata.read` | `stremio.meta.current()`; event `change` |
| `ui.notify` | `stremio.ui.toast(title, message)` (at most one every 3 s) |
| `ui.buttons` | `stremio.ui.addButton({ label }, onClick)` (up to 3, shown in the player) |
| `subtitles.add` | `stremio.subtitles.add({ url, lang, label })` |
| `network` | `fetch` and friends to any site |

## API

Every call returns a Promise; a call without its permission (or with nothing
playing) rejects with an error that says why. Times are in seconds.

```js
await stremio.player.getState();      // { time, duration, paused }
await stremio.player.seek(90);
stremio.player.on('time', ({ time, duration }) => {});   // about once a second
stremio.player.on('state', ({ paused }) => {});
stremio.player.on('ended', () => {});

await stremio.meta.current();         // { id, type, name, videoId, season, episode } or null
stremio.meta.on('change', (meta) => {});

stremio.ui.toast('Title', 'Message');
const button = await stremio.ui.addButton({ label: 'Skip' }, () => {});
button.remove();

stremio.subtitles.add({ url: 'https://…/file.srt', lang: 'por', label: 'My subtitle' });
```

`stremio.player.on` / `stremio.meta.on` return a function that stops listening.

## Example

[`docs/extensions/examples/pular-abertura`](extensions/examples/pular-abertura):
a "Pular 85 s" button in the player.
