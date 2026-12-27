# Inventa 40 s de música (bajo, acordes, melodía y golpes) para las pruebas: cancion_prueba.py SALIDA.wav
import numpy as np,wave,sys
sr=44100;d=40;x=np.zeros(sr*d);bt=60/96
def pl(at,m,l,a):
    i=int(at*sr);n=min(int(l*sr),len(x)-i)
    if n<9:return
    u=np.arange(n)/sr;f=440*2**((m-69)/12);x[i:i+n]+=a*sum(np.sin(2*np.pi*f*k*u)/k*np.exp(-u*(2+k)) for k in range(1,9))
rg=np.random.default_rng(1);C=[(45,57,60,64),(41,53,57,60),(48,55,60,64),(43,55,59,62)];M=[69,72,76,74,72,71,69,67]
for b in range(int(d/bt)):
    c=C[b//4%4]
    if b%2==0:pl(b*bt,c[0]-12 if c[0]>44 else c[0],1,.5)
    for h in(0,.5):
        for q in c[1:]:pl((b+h)*bt,q,.6,.12)
    pl(b*bt,M[(b+b//8)%8],.9,.3);i=int(b*bt*sr);n=len(x[i:i+2500]);x[i:i+n]+=rg.normal(size=n)*.3*np.exp(-np.arange(n)/500)
x=x/abs(x).max()*.8;w=wave.open(sys.argv[1],'wb');w.setparams((2,2,sr,0,'NONE',''));w.writeframes((np.stack([x,x],1)*32767).astype('<i2').tobytes())
