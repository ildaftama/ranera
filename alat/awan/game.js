// Lapisan web untuk halaman game: akun di menu awal, simpanan online, lama main, dan kirim saran. Isi game tidak diubah.
// G, RSMK, SMPN, TAS, tmpSl, dan hudSl adalah milik game; semuanya dipakai dengan hati-hati supaya game tetap jalan kalau namanya berubah.
import { siap, saatAkun, google, namaAkun, namaTamu, keluar, pemain, catat, titip, auth } from './dasar.js';
import { samakan, naikkan, adaBeda, kosongkan, KUNCI, meta } from './simpanan.js';
import { detakHari, simpanHari, hariUtuh, buangHari, potret } from './rinci.js';
import { pilihIdentitas, punyaIdentitas } from './tamu.js';
import { E, tanya, jendela, jendelaSaran } from './jendela.js';
import { tombolPasang } from './pasang.js';
import { notifBalas } from './balas.js';
import { notifLayar, aturLayar } from './layar.js';
import { notifBaru } from './baru.js';

const versi = 't' + VERSI_GAME, $ = i => document.getElementById(i), coba = (f, d) => { try { return f(); } catch { return d; } };
const main = () => coba(() => !!G.mulai, false), J = $('judul');
document.documentElement.style.setProperty('--rn-merah', 'var(--merah)'); document.documentElement.style.setProperty('--rn-sapu', 'var(--sapu)');

/* ---------- tombol di menu awal ---------- */
const gaya = E('style', { teks: `
html body #judul .rnM{position:absolute;right:calc(3.2vw + env(safe-area-inset-right));bottom:calc(4.5vh + env(safe-area-inset-bottom));z-index:3;display:flex;gap:4px clamp(14px,2.6vw,34px);align-items:center;justify-content:flex-end;transition:opacity .32s}
html body #judul .rnM [hidden]{display:none}html body #judul.masuk .rnM{opacity:0;pointer-events:none}
html body #judul .rnM button{min-height:44px;max-width:38vw;padding:0 4px;border:0;border-radius:0;background:none;box-shadow:none;color:#efe6d3;font:700 clamp(16px,4.2vh,21px)/1.15 "Alegreya Sans",sans-serif;text-shadow:0 1px 4px #000,0 0 10px #000c;cursor:pointer;touch-action:manipulation;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
html body #judul .rnM button:focus-visible{outline:2px solid #efe6d3;outline-offset:2px}@media(hover:hover){html body #judul .rnM button:hover{color:#fff}}
html body #judul .rnAI{position:absolute;right:calc(3.2vw + env(safe-area-inset-right));bottom:calc(1.2vh + env(safe-area-inset-bottom));z-index:3;margin:0;color:#d9ceb8;font:500 14px/1.2 "Alegreya Sans",sans-serif;text-shadow:0 1px 3px #000,0 0 8px #000;pointer-events:none;transition:opacity .32s}html body #judul.masuk .rnAI{opacity:0}` }); gaya._wU = gaya._tU = 1; document.head.append(gaya);
const bAkun = E('button', { type: 'button', teks: 'Masuk' }), bSaran = E('button', { type: 'button', teks: 'Kirim saran' }), bKeluar = E('button', { type: 'button', teks: 'Keluar' }), bPasang = E('button', { type: 'button', teks: 'Pasang aplikasi' }), baris = E('div', { class: 'rnM' }, bPasang, bSaran, bAkun, bKeluar); bAkun.id = 'rnAkun'; bKeluar.hidden = true;
for (const k of ['pointerdown', 'touchstart', 'click']) baris.addEventListener(k, e => e.stopPropagation(), { passive: true });
// game meminta layar penuh pada tiap sentuhan; permintaan itu membuat jendela login diblokir, jadi ditahan selama tombol akun dipakai
const tahanPenuh = v => { if (window.LPN_) { if (v && !LPN_.rn) { LPN_.rn = 1; LPN_.rh = LPN_.henti; LPN_.henti = 1; } else if (!v && LPN_.rn) { LPN_.rn = 0; LPN_.henti = LPN_.rh; } } };
for (const k of ['pointerdown', 'focus']) bAkun.addEventListener(k, () => tahanPenuh(1)); for (const k of ['blur', 'pointerleave']) bAkun.addEventListener(k, () => setTimeout(() => { if (!sibukMasuk) tahanPenuh(0); }, 400));
if (J) J.append(baris, E('div', { class: 'rnAI', teks: 'Dibuat menggunakan AI Claude' }));
bSaran.addEventListener('click', () => jendelaSaran(versi)); tombolPasang(bPasang);
// di dalam permainan: di sebelah tombol kecil menu Jeda
{ const g = document.querySelector('#jdP .grU'), c = g && g.querySelector('button'); if (g) { const b = E('button', { type: 'button', class: c ? c.className : '', teks: 'Kirim Saran' }); b.addEventListener('click', e => { e.stopPropagation(); jendelaSaran(versi); }); g.append(b); } }

/* ---------- layar mendatar dan layar penuh hanya disarankan ----------
   Game meminta layar penuh di sentuhan pertama dan menutup posisi tegak dengan layar "Putar HP"; di web keduanya diganti notif. Tombol Layar Penuh di menu Jeda tetap ada. Jeda game di posisi tegak dicabut di rakit-web.py. */
if (window.LPN_) coba(() => Object.defineProperty(LPN_, 'henti', { get: () => 1, set() { } })); $('putar')?.remove();
if (typeof window.layarPenuh === 'function') { const f = window.layarPenuh; window.layarPenuh = d => { if (!d) f(); }; } // panggilan otomatis waktu permainan dimulai dilewati
notifLayar({ bisaPenuh: true, mulai: main }); coba(aturLayar);

/* ---------- akun dan simpanan ---------- */
let sibukMasuk = 0, akun = null, samaP = null, antre = Promise.resolve(), tKirim = 0, akhirKirim = 0, gagal = '';
const giliran = f => (antre = antre.then(f, f)); // satu per satu
const tulisAkun = s => { bAkun.textContent = s || (akun ? namaAkun(akun) : namaTamu() || 'Masuk'); bAkun.title = akun ? 'Akun dan simpanan online' : ''; bKeluar.hidden = !akun; };
const ringkas = q => `Hari ${(q.hr | 0) + 1}${q.n ? ', ' + q.n : ''}, ${new Date(q.t).toLocaleString('id-ID', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}`;
async function pilih(sat, online, sini, penuh) {
  const nama = sat === 'utama' ? 'Permainan' : 'Slot ' + sat;
  return await tanya(`${nama} di akunmu berbeda`, [`Di akun: ${ringkas(online)}.`, `Di perangkat ini: ${ringkas(sini)}.`, sat === 'utama' ? `Yang tidak kau pilih disimpan di ${penuh ? 'Cadangan' : 'slot kosong'}, jadi tidak hilang.` : 'Semua slot sudah terisi, jadi yang tidak kau pilih akan terhapus.'], [['perangkat', 'Pakai yang di sini', online.t < sini.t], ['online', 'Pakai yang di akun', online.t >= sini.t]], true);
}
function mulaiSama() {
  if (!akun || main()) return Promise.resolve(); if (samaP) return samaP; const u = akun;
  return samaP = giliran(async () => {
    tulisAkun('Menyamakan simpanan…');
    try {
      const h = await samakan(u, VERSI_GAME, pilih); gagal = ''; akhirKirim = Date.now();
      if (h.pindah.length) await tanya('Simpanan digabung', `Yang tidak dipakai ada di ${h.pindah.join(' dan ')}. Buka lewat tombol Muat.`, [[1, 'Mengerti', true]]);
      if (h.muat && !main()) { localStorage.removeItem('kotaPulih'); location.reload(); await new Promise(() => { }); }
      if (h.slot) coba(() => hudSl());
    } catch (e) { console.warn('simpanan', e.code || e); gagal = 'Simpanan belum bisa disamakan. Game tetap bisa dimainkan, dan dicoba lagi nanti.'; }
  }).finally(() => { samaP = null; tulisAkun(); });
}
// selama simpanan disamakan, tombol main menunggu paling lama 6 detik
const lewat = new Set();
J && J.addEventListener('click', e => {
  const b = e.target.closest('.mnT button'); if (!b || b.dataset.m === 'atur' || lewat.delete(b)) return;
  if (!akun && !(akunTahu && namaTamu())) { // belum punya nama: memilih tamu atau Google dulu. Sesudah login Google, pemain memilih sendiri dari simpanan yang sudah disamakan
    e.stopPropagation(); e.preventDefault(); if (menunggu) return; menunggu = 1;
    (async () => { try { if (await Promise.race([punyaIdentitas(), new Promise(r => setTimeout(r, 6000))]) || await identitas() === 'tamu') setTimeout(() => b.click()); } finally { menunggu = 0; } })(); return;
  }
  const perlu = samaP || (meta().uid && !akunTahu); if (!perlu) return;
  e.stopPropagation(); e.preventDefault(); if (menunggu) return; menunggu = 1;
  Promise.race([(async () => { await siap; await new Promise(r => setTimeout(r)); await samaP; })(), new Promise(r => setTimeout(r, 6000))]).then(async () => { while (document.querySelector('.rnJ')) await new Promise(r => setTimeout(r, 200)); menunggu = 0; lewat.add(b); b.click(); });
}, true);
let menunggu = 0, akunTahu = 0;

const unggah = () => { clearTimeout(tKirim); tKirim = 0; if (!akun) return; const u = akun; return giliran(async () => { if (!adaBeda()) return; akhirKirim = Date.now(); try { const h = await naikkan(u, VERSI_GAME); gagal = h.tahan ? 'Permainan di akunmu juga berubah di perangkat lain. Nanti kau bisa memilih waktu game dibuka lagi.' : ''; } catch (e) { console.warn('unggah', e.code || e); gagal = 'Simpanan terakhir belum tersalin ke akunmu. Dicoba lagi otomatis.'; jadwal(60); } }); };
function jadwal(min = 4) { if (!akun || tKirim || samaP) return; tKirim = setTimeout(unggah, Math.max(min * 1000, akhirKirim + 30000 - Date.now())); }
for (const n of ['setItem', 'removeItem']) { const _f = Storage.prototype[n]; Storage.prototype[n] = function (k, ...a) { _f.call(this, k, ...a); if (this === localStorage && KUNCI.includes(k)) jadwal(); }; }

async function identitas() { sibukMasuk = 1; tahanPenuh(1); const v = await pilihIdentitas(); sibukMasuk = 0; tahanPenuh(0); tulisAkun(); if (v === 'google') pakaiAkun(auth.currentUser); else if (v && main()) setor(); return v; }
bAkun.addEventListener('click', async () => {
  if (sibukMasuk) return;
  if (!akun) {
await identitas(); return;
  }
  tahanPenuh(0);
  const v = await tanya(namaAkun(akun), gagal || 'Permainan dan semua slotmu tersalin ke akun ini, jadi bisa dilanjutkan di HP atau komputer lain.', [['keluar', 'Keluar akun'], [0, 'Tutup', true]]);
  if (v === 'keluar') keluarAkun();
});
async function keluarAkun() {
  if (!akun) return;
  if (await tanya('Keluar dari akun?', 'Simpananmu tetap ada di akun, tetapi dihapus dari perangkat ini. Masuk lagi untuk melanjutkan.', [[1, 'Keluar'], [0, 'Batal', true]]) !== 1) return;
  await mulaiSama(); await unggah();
  if (gagal || adaBeda()) { tanya('Belum bisa keluar', 'Simpanan terakhir belum tersalin ke akunmu. Periksa internetmu, lalu coba lagi.', [[1, 'Tutup', true]]); return; }
  await keluar(); akun = null; kosongkan(); location.reload();
}
bKeluar.addEventListener('click', keluarAkun);
function pakaiAkun(u) { const g = google(u), sama = akun && g && akun.uid === g.uid; akun = g; akunTahu = 1; tulisAkun(); if (g && !sama) mulaiSama(); }
saatAkun(u => pakaiAkun(u)); // juga waktu akun tamu ditautkan ke Google, lewat tombol di atas
// kembali ke layar judul: samakan lagi
if (J) new MutationObserver(() => { const t = !J.classList.contains('hid'); if (t && !diJudul) { if (akun) mulaiSama(); setor(); } diJudul = t; }).observe(J, { attributes: true, attributeFilter: ['class'] });
let diJudul = J && !J.classList.contains('hid');

/* ---------- lama main: dihitung selama permainan berjalan di layar dan pemainnya masih menyentuh sesuatu ---------- */
const KD = 'ranDetik'; let detik = Math.min(7200, +localStorage.getItem(KD) || 0), sesi = 0, sentuh = Date.now(), lalu = 0, tSetor = 0, setorP = null, uidSetor = '';
for (const k of ['pointerdown', 'pointermove', 'keydown', 'touchstart']) addEventListener(k, () => { sentuh = Date.now(); }, { capture: true, passive: true });
const keadaan = () => coba(() => SMPN.ragam === 'nyata' ? { hari: Math.max(0, TAS.dn.hr | 0) + 1, tempat: String(tmpSl()).slice(0, 44) + coba(() => { const p = tmpAku().map(Math.round); return p.every(v => Math.abs(v) < 5000) ? '@' + p.join(',') : ''; }, '') } : {}, {});
function setor() {
  if (setorP) return setorP; const s = sesi, d = Math.floor(detik); if (!s && d < 1) return Promise.resolve(); tSetor = Date.now();
  return setorP = (async () => { const u = await pemain(); let r = 0, k = s; if (uidSetor && uidSetor !== u.uid) k = 1; /* ganti akun di tengah jalan: sesinya dihitung juga di akun itu */ uidSetor = u.uid; const pt = main() ? potret() : null, hr = pt ? hariUtuh() : []; try { r = await catat(u, d, { sesi: k, versi, ...(main() ? keadaan() : {}) }, pt && { potret: pt, hari: hr }); if (hr.length) buangHari(hr.length); } catch (e) { if (e.code !== 'permission-denied') throw e; await catat(u, 0, { sesi: k, versi }); } sesi -= s; detik = Math.max(0, detik - r); localStorage.setItem(KD, Math.floor(detik)); })().catch(e => console.warn('lama main', e.code || e)).finally(() => { setorP = null; });
}
titip.setor = () => main() ? setor() : Promise.resolve();
let sudahMulai = 0, nSetor = 0; const JEDA_SETOR = [6e4, 12e4]; // setoran pertama cepat (menit ke-1 dan ke-3) supaya pemain baru tidak terlihat 0 menit, sesudahnya tiap 5 menit
// tab yang ditutup membatalkan kiriman biasa; setoran terakhir diberi keepalive supaya tetap sampai (batas peramban 64 KB, jadi simpanan besar tidak ikut)
{ const f = window.fetch; window.fetch = function (u, o) { return f.call(window, u, document.hidden && o && typeof o.body === 'string' && o.body.length < 3e4 && /documents:commit/.test(String(u && u.url || u)) ? { ...o, keepalive: true } : o); }; }
setInterval(() => {
  const n = performance.now(), dt = Math.min(2, (n - lalu) / 1000); lalu = n; const m = main();
  if (m && !sudahMulai) { sudahMulai = 1; sesi = 1; setor(); } if (!m) return;
  if (document.hidden || Date.now() - sentuh > 3e5 || coba(() => !$('jdP').classList.contains('hid'), false)) return;
  detik += dt; detakHari(dt); if (Math.floor(detik) % 15 === 0) { localStorage.setItem(KD, Math.floor(detik)); simpanHari(); }
  if (Date.now() - tSetor > (JEDA_SETOR[nSetor] || 3e5)) { nSetor++; setor(); }
}, 1000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) return; if (sudahMulai) { localStorage.setItem(KD, Math.floor(detik)); simpanHari(); if (detik >= 5) setor(); } if (akun && main()) unggah(); });
/* ---------- notif versi baru ----------
   Memuat ulang mengembalikan permainan ke simpanan terakhir (buku catatan, api unggun, penginapan, atau simpan otomatis), jadi pemain diingatkan menyimpan. urusanOt() milik game: bukan 0 selama pertarungan, cutscene, obrolan, atau kejadian. */
const tSimpan = () => Math.max(coba(() => JSON.parse(localStorage.getItem('kotaNyataR')).t, 0) || 0, coba(() => { const s = localStorage.getItem('kotaNyataO'); return JSON.parse(s.slice(0, s.indexOf('\n'))).t; }, 0) || 0);
const tenang = () => !sibukMasuk && !menunggu && !samaP && !document.getElementById('muat') && (!main() || coba(() => !urusanOt(), true)), jeda = () => coba(() => bukaJd());
notifBalas({ versi, main, tenang, jeda });
notifBaru({ main, simpanan: tSimpan, berisiko: () => main() || !!sudahMulai, tenang, jeda, sebelum: () => Promise.all([unggah(), setor()]) });
window.__ran = { mulaiSama, unggah, setor, get detik() { return detik; } };
