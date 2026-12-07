// Copyright (C) 2017-2024 Smart code 203358507

import React, { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import classnames from 'classnames';
import { Button } from 'stremio/components';
import { useCore } from 'stremio/core';
import useProfile from 'stremio/common/useProfile';
import { withCoreSuspender } from 'stremio/common/CoreSuspender';
import { isTV } from 'stremio/common/Platform/device';
import styles from './StreamingServerWarning.less';

type Props = {
    className?: string;
};

const StreamingServerWarning = ({ className }: Props) => {
    const { t } = useTranslation();
    const core = useCore();
    const profile = useProfile();

    const createDismissalDate = (months: number, years = 0): Date => {
        const dismissalDate = new Date();

        if (months) {
            dismissalDate.setMonth(dismissalDate.getMonth() + months);
        }
        if (years) {
            dismissalDate.setFullYear(dismissalDate.getFullYear() + years);
        }

        return dismissalDate;
    };

    const updateSettings = useCallback((streamingServerWarningDismissed: Date) => {
        core.transport.dispatch({
            action: 'Ctx',
            args: {
                action: 'UpdateSettings',
                args: {
                    ...profile.settings,
                    streamingServerWarningDismissed
                }
            }
        });
    }, [profile.settings]);

    const onLater = useCallback(() => {
        updateSettings(createDismissalDate(1));
    }, [updateSettings]);

    const onDismiss = useCallback(() => {
        updateSettings(createDismissalDate(0, 50));
    }, [updateSettings]);

    return (
        <div className={classnames(className, styles['warning-container'])}>
            <div className={styles['warning-statement']}>
                {isTV ? t('TV_SERVER_UNAVAILABLE') : t('SETTINGS_SERVER_UNAVAILABLE')}
            </div>
            <div className={styles['actions']}>
                {
                    // TV: the server runs on a PC (a TV cannot run it): go and
                    // enter its address. Installing it from stremio.com only
                    // opened the TV's browser.
                    isTV ?
                        <Button className={styles['action']} title={t('TV_SERVER_SET_ADDRESS')} href={'#/settings/streaming'}>
                            <div className={styles['label']}>{t('TV_SERVER_SET_ADDRESS')}</div>
                        </Button>
                        :
                        null
                }
                {!isTV && <a
                    href='https://www.stremio.com/download-service'
                    target='_blank'
                    rel='noreferrer'
                >
                    <Button
                        className={styles['action']}
                        title={t('SERVICE_INSTALL')}
                        tabIndex={-1}
                    >
                        <div className={styles['label']}>
                            {t('SERVICE_INSTALL')}
                        </div>
                    </Button>
                </a>}
                <Button
                    className={styles['action']}
                    title={t('WARNING_STREAMING_SERVER_LATER')}
                    onClick={onLater}
                    tabIndex={-1}
                >
                    <div className={styles['label']}>
                        {t('WARNING_STREAMING_SERVER_LATER')}
                    </div>
                </Button>
                <Button
                    className={styles['action']}
                    title={t('DONT_SHOW_AGAIN')}
                    onClick={onDismiss}
                    tabIndex={-1}
                >
                    <div className={styles['label']}>
                        {t('DONT_SHOW_AGAIN')}
                    </div>
                </Button>
            </div>
        </div>
    );
};

export default withCoreSuspender(StreamingServerWarning);
