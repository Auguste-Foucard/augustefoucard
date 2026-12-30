# Hébergement actuel : Supabase + aperçu Cloudflare Pages

Solution en service tant que le jeton Cloudflare du site n'est pas utilisable. Même moteur, mêmes règles, même code serveur (`src/server/league.ts`) que la version Cloudflare.

| Élément | Où | Coût |
|---|---|---|
| Page du jeu | `public/<slug>/`, publiée par l'aperçu de branche Cloudflare Pages | 0 € |
| Serveur | fonction `pocket-putt` du projet Supabase « Pocket Putt League - NE PAS SUPPRIMER » (Paris), réservé au jeu | 0 € |
| Sauvegardes | schéma privé `ppl` du même projet, invisible des clés publiques | 0 € |
| Temps réel | Supabase Realtime, un canal aléatoire de 128 bits par connexion | 0 € |

## Comment ça marche
`src/server/edge.ts` prend un verrou Postgres, remet le jeu dans son dernier état, traite la requête, enregistre et diffuse, le tout dans une transaction : une requête interrompue ne laisse aucune trace partielle. La base du jeu est un instantané (`ppl.snaps`) suivi d'un journal (`ppl.log`). Un instantané par jour est gardé 14 jours.
Les clients (`src/client/net-edge.ts`) réveillent le serveur au moment où un bot doit jouer. Si plus personne n'est connecté, le match s'arrête et reprend au retour d'un joueur.

Le 30 décembre 2026, l'ancien projet partagé (« abyss ») a disparu du compte avec toutes les données et leurs instantanés. Les instantanés vivent dans le projet : ils ne protègent pas de sa suppression.

## Limites (offre gratuite ; chiffres à vérifier sur supabase.com/pricing)
- 500 000 appels de fonction par mois : un joueur en match en consomme environ 1 500 par heure.
- 200 connexions temps réel simultanées, 2 millions de messages par mois.
- Un projet gratuit sans activité pendant une semaine est mis en pause. Les données restent ; il faut le réactiver dans le tableau de bord Supabase.
- Une coupure réseau brutale est vue par l'autre joueur en 17 s au plus (immédiat si l'application est fermée normalement).
- La page dépend de l'aperçu de la branche : ne pas supprimer la branche.

## Mettre à jour
1. `node scripts/build-edge.mjs`, puis commit et push : la page se met à jour seule.
2. Si `edge/server.js` a changé : redéployer la fonction avec une seule ligne, `import 'https://raw.githubusercontent.com/<dépôt>/<commit>/pocket-putt/edge/server.js';` (`verify_jwt` désactivé, le serveur gère comptes et sessions).
Les données ne sont jamais touchées : les migrations de `db.ts` ne font qu'ajouter.

## Secrets
`ppl.conf` contient `ADMIN_KEY`. L'inscription est ouverte à quiconque a le lien (vingt comptes au plus par connexion toutes les dix minutes) ; l'ancienne ligne `ACCESS_CODE` n'est plus lue.

## Revenir à une sauvegarde
Supprimer les lignes de `ppl.log` et `ppl.snaps` plus récentes que l'instantané voulu, puis **toujours** `update ppl.state set seq = seq + 1000, mem = null, wake = null;` : les processus encore en mémoire se rechargent alors depuis la base.

## Tester en local
`node scripts/build-edge.mjs --local`, puis `PG_URL=… DENO=… node test/edge-local.mjs` (Postgres 16 vide, deux processus de fonction, faux Realtime) et `URL=http://localhost:8790/ node test/e2e.mjs`.

## Tout retirer
Supprimer la fonction `pocket-putt`, exécuter `drop schema ppl cascade;` (efface les comptes), supprimer `public/<slug>/`.

## Notes de mise à jour

Chaque publication ajoute en tête de `src/shared/news.ts` une entrée en français : numéro, date, titre, et seulement ce qui a changé. La construction de production s'arrête si le jeu a changé sans nouvelle note. La page s'affiche une fois par joueur et par version ; l'historique est dans les réglages. Publier la page avant le serveur : c'est le serveur qui signale aux pages déjà ouvertes qu'une version plus récente existe.
