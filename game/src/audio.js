// Tidebreak Duel — tiny synthesized sound effects (WebAudio oscillators, no audio files).
let ctx = null;

function ensure() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function blip(freqFrom, freqTo, seconds, type, gainPeak) {
  const ac = ensure();
  if (!ac) return;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  const t = ac.currentTime;
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, t);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), t + seconds);
  gain.gain.setValueAtTime(gainPeak, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + seconds);
  osc.connect(gain).connect(ac.destination);
  osc.start(t);
  osc.stop(t + seconds + 0.02);
}

export function playEvent(ev) {
  if (!ev) return;
  if (ev.type === 'hit') blip(ev.damage >= 11 ? 220 : 320, 70, 0.14, 'square', 0.16);
  else if (ev.type === 'block') blip(520, 300, 0.08, 'triangle', 0.10);
  else if (ev.type === 'cast') blip(ev.surge ? 180 : 420, ev.surge ? 720 : 880, 0.18, 'sawtooth', 0.07);
  else if (ev.type === 'ko') { blip(140, 40, 0.5, 'square', 0.22); setTimeout(() => blip(523, 784, 0.22, 'triangle', 0.12), 160); }
  else if (ev.type === 'move' && ev.move === 'jab') blip(600, 900, 0.05, 'triangle', 0.05);
}
