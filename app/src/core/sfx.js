let ac = null, on = true;
export const setSfx = (v) => { on = !!v; };
function ctx() { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; if (!ac) ac = new AC(); if (ac.state === 'suspended') ac.resume(); return ac; }
function tone(f, t0, dur, type, vol) {
  const c = ctx(); if (!c) return; const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0.0001, c.currentTime + t0);
  g.gain.exponentialRampToValueAtTime(vol, c.currentTime + t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + t0 + dur);
  o.connect(g); g.connect(c.destination); o.start(c.currentTime + t0); o.stop(c.currentTime + t0 + dur + 0.05);
}
export function sfx(kind) {
  if (!on) return;
  try {
    if (kind === 'place') { tone(180, 0, 0.09, 'triangle', 0.35); tone(95, 0, 0.12, 'sine', 0.4); }
    else if (kind === 'draw') tone(420, 0, 0.07, 'sine', 0.2);
    else if (kind === 'score') { tone(660, 0, 0.12, 'triangle', 0.25); tone(880, 0.1, 0.18, 'triangle', 0.25); }
    else if (kind === 'turn') { tone(520, 0, 0.1, 'sine', 0.15); }
    else if (kind === 'win') [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.12, 0.25, 'triangle', 0.25));
    else if (kind === 'lose') [392, 330, 262].forEach((f, i) => tone(f, i * 0.15, 0.25, 'sine', 0.2));
  } catch (e) { /* ignore */ }
}
