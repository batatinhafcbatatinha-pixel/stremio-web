# Roadmap do fork Stremio — TVs (Samsung, LG), Windows e Android

Origem: `C:/Users/dudua/Downloads/stremio.txt`.

Repositórios (forks em `batatinhafcbatatinha-pixel`):
- `stremio-web/` — UI (React) usada no app web, no app Tizen e no app de Windows.
- `stremio-video/` — camada de player; `src/TizenVideo/TizenVideo.js` usa `webapis.avplay` (AVPlay), `src/WebOsVideo/` o serviço de mídia da LG, `src/ShellVideo/` o mpv (Windows e Android). Correções entram no web pelo patch do pnpm e também ficam commitadas no fork.
- [`stremio-native`](https://github.com/batatinhafcbatatinha-pixel/stremio-native) — app de PC nativo em Rust (Slint + stremio-core + mpv) para Windows, Linux e macOS; substituiu o `stremio-shell-ng` (WebView2/WebKitGTK/WKWebView), que foi apagado.
- [`stremio-subgen`](https://github.com/batatinhafcbatatinha-pixel/stremio-subgen) — serviço local (legendas por IA, pular abertura, `/probe`, assistir juntos, `/thumb`).
- [`stremio-livetv`](https://github.com/batatinhafcbatatinha-pixel/stremio-livetv) — addon de TV ao vivo com fontes oficiais.
- [`stremio-mobile`](https://github.com/batatinhafcbatatinha-pixel/stremio-mobile) — app Android (Kotlin + WebView + libmpv + núcleo Rust).
- `tv-2008-2016/` (branch `stremio-addon`) — addon com canais de programação de 2008–2016.

Regras: nunca abrir PR no upstream (`upstream` está com push desativado; `gh` aponta para o fork).

Legenda: **[TV]** específico de Samsung/Tizen · **[ALL]** multiplataforma · *(existe parcial)* = já há algo no upstream para estender.

---

## P0 — Base Tizen (pré-requisitos)

- [x] **[TV]** Ambiente de build/sideload Tizen: `pnpm run build:tizen` gera e assina o `StremioFork.wgt`; passo a passo no README. Instalado e testado na Samsung UN55DU7700 (Tizen 9, Chrome 120, 1920x1080) em 04/12/2026. O script usa o `tz` do Tizen Studio 6 (o CLI `tizen` antigo continua aceito). O certificado precisa ser **Samsung** (Certificate Manager, conta Samsung, DUID da TV): com o distribuidor público do Tizen a TV recusa com "Invalid certificate chain".
- [x] **[TV]** Mapear o que o `TizenVideo` (AVPlay) expõe hoje (ver [Mapeamento do player da Samsung](#mapeamento-do-player-da-samsung)). Achado: o `onerror` do AVPlay não era tratado, então erro no meio do vídeo não aparecia nem trocava de fonte; corrigido.
- [ ] **[TV]** Levantar modelo/ano da TV alvo e matriz de codecs/HDR/áudio suportados.
- [x] **[TV]** Validar se é possível ler frames decodificados do AVPlay (define viabilidade de preview gerado na TV e shaders). *Medido na Samsung (Tizen 9) em 07/12/2026: o AVPlay e até o `<video>` comum desenham num plano de hardware, e a página lê só preto. Mas a TV tem WebCodecs (H.264, HEVC e VP9 em 1080p, por hardware, 141 quadros/s): decodificando os quadros na página e desenhando num canvas 2D, o WebGL2 recebe a imagem real a 41 quadros/s em 1080p. O `VideoFrame` direto no WebGL custa 250 ms por quadro e o WebGPU não tem adaptador, então o caminho é o canvas 2D.*

## P1 — Player e navegação na TV (prioridade máxima)

### 1. Preview de frames na timeline (Seek Preview)
> v1 na branch `feat/seek-preview` do `stremio-web`. Usa o endpoint que já existe no servidor de streaming (`/thumb.jpg?from=<url>&at=<s>`, FFmpeg, 1 frame por pedido) sob demanda, com cache. Validado no navegador; falta testar na TV.
- [x] **[ALL]** Miniatura acima da barra de progresso ao passar o mouse/arrastar, com tempo exato.
- [x] **[TV]** Ao segurar ←/→ (teclado/controle): preview maior sem pausar a reprodução. *(validado com teclado no navegador; falta TV real)*
- [x] **[ALL]** Miniaturas agrupadas em blocos de 5 s.
- [x] **[ALL]** Fallback: sem servidor/stream incompatível/falhas repetidas → só o tempo.
- [x] **[TV]** Setas: tira estilo Netflix com cena anterior, atual e próxima (passo do salto, mín. 10 s); mouse/arrasto mantém um quadro só. Testado com vídeo de contador.
  - [x] Visual da Netflix (fotos da TV como referência): uma fileira de 5 cenas coladas, de ponta a ponta acima da barra; a atual fixa no meio da tela com contorno branco, duas antes e duas depois do mesmo tamanho, escurecidas, as das pontas cortadas pela tela; sem tempo nas cenas (o tempo vai na barra). Cada seta desliza a fileira uma cena. As vizinhas mostram na hora a miniatura mais próxima da grade e o quadro exato chega por cima. Testado na LG.
- [x] **[TV]** Testado na Samsung (04/12/2026, servidor de streaming no PC da rede): seta pausa e abre a fileira de 5 cenas acima da barra; OK salta e volta a tocar; Back cancela, volta ao ponto e continua tocando, sem sair do player. Com o vídeo na rede local as cenas aparecem em menos de 0,7 s (grade já carregada), contra 2,6–5,8 s na LG.
  - Achado e corrigido: a Samsung bloqueava toda imagem `blob:`/`data:` (o `*` da política de segurança padrão dos apps Tizen não cobre esses esquemas), então as cenas ficavam vazias e, depois de 3 falhas, a prévia sumia. Agora o `tizen/config.xml` declara `<tizen:content-security-policy>` com `data:` e `blob:`.
  - [ ] O AVPlay salta para o quadro-chave seguinte: alvo 0:49 caiu em 0:56. Avaliar seek exato ou mostrar na barra onde o vídeo vai cair.
  - [x] Fonte lenta (ex.: HTTPS fora do país, ~9 s por quadro) estoura o limite de 20 s e 3 falhas seguidas desligam a prévia até trocar de vídeo. Tratar tempo esgotado como "ainda carregando" em vez de falha. *(feito: tempo esgotado não conta como falha; o limite cresce 1,5x até 60 s)*
  - Reinstalar o app (`tz install` desinstala antes) apaga as configurações locais: o endereço do servidor de streaming volta a `127.0.0.1` e precisa ser posto de novo.
  - Torrent na Samsung (Night of the Living Dead, 1080p): um quadro novo leva ~1–2 s no servidor quando o torrent já tem peers (9–13 s nos primeiros minutos). Antes a fila buscava um quadro por vez: cena atual ~6 s, faixa toda exata ~12 s, e logo depois de abrir o filme as cenas ficavam vazias ~7 s (a grade começa pelo meio do filme). Agora: a grade carrega primeiro as cenas em volta de onde a pessoa está (2 min à frente, 1 min atrás, no passo das setas) e, com a cena atual pronta, as vizinhas vêm em 2 pedidos paralelos. Medido no meio do filme: 5 cenas na tela em 0,5 s, cena atual exata em ~3 s, faixa toda em ~5,5 s.
  - [x] Pedido repetido quando a pessoa anda e o quadro em andamento é cancelado (pouco custo). *(feito: o quadro em andamento termina em segundo plano e vai para o cache, sem ser pedido de novo)*
- [x] **[TV]** Navegação lenta na Samsung: cada seta descendo para fileiras novas travava 0,5–0,9 s. Causa: o fundo do título focado (Board) tinha transição de `background-image`, que faz um cross-fade da tela inteira e repinta tudo a cada quadro. Agora só a opacidade anima e o fundo fica numa camada própria: 8 setas para baixo somam ~580 ms (antes 2,6 s), 50–110 ms por seta.
  - Achado de passagem: com o zoom da interface no Chrome antigo (LG 94, Samsung 120), o teste de visibilidade do polyfill de navegação espacial (`elementFromPoint` com coordenadas sem zoom) erra. Não pesa no tempo (~40 ms por seta), mas pode explicar foco que pula estranho.
- [x] **[ALL]** Preview instantâneo: com o vídeo tocando, o player carrega em segundo plano uma grade de miniaturas da duração inteira (do meio para as pontas, cada vez mais densa; 120 quadros, ou 60 em torrent depois de 10 s). Ao passar o mouse, a mais próxima aparece na hora e o quadro exato vem por cima. Medido no app de Windows com torrent: imagem em 16–33 ms (antes ~1–3 s), quadro exato em ~1–2 s.
  - [x] Sprite sheet + WebVTT gerado de uma vez (servidor próprio), para não depender de um pedido por quadro. *(feito: `stremio-subgen` `/sprites`, folhas 10x10 de 256x144 + WebVTT; a barra usa quando cobre o vídeo inteiro. Testado: 10 min de vídeo em ~90 s)*
- [x] **[ALL]** Miniaturas reduzidas no serviço local (`/thumb` do `stremio-subgen`): 21 KB → 7 KB no vídeo de teste; sem o serviço, usa o quadro do servidor como antes.

### 2. Navegação por controle remoto (D-pad)
- [x] **[ALL]** Controlar o app todo com controle de videogame (Xbox, PlayStation, genéricos): navegar, abrir, voltar, player (play/pausa, seek com a tira, menu rápido, volume nos gatilhos). *(existe parcial: `services/GamepadContext/GamepadProvider.tsx` e o modal de ajuda do controle; falta cobrir o player e testar na TV e no Android TV)* *(player completo: gatilhos = volume, Start/Menu = menu rápido, D-pad navega; ajuda do controle atualizada)*
- [x] **[TV]** Foco visível e consistente em todas as telas (spatial navigation): foco inicial em cada tela, setas alcançam itens fora da tela, anel de foco em campos de texto. Auditado com setas em 10 telas no navegador (modo TV); falta TV real.
- [x] **[TV]** Teclas do controle: Back, Play/Pause, FF/RW, cores (A/B/C/D) e numéricas mapeadas. *(branch `feat/tv-player-controls`; registro das teclas no Tizen via `tvinputdevice`; testado com eventos simulados no navegador, falta TV real)*
- [x] **[TV]** Menu rápido sobreposto no player: áudio, legenda, sincronia, velocidade, qualidade — sem sair do vídeo. *(OK/amarelo/Q; qualidade fica para quando houver troca de fonte no player)*
  - [x] Ajustar tamanho de fonte/foco para distância de TV (10-foot UI). *(classe `html.tv` em Tizen/webOS ou `localStorage ui.tv=1`: menus do player 1,35×, barra 1,2×, contorno de foco 4px)*

### 3. Legendas inteligentes *(existe parcial: `SubtitlesMenu`, `subtitleDelay.ts`)*
- [x] **[ALL]** Busca automática de legendas; priorizar pt-BR. *(branch `feat/smart-subtitles`: `pob`/`pt-br`/`pb` viram `por` e a variante brasileira ganha de pt-PT; antes legendas `pob` nunca eram escolhidas)*
- [x] **[ALL]** Ajuste de atraso rápido (passos finos) acessível pelo controle. *(menu rápido: 100 ms, 500 ms segurando/Shift)*
- [x] **[ALL]** Download/carregamento de legendas externas. *(arquivo do aparelho ou URL, no menu de legendas)*
- [x] **[ALL]** Salvar preferência de idioma (áudio e legenda) por usuário/série. *(por série neste aparelho, inclusive "sem legenda")*
- [x] **[ALL]** **Sincronização automática** (branch `feat/subtitle-sync`): alinha a legenda ao áudio do vídeo (detecção de fala em 6 janelas via HLS do servidor) ou a outra legenda; corrige atraso fixo, FPS (23,976↔25) e cortes/comerciais (ajuste por trechos). Testado: atraso de 3,7 s recuperado; corte realista com 94/95 falas exatas.
- [x] **[ALL]** **Legendas geradas por IA local** (`stremio-subgen/` + branch `feat/subtitle-ai`): Whisper `large-v3-turbo` na GPU transcreve o áudio do próprio arquivo (tempo certo por construção) e um LLM local no Ollama traduz para pt-BR em blocos com contexto. Botão "Gerar legenda com IA" no menu de legendas; cache por arquivo; também funciona como addon (`/manifest.json`) para qualquer app Stremio, inclusive o oficial da TV.
  - [ ] Avaliar modelos de tradução maiores/melhores que caibam em 8 GB; glossário por série (nomes, pratos).
  - [x] Gerar já ao abrir o episódio seguinte (pré-processamento em fila). *(feito: quando a legenda do episódio atual fica pronta, a do próximo entra na fila do serviço)*
  - [x] Serviço como app de bandeja no Windows (iniciar com o sistema). *(feito: `start-subgen-tray.bat` / `pythonw -m subgen.tray`, ícone com menu e opção Iniciar com o Windows)*
- [x] **[ALL]** **Addon de legendas próprio, já instalado** (sem IA): busca em fontes oficiais e legendas feitas por pessoas (OpenSubtitles, Subdl, Podnapisi, Addic7ed etc.), no mínimo inglês e português para tudo, e alinhada a cada torrent do começo ao fim (casar pelo hash/nome do lançamento e, se não casar, sincronizar pelo áudio). Teste de referência: *Anthony Bourdain: No Reservations* com todos os torrents da conta. *(feito: `stremio-subgen` `/human` — OpenSubtitles, SubDL, SubSource, Addic7ed (Gestdown), YIFY, TVsubtitles e Subtitulamos ao mesmo tempo, inglês e português; a feita para o arquivo exato (hash que o servidor de streaming calcula) primeiro, depois o lançamento de nome mais parecido; zip, RAR e pacotes de temporada (o episódio é tirado de dentro), .ass vira SRT, anúncios removidos, arquivos que não abrem não aparecem. Sem tradução por IA. O player já pede sozinho (`useHumanSubtitles`) e prioriza essas faixas; `/human/manifest.json` para outros apps. Fora: Podnapisi (o domínio não existe mais) e Kitsunekko (só japonês). Bourdain S01E01: não existe legenda em português em nenhuma das fontes.)*

### 4. Retomar reprodução (Smart Resume)
- [x] **[ALL]** Retomar do ponto exato, inclusive trocando de fonte. *(o core já guarda o progresso por episódio, não por fonte; a troca automática de fonte mantém a posição)*
- [x] **[ALL]** Sincronização precisa entre dispositivos. *(feito: o player grava o ponto exato (pausa, a cada 20 s, ao sair ou esconder o app) por episódio e aparelho, e a sincronização do serviço local junta título por título; ao abrir, vale o ponto mais novo, e um ponto que chega com o vídeo já aberto ainda move nos primeiros 20 s, com aviso. Nada é gravado antes de chegar o ponto dos outros aparelhos, para o começo do vídeo não apagar o que vai ser retomado. Testado nos dois sentidos entre o navegador e a Samsung, com a conta logada: 5:04 e 8:04 do navegador na TV, 2:34 da TV no navegador)*
  - [x] Às vezes apareciam dois avisos (o ponto que o aparelho já tinha e, logo depois, o mais novo): o segundo agora troca o primeiro. *(código feito, sem teste)*

### 5. Skip Intro / Recap / Créditos
> No código do `stremio-web` existe só o botão (`IntroOutroPopup`, desde 2024-06) e as marcas na barra; ele só aparece se o core receber os tempos de abertura/créditos do servidor, o que quase nunca acontece. Na prática, o recurso não existe.
> Branch `feat/skip-segments` + `stremio-subgen` (`/segments`).
- [x] **[ALL]** Fonte própria de tempos: IntroDB (via serviço local, sem CORS) e TheIntroDB/skipdb (direto) + cache local de 7 dias.
- [x] **[ALL]** Detecção automática: fingerprint de áudio (hashes de bandas, 0,064 s) dos 10 primeiros e 7 últimos minutos; o trecho comum com outros episódios da temporada vira abertura/créditos. Aprende conforme os episódios são assistidos. Testado: abertura de 35 s achada com ±0,5 s em dois arquivos AAC diferentes.
  - [ ] Recap não é detectável por fingerprint (conteúdo muda); hoje vem da base ou da marcação manual.
  - [x] Detecção de tela preta/rolagem para créditos sem música repetida. *(feito: sem música repetida, o trecho escuro até o fim vira créditos; quadros 32x18 a 1 por segundo)*
- [x] **[ALL]** Marcar manualmente início/fim da abertura (menu rápido › Abertura) — vale para o episódio; sincroniza com o serviço.
  - [x] Reaproveitar a marcação nos outros episódios via fingerprint (usar o trecho marcado como referência). *(feito: o áudio do trecho marcado é procurado nos outros episódios da temporada; marcação manual própria tem prioridade)*
- [x] **[TV]** Um clique no OK pula (abertura, recap ou créditos); botão maior na TV.

### 6. Painel técnico do vídeo *(existe parcial: `StatisticsMenu` — só torrent)*
> Branch `feat/tech-panel`. Dados estáticos por ffprobe no serviço local (`/probe`) ou pelo probe do servidor de streaming; dados ao vivo do `<video>` ou do AVPlay.
- [x] **[TV]** Via AVPlay: resolução, FPS, codec de vídeo/áudio, bitrate (`getCurrentStreamInfo`), buffer. *(falta validar o formato do `extra_info` na TV real)*
- [x] **[ALL]** Decodificação HW/SW (`mediaCapabilities.powerEfficient`), quadros perdidos, FPS renderizado, buffer à frente.
- [x] **[TV]** Info HDR: Dolby Vision (perfil), HDR10+, HDR10, HLG, BT.2020/BT.709, bits, croma, mastering display, MaxCLL/MaxFALL. Testado com arquivo HDR10 sintético.

### 7. Controles avançados *(existe parcial: `SpeedMenu`, `useKeyboardSeek.ts`, `usePlaybackSpeedHold.ts`)*
> Branch `feat/advanced-controls`.
- [x] **[ALL]** Velocidade 0.25x–3x (menu, menu rápido, teclas [ ]). *(LG: medido 2,00x real pelo serviço de mídia; AVPlay: verificar na Samsung se aceita velocidades fracionárias)*
- [x] **[ALL]** Saltos de 1, 3, 5, 10, 15, 20 e 30 s (configurações e menu rápido › Salto).
- [x] **[ALL]** Repetição A-B (tecla B ou menu rápido).
- [x] **[ALL]** Frame a frame com , e . (pausa antes; desativado no AVPlay). No mpv (Windows/Android) usa `frame-step`/`frame-back-step`: exato mesmo com tempos de quadro irregulares. Na LG anda por busca (testado: 29,167 → 29,209 s).
- [x] **[ALL]** Atalhos/teclas personalizáveis (Configurações › Atalhos; por aparelho).
- [x] **[ALL]** Mostrar a que horas o filme vai terminar ("Termina às 22:47"), na lista de fontes e no player: `stremio-tv`, web, `stremio-mobile` (Android e iPhone) e `stremio-native`. *(fora da TV: Código feito, sem teste num aparelho.)*

## P2 — Fontes e compatibilidade

### 8. Source Intelligence (seleção inteligente de fontes)
> Branch `feat/source-intelligence`.
- [x] **[ALL]** Analisar por fonte: resolução, codec (AV1/HEVC/AVC), HDR10/HDR10+/DV, áudio (AAC/DTS/TrueHD/Atmos), tamanho, idiomas (PT-BR, dual), seeders, cache do debrid — pelo que o addon escreve (nome do release, emojis). *(bitrate real só depois de abrir: painel técnico)*
- [x] **[ALL]** Comparador de fontes antes de reproduzir. *(chips em cada fonte da lista)*
- [x] **[ALL]** Rankings: Recomendado · Melhor qualidade · Melhor compatibilidade · Menor tamanho · Melhor áudio (lembrado).
- [x] **[TV]** Considerar capacidades da TV para não recomendar fonte que ela não decodifica. *(aviso "Áudio convertido" / "Transcodificado" / "HDR como SDR"; na Samsung usa tabela fixa — ajustar com a matriz do P0)*
- [x] **[ALL]** Esconder as fontes que não vão tocar, de acordo com cada app: formato que o aparelho não decodifica e seeders ativos de menos para o tamanho do arquivo (sem nenhuma melhor, ficam todas). Fora da TV, 4K e 1080p continuam na lista mesmo que a tela seja menor. *(fora da TV: Código feito, sem teste num aparelho. Os seeders ativos vêm dos trackers por UDP: no celular e no PC, `core/src/app/seeders.rs` do `stremio-mobile`; no web o navegador não faz UDP, então é a rota `/seeders` do `stremio-subgen` — sem o serviço, só o formato conta)*

### 9. Auto Source Switch
- [x] **[ALL]** Trocar automaticamente para a próxima fonte (na ordem escolhida) quando a atual falhar, mantendo a posição; menu rápido › Próxima fonte. Testado: 4K quebrado → 1080p quebrado → 720p tocando.

### 10. Painel de compatibilidade de mídia
- [x] **[TV]** Status por formato em Configurações › Aparelho: H.264, HEVC, AV1, VP9, HDR10/HLG, Dolby Vision, AC-3, E-AC-3, DTS, TrueHD (direto / convertido pelo servidor / exibido como SDR).
- [x] **[TV]** Aviso claro de incompatibilidade antes de tocar (chips de aviso na lista de fontes).

### 11. Gerenciador de HDR
- [x] **[TV]** Modo *Native HDR*: preservar sinal/metadados e deixar a TV processar (padrão). *(Configurações › Aparelho › HDR)*
- [x] **[ALL]** Modo *Tone Mapping* HDR→SDR apenas onde o pipeline tiver controle real da imagem: mpv do app desktop (bt.2446a, alvo BT.709/BT.1886). No navegador e na Samsung a opção fica desativada (sempre nativo).

## P3 — Interface e descoberta

### 12. Interface cinematográfica para TV
- [x] **[ALL]** Pesquisar o design dos apps de streaming (Netflix, HBO Max, Prime Video, Disney+, Apple TV, Globoplay) e tirar ideias, principalmente de tamanho (texto, pôsteres, espaçamento, foco a 3 m da TV), sem mudar muito o design atual do app. Mudanças grandes ficam para os temas. *(estudo em `docs/estudo-design-tv.md`, com 51 telas de TV de Netflix, HBO Max, Disney+, Apple TV e Prime Video: pôsteres e títulos já no padrão; ficavam atrás os textos abaixo de 24 px e o foco)*
  - [x] **[TV]** Piso de 24 px para qualquer texto. *(feito em Detalhes e no Discover, `src/common/tv.less`; medido no Chrome em modo TV, falta a TV)*
  - [x] **[TV]** Sinopse de Detalhes em 28 px com altura de linha 1,5. *(a do painel do Discover já tinha 24,5 e ficou)*
  - [x] **[TV]** Títulos de seção em Detalhes maiores ("MORE LIKE THIS" 21 → ~32, o tamanho que os apps usam).
  - [x] **[TV]** Pôster focado cresce 6% (só `transform`). *(falta medir na Samsung se a seta continua sem travar)*
  - [x] **[TV]** Botão focado branco com texto escuro, como nos 5 apps (Play, Trailer, listas, pills, botões do Discover). *(antes era só contorno: o `color-mix` do foco não funciona no Chromium das TVs)*
  - [x] **[TV]** Margens de segurança: barra de cima fora da faixa de overscan (hoje começa em 28 px) e 80 px à direita das linhas. *(feito: margens seguras da TV 4vh / 4,2vw / 3vh)*
  - [x] **[TV]** Foco inicial do Board no primeiro pôster (no PC abriu em "See All"; conferir na TV). *(feito: primeira linha com foco automático, pôster preferido a "See All"; conferir na TV)*
  - [x] **[WEB/MOBILE]** Mesmo estudo com 67 telas de desktop, web e celular (~15 serviços): sinopse 13 → 15 px no desktop e 12 → 14 px no celular; título das linhas do Board no celular 22 → 18 px seminegrito. O resto do que todos fazem o app já fazia (abas embaixo, 3 pôsteres e meio, botão principal cheio).
  - [x] **[MOBILE]** Filtros em pílula no topo da Home do celular (Tudo / Filmes / Séries), como Prime, Hulu, Tubi e Peacock. *(mudança de função, não só de tamanho)*
  - [x] **[ALL]** Destaque grande no topo da Home (banner com título, sinopse curta e botão), que quase todos os serviços têm. *(mudança grande: junto com os temas)* *(feito: sem destaque do núcleo, usa os títulos do primeiro catálogo com fundo e sinopse)*
- [x] **[ALL]** Temas personalizados como no Spotifast/Pestana: vários temas (cores, fontes, fundos, formato dos cartões), sincronizados em todos os aparelhos pela conta. README explicando como criar um tema. Já vir com alguns prontos, incluindo 1 ou 2 no estilo de um filme ou série (ex.: Naruto).
  - Feito: 4 temas novos (Cinema, AMOLED, Shinobi inspirado em Naruto, Código inspirado em Matrix) além dos 6 do Stremio; tema por link (`.json` em `https`) em Configurações › Interface, salvo na conta e com cópia no aparelho; a escolha de tema deixou de ser só para apoiadores. Guia em [docs/temas.md](docs/temas.md). Testado no Chrome (desktop), não na TV.
  - [x] Vila da Folha: cena animada original (montanha com rostos, barraca de lámen, bandeiras, folhas caindo) que segue a hora do dia; mouse dá profundidade e rajada de vento. Campo `scene` no formato de tema. Testado no Chrome (desktop), não na TV.
  - [ ] Medir a Vila da Folha na Samsung e na LG (quadros por segundo na tela inicial); se pesar, desligar as folhas na TV.
  - [x] Fontes do Google Fonts na TV sem internet ou com o domínio bloqueado: hoje cai na fonte padrão. Avaliar embutir as fontes dos temas do fork. *(feito: fontes dos temas embutidas no app, licença OFL)*
- [x] **[TV]** Posters grandes, navegação horizontal, animações leves (performance Tizen). *(feito: sem desfoque de fundo na TV, o efeito mais pesado para a GPU; na tela inicial, 5 pôsteres por linha (257 px, antes 6 de 237) e a linha anda para o lado pelo controle com os 10 títulos que o núcleo manda, sempre num cartão inteiro, com o próximo cortado na borda. Testado na Samsung: ~10 ms por seta)*
  - [ ] Mais de 10 títulos por linha: o núcleo corta a prévia do catálogo em 10 (precisa mudar o `stremio-core-web`).
- [x] **[TV]** Backdrop dinâmico ao focar um título na tela inicial (controle/teclado). *(sinopse/elenco/nota ficam na página de detalhes)*
- [x] **[ALL]** Modo cinema: no player, só a barra de tempo (tecla Z ou menu rápido › Modo cinema; lembrado no aparelho). Testado no app de Windows.
- [x] **[ALL]** Multi-view: informações do título durante a reprodução. Pausado por 2,5 s, o player mostra logo, episódio, ano, duração, IMDb, gêneros, sinopse (do episódio, se houver), direção e elenco; a gaveta lateral continua com episódios e links. Testado com vídeo real no app de Windows.
- [ ] **[ALL]** Ideia (como o X-Ray do Prime Video): ao pausar, mostrar uma faixa com os atores que estão na cena e a música que está tocando. *(atores feitos: na tela de pausa, cartões com foto, ator e personagem — TVmaze para séries, com os convidados do episódio, e Wikidata para filmes, sem chave; "Citados nesta cena" traz primeiro quem foi chamado pelo nome na legenda dos últimos 3 minutos. Não olha a imagem: quem está calado não aparece ali. Falta a música: precisa reconhecer o áudio, e as opções gratuitas — Chromaprint + AcoustID — só acham gravações lançadas, não trilha de cena)*
  - [x] Em animação, quem dubla: a faixa vira "Vozes: original e dublagem brasileira", com a voz original (Wikidata, propriedade de dublador, com foto) e o dublador brasileiro de cada personagem, já com o nome do personagem na dublagem (tabela da Dublagem Wiki, achada pelo nome em português do título). Testado no navegador com *Shrek*: Bussunda, Mário Jorge Andrade, Fernanda Crispim, Guilherme Briggs… *(no lugar da música da cena, a pedido)*

### 13. Busca
- [x] **[TV]** Voz (Samsung voice API, TVs 2021+): "procurar ..." abre a busca; play, pausa, parar, avançar, voltar, próximo e anterior. *(testado só com a API simulada)*
- [x] **[ALL]** Busca universal: filmes, séries, atores, diretores, franquias. *(a busca do Cinemeta já casa nomes de elenco/diretor, ex.: "christopher nolan" → filmografia)*

### 14. Filtros avançados
- [x] **[ALL]** Ano, duração, não assistidos / na biblioteca / fora dela (branch `feat/discover-filters`; gênero já vem do addon).
  - [x] IMDb mínimo (6+, 7+, 8+), lido do link IMDb que o catálogo já traz.
  - [ ] País, idioma original: o catálogo não traz esses dados.

### 15. Página de detalhes aprimorada
- [x] **[ALL]** Filmografia do diretor ("Mais de <diretor>"); elenco: clicar no nome já busca a filmografia.
- [x] **[ALL]** Roteiristas (o Cinemeta já mandava; a interface escondia).
- [x] **[ALL]** Títulos semelhantes ("Semelhantes"): mesmo tipo, por gêneros, diretores e elenco em comum + nota IMDb.
- [ ] **[ALL]** Curiosidades, trilha sonora.
- [ ] **[ALL]** Notas IMDb, TMDB e Rotten Tomatoes.

### 16. Listas inteligentes
- [x] **[ALL]** Favoritos, Assistir novamente, Abandonei (botão ♥ nos detalhes; linhas na tela inicial; abandonados saem de "Continuar assistindo" e das recomendações). "Quero assistir" = biblioteca do Stremio.
- [x] **[ALL]** Listas por gênero: filtro de gênero na Biblioteca, com a contagem por gênero (gêneros do Cinemeta, em cache).
- [x] **[ALL]** Sincronização entre dispositivos. *(ver "Sincronização geral")*

### 17. Calendário e coleções
- [x] **[ALL]** Calendário de séries (próximos episódios e lançamentos). *(já existe no Stremio)*
- [x] **[ALL]** Coleção por diretor ("Mais de <diretor>" na página do filme, em ordem de lançamento).
- [x] **[ALL]** Coleções por franquia: fileira "Da mesma franquia" na página do filme, em ordem de lançamento, pela Wikidata (sem chave): web, `stremio-mobile` e `stremio-native`. *(Código feito, sem teste num aparelho. Falta na TV. Filmes sem franquia cadastrada na Wikidata, como Jumanji (1995), ficam sem a fileira)*

### 18. Estatísticas pessoais
- [x] **[ALL]** Horas assistidas, títulos, concluídos, este ano, por tipo, últimos 12 meses, mais assistidos (Configurações › Estatísticas).
  - [x] Gêneros e pessoas favoritas ("Seu gosto", via Cinemeta).
  - [ ] Tempo por franquia.

### 19. Recomendações personalizadas
- [x] **[ALL]** Sugestões baseadas no histórico: linha "Recomendado para você" (gêneros, elenco e direção do que foi assistido; cache de 6 h).

## P4 — Processamento de imagem avançado (pesquisa)

> AVPlay não expõe API pública para shaders na saída de vídeo. Tudo aqui depende do resultado do P0.

### 20. Arquitetura de 3 modos de reprodução
- [x] **[TV]** Modo 1 — *Native Player* (AVPlay): compatibilidade, eficiência, HDR nativo. Padrão. *(é o player de hoje)*
- [ ] **[TV]** Modo 2 — *Enhanced Renderer*: renderer WebGL próprio com shaders, só se der para acessar frames sem prejudicar decodificação. *Viável só para filtros leves. Medido na Samsung com os shaders oficiais (540p ampliado para 1080p): sem shader 37 quadros/s; Anime4K C rápido 8,6; A rápido 5,5; A rápido em 720p 3,1. O GPU da TV não aguenta Anime4K em tempo real; nitidez e debanding de uma passada cabem. Caminho: o servidor de streaming entrega o vídeo em HLS (segmentos MPEG-TS, vídeo copiado); a TV separa o H.264 dos segmentos, decodifica com WebCodecs e desenha com shaders; o som e o relógio vêm do player de sempre por baixo.*
- [ ] **[ALL]** Modo 3 — *External Processing*: servidor opcional no PC rodando mpv (shaders, Anime4K, tone mapping) e enviando o resultado para a TV. *Precisa de um PC com GPU de verdade: aplicar os shaders, recodificar (NVENC/QSV) e mandar em HLS para a TV. O PC de testes (i5-4210U, HD 4400, GeForce 820M sem NVENC nem Vulkan) não dá conta nem do Anime4K na própria tela; o ffmpeg que vem junto (4.4) não tem libplacebo.*

### 21. Shaders / filtros (Modos 2 e 3)
- [ ] **[ALL]** Anime4K (Fast e HQ), FSRCNNX, RAVU, SSimSuperRes. *(Anime4K feito no app de Windows — mpv com os shaders oficiais — e no navegador — os mesmos shaders em WebGL2 sobre o vídeo, mesmos modos; nas TVs não dá: Tizen e webOS tocam pelo player nativo, que não entrega os quadros para a página)*
- [ ] **[ALL]** Sharpening, denoise, debanding configuráveis, com controle de intensidade. *(nitidez no PC e no Android, faixas de cor no PC, em Configurações › Player. Código feito, sem teste num aparelho. Falta tirar ruído, e o iPhone: o mpv de lá é o gpu-next, sem a opção de nitidez)*
- [ ] **[ALL]** Pipeline estilo madVR: chroma upscaling, image doubling, dithering (onde possível).
- [ ] **[ALL]** Shaders customizados pelo usuário. *(PC: Configurações › Player › Shaders próprios lê os `.glsl` da pasta `shaders` dos dados do app, em ordem de nome. Código feito, sem teste num aparelho. Falta no Android)*

## P3.5 — Live TV (EUA e Brasil) — apenas fontes legais

> Regra: só streams oficiais e gratuitos, distribuídos pelo próprio canal ou por serviços FAST (TV grátis com anúncios) autorizados. Nada de IPTV pirata, nem relay/reupload de canais pagos. Respeitar o bloqueio por região de cada serviço.

### Implementação
- [x] **[ALL]** Addon de Live TV (`stremio-livetv/`, sem dependências): catálogos BR e US, filtro por categoria, canais numerados, cartaz gerado. Fontes: HLS do próprio canal, live oficial no YouTube (resolvida na hora) ou link para o site/app oficial.
  - [x] HLS ao vivo tocava pelo conversor do servidor (erro 500): corrigido no `stremio-video` (fork + patch no web). Testado: TV Câmara 1080p.
- [x] **[ALL]** Guia de programação: o addon é `epgProvider`, então o Stremio mostra a grade de canais (guia do próprio core). Sem dados de grade oficiais ainda: blocos de 3 h "ao vivo".
  - [x] Programação real: a grade publicada pela própria emissora (JSON oficial da TV Senado com episódio e sinopse; página de programação da TV Brasil) e qualquer XMLTV (`EPG_XMLTV` ou por canal); `/epg.xml` serve a guia em XMLTV para outros apps. O addon é instalado sozinho quando roda no PC do servidor (porta 7862), uma vez só (remoção respeitada). Testado no navegador: TV Brasil e TV Senado com o programa do momento na guia.
  - [ ] Achar a grade oficial dos outros canais (TV Câmara, TV Cultura, Canal Gov e os dos EUA).
- [x] **[TV]** Grade de canais navegável pelo controle, troca de canal com CH+/CH− (branch `feat/live-channels`), número do canal. Testado: TV Brasil → Canal Gov → TV Brasil.
- [x] **[ALL]** Favoritos (biblioteca na página do canal), último canal ("continuar assistindo" de TV do core), filtros por país/categoria.
- [x] **[ALL]** Lista curada com origem de cada canal documentada (`channels.json`); remover link que deixar de ser oficial.
- [x] **[ALL]** Checagem de links quebrados (`npm run check`).

### Canais/fontes candidatos — Brasil
- [x] TV Brasil / EBC (pública).
- [x] TV Câmara, TV Senado, TV Justiça, Canal Gov (públicos, sinal oficial aberto).
- [x] TV Cultura, Rede Minas. *(TVE e outras: falta achar stream oficial)*
- [x] Pluto TV Brasil (link para o serviço oficial).
- [x] Samsung TV Plus Brasil (link para o serviço oficial).
- [x] Transmissões ao vivo oficiais no YouTube (CNN Brasil, Jovem Pan News, Record News).

### Canais/fontes candidatos — EUA
- [x] Pluto TV US, Plex Free Live TV, The Roku Channel, Xumo Play, Tubi Live (links para os serviços oficiais; termos não permitem embutir o stream).
- [x] Notícias gratuitas oficiais: ABC News Live, NBC News NOW, CBS News 24/7, LiveNOW from FOX, Bloomberg. *(Reuters, Haystack: falta)*
- [x] Públicos/institucionais: NASA TV (HLS oficial), C-SPAN (link). *(PBS: falta)*

> Atenção: confirmar os termos de uso de cada serviço FAST antes de embutir o stream direto; quando não for permitido, usar só deep-link/atalho para o app oficial.

## P5 — Ecossistema

- [x] **[ALL]** Watch Party: menu rápido › Assistir juntos cria uma sala no serviço local (WebSocket) e copia o link `?party=CODE`; play, pausa e posição sincronizados. Testado com dois players.
  - [x] Visual estilo Xbox 360 (Xbox Live Party / Video Marketplace, 2009) como opção do usuário; sem ela, a Watch Party segue como hoje. *(Feito: menu rápido › Sala de cinema; reações com Y no controle, E no teclado ou menu rápido › Reações no controle remoto; até 8 poltronas e "+N" para o resto; cores do tema. Precisa do `stremio-subgen` atualizado para as reações. Testado no Chrome com 4 pessoas, não na TV nem no celular.)* Referência (capturas guardadas fora do repositório):
    - Sala de cinema virtual: fundo escuro, cortinas vermelhas nas laterais, o vídeo numa tela grande no centro-alto.
    - Embaixo, uma fileira de poltronas vermelhas vistas de trás, com o avatar de cada participante sentado (até 8), só cabeça e ombros aparecendo.
    - Reações: um botão abre uma roda de emotes (engraçado, triste, bravo, surpreso…) com o nome da reação no meio; o avatar de quem reagiu anima (levanta os braços, vira para o lado, ri).
    - Dica de botão discreta no canto ("Y Emotes" / "Y Menu"); nada de barra de controles por cima do filme.
    - Aqui: avatares próprios (iniciais, ícone ou imagem do perfil), sem usar arte da Microsoft; poltronas e cortinas podem variar conforme o tema (ver temas personalizados).
  - [x] Convite por link e QR code que qualquer pessoa abre no próprio celular, PC, site ou TV: quem já está logado no Stremio entra direto na sala; quem não está, entra como convidado ou faz login. Hoje o link copiado é o endereço do próprio aparelho (na TV não abre em outro lugar) e a sala vive no `stremio-subgen` do PC de casa, então só funciona na mesma rede. Precisa de: *(feito com servidor local: o `stremio-subgen` serve o app em `/app/` (`SUBGEN_WEB_DIR`); QR e link abrem o título e entram na sala. Sem GitHub Pages por enquanto)*
    - Link público: a versão web do fork (GitHub Pages) com `#/party/CODE`, que abre o app instalado quando houver e o site quando não.
    - Sala acessível de fora de casa: um servidor de salas público (relay WebSocket) ou o `stremio-subgen` exposto com HTTPS.
    - Cada pessoa toca o mesmo título com as próprias fontes (addons e servidor de streaming dela), sincronizando só play, pausa e posição.
    - QR code na tela da TV e no menu da party para entrar pelo celular.
  - [x] Sala de cinema testada e ajustada no celular (tela em pé e deitada), no app de desktop e na TV. *(feito no celular em pé e deitado: tela encostada nas poltronas, editor e rótulos legíveis; falta TV)*
- [x] **[ALL]** Transmitir do celular para a TV com um botão no player e na página do título (escolher a TV da rede e continuar do mesmo ponto). *(existe parcial: `PlayOnDevice` do núcleo; o servidor de streaming já descobre as TVs da rede)* *(feito: botão no player (continua do mesmo ponto) e "Tocar em <aparelho>" no menu de cada fonte; falta testar com TV real)*
- [x] **[ALL]** Suportar o servidor de streaming oficial do Stremio em todos os forks (web, Windows, Android, TVs), além do nosso: detectar qual está rodando e desligar só o que depender de recurso nosso (ex.: miniaturas reduzidas do `stremio-subgen`). *(feito: o fork roda com o servidor oficial; cada extra testa se existe e desliga sozinho. Configurações › Streaming › Serviços do fork mostra o estado)*
- [x] **[ALL]** Sincronização geral entre dispositivos (progresso, listas, preferências). *(feito: biblioteca e progresso já vão pela conta Stremio; o resto que o fork guarda em cada aparelho — listas próprias, escolhas por série, marcas de abertura, atalhos, filtros, ordem das fontes, extensões, avatar da party — vai pelo serviço do PC (`stremio-subgen` `/sync`), item por item, vence a mudança mais recente; na primeira vez o que o aparelho tinha fica guardado como cópia. HDR, Anime4K, endereço do servidor e tamanho da interface continuam por aparelho. Configurações → Integrações → Sincronizar entre dispositivos.)*
- [ ] **[ALL]** Manter compatibilidade total com o ecossistema de addons do Stremio.
- [x] **[ALL]** **Stremio Extensions** (separado dos add-ons): scripts com uma API própria (`stremio.player`, `meta`, `ui`, `subtitles`) e permissões que o usuário aprova na instalação (`player.read`, `player.control`, `metadata.read`, `ui.notify`, `ui.buttons`, `subtitles.add`, `network`). Cada uma roda isolada num iframe `sandbox` (origem opaca, CSP sem rede sem a permissão), sem acesso a conta, biblioteca ou outras extensões. Configurações → Integrações: instalar por link, aprovar, ligar/desligar, atualizar (pede de novo só se houver permissão nova) e remover. Documentação em `docs/EXTENSIONS.md`, exemplo em `docs/extensions/examples/pular-abertura`.

## P6 — Apps por plataforma

Base: o motor do Stremio (`stremio-core`) já é Rust, e o web já o roda como WASM. O que falta
em Rust é o "casco" de cada plataforma, com player nativo (mpv) em vez do `<video>` do navegador.
Os mesmos padrões dos outros projetos: casco nativo + núcleo Rust compartilhado (como o Pestana).

### Desktop (Windows) — fork do `stremio-shell-ng` (substituído pelo stremio-native)

Histórico: o repositório foi apagado; o app de PC agora é o [stremio-native](https://github.com/batatinhafcbatatinha-pixel/stremio-native).

[batatinhafcbatatinha-pixel/stremio-shell-ng](https://github.com/batatinhafcbatatinha-pixel/stremio-shell-ng): o shell
oficial já é Rust (WebView2 + mpv desenhando direto na janela).

- [x] Interface deste fork embutida (`web/` ao lado do `.exe`, porta fixa 11480). O mesmo servidor repassa ao
  servidor de streaming o que não é arquivo da interface: o servidor só libera CORS para as origens da Stremio.
- [x] Anime4K pelo mpv (shaders oficiais, modos A/B/C e rápidos), em Configurações › Aparelho.
- [x] Convive com o Stremio oficial (pipe e AppId próprios, atualizador oficial desligado); janela mínima 400×260.
- [x] Zip portátil (`scripts/fork-assets.ps1 -Package`). Testado: abre, carrega o catálogo e fala com o servidor.
- [x] Reprodução e Anime4K com vídeo real (filme de domínio público, 1080p): toca no mpv; o Anime4K liga e desliga durante o vídeo (GPU do app: 5% desligado, 89% em A rápido, 93–96% em A, num notebook).
- [x] Instalador (Inno Setup, `setup/Stremio.iss`): instala por usuário em `%LOCALAPPDATA%\Programs\Stremio Fork`, com associações próprias (`StremioFork.*`), sem tomar `stremio://` ou `magnet:` de outro app e sem abrir a página da Stremio ao desinstalar. Testado aqui: instala em silêncio, abre e entra na conta.
- [ ] Publicar o zip e o instalador em Releases.

### Celular (Android)

Casco Kotlin com WebView carregando a mesma interface (dos assets do APK) e player libmpv nativo
(HEVC, ASS, HDR). A ponte entre a interface e o mpv fala o mesmo protocolo do shell desktop, então
o `ShellVideo` do web funciona sem mudanças. O protocolo fica num crate Rust compartilhado pelos
dois cascos (JNI no Android). O servidor de streaming é o do PC, como na TV.
Repositório: [`stremio-mobile`](https://github.com/batatinhafcbatatinha-pixel/stremio-mobile).

- [x] Casco Kotlin + WebView + libmpv (decodificação por hardware) + núcleo Rust por JNI. Testado no
  S10e (Android 12) e no S26 (Android 17).
- [x] Streams tocam direto no mpv, sem o conversor HLS do servidor (TV ao vivo: 55 s → 13 s para abrir).
- [x] Voltar do Android: fecha menus e diálogos, sai do player, volta telas; só fecha o app na tela inicial.
- [x] Preview de frames na timeline (servidor de streaming do PC; não trava sem o serviço local).
- [x] Menu rápido pelo toque (engrenagem no menu ⋮): A-B, quadro a quadro, passo do salto, abertura,
  próxima fonte, assistir juntos.
- [x] Canais do YouTube em até 1080p (o servidor da TV entrega só a melhor variante do HLS).
- [x] Desempenho medido (S10e, 9 min de torrent): ~8% de CPU, ~316 MB estáveis, sem travadas.
- [x] APK de release assinado com chave própria (CI assina com os secrets do repositório).
- [x] Quadro a quadro exato pelo mpv (`frame-step`), testado no S26: 21,833 → 21,875 → 21,917 s e de volta.
- [x] Repositório público no GitHub.
- [ ] Cadastrar os secrets da chave de assinatura (o CI só gera APK assinado com eles).
- [ ] Trocar a instalação do S26 para o APK de release (a chave difere da debug: precisa desinstalar e entrar de novo).
- [x] Servidor de streaming no próprio celular: Node.js para Android (nodejs-mobile) rodando o `server.js` oficial, em 127.0.0.1:11470; instalação nova já usa ele, e o botão "Este celular" volta para ele. Testado no S24 Ultra (Android 17) com torrent público, ~7% de CPU. APK 44 → 47 MB. Sem ffmpeg (o mpv toca direto).
- [ ] Android TV: testar com controle remoto num aparelho real.

### LG TV (webOS)

Pacote `.ipk` (`pnpm run build:webos`), passo a passo no README. Testado numa LG 32LR600BPSA (webOS 8.5, Chrome 94).

- [x] App abre: o núcleo é recompilado sem WebAssembly reference types (`scripts/build-core-legacy.js`,
  só para as TVs) e o `.wasm` é lido por XHR, porque o `fetch` não lê `file://`.
- [x] Player próprio da TV (`WebOsVideo`), com o serviço de mídia ligado pelo `webOS.js`. O nome da
  plataforma ia em minúsculas e as TVs (LG e Samsung) caíam no player genérico; corrigido.
- [x] Faixas de áudio/legenda pedidas ao servidor do PC, não à própria TV (LG e Samsung).
- [x] Testado pelo controle: setas, OK, Voltar (menu → player → canal → início), menu rápido,
  velocidade 2x real, quadro a quadro, preview da timeline (0,4–2 s), torrent 720p (4 s) e TV ao vivo (6 s).
- [x] Interface maior: a TV desenha a página em 1920×1080 e o painel HD reduz para 1366×768, então
  100% na TV vale 1,75× (o zoom de Configurações › Interface vale por cima). Sem zoom extra no player.
- [x] Seek pelo controle: ←/→ pausa e mostra a tira estilo Netflix (5 cenas, a atual no meio); cada seta
  anda um passo; OK pula e volta a tocar, Voltar cancela. Antes a tira sumia sozinha 0,3 s depois de soltar a seta.
- [x] Tira logo acima da barra de progresso: o Chrome 94 já mede sem o zoom da página e o código dividia de
  novo pela escala (a tira ia para o topo). `getRectScale()` detecta o motor.
- [x] Setas mortas no player: a navegação por setas focava o `<input type="file">` invisível do arrastar
  arquivo e os atalhos se desligavam. O input fica desabilitado sem arrasto e só campo de texto bloqueia atalho.
- [ ] Demora para carregar os quadros da tira (torrent 1080p, servidor no PC): num trecho novo, a cena
  atual aparece aproximada em 0,6 s e exata em 2,6 s, a anterior em 3,9 s e a próxima em 5,8 s, uma depois
  da outra. Num trecho já visto, as três em ~0,9 s. Ideias: pedir as três ao mesmo tempo, pré-carregar o
  passo seguinte na direção da seta, usar a grade de miniaturas na hora enquanto o quadro exato não chega
  (sprite sheet do servidor, ver P1 › 1).
  *(as três ideias entraram depois dessa medição: vizinhas pedidas em paralelo assim que a cena atual chega,
  passos à frente e atrás da posição carregados antes, e a folha de miniaturas do serviço local na hora.
  Medido de novo só na Samsung; falta medir na LG)*
- [x] Abrir com `?streamingServerUrl=` não aplica o servidor na TV (precisa ir em Configurações › Streaming). *(feito: lido também em páginas `file:` das TVs)*
- [ ] Testar HDR, áudio multicanal e legendas internas num arquivo real.

### Samsung (o que a LG ensinou)

- [x] O `build:tizen` usa o mesmo núcleo sem reference types, a leitura do `.wasm` por XHR e o CSS sem
  `color-mix()` da LG: as Samsung até 2022 têm navegador anterior ao Chrome 96 e o app roda de `file://`.
  Testado numa Samsung com Tizen 9 (Chrome 120): abre, cores certas, posters em 8 s.
- [x] Testar numa Samsung real.

### Depois

- [x] Anime4K no navegador (WebGL2 sobre o `<video>`): lê o formato de shader do mpv (passes, BIND/SAVE/WIDTH/HEIGHT/WHEN) e roda os 115 passes oficiais; cada shader vira um pedaço baixado só quando o modo é ligado. Só em vídeos do servidor de streaming (precisa de CORS). Se a placa não der conta (mais de 25% dos quadros perdidos por 6 s), desliga sozinho naquele vídeo e avisa. Num Intel HD antigo (Haswell) nem o A rápido acompanha (~15 de 24 quadros/s), então ele desliga; feito para placas de vídeo de verdade.
- [x] Linux nativo: `linux/` no stremio-shell-ng, WebKitGTK transparente sobre o mpv (render API numa GtkGLArea), o núcleo do stremio-mobile para o protocolo do player e o servidor de streaming junto (fecha com o app). Abre magnet e `stremio://`. O CI monta o `.tar.gz` e o abre num display virtual. Testado no Ubuntu 24.04 (WSL): magnet, Sintel tocando pelo mpv, encerramento.
- [x] iPhone e iPad (`ios/` no stremio-mobile): mesma interface sobre o mpv (MPVKit), núcleo pela ABI em C; `.ipa` sem assinatura pelo CI do macOS. Usa o servidor do PC (o iOS não roda Node num app).
  - [ ] Testar num iPhone de verdade.
- [ ] macOS nativo.

## Notas técnicas

### Mapeamento do player da Samsung

`TizenVideo` (do `stremio-video`) toca com o AVPlay, num `<object type="application/avplayer">`.

- Eventos do AVPlay ligados: `onbufferingstart/progress/complete`, `oncurrentplaytime`, `onstreamcompleted`,
  `onsubtitlechange` (legendas internas) e, desde a correção, `onerror` (erro crítico → `unload`).
- Áudio e legenda internos: `getTotalTrackInfo` / `setSelectTrack`.
- Legendas externas: `withHTMLSubtitles`, desenhadas pelo app por cima do vídeo.
- `withStreamingServer`: pelo probe do servidor do PC, toca o arquivo direto ou pelo conversor.

---

## Ordem sugerida de execução
1. P0 (viabilidade Tizen) → 2. Preview de frames + D-pad + menu rápido → 3. Painel técnico + legendas + skip → 4. Source Intelligence + compatibilidade + HDR → 5. UI/descoberta + Live TV → 6. Processamento avançado → 7. Ecossistema → 8. Apps por plataforma (P6).
