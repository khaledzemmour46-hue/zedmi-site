// source: Custom code Hostinger, snapshot 2026-11-30, element 17
(function(){
  if (window.__zmc) return; window.__zmc = 1;
  var API = 'https://api-ecommerce.hostinger.com/store/scha_01M3931K9MMVP784KCNSDE98X3';
  var CACHE = 'zmc-data-v1', SEC = 'zmc-section', D = null, busy = false;

  function charger() {
    try { var c = JSON.parse(sessionStorage.getItem(CACHE) || 'null');
          if (c && Date.now() - c.t < 600000) { D = c; return Promise.resolve(); } } catch (e) {}
    var prods = [];
    function page(off) {
      return fetch(API + '/products?offset=' + off + '&limit=200&exclude_types=subscription')
        .then(function (r) { return r.json(); })
        .then(function (j) { prods = prods.concat(j.products || []);
          if ((j.products || []).length === 200 && off < 5000) return page(off + 200); });
    }
    return Promise.all([page(0), fetch(API + '/collections').then(function (r) { return r.json(); })])
      .then(function (res) {
        var m = {}, t = {};
        (res[1].collections || []).forEach(function (c) { t[c.id] = c.title; m[c.id] = []; });
        prods.forEach(function (p) { (p.product_collections || []).forEach(function (pc) {
          (m[pc.collection_id] = m[pc.collection_id] || []).push(p.id); }); });
        D = { t: Date.now(), m: m, title: t };
        try { sessionStorage.setItem(CACHE, JSON.stringify(D)); } catch (e) {}
      });
  }

  function catDe(a) { try { return new URL(a.href, location.href).searchParams.get('category'); } catch (e) { return null; } }
  function inter(a, b) { var s = {}, k = 0; (D.m[b] || []).forEach(function (x) { s[x] = 1; });
    (D.m[a] || []).forEach(function (x) { if (s[x]) k++; }); return k; }
  function estSection(id) { return D.title[id] !== undefined && D.title[id].indexOf(' : ') < 0; }
  // A est dans B si au moins 90 % des produits de A sont dans B et B est plus grand
  function dans(a, b) { var na = (D.m[a] || []).length, nb = (D.m[b] || []).length;
    return a !== b && na > 0 && nb > na && inter(a, b) >= 0.9 * na; }

  function appliquer() {
    var w = document.querySelector('.zmf-wrap'); if (!w || !D) return;
    // une section sans aucun produit public (produits encore masques) menerait a une page vide: on la cache
    var sections = Object.keys(D.title).filter(function (s) { return estSection(s) && (D.m[s] || []).length > 0; });
    var parents = {}, enfants = {};
    sections.forEach(function (a) {
      var p = sections.filter(function (b) { return dans(a, b); })
        .sort(function (x, y) { return D.m[x].length - D.m[y].length; })[0];
      if (p) { parents[a] = p; (enfants[p] = enfants[p] || []).push(a); }
    });
    var ancetres = function (s) { var r = []; while (parents[s]) { s = parents[s]; r.push(s); } return r; };
    var cur = new URL(location.href).searchParams.get('category');
    var sec = null;
    if (cur && estSection(cur)) { sec = cur; try { sessionStorage.setItem(SEC, cur); } catch (e) {} }
    else if (cur && D.title[cur] !== undefined) {
      var memo = null; try { memo = sessionStorage.getItem(SEC); } catch (e) {}
      if (memo && estSection(memo) && !enfants[memo] && inter(cur, memo) > 0) sec = memo;
      else sec = sections.filter(function (s) { return !enfants[s]; })
        .map(function (s) { return [s, inter(cur, s)]; }).filter(function (x) { return x[1] > 0; })
        .sort(function (x, y) { return y[1] - x[1] || D.m[x[0]].length - D.m[y[0]].length; })
        .map(function (x) { return x[0]; })[0] || null;
    }
    var montrer = {}, role = {};
    if (!sec) {
      sections.filter(function (s) { return !parents[s]; }).forEach(function (s) {
        montrer[s] = 1; (enfants[s] || []).forEach(function (k) { montrer[k] = 1; role[k] = 'kid'; }); });
    } else {
      ancetres(sec).forEach(function (s) { montrer[s] = 1; role[s] = 'up'; });
      montrer[sec] = 1;
      if (enfants[sec]) enfants[sec].forEach(function (k) { montrer[k] = 1; role[k] = 'kid'; });
      else Object.keys(D.title).forEach(function (f) { if (!estSection(f) && inter(f, sec) > 0) montrer[f] = 1; });
    }
    [].forEach.call(w.querySelectorAll('a'), function (a) {
      var id = catDe(a), v = '';
      if (!id || D.title[id] === undefined) v = '';            // Tous les produits, ou inconnu: visible
      else if (!montrer[id]) v = 'off';
      else v = role[id] || '';
      if ((a.getAttribute('data-zmc') || '') !== v) { if (v) a.setAttribute('data-zmc', v); else a.removeAttribute('data-zmc'); }
    });
    [].forEach.call(w.querySelectorAll('.zmf-grp'), function (g) {
      var vis = [].some.call(g.querySelectorAll('a'), function (a) { return a.getAttribute('data-zmc') !== 'off'; });
      if (vis) g.removeAttribute('data-zmc'); else g.setAttribute('data-zmc', 'off');
    });
    // le groupe Type passe en tete: c est le premier critere de choix
    var grps = [].slice.call(w.querySelectorAll(':scope>.zmf-grp'));
    var gType = grps.filter(function (g) { var a = g.querySelector('a'), id = a && catDe(a);
      return id && D.title[id] && D.title[id].indexOf('Type : ') === 0; })[0];
    if (gType && grps[0] && grps[0] !== gType) w.insertBefore(gType, grps[0]);
    // (2026-11-26) chaque section suivie de ses sous-sections, les plus grandes d abord.
    // Avec 14 sections l ordre alphabetique de la boutique separait les enfants de leur rayon.
    var liens = [].slice.call(w.querySelectorAll(':scope>a')), parId = {}, ordre = [];
    liens.forEach(function (a) { var id = catDe(a); if (id) parId[id] = a; });
    liens.forEach(function (a) { var id = catDe(a); if (!id || D.title[id] === undefined) ordre.push(a); });
    var taille = function (s) { return (D.m[s] || []).length; };
    var poser = function (s) {
      if (parId[s] && ordre.indexOf(parId[s]) < 0) ordre.push(parId[s]);
      (enfants[s] || []).slice().sort(function (x, y) { return taille(y) - taille(x); }).forEach(poser);
    };
    sections.filter(function (s) { return !parents[s]; }).sort(function (x, y) { return taille(y) - taille(x); }).forEach(poser);
    liens.forEach(function (a) { if (ordre.indexOf(a) < 0) ordre.push(a); });
    if (ordre.some(function (a, i) { return liens[i] !== a; })) {   // ne bouge rien si l ordre est deja bon (pas de boucle)
      var premierGrp = w.querySelector(':scope>.zmf-grp');
      ordre.forEach(function (a) { w.insertBefore(a, premierGrp); });
    }
  }

  var t = null;
  function plus_tard() { clearTimeout(t); t = setTimeout(function () {
    if (busy) { plus_tard(); return; } busy = true;
    (D ? Promise.resolve() : charger()).then(appliquer).catch(function () {}).then(function () { busy = false; });
  }, 120); }
  ['pushState', 'replaceState'].forEach(function (k) { var o = history[k];
    history[k] = function () { var r = o.apply(this, arguments); plus_tard(); return r; }; });
  window.addEventListener('popstate', plus_tard);
  new MutationObserver(function (ms) {
    for (var i = 0; i < ms.length; i++) if (ms[i].addedNodes.length) { plus_tard(); return; }
  }).observe(document.documentElement, { childList: true, subtree: true });
  plus_tard();
})();
