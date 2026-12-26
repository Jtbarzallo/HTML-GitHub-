# Mide la afinación de cada grabación por autocorrelación y la guarda en sonidos/guitarra.json (se corre después de hacer_sonidos.py)
import json,subprocess,os,numpy as np
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','sonidos');j=json.load(open(D+'/guitarra.json'));b=open(D+'/guitarra.bin','rb').read();AF=[40,45,50,55,59,64];n_=0
for q in j['n']:
    s,f,v,a,n,c=q;x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i','-','-f','f32le','-ac','1','-ar','44100','-'],input=b[a:a+n],capture_output=True).stdout,'f4').astype(float);f0=440*2**((AF[s]+f-69)/12);r=[]
    for t in(.12,.25,.5):
        y=x[int(t*44100):int(t*44100)+8192];y=y-y.mean();F=np.fft.rfft(y,32768);ac=np.fft.irfft(abs(F)**2)[:4096]/(8192-np.arange(4096));lo,hi=int(44100/f0/1.035),int(44100/f0*1.035)+2;k=lo+ac[lo:hi].argmax();d=.5*(ac[k-1]-ac[k+1])/(ac[k-1]-2*ac[k]+ac[k+1]+1e-12)
        if abs(d)<1:r.append((ac[k]/ac[0],1200*np.log2(44100/(k+d)/f0)))
    if r and max(r)[0]>.8 and abs(max(r)[1])<45:q[5]=round(max(r)[1]);n_+=1
    else:q[5]=0
json.dump(j,open(D+'/guitarra.json','w'),separators=(',',':'));print('medidas',n_,'de',len(j['n']),'máx',max(abs(q[5]) for q in j['n']))
