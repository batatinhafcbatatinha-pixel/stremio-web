// Copyright (C) 2017-2026 Smart code 203358507

const { codecName, resolutionLabel, formatBitrate, hdrLabel, masteringLabel, colorLabel, fromServerProbe, parseAvplayInfo } = require('../src/routes/Player/mediaInfo/mediaInfo');
const { buildSections, selectAudio } = require('../src/routes/Player/mediaInfo/sections');

const hdrInfo = {
    container: 'matroska,webm',
    video: { codec: 'hevc', profile: 'Main 10', width: 3840, height: 1608, fps: 23.976, bitDepth: 10, pixFmt: 'yuv420p10le', colorPrimaries: 'bt2020', bitrate: 42000000, formats: ['Dolby Vision 8.1', 'HDR10'], hdr: true, masteringDisplay: { minLuminance: 0.005, maxLuminance: 1000 }, maxCll: 1000, maxFall: 400 },
    audio: [
        { codec: 'truehd', profile: 'Dolby TrueHD + Dolby Atmos', channels: 8, layout: '7.1', language: 'eng', default: true },
        { codec: 'eac3', channels: 6, layout: '5.1(side)', language: 'por', bitrate: 640000 },
    ],
    subtitles: [{ codec: 'subrip', language: 'por' }],
};

describe('media info', () => {
    it('labels codecs, resolution and bitrate', () => {
        expect(codecName('hevc')).toBe('H.265 (HEVC)');
        expect(codecName('truehd', 'Dolby TrueHD + Dolby Atmos')).toBe('Dolby TrueHD · Dolby TrueHD + Dolby Atmos');
        expect(codecName('avc1.640028')).toBe('H.264 (AVC)');
        expect(resolutionLabel(3840, 1608)).toBe('3840×1608 (4K)');
        expect(resolutionLabel(1920, 800)).toBe('1920×800 (1080p)');
        expect(formatBitrate(42000000)).toBe('42.0 Mb/s');
        expect(formatBitrate(640000)).toBe('640 kb/s');
    });

    it('describes HDR and colour', () => {
        expect(hdrLabel(hdrInfo.video)).toBe('Dolby Vision 8.1 + HDR10');
        expect(hdrLabel({ formats: [], hdr: false })).toBe('SDR');
        expect(masteringLabel(hdrInfo.video)).toBe('0.005–1000 nits · MaxCLL 1000 · MaxFALL 400');
        expect(colorLabel(hdrInfo.video)).toBe('BT.2020 · 10-bit · 4:2:0');
    });

    it('normalizes the streaming server probe', () => {
        const info = fromServerProbe({ format: { name: 'mp4', duration: 10 }, streams: [{ track: 'video', codec: 'hevc', width: 1920, height: 1080, frameRate: 24, isHdr: true, isDoVi: true }, { track: 'audio', codec: 'aac', channels: 2 }] });
        expect(info.video.formats).toEqual(['Dolby Vision']);
        expect(info.audio[0].codec).toBe('aac');
    });

    it('reads AVPlay stream info', () => {
        const info = parseAvplayInfo([
            { type: 'VIDEO', extra_info: '{"fourCC":"HEVC","Width":"3840","Height":"2160","Bit_rate":"20000000"}' },
            { type: 'AUDIO', extra_info: '{"fourCC":"EAC3","channels":"6"}' },
        ]);
        expect(info).toMatchObject({ player: 'AVPlay', width: 3840, height: 2160, codec: 'HEVC', bitrate: 20000000, audioCodec: 'EAC3', audioChannels: 6 });
    });

    it('builds panel sections for the selected audio', () => {
        expect(selectAudio(hdrInfo.audio, 'pob').codec).toBe('eac3');
        expect(selectAudio(hdrInfo.audio, null).codec).toBe('truehd');
        const sections = buildSections({ info: hdrInfo, runtime: { player: 'HTML5', width: 3840, height: 1608, droppedFrames: 3, totalFrames: 1000, bufferAhead: 12.34 }, decoding: { supported: true, hardware: true }, selectedAudioLanguage: 'por' });
        expect(sections.map((s) => s.title)).toEqual(['TECH_VIDEO', 'TECH_AUDIO', 'TECH_PLAYBACK']);
        const values = Object.fromEntries(sections.flatMap((s) => s.rows.map((r) => [`${s.title}.${r.label}`, r.value])));
        expect(values['TECH_VIDEO.TECH_HDR']).toBe('Dolby Vision 8.1 + HDR10');
        expect(values['TECH_VIDEO.TECH_DECODED']).toBeUndefined();
        expect(values['TECH_AUDIO.TECH_CHANNELS']).toBe('5.1');
        expect(values['TECH_PLAYBACK.TECH_DECODING']).toBe('TECH_DECODING_HW');
        expect(values['TECH_PLAYBACK.TECH_DROPPED']).toBe('3 / 1000 (0.30%)');
        expect(values['TECH_PLAYBACK.TECH_BUFFER']).toBe('12.3 s');
    });
});
