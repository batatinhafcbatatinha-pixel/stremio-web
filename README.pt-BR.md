[English](README.md) | **Português (Brasil)**

# Stremio Web (fork)

Fork do [stremio-web](https://github.com/Stremio/stremio-web). Começou como app para TV Samsung e ainda puxa para esse lado, mas roda em qualquer navegador. Aqui está só o que muda em relação ao original.

Os mesmos recursos existem no [app de TV](https://github.com/batatinhafcbatatinha-pixel/stremio-tv), no [app de Android](https://github.com/batatinhafcbatatinha-pixel/stremio-mobile) e no [app nativo de PC](https://github.com/batatinhafcbatatinha-pixel/stremio-native).

## X-Ray

Pausou, aparecem cartões com foto, ator e personagem de quem está na cena: quem a legenda dos últimos minutos chamou pelo nome. O elenco vem do TVmaze (séries, com os convidados do episódio) e do Wikidata (filmes). Em animação, a faixa mostra as vozes, e se o áudio estiver em português aparece também quem dubla no Brasil, tirado da [Dublagem Wiki](https://dublagem.fandom.com). Com o [stremio-subgen](https://github.com/batatinhafcbatatinha-pixel/stremio-subgen/blob/main/README.pt-BR.md) no seu PC, ele também reconhece os rostos no quadro pausado. Os apps de PC, Android, iPhone e das TVs recentes fazem isso sozinhos.

![X-Ray na pausa, no app de TV](docs/img/xray.jpg)

## Assistir juntos

No menu rápido, escolha Assistir juntos e mande o link. Todo mundo na sala fica no mesmo play, pausa e posição.

Com a sala de cinema ligada, fica parecido com a party do Xbox 360: o vídeo vira a tela de um cinema e cada pessoa aparece numa poltrona como avatar, de costas. Y no controle ou E no teclado abre a roda de reações (engraçado, amei, uau, medo, triste, bravo, tédio, aplausos), e o seu avatar reage para todos. O avatar você monta peça por peça em Meu avatar. Ele fica salvo no aparelho e vai junto quando você entra na sala.

![Sala de cinema com os avatares reagindo](docs/img/sala-de-cinema.jpg)

![Editor Meu avatar](docs/img/meu-avatar.jpg)

## Prévia na barra de tempo

Passe o mouse ou arraste na barra para ver o quadro daquele ponto. Avançando pelas setas ou pelo controle, aparece uma faixa com a cena anterior, a atual e a próxima, como na Netflix. O vídeo espera enquanto você escolhe: Enter ou Espaço toca dali, um clique escolhe a cena, Esc volta. Com o stremio-subgen rodando, o vídeo inteiro vira folhas de quadros em segundo plano e a faixa aparece na hora.

![Faixa de cenas ao avançar pelo controle](docs/img/faixa-de-cenas.jpg)

![Prévia de quadro ao passar o mouse](docs/img/previa-quadro.jpg)

## Temas

Além dos seis temas do Stremio, há Cinema, AMOLED, Shinobi, Código e Vila da Folha (Configurações › Interface › Tema). Também dá para usar um tema por link. O tema fica salvo na conta e vai junto para a TV, o app de PC, o navegador e o celular. Para criar o seu, veja [docs/temas.md](docs/temas.md).

A Vila da Folha é uma cena animada inspirada na vila de Naruto: a montanha com os rostos esculpidos, a barraca de lámen, bandeiras ao vento e folhas caindo. Ela segue o relógio, com dia, pôr do sol e noite. No PC as camadas acompanham o mouse, e um movimento rápido solta uma rajada de vento nas folhas.

![Tema Vila da Folha, animado](docs/img/vila-da-folha.webp)

| Cinema | AMOLED |
| --- | --- |
| ![Tema Cinema](docs/img/tema-cinema.jpg) | ![Tema AMOLED](docs/img/tema-amoled.jpg) |
| **Shinobi** | **Código** |
| ![Tema Shinobi](docs/img/tema-shinobi.jpg) | ![Tema Código](docs/img/tema-codigo.jpg) |

## O resto

Player
- Legendas sempre no tempo. Trechos da fala do vídeo são comparados com cada legenda, e só aparecem as que batem, já corrigidas de atraso, 23,976/25 fps e cortes. O atraso manual continua lá.
- Legendas feitas por pessoas, do OpenSubtitles, SubDL, SubSource, Podnapisi, Gestdown e outros, e legendas por IA feitas no seu PC a partir do áudio do arquivo (as duas pelo stremio-subgen).
- Prioridade para português do Brasil (`pob` e `pt-br` agora são reconhecidos). Idioma de áudio e legenda lembrado por série. Legenda por arquivo ou link.
- Pular abertura, recap e créditos, pelo IntroDB, TheIntroDB ou detecção pelo áudio. Dá para marcar à mão também.
- Velocidade de 0,25x a 3x, saltos de 1 a 30 segundos, repetição A-B, quadro a quadro e atalhos personalizáveis.
- Painel técnico com resolução, codecs, bitrate, formato de HDR, decodificação e quadros perdidos.
- Miniplayer (Shift+P) e picture-in-picture (P).
- Anime4K no navegador, por WebGL2. Se a placa de vídeo não aguentar, desliga sozinho naquele vídeo.

Fontes
- Cada fonte mostra resolução, codec, HDR, tipo de release, áudio, tamanho e as bandeiras dos idiomas do áudio, e avisa quando o aparelho não toca direto.
- A ordem padrão, Melhor combinação, pesa qualidade, bitrate, seeders e se o arquivo acompanha a sua internet, medida enquanto você assiste.
- Fontes que só dariam erro ficam de fora: imagem que o aparelho não decodifica sem um servidor que converta e, com o stremio-subgen rodando, torrents cujos seeders de agora não dão conta do arquivo. Se não sobrar nada melhor, todas continuam na lista.
- Se uma fonte falha, ou não manda quase nada por 45 segundos, o player passa para a próxima no mesmo idioma.
- Opcional: baixar um trecho antes de começar e limitar a resolução, para o servidor do PC converter arquivos grandes para aparelhos fracos.

Navegação
- Descobrir com filtros de ano, duração, nota IMDb e assistidos.
- Recomendações pelo que você assiste, títulos semelhantes, mais do diretor e os outros filmes da mesma franquia.
- A hora em que o filme termina, na página dele e no player.
- Listas Favoritos, Assistir novamente e Abandonei. Sem conta, a biblioteca fica no aparelho.
- Estatísticas: horas assistidas, por mês, gêneros e pessoas favoritas.
- TV ao vivo toca canais HLS direto, CH+/CH- trocam de canal e a guia mostra quanto do programa já passou. O addon de TV ao vivo do fork é instalado sozinho quando roda no PC.

TV
- Interface para ver de longe: foco, texto e menus maiores, sempre algo selecionado, sem desfoque de fundo.
- Voz na Samsung: "procurar Interstellar", play, pausa, próximo e afins.

Outros
- Extensões: scripts pequenos que adicionam botões, avisos ou ajustes de legenda, instalados por link em Configurações › Integrações. Cada uma roda isolada e só faz o que você permitiu. Como escrever uma: [docs/EXTENSIONS.md](docs/EXTENSIONS.md).
- Num aparelho novo, o app abre no idioma do aparelho.

## Instalar

Torrents e conversão de formato passam por um servidor de streaming. O app nativo de PC, os de Android e iPhone e o [app de TV](https://github.com/batatinhafcbatatinha-pixel/stremio-tv/blob/main/README.pt-BR.md) trazem o seu. Para este app web, no navegador ou numa TV, rode num PC o [servidor do stremio-mobile](https://github.com/batatinhafcbatatinha-pixel/stremio-mobile/blob/main/README.pt-BR.md#servidor-de-streaming-no-pc) (ou deixe o Stremio oficial aberto) e coloque `http://IP_DO_PC:11470` em Configurações › Streaming.

| Plataforma | Como |
|---|---|
| Windows, Linux, macOS | O [app nativo](https://github.com/batatinhafcbatatinha-pixel/stremio-native/blob/main/README.pt-BR.md#instalar) |
| Android, Android TV | [stremio-mobile](https://github.com/batatinhafcbatatinha-pixel/stremio-mobile/blob/main/README.pt-BR.md) |
| iPhone, iPad | `.ipa` sem assinatura para sideload, no [stremio-mobile](https://github.com/batatinhafcbatatinha-pixel/stremio-mobile/blob/main/README.pt-BR.md#iphone-e-ipad). Ainda não testado num aparelho. |
| TV Samsung (Tizen) | Modo desenvolvedor, [abaixo](#tv-samsung-tizen). O [stremio-tv](https://github.com/batatinhafcbatatinha-pixel/stremio-tv/blob/main/README.pt-BR.md) é mais leve e feito só para TV. |
| TV LG (webOS) | Modo desenvolvedor, [abaixo](#tv-lg-webos). Aqui também o [stremio-tv](https://github.com/batatinhafcbatatinha-pixel/stremio-tv/blob/main/README.pt-BR.md) é o mais leve. |
| Navegador | [Abaixo](#navegador) |

### Navegador

O servidor de streaming oficial só aceita a interface oficial. `NO_CORS=1` libera esta, mas libera também qualquer site que você abrir, então prenda-o ao `127.0.0.1`:

```sh
docker run -d --name stremio-server -p 127.0.0.1:11470:11470 -e NO_CORS=1 stremio/server
npx pnpm@11 install && npx pnpm@11 run build
npx serve -s build -l 8080
```

Abra `http://localhost:8080` e coloque `http://127.0.0.1:11470` em Configurações › Streaming.

### TV Samsung (Tizen)

A Samsung só instala apps de fora da loja no modo desenvolvedor, assinados com um certificado seu. Isso é feito uma vez. Para atualizar depois, repita os passos 5 e 6.

**1. Modo desenvolvedor na TV**
1. Deixe PC e TV na mesma rede e anote o IP do PC.
2. Na TV, abra Apps e digite 1 2 3 4 5 no controle.
3. Ligue o Developer mode, digite o IP do PC e confirme.
4. Tire a TV da tomada por alguns segundos e ligue de novo.
5. Anote o IP da TV (Configurações › Geral › Rede › Status da rede).

**2. Tizen Studio no PC**
1. Instale o [Tizen Studio](https://developer.tizen.org/development/tizen-studio/download) com a CLI.
2. No Package Manager, em Extension SDK, instale TV Extensions e Samsung Certificate Extension.
3. Coloque `tizen-studio/tools` e `tizen-studio/tools/tizen-core` no PATH.

**3. Conecte na TV**
```
sdb connect IP_DA_TV
sdb devices
```

**4. Certificado Samsung**
1. No Tizen Studio: Tools › Certificate Manager › + › Samsung, tipo TV.
2. Dê um nome ao perfil (por exemplo `stremio-fork`) e entre com uma conta Samsung.
3. No certificado de distribuidor, escolha o privilégio Public e confira se o DUID da TV está na lista. Ele aparece sozinho com a TV conectada.

Tem que ser certificado Samsung. Com o do Tizen genérico a TV recusa com "Invalid certificate chain".

**5. Gere o pacote**
```
npx pnpm@11 install
npx pnpm@11 run build:tizen -- --profile stremio-fork
```
O `.wgt` assinado vai para `dist-tizen/`. Antes, gere uma vez o núcleo das TVs (`core-legacy/`, veja o passo 4 da LG).

**6. Instale**
```
tz install -p dist-tizen/StremioFork.wgt -e IP_DA_TV:26101
```
O app aparece em Apps como Stremio Fork. Reinstalar apaga as configurações dele, então coloque o endereço do servidor de novo.

Se o `sdb connect` falhar, confira o IP do PC no modo desenvolvedor da TV. Se o certificado for recusado, falta o DUID da TV nele: crie de novo com a TV conectada. Se o app sumir depois de um tempo, o certificado de desenvolvedor venceu: gere outro e reinstale.

### TV LG (webOS)

**1. Modo desenvolvedor:** instale o Developer Mode da LG Content Store, entre com uma conta de desenvolvedor LG (grátis), ligue Dev Mode Status (a TV reinicia) e depois Key Server. Anote o IP e a senha da tela.

**2. CLI da LG:** `npm install -g @webos-tools/cli`

**3. Conecte:**
```
ares-setup-device --add lgtv --info "{'host':'IP_DA_TV','port':'9922','username':'prisoner'}"
ares-novacom --device lgtv --getkey
ares-setup-device --modify lgtv --info "{'privatekey':'lgtv_webos','passphrase':'SENHA'}"
```

**4. Núcleo para navegadores de TV antigos (uma vez por versão do núcleo).** As LG de 2022 e 2023 usam Chrome 94, e o núcleo publicado precisa do Chrome 96. Isto recompila a mesma versão sem o recurso novo do WebAssembly:
```
git clone --depth 1 --branch stremio-core-web-v0.68.0 https://github.com/Stremio/stremio-core.git ../stremio-core
cd ../stremio-core/stremio-core-web && npm install
RUSTFLAGS="-C target-cpu=mvp -C target-feature=+mutable-globals,+nontrapping-fptoint,+bulk-memory,+multivalue,+sign-ext" cargo +1.95 build --release --target wasm32-unknown-unknown
cargo +1.95 install wasm-bindgen-cli --version 0.2.121 --locked
cd ../../stremio-web && node scripts/build-core-legacy.js ../stremio-core
```

**5. Monte e instale:**
```
npx pnpm@11 run build:webos
ares-install --device lgtv dist-webos/io.github.batatinha.stremio_0.2.0_all.ipk
```
Depois adicione `http://IP_DO_PC:11470` em Configurações › Streaming. O modo desenvolvedor da LG expira em 50 horas; o app Developer Mode tem um botão para estender.

## Legal

Projeto não oficial, sem ligação com a Stremio ou a Smart Code. Não hospeda nem distribui conteúdo. O que você assiste vem dos addons que você instala, e o uso é responsabilidade sua. Os prints mostram filmes em domínio público.

## Licença

[GPL-2.0](LICENSE.md), a mesma do original.

## Créditos

- [Stremio / Smart Code](https://github.com/Stremio): stremio-web, stremio-video, stremio-core e o servidor de streaming.
- [IntroDB](https://introdb.app) e [TheIntroDB](https://skipdb.tv), pelos tempos de abertura e créditos.
