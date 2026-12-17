# Vocabulario del juego

Application web pour apprendre le vocabulaire espagnol du secteur des jeux d'argent : loteries, paris sportifs, casino et jeux en ligne, prediction markets, régulation et économie du secteur. Interface en français.

**Site en ligne : https://bloodinugami.github.io/loteries-espagnol/**

Le site est 100 % statique (Vite + TypeScript) et hébergé sur GitHub Pages. La progression reste dans le navigateur de chaque visiteur : aucune donnée n'est envoyée à un serveur.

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

Pour ajouter un thème, il suffit de créer un nouveau fichier dans `data/` : il apparaît tout seul dans l'application.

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
src/revision/        normalisation des réponses (accents), puis révision espacée
src/ecrans/          un fichier par écran
src/audio.ts         prononciation (Web Speech API, es-ES ou es-MX)
tests/               tests unitaires (node --test)
```
