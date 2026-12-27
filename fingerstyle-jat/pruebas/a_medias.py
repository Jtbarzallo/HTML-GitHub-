# Prueba dura: separar una grabación, cerrar la página a la mitad, volver y terminar. a_medias.py CANCION FOTOS [CARPETA_VERSION_ANTERIOR para comparar las pistas]
import http.server,threading,functools,sys,os,time,shutil,tempfile
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));F,O=sys.argv[1:3];V=sys.argv[3] if len(sys.argv)>3 else None;os.makedirs(O,exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
H.extensions_map['.js']=H.extensions_map['.mjs']='text/javascript'
def sirve(d,p):threading.Thread(target=http.server.ThreadingHTTPServer(('127.0.0.1',p),functools.partial(H,directory=d)).serve_forever,daemon=True).start()
sirve(R,8765)
if V:sirve(V,8766)
AND='Mozilla/5.0 (Linux; Android 13; 2201117TG) AppleWebKit/537.36 Chrome/140.0 Mobile Safari/537.36';er=[]
RES="()=>Object.fromEntries(Object.entries(window.PISTAS).map(([k,v])=>[k,Array.from(v.filter((_,i)=>i%50===0))]))"
with sync_playwright() as p:
    D=tempfile.mkdtemp()
    def abrir(port=8765,dir=D):
        c=p.chromium.launch_persistent_context(dir,executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--autoplay-policy=no-user-gesture-required'],viewport={'width':393,'height':800},user_agent=AND,accept_downloads=True)
        q=c.new_page();q.set_default_timeout(560000);q.on('pageerror',lambda e:er.append(str(e)));q.add_init_script('window.PRUEBA=1');q.goto(f'http://127.0.0.1:{port}/index.html');q.wait_for_timeout(700);return c,q
    def empezar(q):q.set_input_files('#archivo',F);q.click('[data-a=separar]')
    if V:
        d=tempfile.mkdtemp();c,q=abrir(8766,d);t=time.time();empezar(q);q.wait_for_function('window.PISTAS',timeout=560000);viejo=q.evaluate(RES);print('antes: separar',round(time.time()-t),'s',flush=True);c.close()
    c,q=abrir();t=time.time();empezar(q);q.wait_for_function("/^Separando los instrumentos: 2 de/.test(document.getElementById('oQue')?.textContent)");print('2 pedazos en',round(time.time()-t),'s |',q.inner_text('#oQue'));q.screenshot(path=O+'/1-avance.png');t1=time.time()-t
    c.close() # como si el celular matara la página
    c,q=abrir();q.wait_for_selector('[data-a=seguir]');q.screenshot(path=O+'/2-medias.png');print('al volver:',q.inner_text('#hCuerpo').split('\n')[0]);t=time.time();q.click('[data-a=seguir]')
    q.wait_for_function('window.PISTAS');print('separar en total',round(t1+time.time()-t),'s',flush=True);nuevo=q.evaluate(RES)
    q.wait_for_selector('[data-a=copia]');print('todo en',round(t1+time.time()-t),'s');q.screenshot(path=O+'/3-lista.png')
    with q.expect_download() as dl:q.click('[data-a=copia]')
    print('copia',dl.value.suggested_filename);c.close()
    c,q=abrir();q.wait_for_timeout(800);print('tras cerrar:',q.inner_text('#titulo'),'| a medias:',q.evaluate("import('./js/guardar.js').then(async g=>[(await g.medias()).length,(await g.lista()).length])"))
    # pausar enseguida y ver que quede en la lista
    empezar(q);q.wait_for_function("/Separando/.test(document.getElementById('oQue')?.textContent)");q.click('[data-a=alto]');q.wait_for_timeout(500);q.click('#bCanciones');q.wait_for_selector('[data-a=seguir]');q.screenshot(path=O+'/4-canciones.png');q.click('[data-a=borrarMedia]');q.click('[data-a=borrarMedia]');q.wait_for_timeout(400);print('quitada:',q.locator('[data-a=seguir]').count()==0);c.close()
    if V:
        for k in viejo:
            a,b=viejo[k],nuevo[k];e=sum((x-y)**2 for x,y in zip(a,b));s=sum(x*x for x in a);print(k,len(a)==len(b),'diferencia relativa %.1e'%((e/s)**.5 if s else e))
    print('ERRORES',er)
