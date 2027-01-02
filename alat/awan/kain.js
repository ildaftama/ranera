// Panji biru di menu admin sebagai kain: lipatannya bergerak pelan dan lambang angsanya ikut melengkung. Tanpa WebGL, panji diam dari CSS tetap dipakai.
const FS = `precision highp float;uniform vec2 R;uniform float T,D,C;uniform sampler2D L;
float lp(vec2 p){float a=.25+.75*smoothstep(0.,1.,p.y),x=p.x*6.2832;return a*(.52*sin(x*1.25+sin(p.y*2.3-T*.5)*.8+T*.33+.4)+.27*sin(x*2.6-p.y*2.1+T*.52+1.3)+.13*sin(x*4.6+p.y*3.4-T*.8));}
float hs(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec2 s=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y)/D;float W=C,H=R.y/D;vec2 p=vec2(s.x/W,s.y/H);float h=lp(p),e=.004;float dx=(lp(p+vec2(e,0.))-h)/e,dy=(lp(p+vec2(0.,e))-h)/e;
vec2 q=s+vec2(dx*1.15*p.y+h*1.2,-h*3.*p.y);float kn=W-5.-q.x,bw=H-12.-q.y-30.*(1.-abs(2.*q.x/W-1.));float d=min(kn,bw),a=smoothstep(-.6,.6,d);
float lt=clamp(.62-dx*.052-dy*.01,.0,1.15);vec3 b=mix(vec3(.055,.115,.245),vec3(.19,.335,.60),lt);b+=vec3(.12,.16,.22)*pow(max(0.,lt-.62)*1.9,2.);
b*=.965+.05*hs(floor(s*1.5))+.02*sin(s.x*3.1)*sin(s.y*3.1);
float j=smoothstep(.9,0.,abs(d-9.)-1.1);b=mix(b,vec3(.60,.66,.74)*(.55+.6*lt),j*.62);
vec2 g=vec2((q.x-W*.5)/92.+.5,(q.y-66.)/100.+.5);if(g.x>0.&&g.x<1.&&g.y>0.&&g.y<1.){float m=texture2D(L,g).a;b=mix(b,vec3(.80,.845,.90)*(.5+.72*lt)*(.975+.05*hs(floor(s*1.5))),m);}
float by=(1.-a)*.55*smoothstep(26.,0.,-d)*step(s.x,W+26.);gl_FragColor=vec4(b*a,a+by*(1.-a));}`;
export function kain(W, c, gambar) {
  const g = c.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' }); if (!g) return;
  const buat = (t, s) => { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); return o; }, P = g.createProgram(); g.attachShader(P, buat(g.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}')); g.attachShader(P, buat(g.FRAGMENT_SHADER, FS)); g.linkProgram(P); if (!g.getProgramParameter(P, g.LINK_STATUS)) { console.warn('kain', g.getProgramInfoLog(P)); return; }
  g.useProgram(P); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); const a = g.getAttribLocation(P, 'a'); g.enableVertexAttribArray(a); g.vertexAttribPointer(a, 2, g.FLOAT, false, 0, 0);
  const u = n => g.getUniformLocation(P, n), uR = u('R'), uT = u('T'), uD = u('D'), uC = u('C'), diam = matchMedia('(prefers-reduced-motion:reduce)').matches; let lb = 1, d = 1, t0 = 0, jalan = 0, jeda = 31, halus = 1;
  const ukur = () => { lb = W.clientWidth; d = Math.min(1.5, devicePixelRatio || 1) * halus; c.width = Math.round((lb + 26) * d); c.height = Math.round(W.clientHeight * d); g.viewport(0, 0, c.width, c.height); gambarK(performance.now()); };
  const gambarK = n => { g.uniform2f(uR, c.width, c.height); g.uniform1f(uT, diam ? 2 : n / 1000); g.uniform1f(uD, d); g.uniform1f(uC, lb); g.drawArrays(g.TRIANGLES, 0, 3); };
  /* komputer tanpa kartu grafis menggambar kain ini dengan prosesor: lamanya ditimbang dulu, lalu gerak dan ketajamannya disesuaikan supaya halaman tetap ringan */
  const timbang = () => { const px = new Uint8Array(4), lama = () => { const a = performance.now(); gambarK(a); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); return performance.now() - a; }; lama(); const t = Math.min(lama(), lama()); if (t < 7) return; if (t < 16) jeda = 47; else if (t < 40) { jeda = 62; halus = .75; } else { jeda = 120; halus = .5; } ukur(); };
  /* yang berat di komputer seperti itu sering bukan kainnya melainkan menyusun halamannya: kalau gambar per detiknya rendah, kain dan hiasan yang berkedip dikurangi */
  let nG = 0, tG = 0, lG = 0, sdh = 0; const lambat = n => { if (sdh) return; if (!nG || n - lG > 400) { nG = 0; tG = n; } lG = n; if (++nG === 60) { nG = 0; if ((n - tG) / 59 > 24) { sdh = 1; jeda = Math.max(jeda, 62); document.documentElement.classList.add('ringan'); } } };
  const putar = n => { jalan = 0; if (document.hidden || !c.offsetWidth) return; if (n - t0 > jeda) { t0 = n; gambarK(n); } lambat(n); jalan = requestAnimationFrame(putar); }, mulai = () => { if (!diam && !jalan) jalan = requestAnimationFrame(putar); };
  const i = new Image(); i.onload = () => { const k = document.createElement('canvas'); k.width = k.height = 256; const x = k.getContext('2d'), s = Math.min(256 / i.width, 256 / i.height) || 1, iw = (i.width || 256) * s, ih = (i.height || 256) * s; x.drawImage(i, (256 - iw) / 2, (256 - ih) / 2, iw, ih); g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, k); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
    W.classList.add('kain'); ukur(); let tb = 0; /* menunya masih tersembunyi waktu akun diperiksa, jadi geraknya dimulai (lagi) begitu ukurannya ada */ new ResizeObserver(() => { ukur(); if (lb && !tb) { tb = 1; timbang(); } mulai(); }).observe(W); mulai(); document.addEventListener('visibilitychange', mulai); addEventListener('resize', mulai); }; i.src = gambar;
  c.addEventListener('webglcontextlost', () => W.classList.remove('kain'));
}
