# Pocket Putt League

> **En service actuellement :** version Supabase, voir [docs/HEBERGEMENT-SUPABASE.md](docs/HEBERGEMENT-SUPABASE.md). La version Cloudflare décrite ci-dessous reste prête pour le jour où l'accès sera rétabli.

Mini-golf multijoueur au tour par tour, en direct, dans le navigateur. TypeScript, Canvas 2D, WebSockets, un seul Worker Cloudflare et un objet durable SQLite. Le jeu est indépendant du site : aucun fichier du portfolio n'est modifié, aucun lien ne mène à lui. L'inscription est ouverte : quiconque a le lien peut créer un compte.

**Ne jamais écrire dans ce dépôt public : l'adresse secrète, la clé d'administration.** Ils vivent dans `.deploy.json` (ignoré par git) et dans les secrets Cloudflare.

## Lancer en local

```bash
cd pocket-putt && npm install
printf 'GAME_PATH=/essai-local-0000\nADMIN_KEY=essai-admin\n' > .dev.vars
npm run dev      # http://localhost:8787/essai-local-0000/
```

Après un `npm run build`, relance `npm run dev` : le serveur local garde sinon les anciens fichiers.

## Mettre en ligne

```bash
export CLOUDFLARE_API_TOKEN=…            # modèle « Edit Cloudflare Workers »
node scripts/build.mjs
node scripts/deploy.mjs --init --route=augustefoucard.fr   # première fois seulement
npm run deploy                                              # ensuite
```

Une mise à jour garde l'adresse et toute la progression. La base n'évolue que par migrations ajoutées à la fin de la liste de `src/server/db.ts` : ne jamais modifier ni retirer une migration existante, ni changer le nom `League`, ni la classe dans `wrangler.jsonc`.

Retirer le jeu du site : supprimer la route `augustefoucard.fr/<adresse>*` dans Cloudflare. Les données restent.

## Coûts et limites

Offre gratuite de Cloudflare, sans carte bancaire : 100 000 requêtes par jour (20 messages WebSocket reçus comptent pour une), environ 28 h par jour de serveur de jeu actif, 100 000 lignes écrites par jour, 5 Go de données. Au-delà, le jeu refuse les opérations jusqu'à minuit UTC ; rien n'est facturé. Largement assez pour un groupe d'amis, pas pour des centaines de joueurs simultanés. Tous les joueurs partagent un seul objet durable.

## Notifications push

- Web Push standard : `src/server/push.ts` chiffre et signe, l'envoi part directement chez Apple, Google, Mozilla ou Microsoft. Aucun service payant, aucun compte à créer.
- La paire de clés du serveur est créée une seule fois et gardée dans `ppl.conf` (schéma privé). Ne jamais la remplacer : tous les téléphones devraient se réabonner.
- Un abonnement par appareil (table `push`), rattaché au compte connecté, oublié à la déconnexion, au changement de mot de passe et quand le téléphone le ferme.
- Joueur devant le jeu : annonce dans le jeu. Jeu en arrière-plan ou fermé : notification. Fermeture brutale : le serveur vérifie quatorze secondes plus tard.
- Une invitation vaut dix minutes, tant que son auteur attend et qu'il reste une place.
- iPhone : iOS 16.4 ou plus, jeu ajouté à l'écran d'accueil. Android : pas de nombre sur l'icône dans Chrome, le système affiche un point.
- Suivi : les journaux de la fonction montrent `push <service> <code>`, sans pseudo ni contenu. Essais : `push.test.ts`, `e2e-push.mjs`.

## Tests

| Commande | Contenu |
|---|---|
| `npm run typecheck` et `npm test` | types ; physique, bots, matchs, événements |
| `node test/e2e-coop.mjs` | visée d'un ami vue en direct sur l'autre téléphone |
| `node test/e2e-trio.mjs` | 3v3 classé à deux amis, photo de profil, rencontre de deux vraies équipes |
| `node test/e2e.mjs` | deux téléphones, 2v2 contre bots, 1v1, coupure réseau, amis, persistance |
| `node test/e2e-annule.mjs` | annuler une recherche en 1v1, 2v2, 3v3 et entre vrais joueurs ; progression du classement à chaque palier |
| `node test/e2e-aim.mjs` | trait de visée doigt posé 12 s, placement sans validation, roulement, plein écran iPhone |
| `node test/e2e-mort.mjs` | mode Mort : balle poussée dans le vide, retour à sa place, ou au départ si un adversaire l'a prise (`COTE=1` : choc de côté) |
| `node test/e2e-watch.mjs` | spectateur, fiche joueur, force privée, clavier ouvert |
| `node test/e2e-social.mjs` | statuts en direct, invitations, revanche |
| `node test/e2e-tour.mjs`, `e2e-ranked.mjs`, `e2e-misc.mjs` | tournoi ; classé et abandon ; défi, coffres, tailles d'écran |
| `node test/e2e-event.mjs` | événement et fin d'événement (à lancer sans les autres : il change les dates) |
| `node test/restart.mjs` | redémarrage du serveur en plein match (autonome) |
| `node test/e2e-look.mjs` | captures de tous les écrans dans `SHOTS` |

Les tests e2e visent le serveur local ; `URL`, `CODE` et `ADMIN` permettent d'en viser un autre. Protocole sur vrais iPhone : [docs/TEST-IPHONE.md](docs/TEST-IPHONE.md). Événements : [docs/EVENEMENTS.md](docs/EVENEMENTS.md).

## Organisation

- Cartes d'atout : une réserve limitée par carte (`Profile.stock`, `CARD_CAP`, `CARD_PACK` dans `src/shared/data.ts`). Elle est dépensée en fin de rencontre d'après `Slot.have` et `BallState.left`, jamais à l'entraînement.
- Grands terrains : `Course.size` et `Course.guide` (`src/shared/terrains5.ts`, `terrains7.ts`). `src/shared/pars.ts` contient le nombre moyen de tirs mesuré par parcours, et `MIX` dans `match.ts` la part des parcours courts, intermédiaires, longs et experts (25/40/25/10) ; au plus un long ou expert par rencontre.
- Cartes d'atout : rareté et prix dans `POWERS` (`data.ts`), chances par coffre dans `CARD_W` (`progress.ts`). Une carte Légendaire ou Mythique (`precious`) s'équipe seule et sert une fois par partie.
- Classement mondial : RPC `ladder` et `find` de `league.ts`, calculés sur tous les comptes, sans les bots.
- Tournoi : `tourMaps` tire les parcours une fois par tour du tableau (`Tour.maps`), `inTour` dit si un joueur est encore en course.
- Décors : `src/client/skins.ts` choisit l'environnement d'une manche (mêmes murs, même physique), `biomes.ts` le dessine (matières, décor, eau, ambiance). Le serveur n'en sait rien.
- Un parcours est toujours visible en entier : `layout()` dans `src/client/game.ts`. Les grands sont resserrés au format de l'écran par `serrer()` (`src/shared/course.ts`).
- Titres (purement cosmétiques) et conditions secrètes : `src/shared/titres.ts` ; faits d'une rencontre : `facts()` dans `src/shared/film.ts`.
- Commandes des replays : `src/client/replay.ts`, horloge du terrain : `src/client/clock.ts`.
- Replays : `src/shared/film.ts` note les tirs, pas l'image. Un film se rejoue avec le même moteur et n'est plus proposé si la physique ou le terrain a changé. Table `films`, dix rencontres et dix beaux coups par joueur.
- `src/shared` : règles communes au serveur et au client (physique déterministe à 120 Hz, parcours, bots, progression, événements)
- `docs/BOTS.md` : niveaux des bots, règles d’équité et mesures
- `src/server` : `worker.ts` (accès, en-têtes), `league.ts` (comptes, salons, matchs, classements), `db.ts` (migrations)
- `src/client` : écrans (`main.ts`), illustrations (`art.ts`, `icons.ts`), partie (`game.ts`, `render.ts`), effets, son

Le serveur fait autorité : le client n'envoie que la direction et la force du tir.

## Pas encore fait

Clubs, éditeur de parcours, notifications hors du jeu. 140 parcours, dont 22 grands, et 8 de Noël. 26 des plus simples ne sortent plus au hasard : ils restent à l'entraînement et entre amis.
