// Copyright (C) 2017-2026 Smart code 203358507

import React, { ChangeEvent, useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, TextInput } from 'stremio/components';
import themes from 'stremio/themes';
import { urlThemeId } from 'stremio/themes/themeSpec';
import styles from './ThemeLink.less';

type Props = {
    onTheme: (id: string) => void,
};

// A theme from a link (docs/temas.md): checked here, then saved in the
// profile so every device signed in to the account picks it up.
const ThemeLink = ({ onTheme }: Props) => {
    const { t } = useTranslation();
    const [link, setLink] = useState('');
    const [status, setStatus] = useState<{ kind: 'idle' | 'loading' | 'error', message?: string }>({ kind: 'idle' });

    const onChange = useCallback(({ target }: ChangeEvent<HTMLInputElement>) => {
        setLink(target.value);
        setStatus({ kind: 'idle' });
    }, []);

    const onSubmit = useCallback(async () => {
        if (link.trim().length === 0 || status.kind === 'loading') return;
        setStatus({ kind: 'loading' });
        try {
            const id = urlThemeId(link);
            await themes.load(id);
            onTheme(id);
            setLink('');
            setStatus({ kind: 'idle' });
        } catch (error) {
            setStatus({ kind: 'error', message: (error as Error).message });
        }
    }, [link, status.kind, onTheme]);

    return (
        <div className={styles['theme-link']}>
            <div className={styles['field']}>
                <TextInput
                    className={styles['input']}
                    value={link}
                    onChange={onChange}
                    onSubmit={onSubmit}
                    placeholder={t('SETTINGS_THEME_LINK_PLACEHOLDER')}
                />
                <Button className={styles['button']} onClick={onSubmit} disabled={status.kind === 'loading'}>
                    {status.kind === 'loading' ? t('SETTINGS_THEME_LINK_LOADING') : t('SETTINGS_THEME_LINK_USE')}
                </Button>
            </div>
            {
                status.kind === 'error' &&
                    <div className={styles['error']}>{t('SETTINGS_THEME_LINK_ERROR', { error: status.message })}</div>
            }
        </div>
    );
};

export default ThemeLink;
