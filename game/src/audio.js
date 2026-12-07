// All sound is synthesised with WebAudio: no audio files ship with the game.
// A kick is a low thump, a whistle is two piercing tones, a goal is a swell of
// filtered noise (the crowd) under a rising chord, a click is a short blip.
export function createAudio() {
  let ctx = null;
  let muted = false;
  let cheerNodes = null;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, gain, when = 0) {
    const ac = ensure();
    if (!ac || muted) return;
    const t = ac.currentTime + when;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g).connect(ac.destination);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  function noiseBurst(dur, filterFreq, gain, when = 0) {
    const ac = ensure();
    if (!ac || muted) return;
    const t = ac.currentTime + when;
    const len = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ac.createBufferSource();
    src.buffer = buf;
    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = 0.7;
    const g = ac.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter).connect(g).connect(ac.destination);
    src.start(t);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      if (muted && cheerNodes) {
        try { cheerNodes.stop(); } catch { /* already stopped */ }
        cheerNodes = null;
      }
      return muted;
    },
    isMuted() {
      return muted;
    },
    kick(power = 1) {
      tone(140, 0.09, 'sine', 0.25 * power);
      noiseBurst(0.06, 900, 0.12 * power);
    },
    bounce() {
      tone(180, 0.05, 'sine', 0.08);
    },
    click() {
      tone(660, 0.05, 'square', 0.08);
    },
    whistle(times = 1) {
      for (let i = 0; i < times; i++) {
        tone(2350, 0.28, 'square', 0.1, i * 0.36);
        tone(2480, 0.28, 'square', 0.06, i * 0.36);
      }
    },
    cheer() {
      const ac = ensure();
      if (!ac || muted) return;
      const dur = 2.2;
      const len = Math.floor(ac.sampleRate * dur);
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        const env = Math.min(1, i / (ac.sampleRate * 0.15)) * (1 - i / len);
        data[i] = (Math.random() * 2 - 1) * env;
      }
      const src = ac.createBufferSource();
      src.buffer = buf;
      const filter = ac.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 800;
      filter.Q.value = 0.5;
      const g = ac.createGain();
      g.gain.value = 0.5;
      src.connect(filter).connect(g).connect(ac.destination);
      src.start();
      cheerNodes = src;
      tone(523, 0.5, 'triangle', 0.12, 0.05);
      tone(659, 0.5, 'triangle', 0.12, 0.15);
      tone(784, 0.7, 'triangle', 0.14, 0.25);
    },
  };
}
