// Copyright (C) 2017-2026 Smart code 203358507

import { useEffect, useState, useSyncExternalStore } from 'react';
import { extensionHost, type ExtensionButton } from './host';
import { listExtensions, subscribeExtensions } from './store';

export * from './manifest';
export * from './store';
export { extensionHost, ExtensionHost } from './host';
export type { ExtensionButton, Providers } from './host';

export const useInstalledExtensions = () => useSyncExternalStore(subscribeExtensions, listExtensions);

export const useExtensionButtons = (): ExtensionButton[] => {
    const [buttons, setButtons] = useState(() => extensionHost.listButtons());
    useEffect(() => extensionHost.subscribeButtons(() => setButtons(extensionHost.listButtons())), []);
    return buttons;
};
