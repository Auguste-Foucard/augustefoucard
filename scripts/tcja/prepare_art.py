"""
TOUT CE QUE J'AVAIS — préparation des illustrations.

1. Déposer les images produites (ChatGPT, agrandies ×2 ou non) dans art-src/ à la racine du dépôt
   (dossier ignoré par git et non publié), nommées par leur identifiant :
       s01.plaque.png   s01.elle.arret.png   s01.elle.arret~sourire.png   (ou s01.elle.arret--sourire.png)
2. Lancer :  python3 scripts/tcja/prepare_art.py
   (nécessite Pillow : pip install pillow)

Pour chaque image, selon son type dans art/catalogue.json :
  * plaque, photo : mise à la taille de la toile (recadrage centré si le format diffère) ;
  * calque livré plein cadre : agrandi à la toile (×2 si « zoomable »), recadré sur la partie non transparente ;
    la position est notée dans le catalogue (champ « box ») ;
  * variante d'expression : la zone du visage (repère du catalogue) est découpée, bords fondus ;
  * objet, croquis, interface : recadré sur la partie non transparente.
Les images sont écrites en WebP dans art/<fichier>.webp et le catalogue est mis à jour (« pret », « box »).
Les planches de référence (r00.*) ne sont pas copiées : elles ne servent qu'à la production.
"""
import json, os, sys
from PIL import Image, ImageFilter, ImageDraw

ROOT = os.environ.get('TCJA_ROOT') or os.path.join(os.path.dirname(__file__), '..', '..', 'public', 'play', 'tout-ce-que-javais')
SRC = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '..', '..', 'art-src')
CAT = os.path.join(ROOT, 'art', 'catalogue.json')


def feather(im, f=0.16):
    w, h = im.size
    m = int(min(w, h) * f)
    mask = Image.new('L', (w, h), 0)
    ImageDraw.Draw(mask).rectangle([m, m, w - m, h - m], fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(m / 2.2))
    im = im.convert('RGBA')
    a = im.getchannel('A')
    im.putalpha(Image.composite(a, Image.new('L', (w, h), 0), mask))
    return im


def cover(im, w, h):
    k = max(w / im.width, h / im.height)
    im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    x, y = (im.width - w) // 2, (im.height - h) // 2
    return im.crop((x, y, x + w, y + h))


def has_alpha(im):
    return im.mode in ('RGBA', 'LA') and im.getchannel('A').getextrema()[0] < 250


def main():
    cat = json.load(open(CAT))
    by = {a['id']: a for a in cat['assets']}
    T = cat['toile']
    done = 0
    for name in sorted(os.listdir(SRC)) if os.path.isdir(SRC) else []:
        stem, ext = os.path.splitext(name)
        if ext.lower() not in ('.png', '.webp', '.jpg', '.jpeg'):
            continue
        aid = stem.replace('--', '~')
        a = by.get(aid)
        if not a:
            print('  ignoré (identifiant inconnu) :', name)
            continue
        if a['type'] == 'reference':
            # planches de référence : copiées en WebP pour l'atelier (jamais affichées dans le jeu)
            im = Image.open(os.path.join(SRC, name)).convert('RGB')
            im.thumbnail((1536, 1536), Image.LANCZOS)
            out = os.path.join(ROOT, 'art', a['fichier'] + '.webp')
            os.makedirs(os.path.dirname(out), exist_ok=True)
            im.save(out, 'WEBP', quality=84, method=6)
            a['pret'] = True; a['ext'] = 'webp'; done += 1
            print(f'  {aid} → art/{a["fichier"]}.webp (référence, pour l’atelier)')
            continue
        im = Image.open(os.path.join(SRC, name))
        im = im.convert('RGBA') if 'A' in im.getbands() or im.mode == 'P' else im.convert('RGB')
        out = os.path.join(ROOT, 'art', a['fichier'] + '.webp')
        os.makedirs(os.path.dirname(out), exist_ok=True)
        full = abs(im.width / im.height - T['w'] / T['h']) < 0.03 and im.width >= 1000
        a.pop('box', None)
        if a['type'] in ('plaque', 'photo') or (a['type'] == 'ui' and a['taille'][0] == T['w']):
            # jamais d'agrandissement artificiel : on garde la résolution d'origine (le navigateur met à l'échelle)
            tw, th = a['taille']
            k = min(1.0, im.width / tw, im.height / th)
            res = cover(im.convert('RGB'), round(tw * k), round(th * k))
            res.save(out, 'WEBP', quality=88, method=6)
        elif a['type'] == 'variante' and a.get('patch'):
            base = by[a['base']]
            box = (a.get('ancres') or {}).get(a['patch']) or (base.get('ancres') or {}).get(a['patch'])
            k = 2 if base.get('zoomable') else 1
            fullim = cover(im, T['w'] * k, T['h'] * k)
            x, y, w, h = [round(v * k) for v in box]
            res = fullim.crop((x, y, x + w, y + h))
            if not has_alpha(im):
                res = feather(res)
            res.save(out, 'WEBP', quality=90, method=6)
            a['box'] = box
        elif full:
            # calque plein cadre : recadré sur sa partie visible, à sa résolution d'origine (au plus ×2 la toile si « zoomable »)
            k = 2 if a.get('zoomable') or (a.get('base') and by[a['base']].get('zoomable')) else 1
            sc = min(1.0, T['w'] * k / im.width)
            fullim = im.convert('RGBA')
            if sc < 1: fullim = fullim.resize((round(im.width * sc), round(im.height * sc)), Image.LANCZOS)
            bb = fullim.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox() or (0, 0, fullim.width, fullim.height)
            res = fullim.crop(bb)
            res.save(out, 'WEBP', quality=90, method=6)
            u = T['w'] / fullim.width  # pixels de l'image → unités de la toile
            a['box'] = [round(bb[0] * u), round(bb[1] * u), round((bb[2] - bb[0]) * u), round((bb[3] - bb[1]) * u)]
        else:
            res = im.convert('RGBA')
            bb = res.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox()
            if bb:
                res = res.crop(bb)
            res.save(out, 'WEBP', quality=90, method=6)
        a['pret'] = True
        a['ext'] = 'webp'
        done += 1
        print(f'  {aid} → art/{a["fichier"]}.webp  {res.size[0]}×{res.size[1]}' + (f'  box={a["box"]}' if 'box' in a else ''))
    # images d'ambiance (art-src/references_visuelles/) : montrées dans l'atelier, jamais utilisées comme calques
    amb_dir = os.path.join(SRC, 'references_visuelles')
    if os.path.isdir(amb_dir):
        known = {x['id']: x for x in cat.get('ambiances', [])}
        for name in sorted(os.listdir(amb_dir)):
            stem, ext = os.path.splitext(name)
            if ext.lower() not in ('.png', '.webp', '.jpg', '.jpeg'):
                continue
            im = Image.open(os.path.join(amb_dir, name)).convert('RGB')
            im.thumbnail((1600, 1600), Image.LANCZOS)
            rel = 'ambiances/' + stem.replace('.', '-')
            os.makedirs(os.path.join(ROOT, 'art', 'ambiances'), exist_ok=True)
            im.save(os.path.join(ROOT, 'art', rel + '.webp'), 'WEBP', quality=82, method=6)
            entry = known.get(stem, {'id': stem})
            entry.update({'scene': stem.split('.')[0], 'fichier': rel, 'taille': list(im.size)})
            known[stem] = entry
            print(f'  ambiance {stem} → art/{rel}.webp')
        cat['ambiances'] = sorted(known.values(), key=lambda x: x['id'])
    json.dump(cat, open(CAT, 'w'), ensure_ascii=False, indent=1)
    print(done, 'illustration(s) préparée(s). Catalogue mis à jour.')


if __name__ == '__main__':
    main()
