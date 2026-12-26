# Sube una grabación a la aplicación en un navegador real, espera a que la separe y guarda el resultado: grabacion.py MP3 SALIDA.json FOTO.png
import sys,asyncio,http.server,threading,functools,os,json,time
from playwright.async_api import async_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
H.extensions_map.update({'.js':'text/javascript','.mjs':'text/javascript','.wasm':'application/wasm'})
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=R));threading.Thread(target=srv.serve_forever,daemon=True).start()
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required']);c=await b.new_context(viewport={'width':393,'height':780},device_scale_factor=2,accept_downloads=True);q=await c.new_page();er=[];q.on('pageerror',lambda e:er.append(str(e)))
        await q.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html');t=time.time();await q.set_input_files('#archivo',sys.argv[1]);await q.click('[data-a=separar]')
        while True:
            await q.wait_for_timeout(5000);o=await q.evaluate("[!!FSJ.S.c.oido,document.getElementById('oQue')?.textContent,document.getElementById('oBar')?.value,document.getElementById('aviso').matches(':popover-open')?document.getElementById('aviso').textContent:'']")
            if o[0] or (o[3] and not await q.is_visible('#oBar')): break
        print('minutos',round((time.time()-t)/60,1),o)
        await q.click('#bSonido');await q.wait_for_timeout(200);await q.screenshot(path=sys.argv[3].replace('.png','-s.png'))
        async with q.expect_download() as d: await q.click('[data-a=pasar]')
        await (await d.value).save_as(sys.argv[2]);await q.click('#hCerrar');await q.wait_for_timeout(8500);await q.click('#bTocar');await q.wait_for_timeout(16000);await q.screenshot(path=sys.argv[3]);await q.click('#bTocar');print('errores',er);await b.close()
asyncio.run(main())
