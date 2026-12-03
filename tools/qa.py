"""QA for a finished video: prints PASS/FAIL per check and exits 1 if anything fails.
Checks: freeze >= 0.4 s, black frames, true peak <= -1 dBTP, loudness -14 LUFS +/- 1, video vs audio duration.
usage: python3 tools/qa.py out/video.mp4 [--freeze 0.4] [--lufs -14] [--peak -1] [--project projects/<slug>]"""
import json, re, subprocess, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import parser, P
ap = parser(__doc__); ap.add_argument('video'); ap.add_argument('--freeze', type=float, default=0.4)
ap.add_argument('--lufs', type=float, default=-14.0); ap.add_argument('--lufs-tol', type=float, default=1.0)
ap.add_argument('--peak', type=float, default=-1.0); ap.add_argument('--av-tol', type=float, default=0.1)
a = ap.parse_args(); v = P(a, a.video)
if not os.path.exists(v): sys.exit(f'qa.py: missing {v}')
info = json.loads(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'stream=codec_type,duration:format=duration', '-of', 'json', v]))
dur = {s['codec_type']: float(s.get('duration', info['format']['duration'])) for s in info['streams']}
has_a = 'audio' in dur
cmd = ['ffmpeg', '-hide_banner', '-nostats', '-i', v, '-vf', f'freezedetect=n=0.002:d={a.freeze},blackdetect=d=0.1:pix_th=0.06']
cmd += ['-af', 'ebur128=peak=true'] if has_a else ['-an']
log = subprocess.run(cmd + ['-f', 'null', '-'], capture_output=True, text=True).stderr
freezes = re.findall(r'freeze_start: ([\d.]+)', log); fdur = re.findall(r'freeze_duration: ([\d.]+)', log)
blacks = re.findall(r'black_start:([\d.]+) black_end:([\d.]+)', log)
summ = log[log.rfind('Summary:'):] if 'Summary:' in log else ''
I = re.search(r'I:\s+(-?[\d.]+) LUFS', summ); pk = re.search(r'Peak:\s+(-?[\d.inf]+) dBFS', summ)
rows = []
def check(name, ok, detail): rows.append((ok, name, detail))
check(f'freeze >= {a.freeze}s', not freezes, 'none' if not freezes else ', '.join(f'{float(s):.2f}s (+{float(d):.2f})' for s, d in zip(freezes, fdur + ['?'] * len(freezes))))
check('black frames', not blacks, 'none' if not blacks else ', '.join(f'{float(s):.2f}-{float(e):.2f}s' for s, e in blacks))
if has_a:
    peak = float(pk.group(1)) if pk else 0.0; lufs = float(I.group(1)) if I else -99
    check(f'true peak <= {a.peak} dBTP', peak <= a.peak, f'{peak:.1f} dBTP')
    check(f'loudness {a.lufs:.0f} LUFS +/-{a.lufs_tol:g}', abs(lufs - a.lufs) <= a.lufs_tol, f'{lufs:.1f} LUFS')
    d = abs(dur['video'] - dur['audio']); check('video vs audio duration', d <= a.av_tol, f"video {dur['video']:.2f}s, audio {dur['audio']:.2f}s (diff {d:.2f}s)")
else:
    check('audio stream', False, 'no audio track')
print(f'== QA {v}')
for ok, n, d in rows: print(f"  {'PASS' if ok else 'FAIL'}  {n:28s} {d}")
bad = sum(1 for ok, *_ in rows if not ok)
print(f'== QA {"PASS" if not bad else f"FAIL ({bad} check(s))"}')
sys.exit(1 if bad else 0)
