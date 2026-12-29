// Crowd Rush.io simulation. Pure logic, no DOM, so node can run it.
export const MAP = 3000, BLOCK = 300, STREET = 96, NB = MAP / BLOCK;
export const ROUND = 150;
export const DIFFS = {
  easy:   { bots: 20, neutral: 720, cap: 1500, react: 0.55, skill: 0.45, speed: 0.9,  label: 'Easy' },
  normal: { bots: 28, neutral: 660, cap: 1800, react: 0.25, skill: 0.76, speed: 1.0,  label: 'Normal' },
  hard:   { bots: 36, neutral: 600, cap: 2100, react: 0.16, skill: 0.95, speed: 1.02, label: 'Hard' },
};
export const CHANT_T = 3, CHANT_CD = 10, CHANT_MUL = 1.5;
const CAP = 2800;
export const PR = 3.6;              // person radius
const SEP = 8, SEP2 = SEP * SEP, CONTACT2 = 9.5 * 9.5;
const CELL = 16, GW = Math.ceil(MAP / CELL);
const TR = 128;                     // leader trail ring size
export const NTEAMS = 4;
const TEAM_NAMES = ['Comets', 'Owls', 'Foxes'];
const PLAZA_BLOCKS = [2 * NB + 2, 2 * NB + 7, 7 * NB + 2, 7 * NB + 7];
const DG = 20, DCELL = MAP / DG;    // neutral density grid for bots

// Special people: a few in every round. Whoever's crowd they are in gets their power; rivals win them over like anyone else.
export const SPECIALS = [null,
  { id: 'cheerleader', icon: '📣', name: 'Cheerleader', what: 'Chant comes back almost twice as fast', color: '#ffb347' },
  { id: 'skater', icon: '🛼', name: 'Skater', what: 'your whole crowd runs faster', color: '#7dffb0' },
  { id: 'bouncer', icon: '🛡️', name: 'Bouncer', what: 'bigger crowds win your people over half as fast', color: '#8fc4ff' },
  { id: 'busker', icon: '🎸', name: 'Busker', what: 'wanderers nearby walk over to you', color: '#ff9ff0' },
];
export const EACH_SPECIAL = 3, BUSK_R = 130;
// Hold all four kinds at once and your crowd parades: everyone near runs to you and nobody can be won from you. Then one of each goes home.
export const PARADE_T = 10, PARADE_R = 300;
// The leader must not run away with the round: a bouncer only holds the line against a bigger crowd, and the bigger the crowd the less a skater helps.
const DRUM_CD = 0.6, SKATE = 0.12, GUARD = 0.5, LOYAL = 0.3; // LOYAL: special people are harder to win over than the rest
const has = (L, k) => L.has[k] > 0;

const BOT_NAMES = ['Pidge', 'Marlo', 'Tess', 'Biscuit', 'Juno', 'Rook', 'Nim', 'Clover', 'Dax', 'Pepper', 'Ozzie', 'Vee',
  'Moss', 'Kit', 'Bram', 'Lumi', 'Fig', 'Ash', 'Wren', 'Toast', 'Quill', 'Rumi', 'Sol', 'Gus', 'Hex', 'Ivy', 'Jinx', 'Koa',
  'Lark', 'Mochi', 'Nova', 'Pip', 'Remy', 'Sage', 'Taro', 'Uma', 'Vito', 'Yuki', 'Zed', 'Bee', 'Cosmo', 'Dot'];

export function mulberry32(a) {
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

function genCity(rng) {
  const blocks = [];
  for (let by = 0; by < NB; by++) for (let bx = 0; bx < NB; bx++) {
    const i = by * NB + bx;
    const x0 = bx * BLOCK + STREET / 2, y0 = by * BLOCK + STREET / 2, x1 = x0 + BLOCK - STREET, y1 = y0 + BLOCK - STREET;
    const b = { bx, by, x0, y0, x1, y1, type: 'bld', rect: null, hue: (rng() * 6) | 0, h: 6 + rng() * 10, seed: (rng() * 1e9) | 0 };
    const pi = PLAZA_BLOCKS.indexOf(i);
    if (pi >= 0) { b.type = 'plaza'; b.plaza = pi; }
    else if (rng() < 0.13) b.type = 'park';
    else {
      const ins = () => 4 + rng() * 16;
      b.rect = { x0: x0 + ins(), y0: y0 + ins(), x1: x1 - ins(), y1: y1 - ins() };
      b.split = rng() < 0.5 ? (rng() < 0.5 ? 'h' : 'v') : null;
    }
    if (b.type === 'park') { b.trees = []; const n = 5 + (rng() * 6) | 0;
      for (let k = 0; k < n; k++) b.trees.push([x0 + 20 + rng() * (x1 - x0 - 40), y0 + 20 + rng() * (y1 - y0 - 40), 9 + rng() * 9]); }
    blocks.push(b);
  }
  return blocks;
}

// Riverside: the city with a river down the middle; three bridges are the only way across
export const RIVER_X0 = 1380, RIVER_X1 = 1620, RIVER_MID = 1500, BRIDGES = [600, 1500, 2400], BRIDGE_HALF = 48;
function genRiver(rng) {
  const blocks = genCity(rng);
  for (let by = 0; by < NB; by++) for (const bx of [4, 5]) {
    const b = blocks[by * NB + bx], top = by * BLOCK, bot = top + BLOCK;
    b.type = 'river'; b.trees = null; b.split = null;
    const y0 = BRIDGES.includes(top) ? top + BRIDGE_HALF : top, y1 = BRIDGES.includes(bot) ? bot - BRIDGE_HALF : bot;
    b.rect = bx === 4 ? { x0: RIVER_X0, y0, x1: RIVER_MID + 1, y1 } : { x0: RIVER_MID - 1, y0, x1: RIVER_X1, y1 };
  }
  return blocks;
}
// Isle: a round island town; lots whose centre is past ISLE_R are sea
export const ISLE_R = 1390, ISLE_C = MAP / 2;
function genIsle(rng) {
  const blocks = genCity(rng);
  for (const b of blocks) {
    const cx = b.bx * BLOCK + BLOCK / 2, cy = b.by * BLOCK + BLOCK / 2;
    if (Math.hypot(cx - ISLE_C, cy - ISLE_C) <= ISLE_R) continue;
    b.type = 'sea'; b.trees = null; b.split = null; b.rect = { x0: b.bx * BLOCK, y0: b.by * BLOCK, x1: (b.bx + 1) * BLOCK, y1: (b.by + 1) * BLOCK };
  }
  return blocks;
}
// bots keep their targets on land
function keepOnIsle(L) {
  const ai = L.ai, lim = ISLE_R - 150, dx = ai.tx - ISLE_C, dy = ai.ty - ISLE_C, d = Math.hypot(dx, dy);
  if (d > lim) { ai.tx = ISLE_C + dx / d * lim; ai.ty = ISLE_C + dy / d * lim; }
}
// bots route via the nearest useful bridge when their target is across the river
function riverRoute(w, L, tx, ty) {
  if (w.map !== 'river' || (L.x < RIVER_MID) === (tx < RIVER_MID)) return null;
  let B = BRIDGES[0], bc = 1e9;
  for (const y of BRIDGES) { const c = Math.abs(L.y - y) + Math.abs(ty - y); if (c < bc) { bc = c; B = y; } }
  const left = L.x < RIVER_MID;
  if (Math.abs(L.y - B) > 30) return [left ? RIVER_X0 - 50 : RIVER_X1 + 50, B];
  return [left ? RIVER_X1 + 70 : RIVER_X0 - 70, B];
}

// Festival: open fairground, one stall per lot (some lots empty), four tent plazas and a central Main Stage
const FEST_PLAZAS = [2 * NB + 2, 2 * NB + 7, 7 * NB + 2, 7 * NB + 7, 4 * NB + 4];
function genFestival(rng) {
  const blocks = [];
  for (let by = 0; by < NB; by++) for (let bx = 0; bx < NB; bx++) {
    const i = by * NB + bx, bx0 = bx * BLOCK, by0 = by * BLOCK;
    const b = { bx, by, x0: bx0 + 40, y0: by0 + 40, x1: bx0 + BLOCK - 40, y1: by0 + BLOCK - 40, type: 'lawn', rect: null,
      hue: (rng() * 6) | 0, h: 0, seed: (rng() * 1e9) | 0 };
    const pi = FEST_PLAZAS.indexOf(i);
    if (pi >= 0) {
      b.type = 'plaza'; b.plaza = pi; b.stage = pi === 4;
      if (b.stage) { b.x0 = bx0 + 150; b.y0 = by0 + 150; b.x1 = bx0 + 450; b.y1 = by0 + 450; } // spans into neighbours visually; counted via owner block
    } else if (rng() < 0.72) {
      b.type = 'stall';
      const w = 60 + rng() * 90, h = 50 + rng() * 70, cx = bx0 + 40 + rng() * (BLOCK - 80 - w), cy = by0 + 40 + rng() * (BLOCK - 80 - h);
      b.rect = { x0: cx, y0: cy, x1: cx + w, y1: cy + h };
    } else {
      b.trees = []; const n = 2 + (rng() * 4) | 0;
      for (let k = 0; k < n; k++) b.trees.push([bx0 + 40 + rng() * (BLOCK - 80), by0 + 40 + rng() * (BLOCK - 80), 8 + rng() * 8]);
    }
    blocks.push(b);
  }
  // the stage covers four lots: clear the stalls under it
  for (const k of [4 * NB + 5, 5 * NB + 4, 5 * NB + 5]) { const b = blocks[k]; b.type = 'lawn'; b.rect = null; b.trees = null; b.under = true; }
  return blocks;
}

export function createWorld(opts = {}) {
  const seed = opts.seed ?? ((Math.random() * 1e9) | 0);
  const rng = mulberry32(seed);
  const diff = DIFFS[opts.diff] ? opts.diff : 'normal';
  const map0 = opts.map === 'festival' ? 'festival' : 'city';
  // the open fair favours a hunting player (nowhere to hide), so festival bots are sharper
  let cfg = map0 === 'festival' && diff !== 'hard' ? { ...DIFFS[diff], skill: Math.min(1, DIFFS[diff].skill + 0.15), react: DIFFS[diff].react * 0.75 } : DIFFS[diff];
  // the island has about two thirds of the land, so fewer wanderers and a lower people cap
  if (opts.map === 'isle') cfg = { ...cfg, neutral: Math.round(cfg.neutral * 0.72), cap: Math.round(cfg.cap * 0.72) };
  const map = ['festival', 'river', 'isle'].includes(opts.map) ? opts.map : 'city';
  const mode = opts.mode === 'teams' || opts.mode === 'curfew' ? opts.mode : 'ffa';
  const blocks = map === 'festival' ? genFestival(rng) : map === 'river' ? genRiver(rng) : map === 'isle' ? genIsle(rng) : genCity(rng);
  const w = {
    seed, rng, diff, cfg, map, mode, t: 0, over: false, blocks,
    n: 0, x: new Float32Array(CAP), y: new Float32Array(CAP), vx: new Float32Array(CAP), vy: new Float32Array(CAP),
    team: new Int16Array(CAP), kind: new Uint8Array(CAP), specials: [], tseq: new Int32Array(CAP), cool: new Float32Array(CAP),
    cellStart: new Int32Array(GW * GW + 1), cellItems: new Int32Array(CAP), cellOf: new Int32Array(CAP),
    leaders: [], events: [], spawnAcc: 0, plazaT: 0,
    plazas: blocks.filter(b => b.type === 'plaza').sort((a, b) => a.plaza - b.plaza)
      .map(b => ({ id: b.plaza, block: b.by * NB + b.bx, owner: -1, acc: 0, counts: null, rate: b.stage ? 0.45 : 0.9, stage: !!b.stage })),
    density: new Int16Array(DG * DG), densT: 0, contact: null, playerDead: false, captor: null, neutrals: 0,
  };
  // Curfew and Isle free-for-all: a dominant crowd (press > 0) struggles to absorb leaders and keeps less of who it swallows
  w.grip = mode === 'curfew' || (mode === 'ffa' && w.map === 'isle');
  if (mode === 'curfew') {
    // the lights close in on one plaza (picked by the seed); everything starts lit
    const lp = w.plazas[(rng() * w.plazas.length) | 0], pb = w.blocks[lp.block], cx = (pb.x0 + pb.x1) / 2, cy = (pb.y0 + pb.y1) / 2;
    const r0 = Math.hypot(Math.max(cx, MAP - cx), Math.max(cy, MAP - cy)) + 40;
    w.zone = { cx, cy, r0, r1: ZONE_R1, r: r0, acc: 0, plaza: lp.id, last: false };
  }
  const names = BOT_NAMES.slice(); for (let i = names.length - 1; i > 0; i--) { const j = (rng() * (i + 1)) | 0; [names[i], names[j]] = [names[j], names[i]]; }
  const pHue = opts.playerHue ?? 0;
  const p = makeLeader(w, 0, opts.name || 'You', opts.playerColor || '#ff5a5f', true);
  p.auto = !!opts.autoPlayer; p.hat = opts.hat || 'none'; p.trailFx = opts.trail || 'none';
  w.leaders.push(p);
  let nBots = cfg.bots + (map === 'festival' && diff !== 'hard' ? 5 : 0); // the open fair is easier to farm, so it gets a few more rivals
  if (mode === 'teams') {
    // four teams of equal size; your team takes your colour, the others sit a quarter-turn apart
    const per = Math.round((nBots + 1) / NTEAMS); nBots = per * NTEAMS - 1;
    w.teams = [];
    for (let k = 0; k < NTEAMS; k++) {
      const hue = (pHue + k * 90) % 360;
      w.teams.push({ id: k, name: k === 0 ? 'Your team' : TEAM_NAMES[k - 1], hue, color: k === 0 ? p.color : `hsl(${hue} 78% 56%)`, count: 0 });
    }
    for (let i = 0; i < nBots; i++) {
      const side = (i + 1) % NTEAMS, rank = ((i + 1) / NTEAMS) | 0, hue = w.teams[side].hue;
      const light = [56, 44, 68, 50, 62, 40, 72, 47, 65][rank % 9], sat = 62 + (rank % 3) * 10;
      const L = makeLeader(w, i + 1, names[i % names.length], `hsl(${hue} ${sat}% ${light}%)`, false); L.side = side;
      w.leaders.push(L);
    }
  } else {
    for (let i = 0; i < nBots; i++) {
      // spread hues, skip a band around the player colour
      let hue = (pHue + 30 + (i * 300 / nBots) + rng() * 6) % 360;
      const light = 52 + ((i * 7) % 3) * 8;
      w.leaders.push(makeLeader(w, i + 1, names[i % names.length], `hsl(${hue.toFixed(0)} 75% ${light}%)`, false));
    }
  }
  // side = team index in Teams, own id in free-for-all: crowds on the same side never tug or absorb
  w.side = new Int16Array(w.leaders.length);
  for (const L of w.leaders) { if (mode !== 'teams') L.side = L.id; w.side[L.id] = L.side; }
  w.nSides = mode === 'teams' ? NTEAMS : w.leaders.length;
  w._sideCounts = new Int32Array(w.nSides);
  w.contact = new Int16Array(w.leaders.length).fill(-1);
  w.contactN = new Int16Array(w.leaders.length);
  for (const pl of w.plazas) pl.counts = new Int16Array(w.leaders.length);
  for (const L of w.leaders) placeLeader(w, L);
  while (w.n < cfg.neutral) spawnClump(w, 3 + ((rng() * 7) | 0));
  pickSpecials(w);
  return w;
}
// their own random stream, so a Daily keeps the city, rivals and wanderers it always had
function pickSpecials(w) {
  const rng = mulberry32((w.seed ^ 0x51ec1a1) >>> 0), p = w.leaders[0], kinds = [];
  for (let k = 1; k < SPECIALS.length; k++) for (let j = 0; j < EACH_SPECIAL; j++) kinds.push(k);
  for (let i = kinds.length - 1; i > 0; i--) { const j = (rng() * (i + 1)) | 0; [kinds[i], kinds[j]] = [kinds[j], kinds[i]]; }
  kinds.forEach((k, n) => {
    let best = -1, bs = -1e9;
    for (let c = 0; c < 40; c++) {
      const i = (rng() * w.n) | 0; if (w.kind[i]) continue;
      let s;
      if (n === 0) s = -Math.abs(Math.hypot(w.x[i] - p.x, w.y[i] - p.y) - 420); // the first one waits a short run from you
      else { s = 900; for (const o of w.specials) s = Math.min(s, Math.hypot(w.x[i] - w.x[o], w.y[i] - w.y[o])); }
      if (s > bs) { bs = s; best = i; }
    }
    if (best >= 0) { w.kind[best] = k; w.specials.push(best); }
  });
}

function makeLeader(w, id, name, color, isPlayer) {
  const r = w.rng, sk = w.cfg.skill;
  return { id, name, color, isPlayer, side: 0, x: 0, y: 0, vx: 0, vy: 0, alive: true, count: 0, has: [0, 0, 0, 0, 0], rad: 6, chantT: 0, chantCd: 0, chantMax: CHANT_CD, paradeT: 0,
    grace: 3, trail: new Float32Array(TR * 2), tseq: 0, ltx: 0, lty: 0, respawn: 0, face: 0,
    ai: { t: r() * 0.3, tx: 0, ty: 0, mode: 'gather', skill: Math.max(0.15, sk - r() * 0.3), brave: 0.8 + r() * 0.5, side: r() < 0.5 ? 1 : -1, plaza: -1, ti: -1 },
    stats: newStats() };
}
const newStats = () => ({ recruits: 0, converts: 0, captures: 0, peak: 0, plazaT: 0, absorbed: 0, chantConv: 0, lost: 0, allPlazas: false });

export function solidRect(w, x, y) {
  if (x < 0 || y < 0 || x >= MAP || y >= MAP) return null;
  const b = w.blocks[((y / BLOCK) | 0) * NB + ((x / BLOCK) | 0)], r = b.rect;
  return r && x > r.x0 && x < r.x1 && y > r.y0 && y < r.y1 ? r : null;
}
const seaAhead = (w, x, y) => { const bx = (x / BLOCK) | 0, by = (y / BLOCK) | 0; return bx < 0 || by < 0 || bx >= NB || by >= NB || w.blocks[by * NB + bx].type === 'sea'; };
function blockedPad(w, x, y, pad) {
  if (x < pad || y < pad || x > MAP - pad || y > MAP - pad) return true;
  const b = w.blocks[((y / BLOCK) | 0) * NB + ((x / BLOCK) | 0)], r = b.rect;
  return !!r && x > r.x0 - pad && x < r.x1 + pad && y > r.y0 - pad && y < r.y1 + pad;
}
function freePoint(w, pad) {
  const Z = w.zone;
  if (Z && Z.r < Z.r0) for (let k = 0; k < 200; k++) { // Curfew: inside the lit circle
    const a = w.rng() * 6.283, rr = Math.sqrt(w.rng()) * Z.r * 0.85, x = Z.cx + Math.cos(a) * rr, y = Z.cy + Math.sin(a) * rr;
    if (!blockedPad(w, x, y, pad)) return [x, y];
  }
  for (let k = 0; k < 200; k++) { const x = pad + w.rng() * (MAP - 2 * pad), y = pad + w.rng() * (MAP - 2 * pad); if (!blockedPad(w, x, y, pad)) return [x, y]; }
  return [STREET / 4, STREET / 4];
}
function placeLeader(w, L) {
  let best = null, bestD = -Infinity;
  for (let k = 0; k < 14; k++) {
    const [x, y] = freePoint(w, 12); let md = 1e9;
    for (const o of w.leaders) if (o !== L && o.alive && o.x) md = Math.min(md, Math.hypot(o.x - x, o.y - y) - o.rad * 2);
    if (md > bestD) { bestD = md; best = [x, y]; }
  }
  L.x = best[0]; L.y = best[1]; L.ltx = L.x; L.lty = L.y; L.vx = L.vy = 0; L.alive = true; L.count = 0; L.grace = 3;
  L.chantT = 0; L.chantCd = 0; L.paradeT = 0; L.tseq = 0; L.ai.tx = L.x; L.ai.ty = L.y;
}
// neutrals arrive in small groups: more fun to sweep than a uniform sprinkle
function spawnClump(w, k) {
  const [cx, cy] = freePoint(w, 14);
  for (let j = 0; j < k; j++) {
    const a = w.rng() * 6.283, r = 4 + w.rng() * 16;
    const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
    addPerson(w, blockedPad(w, x, y, 4) ? cx : x, blockedPad(w, x, y, 4) ? cy : y, -1);
  }
}
function addPerson(w, x, y, team) {
  if (w.n >= CAP) return -1;
  const i = w.n++; w.x[i] = x; w.y[i] = y; w.vx[i] = 0; w.vy[i] = 0; w.team[i] = team; w.tseq[i] = -1; w.cool[i] = 0;
  return i;
}
const eff = (L) => (L.count + 1) * (L.chantT > 0 ? CHANT_MUL : 1);
export const leaderSpeed = (w, L) => 168 * (1 - Math.min(0.3, L.count / 1600)) * (L.chantT > 0 ? 0.8 : 1) * (has(L, 2) ? 1 + SKATE * Math.min(1, 120 / Math.max(1, L.count)) : 1) * (L.isPlayer && !L.auto ? 1 : w.cfg.speed);

export function chant(w, L) {
  if (!L.alive || L.chantCd > 0) return false;
  L.chantT = CHANT_T; L.chantCd = L.chantMax = CHANT_CD * (has(L, 1) ? DRUM_CD : 1); w.events.push({ type: 'chant', team: L.id, x: L.x, y: L.y }); return true;
}

export function respawnPlayer(w) {
  const p = w.leaders[0]; placeLeader(w, p); w.playerDead = false; w.captor = null;
}

export function standings(w) {
  return w.leaders.filter(L => L.alive || L.isPlayer).map(L => ({ id: L.id, name: L.name, color: L.color, count: L.alive ? L.count : 0, isPlayer: L.isPlayer }))
    .sort((a, b) => b.count - a.count || (a.isPlayer ? -1 : 1));
}

// Teams: totals per team, biggest first. Your team is side 0.
export function teamStandings(w) {
  if (w.mode !== 'teams') return null;
  const out = w.teams.map(T => ({ side: T.id, name: T.name, color: T.color, count: 0, isMine: T.id === 0 }));
  for (const L of w.leaders) if (L.alive) out[L.side].count += L.count;
  return out.sort((a, b) => b.count - a.count || (a.isMine ? -1 : 1));
}
export const allied = (w, a, b) => w.side[a] === w.side[b];

// ---------------- main step ----------------
export function step(w, dt, input) {
  if (w.over) return;
  w.events.length = 0;
  w.t += dt;
  const L0 = w.leaders;
  // recount teams
  for (const L of L0) { L.count = 0; L.has.fill(0); }
  for (const i of w.specials) if (w.team[i] >= 0) L0[w.team[i]].has[w.kind[i]]++;
  const busk = w.specials.filter(i => w.kind[i] === 4 && w.team[i] >= 0);
  for (const L of L0) stepParade(w, L, dt);
  const parades = L0.filter(L => L.alive && L.paradeT > 0);
  let neutrals = 0;
  for (let i = 0; i < w.n; i++) { const t = w.team[i]; if (t >= 0) L0[t].count++; else neutrals++; }
  w.neutrals = neutrals;
  for (const L of L0) { L.rad = 6 + Math.sqrt(L.count) * 4.3; if (L.alive && L.count > L.stats.peak) L.stats.peak = L.count; }
  if (w.mode !== 'ffa' || w.map === 'isle') teamPressure(w); // Teams: per team; Curfew: per crowd (the last lit square would otherwise go to one giant)

  if ((w.densT -= dt) <= 0) { w.densT = 0.5; computeDensity(w); }

  // leaders
  for (const L of L0) {
    if (!L.alive) { if ((!L.isPlayer || L.auto) && (L.respawn -= dt) <= 0) placeLeader(w, L); continue; }
    L.grace = Math.max(0, L.grace - dt); L.chantT = Math.max(0, L.chantT - dt); L.chantCd = Math.max(0, L.chantCd - dt);
    let dx = 0, dy = 0, mag = 0;
    if (L.isPlayer && !L.auto) {
      if (input) { dx = input.dx; dy = input.dy; mag = Math.min(1, Math.hypot(dx, dy)); if (input.chant) chant(w, L); }
    } else {
      botThink(w, L, dt);
      if (w.map === 'isle') keepOnIsle(L);
      if (w.zone) keepInLight(w, L);
      const rt = riverRoute(w, L, L.ai.tx, L.ai.ty);
      dx = (rt ? rt[0] : L.ai.tx) - L.x; dy = (rt ? rt[1] : L.ai.ty) - L.y; const d = Math.hypot(dx, dy); mag = d < 8 ? 0 : Math.min(1, d / 40);
      if (mag > 0) { const s = steer(w, L, dx / d, dy / d); dx = s[0]; dy = s[1]; }
    }
    const dl = Math.hypot(dx, dy);
    const sp = leaderSpeed(w, L) * mag;
    const tvx = dl > 1e-6 ? dx / dl * sp : 0, tvy = dl > 1e-6 ? dy / dl * sp : 0;
    const k = Math.min(1, 10 * dt);
    L.vx += (tvx - L.vx) * k; L.vy += (tvy - L.vy) * k;
    let nx = L.x + L.vx * dt, ny = L.y + L.vy * dt;
    [nx, ny] = pushOut(w, nx, ny, 7);
    L.x = nx; L.y = ny;
    if (Math.abs(L.vx) + Math.abs(L.vy) > 10) L.face = Math.atan2(L.vy, L.vx);
    if ((L.x - L.ltx) ** 2 + (L.y - L.lty) ** 2 > 18 * 18 || L.tseq === 0) {
      const kk = (L.tseq % TR) * 2; L.trail[kk] = L.x; L.trail[kk + 1] = L.y; L.tseq++; L.ltx = L.x; L.lty = L.y;
    }
  }

  // people: steering + integration
  const { x, y, vx, vy, team, tseq, cool } = w;
  const n = w.n, frame = (w.frame = (w.frame || 0) + 1);
  const isleMap = w.map === 'isle';
  for (let i = 0; i < n; i++) {
    const t = team[i];
    if (cool[i] > 0) cool[i] -= dt;
    if (t < 0) { // neutral wander
      let a = Math.atan2(vy[i], vx[i]) + (w.rng() - 0.5) * 3 * dt;
      const sp = 14;
      vx[i] += (Math.cos(a) * sp - vx[i]) * 0.5 * dt * 4; vy[i] += (Math.sin(a) * sp - vy[i]) * 0.5 * dt * 4;
      if (vx[i] === 0 && vy[i] === 0) { vx[i] = (w.rng() - 0.5) * 10; vy[i] = (w.rng() - 0.5) * 10; }
      if (isleMap && seaAhead(w, x[i] + vx[i] * 3, y[i] + vy[i] * 3)) { // Isle: turn back inland instead of lining the shore
        const cx = ISLE_C - x[i], cy = ISLE_C - y[i], cd = Math.hypot(cx, cy) + 1e-6; vx[i] = cx / cd * sp; vy[i] = cy / cd * sp;
      }
      for (const L of parades) { // everyone wants to join a parade
        const bx = L.x - x[i], by = L.y - y[i], bd = bx * bx + by * by;
        if (bd < PARADE_R * PARADE_R && bd > 1) { const q = 150 / Math.sqrt(bd); vx[i] = bx * q; vy[i] = by * q; break; }
      }
      for (const b of busk) { // a busker draws a small audience
        const bx = x[b] - x[i], by = y[b] - y[i], bd = bx * bx + by * by;
        if (bd < BUSK_R * BUSK_R && bd > 1) { const q = 60 / Math.sqrt(bd); vx[i] = bx * q; vy[i] = by * q; break; }
      }
    } else {
      const L = L0[t];
      let tx = L.x, ty = L.y, s = tseq[i];
      if (s >= 0) {
        if (s < L.tseq - TR || s >= L.tseq) s = -1;
        else {
          // staggered line-of-sight check: drop the trail as soon as the leader is visible
          if (((i + frame) & 7) === 0 && clearLine(w, x[i], y[i], L.x, L.y)) s = -1;
          else {
            let kk = (s % TR) * 2; tx = L.trail[kk]; ty = L.trail[kk + 1];
            let d0 = (tx - x[i]) ** 2 + (ty - y[i]) ** 2;
            while (s + 1 < L.tseq) { // skip ahead when the next point is as close or we've arrived
              const k2 = ((s + 1) % TR) * 2, d1 = (L.trail[k2] - x[i]) ** 2 + (L.trail[k2 + 1] - y[i]) ** 2;
              if (d0 < 30 * 30 || d1 <= d0) { s++; tx = L.trail[k2]; ty = L.trail[k2 + 1]; d0 = d1; } else break;
            }
            if (s + 1 >= L.tseq && d0 < 30 * 30) { s = -1; tx = L.x; ty = L.y; }
          }
        }
        tseq[i] = s;
      }
      const dx = tx - x[i], dy = ty - y[i], d = Math.sqrt(dx * dx + dy * dy) + 1e-6;
      const core = s >= 0 ? 0 : L.rad * 0.7;
      const maxV = leaderSpeed(w, L) * (s >= 0 ? 1.55 : 1.35) + 25;
      const sp = d < core ? 0 : Math.min(maxV, (d - core) * (d < L.rad ? 1.1 : 2.4));
      const k = Math.min(1, 7 * dt);
      vx[i] += (dx / d * sp - vx[i]) * k; vy[i] += (dy / d * sp - vy[i]) * k;
    }
    x[i] += vx[i] * dt; y[i] += vy[i] * dt;
  }

  // grid (counting sort)
  const cs = w.cellStart, co = w.cellOf, items = w.cellItems;
  cs.fill(0);
  for (let i = 0; i < n; i++) {
    let cx = (x[i] / CELL) | 0, cy = (y[i] / CELL) | 0;
    if (cx < 0) cx = 0; else if (cx >= GW) cx = GW - 1; if (cy < 0) cy = 0; else if (cy >= GW) cy = GW - 1;
    const c = cy * GW + cx; co[i] = c; cs[c + 1]++;
  }
  for (let c = 0; c < GW * GW; c++) cs[c + 1] += cs[c];
  const fillPos = w._fill || (w._fill = new Int32Array(GW * GW));
  fillPos.set(cs.subarray(0, GW * GW));
  for (let i = 0; i < n; i++) items[fillPos[co[i]]++] = i;

  // pair pass: separation + contact
  const effs = w._effs || (w._effs = new Float32Array(L0.length));
  for (const L of L0) effs[L.id] = eff(L);
  w.contact.fill(-1); w.contactN.fill(0);
  const rng = w.rng, side = w.side;
  const pair = (i, j) => {
    const dx = x[j] - x[i], dy = y[j] - y[i], d2 = dx * dx + dy * dy;
    if (d2 >= CONTACT2) return;
    if (d2 < SEP2) {
      if (d2 < 1e-4) { x[j] += (rng() - 0.5) * 2; y[j] += (rng() - 0.5) * 2; }
      else { const d = Math.sqrt(d2), push = (SEP - d) * 0.32 / d;
        x[i] -= dx * push; y[i] -= dy * push; x[j] += dx * push; y[j] += dy * push; }
    }
    const ti = team[i], tj = team[j];
    if (ti === tj) return;
    if (ti < 0) { if (L0[tj].alive) recruit(w, i, tj); return; }
    if (tj < 0) { if (L0[ti].alive) recruit(w, j, ti); return; }
    if (side[ti] === side[tj]) return; // teammates
    // tug of war
    const a = effs[ti], b = effs[tj];
    w.contact[ti] = tj; w.contact[tj] = ti; w.contactN[ti]++; w.contactN[tj]++;
    if (a > b) { if (cool[j] <= 0 && L0[tj].paradeT <= 0 && rng() < (0.35 + 5 * Math.min(0.3, (a - b) / (a + b))) * (has(L0[tj], 3) && L0[tj].count < L0[ti].count ? GUARD : 1) * (w.kind[j] ? LOYAL : 1) * dt) convert(w, j, ti, tj); }
    else if (b > a) { if (cool[i] <= 0 && L0[ti].paradeT <= 0 && rng() < (0.35 + 5 * Math.min(0.3, (b - a) / (a + b))) * (has(L0[ti], 3) && L0[ti].count < L0[tj].count ? GUARD : 1) * (w.kind[i] ? LOYAL : 1) * dt) convert(w, i, tj, ti); }
  };
  for (let cy = 0; cy < GW; cy++) for (let cx = 0; cx < GW; cx++) {
    const c = cy * GW + cx, s0 = cs[c], s1 = cs[c + 1];
    if (s0 === s1) continue;
    for (let a = s0; a < s1; a++) {
      const i = items[a];
      for (let b = a + 1; b < s1; b++) pair(i, items[b]);
      if (cx + 1 < GW) { const c2 = c + 1; for (let b = cs[c2]; b < cs[c2 + 1]; b++) pair(i, items[b]); }
      if (cy + 1 < GW) {
        const c3 = c + GW; for (let b = cs[c3]; b < cs[c3 + 1]; b++) pair(i, items[b]);
        if (cx > 0) { const c4 = c3 - 1; for (let b = cs[c4]; b < cs[c4 + 1]; b++) pair(i, items[b]); }
        if (cx + 1 < GW) { const c5 = c3 + 1; for (let b = cs[c5]; b < cs[c5 + 1]; b++) pair(i, items[b]); }
      }
    }
  }

  // collisions with buildings + map edge; stuck members follow the leader's trail
  for (let i = 0; i < n; i++) {
    let px = x[i], py = y[i];
    if (px < PR) px = PR; else if (px > MAP - PR) px = MAP - PR;
    if (py < PR) py = PR; else if (py > MAP - PR) py = MAP - PR;
    const b = w.blocks[((py / BLOCK) | 0) * NB + ((px / BLOCK) | 0)], r = b.rect;
    if (r && px > r.x0 - PR && px < r.x1 + PR && py > r.y0 - PR && py < r.y1 + PR) {
      const l = px - (r.x0 - PR), rr = (r.x1 + PR) - px, u = py - (r.y0 - PR), dd = (r.y1 + PR) - py;
      const m = Math.min(l, rr, u, dd);
      if (m === l) { px = r.x0 - PR; if (vx[i] > 0) vx[i] = 0; } else if (m === rr) { px = r.x1 + PR; if (vx[i] < 0) vx[i] = 0; }
      else if (m === u) { py = r.y0 - PR; if (vy[i] > 0) vy[i] = 0; } else { py = r.y1 + PR; if (vy[i] < 0) vy[i] = 0; }
      const t = team[i];
      if (t >= 0 && tseq[i] < 0) {
        const L = L0[t];
        if ((L.x - px) ** 2 + (L.y - py) ** 2 > (L.rad * 0.6 + 24) ** 2 && !clearLine(w, px, py, L.x, L.y)) tseq[i] = nearestTrail(w, L, px, py);
      }
    }
    x[i] = px; y[i] = py;
  }

  // leaders touch people: recruit neutrals, risk capture by enemies
  for (const L of L0) {
    if (!L.alive) continue;
    const cx0 = Math.max(0, ((L.x - 12) / CELL) | 0), cx1 = Math.min(GW - 1, ((L.x + 12) / CELL) | 0);
    const cy0 = Math.max(0, ((L.y - 12) / CELL) | 0), cy1 = Math.min(GW - 1, ((L.y + 12) / CELL) | 0);
    let captor = -1;
    for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) {
      const c = cy * GW + cx;
      for (let a = cs[c]; a < cs[c + 1]; a++) {
        const i = items[a], t = team[i];
        if (t === L.id) continue;
        if ((x[i] - L.x) ** 2 + (y[i] - L.y) ** 2 > 11 * 11) continue;
        if (t < 0) recruit(w, i, L.id);
        else if (L.grace <= 0 && captor < 0 && w.side[t] !== L.side && L0[t].alive && (L.count === 0 ? L0[t].count >= 2 : effs[L.id] < 0.25 * (1 - (w.grip ? L0[t].press || 0 : 0)) * effs[t])) captor = t;
      }
    }
    if (captor >= 0) capture(w, L, L0[captor]);
  }

  if (w.zone) curfewStep(w, dt);
  plazaStep(w, dt);
  shedStragglers(w, dt);

  // neutral spawning
  if (w.neutrals < w.cfg.neutral && w.n < w.cfg.cap) {
    w.spawnAcc += dt * 36;
    while (w.spawnAcc >= 4) { w.spawnAcc -= 4; spawnClump(w, 4); }
  }

  if (w.t >= ROUND) { w.over = true; w.events.push({ type: 'over' }); }
}

// newest trail point this person can see (falls back to the nearest point)
function nearestTrail(w, L, px, py) {
  let best = -1, bd = 1e12;
  const lo = Math.max(0, L.tseq - TR);
  for (let s = L.tseq - 1; s >= lo; s--) {
    const kk = (s % TR) * 2, d = (L.trail[kk] - px) ** 2 + (L.trail[kk + 1] - py) ** 2;
    if (d < bd) { bd = d; best = s; }
  }
  for (let s = L.tseq - 1; s > best && s >= L.tseq - 24; s--) {
    const kk = (s % TR) * 2;
    if (clearLine(w, px, py, L.trail[kk], L.trail[kk + 1])) return s;
  }
  return best;
}
export function clearLine(w, x0, y0, x1, y1) {
  const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 18);
  for (let k = 1; k < n; k++) { const f = k / n; if (blockedPad(w, x0 + (x1 - x0) * f, y0 + (y1 - y0) * f, 3)) return false; }
  return true;
}

function recruit(w, i, t) {
  if (w.cool[i] > 0 && w.tseq[i] === t) return; // just walked away from this crowd
  const pr = w.zone ? w.leaders[t].press : 0;
  if (pr > 0 && w.rng() < pr * 0.9) { w.tseq[i] = t; w.cool[i] = 2; return; } // Curfew: a crowd hogging the light puts people off
  w.team[i] = t; w.tseq[i] = -1; w.cool[i] = 0.3;
  const L = w.leaders[t]; L.stats.recruits++; L.count++;
  if (t === 0) w.events.push({ type: 'recruit', x: w.x[i], y: w.y[i] });
  if (w.kind[i]) joined(w, i, t, -1);
}
function stepParade(w, L, dt) {
  if (L.paradeT > 0) {
    if ((L.paradeT -= dt) > 0 && L.alive) return;
    L.paradeT = 0;
    for (let k = 1; k < SPECIALS.length; k++) { const i = w.specials.find(i => w.kind[i] === k && w.team[i] === L.id); if (i === undefined) continue; w.team[i] = -1; w.tseq[i] = L.id; w.cool[i] = 6; L.has[k]--; }
    w.events.push({ type: 'paradeEnd', team: L.id });
  } else if (L.alive && L.has[1] && L.has[2] && L.has[3] && L.has[4]) { L.paradeT = L.isPlayer ? PARADE_T : PARADE_T * 0.6; L.stats.parades = (L.stats.parades || 0) + 1; w.events.push({ type: 'parade', team: L.id, x: L.x, y: L.y }); }
}
function joined(w, i, to, from) {
  const L = w.leaders[to]; L.has[w.kind[i]]++; if (from >= 0) w.leaders[from].has[w.kind[i]]--;
  L.stats.specials = (L.stats.specials || 0) + 1;
  if (to === 0 || from === 0) w.events.push({ type: 'special', kind: w.kind[i], x: w.x[i], y: w.y[i], to, from });
}
// a huge crowd can't hold everyone it wins over: past 250, some converts just wander off (anti-snowball)
export const scatterChance = (count) => Math.min(0.65, Math.max(0, (count - 180) / 700));
function convert(w, i, to, from) {
  const A = w.leaders[to], B = w.leaders[from];
  w.cool[i] = 0.5; B.count--; B.stats.lost++;
  if (w.rng() < Math.max(scatterChance(A.count), A.press || 0) && !w.kind[i]) {
    w.team[i] = -1; w.tseq[i] = to; w.cool[i] = 4; const a = w.rng() * 6.283; w.vx[i] = Math.cos(a) * 50; w.vy[i] = Math.sin(a) * 50;
    A.stats.scattered = (A.stats.scattered || 0) + 1;
    if (to === 0 || from === 0) w.events.push({ type: 'scatter', x: w.x[i], y: w.y[i], to, from });
    return;
  }
  w.team[i] = to; w.tseq[i] = -1; A.stats.converts++; A.count++;
  if (A.chantT > 0 && (A.count - 1) < (B.count + 1)) A.stats.chantConv++;
  if (w.kind[i]) joined(w, i, to, from);
  if (to === 0 || from === 0) w.events.push({ type: 'convert', x: w.x[i], y: w.y[i], to, from });
}
// absorb: half the victim's crowd joins the captor, the rest scatter back into wanderers (anti-snowball)
function capture(w, L, C) {
  let moved = 0, freed = 0;
  const keep = w.grip ? 0.5 * (1 - (C.press || 0)) : -1; // Curfew / Isle: a dominant crowd keeps less of who it swallows
  for (let i = 0; i < w.n; i++) if (w.team[i] === L.id) {
    w.tseq[i] = -1; w.cool[i] = 0.6;
    if (keep >= 0 ? w.rng() < keep : (moved + freed) % 2 === 0) { w.team[i] = C.id; moved++; if (w.kind[i]) joined(w, i, C.id, L.id); }
    else { w.team[i] = -1; freed++; if (w.kind[i]) L.has[w.kind[i]]--; const a = w.rng() * 6.283; w.vx[i] = Math.cos(a) * 60; w.vy[i] = Math.sin(a) * 60; }
  }
  C.count += moved; L.count = 0; L.alive = false; L.respawn = 4; L.stats.absorbed++;
  C.stats.captures++;
  addPerson(w, L.x, L.y, C.id); // the leader joins the crowd as a member
  w.events.push({ type: 'capture', x: L.x, y: L.y, victim: L.id, captor: C.id, moved, freed });
  if (L.isPlayer && !L.auto) { w.playerDead = true; w.captor = C.id; }
}

// huge crowds lose stragglers: past SHED_AT, members far behind the leader wander off (anti-runaway)
export const SHED_AT = 350;
export const shedRate = (count) => Math.max(0, count - SHED_AT) * 0.015; // people per second
function shedStragglers(w, dt) {
  for (const L of w.leaders) {
    const tp = L.press || 0;
    if (!L.alive || (L.count <= SHED_AT && !(tp > 0 && L.count > 30))) continue;
    L.shedAcc = (L.shedAcc || 0) + (shedRate(L.count) + tp * L.count * TEAM_SHED) * dt;
    let tries = 0;
    while (L.shedAcc >= 1 && tries++ < 40) {
      const i = (w.rng() * w.n) | 0;
      if (w.team[i] !== L.id || w.kind[i]) continue;
      if ((w.x[i] - L.x) ** 2 + (w.y[i] - L.y) ** 2 < (L.rad * 0.8) ** 2) continue; // only the outer edge drifts away
      w.team[i] = -1; w.tseq[i] = L.id; w.cool[i] = 4; L.count--; L.shedAcc--; L.stats.shed = (L.stats.shed || 0) + 1;
      const a = w.rng() * 6.283; w.vx[i] = Math.cos(a) * 40; w.vy[i] = Math.sin(a) * 40;
      if (L.id === 0) w.events.push({ type: 'shed', x: w.x[i], y: w.y[i] });
    }
  }
}

function plazaStep(w, dt) {
  w.plazaT -= dt;
  if (w.plazaT <= 0) {
    w.plazaT = 0.5;
    for (const p of w.plazas) p.counts.fill(0);
    for (let i = 0; i < w.n; i++) {
      const t = w.team[i]; if (t < 0) continue;
      const px = w.x[i], py = w.y[i];
      for (const p of w.plazas) { const b = w.blocks[p.block]; if (px > b.x0 && px < b.x1 && py > b.y0 && py < b.y1) { p.counts[t]++; break; } }
    }
    for (const p of w.plazas) {
      const prev = p.owner;
      if (w.zone && plazaDark(w, p)) p.owner = -1;
      else if (w.mode === 'teams') p.owner = teamPlazaOwner(w, p);
      else {
        let a = -1, av = 0, bv = 0;
        for (let t = 0; t < p.counts.length; t++) { const v = p.counts[t]; if (v > av) { bv = av; av = v; a = t; } else if (v > bv) bv = v; }
        p.owner = av >= 6 && av > bv * 1.25 && w.leaders[a].alive ? a : (prev >= 0 && p.counts[prev] >= 6 && p.counts[prev] >= av / 1.25 ? prev : -1);
      }
      if (p.owner !== prev) w.events.push({ type: 'plaza', plaza: p.id, owner: p.owner, prev });
    }
  }
  let held = 0;
  for (const p of w.plazas) {
    if (p.owner < 0) continue;
    const L = w.leaders[p.owner]; if (!L.alive) { p.owner = -1; continue; }
    if (p.owner === 0) { held++; if (p.stage) L.stats.stageT = (L.stats.stageT || 0) + dt; }
    L.stats.plazaT += dt;
    p.acc += dt;
    if (p.acc >= (w.zone && w.zone.last && p.id === w.zone.plaza ? LAST_RATE : p.rate)) {
      if (w.zone && w.zone.last && p.id === w.zone.plaza) L.stats.lastPop = (L.stats.lastPop || 0) + 1;
      p.acc = 0;
      if (w.n < w.cfg.cap + 300) {
        const b = w.blocks[p.block];
        const i = addPerson(w, b.x0 + 20 + w.rng() * (b.x1 - b.x0 - 40), b.y0 + 20 + w.rng() * (b.y1 - b.y0 - 40), p.owner);
        if (i >= 0) { L.count++; if (p.owner === 0) w.events.push({ type: 'plazaPop', x: w.x[i], y: w.y[i] }); }
      }
    }
  }
  if (held >= 4) w.leaders[0].stats.allPlazas = true;
}

// ---------- Curfew: the street lights go out from the edges ----------
// the lit circle holds still for ZONE_T0 s, then shrinks to ZONE_R1 by ZONE_T1. In the dark, followers drift home
// (become wanderers) and wanderers leave for the lit streets.
// Last Light: for the final 20 s the plaza the circle closes on pays 4 people a second
export const LAST_LIGHT_T = 130, LAST_RATE = 0.25;
export const ZONE_T0 = 25, ZONE_T1 = 140, ZONE_R1 = 650, DARK_LEAVE = 0.18;
export function zoneRadius(Z, t) {
  if (t <= ZONE_T0) return Z.r0;
  const f = Math.min(1, (t - ZONE_T0) / (ZONE_T1 - ZONE_T0));
  return Z.r0 + (Z.r1 - Z.r0) * (1 - (1 - f) * (1 - f * 0.35)); // a bit faster early, gentler at the end
}
export const inLight = (w, x, y) => !w.zone || (x - w.zone.cx) ** 2 + (y - w.zone.cy) ** 2 < w.zone.r * w.zone.r;
function plazaDark(w, p) { const b = w.blocks[p.block]; return !inLight(w, (b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2); }
function curfewStep(w, dt) {
  const Z = w.zone; Z.r = zoneRadius(Z, w.t);
  if (!Z.last && w.t >= LAST_LIGHT_T) { Z.last = true; w.events.push({ type: 'lastLight' }); }
  if ((Z.acc += dt) < 0.25) return;
  const st = Z.acc; Z.acc = 0;
  const r2 = Z.r * Z.r, pLeave = DARK_LEAVE * st, pMove = 0.5 * st;
  for (let i = 0; i < w.n; i++) {
    const dx = w.x[i] - Z.cx, dy = w.y[i] - Z.cy; if (dx * dx + dy * dy < r2) continue;
    const t = w.team[i];
    if (t >= 0) {
      if (w.rng() >= pLeave) continue;
      const L = w.leaders[t]; w.team[i] = -1; w.tseq[i] = t; w.cool[i] = 2; L.count--; L.stats.dark = (L.stats.dark || 0) + 1; if (w.kind[i]) L.has[w.kind[i]]--;
      const a = Math.atan2(dy, dx); w.vx[i] = Math.cos(a) * 40; w.vy[i] = Math.sin(a) * 40;
      if (t === 0) w.events.push({ type: 'dark', x: w.x[i], y: w.y[i] });
    } else if (w.cool[i] <= 0 && w.rng() < pMove && (dx * dx + dy * dy) > (Z.r + 50) ** 2) {
      const [x, y] = freePoint(w, 6); w.x[i] = x; w.y[i] = y; w.vx[i] = w.vy[i] = 0; // went home; someone new turns up in the light
    }
  }
}
// bots aim inside where the light will be in a few seconds
function keepInLight(w, L) {
  const Z = w.zone, ai = L.ai, lim = Math.max(70, zoneRadius(Z, w.t + 5) - 50 - L.rad * 0.6);
  const dx = ai.tx - Z.cx, dy = ai.ty - Z.cy, d = Math.hypot(dx, dy);
  if (d > lim) { ai.tx = Z.cx + dx / d * lim; ai.ty = Z.cy + dy / d * lim; ai.ti = -1; }
}

// Teams: a side holds a plaza with its combined people; the free follower goes to that side's biggest crowd there
function teamPlazaOwner(w, p) {
  const sc = w._sideCounts; sc.fill(0);
  for (let t = 0; t < p.counts.length; t++) sc[w.side[t]] += p.counts[t];
  let a = -1, av = 0, bv = 0;
  for (let k = 0; k < sc.length; k++) { const v = sc[k]; if (v > av) { bv = av; av = v; a = k; } else if (v > bv) bv = v; }
  const prev = p.owner, ps = prev >= 0 ? w.side[prev] : -1;
  const own = av >= 6 && av > bv * 1.25 ? a : (ps >= 0 && sc[ps] >= 6 && sc[ps] >= av / 1.25 ? ps : -1);
  if (own < 0) return -1;
  if (own === ps && w.leaders[prev].alive && p.counts[prev] > 0) return prev;
  let best = -1, bc = 0;
  for (let t = 0; t < p.counts.length; t++) if (w.side[t] === own && w.leaders[t].alive && p.counts[t] > bc) { bc = p.counts[t]; best = t; }
  return best;
}

// Teams anti-runaway: once a team holds more than TEAM_FAIR of everyone in crowds, its crowds start losing grip:
// converts scatter more and the edges of its crowds drift off. Press runs 0..TEAM_PRESS_MAX.
export const TEAM_FAIR = 0.34, TEAM_PRESS_MAX = 0.75, TEAM_SHED = 0.02;
// Isle free-for-all: the small island snowballs, so a crowd past 20% of everyone loses grip (scatter + edge drift)
export const islePress = (share) => Math.min(0.75, Math.max(0, (share - 0.2) * 3));
export const CURFEW_FAIR = 0.15, CURFEW_PRESS_MAX = 0.85;
export const curfewPress = (share) => Math.min(CURFEW_PRESS_MAX, Math.max(0, (share - CURFEW_FAIR) * 4));
export const teamPress = (share) => Math.min(TEAM_PRESS_MAX, Math.max(0, (share - TEAM_FAIR) * 2.5));
function teamPressure(w) {
  const tot = w._sideCounts; tot.fill(0); let all = 0;
  for (const L of w.leaders) if (L.alive) { tot[L.side] += L.count; all += L.count; }
  w.sidePress = w.sidePress || new Float32Array(w.nSides);
  const cf = w.mode === 'curfew', isle = w.mode === 'ffa'; // free-for-all only gets here on Isle
  for (let k = 0; k < w.nSides; k++) w.sidePress[k] = all > 200 ? (cf ? curfewPress(tot[k] / all) : isle ? islePress(tot[k] / all) : teamPress(tot[k] / all)) : 0;
  for (const L of w.leaders) L.press = w.sidePress[L.side];
}

function computeDensity(w) {
  const d = w.density; d.fill(0);
  for (let i = 0; i < w.n; i++) if (w.team[i] < 0) {
    const cx = Math.min(DG - 1, (w.x[i] / DCELL) | 0), cy = Math.min(DG - 1, (w.y[i] / DCELL) | 0); d[cy * DG + cx]++;
  }
}

function pushOut(w, x, y, pad) {
  if (x < pad) x = pad; else if (x > MAP - pad) x = MAP - pad;
  if (y < pad) y = pad; else if (y > MAP - pad) y = MAP - pad;
  const b = w.blocks[((y / BLOCK) | 0) * NB + ((x / BLOCK) | 0)], r = b.rect;
  if (r && x > r.x0 - pad && x < r.x1 + pad && y > r.y0 - pad && y < r.y1 + pad) {
    const l = x - (r.x0 - pad), rr = (r.x1 + pad) - x, u = y - (r.y0 - pad), dd = (r.y1 + pad) - y, m = Math.min(l, rr, u, dd);
    if (m === l) x = r.x0 - pad; else if (m === rr) x = r.x1 + pad; else if (m === u) y = r.y0 - pad; else y = r.y1 + pad;
  }
  return [x, y];
}

// obstacle-aware heading: probe ahead, rotate until clear
function steer(w, L, dx, dy) {
  const probe = 46;
  const angs = [0, 0.45, -0.45, 0.9, -0.9, 1.35, -1.35, 1.8, -1.8, 2.4, -2.4];
  const base = Math.atan2(dy, dx);
  for (const a0 of angs) {
    const a = base + a0 * L.ai.side;
    const cx = Math.cos(a), cy = Math.sin(a);
    if (!blockedPad(w, L.x + cx * probe, L.y + cy * probe, 9) && !blockedPad(w, L.x + cx * probe * 0.5, L.y + cy * probe * 0.5, 9)) return [cx, cy];
  }
  L.ai.side = -L.ai.side;
  return [dx, dy];
}

// ---------------- bots ----------------
function botThink(w, L, dt) {
  const ai = L.ai;
  // reactive chant: when touching a rival, chant if it wins or flips the tug
  const foe = w.contact[L.id];
  if (foe >= 0 && L.chantCd <= 0 && L.chantT <= 0 && w.rng() < ai.skill * dt * 3) {
    const a = L.count + 1, b = eff(w.leaders[foe]);
    if ((a < b && a * CHANT_MUL > b) || (a > b && ai.skill > 0.8)) chant(w, L);
  }
  if (ai.mode === 'gather' && ai.ti >= 0 && (w.team[ai.ti] !== -1 || (L.x - w.x[ai.ti]) ** 2 + (L.y - w.y[ai.ti]) ** 2 < 100)) { ai.ti = -1; ai.t = Math.min(ai.t, w.cfg.react * 0.3); }
  else if (ai.mode === 'gather' && ai.ti >= 0) { ai.tx = w.x[ai.ti]; ai.ty = w.y[ai.ti]; }
  ai.t -= dt; if (ai.t > 0) return;
  ai.t = w.cfg.react * (0.7 + w.rng() * 0.6);
  const s = L.count + 1;
  if (w.rng() > ai.skill * 0.85 + 0.25) { // a lapse: wander somewhere nearby
    ai.mode = 'wander'; ai.tx = clampM(L.x + (w.rng() - 0.5) * 500); ai.ty = clampM(L.y + (w.rng() - 0.5) * 500); return;
  }
  let threat = null, tSc = 0, tD = 0, prey = null, pSc = 0;
  const sight = 380 + 200 * ai.skill + L.rad;
  const teams = w.mode === 'teams';
  let assist = null, aSc = 0;
  for (const o of w.leaders) {
    if (o === L || !o.alive) continue;
    const d = Math.hypot(o.x - L.x, o.y - L.y);
    if (d > sight + o.rad) continue;
    if (o.side === L.side) {
      // Teams: pile into a teammate's clash when the two of you outnumber the rival
      const f = w.contact[o.id];
      if (teams && f >= 0 && s > 8 && d < 700) { const F = w.leaders[f], sc = (s + o.count + 1) / (F.count + 1);
        if (sc > 1.2 && sc > aSc && w.side[f] !== L.side) { aSc = sc; assist = F; } }
      continue;
    }
    const os = o.count + 1;
    if (os > s * 1.12 && os > 4 && o.grace <= 0) { const sc = (os / s) / (d + 1); if (sc > tSc) { tSc = sc; threat = o; tD = d; } }
    else if (os * 1.3 < s * ai.brave && s > 8 && o.grace <= 0) { const sc = (os + 4) / (d + 120); if (sc > pSc) { pSc = sc; prey = o; } }
  }
  if (threat && tD < threat.rad + L.rad + 140 + 140 * ai.skill) {
    ai.mode = 'flee';
    let ax = L.x - threat.x, ay = L.y - threat.y; const d = Math.hypot(ax, ay) || 1; ax /= d; ay /= d;
    // lean away from edges so bots don't pin themselves in a corner
    const m = 400;
    if (L.x < m) ax += (m - L.x) / m * 1.5; if (L.x > MAP - m) ax -= (L.x - MAP + m) / m * 1.5;
    if (L.y < m) ay += (m - L.y) / m * 1.5; if (L.y > MAP - m) ay -= (L.y - MAP + m) / m * 1.5;
    ai.tx = clampM(L.x + ax * 300); ai.ty = clampM(L.y + ay * 300); return;
  }
  if (assist && w.rng() < 0.4 + ai.skill * 0.5) {
    ai.mode = 'hunt'; ai.tx = clampM(assist.x); ai.ty = clampM(assist.y); return;
  }
  if (prey && w.rng() < 0.55 + ai.skill * 0.45) {
    ai.mode = 'hunt';
    const lead = 0.4 * ai.skill;
    ai.tx = clampM(prey.x + prey.vx * lead); ai.ty = clampM(prey.y + prey.vy * lead); return;
  }
  // plazas: worth holding once you have a crowd
  if (s > 20) {
    let bp = null, bd = 1e9;
    for (const p of w.plazas) {
      if (p.owner === L.id) { if (ai.plaza === p.id && w.rng() < 0.75) { bp = p; bd = 0; } continue; }
      if (p.owner >= 0 && w.side[p.owner] === L.side) continue; // a teammate has it
      const b = w.blocks[p.block], cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, d = Math.hypot(cx - L.x, cy - L.y);
      const own = p.owner >= 0 ? w.leaders[p.owner].count : 0;
      if (w.zone && w.zone.last && p.id === w.zone.plaza && own < s * 1.1) { bd = 0; bp = p; continue; } // everyone wants the last light
      if (d < 700 + 300 * ai.skill && own < s * 0.9 && d < bd) { bd = d; bp = p; }
    }
    if (bp && w.rng() < 0.5 + ai.skill * 0.3) {
      const b = w.blocks[bp.block]; ai.mode = 'plaza'; ai.plaza = bp.id;
      ai.tx = b.x0 + 40 + w.rng() * (b.x1 - b.x0 - 80); ai.ty = b.y0 + 40 + w.rng() * (b.y1 - b.y0 - 80); return;
    }
  }
  // a special person close by is worth a detour
  if (w.rng() < ai.skill) {
    let sp = -1, sd = 420;
    for (const i of w.specials) { if (w.team[i] !== -1 || w.cool[i] > 0) continue; const d = Math.hypot(w.x[i] - L.x, w.y[i] - L.y); if (d < sd) { sd = d; sp = i; } }
    if (sp >= 0) { ai.mode = 'gather'; ai.ti = sp; ai.tx = w.x[sp]; ai.ty = w.y[sp]; return; }
  }
  // gather neutrals: skilled bots go for the nearest wanderer (and retarget the moment it's taken);
  // the rest drift toward dense areas
  ai.mode = 'gather';
  if (w.rng() < 0.35 + ai.skill * 0.65) {
    const ni = nearestNeutral(w, L.x, L.y, 260);
    if (ni >= 0) { ai.ti = ni; ai.tx = w.x[ni]; ai.ty = w.y[ni]; return; }
  }
  ai.ti = -1;
  const cx = (L.x / DCELL) | 0, cy = (L.y / DCELL) | 0, R = 4;
  let best = -1, bsc = 0;
  for (let yy = Math.max(0, cy - R); yy <= Math.min(DG - 1, cy + R); yy++)
    for (let xx = Math.max(0, cx - R); xx <= Math.min(DG - 1, cx + R); xx++) {
      const v = w.density[yy * DG + xx]; if (!v) continue;
      const d = Math.hypot(xx - cx, yy - cy);
      const sc = v / (1 + d * 0.9) * (0.8 + w.rng() * 0.4);
      if (sc > bsc) { bsc = sc; best = yy * DG + xx; }
    }
  if (best >= 0) { ai.tx = clampM(((best % DG) + w.rng()) * DCELL); ai.ty = clampM((((best / DG) | 0) + w.rng()) * DCELL); }
  else { ai.tx = clampM(L.x + (w.rng() - 0.5) * 800); ai.ty = clampM(L.y + (w.rng() - 0.5) * 800); }
}
// nearest neutral within r, using last frame's grid; prefers ones not behind a building
function nearestNeutral(w, px, py, r) {
  const cs = w.cellStart, items = w.cellItems;
  const cx0 = Math.max(0, ((px - r) / CELL) | 0), cx1 = Math.min(GW - 1, ((px + r) / CELL) | 0);
  const cy0 = Math.max(0, ((py - r) / CELL) | 0), cy1 = Math.min(GW - 1, ((py + r) / CELL) | 0);
  let best = -1, bd = r * r;
  for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) {
    const c = cy * GW + cx;
    for (let a = cs[c]; a < cs[c + 1]; a++) {
      const i = items[a]; if (i >= w.n || w.team[i] !== -1) continue;
      let d = (w.x[i] - px) ** 2 + (w.y[i] - py) ** 2;
      if (d < bd && !clearLine(w, px, py, w.x[i], w.y[i])) d *= 2.5;
      if (d < bd) { bd = d; best = i; }
    }
  }
  return best;
}
const clampM = (v) => Math.max(30, Math.min(MAP - 30, v));
