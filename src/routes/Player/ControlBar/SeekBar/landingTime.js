// Copyright (C) 2017-2026 Smart code 203358507

// Where a seek to `target` goes: to the moment of the picture shown for it
// (`pictured`), a key frame that may be seconds before. Not when that would
// undo the step: the video was already past the picture (`origin`).
const landingTime = (target, pictured, origin) => {
    if (!Number.isFinite(pictured)) return target;
    if (Number.isFinite(origin) && target > origin && pictured <= origin) return target;
    return pictured;
};

module.exports = landingTime;
