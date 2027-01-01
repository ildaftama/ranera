// Halaman admin. Siapa yang boleh membuka diputuskan firestore.rules (koleksi admin), bukan halaman ini.
import { auth, db, siap, saatAkun, google, masuk, keluar, hariIni } from './dasar.js';
import { E, tanya } from './jendela.js';
import { collection, doc, getDoc, getDocs, updateDoc, deleteDoc, query, where, orderBy, limit, startAfter, getAggregate, count, sum } from 'firebase/firestore/lite';
const $ = i => document.getElementById(i), P = collection(db, 'pemain'), KINI = 7 * 6e4, HAL = 100;
const n = v => Number(v || 0).toLocaleString('id-ID'), ms = t => t && t.toMillis ? t.toMillis() : 0;
const lama = d => { const m = Math.round((d || 0) / 60); return m < 1 ? (d ? 'kurang dari 1 menit' : '0 menit') : m < 60 ? m + ' menit' : `${Math.floor(m / 60)} jam${m % 60 ? ` ${m % 60} menit` : ''}`; };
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
  const h = hariIni(), [a, j, k, H] = await Promise.all([getAggregate(query(P, where('sesi', '>', 0)), { n: count() }), getAggregate(P, { d: sum('detik') }), getDocs(query(P, where('akhir', '>', new Date(Date.now() - KINI)), limit(500))), getDocs(query(collection(db, 'harian'), where('tgl', '==', h), limit(1000)))]);
  const N = a.data().n, D = j.data().d, hd = H.docs.reduce((s, d) => s + d.data().detik, 0), isi = [['Pemain', n(N)], ['Main hari ini', n(H.size)], ['Sedang main', n(k.docs.filter(d => d.data().sesi > 0).length)], ['Rata-rata per pemain', lama(N ? D / N : 0)], ['Rata-rata hari ini', lama(H.size ? hd / H.size : 0)], ['Total waktu main', lama(D)]];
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
function tabel() {
  const c = $('cari').value.trim().toLowerCase(), L = D.filter(q => !c || (nama(q) + ' ' + (q.email || '')).toLowerCase().includes(c)), td = (t, k, ...x) => E('td', { 'data-n': t, class: k || null }, ...x);
  $('tabel').tBodies[0].replaceChildren(...L.length ? L.map(q => { const a = ms(q.akhir), kini = Date.now() - a < KINI; return E('tr', {}, td('', '', E('b', { teks: nama(q) }), E('small', { teks: [q.email || 'Tanpa akun', q.saranAkhir ? 'pernah kirim saran' : ''].filter(Boolean).join(', ') })), td('Lama main', 'n', lama(q.detik)), td('Kali main', 'n', n(q.sesi)), td('Hari di game', '', q.hari ? `Hari ${n(q.hari)}` : 'Belum ada', E('small', { teks: q.tempat || '' })), td('Perangkat', '', q.alat || ''), td('Terakhir main', kini ? 'kini' : '', kini ? 'Sedang main' : lalu(a)), td('Pertama main', '', tgl(ms(q.pertama), 0))); }) : [E('tr', {}, E('td', { colspan: 7, class: 'ksg', teks: c ? 'Tidak ada yang cocok di daftar yang sudah dimuat.' : 'Belum ada yang main.' }))]);
}
$('cari').addEventListener('input', tabel); $('urut').addEventListener('change', () => coba(() => pemain(), 'pemain')); $('bLagi').addEventListener('click', () => coba(() => pemain(1), 'pemain')); $('sSaran').addEventListener('change', () => coba(saran, 'saran'));
$('bCsv').addEventListener('click', () => {
  // nama diisi pemain: tanda rumus di awal sel dimatikan supaya aman dibuka di Excel
  const s = v => { let t = String(v ?? ''); if (/^[=+\-@\t\r]/.test(t)) t = "'" + t; return '"' + t.replace(/"/g, '""') + '"'; }, B = [['Nama', 'Email', 'Menit main', 'Kali main', 'Hari di game', 'Tempat', 'Perangkat', 'Terakhir main', 'Pertama main'], ...D.map(q => [nama(q), q.email || '', Math.round(q.detik / 60), q.sesi, q.hari || '', q.tempat || '', q.alat || '', tgl(ms(q.akhir)), tgl(ms(q.pertama))])];
  const a = E('a', { href: URL.createObjectURL(new Blob(['\ufeff' + B.map(b => b.map(s).join(',')).join('\r\n')], { type: 'text/csv' })), download: `pemain-ranera-${hariIni()}.csv` }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
});
async function segarkan() { const b = $('bSegar'); b.disabled = true; $('galat').textContent = ''; await Promise.all([coba(ringkasan, 'ringkasan'), coba(grafik, 'grafik'), coba(saran, 'saran'), coba(() => pemain(), 'pemain')]); b.disabled = false; }
$('bSegar').addEventListener('click', segarkan); let tU = 0; addEventListener('resize', () => { clearTimeout(tU); tU = setTimeout(() => { if (punyaAkses) coba(grafik, 'grafik'); }, 400); });
