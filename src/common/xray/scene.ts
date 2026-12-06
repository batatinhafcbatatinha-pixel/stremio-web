// Copyright (C) 2017-2026 Smart code 203358507

// "In this scene": the characters named in the dialogue of the last minutes,
// read from the subtitle being shown. Nothing looks at the picture: a name
// said is a good sign the person is around, and costs nothing.

export type Cue = { start: number, end: number, text: string }; // seconds

const timeOf = (value: string) => {
    const match = /(?:(\d+):)?(\d{1,2}):(\d{2})[,.](\d{1,3})/.exec(value);
    if (!match) return null;
    return Number(match[1] ?? 0) * 3600 + Number(match[2]) * 60 + Number(match[3]) + Number(match[4].padEnd(3, '0')) / 1000;
};

// SRT and WebVTT (the formats the subtitle addons serve).
export const parseCues = (source: string): Cue[] => {
    const cues: Cue[] = [];
    source.replace(/\r\n?/g, '\n').split(/\n{2,}/).forEach((block) => {
        const lines = block.split('\n');
        const timing = lines.findIndex((line) => line.includes('-->'));
        if (timing === -1) return;
        const [from, to] = lines[timing].split('-->');
        const start = timeOf(from);
        const end = timeOf(to);
        if (start === null || end === null) return;
        const text = lines.slice(timing + 1).join(' ')
            .replace(/<[^>]*>/g, '')
            .replace(/\{[^}]*\}/g, '')
            .trim();
        if (text.length > 0) cues.push({ start, end, text });
    });
    return cues;
};

// Words that show up in character names but are not names.
const NOT_NAMES = new Set([
    'the', 'and', 'mr', 'mrs', 'ms', 'miss', 'dr', 'doctor', 'agent', 'officer', 'detective', 'captain', 'sir', 'lady', 'lord',
    'young', 'old', 'little', 'big', 'self', 'himself', 'herself', 'themselves', 'voice', 'narrator', 'uncredited', 'jr', 'sr',
    'man', 'woman', 'boy', 'girl', 'guy', 'kid', 'mom', 'dad', 'father', 'mother', 'brother', 'sister', 'king', 'queen',
]);

// The words of a character name worth looking for ("Walter 'Walt' White" ->
// Walter, Walt, White).
export const nameWords = (character: string) => Array.from(new Set(
    character
        .split(/[\s"'“”‘’()/,.-]+/)
        .filter((word) => word.length >= 3 && /^\p{Lu}/u.test(word) && !NOT_NAMES.has(word.toLowerCase()))
));

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Indexes of the characters named between `time - window` and `time`
// (seconds), most recent first.
export const namedInScene = (cues: Cue[], time: number, characters: (string | null)[], windowSeconds = 180): number[] => {
    const recent = cues.filter((cue) => cue.start <= time && cue.end >= time - windowSeconds);
    if (recent.length === 0) return [];
    const lastSeen = new Map<number, number>();
    characters.forEach((character, index) => {
        if (!character) return;
        const words = nameWords(character);
        if (words.length === 0) return;
        // Capitalised, whole word: "White" the name, not "white" the colour.
        const pattern = new RegExp(`(^|[^\\p{L}])(${words.map(escape).join('|')})(?![\\p{L}])`, 'u');
        recent.forEach((cue) => {
            if (pattern.test(cue.text)) lastSeen.set(index, Math.max(lastSeen.get(index) ?? 0, cue.start));
        });
    });
    return Array.from(lastSeen.entries()).sort((a, b) => b[1] - a[1]).map(([index]) => index);
};
