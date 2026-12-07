// Copyright (C) 2017-2023 Smart code 203358507

const React = require('react');
const { useTranslation } = require('react-i18next');
const { useLocation, useParams, useNavigate } = require('react-router');
const { useSearchParams } = require('react-router-dom');
const PropTypes = require('prop-types');
const classnames = require('classnames');
const NotFound = require('stremio/routes/NotFound');
const { useProfile, useNotifications, useOnScrollToBottom, withCoreSuspender } = require('stremio/common');
const { default: toPath } = require('stremio-router/toPath');
const { DelayedRenderer, Chips, Image, MainNavBars, LibItem, MultiselectMenu } = require('stremio/components');
const { default: Placeholder } = require('./Placeholder');
const useLibrary = require('./useLibrary');
const useSelectableInputs = require('./useSelectableInputs');
const { useLibraryGenres, genreOptions } = require('./useLibraryGenres');
const styles = require('./styles');

const SCROLL_TO_BOTTOM_TRESHOLD = 400;
const GENRE_MIN_ITEMS = 20;

function withModel(Library) {
    const LibraryWithModel = () => {
        const location = useLocation();
        const model = React.useMemo(() => {
            return typeof location.pathname === 'string' ?
                location.pathname.match('/library') ?
                    'library'
                    :
                    location.pathname.match('/continuewatching') ?
                        'continue_watching'
                        :
                        null
                :
                null;
        }, [location?.pathname]);

        if (model === null) return <NotFound />;

        return <Library model={model} />;
    };
    LibraryWithModel.displayName = 'LibraryWithModel';
    return LibraryWithModel;
}

const Library = ({ model }) => {
    const { type } = useParams();
    const urlParams = React.useMemo(() => ({
        type
    }), [type]);
    const [queryParams, setQueryParams] = useSearchParams();
    const navigate = useNavigate();
    const { t } = useTranslation();
    const profile = useProfile();
    const notifications = useNotifications();
    const [library, loadNextPage] = useLibrary(model, urlParams, queryParams);
    const [typeSelect, sortChips, hasNextPage] = useSelectableInputs(library);
    const scrollContainerRef = React.useRef(null);
    const onScrollToBottom = React.useCallback(() => {
        if (hasNextPage) {
            loadNextPage();
        }
    }, [hasNextPage, loadNextPage]);
    const onScroll = useOnScrollToBottom(onScrollToBottom, SCROLL_TO_BOTTOM_TRESHOLD);
    // Lists by genre: the library split by the genres Cinemeta gives each title.
    const genre = model === 'library' ? queryParams.get('genre') : null;
    const genresById = useLibraryGenres(library.catalog, model === 'library');
    const genres = React.useMemo(() => genreOptions(library.catalog, genresById), [library.catalog, genresById]);
    const catalog = React.useMemo(() => genre === null ? library.catalog : library.catalog.filter((item) => (genresById[item._id] ?? []).includes(genre)), [library.catalog, genresById, genre]);
    const genreSelect = React.useMemo(() => ({
        options: [{ value: '', label: t('LIBRARY_ALL_GENRES') }]
            .concat(genres.map(({ genre: name, count }) => ({ value: name, label: `${t(name)} (${count})` }))),
        value: genre ?? '',
        onSelect: (value) => {
            setQueryParams((params) => {
                const next = new URLSearchParams(params);
                if (value) next.set('genre', value); else next.delete('genre');
                return next;
            }, { replace: true });
        },
    }), [genres, genre, t, setQueryParams]);
    React.useEffect(() => {
        if (genre !== null && hasNextPage && catalog.length < GENRE_MIN_ITEMS) {
            loadNextPage();
        }
    }, [genre, hasNextPage, catalog.length, loadNextPage]);
    React.useLayoutEffect(() => {
        if (scrollContainerRef.current !== null && library.selected && library.selected.request.page === 1 && library.catalog.length !== 0) {
            scrollContainerRef.current.scrollTop = 0;
        }
    }, [profile.auth, library.selected]);
    React.useEffect(() => {
        if (!library.selected?.type && typeSelect.value) {
            navigate(toPath(typeSelect.value));
        }
    }, [typeSelect.value, library.selected]);
    return (
        <MainNavBars className={styles['library-container']} route={model}>
            {
                // Without an account the core still keeps a library on this
                // device ("Add to library" works): show it instead of the
                // sign-in page as soon as it has something.
                profile.auth !== null || (library.selected !== null && library.catalog.length > 0) ?
                    <div className={styles['library-content']}>
                        {
                            profile.auth === null ?
                                <div className={styles['guest-note']}>{t('LIBRARY_GUEST_LOCAL')}</div>
                                :
                                null
                        }
                        <div className={styles['selectable-inputs-container']}>
                            <MultiselectMenu {...typeSelect} className={styles['select-input-container']} />
                            {
                                model === 'library' && (genres.length > 0 || genre !== null) ?
                                    <MultiselectMenu {...genreSelect} className={styles['select-input-container']} />
                                    :
                                    null
                            }
                            <Chips type={'chip'} {...sortChips} className={styles['select-input-container']} />
                        </div>
                        {
                            library.selected === null ?
                                <DelayedRenderer delay={500}>
                                    <div className={styles['message-container']}>
                                        <Image
                                            className={styles['image']}
                                            src={require('/assets/images/empty.png')}
                                            alt={' '}
                                        />
                                        <div className={styles['message-label']}>{model === 'library' ? t('LIBRARY_NOT_LOADED') : t('BOARD_CONTINUE_WATCHING_NOT_LOADED')}</div>
                                    </div>
                                </DelayedRenderer>
                                :
                                catalog.length === 0 && (genre === null || !hasNextPage) ?
                                    <div className={styles['message-container']}>
                                        <Image
                                            className={styles['image']}
                                            src={require('/assets/images/empty.png')}
                                            alt={' '}
                                        />
                                        <div className={styles['message-label']}>{genre !== null && library.catalog.length > 0 ? t('LIBRARY_GENRE_EMPTY') : model === 'library' ? t('LIBRARY_EMPTY') : t('BOARD_CONTINUE_WATCHING_EMPTY')}</div>
                                    </div>
                                    :
                                    <div ref={scrollContainerRef} className={classnames(styles['meta-items-container'], 'animation-fade-in')} onScroll={onScroll}>
                                        {
                                            catalog.map((libItem, index) => (
                                                <LibItem
                                                    {...libItem}
                                                    key={index}
                                                    notifications={notifications}
                                                    removable={model === 'library'}
                                                    detailsVideosFirst={model === 'library'}
                                                />
                                            ))
                                        }
                                    </div>
                        }
                    </div>
                    :
                    <Placeholder />
            }
        </MainNavBars>
    );
};

Library.propTypes = {
    model: PropTypes.oneOf(['library', 'continue_watching']),
};

// While the core loads (about 1 s on the TV): the grid's shape in grey
// instead of a dark, empty screen.
const SKELETON_COUNT = 20;
const LibraryFallback = ({ model }) => (
    <MainNavBars className={styles['library-container']} route={model}>
        <div className={styles['library-content']}>
            <div className={styles['selectable-inputs-container']} />
            <div className={styles['meta-items-container']} aria-hidden={'true'}>
                {Array.from({ length: SKELETON_COUNT }, (_, index) => <div key={index} className={styles['skeleton-poster']} />)}
            </div>
        </div>
    </MainNavBars>
);

LibraryFallback.propTypes = Library.propTypes;

module.exports = withModel(withCoreSuspender(Library, LibraryFallback));
