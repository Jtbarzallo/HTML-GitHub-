# Separa una grabación en la computadora con el mismo motor de la app (más rápido que el navegador): separar.py CANCION CARPETA
import onnxruntime as o,numpy as np,subprocess,sys,os,tempfile
D=sys.argv[2];os.makedirs(D,exist_ok=True);A=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','motor')
x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',sys.argv[1],'-f','f32le','-ac','2','-ar','44100','-'],capture_output=True,check=True).stdout,'f4').reshape(-1,2).T
so=o.SessionOptions();so.graph_optimization_level=o.GraphOptimizationLevel.ORT_DISABLE_ALL;so.log_severity_level=3
s=o.InferenceSession(open(A+'/seis0.bin','rb').read()+open(A+'/seis1.bin','rb').read(),so);N=343980;E=N//8;P=N-E;n=x.shape[1];K=max(1,-(-(n-E)//P));y=np.zeros((6,n+N),'f')
for i in range(K):
    k=x[:,i*P:i*P+N];k=np.pad(k,((0,0),(0,N-k.shape[1])));z=s.run(None,{'mix':k[None]})[0][0].mean(1);r=np.ones(N,'f')
    if i:r[:E]=np.arange(E)/E
    if i<K-1:r[-E:]=1-np.arange(E)/E
    y[:,i*P:i*P+N]+=z*r
for i,q in enumerate(['bateria','bajo','otros','voz','guitarra','piano']):
    w=y[i,:n//2*2].reshape(-1,2).mean(1);w.astype('f4').tofile(f'{D}/{q}.f32')
