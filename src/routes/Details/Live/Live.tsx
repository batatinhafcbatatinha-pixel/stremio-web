// Copyright (C) 2017-2026 Smart code 203358507

import React, { useCallback, useEffect, useRef, useState } from 'react';
import classNames from 'classnames';
import { useTranslation } from 'react-i18next';
import { useRouteActive } from 'stremio/common/useRouteFocused';
import { EPGProgram, useLiveRefresh } from 'stremio/common/EPG';
import useHeroCollapse from '../useHeroCollapse';
import Background from '../Background';
import HeroArt from '../HeroArt';
import Logo from 'stremio/components/Logo';
import Panel from '../Panel';
import Streams from '../Streams';
import OfflineNotice from '../Streams/OfflineNotice';
import Programme from 'stremio/components/Programme';
import Playback from './Playback';
import StreamPicker from './StreamPicker';
import GuideHeader from './Guide/GuideHeader';
import GuideBody from './Guide/GuideBody';
import useGuide from './Guide/useGuide';
import useProgrammes from 'stremio/common/EPG/useProgrammes';
import getProgrammeKey from 'stremio/common/EPG/getProgrammeKey';
import { isTV } from 'stremio/common/Platform/device';
import styles from './Live.less';

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

// The sources list may still be loading: tries for a few seconds.
const focusWhenShown = (find: () => HTMLElement | null, isDone: () => boolean) => {
    let tries = 0;
    const timer = window.setInterval(() => {
        const target = find();
        if (target !== null) target.focus();
        if (target !== null || isDone() || ++tries > 30) window.clearInterval(timer);
    }, 100);
    return () => window.clearInterval(timer);
};

type Props = {
    className?: string,
    contentRef: React.RefObject<HTMLDivElement>,
    meta: MetaItemMetaDetails,
    streams: MetaDetails['streams'],
    isMobile: boolean,
    onToggleLibrary: () => void,
    children: React.ReactNode,
};

const Live = ({ className, contentRef, meta, streams, isMobile, onToggleLibrary, children }: Props) => {
    const { t } = useTranslation();
    const active = useRouteActive();
    const now = useLiveRefresh('MetaDetails', 'meta_details', active);
    const rootRef = useRef<HTMLDivElement>(null);
    const [selectedKey, setSelectedKey] = useState<string | null>(null);
    const [streamsOpen, setStreamsOpen] = useState(false);
    const [liveVisible, setLiveVisible] = useState(true);
    const { channel, programmes, current, selected } = useProgrammes(meta, now, selectedKey);
    const selectedProgrammeKey = selected !== null ? getProgrammeKey(selected) : null;
    const live = selected !== null && selected === current;
    const artwork = selected?.background ?? selected?.thumbnail ?? meta.background;

    useHeroCollapse(rootRef, contentRef, isMobile);

    const onSelect = useCallback((programme: EPGProgram | null) => {
        setSelectedKey(programme !== null ? getProgrammeKey(programme) : null);
    }, []);

    const onStreamsToggle = useCallback(() => setStreamsOpen((open) => !open), []);

    // TV: opening the sources puts the focus on them (it stayed on the button
    // with the list beside it); closing them returns it to where it was.
    const openerRef = useRef<HTMLElement | null>(null);
    useEffect(() => {
        if (!isTV || isMobile) return undefined;
        const content = contentRef.current;
        if (streamsOpen) {
            openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
            return focusWhenShown(() => {
                const slot = content?.querySelector<HTMLElement>('[data-stream-pos][data-autofocus]') ?? content?.querySelector<HTMLElement>('[data-stream-pos]') ?? null;
                return slot?.matches(FOCUSABLE) ? slot : slot?.querySelector<HTMLElement>(FOCUSABLE) ?? null;
            }, () => !streamsOpen);
        }
        const opener = openerRef.current;
        openerRef.current = null;
        if (opener !== null && opener.isConnected && (document.activeElement === document.body || !document.activeElement?.isConnected)) {
            opener.focus();
        }
        return undefined;
    }, [streamsOpen, isMobile, contentRef]);
    const onStreamsClose = useCallback(() => setStreamsOpen(false), []);

    const guide = useGuide({ programmes, selected, isMobile, onSelect });

    const panel = (
        <Panel
            ariaLabel={t('LIVE_TV_SCHEDULE')}
            resetKey={guide.view}
            header={
                <GuideHeader
                    view={guide.view}
                    hasProgrammes={programmes.length > 0}
                    canPrevious={guide.canPrevious}
                    canNext={guide.canNext}
                    canZoomIn={guide.canZoomIn}
                    canZoomOut={guide.canZoomOut}
                    isMobile={isMobile}
                    showNow={!liveVisible}
                    onViewSelect={guide.onViewSelect}
                    onPrevious={guide.onPrevious}
                    onNow={guide.onNow}
                    onNext={guide.onNext}
                    onZoomIn={guide.onZoomIn}
                    onZoomOut={guide.onZoomOut}
                    onFit={guide.onFit}
                />
            }
        >
            <GuideBody
                view={guide.view}
                programmes={programmes}
                now={now}
                selectedKey={selectedProgrammeKey}
                nowToken={guide.nowToken}
                fitToken={guide.fitToken}
                scale={guide.scale}
                isMobile={isMobile}
                onSelect={onSelect}
                onScale={guide.onScale}
                onLiveVisible={setLiveVisible}
            />
        </Panel>
    );

    const playback = (
        <Playback
            className={styles['playback']}
            streams={streams}
            streamsOpen={streamsOpen}
            inLibrary={meta.inLibrary}
            current={current}
            live={live}
            now={now}
            onStreamsToggle={onStreamsToggle}
            onToggleLibrary={onToggleLibrary}
        />
    );

    return (
        <div ref={rootRef} className={classNames(className, styles['live'])}>
            {
                !isMobile ?
                    <Background src={artwork} />
                    :
                    null
            }
            {children}
            <div ref={contentRef} className={styles['content']}>
                {
                    isMobile ?
                        <React.Fragment>
                            <HeroArt art={artwork} logo={channel.logo} name={channel.name} />
                            <section className={styles['summary']}>
                                <Programme programme={selected} now={now} centered={isMobile} />
                                {playback}
                                {!streamsOpen ? <OfflineNotice /> : null}
                            </section>
                            <h2 className={styles['guide-title']}>{t('LIVE_TV_SCHEDULE')}</h2>
                            {panel}
                            <StreamPicker
                                open={streamsOpen}
                                streams={streams}
                                live={live}
                                programmeTitle={selected?.title ?? null}
                                channelName={channel.name}
                                onClose={onStreamsClose}
                            />
                        </React.Fragment>
                        :
                        <React.Fragment>
                            <div className={styles['main']}>
                                <div className={styles['body']}>
                                    <Logo logo={channel.logo} name={channel.name} />
                                    <div className={styles['spacer']} />
                                    <Programme programme={selected} now={now} centered={isMobile} />
                                    {playback}
                                    {!streamsOpen ? <OfflineNotice /> : null}
                                </div>
                            </div>
                            {
                                streamsOpen ?
                                    <Streams
                                        streams={streams}
                                        video={null}
                                        type={meta.type}
                                        canMarkWatched={false}
                                        title={[selected?.title, channel.name].filter((part) => typeof part === 'string' && part.length > 0).join(' · ')}
                                        onBack={onStreamsClose}
                                    />
                                    :
                                    panel
                            }
                        </React.Fragment>
                }
            </div>
        </div>
    );
};

export default Live;
