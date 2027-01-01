// El oído: reconoce las notas de la guitarra por el micrófono (el mismo cálculo de Piano JAT) y mide la afinación.
let TU=0,TH=4e-5;const Hz=k=>440*2**((k-69+TU/100)/12),FF={};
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
export const calibrar=(c,h)=>{TU=c;if(h)TH=h};
export { ear, note };
/** Tono que suena (una sola cuerda): autocorrelación normalizada. Devuelve frecuencia o 0. */
export function tono(x,sr){const n=4096,o=x.length-n-Math.ceil(sr/65);if(o<0)return 0;let e=0;for(let i=0;i<n;i++)e+=x[o+i]**2;if(e/n<4e-7)return 0;
  const mi=Math.floor(sr/420),ma=Math.ceil(sr/65),d=new Float32Array(ma+2);let ac=0,best=0;
  for(let t=1;t<=ma+1;t++){let s=0;for(let i=0;i<n;i+=2){const q=x[o+i]-x[o+i+t];s+=q*q}ac+=s;d[t]=ac?s*t/ac:1}
  let mn=1;for(let t=mi;t<=ma;t++)mn=Math.min(mn,d[t]);if(mn>.3)return 0;for(let t=mi;t<=ma;t++)if(d[t]<mn+.12){ // el primer valle hondo: así no cae una octava abajo
    while(t<ma&&d[t+1]<d[t])t++;best=t;break}
  if(!best)return 0;const a=d[best-1],b=d[best],c=d[best+1],k=best+(a-c)/(2*(a-2*b+c)||1);return sr/k}
let ac,ms,an,mb,env=[],ons=[],vis=0;
export const oyendo=()=>!!ms;
export async function abrir(){if(ms)return;if(!navigator.mediaDevices?.getUserMedia)throw Error('Aquí no se puede usar el micrófono');
  const q=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
  ac||=new (window.AudioContext||window.webkitAudioContext)();await ac.resume();ms=q;const s=ac.createMediaStreamSource(ms);an=ac.createAnalyser();an.fftSize=16384;mb=new Float32Array(16384);const z=ac.createGain();z.gain.value=0;s.connect(an);an.connect(z);z.connect(ac.destination);an.src=s;env=[];ons=[];return ms}
export function cerrar(){ms?.getTracks().forEach(t=>t.stop());try{an?.src.disconnect()}catch{}ms=an=null}
export const corriente=()=>ms;
/** Se llama seguido. golpe = acaba de sonar algo nuevo; nivel = volumen; muestras para reconocer. */
export function oye(){if(!an)return null;an.getFloatTimeDomainData(mb);const t=ac.currentTime;let e=0;for(let i=mb.length-1024;i<mb.length;i++)e+=mb[i]**2;e=Math.sqrt(e/1024);vis=Math.max(e,vis*.8);
  const mn=Math.min(...env.slice(-5).map(q=>q[1]),1);let g=false;if(e>.0015&&e>mn*1.4&&env.length>2&&t-(ons.at(-1)??-1)>.11){ons.push(t);g=true;if(ons.length>30)ons.shift()}env.push([t,e]);if(env.length>12)env.shift();return{t,golpe:g,ultimo:ons.at(-1)??-9,nivel:vis,x:mb,sr:ac.sampleRate}}
/** ¿Suenan estas notas? Devuelve cuántas de ellas oye. */
export const cuantas=(x,sr,ms)=>{const pk=ear(x,sr);return ms.filter(m=>note(pk,m,ms.filter(q=>q!==m))).length};
export const cual=(x,sr)=>{const f=tono(x,sr);return f?Math.round(69+12*Math.log2(f/440)-TU/100):0};
