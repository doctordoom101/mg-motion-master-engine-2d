// Render frames of a 2D scene page with headless Chromium.
// usage: node render.mjs <page.html (relative to web/)> <outdir> "<frames: 0-149,200,...>"
// The page must set window.ready = true and expose window.renderFrame(f) drawing onto <canvas id="c">.
// RESUME=1 skips frames that already exist.
import { createRequire } from 'node:module'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const req = createRequire(import.meta.url); let pw;
try { pw = req('playwright'); } catch { pw = createRequire(process.execPath)('playwright'); }
const [, , page0, outDir, spec] = process.argv;
if (!spec) { console.log('usage: node render.mjs <page.html> <outdir> "<frames>"'); process.exit(1); }
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), 'web');
const frames = []; for (const part of spec.split(',')) { const [a, b] = part.split('-').map(Number); if (b === undefined) frames.push(a); else for (let i = a; i <= b; i++) frames.push(i); }
fs.mkdirSync(outDir, { recursive: true });
const mime = { '.js': 'text/javascript', '.html': 'text/html', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp' };
const srv = http.createServer((q, s) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(root)) { s.writeHead(403); s.end(); return; }
  fs.readFile(f, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'Content-Type': mime[path.extname(f)] || 'application/octet-stream' }); s.end(d); }); }).listen(0);
const b = await pw.chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
p.on('pageerror', (e) => console.log('[err]', e.message));
await p.goto(`http://localhost:${srv.address().port}/${page0}`); await p.waitForFunction(() => window.ready === true);
const t0 = Date.now(); let n = 0;
for (const f of frames) {
  const file = path.join(outDir, `f_${String(f).padStart(5, '0')}.jpg`);
  if (process.env.RESUME && fs.existsSync(file)) continue;
  const url = await p.evaluate((f) => { window.renderFrame(f); return document.getElementById('c').toDataURL('image/jpeg', 0.93); }, f);
  fs.writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'));
  if (++n % 50 === 0) console.log(`frame ${f}  ${((Date.now() - t0) / n / 1000).toFixed(2)} s/frame`);
}
console.log(`done ${n} frames in ${((Date.now() - t0) / 1000).toFixed(1)} s`); await b.close(); srv.close();
