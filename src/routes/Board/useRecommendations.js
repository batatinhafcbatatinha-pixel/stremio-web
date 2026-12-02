// Copyright (C) 2017-2026 Smart code 203358507

const React = require('react');
const { recommend } = require('stremio/common/tasteProfile');

const CACHE_KEY = 'taste.recommendations';
const CACHE_MS = 6 * 60 * 60 * 1000;

const cached = () => {
    try {
        const value = JSON.parse(globalThis.localStorage?.getItem(CACHE_KEY) ?? 'null');
        return value && Date.now() - value.at < CACHE_MS && Array.isArray(value.items) ? value.items : null;
    } catch {
        return null;
    }
};

// "Recommended for you" row: refreshed every few hours from the watch history.
const useRecommendations = () => {
    const [items, setItems] = React.useState(() => cached() ?? []);
    React.useEffect(() => {
        if (cached() !== null) return undefined;
        let cancelled = false;
        recommend({ limit: 20 })
            .then((result) => {
                if (cancelled) return;
                setItems(result.items);
                try {
                    globalThis.localStorage?.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), items: result.items }));
                } catch {
                    // storage full
                }
            })
            .catch(() => null);
        return () => {
            cancelled = true;
        };
    }, []);
    return React.useMemo(() => ({ items }), [items]);
};

module.exports = useRecommendations;
