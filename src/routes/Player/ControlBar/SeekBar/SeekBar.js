// Copyright (C) 2017-2026 Smart code 203358507

const React = require('react');
const ReactDOM = require('react-dom');
const PropTypes = require('prop-types');
const classnames = require('classnames');
const debounce = require('lodash.debounce');
const { useTranslation } = require('react-i18next');
const { default: useRouteFocused } = require('stremio/common/useRouteFocused');
const { getRectScale, getInterfaceRect } = require('stremio/common/interfaceScale');
const { Button, Slider } = require('stremio/components');
const formatTime = require('./formatTime');
const landingTime = require('./landingTime');
const { default: useSeekPreview } = require('./useSeekPreview');
const { default: useKeyframePreview } = require('./useKeyframePreview');
const { default: useSpritePreview } = require('./useSpritePreview');

// Scenes beside the current one are at least this far apart (thumbnails are 5 s buckets).
const MIN_STRIP_STEP = 10000;
const { default: SeekPreview } = require('./SeekPreview');
const { default: TimeLabel } = require('./TimeLabel');
const styles = require('./styles');

const formatLiveDelay = (delay) => `−${formatTime(Math.max(0, delay)).replace(/^00:/, '').replace(/^0(?=\d:)/, '')}`;

const SeekBar = ({ className, time, duration, buffered, onSeekRequested, onPlayRequested, introOutro, playbackSpeed, live, liveTiming, seekable, paused, buffering, stream, streamingServerUrl, keyboardSeekTime, keyboardSeekStep, onSceneSelected, sceneMomentRef, overlayHidden }) => {
    const { t } = useTranslation();
    const minimum = live && seekable ? liveTiming.start : 0;
    const maximum = live ? seekable ? liveTiming.end : 100 : duration;
    const disabled = !seekable || !Number.isFinite(time) || !Number.isFinite(maximum) || maximum <= minimum;
    const routeFocused = useRouteFocused();
    const sliderRef = React.useRef(null);
    const [seekTime, setSeekTime] = React.useState(null);
    const [hover, setHover] = React.useState(null);
    const [dragging, setDragging] = React.useState(false);
    const displayedTime = seekTime !== null ? seekTime : time;
    const behindLive = live && seekable && Number.isFinite(displayedTime) && maximum - displayedTime > liveTiming.tolerance;
    const currentTime = live && !behindLive ? maximum : displayedTime;

    const resetTimeDebounced = React.useCallback(debounce(() => {
        setSeekTime(null);
    }, 1500), []);
    const onSlide = React.useCallback((time) => {
        resetTimeDebounced.cancel();
        setHover(null);
        setDragging(true);
        setSeekTime(time);
    }, []);
    const onMouseMove = React.useCallback((event) => {
        if (disabled || sliderRef.current === null) {
            return;
        }

        const { x, y, width } = sliderRef.current.getBoundingClientRect();
        const position = Math.min(Math.max((event.clientX - x) / width, 0), 1);
        const scale = getRectScale();
        setHover({ time: minimum + position * (maximum - minimum), x: (x + position * width) / scale, y: y / scale });
    }, [disabled, minimum, maximum]);
    const onMouseLeave = React.useCallback(() => {
        setHover(null);
    }, []);
    // The moment of the picture shown for a time (set below, with the pictures).
    const momentAtRef = React.useRef(null);
    const playedRef = React.useRef(time);
    playedRef.current = time;
    const onComplete = React.useCallback((time) => {
        const target = landingTime(time, momentAtRef.current?.(time), playedRef.current);
        resetTimeDebounced();
        setDragging(false);
        setSeekTime(target);
        if (typeof onSeekRequested === 'function') {
            onSeekRequested(target);
        }
    }, [onSeekRequested]);
    const goLive = () => {
        if (disabled) return;
        onComplete(maximum);
        if (typeof onPlayRequested === 'function') onPlayRequested();
    };
    const onCancel = React.useCallback(() => {
        resetTimeDebounced.cancel();
        setSeekTime(null);
        setHover(null);
        setDragging(false);
    }, [resetTimeDebounced]);
    React.useLayoutEffect(() => {
        if (!routeFocused || disabled) {
            onCancel();
        }
    }, [routeFocused, disabled, onCancel]);
    // Preview target: dragging the thumb > keyboard/remote seek > mouse hover.
    const previewSource = !disabled && !live ?
        dragging && seekTime !== null ?
            { time: seekTime, large: false, fromHover: false }
            :
            Number.isFinite(keyboardSeekTime) ?
                { time: keyboardSeekTime, large: true, fromHover: false }
                :
                hover !== null && seekTime === null && !overlayHidden ?
                    { time: hover.time, large: false, fromHover: true }
                    :
                    null
        :
        null;
    // Arrows / remote: previous and next scene beside the current one (Netflix style).
    const stripStep = previewSource !== null && previewSource.large ? Math.max(Number.isFinite(keyboardSeekStep) ? keyboardSeekStep : 0, MIN_STRIP_STEP) : null;
    const warm = !live && seekable !== false && buffering === false && paused === false && !stream?.infoHash;
    // Where the app decodes key frames itself (Android), the preview comes
    // from them; elsewhere, one frame at a time from the streaming server.
    const keyframes = useKeyframePreview({
        stream,
        streamingServerUrl,
        time: previewSource !== null ? previewSource.time : null,
        playhead: Number.isFinite(time) ? time : null,
        duration: maximum,
        enabled: previewSource !== null,
        warm,
        stripStep,
    });
    // Next: sprite sheets the local service made for the whole video.
    const sprites = useSpritePreview({
        stream,
        streamingServerUrl,
        time: previewSource !== null && !keyframes.available ? previewSource.time : null,
        duration: maximum,
        enabled: !keyframes.available && !stream?.infoHash,
        stripStep,
    });
    const otherSource = keyframes.available || sprites.available;
    const frames = useSeekPreview({
        stream,
        streamingServerUrl,
        time: previewSource !== null && !otherSource ? previewSource.time : null,
        duration: maximum,
        enabled: previewSource !== null && !otherSource,
        prefetch: previewSource !== null && previewSource.large,
        stripStep,
        warm: warm && !otherSource && !stream?.infoHash,
        playhead: Number.isFinite(time) ? time : null,
        nearStep: Math.max(Number.isFinite(keyboardSeekStep) ? keyboardSeekStep : 0, MIN_STRIP_STEP),
    });
    const { available: seekPreviewAvailable, preview, strip, momentAt } = keyframes.available ? keyframes : sprites.available ? sprites : frames;
    momentAtRef.current = seekPreviewAvailable && !live ? momentAt : null;
    if (sceneMomentRef) sceneMomentRef.current = momentAtRef.current;
    const onSceneClick = (offset) => {
        if (typeof onSceneSelected !== 'function' || previewSource === null || stripStep === null) return;
        onSceneSelected(Math.min(Math.max(previewSource.time + offset * stripStep, minimum), maximum));
    };
    const stripSide = (item) => item === null ? null : { src: item.src, loading: !item.exact };
    const previewPosition = React.useMemo(() => {
        if (previewSource === null) {
            return null;
        }
        if (previewSource.fromHover) {
            return { x: hover.x, y: hover.y };
        }
        if (sliderRef.current === null || maximum <= minimum) {
            return null;
        }
        const { x, y, width } = getInterfaceRect(sliderRef.current);
        const position = Math.min(Math.max((previewSource.time - minimum) / (maximum - minimum), 0), 1);
        return { x: x + position * width, y };
    }, [previewSource?.time, previewSource?.fromHover, hover, minimum, maximum]);
    // Hovering: the frame box only once there is a frame (an empty black box
    // looked broken); until then the plain time tooltip.
    const showPreview = seekPreviewAvailable && preview !== null && previewPosition !== null &&
        (preview.src !== null || (previewSource !== null && !previewSource.fromHover));
    React.useEffect(() => {
        return () => {
            resetTimeDebounced.cancel();
        };
    }, []);
    return (
        <div className={classnames(className, styles['seek-bar-container'], { 'active': seekTime !== null })}>
            <div className={styles['label']}>
                {
                    live ?
                        behindLive ? <span className={styles['live-delay']}>{formatLiveDelay(maximum - displayedTime)}</span> :
                            <div className={classnames(styles['live-badge-layer'], { [styles['at-live']]: paused === false && !buffering })}>
                                <div className={styles['live-badge-label']}>{t('PLAYER_LIVE')}</div>
                            </div>
                        :
                        formatTime(currentTime)
                }
            </div>
            <div ref={sliderRef} className={styles['slider-wrapper']} onMouseMove={onMouseMove} onMouseLeave={onMouseLeave}>
                <Slider
                    className={classnames(styles['slider'], { 'active': seekTime !== null, [styles['live-slider']]: live })}
                    value={
                        !disabled ?
                            currentTime
                            :
                            live ?
                                maximum
                                :
                                0
                    }
                    buffered={
                        live ?
                            null
                            :
                            buffered
                    }
                    minimumValue={minimum}
                    maximumValue={maximum}
                    disabled={disabled}
                    onSlide={onSlide}
                    onComplete={onComplete}
                    onCancel={onCancel}
                    introOutro={introOutro}
                />
                {
                    showPreview ?
                        <SeekPreview
                            x={previewPosition.x}
                            y={previewPosition.y}
                            label={formatTime(preview.time)}
                            time={preview.time}
                            src={preview.src}
                            loading={!preview.exact}
                            large={previewSource.large}
                            before={strip !== null ? strip.slice(0, strip.length / 2).map(stripSide) : undefined}
                            after={strip !== null ? strip.slice(strip.length / 2).map(stripSide) : undefined}
                            onSceneClick={onSceneClick}
                        />
                        :
                        null
                }
                {
                    !showPreview && hover !== null && seekTime === null && !disabled ?
                        ReactDOM.createPortal(
                            <div className={styles['seek-tooltip']} style={{ left: `${hover.x}px`, top: `${hover.y}px` }}>
                                {live ? maximum - hover.time <= liveTiming.tolerance ? t('PLAYER_LIVE') : formatLiveDelay(maximum - hover.time) : formatTime(hover.time)}
                            </div>,
                            sliderRef.current?.ownerDocument.body ?? document.body
                        )
                        :
                        null
                }
            </div>
            {live ?
                <div className={styles['live-action']}>
                    {seekable && (behindLive || paused) && <Button className={styles['go-live']} role={'button'} onClick={goLive}>{t('PLAYER_GO_LIVE', { defaultValue: 'Go live' })}</Button>}
                </div>
                : <TimeLabel duration={duration} currentTime={currentTime} playbackSpeed={playbackSpeed} />}
        </div>
    );
};

SeekBar.propTypes = {
    className: PropTypes.string,
    time: PropTypes.number,
    duration: PropTypes.number,
    buffered: PropTypes.number,
    onSeekRequested: PropTypes.func,
    onPlayRequested: PropTypes.func,
    introOutro: PropTypes.shape({
        intro: PropTypes.shape({
            from: PropTypes.number,
            to: PropTypes.number,
        }),
        outro: PropTypes.number,
    }),
    playbackSpeed: PropTypes.number,
    live: PropTypes.bool,
    liveTiming: PropTypes.shape({ start: PropTypes.number, end: PropTypes.number, tolerance: PropTypes.number }),
    seekable: PropTypes.bool,
    paused: PropTypes.bool,
    buffering: PropTypes.bool,
    stream: PropTypes.object,
    streamingServerUrl: PropTypes.string,
    keyboardSeekTime: PropTypes.number,
    keyboardSeekStep: PropTypes.number,
    onSceneSelected: PropTypes.func,
    sceneMomentRef: PropTypes.object,
    overlayHidden: PropTypes.bool
};

module.exports = SeekBar;
