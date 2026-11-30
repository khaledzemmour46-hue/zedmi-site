# zedmi-site — code du site zedmitoolz-dz.com

Tout le code ajouté au site Hostinger (barre sociale, menus, bannières, fiche produit, commande WhatsApp, traductions…)
vit ici, découpé en petits fichiers dans `src/`.

## Situation au 2026-11-30 (soir)

- Le code est **encore collé** dans **Hostinger > More > Integrations > Custom code** (≈ 259 000 caractères).
  Hostinger le répète 4 fois dans chaque page (≈ 1 Mo de HTML en plus par page).
- `src/` correspond **exactement** au Custom code en ligne : `python -I verifier_live.py` le vérifie bloc par bloc
  et enregistre la copie exacte du Custom code dans `custom-code-live.html`.
- Étape suivante prévue : héberger `dist/zm.css` + `dist/zm.js` sur jsDelivr (dépôt GitHub public
  `khaledzemmour46-hue/zedmi-site`) et ne laisser que 2 lignes dans le Custom code. **En attente de l'accord du
  propriétaire** pour créer le dépôt public (le code est déjà public sur le site, mais c'est sa décision).

## Modifier le site (tant que le code est collé dans Hostinger)

1. Modifier le fichier concerné dans `src/`.
2. `python -I build.py` (assemble `dist/` et vérifie la syntaxe de chaque bloc).
3. Remplacer **uniquement le bloc modifié** dans le Custom code (insertion par JavaScript, sans presse-papiers),
   Save, Update website.
4. `python -I verifier_live.py` doit afficher « OK ».

Ordre en ligne : `000-early` en tête, blocs `01`…`33`, section `zmy` (`00-scheduler` + `34-zmy`), `35-zmimg`,
`99-early-end` en dernier. (Dans `dist/`, l'ordre est alphabétique : l'ordonnanceur passe en premier, sans effet.)

## Modifier le site (après passage à jsDelivr)

1. Modifier ou ajouter un fichier dans `src/` (ordre d'exécution = ordre alphabétique : `NN-nom.css` / `NN-nom.js`).
   Un fichier JS ne doit pas déclarer `let`/`const`/`class` au niveau global : toujours une fonction auto-exécutée `(function(){ ... })();`.
2. `python -I build.py`, puis `git commit` + `git push`.
3. Dans le Custom code Hostinger, remplacer l'identifiant de commit dans les 2 URL
   (`https://cdn.jsdelivr.net/gh/khaledzemmour46-hue/zedmi-site@<commit>/dist/zm.js`), Save, Publish.
   Une URL avec un commit précis ne change jamais : retour arrière = remettre l'ancien commit.

## Contenu de src/

- `000-early.js` / `99-early-end.js` : filet de sécurité. Les blocs attendent l'événement « load », qui peut arriver
  30 à 60 s après l'affichage sur ordinateur. Si « load » n'est pas arrivé 3,5 s après l'affichage, leurs écouteurs
  « load » sont lancés quand même (une seule fois chacun).
- `00-scheduler.js` : `zmEvery(fn, ms)`, l'ordonnanceur commun. Les tâches tournent quand la page change
  (DOM, iframe chargée, navigation, redimensionnement), au plus une fois par `ms`, avec un passage lent de sécurité,
  et s'arrêtent quand l'onglet est caché. **À utiliser à la place de `setInterval`.**
- `01`…`33` : les blocs existants au 2026-11-30, repris du Custom code (`custom-code-snapshot-2026-11-30.html`).
  zmb, zmp, zmo, zmcat et zmsb utilisent `zmEvery`.
- `34-zmy` : prix sans centimes (« 880 DA »), barre d'achat fixe sur téléphone, H1 de l'accueil, fil d'Ariane
  + JSON-LD BreadcrumbList, accueil compact sur téléphone, bandeau d'accueil en français sur la version FR.
- `35-zmimg` : les images des rangées de l'accueil (≈ 270, postimg / ibb) ne sont téléchargées que quand la rangée
  approche de l'écran (interception de `iframe.srcdoc` + IntersectionObserver). Le bloc des logos (`.logo-track`)
  n'est pas touché.

Préfixes déjà utilisés (ne pas réutiliser) : zmf, zmar, zmar2, zmar3, zmdlv, zmAcct (classes `.zmx`, id `zmx-css`),
zmc, zmm, zmh, zmb, zmp, zmo, zmcat, zmsb, zmlien, zmy, zmimg, zs.
