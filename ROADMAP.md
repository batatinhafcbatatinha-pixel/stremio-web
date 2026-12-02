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

### Desktop (Windows) — fork do `stremio-shell-ng`

[batatinhafcbatatinha-pixel/stremio-shell-ng](https://github.com/batatinhafcbatatinha-pixel/stremio-shell-ng): o shell
oficial já é Rust (WebView2 + mpv desenhando direto na janela).

- [x] Interface deste fork embutida (`web/` ao lado do `.exe`, porta fixa 11480). O mesmo servidor repassa ao
  servidor de streaming o que não é arquivo da interface: o servidor só libera CORS para as origens da Stremio.
- [x] Anime4K pelo mpv (shaders oficiais, modos A/B/C e rápidos), em Configurações › Aparelho.
- [x] Convive com o Stremio oficial (pipe e AppId próprios, atualizador oficial desligado); janela mínima 400×260.
- [x] Zip portátil (`scripts/fork-assets.ps1 -Package`). Testado: abre, carrega o catálogo e fala com o servidor.
- [ ] Testar reprodução e Anime4K com um vídeo real; publicar o zip em Releases; instalador (Inno Setup).

### Celular (Android)

Casco Kotlin com WebView carregando a mesma interface (dos assets do APK) e player libmpv nativo
(HEVC, ASS, HDR). A ponte entre a interface e o mpv fala o mesmo protocolo do shell desktop, então
o `ShellVideo` do web funciona sem mudanças. O protocolo fica num crate Rust compartilhado pelos
dois cascos (JNI no Android). O servidor de streaming é o do PC, como na TV.

## Depois

- [ ] Anime4K no navegador (WebGL/WebGPU sobre o `<video>`).
- [ ] Linux e macOS nativos (o shell é só de Windows).
- [ ] LG webOS (o `stremio-video` já tem o `WebOsVideo`).
