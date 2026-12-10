// Topic-aware motion-graphic motifs for the generated lesson video.
// Every motif is drawn around (0,0) inside roughly a 340x300 box and animates with `t` (seconds).

export type MotifId =
  | "garuda"
  | "sila1"
  | "sila2"
  | "sila3"
  | "sila4"
  | "sila5"
  | "bendera"
  | "peta"
  | "tanaman"
  | "air"
  | "tatasurya"
  | "tubuh"
  | "hewan"
  | "lab"
  | "angka"
  | "geometri"
  | "pecahan"
  | "timbangan"
  | "garisbilangan"
  | "huruf"
  | "english"
  | "musik"
  | "tari"
  | "teater"
  | "seni"
  | "prakarya"
  | "komputer"
  | "uang"
  | "sejarah"
  | "kitab"
  | "masjid"
  | "olahraga"
  | "bumi"
  | "energi"
  | "rumah"
  | "waktu"
  | "makanan";

export type VideoTheme = {
  bg: [string, string];
  accent: string;
  soft: string;
};

const RULES: Array<[MotifId, RegExp]> = [
  ["sila1", /sila pertama|sila ke-?1|sila 1|bintang bersudut lima|ketuhanan yang maha esa/],
  ["sila2", /sila kedua|sila ke-?2|sila 2|rantai emas|kemanusiaan yang adil/],
  ["sila3", /sila ketiga|sila ke-?3|sila 3|pohon beringin|persatuan indonesia/],
  ["sila4", /sila keempat|sila ke-?4|sila 4|kepala banteng|kerakyatan yang dipimpin|musyawarah/],
  ["sila5", /sila kelima|sila ke-?5|sila 5|padi dan kapas|keadilan sosial/],
  ["garuda", /pancasila|garuda|lambang negara|bhinneka|dasar negara/],
  ["bendera", /bendera|merah putih|kemerdekaan|proklamasi|upacara|nasionalis|pahlawan|cinta tanah air|lagu kebangsaan|indonesia raya|uud|undang-undang/],
  ["masjid", /salat|sholat|wudu|wudhu|masjid|ramadan|puasa|zakat|haji|adzan|azan|thaharah|ibadah/],
  ["kitab", /agama|\bdoa\b|\biman\b|akhlak|al-qur|alquran|hijaiyah|surah|ayat|\bnabi\b|rasul|tuhan|kitab|alkitab|injil|weda|tripitaka|budi pekerti|syukur|kebajikan|asmaulhusna/],
  ["sejarah", /sejarah|kerajaan|candi|prasejarah|penjajah|kolonial|zaman|peninggalan|masa lalu|hindu-buddha|purbakala/],
  ["tatasurya", /tata surya|matahari|bulan purnama|planet|bintang|galaksi|antariksa|gerhana|astronomi/],
  ["bumi", /\bbumi\b|lapisan bumi|gempa|gunung|iklim|globe|rotasi bumi|revolusi bumi|cuaca|musim/],
  ["air", /siklus air|daur air|hujan|awan|sungai|\blaut\b|penguapan|banjir|kondensasi|perjalanan setetes air/],
  ["tanaman", /tumbuhan|tanaman|fotosintesis|\bdaun\b|\bakar\b|batang|bunga|\bbiji\b|hutan|ekosistem|pertanian|kebun|budidaya/],
  ["hewan", /hewan|binatang|kupu|serangga|metamorfosis|siklus hidup|makhluk hidup|habitat|rantai makanan|\bikan\b|burung|vertebrata/],
  ["lab", /eksperimen|percobaan|laboratorium|mikroskop|zat kimia|campuran|larutan|asam|basa|atom|molekul|reaksi kimia|metode ilmiah|pengukuran sains/],
  ["tubuh", /organ tubuh|jantung|peredaran darah|pernapasan|\bparu|pencernaan|rangka manusia|otot|pancaindra|\bsel\b|reproduksi|pubertas|tulang/],
  ["makanan", /makanan|\bgizi|nutrisi|vitamin|sayur|buah|pola makan|pengolahan pangan|bazar makanan|jajanan|kuliner|resep|serealia|umbi/],
  ["energi", /energi|listrik|cahaya|panas|suhu|kalor|\bgaya\b|magnet|bunyi|getaran|gelombang|wujud benda|rangkaian listrik/],
  ["komputer", /informatika|komputer|koding|\bkode\b|algoritma|pemrograman|program|kecerdasan artifisial|\bai\b|data digital|internet|jaringan|teknologi|digital|robot|berpikir komputasional|sensor/],
  ["uang", /\buang\b|ekonomi|jual beli|pasar|harga|untung|rugi|koperasi|tabungan|produksi|konsumsi|kewirausahaan|kembalian|diskon|pajak|hpp|bazar/],
  ["rumah", /keluarga|aturan di rumah|masyarakat|gotong royong|tetangga|lingkungan sosial|norma|kerja sama|toleransi|keberagaman|\bsuku\b|hak dan kewajiban|warga/],
  ["peta", /\bpeta\b|pulau|nusantara|wilayah|provinsi|kepulauan|geografi|benua|samudra|\bletak\b|mata angin|kompas|kenampakan alam/],
  ["tari", /\btari\b|tarian|koreografi|penari|gerak tari|selendang|wiraga|wirama|wirasa|pola lantai/],
  ["teater", /teater|drama|panggung|pantomim|peran tokoh|aktor|naskah drama|monolog|improvisasi|ekspresi wajah/],
  ["musik", /musik|\blagu\b|\bnada\b|irama|ritme|alat musik|bernyanyi|vokal|paduan suara|tempo|melodi|harmoni|not balok|not angka/],
  ["seni", /seni rupa|melukis|lukisan|menggambar|warna primer|sketsa|patung|batik|ornamen|komposisi rupa|ekspresi rupa|tekstur/],
  ["prakarya", /prakarya|kerajinan|kriya|rekayasa|anyaman|origami|daur ulang|bahan limbah|miniatur|produk kreatif|kemasan/],
  ["olahraga", /olahraga|pjok|jasmani|\bbola\b|\blari\b|lompat|senam|renang|kebugaran|atletik|lokomotor|nonlokomotor|manipulatif|pemanasan|pencak silat/],
  ["waktu", /satuan waktu|\bjam\b|menit|detik|kalender|durasi/],
  ["pecahan", /pecahan|persen|desimal|perbandingan|rasio|proporsi|skala/],
  ["timbangan", /persamaan|neraca|timbang|\bberat\b|massa|setara|seimbang|aljabar|variabel|pertidaksamaan|plsv/],
  ["garisbilangan", /bilangan bulat|garis bilangan|negatif|positif|urutan bilangan/],
  ["geometri", /bangun datar|bangun ruang|segitiga|persegi|lingkaran|sudut|\bluas\b|keliling|volume|kubus|balok|geometri|simetri|transformasi|translasi|refleksi|rotasi|dilatasi|koordinat|pythagoras/],
  ["angka", /bilangan|angka|hitung|membilang|penjumlahan|pengurangan|perkalian|pembagian|\bpola\b|barisan|statistika|\bdata\b|diagram|peluang|\bkpk\b|\bfpb\b|faktor|kelipatan|nilai tempat/],
  ["english", /english|bahasa inggris|vocabulary|grammar|greeting|introduce|sentence|verb|noun|adjective|pronoun|tense|dialogue|reading text|asking|telling/],
  ["huruf", /bahasa indonesia|huruf|\bkata\b|kalimat|membaca|menulis|cerita|puisi|\bteks\b|paragraf|dongeng|pantun|kosakata|ejaan|tanda baca|pidato|laporan/],
];

export function subjectMotif(subject: string): MotifId {
  const s = subject.toLowerCase();
  if (/pancasila|kewarganegaraan|ppkn/.test(s)) return "garuda";
  if (/agama|budi pekerti/.test(s)) return "kitab";
  if (/tari/.test(s)) return "tari";
  if (/teater|drama/.test(s)) return "teater";
  if (/musik/.test(s)) return "musik";
  if (/seni|rupa/.test(s)) return "seni";
  if (/prakarya|pengolahan/.test(s)) return /pengolahan/.test(s) ? "makanan" : /budidaya/.test(s) ? "tanaman" : "prakarya";
  if (/pjok|jasmani|olahraga/.test(s)) return "olahraga";
  if (/inggris|english/.test(s)) return "english";
  if (/bahasa/.test(s)) return "huruf";
  if (/informatika|koding|kecerdasan/.test(s)) return "komputer";
  if (/matematika/.test(s)) return "angka";
  if (/ips|sosial/.test(s)) return "peta";
  if (/ipa|ipas|sains|alam/.test(s)) return "lab";
  return "kitab";
}

function scoreMotifs(text: string, weight: number, scores: Map<MotifId, number>) {
  const low = ` ${text.toLowerCase()} `;
  for (const [id, re] of RULES) {
    if (re.test(low)) {
      scores.set(id, (scores.get(id) || 0) + weight);
    }
  }
}

export function matchMotif(text: string, subjectHint = ""): MotifId | null {
  const scores = new Map<MotifId, number>();
  scoreMotifs(text, 4, scores);
  if (subjectHint) {
    const base = subjectMotif(subjectHint);
    if (scores.has(base)) {
      scores.set(base, (scores.get(base) || 0) + 3);
    }
  }
  let best: MotifId | null = null;
  let bestScore = 0;
  for (const [id, sc] of scores) {
    if (sc > bestScore) {
      bestScore = sc;
      best = id;
    }
  }
  return best;
}

export function pickLessonMotif(name: string, subject: string, framesText: string): MotifId {
  const scores = new Map<MotifId, number>();
  // Specific topic title wins decisively; subject anchors general modules; frames add light cues
  scoreMotifs(name, 12, scores);
  const subjBase = subjectMotif(subject);
  scores.set(subjBase, (scores.get(subjBase) || 0) + 6);
  scoreMotifs(framesText, 2, scores);

  let best: MotifId = subjBase;
  let bestScore = -1;
  for (const [id, sc] of scores) {
    if (sc > bestScore) {
      bestScore = sc;
      best = id;
    }
  }
  return best;
}

const THEMES: Record<string, VideoTheme> = {
  civic: { bg: ["#4d1414", "#a8381f"], accent: "#ffcf5a", soft: "#ffe9c2" },
  nature: { bg: ["#0d4434", "#2c8c66"], accent: "#ffe28a", soft: "#dff5e6" },
  space: { bg: ["#120f36", "#3b2d7a"], accent: "#ffd36b", soft: "#e4defc" },
  math: { bg: ["#1a3566", "#3d6cc2"], accent: "#ffcf5a", soft: "#dde8fb" },
  language: { bg: ["#43245f", "#8a4fb0"], accent: "#ffd77d", soft: "#efe2fa" },
  arts: { bg: ["#6e2450", "#d1576f"], accent: "#ffe08a", soft: "#fde3ea" },
  social: { bg: ["#4f330f", "#b0782b"], accent: "#fff0b3", soft: "#fbeed6" },
  tech: { bg: ["#0b2533", "#136f80"], accent: "#7ef0c6", soft: "#d9f6f0" },
};

export function themeFor(motif: MotifId): VideoTheme {
  switch (motif) {
    case "garuda":
    case "sila1":
    case "sila2":
    case "sila3":
    case "sila4":
    case "sila5":
    case "bendera":
    case "sejarah":
      return THEMES.civic;
    case "tanaman":
    case "hewan":
    case "air":
    case "makanan":
    case "tubuh":
    case "masjid":
      return THEMES.nature;
    case "tatasurya":
    case "bumi":
    case "energi":
    case "lab":
      return THEMES.space;
    case "angka":
    case "geometri":
    case "pecahan":
    case "timbangan":
    case "garisbilangan":
    case "waktu":
      return THEMES.math;
    case "huruf":
    case "english":
    case "kitab":
      return THEMES.language;
    case "musik":
    case "tari":
    case "teater":
    case "seni":
    case "olahraga":
      return THEMES.arts;
    case "komputer":
      return THEMES.tech;
    case "prakarya":
    default:
      return THEMES.social;
  }
}

type C = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
const HEAD = '"Bricolage Grotesque", sans-serif';
const BODY = '"Atkinson Hyperlegible Next Variable", sans-serif';

function dot(c: C, x: number, y: number, r: number, fill: string) {
  c.beginPath();
  c.arc(x, y, Math.max(0.1, r), 0, TAU);
  c.fillStyle = fill;
  c.fill();
}
function oval(c: C, x: number, y: number, rx: number, ry: number, rot: number, fill: string, line?: string, lw = 2) {
  c.beginPath();
  c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, TAU);
  c.fillStyle = fill;
  c.fill();
  if (line) {
    c.strokeStyle = line;
    c.lineWidth = lw;
    c.stroke();
  }
}
function box(c: C, x: number, y: number, w: number, h: number, r: number, fill: string, line?: string, lw = 2) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fillStyle = fill;
  c.fill();
  if (line) {
    c.strokeStyle = line;
    c.lineWidth = lw;
    c.stroke();
  }
}
function shape(c: C, pts: Array<[number, number]>, fill: string, line?: string, lw = 2) {
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  if (line) {
    c.strokeStyle = line;
    c.lineWidth = lw;
    c.stroke();
  }
}
function starPath(c: C, x: number, y: number, ro: number, ri: number, n = 5, rot = -Math.PI / 2) {
  c.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 ? ri : ro;
    const a = rot + (i * Math.PI) / n;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    if (i) c.lineTo(px, py);
    else c.moveTo(px, py);
  }
  c.closePath();
}
function label(c: C, text: string, x: number, y: number, size: number, color: string, weight = 700, font = HEAD) {
  c.font = `${weight} ${size}px ${font}`;
  c.fillStyle = color;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(text, x, y);
}
function note(c: C, x: number, y: number, color: string) {
  oval(c, x, y, 11, 8, -0.4, color);
  c.fillStyle = color;
  c.fillRect(x + 8, y - 44, 3.5, 44);
}
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

function garuda(c: C, t: number) {
  const flap = Math.sin(t * 2.2) * 0.06;
  const gold1 = "#f6c84f";
  const gold2 = "#c98a1b";
  const dark = "#6d420a";
  for (const s of [-1, 1]) {
    c.save();
    c.translate(s * 30, -28);
    c.scale(s, 1);
    c.rotate(-flap);
    for (let i = 0; i < 8; i++) {
      const a = -1.15 + i * 0.2;
      const len = 158 - i * 9;
      c.save();
      c.rotate(a);
      const g = c.createLinearGradient(0, 0, len, 0);
      g.addColorStop(0, gold2);
      g.addColorStop(1, gold1);
      oval(c, len / 2, 0, len / 2, 12, 0, "", undefined);
      c.fillStyle = g;
      c.fill();
      c.strokeStyle = dark;
      c.lineWidth = 1.4;
      c.stroke();
      c.restore();
    }
    c.restore();
  }
  for (let i = 0; i < 5; i++) {
    const a = Math.PI / 2 - 0.42 + i * 0.21;
    c.save();
    c.translate(0, 62);
    c.rotate(a);
    oval(c, 34, 0, 36, 10, 0, i % 2 ? gold1 : gold2, dark, 1.3);
    c.restore();
  }
  oval(c, 0, 18, 44, 66, 0, gold2, dark, 2);
  // crest + head looking right
  for (let i = 0; i < 3; i++) oval(c, -10 - i * 6, -92 + i * 7, 16, 6, 0.5 + i * 0.25, gold2, dark, 1.2);
  dot(c, 8, -80, 25, gold1);
  c.strokeStyle = dark;
  c.lineWidth = 2;
  c.stroke();
  shape(c, [[28, -86], [50, -77], [28, -69]], "#e8a317", dark, 1.6);
  dot(c, 15, -84, 3.6, "#24160a");
  // shield
  c.save();
  c.translate(0, 12);
  c.beginPath();
  c.moveTo(-48, -42);
  c.lineTo(48, -42);
  c.lineTo(48, 8);
  c.quadraticCurveTo(48, 50, 0, 62);
  c.quadraticCurveTo(-48, 50, -48, 8);
  c.closePath();
  c.save();
  c.clip();
  c.fillStyle = "#fffdf6";
  c.fillRect(-50, -44, 100, 110);
  c.fillStyle = "#c81e1e";
  c.fillRect(-50, -44, 50, 48);
  c.fillRect(0, 4, 50, 62);
  c.restore();
  c.strokeStyle = "#1b1206";
  c.lineWidth = 4;
  c.stroke();
  c.fillStyle = "#1b1206";
  c.fillRect(-48, 2, 96, 5);
  // banteng (top-left)
  dot(c, -26, -22, 9, "#1b1b1b");
  c.strokeStyle = "#1b1b1b";
  c.lineWidth = 3;
  c.beginPath();
  c.arc(-26, -28, 12, Math.PI * 1.05, Math.PI * 1.95);
  c.stroke();
  // beringin (top-right)
  c.fillStyle = "#6b3f1d";
  c.fillRect(24, -16, 4, 14);
  dot(c, 26, -26, 10, "#2f7a3a");
  dot(c, 18, -21, 7, "#2f7a3a");
  dot(c, 34, -21, 7, "#2f7a3a");
  // padi & kapas (bottom-left)
  c.strokeStyle = "#3d7a2a";
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(-30, 46);
  c.quadraticCurveTo(-34, 28, -28, 14);
  c.stroke();
  for (let i = 0; i < 5; i++) oval(c, -30 + (i % 2 ? 4 : -4), 18 + i * 5, 3.4, 2.2, 0.6, "#e0a91b");
  dot(c, -14, 22, 4.5, "#ffffff");
  c.strokeStyle = "#7a7a7a";
  c.lineWidth = 1;
  c.stroke();
  dot(c, -14, 34, 4.5, "#ffffff");
  c.stroke();
  // rantai (bottom-right)
  c.strokeStyle = "#e7b416";
  c.lineWidth = 2.4;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    c.beginPath();
    if (i % 2) c.arc(24 + Math.cos(a) * 12, 28 + Math.sin(a) * 12, 3.6, 0, TAU);
    else c.rect(24 + Math.cos(a) * 12 - 3, 28 + Math.sin(a) * 12 - 3, 6, 6);
    c.stroke();
  }
  // center star shield
  box(c, -15, -22, 30, 30, 6, "#151515", "#f6c84f", 1.5);
  starPath(c, 0, -7, 10, 4.2);
  c.fillStyle = "#f6c84f";
  c.fill();
  c.restore();
  // talons + ribbon
  oval(c, -20, 88, 9, 6, 0, gold2, dark, 1.4);
  oval(c, 20, 88, 9, 6, 0, gold2, dark, 1.4);
  c.beginPath();
  c.moveTo(-118, 92);
  c.quadraticCurveTo(0, 122, 118, 92);
  c.lineTo(112, 116);
  c.quadraticCurveTo(0, 146, -112, 116);
  c.closePath();
  c.fillStyle = "#fffdf6";
  c.fill();
  c.strokeStyle = dark;
  c.lineWidth = 2;
  c.stroke();
  label(c, "BHINNEKA TUNGGAL IKA", 0, 116, 14, "#3a2306");
}

function bendera(c: C, t: number) {
  box(c, -118, -132, 9, 272, 4, "#e8e2d6", "#9a8f80", 1.5);
  dot(c, -113.5, -136, 8, "#f6c84f");
  const x0 = -109;
  const w = 230;
  const h = 128;
  for (let x = 0; x < w; x += 5) {
    const amp = (x / w) * 10;
    const off = Math.sin(t * 3.2 - x * 0.04) * amp;
    c.fillStyle = "#d62828";
    c.fillRect(x0 + x, -126 + off, 5.6, h / 2);
    c.fillStyle = "#fbfaf4";
    c.fillRect(x0 + x, -126 + off + h / 2, 5.6, h / 2);
  }
  c.strokeStyle = "rgba(0,0,0,0.12)";
  c.lineWidth = 1;
  c.strokeRect(x0, -126, w, h);
  oval(c, -100, 140, 90, 14, 0, "rgba(0,0,0,0.18)");
  for (let i = 0; i < 3; i++) {
    const tw = 0.5 + 0.5 * Math.sin(t * 3 + i * 2);
    starPath(c, 60 + i * 38, 40 + (i % 2) * 30, 9 * tw + 4, 4 * tw + 2);
    c.fillStyle = "#ffe08a";
    c.fill();
  }
}

function peta(c: C, t: number) {
  box(c, -172, -112, 344, 224, 26, "#5fb3d9", "#2f7fa6", 3);
  c.strokeStyle = "rgba(255,255,255,0.35)";
  c.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    c.beginPath();
    for (let x = -160; x <= 160; x += 8) {
      const y = -80 + i * 52 + Math.sin(x * 0.05 + t * 1.6 + i) * 3;
      if (x === -160) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.stroke();
  }
  const land = "#62b862";
  const edge = "#2f7a3a";
  oval(c, -118, -30, 52, 14, 0.62, land, edge);
  oval(c, -36, 34, 54, 10, 0.07, land, edge);
  oval(c, -16, -38, 38, 31, 0, land, edge);
  oval(c, 52, -40, 26, 7, 0.2, land, edge);
  oval(c, 46, -18, 7, 22, 0.1, land, edge);
  oval(c, 60, -8, 18, 6, -0.4, land, edge);
  oval(c, 128, 2, 44, 18, 0.12, land, edge);
  [[22, 46], [42, 49], [62, 50], [82, 48]].forEach(([x, y]) => oval(c, x, y, 9, 4, 0, land, edge, 1.4));
  c.setLineDash([7, 7]);
  c.lineDashOffset = -t * 30;
  c.strokeStyle = "#fff7d6";
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(-118, -30);
  c.quadraticCurveTo(-40, -90, 52, -40);
  c.quadraticCurveTo(100, -20, 128, 2);
  c.stroke();
  c.setLineDash([]);
  const bob = Math.abs(Math.sin(t * 3)) * 12;
  c.save();
  c.translate(-36, 22 - bob);
  c.beginPath();
  c.moveTo(0, 0);
  c.bezierCurveTo(-16, -18, -14, -36, 0, -36);
  c.bezierCurveTo(14, -36, 16, -18, 0, 0);
  c.fillStyle = "#e23d3d";
  c.fill();
  dot(c, 0, -24, 5, "#fff");
  c.restore();
  // compass
  c.save();
  c.translate(132, -76);
  dot(c, 0, 0, 22, "#fffdf6");
  c.rotate(Math.sin(t) * 0.2);
  shape(c, [[0, -18], [5, 0], [0, 18], [-5, 0]], "#c81e1e");
  c.restore();
  label(c, "U", 132, -106, 12, "#fffdf6");
}

function tanaman(c: C, t: number) {
  const grow = clamp01(t / 1.6);
  c.save();
  c.translate(110, -100);
  c.rotate(t * 0.4);
  for (let i = 0; i < 10; i++) {
    c.rotate(TAU / 10);
    box(c, 34, -3, 18, 6, 3, "#ffd34d");
  }
  c.restore();
  dot(c, 110, -100, 28, "#ffc21a");
  shape(c, [[-52, 70], [52, 70], [40, 136], [-40, 136]], "#c8693a", "#7c3a1a", 2.5);
  box(c, -60, 60, 120, 16, 6, "#d97c48", "#7c3a1a", 2.5);
  const top = 60 - 170 * grow;
  c.strokeStyle = "#2f8a3c";
  c.lineWidth = 7;
  c.beginPath();
  c.moveTo(0, 60);
  c.quadraticCurveTo(-14, (60 + top) / 2, 0, top);
  c.stroke();
  for (let i = 0; i < 4; i++) {
    const p = clamp01(grow * 4 - i);
    if (p <= 0) continue;
    const y = 40 - i * 40;
    const s = i % 2 ? 1 : -1;
    const sway = Math.sin(t * 2 + i) * 0.08;
    c.save();
    c.translate(0, y);
    c.rotate(s * (0.6 + sway));
    oval(c, s * 26 * p, 0, 28 * p, 11 * p, 0, i % 2 ? "#4fb35a" : "#3a9a47", "#22662c", 1.5);
    c.restore();
  }
  if (grow >= 1) {
    for (let i = 0; i < 5; i++) dot(c, Math.cos((i / 5) * TAU) * 14, top + Math.sin((i / 5) * TAU) * 14, 9, "#ff8fb1");
    dot(c, 0, top, 7, "#ffd34d");
  }
  const f = (t * 0.6) % 1;
  c.globalAlpha = 1 - f;
  label(c, "O\u2082", -110 + Math.sin(t * 2) * 8, 40 - f * 120, 22, "#ffffff");
  c.globalAlpha = f;
  label(c, "CO\u2082", -160 + f * 80, -60, 18, "#e6fff0", 700, BODY);
  c.globalAlpha = 1;
}

function air(c: C, t: number) {
  dot(c, 120, -96, 26, "#ffc21a");
  for (const [x, y, r] of [[-90, -88, 30], [-56, -104, 38], [-16, -90, 30], [-56, -76, 30]] as const) dot(c, x, y, r, "#f4f7fb");
  c.strokeStyle = "#8fd3ff";
  c.lineWidth = 3.5;
  c.lineCap = "round";
  for (let i = 0; i < 9; i++) {
    const x = -100 + (i % 5) * 22 + (i > 4 ? 11 : 0);
    const y = -50 + ((t * 140 + i * 37) % 110);
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x - 3, y + 12);
    c.stroke();
  }
  c.beginPath();
  c.moveTo(-170, 80);
  for (let x = -170; x <= 170; x += 6) c.lineTo(x, 80 + Math.sin(x * 0.05 + t * 2.4) * 6);
  c.lineTo(170, 140);
  c.lineTo(-170, 140);
  c.closePath();
  c.fillStyle = "#2f8fd1";
  c.fill();
  c.strokeStyle = "rgba(255,255,255,0.8)";
  c.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    const p = (t * 0.5 + i / 3) % 1;
    c.globalAlpha = 1 - p;
    c.beginPath();
    const x = 60 + i * 30;
    for (let k = 0; k < 20; k++) {
      const y = 70 - p * 110 - k * 2;
      const xx = x + Math.sin(k * 0.6 + t * 3) * 5;
      if (k) c.lineTo(xx, y);
      else c.moveTo(xx, y);
    }
    c.stroke();
  }
  c.globalAlpha = 1;
}

function tatasurya(c: C, t: number) {
  const g = c.createRadialGradient(0, 0, 4, 0, 0, 70);
  g.addColorStop(0, "#fff6c2");
  g.addColorStop(0.45, "#ffc21a");
  g.addColorStop(1, "rgba(255,160,0,0)");
  c.fillStyle = g;
  c.beginPath();
  c.arc(0, 0, 70, 0, TAU);
  c.fill();
  dot(c, 0, 0, 34, "#ffb703");
  const planets: Array<[number, number, number, string]> = [
    [62, 1.6, 7, "#c9b79c"],
    [92, 1.1, 10, "#f2a65a"],
    [126, 0.8, 12, "#4f9dde"],
    [162, 0.55, 9, "#e0603b"],
  ];
  c.strokeStyle = "rgba(255,255,255,0.22)";
  c.lineWidth = 1.5;
  for (const [r, sp, size, col] of planets) {
    c.beginPath();
    c.ellipse(0, 0, r, r * 0.55, 0, 0, TAU);
    c.stroke();
    const a = t * sp + r;
    dot(c, Math.cos(a) * r, Math.sin(a) * r * 0.55, size, col);
  }
  for (let i = 0; i < 14; i++) {
    const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 2 + i));
    dot(c, Math.cos(i * 2.4) * 170, Math.sin(i * 1.7) * 120, 1.8 * tw + 0.6, "#ffffff");
  }
}

function heartPath(c: C) {
  c.beginPath();
  c.moveTo(0, 30);
  c.bezierCurveTo(-62, -10, -40, -72, 0, -40);
  c.bezierCurveTo(40, -72, 62, -10, 0, 30);
  c.closePath();
}
function tubuh(c: C, t: number) {
  const beat = Math.pow(Math.max(0, Math.sin(t * 5.5)), 6);
  c.save();
  c.translate(0, -20);
  c.scale(1.9 + beat * 0.18, 1.9 + beat * 0.18);
  heartPath(c);
  c.fillStyle = "#e23d4f";
  c.fill();
  c.strokeStyle = "#8f1525";
  c.lineWidth = 1.6;
  c.stroke();
  oval(c, -16, -30, 8, 5, -0.6, "rgba(255,255,255,0.45)");
  c.restore();
  box(c, -160, 96, 320, 48, 12, "rgba(0,0,0,0.25)");
  c.strokeStyle = "#7ef0a0";
  c.lineWidth = 3;
  c.beginPath();
  const shift = (t * 120) % 80;
  for (let x = -150; x <= 150; x += 2) {
    const k = (((x + shift) % 80) + 80) % 80;
    const y = 120 + (k > 30 && k < 36 ? -22 : k >= 36 && k < 40 ? 14 : 0);
    if (x === -150) c.moveTo(x, y);
    else c.lineTo(x, y);
  }
  c.stroke();
}

function hewan(c: C, t: number) {
  for (let i = 0; i < 3; i++) {
    const x = -110 + i * 110;
    c.strokeStyle = "#2f8a3c";
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(x, 140);
    c.lineTo(x, 90);
    c.stroke();
    for (let k = 0; k < 5; k++) dot(c, x + Math.cos((k / 5) * TAU) * 10, 84 + Math.sin((k / 5) * TAU) * 10, 8, ["#ff8fb1", "#ffd34d", "#a78bfa"][i]);
    dot(c, x, 84, 6, "#fff3b0");
  }
  const fx = Math.sin(t * 0.9) * 60;
  const fy = -30 + Math.sin(t * 1.7) * 18;
  const flap = 0.3 + 0.7 * Math.abs(Math.cos(t * 6));
  c.save();
  c.translate(fx, fy);
  c.rotate(Math.sin(t * 0.9) * 0.15);
  for (const s of [-1, 1]) {
    c.save();
    c.scale(s * flap, 1);
    oval(c, 40, -24, 44, 32, -0.3, "#ff9f1c", "#7a3e00", 2);
    oval(c, 30, 26, 28, 22, 0.3, "#9b5de5", "#3e1f6b", 2);
    dot(c, 48, -28, 9, "#fff3d6");
    dot(c, 32, 26, 6, "#fde2ff");
    c.restore();
  }
  oval(c, 0, 0, 7, 40, 0, "#2b1d14");
  c.strokeStyle = "#2b1d14";
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(-2, -38);
  c.quadraticCurveTo(-12, -60, -20, -62);
  c.moveTo(2, -38);
  c.quadraticCurveTo(12, -60, 20, -62);
  c.stroke();
  c.restore();
}

function angka(c: C, t: number) {
  const items = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];
  const cols = ["#ff8a5b", "#ffd166", "#6bd49b", "#6cb4ff", "#c79bff"];
  items.forEach((d, i) => {
    const a = (i / items.length) * TAU + t * 0.35;
    const r = 120 + Math.sin(t * 1.5 + i) * 10;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r * 0.7;
    dot(c, x, y, 24, cols[i % cols.length]);
    label(c, d, x, y + 1, 26, "#1f2440");
  });
  const pulse = 1 + Math.sin(t * 3) * 0.05;
  c.save();
  c.scale(pulse, pulse);
  box(c, -78, -42, 156, 84, 22, "#fffdf6", "#1f2440", 3);
  label(c, "1 + 2 = 3", 0, 2, 30, "#1f2440");
  c.restore();
}

function geometri(c: C, t: number) {
  c.strokeStyle = "rgba(255,255,255,0.14)";
  c.lineWidth = 1;
  for (let x = -170; x <= 170; x += 26) {
    c.beginPath();
    c.moveTo(x, -130);
    c.lineTo(x, 130);
    c.stroke();
  }
  for (let y = -130; y <= 130; y += 26) {
    c.beginPath();
    c.moveTo(-170, y);
    c.lineTo(170, y);
    c.stroke();
  }
  c.save();
  c.translate(-95, 10);
  c.rotate(t * 0.6);
  shape(c, [[0, -56], [50, 34], [-50, 34]], "#ffb38a", "#7a2f12", 3);
  c.restore();
  c.save();
  c.translate(30, -50);
  c.rotate(-t * 0.5);
  box(c, -38, -38, 76, 76, 6, "#9fd8ff", "#1b4e7a", 3);
  c.restore();
  const r = 42 + Math.sin(t * 2) * 4;
  dot(c, 105, 50, r, "#b8f0c8");
  c.strokeStyle = "#1c5a32";
  c.lineWidth = 3;
  c.stroke();
  c.setLineDash([5, 5]);
  c.beginPath();
  c.moveTo(105, 50);
  c.lineTo(105 + r * Math.cos(t), 50 + r * Math.sin(t));
  c.stroke();
  c.setLineDash([]);
  label(c, "r", 105 + (r / 2) * Math.cos(t) + 8, 50 + (r / 2) * Math.sin(t) - 8, 16, "#1c5a32");
}

function pecahan(c: C, t: number) {
  const out = (Math.sin(t * 1.6) + 1) * 0.5 * 26;
  const cols = ["#ff8a5b", "#ffd166", "#6bd49b", "#6cb4ff"];
  for (let i = 0; i < 4; i++) {
    const a0 = -Math.PI / 2 + (i * TAU) / 4;
    const mid = a0 + TAU / 8;
    const off = i === 0 ? out : 0;
    c.save();
    c.translate(Math.cos(mid) * off, Math.sin(mid) * off);
    c.beginPath();
    c.moveTo(0, 0);
    c.arc(0, 0, 110, a0, a0 + TAU / 4);
    c.closePath();
    c.fillStyle = cols[i];
    c.fill();
    c.strokeStyle = "#fffdf6";
    c.lineWidth = 4;
    c.stroke();
    c.restore();
  }
  box(c, 92, -112, 74, 92, 16, "#fffdf6", "#1f2440", 3);
  label(c, "1", 129, -86, 30, "#1f2440");
  c.fillStyle = "#1f2440";
  c.fillRect(108, -68, 42, 3.5);
  label(c, "4", 129, -45, 30, "#1f2440");
}

function timbangan(c: C, t: number) {
  const tilt = Math.sin(t * 1.3) * 0.12;
  shape(c, [[0, -40], [36, 120], [-36, 120]], "#3f6fc4", "#0f2d5c", 3);
  box(c, -90, 116, 180, 16, 8, "#5c4a3a");
  c.save();
  c.translate(0, -44);
  c.rotate(tilt);
  box(c, -150, -6, 300, 12, 6, "#ffcf5a", "#7a5600", 2);
  for (const s of [-1, 1]) {
    c.save();
    c.translate(s * 140, 0);
    c.rotate(-tilt);
    c.strokeStyle = "#fffdf6";
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(-34, 70);
    c.moveTo(0, 0);
    c.lineTo(34, 70);
    c.stroke();
    c.beginPath();
    c.ellipse(0, 72, 46, 12, 0, 0, Math.PI);
    c.fillStyle = "#e9eef8";
    c.fill();
    if (s < 0) {
      box(c, -32, 40, 30, 30, 5, "#2a8f6a", "#0f4d36", 2);
      label(c, "x", -17, 55, 20, "#ffffff");
      dot(c, 14, 62, 9, "#ffcf5a");
      dot(c, 14, 46, 9, "#ffcf5a");
    } else {
      for (let i = 0; i < 5; i++) dot(c, -28 + i * 14, 62, 8, "#ffcf5a");
    }
    c.restore();
  }
  c.restore();
  box(c, -70, -138, 140, 50, 14, "#fffdf6", "#0f2d5c", 2.5);
  label(c, "x + 2 = 5", 0, -112, 22, "#0f2d5c");
}

function garisbilangan(c: C, t: number) {
  c.strokeStyle = "#fffdf6";
  c.lineWidth = 4;
  c.beginPath();
  c.moveTo(-170, 60);
  c.lineTo(170, 60);
  c.stroke();
  for (let n = -5; n <= 5; n++) {
    const x = n * 30;
    c.beginPath();
    c.moveTo(x, 50);
    c.lineTo(x, 70);
    c.stroke();
    label(c, String(n), x, 94, 18, n < 0 ? "#ffb4b4" : n > 0 ? "#b8f0c8" : "#ffffff");
  }
  const cyc = (t * 1.4) % 6;
  const step = Math.floor(cyc);
  const f = cyc - step;
  const x = (-3 + step + f) * 30;
  const y = 30 - Math.sin(f * Math.PI) * 60;
  oval(c, x, 54, 18, 5, 0, "rgba(0,0,0,0.2)");
  oval(c, x, y, 20, 16, 0, "#55c26b", "#1c5a32", 2);
  dot(c, x - 7, y - 12, 6, "#ffffff");
  dot(c, x + 7, y - 12, 6, "#ffffff");
  dot(c, x - 6, y - 12, 2.6, "#111");
  dot(c, x + 8, y - 12, 2.6, "#111");
}

function huruf(c: C, t: number) {
  shape(c, [[-150, 40], [0, 60], [0, 130], [-150, 110]], "#fffdf6", "#5a3d7a", 3);
  shape(c, [[150, 40], [0, 60], [0, 130], [150, 110]], "#f4ecff", "#5a3d7a", 3);
  c.strokeStyle = "rgba(90,61,122,0.35)";
  c.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    c.beginPath();
    c.moveTo(-130, 70 + i * 14);
    c.lineTo(-20, 84 + i * 14);
    c.moveTo(130, 70 + i * 14);
    c.lineTo(20, 84 + i * 14);
    c.stroke();
  }
  const letters = ["A", "b", "C", "d", "E", "?"];
  const cols = ["#ffd166", "#ff8a5b", "#6bd49b", "#6cb4ff", "#ffb3d9", "#ffffff"];
  letters.forEach((l, i) => {
    const p = (t * 0.45 + i / letters.length) % 1;
    const a = -Math.PI / 2 + (i - 2.5) * 0.35;
    const x = Math.cos(a) * p * 170;
    const y = 50 + Math.sin(a) * p * 190;
    c.globalAlpha = Math.sin(p * Math.PI);
    label(c, l, x, y, 30 + p * 26, cols[i]);
  });
  c.globalAlpha = 1;
}

function musik(c: C, t: number) {
  c.strokeStyle = "rgba(255,255,255,0.7)";
  c.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    c.beginPath();
    for (let x = -170; x <= 170; x += 6) {
      const y = -30 + i * 16 + Math.sin(x * 0.02 + t * 1.8) * 8;
      if (x === -170) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.stroke();
  }
  const cols = ["#ffe08a", "#ffffff", "#ffd1dc", "#c8f7dc", "#ffe08a"];
  for (let i = 0; i < 5; i++) {
    const x = -130 + i * 64;
    const hop = Math.abs(Math.sin(t * 3 + i * 0.8)) * 26;
    note(c, x, 30 - i * 9 - hop, cols[i]);
  }
  const bars = 9;
  for (let i = 0; i < bars; i++) {
    const h = 14 + Math.abs(Math.sin(t * 4 + i * 0.7)) * 46;
    box(c, -110 + i * 26, 130 - h, 16, h, 6, i % 2 ? "#ffe08a" : "#ffd1dc");
  }
}

function seni(c: C, t: number) {
  c.save();
  c.rotate(-0.12);
  oval(c, 0, 20, 150, 104, 0, "#f5deb3", "#8a5a2b", 3);
  dot(c, 70, 60, 20, "rgba(0,0,0,0.35)");
  const paints = ["#e63946", "#ffb703", "#2a9d8f", "#3a86ff", "#9b5de5", "#fb5607"];
  paints.forEach((p, i) => {
    const a = Math.PI * 1.05 + i * 0.32;
    dot(c, Math.cos(a) * 100, 20 + Math.sin(a) * 66, 17 + Math.sin(t * 3 + i) * 2, p);
  });
  c.restore();
  const prog = (t * 0.35) % 1.2;
  c.lineWidth = 9;
  c.lineCap = "round";
  for (let k = 0; k < 40 * Math.min(1, prog); k++) {
    const x1 = -120 + k * 6;
    const x2 = x1 + 6;
    const y1 = -90 + Math.sin(k * 0.3) * 24;
    const y2 = -90 + Math.sin((k + 1) * 0.3) * 24;
    c.strokeStyle = `hsl(${(k * 9 + t * 40) % 360} 85% 62%)`;
    c.beginPath();
    c.moveTo(x1, y1);
    c.lineTo(x2, y2);
    c.stroke();
  }
}

function komputer(c: C, t: number) {
  box(c, -150, -120, 300, 190, 16, "#1d2733", "#7ef0c6", 3);
  box(c, -136, -106, 272, 162, 8, "#0c141c");
  const lines = Math.floor((t * 3) % 10);
  const widths = [180, 120, 220, 90, 160, 200, 110, 150];
  const cols = ["#7ef0c6", "#ffd166", "#7aa2ff", "#ff8fb1"];
  for (let i = 0; i < Math.min(lines, 7); i++) {
    box(c, -120 + (i % 3) * 14, -92 + i * 20, widths[i] * 0.9, 9, 4, cols[i % cols.length]);
  }
  if (Math.floor(t * 2.5) % 2 === 0) box(c, -120 + (Math.min(lines, 7) % 3) * 14, -92 + Math.min(lines, 7) * 20, 10, 12, 2, "#ffffff");
  shape(c, [[-180, 76], [180, 76], [158, 96], [-158, 96]], "#c9d6e3", "#61758a", 2);
  c.save();
  c.translate(150, -120);
  c.rotate(Math.sin(t * 2) * 0.12);
  box(c, -34, -30, 68, 56, 14, "#ffffff", "#136f80", 3);
  const blink = Math.floor(t * 1.2) % 4 === 0 ? 1.5 : 8;
  oval(c, -13, -4, 7, blink, 0, "#136f80");
  oval(c, 13, -4, 7, blink, 0, "#136f80");
  c.strokeStyle = "#136f80";
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(0, -30);
  c.lineTo(0, -44);
  c.stroke();
  dot(c, 0, -48, 5, "#ff8fb1");
  c.restore();
  label(c, "</>", -120, 120, 24, "#7ef0c6");
}

function uang(c: C, t: number) {
  c.save();
  c.translate(-60, 0);
  c.rotate(-0.15 + Math.sin(t) * 0.05);
  box(c, -100, -60, 200, 110, 14, "#8fd19e", "#2f6b3c", 3);
  dot(c, 0, -5, 30, "#b9e6c3");
  label(c, "Rp", 0, -4, 30, "#1f4d2a");
  c.restore();
  for (let s = 0; s < 3; s++) {
    const n = 2 + ((Math.floor(t * 2) + s) % 4);
    for (let i = 0; i < n; i++) oval(c, 70 + s * 44, 120 - i * 12, 20, 7, 0, "#ffcf3f", "#9a6d00", 2);
  }
  const flip = Math.cos(t * 4);
  oval(c, 110, -70, 30 * Math.abs(flip) + 2, 30, 0, flip > 0 ? "#ffd84d" : "#e6b520", "#9a6d00", 3);
  if (flip > 0.3) label(c, "500", 110, -70, 16, "#7a5600");
}

function sejarah(c: C, t: number) {
  const g = c.createRadialGradient(0, 30, 10, 0, 30, 160);
  g.addColorStop(0, "rgba(255,214,120,0.95)");
  g.addColorStop(1, "rgba(255,214,120,0)");
  c.fillStyle = g;
  c.beginPath();
  c.arc(0, 30, 160, 0, TAU);
  c.fill();
  dot(c, 0, 10 + Math.sin(t * 0.5) * 4, 46, "#ffd27a");
  const tiers = 5;
  for (let i = 0; i < tiers; i++) {
    const w = 320 - i * 52;
    const y = 120 - i * 26;
    box(c, -w / 2, y, w, 22, 3, i % 2 ? "#8a6a52" : "#9c7a5f", "#4d3a2a", 2);
    const count = Math.max(2, 7 - i);
    if (i >= 2)
      for (let k = 0; k < count; k++) {
        const x = -w / 2 + 18 + (k * (w - 36)) / Math.max(1, count - 1);
        c.beginPath();
        c.arc(x, y, 9, Math.PI, 0);
        c.fillStyle = "#7d6047";
        c.fill();
      }
  }
  c.beginPath();
  c.arc(0, 16, 24, Math.PI, 0);
  c.fillStyle = "#6d523c";
  c.fill();
  c.fillRect(-3, -20, 6, 14);
  c.strokeStyle = "#3a2a1c";
  c.lineWidth = 2.5;
  for (let i = 0; i < 3; i++) {
    const x = -120 + i * 40 + ((t * 30) % 80);
    const y = -90 + i * 12;
    const w = Math.sin(t * 6 + i) * 4;
    c.beginPath();
    c.moveTo(x - 10, y - w);
    c.lineTo(x, y);
    c.lineTo(x + 10, y - w);
    c.stroke();
  }
}

function kitab(c: C, t: number) {
  c.save();
  c.translate(0, 20);
  c.rotate(t * 0.25);
  for (let i = 0; i < 12; i++) {
    c.rotate(TAU / 12);
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(-14, -170);
    c.lineTo(14, -170);
    c.closePath();
    c.fillStyle = "rgba(255,240,190,0.16)";
    c.fill();
  }
  c.restore();
  dot(c, 0, 20, 70, "rgba(255,235,170,0.35)");
  c.beginPath();
  c.moveTo(0, 50);
  c.quadraticCurveTo(-80, 20, -150, 40);
  c.lineTo(-150, 110);
  c.quadraticCurveTo(-80, 90, 0, 120);
  c.quadraticCurveTo(80, 90, 150, 110);
  c.lineTo(150, 40);
  c.quadraticCurveTo(80, 20, 0, 50);
  c.closePath();
  c.fillStyle = "#fffdf6";
  c.fill();
  c.strokeStyle = "#6b4a2b";
  c.lineWidth = 3;
  c.stroke();
  c.beginPath();
  c.moveTo(0, 50);
  c.lineTo(0, 120);
  c.stroke();
  c.strokeStyle = "rgba(107,74,43,0.35)";
  c.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    c.beginPath();
    c.moveTo(-130, 58 + i * 15);
    c.quadraticCurveTo(-70, 44 + i * 15, -16, 66 + i * 15);
    c.moveTo(130, 58 + i * 15);
    c.quadraticCurveTo(70, 44 + i * 15, 16, 66 + i * 15);
    c.stroke();
  }
  for (let i = 0; i < 6; i++) {
    const tw = 0.3 + 0.7 * Math.abs(Math.sin(t * 2 + i * 1.3));
    const a = (i / 6) * TAU + t * 0.2;
    starPath(c, Math.cos(a) * 120, -10 + Math.sin(a) * 70, 9 * tw + 3, 3.5 * tw + 1.5, 4);
    c.fillStyle = "#fff3b0";
    c.fill();
  }
}

function olahraga(c: C, t: number) {
  c.strokeStyle = "rgba(255,255,255,0.6)";
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(-170, 120);
  c.lineTo(170, 120);
  c.stroke();
  const ph = (t * 1.6) % 1;
  const h = Math.sin(ph * Math.PI);
  const y = 120 - 36 - h * 170;
  const squash = h < 0.1 ? 0.78 : 1;
  oval(c, 0, 124, 40 * (1 - h * 0.6), 7, 0, "rgba(0,0,0,0.25)");
  c.save();
  c.translate(0, y);
  c.scale(1 / squash, squash);
  c.rotate(t * 3);
  dot(c, 0, 0, 36, "#ffffff");
  c.strokeStyle = "#222";
  c.lineWidth = 2;
  c.stroke();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU;
    starPath(c, Math.cos(a) * 22, Math.sin(a) * 22, 8, 7, 5, a);
    c.fillStyle = "#222";
    c.fill();
  }
  starPath(c, 0, 0, 10, 9, 5);
  c.fill();
  c.restore();
  c.strokeStyle = "rgba(255,255,255,0.5)";
  c.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    c.beginPath();
    c.moveTo(-60 - i * 14, y - 10 + i * 10);
    c.lineTo(-90 - i * 14, y - 10 + i * 10);
    c.stroke();
  }
}

function bumi(c: C, t: number) {
  const g = c.createRadialGradient(-30, -40, 10, 0, 0, 120);
  g.addColorStop(0, "#7cc8ff");
  g.addColorStop(1, "#1f5fa8");
  c.save();
  c.beginPath();
  c.arc(0, 0, 110, 0, TAU);
  c.fillStyle = g;
  c.fill();
  c.clip();
  const off = (t * 26) % 340;
  for (const base of [-340, 0]) {
    const x = base + off;
    oval(c, x - 120, -30, 50, 36, 0.3, "#5fbf6a");
    oval(c, x - 40, 40, 30, 46, -0.2, "#5fbf6a");
    oval(c, x + 60, -50, 46, 26, 0.1, "#5fbf6a");
    oval(c, x + 120, 30, 34, 24, 0.5, "#5fbf6a");
  }
  oval(c, 0, -100, 90, 18, 0, "rgba(255,255,255,0.8)");
  c.restore();
  c.strokeStyle = "rgba(160,220,255,0.5)";
  c.lineWidth = 8;
  c.beginPath();
  c.arc(0, 0, 118, 0, TAU);
  c.stroke();
  const a = t * 0.9;
  dot(c, Math.cos(a) * 160, Math.sin(a) * 60, 14, "#e5e1d8");
}

function energi(c: C, t: number) {
  const glow = 0.6 + 0.4 * Math.sin(t * 4);
  const g = c.createRadialGradient(0, -30, 10, 0, -30, 150);
  g.addColorStop(0, `rgba(255,236,140,${0.75 * glow})`);
  g.addColorStop(1, "rgba(255,236,140,0)");
  c.fillStyle = g;
  c.beginPath();
  c.arc(0, -30, 150, 0, TAU);
  c.fill();
  dot(c, 0, -40, 66, "#fff4b8");
  c.strokeStyle = "#c99a00";
  c.lineWidth = 3;
  c.stroke();
  c.strokeStyle = "#ff9f1c";
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(-22, -10);
  for (let i = 0; i < 6; i++) c.lineTo(-22 + i * 9, i % 2 ? -46 : -24);
  c.stroke();
  box(c, -30, 22, 60, 18, 4, "#9aa4b1");
  box(c, -26, 42, 52, 14, 4, "#7b8592");
  box(c, -18, 58, 36, 12, 6, "#5d6673");
  if (Math.sin(t * 9) > -0.2) {
    shape(c, [[120, -110], [92, -40], [116, -40], [96, 20], [146, -60], [120, -60], [140, -110]], "#ffd84d", "#a77b00", 2);
  }
}

function rumah(c: C, t: number) {
  dot(c, 130, -100, 24, "#ffd34d");
  const houses: Array<[number, string, string]> = [
    [-120, "#ffb38a", "#c2410c"],
    [0, "#9fd8ff", "#1d4e89"],
    [120, "#c8f7dc", "#2f7a3a"],
  ];
  houses.forEach(([x, wall, roof], i) => {
    const s = i === 1 ? 1.15 : 0.95;
    c.save();
    c.translate(x, 60);
    c.scale(s, s);
    box(c, -46, -40, 92, 80, 4, wall, "#3b2a1a", 2);
    shape(c, [[-56, -38], [0, -88], [56, -38]], roof, "#3b2a1a", 2);
    box(c, -12, 6, 24, 34, 3, "#7a4a24");
    const lit = Math.sin(t * 2 + i) > 0 ? "#fff3a3" : "#ffe27a";
    box(c, -36, -24, 20, 18, 3, lit, "#3b2a1a", 1.5);
    box(c, 16, -24, 20, 18, 3, lit, "#3b2a1a", 1.5);
    for (let k = 0; k < 3; k++) {
      const p = (t * 0.5 + k / 3) % 1;
      c.globalAlpha = 1 - p;
      dot(c, 30 + Math.sin(p * 6) * 6, -80 - p * 60, 7 + p * 8, "#ffffff");
    }
    c.globalAlpha = 1;
    c.restore();
  });
  for (let i = 0; i < 4; i++) {
    const x = -150 + i * 100 + Math.sin(t * 2 + i) * 6;
    dot(c, x, 104, 9, "#3b2a1a");
    box(c, x - 8, 112, 16, 22, 6, ["#ff8a5b", "#6bd49b", "#6cb4ff", "#c79bff"][i]);
  }
}

function waktu(c: C, t: number) {
  dot(c, 0, 0, 120, "#fffdf6");
  c.strokeStyle = "#1f2440";
  c.lineWidth = 6;
  c.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    const r1 = i % 3 === 0 ? 90 : 98;
    c.lineWidth = i % 3 === 0 ? 5 : 2.5;
    c.beginPath();
    c.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
    c.lineTo(Math.cos(a) * 108, Math.sin(a) * 108);
    c.stroke();
    if (i % 3 === 0) label(c, String(i === 0 ? 3 : i === 3 ? 6 : i === 6 ? 9 : 12), Math.cos(a) * 72, Math.sin(a) * 72, 20, "#1f2440");
  }
  const m = t * 1.2;
  c.lineCap = "round";
  c.lineWidth = 8;
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(Math.cos(m / 12 - Math.PI / 2) * 52, Math.sin(m / 12 - Math.PI / 2) * 52);
  c.stroke();
  c.lineWidth = 5;
  c.strokeStyle = "#e23d4f";
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(Math.cos(m - Math.PI / 2) * 86, Math.sin(m - Math.PI / 2) * 86);
  c.stroke();
  dot(c, 0, 0, 8, "#1f2440");
}

function makanan(c: C, t: number) {
  oval(c, 0, 70, 160, 50, 0, "#fffdf6", "#b8a98f", 3);
  oval(c, 0, 66, 120, 34, 0, "#f3ede0");
  const b = (i: number) => Math.sin(t * 3 + i) * 6;
  dot(c, -60, 30 + b(0), 34, "#e23d3d");
  oval(c, -52, -6 + b(0), 12, 6, -0.5, "#3a9a47");
  c.fillStyle = "#6b3f1d";
  c.fillRect(-62, -10 + b(0), 4, 12);
  oval(c, -72, 20 + b(0), 8, 5, -0.5, "rgba(255,255,255,0.5)");
  c.save();
  c.translate(20, 40 + b(1));
  c.rotate(0.5);
  shape(c, [[-12, -50], [12, -50], [0, 40]], "#ff8c1a", "#a14d00", 2);
  oval(c, -6, -58, 6, 12, -0.3, "#3a9a47");
  oval(c, 6, -58, 6, 12, 0.3, "#3a9a47");
  c.restore();
  c.fillStyle = "#3f8a3a";
  c.fillRect(82, 30 + b(2), 8, 30);
  for (const [x, y] of [[74, 20], [96, 20], [86, 6], [70, 34], [100, 34]] as const) dot(c, x, y + b(2), 13, "#4fae4a");
  for (let i = 0; i < 3; i++) {
    const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 2 + i));
    starPath(c, -120 + i * 120, -80, 8 * tw + 3, 3 * tw + 1.2, 4);
    c.fillStyle = "#fff3b0";
    c.fill();
  }
}

function silaMedallion(c: C, t: number, num: string, bg: string, subtitle: string, drawEmblem: () => void) {
  const pulse = 1 + Math.sin(t * 2.4) * 0.03;
  c.save();
  c.scale(pulse, pulse);
  // Shield medallion frame
  c.beginPath();
  c.moveTo(-98, -110);
  c.lineTo(98, -110);
  c.lineTo(98, 12);
  c.quadraticCurveTo(98, 92, 0, 118);
  c.quadraticCurveTo(-98, 92, -98, 12);
  c.closePath();
  c.fillStyle = bg;
  c.fill();
  c.strokeStyle = "#f6c84f";
  c.lineWidth = 7;
  c.stroke();
  drawEmblem();
  c.restore();
  box(c, -116, 108, 232, 34, 17, "#fffdf6", "#6d420a", 2);
  label(c, `SILA ${num} · ${subtitle}`, 0, 125.5, 13.5, "#4a1b0a");
}

function sila1(c: C, t: number) {
  silaMedallion(c, t, "1", "#1a141f", "BINTANG EMAS", () => {
    c.save();
    c.rotate(Math.sin(t * 1.4) * 0.08);
    starPath(c, 0, -10, 62, 26, 5);
    c.fillStyle = "#ffd34d";
    c.fill();
    c.strokeStyle = "#9a6308";
    c.lineWidth = 3;
    c.stroke();
    c.restore();
  });
}

function sila2(c: C, t: number) {
  silaMedallion(c, t, "2", "#b81d1d", "RANTAI EMAS", () => {
    c.save();
    c.rotate(t * 0.25);
    c.strokeStyle = "#ffd34d";
    c.lineWidth = 7;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      const rx = Math.cos(a) * 52;
      const ry = -8 + Math.sin(a) * 52;
      c.beginPath();
      if (i % 2 === 0) c.arc(rx, ry, 13, 0, TAU);
      else c.rect(rx - 11, ry - 11, 22, 22);
      c.stroke();
    }
    c.restore();
  });
}

function sila3(c: C, t: number) {
  silaMedallion(c, t, "3", "#fbf8f1", "POHON BERINGIN", () => {
    const sway = Math.sin(t * 1.8) * 3;
    box(c, -16, -2, 32, 74, 8, "#6f3f1d", "#45240e", 2);
    c.strokeStyle = "#6f3f1d";
    c.lineWidth = 4;
    for (const ax of [-34, -18, 18, 34]) {
      c.beginPath();
      c.moveTo(ax, -12);
      c.quadraticCurveTo(ax + sway, 24, ax * 0.85, 58);
      c.stroke();
    }
    dot(c, 0 + sway * 0.5, -44, 44, "#257a3c");
    dot(c, -38 + sway * 0.4, -22, 30, "#2f944a");
    dot(c, 38 + sway * 0.4, -22, 30, "#2f944a");
    dot(c, -22 + sway * 0.5, -62, 26, "#37ab56");
    dot(c, 22 + sway * 0.5, -62, 26, "#37ab56");
  });
}

function sila4(c: C, t: number) {
  silaMedallion(c, t, "4", "#b81d1d", "KEPALA BANTENG", () => {
    const nod = Math.sin(t * 2) * 3;
    c.save();
    c.translate(0, nod);
    // Horns
    c.strokeStyle = "#f4ead8";
    c.lineWidth = 11;
    c.beginPath();
    c.arc(0, -36, 56, Math.PI * 1.05, Math.PI * 1.95);
    c.stroke();
    // Head
    shape(c, [[-44, -46], [44, -46], [34, 34], [0, 52], [-34, 34]], "#1d1a20", "#000", 2);
    oval(c, -48, -28, 16, 8, -0.4, "#1d1a20");
    oval(c, 48, -28, 16, 8, 0.4, "#1d1a20");
    dot(c, -18, -14, 5, "#ffffff");
    dot(c, 18, -14, 5, "#ffffff");
    oval(c, 0, 26, 20, 11, 0, "#3a343f");
    dot(c, -7, 26, 3.2, "#111");
    dot(c, 7, 26, 3.2, "#111");
    c.restore();
  });
}

function sila5(c: C, t: number) {
  silaMedallion(c, t, "5", "#fbf8f1", "PADI & KAPAS", () => {
    const sway = Math.sin(t * 2) * 0.05;
    // Padi (left)
    c.save();
    c.rotate(-sway);
    c.strokeStyle = "#c98a1b";
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(-18, 66);
    c.quadraticCurveTo(-56, 8, -24, -68);
    c.stroke();
    for (let i = 0; i < 7; i++) {
      const y = -56 + i * 16;
      oval(c, -42 + Math.abs(i - 3) * 3, y, 10, 5.5, 0.5, "#f0b829", "#8c5c07", 1.2);
      oval(c, -22 + Math.abs(i - 3) * 2, y + 6, 10, 5.5, -0.5, "#f0b829", "#8c5c07", 1.2);
    }
    c.restore();
    // Kapas (right)
    c.save();
    c.rotate(sway);
    c.strokeStyle = "#2d7c3e";
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(18, 66);
    c.quadraticCurveTo(54, 8, 24, -64);
    c.stroke();
    for (let i = 0; i < 4; i++) {
      const cy = -48 + i * 28;
      const cx = 36 - Math.abs(i - 1.5) * 5;
      dot(c, cx, cy, 13, "#ffffff");
      c.strokeStyle = "#2d7c3e";
      c.lineWidth = 2;
      c.stroke();
      oval(c, cx - 10, cy + 9, 9, 4.5, -0.5, "#36944b");
    }
    c.restore();
  });
}

function lab(c: C, t: number) {
  // Bubbling Erlenmeyer flask + orbiting atom
  c.save();
  c.translate(-44, 16);
  shape(c, [[-22, -96], [22, -96], [22, -40], [82, 84], [-82, 84], [-22, -40]], "rgba(255,255,255,0.22)", "#e8f6ff", 4);
  shape(c, [[-44, 8], [44, 8], [76, 78], [-76, 78]], "#34d399");
  box(c, -30, -104, 60, 12, 6, "#e8f6ff");
  for (let i = 0; i < 6; i++) {
    const p = (t * 0.7 + i * 0.19) % 1;
    dot(c, Math.sin(t * 3 + i * 2) * 26, 68 - p * 120, 6 + (i % 3) * 3, "rgba(220,255,244,0.85)");
  }
  c.restore();
  // Atom icon on right
  c.save();
  c.translate(88, -32);
  dot(c, 0, 0, 16, "#ffd36b");
  c.strokeStyle = "#9fe8ff";
  c.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    c.save();
    c.rotate((i * Math.PI) / 3 + t * 0.4);
    c.beginPath();
    c.ellipse(0, 0, 62, 22, 0, 0, TAU);
    c.stroke();
    dot(c, Math.cos(t * 2.8 + i) * 62, Math.sin(t * 2.8 + i) * 22, 6, "#ffffff");
    c.restore();
  }
  c.restore();
}

function english(c: C, t: number) {
  const b1 = Math.sin(t * 2.4) * 7;
  const b2 = Math.cos(t * 2.2) * 7;
  // Speech bubble 1
  box(c, -156, -104 + b1, 196, 86, 24, "#fffdf6", "#4b2c68", 3);
  shape(c, [[-110, -18 + b1], [-128, 10 + b1], [-80, -18 + b1]], "#fffdf6", "#4b2c68", 2.5);
  label(c, "Hello! 👋", -58, -60 + b1, 30, "#4b2c68");
  // Speech bubble 2
  box(c, -22, 4 + b2, 184, 84, 24, "#ffd77d", "#5b3b06", 3);
  shape(c, [[106, 88 + b2], [126, 114 + b2], [78, 88 + b2]], "#ffd77d", "#5b3b06", 2.5);
  label(c, "A · B · C", 70, 46 + b2, 30, "#4a2e04");
  // Floating spark badge
  dot(c, 114, -76, 30, "#9be8c2");
  label(c, "EN", 114, -75, 22, "#15472d");
}

function tari(c: C, t: number) {
  const sway = Math.sin(t * 2.2) * 0.16;
  // Flowing selendang ribbon behind dancer
  c.strokeStyle = "#ffd36b";
  c.lineWidth = 14;
  c.lineCap = "round";
  c.beginPath();
  for (let x = -150; x <= 150; x += 10) {
    const y = 18 + Math.sin(x * 0.03 + t * 3.2) * 34;
    if (x === -150) c.moveTo(x, y);
    else c.lineTo(x, y);
  }
  c.stroke();
  // Traditional ornate folding fan (kipas tari)
  c.save();
  c.translate(0, 54);
  c.rotate(sway);
  const fanCols = ["#ffcf5a", "#ff8fab", "#fde2ff", "#ffcf5a", "#ff8fab"];
  for (let i = 0; i < 5; i++) {
    const a0 = -Math.PI * 0.88 + i * 0.34;
    c.beginPath();
    c.moveTo(0, 0);
    c.arc(0, 0, 126, a0, a0 + 0.34);
    c.closePath();
    c.fillStyle = fanCols[i];
    c.fill();
    c.strokeStyle = "#6e1c47";
    c.lineWidth = 2.5;
    c.stroke();
  }
  dot(c, 0, 0, 14, "#6e1c47");
  dot(c, 0, 0, 6, "#ffd36b");
  c.restore();
  for (let i = 0; i < 5; i++) {
    const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 2.5 + i));
    starPath(c, -120 + i * 60, -96 + (i % 2) * 20, 9 * tw + 3, 4 * tw + 1.5, 4);
    c.fillStyle = "#fff3c2";
    c.fill();
  }
}

function teater(c: C, t: number) {
  // Stage spotlight cone
  const g = c.createRadialGradient(0, -120, 10, 0, 20, 190);
  g.addColorStop(0, "rgba(255,244,190,0.45)");
  g.addColorStop(1, "rgba(255,244,190,0)");
  c.fillStyle = g;
  c.beginPath();
  c.arc(0, 0, 175, 0, TAU);
  c.fill();
  // Happy mask (left)
  c.save();
  c.translate(-58, -10 + Math.sin(t * 2.2) * 7);
  c.rotate(-0.14);
  oval(c, 0, 0, 56, 70, 0, "#fff8e8", "#5c1f3d", 3.5);
  c.strokeStyle = "#5c1f3d";
  c.lineWidth = 4;
  c.beginPath();
  c.arc(-18, -14, 10, Math.PI * 1.1, Math.PI * 1.9);
  c.stroke();
  c.beginPath();
  c.arc(18, -14, 10, Math.PI * 1.1, Math.PI * 1.9);
  c.stroke();
  c.beginPath();
  c.arc(0, 12, 24, 0.15 * Math.PI, 0.85 * Math.PI);
  c.stroke();
  c.restore();
  // Dramatic mask (right)
  c.save();
  c.translate(58, 12 - Math.sin(t * 2.2) * 7);
  c.rotate(0.14);
  oval(c, 0, 0, 56, 70, 0, "#ffd77d", "#5c1f3d", 3.5);
  c.strokeStyle = "#5c1f3d";
  c.lineWidth = 4;
  c.beginPath();
  c.arc(-18, -10, 10, 0.1 * Math.PI, 0.9 * Math.PI);
  c.stroke();
  c.beginPath();
  c.arc(18, -10, 10, 0.1 * Math.PI, 0.9 * Math.PI);
  c.stroke();
  c.beginPath();
  c.arc(0, 32, 20, Math.PI * 1.15, Math.PI * 1.85);
  c.stroke();
  c.restore();
}

function prakarya(c: C, t: number) {
  // Colorful woven craft square + rotating gear + origami bird
  c.save();
  c.translate(-68, 20);
  box(c, -66, -66, 132, 132, 18, "#fff7e6", "#7a4d12", 3);
  const cols = ["#e07a5f", "#f2cc8f", "#81b29a", "#5c6bc0"];
  for (let r = 0; r < 3; r++) {
    for (let k = 0; k < 3; k++) {
      box(c, -52 + k * 36, -52 + r * 36, 30, 30, 6, cols[(r + k) % cols.length]);
    }
  }
  c.restore();
  // Rotating engineering gear on right
  c.save();
  c.translate(78, -26);
  c.rotate(t * 0.9);
  for (let i = 0; i < 8; i++) {
    c.rotate(TAU / 8);
    box(c, 42, -9, 18, 18, 4, "#ffd36b", "#6e470b", 2);
  }
  dot(c, 0, 0, 48, "#ffd36b");
  c.strokeStyle = "#6e470b";
  c.lineWidth = 3;
  c.stroke();
  dot(c, 0, 0, 18, "#7a4d12");
  c.restore();
  // Origami paper crane accent
  const bob = Math.sin(t * 2.5) * 6;
  shape(c, [[24, 84 + bob], [82, 48 + bob], [136, 86 + bob], [78, 108 + bob]], "#9ce5c4", "#1b5e3c", 2.5);
}

function masjid(c: C, t: number) {
  // Crescent moon & stars
  c.save();
  c.translate(92, -88);
  dot(c, 0, 0, 26, "#ffe08a");
  dot(c, 10, -4, 22, "#195c46");
  c.restore();
  for (let i = 0; i < 5; i++) {
    const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 2.2 + i));
    starPath(c, -120 + i * 50, -96 + (i % 2) * 26, 8 * tw + 2.5, 3.5 * tw + 1, 4);
    c.fillStyle = "#fff4be";
    c.fill();
  }
  // Minarets
  box(c, -126, -34, 28, 146, 6, "#f8f4e8", "#1d5b42", 2.5);
  box(c, 98, -34, 28, 146, 6, "#f8f4e8", "#1d5b42", 2.5);
  shape(c, [[-126, -34], [-112, -68], [-98, -34]], "#f6c84f", "#8c5c07", 2);
  shape(c, [[98, -34], [112, -68], [126, -34]], "#f6c84f", "#8c5c07", 2);
  // Central dome & facade
  c.beginPath();
  c.arc(0, 6, 76, Math.PI, 0);
  c.closePath();
  c.fillStyle = "#f6c84f";
  c.fill();
  c.strokeStyle = "#8c5c07";
  c.lineWidth = 3;
  c.stroke();
  box(c, -86, 6, 172, 106, 8, "#fffdf6", "#1d5b42", 3);
  // Glowing arch doorway
  c.beginPath();
  c.arc(0, 70, 28, Math.PI, 0);
  c.lineTo(28, 112);
  c.lineTo(-28, 112);
  c.closePath();
  c.fillStyle = "#2b7a57";
  c.fill();
}

const DRAWERS: Record<MotifId, (c: C, t: number) => void> = {
  garuda,
  sila1,
  sila2,
  sila3,
  sila4,
  sila5,
  bendera,
  peta,
  tanaman,
  air,
  tatasurya,
  tubuh,
  hewan,
  lab,
  angka,
  geometri,
  pecahan,
  timbangan,
  garisbilangan,
  huruf,
  english,
  musik,
  tari,
  teater,
  seni,
  prakarya,
  komputer,
  uang,
  sejarah,
  kitab,
  masjid,
  olahraga,
  bumi,
  energi,
  rumah,
  waktu,
  makanan,
};

export function drawMotif(c: C, id: MotifId, t: number) {
  c.save();
  c.lineJoin = "round";
  c.lineCap = "round";
  DRAWERS[id](c, t);
  c.restore();
}
