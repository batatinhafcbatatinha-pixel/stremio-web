# Stremio Web — fork

Fork pessoal do [stremio-web](https://github.com/Stremio/stremio-web), focado na Samsung TV (Tizen), mas funciona nas outras plataformas. Abaixo, só o que muda em relação ao original.

## O que este fork adiciona

- **Preview de frames na barra de progresso** (estilo Netflix): miniatura ao passar o mouse ou arrastar; pelas setas, tira com a cena anterior, a atual e a próxima. As teclas de avançar e voltar do controle da TV também funcionam.
- **Sincronização automática de legenda:** alinha a legenda ao áudio do vídeo ou a outra legenda. Corrige atraso, diferença de FPS (23,976 ↔ 25) e cortes ou comerciais diferentes entre releases.
- **Controle remoto da TV:** OK (ou o botão amarelo) abre um menu rápido sobre o vídeo, com legenda, atraso, áudio, velocidade, proporção e informações técnicas. Voltar fecha o menu antes de sair do player. Play, Pause e Stop funcionam. Vermelho abre as legendas, verde o áudio, azul as estatísticas e Info os detalhes. Os números 0–9 pulam para 0–90% do vídeo e Canal+ vai para o próximo episódio (ou canal).
- **Interface para TV:** foco, fontes e menus maiores na TV (10-foot UI).
- **Pular abertura, recap e créditos:** tempos do IntroDB/TheIntroDB ou detectados pelo áudio (serviço local); OK pula; marcação manual pelo menu rápido.
- **Painel técnico:** resolução, codecs, bitrate, HDR (Dolby Vision, HDR10+, HDR10, HLG), mastering, decodificação HW/SW, quadros perdidos e buffer.
- **Controles avançados:** velocidade 0,25x–3x, saltos de 1 a 30 s, repetição A-B, quadro a quadro e atalhos personalizáveis.
- **Legendas:** prioridade para pt-BR (`pob`/`pt-br` agora são reconhecidas), atraso em passos de 100 ms pelo controle, carregar legenda por arquivo ou URL, idioma de áudio e legenda lembrado por série.
- **Fontes:** cada fonte mostra resolução, codec, HDR, origem (REMUX, WEB-DL…), áudio, tamanho e idioma, com aviso quando o aparelho não toca direto; ordenar por recomendado, qualidade, compatibilidade, tamanho ou áudio. Se a fonte falhar, o player passa para a próxima.
- **Compatibilidade e HDR:** Configurações › Aparelho mostra quais formatos tocam direto, quais o servidor converte e quando o HDR vira SDR. No app desktop, HDR nativo ou convertido para SDR (tone mapping do mpv).
- **TV ao vivo:** canais HLS ao vivo tocam direto (antes davam erro no servidor); CH+/CH− trocam de canal em addons de TV que listam os vizinhos.
- **Descobrir:** filtros por ano, duração, nota IMDb e assistidos.
- **Tela inicial e detalhes:** recomendações pelo que você assiste, títulos semelhantes, fundo do título em foco e listas Favoritos / Assistir novamente / Abandonei.
- **Estatísticas:** horas assistidas, por tipo, por mês, mais assistidos, gêneros e pessoas favoritas.
- **Assistir juntos:** menu rápido › Assistir juntos cria uma sala no serviço local e copia o link; quem abre assiste sincronizado (play, pausa, posição).
- **Legendas por IA local (opcional):** o botão "Gerar legenda com IA" transcreve e traduz o arquivo atual pelo serviço local `stremio-subgen`, que roda no seu PC. Só aparece se o serviço estiver rodando.

## Legal

Projeto não oficial, sem ligação com a Stremio ou a Smart Code. Não hospeda nem distribui conteúdo. O que você assiste vem dos addons que você instala, e a responsabilidade pelo uso é sua.

## Licença

[GPL-2.0](LICENSE.md), a mesma do projeto original.

## Créditos

- [Stremio / Smart Code](https://github.com/Stremio): stremio-web, stremio-video, stremio-core e o servidor de streaming.
- [IntroDB](https://introdb.app) e [TheIntroDB](https://skipdb.tv): tempos de abertura e créditos.
