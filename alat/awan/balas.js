// Balasan saran: notif untuk pemain yang sarannya dibalas, dan daftar saran miliknya. Notif tidak menghalangi, bisa digeser, dan tidak muncul di tengah pertarungan atau obrolan.
import { saranku, tandaiDibaca, saatAkun } from './dasar.js';
import { E, jendela, jendelaSaran, riwayat } from './jendela.js';
import { pasangGaya, bisaDigeser } from './layar.js';
const KL = 'ranBalas', akar = document.documentElement; let L = [];
const belum = () => L.filter(q => q.balas && !q.dibaca), tgl = t => new Date(t).toLocaleDateString('id-ID', { day: 'numeric', month: 'long' });
const butir = q => E('article', { class: 'sn' }, E('small', { teks: `Saranmu, ${tgl(q.waktu)}` }), E('p', { teks: q.isi }), q.balas ? E('div', { class: 'bl' }, E('small', { teks: `Balasan pembuat game, ${tgl(q.balasWaktu)}` }), E('p', { teks: q.balas })) : E('small', { teks: 'Belum dibalas.' }));
function bukaDaftar(versi, D = L) {
  const baca = D.filter(q => q.balas && !q.dibaca), lain = D.length < L.length, d = jendela(lain ? 'Saranmu dibalas' : 'Saran dan balasanmu', ...D.map(butir), E('div', { class: 'br' }, E('button', { teks: 'Kirim saran lagi', onclick: () => { d.close(); jendelaSaran(versi); } }), E('button', { class: 'ut', teks: 'Tutup', autofocus: true, onclick: () => d.close() })));
  d.scrollTop = 0; for (const q of baca) { q.dibaca = true; tandaiDibaca(q).catch(e => console.warn('dibaca', e.code || e)); }
}
/* main: sedang di dalam permainan. tenang: saat yang tidak mengganggu. jeda: menjeda permainan sebelum balasannya dibuka */
export function notifBalas({ versi, main = () => false, tenang = () => true, jeda = () => { }, kelas = '' }) {
  let n = null, jam = 0, tampil = 0, cekAkhir = 0;
  riwayat.buka = bukaDaftar; riwayat.teks = () => !L.length ? '' : belum().length ? 'Lihat balasan baru' : 'Saran dan balasanku';
  const tanda = () => belum().map(q => q.ref.id + q.balasWaktu).join(), lihat = () => { try { return sessionStorage.getItem(KL); } catch { } };
  const copot = () => { n?.remove(); n = null; akar.classList.remove('rnAdaS'); }, tutup = () => { try { sessionStorage.setItem(KL, tanda()); } catch { } copot(); clearInterval(jam); jam = 0; };
  const atur = () => {
    const B = belum(); if (!B.length || lihat() === tanda()) { copot(); clearInterval(jam); jam = 0; return; }
    if (!tenang() || document.hidden || document.querySelector('.rnJ')) { copot(); return; }
    if (!n) {
      pasangGaya(); n = E('div', { class: 'rnL rnB rnS ' + kelas, role: 'status' }, E('p', { teks: B.length > 1 ? `${B.length} saranmu dibalas pembuat game.` : 'Saranmu dibalas pembuat game.' }), E('div', { class: 'br' }, E('button', { type: 'button', teks: 'Baca', onclick: () => { tutup(); if (main()) jeda(); bukaDaftar(versi, belum()); } }), E('button', { type: 'button', teks: 'Nanti', onclick: tutup })));
      bisaDigeser(n, tutup); for (const k of ['pointerdown', 'pointerup', 'pointermove', 'touchstart', 'touchmove', 'touchend', 'click', 'keydown', 'keyup']) n.addEventListener(k, e => e.stopPropagation(), { passive: true });
      document.body.append(n); akar.classList.add('rnAdaS');
    }
    n.classList.toggle('jln', !!main()); if (main() && ++tampil > 15) tutup(); // selama permainan berjalan, hilang sendiri sesudah 15 detik
  };
  const cek = async () => { cekAkhir = Date.now(); try { L = await saranku(); } catch (e) { console.warn('balasan', e.code || e); return; } if (belum().length && lihat() !== tanda() && !jam) { tampil = 0; jam = setInterval(atur, 1000); atur(); } };
  saatAkun(() => cek()); const lagi = menit => { if (!document.hidden && Date.now() - cekAkhir > menit * 6e4 && L.some(q => !q.balas)) cek(); }; // hanya selama ada saran yang belum dibalas
  setInterval(() => lagi(10), 6e4); document.addEventListener('visibilitychange', () => lagi(3)); addEventListener('ransaran', cek);
}
