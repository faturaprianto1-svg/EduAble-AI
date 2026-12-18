export type Topic =
  | "air"
  | "pecahan"
  | "hitung"
  | "puluhan"
  | "kupu"
  | "garis"
  | "neraca"
  | "pola"
  | "geser";
export type Frame = {
  title: string;
  caption: string;
  example?: string;
  description: string;
};
export type Lesson = {
  name: string;
  subject: string;
  grade: number;
  module: number;
  frames: Frame[];
  filmId?: string;
};

export const lessons: Record<Topic, Lesson> = {
  air: {
    name: "Siklus air",
    grade: 5,
    module: 6,
    subject: "IPAS",
    frames: [
      {
        title: "Air menguap",
        caption:
          "Panas matahari membuat sebagian air di permukaan bumi menguap.",
        description:
          "Matahari menyinari laut. Panah yang naik menunjukkan air berubah menjadi uap.",
      },
      {
        title: "Awan terbentuk",
        caption:
          "Uap air naik dan mendingin menjadi titik-titik air yang membentuk awan.",
        description:
          "Titik-titik air berkumpul menjadi awan di atas perbukitan.",
      },
      {
        title: "Hujan turun",
        caption:
          "Ketika titik-titik air menjadi berat, air jatuh sebagai hujan.",
        description: "Butiran hujan jatuh dari awan ke daratan.",
      },
      {
        title: "Air kembali ke laut",
        caption: "Air mengalir kembali ke sungai dan laut.",
        description:
          "Aliran sungai ditandai dari perbukitan menuju muara dan laut.",
      },
      {
        title: "Perjalanan berulang",
        caption: "Perjalanan ini disebut siklus air.",
        description:
          "Penguapan di laut, awan, hujan, dan sungai tampak dalam satu bentang alam.",
      },
    ],
  },
  pecahan: {
    name: "Pecahan",
    grade: 4,
    module: 3,
    subject: "Matematika",
    frames: [
      {
        title: "Mulai dari satu kue",
        caption:
          "Pecahan menunjukkan bagian dari satu benda yang dibagi sama besar.",
        description:
          "Satu kue bundar utuh berada di atas piring. Kartu di sampingnya bertuliskan satu utuh.",
      },
      {
        title: "Bagi sama besar",
        caption: "Bagi satu kue menjadi empat potong sama besar.",
        description:
          "Dua potongan melalui pusat lingkaran membagi kue menjadi empat bagian yang sama.",
      },
      {
        title: "Ambil seperempat",
        caption: "Kamu mengambil seperempat kue, ditulis 1/4.",
        description:
          "Satu dari empat potong kue bergeser keluar dari lingkaran. Kartu menunjukkan pecahan satu per empat.",
      },
      {
        title: "Baca pembilang",
        caption: "Pembilang menunjukkan bagian yang diambil.",
        description:
          "Angka satu di atas garis pecahan disorot. Satu potong kue diambil.",
      },
      {
        title: "Baca penyebut",
        caption: "Penyebut menunjukkan jumlah seluruh bagian yang sama besar.",
        description:
          "Angka empat di bawah garis pecahan disorot. Kue utuh dibagi menjadi empat bagian.",
      },
    ],
  },

  hitung: {
    name: "Menghitung apel",
    grade: 1,
    subject: "Matematika",
    module: 1,
    frames: [
      {
        title: "Hitung satu per satu",
        caption:
          "Sentuh setiap apel sekali sambil menghitung. Satu, dua, tiga.",
        description:
          "Tiga apel disorot bergantian dan diberi angka satu, dua, tiga.",
      },
      {
        title: "Tambahkan dua apel",
        caption:
          "Dua apel lagi masuk ke keranjang. Lanjutkan hitungan dari tiga. Empat, lima.",
        description: "Dua apel baru bergerak ke baris yang berisi tiga apel.",
      },
      {
        title: "Berapa semuanya?",
        caption:
          "Ada lima apel. Angka terakhir yang kita ucapkan menunjukkan jumlah semuanya.",
        description:
          "Kelima apel diberi nomor. Angka lima muncul di bawah keranjang.",
      },
    ],
  },
  puluhan: {
    name: "Puluhan dan satuan",
    grade: 2,
    subject: "Matematika",
    module: 1,
    frames: [
      {
        title: "Buat kelompok sepuluh",
        caption:
          "Sepuluh kubus satuan dapat disusun menjadi satu batang puluhan.",
        description:
          "Sepuluh kubus kecil merapat menjadi satu batang yang terdiri dari sepuluh bagian.",
      },
      {
        title: "Hitung dua puluhan",
        caption: "Dua batang puluhan berisi dua puluh kubus satuan.",
        description:
          "Dua batang yang masing-masing berisi sepuluh kubus berjejer.",
      },
      {
        title: "Baca bilangan 24",
        caption:
          "Tambahkan empat kubus satuan. Dua puluhan dan empat satuan membentuk dua puluh empat.",
        description:
          "Dua batang puluhan dan empat kubus satuan ditampilkan bersama bilangan 24.",
      },
    ],
  },
  kupu: {
    name: "Daur hidup kupu-kupu",
    grade: 3,
    subject: "IPAS",
    module: 2,
    frames: [
      {
        title: "Telur di daun",
        caption: "Kupu-kupu betina meletakkan telur pada daun tumbuhan.",
        description: "Tampak tiga telur kecil di permukaan daun.",
      },
      {
        title: "Larva tumbuh",
        caption: "Telur menetas menjadi ulat. Ulat makan daun dan tumbuh.",
        description: "Ulat bersegmen merayap ke tepi daun.",
      },
      {
        title: "Menjadi kepompong",
        caption:
          "Ulat berubah menjadi kepompong. Di dalamnya, tubuh kupu-kupu dewasa berkembang.",
        description: "Kepompong menggantung di bawah ranting.",
      },
      {
        title: "Kupu-kupu dewasa",
        caption:
          "Kupu-kupu keluar dan membentangkan sayapnya. Setelah dewasa, daur hidup dapat berulang.",
        description: "Seekor kupu-kupu membuka sayap dan terbang dari ranting.",
      },
    ],
  },
  garis: {
    name: "Melangkah di garis bilangan",
    grade: 6,
    subject: "Matematika",
    module: 1,
    frames: [
      {
        title: "Temukan titik awal",
        caption:
          "Mulai di negatif dua. Letaknya dua satuan di sebelah kiri nol.",
        description: "Penanda berada pada negatif dua di garis bilangan.",
      },
      {
        title: "Tambah tiga satuan",
        caption:
          "Untuk menambah tiga, bergeraklah tiga langkah ke kanan dari negatif dua.",
        description:
          "Penanda melompat dari negatif dua melalui negatif satu dan nol hingga positif satu.",
      },
      {
        title: "Baca hasilnya",
        caption:
          "Penanda berhenti di satu. Negatif dua ditambah tiga sama dengan satu.",
        description:
          "Lintasan tiga langkah berakhir pada satu. Persamaan ditampilkan di bawah garis.",
      },
    ],
  },
  neraca: {
    name: "Persamaan pada neraca",
    grade: 7,
    subject: "Matematika",
    module: 1,
    frames: [
      {
        title: "Dua sisi seimbang",
        caption:
          "Satu kotak misteri dan dua keping seimbang dengan lima keping. Berapa nilai kotaknya?",
        description:
          "Neraca horizontal memuat satu kotak bertanda x dan dua keping di kiri serta lima keping di kanan.",
      },
      {
        title: "Kurangi kedua sisi",
        caption:
          "Ambil dua keping dari masing-masing sisi. Karena keduanya dikurangi sama banyak, neraca tetap seimbang.",
        description:
          "Dua keping dari setiap piring naik dan menghilang bersama.",
      },
      {
        title: "Temukan nilai kotak",
        caption:
          "Kotak itu seimbang dengan tiga keping. Jadi, nilai x adalah tiga.",
        description:
          "Kotak x berhadapan dengan tiga keping pada neraca seimbang.",
      },
    ],
  },
  pola: {
    name: "Pola batang persegi",
    grade: 8,
    subject: "Matematika",
    module: 1,
    frames: [
      {
        title: "Mulai dari satu persegi",
        caption: "Empat batang membentuk satu persegi. Hitung keempat sisinya.",
        description: "Empat batang berwarna membentuk satu bingkai persegi.",
      },
      {
        title: "Berbagi satu sisi",
        caption:
          "Persegi kedua memakai satu sisi persegi pertama. Kita hanya perlu tiga batang baru, sehingga jumlahnya tujuh.",
        description:
          "Tiga batang baru melengkapi persegi kedua di sebelah persegi pertama.",
      },
      {
        title: "Lanjutkan polanya",
        caption:
          "Setiap persegi berikutnya menambah tiga batang. Tiga persegi memakai sepuluh batang, dan empat persegi memakai tiga belas.",
        description:
          "Pola bertambah menjadi empat persegi yang berbagi sisi dengan total tiga belas batang.",
      },
    ],
  },
  geser: {
    name: "Translasi segitiga",
    grade: 9,
    subject: "Matematika",
    module: 5,
    frames: [
      {
        title: "Tentukan titik awal",
        caption:
          "Perhatikan segitiga. Titik A berada pada koordinat satu, satu.",
        description:
          "Segitiga pada bidang koordinat memiliki titik A di satu koma satu.",
      },
      {
        title: "Geser semua titik",
        caption:
          "Geser setiap titik tiga satuan ke kanan dan dua satuan ke atas. Bentuk dan ukuran segitiga tetap sama.",
        description:
          "Segitiga berpindah tiga petak ke kanan dan dua petak ke atas. Bayangan posisi awal masih terlihat.",
      },
      {
        title: "Baca koordinat baru",
        caption:
          "Titik A berpindah dari satu, satu ke empat, tiga. Perpindahan yang sama berlaku untuk kedua titik lainnya.",
        description:
          "Titik awal A dan titik akhir A aksen ditandai pada kisi koordinat.",
      },
    ],
  },
};

export function lessonTopic(
  title: string,
  topic: string,
  activity?: string,
  grade?: number,
  moduleNumber?: number,
  subjectKey?: string,
): Topic | null {
  if (activity && activity !== "module") return null;
  if (grade && moduleNumber && subjectKey) {
    const entry = (Object.entries(lessons) as [Topic, Lesson][]).find(
      ([, l]) =>
        l.grade === Number(grade) &&
        l.module === Number(moduleNumber) &&
        l.subject.toLowerCase() === subjectKey.toLowerCase(),
    );
    if (entry) return entry[0];
  }
  const subject = [title, topic].join(" ").toLocaleLowerCase("id");
  if (/\b(?:siklus|daur)\s+(?:air|hidrologi)\b/.test(subject)) return "air";
  if (/\bpecahan\b/.test(subject)) return "pecahan";
  return null;
}

export const canonicalLessons: Record<Topic, [string, string]> = {
  hitung: ["Membilang Benda 1 sampai 10", "c6463bb0"],
  puluhan: ["Bilangan 1 sampai 100 dan Nilai Tempat", "c492fc1d"],
  kupu: ["Siklus Hidup Makhluk Hidup", "57f51fac"],
  pecahan: ["Mengenal Pecahan Sederhana", "51678ea7"],
  air: ["Perjalanan Setetes Air", "4c956532"],
  garis: ["Bilangan Bulat dan Garis Bilangan", "8ef7f497"],
  neraca: ["Persamaan Linear Satu Variabel (PLSV)", "acc6bc04"],
  pola: ["Pola Bilangan dan Barisan Suku", "1986b7a5"],
  geser: [
    "Transformasi Geometri: Translasi, Refleksi, Rotasi, Dilatasi",
    "d0c7650e",
  ],
};
