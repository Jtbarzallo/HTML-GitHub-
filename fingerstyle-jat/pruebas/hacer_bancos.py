# Arma las guitarras de la app: sonidos/acero.bin+json, nailon.bin+json, golpes.bin+json y sala.mp3. hacer_bancos.py CARPETA_GRABACIONES REFERENCIA_ACERO REFERENCIA_NAILON
import subprocess,sys,json,os,glob,re,numpy as np
from scipy.signal import fftconvolve,sosfilt,butter
GS,RA,RN=sys.argv[1:4];SR=44100;O=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','sonidos');rg=np.random.default_rng(5)
rd=lambda f,sr=SR:np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-f','f32le','-ac','1','-ar',str(sr),'-'],capture_output=True,check=True).stdout,'f4').astype('f8')
def mp3(x,k,ch=1):return subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(SR),'-ac',str(ch),'-i','-','-b:a',k,'-f','mp3','-'],input=x.astype('f4').tobytes(),capture_output=True,check=True).stdout
NC={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11};CU={'LowE':0,'A':1,'D':2,'G':3,'B':4,'HighE':5};AF=[40,45,50,55,59,64];c=80*2**(np.arange(0,23)/3);fr=np.fft.rfftfreq(8192,1/SR)
def lar(x):P=np.mean([np.abs(np.fft.rfft(x[i:i+8192]*np.hanning(8192)))**2 for i in range(0,len(x)-8192,6000)],0);return np.array([10*np.log10(P[(fr>=k/1.15)&(fr<k*1.15)].mean()+1e-15) for k in c])
def corta(x):p=abs(x).max();i=max(0,int(np.argmax(abs(x)>p*.04))-60);x=x[i:].copy();x[:40]*=np.linspace(0,1,40);return x
for tipo,d,ref,tope in(('acero','mosn/systems/instruments/meta-steel-guitar/ogg',RA,12500),('nailon','mos/systems/instruments/meta-nylon-guitar/ogg',RN,9000)):
    X={}
    for f in glob.glob(f'{GS}/{d}/*.ogg'):
        q=re.search(r'String(LowE|HighE|A|D|G|B)_Vel0(\d)\w*?_([A-G])(s?)(\d)_',f);s=CU[q[1]];t=12*(int(q[5])+1)+NC[q[3]]+(q[4]=='s')-AF[s]
        if t%2==0 and t<=18 or t==19:X[(s,t,int(q[2]))]=corta(rd(f))[:int(SR*(3.8 if s<3 else 3.0))]
    todo=np.concatenate([X[k][:SR] for k in sorted(X) if k[1]<=8]);r=rd(ref);g=lar(r[SR*25:SR*200])-lar(todo);g-=np.average(g[(c>200)&(c<3000)]);g=np.clip(np.convolve(np.pad(g,1,'edge'),[.25,.5,.25],'valid'),-7,7);g[c>tope]=g[c<=tope][-1];h=np.roll(np.fft.irfft(10**(np.interp(np.log2(np.maximum(np.fft.rfftfreq(2048,1/SR),20)),np.log2(c),g)/20)),1024)*np.hanning(2048)
    ref_={v:np.median([np.sqrt((X[k][:11000]**2).mean()) for k in X if k[2]==v]) for v in(1,2,3)};b=b'';I=[]
    for k in sorted(X):
        x=corta(fftconvolve(X[k],h)[1000:]);m=AF[k[0]]+k[1];f0=440*2**((m-69)/12);y=x[4410:4410+44100];F=np.abs(np.fft.rfft(y*np.hanning(len(y)),1<<19));ff=np.fft.rfftfreq(1<<19,1/SR);w=[]
        for q in(1,2,3):z=(ff>f0*q*.97)&(ff<f0*q*1.03);w.append((F[z].max(),1200*np.log2(ff[z][F[z].argmax()]/f0/q)))
        rms=np.sqrt((x[:11000]**2).mean());x=x*(ref_[k[2]]/rms)**.55*(.105/ref_[2])*{1:.95,2:1,3:1.0}[k[2]];p=abs(x).max();x=x if p<.97 else x*.97/p;n=min(len(x),14000);x[-n:]*=np.linspace(1,0,n)**1.5;q=mp3(x,'72k');I.append([*k,len(b),len(q),round(max(w)[1])]);b+=q
    open(f'{O}/{tipo}.bin','wb').write(b);json.dump({'n':I},open(f'{O}/{tipo}.json','w'),separators=(',',':'));print(tipo,len(I),len(b)//1024,'KB',np.round(g[::3],1))
# golpes y ruidos: los mismos que ya estaban
if os.path.exists(O+'/guitarra.json'):
    j=json.load(open(O+'/guitarra.json'));B=open(O+'/guitarra.bin','rb').read();b=b'';G={}
    for k,l in j['g'].items():G[k]=[]
    for k,l in j['g'].items():
        for a,n in l:G[k].append([len(b),n]);b+=B[a:a+n]
    open(O+'/golpes.bin','wb').write(b);json.dump({'g':G},open(O+'/golpes.json','w'),separators=(',',':'),ensure_ascii=False)
# sala de madera con dos micrófonos (rebotes pared por pared) y las seis cuerdas que resuenan solas
def sala(mic):
    S=np.array([2.1,1.7,1.0]);C=np.array([5.,4.,2.7]);h=np.zeros(int(2.3*SR));Z=[np.zeros(len(h)) for _ in range(9)]
    for a in range(-9,10):
        for e in range(-9,10):
            for i in range(-9,10):
                k=abs(a)+abs(e)+abs(i)
                if k>16 or k==0:continue
                p=np.array([a,e,i])*C+np.where(np.array([a,e,i])%2==0,S,C-S);d=np.linalg.norm(p-mic);t=int(d/343*SR)
                if t<.65*SR:Z[min(8,k)][t]+=(.80**k)/d*(1 if k<4 else rg.choice([-1,1]))
    for k,z in enumerate(Z[1:],1):h+=sosfilt(butter(1,max(1600,9000/k**.75),fs=SR,output='sos'),z)
    return h
tt=np.arange(int(2.2*SR))/SR;r=np.zeros(len(tt))
for m in AF:
    f=440*2**((m-69)/12)
    for k in range(1,9):r+=np.sin(2*np.pi*f*k*(1+.00004*k*k)*tt+rg.uniform(0,6.28))*np.exp(-tt*(1.6+.5*k))/k
r*=.05/np.sqrt((r**2).sum());y=np.stack([sala(np.array(m)) for m in((2.75,2.55,1.15),(3.05,1.35,1.1))],1);y[:len(r)]+=r[:,None];y/=abs(y).max()*1.05;open(O+'/sala.mp3','wb').write(mp3(y,'128k',2));print('sala rms',np.sqrt((y**2).sum(0)))
for f in('guitarra.bin','guitarra.json'):
    if os.path.exists(O+'/'+f):os.remove(O+'/'+f)
