# MG Motion Master Engine 2D

Engine untuk membuat video pendek kartun 2D (Shorts/TikTok/Reels 9:16) **sepenuhnya lewat kode**:
karakter bermata besar bergaya gambar tangan, latar 2D berlapis dengan parallax, kamera sinematik,
pencahayaan (termasuk mode horor gelap), suara hasil sintesis, subtitle, dan watermark.

Tidak perlu Three.js, Blender, atau software editing. Satu frame = satu panggilan `renderFrame(f)` di Canvas 2D,
direkam oleh Chromium headless (Playwright), lalu dirakit dengan ffmpeg.

## Kebutuhan

- Node 18+ dan Playwright dengan Chromium (`npm install && npx playwright install chromium`)
- Python 3 dengan `numpy` dan `Pillow`
- ffmpeg (dengan libass untuk subtitle)
- Font **Inter** (untuk subtitle; bisa diganti di `tools/subs.py`)

## Coba cepat

```bash
npm install
npx playwright install chromium
npm run demo:horor                      # render 180 frame ke frames/
python3 audio/example_horor.py          # suara contoh -> work/horror.wav
mkdir -p out && ffmpeg -framerate 30 -i frames/f_%05d.jpg -i work/horror.wav -c:v libx264 -pix_fmt yuv420p -shortest out/demo.mp4
```

## Struktur

```
web/
  toon2.js            karakter gaya "mata besar": kepala bulat + telinga, rambut/topi, kaos, kaki tongkat, sepatu & tangan hitam
  stick.js            helper gambar tangan (blob, inkShape) + karakter stickman klasik + domba, bayangan, sampah
  character-sheet.html  lembar uji karakter
  scenes/
    kedai.js/.html    contoh latar terang: kedai kopi, 2 karakter ngobrol, parallax 3 lapis
    horor.js/.html    contoh latar gelap: kamar malam, senter HP, mata di celah lemari, jump scare
render.mjs            perender frame (Playwright)
finish.sh             encode final: watermark + subtitle + loudness -14 LUFS + QA (beku/hitam)
tools/
  timing.py           selaraskan naskah dengan voiceover (berbasis jeda) -> work/phrases.json, work/words.json
  subs.py             words.json -> subs.ass (1-3 kata, kata aktif disorot kuning)
  mix.py              voice + music + sfx -> mix.wav (musik -6 dB di bawah suara, sfx 50 %)
  sheet.py            contact sheet dari folder frame
  make_watermark.py   logo -> assets/watermark.png (opacity rendah)
  sped_voice.sh       percepat voiceover + naikkan pitch (efek chipmunk)
audio/
  example_horor.py         contoh desain suara horor (drone, detak jantung, derit, sting, jump scare)
  example_sebelas_hari.py  contoh lengkap musik + 75 SFX berdasarkan frame
docs/
  master-prompt-sains.md   master prompt alur kerja (skenario "bagaimana kalau" berbasis sains)
```

## Alur kerja satu video

1. **Naskah** → `script.txt` (lihat `docs/master-prompt-sains.md`).
2. **Voiceover** → `voice.mp3` (opsional: `bash tools/sped_voice.sh asli.mp3 1.35 voice.mp3`).
3. **Timing** → `python3 tools/timing.py voice.mp3 script.txt --out work`
4. **Adegan** → salin `web/scenes/kedai.*` atau `horor.*` menjadi adegan baru, atur shot dan kamera per frame sesuai `work/phrases.json`.
5. **Cek tampilan** → `node render.mjs scenes/<adegan>.html stills/cek "10,80,150"` lalu `python3 tools/sheet.py stills/cek stills/cek.jpg`
6. **Render penuh** → `node render.mjs scenes/<adegan>.html frames 0-<TOTAL-1>` (`RESUME=1` untuk melanjutkan)
7. **Suara** → tulis `audio.py` (pakai contoh di `audio/`) → `music.wav`, `sfx.wav`
8. **Mix** → `python3 tools/mix.py voice.mp3 music.wav sfx.wav`
9. **Subtitle & watermark** → `python3 tools/subs.py` dan `python3 tools/make_watermark.py logo.png 150 0.25`
10. **Final** → `bash finish.sh "Judul Video"` → `out/judul-video.mp4`

## Kustom karakter (`web/toon2.js`)

`drawToon(g, opsi)` menggambar karakter di ruang desain 400 × 700 (telapak kaki di y ≈ 680).

| Opsi | Nilai |
|---|---|
| `hair` | `'cap'`, `'spiky'`, `'pony'`, `'bald'` (+ `hairCol`, `capCol`) |
| `shirt`, `pants` | warna hex (`pants` opsional = celana pendek) |
| `eyes` | `'open'`, `'half'`, `'closed'`, `'wide'`; `pupil` = skala pupil (0.5 = ketakutan) |
| `look` | `[x, y]` arah lirikan pupil (-1..1); `face` = geser wajah ke kiri/kanan |
| `brow`, `angry`, `worry` | posisi dan kemiringan alis |
| `mouth` | `'smile'`, `'grin'`, `'talk'`, `'o'`, `'frown'`, `'flat'`, `'wobble'` |
| `armL`, `armR` | `[sudut bahu°, sudut siku°]` dari arah bawah |
| `step`, `walkAmt` | siklus jalan (fase radian, 0..1) |
| `bob`, `blink` | ayunan napas, kedip (1 = tertutup) |
| `phone` | pegang HP di tangan kanan (posisi tangan tersimpan di `o._hand`) |

Tambahkan rambut, aksesori, atau ekspresi baru langsung di `drawToon`. Semua garis memakai `inkShape` dari
`stick.js` sehingga tetap terlihat seperti spidol gambar tangan.

## Kustom adegan

Setiap adegan punya dua bagian:

- **Layer** (digambar sekali di canvas 1400 × 2490): dinding, properti, lantai, foreground. Pakai `rect`, `poly`,
  `noise` (tekstur cat), `shadeBand` (bayangan lembut).
- **`renderFrame(f)`**: kamera (`x`, `y`, `zoom`, `roll`), posisi dan pose karakter per frame, efek (`flash`, guncangan,
  gelap/terang). Lapisan bergerak dengan faktor parallax berbeda agar terasa dalam.

Mode horor (`scenes/horor.js`) memakai lapisan gelap dengan "lubang cahaya" (bulan, senter, cahaya HP di wajah) dan
efek tambahan (bayangan ranting bergerak, mata bercahaya, lampu berkedip).

## Aturan gaya (ringkas)

- Kepala putih bersih, garis tinta gelap tebal yang sedikit tidak rata, tanpa hidung, tanpa bayangan di wajah.
- Setiap shot maksimal 3 detik; kamera tidak pernah diam (push-in pelan saat hold).
- Karakter selalu bernapas dan berkedip; aksi besar punya antisipasi dan guncangan saat benturan.
- Musik di bawah suara (-6 dB), SFX tidak menutupi narasi, loudness akhir -14 LUFS.
