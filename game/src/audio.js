// GHOSTHANDS — sound: every effect is synthesised with WebAudio, no audio files.
// Clicks have weight, locks thunk, the music box plays its eight notes, and the
// ghost-hands shimmer. Audio starts on the first user gesture, as browsers require.

/** Create the audio engine. All methods are safe no-ops until `unlock()` runs. */
export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;

  /** Start the AudioContext inside a user gesture. */
  function unlock() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
  }

  /** One oscillator note with a soft envelope. */
  function tone(freq, { type = 'sine', at = 0, dur = 0.15, gain = 0.2, glideTo = null } = {}) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime + at;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (glideTo) osc.frequency.exponentialRampToValueAtTime(glideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(master);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }

  /** A short filtered noise burst: the weight in clicks and thunks. */
  function noise({ at = 0, dur = 0.06, gain = 0.15, freq = 1800 } = {}) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime + at;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource(); src.buffer = buffer;
    const filter = ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = freq;
    const g = ctx.createGain(); g.gain.value = gain;
    src.connect(filter); filter.connect(g); g.connect(master);
    src.start(t0);
  }

  const MELODY = [659.25, 783.99, 880.0, 783.99, 659.25, 587.33, 523.25, 659.25]; // E5 G5 A5 G5 E5 D5 C5 E5
  const MELODY_MINOR = [440.0, 523.25, 493.88, 440.0, 392.0, 349.23, 329.63, 440.0];

  /** Play a named effect. Unknown names are ignored. */
  function play(name) {
    if (!ctx || muted) return;
    switch (name) {
      case 'click': noise({ dur: 0.04, gain: 0.12, freq: 2400 }); tone(320, { type: 'triangle', dur: 0.05, gain: 0.06 }); break;
      case 'pickup': tone(523.25, { dur: 0.12, gain: 0.14 }); tone(783.99, { at: 0.07, dur: 0.16, gain: 0.14 }); break;
      case 'open': noise({ dur: 0.12, gain: 0.1, freq: 700 }); tone(196, { type: 'triangle', dur: 0.18, gain: 0.1, glideTo: 147 }); break;
      case 'unlock': noise({ dur: 0.08, gain: 0.22, freq: 500 }); tone(130.81, { type: 'square', dur: 0.1, gain: 0.08 }); tone(659.25, { at: 0.09, dur: 0.2, gain: 0.13 }); tone(987.77, { at: 0.16, dur: 0.28, gain: 0.11 }); break;
      case 'beep': tone(880, { type: 'square', dur: 0.07, gain: 0.07 }); break;
      case 'tick': noise({ dur: 0.03, gain: 0.14, freq: 3200 }); tone(1244, { type: 'triangle', dur: 0.04, gain: 0.05 }); break;
      case 'fail': tone(220, { type: 'sawtooth', dur: 0.16, gain: 0.07, glideTo: 164 }); break;
      case 'clue': tone(1046.5, { dur: 0.14, gain: 0.1 }); tone(1567.98, { at: 0.06, dur: 0.2, gain: 0.08 }); break;
      case 'secret': [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, { at: i * 0.06, dur: 0.22, gain: 0.09 })); break;
      case 'combine': tone(440, { dur: 0.3, gain: 0.1 }); tone(440 * 1.005, { dur: 0.3, gain: 0.08 }); tone(880, { at: 0.1, dur: 0.25, gain: 0.09 }); break;
      case 'ghost': tone(1174.66, { dur: 0.5, gain: 0.07, glideTo: 1760 }); tone(587.33, { dur: 0.5, gain: 0.05, glideTo: 880 }); break;
      case 'hint': tone(739.99, { dur: 0.18, gain: 0.08 }); tone(554.37, { at: 0.1, dur: 0.24, gain: 0.08 }); break;
      case 'piano': [130.81, 196.0, 261.63, 329.63].forEach((f, i) => tone(f, { type: 'triangle', at: i * 0.02, dur: 1.1, gain: 0.09 })); break;
      case 'musicbox': MELODY.forEach((f, i) => { tone(f, { at: i * 0.16, dur: 0.5, gain: 0.12 }); tone(f * 2, { at: i * 0.16, dur: 0.2, gain: 0.03 }); }); break;
      case 'musicbox2': MELODY_MINOR.forEach((f, i) => { tone(f, { at: i * 0.22, dur: 0.6, gain: 0.11 }); tone(f * 2, { at: i * 0.22, dur: 0.25, gain: 0.025 }); }); break;
      case 'escape': [261.63, 329.63, 392.0, 523.25, 659.25, 783.99].forEach((f, i) => tone(f, { type: 'triangle', at: i * 0.11, dur: 0.7, gain: 0.11 })); noise({ at: 0.1, dur: 0.8, gain: 0.04, freq: 900 }); break;
      default: break;
    }
  }

  /** Toggle mute; returns the new muted state. */
  function toggleMute() { muted = !muted; return muted; }

  return { unlock, play, toggleMute, isMuted: () => muted };
}
