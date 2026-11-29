// Ember Clash — all sound is synthesised with WebAudio: no audio files.
// Short effects (hits, blocks, whooshes, bells) plus a quiet bass-and-hat
// loop under the fight. Audio starts only after a user gesture.

/** Create the audio engine. Call `unlock()` from a gesture handler. */
export function createAudio() {
  let ctx = null;
  let master = null;
  let musicGain = null;
  let muted = false;
  let musicTimer = null;
  let step = 0;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext ?? window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
      musicGain = ctx.createGain();
      musicGain.gain.value = 0.16;
      musicGain.connect(master);
    } catch {
      return false;
    }
    return true;
  }

  function unlock() {
    if (!ensure()) return;
    if (ctx.state === 'suspended') void ctx.resume();
    startMusic();
  }

  function setMuted(value) {
    muted = value;
    if (master) master.gain.value = muted ? 0 : 0.5;
    return muted;
  }
  function isMuted() {
    return muted;
  }

  /** A short oscillator blip with a pitch slide and an exponential fade. */
  function tone(freqFrom, freqTo, dur, type, vol, when = 0) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freqFrom), t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  /** Filtered noise burst: the thud / whoosh / clink body of a hit. */
  function noise(dur, filterFreq, vol, type = 'lowpass', when = 0) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime + when;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t0);
  }

  const sfx = {
    punch() { noise(0.09, 900, 0.5); tone(180, 70, 0.1, 'sine', 0.5); },
    kick() { noise(0.14, 500, 0.6); tone(120, 45, 0.16, 'sine', 0.6); },
    block() { tone(1400, 900, 0.06, 'square', 0.16); noise(0.05, 4000, 0.2, 'highpass'); },
    whiff() { noise(0.12, 1800, 0.14, 'bandpass'); },
    jump() { tone(280, 520, 0.12, 'sine', 0.12); },
    land() { noise(0.06, 400, 0.25); },
    special() { noise(0.35, 2400, 0.35, 'bandpass'); tone(700, 1400, 0.3, 'sawtooth', 0.12); },
    hitSpecial() { noise(0.2, 1200, 0.55); tone(220, 60, 0.22, 'sawtooth', 0.35); },
    ko() { noise(0.5, 300, 0.8); tone(90, 28, 0.55, 'sine', 0.8); tone(55, 30, 0.7, 'triangle', 0.5, 0.05); },
    bell() { tone(1180, 1170, 0.5, 'sine', 0.3); tone(1770, 1760, 0.4, 'sine', 0.14); },
    select() { tone(660, 660, 0.07, 'square', 0.18); tone(990, 990, 0.09, 'square', 0.18, 0.07); },
    confirm() { tone(520, 780, 0.12, 'square', 0.2); },
    roundWin() { tone(523, 523, 0.14, 'triangle', 0.25); tone(659, 659, 0.14, 'triangle', 0.25, 0.13); tone(784, 784, 0.26, 'triangle', 0.28, 0.26); },
  };

  /** A two-bar loop: a driving bass line with a hat tick, 132 bpm. */
  const BASS = [55, 0, 55, 0, 65.4, 0, 55, 0, 49, 0, 49, 0, 58.3, 0, 73.4, 0];
  function startMusic() {
    if (!ctx || musicTimer) return;
    const stepDur = 60 / 132 / 2;
    musicTimer = window.setInterval(() => {
      if (!ctx || muted) { step += 1; return; }
      const note = BASS[step % BASS.length];
      if (note) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = note;
        const t0 = ctx.currentTime;
        gain.gain.setValueAtTime(0.5, t0);
        gain.gain.exponentialRampToValueAtTime(0.001, t0 + stepDur * 1.8);
        osc.connect(gain);
        gain.connect(musicGain);
        osc.start(t0);
        osc.stop(t0 + stepDur * 2);
      }
      if (step % 2 === 0) {
        const len = Math.floor(ctx.sampleRate * 0.03);
        const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        const filter = ctx.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.value = 7000;
        const gain = ctx.createGain();
        gain.gain.value = 0.12;
        src.connect(filter);
        filter.connect(gain);
        gain.connect(musicGain);
        src.start();
      }
      step += 1;
    }, stepDur * 1000);
  }

  return { unlock, setMuted, isMuted, sfx, ensure };
}
