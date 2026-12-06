// Copyright (C) 2017-2026 Smart code 203358507

import { usePlatform } from 'stremio/common';
import usePWA from 'stremio/common/usePWA';
import { isTV } from 'stremio/common/Platform/device';

const useInstalled = () => {
    const platform = usePlatform();
    const [isIOSPWA, isStandalonePWA] = usePWA();

    // A TV app is installed too: "This device", not "This browser".
    return isTV || platform.shell.active || isIOSPWA || isStandalonePWA;
};

export default useInstalled;
