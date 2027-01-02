// Notif "paling enak mendatar dan layar penuh". Hanya saran: bisa ditutup, tidak menghalangi, dan tidak pernah memutar layar atau masuk layar penuh tanpa tombolnya ditekan.
import { E } from './jendela.js';
const el = document.documentElement, hp = matchMedia('(pointer:coarse)').matches, minta = el.requestFullscreen || el.webkitRequestFullscreen, KN = 'ranLayar'; // di iPhone peramban tidak punya layar penuh, jadi tombolnya tidak ada
const penuh = () => !!(document.fullscreenElement || document.webkitFullscreenElement) || matchMedia('(display-mode:fullscreen)').matches || !hp && innerHeight >= screen.height - 2, tegak = () => hp && innerHeight > innerWidth;
export const pasangGaya = () => { if (pasangGaya.sudah) return; pasangGaya.sudah = 1; const g = E('style', { teks: gaya }); g._wU = g._tU = 1; document.head.append(g); };
const gaya = `
.rnL[hidden]{display:none}.rnB{touch-action:none;user-select:none;-webkit-user-select:none;cursor:grab}
.rnL{position:fixed;z-index:60;right:calc(14px + env(safe-area-inset-right));top:calc(12px + env(safe-area-inset-top));box-sizing:border-box;width:max-content;max-width:min(560px,calc(100vw - 24px));display:flex;align-items:center;gap:4px 14px;padding:9px 12px 9px 18px;border:0 solid transparent;border-image:var(--rn-sapu) 30 150 30 40 fill/20px 46px 20px 24px/8px 20px 8px 12px stretch;background:linear-gradient(#110e0c,#110e0c) 6px 50%/calc(100% - 20px) calc(100% - 12px) no-repeat;color:#efe6d3;font:500 16px/1.3 "Alegreya Sans",system-ui,sans-serif;text-align:left;text-shadow:none}
.rnAdaS .rnL:not(.rnS),.rnAdaU .rnL:not(.rnU):not(.rnS){display:none}.rnL svg{flex:none;width:30px;height:30px}.rnL .br{display:flex;gap:4px;flex:none}.rnL p{flex:0 1 auto;min-width:0;margin:0;max-width:none;color:inherit;font:inherit}
.rnL button{flex:none;min-height:44px;min-width:44px;padding:0 8px;border:0;border-radius:0;background:none;box-shadow:none;color:#c3cedb;font:700 16px/1.15 "Alegreya Sans",system-ui,sans-serif;cursor:pointer;touch-action:manipulation;white-space:nowrap}.rnL button:hover{color:#fff}.rnL :focus-visible{outline:2px solid #c3cedb;outline-offset:1px}
.rnL.dpn{top:auto;bottom:calc(14px + env(safe-area-inset-bottom))}.rnL.jln{left:0;right:0;margin:0 auto;top:calc(62px + env(safe-area-inset-top))}
@media(max-width:560px){.rnL,.rnL.dpn{left:12px;right:12px;bottom:auto;flex-wrap:wrap;width:auto;top:28vh}.rnL.dpn{top:76px}.rnL.jln{left:12px;right:12px;top:112px}.rnL p{flex:1 1 0}.rnL .br{justify-content:flex-end;flex:1 1 100%}.rnB p{flex:1 1 auto}.rnB .br{flex:0 1 auto;margin-left:auto}}`;
/* bisaPenuh: halaman game menawarkan tombol layar penuh; di halaman depan tidak, karena layar penuh berakhir waktu pindah halaman. mulai: fungsi yang menjawab apakah permainan sedang berjalan */
export function notifLayar({ bisaPenuh, mulai = () => false }) {
  let n = null, t = 0; try { if (sessionStorage.getItem(KN + bisaPenuh)) return; } catch { }
  const perlu = () => tegak() || !penuh() && (hp ? !!minta : true), tutup = () => { if (n) { n.remove(); n = null; } clearInterval(t); for (const k of ['resize', 'fullscreenchange', 'webkitfullscreenchange']) removeEventListener(k, cek, true); };
  const usai = () => { try { sessionStorage.setItem(KN + bisaPenuh, 1); } catch { } tutup(); };
  const teks = () => tegak() ? minta ? 'Ranera paling enak dimainkan dengan HP mendatar dan layar penuh.' : 'Ranera paling enak dimainkan dengan HP mendatar.' : 'Ranera paling enak dimainkan dalam layar penuh.';
  const p = E('p'), cek = () => { if (!n) return; if (perlu()) { const s = teks(); if (p.textContent !== s) p.textContent = s; } else usai(); };
  if (!perlu()) return;
  pasangGaya();
  const w = document.createElement('template'); w.innerHTML = '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.6" aria-hidden="true"><rect x="6" y="14" width="36" height="20" rx="3"/><path d="M12 20v-1h3M36 28v1h-3"/></svg>';
  const b = bisaPenuh && minta ? [E('button', { type: 'button', teks: 'Layar penuh', onclick: () => { try { Promise.resolve(minta.call(el, { navigationUI: 'hide' })).then(() => { try { screen.orientation.lock('landscape').catch(() => { }); } catch { } usai(); }, usai); } catch { usai(); } } })] : [];
  n = E('div', { class: 'rnL' + (bisaPenuh ? '' : ' dpn'), role: 'status' }, w.content.firstChild, p, E('div', { class: 'br' }, ...b, E('button', { type: 'button', teks: b.length ? 'Nanti saja' : 'Mengerti', onclick: usai }))); cek();
  for (const k of ['pointerdown', 'pointerup', 'pointermove', 'touchstart', 'touchmove', 'touchend', 'click', 'keydown', 'keyup']) n.addEventListener(k, e => e.stopPropagation(), { passive: true });
  document.body.append(n); for (const k of ['resize', 'fullscreenchange', 'webkitfullscreenchange']) addEventListener(k, cek, true);
  let d = 0; t = setInterval(() => { if (!mulai()) return; n.classList.add('jln'); if (++d > 10) usai(); }, 1000); // selama permainan berjalan, hilang sendiri sesudah 10 detik
}
/* notif bisa digeser */
export function bisaDigeser(n, tutup) { // digeser ke samping atau ke atas lebih dari 70 piksel: ditutup
  let a = null, dx = 0, dy = 0, lewat = 0; const pas = () => { n.style.transform = a || lewat ? `translate(${dx}px,${dy}px)` : ''; n.style.opacity = a ? Math.max(.25, 1 - Math.hypot(dx, dy) / 260) : ''; };
  n.addEventListener('pointerdown', e => { if (e.button) return; a = [e.clientX, e.clientY, e.pointerId]; dx = dy = lewat = 0; n.style.transition = 'none'; });
  n.addEventListener('pointermove', e => { if (!a || e.pointerId !== a[2]) return; dx = e.clientX - a[0]; dy = Math.min(0, e.clientY - a[1]); if (!lewat && Math.hypot(dx, dy) > 8) { lewat = 1; try { n.setPointerCapture(a[2]); } catch { } } if (lewat) pas(); });
  const usai = e => { if (!a) return; const jauh = e.type === 'pointerup' && Math.hypot(dx, dy) > 70; a = null; if (jauh) { tutup(); return; } n.style.transition = 'transform .18s ease-out'; n.style.transform = n.style.opacity = ''; };
  n.addEventListener('pointerup', usai); n.addEventListener('pointercancel', usai);
  n.addEventListener('click', e => { if (lewat) { lewat = 0; e.preventDefault(); e.stopImmediatePropagation(); } }, true); // geseran yang berakhir di tombol bukan tekanan
}
/* baris "Layar penuh" di Pengaturan, bagian Gambar (menu awal dan Jeda). data-s dibaca susunAturan() milik game */
export function aturLayar() {
  const A = document.getElementById('aturP'); if (!A || !minta) return; // iPhone: tidak ada layar penuh di peramban
  const keluar = document.exitFullscreen || document.webkitExitFullscreen, nyala = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  const b = E('button', { type: 'button' }), d = E('div', {}, E('span', { teks: 'Layar penuh' }), b); d.dataset.s = 'gambar';
  const tulis = () => { b.textContent = nyala() ? 'Nyala' : 'Mati'; b.classList.toggle('on', nyala()); b.setAttribute('aria-pressed', nyala()); };
  b.addEventListener('click', () => { try { Promise.resolve(nyala() ? keluar.call(document) : minta.call(el, { navigationUI: 'hide' })).then(() => { if (nyala()) try { screen.orientation.lock('landscape').catch(() => { }); } catch { } }).catch(() => { }); } catch { } });
  for (const k of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(k, tulis); tulis();
  A.querySelector('h3').after(d); // paling atas di bagiannya, supaya terlihat di HP tanpa digulir
}
