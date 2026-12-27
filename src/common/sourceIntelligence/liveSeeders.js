// Copyright (C) 2017-2026 Smart code 203358507

// The seeders each torrent has right now, counted by the local service
// (stremio-subgen, /seeders) from the trackers: an addon's number can be weeks
// old. Without the service, the addon's number stays.
const known = new Map(); // hash -> { at, seeders }
const KEEP_MS = 5 * 60 * 1000;
const KEEP_MOST = 2000;
// What the service takes in one request.
const MOST_ASKED = 300;

// { hash: seeders } of those the trackers answered about; the rest is missing.
const countSeeders = async (serviceUrl, hashes, { now = Date.now, request = globalThis.fetch } = {}) => {
    const wanted = Array.from(new Set(hashes.map((hash) => hash.toLowerCase())));
    const asked = wanted.filter((hash) => !known.has(hash) || now() - known.get(hash).at > KEEP_MS);
    if (known.size > KEEP_MOST) known.clear();
    const parts = [];
    for (let at = 0; at < asked.length; at += MOST_ASKED) parts.push(asked.slice(at, at + MOST_ASKED));
    await Promise.all(parts.map(async (part) => {
        try {
            // No content type: a plain request, without a preflight.
            const response = await request(`${serviceUrl}/seeders`, { method: 'POST', body: JSON.stringify(part) });
            if (!response.ok) return;
            const counted = await response.json();
            part.forEach((hash) => known.set(hash, { at: now(), seeders: typeof counted[hash] === 'number' ? counted[hash] : null }));
        } catch {
            // no service: nothing is known
        }
    }));
    return wanted.reduce((all, hash) => {
        const seeders = known.get(hash)?.seeders;
        if (typeof seeders === 'number') all[hash] = seeders;
        return all;
    }, {});
};

// The analyzed sources (rank.js) with the seeders counted now.
const withLiveSeeders = (analyzed, counted) => analyzed.map((item) => {
    const seeders = item.stream.infoHash ? counted[item.stream.infoHash.toLowerCase()] : undefined;
    return typeof seeders === 'number' ? { ...item, facts: { ...item.facts, seeders, listedSeeders: item.facts.seeders } } : item;
});

module.exports = { countSeeders, withLiveSeeders };
