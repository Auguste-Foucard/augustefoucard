# 57 Grains — « Chaque grain compte »

Mini-jeu marketing mobile pour le coffee shop 57 Grains (57 rue du Mont Cenis, Paris 18).
**Prototype non officiel — PLAYSHOP**, démonstration commerciale privée. La récompense affichée est fictive.

Aucune dépendance et aucun build : HTML, CSS et modules JavaScript natifs. Toutes les illustrations sont des SVG
dessinés en code (`js/art/`), tous les sons sont synthétisés en direct (Web Audio, `js/audio.js`).

## Adresses

| URL | Rôle |
|---|---|
| `/` | Le jeu : cinématique, accueil, partie de 30 s, victoire ou échec |
| `/commercant/` | Mode commerçant : réglages en direct, aperçu, export de `config.js`, QR code du comptoir |
| `/atelier/` | Charte graphique, chaque illustration, chaque animation et chaque son, testables un par un |

Paramètres utiles (développement et démonstration) :

- `?nointro` : passe la cinématique d'ouverture ;
- `?screen=game`, `?screen=win`, `?screen=fail` : ouvre directement un écran ;
- `?debug` : expose `window.__57` (`game`, `home`, `win`, `fail`, `go`, `audio`) dans la console.

## Tout se règle dans `config.js`

Marque (nom, logo typographique ou image, adresse, Instagram, nom de la mascotte), règles (durée, objectif, points,
combo, accélération finale, rythme d'apparition, aide discrète aux joueurs en retard), récompense et ses conditions,
palette, sons, et tous les textes de l'interface.

Le mode commerçant n'écrit que dans le `localStorage` du navigateur qui l'utilise (clé `playshop.57grains.demo-settings.v1`).
Pour appliquer des réglages à tous les joueurs : **Exporter config.js**, remplacer le fichier du projet, republier.
Aucun coupon réel, aucune statistique, aucune donnée personnelle.

## Structure

| Fichier | Rôle |
|---|---|
| `js/main.js` | Enchaînement des écrans, cinématique, accueil vivant, séquences de victoire et d'échec |
| `js/game.js` | La partie : décor, sac, grains, score, combo, timer, accélération, fin de partie |
| `js/dog.js` | Noisette : regard, oreilles, queue, respiration, clignements, sauts, sommeil |
| `js/art/kit.js` | Le « trait à la main » commun à tous les dessins (lignes, courbes, trames) |
| `js/art/objects.js` · `characters.js` · `scenes.js` | Objets, personnages, devanture, intérieur, machine, sac |
| `js/sprites.js` · `js/fx.js` | Grains rastérisés pour le canvas · particules (étoiles, fleurs, points, +N) |
| `js/anim.js` | Boucle unique `requestAnimationFrame`, ressorts, séquences annulables, courbes d'accélération |
| `js/audio.js` | Bois, papier, céramique, grains, piano doux, accords de combo, ambiance discrète |
| `js/settings.js` | Fusion de `config.js` et des réglages du mode commerçant |
| `js/merchant.js` · `js/atelier.js` | Pages internes |
| `js/vendor/qrcode.mjs` | Générateur de QR code (MIT, Kazuhiko Arase) |

## Lancer en local

Depuis la racine du portfolio : `npm install` puis `npm run dev`, et ouvrir `http://localhost:5173/play/57grains/`.

Ou, sans le portfolio, n'importe quel serveur statique pointé sur ce dossier :

```bash
cd public/play/57grains
python3 -m http.server 8057      # puis http://localhost:8057/
```

Les modules ES ne fonctionnent pas en ouvrant `index.html` directement (`file://`) : il faut un serveur.
Pour tester sur iPhone, ouvrir l'adresse IP de l'ordinateur sur le même Wi-Fi (`npm run dev -- --host`).

## Déployer sur Cloudflare Pages

- **Avec le portfolio** : rien à faire, le dossier est copié tel quel par Vite → `https://<domaine>/play/57grains/`.
  Il n'est pas listé dans `games.json` et `public/_headers` le marque `noindex`.
- **Seul** (lien dédié à envoyer aux propriétaires) : nouveau projet Pages relié au même dépôt,
  *Build command* vide, *Build output directory* `public/play/57grains`. Le fichier `_headers` du dossier s'applique alors.
  Ou, sans Git : `npx wrangler pages deploy public/play/57grains --project-name chaque-grain-compte`.

Une fois l'adresse publique connue, la saisir dans le mode commerçant pour générer le QR code définitif (SVG ou PNG).
