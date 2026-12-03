// Copyright (C) 2017-2026 Smart code 203358507

const React = require('react');
const { fetchSeedMetas } = require('stremio/common/tasteProfile');

const BATCH = 20;
const isImdb = (id) => typeof id === 'string' && /^tt\d+$/.test(id);

// Genres of the titles in the library, from Cinemeta (cached with the taste
// profile's metas), so the library can be split by genre.
const useLibraryGenres = (catalog, enabled) => {
    const [genresById, setGenresById] = React.useState({});
    React.useEffect(() => {
        if (!enabled) return undefined;
        const seeds = catalog
            .filter((item) => isImdb(item._id) && (item.type === 'movie' || item.type === 'series'))
            .map((item) => ({ id: item._id, type: item.type }));
        if (seeds.length === 0) return undefined;
        let cancelled = false;
        (async () => {
            for (let start = 0; start < seeds.length && !cancelled; start += BATCH) {
                const cache = await fetchSeedMetas(seeds.slice(start, start + BATCH));
                if (cancelled) return;
                setGenresById((previous) => {
                    const next = { ...previous };
                    seeds.forEach(({ id }) => {
                        if (cache[id]) next[id] = cache[id].genres;
                    });
                    return next;
                });
            }
        })().catch(() => null);
        return () => {
            cancelled = true;
        };
    }, [catalog, enabled]);
    return genresById;
};

// Genres present in the loaded items, most common first.
const genreOptions = (catalog, genresById) => {
    const counts = new Map();
    catalog.forEach((item) => {
        (genresById[item._id] ?? []).forEach((genre) => counts.set(genre, (counts.get(genre) ?? 0) + 1));
    });
    return Array.from(counts).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([genre, count]) => ({ genre, count }));
};

module.exports = { useLibraryGenres, genreOptions };
