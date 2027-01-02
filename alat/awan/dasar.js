// Sambungan ke Firebase (project khusus Ranera), akun, dan kiriman saran. Dipakai halaman depan, game, dan admin.
import { initializeApp } from 'firebase/app';
import { initializeAuth, browserLocalPersistence, browserPopupRedirectResolver, connectAuthEmulator, onAuthStateChanged, GoogleAuthProvider, signInWithPopup, linkWithPopup, signInWithCredential, signInAnonymously, signOut } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator, doc, getDoc, setDoc, updateDoc, collection, serverTimestamp, increment, writeBatch, query, where, limit, getDocs } from 'firebase/firestore/lite';
import { gabung, ringkas } from './rinci.js';

// kunci web Firebase memang terbuka untuk umum; yang menjaga data adalah firestore.rules
if (UJI_LOKAL) console.warn('memakai emulator');
const app = initializeApp(UJI_LOKAL ? { apiKey: 'uji', projectId: 'demo-ranera', authDomain: 'demo-ranera.firebaseapp.com' } : { apiKey: 'AIzaSyD54PvI6UmVbaOwdjyvxwxj7L29zmUwG2I', authDomain: 'sonorous-seat-397002.firebaseapp.com', projectId: 'sonorous-seat-397002', appId: '1:846081474735:web:953ef94f0d4acfe1a3d45a' });
export const auth = initializeAuth(app, { persistence: browserLocalPersistence });
export const db = getFirestore(app);
if (UJI_LOKAL) { connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }); connectFirestoreEmulator(db, '127.0.0.1', 8085); window.__uji = { auth, masukUji: e => signInWithCredential(auth, GoogleAuthProvider.credential(JSON.stringify({ sub: e, email: e, email_verified: true, name: e.split('@')[0] }))) }; }
auth.languageCode = 'id';

export const alat = matchMedia('(pointer:coarse)').matches ? 'HP' : 'Komputer';
export const siap = auth.authStateReady();
export const saatAkun = f => onAuthStateChanged(auth, f);
export const google = u => u && !u.isAnonymous ? u : null;
const profil = u => (u && u.providerData || []).find(p => p.providerId === 'google.com') || u || {};
export const namaAkun = u => (profil(u).displayName || u && u.email || 'Pemain').slice(0, 80);

const pesan = { 'auth/popup-blocked': 'Jendela Google diblokir peramban. Izinkan pop-up untuk ranera.online, lalu coba lagi.', 'auth/network-request-failed': 'Tidak ada sambungan internet. Coba lagi nanti.', 'auth/operation-not-supported-in-this-environment': 'Peramban ini tidak bisa membuka login Google. Buka ranera.online di Chrome atau Safari.', 'auth/web-storage-unsupported': 'Peramban ini memblokir penyimpanan. Matikan mode penyamaran, lalu coba lagi.' };
/* Masuk dengan Google. Tamu yang sudah bermain ditautkan ke akunnya, jadi lama mainnya ikut. Hasil: '' kalau berhasil atau dibatalkan, selain itu pesan galat. */
export async function masuk() {
  const G = new GoogleAuthProvider(); G.setCustomParameters({ prompt: 'select_account' });
  try {
    const u = auth.currentUser;
    if (u && u.isAnonymous) {
      try { const h = await linkWithPopup(u, G, browserPopupRedirectResolver); await h.user.getIdToken(true); }
      catch (e) { const k = e.code === 'auth/credential-already-in-use' && GoogleAuthProvider.credentialFromError(e); if (!k) throw e; await signInWithCredential(auth, k); }
    } else await signInWithPopup(auth, G, browserPopupRedirectResolver);
    return '';
  } catch (e) { if (/popup-closed|cancelled-popup|user-cancelled/.test(e.code)) return ''; console.warn('masuk', e.code || e); return pesan[e.code] || 'Login Google gagal. Coba sekali lagi.'; }
}
export const keluar = () => signOut(auth);
/* akun yang sedang dipakai; kalau belum ada, dibuatkan akun tamu tanpa nama */
export async function pemain() { await siap; return auth.currentUser || (await signInAnonymously(auth)).user; }

/* ---------- catatan pemain: pemain/{uid} ---------- */
const acuan = u => doc(db, 'pemain', u.uid);
/* nama tamu disimpan di perangkat, terikat ke akun tamunya */
const KT = 'ranTamu', bacaT = () => { try { return JSON.parse(localStorage.getItem(KT)) || {}; } catch { return {}; } };
export const namaTamu = () => { const t = bacaT(), u = auth.currentUser; return (!u || u.isAnonymous) && typeof t.nama === 'string' && (!t.uid || u && t.uid === u.uid) ? t.nama : ''; }; // uid kosong: diisi waktu server tidak terjangkau
export const simpanTamu = (uid, nama) => { try { localStorage.setItem(KT, JSON.stringify({ uid, nama })); } catch { } };
const identitas = u => u.isAnonymous ? { tamu: true, ...(namaTamu() ? { nama: namaTamu() } : {}) } : { tamu: false, nama: namaAkun(u), email: u.email };
const pernah = {}; // uid: pernah mengirim saran
const ada = {}; // uid: kapan catatannya terakhir ditulis (ms), 0 = belum ada
async function terakhir(u) { if (!ada[u.uid]) { const d = await getDoc(acuan(u)); ada[u.uid] = d.exists() ? d.data().akhir.toMillis() : 0; if (d.exists() && d.data().saranAkhir) pernah[u.uid] = 1; } return ada[u.uid]; }
const baru = (u, x) => ({ ...identitas(u), pertama: serverTimestamp(), akhir: serverTimestamp(), detik: 0, sesi: 0, alat, ...x });
const rinci = {}; // uid: rincian yang terakhir diketahui
const acuanR = u => doc(db, 'rincian', u.uid);
async function rinciL(u) { if (!(u.uid in rinci)) { const d = await getDoc(acuanR(u)); let q = null; try { q = JSON.parse(d.data().isi); } catch { } rinci[u.uid] = q; } return rinci[u.uid]; }
/* x: { sesi, hari, tempat, versi }; detik = lama main yang belum tercatat. r: { potret, hari, jatuh } dari rinci.js, boleh kosong. Hasil: detik yang jadi dicatat.
   Aturan Firestore menolak tambahan yang lebih besar dari waktu yang benar-benar lewat sejak catatan terakhir. */
export async function catat(u, detik, x, r) {
  const { sesi = 0, ...l } = x; let a = await terakhir(u), R = null;
  if (!a) { await setDoc(acuan(u), baru(u, { sesi, ...l })); ada[u.uid] = Date.now(); a = 0; }
  const d = a ? Math.max(0, Math.min(660, Math.floor(detik), Math.floor((Date.now() - a) / 1000) + 10)) : 0;
  if (r) { R = gabung(await rinciL(u), r.potret, r.hari, r.jatuh); Object.assign(l, ringkas(R), { hariN: increment(r.hari.filter(h => !h[4]).length), hariD: increment(r.hari.reduce((s, h) => s + h[1], 0)) }); }
  const w = writeBatch(db); if (a || R) w.update(acuan(u), { ...identitas(u), ...l, alat, akhir: serverTimestamp(), sesi: increment(a ? sesi : 0), detik: increment(d) });
  if (R) w.set(acuanR(u), { isi: JSON.stringify(R), waktu: serverTimestamp() });
  const tgl = hariIni(); w.set(doc(db, 'harian', tgl + '_' + u.uid), { tgl, uid: u.uid, detik: increment(d), waktu: serverTimestamp() }, { merge: true });
  await w.commit(); ada[u.uid] = Date.now(); if (R) rinci[u.uid] = R; return d;
}
/* game menitipkan pencatat lama main di sini, supaya dijalankan sebelum saran dikirim */
export const titip = { setor: null };
export const hariIni = (t = Date.now()) => new Date(t + 7 * 36e5).toISOString().slice(0, 10).replace(/-/g, ''); // tanggal WIB

/* ---------- saran ---------- */
export async function kirimSaran({ jenis, isi, versi }) {
  if (titip.setor) await titip.setor().catch(() => { });
  const u = await pemain(), w = writeBatch(db), s = serverTimestamp();
  if (await terakhir(u)) w.update(acuan(u), { ...identitas(u), akhir: s, saranAkhir: s }); else w.set(acuan(u), baru(u, { saranAkhir: s }));
  w.set(doc(collection(db, 'saran')), { uid: u.uid, nama: u.isAnonymous ? namaTamu() : namaAkun(u), isi: isi.trim().slice(0, 2000), jenis, waktu: s, versi: versi || '', alat, selesai: false });
  await w.commit(); ada[u.uid] = Date.now(); pernah[u.uid] = 1; dispatchEvent(new Event('ransaran'));
}
/* saran milik akun ini beserta balasannya, terbaru dulu. Yang belum pernah mengirim saran tidak memakai bacaan tambahan */
export async function saranku() {
  await siap; const u = auth.currentUser; if (!u) return []; if (!pernah[u.uid]) await terakhir(u); if (!pernah[u.uid]) return [];
  const ms = t => t ? t.toMillis() : 0; return (await getDocs(query(collection(db, 'saran'), where('uid', '==', u.uid), limit(50)))).docs.map(d => { const q = d.data(); return { ref: d.ref, isi: q.isi, waktu: ms(q.waktu), balas: q.balas || '', balasWaktu: ms(q.balasWaktu), dibaca: !!q.dibaca }; }).sort((a, b) => b.waktu - a.waktu);
}
export const tandaiDibaca = q => updateDoc(q.ref, { dibaca: serverTimestamp() });
