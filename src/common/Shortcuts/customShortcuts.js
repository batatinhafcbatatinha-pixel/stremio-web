// Copyright (C) 2017-2026 Smart code 203358507

// User key bindings: { [shortcutName]: { [comboIndex]: keys } }, kept in localStorage.
// The combo index keeps its meaning (e.g. seekForward 0 = long, 1 = short jump),
// so only the keys change.
// Shape: { [shortcutName]: { [comboIndex]: string[] } }.

const STORAGE_KEY = 'shortcuts.custom';
const MODIFIERS = ['Ctrl', 'Shift'];
// Multi-key ranges and the zoom combos have special matching.
const LOCKED = new Set(['interfaceScale', 'navigateTabs']);

const loadCustomShortcuts = () => {
    try {
        const value = JSON.parse(globalThis.localStorage?.getItem(STORAGE_KEY) ?? '{}');
        return value !== null && typeof value === 'object' ? value : {};
    } catch {
        return {};
    }
};

const saveCustomShortcuts = (custom) => {
    try {
        if (Object.keys(custom).length === 0) {
            globalThis.localStorage?.removeItem(STORAGE_KEY);
        } else {
            globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(custom));
        }
    } catch {
        // storage unavailable: bindings last for this session only
    }
};

const applyCustomShortcuts = (groups, custom) => groups.map((group) => ({
    ...group,
    shortcuts: group.shortcuts.map((shortcut) => {
        const overrides = custom[shortcut.name];
        if (!overrides || LOCKED.has(shortcut.name)) {
            return shortcut;
        }
        return {
            ...shortcut,
            combos: shortcut.combos.map((keys, index) => Array.isArray(overrides[index]) ? overrides[index] : keys),
        };
    }),
}));

const sameCombo = (a, b) => a.length === b.length && a.every((key) => b.includes(key));

// The shortcut already using these keys: same group, or a general shortcut (those work everywhere).
const findConflict = (groups, keys, name, index) => {
    const group = groups.find(({ shortcuts }) => shortcuts.some((shortcut) => shortcut.name === name));
    const candidates = group ? group.shortcuts.concat(groups.filter((other) => other.name === 'general' && other !== group).flatMap(({ shortcuts }) => shortcuts)) : [];
    return candidates.find((shortcut) => shortcut.combos.some((combo, comboIndex) => (
        !(shortcut.name === name && comboIndex === index) && sameCombo(combo, keys)
    ))) ?? null;
};

// Keys of a key press for a binding, or null for modifier-only / unsupported presses.
const comboFromEvent = (event, keys) => {
    if (event.altKey || ['Control', 'Shift', 'Alt', 'Meta', 'AltGraph', 'CapsLock', 'Tab'].includes(event.key)) {
        return null;
    }
    const key = keys[keys.length - 1];
    if (!key || key === 'Unidentified') {
        return null;
    }
    return [
        ...(event.ctrlKey ? ['Ctrl'] : []),
        ...(event.shiftKey ? ['Shift'] : []),
        key,
    ];
};

const setCustomCombo = (custom, defaults, name, index, keys) => {
    const next = { ...custom, [name]: { ...(custom[name] ?? {}) } };
    const original = defaults.flatMap(({ shortcuts }) => shortcuts).find((shortcut) => shortcut.name === name);
    if (keys === null || (original && original.combos[index] && sameCombo(original.combos[index], keys))) {
        delete next[name][index];
    } else {
        next[name][index] = keys;
    }
    if (Object.keys(next[name]).length === 0) {
        delete next[name];
    }
    return next;
};

module.exports = {
    MODIFIERS,
    LOCKED_SHORTCUTS: LOCKED,
    loadCustomShortcuts,
    saveCustomShortcuts,
    applyCustomShortcuts,
    findConflict,
    comboFromEvent,
    setCustomCombo,
};
