# Arma sonidos/guitarra.bin + guitarra.json con las grabaciones reales. hacer_sonidos.py META_NYLON SHINY EMILY
import subprocess,sys,json,os,glob,re,numpy as np
MN,SH,EM=sys.argv[1:4];R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','sonidos');N={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
rd=lambda f:np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-f','f32le','-ac','1','-ar','44100','-'],capture_output=True,check=True).stdout,'f4').astype('f8')
def mp3(x,k):return subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar','44100','-ac','1','-i','-','-b:a',k,'-f','mp3','-'],input=x.astype('f4').tobytes(),capture_output=True,check=True).stdout
bin_=b'';idx={'n':[],'g':{}};AF={'LowE':(0,40),'A':(1,45),'D':(2,50),'G':(3,55),'B':(4,59),'HighE':(5,64)};L=[]
for f in sorted(glob.glob(MN+'/ogg/*.ogg')):
    q=re.search(r'String(\w+?)_Vel0(\d)\w+_([A-G])(s?)(\d)_',f);s,b=AF[q[1]];m=12*(int(q[5])+1)+N[q[3]]+(q[4]=='s');fr=m-b
    if fr%2==0 or fr==19:L.append((s,fr,int(q[2]),m,f))
def afin(x,m):
    y=x[4410:4410+32768]*np.hanning(min(32768,len(x)-4410)) if len(x)>4410+32768 else x[2000:]*np.hanning(len(x)-2000);F=np.abs(np.fft.rfft(y,1<<19));fr=np.fft.rfftfreq(1<<19,1/44100);f0=440*2**((m-69)/12);v=[]
    for h in(1,2):
        z=(fr>f0*h*.965)&(fr<f0*h*1.035);v.append((F[z].max(),1200*np.log2(fr[z][F[z].argmax()]/f0/h)))
    return round(max(v)[1])
T=[]
for s,fr,v,m,f in L:
    x=rd(f);p=abs(x).max();on=max(0,int(np.argmax(abs(x)>p*.06))-90);x=x[on:on+int(44100*(3.6 if s<3 else 2.8))];x[:44]*=np.linspace(0,1,44);k=min(len(x),13000);x[-k:]*=np.linspace(1,0,k)**1.5;T.append((s,fr,v,m,x,np.sqrt((x[:11025]**2).mean())))
ref=np.median([t[5] for t in T if t[2]==2])
for s,fr,v,m,x,r in T: # se empareja un poco el volumen entre cuerdas, sin borrar las diferencias
    meta=ref*{1:.8,2:1,3:1.35}[v];x=x*(meta/r)**.75*(.11/ref);pk=abs(x).max();x=x if pk<.98 else x*.98/pk;b=mp3(x,'72k');idx['n'].append([s,fr,v,len(bin_),len(b),afin(x,m)]);bin_+=b
def info(x):
    F=np.abs(np.fft.rfft(x,1<<16))**2;fr=np.fft.rfftfreq(1<<16,1/44100);e=np.cumsum(x**2);return int((F*fr).sum()/F.sum()),round(float(np.argmax(e>e[-1]*.9))/44.1)
C={}
for f in sorted(glob.glob(SH+'/Samples/acoustic/perc*.wav')+glob.glob(SH+'/Samples/acoustic/mute_strings*.wav')+glob.glob(SH+'/Samples/acoustic/*release*.wav')+glob.glob(EM+'/noises/fingering*.wav')):
    k=re.sub(r'(_rr.*|\d+_release.*)','',os.path.basename(f));C.setdefault(k if 'release' not in f else 'suelta',[]).append(rd(f))
for k,l in C.items():print(k,len(l),'centro/duración',[info(x) for x in l[:5]])
if len(sys.argv)>4:
    M=json.loads(sys.argv[4])
    for k,g in M.items():
        idx['g'][k]=[]
        for q in g:
            for x in C[q][:5]:
                p=abs(x).max();on=max(0,int(np.argmax(abs(x)>p*.05))-60);x=x[on:on+int(44100*.7)]/p*.9;j=min(len(x),6000);x[-j:]*=np.linspace(1,0,j);b=mp3(x,'96k');idx['g'][k].append([len(bin_),len(b)]);bin_+=b
    open(R+'/guitarra.bin','wb').write(bin_);json.dump(idx,open(R+'/guitarra.json','w'),separators=(',',':'));print(len(idx['n']),'notas',{k:len(v) for k,v in idx['g'].items()},round(len(bin_)/1e6,1),'MB; desafinación máx',max(abs(n[5]) for n in idx['n']))
