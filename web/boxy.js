// "Boxy" cast: big rounded-rectangle head, big nose, small dot eyes, ears, small body on thin legs.
// Design space 400 x 700, soles at y = 680 (same as toon2.js so scenes can swap styles).
// o.style: 'skin' (skin tones, thin clean line), 'white' (white head, engine default), 'marker' (thick wobbly ink, flat pastels)
import { blob, inkShape } from './stick.js';
const D = Math.PI / 180;
const P = (g, pts, c = true) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (c) g.closePath(); };
const arc = (cx, cy, rx, ry, a0, a1, n = 16) => { const o = []; for (let i = 0; i <= n; i++) { const a = (a0 + (a1 - a0) * i / n) * D; o.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return o; };
// rounded rectangle as points (so it can go through inkShape)
const rrect = (x, y, w, h, r, n = 6) => [...arc(x + w - r, y + r, r, r, -90, 0, n), ...arc(x + w - r, y + h - r, r, r, 0, 90, n), ...arc(x + r, y + h - r, r, r, 90, 180, n), ...arc(x + r, y + r, r, r, 180, 270, n)];
export const SKIN = ['#f6c9a8', '#e8b48f', '#c98d63', '#9a6646', '#6e4630'];

export function drawBoxy(g, o = {}) {
  const S = o.style || 'skin', seed = o.seed || 1;
  const ink = S === 'marker' ? '#16161e' : '#1b1b1b', lw = S === 'marker' ? 1.6 : 1;
  const skin = S === 'white' ? '#ffffff' : (o.skin || SKIN[0]);
  const hand = S === 'white' ? '#16161e' : skin;
  // shape helper: marker style = wobbly double stroke (inkShape), others = clean single line
  const sh = (pts, fill, w = 5) => {
    if (S === 'marker') { inkShape(g, pts.map(([x, y], i) => [x + Math.sin(i * 2.3 + seed) * 1.2, y + Math.cos(i * 1.7 + seed) * 1.2]), fill, w * lw * 1.25, seed); return; }
    P(g, pts); if (fill) { g.fillStyle = fill; g.fill(); } if (w) { g.lineJoin = 'round'; g.strokeStyle = ink; g.lineWidth = w; g.stroke(); }
  };
  const ln = (pts, w = 5, c = ink) => { g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = c; g.lineWidth = w * lw; P(g, pts, false); g.stroke(); };
  const dot = (x, y, r, c = ink) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill(); };

  const bob = o.bob || 0, step = o.step || 0, wa = o.walkAmt || 0;
  const H = o.head || 'box';                                     // head shape: box | tall | wide | bean
  const hw = { box: 215, tall: 190, wide: 250, bean: 220 }[H], hh = { box: 285, tall: 320, wide: 255, bean: 290 }[H];
  const hx = 200 - hw / 2 + (o.headX || 0), hy = 40 + (320 - hh) + bob, neckY = hy + hh;
  const bodyTop = neckY - 8, bodyBot = 540 + bob, bw = o.build === 'big' ? 160 : 132;

  // legs + shoes
  for (const s of [-1, 1]) {
    const sw = Math.sin(step) * 20 * wa * s, lx = 200 + s * 24, fx = lx + Math.sin(sw * D) * 132, fy = bodyBot + Math.cos(sw * D) * 132;
    ln([[lx, bodyBot - 4], [fx, fy]], 6);
    sh(blob(fx + 12 * (o.face || 0.6), fy + 4, 26, 10, seed + s, 0.03, 16), ink, 2);
  }
  // arms
  const arm = (s, a) => { const sx = 200 + s * (bw / 2 - 6), sy = bodyTop + 26; const [a1, a2] = a || [s * 14, s * 6];
    const ex = sx + Math.sin(a1 * D) * 70, ey = sy + Math.cos(a1 * D) * 70, x2 = ex + Math.sin(a2 * D) * 64, y2 = ey + Math.cos(a2 * D) * 64;
    ln([[sx, sy], [ex, ey], [x2, y2]], 5); sh(blob(x2, y2 + 4, 13, 14, seed + s * 3, 0.05, 14), hand, 3);
    if (s === 1) o._hand = [x2, y2]; else o._handL = [x2, y2];
    if (s === 1 && o.prop === 'pointer') ln([[x2, y2], [x2 + 70, y2 - 110]], 3);
    if (s === 1 && o.prop === 'radio') sh(rrect(x2 - 8, y2 - 34, 16, 30, 3), '#2a2a2a', 3); };
  arm(-1, o.armL);
  // body (outfit): tee | collar | suit | sweater | dress
  const top = o.top || 'tee', shirt = o.shirt || '#3b78c2';
  const body = [[200 - bw / 2 + 6, bodyTop], [200 + bw / 2 - 6, bodyTop], [200 + bw / 2 + 4, bodyBot], [200 - bw / 2 - 4, bodyBot]];
  if (top === 'dress') sh([[200 - bw / 2 + 8, bodyTop], [200 + bw / 2 - 8, bodyTop], [200 + bw / 2 + 26, bodyBot + 6], [200 - bw / 2 - 26, bodyBot + 6]], shirt, 5);
  else sh(body, top === 'suit' ? (o.jacket || '#24262e') : shirt, 5);
  if (o.pants) sh([[200 - bw / 2 - 4, bodyBot - 34], [200 + bw / 2 + 4, bodyBot - 34], [200 + bw / 2 + 4, bodyBot], [200 - bw / 2 - 4, bodyBot]], o.pants, 4);
  if (top === 'suit') { sh([[184, bodyTop], [216, bodyTop], [210, bodyTop + 70], [190, bodyTop + 70]], '#ffffff', 3); sh([[195, bodyTop + 6], [205, bodyTop + 6], [208, bodyTop + 58], [200, bodyTop + 68], [192, bodyTop + 58]], o.tie || '#b3242c', 2); }
  if (top === 'collar') { sh([[178, bodyTop - 2], [200, bodyTop + 24], [186, bodyTop + 30]], '#ffffff', 3); sh([[222, bodyTop - 2], [200, bodyTop + 24], [214, bodyTop + 30]], '#ffffff', 3); ln([[200, bodyTop + 26], [200, bodyBot - 40]], 2.5); }
  if (top === 'sweater') { ln(arc(200, bodyTop - 2, 26, 14, 10, 170), 4); for (let y = bodyBot - 22; y < bodyBot; y += 8) ln([[200 - bw / 2 - 2, y], [200 + bw / 2 + 2, y]], 1.5, 'rgba(0,0,0,.35)'); }
  if (top === 'tee') ln(arc(200, bodyTop - 2, 24, 14, 10, 170), 4);
  if (o.badge) sh(rrect(212, bodyTop + 40, 26, 26, 5), o.badge, 3);
  if (o.backpack) { sh(rrect(200 + bw / 2 - 2, bodyTop + 20, 26, 110, 8), o.backpack, 4); }
  arm(1, o.armR);

  // hair behind head (long hair, pigtails)
  const hc = o.hairCol || '#3a2418';
  if (o.hair === 'long') sh([[hx - 14, hy + 40], [hx + hw + 14, hy + 40], [hx + hw + 18, neckY + 30], [hx - 18, neckY + 30]], hc, 5);
  if (o.hair === 'pigtails') for (const s of [-1, 1]) sh(blob(200 + s * (hw / 2 + 50), hy + 120, 48, 22, seed + s, 0.08, 18).map(([x, y]) => [x, y + (x - 200) * 0.15 * -s * 0]), hc, 5);
  // ears
  for (const s of [-1, 1]) sh(blob(200 + s * (hw / 2 + 4), hy + hh * 0.55, 15, 20, seed + s * 5, 0.04, 14), skin, 5);
  // head
  const headPts = H === 'bean' ? [...arc(200, hy + 80, hw / 2, 80, 180, 360, 14), ...arc(200, neckY - 60, hw / 2 + 6, 60, 0, 180, 14)] : rrect(hx, hy, hw, hh, H === 'wide' ? 40 : 26);
  sh(headPts, skin, 6);
  o._head = [200, hy + hh / 2];
  const look = o.look || [0, 0], f = (o.face || 0) * 16, ey = hy + hh * 0.4;
  // beard / stubble
  if (o.beard) sh([[hx + 10, hy + hh * 0.62], [hx + hw - 10, hy + hh * 0.62], [hx + hw - 6, neckY - 10], [200, neckY + 18], [hx + 6, neckY - 10]], o.beardCol || hc, 4);
  if (o.beard) sh(rrect(200 - 26 + f, hy + hh * 0.74, 52, 22, 10), skin, 3);
  // eyes: small white ovals + dot pupils (sleepy = lid line)
  for (const s of [-1, 1]) {
    const x = 200 + s * 27 + f;
    if (o.eyes === 'closed' || (o.blink || 0) > 0.5) { ln(arc(x, ey + 2, 15, 7, 20, 160), 4); continue; }
    sh(blob(x, ey, 18, 21, seed + s * 7, 0.02, 18), '#ffffff', 3.5);
    dot(x + look[0] * 8, ey + look[1] * 8 + 1, o.eyes === 'wide' ? 3.5 : 5.5);
    if (o.eyes === 'half') { g.fillStyle = skin; g.fillRect(x - 19, ey - 23, 38, 21); ln([[x - 18, ey - 2], [x + 18, ey - 2]], 3.5); }
    const by = ey - 32 - (o.brow || 0) * 8;
    if (o.brows !== false) ln([[x - 15, by + (o.angry ? (s < 0 ? -4 : 6) : 0) * s * s], [x + 15, by + (o.angry ? (s < 0 ? 6 : -4) : 0)]], o.thickBrows ? 7 : 4);
  }
  // glasses: 'round' | 'rect' | 'shades' (one-eye patch with 'patch')
  if (o.glasses) for (const s of [-1, 1]) {
    const x = 200 + s * 27 + f;
    if (o.glasses === 'shades') sh(rrect(x - 25, ey - 16, 50, 30, 9), '#151515', 3.5);
    else if (o.glasses === 'round') { g.strokeStyle = ink; g.lineWidth = 3.5 * lw; g.beginPath(); g.arc(x, ey, 23, 0, 6.3); g.stroke(); }
    else { g.strokeStyle = ink; g.lineWidth = 3.5 * lw; g.strokeRect(x - 25, ey - 17, 50, 34); }
  }
  if (o.glasses) ln([[200 - 3 + f, ey - 4], [200 + 3 + f, ey - 4]], 3);
  // nose: bulb | long | hook | button  (drawn over the eyes' bottom edge, like the genre)
  const nx = 200 + f + (o.face || 0) * 10, ny = ey + 20;
  const N = o.nose || 'bulb';
  if (N === 'bulb') sh(blob(nx, ny + 26, 30, 30, seed + 9, 0.04, 22), skin, 5);
  if (N === 'long') sh([[nx - 14, ny], [nx + 14, ny], [nx + 22, ny + 62], ...arc(nx, ny + 62, 22, 14, 0, 180, 8), [nx - 22, ny + 62]], skin, 5);
  if (N === 'hook') sh([[nx - 8, ny - 4], [nx + 10, ny - 4], [nx + 40, ny + 44], [nx + 18, ny + 56], [nx - 6, ny + 48]], skin, 5);
  if (N === 'button') sh(blob(nx, ny + 14, 13, 11, seed + 9, 0.04, 14), S === 'white' ? '#ffd6d6' : skin, 4);
  if (o.freckles) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) dot(nx + s * (36 + i * 7), ny + 14 + (i % 2) * 6, 1.8, '#b06a48');
  // mouth: flat | smile | frown | o | grin
  const mx = 200 + f, my = Math.min(neckY - 26, ny + (N === 'button' ? 52 : 78));
  switch (o.mouth) {
    case 'smile': ln(arc(mx, my - 10, 22, 12, 25, 155), 4); break;
    case 'grin': sh([...arc(mx, my - 6, 26, 16, 0, 180, 12)], '#ffffff', 4); break;
    case 'frown': ln(arc(mx, my + 10, 18, 9, 205, 335), 4); break;
    case 'o': sh(blob(mx, my, 8, 10, seed, 0.05, 12), '#5a1e28', 3.5); break;
    default: ln([[mx - 14, my], [mx + 14, my - 1]], 4);
  }
  // hair / hats on top
  const top_ = hy, L = hx, R = hx + hw;
  switch (o.hair) {
    case 'beanie': sh([[L - 6, top_ + 58], ...arc(200, top_ + 58, hw / 2 + 6, 80, 180, 360, 16), [R + 6, top_ + 58], [R + 6, top_ + 82], [L - 6, top_ + 82]], o.hatCol || '#7a1838', 5); break;
    case 'cap': sh([[L - 4, top_ + 60], ...arc(200, top_ + 60, hw / 2 + 4, 66, 180, 360, 16), [R + 4, top_ + 60]], o.hatCol || '#c2303a', 5); sh([[L + 10, top_ + 52], [L - 70, top_ + 44], [L - 66, top_ + 64], [L + 10, top_ + 70]], o.hatCol || '#c2303a', 5); sh([[R - 30, top_ + 64], [R + 4, top_ + 64], [R + 4, top_ + 140], [R - 12, top_ + 140]], hc, 3); break;
    case 'quiff': sh([[L - 4, top_ + 70], ...arc(200, top_ + 50, hw / 2 + 10, 70, 190, 350, 16), [R + 4, top_ + 70], [R - 10, top_ + 42], [L + 20, top_ + 46]], hc, 5); sh(blob(R - 30, top_ - 22, 40, 28, seed + 2, 0.1, 16), hc, 5); break;
    case 'side': sh([[L - 6, top_ + 90], ...arc(200, top_ + 40, hw / 2 + 6, 56, 180, 360, 16), [R + 6, top_ + 70], [R - 40, top_ + 52], [L + 60, top_ + 58], [L + 6, top_ + 96]], hc, 5); break;
    case 'swoop': sh([[L - 20, top_ + 120], ...arc(200, top_ + 60, hw / 2 + 24, 90, 180, 360, 18), [R + 40, top_ + 150], [R - 20, top_ + 78], [L + 40, top_ + 70], [L + 10, top_ + 130]], hc, 5); break;
    case 'long': case 'pigtails': sh([[L - 8, top_ + 90], ...arc(200, top_ + 60, hw / 2 + 8, 70, 180, 360, 16), [R + 8, top_ + 90], [R - 20, top_ + 50], [L + 20, top_ + 56]], hc, 5); break;
    case 'fringe': sh([[L - 6, top_ + 50], ...arc(200, top_ + 50, hw / 2 + 6, 50, 180, 360, 16), [R + 6, top_ + 50], [R + 6, top_ + 100], [R - 14, top_ + 64], [L + 14, top_ + 64], [L - 6, top_ + 100]], hc, 5); break;
    case 'afro': sh(blob(200, top_ + 30, hw / 2 + 34, 70, seed + 4, 0.12, 30), hc, 5); break;
    case 'tuft': for (const s of [-1, 1]) for (let i = 0; i < 3; i++) ln([[200 + s * (hw / 2 - 4), top_ + 40 + i * 10], [200 + s * (hw / 2 + 22), top_ + 26 + i * 14]], 3.5); ln(arc(200, top_ + 4, 40, 22, 200, 340), 3.5); break;
  }
  if (o.pencil) sh([[L - 20, top_ + 104], [L + 30, top_ + 88], [L + 34, top_ + 98], [L - 16, top_ + 114]], '#f0c03a', 3);
  return o;
}
