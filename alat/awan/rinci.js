// Rincian satu pemain untuk halaman admin: quest, koin, dan lama nyata tiap hari di game.
// Membaca TAS, QS, TKT, BABT, BKU, PTN, dafQ, tamatT, JDQ, QK_, QK, tglN milik game. Kalau salah satunya berubah nama, bagian itu saja yang kosong.
const coba = (f, d) => { try { const v = f(); return v === undefined ? d : v; } catch { return d; } }, bul = v => Number.isFinite(+v) ? Math.max(0, Math.min(1e9, Math.round(+v))) : 0;
const nyata = () => coba(() => SMPN.ragam === 'nyata', false);

/* ---------- lama nyata satu hari di game ----------
   H: hari yang sedang berjalan { h, d detik, u 1 = diikuti sejak hari itu mulai, m penghitung waktu main di simpanan }. Hanya hari yang utuh yang dicatat; hari yang terputus karena memuat simpanan lain tidak ikut rata-rata. */
const KH = 'ranHari', simpan = () => { try { localStorage.setItem(KH, JSON.stringify({ H, S })); } catch { } };
const awal = coba(() => JSON.parse(localStorage.getItem(KH)), null) || {}; let H = awal.H || null, S = Array.isArray(awal.S) ? awal.S.slice(-60) : [], baru = 1, koinL = 0;
export function detakHari(dt) {
  if (!nyata()) return; const h = coba(() => TAS.dn.hr | 0, -1), m = coba(() => +QS().mn || 0, 0); if (h < 0) return;
  if (baru) { baru = 0; if (!H || H.h !== h || Math.abs(m - H.m) > 900) H = { h, d: 0, u: h === 0 && m < 120 ? 1 : 0, m }; }
  else if (h !== H.h || m < H.m - 1 || m > H.m + 60) { const u = h > H.h && m >= H.m - 1 && m <= H.m + 60; /* hari berganti dengan sendirinya, bukan karena memuat simpanan */ if (u && H.u && H.d >= 5) S.push([H.h + 1, Math.round(H.d), koinL]); H = { h, d: 0, u: u || h === 0 && m < 120 ? 1 : 0, m }; simpan(); }
  H.m = m; H.d += dt; koinL = coba(() => bul(TAS.koin), 0);
}
export const simpanHari = simpan, hariUtuh = () => S.slice(), buangHari = n => { S.splice(0, n); simpan(); };

/* ---------- keadaan sekarang ---------- */
const TAMAT = 2, GAGAL = 3;
export function potret() {
  if (!nyata()) return null;
  const q = coba(() => dafQ().slice(0, 30).map(id => { const o = QK_.includes(id) ? QK(id) : QS()[id], t = tamatT(id), c = QS().ct.find(c => c[0] === id); return [id, String(JDQ[id]).slice(0, 60), t ? o.ak === 'x' ? GAGAL : TAMAT : 1, bul(c && c[2]) + 1, t && Number.isFinite(o.hs) ? bul(o.hs) + 1 : 0]; }), []);
  // bab terakhir di daftar game hanya pengantar ke kota berikutnya, jadi tidak dihitung
  const b = coba(() => { const K = TKT(), L = BABT.filter(b => b.T.length).map(b => String(b.j).slice(0, 60)); return K.m ? { n: Math.min(K.b, L.length), L, h: bul(K.h0) + 1 } : { n: 0, L, h: 0 }; }, null);
  const L = coba(() => Object.entries(BKU().L).map(([t, a]) => [String(t).slice(0, 40), bul(a[0]), bul(a[1])]).filter(a => a[1] || a[2]).sort((x, y) => y[1] + y[2] - x[1] - x[2]).slice(0, 40), []);
  return { q, b, k: { ada: coba(() => bul(TAS.koin), 0), peti: coba(() => bul(PTN().v), 0), L } };
}
/* lama: rincian yang sudah ada di server. Quest yang tamat di permainan sebelumnya dan 30 hari terakhir tetap disimpan */
export function gabung(lama, p, hari) {
  const A = lama || {}, tamat = new Set(p.q.filter(q => q[2] === TAMAT).map(q => q[0])), l = new Map(); for (const q of [...(A.l || []), ...(A.q || [])]) if (q[2] === TAMAT && !tamat.has(q[0])) l.set(q[0], q);
  return { ...p, l: [...l.values()].slice(-30), h: [...(A.h || []), ...hari].slice(-30) };
}
export const ringkas = r => ({ quest: r.q.filter(q => q[2] === TAMAT).length + r.l.length, bab: r.b ? r.b.n : 0, koin: r.k.ada });
