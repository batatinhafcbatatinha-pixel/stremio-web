// Copyright (C) 2017-2026 Smart code 203358507

const React = require('react');
const { useCore } = require('stremio/core');
const { withCoreSuspender, useProfile, useStreamingServer } = require('stremio/common');
const { LIVE_TV_ADDON_ID, liveTvAddonUrl, shouldOfferLiveTv, markLiveTvOffered, fetchLiveTvManifest } = require('stremio/common/liveTvAddon');

const RETRY_MS = 5000;
const ATTEMPTS = 4;

// Installs the fork's live TV addon (official channels and their guide) when
// it runs on the streaming server's PC and this profile does not have it.
// An install sent while the profile is still loading can be lost, so it is
// only marked done once the addon shows up in the profile.
const LiveTvAddonRuntime = () => {
    const core = useCore();
    const profile = useProfile();
    const streamingServer = useStreamingServer();
    const url = liveTvAddonUrl(streamingServer.selected?.transportUrl ?? null);
    const addons = profile.addons ?? [];
    const installed = addons.some((addon) => addon.manifest?.id === LIVE_TV_ADDON_ID);
    const offer = shouldOfferLiveTv(url, addons);
    const [attempt, setAttempt] = React.useState(0);
    const pending = React.useRef(null);

    React.useEffect(() => {
        if (installed && pending.current !== null) {
            markLiveTvOffered(pending.current);
            pending.current = null;
        }
    }, [installed]);

    React.useEffect(() => {
        if (!offer || attempt >= ATTEMPTS) return undefined;
        let cancelled = false;
        let retry = null;
        fetchLiveTvManifest(url).then((manifest) => {
            if (cancelled || manifest === null) return;
            pending.current = url;
            core.transport.dispatch({
                action: 'Ctx',
                args: {
                    action: 'InstallAddon',
                    args: { transportUrl: url, manifest, flags: { official: false, protected: false } },
                },
            });
            retry = setTimeout(() => setAttempt((count) => count + 1), RETRY_MS);
        });
        return () => {
            cancelled = true;
            clearTimeout(retry);
        };
    }, [offer, url, attempt]);
    return null;
};

module.exports = withCoreSuspender(LiveTvAddonRuntime);
