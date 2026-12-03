// Copyright (C) 2017-2026 Smart code 203358507

// What is known about a video's key frames, in milliseconds: the times seen
// and the stretches where every key frame is known (covered). Encoders start
// a key frame at each cut, so the key frame at or before a time shows the same
// shot, but only if no other key frame lies between them: the preview trusts
// a frame only across a covered stretch.

const createIndex = () => ({ times: [], covered: [] });

// Position of the first time greater than `t`.
const upperBound = (times, t) => {
    let low = 0;
    let high = times.length;
    while (low < high) {
        const mid = (low + high) >> 1;
        if (times[mid] <= t) low = mid + 1;
        else high = mid;
    }
    return low;
};

const addKeyframe = (index, at) => {
    const position = upperBound(index.times, at);
    if (position > 0 && index.times[position - 1] === at) return;
    index.times.splice(position, 0, at);
};

// Every key frame in [from, to] is known.
const cover = (index, from, to) => {
    if (!(to >= from)) return;
    const merged = [];
    let start = from;
    let end = to;
    index.covered.forEach(([a, b]) => {
        // Stretches that touch (one ends a millisecond before the next) join.
        if (b + 1 < start || a > end + 1) {
            merged.push([a, b]);
        } else {
            start = Math.min(start, a);
            end = Math.max(end, b);
        }
    });
    merged.push([start, end]);
    merged.sort((x, y) => x[0] - y[0]);
    index.covered = merged;
};

const isCovered = (index, from, to) => index.covered.some(([a, b]) => a <= from && b >= to);

// The key frame shown for `t`, or null when it is not certain yet.
const keyframeFor = (index, t) => {
    const position = upperBound(index.times, t);
    if (position === 0) return null;
    const at = index.times[position - 1];
    return isCovered(index, at, t) ? at : null;
};

// The first time in [from, to) whose next key frame is still unknown, or null.
const firstGap = (index, from, to) => {
    let point = from;
    for (const [a, b] of index.covered) {
        if (b < point) continue;
        if (a > point) break;
        point = b + 1;
    }
    return point < to ? point : null;
};

module.exports = { createIndex, addKeyframe, cover, isCovered, keyframeFor, firstGap };
