// Copyright (C) 2017-2026 Smart code 203358507

// Technical information about the playing media.
// Static: ffprobe through the companion service (full HDR/colour detail), or
// the streaming server probe (codecs, resolution, HDR flag) as a fallback.
// Runtime: the <video> element (decoded size, dropped frames) or, on Samsung
// TVs, AVPlay's current stream info.

const CODEC_NAMES = {
    h264: 'H.264 (AVC)',
    avc1: 'H.264 (AVC)',
    hevc: 'H.265 (HEVC)',
    h265: 'H.265 (HEVC)',
    hvc1: 'H.265 (HEVC)',
    hev1: 'H.265 (HEVC)',
    av1: 'AV1',
    av01: 'AV1',
    vp9: 'VP9',
    vp09: 'VP9',
    vp8: 'VP8',
    mpeg2video: 'MPEG-2',
    mpeg4: 'MPEG-4 Part 2',
    aac: 'AAC',
    mp3: 'MP3',
    ac3: 'Dolby Digital (AC-3)',
    eac3: 'Dolby Digital Plus (E-AC-3)',
    truehd: 'Dolby TrueHD',
    dts: 'DTS',
    flac: 'FLAC',
    opus: 'Opus',
    vorbis: 'Vorbis',
    pcm_s16le: 'PCM',
    pcm_s24le: 'PCM',
};

const PRIMARIES = {
    bt2020: 'BT.2020',
    bt709: 'BT.709',
    smpte170m: 'BT.601',
    bt470bg: 'BT.601',
    'display-p3': 'Display P3',
};

const codecName = (codec, profile) => {
    if (typeof codec !== 'string' || codec.length === 0) {
        return null;
    }
    const lower = codec.toLowerCase();
    let name = CODEC_NAMES[lower] || CODEC_NAMES[lower.split('.')[0]] || codec.toUpperCase();
    // DTS-HD / Atmos are profiles of DTS / TrueHD / E-AC-3 in ffprobe.
    if (typeof profile === 'string' && profile.length > 0 && !/^(LC|Main|High|Constrained Baseline)$/i.test(profile)) {
        if (/DTS-HD|DTS:X|Atmos/i.test(profile)) {
            name = `${name} · ${profile}`;
        }
    }
    return name;
};

const resolutionLabel = (width, height) => {
    if (!width || !height) {
        return null;
    }
    // Classify by the larger side so cropped (scope) releases stay in their class.
    const tier = width >= 3200 || height >= 2000 ? '4K' : width >= 2400 || height >= 1400 ? '1440p' : width >= 1700 || height >= 1000 ? '1080p' : width >= 1200 || height >= 700 ? '720p' : `${height}p`;
    return `${width}×${height} (${tier})`;
};

const formatBitrate = (bitsPerSecond) => {
    if (typeof bitsPerSecond !== 'number' || !isFinite(bitsPerSecond) || bitsPerSecond <= 0) {
        return null;
    }
    return bitsPerSecond >= 1e6 ? `${(bitsPerSecond / 1e6).toFixed(1)} Mb/s` : `${Math.round(bitsPerSecond / 1e3)} kb/s`;
};

const formatChannels = (channels, layout) => {
    if (typeof layout === 'string' && layout.length > 0 && layout !== 'unknown') {
        return layout.replace(/\(.*\)/, '');
    }
    if (typeof channels !== 'number') {
        return null;
    }
    return { 1: 'mono', 2: 'stereo', 6: '5.1', 8: '7.1' }[channels] || `${channels} ch`;
};

const colorLabel = (video) => {
    if (!video) {
        return null;
    }
    const parts = [];
    const primaries = PRIMARIES[video.colorPrimaries] || (video.hdr ? 'BT.2020' : null);
    if (primaries) parts.push(primaries);
    if (video.bitDepth) parts.push(`${video.bitDepth}-bit`);
    if (typeof video.pixFmt === 'string') {
        const chroma = /444/.test(video.pixFmt) ? '4:4:4' : /422/.test(video.pixFmt) ? '4:2:2' : /420|nv12|p010/.test(video.pixFmt) ? '4:2:0' : null;
        if (chroma) parts.push(chroma);
    }
    return parts.length > 0 ? parts.join(' · ') : null;
};

const hdrLabel = (video) => {
    if (!video) {
        return null;
    }
    if (Array.isArray(video.formats) && video.formats.length > 0) {
        return video.formats.join(' + ');
    }
    return video.hdr ? 'HDR' : 'SDR';
};

const masteringLabel = (video) => {
    if (!video) {
        return null;
    }
    const parts = [];
    const display = video.masteringDisplay;
    if (display && typeof display.maxLuminance === 'number') {
        parts.push(`${display.minLuminance ?? 0}–${Math.round(display.maxLuminance)} nits`);
    }
    if (typeof video.maxCll === 'number' && video.maxCll > 0) parts.push(`MaxCLL ${video.maxCll}`);
    if (typeof video.maxFall === 'number' && video.maxFall > 0) parts.push(`MaxFALL ${video.maxFall}`);
    return parts.length > 0 ? parts.join(' · ') : null;
};

// Streaming server probe (`/hlsv2/probe`) → the companion service shape.
const fromServerProbe = (probe) => {
    if (!probe || !Array.isArray(probe.streams)) {
        return null;
    }
    const videoStream = probe.streams.find((stream) => stream.track === 'video');
    const formats = [];
    if (videoStream && videoStream.isDoVi) formats.push('Dolby Vision');
    if (videoStream && videoStream.isHdr && !videoStream.isDoVi) formats.push('HDR');
    return {
        container: probe.format ? probe.format.name : null,
        duration: probe.format ? probe.format.duration : null,
        size: null,
        bitrate: null,
        video: videoStream ? {
            codec: videoStream.codec,
            profile: null,
            width: videoStream.width,
            height: videoStream.height,
            fps: videoStream.frameRate || null,
            bitDepth: null,
            pixFmt: null,
            colorPrimaries: null,
            bitrate: videoStream.streamBitRate > 10000 ? videoStream.streamBitRate : null,
            formats,
            hdr: Boolean(videoStream.isHdr || videoStream.isDoVi),
            masteringDisplay: null,
            maxCll: null,
            maxFall: null,
        } : null,
        audio: probe.streams.filter((stream) => stream.track === 'audio').map((stream) => ({
            codec: stream.codec,
            profile: null,
            channels: stream.channels,
            layout: stream.channelLayout,
            sampleRate: stream.sampleRate,
            bitrate: stream.streamBitRate || null,
            language: stream.language,
            title: stream.title,
            default: false,
        })),
        subtitles: [],
        source: 'server',
    };
};

const fetchJson = async (url, timeout) => {
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), timeout) : null;
    try {
        const response = await fetch(url, controller ? { signal: controller.signal } : undefined);
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }
        return await response.json();
    } finally {
        if (timer) clearTimeout(timer);
    }
};

const fetchMediaInfo = async ({ mediaUrl, streamingServerUrl, companionUrl }) => {
    if (typeof mediaUrl !== 'string') {
        return null;
    }
    if (typeof companionUrl === 'string') {
        try {
            const info = await fetchJson(`${companionUrl}/probe?${new URLSearchParams([['url', mediaUrl]]).toString()}`, 90000);
            return { ...info, source: 'ffprobe' };
        } catch {
            // companion service not running: fall back to the streaming server
        }
    }
    if (typeof streamingServerUrl === 'string') {
        try {
            const base = streamingServerUrl.replace(/\/+$/, '');
            return fromServerProbe(await fetchJson(`${base}/hlsv2/probe?${new URLSearchParams([['mediaURL', mediaUrl]]).toString()}`, 60000));
        } catch {
            return null;
        }
    }
    return null;
};

// AVPlay extra_info is a JSON string with keys such as fourCC, Width, Height, Bit_rate.
const parseAvplayInfo = (streams) => {
    if (!Array.isArray(streams)) {
        return null;
    }
    const result = { player: 'AVPlay' };
    streams.forEach((stream) => {
        let extra = {};
        try {
            extra = typeof stream.extra_info === 'string' ? JSON.parse(stream.extra_info) : stream.extra_info || {};
        } catch {
            extra = {};
        }
        if (stream.type === 'VIDEO') {
            result.width = parseInt(extra.Width, 10) || null;
            result.height = parseInt(extra.Height, 10) || null;
            result.codec = extra.fourCC || null;
            result.bitrate = parseInt(extra.Bit_rate, 10) || null;
            const fps = parseFloat(extra.framerate || extra.Framerate || extra.fps);
            result.fps = isFinite(fps) && fps > 0 ? fps : null;
        } else if (stream.type === 'AUDIO') {
            result.audioCodec = extra.fourCC || null;
            result.audioChannels = parseInt(extra.channels, 10) || null;
            result.audioBitrate = parseInt(extra.bit_rate || extra.Bit_rate, 10) || null;
        }
    });
    return result;
};

// One snapshot of the running player. `previous` lets us compute rates.
const readRuntime = (previous) => {
    const avplay = globalThis.webapis && globalThis.webapis.avplay;
    if (avplay && typeof avplay.getCurrentStreamInfo === 'function') {
        try {
            const state = avplay.getState();
            if (state === 'PLAYING' || state === 'PAUSED') {
                return parseAvplayInfo(avplay.getCurrentStreamInfo());
            }
        } catch {
            // AVPlay not ready
        }
    }
    const video = typeof document !== 'undefined' ? document.querySelector('video') : null;
    if (!video || !video.videoWidth) {
        return null;
    }
    const quality = typeof video.getVideoPlaybackQuality === 'function' ? video.getVideoPlaybackQuality() : null;
    const totalFrames = quality ? quality.totalVideoFrames : video.webkitDecodedFrameCount;
    const droppedFrames = quality ? quality.droppedVideoFrames : video.webkitDroppedFrameCount;
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    let renderedFps = null;
    if (previous && typeof previous.totalFrames === 'number' && typeof totalFrames === 'number' && now > previous.at && !video.paused) {
        const rate = (totalFrames - previous.totalFrames) * 1000 / (now - previous.at);
        renderedFps = rate > 0 ? Math.round(rate * 10) / 10 : null;
    }
    let bufferAhead = null;
    for (let i = 0; i < video.buffered.length; i++) {
        if (video.buffered.start(i) <= video.currentTime + 0.5 && video.buffered.end(i) >= video.currentTime) {
            bufferAhead = video.buffered.end(i) - video.currentTime;
        }
    }
    return {
        player: 'HTML5',
        width: video.videoWidth,
        height: video.videoHeight,
        totalFrames: typeof totalFrames === 'number' ? totalFrames : null,
        droppedFrames: typeof droppedFrames === 'number' ? droppedFrames : null,
        renderedFps,
        bufferAhead,
        at: now,
    };
};

const MEDIA_CODECS = {
    h264: 'avc1.640028',
    hevc: 'hvc1.2.4.L150.B0',
    av1: 'av01.0.08M.10',
    vp9: 'vp09.02.40.10',
};

// Hardware decoding is not exposed directly; powerEfficient means the
// browser has a hardware decoder for that codec/size/frame rate.
const decodingSupport = async (video) => {
    if (!video || typeof navigator === 'undefined' || !navigator.mediaCapabilities || typeof navigator.mediaCapabilities.decodingInfo !== 'function') {
        return null;
    }
    const codec = MEDIA_CODECS[(video.codec || '').toLowerCase()];
    if (!codec || !video.width || !video.height) {
        return null;
    }
    try {
        const info = await navigator.mediaCapabilities.decodingInfo({
            type: 'media-source',
            video: {
                contentType: `video/mp4; codecs="${codec}"`,
                width: video.width,
                height: video.height,
                bitrate: video.bitrate || 8000000,
                framerate: video.fps || 24,
            },
        });
        return { supported: info.supported, smooth: info.smooth, hardware: info.powerEfficient };
    } catch {
        return null;
    }
};

module.exports = {
    codecName,
    resolutionLabel,
    formatBitrate,
    formatChannels,
    colorLabel,
    hdrLabel,
    masteringLabel,
    fromServerProbe,
    fetchMediaInfo,
    parseAvplayInfo,
    readRuntime,
    decodingSupport,
};
