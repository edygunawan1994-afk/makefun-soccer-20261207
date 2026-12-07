// Floodlight Final — every sound is synthesised with WebAudio: boot thumps,
// referee whistles, a post ping, keeper saves and a crowd that swells on a
// goal. No audio files, no network.
export function createAudio() {
  let ctx = null, master = null, crowdGain = null, muted = false;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.85;
    master.connect(ctx.destination);
    // Looping crowd bed: filtered noise with a slow breathing LFO.
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.04 * w) / 1.04; data[i] = last * 3.2; }
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const filter = ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = 520; filter.Q.value = 0.45;
    crowdGain = ctx.createGain(); crowdGain.gain.value = 0.05;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.13;
    const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.018;
    lfo.connect(lfoGain); lfoGain.connect(crowdGain.gain);
    src.connect(filter); filter.connect(crowdGain); crowdGain.connect(master);
    src.start(); lfo.start();
    return true;
  }

  function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
    if (!ensure()) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator(); osc.type = type; osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain); gain.connect(master);
    osc.start(t); osc.stop(t + dur + 0.02);
  }

  function noiseBurst(dur, vol, freq) {
    if (!ensure()) return;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = freq;
    const gain = ctx.createGain(); gain.gain.value = vol;
    src.connect(filter); filter.connect(gain); gain.connect(master);
    src.start();
  }

  function whistle(times = 1, long = false) {
    for (let i = 0; i < times; i++) {
      const dur = long && i === times - 1 ? 0.75 : 0.22;
      tone(2350, dur, 'square', 0.045, 2280, i * 0.32);
      tone(3520, dur, 'sine', 0.03, 3450, i * 0.32);
    }
  }

  function swell(amount, holdSec) {
    if (!ensure() || !crowdGain) return;
    const t = ctx.currentTime;
    crowdGain.gain.cancelScheduledValues(t);
    crowdGain.gain.setValueAtTime(crowdGain.gain.value, t);
    crowdGain.gain.linearRampToValueAtTime(amount, t + 0.25);
    crowdGain.gain.linearRampToValueAtTime(0.05, t + holdSec);
  }

  return {
    unlock() { ensure(); },
    setMuted(m) { muted = m; if (master) master.gain.value = m ? 0 : 0.85; },
    play(event) {
      switch (event) {
        case 'kick': tone(120, 0.12, 'sine', 0.32, 55); noiseBurst(0.06, 0.12, 900); break;
        case 'bigkick': tone(95, 0.2, 'sine', 0.45, 42); noiseBurst(0.1, 0.2, 700); swell(0.11, 1.4); break;
        case 'touch': tone(180, 0.06, 'sine', 0.1, 110); break;
        case 'slide': noiseBurst(0.22, 0.14, 1400); break;
        case 'tackleWin': tone(300, 0.12, 'triangle', 0.18, 520); swell(0.1, 1.2); break;
        case 'post': tone(1180, 0.55, 'triangle', 0.22, 1160); tone(1770, 0.4, 'sine', 0.1); swell(0.13, 1.6); break;
        case 'save': noiseBurst(0.14, 0.25, 600); tone(150, 0.16, 'sine', 0.3, 70); swell(0.15, 1.8); break;
        case 'catch': tone(200, 0.1, 'sine', 0.16, 120); swell(0.09, 1.1); break;
        case 'switch': tone(660, 0.06, 'triangle', 0.08); break;
        case 'whistle': whistle(1); break;
        case 'whistleShort': whistle(1); break;
        case 'whistleLong': whistle(3, true); swell(0.16, 3.2); break;
        case 'goal':
          swell(0.34, 3.4);
          [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.34, 'triangle', 0.16, null, i * 0.11));
          whistle(1);
          break;
        case 'click': tone(740, 0.07, 'triangle', 0.12, 920); break;
        default: break;
      }
    },
  };
}
