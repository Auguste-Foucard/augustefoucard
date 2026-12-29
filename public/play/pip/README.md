# PIP

Tower defense de dés, sans dépendance ni étape de build. Servi tel quel à `/play/pip/`.

| Dossier | Rôle |
|---|---|
| `js/data/` | **Tout l'équilibrage** : `balance.js` (économie, niveaux, vie des ennemis), `dice.js`, `enemies.js`, `waves.js` (réserves de vagues tirées au sort), `events.js` (événements, cadeaux), `characters.js` (surnoms, répliques, prénoms, caractères), `perks.js`, `maps.js`, `progression.js` |
| `js/engine/` | Règles et simulation, sans DOM : jouables dans Node |
| `js/render/` | Canvas : dés, ennemis, effets |
| `js/ui/` | Menus, partie, scène d'accueil |
| `js/save.js`, `js/audio.js` | Sauvegarde locale (`pip.save.v1`), sons synthétisés |

Après un changement de statistiques :

```bash
npm run test:pip          # règles, capacités, victoire et défaite
npm run balance:pip       # des joueurs automatiques jouent des centaines de parties (≈ 1 min ; ajouter `-- 10 rapide` pour un aperçu)
```

Une vague est une liste de groupes `[type, nombre, intervalle, départ, multiplicateur de vie]`.
Clavier : `I` invoquer, `Espace` lancer la vague, `P` ou `Échap` pause.
