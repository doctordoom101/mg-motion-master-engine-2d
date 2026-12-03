// Bright 2D example: layered background painted in code + toon2 characters + parallax camera. A coffee kiosk.
import { drawToon } from '../toon2.js';
import { rng, poly, rect, noise, shadeBand, leaf, mkLayer, cacheLayer, view, post, setInk, style, LW, LH } from '../lib.js';
setInk('#16161e');

export function buildLayers() {
  const r = rng(11), INK = style.ink;
  // ---- far: back wall ----
  const [wall, g] = mkLayer();
  g.fillStyle = '#f4b860'; g.fillRect(0, 0, LW, LH);
  noise(g, 0, 0, LW, LH, 'rgba(255,240,210,A)', 400, r); noise(g, 0, 0, LW, LH, 'rgba(200,110,40,A)', 250, r);
  // ceiling + blue header band with lamps
  rect(g, -10, -10, LW + 20, 330, '#e9e2d6', 0, r); rect(g, -10, 300, LW + 20, 120, '#2f78c4', 8, r); shadeBand(g, 0, 420, LW, 80, 0.25);
  for (const x of [250, 700, 1150]) { g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 150); g.stroke(); poly(g, [[x - 70, 150], [x + 70, 150], [x + 45, 100], [x - 45, 100]], '#1f5a96', 7, r); g.fillStyle = 'rgba(255,240,180,.35)'; g.beginPath(); g.moveTo(x - 60, 155); g.lineTo(x + 60, 155); g.lineTo(x + 200, 700); g.lineTo(x - 200, 700); g.fill(); }
  // menu boards (icons, no text)
  const icons = [(x, y) => { poly(g, [[x - 30, y - 20], [x + 30, y - 20], [x + 24, y + 40], [x - 24, y + 40]], '#ffffff', 5, r); g.fillStyle = '#7a4a2a'; g.fillRect(x - 26, y - 14, 52, 14); }, (x, y) => { g.beginPath(); g.ellipse(x, y + 10, 40, 26, 0, 0, 6.3); g.fillStyle = '#e8a33a'; g.fill(); g.strokeStyle = INK; g.lineWidth = 5; g.stroke(); g.fillStyle = '#7a3a1a'; g.fillRect(x - 38, y + 4, 76, 10); }, (x, y) => { poly(g, [[x - 26, y - 30], [x + 26, y - 30], [x + 18, y + 40], [x - 18, y + 40]], '#d9412f', 5, r); g.fillStyle = '#fff'; g.fillRect(x - 22, y - 8, 44, 10); }];
  for (let i = 0; i < 3; i++) { const x = 130 + i * 400; rect(g, x, 520, 340, 260, '#fbf6e8', 9, r); for (let k = 0; k < 3; k++) { icons[(i + k) % 3](x + 70 + k * 100, 600); g.fillStyle = INK; g.fillRect(x + 40 + k * 100, 690, 60, 8); g.fillStyle = '#d9412f'; g.fillRect(x + 50 + k * 100, 720, 40, 8); } }
  // shelf with cups + coffee machine
  rect(g, 80, 1000, 600, 26, '#8a5a2b', 7, r); for (let i = 0; i < 7; i++) { const x = 110 + i * 80; poly(g, [[x, 940], [x + 52, 940], [x + 46, 1000], [x + 6, 1000]], ['#ffffff', '#f2c23a', '#2f78c4'][i % 3], 6, r); }
  rect(g, 80, 1200, 600, 26, '#8a5a2b', 7, r); for (let i = 0; i < 5; i++) { const x = 120 + i * 110; rect(g, x, 1100, 80, 100, ['#d9412f', '#5aa06a', '#f2c23a'][i % 3], 6, r); }
  rect(g, 820, 960, 420, 340, '#b9c3cf', 9, r); rect(g, 860, 1000, 340, 120, '#6b7c90', 7, r); for (const x of [900, 1060]) { rect(g, x, 1120, 40, 60, INK, 0, r); } g.fillStyle = '#ff5a4a'; g.beginPath(); g.arc(1180, 1050, 14, 0, 6.3); g.fill();
  // window with plant
  rect(g, 1250, 520, 200, 420, '#9fd3ef', 9, r); g.fillStyle = '#fff'; g.globalAlpha = 0.6; g.fillRect(1280, 560, 30, 300); g.globalAlpha = 1;
  for (let i = 0; i < 7; i++) leaf(g, 1330, 935, -1.57 + (i - 3) * 0.32, 90 + r() * 40, i % 2 ? '#3f8a4a' : '#57a85e', 4);
  // ---- mid: counter + floor ----
  const [mid, m] = mkLayer();
  for (let y = 1700; y < LH; y += 110) for (let x = -110; x < LW + 110; x += 110) { const k = ((x / 110 + y / 110) | 0) % 2; m.fillStyle = k ? '#efe6d6' : '#d9cdb8'; m.fillRect(x, y, 110, 110); }
  m.strokeStyle = 'rgba(22,22,30,.35)'; m.lineWidth = 3; for (let y = 1700; y < LH; y += 110) { m.beginPath(); m.moveTo(0, y); m.lineTo(LW, y); m.stroke(); }
  shadeBand(m, 0, 1700, LW, 120, 0.3);
  // counter
  rect(m, -20, 1330, LW + 40, 60, '#fbf6e8', 9, r); rect(m, -20, 1390, LW + 40, 330, '#e8732e', 9, r); noise(m, 0, 1390, LW, 330, 'rgba(255,200,140,A)', 120, r);
  for (const x of [200, 560, 920, 1280]) rect(m, x, 1430, 260, 250, '#f08c3e', 7, r);
  shadeBand(m, 0, 1390, LW, 60, 0.3);
  // register + tray with food on counter
  rect(m, 1050, 1180, 220, 150, '#3a3f52', 8, r); rect(m, 1080, 1200, 160, 60, '#9fd3ef', 6, r); rect(m, 1040, 1290, 240, 40, '#2a2e3d', 7, r);
  rect(m, 250, 1290, 380, 40, '#d9412f', 7, r);
  m.beginPath(); m.ellipse(340, 1270, 60, 34, 0, Math.PI, 0); m.fillStyle = '#e8a33a'; m.fill(); m.strokeStyle = INK; m.lineWidth = 6; m.stroke(); m.fillStyle = '#7a3a1a'; m.fillRect(282, 1268, 116, 14); m.strokeRect(282, 1268, 116, 14);
  poly(m, [[460, 1180], [520, 1180], [510, 1292], [470, 1292]], '#ffffff', 6, r); m.fillStyle = '#d9412f'; m.fillRect(466, 1215, 48, 18);
  poly(m, [[560, 1220], [610, 1220], [600, 1292], [570, 1292]], '#f2c23a', 6, r);
  // ---- foreground: big plant pot, pre-blurred ONCE (filter: blur() per frame is expensive) ----
  const fg = cacheLayer('kedai-fg', LW, LH, (f) => {
    f.filter = 'blur(6px)';
    for (let i = 0; i < 9; i++) { const a = -2.6 + i * 0.32; f.fillStyle = i % 2 ? '#3f8a4a' : '#57a85e'; f.beginPath(); f.ellipse(1330 + Math.cos(a) * 160, 1900 + Math.sin(a) * 260, 60, 190, a + 1.57, 0, 6.3); f.fill(); }
    f.fillStyle = '#c0553a'; f.fillRect(1220, 2050, 260, 400); f.filter = 'none';
  });
  return { wall, mid, fg };
}

const drawActor = (ctx, cam, a, par, st) => {
  view(ctx, cam, par, st);
  if (!a.behind) { ctx.save(); ctx.translate(a.x, a.y + 4); ctx.scale(1, 0.25); ctx.fillStyle = 'rgba(40,20,60,.25)'; ctx.beginPath(); ctx.arc(0, 0, 110 * a.s, 0, 6.3); ctx.fill(); ctx.restore(); }
  ctx.translate(a.x, a.y); ctx.scale(a.s * (a.facing || 1), a.s); ctx.translate(-200, -680); drawToon(ctx, a.o); ctx.restore();
};

// camera: {x, y (layer px, centre), zoom, roll}; fx = { f, flash, shake, grain }
export function renderFrame(ctx, L, cam, actors, fx = {}) {
  cam = { zpar: 2.4, ...cam };
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  view(ctx, cam, 0.85, fx).drawImage(L.wall, 0, 0); ctx.restore();
  for (const a of actors.filter((a) => a.behind)) drawActor(ctx, cam, a, 0.92, fx);   // behind the counter
  view(ctx, cam, 1.0, fx).drawImage(L.mid, 0, 0); ctx.restore();
  for (const a of actors.filter((a) => !a.behind)) drawActor(ctx, cam, a, 1.04, fx);
  view(ctx, cam, 1.25, fx).drawImage(L.fg, 0, 0); ctx.restore();
  post(ctx, fx.f ?? 0, { vig: 0.35, vigCol: '30,10,30', flash: fx.flash, grain: fx.grain });
}
