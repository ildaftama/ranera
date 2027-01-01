// Menyamakan simpanan game di perangkat ini dengan pemain/{uid}/simpanan di Firestore.
// Satuan: "utama" (simpanan pemain R + simpan otomatis O, game membuka yang terbaru) dan tiap slot. Tanda satu satuan = jam simpannya.
// Di perangkat dicatat tanda terakhir yang sudah sama dengan online (kunci ranAwan). Yang berubah di satu sisi saja disalin ke sisi lain;
// yang berubah di dua sisi ditanyakan ke pemain, dan yang tidak dipilih ditaruh di slot kosong atau Cadangan.
import { doc, getDoc, runTransaction, serverTimestamp } from 'firebase/firestore/lite';
import { db } from './dasar.js';

const SAT = { utama: [['R', 'kotaNyataR'], ['O', 'kotaNyataO']], ...Object.fromEntries(['1', '2', '3', '4', '5', '6', 'C'].map(s => [s, [[s, 'kotaSlot' + s]]])) };
export const KUNCI = Object.values(SAT).flat().map(a => a[1]), META = 'ranAwan';
const baca = k => { try { return localStorage.getItem(k); } catch { return null; } };
const json = s => { try { return JSON.parse(s); } catch { return null; } };
export const meta = () => json(baca(META) || 'null') || { uid: '', s: {} };
const tulisMeta = m => localStorage.setItem(META, JSON.stringify(m));
/* keterangan satu berkas: jam simpan dan hari di game. null = kosong */
function ket(d, s) {
  if (!s) return null; const q = d === 'O' ? json(s.slice(0, s.indexOf('\n'))) : json(s); if (!q || !q.t || q.r === 'uji') return null;
  if (d === 'R' && !q.i) { const t = json(q.tas); if (!t || t.baru) return null; return { t: q.t, hr: t.dn && t.dn.hr | 0, n: '' }; }
  return { t: q.t, hr: q.i && q.i.hr | 0, n: q.i && q.i.n || '', koin: q.i && q.i.koin | 0 };
}
function lokal(sat) { const o = {}; for (const [d, k] of SAT[sat]) { const s = baca(k), q = ket(d, s); if (q) o[d] = { ...q, k, s }; } return o; }
const tanda = o => Object.keys(o).sort().map(d => d + o[d].t).join(','), muka = o => Object.values(o).sort((a, b) => b.t - a.t)[0];

/* isi berkas dipadatkan: gzip lalu base64 */
async function padat(s) {
  if (typeof CompressionStream === 'undefined') return 'p:' + s;
  const b = new Uint8Array(await new Response(new Blob([s]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()); let r = ''; for (let i = 0; i < b.length; i += 32768) r += String.fromCharCode(...b.subarray(i, i + 32768)); return 'g:' + btoa(r);
}
async function buka(s) { if (s.startsWith('p:')) return s.slice(2); const b = Uint8Array.from(atob(s.slice(2)), c => c.charCodeAt(0)); return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).text(); }

const ref = (u, d) => doc(db, 'pemain', u.uid, 'simpanan', d);
const bacaIndeks = d => d.exists() ? json(d.data().isi) || { s: {} } : { s: {} }; // s: { satuan: { berkas: {t, hr, n, koin} } }
const ringkas = o => Object.fromEntries(Object.entries(o).map(([d, { t, hr, n, koin }]) => [d, { t, hr, n: n || '', koin: koin || 0 }]));
const perbedaan = (M, I) => Object.keys(SAT).map(sat => { const L = lokal(sat), A = I.s[sat] || {}, a = tanda(L), b = tanda(A), c = M.s[sat] || ''; return { sat, L, A, a, b, naik: a !== c && a !== b, turun: b !== c && a !== b }; });

/* mengirim satuan yang hanya berubah di perangkat ini. paksa: satuan yang dimenangkan perangkat ini */
async function kirim(u, versi, paksa = []) {
  const M = meta(), siapkan = {}; // dipadatkan di luar transaksi
  for (const sat in SAT) { const L = lokal(sat); if (tanda(L) !== (M.s[sat] || '') || paksa.includes(sat)) { siapkan[sat] = { L, a: tanda(L), isi: {} }; for (const d in L) siapkan[sat].isi[d] = await padat(L[d].s); } }
  if (!Object.keys(siapkan).length) return { kirim: 0, tahan: 0 };
  let sudah = {}, tahan = 0;
  await runTransaction(db, async tr => {
    sudah = {}; tahan = 0; const I = bacaIndeks(await tr.get(ref(u, 'indeks'))); let ubah = 0;
    for (const sat in siapkan) {
      const { L, a, isi } = siapkan[sat], A = I.s[sat] || {}, b = tanda(A); if (a === b) { sudah[sat] = a; continue; }
      if (b !== (M.s[sat] || '') && !paksa.includes(sat)) { tahan++; continue; } // perangkat lain juga mengubahnya: dibereskan waktu game dibuka lagi
      for (const [d] of SAT[sat]) if (L[d]) { if (!A[d] || A[d].t !== L[d].t) tr.set(ref(u, d), { isi: isi[d], waktu: serverTimestamp(), versi }); } else if (A[d]) tr.delete(ref(u, d));
      if (a) I.s[sat] = ringkas(L); else delete I.s[sat]; sudah[sat] = a; ubah = 1;
    }
    if (ubah) tr.set(ref(u, 'indeks'), { isi: JSON.stringify(I), waktu: serverTimestamp(), versi });
  });
  const N = meta(); N.uid = u.uid; Object.assign(N.s, sudah); tulisMeta(N); return { kirim: Object.keys(sudah).length, tahan };
}
async function ambil(u, sat, A) { const o = {}; for (const d in A) { const q = await getDoc(ref(u, d)); if (!q.exists()) throw Error('berkas hilang ' + d); o[d] = await buka(q.data().isi); const k = ket(d, o[d]); if (!k || k.t !== A[d].t) throw Error('berkas berubah ' + d); } return o; }
/* kalau ruang simpanan perangkat tidak cukup, isi lamanya dikembalikan */
function pasang(sat, o) { const lama = SAT[sat].map(([, k]) => [k, baca(k)]); try { for (const [d, k] of SAT[sat]) if (o[d]) localStorage.setItem(k, o[d]); else localStorage.removeItem(k); } catch (e) { for (const [k, s] of lama) localStorage.removeItem(k); for (const [k, s] of lama) if (s) localStorage.setItem(k, s); throw e; } }
/* menaruh simpanan yang tidak dipilih di slot kosong, kalau penuh di Cadangan */
function titipkan(berkas, sat, terpakai) {
  const [d, s] = berkas; let q = d === 'O' ? { ...json(s.slice(0, s.indexOf('\n'))), tas: s.slice(s.indexOf('\n') + 1) } : json(s); if (!q) return ''; delete q.n;
  const t = json(q.tas) || {}; q = { v: 1, r: 'nyata', t: q.t, tas: q.tas, i: q.i || { hr: t.dn && t.dn.hr | 0, jam: '', koin: t.koin | 0, n: 'Simpanan terdahulu' }, x: q.x || null, g: q.g || '' };
  const k = ['1', '2', '3', '4', '5', '6'].find(i => i !== sat && !baca('kotaSlot' + i) && !terpakai.has(i)); if (!k && sat !== 'utama') return ''; const tj = k || 'C'; q.t += 1; localStorage.setItem('kotaSlot' + tj, JSON.stringify(q)); terpakai.add(tj); return k ? `slot ${k}` : 'Cadangan';
}

/* Menyamakan dua arah. Hanya dipanggil di menu awal. pilih(sat, online, perangkat) menghasilkan 'online' atau 'perangkat'.
   Hasil: { muat: simpanan utama diganti (halaman perlu dimuat ulang), slot: ada slot yang diganti, pindah: letak yang tidak dipilih } */
export async function samakan(u, versi, pilih) {
  const M = meta(); if (M.uid !== u.uid) { M.uid = u.uid; M.s = {}; tulisMeta(M); }
  const I = bacaIndeks(await getDoc(ref(u, 'indeks'))), D = perbedaan(M, I), h = { muat: false, slot: false, pindah: [] }, paksa = [], pakai = new Set(Object.keys(I.s)), catatT = (sat, t) => { const N = meta(); N.s[sat] = t; tulisMeta(N); };
  for (const { sat, a, b } of D) if (a === b && (M.s[sat] || '') !== a) catatT(sat, a);
  for (const q of D.filter(q => q.turun)) {
    if (q.sat === 'C' && h.pindah.includes('Cadangan')) { paksa.push('C'); continue; }
    const { sat, L, A, a, b } = q; let menang = 'online';
    if (q.naik && a && b) { // dua-duanya berubah
      const penuh = !['1', '2', '3', '4', '5', '6'].some(i => i !== sat && !baca('kotaSlot' + i) && !pakai.has(i));
      if (sat === 'C') menang = muka(L).t > muka(A).t ? 'perangkat' : 'online'; else if (sat === 'utama' || penuh) menang = await pilih(sat, muka(A), muka(L), penuh);
    } else if (q.naik && a) menang = 'perangkat'; // online dihapus, di sini masih dimainkan
    if (menang === 'perangkat') {
      if (b && q.naik && sat !== 'C') { const o = await ambil(u, sat, A), d = Object.keys(A).sort((x, y) => A[y].t - A[x].t)[0], k = titipkan([d, o[d]], sat, pakai); if (k) { h.pindah.push(k); h.slot = true; } }
      paksa.push(sat); continue;
    }
    const o = await ambil(u, sat, A); if (tanda(lokal(sat)) !== a) continue; // berubah lagi selagi diunduh
    if (a && q.naik && sat !== 'C') { const m = Object.keys(L).sort((x, y) => L[y].t - L[x].t)[0], k = titipkan([m, L[m].s], sat, pakai); if (k) { h.pindah.push(k); h.slot = true; } }
    pasang(sat, o); catatT(sat, b); if (sat === 'utama') h.muat = true; else h.slot = true;
  }
  await kirim(u, versi, paksa); return h;
}
export const naikkan = kirim;
export const adaBeda = () => { const M = meta(); return Object.keys(SAT).some(s => tanda(lokal(s)) !== (M.s[s] || '')); };
/* keluar akun: simpanan sudah aman di online, jadi dikosongkan dari perangkat ini */
export function kosongkan() { for (const k of [...KUNCI, 'kotaNyata', 'kotaPulih', META]) localStorage.removeItem(k); }
