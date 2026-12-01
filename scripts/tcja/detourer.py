"""
TOUT CE QUE J'AVAIS — détourage des personnages dans une image ChatGPT.

ChatGPT repeint tout le décor quand on lui demande de retirer les personnages : la différence entre
les deux images ne suffit donc pas. On segmente chaque personnage dans sa zone avec un modèle libre
(rembg + IS-Net, licence MIT / Apache-2.0 ; outil de préparation seulement, rien n'est livré avec le jeu),
puis on nettoie le masque (trous bouchés, poussières retirées, bords adoucis).

Installation : pip install "rembg[cpu]" pillow scipy   (le modèle isnet-general-use se télécharge au premier lancement)

Usage :
  python3 scripts/tcja/detourer.py <image.png> <identifiant> <x0,y0,x1,y1> [--coupe-y=N]
    la boîte entoure le personnage (en pixels de l'image) ; --coupe-y efface tout ce qui est sous la ligne N
    (utile quand un élément du premier plan passe devant, comme la jardinière de s01).
  ex. : python3 scripts/tcja/detourer.py s12-1.png s12.lui 0,0,790,1024
        python3 scripts/tcja/detourer.py s12-3.png s12.elle~tourne 740,160,1420,1024
Le PNG transparent plein cadre est écrit dans art-src/<identifiant>.png, prêt pour prepare_art.py.
"""
import os, sys
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as nd

OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'art-src')


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    cut = next((int(a.split('=')[1]) for a in sys.argv[1:] if a.startswith('--coupe-y=')), None)
    src, ident, box = args[0], args[1], tuple(int(v) for v in args[2].split(','))
    from rembg import new_session, remove
    im = Image.open(src).convert('RGB')
    m = remove(im.crop(box), session=new_session('isnet-general-use'), only_mask=True)
    full = Image.new('L', im.size, 0); full.paste(m, box[:2])
    a = np.asarray(full).astype(np.float32)
    b = a > 50
    lab, n = nd.label(b)
    if n:
        sizes = nd.sum(b, lab, range(1, n + 1))
        b = np.isin(lab, [i + 1 for i, s in enumerate(sizes) if s > max(sizes) * 0.08])
    b = nd.binary_fill_holes(nd.binary_closing(b, np.ones((9, 9))))
    if cut: b[cut:, :] = False
    alpha = Image.fromarray((b * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.3))
    out = im.convert('RGBA'); out.putalpha(alpha)
    os.makedirs(OUT, exist_ok=True)
    out.save(os.path.join(OUT, ident + '.png'))
    ys, xs = np.nonzero(b)
    print(f'{ident}.png : x {xs.min()}–{xs.max()}, y {ys.min()}–{ys.max()}')


if __name__ == '__main__':
    main()
