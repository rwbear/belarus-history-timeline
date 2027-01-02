"""Собирает"words.bin" значения русских слов для A.words.like.
Источник — Navec news_v1 (проект Natasha, MIT): https://github.com/natasha/navec
python3 tools/words.py navec.tar [слов] [измерений]"""
import sys,subprocess,struct,numpy as np
from navec import Navec
n=Navec.load(sys.argv[1]);N=int(sys.argv[2]) if len(sys.argv)>2 else 24000;D=int(sys.argv[3]) if len(sys.argv)>3 else 48
import re
W=[(i,w,c) for i,(w,c) in enumerate(zip(n.vocab.words,n.vocab.counts)) if re.fullmatch('[а-яё][а-яё-]{2,}',w)]
js="global.window={APP:{}};eval(require('fs').readFileSync("words.js",'utf8'));process.stdout.write(require('fs').readFileSync(0,'utf8').split('\\n').map(w=>window.APP.words.stem(w.replace(/ё/g,'е'))).join('\\n'))"
S=subprocess.run(['node','-e',js],input='\n'.join(w for _,w,_ in W),capture_output=True,text=True,check=True).stdout.split('\n')
M=n.pq.unpack();M=M/np.linalg.norm(M,axis=1,keepdims=True).clip(1e-6)
acc={};cnt={}
for (i,w,c),s in zip(W,S):
    if len(s)<3:continue
    k=c**.5;acc[s]=acc.get(s,0)+M[i]*k;cnt[s]=cnt.get(s,0)+c
top=sorted(cnt,key=lambda s:-cnt[s])[:N]
X=np.stack([acc[s] for s in top]);X/=np.linalg.norm(X,axis=1,keepdims=True)
X-=X.mean(0);u,s,v=np.linalg.svd(X[:12000],full_matrices=False);X=X-(X@v[:1].T)@v[:1];Y=X@v[1:D+1].T;Y/=np.linalg.norm(Y,axis=1,keepdims=True)
K='\n'.join(top).encode();K+=b'\n'*0
open("words.bin",'wb').write(struct.pack('<III',len(top),len(K),D)+K+np.round(Y*127).astype(np.int8).tobytes())
ix={w:i for i,w in enumerate(top)}
st=lambda w:subprocess.run(['node','-e',js],input=w,capture_output=True,text=True).stdout
for q in ['распался','присяга','молоко','удобрения','ресторан','самолет','депутаты','стадион','трактор','чемпионат']:
    s=st(q)
    if s in ix:
        c=Y@Y[ix[s]];print(q,s,[(top[j],round(float(c[j]),2)) for j in np.argsort(-c)[1:9]])
