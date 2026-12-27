# Pulso fino (semicorcheas) de una rumba, a partir de los golpes de guitarra: pulso_rumba.py CARPETA (necesita /tmp/O.npy de los golpes)
import numpy as np,json
import sys;D=sys.argv[1]+'/';sr=22050;H=128;fs=sr/H;O=np.load('/tmp/O.npy');O=O/np.percentile(O,95);n=len(O)
from scipy.ndimage import gaussian_filter1d as gf
Os=gf(O,1.5);T=.1635*fs
# programación dinámica: cada golpe a 0.145-0.185 s del anterior
C=Os.copy();P=-np.ones(n,int);lo,hi=int(.145*fs),int(.187*fs);d=np.arange(lo,hi+1);pen=-220*np.log(d/T)**2*.35
i0=int(24*fs)
for i in range(i0+hi,n):
    q=C[i-d]+pen;j=q.argmax();C[i]=Os[i]+q[j];P[i]=i-d[j]
e=int(214*fs)-int(C[int(213*fs):int(214*fs)][::-1].argmax())-1;t=[e]
while P[t[-1]]>0:t.append(P[t[-1]])
t=np.array(t[::-1])/fs+512/sr*0;print(len(t),t[:3],t[-3:],'tatum medio',np.diff(t).mean(),'tempo por tramo',[round(15/np.diff(t[i:i+96]).mean(),1) for i in range(0,len(t)-96,96)])
v=np.array([O[max(0,int(x*fs)-3):int(x*fs)+4].max() for x in t])
S={k:np.fromfile(D+k+'.f32','f4') for k in('guitarra','otros','bajo')};g=S['guitarra']+S['otros'];gb=g+S['bajo']
def cr(a,b):
    y=gb[int(a*sr):int(b*sr)];X=np.abs(np.fft.rfft(y*np.hanning(len(y)),16384));f=np.fft.rfftfreq(16384,1/sr);z=(f>75)&(f<1400);m=np.round(69+12*np.log2(f[z]/440)).astype(int);c=np.bincount(m%12,X[z],12);return c/np.linalg.norm(c)
# novedad de acorde en cada golpe: 6 golpes antes contra 6 después
N=np.zeros(len(t))
for i in range(6,len(t)-6):N[i]=1-cr(t[i-6],t[i])@cr(t[i],t[i+6])
bo=np.array([np.sqrt((S['bajo'][int((x)*sr):int((x+.08)*sr)]**2).mean())-np.sqrt((S['bajo'][int((x-.08)*sr):int(x*sr)]**2).mean()) for x in t]);bo=np.maximum(0,bo)
for a in range(0,len(t)-128,128):
    s=slice(a,a+128);print(f"{t[a]:6.1f}",'golpe',np.round(v[s].reshape(-1,8).mean(0),2),'acorde',np.round(N[s].reshape(-1,16).mean(0)*100).astype(int),'bajo',np.round(bo[s].reshape(-1,16).mean(0)*1000).astype(int))
np.save('/tmp/t.npy',t)
