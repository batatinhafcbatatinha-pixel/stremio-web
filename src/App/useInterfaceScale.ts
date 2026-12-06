// Copyright (C) 2017-2026 Smart code 203358507

import { useCallback, useEffect, useRef } from 'react';
import { useCore } from 'stremio/core';
import { usePlatform } from 'stremio/common/Platform';
import { INTERFACE_SCALES as ALL_INTERFACE_SCALES, TV_INTERFACE_SCALES } from 'stremio/common/CONSTANTS';
import { normalizeInterfaceScale, setInterfaceScale } from 'stremio/common/interfaceScale';
import { isTV } from 'stremio/common/Platform/device';

// 10-foot UI: TVs lay the page out at 1920x1080 and are read from the couch
// (an HD LG scales that down to 1366x768), so 100% on a TV is 1.5x the
// desktop size: 1.75x was too big on a 55" Samsung (the highlight filled the
// screen). The zoom setting still applies on top of it.
const TV_INTERFACE_SCALE = 1.5;
const INTERFACE_SCALES = isTV ? TV_INTERFACE_SCALES : ALL_INTERFACE_SCALES;

type ScaleAction = 'decrease' | 'increase' | 'reset';

const useInterfaceScale = (profile: Profile) => {
    const core = useCore();
    const { shell } = usePlatform();
    const settingsRef = useRef(profile.settings);
    const scale = normalizeInterfaceScale(profile.settings?.interfaceScale);

    useEffect(() => {
        settingsRef.current = profile.settings;
    }, [profile.settings]);

    const changeInterfaceScale = useCallback((action: ScaleAction) => {
        const settings = settingsRef.current;
        if (!settings) return;

        const current = normalizeInterfaceScale(settings.interfaceScale);
        const index = INTERFACE_SCALES.indexOf(current);
        const next = action === 'reset' ? 100 : INTERFACE_SCALES[
            Math.max(0, Math.min(INTERFACE_SCALES.length - 1, index + (action === 'increase' ? 1 : -1)))
        ];
        if (next === settings.interfaceScale) return;

        settingsRef.current = { ...settings, interfaceScale: next };
        core.transport.dispatch({
            action: 'Ctx',
            args: { action: 'UpdateSettings', args: settingsRef.current }
        });
    }, [core.transport]);

    useEffect(() => {
        if (shell.active && !shell.state.initialized) return;

        if (shell.capabilities.nativeInterfaceScale) {
            setInterfaceScale(1);
            shell.send('win-set-interface-scale', { scale });
        } else {
            // TV: the bigger zoom steps stop at 125% (TV_INTERFACE_SCALES).
            setInterfaceScale(isTV ? Math.min(scale, 125) / 100 * TV_INTERFACE_SCALE : scale / 100);
        }
    }, [scale, shell]);

    useEffect(() => {
        const onScale = (action: string) => {
            if (action === 'increase' || action === 'decrease' || action === 'reset') {
                changeInterfaceScale(action);
            }
        };
        shell.on('interface-scale', onScale);
        return () => { shell.off('interface-scale', onScale); };
    }, [changeInterfaceScale, shell]);

    return changeInterfaceScale;
};

export default useInterfaceScale;
