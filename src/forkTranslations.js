// Copyright (C) 2017-2026 Smart code 203358507

// Strings added by this fork, merged over stremio-translations.

const en = {
    SUBTITLES_SYNC_BUTTON: 'Auto sync',
    SUBTITLES_SYNC_RUNNING: 'Syncing… {{progress}}%',
    SUBTITLES_SYNC_REFERENCE: 'Reference: {{reference}}',
    SUBTITLES_SYNC_REFERENCE_AUDIO: 'video audio',
    SUBTITLES_SYNC_DONE_DELAY: 'Adjusted by {{delay}} s',
    SUBTITLES_SYNC_DONE_UNCHANGED: 'Already in sync',
    SUBTITLES_SYNC_DONE_REWRITTEN: 'Synced (cuts / frame rate fixed)',
    SUBTITLES_SYNC_ERROR_EMPTY: 'Could not read the subtitle',
    SUBTITLES_SYNC_ERROR_AUDIO: 'Could not read the audio',
    SUBTITLES_SYNC_ERROR_UNSURE: 'No reliable match found',
    SUBTITLES_SYNC_ERROR_GENERIC: 'Sync failed',
};

const pt = {
    SUBTITLES_SYNC_BUTTON: 'Sincronizar automaticamente',
    SUBTITLES_SYNC_RUNNING: 'Sincronizando… {{progress}}%',
    SUBTITLES_SYNC_REFERENCE: 'Referência: {{reference}}',
    SUBTITLES_SYNC_REFERENCE_AUDIO: 'áudio do vídeo',
    SUBTITLES_SYNC_DONE_DELAY: 'Ajustada em {{delay}} s',
    SUBTITLES_SYNC_DONE_UNCHANGED: 'Já estava sincronizada',
    SUBTITLES_SYNC_DONE_REWRITTEN: 'Sincronizada (cortes / FPS corrigidos)',
    SUBTITLES_SYNC_ERROR_EMPTY: 'Não foi possível ler a legenda',
    SUBTITLES_SYNC_ERROR_AUDIO: 'Não foi possível ler o áudio',
    SUBTITLES_SYNC_ERROR_UNSURE: 'Nenhuma correspondência confiável',
    SUBTITLES_SYNC_ERROR_GENERIC: 'Falha ao sincronizar',
};

module.exports = {
    'en-US': en,
    'pt-BR': pt,
    'pt-PT': pt,
};
