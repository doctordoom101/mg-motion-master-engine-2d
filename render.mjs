// Render frames of a 2D scene page with headless Chromium (Playwright), optionally in parallel and/or piped to ffmpeg.
//
// usage: node render.mjs <page.html> <outdir> "<frames: 0-149,200,...>" [options]
//        node render.mjs <page.html> --pipe out.mp4 "<frames>" [options]
//   <page.html>     relative to web/ (e.g. scenes/horor.html), to the repo root (projects/<slug>/scene/x.html)
//                   or, with --project, to projects/<slug>/scene/ first
// options:
//   --workers N     parallel pages (default: CPU cores / 2, min 1)
//   --pipe out.mp4  send frames straight to ffmpeg (no JPEG folder); frames must be one contiguous range
//   --fps 30        frame rate for --pipe        --crf 12 --preset veryfast  (intermediate: finish.sh re-encodes)
//   --format jpg|png  transfer format (default jpg; png = lossless but ~2.5x slower to encode in the browser)
//   --quality 0.93  JPEG quality              --project projects/<slug>  base dir for page lookup + outputs
// env: RESUME=1 skips frames that already exist (folder mode) · CHROME=/path/to/chrome uses that browser
//
// The page must set window.ready = true and expose window.renderFrame(f) drawing onto <canvas id="c">.
// renderFrame must be a pure function of f (frames are rendered out of order by several workers).
// Any page error or exception in renderFrame stops the render with exit code 1 and prints the frame number.
import { createRequire } from 'node:module'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import os from 'node:os'; import { spawn } from 'node:child_process';

// ---------- args ----------
const argv = process.argv.slice(2), opt = {}, pos = [];
for (let i = 0; i < argv.length; i++) { const a = argv[i]; if (a.startsWith('--')) opt[a.slice(2)] = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true; else pos.push(a); }
const die = (msg) => { console.error(msg); process.exit(1); };
let [page0, outDir, spec] = pos;
if (opt.pipe && spec === undefined) { spec = outDir; outDir = null; }
if (!page0 || !spec || (!outDir && !opt.pipe)) die('usage: node render.mjs <page.html> <outdir> "<frames>" [--workers N] [--pipe out.mp4] [--project projects/<slug>]');
const REPO = path.dirname(new URL(import.meta.url).pathname);
const PROJ = opt.project ? path.resolve(opt.project) : null;
const workers = Math.max(1, Number(opt.workers) || Math.max(1, Math.floor(os.cpus().length / 2)));
const fmt = opt.format || 'jpg', quality = Number(opt.quality || (opt.pipe ? 0.95 : 0.93)), fps = Number(opt.fps || 30);
if (!['jpg', 'png'].includes(fmt)) die(`--format must be jpg or png, got ${fmt}`);

const frames = [];
for (const part of String(spec).split(',')) { const [a, b] = part.split('-').map(Number); if (Number.isNaN(a) || (b !== undefined && Number.isNaN(b))) die(`bad frame spec: ${part}`); if (b === undefined) frames.push(a); else for (let i = a; i <= b; i++) frames.push(i); }
if (opt.pipe && frames.some((f, i) => i && f !== frames[i - 1] + 1)) die('--pipe needs one contiguous frame range, e.g. 0-1443');

// page lookup: --project scene dir, web/, repo root
const candidates = [...(PROJ ? [path.join(PROJ, 'scene', page0), path.join(PROJ, page0)] : []), path.join(REPO, 'web', page0), path.join(REPO, page0)];
const pageFile = candidates.find((f) => fs.existsSync(f));
if (!pageFile) die(`page not found: ${page0}\n  looked in:\n  ${candidates.join('\n  ')}`);
const base = (p) => (PROJ && !path.isAbsolute(p) ? path.join(PROJ, p) : p);
if (outDir) { outDir = base(outDir); fs.mkdirSync(outDir, { recursive: true }); }
const pipeOut = opt.pipe ? base(opt.pipe) : null;

// ---------- static server over the repo root (scenes import /web/lib.js, ../toon2.js, ...) ----------
const mime = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.css': 'text/css' };
const ROOTS = [REPO, ...(PROJ && !PROJ.startsWith(REPO) ? [PROJ] : [])];
const srv = http.createServer((q, s) => {
  let u = decodeURIComponent(q.url.split('?')[0]); let f;
  if (u === '/favicon.ico') { s.writeHead(204); s.end(); return; }
  if (u.startsWith('/__proj/') && PROJ) f = path.join(PROJ, u.slice(8)); else f = path.join(REPO, u);
  if (!ROOTS.some((r) => f.startsWith(r))) { s.writeHead(403); s.end(); return; }
  fs.readFile(f, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'Content-Type': mime[path.extname(f)] || 'application/octet-stream' }); s.end(d); });
}).listen(0);
const pageUrl = pageFile.startsWith(REPO) ? '/' + path.relative(REPO, pageFile).split(path.sep).join('/') : '/__proj/' + path.relative(PROJ, pageFile).split(path.sep).join('/');

// ---------- browser ----------
const req = createRequire(import.meta.url); let pw;
for (const m of ['playwright-core', 'playwright']) { try { pw = req(m); break; } catch {} }
if (!pw) for (const m of ['playwright-core', 'playwright']) { try { pw = createRequire(process.execPath)(m); break; } catch {} }
if (!pw) die('playwright-core not found: run npm install');
const FALLBACK = '/opt/pw-browsers/chromium';
async function launch() {
  const args = ['--disable-gpu', '--disable-dev-shm-usage'];
  if (process.env.CHROME) return pw.chromium.launch({ executablePath: process.env.CHROME, args });
  try { return await pw.chromium.launch({ args }); }
  catch (e) { if (fs.existsSync(FALLBACK)) { console.log(`(playwright browser missing, using ${FALLBACK})`); return pw.chromium.launch({ executablePath: FALLBACK, args }); } throw e; }
}
const browser = await launch();
console.log(`browser ${browser.version()} · ${workers} worker(s) · ${frames.length} frames · ${opt.pipe ? 'pipe -> ' + pipeOut : 'folder -> ' + outDir} (${fmt})`);

let failed = false;
const fail = async (msg) => { if (failed) return; failed = true; console.error(`\n[render failed] ${msg}`); try { ff?.stdin.destroy(); ff?.kill('SIGKILL'); } catch {} await browser.close().catch(() => {}); srv.close(); process.exit(1); };

async function openPage(id) {
  const ctx = await browser.newContext({ viewport: { width: 540, height: 960 } });   // own context = own renderer process
  const p = await ctx.newPage();
  p.on('pageerror', (e) => fail(`worker ${id}: page error: ${e.message}`));
  p.on('console', (m) => { if (m.type() === 'error') console.error(`[console] ${m.text()}`); });
  const r = await p.goto(`http://localhost:${srv.address().port}${pageUrl}`);
  if (!r || !r.ok()) await fail(`cannot load ${pageUrl} (HTTP ${r && r.status()})`);
  await p.waitForFunction(() => window.ready === true, null, { timeout: 60000 }).catch(() => fail(`${pageUrl}: window.ready never became true (60 s)`));
  const ok = await p.evaluate(() => typeof window.renderFrame === 'function' && !!document.getElementById('c'));
  if (!ok) await fail(`${pageUrl}: needs window.renderFrame and <canvas id="c">`);
  return p;
}
const grab = (p, f) => p.evaluate(([f, fmt, q]) => {
  try { window.renderFrame(f); } catch (e) { return { err: (e && e.stack) || String(e) }; }
  const c = document.getElementById('c'); return { w: c.width, h: c.height, url: c.toDataURL(fmt === 'png' ? 'image/png' : 'image/jpeg', q) };
}, [f, fmt, quality]);

// ---------- ffmpeg pipe ----------
let ff = null;
if (pipeOut) {
  fs.mkdirSync(path.dirname(path.resolve(pipeOut)), { recursive: true });
  ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', fmt === 'png' ? 'png' : 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-crf', String(opt.crf || 12), '-preset', opt.preset || 'veryfast', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', pipeOut], { stdio: ['pipe', 'inherit', 'inherit'] });
  ff.on('exit', (c) => { if (c && !failed) fail(`ffmpeg exited with code ${c}`); });
  ff.stdin.on('error', (e) => { if (!failed) fail(`ffmpeg pipe: ${e.message}`); });
}
const writeFfmpeg = (buf) => new Promise((res) => (ff.stdin.write(buf) ? res() : ff.stdin.once('drain', res)));

// ---------- work queue ----------
const todo = frames.filter((f) => !(outDir && process.env.RESUME && fs.existsSync(path.join(outDir, `f_${String(f).padStart(5, '0')}.${fmt}`))));
const t0 = Date.now(); let next = 0, done = 0, written = 0; const pending = new Map(); let waiters = [];
const progress = () => { if (++done % 50 === 0 || done === todo.length) { const s = (Date.now() - t0) / 1000; process.stdout.write(`\r${done}/${todo.length} frames  ${(s / done).toFixed(3)} s/frame  ~${Math.round((todo.length - done) * s / done)} s left   `); } };

async function flushPipe() {          // write buffered frames in order
  while (pending.has(written)) { const b = pending.get(written); pending.delete(written); await writeFfmpeg(b); written++; }
  const w = waiters; waiters = []; w.forEach((r) => r());
}
async function worker(id) {
  const p = await openPage(id);
  while (!failed) {
    const i = next++; if (i >= todo.length) break;
    if (ff) while (i - written > workers * 4 && !failed) await new Promise((r) => waiters.push(r));  // backpressure
    const f = todo[i], r = await grab(p, f).catch((e) => ({ err: e.message }));
    if (r.err) return fail(`frame ${f}: ${r.err}`);
    const buf = Buffer.from(r.url.slice(r.url.indexOf(',') + 1), 'base64');
    if (buf.length < 1000) return fail(`frame ${f}: empty image (${r.w}x${r.h})`);
    if (ff) { pending.set(i, buf); await flushPipe(); } else fs.writeFileSync(path.join(outDir, `f_${String(f).padStart(5, '0')}.${fmt}`), buf);
    progress();
  }
}
await Promise.all(Array.from({ length: Math.min(workers, Math.max(1, todo.length)) }, (_, i) => worker(i)));
if (failed) await new Promise(() => {});
if (ff) { ff.stdin.end(); await new Promise((r) => ff.on('close', r)); }
const sec = (Date.now() - t0) / 1000;
console.log(`\ndone ${todo.length} frames in ${sec.toFixed(1)} s (${(sec / Math.max(1, todo.length)).toFixed(3)} s/frame)${ff ? ' -> ' + pipeOut : ''}`);
await browser.close(); srv.close();
