from PIL import Image; import numpy as np
import sys
sys.path.insert(0,'/tmp/scripts')
from olc import analyze
def box(p, barx, yapprox, win=14):
    im=np.array(Image.open(f'/tmp/an/{p}.png').convert('RGB')).astype(int)
    blk=im.max(2)<110
    xl=int(round(barx))
    mids=[]
    for dx in range(3,10):
        col=blk[int(yapprox)-win:int(yapprox)+win, xl+dx]
        ys=np.nonzero(col)[0]
        if len(ys)>=2:
            mids.append(((ys.min()+ys.max())/2+int(yapprox)-win, ys.min(), ys.max()))
    return mids
for p,bx,y in [('p4',193,655),('p4',266.5,213),('p4',347.5,194),('p5',105,199),('p5',422.5,202),('p5',906,601),('p5',984,661),
               ('p6',179,194),('p6',264.5,200),('p6',418.5,197),('p6',727,556),('p6',807,182),('p6',886,619),('p6',964.5,282),
               ('p7',22.5,213),('p7',100.5,219)]:
    m=box(p,bx,y)
    print(p,bx,y,[round(a,1) for a,_,_ in m])
