# App de vocabulaire espagnol : jeux d'argent, loteries et prediction markets

## Objectif

Construis une application web d'apprentissage du vocabulaire espagnol spécialisé dans le secteur des jeux d'argent : loteries, paris sportifs, casino et jeux en ligne, prediction markets, régulation du jeu.

L'utilisateur est francophone, avec un niveau d'espagnol intermédiaire. Son but est de lire la presse sectorielle et les textes réglementaires hispanophones sans buter sur le jargon.

Le site sera hébergé sur GitHub Pages, à partir d'un dépôt GitHub.

**Commence en mode plan** : propose l'architecture, la structure des données et les étapes avant d'écrire du code, et attends ma validation.

## Stack et contraintes

- Vite + TypeScript, sans backend : le site doit être 100 % statique.
- Hébergement sur GitHub Pages, depuis le dépôt GitHub du projet.
- PWA installable sur mobile, utilisable hors ligne.
- Progression stockée dans le navigateur de chaque visiteur (IndexedDB), avec export et import JSON pour la sauvegarde. Aucune donnée personnelle envoyée nulle part.
- Interface en français, sobre, lisible sur téléphone, mode sombre.
- Code commenté, README clair pour lancer en local, ajouter du vocabulaire et déployer.

## Données de vocabulaire

Un fichier JSON par thème dans `/data`, avec pour chaque entrée :

- terme espagnol (avec article et genre pour les noms)
- traduction(s) française(s)
- définition courte en espagnol simple
- une ou deux phrases d'exemple réalistes, dans le style de la presse économique ou d'un texte réglementaire, avec leur traduction
- variante régionale : ES (Espagne), LATAM, ou un pays précis si l'usage est local (AR, MX, CO...)
- registre : courant, technique, juridique, familier
- tags thématiques
- champ `attention` pour les pièges (faux amis, sens qui change selon le pays)
- champ `confiance` (`verifie` / `a_verifier`) et champ `source` quand c'est pertinent

Thèmes de départ, 30 à 50 entrées chacun :

1. **Loterías y sorteos** (sorteo, décimo, bote, reintegro, pedrea, el Gordo, boleto, administración de loterías...)
2. **Apuestas deportivas** (cuota, apuesta combinada, casa de apuestas, pronóstico, apuesta en directo...)
3. **Casino y juego online** (tragaperras / tragamonedas, crupier, ficha, bono de bienvenida, rollover...)
4. **Mercados de predicción** (mercado de predicción, contrato de evento, probabilidad implícita, liquidez, resolución, oráculo...)
5. **Regulación y juego responsable** (licencia, operador, autoexclusión, ludopatía, publicidad del juego, blanqueo de capitales, autorités de régulation comme la DGOJ en Espagne...)
6. **Économie du secteur** (GGR / margen bruto de juego, cuota de mercado, recaudación, impuesto sobre el juego...)

### Points de vigilance

- **Ne rien inventer.** Si tu n'es pas sûr d'un terme, d'un sens ou d'un usage régional, marque l'entrée `a_verifier` au lieu de la présenter comme certaine.
- Soigne les faux amis et les mots dont le sens change selon le pays. Exemple : « quiniela » désigne les paris sur le football en Espagne, mais une loterie de numéros en Argentine.
- Pas de noms d'opérateurs commerciaux dans les exemples, sauf pour les loteries publiques ou les institutions.

## Fonctionnalités

1. **Révision espacée** : algorithme FSRS (bibliothèque `ts-fsrs`) ou, à défaut, SM-2. Quatre boutons : à revoir, difficile, bien, facile.
2. **Modes d'exercice** :
   - flashcards ES → FR et FR → ES
   - QCM (distracteurs pris dans le même thème)
   - saisie libre, tolérante aux accents manquants (on accepte, mais on montre la bonne orthographe)
   - phrase à trous à partir des exemples
3. **Prononciation** : bouton audio via la Web Speech API, voix es-ES par défaut, avec option es-MX.
4. **Filtres** : par thème, variante régionale, registre, et « seulement les pièges ».
5. **Ajout et édition de mots** depuis l'interface (sauvegardés en local, exportables en JSON au même format que `/data`).
6. **Statistiques simples** : mots vus, maîtrisés, à revoir aujourd'hui, série de jours.
7. **Fiche détaillée** pour chaque mot : toutes les infos du JSON, et mes dernières réponses.

## Déploiement GitHub

- Initialise le dépôt git avec un `.gitignore` adapté (`node_modules`, `dist`...).
- Configure le `base` de Vite sur le nom du dépôt (`/nom-du-repo/`), et vérifie que tous les chemins (assets, fichiers JSON de `/data`, service worker, manifest de la PWA) fonctionnent avec ce préfixe.
- Crée un workflow GitHub Actions qui builde et déploie sur GitHub Pages à chaque push sur `main` (actions officielles `upload-pages-artifact` et `deploy-pages`).
- Explique-moi pas à pas les réglages à faire moi-même sur GitHub (création du dépôt, Settings > Pages > Source : GitHub Actions). **Ne pousse rien sans mon accord.**
- Ajoute dans le README l'URL finale du site et la procédure pour mettre à jour le vocabulaire (modifier un JSON, commit, push, déploiement automatique).

## Étapes attendues

1. Plan et schéma de données, puis validation par moi.
2. Squelette de l'app + un thème complet pour tester, en local.
3. Premier déploiement sur GitHub Pages pour valider la chaîne de bout en bout.
4. Révision espacée et modes d'exercice.
5. Les autres thèmes de vocabulaire, avec la liste des entrées `a_verifier` en fin d'étape.
6. PWA, export/import, stats, en vérifiant que tout marche sur l'URL GitHub Pages et pas seulement en local.
7. Tests unitaires sur la logique de révision et la tolérance aux accents, puis un passage de relecture.

À chaque étape, dis-moi ce qui marche, ce qui reste à faire et ce que je dois vérifier moi-même.
