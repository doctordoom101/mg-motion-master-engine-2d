// Hand-drawn stickman cards: pure-white wobbly head, dark navy-black uneven outline, black stick limbs, dot hands,
// no nose, no face shading, costume = body. Design space 400 x 700 units, soles at y = 680.
export const INK = '#1a1a2e';
const D2R = Math.PI / 180;
const nz = (seed, k) => { const x = Math.sin(seed * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const lerp = (a, b, t) => a + (b - a) * t;

export const OUTFITS = {
  kamu: { shirt: '#3b6fb6', pants: '#2c2c3a', pj: true },
  teman: { shirt: '#e0832b', pants: '#3a2c2c' },
  petugas: { shirt: '#4a8fd0', overalls: '#2f5aa0', cap: '#e9c46a' },
};

// wobbly closed outline points
export const blob = (cx, cy, rx, ry, seed, wob = 0.035, n = 56) => {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const k = 1 + wob * (Math.sin(a * 3 + seed) * 0.6 + Math.sin(a * 5 + seed * 2.3) * 0.4 + (nz(seed, i) - 0.5) * 0.5);
    pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
  }
  return pts;
};
const path = (g, pts, close = true) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (close) g.closePath(); };
// marker-like outline: a thick stroke plus a thinner offset pass -> uneven line weight
export const inkShape = (g, pts, fill, w = 11, seed = 1) => {
  path(g, pts); if (fill) { g.fillStyle = fill; g.fill(); }
  g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = INK;
  g.lineWidth = w; g.stroke();
  g.save(); g.translate(1.6 * Math.cos(seed), 2.2); g.lineWidth = w * 0.55;
  const half = pts.slice(Math.floor(pts.length * 0.15), Math.floor(pts.length * 0.62)); path(g, half, false); g.stroke(); g.restore();
};
const stroke = (g, pts, w, col = INK) => { g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = col; g.lineWidth = w; path(g, pts, false); g.stroke(); };
const dot = (g, x, y, r, col = INK) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
const limb = (a, ang1, l1, ang2, l2) => { // angles in degrees from straight down, positive = toward +x
  const k = [a[0] + Math.sin(ang1 * D2R) * l1, a[1] + Math.cos(ang1 * D2R) * l1];
  const e = [k[0] + Math.sin(ang2 * D2R) * l2, k[1] + Math.cos(ang2 * D2R) * l2];
  return [a, k, e];
};
const arcPts = (cx, cy, rx, ry, a0, a1, n = 14) => { const o = []; for (let i = 0; i <= n; i++) { const a = (a0 + (a1 - a0) * i / n) * D2R; o.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return o; };

// face: expr = {eyes:'open'|'wide'|'half'|'closed'|'empty'|'spiral', brow:-1..1 (neg = angry/down-in, pos = raised), worry, mouth:'flat'|'smile'|'frown'|'o'|'grin'|'yawn'|'wide'|'wobble', look:[x,y], bags}
export const drawFace = (g, cx, cy, R, ex, blink = 0, seed = 1) => {
  const e = { eyes: 'open', brow: 0, mouth: 'flat', look: [0, 0], ...ex };
  const ey = cy - R * 0.08, sep = R * 0.36, er = R * 0.2, lx = e.look[0] * er * 0.45, ly = e.look[1] * er * 0.45;
  const fx = (e.face || 0) * R * 0.18; // facing shift
  for (const s of [-1, 1]) {
    const x = cx + s * sep + fx;
    const closed = e.eyes === 'closed' || blink > 0.5;
    if (closed) stroke(g, arcPts(x, ey, er * 0.9, er * 0.45, 10, 170), 7);
    else if (e.eyes === 'half') { inkShape(g, blob(x, ey, er, er * 1.05, seed + s, 0.02, 24), '#ffffff', 6, seed); g.fillStyle = INK; g.fillRect(x - er - 3, ey - er - 3, 2 * er + 6, er * 1.05); dot(g, x + lx, ey + er * 0.35, er * 0.32); }
    else if (e.eyes === 'empty') { inkShape(g, blob(x, ey, er * 1.1, er * 1.35, seed + s, 0.05, 24), INK, 6, seed); }
    else if (e.eyes === 'spiral') { inkShape(g, blob(x, ey, er, er, seed + s, 0.02, 24), '#ffffff', 6, seed); const p = []; for (let i = 0; i < 40; i++) { const a = i * 0.45, r = er * i / 44; p.push([x + Math.cos(a) * r, ey + Math.sin(a) * r]); } stroke(g, p, 4); }
    else {
      const k = e.eyes === 'wide' ? 1.35 : 1;
      inkShape(g, blob(x, ey, er * k, er * k * 1.08, seed + s, 0.03, 24), '#ffffff', 6, seed);
      dot(g, x + lx * k, ey + ly * k, er * (e.eyes === 'wide' ? 0.22 : 0.34));
    }
    if (e.bags) stroke(g, arcPts(x, ey + er * 0.25, er * 1.05, er * 0.95, 30, 150), 4);
    // brows
    const by = ey - er * (e.eyes === 'wide' ? 1.75 : 1.45) - (e.brow > 0 ? e.brow * R * 0.12 : 0);
    const tilt = (e.brow < 0 ? -e.brow * 0.35 : 0) - (e.worry || 0) * 0.35; // + = inner end lower
    const ix = x - s * er * 1.0, ox = x + s * er * 1.0;
    stroke(g, [[ox, by - tilt * R * 0.1], [x, by - R * 0.04 + (e.worry ? R * -0.03 : 0)], [ix, by + tilt * R * 0.22]], 8);
  }
  const my = cy + R * 0.5, mx = cx + fx;
  switch (e.mouth) {
    case 'smile': stroke(g, arcPts(mx, my - R * 0.1, R * 0.22, R * 0.14, 20, 160), 7); break;
    case 'frown': stroke(g, arcPts(mx, my + R * 0.08, R * 0.2, R * 0.1, 200, 340), 7); break;
    case 'o': inkShape(g, blob(mx, my, R * 0.09, R * 0.12, seed, 0.05, 20), '#3a1020', 6, seed); break;
    case 'yawn': inkShape(g, blob(mx, my, R * 0.13, R * 0.2, seed, 0.06, 24), '#3a1020', 6, seed); break;
    case 'grin': { const p = blob(mx, my - R * 0.02, R * 0.26, R * 0.1, seed, 0.03, 30); inkShape(g, p, '#ffffff', 6, seed); for (let i = -2; i <= 2; i++) stroke(g, [[mx + i * R * 0.09, my - R * 0.1], [mx + i * R * 0.09, my + R * 0.07]], 3); break; }
    case 'wide': { inkShape(g, blob(mx, my + R * 0.05, R * 0.34, R * 0.24, seed, 0.06, 30), INK, 6, seed); for (let i = -3; i <= 3; i++) { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(mx + i * R * 0.09 - R * 0.035, my - R * 0.14); g.lineTo(mx + i * R * 0.09 + R * 0.035, my - R * 0.14); g.lineTo(mx + i * R * 0.09, my - R * 0.03); g.fill(); } break; }
    case 'wobble': { const p = []; for (let i = 0; i <= 16; i++) p.push([mx - R * 0.22 + i * R * 0.0275, my + Math.sin(i * 1.6) * R * 0.035]); stroke(g, p, 6); break; }
    default: stroke(g, [[mx - R * 0.15, my], [mx, my + R * 0.015], [mx + R * 0.15, my - R * 0.005]], 7);
  }
};

// pose: {step (walk phase rad), walkAmt 0..1, armL, armR [shoulder°, elbow°] (from down, + = toward viewer-right), lean°, headTilt°, bob, sit, prop:'broom'|'mug'|null}
export const drawStick = (g, o = {}) => {
  const out = { shirt: '#3b6fb6', pants: '#2c2c3a', ...(o.outfit || OUTFITS.kamu) }, ex = o.expr || {}, seed = o.seed || 1;
  const step = o.step || 0, wa = o.walkAmt ?? 0, lean = o.lean || 0, sit = o.sit || 0;
  const bob = (o.bob || 0) + wa * Math.abs(Math.sin(step)) * -10;
  const hipY = lerp(470, 560, sit) + bob, hipX = 200;
  g.save(); g.translate(200, 680); g.rotate(lean * D2R); g.translate(-200, -680);
  // legs
  const legSwing = Math.sin(step) * 26 * wa;
  const legs = [];
  for (const s of [-1, 1]) {
    const a = [hipX + s * 22, hipY];
    if (sit) legs.push(limb(a, -80 * s * 0 + 82, 100, 0, 120 * (1 - sit) + 110 * sit));
    else { const sw = s * legSwing; legs.push(limb(a, sw, 108, sw + Math.max(0, -s * Math.cos(step) * 22 * wa), 105 + (680 - 470 - 213) * 0)); }
  }
  // torso
  const tTop = hipY - 185, tw = 78, breathe = (o.breath || 0) * 3;
  const torso = blob(200, (tTop + hipY + 10) / 2, tw + breathe, (hipY + 10 - tTop) / 2, seed + 7, 0.03, 40);
  const shL = [200 - tw * 0.82, tTop + 34], shR = [200 + tw * 0.82, tTop + 34];
  const armL = limb(shL, o.armL ? o.armL[0] : -14, 82, o.armL ? o.armL[1] : -8, 80);
  const armR = limb(shR, o.armR ? o.armR[0] : 14, 82, o.armR ? o.armR[1] : 8, 80);
  // back arm (left) behind torso
  stroke(g, armL, 10); dot(g, armL[2][0], armL[2][1], 12);
  for (const l of legs) stroke(g, l, 10);
  // body costume
  g.save(); path(g, torso); g.clip();
  g.fillStyle = out.overalls ? out.shirt : out.shirt; g.fillRect(0, 0, 400, 700);
  if (out.pj) { g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 9; for (let x = 120; x < 300; x += 30) { g.beginPath(); g.moveTo(x, tTop); g.lineTo(x, hipY + 20); g.stroke(); } }
  if (out.overalls) { g.fillStyle = out.overalls; g.fillRect(140, tTop + 70, 120, 200); g.fillRect(150, tTop, 18, 80); g.fillRect(232, tTop, 18, 80); dot(g, 159, tTop + 70, 6, '#e9c46a'); dot(g, 241, tTop + 70, 6, '#e9c46a'); }
  g.fillStyle = out.pants; g.fillRect(0, hipY - 40, 400, 100);
  g.restore();
  inkShape(g, torso, null, 10, seed);
  // front arm
  stroke(g, armR, 10); dot(g, armR[2][0], armR[2][1], 12);
  if (o.prop === 'broom') { const h = armR[2]; stroke(g, [[h[0] - 60, h[1] - 200], [h[0] + 30, h[1] + 120]], 10, '#8a5a2b'); const b = [h[0] + 30, h[1] + 120]; inkShape(g, [[b[0] - 36, b[1]], [b[0] + 26, b[1] - 18], [b[0] + 60, b[1] + 60], [b[0] - 20, b[1] + 80]], '#e9c46a', 7, seed); }
  if (o.prop === 'mug') { const h = armR[2]; inkShape(g, [[h[0] - 22, h[1] - 40], [h[0] + 22, h[1] - 40], [h[0] + 20, h[1] + 8], [h[0] - 20, h[1] + 8]], '#e86a4a', 7, seed); }
  // head
  const R = 108, hx = 200 + (o.headX || 0), hy = tTop - R * 0.86;
  g.save(); g.translate(hx, hy + R); g.rotate((o.headTilt || 0) * D2R); g.translate(-hx, -(hy + R));
  if (out.cap) { inkShape(g, [[hx - R * 0.95, hy - R * 0.25], [hx + R * 0.95, hy - R * 0.25], [hx + R * 0.7, hy - R * 0.95], [hx - R * 0.7, hy - R * 0.95]], out.cap, 9, seed); }
  inkShape(g, blob(hx, hy, R, R * 0.97, seed, 0.04), '#ffffff', 12, seed);
  if (out.cap) inkShape(g, [[hx - R * 1.0, hy - R * 0.55], [hx + R * 1.05, hy - R * 0.55], [hx + R * 1.0, hy - R * 0.35], [hx - R * 0.95, hy - R * 0.35]], out.cap, 8, seed);
  if (o.nightcap) { inkShape(g, [[hx - R * 0.78, hy - R * 0.68], [hx + R * 0.72, hy - R * 0.74], [hx + R * 1.25, hy - R * 1.32], [hx + R * 0.15, hy - R * 1.22]], '#6b95d6', 9, seed); inkShape(g, blob(hx + R * 1.28, hy - R * 1.32, 19, 19, seed, 0.05, 16), '#ffffff', 6, seed); }
  if (!o.back) drawFace(g, hx, hy, R, ex, o.blink || 0, seed);
  else stroke(g, arcPts(hx, hy + R * 0.2, R * 0.55, R * 0.5, 200, 340), 5, 'rgba(26,26,46,.35)');
  g.restore();
  g.restore();
};

// ---- creatures / props drawn as cards ----
export const drawSheep = (g, o = {}) => { // design 400x400, feet at y=380
  const seed = o.seed || 3, step = o.step || 0;
  for (const [x, s] of [[130, 1], [170, -1], [240, 1], [280, -1]]) stroke(g, [[x, 250], [x + Math.sin(step) * 18 * s, 375]], 10);
  const body = []; const n = 22;
  for (let i = 0; i < n; i++) { const a = i / n * 6.283; const r = 1 + 0.12 * Math.abs(Math.sin(a * 5.5 + seed)); body.push([210 + Math.cos(a) * 130 * r, 200 + Math.sin(a) * 85 * r]); }
  inkShape(g, body, '#fbf8f1', 11, seed);
  const hx = o.turn ? 230 : 330, hy = 165 + (o.headY || 0);
  inkShape(g, blob(hx, hy, 52, 62, seed, 0.03, 30), '#2a2438', 10, seed);
  drawFace(g, hx, hy - 4, 62, { eyes: o.eyes || 'open', mouth: o.mouth || 'flat', brow: o.brow ?? 0, look: o.look || [0.6, 0], face: 0 }, o.blink || 0, seed);
  if (o.hoof) { stroke(g, [[hx + 40, hy + 50], [hx + 110, hy - 20]], 10); for (let i = 0; i < 3; i++) stroke(g, [[hx + 110, hy - 20], [hx + 105 + i * 18, hy - 70]], 7); }
};
export const drawShadow = (g, o = {}) => { // 400x700 creeping shadow figure
  const t = o.t || 0, seed = 9;
  const pts = []; const n = 48;
  for (let i = 0; i < n; i++) { const a = i / n * 6.283; const r = 1 + 0.08 * Math.sin(a * 6 + t * 3) + 0.05 * Math.sin(a * 11 - t * 5); pts.push([200 + Math.cos(a) * 150 * r, 400 + Math.sin(a) * 270 * r * (a > 3.14 ? 1 : 1.05)]); }
  g.globalAlpha = o.alpha ?? 1;
  inkShape(g, pts, '#2a1f45', 8, seed);
  drawFace(g, 200, 300, 120, { eyes: o.eyes || 'open', mouth: o.mouth || 'grin', brow: -0.6, look: o.look || [0, 0] }, o.blink || 0, seed);
  g.globalAlpha = 1;
};
export const drawTrash = (g, o = {}) => { // 300x300 crumpled paper ball, optional face
  const seed = o.seed || 4, pts = [];
  for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283; const r = 1 + (nz(seed, i) - 0.5) * 0.35; pts.push([150 + Math.cos(a) * 115 * r, 160 + Math.sin(a) * 105 * r]); }
  inkShape(g, pts, '#f4efe2', 10, seed);
  for (let i = 0; i < 6; i++) stroke(g, [[150 + (nz(seed, i + 30) - .5) * 160, 160 + (nz(seed, i + 40) - .5) * 140], [150 + (nz(seed, i + 50) - .5) * 160, 160 + (nz(seed, i + 60) - .5) * 140]], 4, 'rgba(26,26,46,.6)');
  if (o.face) drawFace(g, 150, 150, 80, { eyes: o.eyes || 'open', mouth: o.mouth || 'o', brow: o.brow ?? -0.5, look: o.look || [0, 0] }, o.blink || 0, seed);
};
