// Loads the voice notes, trims leading/trailing silence, normalizes volume
// and plays them through the Web Audio API.

const SILENCE_THRESHOLD_RATIO = 0.08;
const DROP_SILENCE_THRESHOLD_RATIO = 0.25;
const EDGE_PADDING_SECONDS = 0.03;
const FADE_SECONDS = 0.01;
const TARGET_PEAK = 0.9;

const MUTED_KEY = 'pula-giu-giu:muted';

const audioContext = new AudioContext();
const masterGain = audioContext.createGain();
const soundBuffers = {};

const isMuted = () => localStorage.getItem(MUTED_KEY) === 'true';

const applyMute = () => {
    masterGain.gain.value = isMuted() ? 0 : 1;
};

const setMuted = (muted) => {
    localStorage.setItem(MUTED_KEY, String(muted));
    applyMute();
};

masterGain.connect(audioContext.destination);
applyMute();

const findPeak = (samples) => {
    let peak = 0;

    for (const sample of samples) {
        peak = Math.max(peak, Math.abs(sample));
    }

    return peak;
};

const findSoundBounds = (samples, threshold, padding) => {
    let start = 0;
    while (start < samples.length && Math.abs(samples[start]) < threshold) {
        start += 1;
    }

    let end = samples.length - 1;
    while (end > start && Math.abs(samples[end]) < threshold) {
        end -= 1;
    }

    return {
        start: Math.max(0, start - padding),
        end: Math.min(samples.length, end + padding),
    };
};

const applyFades = (samples, fadeLength) => {
    const length = Math.min(fadeLength, Math.floor(samples.length / 2));

    for (let i = 0; i < length; i += 1) {
        const factor = i / length;
        samples[i] *= factor;
        samples[samples.length - 1 - i] *= factor;
    }
};

const cleanUpBuffer = (buffer, silenceThresholdRatio) => {
    const samples = buffer.getChannelData(0);
    const peak = findPeak(samples);

    if (peak === 0) {
        return buffer;
    }

    const padding = Math.round(EDGE_PADDING_SECONDS * buffer.sampleRate);
    const { start, end } = findSoundBounds(samples, peak * silenceThresholdRatio, padding);
    const gain = TARGET_PEAK / peak;

    const cleaned = audioContext.createBuffer(1, end - start, buffer.sampleRate);
    const output = cleaned.getChannelData(0);

    for (let i = 0; i < output.length; i += 1) {
        output[i] = samples[start + i] * gain;
    }

    applyFades(output, Math.round(FADE_SECONDS * buffer.sampleRate));
    return cleaned;
};

const loadSound = async (name, url, silenceThresholdRatio = SILENCE_THRESHOLD_RATIO) => {
    try {
        const response = await fetch(url);
        const decoded = await audioContext.decodeAudioData(await response.arrayBuffer());
        soundBuffers[name] = cleanUpBuffer(decoded, silenceThresholdRatio);
    } catch (error) {
        console.warn(`Could not load sound "${name}" from ${url}`, error);
    }
};

// Browsers only start audio after a user gesture; call this from input handlers.
const unlockAudio = () => {
    if (audioContext.state !== 'suspended') {
        return;
    }

    audioContext.resume();
};

const playSound = (name) => {
    const buffer = soundBuffers[name];

    if (!buffer) {
        return;
    }

    const source = audioContext.createBufferSource();
    source.buffer = buffer;
    source.connect(masterGain);
    source.start();
};

const playRandomSound = (names) => {
    const index = Math.floor(Math.random() * names.length);
    playSound(names[index]);
};

// The drop note has low background noise before the hit; trim it harder.
loadSound('drop', 'audio/drop.ogg', DROP_SILENCE_THRESHOLD_RATIO);
loadSound('defeat-1', 'audio/defeat-1.ogg');
loadSound('defeat-2', 'audio/defeat-2.ogg');
