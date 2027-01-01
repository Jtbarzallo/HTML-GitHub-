// Carpetas de canciones: por artista o por canción, de la A a la Z y con buscador. Sirve para Piano JAT y Fingerstyle JAT (lo reparte repartir.py).
// mias: [{t: título, n: nombre del archivo, a: artista si se sabe}] · abrir(mia) · buscar(título, artista)
const CAT_LL=t=>' '+String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim()+' ',CAT_K=new Intl.Collator('es',{numeric:true,sensitivity:'base'}),CAT_O=t=>CAT_LL(t).trim()||'~';
const CAT_R=/ (?:easy|facil|piano|guitar|guitarra|solo|tab|tabs|tablatura|partitura|cover|version|arr|arreglo|acoustic|acustica|fingerstyle|sheet|music|intermediate|advanced|beginner|original|de|by|for|[0-9]+)(?= )/g; // palabras que traen los archivos y no son del nombre
function juntarCanciones(pedidas,mias){
  const M=mias.map(m=>({m,z:CAT_LL(m.t+' '+(m.n||'')+' '+(m.a||'')),k:CAT_LL(CAT_LL(m.t).replace(CAT_R,' ')),u:0})),L=[],AR=pedidas.map(p=>[p[0],CAT_LL(p[0].replace(/^Los |\(.*/g,''))]);
  for(const[a,l]of pedidas){const ar=AR.find(x=>x[0]===a)[1];for(const[t,w]of l){const q=CAT_LL(t),una=q.trim().split(' ').length<3;
    const s=M.filter(x=>!x.u&&(w&&w.split(' ').every(k=>x.z.includes(k))||x.z.includes(q)&&(x.k===CAT_LL(q.replace(CAT_R,' '))||x.z.includes(ar)||!una&&x.k.startsWith(q)&&!AR.some(o=>o[1]!==ar&&x.z.includes(o[1])))));
    if(s.length)for(const x of s){x.u=1;L.push({t:s.length>1?x.m.t:t,a,m:x.m})}else L.push({t,a})}}
  for(const x of M)if(!x.u){const ar=AR.find(o=>x.z.includes(o[1]));L.push({t:x.m.t,a:ar?ar[0]:x.m.a||'',m:x.m})}
  return L}
function catalogo(caja,{pedidas,mias,abrir,buscar,modo='a',alModo=()=>{}}){
  const L=juntarCanciones(pedidas,mias),el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e},cu=n=>n+(n===1?' canción':' canciones');
  const orden=l=>l.sort((x,y)=>CAT_K.compare(CAT_O(x.t),CAT_O(y.t))||CAT_K.compare(x.a,y.a)),fila=(x,con)=>{const b=el('button','cat-c'+(x.m?' mia':''),(x.m?'✔ ':'♪ ')+x.t),d=x.m?(con&&x.a?x.a+' · guardada':'guardada: tocar para abrir'):con&&x.a?x.a+' · buscar':'buscar en MuseScore';b.append(el('small','',d));b.onclick=()=>x.m?abrir(x.m):buscar(x.t,x.a.replace(/\(.*|La La Land/,'').trim());return b};
  const dos=el('div','cat-dos'),pa=el('button','','Por artista'),pc=el('button','','Por canción'),q=el('input'),inf=el('p','cat-n'),res=el('div');q.type='search';q.placeholder='Buscar artista o canción';q.setAttribute('aria-label',q.placeholder);q.autocomplete='off';inf.setAttribute('role','status');dos.append(pa,pc);caja.replaceChildren(dos,q,inf,res);caja.classList.add('cat');
  const pinta=()=>{pa.setAttribute('aria-pressed',modo==='a');pc.setAttribute('aria-pressed',modo==='c');res.replaceChildren();const w=CAT_LL(q.value).trim().split(' ').filter(Boolean);
    if(w.length){const l=orden(L.filter(x=>{const z=CAT_LL(x.t+' '+x.a);return w.every(k=>z.includes(k))}));inf.textContent=l.length?cu(l.length):'No está en la lista. Pruebe con otra palabra.';res.append(...l.map(x=>fila(x,true)));return}
    const G=new Map();for(const x of L){const k=modo==='a'?x.a||'Sin artista':/^[a-z]/.test(CAT_O(x.t))?CAT_O(x.t)[0].toUpperCase():'0 a 9';G.has(k)?G.get(k).push(x):G.set(k,[x])}
    const ks=[...G.keys()].sort((x,y)=>(x==='Sin artista')-(y==='Sin artista')||CAT_K.compare(x,y));inf.textContent=cu(L.length)+' en '+ks.length+' carpetas';
    for(const k of ks){const d=el('details'),s=el('summary'),l=orden(G.get(k)),n=l.filter(x=>x.m).length;s.append(el('span','cat-f'),el('b','',k),el('small','',l.length+(n?' · ✔ '+n:'')));s.setAttribute('aria-label',k+', '+cu(l.length)+(n?', '+n+' guardadas':''));d.append(s);d.ontoggle=()=>{if(d.open&&d.children.length<2)d.append(...l.map(x=>fila(x,modo==='c')))};res.append(d)}};
  pa.onclick=()=>{q.value='';alModo(modo='a');pinta()};pc.onclick=()=>{q.value='';alModo(modo='c');pinta()};q.oninput=pinta;pinta()}
