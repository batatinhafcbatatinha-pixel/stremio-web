// Copyright (C) 2017-2026 Smart code 203358507

// What the paused player shows about the title: pure data, so it is testable.

const MAX_PEOPLE = 4;
const MAX_GENRES = 3;

// Cinemeta sends some names with HTML entities ("O&apos;Dea").
const ENTITIES = { amp: '&', apos: '\'', quot: '"', lt: '<', gt: '>', nbsp: ' ' };
const decodeEntities = (value) => value.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, code) => {
    if (code[0] === '#') {
        const point = code[1] === 'x' || code[1] === 'X' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
        return Number.isFinite(point) && point > 0 && point <= 0x10ffff ? String.fromCodePoint(point) : match;
    }
    return ENTITIES[code.toLowerCase()] ?? match;
});

const namesIn = (links, category) => (Array.isArray(links) ? links : [])
    .filter((link) => link && link.category === category && typeof link.name === 'string')
    .map((link) => decodeEntities(link.name));

const imdbRating = (links) => {
    const link = (Array.isArray(links) ? links : []).find((item) => item && item.category === 'imdb');
    const value = link ? parseFloat(link.name) : NaN;
    return Number.isFinite(value) && value > 0 ? value.toFixed(1) : null;
};

const text = (value) => typeof value === 'string' && value.trim().length > 0 ? decodeEntities(value.trim()) : null;

// meta: the player's metaItem content; videoId: the playing video.
const pauseInfo = (meta, videoId) => {
    if (!meta || typeof meta !== 'object') return null;
    const videos = Array.isArray(meta.videos) ? meta.videos : [];
    const video = typeof videoId === 'string' ? videos.find((item) => item && item.id === videoId) ?? null : null;
    const isEpisode = video !== null && Number.isFinite(video.season) && Number.isFinite(video.episode) && video.season > 0;
    const episodeTitle = isEpisode ? text(video.title) ?? text(video.name) : null;
    const facts = [
        text(meta.releaseInfo),
        text(meta.runtime),
        imdbRating(meta.links) !== null ? `IMDb ${imdbRating(meta.links)}` : null,
    ].filter((value) => value !== null);
    return {
        name: text(meta.name) ?? '',
        logo: text(meta.logo),
        episode: isEpisode ? { season: video.season, episode: video.episode, title: episodeTitle } : null,
        facts,
        genres: namesIn(meta.links, 'Genres').slice(0, MAX_GENRES),
        // "Walter Jr.." (an abbreviation ending the sentence): one period.
        description: ((isEpisode ? text(video.overview) : null) ?? text(meta.description))?.replace(/([^.])\.\.$/, '$1.') ?? null,
        directors: namesIn(meta.links, 'Directors').slice(0, MAX_PEOPLE),
        cast: namesIn(meta.links, 'Cast').slice(0, MAX_PEOPLE),
    };
};

module.exports = { pauseInfo, decodeEntities };
