// Copyright (C) 2017-2023 Smart code 203358507

const React = require('react');
const { useTranslation } = require('react-i18next');
const classNames = require('classnames');
const PropTypes = require('prop-types');
const { Button } = require('stremio/components');
const { useToast } = require('stremio/common');
const styles = require('./styles.less');

const StatisticsMenu = React.memo(React.forwardRef(({ className, peers, speed, completed, infoHash, sections, loading }, ref) => {
    const { t } = useTranslation();
    const toast = useToast();

    const onMouseDown = React.useCallback((event) => {
        event.nativeEvent.statisticsMenuClosePrevented = true;
    }, []);

    const onInfoHashClick = React.useCallback(() => {
        navigator.clipboard.writeText(infoHash)
            .then(() => toast.show({
                type: 'success',
                title: t('PLAYER_COPY_INFO_HASH_SUCCESS'),
                timeout: 4000,
            }))
            .catch(() => toast.show({
                type: 'error',
                title: t('PLAYER_COPY_INFO_HASH_ERROR'),
                timeout: 4000,
            }));
    }, [infoHash, t, toast]);

    return (
        <div ref={ref} className={classNames(className, styles['statistics-menu-container'])} onMouseDown={onMouseDown}>
            <div className={styles['title']}>
                {t('PLAYER_STATISTICS')}
            </div>
            {
                Array.isArray(sections) && sections.length > 0 ?
                    sections.map((section) => (
                        <div key={section.title} className={styles['section']}>
                            <div className={styles['section-title']}>{t(section.title)}</div>
                            {section.rows.map((row) => (
                                <div key={row.label} className={styles['row']}>
                                    <div className={styles['label']}>{t(row.label)}</div>
                                    <div className={styles['row-value']}>{row.translate ? t(row.value) : row.value}</div>
                                </div>
                            ))}
                        </div>
                    ))
                    :
                    loading ?
                        <div className={styles['label']}>{t('TECH_LOADING')}</div>
                        :
                        null
            }
            {
                typeof infoHash === 'string' ?
                    <div className={styles['section-title']}>{t('TECH_TORRENT')}</div>
                    :
                    null
            }
            {
                typeof infoHash === 'string' ?
                    <div className={styles['stats']}>
                        <div className={styles['stat']}>
                            <div className={styles['label']}>
                                {t('PLAYER_PEERS')}
                            </div>
                            <div className={styles['value']}>
                                { peers }
                            </div>
                        </div>
                        <div className={styles['stat']}>
                            <div className={styles['label']}>
                                {t('PLAYER_SPEED')}
                            </div>
                            <div className={styles['value']}>
                                {`${speed} ${t('MB_S')}`}
                            </div>
                        </div>
                        {
                            completed !== null ?
                                <div className={styles['stat']}>
                                    <div className={styles['label']}>
                                        {t('PLAYER_COMPLETED')}
                                    </div>
                                    <div className={styles['value']}>
                                        { Math.min(completed, 100) } %
                                    </div>
                                </div>
                                :
                                null
                        }
                    </div>
                    :
                    null
            }
            {
                typeof infoHash === 'string' ?
                    <div className={styles['detail']}>
                        <div className={styles['label']}>
                            {t('PLAYER_INFO_HASH')}
                        </div>
                        <Button className={styles['copyable-value']} title={t('COPY')} onClick={onInfoHashClick}>
                            <div className={styles['hash']}>
                                { infoHash }
                            </div>
                            <div className={styles['copy-label']}>
                                {t('COPY')}
                            </div>
                        </Button>
                    </div>
                    :
                    null
            }
        </div>
    );
}));

StatisticsMenu.propTypes = {
    className: PropTypes.string,
    peers: PropTypes.number,
    speed: PropTypes.number,
    completed: PropTypes.number,
    infoHash: PropTypes.string,
    sections: PropTypes.array,
    loading: PropTypes.bool,
};

module.exports = StatisticsMenu;
