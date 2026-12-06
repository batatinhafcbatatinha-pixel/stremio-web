// Copyright (C) 2017-2026 Smart code 203358507

import React, { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { TextInput, Toggle } from 'stremio/components';
import {
    confirmInstall, needsApproval, prepareInstall, removeExtension, setExtensionEnabled, useInstalledExtensions,
    type PendingInstall, type Permission,
} from 'stremio/common/extensions';
import { Group, Row, RowButton } from '../../components';
import styles from './Extensions.less';

// Stremio Extensions: install by link, see and approve what each one may do,
// turn off, update and remove.
const Extensions = () => {
    const { t } = useTranslation();
    const installed = useInstalledExtensions();
    const [url, setUrl] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [pending, setPending] = useState<PendingInstall | null>(null);

    const permissionLabel = useCallback((permission: Permission) => t(`EXTENSIONS_PERMISSION_${permission.replace('.', '_').toUpperCase()}`), [t]);

    const fetchExtension = useCallback(async (link: string) => {
        setBusy(true);
        setError(null);
        try {
            const result = await prepareInstall(link);
            if (result.update && !needsApproval(result)) {
                confirmInstall(result);
            } else {
                setPending(result);
            }
            setUrl('');
        } catch (reason) {
            setError((reason as Error).message);
        } finally {
            setBusy(false);
        }
    }, []);

    const onInstall = useCallback(() => {
        if (url.trim()) fetchExtension(url);
    }, [url, fetchExtension]);

    const onApprove = useCallback(() => {
        if (pending) confirmInstall(pending);
        setPending(null);
    }, [pending]);

    return (
        <Group title={t('EXTENSIONS')}>
            <Row rowId={'extensions-install'} label={t('EXTENSIONS_INSTALL')} description={t('EXTENSIONS_DESC')} icon={'addons'} />
            <div className={styles['install']}>
                <TextInput
                    className={styles['url']}
                    value={url}
                    placeholder={'https://…/extension.json'}
                    onChange={(event) => setUrl(event.currentTarget.value)}
                    onSubmit={onInstall}
                />
                <RowButton label={busy ? t('EXTENSIONS_FETCHING') : t('EXTENSIONS_INSTALL_BUTTON')} disabled={busy || !url.trim()} onClick={onInstall} />
            </div>
            {
                error !== null ?
                    <div className={styles['error']}>{t('EXTENSIONS_ERROR', { error })}</div>
                    :
                    null
            }
            {
                pending !== null ?
                    <div className={styles['approve']} data-autofocus={true}>
                        <div className={styles['title']}>{t(pending.update ? 'EXTENSIONS_APPROVE_UPDATE' : 'EXTENSIONS_APPROVE', { name: pending.manifest.name, version: pending.manifest.version })}</div>
                        <div className={styles['source']}>{pending.url}</div>
                        {pending.manifest.description ? <div className={styles['description']}>{pending.manifest.description}</div> : null}
                        <div className={styles['permissions-title']}>{t(pending.manifest.permissions.length ? 'EXTENSIONS_WILL_ACCESS' : 'EXTENSIONS_NO_PERMISSIONS')}</div>
                        <ul className={styles['permissions']}>
                            {pending.manifest.permissions.map((permission) => <li key={permission}>{permissionLabel(permission)}</li>)}
                        </ul>
                        <div className={styles['note']}>{t('EXTENSIONS_SANDBOX_NOTE')}</div>
                        <div className={styles['actions']}>
                            <RowButton label={t('EXTENSIONS_ALLOW')} variant={'primary'} onClick={onApprove} />
                            <RowButton label={t('BUTTON_CANCEL')} onClick={() => setPending(null)} />
                        </div>
                    </div>
                    :
                    null
            }
            {
                installed.length === 0 && pending === null ?
                    <div className={styles['empty']}>{t('EXTENSIONS_NONE')}</div>
                    :
                    installed.map((item) => (
                        <React.Fragment key={item.manifest.id}>
                            <Row
                                rowId={`extension-${item.manifest.id}`}
                                label={`${item.manifest.name} · v${item.manifest.version}`}
                                description={item.manifest.description || undefined}
                                icon={'addons'}
                                stackOnPhone={true}
                            >
                                <div className={styles['controls']}>
                                    <Toggle aria-label={t('EXTENSIONS_ENABLED')} checked={item.enabled} onClick={() => setExtensionEnabled(item.manifest.id, !item.enabled)} />
                                    <RowButton label={t('EXTENSIONS_UPDATE')} disabled={busy} onClick={() => fetchExtension(item.url)} />
                                    <RowButton label={t('EXTENSIONS_REMOVE')} variant={'danger'} onClick={() => removeExtension(item.manifest.id)} />
                                </div>
                            </Row>
                            {
                                item.granted.length > 0 ?
                                    <div className={styles['granted']}>{item.granted.map(permissionLabel).join(' · ')}</div>
                                    :
                                    null
                            }
                        </React.Fragment>
                    ))
            }
        </Group>
    );
};

export default Extensions;
