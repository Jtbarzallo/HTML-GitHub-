# Graba lo que suena y comprueba, nota por nota, que sea la nota escrita y a tiempo
import asyncio,http.server,threading,functools,os,numpy as np
from playwright.async_api import async_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
H.extensions_map['.js']='text/javascript'
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8766),functools.partial(H,directory=R));threading.Thread(target=srv.serve_forever,daemon=True).start()
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required']);q=await b.new_page();await q.goto('http://127.0.0.1:8766/index.html')
        for i,seg in((0,27),(1,14)):
            if i: await q.click('#bCanciones');await q.click('[data-i=demo-rumba]')
            r=await q.evaluate('''async seg=>{const M=FSJ.motor;await FSJ.cargarSonidos();const {ctx,sal}=FSJ.salida();await ctx.resume();const sp=ctx.createScriptProcessor(4096,1,1),bl=[];let t0=null;sp.onaudioprocess=e=>{t0??=e.playbackTime;bl.push(Array.from(e.inputBuffer.getChannelData(0)))};sal.connect(sp);sp.connect(ctx.destination);await M.tocar(0);const a={...M.an[0]};await new Promise(r=>setTimeout(r,seg*1000));sal.disconnect(sp);M.parar();return{sr:ctx.sampleRate,t0,c:a.c,x:bl.flat(),g:FSJ.S.r.G.map(g=>({s:M.seg(g.t),n:g.n.map(n=>n.x?0:n.m)}))}}''',seg)
            x=np.array(r['x'],np.float32);sr=r['sr'];print('pico',abs(x).max().round(2),'rms',x.std().round(3));ok=n=0;malas=[];W=int(.17*sr);best=None
            def niv(t,m):
                s=x[int(t*sr):int(t*sr)+W]*np.hanning(W);k=np.arange(W);return max(abs(np.dot(s,np.exp(-2j*np.pi*440*2**((m-69)/12)*h/sr*k))) for h in(1,2,3))
            for g in r['g']:
                t=r['c']-r['t0']+g['s']+.02
                if t<0 or t>seg-1:continue
                for m in g['n']:
                    if m:
                        n+=1;z=niv(t,m)>1.5*min(niv(t,m-1),niv(t,m+1));ok+=z
                        if not z:malas.append(m)
            print('notas correctas',ok,'de',n,'dudosas (nota MIDI: veces)',{m:malas.count(m) for m in sorted(set(malas))})
        await q.evaluate('FSJ.repetir(0,1,.8,true)');await q.wait_for_timeout(15000);print('sube sola',await q.evaluate('[FSJ.motor.vel,FSJ.motor.on,FSJ.motor.ahora()<3841]'));await b.close()
asyncio.run(main())
