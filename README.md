# Graille

Le Letterboxd du fast food. Chaque resto prend la couleur de sa note, de la mayo (fade) à la harissa (masterclass).

## Lancer le projet

1. Ouvre le dossier `graille-vscode` dans VS Code (Fichier > Ouvrir le dossier).
2. Installe l'extension **Live Server** (VS Code te la propose automatiquement grâce à `.vscode/extensions.json`).
3. Clic droit sur `index.html` > **Open with Live Server**.

Le site s'ouvre sur `http://127.0.0.1:5500` et se recharge à chaque sauvegarde.

Tu peux aussi double cliquer sur `index.html` pour l'ouvrir directement dans le navigateur, ça marche sans serveur. Seule l'installation en appli (PWA) a besoin d'un serveur : Live Server en local, ou un hébergement en HTTPS (Netlify, Vercel, GitHub Pages...) pour l'installer sur un téléphone.

## Structure

```
graille-vscode/
├── index.html             la page (en-tête, vues, fenêtres, overlay du pot de sauce)
├── manifest.webmanifest   la fiche de l'appli installable (nom, couleurs, icônes, raccourcis)
├── sw.js                  le service worker : garde le site en cache pour l'ouvrir sans réseau
├── icons/                 icônes de l'appli (192, 512, maskable, Apple, favicon)
├── css/style.css          tous les styles ; la refonte « verre liquide » est le dernier bloc
├── css/vendor/leaflet.css styles de la carte (Leaflet 1.9.4)
├── js/app.js              toute la logique
├── js/vendor/leaflet.js   la bibliothèque de carte, chargée seulement quand on ouvre la carte
└── .vscode/               extensions recommandées
```

### Dans `js/app.js`

| Bloc | Ce qu'il fait |
| --- | --- |
| `CATS`, `SAUCES`, `CRIT`, `TAGS` | Les couleurs des types de resto, l'échelle des sauces, les critères et les tags |
| `seed()` | Les données d'exemple (restos, avis, listes). À remplacer par une vraie base |
| `S` + `save()` | L'état du site, sauvegardé dans le `localStorage` du navigateur (clé `graille_v2`) |
| `sw()`, `rev()`, `listCard()` | Les briques d'affichage : pastille, critique, carte de liste |
| `renderFan()`, `renderHome()`... | Le rendu de chaque vue |
| `openResto()`, `openLog()` | La fiche resto et le formulaire de note |
| `receipt()` | Le ticket de caisse imprimé après chaque repas |
| `splashTo()` | La transition du pot de sauce entre les pages |
| `route()` | La navigation par `#accueil`, `#explorer`, `#journal`, `#listes`, `#profil` |

### Fonctions en plus

| Bloc | Ce qu'il fait |
| --- | --- |
| `palItems()`, `openPal()` | Recherche rapide : `Ctrl K` (ou `⌘ K`), `/` pour chercher, `N` pour noter un repas |
| `toggleTheme()`, `splatClip()` | Mode mayo (clair) ou harissa (sombre), avec une éclaboussure de sauce comme transition, gardé dans le navigateur (clé `graille_theme`) |
| `heatmap()` | Le calendrier « Ton année en sauces » du journal |
| `BADGES`, `checkBadges()` | Les 16 badges du profil, avec une annonce quand tu en gagnes un |
| `addFiles()`, `mediaGrid()` | Jusqu’à 4 photos, 1 GIF et 1 vidéo par avis, rangés dans IndexedDB (le `localStorage` ne garde que des références). Bouton, glisser-déposer ou Ctrl V. Grille façon Twitter, visionneuse plein écran |
| `openGif()`, `GIPHY_KEY` | Sélecteur de GIF façon Discord. Recherche, catégories et tendances via GIPHY. La clé (`GIPHY_KEY` dans `js/app.js`) est une clé beta : 100 appels par heure pour tout le site, les recherches déjà faites sont gardées en mémoire. On peut aussi importer un GIF depuis l’appareil |
| `snap()`, `loadDraft()` | Brouillon automatique du formulaire de note et des filtres (clé `graille_draft`) |
| `rollMachine()`, `REELS`, `fillMach()` | La machine à graille : vitrine en verre, 3 rouleaux (type, budget, sauce), clic sur un rouleau pour le bloquer. La bille se tire au doigt ou à la souris, les ampoules courent pendant le tirage, la sauce du résultat remplit la machine. Quand la harissa approche, le dernier rouleau fait durer le suspense |
| `openDuel()`, `pickDuel()` | Le duel : deux restos face à face, classement perso calculé façon Elo (`S.duel`) |
| `openWrap()`, `wrapSlides()` | Le récap de l'année en stories (profil d'exemple tant que tu as moins de 3 repas) |
| `persona()`, `renderDNA()` | Ta personnalité graille et le radar « Ton ADN graille » du profil |
| `renderFoot()`, `footDrips()`, `bigWord()` | Le footer : bande de sauce qui coule, resto du jour (le même pour tous, change à minuit), lettres « graille » à presser |
| `.tabs`, `#fab`, `SHEET`, `buzz()` | Mode téléphone : barre d'onglets en bas, bouton Noter flottant, fenêtres qui montent du bas et se ferment en les tirant, header qui se cache au défilement, petites vibrations (Android) |
| `exportData()`, `clean()` | Export et import des données en `.json`, avec vérification du fichier importé |
| `orderLinks()`, `ORDER` | Boutons Uber Eats et Deliveroo sur chaque fiche (simples liens, ces services n'ont pas d'API publique) |

### Nouveautés

| Bloc | Ce qu'il fait |
| --- | --- |
| `paintInstall()`, `install()` | Appli installable : bannière « Installe Graille » sur Android et ordinateur, explications pas à pas sur iPhone. Raccourcis de l'icône : `?a=noter`, `?a=carte`, `?a=soiree` |
| `openMap()`, `fetchPlaces()`, `addPlace()` | La carte de l'onglet Explorer. Fond OpenStreetMap teinté mayo ou harissa, vrais fast-foods via Overpass (plusieurs serveurs publics, on passe au suivant si l'un ne répond pas), recherche d'adresse via Photon. Un lieu inconnu s'ajoute à Graille en un clic. La position n'est demandée qu'au clic sur le bouton viseur |
| `openShare()`, `reviewCard()`, `yearCard()`, `dexImage()` | Partage en image format story (1080 × 1920) : une critique, ton récap de l'année ou ton Graillédex. Partage direct sur téléphone, sinon téléchargement |
| `dexData()`, `renderDex()` | Le Graillédex du profil : une carte par resto, débloquée quand tu le goûtes. Sa rareté vient de ta meilleure note (mayo = commune, harissa = légendaire), reflet holographique qui suit la souris |
| `openParty()`, `pvVote()` | Mode soirée : le téléphone passe de main en main, chacun swipe 8 restos, Graille trouve celui qui met tout le monde d'accord |

## Polices

Geist (texte et titres), Unbounded (logo et grands chiffres), Geist Mono (ticket de caisse), chargées depuis Google Fonts.

## À savoir

* Les notes que tu as faites dans l'aperçu Claude ne sont pas transférées : le `localStorage` est propre à chaque adresse. Le site repart des données d'exemple.
* Pour remettre les données d'exemple à zéro : console du navigateur, `localStorage.removeItem('graille_v2')`, puis recharge.
* Si l'appareil est réglé sur « réduire les animations », les animations sont coupées. Avec « réduire la transparence », l'effet verre devient opaque.
* Après une modification du site déjà installé en appli, change le numéro de `V` en haut de `sw.js` (`graille-v3` → `graille-v4`) pour que les anciens fichiers en cache soient remplacés.
* Les serveurs Overpass sont gratuits et parfois saturés : si la carte dit « OpenStreetMap ne répond pas », le bouton Réessayer relance la recherche.
* Données de la carte © les contributeurs OpenStreetMap. Pour un site très fréquenté, il faudra un fournisseur de tuiles dédié (MapTiler, Stadia...) au lieu des tuiles d'OpenStreetMap.

## Prochaines étapes possibles

* Une vraie base de données et des comptes (Supabase ou Firebase par exemple) pour partager les critiques entre utilisateurs. Les photos et vidéos passeraient alors d’IndexedDB à un vrai stockage en ligne.
* Des pages profil publiques avec abonnés.
