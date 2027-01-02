// Halaman admin. Siapa yang boleh membuka diputuskan firestore.rules (koleksi admin), bukan halaman ini.
import { auth, db, siap, saatAkun, google, masuk, keluar, hariIni } from './dasar.js';
import { E, tanya } from './jendela.js';
import { pisah, tumbangLama } from './rinci.js';
import { buatMedan, namaTempat, potongan, letak, LBR } from './medan.js';
import { kain } from './kain.js';
import { collection, doc, getDoc, getDocs, updateDoc, deleteDoc, query, where, orderBy, limit, startAfter, startAt, endAt, documentId, getAggregate, count, sum, serverTimestamp, deleteField } from 'firebase/firestore/lite';
const $ = i => document.getElementById(i), P = collection(db, 'pemain'), KINI = 7 * 6e4, HAL = 10;
const n = v => Number(v || 0).toLocaleString('id-ID'), ms = t => t && t.toMillis ? t.toMillis() : 0;
const lama = d => { const m = Math.round((d || 0) / 60); return m < 1 ? (d ? '< 1 menit' : '0 menit') : m < 60 ? m + ' menit' : `${Math.floor(m / 60)} jam${m % 60 ? ` ${m % 60} menit` : ''}`; };
const tgl = (t, j = 1) => t ? new Date(t).toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', ...(j ? { hour: '2-digit', minute: '2-digit' } : {}) }) : '';
const lalu = t => { const m = Math.round((Date.now() - t) / 6e4); return m < 1 ? 'baru saja' : m < 60 ? m + ' menit lalu' : m < 1440 ? Math.floor(m / 60) + ' jam lalu' : m < 10080 ? Math.floor(m / 1440) + ' hari lalu' : tgl(t, 0); };

const perisai = q => E('span', { class: 'prs' + (q.email ? '' : ' tamu'), 'aria-hidden': 'true', teks: (nama(q).match(/[a-z0-9]/i) || ['?'])[0].toUpperCase() });
const tunggu = (w, k = 4) => w.replaceChildren(...Array.from({ length: k }, () => E(w.tagName === 'UL' ? 'li' : 'div', { class: 'tgg' })));
const petaKecil = q => potongan(q, perisai(q));
/* panel samping untuk rincian. isi(wadah) mengisi panelnya */
function laci(q, judul, ket, isi) {
  const t = E('button', { class: 'tt', type: 'button', 'aria-label': 'Tutup', onclick: () => d.close() }); t.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg>';
  const w = E('div', { class: 'rc' }), d = E('dialog', { class: 'laci', 'aria-label': judul }, E('div', { class: 'lK' }, ...(q ? [perisai(q)] : []), E('div', {}, E('h2', { teks: judul }), E('p', { teks: ket })), t), ...(q && q.tempat ? [petaKecil(q)] : []), w);
  d.addEventListener('click', e => { if (e.target === d && e.clientX < d.getBoundingClientRect().left) d.close(); }); d.addEventListener('close', () => d.remove()); document.body.append(d); tunggu(w, 3); d.showModal(); isi(w); return d;
}
/* kalimat di bawah judul tiap tab */
const KET = { ringkasan: '', pemain: 'Siapa saja yang bermain dan sampai mana mereka.', quest: 'Siapa yang menyelesaikan, berapa lama, dan apakah sempat mati.', kematian: 'Berapa kali pemain mati atau pingsan, di mana, dan dikalahkan siapa.', saran: 'Masukan dari pemain, dan balasanmu untuk mereka.', kemajuan: 'Dari mana koin pemain datang, ke mana perginya, dan berapa lama satu hari di game.' };
const tulisKet = () => { $('jdl').textContent = $('t-' + tab).querySelector('span').textContent; $('jdlK').replaceChildren(...[].concat(KET[tab])); };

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
  $('masuk').hidden = true; $('isi').hidden = false; bukaTab(); segarkan();
}
siap.then(() => saatAkun(periksa));
$('bMasuk').addEventListener('click', async () => { const b = $('bMasuk'); b.disabled = true; $('mGalat').textContent = ''; const g = await masuk(); b.disabled = false; if (g) $('mGalat').textContent = g; else if (google(auth.currentUser) && !punyaAkses) periksa(auth.currentUser); });
$('bKeluar').addEventListener('click', async () => { if (await tanya('Keluar dari akun?', 'Simpanan game di perangkat ini tidak berubah.', [[0, 'Batal'], [1, 'Keluar', true]])) keluar(); });

/* ---------- ringkasan dan grafik ---------- */
const coba = (f, nama) => f().catch(e => { console.warn(nama, e); $('galat').textContent = `Bagian ${nama} gagal dimuat. Tekan Muat ulang.`; });
/* jumlah pemain dipakai tab Ringkasan dan Pemain, dihitung sekali sampai Muat ulang */
let hP = null; const hitungPemain = () => hP = hP || getAggregate(query(P, where('sesi', '>', 0)), { n: count() }).then(a => { total = a.data().n; kaki(); return total; }, e => { hP = null; throw e; });
let aR = null; // angka ringkasan, digambar ulang sesudah grafik selesai supaya ada pembandingnya
const DK = 40, main20 = new Map(); let medan = null, nKini = 0; // 40 pemain terakhir: dipakai peta dan daftar di sampingnya. nKini: semua yang sedang main, dihitung server (1 bacaan)
const hitungKini = () => getAggregate(query(P, where('akhir', '>', new Date(Date.now() - KINI))), { n: count() }).then(a => { nKini = a.data().n; });
const sedang = q => Date.now() - ms(q.akhir) < KINI, urut20 = () => [...main20.values()].sort((x, y) => ms(y.akhir) - ms(x.akhir)).slice(0, DK);
async function ringkasan() {
  const h = hariIni(), [, N, j, H, hd_, hn, T] = await Promise.all([hitungKini(), hitungPemain(), getAggregate(P, { d: sum('detik') }), getDocs(query(collection(db, 'harian'), where('tgl', '==', h), limit(1000))), getAggregate(P, { d: sum('hariD') }), getAggregate(P, { d: sum('hariN') }), getDocs(query(P, orderBy('akhir', 'desc'), limit(DK)))]);
  aR = { N, D: j.data().d, H: H.size, hd: H.docs.reduce((s, d) => s + d.data().detik, 0), hari: hn.data().d ? hd_.data().d / hn.data().d : 0 }; angka();
  main20.clear(); for (const d of T.docs) { const q = { id: d.id, ...d.data() }; if (q.sesi > 0) main20.set(q.id, q); } hidup(); await kabar();
}
function hidup() {
  const L = urut20(), K = Math.max(nKini, L.filter(sedang).length); KET.ringkasan = [E('i', { class: K ? 'ttk' : 'ttk mati' }), K ? `${n(K)} orang sedang bermain sekarang.` : 'Belum ada yang bermain saat ini.']; if (tab === 'ringkasan') tulisKet();
  const f = document.activeElement?.closest?.('#hidup [data-u]')?.dataset.u;
  $('hidup').replaceChildren(...L.length ? L.slice(0, 7).map(q => { const t = namaTempat(q.tempat), b = E('button', { type: 'button', 'data-u': q.id, onclick: () => bukaPemain(q) }, perisai(q), E('span', {}, E('b', { teks: nama(q) }), E('small', {}, ...(sedang(q) ? [E('i', { class: 'ttk' }), t || 'Sedang main'] : [`${lalu(ms(q.akhir))}${t ? ', ' + t : ''}`])))); for (const [e, v] of [['pointerenter', 1], ['focus', 1], ['pointerleave', 0], ['blur', 0]]) b.addEventListener(e, x => { if (x.pointerType !== 'touch') medan?.tunjuk(q.id, v); }); return E('li', {}, b); }) : [E('li', { class: 'ksg', teks: 'Belum ada yang bermain.' })]);
  if (f) document.querySelector(`#hidup [data-u="${CSS.escape(f)}"]`)?.focus();
  if (!L.length) return; medan = medan || buatMedan($('peta'), { pilih: bukaPemain, sorot: (u, v) => document.querySelector(`#hidup [data-u="${CSS.escape(u)}"]`)?.classList.toggle('pl', !!v) });
  medan.isi(L.map(q => ({ q, kini: sedang(q), nama: nama(q), perisai: () => perisai(q) })));
}
/* selama tab Ringkasan terbuka, yang dibaca hanya pemain yang berubah sejak bacaan terakhir (paling sedikit 2 bacaan per menit) */
let jalanP = 0; async function pantau() {
  if (document.hidden || jalanP || tab !== 'ringkasan' || !punyaAkses || !main20.size) return; jalanP = 1;
  try { const [Q] = await Promise.all([getDocs(query(P, where('akhir', '>', new Date(ms(urut20()[0].akhir) + 1)), orderBy('akhir', 'desc'), limit(DK))), hitungKini()]), U = []; for (const d of Q.docs) { const q = { id: d.id, ...d.data() }; if (q.sesi > 0) { main20.set(q.id, q); U.push(q.id); } } hidup(); if (U.length) { U.length = Math.min(U.length, 8); for (const u of U) rP.delete(u); await bacaRincian(U, 1); await gambarKabar(); } } catch (e) { console.warn('pantau', e.code || e); } finally { jalanP = 0; }
}
setInterval(pantau, 6e4); document.addEventListener('visibilitychange', pantau);
/* kabar terbaru: quest yang baru selesai dan pemain baru, dari 30 rincian terakhir */
async function kabar() { if (!rB) { const Q = await getDocs(query(collection(db, 'rincian'), orderBy('waktu', 'desc'), limit(30))); for (const d of Q.docs) rP.set(d.id, rapikan(d.data().isi)); } else for (const r of await rB) rP.set(r.uid, r); await gambarKabar(); }
async function gambarKabar() {
  const B = []; for (const [u, r] of rP) if (r && r.s) for (const x of r.s) if (x[7]) { const bb = /^b\d+$/.test(x[0]), j = bb ? r.bab[+x[0].slice(1)] : [...r.q, ...r.l, ...r.m.flatMap(m => m.q)].find(q => q[0] === x[0])?.[1]; if (j) B.push({ u, t: x[7] * 6e4, j, d: x[3], m: x[4], utuh: x[6] }); }
  /* pemain baru dijadikan satu kabar, supaya waktu ramai kabar quest tidak terdesak */
  const Br = [...main20.values()].filter(q => Date.now() - ms(q.pertama) < 864e5).sort((a, b) => ms(b.pertama) - ms(a.pertama)).slice(0, 3); B.sort((a, b) => b.t - a.t); B.length = Math.min(B.length, Br.length ? 3 : 4); if (Br.length) { B.push({ u: Br[0].id, t: ms(Br[0].pertama), br: Br.map(nama) }); B.sort((a, b) => b.t - a.t); }
  for (const q of main20.values()) { namaQ.set(q.id, nama(q)); dokQ.set(q.id, q); if (q.email) gQ.add(q.id); } await bacaNama(B.map(b => b.u));
  $('kabar').replaceChildren(...B.length ? B.map(b => E('li', {}, perisai({ id: b.u, nama: namaQ.get(b.u), email: gQ.has(b.u) }), E('div', {}, E('p', {}, ...(b.br || [namaQ.get(b.u)]).flatMap((v, i, A) => [i ? i === A.length - 1 ? A.length > 2 ? ', dan ' : ' dan ' : ', ' : '', E('b', { teks: v })]), b.j ? ' menyelesaikan ' : ' mulai bermain', ...(b.j ? [E('b', { teks: b.j })] : [])), E('small', { teks: [lalu(b.t), b.j && b.d >= 0 && b.utuh ? `dalam ${lama(b.d)}` : '', b.m ? `mati ${n(b.m)} kali` : ''].filter(Boolean).join(', ') })))) : [E('li', { class: 'ksg', teks: 'Belum ada kabar.' })]);
}
function angka() {
  if (!aR) return; const a = aR, j = dG ? dG.slice(23).reduce((s, v) => s + v, 0) / 7 : 0, beda = (v, l) => v === l ? ['sama dengan kemarin'] : [E('b', { class: v > l ? 'naik' : 'turun', teks: `${v > l ? 'naik' : 'turun'} ${n(Math.abs(v - l))}` }), ' dari kemarin'];
  const isi = [['Semua pemain', n(a.N), ['sejak dibuka']], ['Total waktu main', a.D > 36e4 ? n(Math.round(a.D / 3600)) + ' jam' : lama(a.D), [`rata-rata ${lama(a.N ? a.D / a.N : 0)} per pemain`]], ['Main hari ini', lama(a.H ? a.hd / a.H : 0), ['rata-rata per pemain']], ['Satu hari di game', a.hari ? lama(a.hari) : 'Belum ada', ['waktu nyata, rata-rata']]];
  $('angka').replaceChildren(...isi.map(([t, v, k]) => E('div', {}, E('dt', { teks: t }), E('dd', { class: 'v', teks: v }), E('dd', { class: 'k' }, ...k))));
  $('hr1').firstElementChild.textContent = `${n(a.H)} pemain hari ini`; $('hrK').replaceChildren(...(dG ? [...beda(a.H, dG[28]), `. Seminggu ini rata-rata ${j.toLocaleString('id-ID', { maximumFractionDigits: 1 })} per hari.`] : []));
}
let dG = null, lG = 0, hG = 0; // isi grafik diingat: ukuran layar berubah cukup digambar ulang, tanpa membaca lagi
async function grafik(ulang) {
  if (ulang && !dG || !$('grafik').clientWidth && dG) return; const T = Array.from({ length: 30 }, (_, i) => Date.now() - (29 - i) * 864e5); if (!ulang) { dG = (await Promise.all(T.map(t => getAggregate(query(collection(db, 'harian'), where('tgl', '==', hariIni(t))), { n: count() })))).map(a => a.data().n); angka(); }
  /* rentang awalnya mengikuti umur datanya: web yang baru beberapa hari tidak perlu 30 hari yang kosong */
  if (!hG) { const a = dG.findIndex(v => v); hG = a < 0 || a > 22 ? 7 : a > 15 ? 14 : 30; for (const x of document.querySelectorAll('#rtg button')) x.setAttribute('aria-pressed', String(+x.dataset.h === hG)); }
  const V = dG.slice(-hG), TT = T.slice(-hG), nm = t => new Date(t).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', timeZone: 'Asia/Jakarta' }), B = $('grafik'), W = Math.max(280, lG = B.clientWidth), H = 300, L = 34, bw = 28, Hh = H - bw;
  const mx = Math.max(...V, 1), lk = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000, 1e4].find(s => mx / s <= 4) || mx, atas = Math.ceil(mx / lk) * lk, y = v => Hh - v / atas * (Hh - 14), s = (W - L) / hG, S = (t, a, ...k) => { const e = document.createElementNS('http://www.w3.org/2000/svg', t); for (const i in a) e.setAttribute(i, a[i]); e.append(...k); return e; };
  const g = S('svg', { viewBox: `0 0 ${W} ${H}`, role: 'group', 'aria-label': `Jumlah pemain tiap hari, ${hG} hari terakhir` });
  for (let v = 0; v <= atas; v += lk) g.append(S('line', { x1: L, x2: W, y1: y(v) + .5, y2: y(v) + .5 }), S('text', { x: L - 10, y: y(v) + 5, 'text-anchor': 'end' }, n(v)));
  const ket = E('div', { id: 'ket', hidden: true, role: 'status' }), tiap = hG === 7 ? 1 : hG === 14 ? W < 560 ? 3 : 2 : W < 560 ? 7 : 5;
  V.forEach((v, i) => { const x = L + i * s, w = Math.min(44, s * .74), xx = x + (s - w) / 2, akhir = i === hG - 1, q = S('g', { tabindex: 0, class: akhir ? 'kini' : '', 'aria-label': `${nm(TT[i])}: ${v} pemain` }, S('rect', { x, y: 0, width: s, height: Hh, fill: 'transparent', stroke: 'none' })); if (v) { const t = y(v), r = Math.min(4, Hh - t), b = S('path', { d: `M${xx} ${Hh}V${t + r}Q${xx} ${t} ${xx + r} ${t}H${xx + w - r}Q${xx + w} ${t} ${xx + w} ${t + r}V${Hh}Z`, class: 'b' }); b.style.animationDelay = i * 12 + 'ms'; q.append(b); }
    if ((hG - 1 - i) % tiap === 0) g.append(S('text', { x: akhir && hG > 7 ? W : x + s / 2, y: H - 3, 'text-anchor': akhir && hG > 7 ? 'end' : 'middle' }, akhir ? 'Hari ini' : nm(TT[i])));
    const on = () => { ket.hidden = false; ket.textContent = `${nm(TT[i])}: ${n(v)} pemain`; ket.style.transform = `translate(${Math.min(W - ket.offsetWidth, Math.max(0, x + s / 2 - ket.offsetWidth / 2))}px,${Math.max(0, y(v) - 44)}px)`; }; q.addEventListener('pointerenter', on); q.addEventListener('focus', on); q.addEventListener('blur', () => { ket.hidden = true; }); g.append(q); });
  g.addEventListener('pointerleave', () => { ket.hidden = true; }); B.replaceChildren(g, ket);
  $('grafikT').replaceChildren(E('table', {}, E('tbody', {}, ...V.map((v, i) => E('tr', {}, E('td', { teks: nm(TT[i]) }), E('td', { class: 'n', teks: n(v) }))).reverse())));
}
for (const b of document.querySelectorAll('#rtg button')) b.addEventListener('click', () => { hG = +b.dataset.h; for (const x of document.querySelectorAll('#rtg button')) x.setAttribute('aria-pressed', String(x === b)); coba(() => grafik(1), 'grafik'); });

/* ---------- saran ---------- */
const JN = { Saran: 'Saran', Bug: 'Ada yang rusak', Pujian: 'Yang disukai' };
const N = { semua: 0, habis: 0, ujung: null, D: null }, draf = new Map(); // D: saran yang sudah dimuat. draf: balasan yang sedang ditulis, tidak hilang waktu Muat ulang
const KS = collection(db, 'saran'), isiS = d => ({ id: d.id, ref: d.ref, ...d.data() });
/* "Perlu dibalas" dibaca menurut tanda selesai lalu diurutkan di sini, karena gabungan keduanya butuh indeks di Firestore. "Semua" dibaca 20 per kali */
async function saran(lagi) {
  const semua = N.semua; if (!lagi) { N.ujung = null; N.D = null; }
  const Q = await getDocs(semua ? query(KS, orderBy('waktu', 'desc'), ...(N.ujung ? [startAfter(N.ujung)] : []), limit(20)) : query(KS, where('selesai', '==', false), limit(200)));
  if (semua !== N.semua) return; N.D = [...(lagi && N.D || []), ...Q.docs.map(isiS)]; if (!semua) { N.D.sort((a, b) => ms(b.waktu) - ms(a.waktu)); lencana(N.D.length); } N.ujung = Q.docs[Q.docs.length - 1] || null; N.habis = !semua || Q.size < 20; daftarSaran();
}
let jml = 0; const lencana = v => { jml = Math.max(0, v); $('jSaran').hidden = !jml; $('jSaran').textContent = n(jml); $('jSaran').setAttribute('aria-label', `${n(jml)} perlu dibalas`); };
const hitungSaran = async () => lencana((await getAggregate(query(KS, where('selesai', '==', false)), { n: count() })).data().n);
function daftarSaran() {
  const j = $('jns').value, L = (N.D || []).filter(q => !j || q.jenis === j); $('bSaranLagi').hidden = N.habis;
  $('saran').replaceChildren(...L.length ? L.map(satuSaran) : [E('p', { class: 'ksg', teks: j ? 'Tidak ada saran jenis ini.' : N.semua ? 'Belum ada saran.' : 'Semua saran sudah dibalas.' })]);
}
function satuSaran(q) {
  const e = E('article', { class: 'sr pnl' }), ganti = () => e.replaceWith(satuSaran(q)), ket = E('p', { class: 'ket', role: 'status' }), nm = q.nama || 'Tamu ' + q.uid.slice(0, 5);
  const galat = (b, x) => { console.warn('saran', x.code || x); b.disabled = false; ket.className = 'ket glt'; ket.textContent = x.code === 'permission-denied' ? 'Ditolak Firestore. Aturan untuk balasan belum diterbitkan.' : 'Belum tersimpan. Periksa internetmu, lalu coba lagi.'; };
  const tb = (teks, f, k = 'tx') => E('button', { type: 'button', class: k, teks, onclick: f }), d = E('div', { class: 'd' }, E('p', { teks: q.isi }));
  e.append(perisai({ id: q.uid, nama: q.nama, email: 1 }), E('div', { class: 'm' }, E('b', { teks: nm }), E('span', { class: 'jn ' + (q.jenis in JN ? q.jenis : ''), teks: JN[q.jenis] || q.jenis }), E('span', { teks: lalu(ms(q.waktu)) }), E('span', { teks: q.alat + (/^t/.test(q.versi) ? ', versi ' + q.versi : '') })), d);
  if (q.balas && !draf.has(q.id)) d.append(E('div', { class: 'bls' }, E('small', { teks: `Balasanmu, ${lalu(ms(q.balasWaktu))}. ${q.dibaca ? 'Sudah dibaca pemain.' : 'Belum dibaca pemain.'}` }), E('p', { teks: q.balas })));
  if (draf.has(q.id)) {
    const t = E('textarea', { maxlength: 2000, id: 'b-' + q.id }), k = E('button', { class: 'ut', type: 'submit', teks: q.balas ? 'Simpan balasan' : 'Kirim balasan' }); t.value = draf.get(q.id); t.addEventListener('input', () => draf.set(q.id, t.value));
    ket.textContent = 'Pemain mendapat notif waktu membuka Ranera.';
    const f = E('form', {}, E('label', { for: 'b-' + q.id, teks: `Balasan untuk ${nm}` }), t, ket, E('div', { class: 'a' }, k, tb('Batal', () => { draf.delete(q.id); ganti(); })));
    f.addEventListener('submit', async x => {
      x.preventDefault(); const v = t.value.trim(); if (!v) { ket.className = 'ket glt'; ket.textContent = 'Tulis dulu balasannya.'; t.focus(); return; } k.disabled = true;
      try { await updateDoc(q.ref, { balas: v, balasWaktu: serverTimestamp(), dibaca: deleteField(), selesai: true }); } catch (x) { galat(k, x); return; }
      if (!q.selesai) lencana(jml - 1); const w = Date.now(); Object.assign(q, { balas: v, balasWaktu: { toMillis: () => w }, selesai: true }); delete q.dibaca; draf.delete(q.id); ganti();
    });
    d.append(f); return e;
  }
  const s = tb(q.selesai ? 'Buka lagi' : 'Selesai tanpa balasan', async () => { s.disabled = true; try { await updateDoc(q.ref, { selesai: !q.selesai }); } catch (x) { galat(s, x); return; } q.selesai = !q.selesai; lencana(jml + (q.selesai ? -1 : 1)); ganti(); });
  const h = tb('Hapus', async () => { if (!await tanya('Hapus saran ini?', 'Saran dan balasannya tidak bisa dikembalikan.', [[1, 'Hapus'], [0, 'Batal', true]])) return; h.disabled = true; try { await deleteDoc(q.ref); } catch (x) { galat(h, x); return; } if (!q.selesai) lencana(jml - 1); N.D = N.D.filter(x => x !== q); daftarSaran(); }, 'tx hps');
  d.append(E('div', { class: 'a' }, tb(q.balas ? 'Ubah balasan' : 'Balas', () => { draf.set(q.id, q.balas || ''); ganti(); document.getElementById('b-' + q.id)?.focus(); }, q.balas || q.selesai ? 'tx' : 'ut'), s, h), ket); return e;
}
$('jns').addEventListener('change', daftarSaran); $('bSaranLagi').addEventListener('click', async () => { const b = $('bSaranLagi'); b.disabled = true; await coba(() => saran(1), 'saran'); b.disabled = false; });
for (const b of document.querySelectorAll('#slS button')) b.addEventListener('click', () => { N.semua = +b.dataset.s; for (const x of document.querySelectorAll('#slS button')) x.setAttribute('aria-pressed', String(x === b)); coba(saran, 'saran'); });

/* ---------- pemain ---------- */
/* Bacaan Firestore dihitung per baris, jadi tabel hanya mengambil 10 baris, sisanya kalau diminta. Yang sudah diambil diingat sampai Muat ulang ditekan.
   Saringan tanggal dan urutan lain butuh indeks gabungan di Firestore, jadi urutan lain baru dibuka setelah semua baris di rentang itu dimuat dan diurutkan di sini. */
let total = null, S = { D: [] }, giliran = 0, hasil = null, uP = 'akhir'; // S: daftar yang sedang tampil; hasil: temuan pencarian di server; uP: urutan pilihan pemakai
const ingat = new Map(), LENGKAP = ['akhir', 'detik', 'pertama']; // semua pemain punya tiga kolom ini, jadi daftarnya pasti utuh
const HARI = 864e5, awal = t => Date.parse(t + 'T00:00:00+07:00'), iso = (t = Date.now()) => new Date(t + 7 * 36e5).toISOString().slice(0, 10), blnDepan = b => { const [y, m] = b.split('-').map(Number); return awal(m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`); };
/* rentang waktu WIB yang dipilih: [mulai, sebelum], null = semua waktu, 0 = tanggalnya belum lengkap */
function rentang() {
  const k = $('wkt').value, h = awal(iso()), a = $('tglA').value, b = $('tglB').value;
  if (k === 'hari') return [h, h + HARI]; if (k === 'kemarin') return [h - HARI, h]; if (k === 'pekan') return [h - 6 * HARI, h + HARI];
  if (k === 'bulanIni') return [awal(iso().slice(0, 7) + '-01'), h + HARI]; if (k === 'bulan') return [awal($('bln').value + '-01'), blnDepan($('bln').value)];
  if (k === 'tanggal') return a ? [awal(a), awal(a) + HARI] : 0; if (k === 'antara') return a && b ? [awal(a < b ? a : b), awal(a < b ? b : a) + HARI] : 0; return null;
}
const saring = (r, k) => r ? [where(k, '>=', new Date(r[0])), where(k, '<', new Date(r[1]))] : [];
async function ambil(s, mau) {
  const sampai = s.D.length + mau;
  while (!s.utuh && s.D.length < sampai) { const m = Math.min(500, sampai - s.D.length), Q = await getDocs(query(P, ...s.syarat, orderBy(s.urut, 'desc'), ...(s.ujung ? [startAfter(s.ujung)] : []), limit(m))); s.D.push(...Q.docs.map(d => ({ id: d.id, ...d.data() })).filter(q => q.sesi > 0)); s.ujung = Q.docs[Q.docs.length - 1] || s.ujung; s.utuh = Q.size < m || s.hitung && total !== null && s.D.length >= total; }
}
async function pemain(mau = 0) {
  const g = ++giliran, r = rentang(), b = $('dasar').value, f = r ? b + r : 'semua'; $('dasar').hidden = !r && r !== 0;
  if (r === 0) { S = { D: [], tunggu: 1, utuh: 1 }; tabel(); return; }
  const penuh = ingat.get(f); if (!r) $('urut').value = uP; let u = $('urut').value; if (r && !penuh) $('urut').value = u = b; $('urut').disabled = !!r && !penuh;
  const k = f + '|' + u; let s = penuh || ingat.get(k); if (!s) ingat.set(k, s = { D: [], urut: u, syarat: saring(r, b), hitung: !r && LENGKAP.includes(u) });
  if (!s.D.length && !s.utuh) mau = Math.max(mau, HAL);
  if (mau) { $('kaki').setAttribute('aria-busy', 'true'); for (const x of ['bLagi', 'bSemua']) $(x).disabled = true; try { await (s.jalan = (s.jalan || Promise.resolve()).catch(() => { }).then(() => ambil(s, mau))); } finally { if (g === giliran) { $('kaki').removeAttribute('aria-busy'); for (const x of ['bLagi', 'bSemua']) $(x).disabled = false; } } }
  if (s.utuh && (r || LENGKAP.includes(s.urut))) ingat.set(f, s); if (g !== giliran) return;
  S = s; $('urut').disabled = !!r && !ingat.has(f); tabel();
}
async function semuaPemain() {
  const s = S; $('bSemua').disabled = true; let sisa; try { sisa = (await getAggregate(query(P, ...s.syarat), { n: count() })).data().n - s.D.length; } finally { $('bSemua').disabled = false; }
  if (s !== S || sisa > 500 && !await tanya(`Tampilkan ${n(sisa)} pemain lagi?`, `Ini memakai sekitar ${n(sisa * 2)} bacaan Firestore.`, [[1, 'Tampilkan semua'], [0, 'Batal', true]])) return; await pemain(1e9);
}
/* mencari di server: awalan nama (Budi, budi) atau email, paling banyak 10 per jenis. Nama tamu dicari lewat koleksi tamu yang kuncinya huruf kecil */
const KC = () => $('cari').value.trim(), lokal = () => S.utuh && !S.tunggu; let tC = 0;
async function cari() {
  const c = KC(), l = c.toLowerCase(); if (c.length < 3 || lokal()) return; const ada = ingat.get('cari|' + l); if (ada) { hasil = ada; tabel(); return; }
  const awalan = (k, v, K = P) => getDocs(query(K, orderBy(k), startAt(v), endAt(v + '\uf8ff'), limit(HAL))), V = [...new Set([c, l.replace(/(^|\s)\S/g, x => x.toUpperCase())])];
  const [T, ...A] = await Promise.all([awalan(documentId(), l.replace(/ /g, '_').replace(/\//g, ''), collection(db, 'tamu')), awalan('email', l), ...V.map(v => awalan('nama', v))]), M = new Map(); for (const d of A.flatMap(a => a.docs)) M.set(d.id, d);
  for (const d of await Promise.all(T.docs.map(d => d.data().uid).filter(i => !M.has(i)).map(i => getDoc(doc(P, i))))) if (d.exists()) M.set(d.id, d);
  const h = { l, D: [...M.values()].map(d => ({ id: d.id, ...d.data() })).filter(q => q.sesi > 0) }; ingat.set('cari|' + l, h); if (KC().toLowerCase() === l) { hasil = h; tabel(); }
}
/* baris yang tampil sekarang, sesudah pencarian dan urutan */
function baris() {
  const c = KC().toLowerCase(), r = rentang(), b = $('dasar').value, u = $('urut').value, v = q => { const x = q[u]; return x && x.toMillis ? x.toMillis() : Number.isFinite(x) ? x : -1; }; let L = S.D;
  if (c) { if (hasil && hasil.l === c && !lokal()) { const M = new Map([...L, ...hasil.D].map(q => [q.id, q])); L = [...M.values()].filter(q => !r || ms(q[b]) >= r[0] && ms(q[b]) < r[1]); } L = L.filter(q => (nama(q) + ' ' + (q.email || '')).toLowerCase().includes(c)); }
  return [...L].sort((x, y) => v(y) - v(x));
}
function kaki() {
  const c = KC(), m = S.D.length, t = S.hitung && total !== null ? Math.max(total, m) : 0, L = !c && !S.utuh && m > 0; $('bLagi').hidden = $('bSemua').hidden = !L; $('bSemua').textContent = t ? `Tampilkan semua (${n(t)})` : 'Tampilkan semua';
  $('kTeks').textContent = c || !m ? '' : S.utuh ? `Semua ${n(m)} pemain sudah tampil.` : `Menampilkan ${n(m)}${t ? ` dari ${n(t)}` : ''} pemain.${$('urut').disabled ? ' Urutan lain bisa dipilih setelah semuanya tampil.' : ''}`;
}
const nama = q => q.nama || 'Tamu ' + q.id.slice(0, 5);
const perHari = q => q.hariN ? lama(q.hariD / q.hariN) : '', jalurBab = (r, nm = 1) => { const e = E('div', { class: 'jl' }, ...r.bab.map((_, i) => E('i', { class: i < r.n ? 'ok' : i === r.n && r.bh ? 'jln' : '' }))); if (nm) { e.setAttribute('role', 'img'); e.setAttribute('aria-label', `${r.n} dari ${r.bab.length} bab selesai`); } return e; };
function bukaPemain(q) { laci(q, nama(q), [q.email || (q.nama ? 'Tamu' : 'Tamu tanpa nama'), q.saranAkhir ? 'pernah kirim saran' : ''].filter(Boolean).join(', '), w => isiRincian(q, w)); }
function tabel() {
  const c = KC(), L = baris(), sel = (k, v, s, t) => E('div', { class: 'angk ' + k }, E('small', { teks: t }), E('b', { teks: v }), ...(s ? [E('small', { teks: s })] : []));
  $('tabel').replaceChildren(...L.length ? L.map(q => {
    const a = ms(q.akhir), kini = Date.now() - a < KINI, ada = Number.isFinite(q.quest), R = rP.get(q.id), lain = R ? R.m.reduce((s, x) => s + tamatN(x), 0) : 0, Q = R ? tamatN(R) : ada ? q.quest : 0, akh = kini ? 'Sedang main' : lalu(a);
    return E('li', { class: 'br_', 'data-u': q.id }, E('div', { class: 'org' }, perisai(q), E('div', {}, E('button', { class: 'bk', type: 'button', teks: nama(q), onclick: () => bukaPemain(q) }), ...(R ? [E('small', { class: 'pke', teks: ke(R) })] : []), E('small', { teks: [q.email || (q.nama ? 'Tamu' : 'Tamu tanpa nama'), q.saranAkhir ? 'pernah kirim saran' : ''].filter(Boolean).join(', ') }), E('small', { class: kini ? 'hp kini' : 'hp', teks: akh }))),
      E('div', { class: 'tk' }, E('small', { teks: R && R.bab.length ? `Bab ${n(Math.min(R.n + 1, R.bab.length))} dari ${n(R.bab.length)}` : 'Kemajuan' }), ...(R && R.bab.length ? [jalurBab(R)] : []), E('small', { teks: ada ? `${n(Q)} quest warga selesai${lain ? `, ${n(lain)} di permainan sebelumnya` : ''}` : 'Belum tercatat' })),
      sel('', q.hari ? `Hari ${n(q.hari)}` : '-', namaTempat(q.tempat), 'Di game'), sel('', kini && q.detik < 60 ? 'Baru mulai' : lama(q.detik), perHari(q) ? `${perHari(q)} per hari game` : '', 'Lama main'), sel('lp', ada ? n(q.koin) : '-', '', 'Koin'), sel('mt', R ? `${n(semuaJ(R)[0])} kali` : '-', R && semuaJ(R)[1] ? `pingsan ${n(semuaJ(R)[1])} kali` : '', 'Mati'), E('div', { class: 'angk akh' }, E('small', { teks: 'Terakhir main' }), E('b', { class: kini ? 'kini' : null, teks: akh }), ...(kini ? [E('small', { teks: `tercatat ${lalu(a)}` })] : [])));
  }) : [E('li', { class: 'pnl ksg', teks: S.tunggu ? 'Pilih tanggalnya dulu.' : c ? c.length < 3 && !lokal() ? 'Ketik minimal 3 huruf untuk mencari di semua pemain.' : hasil && hasil.l === c.toLowerCase() || lokal() ? 'Tidak ada pemain yang cocok. Coba huruf depan nama atau emailnya.' : 'Mencari.' : rentang() ? 'Tidak ada pemain di rentang ini.' : 'Belum ada yang main.' })]); kaki();
  const U = L.map(q => q.id).filter(u => !rP.has(u) && !mintaR.has(u)); if (U.length) bacaRincian(U).then(() => { const f = document.activeElement?.closest?.('#tabel [data-u]')?.dataset.u; tabel(); if (f) document.querySelector(`#tabel [data-u="${CSS.escape(f)}"] .bk`)?.focus(); }, e => { console.warn('permainan ke', e); for (const u of U) rP.set(u, null); });
}
/* ---------- grafik batang mendatar: [nama, nilai, tulisan, nilai kedua] ---------- */
const kosong = t => E('p', { class: 'ksg', teks: t });
function batang(D, warna = '', mx = 0) {
  mx = mx || Math.max(1, ...D.map(d => d[1] + (d[3] || 0))); const ruas = (v, k) => { const i = E('i', { class: k }); i.style.width = v / mx * 100 + '%'; return i; };
  return E('ol', { class: 'bt' }, ...D.map(d => E('li', {}, E('b', { teks: String(d[0]) }), E('span', { class: 'bl', 'aria-hidden': 'true' }, ...(d[1] > 0 ? [ruas(d[1], warna)] : []), ...(d[3] > 0 ? [ruas(d[3], 'jln')] : [])), E('span', { class: 'v', teks: d[2] }))));
}
/* kolom tegak untuk hari-hari di game: satu hari satu kolom, rinciannya ditulis di atas waktu disentuh, diarahkan, atau dengan panah kiri kanan */
function kolom(D, label, warna = '') {
  const mx = Math.max(1, ...D.map(d => d[1])), K = E('div', { class: 'ktk', role: 'status' }), B = E('div', { class: 'kl ' + warna }, ...D.map(d => { const i = E('i', { class: d[1] ? '' : d[2] === 'Tidak tercatat' || d[2] === 'Sedang berjalan' ? 'ksn' : 'hk' }); i.style.setProperty('--t', d[1] ? Math.max(3, d[1] / mx * 100) + '%' : '0'); return i; }));
  const w = E('div', { class: 'klm', tabindex: 0, role: 'group', 'aria-label': label + '. Panah kiri dan kanan untuk pindah hari.' }, K, B, E('div', { class: 'uj', 'aria-hidden': 'true' }, E('span', { teks: D[0][0] }), ...(D.length > 1 ? [E('span', { teks: D[D.length - 1][0] })] : []))); w.style.setProperty('--n', D.length); let p = D.reduce((a, d, i) => d[1] ? i : a, 0);
  const pilih = i => { p = Math.max(0, Math.min(D.length - 1, i)); [...B.children].forEach((e, j) => e.classList.toggle('pl', j === p)); K.replaceChildren(E('span', { teks: D[p][0] + ': ' }), D[p][2]); }; pilih(p);
  const di = e => { const i = [...B.children].findIndex(c => e.clientX <= c.getBoundingClientRect().right + 2); pilih(i < 0 ? D.length - 1 : i); }; B.addEventListener('pointermove', di); B.addEventListener('pointerdown', di);
  w.addEventListener('keydown', e => { const k = { ArrowLeft: p - 1, ArrowRight: p + 1, Home: 0, End: D.length - 1 }[e.key]; if (k !== undefined) { e.preventDefault(); pilih(k); } }); return w;
}
const larik = v => Array.isArray(v) ? v.filter(Array.isArray) : [], bab = (j, ...x) => E('section', {}, E('h3', { teks: j }), ...x), sub = t => E('h4', { teks: t }), ang = v => Number.isFinite(+v) ? Math.max(0, +v) : 0;
const legenda = (...x) => E('p', { class: 'lg' }, ...x.map(([k, t]) => E('span', {}, E('i', { class: k }), t)));
/* Uang yang disimpan ke peti atau diambil lagi cuma pindah tempat, jadi bukan koin keluar atau masuk. Kalau yang diambil lebih banyak dari yang disimpan, lebihnya hasil kerja pekerja kebun yang memang ditaruh game langsung di peti */
function tanpaPindah(L) {
  const S = 'Disimpan di peti gudang', A = 'Diambil dari peti gudang', j = L.filter(a => a[0] === S || a[0] === A).reduce((s, a) => s + a[1] - a[2], 0), B = L.filter(a => a[0] !== S && a[0] !== A);
  return j > 0 ? [...B, ['Hasil pekerja dari peti gudang', j, 0]] : B;
}
/* ---------- golongan koin ----------
   [pola sebutan di game, sebutan di sini ('' = sama), golongan waktu masuk, golongan waktu keluar]. Yang tidak dikenali masuk Lainnya, jadi sebutan baru di game tetap terhitung */
const GOL = { darah: 'Membunuh dan menjarah', curi: 'Mencuri dan merampok', tani: 'Kebun dan dagang', kerja: 'Kerja dan quest', beri: 'Hadiah dan temuan', lain: 'Lainnya' }, GOLk = { blj: 'Belanja dan perlengkapan', kbn: 'Kebun dan pekerja', kota: 'Makan, menginap, dan perjalanan', hkm: 'Pajak, denda, dan ganti rugi', hlg: 'Dirampok atau hilang', sdk: 'Quest dan menolong warga', lain: 'Lainnya' };
const KTG = [
  [/^Bayangan Keadilan$/, 'Bayaran membunuh (Bayangan Keadilan)', 'darah'], [/^Jarahan$/, 'Jarahan lama, belum dirinci', 'darah'], [/^Jarahan pemimpin goblin$/, 'Mengalahkan goblin', 'darah'], [/^(Menjarah mayat|Mengalahkan |Mengusir )/, '', 'darah'], [/^Uang tebusan$/, 'Mengampuni musuh yang menyerah', 'darah'],
  [/^Copet dan rampok$/, 'Copet dan rampok lama, belum dirinci', 'curi'], [/^Hasil mencuri$/, 'Mencuri di rumah warga', 'curi'], [/^Kotak simpanan /, 'Merampok simpanan petani', 'curi'], [/^Dari Ingram$/, 'Menjual jadwal jaga Halden', 'curi'], [/^(Mencopet|Merampok|Memeras|Menggeledah|Koin jatuh|Menjarah rumah|Bagian dari)/, '', 'curi'],
  [/^Jual barang$/, 'Menjual barang ke toko', 'tani'], [/^Hasil pekerja/, 'Hasil pekerja kebun', 'tani'], [/^Dibayar /, 'Pesanan warga', 'tani'], [/^Lioba /, 'Menjual barang di Tineira', 'tani'], [/^Menjual (?!jadwal|barang)/, 'Menjual kebun dan ternak', 'tani'], [/^Dikembalikan /, 'Uang korupsi yang kembali', 'tani'], [/^(Jual hasil kebun|Jualan di lapak|Pesanan batal)$/, '', 'tani'],
  [/^Uang dari quest$/, 'Hadiah quest', 'kerja'], [/^Upah dari Meinolf$/, 'Upah menjaga Halden', 'kerja'], [/^Upah kerja$/, '', 'kerja'], [/^(Hadiah |Isi celengan|Koin Bergores)/, '', 'beri'], [/^Koin temuan$/, '', 'beri', 'sdk'], [/^Buku Utang$/, 'Setoran Buku Utang', 'beri'],
  [/^(Belanja |Tempa )/, '', 'lain', 'blj'], [/^Bekal perjalanan$/, '', 'lain', 'blj'],
  [/^(Membeli |Uang paksa )/, 'Membeli kebun dan ternak', 'lain', 'kbn'], [/^(Untuk penyanyi|Pemusik pesta|Hiburan)$/, 'Hiburan', 'lain', 'kota'], [/^Untuk /, 'Kebutuhan pekerja dan pasukan', 'lain', 'kbn'], [/^(Utang |Upah harian)/, 'Gaji pekerja', 'lain', 'kbn'], [/^(Pakan|Jamu) ternak$/, 'Merawat ternak', 'lain', 'kbn'], [/^Modal dagang /, 'Modal dagang', 'lain', 'kbn'], [/^Santunan /, 'Santunan pekerja', 'lain', 'kbn'], [/^Janji di /, 'Menepati janji ke petani', 'lain', 'kbn'], [/^(Beli benih|Perluas kebun|Gerobak baru|Bibit)/, '', 'lain', 'kbn'],
  [/^(Sewa kamar|Menginap)/, 'Menginap', 'lain', 'kota'], [/^(Makan di|Traktir|Minuman untuk)/, 'Makan dan minum di kedai', 'lain', 'kota'], [/^(Kereta ke|Tol |Sewa Utz)/, 'Kereta, tol, dan pemandu', 'lain', 'kota'], [/^Berobat/, 'Berobat', 'lain', 'kota'], [/^Mandi/, '', 'lain', 'kota'],
  [/^(Denda|Ganti rugi|Disita juru)/, 'Denda dan ganti rugi', 'lain', 'hkm'], [/^(Pajak|Tebus barang)/, '', 'lain', 'hkm'], [/^(Dirampok|Dicopet|Perampok di)/, 'Dirampok dan dicopet', 'lain', 'hlg'], [/^Hilang atau disita$/, 'Hilang waktu pingsan, mati, atau dihukum', 'lain', 'hlg'],
  [/^(Sedekah|Sumbangan|Membantu warga)/, 'Sedekah dan sumbangan', 'lain', 'sdk'], [/^(Biaya quest|Bayar utang|Uang tutup mulut|Upah Matz|Menebus Halden|Penjaga untuk)/, 'Biaya quest', 'lain', 'sdk'],
]; const golongan = t => KTG.find(k => k[0].test(t)) || [0, '', 'lain', 'lain'];
/* sebutan yang sama artinya dijumlah jadi satu */
const sebut = L => { const M = new Map(); for (const [t, m, k] of L) { const j = golongan(t)[1] || t, a = M.get(j) || M.set(j, [j, 0, 0, golongan(t)]).get(j); a[1] += m; a[2] += k; } return [...M.values()].map(([j, m, k, q]) => [j, m, k, q[2] || 'lain', q[3] || 'lain']); };
/* i 1 masuk, 2 keluar. Hasil: [nama golongan, jumlah, [[sebutan, jumlah]]] dari yang terbesar */
const perGol = (L, i) => { const M = new Map(), N = i === 1 ? GOL : GOLk; for (const a of L) if (a[i] > 0) { const k = a[i + 2], q = M.get(k) || M.set(k, [N[k], 0, []]).get(k); q[1] += a[i]; q[2].push([a[0], a[i]]); } return [...M.values()].map(q => [q[0], q[1], q[2].sort((x, y) => y[1] - x[1])]).sort((x, y) => (x[0] === 'Lainnya') - (y[0] === 'Lainnya') || y[1] - x[1]); };
const punya = (d, p, t = '') => [sub(`Uang yang dimiliki ${t}${n(d + p)}`), batang([['Di dompet', d, n(d)], ['Di peti gudang', p, n(p)]], '', Math.max(1, d, p))];
/* rincian dikirim dari perangkat pemain, jadi bentuknya diperiksa dan hanya ditulis sebagai teks */
function rapikan(isi) {
  let r; try { r = pisah(JSON.parse(isi)); } catch { } if (!r || typeof r !== 'object') return null; const J = x => ({ ...x, j: Array.isArray(x.j) ? x.j : [0, 0, 0, ...tumbangLama(r, x)] }), R = satuMain(J(r)), b = r.b && typeof r.b === 'object' ? r.b : {}; R.m = (Array.isArray(r.m) ? r.m : []).filter(x => x && typeof x === 'object').map(x => ({ ...satuMain(J(x)), bab: R.bab, n: Math.min(ang(x.b && x.b.n), R.bab.length) })).sort((x, y) => y.no - x.no);
  return { ...R, jl: Array.isArray(r.jl) ? r.jl.map(ang) : [0, 0, 0, 0, 0], d: larik(r.d).map(x => ({ w: ang(x[0]) * 1000, hr: ang(x[1]), k: ['m', 'p', 'g'].includes(x[2]) ? x[2] : 'p', sb: String(x[3] || 'Tidak diketahui').slice(0, 40), tp: String(x[4] || '').slice(0, 70), bb: ang(x[5]), nm: String(x[6] || '').slice(0, 24), i: String(x[7] || '0') })).sort((a, b) => b.w - a.w), l: larik(r.l).map(x => [String(x[0]), String(x[1]), 2, ang(x[3]), ang(x[4])]), c: larik(b.c).map(x => [String(x[0]), ang(x[1]), ang(x[2]), ...x.slice(3, 8).map(ang)]), s: Array.isArray(r.s) ? larik(r.s).map(x => [String(x[0]), ang(x[1]), ang(x[2]), +x[3] >= 0 ? ang(x[3]) : -1, ang(x[4]), ang(x[5]), ang(x[6]), ang(x[7]), String(x[8] || '0')]) : null };
}
/* satu permainan, yang sekarang atau yang lama */
function satuMain(r) {
  const b = r.b && typeof r.b === 'object' ? r.b : {}, k = r.k && typeof r.k === 'object' ? r.k : null, L = Array.isArray(b.L) ? b.L.slice(0, 30).map(String) : [], K = k || {};
  return { i: String(r.i), j: [0, 1, 2, 3, 4].map(i => ang(r.j[i])), no: ang(r.no) || 1, x: !!r.x, hr: ang(r.hr), mn: ang(r.mn), q: larik(r.q).map(x => [String(x[0]), String(x[1]), ang(x[2]), ang(x[3]), ang(x[4]), ...x.slice(5, 10).map(ang)]), bab: L, n: Math.min(ang(b.n), L.length), bh: ang(b.h), adaB: !!r.b, adaK: !!k, ada: ang(K.ada), peti: ang(K.peti), L: sebut(tanpaPindah(larik(K.L).map(a => [String(a[0]), ang(a[1]), ang(a[2])]))), h: larik(r.h).map(h => [ang(h[0]), ang(h[1]), ang(h[2]), String(h[3] ?? '').slice(0, 4), ang(h[4])]) };
}
const ke = r => `Permainan ke-${n(r.no)}${r.x ? ' (perkiraan)' : ''}`, tamatN = r => r.q.filter(x => x[2] === 2).length;
/* rincian pemain yang sedang tampil, untuk nomor permainan di daftar. Dibaca sekali sampai Muat ulang, jadi membuka Rincian tidak membaca lagi */
const rP = new Map(), mintaR = new Set();
async function bacaRincian(U, baru) {
  const A = rB && !baru ? await rB.catch(() => []) : []; for (const r of A) if (!rP.has(r.uid)) rP.set(r.uid, r);
  const L = U.filter(u => !rP.has(u) && !mintaR.has(u)), K = []; if (!L.length) return A.length > 0; for (const u of L) mintaR.add(u); for (let i = 0; i < L.length; i += 30) K.push(L.slice(i, i + 30));
  try { await Promise.all(K.map(async k => { const Q = await getDocs(query(collection(db, 'rincian'), where(documentId(), 'in', k))); for (const u of k) rP.set(u, null); for (const d of Q.docs) rP.set(d.id, rapikan(d.data().isi)); })); } finally { for (const u of L) mintaR.delete(u); } return true;
}
/* koin satu pemain: satu batang per golongan, rinciannya ditulis di bawahnya */
function koinGol(L) {
  const A = [1, 2].map(i => perGol(L, i)), mx = Math.max(1, ...A.flat().map(q => q[1])), jm = Q => n(Q.reduce((s, q) => s + q[1], 0));
  return A.flatMap((Q, i) => [sub(`${i ? 'Keluar' : 'Masuk'} ${jm(Q)}`), Q.length ? E('ol', { class: 'bt gl' }, ...Q.map(q => { const r = E('i', { class: i ? 'klr' : '' }); r.style.width = q[1] / mx * 100 + '%'; return E('li', {}, E('b', { teks: q[0] }), E('span', { class: 'bl', 'aria-hidden': 'true' }, r), E('span', { class: 'v', teks: n(q[1]) }), E('small', { teks: q[2].map(([t, v]) => `${t} ${n(v)}`).join(', ') })); })) : kosong('Belum ada.')]);
}

/* ---------- grafik semua pemain, dari rincian 300 pemain terakhir ---------- */
// dipakai tab Quest dan Kemajuan, dibaca sekali sampai Muat ulang
let rB = null; const semuaRincian = () => rB = rB || getDocs(query(collection(db, 'rincian'), orderBy('waktu', 'desc'), limit(300))).then(Q => Q.docs.map(d => { const r = rapikan(d.data().isi); return r && { ...r, uid: d.id }; }).filter(Boolean), e => { rB = null; throw e; });
async function perkembangan() {
  const R = await semuaRincian(), w = $('kembang');
  if (!R.length) { w.replaceChildren(kosong('Belum ada data. Terisi setelah ada yang bermain di versi ini.')); return; }
  const K = new Map(); for (const r of R) for (const a of r.L) { const q = K.get(a[0]) || K.set(a[0], [a[0], 0, 0, a[3], a[4]]).get(a[0]); q[1] += a[1]; q[2] += a[2]; }
  const H = R.flatMap(r => r.h.filter(h => !h[4]).map(h => h[1] / 60)), bts = [[0, 10, 'Di bawah 10 menit'], [10, 20, '10 sampai 20 menit'], [20, 30, '20 sampai 30 menit'], [30, 45, '30 sampai 45 menit'], [45, 60, '45 sampai 60 menit'], [60, 1e9, 'Lebih dari 1 jam']];
  const rt = k => Math.round(R.reduce((s, r) => s + r[k], 0) / R.length), pj = (...x) => E('section', { class: 'pnl' }, ...x), A = [...K.values()], M = perGol(A, 1), Kl = perGol(A, 2), jm = Q => Q.reduce((s, q) => s + q[1], 0), tM = jm(M), tK = jm(Kl), pita = Q => Q.map(q => [q[0], q[1], n(q[1])]);
  const J = ['darah', 'curi'].map(k => jm(A.filter(a => a[3] === k))), ps = v => tM ? v / tM * 100 : 0, psn = v => `${ps(v) > 0 && ps(v) < 1 ? '< 1' : n(Math.round(ps(v)))}%`, puncak = A.reduce((a, q) => q[1] > (a ? a[1] : 0) ? q : a, null);
  w.replaceChildren(ubin([['Koin masuk', n(tM), `dari ${n(R.length)} pemain`], ['Koin keluar', n(tK), tM ? `${psn(tK)} dari yang masuk` : ''], ['Dari mencuri dan merampok', psn(J[1]), `${n(J[1])} koin`], ['Sumber terbesar', puncak ? psn(puncak[1]) : '-', puncak ? puncak[0] : '']]),
    pj(E('div', { class: 'jdl' }, E('h2', { teks: 'Aliran koin' }), legenda(['', 'Masuk'], ['klr', 'Keluar'], ['jln', 'Belum dibelanjakan'])), E('p', { class: 'ket', teks: `Dijumlah dari permainan terakhir ${n(R.length)} pemain. Menyimpan uang di peti gudang tidak dihitung keluar.` }), E('div', { class: 'pcS', id: 'alr' }, ...(tM ? [aliran(pita(M), pita(Kl), tM, tK)] : [kosong('Belum ada koin yang tercatat.')])), E('div', { class: 'hpS' }, sub(`Masuk ${n(tM)}`), batang(pita(M)), sub(`Keluar ${n(tK)}`), batang(pita(Kl), 'klr'))),
    rincianGol('Dari mana koinnya', M, tM, 1, R), rincianGol('Dipakai untuk apa', Kl, tK, 2, R), E('p', { class: 'ket', teks: 'Tekan satu baris untuk melihat siapa saja pemainnya. Mencopet, merampok, memeras, dan menjarah baru dicatat terpisah mulai 3 Januari 2027, jadi koin sebelum itu tertulis belum dirinci.' }),
    E('div', { class: 'dua sama' },
    pj(E('h2', { teks: 'Uang rata-rata pemain' }), batang([['Di dompet', rt('ada'), n(rt('ada'))], ['Di peti gudang', rt('peti'), n(rt('peti'))]], '', Math.max(1, rt('ada'), rt('peti')))),
    pj(E('h2', { teks: 'Lama nyata satu hari di game' }), H.length ? batang(bts.map(([a, b, t]) => { const v = H.filter(x => x >= a && x < b).length; return [t, v, `${n(v)} hari`]; })) : kosong('Belum ada satu hari penuh.'))));
}
const ubin = D => E('dl', { class: 'ubin' }, ...D.map(([t, v, k, c]) => E('div', {}, E('dt', { teks: t }), E('dd', { class: 'v' + (c ? ' ' + c : ''), teks: v }), E('dd', { class: 'k', teks: k }))));
/* semua sebutan koin per golongan. Tiap baris bisa ditekan untuk melihat pemainnya */
function rincianGol(j, Q, t, i, R) {
  const siapa = a => R.map(r => [r.uid, r.L.reduce((s, x) => s + (x[0] === a ? x[i] : 0), 0)]).filter(x => x[1]).sort((x, y) => y[1] - x[1]);
  return E('section', { class: 'pnl gol' }, E('div', { class: 'jdl' }, E('h2', { teks: j }), E('b', { teks: `${n(t)} koin` })), Q.length ? E('div', { class: 'golI' }, ...Q.map(q => E('div', {}, E('h3', {}, q[0], E('small', { teks: `${n(q[1])}, ${q[1] / t < .01 ? '< 1' : n(Math.round(q[1] / t * 100))}%` })), E('ol', { class: 'bt' }, ...q[2].map(([a, v]) => { const l = E('i', { class: i === 2 ? 'klr' : '' }), S_ = siapa(a); l.style.width = v / q[2][0][1] * 100 + '%';
    return E('li', {}, E('button', { type: 'button', class: 'bkG', teks: a, onclick: () => laci(null, a, `${n(v)} koin ${i === 1 ? 'masuk' : 'keluar'}, dari ${n(S_.length)} pemain.`, w => daftarOrang(w, S_, v => `${n(v)} koin`)) }), E('span', { class: 'bl', 'aria-hidden': 'true' }, l), E('span', { class: 'v', teks: n(v) }), E('small', { teks: `${n(S_.length)} pemain` })); }))))) : kosong('Belum ada.'));
}
/* daftar pemain di panel samping: [[uid, nilai]], 15 dulu supaya bacaannya irit */
async function daftarOrang(w, D, tulis, maks = 15) {
  const L = D.slice(0, maks); try { await bacaNama(L.map(x => x[0])); } catch (e) { console.warn('nama', e); w.replaceChildren(kosong('Nama pemain gagal dimuat. Tutup, lalu buka lagi.')); return; }
  const b = E('button', { class: 'tx', type: 'button', teks: `Tampilkan semua (${n(D.length)})` }); b.onclick = () => { b.disabled = true; daftarOrang(w, D, tulis, 1e9); };
  w.replaceChildren(E('ol', { class: 'qp' }, ...L.map(([u, v]) => E('li', { class: 'tkn' }, perisai(orang(u)), E('button', { type: 'button', class: 'bkO', teks: nama(orang(u)), onclick: () => bukaPemain(orang(u)) }), E('div', { class: 'hs', teks: tulis(v) })))), ...(D.length > L.length ? [b] : []));
}
/* aliran koin: sumber di kiri, kantong pemain di tengah, belanja di kanan. Tebal pita sebanding dengan jumlah koinnya */
const SV = (t, a, ...k) => { const e = document.createElementNS('http://www.w3.org/2000/svg', t); for (const i in a) e.setAttribute(i, a[i]); e.append(...k); return e; };
function aliran(M, K, tM, tK) {
  const sisa = tM - tK, mx = Math.max(tM, tK), W = 1100, jr = 14, Hg = 340, sk = Hg / mx, Kn = [...K.map(a => [...a, '#d08a3e']), ...(sisa > 0 ? [['Belum dibelanjakan', sisa, n(sisa), '#8a7a5f']] : [])], Kr = [...M.map(a => [...a, '#6f9bdc']), ...(sisa < 0 ? [['Dari tabungan lama', -sisa, n(-sisa), '#8a7a5f']] : [])];
  // tiap baris minimal setinggi dua baris tulisan, jadi sumber yang kecil tetap terbaca
  const susun = L => { let y = 0; return L.map(a => { const h = Math.max(2, a[1] * sk), b = Math.max(h, 44), r = { a, h, y: y + (b - h) / 2 }; y += b + jr; return Object.assign(r, { z: y - jr }); }); }, A = susun(Kr), B = susun(Kn), tg_ = L => L.length ? L[L.length - 1].z : 0, H = Math.max(tg_(A), tg_(B), Hg) + 62, tg = (H + 54) / 2, x0 = 236, x1 = 520, x2 = 580, x3 = W - 236;
  for (const L of [A, B]) { const d = tg - tg_(L) / 2; for (const r of L) r.y += d; } const s = SV('svg', { viewBox: `0 0 ${W} ${H}`, role: 'group', 'aria-label': 'Aliran koin' });
  const pita = (L, ki) => { let y = tg - Hg / 2; for (const r of L) { const [a, v, t, w] = r.a, p = Math.round(v / mx * 100), X0 = ki ? x0 : x2, X1 = ki ? x1 : x3, y0 = ki ? r.y : y, y1 = ki ? y : r.y, m = (X0 + X1) / 2, h = Math.max(1, v * sk), lx = ki ? x0 - 22 : x3 + 22, ry = r.y + r.h / 2, ta = ki ? 'end' : 'start';
    s.append(SV('g', { 'data-a': '', tabindex: 0, 'aria-label': `${a}: ${t} koin, ${p} persen` }, SV('rect', { x: ki ? 0 : x3, y: ry - 24, width: x0, height: 48, fill: 'transparent' }), SV('path', { fill: w, d: `M${X0} ${y0}C${m} ${y0} ${m} ${y1} ${X1} ${y1}V${y1 + (ki ? h : r.h)}C${m} ${y1 + (ki ? h : r.h)} ${m} ${y0 + (ki ? r.h : h)} ${X0} ${y0 + (ki ? r.h : h)}Z` }), SV('rect', { x: ki ? x0 - 10 : x3, y: r.y, width: 10, height: r.h, rx: 2, fill: w }), SV('text', { x: lx, y: ry - 3, 'text-anchor': ta, 'font-weight': 700 }, a), SV('text', { class: 'nl', x: lx, y: ry + 17, 'text-anchor': ta }, `${t} (${p < 1 ? '< 1' : p}%)`))); y += v * sk; } };
  pita(A, 1); pita(B, 0); s.append(SV('rect', { x: x1, y: tg - Hg / 2, width: x2 - x1, height: Hg, rx: 3, fill: '#efe6d3' }), SV('text', { class: 'jt', x: (x1 + x2) / 2, y: tg - Hg / 2 - 34, 'text-anchor': 'middle' }, 'Kantong pemain'), SV('text', { class: 'nl', x: (x1 + x2) / 2, y: tg - Hg / 2 - 13, 'text-anchor': 'middle' }, `${n(tM)} koin masuk`)); return s;
}

/* ---------- tab Quest: siapa yang menyelesaikan, berapa lama, dan apakah sempat tumbang ---------- */
/* satu baris: { uid, st 2 selesai 1 berjalan 3 terputus, a hari mulai, z hari selesai, d detik atau -1 kalau belum tercatat, t tewas, p pingsan, u diikuti sejak mulai, w waktu nyata selesai } */
export function susunQuest(R) {
  const M = new Map(), J = R.reduce((a, r) => r.bab.length > a.length ? r.bab : a, []), ambilQ = (id, j, bab) => M.get(id) || M.set(id, { id, j, bab, B: [] }).get(id);
  J.forEach((j, i) => ambilQ('b' + i, `${i + 1}. ${j}`, 1));
  for (const r of R) {
    for (const x of [...r.l, ...r.m.flatMap(x => x.q), ...r.q]) ambilQ(x[0], x[1], 0);
    const isi = (id, st, a, z, d = -1, t = 0, p = 0, u = 0, w = 0, pm = r.i) => { const q = M.get(id), x = pm === r.i ? r : r.m.find(x => x.i === pm); if (q) q.B.push({ uid: r.uid, st, a, z, d, t, p, u, w, pm: x ? x.no : 0 }); };
    // rincian dari versi sebelum catatan ini ada: hanya tahu selesai atau belum
    const s = r.s || [...[...r.l, ...r.q].filter(x => x[2] === 2).map(x => [x[0], x[3], x[4]]), ...Array.from({ length: r.n }, (_, i) => ['b' + i, 0, 0])]; for (const x of s) isi(x[0], 2, x[1], x[2], ...x.slice(3));
    for (const x of r.q) if (x[2] === 1 || x[2] === 3) isi(x[0], x[2], ...x.slice(3));
    if (r.bh && r.n < r.bab.length) { const c = r.c.find(c => c[0] === 'b' + r.n); isi('b' + r.n, 1, r.bh, 0, ...(c ? c.slice(3) : [])); }
  }
  for (const q of M.values()) { const S = q.B.filter(b => b.st === 2), U = S.filter(b => b.d >= 0 && b.u), C = q.B.filter(b => b.d >= 0); Object.assign(q, { S, orang: new Set(S.map(b => b.uid)).size, jalan: q.B.filter(b => b.st === 1).length, rata: U.length ? U.reduce((s, b) => s + b.d, 0) / U.length : -1, catat: C.length, t: C.reduce((s, b) => s + b.t, 0), p: C.reduce((s, b) => s + b.p, 0) }); }
  return [...M.values()].filter(q => q.bab || q.B.length);
}
const namaQ = new Map(), gQ = new Set(), dokQ = new Map(); // nama pemain dibaca hanya untuk baris yang ditampilkan
const orang = u => dokQ.get(u) || main20.get(u) || { id: u, nama: namaQ.get(u), email: gQ.has(u) };
async function bacaNama(U) { const L = [...new Set(U)].filter(u => !namaQ.has(u)), K = []; for (let i = 0; i < L.length; i += 30) K.push(L.slice(i, i + 30)); await Promise.all(K.map(async k => { const Q = await getDocs(query(P, where(documentId(), 'in', k))); for (const u of k) namaQ.set(u, nama({ id: u })); for (const d of Q.docs) { const q = { id: d.id, ...d.data() }; namaQ.set(d.id, nama(q)); dokQ.set(d.id, q); if (q.email) gQ.add(d.id); } })); }
const tumbangQ = b => b.d < 0 ? ['nol', 'Belum tercatat'] : b.t ? ['tw', `Mati ${n(b.t)} kali${b.p ? `, pingsan ${n(b.p)} kali` : ''}`] : b.p ? ['ps', `Tidak mati, pingsan ${n(b.p)} kali`] : ['am', b.u ? 'Tidak mati' : 'Tidak mati sejak dicatat'];
function barisQ(b) {
  const [k, t] = tumbangQ(b), hr = b.st !== 1 && b.z ? b.a === b.z ? `hari ${n(b.a)}` : `hari ${n(b.a)} sampai ${n(b.z)}` : b.a ? `sejak hari ${n(b.a)}` : '', nm = namaQ.get(b.uid) || 'Tamu ' + b.uid.slice(0, 5);
  return E('li', {}, perisai({ id: b.uid, nama: nm, email: gQ.has(b.uid) }), E('div', {}, E('b', { teks: nm }), E('small', { teks: [b.pm ? `Permainan ke-${n(b.pm)}` : '', hr, b.w ? lalu(b.w * 6e4) : ''].filter(Boolean).join(', ') })), E('div', { class: 'hs' }, E('span', { class: b.d < 0 ? 'nol' : null, teks: b.d < 0 ? 'Waktu belum tercatat' : (b.u ? '' : 'Lebih dari ') + lama(b.d) }), ...(b.d < 0 ? [] : [E('small', {}, E('span', { class: k, teks: t }))])));
}
async function isiQuest(q, w, maks = 10) {
  // yang selesai paling baru di atas; yang waktunya belum tercatat di bawah
  const G = [['Sudah selesai', [...q.S].sort((a, b) => b.w - a.w || b.d - a.d || b.z - a.z)], ['Masih berjalan', q.B.filter(b => b.st === 1).sort((a, b) => b.d - a.d)], ['Terputus sebelum selesai', q.B.filter(b => b.st === 3)]].filter(g => g[1].length), T = G.map(g => [g[0], g[1].slice(0, maks), g[1].length]);
  if (!G.length) { w.replaceChildren(kosong('Belum ada yang memulai.')); return; }
  try { await bacaNama(T.flatMap(g => g[1].map(b => b.uid))); } catch (e) { console.warn('nama', e); w.replaceChildren(kosong('Nama pemain gagal dimuat. Tutup, lalu buka lagi.')); return; }
  const sisa = T.some(g => g[2] > g[1].length), b = E('button', { class: 'tx', type: 'button', teks: 'Tampilkan semua' }); b.onclick = () => { b.disabled = true; isiQuest(q, w, 1e9); };
  const U = q.S.filter(b => b.d >= 0 && b.u).map(b => b.d), mati = q.catat ? n(q.t) + ' kali' : '-';
  w.replaceChildren(ringkasL([['Selesai', `${n(q.S.length)} kali`], ['Rata-rata waktu', q.rata < 0 ? '-' : lama(q.rata)], ...(U.length > 1 ? [['Tercepat', lama(Math.min(...U))], ['Terlama', lama(Math.max(...U))]] : []), ['Mati', mati], ['Pingsan', q.catat ? n(q.p) + ' kali' : '-']]), ...T.flatMap(([j, L, m]) => [sub(`${j} (${n(m)})`), E('ol', { class: 'qp' }, ...L.map(barisQ))]), ...(sisa ? [b] : []));
}
const ringkasL = D => E('dl', { class: 'rgk' }, ...D.map(([t, v]) => E('div', {}, E('dt', { teks: t }), E('dd', { teks: v }))));
function tabelQuest(D, mx) {
  return E('ul', { class: 'dft' }, ...D.map(q => { const lb = (v, k) => { const i = E('i', { class: k }); i.style.width = v / mx * 100 + '%'; return i; }, kt = `Selesai ${n(q.S.length)} kali oleh ${n(q.orang)} pemain`;
    return E('li', { class: 'br_', 'data-q': q.id }, E('div', {}, E('button', { class: 'bk', type: 'button', teks: q.j, onclick: () => laci(null, q.j, `${kt}.`, w => isiQuest(q, w)) })), E('div', { class: 'btg' }, E('div', { class: 'pjg', 'aria-hidden': 'true' }, ...(q.orang ? [lb(q.orang, '')] : []), ...(q.jalan ? [lb(q.jalan, 'jln')] : [])), E('small', { teks: `${kt}${q.jalan ? `, ${n(q.jalan)} masih berjalan` : ''}` })),
      E('div', { class: 'angk' }, E('small', { teks: 'Rata-rata waktu' }), E('b', { class: q.rata < 0 ? 'nol' : null, teks: q.rata < 0 ? '-' : lama(q.rata) })), E('div', { class: 'angk' }, E('small', { teks: 'Mati' }), E('b', { class: q.t ? 'tw' : 'nol', teks: q.catat ? `${n(q.t)} kali` : '-' }), ...(q.p ? [E('small', { teks: `pingsan ${n(q.p)} kali` })] : []))); }));
}
/* cerita utama sebagai deretan panji yang digantung: makin panjang panji birunya, makin banyak pemain yang menyelesaikan bab itu */
function jalur(A) {
  const mx = Math.max(1, ...A.map(q => q.orang + q.jalan)) * 1.22, i_ = (k, v, i, ...x) => { const e = E('i', { class: k }, ...x); e.style.setProperty('--p', v / mx); e.style.setProperty('--i', i); return e; };
  const o = E('ol', {}, ...A.map((q, i) => { const t = E('span', { class: 'jln2', teks: [q.orang && q.orang / mx < .17 ? `${n(q.orang)} selesai` : '', q.jalan ? `${n(q.jalan)} di sini` : ''].filter(Boolean).join('\n') || (q.orang ? '' : 'Belum ada') }); t.style.setProperty('--p', (q.orang + q.jalan) / mx); t.style.setProperty('--mn', q.orang + q.jalan ? '30px' : '0px');
    return E('li', {}, E('button', { type: 'button', 'data-q': q.id, 'aria-label': `${q.j}: ${n(q.orang)} pemain selesai, ${n(q.jalan)} masih berjalan`, onclick: () => laci(null, q.j, `Selesai ${n(q.S.length)} kali oleh ${n(q.orang)} pemain.`, w => isiQuest(q, w)) }, E('span', { class: 'nmB', teks: q.j.replace(/^\d+\. /, '') }), E('span', { class: 'gtg' }, ...(q.jalan ? [i_('smp', q.orang + q.jalan, i)] : []), ...(q.orang ? [i_('jdi', q.orang, i, ...(q.orang / mx < .17 ? [] : [n(q.orang)]))] : []), t), E('small', { class: 'kk', teks: q.rata < 0 ? '' : `rata-rata ${lama(q.rata)}${q.t ? `, mati ${n(q.t)} kali` : ''}` }))); }));
  o.style.setProperty('--n', A.length); return E('div', { class: 'jalur' }, o);
}
let dQ = []; function gambarQuest() {
  const A = dQ.filter(q => q.bab), B = dQ.filter(q => !q.bab).sort((a, b) => b.S.length - a.S.length || b.jalan - a.jalan), mx = Math.max(1, ...dQ.map(q => q.orang + q.jalan));
  const M = A.reduce((a, q) => q.jalan > (a ? a.jalan : 0) ? q : a, null);
  $('quest').replaceChildren(E('div', { class: 'jdl' }, E('h2', { teks: 'Cerita utama' }), legenda(['', 'Pemain yang sudah selesai'], ['jln', 'Masih berjalan'])), ...(M ? [E('p', { class: 'ket', teks: `Paling banyak pemain sekarang sedang di ${M.j.replace(/^\d+\. /, '')}, ${n(M.jalan)} orang.` })] : []), ...(A.length ? [E('div', { class: 'pcS' }, jalur(A)), E('div', { class: 'hpS' }, tabelQuest(A, mx))] : [kosong('Belum ada data.')]), E('h2', { teks: 'Quest warga' }), B.length ? tabelQuest(B, mx) : kosong('Belum ada yang dimulai.'),
    E('p', { class: 'ket', teks: 'Waktu adalah lama bermain sejak quest dimulai sampai selesai, termasuk waktu untuk kegiatan lain. Waktu, mati, dan pingsan baru dicatat mulai 2 Januari 2027 malam, jadi quest yang selesai sebelumnya tertulis belum tercatat.' }));
}
async function quest() { dQ = susunQuest(await semuaRincian()); gambarQuest(); }

/* ---------- tab Kematian ----------
   m mati (layar tewas), p pingsan, g ditangkap penjaga waktu roboh. Hitungan dari sebelum rinciannya dicatat hanya jumlah, jadi tidak ikut di peta dan di daftar penyebab */
const JT = { m: ['mati', 'Mati'], p: ['psn', 'Pingsan'], g: ['tgk', 'Ditangkap'] }, UJ = ['m', 'p', 'g'], jumlahJ = (...A) => A.reduce((a, j) => [a[0] + j[0] + j[3], a[1] + j[1] + j[4], a[2] + j[2]], [0, 0, 0]), semuaJ = r => jumlahJ(r.jl, r.j, ...r.m.map(x => x.j)), jmJ = j => j[0] + j[1] + j[2];
const tulisJ = j => jmJ(j) ? [j[0] ? `mati ${n(j[0])} kali` : '', j[1] ? `pingsan ${n(j[1])} kali` : '', j[2] ? `ditangkap ${n(j[2])} kali` : ''].filter(Boolean).join(', ') : 'belum pernah mati', babD = (r, x) => r.bab.length ? r.bab[Math.min(x.bb, r.bab.length - 1)] : '';
const oleh = x => x.sb === 'Tidak diketahui' ? 'Penyebabnya tidak tercatat' : x.sb === 'Berkelahi dengan warga' ? `Kalah berkelahi${x.nm ? ` dengan ${x.nm}` : ' dengan warga'}` : x.sb === 'Latihan bertarung' ? 'Kalah waktu latihan bertarung' : `Dikalahkan ${x.sb}${x.nm ? ` (${x.nm})` : ''}`, tandaJ = k => E('i', { class: 'tdJ ' + JT[k][0], 'aria-hidden': 'true' });
const ruasJ = (j, mx) => E('span', { class: 'bl', 'aria-hidden': 'true' }, ...UJ.flatMap((k, i) => { if (!j[i]) return []; const e = E('i', { class: JT[k][0] }); e.style.width = j[i] / mx * 100 + '%'; return [e]; }));
const batangJ = D => { const mx = Math.max(1, ...D.map(d => jmJ(d[1]))); return E('ol', { class: 'bt' }, ...D.map(([t, j]) => E('li', {}, E('b', { teks: t }), ruasJ(j, mx), E('span', { class: 'v', teks: `${n(jmJ(j))} kali` })))); };
const hitungJ = (D, f) => { const M = new Map(); for (const x of D) { const t = f(x); if (t) { const a = M.get(t) || M.set(t, [0, 0, 0]).get(t); a[UJ.indexOf(x.k)]++; } } return [...M].sort((a, b) => jmJ(b[1]) - jmJ(a[1])); };
const legJ = () => legenda(['mati', 'Mati'], ['psn', 'Pingsan'], ['tgk', 'Ditangkap penjaga']);
/* dua lembar peta game berdampingan, dengan tanda di tempat pemain tumbang */
function petaJ(D) {
  const acak = s => { let h = 9; for (const c of String(s)) h = h * 33 + c.charCodeAt(0) >>> 0; return h % 100 / 100; };
  return E('div', { class: 'ptJ' }, ...Object.entries(LBR).map(([l, B]) => { const T = D.map(x => [x, letak({ id: x.u + x.w, tempat: x.tp })]).filter(t => t[1].l === l), e = E('figure', {}, E('img', { src: l === 'serena' ? '../gambar/peta.webp' : '../main/gambar/peta-jalan.webp', alt: '', loading: 'lazy' }), ...T.slice(0, 250).reverse().map(([x, p]) => { const i = tandaJ(x.k); i.title = `${oleh(x)}, ${namaTempat(x.tp)}`; i.style.left = (p.x - B.x) / B.w * 100 + '%'; i.style.top = (p.y - B.y) / B.h * 100 + '%'; i.style.setProperty('--r', (acak(x.w) * 50 - 25).toFixed() + 'deg'); return i; }), E('figcaption', { teks: `${l === 'serena' ? 'Serena' : 'Jalan ke Halden'}, ${n(T.length)} kali` })); e.style.setProperty('--w', B.w / B.h); return e; }));
}
/* satu kejadian: u diisi kalau nama pemainnya perlu ditulis */
const barisJ = (x, r, u) => E('li', {}, u ? perisai(orang(u)) : tandaJ(x.k), E('div', {}, ...(u ? [E('button', { type: 'button', class: 'bkO', teks: nama(orang(u)), onclick: () => bukaPemain(orang(u)) }), E('p', {}, tandaJ(x.k), oleh(x))] : [E('b', { teks: oleh(x) })]), E('small', { teks: [`${namaTempat(x.tp) || 'Tempatnya tidak tercatat'}, hari ${n(x.hr)}`, u ? '' : babD(r, x) ? `waktu bab ${babD(r, x)}` : '', u ? lalu(x.w) : tgl(x.w)].filter(Boolean).join(', ') })), ...(u ? [] : [E('span', { class: 'hs ' + JT[x.k][0] + 'T', teks: JT[x.k][1] })]));
let maksJ = 10; async function kematian() {
  const R = await semuaRincian(), w = $('mati'); if (!R.length) { w.replaceChildren(kosong('Belum ada data.')); return; }
  const D = R.flatMap(r => r.d.map(x => ({ ...x, u: r.uid, r }))).sort((a, b) => b.w - a.w), O = R.map(r => ({ u: r.uid, r, j: semuaJ(r) })).filter(o => jmJ(o.j)).sort((a, b) => b.j[0] - a.j[0] || b.j[1] - a.j[1] || b.j[2] - a.j[2]), T = O.reduce((a, o) => a.map((v, i) => v + o.j[i]), [0, 0, 0]), ada = i => O.filter(o => o.j[i]).length;
  const Sb = hitungJ(D, x => x.sb), Tp = hitungJ(D, x => namaTempat(x.tp)), Bb = hitungJ(D, x => babD(x.r, x)), B0 = R.reduce((a, r) => r.bab.length > a.length ? r.bab : a, []); Bb.sort((a, b) => B0.indexOf(a[0]) - B0.indexOf(b[0]));
  const L = O.slice(0, maksJ), Br = D.slice(0, 6); await bacaNama([...L.map(o => o.u), ...Br.map(x => x.u)]); const mx = Math.max(1, ...O.map(o => jmJ(o.j))), pj = (j, ...x) => E('section', { class: 'pnl' }, E('h2', { teks: j }), ...x), nol = () => kosong('Terisi setelah pemain membuka versi baru dan tumbang lagi.');
  const b = E('button', { class: 'tx', type: 'button', teks: `Tampilkan semua (${n(O.length)})`, onclick: () => { b.disabled = true; maksJ = 1e9; coba(kematian, 'kematian'); } }), sisa = jmJ(T) - D.length;
  w.replaceChildren(ubin([['Mati', `${n(T[0])} kali`, `${n(ada(0))} dari ${n(R.length)} pemain`], ['Pingsan', `${n(T[1])} kali`, `${n(ada(1))} dari ${n(R.length)} pemain`], ['Ditangkap waktu roboh', `${n(T[2])} kali`, `${n(ada(2))} dari ${n(R.length)} pemain`], ['Paling sering mengalahkan', Sb.length ? Sb[0][0] : '-', Sb.length ? `${n(jmJ(Sb[0][1]))} dari ${n(D.length)} yang tercatat rinci` : 'belum ada rinciannya', 'kcl']]),
    E('p', { class: 'ket', teks: 'Mati berarti layar tewas muncul, yaitu waktu pemain dibunuh penjaga kota. Kalah dari monster, perampok, atau waktu berkelahi membuat pemain pingsan, lalu bangun lagi dan kehilangan sebagian koinnya.' }),
    E('section', { class: 'pnl' }, E('div', { class: 'jdl' }, E('h2', { teks: 'Tempat pemain tumbang' }), legJ()), petaJ(D)),
    E('div', { class: 'dua sama' }, pj('Dikalahkan oleh', Sb.length ? batangJ(Sb.slice(0, 10)) : nol()), pj('Kejadian terbaru', Br.length ? E('ol', { class: 'qp kjJ' }, ...Br.map(x => barisJ(x, x.r, x.u))) : nol())), E('div', { class: 'dua sama' }, pj('Tempat paling berbahaya', Tp.length ? batangJ(Tp.slice(0, 8)) : nol()), pj('Di bab mana mereka tumbang', Bb.length ? batangJ(Bb) : nol())),
    E('h2', { class: 'jdB', teks: 'Siapa yang paling sering' }), ...(L.length ? [E('ul', { class: 'dft', id: 'orJ' }, ...L.map(o => { const t = hitungJ(o.r.d, x => x.sb)[0]; return E('li', { class: 'br_' }, E('div', { class: 'org' }, perisai(orang(o.u)), E('div', {}, E('button', { class: 'bk', type: 'button', teks: nama(orang(o.u)), onclick: () => bukaPemain(orang(o.u)) }), E('small', { teks: t ? `Paling sering: ${t[0]}` : 'Penyebabnya belum tercatat' }))), E('div', { class: 'btJ' }, ruasJ(o.j, mx)), ...UJ.map((k, i) => E('div', { class: 'angk' }, E('small', { teks: JT[k][1] }), E('b', { class: o.j[i] ? JT[k][0] + 'T' : 'nol', teks: `${n(o.j[i])} kali` })))); })), ...(O.length > L.length ? [b] : [])] : [kosong('Belum ada yang tumbang.')]),
    ...(sisa > 0 ? [E('p', { class: 'ket', teks: `${n(sisa)} kejadian berasal dari catatan quest lama, jadi hanya jumlahnya yang ada, dan jumlah itu paling sedikit. Tempat dan penyebab dicatat mulai 3 Januari 2027.` })] : []));
}

/* ---------- rincian satu pemain ---------- */
/* H hanya berisi hari yang dimainkan penuh di satu permainan. Hari yang dilompati game punya h[4] (hari terakhirnya) dan sebabnya di h[3]; nomor yang melompat tanpa itu berarti tidak tercatat */
const KJDN = { k: 'dikurung di penjara', p: 'dipasung', t: 'tewas', u: 'diusir dari kota' }, kjdn = s => [...s].map(c => KJDN[c]).filter(Boolean).join(', '), besar = s => s && s[0].toUpperCase() + s.slice(1);
export function susunHari(H, kini, i, teks) {
  const ujung = h => h[4] || h[0], nm = (a, b) => a === b ? `Hari ${n(a)}` : `Hari ${n(a)} sampai ${n(b)}`, kosongH = (a, b) => [nm(a, b), 0, 'Tidak tercatat'];
  const B = H.flatMap((h, j) => [...(j && h[0] > ujung(H[j - 1]) + 1 ? [kosongH(ujung(H[j - 1]) + 1, h[0] - 1)] : []), h[4] ? [nm(h[0], h[4]), 0, besar(kjdn(h[3])) || 'Dilewati'] : [nm(h[0], h[0]), h[i], teks(h[i]) + (h[3] && kjdn(h[3]) ? ', ' + kjdn(h[3]) : '')]]);
  const z = H.length ? ujung(H[H.length - 1]) : 0; if (z && kini > z + 1) B.push(kosongH(z + 1, kini - 1)); if (kini) B.push([nm(kini, kini), 0, 'Sedang berjalan']); return B;
}
const butir = (j, t, ok) => E('li', { class: ok ? 'q_ ok' : 'q_' }, E('b', { teks: j }), E('span', { teks: t })), daf = (...x) => E('ul', {}, ...x);
/* kini: hari yang sedang berjalan, 0 untuk permainan lama */
function isiMain(r, kini, R0) {
  const H = r.h, cerita = !r.adaB ? [kosong('Cerita utamanya tidak tercatat.')] : [sub(`Cerita utama, ${r.n} dari ${r.bab.length} bab selesai`), jalurBab(r), r.bh ? daf(...r.bab.slice(0, r.n).map((j, i) => butir(`${i + 1}. ${j}`, 'Selesai', 1)), ...(r.n < r.bab.length ? [butir(`${r.n + 1}. ${r.bab[r.n]}`, kini ? `Berjalan sejak hari ${n(r.bh)}` : `Belum selesai, mulai hari ${n(r.bh)}`)] : [])) : kosong('Belum dimulai.')];
  const wkt = x => x.length > 5 ? `, ${x[8] ? '' : 'lebih dari '}${lama(x[5])}${x[6] ? `, mati ${n(x[6])} kali` : ''}` : '';
  const quest = bab('Quest', ...cerita, sub('Quest warga'), r.q.length ? daf(...r.q.map(x => butir(x[1], (x[2] === 2 ? x[4] ? `Selesai, hari ${n(x[3])} sampai ${n(x[4])}` : 'Selesai' : x[2] === 3 ? 'Terputus sebelum selesai' : kini ? `Berjalan sejak hari ${n(x[3])}` : `Belum selesai, mulai hari ${n(x[3])}`) + wkt(x), x[2] === 2))) : kosong(kini ? 'Belum ada yang dimulai.' : 'Tidak ada yang dimulai.'));
  const koin = bab('Koin', ...(r.adaK ? [...punya(r.ada, r.peti), ...koinGol(r.L)] : [kosong('Koin masuk dan keluarnya tidak tercatat.')])), P = r.h.filter(h => !h[4]);
  const waktu = E('section', { class: 'lbr2' }, E('h3', { teks: 'Hari demi hari di game' }), ...(H.length ? [E('div', { class: 'rcI' }, E('div', {}, sub(`Waktu nyata${P.length ? `, rata-rata ${lama(P.reduce((s, h) => s + h[1], 0) / P.length)}` : ''}`), kolom(susunHari(H, kini, 1, lama), 'Waktu nyata tiap hari di game')), E('div', {}, sub('Isi dompet di akhir hari'), kolom(susunHari(H, kini, 2, v => `${n(v)} koin`), 'Isi dompet tiap hari', 'em')))] : [kosong('Belum ada satu hari penuh.')]));
  const Dj = R0.d.filter(x => x.i === r.i), sj = jmJ(jumlahJ(r.j)) - Dj.length;
  const jatuh = E('section', { class: 'lbr2' }, E('h3', { teks: 'Mati dan pingsan' }), E('p', { class: 'ket', teks: besar(tulisJ(jumlahJ(r.j))) + '.' }), ...(Dj.length ? [E('ol', { class: 'qp kjJ' }, ...Dj.map(x => barisJ(x, r)))] : []), ...(sj > 0 ? [E('p', { class: 'ket', teks: `${n(sj)} kejadian ${Dj.length ? 'lain ' : ''}tidak punya rincian tempat dan penyebab, karena terjadi sebelum dicatat.` })] : []));
  return E('div', { class: 'rcI' }, jatuh, quest, koin, waktu);
}
async function isiRincian(q, w) {
  let r; try { await bacaRincian([q.id]); if (!rP.has(q.id)) await new Promise(f => setTimeout(f, 800)); r = rP.get(q.id); } catch (e) { console.warn('rincian', e); w.replaceChildren(kosong('Rincian gagal dimuat. Tutup, lalu buka lagi.')); return; }
  const info = E('p', { class: 'ket', teks: `Main ${n(q.sesi)} kali selama ${lama(q.detik)}, pertama ${tgl(ms(q.pertama), 0)}, di ${q.alat || 'perangkat lain'}${q.versi ? ', versi ' + q.versi : ''}.` }); info.style.marginBottom = '16px';
  if (!r) { w.replaceChildren(info, kosong('Belum ada rincian. Terisi setelah pemain ini bermain lagi.')); return; }
  const A = [r, ...r.m], isi = E('div', {}), T = E('div', { class: 'plh pmT', role: 'group', 'aria-label': 'Permainan' }, ...A.map(x => E('button', { type: 'button', teks: `Permainan ke-${n(x.no)}${x === r ? ', sekarang' : ''}`, onclick: () => buka(x) })));
  const buka = x => { A.forEach((y, i) => T.children[i].setAttribute('aria-pressed', String(x === y))); const hr = x === r ? r.hr || q.hari || 0 : x.hr; isi.replaceChildren(...(x.x ? [E('p', { class: 'ket', teks: 'Nomor dan pemisahannya perkiraan, karena dulu datanya tercampur.' })] : []), ringkasL([['Hari di game', hr ? n(hr) : '-'], ['Dimainkan', x.mn ? lama(x.mn) : '-'], ['Bab selesai', x.adaB ? `${n(x.n)} dari ${n(x.bab.length)}` : '-'], ['Quest warga', n(tamatN(x))], ['Mati', `${n(jumlahJ(x.j)[0])} kali`], ['Pingsan', `${n(jumlahJ(x.j)[1])} kali`]]), isiMain(x, x === r ? hr : 0, r)); };
  buka(r); w.replaceChildren(info, T, isi);
}
const muat = (m = 0) => coba(async () => { await pemain(m); if (KC()) await cari(); }, 'pemain');
$('cari').addEventListener('input', () => { tabel(); clearTimeout(tC); tC = setTimeout(() => coba(cari, 'pencarian'), 500); }); $('bLagi').addEventListener('click', () => muat(HAL)); $('bSemua').addEventListener('click', () => coba(semuaPemain, 'pemain'));
{ const B = $('bln'), a = [2027, 1], [y, m] = iso().split('-').map(Number); for (let i = y * 12 + m - 1; i >= a[0] * 12 + a[1] - 1; i--) { const Y = Math.floor(i / 12), M = String(i % 12 + 1).padStart(2, '0'); B.append(E('option', { value: `${Y}-${M}`, teks: new Date(Date.UTC(Y, i % 12, 1)).toLocaleDateString('id-ID', { month: 'long', year: 'numeric', timeZone: 'UTC' }) })); } }
$('wkt').addEventListener('change', () => { const k = $('wkt').value; $('bln').hidden = k !== 'bulan'; $('tglA').hidden = k !== 'tanggal' && k !== 'antara'; $('tglB').hidden = $('smp').hidden = k !== 'antara'; for (const x of ['tglA', 'tglB']) { $(x).max = iso(); if (!$(x).value) $(x).value = iso(); } muat(); });
$('urut').addEventListener('change', () => { uP = $('urut').value; muat(); });
for (const x of ['dasar', 'bln', 'tglA', 'tglB']) $(x).addEventListener('change', () => muat());
$('bCsv').addEventListener('click', () => {
  // nama diisi pemain: tanda rumus di awal sel dimatikan supaya aman dibuka di Excel
  const s = v => { let t = String(v ?? ''); if (/^[=+\-@\t\r]/.test(t)) t = "'" + t; return '"' + t.replace(/"/g, '""') + '"'; }, B = [['Nama', 'Email', 'Permainan ke', 'Menit main', 'Kali main', 'Hari di game', 'Tempat', 'Quest selesai', 'Bab utama selesai', 'Koin', 'Mati', 'Pingsan', 'Ditangkap waktu roboh', 'Menit nyata per hari game', 'Perangkat', 'Terakhir main', 'Pertama main'], ...baris().map(q => [nama(q), q.email || '', rP.get(q.id)?.no ?? '', Math.round(q.detik / 60), q.sesi, q.hari || '', namaTempat(q.tempat), q.quest ?? '', q.bab ?? '', q.koin ?? '', ...(rP.get(q.id) ? semuaJ(rP.get(q.id)) : ['', '', '']), q.hariN ? Math.round(q.hariD / q.hariN / 6) / 10 : '', q.alat || '', tgl(ms(q.akhir)), tgl(ms(q.pertama))])];
  const a = E('a', { href: URL.createObjectURL(new Blob(['\ufeff' + B.map(b => b.map(s).join(',')).join('\r\n')], { type: 'text/csv' })), download: `pemain-ranera-${hariIni()}.csv` }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
});
/* ---------- tab: tiap bagian baru dibaca dari Firestore waktu tabnya dibuka ---------- */
const TAB = { ringkasan: () => [coba(ringkasan, 'ringkasan'), coba(() => grafik(), 'grafik')], pemain: () => [coba(hitungPemain, 'pemain'), muat()], quest: () => [coba(quest, 'quest')], kematian: () => [coba(kematian, 'kematian')], saran: () => [coba(saran, 'saran')], kemajuan: () => [coba(perkembangan, 'kemajuan')] }, sudah = new Set(); let tab = '';
function bukaTab(t = location.hash.slice(1)) {
  const lama_ = tab; tab = Object.hasOwn(TAB, t) ? t : 'ringkasan'; $('isi').dataset.tab = tab; if (lama_ !== tab) scrollTo(0, 0); tulisKet(); for (const x in TAB) { const b = $('t-' + x), ya = x === tab; b.setAttribute('aria-selected', String(ya)); b.tabIndex = ya ? 0 : -1; $('p-' + x).hidden = !ya; }
  if (tab === 'ringkasan' && dG && $('grafik').clientWidth !== lG) grafik(1);
}
const isiTab = () => { if (!punyaAkses || sudah.has(tab)) return; sudah.add(tab); const w = { ringkasan: 'hidup', pemain: 'tabel', quest: 'quest', kematian: 'mati', saran: 'saran', kemajuan: 'kembang' }[tab]; if (!$(w).childElementCount) tunggu($(w), 5); return Promise.all(TAB[tab]()); };
const pindah = t => { history.replaceState(null, '', '#' + t); bukaTab(t); isiTab(); };
$('tab').addEventListener('click', e => { const b = e.target.closest('[role=tab]'); if (b) pindah(b.id.slice(2)); });
$('tab').addEventListener('keydown', e => { const K = Object.keys(TAB), i = K.indexOf(tab), k = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: K.length - 1 }[e.key]; if (k === undefined) return; e.preventDefault(); const t = K[(k + K.length) % K.length]; pindah(t); $('t-' + t).focus(); });
addEventListener('hashchange', () => { bukaTab(); isiTab(); });
async function segarkan() { namaQ.clear(); gQ.clear(); dokQ.clear(); maksJ = 10; rP.clear(); rB = null; ingat.clear(); sudah.clear(); hasil = null; hP = null; const b = $('bSegar'); b.disabled = true; $('galat').textContent = ''; await Promise.all([isiTab(), ...(tab === 'saran' ? [] : [coba(hitungSaran, 'jumlah saran')])]); b.disabled = false; }
$('bSegar').addEventListener('click', segarkan); if (innerWidth > 820) kain($('rel'), $('kain'), '../gambar/lambang-serena.svg'); let tU = 0; addEventListener('resize', () => { clearTimeout(tU); tU = setTimeout(() => { if (punyaAkses && $('grafik').clientWidth !== lG) coba(() => grafik(1), 'grafik'); }, 400); });
