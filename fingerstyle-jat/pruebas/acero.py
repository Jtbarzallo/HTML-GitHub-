# Graba un arreglo de solista.mjs con una guitarra de verdad: acero.py ARREGLO.json SHINYGUITAR EMILYGUITAR SALIDA.wav [META_NYLON] (con lo último usa cuerdas de nailon)
import sys,json,glob,re,os,subprocess,wave,numpy as np
from scipy.signal import sosfilt,butter,fftconvolve
J,SH,EM,OUT=sys.argv[1:5];NY=sys.argv[5] if len(sys.argv)>5 else None;SR=44100;rg=np.random.default_rng(7);R=json.load(open(J))
rd=lambda f:np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-f','f32le','-ac','1','-ar',str(SR),'-'],capture_output=True,check=True).stdout,'f4').astype('f8')
N={'c':0,'db':1,'d':2,'eb':3,'e':4,'f':5,'gb':6,'g':7,'ab':8,'a':9,'bb':10,'b':11};S={}
def ini(x):p=abs(x).max();return max(0,int(np.argmax(abs(x)>p*.05))-60)
def pone(x,m): # afinación real de la toma, en semitonos
    f0=440*2**((m-69)/12);y=x[6000:6000+44100];F=abs(np.fft.rfft(y*np.hanning(len(y)),1<<19));fr=np.fft.rfftfreq(1<<19,1/SR);v=[]
    for h in(1,2,3):
        z=(fr>f0*h*.965)&(fr<f0*h*1.035);v.append((F[z].max(),12*np.log2(fr[z][F[z].argmax()]/f0/h)))
    return max(v)[1]
for f in ([] if NY else glob.glob(SH+'/Samples/acoustic/*_vl*')):
    q=re.match(r'([a-g]b?)(\d)_vl(\d)_rr(\d)',os.path.basename(f));m=12*(int(q[2])+1)+N[q[1]]
    if m>78:continue
    x=rd(f);x=x[ini(x):];S.setdefault((m,int(q[3])),[]).append((x/np.sqrt((x[:15000]**2).mean()),pone(x,m)))
if NY:
    AFI=[40,45,50,55,59,64];NC={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11};CU={'LowE':0,'A':1,'D':2,'G':3,'B':4,'HighE':5};NN={}
    for f in glob.glob(NY+'/ogg/*.ogg'):
        q=re.search(r'String(\w+?)_Vel0(\d)\w+_([A-G])(s?)(\d)_',f);m=12*(int(q[5])+1)+NC[q[3]]+(q[4]=='s');NN[(CU[q[1]],m-AFI[CU[q[1]]],int(q[2]))]=f
    hoy={}
    def nailon(s,f,v,k): # la misma cuerda y el mismo traste; a veces la toma del traste vecino, para que no suene calcada
        g=[f,f,f+1,f-1][k%4] if f>1 else [f,f,f+1][k%3];g=g if (s,g,v) in NN else f if (s,f,v) in NN else min((q[1] for q in NN if q[0]==s and q[2]==v),key=lambda q:abs(q-f))
        if (s,g,v) not in hoy:x=rd(NN[(s,g,v)]);x=x[ini(x):];hoy[(s,g,v)]=(x/np.sqrt((x[:15000]**2).mean()),pone(x,AFI[s]+g),AFI[s]+g)
        return hoy[(s,g,v)]
RA=sorted({k[0] for k in S}) or [0];S=S or {(0,1):[(np.zeros(9),0)]};print('tomas',sum(map(len,S.values())),'raíces',RA,'desafinación máx (centésimas)',round(100*max(abs(t[1]) for v in S.values() for t in v)))
def ruidos(p,k=99):
    o=[]
    for f in sorted(glob.glob(p))[:k]:x=rd(f);x=x[ini(x):];o.append(x/(abs(x).max()+1e-9))
    return o
cen=lambda x:(lambda F,f:(F*f).sum()/F.sum())(abs(np.fft.rfft(x,1<<16))**2,np.fft.rfftfreq(1<<16,1/SR))
PE=sorted(ruidos(SH+'/Samples/acoustic/perc*'),key=cen);MU=ruidos(SH+'/Samples/acoustic/mute_strings*');RE=ruidos(SH+'/Samples/acoustic/*release*');DE=ruidos(EM+'/noises/fingering*');print('golpes, centro Hz',[int(cen(x)) for x in PE])
L=int((R['dura']+5)*SR);A=np.zeros(L);vez={}
def suma(x,t,g):
    i=max(0,int(t*SR));x=x[:L-i];A[i:i+len(x)]+=x*g
def lee(x,ps): # lectura a velocidad variable
    p=np.cumsum(ps)-ps[0];p=p[p<len(x)-2];i=p.astype(int);f=p-i;return x[i]*(1-f)+x[i+1]*f
sec=lambda t:[s for s in R['secciones'] if s['ini']<=t+.05][-1]
EXP={'pp':.62,'p':.72,'mp':.84,'mf':.95,'f':1.06};ul=None;sil=0
for n in sorted(R['notas'],key=lambda n:n['ini']):
    e=EXP[sec(n['ini'])['dx']];t=max(0,n['ini'])
    if n.get('callada'):continue
    if n.get('x'): # palma: cuerdas apagadas y un poco de madera
        k=vez['x']=vez.get('x',-1)+1;suma(MU[k*7%len(MU)][:12000],t,.13*n['v']/80*e);suma(PE[k*3%5][:14000],t,.17*n['v']/80*e);continue
    arm=n.get('arm');m=n['m'];base=m-12 if arm else m;v=n['v'];cv=(1 if v<66 else 2) if n['tr']!='mel' or n.get('mot') else (2 if v<110 else 3)
    if n['voz']=='b':cv=2 if v<92 else 3
    if n.get('ras'):cv=(2 if e<1 else 3) if not n.get('fz') else 1 if v<56 else 2 if v<86 else 3
    if arm:cv=3
    r=min(RA,key=lambda q:(abs(q-base),q>base));l=S[(r,cv)] if not NY else S[(0,1)];kk=(n['s'],base) if NY else r;k=vez[kk]=vez.get(kk,-1)+1;x,des=l[k%len(l)]
    if NY:x,des,r=nailon(n['s'],base-AFI[n['s']],min(3,cv),k)
    d=n['dur']+(.05 if n['tr']=='mel' else .02);ln=int((d+.35)*SR);p=np.full(ln,2**((base-r-des)/12));tt=np.arange(ln)/SR
    if n.get('gl'):g=min(.12,d*.3);p*=2**(n['gl']*np.clip(1-(tt-.02)/g,0,1)/12);suma(DE[k%len(DE)],t,.035*e)
    if n.get('vb'):p*=2**(.09*np.clip((tt-.35)/.5,0,1)*np.sin(2*np.pi*(4.6+rg.random()*.6)*(tt-.35))/12)
    y=lee(x[1500:] if n.get('ho') else x,p)
    if arm: # armónico: al tocar el nodo solo quedan los parciales pares; se logra sumando la toma con ella misma a media vuelta de cuerda
        T=SR/(440*2**((base-69)/12))/2;i=int(T);f=T-i;z=np.pad(y,(i+1,0));y=(y+z[1:len(y)+1]*(1-f)+z[:len(y)]*f)/2
    E=np.ones(len(y));a=220 if n.get('ho') or n.get('gl') else 30;E[:a]=np.linspace(0,1,a);q=int(d*SR)
    if q<len(y):E[q:]=np.exp(-np.arange(len(y)-q)/(SR*(.07 if n['tr']=='mel' else .11)))
    g=(v/100)**1.35*{'m':1.3 if NY else 1.0,'b':.80,'a':.92,'r':.52,'h':1.15}[n['voz']]*(.72 if n.get('ho') else 1)*(1.08 if n['s']==5 else 1)
    suma(y*E,t,.105*g*e)
    if n['s']<=2 and n['f'] and not n.get('fz') and ul is not None and abs(ul-n['f'])>=2 and rg.random()<.45:suma(DE[int(rg.integers(len(DE)))],t-.07,.018*e);sil+=1
    if n['s']<=2:ul=n['f'] or ul
    if n.get('cola') and rg.random()<.5:suma(RE[int(rg.integers(len(RE)))][:9000],t+d,.016)
for g in R['golpes']:suma((MU[3] if g['k']=='apagado' else PE[1])[:16000],g['ini'],.30 if g['k']=='apagado' else .34)
# la caja de madera, y una sala pequeña
def pico(f,db,q):
    a=10**(db/40);w=2*np.pi*f/SR;al=np.sin(w)/2/q;c=np.cos(w);b=np.array([1+al*a,-2*c,1-al*a,1+al/a,-2*c,1-al/a]);return (b/b[3])[None]
x=sosfilt(butter(2,58,'high',fs=SR,output='sos'),A)
for f,db,q in ((108,2.5,1.6),(205,.5,1.2),(420,-1,1),(3000,3.5,.7),(7500,6,.6)) if NY else ((108,3.5,1.6),(205,2.0,1.2),(420,-1.5,1),(2600,-1.0,.8),(6800,-3.5,.7)):x=sosfilt(pico(f,db,q),x)
n=int(1.5*SR);tt=np.arange(n)/SR;out=[]
for c in(0,1):
    h=np.random.default_rng(20+c).standard_normal(n);h=sosfilt(butter(1,[180,4200],'band',fs=SR,output='sos'),h)*np.exp(-tt/.23);h[:int(.012*SR)]=0
    for t,g in((.0071,.5),(.0133,.38),(.0197,.3),(.029,.22)):h[int((t+c*.0019)*SR)]+=g*6
    h/=np.sqrt((h**2).sum());out.append(x+.20*fftconvolve(x,h)[:len(x)])
y=np.stack(out,1);pk=abs(y).max();print('pico',round(pk,3),'ruidos de dedos',sil)
g=.0+10**(-18.5/20)/np.sqrt((y[int(20*SR):int(240*SR)]**2).mean());y=y*g;y=np.where(abs(y)>.7,np.sign(y)*(.7+.27*np.tanh((abs(y)-.7)/.27)),y);y[-SR*2:]*=np.linspace(1,0,SR*2)[:,None]
w=wave.open(OUT,'wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((y*32767).astype('<i2').tobytes());w.close()
m=y.mean(1);B=[(60,130),(130,300),(300,800),(800,2000),(2000,5000),(5000,12000)];F=np.mean([abs(np.fft.rfft(m[i:i+8192]*np.hanning(8192)))**2 for i in range(SR*20,min(SR*240,len(m)-8192),8192)],0);f=np.fft.rfftfreq(8192,1/SR);v=np.array([10*np.log10(F[(f>=a)&(f<b)].sum()) for a,b in B]);print('color',np.round(v-v.max()).astype(int),'recortado',int((abs(y)>.96).sum()))
for i,s in enumerate(R['secciones']):
    z=R['secciones'][i+1]['ini'] if i+1<len(R['secciones']) else R['dura'];q=m[int(s['ini']*SR):int(z*SR)];print(f"{int(s['ini'])//60}:{int(s['ini'])%60:02d}",s['n'],round(20*np.log10(np.sqrt((q**2).mean())),1))
