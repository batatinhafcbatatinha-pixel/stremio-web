// Copyright (C) 2017-2026 Smart code 203358507

// TV: TMDB pictures at the size the TV draws them. A poster is ~235 px wide at
// 1080p and backdrops come as "original" (up to 4K): decoding them in software
// took 1.3–2.6 s per three arrow presses on the Samsung.

const TMDB = /^(https:\/\/image\.tmdb\.org\/t\/p\/)(original|w\d+)(\/.+)$/;
const WIDTH = { poster: 342, background: 1280 };

// `tv`: the caller's isTV (kept out of here so it runs in the tests).
const sized = (url, kind, tv) => {
    if (!tv || typeof url !== 'string') return url;
    const match = TMDB.exec(url);
    if (match === null) return url;
    const [, base, size, file] = match;
    const wanted = WIDTH[kind];
    if (size !== 'original' && Number(size.slice(1)) <= wanted) return url;
    return `${base}w${wanted}${file}`;
};

module.exports = { sized };
