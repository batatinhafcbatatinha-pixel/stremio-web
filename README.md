# Stremio Web — fork

Fork pessoal do [stremio-web](https://github.com/Stremio/stremio-web), focado na Samsung TV (Tizen), mas funciona nas outras plataformas. Abaixo, só o que muda em relação ao original.

## O que este fork adiciona

- **Preview de frames na barra de progresso** (estilo Netflix): miniatura ao passar o mouse ou arrastar; pelas setas, tira com a cena anterior, a atual e a próxima. As teclas de avançar e voltar do controle da TV também funcionam.
- **Sincronização automática de legenda:** alinha a legenda ao áudio do vídeo ou a outra legenda. Corrige atraso, diferença de FPS (23,976 ↔ 25) e cortes ou comerciais diferentes entre releases.
- **Controle remoto da TV:** OK (ou o botão amarelo) abre um menu rápido sobre o vídeo, com legenda, atraso, áudio, velocidade, proporção e informações técnicas. Voltar fecha o menu antes de sair do player. Play, Pause e Stop funcionam. Vermelho abre as legendas, verde o áudio, azul as estatísticas e Info os detalhes. Os números 0–9 pulam para 0–90% do vídeo e Canal+ vai para o próximo episódio (ou canal).
- **Interface para TV:** foco, fontes e menus maiores (10-foot UI). Cada tela já abre com algo selecionado, as setas alcançam itens fora da tela e campos de texto mostram o foco. Sem desfoque de fundo, que pesa na GPU da TV.
- **Voz (Samsung, 2021+):** "procurar Interstellar" abre a busca; play, pausa, parar, avançar, voltar, próximo e anterior controlam o player.
- **Pular abertura, recap e créditos:** tempos do IntroDB/TheIntroDB ou detectados pelo áudio (serviço local); OK pula; marcação manual pelo menu rápido.
- **Painel técnico:** resolução, codecs, bitrate, HDR (Dolby Vision, HDR10+, HDR10, HLG), mastering, decodificação HW/SW, quadros perdidos e buffer.
- **Controles avançados:** velocidade 0,25x–3x, saltos de 1 a 30 s, repetição A-B, quadro a quadro e atalhos personalizáveis.
- **Legendas:** prioridade para pt-BR (`pob`/`pt-br` agora são reconhecidas), atraso em passos de 100 ms pelo controle, carregar legenda por arquivo ou URL, idioma de áudio e legenda lembrado por série.
- **Fontes:** cada fonte mostra resolução, codec, HDR, origem (REMUX, WEB-DL…), áudio, tamanho e idioma, com aviso quando o aparelho não toca direto; ordenar por recomendado, qualidade, compatibilidade, tamanho ou áudio. Se a fonte falhar, o player passa para a próxima.
- **Compatibilidade e HDR:** Configurações › Aparelho mostra quais formatos tocam direto, quais o servidor converte e quando o HDR vira SDR. No app desktop, HDR nativo ou convertido para SDR (tone mapping do mpv).
- **TV ao vivo:** canais HLS ao vivo tocam direto (antes davam erro no servidor); CH+/CH− trocam de canal em addons de TV que listam os vizinhos; na guia, o programa no ar mostra quanto já passou.
- **Descobrir:** filtros por ano, duração, nota IMDb e assistidos.
- **Tela inicial e detalhes:** recomendações pelo que você assiste (nunca o que você já viu), títulos semelhantes, filmografia do diretor, fundo do título em foco e listas Favoritos / Assistir novamente / Abandonei.
- **Estatísticas:** horas assistidas, por tipo, por mês, mais assistidos, gêneros e pessoas favoritas.
- **Assistir juntos:** menu rápido › Assistir juntos cria uma sala no serviço local e copia o link; quem abre assiste sincronizado (play, pausa, posição).
- **App de Windows em Rust:** interface do fork dentro do [stremio-shell-ng](https://github.com/batatinhafcbatatinha-pixel/stremio-shell-ng) (WebView2 + mpv), com **Anime4K** no player (modos A, B, C e versões rápidas, em Configurações › Aparelho) e janela que vai até 400×260.
- **Legendas por IA local (opcional):** o botão "Gerar legenda com IA" transcreve e traduz o arquivo atual pelo serviço local `stremio-subgen`, que roda no seu PC. Só aparece se o serviço estiver rodando.

## Instalar

| Plataforma | Situação |
|---|---|
| PC Windows | ✅ App do fork ([abaixo](#pc-windows)) |
| PC Linux / macOS | ⚠️ Pelo navegador, montando você mesmo ([abaixo](#pc-linux-e-macos)) |
| Samsung TV (Tizen) | ✅ Pacote pronto, instalação pelo modo desenvolvedor ([abaixo](#samsung-tv-tizen)); ainda não testado numa TV |
| LG TV (webOS) | 🚧 Planejado |
| Android TV / Google TV | 🚧 Planejado (app com player mpv, ver [ROADMAP](ROADMAP.md)) |
| Android (celular) | 🚧 Planejado (mesmo app da Android TV) |
| iPhone / iPad | 🚧 Sem previsão (a Apple só permite instalar fora da loja assinando o app) |

Em todos os aparelhos, os torrents e as conversões de formato passam pelo **servidor de streaming**, que roda no PC. Nas TVs e no celular, deixe o app do PC aberto e, em Configurações › Streaming, use `http://IP_DO_PC:11470`.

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

Ainda não há app nativo (o shell em Rust é só de Windows). Dá para usar a interface do fork no navegador com o servidor de streaming oficial em Docker. O servidor só aceita a interface oficial; `NO_CORS=1` libera a sua, mas libera também qualquer site aberto no navegador, por isso deixe-o preso ao `127.0.0.1`:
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
3. Coloque a pasta `tizen-studio/tools` e `tizen-studio/tools/ide/bin` no PATH (para os comandos `sdb` e `tizen`).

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

**5. Gere o pacote**
```
npx pnpm@11 install
npx pnpm@11 run build:tizen -- --profile stremio-fork
```
O `.wgt` assinado fica em `dist-tizen/`.

**6. Instale**
```
tizen install -n dist-tizen/StremioFork.wgt -t NOME_DO_APARELHO
```
O app aparece em Apps como **Stremio Fork**.

**Servidor de streaming:** a TV não roda o servidor de streaming (torrents, conversão de formatos e miniaturas do preview). Deixe o Stremio aberto no PC e, no app da TV, vá em Configurações › Streaming e coloque `http://IP_DO_PC:11470`. O serviço local opcional (`stremio-subgen`: legendas por IA, detecção de abertura, assistir juntos) é achado sozinho no mesmo PC, na porta 7861.

**Se algo der errado**
- `sdb connect` falha: confira o IP do PC no modo desenvolvedor da TV e se os dois estão na mesma rede.
- A instalação recusa o certificado: o DUID da TV não está no certificado; crie de novo com a TV conectada.
- O app some depois de um tempo: o certificado de desenvolvedor vence; gere outro e reinstale.

## Legal

Projeto não oficial, sem ligação com a Stremio ou a Smart Code. Não hospeda nem distribui conteúdo. O que você assiste vem dos addons que você instala, e a responsabilidade pelo uso é sua.

## Licença

[GPL-2.0](LICENSE.md), a mesma do projeto original.

## Créditos

- [Stremio / Smart Code](https://github.com/Stremio): stremio-web, stremio-video, stremio-core e o servidor de streaming.
- [IntroDB](https://introdb.app) e [TheIntroDB](https://skipdb.tv): tempos de abertura e créditos.
