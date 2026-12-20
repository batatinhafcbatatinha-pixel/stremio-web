// Copyright (C) 2017-2023 Smart code 203358507

const React = require('react');
const PropTypes = require('prop-types');
const { isTV } = require('stremio/common/Platform/device');
const { sized } = require('stremio/common/tvImageSize');
const { loadBoardBackdrop, onBoardBackdropChange } = require('stremio/common/boardBackdrop');
const classnames = require('classnames');
const useTranslate = require('stremio/common/useTranslate');
const { default: useVisibleCatalogs } = require('stremio/common/useVisibleCatalogs');
const { useStreamingServer, useNotifications, withCoreSuspender, useProfile } = require('stremio/common');
const { default: useDownloads } = require('stremio/common/useDownloads');
const { default: useOnline } = require('stremio/common/useOnline');
const { ContinueWatchingItem, LiveTvContinueWatchingItem, MainNavBars, MetaItem, MetaRow } = require('stremio/components');
const useBoard = require('./useBoard');
const useContinueWatchingPreview = require('./useContinueWatchingPreview');
const { default: useLiveTvContinueWatching } = require('./useLiveTvContinueWatching');
const useRecommendations = require('./useRecommendations');
const useCustomLists = require('stremio/common/useCustomLists');
const { toBoardItem } = require('stremio/common/customLists');
const { default: Spotlight, Placeholder: SpotlightPlaceholder } = require('./Spotlight');
const { default: useScrolledPast } = require('./Spotlight/useScrolledPast');
const styles = require('./styles');
const { default: StreamingServerWarning } = require('./StreamingServerWarning');
const { default: WelcomeSupportersModal } = require('stremio/components/WelcomeSupportersModal');

const THRESHOLD = 5;
const SPOTLIGHT_FALLBACK_ITEMS = 6;
// Phone: pills at the top keep only movies or only series (as Prime, Hulu, Tubi, Peacock).
const FILTERS = [{ id: 'all', label: 'BOARD_FILTER_ALL' }, { id: 'movie', label: 'BOARD_FILTER_MOVIES' }, { id: 'series', label: 'BOARD_FILTER_SERIES' }];
const byType = (filter) => (item) => filter === 'all' || item?.type === filter;
const filterCatalog = (catalog, filter) => (filter === 'all' ? catalog : { ...catalog, items: catalog.items.filter(byType(filter)) });

// TV: the fade to the page drawn over the picture (no mask, see styles.less).
const BACKDROP_FADE = 'linear-gradient(180deg, transparent 0%, transparent 20%, var(--background-color-primary) 100%), ';

const BoardBackdrop = React.memo(({ setterRef }) => {
    const [backdrop, setBackdrop] = React.useState(null);
    React.useLayoutEffect(() => {
        setterRef.current = setBackdrop;
        return () => {
            setterRef.current = null;
        };
    }, [setterRef]);
    return (
        <div className={classnames(styles['board-backdrop'], { [styles['visible']]: backdrop !== null })} style={backdrop !== null ? { backgroundImage: `${isTV ? BACKDROP_FADE : ''}url("${backdrop.replace(/"/g, '%22')}")` } : undefined} />
    );
});
BoardBackdrop.displayName = 'BoardBackdrop';
BoardBackdrop.propTypes = { setterRef: PropTypes.object.isRequired };

const Board = () => {
    const t = useTranslate();
    const streamingServer = useStreamingServer();
    const continueWatchingPreview = useContinueWatchingPreview();
    const liveTvContinueWatching = useLiveTvContinueWatching();
    const recommendations = useRecommendations();
    const customLists = useCustomLists();
    const [filter, setFilter] = React.useState('all');
    // Personal lists as rows; abandoned titles leave "Continue watching".
    const listRows = React.useMemo(() => ['favorites', 'rewatch'].map((list) => ({ list, items: customLists[list].map(toBoardItem).filter(byType(filter)) })).filter(({ items }) => items.length > 0), [customLists, filter]);
    const abandoned = React.useMemo(() => new Set(customLists.abandoned.map(({ id }) => id)), [customLists]);
    const visibleContinueWatching = React.useMemo(() => abandoned.size === 0 && filter === 'all' ? continueWatchingPreview : {
        ...continueWatchingPreview,
        items: continueWatchingPreview.items.filter((item) => !abandoned.has(item.id ?? item._id) && byType(filter)(item)),
    }, [continueWatchingPreview, abandoned, filter]);
    const recommended = React.useMemo(() => filterCatalog(recommendations, filter), [recommendations, filter]);
    const [board, loadBoardRows, loadNextPage] = useBoard();
    const notifications = useNotifications();
    const profile = useProfile();
    const online = useOnline();
    const downloads = useDownloads(false);
    const downloadedTitles = React.useMemo(() => {
        return downloads.titles.filter(({ meta, items }) => meta !== null && items.some(({ status }) => status === 'Finished'));
    }, [downloads.titles]);
    const continueWatching = React.useMemo(() => ({
        ...visibleContinueWatching,
        items: visibleContinueWatching.items.map((item) => {
            const downloaded = item.state.videoId !== null ?
                downloads.itemsByVideoId.get(item.state.videoId)?.status === 'Finished'
                :
                downloadedTitles.some(({ meta }) => meta.id === item._id);
            return { ...item, downloaded, dimmed: !online && downloads.canAdd && !downloaded };
        }),
    }), [visibleContinueWatching, downloadedTitles, downloads.itemsByVideoId, online, downloads.canAdd]);
    const downloadsCatalog = React.useMemo(() => ({
        items: downloadedTitles.map(({ meta, images, deepLinks }) => ({
            id: meta.id,
            type: meta.type,
            name: meta.name,
            poster: images.poster,
            posterShape: 'poster',
            deepLinks,
        })),
        deepLinks: { library: '#/downloads' },
    }), [downloadedTitles]);
    const liveTvCatalog = React.useMemo(() => ({
        items: (Array.isArray(liveTvContinueWatching.items) ? liveTvContinueWatching.items : [])
            .map((item) => ({ ...item, posterShape: 'landscape' })),
    }), [liveTvContinueWatching.items]);
    // Big highlight at the top, as in every streaming app. Without one from the
    // core, the first catalog's titles that have a backdrop and a synopsis.
    // "Show Spotlight" off: none at all (the fallback below used to bring it back).
    const spotlightEnabled = profile.settings.boardSpotlight?.enabled !== false;
    const spotlightItems = React.useMemo(() => {
        if (!spotlightEnabled) return [];
        if (board.spotlight?.type === 'Ready' && board.spotlight.content.filter(byType(filter)).length > 0) return board.spotlight.content.filter(byType(filter));
        const first = board.catalogs.find((catalog) => catalog.content?.type === 'Ready' && byType(filter)(catalog));
        if (!first) return [];
        return first.content.content
            .filter(byType(filter))
            .filter((item) => typeof item.background === 'string' && typeof item.description === 'string' && item.description.length > 0 && item.deepLinks)
            .slice(0, SPOTLIGHT_FALLBACK_ITEMS);
    }, [board.spotlight, board.catalogs, filter, spotlightEnabled]);
    const spotlightVisible = spotlightItems.length > 0 || (spotlightEnabled && board.spotlight?.type === 'Loading');
    const boardCatalogsOffset =
        (spotlightVisible ? 1 : 0) +
        (continueWatchingPreview.items.length > 0 ? 1 : 0) +
        (liveTvCatalog.items.length > 0 ? 1 : 0) +
        (!online && downloadsCatalog.items.length > 0 ? 1 : 0);
    const showStreamingServerWarning = React.useMemo(() => {
        return streamingServer.settings !== null && streamingServer.settings.type === 'Err' && (
            isNaN(profile.settings.streamingServerWarningDismissed.getTime()) ||
            profile.settings.streamingServerWarningDismissed.getTime() < Date.now());
    }, [profile.settings, streamingServer.settings]);
    // TV: the first row of posters gets the focus when the screen opens.
    const firstRow = continueWatching.items.length > 0 ? 'continue' :
        liveTvCatalog.items.length > 0 ? 'live' :
            listRows.length > 0 ? `list-${listRows[0].list}` :
                recommended.items.length > 0 ? 'recommended' :
                    `catalog-${board.catalogs.findIndex((catalog) => catalog.content?.type === 'Ready' && byType(filter)(catalog))}`;
    const { catalogRows, scrollContainerRef, onScroll } = useVisibleCatalogs({
        catalogs: board.catalogs,
        loadRange: loadBoardRows,
        leadingRows: boardCatalogsOffset,
        preloadRows: THRESHOLD,
    });
    const spotlightSentinelRef = React.useRef(null);
    const scrolledPastSpotlight = useScrolledPast(spotlightSentinelRef, scrollContainerRef, spotlightItems.length > 0);
    // Backdrop of the focused title (remote / keyboard navigation).
    const backgroundByHref = React.useMemo(() => {
        const map = new Map();
        const add = (item) => {
            const background = item && typeof item.background === 'string' ? sized(item.background, 'background', isTV) : null;
            if (background === null || !item.deepLinks) return;
            [item.deepLinks.metaDetailsVideos, item.deepLinks.metaDetailsStreams].forEach((href) => {
                if (typeof href === 'string') map.set(href, background);
            });
        };
        board.catalogs.forEach((catalog) => {
            if (catalog.content?.type === 'Ready') catalog.content.content.forEach(add);
        });
        recommendations.items.forEach(add);
        return map;
    }, [board.catalogs, recommendations.items]);
    // The picture lives in its own component: a state here re-rendered the
    // whole Home (every row) on each arrow press. Board only follows whether
    // there is one, for the highlight's picture.
    const backdropRef = React.useRef(null);
    const [hasBackdrop, setHasBackdrop] = React.useState(false);
    const [backdropEnabled, setBackdropEnabled] = React.useState(() => loadBoardBackdrop(isTV));
    React.useEffect(() => onBoardBackdropChange(setBackdropEnabled), []);
    const setBackdrop = React.useCallback((url) => {
        backdropRef.current?.(url);
        setHasBackdrop(url !== null);
    }, []);
    const onFocusCapture = React.useCallback((event) => {
        if (!backdropEnabled) return;
        // The highlight shows its own picture: the focused title's backdrop
        // under it made two pictures (three with a drawn theme) blend.
        if (event.target instanceof Element && event.target.closest(`.${styles['board-spotlight']}`)) {
            setBackdrop(null);
            return;
        }
        const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
        if (link === null) return;
        // A title without a backdrop (Continue watching) clears the previous
        // title's: the highlight's picture shows again instead of a stale one.
        setBackdrop(backgroundByHref.get(link.getAttribute('href')) ?? null);
    }, [backgroundByHref, setBackdrop, backdropEnabled]);
    return (
        <div className={styles['board-container']} onFocusCapture={onFocusCapture}>
            {backdropEnabled ? <BoardBackdrop setterRef={backdropRef} /> : null}
            {/* No Stremio announcements or promotions (Black Friday plan and the
                like): they took the focus on the TV and their button opened the
                website. Removed on purpose; do not bring back. */}
            <MainNavBars className={classnames(styles['board-content-container'], { [styles['with-spotlight']]: spotlightVisible, [styles['scrolled']]: scrolledPastSpotlight })} route={'board'}>
                <div ref={scrollContainerRef} className={styles['board-content']} onScroll={onScroll}>
                    <div className={styles['board-filters']} role={'tablist'}>
                        {
                            FILTERS.map(({ id, label }) => (
                                <button
                                    key={id}
                                    type={'button'}
                                    role={'tab'}
                                    aria-selected={filter === id}
                                    className={classnames(styles['board-filter'], { [styles['selected']]: filter === id })}
                                    onClick={() => setFilter(id)}>
                                    {t.string(label)}
                                </button>
                            ))
                        }
                    </div>
                    {
                        spotlightItems.length > 0 ?
                            <Spotlight
                                key={spotlightItems[0].id}
                                className={styles['board-spotlight']}
                                items={spotlightItems}
                                artHidden={backdropEnabled && hasBackdrop}
                                sentinelRef={spotlightSentinelRef}
                            />
                            :
                            spotlightVisible ?
                                <SpotlightPlaceholder className={styles['board-spotlight']} />
                                :
                                null
                    }
                    {
                        continueWatching.items.length > 0 ?
                            <MetaRow
                                className={classnames(styles['board-row'], styles['continue-watching-row'], 'animation-fade-in')}
                                title={t.string('BOARD_CONTINUE_WATCHING')}
                                catalog={continueWatching}
                                autoFocus={firstRow === 'continue'}
                                itemComponent={ContinueWatchingItem}
                                scrollable={true}
                                notifications={notifications}
                            />
                            :
                            null
                    }
                    {
                        !online && downloadsCatalog.items.length > 0 ?
                            <MetaRow
                                className={classnames(styles['board-row'], styles['board-row-poster'], 'animation-fade-in')}
                                title={t.string('DOWNLOADS')}
                                catalog={downloadsCatalog}
                                itemComponent={MetaItem}
                                scrollable={true}
                            />
                            :
                            null
                    }
                    {
                        liveTvCatalog.items.length > 0 ?
                            <MetaRow
                                className={classnames(styles['board-row'], styles['board-row-landscape'], 'animation-fade-in')}
                                title={t.string('BOARD_CONTINUE_WATCHING_LIVE')}
                                catalog={liveTvCatalog}
                                autoFocus={firstRow === 'live'}
                                itemComponent={LiveTvContinueWatchingItem}
                                scrollable={true}
                                notifications={notifications}
                            />
                            :
                            null
                    }
                    {listRows.map(({ list, items }) => (
                        <MetaRow
                            key={list}
                            className={classnames(styles['board-row'], styles['board-row-poster'], 'animation-fade-in')}
                            title={t.string(`LISTS_${list.toUpperCase()}`)}
                            catalog={{ items }}
                            autoFocus={firstRow === `list-${list}`}
                            itemComponent={MetaItem}
                        />
                    ))}
                    {
                        recommended.items.length > 0 ?
                            <MetaRow
                                className={classnames(styles['board-row'], styles['board-row-poster'], 'animation-fade-in')}
                                title={t.string('BOARD_RECOMMENDED')}
                                catalog={recommended}
                                autoFocus={firstRow === 'recommended'}
                                itemComponent={MetaItem}
                            />
                            :
                            null
                    }
                    {catalogRows.map(({ catalog, index }) => {
                        if (!byType(filter)(catalog)) return null;
                        const key = catalog.deepLinks?.discover ?? `${catalog.addon?.manifest?.id ?? ''}:${catalog.type}:${catalog.id}:${index}`;
                        switch (catalog.content?.type) {
                            case 'Ready': {
                                return (
                                    <MetaRow
                                        key={key}
                                        className={classnames(styles['board-row'], styles[`board-row-${catalog.content.content[0].posterShape}`], 'animation-fade-in')}
                                        catalog={catalog}
                                        autoFocus={firstRow === `catalog-${index}`}
                                        itemComponent={MetaItem}
                                        scrollable={true}
                                        catalogIndex={index}
                                        onLoadNextPage={loadNextPage}
                                        hasMore={Boolean(catalog.nextPage)}
                                        loadingMore={Boolean(catalog.loadingNextPage)}
                                    />
                                );
                            }
                            case 'Err': {
                                if (catalog.content.content !== 'EmptyContent') {
                                    return (
                                        <MetaRow
                                            key={key}
                                            className={classnames(styles['board-row'], 'animation-fade-in')}
                                            catalog={catalog}
                                            message={catalog.content.content}
                                        />
                                    );
                                }
                                return null;
                            }
                            default: {
                                return (
                                    <MetaRow.Placeholder
                                        key={key}
                                        className={classnames(styles['board-row'], styles['board-row-poster'], 'animation-fade-in')}
                                        catalog={catalog}
                                        title={t.catalogTitle(catalog)}
                                    />
                                );
                            }
                        }
                    })}
                </div>
            </MainNavBars>
            {
                showStreamingServerWarning ?
                    <StreamingServerWarning className={styles['board-warning-container']} />
                    :
                    null
            }
            <WelcomeSupportersModal />
        </div>
    );
};

const BoardFallback = () => (
    <div className={styles['board-container']}>
        <MainNavBars className={styles['board-content-container']} route={'board'} />
    </div>
);

module.exports = withCoreSuspender(Board, BoardFallback);
