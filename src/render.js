// Canvas renderer: city, hundreds of tiny people batched by colour, leaders, effects.
import { MAP, BLOCK, CHANT_T } from './sim.js';

const ROOFS = [['#4a3f5c', '#3a3049'], ['#3d5160', '#2f3f4b'], ['#5c4a3f', '#483930'], ['#3f5a4c', '#30463b'], ['#5a3f4e', '#47313d'], ['#4c4c5e', '#3a3a49']];
const NEUTRAL = '#d8d2c4';
const AWN = [['#d8324a', '#f2efe6'], ['#2f7fd8', '#f2efe6'], ['#f0a020', '#fff3d6'], ['#2fa86a', '#f2efe6'], ['#8a4fd8', '#f5ecff'], ['#e8506f', '#ffd6e0']];

// ---------- little people ----------
// Every person is a small figure stamped from one sheet: a row per clothing colour, a column per look and step.
// Followers wear their crowd's colour and a cap to match; wanderers are pale and bareheaded.
const PW = 12, PH = 19, PS = 3.4, FEET = 16.5, LOOKS = 4, STEPS = 3, SHEET_ROWS = 60;
const SKIN = ['#f3cfa8', '#c98d5e', '#8a5a3a', '#e6b184'], HAIR = ['#4a3222', '#1d1a22', '#2a1c16', '#b9843c'];
const sheet = { cv: null, rows: new Map() };
function paintPerson(c, color, look, stepNo, cap) {
  const cx = PW / 2, sw = stepNo === 1 ? 1.5 : stepNo === 2 ? -1.5 : 0;
  c.fillStyle = 'rgba(0,0,0,0.32)'; c.beginPath(); c.ellipse(cx + 0.8, FEET + 0.4, 4, 1.7, 0, 0, 6.283); c.fill();
  c.strokeStyle = '#23202e'; c.lineWidth = 1.9; c.lineCap = 'round'; c.beginPath();
  c.moveTo(cx - 1.3, 12); c.lineTo(cx - 1.3 - sw * 0.4, FEET - 0.6 - Math.max(0, sw)); c.moveTo(cx + 1.3, 12); c.lineTo(cx + 1.3 + sw * 0.4, FEET - 0.6 + Math.min(0, sw)); c.stroke();
  const body = () => { c.beginPath(); c.moveTo(cx - 3.3, 13); c.lineTo(cx - 3.3, 9.6); c.quadraticCurveTo(cx - 3.2, 7.2, cx, 7.2); c.quadraticCurveTo(cx + 3.2, 7.2, cx + 3.3, 9.6); c.lineTo(cx + 3.3, 13); c.closePath(); };
  c.lineWidth = 1.2; c.strokeStyle = 'rgba(15,12,24,0.55)'; body(); c.stroke(); c.fillStyle = color; body(); c.fill();
  c.strokeStyle = color; c.lineWidth = 1.7; c.beginPath(); c.moveTo(cx - 3.5, 9.4); c.lineTo(cx - 4.3, 11.8 - sw * 0.7); c.moveTo(cx + 3.5, 9.4); c.lineTo(cx + 4.3, 11.8 + sw * 0.7); c.stroke();
  c.fillStyle = 'rgba(0,0,0,0.16)'; c.fillRect(cx - 3.3, 11.2, 6.6, 1.8);
  c.fillStyle = 'rgba(15,12,24,0.5)'; c.beginPath(); c.arc(cx, 4.7, 3.5, 0, 6.283); c.fill();
  c.fillStyle = SKIN[look]; c.beginPath(); c.arc(cx, 4.7, 3, 0, 6.283); c.fill();
  c.fillStyle = cap ? color : HAIR[look]; c.beginPath(); c.arc(cx, 4.3, 3.1, Math.PI, 0); c.closePath(); c.fill();
  if (cap) { c.fillRect(cx - 3.9, 3.7, 7.8, 1.1); c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.arc(cx - 1, 2.6, 0.9, 0, 6.283); c.fill(); }
  c.fillStyle = '#1d1a22'; c.fillRect(cx - 1.5, 5, 0.9, 1.1); c.fillRect(cx + 0.6, 5, 0.9, 1.1);
}
function sheetRow(color, cap) {
  let r = sheet.rows.get(color); if (r !== undefined) return r;
  if (!sheet.cv) { sheet.cv = document.createElement('canvas'); sheet.cv.width = Math.ceil(PW * PS) * LOOKS * STEPS; sheet.cv.height = Math.ceil(PH * PS) * SHEET_ROWS; }
  const c = sheet.cv.getContext('2d'), sw = Math.ceil(PW * PS), shh = Math.ceil(PH * PS);
  if (sheet.rows.size >= SHEET_ROWS) { sheet.rows.clear(); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, sheet.cv.width, sheet.cv.height); }
  r = sheet.rows.size; sheet.rows.set(color, r);
  for (let k = 0; k < LOOKS * STEPS; k++) { c.setTransform(PS, 0, 0, PS, k * sw, r * shh); paintPerson(c, color, (k / STEPS) | 0, k % STEPS, cap); }
  return r;
}
/** Stamps one person whose feet stand just below (x, y). */
function stamp(ctx, row, look, stepNo, x, y, k) {
  const sw = Math.ceil(PW * PS), shh = Math.ceil(PH * PS);
  ctx.drawImage(sheet.cv, (look * STEPS + stepNo) * sw, row * shh, sw, shh, x - PW / 2 * k, y + 5 - FEET * k, PW * k, PH * k);
}
export function drawPerson(ctx, color, look, stepNo, x, y, k = 1) { const r = sheetRow(color, true); stamp(ctx, r, look, stepNo, x, y, k); }
export const LEADER_K = 1.65, LEADER_HEAD = 5 - (FEET - 4.7) * LEADER_K; // a leader's size, and where the head is above the spot it stands on
// a rainbow crowd changes colour all the time: 24 steps are enough and keep the sheet small
const sheetColor = (c) => c.endsWith(' 85% 60%)') ? `hsl(${Math.round(parseInt(c.slice(4)) / 15) * 15 % 360} 85% 60%)` : c;

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const R = { canvas, ctx, dpr: 1, cw: 0, ch: 0, cam: { x: MAP / 2, y: MAP / 2, z: 1 }, fx: [], buckets: null, bucketN: null };
  R.resize = () => {
    R.dpr = Math.min(2, window.devicePixelRatio || 1);
    R.cw = canvas.clientWidth; R.ch = canvas.clientHeight;
    canvas.width = Math.round(R.cw * R.dpr); canvas.height = Math.round(R.ch * R.dpr);
  };
  R.resize();
  return R;
}

export function addFx(R, e, color) {
  if (R.fx.length > 260) return;
  R.fx.push({ x: e.x, y: e.y, t: 0, life: e.life || 0.5, kind: e.kind, color, vx: e.vx || 0, vy: e.vy || 0, r: e.r || 0, txt: e.txt, big: e.big });
}

export function render(R, w, view, dt) {
  const { ctx, cam } = R;
  const me = view.focus;
  // camera: zoom out as the crowd grows
  const halfView = Math.min(950, 205 + Math.sqrt(me.count) * 13.5);
  const targetZ = Math.min(R.cw, R.ch) / (2 * halfView);
  cam.z += (targetZ - cam.z) * Math.min(1, dt * 2.5);
  cam.x += (me.x - cam.x) * Math.min(1, dt * 8); cam.y += (me.y - cam.y) * Math.min(1, dt * 8);
  const z = cam.z * R.dpr;
  const vw = R.cw / cam.z / 2, vh = R.ch / cam.z / 2;
  const x0 = cam.x - vw - 20, x1 = cam.x + vw + 20, y0 = cam.y - vh - 20, y1 = cam.y + vh + 20;

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#12303d'; ctx.fillRect(0, 0, R.canvas.width, R.canvas.height); // harbour water
  ctx.setTransform(z, 0, 0, z, (R.cw / 2 - cam.x * cam.z) * R.dpr, (R.ch / 2 - cam.y * cam.z) * R.dpr);

  const t = w.t;
  if (x0 < 0 || y0 < 0 || x1 > MAP || y1 > MAP) {
    // little wave strokes drifting on the water outside the city
    ctx.strokeStyle = 'rgba(140,210,230,0.16)'; ctx.lineWidth = 2; ctx.beginPath();
    const g = 70, gx0 = Math.floor(x0 / g) * g, gy0 = Math.floor(y0 / g) * g;
    for (let gy = gy0; gy < y1; gy += g) for (let gx = gx0; gx < x1; gx += g) {
      if (gx > -30 && gx < MAP + 10 && gy > -30 && gy < MAP + 10) continue;
      const h = ((gx * 73856093) ^ (gy * 19349663)) >>> 0, ox = (h % 40) + Math.sin(t * 0.8 + (h & 7)) * 6, oy = ((h >> 8) % 40);
      ctx.moveTo(gx + ox, gy + oy); ctx.quadraticCurveTo(gx + ox + 8, gy + oy - 5, gx + ox + 16, gy + oy);
    }
    ctx.stroke();
    // quay wall + railing
    ctx.fillStyle = '#55525f'; ctx.fillRect(-14, -14, MAP + 28, MAP + 28);
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 6; ctx.strokeRect(-17, -17, MAP + 34, MAP + 34);
  }
  const fest = w.map === 'festival';
  // ground: asphalt city or fairground grass
  ctx.fillStyle = fest ? '#2c4a33' : '#2b2a36'; ctx.fillRect(0, 0, MAP, MAP);
  if (x0 < 0 || y0 < 0 || x1 > MAP || y1 > MAP) {
    ctx.strokeStyle = '#c9c3b5'; ctx.lineWidth = 2; ctx.setLineDash([3, 9]); ctx.strokeRect(-7, -7, MAP + 14, MAP + 14); ctx.setLineDash([]);
  }
  if (fest) {
    // dirt paths along the lot lines, with strings of fair lights
    ctx.strokeStyle = '#5b4b37'; ctx.lineWidth = 46; ctx.beginPath();
    for (let k = BLOCK; k < MAP; k += BLOCK) {
      if (k >= x0 - 30 && k <= x1 + 30) { ctx.moveTo(k, Math.max(0, y0)); ctx.lineTo(k, Math.min(MAP, y1)); }
      if (k >= y0 - 30 && k <= y1 + 30) { ctx.moveTo(Math.max(0, x0), k); ctx.lineTo(Math.min(MAP, x1), k); }
    }
    ctx.stroke();
    const LC = ['#ffd45a', '#ff6f91', '#7fe0ff', '#b6ff7a'];
    for (let c = 0; c < 4; c++) {
      ctx.fillStyle = LC[c]; ctx.globalAlpha = 0.55 + 0.35 * Math.sin(t * 2 + c * 1.6); ctx.beginPath();
      for (let k = BLOCK; k < MAP; k += BLOCK) {
        if (k >= x0 && k <= x1) for (let q = Math.max(0, Math.floor(y0 / 30) * 30) + c * 30; q < Math.min(MAP, y1); q += 120) { ctx.moveTo(k - 20 + 2.5, q); ctx.arc(k - 20, q, 2.5, 0, 6.283); }
        if (k >= y0 && k <= y1) for (let q = Math.max(0, Math.floor(x0 / 30) * 30) + c * 30; q < Math.min(MAP, x1); q += 120) { ctx.moveTo(q + 2.5, k - 20); ctx.arc(q, k - 20, 2.5, 0, 6.283); }
      }
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else {
    // lane dashes
    ctx.strokeStyle = 'rgba(255,214,120,0.18)'; ctx.lineWidth = 2; ctx.setLineDash([14, 14]); ctx.beginPath();
    for (let k = 0; k <= MAP; k += BLOCK) {
      if (k >= x0 && k <= x1) { ctx.moveTo(k, Math.max(0, y0)); ctx.lineTo(k, Math.min(MAP, y1)); }
      if (k >= y0 && k <= y1) { ctx.moveTo(Math.max(0, x0), k); ctx.lineTo(Math.min(MAP, x1), k); }
    }
    ctx.stroke(); ctx.setLineDash([]);
  }

  if (w.map === 'isle') {
    // the sea around the island: sand first, then water over it, so a beach shows along the coast
    ctx.fillStyle = '#c9b48a';
    for (const b of w.blocks) if (b.type === 'sea') { const r = b.rect; if (r.x1 + 20 < x0 || r.x0 - 20 > x1 || r.y1 + 20 < y0 || r.y0 - 20 > y1) continue; ctx.fillRect(r.x0 - 16, r.y0 - 16, r.x1 - r.x0 + 32, r.y1 - r.y0 + 32); }
    ctx.fillStyle = '#12303d';
    for (const b of w.blocks) if (b.type === 'sea') { const r = b.rect; if (r.x1 < x0 || r.x0 > x1 || r.y1 < y0 || r.y0 > y1) continue; ctx.fillRect(r.x0, r.y0, r.x1 - r.x0, r.y1 - r.y0); }
    ctx.strokeStyle = 'rgba(140,210,230,0.18)'; ctx.lineWidth = 2; ctx.beginPath();
    for (const b of w.blocks) if (b.type === 'sea') { const r = b.rect; if (r.x1 < x0 || r.x0 > x1 || r.y1 < y0 || r.y0 > y1) continue;
      for (let k = 0; k < 4; k++) { const ox = r.x0 + 30 + ((b.seed >> (k * 3)) % 200), oy = r.y0 + 40 + k * 65 + Math.sin(t * 0.8 + k + b.bx) * 6; ctx.moveTo(ox, oy); ctx.quadraticCurveTo(ox + 9, oy - 5, ox + 18, oy); } }
    ctx.stroke();
  }
  if (w.map === 'river') {
    // the river, its banks and three bridges
    ctx.fillStyle = '#4a4757'; ctx.fillRect(1366, 0, 268, MAP);
    ctx.fillStyle = '#17465a'; ctx.fillRect(1380, 0, 240, MAP);
    ctx.strokeStyle = 'rgba(140,210,230,0.22)'; ctx.lineWidth = 2; ctx.beginPath();
    for (let gy = Math.max(0, Math.floor(y0 / 60) * 60); gy < Math.min(MAP, y1); gy += 60) for (let k = 0; k < 3; k++) {
      const ox = 1400 + k * 72 + ((gy * 7 + k * 31) % 30), oy = gy + ((t * 14 + k * 20) % 60);
      ctx.moveTo(ox, oy); ctx.quadraticCurveTo(ox + 9, oy - 5, ox + 18, oy);
    }
    ctx.stroke();
    for (const B of [600, 1500, 2400]) {
      if (B + 60 < y0 || B - 60 > y1) continue;
      ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(1372, B - 44, 256, 100);
      ctx.fillStyle = '#7a6650'; ctx.fillRect(1366, B - 50, 268, 100);
      ctx.strokeStyle = 'rgba(0,0,0,0.2)'; ctx.lineWidth = 2; ctx.beginPath();
      for (let k = 1376; k < 1630; k += 16) { ctx.moveTo(k, B - 48); ctx.lineTo(k, B + 48); } ctx.stroke();
      ctx.fillStyle = '#c9c3b5'; ctx.fillRect(1366, B - 52, 268, 5); ctx.fillRect(1366, B + 47, 268, 5);
    }
  }
  // blocks
  for (const b of w.blocks) {
    if (b.type === 'river' || b.type === 'sea') continue;
    if (b.x1 + 10 < x0 || b.x0 - 10 > x1 || b.y1 + 10 < y0 || b.y0 - 10 > y1) continue;
    if (!fest) { ctx.fillStyle = '#3b3a48'; ctx.fillRect(b.x0 - 8, b.y0 - 8, b.x1 - b.x0 + 16, b.y1 - b.y0 + 16); } // sidewalk
    if (b.type === 'stall') {
      const r = b.rect, cols = AWN[b.hue], wd = r.x1 - r.x0, ht = r.y1 - r.y0;
      ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(r.x0 + 5, r.y0 + 7, wd, ht);
      ctx.fillStyle = '#6b5440'; ctx.fillRect(r.x0, r.y0 + ht * 0.62, wd, ht * 0.38); // counter
      const n = Math.max(3, Math.round(wd / 16)), sw = wd / n;
      for (let k = 0; k < n; k++) { ctx.fillStyle = cols[k & 1]; ctx.fillRect(r.x0 + k * sw, r.y0, sw + 0.5, ht * 0.62); }
      ctx.fillStyle = cols[0]; for (let k = 0; k < n; k++) { ctx.beginPath(); ctx.arc(r.x0 + k * sw + sw / 2, r.y0 + ht * 0.62, sw / 2, 0, Math.PI); ctx.fill(); }
      ctx.fillStyle = 'rgba(255,240,200,0.8)'; ctx.fillRect(r.x0 + 6, r.y1 - 8, wd - 12, 3);
    } else if (b.type === 'lawn') {
      if (b.trees) for (const [tx, ty, tr] of b.trees) { ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.arc(tx + 3, ty + 4, tr, 0, 7); ctx.fill();
        ctx.fillStyle = '#3f8450'; ctx.beginPath(); ctx.arc(tx, ty, tr, 0, 7); ctx.fill(); }
    } else if (b.type === 'plaza' && fest) {
      const p = w.plazas[b.plaza], cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
      const oc = p.owner >= 0 ? w.leaders[p.owner].color : 'rgba(255,255,255,0.4)';
      ctx.fillStyle = b.stage ? '#7a5a3c' : '#3d5e45'; ctx.fillRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0);
      if (b.stage) {
        ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 2; ctx.beginPath();
        for (let k = b.y0 + 20; k < b.y1; k += 20) { ctx.moveTo(b.x0, k); ctx.lineTo(b.x1, k); } ctx.stroke();
        ctx.fillStyle = '#2a2233'; ctx.fillRect(cx - 70, b.y0 + 12, 140, 34);
        for (let k = 0; k < 5; k++) { ctx.fillStyle = `hsla(${(t * 60 + k * 72) % 360} 90% 65% / 0.9)`; ctx.beginPath(); ctx.arc(cx - 56 + k * 28, b.y0 + 29, 6, 0, 6.283); ctx.fill(); }
      } else {
        for (let k = 0; k < 12; k++) { ctx.fillStyle = k & 1 ? '#f2efe6' : '#d8324a'; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, 34, k * 0.5236, (k + 1) * 0.5236); ctx.fill(); }
      }
      if (p.owner >= 0) { ctx.globalAlpha = 0.18; ctx.fillStyle = oc; ctx.fillRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0); ctx.globalAlpha = 1; }
      ctx.strokeStyle = oc; ctx.lineWidth = 5; ctx.setLineDash([18, 10]); ctx.lineDashOffset = -t * 20;
      ctx.strokeRect(b.x0 + 4, b.y0 + 4, b.x1 - b.x0 - 8, b.y1 - b.y0 - 8); ctx.setLineDash([]); ctx.lineDashOffset = 0;
      ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.font = 'bold 15px system-ui,sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(b.stage ? 'MAIN STAGE ×2' : 'TENT', cx, b.stage ? b.y1 - 16 : b.y0 + 24);
    } else if (b.type === 'bld') {
      const r = b.rect, [roof, wall] = ROOFS[b.hue];
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(r.x0 + 6, r.y0 + 8, r.x1 - r.x0, r.y1 - r.y0);
      ctx.fillStyle = wall; ctx.fillRect(r.x0, r.y0 + b.h * 0.5, r.x1 - r.x0, r.y1 - r.y0);
      ctx.fillStyle = roof; ctx.fillRect(r.x0, r.y0, r.x1 - r.x0, r.y1 - r.y0 - b.h * 0.5);
      // windows along the front wall
      ctx.fillStyle = 'rgba(255,210,130,0.55)';
      const wy = r.y1 - b.h * 0.5 + 1, step = 14;
      for (let wx = r.x0 + 6, k = 0; wx < r.x1 - 8; wx += step, k++) if (((b.seed >> (k % 24)) & 1)) ctx.fillRect(wx, wy, 6, Math.max(2, b.h * 0.5 - 3));
      ctx.strokeStyle = 'rgba(255,255,255,0.06)'; ctx.lineWidth = 2;
      if (b.split === 'h') { ctx.beginPath(); const my = (r.y0 + r.y1) / 2; ctx.moveTo(r.x0, my); ctx.lineTo(r.x1, my); ctx.stroke(); }
      else if (b.split === 'v') { ctx.beginPath(); const mx = (r.x0 + r.x1) / 2; ctx.moveTo(mx, r.y0); ctx.lineTo(mx, r.y1 - b.h * 0.5); ctx.stroke(); }
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fillRect(r.x0 + 14 + (b.seed % 40), r.y0 + 12 + (b.seed % 30), 18, 12);
    } else if (b.type === 'park') {
      ctx.fillStyle = '#2d5a3a'; ctx.fillRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0);
      for (const [tx, ty, tr] of b.trees) { ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.arc(tx + 3, ty + 4, tr, 0, 7); ctx.fill();
        ctx.fillStyle = '#3f8450'; ctx.beginPath(); ctx.arc(tx, ty, tr, 0, 7); ctx.fill(); }
    } else if (b.type === 'plaza') {
      const p = w.plazas[b.plaza];
      ctx.fillStyle = '#4b4658'; ctx.fillRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0);
      ctx.strokeStyle = 'rgba(255,255,255,0.05)'; ctx.lineWidth = 1; ctx.beginPath();
      for (let k = b.x0; k <= b.x1; k += 17) { ctx.moveTo(k, b.y0); ctx.lineTo(k, b.y1); }
      for (let k = b.y0; k <= b.y1; k += 17) { ctx.moveTo(b.x0, k); ctx.lineTo(b.x1, k); }
      ctx.stroke();
      const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
      const oc = p.owner >= 0 ? w.leaders[p.owner].color : 'rgba(255,255,255,0.35)';
      if (p.owner >= 0) { ctx.globalAlpha = 0.16; ctx.fillStyle = oc; ctx.fillRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0); ctx.globalAlpha = 1; }
      ctx.strokeStyle = oc; ctx.lineWidth = 5; ctx.setLineDash([18, 10]); ctx.lineDashOffset = -t * 20;
      ctx.strokeRect(b.x0 + 4, b.y0 + 4, b.x1 - b.x0 - 8, b.y1 - b.y0 - 8); ctx.setLineDash([]); ctx.lineDashOffset = 0;
      ctx.fillStyle = '#6a7fa0'; ctx.beginPath(); ctx.arc(cx, cy, 26, 0, 7); ctx.fill();
      ctx.fillStyle = '#8fd0ff'; ctx.beginPath(); ctx.arc(cx, cy, 18 + Math.sin(t * 3) * 1.5, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.font = 'bold 15px system-ui,sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('PLAZA', cx, b.y0 + 24);
    }
  }

  // Curfew darkness goes under the people so every crowd stays readable in the dark
  if (w.zone) drawCurfew(ctx, w, t, x0, y0, x1, y1);

  // people, far to near so the ones in front cover the ones behind
  const L = w.leaders;
  const vis = R._vis || (R._vis = new Int32Array(4096)), ord = R._ord || (R._ord = new Int32Array(4096)), ROWS = 512, rowN = R._rowN || (R._rowN = new Int32Array(ROWS + 1));
  const colRow = R._colRow || (R._colRow = []); colRow.length = 0;
  sheetRow(NEUTRAL, false); for (const ld of L) if (ld.alive || ld.count) sheetRow(sheetColor(ld.color), true);
  colRow[0] = sheetRow(NEUTRAL, false); for (const ld of L) colRow[ld.id + 1] = sheet.rows.get(sheetColor(ld.color)) ?? colRow[0]; // looked up last: making a row can clear the sheet
  rowN.fill(0); const rk = ROWS / (y1 - y0 + 1);
  let nv = 0;
  for (let i = 0; i < w.n; i++) { const px = w.x[i], py = w.y[i]; if (px < x0 || px > x1 || py < y0 || py > y1 || nv >= vis.length) continue; vis[nv++] = i; rowN[(((py - y0) * rk) | 0) + 1]++; }
  for (let k = 0; k < ROWS; k++) rowN[k + 1] += rowN[k];
  for (let a = 0; a < nv; a++) { const i = vis[a]; ord[rowN[((w.y[i] - y0) * rk) | 0]++] = i; }
  for (let a = 0; a < nv; a++) {
    const i = ord[a], tm = w.team[i], sp = Math.abs(w.vx[i]) + Math.abs(w.vy[i]);
    const ph = sp > 6 ? ((t * (sp > 40 ? 9 : 4) + i * 0.37) | 0) & 3 : 0, stepNo = ph === 1 ? 1 : ph === 3 ? 2 : 0;
    const hop = tm >= 0 && w.cool[i] > 0 ? Math.sin(Math.min(1, w.cool[i] / 0.3) * Math.PI) * 6 : 0; // a hop on joining a crowd
    stamp(ctx, colRow[tm + 1], i & 3, stepNo, w.x[i], w.y[i] - hop - (ph & 1 ? 0.6 : 0), 1.12);
  }

  // leaders
  for (const ld of L) {
    if (!ld.alive || ld.x < x0 - 40 || ld.x > x1 + 40 || ld.y < y0 - 40 || ld.y > y1 + 40) continue;
    if (ld.chantT > 0) {
      const ph = 1 - ld.chantT / CHANT_T;
      for (let k = 0; k < 3; k++) {
        const f = (ph * 3 + k / 3) % 1; ctx.globalAlpha = (1 - f) * 0.55; ctx.strokeStyle = ld.color; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(ld.x, ld.y, 10 + f * (ld.rad + 30), 0, 6.283); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    if (ld.isPlayer && R.danger && R.danger.alive) { // absorb warning: red pulse plus a pointer toward the threat
      const D = R.danger, pu = 0.5 + 0.5 * Math.sin(t * 12), ang = Math.atan2(D.y - ld.y, D.x - ld.x), rr = ld.rad + 14;
      ctx.strokeStyle = `rgba(255,70,70,${0.5 + 0.4 * pu})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(ld.x, ld.y, rr + pu * 4, 0, 6.283); ctx.stroke();
      ctx.fillStyle = '#ff4646'; ctx.beginPath(); const ax = ld.x + Math.cos(ang) * (rr + 6), ay = ld.y + Math.sin(ang) * (rr + 6);
      ctx.moveTo(ax + Math.cos(ang) * 9, ay + Math.sin(ang) * 9); ctx.lineTo(ax + Math.cos(ang + 2.4) * 7, ay + Math.sin(ang + 2.4) * 7); ctx.lineTo(ax + Math.cos(ang - 2.4) * 7, ay + Math.sin(ang - 2.4) * 7); ctx.fill();
    }
    const blink = ld.grace > 0 && ld.grace < 3 && Math.floor(t * 8) % 2 === 0;
    ctx.globalAlpha = blink ? 0.45 : 1;
    const run = Math.abs(ld.vx) + Math.abs(ld.vy) > 20, ph = run ? ((t * 10 + ld.id) | 0) & 3 : 0;
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(ld.x, ld.y + 5, 9.5, 4.4, 0, 0, 6.283); ctx.stroke(); // a white ring at the feet marks every leader
    const bodyC = sheetColor(ld.color); sheetRow(bodyC, true);
    stamp(ctx, sheet.rows.get(bodyC), ld.id & 3, ph === 1 ? 1 : ph === 3 ? 2 : 0, ld.x, ld.y, LEADER_K);
    drawHat(ctx, ld.isPlayer ? ld.hat : botHat(ld), ld.x, ld.y + LEADER_HEAD + 1.5, t);
    ctx.globalAlpha = 1;
  }

  // effects in world space
  for (let k = R.fx.length - 1; k >= 0; k--) {
    const f = R.fx[k]; f.t += dt; if (f.t >= f.life) { R.fx.splice(k, 1); continue; }
    const a = 1 - f.t / f.life;
    f.x += f.vx * dt; f.y += f.vy * dt;
    ctx.globalAlpha = a;
    if (f.kind === 'ring') { ctx.strokeStyle = f.color; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(f.x, f.y, 4 + (1 - a) * f.r, 0, 6.283); ctx.stroke(); }
    else if (f.kind === 'dot') { ctx.fillStyle = f.color; ctx.fillRect(f.x - 1.5, f.y - 1.5, 3, 3); }
    else if (f.kind === 'star') { ctx.fillStyle = f.color; star(ctx, f.x, f.y, f.big ? 6 : 3.2); }
    else if (f.kind === 'heart') { ctx.fillStyle = f.color; const hs = 2.2; ctx.beginPath(); ctx.arc(f.x - 1.6 * hs, f.y - hs, 2 * hs, 0, 6.283); ctx.arc(f.x + 1.6 * hs, f.y - hs, 2 * hs, 0, 6.283); ctx.moveTo(f.x - 3.5 * hs, f.y - 0.3 * hs); ctx.lineTo(f.x, f.y + 3.8 * hs); ctx.lineTo(f.x + 3.5 * hs, f.y - 0.3 * hs); ctx.fill(); }
    else if (f.kind === 'note') { ctx.fillStyle = f.color; ctx.font = 'bold 15px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.fillText(f.txt || '♪', f.x, f.y); }
    else if (f.kind === 'bubble') { const r = 3 + (1 - a) * 4; ctx.strokeStyle = f.color; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(f.x, f.y, r, 0, 6.283); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.arc(f.x - r * 0.35, f.y - r * 0.35, r * 0.28, 0, 6.283); ctx.fill(); }
    else if (f.kind === 'text') { ctx.fillStyle = f.color; ctx.font = 'bold 16px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.fillText(f.txt, f.x, f.y - (1 - a) * 24); }
    ctx.globalAlpha = 1;
  }

  // names (screen space so they stay readable)
  ctx.setTransform(R.dpr, 0, 0, R.dpr, 0, 0);
  ctx.textAlign = 'center'; ctx.font = '600 12px system-ui,sans-serif';
  // biggest crowds (and you) label first; a tag that would sit on another tag flips below or is skipped
  const order = (R._tagOrder || (R._tagOrder = [])); order.length = 0;
  for (const ld of L) if (ld.alive && ld.x >= x0 && ld.x <= x1 && ld.y >= y0 && ld.y <= y1) order.push(ld);
  order.sort((a, b) => (b.isPlayer - a.isPlayer) || b.count - a.count);
  const placed = (R._tagRects || (R._tagRects = [])); placed.length = 0;
  const hitsTag = (x, y, wd, h) => placed.some(a => x < a[2] && x + wd > a[0] && y < a[3] && y + h > a[1]);
  for (const ld of order) {
    const sx = (ld.x - cam.x) * cam.z + R.cw / 2, ly = (ld.y - cam.y) * cam.z + R.ch / 2, off = Math.max(16, 14 * cam.z), up = Math.max(18, (ld.isPlayer && ld.hat !== 'none' ? 34 : 24) * cam.z);
    const label = `${ld.name} ${ld.count}`, tw = ctx.measureText(label).width + 10;
    // keep tags out from under the HUD (buttons, leaderboard, minimap): flip below the leader, else skip
    let sy = ly - up - 4;
    const bad = (yy) => hitsHud(R, sx - tw / 2, yy - 12, tw, 19) || hitsTag(sx - tw / 2, yy - 12, tw, 17);
    if (bad(sy)) { sy = ly + off + 16; if (bad(sy)) continue; }
    placed.push([sx - tw / 2, sy - 12, sx + tw / 2, sy + 5]);
    ctx.fillStyle = 'rgba(10,10,16,0.55)';
    ctx.fillRect(sx - tw / 2, sy - 12, tw, 16);
    if (w.mode === 'teams') { ctx.fillStyle = w.teams[ld.side].color; ctx.fillRect(sx - tw / 2, sy + 4, tw, 3); }
    ctx.fillStyle = ld.isPlayer ? '#fff' : '#e8e4ff'; ctx.fillText(label, sx, sy);
  }
}

// Curfew: darkness outside the lit circle, a ring of street lamps, and the final circle marked faintly
function drawCurfew(ctx, w, t, x0, y0, x1, y1) {
  const Z = w.zone, r = Z.r;
  const fx = Math.max(Math.abs(x0 - Z.cx), Math.abs(x1 - Z.cx)), fy = Math.max(Math.abs(y0 - Z.cy), Math.abs(y1 - Z.cy));
  if (fx * fx + fy * fy > r * r) { // the farthest screen corner is dark
    ctx.fillStyle = 'rgba(4,6,20,0.72)'; ctx.beginPath(); ctx.rect(x0 - 50, y0 - 50, x1 - x0 + 100, y1 - y0 + 100);
    ctx.arc(Z.cx, Z.cy, r, 0, 6.283, true); ctx.fill('evenodd');
  }
  ctx.fillStyle = 'rgba(255,200,120,0.05)'; ctx.beginPath(); ctx.arc(Z.cx, Z.cy, r, 0, 6.283); ctx.fill(); // warm street light
  ctx.strokeStyle = 'rgba(255,214,120,0.18)'; ctx.lineWidth = 26; ctx.beginPath(); ctx.arc(Z.cx, Z.cy, r - 13, 0, 6.283); ctx.stroke();
  ctx.strokeStyle = '#ffd27a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(Z.cx, Z.cy, r, 0, 6.283); ctx.stroke();
  // lamps along the ring
  const n = Math.max(12, Math.round(r / 45)), lit = 0.75 + 0.25 * Math.sin(t * 9);
  ctx.fillStyle = '#fff1c4'; ctx.globalAlpha = lit; ctx.beginPath();
  for (let k = 0; k < n; k++) { const a = k / n * 6.283 + t * 0.02, lx = Z.cx + Math.cos(a) * r, ly = Z.cy + Math.sin(a) * r;
    if (lx < x0 - 10 || lx > x1 + 10 || ly < y0 - 10 || ly > y1 + 10) continue; ctx.moveTo(lx + 5, ly); ctx.arc(lx, ly, 5, 0, 6.283); }
  ctx.fill(); ctx.globalAlpha = 1;
  if (Z.last) { // Last Light: the final plaza glows and pays 4x
    const b = w.blocks[w.plazas[Z.plaza].block], pu = 0.5 + 0.5 * Math.sin(t * 6), o = w.plazas[Z.plaza].owner;
    ctx.strokeStyle = `rgba(255,214,120,${0.45 + 0.45 * pu})`; ctx.lineWidth = 10 + 6 * pu; ctx.strokeRect(b.x0 - 6, b.y0 - 6, b.x1 - b.x0 + 12, b.y1 - b.y0 + 12);
    ctx.fillStyle = o >= 0 ? w.leaders[o].color : '#ffd27a'; ctx.globalAlpha = 0.12 + 0.08 * pu; ctx.fillRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0); ctx.globalAlpha = 1;
    ctx.fillStyle = '#ffe3a0'; ctx.font = 'bold 22px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.fillText('LAST LIGHT ×4', (b.x0 + b.x1) / 2, b.y0 - 16);
  }
  if (r > Z.r1 + 20) { ctx.strokeStyle = 'rgba(255,214,120,0.35)'; ctx.lineWidth = 3; ctx.setLineDash([16, 14]); ctx.beginPath(); ctx.arc(Z.cx, Z.cy, Z.r1, 0, 6.283); ctx.stroke(); ctx.setLineDash([]); }
}

function hitsHud(R, x, y, w, h) {
  if (!R.avoid) return false;
  for (const a of R.avoid) if (x < a[2] && x + w > a[0] && y < a[3] && y + h > a[1]) return true;
  return false;
}

function botHat(ld) { return ['none', 'none', 'cap', 'none', 'party', 'none', 'tophat', 'none', 'flower'][ld.id % 9]; }

function star(ctx, x, y, r) {
  ctx.beginPath();
  for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  ctx.closePath(); ctx.fill();
}

export function drawHat(ctx, hat, x, y, t) {
  switch (hat) {
    case 'cap': ctx.fillStyle = '#2f6fdf'; ctx.beginPath(); ctx.arc(x, y - 3, 6, Math.PI, 0); ctx.fill(); ctx.fillRect(x, y - 4, 9, 2.5); break;
    case 'party': ctx.fillStyle = '#ffd34d'; ctx.beginPath(); ctx.moveTo(x - 5, y - 4); ctx.lineTo(x + 5, y - 4); ctx.lineTo(x, y - 17); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ff4fa0'; ctx.beginPath(); ctx.arc(x, y - 17, 2.2, 0, 6.283); ctx.fill(); break;
    case 'tophat': ctx.fillStyle = '#18161f'; ctx.fillRect(x - 8, y - 6, 16, 3); ctx.fillRect(x - 5, y - 16, 10, 11); ctx.fillStyle = '#c0283c'; ctx.fillRect(x - 5, y - 8, 10, 2); break;
    case 'flower': for (let k = 0; k < 5; k++) { const a = k * 1.2566 + t; ctx.fillStyle = '#ff8fc8'; ctx.beginPath(); ctx.arc(x + Math.cos(a) * 3.4, y - 11 + Math.sin(a) * 3.4, 2.3, 0, 6.283); ctx.fill(); }
      ctx.fillStyle = '#ffe25a'; ctx.beginPath(); ctx.arc(x, y - 11, 2, 0, 6.283); ctx.fill(); break;
    case 'horns': ctx.fillStyle = '#f0e6d2'; ctx.beginPath(); ctx.moveTo(x - 6, y - 4); ctx.lineTo(x - 9, y - 13); ctx.lineTo(x - 3, y - 6); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x + 6, y - 4); ctx.lineTo(x + 9, y - 13); ctx.lineTo(x + 3, y - 6); ctx.fill(); break;
    case 'halo': ctx.strokeStyle = '#ffe680'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, y - 13 + Math.sin(t * 3), 7, 2.6, 0, 0, 6.283); ctx.stroke(); break;
    case 'crown': ctx.fillStyle = '#ffcc33'; ctx.beginPath(); ctx.moveTo(x - 7, y - 5); ctx.lineTo(x - 7, y - 13); ctx.lineTo(x - 3.5, y - 9); ctx.lineTo(x, y - 15);
      ctx.lineTo(x + 3.5, y - 9); ctx.lineTo(x + 7, y - 13); ctx.lineTo(x + 7, y - 5); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#e0263f'; ctx.beginPath(); ctx.arc(x, y - 8, 1.6, 0, 6.283); ctx.fill(); break;
    case 'wizard': ctx.fillStyle = '#4b3aa8'; ctx.beginPath(); ctx.ellipse(x, y - 5, 9, 2.6, 0, 0, 6.283); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x - 6, y - 5); ctx.lineTo(x + 6, y - 5); ctx.lineTo(x + 3 + Math.sin(t * 2) * 1.5, y - 20); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffe680'; star(ctx, x + 0.5, y - 11, 2.4); break;
    case 'beanie': ctx.fillStyle = '#3d7be0'; ctx.beginPath(); ctx.arc(x, y - 3, 7, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#e8e4f0'; ctx.fillRect(x - 7.5, y - 4.5, 15, 3); ctx.beginPath(); ctx.arc(x, y - 11, 2.6, 0, 6.283); ctx.fill(); break;
    case 'straw': ctx.fillStyle = '#e8c870'; ctx.beginPath(); ctx.ellipse(x, y - 5, 10, 3, 0, 0, 6.283); ctx.fill(); ctx.fillStyle = '#d9b45a'; ctx.beginPath(); ctx.arc(x, y - 6, 5.5, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#c0283c'; ctx.fillRect(x - 5.5, y - 7.5, 11, 2); break;
    case 'lantern': { ctx.strokeStyle = '#2a2433'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, y - 5); ctx.lineTo(x, y - 9); ctx.stroke();
      const g = 0.7 + 0.3 * Math.sin(t * 6); ctx.fillStyle = `rgba(255,200,90,${0.35 * g})`; ctx.beginPath(); ctx.arc(x, y - 14, 8, 0, 6.283); ctx.fill();
      ctx.fillStyle = '#2a2433'; ctx.fillRect(x - 4, y - 20, 8, 2); ctx.fillRect(x - 4, y - 10, 8, 2);
      ctx.fillStyle = '#ffd27a'; ctx.fillRect(x - 3, y - 18, 6, 8); break; }
    case 'headphones': ctx.strokeStyle = '#e8e4f0'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(x, y - 1, 8, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
      ctx.fillStyle = '#ff4f7a'; ctx.fillRect(x - 10, y - 4, 4, 7); ctx.fillRect(x + 6, y - 4, 4, 7); break;
  }
}

export function renderMinimap(mctx, w, size, meId) {
  const s = size / MAP;
  mctx.setTransform(1, 0, 0, 1, 0, 0);
  mctx.clearRect(0, 0, size, size);
  mctx.fillStyle = 'rgba(20,19,28,0.78)'; mctx.fillRect(0, 0, size, size);
  mctx.fillStyle = 'rgba(255,255,255,0.07)';
  if (w.map === 'isle') { mctx.fillStyle = 'rgba(80,170,220,0.35)'; for (const b of w.blocks) if (b.type === 'sea') mctx.fillRect(b.rect.x0 * s, b.rect.y0 * s, BLOCK * s + 0.5, BLOCK * s + 0.5); mctx.fillStyle = 'rgba(255,255,255,0.07)'; }
  for (const b of w.blocks) if (b.rect && b.type !== 'river' && b.type !== 'sea') mctx.fillRect(b.rect.x0 * s, b.rect.y0 * s, (b.rect.x1 - b.rect.x0) * s, (b.rect.y1 - b.rect.y0) * s);
  if (w.map === 'river') { mctx.fillStyle = 'rgba(80,170,220,0.45)'; mctx.fillRect(1380 * s, 0, 240 * s, size);
    mctx.fillStyle = 'rgba(200,180,150,0.8)'; for (const B of [600, 1500, 2400]) mctx.fillRect(1370 * s, (B - 48) * s, 260 * s, 96 * s); }
  if (w.zone) { const Z = w.zone; mctx.fillStyle = 'rgba(0,0,10,0.55)'; mctx.beginPath(); mctx.rect(0, 0, size, size); mctx.arc(Z.cx * s, Z.cy * s, Z.r * s, 0, 6.283, true); mctx.fill('evenodd');
    mctx.strokeStyle = '#ffd27a'; mctx.lineWidth = 1.5; mctx.beginPath(); mctx.arc(Z.cx * s, Z.cy * s, Z.r * s, 0, 6.283); mctx.stroke();
    mctx.strokeStyle = 'rgba(255,214,120,0.5)'; mctx.setLineDash([3, 3]); mctx.beginPath(); mctx.arc(Z.cx * s, Z.cy * s, Z.r1 * s, 0, 6.283); mctx.stroke(); mctx.setLineDash([]); }
  for (const p of w.plazas) { const b = w.blocks[p.block]; mctx.strokeStyle = p.owner >= 0 ? w.leaders[p.owner].color : 'rgba(255,255,255,0.4)'; mctx.lineWidth = 1.5;
    mctx.strokeRect(b.x0 * s, b.y0 * s, (b.x1 - b.x0) * s, (b.y1 - b.y0) * s); }
  for (const L of w.leaders) {
    if (!L.alive) continue;
    mctx.fillStyle = L.color; mctx.beginPath(); mctx.arc(L.x * s, L.y * s, Math.max(1.6, L.rad * s), 0, 6.283); mctx.fill();
    if (L.id === meId) { mctx.strokeStyle = '#fff'; mctx.lineWidth = 1.5; mctx.stroke(); }
  }
}
