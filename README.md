# Ranera: Memory of the Blue Banner
Web game Ranera. Terpisah sepenuhnya dari project lain: repositori ini punya situs dan project Firebase sendiri.

- `situs/`: yang ditayangkan. Halaman depan di akar, game di `situs/main/`. Jangan disunting tangan, selalu hasil rakitan.
- `alat/sumber/`: sumber halaman depan, halaman admin (`admin/`), kredit, dan halaman data.
- `alat/awan/`: login Google, simpanan online, pencatat lama main, form saran, dan isi halaman admin. Dibundel ke `situs/awan/`.
- `alat/rakit-web.py <zip game> <folder kosong>`: merakit `situs/` dari zip game terbaru. Sekali saja sebelumnya: `npm i esbuild firebase` di folder `alat/`. Tambahkan `uji` di akhir untuk memakai emulator Firebase.
- `firestore.rules`: aturan akses data. Perubahan di sini harus diterbitkan juga di Firebase Console. Yang boleh membuka `/admin/` adalah akun Google yang emailnya menjadi nama dokumen di koleksi `admin` (diisi dari Firebase Console).
- `uji/`: uji aturan dan uji penyamaan simpanan dengan emulator.
- `.github/workflows/situs.yml`: menayangkan `situs/` ke GitHub Pages, hanya kalau dijalankan dari tab Actions.

## Rekaman cutscene dan rincian pemain

- `alat/suara/` berisi rekaman cutscene yang tidak ikut di zip game. `rakit-web.py` memakainya untuk mengisi yang kurang, dan berhenti kalau ada yang tidak ditemukan.
- `alat/awan/rinci.js` membaca quest, koin, dan lama nyata tiap hari di game. Hasilnya ditulis ke koleksi `rincian`, ditampilkan di halaman admin.
- Kalau `firestore.rules` berubah, terbitkan dulu di Firebase Console sebelum menayangkan situs.

## Versi terbaru otomatis

`rakit-web.py` memberi setiap rakitan kode versi (sidik isi situs) di `situs/versi.json` dan di tiap halaman. `alat/segar.js` membandingkan keduanya waktu halaman dibuka, lalu memuat ulang kalau berbeda. Halaman tidak dimuat ulang selagi orang bermain.
