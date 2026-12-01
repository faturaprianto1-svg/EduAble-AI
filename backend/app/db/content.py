LESSONS = [
    # ===================== JENJANG SD =====================
    dict(
        title="Mengenal Pecahan Sederhana",
        subject="SD · Matematika",
        topic="Pecahan",
        original_content=(
            "Pecahan menunjukkan bagian dari satu benda yang dibagi sama besar. "
            "Bayangkan sebuah kue yang dipotong menjadi empat bagian sama besar. "
            "Satu potong disebut seperempat.\n\n"
            "Pada pecahan 1/4, angka satu adalah pembilang. Pembilang menunjukkan bagian yang diambil. "
            "Angka empat adalah penyebut. Penyebut menunjukkan jumlah seluruh bagian yang sama besar."
        ),
        image="/pecahan.png",
        adaptations={
            "alt_text": "Lingkaran dibagi menjadi empat bagian sama besar. Satu bagian berwarna ungu dan tiga bagian berpola titik.",
            "summary": "Pecahan menyatakan bagian dari keseluruhan. Pembilang menyatakan banyak bagian yang dipilih. Penyebut menyatakan jumlah seluruh bagian yang sama besar.",
            "simplified": "Bagi satu kue menjadi empat potong sama besar. Ambil satu potong. Kamu mengambil seperempat kue, ditulis 1/4.",
            "caption": "Satu kue dibagi empat sama besar. Satu potong bernilai seperempat.",
        },
        questions=[
            [
                "Setengah kue berarti berapa dari dua bagian sama besar?",
                ["Satu bagian", "Dua bagian", "Tiga bagian"],
                0,
            ],
            ["Pada 1/4, berapakah penyebutnya?", ["Satu", "Empat", "Lima"], 1],
            [
                "Dua dari empat bagian sama besar setara dengan …",
                ["Seperempat", "Satu utuh", "Setengah"],
                2,
            ],
        ],
        foundation_question=[
            "Satu potong dari dua bagian kue sama besar disebut …",
            ["Setengah", "Satu utuh"],
            0,
        ],
    ),
    dict(
        title="Perjalanan Setetes Air",
        subject="SD · IPA",
        topic="Siklus Air",
        original_content=(
            "Panas matahari membuat sebagian air di permukaan bumi menguap. "
            "Uap air naik dan mendingin menjadi titik-titik air yang membentuk awan.\n\n"
            "Ketika titik-titik air menjadi berat, air jatuh sebagai hujan. "
            "Air mengalir kembali ke sungai dan laut. Perjalanan ini disebut siklus air."
        ),
        image="/air.png",
        adaptations={
            "alt_text": "Diagram tiga tahap siklus air. Air menguap dari laut, membentuk awan, lalu turun sebagai hujan.",
            "summary": "Siklus air terdiri dari penguapan, pengembunan, dan hujan. Air kembali ke sungai dan laut.",
            "simplified": "Matahari memanaskan air. Air menguap dan naik. Uap menjadi awan. Air turun sebagai hujan.",
            "caption": "Panas matahari membuat air menguap. Uap mendingin membentuk awan, lalu turun sebagai hujan.",
        },
        questions=[
            ["Apa yang memanaskan air di laut?", ["Bulan", "Matahari", "Awan"], 1],
            ["Uap yang mendingin membentuk …", ["Pasir", "Batu", "Titik air"], 2],
            [
                "Apa yang terjadi setelah awan dipenuhi titik air berat?",
                ["Hujan", "Penguapan", "Angin berhenti"],
                0,
            ],
        ],
        foundation_question=[
            "Dari mana hujan turun?",
            ["Awan", "Tanah"],
            0,
        ],
    ),
    dict(
        title="Bagian Tumbuhan dan Fotosintesis",
        subject="SD · IPA",
        topic="Tumbuhan",
        original_content=(
            "Tumbuhan memiliki bagian penting seperti akar, batang, dan daun. "
            "Akar menyerap air dan mineral dari dalam tanah, lalu batang menyalurkannya ke seluruh bagian tumbuhan.\n\n"
            "Di daun terjadi fotosintesis, yaitu proses tumbuhan membuat makanan sendiri dengan bantuan cahaya matahari, air, dan karbon dioksida. "
            "Hasil fotosintesis adalah makanan untuk tumbuhan dan oksigen yang kita hirup."
        ),
        image="/fotosintesis.png",
        adaptations={
            "alt_text": "Diagram tumbuhan dengan matahari menyinari daun hijau, panah air naik dari akar melalui batang, serta panah oksigen keluar dari daun.",
            "summary": "Akar menyerap air, batang menyalurkan air, dan daun melakukan fotosintesis dengan cahaya matahari untuk menghasilkan makanan dan oksigen.",
            "simplified": "Akar menyerap air dari tanah. Batang membawa air ke daun. Daun memakai cahaya matahari untuk membuat makanan dan oksigen.",
            "caption": "Akar menyerap air dari tanah lalu dikirim ke daun. Dengan cahaya matahari, daun membuat makanan dan menghasilkan oksigen.",
        },
        questions=[
            [
                "Bagian tumbuhan yang menyerap air dari tanah adalah …",
                ["Akar", "Bunga", "Buah"],
                0,
            ],
            [
                "Di bagian manakah proses fotosintesis utama terjadi?",
                ["Akar", "Daun", "Biji"],
                1,
            ],
            [
                "Gas yang dihasilkan tumbuhan saat fotosintesis dan kita hirup adalah …",
                ["Oksigen", "Asap", "Nitrogen"],
                0,
            ],
        ],
        foundation_question=[
            "Apa yang membantu daun membuat makanan saat fotosintesis?",
            ["Cahaya matahari", "Batu kerikil"],
            0,
        ],
    ),
    dict(
        title="Menentukan Ide Pokok Paragraf",
        subject="SD · Bahasa Indonesia",
        topic="Membaca Pemahaman",
        original_content=(
            "Setiap paragraf yang baik memiliki satu gagasan utama yang disebut ide pokok. "
            "Ide pokok biasanya terdapat di dalam kalimat utama, baik di awal maupun di akhir paragraf.\n\n"
            "Kalimat lain di dalam paragraf disebut kalimat penjelas. "
            "Kalimat penjelas berfungsi memberi contoh, alasan, atau rincian untuk mendukung ide pokok."
        ),
        image="/ide-pokok.png",
        adaptations={
            "alt_text": "Bagan struktur paragraf dengan kotak atas bertuliskan Kalimat Utama atau Ide Pokok, dihubungkan panah ke tiga kotak Kalimat Penjelas di bawahnya.",
            "summary": "Ide pokok adalah gagasan utama paragraf yang berada di kalimat utama, sedangkan kalimat penjelas memberikan rincian pendukung.",
            "simplified": "Setiap paragraf punya satu ide pokok. Ide pokok ada di kalimat utama. Kalimat lain hanya menjelaskan ide pokok itu.",
            "caption": "Ide pokok adalah gagasan utama dalam satu paragraf. Kalimat penjelas membantu merinci atau memberi contoh dari ide pokok.",
        },
        questions=[
            [
                "Gagasan utama dalam sebuah paragraf disebut …",
                ["Ide pokok", "Judul buku", "Tanda baca"],
                0,
            ],
            [
                "Di mana kalimat utama biasanya ditemukan?",
                ["Hanya di tengah paragraf", "Di awal atau akhir paragraf", "Di daftar isi"],
                1,
            ],
            [
                "Apa fungsi kalimat penjelas?",
                ["Menghapus ide pokok", "Mengganti topik cerita", "Mendukung dan merinci ide pokok"],
                2,
            ],
        ],
        foundation_question=[
            "Berapa jumlah ide pokok utama dalam satu paragraf?",
            ["Satu ide pokok", "Lima ide pokok"],
            0,
        ],
    ),
    dict(
        title="Keliling dan Luas Bangun Datar",
        subject="SD · Matematika",
        topic="Geometri Dasar",
        original_content=(
            "Keliling bangun datar adalah jumlah panjang seluruh sisi yang mengelilingi bangun tersebut. "
            "Pada persegi dengan panjang sisi 4 cm, kelilingnya adalah 4 × 4 = 16 cm.\n\n"
            "Luas bangun datar menunjukkan besar daerah di dalam bangun. "
            "Luas persegi panjang dihitung dengan mengalikan panjang dan lebar (p × l). Misalnya, panjang 6 cm dan lebar 3 cm memiliki luas 18 cm²."
        ),
        image="/bangun-datar.png",
        adaptations={
            "alt_text": "Dua bangun datar: persegi bersisi 4 cm dengan rumus keliling 4 kali sisi, dan persegi panjang 6 cm kali 3 cm dengan rumus luas panjang kali lebar.",
            "summary": "Keliling adalah jumlah panjang semua sisi luar, sedangkan luas adalah besar daerah di dalam bangun datar.",
            "simplified": "Keliling berarti menjumlahkan semua sisi luar. Luas berarti menghitung besar bagian dalam dengan mengalikan panjang dan lebar.",
            "caption": "Keliling dihitung dengan menjumlahkan semua sisi luar bangun. Luas persegi panjang dihitung dengan mengalikan panjang dan lebar.",
        },
        questions=[
            [
                "Keliling persegi dengan panjang sisi 5 cm adalah …",
                ["10 cm", "20 cm", "25 cm"],
                1,
            ],
            [
                "Luas persegi panjang dengan panjang 6 cm dan lebar 3 cm adalah …",
                ["9 cm²", "18 cm²", "12 cm²"],
                1,
            ],
            [
                "Apa arti keliling pada bangun datar?",
                ["Jumlah panjang semua sisi luar", "Berat benda", "Tinggi ruangan"],
                0,
            ],
        ],
        foundation_question=[
            "Rumus luas persegi panjang adalah …",
            ["Panjang × lebar", "Panjang + lebar"],
            0,
        ],
    ),
    # ===================== JENJANG SMP =====================
    dict(
        title="Persamaan Linear Satu Variabel (PLSV)",
        subject="SMP · Matematika",
        topic="Aljabar",
        original_content=(
            "Persamaan linear satu variabel adalah kalimat terbuka yang dihubungkan tanda sama dengan (=) dan hanya memiliki satu variabel berpangkat satu, misalnya 2x + 4 = 10.\n\n"
            "Untuk mencari nilai x, lakukan operasi yang sama pada kedua ruas agar tetap seimbang. "
            "Kurangi kedua ruas dengan 4 sehingga 2x = 6, lalu bagi kedua ruas dengan 2 untuk memperoleh x = 3."
        ),
        image="/plsv.png",
        adaptations={
            "alt_text": "Diagram timbangan seimbang yang menunjukkan langkah penyelesaian persamaan 2x ditambah 4 sama dengan 10, menjadi 2x sama dengan 6, lalu x sama dengan 3.",
            "summary": "PLSV memiliki satu variabel berpangkat satu. Penyelesaiannya dilakukan dengan menjaga keseimbangan operasi pada ruas kiri dan ruas kanan.",
            "simplified": "Persamaan 2x + 4 = 10 seperti timbangan seimbang. Kurangi kedua sisi dengan 4 jadi 2x = 6. Bagi kedua sisi dengan 2 jadi x = 3.",
            "caption": "Persamaan linear satu variabel diselesaikan dengan menjaga kedua ruas tetap seimbang. Dari dua x tambah empat sama dengan sepuluh, kita peroleh x sama dengan tiga.",
        },
        questions=[
            [
                "Nilai x yang memenuhi persamaan 2x + 4 = 10 adalah …",
                ["2", "3", "6"],
                1,
            ],
            [
                "Manakah yang termasuk persamaan linear satu variabel?",
                ["x + 5 = 12", "x² + 2 = 6", "x + y = 8"],
                0,
            ],
            [
                "Jika 3x = 15, maka nilai x adalah …",
                ["3", "5", "12"],
                1,
            ],
        ],
        foundation_question=[
            "Pada persamaan x + 3 = 7, berapakah nilai x?",
            ["4", "10"],
            0,
        ],
    ),
    dict(
        title="Struktur dan Fungsi Sel Makhluk Hidup",
        subject="SMP · IPA",
        topic="Biologi Sel",
        original_content=(
            "Sel adalah unit struktural dan fungsional terkecil penyusun tubuh makhluk hidup. "
            "Setiap sel memiliki tiga bagian utama: membran sel yang mengatur keluar-masuk zat, sitoplasma sebagai tempat organel bekerja, dan inti sel (nukleus) sebagai pusat pengendali kegiatan sel.\n\n"
            "Di dalam sitoplasma terdapat mitokondria yang menghasilkan energi bagi sel. "
            "Pada sel tumbuhan, terdapat pula dinding sel dan kloroplas untuk fotosintesis."
        ),
        image="/sel.png",
        adaptations={
            "alt_text": "Diagram penampang sel dengan label Membran Sel di tepi luar, Sitoplasma di bagian tengah, Inti Sel di pusat, dan Mitokondria sebagai penghasil energi.",
            "summary": "Sel terdiri atas membran sel, sitoplasma, dan inti sel. Mitokondria menghasilkan energi, sedangkan sel tumbuhan memiliki tambahan dinding sel dan kloroplas.",
            "simplified": "Sel adalah bagian terkecil makhluk hidup. Membran sel menjaga keluar masuk zat. Inti sel mengatur kerja sel. Mitokondria membuat energi.",
            "caption": "Sel adalah bagian terkecil penyusun makhluk hidup. Inti sel mengatur seluruh aktivitas sel, sedangkan mitokondria menghasilkan energi.",
        },
        questions=[
            [
                "Bagian sel yang berfungsi sebagai pusat pengendali seluruh kegiatan sel adalah …",
                ["Inti sel (nukleus)", "Dinding sel", "Vakuola"],
                0,
            ],
            [
                "Organel sel yang berperan menghasilkan energi adalah …",
                ["Kloroplas", "Mitokondria", "Membran sel"],
                1,
            ],
            [
                "Bagian yang hanya dimiliki sel tumbuhan untuk fotosintesis adalah …",
                ["Kloroplas", "Sitoplasma", "Inti sel"],
                0,
            ],
        ],
        foundation_question=[
            "Bagian luar yang mengatur keluar-masuk zat pada sel disebut …",
            ["Membran sel", "Tulang sel"],
            0,
        ],
    ),
    dict(
        title="Gerak, Gaya, dan Hukum Newton",
        subject="SMP · IPA",
        topic="Fisika Mekanika",
        original_content=(
            "Gaya adalah tarikan atau dorongan yang dapat mengubah kecepatan, arah, atau bentuk suatu benda. "
            "Hukum I Newton menyatakan benda cenderung mempertahankan keadaannya (diam atau bergerak lurus beraturan) jika resultan gaya sama dengan nol.\n\n"
            "Hukum II Newton dirumuskan F = m × a, artinya percepatan benda sebanding dengan gaya dan berbanding terbalik dengan massanya. "
            "Hukum III Newton menjelaskan bahwa setiap gaya aksi selalu menimbulkan gaya reaksi yang sama besar dan berlawanan arah."
        ),
        image="/hukum-newton.png",
        adaptations={
            "alt_text": "Diagram kotak bermassa m didorong panah gaya F ke kanan sehingga bergerak dengan percepatan a, disertai rumus F sama dengan m kali a.",
            "summary": "Hukum I Newton membahas kelembaman, Hukum II Newton menyatakan F = m × a, dan Hukum III Newton menyatakan gaya aksi sama besar serta berlawanan arah dengan reaksi.",
            "simplified": "Gaya adalah dorongan atau tarikan. Makin besar gaya dorong, makin cepat benda bergerak. Rumusnya F = m × a.",
            "caption": "Gaya adalah dorongan atau tarikan pada benda. Menurut Hukum Kedua Newton, besar gaya sama dengan massa dikali percepatan.",
        },
        questions=[
            [
                "Benda bermassa 2 kg diberi percepatan 3 m/s². Besar gaya (F) yang bekerja adalah …",
                ["5 N", "6 N", "1,5 N"],
                1,
            ],
            [
                "Sifat benda untuk mempertahankan keadaan diam atau geraknya disebut …",
                ["Kelembaman (inersia)", "Penguapan", "Pemuaian"],
                0,
            ],
            [
                "Saat kaki mendorong lantai ke belakang ketika berjalan, lantai mendorong kaki ke depan. Ini contoh …",
                ["Hukum I Newton", "Hukum II Newton", "Hukum III Newton"],
                2,
            ],
        ],
        foundation_question=[
            "Tarikan atau dorongan pada suatu benda disebut …",
            ["Gaya", "Suhu"],
            0,
        ],
    ),
    dict(
        title="Struktur Teks Berita (5W+1H)",
        subject="SMP · Bahasa Indonesia",
        topic="Teks Berita",
        original_content=(
            "Teks berita menyampaikan peristiwa faktual dan aktual kepada pembaca atau pendengar secara objektif. "
            "Berita yang lengkap memuat unsur ADIKSIMBA atau 5W+1H: Apa, Di mana, Kapan, Siapa, Mengapa, dan Bagaimana.\n\n"
            "Struktur teks berita disusun seperti piramida terbalik: bagian kepala berita (teras) memuat informasi paling penting, tubuh berita menjelaskan rincian peristiwa, dan ekor berita berisi informasi tambahan."
        ),
        image="/teks-berita.png",
        adaptations={
            "alt_text": "Diagram piramida terbalik teks berita: bagian paling atas lebar bertuliskan Kepala Berita 5W+1H, tengah Tubuh Berita, dan bawah sempit Ekor Berita.",
            "summary": "Teks berita bersifat faktual dengan unsur 5W+1H (ADIKSIMBA) dan disusun dengan pola piramida terbalik: kepala, tubuh, dan ekor berita.",
            "simplified": "Berita menceritakan kejadian nyata. Bagian paling atas berisi info terpenting 5W+1H. Bagian tengah dan bawah berisi rincian tambahan.",
            "caption": "Teks berita disusun seperti piramida terbalik. Informasi paling penting berupa lima W dan satu H diletakkan di bagian kepala berita.",
        },
        questions=[
            [
                "Bagian teks berita yang memuat informasi paling penting adalah …",
                ["Ekor berita", "Kepala berita (teras)", "Daftar pustaka"],
                1,
            ],
            [
                "Unsur 'Kapan' dalam berita menjelaskan tentang …",
                ["Waktu terjadinya peristiwa", "Nama pelaku", "Alasan peristiwa"],
                0,
            ],
            [
                "Mengapa teks berita harus bersifat faktual?",
                ["Agar panjang", "Karena berdasarkan kejadian nyata", "Agar seperti dongeng"],
                1,
            ],
        ],
        foundation_question=[
            "Susunan teks berita dari informasi paling penting ke tambahan disebut pola …",
            ["Piramida terbalik", "Lingkaran penuh"],
            0,
        ],
    ),
    dict(
        title="Interaksi Sosial dan Lembaga Sosial",
        subject="SMP · IPS",
        topic="Sosiologi Dasar",
        original_content=(
            "Interaksi sosial adalah hubungan timbal balik antara individu dengan individu, individu dengan kelompok, maupun antarkelompok. "
            "Interaksi sosial terjadi jika memenuhi dua syarat utama, yaitu kontak sosial dan komunikasi.\n\n"
            "Untuk mengatur kehidupan bersama agar tertib, masyarakat membentuk lembaga sosial, seperti lembaga keluarga, lembaga pendidikan, dan lembaga ekonomi."
        ),
        image="/interaksi-sosial.png",
        adaptations={
            "alt_text": "Bagan interaksi sosial: Kontak Sosial dan Komunikasi bergabung membentuk Interaksi Sosial, lalu bercabang ke Lembaga Keluarga, Pendidikan, dan Ekonomi.",
            "summary": "Interaksi sosial memerlukan kontak sosial dan komunikasi, serta melahirkan lembaga sosial seperti keluarga, pendidikan, dan ekonomi untuk menjaga ketertiban.",
            "simplified": "Interaksi sosial adalah hubungan saling membalas antarmanusia. Syaratnya ada kontak sosial dan komunikasi. Contoh lembaga sosial adalah keluarga dan sekolah.",
            "caption": "Interaksi sosial membutuhkan kontak sosial dan komunikasi. Untuk menjaga ketertiban masyarakat, terbentuk lembaga keluarga, pendidikan, dan ekonomi.",
        },
        questions=[
            [
                "Dua syarat utama terjadinya interaksi sosial adalah …",
                ["Kontak sosial dan komunikasi", "Uang dan gedung", "Hujan dan angin"],
                0,
            ],
            [
                "Sekolah merupakan contoh dari lembaga …",
                ["Lembaga ekonomi", "Lembaga pendidikan", "Lembaga politik"],
                1,
            ],
            [
                "Diskusi antara guru dan murid di kelas termasuk contoh interaksi …",
                ["Individu dengan kelompok", "Benda mati", "Tanpa komunikasi"],
                0,
            ],
        ],
        foundation_question=[
            "Lembaga sosial pertama yang dikenal anak sejak lahir adalah …",
            ["Lembaga keluarga", "Lembaga perbankan"],
            0,
        ],
    ),
]

MODULES = [
    [
        "Mengenal AI",
        "AI mempelajari pola dari contoh. Pembaca suara menggunakan pola untuk mengubah tulisan menjadi bunyi. Guru membantu memilih hasil yang tepat untuk belajar.",
        ["Manakah contoh AI?", "Pembaca suara", "Penggaris", 0],
        ["Apa yang dipelajari AI dari contoh?", "Pola", "Keinginan semua orang", 0],
    ],
    [
        "AI Bisa Salah",
        "AI bisa memberi jawaban yang terdengar yakin meskipun keliru. Periksa jawaban dengan buku pelajaran atau tanyakan kepada guru.",
        ["Apakah jawaban AI selalu benar?", "Ya", "Tidak", 1],
        [
            "Apa tindakanmu jika hasil AI meragukan?",
            "Periksa bersama guru",
            "Langsung bagikan",
            0,
        ],
    ],
    [
        "Menjaga Data Pribadi",
        "Gunakan nama samaran dalam contoh. Simpan alamat rumah, kata sandi, nomor telepon, dan foto identitas untuk dirimu.",
        ["Mana yang perlu dirahasiakan?", "Judul materi", "Alamat rumah", 1],
        [
            "Apa yang aman ditulis dalam pertanyaan belajar?",
            "Kata sandi",
            "Contoh pecahan",
            1,
        ],
    ],
    [
        "Menggunakan AI secara Bertanggung Jawab",
        "Gunakan AI untuk mendapat penjelasan. Kerjakan latihan dengan pemahamanmu sendiri dan sebutkan bantuan AI saat menggunakannya.",
        [
            "Bagaimana memakai AI saat belajar?",
            "Salin semua jawaban",
            "Minta penjelasan",
            1,
        ],
        [
            "Sesudah dibantu AI, apa yang kamu lakukan?",
            "Jelaskan dengan kata sendiri",
            "Klaim karya orang lain",
            0,
        ],
    ],
]
