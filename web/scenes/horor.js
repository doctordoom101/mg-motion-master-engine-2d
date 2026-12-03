// Dark horror 2D example: night bedroom, flashlight cone, moving branch shadow, eyes in the wardrobe gap.
import { drawToon } from '../toon2.js';
import { rng, rect, poly, noise, mkLayer, view, darkness, post, setInk, style } from '../lib.js';
setInk('#0d0d14');
export const WARD = { x: 900, y: 700, w: 430, h: 1080, gap: 1110 }; // wardrobe, door gap x
export const WIN = { x: 110, y: 420, w: 420, h: 560 };

export function buildLayers() {
  const r = rng(5), INK = style.ink; const [wall, g] = mk();
  g.fillStyle = '#56609a'; g.fillRect(0, 0, wall.width, wall.height);
  for (let x = 0; x < wall.width; x += 90) { g.fillStyle = 'rgba(30,30,60,.25)'; g.fillRect(x, 0, 40, 1760); }  // wallpaper stripes
  noise(g, 0, 0, wall.width, 1760, 'rgba(20,20,45,A)', 300, r, 0.12);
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
  rect(g, WARD.x, WARD.y, WARD.w, WARD.h, '#6a4a3a', 10, r); noise(g, WARD.x, WARD.y, WARD.w, WARD.h, 'rgba(40,20,20,A)', 80, r, 0.15);
  rect(g, WARD.x + 25, WARD.y + 40, WARD.gap - WARD.x - 40, WARD.h - 80, '#7a5644', 7, r);
  rect(g, WARD.gap + 30, WARD.y + 40, WARD.x + WARD.w - WARD.gap - 55, WARD.h - 80, '#7a5644', 7, r);
  g.fillStyle = '#050508'; g.fillRect(WARD.gap - 15, WARD.y + 45, 45, WARD.h - 90);
  for (const x of [WARD.gap - 40, WARD.gap + 55]) { g.fillStyle = '#d9b04a'; g.beginPath(); g.arc(x, WARD.y + 560, 12, 0, 6.3); g.fill(); g.strokeStyle = INK; g.lineWidth = 4; g.stroke(); }
  rect(g, WARD.x - 15, WARD.y - 40, WARD.w + 30, 45, '#5a3a2a', 9, r);
  // floor
  for (let y = 1760; y < wall.height; y += 90) { g.fillStyle = (y / 90) % 2 ? '#3d2c28' : '#45332d'; g.fillRect(0, y, wall.width, 90); g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, y); g.lineTo(wall.width, y); g.stroke(); }
  rect(g, -10, 1735, wall.width + 20, 30, '#2a2030', 6, r);
  // bed corner (left)
  rect(g, -40, 1500, 500, 300, '#2f4a7a', 9, r); rect(g, -40, 1460, 520, 80, '#e9e2d6', 9, r); rect(g, 380, 1460, 80, 420, '#5a3a2a', 9, r);
  // toy bear on floor (creepy prop)
  g.fillStyle = '#8a6a4a'; for (const [x, y, rr] of [[640, 1900, 55], [640, 1820, 42], [608, 1784, 16], [672, 1784, 16]]) { g.beginPath(); g.arc(x, y, rr, 0, 6.3); g.fill(); g.strokeStyle = INK; g.lineWidth = 6; g.stroke(); }
  g.fillStyle = INK; g.beginPath(); g.arc(626, 1815, 5, 0, 6.3); g.arc(654, 1815, 5, 0, 6.3); g.fill(); g.lineWidth = 4; g.beginPath(); g.moveTo(626, 1840); g.lineTo(654, 1838); g.stroke();
  return { wall };
}
const mk = () => mkLayer();

/** Draw an actor at layer position (a.x, a.y = soles), returns layer-space anchors {head, hand, handL, feet}. */
export function drawActor(ctx, cam, a, st, par = 1.03, shadow = 'rgba(0,0,0,.35)') {
  view(ctx, cam, par, st);
  ctx.save(); ctx.translate(a.x, a.y + 4); ctx.scale(1, 0.25); ctx.fillStyle = shadow; ctx.beginPath(); ctx.arc(0, 0, 110 * a.s, 0, 6.3); ctx.fill(); ctx.restore();
  ctx.translate(a.x, a.y); ctx.scale(a.s * (a.facing || 1), a.s); ctx.translate(-200, -680); drawToon(ctx, a.o); ctx.restore();
  const T = ([x, y]) => [a.x + (x - 200) * a.s * (a.facing || 1), a.y + (y - 680) * a.s];
  a.anchors = {}; for (const k of ['head', 'hand', 'handL', 'feet']) if (a.o['_' + k]) a.anchors[k] = T(a.o['_' + k]);
  if (a.anchors.hand) a.hand = a.anchors.hand;
  return a.anchors;
}

// st = { t, dark, eyes, eyeOpen, shake, flash, lights: [] | (actors) => [] }
export function render(ctx, Lay, cam, actors, st) {
  const W = ctx.canvas.width, H = ctx.canvas.height;
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  view(ctx, cam, 0.95, st); ctx.drawImage(Lay.wall, 0, 0);
  // moving branch shadow across the wall (from the moon)
  ctx.save(); ctx.translate(820, 300); ctx.rotate(0.15 * Math.sin(st.t * 1.3)); ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(8,8,20,.45)'; ctx.lineWidth = 26; ctx.beginPath(); ctx.moveTo(-600, -200); ctx.quadraticCurveTo(-200, 60, 200, 120); ctx.stroke();
  ctx.lineWidth = 14; for (const [a, b, c, d] of [[-300, -40, -150, 220], [-50, 70, 80, 330], [90, 110, 260, 300], [-420, -120, -380, 120]]) { ctx.beginPath(); ctx.moveTo(a, b); ctx.quadraticCurveTo((a + c) / 2 + 40, (b + d) / 2, c, d); ctx.stroke(); }
  ctx.restore();
  // eyes in the wardrobe gap
  if (st.eyes > 0) { const ey = WARD.y + 420, ex = WARD.gap + 8; ctx.save(); ctx.globalAlpha = st.eyes;
    for (const dx of [-14, 14]) { ctx.fillStyle = '#fff4c0'; ctx.shadowColor = '#ffde6a'; ctx.shadowBlur = 30; ctx.beginPath(); ctx.ellipse(ex + dx, ey, 9, st.eyeOpen * 13 + 0.5, 0, 0, 6.3); ctx.fill(); ctx.shadowBlur = 0; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(ex + dx, ey, 2.5, st.eyeOpen * 10 + 0.3, 0, 0, 6.3); ctx.fill(); }
    ctx.restore(); }
  ctx.restore();
  for (const a of actors) drawActor(ctx, cam, a, st);
  // darkness with light holes; lights may depend on where the actors' hands ended up (single pass)
  const extra = typeof st.lights === 'function' ? st.lights(actors) : st.lights || [];
  darkness(ctx, cam, st.dark, [{ x: WIN.x + WIN.w / 2, y: WIN.y + WIN.h / 2, r: 520, a: 0.55, glow: false }, ...extra], st);
  post(ctx, st.f ?? 0, { vig: 0.75, vigCol: '0,0,8', vigIn: 0.22, vigOut: 0.72, flash: st.flash, grain: st.grain });
}
