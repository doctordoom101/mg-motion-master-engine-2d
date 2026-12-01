// 2D layered background (painted in code) + toon2 characters + parallax camera. Test scene: a coffee kiosk.
import { drawToon } from '../toon2.js';
import { blob } from '../stick.js';
const INK = '#16161e', W = 1080, H = 1920;
const LW = 1400, LH = 2490; // layer canvas (bigger than frame, for push-ins)
const rng = (s) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
const mk = () => { const c = document.createElement('canvas'); c.width = LW; c.height = LH; return [c, c.getContext('2d')]; };
// wobbly ink rectangle / poly
const wob = (pts, r, a = 2.2) => pts.map(([x, y]) => [x + (r() - .5) * a, y + (r() - .5) * a]);
const poly = (g, pts, fill, w = 7, r = Math.random) => { const p = wob(pts, r); g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (w) { g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = w; g.stroke(); } };
const rect = (g, x, y, w, h, fill, lw = 7, r) => poly(g, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], fill, lw, r);
const paintNoise = (g, x, y, w, h, col, n, r, a = .08) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); for (let i = 0; i < n; i++) { g.fillStyle = col.replace('A', (a * (0.5 + r())).toFixed(3)); g.beginPath(); g.ellipse(x + r() * w, y + r() * h, 20 + r() * 60, 8 + r() * 20, r() * 3, 0, 6.3); g.fill(); } g.restore(); };
const shadeBand = (g, x, y, w, h, a = .18) => { const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, `rgba(40,20,60,${a})`); gr.addColorStop(1, 'rgba(40,20,60,0)'); g.fillStyle = gr; g.fillRect(x, y, w, h); };

export function buildLayers() {
  const r = rng(11);
  // ---- far: back wall ----
  const [wall, g] = mk();
  g.fillStyle = '#f4b860'; g.fillRect(0, 0, LW, LH);
  paintNoise(g, 0, 0, LW, LH, 'rgba(255,240,210,A)', 400, r); paintNoise(g, 0, 0, LW, LH, 'rgba(200,110,40,A)', 250, r);
  // ceiling + blue header band with lamps
  rect(g, -10, -10, LW + 20, 330, '#e9e2d6', 0, r); rect(g, -10, 300, LW + 20, 120, '#2f78c4', 8, r); shadeBand(g, 0, 420, LW, 80, .25);
  for (const x of [250, 700, 1150]) { g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 150); g.stroke(); poly(g, [[x - 70, 150], [x + 70, 150], [x + 45, 100], [x - 45, 100]], '#1f5a96', 7, r); g.fillStyle = 'rgba(255,240,180,.35)'; g.beginPath(); g.moveTo(x - 60, 155); g.lineTo(x + 60, 155); g.lineTo(x + 200, 700); g.lineTo(x - 200, 700); g.fill(); }
  // menu boards (icons, no text)
  const icons = [(x, y) => { poly(g, [[x - 30, y - 20], [x + 30, y - 20], [x + 24, y + 40], [x - 24, y + 40]], '#ffffff', 5, r); g.fillStyle = '#7a4a2a'; g.fillRect(x - 26, y - 14, 52, 14); }, (x, y) => { g.beginPath(); g.ellipse(x, y + 10, 40, 26, 0, 0, 6.3); g.fillStyle = '#e8a33a'; g.fill(); g.strokeStyle = INK; g.lineWidth = 5; g.stroke(); g.fillStyle = '#7a3a1a'; g.fillRect(x - 38, y + 4, 76, 10); }, (x, y) => { poly(g, [[x - 26, y - 30], [x + 26, y - 30], [x + 18, y + 40], [x - 18, y + 40]], '#d9412f', 5, r); g.fillStyle = '#fff'; g.fillRect(x - 22, y - 8, 44, 10); }];
  for (let i = 0; i < 3; i++) { const x = 130 + i * 400; rect(g, x, 520, 340, 260, '#fbf6e8', 9, r); for (let k = 0; k < 3; k++) { icons[(i + k) % 3](x + 70 + k * 100, 600); g.fillStyle = INK; g.fillRect(x + 40 + k * 100, 690, 60, 8); g.fillStyle = '#d9412f'; g.fillRect(x + 50 + k * 100, 720, 40, 8); } }
  // shelf with cups + coffee machine
  rect(g, 80, 1000, 600, 26, '#8a5a2b', 7, r); for (let i = 0; i < 7; i++) { const x = 110 + i * 80; poly(g, [[x, 940], [x + 52, 940], [x + 46, 1000], [x + 6, 1000]], ['#ffffff', '#f2c23a', '#2f78c4'][i % 3], 6, r); }
  rect(g, 80, 1200, 600, 26, '#8a5a2b', 7, r); for (let i = 0; i < 5; i++) { const x = 120 + i * 110; rect(g, x, 1100, 80, 100, ['#d9412f', '#5aa06a', '#f2c23a'][i % 3], 6, r); }
  rect(g, 820, 960, 420, 340, '#b9c3cf', 9, r); rect(g, 860, 1000, 340, 120, '#6b7c90', 7, r); for (const x of [900, 1060]) { rect(g, x, 1120, 40, 60, INK, 0, r); } g.fillStyle = '#ff5a4a'; g.beginPath(); g.arc(1180, 1050, 14, 0, 6.3); g.fill();
  // window with plant
  rect(g, 1250, 520, 200, 420, '#9fd3ef', 9, r); g.fillStyle = '#fff'; g.globalAlpha = .6; g.fillRect(1280, 560, 30, 300); g.globalAlpha = 1;
  // ---- mid: counter + floor ----
  const [mid, m] = mk();
  // floor tiles
  for (let y = 1700; y < LH; y += 110) for (let x = -110; x < LW + 110; x += 110) { const k = ((x / 110 + y / 110) | 0) % 2; m.fillStyle = k ? '#efe6d6' : '#d9cdb8'; m.fillRect(x + ((y / 110) % 2) * 0, y, 110, 110); }
  m.strokeStyle = 'rgba(22,22,30,.35)'; m.lineWidth = 3; for (let y = 1700; y < LH; y += 110) { m.beginPath(); m.moveTo(0, y); m.lineTo(LW, y); m.stroke(); }
  shadeBand(m, 0, 1700, LW, 120, .3);
  // counter
  rect(m, -20, 1330, LW + 40, 60, '#fbf6e8', 9, r); rect(m, -20, 1390, LW + 40, 330, '#e8732e', 9, r); paintNoise(m, 0, 1390, LW, 330, 'rgba(255,200,140,A)', 120, r);
  for (const x of [200, 560, 920, 1280]) rect(m, x, 1430, 260, 250, '#f08c3e', 7, r);
  shadeBand(m, 0, 1390, LW, 60, .3);
  // register + tray with food on counter
  rect(m, 1050, 1180, 220, 150, '#3a3f52', 8, r); rect(m, 1080, 1200, 160, 60, '#9fd3ef', 6, r); rect(m, 1040, 1290, 240, 40, '#2a2e3d', 7, r);
  rect(m, 250, 1290, 380, 40, '#d9412f', 7, r);
  m.beginPath(); m.ellipse(340, 1270, 60, 34, 0, Math.PI, 0); m.fillStyle = '#e8a33a'; m.fill(); m.strokeStyle = INK; m.lineWidth = 6; m.stroke(); m.fillStyle = '#7a3a1a'; m.fillRect(282, 1268, 116, 14); m.strokeRect(282, 1268, 116, 14);
  poly(m, [[460, 1180], [520, 1180], [510, 1292], [470, 1292]], '#ffffff', 6, r); m.fillStyle = '#d9412f'; m.fillRect(466, 1215, 48, 18);
  poly(m, [[560, 1220], [610, 1220], [600, 1292], [570, 1292]], '#f2c23a', 6, r);
  // ---- foreground: plant pot (big, blurred-ish) ----
  const [fg, f] = mk();
  f.save(); f.filter = 'blur(6px)';
  for (let i = 0; i < 9; i++) { const a = -2.6 + i * 0.32; f.fillStyle = i % 2 ? '#3f8a4a' : '#57a85e'; f.beginPath(); f.ellipse(1330 + Math.cos(a) * 160, 1900 + Math.sin(a) * 260, 60, 190, a + 1.57, 0, 6.3); f.fill(); }
  f.fillStyle = '#c0553a'; f.fillRect(1220, 2050, 260, 400); f.restore();
  return { wall, mid, fg };
}

// camera: {x, y (layer px, centre), zoom, roll}
export function renderFrame(ctx, L, cam, actors, fx = {}) {
  const draw = (img, par) => { ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(cam.roll || 0); ctx.scale(cam.zoom * (1 + (par - 1) * 0.6 * (cam.zoom - 1) * 4), cam.zoom * (1 + (par - 1) * 0.6 * (cam.zoom - 1) * 4)); ctx.translate(-(cam.x - (cam.x - LW / 2) * (1 - par)), -cam.y); if (img) ctx.drawImage(img, 0, 0); return ctx; };
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  draw(L.wall, 0.85); ctx.restore();
  // actors behind the counter
  for (const a of actors.filter((a) => a.behind)) { draw(null, 0.92); ctx.translate(a.x, a.y); ctx.scale(a.s * (a.facing || 1), a.s); ctx.translate(-200, -680); drawToon(ctx, a.o); ctx.restore(); }
  draw(L.mid, 1.0); ctx.restore();
  for (const a of actors.filter((a) => !a.behind)) { draw(null, 1.04);
    ctx.save(); ctx.translate(a.x, a.y + 4); ctx.scale(1, 0.25); ctx.fillStyle = 'rgba(40,20,60,.25)'; ctx.beginPath(); ctx.arc(0, 0, 110 * a.s, 0, 6.3); ctx.fill(); ctx.restore();
    ctx.translate(a.x, a.y); ctx.scale(a.s * (a.facing || 1), a.s); ctx.translate(-200, -680); drawToon(ctx, a.o); ctx.restore(); }
  draw(L.fg, 1.25); ctx.restore();
  // vignette + flash
  const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(30,10,30,.35)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  if (fx.flash) { ctx.fillStyle = `rgba(255,255,255,${fx.flash})`; ctx.fillRect(0, 0, W, H); }
}
