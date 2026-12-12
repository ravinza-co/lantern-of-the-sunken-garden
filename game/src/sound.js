// sound.js — every sound generated in code with WebAudio: watery steps,
// a brass key chime, gem sparkle, brazier whoosh, ivy-gate creak, the
// escape chord, and crickets over floodwater. No audio files, no network.

let ctx = null;
let ambientStarted = false;

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, when = 0, slideTo = null) {
  const ac = audio();
  if (!ac) return;
  const t = ac.currentTime + when;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

function noiseBurst(dur, filterFreq, gain = 0.08, when = 0) {
  const ac = audio();
  if (!ac) return;
  const t = ac.currentTime + when;
  const buffer = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const g = ac.createGain();
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(ac.destination);
  src.start(t);
}

export function playEvent(event) {
  switch (event) {
    case 'step': noiseBurst(0.12, 700, 0.05); break;              // splash
    case 'bump': tone(90, 0.12, 'triangle', 0.08); break;         // hedge thud
    case 'key': tone(1568, 0.35, 'sine', 0.12); tone(2093, 0.45, 'sine', 0.1, 0.09); break;
    case 'gem': tone(2637, 0.3, 'sine', 0.09); tone(3520, 0.4, 'sine', 0.07, 0.07); break;
    case 'refill': noiseBurst(0.5, 1400, 0.1); tone(523, 0.4, 'triangle', 0.07, 0.05, 784); break;
    case 'gate-locked': tone(196, 0.25, 'square', 0.05); tone(185, 0.3, 'square', 0.05, 0.12); break;
    case 'gate-open':
      tone(140, 0.7, 'sawtooth', 0.045, 0, 90);                   // ivy creak
      tone(1047, 0.5, 'sine', 0.1, 0.25);
      break;
    case 'escaped':
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.8, 'triangle', 0.11, i * 0.13));
      break;
    case 'dark': tone(392, 1.2, 'sine', 0.1, 0, 98); break;
    default: break;
  }
}

// Crickets + soft water, started on first input (autoplay-safe).
export function startAmbient() {
  if (ambientStarted) return;
  const ac = audio();
  if (!ac) return;
  ambientStarted = true;
  const chirp = () => {
    if (!ambientStarted) return;
    tone(4200 + Math.random() * 600, 0.07, 'sine', 0.018);
    tone(4200 + Math.random() * 600, 0.07, 'sine', 0.014, 0.11);
    setTimeout(chirp, 700 + Math.random() * 1600);
  };
  chirp();
  const lap = () => {
    if (!ambientStarted) return;
    noiseBurst(0.9, 420, 0.016);
    setTimeout(lap, 1800 + Math.random() * 2200);
  };
  lap();
}
