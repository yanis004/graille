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
├── logos/                 logos des enseignes, r0.webp à r16.webp (128 × 128), nommés d’après l’id du resto
├── og.png                 l’aperçu affiché quand on partage le lien (1200 × 630)
├── css/style.css          tous les styles ; la refonte « verre liquide » est le dernier bloc
├── css/vendor/leaflet.css styles de la carte (Leaflet 1.9.4)
├── js/app.js              toute la logique
├── js/cloud.js            la partie en ligne : comptes, avis partagés, médias (Supabase)
├── js/social.js           le côté social : profils publics, abonnements, commentaires, notifications, classement
├── js/admin.js            l’espace admin (page #admin, réservée aux comptes admin)
├── js/glass.js            le verre liquide (réfraction des bords) et les cartes qui s’inclinent
├── js/vendor/supabase.js  la bibliothèque officielle Supabase 2.120.1
├── supabase/schema.sql    la base de données : tables, règles de sécurité, stockage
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
| `renderFoot()`, `footDrips()` | Le footer : bande de sauce qui coule, resto du jour (le même pour tous, change à minuit) |
| `LOGOS`, `logo()` | Les logos des enseignes sur les cartes, les fiches, les avis et l’admin. Pour en ajouter un : un fichier `logos/<id>.webp` carré, et l’id dans `LOGOS` |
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

## En ligne : comptes et base de données (Supabase)

Le site est branché sur un projet Supabase (adresse et clé publique en haut de `js/cloud.js`). Sans compte, on peut tout lire ; avec un compte (pseudo, e-mail, mot de passe), on note, on like, on fait ses listes et ses envies, et on retrouve tout sur n’importe quel appareil. Les photos, GIF et vidéos partent dans le stockage `media` (50 Mo max par fichier).

* **La base** : `supabase/schema.sql`, à coller dans Supabase > SQL Editor > Run. Le script peut être relancé sans risque.
* **La sécurité** : chaque table a ses règles (Row Level Security). On lit tout, on ne modifie que ce qui est à soi, les envies restent privées, chacun n’envoie des fichiers que dans son dossier.
* **La clé** `sb_publishable_…` est faite pour être publique. Ne mets jamais la clé `secret` / `service_role` dans le site.
* **Avant les comptes** : si des avis étaient gardés dans le navigateur, le profil propose « Ajouter mes avis de cet appareil ». Un fichier exporté s’importe aussi dans le compte.
* **Mode hors ligne** : le site garde la dernière version lue (clé `graille_c1`) et l’affiche sans réseau. Pour revenir au mode « tout dans le navigateur » avec les données d’exemple, vide `SUPA.url` dans `js/cloud.js`.
* **E-mails** : la confirmation d’e-mail est désactivée, car le service d’e-mail gratuit de Supabase n’écrit qu’aux membres de l’équipe. Pour « mot de passe oublié », il faudra brancher un service d’e-mail (Resend, Brevo...) dans Authentication > Emails > SMTP. Tant que ce n’est pas fait, le lien « Mot de passe oublié ? » ne peut pas envoyer d’e-mail. Le lien reçu ramène sur le site, qui demande le nouveau mot de passe (`cForgot()`, `cNewPassword()`).
* **Signaler un avis** (`openReport()`, table `reports`) : drapeau sur les avis des autres, l’auteur ne voit pas qui l’a signalé. L’admin les retrouve dans l’onglet « Signalés ».
* **Supprimer son compte** (profil, `cDeleteAccount()`) : efface les photos et vidéos, puis le compte via la fonction `delete_my_account()` ; la base supprime le reste avec lui.
* **Confidentialité et mentions légales** : fenêtre `#dJ` (lien dans le pied de page). L’adresse de contact se règle avec `CONTACT` en haut de `js/cloud.js`.
* **Profils publics** (`openUser()`) : un clic sur un pseudo ouvre son profil (stats, top 4, badges, critiques, listes).
* **Abonnements** (table `follows`, `toggleFollow()`) : bouton Suivre sur les profils et dans le classement ; l’accueil peut n’afficher que « Mes abonnements ».
* **Commentaires** (table `comments`, `openCmts()`) : sous chaque avis. L’auteur du commentaire, l’auteur de l’avis et l’admin peuvent l’effacer.
* **Notifications** (`notifs()`, la cloche) : calculées dans le navigateur à partir des j’aime, commentaires et abonnements. Ce qui a été vu est gardé dans le navigateur (clé `graille_nseen`). Le site relit la base toutes les 3 minutes.
* **Les grailleurs du mois** (`renderLeaders()`) : les 5 membres qui ont le plus noté ces 30 derniers jours.
* **Liens à partager** (`shareLink()`, `deepLink()`) : `#u/pseudo`, `#r/id-du-resto`, `#l/id-de-liste`, `#c/id-de-l-avis` ouvrent directement la bonne fenêtre.
* Le duel et la machine restent personnels, dans le navigateur. Les restos sans note sortent de la machine avec la sauce « À découvrir ».
* **Espace admin** (`#admin`, lien dans le profil) : ajouter, modifier, masquer ou supprimer une enseigne ; valider ou refuser les restos proposés par les membres (ils restent « en attente », visibles par leur auteur seul, jusque-là) ; supprimer un avis ou une liste. Pour devenir admin : crée ton compte sur le site, puis lance dans le SQL Editor la dernière ligne de `supabase/schema.sql` avec ton pseudo. La base refuse ces actions à tout autre compte.

## Polices

Geist (texte et titres), Unbounded (logo et grands chiffres), Geist Mono (ticket de caisse), chargées depuis Google Fonts.

## À savoir

* Les notes que tu as faites dans l'aperçu Claude ne sont pas transférées : le `localStorage` est propre à chaque adresse. Le site repart des données d'exemple.
* Pour remettre les données d'exemple à zéro : console du navigateur, `localStorage.removeItem('graille_v2')`, puis recharge.
* Si l'appareil est réglé sur « réduire les animations », les animations sont coupées. Avec « réduire la transparence », l'effet verre devient opaque.
* Après une modification du site déjà installé en appli, change le numéro de `V` en haut de `sw.js` (`graille-v8` → `graille-v9`) pour que les anciens fichiers en cache soient remplacés.
* Les serveurs Overpass sont gratuits et parfois saturés : si la carte dit « OpenStreetMap ne répond pas », le bouton Réessayer relance la recherche.
* Données de la carte © les contributeurs OpenStreetMap. Pour un site très fréquenté, il faudra un fournisseur de tuiles dédié (MapTiler, Stadia...) au lieu des tuiles d'OpenStreetMap.

## Prochaines étapes possibles

* Logo pour Black & White Burger (`r18`) et pour les enseignes ajoutées depuis l’admin.
