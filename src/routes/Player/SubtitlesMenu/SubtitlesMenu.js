// Copyright (C) 2017-2023 Smart code 203358507

const React = require('react');
const PropTypes = require('prop-types');
const ExternalSubtitles = require('./ExternalSubtitles');
const classnames = require('classnames');
const { languages, useProfile } = require('stremio/common');
const { SUBTITLES_SIZES, DEFAULT_SUBTITLES_LANGUAGE, LOCAL_SUBTITLES_LANGUAGE } = require('stremio/common/CONSTANTS');
const { Button } = require('stremio/components');
const styles = require('./styles');
const { t } = require('i18next');
const { default: Stepper } = require('./Stepper');
const { default: SubtitleVariant } = require('./SubtitleVariant');
const { snapSubtitleDelay, SUBTITLES_DELAY_STEP_MS } = require('../subtitleDelay');
const { HUMAN_ORIGIN } = require('../subtitleLanguage');

// Subtitles made by people (our service) right after the file's own ones.
const ORIGIN_PRIORITIES = [
    'LOCAL',
    'EMBEDDED',
    HUMAN_ORIGIN,
    'EXCLUSIVE',
];

const normalizeTracksLang = (tracks) => tracks.map((track) => ({
    ...track,
    lang: languages.toCode(track.lang),
}));

const sortByValues = (items, values, getValue = (item) => item) => items.sort((a, b) => {
    const left = values.indexOf(getValue(a));
    const right = values.indexOf(getValue(b));
    if (left === -1 && right === -1) return 0;
    if (left === -1) return 1;
    if (right === -1) return -1;
    return left - right;
});

const SubtitlesMenu = React.memo(React.forwardRef((props, ref) => {
    const profile = useProfile();

    const subtitlesTracks = React.useMemo(() => {
        return normalizeTracksLang(Array.isArray(props.subtitlesTracks) ? props.subtitlesTracks : []);
    }, [props.subtitlesTracks]);

    const extraSubtitlesTracks = React.useMemo(() => {
        return normalizeTracksLang(Array.isArray(props.extraSubtitlesTracks) ? props.extraSubtitlesTracks : []);
    }, [props.extraSubtitlesTracks]);

    const allSubtitles = React.useMemo(() => {
        return subtitlesTracks.concat(extraSubtitlesTracks);
    }, [subtitlesTracks, extraSubtitlesTracks]);

    const subtitlesLanguages = React.useMemo(() => {
        const userLanguage = languages.toCode(props.subtitlesLanguage) ?? DEFAULT_SUBTITLES_LANGUAGE;
        const interfaceLanguage = languages.toCode(props.interfaceLanguage) ?? DEFAULT_SUBTITLES_LANGUAGE;
        const priorities = [LOCAL_SUBTITLES_LANGUAGE, userLanguage, interfaceLanguage];
        const langs = [...new Set(allSubtitles.map(({ lang }) => lang))].sort((a, b) => a.localeCompare(b));
        return sortByValues(langs, priorities);
    }, [allSubtitles, props.subtitlesLanguage, props.interfaceLanguage]);

    const selectedSubtitlesLanguage = React.useMemo(() => {
        return typeof props.selectedSubtitlesTrackId === 'string' ?
            subtitlesTracks
                .reduce((selectedSubtitlesLanguage, { id, lang }) => {
                    if (id === props.selectedSubtitlesTrackId) {
                        return lang;
                    }

                    return selectedSubtitlesLanguage;
                }, null)
            :
            typeof props.selectedExtraSubtitlesTrackId === 'string' ?
                extraSubtitlesTracks
                    .reduce((selectedSubtitlesLanguage, { id, lang }) => {
                        if (id === props.selectedExtraSubtitlesTrackId) {
                            return lang;
                        }

                        return selectedSubtitlesLanguage;
                    }, null)
                :
                null;
    }, [subtitlesTracks, extraSubtitlesTracks, props.selectedSubtitlesTrackId, props.selectedExtraSubtitlesTrackId]);
    const subtitlesTracksForLanguage = React.useMemo(() => {
        const tracks = allSubtitles.filter(({ lang }) => lang === selectedSubtitlesLanguage);
        return sortByValues(tracks, ORIGIN_PRIORITIES, ({ origin }) => origin);
    }, [allSubtitles, selectedSubtitlesLanguage]);
    const onMouseDown = React.useCallback((event) => {
        event.nativeEvent.subtitlesMenuClosePrevented = true;
    }, []);
    const subtitlesLanguageOnClick = React.useCallback((event) => {
        const tracks = allSubtitles.filter(({ lang }) => lang === event.currentTarget.dataset.lang);
        const track = sortByValues(tracks, ORIGIN_PRIORITIES, ({ origin }) => origin).shift();

        if (!track) {
            if (typeof props.onSubtitlesTrackSelected === 'function') {
                props.onSubtitlesTrackSelected(null);
            }
            if (typeof props.onExtraSubtitlesTrackSelected === 'function') {
                props.onExtraSubtitlesTrackSelected(null);
            }
        } else if (track.embedded) {
            if (typeof props.onSubtitlesTrackSelected === 'function') {
                props.onSubtitlesTrackSelected(track);
            }
        } else {
            if (typeof props.onExtraSubtitlesTrackSelected === 'function') {
                props.onExtraSubtitlesTrackSelected(track);
            }
        }
    }, [allSubtitles, props.onSubtitlesTrackSelected, props.onExtraSubtitlesTrackSelected]);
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
    }, [props.onSubtitlesTrackSelected, props.onExtraSubtitlesTrackSelected]);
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
    return (
        <div ref={ref} className={classnames(props.className, styles['subtitles-menu-container'])} onMouseDown={onMouseDown}>
            <div className={styles['languages-container']}>
                <div className={styles['languages-header']}>{t('PLAYER_SUBTITLES_LANGUAGES')}</div>
                <div className={styles['languages-list']}>
                    <Button title={t('OFF')} className={classnames(styles['language-option'], { 'selected': selectedSubtitlesLanguage === null })} onClick={subtitlesLanguageOnClick}>
                        <div className={styles['language-label']}>{t('OFF')}</div>
                        {
                            selectedSubtitlesLanguage === null ?
                                <div className={styles['icon']} />
                                :
                                null
                        }
                    </Button>
                    {subtitlesLanguages.map((lang, index) => (
                        <Button key={index} title={languages.label(lang)} className={classnames(styles['language-option'], { 'selected': selectedSubtitlesLanguage === lang })} data-lang={lang} onClick={subtitlesLanguageOnClick}>
                            <div className={styles['language-label']}>
                                {
                                    lang === 'local' ? t('LOCAL') : languages.label(lang)
                                }
                            </div>
                            {
                                selectedSubtitlesLanguage === lang ?
                                    <div className={styles['icon']} />
                                    :
                                    null
                            }
                        </Button>
                    ))}
                </div>
            </div>
            <div className={styles['variants-container']}>
                <div className={styles['variants-header']}>{t('PLAYER_SUBTITLES_VARIANTS')}</div>
                {
                    subtitlesTracksForLanguage.length > 0 ?
                        <div className={styles['variants-list']}>
                            {subtitlesTracksForLanguage.map((track, index) => (
                                <SubtitleVariant
                                    key={index}
                                    track={track}
                                    selected={props.selectedSubtitlesTrackId === track.id || props.selectedExtraSubtitlesTrackId === track.id}
                                    onSelect={subtitlesTrackOnSelect}
                                />
                            ))}
                        </div>
                        :
                        <div className={styles['no-variants-container']}>
                            <div className={styles['no-variants-label']}>
                                {t('PLAYER_SUBTITLES_DISABLED')}
                            </div>
                        </div>
                }
            </div>
            <div className={styles['subtitles-settings-container']}>
                <div className={styles['settings-header']}>{t('PLAYER_SUBTITLES_SETTINGS')}</div>
                <div className={styles['settings-list']}>
                    {
                        typeof props.selectedExtraSubtitlesTrackId === 'string'
                            && props.hasExtraSubtitlesPreview
                            && profile.hasPremium ?
                            <Button className={styles['button-container']} onClick={props.onOpenLiveSync}>{t('SUBTITLES_LIVE_SYNC_SHORT')}</Button>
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
                            />
                    }
                    {
                        props.autoSync && props.autoSync.available ?
                            <div className={styles['auto-sync-container']}>
                                <Button
                                    className={classnames(styles['button-container'], { [styles['running']]: props.autoSync.status === 'running' })}
                                    onClick={props.autoSync.status === 'running' ? props.autoSync.cancel : props.autoSync.run}
                                >
                                    {
                                        props.autoSync.status === 'running' ?
                                            t('SUBTITLES_SYNC_RUNNING', { progress: props.autoSync.progress })
                                            :
                                            t('SUBTITLES_SYNC_BUTTON')
                                    }
                                </Button>
                                <Button
                                    className={styles['auto-sync-reference']}
                                    disabled={props.autoSync.status === 'running' || props.autoSync.referenceCount < 2}
                                    onClick={props.autoSync.cycleReference}
                                >
                                    {t('SUBTITLES_SYNC_REFERENCE', { reference: props.autoSync.referenceLabel ?? t('SUBTITLES_SYNC_REFERENCE_AUDIO') })}
                                </Button>
                                {
                                    props.autoSync.status === 'done' && props.autoSync.outcome ?
                                        <div className={styles['auto-sync-result']}>
                                            {
                                                props.autoSync.outcome.kind === 'delay' ?
                                                    t('SUBTITLES_SYNC_DONE_DELAY', { delay: (props.autoSync.outcome.delay > 0 ? '+' : '') + (props.autoSync.outcome.delay / 1000).toFixed(1) })
                                                    :
                                                    props.autoSync.outcome.kind === 'unchanged' ?
                                                        t('SUBTITLES_SYNC_DONE_UNCHANGED')
                                                        :
                                                        t('SUBTITLES_SYNC_DONE_REWRITTEN')
                                            }
                                        </div>
                                        :
                                        props.autoSync.status === 'failed' && props.autoSync.error ?
                                            <div className={classnames(styles['auto-sync-result'], styles['error'])}>{t(props.autoSync.error)}</div>
                                            :
                                            null
                                }
                            </div>
                            :
                            null
                    }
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
    subtitlesLanguage: PropTypes.string,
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
        ass: PropTypes.bool
    })),
    selectedExtraSubtitlesTrackId: PropTypes.string,
    extraSubtitlesOffset: PropTypes.number,
    extraSubtitlesDelay: PropTypes.number,
    extraSubtitlesSize: PropTypes.number,
    hasExtraSubtitlesPreview: PropTypes.bool,
    assSubtitlesStylingActive: PropTypes.bool,
    onSubtitlesTrackSelected: PropTypes.func,
    onExtraSubtitlesTrackSelected: PropTypes.func,
    onSubtitlesOffsetChanged: PropTypes.func,
    onSubtitlesSizeChanged: PropTypes.func,
    onExtraSubtitlesOffsetChanged: PropTypes.func,
    onExtraSubtitlesDelayChanged: PropTypes.func,
    onExtraSubtitlesSizeChanged: PropTypes.func,
    onOpenLiveSync: PropTypes.func,
    autoSync: PropTypes.shape({
        available: PropTypes.bool,
        status: PropTypes.string,
        progress: PropTypes.number,
        error: PropTypes.string,
        outcome: PropTypes.object,
        referenceLabel: PropTypes.string,
        referenceCount: PropTypes.number,
        cycleReference: PropTypes.func,
        run: PropTypes.func,
        cancel: PropTypes.func,
    }),
    aiSubtitles: PropTypes.shape({
        available: PropTypes.bool,
        status: PropTypes.string,
        stage: PropTypes.string,
        progress: PropTypes.number,
        error: PropTypes.string,
        canGenerate: PropTypes.bool,
        generate: PropTypes.func,
    }),
};

module.exports = SubtitlesMenu;
