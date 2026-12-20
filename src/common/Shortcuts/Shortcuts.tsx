import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { PRIMARY_MODIFIER, getKeyboardShortcutKey, getKeyboardShortcutKeys } from './keyboard';
import shortcuts from './shortcuts.json';
import { applyCustomShortcuts, loadCustomShortcuts, saveCustomShortcuts, setCustomCombo } from './customShortcuts';

type CustomShortcuts = Record<string, Record<number, string[]>>;

export type ShortcutName = string;
export type ShortcutListener = (combo: number, key: string, repeat: boolean, id: string) => void;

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
const ZOOM_KEY_ALIASES: Record<string, string> = {
    '=': '+',
    Equal: '+',
    NumpadAdd: '+',
    Minus: '-',
    NumpadSubtract: '-',
    Digit0: '0',
    Numpad0: '0',
};

// The user's combos (customShortcuts) replace the defaults.
type Binding = { name: string, combo: number, keys: string[], ctrl: boolean, meta: boolean, shift: boolean };

const toBindings = (list: { name: string, combos: string[][] }[]): Binding[] => list.flatMap(({ name, combos }) => {
    return combos.map((keys, combo) => ({
        name,
        combo,
        keys: keys.filter((key) => !['Mod', 'Ctrl', 'Shift'].includes(key)),
        ctrl: keys.includes('Ctrl') || (keys.includes('Mod') && PRIMARY_MODIFIER === 'Ctrl'),
        meta: keys.includes('Mod') && PRIMARY_MODIFIER === 'Meta',
        shift: keys.includes('Shift'),
    }));
});

const resolveShortcut = (event: KeyboardEvent, inputFocused: boolean, bindings: Binding[]) => {
    const [character, fallback] = getKeyboardShortcutKeys(event);
    const findBinding = (key: string, allowShift = false) => bindings.find(({ name, keys, ctrl, meta, shift }) => {
        const zoom = name === 'interfaceScale';
        if (inputFocused && !zoom) return false;
        if (ctrl !== event.ctrlKey || meta !== event.metaKey) return false;

        const zoomAllowsShift = zoom && (keys.includes('+') || keys.includes('0'));
        if (shift !== event.shiftKey && !allowShift && !zoomAllowsShift) return false;

        return keys.includes(key)
            || (zoom && keys.includes(ZOOM_KEY_ALIASES[key]))
            || (name === 'subtitlesSize' && key === '+' && keys.includes('='));
    });

    const symbol = ['=', '+', '-', '[', ']', '/'].includes(event.key);
    return findBinding(character, symbol) ?? findBinding(fallback);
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
    const bindings = useMemo(() => toBindings(flat), [flat]);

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
        if (event.isComposing || event.altKey || event.getModifierState('AltGraph')) return;
        const binding = resolveShortcut(event, isInputFocused(), bindings);
        if (!binding) return;

        const { name, combo, keys } = binding;
        // Consume repeats and limit hits too, otherwise the browser also zooms. Allow browser zoom reset.
        if (name === 'interfaceScale' && !keys.includes('0')) event.preventDefault();

        const { key, repeat } = event;
        const id = getKeyboardShortcutKey(event);
        if (repeat) {
            const now = Date.now();
            if (now - (lastRepeatTime.current.get(id) ?? 0) < REPEAT_THROTTLE_MS) return;
            lastRepeatTime.current.set(id, now);
        }

        listeners.current.get(name)?.forEach((listener) => listener(combo, key, repeat, id));
        onShortcut(name, combo, key);
    }, [onShortcut, bindings]);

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
