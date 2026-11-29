# RUNTUH! Bengkel Jembatan

Sandbox fisika Indonesia: bangun jembatan, menara, dan kendaraan dari balok,
tali, dan roda di atas jurang bersungai — lalu uji sampai runtuh.

## Cara main

- **Seret mouse** untuk memasang balok kayu / baja / tali antar titik
  (menempel ke baut jangkar kuning di tebing atau ke sambungan lain).
- **Klik** untuk menaruh roda, bola besi, atau peti.
- **1–7**: pilih alat. **T**: uji beban (bola 50 kg meluncur dari tebing kiri).
  **W**: angin. **E**: gempa. **G**: gravitasi on/off. **P / Spasi**: jeda.
  **C**: bersihkan bengkel. **M**: suara. **H**: bantuan.
- Balok patah bila sambungannya terlipat terlalu jauh dari bentuk awalnya
  (kayu 18°, baja 12°) atau tertarik melewati batasnya — warnanya memerah dulu.

## Tantangan

1. **JEMBATAN JURANG** — loloskan bola uji 50 kg ke seberang.
2. **MENARA TINGGI** — susun menara setinggi mungkin.
3. **KENDARAAN** — rakit kendaraan beroda, meluncur sejauh mungkin.

Anggaran 60: kayu 1, tali 1, roda/bola/peti 2, baja 3. Rekor tersimpan lokal.

## Teknologi

Mesin fisika verlet tulisan sendiri (`game/src/physics.js`): titik + pengikat
jarak, tumbukan titik–segmen dan titik–balok, patah karena regangan dan
lipatan. Semua gambar digambar di canvas dalam kode, semua suara disintesis
WebAudio. Tanpa gambar/audio/library, tanpa network saat jalan.

## Menjalankan

```sh
node serve.ts            # http://localhost:8080
```

Screenshot staged: `?shot=build|collapse|vehicle|result&seed=7`.
Entry program: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.
