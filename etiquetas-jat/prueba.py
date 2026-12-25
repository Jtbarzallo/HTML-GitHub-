import asyncio,subprocess,re,json
from playwright.async_api import async_playwright
U='file://'+__import__("os").path.abspath("index.html")+''
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(); c=await b.new_context(viewport={'width':1000,'height':1250},accept_downloads=True); g=await c.new_page()
    er=[]; g.on('pageerror',lambda e:er.append(str(e)))
    await g.add_init_script("window.print=()=>{window.__p=1}")
    await g.goto(U)
    casos=["BATAN SHOPPING 80 CAJAS","batan shopping 80","80 cajas para Mall del Rio","LOCAL 5 80 CAJAS","BATAN DEL 15 AL 20","MALL DEL SUR 3 CAJAS","SAN LUIS","0 CAJAS","BATAN 0 CAJAS","BATAN DEL 9 AL 3","X 5000 CAJAS","BATAN 80CAJAS","MALL DEL RIO DEL 1 AL 7","BATAN: 1 CAJA","80 CAJAS BATAN"]
    for t in casos: print(t,'=>',await g.evaluate("t=>JSON.stringify(leer(t))",t))
    # límites: ningún texto se sale de su mitad, ni toca el número ni otra línea
    nombres=["BATAN SHOPPING","MALL","QUICENTRO SHOPPING SUR","SAN MARINO SHOPPING GUAYAQUIL","SUPERCALIFRAGILISTICO","CENTRO COMERCIAL EL JARDIN PLANTA BAJA LOCAL 24","ÑANDÚ & CÍA <B>","WWWWWWWWWWWWWWWW","A","UNO DOS TRES CUATRO CINCO SEIS SIETE OCHO NUEVE DIEZ ONCE DOCE"]
    for W,H in[(50,25),(100,50),(100,25),(40,40)]:
      bad=await g.evaluate("""([ns,W,H])=>{datos.ancho=W;datos.alto=H;const mal=[];const d=document.createElement('div');document.body.append(d);
       for(const n of ns)for(const par of[[1,2],[79,80],[12345,99999]]){d.innerHTML=etiqueta(n,par);const s=d.firstChild,S=s.getBoundingClientRect(),q=S.width/W;const ts=[...s.querySelectorAll('text')];const c=ts.length/2;
        ts.forEach((t,i)=>{const r=t.getBoundingClientRect(),m=i<c?0:1,l=S.left+m*S.width/2,R=l+S.width/2;const fs=+t.getAttribute('font-size')*Math.min(W/50,H/25)*q;const base=r.bottom;
          if(r.left<l+.5||r.right>R-.5)mal.push([n,par,'ancho']);t._y=+t.getAttribute('y');t._f=+t.getAttribute('font-size')});
        for(let i=1;i<c;i++)if(ts[i]._y-ts[i]._f*.74<ts[i-1]._y+ (i==c-1?ts[i-1]._f*.05:0))mal.push([n,par,'choca',i]);}
       d.remove();return mal}""",[nombres,W,H]); print(W,H,'problemas:',bad)
    await g.evaluate("datos.ancho=50;datos.alto=25;medidas()")
    await g.fill('#texto',"BATAN SHOPPING 80 CAJAS\nQUICENTRO SHOPPING SUR 7 CAJAS"); await g.click('#imprimir')
    await g.pdf(path='/tmp/e.pdf',width='50mm',height='25mm')
    print(subprocess.run("pdfinfo /tmp/e.pdf|grep -E 'Pages|size'; pdftotext /tmp/e.pdf - |grep -xE '[0-9]+'|tr '\\n' ' '",shell=True,capture_output=True,text=True).stdout)
    async with g.expect_download() as d: await g.evaluate("dispatchEvent(new Event('afterprint'))")
    await (await d.value).save_as('/tmp/r.json')
    await g.evaluate("localStorage.clear()"); await g.reload(); print('vacio',await g.locator('.fila').count())
    g.on('dialog',lambda x:asyncio.ensure_future(x.accept()))
    await g.set_input_files('#archivo','/tmp/r.json'); await g.wait_for_timeout(300); print('recuperado',await g.locator('.fila').count())
    open('/tmp/m.json','w').write('{"a":1}'); await g.set_input_files('#archivo','/tmp/m.json'); await g.wait_for_timeout(300); print('tras malo',await g.locator('.fila').count())
    await g.fill('#texto',"BATAN SHOPPING 80 CAJAS\nQUICENTRO SHOPPING SUR 7 CAJAS"); await g.screenshot(path='/tmp/app.png',full_page=True)
    await g.fill('#texto',"X 2000 CAJAS"); print('ms 2000:',await g.evaluate("()=>{const t=performance.now();hojas(leer('X 2000 CAJAS'));return performance.now()-t}"))
    print('errores',er); await b.close()
asyncio.run(main())
