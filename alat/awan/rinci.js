// Rincian satu pemain untuk halaman admin: quest, koin, dan lama nyata tiap hari di game.
// Membaca TAS, QS, TKT, BABT, BKU, PTN, dafQ, tamatT, JDQ, QK_, QK, tglN milik game. Kalau salah satunya berubah nama, bagian itu saja yang kosong.
const coba = (f, d) => { try { const v = f(); return v === undefined ? d : v; } catch { return d; } }, bul = v => Number.isFinite(+v) ? Math.max(0, Math.min(1e9, Math.round(+v))) : 0;
const nyata = () => coba(() => SMPN.ragam === 'nyata', false);

/* ---------- lama nyata satu hari di game ----------
   H: hari yang sedang berjalan { h, d detik, u 1 = diikuti sejak hari itu mulai, m penghitung waktu main di simpanan, s kejadian }. Hanya hari yang utuh yang dicatat; hari yang terputus karena memuat simpanan lain tidak ikut rata-rata.
   Yang dikirim: [hari, detik, koin, kejadian], atau untuk hari yang dilompati game [hari pertama, 0, koin, sebab, hari terakhir]. Kejadian dan sebab: k dikurung, p dipasung, t tewas, u diusir dari kota */
const KH = 'ranHari', simpan = () => { try { localStorage.setItem(KH, JSON.stringify({ H, S, T })); } catch { } };
const awal = coba(() => JSON.parse(localStorage.getItem(KH)), null) || {}; let H = awal.H || null, S = Array.isArray(awal.S) ? awal.S.slice(-60) : [], T = awal.T && typeof awal.T === 'object' ? awal.T : {}, baru = 1, koinL = 0, sebab = '';
const kini = () => coba(() => HK.vonis ? HK.vonis.pasung ? 'p' : 'k' : document.body.classList.contains('mati') ? 't' : SRN().us ? 'u' : '', '');
// hukuman bisa dilewati dalam kurang dari satu detik, jadi awalnya ditangkap dari kelas di body
new MutationObserver(() => { const c = document.body.classList; if (nyata() && (c.contains('vonis') || c.contains('mati'))) { tandai(kini()); if (c.contains('mati')) tumbang(); } }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
function tandai(k) { if (!k) return; sebab = k; if (H && !(H.s || '').includes(k)) H.s = (H.s || '') + k; }
export function detakHari(dt) {
  if (!nyata()) return; const h = coba(() => TAS.dn.hr | 0, -1), m = coba(() => +QS().mn || 0, 0); if (h < 0) return;
  const lompat = baru || h < H.h || m < H.m - 1 || m > H.m + 60; catatQuest(dt, lompat ? h === 0 && m < 120 : 1); tumbang();
  if (baru) { baru = 0; if (!H || H.h !== h || Math.abs(m - H.m) > 900) H = { h, d: 0, u: h === 0 && m < 120 ? 1 : 0, m }; }
  else if (h !== H.h || m < H.m - 1 || m > H.m + 60) { const u = h > H.h && m >= H.m - 1 && m <= H.m + 60; /* hari berganti dengan sendirinya, bukan karena memuat simpanan */ if (u && H.u) { const utuh = H.d >= 5, a = H.h + (utuh ? 2 : 1), x = S[S.length - 1]; if (utuh) S.push([H.h + 1, Math.round(H.d), koinL, H.s || '']); if (h >= a) { if (!utuh && x && x[4] === a - 1 && x[3] === sebab) x[4] = h; else S.push([a, 0, koinL, sebab, h]); } } sebab = ''; H = { h, d: 0, u: u || h === 0 && m < 120 ? 1 : 0, m }; simpan(); }
  tandai(kini()); H.m = m; H.d += dt; koinL = coba(() => bul(TAS.koin), 0);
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
  return { q, b, k: { ada: coba(() => bul(TAS.koin), 0), peti: coba(() => bul(PTN().v), 0), L } };
}
/* lama: rincian yang sudah ada di server. Quest yang tamat di permainan sebelumnya dan 30 hari terakhir tetap disimpan.
   s: tiap kali quest diselesaikan, [id, hari mulai, hari selesai, detik (-1 belum tercatat), tewas, pingsan, diikuti sejak mulai, menit jam nyata]. Hari 0 = tidak diketahui */
export function gabung(lama, p, hari) {
  const A = lama || {}, tamat = new Set(p.q.filter(q => q[2] === TAMAT).map(q => q[0])), l = new Map(); for (const q of [...(A.l || []), ...(A.q || [])]) if (q[2] === TAMAT && !tamat.has(q[0])) l.set(q[0], q.slice(0, 5));
  const s = Array.isArray(A.s) ? A.s.slice() : [], catat = x => {
    const sama = s.filter(y => y[0] === x[0]), i = s.indexOf(sama.find(y => y[1] === x[1] && y[2] === x[2])); if (i >= 0) { if (x[3] >= 0 && x[7] >= s[i][7]) s[i] = x; } else if (x[1] || !sama.length) s.push(x); };
  const quest = q => q[2] === TAMAT && catat([q[0], q[3], q[4], q[5] ?? -1, q[6] || 0, q[7] || 0, q[8] || 0, q[9] || 0]);
  const bab = b => { if (!b) return; const C = new Map((b.c || []).map(c => [c[0], c])); for (let i = 0; i < b.n; i++) { const c = C.get('b' + i); catat(c && c[2] ? [c[0], c[1], c[2], ...c.slice(3)] : ['b' + i, 0, 0, -1, 0, 0, 0, 0]); } };
  if (!A.s) { (A.l || []).forEach(quest); (A.q || []).forEach(quest); bab(A.b); } p.q.forEach(quest); bab(p.b);
  return { ...p, l: [...l.values()].slice(-30), h: [...(A.h || []), ...hari].slice(-30), s: s.slice(-150) };
}
export const ringkas = r => ({ quest: r.q.filter(q => q[2] === TAMAT).length + r.l.length, bab: r.b ? r.b.n : 0, koin: r.k.ada });
