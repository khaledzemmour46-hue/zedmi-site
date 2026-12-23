// 001-zmdata (2026-12-23) : UN seul telechargement du catalogue de la boutique, partage par tous les blocs
// (zmc, zmlien, zmp, zmy, zmo, zmrow, zmh). Avant : chaque bloc telechargeait le catalogue entier (1 712 produits,
// ≈ 1,35 Mo compresses, ≈ 8 Mo de JSON) pendant que la page s'affichait, souvent 2 ou 3 fois : sur telephone, la photo
// principale arrivait apres 11 s (mesure du 23/12 avec vitesse_site.py, demande du proprietaire via la session Methodologie).
// Maintenant :
//  - le telechargement part APRES l'affichage : la page Hostinger (Astro) dessine ses produits apres l'evenement
//    « load » (hydratation des astro-island, appels a la boutique, puis images, parfois 3 s plus tard). On attend donc :
//    « load » + plus aucune astro-island[ssr] + toutes les images visibles chargees + 2,5 s sans nouvelle image, feuille
//    de style, script ni « plus grand element affiche » (au plus 20 s). Exception : un bloc qui en a besoin tout de
//    suite (zmCatalogue(cb, true) : rangees de l'accueil qui arrivent a l'ecran) ;
//  - un seul telechargement a la fois, fait dans un Worker : la lecture des 8 Mo de JSON ne bloque plus la page ;
//  - garde 30 min dans localStorage (« zm-cat-v2 », toutes pages et onglets), en format compact SANS descriptions
//    (la fiche produit lit sa propre description a part, un seul petit appel).
// Usage : zmCatalogue(function(D){ ... }) ; D.p = [{id,t,st,s,m(prix DA),th,i[],c[],sku,ok}], D.c = {collection: titre},
//         D.members() = {collection: [ids]}, D.bySlug(slug). zmCatalogue.peek() rend D s'il est deja la (sinon null).
// Controle : window.__zmCatSrc = 'cache' | 'worker' | 'direct' (origine des donnees de la page), __zmCatT = arrivee (ms).
(function(){
  if(window.zmCatalogue) return;
  var API='https://api-ecommerce.hostinger.com/store/scha_01M3931K9MMVP784KCNSDE98X3/';
  var KEY='zm-cat-v2', TTL=1800000, PRE='https://cdn.zyrosite.com/cdn-ecommerce/';
  var D=null, running=false, waiters=[], tries=0, late=false, lu=false;
  // anciennes copies (une par bloc) : on libere la place
  try{ ['zmp-v1','zmo-p1','zmc-data-v1','zmh-v1'].forEach(function(k){ sessionStorage.removeItem(k); }); localStorage.removeItem('zmrow-p1'); }catch(e){}

  // Telechargement + lecture + compactage. Fonction autonome : envoyee telle quelle dans le Worker.
  // Enregistrement compact : [id, titre, sous-titre (arabe), slug, prix DA, image, 2e image, collections, sku, affichable]
  function work(API, PRE, done){
    function short(u){ u=u||''; return u.indexOf(PRE)===0 ? u.slice(PRE.length) : u; }
    function rec(p){
      var v=(p.variants||[])[0]||{}, pr=(v.prices||[])[0]||{}, a=(pr.sale_amount!=null ? pr.sale_amount : pr.amount)||0;
      var ims=(p.images||[]).map(function(x){ return x.url; }), th=p.thumbnail||ims[0]||'', i2='';
      for(var k=0;k<ims.length;k++){ if(ims[k]!==th){ i2=ims[k]; break; } }
      return [p.id, p.title||'', p.subtitle||'', p.slug||(p.seo_settings&&p.seo_settings.slug)||'', Math.round(a/100), short(th), short(i2),
        (p.product_collections||[]).map(function(c){ return c.collection_id; }), v.sku||'', (p.is_available && p.purchasable!==false && th && a>0) ? 1 : 0];
    }
    function get(u){ return fetch(API+u).then(function(r){ if(!r.ok) throw new Error(r.status); return r.json(); }); }
    var Q='&limit=500&exclude_types=subscription';
    Promise.all([get('products?offset=0'+Q), get('collections')]).then(function(r){
      var first=r[0].products||[], total=r[0].count||first.length, step=first.length, offs=[], all=first.map(rec);
      for(var o=step; step && o<total; o+=step) offs.push(o);
      return Promise.all(offs.map(function(o){ return get('products?offset='+o+Q).then(function(j){ return (j.products||[]).map(rec); }); }))
        .then(function(rs){
          rs.forEach(function(x){ all=all.concat(x); });
          var cl=Array.isArray(r[1]) ? r[1] : ((r[1]&&r[1].collections)||[]), cols={};
          cl.forEach(function(x){ cols[x.id]=x.title; });
          done(JSON.stringify({v:2, t:Date.now(), c:cols, p:all}));
        });
    }).catch(function(){ done(''); });
  }

  function full(u){ return !u ? '' : (/^https?:/.test(u) ? u : PRE+u); }
  function build(raw){
    var p=raw.p.map(function(a){ var th=full(a[5]), i2=full(a[6]);
      return {id:a[0], t:a[1], st:a[2], s:a[3], m:a[4], th:th, i:i2 ? [th,i2] : (th ? [th] : []), c:a[7], sku:a[8], ok:!!a[9]}; });
    var d={t:raw.t, p:p, c:raw.c}, mem=null, slugs=null;
    d.members=function(){ if(!mem){ mem={}; Object.keys(raw.c).forEach(function(id){ mem[id]=[]; });
      p.forEach(function(x){ x.c.forEach(function(id){ (mem[id]=mem[id]||[]).push(x.id); }); }); } return mem; };
    d.bySlug=function(s){ if(!slugs){ slugs={}; p.forEach(function(x){ slugs[x.s]=x; }); } return slugs[s]||null; };
    return d;
  }
  // copie gardee (lue seulement quand un bloc la demande)
  function cache(){
    if(D || lu) return D; lu=true;
    try{ var c=JSON.parse(localStorage.getItem(KEY)||'null');
      if(c && c.v===2 && c.p && c.p.length && Date.now()-c.t<TTL){ D=build(c); window.__zmCatSrc='cache'; window.__zmCatT=performance.now(); } }catch(e){}
    return D;
  }
  function fin(s, src){
    running=false; var raw=null; try{ raw=s ? JSON.parse(s) : null; }catch(e){}
    if(!raw || !raw.p || !raw.p.length){ if(++tries<3) setTimeout(start, 15000*tries); return; }
    try{ localStorage.setItem(KEY, s); }catch(e){}
    D=build(raw); window.__zmCatSrc=src; window.__zmCatT=performance.now();
    // un bloc par tache : pas de long blocage quand tous les blocs travaillent en meme temps
    var w=waiters; waiters=[]; w.forEach(function(cb){ setTimeout(function(){ try{ cb(D); }catch(e){} }, 0); });
  }
  function start(){
    if(cache() || running) return; running=true;
    var wk=null;
    try{ wk=new Worker(URL.createObjectURL(new Blob(['var work='+work+';onmessage=function(e){work(e.data[0],e.data[1],function(s){postMessage(s);});};'],
      {type:'text/javascript'}))); }catch(e){ wk=null; }
    if(!wk){ work(API, PRE, function(s){ fin(s,'direct'); }); return; }
    var fait=false;
    wk.onmessage=function(e){ if(fait) return; fait=true; try{ wk.terminate(); }catch(x){} fin(e.data,'worker'); };
    wk.onerror=function(){ if(fait) return; fait=true; try{ wk.terminate(); }catch(x){} work(API, PRE, function(s){ fin(s,'direct'); }); };
    wk.postMessage([API, PRE]);
  }
  // depart differe (voir en tete) : on regarde toutes les 300 ms si la page a fini de s'afficher
  var t0=Date.now(), bouge=Date.now();
  try{ new PerformanceObserver(function(l){ l.getEntries().forEach(function(e){
    if(/^(img|image|css|link|script)$/.test(e.initiatorType)) bouge=Date.now(); }); }).observe({type:'resource'}); }catch(e){}
  try{ new PerformanceObserver(function(){ bouge=Date.now(); }).observe({type:'largest-contentful-paint', buffered:true}); }catch(e){}
  function affichee(){
    if(document.readyState!=='complete' || document.querySelector('astro-island[ssr]')) return false;
    var ims=document.images, vh=window.innerHeight||800, vw=window.innerWidth||400;
    for(var i=0;i<ims.length;i++){ var m=ims[i]; if(m.complete) continue;     // image a l'ecran pas encore arrivee
      var r=m.getBoundingClientRect(); if(r.width && r.bottom>0 && r.top<vh && r.right>0 && r.left<vw) return false; }
    return true;
  }
  (function guet(){
    if((Date.now()-bouge>=2500 && affichee()) || Date.now()-t0>20000){ late=true; if(waiters.length) start(); return; }
    setTimeout(guet, 300);
  })();

  window.zmCatalogue=function(cb, now){
    if(cache()){ try{ cb(D); }catch(e){} return; }
    waiters.push(cb);
    if(now || late) start();
  };
  window.zmCatalogue.peek=function(){ return cache(); };
})();
