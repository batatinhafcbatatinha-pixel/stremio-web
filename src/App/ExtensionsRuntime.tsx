// Copyright (C) 2017-2026 Smart code 203358507

import { useEffect } from 'react';
import { useToast } from 'stremio/common';
import { extensionHost } from 'stremio/common/extensions';

// Starts the installed Stremio Extensions (each in its own isolated frame) and
// gives them the app-wide parts of the API.
const ExtensionsRuntime = () => {
    const toast = useToast();
    useEffect(() => {
        extensionHost.start();
        return () => extensionHost.stop();
    }, []);
    useEffect(() => extensionHost.provide('ui', {
        toast: (title, message, extensionName) => toast.show({
            type: 'info',
            title: title || extensionName,
            message: message ? `${message} — ${extensionName}` : extensionName,
            timeout: 4000,
        }),
    }), [toast]);
    return null;
};

export default ExtensionsRuntime;
