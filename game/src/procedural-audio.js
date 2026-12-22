// Procedural audio: every sound is synthesized with WebAudio — engine hum
// that follows speed, drift screech, boost whoosh, crate chime, mango thump,
// spin wobble, countdown beeps and a little finish fanfare. No audio files.

export function makeAudio() {
  let ctx = null, engineOsc = null, engineGain = null, master = null;
  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
      engineOsc = ctx.createOscillator(); engineOsc.type = 'sawtooth';
      const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 900;
      engineGain = ctx.createGain(); engineGain.gain.value = 0;
      engineOsc.connect(filter).connect(engineGain).connect(master);
      engineOsc.start();
      return true;
    } catch { return false; }
  }
  function tone(freq, dur, type = 'sine', vol = 0.25, slideTo = null, delay = 0) {
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(master);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  }
  function noise(dur, vol, filterFreq, delay = 0) {
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const src = ctx.createBufferSource(); src.buffer = buffer;
    const filter = ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = filterFreq;
    const gain = ctx.createGain(); gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(master);
    src.start(t0);
  }
  return {
    unlock: ensure,
    engine(speedRatio, drifting, racing) {
      if (!ctx || !engineOsc) return;
      engineOsc.frequency.value = 70 + speedRatio * 190;
      engineGain.gain.value = racing ? 0.045 + speedRatio * 0.05 : 0;
      if (drifting && Math.random() < 0.3) noise(0.08, 0.05, 2400);
    },
    beep(final) { tone(final ? 880 : 440, final ? 0.5 : 0.18, 'square', 0.18); },
    crate() { tone(660, 0.1, 'triangle', 0.22); tone(990, 0.14, 'triangle', 0.22, null, 0.08); },
    itemReady() { tone(523, 0.09, 'triangle', 0.2); tone(784, 0.09, 'triangle', 0.2, null, 0.07); tone(1046, 0.16, 'triangle', 0.22, null, 0.14); },
    boost() { noise(0.45, 0.22, 1200); tone(220, 0.45, 'sawtooth', 0.1, 720); },
    sling() { tone(300, 0.5, 'sine', 0.3, 1400); noise(0.5, 0.18, 1800); },
    hit() { tone(180, 0.35, 'square', 0.22, 60); noise(0.25, 0.2, 500); },
    shieldPop() { tone(900, 0.2, 'sine', 0.25, 300); },
    lap(final) { tone(784, 0.14, 'triangle', 0.24); tone(final ? 1175 : 988, 0.22, 'triangle', 0.24, null, 0.13); },
    fanfare() { [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone(f, 0.28, 'triangle', 0.26, null, i * 0.16)); },
  };
}
