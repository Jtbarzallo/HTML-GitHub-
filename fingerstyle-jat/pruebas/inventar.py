# Inventa una balada con notas conocidas (cada instrumento por separado) para medir el separador y el oído. Necesita fluidsynth.
import struct,subprocess,sys,json,random,os
D,SF=sys.argv[1],sys.argv[2];os.makedirs(D,exist_ok=True);random.seed(3);B=480;bpm=84
CH=[('Am',[57,60,64],45),('F',[53,57,60],41),('C',[55,60,64],48),('G',[55,59,62],43)]*2+[('Dm',[57,62,65],50),('Am',[57,60,64],45),('E',[56,59,64],40),('Am',[57,60,64],45)]
MEL=[[(0,1,69),(1,1,71),(2,2,72)],[(0,1.5,72),(1.5,.5,71),(2,1.5,69)],[(0,1,67),(1,1,72),(2,2,76)],[(0,1,74),(1,.5,72),(1.5,.5,71),(2,1.5,74)],[(0,1,76),(1,1,74),(2,2,72)],[(0,1,72),(1,1,69),(2,1.5,65)],[(0,1,67),(1,1,69),(2,2,72)],[(0,1.5,71),(1.5,.5,72),(2,1.5,74)],[(0,1,74),(1,1,77),(2,2,74)],[(0,1,72),(1,1,76),(2,2,72)],[(0,1,71),(1,.5,68),(1.5,.5,71),(2,1.5,76)],[(0,3.5,69)]]
P={k:[] for k in('voz','guitarra','piano','bajo','otros','bateria')};PR=dict(voz=53,guitarra=24,piano=0,bajo=33,otros=48,bateria=0)
for r in range(4):
  for i,(c,ns,b) in enumerate(CH):
    t=(r*12+i)*4;g=[ns[0],ns[1],ns[2],ns[1],ns[0]+12,ns[2],ns[1],ns[2]]
    for j,m in enumerate(g):P['guitarra'].append((t+j*.5,.9,m,78))
    P['bajo']+= [(t,1.9,b,95),(t+2,1.4,b,85),(t+3.5,.5,b,70)]
    if r: P['voz']+=[(t+a,d*.95,m,105) for a,d,m in MEL[i]]
    if r>1:
        for m in ns:P['otros'].append((t,3.9,m+12,58))
        for m in ns:P['piano'].append((t+2,1.8,m,62))
    if r:
        for q in(0,2.5):P['bateria'].append((t+q,.2,36,100))
        for q in(1,3):P['bateria'].append((t+q,.2,38,92))
        for q in range(8):P['bateria'].append((t+q/2,.2,42,55))
def vl(v):
    o=[v&127];v>>=7
    while v:o.insert(0,v&127|128);v>>=7
    return bytes(o)
for k,l in P.items():
    ch=9 if k=='bateria' else 0;e=[]
    for t,d,m,v in l:
        j=random.gauss(0,.008);a=max(0,int((t+j)*B));e+=[(a,1,bytes([0x90|ch,m,max(1,min(127,int(v+random.gauss(0,6))))])),(a+int(d*B),0,bytes([0x80|ch,m,0]))]
    e.sort();x=b'\0\xff\x51\x03'+struct.pack('>I',int(6e7/bpm))[1:]+b'\0'+bytes([0xc0|ch,PR[k]]);p=0
    for t,_,q in e:x+=vl(t-p)+q;p=t
    x+=b'\0\xff\x2f\0';open(f'{D}/{k}.mid','wb').write(b'MThd'+struct.pack('>IHHH',6,0,1,B)+b'MTrk'+struct.pack('>I',len(x))+x)
    subprocess.run(['fluidsynth','-ni','-q','-g','.7','-r','44100','-F',f'{D}/{k}.wav',SF,f'{D}/{k}.mid'],check=True,stdout=subprocess.DEVNULL)
v=dict(voz=1.5,guitarra=1.2,piano=.8,bajo=1,otros=.6,bateria=.9);ks=list(P)
subprocess.run(['ffmpeg','-v','error','-y']+sum([['-i',f'{D}/{k}.wav'] for k in ks],[])+['-filter_complex',''.join(f'[{i}]volume={v[k]}[a{i}];' for i,k in enumerate(ks))+''.join(f'[a{i}]' for i in range(6))+'amix=6:normalize=0,alimiter=limit=.9','-b:a','192k',f'{D}/balada.mp3'],check=True)
json.dump(dict(P=P,v=v,bpm=bpm,ch=[c[0] for c in CH]*4),open(f'{D}/verdad.json','w'))
