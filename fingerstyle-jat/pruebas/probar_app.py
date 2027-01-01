"""Prueba dura de la app en un Android simulado: separa, la mata a medias, apaga la pantalla, guarda la copia, desinstala y recupera."""
import subprocess as sp,json,time,os,sys,base64,re,traceback
import websocket,urllib.request
os.makedirs('capturas',exist_ok=True);L=open('capturas/resultado.txt','w');mal=0;P='ec.jat.fingerstyle'
def adb(*a,t=120):return sp.run(['adb',*a],capture_output=True,timeout=t).stdout
def sh(c,t=120):return adb('shell',c,t=t).decode('utf8','replace')
def ok(b,t):
    global mal;mal+=not b;s=('OK  ' if b else 'MAL ')+t;print(s,flush=True);L.write(s+'\n');L.flush()
foto=lambda n:open(f'capturas/{n}.png','wb').write(adb('exec-out','screencap','-p'))
ws=None;num=0
def conecta():
    global ws
    for _ in range(40):
        try:
            pid=sh('pidof '+P).split()[0];adb('forward','tcp:9333','localabstract:webview_devtools_remote_'+pid);l=json.load(urllib.request.urlopen('http://127.0.0.1:9333/json',timeout=5))
            ws=websocket.create_connection(next(x for x in l if 'index.html' in x['url'])['webSocketDebuggerUrl'],timeout=120,suppress_origin=True)
            if js('!!window.FSJ'):return
        except Exception as e:print('conectar:',str(e)[:90])
        time.sleep(2)
    raise Exception('no abrió la pantalla')
def js(c):
    global num;num+=1;ws.send(json.dumps({'id':num,'method':'Runtime.evaluate','params':{'expression':c,'awaitPromise':True,'returnByValue':True}}))
    while 1:
        r=json.loads(ws.recv())
        if r.get('id')==num:
            r=r['result']
            if 'exceptionDetails' in r:raise Exception(json.dumps(r['exceptionDetails'])[:600])
            return r['result'].get('value')
def espera(f,s):
    t=time.time()
    while time.time()-t<s:
        try:
            if f():return True
        except Exception as e:print('espera:',str(e)[:100])
        time.sleep(1.5)
    return False
def abre():sh(f'am start -W -n {P}/.MainActivity');time.sleep(2);conecta()
trab=lambda:json.loads(js('JAT.trabajos()'));info=lambda:json.loads(sh('su 0 sh -c "cat /data/data/%s/no_backup/trabajos/*/info.json"'%P) or '{}')
def motivos(): # por qué se cerró la app cada vez, según Android
    x=sh('dumpsys activity exit-info '+P);r=re.findall(r'reason=(\d+ \([^)]*\)).*?subreason=(\d+ \([^)]*\))',x,re.S);print('cierres:',r);L.write('cierres: %s\n'%r);open('capturas/cierres.txt','a').write(x);ok(not any(re.match(r'(4|5|6|3) ',a) for a,_ in r),'ningún cierre por error, falta de respuesta o memoria')
def todo():
    adb('root');time.sleep(3);adb('wait-for-device');sh('pm disable-user --user 0 com.android.vending');print(adb('install','-r','-g','prueba.apk',t=300));adb('logcat','-c');abre();foto('1-inicio')
    ok(js('document.documentElement.scrollWidth<=innerWidth&&document.documentElement.scrollHeight<=innerHeight'),'la pantalla cabe completa: %s'%js('[innerWidth,innerHeight,devicePixelRatio].join()'))
    ok(js("[...document.querySelectorAll('header button,section button,nav button')].every(b=>{const r=b.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1})"),'ningún botón queda cortado')
    js("document.getElementById('bTocar').click()");time.sleep(9);a=js('FSJ.motor.ahora()');ok(js('FSJ.motor.on') and a>0,f'suena la canción de muestra ({a})');foto('2-tocando');js("document.getElementById('bAtras').click()");time.sleep(45);ok(bool(sh('pidof '+P).strip()),'sigue abierta después de tocar un minuto');js("document.getElementById('bTocar').click()")
    js("document.getElementById('bCanciones').click()");time.sleep(1);foto('3-canciones');sh('input keyevent 4');time.sleep(1);ok(not js("document.getElementById('hojaInf').open"),'el botón Atrás cierra la hoja')
    # aprender: el micrófono, la escalera y las canciones listas
    js("document.getElementById('bAprender').click()");time.sleep(1);foto('a1-aprender');js("document.querySelector('[data-a=\"L:lista\"]').click()");time.sleep(1);foto('a2-lista');js("document.querySelector('[data-i=\"li-noche\"]').click()");time.sleep(1);js("document.getElementById('bAprender').click()");js("document.querySelector('[data-a=\"L:espera\"]').click()");time.sleep(3);foto('a3-espera');ok(js("!document.getElementById('prac').hidden&&/Toca|Rasguea/.test(document.getElementById('pTx').textContent)"),'aprender: abre el micrófono y espera la nota')
    js("document.querySelector('[data-p=salir]').click()");js("document.getElementById('bAprender').click()");js("document.querySelector('[data-a=\"L:escalera\"]').click()");time.sleep(1);js("document.querySelector('[data-a=\"L:escalon\"][data-i=\"6\"]').click()");time.sleep(1);foto('a4-escalon');ok(js("!!document.querySelector('.pen')"),'la escalera abre');js("document.getElementById('hojaInf').close()");js("document.getElementById('bGrande').click()");time.sleep(1);foto('a5-grande');js("document.getElementById('bGrande').click()")
    # partituras que ya están en el celular
    sp.run([sys.executable,'pruebas/pistas.py','/tmp/pt'],env={**os.environ,'SOLO_ARCHIVOS':'1'});sh('mkdir -p "/sdcard/Download/Mis partituras" /sdcard/Documents /sdcard/.oculta')
    adb('push','/tmp/pt/rasgueo.mid','/sdcard/Download/Mis partituras/Canción de prueba #1.mid');adb('push','/tmp/pt/dos.mid','/sdcard/Documents/dos.mid');adb('push','/tmp/pt/dos.mid','/sdcard/.oculta/no.mid')
    open('/tmp/pt/n.xml','w').write('<?xml version="1.0"?><recursos/>');adb('push','/tmp/pt/n.xml','/sdcard/Download/n.xml');open('/tmp/pt/s.xml','w').write('<?xml version="1.0"?><score-partwise version="3.1"><part-list><score-part id="P1"><part-name>Guitarra</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>1</divisions><time><beats>4</beats><beat-type>4</beat-type></time></attributes>'+''.join(f'<note><pitch><step>{x}</step><octave>4</octave></pitch><duration>1</duration><type>quarter</type></note>' for x in 'CEGE')+'</measure></part></score-partwise>');adb('push','/tmp/pt/s.xml','/sdcard/Download/Sencilla.xml')
    toca=lambda s:js(f"document.querySelector({json.dumps(s)}).click()")
    toca('#bCanciones');time.sleep(1);toca('[data-a=carpeta]');time.sleep(1);ok(js("!!document.querySelector('[data-a=permiso]')"),'sin permiso, explica cómo darlo');foto('3b-permiso');toca('[data-a=permiso]');time.sleep(4);foto('3c-ajustes');ok('Settings' in sh('dumpsys activity activities | grep -i topResumed'),'abre la pantalla del permiso')
    sh('appops set %s MANAGE_EXTERNAL_STORAGE allow'%P);time.sleep(1)
    if not sh('pidof '+P).strip():abre();toca('#bCanciones');time.sleep(1);toca('[data-a=carpeta]')
    else:sh('input keyevent 4');time.sleep(2)
    if not js("!!window.FSJ"):conecta()
    ok(espera(lambda:js("document.querySelectorAll('[data-a=verCarp]').length")>=3,60),'al volver busca sola y encuentra tres carpetas');foto('3d-carpetas');toca('[data-a=carpeta]');time.sleep(1);x=js("document.getElementById('hCuerpo').innerText");ok('3 partituras' in x,'solo cuenta partituras de verdad: '+x[:160].replace('\n',' | '))
    js("[...document.querySelectorAll('[data-a=verCarp]')].find(b=>/Mis partituras/.test(b.innerText)).click()");time.sleep(1);foto('3e-lista');toca('[data-a=abrirCarp]');ok(espera(lambda:js('FSJ.S.c.titulo').startswith('Canción de prueba'),20),'abre un MIDI de la carpeta: '+js('FSJ.S.c.titulo'));toca('#bPistas');time.sleep(1);foto('3f-pistas');ok(js("document.querySelectorAll('.pista').length")==3,'y salen sus tres pistas');toca('#hCerrar')
    toca('#bCanciones');time.sleep(1);toca('[data-a=carpeta]');time.sleep(1);js("[...document.querySelectorAll('[data-a=verCarp]')].find(b=>/Todas/.test(b.innerText)).click()");js("[...document.querySelectorAll('[data-a=abrirCarp]')].find(b=>/Sencilla/.test(b.innerText)).click()");ok(espera(lambda:js('FSJ.S.c.titulo')=='Sencilla',20),'abre un MusicXML de la carpeta')
    b=base64.b64encode(open('/tmp/Prueba_jat.mp3','rb').read()).decode();js(f"(async()=>{{const f=new File([Uint8Array.from(atob('{b}'),c=>c.charCodeAt(0))],'Prueba_jat.mp3');await FSJ.subir([f])}})()");time.sleep(2);foto('4-fila');ok(len(trab())==1,'la canción entra en la fila')
    ok(espera(lambda:info().get('hechas',0)>=2,900),'separa dos pedazos');foto('5-avance');print(trab());h=info()['hechas'];sh('am force-stop '+P);time.sleep(2);ok(info()['hechas']>=h,'al matar la app no se pierde lo hecho');abre();time.sleep(3)
    ok(info()['hechas']>=h and trab()[0]['estado']=='va',f"al abrir sigue sola desde {info()['hechas']} de {info().get('total')}")
    js("JAT.pausar(true)");ok(espera(lambda:trab()[0]['estado']=='pausa' and '.Taller' not in sh('dumpsys activity services '+P),200),'pausar apaga el trabajo');x=info()['hechas'];time.sleep(20);ok(info()['hechas']==x,'en pausa no avanza');js("JAT.pausar(false)");h=info()['hechas']
    sh('input keyevent 26');time.sleep(3);ok('Asleep' in sh('dumpsys power | grep mWakefulness=') or 'Dozing' in sh('dumpsys power | grep mWakefulness='),'pantalla apagada')
    ok(espera(lambda:info().get('hechas',0)>h or info().get('estado')=='oida',400),'avanza con la pantalla apagada')
    ok(espera(lambda:'OIDA' in adb('logcat','-d','-s','FSJAT').decode('utf8','replace'),1500),'termina de separar y escuchar con la pantalla apagada')
    sh('input keyevent 224');sh('wm dismiss-keyguard');time.sleep(2);sh(f'am start -n {P}/.MainActivity');time.sleep(2);conecta()
    ok(espera(lambda:not trab() and js('FSJ.S.c.titulo')=='Prueba jat',240),'arma la guitarra y la abre: '+str(js('FSJ.S.c.titulo')));time.sleep(1);foto('6-lista');print(js("document.getElementById('aviso').textContent"))
    js("document.getElementById('bTocar').click()");time.sleep(6);ok(js('FSJ.motor.on'),'suena la canción nueva');foto('7-suena');js("document.getElementById('bTocar').click()")
    ok(espera(lambda:'Cancion lista Prueba jat.json' in sh('ls "/sdcard/Download/Fingerstyle JAT/"'),20),'deja sola la copia en Descargas');adb('pull','/sdcard/Download/Fingerstyle JAT/Cancion lista Prueba jat.json','capturas/copia.json')
    sh('am force-stop '+P);abre();time.sleep(2);ok(js('FSJ.S.c.titulo')=='Prueba jat','al cerrar y abrir sigue guardada')
    motivos();adb('uninstall',P);ok('Cancion lista' in sh('ls "/sdcard/Download/Fingerstyle JAT/"'),'la copia sobrevive a desinstalar');adb('install','-g','prueba.apk',t=300);abre()
    d=json.dumps(open('capturas/copia.json').read());n=js(f"FSJ.subir([new File([{d}],'Cancion lista.json')]).then(()=>FSJ.S.c.titulo)");ok(n=='Prueba jat','y con ella vuelve la canción')
    # compartir desde otra aplicación
    sh('mkdir -p /sdcard/Music');adb('push','/tmp/Prueba_jat.mp3','/sdcard/Music/Compartida.mp3');sh('content call --uri content://media --method scan_volume --arg external_primary');time.sleep(5);i=re.search(r'_id=(\d+)',sh("content query --uri content://media/external/audio/media --projection _id"))
    if i:sh(f"su 2000 am start -a android.intent.action.SEND -d content://media/external/audio/media/{i[1]} -t audio/mpeg --grant-read-uri-permission --eu android.intent.extra.STREAM content://media/external/audio/media/{i[1]} -n {P}/.MainActivity");ok(espera(lambda:any('Compartida' in j['nombre'] for j in trab()),40),'recibe una canción compartida');js("JSON.parse(JAT.trabajos()).forEach(j=>JAT.quitar(j.id))");time.sleep(1);ok(not trab(),'se puede quitar de la fila')
    # acostado
    sh('settings put system accelerometer_rotation 0; settings put system user_rotation 1');time.sleep(4);foto('8-acostado');ok(js('document.documentElement.scrollWidth<=innerWidth&&document.documentElement.scrollHeight<=innerHeight'),'acostado también cabe');sh('settings put system user_rotation 0')
try:todo()
except Exception:ok(False,'se cortó: '+traceback.format_exc()[-700:]);foto('falla');motivos()
g=adb('logcat','-d').decode('utf8','replace').splitlines();open('capturas/log.txt','w').write('\n'.join([l for l in g if re.search('FSJAT|AndroidRuntime|jat.fingerstyle.*(died|kill)|Killing|Force stopping|F DEBUG|F libc|chromium: \\[|ForegroundService',l) and 'StrictMode' not in l][-250:]))
ok(not any('FATAL EXCEPTION' in l for l in g if 'AndroidRuntime' in l),'sin caídas');L.write(f'\nfallas: {mal}\n');L.close();sys.exit(mal>0)
