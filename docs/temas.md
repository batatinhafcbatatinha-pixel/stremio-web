# Temas

O app vem com os 6 temas do Stremio (Blueberry, Lime, Night, Ocean, Paper, Vulcano) e com os
do fork (Cinema, AMOLED, Shinobi, Código, Vila da Folha). Eles ficam em **Configurações › Interface › Tema**.

Também dá para usar um tema próprio: um arquivo `.json` publicado em qualquer link `https`
(GitHub, Gist, um site seu). Cole o link em **Configurações › Interface › Tema por link** e
toque em **Usar**. O link fica salvo na conta, então o tema aparece em todos os aparelhos em
que você entrar (TV, PC, celular). Cada aparelho baixa o arquivo e guarda uma cópia, para abrir
já com o tema mesmo sem internet.

## Como criar um tema

Comece pelo [exemplo](temas/exemplo.json). Todos os campos são opcionais, menos `name`.

```json
{
    "name": "Meu tema",
    "scheme": "dark",
    "base": "night",
    "colors": { "accent-background-color": "#ff4f9a" },
    "font": { "family": "Nunito", "google": "Nunito:wght@400;600;700" },
    "background": { "image": "https://…/fundo.jpg", "dim": 0.75 },
    "cards": { "radius": "1rem" },
    "theater": { "curtain": "#5b1a8f", "seat": "#7a2bb8", "stage": "#08040f" }
}
```

| Campo | O que faz |
|---|---|
| `name` | Nome que aparece na lista (até 40 letras). |
| `scheme` | `dark` ou `light`: diz ao app se o fundo é escuro ou claro. |
| `base` | Tema do Stremio usado para o que você não mudar: `blueberry`, `lime`, `night`, `ocean`, `paper` ou `vulcano`. Sem ele, `night` (escuro) ou `paper` (claro). |
| `colors` | As cores do app (lista abaixo). |
| `font.family` | Nome da fonte. |
| `font.google` | A fonte no [Google Fonts](https://fonts.google.com), do jeito que aparece no link deles (`Nunito:wght@400;600;700`). Sem isso, a fonte precisa existir no aparelho. |
| `background.image` | Foto de fundo do app (link `https`). |
| `background.dim` | Quanto escurecer a foto, de `0` (nada) a `1` (preto). Padrão `0.6`. |
| `scene` | Cena animada desenhada pelo app, atrás das telas (some no player). Hoje existe `"vila-da-folha"`. Um tema por link pode usar as cenas do app, mas não pode trazer código próprio. |
| `cards.radius` | Arredondamento dos cartões e pôsteres: `0` (quadrado), `0.5rem`, `1rem`… |
| `theater` | Cores da sala de cinema da Watch Party: `curtain` (cortinas), `seat` (poltronas) e `stage` (fundo). |

### Cores

| Nome | Onde aparece |
|---|---|
| `background-color-primary` / `background-color-secondary` | Fundo (um degradê do primeiro para o segundo). |
| `foreground-color-primary` / `foreground-color-secondary` | Texto principal e texto apagado. |
| `surface-background-color` | Fundo de cartões, campos e botões discretos. |
| `accent-background-color` / `accent-foreground-color` | Cor de destaque (seleção, foco) e o texto em cima dela. |
| `action-background-color` / `action-foreground-color` | Botão principal (Play) e o texto em cima dele. |
| `modal-background-color` / `modal-backdrop-color` | Janelas por cima da tela e o escurecido atrás delas. |
| `overlay-background-color`, `drop-shadow-color` | Camadas sobre imagens e sombras. |
| `notice-color`, `filters-color`, `success-color`, `warning-color`, `danger-color` | Avisos, filtros, sucesso, alerta e erro. |

As cores aceitam `#rgb`, `#rrggbb`, `#rrggbbaa`, `rgb(…)`, `rgba(…)`, `hsl(…)`, `hsla(…)`,
`black`, `white` e `transparent`.

## Regras

- Só links `https`.
- O app confere o arquivo antes de usar. Se algo estiver errado (cor inválida, nome de cor
  desconhecido, link `http`), o tema não é aplicado e a mensagem diz o que foi.
- Nada de CSS solto, script ou HTML: o tema só troca cores, fonte, fundo e cantos.
- Não use logos, personagens ou imagens de filmes e séries que você não tenha direito de usar.
  Os temas do fork só lembram uma obra pelas cores e pela fonte.

## Temas do fork

| Tema | Ideia |
|---|---|
| Cinema | Veludo vermelho de sala de cinema. |
| AMOLED | Preto puro: economiza energia e fica melhor em TVs OLED. |
| Shinobi | Laranja ninja sobre azul-noite, inspirado em Naruto. Fonte Kanit. |
| Código | Verde sobre preto, inspirado em Matrix. Fonte Share Tech Mono, cartões quadrados. |
| Vila da Folha | Cena animada original inspirada na vila de Naruto: montanha com rostos esculpidos, barraca de lámen, bandeiras e folhas caindo. Muda com a hora (dia, pôr do sol, noite). No PC, o mouse dá profundidade e um movimento rápido solta vento nas folhas. Na TV: menos folhas, sem profundidade. Quem pede menos movimento no sistema vê a cena parada. |

Eles estão em `src/themes/forkThemes.js`, no mesmo formato de um tema por link.
