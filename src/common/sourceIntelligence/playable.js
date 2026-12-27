// Copyright (C) 2017-2026 Smart code 203358507

// The sources worth listing: not those that would only end in an error. The
// same rules as stremio-tv, stremio-native and stremio-mobile.
const { bitrateMbps, typicalMbps } = require('./rank');

// What one seeder sends at best. A 25 GB film (36 Mbps) with 1 seeder got
// 0.1 MB/s; the number is generous so that only the hopeless ones go.
const SEEDER_MBPS = 8;
// The trackers asked may not be the torrent's own: with more than this listed
// by the addon it stays, at its place in the order.
const LISTED_FEW = 15;

// The picture, not the sound: a device may play a sound it does not announce.
// "legacy" (XviD, DivX) plays on many.
const noPicture = (issue) => issue === 'hdr:dv-only' || (issue.startsWith('codec:') && issue !== 'codec:legacy');

const tooFewSeeders = ({ stream, facts }, counted, runtimeMs) => {
    if (!stream.infoHash || facts.cached) return false;
    const seeders = counted[stream.infoHash.toLowerCase()];
    // Not counted now: the addon's number is not enough to hide it.
    if (typeof seeders !== 'number' || (facts.listedSeeders ?? facts.seeders ?? 0) > LISTED_FEW) return false;
    return seeders * SEEDER_MBPS < (bitrateMbps(facts, runtimeMs) ?? typicalMbps(facts.resolution ?? 480));
};

// analyzed: from rank.js, after liveSeeders.js. transcodes: the server converts
// what the device cannot decode. With no healthy torrent the weak ones stay.
const playableOnly = (analyzed, { transcodes = true, counted = {}, runtimeMs = null } = {}) => {
    const plays = analyzed.filter((item) => transcodes || item.stream.lastUsed || !item.issues.some(noPicture));
    const alive = plays.filter((item) => !tooFewSeeders(item, counted, runtimeMs));
    return alive.length > 0 ? alive : plays;
};

module.exports = { playableOnly };
