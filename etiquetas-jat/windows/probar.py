"""Prueba dura en Windows real: abre con el acceso directo, imprime en una "Zebra" de mentira que sale a PDF y mide lo impreso."""
import os,time,json,subprocess,urllib.request as U,sys
from playwright.sync_api import sync_playwright as P
import pymupdf
B='http://localhost:8765'; D=sys.argv[1]; PDF=r'C:\zebra.pdf'; mal=0
def ok(n,c,x=''):
    global mal; mal+=not c; print('OK ' if c else 'MAL',n,x,flush=True)
def http(m,r,b=None,o=None):
    q=U.Request(B+r,data=b,method=m,headers={'Origin':o} if o else {})
    try: z=U.urlopen(q,timeout=60); return z.status,z.read().decode()
    except U.HTTPError as e: return e.code,e.read().decode()
os.startfile(r'C:\Users\Handres\Desktop\Etiquetas JAT.url')   # el ícono viejo también abre el programa
for _ in range(60):
    try: http('GET','/estado'); break
    except Exception: time.sleep(1)
e=json.loads(http('GET','/estado')[1]); print(e); ok('entre dos Zebras escoge la conectada, no la copia',e['mejor']=='ZDesigner PRUEBA' and len(e['zebras'])==2)
ok('quita el ícono anterior',not os.path.exists(r'C:\Users\Handres\Desktop\Etiquetas JAT.url'))
ok('otra página no puede imprimir',http('POST','/imprimir',b'x','https://otra.com')[0]==500)
ok('no regala otros archivos',http('GET','/datos.json')[0]==404)
ok('datos dañados no entran',http('POST','/datos',b'{"a":1}',B)[0]==500)
def leer_pdf(n):
    for _ in range(60):
        try:
            d=pymupdf.open(PDF)
            if len(d)==n: return d
            d.close()
        except Exception: pass
        time.sleep(1)
    return None
with P() as p:
    b=p.chromium.launch(channel='msedge'); g=b.new_page(viewport={'width':1000,'height':1300}); er=[]; g.on('pageerror',lambda x:er.append(str(x)))
    viejo=dict(ancho=50,alto=25,subir=0,historial=[dict(t='CENTRO 10 CAJAS',f='x')],ultimos=[dict(n='CENTRO',h=10)])
    # la primera vez: pedidos traídos de la página web
    for _ in range(30):
        if os.path.exists(D+r'\datos.json'): break
        time.sleep(1)
    ok('el ícono abre Edge, pasa por la página web y llega al programa',os.path.exists(D+r'\datos.json'))
    if os.path.exists(D+r'\datos.json'): os.remove(D+r'\datos.json')
    from urllib.parse import quote
    g.goto(B+'/#d='+quote(json.dumps(viejo))); g.wait_for_timeout(1500)
    ok('trae los pedidos de antes','CENTRO' in g.inner_text('#locales') and os.path.exists(D+r'\datos.json')); ok('dice qué Zebra','ZDesigner PRUEBA' in g.inner_text('#lista')); ok('sin ayuda de configurar',not g.is_visible('#ayuda'))
    def imprime(t,n):
        if os.path.exists(PDF): os.remove(PDF)
        g.fill('#texto',t); g.click('#imprimir'); g.wait_for_function("aviso.textContent&&!/Mandando/.test(aviso.textContent)&&!imprimir.disabled",timeout=120000)
        print(t,'=>',g.inner_text('#aviso')); http('GET','/estado'); print(open(D+r'\diagnostico.txt',encoding='utf-8').read()); return leer_pdf(n)
    d=imprime('CENTRO 10 MÁS',5); ok('5 etiquetas, 11 al 20',bool(d))
    if d:
        pg=d[0]; px=pg.get_pixmap(dpi=300,colorspace='gray'); px.save('hoja.png'); w,h=px.width,px.height; s=px.samples; st=px.stride
        fil=[y for y in range(h) if min(s[y*st:y*st+w])<128]; col=[x for x in range(w) if min(s[x:h*st:st])<128]; mm=25.4/300
        izq,der,arr,aba=col[0]*mm,(w-col[-1])*mm,fil[0]*mm,fil[-1]*mm; print('hoja mm',w*mm,h*mm,'izq',izq,'der',der,'arriba',arr,'abajo',aba)
        ok('centrado a lo ancho',abs(izq-der)<1.5); ok('cabe en 50 mm',col[-1]*mm-izq<50); ok('pegado arriba',2<arr<8 and aba<25)
    if d: d.close()
    ok('guarda el último número',json.load(open(D+r'\datos.json',encoding='utf-8'))['ultimos'][0]['h']==20)
    r=subprocess.run(['powershell','-c',"Test-Path (Join-Path ([Environment]::GetFolderPath('MyDocuments')) 'Respaldo Etiquetas JAT.json')"],capture_output=True,text=True).stdout; ok('respaldo en Documentos','True' in r)
    g.screenshot(path='pantalla.png')
    g.evaluate('localStorage.clear()'); g.reload(); g.wait_for_timeout(1000); ok('sobrevive a borrar el navegador',g.input_value('#h0')=='20')
    t=time.time(); d=imprime('QUICENTRO SHOPPING SUR 400 CAJAS\nBATAN 3 CAJAS',202); ok('pedido grande y dos locales',bool(d),f'{time.time()-t:.0f}s')
    if d: d.close()
    CO='ZDesigner PRUEBA (Copiar 1)'; subprocess.run(['powershell','-c',"Get-CimInstance Win32_Printer | ? Name -eq '"+CO+"' | Set-CimInstance -Property @{WorkOffline=$false}"])
    g.select_option('#zebra',CO); g.wait_for_timeout(2500); g.fill('#texto','MONAY 4 CAJAS'); g.click('#imprimir'); g.wait_for_timeout(9000)
    print('copia sin conexión =>',g.inner_text('#aviso'),'| trabados:',g.is_visible('#trabados')); print(open(D+r'\diagnostico.txt',encoding='utf-8').read())
    ok('la copia mala avisa y no cuenta','no recibió' in g.inner_text('#aviso') and not any(u['n']=='MONAY' for u in json.load(open(D+r'\datos.json',encoding='utf-8'))['ultimos']))
    g.click('#borrar'); g.wait_for_timeout(7000); ok('borra trabados o dice cómo',not g.is_visible('#trabados') or 'Reiniciar_Zebra' in g.inner_text('#cuantos'),g.inner_text('#cuantos'))
    subprocess.run(['powershell','-c',"Remove-Printer '"+CO+"'; Remove-Printer 'ZDesigner PRUEBA'"]); g.fill('#texto','MALL 4 CAJAS'); g.click('#imprimir'); g.wait_for_timeout(4000)
    ok('sin Zebra avisa y no cuenta','No encuentro' in g.inner_text('#aviso') and 'MALL' not in open(D+r'\datos.json',encoding='utf-8').read(),g.inner_text('#aviso'))
    os.startfile(os.environ['LNK']); time.sleep(6); ok('abrir dos veces no daña',http('GET','/estado')[0]==200)
    subprocess.run('powershell -c "Get-CimInstance Win32_Process -Filter \\"Name=\'powershell.exe\'\\" | ? CommandLine -match EtiquetasJAT.ps1 | % { Stop-Process $_.ProcessId -Force }"',shell=True); time.sleep(2)
    g.click('#imprimir'); g.wait_for_timeout(4000); ok('programa cerrado: dice qué hacer','ícono' in g.inner_text('#aviso'),g.inner_text('#aviso')); ok('sin errores de página',not er,er)
sys.exit(mal>0)
