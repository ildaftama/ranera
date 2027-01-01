# Ranera: Memory of the Blue Banner
Web game Ranera. Terpisah sepenuhnya dari project lain: repositori ini punya situs dan project Firebase sendiri.

- `situs/`: yang ditayangkan. Halaman depan di akar, game di `situs/main/`. Jangan disunting tangan, selalu hasil rakitan.
- `alat/sumber/`: sumber halaman depan.
- `alat/rakit-web.py <zip game> <folder kosong>`: merakit `situs/` dari zip game terbaru.
- `firestore.rules`: aturan akses simpanan pemain.
- `.github/workflows/situs.yml`: menayangkan `situs/` ke GitHub Pages, hanya kalau dijalankan dari tab Actions.
