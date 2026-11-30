# zedmi-site — code du site zedmitoolz-dz.com

Tout le code ajouté au site Hostinger (barre sociale, menus, bannières, fiche produit, commande WhatsApp, traductions…)
vit ici au lieu d'être collé dans **Hostinger > More > Integrations > Custom code**.

Avant le 2026-11-30, ce code (≈ 240 Ko) était collé dans le Custom code. Hostinger le répète **4 fois** dans chaque page
(≈ 1 Mo de HTML en plus par page) et il fallait le coller à la main dans un champ de texte, ce qui a provoqué des erreurs
de presse-papiers. Maintenant le Custom code ne contient que 2 lignes qui chargent `dist/zm.css` et `dist/zm.js` depuis
jsDelivr, mis en cache par le navigateur des visiteurs.

## Modifier le site

1. Modifier ou ajouter un fichier dans `src/` (ordre d'exécution = ordre alphabétique : `NN-nom.css` / `NN-nom.js`).
   Un fichier JS ne doit pas déclarer `let`/`const`/`class` au niveau global : toujours une fonction auto-exécutée `(function(){ ... })();`.
2. `python -I build.py` (assemble `dist/` et vérifie la syntaxe).
3. `git commit` + `git push`.
4. Dans le Custom code Hostinger, remplacer l'identifiant de commit dans les 2 URL par le nouveau
   (`https://cdn.jsdelivr.net/gh/khaledzemmour46-hue/zedmi-site@<commit>/dist/zm.js`), Save, Publish.
   Une URL avec un commit précis ne change jamais : retour arrière = remettre l'ancien commit.

## Contenu de src/

- `00-scheduler.js` : `zmEvery(fn, ms)`, l'ordonnanceur commun (les tâches tournent quand la page change, pas en boucle).
- `01`…`33` : les blocs existants au 2026-11-30, repris tels quels du Custom code (`custom-code-snapshot-2026-11-30.html`).
- `34-zmy` : prix sans centimes, barre d'achat fixe sur téléphone, H1 de l'accueil, fil d'Ariane, accueil compact sur téléphone, bandeau d'accueil en français sur la version FR.

Préfixes déjà utilisés (ne pas réutiliser) : zmf, zmar, zmar2, zmar3, zmdlv, zmAcct (classes `.zmx`, id `zmx-css`), zmc, zmm, zmh, zmb, zmp, zmo, zmcat, zmsb, zmlien, zmy, zs.
