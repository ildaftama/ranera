/* Selalu versi terbaru: membandingkan versi halaman ini dengan versi.json, lalu memuat ulang kalau berbeda.
   Tidak pernah memuat ulang selagi orang bermain, login, atau menulis saran. __V__ dan __A__ diisi rakit-web.py */
(() => {
  const V = '__V__', A = '__A__', K = 'ranSegar'; let t = 0;
  const sibuk = () => { try { if (G.mulai) return true; } catch (e) { } return !!document.querySelector('dialog[open],.rnJ') || /^Membuka Google/.test((document.querySelector('#akun,.rnM button:last-child') || {}).textContent || '') || /^(INPUT|TEXTAREA)$/.test((document.activeElement || {}).tagName || ''); };
  const cek = async () => {
    if (document.hidden || sibuk() || Date.now() - t < 3e4) return; t = Date.now();
    try {
      const v = (await (await fetch(A + 'versi.json?' + t, { cache: 'no-store' })).json()).v; if (!v || v === V) return;
      const [w, j] = (sessionStorage.getItem(K) || '').split(' '); if (w === v && Date.now() - j < 12e4) return; // baru saja dicoba
      await fetch(location.pathname, { cache: 'reload' }); if (sibuk()) return; sessionStorage.setItem(K, v + ' ' + Date.now()); location.reload();
    } catch (e) { }
  };
  cek(); document.addEventListener('visibilitychange', cek); addEventListener('pageshow', cek); setInterval(cek, 12e4);
})();
