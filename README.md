**English** | [Português (Brasil)](README.pt-BR.md)

# Stremio Web (fork)

A fork of [stremio-web](https://github.com/Stremio/stremio-web). It started as a Samsung TV app and still leans that way, but it runs in any browser too. This page only covers what is different from the original.

The same features also exist in the [TV app](https://github.com/batatinhafcbatatinha-pixel/stremio-tv), the [Android app](https://github.com/batatinhafcbatatinha-pixel/stremio-mobile) and the [native PC app](https://github.com/batatinhafcbatatinha-pixel/stremio-native).

## X-Ray

Pause and you get cards with photo, actor and character for the people in the scene: whoever the subtitles of the last few minutes named. Cast lists come from TVmaze (series, with guest stars) and Wikidata (films). For animation the row turns into the voice cast, and when the audio is Brazilian Portuguese it also shows the Brazilian dub actors, taken from the [Dublagem Wiki](https://dublagem.fandom.com). With [stremio-subgen](https://github.com/batatinhafcbatatinha-pixel/stremio-subgen) on your PC, it also recognizes the faces in the paused frame. The PC, Android, iPhone and recent-TV apps do that by themselves.

![X-Ray on pause, in the TV app](docs/img/xray.jpg)

## Watch party

Open the quick menu, pick Watch together, and send the link. Everyone in the room stays on the same play, pause and position.

With the cinema room turned on, it looks like an Xbox 360 party: the video becomes a movie screen and each person sits in a seat as an avatar, seen from behind. Press Y on the remote or E on the keyboard for the reaction wheel (funny, love it, wow, scared, sad, angry, bored, applause) and your avatar reacts for everyone. You build your avatar in My avatar, piece by piece. It is saved on the device and sent to the room when you join.

![Cinema room with avatars reacting](docs/img/sala-de-cinema.jpg)

![My avatar editor](docs/img/meu-avatar.jpg)

## Seek bar previews

Hover or drag over the seek bar to see the frame at that point. When you seek with the arrow keys or the remote, a strip shows the previous, current and next scenes, like on Netflix. The video waits while you choose: Enter or Space plays from there, a click picks a scene, Esc goes back. With stremio-subgen running, the whole video is turned into sprite sheets in the background, so the strip shows up right away.

![Scene strip while seeking with the remote](docs/img/faixa-de-cenas.jpg)

![Frame preview on hover](docs/img/previa-quadro.jpg)

## Themes

Besides Stremio's six themes, there are Cinema, AMOLED, Shinobi, Código and Vila da Folha (Settings › Interface › Theme). You can also load a theme from a link. The theme is saved to your account, so it follows you to the TV, the PC app, the browser and your phone. To make your own, see [docs/temas.md](docs/temas.md).

Vila da Folha is an animated scene inspired by the village in Naruto: the mountain with the carved faces, the ramen stand, flags in the wind and falling leaves. It follows the clock, with day, sunset and night. On a PC the layers move with the mouse, and a quick mouse movement blows a gust through the leaves.

![Vila da Folha theme, animated](docs/img/vila-da-folha.webp)

| Cinema | AMOLED |
| --- | --- |
| ![Cinema theme](docs/img/tema-cinema.jpg) | ![AMOLED theme](docs/img/tema-amoled.jpg) |
| **Shinobi** | **Código** |
| ![Shinobi theme](docs/img/tema-shinobi.jpg) | ![Código theme](docs/img/tema-codigo.jpg) |

## Everything else

Playback
- Subtitles that stay in sync. Short samples of the video's speech are checked against each subtitle, and only the ones that match are shown, already corrected for delay, 23.976/25 fps and cut differences. Manual delay still works.
- Subtitles made by people, from OpenSubtitles, SubDL, SubSource, Podnapisi, Gestdown and others, and AI subtitles made on your own PC from the file's audio (both through stremio-subgen).
- Brazilian Portuguese gets priority (`pob` and `pt-br` are now recognized). Audio and subtitle language are remembered per series. Subtitles can also be loaded from a file or a link.
- Skip intro, recap and credits, using IntroDB, TheIntroDB or detection from the audio. You can also mark them yourself.
- Speed from 0.25x to 3x, seek steps from 1 to 30 seconds, A-B repeat, frame by frame and custom shortcuts.
- A technical panel with resolution, codecs, bitrate, HDR format, decoding and dropped frames.
- Miniplayer (Shift+P) and picture in picture (P).
- Anime4K shaders in the browser, over WebGL2. If the GPU can't keep up, they turn off for that video.

Sources
- Every source shows resolution, codec, HDR, release type, audio, size and language, and warns when the device can't play it directly.
- The default sort, Best match, weighs quality, bitrate, seeders and whether the file keeps up with your connection, measured while you watch.
- Flags on each source for its audio languages, read from what the addon wrote. When it says nothing, the title's original language is used (Wikidata).
- Sources that would only end in an error are left out: a picture the device can't decode with no server to convert it, and, with stremio-subgen running, torrents whose seeders right now can't keep up with the file. If nothing better is left, they all stay.
- If a source fails, or sends next to nothing for 45 seconds, the player moves to the next one in the same language.
- Optional: download a buffer before playing, and cap the resolution so the PC's server converts big files for slow devices.

Browsing
- Discover filters by year, length, IMDb rating and watched.
- Recommendations based on what you watch, similar titles, more from the director and the other films of the same franchise.
- The time the film ends, on its page and in the player.
- Lists: Favorites, Watch again and Gave up. Without an account, the library stays on the device.
- Stats: hours watched, by month, genres and favorite people.
- Live TV plays HLS channels directly, CH+/CH- change channel, and the guide shows how far into the current show you are. The fork's live TV addon is installed on its own when it runs on the PC.

TV
- A 10-foot interface: bigger focus, text and menus, something always selected, no background blur.
- Samsung voice control: "search Interstellar", play, pause, next and so on.

Other
- Extensions: small scripts that add buttons, notices or subtitle tweaks, installed from a link in Settings › Integrations. Each runs isolated and only does what you allowed. How to write one: [docs/EXTENSIONS.md](docs/EXTENSIONS.md).
- On a new device the app opens in the device's language.

## Install

Torrents and format conversion go through a streaming server. The native PC app, the Android and iPhone apps and the [TV app](https://github.com/batatinhafcbatatinha-pixel/stremio-tv) bring their own. For this web app, in a browser or on a TV, run the [server from stremio-mobile](https://github.com/batatinhafcbatatinha-pixel/stremio-mobile#streaming-server-on-a-pc) on a PC (or keep the official Stremio open) and set `http://PC_IP:11470` in Settings › Streaming.

| Platform | How |
|---|---|
| Windows, Linux, macOS | The [native app](https://github.com/batatinhafcbatatinha-pixel/stremio-native#install) |
| Android, Android TV | [stremio-mobile](https://github.com/batatinhafcbatatinha-pixel/stremio-mobile) |
| iPhone, iPad | Unsigned `.ipa` for sideloading, [stremio-mobile](https://github.com/batatinhafcbatatinha-pixel/stremio-mobile#iphone-and-ipad). Not tested on a device yet. |
| Samsung TV (Tizen) | Developer mode, [below](#samsung-tv-tizen). [stremio-tv](https://github.com/batatinhafcbatatinha-pixel/stremio-tv) is lighter and made only for TVs. |
| LG TV (webOS) | Developer mode, [below](#lg-tv-webos). Here too, [stremio-tv](https://github.com/batatinhafcbatatinha-pixel/stremio-tv) is the lighter one. |
| Browser | [Below](#browser) |

### Browser

The official streaming server only accepts the official interface. `NO_CORS=1` lets this one in, but it also lets in any site you open, so bind it to `127.0.0.1`:

```sh
docker run -d --name stremio-server -p 127.0.0.1:11470:11470 -e NO_CORS=1 stremio/server
npx pnpm@11 install && npx pnpm@11 run build
npx serve -s build -l 8080
```

Open `http://localhost:8080` and set `http://127.0.0.1:11470` in Settings › Streaming.

### Samsung TV (Tizen)

Samsung only installs apps from outside the store in developer mode, signed with your own certificate. You do this once. To update later, repeat steps 5 and 6.

**1. Developer mode on the TV**
1. Put the PC and the TV on the same network and note the PC's IP.
2. On the TV, open Apps and type 1 2 3 4 5 on the remote.
3. Turn on Developer mode, enter the PC's IP and confirm.
4. Unplug the TV for a few seconds and turn it back on.
5. Note the TV's IP (Settings › General › Network › Network status).

**2. Tizen Studio on the PC**
1. Install [Tizen Studio](https://developer.tizen.org/development/tizen-studio/download) with the CLI.
2. In the Package Manager, under Extension SDK, install TV Extensions and Samsung Certificate Extension.
3. Add `tizen-studio/tools` and `tizen-studio/tools/tizen-core` to your PATH.

**3. Connect to the TV**
```
sdb connect TV_IP
sdb devices
```

**4. Samsung certificate**
1. In Tizen Studio: Tools › Certificate Manager › + › Samsung, type TV.
2. Name the profile (for example `stremio-fork`) and sign in with a Samsung account.
3. For the distributor certificate, pick the Public privilege and check that the TV's DUID is listed. It shows up by itself if the TV is connected.

It has to be a Samsung certificate. With the generic Tizen one the TV refuses the install with "Invalid certificate chain".

**5. Build**
```
npx pnpm@11 install
npx pnpm@11 run build:tizen -- --profile stremio-fork
```
The signed `.wgt` goes to `dist-tizen/`. Build the TV core once first (`core-legacy/`, see step 4 of the LG section).

**6. Install**
```
tz install -p dist-tizen/StremioFork.wgt -e TV_IP:26101
```
The app shows up in Apps as Stremio Fork. Reinstalling wipes its settings, so set the streaming server address again.

If `sdb connect` fails, check the PC's IP in the TV's developer mode. If the certificate is refused, the TV's DUID is missing from it: make it again with the TV connected. If the app disappears after a while, the developer certificate expired: make a new one and reinstall.

### LG TV (webOS)

**1. Developer mode:** install Developer Mode from the LG Content Store, sign in with a (free) LG developer account, turn on Dev Mode Status (the TV restarts) and then Key Server. Note the IP and passphrase on screen.

**2. LG's CLI:** `npm install -g @webos-tools/cli`

**3. Connect:**
```
ares-setup-device --add lgtv --info "{'host':'TV_IP','port':'9922','username':'prisoner'}"
ares-novacom --device lgtv --getkey
ares-setup-device --modify lgtv --info "{'privatekey':'lgtv_webos','passphrase':'PASSPHRASE'}"
```

**4. Core for older TV browsers (once per core version).** 2022 and 2023 LG TVs run Chrome 94, and the published core needs Chrome 96. This rebuilds the same version without the newer WebAssembly feature:
```
git clone --depth 1 --branch stremio-core-web-v0.68.0 https://github.com/Stremio/stremio-core.git ../stremio-core
cd ../stremio-core/stremio-core-web && npm install
RUSTFLAGS="-C target-cpu=mvp -C target-feature=+mutable-globals,+nontrapping-fptoint,+bulk-memory,+multivalue,+sign-ext" cargo +1.95 build --release --target wasm32-unknown-unknown
cargo +1.95 install wasm-bindgen-cli --version 0.2.121 --locked
cd ../../stremio-web && node scripts/build-core-legacy.js ../stremio-core
```

**5. Build and install:**
```
npx pnpm@11 run build:webos
ares-install --device lgtv dist-webos/io.github.batatinha.stremio_0.2.0_all.ipk
```
Then add `http://PC_IP:11470` in Settings › Streaming. LG's developer mode expires after 50 hours; the Developer Mode app has a button to extend it.

## Legal

Unofficial project, not affiliated with Stremio or Smart Code. It doesn't host or distribute any content. What you watch comes from the addons you install, and how you use it is up to you. The screenshots show public domain films.

## License

[GPL-2.0](LICENSE.md), same as the original.

## Credits

- [Stremio / Smart Code](https://github.com/Stremio): stremio-web, stremio-video, stremio-core and the streaming server.
- [IntroDB](https://introdb.app) and [TheIntroDB](https://skipdb.tv) for intro and credit times.
