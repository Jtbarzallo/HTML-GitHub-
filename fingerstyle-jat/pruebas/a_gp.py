# MusicXML con tablatura -> Guitar Pro 7: a_gp.py ENTRADA.musicxml SALIDA.gp ARREGLO.json (de ahí salen X, armónicos, ligados y vibratos)
import sys,asyncio,os,base64,json
from playwright.async_api import async_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();q=await b.new_page();q.on('pageerror',lambda e:print('ERROR',e));await q.add_script_tag(path=R+'/alphatab.min.js')
        g=await q.evaluate('''async ([x,A])=>{const at=window.alphaTab,s=new at.Settings();const sc=at.importer.ScoreLoader.loadScoreFromBytes(new TextEncoder().encode(x),s);const M=new Map(A.map(n=>[n.t+'/'+(n.s+1),n]));let ul={};for(const b of sc.tracks[0].staves[0].bars)for(const v of b.voices)for(const t of v.beats){const T=Math.round((b.masterBar.start+t.playbackStart));for(const n of t.notes){t.noteStringLookup.set(n.string,n);if(n.isTieDestination)continue;const o=M.get(T+'/'+n.string);if(!o){window.falta=(window.falta||0)+1;continue}if(o.x)n.isDead=true;if(o.arm){n.harmonicType=o.arm==='N.H.'?1:2;n.harmonicValue=12}if(o.ho&&ul[n.string])ul[n.string].isHammerPullOrigin=true;if(o.vb)n.vibrato=1;ul[n.string]=n}}sc.finish(s);const cu=z=>{const o={notas:0,X:0,armonicos:0,rasgueos:0,ligados:0,arrastres:0,textos:0,vibratos:0};for(const b of z.tracks[0].staves[0].bars)for(const v of b.voices)for(const t of v.beats){if(t.text)o.textos++;if(t.brushType||t.pickStroke)o.rasgueos++;for(const n of t.notes){if(!n.isTieDestination)o.notas++;if(n.isDead)o.X++;if(n.vibrato)o.vibratos++;if(n.harmonicType)o.armonicos++;if(n.isHammerPullOrigin)o.ligados++;if(n.slideOutType)o.arrastres++}}return o};
        const y=new at.exporter.Gp7Exporter().export(sc,s),z=at.importer.ScoreLoader.loadScoreFromBytes(y,s);let t='';for(let i=0;i<y.length;i+=32768)t+=String.fromCharCode(...y.subarray(i,i+32768));return [btoa(t),z.tracks.length,z.masterBars.length,cu(z),'sin pareja '+(window.falta||0)]}''',[open(sys.argv[1]).read(),json.load(open(sys.argv[3]))['notas']])
        open(sys.argv[2],'wb').write(base64.b64decode(g[0]));print(g[1:]);await b.close()
asyncio.run(main())
