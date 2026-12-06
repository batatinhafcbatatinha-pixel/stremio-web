// Copyright (C) 2017-2023 Smart code 203358507

const React = require('react');
const { useCore } = require('stremio/core');
const useModelState = require('stremio/common/useModelState');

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

    const { items } = useModelState({ model: 'local_search', action });

    const search = React.useCallback((query) => {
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
