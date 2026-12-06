// Exemplo de Stremio Extension: um botão "Pular 85 s" no player.
stremio.ui.addButton({ label: 'Pular 85 s' }, async () => {
    const state = await stremio.player.getState();
    if (state.time === null) return;
    const target = Math.min(state.time + 85, (state.duration || Infinity) - 5);
    await stremio.player.seek(target);
});

stremio.meta.on('change', (meta) => {
    if (meta && meta.season !== null) {
        stremio.ui.toast(meta.name, `Temporada ${meta.season}, episódio ${meta.episode}`);
    }
});
