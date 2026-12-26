# Graba la versión de guitarra de un archivo: grabar.py ARCHIVO SALIDA.wav [segundo_fin]
import sys,asyncio,http.server,threading,functools,os,base64,numpy as np,wave
from playwright.async_api import async_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
H.extensions_map.update({'.js':'text/javascript','.mjs':'text/javascript','.wasm':'application/wasm'})
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=R));threading.Thread(target=srv.serve_forever,daemon=True).start()
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required']);q=await b.new_page();q.set_default_timeout(500000);q.on('pageerror',lambda e:print('ERROR',e));await q.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html');await q.set_input_files('#archivo',sys.argv[1]);await q.wait_for_timeout(2500);print(await q.inner_text('#titulo'))
        r=await q.evaluate('''async s=>{const M=FSJ.motor,a=await M.grabar(s?M.tick(s):undefined),n=a.length,o=new Int16Array(n*2);for(let c=0;c<2;c++){const d=a.getChannelData(c);for(let i=0;i<n;i++)o[i*2+c]=Math.max(-32768,Math.min(32767,d[i]*32767))}const b=new Uint8Array(o.buffer);let t='';for(let i=0;i<b.length;i+=32768)t+=String.fromCharCode(...b.subarray(i,i+32768));return btoa(t)}''',float(sys.argv[3]) if len(sys.argv)>3 else 0)
        w=wave.open(sys.argv[2],'wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(44100);w.writeframes(base64.b64decode(r));w.close();await b.close()
asyncio.run(main())
