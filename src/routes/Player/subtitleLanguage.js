// Copyright (C) 2017-2026 Smart code 203358507

// Language helpers for subtitle/audio auto selection.
// Addons tag Brazilian Portuguese as 'pob' (OpenSubtitles), 'pt-BR', 'pt_br'
// or 'bra', which ISO 639 does not know: they are Portuguese, preferred over
// European Portuguese unless the user asked for pt-PT.

const BRAZILIAN_CODES = ['pob', 'pt-br', 'pt_br', 'ptbr', 'bra', 'pb'];
const EUROPEAN_CODES = ['pt-pt', 'pt_pt'];
const BRAZILIAN_LABEL = /brazil|brasil|\bbr\b|pt-?br/i;

const languageAlias = (value) => {
    const lower = typeof value === 'string' ? value.trim().toLowerCase() : '';
    if (BRAZILIAN_CODES.includes(lower) || EUROPEAN_CODES.includes(lower)) {
        return 'por';
    }
    return null;
};

const isBrazilian = (track) => {
    const lang = typeof track.lang === 'string' ? track.lang.trim().toLowerCase() : '';
    if (BRAZILIAN_CODES.includes(lang)) return true;
    if (EUROPEAN_CODES.includes(lang)) return false;
    return BRAZILIAN_LABEL.test(`${track.label || ''} ${track.origin || ''}`);
};

// Order tracks of the same language: Brazilian first for Portuguese
// (unless pt-PT was requested); the original order otherwise.
const preferVariant = (tracks, requested) => {
    const lower = typeof requested === 'string' ? requested.trim().toLowerCase() : '';
    const wantEuropean = EUROPEAN_CODES.includes(lower);
    return tracks
        .map((track, index) => ({ track, index, score: isBrazilian(track) === !wantEuropean ? 0 : 1 }))
        .sort((a, b) => a.score - b.score || a.index - b.index)
        .map(({ track }) => track);
};

// Language from a file name such as "Show.S01E02.pt-BR.srt" or "movie.eng.srt".
const FILENAME_LANGUAGES = [
    [/[._\- ](pt[-_]?br|pob|brazilian|portugues[-_]?br)[._\- ]/i, 'pob'],
    [/[._\- ](pt|por|portuguese|portugues)[._\- ]/i, 'por'],
    [/[._\- ](en|eng|english)[._\- ]/i, 'eng'],
    [/[._\- ](es|spa|spanish|espanol)[._\- ]/i, 'spa'],
    [/[._\- ](fr|fre|fra|french)[._\- ]/i, 'fre'],
    [/[._\- ](de|ger|deu|german)[._\- ]/i, 'ger'],
    [/[._\- ](it|ita|italian)[._\- ]/i, 'ita'],
    [/[._\- ](ja|jpn|japanese)[._\- ]/i, 'jpn'],
];

const languageFromFilename = (name) => {
    const value = `.${typeof name === 'string' ? name : ''}`.replace(/\.[a-z0-9]+$/i, '.');
    const found = FILENAME_LANGUAGES.find(([pattern]) => pattern.test(value));
    return found ? found[1] : 'und';
};

module.exports = { languageAlias, isBrazilian, preferVariant, languageFromFilename };
