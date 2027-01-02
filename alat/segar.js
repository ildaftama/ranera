/* Versi terbaru tanpa memaksa. Hanya sesaat waktu halaman baru dibuka, sebelum disentuh, halaman yang ternyata salinan lama ditukar sendiri. Sesudah itu tidak pernah memuat ulang: cuma memberi tahu awan/baru.js, yang menampilkan notif.
   Yang dibandingkan "b" di versi.json. "v" sengaja dibekukan untuk tab yang dibuka sebelum 2 Jan 2027 sore: kodenya memuat ulang sendiri kalau "v" berubah. __V__ dan __A__ diisi rakit-web.py */
(() => {
  const V = '__V__', A = '__A__', K = 'ranSegar', S = window.__segar = { baru: '', umum: null, muat: async () => { try { await Promise.race([fetch(location.pathname, { cache: 'reload' }), new Promise(r => setTimeout(r, 8000))]); } catch (e) { } location.reload(); } };
  let t = 0, sentuh = 0; for (const k of ['pointerdown', 'touchstart', 'keydown', 'wheel']) addEventListener(k, () => { sentuh = 1; }, { capture: true, passive: true, once: true });
  const awal = () => { let m = 0; try { m = G.mulai; } catch (e) { } return !m && !sentuh && performance.now() < 4000; };
  const cek = async () => {
    if (document.hidden || S.baru || t && Date.now() - t < 3e4) return; t = Date.now();
    try {
      const q = await (await fetch(A + 'versi.json?' + t, { cache: 'no-store' })).json(), v = q.b; S.umum = q.p || null; if (!v) return; if (v === V) { dispatchEvent(new Event('ranumum')); return; }
      const [w, j] = (sessionStorage.getItem(K) || '').split(' '); if (w === v && Date.now() - j < 12e4) return; // baru saja ditukar, server mungkin belum selesai
      if (awal()) { await fetch(location.pathname, { cache: 'reload' }); if (awal()) { sessionStorage.setItem(K, v + ' ' + Date.now()); location.reload(); return; } }
      S.baru = v; dispatchEvent(new Event('ranbaru'));
    } catch (e) { }
  };
  cek(); document.addEventListener('visibilitychange', cek); setInterval(cek, 12e4);
})();
