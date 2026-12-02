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
    SUBTITLES_AI_BUTTON: 'Generate subtitles with AI',
    SUBTITLES_AI_HINT: 'Transcribed from the audio of this file and translated on your PC',
    SUBTITLES_AI_QUEUED: 'Waiting in line…',
    SUBTITLES_AI_STAGE_audio: 'Reading audio… {{progress}}%',
    SUBTITLES_AI_STAGE_transcribe: 'Transcribing… {{progress}}%',
    SUBTITLES_AI_STAGE_translate: 'Translating… {{progress}}%',
    SUBTITLES_AI_DONE: 'AI subtitles added to the list',
    SUBTITLES_AI_ERROR_SERVICE: 'Subtitle service not reachable',
    SUBTITLES_AI_ERROR_FAILED: 'Generation failed: {{error}}',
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
    SUBTITLES_AI_BUTTON: 'Gerar legenda com IA',
    SUBTITLES_AI_HINT: 'Transcrita do áudio deste arquivo e traduzida no seu PC',
    SUBTITLES_AI_QUEUED: 'Na fila…',
    SUBTITLES_AI_STAGE_audio: 'Lendo o áudio… {{progress}}%',
    SUBTITLES_AI_STAGE_transcribe: 'Transcrevendo… {{progress}}%',
    SUBTITLES_AI_STAGE_translate: 'Traduzindo… {{progress}}%',
    SUBTITLES_AI_DONE: 'Legendas de IA adicionadas à lista',
    SUBTITLES_AI_ERROR_SERVICE: 'Serviço de legendas inacessível',
    SUBTITLES_AI_ERROR_FAILED: 'Falha ao gerar: {{error}}',
};

module.exports = {
    'en-US': en,
    'pt-BR': pt,
    'pt-PT': pt,
};
