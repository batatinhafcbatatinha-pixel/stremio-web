// Copyright (C) 2017-2026 Smart code 203358507

// What is left of a video not open yet, to say when it ends: its length as
// played before, or else the addon's `runtimeMs`, from where it stopped
// (unless it was at the end). Null when no length is known.
const remainingOf = (libraryItem, videoId, runtimeMs) => {
    const state = libraryItem?.state;
    const played = state && (state.video_id === videoId || !state.video_id) ? state : null;
    const length = played && played.duration > 0 ? played.duration : runtimeMs;
    if (!(length > 0)) return null;
    const offset = played && played.timeOffset > 0 && played.timeOffset < length * 0.95 ? played.timeOffset : 0;
    return length - offset;
};

module.exports = { remainingOf };
