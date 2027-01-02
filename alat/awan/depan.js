// Halaman depan: akun, kirim saran, dan tombol "Lanjutkan" kalau perangkat ini punya simpanan.
import { saatAkun, google, namaAkun, keluar, namaTamu, auth } from './dasar.js';
import { naikkan, adaBeda, kosongkan, meta } from './simpanan.js';
import { pilihIdentitas, punyaIdentitas } from './tamu.js';
import { tanya, jendelaSaran } from './jendela.js';
import { tombolPasang } from './pasang.js';
import { notifBalas } from './balas.js';
import { notifLayar } from './layar.js';
import { notifBaru } from './baru.js';
const $ = i => document.getElementById(i), b = $('akun'), s = b.firstElementChild; let u = null, sibuk = 0;
const tulis = x => { u = google(x); s.textContent = u ? namaAkun(u) : namaTamu() || 'Masuk'; b.title = u ? 'Akunmu' : namaTamu() ? 'Kau main sebagai tamu' : 'Masuk dengan Google atau sebagai tamu'; $('keluar').hidden = !u; }; saatAkun(tulis);
b.addEventListener('click', async () => {
  if (sibuk) return; $('ps').textContent = '';
  if (u) { if (await tanya(namaAkun(u), 'Kau sudah masuk. Permainan dan semua slotmu tersalin ke akun ini.', [['keluar', 'Keluar akun'], [0, 'Tutup', true]]) === 'keluar') keluarAkun(); return; }
  await pilihIdentitas(); tulis(auth.currentUser);
});
/* simpanan disalin dulu ke akun, baru dihapus dari perangkat ini. Kalau salinannya belum pasti, tidak jadi keluar */
async function keluarAkun() {
  if (sibuk || !u) return; $('ps').textContent = '';
  if (await tanya('Keluar dari akun?', 'Simpananmu tetap ada di akun, tetapi dihapus dari perangkat ini. Masuk lagi untuk melanjutkan.', [[1, 'Keluar'], [0, 'Batal', true]]) !== 1) return;
  const k = $('keluar'), m = meta(); sibuk = 1; k.disabled = true; k.textContent = 'Menyalin…'; let h = '';
  try { if (adaBeda()) { if (m.uid && m.uid !== u.uid) h = 'beda'; else { const q = await naikkan(u, VERSI_GAME); if (q.tahan || adaBeda()) h = 'beda'; } } } catch (e) { console.warn('keluar', e.code || e); h = 'putus'; }
  if (!h) { await keluar(); kosongkan(); location.reload(); return; }
  sibuk = 0; k.disabled = false; k.textContent = 'Keluar';
  if (h === 'putus') tanya('Belum bisa keluar', 'Simpanan terakhir belum tersalin ke akunmu. Periksa internetmu, lalu coba lagi.', [[1, 'Tutup', true]]);
  else if (await tanya('Belum bisa keluar', 'Simpanan di perangkat ini berbeda dengan yang ada di akunmu. Buka gamenya dulu untuk memilih yang mau dipakai, lalu keluar.', [[0, 'Tutup'], [1, 'Buka game', true]])) location.href = 'main/';
}
// tombol main: yang belum punya nama memilih tamu atau Google dulu
for (const a of document.querySelectorAll('.mulai')) a.addEventListener('click', async e => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); if (sibuk) return; sibuk = 1; try { if (!await punyaIdentitas()) { const v = await pilihIdentitas(); tulis(auth.currentUser); if (!v) return; } location.href = a.href; } finally { sibuk = 0; } });
$('keluar').addEventListener('click', keluarAkun);
notifLayar({ bisaPenuh: false }); notifBalas({ versi: 'web', kelas: 'dpn', tenang: () => !sibuk }); notifBaru({ kelas: 'dpn', tenang: () => !sibuk });
$('bSaran').addEventListener('click', () => jendelaSaran('web')); tombolPasang($('bPasang'));
try {
  const O = localStorage.getItem('kotaNyataO'), q = [O && JSON.parse(O.slice(0, O.indexOf('\n'))), JSON.parse(localStorage.getItem('kotaNyataR') || 'null')].filter(q => q && q.i).sort((a, b) => b.t - a.t)[0];
  if (q) for (const a of document.querySelectorAll('.mulai')) a.textContent = `Lanjutkan hari ke-${(q.i.hr | 0) + 1}`;
} catch { }
// game diunduh lebih dulu selagi halaman ini dibaca, jadi waktu tombol main ditekan tinggal dibuka dari cache (GitHub Pages mengizinkan 10 menit). Tidak dilakukan di mode hemat data atau jaringan 2G
{
  const j = navigator.connection, hemat = j && (j.saveData || /2g/.test(j.effectiveType)), ambil = async () => { for (const u of ['main/', 'main/three.min.js']) try { await (await fetch(u, { priority: 'low' })).arrayBuffer(); } catch { return; } };
  const mulai = () => setTimeout(() => { if (!document.hidden) ambil(); }, 800); if (!hemat) document.readyState === 'complete' ? mulai() : addEventListener('load', mulai, { once: true });
}
