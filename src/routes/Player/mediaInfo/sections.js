// Copyright (C) 2017-2026 Smart code 203358507

const { codecName, resolutionLabel, formatBitrate, formatChannels, colorLabel, hdrLabel, masteringLabel } = require('./mediaInfo');

const LANGUAGE_ALIASES = { pob: 'por', 'pt-br': 'por', pt: 'por', en: 'eng', es: 'spa' };
const normalizeLanguage = (value) => {
    const lower = typeof value === 'string' ? value.toLowerCase() : '';
    return LANGUAGE_ALIASES[lower] || lower;
};

// Pick the audio stream matching the selected track (by language), else the default one.
const selectAudio = (audio, selectedLanguage) => {
    if (!Array.isArray(audio) || audio.length === 0) {
        return null;
    }
    const wanted = normalizeLanguage(selectedLanguage);
    return (wanted && audio.find((stream) => normalizeLanguage(stream.language) === wanted))
        || audio.find((stream) => stream.default)
        || audio[0];
};

const row = (label, value) => (value === null || value === undefined || value === '' ? null : { label, value: String(value) });

// Sections for the technical panel: [{ title, rows: [{ label, value }] }].
// Labels are translation keys.
const buildSections = ({ info, runtime, decoding, selectedAudioLanguage }) => {
    const video = info ? info.video : null;
    const sections = [];

    const decodedSize = runtime && runtime.width ? `${runtime.width}×${runtime.height}` : null;
    const sourceSize = video ? resolutionLabel(video.width, video.height) : null;
    // 23.976023976023978 → 23.976
    const roundFps = (value) => `${Math.round(Number(value) * 1000) / 1000}`;
    const fps = video && video.fps ? roundFps(video.fps) : runtime && runtime.fps ? roundFps(runtime.fps) : null;
    const videoRows = [
        row('TECH_RESOLUTION', sourceSize || decodedSize),
        row('TECH_DECODED', decodedSize && sourceSize && !sourceSize.startsWith(decodedSize) ? decodedSize : null),
        row('TECH_FPS', fps && runtime && runtime.renderedFps ? `${fps} (${runtime.renderedFps})` : fps),
        row('TECH_CODEC', video ? [codecName(video.codec), video.profile].filter(Boolean).join(' · ') : runtime && runtime.codec ? codecName(runtime.codec) : null),
        row('TECH_BITRATE', formatBitrate((video && video.bitrate) || (runtime && runtime.bitrate) || (info && info.bitrate))),
        row('TECH_HDR', hdrLabel(video)),
        row('TECH_COLOR', colorLabel(video)),
        row('TECH_MASTERING', masteringLabel(video)),
    ].filter(Boolean);
    if (videoRows.length > 0) sections.push({ title: 'TECH_VIDEO', rows: videoRows });

    const audio = info ? selectAudio(info.audio, selectedAudioLanguage) : null;
    const audioRows = audio ? [
        row('TECH_CODEC', codecName(audio.codec, audio.profile)),
        row('TECH_CHANNELS', formatChannels(audio.channels, audio.layout)),
        row('TECH_LANGUAGE', audio.language && audio.language !== 'und' ? audio.language : null),
        row('TECH_BITRATE', formatBitrate(audio.bitrate)),
        row('TECH_SAMPLE_RATE', audio.sampleRate ? `${(audio.sampleRate / 1000).toFixed(1)} kHz` : null),
        row('TECH_TRACKS', info.audio.length > 1 ? info.audio.length : null),
    ].filter(Boolean) : runtime && runtime.audioCodec ? [
        row('TECH_CODEC', codecName(runtime.audioCodec)),
        row('TECH_CHANNELS', formatChannels(runtime.audioChannels)),
    ].filter(Boolean) : [];
    if (audioRows.length > 0) sections.push({ title: 'TECH_AUDIO', rows: audioRows });

    const decodingValue = decoding ? (!decoding.supported ? 'TECH_DECODING_UNSUPPORTED' : decoding.hardware ? 'TECH_DECODING_HW' : 'TECH_DECODING_SW') : runtime && runtime.player === 'AVPlay' ? 'TECH_DECODING_HW' : null;
    const playbackRows = [
        row('TECH_PLAYER', runtime ? runtime.player : null),
        decodingValue ? { label: 'TECH_DECODING', value: decodingValue, translate: true } : null,
        row('TECH_DROPPED', runtime && typeof runtime.droppedFrames === 'number' && runtime.totalFrames ? `${runtime.droppedFrames} / ${runtime.totalFrames} (${(runtime.droppedFrames * 100 / runtime.totalFrames).toFixed(2)}%)` : null),
        row('TECH_BUFFER', runtime && typeof runtime.bufferAhead === 'number' ? `${runtime.bufferAhead.toFixed(1)} s` : null),
        row('TECH_CONTAINER', info && info.container ? info.container.split(',')[0] : null),
        row('TECH_SUBTITLES_EMBEDDED', info && info.subtitles && info.subtitles.length > 0 ? info.subtitles.map((s) => s.language || s.codec).join(', ') : null),
    ].filter(Boolean);
    if (playbackRows.length > 0) sections.push({ title: 'TECH_PLAYBACK', rows: playbackRows });

    return sections;
};

module.exports = { buildSections, selectAudio };
