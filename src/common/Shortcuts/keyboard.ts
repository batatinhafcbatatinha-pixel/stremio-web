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
    188: ',',
    190: '.',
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

const SYMBOL_CODES: Record<string, string> = {
    Minus: '-',
    Equal: '=',
    BracketLeft: '[',
    BracketRight: ']',
    Slash: '/',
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

// TV remotes (Tizen, webOS) reuse the keyboard shortcuts:
// - fast forward / rewind behave like the arrow keys (seek with preview);
// - Back = Escape (closes menus, then leaves the player);
// - play/pause = Space; colors: red = subtitles, green = audio,
//   yellow = quick menu, blue = statistics; Info = details.
const REMOTE_KEY_MAP: Record<string, string> = {
    MediaFastForward: 'ArrowRight',
    MediaRewind: 'ArrowLeft',
    MediaPlayPause: 'Space',
    XF86Back: 'Escape',
    GoBack: 'Escape',
    BrowserBack: 'Escape',
    ColorF0Red: 'S',
    ColorF1Green: 'A',
    ColorF2Yellow: 'Q',
    ColorF3Blue: 'D',
    Info: 'I',
};

const REMOTE_KEY_CODE_MAP: Record<number, string> = {
    412: 'ArrowLeft', // Tizen MediaRewind
    417: 'ArrowRight', // Tizen MediaFastForward
    10252: 'Space', // Tizen MediaPlayPause
    10009: 'Escape', // Tizen Back
    461: 'Escape', // webOS Back
    403: 'S', // red
    404: 'A', // green
    405: 'Q', // yellow
    406: 'D', // blue
    457: 'I', // Info
};

// Keys the player handles directly (no keyboard equivalent).
const REMOTE_ACTION_KEYS: Record<string, string> = {
    MediaPlay: 'play',
    MediaPause: 'pause',
    MediaStop: 'stop',
    MediaTrackNext: 'next',
    MediaTrackPrevious: 'previous',
    ChannelUp: 'next',
    ChannelDown: 'previous',
};

const REMOTE_ACTION_KEY_CODES: Record<number, string> = {
    415: 'play',
    19: 'pause',
    413: 'stop',
    427: 'next', // channel up
    428: 'previous', // channel down
};

const getRemoteAction = ({ key, keyCode, which }: KeyboardEvent): string | null => {
    return REMOTE_ACTION_KEYS[key] ?? REMOTE_ACTION_KEY_CODES[keyCode || which] ?? null;
};

const isRemoteBack = ({ key, keyCode, which }: KeyboardEvent): boolean => {
    return REMOTE_KEY_MAP[key] === 'Escape' || [10009, 461].includes(keyCode || which);
};

// Keys an app on Tizen must register to receive (the rest go to the TV).
const TIZEN_REMOTE_KEYS = [
    'MediaPlayPause', 'MediaPlay', 'MediaPause', 'MediaStop', 'MediaFastForward', 'MediaRewind',
    'ColorF0Red', 'ColorF1Green', 'ColorF2Yellow', 'ColorF3Blue', 'Info', 'ChannelUp', 'ChannelDown',
    '0', '1', '2', '3', '4', '5', '6', '7', '8', '9',
];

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

const getKeyboardShortcutKeys = (event: KeyboardEvent): [key: string, fallback: string] => {
    const remote = remoteKey(event);
    if (remote !== null) {
        return [remote, remote];
    }

    const { key, code } = event;
    const nonAscii = key?.length === 1 && key.charCodeAt(0) > 127;
    const normalizedKey = normalizeKeyboardKey(event);

    // Some layouts (e.g. Hebrew) swap the bracket characters, so use the physical bracket key.
    if ((code === 'BracketLeft' || code === 'BracketRight') && (normalizedKey === '[' || normalizedKey === ']')) {
        return [SYMBOL_CODES[code], code];
    }

    if (!nonAscii) {
        return [normalizedKey, code];
    }

    if (/^Key[A-Z]$/.test(code) && !/^\p{Script=Latin}$/u.test(key)) {
        return [normalizedKey, code.slice(3)];
    }

    return [normalizedKey, SYMBOL_CODES[code] ?? code];
};

export {
    PRIMARY_MODIFIER,
    TIZEN_REMOTE_KEYS,
    getRemoteAction,
    isRemoteBack,
    getKeyboardShortcutKey,
    getKeyboardShortcutKeys,
};
