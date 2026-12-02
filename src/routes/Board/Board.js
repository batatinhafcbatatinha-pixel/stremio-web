// Copyright (C) 2017-2023 Smart code 203358507

const React = require('react');
const classnames = require('classnames');
const useTranslate = require('stremio/common/useTranslate');
const { default: useVisibleCatalogs } = require('stremio/common/useVisibleCatalogs');
const { useStreamingServer, useNotifications, withCoreSuspender, useProfile } = require('stremio/common');
const { ContinueWatchingItem, EventModal, LiveTvContinueWatchingItem, MainNavBars, MetaItem, MetaRow } = require('stremio/components');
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
const { default: RemoteNotification } = require('stremio/components/RemoteNotification');

const THRESHOLD = 5;

const Board = () => {
    const t = useTranslate();
    const streamingServer = useStreamingServer();
    const continueWatchingPreview = useContinueWatchingPreview();
    const liveTvContinueWatching = useLiveTvContinueWatching();
    const recommendations = useRecommendations();
    const customLists = useCustomLists();
    // Personal lists as rows; abandoned titles leave "Continue watching".
    const listRows = React.useMemo(() => ['favorites', 'rewatch'].map((list) => ({ list, items: customLists[list].map(toBoardItem) })).filter(({ items }) => items.length > 0), [customLists]);
    const abandoned = React.useMemo(() => new Set(customLists.abandoned.map(({ id }) => id)), [customLists]);
    const continueWatching = React.useMemo(() => abandoned.size === 0 ? continueWatchingPreview : {
        ...continueWatchingPreview,
        items: continueWatchingPreview.items.filter((item) => !abandoned.has(item.id ?? item._id)),
    }, [continueWatchingPreview, abandoned]);
    const [board, loadBoardRows] = useBoard();
    const notifications = useNotifications();
    const profile = useProfile();
    const liveTvCatalog = React.useMemo(() => ({
        items: (Array.isArray(liveTvContinueWatching.items) ? liveTvContinueWatching.items : [])
            .map((item) => ({ ...item, posterShape: 'landscape' })),
    }), [liveTvContinueWatching.items]);
    const spotlightItems = board.spotlight?.type === 'Ready' ? board.spotlight.content : [];
    const spotlightVisible = spotlightItems.length > 0 || board.spotlight?.type === 'Loading';
    const boardCatalogsOffset =
        (spotlightVisible ? 1 : 0) +
        (continueWatchingPreview.items.length > 0 ? 1 : 0) +
        (liveTvCatalog.items.length > 0 ? 1 : 0);
    const showStreamingServerWarning = React.useMemo(() => {
        return streamingServer.settings !== null && streamingServer.settings.type === 'Err' && (
            isNaN(profile.settings.streamingServerWarningDismissed.getTime()) ||
            profile.settings.streamingServerWarningDismissed.getTime() < Date.now());
    }, [profile.settings, streamingServer.settings]);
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
            const background = item && typeof item.background === 'string' ? item.background : null;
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
    const [backdrop, setBackdrop] = React.useState(null);
    const onFocusCapture = React.useCallback((event) => {
        const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
        const background = link !== null ? backgroundByHref.get(link.getAttribute('href')) : undefined;
        if (background !== undefined) setBackdrop(background);
    }, [backgroundByHref]);
    return (
        <div className={styles['board-container']} onFocusCapture={onFocusCapture}>
            <div className={classnames(styles['board-backdrop'], { [styles['visible']]: backdrop !== null })} style={backdrop !== null ? { backgroundImage: `url("${backdrop.replace(/"/g, '%22')}")` } : undefined} />
            <EventModal />
            <RemoteNotification catalogs={board.catalogs} watching={continueWatchingPreview.items} />
            <MainNavBars className={classnames(styles['board-content-container'], { [styles['with-spotlight']]: spotlightVisible, [styles['scrolled']]: scrolledPastSpotlight })} route={'board'}>
                <div ref={scrollContainerRef} className={styles['board-content']} onScroll={onScroll}>
                    {
                        spotlightItems.length > 0 ?
                            <Spotlight
                                key={spotlightItems[0].id}
                                className={styles['board-spotlight']}
                                items={spotlightItems}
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
                                itemComponent={ContinueWatchingItem}
                                notifications={notifications}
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
                                itemComponent={LiveTvContinueWatchingItem}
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
                            itemComponent={MetaItem}
                        />
                    ))}
                    {
                        recommendations.items.length > 0 ?
                            <MetaRow
                                className={classnames(styles['board-row'], styles['board-row-poster'], 'animation-fade-in')}
                                title={t.string('BOARD_RECOMMENDED')}
                                catalog={recommendations}
                                itemComponent={MetaItem}
                            />
                            :
                            null
                    }
                    {catalogRows.map(({ catalog, index }) => {
                        switch (catalog.content?.type) {
                            case 'Ready': {
                                return (
                                    <MetaRow
                                        key={index}
                                        className={classnames(styles['board-row'], styles[`board-row-${catalog.content.content[0].posterShape}`], 'animation-fade-in')}
                                        catalog={catalog}
                                        itemComponent={MetaItem}
                                    />
                                );
                            }
                            case 'Err': {
                                if (catalog.content.content !== 'EmptyContent') {
                                    return (
                                        <MetaRow
                                            key={index}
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
                                        key={index}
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
