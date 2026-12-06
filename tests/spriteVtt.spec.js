const { parseSpriteVtt, cueAt } = require('../src/routes/Player/ControlBar/SeekBar/spriteVtt');

describe('sprite sheet index (WebVTT)', () => {
    const text = 'WEBVTT\n\n00:00:00.000 --> 00:00:10.000\n0.jpg#xywh=0,0,160,90\n\n00:00:10.000 --> 00:00:20.000\n0.jpg#xywh=160,0,160,90\n\n01:00:00.000 --> 01:00:05.500\n1.jpg#xywh=0,90,160,90\n';
    const cues = parseSpriteVtt(text);

    it('reads the cues', () => {
        expect(cues).toHaveLength(3);
        expect(cues[2]).toEqual({ start: 3600, end: 3605.5, sheet: '1.jpg', x: 0, y: 90, w: 160, h: 90 });
    });

    it('finds the cue of a time', () => {
        expect(cueAt(cues, 12).x).toBe(160);
        expect(cueAt(cues, 3602).sheet).toBe('1.jpg');
        expect(cueAt(cues, 30)).toBeNull();
    });
});
