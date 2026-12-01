// Dark horror 2D test: night bedroom, flashlight cone, moving branch shadow, eyes in the wardrobe gap.
import { drawToon } from '../toon2.js';
import { blob } from '../stick.js';
const INK = '#0d0d14', W = 1080, H = 1920, LW = 1400, LH = 2490;
const rng = (s) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
const mk = () => { const c = document.createElement('canvas'); c.width = LW; c.height = LH; return [c, c.getContext('2d')]; };
const poly = (g, pts, fill, w = 7, r = Math.random) => { g.beginPath(); pts.forEach(([x, y], i) => { x += (r() - .5) * 2; y += (r() - .5) * 2; i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (w) { g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = w; g.stroke(); } };
const rect = (g, x, y, w, h, fill, lw = 7, r) => poly(g, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], fill, lw, r);
const noise = (g, x, y, w, h, col, n, r, a = .08) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); for (let i = 0; i < n; i++) { g.fillStyle = col.replace('A', (a * (0.5 + r())).toFixed(3)); g.beginPath(); g.ellipse(x + r() * w, y + r() * h, 20 + r() * 60, 8 + r() * 20, r() * 3, 0, 6.3); g.fill(); } g.restore(); };
export const WARD = { x: 900, y: 700, w: 430, h: 1080, gap: 1110 }; // wardrobe, door gap x
export const WIN = { x: 110, y: 420, w: 420, h: 560 };
export function buildLayers() {
  const r = rng(5); const [wall, g] = mk();
  g.fillStyle = '#56609a'; g.fillRect(0, 0, LW, LH);
  for (let x = 0; x < LW; x += 90) { g.fillStyle = 'rgba(30,30,60,.25)'; g.fillRect(x, 0, 40, 1760); }  // wallpaper stripes
  noise(g, 0, 0, LW, 1760, 'rgba(20,20,45,A)', 300, r, .12);
  // window + moon + sky
  rect(g, WIN.x, WIN.y, WIN.w, WIN.h, '#1b2350', 10, r);
  for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(255,255,230,.8)'; g.beginPath(); g.arc(WIN.x + r() * WIN.w, WIN.y + r() * WIN.h * 0.7, 1.5 + r() * 2, 0, 6.3); g.fill(); }
  g.fillStyle = '#fff6d0'; g.beginPath(); g.arc(WIN.x + 290, WIN.y + 150, 70, 0, 6.3); g.fill(); g.strokeStyle = INK; g.lineWidth = 6; g.stroke();
  for (const [x, y, w, h] of [[WIN.x + WIN.w / 2 - 6, WIN.y, 12, WIN.h], [WIN.x, WIN.y + WIN.h / 2 - 6, WIN.w, 12]]) rect(g, x, y, w, h, '#d8d2c4', 5, r);
  rect(g, WIN.x - 30, WIN.y + WIN.h, WIN.w + 60, 40, '#d8d2c4', 7, r);
  // curtains
  for (const s of [-1, 1]) { const cx = s < 0 ? WIN.x - 40 : WIN.x + WIN.w + 40; poly(g, [[cx - 60, WIN.y - 80], [cx + 60, WIN.y - 80], [cx + 40 + s * 10, WIN.y + WIN.h + 120], [cx - 70, WIN.y + WIN.h + 140]], '#6b2f45', 8, r); }
  rect(g, WIN.x - 140, WIN.y - 100, WIN.w + 280, 22, '#2a2030', 6, r);
  // picture frame (slightly tilted)
  g.save(); g.translate(640, 560); g.rotate(0.06); rect(g, -110, -140, 220, 280, '#8a6a3a', 9, r); rect(g, -80, -110, 160, 220, '#c9c0a8', 6, r);
  g.fillStyle = '#4a4a5a'; g.beginPath(); g.arc(0, -10, 46, 0, 6.3); g.fill(); g.fillRect(-50, 30, 100, 80); g.restore();
  // wardrobe (door gap = dark slit)
  rect(g, WARD.x, WARD.y, WARD.w, WARD.h, '#6a4a3a', 10, r); noise(g, WARD.x, WARD.y, WARD.w, WARD.h, 'rgba(40,20,20,A)', 80, r, .15);
  rect(g, WARD.x + 25, WARD.y + 40, WARD.gap - WARD.x - 40, WARD.h - 80, '#7a5644', 7, r);
  rect(g, WARD.gap + 30, WARD.y + 40, WARD.x + WARD.w - WARD.gap - 55, WARD.h - 80, '#7a5644', 7, r);
  g.fillStyle = '#050508'; g.fillRect(WARD.gap - 15, WARD.y + 45, 45, WARD.h - 90);
  for (const x of [WARD.gap - 40, WARD.gap + 55]) { g.fillStyle = '#d9b04a'; g.beginPath(); g.arc(x, WARD.y + 560, 12, 0, 6.3); g.fill(); g.strokeStyle = INK; g.lineWidth = 4; g.stroke(); }
  rect(g, WARD.x - 15, WARD.y - 40, WARD.w + 30, 45, '#5a3a2a', 9, r);
  // floor
  for (let y = 1760; y < LH; y += 90) { g.fillStyle = (y / 90) % 2 ? '#3d2c28' : '#45332d'; g.fillRect(0, y, LW, 90); g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, y); g.lineTo(LW, y); g.stroke(); }
  rect(g, -10, 1735, LW + 20, 30, '#2a2030', 6, r);
  // bed corner (left)
  rect(g, -40, 1500, 500, 300, '#2f4a7a', 9, r); rect(g, -40, 1460, 520, 80, '#e9e2d6', 9, r); rect(g, 380, 1460, 80, 420, '#5a3a2a', 9, r);
  // toy bear on floor (creepy prop)
  g.fillStyle = '#8a6a4a'; for (const [x, y, rr] of [[640, 1900, 55], [640, 1820, 42], [608, 1784, 16], [672, 1784, 16]]) { g.beginPath(); g.arc(x, y, rr, 0, 6.3); g.fill(); g.strokeStyle = INK; g.lineWidth = 6; g.stroke(); }
  g.fillStyle = INK; g.beginPath(); g.arc(626, 1815, 5, 0, 6.3); g.arc(654, 1815, 5, 0, 6.3); g.fill(); g.lineWidth = 4; g.beginPath(); g.moveTo(626, 1840); g.lineTo(654, 1838); g.stroke();
  return { wall };
}
// light: darkness overlay in layer space; lights = [{x,y,r,a, cone:{dir,spread,len}}]
const dark = document.createElement('canvas'); dark.width = LW; dark.height = LH; const dg = dark.getContext('2d');
function darkness(level, lights) {
  dg.globalCompositeOperation = 'source-over'; dg.clearRect(0, 0, LW, LH); dg.fillStyle = `rgba(4,4,14,${level})`; dg.fillRect(0, 0, LW, LH);
  dg.globalCompositeOperation = 'destination-out';
  for (const L of lights) {
    if (L.cone) { const { x, y } = L, { dir, spread, len } = L.cone; const gr = dg.createRadialGradient(x, y, 20, x, y, len); gr.addColorStop(0, `rgba(0,0,0,${L.a})`); gr.addColorStop(0.75, `rgba(0,0,0,${L.a * 0.7})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
      dg.fillStyle = gr; dg.beginPath(); dg.moveTo(x, y); dg.arc(x, y, len, dir - spread, dir + spread); dg.closePath(); dg.fill(); }
    const gr = dg.createRadialGradient(L.x, L.y, 0, L.x, L.y, L.r); gr.addColorStop(0, `rgba(0,0,0,${L.a})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); dg.fillStyle = gr; dg.fillRect(L.x - L.r, L.y - L.r, 2 * L.r, 2 * L.r);
  }
  return dark;
}
export function render(ctx, Lay, cam, actors, st) {
  const view = (par = 1) => { ctx.save(); ctx.translate(W / 2 + (st.shake || 0), H / 2); ctx.rotate(cam.roll || 0); ctx.scale(cam.zoom, cam.zoom); ctx.translate(-(cam.x - (cam.x - LW / 2) * (1 - par)), -cam.y); };
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  view(0.95); ctx.drawImage(Lay.wall, 0, 0);
  // moving branch shadow across the wall (from the moon)
  ctx.save(); ctx.translate(820, 300); ctx.rotate(0.15 * Math.sin(st.t * 1.3)); ctx.fillStyle = 'rgba(8,8,20,.45)'; ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(8,8,20,.45)'; ctx.lineWidth = 26; ctx.beginPath(); ctx.moveTo(-600, -200); ctx.quadraticCurveTo(-200, 60, 200, 120); ctx.stroke();
  ctx.lineWidth = 14; for (const [a, b, c, d] of [[-300, -40, -150, 220], [-50, 70, 80, 330], [90, 110, 260, 300], [-420, -120, -380, 120]]) { ctx.beginPath(); ctx.moveTo(a, b); ctx.quadraticCurveTo((a + c) / 2 + 40, (b + d) / 2, c, d); ctx.stroke(); }
  ctx.restore();
  // eyes in the wardrobe gap
  if (st.eyes > 0) { const ey = WARD.y + 420, ex = WARD.gap + 8; ctx.save(); ctx.globalAlpha = st.eyes;
    for (const dx of [-14, 14]) { ctx.fillStyle = '#fff4c0'; ctx.shadowColor = '#ffde6a'; ctx.shadowBlur = 30; ctx.beginPath(); ctx.ellipse(ex + dx, ey, 9, st.eyeOpen * 13 + 0.5, 0, 0, 6.3); ctx.fill(); ctx.shadowBlur = 0; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(ex + dx, ey, 2.5, st.eyeOpen * 10 + 0.3, 0, 0, 6.3); ctx.fill(); }
    ctx.restore(); }
  ctx.restore();
  for (const a of actors) { view(1.03);
    ctx.save(); ctx.translate(a.x, a.y + 4); ctx.scale(1, 0.25); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.arc(0, 0, 110 * a.s, 0, 6.3); ctx.fill(); ctx.restore();
    ctx.translate(a.x, a.y); ctx.scale(a.s * (a.facing || 1), a.s); ctx.translate(-200, -680); drawToon(ctx, a.o); ctx.restore();
    if (a.o._hand) a.hand = [a.x + (a.o._hand[0] - 200) * a.s * (a.facing || 1), a.y + (a.o._hand[1] - 680) * a.s]; }
  // darkness with light holes (moonlight from window, flashlight cone)
  view(1.0);
  const lights = [{ x: WIN.x + WIN.w / 2, y: WIN.y + WIN.h / 2, r: 520, a: 0.55 }, ...(st.lights || [])];
  ctx.drawImage(darkness(st.dark, lights), 0, 0);
  // warm additive glow of the flashlight
  for (const L of st.lights || []) if (L.cone) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const gr = ctx.createRadialGradient(L.x, L.y, 0, L.x, L.y, L.cone.len); gr.addColorStop(0, 'rgba(255,220,150,.22)'); gr.addColorStop(1, 'rgba(255,220,150,0)'); ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(L.x, L.y); ctx.arc(L.x, L.y, L.cone.len, L.cone.dir - L.cone.spread, L.cone.dir + L.cone.spread); ctx.fill(); ctx.restore(); }
  ctx.restore();
  // heavy vignette + grain
  const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.22, W / 2, H / 2, H * 0.72); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,8,.75)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  if (st.flash) { ctx.fillStyle = `rgba(255,255,255,${st.flash})`; ctx.fillRect(0, 0, W, H); }
}
