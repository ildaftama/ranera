// Halaman admin. Siapa yang boleh membuka diputuskan firestore.rules (koleksi admin), bukan halaman ini.
import { auth, db, siap, saatAkun, google, masuk, keluar, hariIni } from './dasar.js';
import { E, tanya } from './jendela.js';
import { collection, doc, getDoc, getDocs, updateDoc, deleteDoc, query, where, orderBy, limit, startAfter, getAggregate, count, sum } from 'firebase/firestore/lite';
const $ = i => document.getElementById(i), P = collection(db, 'pemain'), KINI = 7 * 6e4, HAL = 100;
const n = v => Number(v || 0).toLocaleString('id-ID'), ms = t => t && t.toMillis ? t.toMillis() : 0;
const lama = d => { const m = Math.round((d || 0) / 60); return m < 1 ? (d ? '< 1 menit' : '0 menit') : m < 60 ? m + ' menit' : `${Math.floor(m / 60)} jam${m % 60 ? ` ${m % 60} menit` : ''}`; };
const tgl = (t, j = 1) => t ? new Date(t).toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', ...(j ? { hour: '2-digit', minute: '2-digit' } : {}) }) : '';
const lalu = t => { const m = Math.round((Date.now() - t) / 6e4); return m < 1 ? 'baru saja' : m < 60 ? m + ' menit lalu' : m < 1440 ? Math.floor(m / 60) + ' jam lalu' : m < 10080 ? Math.floor(m / 1440) + ' hari lalu' : tgl(t, 0); };

/* ---------- masuk ---------- */
let punyaAkses = 0;
const layar = (teks, tombol, galat = '') => { $('isi').hidden = true; $('masuk').hidden = false; $('mTeks').textContent = teks; $('bMasuk').hidden = !tombol; if (tombol) $('bMasuk').textContent = tombol; $('mGalat').textContent = galat; };
async function periksa(a) {
  const u = google(a); punyaAkses = 0;
  if (!u) { layar('Halaman ini hanya untuk pemilik game. Masuk dengan akun Google-mu.', 'Masuk dengan Google'); return; }
  layar('Memeriksa akun.');
  try { punyaAkses = (await getDoc(doc(db, 'admin', u.email))).exists(); }
  catch (e) { if (e.code !== 'permission-denied') { layar('Belum tersambung.', 'Coba lagi', 'Periksa internetmu.'); return; } }
  if (!punyaAkses) { layar(`Akun ${u.email} tidak punya akses ke halaman ini.`, 'Ganti akun'); return; }
  $('masuk').hidden = true; $('isi').hidden = false; segarkan();
}
siap.then(() => saatAkun(periksa));
$('bMasuk').addEventListener('click', async () => { const b = $('bMasuk'); b.disabled = true; $('mGalat').textContent = ''; const g = await masuk(); b.disabled = false; if (g) $('mGalat').textContent = g; else if (google(auth.currentUser) && !punyaAkses) periksa(auth.currentUser); });
$('bKeluar').addEventListener('click', async () => { if (await tanya('Keluar dari akun?', 'Simpanan game di perangkat ini tidak berubah.', [[0, 'Batal'], [1, 'Keluar', true]])) keluar(); });

/* ---------- ringkasan dan grafik ---------- */
const coba = (f, nama) => f().catch(e => { console.warn(nama, e); $('galat').textContent = `Bagian ${nama} gagal dimuat. Tekan Muat ulang.`; });
async function ringkasan() {
  const h = hariIni(), [a, j, k, H, hd_, hn] = await Promise.all([getAggregate(query(P, where('sesi', '>', 0)), { n: count() }), getAggregate(P, { d: sum('detik') }), getDocs(query(P, where('akhir', '>', new Date(Date.now() - KINI)), limit(500))), getDocs(query(collection(db, 'harian'), where('tgl', '==', h), limit(1000))), getAggregate(P, { d: sum('hariD') }), getAggregate(P, { d: sum('hariN') })]);
  const N = a.data().n, D = j.data().d, hd = H.docs.reduce((s, d) => s + d.data().detik, 0), isi = [['Pemain', n(N)], ['Main hari ini', n(H.size)], ['Sedang main', n(k.docs.filter(d => d.data().sesi > 0).length)], ['Rata-rata per pemain', lama(N ? D / N : 0)], ['Rata-rata hari ini', lama(H.size ? hd / H.size : 0)], ['Total waktu main', lama(D)], ['Waktu nyata per hari di game', hn.data().d ? lama(hd_.data().d / hn.data().d) : 'Belum ada']];
  $('angka').replaceChildren(...isi.map(([t, v]) => E('div', {}, E('dt', { teks: t }), E('dd', { teks: v }))));
}
async function grafik() {
  const T = Array.from({ length: 30 }, (_, i) => Date.now() - (29 - i) * 864e5), A = await Promise.all(T.map(t => getAggregate(query(collection(db, 'harian'), where('tgl', '==', hariIni(t))), { n: count() })));
  const V = A.map(a => a.data().n), nm = t => new Date(t).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', timeZone: 'Asia/Jakarta' }), B = $('grafik'), W = Math.max(300, B.clientWidth), H = 210, L = 34, bw = 24, Hh = H - bw;
  const mx = Math.max(...V, 1), lk = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000, 1e4].find(s => mx / s <= 4) || mx, atas = Math.ceil(mx / lk) * lk, y = v => Hh - v / atas * (Hh - 14), s = (W - L) / 30, S = (t, a, ...k) => { const e = document.createElementNS('http://www.w3.org/2000/svg', t); for (const i in a) e.setAttribute(i, a[i]); e.append(...k); return e; };
  const g = S('svg', { viewBox: `0 0 ${W} ${H}`, role: 'group', 'aria-label': 'Jumlah pemain tiap hari, 30 hari terakhir' });
  for (let v = 0; v <= atas; v += lk) g.append(S('line', { x1: L, x2: W, y1: y(v) + .5, y2: y(v) + .5, stroke: '#3a3027' }), S('text', { x: L - 10, y: y(v) + 5, 'text-anchor': 'end' }, n(v)));
  const ket = E('div', { id: 'ket', hidden: true, role: 'status' }), tiap = W < 560 ? 7 : 5;
  V.forEach((v, i) => { const x = L + i * s, w = Math.min(24, s - 3), xx = x + (s - w) / 2, q = S('g', { tabindex: 0, 'aria-label': `${nm(T[i])}: ${v} pemain` }, S('rect', { x, y: 0, width: s, height: Hh, fill: 'transparent' })); if (v) { const t = y(v), r = Math.min(4, Hh - t); q.append(S('path', { d: `M${xx} ${Hh}V${t + r}Q${xx} ${t} ${xx + r} ${t}H${xx + w - r}Q${xx + w} ${t} ${xx + w} ${t + r}V${Hh}Z`, class: 'b', fill: '#6f9bdc' })); }
    if ((29 - i) % tiap === 0) g.append(S('text', { x: i === 29 ? W : x + s / 2, y: H - 3, 'text-anchor': i === 29 ? 'end' : 'middle' }, nm(T[i])));
    const on = () => { ket.hidden = false; ket.textContent = `${nm(T[i])}: ${n(v)} pemain`; ket.style.transform = `translate(${Math.min(W - ket.offsetWidth, Math.max(0, x + s / 2 - ket.offsetWidth / 2))}px,${Math.max(0, y(v) - 44)}px)`; }; q.addEventListener('pointerenter', on); q.addEventListener('focus', on); q.addEventListener('blur', () => { ket.hidden = true; }); g.append(q); });
  g.addEventListener('pointerleave', () => { ket.hidden = true; }); B.replaceChildren(g, ket);
  $('grafikT').replaceChildren(E('table', {}, E('tbody', {}, ...V.map((v, i) => E('tr', {}, E('td', { teks: nm(T[i]) }), E('td', { class: 'n', teks: n(v) }))).reverse())));
}

/* ---------- saran ---------- */
const JN = { Saran: 'Saran', Bug: 'Ada yang rusak', Pujian: 'Yang disukai' };
async function saran() {
  const semua = $('sSaran').value === '1', Q = await getDocs(query(collection(db, 'saran'), orderBy('waktu', 'desc'), limit(200))), L = Q.docs.filter(d => semua || !d.data().selesai);
  $('saran').replaceChildren(...L.length ? L.map(d => { const q = d.data(), e = E('article', { class: 'sr' + (q.selesai ? ' ok' : '') }), t = E('button', { class: 'tx', teks: q.selesai ? 'Buka lagi' : 'Tandai selesai' }), h = E('button', { class: 'tx', teks: 'Hapus' });
    t.onclick = async () => { t.disabled = true; try { await updateDoc(d.ref, { selesai: !q.selesai }); await saran(); } catch { t.disabled = false; t.textContent = 'Gagal, coba lagi'; } };
    h.onclick = async () => { if (await tanya('Hapus saran ini?', 'Saran yang dihapus tidak bisa dikembalikan.', [[1, 'Hapus'], [0, 'Batal', true]])) try { await deleteDoc(d.ref); await saran(); } catch { h.textContent = 'Gagal, coba lagi'; } };
    e.append(E('div', { class: 'm' }, E('b', { teks: q.nama || 'Tamu ' + q.uid.slice(0, 5) }), `, ${JN[q.jenis] || q.jenis}, ${lalu(ms(q.waktu))}, ${q.alat}${/^t/.test(q.versi) ? ', versi ' + q.versi : ''}`), E('p', { teks: q.isi }), E('div', { class: 'a' }, t, h)); return e; }) : [E('p', { class: 'ksg', teks: semua ? 'Belum ada saran.' : 'Tidak ada saran yang menunggu.' })]);
}

/* ---------- pemain ---------- */
let D = [], ujung = null;
async function pemain(lanjut) {
  const Q = await getDocs(query(P, orderBy($('urut').value, 'desc'), ...(lanjut && ujung ? [startAfter(ujung)] : []), limit(HAL))); D = (lanjut ? D : []).concat(Q.docs.map(d => ({ id: d.id, ...d.data() })).filter(q => q.sesi > 0)); ujung = Q.docs[Q.docs.length - 1]; $('bLagi').hidden = Q.size < HAL; tabel();
}
const nama = q => q.nama || 'Tamu ' + q.id.slice(0, 5);
const perHari = q => q.hariN ? lama(q.hariD / q.hariN) : '';
const buka = new Map(); // uid: wadah rincian yang sedang terbuka
function tabel() {
  const c = $('cari').value.trim().toLowerCase(), L = D.filter(q => !c || (nama(q) + ' ' + (q.email || '')).toLowerCase().includes(c)), td = (t, k, ...x) => E('td', { 'data-n': t, class: k || null }, ...x);
  $('tabel').tBodies[0].replaceChildren(...L.length ? L.flatMap(q => {
    const a = ms(q.akhir), kini = Date.now() - a < KINI, ada = Number.isFinite(q.quest), b = E('button', { class: 'tx', type: 'button', 'aria-expanded': String(buka.has(q.id)), teks: buka.has(q.id) ? 'Tutup' : 'Rincian' }); b.setAttribute('aria-label', `${buka.has(q.id) ? 'Tutup' : 'Buka'} rincian ${nama(q)}`);
    b.onclick = () => { if (buka.delete(q.id)) tabel(); else { const w = E('div', { class: 'rc' }, E('p', { class: 'ksg', teks: 'Memuat rincian.' })); buka.set(q.id, w); tabel(); isiRincian(q, w); } $('tabel').querySelector(`[data-u="${q.id}"] button`)?.focus(); };
    const r = E('tr', { 'data-u': q.id }, td('', '', E('b', { teks: nama(q) }), E('small', { teks: [q.email || (q.nama ? 'Tamu' : 'Tamu tanpa nama'), q.saranAkhir ? 'pernah kirim saran' : ''].filter(Boolean).join(', ') })), td('Lama main', 'n', lama(q.detik)), td('Hari di game', '', q.hari ? `Hari ${n(q.hari)}` : 'Belum ada', E('small', { teks: q.tempat || '' })), td('Quest selesai', 'n', ada ? n(q.quest) : 'Belum ada'), td('Koin', 'n', ada ? n(q.koin) : 'Belum ada'), td('Nyata per hari game', 'n', perHari(q) || 'Belum ada'), td('Terakhir main', kini ? 'kini' : '', kini ? 'Sedang main' : lalu(a)), td('', 'rcB', b));
    return buka.has(q.id) ? [r, E('tr', { class: 'rcT' }, E('td', { colspan: 8 }, buka.get(q.id)))] : [r];
  }) : [E('tr', {}, E('td', { colspan: 8, class: 'ksg', teks: c ? 'Tidak ada yang cocok di daftar yang sudah dimuat.' : 'Belum ada yang main.' }))]);
}
/* ---------- grafik batang mendatar: [nama, nilai, tulisan, nilai kedua] ---------- */
const kosong = t => E('p', { class: 'ksg', teks: t });
function batang(D, warna = '', mx = 0) {
  mx = mx || Math.max(1, ...D.map(d => d[1] + (d[3] || 0))); const ruas = (v, k) => { const i = E('i', { class: k }); i.style.width = v / mx * 100 + '%'; return i; };
  return E('ol', { class: 'bt' }, ...D.map(d => E('li', {}, E('b', { teks: String(d[0]) }), E('span', { class: 'bl', 'aria-hidden': 'true' }, ...(d[1] > 0 ? [ruas(d[1], warna)] : []), ...(d[3] > 0 ? [ruas(d[3], 'jln')] : [])), E('span', { class: 'v', teks: d[2] }))));
}
const larik = v => Array.isArray(v) ? v.filter(Array.isArray) : [], bab = (j, ...x) => E('section', {}, E('h3', { teks: j }), ...x), sub = t => E('h4', { teks: t }), ang = v => Number.isFinite(+v) ? Math.max(0, +v) : 0;
const legenda = (...x) => E('p', { class: 'lg' }, ...x.map(([k, t]) => E('span', {}, E('i', { class: k }), t)));
/* rincian dikirim dari perangkat pemain, jadi bentuknya diperiksa dan hanya ditulis sebagai teks */
function rapikan(isi) {
  let r; try { r = JSON.parse(isi); } catch { } if (!r || typeof r !== 'object') return null; const b = r.b && typeof r.b === 'object' ? r.b : {}, k = r.k && typeof r.k === 'object' ? r.k : {}, L = Array.isArray(b.L) ? b.L.slice(0, 30).map(String) : [];
  return { q: larik(r.q).map(x => [String(x[0]), String(x[1]), ang(x[2]), ang(x[3]), ang(x[4])]), l: larik(r.l).map(x => [String(x[0]), String(x[1])]), bab: L, n: Math.min(ang(b.n), L.length), bh: ang(b.h), ada: ang(k.ada), peti: ang(k.peti), L: larik(k.L).map(a => [String(a[0]), ang(a[1]), ang(a[2])]), h: larik(r.h).map(h => [ang(h[0]), ang(h[1]), ang(h[2])]) };
}
/* daftar koin masuk (i 1) atau keluar (i 2): yang terbesar, sisanya dijumlah */
const puncak = (L, i, maks) => { const A = L.filter(a => a[i] > 0).sort((x, y) => y[i] - x[i]), s = A.slice(maks).reduce((t, a) => t + a[i], 0); return [...A.slice(0, maks).map(a => [a[0], a[i], n(a[i])]), ...(s ? [['Lainnya', s, n(s)]] : [])]; };
function grafikKoin(L, maks) { const M = puncak(L, 1, maks), K = puncak(L, 2, maks), mx = Math.max(1, ...M.map(a => a[1]), ...K.map(a => a[1])), t = A => n(A.reduce((s, a) => s + a[1], 0)); return [sub(`Masuk ${t(M)}`), M.length ? batang(M, '', mx) : kosong('Belum ada.'), sub(`Keluar ${t(K)}`), K.length ? batang(K, 'klr', mx) : kosong('Belum ada.')]; }

/* ---------- grafik semua pemain, dari rincian 300 pemain terakhir ---------- */
async function perkembangan() {
  const R = (await getDocs(query(collection(db, 'rincian'), orderBy('waktu', 'desc'), limit(300)))).docs.map(d => rapikan(d.data().isi)).filter(Boolean), w = $('kembang');
  if (!R.length) { w.replaceChildren(kosong('Belum ada data. Terisi setelah ada yang bermain di versi ini.')); return; }
  const J = R.reduce((a, r) => r.bab.length > a.length ? r.bab : a, []), B = J.map((j, i) => { const s = R.filter(r => r.n > i).length, k = R.filter(r => r.n === i && r.bh).length; return [`${i + 1}. ${j}`, s, n(s), k]; });
  const Q = new Map(); for (const r of R) { const lihat = new Set(); for (const [id, j, f] of [...r.q, ...r.l.map(x => [...x, 2])]) { if (lihat.has(id)) continue; lihat.add(id); const q = Q.get(id) || Q.set(id, [j, 0, 0, 0]).get(id); if (f === 2) q[1]++; else if (f === 1) q[3]++; } }
  const QL = [...Q.values()].sort((a, b) => b[1] - a[1] || b[3] - a[3]).slice(0, 12).map(q => [q[0], q[1], n(q[1]), q[3]]);
  const K = new Map(); for (const r of R) for (const [t, m, k] of r.L) { const a = K.get(t) || K.set(t, [t, 0, 0]).get(t); a[1] += m; a[2] += k; }
  const H = R.flatMap(r => r.h.map(h => h[1] / 60)), bts = [[0, 10, 'Di bawah 10 menit'], [10, 20, '10 sampai 20 menit'], [20, 30, '20 sampai 30 menit'], [30, 45, '30 sampai 45 menit'], [45, 60, '45 sampai 60 menit'], [60, 1e9, 'Lebih dari 1 jam']];
  w.replaceChildren(E('div', { class: 'rcI' },
    bab('Quest', E('p', { class: 'ket', teks: 'Berapa pemain yang menyelesaikannya.' }), legenda(['', 'Selesai'], ['jln', 'Sedang berjalan']), sub('Cerita utama'), batang(B, '', R.length), sub('Quest warga'), QL.length ? batang(QL, '', R.length) : kosong('Belum ada yang dimulai.')),
    bab('Koin', E('p', { class: 'ket', teks: `Jumlah dari ${n(R.length)} pemain. Rata-rata di dompet ${n(Math.round(R.reduce((s, r) => s + r.ada, 0) / R.length))} koin.` }), ...grafikKoin([...K.values()], 7)),
    bab('Waktu nyata per hari di game', E('p', { class: 'ket', teks: 'Berapa lama pemain menjalani satu hari penuh di dalam game.' }), H.length ? batang(bts.map(([a, b, t]) => { const v = H.filter(x => x >= a && x < b).length; return [t, v, `${n(v)} hari`]; })) : kosong('Belum ada satu hari penuh.'))));
}

/* ---------- rincian satu pemain ---------- */
async function isiRincian(q, w) {
  let r; try { const d = await getDoc(doc(db, 'rincian', q.id)); r = d.exists() ? rapikan(d.data().isi) : null; } catch (e) { console.warn('rincian', e); w.replaceChildren(kosong('Rincian gagal dimuat. Tutup, lalu buka lagi.')); return; }
  const info = E('p', { class: 'ket', teks: `Main ${n(q.sesi)} kali, pertama ${tgl(ms(q.pertama), 0)}, di ${q.alat || 'perangkat lain'}${q.versi ? ', versi ' + q.versi : ''}.` });
  if (!r) { w.replaceChildren(info, kosong('Belum ada rincian. Terisi setelah pemain ini bermain lagi.')); return; }
  const butir = (j, t, ok) => E('li', { class: ok ? 'ok' : null }, E('b', { teks: j }), E('span', { teks: t })), daf = (...x) => E('ul', {}, ...x), H = r.h.slice(-10);
  const jalur = E('div', { class: 'jl', 'aria-hidden': 'true' }, ...r.bab.map((_, i) => E('i', { class: i < r.n ? 'ok' : i === r.n && r.bh ? 'jln' : '' })));
  const quest = bab('Quest', sub(`Cerita utama, ${r.n} dari ${r.bab.length} bab selesai`), jalur, r.bh ? daf(...r.bab.slice(0, r.n).map((j, i) => butir(`${i + 1}. ${j}`, 'Selesai', 1)), ...(r.n < r.bab.length ? [butir(`${r.n + 1}. ${r.bab[r.n]}`, `Berjalan sejak hari ${n(r.bh)}`)] : [])) : kosong('Belum dimulai.'),
    sub('Quest warga'), r.q.length || r.l.length ? daf(...r.q.map(x => butir(x[1], x[2] === 2 ? x[4] ? `Selesai, hari ${n(x[3])} sampai ${n(x[4])}` : 'Selesai' : x[2] === 3 ? 'Terputus sebelum selesai' : `Berjalan sejak hari ${n(x[3])}`, x[2] === 2)), ...r.l.map(x => butir(x[1], 'Selesai di permainan sebelumnya', 1))) : kosong('Belum ada yang dimulai.'));
  const koin = bab('Koin', E('p', { class: 'ket', teks: `${n(r.ada)} di dompet, ${n(r.peti)} di peti gudang.` }), ...grafikKoin(r.L, 6), ...(H.length ? [sub('Isi dompet di akhir hari'), batang(H.map(h => [`Hari ${n(h[0])}`, h[2], n(h[2])]))] : []));
  const waktu = bab('Waktu nyata per hari di game', H.length ? E('p', { class: 'ket', teks: `Rata-rata ${perHari(q)} dari ${n(q.hariN)} hari yang dimainkan penuh.` }) : kosong('Belum ada satu hari penuh.'), ...(H.length ? [batang(H.map(h => [`Hari ${n(h[0])}`, h[1], lama(h[1])]))] : []));
  w.replaceChildren(info, E('div', { class: 'rcI' }, quest, koin, waktu));
}
$('cari').addEventListener('input', tabel); $('urut').addEventListener('change', () => coba(() => pemain(), 'pemain')); $('bLagi').addEventListener('click', () => coba(() => pemain(1), 'pemain')); $('sSaran').addEventListener('change', () => coba(saran, 'saran'));
$('bCsv').addEventListener('click', () => {
  // nama diisi pemain: tanda rumus di awal sel dimatikan supaya aman dibuka di Excel
  const s = v => { let t = String(v ?? ''); if (/^[=+\-@\t\r]/.test(t)) t = "'" + t; return '"' + t.replace(/"/g, '""') + '"'; }, B = [['Nama', 'Email', 'Menit main', 'Kali main', 'Hari di game', 'Tempat', 'Quest selesai', 'Bab utama selesai', 'Koin', 'Menit nyata per hari game', 'Perangkat', 'Terakhir main', 'Pertama main'], ...D.map(q => [nama(q), q.email || '', Math.round(q.detik / 60), q.sesi, q.hari || '', q.tempat || '', q.quest ?? '', q.bab ?? '', q.koin ?? '', q.hariN ? Math.round(q.hariD / q.hariN / 6) / 10 : '', q.alat || '', tgl(ms(q.akhir)), tgl(ms(q.pertama))])];
  const a = E('a', { href: URL.createObjectURL(new Blob(['\ufeff' + B.map(b => b.map(s).join(',')).join('\r\n')], { type: 'text/csv' })), download: `pemain-ranera-${hariIni()}.csv` }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
});
async function segarkan() { buka.clear(); const b = $('bSegar'); b.disabled = true; $('galat').textContent = ''; await Promise.all([coba(ringkasan, 'ringkasan'), coba(grafik, 'grafik'), coba(perkembangan, 'perkembangan'), coba(saran, 'saran'), coba(() => pemain(), 'pemain')]); b.disabled = false; }
$('bSegar').addEventListener('click', segarkan); let tU = 0; addEventListener('resize', () => { clearTimeout(tU); tU = setTimeout(() => { if (punyaAkses) coba(grafik, 'grafik'); }, 400); });
