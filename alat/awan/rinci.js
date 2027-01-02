// Rincian satu pemain untuk halaman admin: quest, koin, dan lama nyata tiap hari di game.
// Membaca TAS, QS, TKT, BABT, BKU, PTN, dafQ, tamatT, JDQ, QK_, QK, tglN milik game. Kalau salah satunya berubah nama, bagian itu saja yang kosong.
const coba = (f, d) => { try { const v = f(); return v === undefined ? d : v; } catch { return d; } }, bul = v => Number.isFinite(+v) ? Math.max(0, Math.min(1e9, Math.round(+v))) : 0;
const nyata = () => coba(() => SMPN.ragam === 'nyata', false);

/* ---------- lama nyata satu hari di game ----------
   H: hari yang sedang berjalan { h, d detik, u 1 = diikuti sejak hari itu mulai, m penghitung waktu main di simpanan, s kejadian }. Hanya hari yang utuh yang dicatat; hari yang terputus karena memuat simpanan lain tidak ikut rata-rata.
   Yang dikirim: [hari, detik, koin, kejadian, 0, permainan], atau untuk hari yang dilompati game [hari pertama, 0, koin, sebab, hari terakhir, permainan]. Kejadian dan sebab: k dikurung, p dipasung, t tewas, u diusir dari kota */
const KH = 'ranHari', simpan = () => { try { localStorage.setItem(KH, JSON.stringify({ H, S, TT })); } catch { } };
const awal = coba(() => JSON.parse(localStorage.getItem(KH)), null) || {}; let H = awal.H || null, S = Array.isArray(awal.S) ? awal.S.slice(-60) : [], TT = awal.TT && typeof awal.TT === 'object' ? awal.TT : awal.T && typeof awal.T === 'object' ? { 0: awal.T } : {}, T = {}, baru = 1, koinL = 0, sebab = '';

/* ---------- nomor pengenal permainan ----------
   Tiap Permainan Baru diberi TAS.rnId yang ikut tersimpan bersama simpanannya, jadi memuat simpanan lama atau slot lain tetap dikenali sebagai permainan yang mana. Simpanan dari sebelum ada tanda ini memakai '0' */
const idBaru = () => Date.now().toString(36);
function bacaId() {
  if (!nyata()) return; const q = coba(() => JSON.parse(localStorage.getItem(SMPN.k)), null); if (!q || typeof q !== 'object') return;
  if (typeof q.rnId === 'string' && /^[a-z0-9]{1,12}$/.test(q.rnId)) TAS.rnId = q.rnId; else if (!(q.qs && q.qs.mn < 120 && !(q.dn && q.dn.hr > 0))) TAS.rnId = '0';
}
coba(() => { const m = muatTas, b = bekalAwal; muatTas = function () { m(); coba(bacaId); }; bekalAwal = () => { b(); if (nyata()) TAS.rnId = idBaru(); }; }); coba(bacaId);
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
  const mati = document.body.classList.contains('mati'), jatuh = mati || coba(() => !!pl.pingsan || pl.hidup === false, false);
  if (mati) { if (roboh < 2) tambah('t'); roboh = 2; } else if (jatuh) roboh = roboh || 1; else { if (roboh === 1) tambah('p'); roboh = 0; }
}
const catatan = id => { const x = T[id]; return x ? [Math.round(x.d), x.t, x.p, x.u, x.w] : []; };

/* ---------- keadaan sekarang ---------- */
export function potret() {
  if (!nyata()) return null;
  const q = (daftar() || []).map(x => [...x, ...(T[x[0]] && T[x[0]].h === x[3] ? catatan(x[0]) : [])]), b = babIni();
  if (b) b.c = Object.keys(T).filter(id => /^b\d+$/.test(id)).map(id => [id, T[id].h, T[id].e, ...catatan(id)]);
  const L = coba(() => Object.entries(BKU().L).map(([t, a]) => [String(t).slice(0, 40), bul(a[0]), bul(a[1])]).filter(a => a[1] || a[2]).sort((x, y) => y[1] + y[2] - x[1] - x[2]).slice(0, 40), []);
  return { i: idIni(), hr: coba(() => bul(TAS.dn.hr) + 1, 0), mn: coba(() => bul(QS().mn), 0), q, b, k: { ada: coba(() => bul(TAS.koin), 0), peti: coba(() => bul(PTN().v), 0), L } };
}
/* ---------- rincian yang tersimpan di server ----------
   Isi teratas adalah permainan yang sedang dimainkan: i pengenal, no permainan ke berapa, x 1 = nomornya perkiraan, hr hari, mn detik bermain, q b k h seperti potret.
   m: permainan lain dengan isi yang sama, dipindah ke sini waktu pemain mulai dari awal dan dikembalikan kalau ia memuat simpanannya lagi.
   l: quest yang tamat di permainan lain. s: tiap kali quest diselesaikan, [id, hari mulai, hari selesai, detik (-1 belum tercatat), tewas, pingsan, diikuti sejak mulai, menit jam nyata, permainan]. Hari 0 = tidak diketahui */
const ujungH = h => h[4] || h[0], larikA = v => Array.isArray(v) ? v.filter(Array.isArray) : [];
/* rincian dari sebelum permainan dipisah: nomor hari yang mundur dianggap awal permainan baru, jadi hasilnya perkiraan */
export function pisah(A) {
  if (!A || A.i !== undefined) return A; const h = larikA(A.h), l = larikA(A.l); let k = 0; h.forEach((x, j) => { if (j && x[0] <= ujungH(h[j - 1])) k = j; });
  if (!k && !l.length) return { ...A, i: '0', no: 1, m: [] };
  return { ...A, i: '0', no: 2, x: 1, h: h.slice(k), m: [{ i: '_', no: 1, x: 1, hr: k ? ujungH(h[k - 1]) : 0, q: l, h: h.slice(0, k) }] };
}
const arsip = A => ({ i: A.i, no: A.no, ...(A.x ? { x: 1 } : {}), hr: A.hr || (larikA(A.h).length ? ujungH(A.h[A.h.length - 1]) : 0), mn: A.mn || 0, q: A.q, b: A.b && { n: A.b.n, h: A.b.h }, k: A.k, h: A.h });
// hari yang diulang dari simpanan lama menggantikan catatan sebelumnya
const tambahHari = (H, e) => [...H.filter(x => ujungH(x) < e[0]), e[4] ? e.slice(0, 5) : e.slice(0, 4)].slice(-30);
export function gabung(lama, p, hari) {
  const A = pisah(lama) || { i: p.i, no: 1, m: [], h: [], q: [] }; let m = Array.isArray(A.m) ? A.m.slice() : [], C = A;
  if (A.i !== p.i) { m.push(arsip(A)); C = m.find(x => x.i === p.i); m = C ? m.filter(x => x !== C) : m; C = C || { no: Math.max(...m.map(x => x.no || 0)) + 1, x: A.x, h: [] }; }
  let h = larikA(C.h); for (const e of hari) { const i = e[5] || '0'; if (i === p.i) h = tambahHari(h, e); else m = m.map(x => x.i === i ? { ...x, h: tambahHari(larikA(x.h), e) } : x); }
  const tamat = new Set(p.q.filter(q => q[2] === TAMAT).map(q => q[0])), l = new Map(); for (const q of [...larikA(A.l), ...(A.i !== p.i ? larikA(A.q) : [])]) if (q[2] === TAMAT && !tamat.has(q[0])) l.set(q[0], q.slice(0, 5));
  const s = larikA(A.s).slice(), catat = x => {
    const sama = s.filter(y => y[0] === x[0] && (y[8] || '0') === x[8]), i = s.indexOf(sama.find(y => y[1] === x[1] && y[2] === x[2])); if (i >= 0) { if (x[3] >= 0 && x[7] >= s[i][7]) s[i] = x; } else if (x[1] || !sama.length) s.push(x); };
  const quest = (q, i) => q[2] === TAMAT && catat([q[0], q[3], q[4], q[5] ?? -1, q[6] || 0, q[7] || 0, q[8] || 0, q[9] || 0, i]);
  const bab = (b, i) => { if (!b) return; const K = new Map((b.c || []).map(c => [c[0], c])); for (let j = 0; j < b.n; j++) { const c = K.get('b' + j); catat(c && c[2] ? [c[0], c[1], c[2], ...c.slice(3), i] : ['b' + j, 0, 0, -1, 0, 0, 0, 0, i]); } };
  if (!A.s) { larikA(A.l).forEach(q => quest(q, '_')); larikA(A.q).forEach(q => quest(q, '0')); bab(A.b, '0'); } p.q.forEach(q => quest(q, p.i)); bab(p.b, p.i);
  const R = { ...p, no: C.no, ...(C.x ? { x: 1 } : {}), l: [...l.values()].slice(-30), h, s: s.slice(-150), m: m.sort((a, b) => a.no - b.no) };
  // Firestore membatasi isinya 20.000 huruf: rincian permainan yang paling lama diringkas dulu, baru dibuang
  for (const f of [x => ({ ...x, h: [] }), x => ({ ...x, k: x.k && { ...x.k, L: [] } }), x => ({ ...x, q: [] })]) for (let j = 0; j < R.m.length && JSON.stringify(R).length > 18500; j++) R.m = R.m.map((x, n) => n === j ? f(x) : x);
  while (JSON.stringify(R).length > 18500 && R.m.length) R.m = R.m.slice(1); while (JSON.stringify(R).length > 18500 && R.s.length) R.s = R.s.slice(10);
  return R;
}
export const ringkas = r => ({ quest: r.q.filter(q => q[2] === TAMAT).length, bab: r.b ? r.b.n : 0, koin: r.k.ada });
