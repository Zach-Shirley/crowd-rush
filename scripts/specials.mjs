// Checks the special people: how many, where they start, and that each power does what it says.
import assert from 'node:assert/strict';
import { createWorld, step, chant, leaderSpeed, SPECIALS, EACH_SPECIAL, CHANT_CD } from '../src/sim.js';
let n = 0; const check = (name, fn) => { fn(); n++; console.log('ok', name); };
const DT = 1 / 60, still = { dx: 0, dy: 0 };
const give = (w, k, t) => { const i = w.specials.find(i => w.kind[i] === k); w.team[i] = t; return i; };

check('three of each on every map, the first a short run from you', () => {
  for (const map of ['city', 'festival', 'river', 'isle']) for (let seed = 1; seed <= 12; seed++) {
    const w = createWorld({ seed, map }), p = w.leaders[0];
    for (let k = 1; k < SPECIALS.length; k++) assert.equal(w.specials.filter(i => w.kind[i] === k).length, EACH_SPECIAL);
    assert.equal(new Set(w.specials).size, 12);
    const d = Math.min(...w.specials.map(i => Math.hypot(w.x[i] - p.x, w.y[i] - p.y))); assert.ok(d < 700, `${map} ${seed} ${d}`);
  }
});
check('they never vanish: twelve at the end of a round in every mode', () => {
  for (const mode of ['ffa', 'teams', 'curfew']) { const w = createWorld({ seed: 5, mode, autoPlayer: true }); while (!w.over) step(w, DT, null); assert.equal(w.specials.filter(i => w.kind[i]).length, 12); for (const L of w.leaders) assert.ok(L.has.every(v => v >= 0)); }
});
check('cheerleader: Chant comes back sooner', () => { const w = createWorld({ seed: 2 }), p = w.leaders[0]; give(w, 1, 0); step(w, DT, still); chant(w, p); assert.ok(p.chantCd < CHANT_CD * 0.61 && p.chantMax === p.chantCd); });
check('skater: the crowd runs faster', () => { const w = createWorld({ seed: 2 }), p = w.leaders[0], a = leaderSpeed(w, p); give(w, 2, 0); step(w, DT, still); assert.ok(leaderSpeed(w, p) > a * 1.1); });
check('bouncer: a bigger crowd wins your people over about half as fast', () => {
  const lost = guard => { let sum = 0; for (let seed = 1; seed <= 6; seed++) {
    const w = createWorld({ seed, diff: 'easy' }), p = w.leaders[0], o = w.leaders[1]; for (const L of w.leaders) if (L !== p && L !== o) { L.alive = false; L.respawn = 1e9; }
    let c = 0; for (let i = 0; i < w.n && c < 260; i++) if (!w.kind[i]) { const t = c < 100 ? 0 : 1; w.team[i] = t; w.x[i] = p.x + (c % 20) * 5 - 50; w.y[i] = p.y + ((c / 20) | 0) * 5 - 30; c++; }
    if (guard) { const b = give(w, 3, 0); w.x[b] = p.x; w.y[b] = p.y; } o.x = p.x; o.y = p.y; o.grace = p.grace = 1e9; o.isPlayer = true; o.auto = false;
    for (let f = 0; f < 20; f++) step(w, DT, still); sum += p.stats.lost; } return sum; };
  const a = lost(false), b = lost(true); console.log(`   lost ${a} without, ${b} with`); assert.ok(b < a * 0.75);
});
check('skater: helps a huge crowd much less than a small one', () => { const w = createWorld({ seed: 2 }), p = w.leaders[0]; const gain = n => { p.count = n; p.has[2] = 0; const a = leaderSpeed(w, p); p.has[2] = 1; return leaderSpeed(w, p) / a; }; assert.ok(gain(50) > 1.1 && gain(600) < 1.03); });
check('busker: wanderers walk over', () => {
  const near = on => { const w = createWorld({ seed: 4, diff: 'easy' }); for (const L of w.leaders) { L.grace = 1e9; if (L.id) { L.alive = false; L.respawn = 1e9; } } const p = w.leaders[0], b = w.specials.find(i => w.kind[i] === 4); w.cfg = { ...w.cfg, neutral: 0 }; for (let i = 0; i < w.n; i++) { w.x[i] = w.y[i] = p.x > 1500 ? 60 : 2940; } if (on) { w.team[b] = 0; w.x[b] = p.x; w.y[b] = p.y; }
    let c = 0; for (let i = 0; i < w.n && c < 10; i++) if (!w.kind[i]) { const a = c * 0.628; w.x[i] = p.x + Math.cos(a) * 80; w.y[i] = p.y + Math.sin(a) * 80; c++; }
    for (let f = 0; f < 150; f++) step(w, DT, still); return p.stats.recruits; };
  const a = near(false), b = near(true); console.log(`   recruited ${a} without, ${b} with, standing still`); assert.ok(b > a + 2);
});
check('all four start a parade: wanderers run in, nobody is lost, then the four go home', () => {
  const w = createWorld({ seed: 6 }), p = w.leaders[0]; for (const L of w.leaders) { L.grace = 1e9; if (L.id) { L.alive = false; L.respawn = 1e9; } }
  for (let k = 1; k <= 3; k++) give(w, k, 0); step(w, DT, still); assert.equal(p.paradeT, 0); give(w, 4, 0); step(w, DT, still); assert.ok(p.paradeT > 9);
  let c = 0; for (let i = 0; i < w.n && c < 12; i++) if (!w.kind[i] && w.team[i] === -1) { w.x[i] = p.x + Math.cos(c) * 200; w.y[i] = p.y + Math.sin(c) * 200; c++; }
  for (let f = 0; f < 11 * 60; f++) step(w, DT, still); console.log(`   ${p.stats.recruits} joined a parade that stood still`); assert.ok(p.stats.recruits >= 6); assert.equal(p.paradeT, 0); assert.equal(p.stats.parades, 1); assert.ok(p.has.every(v => v === 0));
});
check('winning one over moves the power with them', () => { const w = createWorld({ seed: 9, autoPlayer: true }); while (!w.over) { step(w, DT, null); for (let k = 1; k < 5; k++) assert.equal(w.leaders.reduce((a, L) => a + L.has[k], 0), w.specials.filter(i => w.kind[i] === k && w.team[i] >= 0).length, `kind ${k} at ${w.t}`); } const moved = w.leaders.reduce((a, L) => a + (L.stats.specials || 0), 0); console.log(`   changed crowds ${moved} times in a round`); assert.ok(moved > 12); });
console.log(`${n} passed`);
