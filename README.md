# EduAble AI

Ruang belajar inklusif berbahasa Indonesia khusus jenjang SD dan SMP untuk siswa tunanetra, low vision, dan tunarungu. Guru menyiapkan materi dan meninjau adaptasi AI. Siswa belajar dengan format yang dipilih, mengerjakan latihan, dan menerima jalur penguatan yang disetujui guru.

## Sesi belajar animasi

Di halaman **Materi belajar**, pilih jenjang, kelas, dan mata pelajaran, lalu buka modul. Setiap kelas menampilkan jumlah modulnya sendiri, tanpa menghitung UTS dan UAS. Semua modul bawaan dari kelas 1 SD hingga 9 SMP memiliki sesi animasi. Tiap adegan menjelaskan satu konsep. Siswa bisa memutar narasi, membaca transkrip, mengatur kecepatan, atau memilih **Kurangi gerak**. Tombol **Coba animasi belajar** di beranda menyediakan sembilan materi pilihan yang dapat dicoba sebelum masuk.

Setiap modul bawaan berisi 12 soal latihan. Guru dapat menerbitkan modul kelas dengan 10–15 soal. Skor dihitung dari seluruh jawaban dalam latihan. UTS dan UAS mengikuti paket ujiannya masing-masing.

### Video setiap modul

Pilih sampul di rak animasi atau buka **Mode Video** di sesi belajar. Setiap video memuat ilustrasi, narasi sintetis bahasa Indonesia, dan teks yang tetap terbaca saat diunduh. Pemutar menyediakan takarir WebVTT serta navigasi per adegan. Hanya video yang dipilih yang dimuat. Jika video belum tersedia atau isi materi sudah diubah guru, siswa tetap bisa mengikuti animasi interaktif.

**Interaktif**, **Mode Video**, dan **Unduh .mp4** memakai satu rekaman bahasa Indonesia untuk setiap modul bawaan, termasuk contoh dan operasi matematika. Suaranya tertanam di MP4 sehingga tetap bisa didengar tanpa internet. Pengaturan kecepatan hanya berlaku di pemutar. **Generate Video** juga mengambil narasi dari MP4 saat membuat versi HD. Jika rekaman tidak dapat dimuat atau materi dibuat sendiri oleh guru, mode interaktif dapat memakai pembaca perangkat. Video buatan Gemini memiliki audio tersendiri.

Narasi dibuat dengan Piper dan model Indonesia `id_ID-news_tts-medium`. Rekaman ini untuk penggunaan nonkomersial. Baca [kredit, sumber, dan lisensi CC BY-NC-SA 4.0](scripts/narration/CREDITS.md).

Netlify menjalankan perintah berikut setelah menyiapkan arsip kode sumber. Untuk membuat video di komputer sendiri, gunakan Node.js 22.18 atau lebih baru dalam seri 22, Python 3.12, dan curl. Jalankan dari akar proyek.

```sh
cd frontend
npm ci
npm run build
npm run build:films
```

Perintah terakhir merender MP4 ke `dist/films/` dan menulis waktu setiap adegan ke `times.json`. Untuk mencoba dua video saja, ganti baris terakhir dengan `npm run build:films -- air kupu`. Jalankan proses ini setelah build antarmuka karena Vite mengosongkan direktori `dist/`. Sembilan demonstrasi di beranda memakai resolusi 1280 × 720. Modul lainnya memakai animasi buku bergambar 768 × 432 agar hemat data. FFmpeg menyalin audio AAC tanpa mengodekannya ulang.

GitHub Actions menyiapkan arsip suara di GitHub Releases saat naskah atau generator narasi berubah. Netlify mengunduh versi yang cocok dan memeriksa setiap rekaman sebelum menyatukannya dengan animasi. Proses ini hanya memakai materi bawaan yang sudah tersedia untuk umum.

Untuk menguji perubahan naskah pada satu modul sebelum rilis, buat lingkungan virtual Python 3.12 dari akar proyek dan aktifkan. Setelah itu jalankan perintah berikut untuk contoh siklus air setelah build antarmuka.

```sh
python -m pip install -r scripts/narration/requirements.txt
python scripts/narration/catalog.py render --ids 4c956532
cd frontend
NARRATION_DIR=../.netlify/narasi npm run build:films -- air
```

## Publikasi di Netlify

Hanya push ke `main` yang memicu [alur publikasi GitHub Actions](https://github.com/faturaprianto1-svg/EduAble-AI/actions/workflows/netlify.yml). Alur ini meminta Netlify membangun [situs EduAble AI](https://eduable-ai-id.netlify.app/) melalui URL yang disimpan dalam secret `NETLIFY_BUILD_HOOK`. Jika URL diganti, perbarui secret itu di pengaturan GitHub Actions. Jangan masukkan URL ke dalam kode.

Netlify mengikuti [netlify.toml](netlify.toml) untuk menyiapkan arsip kode sumber, membangun antarmuka, dan merender video sebelum menerbitkan `frontend/dist`.

Pantau prosesnya di [Deploys](https://app.netlify.com/projects/eduable-ai-id/deploys). Selama video dirender, pengunjung masih bisa menggunakan versi sebelumnya. Setelah statusnya **Published**, buka [ID commit yang sedang tayang](https://eduable-ai-id.netlify.app/commit.txt) dan cocokkan dengan [commit terbaru di `main`](https://github.com/faturaprianto1-svg/EduAble-AI/commits/main/).

## Coba alur lengkap

1. Di beranda demo, pilih **Masuk ke akun** dan gunakan username `guru` dengan kata sandi demo di bawah. Buka draf **Membandingkan Dua Pecahan**, sunting teks sederhana, lalu pilih **Setujui & publikasikan**.
2. Keluar dan masuk dengan username `siswa.tunarungu`. Pilih **SD → Kelas 4 SD → Matematika** lalu buka **Mengenal Pecahan Sederhana**. Aktifkan **Teks sederhana**, putar rekaman, atau kerjakan latihan. Untuk bertanya, coba “Apa itu pecahan?”.
3. Di **Laporan**, guru dapat mengubah tingkat latihan menjadi **Penguatan dasar**, menyetujui saran, dan membagikan ringkasan ke wali. Wali mengelola persetujuan untuk tiap anak di **Pendampingan anak**.
4. Coba **Rencana individual** untuk membuat, menyunting, dan menyetujui PPI. **Cetak / PDF** memakai dialog cetak peramban. **Literasi AI** mempunyai empat modul dengan tes awal dan tes akhir.

Demo privat menjalankan logika Python dan SQLite yang sama di dalam tab melalui WebAssembly. Gunakan data fiktif. Berpindah peran mempertahankan data selama tab terbuka. Memuat ulang mengembalikan data contoh. Tombol **Unduh proyek** berisi kode server, antarmuka, tes, dan PRD. Instalasi server di bawah menyimpan data lintas perangkat.

## Menjalankan secara lokal

Gunakan Python 3.11 atau 3.12 dan Node.js 22+. Perintah berikut dijalankan dari direktori proyek pada Linux/macOS.

```sh
python -m venv .venv
. .venv/bin/activate
pip install -r backend/requirements-base.txt
cd frontend
npm ci
npm run build
cd ../backend
alembic upgrade head
python -m app.db.seed
DEMO_MODE=1 TTS_PROVIDER=hybrid FRONTEND_DIST=../frontend/dist uvicorn app.main:app --port 8015
```

Buka **http://localhost:8015**. SQLite, kunci sesi lokal, unggahan, dan cache audio berada di `backend/storage/`. Untuk pengembangan, jalankan `npm run dev` dari `frontend/` dengan server API pada port 8015. Vite meneruskan permintaan `/api`. Dokumentasi rute tersedia di `/api/docs`.

| Peran | Email demo |
| --- | --- |
| Guru kelas | guru@eduable.local |
| Guru pembimbing khusus | gpk@eduable.local |
| Siswa dengan pembaca suara | siswa.tunanetra@eduable.local |
| Siswa dengan teks otomatis | siswa.tunarungu@eduable.local |
| Wali kedua siswa | ortu@eduable.local |
| Admin | admin@eduable.local |

Kata sandi seluruh akun fiktif adalah **BelajarDemo!26**. Akun baru dari panel admin memperoleh sandi tersendiri. Siswa baru memerlukan persetujuan wali sebelum dapat membuka materi atau mencatat aktivitas belajar.

## Docker dan PostgreSQL

```sh
cp .env.example .env
docker compose up --build -d
```

Buka **http://localhost:3000**. Compose menjalankan PostgreSQL 16 dan satu aplikasi untuk API serta PWA. Volume terpisah menyimpan basis data, media, dan model. Ganti `DB_PASSWORD` sebelum pertama kali membuat volume. Untuk build ringan, tetapkan `INSTALL_KOKORO=0` dan `TTS_PROVIDER=hybrid` di `.env`. Untuk PostgreSQL mandiri, tetapkan `DATABASE_URL=postgresql+psycopg://USER:PASSWORD@HOST/DB` sebelum migrasi.

Untuk pemasangan sekolah, gunakan basis data kosong, `DEMO_MODE=0`, kunci `JWT_SECRET` acak minimal 32 karakter, dan jalankan `python -m app.db.bootstrap` untuk membuat admin pertama. Jalankan di belakang HTTPS dengan volume database, model privat, media, dan cadangan yang terenkripsi. Enkripsi volume dan sertifikat TLS dikonfigurasi oleh pengelola infrastruktur. Jadwalkan `python -m app.db.maintenance` setiap hari untuk menerapkan masa simpan catatan belajar, laporan, PPI, dan tes literasi yang selesai.

## Penyedia suara

- **Kokoro-82M** menggunakan `TTS_PROVIDER=kokoro`, `KOKORO_LANG_CODE=a`, dan `KOKORO_VOICE=af_heart`. Pada Debian/Ubuntu pasang `espeak-ng` dan `libsndfile1`. Pasang PyTorch CPU, lalu dependensi lengkap seperti di bawah. Eksekusi pertama memerlukan koneksi untuk mengambil bobot `hexgrad/Kokoro-82M` dan suara. Pipeline dimuat saat diperlukan. Audio mono PCM WAV disimpan pada 24.000 Hz.
- **Hybrid** menggunakan Web Speech API bahasa Indonesia untuk teks Indonesia dan Kokoro untuk kode bahasa Kokoro yang didukung. Model Kokoro v1 belum mempunyai suara Indonesia asli. Jika browser tidak menyediakan suara Indonesia, materi contoh menyediakan audio sintetis bahasa Indonesia yang dibundel. Untuk soal dan sesi animasi, teks baru juga dapat dibacakan lewat mesin suara lokal yang disertakan.
- **Mock** menghasilkan WAV pendek untuk menguji kontrak API, izin, byte ranges, dan cache tanpa mengunduh model.

```sh
pip install torch==2.7.1 torchaudio==2.7.1 --index-url https://download.pytorch.org/whl/cpu
pip install -r backend/requirements.txt
```

`POST /api/v1/tts/synthesize` menerima `text`, `material_id`, `speed`, `voice`, dan `lang_code`. Kecepatan 0,75–2,0× mengambil nilai profil bila tidak diisi. SHA-256 mencakup penyedia, bahasa, suara, kecepatan, serta teks ternormalisasi. Pemain mengambil audio dengan token pengguna. Cache HTTP untuk audio terautentikasi bersifat privat dengan masa berlaku 24 jam. File cache ditulis atomik.

## Adaptasi, media, dan privasi

| Layanan | Pengaturan | Perilaku |
| --- | --- | --- |
| Ringkasan, penyederhanaan, PPI | `LLM_API_KEY`, `LLM_BASE_URL`, `LLM_MODEL` | API kompatibel OpenAI. Tanpa kunci digunakan draf deterministik. Nama siswa terdaftar, email, nomor panjang, dan URL disamarkan. PPI menggunakan pilihan fungsional dan skor agregat. |
| Deskripsi | `VISION_PROVIDER=local_model` | Adapter model visual lokal. Instal PyTorch, Transformers, Pillow dan dependensi visual model. Model dapat dipilih lewat `VISION_MODEL`. |
| OCR | `VISION_PROVIDER=tesseract`, `OCR_LANG=ind` | Memerlukan Tesseract serta data bahasa Indonesia. Teks hasil OCR menjadi draf. Mode mock menyediakan petunjuk deskripsi untuk diisi guru. |
| Transkripsi | `STT_PROVIDER=whisper`, `WHISPER_MODEL=small` | Pasang `faster-whisper`. Audio diproses lokal. Draf menyimpan waktu awal dan akhir tiap segmen. Mode mock memakai transkrip guru atau petunjuk pengisian. |
| Asisten siswa | Materi aktif | Pertanyaan diperiksa lokal. Jawaban berupa kutipan dari materi atau adaptasi yang sudah disetujui. Model opsional hanya boleh memilih kalimat sumber. Pertanyaan di luar topik diarahkan kembali ke pelajaran. |

Gambar PNG/JPEG/WebP dan rekaman WAV/MP3/OGG/WebM/M4A dibatasi 5 MB per berkas. Caption dapat disunting dalam format `[0.00-5.25] Kalimat pertama.` per baris. Siswa melihat caption mengikuti posisi rekaman dan ukuran teks profil. Satu materi menyimpan satu set adaptasi. Menyimpan draf menarik publikasi, dan guru memilih versi yang aktif saat menerbitkannya kembali.

JWT memiliki masa aktif empat jam. Password memakai PBKDF2-HMAC-SHA256 dengan salt. API memeriksa peran, sekolah, penugasan kelas, relasi wali, dan persetujuan siswa. Kuota per menit berlaku pada login, asisten siswa, PPI, dan sintesis suara. Aktivitas individu hanya tersedia untuk peran yang berkaitan. Tidak ada pelacak analitik pihak ketiga.

## PWA dan aksesibilitas

Service worker menyimpan berkas antarmuka, diagram, dan rekaman contoh. Pada instalasi server, materi disetujui yang sudah dibuka dapat dibaca saat koneksi terputus dalam tab siswa yang memiliki sesi aktif. Keluar membersihkan salinan materi sesi. Latihan dan perubahan akun memerlukan koneksi. Pencabutan persetujuan diperiksa kembali saat server dapat dijangkau.

Tautan lewati-konten, fokus keyboard, heading semantik, alternatif tabel untuk grafik, kontrol perbesaran, mode kontras, transkrip, dan notifikasi tertulis tersedia di antarmuka. Pembaca layar dan layar Braille menggunakan struktur semantik yang sama. Audit otomatis mencakup WCAG 2.0/2.1 A/AA dan kriteria WCAG 2.2 AA yang bisa diperiksa axe. Evaluasi bersama pengguna pembaca layar, perangkat Braille, serta guru sekolah tetap diperlukan untuk validasi lapangan.

## Menjalankan verifikasi

```sh
. .venv/bin/activate
cd backend
python -m pytest -q
cd ../frontend
npm ci
npm run build
npx playwright install chromium
npm run test:e2e
```

Playwright menyiapkan server dengan basis data uji sementara. Untuk Chromium sistem, jalankan `CHROMIUM_PATH=/usr/bin/chromium npm run test:e2e`. Suite mencakup navigasi keyboard, tampilan seluler, publikasi draf, pergantian peran, profil, literasi, dan audit axe terhadap halaman inti. Tes API mencakup isolasi kelas, persetujuan wali, tinjauan AI, sensor PII, hasil latihan, PPI, dan cache suara.

Setelah memperbarui kurikulum, bangun ulang katalog animasi dengan `python scripts/build_animation_catalog.py` dari akar proyek.

Untuk membangun demo tab yang mandiri, jalankan `python scripts/prepare_demo.py`, `python scripts/bundle_source.py`, lalu `VITE_BROWSER_DEMO=1 npm run build --prefix frontend`. Langkah persiapan mengunduh runtime Pyodide dan dependensi terpilih. Untuk menguji build demo, gunakan `BROWSER_BUILD_DIR=/path/absolut/ke/dist npm run test:e2e` dari direktori frontend.

## Struktur

- `backend/app/api/v1/` memuat kebijakan akses dan alur belajar.
- `backend/app/db/` memuat skema, akun contoh, konten, dan retensi. Revisi skema ada di `backend/migrations/`.
- `backend/app/services/` memuat adapter suara, transkripsi, deskripsi gambar, dan bahasa.
- `frontend/src/` memuat halaman per peran, komponen, layanan API, dan preferensi aksesibilitas.
- `PRD_EduAble_AI.md` adalah dokumen kebutuhan asli yang disertakan bersama proyek.
