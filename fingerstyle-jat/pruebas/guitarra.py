# La guitarra de verdad: guitarra.py ARREGLO.json SALIDA.wav acero|nailon   (carpetas de grabaciones en GS)
# Cada nota sale de la misma cuerda y el mismo traste donde se toca; nada se genera por computadora, salvo la sala.
import sys,json,glob,re,os,subprocess,wave,numpy as np
from scipy.signal import sosfilt,butter,fftconvolve
J,OUT,TIPO=sys.argv[1:4];GS=os.environ.get('GS','/home/claude/gs');SR=44100;rg=np.random.default_rng(11);R=json.load(open(J));AF=[40,45,50,55,59,64]
D=GS+('/mosn/systems/instruments/meta-steel-guitar/ogg' if TIPO=='acero' else '/mos/systems/instruments/meta-nylon-guitar/ogg')
rd=lambda f:np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-f','f32le','-ac','1','-ar',str(SR),'-'],capture_output=True,check=True).stdout,'f4').astype('f8')
NC={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11};CU={'LowE':0,'A':1,'D':2,'G':3,'B':4,'HighE':5};F={}
for f in glob.glob(D+'/*.ogg'):
    q=re.search(r'String(LowE|HighE|A|D|G|B)_Vel0(\d)\w*?_([A-G])(s?)(\d)_',f);c=CU[q[1]];F[(c,12*(int(q[5])+1)+NC[q[3]]+(q[4]=='s')-AF[c],int(q[2]))]=f
hoy={}
def toma(c,t,v):
    k=(c,t,v)
    if k not in hoy:
        x=rd(F[k])[:SR*9];p=abs(x).max();i=max(0,int(np.argmax(abs(x)>p*.04))-40);x=x[i:];x-=x.mean();m=AF[c]+t;f0=440*2**((m-69)/12);y=x[5000:5000+44100];Y=abs(np.fft.rfft(y*np.hanning(len(y)),1<<19));fr=np.fft.rfftfreq(1<<19,1/SR);w=[]
        for h in(1,2,3):
            z=(fr>f0*h*.97)&(fr<f0*h*1.03);w.append((Y[z].max(),12*np.log2(fr[z][Y[z].argmax()]/f0/h)))
        hoy[k]=(x,max(w)[1],np.sqrt((x[:9000]**2).mean()))
    return hoy[k]
def busca(c,t,v,k): # la toma exacta, y de vez en cuando la del traste vecino: dos golpes nunca suenan calcados
    l=[(c,t+d,v) for d in((0,0,1,0,-1,0,1) if t>1 else (0,0,1))];g=l[k%len(l)];return g if g in F else (c,t,v) if (c,t,v) in F else min((q for q in F if q[0]==c and q[2]==v),key=lambda q:abs(q[1]-t))
REF={v:np.median([toma(c,t,v)[2] for (c,t,w) in F if w==v and t in(0,3,7)]) for v in(1,2,3)};print(TIPO,'grabaciones',len(F),'nivel por fuerza',{k:round(float(v),3) for k,v in REF.items()})
def otros(p):
    o=[]
    for f in sorted(glob.glob(p)):x=rd(f);p_=abs(x).max();x=x[max(0,int(np.argmax(abs(x)>p_*.05))-60):];o.append(x/(p_+1e-9))
    return o
MU=otros(GS+'/karoryfer.shinyguitar/Samples/acoustic/mute_strings*');PE=otros(GS+'/karoryfer.shinyguitar/Samples/acoustic/perc*');DE=otros(GS+'/karoryfer.emilyguitar/noises/fingering*')
L=int((R['dura']+6)*SR);B=[np.zeros(L) for _ in range(6)];N=np.zeros(L);vez={};EXP={'pp':.60,'p':.70,'mp':.82,'mf':.94,'f':1.06};DI=R.get('directo');RESON=float(os.environ.get('RESON','.5'));sec=lambda t:[s for s in R['secciones'] if s['ini']<=t+.05][-1]
def pon(A,x,t,g):
    i=max(0,int(t*SR));x=x[:L-i];A[i:i+len(x)]+=x*g
# el barrido del rasgueo: la mano recorre las cuerdas acelerando, y no pega igual en todas
G={}
for n in R['notas']:
    if (n.get('ras') or n.get('ro')) and not DI:G.setdefault(n['t'],[]).append(n)
for t,g in G.items():
    ab=g[0].get('dir',1)>0 if not g[0].get('ro') else True;todo=[n for n in R['notas'] if n['t']==t and not n.get('x')] if t in G else g;todo.sort(key=lambda n:n['s'] if ab else -n['s']);b=min(n['ini'] for n in todo);lento=any(n.get('ro') for n in g);fu=max(n['v'] for n in todo)/100;tot=(.13 if lento else .034-.016*min(1,fu) if len(todo)>3 else .022)*rg.uniform(.8,1.25)
    for i,n in enumerate(todo):
        a=i/max(1,len(todo)-1);n['ini']=b+tot*a**.85+rg.normal(0,.0012);n['pe']=(.88+.2*a if ab else 1.08-.34*a)
cs=[[] for _ in range(6)]
for n in sorted(R['notas'],key=lambda n:n['ini']):
    e=1 if DI else EXP[sec(n['ini'])['dx']];t=max(0,n['ini'])
    if n.get('callada'):continue
    if n.get('x'):
        k=vez['x']=vez.get('x',-1)+1;q=n['v']/80*e;pon(N,MU[k*7%len(MU)][:11000],t,.05*q);pon(N,PE[k*3%5][:12000],t,.05*q)
        for c in ([] if DI else cs):
            if c:c[-1][1]=min(c[-1][1],t+.02)
        continue
    cs[n['s']].append([t,t+n['dur']+(.10 if n['tr']=='mel' else .06),n,e])
for c in range(6):
    for i,(t,z,n,e) in enumerate(cs[c]):
        if DI:z=max(z+RESON,t+2*RESON) # el oído de la máquina da por terminada la nota antes de que la cuerda calle
        if i+1<len(cs[c]):z=min(max(z,t+.03),cs[c][i+1][0]-.004)
        ras=n.get('ras') or n.get('ro');v=n['v'];mel=n['tr']=='mel' and not n.get('fz');du=v+rg.normal(0,4)
        ly=(3 if du>92 else 2 if du>58 else 1) if ras else (3 if du>103 else 2) if mel else (2 if n['voz']=='b' and du>90 else 1)
        arm=n.get('arm');base=n['m']-(12 if arm else 0)-AF[c];k=vez[(c,base)]=vez.get((c,base),-1)+1;q=busca(c,max(0,base),ly,k);x,des,r=toma(*q);d=z-t;ln=int((d+.25)*SR);tt=np.arange(ln)/SR
        ps=2**((base-q[1]-des+rg.normal(0,.025))/12)*(2**(.07*np.clip(v/100-.6,0,.5)*np.exp(-tt/.05)/12)) # al pulsar fuerte la cuerda sube un pelo y vuelve
        if n.get('gl'):g=min(.11,d*.35);ps=ps*2**(n['gl']*np.clip(1-(tt-.015)/g,0,1)/12);pon(N,DE[k%len(DE)],t,.012*e)
        if n.get('vb'):ps=ps*2**(.11*np.clip((tt-.3)/.5,0,1)*np.sin(2*np.pi*(4.5+rg.random()*.7)*(tt-.3))/12)
        x0=x[int(.035*SR):] if n.get('ho') else x;p=np.cumsum(ps)-ps[0];p=p[p<len(x0)-2];ii=p.astype(int);fr=p-ii;y=x0[ii]*(1-fr)+x0[ii+1]*fr
        if arm:T=SR/(440*2**((AF[c]+base-69)/12))/2;i0=int(T);f=T-i0;zz=np.pad(y,(i0+1,0));y=(y+zz[1:len(y)+1]*(1-f)+zz[:len(y)]*f)/2
        s1=sosfilt(butter(1,2600,'high',fs=SR,output='sos'),y);y=y+s1*rg.uniform(-.18,.12)-(s1*.35 if ras and n.get('dir',1)<0 else 0) # la uña nunca cae igual
        E=np.ones(len(y));a=150 if n.get('ho') or n.get('gl') else 12;E[:a]=np.linspace(0,1,a);q1=int(d*SR);cort=i+1<len(cs[c]) and z>=cs[c][i+1][0]-.01;ta=.006 if cort else .045 if mel else .08
        if q1<len(y):E[q1:]=np.exp(-np.arange(len(y)-q1)/(SR*ta))
        g=(REF[ly]/r)**.55/REF[2]*.05*(v/100)**1.5*e*(1.25 if ly==1 else 1)*n.get('pe',1)*10**(rg.normal(0,.8)/20)
        g*=({'m':1.55 if TIPO=='acero' else 1.7} if mel else {'b':1.05,'a':.9,'r':.62,'m':.8,'h':1.2}).get(n['voz'],.8)*(.62 if n.get('ho') else 1);pon(B[c],y*E,t,g)
for i,g in enumerate(R['golpes']):pon(N,(MU[3] if g['k']=='apagado' else PE[(i*3)%6])[:16000],g['ini'],.10 if not DI else .11*g['v'])
x=sum(B)
# las cuerdas al aire resuenan un poco con lo que se toca (por eso una guitarra suena «junta»)
n=int(2.2*SR);tt=np.arange(n)/SR;h=np.zeros(n)
for m in AF:
    f=440*2**((m-69)/12)
    for k in range(1,9):h+=np.sin(2*np.pi*f*k*(1+.00004*k*k)*tt+rg.uniform(0,6.28))*np.exp(-tt*(1.6+.5*k))/k
h/=np.sqrt((h**2).sum());x=x+.045*fftconvolve(x,h)[:L];x=x+N
# sala de madera de 5 x 4 x 2,7 m con dos micrófonos a un metro: rebotes calculados pared por pared
def sala(mic):
    S=np.array([2.1,1.7,1.0]);C=np.array([5.,4.,2.7]);h=np.zeros(int(.65*SR));Z=[np.zeros(len(h)) for _ in range(9)]
    for a in range(-9,10):
        for b in range(-9,10):
            for c in range(-9,10):
                k=abs(a)+abs(b)+abs(c)
                if k>16:continue
                p=np.array([a,b,c])*C+np.where(np.array([a,b,c])%2==0,S,C-S);d=np.linalg.norm(p-mic);i=int(d/343*SR)
                if i<len(h):Z[min(8,k)][i]+=(.80**k)/d*(1 if k==0 else rg.choice([-1,1]) if k>3 else 1)
    for k,z in enumerate(Z):h+=z if k==0 else sosfilt(butter(1,max(1600,9000/k**.75),fs=SR,output='sos'),z)
    return h
o=[]
for mic in((2.75,2.55,1.15),(3.05,1.35,1.1)):o.append(.62*x+.62*fftconvolve(x,sala(np.array(mic)))[:L])
y=np.stack(o,1);y=sosfilt(butter(2,60,'high',fs=SR,output='sos'),y,axis=0)
def pico(f,db,q):
    a=10**(db/40);w=2*np.pi*f/SR;al=np.sin(w)/2/q;c=np.cos(w);b=np.array([1+al*a,-2*c,1-al*a,1+al/a,-2*c,1-al/a]);return (b/b[3])[None]
for f,db,q in(((130,-1.5,.8),(3600,1.5,.6),(9000,4,.7)) if TIPO=='acero' else ((160,-2.5,.8),(3500,4,.6),(8000,5,.7))):y=sosfilt(pico(f,db,q),y,axis=0)
# el color de una guitarra real de referencia (TONO=archivo de audio): se iguala por tercios de octava, sin pasar de 8 dB
if os.environ.get('TONO'):
    def lar(m):
        P=np.mean([np.abs(np.fft.rfft(m[i:i+8192]*np.hanning(8192)))**2 for i in range(SR*25,min(len(m)-8192,SR*200),6000)],0);f=np.fft.rfftfreq(8192,1/SR);c=80*2**(np.arange(0,23)/3);return c,np.array([10*np.log10(P[(f>=k/1.15)&(f<k*1.15)].mean()+1e-15) for k in c])
    c,A=lar(rd(os.environ['TONO']));_,B_=lar(y.mean(1));g=A-B_;tope=c<(9500 if os.environ.get('TONO22') else 12500);g-=np.average(g[(c>200)&(c<3000)]);g=np.clip(np.convolve(np.pad(g,1,'edge'),[.25,.5,.25],'valid'),-8,8);g[~tope]=g[tope][-1];f=np.fft.rfftfreq(4096,1/SR);h=np.fft.irfft(10**(np.interp(np.log2(np.maximum(f,20)),np.log2(c),g)/20));h=np.roll(h,2048)*np.hanning(4096);y=np.stack([fftconvolve(y[:,k],h)[2048:2048+len(y)] for k in(0,1)],1);print('tono igualado (dB)',np.round(g[::3],1))
a,z=int(min(20,R['dura']*.1)*SR),int(R['dura']*.95*SR);y*=10**(-18.5/20)/np.sqrt((y[a:z]**2).mean());pk=abs(y).max();y=np.where(abs(y)>.72,np.sign(y)*(.72+.25*np.tanh((abs(y)-.72)/.25)),y);y[-SR*2:]*=np.linspace(1,0,SR*2)[:,None]
w=wave.open(OUT,'wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((y*32767).astype('<i2').tobytes());w.close()
print('pico antes del límite',round(float(pk),2));m=y.mean(1)
for i,s in enumerate(R['secciones']):q=m[int(s['ini']*SR):int((R['secciones'][i+1]['ini'] if i+1<len(R['secciones']) else R['dura'])*SR)];print(f"{int(s['ini'])//60}:{int(s['ini'])%60:02d}",s['n'],round(20*np.log10(np.sqrt((q**2).mean())+1e-9),1))
