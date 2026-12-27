# ¿Se parece a la grabación? parecido.py CARPETA_PISTAS CANCION.json GRABADO_POR_LA_APP.wav   (1 = igual; «corrido» = lo que saldría por casualidad)
import numpy as np,librosa,json,sys
D,J,W=sys.argv[1:4];sr=22050;x=sum(np.fromfile(f'{D}/{k}.f32','f4') for k in('guitarra','bajo','piano','otros','voz','bateria'));y,_=librosa.load(W,sr=sr);ini=json.load(open(J))['canciones'][0]['c']['oido']['ini']-.1;y=y[int(-ini*sr):] if ini<0 else np.r_[np.zeros(int(ini*sr)),y];n=min(len(x),len(y));x,y=x[:n],y[:n]
A,B=[librosa.feature.chroma_cqt(y=q,sr=sr,hop_length=2048) for q in(x,y)];c=lambda a,b:float(np.mean((a*b).sum(0)/(np.linalg.norm(a,axis=0)*np.linalg.norm(b,axis=0)+1e-9)))
a,b=[librosa.onset.onset_strength(y=q,sr=sr) for q in(x,y)];m=min(len(a),len(b))
print(D.split('/')[-1],'notas',round(c(A,B),3),'corrido',round(c(A[:,160:],B[:,:-160]),3),'· ritmo',round(max(np.corrcoef(a[40:m-40],np.roll(b,k)[40:m-40])[0,1] for k in range(-4,5)),2),'corrido',round(np.corrcoef(a[400:m],b[:m-400])[0,1],2))
