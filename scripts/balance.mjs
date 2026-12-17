// Balance harness: a scripted "focused player" (greedy nearest-neutral, flees bigger crowds, chants in clashes)
// plays full rounds against the bots. Reports player rank and how far the leader runs away from the pack.
import { createWorld, step, standings, respawnPlayer, chant } from '../src/sim.js';
const diffs = process.argv[2] ? process.argv[2].split(',') : ['easy', 'normal', 'hard'];
const seeds = +(process.argv[3] || 6);
function brain(w) {
  const p = w.leaders[0]; let fx = 0, fy = 0;
  for (const o of w.leaders) { if (o === p || !o.alive) continue; const d = Math.hypot(o.x - p.x, o.y - p.y);
    if (o.count > p.count * 1.1 && d < o.rad + p.rad + 200) { fx += (p.x - o.x) / d * 3; fy += (p.y - o.y) / d * 3; } }
  let bd = 1e9, bx = p.x, by = p.y;
  for (let i = 0; i < w.n; i++) { if (w.team[i] !== -1) continue; const d = (w.x[i] - p.x) ** 2 + (w.y[i] - p.y) ** 2; if (d < bd) { bd = d; bx = w.x[i]; by = w.y[i]; } }
  const d = Math.sqrt(bd) || 1; let dx = (bx - p.x) / d + fx, dy = (by - p.y) / d + fy; const m = Math.hypot(dx, dy) || 1;
  return { dx: dx / m, dy: dy / m, chant: w.contact[0] >= 0 && p.chantCd <= 0 };
}
for (const diff of diffs) {
  const ranks = [], ratios = [], tops = [], shares = [], pc = [];
  for (let s = 1; s <= seeds; s++) {
    const w = createWorld({ seed: s * 7919, diff }); let inp = null, dead = 0, f = 0;
    while (!w.over) {
      if (w.playerDead) { dead += 1 / 60; if (dead > 1.5) { respawnPlayer(w); dead = 0; } }
      if (f++ % 6 === 0 && !w.playerDead) inp = brain(w);
      step(w, 1 / 60, w.playerDead ? null : inp); if (inp) inp.chant = false;
    }
    const st = standings(w), tot = st.reduce((a, e) => a + e.count, 0);
    ranks.push(st.findIndex(e => e.isPlayer) + 1); pc.push(st.find(e => e.isPlayer).count);
    tops.push(st[0].count); ratios.push(+(st[0].count / Math.max(1, st[1].count)).toFixed(2)); shares.push(Math.round(st[0].count / tot * 100));
  }
  const med = a => [...a].sort((x, y) => x - y)[a.length >> 1];
  console.log(`${diff}: player ranks ${ranks.join(',')} (median ${med(ranks)}), player final ${pc.join(',')} | winner ${tops.join(',')} | top/2nd ${ratios.join(',')} | winner share% ${shares.join(',')}`);
}
