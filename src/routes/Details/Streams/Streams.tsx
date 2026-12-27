// Copyright (C) 2017-2026 Smart code 203358507

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import classNames from 'classnames';
import { useTranslation } from 'react-i18next';
import { useGoBack } from 'stremio-router';
import Icon from '@stremio/stremio-icons/react';
import Button from 'stremio/components/Button';
import MultiselectMenu from 'stremio/components/MultiselectMenu';
import SegmentedControl from 'stremio/components/SegmentedControl';
import { useProfile } from 'stremio/common';
import useMediaQuery from 'stremio/common/useMediaQuery';
import useStreamingServer from 'stremio/common/useStreamingServer';
import { isTV } from 'stremio/common/Platform/device';
import { getEpisodeLabel } from 'stremio/common/format';
import type { DownloadActions } from 'stremio/common/useDownloads';
import Panel from '../Panel';
import useEpisodeNavigation from '../useEpisodeNavigation';
import Placeholder from '../Placeholder';
import Message from 'stremio/components/Message';
import EpisodePicker from '../EpisodePicker';
import Stream from './Stream';
import DownloadStream from './DownloadStream';
import useStreamsByAddon from './useStreamsByAddon';
import usePlayableGroups, { type Item } from './usePlayableGroups';
import EndTime from './EndTime';
import styles from './Streams.less';

const { sortAnalyzed, chipsFor, SORTS, runtimeMs } = require('stremio/common/sourceIntelligence');
const { remainingOf } = require('stremio/common/endTime');
const { saveSourceQueue } = require('stremio/common/sourceIntelligence/sourceQueue');

// TV: sources drawn a page at a time. A popular title brings over 1,700 of
// them (Torrentio, Comet...): drawing all at once froze the Samsung TV for
// 15-20 s with a black screen. More are drawn as the focus nears the end.
const STREAMS_STEP = isTV ? 20 : Infinity;
const STREAMS_AHEAD = 5;

const SORT_KEY = 'streams.sort';
const loadSort = (): string => {
    try {
        const value = globalThis.localStorage?.getItem(SORT_KEY);
        return value && SORTS.includes(value) ? value : 'addon';
    } catch {
        return 'addon';
    }
};

type Analyzed = Item & { addonName: string, addon: Addon };

// A source that only opens a website (WatchHub: Netflix, Disney+...): on the
// TV it would leave the app for the browser.
const opensWebsite = (stream: Stream) => typeof stream.externalUrl === 'string' && !stream.url && !stream.infoHash && !stream.ytId;

// TV: the sources that play in the app first, websites last, so the focus and
// a distracted OK never land on a link out of the app.
const websitesLast = <T extends { stream: Stream }>(items: T[]): T[] => isTV ?
    items.filter((item) => !opensWebsite(item.stream)).concat(items.filter((item) => opensWebsite(item.stream)))
    :
    items;

type Props = {
    streams: MetaDetails['streams'],
    video: Video | null,
    // The movie's or episode's runtime ("92 min"): bitrates for the best combination.
    runtime?: string | null,
    videoId?: string | null,
    libraryItem?: LibraryItem | null,
    type: string,
    canMarkWatched: boolean,
    title?: string,
    downloadItem?: DownloadsItem | null,
    onBack?: () => void,
    onEpisodeSearch?: (season: number, episode: number) => void,
    onDownload?: (stream: Stream, addon: Addon, season: boolean) => void,
    downloadActions?: DownloadActions,
};

type ReadyStreamsProps = {
    sort: string,
    items: Map<Stream, Item>,
    queueId: string | null,
    groups: ReturnType<typeof useStreamsByAddon>['groups'],
    showAddonName: boolean,
    playerType: Settings['playerType'],
    video: Video | null,
    canMarkWatched: boolean,
    downloaded: boolean,
    onDownload?: (stream: Stream, addon: Addon, season: boolean) => void,
};

const ReadyStreams = ({ sort, items, queueId, groups, showAddonName, playerType, video, canMarkWatched, downloaded, onDownload }: ReadyStreamsProps) => {
    const { t } = useTranslation();
    const streamingServer = useStreamingServer();
    const [limit, setLimit] = useState(STREAMS_STEP);
    // Another order or add-on: back to the first page.
    useEffect(() => setLimit(STREAMS_STEP), [sort, groups.length === 1 ? groups[0]?.addon.transportUrl : null]);
    const showMore = useCallback(() => setLimit((current) => current + STREAMS_STEP), []);
    const onFocusCapture = useCallback((event: React.FocusEvent) => {
        const holder = event.target instanceof Element ? event.target.closest('[data-stream-pos]') : null;
        const position = holder !== null ? Number(holder.getAttribute('data-stream-pos')) : -1;
        if (position >= 0 && position >= limit - STREAMS_AHEAD) showMore();
    }, [limit, showMore]);
    // Facts and rankings for every stream (Source Intelligence).
    const analyzed: Analyzed[] = useMemo(() => (
        groups
            .flatMap(({ addon, name, streams }) => streams.map((stream) => ({ ...(items.get(stream) as Item), addonName: name, addon })))
            .map((item, index) => ({ ...item, index }))
    ), [groups, items]);
    const chipsByStream = useMemo(() => new Map(analyzed.map((item) => [item.stream, chipsFor(item)])), [analyzed]);
    const sorted: Analyzed[] = useMemo(() => websitesLast(sortAnalyzed(analyzed, sort)), [analyzed, sort]);
    // TV: where the page starts. The source played last time, else the first
    // that plays in the app (never a website when there is another choice).
    const focusStream = useMemo(() => {
        if (!isTV) return null;
        const order = sort === 'addon' ? websitesLast(analyzed) : sorted;
        const playable = order.filter((item) => !opensWebsite(item.stream));
        return (playable.find((item) => item.stream.lastUsed === true) ?? playable[0] ?? order[0])?.stream ?? null;
    }, [analyzed, sorted, sort]);

    // Remember the other sources in display order: the player falls back to them.
    const onPlay = useCallback((stream: Stream) => {
        const order = sort === 'addon' ? analyzed : sorted;
        saveSourceQueue(queueId ?? video?.id ?? null, stream.deepLinks?.player, order.map((item) => ({ href: item.stream.deepLinks?.player, label: item.stream.name || item.addonName, languages: item.facts.languages ?? [] })));
    }, [analyzed, sorted, sort, video, queueId]);

    let drawn = 0;
    const total = analyzed.length;
    const renderStream = (stream: Stream, addonName: string, addon: Addon, key: React.Key) => drawn >= limit ? null : (
        // TV: the page starts on focusStream (OK plays it).
        <div key={key} className={styles['stream-slot']} data-autofocus={isTV && stream === focusStream ? true : undefined} data-stream-pos={drawn++}>
            <Stream
                key={key}
                stream={stream}
                playerType={playerType}
                streamingServer={streamingServer}
                addonName={addonName}
                videoId={video?.id}
                videoReleased={video?.released}
                canMarkWatched={canMarkWatched}
                chips={chipsByStream.get(stream)}
                audio={items.get(stream)?.audio}
                onPlay={onPlay}
                season={video?.season}
                downloaded={downloaded}
                onDownload={typeof onDownload === 'function' ? (stream, season) => onDownload(stream, addon, season) : undefined}
            />
        </div>
    );
    const more = () => total > limit ?
        <Button className={styles['show-more']} onClick={showMore}>
            {t('SOURCES_SHOW_MORE', { count: total - limit })}
        </Button>
        :
        null;

    if (sort !== 'addon') {
        return (
            <section className={styles['group']} onFocusCapture={onFocusCapture}>
                {sorted.map((item) => renderStream(item.stream, item.addonName, item.addon, item.index))}
                {more()}
            </section>
        );
    }

    return (
        <div className={styles['ready']} onFocusCapture={onFocusCapture}>
            {
                // TV: add-ons that only list websites after the others.
                (isTV ? groups.filter((group) => !group.streams.every(opensWebsite)).concat(groups.filter((group) => group.streams.every(opensWebsite))) : groups).map(({ addon, name, streams }) => drawn >= limit ? null : (
                    <section key={addon.transportUrl} className={styles['group']} aria-label={name}>
                        {
                            showAddonName ?
                                <p className={styles['group-label']}>{name}</p>
                                :
                                null
                        }
                        {streams.map((stream, index) => renderStream(stream, name, addon, index))}
                    </section>
                ))
            }
            {more()}
        </div>
    );
};

const ALL_ADDONS_KEY = 'ALL';

const Streams = ({ streams, video, videoId, libraryItem = null, type, runtime, canMarkWatched, title, downloadItem = null, onBack, onEpisodeSearch, onDownload, downloadActions }: Props) => {
    const { t } = useTranslation();
    const profile = useProfile();
    const isTouch = useMediaQuery('(hover: none) and (pointer: coarse)');
    const goBack = useGoBack();
    const { openVideos } = useEpisodeNavigation();
    const { groups: allGroups, loadingCount } = useStreamsByAddon(streams);
    const [selectedAddon, setSelectedAddon] = useState(ALL_ADDONS_KEY);
    const [sort, setSort] = useState(loadSort);
    const onSort = useCallback((value: string) => {
        setSort(value);
        try {
            globalThis.localStorage?.setItem(SORT_KEY, value);
        } catch {
            // storage unavailable
        }
    }, []);
    const sortOptions = useMemo(() => SORTS.map((value: string) => ({ value, label: t(`SOURCES_SORT_${value.toUpperCase()}`) })), [t]);
    const preferredLanguages = useMemo(() => (
        /^pt/i.test(profile.settings.interfaceLanguage ?? '') || /^(por|pob)$/.test(profile.settings.audioLanguage ?? '') ? ['pt-BR', 'dual'] : []
    ), [profile.settings.interfaceLanguage, profile.settings.audioLanguage]);
    const { groups, total, items } = usePlayableGroups(allGroups, preferredLanguages, runtime, (videoId ?? video?.id ?? '').split(':')[0]);
    const effectiveSelectedAddon = groups.some(({ addon }) => addon.transportUrl === selectedAddon) ? selectedAddon : ALL_ADDONS_KEY;

    const showInstallAddons = !profile || profile.auth === null || (profile.auth?.user?.isNewUser === true && !video?.upcoming);

    const onVideos = useCallback(() => {
        if (video && typeof video.deepLinks.metaDetailsVideos === 'string') {
            openVideos(video);
        } else {
            goBack();
        }
    }, [video, openVideos, goBack]);

    const options = useMemo(() => {
        return [
            { value: ALL_ADDONS_KEY, label: t('ALL_ADDONS'), count: total },
            ...groups.map(({ addon, name, streams }) => ({
                value: addon.transportUrl,
                label: name,
                count: streams.length,
            })),
        ];
    }, [groups, total, t]);

    const visibleGroups = useMemo(() => {
        return effectiveSelectedAddon === ALL_ADDONS_KEY ?
            groups
            :
            groups.filter(({ addon }) => addon.transportUrl === effectiveSelectedAddon);
    }, [groups, effectiveSelectedAddon]);

    const groupsRef = useRef<HTMLDivElement>(null);
    const hasLastUsed = visibleGroups.some(({ streams }) => streams.some((stream) => stream.lastUsed === true));
    useEffect(() => {
        if (hasLastUsed) {
            groupsRef.current?.querySelector('[data-last-used]')?.scrollIntoView({ block: 'center' });
        }
    }, [hasLastUsed]);

    const loadingLabel = t(loadingCount === 1 ? 'ADDONS_LOADING_ONE' : 'ADDONS_LOADING_MANY', { count: loadingCount });
    const heading = video !== null || typeof title === 'string' ?
        [video !== null ? getEpisodeLabel(video) : null, title ?? video?.title].filter((part) => typeof part === 'string' && part.length > 0).join(' · ')
        :
        null;

    const installAddons = showInstallAddons ?
        <Button className={styles['install-button']} title={t('ADDON_CATALOGUE_MORE')} href={'#/addons'}>
            <Icon className={styles['install-icon']} name={'addons'} />
            <div className={styles['install-label']}>{t('ADDON_CATALOGUE_MORE')}</div>
        </Button>
        :
        null;

    const episodePicker = type === 'series' && typeof onEpisodeSearch === 'function' ?
        <EpisodePicker seriesId={video?.id ?? ''} onSubmit={onEpisodeSearch} />
        :
        null;

    const header = (
        <React.Fragment>
            {
                heading !== null ?
                    <div className={styles['title-row']}>
                        <Button className={styles['back-button']} aria-label={t('BACK')} onClick={onBack ?? onVideos}>
                            <Icon className={styles['back-icon']} name={'chevron-back'} />
                        </Button>
                        <div className={styles['title']} title={heading}>{heading}</div>
                        {
                            loadingCount > 0 ?
                                <div className={styles['loading-text']}>{loadingLabel}</div>
                                :
                                null
                        }
                    </div>
                    :
                    null
            }
            {
                total > 0 && type !== 'tv' ?
                    <EndTime className={styles['ends']} remaining={remainingOf(libraryItem, videoId ?? video?.id ?? null, runtimeMs(runtime))} />
                    :
                    null
            }
            {
                groups.length > 1 ?
                    isTouch ?
                        <SegmentedControl
                            className={styles['addons']}
                            options={options}
                            value={effectiveSelectedAddon}
                            ariaLabel={t('STREAMS')}
                            size={'large'}
                            onSelect={setSelectedAddon}
                        />
                        :
                        <MultiselectMenu
                            className={styles['addons']}
                            options={options}
                            value={effectiveSelectedAddon}
                            portal={true}
                            onSelect={setSelectedAddon}
                        />
                    :
                    null
            }
            {
                total > 1 ?
                    <MultiselectMenu
                        className={styles['sort']}
                        options={sortOptions}
                        value={sort}
                        title={() => `${t('SOURCES_SORT')}: ${t(`SOURCES_SORT_${sort.toUpperCase()}`)}`}
                        portal={true}
                        onSelect={onSort}
                    />
                    :
                    null
            }
            <div className={classNames(styles['loading-line'], { [styles['active']]: loadingCount > 0 })} role={'status'} aria-label={loadingCount > 0 ? loadingLabel : undefined} aria-hidden={loadingCount === 0} />
        </React.Fragment>
    );

    return (
        <Panel className={styles['streams']} ariaLabel={t('STREAMS')} header={header} resetKey={effectiveSelectedAddon}>
            {
                downloadItem !== null && downloadActions ?
                    <section className={classNames(styles['group'], styles['downloads'])} aria-label={t('DOWNLOADS')}>
                        <p className={styles['group-label']}>{t('DOWNLOADS')}</p>
                        <DownloadStream item={downloadItem} actions={downloadActions} />
                    </section>
                    :
                    null
            }
            {
                streams.length === 0 && !downloadItem ?
                    <div className={styles['message']}>
                        {episodePicker}
                        <Message label={profile.features.catalogWeights ? t('CONTENT_SETTINGS_NO_STREAMS_HINT') : t('ERR_NO_ADDONS_FOR_STREAMS')} />
                    </div>
                    :
                    total === 0 && loadingCount === 0 && !downloadItem ?
                        <div className={styles['message']}>
                            {episodePicker}
                            {
                                video?.upcoming ?
                                    <div className={styles['upcoming']}>{t('UPCOMING')}...</div>
                                    :
                                    null
                            }
                            <Message label={t('NO_STREAM')}>
                                {installAddons}
                            </Message>
                        </div>
                        :
                        total === 0 ?
                            !downloadItem && <Placeholder variant={'streams'} />
                            :
                            <div ref={groupsRef} className={styles['groups']}>
                                <ReadyStreams
                                    sort={sort}
                                    items={items}
                                    queueId={videoId ?? null}
                                    groups={visibleGroups}
                                    showAddonName={effectiveSelectedAddon === ALL_ADDONS_KEY}
                                    playerType={profile.settings.playerType}
                                    video={video}
                                    canMarkWatched={canMarkWatched}
                                    downloaded={downloadItem !== null}
                                    onDownload={onDownload}
                                />
                                {installAddons}
                            </div>
            }
        </Panel>
    );
};

export default Streams;
