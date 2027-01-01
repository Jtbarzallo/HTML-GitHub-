"""Pasa pedidas.txt y catalogo.js (las carpetas) a Piano JAT y Fingerstyle JAT. Tablaturas JAT (Android) lleva su copia de pedidas.txt en android/app/src/main/assets."""
import json,re,pathlib
R=pathlib.Path(__file__).parent;L=[]
for l in (R/'pedidas.txt').read_text('utf8').splitlines():
    if not l.strip() or l[0]=='#': continue
    a,t=l.split(': ',1);L.append([a,[(lambda m:[m[1].strip()]+([m[2]] if m[2] else []))(re.match(r'(.*?)(?:\s*\[(.+)\])?$',x.strip())) for x in t.split('; ')]])
C=(R/'catalogo.js').read_text('utf8')
j=json.dumps(L,ensure_ascii=False,separators=(',',':'))
(R.parent/'fingerstyle-jat/js/pedidas.js').write_text('// hecho por canciones/repartir.py\nexport const PEDIDAS='+j+';\n'+C+'export { catalogo };\n','utf8')
(R.parent/'piano-jat/pedidas.js').write_text('// hecho por canciones/repartir.py\n(()=>{window.PEDIDAS='+j+';\n'+C+'window.catalogo=catalogo;window.juntarCanciones=juntarCanciones})();\n','utf8')
print(sum(len(x[1]) for x in L),'canciones de',len(L),'artistas')
