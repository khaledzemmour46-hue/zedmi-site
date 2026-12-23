# zedmi-site — code du site zedmitoolz-dz.com

Tout le code ajouté au site Hostinger (barre sociale, menus, bannières, fiche produit, commande WhatsApp, traductions…)
vit ici, découpé en petits fichiers dans `src/`.

## Situation depuis le 2026-11-30 (soir)

- **Hostinger > More > Integrations > Custom code** ne contient plus que 3 lignes (848 caractères) : un commentaire,
  `dist/zm.css` et `dist/zm.js` chargés depuis jsDelivr, épinglés sur un commit
  (`https://cdn.jsdelivr.net/gh/khaledzemmour46-hue/zedmi-site@<commit>/dist/zm.js`). Si `cdn.jsdelivr.net` ne
  répond pas, le navigateur retente sur `fastly.jsdelivr.net`.
- Effet mesuré : HTML de la page d'accueil 3,26 Mo → 1,0 Mo (Hostinger répétait le code collé dans plusieurs
  propriétés de chaque page) ; les 2 fichiers (≈ 100 Ko compressés) sont gardés en cache 1 an par les visiteurs.
- `python -I verifier_live.py` vérifie que le site exécute bien `dist/` du commit cité dans le Custom code.

## Modifier le site

1. Modifier ou ajouter un fichier dans `src/` (ordre d'exécution = ordre alphabétique : `NN-nom.css` / `NN-nom.js`,
   le nouveau bloc avant `99-early-end.js`). Un fichier JS ne doit pas déclarer `let`/`const`/`class` au niveau global :
   toujours une fonction auto-exécutée `(function(){ ... })();`. Pour une tâche répétée, `zmEvery(fn, ms)` plutôt que `setInterval`.
2. `python -I build.py` (assemble `dist/` et vérifie la syntaxe de chaque bloc), puis `git commit` + `git push`.
3. `python -I custom_code.py` affiche les 3 lignes du Custom code pour le nouveau commit : les mettre à la place du
   Custom code dans Hostinger, Save, Update website (≈ 1 min avant d'être en ligne).
4. `python -I verifier_live.py` doit afficher « OK ».

Si l'éditeur Hostinger se fige (machine chargée, 2026-12-11), on peut faire l'étape 3 sans l'ouvrir. On utilise ses
propres appels depuis une page légère du même site (`https://builder.hostinger.com/appVersion.json`) :
- `GET /api/builder-backend/v3/sites/<id>` pour lire le site ;
- `POST /api/builder-backend/v3/sites/site` avec `{siteId, data, clientTimestamp, flags}` pour enregistrer (409 = enregistré
  ailleurs entre-temps). Le commit se change dans `meta.customMeta`, `meta.customHeadElements` et `meta.customBodyElements` ;
- `POST /api/builder-backend/v3/publish/republish/hostinger` avec `{siteId}` pour publier, puis suivre `sites/astro-publish-status/<id>`.

Fermer d'abord tout onglet de l'éditeur (il enregistre tout seul après chargement), et vérifier par une comparaison
que seuls les champs voulus changent. Détails : mémoire `hostinger-builder-api-save`.

- **Réponse 401** : la session Hostinger de Chrome a expiré. Ouvrir `https://hpanel.hostinger.com/` dans le même onglet,
  attendre, puis revenir à la page légère : le 2026-12-15, la session s'est renouvelée ainsi, sans mot de passe. Si une
  page de connexion s'affiche, c'est au propriétaire de se connecter.
- **Contrôle du menu Catégories** : le faire dans un vrai onglet Chrome. Dans un panneau de navigateur masqué, les cadres
  du menu ne se chargent pas, et le menu paraît vide à tort (2026-12-15).

Retour arrière : remettre dans le Custom code les lignes d'un commit précédent (`python -I custom_code.py <commit>`).
Une URL avec un commit précis ne change jamais. En dernier recours, `custom-code-inline-2026-11-30.html` est la copie
exacte de l'ancien Custom code collé (≈ 259 000 caractères).

## Contenu de src/

- `000-early.js` / `99-early-end.js` : filet de sécurité. Les blocs attendent l'événement « load », qui peut arriver
  30 à 60 s après l'affichage sur ordinateur. Si « load » n'est pas arrivé 3,5 s après l'affichage, leurs écouteurs
  « load » sont lancés quand même (une seule fois chacun).
- `001-zmdata.js` (2026-12-23) : **le catalogue de la boutique, une seule fois pour tous les blocs** (zmc, zmlien, zmp,
  zmy, zmo, zmrow, zmh). Avant, chaque bloc téléchargeait les 1 712 produits (≈ 1,35 Mo compressés, ≈ 8 Mo de JSON),
  souvent 2 ou 3 fois, pendant l'affichage : sur téléphone, la photo principale arrivait 1,7 s plus tard.
  `zmCatalogue(function(D){…})` ; `D.p` = produits compacts `{id,t,st,s,m,th,i,c,sku,ok}` (sans descriptions),
  `D.c` = titres des catégories, `D.members()`, `D.bySlug()`, `zmCatalogue.peek()`. Téléchargement et lecture dans un
  Worker (la page ne se fige plus), gardé 30 min dans `localStorage` (`zm-cat-v2`). Il ne part qu'**après l'affichage** :
  « load », plus d'`astro-island[ssr]`, images visibles chargées et 2,5 s sans nouvelle image (au plus 20 s), sauf
  `zmCatalogue(cb, true)` (rangées de l'accueil qui approchent de l'écran). La fiche produit lit sa description à part
  (`products/<slug>?field=slug`, ≈ 2 Ko). Contrôle : `__zmCatSrc` (cache / worker / direct), `__zmCatT`.
- `00-scheduler.js` : `zmEvery(fn, ms)`, l'ordonnanceur commun. Les tâches tournent quand la page change
  (DOM, iframe chargée, navigation, redimensionnement), au plus une fois par `ms`, avec un passage lent de sécurité,
  et s'arrêtent quand l'onglet est caché. **À utiliser à la place de `setInterval`.**
- `01`…`33` : les blocs existants au 2026-11-30, repris du Custom code (`custom-code-snapshot-2026-11-30.html`).
  zmb, zmp, zmo, zmcat et zmsb utilisent `zmEvery`.
- `34-zmy` : prix sans centimes (« 880 DA »), barre d'achat fixe sur téléphone, H1 de l'accueil, fil d'Ariane
  + JSON-LD BreadcrumbList, accueil compact sur téléphone, bandeau d'accueil en français sur la version FR.
- `35-zmimg` : les images des rangées de l'accueil (≈ 270, postimg / ibb) ne sont téléchargées que quand la rangée
  approche de l'écran (interception de `iframe.srcdoc` + IntersectionObserver). Le bloc des logos (`.logo-track`)
  n'est pas touché. Avant de charger une rangée, il attend les produits de `36-zmrow` (6 s au plus ; ce réveil lance le
  catalogue partagé). Depuis le 2026-12-23, chaque image postimg / ibb est remplacée par sa **copie légère** (WebP
  360 px, `img/r/<id>.webp`, servie par jsDelivr) : 268 images, 16,7 Mo → 3,0 Mo ; repli sur l'original si la copie
  ne charge pas (`data-zorig`). Copies et liste : `python -I images_rangees.py` (copies → commit + push de `img/`),
  puis `python -I images_rangees.py --liste <commit des copies>` (écrit `35-zmimg-liste.js`) → build, commit, push.
  À relancer quand des images sont ajoutées aux rangées (sinon elles restent en taille d'origine).
  `window.__zmSrcdoc` : liste de retouches du HTML d'un embed **avant** sa création (34-zmy y met la CSS compacte du
  bandeau orange et des cartes de confiance : plus de saut de page sur l'accueil téléphone).
- `36-zmrow` : chaque rangée de l'accueil est liée à une ou plusieurs catégories de la boutique (tableau `ROWS`).
  Quand la catégorie contient assez de produits disponibles (autant que de cartes dans la rangée), la rangée montre
  les vrais produits : photo Hostinger redimensionnée, prix réel, titre arabe (`subtitle`) sur /ar, clic → fiche,
  « Voir plus » → `/tournevis?category=…`. Sinon elle garde ses cartes d'origine et bascule toute seule quand la
  catégorie se remplit. Choix renouvelé chaque jour, un produit par rangée au plus. Catalogue : `001-zmdata`.
  État visible dans la console : `__zmrowState` (au 2026-11-30 : 8 rangées sur 30 converties).
  Depuis le 2026-12-01 : les produits dont la photo principale montre la **main** (rendu Gemini de la chaîne de
  production) passent en premier, et une rangée bascule dès 6 produits distincts de son thème (cases restantes
  répétées) : 12 rangées, 96 photos à la main sur 108 cartes.
- `36-zmrow-mains.js` : liste des produits « à la main », **générée** par `python -I mains.py` à partir du
  `manifest.csv` de la chaîne de production (statut publie, photo principale, traitement ≠ local). À relancer après
  chaque publication de la chaîne, puis build, commit + push, `custom_code.py`.

- `37-zmseo` : données structurées « OnlineStore » sur les accueils FR/AR (nom et variantes, logo, Facebook, TikTok,
  Instagram en `sameAs`, téléphone, zone servie = Algérie). **Aucune adresse ni ville** : règle du propriétaire
  (2026-12-02), qui vaut pour tout le site (pas de « Au départ de … » ; seules restent les listes de wilayas de destination).

- `38-zmtheme` (.css + .js) : interface sombre au choix du visiteur. Bouton lune/soleil dans l'en-tête (ordinateur :
  après « Tarifs livraison » ; téléphone : dans la pastille FR | AR). Choix gardé dans `localStorage` (`zm-theme`),
  toutes pages et onglets. Règles sous `html[data-zmtheme=dark]` (sans elles, site inchangé), plus un style injecté
  dans les cadres (rangées, cartes de confiance, catalogue, barre de recherche). Ne changent pas : en-tête orange,
  bandeau du haut, bannières, pied de page, boutons/prix orange, photos produit (sur fond blanc).
  **Nouveau bloc avec un fond blanc ou un texte sombre ? Ajouter sa règle sombre dans 38-zmtheme.css.**

- `39-zmas` (.css + .js, 2026-12-17) : assistant virtuel. L'avatar `#zma` (bloc 19) ouvre une fenêtre de discussion (`#zmas`) :
  questions toutes prêtes, recherche dans les 742 produits, prix, livraison par wilaya, suivi, commande, WhatsApp.
  Les réponses viennent du robot du magasin (`Desktop\Zedmi-Toolz-Auto-Reply`, Cloudflare, gratuit), adresse `POST /site` :
  **prix et tarifs viennent de la boutique et de la table ZR, jamais de l'IA**. S'il ne répond pas, la fenêtre propose WhatsApp
  et « Tarifs livraison ». Le produit de la page se lit dans `currentPageId` (la page porte les 742 `productId` : prendre le
  premier donne un autre produit). Pour l'arrêter sans toucher au site : « إيقاف الموقع » au robot Telegram.
  La discussion reste dans `sessionStorage` (`zmas-v1`).

- `40-zmfaq` (.css + .js, 2026-12-17) : « Questions fréquentes » / « الأسئلة الشائعة ». 20 questions en 6 thèmes, recherche
  (français, arabe, darija), prix et délai de livraison par wilaya, boutons suivi, assistant et WhatsApp.
  **Tout passe par l'adresse** : `#faq` ouvre la fenêtre, `#faq-livraison` (ou `commander`, `paiement`, `suivi`, `retour`, `produits`)
  l'ouvre sur un thème, Retour la ferme. Un simple lien `href="#faq"` suffit donc partout, et l'adresse peut s'envoyer à un client.
  Entrées : pastille « FAQ » de l'en-tête (écrans ≥ 1100 px), bande sous les cartes de confiance (accueil), pied de page (28-zmo), onglet
  « Livraison & paiement » des fiches (26-zmp), assistant (39-zmas). Les textes sont en haut du fichier, en français et en arabe.
  Les prix viennent de `window.zmRates` (14-zmdlv) ; **les délais sont aussi dans `src/delivery.js` du robot : changer les deux**.
  Le bloc resserre l'en-tête sous 1500 px et enlève ce qui ne tient pas du bandeau : le numéro 0556676694 y était coupé.

Préfixes déjà utilisés (ne pas réutiliser) : zmf, zmar, zmar2, zmar3, zmdlv, zmAcct (classes `.zmx`, id `zmx-css`),
zmc, zmm, zmh, zmb, zmp, zmo, zmcat, zmsb, zmlien, zmy, zmimg, zmrow, zmseo, zmtheme, zmas, zmfaq, zs.
Fonctions offertes aux autres blocs : `zmEvery`, `zmOpenTrack(bouton)`, `zmOpenAcc(bouton)`, `zmAsk()` (ouvre l'assistant), `zmRates`.

## Mesurer et essayer avant de publier (2026-12-23)

- `python -I mesure_locale.py [--local | --sans-code] [--pages accueil,section,produit] [--json f]` : vitesse sur
  téléphone, mêmes conditions que `vitesse_site.py` de la chaîne de production (412×823, 4G faible, sans cache), plus
  l'origine des sauts de page, les blocages, les appels au catalogue (Workers compris), les images et scripts lourds.
  `--local` : la page charge `dist/` de ce dossier au lieu du commit publié (mesurer **avant** de publier) ;
  `--sans-code` : zm.js et zm.css vides, pour voir la part d'Hostinger seul.
- `python -I essai_local.py --captures <dossier>` : ouvre accueil FR/AR, section, filtre, fiche FR/AR en téléphone et
  ordinateur avec `dist/` local, vérifie chaque bloc (rangées, images légères, bannière, filtres, description, fil
  d'Ariane, similaires, menu) et enregistre une capture par page.
- Sauts de page (CLS) des pages boutique : `23-zmb.css` garde la place de la liste (1 écran) et de la bannière +
  description (249 px, téléphone) ; `34-zmy.css` celle du fil d'Ariane (51 px, téléphone).
