# MG Motion Master Engine 2D

Engine untuk membuat video pendek kartun 2D (Shorts/TikTok/Reels 9:16) **sepenuhnya lewat kode**:
karakter bermata besar bergaya gambar tangan, latar 2D berlapis dengan parallax, kamera sinematik,
pencahayaan (termasuk mode horor gelap), suara hasil sintesis, subtitle, dan watermark.

Tidak perlu Three.js, Blender, atau software editing. Satu frame = satu panggilan `renderFrame(f)` di Canvas 2D,
direkam oleh Chromium headless (Playwright), lalu dirakit dengan ffmpeg.

## Kebutuhan

- Node 18+ dan `playwright-core` (dipin ke versi 1.63.0) dengan Chromium: `npm install && npx playwright-core install chromium`.
  Jika Chromium sudah ada di sistem, lewati langkah install: `render.mjs` memakai env `CHROME=/path/ke/chrome`,
  atau otomatis memakai `/opt/pw-browsers/chromium` jika browser milik Playwright tidak ditemukan.
- Python 3 dengan `numpy` dan `Pillow` (opsional: `faster-whisper` untuk `timing.py --stt`)
- ffmpeg (dengan libass untuk subtitle)
- Font **Inter** (untuk subtitle; bisa diganti dengan `tools/subs.py --font`)

## Coba cepat

```bash
npm install
npx playwright-core install chromium
npm run demo:horor                      # 180 frame -> frames/ (paralel)
npm run demo:pipe                       # sama, langsung jadi out/demo-horor.mp4 tanpa folder JPEG
python3 audio/example_horor.py          # suara contoh -> work/horror.wav
```

## Struktur

```
web/
  lib.js              library bersama adegan: math, RNG ber-seed, bentuk gambar tangan, kamera, cahaya, post, urutan shot, cache layer
  toon2.js            karakter "mata besar" (pose, tampak belakang, aksesori, titik jangkar)
  stick.js            helper gambar tangan (blob, inkShape) + stickman klasik + domba, bayangan, sampah
  character-sheet.html  lembar uji semua opsi karakter (titik merah = jangkar)
  scenes/
    kedai.js/.html    contoh latar terang: kedai kopi, 2 karakter ngobrol, parallax 3 lapis
    horor.js/.html    contoh latar gelap: kamar malam, senter HP, mata di celah lemari
templates/            kerangka adegan umum + audio.py untuk `npm run new`
render.mjs            perender frame: paralel, mode pipe ke ffmpeg, fail-fast
finish.sh             encode final: watermark + subtitle + loudness dua-pass -14 LUFS + QA PASS/FAIL
tools/
  new_project.mjs     npm run new -- <slug> [--dark]
  timing.py           selaraskan naskah dengan voiceover (jeda, atau --stt) -> work/phrases.json, work/words.json
  subs.py             words.json -> subs.ass (1-3 kata, kata aktif disorot kuning)
  mix.py              voice + music + sfx -> mix.wav (musik -6 dB di bawah suara, sfx 50 %)
  qa.py               cek video: beku, frame hitam, true peak, loudness, durasi video vs audio
  sheet.py            contact sheet dari folder frame
  make_watermark.py   logo -> assets/watermark.png (opacity, posisi, hapus latar putih)
  sped_voice.sh       percepat voiceover + naikkan pitch (efek chipmunk)
audio/
  lib.py                   helper suara: filter, envelope, add() aman panjang, whoosh/thunk/ting/sting/tick/heart/...
  example_horor.py         contoh desain suara tegang
  example_sebelas_hari.py  contoh lengkap musik + 75 SFX berdasarkan frame
docs/
  master-prompt-sains.md   master prompt alur kerja (skenario "bagaimana kalau" berbasis sains)
```

## Alur kerja satu video

Semua tool menerima `--project projects/<slug>`, jadi path relatif dibaca dari folder proyek (tidak bergantung pada cwd).

```bash
npm run new -- nama-video                     # projects/nama-video/: scene/, audio.py, script.txt, work/, frames/, ...
P=projects/nama-video
# 1. tulis $P/script.txt, taruh voiceover di $P/voice.mp3 (opsional: bash tools/sped_voice.sh asli.mp3 1.35 $P/voice.mp3)
python3 tools/timing.py --project $P                       # --stt untuk timing kata dari faster-whisper
# 2. atur shot di $P/scene/scene.html sesuai $P/work/phrases.json, cek dengan still
node render.mjs scene.html stills/cek "10,80,150" --project $P
python3 tools/sheet.py stills/cek stills/contact_sheet.jpg 6 --project $P
# 3. render penuh (pilih salah satu)
node render.mjs scene.html frames 0-<TOTAL-1> --project $P             # folder JPEG (RESUME=1 untuk melanjutkan)
node render.mjs scene.html --pipe work/video.mp4 0-<TOTAL-1> --project $P   # langsung ke MP4
# 4. suara, mix, subtitle, watermark, final
python3 $P/audio.py
python3 tools/mix.py --project $P
python3 tools/subs.py --project $P
python3 tools/make_watermark.py logo.png --opacity 0.25 --pos tr --project $P   # --remove-bg untuk logo berlatar putih
bash finish.sh "Judul Video" --project $P                               # atau: bash finish.sh "Judul" work/video.mp4 --project $P
```

Perintah lama (tanpa `--project`, dijalankan dari folder kerja) tetap berfungsi.

## `render.mjs`

```bash
node render.mjs <page.html> <outdir> "<frames>" [--workers N] [--format jpg|png] [--quality 0.93] [--project DIR]
node render.mjs <page.html> --pipe out.mp4 "<a-b>" [--workers N] [--crf 12] [--preset veryfast] [--fps 30]
```

- **Paralel:** `--workers N` (default = jumlah core / 2). Setiap worker punya renderer Chromium sendiri.
  Karena frame dirender tidak berurutan, **`renderFrame(f)` harus fungsi murni dari `f`**: jangan menyimpan state antar-frame.
- **Pipe:** `--pipe out.mp4` mengirim frame (JPEG kualitas 0,95; `--format png` untuk lossless tapi ~2,5× lebih lambat) langsung ke ffmpeg, tanpa folder perantara. Video ini adalah perantara (encode cepat); `finish.sh` meng-encode ulang versi final.
- **Fail-fast:** error di halaman atau di `renderFrame` menghentikan render (exit code 1) dan mencetak nomor frame.
- **Adegan:** dicari di `--project`/scene/, lalu `web/`, lalu root repo. Server melayani root repo, jadi adegan
  di folder proyek mengimpor `/web/lib.js` dan `/web/toon2.js` (path absolut).
- Versi browser dicetak saat mulai. `CHROME=/path` untuk memakai browser sistem.

## Library adegan (`web/lib.js`)

| Kelompok | API |
|---|---|
| Math | `sm` (smootherstep), `cl`, `lerp`, `rng(seed)`, `hash(i)` |
| Bentuk | `poly`, `rect`, `circ`, `line`, `noise` (tekstur cat), `shadeBand`, `glow`, `leaf`; `setInk(warna)` |
| Kamera | `view(g, cam, par, st)` dengan `cam = {x, y, zoom, roll, zpar?}`, parallax `par`, `st.shake`; tutup dengan `g.restore()`; `toScreen()` |
| Cahaya | `darkness(g, cam, level, lights, st, tint)`, light = `{x, y, r, a, cone?: {dir, spread, len}, glow?}` (untuk malam, ruangan redup, horor) |
| Post | `post(g, f, {vig, vigCol, grain, flash, sepia})` |
| Shot | `shots([[f0, f1, (f, u) => …], …])` → `renderFrame`; `flashIn(f, f0, n)`, `shake(f, f0, amp)`, `blinkAt(f, seed)`, `breathe(f)` |
| Cache | `cacheLayer(key, w, h, drawFn)`, `mkLayer()`, `mkCanvas()` |

**Garis "mendidih" yang konsisten:** bentuk tanpa RNG eksplisit memakai RNG ber-seed `id bentuk + floor(f / 4)`
(boil ~7,5 fps). Render ulang frame yang sama menghasilkan file identik. `shots()` memanggil `beginFrame(f)` otomatis.
Jika tidak memakai `shots()`, panggil `beginFrame(f)` di awal `renderFrame`.

**Performa:**
- Gambar elemen statis (latar, semak ratusan daun) sekali saja dengan `cacheLayer`, lalu `drawImage` per frame.
- `filter: blur()` per frame sangat mahal: buat foreground buram sekali ke cache (lihat `kedai.js`).
- Render setiap frame satu kali saja. Jika posisi cahaya bergantung pada tangan karakter, berikan `st.lights` sebagai
  fungsi `(actors) => [...]` yang dipanggil setelah karakter digambar (lihat `horor.js`).
- `darkness()` dirender di setengah resolusi (cahaya lembut, 4× lebih sedikit piksel).

## Kustom karakter (`web/toon2.js`)

`drawToon(g, opsi)` menggambar karakter di ruang desain 400 × 700 (telapak kaki di y ≈ 680).

| Opsi | Nilai |
|---|---|
| `hair` | `'cap'`, `'spiky'`, `'pony'`, `'bun'`, `'long'`, `'bald'` (+ `hairCol`, `capCol`) |
| `hijab` | `true` atau warna hex (menggantikan rambut, telinga tertutup) |
| `glasses` | `true` atau warna bingkai |
| `shirt`, `pants` | warna hex (`pants` opsional = celana pendek) |
| `eyes` | `'open'`, `'half'`, `'closed'`, `'wide'`; `pupil` = skala pupil (0.5 = ketakutan) |
| `look` | `[x, y]` arah lirikan pupil (-1..1); `face` = geser wajah ke kiri/kanan |
| `brow`, `angry`, `worry` | posisi dan kemiringan alis |
| `mouth` | `'smile'`, `'grin'`, `'talk'`, `'o'`, `'frown'`, `'flat'`, `'wobble'` |
| `cheeks` | pipi menggembung (menahan napas), `true` atau skala 0..1 |
| `sweat` | tetes keringat di pelipis, `true` atau fase 0..1 (meluncur turun) |
| `armL`, `armR` | `[sudut bahu°, sudut siku°]` dari arah bawah |
| `step`, `walkAmt` | siklus jalan (fase radian, 0..1) |
| `bob`, `blink` | ayunan napas, kedip (1 = tertutup) |
| `phone` | pegang HP di tangan kanan |
| `view` | `'back'` = tampak belakang (tanpa wajah, rambut menutup kepala) |
| `pose` | `'lying'` = berbaring di lantai (kepala ke kiri; balik dengan `facing: -1`) |
| `rot`, `pivot` | miringkan seluruh badan (derajat) di sekitar telapak kaki atau `pivot` |

**Titik jangkar:** setelah `drawToon`, objek opsi berisi `_head`, `_hand`, `_handL`, `_feet` (ruang desain, sudah
memperhitungkan `pose`/`rot`). Konversi ke ruang layer: `[a.x + (x - 200) * a.s * facing, a.y + (y - 680) * a.s]`.
Gunanya untuk cahaya wajah, senter di tangan, target kamera, dan posisi subtitle.

Tambahkan rambut, aksesori, atau ekspresi baru langsung di `drawToon`. Semua garis memakai `inkShape` dari
`stick.js` sehingga tetap terlihat seperti spidol gambar tangan. Cek dengan `npm run sheet`.

## Audio (`audio/lib.py`)

`SR`, `fr(frame)`, `buf_len`, `lpf`, `hpf`, `movavg` (cumsum, O(N)), `env`, `ramp(n, f0, f1, fade)`, `add(buf, frame, sig, gain, center)`,
`tone(f, dur, kind='sin'|'bell'|'saw'|'square')`, `drone`, `whoosh`, `thunk`, `ting`, `sting`, `tick`, `heart`, `heartbeat`,
`shimmer`, `creak`, `flutter`, `scare`, `normalize`, `save(path, x)`. `add()` memotong sinyal di batas buffer, jadi cue di
ujung video tidak pernah error. Hindari `np.convolve(x, np.ones(k))` untuk sinyal panjang: pakai `movavg`.

## QA dan loudness

`finish.sh` menormalkan audio dua-pass (ukur → gain + limiter true-peak → ukur ulang → koreksi) ke **-14 LUFS, ≤ -1 dBTP**, lalu
menjalankan `tools/qa.py`: bagian beku ≥ 0,4 dtk, frame hitam, true peak, loudness ±1 LU, durasi video vs audio.
Hasilnya dicetak sebagai PASS/FAIL dan skrip keluar dengan kode 1 jika ada yang gagal. QA saja: `bash finish.sh --qa out/video.mp4`.

## Kustom adegan

Mulai dari `npm run new -- <slug>` (latar umum terang) atau `--dark` (malam/redup), atau salin contoh di `web/scenes/`.
Setiap adegan punya dua bagian:

- **Layer** (digambar sekali di canvas 1400 × 2490 lewat `cacheLayer`): latar jauh, properti, lantai, foreground.
- **`renderFrame(f)`** (lewat `shots()`): kamera, posisi dan pose karakter per frame, efek (`flash`, `shake`, cahaya).

## Aturan gaya (ringkas)

- Kepala putih bersih, garis tinta gelap tebal yang sedikit tidak rata, tanpa hidung, tanpa bayangan di wajah.
- Setiap shot maksimal 3 detik; kamera tidak pernah diam (push-in pelan saat hold).
- Karakter selalu bernapas dan berkedip; aksi besar punya antisipasi dan guncangan saat benturan.
- Musik di bawah suara (-6 dB), SFX tidak menutupi narasi, loudness akhir -14 LUFS.
