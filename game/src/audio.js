// Soft sound only, made with the Web Audio API: a low two-note pad that
// hums under the puzzle, a gentle chime when a star settles, and a slow
// swell that follows the breathing cue. No audio files, no network.
// Sound starts on the player's first key or click, never before.
export function createAudio() {
  let context = null;
  let padGain = null;
  let breathGain = null;
  let started = false;

  function ensure() {
    if (context) return true;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return false;
    context = new AudioContext();
    const master = context.createGain();
    master.gain.value = 0.9;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 620;
    filter.connect(master);
    master.connect(context.destination);

    padGain = context.createGain();
    padGain.gain.value = 0;
    padGain.connect(filter);
    for (const [frequency, level] of [[110, 0.5], [164.81, 0.3], [220, 0.16]]) {
      const voice = context.createOscillator();
      voice.type = 'sine';
      voice.frequency.value = frequency;
      const voiceGain = context.createGain();
      voiceGain.gain.value = level;
      voice.connect(voiceGain);
      voiceGain.connect(padGain);
      voice.start();
    }
    // A slow swell, five seconds a side, that the breathing cue rides on.
    breathGain = context.createGain();
    breathGain.gain.value = 0;
    breathGain.connect(filter);
    const breathVoice = context.createOscillator();
    breathVoice.type = 'sine';
    breathVoice.frequency.value = 261.63;
    const breathVoiceGain = context.createGain();
    breathVoiceGain.gain.value = 0.22;
    breathVoice.connect(breathVoiceGain);
    breathVoiceGain.connect(breathGain);
    breathVoice.start();
    return true;
  }

  function start() {
    if (!ensure()) return;
    if (context.state === 'suspended') void context.resume();
    if (started) return;
    started = true;
    padGain.gain.setTargetAtTime(0.5, context.currentTime, 1.5);
  }

  /** The pad quiets gradually as the night deepens (volume 0..1). */
  function setQuiet(volume) {
    if (!context || !padGain) return;
    padGain.gain.setTargetAtTime(volume, context.currentTime, 1.2);
  }

  /** One soft chime when a star settles. */
  function chime() {
    if (!context) return;
    const now = context.currentTime;
    for (const [frequency, delay] of [[880, 0], [1318.5, 0.12]]) {
      const voice = context.createOscillator();
      voice.type = 'sine';
      voice.frequency.value = frequency;
      const gain = context.createGain();
      gain.gain.setValueAtTime(0.0001, now + delay);
      gain.gain.exponentialRampToValueAtTime(0.12, now + delay + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + 1.4);
      voice.connect(gain);
      gain.connect(context.destination);
      voice.start(now + delay);
      voice.stop(now + delay + 1.5);
    }
  }

  /** Follow the breathing cue: swell in, fade out, as gently as the breath. */
  function setBreath(breathingIn, phase) {
    if (!context || !breathGain) return;
    const level = breathingIn ? 0.1 + 0.25 * phase : 0.35 - 0.25 * phase;
    breathGain.gain.setTargetAtTime(level, context.currentTime, 0.4);
  }

  function stopBreath() {
    if (!context || !breathGain) return;
    breathGain.gain.setTargetAtTime(0, context.currentTime, 0.8);
  }

  return { start, setQuiet, chime, setBreath, stopBreath };
}
