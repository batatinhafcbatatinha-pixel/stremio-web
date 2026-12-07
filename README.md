# Stremio Web — fork

Fork pessoal do [stremio-web](https://github.com/Stremio/stremio-web), focado na Samsung TV (Tizen), mas funciona nas outras plataformas. Abaixo, só o que muda em relação ao original.

## O que este fork adiciona

- **Preview de frames na barra de progresso** (estilo Netflix): miniatura ao passar o mouse ou arrastar; pelas setas, tira com a cena anterior, a atual e a próxima. As teclas de avançar e voltar do controle da TV também funcionam. Com o serviço local (`stremio-subgen`) rodando, ele monta de uma vez folhas com os quadros do vídeo inteiro, e a tira aparece na hora, sem um pedido por quadro.

  ![Barra no estilo TV: tira de cenas ao avançar pelo controle](docs/img/barra-tv.jpg)
- **Sincronização automática de legenda:** alinha a legenda ao áudio do vídeo ou a outra legenda. Corrige atraso, diferença de FPS (23,976 ↔ 25) e cortes ou comerciais diferentes entre releases.
- **Controle remoto da TV:** OK pausa e continua. ↓ leva à barra de botões do player (←/→ andam entre eles, OK aperta, ↑ ou Voltar voltam ao vídeo). ←/→ no vídeo escolhem o ponto de avanço: OK vai na hora, Voltar cancela e, sem apertar nada, o vídeo vai sozinho para o ponto em 2 s e continua tocando. O botão amarelo (ou o ⋯ da barra) abre um menu rápido sobre o vídeo, com legenda, atraso, áudio, velocidade, proporção e informações técnicas (nos canais ao vivo, sem velocidade e sem legenda quando não há legenda). Voltar fecha o menu antes de sair do player. Play, Pause e Stop funcionam. Vermelho abre as legendas, verde o áudio, azul as estatísticas e Info os detalhes. Os números 0–9 pulam para 0–90% do vídeo e Canal+ vai para o próximo episódio (ou canal). Nas configurações, a régua de zoom não muda nada ao passar por ela: as setas só andam e OK escolhe. Voltar fecha primeiro o menu aberto; no Descobrir, trocar filtros não empilha páginas, então Voltar sai direto. Onde não há mais nada para focar naquela direção, ↑/↓ rolam a tela (textos no fim das configurações, o topo da página de um título), e → na página de uma série vai para a lista de episódios.
- **Interface para TV:** foco, fontes e menus maiores (10-foot UI). Cada tela já abre com algo selecionado, as setas alcançam itens fora da tela e campos de texto mostram o foco. Sem desfoque de fundo, que pesa na GPU da TV. Na tela inicial, pôsteres maiores (5 por linha, como no Android TV) e cada linha anda para o lado pelo controle, com o próximo cartão cortado na borda, como na Netflix.
- **Voz (Samsung, 2021+):** "procurar Interstellar" abre a busca; play, pausa, parar, avançar, voltar, próximo e anterior controlam o player.
- **Pular abertura, recap e créditos:** tempos do IntroDB/TheIntroDB ou detectados pelo áudio (serviço local); OK pula; marcação manual pelo menu rápido.
- **Painel técnico:** resolução, codecs, bitrate, HDR (Dolby Vision, HDR10+, HDR10, HLG), mastering, decodificação HW/SW, quadros perdidos e buffer.
- **Controles avançados:** velocidade 0,25x–3x, saltos de 1 a 30 s, repetição A-B, quadro a quadro e atalhos personalizáveis.
- **Legendas:** prioridade para pt-BR (`pob`/`pt-br` agora são reconhecidas), atraso em passos de 100 ms pelo controle, carregar legenda por arquivo ou URL, idioma de áudio e legenda lembrado por série.
- **Fontes:** cada fonte mostra resolução, codec, HDR, origem (REMUX, WEB-DL…), áudio, tamanho e idioma, com aviso quando o aparelho não toca direto; ordenar por recomendado, qualidade, compatibilidade, tamanho ou áudio. Se a fonte falhar, o player passa para a próxima na mesma língua (uma fonte dublada troca por outra dublada) e avisa por 9 s; quando não há outra na mesma língua, o aviso diz isso. Enquanto carrega, o player diz o que está acontecendo: conectando, quantos pares e a velocidade, ou que ninguém está compartilhando a fonte.
- **Compatibilidade e HDR:** Configurações › Aparelho mostra quais formatos tocam direto, quais o servidor converte e quando o HDR vira SDR. No app desktop, HDR nativo ou convertido para SDR (tone mapping do mpv).
- **Idioma:** num aparelho novo, o app abre no idioma do aparelho (uma vez, e só se o idioma ainda for o inglês padrão). Textos que ainda vinham em inglês com o app em português foram traduzidos, e os nomes do menu lateral cabem sem "…" na TV.
- **Servidor de streaming na TV:** sem servidor, o aviso da tela inicial explica que na TV ele roda no PC e leva direto a Configurações › Streaming para informar o endereço (antes oferecia instalar pelo site, que só abria o navegador da TV). A lista de servidores sempre mostra, marcado, o que está em uso.
- **Só o que funciona no controle:** na TV somem Atalhos (Ctrl, Espaço, Esc), "Reproduzir URL", "Copiar detalhes", os "Copiar link" das fontes e a Ajuda que só abria o navegador. As sugestões da busca descartam as que não batem com o que foi digitado ("homem aranha" sugeria "Homemade").
- **Acabamento na TV:** Voltar na tela inicial sobe ao topo e, já no topo, pede um segundo Voltar para sair do app; nomes com entidades HTML ("O&apos;Dea") aparecem certos; add-on sem logo mostra a inicial colorida; as fontes não repetem "480p" e o tamanho em etiquetas; o título do destaque e as chaves liga/desliga têm foco arredondado; o item focado sai de baixo do cabeçalho fixo; o pôster focado cresce para cima sem cobrir o título; canal ao vivo não mostra ano.
- **Foco no lugar certo na TV:** fechar uma janela (como os detalhes de um add-on) devolve o foco a quem a abriu; a página de um episódio começa nas fontes (não no Trailer); voltar das fontes devolve o foco ao episódio; abrir as fontes de um canal leva o foco a elas e fechar volta ao botão; e a página de um título ganha foco mais cedo enquanto carrega.
- **TV sem sair do app sem querer:** na página de um título, a TV começa na fonte usada por último ou na primeira que toca no app; fontes que só abrem um site (WatchHub: Netflix, Disney+…) vão para o fim. A nota do IMDb não é mais um link na TV. Qualquer coisa que abriria o navegador da TV (e fecharia o app) pede um segundo OK.
- **TV ao vivo:** canais HLS ao vivo tocam direto (antes davam erro no servidor); CH+/CH− trocam de canal em addons de TV que listam os vizinhos; na guia, o programa no ar mostra quanto já passou, e na TV a página do canal começa nele (não num bloco que já passou). Canais sem grade publicada mostram blocos "Sem programação". O addon de TV ao vivo do fork ([stremio-livetv](https://github.com/batatinhafcbatatinha-pixel/stremio-livetv): canais oficiais e gratuitos do Brasil e dos EUA) é instalado sozinho quando roda no PC do servidor de streaming (porta 7862); a guia traz a programação real publicada pelas emissoras (TV Senado, TV Brasil e qualquer XMLTV). Se você remover o addon, ele não volta.
- **Descobrir:** filtros por ano, duração, nota IMDb e assistidos.
- **Tela inicial e detalhes:** recomendações pelo que você assiste (nunca o que você já viu), títulos semelhantes, filmografia do diretor, fundo do título em foco e listas Favoritos / Assistir novamente / Abandonei. O destaque grande do topo segue a opção "Mostrar Holofote": desligada, ele não aparece. Sem conta, a Biblioteca mostra o que foi adicionado neste aparelho (antes pedia login mesmo com títulos adicionados).
- **Estatísticas:** horas assistidas, por tipo, por mês, mais assistidos, gêneros e pessoas favoritas.
- **Assistir juntos:** menu rápido › Assistir juntos cria uma sala no serviço local e copia o link; quem abre assiste sincronizado (play, pausa, posição).
- **Sala de cinema (estilo party do Xbox 360):** durante o Assistir juntos, o vídeo vira a tela de um cinema e cada pessoa aparece como avatar numa poltrona, de costas, assistindo. Y no controle, E no teclado ou menu rápido › Reações abre a roda com 8 reações (engraçado, amei, uau, medo, triste, bravo, tédio, aplausos), e o avatar reage na hora para todo mundo. Em "Meu avatar" você monta o seu peça por peça (rosto, pele, corpo, cabelo, olhos, roupa, óculos, chapéu…); ↑ ↓ escolhe a peça e ← → troca. O visual fica salvo no aparelho e vai junto para a sala. Liga e desliga em menu rápido › Sala de cinema.

  ![Sala de cinema com os avatares reagindo](docs/img/sala-de-cinema.jpg)

  ![Editor "Meu avatar"](docs/img/meu-avatar.jpg)

- **Temas:** além dos 6 temas do Stremio, o fork traz Cinema, AMOLED, Shinobi, Código e **Vila da Folha** (Configurações › Interface › Tema), e aceita tema por link. O tema fica salvo na conta e vale em todos os aparelhos que usam este app: TV, PC (app desktop), navegador e celular. Como criar um: [docs/temas.md](docs/temas.md).

  A **Vila da Folha** é um desenho animado original, inspirado na vila de Naruto: a montanha com os rostos esculpidos, a barraca de lámen, bandeiras ao vento e folhas caindo. Segue o relógio (dia, pôr do sol e noite, com as janelas acesas). No PC, o mouse dá profundidade às camadas e um movimento rápido solta uma rajada de vento nas folhas. Na TV fica mais leve: menos folhas e sem o efeito de profundidade.

  | Dia | Pôr do sol | Noite |
  | --- | --- | --- |
  | ![Vila da Folha de dia](docs/img/vila-da-folha-dia.jpg) | ![Vila da Folha no pôr do sol](docs/img/vila-da-folha-por-do-sol.jpg) | ![Vila da Folha à noite](docs/img/vila-da-folha-noite.jpg) |

  | Vila da Folha | Cinema |
  | --- | --- |
  | ![Tema Vila da Folha](docs/img/tema-vila-da-folha.jpg) | ![Tema Cinema](docs/img/tema-cinema.jpg) |
  | **Shinobi** | **Código** |
  | ![Tema Shinobi](docs/img/tema-shinobi.jpg) | ![Tema Código](docs/img/tema-codigo.jpg) |
  | **AMOLED** | |
  | ![Tema AMOLED](docs/img/tema-amoled.jpg) | |
- **App de Windows em Rust:** interface do fork dentro do [stremio-shell-ng](https://github.com/batatinhafcbatatinha-pixel/stremio-shell-ng) (WebView2 + mpv), com **Anime4K** no player (modos A, B, C e versões rápidas, em Configurações › Aparelho) e janela que vai até 400×260.
- **X-Ray na pausa:** com o vídeo pausado, cartões com foto, ator e personagem (TVmaze para séries, com os convidados do episódio; Wikidata para filmes). Em animação, a faixa vira "Vozes": a voz original de cada personagem e, se o áudio que está tocando é português, embaixo quem dubla no Brasil, com o nome do personagem na dublagem (da [Dublagem Wiki](https://dublagem.fandom.com), sem chave). Com o áudio original, os nomes dos personagens ficam em inglês e os dubladores não aparecem. Em "Citados nesta cena" vem primeiro quem foi chamado pelo nome na legenda dos últimos 3 minutos.
- **Anime4K também no navegador:** os mesmos shaders do app de Windows rodando em WebGL2 sobre o vídeo (Configurações › Este navegador › Reprodução). Funciona nos vídeos do servidor de streaming; se a placa de vídeo não der conta, desliga sozinho naquele vídeo e avisa. Nas TVs não existe, porque o player nativo delas não entrega os quadros.
- **Legendas feitas por pessoas:** com o serviço local, o menu de legendas ganha "Legendas (feitas por pessoas)", buscadas em várias fontes (OpenSubtitles, SubDL, SubSource, Podnapisi, Gestdown…), sem tradução por IA.
- **Extensões:** scripts que mexem no app (botões no player, avisos, legendas), instalados por link em Configurações › Integrações. Cada uma roda isolada e só faz o que você aprovou. Como criar: [docs/EXTENSIONS.md](docs/EXTENSIONS.md).
- **Sincronizar entre dispositivos:** listas próprias, escolhas por série, marcas de abertura, atalhos, filtros, ordem das fontes e extensões vão de um aparelho para outro da mesma conta pelo serviço local (Configurações › Integrações). Biblioteca e progresso já iam pela conta Stremio. O ponto exato onde você parou também vai: o player grava ao pausar, a cada 20 s e ao sair, e no outro aparelho o título continua daquele segundo (com o aviso "Continuando de 00:08:04, onde você parou em outro aparelho"), mesmo que o aparelho receba o ponto já com o vídeo aberto. A conta Stremio sozinha guarda o progresso só de tempos em tempos.
- **Celular sem PC:** o [app Android](https://github.com/batatinhafcbatatinha-pixel/stremio-mobile) traz o próprio servidor de streaming, então torrents tocam só com o celular.
- **Legendas por IA local (opcional):** o botão "Gerar legenda com IA" transcreve e traduz o arquivo atual pelo serviço local `stremio-subgen`, que roda no seu PC. Só aparece se o serviço estiver rodando.

## Instalar

| Plataforma | Situação |
|---|---|
| PC Windows | ✅ App do fork ([abaixo](#pc-windows)) |
| PC Linux | ✅ App do fork com o servidor de streaming junto ([abaixo](#pc-linux-e-macos)); testado no Ubuntu 24.04 |
| PC macOS | ⚠️ Pelo navegador, montando você mesmo ([abaixo](#pc-linux-e-macos)) |
| Samsung TV (Tizen) | ✅ Pacote pronto, instalação pelo modo desenvolvedor ([abaixo](#samsung-tv-tizen)); ainda não testado numa TV |
| LG TV (webOS) | ✅ Testado numa LG 32LR600BPSA (webOS 8.5): instalação pelo modo desenvolvedor ([abaixo](#lg-tv-webos)) |
| Android (celular) / Android TV | ✅ App com player mpv ([stremio-mobile](https://github.com/batatinhafcbatatinha-pixel/stremio-mobile)); testado em celular |
| iPhone / iPad | 🚧 `.ipa` sem assinatura para AltStore/SideStore/Sideloadly ([stremio-mobile](https://github.com/batatinhafcbatatinha-pixel/stremio-mobile#iphone-e-ipad)); usa o servidor do PC; compila, mas ainda não testado num aparelho |

Em todos os aparelhos, os torrents e as conversões de formato passam pelo **servidor de streaming**. Os apps de PC (Windows e Linux) e o de Android trazem o seu; nas TVs e no iPhone, deixe o app do PC aberto e, em Configurações › Streaming, use `http://IP_DO_PC:11470`.

### PC Windows

O app de Windows vem do fork do shell em Rust: [stremio-shell-ng](https://github.com/batatinhafcbatatinha-pixel/stremio-shell-ng).

1. Baixe o `StremioFork-portable.zip` em [Releases do shell](https://github.com/batatinhafcbatatinha-pixel/stremio-shell-ng/releases).
2. Extraia e abra `stremio-shell-ng.exe`. Ele usa o WebView2, que já vem no Windows 10 e 11.

Ele convive com o Stremio oficial instalado e não se atualiza sozinho para o oficial.

Para montar o zip a partir do código (Rust e Node instalados):
```powershell
# no stremio-web
npx pnpm@11 install
npx pnpm@11 run build
# no stremio-shell-ng, ao lado
cargo build --release
.\scripts\fork-assets.ps1 -Package   # gera dist\StremioFork-portable.zip
```

### PC Linux e macOS

**Linux:** o app do fork fica no [stremio-shell-ng](https://github.com/batatinhafcbatatinha-pixel/stremio-shell-ng#linux), ao lado do de Windows: a mesma interface sobre o mpv, com o servidor de streaming junto. Baixe `stremio-fork-linux-x86_64.tar.gz` nos artefatos do workflow "Linux", extraia e rode `./install.sh` (precisa do WebKitGTK 4.1 e do libmpv: no Ubuntu, `sudo apt install libwebkit2gtk-4.1-0 libmpv2`).

**macOS** (ou Linux sem o app): ainda não há app nativo. Dá para usar a interface do fork no navegador com o servidor de streaming oficial em Docker. O servidor só aceita a interface oficial; `NO_CORS=1` libera a sua, mas libera também qualquer site aberto no navegador, por isso deixe-o preso ao `127.0.0.1`:
```sh
docker run -d --name stremio-server -p 127.0.0.1:11470:11470 -e NO_CORS=1 stremio/server
npx pnpm@11 install && npx pnpm@11 run build
npx serve -s build -l 8080
```
Abra `http://localhost:8080` e, em Configurações › Streaming, use `http://127.0.0.1:11470`. O vídeo toca no player do navegador, então formatos que ele não abre passam pela conversão do servidor.

### Samsung TV (Tizen)

A Samsung só instala apps fora da loja com o **modo desenvolvedor** ligado e o pacote assinado com um certificado seu. É feito uma vez; depois, atualizar é só repetir os passos 5 e 6.

**1. Ligue o modo desenvolvedor na TV**
1. PC e TV na mesma rede. Anote o IP do PC (`ipconfig` no Windows).
2. Na TV, abra **Apps**. Com o painel de apps aberto, digite **1 2 3 4 5** no controle (no controle sem números, use o teclado numérico da tela).
3. Ative **Developer mode**, digite o IP do PC e confirme.
4. Desligue a TV da tomada por uns segundos e ligue de novo.
5. Anote o IP da TV (Configurações › Geral › Rede › Status da rede).

**2. Instale o Tizen Studio no PC**
1. Baixe o [Tizen Studio](https://developer.tizen.org/development/tizen-studio/download) (versão com CLI).
2. No **Package Manager**, aba *Extension SDK*: instale **TV Extensions** e **Samsung Certificate Extension**.
3. Coloque a pasta `tizen-studio/tools` e `tizen-studio/tools/tizen-core` no PATH (para os comandos `sdb` e `tz`). O build acha o `tz` sozinho em `C:	izen-studio`; versões antigas do Tizen Studio usam `tizen-studio/tools/ide/bin` e o comando `tizen`, que também funciona.

**3. Conecte o PC à TV**
```
sdb connect IP_DA_TV
sdb devices
```
Anote o nome do aparelho que aparece em `sdb devices`.

**4. Crie o certificado Samsung**
1. No Tizen Studio: **Tools › Certificate Manager › +** › **Samsung**, tipo **TV**.
2. Dê um nome ao perfil (ex.: `stremio-fork`) e entre com sua conta Samsung.
3. No certificado de distribuidor, escolha privilégio **Public** e confira se o **DUID da TV** está na lista (com a TV conectada pelo passo 3 ele aparece sozinho).
4. Tem que ser certificado **Samsung**: com o certificado público do Tizen a TV recusa a instalação ("Invalid certificate chain").

**5. Gere o pacote**
```
npx pnpm@11 install
npx pnpm@11 run build:tizen -- --profile stremio-fork
```
O `.wgt` assinado fica em `dist-tizen/`. Antes, gere uma vez o núcleo das TVs (`core-legacy/`, o mesmo da LG; veja o passo do `build-core-legacy.js` na seção da LG): ele roda nas Samsung com navegador antigo (até 2022) e é lido por XHR, porque o app abre de `file://`.

**6. Instale**
```
tz install -p dist-tizen/StremioFork.wgt -e IP_DA_TV:26101
```
(Tizen Studio antigo: `tizen install -n dist-tizen/StremioFork.wgt -t NOME_DO_APARELHO`.) Reinstalar apaga as configurações do app na TV: ponha de novo o endereço do servidor de streaming.
O app aparece em Apps como **Stremio Fork**.

**Servidor de streaming:** a TV não roda o servidor de streaming (torrents, conversão de formatos e miniaturas do preview). Deixe o Stremio aberto no PC e, no app da TV, vá em Configurações › Streaming e coloque `http://IP_DO_PC:11470`. O serviço local opcional (`stremio-subgen`: legendas por IA, detecção de abertura, assistir juntos) é achado sozinho no mesmo PC, na porta 7861.

**Se algo der errado**
- `sdb connect` falha: confira o IP do PC no modo desenvolvedor da TV e se os dois estão na mesma rede.
- A instalação recusa o certificado: o DUID da TV não está no certificado; crie de novo com a TV conectada.
- O app some depois de um tempo: o certificado de desenvolvedor vence; gere outro e reinstale.


### LG TV (webOS)

**1. Modo desenvolvedor na TV:** instale o app **Developer Mode** da LG Content Store, entre com uma conta de desenvolvedor LG (grátis), ligue **Dev Mode Status** (a TV reinicia) e depois **Key Server**. Anote o IP e a senha (passphrase) da tela.

**2. Ferramenta da LG no PC:** `npm install -g @webos-tools/cli`

**3. Conecte a TV** (troque IP e senha):
```
ares-setup-device --add lgtv --info "{'host':'IP_DA_TV','port':'9922','username':'prisoner'}"
ares-novacom --device lgtv --getkey
ares-setup-device --modify lgtv --info "{'privatekey':'lgtv_webos','passphrase':'SENHA'}"
ares-device --device lgtv --system-info
```

**4. Núcleo para TVs com navegador antigo (uma vez por versão do núcleo).** As LG de 2022–2023 usam Chrome 94, e o núcleo publicado usa um recurso do WebAssembly (reference types) que só existe no Chrome 96+. O script recompila a mesma versão sem ele:
```
git clone --depth 1 --branch stremio-core-web-v0.68.0 https://github.com/Stremio/stremio-core.git ../stremio-core
cd ../stremio-core/stremio-core-web && npm install
RUSTFLAGS="-C target-cpu=mvp -C target-feature=+mutable-globals,+nontrapping-fptoint,+bulk-memory,+multivalue,+sign-ext" cargo +1.95 build --release --target wasm32-unknown-unknown
cargo +1.95 install wasm-bindgen-cli --version 0.2.121 --locked
cd ../../stremio-web && node scripts/build-core-legacy.js ../stremio-core
```
A versão do núcleo e do `wasm-bindgen` são as do `@stremio/stremio-core-web` instalado.

**5. Monte e instale**
```
npx pnpm@11 run build:webos
ares-install --device lgtv dist-webos/io.github.batatinha.stremio_0.2.0_all.ipk
```
O app aparece como **Stremio Fork**. Em Configurações › Streaming, adicione e selecione `http://IP_DO_PC:11470`.

O modo desenvolvedor da LG expira em 50 horas; o app Developer Mode tem um botão para estender.

## Legal

Projeto não oficial, sem ligação com a Stremio ou a Smart Code. Não hospeda nem distribui conteúdo. O que você assiste vem dos addons que você instala, e a responsabilidade pelo uso é sua.

## Licença

[GPL-2.0](LICENSE.md), a mesma do projeto original.

## Créditos

- [Stremio / Smart Code](https://github.com/Stremio): stremio-web, stremio-video, stremio-core e o servidor de streaming.
- [IntroDB](https://introdb.app) e [TheIntroDB](https://skipdb.tv): tempos de abertura e créditos.
