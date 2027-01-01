"""Usa Piano JAT en un Android simulado: pantalla, permisos, encontrar canciones, abrir desde Descargas, micrófono, respaldo."""
import subprocess as sp,json,time,os,sys,re,traceback,zipfile,websocket,urllib.request
os.makedirs('capturas',exist_ok=True);L=open('capturas/resultado.txt','w');mal=0;P='ec.jat.piano'
def adb(*a,t=120):return sp.run(['adb',*a],capture_output=True,timeout=t).stdout
def sh(c,t=120):return adb('shell',c,t=t).decode('utf8','replace')
def ok(b,t):
    global mal;mal+=not b;s=('OK  ' if b else 'MAL ')+t;print(s,flush=True);L.write(s+'\n');L.flush()
foto=lambda n:open(f'capturas/{n}.png','wb').write(adb('exec-out','screencap','-p'))
ws=None;num=0
def js(c):
    global num;num+=1;ws.send(json.dumps({'id':num,'method':'Runtime.evaluate','params':{'expression':c,'awaitPromise':True,'returnByValue':True,'userGesture':True}}))
    while 1:
        r=json.loads(ws.recv())
        if r.get('id')==num:
            r=r['result']
            if 'exceptionDetails' in r:raise Exception(json.dumps(r['exceptionDetails'])[:500])
            return r['result'].get('value')
def conecta():
    global ws
    for _ in range(30):
        try:
            pid=sh('pidof '+P).split()[0];adb('forward','tcp:9333','localabstract:webview_devtools_remote_'+pid);l=json.load(urllib.request.urlopen('http://127.0.0.1:9333/json',timeout=5))
            ws=websocket.create_connection(next(x for x in l if 'index.html' in x['url'])['webSocketDebuggerUrl'],timeout=60,suppress_origin=True)
            if js("!!document.getElementById('ttl')&&!!window.JATcarpeta"):return
        except Exception as e:print('conectar:',str(e)[:90])
        time.sleep(2)
    raise Exception('no abrió la pantalla')
def espera(c,s=25):
    t=time.time()
    while time.time()-t<s:
        try:
            if js(c):return True
        except Exception as e:print('espera:',str(e)[:90])
        time.sleep(1)
    return False
def abre():sh(f'am start -W -n {P}/.MainActivity');time.sleep(2);conecta()
tx=lambda i:js(f"document.getElementById('{i}').textContent");cl=lambda i:js(f"document.getElementById('{i}').click()")
def xml(t):return '<?xml version="1.0"?><score-partwise version="3.1"><work><work-title>'+t+'</work-title></work><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1">'+''.join(f'<measure number="{k+1}">'+('<attributes><divisions>1</divisions><time><beats>4</beats><beat-type>4</beat-type></time></attributes>' if k==0 else '')+''.join(f'<note><pitch><step>{s}</step><octave>4</octave></pitch><duration>1</duration><type>quarter</type></note>' for s in 'CDEG')+'</measure>' for k in range(8))+'</part></score-partwise>'
def sube(n,d):open('/tmp/x','wb').write(d);adb('push','/tmp/x','/sdcard/Download/'+n)
def todo():
    for _ in range(30):
        if 'si' in sh('touch /sdcard/Download/z && echo si'):break
        time.sleep(2)
    sh('settings put global hide_error_dialogs 1');sh('mkdir -p /sdcard/Download/Partituras')
    sube('Partituras/Cancion_uno.xml',xml('Cancion uno').encode());sube('factura.xml',b'<factura/>')
    t=bytes.fromhex('00903c4060803c4000903e4060803e4000ff2f00');sube('suena.mid',b'MThd'+bytes.fromhex('00000006000000010060')+b'MTrk'+len(t).to_bytes(4,'big')+t)
    print(adb('install','-r','prueba.apk',t=300));adb('logcat','-c');abre();time.sleep(3);foto('1_inicio')
    ok(js("document.getElementById('dp').open"),'la primera vez explica el permiso');ok('Do' in tx('nl'),'abre sin internet con una canción')
    cl('pd');time.sleep(3);foto('2_interruptor');sh(f'appops set --uid {P} MANAGE_EXTERNAL_STORAGE allow');sh('input keyevent 4');time.sleep(1)
    try:js('1')
    except Exception:abre()
    if not espera("/nuevas?/.test(document.getElementById('on').textContent)",15):
        abre();cl('sb');cl('od');espera("/nuevas?/.test(document.getElementById('on').textContent)")
    print(tx('on'),tx('mine'));foto('3_encontradas');ok('Cancion uno' in tx('mine') and 'suena' in tx('mine'),'encuentra solas la XML y la MIDI');ok('factura' not in tx('mine'),'una factura no entra')
    sube('Recien bajada.xml',xml('Recien bajada').encode());sh('input keyevent 3');time.sleep(2);abre();ok(espera("/Recien bajada/.test(document.getElementById('mine').textContent)"),'la recién bajada aparece sola al volver')
    js("document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
    r=sh('cat "/sdcard/Download/Piano JAT/Piano_JAT_copia.json"');ok('Cancion uno' in r and 'Recien bajada' in r,'el respaldo se guarda solo en Descargas')
    ok(js("[...document.querySelectorAll('#bar button')].every(b=>{const r=b.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1})"),'ningún botón queda cortado')
    cl('play');time.sleep(6);ok('Pausa' in tx('play'),'suena');foto('4_tocando');cl('play');cl('full');time.sleep(2);foto('5_completa');ok(js("Math.abs(innerHeight-screen.height)<60"),'pantalla completa de verdad: %s'%js("innerHeight+' de '+screen.height"));sh('input keyevent 4');time.sleep(1);ok('Pantalla' in tx('full'),'el botón atrás sale de la pantalla completa')
    cl('learn');cl('a2');time.sleep(1);foto('6_escalera');js("document.querySelector('[data-l=\"0\"]').click()");time.sleep(1);foto('7_escalon');cl('le');time.sleep(1);foto('8_pregunta');ok(js("!!document.querySelector('.kb')"),'la escalera pregunta')
    cl('lk2');cl('m1');time.sleep(3);foto('9_microfono');ok('RECORD_AUDIO' in sh('dumpsys window | grep -i mCurrentFocus')+'RECORD_AUDIO' if 'GrantPermissions' in sh('dumpsys window | grep mCurrentFocus') else False,'Android pregunta por el micrófono')
    sh(f'pm grant {P} android.permission.RECORD_AUDIO');sh('uiautomator dump /sdcard/u.xml');u=sh('cat /sdcard/u.xml');m=re.search(r'permission_allow_foreground_only_button[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"',u)
    if m:a=list(map(int,m.groups()));sh(f'input tap {(a[0]+a[2])//2} {(a[1]+a[3])//2}')
    ok(espera("!document.getElementById('mic').hidden",12),'el micrófono escucha');foto('10_oyendo');sh('input keyevent 4');time.sleep(1);ok(js("document.getElementById('dl').open&&!!document.querySelector('.esc')"),'atrás vuelve a la escalera');sh('input keyevent 4');time.sleep(1)
    cl('learn');cl('a3');time.sleep(1);foto('11_escalas');sh('input keyevent 4')
    sube('Desde descargas.musicxml',xml('Desde descargas').encode());sh('content call --uri content://media --method scan_volume --arg external_primary');time.sleep(4)
    f=re.search(r'_id=(\d+), _display_name=Desde descargas',sh('content query --uri content://media/external/file --projection _id:_display_name'));sh(f'am start -W -n {P}/.MainActivity -a android.intent.action.VIEW -d content://media/external/file/{f.group(1)} -t application/vnd.recordare.musicxml --grant-read-uri-permission');time.sleep(4);ok('Desde descargas' in tx('ttl'),'«Abrir con» la abre y queda puesta');foto('12_abierta')
    sh('settings put system accelerometer_rotation 0');sh('settings put system user_rotation 1');time.sleep(3);foto('13_acostado');ok(js("document.documentElement.scrollWidth<=innerWidth"),'acostado cabe');sh('settings put system user_rotation 0');time.sleep(2)
    sh(f'am force-stop {P}');abre();time.sleep(2);ok('Cancion uno' in js("(document.getElementById('sb').click(),document.getElementById('mine').textContent)"),'al cerrar y abrir siguen las canciones')
    # desinstalar: la copia sobrevive
    sh('input keyevent 4');sh(f'monkey -p {P} --throttle 40 --pct-syskeys 0 --pct-appswitch 0 -s 7 800',t=200);ok('FATAL' not in adb('logcat','-d','-s','AndroidRuntime').decode('utf8','replace'),'800 toques al azar: no se cierra')
    adb('uninstall',P);ok('Cancion uno' in sh('cat "/sdcard/Download/Piano JAT/Piano_JAT_copia.json"'),'al desinstalar queda la copia')
try:todo()
except Exception:ok(False,traceback.format_exc()[-900:]);foto('falla')
open('capturas/log.txt','wb').write(adb('logcat','-d','-s','AndroidRuntime','PJAT','chromium')[-9000:]);sys.exit(1 if mal else 0)
