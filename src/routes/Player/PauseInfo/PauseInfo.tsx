// Copyright (C) 2017-2026 Smart code 203358507

import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import classNames from 'classnames';
import { pauseInfo } from './pauseInfoModel';
import { useXray, type CastMember } from 'stremio/common/xray';
import styles from './PauseInfo.less';

type Props = {
    className?: string,
    metaItem: MetaItem | null,
    videoId: string | null,
    subtitlesUrl: string | null,
    timeMs: number | null,
    dubbed?: boolean, // the audio playing is Portuguese
};

const MAX_SCENE = 4;
const MAX_CARDS = 8;

const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((word) => word[0]).join('').toUpperCase();

// Michael 'Mike' Ehrmantraut -> Michael ‘Mike’ Ehrmantraut
const prettyQuotes = (text: string) => text.replace(/'([^']+)'/g, '‘$1’').replace(/"([^"]+)"/g, '“$1”');

const CastCard = ({ member }: { member: CastMember }) => {
    const { t } = useTranslation();
    const [failed, setFailed] = useState(false);
    return (
        <div className={styles['cast-card']}>
            {
                member.photo !== null && !failed ?
                    <img className={styles['cast-photo']} src={member.photo} alt={''} loading={'lazy'} onError={() => setFailed(true)} />
                    :
                    <div className={classNames(styles['cast-photo'], styles['cast-initials'])}>{initials(member.actor)}</div>
            }
            <div className={styles['cast-actor']}>{member.actor}</div>
            {member.character !== null ? <div className={styles['cast-character']}>{prettyQuotes(member.character)}</div> : null}
            {member.dubber ? <div className={styles['cast-dubber']}>{member.dubber}</div> : null}
        </div>
    );
};

// Title, episode and people over the paused video, like a cinema pause screen.
// X-Ray: the cast with photos and characters; whoever the last minutes of
// dialogue named comes first.
const PauseInfo = ({ className, metaItem, videoId, subtitlesUrl, timeMs, dubbed = false }: Props) => {
    const { t } = useTranslation();
    const info = useMemo(() => pauseInfo(metaItem, videoId), [metaItem, videoId]);
    const [logoFailed, setLogoFailed] = useState(false);
    const xray = useXray(true, metaItem as Parameters<typeof useXray>[1], videoId, subtitlesUrl, timeMs, dubbed);
    if (info === null || info.name.length === 0) return null;
    const scene = xray !== null ? xray.scene.slice(0, MAX_SCENE) : [];
    const rest = xray !== null ? xray.cast.slice(0, MAX_CARDS - scene.length) : [];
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
                xray !== null ?
                    <div className={styles['xray']}>
                        {
                            scene.length > 0 ?
                                <div className={styles['xray-group']}>
                                    <div className={styles['xray-title']}>{t('XRAY_IN_SCENE')}</div>
                                    <div className={styles['cast-row']}>
                                        {scene.map((member) => <CastCard key={member.actor} member={member} />)}
                                    </div>
                                </div>
                                :
                                null
                        }
                        {
                            rest.length > 0 ?
                                <div className={styles['xray-group']}>
                                    <div className={styles['xray-title']}>{t(xray.dubbed ? 'XRAY_VOICES_DUBBED' : xray.voices ? 'XRAY_VOICES' : 'LINKS_CAST')}</div>
                                    <div className={styles['cast-row']}>
                                        {rest.map((member) => <CastCard key={member.actor} member={member} />)}
                                    </div>
                                </div>
                                :
                                null
                        }
                    </div>
                    :
                    info.cast.length > 0 ?
                        <div className={styles['people']}><span className={styles['people-label']}>{t('LINKS_CAST')}</span>{info.cast.join(', ')}</div>
                        :
                        null
            }
        </div>
    );
};

export default PauseInfo;
