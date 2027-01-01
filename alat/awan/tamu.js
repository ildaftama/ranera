// Pemain tanpa akun Google: mengisi nama yang jadi ID-nya. Nama dipesan di koleksi tamu/{kunci}, jadi tidak bisa dipakai dua orang.
import { doc, setDoc, deleteDoc, serverTimestamp } from 'firebase/firestore/lite';
import { auth, db, pemain, masuk, google, namaTamu, simpanTamu, siap } from './dasar.js';
import { E, jendela } from './jendela.js';

const kunci = n => n.toLowerCase().replace(/ /g, '_');
const SAH = /^[A-Za-z0-9][A-Za-z0-9 _.-]{1,18}[A-Za-z0-9]$/;
/* hasil: '' kalau berhasil, selain itu pesan galat */
async function pakaiNama(isi) {
  const n = isi.trim().replace(/\s+/g, ' ');
  if (n.length < 3 || n.length > 20) return 'Nama harus 3 sampai 20 huruf.'; if (!SAH.test(n)) return 'Pakai huruf, angka, dan spasi saja.';
  try {
    const lama = namaTamu(), batas = new Promise((_, x) => setTimeout(() => x({ code: 'lama' }), 8000));
    const u = await Promise.race([pemain(), batas]);
    await Promise.race([setDoc(doc(db, 'tamu', kunci(n)), { uid: u.uid, nama: n, waktu: serverTimestamp() }), batas]);
    simpanTamu(u.uid, n); if (lama && kunci(lama) !== kunci(n)) deleteDoc(doc(db, 'tamu', kunci(lama))).catch(() => { }); return '';
  } catch (e) { console.warn('tamu', e.code || e); if (e.code === 'permission-denied') return 'Nama itu sudah dipakai orang lain. Coba nama lain.'; simpanTamu('', n); return ''; /* server tidak terjangkau: tetap boleh main, namanya belum dipesan */ }
}
export const punyaIdentitas = async () => { await siap; return !!(google(auth.currentUser) || namaTamu()); };
/* Jendela memilih tamu atau Google. Hasil: 'tamu', 'google', atau null kalau ditutup */
export const pilihIdentitas = () => new Promise(r => {
  const lama = namaTamu(); let v = null;
  const ps = E('p', { class: 'ps', role: 'alert' }), i = E('input', { type: 'text', id: 'rnNama', maxlength: 20, autocomplete: 'nickname', autocapitalize: 'words', spellcheck: 'false', enterkeyhint: 'go', value: lama });
  const k = E('button', { class: 'ut', type: 'submit', teks: lama ? 'Simpan nama' : 'Main sebagai tamu' }), g = E('button', { type: 'button', teks: 'Masuk dengan Google' });
  const f = E('form', { novalidate: true }, E('label', { for: 'rnNama', teks: 'Nama tamu, ini jadi ID-mu' }), i, ps, E('div', { class: 'br' }, g, k));
  const d = jendela(lama ? 'Kau main sebagai tamu' : 'Siapa namamu?', E('p', { teks: 'Simpanan tamu hanya ada di perangkat ini. Dengan akun Google, simpananmu ikut ke HP dan komputer lain.' }), f); i.focus();
  const sibuk = s => { i.disabled = k.disabled = g.disabled = !!s; };
  f.addEventListener('submit', async e => { e.preventDefault(); if (k.disabled) return; const t = k.textContent; sibuk(1); k.textContent = 'Memeriksa nama…'; ps.textContent = ''; const m = await pakaiNama(i.value); sibuk(0); k.textContent = t; if (m) { ps.textContent = m; i.focus(); return; } v = 'tamu'; d.close(); });
  g.addEventListener('click', async () => { sibuk(1); ps.textContent = ''; const m = await masuk(); sibuk(0); if (google(auth.currentUser)) { v = 'google'; d.close(); } else ps.textContent = m; });
  d.addEventListener('close', () => r(v));
});
