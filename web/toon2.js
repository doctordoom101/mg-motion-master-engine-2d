// "Googly" cartoon cast: round white head + ears, big touching eyes, hair/cap, sleeved tee, thin black legs, black shoes & mitten hands.
import { blob, inkShape } from './stick.js';
const INK = '#16161e';
const P = (g, pts, c = true) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (c) g.closePath(); };
const st = (g, pts, w, c = INK) => { g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = c; g.lineWidth = w; P(g, pts, false); g.stroke(); };
const dot = (g, x, y, r, c = INK) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill(); };
const arc = (cx, cy, rx, ry, a0, a1, n = 16) => { const o = []; for (let i = 0; i <= n; i++) { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; o.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return o; };
const D = Math.PI / 180;

// o: see README (hair, shirt, pants, eyes, look, brow, mouth, arms, step, pose, view, glasses, hijab, cheeks, sweat ...)
// After drawing, anchors in design space (400 x 700, after pose rotation) are stored on o:
//   o._head [x,y] head centre, o._hand right hand, o._handL left hand, o._feet midpoint between the soles.
const rotM = (deg, px, py, dx = 0, dy = 0) => { const a = deg * D, c = Math.cos(a), s = Math.sin(a); return ([x, y]) => [px + dx + (x - px) * c - (y - py) * s, py + dy + (x - px) * s + (y - py) * c]; };
export function drawToon(g, o = {}) {
  // pose: 'lying' = on the floor, head to the left (use facing -1 to flip); o.rot = tip over around the soles (deg)
  let M = null;
  if (o.pose === 'lying') M = { deg: -90, px: 200, py: 540, dx: 139, dy: 0 };
  else if (o.rot) M = { deg: o.rot, px: o.pivot ? o.pivot[0] : 200, py: o.pivot ? o.pivot[1] : 680, dx: 0, dy: 0 };
  if (M) { g.save(); g.translate(M.px + M.dx, M.py + M.dy); g.rotate(M.deg * D); g.translate(-M.px, -M.py); }
  const A = drawBody(g, o);
  const T = M ? rotM(M.deg, M.px, M.py, M.dx, M.dy) : (p) => p;
  o._head = T(A.head); o._hand = T(A.hand); o._handL = T(A.handL); o._feet = T(A.feet);
  if (M) g.restore();
  return o;
}

function drawBody(g, o) {
  const seed = o.seed || 1, cx = 200, wa = o.walkAmt || 0, step = o.step || 0, back = o.view === 'back';
  const hipY = 500 + (o.bob || 0), shY = 345 + (o.bob || 0);
  const A = { feet: [cx, 680 + (o.bob || 0) * 0] };
  // legs + shoes
  const feet = [];
  for (const s of [-1, 1]) {
    const sw = Math.sin(step) * 22 * wa * s, hx = cx + s * 24;
    const fx = hx + Math.sin(sw * D) * 175, fy = hipY + Math.cos(sw * D) * 175;
    st(g, [[hx, hipY], [fx, fy]], 9); feet.push([fx, fy + 6]);
    inkShape(g, blob(fx + 18 * (back ? 0 : (o.face || 1)), fy + 6, 36, 17, seed + s, 0.04, 20), INK, 4, seed);
  }
  A.feet = [(feet[0][0] + feet[1][0]) / 2, Math.max(feet[0][1], feet[1][1]) + 17];
  if (o.pants) { inkShape(g, [[cx - 62, hipY - 30], [cx + 62, hipY - 30], [cx + 58, hipY + 60], [cx + 8, hipY + 60], [cx, hipY + 10], [cx - 8, hipY + 60], [cx - 58, hipY + 60]], o.pants, 8, seed); }
  // arms (behind sleeves) with mitten hands
  const arm = (s, a) => { const sx = cx + s * 88, sy = shY + 78; const [a1, a2] = a || [s * 8, s * 4];
    const ex = sx + Math.sin(a1 * D) * 55, ey = sy + Math.cos(a1 * D) * 55, hx = ex + Math.sin(a2 * D) * 80, hy = ey + Math.cos(a2 * D) * 80;
    st(g, [[sx, sy], [ex, ey], [hx, hy]], 9); inkShape(g, blob(hx, hy + 6, 20, 24, seed + s * 3, 0.06, 18), INK, 3, seed);
    if (s === 1 && o.phone) { g.save(); g.translate(hx, hy); g.rotate(-0.3); inkShape(g, [[-14, -40], [16, -40], [16, 14], [-14, 14]], '#2a2e3d', 5, seed); g.fillStyle = back ? '#2a2e3d' : '#dff3ff'; g.fillRect(-9, -34, 20, 40); g.restore(); }
    if (s === 1) A.hand = [hx, hy]; else A.handL = [hx, hy]; };
  // front view: left arm behind the shirt, right arm in front. Back view: the other way round.
  arm(back ? 1 : -1, back ? o.armR : o.armL);
  // shirt with sleeves
  const T = [[cx - 66, shY], [cx - 104, shY + 70], [cx - 78, shY + 92], [cx - 62, shY + 62], [cx - 60, hipY - 10], [cx + 60, hipY - 10], [cx + 62, shY + 62], [cx + 78, shY + 92], [cx + 104, shY + 70], [cx + 66, shY], [cx + 22, shY - 8], [cx - 22, shY - 8]];
  inkShape(g, T, o.shirt || '#f2c23a', 8, seed);
  if (!back) st(g, arc(cx, shY - 6, 24, 16, 10, 170), 6);
  arm(back ? -1 : 1, back ? o.armL : o.armR);
  // head
  const hx = cx + (o.headX || 0), hy = 205 + (o.bob || 0), R = 118, hairCol = o.hairCol || (o.hair === 'spiky' ? '#16161e' : '#a0623a');
  A.head = [hx, hy];
  if (o.hijab) {   // scarf: big rounded hood behind the face + drape over the shoulders, ears hidden
    const hc = typeof o.hijab === 'string' ? o.hijab : '#4f7a6a';
    inkShape(g, [...arc(hx, hy + 10, R * 1.22, R * 1.3, 180, 360, 24), [hx + R * 1.2, hy + R * 0.9], [hx + R * 0.95, shY + 70], [hx - R * 0.95, shY + 70], [hx - R * 1.2, hy + R * 0.9]], hc, 9, seed);
  } else for (const s of [-1, 1]) inkShape(g, blob(hx + s * R * 0.98, hy + 18, 22, 30, seed + s, 0.05, 16), '#ffffff', 7, seed);
  if (o.hair === 'pony' && !o.hijab) inkShape(g, blob(hx + (back ? 0 : 120), hy + (back ? 120 : 40), back ? 40 : 55, back ? 100 : 120, seed + 4, 0.08, 30), hairCol, 8, seed);
  if (o.hair === 'long' && !o.hijab) inkShape(g, [...arc(hx, hy, R * 1.12, R * 1.08, 180, 360, 22), [hx + R * 1.12, hy + R * 0.55], [hx + R * 1.0, hy + R * 1.35], [hx - R * 1.0, hy + R * 1.35], [hx - R * 1.12, hy + R * 0.55]], hairCol, 8, seed);
  if (o.hair === 'bun' && !o.hijab) inkShape(g, blob(hx + (back ? 0 : 10), hy - R * 1.02, 48, 42, seed + 6, 0.06, 24), hairCol, 8, seed);
  const faceR = o.hijab ? R * 0.86 : R;
  if (!(back && o.hair === 'long' && !o.hijab)) inkShape(g, blob(hx, hy + (o.hijab ? 8 : 0), faceR, faceR * 0.96, seed, 0.025), back && !o.hijab ? (o.hair && o.hair !== 'bald' && o.hair !== 'cap' ? hairCol : '#ffffff') : (back ? (typeof o.hijab === 'string' ? o.hijab : '#4f7a6a') : '#ffffff'), 9, seed);
  if (o.hijab && !back) { const hc = typeof o.hijab === 'string' ? o.hijab : '#4f7a6a';   // band framing the forehead
    inkShape(g, [...arc(hx, hy + 8, faceR * 1.02, faceR * 0.98, 190, 350, 20), [hx + faceR * 0.6, hy - faceR * 0.42], [hx - faceR * 0.6, hy - faceR * 0.42]], hc, 7, seed); }
  if (!o.hijab) {
    if (o.hair === 'spiky') { const pts = []; for (let i = 0; i <= 12; i++) { const a = (200 + i * 140 / 12) * D, r = i % 2 ? R * 1.28 : R * 0.98; pts.push([hx + Math.cos(a) * r, hy + 10 + Math.sin(a) * r]); } pts.push([hx + R * 0.7, hy - R * 0.35], [hx - R * 0.7, hy - R * 0.3]); inkShape(g, pts, hairCol, 6, seed); }
    if ((o.hair === 'pony' || o.hair === 'bun' || o.hair === 'long') && !back) inkShape(g, [...arc(hx, hy - 8, R * 1.02, R * 0.98, 190, 350, 20), [hx + R * 0.35, hy - R * 0.62], [hx - R * 0.2, hy - R * 0.5]], hairCol, 7, seed);
    if (o.hair === 'cap') { inkShape(g, [...arc(hx, hy - 10, R * 1.02, R * 0.92, 180, 360, 20), [hx + R, hy - 18], [hx - R, hy - 18]], o.capCol || '#d9412f', 8, seed);
      if (!back) inkShape(g, [[hx - R * 0.85, hy - 34], ...arc(hx - R * 1.15, hy - 14, R * 0.45, R * 0.2, 200, 340, 10).reverse(), [hx - R * 0.8, hy - 8]], o.capCol || '#d9412f', 8, seed);
      else inkShape(g, blob(hx, hy - 10, 26, 12, seed + 2, 0.05, 14), '#ffffff', 5, seed); }
  }
  if (back) return A;
  // googly eyes (touching)
  const ey = hy + 6 + (o.hijab ? 6 : 0), er = 44, look = o.look || [0, 0], f = (o.face || 0) * 18;
  for (const s of [-1, 1]) {
    const x = hx + s * 42 + f;
    inkShape(g, blob(x, ey, er, er * 1.15, seed + s * 7, 0.02, 30), '#ffffff', 7, seed);
    const closed = o.eyes === 'closed' || (o.blink || 0) > 0.5;
    if (closed) st(g, arc(x, ey + 6, er * 0.75, er * 0.35, 15, 165), 7);
    else {
      dot(g, x + look[0] * er * 0.42, ey + look[1] * er * 0.42 + 4, (o.eyes === 'wide' ? 9 : 15) * (o.pupil || 1));
      if (o.eyes === 'half') { g.save(); P(g, blob(x, ey, er, er * 1.15, seed + s * 7, 0.02, 30)); g.clip(); g.fillStyle = '#ffffff'; g.fillRect(x - er - 4, ey - er * 1.3, er * 2 + 8, er * 1.15); g.restore(); st(g, [[x - er + 4, ey - 6], [x + er - 4, ey - 6]], 7); }
    }
    if (o.glasses) { const gc = typeof o.glasses === 'string' ? o.glasses : INK; g.lineWidth = 6; g.strokeStyle = gc; g.beginPath(); g.ellipse(x, ey + 2, er * 1.12, er * 1.2, 0, 0, 6.2832); g.stroke(); }
    const b = o.brow || 0, by = ey - er * 1.3 - Math.max(0, b) * 16 - (o.glasses ? 8 : 0), tilt = (o.angry || 0) * 16 - (o.worry || 0) * 14;
    st(g, [[x - s * 32, by + 6], [x - s * 6, by - 6], [x + s * 26, by + 2]].map(([px, py], i) => [px, py + (i === 0 ? tilt : 0)]), 7);
  }
  if (o.glasses) { const gc = typeof o.glasses === 'string' ? o.glasses : INK; st(g, [[hx + f - 8, ey - 4], [hx + f + 8, ey - 4]], 6, gc); for (const s of [-1, 1]) st(g, [[hx + f + s * 91, ey - 6], [hx + s * R * 0.97, ey - 12]], 6, gc); }
  // sweat drop at the temple; o.sweat = true or 0..1 (slides down)
  if (o.sweat) { const k = typeof o.sweat === 'number' ? o.sweat % 1 : 0.3, sx = hx + R * 0.78 - f * 0.3, sy = hy - R * 0.45 + k * 50;
    inkShape(g, [[sx, sy - 26], [sx + 13, sy - 2], ...arc(sx, sy + 4, 14, 15, 0, 180, 10), [sx - 13, sy - 2]], '#bfe6ff', 5, seed); }
  // mouth
  const mx = hx + f, my = hy + 78 + (o.hijab ? 4 : 0);
  if (o.cheeks) { const k = typeof o.cheeks === 'number' ? o.cheeks : 1;   // puffed cheeks (holding breath)
    for (const s of [-1, 1]) inkShape(g, blob(mx + s * 52, my - 2, 26 * k, 24 * k, seed + s * 11, 0.04, 18), '#ffffff', 6, seed);
    inkShape(g, blob(mx, my + 2, 12, 9, seed, 0.05, 14), '#5a1e28', 5, seed); return A; }
  switch (o.mouth) {
    case 'grin': { const pts = [...arc(mx, my - 6, 48, 30, 0, 180, 16)]; inkShape(g, pts, '#ffffff', 7, seed); for (let i = -2; i <= 2; i++) st(g, [[mx + i * 16, my - 6], [mx + i * 16, my + 18]], 3); st(g, [[mx - 46, my + 4], [mx + 46, my + 4]], 3); break; }
    case 'o': inkShape(g, blob(mx, my + 4, 13, 17, seed, 0.05, 16), '#5a1e28', 6, seed); break;
    case 'frown': st(g, arc(mx, my + 16, 24, 12, 200, 340), 7); break;
    case 'talk': inkShape(g, [...arc(mx, my - 4, 30, 22, 0, 180, 14)], '#5a1e28', 6, seed); break;
    case 'wobble': { const pts = []; for (let i = 0; i <= 14; i++) pts.push([mx - 30 + i * 4.3, my + 4 + Math.sin(i * 1.7) * 5]); st(g, pts, 6); break; }
    case 'flat': st(g, [[mx - 18, my + 4], [mx + 18, my + 2]], 7); break;
    default: st(g, arc(mx, my - 6, 26, 16, 25, 155), 7);
  }
  return A;
}
