// Shared helpers for 2D scenes: math, seeded RNG, hand-drawn shapes, camera, lighting, post, shot sequencing, layer cache.
// Every scene should be a PURE function of the frame number: no state carried from one frame to the next
// (render.mjs renders frames out of order across several workers).

// ---------- config ----------
export const LW = 1400, LH = 2490;             // default layer canvas size (bigger than the frame, room for push-ins)
export const style = { ink: '#16161e' };       // default outline colour; a scene may set style.ink = '#0d0d14'
export const setInk = (c) => { style.ink = c; };

// ---------- math ----------
export const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const sm = (x) => { x = cl(x); return x * x * x * (x * (x * 6 - 15) + 10); };   // smootherstep 0..1
export const hash = (i) => { let x = (i | 0) ^ 0x9e3779b9; x = Math.imul(x ^ (x >>> 16), 0x85ebca6b); x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35); return (x ^ (x >>> 16)) >>> 0; };
export const rng = (s) => { s = s >>> 0; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); };
export const strId = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };

// ---------- frame state + line boil ----------
// Lines "boil" (redraw with fresh jitter) at ~7.5 fps: seed = shape id + floor(f / BOIL).
export const BOIL = 4;
const FS = { f: 0, k: 0 };
export const beginFrame = (f) => { FS.f = f; FS.k = 0; };
export const frame = () => FS.f;
/** Seeded RNG for a shape: id may be a number or string; omitted = auto id (call order within the frame). */
export const boil = (id) => {
  const k = id === undefined ? 1000 + FS.k++ : typeof id === 'string' ? strId(id) : id;
  return rng(hash(k * 7919 + Math.floor(FS.f / BOIL) * 104729 + 17));
};

// ---------- hand-drawn shapes ----------
// r: RNG (pass a seeded rng when building static layers; omitted = boil RNG, deterministic per frame)
// o: { ink, j (jitter px, default 2), id (boil id), lw }
export function poly(g, pts, fill, w = 7, r, o = {}) {
  r = r || boil(o.id); const j = o.j ?? 2;
  g.beginPath();
  pts.forEach(([x, y], i) => { x += (r() - 0.5) * j; y += (r() - 0.5) * j; i ? g.lineTo(x, y) : g.moveTo(x, y); });
  if (o.open !== true) g.closePath();
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (w) { g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = o.ink || style.ink; g.lineWidth = w; g.stroke(); }
}
export const rect = (g, x, y, w, h, fill, lw = 7, r, o) => poly(g, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], fill, lw, r, o);
export function circ(g, x, y, rad, fill, lw = 6, o = {}) {
  g.beginPath(); g.ellipse(x, y, rad, o.ry ?? rad, o.rot || 0, 0, 6.2832);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (lw) { g.strokeStyle = o.ink || style.ink; g.lineWidth = lw; g.stroke(); }
}
export const line = (g, pts, lw = 6, col, r, o = {}) => poly(g, pts, null, lw, r, { ...o, open: true, ink: col || o.ink });
/** Paint texture: n soft blobs; col contains 'A' that is replaced by alpha, e.g. 'rgba(20,20,45,A)'. */
export function noise(g, x, y, w, h, col, n, r, a = 0.08) {
  r = r || boil(); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  for (let i = 0; i < n; i++) { g.fillStyle = col.replace('A', (a * (0.5 + r())).toFixed(3)); g.beginPath(); g.ellipse(x + r() * w, y + r() * h, 20 + r() * 60, 8 + r() * 20, r() * 3, 0, 6.3); g.fill(); }
  g.restore();
}
/** Soft vertical shade (under a shelf/counter); rgb like '40,20,60'. */
export function shadeBand(g, x, y, w, h, a = 0.18, rgb = '40,20,60') {
  const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr; g.fillRect(x, y, w, h);
}
/** Additive radial glow (lamps, eyes, screens). */
export function glow(g, x, y, rad, rgb = '255,220,150', a = 0.35) {
  g.save(); g.globalCompositeOperation = 'lighter';
  const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); g.restore();
}
/** Leaf with midrib, base at (x,y), pointing angle a (rad), length len. */
export function leaf(g, x, y, a, len, fill = '#4f9a58', lw = 4, o = {}) {
  const wd = len * (o.width ?? 0.32);
  g.save(); g.translate(x, y); g.rotate(a);
  g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(len * 0.5, -wd, len, 0); g.quadraticCurveTo(len * 0.5, wd, 0, 0); g.closePath();
  g.fillStyle = fill; g.fill();
  if (lw) { g.strokeStyle = o.ink || style.ink; g.lineWidth = lw; g.lineJoin = 'round'; g.stroke(); g.lineWidth = lw * 0.5; g.beginPath(); g.moveTo(len * 0.08, 0); g.lineTo(len * 0.85, 0); g.stroke(); }
  g.restore();
}

// ---------- camera ----------
// cam = { x, y (layer px at frame centre), zoom, roll (rad), lw?, zpar? }
// par: parallax factor (1 = actors' plane, <1 = farther, >1 = foreground). st.shake = px or [dx, dy].
// zpar > 0 makes zoom affect layers by depth (kedai uses 2.4). Caller must g.restore() afterwards.
export function view(g, cam, par = 1, st = {}) {
  const W = g.canvas.width, H = g.canvas.height, lw = cam.lw || LW;
  const sh = Array.isArray(st.shake) ? st.shake : [st.shake || 0, 0];
  const z = cam.zoom * (1 + (par - 1) * (cam.zpar || 0) * (cam.zoom - 1));
  g.save(); g.translate(W / 2 + sh[0], H / 2 + sh[1]); g.rotate(cam.roll || 0); g.scale(z, z);
  g.translate(-(cam.x - (cam.x - lw / 2) * (1 - par)), -cam.y);
  return g;
}
/** Layer-space point -> screen pixel for the actors' plane (par = 1). Useful for subtitles / UI placement. */
export function toScreen(g, cam, [x, y], st = {}) {
  const W = g.canvas.width, H = g.canvas.height, sh = Array.isArray(st.shake) ? st.shake : [st.shake || 0, 0];
  const dx = (x - cam.x) * cam.zoom, dy = (y - cam.y) * cam.zoom, c = Math.cos(cam.roll || 0), s = Math.sin(cam.roll || 0);
  return [W / 2 + sh[0] + dx * c - dy * s, H / 2 + sh[1] + dx * s + dy * c];
}

// ---------- lighting ----------
// Darkness overlay in layer space with soft "holes": lights = [{x, y, r, a, cone?: {dir, spread, len}, glow?: 'r,g,b'}]
// Rendered at half resolution (darkness is smooth) and scaled up: 4x fewer pixels per frame.
const DS = 0.5; let dk = null;
export function darkness(g, cam, level, lights = [], st = {}, tint = '4,4,14') {
  const lw = cam.lw || LW, lh = cam.lh || LH, w = Math.ceil(lw * DS), h = Math.ceil(lh * DS);
  if (!dk || dk.width !== w || dk.height !== h) dk = mkCanvas(w, h);
  const d = dk.getContext('2d');
  d.setTransform(1, 0, 0, 1, 0, 0); d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, w, h);
  d.fillStyle = `rgba(${tint},${level})`; d.fillRect(0, 0, w, h);
  d.setTransform(DS, 0, 0, DS, 0, 0); d.globalCompositeOperation = 'destination-out';
  for (const L of lights) {
    if (L.cone) {
      const { dir, spread, len } = L.cone, gr = d.createRadialGradient(L.x, L.y, 20, L.x, L.y, len);
      gr.addColorStop(0, `rgba(0,0,0,${L.a})`); gr.addColorStop(0.75, `rgba(0,0,0,${L.a * 0.7})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
      d.fillStyle = gr; d.beginPath(); d.moveTo(L.x, L.y); d.arc(L.x, L.y, len, dir - spread, dir + spread); d.closePath(); d.fill();
    }
    const gr = d.createRadialGradient(L.x, L.y, 0, L.x, L.y, L.r); gr.addColorStop(0, `rgba(0,0,0,${L.a})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
    d.fillStyle = gr; d.fillRect(L.x - L.r, L.y - L.r, 2 * L.r, 2 * L.r);
  }
  view(g, cam, 1, st); g.imageSmoothingQuality = 'high'; g.drawImage(dk, 0, 0, lw, lh);
  for (const L of lights) if (L.cone && L.glow !== false) {           // warm additive beam
    const rgb = L.glow || '255,220,150', gr = g.createRadialGradient(L.x, L.y, 0, L.x, L.y, L.cone.len);
    gr.addColorStop(0, `rgba(${rgb},${L.glowA ?? 0.22})`); gr.addColorStop(1, `rgba(${rgb},0)`);
    g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = gr; g.beginPath(); g.moveTo(L.x, L.y);
    g.arc(L.x, L.y, L.cone.len, L.cone.dir - L.cone.spread, L.cone.dir + L.cone.spread); g.fill(); g.restore();
  }
  g.restore();
}

// ---------- post ----------
// o = { vig: 0..1, vigCol: 'r,g,b', vigIn: 0.3 (inner radius / H), grain: 0..1, flash: 0..1, sepia: 0..1 }
let grainTiles = null;
export function post(g, f, o = {}) {
  const W = g.canvas.width, H = g.canvas.height;
  if (o.sepia) { g.save(); g.globalCompositeOperation = 'color'; g.globalAlpha = o.sepia; g.fillStyle = '#704214'; g.fillRect(0, 0, W, H); g.restore(); }
  if (o.vig) {
    const vg = g.createRadialGradient(W / 2, H / 2, H * (o.vigIn ?? 0.3), W / 2, H / 2, H * (o.vigOut ?? 0.75));
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(${o.vigCol || '30,10,30'},${o.vig})`); g.fillStyle = vg; g.fillRect(0, 0, W, H);
  }
  if (o.grain) {
    if (!grainTiles) grainTiles = [0, 1, 2, 3].map((s) => { const c = mkCanvas(256, 256), x = c.getContext('2d'), im = x.createImageData(256, 256), r = rng(hash(s + 99));
      for (let i = 0; i < im.data.length; i += 4) { const v = r() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; } x.putImageData(im, 0, 0); return c; });
    const t = grainTiles[hash(f) % 4], p = g.createPattern(t, 'repeat'), r = rng(hash(f + 7));
    g.save(); g.globalCompositeOperation = 'overlay'; g.globalAlpha = o.grain * 0.35; g.translate(-r() * 256, -r() * 256); g.fillStyle = p; g.fillRect(0, 0, W + 256, H + 256); g.restore();
  }
  if (o.flash) { g.fillStyle = `rgba(255,255,255,${o.flash})`; g.fillRect(0, 0, W, H); }
}

// ---------- shot sequencing ----------
/** shots([[f0, f1, (f, u, i) => ...], ...]) -> renderFrame(f). u = 0..1 progress inside the shot (f1 inclusive). */
export function shots(list, fallback) {
  return (f) => {
    beginFrame(f);
    for (let i = 0; i < list.length; i++) { const [a, b, fn] = list[i]; if (f >= a && f <= b) return fn(f, b > a ? (f - a) / (b - a) : 0, i); }
    if (fallback) return fallback(f);
    const last = list[list.length - 1]; return last[2](f, 1, list.length - 1);
  };
}
/** White flash: 1 at f0, fading to 0 over n frames. */
export const flashIn = (f, f0, n = 6) => (f >= f0 && f < f0 + n ? 1 - (f - f0) / n : 0);
/** Impact shake [dx, dy], decaying over n frames (default 7). */
export const shake = (f, f0, amp = 24, n = 7) => { if (f < f0 || f >= f0 + n) return [0, 0]; const k = 1 - (f - f0) / n, r = rng(hash(f0 * 31 + f)); return [(r() - 0.5) * 2 * amp * k, (r() - 0.5) * 2 * amp * k]; };
/** Natural blink: closed for 4 frames roughly every 2 s, offset by seed. */
export const blinkAt = (f, seed = 1) => ((f + seed * 17) % (55 + (seed % 5) * 7)) < 4;
/** Breathing bob in design units. */
export const breathe = (f, seed = 0, amp = 3) => Math.sin(f * 0.14 + seed) * amp;

// ---------- canvases + cache ----------
export function mkCanvas(w, h) {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  const c = document.createElement('canvas'); c.width = w; c.height = h; return c;
}
/** Layer canvas [canvas, ctx] of the default layer size. */
export const mkLayer = (w = LW, h = LH) => { const c = mkCanvas(w, h); return [c, c.getContext('2d')]; };
const cache = new Map();
/** Draw static content once (backgrounds, a bush of 300 leaves, pre-blurred foreground) and reuse it.
 *  drawFn(ctx, canvas). Key should include anything that changes the drawing. */
export function cacheLayer(key, w, h, drawFn) {
  let c = cache.get(key);
  if (!c) { c = mkCanvas(w, h); drawFn(c.getContext('2d'), c); cache.set(key, c); }
  return c;
}
export const clearCache = () => cache.clear();
