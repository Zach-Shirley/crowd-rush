// Balance harness: a scripted "focused player" (greedy nearest-neutral, flees bigger crowds, chants in clashes)
// plays full rounds against the bots. Reports player rank and how far the leader runs away from the pack.
// ACH=1: after each round, run the game's own award check on a fresh save and print what unlocks
globalThis.localStorage = globalThis.localStorage || { getItem: () => null, setItem() {} };
const M = await import('../src/meta.js');
import { createWorld, step, standings, teamStandings, respawnPlayer, chant, zoneRadius } from '../src/sim.js';
const diffs = process.argv[2] ? process.argv[2].split(',') : ['easy', 'normal', 'hard'];
const seeds = +(process.argv[3] || 6);
const style = process.argv[4] || 'gather';      // gather | hunter
const map = process.argv[5] || 'city';           // city | festival
const mode = process.argv[6] || 'ffa';           // ffa | teams | curfew
// hunter: what a skilled human does: farms wanderers early, then chases crowds it can beat,
// takes plazas when big, chants to finish a tug it would otherwise lose or stall
function hunter(w) {
  const p = w.leaders[0], s = p.count + 1;
  let threat = null, td = 1e9, prey = null, ps = 0;
  for (const o of w.leaders) { if (o === p || !o.alive || o.grace > 0 || o.side === p.side) continue; const d = Math.hypot(o.x - p.x, o.y - p.y), os = o.count + 1;
    if (os > s * 1.15 && d < o.rad + p.rad + 220 && d < td) { td = d; threat = o; }
    else if (os < s * 0.75 && s > 15 && d < 650) { const sc = os / (d + 100); if (sc > ps) { ps = sc; prey = o; } } }
  const foe = w.contact[0], fs = foe >= 0 ? w.leaders[foe].count + 1 : 0;
  const ch = foe >= 0 && p.chantCd <= 0 && (s < fs ? s * 1.5 > fs : s < fs * 1.6);
  let tx, ty;
  if (threat && !(ch && s * 1.5 > threat.count + 1)) { tx = p.x + (p.x - threat.x); ty = p.y + (p.y - threat.y); }
  else if (prey) { tx = prey.x + prey.vx * 0.3; ty = prey.y + prey.vy * 0.3; }
  else {
    let bp = null, bd = 1e9;
    if (s > 40) for (const q of w.plazas) { if (q.owner >= 0 && w.side[q.owner] === p.side) continue; const b = w.blocks[q.block], cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, d = Math.hypot(cx - p.x, cy - p.y);
      const own = q.owner >= 0 ? w.leaders[q.owner].count : 0; if (own < s * 0.8 && d < 700 && d < bd) { bd = d; bp = [cx, cy]; } }
    if (bp) { tx = bp[0]; ty = bp[1]; } else return brain(w);
  }
  const dx = tx - p.x, dy = ty - p.y, m = Math.hypot(dx, dy) || 1;
  return { dx: dx / m, dy: dy / m, chant: ch };
}
function brain(w) {
  const p = w.leaders[0]; let fx = 0, fy = 0;
  for (const o of w.leaders) { if (o === p || !o.alive || o.side === p.side) continue; const d = Math.hypot(o.x - p.x, o.y - p.y);
    if (o.count > p.count * 1.1 && d < o.rad + p.rad + 200) { fx += (p.x - o.x) / d * 3; fy += (p.y - o.y) / d * 3; } }
  let bd = 1e9, bx = p.x, by = p.y;
  const Z = w.zone, zl = Z ? (zoneRadius(Z, w.t + 5) - 60) ** 2 : 0;
  for (let i = 0; i < w.n; i++) { if (w.team[i] !== -1) continue; if (Z && (w.x[i] - Z.cx) ** 2 + (w.y[i] - Z.cy) ** 2 > zl) continue; const d = (w.x[i] - p.x) ** 2 + (w.y[i] - p.y) ** 2; if (d < bd) { bd = d; bx = w.x[i]; by = w.y[i]; } }
  // a special person close by is worth a detour if the crowd lacks that kind, as the on-screen arrow suggests
  let sd = 450; for (const i of w.specials || []) { if (w.team[i] !== -1 || p.has[w.kind[i]]) continue; const q = Math.hypot(w.x[i] - p.x, w.y[i] - p.y); if (q < sd) { sd = q; bd = q * q; bx = w.x[i]; by = w.y[i]; } }
  const d = Math.sqrt(bd) || 1; let dx = (bx - p.x) / d + fx, dy = (by - p.y) / d + fy; const m = Math.hypot(dx, dy) || 1;
  return { dx: dx / m, dy: dy / m, chant: w.contact[0] >= 0 && p.chantCd <= 0 };
}
// Curfew: a sensible player stays where the light will still be in a few seconds
function light(w, inp) {
  const p = w.leaders[0], Z = w.zone, lim = Math.max(60, zoneRadius(Z, w.t + 5) - 60 - p.rad * 0.6);
  const dx = p.x - Z.cx, dy = p.y - Z.cy, d = Math.hypot(dx, dy) || 1;
  if (d > lim) { inp.dx = -dx / d; inp.dy = -dy / d; }
  else if (d > lim - 80 && inp.dx * dx + inp.dy * dy > 0) { const k = (inp.dx * dx + inp.dy * dy) / d; inp.dx -= dx / d * k; inp.dy -= dy / d * k; }
}
for (const diff of diffs) {
  let late = 0, runs = 0; const ranks = [], ratios = [], tops = [], shares = [], pc = [];
  for (let s = 1; s <= seeds; s++) {
    const w = createWorld({ seed: s * 7919 + (+process.env.SEEDOFF || 0), diff, map, mode }); let inp = null, dead = 0, f = 0; runs++;
    while (!w.over) {
      if (w.playerDead && dead === 0 && w.t > 90) late++;
      if (w.playerDead) { dead += 1 / 60; if (dead > 1.5) { respawnPlayer(w); dead = 0; } }
      if (f++ % 6 === 0 && !w.playerDead) { inp = style === 'hunter' ? hunter(w) : brain(w); if (w.zone) light(w, inp); }
      step(w, 1 / 60, w.playerDead ? null : inp); if (inp) inp.chant = false;
      if (process.env.TRACE && f % 900 === 0) { const al = w.leaders.filter(L => L.alive), tot = al.reduce((a, L) => a + L.count, 0), T = al.reduce((a, L) => (L.count > a.count ? L : a), al[0]);
        console.log(`  t${Math.round(w.t)} top ${T.name} ${T.count} (${Math.round(T.count / tot * 100)}%) press ${(T.press || 0).toFixed(2)} caps ${T.stats.captures} recr ${T.stats.recruits} conv ${T.stats.converts} | you ${w.leaders[0].count}`); }
    }
    if (mode === 'teams') { const ts = teamStandings(w), tt = ts.reduce((a, e) => a + e.count, 0);
      ranks.push(ts.findIndex(e => e.isMine) + 1); pc.push(w.leaders[0].alive ? w.leaders[0].count : 0); tops.push(ts[0].count);
      ratios.push(+(ts[0].count / Math.max(1, ts[1].count)).toFixed(2)); shares.push(Math.round(ts[0].count / tt * 100));
      if (process.env.ACH) { const fin = w.leaders[0].alive ? w.leaders[0].count : 0, mvp = fin > 0 && w.leaders.filter(L => L.side === 0 && L.alive).every(L => L.count <= fin); console.log(`  seed ${s}: team #${ranks.at(-1)} -> unlocks ${M.checkEnd(M.load(), w, ranks.at(-1), mvp).join(',')}`); }
      continue; }
    const st = standings(w), tot = st.reduce((a, e) => a + e.count, 0);
    ranks.push(st.findIndex(e => e.isPlayer) + 1); pc.push(st.find(e => e.isPlayer).count);
    if (process.env.ACH) console.log(`  seed ${s}: #${ranks.at(-1)} -> unlocks ${M.checkEnd(M.load(), w, ranks.at(-1), false).join(',')}`);
    tops.push(st[0].count); ratios.push(+(st[0].count / Math.max(1, st[1].count)).toFixed(2)); shares.push(Math.round(st[0].count / tot * 100));
  }
  const med = a => [...a].sort((x, y) => x - y)[a.length >> 1];
  console.log(`${map} ${mode} ${style} ${diff}: ${mode === 'teams' ? 'team' : 'player'} ranks ${ranks.join(',')} (median ${med(ranks)}), player final ${pc.join(',')} | winner ${tops.join(',')} | top/2nd ${ratios.join(',')} | winner share% ${shares.join(',')} | absorbed after 1:30: ${late} in ${runs} rounds`);
}
