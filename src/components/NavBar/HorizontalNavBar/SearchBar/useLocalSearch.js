// Copyright (C) 2017-2023 Smart code 203358507

const React = require('react');
const { useCore } = require('stremio/core');
const useModelState = require('stremio/common/useModelState');

const words = (text) => String(text ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);

// The core's index has the English titles and matches loosely: "homem
// aranha" suggested "Homemade". A suggestion stays only if every word typed
// starts one of its words (no translating: a Portuguese title the index lacks
// is simply not suggested).
const plausibleSuggestions = (items, query) => {
    const typed = words(query);
    if (typed.length === 0 || !Array.isArray(items)) return Array.isArray(items) ? items : [];
    return items.filter((item) => {
        const title = words(item.query);
        return typed.every((word) => title.some((part) => part.startsWith(word)));
    });
};

// `enabled` false: the index is not loaded yet (on a TV it costs the core
// worker ~1.5 s, right when the home's catalogs load).
const useLocalSearch = (enabled = true) => {
    const core = useCore();

    const action = React.useMemo(() => (enabled ? {
        action: 'Load',
        args: {
            model: 'LocalSearch',
        }
    } : null), [enabled]);

    const { items: allItems } = useModelState({ model: 'local_search', action });
    const [query, setQuery] = React.useState('');
    const items = React.useMemo(() => plausibleSuggestions(allItems, query), [allItems, query]);

    const search = React.useCallback((query) => {
        setQuery(query);
        core.transport.dispatch({
            action: 'Search',
            args: {
                action: 'Search',
                args: {
                    searchQuery: query,
                    maxResults: 5
                }
            },
        });
    }, []);

    return {
        items,
        search,
    };
};

module.exports = useLocalSearch;
module.exports.plausibleSuggestions = plausibleSuggestions;
