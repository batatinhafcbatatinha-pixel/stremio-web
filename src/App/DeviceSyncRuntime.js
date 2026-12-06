// Copyright (C) 2017-2026 Smart code 203358507

const React = require('react');
const { withCoreSuspender, useProfile, useStreamingServer } = require('stremio/common');
const { startDeviceSync, isSyncEnabled, subscribeDeviceSync } = require('stremio/common/deviceSync');
const { companionServiceUrl } = require('stremio/routes/Player/companionService');

// Keeps this device's own settings in step with the account's other devices
// (through the local service on the PC), while logged in.
const DeviceSyncRuntime = () => {
    const profile = useProfile();
    const streamingServer = useStreamingServer();
    const account = profile.auth?.user?._id ?? null;
    const serviceUrl = companionServiceUrl(streamingServer.selected?.transportUrl ?? null);
    const enabled = React.useSyncExternalStore(subscribeDeviceSync, () => isSyncEnabled());
    React.useEffect(() => {
        if (!enabled || account === null || serviceUrl === null) return undefined;
        return startDeviceSync({ serviceUrl, account: String(account).toLowerCase() });
    }, [enabled, account, serviceUrl]);
    return null;
};

module.exports = withCoreSuspender(DeviceSyncRuntime);
