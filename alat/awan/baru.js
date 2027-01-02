// Notif versi baru dan pengumuman (pengumuman.json, lewat versi.json). Halaman tidak pernah dimuat ulang tanpa tombolnya ditekan; notif hilang kalau digeser atau "Nanti" ditekan, dan tidak muncul lagi untuk versi itu di tab ini.
import { E, jendela, tanya } from './jendela.js';
import { pasangGaya, bisaDigeser } from './layar.js';
const KB = 'ranBaru', KU = 'ranUmum', akar = document.documentElement;
const pernahMain = () => { try { return ['ranTamu', 'kotaNyataR', 'kotaNyataO'].some(k => localStorage.getItem(k)); } catch { return false; } }; // pengumuman tidak untuk pengunjung yang belum pernah bermain
const sudahLihat = id => { try { return localStorage.getItem(KU) === id; } catch { return true; } }, tandaiLihat = id => { try { localStorage.setItem(KU, id); } catch { } };
/* main: sedang di dalam permainan. tenang: saat yang tidak mengganggu (bukan pertarungan, cutscene, atau obrolan). simpanan: waktu simpanan terakhir, 0 kalau belum ada. berisiko: ada permainan yang belum tentu tersimpan. jeda: menjeda permainan. sebelum: pekerjaan sebelum memuat ulang */
export function notifBaru({ main = () => false, tenang = () => true, simpanan = () => 0, berisiko = () => false, jeda = () => { }, sebelum = async () => { }, kelas = '' } = {}) {
  let n = null, jam = 0, umum = 0, tampil = 0; const p = E('p'), S = window.__segar; if (!S) return;
  const lalu = () => { const t = simpanan(), m = Math.floor((Date.now() - t) / 6e4); return !t ? 'Belum ada simpanan.' : `Terakhir disimpan ${m < 1 ? 'baru saja' : m < 60 ? m + ' menit lalu' : m < 1440 ? Math.floor(m / 60) + ' jam lalu' : Math.floor(m / 1440) + ' hari lalu'}.`; };
  const copot = () => { clearInterval(jam); n?.remove(); n = null; akar.classList.remove('rnAdaU'); };
  const tutup = () => { if (umum) tandaiLihat(S.umum.id); else try { sessionStorage.setItem(KB, S.baru); } catch { } copot(); };
  const atur = () => { if (!n) return; const h = !tenang() || !!document.querySelector('.rnJ') || !!document.querySelector('.rnS'); if (n.hidden !== h) n.hidden = h; akar.classList.toggle('rnAdaU', !h); n.classList.toggle('jln', !!main()); if (umum && main() && !h && ++tampil > 20) { copot(); return; } const A = S.umum ? S.umum.judul + ' ' : '', s = umum ? S.umum.judul : A + (berisiko() ? 'Ada versi baru Ranera. Simpan dulu permainanmu sebelum memuat ulang. ' + lalu() : 'Ada versi baru Ranera.'); if (p.textContent !== s) p.textContent = s; };
  /* isi lengkap pengumuman; di halaman versi lama disertai ajakan memuat ulang */
  const lihat = () => {
    const q = S.umum, lama = !umum; tandaiLihat(q.id); if (umum) copot(); if (main()) jeda();
    const d = jendela(q.judul, E('p', { teks: q.buka }), E('ul', { class: 'lk' }, ...q.butir.map(t => E('li', { teks: t }))), ...(lama ? [E('p', { teks: q.muat + ' ' + (berisiko() ? lalu() : '') })] : []), E('p', { teks: q.tutup }), E('div', { class: 'br' }, ...(lama ? [E('button', { teks: 'Nanti', onclick: () => { d.close(); tutup(); } }), E('button', { class: 'ut', teks: 'Muat ulang', onclick: e => { d.close(); muat(e); } })] : [E('button', { class: 'ut', teks: 'Tutup', onclick: () => d.close() })])));
  };
  const muat = async e => {
    const b = e.currentTarget;
    if (berisiko()) { if (main()) jeda(); if (await tanya('Sudah menyimpan?', [lalu() + (simpanan() ? ' Permainan sesudah itu' : ' Permainanmu sekarang') + ' bisa hilang waktu dimuat ulang.', 'Menyimpan bisa lewat buku catatan di rumah, api unggun, atau penginapan.'], [[1, 'Muat ulang sekarang'], [0, 'Simpan dulu', true]]) !== 1) return; }
    b.disabled = true; b.textContent = 'Memuat…'; try { await Promise.race([sebelum(), new Promise(r => setTimeout(r, 5000))]); } catch { } S.muat();
  };
  const muncul = () => {
    if (S.baru) { if (n && !umum) return; try { if (sessionStorage.getItem(KB) === S.baru) return; } catch { } copot(); umum = 0; }
    else { if (n || !S.umum || sudahLihat(S.umum.id) || !pernahMain()) return; umum = 1; tampil = 0; }
    pasangGaya(); n = E('div', { class: 'rnL rnB rnU ' + kelas, role: 'status', hidden: true }, p, E('div', { class: 'br' }, ...(S.umum ? [E('button', { type: 'button', teks: 'Lihat', onclick: lihat })] : []), ...(umum ? [] : [E('button', { type: 'button', teks: 'Muat ulang', onclick: muat })]), E('button', { type: 'button', teks: umum ? 'Tutup' : 'Nanti', onclick: tutup })));
    bisaDigeser(n, tutup); for (const k of ['pointerdown', 'pointerup', 'pointermove', 'touchstart', 'touchmove', 'touchend', 'click', 'keydown', 'keyup']) n.addEventListener(k, e => e.stopPropagation(), { passive: true });
    document.body.append(n); atur(); jam = setInterval(atur, 1000);
  };
  addEventListener('ranbaru', muncul); addEventListener('ranumum', muncul); muncul();
}
