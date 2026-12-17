# Vocabulario del juego

Application web pour apprendre le vocabulaire espagnol du secteur des jeux d'argent : loteries, paris sportifs, casino et jeux en ligne, prediction markets, régulation et économie du secteur. Interface en français.

**Site en ligne : https://bloodinugami.github.io/loteries-espagnol/**

Le site est 100 % statique (Vite + TypeScript) et hébergé sur GitHub Pages. La progression reste dans le navigateur de chaque visiteur : aucune donnée n'est envoyée à un serveur.

## Révision

- **Révision espacée FSRS** (bibliothèque `ts-fsrs`). Après chaque exercice, quatre boutons sont proposés : à revoir, difficile, bien, facile. Sous chaque bouton s'affiche la date de la prochaine révision qu'il déclenche. Un mot raté revient dans la même séance.
- **Exercices** : flashcards ES → FR et FR → ES, QCM (le sens est tiré au hasard, les distracteurs viennent du même thème), saisie libre FR → ES, phrase à trous construite à partir des exemples. Le mode « Mélange » alterne les exercices.
- **Saisie tolérante** : une réponse sans accents ni ñ est acceptée, mais la bonne orthographe s'affiche, les lettres fautives surlignées, et la note proposée est « difficile ». L'article est facultatif.
- **Mots nouveaux** : 10 par jour par défaut, réglable sur l'écran Réviser.
- **Progression** : elle est stockée dans IndexedDB, dans le navigateur. La fiche de chaque mot affiche la prochaine révision et les dernières réponses.

## Statistiques, mots perso, sauvegarde

- **Stats** : mots vus, mots maîtrisés (la révision espacée estime qu'ils tiennent au moins 21 jours), mots à revoir aujourd'hui, série de jours consécutifs, taux de réussite et avancement par thème.
- **Ajouter ou modifier un mot** : bouton « + Ajouter » sur la liste, « ✏️ Modifier » sur chaque fiche. Le formulaire applique les mêmes règles que les fichiers de `data/`. Ces mots sont stockés dans le navigateur seulement : une version modifiée remplace la version d'origine sans toucher au fichier, et elle peut être annulée depuis le formulaire (« Revenir à la version d'origine »).
- **Sauvegarde** (écran Sauvegarde) :
  - *Exporter ma progression* télécharge un fichier JSON avec les cartes de révision, l'historique des réponses et les mots ajoutés ou modifiés ;
  - *Importer* relit ce fichier, par exemple pour passer de l'ordinateur au téléphone. On peut **fusionner** (pour chaque mot, la révision la plus récente l'emporte et les historiques s'additionnent) ou **remplacer** toute la progression locale ;
  - *Exporter un thème* télécharge `data/<theme>.json` avec tes ajouts et modifications intégrés, au format exact du dépôt.
- **Hors ligne** : pas pour l'instant. Le site demande une connexion pour se charger ; la progression, elle, reste dans le navigateur.

Les données de progression ne quittent jamais le navigateur, sauf quand tu télécharges toi-même un fichier de sauvegarde. Effacer les données du site dans le navigateur efface aussi la progression : exporte-la de temps en temps.

## Lancer en local

Il faut Node.js 24 ou plus récent.

```bash
npm install
npm run dev       # serveur de développement : http://localhost:5173/loteries-espagnol/
npm test          # tests unitaires + validation des fichiers de vocabulaire
npm run build     # vérification TypeScript + site final dans dist/
npm run preview   # sert dist/ comme sur GitHub Pages : http://localhost:4173/loteries-espagnol/
```

## Ajouter ou corriger du vocabulaire

Le vocabulaire se trouve dans `data/`, avec un fichier JSON par thème. Le nom du fichier doit être l'`id` du thème : `data/loterias.json` contient `"theme": { "id": "loterias", … }`.

Une entrée a cette forme :

```json
{
  "id": "loterias-decimo",
  "terme": "décimo",
  "article": "el",
  "genre": "m",
  "categorie": "nom",
  "traductions": ["dixième (de billet de loterie)"],
  "definition_es": "Cada una de las diez partes en que se divide un billete de la Lotería Nacional.",
  "exemples": [
    { "es": "…", "fr": "…", "style": "presse" }
  ],
  "variantes": ["ES"],
  "registre": "courant",
  "tags": ["loterie"],
  "attention": null,
  "voir": ["loterias-billete"],
  "confiance": "verifie",
  "source": null
}
```

| Champ | Valeurs |
|---|---|
| `id` | unique, en minuscules avec des tirets, préfixé par le thème. **Ne jamais modifier un id existant** : la progression des visiteurs y est attachée. |
| `article` / `genre` | `el`, `la`, `los`, `las` ou `null` ; `m`, `f`, `m/f` ou `null`. Un nom doit avoir un genre. |
| `categorie` | `nom`, `verbe`, `adjectif`, `expression`, `sigle` |
| `exemples` | 1 ou 2, avec `style` égal à `presse` ou `reglementaire` |
| `variantes` | `ES`, `LATAM` ou un code pays (`AR`, `MX`, `CO`…) |
| `registre` | `courant`, `technique`, `juridique`, `familier` |
| `attention` | texte sur un piège (faux ami, sens qui change selon le pays), ou `null` |
| `voir` | ids d'entrées liées, éventuellement dans d'autres thèmes |
| `confiance` | `verifie` ou `a_verifier` |
| `source` | ce qui a réellement été consulté (texte, URL), ou `null` |

Quand un mot change de sens selon le pays, on crée **une entrée par sens** (par exemple `loterias-quiniela-es` et `loterias-quiniela-ar`), reliées par `voir`.

Pour publier une modification :

```bash
npm test                      # vérifie le format ; corriger les erreurs signalées
git add data/
git commit -m "Vocabulaire : …"
git push
```

Le push sur `main` lance le workflow GitHub Actions (`.github/workflows/deploy.yml`) : tests, build, puis déploiement. Le site est à jour en deux ou trois minutes, ce qui se suit dans l'onglet **Actions** du dépôt. Si un fichier est invalide, les tests échouent et le site en ligne reste tel qu'il était.

Pour verser dans le dépôt des mots ajoutés depuis l'application : écran Sauvegarde › *Exporter un thème*, remplacer `data/<theme>.json` par le fichier téléchargé, puis `npm test`, commit et push comme ci-dessus. Une fois le mot publié, la version perso stockée dans le navigateur peut être supprimée (elle reste prioritaire tant qu'elle existe).

Pour ajouter un thème, il suffit de créer un nouveau fichier dans `data/` : il apparaît tout seul dans l'application.

## Tests

`npm test` lance 56 tests (`node --test`, sans dépendance supplémentaire) :

- **vocabulaire** : chaque fichier de `data/` respecte le format, les ids sont uniques, les renvois `voir` existent, chaque entrée a une phrase à trous ;
- **révision** : intervalles FSRS, file du jour et quota de mots nouveaux, tolérance aux accents, recherche des formes fléchies, choix des distracteurs du QCM ;
- **sauvegarde** : aller-retour export → import, fusion, refus des fichiers abîmés (carte incomplète, date illisible, thème inconnu…) ;
- **stats** : série de jours, mots maîtrisés.

Le workflow de déploiement lance ces tests avant le build : un test qui échoue bloque la mise en ligne.

## Déploiement

Le déploiement passe par GitHub Actions avec les actions officielles `upload-pages-artifact` et `deploy-pages`. Si `deploy-pages` échoue, ce qui arrive parfois sans raison, le workflow attend une minute et retente.

Le préfixe `/loteries-espagnol/` est réglé dans `vite.config.ts` (`base`). Si le dépôt est renommé, il faut changer cette valeur.

Réglage à faire une seule fois sur GitHub : **Settings › Pages › Build and deployment › Source : GitHub Actions**.

## Organisation du code

```
data/                vocabulaire (un JSON par thème)
src/main.ts          point d'entrée et déclaration des écrans
src/routeur.ts       navigation par hash (#/liste, #/mot/…), qui évite les 404 sur GitHub Pages
src/donnees/         types, chargement et validation du vocabulaire
src/revision/        FSRS, file du jour, tolérance aux accents, phrases à trous, statistiques
src/exercices/       flashcards, QCM, saisie libre, phrase à trous
src/stockage/        IndexedDB (cartes FSRS, réponses, mots perso), export et import des sauvegardes
src/ecrans/          un fichier par écran
src/audio.ts         prononciation (Web Speech API, es-ES ou es-MX)
tests/               tests unitaires (node --test)
```
