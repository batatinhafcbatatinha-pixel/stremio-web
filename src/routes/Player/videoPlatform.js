// Copyright (C) 2017-2026 Smart code 203358507

// The platform name stremio-video expects (it picks the TV's own player:
// AVPlay on Samsung, the webOS media service on LG). The app detects names in
// lower case ('tizen', 'webos'); passed as is, the TVs fell back to <video>.
const VIDEO_PLATFORMS = {
    tizen: 'Tizen',
    webos: 'webOS',
};

const videoPlatform = (name) => VIDEO_PLATFORMS[name] ?? name;

module.exports = videoPlatform;
