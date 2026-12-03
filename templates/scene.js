// Scene template (general purpose). Layers are drawn ONCE (cacheLayer); renderFrame only moves camera + actors.
// Replace the layers with your location; keep renderFrame a pure function of the frame number.
import { drawToon } from '/web/toon2.js';
import { rng, poly, rect, circ, noise, shadeBand, leaf, cacheLayer, view, darkness, post, LW, LH } from '/web/lib.js';

export const DARK = __DARK__;   // true = night/dim lighting via darkness() light holes

export function buildLayers() {
  const far = cacheLayer('far', LW, LH, (g) => {          // sky + distant hills (parallax < 1)
    const r = rng(1), sky = g.createLinearGradient(0, 0, 0, 1500);
    sky.addColorStop(0, DARK ? '#1c2350' : '#8fd0f0'); sky.addColorStop(1, DARK ? '#3a3f70' : '#e8f6ff'); g.fillStyle = sky; g.fillRect(0, 0, LW, LH);
    circ(g, 1050, 420, 90, DARK ? '#fff6d0' : '#ffe08a', 6);                                  // moon / sun
    for (const [x, y, w, c] of [[-200, 1350, 900, '#7fb57a'], [500, 1400, 1100, '#6aa56a']]) { g.fillStyle = c; g.beginPath(); g.ellipse(x + w / 2, y + 200, w / 2, 260, 0, Math.PI, 0); g.fill(); }
    g.fillStyle = '#6aa56a'; g.fillRect(0, 1540, LW, LH - 1540);                                // fill below the hills
    noise(g, 0, 0, LW, 1500, 'rgba(255,255,255,A)', 120, r, 0.06);
  });
  const mid = cacheLayer('mid', LW, LH, (g) => {          // ground + props on the actors' plane
    const r = rng(2);
    rect(g, -20, 1700, LW + 40, LH - 1680, '#9ccf6e', 8, r); noise(g, 0, 1700, LW, LH - 1700, 'rgba(60,110,40,A)', 160, r, 0.12); shadeBand(g, 0, 1700, LW, 90, 0.25);
    rect(g, 1080, 1100, 60, 640, '#8a5a2b', 8, r);                                             // tree
    for (let i = 0; i < 40; i++) leaf(g, 1110 + (r() - 0.5) * 300, 1100 + (r() - 0.5) * 260, r() * 6.28, 90 + r() * 50, i % 2 ? '#4f9a58' : '#6ab36a', 4);
  });
  return { far, mid };
}

// cam = {x, y, zoom, roll}; st = {f, shake, flash, lights}
export function render(ctx, L, cam, actors, st) {
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  view(ctx, cam, 0.85, st).drawImage(L.far, 0, 0); ctx.restore();
  view(ctx, cam, 1.0, st).drawImage(L.mid, 0, 0); ctx.restore();
  for (const a of actors) {
    view(ctx, cam, 1.0, st);
    ctx.save(); ctx.translate(a.x, a.y + 4); ctx.scale(1, 0.25); ctx.fillStyle = 'rgba(30,40,20,.25)'; ctx.beginPath(); ctx.arc(0, 0, 110 * a.s, 0, 6.3); ctx.fill(); ctx.restore();
    ctx.translate(a.x, a.y); ctx.scale(a.s * (a.facing || 1), a.s); ctx.translate(-200, -680); drawToon(ctx, a.o); ctx.restore();
    a.head = [a.x + (a.o._head[0] - 200) * a.s * (a.facing || 1), a.y + (a.o._head[1] - 680) * a.s];
  }
  if (DARK) darkness(ctx, cam, 0.75, [{ x: 1050, y: 420, r: 700, a: 0.6 }, ...actors.map((a) => ({ x: a.head[0], y: a.head[1], r: 380, a: 0.5 })), ...(st.lights || [])], st);
  post(ctx, st.f, { vig: DARK ? 0.7 : 0.3, vigCol: DARK ? '0,0,10' : '30,10,30', flash: st.flash, grain: 0.3 });
}
