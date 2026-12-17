import { createWorld, step, standings, ROUND } from '../src/sim.js';
const diffs = process.argv[2] ? [process.argv[2]] : ['easy','normal','hard'];
const seeds = +(process.argv[3]||3);
for (const diff of diffs) for (let s = 1; s <= seeds; s++) {
  const w = createWorld({ seed: s*101, diff, autoPlayer: true });
  let tm = 0, frames = 0, maxMs = 0, caps = 0, conv = 0, chants=0;
  const dt = 1/60;
  const snaps = [];
  while (!w.over) {
    const t0 = performance.now(); step(w, dt, null); const ms = performance.now()-t0;
    tm += ms; frames++; if (ms>maxMs) maxMs = ms;
    for (const e of w.events) { if (e.type==='capture') caps++; if (e.type==='chant') chants++; }

    if (frames % (30*60) === 0) { const st = standings(w); snaps.push(`${Math.round(w.t)}s top ${st[0].count}/${st[1].count}/${st[2].count} n=${w.n} neu=${w.neutrals}`); }
  }
  const st = standings(w);
  const conv2 = w.leaders.reduce((a,L)=>a+L.stats.converts,0);
  console.log(`${diff} seed${s}: step avg ${(tm/frames).toFixed(2)}ms max ${maxMs.toFixed(1)} | people ${w.n} | captures ${caps} (${(caps/(ROUND/60)).toFixed(1)}/min) | converts ${conv2} | chants ${chants}`);
  console.log('  final top5', st.slice(0,5).map(e=>`${e.name}:${e.count}`).join(' '), '| auto-player rank', st.findIndex(e=>e.isPlayer)+1, 'count', st.find(e=>e.isPlayer).count);
  console.log('  ', snaps.join(' | '));
}
