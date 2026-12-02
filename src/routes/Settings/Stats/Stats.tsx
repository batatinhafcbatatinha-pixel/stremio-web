// Copyright (C) 2017-2026 Smart code 203358507

import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Group, Row } from '../components';
import { readItems, computeStats, formatHours } from 'stremio/common/watchStats';
import styles from './Stats.less';

const TYPE_LABELS: Record<string, string> = { movie: 'STATS_TYPE_MOVIE', series: 'STATS_TYPE_SERIES', tv: 'STATS_TYPE_TV', other: 'STATS_TYPE_OTHER' };

const Stats = () => {
    const { t, i18n } = useTranslation();
    const stats = useMemo(() => computeStats(readItems()), []);
    const monthFormat = useMemo(() => new Intl.DateTimeFormat(i18n.language, { month: 'short' }), [i18n.language]);
    const maxMonth = Math.max(1, ...stats.months.map(({ hours }) => hours));

    if (stats.titles === 0) {
        return (
            <Group>
                <Row label={t('STATS_EMPTY')} />
            </Group>
        );
    }

    return (
        <React.Fragment>
            <Group title={t('STATS_OVERVIEW')} description={t('STATS_DESCRIPTION')}>
                <div className={styles['tiles']}>
                    <div className={styles['tile']}><div className={styles['value']}>{formatHours(stats.hours)}</div><div className={styles['label']}>{t('STATS_TOTAL_TIME')}</div></div>
                    <div className={styles['tile']}><div className={styles['value']}>{stats.titles}</div><div className={styles['label']}>{t('STATS_TITLES')}</div></div>
                    <div className={styles['tile']}><div className={styles['value']}>{stats.completed}</div><div className={styles['label']}>{t('STATS_COMPLETED')}</div></div>
                    <div className={styles['tile']}><div className={styles['value']}>{stats.thisYear}</div><div className={styles['label']}>{t('STATS_THIS_YEAR')}</div></div>
                </div>
            </Group>
            <Group title={t('STATS_BY_TYPE')}>
                {
                    Object.entries(stats.byType).map(([type, { titles, hours }]) => (
                        <Row key={type} rowId={`stats-${type}`} label={t(TYPE_LABELS[type])} description={t('STATS_TITLES_COUNT', { count: titles })}>
                            <div className={styles['amount']}>{formatHours(hours)}</div>
                        </Row>
                    ))
                }
            </Group>
            <Group title={t('STATS_BY_MONTH')} description={t('STATS_BY_MONTH_DESC')}>
                <div className={styles['months']}>
                    {
                        stats.months.map(({ key, date, hours, titles }) => (
                            <div key={key} className={styles['month']} title={`${formatHours(hours)} · ${titles}`}>
                                <div className={styles['bar-area']}>
                                    <div className={styles['bar']} style={{ height: `${Math.round(hours / maxMonth * 100)}%` }} />
                                </div>
                                <div className={styles['month-label']}>{monthFormat.format(date)}</div>
                            </div>
                        ))
                    }
                </div>
            </Group>
            <Group title={t('STATS_TOP')}>
                {
                    stats.top.map(({ id, name, type, hours }, index) => (
                        <Row key={id} rowId={`stats-top-${index}`} label={`${index + 1}. ${name}`} description={t(TYPE_LABELS[type] ?? TYPE_LABELS.other)}>
                            <div className={styles['amount']}>{formatHours(hours)}</div>
                        </Row>
                    ))
                }
            </Group>
        </React.Fragment>
    );
};

export default Stats;
