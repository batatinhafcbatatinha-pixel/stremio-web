import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { PRIMARY_MODIFIER, getKeyboardShortcutKey, getKeyboardShortcutKeys } from './keyboard';
import shortcuts from './shortcuts.json';
import { applyCustomShortcuts, loadCustomShortcuts, saveCustomShortcuts, setCustomCombo } from './customShortcuts';

type CustomShortcuts = Record<string, Record<number, string[]>>;

export type ShortcutName = string;
export type ShortcutListener = (combo: number, key: string, repeat: boolean) => void;

interface ShortcutsContext {
    grouped: ShortcutGroup[],
    defaults: ShortcutGroup[],
    custom: CustomShortcuts,
    setCombo: (name: ShortcutName, index: number, keys: string[] | null) => void,
    resetCombos: () => void,
    on: (name: ShortcutName, listener: ShortcutListener) => void,
    off: (name: ShortcutName, listener: ShortcutListener) => void,
}

const ShortcutsContext = createContext<ShortcutsContext>({} as ShortcutsContext);

type Props = {
    children: JSX.Element,
    onShortcut: (name: ShortcutName, combo: number, key: string) => void,
};

const REPEAT_THROTTLE_MS = 130;
const ZOOM_KEY_ALIASES: Record<string, string[]> = {
    '+': ['=', 'Equal', 'NumpadAdd'],
    '-': ['Minus', 'NumpadSubtract'],
    '0': ['Digit0', 'Numpad0'],
};

// Inputs that take typed keys; file, checkbox, range… do not.
const NON_TEXT_INPUTS = ['file', 'checkbox', 'radio', 'range', 'button', 'submit', 'reset', 'color', 'image', 'hidden'];

const isInputFocused = () => {
    const inputElements = ['INPUT', 'TEXTAREA', 'SELECT'];
    const activeElement = document.activeElement;

    if (activeElement instanceof HTMLInputElement && NON_TEXT_INPUTS.includes(activeElement.type)) return false;
    return activeElement instanceof HTMLElement &&
        (inputElements.includes(activeElement.tagName) || activeElement.isContentEditable);
};

const ShortcutsProvider = ({ children, onShortcut }: Props) => {
    const listeners = useRef<Map<ShortcutName, Set<ShortcutListener>>>(new Map());
    const lastRepeatTime = useRef<Map<string, number>>(new Map());
    const [custom, setCustom] = useState<CustomShortcuts>(loadCustomShortcuts);
    const grouped = useMemo(() => applyCustomShortcuts(shortcuts, custom), [custom]);
    const flat = useMemo(() => grouped.map(({ shortcuts }) => shortcuts).flat(), [grouped]);

    const setCombo = useCallback((name: ShortcutName, index: number, keys: string[] | null) => {
        setCustom((current) => {
            const next = setCustomCombo(current, shortcuts, name, index, keys);
            saveCustomShortcuts(next);
            return next;
        });
    }, []);

    const resetCombos = useCallback(() => {
        saveCustomShortcuts({});
        setCustom({});
    }, []);

    const onKeyDown = useCallback((event: KeyboardEvent) => {
        const { ctrlKey, shiftKey, altKey, metaKey, key, repeat } = event;
        if (event.isComposing) return;
        const inputFocused = isInputFocused();

        const shortcutKeys = getKeyboardShortcutKeys(event);
        const repeatKey = getKeyboardShortcutKey(event);
        const now = Date.now();
        const throttled = repeat && now - (lastRepeatTime.current.get(repeatKey) ?? 0) < REPEAT_THROTTLE_MS;
        if (repeat && !throttled) lastRepeatTime.current.set(repeatKey, now);

        flat.forEach(({ name, combos }) => combos.forEach((keys) => {
            const interfaceScale = name === 'interfaceScale';
            if (inputFocused && !interfaceScale) return;

            const primary = keys.includes('Mod');
            const modifiers = ((keys.includes('Ctrl') || (primary && PRIMARY_MODIFIER === 'Ctrl')) === ctrlKey)
                && ((primary && PRIMARY_MODIFIER === 'Meta') === metaKey)
                && (keys.includes('Shift') === shiftKey || (interfaceScale && (keys.includes('+') || keys.includes('0'))))
                && !altKey
                && !event.getModifierState('AltGraph');
            const keyMatched = keys.some((shortcutKey) => (
                shortcutKey !== 'Ctrl'
                && shortcutKey !== 'Shift'
                && shortcutKey !== 'Mod'
                && (shortcutKeys.includes(shortcutKey) || (interfaceScale && ZOOM_KEY_ALIASES[shortcutKey]?.some((alias) => shortcutKeys.includes(alias))))
            ));

            if (modifiers && keyMatched) {
                // Consume repeats and limit hits too, otherwise the browser also zooms. Allow browser zoom reset.
                if (interfaceScale && !keys.includes('0')) event.preventDefault();
                if (throttled) return;
                const combo = combos.indexOf(keys);
                listeners.current.get(name)?.forEach((listener) => listener(combo, key, repeat));

                onShortcut(name as ShortcutName, combo, key);
            }
        }));
    }, [onShortcut, flat]);

    const on = useCallback((name: ShortcutName, listener: ShortcutListener) => {
        !listeners.current.has(name) && listeners.current.set(name, new Set());
        listeners.current.get(name)!.add(listener);
    }, []);

    const off = useCallback((name: ShortcutName, listener: ShortcutListener) => {
        listeners.current.get(name)?.delete(listener);
    }, []);

    const value = useMemo(() => ({ grouped, defaults: shortcuts, custom, setCombo, resetCombos, on, off }), [grouped, custom, setCombo, resetCombos, on, off]);

    useEffect(() => {
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, [onKeyDown]);

    return (
        <ShortcutsContext.Provider value={value}>
            {children}
        </ShortcutsContext.Provider>
    );
};

const useShortcuts = () => {
    return useContext(ShortcutsContext);
};

const noop = () => undefined;

// A part of the page whose shortcuts must not fire (the player shrunk to the
// mini player while another screen is in use): its listeners are not added.
const ShortcutsMuted = ({ muted, children }: { muted: boolean, children: React.ReactNode }) => {
    const parent = useContext(ShortcutsContext);
    const value = useMemo(() => muted ? { ...parent, on: noop, off: noop } : parent, [muted, parent]);
    return (
        <ShortcutsContext.Provider value={value}>
            {children}
        </ShortcutsContext.Provider>
    );
};

export {
    ShortcutsProvider,
    ShortcutsMuted,
    useShortcuts,
};
