# Stremio Web — fork

Fork pessoal do [stremio-web](https://github.com/Stremio/stremio-web), focado na Samsung TV (Tizen), mas funciona nas outras plataformas. Abaixo, só o que muda em relação ao original.

## O que este fork adiciona

- **Preview de frames na barra de progresso** (estilo Netflix): miniatura ao passar o mouse, arrastar ou avançar pelo controle remoto. As teclas de avançar e voltar do controle da TV também funcionam.
- **Sincronização automática de legenda:** alinha a legenda ao áudio do vídeo ou a outra legenda. Corrige atraso, diferença de FPS (23,976 ↔ 25) e cortes ou comerciais diferentes entre releases.
- **Controle remoto da TV:** OK (ou o botão amarelo) abre um menu rápido sobre o vídeo, com legenda, atraso, áudio, velocidade, proporção e informações técnicas. Voltar fecha o menu antes de sair do player. Play, Pause e Stop funcionam. Vermelho abre as legendas, verde o áudio, azul as estatísticas e Info os detalhes. Os números 0–9 pulam para 0–90% do vídeo e Canal+ vai para o próximo episódio.
- **Legendas por IA local (opcional):** o botão "Gerar legenda com IA" transcreve e traduz o arquivo atual pelo serviço local `stremio-subgen`, que roda no seu PC. Só aparece se o serviço estiver rodando.

## Legal

Projeto não oficial, sem ligação com a Stremio ou a Smart Code. Não hospeda nem distribui conteúdo. O que você assiste vem dos addons que você instala, e a responsabilidade pelo uso é sua.

## Licença

[GPL-2.0](LICENSE.md), a mesma do projeto original.

## Créditos

- [Stremio / Smart Code](https://github.com/Stremio): stremio-web, stremio-video, stremio-core e o servidor de streaming.
