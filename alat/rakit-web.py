#!/usr/bin/env python3
"""Merakit web Ranera dari zip game terbaru.
   python3 rakit-web.py <zip game> <folder hasil>   (sekali saja sebelumnya: npm i esbuild firebase di folder ini)
Hasil: situs/ (halaman depan + game di main/) dan ranera-itch.zip (game saja, index.html di akar).
Isi game tidak diubah, kecuali: three.js dibawa sendiri dan Uji Coba disembunyikan dari menu judul."""
import sys,os,re,shutil,subprocess,zipfile,hashlib
Z,H=sys.argv[1:3]  # argumen ketiga 'uji': pakai emulator Firebase di komputer ini
D=os.path.dirname(os.path.abspath(__file__)); S=os.path.join(H,'situs'); M=os.path.join(S,'main')
if os.path.exists(H) and os.listdir(H): sys.exit('Folder hasil harus kosong: '+H)
shutil.copytree(os.path.join(D,'sumber'),S); os.makedirs(M)
V=re.search(r't(\d+)',os.path.basename(Z)) or sys.exit('Nama zip harus memuat nomor versi, misalnya t173'); V=V[1]
with zipfile.ZipFile(Z) as z:
    for n in z.namelist():
        r=n[len('serena/'):]
        if n.endswith('/') or not n.startswith('serena/') or '..' in n: continue
        if r=='index.html' or r.startswith('gambar/'): t=r
        elif r.startswith('audio-jadi/'): t='suara/'+r[11:]
        elif r=='alat/three.min.js': t='three.min.js'
        else: continue
        p=os.path.join(M,t); os.makedirs(os.path.dirname(p),exist_ok=True); open(p,'wb').write(z.read(n))
# zip game tidak memuat semua rekaman cutscene; yang kurang diambil dari suara/ di sebelah berkas ini. Adegan 4.x milik quest yang sudah dicabut
import json; J=json.load(open(os.path.join(M,'suara','suara.json'),encoding='utf-8'))
# suara/tambahan.json: kalimat, letak rekaman, dan efek yang belum ada di suara.json milik zip; kalau zip sudah memuat adegannya, yang dari zip yang dipakai
X=json.load(open(os.path.join(D,'suara','tambahan.json'),encoding='utf-8')); ada={k[0] for k in J['kalimat']}
J['kalimat']+=[k for k in X['kalimat'] if k[0] not in ada]; J['musik']+=[n for n in X['musik'] if n not in J['musik']]
json.dump(J,open(os.path.join(M,'suara','suara.json'),'w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
for n in sorted({'v-'+k[0] for k in J['kalimat'] if not k[0].startswith('4.')}|set(J['musik'])):
    q=os.path.join(M,'suara',n+'.mp3'); a=os.path.join(D,'suara',n+'.mp3')
    if not os.path.exists(q): shutil.copy(a,q) if os.path.exists(a) else sys.exit('Rekaman suara tidak ditemukan: '+n)
p=os.path.join(M,'index.html'); t=open(p,encoding='utf-8').read()
def ganti(a,b):
    global t
    if t.count(a)!=1: sys.exit(f'Game berubah, "{a[:60]}" ditemukan {t.count(a)} kali; sesuaikan rakit-web.py')
    t=t.replace(a,b)
ganti('https://cdn.jsdelivr.net/npm/three@0.158.0/build/three.min.js','three.min.js')
# posisi mendatar hanya disarankan (notif di awan/layar.js), jadi game tidak berhenti di sana
ganti('potret = innerHeight > innerWidth * 1.05','potret = false')
# asal koin yang lebih rinci untuk halaman admin (awan/rinci.js): sebutan ketiga di koin() tidak terlihat oleh pemain
ganti('function koin(d, t) {','function koin(d, t, r) {'); ganti('catatKn(TAS.koin - k0, t);','catatKn(TAS.koin - k0, t, r);')
for a,b in [
    ("const dpt = [n + ' koin']; koin(n, 'Jarahan'","M.hidup ? 'Menggeledah orang pingsan' : 'Menjarah mayat'"),
    ("if (d > 0 && lvD('serakah') > 2) koin(Math.ceil(d * .5), 'Copet dan rampok'","M.hidup ? 'Menggeledah orang pingsan' : 'Menjarah mayat'"),
    ("koin(n * (TAS.pakai.jm === 'saku' ? 2 : 1), 'Jarahan'","M.hidup ? 'Menggeledah orang pingsan' : 'Menjarah mayat'"),
    ("k = Math.round(rnd(60, 95)) + (p ? 60 : 0); tunda(900, () => { koin(k, 'Jarahan'","'Mengusir Grukk dari tambang'"),
    ("const k = irnd_(140, 180); tunda(900, () => { koin(k, 'Jarahan'","'Mengalahkan Grukk'"),
    ("const k = Math.floor(rnd(2, 7)), r = Math.random(); koin(k, 'Jarahan'","'Mengalahkan goblin'"),
    ("if (k) { koin(k, 'Jarahan'","'Mengalahkan ' + ({ goblin: 'goblin', pemimpin: 'goblin', skeleton: 'kerangka', troll: 'troll', ingram: 'Ingram' }[kcMb(m)] || 'perampok')"),
    ("koin(irnd_(45, 80), 'Jarahan'","'Mengalahkan cacing gurun'"),
    ("3.6); koin(k, 'Jarahan'","'Bagian dari perampokan Halden'"),
    ("'daging', 'wolK'].filter(b => BRG[b] && muatB(b))); koin(k, 'Jarahan'","'Menjarah rumah di Halden'"),
    ("koin(n, 'Copet dan rampok'); xpD('licik', 5, 'copet', 60)","'Mencopet'"),
    ("koin(n, 'Copet dan rampok'); xpD('kejam', 3, 'peras', 10)","'Memeras warga'"),
    ("koin(n, 'Copet dan rampok'); bunyiK('koin', 1, .8); catatNt(`${n} koin jatuh","'Koin jatuh waktu berkelahi'"),
    ("if (n && pl.hidup) { ubahD(m, -n); koin(n, 'Copet dan rampok'","'Merampok warga'")]:
    i=a.rindex("'Jarahan'" if "'Jarahan'" in a else "'Copet dan rampok'"); i=a.index("'",i+1)+1; ganti(a,a[:i]+', '+b+a[i:])
# tombol Uji Coba di menu judul hanya untuk pembuat game
i=t.rindex('</body>'); t=t[:i]+'''<script>for(const b of document.querySelectorAll('#judul button'))if(b.innerText.trim()==='Uji Coba'||b.textContent.trim()==='Uji Coba')b.remove();</script>\n'''+t[i:]
open(p,'w',encoding='utf-8').write(t)
subprocess.run(['node',os.path.join(D,'rapat.mjs'),p],check=True)
if 'Fadli' in open(p,encoding='utf-8').read(): sys.exit('Catatan kerja masih ada di index.html game')
# halaman selalu diperiksa ulang, supaya pemain langsung dapat versi baru; suara dan gambar juga diperiksa karena namanya tetap
open(os.path.join(S,'_headers'),'w').write('/*\n  Cache-Control: public, max-age=0, must-revalidate\n  X-Content-Type-Options: nosniff\n')
F=[os.path.join(a,f) for a,_,b in os.walk(S) for f in b]; B=max(F,key=os.path.getsize)
assert os.path.getsize(B)<25*2**20,'Batas Cloudflare 25 MiB per berkas terlewati: '+B
with zipfile.ZipFile(os.path.join(H,'ranera-itch.zip'),'w',zipfile.ZIP_DEFLATED) as o:
    for a,_,b in os.walk(M):
        for f in b: q=os.path.join(a,f); o.write(q,os.path.relpath(q,M))
# lapisan web (akun, simpanan online, lama main, saran) hanya untuk situs, tidak untuk zip itch
t=open(p,encoding='utf-8').read(); i=t.rindex('</body>'); open(p,'w',encoding='utf-8').write(t[:i]+'<script type="module" src="../awan/game.js"></script>\n'+t[i:])
subprocess.run(['node',os.path.join(D,'awan','bundel.mjs'),S,V]+(['uji'] if 'uji' in sys.argv[3:] else []),check=True)
# tiap halaman tahu versinya sendiri (sidik isi situs) dan menampilkan notif kalau versi.json sudah berbeda. "v" jangan diubah: tab lama memuat ulang sendiri kalau nilainya lain (lihat segar.js)
h=hashlib.sha256()
for q in sorted(os.path.join(a,f) for a,_,b in os.walk(S) for f in b): h.update(os.path.relpath(q,S).encode()+open(q,'rb').read())
h.update(open(os.path.join(D,'segar.js'),'rb').read()); W=h.hexdigest()[:12]; open(os.path.join(S,'versi.json'),'w').write(json.dumps({'v':'c2c50e0bd30b','b':W,**({'p':json.load(open(q,encoding='utf-8'))} if os.path.exists(q:=os.path.join(D,'pengumuman.json')) else {})},ensure_ascii=False))  # p: pengumuman.json, ditampilkan sekali ke pemain; hapus berkasnya kalau tidak ada yang diumumkan
for q,a in [('index.html',''),('kredit.html',''),('privasi.html',''),('admin/index.html','../'),('main/index.html','../')]:
    q=os.path.join(S,q); t=open(q,encoding='utf-8').read(); g=open(os.path.join(D,'segar.js'),encoding='utf-8').read().replace('__V__',W).replace('__A__',a)
    t,c=re.subn(r'(<meta charset=[^>]+>)',lambda m:m[1]+'<script>'+g+'</script>',t,count=1,flags=re.I); assert c==1,q
    if q.endswith(('situs/index.html','main/index.html')): t,c=re.subn(r'</title>',lambda m:'</title>\n'+open(os.path.join(D,'kepala.html'),encoding='utf-8').read().strip().replace('__A__',a),t,count=1); assert c==1,q  # manifest dan ikon aplikasi
    t=re.sub(r'(awan/(?:depan|admin|game)\.js)"',r'\1?v='+W+'"',t); open(q,'w',encoding='utf-8').write(t)
print(len(F),'berkas,',round(sum(map(os.path.getsize,F))/1e6,1),'MB, terbesar',os.path.relpath(B,S),round(os.path.getsize(B)/1e6,1),'MB')
