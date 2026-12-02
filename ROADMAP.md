# Roadmap

## Samsung TV (Tizen)

Feito, sem teste numa TV de verdade:

- [x] Pacote da TV: `pnpm run build:tizen` (assina e gera `StremioFork.wgt` com o Tizen Studio).
- [x] Passo a passo de instalação no README.
- [x] Voz (TVs de 2021 em diante): "procurar ...", play, pausa, parar, avançar, voltar, próximo, anterior.
- [x] Sem desfoque de fundo na TV (efeito mais pesado para a GPU).
- [x] Preview leve: com o serviço local, cada quadro chega reduzido (21 KB → 7 KB no vídeo de teste).
- [x] Erros do AVPlay no meio da reprodução chegam ao app (mostra o erro e troca de fonte).
  Corrigido no fork do `stremio-video` (6f6c0ac) e aplicado aqui pelo patch do pnpm.

Só com a TV:

- [ ] Instalar e usar o app.
- [ ] Ver quais codecs e HDR a TV suporta de verdade.
- [ ] Testar a voz.

### Mapeamento do player da Samsung

`TizenVideo` (do `stremio-video`) toca com o AVPlay, num `<object type="application/avplayer">`.

- Eventos do AVPlay ligados: `onbufferingstart/progress/complete`, `oncurrentplaytime`, `onstreamcompleted`,
  `onsubtitlechange` (legendas internas) e, desde a correção, `onerror` (erro crítico → `unload`).
- Áudio e legenda internos: `getTotalTrackInfo` / `setSelectTrack`.
- Legendas externas: `withHTMLSubtitles`, desenhadas pelo app por cima do vídeo.
- `withStreamingServer`: pelo probe do servidor do PC, toca o arquivo direto ou pelo conversor.

## Desktop e celular em Rust

Base: o motor do Stremio (`stremio-core`) já é Rust, e o web já o roda como WASM. O que falta
em Rust é o "casco" de cada plataforma, com player nativo (mpv) em vez do `<video>` do navegador.
Os mesmos padrões dos outros projetos: casco nativo + núcleo Rust compartilhado (como o Pestana).

### Desktop (Windows) — `stremio-shell-ng` (fork)

O shell oficial já é Rust: WebView2 para a interface e mpv desenhando direto na janela (d3d11,
aceleração total). O fork:

1. Abre a interface deste fork, servida localmente pelo próprio shell (pasta `web/` ao lado do
   `.exe`, porta fixa em 127.0.0.1 para o login e os ajustes não se perderem).
2. Anime4K pelo mpv (shaders GLSL), ligado pelo menu do player.
3. Instalador com a interface embutida.

### Celular (Android)

Casco Kotlin com WebView carregando a mesma interface (dos assets do APK) e player libmpv nativo
(HEVC, ASS, HDR). A ponte entre a interface e o mpv fala o mesmo protocolo do shell desktop, então
o `ShellVideo` do web funciona sem mudanças. O protocolo fica num crate Rust compartilhado pelos
dois cascos (JNI no Android). O servidor de streaming é o do PC, como na TV.

## Depois

- [ ] Anime4K no navegador (WebGL/WebGPU sobre o `<video>`).
