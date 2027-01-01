// Halaman depan: akun, kirim saran, dan tombol "Lanjutkan" kalau perangkat ini punya simpanan.
import { saatAkun, google, namaAkun, masuk, auth } from './dasar.js';
import { tanya, jendelaSaran } from './jendela.js';
const $ = i => document.getElementById(i), b = $('akun'), s = b.firstElementChild; let u = null, sibuk = 0;
const tulis = x => { u = google(x); s.textContent = u ? namaAkun(u) : 'Masuk'; }; saatAkun(tulis);
b.addEventListener('click', async () => {
  if (sibuk) return; $('ps').textContent = '';
  if (u) { if (await tanya(namaAkun(u), 'Kau sudah masuk. Permainan dan semua slotmu tersalin ke akun ini. Untuk keluar akun, buka gamenya lalu tekan namamu di menu awal.', [[0, 'Tutup'], [1, 'Mainkan', true]])) location.href = 'main/'; return; }
  sibuk = 1; s.textContent = 'Membuka Google…'; const g = await masuk(); sibuk = 0; tulis(auth.currentUser); $('ps').textContent = g;
});
$('bSaran').addEventListener('click', () => jendelaSaran('web'));
try {
  const O = localStorage.getItem('kotaNyataO'), q = [O && JSON.parse(O.slice(0, O.indexOf('\n'))), JSON.parse(localStorage.getItem('kotaNyataR') || 'null')].filter(q => q && q.i).sort((a, b) => b.t - a.t)[0];
  if (q) for (const a of document.querySelectorAll('.mulai')) a.textContent = `Lanjutkan hari ke-${(q.i.hr | 0) + 1}`;
} catch { }
