// Piano JAT — JanOceans, dic 2026
{
const $=i=>document.getElementById(i),NM=['Do','Do♯','Re','Re♯','Mi','Fa','Fa♯','Sol','Sol♯','La','La♯','Si'];
const blk=m=>[1,3,6,8,10].includes(m%12),wi=m=>Math.floor(m/12)*7+[0,0,1,1,2,3,3,4,4,5,5,6][m%12];
const store={get(k,d){try{return JSON.parse(localStorage.getItem('pj_'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('pj_'+k,JSON.stringify(v));return true}catch{return false}}};

/* ---------- lectura de archivos ---------- */
async function unzip(buf){ // .mxl = zip
  const d=new DataView(buf),u=new Uint8Array(buf);let e=buf.byteLength-22;
  while(e>=0&&d.getUint32(e,true)!==0x06054b50)e--;
  if(e<0)throw Error('El archivo está dañado o no se bajó completo.');
  let p=d.getUint32(e+16,true),f={};
  for(let n=d.getUint16(e+10,true);n--;){
    const nl=d.getUint16(p+28,true),o=d.getUint32(p+42,true),name=new TextDecoder().decode(u.subarray(p+46,p+46+nl));
    const s=o+30+d.getUint16(o+26,true)+d.getUint16(o+28,true);
    f[name]={z:d.getUint16(p+10,true),b:u.slice(s,s+d.getUint32(p+20,true))};
    p+=46+nl+d.getUint16(p+30,true)+d.getUint16(p+32,true)}
  const read=async x=>x.z?new Uint8Array(await new Response(new Blob([x.b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()):x.b;
  const c=f['META-INF/container.xml'];let n=c&&/full-path="([^"]+)"/.exec(text(await read(c)))?.[1];
  if(!f[n])n=Object.keys(f).find(k=>/\.(music)?xml$/i.test(k)&&!/^META/.test(k));
  if(!n)throw Error('Ese archivo no trae una partitura XML adentro.');
  return read(f[n])}
const text=b=>new TextDecoder(b[0]===0xff&&b[1]===0xfe?'utf-16le':b[0]===0xfe&&b[1]===0xff?'utf-16be':'utf-8').decode(b);

function parseXML(s,name){
  const x=new DOMParser().parseFromString(s,'text/xml');
  if(x.querySelector('parsererror')||!x.querySelector('score-partwise'))throw Error('No es un XML de partitura (MusicXML).');
  const t=(e,q)=>e.querySelector(q)?.textContent.trim(),num=(e,q,d)=>{const v=parseFloat(t(e,q));return isFinite(v)?v:d};
  let parts=[...x.querySelectorAll('score-partwise>part')];
  const pn=parts.filter(p=>num(p,'attributes>staves',1)>1);
  if(pn.length)parts=pn;
  const R=[],len=[],tempo=[],rep=[],sig=[];let ts=[4,4];
  parts.forEach((p,pi)=>{let div=1,tr=0;
    [...p.children].filter(e=>e.tagName==='measure').forEach((m,i)=>{
      let c=0,mx=0,last=0;R[i]??=[];len[i]??=0;tempo[i]??=[];rep[i]??={};const fx=()=>{if(!pi)sig[i]=ts};
      for(const e of m.children){const g=e.tagName;
        if(g==='attributes'){div=num(e,'divisions',div);if(!pi&&e.querySelector('time>beats'))ts=[num(e,'time>beats',4),num(e,'time>beat-type',4)];if(e.querySelector('transpose'))tr=num(e,'transpose>chromatic',0)+12*num(e,'transpose>octave-change',0)}
        else if(g==='backup')c-=num(e,'duration',0)/div;
        else if(g==='forward'){c+=num(e,'duration',0)/div;mx=Math.max(mx,c)}
        else if(g==='direction'||g==='sound'){
          let v=parseFloat((g==='sound'?e:e.querySelector('sound[tempo]'))?.getAttribute('tempo'));
          if(!v){v=num(e,'metronome>per-minute',0)*({whole:4,half:2,quarter:1,eighth:.5,'16th':.25}[t(e,'beat-unit')]||1)*(e.querySelector('beat-unit-dot')?1.5:1)}
          if(v>0)tempo[i].push([c,v])}
        else if(g==='barline'&&!pi){const r=e.querySelector('repeat'),en=e.querySelector('ending');
          if(r)r.getAttribute('direction')==='forward'?rep[i].f=1:rep[i].b=+r.getAttribute('times')||2;
          if(en&&en.getAttribute('type')==='start')rep[i].e=(en.getAttribute('number')||'1').split(/[ ,]+/).map(Number);
          if(en&&en.getAttribute('type')!=='start')rep[i].x=1}
        else if(g==='note'){
          if(e.querySelector('grace,cue'))continue;
          const d=num(e,'duration',0)/div,ch=e.querySelector('chord'),at=ch?last:c;
          if(!ch){last=c;c+=d;mx=Math.max(mx,c)}
          const st=t(e,'pitch>step');if(!st)continue;
          const k=12*(num(e,'octave',4)+1)+{C:0,D:2,E:4,F:5,G:7,A:9,B:11}[st]+Math.round(num(e,'alter',0))+tr;
          const ty=[...e.querySelectorAll('tie')].map(q=>q.getAttribute('type'));
          R[i].push({a:at,d,k,p:pi,h:pn.length?(num(e,'staff',1)>1?1:0):-1,ts:ty.includes('stop'),f:+t(e,'fingering')||0})}}
      fx();len[i]=Math.max(len[i],mx)})});
  if(!pn.length){const av=parts.map((_,pi)=>{const a=R.flat().filter(n=>n.p===pi);return a.reduce((s,n)=>s+n.k,0)/(a.length||1)});
    for(const n of R.flat())n.h=parts.length>1?(av[n.p]<57?1:0):0}
  // repeticiones y casillas de 1.ª y 2.ª vez
  const ord=[];let st=0,pass=1,end=null;
  for(let i=0;i<R.length&&ord.length<5000;){
    if(rep[i].f&&i!==st){st=i;pass=1}
    if(rep[i].e)end=rep[i].e;
    const skip=end&&!end.includes(pass);if(!skip)ord.push(i);
    const r=rep[i],cl=r.x;
    if(!skip&&r.b&&pass<r.b){pass++;end=null;i=st;continue}
    if(cl)end=null;
    if(!skip&&r.b){st=i+1;pass=1}
    i++}
  const N=[],B=[],Q=[],open={};let sec=0,bpm=tempo.flat()[0]?.[1]||100;
  for(const i of ord){B.push(sec);
    const T=[[0,bpm],...tempo[i].filter(q=>q[0]<=len[i]).sort((a,b)=>a[0]-b[0])];
    const at=q=>{let s=0;for(let j=0;j<T.length;j++){const a=T[j][0],b=Math.min(q,T[j+1]?.[0]??1e9);if(b>a)s+=(b-a)*60/T[j][1]}return sec+s};
    for(const n of [...R[i]].sort((a,b)=>a.a-b.a)){const a=at(n.a),z=at(n.a+n.d),key=n.p+'_'+n.h+'_'+n.k,o=open[key];
      if(n.ts&&o&&Math.abs(o[0]+o[1]-a)<.03)o[1]=z-o[0];
      else if(z>a)N.push(open[key]=[a,z-a,n.k,n.h,n.f])}
    const[bb,bt]=sig[i]||[4,4],cm=bt>=8&&bb%3===0&&bb>3,bl=(cm?3:1)*4/bt,nb=cm?bb/3:bb,sk=Math.max(0,Math.round(nb-len[i]/bl));
    for(let j=0;j*bl<len[i]-.01;j++)Q.push([at(j*bl),sk+j+1]);
    sec=at(len[i]);bpm=T.at(-1)[1]}
  const title=t(x,'work>work-title')||t(x,'movement-title')||'';
  return fin(/^(untitled|sin t|title|score)/i.test(title)||!title?name:title,N,B,Q)}

function parseMIDI(buf,name){
  const d=new DataView(buf);let p=14;const nt=d.getUint16(10),tpq=d.getUint16(12);
  if(tpq&0x8000)throw Error('Ese MIDI usa un formato de tiempo que todavía no leo.');
  const tr=[],tp=[];let sig=4;
  for(let i=0;i<nt&&p+8<=d.byteLength;i++){
    const end=p+8+d.getUint32(p+4);p+=8;let t=0,rs=0;const on={},ns=[];
    const vl=()=>{let v=0,b;do{b=d.getUint8(p++);v=v<<7|b&127}while(b&128);return v};
    while(p<end&&p<d.byteLength){t+=vl();let b=d.getUint8(p);if(b&128){p++;if(b<0xf0)rs=b}else b=rs;
      if(b===0xff){const y=d.getUint8(p++),l=vl();if(y===0x51)tp.push([t,(d.getUint8(p)<<16|d.getUint16(p+1))/1e6]);if(y===0x58&&t===0)sig=d.getUint8(p)*4/2**d.getUint8(p+1);p+=l}
      else if(b>=0xf0)p+=vl();
      else{const c=b>>4,a=d.getUint8(p++),v=c===12||c===13?0:d.getUint8(p++);
        if((c===8||c===9)&&(b&15)!==9){const q=(b&15)*128+a;if(on[q]){on[q][1]=t;delete on[q]}if(c===9&&v)ns.push(on[q]=[t,t+tpq,a])}}}
    p=end;if(ns.length)tr.push(ns)}
  tp.sort((a,b)=>a[0]-b[0]);if(!tp[0]||tp[0][0]>0)tp.unshift([0,.5]);
  const at=q=>{let s=0;for(let j=0;j<tp.length&&tp[j][0]<q;j++)s+=(Math.min(q,tp[j+1]?.[0]??1e15)-tp[j][0])/tpq*tp[j][1];return s};
  const av=tr.map(a=>a.reduce((s,n)=>s+n[2],0)/a.length),two=tr.length===2?(av[0]>=av[1]?[0,1]:[1,0]):null;
  const N=tr.flatMap((a,i)=>a.map(n=>{const s=at(n[0]);return[s,Math.max(.05,at(n[1])-s),n[2],two?two[i]:n[2]<60?1:0]}));
  const mx=Math.max(0,...tr.flat().map(n=>n[1])),B=[];for(let q=0;q<mx;q+=tpq*sig)B.push(at(q));const Q=[];for(let q=0,j=0;q<mx;q+=tpq,j++)Q.push([at(q),j%Math.max(1,Math.round(sig))+1]);
  return fin(name,N,B,Q)}

function fin(t,N,B,Q){const seen={};
  N=N.filter(n=>n[2]>=21&&n[2]<=108).sort((a,b)=>a[0]-b[0]||a[2]-b[2]).filter(n=>{const k=n[0].toFixed(2)+'_'+n[2];return seen[k]?0:seen[k]=1}).map(n=>[+n[0].toFixed(3),+n[1].toFixed(3),n[2],n[3],...(n[4]>0&&n[4]<6?[n[4]]:[])]);
  if(!N.length)throw Error('La partitura no tiene notas que se puedan tocar en piano.');
  return{t:String(t).slice(0,90),n:N,b:B.map(v=>+v.toFixed(3)),q:(Q||[]).map(v=>[+v[0].toFixed(3),v[1]])}}

/* ---------- qué dedo usar: busca la digitación más cómoda (tabla de distancias de la mano) ---------- */
const SP={12:[-5,-3,1,5,8,10],13:[-4,-2,3,7,10,12],14:[-3,-1,5,9,12,14],15:[-1,1,7,10,13,15],23:[1,1,1,2,3,5],24:[1,1,3,4,5,7],25:[2,2,5,6,8,10],34:[1,1,1,2,2,4],35:[1,1,3,4,5,7],45:[1,1,1,2,3,5]};
const COMB=[0,1,2,3,4,5].map(k=>{const o=[];for(let m=0;m<32;m++){const a=[1,2,3,4,5].filter(f=>m>>f-1&1);if(a.length===k)o.push(a)}return o});
function pair(k1,f1,k2,f2){let d=k2-k1;if(f1===f2)return d?5+Math.abs(d)*.6:0;if(!d)return 3;if(f1>f2){const q=f1;f1=f2;f2=q;d=-d}
  const t=SP[f1*10+f2];let c=0;if(d<t[0])c+=10+(t[0]-d)*3;if(d<t[1])c+=(t[1]-d)*2;if(d<t[2])c+=t[2]-d;if(d>t[3])c+=d-t[3];if(d>t[4])c+=(d-t[4])*2;if(d>t[5])c+=10+(d-t[5])*3;
  if(f1===1&&d<0)c+=1;return c}
function fingers(N){for(const h of[0,1]){
  const G=[];for(const n of N)if(n[3]===h){const g=G.at(-1);g&&n[0]-g[0][0]<.04?g.push(n):G.push([n])}
  let prev=null;const back=[];
  G.forEach((g,i)=>{g.sort((a,b)=>h?b[2]-a[2]:a[2]-b[2]);g=G[i]=g.slice(0,5);const K=g.map(n=>h?-n[2]:n[2]),P=i?G[i-1]:null;
    const gap=P?g[0][0]-Math.max(...P.map(n=>n[0]+n[1])):0,w=P?1/(1+Math.max(0,gap)*2):0,cur=[];back[i]=[];
    COMB[g.length].forEach((F,a)=>{let c=0;F.forEach((f,j)=>{const b=blk(g[j][2]);c+=f===4?.4:f===5?.3:0;if(b)c+=f===1?2:f===5?.8:0;if(g[j][4]&&g[j][4]!==f)c+=60;for(let q=0;q<j;q++)c+=pair(K[q],F[q],K[j],f)});
      let best=0,bi=0;if(P){best=1e9;COMB[P.length].forEach((E,e)=>{let t=0;P.forEach((n,x)=>{const held=n[0]+n[1]>g[0][0]+.06;F.forEach((f,j)=>{const k0=h?-n[2]:n[2];t+=pair(k0,E[x],K[j],f);if(held&&E[x]===f&&k0!==K[j])t+=14})});
        t=prev[e]+t/Math.sqrt(P.length*F.length)*w;if(t<best){best=t;bi=e}})}
      cur[a]=c+best;back[i][a]=bi});
    prev=cur});
  if(!G.length)continue;let a=prev.indexOf(Math.min(...prev));
  for(let i=G.length-1;i>=0;i--){const F=COMB[G[i].length][a];G[i].forEach((n,j)=>n[5]=F[j]);a=back[i][a]}}}
const CD=['','①','②','③','④','⑤'];

async function readFile(buf,name){
  const u=new Uint8Array(buf),h=String.fromCharCode(...u.slice(0,4)),nm=name.replace(/\.[^.]+$/,'').replace(/_/g,' ');
  if(h==='MThd')return parseMIDI(buf,nm);
  if(/\.(gp|gpx|gp[345])$/i.test(name))throw Error('Es un archivo de Guitar Pro. Por ahora abro XML, MXL y MIDI.');
  if(/\.msc[zx]$/i.test(name))throw Error('Es el formato propio de MuseScore. Al bajarla escoja MusicXML.');
  if(/\.pdf$/i.test(name)||h==='%PDF')throw Error('Es un PDF, un dibujo de la partitura. Al bajarla escoja MusicXML.');
  return parseXML(text(h.startsWith('PK')?await unzip(buf):u),nm)}

/* ---------- canciones incluidas ---------- */
function himno(){const N=[],q=.55,mel=(s,t)=>s.split(' ').forEach(w=>{const[k,d]=w.split(':');N.push([t*q,d*q*.95,+k,0]);t+=+d});
  const a='64:1 64:1 65:1 67:1 67:1 65:1 64:1 62:1 60:1 60:1 62:1 64:1 ',b='62:1.5 60:.5 60:2';
  mel(a+'64:1.5 62:.5 62:2',0);mel(a+b,16);mel('62:1 62:1 64:1 60:1 62:1 64:.5 65:.5 64:1 60:1 62:1 64:.5 65:.5 64:1 62:1 60:1 62:1 55:2',32);mel(a+b,48);
  const C=[48,52],G=[43,50],F=[[C,C,C,G],[C,C,C,0],[G,G,G,G],[C,C,C,0]];
  F.forEach((f,i)=>f.forEach((c,j)=>{const t=(i*16+j*4)*q;if(c)for(const k of c)N.push([t,3.8*q,k,1]);else{for(const k of G)N.push([t,1.9*q,k,1]);for(const k of C)N.push([t+2*q,1.9*q,k,1])}}));
  return fin('Himno a la alegría (Beethoven)',N,[...Array(16)].map((_,i)=>i*4*q),[...Array(64)].map((_,i)=>[i*q,i%4+1]))}
const PRE=[['himno','Himno a la alegría','Beethoven · muy fácil'],['minueto','Minueto en Sol','Bach · fácil'],['preludio','Preludio en Do','Bach · medio'],['gymnopedie','Gymnopédie n.º 1','Satie · medio, lenta'],['elisa','Para Elisa','Beethoven · difícil']];

/* ---------- sonido ---------- */
let ac,out,bufs={},loading;const RT=[21,27,33,39,45,51,57,63,69,75,81,87,93,99,105],live=new Set;
function audio(){
  if(!ac){try{navigator.audioSession&&(navigator.audioSession.type='playback')}catch{}
    ac=new(window.AudioContext||window.webkitAudioContext)();out=ac.createDynamicsCompressor();const g=ac.createGain();g.gain.value=1.5;out.connect(g);g.connect(ac.destination)}
  if(ac.state!=='running')ac.resume();
  return loading??=Promise.all(RT.map(async k=>{const r=await fetch('s/'+(k%12===9?'A':'Ds')+(Math.floor(k/12)-1)+'.mp3');if(!r.ok)throw 0;
    const b=await r.arrayBuffer();bufs[k]=await new Promise((y,n)=>ac.decodeAudioData(b,y,n))})).catch(()=>{loading=null;say('No se pudo cargar el sonido. Revise el internet y toque otra vez.');throw 0})}
function snd(k,when,dur,vol=.8){const r=RT.reduce((a,b)=>Math.abs(b-k)<Math.abs(a-k)?b:a);if(!bufs[r])return;
  const s=ac.createBufferSource(),g=ac.createGain();s.buffer=bufs[r];s.playbackRate.value=2**((k-r)/12);
  const t=Math.max(when,ac.currentTime),e=t+Math.max(dur,.12);g.gain.setValueAtTime(vol,t);g.gain.setValueAtTime(vol,e);g.gain.exponentialRampToValueAtTime(.001,e+.35);
  s.connect(g);g.connect(out);s.start(t);s.stop(e+.4);const o={s,g};live.add(o);s.onended=()=>live.delete(o);return o}
function clk(when,strong){const o=ac.createOscillator(),g=ac.createGain(),t=Math.max(when,ac.currentTime);o.type='triangle';o.frequency.value=strong?1760:1175;g.gain.setValueAtTime(strong?.5:.3,t);g.gain.exponentialRampToValueAtTime(.001,t+.06);o.connect(g);g.connect(out);o.start(t);o.stop(t+.07);const q={s:o,g};live.add(q);o.onended=()=>live.delete(q)}
function hush(){for(const o of live){try{o.g.gain.cancelScheduledValues(0);o.g.gain.setTargetAtTime(0,ac.currentTime,.03);o.s.stop(ac.currentTime+.2)}catch{}}live.clear()}

/* ---------- estado ---------- */
let rk={},rl={},rs=false;let S,id='himno',dur=1,pos=0,on=false,busy=false,p0=0,t0=0,ix=0,rate=store.get('rate',1),hand=0,wait=false,A=null,Z=null,need=null,zoom=false,met=store.get('met',false),iq=0,ls=null,lo=48,hi=84,cam=0,mt,down=new Map,bad=new Map;
let cant=false;const mineH=n=>(!hand||n[3]===hand-1)&&!(cant&&n.mel);
const APP=window.JAT;let desp=false; // APP: cuando corre como aplicación de Android
const say=(m,ms=4500)=>{$('msg').textContent=m;$('msg').hidden=false;clearTimeout(mt);if(ms)mt=setTimeout(()=>$('msg').hidden=true,ms)};
const find=t=>{let a=0,b=S.n.length;while(a<b){const m=a+b>>1;S.n[m][0]<t-1e-4?a=m+1:b=m}return a};
function seek(t){pos=Math.max(-1.2,Math.min(t,dur));rs=true;need=null;ix=find(pos);iq=fq(pos);if(ac)hush();mark()}
const fq=t=>{const i=S.q.findIndex(q=>q[0]>=t-1e-4);return i<0?S.q.length:i};
function mark(){p0=pos;t0=ac?ac.currentTime:0}
function setSong(s,i,at){ls=null;s={...s,q:s.q||[],n:s.n.map(n=>{n=[...n];n[4]??=0;return n})};fingers(s.n);{let u=null;for(const n of s.n)if(n[3]===0){if(u&&n[0]-u[0]<.04){if(n[2]>u[2]){u.mel=0;n.mel=1;u=n}}else if(u&&n[2]<u[2]-4&&n[0]<u[0]+u[1]-.05)continue;else{n.mel=1;u=n}}}cant=false;can=null;S=s;id=i;dur=Math.max(...s.n.map(n=>n[0]+n[1]))+.5;A=Z=null;const k=s.n.map(n=>n[2]);lo=Math.min(...k);hi=Math.max(...k);
  while(blk(lo))lo--;while(blk(hi))hi++;while(wi(hi)-wi(lo)<13){if(hi<108)hi++;if(lo>21)lo--;while(blk(lo))lo--;while(blk(hi))hi++}
  pause();cam=-1;seek(at??-1.2);$('ttl').textContent=s.t;store.set('last',i);ui()}
async function play(){if(on||busy)return pause();
  busy=true;ui();const l=Object.keys(bufs).length===RT.length;if(!l)say('Cargando el piano…',0);
  try{await audio()}catch{busy=false;ui();return}
  if(mic()){if(!await micTry(ls?'learn':'wait')){busy=false;ui();say($('mn').textContent,9000);return}$('mt').textContent='Le escucho'}else micClose();
  if(!busy){micClose();return}busy=false;if(!l)$('msg').hidden=true;if(ls?.done)step();else if(pos>=(Z??dur)-.01)seek(A??-1.2);on=true;ix=find(pos);iq=fq(pos);mark();ui()}
function pause(){if(on&&!need&&ac)pos=Math.min(dur,p0+(ac.currentTime-t0)*eff());on=busy=false;need=null;micClose();if(ac)hush();store.set('pos',Math.max(0,pos));ui()}
function ui(){if(APP&&desp!==(on||!!ls))APP.despierta(desp=on||!!ls);if(S)shade();$('play').textContent=busy?'Cargando':on?'❚❚ Pausa':'▶ Tocar';$('so').textContent=Math.round(rate*100)+' %';$('hand').textContent=['Dos manos','Solo derecha','Solo izquierda'][hand];
  $('wait').setAttribute('aria-pressed',wait);$('metro').setAttribute('aria-pressed',met);$('learn').setAttribute('aria-pressed',!!ls);$('les').hidden=!ls;for(const k of['hand','wait','loop'])$(k).hidden=!!ls;for(const k of['sm','sf'])$(k).disabled=!!ls;$('loop').textContent=A==null?'Repetir parte':Z==null?'Marcar final':'Quitar repetir';$('loop').setAttribute('aria-pressed',A!=null);$('zoom').textContent=zoom?'Teclas grandes':'Ver todo'}

/* el reloj: agenda los sonidos un poco antes */
function tick(){if(!on||need)return;pos=p0+(ac.currentTime-t0)*eff();
  const lim=wait?pos:pos+.15*rate,end=Z??dur;
  while(iq<S.q.length&&S.q[iq][0]<=lim&&S.q[iq][0]<end){if(met&&!mic())clk(t0+(S.q[iq][0]-p0)/rate,S.q[iq][1]===1);iq++}
  while(ix<S.n.length&&S.n[ix][0]<=lim&&S.n[ix][0]<end){const n=S.n[ix];
    if(wait&&mineH(n)){const g=[];let j=ix;for(;j<S.n.length&&S.n[j][0]-n[0]<.04;j++){const m=S.n[j];if(mineH(m))g.push(m[2]);else if(!mic()&&!(cant&&m.mel))snd(m[2],ac.currentTime,m[1]/rate,.55)}
      ix=j;pos=n[0];need=new Set(g);grp=g;prevV={};return}
    if(mineH(n))snd(n[2],t0+(n[0]-p0)/rate,n[1]/rate,n[3]?.62:.85);else if(wait&&!mic()&&!(cant&&n.mel))snd(n[2],ac.currentTime,n[1]/rate,.5);
    ix++}
  if(pos>=end){if(ls)stepDone();else if(Z!=null)seek(A);else{pause();seek(-1.2);say(wait?'¡Terminó la canción! Muy bien.':'Fin de la canción.')}}}
setInterval(tick,20);

/* ---------- oído: reconoce las notas del piano por el micrófono ---------- */
let TU=0,TH=6e-5;const Hz=k=>440*2**((k-69+TU/100)/12),FF={};
function spec(x,n){ // espectro de las últimas n muestras (FFT con ventana de Hann)
  const T=FF[n]??={w:Float32Array.from({length:n},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/n)),c:Float32Array.from({length:n/2},(_,i)=>Math.cos(2*Math.PI*i/n)),s:Float32Array.from({length:n/2},(_,i)=>Math.sin(2*Math.PI*i/n)),re:new Float32Array(n),im:new Float32Array(n)},{re,im,c,s}=T,o=x.length-n;
  for(let i=0,j=0;i<n;i++){re[j]=x[o+i]*T.w[i];im[j]=0;let b=n>>1;while(j&b){j^=b;b>>=1}j|=b}
  for(let L=2;L<=n;L*=2){const h=L/2,q=n/L;for(let i=0;i<n;i+=L)for(let j=0;j<h;j++){const a=i+j,b=a+h,r=re[b]*c[j*q]+im[b]*s[j*q],m=im[b]*c[j*q]-re[b]*s[j*q];re[b]=re[a]-r;im[b]=im[a]-m;re[a]+=r;im[a]+=m}}
  const M=new Float32Array(n/2);for(let i=0;i<n/2;i++)M[i]=Math.hypot(re[i],im[i])*4/n;return M}
function ear(x,sr){ // x: 16384 muestras. Devuelve peak(f) = fuerza de un pico real en esa frecuencia, 0 si no hay
  const A=spec(x,16384),B=spec(x,8192),memo={};
  return(f,lo)=>{const key=f.toFixed(1)+(lo?1:0);if(key in memo)return memo[key];const M=lo?A:B,bw=sr/(lo?16384:8192),c=f/bw;if(c>M.length-4)return memo[key]=0;
    if(f*.0595<1.9*bw)return memo[key]=-1; // demasiado grave para distinguirlo
    const r=Math.max(1,c*.0235),a=Math.round(c-r),b=Math.round(c+r);let m=0,mi=a;for(let i=a;i<=b;i++)if(M[i]>m){m=M[i];mi=i}
    if(mi<2||M[mi-1]>m||M[mi+1]>m)return memo[key]=0;
    const s=[];for(let i=Math.floor(c*.84);i<=c*1.19+3;i++)s.push(M[i]);s.sort((p,q)=>p-q);
    return memo[key]=m>6*s[s.length*.4|0]&&m>TH?m:0}}
function note(pk,k,others=[]){ // fuerza de la nota k, 0 si no suena. others: notas que se permite que suenen a la vez
  const f=Hz(k),lo=k<57,H=[];for(let h=1;h<=8;h++)H[h]=h*f>5200?-1:pk(h*f*Math.sqrt(1+4e-4*h*h)/Math.sqrt(1+4e-4),lo);
  const ok=h=>H[h]>0,res=h=>H[h]>=0,top=Math.max(...H.slice(1,7));if(!(top>0))return 0;
  const od=[1,3,5].filter(h=>res(h)),on=od.filter(h=>ok(h)&&H[h]>top*.015).length,all=[1,2,3,4,5,6].filter(res),n=all.filter(h=>ok(h)&&H[h]>top*.01).length;
  if(k<57){if(n<Math.min(4,all.length)||on<Math.min(2,od.length))return 0}
  else if(!ok(1)||H[1]<top*.05||k<84&&n<Math.min(k<72?3:2,all.length))return 0;
  if(k>=57&&k<72&&![3,5].some(ok))return 0;
  // ¿es en realidad un armónico de una nota más grave?
  const exp=q=>others.some(o=>{const r=q/Hz(o),h=Math.round(r);return h>0&&h<12&&Math.abs(r/h-1)<.02});
  let sub=0;for(const q of[.5,1.5,1/3,2/3,4/3,2.5]){const g=q*f;if(!exp(g)){const v=pk(g,lo||g<600),ref=q<1?H[1]:Math.max(H[1],H[2]||0);if(v>.12*Math.max(ref,top*.3))sub++}}
  if(sub>=(k<48?3:k<84?2:1)||sub&&pk(.5*f,true)>.5*top&&!exp(.5*f))return 0;
  for(const d of[-2,-1,1,2])if(!others.includes(k+d)&&pk(Hz(k+d),lo)>3*Math.max(H[1],top*.3))return 0;
  let s=0;for(let h=1;h<=6;h++)if(ok(h))s+=H[h];return s}

let inp='touch',ms=null,an=null,mb=null,lsn=false,ons=[],used=0,env=[],vis=0,prevV={},ring=new Map,grp=[],heard='',hT=0,chk=0,lastOk=0,cal=store.get('cal',null);
if(cal){TU=cal.tu;TH=cal.th}
const mic=()=>wait&&inp==='mic',eff=()=>rate*(mic()?2.2:1); // con el micrófono la pantalla corre más para no frenarlo
async function micOpen(){if(ms)return;
  if(!navigator.mediaDevices?.getUserMedia)throw Error('no');
  try{navigator.audioSession&&(navigator.audioSession.type='play-and-record')}catch{}
  ms=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
  if(ac.state!=='running')await ac.resume();
  const s=ac.createMediaStreamSource(ms);an=ac.createAnalyser();an.fftSize=16384;mb=new Float32Array(16384);const z=ac.createGain();z.gain.value=0;s.connect(an);an.connect(z);z.connect(ac.destination);an.src=s;lsn=true;ons=[];env=[];used=0;ring.clear();$('mic').hidden=false}
function micClose(){if(!ms)return;ms.getTracks().forEach(t=>t.stop());try{an.src.disconnect();an.disconnect()}catch{}ms=an=null;lsn=false;$('mic').hidden=true;
  try{navigator.audioSession&&(navigator.audioSession.type='playback')}catch{}}
function level(){ // golpe nuevo = el volumen sube de pronto
  an.getFloatTimeDomainData(mb);const t=ac.currentTime;let e=0;for(let i=mb.length-1024;i<mb.length;i++)e+=mb[i]**2;e=Math.sqrt(e/1024);vis=Math.max(e,vis*.8);
  const mn=Math.min(...env.slice(-5).map(q=>q[1]),1);if(e>.0015&&e>mn*1.4&&env.length>2&&t-(ons.at(-1)??-1)>.11){ons.push(t);chk=t+.24}
  env.push([t,e]);if(env.length>12)env.shift();if(ons.length>30)ons.shift();return t}
function listen(){if(!lsn||calib)return;const t=level();$('ml').style.width=Math.min(100,Math.round(Math.sqrt(vis)*260))+'%';
  if(lq&&lmic){if(chk&&t>chk){chk=0;if(performance.now()<lesp)return;const pk=ear(mb,ac.sampleRate),m=lq.n[lq.i].m;if(note(pk,m))return lresp(m);let b=0,bk=0;for(let k=36;k<=96;k++){const v=note(pk,k);if(v>b){b=v;bk=k}}if(bk)lresp(bk)}return}
  if(!need){prevV={};return}
  const pk=ear(mb,ac.sampleRate);for(const[k,q]of ring)if(t-q>5)ring.delete(k);
  const oth=[...grp,...ring.keys()];
  for(const k of[...need]){const v=note(pk,k,oth),rep=ring.has(k)&&!ons.some(o=>o>used+.07);
    if(v&&prevV[k]&&!rep){need.delete(k);lastOk=t;heard='';$('mt').textContent='Bien: '+NM[k%12]}prevV[k]=v}
  if(!need.size){const o=ons.find(o=>o>used+.07);used=o??t;for(const k of grp)ring.set(k,t);need=null;prevV={};pos+=.001;mark();return}
  if(chk&&t>chk){chk=0;if(t-lastOk>.3){let b=0,bk=0;for(let k=36;k<=96;k++){if(ring.has(k))continue;const v=note(pk,k);if(v>b){b=v;bk=k}}
    if(bk&&!grp.includes(bk)){bad.set(bk,performance.now()+700);$('mt').textContent='Oí '+NM[bk%12]+'. Busque '+[...need].map(k=>NM[k%12]).join(' y ')}}}}
setInterval(listen,45);

/* calibrar: cinco teclas para aprender la afinación y el volumen de ese piano */
let calib=null;const CK=[48,55,60,67,72],CN=['Do, a la izquierda del Do central','Sol, a la izquierda del Do central','Do central, el del medio del piano','Sol, a la derecha del Do central','Do, a la derecha del Do central'];
function ck(k){let w='',b='';for(let m=41;m<=79;m++){const x=(wi(m)-wi(41))*14;if(!blk(m))w+=`<rect x="${x}" y="0" width="13" height="70" rx="2" fill="${m===k?'#4fd394':'#fff'}" stroke="#1c0a0e"/>${m===60?`<circle cx="${x+6.5}" cy="62" r="3" fill="#a3142c"/>`:''}`;else b+=`<rect x="${x+9.5}" y="0" width="9" height="42" fill="#1c0a0e"/>`}
  return`<svg viewBox="0 0 322 72" style="width:100%;display:block">${w+b}</svg>`}
const calUI=m=>{$('cq').innerHTML=calib?ck(CK[calib.i]):'';$('ct').textContent=m};
async function calStart(){const go=await micTry('cal');if(!go)return;calib={i:0,r:[],bad:0,t:0};ons=[];$('dm').close();$('dc').showModal();$('ce').textContent='Cancelar';calAsk('')}
const calAsk=p=>calUI(p+'Tecla '+(calib.i+1)+' de 5: '+CN[calib.i]+'. Tóquela una vez y deje que suene.');
function calTick(){if(!calib||!lsn)return;const t=level();$('cl').style.width=Math.min(100,Math.round(Math.sqrt(vis)*260))+'%';
  if(!calib.t&&ons.length)calib.t=ons.at(-1)+.42;
  if(!calib.t||t<calib.t)return;const k=CK[calib.i],o=[TU,TH];TH=3e-5;const ok=[];let v=0;const pk=ear(mb,ac.sampleRate);
  for(let c=-90;c<=90;c+=5){TU=c;const q=note(pk,k);if(q){ok.push(c);v=Math.max(v,q)}}
  [TU,TH]=o;calib.t=0;ons=[];
  if(!ok.length){calib.bad++;if(calib.bad<3)return calAsk('No la oí bien. ');calib.bad=0}else{calib.r.push([(ok[0]+ok.at(-1))/2,v]);calib.bad=0}
  if(++calib.i<5)return calAsk(ok.length?'Muy bien. ':'La salto. ');
  const r=calib.r;calib=null;micClose();$('ce').textContent='Listo';
  if(r.length<3)return calUI('No pude oír bien el piano. Acerque el celular, baje el ruido del cuarto y pruebe otra vez.');
  const s=r.map(q=>q[0]).sort((a,b)=>a-b);TU=s[s.length>>1];TH=Math.max(3e-5,Math.min(4e-4,Math.min(...r.map(q=>q[1]))*.008));cal={tu:TU,th:TH};store.set('cal',cal);
  calUI('Calibrado. Su piano está '+(Math.abs(TU)<8?'bien afinado.':Math.round(Math.abs(TU))+' centésimas de semitono más '+(TU>0?'agudo':'grave')+' de lo normal. Ya lo tomo en cuenta.'))}
setInterval(calTick,45);

/* elegir dónde se toca y pedir permiso del micrófono */
let want='wait';
function ask(w){want=w;pause();$('mn').textContent='';$('cs').textContent=cal?'Su piano ya está calibrado. Puede repetirlo si cambia de piano.':'Opcional. Cinco teclas, menos de un minuto.';$('dm').showModal();$('dm').scrollTop=0}
async function micTry(w){$('mn').textContent='Pidiendo permiso para usar el micrófono…';store.set('pend',{w:want,t:Date.now()});
  try{await audio();await micOpen();store.set('pend',null);$('mn').textContent='';return true}
  catch(e){micClose();setTimeout(()=>store.set('pend',null),4000);let st='';try{const p=window.claude?.use&&await claude.use('permissions');st=p?await p.state('microphone'):''}catch{}
    $('mn').textContent=e?.name==='NotFoundError'?'No encontré un micrófono en este aparato.':st==='granted'?'Permiso dado. Si la página no se recarga sola, toque otra vez «En mi piano».':st==='unavailable'?'Dentro de la app de Claude no se puede usar el micrófono. Abra este mismo enlace en Safari o Chrome.':APP?'El micrófono está bloqueado. Toque otra vez y elija «Permitir». Si no le pregunta, actívelo en los ajustes del celular, en Aplicaciones, Piano JAT, Permisos.':'El micrófono está bloqueado. Permítalo para esta página en el navegador y toque otra vez. Mientras tanto puede tocar en la pantalla.';$('mn').scrollIntoView({block:'nearest'});return false}}
async function choose(i){if(i==='mic'&&!await micTry(want))return;if(want==='lee'){lmic=i==='mic';$('dm').close();if(!$('dl').open)leer();if(lq)lmsg(lmic?'Toque la nota en su piano. Yo escucho.':'Toque la tecla de esa nota.');lbot();return}inp=i;$('dm').close();if(want==='learn')learn();else{wait=true;ui();say(i==='mic'?'Toque en su piano la tecla marcada. Yo escucho y sigo cuando es la correcta.':'Toque en la pantalla la tecla marcada.')}play()}

/* ---------- modo de aprendizaje: la canción en pedazos, cada uno en pasos ---------- */
const STP=[['Escuche y mire. No toque todavía.',0,0,.7],['Mano derecha (azul). Toque la tecla marcada; yo espero.',1,1,1],['Mano izquierda (amarilla). Toque la tecla marcada; yo espero.',2,1,1],['Las dos manos juntas. Yo espero.',0,1,1],['Ahora a tiempo, despacio, siguiendo el metrónomo.',0,0,.5]];
function pieces(){const c=[],b=S.b.length>1?S.b:Array.from({length:Math.ceil(dur/4)},(_,i)=>i*4);let a=b[0];
  for(let i=1;i<=b.length;i++){const e=b[i]??dur;if(e-a>=3.9||i===b.length){if(S.n.some(n=>n[0]>=a-.01&&n[0]<e-.01))c.push([a,e]);a=e}}return c}
function learn(){if(ls)return leave();const keep={hand,wait,rate,met},k=pieces(),sv=store.get('ap',{})[id];
  pause();ls={c:k,i:sv&&sv[0]<k.length?sv[0]:0,p:sv?sv[1]:0,keep,done:false};$('msg').hidden=true;step()}
function steps(i){const[a,e]=ls.c[i],h=[0,1].map(q=>S.n.some(n=>n[3]===q&&n[0]>=a-.01&&n[0]<e-.01));return h[0]&&h[1]?[0,1,2,3,4]:h[0]?[0,1,4]:[0,2,4]}
function step(go){const s=steps(ls.i);if(!s.includes(ls.p))ls.p=s.find(q=>q>ls.p)??0;const[t,h,w,r]=STP[ls.p];hand=h;wait=!!w;rate=r;met=ls.p===4;ls.done=false;[A,Z]=ls.c[ls.i];
  const sv=store.get('ap',{});sv[id]=[ls.i,ls.p];store.set('ap',sv);
  $('lt').textContent='Pedazo '+(ls.i+1)+' de '+ls.c.length+' · Paso '+(s.indexOf(ls.p)+1)+' de '+s.length;$('lx').textContent=inp==='mic'?t.replace('Toque la tecla marcada; yo espero.','Toque en su piano la tecla marcada; yo escucho.').replace('Yo espero.','Toque en su piano; yo escucho.'):t;$('ln').textContent='Siguiente';cam=-1;
  on=false;seek(A-.6);if(!wait)micClose();ui();if(go)play()}
function stepDone(){const s=steps(ls.i),lastP=ls.p===s.at(-1),end=lastP&&ls.i===ls.c.length-1;on=false;hush();need=null;micClose();ls.done=true;ui();
  $('lx').textContent=end?'¡Terminó toda la canción! Muy bien.':lastP?'¡Pedazo aprendido! Pase al siguiente cuando quiera.':'Bien. Repita este paso o pase al siguiente.'}
function next(d){const s=steps(ls.i),j=s.indexOf(ls.p)+d;if(j>=0&&j<s.length)ls.p=s[j];else if(ls.i+d<0)return;else if(ls.i+d>=ls.c.length)return leave();else{ls.i+=d;ls.p=d>0?0:4}step(true)}
function leave(){({hand,wait,rate,met}=ls.keep);ls=null;A=Z=null;pause();cam=-1;say('Salió del modo de aprendizaje. Su avance queda guardado.',3500)}

/* ---------- dibujo ---------- */
const cv=$('cv'),cx=cv.getContext('2d');let W=1,H=1,kw=1,KH=1;const C={R:'#63c9ff',L:'#ffd34d'};
new ResizeObserver(()=>{const r=Math.min(devicePixelRatio||1,2.5);if(!cv.clientWidth)return;W=cv.clientWidth;H=cv.clientHeight;cv.width=W*r;cv.height=H*r;cx.setTransform(r,0,0,r,0,0);cam=-1}).observe(cv);
const X=m=>blk(m)?(wi(m)+1-wi(lo))*kw-cam-kw*.31:(wi(m)-wi(lo))*kw-cam,KW=m=>blk(m)?kw*.62:kw;
function rr(x,y,w,h,r){cx.beginPath();cx.roundRect?cx.roundRect(x,y,w,h,r):cx.rect(x,y,w,h)}
function disc(x,y,r,f){cx.fillStyle='#1c0a0e';cx.beginPath();cx.arc(x,y,r,0,7);cx.fill();cx.fillStyle='#fff';const q=cx.font;cx.font=`700 ${r*1.5}px 'Atkinson Hyperlegible',Verdana,sans-serif`;cx.fillText(f,x,y+r*.53);cx.font=q}
function draw(){requestAnimationFrame(draw);if(!S)return;if(sheet){build();drawSheet();W=$('st').clientWidth;nowBar(S.n.slice(find(pos-8),find(pos+6)));return}if(W<2||!cv.clientWidth)return;
  const nw=wi(hi)-wi(lo)+1;kw=Math.max(W/nw,zoom?0:Math.min(38,W/13));KH=Math.min(H*.44,Math.max(96,Math.min(kw*4.6,190)));
  const y0=H-KH,see=Math.max(1.8,Math.min(4,y0/95)),px=y0/see,mxc=Math.max(0,nw*kw-W);
  // cámara: solo se mueve si una nota que viene queda fuera
  const up=[];for(let i=find(pos-8);i<S.n.length&&S.n[i][0]<pos+see;i++)up.push(S.n[i]);
  if(mxc){let a=1e9,b=-1e9;const lim=see*.75;for(const n of up)if(mineH(n)&&n[0]+n[1]>pos&&n[0]<pos+lim){a=Math.min(a,X(n[2])+cam);b=Math.max(b,X(n[2])+KW(n[2])+cam)}
    if(b-a>W){a=1e9;b=-1e9;for(const n of up)if(n[3]===(hand===2?1:0)&&n[0]+n[1]>pos&&n[0]<pos+lim){a=Math.min(a,X(n[2])+cam);b=Math.max(b,X(n[2])+KW(n[2])+cam)}}
    const first=cam<0;if(first)cam=mxc/2;
    if(b>a&&!down.size&&(a<cam||b>cam+W||first)){const t=Math.max(0,Math.min(mxc,(a+b)/2-W/2));cam=first?t:cam+(t-cam)*.09}
    cam=Math.max(0,Math.min(mxc,cam))}else cam=0;
  cx.fillStyle='#3b0c17';cx.fillRect(0,0,W,H);
  for(let m=lo;m<=hi;m++)if(blk(m)){cx.fillStyle='#2c0810';cx.fillRect(X(m),0,KW(m),y0)}
  cx.fillStyle='#8a4450';for(const b of S.b){const y=y0-(b-pos)*px;if(y>0&&y<y0)cx.fillRect(0,y,W,1)}
  if(A!=null){cx.fillStyle='#4fd394';for(const q of[A,Z])if(q!=null){const y=y0-(q-pos)*px;if(y>-4&&y<y0)cx.fillRect(0,y-3,W,5)}}
  const act={},nxt={},fg={},fs=Math.max(13,Math.min(kw*.48,21));let nt=null,ed=[0,0];cx.textAlign='center';cx.lineJoin='round';cx.textBaseline='alphabetic';
  for(const q of[0,1])for(const n of up){if(blk(n[2])!=!!q)continue;const e=n[0]+n[1];if(e<pos)continue;const my=mineH(n),c=n[3]?C.L:C.R;
    if(n[0]<=pos+.01){if(my)act[n[2]]=c,fg[n[2]]??=n[5]}else if(my&&n[0]<pos+.7&&!nxt[n[2]])nxt[n[2]]=c,fg[n[2]]??=n[5];
    const x=X(n[2]),w=KW(n[2]),yb=Math.min(y0,y0-(n[0]-pos)*px),yt=y0-(e-pos)*px+2;
    if(x+w<2||x>W-2){if(my)ed[x<0?0:1]=c;continue}
    cx.globalAlpha=my?1:.28;cx.fillStyle=c;rr(x+1.5,yt,w-3,Math.max(6,yb-yt-1),5);cx.fill();
    if(blk(n[2])){cx.lineWidth=2;cx.strokeStyle='#22060d';cx.stroke()}
    if(my){const s=NM[n[2]%12],big=yb-yt>fs+4;cx.font=`700 ${blk(n[2])?Math.min(fs,15):fs}px 'Atkinson Hyperlegible',Verdana,sans-serif`;
      if(big&&cx.measureText(s).width<w+3){cx.fillStyle='#1c0a0e';cx.fillText(s,x+w/2,yb-6);if(n[5]&&yb-yt>fs*2.5)disc(x+w/2,yb-fs*1.55-5,fs*.62,n[5])}else if(yt>fs){cx.lineWidth=4;cx.strokeStyle='#22060d';cx.strokeText(s,x+w/2,yt-4);cx.fillStyle='#fff';cx.fillText(s,x+w/2,yt-4)}}
    cx.globalAlpha=1}
  // flechas: hay notas fuera de la pantalla
  ed.forEach((c,i)=>{if(!c)return;const x=i?W-8:8,s=i?-1:1;cx.fillStyle=c;cx.beginPath();cx.moveTo(x,y0/2);cx.lineTo(x+s*16,y0/2-15);cx.lineTo(x+s*16,y0/2+15);cx.fill()});
  // teclado
  cx.fillStyle='#12040a';cx.fillRect(0,y0,W,KH);const now=performance.now();
  for(const q of[0,1])for(let m=lo;m<=hi;m++){if(blk(m)!=!!q)continue;const x=X(m),w=KW(m);if(x+w<0||x>W)continue;const h=q?KH*.6:KH-3;
    const pr=[...down.values()].includes(m),ba=bad.get(m)>now,c=ba?'#ff5a4f':act[m]||(pr?'#4fd394':0);
    cx.fillStyle=c||(q?'#1a1013':'#fffaf0');rr(x+.8,y0+4,w-1.6,h-4+(pr&&!q?2:0),[0,0,5,5]);cx.fill();
    if(q&&!c){cx.fillStyle='#4b3a3f';rr(x+w*.2,y0+4,w*.6,h*.82,[0,0,3,3]);cx.fill();cx.fillStyle='#2a1c20';rr(x+w*.28,y0+4,w*.44,h*.78,[0,0,3,3]);cx.fill()}
    if(q&&c){cx.lineWidth=2;cx.strokeStyle='#1a1013';cx.stroke()}
    if(!c&&nxt[m]){cx.fillStyle=nxt[m];cx.globalAlpha=.55;rr(x+3,y0+h*(q?.55:.66),w-6,h*(q?.38:.3),4);cx.fill();cx.globalAlpha=1}
    if(need?.has(m)&&!pr){cx.lineWidth=4;cx.strokeStyle='#14784a';cx.globalAlpha=.5+.5*Math.sin(now/160);rr(x+3,y0+6,w-6,h-10,4);cx.stroke();cx.globalAlpha=1}
    if(!q&&kw>19){cx.fillStyle='#1c0a0e';cx.font=`700 ${Math.max(13,Math.min(kw*.44,20))}px 'Atkinson Hyperlegible',Verdana,sans-serif`;if(m%12)cx.fillText(NM[m%12],x+w/2,y0+KH-13);else{const t='Do'+(m/12-1);if(cx.measureText(t).width>w-2)cx.font=`700 ${Math.max(11,kw*.4)}px 'Atkinson Hyperlegible',Verdana,sans-serif`;if(m===60)cx.fillStyle='#a3142c';cx.fillText(t,x+w/2,y0+KH-13)}}}
  for(const m in fg)if(fg[m]&&(act[m]||nxt[m]||need?.has(+m))){const q=blk(+m),x=X(+m)+KW(+m)/2;if(x>0&&x<W){const r=Math.min(KW(+m)*.42,KH*.11,15);disc(x,q?y0+KH*.6-r-4:y0+KH-16-Math.max(13,Math.min(kw*.44,20))*.76-r,r,fg[m])}}
  cx.fillStyle='#a3142c';cx.fillRect(0,y0-3,W,7);
  if(met){const i=S.q.findLastIndex?S.q.findLastIndex(q=>q[0]<=pos+.01):-1;if(i>=0&&on){cx.font=`700 46px 'Atkinson Hyperlegible',Verdana,sans-serif`;cx.lineWidth=7;cx.strokeStyle='#22060d';const t=S.q[i][1];cx.strokeText(t,W/2,50);cx.fillStyle=t===1?'#4fd394':'#fff8ec';cx.fillText(t,W/2,50)}}
  nowBar(up)}
function nowBar(up){
  // qué tocar ahora
  const at=need?up.filter(n=>need.has(n[2])&&Math.abs(n[0]-pos)<.05):up.filter(n=>n[0]<=pos+.03&&n[0]+n[1]>pos),nx=up.find(n=>n[0]>pos&&mineH(n));
  const L=at.some(mineH)?at:nx?up.filter(n=>Math.abs(n[0]-nx[0])<.04):[];
  for(const[h,el]of[[1,'nl'],[0,'nr']]){const s=[...new Set(L.filter(n=>n[3]===h&&mineH(n)).map(n=>NM[n[2]%12]+(CD[n[5]]||'')))].slice(0,4).join(' ')||'–',b=$(el).lastChild;if(b.textContent!==s){b.textContent=s;b.style.fontSize=s.length>6&&W<520?(s.length>11?'15px':'18px'):''}}
  if(!sliding)$('pos').value=Math.max(0,pos/dur*1000)}

/* ---------- hoja de notas: partitura con los nombres escritos ---------- */
let sheet=store.get('sheet',false),els=[],lit=new Set,shK='',lnNow=null;
function build(){const key=id+'|'+S.n.length+'|'+$('st').clientWidth;if(key===shK)return;shK=key;els=[];lit=new Set;lnNow=null;const box=$('sh'),mx=Math.max(3,Math.floor((box.clientWidth-44)/(W<520?68:76)));
  const bars=S.b.length?S.b:[0],cols=[];S.n.forEach((n,i)=>{const c=cols.at(-1);c&&n[0]-c.t<.04?c.i.push(i):cols.push({t:n[0],i:[i]})});
  let b=-1;for(const c of cols){while(b+1<bars.length&&bars[b+1]<=c.t+.01)b++;c.b=b}
  const lines=[];for(let i=0;i<cols.length;){let j=i;while(j<cols.length&&cols[j].b===cols[i].b)j++;const L=lines.at(-1);if(L&&L.length+j-i<=mx)L.push(...cols.slice(i,j));else for(let k=i;k<j;k+=mx)lines.push(cols.slice(k,Math.min(j,k+mx)));i=j}
  const pb=[-1,-1],oc=k=>Math.floor(k/12)-1,fr=document.createDocumentFragment(),mk=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
  const beats=n=>S.q.length?S.q.filter(q=>q[0]>=n[0]-.03&&q[0]<n[0]+n[1]-.06).length:0;
  for(const L of lines){const d=mk('div','ln');d.style.gridTemplateColumns=`repeat(${Math.max(L.length,Math.min(4,mx))},minmax(0,1fr))`;
    for(const h of[0,1]){const t=mk('small','h'+h,h?'Izquierda':'Derecha');t.style.gridRow=h*2+1;d.append(t);
      const mine=L.map(c=>c.i.filter(i=>S.n[i][3]===h));
      mine.forEach((g,x)=>{if(!g.length)return;let e=x+1;while(e<L.length&&!mine[e].length&&S.n[g[0]][0]+Math.max(...g.map(i=>S.n[i][1]))>L[e].t+.05)e++;
        const c=mk('button','c h'+h);c.style.gridRow=h*2+2;c.style.gridColumn=(x+1)+'/'+(e+1);if(L[x].b!==pb[h])c.classList.add('br');pb[h]=L[x].b;
        g.sort((a,b)=>S.n[b][2]-S.n[a][2]).forEach(i=>{const n=S.n[i],r=mk('span');r.append(mk('b','',NM[n[2]%12]));r.append(mk('u','',oc(n[2])));if(n[5])r.append(mk('i','',n[5]));c.append(r);els[i]=r});
        const q=Math.max(...g.map(i=>beats(S.n[i])));if(q>1)c.append(mk('em','',q+' tiempos'));
        c.onclick=()=>{if(!on&&!ls)seek(S.n[g[0]][0]);for(const i of g)press(S.n[i][2])};d.append(c)})}
    fr.append(d)}
  box.replaceChildren(fr);box.scrollTop=0;shade();
  // piano de referencia: octavas completas, con cada Do numerado
  let a=Math.floor(lo/12)*12,z=Math.floor(hi/12)*12+11;while(z-a<35){if(z<107)z+=12;if(z-a<35&&a>24)a-=12}a=Math.max(21,a);z=Math.min(108,z);
  const u=100/(wi(z)-wi(a)+1);let w='',k='';for(let m=a;m<=z;m++){const x=(wi(m)-wi(a))*u;if(blk(m))k+=`<s data-k="${m}" style="left:${x+u*.7}%;width:${u*.6}%"></s>`;else w+=`<i data-k="${m}" class="${m===60?'mid':''}" style="left:${x}%;width:${u}%"></i>${m%12?'':`<b class="${m===60?'mid':''}" style="left:${x}%">Do${oc(m)}</b>`}`}
  $('rf').innerHTML=w+k;rk={};for(const e of $('rf').querySelectorAll('[data-k]'))rk[e.dataset.k]=e;rl={}}

function shade(){if(!sheet)return;$('sh').dataset.h=hand;S.n.forEach((n,i)=>els[i]?.parentNode.classList.toggle('out',A!=null&&(n[0]<A-.02||Z!=null&&n[0]>=Z-.01)))}
function drawSheet(){const now=new Set,a=find(pos-8);let first=null;
  for(let i=a;i<S.n.length&&S.n[i][0]<=pos+.03;i++){const n=S.n[i];if(mineH(n)&&n[0]+Math.max(n[1],.12)>pos&&els[i])now.add(i)}
  if(!now.size){const i=S.n.findIndex((n,i)=>i>=a&&n[0]>pos&&mineH(n));if(i>=0&&els[i]){first=els[i]}}
  for(const i of lit)if(!now.has(i))els[i]?.classList.remove('on','nx');
  for(const i of now){const w=!!need&&need.has(S.n[i][2])&&Math.abs(S.n[i][0]-pos)<.05;els[i].classList.add('on');els[i].classList.toggle('nx',w)}lit=now;
  const c={};for(const i of now)c[S.n[i][2]]=S.n[i][3]?C.L:C.R;for(const k in rl)if(!c[k]&&rk[k])rk[k].style.background='';for(const k in c)if(rl[k]!==c[k]&&rk[k])rk[k].style.background=c[k];rl=c;
  let e=null,tm=-1;for(const i of now)if(S.n[i][0]>tm){tm=S.n[i][0];e=els[i]}e=(e||first)?.closest('.ln');
  if(e&&(e!==lnNow||rs)){rs=false;lnNow?.classList.remove('cur');e.classList.add('cur');lnNow=e;const b=$('sh');b.scrollTo({top:b.scrollTop+e.getBoundingClientRect().top-b.getBoundingClientRect().top-Math.min(56,b.clientHeight*.16),behavior:on?'smooth':'auto'})}
  const q=met&&on?S.q[fq(pos+.01)-1]:null,t=q?String(q[1]):'';if($('bt').textContent!==t){$('bt').textContent=t;$('bt').hidden=!t}}
function view(v){sheet=v;store.set('sheet',v);$('sh').hidden=$('rf').hidden=!v;cv.hidden=v;$('bt').hidden=true;document.body.classList.toggle('hoja',v);$('vw').textContent=v?'Ver teclado':'Hoja de notas';if(v)build()}

/* ---------- tocar en la pantalla ---------- */
const hit=e=>{const r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;if(y<H-KH)return null;
  for(const q of y<H-KH*.4?[1,0]:[0])for(let m=lo;m<=hi;m++)if(blk(m)==!!q&&x>=X(m)&&x<X(m)+KW(m))return m;return null};
async function press(m){const fresh=!bufs[69],w=need;audio().then(()=>{if(!w&&on)return;snd(m,ac.currentTime,fresh?1:1.6,.85)}).catch(()=>{});
  if(need){if(need.has(m)){need.delete(m);if(!need.size){need=null;pos+=.001;mark()}}else bad.set(m,performance.now()+350)}}
cv.addEventListener('pointerdown',e=>{const m=hit(e);if(m==null)return;e.preventDefault();down.set(e.pointerId,m);press(m)});
for(const v of['pointerup','pointercancel','pointerleave'])cv.addEventListener(v,e=>down.delete(e.pointerId));

/* ---------- botones ---------- */
let sliding=false;
$('play').onclick=play;
const spd=d=>{if(on&&!need)pos=p0+(ac.currentTime-t0)*eff();rate=Math.max(.25,Math.min(1.5,Math.round((rate+d)*20)/20));mark();store.set('rate',rate);ui()};
$('sm').onclick=()=>spd(-.1);$('sf').onclick=()=>spd(.1);
$('hand').onclick=()=>{hand=(hand+1)%3;need=null;mark();cam=zoom?cam:cam;ui();say(['Las dos manos.','Solo la mano derecha (azul).','Solo la mano izquierda (amarilla).'][hand],2500)};
$('wait').onclick=()=>{if(!wait)return ask('wait');const o=on;pause();wait=false;ui();say('La canción vuelve a sonar sola.');if(o)play()};
$('loop').onclick=()=>{if(A==null){A=Math.max(0,pos);say('Aquí empieza el pedazo. Toque «Marcar final» donde termina.')}else if(Z==null){if(pos<A+.5)return say('El final tiene que estar más adelante que el inicio.');Z=pos;say('Este pedazo se va a repetir.');seek(A)}else{A=Z=null;say('Ya no se repite.',2500)}ui()};
$('metro').onclick=()=>{met=!met;iq=fq(pos+.02);if(!ls)store.set('met',met);ui();say(met?'Metrónomo: un golpe en cada tiempo para no adelantarse ni atrasarse. El más agudo es el número 1.':'Metrónomo apagado.')};
$('learn').onclick=()=>{if(ls)return learn();pause();$('da').showModal()};$('a1').onclick=()=>{$('da').close();ask('learn')};$('a2').onclick=()=>{$('da').close();leer()};$('a3').onclick=()=>{$('da').close();lej();$('dx').showModal();$('dx').scrollTop=0};$('m1').onclick=()=>choose('mic');$('m2').onclick=()=>choose('touch');$('m3').onclick=calStart;$('ce').onclick=()=>$('dc').close();$('dc').onclose=()=>{calib=null;micClose();ask(want)};$('ln').onclick=()=>next(1);$('lb').onclick=()=>next(-1);$('lr').onclick=()=>step(true);$('lq').onclick=leave;
$('zoom').onclick=()=>{zoom=!zoom;cam=-1;ui()};
$('pos').oninput=e=>{sliding=true;seek(e.target.value/1000*dur)};$('pos').onchange=()=>sliding=false;
for(const b of document.querySelectorAll('[data-c]'))b.onclick=()=>b.closest('dialog').close();
$('hb').onclick=()=>{pause();$('dh').showModal();$('dh').scrollTop=0};
const SOLA='https://jtbarzallo.github.io/HTML-GitHub-/piano-jat/',ENC=/github\.io$|^localhost$/.test(location.hostname);let ins=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();ins=e;$('ia').hidden=false});$('ia').onclick=()=>{ins?.prompt();ins=null;$('ia').hidden=true};
$('ic').hidden=navigator.standalone||matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches;$('il').href=SOLA;$('i0').hidden=ENC;$('i1').hidden=!ENC;
const copia=()=>{const aj={};try{for(const k of Object.keys(localStorage))if(/^pj_/.test(k)&&!/songs|pend|vist/.test(k))aj[k]=localStorage.getItem(k)}catch{}return JSON.stringify({app:'piano-jat',songs:mine,aj})};
/* ---------- aplicación de Android: encuentra sola las canciones y guarda sola su respaldo ---------- */
let man=false,hall=false,ult='';const permiso=()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();$('dp').showModal()};
function respaldo(){const k=mine.length+(mine[0]?.t||'')+store.get('pos',0)+JSON.stringify(Object.entries(localStorage).filter(e=>!/vist|pend/.test(e[0])));if(mine.length&&k!==ult&&APP.guardar('Piano_JAT_copia.json',copia()))ult=k}
async function hallar(l){if(hall)return;hall=true;const m=man;man=false;let nu=0,mal=0,i=0;const v=new Set(store.get('vist',[])),K=f=>f[1]+'|'+f[2],q=l.filter(f=>m||!v.has(K(f))).sort((a,b)=>a[3]-b[3]);
  for(const f of q){if(++i%5===0)$('on').textContent='Leyendo '+i+' de '+q.length+'…';
    try{const r=await fetch('carpeta/'+f[4]);if(!r.ok)throw 0;nu+=add(await readFile(await r.arrayBuffer(),f[1].replace(/^Partitura [0-9a-f]{12} - /,'')))}catch{mal++}v.add(K(f))}
  if(nu)await keep();store.set('vist',[...v]);hall=false;if(nu||m)list();
  const t=nu?(nu===1?'1 canción nueva':nu+' canciones nuevas')+' en «Mis canciones».':l.length?'No hay canciones nuevas: ya están todas.':'No encontré canciones XML ni MIDI en el celular.';
  $('on').textContent=m||nu?t+(mal?' '+mal+' no se pudieron leer.':''):'';if(nu&&!$('ds').open&&!on&&!ls)say('Encontré '+t,6000);if(nu)respaldo()}
async function recibir(){let l=[];try{l=JSON.parse(APP.recibidos())}catch{}for(const n of l)try{const b=await(await fetch('recibidos/'+encodeURIComponent(n))).arrayBuffer();APP.recibido(n);for(const d of document.querySelectorAll('dialog[open]'))d.close();await take([new File([b],n)])}catch{say('No pude abrir «'+n+'».')}}
if(APP){$('od').textContent='📁 Buscar mis canciones';$('ox').textContent='Encuentra solas todas las canciones XML y MIDI del celular. Las que baje después aparecen sin hacer nada.';$('bx').textContent='Se guarda sola en Descargas, carpeta Piano JAT. Si cambia de celular, abra ese archivo con el botón rojo de arriba.';
  $('ic').textContent='Buscar actualización (tiene la '+APP.version()+')';
  window.JATcarpeta=hallar;window.JATvuelve=()=>{recibir();if(APP.permisoArchivos()){if($('dp').open){$('dp').close();man=true;$('sb').onclick();$('on').textContent='Buscando en su celular…'}APP.buscarArchivos()}};
  window.JATatras=()=>{if($('dl').open&&lesc>=0){leer();return true}const d=document.querySelector('dialog[open]');if(d)d.close();else if(document.body.classList.contains('lleno'))full(false);else if(ls)leave();else return false;return true};
  $('pd').onclick=()=>APP.pedirArchivos();document.addEventListener('visibilitychange',()=>{if(document.hidden)respaldo()})}
$('ic').onclick=()=>APP?APP.actualizar():($('ds').close(),$('di').showModal(),$('di').scrollTop=0);
$('hb2').onclick=()=>{$('ds').close();$('hb').onclick()};
$('sb').onclick=()=>{pause();$('on').textContent='';list();$('ds').showModal();$('ds').scrollTop=0};
let mine=store.get('songs',[]);
/* las canciones van en la base de datos del navegador (cabe una carpeta entera); si no hay, en la memoria chica de antes */
let dbp;const db=(m,f)=>(dbp??=new Promise((y,n)=>{const q=indexedDB.open('pianojat',1);q.onupgradeneeded=()=>q.result.createObjectStore('k');q.onsuccess=()=>y(q.result);q.onerror=()=>n(q.error);setTimeout(()=>n(Error('lento')),4000)})).then(d=>new Promise((y,n)=>{const t=d.transaction('k',m),q=f(t.objectStore('k'));t.oncomplete=()=>y(q.result);t.onerror=t.onabort=()=>n(t.error)}));
let dbok=false;
async function keep(){if(dbok)try{await db('readwrite',o=>o.put(mine,'songs'));return true}catch{}return store.set('songs',mine)}
async function load(){try{const g=await db('readonly',o=>o.get('songs'))||[];dbok=true;if(mine.length){const v=new Set(mine.map(s=>s.t));mine=[...mine,...g.filter(s=>!v.has(s.t))];await db('readwrite',o=>o.put(mine,'songs'));try{localStorage.removeItem('pj_songs')}catch{}}else mine=g}catch{}}
function li(t,s,go,del){const l=document.createElement('li'),b=document.createElement('button'),m=document.createElement('small');b.className='s';b.textContent=t;m.textContent=s;b.append(m);b.onclick=go;l.append(b);
  if(del){const x=document.createElement('button');x.className='x';x.textContent='Borrar';x.onclick=()=>{if(x.dataset.s)del();else{x.dataset.s=1;x.textContent='¿Seguro?'}};l.append(x)}return l}
const mmss=s=>{const d=Math.max(...s.n.map(n=>n[0]+n[1]));return Math.floor(d/60)+':'+String(Math.floor(d%60)).padStart(2,'0')+' min'};
function list(){$('mine').replaceChildren(...mine.map((s,i)=>li(s.t,mmss(s),()=>{setSong(s,'m:'+s.t);$('ds').close()},()=>{mine.splice(i,1);keep();list()})));
  if(!mine.length){const l=document.createElement('li');l.textContent='Aquí quedan las canciones que usted abra.';l.style.padding='10px 0';$('mine').append(l)}
  $('pre').replaceChildren(...PRE.map(p=>li(p[1],p[2],()=>{pick(p[0]);$('ds').close()})))}
async function pick(k,at){const e=EJ.find(q=>q[0]===k);if(e)return setSong(ejer(e),k,at);const c=CA.find(q=>q[0]===k);if(c)return setSong(canta(c),k,at);const p=PRE.find(q=>q[0]===k)||PRE[0];try{if(p[0]==='himno')setSong(himno(),'himno',at);else{const r=await fetch('c/'+p[0]+'.json');if(!r.ok)throw Error('No se pudo bajar la canción. Revise el internet.');const s=await r.json();s.t=p[1]+' ('+p[2].split(' ·')[0]+')';setSong(s,p[0],at)}}catch(e){say(e.message)}}
$('op').onclick=()=>$('fi').click();
function add(s){const g=s.t,same=q=>q.n.length===s.n.length&&q.n.at(-1)[0]===s.n.at(-1)[0];for(let i=2,q;(q=mine.find(q=>q.t===s.t))&&!same(q);i++)s.t=g+' ('+i+')';if(mine.some(q=>q.t===s.t)){s=mine.find(q=>q.t===s.t);return 0}mine.unshift(s);navigator.storage?.persist?.().catch(()=>{});return 1}
const MUS=/\.(xml|mxl|musicxml|midi?)$/i;
async function take(files,dir){let last,err='',kept=true,n=0,nu=0,mal=0;if(dir){files=files.filter(f=>MUS.test(f.name));if(!files.length){$('ds').close();return say('En esa carpeta no hay archivos XML, MXL ni MIDI.',7000)}}
  if(files.length>3)$('op').textContent='Agregando '+files.length+' canciones…';
  for(const f of files)try{const b=await f.arrayBuffer();
    if(/\.json$/i.test(f.name)){const j=JSON.parse(text(new Uint8Array(b)));if(j.app!=='piano-jat'||!Array.isArray(j.songs))throw Error('Ese archivo no es una copia de Piano JAT.');
      for(const k in j.aj||{})if(/^pj_/.test(k)&&typeof j.aj[k]==='string'&&localStorage.getItem(k)==null)try{localStorage.setItem(k,j.aj[k])}catch{}
      for(const s of[...j.songs].reverse())if(Array.isArray(s.n)&&s.n.length&&s.n.every(n=>Array.isArray(n)&&n.length>=4&&n.every(Number.isFinite))){last=fin(s.t,s.n,(s.b||[]).filter(Number.isFinite),(s.q||[]).filter(q=>Array.isArray(q)&&q.every(Number.isFinite)));nu+=add(last),n++}}
    else{last=await readFile(b,f.name);nu+=add(last),n++}}catch(e){mal++;err=f.name+': '+(e instanceof SyntaxError||e instanceof RangeError?'el archivo está dañado.':e.message)}
  $('op').textContent='Abrir canciones del teléfono';if(n){kept=await keep();while(!kept&&mine.length>1){mine.shift();kept=await keep();mal++;nu--}}
  if(n>1){list();$('on').textContent=(nu>0?(nu===1?'1 canción nueva':nu+' canciones nuevas')+(n>nu?' (las otras '+(n-nu)+' ya estaban)':'')+'. Quedan guardadas en «Mis canciones».':'No hay canciones nuevas: las '+n+' ya estaban guardadas.')+(mal?' '+mal+' no se pudieron abrir o no entraron por falta de espacio.':'');return nu>0&&mine.includes(last)?setSong(last,'m:'+last.t):0}
  $('ds').close();if(last)setSong(last,'m:'+last.t);
  say(err||(last?(kept?'Lista: '+last.t+'. Toque ▶ Tocar.':'La canción abre, pero no hay espacio para guardarla. Borre alguna.'):'Ese archivo no trae canciones.'),7000)}
$('od').hidden=!('webkitdirectory'in $('fd'));$('od').onclick=()=>APP?APP.permisoArchivos()?(man=true,$('on').textContent='Buscando en su celular…',APP.buscarArchivos()):permiso():$('fd').click();$('fd').onchange=e=>{const f=[...e.target.files];e.target.value='';if(f.length)take(f,true)};
$('fi').onchange=e=>{const f=[...e.target.files];e.target.value='';if(f.length)take(f)};
addEventListener('dragover',e=>e.preventDefault());addEventListener('drop',e=>{e.preventDefault();if(e.dataTransfer.files.length)take([...e.dataTransfer.files])});
/* ---------- escalas y ejercicios: son canciones con su dedo escrito, así sirven todos los botones ---------- */
const DE={C:[1,2,3,1,2,3,4,5],F:[1,2,3,4,1,2,3,4]},MAY=[0,2,4,5,7,9,11,12],MEN=[0,2,3,5,7,8,10,12],d_=x=>[...x].map(Number);
// [clave, nombre, nota, pasos, dedos derecha, dedos izquierda]
const ES=[['do','Do mayor',60,MAY,'12312345','54321321'],['sol','Sol mayor',55,MAY,'12312345','54321321'],['fa','Fa mayor',53,MAY,'12341234','54321321'],['re','Re mayor',62,MAY,'12312345','54321321'],['la','La mayor',57,MAY,'12312345','54321321'],['mi','Mi mayor',64,MAY,'12312345','54321321'],['lam','La menor',57,MEN,'12312345','54321321'],
 ['mim','Mi menor',64,MEN,'12312345','54321321'],['rem','Re menor',62,MEN,'12312345','54321321'],['solm','Sol menor',55,MEN,'12312345','54321321'],['dom','Do menor',60,MEN,'12312345','54321321'],['fam','Fa menor',53,MEN,'12341234','54321321'],['si','Si mayor',59,MAY,'12312345','43214321'],['sim','Si menor',59,MEN,'12312345','43214321'],
 ['sib','La♯ mayor (Si♭)',58,MAY,'41231234','32143213'],['mib','Re♯ mayor (Mi♭)',63,MAY,'31234123','32143213'],['lab','Sol♯ mayor (La♭)',56,MAY,'34123123','32143213'],['reb','Do♯ mayor (Re♭)',61,MAY,'23123412','32143213'],['fas','Fa♯ mayor (Sol♭)',54,MAY,'23412312','43213214'],
 ['fasm','Fa♯ menor',54,MEN,'34123123','43213214'],['dosm','Do♯ menor',61,MEN,'34123123','32143213'],['solsm','Sol♯ menor',56,MEN,'34123123','32132143'],['sibm','La♯ menor (Si♭)',58,MEN,'41231234','21321432'],['mibm','Re♯ menor (Mi♭)',63,MEN,'31234123','21432132']];
const neg=e=>{const n=new Set(e[3].map(x=>(e[2]+x)%12).filter(blk)).size;return n?n+(n===1?' tecla negra':' teclas negras'):'Solo teclas blancas'};
const EJ=[['ej:5','Cinco dedos','Do a Sol · el más fácil',60,[0,2,4,5,7],[1,2,3,4,5],[5,4,3,2,1]],['ej:arp','Arpegio de Do','Las notas del acorde, una por una',60,[0,4,7,12],[1,2,3,5],[5,4,2,1]],['ej:aco','Acordes Do, Fa y Sol','Tres teclas a la vez',0],...ES.map(e=>['ej:'+e[0],'Escala de '+e[1],neg(e),e[2],e[3],d_(e[4]),d_(e[5])])];
/* canciones sin dueño (dominio público), arreglo fácil: melodía a la derecha y una nota por compás a la izquierda. [clave, nombre, detalle, segundos por tiempo, tiempos por compás, tiempos de arranque, derecha, izquierda] */
const CA=[['ca:estrellita','Estrellita, ¿dónde estás?','Tradicional · muy fácil',.6,4,0,'C4 C4 G4 G4 A4 A4 G4/2 F4 F4 E4 E4 D4 D4 C4/2 G4 G4 F4 F4 E4 E4 D4/2 G4 G4 F4 F4 E4 E4 D4/2 C4 C4 G4 G4 A4 A4 G4/2 F4 F4 E4 E4 D4 D4 C4/2','C3/4 F3/2 C3/2 F3/2 C3/2 G3/2 C3/2 C3/2 F3/2 C3/2 G3/2 C3/2 F3/2 C3/2 G3/2 C3/4 F3/2 C3/2 F3/2 C3/2 G3/2 C3/2'],
 ['ca:cumple','Cumpleaños feliz','Hermanas Hill · muy fácil',.6,3,1,'G4/.75 G4/.25 A4 G4 C5 B4/2 G4/.75 G4/.25 A4 G4 D5 C5/2 G4/.75 G4/.25 G5 E5 C5 B4 A4 F5/.75 F5/.25 E5 C5 D5 C5/2','C3/3 G3/3 G3/3 C3/3 C3/3 F3/3 C3/2 G3 C3/2'],
 ['ca:martinillo','Martinillo','Tradicional · muy fácil',.6,4,0,'C4 D4 E4 C4 C4 D4 E4 C4 E4 F4 G4/2 E4 F4 G4/2 G4/.5 A4/.5 G4/.5 F4/.5 E4 C4 G4/.5 A4/.5 G4/.5 F4/.5 E4 C4 C4 G3 C4/2 C4 G3 C4/2','C3/4 C3/4 C3/4 C3/4 C3/4 C3/4 C3/4 C3/4'],
 ['ca:noche','Noche de paz','Gruber · fácil',.62,3,0,'D5/1.5 E5/.5 D5 B4/3 D5/1.5 E5/.5 D5 B4/3 A5/2 A5 F#5/3 G5/2 G5 D5/3 E5/2 E5 G5/1.5 F#5/.5 E5 D5/1.5 E5/.5 D5 B4/3 E5/2 E5 G5/1.5 F#5/.5 E5 D5/1.5 E5/.5 D5 B4/3 A5/2 A5 C6/1.5 A5/.5 F#5 G5/3 B5/3 G5 D5 B4 D5/1.5 C5/.5 A4 G4/3 G4/3','G3/3 G3/3 G3/3 G3/3 D3/3 D3/3 G3/3 G3/3 C3/3 C3/3 G3/3 G3/3 C3/3 C3/3 G3/3 G3/3 D3/3 D3/3 G3/3 G3/3 G3/3 D3/3 G3/3 G3/3'],
 ['ca:jingle','Cascabeles (Jingle Bells)','Pierpont · fácil',.5,4,0,'A4 A4 A4/2 A4 A4 A4/2 A4 C5 F4/1.5 G4/.5 A4/4 A#4 A#4 A#4/1.5 A#4/.5 A#4 A4 A4 A4/.5 A4/.5 A4 G4 G4 A4 G4/2 C5/2 A4 A4 A4/2 A4 A4 A4/2 A4 C5 F4/1.5 G4/.5 A4/4 A#4 A#4 A#4/1.5 A#4/.5 A#4 A4 A4 A4/.5 A4/.5 C5 C5 A#4 G4 F4/4','F3/4 F3/4 F3/4 F3/4 A#2/4 F3/4 G3/4 C3/4 F3/4 F3/4 F3/4 F3/4 A#2/4 F3/4 C3/4 F3/4'],
 ['ca:canon','Canon','Pachelbel · fácil',.6,4,0,'F#5/2 E5/2 D5/2 C#5/2 B4/2 A4/2 B4/2 C#5/2 D5/2 C#5/2 B4/2 A4/2 G4/2 F#4/2 G4/2 E4/2 D4/4','D3/2 A2/2 B2/2 F#2/2 G2/2 D2/2 G2/2 A2/2 D3/2 A2/2 B2/2 F#2/2 G2/2 D2/2 G2/2 A2/2 D3/4'],
 ['ca:pasacalle','Pasacalle (Passacaglia)','Händel · medio, arreglo fácil',.7,4,0,'G4/.5 A#4/.5 D5/.5 A#4/.5 G4/.5 C5/.5 D#5/.5 C5/.5 F4/.5 A4/.5 C5/.5 A4/.5 F4/.5 A#4/.5 D5/.5 A#4/.5 D#4/.5 G4/.5 A#4/.5 G4/.5 D#4/.5 A4/.5 C5/.5 A4/.5 D4/.5 F#4/.5 A4/.5 F#4/.5 D4/.5 G4/.5 A#4/.5 G4/.5 G4/.5 A#4/.5 D5/.5 A#4/.5 G4/.5 C5/.5 D#5/.5 C5/.5 F4/.5 A4/.5 C5/.5 A4/.5 F4/.5 A#4/.5 D5/.5 A#4/.5 D#4/.5 G4/.5 A#4/.5 G4/.5 D#4/.5 A4/.5 C5/.5 A4/.5 D4/.5 F#4/.5 A4/.5 F#4/.5 D4/.5 G4/.5 A#4/.5 G4/.5 G4/4','G2/2 C3/2 F2/2 A#2/2 D#3/2 A2/2 D3/2 G2/2 G2/2 C3/2 F2/2 A#2/2 D#3/2 A2/2 D3/2 G2/2 G2/4'],
 ['ca:primavera','La primavera','Vivaldi · medio',.7,4,.5,'E4/.5 G#4/.5 G#4/.5 G#4/.5 F#4/.25 E4/.25 B4/1.5 B4/.25 A4/.25 G#4/.5 G#4/.5 G#4/.5 F#4/.25 E4/.25 B4/1.5 B4/.25 A4/.25 G#4/.5 A4/.25 B4/.25 A4/.5 G#4/.5 F#4/1.5 E4/.5 G#4/.5 G#4/.5 G#4/.5 F#4/.25 E4/.25 B4/1.5 B4/.25 A4/.25 G#4/.5 A4/.25 B4/.25 A4/.5 F#4/.5 E4/2','E3/4 E3/4 E3/2 B2/2 E3/4 E3 B2 E3/2']];
function canta(c){const N=[],[, t,d,q,cm,ar]=c,LT={C:0,D:2,E:4,F:5,G:7,A:9,B:11},voz=(x,h,a)=>{for(const w of x.split(' ')){const m=/^([A-G])(#?)(\d)(?:\/(.+))?$/.exec(w),l=+(m[4]||1);N.push([a*q,l*q*.95,LT[m[1]]+(m[2]?1:0)+12*(+m[3]+1),h]);a+=l}return a};
  const f=Math.max(voz(c[6],0,0),voz(c[7],1,ar)),B=[0],Q=[];for(let b=ar||cm;b<f;b+=cm)B.push(b*q);for(let b=ar%1,i=Math.ceil(ar)?cm-Math.floor(ar):0;b<f;b++,i++)Q.push([b*q,i%cm+1]);return fin(t,N,B,Q)}
function ejer(e){const N=[],q=.6;if(!e[3])[[60,64,67],[60,65,69],[59,62,67],[60,64,67]].forEach((c,i)=>{const d=[[1,3,5],[1,3,5],[1,2,5],[1,3,5]][i],z=[[5,3,1],[5,2,1],[5,3,1],[5,3,1]][i];c.forEach((k,j)=>{N.push([i*4*q,3.6*q,k,0,d[j]],[i*4*q,3.6*q,k-12,1,z[j]])})});
  else{const g=e[4],ida=g.map((_,i)=>i),v=[...ida,...ida.slice(0,-1).reverse()],b=e[3]<57?e[3]+12:e[3];for(let r=0;r<2;r++)v.forEach((i,x)=>{const t=(r*Math.ceil((v.length+1)/4)*4+x)*q,l=x===v.length-1?1.9:.95;N.push([t,l*q,b+g[i],0,e[5][i]],[t,l*q,b-12+g[i],1,e[6][i]])})}
  const fn=Math.max(...N.map(n=>n[0]+n[1])),B=[],Q=[];for(let t=0,i=0;t<fn;t=++i*q){Q.push([t,i%4+1]);if(i%4===0)B.push(t)}return fin(e[1],N,B,Q)}
const abreEj=(k,f)=>()=>{$('dx').close();Promise.resolve(f()).then(()=>ask('learn'))},eli=k=>{const e=EJ.find(q=>q[0]==='ej:'+k);return li(e[1],e[2],abreEj(k,()=>setSong(ejer(e),e[0])))};
const cli=k=>{const c=CA.find(q=>q[0]==='ca:'+k),p=c||PRE.find(q=>q[0]===k),l=li('♪ '+p[1],p[2],abreEj(k,()=>c?setSong(canta(c),c[0]):pick(k)));l.className='can';return l},tit=t=>{const l=document.createElement('li');l.innerHTML='<h3>'+t+'</h3>';return l};
/* canciones con dueño: no se copian aquí; si ya está entre las suyas se abre, si no lleva a buscarla */
const llano=t=>' '+t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim()+' ';
const pdl=()=>(window.PEDIDAS||[]).map(([a,l])=>{const d=document.createElement('details'),u=document.createElement('summary'),c=document.createElement('ul');let n=0;
  for(const[t,w]of l){const s=mine.find(s=>{const z=llano(s.t);return w?w.split(' ').every(k=>z.includes(k)):z.includes(llano(t))});if(s)n++;
    c.append(li('♪ '+t,s?'ya la tiene: practicar':'buscar en MuseScore',s?abreEj(0,()=>setSong(s,'m:'+s.t)):()=>open('https://musescore.com/sheetmusic?text='+encodeURIComponent((t+' '+a.replace(/\(.*|La La Land|Años.*/,'')+' piano').trim()),'_blank','noopener')));c.lastChild.className=s?'can':'can bus'}
  u.innerHTML='<span></span><small></small>';u.firstChild.textContent='▸ '+a;u.lastChild.textContent=l.length+(l.length===1?' canción':' canciones')+(n?' · tiene '+n:'');d.append(u,c);const o=document.createElement('li');o.style.display='block';o.append(d);return o});
const not=t=>{const l=document.createElement('li');l.textContent=t;return l};
const lej=()=>$('ej').replaceChildren(tit('Para empezar'),eli('5'),eli('arp'),eli('aco'),tit('Escalas, con canciones para practicarlas'),eli('do'),...['himno','estrellita','cumple','martinillo'].map(cli),eli('sol'),cli('noche'),cli('minueto'),eli('fa'),cli('jingle'),eli('re'),cli('canon'),eli('mi'),cli('primavera'),eli('lam'),cli('elisa'),eli('solm'),cli('pasacalle'),
  tit('Las demás escalas'),...ES.filter(e=>!['do','sol','fa','re','mi','lam','solm'].includes(e[0])).map(e=>eli(e[0])),tit('Canciones que usted pidió'),not('Tienen dueño, por eso no vienen incluidas. Toque una para buscarla, bájela en MusicXML o MIDI y '+(APP?'vuelva: la aplicación la encuentra sola.':'agréguela en «Canciones».')+' Escoja una versión que diga «piano solo», para que traiga las dos manos. Algunas páginas cobran.'),...pdl());

/* ---------- leer partituras: la escalera ---------- */
const GL={'g': 'M376 415C374 427 376 428 382 434C490 535 572 662 572 815C572 902 548 988 507 1048C492 1070 466 1098 455 1098C441 1098 410 1072 390 1050C316 968 292 843 292 739C292 681 299 616 306 575C308 563 309 561 297 551C153 432 0 289 0 87C0 -87 119 -252 364 -252C387 -252 413 -250 433 -246C444 -244 446 -243 448 -255C460 -322 475 -409 475 -456C475 -604 375 -622 316 -622C262 -622 236 -606 236 -593C236 -586 245 -583 268 -576C299 -567 335 -540 335 -482C335 -427 300 -380 239 -380C172 -380 132 -433 132 -495C132 -560 171 -658 322 -658C389 -658 519 -628 519 -458C519 -401 501 -306 490 -244C488 -232 489 -233 503 -227C604 -187 671 -102 671 11C671 139 577 252 430 252C404 252 404 252 401 270ZM470 943C503 943 530 916 530 861C530 750 435 660 356 591C349 585 345 586 343 599C339 625 337 659 337 691C337 847 409 943 470 943ZM361 262C364 243 364 244 346 238C258 208 201 129 201 44C201 -46 248 -110 316 -133C324 -136 336 -139 343 -139C351 -139 355 -134 355 -128C355 -121 347 -118 340 -115C298 -97 268 -54 268 -8C268 49 307 92 368 109C384 113 386 112 388 101L438 -197C440 -208 439 -208 424 -211C408 -214 388 -216 368 -216C193 -216 80 -119 80 20C80 79 90 158 173 252C233 319 279 356 326 394C336 402 338 401 340 390ZM430 103C428 115 429 118 441 117C522 110 589 42 589 -46C589 -109 551 -160 495 -188C483 -194 481 -194 479 -182Z', 'f': 'M252 262C78 262 0 135 0 39C0 -41 42 -110 123 -110C186 -110 229 -66 229 -4C229 60 182 100 133 100C106 100 96 93 83 93C70 93 67 101 67 111C67 151 127 224 229 224C335 224 381 120 381 -37C381 -316 243 -472 10 -605C1 -610 -5 -615 -5 -623C-5 -629 -1 -635 8 -635C13 -635 19 -633 25 -630C271 -510 531 -332 531 -28C531 146 425 262 252 262ZM629 180C598 180 574 156 574 125C574 94 598 70 629 70C660 70 684 94 684 125C684 156 660 180 629 180ZM630 -71C599 -71 576 -94 576 -125C576 -156 599 -179 630 -179C661 -179 684 -156 684 -125C684 -94 661 -71 630 -71Z', 'n': 'M97 -125C186 -125 295 -43 295 42C295 93 255 125 198 125C88 125 0 44 0 -42C0 -94 43 -125 97 -125Z', 's': 'M237 118C244 121 249 129 249 135V206C249 211 246 214 242 214C240 214 239 214 237 213C237 213 217 205 212 204C205 204 198 209 198 217V339C198 345 192 350 184 350C174 350 168 345 168 339V209C167 199 164 186 155 180C143 173 109 159 92 155C83 155 80 167 80 175V295C80 301 73 306 66 306C56 306 50 301 50 295V160C50 146 44 136 38 133C32 130 12 122 12 122C5 120 0 112 0 106V35C0 29 3 26 9 26L11 27C12 27 27 33 35 37L36 38C44 38 50 28 50 20V-79C50 -90 45 -99 39 -102C33 -104 12 -113 12 -113C5 -115 0 -123 0 -129V-200C0 -206 3 -209 9 -209L11 -208C12 -208 26 -202 35 -199C36 -198 37 -198 38 -198C45 -198 50 -209 50 -214V-337C50 -343 56 -348 63 -348C73 -348 80 -343 80 -337V-198C80 -185 85 -178 90 -176L151 -151C151 -151 152 -151 152 -151L154 -150C163 -150 168 -162 168 -168V-293C168 -299 174 -304 181 -304C192 -304 198 -299 198 -293V-151C198 -143 202 -131 209 -128C216 -125 237 -117 237 -117C244 -114 249 -106 249 -100V-29C249 -24 246 -21 242 -21C240 -21 239 -21 237 -22L211 -32C205 -32 198 -26 198 -14V79C198 86 203 105 211 108ZM168 -45C162 -65 115 -85 92 -85C86 -85 81 -83 80 -80C78 -76 77 -54 77 -30C77 1 78 36 80 44C82 61 128 82 153 82C160 82 166 80 168 76C170 71 172 46 172 19C172 -8 170 -36 168 -45Z', 'b': 'M12 -170C15 -174 18 -175 21 -175C24 -175 27 -173 27 -173C57 -156 81 -129 106 -112C195 -50 226 11 226 57C226 114 182 150 136 153C119 153 95 145 81 136C75 131 64 122 59 122C57 122 56 122 54 123C47 126 43 133 43 140C44 162 50 402 50 422C50 433 41 439 31 439C17 439 1 429 0 411C0 411 4 -160 12 -170ZM47 -81C47 -81 44 -21 44 19C44 35 45 47 46 51C53 71 93 100 116 100C145 100 157 67 157 42C157 -12 111 -66 68 -93C64 -95 61 -96 58 -96C49 -96 47 -86 47 -81Z'},NN=['Do','Re','Mi','Fa','Sol','La','Si'],dia=m=>Math.floor(m/12)*7-7+[0,0,1,1,2,3,3,4,4,5,5,6][m%12];
const Nt=(m,a)=>({m,a:a||'',d:dia(a==='b'?m+1:m)}),nom=n=>NN[n.d%7]+(n.a==='s'?'♯':n.a==='b'?'♭':'');
const LV=[
 ['Do, Re y Mi','g',[60,62,64],[],'La partitura son cinco líneas. Mientras más arriba está la bolita, más a la derecha queda la tecla. Este signo grande es la clave de Sol: dice que son notas de la mano derecha. El Do central lleva su propia rayita, abajo.'],
 ['Fa y Sol','g',[65,67],[60,62,64],'Las notas van en orden: una en la línea, la siguiente en el espacio. El rizo de la clave de Sol da la vuelta en la línea del Sol.'],
 ['La, Si y Do','g',[69,71,72],[60,62,64,65,67],'Siga subiendo: línea, espacio, línea. Los cuatro espacios, de abajo arriba, son Fa, La, Do, Mi.'],
 ['Re, Mi, Fa y Sol altos','g',[74,76,77,79],[64,67,71,72],'Las cinco líneas, de abajo arriba, son Mi, Sol, Si, Re, Fa.'],
 ['Cuatro notas seguidas','g',[],[60,62,64,65,67,69,71,72,74,76],'Ahora se lee como un texto: de izquierda a derecha, una nota después de otra.',4],
 ['Mano izquierda: Do, Si y La','f',[60,59,57],[],'Este otro signo es la clave de Fa: son notas de la mano izquierda. El Do central ahora lleva su rayita arriba.'],
 ['Sol, Fa y Mi bajos','f',[55,53,52],[60,59,57],'Los dos puntos de la clave de Fa rodean la línea del Fa. Desde ahí se cuenta.'],
 ['Re, Do, Si, La y Sol bajos','f',[50,48,47,45,43],[57,55,53,52],'Las cinco líneas de esta clave, de abajo arriba, son Sol, Si, Re, Fa, La.'],
 ['Las dos claves','2',[],[60,62,64,65,67,69,71,72,74,76,43,45,47,48,50,52,53,55,57,59],'Mire primero la clave y después la nota.'],
 ['Sostenidos y bemoles','g',['61s','63b','66s','68s','70b'],[60,62,64,65,67,69,71],'El signo ♯ (sostenido) sube a la tecla negra de la derecha. El signo ♭ (bemol) baja a la tecla negra de la izquierda.'],
 ['Su canción, en partitura','c',[],[],'Pedazos de la mano derecha de la canción que tiene abierta.',5]];
let lq=null,lmic=false,lesc=-1,lw={},lp=0,lesp=0,lult=0,lcl='g';
const pars=x=>typeof x==='string'?Nt(+x.slice(0,2),x[2]):Nt(x);
const donde=(n,c)=>{const p=n.d-(c==='g'?30:18);return p===-2?'en una rayita propia, debajo':p===-1?'colgada debajo de la primera línea':p===10?'en una rayita propia, arriba':p===9?'encima de la última línea':p%2?'en el espacio '+(p+1)/2+', contando desde abajo':'en la línea '+(p/2+1)+', contando desde abajo'};
function pent(ns,c,hecho=-1,nombres){const sp=18,yB=120,b=c==='g'?30:18,W=340,y=d=>yB-(d-b)*sp/2,k=sp/250,x0=92,dx=ns.length>1?(W-x0-14)/ns.length:0;let o='';
  for(let i=0;i<5;i++)o+=`<path d="M8 ${yB-i*sp}H${W-8}" stroke="#1c0a0e" stroke-width="1.6"/>`;
  o+=`<path transform="translate(16 ${y(c==='g'?32:24)}) scale(${k} ${-k})" d="${GL[c]}"/>`;
  ns.forEach((n,i)=>{const x=dx?x0+dx*(i+.35):200,Y=y(n.d),col=i<hecho?'#14784a':'#1c0a0e',w=295*k;
    if(i===hecho&&ns.length>1)o+=`<rect x="${x-9}" y="14" width="${w+18}" height="150" rx="8" fill="#ffd34d" opacity=".45"/>`;
    for(let d=b-2;d>=n.d;d-=2)o+=`<path d="M${x-7} ${y(d)}h${w+14}" stroke="#1c0a0e" stroke-width="2"/>`;for(let d=b+10;d<=n.d;d+=2)o+=`<path d="M${x-7} ${y(d)}h${w+14}" stroke="#1c0a0e" stroke-width="2"/>`;
    const up=n.d<b+4;o+=`<path d="M${up?x+w-1:x+1} ${Y}v${up?-58:58}" stroke="${col}" stroke-width="2.2"/><path transform="translate(${x} ${Y}) scale(${k} ${-k})" fill="${col}" d="${GL.n}"/>`;
    if(n.a)o+=`<path transform="translate(${x-22} ${Y}) scale(${k} ${-k})" fill="${col}" d="${GL[n.a]}"/>`;
    if(nombres)o+=`<text x="${x+w/2}" y="184" text-anchor="middle" font-size="19" font-weight="700" fill="#a3142c">${nom(n)}</text>`});
  return`<svg class="pen" viewBox="0 0 ${W} ${nombres?192:172}" role="img" aria-label="Pentagrama">${o}</svg>`}
function tecl(lo,hi){const w=[];for(let m=lo;m<=hi;m++)if(!blk(m))w.push(m);let o=w.map(m=>`<button class="w${m===60?' do':''}" data-m="${m}">${m===60?'Do4':NN[dia(m)%7]}</button>`).join('');
  w.forEach((m,i)=>{if(blk(m+1)&&m<hi)o+=`<button class="n" data-m="${m+1}" aria-label="tecla negra" style="left:${(i+.68)/w.length*100}%;width:${.64/w.length*100}%"></button>`});return`<div class="kb">${o}</div>`}
const lmsg=t=>{const e=$('lm');if(e)e.textContent=t};
const lbot=()=>{const e=$('lk2');if(e)e.textContent=lmic?'Responder en la pantalla':'Responder con mi piano'};
function leer(){lesc=-1;lq=null;const g=store.get('lee',[]),ya=LV.findIndex((_,i)=>!g[i]);$('lh').textContent='La escalera';$('lc').textContent='Cerrar';
  $('lz').innerHTML='<p>Empiece abajo, en el escalón 1, y suba. El oscuro es el que le toca ahora.</p><div class="esc">'+LV.map((l,i)=>`<button data-l="${i}" class="${g[i]?'si':i===ya?'ya':''}" style="margin-left:${i*3}%"><b>${g[i]?'✓':i+1}</b>${l[0]}</button>`).join('')+'</div>';
  if(!$('dl').open)$('dl').showModal();for(const b of $('lz').querySelectorAll('[data-l]'))b.onclick=()=>lintro(+b.dataset.l);($('lz').querySelector('.ya')||$('lz').querySelector('button')).scrollIntoView({block:'center'})}
function lintro(i){lesc=i;lq=null;const l=LV[i],nu=l[2].map(pars),c=l[1]==='f'?'f':'g';$('lh').textContent='Escalón '+(i+1);$('lc').textContent='Escalera';const ej=nu.length?nu:l[1]==='c'?trozo():l[1]==='2'?null:[60,64,67,72].map(m=>Nt(m));
  $('lz').innerHTML=`<h3 style="margin-top:6px">${l[0]}</h3><p>${l[4]}</p>`+(ej?pent(ej,c,-1,true):pent([Nt(60),Nt(67)],'g',-1,true)+pent([Nt(60),Nt(53)],'f',-1,true))+(nu.length?'<p>'+nu.map(n=>`<b>${nom(n)}</b>: ${n.a?'tecla negra':donde(n,c)}`).join('.<br>')+'.</p>':'')+`<button class="k" id="lo" style="width:100%">Oírlas</button><button class="big" id="le">Empezar</button>`;$('dl').scrollTop=0;
  $('lo').onclick=()=>audio().then(()=>(ej||[Nt(60),Nt(67),Nt(60),Nt(53)]).forEach((n,j)=>snd(n.m,ac.currentTime+.05+j*.65,.6,1))).catch(()=>{});
  $('le').onclick=()=>{audio().catch(()=>{});lw={};for(const n of[...l[2],...l[3]])lw[n]=l[2].includes(n)?2:1;lp=0;lsig()}}
function trozo(){const r=[];for(const n of S.n)if(n[3]===0&&n[2]>=60&&n[2]<=79){if(r.length&&n[0]-r.at(-1)[0]<.04)r.at(-1)[1]=Math.max(r.at(-1)[1],n[2]);else r.push([n[0],n[2]])}
  const q=r.length>=5?r:himno().n.filter(n=>!n[3]).map(n=>[n[0],n[2]]),a=Math.floor(Math.random()*(q.length-4));return q.slice(a,a+5).map(n=>Nt(n[1],blk(n[1])?'s':''))}
function azar(){const k=Object.keys(lw).filter(x=>String(x)!==String(lult)||Object.keys(lw).length<2),t=k.reduce((s,x)=>s+lw[x],0);let r=Math.random()*t;for(const x of k)if((r-=lw[x])<=0){lult=x;return pars(isNaN(x)?x:+x)}return pars(isNaN(k[0])?k[0]:+k[0])}
const meta=()=>LV[lesc][5]?20:12;
function lsig(){const l=LV[lesc];let n=l[1]==='c'?trozo():l[5]?Array.from({length:l[5]},azar):[azar()];lcl=l[1]==='2'?(n[0].m<60||n[0].m===60&&Math.random()<.5?'f':'g'):l[1]==='f'?'f':'g';lq={n,i:0,mal:false};lesp=performance.now()+(lmic?350:0);lpin(l[5]?'Lea de izquierda a derecha. Toque la nota que está en amarillo.':'¿Qué nota es? Tóquela.')}
function lpin(t){const l=LV[lesc],t_=[...l[2],...l[3]].map(x=>pars(x).m),b=l[1]==='c'||l[1]==='2'?(lcl==='f'?[43,60]:[60,79]):[Math.min(...t_),Math.max(...t_)],lo=b[0]===43?43:lcl==='f'?Math.min(b[0],53):60,hi=lcl==='f'?60:Math.max(67,b[1]);
  $('lz').innerHTML=`<div class="pg" aria-label="Avance del escalón"><b style="width:${lp/meta()*100}%"></b></div>${pent(lq.n,lcl,lq.n.length>1?lq.i:-1)}<p id="lm" role="status"></p>${tecl(lo,hi)}<div class="row"><button class="k" id="lp2">Dame una pista</button><button class="k" id="lk2"></button></div>`;lmsg(t);lbot();
  for(const b of $('lz').querySelectorAll('.kb button'))b.onpointerdown=e=>{e.preventDefault();const m=+b.dataset.m;if(!lmic)audio().then(()=>snd(m,ac.currentTime,1.2,.9)).catch(()=>{});lresp(m)};
  $('lp2').onclick=()=>{const n=lq.n[lq.i];lmsg('Está '+donde(n,lcl)+'. '+(lcl==='g'?'Líneas: Mi, Sol, Si, Re, Fa. Espacios: Fa, La, Do, Mi.':'Líneas: Sol, Si, Re, Fa, La. Espacios: La, Do, Mi, Sol.')+(n.a==='s'?' Con ♯ es la negra de la derecha.':n.a==='b'?' Con ♭ es la negra de la izquierda.':''))};
  $('lk2').onclick=()=>{if(lmic){lmic=false;micClose();lbot();lmsg('Toque la tecla de esa nota.')}else ask('lee')}}
function lresp(m){if(!lq||lq.fin)return;const n=lq.n[lq.i],k=n.a?n.m+n.a:n.m,ok=lmic?m%12===n.m%12:m===n.m,t=$('lz').querySelector(`[data-m="${n.m}"]`);
  if(!ok){if(!lq.mal)lp=Math.max(0,lp-1);lq.mal=true;if(k in lw)lw[k]+=2;const o=$('lz').querySelector(`[data-m="${m}"]`);o?.classList.add('no');setTimeout(()=>o?.classList.remove('no'),600);t?.classList.add('ok');lmsg((lmic?'Oí ':'Tocó ')+NM[m%12]+'. Esta es '+nom(n)+': está '+donde(n,lcl)+'. Toque la tecla verde.');$('lz').querySelector('.pg b').style.width=lp/meta()*100+'%';return}
  if(!lq.mal){lp++;if(k in lw)lw[k]=Math.max(.4,lw[k]*.6)}lq.mal=false;lq.i++;
  if(lq.i<lq.n.length&&lp<meta())return lpin('Bien: '+nom(n)+'. Siga con la que está en amarillo.');
  lq.fin=true;t?.classList.add('ok');lmsg('Bien: '+nom(n)+'.');const b=$('lz').querySelector('.pg b');b.style.width=Math.min(1,lp/meta())*100+'%';const yo=lq;
  setTimeout(()=>{if(lq!==yo||!$('dl').open)return;if(lp>=meta())lgana();else lsig()},650)}
function lgana(){const g=store.get('lee',[]);g[lesc]=1;store.set('lee',g.map?Array.from({length:LV.length},(_,i)=>g[i]?1:0):g);lq=null;const u=lesc===LV.length-1,i=lesc;$('lh').textContent='¡Subió el escalón '+(i+1)+'!';
  $('lz').innerHTML=`<p style="font-size:20px">${u?'Ya lee partituras en las dos claves. Siga practicando con otras canciones: ábralas y vuelva a este escalón.':'Ya reconoce estas notas. El siguiente es: <b>'+LV[i+1][0]+'</b>.'}</p>${u?'':'<button class="big" id="lx1">Subir al siguiente</button>'}<button class="k" id="lx2" style="width:100%;margin-top:10px">Ver la escalera</button>`;
  if(!u)$('lx1').onclick=()=>lintro(i+1);$('lx2').onclick=leer;audio().then(()=>[60,64,67,72].forEach((m,j)=>snd(m,ac.currentTime+j*.12,.8,.8))).catch(()=>{})}
$('lc').onclick=()=>lesc>=0?leer():$('dl').close();$('dl').onclose=()=>{lq=null;lesc=-1;if(lmic){lmic=false;micClose()}};
/* ---------- cancionero: la letra en su lugar, con los acordes encima ---------- */
let can=null;const sil=l=>Math.max(1,(l.normalize('NFD').replace(/[\u0300-\u036f]/g,'').match(/[aeiouy]+/gi)||[]).length),lk=()=>'let_'+String(id).replace(/[^\p{L}\p{N}]+/gu,'_').slice(0,60);
function colocar(txt,N){const l=txt.split(/\r?\n/).map(x=>x.trim()).filter(Boolean),r=l.map(x=>/^\[(\d+):(\d+(?:\.\d+)?)\](.*)$/.exec(x)).filter(m=>m&&m[3].trim());if(r.length>1)return r.map(m=>[+m[1]*60+ +m[2],m[3].trim()]);
  const L=l.filter(x=>!/^\[.*\]$/.test(x)),n=N.length;if(!n)return L.map((s,i)=>[i*4,s]);const w=L.map(sil),T=w.reduce((a,b)=>a+b,0),be=S.q.length>1?S.q[1][0]-S.q[0][0]:.6,ini=N.map((x,i)=>!i||x[0]-(N[i-1][0]+N[i-1][1])>be*.3||N[i-1][1]>=be*1.4);let q=0,ult=-1;
  return L.map((s,i)=>{let k=Math.round(q/T*n),mj=k,d=Math.max(2,w[i]*.45*n/T)+1;for(let j=ult+1;j<n;j++)if(ini[j]&&Math.abs(j-k)<d){d=Math.abs(j-k);mj=j}k=Math.min(n-1,Math.max(ult+1,mj));ult=k;q+=w[i];return[N[k][0],s]}).map((x,i,a)=>{if(i&&x[0]<=a[i-1][0])x[0]=a[i-1][0]+.3;return x})}
const TPL=[['',[0,4,7]],['m',[0,3,7]],['7',[0,4,7,10]],['m7',[0,3,7,10]],['dim',[0,3,6]]];
function acordes(){if(S.ac)return S.ac;const o=[],b=S.b.length?S.b:[0];for(let i=0;i<b.length;i++){const e=b[i+1]??dur,m=(b[i]+e)/2,cu=(x,y)=>{const w=new Float32Array(12);let bj=null;for(const n of S.n){const t=Math.min(y,n[0]+n[1])-Math.max(x,n[0]);if(t>.03){w[n[2]%12]+=t;if(!bj||n[2]<bj)bj=n[2]}}if(bj==null)return null;const T=w.reduce((a,c)=>a+c);let mj=null;
    for(let r=0;r<12;r++)for(const[t,p]of TPL){const d=p.reduce((a,x)=>a+w[(r+x)%12],0),v=d-(T-d)*.7+(bj%12===r?T*.25:0)-(p.length>3?T*.1:0)-(w[r]?0:T*.2);if(!mj||v>mj.v)mj={v,n:NM[r]+t}}return mj.n};
    const A=cu(b[i],m),B=cu(m,e);for(const[t,a]of A===B?[[b[i],A]]:[[b[i],A],[m,B]])if(a&&o.at(-1)?.[1]!==a)o.push([t,a])}return S.ac=o}
function cancionero(){pause();const l=store.get(lk(),[]),A=acordes();can={l,k:-1};const ec=x=>x.replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
  $('kz').innerHTML=`<h3 style="margin-top:0">${ec(S.t)}</h3><div class="dos"><button data-k="todo" aria-pressed="${!cant}">Completa</button><button data-k="canta" aria-pressed="${cant}">Para cantar</button></div><p>${cant?'Suena solo el acompañamiento: la melodía la pone usted con la voz.':'Suena todo: la melodía y el acompañamiento.'}</p><button class="big" data-k="toca">▶ Tocar / Pausa</button>`+(l.length?'<div style="margin-top:12px">'+l.map((x,i)=>{const z=l[i+1]?.[0]??x[0]+8,a=A.filter(a=>a[0]>=x[0]-.15&&a[0]<z-.15),v=A.findLast?.(a=>a[0]<x[0]-.15),q=v&&(!a.length||a[0][0]>x[0]+.4)?[v,...a]:a;let u=-1;return`<button class="ver" data-k="ir" data-i="${i}"><span class="aco">${q.map(a=>{const p=Math.max(u+15,Math.min(86,Math.max(0,(a[0]-x[0])/Math.min(z-x[0],8)*100)));u=p;return p>95?'':`<i style="left:${p}%">${a[1]}</i>`}).join('')}</span>${ec(x[1])}</button>`}).join('')+'</div><p>Toque una línea para ir ahí. Si una entra antes o después, toque este botón justo cuando se canta:</p><button class="k" data-k="ahora" style="width:100%">La línea que sigue empieza ahora</button>':'')+`<h3>${l.length?'Cambiar la letra':'Agregar la letra'}</h3><p>Péguela aquí, una línea por renglón. Queda guardada en su teléfono.</p><textarea id="ltx" rows="8" placeholder="Pegue la letra aquí">${ec(l.map(x=>x[1]).join('\n'))}</textarea><button class="k" data-k="pon" style="width:100%">Ponerla en la canción</button>`;if(!$('dk').open)$('dk').showModal()}
$('kz').onclick=e=>{const b=e.target.closest('[data-k]');if(!b)return;const k=b.dataset.k;if(k==='toca')return play();if(k==='todo'||k==='canta'){cant=k==='canta';ui();return cancionero()}
  if(k==='pon'){store.set(lk(),colocar($('ltx').value,S.n.filter(n=>n.mel)));cancionero();$('dk').scrollTop=0;return}if(k==='ir'){seek(can.l[b.dataset.i][0]);can.k=-1}
  if(k==='ahora'){const x=can.l[Math.min(can.l.length-1,can.k+(on?1:0))];if(x){x[0]=Math.max(0,pos);store.set(lk(),can.l);can.k=-1}}};
setInterval(()=>{if(!can||!$('dk').open)return;let k=-1;can.l.forEach((x,i)=>{if(x[0]<=pos+.08)k=i});if(k===can.k)return;can.k=k;const v=$('kz').querySelectorAll('.ver');v.forEach((e,i)=>e.classList.toggle('ya',i===k));v[k]?.scrollIntoView({block:'center',behavior:'smooth'})},80);
$('bl').onclick=cancionero;
let dl=null;window.claude?.use?.('downloads').then(d=>dl=d).catch(()=>{});
$('bk').onclick=async()=>{if(!mine.length){$('bk').textContent='Todavía no hay canciones suyas';return}
  const data=copia(),filename='Piano_JAT_copia.json';
  try{if(APP){if(!APP.guardar(filename,data))throw 0;$('bk').textContent='Copia guardada en Descargas, carpeta Piano JAT';return}const F=new File([data],filename,{type:'application/json'});if(dl)await dl.save({filename,data});else if(window.claude?.use)throw 0;else if(navigator.standalone&&navigator.canShare?.({files:[F]}))await navigator.share({files:[F]});else{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'application/json'}));a.download=filename;a.click()}$('bk').textContent='Copia guardada'}
  catch(e){$('bk').textContent=e?.code==='declined'?'No se guardó. Tocar para intentar otra vez':'En este enlace no se puede guardar la copia'}};
const URLP=SOLA;
$('wa').href='https://wa.me/?text='+encodeURIComponent('Piano JAT: aprenda canciones en piano desde el celular. Ábralo aquí: '+URLP);$('lk').textContent=URLP;
$('cp').onclick=async()=>{try{await navigator.clipboard.writeText(URLP);$('cp').textContent='Enlace copiado'}catch{$('cp').textContent='Mantenga presionado el enlace para copiarlo'}};
/* pantalla completa: esconde los botones siempre; y si el navegador deja, también sus barras */
function full(v){document.body.classList.toggle('lleno',v);$('full').textContent=v?'✕ Salir':'Pantalla completa';cam=-1;if(sheet)rs=true;
  if(APP)APP.completa(v);if(v){APP||document.documentElement.requestFullscreen?.({navigationUI:'hide'})?.catch(()=>{});say('Para ver los botones otra vez, toque «Salir».',3000)}else if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})}
$('full').onclick=()=>full(!document.body.classList.contains('lleno'));document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&document.body.classList.contains('lleno'))full(false)});
$('vw').onclick=()=>view(!sheet);
const place=()=>{if(matchMedia('(max-height:480px)').matches)$('now').insertBefore($('za'),$('nr'));else $('hd').insertBefore($('za'),$('hb'))};place();addEventListener('resize',place);
addEventListener('keydown',e=>{if(e.code==='Space'&&!document.querySelector('dialog[open]')&&e.target.tagName!=='BUTTON'){e.preventDefault();play()}});
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(on)pause();if(calib)$('dc').close()}});
S=himno();load().then(()=>{if(APP){recibir();if(APP.permisoArchivos())APP.buscarArchivos();else if(!store.get('pidio',0)){store.set('pidio',1);permiso()}}const l=store.get('last','himno'),at=store.get('pos',0),m=mine.find(s=>'m:'+s.t===l);S=himno();if(m)setSong(m,l,at||undefined);else pick(l,at||undefined);
 const q=store.get('pend',null);store.set('pend',null);if(q&&Date.now()-q.t<60000)setTimeout(()=>{ask(q.w);$('mn').textContent='Ya tengo permiso. Toque otra vez «En mi piano».'},300);
 say('Toque ▶ Tocar. Azul: mano derecha. Amarillo: mano izquierda.',7000);
ui();view(sheet);draw()});
if(location.hostname==='localhost')window.T={get lq(){return lq},get lp(){return lp},LV,EJ,CA,colocar,acordes,get cant(){return cant},ejer,canta,blk,get els(){return els},get sheet(){return sheet},note,ear,get cal(){return cal},get tu(){return TU},fingers,fin,get ls(){return ls},get s(){return{S,pos,on,need:need&&[...need],ix,rate,dur,A,Z,hand,lo,hi,live:live.size,mine}},readFile,seek,take,X,KW,g:()=>({kw,KH,H})};
}
