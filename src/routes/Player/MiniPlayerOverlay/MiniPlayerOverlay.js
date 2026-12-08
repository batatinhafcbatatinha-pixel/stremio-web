// Copyright (C) 2017-2026 Smart code 203358507

// The few controls of the small player: the mini player box over the app,
// or the desktop window shrunk to picture-in-picture. A click on the video
// opens the full player (mini) or plays/pauses (picture-in-picture).

const React = require('react');
const PropTypes = require('prop-types');
const classnames = require('classnames');
const { default: Icon } = require('@stremio/stremio-icons/react');
const { useTranslation } = require('react-i18next');
const { Button } = require('stremio/components');
const PlayerIcon = require('../playerIcons');
const styles = require('./styles');

const MiniPlayerOverlay = ({ className, mode, title, paused, time, duration, onPlayRequested, onPauseRequested, onExpand, onClose }) => {
    const { t } = useTranslation();
    const playable = typeof paused === 'boolean';
    const progress = Number.isFinite(time) && Number.isFinite(duration) && duration > 0 ? Math.min(1, Math.max(0, time / duration)) : null;
    const togglePaused = React.useCallback(() => {
        if (!playable) return;
        if (paused) onPlayRequested(); else onPauseRequested();
    }, [playable, paused, onPlayRequested, onPauseRequested]);
    const onSurfaceClick = React.useCallback(() => {
        if (mode === 'mini') onExpand(); else togglePaused();
    }, [mode, onExpand, togglePaused]);
    const stop = (handler) => (event) => {
        event.stopPropagation();
        handler();
    };
    const expandLabel = mode === 'mini' ? t('MINI_PLAYER_EXPAND') : t('PICTURE_IN_PICTURE_EXIT');

    return (
        <div className={classnames(className, styles['mini-player-overlay'], { [styles['paused']]: paused === true })} onClick={onSurfaceClick}>
            <div className={styles['top-bar']}>
                <Button className={styles['button']} title={expandLabel} tabIndex={-1} onClick={stop(onExpand)}>
                    {
                        mode === 'mini' ?
                            <Icon className={styles['icon']} name={'maximize'} />
                            :
                            <PlayerIcon className={styles['icon']} name={'picture-in-picture-exit'} />
                    }
                </Button>
                {
                    typeof onClose === 'function' ?
                        <Button className={styles['button']} title={t('MINI_PLAYER_CLOSE')} tabIndex={-1} onClick={stop(onClose)}>
                            <Icon className={styles['icon']} name={'close'} />
                        </Button>
                        :
                        null
                }
            </div>
            <Button className={classnames(styles['button'], styles['play-button'], { 'disabled': !playable })} title={paused ? t('PLAYER_PLAY') : t('PLAYER_PAUSE')} tabIndex={-1} onClick={stop(togglePaused)}>
                <Icon className={styles['icon']} name={!playable || paused ? 'play' : 'pause'} />
            </Button>
            {
                title ?
                    <div className={styles['title']}>{title}</div>
                    :
                    null
            }
            {
                progress !== null ?
                    <div className={styles['progress']}>
                        <div className={styles['progress-fill']} style={{ width: `${progress * 100}%` }} />
                    </div>
                    :
                    null
            }
        </div>
    );
};

MiniPlayerOverlay.propTypes = {
    className: PropTypes.string,
    mode: PropTypes.oneOf(['mini', 'pip']).isRequired,
    title: PropTypes.string,
    paused: PropTypes.bool,
    time: PropTypes.number,
    duration: PropTypes.number,
    onPlayRequested: PropTypes.func.isRequired,
    onPauseRequested: PropTypes.func.isRequired,
    onExpand: PropTypes.func.isRequired,
    onClose: PropTypes.func,
};

module.exports = MiniPlayerOverlay;
