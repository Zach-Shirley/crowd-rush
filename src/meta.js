// Saves, achievements and cosmetics.
export const KEY = 'crowd-rush.save';

export const COLORS = [
  { id: 'coral', name: 'Coral', c: '#ff5a5f', hue: 358 },
  { id: 'sky', name: 'Sky', c: '#3fa9f5', hue: 205 },
  { id: 'lime', name: 'Lime', c: '#8bd346', hue: 92 },
  { id: 'gold', name: 'Gold', c: '#ffc93c', hue: 44 },
  { id: 'violet', name: 'Violet', c: '#9b6bff', hue: 260 },
  { id: 'mint', name: 'Mint', c: '#2ee6b6', hue: 164 },
  { id: 'pink', name: 'Bubblegum', c: '#ff6fcf', hue: 318 },
  { id: 'orange', name: 'Tangerine', c: '#ff8a2b', hue: 27 },
  { id: 'crimson', name: 'Crimson', c: '#e0263f', hue: 352 },
  { id: 'ice', name: 'Ice', c: '#bfefff', hue: 195 },
  { id: 'teal', name: 'Teal', c: '#16b8a6', hue: 174 },
  { id: 'sunset', name: 'Sunset', c: '#ff7e5f', hue: 12 },
  { id: 'rainbow', name: 'Rainbow', c: '#ff5a5f', hue: 0, rainbow: true }, // cycles in free-for-all; Teams uses the base colour
];
export const HATS = [
  { id: 'none', name: 'Bare' }, { id: 'cap', name: 'Cap' }, { id: 'party', name: 'Party hat' }, { id: 'tophat', name: 'Top hat' },
  { id: 'flower', name: 'Flower' }, { id: 'horns', name: 'Horns' }, { id: 'halo', name: 'Halo' }, { id: 'crown', name: 'Crown' },
  { id: 'wizard', name: 'Wizard hat' }, { id: 'beanie', name: 'Beanie' }, { id: 'headphones', name: 'Headset' }, { id: 'lantern', name: 'Lantern' },
  { id: 'straw', name: 'Straw hat' },
];
export const TRAILS = [{ id: 'none', name: 'None' }, { id: 'dust', name: 'Dust' }, { id: 'confetti', name: 'Confetti' }, { id: 'stars', name: 'Stars' }, { id: 'hearts', name: 'Hearts' },
  { id: 'notes', name: 'Notes' }, { id: 'bubbles', name: 'Bubbles' }];

// [id, name, description, reward kind, reward id]
export const ACHS = [
  ['first', 'First Follower', 'Recruit your first person', 'hat', 'cap'],
  ['c50', 'Block Party', 'Reach a crowd of 50', 'color', 'gold'],
  ['c150', 'Street Parade', 'Reach a crowd of 150', 'color', 'violet'],
  ['c300', 'Town Square', 'Reach a crowd of 300', 'hat', 'tophat'],
  ['c600', 'Whole City', 'Reach a crowd of 600', 'hat', 'crown'],
  ['winE', 'Top of the Block', 'Finish 1st on Easy', 'color', 'mint'],
  ['winN', 'Talk of the Town', 'Finish 1st on Normal', 'trail', 'confetti'],
  ['winH', 'Mayor of the Map', 'Finish 1st on Hard', 'hat', 'halo'],
  ['cap1', 'Swallowed Whole', 'Absorb a rival leader', 'color', 'orange'],
  ['cap5', 'Pied Piper', 'Absorb 5 leaders in one round', 'trail', 'stars'],
  ['conv100', 'Persuader', 'Win over 100 rival members in one round', 'color', 'pink'],
  ['chant', 'Louder Together', 'While smaller, win over 10 rivals by chanting', 'hat', 'party'],
  ['plaza', 'Square Holder', 'Hold plazas for 40 s in one round', 'color', 'crimson'],
  ['allp', 'Four Corners', 'Hold four plazas at once', 'hat', 'flower'],
  ['comeback', 'Comeback', 'Get absorbed, then still finish top 3', 'trail', 'dust'],
  ['rounds10', 'Regular', 'Play 10 rounds', 'color', 'ice'],
  ['stage', 'Headliner', 'Hold the Festival Main Stage for 20 s in one round', 'trail', 'hearts'],
  ['clean', 'Untouchable', 'Finish a Normal or Hard round without being absorbed', 'hat', 'horns'],
  ['teamWin', 'Team Spirit', 'Win a Teams round', 'hat', 'wizard'],
  ['mvp', 'Captain', "End a Teams round as your team's biggest crowd", 'trail', 'notes'],
  ['teamCap', 'Backup Band', 'Absorb 3 rival leaders in one Teams round', 'color', 'teal'],
  ['festWin', 'Festival Favourite', 'Finish 1st in a free-for-all on the Festival map', 'hat', 'headphones'],
  ['conv300', 'Silver Tongue', 'Win over 300 rival members in one round', 'trail', 'bubbles'],
  ['daily1', 'Daily Paper', 'Meet the Daily goal', 'hat', 'beanie'],
  ['streak5', 'On a Roll', 'Reach a 5-day Daily streak', 'color', 'sunset'],
  ['nightOwl', 'Night Owl', 'Finish top 3 in a Curfew round', 'hat', 'lantern'],
  ['islander', 'Island Life', 'Finish top 3 on the Isle (your team 1st in Teams)', 'hat', 'straw'],
  ['collector', 'Collector', 'Earn 15 other awards', 'color', 'rainbow'],
];

const DEFAULT = () => ({
  v: 1, name: '', diff: 'normal', map: 'city', mode: 'ffa', muted: false, color: 'coral', hat: 'none', trail: 'none',
  best: { easy: 0, normal: 0, hard: 0 }, wins: { easy: 0, normal: 0, hard: 0 }, teamWins: 0, daily: { last: '', streak: 0, best: 0, day: '', tries: 0, top: 0, done: false }, ach: {}, rounds: 0, totalRecruits: 0, seenHelp: false,
});

export function load() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { s = null; }
  const d = DEFAULT();
  if (!s || typeof s !== 'object') return d;
  const out = { ...d, ...s, best: { ...d.best, ...(s.best || {}) }, wins: { ...d.wins, ...(s.wins || {}) }, ach: { ...(s.ach || {}) } };
  if (!COLORS.some(c => c.id === out.color)) out.color = 'coral';
  if (!['city', 'festival', 'river', 'isle'].includes(out.map)) out.map = 'city';
  if (!['ffa', 'teams', 'curfew'].includes(out.mode)) out.mode = 'ffa';
  if (typeof out.teamWins !== 'number') out.teamWins = 0;
  out.daily = { ...d.daily, ...(s.daily && typeof s.daily === 'object' ? s.daily : {}) };
  if (!HATS.some(c => c.id === out.hat)) out.hat = 'none';
  if (!TRAILS.some(c => c.id === out.trail)) out.trail = 'none';
  return out;
}
export const modeName = (m) => m === 'teams' ? 'Teams' : m === 'curfew' ? 'Curfew' : 'free-for-all';
// city bests keep the v1 keys (best.easy etc.); festival bests are best['festival:normal']; Teams bests are best['teams:city:normal']
export const bestKey = (map, diff, mode) => mode === 'teams' || mode === 'curfew' ? `${mode}:${map}:${diff}` : map !== 'city' ? `${map}:${diff}` : diff;
export const mapName = (m) => m === 'festival' ? 'Festival' : m === 'river' ? 'Riverside' : m === 'isle' ? 'Isle' : 'City';
export function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* storage full or blocked */ } }

const FREE = { color: ['coral', 'sky', 'lime'], hat: ['none'], trail: ['none'] };
export function unlocked(s, kind, id) {
  if (FREE[kind].includes(id)) return true;
  const a = ACHS.find(a => a[3] === kind && a[4] === id);
  return !!(a && s.ach[a[0]]);
}
export function unlockText(kind, id) {
  const a = ACHS.find(a => a[3] === kind && a[4] === id);
  return a ? `${a[1]}: ${a[2]}` : '';
}

// in-round checks (called every frame), return newly earned ids
export function checkLive(s, w) {
  const p = w.leaders[0], st = p.stats, got = [];
  const give = (id) => { if (!s.ach[id]) { s.ach[id] = Date.now(); got.push(id); } };
  if (st.recruits >= 1) give('first');
  if (st.peak >= 50) give('c50');
  if (st.peak >= 150) give('c150');
  if (st.peak >= 300) give('c300');
  if (st.peak >= 600) give('c600');
  if (st.captures >= 1) give('cap1');
  if (st.captures >= 5) give('cap5');
  if (st.converts >= 100) give('conv100');
  if (st.chantConv >= 10) give('chant');
  if (st.plazaT >= 40) give('plaza');
  if (st.allPlazas) give('allp');
  if ((st.stageT || 0) >= 20) give('stage');
  if (st.converts >= 300) give('conv300');
  if (w.mode === 'teams' && st.captures >= 3) give('teamCap');
  collector(s, give);
  return got;
}
// ---------- Daily: one seeded round per local day, same city and rivals for everyone; meet the goal on consecutive days for a streak
const SETUPS = [['city', 'ffa'], ['festival', 'teams'], ['festival', 'ffa'], ['city', 'teams']];
// from 2026-12-18 Riverside joins: a six-day cycle (days before keep the old four-day cycle)
const SETUPS6 = [['festival', 'teams'], ['river', 'ffa'], ['city', 'teams'], ['festival', 'ffa'], ['river', 'teams'], ['city', 'ffa']];
const SIX_FROM = '2026-12-18';
// from 2026-12-19 Isle joins: an eight-day cycle (days before keep their setups)
const SETUPS8 = [['isle', 'ffa'], ['city', 'teams'], ['festival', 'ffa'], ['river', 'teams'], ['city', 'ffa'], ['isle', 'teams'], ['festival', 'teams'], ['river', 'ffa']];
const EIGHT_FROM = '2026-12-19';
const pad = (n) => String(n).padStart(2, '0');
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dayNum = (key) => { const [y, m, dd] = key.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, dd) / 864e5); };
export function dailySetup(key = dayKey()) {
  const n = dayNum(key), d6 = n - dayNum(SIX_FROM), d8 = n - dayNum(EIGHT_FROM);
  const [map, mode] = d8 >= 0 ? SETUPS8[d8 % 8] : d6 >= 0 ? SETUPS6[d6 % 6] : SETUPS[((n % 4) + 4) % 4];
  let h = 2166136261; for (const ch of 'crowd-rush:' + key) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return { key, seed: h >>> 0, map, mode, diff: 'normal', goal: mode === 'teams' ? 1 : 3 };
}
export const dailyGoalText = (ds) => ds.mode === 'teams' ? 'your team finishes 1st' : 'finish in the top 3';
// streak counts only if the last goal day was today or yesterday
export function liveStreak(s, key = dayKey()) {
  const dd = s.daily; if (!dd.last) return 0;
  const gap = dayNum(key) - dayNum(dd.last); return gap <= 1 ? dd.streak : 0;
}
// call at the end of every Daily round; returns {met, first, streak}
export function recordDaily(s, ds, rank, final) {
  const dd = s.daily;
  if (dd.day !== ds.key) { dd.day = ds.key; dd.tries = 0; dd.top = 0; dd.done = false; }
  dd.tries++; dd.top = Math.max(dd.top, final);
  const met = rank <= ds.goal; let first = false;
  if (met && !dd.done) {
    first = true; dd.done = true;
    const gap = dd.last ? dayNum(ds.key) - dayNum(dd.last) : 99;
    dd.streak = gap === 1 ? dd.streak + 1 : gap === 0 ? dd.streak : 1;
    dd.last = ds.key; dd.best = Math.max(dd.best, dd.streak);
  }
  return { met, first, streak: liveStreak(s, ds.key) };
}

const collector = (s, give) => { if (Object.keys(s.ach).filter(k => k !== 'collector').length >= 15) give('collector'); };
// rank is your crowd's place in free-for-all, your team's place in Teams; mvp = you ended as your team's biggest crowd
export function checkEnd(s, w, rank, mvp) {
  const p = w.leaders[0], got = [];
  const give = (id) => { if (!s.ach[id]) { s.ach[id] = Date.now(); got.push(id); } };
  if (w.mode === 'teams') {
    if (rank === 1) give('teamWin');
    if (mvp) give('mvp');
    if (rank === 1 && w.map === 'isle') give('islander');
  } else {
    if (rank === 1) give(w.diff === 'easy' ? 'winE' : w.diff === 'normal' ? 'winN' : 'winH');
    if (rank === 1 && w.map === 'festival') give('festWin');
    if (p.stats.absorbed > 0 && rank <= 3) give('comeback');
    if (w.mode === 'curfew' && rank <= 3) give('nightOwl');
    if (w.map === 'isle' && rank <= 3) give('islander');
  }
  if (s.rounds >= 10) give('rounds10');
  if (p.stats.absorbed === 0 && w.diff !== 'easy') give('clean');
  if (s.daily.done && s.daily.day === s.daily.last && s.daily.last) give('daily1');
  if (s.daily.best >= 5) give('streak5');
  collector(s, give);
  return got;
}
