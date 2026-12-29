# Événements saisonniers

Un événement est un paquet de données (`EventDef`, voir `src/shared/events/noel2026.ts`) : dates, parcours, balles, avatars, traînées, animations de victoire, paliers, missions, part de parcours dans le tirage. Le serveur est seul juge de l'heure.

- **Changer les dates ou arrêter tout de suite**, sans redéployer :

```bash
curl -X POST "https://…/<adresse>/api/admin/event" -H "X-Admin-Key: <clé>" -H "Content-Type: application/json" \
  -d '{"id":"noel2026","start":1798412400000,"end":1800226799000}'      # millisecondes UTC
```

- **Ajouter un événement** : copier `noel2026.ts`, changer l'identifiant et les contenus, puis l'ajouter à `BUILTIN` dans `events.ts`. On peut aussi l'envoyer entier avec le champ `def` de la même commande. Il est vérifié avant d'être accepté (parcours jouables, identifiants libres).
- **À la fin** : thème classique, parcours retirés du tirage et rangés dans Entraînement, classement archivé dans Classement, cadeaux conservés.
- `mix: [0.2, 0.1]` : 20 % de parcours classiques décorés, 10 % de parcours d'hiver, 70 % inchangés.
- Le thème graphique du menu (guirlande, sapins, rouge) est celui de Noël. Un événement d'un autre style demande de nouvelles illustrations.
