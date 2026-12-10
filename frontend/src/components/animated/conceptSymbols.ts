type Ctx = CanvasRenderingContext2D;
const ink = "#315852",
  accent = "#cc8245",
  light = "#e4bc75";
function path(c: Ctx, d: string, color = ink, width = 4, fill = "") {
  const p = new Path2D(d);
  if (fill) {
    c.fillStyle = fill;
    c.fill(p);
  }
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke(p);
}
function dot(c: Ctx, x: number, y: number, r: number, color: string) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, 2 * Math.PI);
  c.fill();
}
function member(c: Ctx, x: number, y: number, active: boolean) {
  dot(c, x, y - 13, 8, active ? accent : ink);
  path(
    c,
    `M${x - 12} ${y + 14} q1 -20 12 -20 q12 0 12 20`,
    active ? accent : ink,
    3,
  );
}
export function conceptSymbol(
  c: Ctx,
  subject: string,
  topic: string,
  t: number,
) {
  const text = (topic + " " + subject).toLowerCase();
  const cycle = Math.sin(Math.PI * t),
    wave = Math.sin(Math.PI * t * 2);
  c.save();
  c.translate(158, 122);
  if (/musik|nada|ritme|bunyi|tempo|irama|alat musik/.test(text)) {
    for (let i = 0; i < 4; i++)
      path(c, `M-59 ${-9 + i * 8} h118`, "#95aaa0", 1.3);
    for (let i = 0; i < 3; i++) {
      const x = -34 + i * 33,
        y = 11 - i * 4 - 6 * Math.abs(Math.sin(Math.PI * (t * 2 - i / 3)));
      dot(c, x, y, 6, i === 1 ? accent : ink);
      path(c, `M${x + 5} ${y} v-29 l9 4`, i === 1 ? accent : ink, 3);
    }
  } else if (/cahaya|lensa|optik|matahari|energi surya/.test(text)) {
    dot(c, -39, -1, 13, light);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      path(
        c,
        `M${-39 + 18 * Math.cos(a)} ${18 * Math.sin(a)} l${8 * Math.cos(a)} ${8 * Math.sin(a)}`,
        accent,
        2,
      );
    }
    for (let i = 0; i < 3; i++)
      path(c, `M-10 ${(i - 1) * 10} l${30 + 16 * t} ${(i - 1) * 5}`, accent, 3);
    path(c, "M39 -29 l10 59", ink, 5);
  } else if (
    /tumbuhan|daun|tanam|ekosistem|hayati|alam sekitar|flora|habitat|pertumbuhan/.test(
      text,
    )
  ) {
    path(c, "M-52 25 q50 -8 104 0", ink, 3);
    path(c, "M0 25 q3 -26 2 -51", ink, 3);
    c.save();
    c.translate(0, 4);
    c.scale(0.75 + 0.25 * t, 0.75 + 0.25 * t);
    path(c, "M0 0 Q-36 2 -40 -22 Q-14 -27 0 0Z", ink, 2, "#88ad7c");
    path(c, "M1 -11 Q29 -12 35 -32 Q10 -35 1 -11Z", ink, 2, "#a4bd82");
    c.restore();
  } else if (/seni rupa|warna|lukis|gambar|desain|krayon|rupa/.test(text)) {
    path(
      c,
      "M-46 16 C-64 -20 -20 -40 16 -28 C51 -17 47 -1 27 2 C1 4 24 23 4 28 Q-30 32 -46 16Z",
      ink,
      3,
      "#f6edcf",
    );
    for (const [x, y, col] of [
      [-35, -2, "#a84641"],
      [-16, -16, "#e5ae4f"],
      [4, -15, "#5c8ea0"],
    ] as const)
      dot(c, x, y, 6, col);
    c.save();
    c.translate(29 + 6 * t, -4 + 6 * wave);
    c.rotate(0.5);
    path(c, "M0 -28 L0 12", ink, 6);
    path(c, "M0 12 Q-8 17 -3 25 Q6 19 3 12Z", accent, 2, accent);
    c.restore();
  } else if (/seni teater|drama|panggung|lakon|berperan/.test(text)) {
    path(c, "M-48 26 V-26 H48 V26", ink, 4);
    const inner = 36 - 15 * cycle;
    path(
      c,
      `M-48 -25 H-${inner - 12} Q-${inner} 2 -43 10 L-48 25Z`,
      accent,
      2,
      "#d89372",
    );
    path(
      c,
      `M48 -25 H${inner - 12} Q${inner} 2 43 10 L48 25Z`,
      accent,
      2,
      "#d89372",
    );
    dot(c, 0, 0, 7, ink);
    path(c, "M-10 20 Q-7 8 0 8 Q9 8 11 20", ink, 4);
  } else if (
    /pjok|olahraga|permainan bola|atletik|tari|gerak berirama/.test(text)
  ) {
    path(c, "M-55 24 H55", "#8ca49b", 3);
    const x = -38 + 76 * t,
      y = 13 - 36 * Math.sin(Math.PI * t);
    dot(c, x, y, 12, accent);
    c.save();
    c.translate(x, y);
    c.rotate(t * 4);
    path(c, "M-10 0 H10 M0 -10 Q5 0 0 10", cream, 2);
    c.restore();
  } else if (
    /teknologi|komputer|koding|informatika|algoritma|data digital|jaringan|kecerdasan artifisial/.test(
      text,
    )
  ) {
    path(c, "M-40 0 H0 V-16 H43 M0 0 V17 H43", ink, 3);
    for (const [x, y] of [
      [-42, 0],
      [43, -16],
      [43, 17],
    ]) {
      c.fillStyle = "#f8edd6";
      c.fillRect(x - 8, y - 8, 16, 16);
      c.strokeStyle = ink;
      c.lineWidth = 3;
      c.strokeRect(x - 8, y - 8, 16, 16);
    }
    dot(
      c,
      -32 + t * 66,
      t < 0.5 ? 0 : -16 * Math.min(1, (t - 0.5) * 4),
      6,
      accent,
    );
  } else if (/kerajinan|serat|bahan|tenun|prakarya|anyam/.test(text)) {
    for (let i = 0; i < 5; i++) path(c, `M${-40 + i * 18} -23 v47`, ink, 5);
    for (let i = 0; i < 4; i++)
      path(
        c,
        `M-46 ${-18 + i * 12} Q-20 ${-14 + i * 12} 0 ${-18 + i * 12} T${i === 3 ? 50 * t : 50} ${-18 + i * 12}`,
        i % 2 ? accent : light,
        4,
      );
  } else if (
    /agama|pancasila|sosial|masyarakat|keluarga|dialog|santun|ekonomi|ips/.test(
      text,
    )
  ) {
    member(c, -38, 0, t < 0.35);
    member(c, 0, 6, t >= 0.35 && t < 0.7);
    member(c, 38, 0, t >= 0.7);
    path(c, "M-37 -26 Q0 -48 37 -26", "#92a99d", 2);
    dot(c, -37 + 74 * t, -26 - 10 * cycle, 4, accent);
  } else if (
    /matematika|persamaan|bilangan|statistika|sudut|peluang/.test(text)
  ) {
    path(c, "M-42 -27 V23 H48", ink, 3);
    for (let i = 0; i < 4; i++) {
      const h = [17, 28, 24, 44][i];
      c.fillStyle = i === 2 ? accent : "#7fa69a";
      c.fillRect(
        -30 + i * 19,
        21 - h * (0.3 + 0.7 * t),
        11,
        h * (0.3 + 0.7 * t),
      );
    }
  } else {
    path(
      c,
      "M0 22 Q-24 8 -50 13 V-23 Q-25 -29 0 -12 Q27 -29 50 -23 V13 Q22 8 0 22Z",
      ink,
      3,
      "#fff5da",
    );
    path(c, "M0 -12 V22", ink, 2);
    for (let i = 0; i < 3; i++) {
      path(c, `M-40 ${-11 + i * 7} q15 -2 27 4`, "#91a299", 2);
      path(c, `M11 ${-7 + i * 7} q12 -6 ${24 * t} -5`, accent, 2);
    }
  }
  c.restore();
}
const cream = "#fff4d9";
