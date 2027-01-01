# 1. Agrandit chaque balle x4 (ESRGAN), sans anneau parasite au bord, en 1024.
import sr2 as sr,numpy as np,cv2,os,sys
from PIL import Image
P='/home/user/augustefoucard/pocket-putt/static/img/'
def ext(a,r0=.975): # le bord se prolonge vers l'extérieur
    n=a.shape[0]; v,u=np.mgrid[0:n,0:n]; x=(u+.5)/n*2-1; y=(v+.5)/n*2-1; l=np.hypot(x,y); f=np.where(l>r0,r0/np.maximum(l,1e-6),1)
    return cv2.remap(a,((x*f+1)*n/2-.5).astype(np.float32),((y*f+1)*n/2-.5).astype(np.float32),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
def up(a): m=8; b=cv2.copyMakeBorder(a,m,m,m,m,cv2.BORDER_REPLICATE); h=sr.up(b); return (h[4*m:-4*m,4*m:-4*m]*255).round().astype(np.uint8)
if __name__=='__main__':
    os.makedirs('hd1',exist_ok=True); A=np.asarray(Image.open(P+'balls.webp').convert('RGBA')); Q=np.asarray(Image.open(P+'reine.webp').convert('RGBA'))[:416,:416]; k=int(sys.argv[1])
    for i in range(k,89,2):
        p=f'hd1/{i}.png'
        if os.path.exists(p): continue
        c=Q if i==64 else A[i//7*208:i//7*208+208,i%7*208:i%7*208+208]
        a=ext(c[...,:3].copy())
        if 46<=i<64: a=cv2.resize(a,(150,150),interpolation=cv2.INTER_AREA); a=cv2.resize(up(a),(256,256),interpolation=cv2.INTER_AREA) # petits originaux : deux passes
        h=up(a); h=cv2.resize(h,(1024,1024),interpolation=cv2.INTER_LANCZOS4 if h.shape[0]<1024 else cv2.INTER_AREA); Image.fromarray(h).save(p); print(i,flush=True)
