# Graba un arreglo de limpio.mjs con las guitarras reales y hace su archivo de Guitar Pro: limpio.py CARPETA [pistas]  (con «pistas» graba cada pista en su archivo, al mismo volumen que la mezcla)
import sys,asyncio,http.server,threading,functools,os,base64,wave
from playwright.async_api import async_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));D=sys.argv[1]
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
H.extensions_map.update({'.js':'text/javascript','.mjs':'text/javascript','.wasm':'application/wasm'})
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=R));threading.Thread(target=srv.serve_forever,daemon=True).start()
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required']);q=await b.new_page();q.set_default_timeout(500000);q.on('pageerror',lambda e:print('ERROR',e));await q.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html');await q.wait_for_timeout(800)
        await q.add_script_tag(url='/alphatab.min.js')
        g=await q.evaluate('''async x=>{const at=window.alphaTab,s=new at.Settings();const sc=at.importer.ScoreLoader.loadScoreFromBytes(new TextEncoder().encode(x),s);const y=new at.exporter.Gp7Exporter().export(sc,s);const z=at.importer.ScoreLoader.loadScoreFromBytes(y,s);let n=0;const st=z.tracks[0].staves[0];for(const b of st.bars)for(const v of b.voices)for(const t of v.beats)n+=t.notes.filter(q=>!q.isTieDestination).length;let t='';for(let i=0;i<y.length;i+=32768)t+=String.fromCharCode(...y.subarray(i,i+32768));return [btoa(t),z.title,z.tracks.length,st.bars.length,n,st.tuning.join()]}''',open(D+'/tab.musicxml').read())
        open(D+'/a.gp','wb').write(base64.b64decode(g[0]));print('guitar pro',g[1:])
        gan=0
        for k in ['']+(['mel','aco','ace'] if len(sys.argv)>2 else []):
            r=await q.evaluate('''async ([R,k,g])=>{if(k){R.notas=R.notas.filter(n=>n.tr===k);if(k!=='ace')R.golpes=[]}const M=FSJ.motor,m=new Map();for(const n of R.notas){(m.get(n.t)||m.set(n.t,[]).get(n.t)).push({...n,v:n.v/105,rg:n.ro?1:0})}const G=[...m].map(([t,n])=>({t,n:n.sort((a,b)=>a.s-b.s),ras:n.length>2&&n.some(x=>x.ro||x.ras),dir:1}));M.poner(R,{G,golpes:R.golpes,fin:R.fin},[]);const a=await M.grabar(),n=a.length,o=new Int16Array(n*2);let pk=0;for(let c=0;c<2;c++){const d=a.getChannelData(c);for(let i=0;i<n;i++)pk=Math.max(pk,Math.abs(d[i]))}for(let c=0;c<2;c++){const d=a.getChannelData(c);for(let i=0;i<n;i++)o[i*2+c]=d[i]*(g||29000/pk)}const b=new Uint8Array(o.buffer);let t='';for(let i=0;i<b.length;i+=32768)t+=String.fromCharCode(...b.subarray(i,i+32768));return [btoa(t),pk,29000/pk]}''',[__import__('json').load(open(D+'/arreglo.json')),k,gan])
            w=wave.open(D+'/'+(k or 'a')+'.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(44100);w.writeframes(base64.b64decode(r[0]));w.close();print('pico',r[1]);gan=gan or r[2]
        await b.close()
asyncio.run(main())
