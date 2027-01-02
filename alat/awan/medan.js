// Peta Serena di meja, dilihat miring, dengan perisai pemain yang berdiri di tempatnya. Dipakai tab Ringkasan di halaman admin.
// Gambar petanya milik game (main/gambar/peta.webp dan peta-jalan.webp). Batas dunianya sama dengan PETA_D dan LBj di game; kalau game mengubahnya, letak perisai ikut meleset.
import { E } from './jendela.js';
const S = 1400 / 229, J = 2.5; export const LBR = { serena: { x: 0, y: 0, w: 1400, h: 1608 }, halden: { x: 1470, y: 690, w: 1900, h: 878, p: 2.2 } };
// pintu tiap bangunan (x, z dalam meter), dipakai kalau pemain berada di dalamnya
const PINTU = { "Kedai Angsa Mabuk": [20, -6], "Bengkel Senjata": [21, 12], "Toko Zirah": [-16, -9], "Perlengkapan Tempur": [-30, -9], "Toko Ramuan": [-23, -9], "Toko Bahan": [27, 12], "Toko Roti dan Pangan": [-17, 16], Penjahit: [-32, 16], "Kamar Tamu": [20, -6], Sanctuary: [0, -13], "Balai Kota": [-16, -1], Barak: [35, 38], Gudang: [31, -6], "Kincir Air": [-40, 20], "Bengkel Tembikar": [42, 12], "Rumah Walda": [-31, 6], "Rumah Gosbert": [-36, 6], "Rumah Dorothea": [-45, 6], "Rumah Elke": [-44, -9], "Rumah Hanne": [-35, -9], "Rumah Bruno": [-41, -23], "Rumah Eberwin": [-37, -23], "Rumah Agna": [-27, -23], "Rumah Gunda": [-22, -23], "Rumah Notburga": [-16, -23], "Rumah Käthe": [41, -6], "Rumah Sanna": [22, -21], "Rumah Oskar": [32, -21], "Rumah Agathe": [36, -21], "Rumah Rikarda": [42, -21], "Rumah Mechthild": [23, -36], "Rumah Bertrada": [28, -36], "Rumah Adalbert": [38, -36], "Rumah Irmgard": [42, -36], "Rumah Swantje": [20, 39], "Rumah Gerlinde": [-9, 39], Rumahmu: [-35, 73], "Kamar Mandi": [-30, 71], "Rumah Tjark": [50, 59], "Rumah Bero": [24, 78], "Rumah Grimbert": [50, 78], "Rumah Eike": [-14, 103], "Rumah Wolfhart": [68, 13], "Rumah Pekerja": [-28, 88] };
// tempat yang luas: beberapa titik di jalannya, dipilih menurut pemainnya kalau letak persisnya belum terkirim
const LUAS = {
  'Kota Serena': [[2, 9], [-9, 0], [9, 2], [0, 22], [-24, 8], [24, 4], [1, 31], [33, 4], [-6, -8]], 'Kebun Erenhart': [[-26, 78], [-33, 82], [-18, 76], [-22, 86], [-38, 77], [-14, 84]],
  'Luar Gerbang Selatan': [[0, 54], [1, 64], [0, 76], [2, 90], [0, 103], [1, 114]], 'Selatan Serena': [[0, 124], [-14, 131], [18, 133], [0, 146], [28, 128], [-22, 150]], 'Timur Serena': [[58, 1], [70, 2], [84, 1], [90, -18], [104, 2], [122, 0]],
  /* sesudah Halden: di game letaknya zona terpisah di luar kedua lembar, jadi digambar di ujung timur jalan */
  ...Object.fromEntries(['Jalan Hutan', 'Celah Batu', 'Rawa Kelabu', 'Gerbang Tineira'].map(n => [n, [[694, 340], [702, 352], [708, 334], [698, 362], [710, 346]]])),
  Terowongan: [[100, -36]], Halden: [[664, 353], [652, 346], [676, 347], [660, 362]], 'Jalan Raya': [[52, 277], [170, 309], [230, 332], [340, 308], [400, 334], [466, 357], [568, 327]]
};
const acak = s => { let h = 7; for (const c of String(s)) h = h * 31 + c.charCodeAt(0) >>> 0; return h; };
/* "Kota Serena@-12,5" berarti letak persis; tanpa itu hanya nama tempatnya */
export const namaTempat = t => String(t || '').split('@')[0];
export function letak(q) {
  const [n, p] = String(q.tempat || '').split('@'), a = (p || '').split(',').map(Number), L = LUAS[n] || (PINTU[n] ? [PINTU[n]] : LUAS['Kota Serena']), ada = a.length === 2 && a.every(Number.isFinite) && !(a[0] < -100 || a[1] < -140), [x, z] = ada ? a : L[acak(q.id) % L.length];
  if (x > 153 || z > 193 || n === 'Halden' || n === 'Jalan Raya') { const u = Math.min(700, Math.max(-20, x)), v = Math.min(470, Math.max(160, z)), B = LBR.halden; return { l: 'halden', x: B.x + (u + 40) * J, y: B.y + (v - 140) * J }; }
  return { l: 'serena', x: (Math.max(-70, Math.min(148, x)) + 76) * S, y: (Math.max(-62, Math.min(188, z)) + 70) * S };
}
/* malam 0..1 dan senja 0..1 menurut jam WIB */
function cahaya() { const j = (Date.now() / 36e5 + 7) % 24, m = j < 5 || j > 19 ? 1 : j < 6.5 ? (6.5 - j) / 1.5 : j > 17.5 ? (j - 17.5) / 1.5 : 0, s = Math.max(0, 1 - Math.abs(j - 5.9) / 1.1, 1 - Math.abs(j - 17.9) / 1.2); return [m, s]; }
const LAMPU = [[20, -5, 26], [0, 3, 34], [-20, 16, 18], [21, 11, 20], [0, 44, 16], [-35, 73, 20], [-28, 88, 16], [-32, 15, 15], [0, -13, 18], [35, 37, 18], [46, 1, 14], [-31, -9, 15], [24, 78, 13], [-14, 102, 13], [68, 12, 14], [42, -21, 14], [-41, -23, 14], [122, -8, 13], [50, 78, 12], [50, 59, 12]];

export function buatMedan(W, { pilih, sorot }) {
  const halus = matchMedia('(prefers-reduced-motion:reduce)').matches, kecil = innerWidth * (devicePixelRatio || 1) < 1000, gb = n => `../main/gambar/${n}.webp`;
  const tanah = (k, src, isi = []) => { const B = LBR[k], e = E('div', { class: 'ptS' }, E('img', { src, alt: '', draggable: 'false', decoding: 'async' }), ...isi); Object.assign(e.style, { left: B.x + 'px', top: B.y + 'px', width: B.w + 'px', height: B.h + 'px', transform: B.p ? `rotate(${B.p}deg)` : '' }); return e; };
  const lampu = E('div', { class: 'ptN' }, ...LAMPU.map(([x, z, r]) => { const i = E('i'); Object.assign(i.style, { left: (x + 76) * S + 'px', top: (z + 70) * S + 'px', width: r * S * 1.5 + 'px' }); return i; }));
  const D = tanah('serena', kecil ? '../gambar/peta.webp' : gb('peta'), [E('div', { class: 'ptG' }), E('div', { class: 'ptK' }), lampu]), H = tanah('halden', gb('peta-jalan'), [E('div', { class: 'ptG' }), E('div', { class: 'ptK' })]);
  const P = E('ul', { class: 'ptP', 'aria-label': 'Pemain di peta' }), L = E('div', { class: 'ptL' }, H, D), V = E('div', { class: 'ptV' }, L, P); W.prepend(V);
  const siang = () => { const [m, s] = cahaya(); V.style.setProperty('--malam', m.toFixed(2)); V.style.setProperty('--senja', s.toFixed(2)); }; siang(); setInterval(siang, 6e4);

  /* ---------- kamera: x, y titik peta di tengah layar; k perbesaran; t kemiringan ---------- */
  const K = { x: 560, y: 560, k: .6, t: 0 }; let w = 1, h = 1, an = 0, pnl = 0, mulai = 0, ke = 'serena', dp = 1400; const M = new Map();
  const ukur = () => { w = V.clientWidth || 1; h = V.clientHeight || 1; pnl = parseFloat(getComputedStyle(W).getPropertyValue('--pnl')) || 0; dp = Math.max(900, h * 2.3); V.style.perspective = dp + 'px'; };
  const awalK = (l = 'serena') => l === 'halden' ? { x: LBR.halden.x + 950, y: LBR.halden.y + 440, k: Math.max(.42, (w - pnl) / 2160), t: 40 } : w > 820 ? (k => ({ x: 560 - Math.min(190, Math.max(0, (w - pnl) / k - 1010) * .6), y: h < 560 ? 745 : 725, k, t: 50 }))(Math.min((w - pnl) / 1010, h / 700)) : { x: 500, y: 760, k: Math.max(.38, w / 950), t: 48 };
  /* perisai digambar di atas peta, bukan di dalam ruang miringnya, supaya tidak pernah terpotong tanah: titik petanya dihitung ke layar dengan kemiringan dan perspektif yang sama */
  /* nama hanya tampil kalau ada tempatnya: tidak menimpa nama atau perisai lain, judul, tombol, dan daftar di kanan. Sisanya muncul waktu disorot atau petanya diperbesar */
  let tR = 0; const rapi = () => {
    const R = V.getBoundingClientRect(), kt = e => { const r = e.getBoundingClientRect(); return [r.left - R.left, r.top - R.top, r.right - R.left, r.bottom - R.top]; }, lewat = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]; if (!R.width) return;
    const X = [...W.parentNode.querySelectorAll('.adJ h1,.adJ p'), W.querySelector('.ptT')].filter(Boolean).map(kt), A = [...M.values()].filter(m => m.kini), S = new Map(A.map(m => { const p = m.b.querySelector('.prs'), a = p.offsetWidth / 2 * m.f; return [m, [m.X - a, m.Y - p.offsetHeight * m.f, m.X + a, m.Y]]; }));
    for (const m of A) { const [a, b, c] = S.get(m), t = (a + c) / 2, l = (m.b.lastChild.offsetWidth * m.f + 8) / 2, r = [t - l, b - (m.b.lastChild.offsetHeight + 7) * m.f, t + l, b - 2], ok = r[0] > 0 && r[2] < w - pnl && r[1] > 0 && !X.some(x => lewat(r, x)) && !A.some(o => { if (o === m) return 0; const q = S.get(o); return lewat(r, [q[0] + 5, q[1] + 2, q[2] - 5, q[3] - 14]); }); m.li.classList.toggle('tl', !ok); if (ok) X.push(r); }
  };
  const tegak = m => { const t = K.t * Math.PI / 180, y = (m.y - K.y) * K.k, f = dp / (dp - y * Math.sin(t)), ox = w * .38, oy = h * .12, X = ox + ((w - pnl) / 2 + (m.x - K.x) * K.k - ox) * f, Y = oy + (h * .56 + y * Math.cos(t) - oy) * f; m.X = X; m.Y = Y; m.f = Math.max(.8, Math.min(1.12, f)); m.li.style.transform = `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px) scale(${m.f.toFixed(3)})`; m.li.style.zIndex = Math.max(0, Math.round(Y)) + (m.kini ? 2000 : 0); };
  const terap = () => { L.style.transform = `translate(${((w - pnl) / 2).toFixed(1)}px,${(h * .56).toFixed(1)}px) rotateX(${K.t.toFixed(2)}deg) scale(${K.k.toFixed(4)}) translate(${(-K.x).toFixed(1)}px,${(-K.y).toFixed(1)}px)`; P.style.setProperty('--g', Math.cos(K.t * Math.PI / 180).toFixed(3)); for (const m of M.values()) tegak(m); clearTimeout(tR); tR = setTimeout(rapi, 140); };
  const jepit = () => { K.k = Math.min(2.6, Math.max(awalK('serena').k * .55, K.k)); K.x = Math.min(LBR.halden.x + LBR.halden.w, Math.max(0, K.x)); K.y = Math.min(1700, Math.max(0, K.y)); };
  function terbang(T, lama = 900) {
    cancelAnimationFrame(an); const A = { ...K }, B = { ...K, ...T }; if (halus || !lama) { Object.assign(K, B); jepit(); terap(); return; } const t0 = performance.now(), jauh = Math.hypot(B.x - A.x, B.y - A.y) / 900;
    const f = n => { const u = Math.min(1, (n - t0) / lama), e = u < .5 ? 4 * u ** 3 : 1 - (2 - 2 * u) ** 3 / 2; K.x = A.x + (B.x - A.x) * e; K.y = A.y + (B.y - A.y) * e; K.t = A.t + (B.t - A.t) * e; K.k = Math.exp(Math.log(A.k) + (Math.log(B.k) - Math.log(A.k)) * e) * (1 - Math.min(.35, jauh * .22) * Math.sin(Math.PI * u)); terap(); if (u < 1) an = requestAnimationFrame(f); }; an = requestAnimationFrame(f);
  }
  const tandaL = l => { ke = l; for (const b of W.querySelectorAll('[data-l]')) b.setAttribute('aria-pressed', String(b.dataset.l === l)); };
  const buka = (l, lama = 1300) => { tandaL(l); terbang(awalK(l), lama); };
  const zum = f => { const k = Math.min(2.6, Math.max(awalK('serena').k * .55, K.k * f)); terbang({ k }, 320); };
  /* seret untuk menggeser, cubit untuk memperbesar. Di HP seretan tegak tetap menggulir halaman */
  { const T = new Map(); let d0 = 0, g = 0; V.addEventListener('pointerdown', e => { if (e.button) return; T.set(e.pointerId, [e.clientX, e.clientY]); cancelAnimationFrame(an); g = 0; if (T.size === 2) { const [a, b] = [...T.values()]; d0 = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
    addEventListener('pointermove', e => { const p = T.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; g += Math.abs(dx) + Math.abs(dy); T.set(e.pointerId, [e.clientX, e.clientY]); if (g < 5) return; V.classList.add('srt'); const b = T.size; K.x -= dx / K.k / b; K.y -= dy / K.k / Math.cos(K.t * Math.PI / 180) / b; if (b === 2 && d0) { const [m, n] = [...T.values()], d = Math.hypot(m[0] - n[0], m[1] - n[1]); K.k *= d / d0; d0 = d; } jepit(); terap(); const l = K.x > 1440 ? 'halden' : 'serena'; if (l !== ke) tandaL(l); });
    const lps = e => { if (T.delete(e.pointerId) && !T.size) setTimeout(() => V.classList.remove('srt')); }; for (const n of ['pointerup', 'pointercancel']) addEventListener(n, lps); V.addEventListener('click', e => { if (g >= 5) { e.stopPropagation(); e.preventDefault(); } }, true); }
  V.addEventListener('wheel', e => { if (!e.ctrlKey) return; e.preventDefault(); cancelAnimationFrame(an); K.k *= Math.exp(-e.deltaY * .004); jepit(); terap(); }, { passive: false });
  for (const b of W.querySelectorAll('[data-l]')) b.addEventListener('click', () => buka(b.dataset.l)); for (const b of W.querySelectorAll('[data-z]')) b.addEventListener('click', () => zum(+b.dataset.z > 0 ? 1.5 : 1 / 1.5));

  /* ---------- perisai pemain ---------- */
  /* pemain yang pindah tempat meluncur ke letak barunya */
  const jalan = (m, x, y) => { cancelAnimationFrame(m.an); if (m.x == null || halus || Math.hypot(m.x - x, m.y - y) < 1) { m.x = x; m.y = y; tegak(m); return; } const a = m.x, b = m.y, t0 = performance.now(), f = n => { const u = Math.min(1, (n - t0) / 1400), e = 1 - (1 - u) ** 3; m.x = a + (x - a) * e; m.y = b + (y - b) * e; tegak(m); if (u < 1) m.an = requestAnimationFrame(f); }; m.an = requestAnimationFrame(f); };
  /* A: [{ q, kini, nama, perisai() }], yang paling baru di depan. Perisai yang bertumpuk digeser sedikit supaya semuanya terlihat */
  function isi(A) {
    /* waktu ramai hanya yang sedang main yang digambar, dan perisainya lebih kecil */
    const rm = A.filter(a => a.kini).length > 8, kA = awalK().k, hp = w <= 820, lx = (rm ? hp ? 28 : 38 : 44) / kA, ly = (rm ? hp ? 25 : 34 : 42) / kA / .64; P.classList.toggle('ramai', rm); if (rm) A = A.filter(a => a.kini);
    const T = A.map(a => ({ ...a, ...letak(a.q) })); for (const a of T) { a.ax = a.x; a.ay = a.y; }
    for (let i = 0; i < 60; i++) for (let p = 0; p < T.length; p++) for (let r = 0; r < p; r++) { const a = T[p], b = T[r]; if (a.l !== b.l) continue; const s = a.l === 'halden' ? 1.5 : 1; let dx = (a.x - b.x) / lx / s, dy = (a.y - b.y) / ly / s, d = Math.hypot(dx, dy); if (d >= 1) continue; if (d < .01) { dx = Math.cos(acak(a.q.id)) || 1; dy = Math.sin(acak(a.q.id)); d = 1e-3 + Math.hypot(dx, dy); } const f = (1 - Math.min(1, d)) * .5 / d; a.x += dx * f * lx * s; a.y += dy * f * ly * s; b.x -= dx * f * lx * s; b.y -= dy * f * ly * s; }
    const ada = new Set(); T.forEach((a, i) => {
      ada.add(a.q.id); let m = M.get(a.q.id); if (!m) { const b = E('button', { type: 'button', class: 'pn' }), li = E('li', {}, b); m = { li, b }; M.set(a.q.id, m); P.append(li); for (const [n, v] of [['pointerenter', 1], ['focus', 1], ['pointerleave', 0], ['blur', 0]]) b.addEventListener(n, () => sorot(a.q.id, v)); b.addEventListener('click', () => pilih(m.q)); if (!mulai) li.style.setProperty('--tunda', 900 + i * 45 + 'ms'); }
      m.q = a.q; m.l = a.l; m.kini = a.kini; m.li.className = a.kini ? 'kini tl' : ''; jalan(m, a.x, a.y); m.b.setAttribute('aria-label', `${a.nama}, ${a.kini ? 'sedang main' : 'terakhir'} di ${namaTempat(a.q.tempat) || 'Kota Serena'}`); m.b.replaceChildren(a.perisai(), E('span', { class: 'nmP', teks: a.nama }));
    });
    clearTimeout(tR); tR = setTimeout(rapi, 1600); for (const [u, m] of M) if (!ada.has(u)) { m.li.remove(); M.delete(u); }
    if (!mulai) { mulai = 1; ukur(); const B = awalK(); Object.assign(K, { ...B, k: B.k * .62, t: 12, y: B.y + 120 }); terap(); terbang(B, 2100); }
  }
  const tunjuk = (u, v) => { const m = M.get(u); if (!m) return; m.li.classList.toggle('pl', !!v); if (!v) return; const r = m.b.getBoundingClientRect(), R = V.getBoundingClientRect(); if (r.left < R.left + 20 || r.right > R.right - pnl - 20 || r.top < R.top + 8 || r.bottom > R.bottom - 30) { tandaL(m.l); terbang({ ...awalK(m.l), x: m.x, y: m.y }, 800); } };
  new ResizeObserver(() => { if (!V.clientWidth) return; const a = w; ukur(); if (mulai && a !== w) Object.assign(K, awalK(ke)); terap(); }).observe(V); ukur(); terap();
  return { isi, tunjuk, buka };
}
/* potongan peta untuk kepala panel rincian: tempat pemainnya di tengah, kecuali di tepi lembar petanya */
export function potongan(q, perisai) {
  const p = letak(q), B = LBR[p.l], s = p.l === 'serena' ? 1.5 : 1, X = (p.x - B.x) * s, Y = (p.y - B.y) * s, e = E('div', { class: 'ptg', 'aria-hidden': 'true' }, perisai), gs = (n, l, t) => `clamp(100% - ${(l * s).toFixed()}px,${t}% - ${n.toFixed()}px,0px)`, bg = (n, l, t) => `clamp(100%,${t}% + ${(l * s * t / 100 - n).toFixed()}px,0px)`;
  Object.assign(e.style, { backgroundImage: `linear-gradient(0deg,#1a1511 0,#1a1511d0 22%,#1a151100 58%),url(${p.l === 'serena' ? '../gambar/peta.webp' : '../main/gambar/peta-jalan.webp'})`, backgroundSize: `auto,${B.w * s}px ${B.h * s}px`, backgroundPosition: `0 0,${bg(X, B.w, 50)} ${bg(Y, B.h, 56)}` });
  perisai.style.left = `calc(${X.toFixed()}px + ${gs(X, B.w, 50)})`; perisai.style.top = `calc(${Y.toFixed()}px + ${gs(Y, B.h, 56)})`; return e;
}
