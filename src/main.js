import { createWorld, step, standings, teamStandings, respawnPlayer, chant, inLight, ROUND, DIFFS, CHANT_T, SPECIALS, NTEAMS, ZONE_T0 } from './sim.js';
import { createRenderer, render, renderMinimap, addFx, drawHat } from './render.js';
import * as M from './meta.js';
import { sfx, unlock, setMuted } from './audio.js';

const $ = (id) => document.getElementById(id);
const S = M.load();
setMuted(S.muted);

const canvas = $('game');
const R = createRenderer(canvas);
const mm = $('minimap').getContext('2d');
let w = null, state = 'menu', paused = false, last = performance.now();
let hudT = 0, coachT = 0, shedHintT = 0, teamHintT = 0, drainT = 0, drainN = 0, drainWin = 0, drainCd = 0, plazaToastT = -99, lastTickSec = -1, overAt = 0, roundUnlocks = [];
const input = { dx: 0, dy: 0, chant: false };
const keys = new Set();
let pointer = { type: null, active: false, ox: 0, oy: 0, x: 0, y: 0, id: -1, mx: 0, my: 0, mouseIn: false };

const colorOf = (id) => (M.COLORS.find(c => c.id === id) || M.COLORS[0]);
function myColor() { return colorOf(S.color); }
let rainbow = false;

// ---------- round lifecycle ----------
let daily = null; // the Daily setup when this round is the Daily
function startRound(isDaily = !!daily) {
  unlock();
  daily = isDaily ? M.dailySetup() : null;
  const c = myColor(); rainbow = !!c.rainbow;
  const cfg = daily || { diff: S.diff, map: S.map, mode: S.mode };
  w = createWorld({ seed: daily ? daily.seed : undefined, diff: cfg.diff, map: cfg.map, mode: cfg.mode, name: (S.name || 'You').slice(0, 12), playerColor: c.c, playerHue: c.hue, hat: S.hat, trail: S.trail });
  R.fx.length = 0; R.cam.x = w.leaders[0].x; R.cam.y = w.leaders[0].y; R.cam.z = Math.min(R.cw, R.ch) / 460;
  document.documentElement.style.setProperty('--me', c.c);
  state = 'play'; paused = false; toastQ = []; toastBusy = 0; chantTipT = 0; chantTipDone = false; danger = null; R.danger = null; roundUnlocks = []; plazaToastT = -99; lastTickSec = -1; coachT = 0;
  drainT = 0; drainN = 0; drainWin = 0; drainCd = 0;
  teamHintT = cfg.mode === 'teams' && !S.seenTeams ? 8 : 0; if (teamHintT) { S.seenTeams = true; M.save(S); }
  showOnly(null); $('hud').classList.remove('hidden');
  window.__crowd.w = w;
}
function endRound() {
  state = 'over'; overAt = performance.now(); danger = null; R.danger = null; $('coach').classList.remove('warn');
  const st = standings(w), me = w.leaders[0], ts = teamStandings(w);
  const rank = ts ? ts.findIndex(e => e.isMine) + 1 : st.findIndex(e => e.isPlayer) + 1;
  const final = me.alive ? me.count : 0;
  const mates = ts ? w.leaders.filter(L => L.side === 0 && L.alive) : [];
  const mvp = !!ts && final > 0 && mates.every(L => L.count <= final);
  S.rounds++; S.totalRecruits += me.stats.recruits; S.seenHelp = true;
  const bk = M.bestKey(w.map, w.diff, w.mode);
  const prevBest = S.best[bk] || 0, newBest = final > prevBest && prevBest > 0; // only after a first score, so it means something
  if (final > prevBest) S.best[bk] = final;
  if (rank === 1) { if (ts) S.teamWins++; else S.wins[w.diff] = (S.wins[w.diff] || 0) + 1; }
  const dr = daily ? M.recordDaily(S, daily, rank, final) : null;
  const got = M.checkEnd(S, w, rank, mvp); got.forEach(id => onAch(id, true));
  M.save(S);
  sfx.end();
  const where = `${daily ? 'Daily · ' : ''}${w.mode === 'curfew' ? 'Curfew · ' : ''}${M.mapName(w.map)} ${DIFFS[w.diff].label}`;
  if (ts) {
    const mine = ts[rank - 1];
    $('resTitle').textContent = rank === 1 ? 'Your team wins!' : `Your team placed #${rank} of ${NTEAMS}`;
    $('resBig').innerHTML = `${mine.count}<small>in your team · you brought ${final}${mvp ? ' (team captain!)' : ''} · Teams ${where}</small>` +
      `<div class="resTeams">${ts.map((e, i) => `<span class="${e.isMine ? 'me' : ''}"><i style="background:${e.color}"></i>${i + 1}. ${esc(e.name)} <b>${e.count}</b></span>`).join('')}</div>`;
  } else {
    $('resTitle').textContent = rank === 1 ? 'Biggest crowd in town!' : rank <= 3 ? `Podium: #${rank}` : `You placed #${rank}`;
    if (final === 0 && w.playerDead) { // absorbed and never rejoined: lead with the run they had, not a bare 0
      const cap = esc(w.leaders[w.captor].name), pk = me.stats.peak;
      $('resBig').innerHTML = `${pk}<small>${pk ? `your peak crowd · absorbed by ${cap}, so you ended with 0` : `absorbed by ${cap} before you gathered anyone`} · #${rank} of ${w.leaders.length} · ${where}</small><div class="resTip">Next time tap <b>Rejoin</b> after being absorbed: you keep playing with a fresh crowd.</div>`;
    } else $('resBig').innerHTML = `${final}<small>people in your crowd · #${rank} of ${w.leaders.length} · ${where}</small>`;
  }
  if (newBest) $('resBig').insertAdjacentHTML('beforeend', `<div class="newBest">🏆 New best${ts ? ' (you brought)' : ''}: ${final}, was ${prevBest}</div>`);
  const s = me.stats;
  $('resStats').innerHTML = [['Peak crowd', s.peak], ['Recruited (white)', s.recruits], ['Won from rivals', s.converts], ['Lost to rivals', s.lost],
    ['Rivals you absorbed', s.captures], ['Plaza time', Math.round(s.plazaT) + 's'], ['You were absorbed', s.absorbed], ...(w.zone ? [['Went home in the dark', s.dark || 0], ['Drifted off (big crowd)', s.shed || 0]] : []), ['Best final', S.best[bk] || 0]]
    .map(([a, b]) => `<div${newBest && a === 'Best final' ? ' class="hl"' : ''}><span>${a}</span><b>${b}</b></div>`).join('');
  $('resDaily').classList.toggle('hidden', !dr);
  if (dr) $('resDaily').innerHTML = dr.met ? `📅 Daily goal met${dr.first ? '' : ' (already counted today)'} · 🔥 ${dr.streak}-day streak`
    : `📅 Daily goal: ${M.dailyGoalText(daily)}. Not this time: try again, unlimited tries today. 🔥 ${dr.streak}`;
  $('btnAgain').textContent = daily ? 'Retry Daily' : 'Play again';
  const shown = roundUnlocks.slice(0, 3);
  $('resUnlocks').innerHTML = shown.map(id => { const a = M.ACHS.find(x => x[0] === id); return `<div>🏅 ${a[1]} · unlocked ${rewardName(a)}</div>`; }).join('') +
    (roundUnlocks.length > 3 ? `<div>🏅 +${roundUnlocks.length - 3} more: see Awards</div>` : '');
  $('hud').classList.add('hidden'); $('toasts').innerHTML = '';
  showOnly('resultPanel');
}
function rewardName(a) {
  const list = a[3] === 'color' ? M.COLORS : a[3] === 'hat' ? M.HATS : M.TRAILS;
  const it = list.find(x => x.id === a[4]), nm = it ? it.name : a[4], kind = a[3] === 'color' ? 'colour' : a[3];
  return nm.toLowerCase().endsWith(kind) ? nm : `${nm} ${kind}`;
}
function onAch(id, quiet) {
  const a = M.ACHS.find(x => x[0] === id); if (!a) return;
  roundUnlocks.push(id); if (!quiet) toast(`🏅 ${a[1]} · ${rewardName(a)} unlocked`); sfx.ach();
}
// in a round, toasts queue and show one at a time (held while a bigger crowd is on you); menus show them at once
let toastQ = [], toastBusy = 0, chantTipT = 0, chantTipDone = false;
function toast(msg, cls = '') {
  if (state !== 'play') return showToast(msg, cls, 3200);
  toastQ = toastQ.filter(q => q.msg !== msg); toastQ.push({ msg, cls, at: performance.now() });
  if (toastQ.length > 3) toastQ.splice(0, toastQ.length - 3); // drop the oldest if they pile up
}
function showToast(msg, cls, ms) {
  const d = document.createElement('div'); d.className = 'toast ' + cls; d.textContent = msg; $('toasts').appendChild(d);
  setTimeout(() => d.remove(), ms);
}
function pumpToasts(now) {
  if (now < toastBusy || danger) return;
  toastQ = toastQ.filter(q => q.cls !== 'info' || now - q.at < 6000); // stale tips are dropped; awards always show
  const q = toastQ.shift(); if (!q) return;
  showToast(q.msg, q.cls, 2200); toastBusy = now + 2400;
}
// absorb warning: a rival crowd 3x yours (absorbing takes 4x) is right on you. Not in Curfew (its rules are Zach's call)
let danger = null;
function findDanger() {
  const me = w.leaders[0]; if (!me.alive || w.zone || me.grace > 0) return null;
  let best = null;
  for (const L of w.leaders) {
    if (!L.alive || L === me || L.side === me.side || L.count < 6 || L.count < 3 * Math.max(1, me.count)) continue;
    const d = Math.hypot(L.x - me.x, L.y - me.y);
    if (d < me.rad + L.rad + 50 && (!best || L.count > best.count)) best = L;
  }
  return best;
}

// ---------- main loop ----------
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (state === 'play' && !paused) {
    readInput();
    const steps = dt > 0.025 ? 2 : 1;
    for (let k = 0; k < steps; k++) { step(w, dt / steps, w.playerDead ? null : input); handleEvents(); if (w.over) break; }
    input.chant = false;
    const got = M.checkLive(S, w); if (got.length) { got.forEach(onAch); M.save(S); }
    trailFx(dt);
    if (rainbow && w.mode !== 'teams') { const h = (now / 16) % 360; w.leaders[0].color = `hsl(${h | 0} 85% 60%)`; }
    if (w.over) endRound();
  }
  if (w && (state === 'play' || state === 'over')) {
    const me = w.leaders[0];
    const focus = me.alive ? me : (w.captor != null && w.leaders[w.captor].alive ? w.leaders[w.captor] : me);
    render(R, w, { focus }, state === 'play' && !paused ? dt : 0);
    if ((hudT -= dt) <= 0) { hudT = 0.15; danger = findDanger(); R.danger = danger; updateHud(); pumpToasts(now); }
    updateChantBtn();
  } else if (state === 'menu') {
    drawMenuBg(now / 1000);
  }
  requestAnimationFrame(frame);
}

function handleEvents() {
  const me = w.leaders[0];
  for (const e of w.events) {
    switch (e.type) {
      case 'recruit': sfx.pop(); addFx(R, { x: e.x, y: e.y, kind: 'ring', r: 10, life: 0.35 }, '#fff'); break;
      case 'parade': if (e.team === 0) { sfx.parade(); toastQ = []; toast('🎉 All four! Nobody can be won from you for 10 s', 'info'); } else toast(`🎉 ${w.leaders[e.team].name} is on parade: keep clear for a few seconds`, 'info'); break;
      case 'paradeEnd': if (e.team === 0 && me.alive) toast('The parade is over and the four went home. Gather them again!', 'info'); break;
      case 'special': {
        const K = SPECIALS[e.kind];
        if (e.to === 0) { sfx.special(); addFx(R, { x: e.x, y: e.y, kind: 'ring', r: 60, life: 0.7 }, K.color); toast(`${K.icon} ${K.name} joined: ${K.what}`, 'info'); }
        else { addFx(R, { x: e.x, y: e.y, kind: 'ring', r: 40, life: 0.6 }, K.color); toast(`${K.icon} ${w.leaders[e.to].name} won your ${K.name} over`, 'info'); }
        break;
      }
      case 'plazaPop': addFx(R, { x: e.x, y: e.y, kind: 'ring', r: 14, life: 0.5 }, me.color); break;
      case 'convert':
        if (e.to === 0) { sfx.convert(); addFx(R, { x: e.x, y: e.y, kind: 'star', life: 0.5, vy: -20 }, me.color); }
        else { sfx.lose(); addFx(R, { x: e.x, y: e.y, kind: 'dot', life: 0.4 }, w.leaders[e.to].color);
          if (w.t - drainWin > 3) { drainWin = w.t; drainN = 0; }
          if (++drainN >= 12 && w.t > drainCd) { drainT = 3.5; drainCd = w.t + 15; drainN = 0; } }
        break;
      case 'lastLight': sfx.lastLight(); toast('🏮 LAST LIGHT!', 'info'); break;
      case 'dark': addFx(R, { x: e.x, y: e.y, kind: 'ring', r: 10, life: 0.5 }, 'rgba(120,130,170,0.8)'); break;
      case 'shed':
      case 'scatter': addFx(R, { x: e.x, y: e.y, kind: 'ring', r: 12, life: 0.4 }, 'rgba(216,210,196,0.8)'); break;
      case 'chant': if (e.team === 0) sfx.chant(); break;
      case 'capture': {
        const cap = w.leaders[e.captor], vic = w.leaders[e.victim];
        addFx(R, { x: e.x, y: e.y, kind: 'ring', r: 80, life: 0.8 }, cap.color);
        if (e.captor === 0) { sfx.capture(); addFx(R, { x: e.x, y: e.y - 10, kind: 'text', txt: `+${e.moved + 1} ${vic.name}`, life: 1.2 }, '#ffe08a'); toast(`You absorbed ${vic.name}'s crowd (+${e.moved + 1})`, 'info'); }
        if (e.victim === 0) { sfx.absorbed(); showDead(cap, e); }
        break;
      }
      case 'plaza':
        if (e.owner === 0) { sfx.plaza(); if (w.t - plazaToastT > 5) { plazaToastT = w.t; toast('Plaza held: free followers incoming', 'info'); } }
        else if (e.prev === 0 && w.t - plazaToastT > 5) { plazaToastT = w.t; toast('You lost a plaza', 'info'); }
        break;
    }
  }
  const secLeft = Math.ceil(ROUND - w.t);
  if (secLeft <= 10 && secLeft !== lastTickSec && secLeft > 0) { lastTickSec = secLeft; sfx.tick(); }
}

function trailFx(dt) {
  const me = w.leaders[0]; if (!me.alive || S.trail === 'none') return;
  const moving = Math.abs(me.vx) + Math.abs(me.vy) > 40; if (!moving) return;
  me._tacc = (me._tacc || 0) + dt; if (me._tacc < 0.04) return; me._tacc = 0;
  const bx = me.x - Math.cos(me.face) * 9, by = me.y - Math.sin(me.face) * 9;
  if (S.trail === 'dust') addFx(R, { x: bx, y: by, kind: 'ring', r: 8, life: 0.4 }, 'rgba(220,210,190,0.7)');
  else if (S.trail === 'confetti') addFx(R, { x: bx, y: by, kind: 'dot', life: 0.7, vx: (Math.random() - .5) * 40, vy: (Math.random() - .5) * 40 }, `hsl(${(Math.random() * 360) | 0} 90% 65%)`);
  else if (S.trail === 'hearts') addFx(R, { x: bx, y: by, kind: 'heart', life: 0.7, vy: -18, vx: (Math.random() - .5) * 16 }, '#ff6f91');
  else if (S.trail === 'notes') addFx(R, { x: bx, y: by, kind: 'note', txt: Math.random() < 0.5 ? '♪' : '♫', life: 0.8, vy: -26, vx: (Math.random() - .5) * 20 }, `hsl(${(Math.random() * 360) | 0} 80% 75%)`);
  else if (S.trail === 'bubbles') addFx(R, { x: bx + (Math.random() - .5) * 8, y: by, kind: 'bubble', life: 0.8, vy: -16, vx: (Math.random() - .5) * 14 }, 'rgba(170,225,255,0.9)');
  else if (S.trail === 'stars') addFx(R, { x: bx, y: by, kind: 'star', big: true, life: 0.6, vx: (Math.random() - .5) * 20, vy: (Math.random() - .5) * 20 }, '#ffe680');
}

function showDead(cap, e) {
  $('deadTitle').textContent = `Absorbed by ${cap.name}!`;
  const me = w.leaders[0], lost = e ? e.moved + e.freed : 0;
  $('deadText').textContent = `${lost ? `You had ${lost}: ${e.moved} joined them, ${e.freed} scattered back into the streets. ` : 'Your crowd joined theirs. '}Your peak this round: ${me.stats.peak}. Rejoin with a fresh start: ${Math.ceil(ROUND - w.t)} s left on the clock.`;
  showOnly('deadPanel');
}

function updateHud() {
  const me = w.leaders[0];
  const left = Math.max(0, ROUND - w.t), m = Math.floor(left / 60), s = Math.floor(left % 60);
  const tEl = $('timer'); tEl.textContent = `${m}:${String(s).padStart(2, '0')}`; tEl.classList.toggle('low', left <= 15); tEl.classList.toggle('last', !!(w.zone && w.zone.last));
  $('sizeNum').textContent = me.alive ? me.count : 0;
  $('specials').innerHTML = SPECIALS.slice(1).map((K, k) => `<span class="${me.alive && me.has[k + 1] ? 'on' : ''}" style="--k:${K.color}" title="${K.name}: ${K.what}">${K.icon}</span>`).join('') + (me.paradeT > 0 ? `<b class="go">🎉 PARADE ${Math.ceil(me.paradeT)}</b>` : `<b>${me.alive ? me.has.filter(v => v > 0).length : 0} of 4 for a parade</b>`);
  const ts = teamStandings(w);
  if (ts) {
    const tr = ts.findIndex(e => e.isMine) + 1;
    $('myRank').textContent = `Team #${tr} of ${NTEAMS}`;
    let html = ts.map((e, i) => `<li class="${e.isMine ? 'me' : ''}"><i style="background:${e.color}"></i><span>${i + 1}. ${e.isMine ? 'Yours' : esc(e.name)}</span><b>${e.count}</b></li>`).join('');
    const mates = w.leaders.filter(L => L.side === 0 && L.alive).sort((a, b) => b.count - a.count).slice(0, 3);
    html += `<li class="sep tsep">your team</li>` + mates.map(L => `<li class="${L.isPlayer ? 'me' : ''} mate"><i style="background:${L.color}"></i><span>${esc(L.name)}</span><b>${L.count}</b></li>`).join('');
    $('board').innerHTML = html; $('board').classList.add('teams');
  } else {
    $('board').classList.remove('teams');
    const st = standings(w), rank = st.findIndex(e => e.isPlayer) + 1;
    $('myRank').textContent = `#${rank} of ${w.leaders.length}`;
    const top = st.slice(0, 6);
    let html = top.map((e, i) => `<li class="${e.isPlayer ? 'me' : ''}"><i style="background:${e.color}"></i><span>${i + 1}. ${esc(e.name)}</span><b>${e.count}</b></li>`).join('');
    if (rank > 6) html += `<li class="sep">⋯</li><li class="me"><i style="background:${me.color}"></i><span>${rank}. ${esc(me.name)}</span><b>${me.alive ? me.count : 0}</b></li>`;
    $('board').innerHTML = html;
  }
  renderMinimap(mm, w, 120, 0);
  R.avoid = ['btnMute', 'btnPause', 'board', 'topLeft', 'btnChant'].map(id => { const r = $(id).getBoundingClientRect(); return [r.left - 4, r.top - 4, r.right + 4, r.bottom + 4]; });
  coach();
}
const esc = (s) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function coach() {
  const el = $('coach');
  if (!w) { el.classList.add('hidden'); return; }
  const me = w.leaders[0], t = w.t; let msg = '';
  if (me.alive && me.count > 350 && !S.seenShed) { S.seenShed = true; M.save(S); shedHintT = 6; }
  if (daily && w.t < 6) { el.textContent = `Daily: the same map and rivals for everyone today. Goal: ${M.dailyGoalText(daily)}.`; el.classList.remove('hidden'); return; }
  if (teamHintT > 0 && t < 7) { el.textContent = 'Teams: your colour family are teammates. Gang up on the other colours.'; el.classList.remove('hidden'); return; }
  el.classList.toggle('warn', !!danger);
  if (danger) { el.textContent = `⚠ Run! ${danger.name} (${danger.count}) is big enough to swallow your crowd. Steer away!`; el.classList.remove('hidden'); return; }
  const party = me.alive && me.paradeT > 0 && inLight(w, me.x, me.y); el.classList.toggle('party', party);
  if (party) { el.textContent = `🎉 PARADE! Run through the streets: everyone near joins you. ${Math.ceil(me.paradeT)}`; el.classList.remove('hidden'); return; }
  if (w.zone) {
    if (t < ZONE_T0) { el.textContent = `Curfew: the lights go out from the edges in ${Math.ceil(ZONE_T0 - t)} s. Stay inside the lit circle.`; el.classList.remove('hidden'); return; }
    if (w.zone.last && me.alive && inLight(w, me.x, me.y)) {
      const p = w.plazas[w.zone.plaza], mine = p.owner === 0, who = p.owner >= 0 ? `held by ${w.leaders[p.owner].name}` : 'nobody holds it';
      el.textContent = `🏮 LAST LIGHT ${Math.ceil(ROUND - w.t)} s · ${mine ? 'you hold the plaza: +4/s!' : `plaza pays 4×, ${who}`}`; el.classList.remove('hidden'); return; }
    if (me.alive && !inLight(w, me.x, me.y)) { el.textContent = 'You are in the dark: your followers are going home. Get back into the light!'; el.classList.remove('hidden'); return; }
  }
  if (drainT > 0) { drainT -= 0.15; el.textContent = me.count < 5 ? 'A bigger crowd won your people over. Keep away from big crowds and regrow from white wanderers.' : 'You are losing people! A bigger crowd is touching yours: move away or CHANT.'; el.classList.remove('hidden'); return; }
  if (chantTipT > 0) { chantTipT -= 0.15; el.textContent = matchMedia('(pointer: coarse)').matches ? 'Crowds are clashing! Tap CHANT: for 3 s your crowd counts 1.5× in the tug.' : 'Crowds are clashing! Press Space to CHANT: for 3 s your crowd counts 1.5× in the tug.'; el.classList.remove('hidden'); return; }
  if (!chantTipDone && !w.zone && S.rounds < 3 && me.alive && me.count >= 4 && me.chantCd <= 0 && w.leaders.some(L => L.alive && L !== me && L.side !== me.side && L.count >= 4 && Math.hypot(L.x - me.x, L.y - me.y) < me.rad + L.rad + 20)) { chantTipDone = true; chantTipT = 4.5; }
  if (shedHintT > 0) { shedHintT -= 0.15; el.textContent = 'Big crowd! Stragglers at the back start drifting away. Keep moving and keep recruiting.'; el.classList.remove('hidden'); return; }
  if (S.rounds >= 2) { el.classList.add('hidden'); return; }
  const touch = matchMedia('(pointer: coarse)').matches;
  if (t < 7 && me.count < 6) msg = touch ? 'Drag anywhere to run. Bump into white people to recruit them.' : 'Point with the mouse (or WASD) to run. Bump into white people to recruit them.';
  else if (t < 13 && me.count < 40) msg = 'Your followers recruit on touch too. Sweep through groups!';
  else if (t < 24) msg = 'Follow the round arrow to a special person: a cheerleader, skater, bouncer or busker. Each gives a power, and all four start a PARADE.';
  else if (t < 34) msg = 'Bigger crowds win people over where crowds touch. Steer clear of bigger colours.';
  else if (t < 58) msg = w.map === 'river' ? 'Hold a PLAZA (dashed square) for free followers. The river can only be crossed on the three bridges.' : w.map === 'festival' ? 'Hold a TENT or the MAIN STAGE (dashed squares) for free followers. The stage pays double.' : 'Hold a PLAZA (dashed square) to get a free follower every second.';
  el.textContent = msg; el.classList.toggle('hidden', !msg);
}

function updateChantBtn() {
  const me = w.leaders[0], b = $('btnChant'), f = $('chantFill');
  const ready = me.alive && me.chantCd <= 0;
  const frac = me.chantT > 0 ? me.chantT / CHANT_T : 1 - me.chantCd / me.chantMax;
  f.style.height = `${Math.round(Math.max(0, Math.min(1, frac)) * 100)}%`;
  b.classList.toggle('cool', !ready && me.chantT <= 0); b.classList.toggle('on', me.chantT > 0);
  $('chantSub').textContent = me.chantT > 0 ? '1.5× now!' : ready ? '1.5× · 3 s' : `${Math.ceil(me.chantCd)} s`;
}

// ---------- input ----------
function readInput() {
  let kx = 0, ky = 0;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) kx--; if (keys.has('KeyD') || keys.has('ArrowRight')) kx++;
  if (keys.has('KeyW') || keys.has('ArrowUp')) ky--; if (keys.has('KeyS') || keys.has('ArrowDown')) ky++;
  if (kx || ky) { const d = Math.hypot(kx, ky); input.dx = kx / d; input.dy = ky / d; return; }
  if (pointer.type === 'touch' || pointer.type === 'pen') {
    if (!pointer.active) { input.dx = input.dy = 0; return; }
    const dx = pointer.x - pointer.ox, dy = pointer.y - pointer.oy, d = Math.hypot(dx, dy);
    if (d < 6) { input.dx = input.dy = 0; return; }
    const mag = Math.min(1, d / 50); input.dx = dx / d * mag; input.dy = dy / d * mag; return;
  }
  if (pointer.type === 'mouse' && pointer.mouseIn && w) {
    const me = w.leaders[0];
    const sx = (me.x - R.cam.x) * R.cam.z + R.cw / 2, sy = (me.y - R.cam.y) * R.cam.z + R.ch / 2;
    const dx = pointer.mx - sx, dy = pointer.my - sy, d = Math.hypot(dx, dy);
    if (d < 14) { input.dx = input.dy = 0; return; }
    const mag = Math.min(1, (d - 10) / 110); input.dx = dx / d * mag; input.dy = dy / d * mag; return;
  }
  input.dx = input.dy = 0;
}
canvas.addEventListener('pointerdown', (e) => {
  unlock();
  pointer.type = e.pointerType;
  if (e.pointerType !== 'mouse') {
    if (pointer.active) return;
    pointer.active = true; pointer.id = e.pointerId; pointer.ox = pointer.x = e.clientX; pointer.oy = pointer.y = e.clientY;
    const st = $('stick'); st.style.left = e.clientX + 'px'; st.style.top = e.clientY + 'px'; st.classList.remove('hidden'); moveKnob();
  }
});
window.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'mouse') { pointer.type = 'mouse'; pointer.mx = e.clientX; pointer.my = e.clientY; pointer.mouseIn = true; return; }
  if (pointer.active && e.pointerId === pointer.id) { pointer.x = e.clientX; pointer.y = e.clientY; moveKnob(); }
});
const endTouch = (e) => { if (e.pointerId === pointer.id) { pointer.active = false; pointer.id = -1; $('stick').classList.add('hidden'); } };
window.addEventListener('pointerup', endTouch); window.addEventListener('pointercancel', endTouch);
document.addEventListener('mouseleave', () => { pointer.mouseIn = false; });
function moveKnob() {
  let dx = pointer.x - pointer.ox, dy = pointer.y - pointer.oy; const d = Math.hypot(dx, dy), m = 40;
  if (d > m) { dx = dx / d * m; dy = dy / d * m; }
  $('knob').style.transform = `translate(${dx}px,${dy}px)`;
}
// Space or Enter starts a round from the menu itself (not Style, Awards or Help) or from the results, once they have shown for a second
function keyStart(e) {
  if (e.repeat) return;
  if (state === 'menu' && !$('menu').classList.contains('hidden')) startFromMenu();
  else if (state === 'over' && performance.now() - overAt > 1000) startRound();
}
window.addEventListener('keydown', (e) => {
  if (document.activeElement === $('nameIn')) { if (e.key === 'Enter') { $('nameIn').blur(); startFromMenu(); } return; }
  keys.add(e.code);
  if (e.code === 'Space') { e.preventDefault(); if (state === 'play' && !paused) input.chant = true; else keyStart(e); }
  if (e.code === 'Enter') { if (state === 'play' && w.playerDead) rejoin(); else keyStart(e); }
  if ((e.code === 'KeyP' || e.code === 'Escape') && state === 'play') togglePause();
  if (e.code === 'KeyM') toggleMute();
});
window.addEventListener('keyup', (e) => keys.delete(e.code));
window.addEventListener('blur', () => keys.clear());
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play' && !paused && !w.playerDead) togglePause(); });
// on a computer, a round pauses when the window loses focus or the cursor leaves it (say, onto another monitor)
const hasMouse = matchMedia('(any-pointer: fine)').matches;
const running = () => state === 'play' && !paused && !w.playerDead;
const pauseAway = () => { if (hasMouse && running()) togglePause(); };
window.addEventListener('blur', pauseAway);
// the cursor leaving pauses only after a full second outside (brushing the window edge or tab bar doesn't), and never while steering by keyboard
let awayT = 0;
const stopAway = () => { window.clearTimeout(awayT); awayT = 0; };
const keySteer = () => ['KeyA', 'KeyD', 'KeyW', 'KeyS', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].some(k => keys.has(k));
document.documentElement.addEventListener('mouseleave', () => { stopAway(); if (hasMouse && !keySteer()) awayT = window.setTimeout(() => { awayT = 0; if (!keySteer()) pauseAway(); }, 1000); });
document.documentElement.addEventListener('mouseenter', () => { stopAway(); });
window.addEventListener('mousemove', (e) => { if (awayT && e.clientX >= 0 && e.clientY >= 0 && e.clientX < innerWidth && e.clientY < innerHeight) stopAway(); });
window.addEventListener('blur', stopAway);
// full screen: a button on the menu and pause card where the browser allows it; leaving full screen pauses
const fsBtns = [...document.querySelectorAll('.fs-btn')];
const paintFs = () => { for (const b of fsBtns) { b.classList.toggle('hidden', !document.fullscreenEnabled); b.textContent = document.fullscreenElement ? '⛶ Leave full screen' : '⛶ Full screen'; } };
for (const b of fsBtns) b.addEventListener('click', () => { (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {}); b.blur(); });
document.addEventListener('fullscreenchange', () => { paintFs(); if (!document.fullscreenElement && running()) togglePause(); });
paintFs();
window.addEventListener('resize', () => R.resize());
$('board').addEventListener('pointerdown', (e) => { e.stopPropagation(); S.boardMini = !S.boardMini; M.save(S); $('board').classList.toggle('mini', S.boardMini); });
$('board').classList.toggle('mini', !!S.boardMini); $('board').title = 'Tap to fold or unfold the leaderboard';
$('btnChant').addEventListener('pointerdown', (e) => { e.stopPropagation(); unlock(); if (state === 'play' && !paused) input.chant = true; });

// ---------- buttons ----------
function showOnly(id) {
  for (const p of ['menu', 'stylePanel', 'awardsPanel', 'helpPanel', 'pausePanel', 'deadPanel', 'resultPanel']) $(p).classList.toggle('hidden', p !== id);
}
function togglePause() {
  if (state !== 'play') return;
  if (w.playerDead) return;
  paused = !paused; showOnly(paused ? 'pausePanel' : null);
}
function toggleMute() {
  S.muted = !S.muted; setMuted(S.muted); M.save(S); syncMute();
}
function syncMute() {
  $('btnMute').textContent = S.muted ? '🔇' : '🔊'; $('btnMuteMenu').textContent = `Sound: ${S.muted ? 'off' : 'on'}`;
}
function rejoin() { respawnPlayer(w); showOnly(null); }
function startFromMenu(isDaily = false) { S.name = $('nameIn').value.trim().slice(0, 12); M.save(S); startRound(isDaily); }
function toMenu() { R.avoid = null; state = 'menu'; paused = false; $('hud').classList.add('hidden'); refreshMenu(); showOnly('menu'); }

$('btnPlay').onclick = () => startFromMenu(false);
$('btnDaily').onclick = () => startFromMenu(true);
$('btnPause').onclick = togglePause;
$('btnMute').onclick = toggleMute;
$('btnMuteMenu').onclick = toggleMute;
$('btnResume').onclick = togglePause;
$('btnRestart').onclick = () => startRound();
$('btnQuit').onclick = toMenu;
$('btnRejoin').onclick = rejoin;
$('btnDeadMenu').onclick = toMenu;
$('btnAgain').onclick = () => startRound();
$('btnResMenu').onclick = toMenu;
$('btnStyle').onclick = () => { buildStyle(); showOnly('stylePanel'); };
$('btnAwards').onclick = () => { buildAwards(); showOnly('awardsPanel'); };
$('btnHelp').onclick = () => showOnly('helpPanel');
document.querySelectorAll('.close').forEach(b => b.onclick = () => { refreshMenu(); showOnly('menu'); });
document.querySelectorAll('#mapSeg button').forEach(b => b.onclick = () => { S.map = b.dataset.m; M.save(S); refreshMenu(); });
document.querySelectorAll('#diffSeg button').forEach(b => b.onclick = () => { S.diff = b.dataset.d; M.save(S); refreshMenu(); });
document.querySelectorAll('#modeSeg button').forEach(b => b.onclick = () => { S.mode = b.dataset.mode; M.save(S); refreshMenu(); });
$('nameIn').addEventListener('change', () => { S.name = $('nameIn').value.trim().slice(0, 12); M.save(S); });
const nameCount = () => { const n = $('nameIn').value.length; $('nameCount').textContent = `${n}/12`; $('nameCount').classList.toggle('full', n >= 12); };
$('nameIn').addEventListener('input', nameCount);

function refreshMenu() {
  document.querySelectorAll('#diffSeg button').forEach(b => b.classList.toggle('on', b.dataset.d === S.diff));
  document.querySelectorAll('#diffSeg button small').forEach(sm => { const d = sm.parentElement.dataset.d; let n = DIFFS[d].bots + (S.map === 'festival' && d !== 'hard' ? 5 : 0);
    if (S.mode === 'teams') n = Math.round((n + 1) / NTEAMS) * NTEAMS - 1; sm.textContent = `${n} bots`; });
  document.querySelectorAll('#mapSeg button').forEach(b => b.classList.toggle('on', b.dataset.m === S.map));
  document.querySelectorAll('#modeSeg button').forEach(b => b.classList.toggle('on', b.dataset.mode === S.mode));
  const teams = S.mode === 'teams', b = S.best[M.bestKey(S.map, S.diff, S.mode)] || 0, wn = teams ? S.teamWins : (S.wins[S.diff] || 0);
  $('bestLine').textContent = b ? `Best on ${S.mode !== 'ffa' ? M.modeName(S.mode) + ' ' : ''}${M.mapName(S.map)} ${DIFFS[S.diff].label}: ${b} · ${teams ? 'team ' : ''}wins: ${wn} · awards ${Object.keys(S.ach).length}/${M.ACHS.length}` : `Awards ${Object.keys(S.ach).length}/${M.ACHS.length}`;
  $('nameIn').value = S.name || ''; nameCount();
  const ds = M.dailySetup(), dd = S.daily, today = dd.day === ds.key, st = M.liveStreak(S);
  $('dailyTitle').textContent = `📅 Daily: ${M.mapName(ds.map)} ${M.modeName(ds.mode)}${today && dd.done ? ' ✓' : ''}`;
  $('dailySub').textContent = `${today && dd.done ? 'Done today' : 'Goal: ' + M.dailyGoalText(ds)} · 🔥 ${st}${dd.best > st ? ` (best ${dd.best})` : ''}`;
  syncMute();
  drawPreview($('previewCv'), 200, 90);
}

function buildStyle() {
  const mk = (gridId, list, kind) => {
    const g = $(gridId); g.innerHTML = '';
    for (const it of list) {
      const b = document.createElement('button'), ok = M.unlocked(S, kind, it.id);
      b.className = (S[kind] === it.id ? 'on ' : '') + (ok ? '' : 'locked');
      b.innerHTML = (kind === 'color' ? `<span class="sw" style="background:${it.rainbow ? 'linear-gradient(90deg,#f55,#fc3,#5d5,#3af,#a6f)' : it.c}"></span>` : '') + `<span>${it.name}</span>` + (ok ? '' : '<span class="lk">🔒</span>');
      b.onclick = () => {
        if (!ok) { const n = $('lockNote'); n.textContent = '🔒 ' + M.unlockText(kind, it.id); g.after(n); n.scrollIntoView({ block: 'nearest' }); return; } // the note sits right under the grid you tapped
        S[kind] = it.id; M.save(S); $('lockNote').textContent = ''; buildStyle();
      };
      g.appendChild(b);
    }
  };
  mk('colorGrid', M.COLORS, 'color'); mk('hatGrid', M.HATS, 'hat'); mk('trailGrid', M.TRAILS, 'trail');
  drawPreview($('stylePrev'), 240, 110);
}
function buildAwards() {
  const n = Object.keys(S.ach).length;
  $('awardCount').textContent = `${n}/${M.ACHS.length}`;
  $('awardList').innerHTML = M.ACHS.map(a => `<li class="${S.ach[a[0]] ? 'got' : ''}"><span class="ic">${S.ach[a[0]] ? '🏅' : '🔒'}</span><div><b>${a[1]}</b><em>${a[2]}</em></div><small>${rewardName(a)}</small></li>`).join('');
}

// preview: your leader with a small crowd
function drawPreview(cv, W, H) {
  const dpr = Math.min(2, window.devicePixelRatio || 1); cv.width = W * dpr; cv.height = H * dpr;
  const c = cv.getContext('2d'); c.setTransform(dpr * 2, 0, 0, dpr * 2, 0, 0);
  const col = myColor().c, cx = W / 4, cy = H / 4 + 4;
  for (let k = 0; k < 16; k++) { const a = k * 2.4, r = 9 + (k % 4) * 4.2; c.fillStyle = col; c.beginPath(); c.arc(cx + Math.cos(a) * r * 1.6, cy + Math.sin(a) * r * 0.7, 3.6, 0, 7); c.fill(); }
  c.fillStyle = col; c.beginPath(); c.arc(cx, cy, 7.5, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke();
  drawHat(c, S.hat, cx, cy, 0);
}

// menu background: a calm attract-mode city
let bgWorld = null;
function drawMenuBg(t) {
  if (!bgWorld) { bgWorld = createWorld({ diff: 'easy', seed: 7, autoPlayer: true }); for (let k = 0; k < 600; k++) step(bgWorld, 1 / 30, null); }
  step(bgWorld, 1 / 60, null);
  if (bgWorld.over) bgWorld = null;
  else render(R, bgWorld, { focus: bgWorld.leaders.reduce((a, b) => (b.alive && b.count > a.count ? b : a), bgWorld.leaders[0]) }, 1 / 60);
}

window.__crowd = { S, get state() { return state; }, w: null, start: startRound, R, M, chant: () => w && chant(w, w.leaders[0]) };
refreshMenu();
requestAnimationFrame(frame);
