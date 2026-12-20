// Copyright (C) 2017-2026 Smart code 203358507

// X-Ray cast: actor, character and photo for a title, from open sources that
// need no key: TVmaze for series (with the guests of the episode) and
// Wikidata for movies (cast, or voice actors in animation). Cinemeta only
// has the actors' names.

export type CastMember = {
    actor: string,
    character: string | null,
    photo: string | null,
    guest: boolean, // only in this episode
    dubber?: string | null, // animation: the Brazilian voice (dubbing.ts)
};

// v2: casts kept before the 'mul' labels lack those actors.
const CACHE_PREFIX = 'xray.cast3.';
const CACHE_DAYS = 7;
const MAX_CAST = 30;

// Wikidata's query service often answers 502/503 for a moment: one more try.
// Each request gives up after 10 s so a slow source does not hold the rest.
const getJson = async (url: string, init?: RequestInit, retries = 1): Promise<any> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    try {
        const response = await fetch(url, { ...init, signal: controller.signal });
        if (response.status >= 500 && retries > 0) {
            await new Promise((resolve) => setTimeout(resolve, 1500));
            return getJson(url, init, retries - 1);
        }
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json();
    } finally {
        clearTimeout(timer);
    }
};

const https = (url: unknown) => typeof url === 'string' && url.length > 0 ? url.replace(/^http:/, 'https:') : null;

type TvmazeCredit = {
    person?: { name?: string, image?: { medium?: string } | null },
    character?: { name?: string, image?: { medium?: string } | null },
};

const fromTvmaze = (credit: TvmazeCredit, guest: boolean): CastMember | null => {
    const actor = credit.person?.name;
    if (!actor) return null;
    return {
        actor,
        character: credit.character?.name || null,
        // The actor's own photo first: it is who the viewer sees on screen.
        photo: https(credit.person?.image?.medium) ?? https(credit.character?.image?.medium),
        guest,
    };
};

const seriesCast = async (imdbId: string, season: number | null, episode: number | null): Promise<CastMember[]> => {
    const show = await getJson(`https://api.tvmaze.com/lookup/shows?imdb=${encodeURIComponent(imdbId)}`);
    if (!show?.id) return [];
    const main: CastMember[] = (await getJson(`https://api.tvmaze.com/shows/${show.id}/cast`) as TvmazeCredit[])
        .map((credit) => fromTvmaze(credit, false))
        .filter((member): member is CastMember => member !== null);
    let guests: CastMember[] = [];
    if (season !== null && episode !== null) {
        try {
            const found = await getJson(`https://api.tvmaze.com/shows/${show.id}/episodebynumber?season=${season}&number=${episode}`);
            if (found?.id) {
                guests = (await getJson(`https://api.tvmaze.com/episodes/${found.id}/guestcast`) as TvmazeCredit[])
                    .map((credit) => fromTvmaze(credit, true))
                    .filter((member): member is CastMember => member !== null);
            }
        } catch {
            // no guest list: the main cast is still there
        }
    }
    const seen = new Set(main.map((member) => member.actor));
    return main.concat(guests.filter((member) => !seen.has(member.actor)));
};

// Character names in the language being heard: Portuguese for the dub,
// otherwise English (the original, or the closest to it Wikidata has).
// Wikidata keeps many people's names only as the multilingual label ('mul'):
// without it Hugo Weaving was a bare Q42204 and left out of The Matrix.
const movieCast = async (imdbId: string, billing: string[], dubbed: boolean): Promise<CastMember[]> => {
    const query = `SELECT ?actor ?actorLabel ?roleLabel ?image WHERE {
        ?film wdt:P345 "${imdbId.replace(/[^a-z0-9]/gi, '')}" .
        { ?film p:P161 ?statement . ?statement ps:P161 ?actor . }
        UNION { ?film p:P725 ?statement . ?statement ps:P725 ?actor . }
        OPTIONAL { ?statement pq:P453 ?role . }
        OPTIONAL { ?actor wdt:P18 ?image . }
        SERVICE wikibase:label { bd:serviceParam wikibase:language "${dubbed ? 'pt-br,pt,mul,en' : 'en,mul,pt'}". }
    }`;
    const data = await getJson(`https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(query)}`, {
        headers: { accept: 'application/sparql-results+json' },
    });
    const byActor = new Map<string, CastMember>();
    (data?.results?.bindings ?? []).forEach((row: Record<string, { value: string } | undefined>) => {
        const actor = row.actorLabel?.value;
        if (!actor || /^Q\d+$/.test(actor)) return;
        const role = row.roleLabel?.value && !/^Q\d+$/.test(row.roleLabel.value) ? row.roleLabel.value : null;
        const image = row.image?.value ? `${https(row.image.value)}?width=240` : null;
        const current = byActor.get(actor);
        byActor.set(actor, {
            actor,
            character: current?.character ?? role,
            photo: current?.photo ?? image,
            guest: false,
        });
    });
    // Wikidata has no billing order: Cinemeta's list (top billed) leads.
    const rank = (member: CastMember) => {
        const index = billing.indexOf(member.actor);
        return index === -1 ? billing.length : index;
    };
    return Array.from(byActor.values()).sort((a, b) => rank(a) - rank(b));
};

const memory = new Map<string, CastMember[]>();

const readCache = (key: string): CastMember[] | null => {
    const remembered = memory.get(key);
    if (remembered) return remembered;
    try {
        const cached = JSON.parse(localStorage.getItem(CACHE_PREFIX + key) || 'null');
        if (cached && Array.isArray(cached.cast) && Date.now() - cached.at < CACHE_DAYS * 86400000) return cached.cast;
    } catch {
        // ignore
    }
    return null;
};

const writeCache = (key: string, cast: CastMember[]) => {
    memory.set(key, cast);
    try {
        localStorage.setItem(CACHE_PREFIX + key, JSON.stringify({ at: Date.now(), cast }));
    } catch {
        // full storage: fetched again next time
    }
};

const inFlight = new Map<string, Promise<CastMember[]>>();

// `videoId` is the episode id ("tt0903747:1:3") or the movie's own id.
export const loadCast = (type: string, imdbId: string, videoId: string | null, billing: string[], dubbed = false, companion?: string | null): Promise<CastMember[]> => {
    if (!/^tt\d+$/.test(imdbId)) return Promise.resolve([]);
    const parts = (videoId ?? '').split(':');
    const season = type === 'series' && parts.length === 3 ? Number(parts[1]) : null;
    const episode = type === 'series' && parts.length === 3 ? Number(parts[2]) : null;
    const key = type === 'series' ? `${imdbId}:${season ?? ''}:${episode ?? ''}` : `${imdbId}:${dubbed ? 'pt' : 'en'}`;
    const cached = readCache(key);
    if (cached) return Promise.resolve(cached);
    const running = inFlight.get(key);
    if (running) return running;
    const resolve = async (): Promise<CastMember[]> => {
        if (type === 'series') {
            const list = await seriesCast(imdbId, season, episode).catch(() => []);
            if (list.length) return list;
        }
        if (companion) {
            const list = await getJson(companion + '/xray/cast', {
                method: 'POST', headers: { 'content-type': 'application/json' },
                body: JSON.stringify({ imdbId, billing: billing.slice(0, 12), dubbed })
            }, 0).catch(() => null);
            if (Array.isArray(list) && list.length) return list.map((member) => ({ ...member, guest: false }));
        }
        return movieCast(imdbId, billing, dubbed);
    };
    const request = resolve()
        .then((cast) => {
            const trimmed = cast.slice(0, MAX_CAST);
            if (trimmed.length > 0) writeCache(key, trimmed);
            return trimmed;
        })
        .finally(() => inFlight.delete(key));
    inFlight.set(key, request);
    return request;
};
