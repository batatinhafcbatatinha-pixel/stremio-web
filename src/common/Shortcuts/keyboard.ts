import { name } from 'stremio/common/Platform/device';

const PRIMARY_MODIFIER = ['macos', 'ios', 'visionos'].includes(name) ? 'Meta' : 'Ctrl';

const KEY_CODE_MAP: Record<number, string> = {
    8: 'Backspace',
    27: 'Escape',
    32: 'Space',
    37: 'ArrowLeft',
    38: 'ArrowUp',
    39: 'ArrowRight',
    40: 'ArrowDown',
    107: '+',
    109: '-',
    122: 'F11',
    187: '=',
    189: '-',
    191: '/',
    219: '[',
    221: ']',
};

const KEY_MAP: Record<string, string> = {
    ' ': 'Space',
    Spacebar: 'Space',
    Esc: 'Escape',
    Left: 'ArrowLeft',
    Up: 'ArrowUp',
    Right: 'ArrowRight',
    Down: 'ArrowDown',
};

const keyFromKeyCode = (keyCode: number) => {
    if (KEY_CODE_MAP[keyCode]) {
        return KEY_CODE_MAP[keyCode];
    }

    if (keyCode >= 48 && keyCode <= 57) {
        return String.fromCharCode(keyCode);
    }

    if (keyCode >= 65 && keyCode <= 90) {
        return String.fromCharCode(keyCode);
    }

    if (keyCode >= 96 && keyCode <= 105) {
        return String(keyCode - 96);
    }

    return null;
};

// TV remotes (Tizen, webOS): fast forward / rewind behave like the arrow keys,
// so they seek with the preview and release the same way.
const REMOTE_KEY_MAP: Record<string, string> = {
    MediaFastForward: 'ArrowRight',
    MediaRewind: 'ArrowLeft',
};

const REMOTE_KEY_CODE_MAP: Record<number, string> = {
    412: 'ArrowLeft',
    417: 'ArrowRight',
};

const remoteKey = ({ key, keyCode, which }: KeyboardEvent): string | null => {
    return REMOTE_KEY_MAP[key] ?? REMOTE_KEY_CODE_MAP[keyCode || which] ?? null;
};

const normalizeKeyboardKey = ({ key, keyCode, which }: KeyboardEvent) => {
    const mappedKey = KEY_MAP[key] ?? key;
    if (mappedKey && mappedKey !== 'Unidentified') {
        return mappedKey.length === 1 ? mappedKey.toUpperCase() : mappedKey;
    }

    return keyFromKeyCode(keyCode || which) ?? mappedKey;
};

const getKeyboardShortcutKey = (event: KeyboardEvent) => {
    const remote = remoteKey(event);
    if (remote !== null) {
        return remote;
    }

    return event.code && event.code !== 'Unidentified' ? event.code : normalizeKeyboardKey(event);
};

const getKeyboardShortcutKeys = (event: KeyboardEvent) => {
    const remote = remoteKey(event);
    if (remote !== null) {
        return [remote];
    }

    const normalizedKey = normalizeKeyboardKey(event);
    const code = event.code !== 'Unidentified' ? event.code : '';
    return code && code !== normalizedKey ? [code, normalizedKey] : [normalizedKey];
};

export {
    PRIMARY_MODIFIER,
    getKeyboardShortcutKey,
    getKeyboardShortcutKeys,
};
