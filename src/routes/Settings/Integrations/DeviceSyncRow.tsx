// Copyright (C) 2017-2026 Smart code 203358507

import React, { useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { Toggle } from 'stremio/components';
import { Row, RowButton } from '../components';

const { deviceSyncStatus, isSyncEnabled, setSyncEnabled, subscribeDeviceSync, syncNow } = require('stremio/common/deviceSync');

type Status = { state: 'off' | 'idle' | 'syncing' | 'ok' | 'error', at: number | null, error: string | null };

// Settings row: sync this fork's own settings between this account's devices.
const DeviceSyncRow = ({ loggedIn }: { loggedIn: boolean }) => {
    const { t } = useTranslation();
    const enabled: boolean = useSyncExternalStore(subscribeDeviceSync, () => isSyncEnabled());
    const status: Status = useSyncExternalStore(subscribeDeviceSync, deviceSyncStatus);

    let description = t('DEVICE_SYNC_DESC');
    if (!loggedIn) description = t('DEVICE_SYNC_GUEST');
    else if (enabled && status.state === 'error') description = t('DEVICE_SYNC_ERROR');
    else if (enabled && status.state === 'off') description = t('DEVICE_SYNC_NO_SERVICE');
    else if (enabled && status.at !== null) description = `${t('DEVICE_SYNC_DESC')} ${t('DEVICE_SYNC_LAST', { time: new Date(status.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) })}`;

    return (
        <Row rowId={'device-sync'} label={t('DEVICE_SYNC')} description={description} icon={'cloud-sync'} stackOnPhone={true}>
            <RowButton label={t('DEVICE_SYNC_NOW')} disabled={!loggedIn || !enabled || status.state === 'off' || status.state === 'syncing'} onClick={() => syncNow()} />
            <Toggle aria-label={t('DEVICE_SYNC')} checked={enabled} disabled={!loggedIn} onClick={() => setSyncEnabled(!enabled)} />
        </Row>
    );
};

export default DeviceSyncRow;
