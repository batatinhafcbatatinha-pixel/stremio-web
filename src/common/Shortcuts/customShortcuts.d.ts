type CustomShortcuts = Record<string, Record<number, string[]>>;

export declare const MODIFIERS: string[];
export declare const LOCKED_SHORTCUTS: Set<string>;
export declare const loadCustomShortcuts: () => CustomShortcuts;
export declare const saveCustomShortcuts: (custom: CustomShortcuts) => void;
export declare const applyCustomShortcuts: (groups: ShortcutGroup[], custom: CustomShortcuts) => ShortcutGroup[];
export declare const findConflict: (groups: ShortcutGroup[], keys: string[], name: string, index: number) => Shortcut | null;
export declare const comboFromEvent: (event: KeyboardEvent, keys: string[]) => string[] | null;
export declare const setCustomCombo: (custom: CustomShortcuts, defaults: ShortcutGroup[], name: string, index: number, keys: string[] | null) => CustomShortcuts;
