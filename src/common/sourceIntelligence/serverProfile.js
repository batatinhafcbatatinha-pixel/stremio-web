// Copyright (C) 2017-2026 Smart code 203358507

// Whether the streaming server converts what this device cannot decode. Only a
// PC's Stremio server does (ffmpeg); a TV's own ("tv-…") and a phone's (its
// data under /data) send files as they are. While it is not known: yes, so
// nothing is hidden by mistake.
const serverTranscodes = (streamingServer) => {
    const values = streamingServer?.settings?.type === 'Ready' ? streamingServer.settings.content : null;
    const version = typeof values?.serverVersion === 'string' ? values.serverVersion : '';
    const appPath = typeof values?.appPath === 'string' ? values.appPath : '';
    return !version.startsWith('tv-') && !appPath.startsWith('/data/');
};

module.exports = { serverTranscodes };
