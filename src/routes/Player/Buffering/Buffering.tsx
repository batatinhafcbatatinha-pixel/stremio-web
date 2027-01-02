import React, { forwardRef, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import classNames from 'classnames';
import { Image } from 'stremio/components';
import styles from './Buffering.less';

type Statistics = {
    peers: number,
    speed: number,
    downloaded: number | null,
};

type Props = {
    className: string,
    logo: string,
    progress: number,
    torrent?: boolean,
    peers?: number,
    speed?: number,
    // Its peers send next to nothing (useDeadSource).
    dead?: boolean,
    // The "show statistics while loading" setting: peers, speed and size downloaded.
    statistics?: Statistics | null,
};

// After this long without anyone sharing a torrent, say so.
const NO_PEERS_MS = 15000;

const Buffering = forwardRef<HTMLDivElement, Props>(({ className, logo, progress, torrent = false, peers = 0, speed = 0, dead = false, statistics = null }, ref) => {
    const { t } = useTranslation();
    // What is going on, in words: the pulsing logo alone looked frozen on the
    // TV (50 s on a source nobody shared, with no hint).
    const [startedAt] = useState(() => Date.now());
    const [, setTick] = useState(0);
    useEffect(() => {
        const timer = setInterval(() => setTick((tick) => tick + 1), 1000);
        return () => clearInterval(timer);
    }, []);
    const waited = Date.now() - startedAt;
    const status = !torrent ?
        t('BUFFERING_LOADING')
        :
        dead ?
            t('SOURCE_NO_DATA')
            :
            peers > 0 ?
                t('BUFFERING_PEERS', { peers, speed: speed.toFixed(1) })
                :
                waited > NO_PEERS_MS ? t('BUFFERING_NO_PEERS') : t('BUFFERING_CONNECTING');
    const style = useMemo(() => {
        return {
            clipPath: `inset(0 ${100 - progress}% 0 0)`,
        };
    }, [progress]);

    const renderLogo = (className: string, style?: React.CSSProperties) => (
        <Image
            className={className}
            style={style}
            src={logo}
            alt={' '}
            renderFallback={() => (
                <img
                    className={classNames(className, styles['fallback'])}
                    style={style}
                    src={require('/assets/images/stremio_symbol.png')}
                    alt={' '}
                />
            )}
        />
    );

    return (
        <div ref={ref} className={classNames(className, styles['buffering'])}>
            {renderLogo(styles['logo'], style)}
            {renderLogo(classNames(styles['logo'], styles['background']))}
            <div className={styles['status']} role={'status'}>
                {
                    statistics && !dead ?
                        [
                            `${statistics.peers} ${t('PLAYER_PEERS')}`,
                            `${statistics.speed} ${t('MB_S')}`,
                            statistics.downloaded !== null ? `${statistics.downloaded} MB` : null,
                        ].filter(Boolean).join(' · ')
                        :
                        status
                }
                {torrent && progress > 0 ? <span className={styles['percent']}>{` · ${Math.round(progress)}%`}</span> : null}
            </div>
        </div>
    );
});

export default Buffering;
