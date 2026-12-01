# Product Requirements Document (PRD): EduAble AI

**Nama Produk:** EduAble AI (Platform Pembelajaran Inklusif Berbasis Artificial Intelligence)  
**Versi Dokumen:** 1.0 (Selaras dengan Proposal Project Innovation EduAble AI Revisi 1)  
**Tim Penyusun:** Kelompok 46 (InfraDigital, 2026)  
**Anggota Tim:** Fatur Humaidy Aprianto, Julius Alexander Nahuway, Indah Siti Syaroh, Wachyuri Ajiz  
**Mentor:** Abdurrachim  
**Target Platform:** Web Application (Responsive Progressive Web App / PWA)  

## 1. Ringkasan Eksekutif & Latar Belakang

EduAble AI adalah platform pembelajaran inklusif berbasis web (PWA) yang memadukan teknologi asistif, pembelajaran adaptif, dan literasi AI dalam satu alur kerja terpadu. Pada fase pengembangan awal, produk ini difokuskan secara mendalam untuk mendukung peserta didik penyandang disabilitas sensorik, yaitu **tunanetra** (buta total dan *low vision*) serta **tunarungu**, di sekolah inklusi jenjang pendidikan dasar dan menengah di Indonesia.

Meskipun Indonesia telah memiliki kerangka regulasi pendidikan inklusif yang kuat (UU No. 19 Tahun 2011, UU No. 8 Tahun 2016, PP No. 13 Tahun 2020, dan Permendikbudristek No. 48 Tahun 2023), implementasinya masih menghadapi kendala besar di lapangan. Berdasarkan data Kemendikbudristek per Desember 2023, dari 40.164 satuan pendidikan formal yang memiliki peserta didik berkebutuhan khusus, hanya 5.956 sekolah (14,83%) yang memiliki Guru Pembimbing Khusus (GPK). Akibatnya, guru kelas dan guru mata pelajaran harus menyiapkan akomodasi materi secara manual dengan waktu dan alat bantu yang terbatas.

EduAble AI hadir sebagai alat bantu yang memperkuat peran guru (bukan menggantikannya) melalui prinsip *human-in-the-loop*, aksesibilitas sejak desain (*WCAG 2.2 Level AA*), dan pendekatan *Universal Design for Learning* (UDL).

## 2. Tujuan Produk & Prinsip Perancangan

### 2.1 Tujuan Utama
1. Menyediakan antarmuka belajar berbasis web yang memenuhi standar aksesibilitas **WCAG 2.2 Level AA** bagi peserta didik tunanetra dan tunarungu.
2. Mengotomatisasi adaptasi materi pembelajaran (suara, deskripsi gambar, teks otomatis, ringkasan tertulis, dan penyederhanaan teks) serta jalur belajar adaptif di bawah kendali dan tinjauan guru.
3. Membantu guru dan GPK menyusun draf Program Pembelajaran Individual (PPI) serta saran akomodasi yang layak secara lebih efisien.
4. Membekali siswa dan guru dengan modul literasi AI yang aksesibel agar pemanfaatan AI berlangsung kritis, etis, dan aman.
5. Memvalidasi kelayakan teknis melalui evaluasi komputasional berbasis data sekunder (Tahap I) sebelum diuji coba secara terbatas di sekolah inklusi (Tahap II).

### 2.2 Lima Prinsip Inti Produk
1. **Aksesibilitas sejak desain:** Fitur aksesibilitas adalah inti arsitektur antarmuka, bukan tambahan (*plugin*).
2. **Guru sebagai pengambil keputusan (*human-in-the-loop*):** Seluruh hasil adaptasi AI, deskripsi gambar, rekomendasi jalur belajar, dan draf PPI berstatus usulan yang wajib ditinjau dan dapat disunting guru sebelum dipublikasikan ke siswa.
3. **Privasi dan keamanan data anak:** Pengumpulan data dibatasi seminimal mungkin (*data minimization*), terenkripsi, berbasis peran (RBAC), dan wajib menyertakan persetujuan (*consent*) orang tua atau wali.
4. **Pembelajaran sesuai profil:** Format penyajian, kecepatan, dan tingkat kesulitan menyesuaikan profil aksesibilitas serta kinerja belajar tiap siswa.
5. **AI yang dapat dipahami:** Pengguna selalu diberi tahu kapan dan bagaimana AI bekerja, disertai modul literasi AI terintegrasi.

## 3. Pengguna Target & Hak Akses (RBAC)

| Peran Pengguna | Deskripsi | Hak Akses & Aktivitas Utama |
| :--- | :--- | :--- |
| **Siswa (Pengguna Utama)** | Peserta didik tunanetra (buta total & *low vision*) dan tunarungu pada jenjang pendidikan dasar dan menengah. | Mengakses materi sesuai profil aksesibilitas, mengatur bilah aksesibilitas secara langsung, menggunakan TTS/STT/deskripsi gambar, mengerjakan latihan adaptif, bertanya pada Asisten Belajar Terbatas, dan mengikuti modul AI Literacy. |
| **Guru & GPK** | Guru kelas, guru mata pelajaran, dan Guru Pembimbing Khusus. | Mengunggah/memilih materi ajar, memicu adaptasi AI, meninjau dan menyetujui keluaran AI sebelum terbit, menyusun profil aksesibilitas siswa, membuat draf PPI dan akomodasi, serta memantau progres kelas dan individu. |
| **Orang Tua / Wali** | Orang tua atau wali sah peserta didik. | Memberikan dan mengelola persetujuan (*consent*) penggunaan data anak, berkolaborasi menyusun profil aksesibilitas siswa, dan melihat ringkasan progres belajar yang dibagikan guru. |
| **Admin Sekolah / ULD** | Pengelola sekolah atau Unit Layanan Disabilitas (ULD). | Mengelola akun pengguna, kelas, pemetaan guru-siswa, kebijakan retensi data sekolah, serta melihat rekapitulasi penggunaan tingkat sekolah. |

## 4. Alur Kerja Pengguna Utama (*End-to-End User Journey*)

Alur kerja sistem terdiri atas 6 tahapan siklus yang saling terhubung:

1. **Onboarding & Persetujuan Orang Tua:** Admin sekolah/guru mendaftarkan kelas dan akun; sistem mewajibkan perekaman persetujuan (*consent*) orang tua/wali sebelum profil siswa aktif.
2. **Penyusunan Profil Aksesibilitas:** Guru/GPK bersama orang tua memilih preferensi kebutuhan tunanetra dan/atau tunarungu (ukuran teks, kontras, suara, teks otomatis, peringatan visual, dukungan braille). Profil dapat diubah kapan saja.
3. **Pemilihan atau Pengunggahan Materi Ajar:** Guru memilih materi dari pustaka atau mengunggah dokumen/media ajar baru.
4. **Adaptasi Materi oleh AI & Tinjauan Guru:** Mesin AI menghasilkan versi adaptif (deskripsi gambar, teks otomatis, ringkasan tertulis, teks sederhana). Status awal materi adalah **Draf Menunggu Tinjauan**. Guru meninjau, menyunting bila perlu, lalu menekan **Setujui & Publikasikan**.
5. **Belajar & Latihan Adaptif:** Siswa membuka materi yang otomatis menyesuaikan profil aksesibilitasnya, memanfaatkan bilah aksesibilitas dan Asisten Belajar Terbatas, lalu mengerjakan latihan yang tingkat kesulitannya menyesuaikan kinerja siswa.
6. **Umpan Balik & Laporan Progres:** Sistem memberikan umpan balik langsung ke siswa dan menyajikan laporan progres pada dashboard guru serta ringkasan untuk orang tua. Hasil belajar menjadi masukan untuk penyesuaian profil dan rekomendasi materi berikutnya.

## 5. Kebutuhan Fungsional (*Functional Requirements*)

Seluruh kebutuhan fungsional dibagi ke dalam 11 modul fitur utama berdasarkan cakupan proposal, dengan prioritas pengembangan yang memisahkan **MVP Tahap I (P0)** dan **Pengembangan Lanjutan / Tahap II (P1/P2)**.

### 5.1 Ringkasan Matriks Fitur

| Kode | Nama Fitur | Pengguna Utama | Prioritas | Target Tahap |
| :--- | :--- | :--- | :---: | :---: |
| **F1** | Profil Aksesibilitas | Siswa, Guru/GPK, Orang Tua | P0 (Wajib) | Tahap I (MVP) |
| **F2** | Pembaca Suara (*Text-to-Speech*) | Siswa Tunanetra | P0 (Wajib) | Tahap I (MVP) |
| **F3** | Materi Ramah Pembaca Layar | Guru, Siswa Tunanetra | P0 (Wajib) | Tahap I (MVP) |
| **F4** | Deskripsi Gambar Otomatis | Guru, Siswa Tunanetra | P0 (Wajib) | Tahap I (MVP) |
| **F5** | Teks Otomatis (*Speech-to-Text*) | Siswa Tunarungu, Guru | P0 (Wajib) | Tahap I (MVP) |
| **F6** | Ringkasan Tertulis & Penyederhanaan Teks | Guru, Siswa Tunarungu | P0 (Wajib) | Tahap I (MVP) |
| **F7** | Jalur Belajar Adaptif | Siswa, Guru | P0 (Wajib) | Tahap I (MVP) |
| **F8** | Asisten Guru (PPI & Akomodasi) | Guru, GPK | P1 (Tinggi) | Tahap I Akhir / II |
| **F9** | Asisten Belajar Terbatas (*Scoped AI*) | Siswa | P1 (Tinggi) | Tahap I Akhir / II |
| **F10** | Modul *AI Literacy* | Siswa, Guru | P1 (Tinggi) | Tahap I Akhir / II |
| **F11** | Dashboard Progres & Laporan | Guru, Orang Tua, Admin | P0 (Wajib) | Tahap I (MVP) |

### 5.2 Spesifikasi Detail & *Acceptance Criteria* per Fitur

#### F1. Profil Aksesibilitas
- **Deskripsi:** Formulir pengaturan preferensi tampilan dan interaksi per peserta didik yang dikelompokkan dalam dua kategori kebutuhan (Tunanetra termasuk *low vision*, dan Tunarungu), dilengkapi slider kontrol ukuran teks dan kecepatan suara.
- **Opsi Tunanetra (*Low Vision* & Buta Total):**
  - Pembaca layar dan suara (aktif/nonaktif)
  - Kontras tinggi (*high contrast mode*)
  - Perbesar teks
  - Deskripsi gambar otomatis
  - Dukungan layar braille (struktur semantik & output kompatibel *refreshable braille display*)
- **Opsi Tunarungu:**
  - Teks otomatis (*caption*)
  - Ringkasan tertulis
  - Teks disederhanakan
  - Peringatan visual (menggantikan notifikasi/umpan balik berbasis suara)
  - Ukuran teks keterangan (*caption size*)
- **Kontrol Slider:** Ukuran teks (skala bertingkat) dan kecepatan suara (misalnya 0,75x hingga 2,0x).
- **Acceptance Criteria:**
  - Perubahan profil tersimpan di basis data dan langsung diterapkan pada halaman belajar siswa tanpa perlu login ulang.
  - Guru/GPK dan orang tua dapat menyunting profil kapan saja, dengan pencatatan waktu pembaruan terakhir.

#### F2. Pembaca Suara (*Text-to-Speech* / TTS)
- **Deskripsi:** Pemutar audio terintegrasi pada halaman belajar untuk membacakan isi materi, deskripsi gambar, dan soal latihan dalam bahasa Indonesia.
- **Acceptance Criteria:**
  - Mendukung kontrol putar (*play*), jeda (*pause*), ulang, dan pengaturan kecepatan baca sesuai profil aksesibilitas.
  - Seluruh kontrol pemutar dapat dioperasikan penuh menggunakan papan ketik (*keyboard*) dan memiliki label ARIA yang jelas.

#### F3. Materi Ramah Pembaca Layar (*Screen Reader Friendly*)
- **Deskripsi:** Penataan struktur konten materi agar terbaca akurat oleh pembaca layar (seperti NVDA, JAWS, VoiceOver) dan layar braille.
- **Acceptance Criteria:**
  - Materi menggunakan HTML semantik berurutan (`<h1>` hingga `<h3>`, `<nav>`, `<main>`, `<table>` dengan `<th scope>`).
  - Tabel, grafik, dan rumus dilengkapi teks alternatif/deskripsi struktural.
  - Urutan fokus papan ketik (*tab order*) logis dari atas ke bawah tanpa *keyboard trap*.

#### F4. Deskripsi Gambar Otomatis (*AI Image Captioning & OCR*)
- **Deskripsi:** Ketika guru mengunggah materi bergambar atau diagram, layanan AI Vision/OCR secara otomatis menghasilkan draf deskripsi teks dalam bahasa Indonesia.
- **Acceptance Criteria:**
  - Setiap gambar pada materi memiliki status deskripsi (`Draf AI` -> `Disetujui Guru`).
  - Guru dapat menyunting teks deskripsi sebelum dipublikasikan.
  - Pada halaman siswa, deskripsi ditampilkan secara jelas di bawah gambar (berlabel `Deskripsi gambar (AI)`) sekaligus disisipkan pada atribut `alt` agar terbaca pembaca layar.

#### F5. Teks Otomatis (*Speech-to-Text* / STT)
- **Deskripsi:** Transkripsi otomatis dari penjelasan lisan guru secara langsung maupun dari berkas audio/video materi ajar.
- **Acceptance Criteria:**
  - Menghasilkan teks keterangan (*caption*) bahasa Indonesia yang sinkron dengan audio/video.
  - Guru dapat mengoreksi hasil transkripsi sebelum disimpan sebagai materi permanen.
  - Ukuran teks *caption* mengikuti pengaturan profil aksesibilitas siswa tunarungu.

#### F6. Ringkasan Tertulis & Penyederhanaan Teks
- **Deskripsi:** Menggunakan model bahasa (LLM) untuk menghasilkan ringkasan tertulis dari penjelasan kelas dan opsi penyederhanaan kalimat materi tanpa mengubah makna pokok.
- **Acceptance Criteria:**
  - Guru dapat memilih untuk mengaktifkan atau menonaktifkan versi teks sederhana pada setiap materi.
  - Siswa dapat beralih antara teks asli dan `Teks Sederhana` melalui tombol pada bilah aksesibilitas (bila diaktifkan guru).
  - Keluaran AI selalu melewati status tinjauan guru sebelum tampil ke siswa.

#### F7. Jalur Belajar Adaptif (*Adaptive Learning Engine*)
- **Deskripsi:** Mesin rekomendasi yang menyesuaikan urutan materi, tingkat kesulitan, dan latihan tambahan berdasarkan profil aksesibilitas dan hasil pengerjaan siswa.
- **Acceptance Criteria:**
  - Jika siswa kesulitan pada suatu konsep (berdasarkan skor/percobaan latihan), sistem merekomendasikan latihan penguatan yang lebih sederhana.
  - Rekomendasi jalur belajar tampil di dashboard guru sebagai usulan yang dapat disetujui atau diubah (*override*) oleh guru.

#### F8. Asisten Guru (Penyusunan Draf PPI & Akomodasi)
- **Deskripsi:** Modul berbasis LLM yang membantu guru dan GPK menyusun draf Program Pembelajaran Individual (PPI) serta rekomendasi akomodasi yang layak berdasarkan profil hambatan dan progres siswa.
- **Acceptance Criteria:**
  - Menghasilkan draf terstruktur (tujuan belajar, penyesuaian materi/proses, akomodasi disarankan) yang dapat disunting langsung di editor web.
  - Draf dapat disimpan dan diekspor (misalnya cetak/PDF) setelah disetujui guru/GPK.
  - Tidak ada data identitas sensitif siswa yang dikirim ke API AI eksternal (gunakan ID anonim dan ringkasan profil fungsional saja).

#### F9. Asisten Belajar Terbatas (*Scoped AI Learning Assistant*)
- **Deskripsi:** Kolom tanya jawab AI pada halaman belajar siswa (misalnya: *"Jelaskan pecahan dengan contoh sederhana..."*) yang dibatasi ketat hanya pada konteks materi pelajaran yang sedang dibuka.
- **Acceptance Criteria:**
  - Menggunakan *system prompt* dan penapisan keluaran (*guardrails*) agar menolak atau mengarahkan kembali pertanyaan di luar konteks materi ajar.
  - Jawaban disajikan dalam format teks dan/atau suara sesuai profil aksesibilitas siswa.
  - Menyertakan label jelas bahwa jawaban dihasilkan oleh AI.

#### F10. Modul *AI Literacy*
- **Deskripsi:** Modul pembelajaran mikro yang aksesibel (mengikuti profil aksesibilitas siswa & WCAG 2.2 AA) untuk melatih pemahaman kritis terhadap AI pada tingkat memahami dan menerapkan (selaras kerangka UNESCO).
- **Cakupan Topik Awal:**
  1. Mengenal AI
  2. AI Bisa Salah
  3. Menjaga Data Pribadi
  4. Menggunakan AI secara Bertanggung Jawab
- **Acceptance Criteria:**
  - Dilengkapi kuis *pre-test* dan *post-test* singkat untuk mengukur peningkatan pemahaman.
  - Tersedia versi panduan singkat khusus guru untuk mengevaluasi kelayakan keluaran AI sebelum dipakai di kelas.

#### F11. Dashboard Progres & Laporan
- **Deskripsi:** Panel pemantauan untuk guru/GPK, ringkasan untuk orang tua, dan rekapitulasi untuk admin sekolah.
- **Komponen Utama Dashboard Guru/GPK:**
  - Navigasi samping: Beranda, Siswa, Materi Adaptif, Rencana Individual, Laporan, Pengaturan.
  - Kartu ringkasan mingguan: jumlah siswa aktif, jumlah materi diadaptasi, dan rata-rata progres kelas (%).
  - Grafik batang progres per siswa.
  - Tombol aksi cepat: `+ Buat Materi Adaptif` dan `Susun Rencana (PPI)`.
- **Acceptance Criteria:**
  - Guru dapat memilih ringkasan progres tertentu untuk dibagikan kepada akun orang tua siswa terkait.
  - Log analitik yang dipakai untuk evaluasi sistem disimpan secara anonim.

## 6. Spesifikasi Antarmuka Inti (UI/UX)

Seluruh halaman web wajib mengikuti pedoman **WCAG 2.2 Level AA** dan prinsip **UDL**:
- **Bilah Aksesibilitas Permanen (*Persistent Accessibility Toolbar*):** Selalu tersedia di bagian atas Halaman Belajar Siswa dengan tombol `A-`, `A+`, `Kontras`, `Suara`, `Teks Otomatis`, dan `Teks Sederhana`.
- **Halaman Belajar Siswa:** Menampilkan breadcrumb mata pelajaran/topik, judul materi, area baca utama, pemutar audio TTS, area gambar dengan kotak `Deskripsi gambar (AI)`, kolom `Tanya Asisten EduAble`, serta navigasi `Sebelumnya`, indikator progres, dan `Berikutnya`.
- **Navigasi Non-Visual & Non-Audio:**
  - Kontras warna teks terhadap latar minimal 4,5:1 (teks normal) dan 3:1 (teks besar/komponen UI).
  - Semua informasi penting dan notifikasi disajikan secara visual dan tertulis (tidak pernah mengandalkan suara saja untuk tunarungu, dan tidak mengandalkan warna saja untuk *low vision*).
  - Mendukung penuh navigasi papan ketik (*focus indicator* jelas, *skip-to-content link*).

## 7. Arsitektur Sistem & Rekomendasi Tech Stack

Mengacu pada rancangan 5 lapisan arsitektur dalam proposal:

| Lapisan | Teknologi yang Diusulkan | Tanggung Jawab Teknis |
| :--- | :--- | :--- |
| **Presentasi (Frontend)** | React (HTML semantik, CSS responsif, atribut ARIA), Progressive Web App (PWA) | Antarmuka aksesibel lintas perangkat, toolbar aksesibilitas, *service worker* untuk caching materi saat koneksi terbatas. |
| **Pengujian Aksesibilitas** | WCAG 2.2 Level AA, *screen reader* (NVDA/VoiceOver), pemeriksa otomatis (axe-core / Lighthouse) | Validasi kepatuhan aksesibilitas otomatis pada CI/CD dan audit manual. |
| **Layanan Aplikasi (Backend)** | REST API menggunakan Node.js (Express/NestJS) atau Python (FastAPI) | Autentikasi & RBAC, manajemen profil aksesibilitas, orkestrasi adaptasi konten, mesin adaptif, asisten PPI, dan manajemen modul AI Literacy. |
| **Layanan AI** | Model Bahasa (LLM) via API, layanan TTS & STT (bahasa Indonesia), model Vision & OCR | Penyederhanaan teks, ringkasan, draf PPI, asisten belajar terbatas, pembaca suara, transkripsi, dan deskripsi gambar. |
| **Basis Data & Penyimpanan** | PostgreSQL (relasional) + Object Storage (mis. S3-compatible / Cloud Storage) | Menyimpan data pengguna, profil, progres, PPI, berkas materi/audio/gambar, serta cache hasil adaptasi AI. |
| **Keamanan, Privasi & Guardrails** | HTTPS/TLS, enkripsi data, RBAC, *data minimization*, *output filtering*, caching kuota | Perlindungan data anak, mekanisme *consent* orang tua, *human-in-the-loop*, dan pengendalian biaya panggilan API AI. |

### 7.1 Entitas Data Inti (*High-Level Data Model*)
- `users`: `id`, `role` (`student`, `teacher`, `gpk`, `parent`, `admin`), `school_id`, `full_name`, `email`, `password_hash`, `created_at`
- `parental_consents`: `id`, `student_id`, `parent_id`, `consent_status`, `consented_at`, `retention_policy_version`
- `accessibility_profiles`: `id`, `student_id`, `visual_settings` (JSON: screen_reader, high_contrast, enlarge_text, auto_alt_text, braille_support), `hearing_settings` (JSON: auto_caption, written_summary, simplified_text, visual_alerts, caption_size), `font_scale`, `speech_rate`, `updated_by`, `updated_at`
- `materials`: `id`, `class_id`, `teacher_id`, `title`, `subject`, `original_content`, `media_urls`, `status` (`draft_ai`, `approved`, `archived`)
- `material_adaptations`: `id`, `material_id`, `adaptation_type` (`alt_text`, `caption`, `summary`, `simplified`, `tts_audio`), `ai_generated_output`, `teacher_edited_output`, `review_status` (`pending`, `approved`), `reviewed_by`, `reviewed_at`
- `learning_progress`: `id`, `student_id`, `material_id`, `completion_pct`, `quiz_score`, `recommended_next_step`, `teacher_override`, `updated_at`
- `ppi_plans`: `id`, `student_id`, `created_by`, `ai_draft`, `approved_content`, `accommodations_json`, `status`, `updated_at`
- `ai_literacy_attempts`: `id`, `user_id`, `module_id`, `pretest_score`, `posttest_score`, `completed_at`

## 8. Kebutuhan Non-Fungsional (*Non-Functional Requirements*)

1. **Aksesibilitas:** 100% halaman inti (Halaman Belajar Siswa, Profil Aksesibilitas, Dashboard Guru, Modul AI Literacy) wajib lulus audit **WCAG 2.2 Level AA** baik secara otomatis maupun manual.
2. **Privasi & Keamanan Data Anak:**
   - Wajib HTTPS dan enkripsi data saat penyimpanan (*at rest*) maupun transmisi (*in transit*).
   - Tidak mengirim nama lengkap atau data pengenal pribadi (PII) siswa dalam *prompt* ke layanan AI eksternal.
   - Persetujuan orang tua wajib tercatat sebelum pengumpulan log belajar siswa pada implementasi lapangan.
   - Log analitik untuk riset/evaluasi disimpan dalam bentuk anonim.
3. **Kinerja & Ketahanan Koneksi Terbatas:**
   - Diterapkan sebagai **Progressive Web App (PWA)** dengan mode tampilan ringan.
   - Menyimpan sementara (*local caching*) materi dan hasil adaptasi yang sudah dibuka agar tetap dapat dipelajari saat koneksi sekolah tidak stabil.
4. **Efisiensi Biaya Layanan AI:**
   - Hasil adaptasi AI (deskripsi gambar, transkripsi, ringkasan, penyederhanaan teks, audio TTS) wajib di-*cache* di basis data/object storage per materi sehingga tidak diproses ulang setiap kali siswa membuka halaman yang sama.
   - Pembatasan kuota (*rate limiting*) per pengguna/kelas pada fitur Asisten Belajar Terbatas dan Asisten Guru.

## 9. Rencana Pengembangan & Evaluasi Bertahap

Pengembangan dibagi menjadi dua tahap utama dengan satu gerbang kelayakan (*Go/No-Go Gate*):

### Tahap I: Berbasis Komputasi & MVP (Estimasi 14 Minggu)
1. **Kajian Literatur & Pengumpulan Data Sekunder (Minggu 1-3):** Seleksi regulasi, studi pendidikan inklusif, dan verifikasi lisensi dataset terbuka.
2. **Perancangan Sistem & Wireframe (Minggu 4-5):** Finalisasi arsitektur, skema basis data, kontrak API, desain UI WCAG 2.2 AA, dan pemilihan model AI.
3. **Pengembangan Prototipe Web / MVP (Minggu 6-11):** Implementasi modul inti (F1-F7, F11, serta dasar F8-F10) dengan mekanisme *human-in-the-loop* dan caching adaptasi.
4. **Evaluasi Komputasional (Minggu 12-14):** Pengujian kualitas model AI dan simulasi mesin adaptif menggunakan data sekunder sebelum melibatkan siswa nyata.

**Gerbang Kelayakan (Syarat Lanjut ke Tahap II):**

| Aspek Evaluasi Tahap I | Metrik / Instrumen | Target Awal | Kandidat Sumber Data |
| :--- | :--- | :--- | :--- |
| Teks otomatis (STT) | *Word Error Rate* (WER) | Di bawah 15% (disesuaikan baseline) | Korpus ucapan bahasa Indonesia terbuka (mis. Common Voice) |
| Deskripsi gambar | BLEU, CIDEr, & rubrik penilai | Setara/lebih baik dari baseline; minimal 80% dinilai layak | VizWiz-Captions & penilaian manual |
| Penyederhanaan teks | Rubrik penilai & indeks keterbacaan | Minimal 80% setia makna dan lebih mudah dibaca | Teks materi ajar terbuka |
| Mesin adaptif (simulasi) | Akurasi prediksi, AUC (validasi silang) | Lebih baik dari pembanding sederhana | Open University Learning Analytics Dataset (OULAD) |
| Aksesibilitas antarmuka | Pemeriksaan otomatis & manual | 100% halaman inti lulus WCAG 2.2 Level AA | Halaman inti prototipe web |

### Tahap II: Implementasi Lapangan (Estimasi 12 Minggu, setelah Gerbang Kelayakan Terpenuhi)
5. **Penjajakan Kemitraan & Perizinan (Minggu 15-17):** Kerja sama dengan sekolah inklusi, izin sekolah, persetujuan orang tua, dan telaah etika.
6. **Uji Kegunaan & Validasi Ahli (Minggu 18-20):** Validasi oleh ahli pendidikan khusus, ahli TI, dan ahli materi, serta uji kegunaan (*System Usability Scale* / SUS).
7. **Uji Coba Terbatas (Minggu 21-24):** Implementasi pada 1 hingga 2 kelas inklusi dengan pendampingan tim.
8. **Penyempurnaan & Perluasan (Minggu 25-26):** Perbaikan prototipe final berdasarkan hasil evaluasi lapangan.

**Target Keberhasilan Tahap II:**
- **Kegunaan:** Skor SUS minimal **68**.
- **Efisiensi Guru:** Waktu penyiapan materi adaptif berkurang minimal **30%** dibanding cara manual.
- **Keterlibatan Siswa:** Minimal **70%** aktivitas belajar yang ditugaskan diselesaikan.
- **Literasi AI:** Terdapat peningkatan skor dari *pre-test* ke *post-test*.
- **Kebermanfaatan:** Minimal **80%** guru, siswa, dan orang tua menyatakan platform bermanfaat.

## 10. Risiko Produk & Mitigasi Teknis

| Risiko | Dampak | Mitigasi dalam Produk |
| :--- | :--- | :--- |
| Keluaran AI tidak akurat atau bias | Materi keliru sampai ke siswa rentan | Wajib status tinjauan guru (*human-in-the-loop*), penapisan keluaran, pembatasan konteks materi pada chatbot, dan evaluasi berkala. |
| Pelanggaran privasi data anak | Kebocoran data pribadi siswa | Minimisasi data, enkripsi, RBAC, persetujuan orang tua, anonimisasi data sebelum kirim ke LLM, dan kebijakan retensi data. |
| Koneksi internet sekolah terbatas | Platform sulit diakses saat jam belajar | Arsitektur PWA, mode tampilan ringan, dan penyimpanan sementara (*cache*) materi yang telah dibuka. |
| Lonjakan biaya API AI | Operasional tidak berkelanjutan | Pengaturan kuota (*rate limit*), caching hasil adaptasi per materi agar tidak diproses berulang, dan pemilihan model yang efisien. |
| Rendahnya kesiapan pengguna | Adopsi guru dan siswa terhambat | Antarmuka sederhana konsisten, panduan penggunaan yang aksesibel, serta pelatihan dan pendampingan pada Tahap II. |

## 11. Di Luar Cakupan MVP (*Out of Scope* Tahap Awal)

Untuk menjaga fokus kualitas teknis pada Tahap I dan II, fitur berikut direncanakan pada pengembangan jangka panjang:
- Penerjemahan bahasa isyarat (SIBI dan BISINDO) secara otomatis.
- Dukungan bahasa daerah di luar bahasa Indonesia.
- Adaptasi khusus untuk ragam disabilitas selain tunanetra dan tunarungu (misalnya disabilitas motorik berat, intelektual, atau kesulitan belajar spesifik seperti disleksia).
- Aplikasi mobile native (iOS/Android) terpisah di luar PWA.
