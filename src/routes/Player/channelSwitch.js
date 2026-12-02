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

// First stream the player can open (not an external page).
const firstPlayable = (streamGroups) => {
    for (const group of Array.isArray(streamGroups) ? streamGroups : []) {
        const content = group && group.content;
        if (!content || content.type !== 'Ready' || !Array.isArray(content.content)) continue;
        const stream = content.content.find((item) => item && item.deepLinks && typeof item.deepLinks.player === 'string' &&
            (typeof item.url === 'string' || typeof item.ytId === 'string' || typeof item.infoHash === 'string'));
        if (stream) return stream;
    }
    return null;
};

module.exports = { channelHref, firstPlayable };
