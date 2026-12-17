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
  { id: 'rainbow', name: 'Rainbow', c: '#ff5a5f', hue: 0, rainbow: true }, // cycles in free-for-all; Teams uses the base colour
];
export const HATS = [
  { id: 'none', name: 'Bare' }, { id: 'cap', name: 'Cap' }, { id: 'party', name: 'Party hat' }, { id: 'tophat', name: 'Top hat' },
  { id: 'flower', name: 'Flower' }, { id: 'horns', name: 'Horns' }, { id: 'halo', name: 'Halo' }, { id: 'crown', name: 'Crown' },
  { id: 'wizard', name: 'Wizard hat' }, { id: 'headphones', name: 'Headset' },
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
  ['collector', 'Collector', 'Earn 15 other awards', 'color', 'rainbow'],
];

const DEFAULT = () => ({
  v: 1, name: '', diff: 'normal', map: 'city', mode: 'ffa', muted: false, color: 'coral', hat: 'none', trail: 'none',
  best: { easy: 0, normal: 0, hard: 0 }, wins: { easy: 0, normal: 0, hard: 0 }, teamWins: 0, ach: {}, rounds: 0, totalRecruits: 0, seenHelp: false,
});

export function load() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { s = null; }
  const d = DEFAULT();
  if (!s || typeof s !== 'object') return d;
  const out = { ...d, ...s, best: { ...d.best, ...(s.best || {}) }, wins: { ...d.wins, ...(s.wins || {}) }, ach: { ...(s.ach || {}) } };
  if (!COLORS.some(c => c.id === out.color)) out.color = 'coral';
  if (out.map !== 'city' && out.map !== 'festival') out.map = 'city';
  if (out.mode !== 'ffa' && out.mode !== 'teams') out.mode = 'ffa';
  if (typeof out.teamWins !== 'number') out.teamWins = 0;
  if (!HATS.some(c => c.id === out.hat)) out.hat = 'none';
  if (!TRAILS.some(c => c.id === out.trail)) out.trail = 'none';
  return out;
}
// city bests keep the v1 keys (best.easy etc.); festival bests are best['festival:normal']; Teams bests are best['teams:city:normal']
export const bestKey = (map, diff, mode) => mode === 'teams' ? `teams:${map}:${diff}` : map === 'festival' ? `festival:${diff}` : diff;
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
const collector = (s, give) => { if (Object.keys(s.ach).filter(k => k !== 'collector').length >= 15) give('collector'); };
// rank is your crowd's place in free-for-all, your team's place in Teams; mvp = you ended as your team's biggest crowd
export function checkEnd(s, w, rank, mvp) {
  const p = w.leaders[0], got = [];
  const give = (id) => { if (!s.ach[id]) { s.ach[id] = Date.now(); got.push(id); } };
  if (w.mode === 'teams') {
    if (rank === 1) give('teamWin');
    if (mvp) give('mvp');
  } else {
    if (rank === 1) give(w.diff === 'easy' ? 'winE' : w.diff === 'normal' ? 'winN' : 'winH');
    if (rank === 1 && w.map === 'festival') give('festWin');
    if (p.stats.absorbed > 0 && rank <= 3) give('comeback');
  }
  if (s.rounds >= 10) give('rounds10');
  if (p.stats.absorbed === 0 && w.diff !== 'easy') give('clean');
  collector(s, give);
  return got;
}
