// Where people speak in 16 kHz mono samples, by the model stremio-tv uses
// (Silero VAD v6, MIT): loudness takes film music for speech.
const { createVoiceModel } = require('./model');
const { speechBins } = require('./speechRuns');

const RATE = 16000;
// Heard a few seconds at a time, so the player keeps drawing.
const STEP = RATE * 4;

let voiceModel = null;
const loadModel = () => {
    if (voiceModel === null) {
        voiceModel = fetch(require('./silero-v6.f16'))
            .then((response) => {
                if (!response.ok) throw new Error(`voice model: ${response.status}`);
                return response.arrayBuffer();
            })
            .then(createVoiceModel);
        voiceModel.catch(() => {
            voiceModel = null;
        });
    }
    return voiceModel;
};

// One recording at a time: the model keeps its state between steps.
let turn = Promise.resolve();
const hear = async (samples) => {
    const advance = (await loadModel()).listen(samples);
    let chances = null;
    for (let ready = STEP; chances === null; ready += STEP) {
        const heard = advance(ready);
        if (ready >= samples.length) chances = heard;
        else await new Promise((resolve) => setTimeout(resolve, 0));
    }
    return speechBins(chances, samples.length);
};
const detectVoice = (samples) => {
    const result = turn.then(() => hear(samples));
    turn = result.catch(() => undefined);
    return result;
};

module.exports = { detectVoice };
