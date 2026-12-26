# Prueba en navegador: python3 pruebas/pantalla.py CARPETA_FOTOS [archivos…]
import sys,asyncio,http.server,threading,functools,os
from playwright.async_api import async_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));out=sys.argv[1];os.makedirs(out,exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
H.extensions_map['.js']='text/javascript'
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8765),functools.partial(H,directory=R));threading.Thread(target=srv.serve_forever,daemon=True).start()
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required']);er=[]
        for n,(w,h) in {'icono':(512,512)}.items():
            for z in(512,192):
                q=await b.new_page(viewport={'width':z,'height':z});await q.set_content(f'<body style="margin:0"><img src="http://127.0.0.1:8765/icono.svg" width={z}>');await q.wait_for_timeout(300);await q.screenshot(path=f'{R}/icono-{z}.png',omit_background=True)
        for n,(w,h,d) in {'vertical':(393,740,2),'chico':(360,600,2),'acostado':(851,360,2),'compu':(1366,768,1)}.items():
            c=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=d,accept_downloads=True);q=await c.new_page()
            q.on('pageerror',lambda e,n=n:er.append((n,str(e))));q.on('console',lambda m,n=n:m.type=='error' and er.append((n,m.text)))
            await q.goto('http://127.0.0.1:8765/index.html');await q.wait_for_timeout(500);await q.screenshot(path=f'{out}/{n}-1.png')
            await q.click('#bTocar');await q.wait_for_function('FSJ.motor.on');await q.wait_for_timeout(5200)
            a=await q.evaluate('FSJ.motor.ahora()');await q.screenshot(path=f'{out}/{n}-2.png');print(n,'pos',a)
            await q.click('#bTocar');await q.click('#bSig');await q.wait_for_timeout(300);await q.screenshot(path=f'{out}/{n}-3.png')
            print(n,'desborde',await q.evaluate('[document.documentElement.scrollWidth-innerWidth,document.documentElement.scrollHeight-innerHeight]'),await q.evaluate("[...document.querySelectorAll('body>header button,body>section button,nav button')].filter(b=>{const r=b.getBoundingClientRect(),e=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return !b.disabled&&!(b===e||b.contains(e))}).map(b=>b.id||b.dataset.v)"))
            await q.click('#bHoja');await q.wait_for_timeout(200);await q.screenshot(path=f'{out}/{n}-4.png');await q.click('#bHoja')
            if n in('vertical','acostado'):
                for i in('bCanciones','bAnalisis','bRepetir','bSonido','bAyuda'):
                    await q.click('#'+i);await q.wait_for_timeout(250);await q.screenshot(path=f'{out}/{n}-{i}.png');await q.click('#hCerrar')
            if n=='vertical':
                await q.click('#bCanciones');await q.click('[data-i=demo-rumba]');await q.click('#bTocar');await q.wait_for_timeout(4800);await q.screenshot(path=f'{out}/rumba.png');await q.click('#bTocar')
                await q.click('#bAnalisis');await q.wait_for_timeout(200);await q.screenshot(path=f'{out}/rumba-an.png');await q.click('[data-a=duro]');await q.wait_for_timeout(600);print('bucle',await q.evaluate('[FSJ.motor.bucle,FSJ.motor.vel,FSJ.motor.on]'));await q.click('#bTocar')
                for f in sys.argv[2:]:
                    await q.set_input_files('#archivo',f);await q.wait_for_timeout(1500);m=await q.inner_text('#aviso') if await q.is_visible('#aviso') else '';print(os.path.basename(f),'|',m,'|',await q.inner_text('#titulo'),await q.inner_text('#datos'));await q.wait_for_timeout(200);await q.screenshot(path=f'{out}/a-{os.path.basename(f)}.png')
                await q.click('#bCanciones')
                async with q.expect_download() as dl: await q.click('[data-a=resp]')
                z=await dl.value;await z.save_as(out+'/r.json');k=len(await q.query_selector_all('[data-a=abrir]'))
                while await q.query_selector('[data-a=borrar]'):
                    await q.click('[data-a=borrar]');await q.click('[data-a=borrar]');await q.wait_for_timeout(150)
                await q.set_input_files('#archivoResp',out+'/r.json');await q.wait_for_timeout(600);print('respaldo',z.suggested_filename,k,'→',len(await q.query_selector_all('[data-a=abrir]')))
                await q.reload();await q.wait_for_timeout(900);print('al volver:',await q.inner_text('#titulo'))
        print('ERRORES',er);await b.close()
asyncio.run(main())
