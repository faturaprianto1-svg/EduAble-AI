"""Draw high-contrast learning diagrams for SD & SMP lessons and PWA icons with Pillow."""

from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

out = Path(__file__).resolve().parents[1] / "frontend/public"
FONT_REG = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
FONT_BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"


def fnt(size: int, bold: bool = False):
    return ImageFont.truetype(FONT_BOLD if bold else FONT_REG, size)


# PWA Icons
for size in [192, 512]:
    img = Image.new("RGB", (512, 512), "#55356d")
    d = ImageDraw.Draw(img)
    d.polygon(
        [(83, 156), (171, 147), (250, 178), (250, 368), (169, 337), (83, 341)],
        fill="#fff6e8",
    )
    d.polygon(
        [(261, 178), (341, 145), (430, 152), (430, 339), (344, 337), (261, 368)],
        fill="#ead0f0",
    )
    d.ellipse((345, 86, 389, 130), fill="#ffce70")
    img.resize((size, size), Image.Resampling.LANCZOS).save(out / f"icon-{size}.png")


# 1. pecahan.png (SD Matematika)
img = Image.new("RGB", (800, 330), "#f6f0fa")
d = ImageDraw.Draw(img)
d.ellipse((46, 35, 306, 295), fill="#fff8eb", outline="#4c3555", width=5)
d.pieslice((46, 35, 306, 295), 180, 270, fill="#714b89", outline="#4c3555", width=4)
for x in range(65, 306, 17):
    for y in range(47, 290, 17):
        if (x - 176) ** 2 + (y - 165) ** 2 < 116**2 and (x >= 176 or y >= 165):
            d.ellipse((x, y, x + 3, y + 3), fill="#936b9a")
d.line((176, 35, 176, 295), fill="#4c3555", width=5)
d.line((46, 165, 306, 165), fill="#4c3555", width=5)
for xy, s, n in [
    ((365, 63), "1", 80),
    ((363, 172), "4", 80),
    ((478, 91), "pembilang", 34),
    ((478, 201), "penyebut", 34),
]:
    d.text(xy, s, font=fnt(n), fill="#452b55")
d.line((349, 171, 435, 171), fill="#452b55", width=5)
img.save(out / "pecahan.png")


# 2. air.png (SD IPA)
img = Image.new("RGB", (800, 330), "#edf5f2")
d = ImageDraw.Draw(img)
d.ellipse((50, 43, 130, 123), fill="#eeae39")
d.ellipse((351, 45, 443, 120), fill="#91b9ca")
d.ellipse((402, 24, 502, 119), fill="#91b9ca")
d.ellipse((459, 53, 542, 119), fill="#91b9ca")
d.polygon(
    [
        (0, 220), (95, 195), (177, 216), (292, 192), (410, 216),
        (577, 194), (710, 210), (800, 192), (800, 330), (0, 330),
    ],
    fill="#5b98a7",
)
for x, y in [(188, 160), (228, 128), (264, 101)]:
    d.line((x, y, x + 15, y - 28), fill="#365e72", width=7)
    d.polygon([(x + 18, y - 33), (x + 1, y - 24), (x + 22, y - 18)], fill="#365e72")
for x in [570, 605, 640]:
    d.line((x, 120, x - 13, 164), fill="#336987", width=7)
for xy, s in [((25, 250), "Penguapan"), ((297, 250), "Pengembunan"), ((635, 250), "Hujan")]:
    d.text(xy, s, font=fnt(29), fill="#102e39")
img.save(out / "air.png")


# 3. fotosintesis.png (SD IPA)
img = Image.new("RGB", (800, 330), "#f1f7ef")
d = ImageDraw.Draw(img)
d.rectangle((0, 245, 800, 330), fill="#d7c2a3")
d.ellipse((48, 28, 126, 106), fill="#efb036")
d.text((34, 114), "Cahaya", font=fnt(22, True), fill="#5a3d0a")
# Stem & leaves
d.rectangle((386, 125, 412, 255), fill="#4a7c45")
d.ellipse((275, 118, 392, 178), fill="#5fa352", outline="#2f5a29", width=4)
d.ellipse((406, 98, 526, 158), fill="#5fa352", outline="#2f5a29", width=4)
# Roots
for x2, y2 in [(345, 295), (382, 308), (418, 308), (455, 295)]:
    d.line((399, 250, x2, y2), fill="#6b4b2a", width=5)
# Arrows & labels
d.line((140, 82, 270, 130), fill="#c78312", width=5)
d.text((64, 272), "Akar menyerap air", font=fnt(22, True), fill="#3d2914")
d.rounded_rectangle((555, 76, 760, 146), radius=14, fill="#ffffff", outline="#2f5a29", width=3)
d.text((575, 90), "Hasil Daun:", font=fnt(19, True), fill="#2f5a29")
d.text((575, 115), "Makanan + O2", font=fnt(19), fill="#213b1d")
d.line((526, 125, 555, 112), fill="#2f5a29", width=5)
img.save(out / "fotosintesis.png")


# 4. ide-pokok.png (SD Bahasa Indonesia)
img = Image.new("RGB", (800, 330), "#faf5ef")
d = ImageDraw.Draw(img)
d.rounded_rectangle((170, 32, 630, 118), radius=16, fill="#54346c", outline="#341d46", width=4)
d.text((255, 50), "IDE POKOK PARAGRAF", font=fnt(25, True), fill="#ffffff")
d.text((250, 84), "(Terdapat di Kalimat Utama)", font=fnt(19), fill="#f1e8f7")
boxes = [
    (45, "Kalimat Penjelas 1", "Contoh / fakta"),
    (290, "Kalimat Penjelas 2", "Alasan / sebab"),
    (535, "Kalimat Penjelas 3", "Rincian tambahan"),
]
for bx, title, sub in boxes:
    cx = bx + 110
    d.line((400, 118, cx, 185), fill="#54346c", width=4)
    d.rounded_rectangle((bx, 185, bx + 220, 285), radius=14, fill="#ffffff", outline="#54346c", width=3)
    d.text((bx + 18, 206), title, font=fnt(19, True), fill="#341d46")
    d.text((bx + 18, 240), sub, font=fnt(18), fill="#5b4e63")
img.save(out / "ide-pokok.png")


# 5. bangun-datar.png (SD Matematika)
img = Image.new("RGB", (800, 330), "#f5f4fb")
d = ImageDraw.Draw(img)
# Persegi
d.rectangle((70, 62, 220, 212), fill="#e7dbf5", outline="#4c3555", width=5)
d.text((112, 124), "4 cm", font=fnt(24, True), fill="#341d46")
d.text((55, 228), "Persegi", font=fnt(23, True), fill="#341d46")
d.text((55, 260), "Keliling = 4 x sisi = 16 cm", font=fnt(19), fill="#4c3555")
# Persegi panjang
d.rectangle((425, 72, 705, 202), fill="#d7efe7", outline="#1e594d", width=5)
d.text((532, 36), "p = 6 cm", font=fnt(22, True), fill="#1e594d")
d.text((715, 122), "l = 3", font=fnt(20, True), fill="#1e594d")
d.text((425, 228), "Persegi Panjang", font=fnt(23, True), fill="#153e36")
d.text((425, 260), "Luas = p x l = 18 cm2", font=fnt(19), fill="#1e594d")
img.save(out / "bangun-datar.png")


# 6. plsv.png (SMP Matematika)
img = Image.new("RGB", (800, 330), "#f7f3fa")
d = ImageDraw.Draw(img)
d.text((190, 24), "Menjaga Keseimbangan PLSV", font=fnt(26, True), fill="#3b234d")
steps = [
    ("Langkah 1", "2x + 4 = 10", "Persamaan awal"),
    ("Langkah 2", "2x = 6", "Kurangi 4 di kedua ruas"),
    ("Langkah 3", "x = 3", "Bagi 2 di kedua ruas"),
]
for i, (st, eq, note) in enumerate(steps):
    x0 = 36 + i * 252
    d.rounded_rectangle((x0, 88, x0 + 224, 272), radius=16, fill="#ffffff", outline="#54346c", width=3)
    d.rounded_rectangle((x0, 88, x0 + 224, 132), radius=14, fill="#54346c")
    d.text((x0 + 58, 98), st, font=fnt(20, True), fill="#ffffff")
    d.text((x0 + 22, 158), eq, font=fnt(25, True), fill="#2b1938")
    d.text((x0 + 14, 220), note, font=fnt(16), fill="#5b4e63")
    if i < 2:
        d.line((x0 + 224, 180, x0 + 252, 180), fill="#54346c", width=5)
img.save(out / "plsv.png")


# 7. sel.png (SMP IPA)
img = Image.new("RGB", (800, 330), "#eef6f6")
d = ImageDraw.Draw(img)
d.ellipse((55, 35, 395, 295), fill="#d7efe9", outline="#1f5c52", width=6)
d.ellipse((165, 110, 275, 215), fill="#7c5699", outline="#3c2350", width=4)
d.ellipse((285, 165, 352, 205), fill="#e59a38", outline="#7a4c0b", width=3)
d.text((196, 150), "Inti", font=fnt(22, True), fill="#ffffff")
labels = [
    ((445, 58), "Membran Sel", "Mengatur keluar-masuk zat", "#1f5c52"),
    ((445, 138), "Inti Sel (Nukleus)", "Pusat pengendali sel", "#54346c"),
    ((445, 218), "Mitokondria", "Penghasil energi sel", "#8a530a"),
]
for (lx, ly), title, sub, col in labels:
    d.rounded_rectangle((lx, ly, 760, ly + 66), radius=12, fill="#ffffff", outline=col, width=3)
    d.text((lx + 16, ly + 8), title, font=fnt(20, True), fill=col)
    d.text((lx + 16, ly + 36), sub, font=fnt(17), fill="#333333")
img.save(out / "sel.png")


# 8. hukum-newton.png (SMP IPA)
img = Image.new("RGB", (800, 330), "#f3f5fa")
d = ImageDraw.Draw(img)
d.line((35, 232, 765, 232), fill="#3b4963", width=5)
d.rounded_rectangle((285, 112, 465, 228), radius=12, fill="#54346c", outline="#2e1b3d", width=4)
d.text((318, 154), "Massa (m)", font=fnt(22, True), fill="#ffffff")
# Force arrow
d.line((105, 170, 268, 170), fill="#c7522a", width=10)
d.polygon([(282, 170), (255, 152), (255, 188)], fill="#c7522a")
d.text((112, 126), "Gaya (F)", font=fnt(24, True), fill="#9b3a19")
# Acceleration arrow
d.line((490, 170, 665, 170), fill="#1e6f5c", width=10)
d.polygon([(682, 170), (652, 152), (652, 188)], fill="#1e6f5c")
d.text((495, 126), "Percepatan (a)", font=fnt(23, True), fill="#145042")
d.rounded_rectangle((220, 250, 580, 308), radius=12, fill="#ffffff", outline="#3b4963", width=3)
d.text((285, 265), "Hukum II: F = m x a", font=fnt(24, True), fill="#232c3d")
img.save(out / "hukum-newton.png")


# 9. teks-berita.png (SMP Bahasa Indonesia)
img = Image.new("RGB", (800, 330), "#fbf6f0")
d = ImageDraw.Draw(img)
d.polygon([(70, 38), (430, 38), (370, 128), (130, 128)], fill="#54346c", outline="#2f1a40", width=3)
d.polygon([(130, 128), (370, 128), (310, 218), (190, 218)], fill="#8a63a8", outline="#2f1a40", width=3)
d.polygon([(190, 218), (310, 218), (250, 298)], fill="#c8b0dc", outline="#2f1a40", width=3)
d.text((160, 68), "Kepala Berita", font=fnt(22, True), fill="#ffffff")
d.text((185, 160), "Tubuh Berita", font=fnt(20, True), fill="#ffffff")
d.text((226, 238), "Ekor", font=fnt(18, True), fill="#2f1a40")
notes = [
    (60, "Kepala (Teras): Inti 5W+1H"),
    (154, "Tubuh: Rincian peristiwa"),
    (240, "Ekor: Info tambahan"),
]
for ny, txt in notes:
    d.rounded_rectangle((445, ny - 8, 782, ny + 44), radius=12, fill="#ffffff", outline="#54346c", width=3)
    d.text((462, ny + 8), txt, font=fnt(18, True), fill="#2f1a40")
img.save(out / "teks-berita.png")


# 10. interaksi-sosial.png (SMP IPS)
img = Image.new("RGB", (800, 330), "#f2f6fa")
d = ImageDraw.Draw(img)
d.rounded_rectangle((40, 52, 250, 130), radius=14, fill="#ffffff", outline="#2c5f8a", width=3)
d.text((66, 78), "Kontak Sosial", font=fnt(22, True), fill="#1b4366")
d.rounded_rectangle((40, 192, 250, 270), radius=14, fill="#ffffff", outline="#2c5f8a", width=3)
d.text((76, 218), "Komunikasi", font=fnt(22, True), fill="#1b4366")
d.line((250, 91, 320, 155), fill="#2c5f8a", width=4)
d.line((250, 231, 320, 175), fill="#2c5f8a", width=4)
d.rounded_rectangle((320, 120, 525, 206), radius=16, fill="#54346c")
d.text((336, 150), "Interaksi Sosial", font=fnt(20, True), fill="#ffffff")
for ly, label in [(46, "Lembaga Keluarga"), (136, "Lembaga Pendidikan"), (226, "Lembaga Ekonomi")]:
    d.line((525, 163, 565, ly + 28), fill="#54346c", width=4)
    d.rounded_rectangle((565, ly, 784, ly + 56), radius=12, fill="#ffffff", outline="#54346c", width=3)
    d.text((580, ly + 17), label, font=fnt(16, True), fill="#2f1a40")
img.save(out / "interaksi-sosial.png")

print("Generated all 10 SD & SMP lesson diagrams!")
