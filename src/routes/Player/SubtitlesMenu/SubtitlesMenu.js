// Copyright (C) 2017-2023 Smart code 203358507

const React = require('react');
const PropTypes = require('prop-types');
const ExternalSubtitles = require('./ExternalSubtitles');
const classnames = require('classnames');
const { languages } = require('stremio/common');
const { SUBTITLES_SIZES, DEFAULT_SUBTITLES_LANGUAGE, LOCAL_SUBTITLES_LANGUAGE } = require('stremio/common/CONSTANTS');
const { Button, HorizontalScroll } = require('stremio/components');
const { default: Chip } = require('stremio/components/Chips/Chip');
const { default: Icon } = require('@stremio/stremio-icons/react');
const styles = require('./styles');
const { t } = require('i18next');
const { default: AutoSync } = require('./AutoSync');
const { default: Stepper } = require('./Stepper');
const { default: SyncButton } = require('./SyncButton');
const { default: SubtitleVariant } = require('./SubtitleVariant');
const { snapSubtitleDelay, SUBTITLES_DELAY_STEP_MS } = require('../subtitleDelay');
const { menuTracks, providerGroups, preferredLanguage, languageKey, languageName, UNKNOWN } = require('../subtitleMenu');

const OFF_LANGUAGE = 'off';

// Portuguese from Brazil and from Portugal are separate rows. Languages
// are named in their own language, like the rest of Stremio.
const languageLabel = (key, portuguese) => key === 'local' ? t('LOCAL') :
    key === 'pob' || key === 'por' ? languageName(key, true) :
        key === UNKNOWN ? languageName(key, portuguese) :
            languages.label(key) !== key ? languages.label(key) : languageName(key, portuguese);

// Tracks loaded from a file keep their own row.
const keyOf = (track) => track.lang === LOCAL_SUBTITLES_LANGUAGE ? 'local' : track.key;

const SubtitlesMenu = React.memo(React.forwardRef((props, ref) => {
    const portuguese = /^(pt|por)/i.test(String(props.interfaceLanguage || ''));
    const subtitlesTracks = React.useMemo(() => Array.isArray(props.subtitlesTracks) ? props.subtitlesTracks : [], [props.subtitlesTracks]);
    const extraSubtitlesTracks = React.useMemo(() => Array.isArray(props.extraSubtitlesTracks) ? props.extraSubtitlesTracks : [], [props.extraSubtitlesTracks]);
    // Every track with its menu language ("pob", "por", "eng"...) and provider.
    const tracks = React.useMemo(() => {
        const originals = new Map();
        subtitlesTracks.forEach((track) => originals.set(`e:${track.id}`, { ...track, embedded: true }));
        extraSubtitlesTracks.forEach((track) => originals.set(`x:${track.id}`, track));
        return menuTracks({
            subtitlesTracks,
            selectedSubtitlesTrackId: props.selectedSubtitlesTrackId,
            extraSubtitlesTracks: extraSubtitlesTracks.map((track) => ({ ...track, origin: track.origin ? t(track.origin) : '' })),
            selectedExtraSubtitlesTrackId: props.selectedExtraSubtitlesTrackId,
        }, t('SUBTITLES_IN_FILE')).map((item) => ({ ...item, track: originals.get(item.id) }));
    }, [subtitlesTracks, extraSubtitlesTracks, props.selectedSubtitlesTrackId, props.selectedExtraSubtitlesTrackId]);

    const selectedSubtitlesLanguage = React.useMemo(() => {
        const selected = tracks.find((item) => item.selected);
        return selected ? keyOf({ ...selected.track, key: selected.key }) : null;
    }, [tracks]);
    const wantedLanguage = preferredLanguage(props.subtitlesLanguage);

    const subtitlesLanguages = React.useMemo(() => {
        const allowed = [LOCAL_SUBTITLES_LANGUAGE, 'local', wantedLanguage, preferredLanguage(props.secondarySubtitlesLanguage), selectedSubtitlesLanguage];
        const interfaceLanguage = preferredLanguage(props.interfaceLanguage) ?? languageKey(DEFAULT_SUBTITLES_LANGUAGE);
        const counts = new Map();
        tracks.forEach((item) => {
            const key = keyOf({ ...item.track, key: item.key });
            counts.set(key, (counts.get(key) || 0) + 1);
        });
        const rank = (key) => key === 'local' ? 0 : key === selectedSubtitlesLanguage ? 1 : key === wantedLanguage ? 2 :
            key === interfaceLanguage ? 3 : key === 'eng' ? 4 : key === UNKNOWN ? 6 : 5;
        return Array.from(counts, ([key, count]) => ({ key, count, label: languageLabel(key, portuguese) }))
            .filter(({ key }) => !props.subtitlesHideOtherLangs || allowed.includes(key))
            .sort((a, b) => rank(a.key) - rank(b.key) || a.label.localeCompare(b.label));
    }, [tracks, wantedLanguage, props.secondarySubtitlesLanguage, props.subtitlesHideOtherLangs, selectedSubtitlesLanguage, props.interfaceLanguage, portuguese]);

    // The menu opens on the language playing, else on the account's one
    // when there are subtitles in it; the person may browse the others.
    const [viewedLanguage, setViewedLanguage] = React.useState(undefined);
    const openingLanguage = selectedSubtitlesLanguage ??
        (subtitlesLanguages.some(({ key }) => key === wantedLanguage) ? wantedLanguage : null);
    const shownLanguage = viewedLanguage !== undefined ? viewedLanguage : openingLanguage;

    const subtitlesTracksForLanguage = React.useMemo(() => {
        if (shownLanguage === null) return [];
        const items = tracks.filter((item) => keyOf({ ...item.track, key: item.key }) === shownLanguage);
        return providerGroups(items.map((item) => ({ ...item, key: shownLanguage })), shownLanguage, portuguese, languageLabel(shownLanguage, portuguese));
    }, [tracks, shownLanguage, portuguese]);
    const onMouseDown = React.useCallback((event) => {
        event.nativeEvent.subtitlesMenuClosePrevented = true;
    }, []);
    const subtitlesLanguageOnSelect = React.useCallback((selectedLang) => {
        if (selectedLang === OFF_LANGUAGE || selectedLang === undefined) {
            props.onLanguageRequested?.('off');
            setViewedLanguage(null);
            if (typeof props.onSubtitlesTrackSelected === 'function') {
                props.onSubtitlesTrackSelected(null);
            }
            if (typeof props.onExtraSubtitlesTrackSelected === 'function') {
                props.onExtraSubtitlesTrackSelected(null);
            }
            return;
        }
        props.onLanguageRequested?.(selectedLang);
        setViewedLanguage(selectedLang);
    }, [props.onSubtitlesTrackSelected, props.onExtraSubtitlesTrackSelected, props.onLanguageRequested]);
    const subtitlesLanguageOnClick = React.useCallback((event) => {
        subtitlesLanguageOnSelect(event.currentTarget.dataset.lang);
    }, [subtitlesLanguageOnSelect]);
    const subtitlesTrackOnSelect = React.useCallback((track) => {
        if (track.embedded) {
            if (typeof props.onSubtitlesTrackSelected === 'function') {
                props.onSubtitlesTrackSelected(track);
            }
        } else {
            if (typeof props.onExtraSubtitlesTrackSelected === 'function') {
                props.onExtraSubtitlesTrackSelected(track);
            }
        }
    }, [props.onSubtitlesTrackSelected, props.onExtraSubtitlesTrackSelected, props.onLanguageRequested]);
    const compact = props.layout === 'sheet' || props.layout === 'panel';
    const autoSyncState = props.supporterAutoSync ? props.supporterAutoSync.state : null;
    const previousAutoSyncState = React.useRef(autoSyncState);
    const [autoSyncSucceeded, setAutoSyncSucceeded] = React.useState(false);
    React.useEffect(() => {
        setAutoSyncSucceeded(previousAutoSyncState.current === 'syncing' && autoSyncState === 'synced');
        previousAutoSyncState.current = autoSyncState;
    }, [autoSyncState]);
    const onSubtitlesDelayChanged = React.useCallback((value) => {
        if (typeof props.selectedExtraSubtitlesTrackId === 'string') {
            if (props.extraSubtitlesDelay !== null && !isNaN(props.extraSubtitlesDelay)) {
                if (typeof props.onExtraSubtitlesDelayChanged === 'function') {
                    const delay = Math.round(value * 1000);
                    props.onExtraSubtitlesDelayChanged(snapSubtitleDelay(delay, delay - props.extraSubtitlesDelay));
                }
            }
        }
    }, [props.selectedExtraSubtitlesTrackId, props.extraSubtitlesDelay, props.onExtraSubtitlesDelayChanged]);
    const onSubtitlesSizeChanged = React.useCallback((value) => {
        if (typeof props.selectedSubtitlesTrackId === 'string') {
            if (props.subtitlesSize !== null && !isNaN(props.subtitlesSize)) {
                if (typeof props.onSubtitlesSizeChanged === 'function') {
                    props.onSubtitlesSizeChanged(value);
                }
            }
        } else if (typeof props.selectedExtraSubtitlesTrackId === 'string') {
            if (props.extraSubtitlesSize !== null && !isNaN(props.extraSubtitlesSize)) {
                if (typeof props.onExtraSubtitlesSizeChanged === 'function') {
                    props.onExtraSubtitlesSizeChanged(value);
                }
            }
        }
    }, [props.selectedSubtitlesTrackId, props.selectedExtraSubtitlesTrackId, props.subtitlesSize, props.extraSubtitlesSize, props.onSubtitlesSizeChanged, props.onExtraSubtitlesSizeChanged]);
    const onSubtitlesOffsetChanged = React.useCallback((value) => {
        if (typeof props.selectedSubtitlesTrackId === 'string') {
            if (props.subtitlesOffset !== null && !isNaN(props.subtitlesOffset)) {
                if (typeof props.onSubtitlesOffsetChanged === 'function') {
                    props.onSubtitlesOffsetChanged(value);
                }
            }
        } else if (typeof props.selectedExtraSubtitlesTrackId === 'string') {
            if (props.extraSubtitlesOffset !== null && !isNaN(props.extraSubtitlesOffset)) {
                if (typeof props.onExtraSubtitlesOffsetChanged === 'function') {
                    props.onExtraSubtitlesOffsetChanged(value);
                }
            }
        }
    }, [props.selectedSubtitlesTrackId, props.selectedExtraSubtitlesTrackId, props.subtitlesOffset, props.extraSubtitlesOffset, props.onSubtitlesOffsetChanged, props.onExtraSubtitlesOffsetChanged]);
    const variants = subtitlesTracksForLanguage.map((group) => (
        <React.Fragment key={group.provider}>
            <div className={styles['provider-header']}>{group.provider || t('SUBTITLES_OTHER_PROVIDER')}</div>
            {group.tracks.map((item) => (
                <SubtitleVariant
                    key={item.id}
                    track={item.track}
                    label={item.short}
                    selected={item.selected}
                    delay={props.extraSubtitlesDelay}
                    success={autoSyncSucceeded}
                    compact={compact}
                    onSelect={subtitlesTrackOnSelect}
                />
            ))}
        </React.Fragment>
    ));
    const noVariantsLabel = shownLanguage === null && subtitlesLanguages.length > 0 ?
        t('SUBTITLES_PICK_LANGUAGE')
        :
        t('PLAYER_SUBTITLES_DISABLED');
    const autoSync = props.supporterAutoSync ?
        <AutoSync {...props.supporterAutoSync} className={styles['auto-sync']} success={autoSyncSucceeded} />
        :
        null;
    const liveSyncButton = props.liveSync ?
        <SyncButton
            className={styles['live-sync-button']}
            icon={'hourglass'}
            label={t('SUBTITLES_LIVE_SYNC_SHORT')}
            title={t('SUBTITLES_LIVE_SYNC_SHORT')}
            preparing={props.liveSync === 'preparing'}
            disabled={props.liveSync === 'disabled'}
            onClick={props.onOpenLiveSync}
        />
        :
        null;
    const delayStepper = props.liveSync === 'ready' ?
        null
        :
        <Stepper
            accelerate
            className={styles['stepper']}
            label={'DELAY'}
            value={props.extraSubtitlesDelay / 1000}
            unit={'s'}
            step={SUBTITLES_DELAY_STEP_MS / 1000}
            disabled={props.extraSubtitlesDelay === null}
            onChange={onSubtitlesDelayChanged}
        />;
    const sizeStepper = (
        <Stepper
            className={styles['stepper']}
            label={'SIZE'}
            value={props.selectedSubtitlesTrackId ? props.subtitlesSize : props.selectedExtraSubtitlesTrackId ? props.extraSubtitlesSize : null}
            unit={'%'}
            step={25}
            min={SUBTITLES_SIZES[0]}
            max={SUBTITLES_SIZES[SUBTITLES_SIZES.length - 1]}
            disabled={props.assSubtitlesStylingActive || (props.selectedSubtitlesTrackId && props.subtitlesSize === null) || (props.selectedExtraSubtitlesTrackId && props.extraSubtitlesSize === null)}
            onChange={onSubtitlesSizeChanged}
        />
    );
    const offsetStepper = (
        <Stepper
            className={styles['stepper']}
            label={'PLAYER_SUBTITLES_VERTICAL_POSITION'}
            value={props.selectedSubtitlesTrackId ? props.subtitlesOffset : props.selectedExtraSubtitlesTrackId ? props.extraSubtitlesOffset : null}
            unit={'%'}
            step={1}
            min={0}
            max={100}
            disabled={props.assSubtitlesStylingActive || (props.selectedSubtitlesTrackId && props.subtitlesOffset === null) || (props.selectedExtraSubtitlesTrackId && props.extraSubtitlesOffset === null)}
            onChange={onSubtitlesOffsetChanged}
        />
    );
    const forkTools = (
        <React.Fragment>
            {
                props.aiSubtitles && props.aiSubtitles.available ?
                    <div className={styles['auto-sync-container']}>
                        {
                            props.aiSubtitles.status === 'queued' || props.aiSubtitles.status === 'running' ?
                                <div className={styles['auto-sync-result']}>
                                    {
                                        props.aiSubtitles.status === 'queued' || props.aiSubtitles.stage === 'queued' ?
                                            t('SUBTITLES_AI_QUEUED')
                                            :
                                            t(`SUBTITLES_AI_STAGE_${props.aiSubtitles.stage}`, { progress: props.aiSubtitles.progress })
                                    }
                                </div>
                                :
                                props.aiSubtitles.canGenerate ?
                                    <Button className={styles['button-container']} title={t('SUBTITLES_AI_HINT')} onClick={props.aiSubtitles.generate}>
                                        {t('SUBTITLES_AI_BUTTON')}
                                    </Button>
                                    :
                                    props.aiSubtitles.status === 'done' ?
                                        <div className={styles['auto-sync-result']}>{t('SUBTITLES_AI_DONE')}</div>
                                        :
                                        null
                        }
                        {
                            props.aiSubtitles.error ?
                                <div className={classnames(styles['auto-sync-result'], styles['error'])}>
                                    {
                                        props.aiSubtitles.error.startsWith('SUBTITLES_') ?
                                            t(props.aiSubtitles.error)
                                            :
                                            t('SUBTITLES_AI_ERROR_FAILED', { error: props.aiSubtitles.error })
                                    }
                                </div>
                                :
                                null
                        }
                    </div>
                    :
                    null
            }
            {
                props.onLoadFile && props.onLoadUrl ?
                    <ExternalSubtitles onLoadFile={props.onLoadFile} onLoadUrl={props.onLoadUrl} />
                    :
                    null
            }
        </React.Fragment>
    );
    if (compact) {
        return (
            <div ref={ref} className={classnames(props.className, styles['subtitles-menu-compact'], styles[props.layout])} onMouseDown={onMouseDown}>
                <div className={styles['languages-row']}>
                    <HorizontalScroll className={styles['languages-chips']}>
                        <Chip
                            type={'chip'}
                            label={t('OFF')}
                            value={OFF_LANGUAGE}
                            active={selectedSubtitlesLanguage === null && shownLanguage === null}
                            scrollable={false}
                            onSelect={subtitlesLanguageOnSelect}
                        />
                        {subtitlesLanguages.map(({ key, label }) => (
                            <Chip
                                key={key}
                                type={'chip'}
                                label={label}
                                value={key}
                                active={shownLanguage === key}
                                scrollable={false}
                                onSelect={subtitlesLanguageOnSelect}
                            />
                        ))}
                    </HorizontalScroll>
                    {
                        props.layout === 'panel' ?
                            <Button className={styles['close-button']} title={t('BUTTON_CLOSE')} onClick={props.onClose}>
                                <Icon className={styles['close-icon']} name={'close'} />
                            </Button>
                            :
                            null
                    }
                </div>
                <div className={styles['sync-row']}>
                    {autoSync}
                    {liveSyncButton}
                    {delayStepper}
                </div>
                {
                    variants.length > 0 ?
                        <div className={styles['variants-list']}>
                            {variants}
                        </div>
                        :
                        <div className={styles['no-variants-label']}>
                            {noVariantsLabel}
                        </div>
                }
                {forkTools}
                <div className={styles['steppers']}>
                    {sizeStepper}
                    {offsetStepper}
                </div>
            </div>
        );
    }
    return (
        <div ref={ref} className={classnames(props.className, styles['subtitles-menu-container'])} onMouseDown={onMouseDown}>
            <div className={styles['languages-container']}>
                <div className={styles['languages-header']}>{t('PLAYER_SUBTITLES_LANGUAGES')}</div>
                <div className={styles['languages-list']}>
                    <Button title={t('OFF')} className={classnames(styles['language-option'], { 'selected': selectedSubtitlesLanguage === null && shownLanguage === null })} data-lang={OFF_LANGUAGE} onClick={subtitlesLanguageOnClick}>
                        <div className={styles['language-label']}>{t('OFF')}</div>
                        {
                            selectedSubtitlesLanguage === null ?
                                <div className={styles['icon']} />
                                :
                                null
                        }
                    </Button>
                    {subtitlesLanguages.map(({ key, label, count }) => (
                        <Button key={key} title={label} className={classnames(styles['language-option'], { 'selected': shownLanguage === key })} data-lang={key} onClick={subtitlesLanguageOnClick}>
                            <div className={styles['language-label']}>
                                {label}
                                <span className={styles['language-count']}>{count === 1 ? t('SUBTITLES_COUNT_ONE') : t('SUBTITLES_COUNT', { count })}</span>
                            </div>
                            {selectedSubtitlesLanguage === key ? <div className={styles['icon']} /> : null}
                        </Button>
                    ))}
                </div>
            </div>
            <div className={styles['variants-container']}>
                <div className={styles['variants-header']}>{t('PLAYER_SUBTITLES_VARIANTS')}</div>
                {
                    variants.length > 0 ?
                        <div className={styles['variants-list']}>
                            {variants}
                        </div>
                        :
                        <div className={styles['no-variants-container']}>
                            <div className={styles['no-variants-label']}>
                                {noVariantsLabel}
                            </div>
                        </div>
                }
            </div>
            <div className={styles['subtitles-settings-container']}>
                <div className={styles['settings-header']}>{t('PLAYER_SUBTITLES_SETTINGS')}</div>
                <div className={styles['settings-list']}>
                    {
                        props.supporterAutoSync || props.liveSync ?
                            <div className={styles['sync-actions']}>
                                {autoSync}
                                {liveSyncButton}
                            </div>
                            :
                            null
                    }
                    {forkTools}
                    {delayStepper}
                    {sizeStepper}
                    {offsetStepper}
                </div>
            </div>
        </div>
    );
}));

SubtitlesMenu.displayName = 'SubtitlesMenu';

SubtitlesMenu.propTypes = {
    className: PropTypes.string,
    onLoadFile: PropTypes.func,
    onLoadUrl: PropTypes.func,
    layout: PropTypes.oneOf(['sheet', 'panel']),
    subtitlesLanguage: PropTypes.string,
    secondarySubtitlesLanguage: PropTypes.string,
    subtitlesHideOtherLangs: PropTypes.bool,
    interfaceLanguage: PropTypes.string,
    subtitlesTracks: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.string.isRequired,
        lang: PropTypes.string.isRequired,
        origin: PropTypes.string.isRequired,
        ass: PropTypes.bool
    })),
    selectedSubtitlesTrackId: PropTypes.string,
    subtitlesOffset: PropTypes.number,
    subtitlesSize: PropTypes.number,
    extraSubtitlesTracks: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.string.isRequired,
        lang: PropTypes.string.isRequired,
        origin: PropTypes.string.isRequired,
        label: PropTypes.string,
        url: PropTypes.string,
        embedded: PropTypes.bool,
        local: PropTypes.bool,
        exclusive: PropTypes.bool,
        subGroup: PropTypes.number,
        subGroupOffset: PropTypes.number,
        provider: PropTypes.string,
        release: PropTypes.string,
        ass: PropTypes.bool
    })),
    selectedExtraSubtitlesTrackId: PropTypes.string,
    extraSubtitlesOffset: PropTypes.number,
    extraSubtitlesDelay: PropTypes.number,
    extraSubtitlesSize: PropTypes.number,
    assSubtitlesStylingActive: PropTypes.bool,
    liveSync: PropTypes.oneOf(['ready', 'preparing', 'disabled']),
    onSubtitlesTrackSelected: PropTypes.func,
    onLanguageRequested: PropTypes.func,
    onExtraSubtitlesTrackSelected: PropTypes.func,
    onSubtitlesOffsetChanged: PropTypes.func,
    onSubtitlesSizeChanged: PropTypes.func,
    onExtraSubtitlesOffsetChanged: PropTypes.func,
    onExtraSubtitlesDelayChanged: PropTypes.func,
    onExtraSubtitlesSizeChanged: PropTypes.func,
    onOpenLiveSync: PropTypes.func,
    aiSubtitles: PropTypes.shape({
        available: PropTypes.bool,
        status: PropTypes.string,
        stage: PropTypes.string,
        progress: PropTypes.number,
        error: PropTypes.string,
        canGenerate: PropTypes.bool,
        generate: PropTypes.func,
    }),
    onClose: PropTypes.func,
    supporterAutoSync: PropTypes.shape({
        state: PropTypes.oneOf(['preparing', 'idle', 'syncing', 'synced', 'in-sync', 'no-match', 'error']).isRequired,
        onClick: PropTypes.func.isRequired,
    }),
};

module.exports = SubtitlesMenu;
