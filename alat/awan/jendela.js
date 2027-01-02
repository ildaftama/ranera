// Jendela bergaya game (sapuan tinta), dipakai di halaman depan, game, dan admin. --rn-merah dan --rn-sapu diisi halaman yang memakainya.
import { kirimSaran } from './dasar.js';
const gaya = `
.rnJ{position:fixed;inset:0;margin:auto;width:min(480px,calc(100vw - 56px));max-height:calc(100dvh - 16px);overflow:auto;box-sizing:border-box;padding:26px 34px 24px 30px;border:0 solid transparent;border-image:var(--rn-sapu) 30 150 30 40 fill/26px 60px 26px 30px/10px 26px 10px 14px stretch;background:linear-gradient(#110e0c,#110e0c) 8px 50%/calc(100% - 26px) calc(100% - 18px) no-repeat;color:#efe6d3;font:500 17px/1.4 "Alegreya Sans",system-ui,sans-serif;text-align:left;scrollbar-width:thin}
.rnJ::backdrop{background:rgba(5,4,4,.68)}
.rnJ h2{margin:0 0 6px;font:400 32px/1.05 "Pirata One",serif;color:#fffaf0}.rnJ p{margin:0 0 14px;max-width:none;color:#e2d6bd}.rnJ p.ps{margin:10px 0 0;color:#ffc2b0}.rnJ p.ps:empty{display:none}
.rnJ .sn{padding:12px 0;white-space:pre-wrap;overflow-wrap:anywhere}.rnJ .sn+.sn{border-top:1px solid #3a3027}.rnJ .sn p{margin:0}.rnJ .sn small{display:block;color:#b9ad97;font-size:15px}.rnJ .sn .bl{margin-top:10px;padding:10px 14px 12px;background:#1b3566}.rnJ .sn .bl p{color:#fffaf0}.rnJ .sn .bl small{color:#c3cedb}
.rnJ .lk{margin:0 0 14px;padding-left:1.3em}.rnJ .lk li{padding:3px 0 3px 4px}.rnJ .lk li::marker{font-weight:700;color:#c3cedb}.rnJ p.ct{color:#c3b79f;font-size:16px}
.rnJ .br{display:flex;flex-wrap:wrap;gap:8px 18px;margin-top:16px}
.rnJ button{flex:1 1 auto;min-height:48px;padding:6px 16px;border:0;border-radius:0;background:none;color:#efe6d3;font:700 18px/1.15 "Alegreya Sans",system-ui,sans-serif;cursor:pointer;touch-action:manipulation;text-shadow:none;box-shadow:none}
.rnJ button.ut{color:#fff;padding:6px 40px 8px 20px;background:var(--rn-merah) center/100% 100% no-repeat;text-shadow:0 1px 2px #28000499}
.rnJ button:hover{filter:brightness(1.18)}.rnJ button:disabled{opacity:.55;cursor:default;filter:none}
.rnJ :focus-visible{outline:2px solid #c3cedb;outline-offset:2px}
.rnJ fieldset{display:flex;gap:6px 20px;flex-wrap:wrap;margin:0 0 10px;padding:0;border:0}.rnJ legend{padding:0;margin-bottom:4px}
.rnJ label.pl{display:flex;align-items:center;gap:8px;min-height:40px;font-weight:700;cursor:pointer}.rnJ input[type=radio]{width:20px;height:20px;margin:0;accent-color:#a51d25}
.rnJ form label{display:block;margin-bottom:7px;font-weight:700}.rnJ textarea,.rnJ input[type=text]{display:block;width:100%;box-sizing:border-box;min-height:48px;padding:10px 12px;resize:vertical;border:0;border-bottom:2px solid #8a7a5f;border-radius:0;background:#efe6d31a;color:#fffaf0;font:500 17px/1.4 "Alegreya Sans",system-ui,sans-serif;user-select:text;-webkit-user-select:text}.rnJ textarea{min-height:112px}.rnJ textarea::placeholder{color:#b9ad97}
@media(max-height:430px){.rnJ{padding:16px 34px 14px 28px;width:min(620px,calc(100vw - 64px))}.rnJ textarea{min-height:64px}.rnJ h2{font-size:27px}.rnJ p{margin-bottom:8px}.rnJ .br{margin-top:8px}}`;
let g = 0;
export const E = (t, a = {}, ...k) => { const e = document.createElement(t); for (const i in a) i === 'teks' ? e.textContent = a[i] : i.startsWith('on') ? e.addEventListener(i.slice(2), a[i]) : a[i] === true ? e.setAttribute(i, '') : a[i] !== false && a[i] != null && e.setAttribute(i, a[i]); e.append(...k); return e; };
export function jendela(judul, ...isi) {
  if (!g) { g = E('style', { teks: gaya }); g._wU = g._tU = 1; document.head.append(g); }
  const d = E('dialog', { class: 'rnJ', 'aria-label': judul }, E('h2', { teks: judul }), ...isi);
  // supaya ketikan dan sentuhan di sini tidak sampai ke game
  for (const k of ['keydown', 'keyup', 'keypress', 'pointerdown', 'pointerup', 'touchstart', 'touchmove', 'click', 'contextmenu']) d.addEventListener(k, e => e.stopPropagation(), { passive: true });
  d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal(); return d;
}
/* pilihan: [[nilai, tulisan, utama]]; kalau ditutup hasilnya null */
export const tanya = (judul, teks, pilihan, wajib) => new Promise(r => {
  let v = null; const d = jendela(judul, ...[].concat(teks).map(t => E('p', { teks: t })), E('div', { class: 'br' }, ...pilihan.map(([n, t, ut]) => E('button', { class: ut ? 'ut' : '', teks: t, onclick: () => { v = n; d.close(); } }))));
  if (wajib) d.addEventListener('cancel', e => e.preventDefault()); d.addEventListener('close', () => r(v));
});
/* diisi balas.js: membuka daftar saran pemain ini, dan teks tombolnya ('' = belum ada saran) */
export const riwayat = { buka: null, teks: () => '' };
export function jendelaSaran(versi) {
  const ps = E('p', { class: 'ps', role: 'alert' }), t = E('textarea', { maxlength: 2000, 'aria-label': 'Isi saran', placeholder: 'Tulis di sini. Kalau melaporkan masalah, sebutkan tempat dan kejadiannya.' });
  const J = ['Saran', 'Bug', 'Pujian'], nama = { Saran: 'Saran', Bug: 'Ada yang rusak', Pujian: 'Yang kusuka' };
  const f = E('fieldset', {}, E('legend', { teks: 'Ini tentang apa?' }), ...J.map((j, i) => E('label', { class: 'pl' }, E('input', { type: 'radio', name: 'rnj', value: j, checked: !i }), nama[j])));
  const k = E('button', { class: 'ut', teks: 'Kirim saran' }), b = E('button', { teks: 'Batal', onclick: () => d.close() });
  const rw = riwayat.teks(), d = jendela('Kirim saran', f, t, ps, E('div', { class: 'br' }, ...(rw ? [E('button', { teks: rw, onclick: () => { d.close(); riwayat.buka(versi); } })] : []), b, k));
  k.addEventListener('click', async () => {
    if (t.value.trim().length < 3) { ps.textContent = 'Tulis dulu sarannya.'; t.focus(); return; }
    k.disabled = true; k.textContent = 'Mengirim'; ps.textContent = '';
    try { await kirimSaran({ jenis: d.querySelector('input:checked').value, isi: t.value, versi }); d.replaceChildren(E('h2', { teks: 'Saranmu terkirim' }), E('p', { teks: 'Terima kasih. Kalau pembuat game membalas, kau dapat notif di Ranera.' }), E('div', { class: 'br' }, E('button', { class: 'ut', teks: 'Tutup', onclick: () => d.close() }))); d.querySelector('button').focus(); }
    catch (e) { console.warn('saran', e.code || e); k.disabled = false; k.textContent = 'Kirim saran'; ps.textContent = e.code === 'permission-denied' ? 'Kau baru saja mengirim saran. Tunggu satu menit, lalu kirim lagi.' : 'Belum terkirim. Periksa internetmu, lalu coba lagi.'; }
  });
  if (matchMedia('(hover:hover)').matches) t.focus(); return d;
}
