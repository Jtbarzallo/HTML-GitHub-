# Altura de la voz y acordes por medio compás, sobre el pulso corregido: voz_rejilla.py CARPETA
import numpy as np,json,librosa
import sys;D=sys.argv[1]+'/';sr=22050;c=json.load(open(D+'r2.json'))['canciones'][0]['c'];ini=c['oido']['ini'];b=np.array(json.load(open(D+'pulso.json'))['b']);i0=int(np.argmin(abs(b-ini)));print('ini',ini,'negra',i0)
S={k:np.fromfile(D+k+'.f32','f4') for k in('voz','guitarra','otros','bajo')}
nq=len(c['bars'])*4;tb=np.interp(np.arange(nq*4+1)/4+i0,np.arange(len(b)),b);np.save(D+'tatum.npy',tb)
f0,vf,vp=librosa.pyin(S['voz'],fmin=75,fmax=520,sr=sr,frame_length=2048,hop_length=256);m=69+12*np.log2(f0/440);np.save(D+'f0.npy',np.c_[m,vp])
rms=librosa.feature.rms(y=S['voz'],frame_length=1024,hop_length=256)[0];on=librosa.onset.onset_strength(y=S['voz'],sr=sr,hop_length=256);T=lambda x:int(x*sr/256)
# acordes por medio compás, con el vocabulario de la canción
V={'F#m':(6,[0,3,7]),'Bm':(11,[0,3,7]),'E':(4,[0,4,7]),'A':(9,[0,4,7]),'D':(2,[0,4,7]),'C#':(1,[0,4,7]),'F#':(6,[0,4,7]),'G#m':(8,[0,3,7]),'Em':(4,[0,3,7])};K=list(V)
g=S['guitarra']+S['otros']+1.2*S['bajo'];g=librosa.effects.harmonic(g,margin=2);sc=[]
for h in range(nq//2):
    y=g[int(tb[h*8]*sr):int(tb[h*8+8]*sr)];X=np.abs(np.fft.rfft(y*np.hanning(len(y)),32768));f=np.fft.rfftfreq(32768,1/sr);z=(f>75)&(f<1200);q=np.round(69+12*np.log2(f[z]/440)).astype(int);v=np.bincount(q%12,X[z]**1.0,12);v/=np.linalg.norm(v)+1e-9
    sc.append([v@(lambda w:w/np.linalg.norm(w))(np.array([1.2 if i==r else 1. if (i-r)%12 in t else 0 for i in range(12)])) for r,t in V.values()])
sc=np.array(sc)*9;P=np.zeros_like(sc);C=sc[0].copy();bk=[]
for i in range(1,len(sc)):
    M=C[:,None]-.35*(1-np.eye(len(K)));j=M.argmax(0);bk.append(j);C=M.max(0)+sc[i]
p=[int(C.argmax())]
for j in bk[::-1]:p.append(int(j[p[-1]]))
ch=[K[i] for i in p[::-1]];json.dump(ch,open(D+'ch.json','w'))
gu=[p for p in c['pistas'] if 'Guitarra' in p['nombre']][0]['notas']
n=[]
umb=np.percentile(rms,45)*.5
for b_ in range(nq//4):
    s='';o=''
    for k in range(16):
        a,z=T(tb[b_*16+k]),T(tb[b_*16+k+1]);w=m[a:z];q=vp[a:z];r=rms[a:z].mean();ok=np.isfinite(w)
        s+=(f"{int(round(np.nanmedian(w))):3d}" if ok.mean()>.45 and r>umb else '  .')+("'" if on[max(0,a-3):a+5].max()>2.2 else ' ')
    top={}
    for x in gu:
        d=x['t']-b_*3840
        if 0<=d<3840 and x['m']>=62:top[d//240]=max(top.get(d//240,0),x['m'])
    print(str(b_+1).rjust(2),f"{tb[b_*16]:5.1f}",(ch[b_*2]+'/'+ch[b_*2+1]).ljust(8),s,'| g',' '.join(f"{int(k)}:{v}" for k,v in sorted(top.items())))
