// Rincian satu pemain untuk halaman admin: quest, koin, dan lama nyata tiap hari di game.
// Membaca TAS, QS, TKT, BABT, BKU, PTN, dafQ, tamatT, JDQ, QK_, QK, tglN milik game, dan untuk pemain yang tumbang: pl, GBN, WG, kcMb, MBs, tmpSl, tmpAku, serta fungsi yang melukai pemain. Kalau salah satunya berubah nama, bagian itu saja yang kosong.
const coba = (f, d) => { try { const v = f(); return v === undefined ? d : v; } catch { return d; } }, bul = v => Number.isFinite(+v) ? Math.max(0, Math.min(1e9, Math.round(+v))) : 0;
const nyata = () => coba(() => SMPN.ragam === 'nyata', false);

/* ---------- lama nyata satu hari di game ----------
   H: hari yang sedang berjalan { h, d detik, u 1 = diikuti sejak hari itu mulai, m penghitung waktu main di simpanan, s kejadian }. Hanya hari yang utuh yang dicatat; hari yang terputus karena memuat simpanan lain tidak ikut rata-rata.
   Yang dikirim: [hari, detik, koin, kejadian, 0, permainan], atau untuk hari yang dilompati game [hari pertama, 0, koin, sebab, hari terakhir, permainan]. Kejadian dan sebab: k dikurung, p dipasung, t tewas, u diusir dari kota */
const KH = 'ranHari', simpan = () => { try { localStorage.setItem(KH, JSON.stringify({ H, S, TT, D })); } catch { } };
const awal = coba(() => JSON.parse(localStorage.getItem(KH)), null) || {}; let H = awal.H || null, S = Array.isArray(awal.S) ? awal.S.slice(-60) : [], D = Array.isArray(awal.D) ? awal.D.slice(-40) : [], TT = awal.TT && typeof awal.TT === 'object' ? awal.TT : awal.T && typeof awal.T === 'object' ? { 0: awal.T } : {}, T = {}, baru = 1, koinL = 0, sebab = '';

/* ---------- nomor pengenal permainan ----------
   Tiap Permainan Baru diberi TAS.rnId yang ikut tersimpan bersama simpanannya, jadi memuat simpanan lama atau slot lain tetap dikenali sebagai permainan yang mana. Simpanan dari sebelum ada tanda ini memakai '0' */
const idBaru = () => Date.now().toString(36);
function bacaId() {
  TAS.rnK = {}; if (!nyata()) return; const q = coba(() => JSON.parse(localStorage.getItem(SMPN.k)), null); if (!q || typeof q !== 'object') return;
  for (const [r, a] of Object.entries(q.rnK && typeof q.rnK === 'object' ? q.rnK : {}).slice(0, 40)) if (Array.isArray(a)) TAS.rnK[r.slice(0, 40)] = [String(a[0]).slice(0, 40), bul(a[1]), bul(a[2])];
  if (typeof q.rnId === 'string' && /^[a-z0-9]{1,12}$/.test(q.rnId)) TAS.rnId = q.rnId; else if (!(q.qs && q.qs.mn < 120 && !(q.dn && q.dn.hr > 0))) TAS.rnId = '0';
}
coba(() => { const m = muatTas, b = bekalAwal; muatTas = function () { m(); coba(bacaId); }; bekalAwal = () => { b(); TAS.rnK = {}; if (nyata()) TAS.rnId = idBaru(); }; }); coba(bacaId);
const idIni = () => coba(() => TAS.rnId || (TAS.rnId = idBaru()), '0');
const kini = () => coba(() => HK.vonis ? HK.vonis.pasung ? 'p' : 'k' : document.body.classList.contains('mati') ? 't' : SRN().us ? 'u' : '', '');
// hukuman bisa dilewati dalam kurang dari satu detik, jadi awalnya ditangkap dari kelas di body
new MutationObserver(() => { const c = document.body.classList; if (nyata() && (c.contains('vonis') || c.contains('mati'))) { tandai(kini()); if (c.contains('mati')) tumbang(); } }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
function tandai(k) { if (!k) return; sebab = k; if (H && !(H.s || '').includes(k)) H.s = (H.s || '') + k; }
export function detakHari(dt) {
  if (!nyata()) return; const h = coba(() => TAS.dn.hr | 0, -1), m = coba(() => +QS().mn || 0, 0); if (h < 0) return;
  const id = idIni(); T = TT[id]; if (!T) { T = TT[id] = {}; const K = Object.keys(TT); if (K.length > 6) delete TT[K.find(k => k !== id)]; }
  if (H && (H.i || '0') !== id) baru = 1;
  const lompat = baru || !H || h < H.h || m < H.m - 1 || m > H.m + 60; catatQuest(dt, lompat ? h === 0 && m < 120 : 1); tumbang();
  if (baru) { baru = 0; if (!H || (H.i || '0') !== id || H.h !== h || Math.abs(m - H.m) > 900) { H = { h, d: 0, u: h === 0 && m < 120 ? 1 : 0, m }; sebab = ''; } }
  else if (h !== H.h || m < H.m - 1 || m > H.m + 60) { const u = h > H.h && m >= H.m - 1 && m <= H.m + 60; /* hari berganti dengan sendirinya, bukan karena memuat simpanan */ if (u && H.u) { const utuh = H.d >= 5, a = H.h + (utuh ? 2 : 1), x = S[S.length - 1]; if (utuh) S.push([H.h + 1, Math.round(H.d), koinL, H.s || '', 0, id]); if (h >= a) { if (!utuh && x && x[4] === a - 1 && x[3] === sebab && x[5] === id) x[4] = h; else S.push([a, 0, koinL, sebab, h, id]); } } sebab = ''; H = { h, d: 0, u: u || h === 0 && m < 120 ? 1 : 0, m }; simpan(); }
  tandai(kini()); H.i = id; H.m = m; H.d += dt; koinL = coba(() => bul(TAS.koin), 0);
}
export const simpanHari = simpan, hariUtuh = () => S.slice(), buangHari = n => { S.splice(0, n); simpan(); };

/* ---------- asal koin yang lebih rinci ----------
   Game menyebut asal koin secara luas ("Jarahan", "Copet dan rampok"). rakit-web.py menambahkan sebutan rinci di pemanggil koin(), dan di sini dijumlah: TAS.rnK[rinci] = [sebutan game, masuk, keluar], ikut tersimpan bersama simpanannya. Catatan koin yang dilihat pemain tidak berubah */
coba(() => { const c = catatKn; catatKn = (d, t, r) => { c(d, t); if (d && r && r !== t) coba(() => { const K = TAS.rnK || (TAS.rnK = {}), a = K[r] || (K[r] = [t || 'Lain-lain', 0, 0]); a[d > 0 ? 1 : 2] += Math.abs(d); }); }; });
function daftarKoin() {
  const M = new Map(Object.entries(BKU().L).map(([t, a]) => [t, [bul(a[0]), bul(a[1])]]));
  for (const [r, [t, a, b]] of Object.entries(TAS.rnK || {})) { const i = M.get(t); if (!i) continue; const m = Math.min(a, i[0]), k = Math.min(b, i[1]), o = M.get(r) || [0, 0]; i[0] -= m; i[1] -= k; M.set(r, [o[0] + m, o[1] + k]); }
  return [...M].map(([t, a]) => [String(t).slice(0, 40), ...a]).filter(a => a[1] || a[2]).sort((x, y) => y[1] + y[2] - x[1] - x[2]).slice(0, 60);
}

/* ---------- pemain tumbang: kapan, di mana, dan dikalahkan siapa ----------
   D: yang belum terkirim, [detik jam nyata, hari di game, jenis, sebab, "tempat@x,z", bab utama yang sudah selesai, nama pelaku, permainan]. Jenis: m mati (layar tewas, dibunuh penjaga kota), p pingsan (kalah dari monster, perampok, atau berkelahi, lalu bangun lagi), g ditangkap penjaga waktu roboh.
   Pelakunya orang atau monster yang terakhir melukai pemain. O: yang sedang bergerak, K: yang terakhir melukai */
let O = null, K = { m: null, t: -1e9 }, akhirD = null; const luka = m => { K = { m: m || null, t: performance.now() }; }, baruLuka = t => performance.now() - K.t < t ? K.m : null;
// serangan jarak jauh tidak menyebut pelakunya: pemanah atau pelempar api terdekat, lalu musuh mana saja yang terdekat
const jauh = () => coba(() => { const L = [...GBN, ...WG.filter(m => m.tempur)].filter(m => m.hidup).map(m => [Math.hypot(m.x - pl.x, m.z - pl.z) + (/pemanah|api/.test(m.jenis + (m.tb?.look?.rp || '')) ? 0 : 20), m]).sort((a, b) => a[0] - b[0]); return L.length && L[0][0] < 45 ? L[0][1] : null; }, null);
coba(() => { const f = aiMusuh; aiMusuh = function (m, dt) { const o = O; O = m; try { return f(m, dt); } finally { O = o; } }; });
coba(() => { const f = kenaPemain; kenaPemain = function (d, m, A) { const p = pl, h = p.hp, o = O; O = m; try { return f(d, m, A); } finally { O = o; if (p === pl && (p.hp < h || p.telat && p.telat.m === m)) luka(m); } }; });
coba(() => { const f = lukaiPemain; lukaiPemain = function (...a) { const p = pl, h = p.hp; try { return f(...a); } finally { if (p === pl && (p.hp < h || p.pingsan)) luka(O || coba(() => ARN.oleh, null) || baruLuka(300) || jauh()); } }; });
coba(() => { const f = pukulPemain; pukulPemain = function (J, m) { const h = pl.hp; try { return f(J, m); } finally { if (pl.hp < h) luka(m); } }; });
coba(() => { const f = tusukPunggung; tusukPunggung = function (m) { const p = pl, h = p.hp; try { return f(m); } finally { if (p === pl && p.hp < h) luka(m); } }; });
coba(() => { const f = pingsanP; pingsanP = function (m) { f(m); setTimeout(() => coba(tumbang), 0); }; }); coba(() => { const f = pemainTumbang; pemainTumbang = function () { f(); setTimeout(() => coba(tumbang), 0); }; });
function sebabM(m) {
  if (coba(() => pl.pingsan.lth, 0)) return ['Latihan bertarung', '']; if (!m) return ['Tidak diketahui', ''];
  const k = coba(() => kcMb(m), ''), nm = typeof m.nama === 'string' ? m.nama.slice(0, 24) : '', j = coba(() => k && MBs[k].n, ''); if (j) return [j, nm === j ? '' : nm];
  return m.jagaR ? ['Penjaga kota', nm] : coba(() => GBN.includes(m), false) ? ['Perampok', nm] : m.preman ? ['Preman kota', nm] : nm ? ['Berkelahi dengan warga', nm] : ['Tidak diketahui', ''];
}
export const tempatIni = () => String(tmpSl()).slice(0, 44) + coba(() => { const p = tmpAku().map(Math.round); return p.every(v => Math.abs(v) < 5000) ? '@' + p.join(',') : ''; }, '');
function jatuhkan(j) {
  const w = Math.floor(Date.now() / 1000); if (j === 'm' && akhirD && w - akhirD[0] < 30 && D.includes(akhirD)) { akhirD[2] = 'm'; simpan(); return; }
  const [s, nm] = sebabM(baruLuka(9000)), b = babIni(); D.push(akhirD = [w, coba(() => bul(TAS.dn.hr) + 1, 0), j, s, coba(tempatIni, ''), b ? b.n : 0, nm, idIni()]); D = D.slice(-40); simpan();
}
// yang baru saja terjadi ditahan sebentar, karena roboh di tangan penjaga bisa berubah jadi mati
export const tumbangUtuh = () => { const w = Date.now() / 1000 - 12, i = D.findIndex(x => x[0] > w); return D.slice(0, i < 0 ? D.length : i); }, buangTumbang = n => { D.splice(0, n); simpan(); };

/* ---------- lama dan tumbangnya pemain di tiap quest ----------
   T: catatan per quest di permainan ini, id -> { h hari mulai, d detik bermain sejak mulai, t tewas, p pingsan, u 1 = diikuti sejak quest mulai, e hari selesai (0 = berjalan), w menit jam nyata waktu selesai }. Bab cerita utama memakai id b0, b1, dan seterusnya.
   Quest yang sama dengan hari mulai lain berarti permainan lain, jadi dihitung dari awal */
const TAMAT = 2, GAGAL = 3;
const daftar = () => coba(() => dafQ().slice(0, 30).map(id => { const o = QK_.includes(id) ? QK(id) : QS()[id], t = tamatT(id), c = QS().ct.find(c => c[0] === id); return [id, String(JDQ[id]).slice(0, 60), t ? o.ak === 'x' ? GAGAL : TAMAT : 1, bul(c && c[2]) + 1, t && Number.isFinite(o.hs) ? bul(o.hs) + 1 : 0]; }), null);
// bab terakhir di daftar game hanya pengantar ke kota berikutnya, jadi tidak dihitung
const babIni = () => coba(() => { const K = TKT(), L = BABT.filter(b => b.T.length).map(b => String(b.j).slice(0, 60)); return K.m ? { n: Math.min(K.b, L.length), L, h: bul(K.h0) + 1 } : { n: 0, L, h: 0 }; }, null);
function catatQuest(dt, utuh) {
  const q = daftar(), b = babIni(), h = coba(() => bul(TAS.dn.hr) + 1, 0), ada = new Set(); if (!q || !b) return;
  const satu = (id, st, mulai, akhir) => { ada.add(id); let x = T[id]; if (!x || x.h !== mulai) { if (st !== 1) { delete T[id]; return; } x = T[id] = { h: mulai, d: 0, t: 0, p: 0, u: utuh ? 1 : 0, e: 0, w: 0 }; } if (st === 1) { x.e = x.w = 0; x.d += dt; } else if (!x.e) { x.e = akhir || h; x.w = Math.floor(Date.now() / 6e4); } };
  for (const [id, , st, m, a] of q) satu(id, st, m, a);
  for (let i = 0; i < b.n; i++) { const x = T['b' + i]; if (x) satu('b' + i, TAMAT, x.h, h); } if (b.h && b.n < b.L.length) satu('b' + b.n, 1, b.h, 0);
  for (const id in T) if (!ada.has(id)) delete T[id];
}
/* pemain roboh: tewas kalau game menampilkan layar tewas, selain itu pingsan atau ditangkap. Dicatat di semua quest yang sedang berjalan */
let roboh = 0; const tambah = k => { for (const id in T) if (!T[id].e) T[id][k]++; simpan(); };
function tumbang() {
  if (!nyata() || coba(() => ARN.on, 0)) return; const mati = document.body.classList.contains('mati'), jatuh = mati || coba(() => !!pl.pingsan || !!G.mulai && !pl.hidup, false);
  if (mati) { if (roboh < 2) { tambah('t'); coba(() => jatuhkan('m')); } roboh = 2; } else if (jatuh) { if (!roboh) { roboh = 1; coba(() => jatuhkan(pl.pingsan ? 'p' : 'g')); } } else { if (roboh === 1) tambah('p'); roboh = 0; }
}
const catatan = id => { const x = T[id]; return x ? [Math.round(x.d), x.t, x.p, x.u, x.w] : []; };

/* ---------- keadaan sekarang ---------- */
export function potret() {
  if (!nyata()) return null;
  const q = (daftar() || []).map(x => [...x, ...(T[x[0]] && T[x[0]].h === x[3] ? catatan(x[0]) : [])]), b = babIni();
  if (b) b.c = Object.keys(T).filter(id => /^b\d+$/.test(id)).map(id => [id, T[id].h, T[id].e, ...catatan(id)]);
  const L = coba(daftarKoin, []);
  return { i: idIni(), hr: coba(() => bul(TAS.dn.hr) + 1, 0), mn: coba(() => bul(QS().mn), 0), q, b, k: { ada: coba(() => bul(TAS.koin), 0), peti: coba(() => bul(PTN().v), 0), L } };
}
/* ---------- rincian yang tersimpan di server ----------
   Isi teratas adalah permainan yang sedang dimainkan: i pengenal, no permainan ke berapa, x 1 = nomornya perkiraan, hr hari, mn detik bermain, q b k h seperti potret.
   m: permainan lain dengan isi yang sama, dipindah ke sini waktu pemain mulai dari awal dan dikembalikan kalau ia memuat simpanannya lagi.
   l: quest yang tamat di permainan lain. s: tiap kali quest diselesaikan, [id, hari mulai, hari selesai, detik (-1 belum tercatat), tewas, pingsan, diikuti sejak mulai, menit jam nyata, permainan]. Hari 0 = tidak diketahui.
   j: [mati, pingsan, ditangkap waktu roboh, mati dan pingsan sebelum rinciannya dicatat (paling sedikit, dari catatan quest)], di tiap permainan. d: yang dicatat rinci, [detik, hari, jenis, sebab, tempat, bab, nama, permainan], paling banyak 40 terakhir. jl: jumlah j dari permainan lama yang sudah dibuang karena isinya penuh */
const ujungH = h => h[4] || h[0], larikA = v => Array.isArray(v) ? v.filter(Array.isArray) : [];
/* rincian dari sebelum permainan dipisah: nomor hari yang mundur dianggap awal permainan baru, jadi hasilnya perkiraan */
export function pisah(A) {
  if (!A || A.i !== undefined) return A; const h = larikA(A.h), l = larikA(A.l); let k = 0; h.forEach((x, j) => { if (j && x[0] <= ujungH(h[j - 1])) k = j; });
  if (!k && !l.length) return { ...A, i: '0', no: 1, m: [] };
  return { ...A, i: '0', no: 2, x: 1, h: h.slice(k), m: [{ i: '_', no: 1, x: 1, hr: k ? ujungH(h[k - 1]) : 0, q: l, h: h.slice(0, k) }] };
}
const arsip = A => ({ i: A.i, no: A.no, ...(A.x ? { x: 1 } : {}), hr: A.hr || (larikA(A.h).length ? ujungH(A.h[A.h.length - 1]) : 0), mn: A.mn || 0, q: A.q, b: A.b && { n: A.b.n, h: A.b.h }, k: A.k, h: A.h, j: A.j });
/* sebelum tiap kejadian dicatat, yang ada cuma hitungan per quest dan hari yang ditandai tewas. Satu kejadian terhitung di semua quest yang sedang berjalan, jadi diambil yang terbanyak, bukan jumlahnya. Bab utama berurutan, jadi boleh dijumlah */
export function tumbangLama(A, x) {
  const s = larikA(A.s).filter(y => (y[8] || '0') === x.i), c = x === A && A.b ? larikA(A.b.c).filter(y => !y[2]) : [], bb = y => /^b\d+$/.test(y[0]), jm = (B, i) => B.reduce((t, y) => t + bul(y[i]), 0), mk = (B, i) => Math.max(0, ...B.map(y => bul(y[i])));
  return [Math.max(jm(s.filter(bb), 4) + jm(c, 4), mk(s, 4), mk(larikA(x.q), 6), larikA(x.h).filter(h => String(h[3] ?? '').includes('t')).length), Math.max(jm(s.filter(bb), 5) + jm(c, 5), mk(s, 5), mk(larikA(x.q), 7))];
}
const siapJ = (A, x) => Array.isArray(x.j) ? x : { ...x, j: [0, 0, 0, ...tumbangLama(A, x)] };
// hari yang diulang dari simpanan lama menggantikan catatan sebelumnya
const tambahHari = (H, e) => [...H.filter(x => ujungH(x) < e[0]), e[4] ? e.slice(0, 5) : e.slice(0, 4)].slice(-30);
export function gabung(lama, p, hari, jatuh = []) {
  const A0 = pisah(lama) || { i: p.i, no: 1, m: [], h: [], q: [] }, A = siapJ(A0, A0); let m = (Array.isArray(A.m) ? A.m : []).map(x => siapJ(A0, x)), C = A;
  if (A.i !== p.i) { m.push(arsip(A)); C = m.find(x => x.i === p.i); m = C ? m.filter(x => x !== C) : m; C = C || { no: Math.max(...m.map(x => x.no || 0)) + 1, x: A.x, h: [], j: [0, 0, 0, 0, 0] }; }
  let h = larikA(C.h); for (const e of hari) { const i = e[5] || '0'; if (i === p.i) h = tambahHari(h, e); else m = m.map(x => x.i === i ? { ...x, h: tambahHari(larikA(x.h), e) } : x); }
  let d = larikA(A.d).slice(), j = C.j.slice(); for (const e of jatuh) { if (d.some(y => y[0] === e[0] && y[2] === e[2])) continue; d.push(e); const k = 'mpg'.indexOf(e[2]), i = e[7] || '0', tb = v => v.map((n, q) => q === k ? n + 1 : n); if (i === p.i) j = tb(j); else m = m.map(x => x.i === i ? { ...x, j: tb(x.j) } : x); } d = d.slice(-40);
  const tamat = new Set(p.q.filter(q => q[2] === TAMAT).map(q => q[0])), l = new Map(); for (const q of [...larikA(A.l), ...(A.i !== p.i ? larikA(A.q) : [])]) if (q[2] === TAMAT && !tamat.has(q[0])) l.set(q[0], q.slice(0, 5));
  const s = larikA(A.s).slice(), catat = x => {
    const sama = s.filter(y => y[0] === x[0] && (y[8] || '0') === x[8]), i = s.indexOf(sama.find(y => y[1] === x[1] && y[2] === x[2])); if (i >= 0) { if (x[3] >= 0 && x[7] >= s[i][7]) s[i] = x; } else if (x[1] || !sama.length) s.push(x); };
  const quest = (q, i) => q[2] === TAMAT && catat([q[0], q[3], q[4], q[5] ?? -1, q[6] || 0, q[7] || 0, q[8] || 0, q[9] || 0, i]);
  const bab = (b, i) => { if (!b) return; const K = new Map((b.c || []).map(c => [c[0], c])); for (let j = 0; j < b.n; j++) { const c = K.get('b' + j); catat(c && c[2] ? [c[0], c[1], c[2], ...c.slice(3), i] : ['b' + j, 0, 0, -1, 0, 0, 0, 0, i]); } };
  if (!A.s) { larikA(A.l).forEach(q => quest(q, '_')); larikA(A.q).forEach(q => quest(q, '0')); bab(A.b, '0'); } p.q.forEach(q => quest(q, p.i)); bab(p.b, p.i);
  const R = { ...p, no: C.no, ...(C.x ? { x: 1 } : {}), l: [...l.values()].slice(-30), h, j, d, ...(A.jl ? { jl: A.jl } : {}), s: s.slice(-150), m: m.sort((a, b) => a.no - b.no) };
  // Firestore membatasi isinya 20.000 huruf: rincian permainan yang paling lama diringkas dulu, baru dibuang
  for (const f of [x => ({ ...x, h: [] }), x => ({ ...x, k: x.k && { ...x.k, L: [] } }), x => ({ ...x, q: [] })]) for (let j = 0; j < R.m.length && JSON.stringify(R).length > 18500; j++) R.m = R.m.map((x, n) => n === j ? f(x) : x);
  while (JSON.stringify(R).length > 18500 && R.d.length > 12) R.d = R.d.slice(4); while (JSON.stringify(R).length > 18500 && R.m.length) { R.jl = (R.jl || [0, 0, 0, 0, 0]).map((v, i) => v + bul(R.m[0].j[i])); R.m = R.m.slice(1); } while (JSON.stringify(R).length > 18500 && R.s.length) R.s = R.s.slice(10);
  return R;
}
export const ringkas = r => ({ quest: r.q.filter(q => q[2] === TAMAT).length, bab: r.b ? r.b.n : 0, koin: r.k.ada });
