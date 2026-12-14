// Copyright (C) 2017-2026 Smart code 203358507

// Channel up/down for live TV addons. The addon lists the neighbouring
// channels as meta links in a "Canais"/"Channels" category, named with
// ◀ (previous) and ▶ (next) and pointing to stremio:///detail/tv/<id>/<id>.
// The details page then starts the first playable stream (?autoplay=1).

const CATEGORIES = ['canais', 'channels'];
const MARKERS = { previous: '◀', next: '▶' };

const channelHref = (links, direction) => {
    const marker = MARKERS[direction];
    if (!Array.isArray(links) || !marker) return null;
    const link = links.find((item) => item !== null && typeof item === 'object' &&
        typeof item.category === 'string' && CATEGORIES.includes(item.category.toLowerCase()) &&
        typeof item.name === 'string' && item.name.trim().startsWith(marker) &&
        typeof item.url === 'string' && /^stremio:\/\/\/detail\//.test(item.url));
    return link ? `#${link.url.replace(/^stremio:\/\//, '')}?autoplay=1` : null;
};

// Streams the player can open (not external pages), in the addons' order.
const playableStreams = (streamGroups) => {
    const streams = [];
    for (const group of Array.isArray(streamGroups) ? streamGroups : []) {
        const content = group && group.content;
        if (!content || content.type !== 'Ready' || !Array.isArray(content.content)) continue;
        streams.push(...content.content.filter((item) => item && item.deepLinks && typeof item.deepLinks.player === 'string' &&
            (typeof item.url === 'string' || typeof item.ytId === 'string' || typeof item.infoHash === 'string')));
    }
    return streams;
};

const firstPlayable = (streamGroups) => playableStreams(streamGroups)[0] ?? null;

// The current channel again (?autoplay=1 picks what is on air now). `played`,
// the programme that just ended, is skipped when the guide still lists it.
const retuneHref = (type, id, played) => typeof type === 'string' && typeof id === 'string' ?
    `#/detail/${encodeURIComponent(type)}/${encodeURIComponent(id)}/${encodeURIComponent(id)}?autoplay=1` +
    (typeof played === 'string' && played.length > 0 ? `&skip=${encodeURIComponent(played)}` : '') : null;

// The streams to tune in to, without the one to skip (unless it is the only one).
const tuneStreams = (streamGroups, skip) => {
    const streams = playableStreams(streamGroups);
    const rest = typeof skip === 'string' ? streams.filter((stream) => stream.deepLinks.player !== skip) : streams;
    return rest.length > 0 ? rest : streams;
};

module.exports = { channelHref, firstPlayable, playableStreams, retuneHref, tuneStreams };
