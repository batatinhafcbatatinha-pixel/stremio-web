// Copyright (C) 2017-2026 Smart code 203358507

import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import classNames from 'classnames';
import { pauseInfo } from './pauseInfoModel';
import styles from './PauseInfo.less';

type Props = {
    className?: string,
    metaItem: MetaItem | null,
    videoId: string | null,
};

// Title, episode and people over the paused video, like a cinema pause screen.
const PauseInfo = ({ className, metaItem, videoId }: Props) => {
    const { t } = useTranslation();
    const info = useMemo(() => pauseInfo(metaItem, videoId), [metaItem, videoId]);
    const [logoFailed, setLogoFailed] = useState(false);
    if (info === null || info.name.length === 0) return null;
    return (
        <div className={classNames(className, styles['pause-info'])}>
            <div className={styles['label']}>{t('PAUSE_INFO_WATCHING')}</div>
            {
                info.logo !== null && !logoFailed ?
                    <img className={styles['logo']} src={info.logo} alt={info.name} onError={() => setLogoFailed(true)} />
                    :
                    <div className={styles['name']}>{info.name}</div>
            }
            {
                info.episode !== null ?
                    <div className={styles['episode']}>
                        {t('PAUSE_INFO_EPISODE', { season: info.episode.season, episode: info.episode.episode })}
                        {info.episode.title !== null ? ` · ${info.episode.title}` : ''}
                    </div>
                    :
                    null
            }
            {
                info.facts.length > 0 || info.genres.length > 0 ?
                    <div className={styles['facts']}>{info.facts.concat(info.genres.map((genre) => t(genre))).join(' · ')}</div>
                    :
                    null
            }
            {
                info.description !== null ?
                    <div className={styles['description']}>{info.description}</div>
                    :
                    null
            }
            {
                info.directors.length > 0 ?
                    <div className={styles['people']}><span className={styles['people-label']}>{t('LINKS_DIRECTORS')}</span>{info.directors.join(', ')}</div>
                    :
                    null
            }
            {
                info.cast.length > 0 ?
                    <div className={styles['people']}><span className={styles['people-label']}>{t('LINKS_CAST')}</span>{info.cast.join(', ')}</div>
                    :
                    null
            }
        </div>
    );
};

export default PauseInfo;
