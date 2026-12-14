// Copyright (C) 2017-2026 Smart code 203358507

// The core downloads Cinemeta's feed.json (566 KB) twice on every start, a
// second after the first. In its worker, a GET of the same address within
// `ttl` gets a copy of the first answer instead of a new download.

const DEDUPED = [/^https:\/\/cinemeta-catalogs\.strem\.io\/feed\.json(\?|$)/];

const installFetchDedupe = (scope, { ttl = 5 * 60 * 1000, patterns = DEDUPED } = {}) => {
    const fetch = scope.fetch;
    if (typeof fetch !== 'function') return;
    const recent = new Map();
    scope.fetch = (input, init) => {
        const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input && input.url;
        const method = ((init && init.method) || (input && typeof input === 'object' && input.method) || 'GET').toUpperCase();
        if (typeof url !== 'string' || method !== 'GET' || !patterns.some((pattern) => pattern.test(url))) {
            return fetch.call(scope, input, init);
        }
        const now = Date.now();
        const cached = recent.get(url);
        if (cached && now - cached.at < ttl) {
            return cached.response.then((response) => response.clone());
        }
        const response = fetch.call(scope, input, init).then((answer) => {
            // Errors are not kept: the next try downloads again.
            if (!answer.ok) recent.delete(url);
            return answer;
        }, (error) => {
            recent.delete(url);
            throw error;
        });
        recent.set(url, { at: now, response });
        return response.then((answer) => answer.clone());
    };
};

module.exports = { installFetchDedupe };
