// Memasang Ranera sebagai aplikasi: tombol "Pasang aplikasi" dan petunjuknya menurut HP atau komputer yang dipakai. Tawaran pemasangan dari peramban ditangkap kepala.html di window.__pasang.
import { auth, google } from './dasar.js';
import { E, jendela } from './jendela.js';
const ua = navigator.userAgent, IOS = /iPhone|iPad|iPod/.test(ua) || /Macintosh/.test(ua) && navigator.maxTouchPoints > 1, ANDROID = /Android/.test(ua), HP = IOS || ANDROID;
const DALAM = /Instagram|FBAN|FBAV|Barcelona|musical_ly|TikTok|BytedanceWebview|Line\/|; wv\)/.test(ua), KP = 'ranApl'; // peramban di dalam aplikasi lain tidak bisa memasang
/* dibuka dari ikon aplikasi: alamat awalnya memakai ?app */
const dariIkon = (() => { try { if (new URLSearchParams(location.search).has('app')) sessionStorage.setItem(KP, 1); return !!sessionStorage.getItem(KP); } catch { return false; } })();
const terpasang = () => dariIkon || navigator.standalone === true || matchMedia('(display-mode:standalone)').matches;
const langkah = (...L) => E('ol', { class: 'lk' }, ...L.map(t => E('li', { teks: t })));
function petunjuk() {
  if (DALAM) return [E('p', { teks: 'Halaman ini sedang terbuka di dalam aplikasi lain, jadi belum bisa dipasang.' }), langkah('Tekan menu titik tiga di pojok layar.', `Pilih "Buka di browser" atau "Buka di ${IOS ? 'Safari' : 'Chrome'}".`, 'Tekan Pasang aplikasi lagi di sana.')];
  if (IOS) return [langkah('Buka ranera.online di Safari.', 'Tekan tombol Bagikan, yaitu kotak dengan panah ke atas. Kalau tidak terlihat, tekan titik tiga dulu.', 'Pilih "Tambah ke Layar Utama", lalu tekan Tambah.'), E('p', { teks: 'Ikon Ranera muncul di layar utama dan bisa kau seret ke halaman mana saja.' }), E('p', { class: 'ct', teks: 'Di iPhone, simpanan aplikasi terpisah dari Safari.' + (google(auth.currentUser) ? ' Masuk lagi dengan Google di aplikasinya supaya simpananmu muncul.' : ' Masuk dengan Google di sini dulu, lalu masuk lagi di aplikasinya supaya simpananmu ikut.') })];
  if (ANDROID) return [langkah(/SamsungBrowser/.test(ua) ? 'Tekan menu tiga garis di bawah layar.' : 'Tekan menu titik tiga di pojok kanan atas browser.', 'Pilih "Tambahkan ke layar utama" atau "Instal aplikasi".', 'Tekan Instal.'), E('p', { teks: 'Ikon Ranera muncul di HP-mu dan bisa kau seret ke halaman mana saja. Simpananmu di browser ini ikut terbawa.' })];
  return [langkah('Buka ranera.online di Chrome atau Edge.', 'Tekan ikon pasang di ujung kanan kolom alamat, atau buka menu lalu pilih pasang halaman sebagai aplikasi.', 'Tekan Instal.')];
}
export function jendelaPasang() {
  const tutup = E('button', { teks: 'Tutup', onclick: () => d.close() }), e = window.__pasang; let d;
  if (!e) { tutup.className = 'ut'; d = jendela('Pasang Ranera', E('p', { teks: `Ranera bisa dibuka langsung dari ikonnya, seperti aplikasi lain di ${HP ? 'HP-mu' : 'komputermu'}.` }), ...petunjuk(), E('div', { class: 'br' }, tutup)); return; }
  const k = E('button', { class: 'ut', teks: 'Pasang sekarang', onclick: async () => {
    k.disabled = true; let h; try { e.prompt(); h = (await e.userChoice).outcome; } catch { } window.__pasang = null; d.close(); // satu tawaran hanya bisa dipakai sekali
    if (h === 'accepted') { const s = jendela('Ranera sedang dipasang', E('p', { teks: HP ? 'Sebentar lagi ikonnya ada di HP-mu. Kalau tidak ada di layar utama, cari Ranera di daftar aplikasi, lalu seret ke halaman yang kau mau.' : 'Sebentar lagi Ranera ada di daftar aplikasi komputermu.' }), E('div', { class: 'br' }, E('button', { class: 'ut', teks: 'Mengerti', onclick: () => s.close() }))); } else if (!h) jendelaPasang();
  } });
  d = jendela('Pasang Ranera', E('p', { teks: `Ranera bisa dibuka langsung dari ikonnya, seperti aplikasi lain di ${HP ? 'HP-mu' : 'komputermu'}.` }), E('p', { teks: `Simpananmu di browser ini ikut terbawa. Game tetap perlu internet.${HP ? ' Sesudah dipasang, ikonnya bisa kau seret ke halaman mana saja.' : ''}` }), E('div', { class: 'br' }, tutup, k));
}
/* tombol disembunyikan kalau Ranera sudah dibuka sebagai aplikasi atau baru saja dipasang */
export function tombolPasang(b) {
  b.hidden = terpasang(); b.addEventListener('click', jendelaPasang); addEventListener('appinstalled', () => { b.hidden = true; window.__pasang = null; });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(e => console.warn('sw', e.message));
}
