# Voz y punteos de una grabación ya separada, en su compás: ejemplo «Un Amor». partitura_amor.py CARPETA SALIDA.json
import numpy as np,json,sys
D=sys.argv[1]+'/';sr=22050;tb=np.load(D+'tatum.npy');f0=np.load(D+'f0.npy');m=f0[:,0];S=np.fromfile(D+'voz.f32','f4');H=256;UP=3
c=json.load(open(D+'r2.json'))['canciones'][0]['c'];gu=[p for p in c['pistas'] if 'Guitarra' in p['nombre']][0]['notas']
n=len(m);r=np.array([np.sqrt((S[max(0,i*H-512):i*H+512]**2).mean()) for i in range(n)]);um=np.percentile(r,45)*.55;ok=np.isfinite(m)&(r>um)&(m>52.4)&(m<70)
# camino de notas de la escala (Fa# menor con Mi# y La#) que mejor sigue la voz
E=[53,54,56,57,59,61,62,64,65,66,68,69];pen={53:.5,65:.35};K=len(E)+1;C=np.zeros(K);C[:-1]=5;B=[]
for i in range(n):
    o=np.array([(min(2.5,abs(m[i]-e))*1.0+pen.get(e,0)*.4) if ok[i] else 1.4 for e in E]+[1.5 if ok[i] else 0.]);M=C[:,None]+2.6*(1-np.eye(K));j=M.argmin(0);B.append(j);C=M.min(0)+o
p=[int(C.argmin())]
for j in B[::-1]:p.append(int(j[p[-1]]))
p=np.array(p[::-1][1:]);import librosa;on=librosa.onset.onset_strength(y=S,sr=sr,hop_length=H)
# sílabas: golpe de consonante dentro de la misma nota
N=[];i=0
while i<n:
    j=i
    while j<n and p[j]==p[i]:j+=1
    if p[i]<len(E) and (j-i)*H/sr>.075:
        cort=[i]
        for k in range(i+10,j-8):
            if on[k]>1.7 and on[k]==on[max(0,k-6):k+7].max() and k-cort[-1]>12 and r[max(0,k-7):k].min()<.72*r[k:k+9].max():cort.append(k)
        for a,b in zip(cort,cort[1:]+[j]):N.append([a*H/sr,b*H/sr,E[p[i]]])
    i=j
q=lambda t:float(np.interp(t,tb,np.arange(len(tb))));V=[]
for a,b,e in N:
    s=int(round(q(a-.012)));z=max(s+1,int(round(q(b))))
    if V and V[-1]['s']==s: # adorno muy corto antes de la nota
        if b-a>.09 or z-s>1:V[-1]=dict(s=s,z=z,m=e,ad=V[-1]['m'])
        continue
    if V:V[-1]['z']=min(V[-1]['z'],s)
    V.append(dict(s=s,z=z,m=e))
V=[v for v in V if v['z']-v['s']>=1]
o=[]
for v in V: # roce de una semicorchea pegado entre dos notas largas iguales
    if len(o)>1 and o[-1]['z']-o[-1]['s']==1 and o[-2]['m']==v['m'] and o[-2]['z']==o[-1]['s'] and o[-1]['z']==v['s'] and v['z']-v['s']>1 and abs(o[-1]['m']-v['m'])<=2:o.pop();o[-1]['z']=v['z'];continue
    o.append(v)
V=o;oc=np.zeros(len(tb)+20,bool)
for v in V:oc[max(0,v['s']-1):v['z']+1]=1
# punteos que contestan: lo agudo de la guitarra donde la voz calla
top={}
for x in gu:
    k=x['t']//240
    if x['m']>=62 and k<len(oc) and not oc[k] and x['m']>top.get(k,(0,))[0]:top[k]=(x['m'],x['v'])
L=[];gr=[]
for k in sorted(top):
    if gr and k-gr[-1][0]>3:L.append(gr);gr=[]
    gr.append((k,top[k][0]))
L.append(gr);R=[]
for g in L:
    al=[x for x in g if x[1]>=68]
    if len(al)<2:continue
    a,z=al[0][0],al[-1][0];w=[x for x in g if a-2<=x[0]<=z+3]
    w=[x for i,x in enumerate(w) if x[1]>=67 or (i and abs(x[1]-w[i-1][1])<=5) ]
    if len({x[1] for x in w})>=2 and len(w)>=3:R+=[dict(s=k,m=mm,z=k+2) for k,mm in w]
for a,b in zip(R,R[1:]):a['z']=min(b['s'],a['s']+4)
T=sorted([dict(t=v['s']*240,d=(v['z']-v['s'])*240,m=v['m']+UP) for v in V]+[dict(t=v['s']*240,d=(v['z']-v['s'])*240,m=v['m']+UP,inst=1) for v in R],key=lambda x:x['t'])
nb=81;G=dict(zip(['F','B','E','A','D','C'],['Am','Dm','G','C','F','E']))
A='FF FF FF FB BB BB BA AA FF FF FF FF BB BC CC FF FF FF FF BB BB BE EE EE AA AF FF FF FF BB BC CC FF FB EA DB CC FF BE AD BC CF FF FF FF FF FB BB BB BE EE EE AA AF FF FF FF BB BC CC FF FB EA DB CC FF BE AD BC CF FB EA DB CC FF BE AD BC CF FF FF'.split();assert len(A)==nb,len(A)
ac=[];
for i,x in enumerate(A):
    for h in(0,1):
        if not ac or ac[-1]['n']!=G[x[h]]:ac.append(dict(t=i*3840+h*1920,n=G[x[h]]))
viv=[dict(t=b*3840,bpm=round(float(240/(tb[b*16+16]-tb[b*16])),2)) for b in range(nb)]
json.dump(dict(bars=[dict(t=b*3840,len=3840,num=4,den=4) for b in range(nb)],acordes=ac,pistas=[dict(nombre='Voz',prog=53,notas=[x for x in T if x['t']<nb*3840])],oido=dict(G=240),vivo=viv,ini=float(tb[0])),open(sys.argv[2],'w'))
print('voz',len(V),'punteo',len(R),'bpm',min(v['bpm'] for v in viv),max(v['bpm'] for v in viv))
for b in range(nb):print(b+1,A[b],' '.join(f"{x['t']//240-b*16}:{x['m']}{'*' if x.get('inst') else ''}/{x['d']//240}" for x in T if b*3840<=x['t']<b*3840+3840))
