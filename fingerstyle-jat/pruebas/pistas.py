# Hace canciones de varias pistas y prueba la mesa en el navegador: python3 pruebas/pistas.py CARPETA [archivos…]
import sys,os,random,asyncio,http.server,threading,functools
def vl(n):
    b=[n&127];n>>=7
    while n:b.insert(0,n&127|128);n>>=7
    return bytes(b)
def midi(ruta,pistas,bpm=100,num=4):
    T=[b'\x00\xff\x58\x04'+bytes([num,2,24,8])+b'\x00\xff\x51\x03'+int(6e7/bpm).to_bytes(3,'big')+b'\x00\xff\x2f\x00']
    for ch,(nom,prog,ns) in enumerate(pistas):
        ch=9 if prog<0 else ch if ch<9 else ch+1;ev=[]
        for t,d,m,v in ns:ev+=[(t,1,bytes([144|ch,m,v])),(t+d,0,bytes([128|ch,m,0]))]
        ev.sort(key=lambda e:(e[0],e[1]));q=nom.encode();o=b'\x00\xff\x03'+vl(len(q))+q+b'\x00'+bytes([192|ch,max(0,prog)]);a=0
        for t,_,b in ev:o+=vl(t-a)+b;a=t
        T.append(o+b'\x00\xff\x2f\x00')
    open(ruta,'wb').write(b'MThd'+(6).to_bytes(4,'big')+b'\x00\x01'+len(T).to_bytes(2,'big')+(480).to_bytes(2,'big')+b''.join(b'MTrk'+len(t).to_bytes(4,'big')+t for t in T))
def cancion(n):  # la menor, sol, fa, mi
    A=[(57,60,64),(55,59,62),(53,57,60),(52,56,59)];E=[69,71,72,74,76,77,79,81];r=random.Random(n);voz=[];pia=[];baj=[];cu=[];bat=[]
    for c in range(24):
        t=c*1920;a=A[c%4]
        if c%6<5:
            for k in range(4):voz.append((t+k*480,440,r.choice(E),95))
        for k in range(4):pia+=[(t+k*480,460,m,70) for m in a]+([(t+k*480,460,a[0]-24,75)] if k%2==0 else [])
        baj+=[(t,900,a[0]-24,90),(t+960,900,a[0]-17,85)];cu+=[(t,1900,m+12,60) for m in a];bat+=[(t+k*240,60,42 if k%2 else 36,80) for k in range(8)]
    return {'dos':[('Alto',65,voz),('Piano',0,pia)],'banda':[('Flauta',73,voz),('Piano',0,pia),('Bajo',33,baj),('Cuerdas',48,cu),('Bateria',-1,bat),('Flauta copia',73,voz)],
      'densa':[(f'Teclado {i}',i*7,[(t*60,55,r.randint(28,96),r.randint(20,120)) for t in range(3000) for _ in range(2)]) for i in range(12)]}[('dos','banda','densa')[n]]
def conguitarra(ruta,L,pat):  # guitarra que rasguea siempre igual, también debajo de la voz
    A=[(57,60,64),(55,59,62),(53,57,60),(52,56,59)];r=random.Random(4);v=[];g=[];b=[]
    for c in range(32):
        t=c*L;a=A[c%4]
        if 4<=c%16<14:v+=[(t+k*480,450,r.choice([69,71,72,74,76]),95) for k in range(L//480)]
        for u in pat:g+=[(t+u+j*4,200,m,85) for j,m in enumerate((a[0]-12,a[0],a[1],a[2],a[0]+12))]
        b.append((t,900,a[0]-24,90))
    midi(ruta,[('Voz',53,v),('Guitarra acustica',25,g),('Bajo',33,b)],104,L//480)
out=sys.argv[1];os.makedirs(out,exist_ok=True);F=[]
for i,n in enumerate(('dos','banda','densa')):F.append(f'{out}/{n}.mid');midi(F[-1],cancion(i))
for n,L,q in(('rasgueo',1920,[0,360,720,960,1320,1680]),('vals',1440,[0,480,720,960,1200])):F.append(f'{out}/{n}.mid');conguitarra(F[-1],L,q)
F+=sys.argv[2:]
if os.environ.get('SOLO_ARCHIVOS'):sys.exit()
from playwright.async_api import async_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
H.extensions_map['.js']='text/javascript'
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8766),functools.partial(H,directory=R));threading.Thread(target=srv.serve_forever,daemon=True).start()
mal=[]
def ok(c,t):
    print('OK ' if c else 'MAL',t)
    if not c:mal.append(t)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
        for n,(w,h) in {'vertical':(393,873),'chico':(360,600),'acostado':(851,393),'compu':(1366,768)}.items():
            c=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,accept_downloads=True);q=await c.new_page();er=[];J=q.evaluate
            q.on('pageerror',lambda e:er.append(str(e)));q.on('console',lambda m:m.type=='error' and er.append(m.text))
            foto=lambda x:q.screenshot(path=f'{out}/{n}-{x}.png')
            # lo que de verdad sale por el altavoz
            nivel=lambda:J('''async()=>{const {ctx,sal}=FSJ.salida(),a=ctx.createAnalyser(),d=new Float32Array(2048);sal.connect(a);let m=0;for(let i=0;i<14;i++){await new Promise(r=>setTimeout(r,60));a.getFloatTimeDomainData(d);for(const x of d)m=Math.max(m,Math.abs(x))}sal.disconnect(a);return m}''')
            await q.goto('http://127.0.0.1:8766/index.html');await q.wait_for_timeout(400);ok(not await q.is_visible('#bPistas'),n+': sin varias pistas no sale el botón')
            await q.set_input_files('#archivo',F[0]);await q.wait_for_selector('#bPistas:visible');await q.wait_for_timeout(300);await foto('0')
            await q.click('#bPistas');await q.wait_for_selector('.pista');ok(len(await q.query_selector_all('.pista'))==2,n+': dos pistas');await foto('1')
            ok(await J("document.querySelector('#hojaInf').scrollWidth<=document.querySelector('#hojaInf').clientWidth"),n+': nada se sale de la pantalla')
            await q.click('#mOir');await q.wait_for_function('FSJ.motor.on');await q.wait_for_timeout(900);todo=await nivel();ok(todo>.01,f'{n}: suenan todas {todo:.3f}')
            await q.click('[data-a=mMudo][data-i="0"]');await q.click('[data-a=mMudo][data-i="1"]');await q.wait_for_timeout(700);z=await nivel();ok(z<todo*.16,f'{n}: calladas las dos, silencio {z:.4f}')
            await q.click('[data-a=mMudo][data-i="0"]');await q.wait_for_timeout(900);z=await nivel();ok(z>.01,f'{n}: vuelve una {z:.3f}');await foto('2')
            await J("(()=>{const r=document.querySelector('[data-vol=\"0\"]');r.value=20;r.dispatchEvent(new Event('input',{bubbles:true}));r.dispatchEvent(new Event('change',{bubbles:true}))})()");await q.wait_for_timeout(900);y=await nivel();ok(y<z*.55 and await J("JSON.parse(localStorage['fsj-mesa-'+FSJ.S.id]).vol[0]")==.2,f'{n}: baja el volumen {z:.3f} a {y:.3f} y se guarda')
            await J("(()=>{const r=document.querySelector('[data-vol=\"0\"]');r.value=100;r.dispatchEvent(new Event('input',{bubbles:true}));r.dispatchEvent(new Event('change',{bubbles:true}))})()")
            await q.click('[data-a=mSola][data-i="1"]');await q.wait_for_timeout(700);ok('Piano' in await q.inner_text('#mOir') and await nivel()>.01,n+': Piano sola suena aunque estaba callada')
            await q.click('#mOir');ok(not await J('FSJ.motor.on'),n+': se detiene');await q.click('[data-a=mMudo][data-i="1"]')
            await q.click('[data-a=mMini][data-i="0"]');await q.wait_for_function('FSJ.motor.on');x=await J('FSJ.motor.ahora()/FSJ.S.m.fin');ok(.45<x<.56,f'{n}: toca desde donde pongo el dedo {x:.2f}')
            await q.click('[data-a=mOcultar][data-i="1"]');ok(len(await q.query_selector_all('.pista'))==1,n+': oculta');await q.click('[data-a=mVer]');ok(len(await q.query_selector_all('.pista'))==2,n+': vuelve a mostrarse')
            await q.click('[data-a=mJuntas]');await q.wait_for_timeout(300);await q.click('#bTocar');await q.wait_for_function('FSJ.motor.on');await q.wait_for_timeout(5200);await foto('3-juntas');ok(await nivel()>.01,n+': juntas suenan')
            await q.click('.voz >> nth=0');await q.click('.voz >> nth=1');await q.wait_for_timeout(700);z=await nivel();ok(z<.01,f'{n}: juntas, calladas las dos {z:.4f}');await q.click('.voz >> nth=0');await q.click('.voz >> nth=1');await q.click('#bTocar');await q.click('#bSig')
            tapa=await J("[...document.querySelectorAll('body>header button,body>section button,nav button')].filter(b=>{const r=b.getBoundingClientRect(),e=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return r.width&&!b.disabled&&!(b===e||b.contains(e))}).map(b=>b.id||b.dataset.v||b.dataset.j)");ok(not tapa,f'{n}: botones a la vista {tapa}')
            await q.click('#bPistas');await q.click('#hCerrar');await q.wait_for_timeout(200);ok(await J('!!FSJ.S.juntas'),n+': al cerrar vuelve a las juntas')
            await q.click('#bPistas');await q.click('[data-a=mFinal]');await q.wait_for_timeout(150);await foto('4-nivel');await q.click('.n[data-a=mNivel][data-i="3"]');await q.wait_for_timeout(500);await foto('5-final')
            ok(await J("FSJ.S.op[0].p.final&&FSJ.S.cual===0&&!FSJ.S.juntas"),n+': pista final abierta');await q.click('#bTocar');await q.wait_for_function('FSJ.motor.on');await q.wait_for_timeout(3600);ok(await nivel()>.01,n+': la final suena');await foto('6-final');await q.click('#bTocar');await q.evaluate("document.getElementById('aviso').hidePopover()")
            tapa=await J("[...document.querySelectorAll('body>header button,body>section button,nav button')].filter(b=>{const r=b.getBoundingClientRect(),e=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return r.width&&!b.disabled&&!(b===e||b.contains(e))}).map(b=>b.id||b.dataset.v)");ok(not tapa,f'{n}: botones a la vista {tapa}')
            nf=await J('FSJ.S.r.notas.length');await q.reload();await q.wait_for_timeout(1200);ok(await J('FSJ.S.op[0].p.final&&FSJ.S.r.notas.length')==nf,n+': al volver a abrir sigue ahí')
            if n=='vertical':
                await q.click('#bCanciones')
                async with q.expect_download() as d:await q.click('[data-a=resp]')
                await (await d.value).save_as(out+'/r.json');await J("localStorage.clear()");await J("new Promise(r=>{const x=indexedDB.deleteDatabase('fingerstyle-jat');x.onsuccess=x.onerror=x.onblocked=r})");await q.goto('about:blank');await q.goto('http://127.0.0.1:8766/index.html');await q.wait_for_timeout(400)
                await q.click('#bCanciones');await q.set_input_files('#archivoResp',out+'/r.json');await q.wait_for_timeout(500);await q.click('[data-a=abrir]');await q.wait_for_timeout(400);ok(await J('!!FSJ.S.op[0].p.final'),'el respaldo trae la pista final después de borrar todo')
                for f in F[1:]:
                    await q.set_input_files('#archivo',f);await q.wait_for_timeout(2500);t=await J("(()=>{const t=performance.now();document.getElementById('bPistas').click();return performance.now()-t})()");k=await J("FSJ.S.m&&[FSJ.S.m.ps.length,[...FSJ.S.m.ocultas],FSJ.S.m.melodia,FSJ.S.m.partes.map(p=>p.cabe)]");print(os.path.basename(f),f'{t:.0f} ms',k);await q.wait_for_timeout(200);await foto('a-'+os.path.basename(f))
                    if k:await q.click('#mOir');await q.wait_for_function('FSJ.motor.on',timeout=60000);await q.wait_for_timeout(1500);print('   nivel',await nivel(),'sonidos a la vez',await J('FSJ.motor.vivas.size'));await q.click('#hCerrar');await q.wait_for_timeout(200);ok(not await J('FSJ.motor.on'),'al cerrar se calla')
                    else:await q.keyboard.press('Escape')
                # cerrar mientras carga el sonido: no debe empezar a sonar solo
                await q.reload();await q.wait_for_timeout(800);await q.set_input_files('#archivo',F[0]);await q.wait_for_timeout(500);await J("document.getElementById('bPistas').click();document.getElementById('mOir').click();document.getElementById('hCerrar').click()");await q.wait_for_timeout(5000);ok(not await J('FSJ.motor.on'),'cerrar mientras carga: no suena solo')
            ok(not er,f'{n}: sin errores {er}');await c.close()
        await b.close()
    print('FALLAS',mal)
asyncio.run(main())
