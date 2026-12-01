import numpy as np, wave
SR=48000; N=6*SR; t=np.arange(N)/SR; r=np.random.default_rng(3); fr=lambda f:int(f/30*SR)
def lpf(x,c):
    X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); X[f>c]*=np.exp(-(f[f>c]-c)/(c*.3)); return np.fft.irfft(X,len(x))
def env(n,a,d): e=np.exp(-np.arange(n)/(d*SR)); na=int(a*SR); e[:na]*=np.linspace(0,1,na); return e
x=np.zeros(N)
x+=lpf(sum(np.sin(2*np.pi*f*t) for f in (55,58.3,82.4)),300)*0.12*np.minimum(1,t/1.5)   # drone
x+=lpf(r.standard_normal(N),180)*0.6*np.minimum(1,t/2)                                   # room rumble
# heartbeat, speeding up
bt=0.3
while bt<5.0:
    for o,g in ((0,1),(0.16,0.7)):
        n=int(.25*SR); tt=np.arange(n)/SR; i=int((bt+o)*SR); s=np.sin(2*np.pi*50*tt)*env(n,.005,.06)*g*.5; x[i:i+n]+=s[:N-i]
    bt+=0.85 if bt<3 else 0.55
# creak at 60
i=fr(60); n=int(.9*SR); tt=np.arange(n)/SR; x[i:i+n]+=lpf(np.sign(np.sin(2*np.pi*(180+60*np.sin(tt*9))*tt))*env(n,.05,.4),1200)*.12
# eyes open sting at 112
i=fr(112); n=int(1.5*SR); tt=np.arange(n)/SR; x[i:i+n]+=sum(np.sin(2*np.pi*f*tt) for f in (880,932,1245))/3*env(n,.002,.5)*.3
# jump scare at 150: hit + screech
i=fr(150); n=int(1.6*SR); tt=np.arange(n)/SR
x[i:i+n]+=(np.sin(2*np.pi*(45+120*np.exp(-tt*20))*tt)*env(n,.001,.25)*.9 + lpf(r.standard_normal(n),3000)*env(n,.001,.3)*.5 + sum(np.sign(np.sin(2*np.pi*f*tt)) for f in (622,659,740))/3*env(n,.01,.5)*.25)[:N-i]
x=x/np.abs(x).max()*0.85
with wave.open('work/horror.wav','wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x*32767).astype(np.int16).tobytes())
