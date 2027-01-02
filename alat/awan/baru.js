// Notif versi baru. Halaman tidak pernah dimuat ulang tanpa tombolnya ditekan; notif hilang kalau digeser atau "Nanti" ditekan, dan tidak muncul lagi untuk versi itu di tab ini.
import { E, tanya } from './jendela.js';
import { pasangGaya, bisaDigeser } from './layar.js';
const KB = 'ranBaru';
/* main: sedang di dalam permainan. tenang: saat yang tidak mengganggu (bukan pertarungan, cutscene, atau obrolan). simpanan: waktu simpanan terakhir, 0 kalau belum ada. berisiko: ada permainan yang belum tentu tersimpan. jeda: menjeda permainan. sebelum: pekerjaan sebelum memuat ulang */
export function notifBaru({ main = () => false, tenang = () => true, simpanan = () => 0, berisiko = () => false, jeda = () => { }, sebelum = async () => { }, kelas = '' } = {}) {
  let n = null, jam = 0; const p = E('p'), S = window.__segar; if (!S) return;
  const lalu = () => { const t = simpanan(), m = Math.floor((Date.now() - t) / 6e4); return !t ? 'Belum ada simpanan.' : `Terakhir disimpan ${m < 1 ? 'baru saja' : m < 60 ? m + ' menit lalu' : m < 1440 ? Math.floor(m / 60) + ' jam lalu' : Math.floor(m / 1440) + ' hari lalu'}.`; };
  const tutup = () => { try { sessionStorage.setItem(KB, S.baru); } catch { } clearInterval(jam); n?.remove(); n = null; };
  const atur = () => { if (!n) return; const h = !tenang() || !!document.querySelector('.rnJ') || [...document.querySelectorAll('.rnL')].some(e => e !== n); if (n.hidden !== h) n.hidden = h; n.classList.toggle('jln', !!main()); const s = berisiko() ? 'Ada versi baru Ranera. Simpan dulu permainanmu sebelum memuat ulang. ' + lalu() : 'Ada versi baru Ranera.'; if (p.textContent !== s) p.textContent = s; };
  const muat = async e => {
    const b = e.currentTarget;
    if (berisiko()) { if (main()) jeda(); if (await tanya('Sudah menyimpan?', [lalu() + (simpanan() ? ' Permainan sesudah itu' : ' Permainanmu sekarang') + ' bisa hilang waktu dimuat ulang.', 'Menyimpan bisa lewat buku catatan di rumah, api unggun, atau penginapan.'], [[1, 'Muat ulang sekarang'], [0, 'Simpan dulu', true]]) !== 1) return; }
    b.disabled = true; b.textContent = 'Memuat…'; try { await Promise.race([sebelum(), new Promise(r => setTimeout(r, 5000))]); } catch { } S.muat();
  };
  const muncul = () => {
    if (n || !S.baru) return; try { if (sessionStorage.getItem(KB) === S.baru) return; } catch { }
    pasangGaya(); n = E('div', { class: 'rnL rnB ' + kelas, role: 'status', hidden: true }, p, E('div', { class: 'br' }, E('button', { type: 'button', teks: 'Muat ulang', onclick: muat }), E('button', { type: 'button', teks: 'Nanti', onclick: tutup })));
    bisaDigeser(n, tutup); for (const k of ['pointerdown', 'pointerup', 'pointermove', 'touchstart', 'touchmove', 'touchend', 'click', 'keydown', 'keyup']) n.addEventListener(k, e => e.stopPropagation(), { passive: true });
    document.body.append(n); atur(); jam = setInterval(atur, 1000);
  };
  addEventListener('ranbaru', muncul); muncul();
}
