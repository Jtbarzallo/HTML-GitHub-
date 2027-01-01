# Prueba las carpetas de canciones en Piano JAT y Fingerstyle JAT, en un teléfono pequeño. Uso: python3 canciones/prueba.py CARPETA_FOTOS
import sys,os,http.server,threading,functools
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); W=sys.argv[1]+'/'; mal=0
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
S=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=R)); threading.Thread(target=S.serve_forever,daemon=True).start(); U=f'http://127.0.0.1:{S.server_port}/'
def ok(c,t):
    global mal; print(('bien  ' if c else 'FALLA ')+t); mal+=not c
EV=bytes.fromhex('00903c648360803c0000904064836080400000ff2f00'); MID=b'MThd'+bytes([0,0,0,6,0,0,0,1,1,0xe0])+b'MTrk'+len(EV).to_bytes(4,'big')+EV
with sync_playwright() as p:
    b=p.chromium.launch()
    for n,url,sube,entra in (('piano','piano-jat/','#fi',['#sb','#kb']),('guitarra','fingerstyle-jat/',None,['#bCanciones','#hCuerpo [data-a="L:carpetas"]'])):
      for w,h in ((320,568),(568,320)):
        x=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,has_touch=True,is_mobile=True); g=x.new_page(); er=[]; g.set_default_timeout(4000); g.on('pageerror',lambda e:er.append(str(e))); g.goto(U+url); g.wait_for_timeout(1500)
        fs=[{'name':t+'.mid','mimeType':'audio/midi','buffer':MID} for t in ('Chiquitita - ABBA','Zamba mía','Imagine')]
        if sube: g.set_input_files(sube,fs)
        else: g.evaluate("async l=>{await FSJ.subir(l.map(n=>new File([Uint8Array.from(atob(n[1]),c=>c.charCodeAt(0))],n[0])))}",[[f['name'],__import__('base64').b64encode(MID).decode()] for f in fs])
        g.wait_for_timeout(1500)
        for d in range(4):
            if g.locator('dialog[open]').count(): g.keyboard.press('Escape')
        for e in entra: g.locator(e).first.click(); g.wait_for_timeout(300)
        c=g.locator('.cat'); k=c.locator('summary b').all_inner_texts(); g.screenshot(path=f'{W}{n}{w}a.png')
        ok(k[0]=='ABBA' and k[-1]=='Sin artista' and len(k)>30,f'{n} {w}: {len(k)} carpetas de artista, de {k[0]} a {k[-1]}')
        c.locator('summary').first.click(); g.wait_for_timeout(200); t=[z.split('\n')[0] for z in c.locator('details[open] .cat-c').all_inner_texts()]; ok(len(t)==19 and t[0].startswith('✔ Chiquitita') and t==sorted(t,key=lambda z:z[2:].lower()),f'{n} {w}: ABBA con {len(t)}, en orden y ✔ en la guardada'); g.screenshot(path=f'{W}{n}{w}b.png')
        c.get_by_text('Por canción').click(); k=c.locator('summary b').all_inner_texts(); ok(k==sorted(k,key=lambda z:(z!='0 a 9',z)) and k[-1]=='Z',f'{n} {w}: por canción: '+' '.join(k))
        c.locator('summary').nth(1).click(); g.wait_for_timeout(200); g.screenshot(path=f'{W}{n}{w}c.png')
        c.locator('input').fill('perales america'); ok(c.locator('.cat-c').count()==1,f'{n} {w}: busca sin tildes'); c.locator('input').fill('xxxx'); ok('No está' in c.locator('.cat-n').inner_text(),f'{n} {w}: avisa si no hay'); ok(c.locator('.cat-o button').count()==(4 if sube else 5) and c.locator('.cat-c').count()==0,f'{n} {w}: la que no está en la lista también se busca'); c.locator('input').fill('chiqui'); g.screenshot(path=f'{W}{n}{w}d.png')
        ok(g.evaluate("(()=>{const d=document.querySelector('.cat').closest('dialog');return d.scrollWidth<=d.clientWidth&&[...d.querySelectorAll('.cat button,.cat summary')].every(e=>!e.offsetHeight||e.offsetHeight>=48)})()"),f'{n} {w}: cabe y se toca fácil')
        c.locator('.cat-c').first.click(); g.wait_for_timeout(600); ok(not g.locator('dialog[open]').count() and 'hiquitita' in g.inner_text('body'),f'{n} {w}: abre la guardada')
        for e in entra: g.locator(e).first.click(); g.wait_for_timeout(200)
        g.evaluate("window.open=u=>{window.U=u}"); g.locator('.cat input').fill('fernando'); g.locator('.cat .cat-c').first.click(); ok(g.evaluate('window.U||""')=='' and g.locator('.cat-o').count()==1,f'{n} {w}: muestra las páginas sin salir')
        g.locator('.cat-o').scroll_into_view_if_needed(); g.wait_for_timeout(200); g.screenshot(path=f'{W}{n}{w}o.png'); V=[]
        for i in range(4 if sube else 5): g.locator('.cat-o button').nth(i).click(); V.append(g.evaluate('window.U'))
        ok('google' in V[-1] and '-site%3Amusescore.com' in V[-1] and 'bitmidi' in V[-3] and 'Fernando%20ABBA' in V[-3] and ('gprotab' in V[1])==(not sube) and V[-2].endswith('q=Fernando') and '//musescore.com/sheetmusic?text=Fernando%20ABBA%20' in V[0] and g.evaluate("[...document.querySelectorAll('.cat-o button')].every(e=>e.offsetHeight>=48&&e.scrollWidth<=e.clientWidth)"),f'{n} {w}: otros sitios '+' '.join(V))
        g.locator('.cat .cat-c').first.click(); ok(g.locator('.cat-o').count()==0,f'{n} {w}: otro toque las esconde')
        ok(not er,f'{n} {w}: sin errores {er[:2]}'); x.close()
    b.close()
print('FALLAS:',mal)
