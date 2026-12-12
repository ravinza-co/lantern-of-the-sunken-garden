// Generated sound only — no audio files. A flooded garden at dusk:
// splashing steps, a brass key chime, brazier whoosh, the ivy gate's
// creak, and crickets over still water once the keeper first moves.

let ctx = null;
let ambientStarted = false;

function audio() {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, { type = 'sine', gain = 0.12, slideTo = null, delay = 0 } = {}) {
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, { gain = 0.1, lowpass = 900, delay = 0 } = {}) {
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const g = ac.createGain();
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(ac.destination);
  src.start(t0);
}

export function playEvent(event) {
  switch (event) {
    case 'step':
      noiseBurst(0.14, { gain: 0.05, lowpass: 700 }); // splash
      break;
    case 'bump':
      tone(90, 0.12, { type: 'triangle', gain: 0.1, slideTo: 60 });
      noiseBurst(0.08, { gain: 0.04, lowpass: 400 });
      break;
    case 'key':
      tone(1318, 0.35, { gain: 0.1 });
      tone(1975, 0.45, { gain: 0.08, delay: 0.07 });
      break;
    case 'gem':
      tone(1568, 0.3, { gain: 0.09 });
      tone(2349, 0.4, { gain: 0.07, delay: 0.06 });
      tone(3136, 0.5, { gain: 0.05, delay: 0.12 });
      break;
    case 'refill':
      noiseBurst(0.5, { gain: 0.09, lowpass: 1600 }); // whoosh of flame
      tone(392, 0.4, { type: 'triangle', gain: 0.05, slideTo: 587 });
      break;
    case 'gate-locked':
      tone(196, 0.18, { type: 'square', gain: 0.05 });
      tone(147, 0.25, { type: 'square', gain: 0.05, delay: 0.1 });
      break;
    case 'gate-open':
      tone(110, 0.7, { type: 'sawtooth', gain: 0.045, slideTo: 196 }); // creak
      tone(880, 0.3, { gain: 0.06, delay: 0.35 });
      break;
    case 'escaped':
      [523, 659, 784, 1047].forEach((f, i) =>
        tone(f, 0.9, { gain: 0.1, delay: i * 0.13 }));
      break;
    case 'dark':
      tone(330, 1.1, { type: 'triangle', gain: 0.09, slideTo: 82 });
      noiseBurst(0.4, { gain: 0.03, lowpass: 500, delay: 0.2 });
      break;
    default:
      break;
  }
}

// Crickets + water, started on the first input (autoplay-safe).
export function startAmbient() {
  const ac = audio();
  if (!ac || ambientStarted) return;
  ambientStarted = true;

  // Water: looping filtered noise, very low.
  const len = ac.sampleRate * 2;
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    last = last * 0.98 + (Math.random() * 2 - 1) * 0.02;
    data[i] = last * 3;
  }
  const water = ac.createBufferSource();
  water.buffer = buffer;
  water.loop = true;
  const waterFilter = ac.createBiquadFilter();
  waterFilter.type = 'lowpass';
  waterFilter.frequency.value = 420;
  const waterGain = ac.createGain();
  waterGain.gain.value = 0.035;
  water.connect(waterFilter).connect(waterGain).connect(ac.destination);
  water.start();

  // Crickets: short high chirps on a loose rhythm.
  const chirp = () => {
    if (!ctx) return;
    const base = 4200 + Math.random() * 600;
    for (let i = 0; i < 3; i++) {
      tone(base, 0.05, { gain: 0.012, delay: i * 0.09 });
    }
    setTimeout(chirp, 900 + Math.random() * 2200);
  };
  chirp();
}
