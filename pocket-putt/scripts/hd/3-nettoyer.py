# 2. Retire le reflet peint (la lumière de la fiche est fixe, la balle tourne), adoucit l'ombre du bord. Écrit static/img/hd/<case>.webp
import numpy as np,cv2,os,sys
from PIL import Image
D=(.28,.145,-35); M={}
for i,x,y in [(4,-.4,-.7),(5,-.35,-.72),(7,-.4,-.72),(8,-.4,-.72),(11,-.4,-.7),(14,-.45,-.72),(15,-.38,-.75),(16,-.38,-.75),(17,-.42,-.75),(19,-.45,-.73),(30,-.41,-.77),(32,-.39,-.74),(37,-.44,-.74),(50,-.55,-.7),(53,-.45,-.7),(56,-.5,-.72),(57,-.42,-.72),(58,-.4,-.78),(59,-.5,-.72),(60,-.5,-.76),(61,-.4,-.78),(66,-.42,-.7),(71,-.42,-.73),(73,-.36,-.76),(74,-.36,-.73),(75,-.42,-.73),(76,-.48,-.68),(77,-.42,-.73),(78,-.42,-.75)]: M[i]=[(x,y,*D)]
for i,x,y,a,b in [(2,-.52,-.67,.27,.15),(3,-.35,-.65,.33,.18),(9,-.35,-.7,.35,.22),(10,-.46,-.66,.28,.16),(13,-.35,-.75,.28,.15),(29,-.55,-.65,.24,.17),(31,-.33,-.73,.32,.18),(34,-.45,-.76,.32,.22),(46,-.33,-.7,.22,.15),(47,-.5,-.7,.22,.14),(51,-.52,-.64,.27,.17),(52,-.42,-.66,.3,.2),(55,-.36,-.71,.24,.16),(65,-.42,-.63,.33,.22),(67,-.4,-.55,.42,.26),(69,-.48,-.7,.28,.18),(70,-.45,-.73,.29,.19),(72,-.4,-.73,.3,.2),(80,-.45,-.73,.25,.18)]: M[i]=[(x,y,a,b,-38)]
M[49]=[(-.1,-.88,.28,.1,-5)]; M[67].append((-.73,-.08,.1,.15,0)); M[88]=[(.24,-.85,.24,.09,14),(-.36,-.77,.13,.08,-25),(.76,-.72,.16,.09,50)]
n=1024; v,u=np.mgrid[0:n,0:n]; X=(u+.5)/n*2-1; Y=(v+.5)/n*2-1; RR=np.hypot(X,Y)
def ell(c): x,y,a,b,d=c; d=np.radians(d); p,q=X-x,Y-y; e,f=p*np.cos(d)+q*np.sin(d),-p*np.sin(d)+q*np.cos(d); return np.sqrt((e/a)**2+(f/b)**2)
def gloss(im,i): # reflets en dégradé des balles calculées : on retire le blanc ajouté, sans toucher au motif
    o=im.astype(float); mn=o.min(2); b=cv2.GaussianBlur(mn,(0,0),18); z=np.where(np.hypot(X+.4,Y+.48)<.2,b,0); y,x=np.unravel_index(z.argmax(),z.shape); d=np.hypot(X-X[y,x],Y-Y[y,x]); k=np.clip((d*60).astype(int),0,40); base=np.percentile(mn[(d>.34)&(d<.5)],12); p=np.array([max(0,np.percentile(mn[k==j],12)-base) if (k==j).any() else 0 for j in range(41)]); p[22:]=0; p=np.minimum.accumulate(cv2.GaussianBlur(p.reshape(1,-1),(0,0),1.2)[0]); al=np.clip(np.interp(d*60-.5,np.arange(41),p)/255,0,.9)[...,None]; return np.clip((o-255*al)/(1-al),0,255)
def clean(im,i):
    if 38<=i<=45: return gloss(im,i)
    o=im.astype(float)
    for c in M.get(i,[]):
        e=ell(c); h=512; m=(cv2.resize((e<1).astype(np.uint8),(h,h))); f=cv2.inpaint(np.clip(cv2.resize(o.astype(np.uint8),(h,h),interpolation=cv2.INTER_AREA),0,255),m,11,cv2.INPAINT_TELEA); f=cv2.resize(cv2.GaussianBlur(f,(0,0),1.2),(n,n),interpolation=cv2.INTER_CUBIC).astype(float); w=np.clip((1.06-e)/.12,0,1)[...,None]; o=o*(1-w)+f*w
    return o
def flat(o):
    l=o@np.array([.3,.59,.11]); b=np.clip((RR*50).astype(int),0,49); s=np.bincount(b.ravel(),l.ravel(),50)/np.maximum(np.bincount(b.ravel(),minlength=50),1); ref=s[30:42].mean(); g=np.clip(ref/np.maximum(s,1),1,1.35); g[:41]=1; g=cv2.GaussianBlur(g.reshape(1,-1).astype(np.float32),(0,0),2)[0]; return np.clip(o*np.interp(RR*50-.5,np.arange(50),g)[...,None],0,255)
if __name__=='__main__':
    O='/home/user/augustefoucard/pocket-putt/static/img/hd/'; os.makedirs(O,exist_ok=True); os.makedirs('pv2',exist_ok=True); k,N=int(sys.argv[1]),int(sys.argv[2])
    for i in range(k,89,N):
        im=np.asarray(Image.open(f'hd1/{i}.png').convert('RGB')); o=flat(clean(im,i)).round().astype(np.uint8); Image.fromarray(o).save(O+f'{i}.webp',quality=84,method=4); cv2.imwrite(f'pv2/{i}.png',cv2.resize(o,(200,200),interpolation=cv2.INTER_AREA)[...,::-1])
