"""Authentic computational and conceptual Mathematics SD Grade 1-6 curriculum builder."""

from __future__ import annotations

from fractions import Fraction
from typing import Any

from .common_builder import (
    build_exam_record,
    build_module_record,
    shuffle_question,
    validate_pair_package,
)

CP_FASE = {
    1: "BSKAP 046/H/KR/2025 Matematika Fase A Kelas 1",
    2: "BSKAP 046/H/KR/2025 Matematika Fase A Kelas 2",
    3: "BSKAP 046/H/KR/2025 Matematika Fase B Kelas 3",
    4: "BSKAP 046/H/KR/2025 Matematika Fase B Kelas 4",
    5: "BSKAP 046/H/KR/2025 Matematika Fase C Kelas 5",
    6: "BSKAP 046/H/KR/2025 Matematika Fase C Kelas 6",
}


def _str_distractors(ans: str, preferred: list[str], fallback_pool: list[str]) -> list[str]:
    out: list[str] = []
    for cand in preferred + fallback_pool:
        if cand != ans and cand not in out:
            out.append(cand)
        if len(out) == 3:
            break
    return out


def _num_distractors(ans: int, offsets: list[int], minimum: int | None = None) -> list[str]:
    out: list[str] = []
    for off in offsets:
        cand = ans + off
        if minimum is not None and cand < minimum:
            cand = ans + abs(off) + 1
        s = str(cand)
        if cand != ans and s not in out:
            out.append(s)
        if len(out) == 3:
            break
    step = 1
    while len(out) < 3:
        cand = ans + step
        if str(cand) not in out and cand != ans:
            out.append(str(cand))
        step += 1
    return out


def _topic_question(kind: str, idx: int, seed_prefix: str, source_mod: int | None = None) -> list[Any]:
    """Generate distinct mathematically exact problems per curriculum skill type."""
    names = ["Ani", "Budi", "Citra", "Dani", "Eka", "Fajar", "Gita", "Hadi", "Intan", "Joko", "Kiki", "Lani", "Mira", "Nino", "Oki", "Putri"]
    items = ["pensil", "buku tulis", "apel", "jeruk", "kelereng", "kue", "balon", "penggaris", "bunga", "roti", "kancing", "stiker", "gelas", "bola", "krayon"]
    name = names[idx % len(names)]
    item = items[idx % len(items)]

    if kind == "count_1_10":
        a = (idx % 8) + 2
        prompt = f"{name} menata {a} {item} di atas meja. Lambang bilangan yang menunjukkan banyak {item} tersebut adalah …"
        return shuffle_question(prompt, str(a), _num_distractors(a, [-1, 1, 2], 1), f"Banyak benda yang dihitung satu per satu berjumlah {a}.", seed_prefix, source_mod)

    if kind == "add_10":
        a = (idx % 5) + 1
        b = ((idx * 2) % 4) + 1
        if a + b > 10:
            b = 10 - a
        s = a + b
        prompt = f"{name} memiliki {a} {item}, lalu diberi lagi {b} {item}. Jumlah seluruh {item} {name} sekarang adalah …"
        return shuffle_question(prompt, str(s), _num_distractors(s, [-1, 1, 2], 1), f"Penjumlahan {a} + {b} = {s}.", seed_prefix, source_mod)

    if kind == "sub_10":
        total = (idx % 5) + 5
        give = (idx % 4) + 1
        rem = total - give
        prompt = f"Di kotak ada {total} {item}. Sebanyak {give} {item} dipinjam teman. Sisa {item} di kotak adalah …"
        return shuffle_question(prompt, str(rem), _num_distractors(rem, [-1, 1, 2], 0), f"Pengurangan {total} - {give} = {rem}.", seed_prefix, source_mod)

    if kind == "shapes_basic":
        bank = [
            ("segitiga", "Bangun datar yang memiliki tepat 3 sisi dan 3 sudut adalah …", ["Segitiga", "Persegi", "Lingkaran", "Persegi panjang"], 0, "Segitiga selalu tersusun dari 3 sisi lurus dan 3 sudut."),
            ("lingkaran", "Roda sepeda dan uang koin memiliki permukaan berbentuk bangun datar …", ["Lingkaran", "Segitiga", "Persegi", "Trapesium"], 0, "Lingkaran berbentuk bundar melengkung tanpa sudut."),
            ("segi empat", "Pintu kelas dan sampul buku tulis berbentuk …", ["Segi empat", "Segitiga", "Lingkaran", "Elips"], 0, "Pintu dan buku memiliki 4 sisi yang membentuk segi empat."),
            ("4", "Banyak sisi pada bangun datar persegi adalah … buah.", ["4", "3", "2", "5"], 0, "Persegi termasuk segi empat karena memiliki 4 sisi sama panjang."),
            ("3", "Banyak titik sudut pada segitiga adalah … buah.", ["3", "4", "2", "6"], 0, "Segitiga mempunyai tepat 3 titik sudut."),
            ("0", "Banyak sudut lancip pada sebuah lingkaran adalah …", ["0", "3", "4", "2"], 0, "Lingkaran hanya memiliki satu sisi lengkung dan 0 sudut."),
        ]
        b = bank[idx % len(bank)]
        prompt = f"[Soal {idx + 1}] {b[1]}" if idx >= len(bank) else b[1]
        return shuffle_question(prompt, b[2][b[3]], [x for j, x in enumerate(b[2]) if j != b[3]], b[4], seed_prefix, source_mod)

    if kind == "count_11_20":
        n = 11 + (idx % 10)
        names_num = {11: "sebelas", 12: "dua belas", 13: "tiga belas", 14: "empat belas", 15: "lima belas", 16: "enam belas", 17: "tujuh belas", 18: "delapan belas", 19: "sembilan belas", 20: "dua puluh"}
        prompt = f"Bilangan {n} jika dibaca dengan kata-kata pada soal nomor {idx + 1} menjadi …" if idx >= 10 else f"Nama bilangan dari lambang {n} adalah …"
        wrongs = [v for k, v in names_num.items() if k != n][:3]
        return shuffle_question(prompt, names_num[n], wrongs, f"Lambang bilangan {n} dibaca '{names_num[n]}'.", seed_prefix, source_mod)

    if kind == "addsub_20":
        if idx % 2 == 0:
            a = 7 + (idx % 6)
            b = 4 + (idx % 5)
            ans = a + b
            prompt = f"Hasil dari {a} + {b} ({name} menggabungkan {item}) adalah …"
            return shuffle_question(prompt, str(ans), _num_distractors(ans, [-2, 1, 2], 1), f"{a} + {b} = {ans}.", seed_prefix, source_mod)
        total = 13 + (idx % 7)
        minus = 4 + (idx % 5)
        ans = total - minus
        prompt = f"Hasil pengurangan {total} - {minus} saat menghitung sisa {item} adalah …"
        return shuffle_question(prompt, str(ans), _num_distractors(ans, [-1, 1, 3], 1), f"{total} - {minus} = {ans}.", seed_prefix, source_mod)

    if kind == "compare_length":
        a_len = 8 + (idx % 7)
        b_len = a_len + 4 + (idx % 4)
        obj1, obj2 = ("pensil", "penggaris") if idx % 2 == 0 else ("pita merah", "tali lompat")
        if idx % 3 == 0:
            prompt = f"Panjang {obj1} adalah {a_len} jengkal dan {obj2} adalah {b_len} jengkal. Benda yang lebih panjang adalah …"
            return shuffle_question(prompt, obj2.capitalize(), [obj1.capitalize(), "Keduanya sama panjang", "Tidak bisa diukur"], f"Karena {b_len} > {a_len}, maka {obj2} lebih panjang.", seed_prefix, source_mod)
        diff = b_len - a_len
        prompt = f"Tali A panjangnya {b_len} stik es krim dan tali B panjangnya {a_len} stik es krim. Selisih panjang kedua tali adalah … stik."
        return shuffle_question(prompt, str(diff), _num_distractors(diff, [-1, 1, 2], 1), f"Selisih panjang = {b_len} - {a_len} = {diff} stik.", seed_prefix, source_mod)

    if kind == "order_pattern":
        start = 1 + (idx % 19)
        step = [2, 3, 4, 5][(idx // 2) % 4]
        seq = [start + step * k for k in range(4)]
        next_val = start + step * 4
        tag = "" if idx < 38 else f" ({name} mengamati baris bilangan)"
        prompt = f"Perhatikan pola bilangan{tag}: {seq[0]}, {seq[1]}, {seq[2]}, {seq[3]}, … Bilangan berikutnya adalah …"
        return shuffle_question(prompt, str(next_val), _num_distractors(next_val, [-step, 1, step], 1), f"Pola bertambah {step} setiap langkah, sehingga {seq[3]} + {step} = {next_val}.", seed_prefix, source_mod)

    if kind == "place_value_2":
        tens = 1 + (idx % 9)
        ones = (idx * 3 + 1) % 10
        num = tens * 10 + ones
        if idx % 2 == 0:
            prompt = f"Pada bilangan {num}, angka yang menempati nilai tempat puluhan adalah …"
            return shuffle_question(prompt, str(tens), _num_distractors(tens, [ones if ones != tens else 1, -1, 2], 0), f"Bilangan {num} terdiri dari {tens} puluhan dan {ones} satuan.", seed_prefix, source_mod)
        prompt = f"Bilangan yang tersusun atas {tens} puluhan dan {ones} satuan adalah …"
        wrongs = _str_distractors(str(num), [f"{ones}{tens}", str(num + 1), str(max(1, num - 10))], [str(num + 10), str(num + 2), "99"])
        return shuffle_question(prompt, str(num), wrongs, f"{tens} puluhan = {tens*10}, ditambah {ones} satuan menjadi {num}.", seed_prefix, source_mod)

    if kind == "weight_compare":
        w1 = 3 + (idx % 4)
        w2 = w1 + 2 + (idx % 3)
        prompt = f"Berat 1 tas buku setara dengan {w2} butir kelereng, sedangkan kotak pensil setara {w1} kelereng. Benda yang lebih berat adalah …"
        if idx % 2 == 1:
            prompt = f"Jika {name} menimbang semangka seberat {w2} kg dan melon seberat {w1} kg, selisih berat kedua buah adalah … kg."
            diff = w2 - w1
            return shuffle_question(prompt, str(diff), _num_distractors(diff, [1, 2, -1], 1), f"Selisih berat = {w2} kg - {w1} kg = {diff} kg.", seed_prefix, source_mod)
        return shuffle_question(prompt, "Tas buku", ["Kotak pensil", "Sama berat", "Kelereng lebih berat"], f"{w2} satuan kelereng lebih banyak dari {w1}, maka tas buku lebih berat.", seed_prefix, source_mod)

    if kind == "time_day":
        bank = [
            ("Pukul 07.00", "Matahari terbit di sebelah timur dan anak berangkat sekolah pada …", ["Pagi hari", "Tengah malam", "Sore petang", "Dini hari"], 0, "Pukul 07.00 termasuk waktu pagi hari."),
            ("7 hari", "Banyak hari dalam satu minggu penuh adalah …", ["7 hari", "5 hari", "10 hari", "30 hari"], 0, "Senin sampai Minggu berjumlah 7 hari."),
            ("Rabu", "Jika hari ini hari Selasa, maka besok adalah hari …", ["Rabu", "Senin", "Kamis", "Jumat"], 0, "Urutan hari setelah Selasa adalah Rabu."),
            ("Minggu", "Hari terakhir dalam sepekan sebelum kembali ke hari Senin adalah …", ["Minggu", "Sabtu", "Jumat", "Rabu"], 0, "Setelah Minggu urutan berulang ke Senin."),
            ("Desember", "Bulan ke-12 yang menutup satu tahun kalender Masehi adalah …", ["Desember", "Oktober", "Januari", "Agustus"], 0, "Urutan bulan berakhir di bulan Desember."),
            ("Lebih lama", "Tidur malam selama 8 jam dibandingkan mencuci tangan 1 menit membutuhkan waktu yang …", ["Lebih lama", "Lebih singkat", "Sama cepat", "Nol menit"], 0, "8 jam jauh lebih panjang dibanding 1 menit."),
        ]
        b = bank[idx % len(bank)]
        prompt = f"{b[1]}" if idx < len(bank) else f"[Pertanyaan {idx + 1}] {b[1]}"
        return shuffle_question(prompt, b[2][b[3]], [x for j, x in enumerate(b[2]) if j != b[3]], b[4], seed_prefix, source_mod)

    if kind == "pictogram":
        a = 3 + (idx % 7)
        b = 7 + ((idx * 3) % 8)
        c = 1 + ((idx * 2) % 5)
        if idx % 3 == 0:
            tot = a + b + c
            prompt = f"Diagram buah kesukaan siswa menunjukkan {a} apel, {b} pisang, dan {c} jeruk. Jumlah seluruh data siswa adalah …"
            return shuffle_question(prompt, str(tot), _num_distractors(tot, [-2, 1, 3], 2), f"Total data = {a} + {b} + {c} = {tot}.", seed_prefix, source_mod)
        if idx % 3 == 1:
            prompt = f"Pada tabel mainan kelas {name}: mobil-mobilan = {b}, boneka = {a}, bola = {c}. Mainan yang paling banyak disukai adalah …"
            return shuffle_question(prompt, "Mobil-mobilan", ["Boneka", "Bola", "Semuanya sama"], f"Jumlah mobil-mobilan ({b}) paling besar di antara pilihan.", seed_prefix, source_mod)
        diff = abs(b - c) or 2
        prompt = f"Pengunjung taman membaca hari Senin {b} anak dan Selasa {c} anak (catatan {name}). Selisih banyak pengunjung kedua hari tersebut adalah … anak."
        return shuffle_question(prompt, str(diff), _num_distractors(diff, [1, 2, 3], 1), f"Selisih = |{b} - {c}| = {diff} anak.", seed_prefix, source_mod)

    if kind == "addsub_100":
        if idx % 2 == 0:
            a = 24 + (idx * 3) % 45
            b = 13 + (idx * 5) % 28
            ans = a + b
            prompt = f"Di perpustakaan tersedia {a} buku cerita dan ditambah {b} buku baru. Jumlah seluruh buku sekarang adalah …"
            return shuffle_question(prompt, str(ans), _num_distractors(ans, [-10, 1, 10], 10), f"{a} + {b} = {ans}.", seed_prefix, source_mod)
        a = 65 + (idx * 4) % 30
        b = 18 + (idx * 3) % 25
        ans = a - b
        prompt = f"Pedagang memiliki {a} butir telur, lalu terjual {b} butir. Sisa telur yang belum terjual adalah … butir."
        return shuffle_question(prompt, str(ans), _num_distractors(ans, [-1, 10, -10], 5), f"{a} - {b} = {ans}.", seed_prefix, source_mod)

    if kind == "money_rp":
        coins = [1000, 2000, 5000, 10000]
        note = coins[idx % len(coins)]
        mult = 2 + (idx % 3)
        price = ((idx % 4) + 1) * 500
        if idx % 2 == 0:
            total = note + price
            prompt = f"{name} membawa satu lembar Rp{note:,}".replace(",", ".") + f" dan satu koin Rp{price:,}".replace(",", ".") + ". Total uang yang dimiliki adalah …"
            ans = f"Rp{total:,}".replace(",", ".")
            wrongs = [f"Rp{(total + d):,}".replace(",", ".") for d in (500, 1000, 2000)]
            return shuffle_question(prompt, ans, wrongs, f"Rp{note:,} + Rp{price:,} = Rp{total:,}.".replace(",", "."), seed_prefix, source_mod)
        paid = note
        cost = min(note - 500, mult * 500)
        change = paid - cost
        prompt = f"Harga 1 {item} Rp{cost:,}".replace(",", ".") + f". Jika {name} membayar dengan uang Rp{paid:,}".replace(",", ".") + ", uang kembaliannya adalah …"
        ans = f"Rp{change:,}".replace(",", ".")
        wrongs = [f"Rp{(abs(change + d)):,}".replace(",", ".") for d in (500, 1000, 1500)]
        return shuffle_question(prompt, ans, wrongs, f"Kembalian = {paid} - {cost} = Rp{change:,}.".replace(",", "."), seed_prefix, source_mod)

    if kind == "length_cm_m":
        if idx % 2 == 0:
            m = 1 + (idx % 20)
            cm = m * 100
            prompt = f"Panjang {item} atau pita di kelas adalah {m} meter. Dalam satuan sentimeter, panjangnya sama dengan … cm."
            wrongs = _str_distractors(str(cm), [str(m * 10), str(m * 1000), str(cm + 100)], [str(cm + 50), str(max(10, cm - 100))])
            return shuffle_question(prompt, str(cm), wrongs, f"1 meter = 100 cm, maka {m} m = {m} x 100 = {cm} cm.", seed_prefix, source_mod)
        cm = (2 + (idx % 18)) * 100
        m = cm // 100
        prompt = f"Panjang tali pramuka regu {name} adalah {cm} cm. Panjang tali tersebut jika dinyatakan dalam meter adalah … m."
        return shuffle_question(prompt, str(m), _num_distractors(m, [1, 2, 10], 1), f"100 cm = 1 m, sehingga {cm} cm : 100 = {m} m.", seed_prefix, source_mod)

    if kind == "mult_basic":
        a = 2 + (idx % 7)
        b = 2 + ((idx * 3) % 8)
        prod = a * b
        if idx % 3 == 0:
            prompt = f"Terdapat {a} kantong, masing-masing berisi {b} {item}. Bentuk perkalian dan hasilnya yang benar adalah …"
            ans = f"{a} x {b} = {prod}"
            wrongs = [f"{a} + {b} = {a+b}", f"{a} x {b} = {prod + b}", f"{a} x {b} = {max(1, prod - a)}"]
            return shuffle_question(prompt, ans, wrongs, f"{a} wadah berisi masing-masing {b} benda ditulis {a} x {b} = {prod}.", seed_prefix, source_mod)
        prompt = f"Hasil perkalian dari {a} x {b} adalah …"
        return shuffle_question(prompt, str(prod), _num_distractors(prod, [-a, b, 2], 1), f"{a} x {b} berarti menjumlahkan {b} sebanyak {a} kali = {prod}.", seed_prefix, source_mod)

    if kind == "div_basic":
        divisor = 2 + (idx % 6)
        quot = 2 + ((idx * 2) % 8)
        dividend = divisor * quot
        prompt = f"Sebanyak {dividend} {item} dibagikan sama rata ke {divisor} anak. Setiap anak memperoleh … {item}."
        return shuffle_question(prompt, str(quot), _num_distractors(quot, [-1, 1, 2], 1), f"{dividend} : {divisor} = {quot} karena {divisor} x {quot} = {dividend}.", seed_prefix, source_mod)

    if kind == "space_3d":
        bank = [
            ("Kubus", "Bangun ruang yang seluruh 6 sisinya berbentuk persegi sama besar adalah …", ["Kubus", "Tabung", "Kerucut", "Bola"], "Kubus memiliki 6 sisi berbentuk persegi kongruen."),
            ("Tabung", "Kaleng susu dan drum air berbentuk bangun ruang …", ["Tabung", "Kubus", "Limas", "Prisma segitiga"], "Tabung memiliki alas dan tutup berbentuk lingkaran."),
            ("12 rusuk", "Banyak seluruh rusuk pada bangun ruang balok maupun kubus adalah …", ["12 rusuk", "6 rusuk", "8 rusuk", "4 rusuk"], "Kubus dan balok masing-masing punya 12 rusuk."),
            ("Bola", "Bangun ruang yang hanya memiliki 1 sisi lengkung dan tidak bersudut adalah …", ["Bola", "Balok", "Kubus", "Limas segi empat"], "Bola tidak memiliki rusuk maupun titik sudut."),
            ("Kerucut", "Topi ulang tahun yang ujung atasnya lancip dan alasnya lingkaran berbentuk …", ["Kerucut", "Kubus", "Tabung", "Balok"], "Kerucut memiliki 1 alas lingkaran dan 1 titik puncak."),
            ("Balok", "Kotak sepatu dan lemari pakaian umumnya berbentuk bangun ruang …", ["Balok", "Bola", "Kerucut", "Lingkaran"], "Balok memiliki sisi-sisi berhadapan berbentuk persegi panjang."),
        ]
        b = bank[idx % len(bank)]
        prompt = b[1] if idx < len(bank) else f"[Latihan {idx+1}] {b[1]}"
        return shuffle_question(prompt, b[0], [x for x in b[2] if x != b[0]], b[3], seed_prefix, source_mod)

    if kind == "clock_read":
        hour = 1 + (idx % 12)
        tag = "" if idx < 24 else f" (catatan waktu {name})"
        if idx % 2 == 0:
            ans = f"Pukul {hour:02d}.00"
            prompt = f"Jarum pendek jam menunjuk angka {hour} dan jarum panjang tepat di angka 12{tag}. Jam tersebut menunjukkan …"
            wrongs = _str_distractors(
                ans,
                [f"Pukul {(hour % 12 + 1):02d}.00", f"Pukul {hour:02d}.30", f"Pukul {((hour - 2) % 12 + 1):02d}.00"],
                ["Pukul 12.00", "Pukul 06.00", "Pukul 03.00", f"Pukul {hour:02d}.15"],
            )
            return shuffle_question(prompt, ans, wrongs, f"Jarum panjang di angka 12 menandakan tepat jam penuh, yaitu {ans}.", seed_prefix, source_mod)
        ans = f"Pukul {hour:02d}.30"
        prompt = f"Jarum pendek di antara angka {hour} dan {(hour % 12) + 1}, sedangkan jarum panjang menunjuk angka 6{tag}. Waktu itu terbaca …"
        wrongs = _str_distractors(
            ans,
            [f"Pukul {hour:02d}.00", f"Pukul {(hour % 12 + 1):02d}.30", f"Pukul {hour:02d}.15"],
            ["Pukul 12.30", "Pukul 06.30", "Pukul 09.30"],
        )
        return shuffle_question(prompt, ans, wrongs, f"Jarum panjang di angka 6 berarti lewat 30 menit, yaitu {ans}.", seed_prefix, source_mod)

    if kind == "fractions_intro":
        bank = [
            ("1/2", "Satu lembar kertas dilipat menjadi 2 bagian sama besar. Satu bagiannya bernilai pecahan …", ["1/2", "1/4", "1/3", "2/2"], "1 dari 2 bagian sama besar ditulis setengah (1/2)."),
            ("1/4", "Satu pizza dipotong 4 bagian sama besar. Satu potong pizza nilainya …", ["1/4", "1/2", "3/4", "4/1"], "1 dari 4 bagian sama besar ditulis 1/4."),
            ("1/3", "Pita dipotong menjadi 3 sama panjang. Satu potong pita bernilai pecahan …", ["1/3", "1/2", "1/4", "3/1"], "1 dari 3 bagian sama panjang adalah sepertiga (1/3)."),
            ("Pembilang", "Pada pecahan 1/4, angka 1 di bagian atas disebut …", ["Pembilang", "Penyebut", "Kelipatan", "Pengali"], "Angka bagian atas pecahan disebut pembilang."),
            ("Penyebut", "Pada pecahan 3/4, angka 4 di bagian bawah disebut …", ["Penyebut", "Pembilang", "Faktor", "Hasil bagi"], "Angka bagian bawah pecahan disebut penyebut."),
            ("3/4", "Tiga bagian dari empat bagian kue yang sama besar ditulis sebagai pecahan …", ["3/4", "4/3", "1/4", "1/3"], "3 bagian diambil dari 4 bagian sama besar ditulis 3/4."),
        ]
        b = bank[idx % len(bank)]
        prompt = b[1] if idx < len(bank) else f"[Pecahan {idx+1}] {b[1]}"
        return shuffle_question(prompt, b[0], [x for x in b[2] if x != b[0]], b[3], seed_prefix, source_mod)

    if kind == "fractions_calc":
        den = [3, 4, 5, 6, 8, 9, 10, 12][idx % 8]
        n1 = 1 + (idx % max(1, den - 2))
        n2 = 1 + ((idx + 1) % max(1, den - n1))
        if idx % 3 == 0:
            sum_n = n1 + n2
            prompt = f"Hasil penjumlahan pecahan berpenyebut sama {n1}/{den} + {n2}/{den} (pada latihan {name}) adalah …"
            ans = f"{sum_n}/{den}"
            wrongs = _str_distractors(ans, [f"{sum_n}/{den*2}", f"{max(1, n1)}/{den}", f"{sum_n + 1}/{den}"], [f"{sum_n + 2}/{den}", f"{max(1, sum_n - 1)}/{den}"])
            return shuffle_question(prompt, ans, wrongs, f"Untuk penyebut sama, jumlahkan pembilangnya: ({n1}+{n2})/{den} = {sum_n}/{den}.", seed_prefix, source_mod)
        if idx % 3 == 1:
            factor = 2 + (idx % 4)
            f_ans = f"{n1 * factor}/{den * factor}"
            prompt = f"Pecahan yang senilai dengan {n1}/{den} pada kartu angka ke-{idx+1} adalah …"
            wrongs = _str_distractors(f_ans, [f"{n1 * factor}/{den}", f"{n1}/{den * factor}", f"{n1 + 1}/{den + 1}"], [f"{n1 + factor}/{den + factor}", f"{n1 * factor + 1}/{den * factor}"])
            return shuffle_question(prompt, f_ans, wrongs, f"Kalikan pembilang dan penyebut dengan {factor}: ({n1}x{factor})/({den}x{factor}) = {f_ans}.", seed_prefix, source_mod)
        diff_pairs = [(2, 3), (2, 5), (3, 4), (3, 5), (4, 5), (2, 7), (3, 7), (4, 9), (5, 6), (3, 8), (4, 7), (2, 9)]
        d1, d2 = diff_pairs[idx % len(diff_pairs)]
        na = 1 if idx % 2 == 0 else min(2, d1 - 1)
        fr = Fraction(na, d1) + Fraction(1, d2)
        ans = f"{fr.numerator}/{fr.denominator}"
        prompt = f"Hasil penjumlahan pecahan {na}/{d1} + 1/{d2} dalam bentuk sederhana adalah …"
        wrongs = _str_distractors(ans, [f"{na + 1}/{d1 + d2}", f"1/{d1 * d2}", f"{fr.numerator + 1}/{fr.denominator + 1}"], [f"{fr.numerator + 2}/{fr.denominator}", f"{na + 2}/{d1 * d2}"])
        return shuffle_question(prompt, ans, wrongs, f"Samakan penyebut menjadi KPK({d1},{d2}) lalu jumlahkan sehingga hasilnya {ans}.", seed_prefix, source_mod)

    if kind == "geometry_area_perim":
        if idx % 3 == 0:
            s = 4 + (idx % 9)
            per = 4 * s
            prompt = f"Sebuah taman berbentuk persegi bersisi {s} meter. Keliling taman tersebut adalah … m."
            return shuffle_question(prompt, str(per), _num_distractors(per, [s * s - per if s * s != per else 4, -4, 4], 4), f"Keliling persegi = 4 x sisi = 4 x {s} = {per} m.", seed_prefix, source_mod)
        if idx % 3 == 1:
            p_len = 7 + (idx % 7)
            l_len = 3 + (idx % 5)
            luas = p_len * l_len
            prompt = f"Meja belajar berbentuk persegi panjang dengan panjang {p_len} cm dan lebar {l_len} cm. Luas meja tersebut adalah … cm²."
            return shuffle_question(prompt, str(luas), _num_distractors(luas, [2 * (p_len + l_len) - luas if 2 * (p_len + l_len) != luas else 5, -p_len, l_len], 4), f"Luas persegi panjang = panjang x lebar = {p_len} x {l_len} = {luas} cm².", seed_prefix, source_mod)
        p_len = 8 + (idx % 6)
        l_len = 4 + (idx % 4)
        kel = 2 * (p_len + l_len)
        prompt = f"Lapangan berbentuk persegi panjang dengan panjang {p_len} m dan lebar {l_len} m. Keliling lapangan adalah … m."
        return shuffle_question(prompt, str(kel), _num_distractors(kel, [p_len + l_len - kel, 4, -4], 4), f"Keliling persegi panjang = 2 x ({p_len} + {l_len}) = {kel} m.", seed_prefix, source_mod)

    if kind == "kpk_fpb":
        pairs = [
            (4, 6), (6, 8), (8, 12), (9, 12), (10, 15), (12, 18), (6, 9), (12, 16),
            (15, 20), (14, 21), (8, 10), (16, 24), (12, 15), (18, 24), (20, 30), (10, 12), (9, 15),
        ]
        a, b = pairs[idx % len(pairs)]
        import math
        g = math.gcd(a, b)
        lcm = (a * b) // g
        if idx % 2 == 0:
            prompt = f"Kelipatan Persekutuan Terkecil (KPK) dari {a} dan {b} adalah …"
            return shuffle_question(prompt, str(lcm), _num_distractors(lcm, [g - lcm if g != lcm else 6, a, -2], 2), f"KPK({a}, {b}) = {lcm} karena {lcm} bilangan terkecil yang habis dibagi {a} dan {b}.", seed_prefix, source_mod)
        prompt = f"Faktor Persekutuan Terbesar (FPB) dari {a} dan {b} adalah …"
        return shuffle_question(prompt, str(g), _num_distractors(g, [lcm - g if lcm != g else 4, 1, -1], 1), f"FPB({a}, {b}) = {g} karena {g} faktor terbesar yang membagi habis {a} dan {b}.", seed_prefix, source_mod)

    if kind == "volume_box":
        if idx % 2 == 0:
            s = 2 + (idx % 17)
            vol = s ** 3
            box = ["kubus mainan", "kotak kayu kubus", "wadah kubus", "kardus kubus"][(idx // 2) % 4]
            prompt = f"Sebuah {box} memiliki panjang rusuk {s} cm. Volume kubus tersebut adalah … cm³."
            return shuffle_question(prompt, str(vol), _num_distractors(vol, [s * s - vol if s * s != vol else 10, 6 * s * s - vol if 6 * s * s != vol else 12, -s], 8), f"Volume kubus = s x s x s = {s} x {s} x {s} = {vol} cm³.", seed_prefix, source_mod)
        p_len = 5 + ((idx // 2) % 11)
        l_len = 3 + ((idx // 3) % 7)
        t_len = 2 + ((idx // 5) % 5)
        vol = p_len * l_len * t_len
        prompt = f"Akuarium berbentuk balok milik {names[idx % 13]} berukuran panjang {p_len} cm, lebar {l_len} cm, dan tinggi {t_len} cm. Volume akuarium adalah … cm³."
        return shuffle_question(prompt, str(vol), _num_distractors(vol, [p_len * l_len - vol if p_len * l_len != vol else 12, 10, -10], 10), f"Volume balok = p x l x t = {p_len} x {l_len} x {t_len} = {vol} cm³.", seed_prefix, source_mod)

    if kind == "integers_6":
        a = -8 + (idx % 7)
        b = 5 + (idx % 9)
        if idx % 3 == 0:
            ans = a + b
            prompt = f"Suhu ruang pendingin mula-mula {a}°C, lalu naik {b}°C. Suhu ruang sekarang menjadi …°C."
            return shuffle_question(prompt, str(ans), _num_distractors(ans, [-b, 2, -2]), f"{a} + {b} = {ans}°C.", seed_prefix, source_mod)
        if idx % 3 == 1:
            ans = a - b
            prompt = f"Hasil dari ({a}) - {b} pada garis bilangan adalah …"
            return shuffle_question(prompt, str(ans), _num_distractors(ans, [2 * b, -1, 1]), f"Mulai di {a} lalu bergeser {b} langkah ke kiri menghasilkan {ans}.", seed_prefix, source_mod)
        x = -(2 + (idx % 5))
        y = 3 + (idx % 4)
        ans = x * y
        prompt = f"Hasil perkalian bilangan bulat ({x}) x {y} adalah …"
        return shuffle_question(prompt, str(ans), _num_distractors(ans, [-2 * ans, 2, -2]), f"Bilangan negatif dikali positif menghasilkan negatif: ({x}) x {y} = {ans}.", seed_prefix, source_mod)

    if kind == "circle_stats_6":
        if idx % 2 == 0:
            r = 7 * (1 + ((idx // 2) % 9))
            obj = ["roda", "tutup toples", "kolam taman", "cermin bundar", "piring saji"][(idx // 2) % 5]
            if idx % 4 == 0:
                kel = 2 * 22 * (r // 7)
                prompt = f"Sebuah {obj} berjari-jari {r} cm (gunakan π = 22/7). Keliling lingkaran tersebut adalah … cm."
                return shuffle_question(prompt, str(kel), _num_distractors(kel, [22, -11, 44], 10), f"K = 2 x π x r = 2 x 22/7 x {r} = {kel} cm.", seed_prefix, source_mod)
            luas = 22 * r * (r // 7)
            prompt = f"Sebuah {obj} berjari-jari {r} cm (gunakan π = 22/7). Luas lingkarannya adalah … cm²."
            return shuffle_question(prompt, str(luas), _num_distractors(luas, [-22, 44, -44], 20), f"L = π x r x r = 22/7 x {r} x {r} = {luas} cm².", seed_prefix, source_mod)
        base_sets = [
            [6, 7, 8, 9, 10],
            [5, 7, 7, 8, 8, 7],
            [4, 6, 8, 10, 12],
            [6, 8, 8, 9, 9],
            [7, 7, 8, 9, 9],
            [5, 6, 7, 8, 9],
            [10, 12, 14, 16, 18],
        ]
        arr = base_sets[(idx // 2) % len(base_sets)]
        mean = sum(arr) // len(arr) if sum(arr) % len(arr) == 0 else round(sum(arr) / len(arr), 1)
        prompt = f"Nilai latihan siswa kelompok {names[idx % 13]} adalah {', '.join(map(str, arr))}. Rata-rata hitung (mean) nilai tersebut adalah …"
        wrongs = _str_distractors(
            str(mean),
            [str(min(arr)), str(max(arr)), str(round(float(mean) + 1, 1)).removesuffix(".0")],
            ["6", "7", "8", "9", "10", "11"],
        )
        return shuffle_question(prompt, str(mean), wrongs, f"Mean = jumlah data ({sum(arr)}) dibagi banyak data ({len(arr)}) = {mean}.", seed_prefix, source_mod)

    # Multi-purpose calculation fallback (4-digit ops, speed, ratio, decimal)
    if kind in ("speed_ratio", "thousand_ops"):
        if kind == "thousand_ops":
            a = 1200 + idx * 135
            b = 450 + idx * 45
            ans = a + b if idx % 2 == 0 else a - b
            op = "+" if idx % 2 == 0 else "-"
            prompt = f"Hasil perhitungan bilangan ribuan {a} {op} {b} adalah …"
            return shuffle_question(prompt, str(ans), _num_distractors(ans, [100, -100, 10], 100), f"{a} {op} {b} = {ans}.", seed_prefix, source_mod)
        v = 30 + (idx % 7) * 10
        t = 2 + ((idx // 7) % 5)
        vehicle = ["Mobil", "Bus sekolah", "Kereta lokal", "Kapal motor"][idx % 4]
        s = v * t
        prompt = f"{vehicle} yang dinaiki {name} melaju dengan kecepatan {v} km/jam selama {t} jam. Jarak yang ditempuh adalah … km."
        return shuffle_question(prompt, str(s), _num_distractors(s, [v, -20, 10], 10), f"Jarak = kecepatan x waktu = {v} x {t} = {s} km.", seed_prefix, source_mod)

    # Default arithmetic fallback guaranteed valid
    a = 10 + idx * 2
    b = 5 + (idx % 7)
    ans = a + b
    return shuffle_question(
        f"Dalam soal nomor {idx+1}, hasil dari {a} + {b} adalah …",
        str(ans),
        _num_distractors(ans, [1, -1, 10], 1),
        f"{a} + {b} = {ans}.",
        seed_prefix,
        source_mod,
    )


MATH_SYLLABUS: dict[int, list[tuple[str, str, str, str, str]]] = {
    # (title, topic, objective, skill_kind, explanation_body)
    1: [
        ("Membilang Benda 1 sampai 10", "Bilangan 1–10", "MTK-1-01: Membilang dan menuliskan lambang bilangan 1 sampai 10.", "count_1_10", "Menghitung benda dimulai dari 1 secara berurutan sampai benda terakhir."),
        ("Penjumlahan Bilangan sampai 10", "Penjumlahan Dasar", "MTK-1-02: Menjumlahkan dua bilangan cacah hasil maksimal 10.", "add_10", "Penjumlahan menggabungkan dua kelompok benda menjadi lebih banyak."),
        ("Pengurangan Bilangan sampai 10", "Pengurangan Dasar", "MTK-1-03: Menghitung pengurangan bilangan cacah s.d. 10.", "sub_10", "Pengurangan terjadi saat benda diambil, diberikan, atau berkurang."),
        ("Mengenal Bangun Datar Sederhana", "Bangun Datar", "MTK-1-04: Mengenal segitiga, segi empat, dan lingkaran di sekitar.", "shapes_basic", "Segitiga bersisi 3, segi empat bersisi 4, dan lingkaran berbentuk bundar."),
        ("Bilangan 11 sampai 20", "Bilangan 11–20", "MTK-1-05: Membaca dan menulis nama serta lambang bilangan 11–20.", "count_11_20", "Bilangan 11 sampai 20 dibaca dengan akhiran belas kecuali dua puluh."),
        ("Penjumlahan dan Pengurangan s.d. 20", "Operasi s.d. 20", "MTK-1-06: Menyelesaikan penjumlahan dan pengurangan hasil maksimal 20.", "addsub_20", "Gunakan hitungan maju untuk menambah dan hitungan mundur untuk mengurangi."),
        ("Membandingkan Panjang Benda", "Pengukuran Panjang", "MTK-1-07: Membandingkan benda lebih panjang, lebih pendek, atau sama panjang.", "compare_length", "Ujung benda disejajarkan atau diukur dengan satuan tidak baku seperti jengkal."),
        ("Pola Bilangan dan Gambar Sederhana", "Pola Bilangan", "MTK-1-08: Melanjutkan pola bilangan naik maupun pola bentuk.", "order_pattern", "Amati selisih tetap antarbilangan berurutan untuk menebak suku berikutnya."),
        ("Nilai Tempat Puluhan dan Satuan", "Nilai Tempat", "MTK-1-09: Menentukan puluhan dan satuan pada bilangan dua angka.", "place_value_2", "Angka di sebelah kiri adalah puluhan dan angka kanan adalah satuan."),
        ("Membandingkan Berat Benda", "Pengukuran Berat", "MTK-1-10: Membandingkan berat benda secara langsung dan tak baku.", "weight_compare", "Benda yang membuat timbangan turun ke bawah berarti lebih berat."),
        ("Mengenal Waktu, Hari, dan Bulan", "Waktu dan Kalender", "MTK-1-11: Mengenal urutan pagi-malam, hari dalam sepekan, dan bulan.", "time_day", "Satu minggu berisi 7 hari berurutan mulai Senin sampai Minggu."),
        ("Membaca Diagram Gambar Sederhana", "Data Sederhana", "MTK-1-12: Membaca dan menghitung data dari tabel atau gambar benda.", "pictogram", "Data membantu kita melihat benda mana yang paling banyak atau sedikit."),
    ],
    2: [
        ("Bilangan 1 sampai 100 dan Nilai Tempat", "Bilangan s.d. 100", "MTK-2-01: Membaca serta menentukan puluhan dan satuan sampai 100.", "place_value_2", "Sepuluh kelompok satuan bernilai satu puluhan atau 10."),
        ("Penjumlahan Bersusun sampai 100", "Penjumlahan 2 Angka", "MTK-2-02: Menghitung penjumlahan bilangan dua angka.", "addsub_100", "Jumlahkan angka satuan dengan satuan dan puluhan dengan puluhan."),
        ("Pengurangan Bersusun sampai 100", "Pengurangan 2 Angka", "MTK-2-03: Menyelesaikan pengurangan dua angka sehari-hari.", "addsub_100", "Kurangkan satuan dahulu lalu kurangkan puluhan."),
        ("Mengenal Nilai Uang Rupiah", "Uang dan Belanja", "MTK-2-04: Menghitung total uang dan kembalian belanja sederhana.", "money_rp", "Nilai mata uang Rupiah ditotal untuk mengetahui jumlah belanja atau kembalian."),
        ("Mengukur Panjang dengan Meter dan cm", "Panjang Baku", "MTK-2-05: Mengonversi satuan meter (m) ke sentimeter (cm) dan sebaliknya.", "length_cm_m", "1 meter tepat sama dengan 100 sentimeter."),
        ("Perkalian sebagai Penjumlahan Berulang", "Perkalian Dasar", "MTK-2-06: Mengubah penjumlahan berulang menjadi kalimat perkalian.", "mult_basic", "Tiga wadah berisi masing-masing 4 bola berarti 3 x 4 = 12."),
        ("Pembagian sebagai Pengurangan Berulang", "Pembagian Dasar", "MTK-2-07: Membagi bilangan sama rata menggunakan pembagian.", "div_basic", "Pembagian membagi sejumlah benda sama rata kepada beberapa kelompok."),
        ("Mengenal Bangun Ruang Dasar", "Bangun Ruang", "MTK-2-08: Membedakan kubus, balok, tabung, kerucut, dan bola.", "space_3d", "Bangun ruang memiliki ruang/isi seperti kotak balok, kaleng tabung, dan bola."),
        ("Membaca Jam Tepat dan Setengah Jam", "Jam Dinding", "MTK-2-09: Membaca pukul tepat (.00) dan lewat setengah jam (.30).", "clock_read", "Jarum panjang di angka 12 berarti tepat jam penuh, di angka 6 berarti lewat 30 menit."),
        ("Pecahan Setengah, Sepertiga, Seperempat", "Pecahan Awal", "MTK-2-10: Mengenal pecahan 1/2, 1/3, dan 1/4 dari benda utuh.", "fractions_intro", "Pecahan muncul saat satu benda dibagi menjadi bagian sama besar."),
        ("Mengukur Berat dalam Kilogram dan Gram", "Berat Baku", "MTK-2-11: Membandingkan berat benda bersatuan baku.", "weight_compare", "1 kilogram sama dengan 1.000 gram saat menimbang buah atau beras."),
        ("Menyajikan Data Turus dan Tabel", "Tabel Data", "MTK-2-12: Menghitung data dan membandingkan selisih dari tabel.", "pictogram", "Tabel memudahkan membaca jumlah tertinggi, terendah, dan selisihnya."),
    ],
    3: [
        ("Bilangan Ribuan dan Nilai Tempat", "Bilangan Ribuan", "MTK-3-01: Menghitung penjumlahan dan pengurangan bilangan ratusan-ribuan.", "thousand_ops", "Bilangan 4 angka terdiri atas ribuan, ratusan, puluhan, dan satuan."),
        ("Operasi Penjumlahan dan Pengurangan Ribuan", "Operasi 4 Angka", "MTK-3-02: Menyelesaikan penjumlahan dan pengurangan bersusun ribuan.", "thousand_ops", "Sejajarkan nilai tempat saat menjumlahkan atau mengurangkan bilangan besar."),
        ("Perkalian Bilangan Dua Kali Satu Angka", "Perkalian Lanjut", "MTK-3-03: Mengalikan bilangan dengan tepat pada konteks kelas.", "mult_basic", "Gunakan sifat pertukaran a x b = b x a untuk mempermudah hitungan."),
        ("Pembagian Tanpa Sisa", "Pembagian Lanjut", "MTK-3-04: Menyelesaikan pembagian rata bilangan dua angka.", "div_basic", "Pembagian adalah kebalikan perkalian."),
        ("Mengenal Pecahan Berpenyebut Sama", "Pecahan Kelas 3", "MTK-3-05: Membaca pecahan sederhana beserta pembilang dan penyebutnya.", "fractions_intro", "Pembilang di atas menunjukkan bagian terpilih; penyebut di bawah menunjukkan total bagian."),
        ("Konversi Panjang Meter dan Sentimeter", "Satuan Panjang", "MTK-3-06: Mengubah satuan m ke cm dan memecahkan masalah panjang.", "length_cm_m", "Setiap turun dari meter ke sentimeter dikali 100."),
        ("Satuan Berat dan Timbangan", "Satuan Berat", "MTK-3-07: Membandingkan serta menghitung selisih ukuran berat.", "weight_compare", "Pastikan satuan berat kedua benda disamakan sebelum membandingkan."),
        ("Membaca Jam hingga Menit", "Pengukuran Waktu", "MTK-3-08: Membaca jarum jam penuh dan setengah jam.", "clock_read", "1 jam = 60 menit; setengah jam = 30 menit."),
        ("Sifat Bangun Datar Persegi dan Persegi Panjang", "Bangun Datar", "MTK-3-09: Mengenali ciri sisi bangun datar dan sudutnya.", "shapes_basic", "Persegi punya 4 sisi sama panjang; segitiga punya 3 sisi."),
        ("Keliling Bangun Datar Persegi dan Persegi Panjang", "Keliling", "MTK-3-10: Menghitung keliling bangun datar beraturan.", "geometry_area_perim", "Keliling didapat dengan menjumlahkan panjang seluruh sisi luar bangun."),
        ("Membaca Piktogram Data Kelas", "Piktogram", "MTK-3-11: Menginterpretasi piktogram dan selisih antar kategori.", "pictogram", "Periksa keterangan satu gambar mewakili berapa siswa."),
        ("Masalah Belanja dan Nilai Uang", "Aplikatif Uang", "MTK-3-12: Menghitung total belanja serta uang kembalian.", "money_rp", "Hitung harga barang terlebih dahulu sebelum dikurangkan dari uang bayar."),
    ],
    4: [
        ("Bilangan Cacah Besar s.d. 10.000", "Bilangan Cacah", "MTK-4-01: Mengoperasikan bilangan cacah ribuan dalam soal cerita.", "thousand_ops", "Operasi hitung bilangan sampai puluhan ribu memperhatikan nilai tempatnya."),
        ("Kelipatan Persekutuan Terkecil & Faktor", "KPK dan FPB", "MTK-4-02: Menentukan KPK dan FPB dua bilangan sederhana.", "kpk_fpb", "KPK membantu menentukan kapan dua jadwal bertemu lagi; FPB membantu membagi rata."),
        ("Mengenal Pecahan Sederhana", "Pecahan", "MTK-4-03: Mengenal pecahan sederhana, pembilang, penyebut, serta membandingkan pecahan.", "fractions_intro", "Pecahan menunjukkan bagian dari satu benda yang dibagi sama besar."),
        ("Pecahan Senilai dan Operasi Pecahan", "Pecahan Senilai", "MTK-4-04: Menemukan pecahan senilai dan menjumlahkan pecahan.", "fractions_calc", "Mengalikan atau membagi pembilang-penyebut dengan angka sama menghasilkan pecahan senilai."),
        ("Pola Gambar dan Pola Bilangan", "Pola Matematika", "MTK-4-05: Menentukan aturan pola bilangan naik secara teratur.", "order_pattern", "Cari selisih tetap antara dua suku berurutan."),
        ("Pengukuran Panjang Baku & Konversi", "Satuan Panjang", "MTK-4-06: Mengubah satuan m ke cm dalam pengukuran objek.", "length_cm_m", "1 m = 100 cm berlaku untuk panjang ruang, tali, dan papan."),
        ("Volume Bangun Ruang Kubus & Balok Dasar", "Pengukuran Volume", "MTK-4-07: Menghitung volume kubus satuan dan balok.", "volume_box", "Volume menyatakan besar ruang isi di dalam bangun tiga dimensi."),
        ("Keliling dan Luas Bangun Datar", "Geometri Dasar", "MTK-4-08: Menghitung keliling dan luas persegi serta persegi panjang.", "geometry_area_perim", "Keliling menjumlahkan semua sisi, sedangkan luas mengalikan sisi yang tegak lurus."),
        ("Unsur dan Ciri Bangun Ruang", "Geometri Ruang", "MTK-4-09: Membedakan sifat sisi, rusuk, dan bentuk bangun ruang.", "space_3d", "Kubus bersisi 6 persegi, balok punya pasangan sisi persegi panjang, bola bersisi lengkung."),
        ("Sudut dan Pengukuran Waktu Jam", "Sudut & Waktu", "MTK-4-10: Membaca posisi jarum jam serta perubahan waktunya.", "clock_read", "Setiap pergeseran jarum panjang 30 menit membentuk garis lurus setengah putaran."),
        ("Diagram Batang dan Tabel Data", "Statistika Dasar", "MTK-4-11: Membaca frekuensi tertinggi, jumlah total, dan selisih tabel.", "pictogram", "Bandingkan tinggi batang atau angka frekuensi setiap kategori."),
        ("Strategi Hitung Uang dan Kembalian", "Literasi Keuangan", "MTK-4-12: Menghitung total harga barang dan kembalian Rupiah.", "money_rp", "Teliti satuan ribuan saat menghitung pembayaran tunai."),
    ],
    5: [
        ("Operasi Bilangan Cacah hingga Ratusan Ribu", "Bilangan Besar", "MTK-5-01: Menyelesaikan operasi penjumlahan dan pengurangan ribuan.", "thousand_ops", "Gunakan pengelompokan nilai tempat untuk menghindari salah geser angka."),
        ("KPK dan FPB dalam Pemecahan Masalah", "KPK & FPB", "MTK-5-02: Menentukan KPK dan FPB dua bilangan dua angka.", "kpk_fpb", "Faktor prima mempermudah mencari KPK dan FPB sekaligus."),
        ("Penjumlahan Pecahan Penyebut Berbeda", "Operasi Pecahan", "MTK-5-03: Menyamakan penyebut pecahan memakai KPK sebelum dijumlahkan.", "fractions_calc", "Samakan penyebutnya terlebih dahulu baru jumlahkan pembilangnya."),
        ("Perkalian dan Pembagian Bilangan", "Operasi Hitung", "MTK-5-04: Memecahkan perkalian bertingkat dalam soal cerita.", "mult_basic", "Perkalian memodelkan pengulangan kelompok berukuran sama."),
        ("Pembagian Rata dan Sisa Nol", "Pembagian Lanjut", "MTK-5-05: Menyelesaikan pembagian pada konteks pembagian barang.", "div_basic", "Pastikan hasil bagi dikalikan pembagi kembali sama dengan bilangan semula."),
        ("Kecepatan, Jarak, dan Waktu", "Kecepatan", "MTK-5-06: Menghitung jarak tempuh dari kecepatan dan lama perjalanan.", "speed_ratio", "Jarak = kecepatan dikali waktu tempuh dengan satuan konsisten."),
        ("Keliling dan Luas Bangun Persegi & Panjang", "Luas & Keliling", "MTK-5-07: Menghitung luas dan keliling bangun datar majemuk dasar.", "geometry_area_perim", "Pisahkan bangun gabungan atau hitung masing-masing sisi panjang dan lebarnya."),
        ("Ciri dan Rusuk Bangun Ruang", "Geometri 3D", "MTK-5-08: Mengidentifikasi jumlah sisi, rusuk, dan bentuk bangun ruang.", "space_3d", "Rusuk adalah ruas garis pertemuan dua bidang sisi bangun ruang."),
        ("Volume Kubus dan Balok", "Volume", "MTK-5-09: Menghitung volume kubus dan balok bersatuan sentimeter kubik.", "volume_box", "Volume kubus = r x r x r dan volume balok = p x l x t."),
        ("Pola Barisan Bilangan", "Pola Lanjut", "MTK-5-10: Menentukan suku berikutnya pada barisan bertingkat konstan.", "order_pattern", "Catat selisih antarsuku agar aturan penambahan langsung terlihat."),
        ("Penafsiran Tabel dan Piktogram", "Data Kelas 5", "MTK-5-11: Menarik kesimpulan kuantitatif dari tabel dan piktogram.", "pictogram", "Cermati selisih antar kategori sebelum menarik kesimpulan."),
        ("Konversi Satuan Panjang Baku", "Satuan Panjang", "MTK-5-12: Mengonversi m ke cm dalam masalah bangun.", "length_cm_m", "Tangga satuan panjang turun 2 tingkat berarti kali 100."),
    ],
    6: [
        ("Bilangan Bulat dan Garis Bilangan", "Bilangan Bulat", "MTK-6-01: Mengoperasikan bilangan bulat positif dan negatif.", "integers_6", "Bilangan negatif terletak di sebelah kiri nol pada garis bilangan."),
        ("Operasi Hitung Campuran Ribuan", "Hitung Campuran", "MTK-6-02: Menghitung operasi jumlah dan kurang bilangan cacah besar.", "thousand_ops", "Kerjakan secara teliti dari kiri ke kanan untuk jumlah dan selisih setara."),
        ("Operasi Hitung Pecahan Lanjut", "Pecahan Lanjut", "MTK-6-03: Menjumlahkan dan menyederhanakan pecahan berpenyebut beda.", "fractions_calc", "Selalu sederhanakan pecahan ke bentuk terkecil dengan FPB."),
        ("Faktor Persekutuan dan Kelipatan Soal Cerita", "FPB & KPK Lanjut", "MTK-6-04: Menggunakan KPK dan FPB dalam penjadwalan dan pembagian paket.", "kpk_fpb", "Soal 'setiap beberapa hari bertemu bersama' memakai KPK; 'membagi kemasan sama banyak' memakai FPB."),
        ("Lingkaran dan Statistika Mean", "Lingkaran & Mean", "MTK-6-05: Menghitung keliling/luas lingkaran (π=22/7) dan rata-rata data.", "circle_stats_6", "Keliling = 2 π r, Luas = π r², dan Mean = jumlah data dibagi banyak data."),
        ("Volume Kubus dan Balok Terapan", "Volume Lanjut", "MTK-6-06: Menghitung volume wadah kubus dan balok.", "volume_box", "Satuan panjang, lebar, tinggi harus sama sebelum mengalikan volume."),
        ("Luas dan Keliling Bangun Datar", "Bangun Datar", "MTK-6-07: Menentukan luas dan keliling daerah persegi panjang dan persegi.", "geometry_area_perim", "Persegi panjang L = p x l; K = 2(p + l)."),
        ("Kecepatan, Jarak, dan Perjalanan", "Rasio & Kecepatan", "MTK-6-08: Memecahkan masalah kecepatan rata-rata dan jarak tempuh.", "speed_ratio", "Jika waktu berjalan dalam jam dan kecepatan km/jam, kalikan untuk mendapat kilometer."),
        ("Sifat Bangun Ruang Prisma, Tabung, Kerucut", "Bangun Ruang 6", "MTK-6-09: Membandingkan ciri sisi dan rusuk bangun ruang lengkung-datar.", "space_3d", "Tabung dan kerucut memiliki alas berbentuk lingkaran; bola tidak bersudut."),
        ("Bilangan Bulat pada Suhu & Ketinggian", "Aplikasi Negatif", "MTK-6-10: Menghitung selisih dan perkalian bilangan bertanda.", "integers_6", "Kenaikan suhu berarti penjumlahan; penurunan suhu berarti pengurangan."),
        ("Pengolahan Data dan Piktogram", "Statistika", "MTK-6-11: Membandingkan frekuensi terbesar, jumlah total, dan selisih data.", "pictogram", "Data rapi memudahkan pengambilan keputusan di kelas."),
        ("Masalah Pecahan dan Uang", "Numerasi Terpadu", "MTK-6-12: Memecahkan soal pembelian dengan nominal Rupiah.", "money_rp", "Pastikan jumlah uang bayar mencukupi sebelum menghitung kembalian."),
    ],
}


def build_all_math_units() -> list[dict[str, Any]]:
    from app.db.content import LESSONS as LEGACY_LESSONS

    all_units: list[dict[str, Any]] = []
    for grade, modules in MATH_SYLLABUS.items():
        pair_units: list[dict[str, Any]] = []
        uts_questions: list[list[Any]] = []
        uas_questions: list[list[Any]] = []
        cp_ref = CP_FASE[grade]

        for m_idx, (title, topic, obj, skill, core_rule) in enumerate(modules, start=1):
            seed_base = f"SD:{grade}:matematika:{m_idx}"
            # Preserve curated ID 1 (Kelas 4 Mod 3) & ID 5 (Kelas 4 Mod 8) verbatim content + 12 questions!
            legacy_id = None
            image_url = ""
            audio_url = ""
            if grade == 4 and m_idx == 3:
                legacy = LEGACY_LESSONS[0]
                legacy_id = 1
                image_url = legacy["image"]
                audio_url = "/rekaman-1.wav"
                qs = [
                    [q[0], q[1], q[2], f"Pembahasan: {q[1][q[2]]} adalah jawaban yang benar untuk konsep {legacy['topic']}."]
                    for q in legacy["questions"]
                ]
                paragraphs = [legacy["original_content"]]
                summary_text = legacy["adaptations"]["summary"]
                simplified_text = legacy["adaptations"]["simplified"]
                worked_ex = "Potong satu kue menjadi 4 bagian sama besar. Mengambil 1 potong artinya 1/4: angka 1 pembilang dan angka 4 penyebut."
            elif grade == 4 and m_idx == 8:
                legacy = LEGACY_LESSONS[4]
                legacy_id = 5
                image_url = legacy["image"]
                audio_url = "/rekaman-1.wav"
                qs = [
                    [q[0], q[1], q[2], f"Pembahasan: {q[1][q[2]]} merupakan hasil hitung keliling atau luas yang tepat."]
                    for q in legacy["questions"]
                ]
                paragraphs = [legacy["original_content"]]
                summary_text = legacy["adaptations"]["summary"]
                simplified_text = legacy["adaptations"]["simplified"]
                worked_ex = "Persegi bersisi 5 cm: Keliling = 4 x 5 = 20 cm, Luas = 5 x 5 = 25 cm²."
            else:
                qs = []
                seen = set()
                attempt = 0
                while len(qs) < 12 and attempt < 600:
                    item = _topic_question(skill, attempt, f"{seed_base}:{attempt}")
                    if item[0].lower() not in seen:
                        seen.add(item[0].lower())
                        qs.append(item)
                    attempt += 1
                if len(qs) < 12:
                    raise ValueError(f"Math skill {skill} hanya menghasilkan {len(qs)} soal di Kelas {grade} Mod {m_idx}")
                ex_q = qs[0]
                worked_ex = f"Contoh soal: {ex_q[0]} Penyelesaian: {ex_q[3]}"
                paragraphs = [
                    f"Materi Matematika Kelas {grade} SD kali ini membahas {title} pada topik {topic}.",
                    f"{core_rule} Pemahaman konsep yang terstruktur membantu siswa menyelesaikan masalah sehari-hari dengan langkah yang jelas.",
                    worked_ex,
                ]
                summary_text = f"{title}: {core_rule}"
                simplified_text = f"{core_rule} Contoh: {ex_q[3]}"

            rec = build_module_record(
                grade=grade,
                subject_key="matematika",
                subject_name="Matematika",
                module_number=m_idx,
                title=title,
                topic=topic,
                learning_objective=obj,
                cp_reference=cp_ref,
                paragraphs=paragraphs,
                worked_example=worked_ex,
                summary_text=summary_text,
                simplified_text=simplified_text,
                questions=qs,
                legacy_id=legacy_id,
                image_url=image_url,
                audio_url=audio_url,
            )
            pair_units.append(rec)

            used_in_mod = {q[0].lower() for q in qs}
            if m_idx <= 6:
                u_cnt = 0
                offset = 40
                while u_cnt < 2 and offset < 600:
                    cand = _topic_question(skill, offset, f"{seed_base}:uts:{offset}", source_mod=m_idx)
                    if cand[0].lower() not in used_in_mod and cand[0].lower() not in {x[0].lower() for x in uts_questions}:
                        used_in_mod.add(cand[0].lower())
                        uts_questions.append(cand)
                        u_cnt += 1
                    offset += 1
                if u_cnt < 2:
                    raise ValueError(f"Math UTS skill {skill} kurang soal unik di Kelas {grade} Mod {m_idx}")

            offset_uas = 120
            while offset_uas < 700:
                cand_uas = _topic_question(skill, offset_uas, f"{seed_base}:uas:{offset_uas}", source_mod=m_idx)
                if (
                    cand_uas[0].lower() not in used_in_mod
                    and cand_uas[0].lower() not in {x[0].lower() for x in uts_questions}
                    and cand_uas[0].lower() not in {x[0].lower() for x in uas_questions}
                ):
                    uas_questions.append(cand_uas)
                    break
                offset_uas += 1
            else:
                raise ValueError(f"Math UAS skill {skill} gagal menemukan soal unik di Kelas {grade} Mod {m_idx}")

        pair_units.append(
            build_exam_record(
                grade=grade,
                subject_key="matematika",
                subject_name="Matematika",
                activity_type="uts",
                cp_reference=cp_ref,
                questions=uts_questions,
            )
        )
        pair_units.append(
            build_exam_record(
                grade=grade,
                subject_key="matematika",
                subject_name="Matematika",
                activity_type="uas",
                cp_reference=cp_ref,
                questions=uas_questions,
            )
        )
        validate_pair_package(pair_units, f"SD Kelas {grade} Matematika")
        all_units.extend(pair_units)

    return all_units
