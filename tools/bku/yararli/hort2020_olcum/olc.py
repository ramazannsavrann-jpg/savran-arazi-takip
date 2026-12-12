import sys, json
from PIL import Image
import numpy as np

def runs(v):
    out=[];s=None
    for i,b in enumerate(list(v)+[False]):
        if b and s is None: s=i
        if not b and s is not None: out.append((s,i-1)); s=None
    return out

def analyze(path, minlen=300):
    im=np.array(Image.open(path).convert('RGB')).astype(int)
    blk=(im.max(2)<110)            # siyah (kırmızı/yeşil hariç)
    H,W=blk.shape
    vl=[]
    for x in range(W):
        for a,b in runs(blk[:,x]):
            if b-a+1>=minlen: vl.append((x,a,b))
    # çubuk sol/sağ çizgilerini grupla
    xs=sorted(vl)
    groups=[]
    for x,a,b in xs:
        if groups and x-groups[-1][-1][0]<=2: groups[-1].append((x,a,b))
        else: groups.append([(x,a,b)])
    lines=[(np.mean([g[0] for g in G]), min(g[1] for g in G), max(g[2] for g in G)) for G in groups]
    bars=[]
    i=0
    while i<len(lines)-1:
        l,r=lines[i],lines[i+1]
        if 35<r[0]-l[0]<70:
            bars.append(dict(x_left=l[0],x_right=r[0],top=l[1],bottom=l[2],top_r=r[1],bottom_r=r[2])); i+=2
        else: i+=1
    res=[]
    for b in bars:
        xl=int(round(b['x_left']))
        y0=int(b['top'])-20; y1=int(b['bottom'])+20
        prof=[]
        for y in range(max(0,y0),min(H,y1)):
            row=blk[y, xl+2:xl+30]
            idx=np.nonzero(row)[0]
            prof.append((y, xl+2+idx[0] if len(idx) else None))
        # yerel minimumlar (uç noktaları)
        tips=[]
        vals=[p[1] if p[1] is not None else 999 for p in prof]
        n=len(vals)
        y=0
        while y<n:
            v=vals[y]
            if v<xl+12:
                # düz bölgeyi bul
                e=y
                while e+1<n and vals[e+1]==v: e+=1
                left=vals[y-1] if y>0 else 999; right=vals[e+1] if e+1<n else 999
                if left>v and right>v:
                    tips.append(((prof[y][0]+prof[e][0])/2, v-xl))
                y=e+1
            else: y+=1
        L=b['bottom']-b['top']
        b['tips']=[dict(y=t[0], dx=t[1], yuzde=round((t[0]-b['top'])/L*100,1)) for t in tips]
        res.append(b)
    return res

if __name__=='__main__':
    for b in analyze(sys.argv[1]):
        print(f"bar x={b['x_left']:.1f}-{b['x_right']:.1f} y={b['top']:.1f}-{b['bottom']:.1f}")
        for t in b['tips']: print('   ', t)
