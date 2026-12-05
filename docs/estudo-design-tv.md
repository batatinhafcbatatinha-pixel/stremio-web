# Estudo: tamanhos na TV comparados com os apps de streaming

Item do ROADMAP §12: tirar ideias do design dos apps de streaming, principalmente de tamanho
(texto, pôsteres, espaçamento, foco a 3 m), sem mudar muito o design atual.

Feito em 05/12/2026. Medidas do app tiradas no Chrome do PC em modo TV (`localStorage ui.tv = 1`,
1920×1080), não na TV. Todos os números estão em pixels de uma tela 1080p.

As medidas são do tamanho padrão: zoom 100% em Configurações, que na TV vira escala 1,75. A pessoa
pode mudar o zoom (75% a 175%), e tudo cresce ou diminui junto. Por isso as ideias abaixo mexem
nos textos que ficam pequenos *em relação ao resto*: aumentar o zoom faz o texto pequeno crescer
junto com os pôsteres e não corrige a proporção.

## 1. O que as referências dizem

Os guias de Netflix, Disney+, HBO Max, Prime Video e Globoplay não são públicos. As regras com
números vêm dos guias das plataformas onde esses apps rodam, e o que dá para ver dos apps vem de
reportagens sobre a reformulação da Netflix em 2025.

| Assunto | Referência | Em px 1080p |
|---|---|---|
| Texto corrido, mínimo | Amazon Fire TV: pelo menos 14sp, "cerca de 28 px em 1080p" | **28** |
| Texto, ponto de partida | Smashing Magazine (2025): "24 px deve ser o ponto de partida na TV" | 24 |
| Escala de texto do tvOS | Corpo 29, legenda 23–25, títulos 38–76 (tabela de tipografia do tvOS; a página da Apple não abriu, então os números precisam ser conferidos) | 23–76 |
| Altura de linha | Samsung: 1,2 a 1,4 vez o tamanho da letra | — |
| Margem de segurança (overscan) | Android e Amazon: 5% da tela | 96 dos lados, 54 em cima e embaixo |
| Margem do tvOS | 80 pt dos lados, 60 pt em cima e embaixo (1 pt = 1 px na tela 1080p do tvOS) | 80 / 60 |
| Pôster, 5 por linha | Android TV: cartão de 124 dp | 248 |
| Espaço entre cartões | Android TV: 20 dp | 40 |
| Foco | Android TV (Compose): o cartão focado cresce 10% (`focusedScale = 1.1f`); o exemplo oficial usa 5%. A Apple levanta o item focado com sombra. | +5% a +10% |
| Netflix 2025 | Cartões maiores e menos títulos por linha (~6 em vez de ~7). O cartão focado se abre com sinopse e detalhes. Menu foi para o topo. | — |

## 2. O que o app tem hoje (TV, 1920×1080)

| Elemento | Hoje | Referência | Situação |
|---|---|---|---|
| Texto base (títulos dos cartões, busca) | 24,5 | 24–28 | ok, no limite de baixo |
| Título das linhas ("Popular - Movie") | 39 | tvOS 38–48 | ok |
| Rótulos da barra lateral (Board, Discover…) | **19,6** | ≥ 24 | pequeno |
| Detalhes: sinopse | **23** | 28 | pequeno para texto corrido |
| Detalhes: GENRES / CAST / WRITERS | **19,9** | ≥ 24 | pequeno |
| Detalhes: "MORE LIKE THIS" | **20,8** | título de seção, ~38 | muito pequeno para um título |
| Detalhes: "Subscription", "Rent, Buy" | **19,9** | ≥ 24 | pequeno |
| Discover: sinopse no painel | 24,5 | 28 | ok, poderia subir |
| Pôster no Board | 237 × 346, 6 por linha | 248 com 5 por linha; Netflix ~6 | ok |
| Espaço entre pôsteres | 49 | 40 | ok |
| Pôster no Discover (grade + painel) | 174 × 255, 4 por linha | — | ok, o painel ocupa o lado |
| Barra de cima | 135 de altura; busca começa em y = 28 | margem de 54–60 | a barra fica na faixa de overscan |
| Margem direita das linhas | 60 | 80–96 | um pouco justa |
| Ícones da barra lateral | 54 | — | ok |
| Foco | contorno branco de 4 px, sem aumentar | +5% a +10% e destaque | só contorno |

Resumo: o tamanho dos pôsteres e dos títulos já está no padrão dos apps grandes. O que fica atrás
são os **textos pequenos** (abaixo de 24 px) e o **foco**, que só desenha contorno.

## 2b. O que as fotos dos apps mostram (51 telas de TV)

51 fotos da versão de TV, guardadas fora do repositório (só para consulta): Netflix 12, HBO Max 14,
Disney+ 10, Apple TV 6, Prime Video 9. Três delas são prints diretos de 1920×1080 (Netflix 01,
HBO Max 05 e 10) e foram medidas em pixel real; as outras são fotos de TV ou prints em outra
resolução e servem só para ver o padrão.

Medidas em pixel real:

| | Netflix | HBO Max |
|---|---|---|
| Título das linhas | ~30 px, cinza quando a linha não está focada | ~28 px, negrito branco |
| Texto dos cartões e dados (ano • duração • classificação) | ~26 px | 24–28 px |
| Margem esquerda do conteúdo | 68 px | 130 px (depois da barra de ícones) |
| Espaço entre cartões | ~18 px | ~40 px |
| Foco | cartão maior, borda branca, sinopse aparece embaixo | borda branca de ~3 px |

O que **os cinco fazem igual**:

1. **Botão focado fica branco com texto escuro.** Play, Trailer, abas, menus e os pills: em todos,
   o item focado inverte as cores. Nenhum usa só um contorno.
2. **Cartão focado se destaca do resto:** borda branca e o cartão cresce um pouco (Apple, Disney+,
   Prime) ou se abre maior (Netflix). O cartão inteiro cresce, não só a imagem dentro dele.
3. **Nenhum texto pequeno:** o menor texto visível (dados, rótulos) fica em 22–26 px; a sinopse,
   em 26–28 px. Títulos de seção ficam em 28–32 px, mais discretos que o nome do título.
4. **Página de detalhes:** imagem de fundo na tela toda, logo do título, uma linha de dados,
   sinopse de 2–3 linhas, botão principal grande e os outros como círculos só com ícone. O app já
   segue esse desenho.
5. **Linhas que continuam para fora da tela à direita** (um cartão cortado mostra que há mais).
6. **Navegação:** Netflix e Prime com abas em texto no topo; HBO, Disney+ e Apple com barra de
   ícones à esquerda que abre com os nomes quando focada. As duas formas são comuns.

O que só alguns fazem e fica para depois (mudança grande): abas Episódios / Sugeridos / Detalhes na
página do título (HBO, Disney+, Prime, Apple), linhas "Top 10" com número grande (Netflix, Apple),
guia de canais ao vivo (Disney+, HBO).

## 3. Ideias, da mais barata para a mais cara

Todas mantêm o design atual; só mudam tamanho e foco na TV (regras dentro de `html.tv`).

1. **Piso de 24 px para qualquer texto na TV.** Sobe os rótulos da barra lateral, os rótulos de
   Detalhes (GENRES, CAST…), "Subscription"/"Rent, Buy" e afins. Só tamanho de letra.
2. **Texto corrido em 28 px.** Sinopse em Detalhes e no painel do Discover, com altura de linha
   1,4 (Samsung).
3. **Títulos de seção em Detalhes do tamanho dos títulos das linhas do Board** ("MORE LIKE THIS"
   de 21 para ~39).
4. **Foco que cresce um pouco.** Pôster focado com `transform: scale(1.06)` e sombra, além do
   contorno. Usar só `transform` (a GPU da Samsung anima sem repintar a tela; o problema do
   Board em e6911708 foi repintura de `background-image`). Medir na TV se uma seta continua sem
   travar.
5. **Margens de segurança.** Descer a barra de cima uns 25 px (busca e avatar fora da faixa de
   overscan) e deixar 80 px à direita das linhas. Mexe em layout, então vem depois dos outros.
6. **Foco inicial do Board.** Na medição, o Board abriu com o foco em "See All" da primeira linha,
   não no primeiro pôster. Os apps grandes começam no primeiro cartão. Conferir na TV e, se
   acontecer lá, marcar a primeira linha de pôsteres com `data-autofocus`.

### Feito (05/12/2026), só na TV

Regras em `src/common/tv.less` (`.tv-text()` e `.tv-focus-fill()`), aplicadas nos componentes:

- Botão focado branco com texto escuro: Play/Continuar, Trailer, Listas, Compartilhar, biblioteca,
  assistido, nota, pills de gênero/elenco, "Install addons" e os botões do painel do Discover.
  A cor de destaque usada antes no foco (`color-mix`) não funciona no navegador das TVs
  (Chromium 85–94), então lá o foco era só o contorno.
- Pôster focado cresce 6% (só `transform`).
- Nenhum texto abaixo de 24 px em Detalhes e no Discover: rótulos e pills de gênero/elenco,
  nomes e descrições das fontes, rótulos dos grupos de addons, títulos e datas dos episódios,
  botões. Sinopse em 28 px (altura de linha 1,5). "More like this" em ~32 px.
- Medido de novo no Chrome em modo TV: Board, Discover e Detalhes (filme e série) sem nenhum texto
  abaixo de 24 px. Falta testar na TV.

Fica para os temas (mudança grande): cartão focado que se abre com sinopse (Netflix 2025), menu
no topo no lugar da barra lateral, área de destaque grande no topo do Board.

## 4. Desktop, web e celular (67 telas de ~15 serviços)

Prints de Netflix, Prime Video, Hulu, Disney+, Peacock, Tubi, Plex, Crunchyroll, Globoplay,
Paramount+, Apple TV, Rakuten TV/Viki, Pluto TV, MUBI, DAZN e YouTube (24 desktop, 22 web,
21 celular). Medidas em pixel lógico, nos prints tirados direto do aparelho.

O que quase todos fazem, e como o app está:

| Padrão | Nos apps | No app |
|---|---|---|
| Barra de abas embaixo no celular, 4–5 ícones com nome | todos | já tem |
| ~3 pôsteres por linha no celular, o 4º aparecendo cortado | todos | já tem |
| Título da linha no celular | 16–18 px, negrito (Hulu 18, Prime 15–16) | 22 px → **18 px seminegrito** |
| Margem lateral no celular | 16–24 px | 21 px, já está |
| Sinopse no desktop | 14–16 px | 13 px → **15 px** |
| Sinopse no celular | 13–15 px | 12 px → **14 px** |
| Um botão principal cheio e o resto em ícones | todos | já tem (Play/Continuar na cor de destaque) |
| Destaque grande no topo da Home | quase todos | não tem (mudança grande) |
| Filtros em pílula no topo da Home do celular (Tudo/Filmes/Séries) | Prime, Hulu, Tubi, Peacock, Pluto, Viki | não tem (mudança grande) |
| Linhas no desktop que passam da borda, com seta | quase todos | o Board mostra só o que cabe e tem "See All" |

### Feito (05/12/2026), fora da TV

- `Details/Hero/Description.less`: sinopse em 1,0625rem (~15 px) no desktop, 1rem (14 px) no
  celular e no desktop baixo. A TV continua com 28 px.
- `MetaRow/styles.less`: título da linha em 1,3rem (~18 px), peso 600, só em telas até 640 px.
- Conferido no Chrome em 1600×1000 e 390×844 (user agent de Android).

## Fontes

- [Amazon Fire TV — Design and User Experience Guidelines](https://developer.amazon.com/docs/fire-tv/design-and-user-experience-guidelines.html)
- [Android TV — Layouts](https://developer.android.com/design/ui/tv/guides/styles/layouts)
- [Android TV — Cards](https://developer.android.com/design/ui/tv/guides/components/cards)
- [Android TV — Typography](https://developer.android.com/design/ui/tv/guides/styles/typography)
- [androidx.tv.material3 CardDefaults](https://developer.android.com/reference/kotlin/androidx/tv/material3/CardDefaults)
- [Samsung Smart TV — Apps Screen](https://developer.samsung.com/tv/design/apps-screen)
- [Apple HIG — Designing for tvOS](https://developer.apple.com/design/human-interface-guidelines/designing-for-tvos)
- [Smashing Magazine — Designing For TV, Part 2 (2025)](https://smashingmagazine.com/2025/09/designing-tv-principles-patterns-practical-guidance/)
- [Netflix Tudum — Netflix's New Layout](https://www.netflix.com/tudum/articles/netflix-new-tv-layout)
- [What's on Netflix — TV redesign test](https://www.whats-on-netflix.com/news/netflix-tv-app-redesign-test-sidebar-menu/)
