"""
TOUT CE QUE J'AVAIS — découpe automatique des personnages (méthode « rapide »).

Au lieu de détourer à la main, on fournit deux images sorties de ChatGPT :
  * l'image maîtresse (décor + personnages) ;
  * la même image, personnages retirés (la plaque).
Les personnages sont trouvés par différence entre les deux, séparés de gauche à droite,
nettoyés (trous bouchés, poussières retirées, bords adoucis), puis enregistrés en PNG transparent
plein cadre dans art-src/, prêts pour prepare_art.py.

Usage :
  python3 scripts/tcja/decouper.py <maitresse.png> <plaque.png> <id_plaque> <id_perso_gauche> [<id_perso_droite> …]
  ex. : python3 scripts/tcja/decouper.py m.png p.png s12.plaque s12.lui s12.elle
Options : --seuil 30 (sensibilité), --apercu (écrit aussi un aperçu de contrôle).
"""
import os, sys
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as nd

ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
OUT = os.path.join(ROOT, 'art-src')


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    opts = [a for a in sys.argv[1:] if a.startswith('--')]
    seuil = 30
    for o in opts:
        if o.startswith('--seuil='):
            seuil = int(o.split('=')[1])
    master_p, plate_p, plate_id, *persos = args
    M = Image.open(master_p).convert('RGB')
    P = Image.open(plate_p).convert('RGB').resize(M.size, Image.LANCZOS)
    W, H = M.size
    m = np.asarray(M).astype(np.int16)
    p = np.asarray(P).astype(np.int16)
    # différence de couleur, lissée pour ignorer le grain (ChatGPT ré-interprète légèrement toute l'image)
    diff = np.abs(m - p).max(axis=2).astype(np.float32)
    diff = ndimage_blur(diff, max(1.5, W / 700))
    mask = diff > seuil
    k = max(3, W // 300)
    mask = nd.binary_opening(mask, structure=np.ones((k, k)))
    mask = nd.binary_closing(mask, structure=np.ones((k * 4, k * 4)))
    mask = nd.binary_fill_holes(mask)
    lab, n = nd.label(mask)
    sizes = nd.sum(mask, lab, range(1, n + 1))
    keep = [i + 1 for i, s in enumerate(sizes) if s > W * H * 0.004]
    if not keep:
        sys.exit('Aucun personnage trouvé : la plaque est peut-être trop différente de l’image maîtresse (essayer --seuil=20).')
    # chaque grande tache va au personnage dont elle est le plus proche (de gauche à droite)
    cx = {i: nd.center_of_mass(lab == i)[1] for i in keep}
    order = sorted(keep, key=lambda i: cx[i])
    groups = {pid: np.zeros_like(mask) for pid in persos}
    if len(persos) == 1:
        for i in keep: groups[persos[0]] |= lab == i
    else:
        # répartir en |persos| groupes selon la position horizontale (coupure aux plus grands écarts)
        xs = [cx[i] for i in order]
        gaps = sorted(range(len(xs) - 1), key=lambda j: xs[j + 1] - xs[j], reverse=True)[: len(persos) - 1]
        cuts = sorted(gaps)
        g = 0
        for j, i in enumerate(order):
            groups[persos[min(g, len(persos) - 1)]] |= lab == i
            if j in cuts: g += 1
    os.makedirs(OUT, exist_ok=True)
    P.save(os.path.join(OUT, plate_id + '.png'))
    print(f'  {plate_id}.png  (plaque)')
    for pid, gm in groups.items():
        a = Image.fromarray((gm * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(max(1, W / 1200)))
        im = M.copy(); im.putalpha(a)
        im.save(os.path.join(OUT, pid + '.png'))
        ys, xs = np.nonzero(gm)
        print(f'  {pid}.png  zone x {xs.min()}–{xs.max()}, y {ys.min()}–{ys.max()} (sur {W}×{H})' if len(xs) else f'  {pid}.png  VIDE')
    if '--apercu' in opts:
        prev = M.copy().convert('RGBA')
        colors = [(255, 80, 80, 110), (80, 160, 255, 110), (90, 220, 120, 110)]
        for c, gm in zip(colors, groups.values()):
            ov = Image.new('RGBA', M.size, c); prev.alpha_composite(Image.composite(ov, Image.new('RGBA', M.size, (0, 0, 0, 0)), Image.fromarray((gm * 255).astype(np.uint8))))
        prev.convert('RGB').save(os.path.join(OUT, plate_id.split('.')[0] + '.apercu-decoupe.jpg'), quality=85)
        print('  aperçu :', plate_id.split('.')[0] + '.apercu-decoupe.jpg')


def ndimage_blur(a, s):
    return nd.gaussian_filter(a, s)


if __name__ == '__main__':
    main()
