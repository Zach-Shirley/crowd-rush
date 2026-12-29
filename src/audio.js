// Tiny synthesised sound effects (Web Audio). Created on first gesture; silent when muted.
let ac = null, master = null, muted = false, lastPop = 0, popRun = 0;
export function setMuted(m) { muted = m; if (master) master.gain.value = m ? 0 : 0.5; }
export function unlock() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  try { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = muted ? 0 : 0.5; master.connect(ac.destination); } catch (e) { ac = null; }
}
function tone(f, dur, type = 'sine', vol = 0.2, slide = 0, delay = 0) {
  if (!ac || muted) return;
  const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, f + slide), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
}
export const sfx = {
  pop() { if (!ac || muted) return; const now = ac.currentTime; if (now - lastPop < 0.06) return;
    popRun = now - lastPop < 0.5 ? Math.min(popRun + 1, 14) : 0; lastPop = now; tone(520 + popRun * 40, 0.07, 'triangle', 0.12); },
  convert() { tone(330, 0.09, 'square', 0.05, 120); },
  lose() { tone(260, 0.12, 'sawtooth', 0.04, -100); },
  chant() { [220, 277, 330].forEach((f, i) => tone(f, 0.5, 'sawtooth', 0.05, 30, i * 0.04)); },
  capture() { [392, 494, 587, 784].forEach((f, i) => tone(f, 0.16, 'triangle', 0.14, 0, i * 0.07)); },
  absorbed() { [300, 240, 180].forEach((f, i) => tone(f, 0.25, 'sawtooth', 0.08, -40, i * 0.12)); },
  parade() { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, 0.2, 'triangle', 0.15, 0, i * 0.11)); },
  special() { [659, 880, 1175].forEach((f, i) => tone(f, 0.16, 'triangle', 0.13, 0, i * 0.07)); },
  plaza() { tone(660, 0.12, 'sine', 0.12); tone(990, 0.18, 'sine', 0.1, 0, 0.08); },
  lastLight() { [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, 0.35, 'triangle', 0.12, 0, i * 0.1)); },
  tick() { tone(880, 0.05, 'square', 0.05); },
  ach() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.18, 'sine', 0.12, 0, i * 0.06)); },
  end() { [523, 392, 523, 659].forEach((f, i) => tone(f, 0.22, 'triangle', 0.13, 0, i * 0.12)); },
};
