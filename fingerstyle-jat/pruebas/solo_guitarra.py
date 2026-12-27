# Una grabación de guitarra sola -> notas con su tiempo, fuerza y golpes reales. solo_guitarra.py CARPETA(crudas.json, sola.f32, bateria.f32) SEGUNDOS_POR_SEMICORCHEA
import numpy as np,json,sys
from scipy.ndimage import gaussian_filter1d as gf
from scipy.signal import find_peaks
D=sys.argv[1]+'/';T0=float(sys.argv[2]);sr=22050;x=np.fromfile(D+'sola.f32','f4');b=np.fromfile(D+'bateria.f32','f4');N=json.load(open(D+'crudas.json'));H=128;fs=sr/H;W=np.hanning(1024)
def mag(y,n=1024,h=H):w=np.hanning(n);return np.array([np.abs(np.fft.rfft(y[i:i+n]*w)) for i in range(0,len(y)-n,h)])
X=mag(x);Bm=mag(b);fl=lambda M:np.r_[0,np.maximum(0,np.diff(np.log1p(40*M),axis=0)).sum(1)];O=fl(X);OB=fl(Bm);o=O/np.percentile(O,97)+.9*OB/np.percentile(OB,99)
# pulso
T=T0*fs;Os=gf(o,1.6);C=Os.copy();P=-np.ones(len(o),int);lo,hi=int(.86*T),int(1.16*T);d=np.arange(lo,hi+1);pen=-260*np.log(d/T)**2*.35
for i in range(hi+4,len(o)):
    q=C[i-d]+pen;j=q.argmax();C[i]=Os[i]+q[j];P[i]=i-d[j]
e=len(o)-1-int(C[::-1][:int(2*fs)].argmax());t=[e]
while P[t[-1]]>0:t.append(P[t[-1]])
t=np.array(t[::-1])/fs;i=np.arange(len(t));s=t.copy()
for k in range(len(t)):
    a,z=max(0,k-10),min(len(t),k+11);s[k]=np.polyval(np.polyfit(i[a:z],t[a:z],1),k)
print('semicorcheas',len(s),'bpm por tramo',[round(15/np.diff(s[k:k+64]).mean(),1) for k in range(0,len(s)-64,64)])
at=lambda M,k:M[max(0,int(s[k]*fs)-4):int(s[k]*fs)+6].max()
vb=np.array([at(OB,k) for k in range(len(s))]);vg=np.array([at(O,k) for k in range(len(s))])
baj=np.zeros(len(s))
for n in N:
    if n['m']<=50:k=int(np.argmin(abs(s-n['a'])));baj[k]+=n['v']
for a in range(0,len(s)-160,160):print(f"{s[a]:5.0f}s golpes",np.round(vb[a:a+160].reshape(-1,16).mean(0)/vb.mean(),1),'bajo',np.round(baj[a:a+160].reshape(-1,16).mean(0),1))
np.save(D+'rejilla.npy',s)
FA=int(sys.argv[3]) if len(sys.argv)>3 else 0 # semicorchea donde empieza el primer compás
# fuerza de cada nota: energía en su altura (y su octava) justo después del ataque
Z=mag(x,4096,256);f4=sr/4096;fz=sr/256
def en(m,q,de=.0,a=.09):
    i=int((q+de)*fz);j=max(i+1,int((q+de+a)*fz));v=0
    for h,w in((1,1),(2,.7),(3,.4)):
        k=440*2**((m-69)/12)*h/f4;a0,a1=int(k*.985),int(k*1.015)+2
        if a1<Z.shape[1]:v+=w*Z[i:j,a0:a1].max(initial=0)**2
    return np.sqrt(v)
pk,_=find_peaks(O,height=np.percentile(O,80),distance=int(.07*fs));ata=pk/fs
def pega(a):# al ataque real más cercano
    i=np.argmin(abs(ata-a));return float(ata[i]) if abs(ata[i]-a)<.06 else a
M=[]
for n in N:
    if not 40<=n['m']<=83 or n['z']-n['a']<.045:continue
    M.append(dict(ini=pega(n['a']),z=n['z'],m=n['m'],c=n['v']))
# repeticiones: la misma nota vuelve a sonar cuando su energía salta en un ataque
R=[];nr=0
for n in M:
    c=[n['ini']];e0=en(n['m'],n['ini'])
    for a in ata:
        if n['ini']+.13<a<n['z']-.05 and a-c[-1]>.13:
            p,q=en(n['m'],a,-.075,.05),en(n['m'],a,.03,.07)
            if q>1.75*p and q>.28*e0:c.append(float(a))
    for i,a in enumerate(c):R.append(dict(ini=a,z=c[i+1] if i+1<len(c) else n['z'],m=n['m'],c=n['c']))
    nr+=len(c)-1
R.sort(key=lambda n:(n['ini'],n['m']));u=[]
for n in R:# sin duplicados ni fantasmas de octava
    n['e']=en(n['m'],n['ini'],.02)
    if any(o['m']==n['m'] and abs(o['ini']-n['ini'])<.1 for o in u[-14:]):continue
    u.append(n)
R=[n for n in u if not any(abs(o['ini']-n['ini'])<.05 and n['m']-o['m'] in(12,19,24) and n['e']<.42*o['e'] and n['c']<.5 for o in u if abs(o['ini']-n['ini'])<.05)]
# lo muy agudo que solo es el brillo de una nota más grave que ya está sonando
R=[n for n in R if not(n['m']>=74 and any(n['m']-o['m'] in(12,19,24) and o['ini']-.05<=n['ini']<o['z']+.05 and n['e']<(.8 if n['m']>=78 else .5)*en(o['m'],n['ini'],.02) for o in R if o is not n))]
db=np.array([20*np.log10(n['e']+1e-6) for n in R]);loc=np.percentile(db,[5,50,95]);q=lambda a:float(np.interp(a,s,np.arange(len(s)),left=(a-s[0])/T0,right=len(s)-1+(a-s[-1])/T0))
for n,v in zip(R,db):
    n['v']=int(np.clip(76+(v-loc[1])*1.75+(6 if n['m']>=64 else 0),38,118));k=q(n['ini'])-FA;n['t']=int(round(k*2)/2*240) if abs(k-round(k))>.3 else int(round(k))*240;n['d']=int(max(120,round((n['z']-n['ini'])/T0)*240))
# golpes de caja y palmadas
pb,_=find_peaks(OB,height=np.percentile(OB,97)*.45,distance=int(.13*fs));G=[]
for i in pb:
    a=i/fs;j=i+2;E=Bm[j:j+14].mean(0)**2;f=np.fft.rfftfreq(1024,1/sr);c=float((E*f).sum()/(E.sum()+1e-9));k=q(a)-FA
    if abs(k-round(k))<.35:G.append(dict(ini=float(a),t=int(round(k))*240,c=c,n=float(np.sqrt(E.sum()))))
ref=np.percentile([g['n'] for g in G],80)
for g in G:g['v']=float(np.clip(.25+.6*g['n']/ref,.2,1));g['x']=1 if (g['t']//240)%16 in(4,12) or g['c']>2200 else 0
print('notas',len(R),'repetidas',nr,'golpes',len(G),'palmadas',sum(g['x'] for g in G),'centro Hz',round(np.median([g['c'] for g in G if g['x']])),round(np.median([g['c'] for g in G if not g['x']] or [0])))
nb=int((len(s)-FA)//16)+1;bpm=[]
for k in range(nb):a,z=[s[0]+(FA+16*j)*T0 if FA+16*j<0 else float(np.interp(FA+16*j,np.arange(len(s)),s,right=s[-1]+(FA+16*j-len(s)+1)*T0)) for j in(k,k+1)];bpm.append(dict(t=k*3840,bpm=round(240/(z-a),2)))
json.dump(dict(notas=[n for n in R if n['t']>=0],golpes=[g for g in G if g['t']>=0],vivo=bpm,nb=nb,ini=float(s[FA]) if FA>=0 else float(s[0]+FA*T0)),open(D+'solo.json','w'))
P='C C# D D# E F F# G G# A A# B'.split()
for k in range(nb):
    l=[n for n in R if k*3840<=n['t']<k*3840+3840]
    if k<14 or 40<k<44 or 78<k<82 or k in(100,101):print(k+1,round(s[min(len(s)-1,max(0,FA+16*k))],1),' '.join(f"{(n['t']-k*3840)/240:g}:{P[n['m']%12]}{n['m']//12-1}{n['v']}" for n in l),'| G',' '.join(f"{(g['t']-k*3840)//240}{'x' if g['x'] else 'c'}" for g in G if k*3840<=g['t']<k*3840+3840))
