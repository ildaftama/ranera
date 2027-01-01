# Perlu: emulator auth (9099) dan firestore (8085) dengan project demo-ranera, hasil rakitan "uji" disajikan di port 8202, dan ringan.html disalin ke main/
import time
from playwright.sync_api import sync_playwright
U='http://127.0.0.1:8202/main/ringan.html'
salah=0
def T(n,a,b):
    global salah; ok=a==b; salah+=not ok; print('ok  ' if ok else 'SALAH',n,a if ok else f'{a!r} harusnya {b!r}',flush=True)
ISI="""(o)=>{for(const k in o){const[t,hr]=o[k]||[];const tas=JSON.stringify({dn:{hr},koin:5,x:'é'.repeat(50)});const i={hr,jam:'07.00',koin:5,n:'Kebun'};
 const s=o[k]===null?null:k==='O'?JSON.stringify({v:1,r:'nyata',t,i,x:null,n:tas.length})+'\\n'+tas:JSON.stringify(k==='R'?{t,tas,i,x:null}:{v:1,r:'nyata',t,tas,i,x:null,g:''});
 const K=k==='O'||k==='R'?'kotaNyata'+k:'kotaSlot'+k; s?localStorage.setItem(K,s):localStorage.removeItem(K)}}"""
LIHAT="""()=>{const o={};for(const k of ['R','O','1','2','3','4','5','6','C']){const s=localStorage.getItem(k==='O'||k==='R'?'kotaNyata'+k:'kotaSlot'+k);if(s)o[k]=JSON.parse(k==='O'?s.slice(0,s.indexOf('\\n')):s).i.hr}return o}"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);t0=int(time.time()*1000)
    def alat():
        g=b.new_context(viewport={'width':844,'height':390}).new_page();g.on('pageerror',lambda e:print('ERR',str(e)[:300]));g.on('console',lambda m:m.type in('error','warning') and '404' not in m.text and print('  log',m.text[:200]));g.goto(U);g.wait_for_function('!!window.__ran');return g
    masuk=lambda g,m:(g.evaluate(f"void __uji.masukUji('{m}')"),g.wait_for_timeout(1500))
    def ulang(g): g.goto(U);g.wait_for_function('!!window.__ran');g.wait_for_timeout(1300)
    dlg=lambda g:g.evaluate("document.querySelector('.rnJ')?.innerText.replace(/\\n+/g,' | ')")
    naik=lambda g:(g.evaluate('__ran.unggah()'),g.wait_for_timeout(700))
    m=f's{t0}@x.id';A=alat();B=alat()
    A.evaluate(ISI,{'R':[t0,1],'O':[t0+5,2],'1':[t0,1]});masuk(A,m);T('A tetap',A.evaluate(LIHAT),{'R':1,'O':2,'1':1})
    masuk(B,m);T('B kosong menerima',B.evaluate(LIHAT),{'R':1,'O':2,'1':1})
    B.evaluate(ISI,{'O':[t0+10,3],'1':None,'2':[t0+10,9]});naik(B);ulang(A);T('A ikut perubahan B, slot 1 terhapus',A.evaluate(LIHAT),{'R':1,'O':3,'2':9})
    # dua-duanya berubah, pilih akun
    A.evaluate(ISI,{'O':[t0+20,4]});naik(A);B.evaluate(ISI,{'O':[t0+21,7]});naik(B);ulang(B);print('  ',dlg(B));B.screenshot(path='/tmp/lihat/g-tanya.png')
    B.click('.rnJ button:has-text("akun")');B.wait_for_timeout(1500);print('  ',dlg(B));B.click('.rnJ button');B.wait_for_timeout(1800);T('pilih akun, yang kalah di slot 1',B.evaluate(LIHAT),{'R':1,'O':4,'1':7,'2':9})
    ulang(A);T('A dapat slot 1',A.evaluate(LIHAT),{'R':1,'O':4,'1':7,'2':9})
    # dua-duanya berubah, pilih perangkat, semua slot penuh
    A.evaluate(ISI,{'O':[t0+30,10],**{str(i):[t0+30,20+i] for i in range(1,7)}});naik(A);B.evaluate(ISI,{'O':[t0+31,11]});ulang(B);print('  ',dlg(B));B.click('.rnJ button:has-text("di sini")');B.wait_for_timeout(1500);print('  ',dlg(B));B.click('.rnJ button');B.wait_for_timeout(1000)
    X={'R':1,'O':11,**{str(i):20+i for i in range(1,7)},'C':10};T('pilih perangkat, yang kalah di Cadangan',B.evaluate(LIHAT),X);ulang(A);T('A sama dengan B',A.evaluate(LIHAT),X)
    # slot sama berubah di dua sisi waktu penuh
    A.evaluate(ISI,{'3':[t0+40,50]});naik(A);B.evaluate(ISI,{'3':[t0+41,60]});ulang(B);print('  ',dlg(B));B.click('.rnJ button:has-text("akun")');B.wait_for_timeout(1200);X['3']=50;T('slot 3',B.evaluate(LIHAT),X);T('tanpa dialog',dlg(B),None)
    # tombol main menunggu penyamaan
    A.evaluate(ISI,{'O':[t0+50,12]});naik(A);X['O']=12
    B.goto(U);B.wait_for_function('!!window.__ran');B.evaluate("document.querySelector('.mnT button').click()");B.wait_for_timeout(2500);T('B terbaru sebelum main',B.evaluate(LIHAT),X)
    # luring: tidak ada yang hilang
    B.context.set_offline(True);B.evaluate(ISI,{'O':[t0+60,13]});naik(B);B.context.set_offline(False);naik(B);ulang(A);X['O']=13;T('sesudah luring',A.evaluate(LIHAT),X)
    # keluar akun
    B.click('.rnM button:last-child');print('  ',dlg(B));B.click('.rnJ button:has-text("Keluar")');B.wait_for_timeout(300);print('  ',dlg(B));B.click('.rnJ button:has-text("Keluar")');B.wait_for_timeout(2000);T('keluar: kosong',B.evaluate(LIHAT),{});T('tombol',B.inner_text('.rnM button:last-child'),'Masuk dengan Google')
    masuk(B,m);T('masuk lagi',B.evaluate(LIHAT),X)
    # permainan tamu lalu masuk akun lain yang kosong
    b.close();print('salah',salah)
