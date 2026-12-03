// Create a project skeleton: npm run new -- <slug> [--dark]
//   projects/<slug>/ script.txt, scene/scene.html + scene.js, audio.py, work/, frames/, stills/, out/, assets/
import fs from 'node:fs'; import path from 'node:path';
const args = process.argv.slice(2), slug = args.find((a) => !a.startsWith('--')), dark = args.includes('--dark');
if (!slug || !/^[a-z0-9-]+$/.test(slug)) { console.error('usage: npm run new -- <slug-huruf-kecil> [--dark]'); process.exit(1); }
const REPO = path.dirname(path.dirname(new URL(import.meta.url).pathname)), dir = path.join(REPO, 'projects', slug), T = (f) => fs.readFileSync(path.join(REPO, 'templates', f), 'utf8');
if (fs.existsSync(dir)) { console.error(`exists: projects/${slug}`); process.exit(1); }
for (const d of ['scene', 'work', 'frames', 'stills', 'out', 'assets']) fs.mkdirSync(path.join(dir, d), { recursive: true });
fs.writeFileSync(path.join(dir, 'scene', 'scene.js'), T('scene.js').replace('__DARK__', String(dark)));
fs.writeFileSync(path.join(dir, 'scene', 'scene.html'), T('scene.html'));
fs.writeFileSync(path.join(dir, 'audio.py'), T('audio.py'));
fs.writeFileSync(path.join(dir, 'script.txt'), '');
console.log(`projects/${slug} created${dark ? ' (dark lighting)' : ''}
next:
  node render.mjs scene.html stills/cek "0,45,90,135" --project projects/${slug}
  python3 tools/sheet.py stills/cek stills/contact_sheet.jpg 4 --project projects/${slug}`);
