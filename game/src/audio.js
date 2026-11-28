// WebAudio synth sounds only — no audio files, no network. One job: noises.
export function createAudio() {
  let ctx = null;
  let muted = false;
  function ensure() {
    if (!ctx) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const c = ensure(); if (!c) return;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, c.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
    g.gain.setValueAtTime(vol || 0.15, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    o.connect(g); g.connect(c.destination);
    o.start(); o.stop(c.currentTime + dur);
  }
  function noise(dur, vol, filterFreq) {
    if (muted) return;
    const c = ensure(); if (!c) return;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource(); src.buffer = buf;
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filterFreq || 1200;
    const g = c.createGain(); g.gain.value = vol || 0.2;
    src.connect(f); f.connect(g); g.connect(c.destination); src.start();
  }
  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
    gobble() { tone(420, 0.09, 'square', 0.12, 260); setTimeout(() => tone(380, 0.09, 'square', 0.12, 220), 90); setTimeout(() => tone(520, 0.14, 'square', 0.14, 300), 180); },
    jump() { tone(300, 0.18, 'sine', 0.1, 620); },
    whoosh() { noise(0.25, 0.22, 2400); },
    sizzle() { noise(0.5, 0.16, 5200); },
    slip() { tone(700, 0.4, 'sawtooth', 0.12, 120); },
    pickup() { tone(660, 0.1, 'sine', 0.14); setTimeout(() => tone(880, 0.16, 'sine', 0.14), 90); },
    hurt() { tone(220, 0.3, 'sawtooth', 0.16, 90); },
    caught() { tone(392, 0.25, 'triangle', 0.18); setTimeout(() => tone(311, 0.25, 'triangle', 0.18), 220); setTimeout(() => tone(233, 0.5, 'triangle', 0.18), 440); },
    escaped() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.28, 'triangle', 0.16), i * 130)); },
  };
}
