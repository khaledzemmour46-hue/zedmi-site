/* ZED Mi Toolz - code du site (genere par build.py, ne pas modifier a la main : modifier src/) */
/* ==== 00-scheduler.js ==== */
try{
// 00-scheduler (2026-11-30): ordonnanceur commun. Remplace les setInterval permanents (250-900 ms) :
// chaque tache s'execute quand la page change (DOM, chargement d'un iframe, navigation, retour sur l'onglet),
// au plus une fois par `ms`, plus un filet de securite lent (au moins 4 s). Rien ne tourne quand l'onglet est cache.
(function(){
  if(window.zmEvery) return;
  var subs=[], dirty=true, timer=null;
  window.__zmRuns=0;
  function schedule(delay){ if(timer) return; timer=setTimeout(run, delay); }
  function wake(){ dirty=true; schedule(120); }
  function run(){
    timer=null;
    if(document.hidden) return;
    var now=Date.now(), wasDirty=dirty, later=0;
    dirty=false;
    subs.forEach(function(s){
      var due=wasDirty || s.pending || (now-s.last>=s.slow);
      if(!due) return;
      var wait=s.ms-(now-s.last);
      if(wait>0){ s.pending=true; later=later?Math.min(later,wait):wait; return; }
      s.pending=false; s.last=now; window.__zmRuns++;
      try{ s.fn(); }catch(e){ if(window.console) console.warn('zmEvery', e); }
    });
    if(later) schedule(later+10);
  }
  window.zmEvery=function(fn, ms){
    var s={fn:fn, ms:ms||500, slow:Math.max(4000,(ms||500)*6), last:0, pending:false};
    subs.push(s); s.last=Date.now();
    try{ fn(); }catch(e){ if(window.console) console.warn('zmEvery', e); }
    return s;
  };
  function start(){
    try{ new MutationObserver(wake).observe(document.documentElement,{childList:true,subtree:true}); }catch(e){}
    document.addEventListener('load', function(e){ var t=e.target; if(t && t.tagName==='IFRAME') wake(); }, true);
    ['popstate','resize','pageshow','focus'].forEach(function(ev){ window.addEventListener(ev, wake); });
    document.addEventListener('visibilitychange', function(){ if(!document.hidden) wake(); });
    ['pushState','replaceState'].forEach(function(k){ var o=history[k]; history[k]=function(){ var r=o.apply(this, arguments); wake(); return r; }; });
    setInterval(function(){ if(!document.hidden) run(); }, 1000);
  }
  if(document.documentElement) start(); else document.addEventListener('DOMContentLoaded', start);
})();
}catch(e){ if(window.console) console.warn("zm bundle: 00-scheduler.js", e); }

/* ==== 000-early.js ==== */
try{
// 000-early (2026-11-30): les blocs attendent l'evenement « load », qui peut arriver 30-60 s apres l'affichage
// (≈ 260 images postimg/ibb dans les rangees de l'accueil). Pendant l'execution du Custom code, chaque ecouteur
// « load » ajoute par nos blocs est aussi declenche 3,5 s apres DOMContentLoaded si « load » n'est pas encore arrive
// (une seule fois par ecouteur). 99-early-end.js remet window.addEventListener d'origine.
(function(){
  if(window.__zmEarly) return; window.__zmEarly=1;
  var loaded=false, wrapped=[], orig=window.addEventListener;
  orig.call(window,'load',function(){ loaded=true; });
  window.__zmAEL=orig;
  window.addEventListener=function(type, fn, opt){
    if(type==='load' && typeof fn==='function' && window.__zmEarly===1){
      var done=false, g=function(e){ if(done) return; done=true; return fn.call(window, e); };
      wrapped.push(g); return orig.call(window, type, g, opt);
    }
    return orig.apply(window, arguments);
  };
  function fallback(){ setTimeout(function(){ if(loaded) return; window.__zmEarlyFired=wrapped.length; wrapped.forEach(function(g){ try{ g(new Event('load')); }catch(e){} }); }, 3500); }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', fallback); else fallback();
})();
}catch(e){ if(window.console) console.warn("zm bundle: 000-early.js", e); }

/* ==== 001-zmdata.js ==== */
try{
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
}catch(e){ if(window.console) console.warn("zm bundle: 001-zmdata.js", e); }

/* ==== 03-social.js ==== */
try{
// source: Custom code Hostinger, snapshot 2026-11-30, element 3
(function(){
  // TikTok en premier ; pas d'icone Facebook : choix du proprietaire, 2026-12-18 (la page Facebook reste active).
  function build(){
    if(document.querySelector('.zm-social'))return;
    var d=document.createElement('div');
    d.className='zm-social';
    d.innerHTML=
    '<a class="zm-tt" href="https://www.tiktok.com/@zedmi_toolz?lang=fr" target="_blank" rel="noopener noreferrer nofollow" aria-label="TikTok"><svg viewBox="0 0 24 24"><path d="M16.600 2h-3.200v13.200a2.800 2.800 0 1 1-2.800-2.800c.3 0 .5 0 .8.100V9.200a6 6 0 1 0 5.200 5.900V8.600a7 7 0 0 0 4.100 1.300V6.700A4.100 4.100 0 0 1 16.600 2z"/></svg></a>'+
    '<a class="zm-ms" href="https://m.me/100082439054099" target="_blank" rel="noopener noreferrer nofollow" aria-label="Messenger"><svg viewBox="0 0 24 24"><path d="M12 2C6.500 2 2 6.200 2 11.500c0 2.900 1.300 5.500 3.500 7.200V22l3.200-1.800c1.000.3 2.100.4 3.300.4 5.500 0 10-4.200 10-9.500S17.500 2 12 2zm1 12.800l-2.500-2.700-4.900 2.700 5.400-5.700 2.600 2.700 4.800-2.700-5.400 5.700z"/></svg></a>'+
    '<a class="zm-wa" href="https://wa.me/213556676694?text=Bonjour%20ZED%20Mi%20Toolz" target="_blank" rel="noopener noreferrer nofollow" aria-label="WhatsApp"><svg viewBox="0 0 24 24"><path d="M12 2a9.900 9.900 0 0 0-8.500 15L2 22l5.200-1.400A10 10 0 1 0 12 2zm5.800 14.200c-.2.700-1.400 1.300-1.900 1.400-.5.100-1.100.1-1.800-.1-.4-.1-1-.3-1.700-.6-3-1.300-4.900-4.300-5.100-4.500-.1-.2-1.200-1.600-1.200-3s.8-2.100 1-2.400c.3-.3.600-.4.800-.4h.6c.2 0 .4 0 .6.500l.8 2c.1.200.1.300 0 .5l-.3.400-.4.500c-.1.100-.3.300-.1.600.2.300.7 1.200 1.500 1.900 1 .9 1.900 1.200 2.200 1.300.3.100.4.100.6-.1l.8-1c.2-.3.400-.2.600-.1l1.900.9c.3.100.5.200.5.300.1.200.1.800-.1 1.500z"/></svg></a>';
    document.body.appendChild(d);
  }
  if(document.body)build();else document.addEventListener('DOMContentLoaded',build);
})();
}catch(e){ if(window.console) console.warn("zm bundle: 03-social.js", e); }

/* ==== 05-zmf2.js ==== */
try{
// source: Custom code Hostinger, snapshot 2026-11-30, element 5
(function(){
 if(window.__zmf2)return; window.__zmf2=1;
 var ORDER=['Empreinte','Taille','Longueur','Usage','Particularit\u00e9','Conditionnement','M\u00e9tier','Tag'];
 var ROWS={'M\u00e9tier':1,'Usage':1,'Conditionnement':1,'Longueur':1,'Particularit\u00e9':1,'Tag':1};
 var SEP=' : ';
 function catId(a){try{return new URL(a.getAttribute('href')||'',location.origin).searchParams.get('category');}catch(e){return null;}}
 function mark(){
  var cur=new URL(location.href).searchParams.get('category');
  document.querySelectorAll('.zmf-wrap>a,.zmf-chips>a').forEach(function(a){
   var id=catId(a);
   var on=cur?(id===cur):(!id&&a.parentElement.classList.contains('zmf-wrap'));
   if(on)a.setAttribute('data-zmf','on');else a.removeAttribute('data-zmf');
  });
 }
 function heal(){
  document.querySelectorAll('.zmf-chips>a').forEach(function(a){
   var t=(a.textContent||'').trim(),i=t.indexOf(SEP);
   if(i>0)a.textContent=t.slice(i+SEP.length).trim();
  });
 }
 function build(ul){
  if(!ul||ul.querySelector('.zmf-wrap'))return;
  var lis=Array.prototype.filter.call(ul.children,function(li){return li.querySelector&&li.querySelector('a');});
  if(lis.length<4)return;
  var general=[],groups={},seen=[];
  lis.forEach(function(li){
   var a=li.querySelector('a'),t=(a.textContent||'').trim(),i=t.indexOf(SEP);
   if(i>0){var g=t.slice(0,i).trim(),v=t.slice(i+SEP.length).trim();
    if(!groups[g]){groups[g]=[];seen.push(g);}groups[g].push({a:a,v:v});}
   else general.push({a:a,v:t});
  });
  if(!seen.length)return;
  var wrap=document.createElement('div');wrap.className='zmf-wrap';
  general.forEach(function(o){o.a.textContent=o.v;wrap.appendChild(o.a);});
  ORDER.filter(function(g){return groups[g];})
   .concat(seen.filter(function(g){return ORDER.indexOf(g)<0;}))
   .forEach(function(g){
    var box=document.createElement('div');box.className='zmf-grp'+(ROWS[g]?' zmf-rows':'');
    var h=document.createElement('div');h.className='zmf-gt';h.textContent=g;box.appendChild(h);
    var ch=document.createElement('div');ch.className='zmf-chips';
    groups[g].forEach(function(o){o.a.textContent=o.v;ch.appendChild(o.a);});
    box.appendChild(ch);wrap.appendChild(box);
   });
  ul.innerHTML='';ul.style.cssText='list-style:none;padding:0;margin:0';ul.appendChild(wrap);
 }
 var t;
 function run(){document.querySelectorAll('ul.category-list__list').forEach(build);heal();mark();}
 function start(){
  run();
  new MutationObserver(function(){clearTimeout(t);t=setTimeout(run,120);}).observe(document.body,{childList:true,subtree:true});
  ['pushState','replaceState'].forEach(function(k){var o=history[k];history[k]=function(){var r=o.apply(this,arguments);setTimeout(run,150);return r;};});
  addEventListener('popstate',function(){setTimeout(run,250);});
 }
 if(document.body)start();else document.addEventListener('DOMContentLoaded',start);
})();
}catch(e){ if(window.console) console.warn("zm bundle: 05-zmf2.js", e); }

/* ==== 07-zmar.js ==== */
try{
// source: Custom code Hostinger, snapshot 2026-11-30, element 7
(function(){
 if(window.__zmar)return; window.__zmar=1;
 var D={
"Parcourir par":"تصفّح حسب","Tous les produits":"كل المنتجات","Trier par:":"ترتيب حسب:","Trier par":"ترتيب حسب",
"Par défaut":"الافتراضي","Prix croissant":"السعر: الأقل أولاً","Prix décroissant":"السعر: الأعلى أولاً","Nouveautés":"الأحدث",
"Ajouter au panier":"أضف إلى السلة","Rupture de stock":"نفدت الكمية","Épuisé":"نفدت الكمية",
"Outillage à main":"عدّة يدوية","Tournevis":"مفكّات",
"Empreinte":"البصمة","Taille":"المقاس","Longueur":"الطول","Usage":"الاستعمال",
"Particularité":"ميزة","Conditionnement":"طريقة البيع","Métier":"المهنة","Tag":"وسم البحث",
"Cruciforme Phillips (PH)":"مصلّب فيليبس (PH)","Hexagonale (Allen)":"سداسي (ألن)","Plat / Fente":"مسطّح","Torx":"توركس",
"À l'unité":"بالقطعة","Jeu / Coffret":"طقم / علبة",
"Standard":"عادي","De précision":"دقيق","Isolé 1000V":"معزول 1000 فولت","Électrique sans fil":"كهربائي لاسلكي",
"Porte-embouts / À cliquet":"حامل رؤوس / تكتكة",
"Pointe magnétique":"رأس ممغنط",
"Longue (150-300 mm)":"طويل (150-300 مم)","Standard (75-125 mm)":"عادي (75-125 مم)",
"Artisan Créateur":"حرفي مبدع","Bobinier / Maintenance":"لفّاف محركات / صيانة","Électricien":"كهربائي",
"Électronicien":"إلكتروني","Mécanicien":"ميكانيكي","Menuisier":"نجّار","Plâtrier":"جبّاس",
"Plombier / Chauffagiste":"سبّاك / فنّي تدفئة","Tôlier":"سمكري سيارات",
"Étoile 6 pans":"نجمة 6 رؤوس","Tournevis américain":"مفك أميريكان","Tournevis étoile":"مفك إيتوال",
"Tournevis horloger":"مفك ساعات","Tournevis PC":"مفك حاسوب","Tournevis téléphone":"مفك هاتف",
"Recherchez par nom de produit, attributs ou SKU":"ابحث باسم المنتج أو الخاصية أو الرمز",
"Recherchez par nom de pro":"ابحث عن منتج"
 };
 function tr(el){ if(!el)return; var t=(el.textContent||'').trim(); if(D[t]&&el.textContent.trim()!==D[t]) el.textContent=D[t]; }
 function run(){
  if(!/^\/ar(\/|$)/.test(location.pathname))return;
  document.documentElement.setAttribute('data-zmar','1');
  document.documentElement.lang='ar';
  tr(document.querySelector('.category-list__title'));
  document.querySelectorAll('.block-product-list__category').forEach(tr);
  document.querySelectorAll('.product-list-sorting__label').forEach(tr);
  document.querySelectorAll('.product-list-sorting__select option').forEach(function(o){var t=o.textContent.trim();if(D[t])o.textContent=D[t];});
  document.querySelectorAll('.product-list-item__button').forEach(tr);
  document.querySelectorAll('input[placeholder]').forEach(function(i){if(D[i.placeholder])i.placeholder=D[i.placeholder];});
  document.querySelectorAll('.product-list__total-count').forEach(function(p){
   var m=(p.textContent||'').match(/^(\d+)\s*produits?$/); if(m)p.textContent=m[1]+' منتج';
  });
  document.querySelectorAll('.zmf-gt').forEach(tr);
  document.querySelectorAll('.zmf-chips>a,.zmf-wrap>a').forEach(tr);
 }
 var t; function sched(){clearTimeout(t);t=setTimeout(run,150);}
 function start(){
  run();
  new MutationObserver(sched).observe(document.body,{childList:true,subtree:true});
  ['pushState','replaceState'].forEach(function(k){var o=history[k];history[k]=function(){var r=o.apply(this,arguments);sched();return r;};});
  addEventListener('popstate',sched);
 }
 if(document.body)start();else document.addEventListener('DOMContentLoaded',start);
})();
}catch(e){ if(window.console) console.warn("zm bundle: 07-zmar.js", e); }

/* ==== 08-logo-icone.js ==== */
try{
// source: Custom code Hostinger, snapshot 2026-11-30, element 8
(function(){
  var SRC="https://assets.zyrosite.com/cdn-cgi/image/format=auto,w=192,h=192,fit=crop,f=png/2iJwPSN8luLDyYDw/favicon-512-FQ4XqCXqzXS5U3EB.png";
  function apply(){
    var head=document.head; if(!head) return;
    var list=head.querySelectorAll('link[rel~="icon"]');
    var ok=false;
    for(var i=0;i<list.length;i++){
      var l=list[i];
      if((l.getAttribute("href")||"").indexOf("data:")===0){ l.parentNode.removeChild(l); }
      else if(l.getAttribute("href")===SRC){ ok=true; }
    }
    if(!ok){ var n=document.createElement("link"); n.rel="icon"; n.type="image/png"; n.setAttribute("href",SRC); head.appendChild(n); }
  }
  apply();
  document.addEventListener("DOMContentLoaded",apply);
  window.addEventListener("load",apply);
  try{ new MutationObserver(apply).observe(document.head||document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:["href"]}); }catch(e){}
  var n=0, t=setInterval(function(){ apply(); if(++n>40) clearInterval(t); },500);
})();
}catch(e){ if(window.console) console.warn("zm bundle: 08-logo-icone.js", e); }

/* ==== 09-rangees-desktop.js ==== */
try{
// source: Custom code Hostinger, snapshot 2026-11-30, element 9
(function(){
  if(window.innerWidth<921) return;
  var CSS=".section-title{padding:8px 0 !important;}.promo-track{width:150% !important;}@keyframes groupScroll{0%,46%{transform:translateX(0)}50%,96%{transform:translateX(-33.3333%)}100%{transform:translateX(0)}}.product-card{padding:0 6px !important;box-sizing:border-box !important;}.product-img{height:150px !important;display:flex !important;align-items:center !important;justify-content:center !important;background:#fff !important;overflow:hidden !important;}.product-img img{width:auto !important;height:auto !important;max-width:100% !important;max-height:100% !important;object-fit:contain !important;}.product-title{font-size:11px !important;line-height:1.3 !important;}";
  function apply(){
    var fr=document.getElementsByTagName("iframe");
    for(var i=0;i<fr.length;i++){
      try{
        var d=fr[i].contentDocument;
        if(!d||!d.head||!d.querySelector(".product-card")) continue;
        var s=d.getElementById("zmp-fix");
        if(!s){ s=d.createElement("style"); s.id="zmp-fix"; d.head.appendChild(s); }
        if(s.textContent!==CSS) s.textContent=CSS;
      }catch(e){}
    }
  }
  apply();
  document.addEventListener("DOMContentLoaded",apply);
  window.addEventListener("load",apply);
  var n=0,t=setInterval(function(){ apply(); if(++n>60) clearInterval(t); },500);
})();
}catch(e){ if(window.console) console.warn("zm bundle: 09-rangees-desktop.js", e); }

/* ==== 10-topbar-desktop.js ==== */
try{
// source: Custom code Hostinger, snapshot 2026-11-30, element 10
(function(){
  if(window.innerWidth<921) return;
  var CSS="html,body{height:auto !important;overflow:hidden !important}.top-bar{display:flex !important;flex-wrap:wrap !important;align-items:center !important;justify-content:center !important;gap:4px 20px !important;height:auto !important;min-height:0 !important;padding:4px 6px !important;}.top-bar .line{margin:0 !important;height:auto !important;white-space:nowrap !important;}.top-bar .actions-row{margin:0 !important;display:inline-flex !important;gap:10px !important;height:auto !important;}";
  function inner(f){ try{ var d=f.contentDocument; if(!d||!d.body) return;
    var s=d.getElementById("zmtop-fix");
    if(!s){ s=d.createElement("style"); s.id="zmtop-fix"; (d.head||d.documentElement).appendChild(s); }
    if(s.textContent!==CSS) s.textContent=CSS;
    var h=Math.ceil(d.body.getBoundingClientRect().height);
    if(h>20 && f.style.height!==h+"px"){ f.style.height=h+"px"; f.style.minHeight="0"; }
  }catch(e){} }
  function findInfo(){ var els=document.querySelectorAll(".layout-element");
    for(var i=0;i<els.length;i++){ var f=els[i].querySelector("iframe"); if(!f) continue;
      try{ var d=f.contentDocument; if(d&&d.querySelector(".top-bar")&&d.querySelector(".actions-row")) return els[i]; }catch(e){} }
    return null; }
  function collapse(a,b){ var bl=document.querySelector(".block-layout"); if(!bl) return;
    ["--grid-template-rows","--small-desktop-grid-template-rows"].forEach(function(n){
      var cur=bl.style.getPropertyValue(n); if(!cur) return;
      var tr=cur.match(/minmax\([^)]*\)|[^\s]+/g); if(!tr) return;
      for(var i=a-1;i<=b-2 && i<tr.length;i++){ if(i>=0) tr[i]="0px"; }
      bl.style.setProperty(n, tr.join(" "));
    }); }
  function run(){ var lay=document.querySelector(".block-header-layout-desktop"); if(!lay) return;
    var mv=document.querySelector("[data-zm-moved]");
    if(mv){ var mf=mv.querySelector("iframe"); if(mf) inner(mf); return; }
    var el=findInfo(); if(!el) return;
    var m=(el.getAttribute("style")||"").match(/--grid-row:(\d+)\/(\d+)/);
    var a=m?parseInt(m[1],10):1, b=m?parseInt(m[2],10):2;
    el.setAttribute("data-zm-moved","1");
    lay.appendChild(el);
    el.style.cssText="grid-column:2 !important;grid-row:1 !important;width:100% !important;height:auto !important;z-index:5;";
    var f=el.querySelector("iframe");
    if(f){ f.style.cssText="width:100% !important;height:auto !important;border:0;display:block;";
      f.addEventListener("load",function(){ setTimeout(function(){inner(f);},60); });
      setTimeout(function(){inner(f);},300); }
    collapse(a,b);
  }
  run();
  document.addEventListener("DOMContentLoaded",run);
  window.addEventListener("load",run);
  var n=0,t=setInterval(function(){ run(); if(++n>60) clearInterval(t); },500);
})();
}catch(e){ if(window.console) console.warn("zm bundle: 10-topbar-desktop.js", e); }

/* ==== 11-placeholder.js ==== */
try{
// source: Custom code Hostinger, snapshot 2026-11-30, element 11
(function(){
  var PH="input::placeholder{color:#111 !important;opacity:1 !important}input::-webkit-input-placeholder{color:#111 !important;opacity:1 !important}input{color:#111 !important}";
  function order(){
    var mob = window.innerWidth < 921;
    var bls = document.querySelectorAll(".block-layout");
    for(var b=0;b<bls.length;b++){
      var st=bls[b].getAttribute("style")||"";
      if(st.indexOf("36.60% 26.80%")===-1) continue;
      var ch=bls[b].children;
      for(var i=0;i<ch.length;i++){
        var e=ch[i];
        if(!e.classList || !e.classList.contains("layout-element")) continue;
        var s=e.getAttribute("style")||"";
        var m=s.match(mob?/--m-grid-row:\s*(\d+)/:/(?:^|;)\s*--grid-row:\s*(\d+)/);
        var o=m?m[1]:"999";
        if(e.style.order!==o) e.style.order=o;
      }
    }
  }
  function ph(){
    var fr=document.getElementsByTagName("iframe");
    for(var i=0;i<fr.length;i++){
      try{ var d=fr[i].contentDocument; if(!d||!d.head||!d.querySelector("input")) continue;
        var s=d.getElementById("zms-ph");
        if(!s){ s=d.createElement("style"); s.id="zms-ph"; d.head.appendChild(s); }
        if(s.textContent!==PH) s.textContent=PH;
      }catch(e){}
    }
  }
  function run(){ order(); ph(); }
  run();
  document.addEventListener("DOMContentLoaded",run);
  window.addEventListener("load",run);
  window.addEventListener("resize",order);
  var n=0,t=setInterval(function(){ run(); if(++n>60) clearInterval(t); },500);
})();
}catch(e){ if(window.console) console.warn("zm bundle: 11-placeholder.js", e); }

/* ==== 12-topbar.js ==== */
try{
// source: Custom code Hostinger, snapshot 2026-11-30, element 12
(function(){
  var TOP=".top-bar{flex-wrap:nowrap !important;justify-content:center !important;gap:0 22px !important;}.top-bar .line{font-size:16px !important;font-weight:700 !important;}.top-bar .line:nth-of-type(3){display:none !important;}";
  var TRUST=".zmt{grid-template-columns:repeat(4,minmax(0,1fr)) !important;gap:12px !important;max-width:1450px !important;margin:0 auto 18px !important;}.zmt-i{padding:12px 14px !important;border-radius:12px !important;align-items:center !important;}.zmt-ic{font-size:22px !important;}.zmt-t{font-size:15px !important;font-weight:800 !important;}.zmt-a{font-size:12.5px !important;}@media (max-width:760px){.zmt{grid-template-columns:1fr 1fr !important;}}@media (max-width:460px){.zmt{grid-template-columns:1fr !important;}}";
  function put(d,id,css){ try{ if(!d||!d.head) return; var s=d.getElementById(id);
    if(!s){ s=d.createElement("style"); s.id=id; d.head.appendChild(s); }
    if(s.textContent!==css) s.textContent=css; }catch(e){} }
  function acts(){
    if(window.innerWidth<921) return;
    var lay=document.querySelector(".block-header-layout-desktop"); if(!lay) return;
    if(lay.querySelector(".zm-act")) return;
    var el=document.querySelector("[data-zm-moved]"); if(!el) return;
    var fr=el.querySelector("iframe"); if(!fr) return;
    try{ var d=fr.contentDocument; if(!d) return;
      var ar=d.querySelector(".actions-row"); if(!ar) return;
      var as=ar.querySelectorAll("a");
      for(var i=0;i<as.length;i++){ var n=document.importNode(as[i],true); n.className="zm-act"; lay.appendChild(n); }
      ar.parentNode.removeChild(ar);
      put(d,"zmtop-fix2",TOP);
      var h=Math.ceil(d.body.getBoundingClientRect().height); if(h>10) fr.style.height=h+"px";
    }catch(e){}
  }
  function trust(){
    var fr=document.getElementsByTagName("iframe");
    for(var i=0;i<fr.length;i++){ try{ var d=fr[i].contentDocument;
      if(d && d.querySelector(".zmt")) put(d,"zmt-big",TRUST);
      if(d && d.querySelector(".zh-stage") && window.innerWidth>=921) put(d,"zm-hero-big",".zh{height:clamp(176px,23.5vw,400px) !important;}.zh-h{font-size:clamp(20px,3.6vw,50px) !important;}.zh-art{width:clamp(90px,19vw,300px) !important;}.zh-p{font-size:clamp(10px,1.35vw,18px) !important;}"); }catch(e){} }
  }
  function run(){ acts(); trust(); }
  run();
  document.addEventListener("DOMContentLoaded",run);
  window.addEventListener("load",run);
  var n=0,t=setInterval(function(){ run(); if(++n>60) clearInterval(t); },500);
})();
}catch(e){ if(window.console) console.warn("zm bundle: 12-topbar.js", e); }

/* ==== 13-marques-logos.js ==== */
try{
// source: Custom code Hostinger, snapshot 2026-11-30, element 13
(function(){
  var L=[["astry","UklGRvYEAABXRUJQVlA4IOoEAABwGgCdASqCAEQAPnk0lkkkoqIhKVO7AJAPCWkcAAIIAro/6b0XHeb2jziX2M++fltyP7VX+U/n/7RcHMAD6u/6P8wPM91Gu5foQ/pn+14zegB/LP6n5/X+l5dPyr/Hf+X3C/5p/YPSw9nfoZm8lt7aOpyPM+AaOH48sf7/oouAr8rTCjUIeDwCLo4R2PfLJMBT3B33JpqhAwKSJDIbJcbWNicQlQydMapX8g1N4yW/8dxcmejvqg0kxtbSfArTu5KKCAWORRZOY+tmdEs3ppZUrlggPJrI81OR5qTgAP77tpw6NPx+YOTOiAhvwEPiphp2OhH575eqmghNFt8MPZNqizWYQlcUYj0q/A2rhK3EORGBtOYty54xX/C+MbFClMfF2w/sAI2vvMADTVnJbzC/lpzC/3/7HBjYaRHetm4s5PbaUbqumAI2JVxpJ1riFpOmSu3oij+sgKZ6O8W5FwjUn7xYFnnFdl6dHV1qen4toQB14rsrJW2nhYpgk257Ar8sb+WoB+Nyvf3LyenXpeOm/AUndaLu9yeX/am9KUlDZPGQR7FawLAkgI2ZadtR/SvSQN7UmiP6Vmyqp/UmN16Z3rFsvq5MKPBXRPbTFeV9XgLLa9M0DKKz/1HBvVYJE2muRB3cwQ6Wa+u4aiM68jWbUrkengIf8SGssHoIMQ4+TyDOHLUXQz8unHiR75wcY1OZ4vwOJQNDfA7nolN7Mron91aZ47U4H+8M2U3V55phdm33rlhS786c77N26XIiG/J+9gGF09DxvG7K9l3AsaziE6zyxOzq3gq0B9VPX8skA5AK7qBCUaGPfBtXS78eM+Ji1e4Jv0iYb5iCgDpmskJjf87imGw/1lEZ0V/eCptCR44/DW9PLgp3XvoF+9TdjL33CwaXkhgp/5xPyYrP67IZMhnxciNQVPTCh3BLVMm2eKno31IseHAKc02F4ToAVZddsZG0o/vx+RJJPceTQfPbaYvalnMsHtJDkySmbxOFfm6lOoC5Aru6+hOYmvKgXbQqlKs6pL2KF5y/8qojJJPYzufVbHj3A8AwrzkfWB3+xPmgpskeWQ2uLlJ3mBvirnRiDYdbyabXM3PXCcwOgaTrjeG0fvBActhCRiTMC7ydNlHSXgPxea0J//Fbnf9pFjNB+ANLCxWtDbVD749IuyAYGf9iJW84M/iHohYj+xr/E7+cB9/yXt3v8kK/g31qO07fjcNe1483ANB6o/R/y848ZBMQoFTacJvZP9xPOTw3swsDXjEhfbVim3MDS6Y3O/3MEocymLID1RJOEcOS3JqXs4OBJpMoONOp6YdFr4T2kdygDGzoYEmZyfE329dUv3qNh4yDLbksbhWkjdHjMZml/ylLHAjt+P/lVEZJL9XcInWa0RtHemINuWxfgBK2qfDZjgwOqJUYXIL48jKeKbzqxdxDCGh8R8CV3m+J89yszYgZHOyPdgpdsppfqU7HD9Kmhd2dhTqt8pIMHyGy5kTAsF+iFPrO7C3C6YVGJR3zzHhR5Jotq3vrtVyqqkI6BheQ8qz2wFP5ZT905GTJzmn7lC6OIec1STJRYZaX6ueeYuXCRK24rsKhy6NNtx5wfAYXmD4BPmQET0MlAdFjKd0JmEU6O027rMIx5Mw6vY0H/KOQ48ukeTslyA2fUQfLAqak7VdAfAsAAAAA"],["bcr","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"],["tactix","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"],["slr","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"],["quipado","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"],["ingco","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"],["smtop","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"],["costa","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"],["topfine","UklGRtYCAABXRUJQVlA4IMoCAAAQDgCdASqCAEAAPnk8m0mkoyKhJHM5CJAPCWMAlQP4BqsnQPlAwzqV/PLc4B1gHoAdJ1Lh6kD5Z/6TRY+MGMK5/NQf9ZxeTIi2UmwjkXOGZUMrhQTBHX7QzbLs9bG7clescLBnNBUv6d/WIBM2Gfe8XgOArsj7OhAAAP72vgf0JN1K6l9tL9G7otoFfCkFEDFBw/kP0L+JjNaLZr3Jm/y0qPmYFFU3WqP1/7Ech7S4vocyb/jF/908HmWyX+Ut4dDv1/Pr6Nn38p7WJODld2CSFFXwbKLfPAqlggnAItfpM6sjDyPatnb1vhz4f26rDKvhOpNaxfDanW9oyut7Q/hf/0pIYrv8j8cv+Tuf+LeeFgSbDtF73Oe/F4X880S1ZdoAgIqdcIP+iSkiN/Xr0rmiXxB+dNcgGi378Mm8bftrrOOd9ox/8lj02/rnVpTVi92//3/+u+bIy2Xh11PkH7N+gPitfwUoWvyv0W3FsShfkvXMtpJFNi0bLakbnP7Rt+8uTpJqbva/4iWE59et5Tvym8WqTISNIrWgJlyrMtJsGFOdkgsXf6Z1ME+uGQIbrwSM5O09s8XzG+eB5YSIRpbjPgn+9uTxpuIc096V5/h0XM1hXzaj9/wnuv+ltAUMU//MyXG6a33CbuKltFqSdJp/637FlGmaVIGWctP6X//mLNntR8CYT2NrsT9SGQI3pINbMx79Xx2ugrugPfnjYXtrQCWmO5qTKhZer9+Wm5XMyIUZZ/s1M9GwYG6nFZz1D5c+ETNXRGpxTZzS9/ux6zFuX//Aih9ZJzojnhigHq/Lc1xHLl94xqajsnhe+P8LUttue0WFou9fXfRBCrlASHwOI3388tCHYVye5D0qlhDBURI+ytQS4CQ32ZP/ZvnD4z0F+HFHsa0zFLat7a5KAPxElmEflvK8J3OIXQwvYViMLL+1n2jTrgAAAAA="],["arenes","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"],["honestpro","UklGRtQLAABXRUJQVlA4IMgLAADwMACdASp9AIIAPnkylUckoqIhKBjtwJAPCWwAyu3Ofr35Vd4Zozun88/cH+de+PWH7h+NOUNPx24fqvuv+Z/+D9TP3Ve4B+sPnYep3zAfzj+2f8n/T+8J/qvU3/d/8j7AH8w/vXWXegN+vPpiftL8If7Yfs17Sn/X1nrzd2T/5zpRPU2bbmPtG+oD6bhz4AX47/Ld4DAB9a++C1IL0T/ccdB5R7AH5u9BXQc9Nf+n3Eel4iMbc4FbP/sqzonlPm/Ul6vQsQvN6v2B9ifoPj9QW054+DoMQHTI8xgmVPF7e4Mw9S/S5uEgTgoGstF/G9BP2h3I6fu6eqblZE0PmfHGdWNRYrZLATj0pYwEbaBUr/0WPSUAu4rl+pkzLfH0VQWkP93yE/H3SFMIgzZVXu8GpUQYInbJCBrjpQEdtyjWlVfkfXRfCdFRFDyf5Oeikpwab3L0a1tOmWFm6/as7/kc1imiDTXZ6RmxqLNSZV9dpxK88JLbUJtlQNEn0iLG68fmX/9f2Xie86eGtZ/5gpjAAP74QaU2z6+tdjYb5QW84yeXHvLcRPOr52Qt00X7Xcs3EUM0bw75n+RYwDwiWzUYByA3R4IuFLP1Fx+nNoTMTT/cdI6d9LoP1iqx+hceh8ZhMeI0hCTRtli19qiQ3hYou/v9JfIerqMFRzLkpReLVybKf9CT2ugQnGVR3IoFkMkPJjUpNz0hO3gG5xfUgBriuDW99GuGijOBJi5ndPh1xYL0IUU5cphLeAk/AJM2G8yoVmig0+g9QNGGRR7juxT5h3yJRhnCq6aeBROLQuPwRWvDc4WSv5xSiCVbwuSmpd3KwbqT/aHGNOSU5vLG8DdrGt8Kc4NlLC8ftmyyKhXNIQIAjAU9aGucBt0H19AZck//+5PqAYUxLsjYc/OqkCajZlgIGqlMGo89Sk/MrqdB6FZOxvyTVuXbTNEXT25J5GR43yIS+Yx0qKwtCZ19wP0HaLz4bPaOLWxakbZCX7dl2Gp5hHUF5XRS8DXzfZaGqy1pkKl+gJeFJ/u5m2DmRj4s7JL7J3YdLhL2lmQvqCSZ/ZZaPyBQLEda17YnezzNzVqd+0mbFiZgxr2yz81b9msI9aBpSHAgPlTz+1ok/bi7/HRA3gIOTaHQu1Mg7KaRr+Zfr1Xho1+HRxO7OTKF6QZdu+PHBoxFR7YrS+hyk98bQIFuI1i/OqCz51DDFhfSYpJPyUJrKC6riOOHzgFfq0/U2i2z0emrNbBvhPQJxUX8CjQTdm3pZePMDP+uGFWP8aj+XY2iIPS+Ohbqz06rjRKqZvKeWPjyNZNz5eX7oJrfjLUokdeFI+YPr21VWWJ/goejlPIcH3s3Oed/Ebpz4z7cAsqdAxyglFi1WznUpvJwJiOswajBZQOttJO2lUlT21L3i0CITtIu8Pe6Oj4mQHuQRfvm169ycf1B4aArtul1cPBo4lFz9Aq89X5/vfZ5PZJmYVvEhsIlbDlYy0r0I/hUNHOfwmyKlB0RRx2h26vokTMCwA4aujEXs0VEC9I5mg4/kWuRcc8dOziC5y1Du8F8cpA2ypEsNRC/9GnBnTjsPVKHJvNckvtvVlPtEGT2+MkZNkKrGePCYck0qXShgNi/PiEqL9inN761OqtpxbRcMldDBnTT0v/AFH3Y54Mt71XPrMVHaDtQiQCCDS1edN/OMOB8/xPZGM8llxtcLeeTBpCTE8/3I8MUP+72pkax/KpvGw9yKAFBRjewYFmMf5mWMP9ghZjyUnbTt9g2tjjXezyHg3eljjlDmaZmXNwzE8SOu7/ckPIZpg9LxJVi8/++YxFHgux+j1s2gn+MBzaALF+95etvWUgJgpSK9P8mHgAy+i08fEbGbZcYwkLYIM+A5ePpNFbAHuhbaQs8FXReNttoxvY81CfYOoPeP6E0p54ZcgpWw/4sLwPs2OZiqsWrXykbbbONGsEncd3PNm8OF/+2NNpB9jk1P2kCYXh92dy1pPBGSgppn+TchVfI3YjXNhLfEeF0/EvtW6vgrOy7Xo3+i9tkAklnOZOHeGTjVXHcHxM+6nLSSfONBupZNN8ZV+VejqNArnKpYV/IOo5IYl2ClrC4gRxrvW+TQqv4Z/nrujx3oKdM8k60eYogX+b9cBNc0VQ+Ks/uWGvSiwcsuddPsV2RYstCsX9bfQM3E6p20fOUTb9AUmSu25//HB/4zIUoR3KD5kwpdx/LTVRBBpDjIM/UTHa76UJu6E5v6foxdwOGkfxJFkHuuuH3ZB4PeS0vs9IWhRSaJDMAGwpkGjhMPXlLKY7pKDmAQleqZneMUcIxZe7yXhOyDbBgJ2/lhPaMQ8n2M6HY3RNnnvaAJzFfN3XnoZIpOR9N/15bx5MH7grOHgaf7FJOmKl943cRpi2ekAzHf3gvI+S53ZPq0NmOvMXcbGzAWV1gJUB+7DYI6FuYg4YzZZ1447Dzo1eIg1Vr6J+KDgfo8X8Cx8TWLSdBzwUi8LFVpV5GjQl82wsI3PTCeFqEaviinzmWgW9byu0v5p4XVqZPJ9hSoH0TFs6dp3BAUi9b5FomaW8+4IG1vJcazvc5h4OdNLNf3sd/J70Wr7ytONU6sgAlbfnMNPeSoG0yYQaO/LYtskvKC3NHz7CsnZ8dkgNJSs9fN0MPXTu+cVA4RDHqPe0awHDnaLtpuJUlHbXIaqhj8QrdF9wj3y8ZzewaxfLb5o5lvMKLhZv0TrI+HAkNutuvDC7PsC/sKwD5+FVVjKv+DSfS6/2SeP3C0t8afhkuBATfCmnBFX0NE4z9NjtvMKuzOT7+rzZAT9+c8RXEVDr3MoPpjnXqMvzM8u2c9/ARlc/zlkbKESyJ/ZqX92ZXxpjmgXCEGANRX1Vf4l7Vl3vB+Yn8zERZveJOzg/YZcN+4O/QnSVIx5P87Tb0ucrzeqSYwKYdY3ZwZNRguBi5V5lP9KWz+ogWwVLX6pHZLW0IjgrX25NkTB4WxwNhP52LTKpS31rxUZTnbczG2NWS+T5h8V0v4AmWi7rz/Wc+fnCZkDelB/u/fVDkGCoBXRn9JDcto17/5RbIlUyGNUyTmyPvKiqdkwYBPNz8on/m4zJAWzq1+flOMlLZQKtjfiCejfL9cCqCCzMfT+wXc6cwb1yEf2tCmP3ld5tRJH0yGusXAwoXRSZ8driBodEFj01/goed85vi9xcaHSTp+R3iQ/SnE1MGPn0j6hRTLtZ9fSsu3vv/9dhsQzw+CZzK+t3NwNDkyb/+IcH9Ma7SwNrIcFxD3pT9D5gsvI84uwOJGtLBt4vTp6x3m5AWC/CJZj1zIJXHl24Ym1f4vHma2uUhQhqJV9+N6BP2LbREaaPHqBzpB0xaAc/fpBcgrS3Vh0P/BKGkIrVXR1NWNeBAxL1upKejlecDAMG7sILH4AD9jcNmZvXWcyZSofdvhsYhP97dDEMtSMOlUpllImoR2hh2otmmxqE4nuDCxml49XLKazqOsGydTq+weKVEa3Aj9IoGXb24xUpw5dsUf8s7F/wHnUtbHaCie8sNO07UMEbgdAXa7CAXAr5NWmXPBc8SPMEroXEaDSIXfphOK/eHZo1EglQfjmexcUZ4aAc8iIrVkeIrgKuF0K2pIFiKgMGhjf2BqJWZzecl8+tTurQr8j2Jad+CNPyCYYwaZpMHy05ryAlNzI/equQ+lnO24oRmMnCjgUxJS9VBujEngskj9CdszBVmC5VzH/TWVD5uqokYWiJI7efdbc0Refl8JWfG2HMPS43FrHqR69Yl7m3I3cJn948ND+IQKlulLY2XYgdN37Bk/WQvegSuYPZdKn+rAhu/gubGk+ME3/MavZ0UmTqDhwVXGsCbrMpO6VHFgLdfKKFde4ARPOKGKs1VcRe3jXQrazeC7e4o86PtWEY1SL/oF2b2jwu5GGRzPBH52WL+5wJDWGfjpMtJuh7ekakxMi4OJSs8+s9G3nlDbObHBNwIl9hlb1+vGl//q/+y5tzwWLVGZAAAAAAAEUucWdeCpqo+oF9yjUOmqi1G6PKuAAAA"],["hk","UklGRsYFAABXRUJQVlA4ILoFAADQIACdASqCAEkAPnk6mEikoyKhJbQLcJAPCWIA1qAAf0/EccTwP3r5Vkuna9ji9QH5c9CL+5/Zf3APMN+rX7Ae9l/TfUr/kfUN/r3+V6yf0APLS9lT9vP2j9oXNS/671dPxp6IJIp+GfyfD7tH/1/fhcX8GL53/juMjSWTPvHv+X/5j/x+4Z/Lf61/y1knrXxllIZAVU9J4sQkTyHZzP8fYTi7TdrtJ7NIQ8JtLOaiCu85vPFII4yu1jqYie3kFhPJnDfiKu7S0vV5Ju+GHpw+y/+u//9RQX3sSLa3IFpwf9d6JkavYQbCrwobHYQHGJSSTH6CmQjv9plvySMBO6AnX4WR+Mh9ReQVD+egVkeAAP782OAIp1sspeXavRMhpFLwcqLcrfZ07LDU+fCnEso4vTTsM3sEAz9yfJVK3ijSDbxM/YxWycKJt8q/dzIj/aMDgAjOoCE9Yy4sWszByKDrxs5HrFxdYUjXjTbilIM836SIw+VKiYK6yc9r1/YRWhptKXmGv9MZpd+3LOJW+c3NgVsG9Om/dX/T+thPi79ET3hWm3NAvIekMlqgkd95OQbEtaxu0iJ9jAnEv2Oj/0o5mWOmS1LmAf88ztUdhb85Dv8PD/8rkf6c2a6/3vMEz0xMynsHXdFukRttOxyXQDLAc2fMrjLTL/yXvO4zPa/Vve3AddhxTitMTG9l6LfPwP9FWVAaFnF3X8t9XIHO2lR3TJtqYq6zwidCHZOEpwBd6B3j9y3Wjk2cU5603J7JJzY1xin/iuSfMHN3wMjy+JeP4RYe0sNJ1UbrEITClnfqSNHXm4qCUFwFw32LSvM3fxCOC2SD9jttpuArpjjyxNOaOLdg1MuQIrJoaxP8CnAZFVezznZ7XE6/JIyaiwQsAY3emdFSs1+j7uVoF7zyBN3IFIDnNtpphxwLc3q3h/I0pAlQv9QIKl76RCX4AN2i6v9oUcUqGVDcZ/+GUgrieaRFzLbnyDL31AZ2ZBDf1QM4iN/V/ESW45xJEDjYHlUUgFcwiqJqNHIQLiL7Zum2iaeVAl0v0UNvbQk5rpRt3DPClZij/8IzhixlYw6xQYglJ8zmQ+8bEI44+cjNPhAeGByMy60XkhccuY59XCit0yRDpn8312EBisVq87c2YJ/NU57IcHqVONmI0h5hvBJegavUla69UMz4tmeoe8W/knMy8BZNzXIJEqvpl7Z+Ne6vdhd7yRBLpNzyUW3nSOOSLQu5EFWBnqbKVNzDgBMp5s71q4C+NVOL/QhYdoP28y6udjVNPfbPvgtvGZ3rug5WggANsO4ZqP/k4rOBcSwOyMFv/vJlz/5ERGG42CFyeHbAW9XtJUwPznEik2i0X9QGe+0GkOvnFrAfF8jWWrgVj+nVsX2JYBe5VHs1lX70PK3tGfqKYgeo7+jI+AvUkO+rlqQlES982ZaT5iu3elPEbLkvLHLoWB4f04hJckTfzLR5QPaX9rCoKp2e4nTbPs9Z4tHkR+GaUVoT9eGAm7O6lxuxSI10v7aaOJTgdr+04qa3U45WuGGY73Y8C1T4Lw+c1QoOCJ0y57XoG9+XqWja6OLT8C8j//kWncfS081tMMtUzUp+dfZNUBOdUVePhbOJMRiatxrH3QSupGQlhFPOmVSBrZwBC6ZIu0i+/U+TsNAYNPyDFOPRXa3iObBAdwagej+Eyz6EniChwyAsfpP/DXkuEy+1ig7sSyUhoKkqirwX/fte4TA66zSV/cPj0kJOCfQwMI968/Bdue64nvf8Rhk9H4xUQo+ynd4BQUa5Z1kVeLyxCSIJiqwT/gyG2Tyf+dQHeOV+1nUJ0WcEPgQ91/dTCjaLWJ5VppuQzl2TVRFKY2vCg/xJFKSVeh2QP5Aqe8hbxGHpjw62MSfoCkTSImwcv9o8WsxjGOCoJSpvIz39wW8uRi1gq8hbmFC8AxKejvmvD3CdmmVMKgAAAA=="],["zhwei","UklGRqQEAABXRUJQVlA4IJgEAABQGgCdASqCAF0APnk8mkkko6KhJpRo8JAPCWQA1awuePfkz+Kvy21j+g/gzk+i3emXsT/F/qfUA/HP+k9wD9POlh5hf259aL0PfrJ7AH7bdYd6AHln+yN/Zf+R+0/tSXhh3/hgdiqYEqnmm+W3ouCBg5MxQMHI+dmRBhErd6naw0lrJCa0wCWp64Sz91t4iA085by13t3erzTyLTzqZXVnlOwuMpyItKEeep7sgD0l4tY82MKhyDg2gjYp+TOkMpo/ldqrvWC+bG/Z9/O4flengIRJjNwgYOSkcAAA/q4X//bf8slzzPd//98kewvlX4DHMgAjFwy2YE2efLd5MMmOZvvAJv0kj+Zu0Rex1Q7ilqUFu1hF3bWAGAbKJy+Lp5RwjPZJXNsfKkrpzZuUj+l9pVoPCYblaGTauHTn8piciODn5H+SolfzhIoOhN2sqYoWyLhjEOxKuX7TV3UTEmiJxX+i645NopV8ioi8uGjUnW9jvkVyQZH5OlDSFChCocXwnkZ260zfBUtDV6U9Ct7NyBp2tH+IPWAEiZ7wrnB3K9XHAsMBJJibHG3kxG3FCd60tDbc95j4zECDDB13ZWVp05w/hWJSkIjL2WJRRkWDMWXI9+38kbbCe1wtjXKIilLzZ2FtHVRFHuanVmAWjUF33z92bnzyfx1JAI3NK+mvqrGcBG0u+Y8ORBxnlNkdEBkwt9uO8+vi/ZY91LpIjOTOkQ4WvB8tbbQ2f7vdriAHWfsec6np8rKqrj6Jn8mo6gf7ErJBZ4nJWttgiZMxEQpQFqgcEOm5M2nxGGY/MkJkJdlgCqLyHOd/BTBtoGAWj4/jAxsiviVNKFXaHD0cuGYrn5BvaNdBC3goQC/OyUx9yBdwZuv+Kz0zIP03vUZwWAGkxvUNUV/UMSKfdzlUCZZ+9LwyDW6/FblFGvwWGAQO/kmWWU3aDrdTEwhqnuXx61BQOOm7iAkNbLzEkX1RK9jFLHK8DgelAxPY4zKiId5UIwAYm5xf5qgf2uAd997cuxjPx5rSl9cu7u8Rt2mITuQ3yt/EiVSCA1JbZk87rab43edjgq+Cf8i0fVgW9p4EVk17OL9IhVzvmK2oljgI079cMeN3Fe7Hdz5yMNnQcFdzH45rRD2pMgjSX6GmOMumi4g75iFGGzGtVCSOu2bWL6i/KhdxXjW/r/yeoJSkcwVSm1fQXd/mn5J32T8ClPuQMw0h2RT9HduxO05ja9n6E+0DfETShZ9gtKGX7IqmXNN/iRFzBV4Mk+Pw9zQPzOqxLbhcbpraCj5iLoxAmHPfFgjLmiOw3Qx9pCnpY7ZS56j65pt9gL59/CJU9phH9odkggyZLRZRcRzU341aH/nkD7ktFOgqlno4IlZz6Ym/vzuJ2waKzfoBkHv7QewoLYGGLTW30UGCck/19fQorHc3rdzWcoXAQixObTk8CQlqWPEtMnqH14U5AvHn1ddzzAiJf8EYKDceJ9gVqGVxtWYwNqyHdjxicx5wd6TfTclvhO+ulsTgLvHxzeGc37BIF4Z7d+pXTeJPlnjw5+s3YtIZOVyPLt8QAAAAAAA="]];
  var CSS=".logo-track{width:max-content !important;animation:zmBrand 48s linear infinite !important;}@keyframes zmBrand{from{transform:translateX(0)}to{transform:translateX(-50%)}}.logo-item{flex:0 0 auto !important;width:auto !important;min-width:0 !important;padding:0 10px !important;}.logo-circle{width:120px !important;height:120px !important;}.logo-circle img{width:84% !important;height:84% !important;object-fit:contain !important;}.logo-wrapper{overflow:hidden !important;}@media (max-width:760px){.logo-circle{width:74px !important;height:74px !important;}.logo-item{padding:0 7px !important;}}";
  function put(d,id,css){ try{ if(!d||!d.head) return; var s=d.getElementById(id);
    if(!s){ s=d.createElement('style'); s.id=id; d.head.appendChild(s); }
    if(s.textContent!==css) s.textContent=css; }catch(e){} }
  function brands(){
    var fr=document.getElementsByTagName('iframe');
    for(var i=0;i<fr.length;i++){
      try{
        var d=fr[i].contentDocument; if(!d) continue;
        var tr=d.querySelector('.logo-track'); if(!tr) continue;
        put(d,'zm-brands',CSS);
        if(tr.getAttribute('data-zmb')==='1') continue;
        var items=[].slice.call(tr.querySelectorAll('.logo-item'));
        if(!items.length) continue;
        var seen={}, html='';
        for(var k=0;k<items.length;k++){
          var im=items[k].querySelector('img'); if(!im) continue;
          var key=(im.getAttribute('src')||im.getAttribute('data-src')||'').slice(-44);
          if(seen[key]) continue; seen[key]=1;
          html+=items[k].outerHTML;
        }
        for(var j=0;j<L.length;j++){
          html+='<div class="logo-item"><div class="logo-circle"><img alt="'+L[j][0]+'" src="data:image/webp;base64,'+L[j][1]+'"></div></div>';
        }
        tr.innerHTML = html + html;
        var ii=tr.querySelectorAll('img'); for(var q=0;q<ii.length;q++){ ii[q].style.setProperty('opacity','1','important'); }
        tr.setAttribute('data-zmb','1');
      }catch(e){}
    }
  }
  brands();
  document.addEventListener('DOMContentLoaded',brands);
  window.addEventListener('load',brands);
  var n=0,t=setInterval(function(){ brands(); if(++n>60) clearInterval(t); },500);
})();
}catch(e){ if(window.console) console.warn("zm bundle: 13-marques-logos.js", e); }

/* ==== 14-zmdlv.js ==== */
try{
// source: Custom code Hostinger, snapshot 2026-11-30, element 14
(function(){
  if(window.__zmDlv) return; window.__zmDlv=1;
  var D=[[1,"Adrar","أدرار",1400,1080],[2,"Chlef","الشلف",850,580],[3,"Laghouat","الأغواط",950,680],[4,"Oum El Bouaghi","أم البواقي",850,580],[5,"Batna","باتنة",850,580],[6,"Béjaïa","بجاية",850,580],[7,"Biskra","بسكرة",950,680],[8,"Béchar","بشار",1000,730],[9,"Blida","البليدة",800,580],[10,"Bouira","البويرة",850,580],[11,"Tamanrasset","تمنراست",1700,1280],[12,"Tébessa","تبسة",900,580],[13,"Tlemcen","تلمسان",750,580],[14,"Tiaret","تيارت",800,580],[15,"Tizi Ouzou","تيزي وزو",850,580],[16,"Alger","الجزائر",650,480],[17,"Djelfa","الجلفة",950,680],[18,"Jijel","جيجل",850,580],[19,"Sétif","سطيف",850,580],[20,"Saïda","سعيدة",750,580],[21,"Skikda","سكيكدة",850,580],[22,"Sidi Bel Abbès","سيدي بلعباس",750,580],[23,"Annaba","عنابة",850,580],[24,"Guelma","قالمة",850,580],[25,"Constantine","قسنطينة",850,580],[26,"Médéa","المدية",800,580],[27,"Mostaganem","مستغانم",700,530],[28,"M'Sila","المسيلة",900,680],[29,"Mascara","معسكر",750,580],[30,"Ouargla","ورقلة",1000,730],[31,"Oran","وهران",750,580],[32,"El Bayadh","البيض",1200,780],[34,"Bordj Bou Arreridj","برج بوعريريج",850,580],[35,"Boumerdès","بومرداس",800,580],[36,"El Tarf","الطارف",900,580],[38,"Tissemsilt","تيسمسيلت",850,580],[39,"El Oued","الوادي",1000,730],[40,"Khenchela","خنشلة",850,580],[41,"Souk Ahras","سوق أهراس",850,580],[42,"Tipaza","تيبازة",850,580],[43,"Mila","ميلة",850,580],[44,"Aïn Defla","عين الدفلى",800,580],[45,"Naâma","النعامة",1000,680],[46,"Aïn Témouchent","عين تموشنت",500,430],[47,"Ghardaïa","غرداية",950,680],[48,"Relizane","غليزان",800,580],[49,"Timimoun","تيميمون",1400,1080],[51,"Ouled Djellal","أولاد جلال",1000,680],[52,"Béni Abbès","بني عباس",1200,1080],[53,"In Salah","عين صالح",1700,1280],[54,"In Guezzam","عين قزام",1700,0],[55,"Touggourt","تقرت",1000,730],[57,"El M'Ghair","المغير",1000,0],[58,"El Meniaa","المنيعة",1000,730]];
  window.zmRates=D; /* [numero, francais, arabe, domicile, bureau] : lu aussi par 40-zmfaq */
  var CSS="#zmdlv-btn{cursor:pointer}\n#zmdlv{position:absolute;z-index:2147483000;background:#fff;border:2px solid #FF9900;border-radius:14px;\nbox-shadow:0 18px 50px rgba(0,0,0,.28);display:none;overflow:hidden;font-family:Tahoma,Arial,sans-serif;width:680px;max-width:94vw}\n#zmdlv.on{display:block}\n#zmdlv .zd-hd{background:#141414;color:#fff;padding:12px 16px;display:flex;align-items:center;gap:10px;flex-wrap:wrap}\n#zmdlv .zd-lg{background:#FFC400;color:#141414;font-weight:900;font-size:13px;padding:4px 10px;border-radius:6px;letter-spacing:.5px}\n#zmdlv .zd-t{font-weight:800;font-size:14px}\n#zmdlv .zd-s{font-size:12px;color:#c9c9c9;margin-inline-start:auto}\n#zmdlv .zd-srch{padding:10px 14px;border-bottom:1px solid #eee}\n#zmdlv .zd-srch input{width:100%;box-sizing:border-box;padding:9px 12px;border:1.5px solid #e4e4e4;border-radius:9px;font-size:14px;outline:none;color:#111}\n#zmdlv .zd-srch input:focus{border-color:#FF9900}\n#zmdlv .zd-sc{max-height:56vh;overflow:auto}\n#zmdlv table{width:100%;border-collapse:collapse;font-size:13.5px}\n#zmdlv thead th{position:sticky;top:0;background:#fff7ec;color:#7a4a00;font-weight:800;font-size:12.5px;\npadding:9px 14px;text-align:start;border-bottom:1px solid #ffe2bd;white-space:nowrap}\n#zmdlv tbody td{padding:9px 14px;border-bottom:1px solid #f3f3f3;color:#222}\n#zmdlv tbody tr:nth-child(even){background:#fcfcfc}\n#zmdlv tbody tr:hover{background:#fff6e8}\n#zmdlv .zd-w{font-weight:700;white-space:nowrap}\n#zmdlv .zd-n{color:#111;font-size:12.5px;margin-inline-end:8px;font-weight:800;display:inline-block;min-width:22px}\n#zmdlv .zd-p{font-weight:800;color:#FF9900;white-space:nowrap}\n#zmdlv .zd-p,#zmdlv .zd-p2{direction:ltr;unicode-bidi:isolate}#zmdlv.rtl .zd-p,#zmdlv.rtl .zd-p2,#zmdlv.rtl .zd-na{text-align:right}\n#zmdlv .zd-p2{font-weight:800;color:#222;white-space:nowrap}\n#zmdlv .zd-na{color:#bbb;font-weight:600}\n#zmdlv .zd-ft{padding:10px 14px;background:#fff5f5;border-top:1px solid #ffd9d9;font-size:12px;color:#d10000;font-weight:700;line-height:1.55}\n#zmdlv.rtl{direction:rtl}\n@media (max-width:620px){#zmdlv{width:96vw}#zmdlv .zd-sc{max-height:62vh}}\n";
  var AR=(document.documentElement.lang||'').toLowerCase().indexOf('ar')===0 || location.pathname.indexOf('/ar')===0;
  var T=AR?{btn:'أسعار التوصيل',title:'أسعار التوصيل',from:'إلى كل ولايات الوطن',ph:'ابحث عن ولايتك…',
            w:'الولاية',d:'🏠 التوصيل إلى المنزل',s:'🏢 الاستلام من المكتب',na:'غير متوفر',
            ft:'الأسعار بالدينار الجزائري لطرد حتى 5 كغ · قد تُضاف رسوم على الوزن الزائد · الدفع عند الاستلام متاح.'}
         :{btn:'Tarifs livraison',title:'Tarifs de livraison',from:'Livraison dans toute l\'Algérie',ph:'Rechercher une wilaya…',
            w:'Wilaya',d:'🏠 Livraison à domicile',s:'🏢 Retrait au bureau',na:'Non desservie',
            ft:'Prix en DA pour un colis jusqu\'à 5 kg · des frais peuvent s\'ajouter au-delà · paiement à la livraison disponible.'};
  function st(){ if(document.getElementById('zmdlv-css')) return;
    var s=document.createElement('style'); s.id='zmdlv-css'; s.textContent=CSS; document.head.appendChild(s); }
  function esc(x){ return String(x).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }
  var panel;
  function build(){
    if(panel) return panel;
    panel=document.createElement('div'); panel.id='zmdlv'; if(AR) panel.className='rtl';
    var h='<div class="zd-hd"><span class="zd-lg">ZR EXPRESS</span><span class="zd-t">'+T.title+'</span><span class="zd-s">'+T.from+'</span></div>'
      +'<div class="zd-srch"><input type="text" id="zmdlv-q" placeholder="'+T.ph+'"></div>'
      +'<div class="zd-sc"><table><thead><tr><th>'+T.w+'</th><th>'+T.d+'</th><th>'+T.s+'</th></tr></thead><tbody>';
    for(var i=0;i<D.length;i++){
      var r=D[i], nm=AR?r[2]:r[1], alt=AR?r[1]:r[2];
      h+='<tr data-k="'+esc((r[1]+' '+r[2]+' '+r[0]).toLowerCase())+'">'
       +'<td class="zd-w"><span class="zd-n">'+(r[0]<10?'0':'')+r[0]+'</span>'+esc(nm)+'</td>'
       +'<td class="zd-p">'+r[3]+' DA</td>'
       +'<td class="'+(r[4]?'zd-p2':'zd-na')+'">'+(r[4]? r[4]+' DA' : '—')+'</td></tr>';
    }
    h+='</tbody></table></div><div class="zd-ft">'+T.ft+'</div>';
    panel.innerHTML=h;
    document.body.appendChild(panel);
    panel.querySelector('#zmdlv-q').addEventListener('input',function(){
      var q=this.value.trim().toLowerCase();
      var rs=panel.querySelectorAll('tbody tr');
      for(var i=0;i<rs.length;i++){ rs[i].style.display = (!q || rs[i].getAttribute('data-k').indexOf(q)>-1) ? '' : 'none'; }
    });
    panel.addEventListener('click',function(e){ e.stopPropagation(); });
    panel.addEventListener('mouseenter',keep);
    panel.addEventListener('mouseleave',delayClose);
    return panel;
  }
  function place(btn){
    var r=btn.getBoundingClientRect(), p=build();
    p.style.top=(r.bottom+window.scrollY+8)+'px';
    var w=p.offsetWidth||680;
    var left=r.left+window.scrollX+r.width/2-w/2;
    left=Math.max(10, Math.min(left, document.documentElement.clientWidth-w-10));
    p.style.left=left+'px';
  }
  var hideT; function close(){ clearTimeout(hideT); if(panel) panel.classList.remove('on'); }
  function delayClose(){ clearTimeout(hideT); hideT=setTimeout(close,320); }
  function keep(){ clearTimeout(hideT); }
  function mk(){
    var lay=document.querySelector('.block-header-layout-desktop');
    if(!lay || lay.offsetParent===null) lay=document.querySelector('.block-header-layout-mobile')||lay;
    if(!lay) return;
    if(lay.querySelector('#zmdlv-btn')) return;
    st();
    var a=document.createElement('a');
    a.id='zmdlv-btn'; a.className='zm-act'; a.href='javascript:void(0)';
    a.innerHTML='<span>🚚</span><span>'+T.btn+'</span>';
    lay.appendChild(a);
    a.addEventListener('mouseenter',keep);
    a.addEventListener('mouseleave',delayClose);
    a.addEventListener('click',function(e){
      e.preventDefault(); e.stopPropagation();
      var p=build();
      if(p.classList.contains('on')){ close(); return; }
      place(a); p.classList.add('on');
      var q=p.querySelector('#zmdlv-q'); if(q) setTimeout(function(){q.focus();},50);
    });
    document.addEventListener('click',close);
    document.addEventListener('keydown',function(e){ if(e.key==='Escape') close(); });
    window.addEventListener('resize',function(){ if(panel&&panel.classList.contains('on')) place(a); });
  }
  mk();
  document.addEventListener('DOMContentLoaded',mk);
  window.addEventListener('load',mk);
  var n=0,t=setInterval(function(){ mk(); if(++n>60) clearInterval(t); },500);
})();
}catch(e){ if(window.console) console.warn("zm bundle: 14-zmdlv.js", e); }

/* ==== 15-zmacct.js ==== */
try{
// source: Custom code Hostinger, snapshot 2026-11-30, element 15
(function(){
  if(window.__zmAcct) return; window.__zmAcct=1;
  var W=[[1,"Adrar","أدرار",1400,1080],[2,"Chlef","الشلف",850,580],[3,"Laghouat","الأغواط",950,680],[4,"Oum El Bouaghi","أم البواقي",850,580],[5,"Batna","باتنة",850,580],[6,"Béjaïa","بجاية",850,580],[7,"Biskra","بسكرة",950,680],[8,"Béchar","بشار",1000,730],[9,"Blida","البليدة",800,580],[10,"Bouira","البويرة",850,580],[11,"Tamanrasset","تمنراست",1700,1280],[12,"Tébessa","تبسة",900,580],[13,"Tlemcen","تلمسان",750,580],[14,"Tiaret","تيارت",800,580],[15,"Tizi Ouzou","تيزي وزو",850,580],[16,"Alger","الجزائر",650,480],[17,"Djelfa","الجلفة",950,680],[18,"Jijel","جيجل",850,580],[19,"Sétif","سطيف",850,580],[20,"Saïda","سعيدة",750,580],[21,"Skikda","سكيكدة",850,580],[22,"Sidi Bel Abbès","سيدي بلعباس",750,580],[23,"Annaba","عنابة",850,580],[24,"Guelma","قالمة",850,580],[25,"Constantine","قسنطينة",850,580],[26,"Médéa","المدية",800,580],[27,"Mostaganem","مستغانم",700,530],[28,"M'Sila","المسيلة",900,680],[29,"Mascara","معسكر",750,580],[30,"Ouargla","ورقلة",1000,730],[31,"Oran","وهران",750,580],[32,"El Bayadh","البيض",1200,780],[33,"Illizi","إليزي",0,0],[34,"Bordj Bou Arreridj","برج بوعريريج",850,580],[35,"Boumerdès","بومرداس",800,580],[36,"El Tarf","الطارف",900,580],[37,"Tindouf","تندوف",0,0],[38,"Tissemsilt","تيسمسيلت",850,580],[39,"El Oued","الوادي",1000,730],[40,"Khenchela","خنشلة",850,580],[41,"Souk Ahras","سوق أهراس",850,580],[42,"Tipaza","تيبازة",850,580],[43,"Mila","ميلة",850,580],[44,"Aïn Defla","عين الدفلى",800,580],[45,"Naâma","النعامة",1000,680],[46,"Aïn Témouchent","عين تموشنت",500,430],[47,"Ghardaïa","غرداية",950,680],[48,"Relizane","غليزان",800,580],[49,"Timimoun","تيميمون",1400,1080],[50,"Bordj Badji Mokhtar","برج باجي مختار",0,0],[51,"Ouled Djellal","أولاد جلال",1000,680],[52,"Béni Abbès","بني عباس",1200,1080],[53,"In Salah","عين صالح",1700,1280],[54,"In Guezzam","عين قزام",1700,0],[55,"Touggourt","تقرت",1000,730],[56,"Djanet","جانت",0,0],[57,"El M'Ghair","المغير",1000,0],[58,"El Meniaa","المنيعة",1000,730]];
  var AR=(document.documentElement.lang||'').toLowerCase().indexOf('ar')===0 || location.pathname.indexOf('/ar')===0;
  var T=AR?{"trkBtn": "📦 تتبع الطرد", "accBtn": "👤 حسابي", "trkTitle": "تتبع الطرد", "trkHint": "أدخل رقم التتبع الذي وصلك في رسالة SMS (مثال: 21-QKG1ELHZOX-ZR).", "trkPh": "رقم تتبع ZR", "trkGo": "تتبع", "trkErr": "رقم غير صحيح — تحقّق منه.", "trkHelp": "ليس لديك رقم التتبع؟", "trkWa": "اطلبه منا على واتساب", "waTrk": "السلام عليكم ZED Mi Toolz، أريد معرفة رقم تتبع طلبيتي.", "accTitle": "فضاء الزبون", "accNote": "معلوماتك محفوظة على جهازك فقط، ولا يُرسل أي شيء حتى تطلب.", "name": "الاسم واللقب", "phone": "رقم الهاتف", "wil": "الولاية", "choose": "اختر ولايتك…", "addr": "البلدية / العنوان", "mode": "طريقة التوصيل", "dom": "🏠 إلى المنزل", "desk": "🏢 من مكتب ZR", "est": "سعر التوصيل التقريبي:", "na": "غير متوفر", "save": "حفظ", "saved": "✓ تم حفظ معلوماتك", "wa": "اطلب عبر واتساب", "clear": "مسح", "phErr": "رقم الهاتف غير صحيح (مثال: 0556 67 66 94)", "need": "املأ على الأقل الاسم والهاتف والولاية.", "waOrder": "السلام عليكم ZED Mi Toolz، أريد تقديم طلبية.", "lName": "الاسم", "lPhone": "الهاتف", "lWil": "الولاية", "lAddr": "العنوان", "lMode": "التوصيل", "myTracks": "آخر طرودي", "close": "إغلاق"}:{"trkBtn": "📦 Suivi colis", "accBtn": "👤 Mon espace", "trkTitle": "Suivi de colis", "trkHint": "Saisissez le numéro de suivi reçu par SMS (ex : 21-QKG1ELHZOX-ZR).", "trkPh": "Numéro de suivi ZR", "trkGo": "Suivre", "trkErr": "Numéro invalide — vérifiez la saisie.", "trkHelp": "Pas de numéro de suivi ?", "trkWa": "Demandez-le-nous sur WhatsApp", "waTrk": "Bonjour ZED Mi Toolz, je souhaite connaître le numéro de suivi de ma commande.", "accTitle": "Mon espace client", "accNote": "Vos informations restent enregistrées sur cet appareil uniquement. Rien n'est envoyé tant que vous ne commandez pas.", "name": "Nom et prénom", "phone": "Téléphone", "wil": "Wilaya", "choose": "Choisir votre wilaya…", "addr": "Commune / adresse", "mode": "Mode de livraison", "dom": "🏠 À domicile", "desk": "🏢 Au bureau ZR", "est": "Frais de livraison estimés :", "na": "non desservie", "save": "Enregistrer", "saved": "✓ Informations enregistrées", "wa": "Commander sur WhatsApp", "clear": "Effacer", "phErr": "Numéro de téléphone invalide (ex : 0556 67 66 94)", "need": "Remplissez au moins le nom, le téléphone et la wilaya.", "waOrder": "Bonjour ZED Mi Toolz, je souhaite passer une commande.", "lName": "Nom", "lPhone": "Téléphone", "lWil": "Wilaya", "lAddr": "Adresse", "lMode": "Livraison", "myTracks": "Mes derniers colis", "close": "Fermer"};
  var CSS=".zmx{position:absolute;z-index:2147483000;background:#fff;border:2px solid #FF9900;border-radius:14px;box-shadow:0 18px 50px rgba(0,0,0,.28);display:none;overflow:hidden;font-family:Tahoma,Arial,sans-serif;width:460px;max-width:94vw;color:#111;text-align:start}\n.zmx.on{display:block}.zmx.rtl{direction:rtl}\n.zmx .zx-hd{background:#141414;color:#fff;padding:12px 16px;display:flex;align-items:center;gap:10px}\n.zmx .zx-lg{background:#FFC400;color:#141414;font-weight:900;font-size:12px;padding:4px 9px;border-radius:6px;letter-spacing:.4px}\n.zmx .zx-t{font-weight:800;font-size:15px}\n.zmx .zx-x{margin-inline-start:auto;background:none;border:0;color:#fff;font-size:22px;cursor:pointer;line-height:1;padding:0 2px}\n.zmx .zx-bd{padding:14px 16px;max-height:calc(100vh - 190px);overflow:auto}\n.zmx .zx-hint{font-size:13px;color:#444;margin:0 0 10px;line-height:1.55}\n.zmx .zx-row{display:flex;gap:8px}\n.zmx input[type=text],.zmx input[type=tel],.zmx select{width:100%;box-sizing:border-box;padding:10px 12px;border:1.5px solid #e2e2e2;border-radius:9px;font-size:14px;color:#111;background:#fff;outline:none;font-family:inherit}\n.zmx input:focus,.zmx select:focus{border-color:#FF9900}\n.zmx .zx-l{display:block;font-size:12.5px;font-weight:800;color:#333;margin:11px 0 5px}\n.zmx .zx-btn{border:0;border-radius:9px;padding:10px 16px;font-weight:800;font-size:14px;cursor:pointer;white-space:nowrap;font-family:inherit}\n.zmx .zx-pri{background:#FF9900;color:#141414}.zmx .zx-pri:hover{background:#E68A00}\n.zmx .zx-wa{background:#25D366;color:#fff}.zmx .zx-ghost{background:#f1f1f1;color:#333}\n.zmx .zx-err{color:#d10000;font-size:12.5px;font-weight:700;margin-top:7px;display:none}\n.zmx .zx-ok{color:#0a8a2a;font-size:13px;font-weight:800;margin-top:9px;display:none}\n.zmx .zx-modes{display:flex;gap:8px}\n.zmx .zx-modes label{flex:1;display:flex;align-items:center;gap:6px;border:1.5px solid #e2e2e2;border-radius:9px;padding:9px 10px;font-size:13.5px;font-weight:700;cursor:pointer}\n.zmx .zx-modes input{accent-color:#FF9900;margin:0}\n.zmx .zx-est{margin-top:12px;background:#fff7ec;border:1px solid #ffe2bd;border-radius:9px;padding:9px 12px;font-size:13.5px;font-weight:700;color:#7a4a00}\n.zmx .zx-est b{color:#E68A00;direction:ltr;unicode-bidi:isolate}\n.zmx .zx-acts{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}\n.zmx .zx-sec{margin-top:14px;font-size:12.5px;font-weight:800;color:#7a4a00}\n.zmx .zx-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:7px}\n.zmx .zx-chip{display:inline-flex;align-items:center;gap:6px;background:#f6f6f6;border:1px solid #e6e6e6;border-radius:99px;padding:5px 10px;font-size:12.5px;font-weight:700;direction:ltr}\n.zmx .zx-chip a{color:#E68A00;text-decoration:none}\n.zmx .zx-chip button{border:0;background:none;color:#999;cursor:pointer;font-size:15px;padding:0;line-height:1}\n.zmx .zx-ft{padding:10px 16px;background:#fafafa;border-top:1px solid #eee;font-size:12.5px;color:#444}\n.zmx .zx-ft a{color:#128C7E;font-weight:800;text-decoration:none}\n.zmx .zx-note{font-size:11.5px;color:#888;margin-top:10px;line-height:1.5}\n@media (max-width:700px){.zmx{position:fixed !important;left:8px !important;right:8px !important;top:64px !important;width:auto;max-width:none}.zmx .zx-bd{max-height:72vh}}\n";
  var WA='213556676694', KP='zm_profile_v1', KT='zm_tracks_v1';
  function ld(k,d){ try{ var v=JSON.parse(localStorage.getItem(k)); return v||d; }catch(e){ return d; } }
  function sv(k,v){ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} }
  function st(){ if(document.getElementById('zmx-css')) return; var s=document.createElement('style'); s.id='zmx-css'; s.textContent=CSS; document.head.appendChild(s); }
  function el(tag,cls,txt){ var e=document.createElement(tag); if(cls) e.className=cls; if(txt!=null) e.textContent=txt; return e; }
  function wname(c){ for(var i=0;i<W.length;i++){ if(W[i][0]==c) return AR?W[i][2]:W[i][1]; } return ''; }
  function wrow(c){ for(var i=0;i<W.length;i++){ if(W[i][0]==c) return W[i]; } return null; }
  function trkUrl(c){ return 'https://www.zrexpress.net/'+(AR?'ar/':'')+'suivi?tn='+encodeURIComponent(c); }
  function waUrl(t){ return 'https://wa.me/'+WA+'?text='+encodeURIComponent(t); }
  function head(p,title){
    var h=el('div','zx-hd'); h.appendChild(el('span','zx-lg','ZED Mi')); h.appendChild(el('span','zx-t',title));
    var x=el('button','zx-x','×'); x.type='button'; x.setAttribute('aria-label',T.close); x.addEventListener('click',function(){ closeAll(); });
    h.appendChild(x); p.appendChild(h);
  }
  function addTrack(c){ var a=ld(KT,[]); a=a.filter(function(x){ return x!==c; }); a.unshift(c); sv(KT,a.slice(0,6)); }
  function chips(box){
    box.innerHTML=''; var a=ld(KT,[]);
    if(!a.length){ box.style.display='none'; return; } box.style.display='';
    box.appendChild(el('div','zx-sec',T.myTracks));
    var w=el('div','zx-chips');
    a.forEach(function(c){
      var ch=el('span','zx-chip'); var l=el('a',null,c); l.href=trkUrl(c); l.target='_blank'; l.rel='noopener';
      var rm=el('button',null,'×'); rm.type='button';
      rm.addEventListener('click',function(e){ e.stopPropagation(); sv(KT,ld(KT,[]).filter(function(x){return x!==c;})); chips(box); });
      ch.appendChild(l); ch.appendChild(rm); w.appendChild(ch);
    });
    box.appendChild(w);
  }

  var P={}, hideT, cur=null;
  function closeAll(){ clearTimeout(hideT); ['zmtrk','zmacc'].forEach(function(id){ var p=document.getElementById(id); if(p) p.classList.remove('on'); }); var d=document.getElementById('zmdlv'); if(d) d.classList.remove('on'); cur=null; }
  function busy(p){ var a=document.activeElement; return p && a && p.contains(a) && /INPUT|SELECT|TEXTAREA/.test(a.tagName); }
  function delayClose(){ clearTimeout(hideT); hideT=setTimeout(function(){ if(cur && busy(cur)) return; closeAll(); },350); }
  function keep(){ clearTimeout(hideT); }

  function buildTrack(){
    if(P.trk) return P.trk;
    var p=el('div','zmx'); p.id='zmtrk'; if(AR) p.classList.add('rtl');
    head(p,T.trkTitle);
    var b=el('div','zx-bd'); b.appendChild(el('p','zx-hint',T.trkHint));
    var row=el('div','zx-row'); var inp=el('input'); inp.type='text'; inp.placeholder=T.trkPh; inp.setAttribute('autocomplete','off'); inp.style.direction='ltr';
    var go=el('button','zx-btn zx-pri',T.trkGo); go.type='button'; row.appendChild(inp); row.appendChild(go); b.appendChild(row);
    var err=el('div','zx-err',T.trkErr); b.appendChild(err);
    var cb=el('div'); b.appendChild(cb); chips(cb);
    p.appendChild(b);
    var ft=el('div','zx-ft'); ft.appendChild(document.createTextNode(T.trkHelp+' '));
    var wl=el('a',null,T.trkWa); wl.href=waUrl(T.waTrk); wl.target='_blank'; wl.rel='noopener'; ft.appendChild(wl); p.appendChild(ft);
    function submit(){
      var c=(inp.value||'').replace(/\s+/g,'').toUpperCase();
      if(!/^[A-Z0-9][A-Z0-9-]{5,40}$/.test(c)){ err.style.display='block'; inp.focus(); return; }
      err.style.display='none'; addTrack(c); chips(cb); window.open(trkUrl(c),'_blank','noopener');
    }
    go.addEventListener('click',submit);
    inp.addEventListener('keydown',function(e){ if(e.key==='Enter'){ e.preventDefault(); submit(); } });
    wire(p); document.body.appendChild(p); P.trk=p; return p;
  }

  function buildAcc(){
    if(P.acc) return P.acc;
    var pr=ld(KP,{});
    var p=el('div','zmx'); p.id='zmacc'; if(AR) p.classList.add('rtl');
    head(p,T.accTitle);
    var b=el('div','zx-bd');
    function field(lbl,node){ b.appendChild(el('label','zx-l',lbl)); b.appendChild(node); return node; }
    var nm=el('input'); nm.type='text'; nm.autocomplete='name'; nm.value=pr.name||''; field(T.name,nm);
    var ph=el('input'); ph.type='tel'; ph.autocomplete='tel'; ph.inputMode='tel'; ph.style.direction='ltr'; ph.value=pr.phone||''; field(T.phone,ph);
    var se=el('select'); var o0=el('option',null,T.choose); o0.value=''; se.appendChild(o0);
    W.forEach(function(r){ var o=el('option',null,(r[0]<10?'0':'')+r[0]+' - '+(AR?r[2]:r[1])+(r[3]?'':' ('+T.na+')')); o.value=r[0]; if(!r[3]) o.disabled=true; se.appendChild(o); });
    se.value=pr.wil||''; field(T.wil,se);
    var ad=el('input'); ad.type='text'; ad.autocomplete='street-address'; ad.value=pr.addr||''; field(T.addr,ad);
    b.appendChild(el('label','zx-l',T.mode));
    var md=el('div','zx-modes');
    function radio(v,txt){ var l=el('label'); var r=el('input'); r.type='radio'; r.name='zm-mode'; r.value=v; if((pr.mode||'dom')===v) r.checked=true; l.appendChild(r); l.appendChild(document.createTextNode(txt)); md.appendChild(l); r.addEventListener('change',est); return r; }
    radio('dom',T.dom); radio('desk',T.desk); b.appendChild(md);
    var es=el('div','zx-est'); b.appendChild(es);
    var err=el('div','zx-err'); b.appendChild(err);
    var ok=el('div','zx-ok',T.saved); b.appendChild(ok);
    var acts=el('div','zx-acts');
    var bs=el('button','zx-btn zx-pri',T.save); bs.type='button';
    var bw=el('button','zx-btn zx-wa',T.wa); bw.type='button';
    var bc=el('button','zx-btn zx-ghost',T.clear); bc.type='button';
    acts.appendChild(bs); acts.appendChild(bw); acts.appendChild(bc); b.appendChild(acts);
    var cb=el('div'); b.appendChild(cb); chips(cb);
    b.appendChild(el('div','zx-note',T.accNote));
    p.appendChild(b);
    function mode(){ var r=md.querySelector('input:checked'); return r? r.value : 'dom'; }
    function est(){
      var r=wrow(se.value);
      if(!r){ es.style.display='none'; return; }
      var v= mode()==='desk' ? r[4] : r[3];
      es.style.display=''; es.innerHTML=''; es.appendChild(document.createTextNode(T.est+' '));
      es.appendChild(el('b',null, v? v+' DA' : T.na));
    }
    se.addEventListener('change',est); est();
    function collect(){ return {name:nm.value.trim(), phone:ph.value.replace(/[\s.-]/g,''), wil:se.value, addr:ad.value.trim(), mode:mode()}; }
    function valid(d){
      if(!d.name || !d.phone || !d.wil){ err.textContent=T.need; err.style.display='block'; return false; }
      if(!/^(0[5-7]\d{8}|\+?213[5-7]\d{8})$/.test(d.phone)){ err.textContent=T.phErr; err.style.display='block'; ph.focus(); return false; }
      err.style.display='none'; return true;
    }
    bs.addEventListener('click',function(){ var d=collect(); ok.style.display='none'; if(!valid(d)) return; sv(KP,d); ok.style.display='block'; });
    bw.addEventListener('click',function(){
      var d=collect(); if(!valid(d)) return; sv(KP,d);
      var lines=[T.waOrder,'',T.lName+' : '+d.name,T.lPhone+' : '+d.phone,T.lWil+' : '+wname(d.wil)];
      if(d.addr) lines.push(T.lAddr+' : '+d.addr);
      lines.push(T.lMode+' : '+(d.mode==='desk'?T.desk:T.dom).replace(/^\S+\s/,''));
      window.open(waUrl(lines.join('\n')),'_blank','noopener');
    });
    bc.addEventListener('click',function(){ try{ localStorage.removeItem(KP); }catch(e){} nm.value=''; ph.value=''; se.value=''; ad.value=''; ok.style.display='none'; err.style.display='none'; est(); });
    wire(p); document.body.appendChild(p); P.acc=p; return p;
  }

  function wire(p){ p.addEventListener('click',function(e){ e.stopPropagation(); }); p.addEventListener('mouseenter',keep); p.addEventListener('mouseleave',delayClose); }
  function place(p,btn){
    if(window.innerWidth<=700 || !btn || !btn.getBoundingClientRect){ p.style.top=''; p.style.left=''; return; }
    var r=btn.getBoundingClientRect(), ox=0, oy=0;
    try{ var fe=btn.ownerDocument.defaultView.frameElement; if(fe){ var fr=fe.getBoundingClientRect(); ox=fr.left; oy=fr.top; } }catch(e){}
    p.style.position='fixed'; p.style.top=(r.bottom+oy+10)+'px';
    var w=p.offsetWidth||460; var left=r.left+ox+r.width/2-w/2;
    p.style.left=Math.max(10,Math.min(left,document.documentElement.clientWidth-w-10))+'px';
  }
  function open(kind,btn){
    st(); var p= kind==='trk' ? buildTrack() : buildAcc();
    if(p.classList.contains('on')){ closeAll(); return; }
    closeAll();
    p.classList.add('on'); place(p,btn); cur=p;
    var f=p.querySelector('input'); if(f && window.innerWidth>700) setTimeout(function(){ try{ f.focus({preventScroll:true}); }catch(e){} },60);
  }
  window.zmOpenTrack=function(btn){ open('trk',btn); };
  window.zmOpenAcc=function(btn){ open('acc',btn); };

  function hook(a,kind,doc){
    if(a.getAttribute('data-zmh')) return; a.setAttribute('data-zmh',kind);
    a.textContent= kind==='trk' ? T.trkBtn : T.accBtn;
    a.setAttribute('href','javascript:void(0)');
    a.addEventListener('click',function(e){ e.preventDefault(); e.stopPropagation(); open(kind, a); });
    a.addEventListener('mouseenter',keep); a.addEventListener('mouseleave',delayClose);
  }
  function kindOf(a){ var t=(a.textContent||'').toLowerCase().replace(/[ً-ْـ]/g,''); if(/suivi|تتبع/.test(t)) return 'trk'; if(/connexion|الدخول|espace|حسابي/.test(t)) return 'acc'; return null; }
  var TOP=".top-bar{flex-wrap:nowrap !important;justify-content:center !important;gap:0 22px !important;}.top-bar .line{font-size:16px !important;font-weight:700 !important;}.top-bar .line:nth-of-type(3){display:none !important;}";
  function lift(){
    if(window.innerWidth<921) return;
    var lay=document.querySelector('.block-header-layout-desktop'); if(!lay) return;
    if(lay.querySelector('.zm-act[data-zmh]')) return;
    var el=document.querySelector('[data-zm-moved]'); if(!el) return;
    var fr=el.querySelector('iframe'); if(!fr) return;
    try{ var d=fr.contentDocument; if(!d) return;
      var ar=d.querySelector('.actions-row'); if(!ar) return;
      var ref=lay.querySelector('#zmdlv-btn'), as=ar.querySelectorAll('a');
      for(var i=0;i<as.length;i++){ var n=document.importNode(as[i],true); n.className='zm-act'; n.removeAttribute('data-zmh'); var k=kindOf(n); if(ref) lay.insertBefore(n,ref); else lay.appendChild(n); if(k) hook(n,k,document); }
      ar.parentNode.removeChild(ar);
      if(!d.getElementById('zmtop-fix2')){ var s=d.createElement('style'); s.id='zmtop-fix2'; s.textContent=TOP; d.head.appendChild(s); }
      var h=Math.ceil(d.body.getBoundingClientRect().height); if(h>10) fr.style.height=h+'px';
    }catch(e){}
  }
  function scan(){
    lift();
    var hs=document.querySelectorAll('.zm-act');
    for(var i=0;i<hs.length;i++){ if(hs[i].id==='zmdlv-btn') continue; var k=kindOf(hs[i]); if(k) hook(hs[i],k,document); }
    var fr=document.getElementsByTagName('iframe');
    for(var j=0;j<fr.length;j++){
      try{ var d=fr[j].contentDocument; if(!d) continue;
        var ls=d.querySelectorAll('.top-bar .line'); for(var z=0;z<ls.length;z++){ if(/Livraison disponible|التوصيل متوفر/.test(ls[z].textContent) && ls[z].style.display!=='none'){ ls[z].style.setProperty('display','none','important'); } }
        var ar=d.querySelector('.actions-row'); if(!ar) continue;
        var as=ar.querySelectorAll('a'); for(var q=0;q<as.length;q++){ var kk=kindOf(as[q]); if(kk) hook(as[q],kk,d); }
      }catch(e){}
    }
  }
  document.addEventListener('click',function(){ if(cur) closeAll(); });
  document.addEventListener('keydown',function(e){ if(e.key==='Escape') closeAll(); });
  window.addEventListener('resize',function(){ if(cur && window.innerWidth<=700){ cur.style.top=''; cur.style.left=''; } });
  scan();
  document.addEventListener('DOMContentLoaded',scan);
  window.addEventListener('load',scan);
  var n=0,t=setInterval(function(){ scan(); if(++n>60) clearInterval(t); },500);
})();
}catch(e){ if(window.console) console.warn("zm bundle: 15-zmacct.js", e); }

/* ==== 17-zmc.js ==== */
try{
// source: Custom code Hostinger, snapshot 2026-11-30, element 17
(function(){
  if (window.__zmc) return; window.__zmc = 1;
  var API = 'https://api-ecommerce.hostinger.com/store/scha_01M3931K9MMVP784KCNSDE98X3';
  var SEC = 'zmc-section', D = null, busy = false;

  // 2026-12-23 : catalogue partage (001-zmdata), telecharge une seule fois, apres l'affichage de la page
  function charger() {
    return new Promise(function (res) { window.zmCatalogue(function (C) { D = { t: C.t, m: C.members(), title: C.c }; res(); }); });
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
}catch(e){ if(window.console) console.warn("zm bundle: 17-zmc.js", e); }

/* ==== 19-zmm.js ==== */
try{
// source: Custom code Hostinger, snapshot 2026-11-30, element 19
(function(){
  if(window.__zmm) return; window.__zmm=1;
  var AR=location.pathname.indexOf('/ar')===0;
  var ROW='html body .top-bar .actions-row{gap:6px !important;justify-content:space-between !important;padding:0 !important}'
    +'html body .top-bar .actions-row a.btn-action{font-size:12px !important;padding:8px 10px !important;white-space:nowrap !important;flex:0 1 auto !important;min-width:0 !important;width:auto !important}'
    +'@media (max-width:360px){html body .top-bar .actions-row a.btn-action{font-size:11px !important;padding:7px 7px !important}}';
  var FOOT='.footer-links-container{display:flex !important;flex-wrap:wrap !important;justify-content:center !important;align-items:center !important;gap:8px 36px !important;width:100% !important}'
    +'.footer-column,.footer-list{display:contents !important}.footer-list li{list-style:none !important;margin:0 !important}.footer-list a{font-size:15px !important}';
  function put(d,id,css){ if(d.getElementById(id)) return; var s=d.createElement('style'); s.id=id; s.textContent=css; d.head.appendChild(s); }
  var AVA='<img src="data:image/webp;base64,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" alt="" width="168" height="168" decoding="async">';
  function avatar(){
    if(!ready || document.getElementById('zma')) return;
    var d=document.createElement('div'); d.id='zma'; d.setAttribute('aria-hidden','true');
    d.innerHTML=AVA; document.body.appendChild(d);
  }
  var ready=false;
  function lang(){
    if(!ready) return;
    var lay=document.querySelector('.block-header-layout-mobile');
    if(!lay || lay.querySelector('.zml-lang')) return;
    var src=lay.querySelector('.language-switcher');
    var items=[];
    if(src){ var as=src.querySelectorAll('a.language-switcher__dropdown-link');
      for(var i=0;i<as.length;i++){ items.push([as[i].getAttribute('href'), /[؀-ۿ]/.test(as[i].textContent)?'AR':'FR', as[i].className.indexOf('--current')>-1]); } }
    if(items.length<2) items=[['/','FR',!AR],['/ar','AR',AR]];
    var w=document.createElement('div'); w.className='zml-lang';
    for(var k=0;k<items.length;k++){
      var a=document.createElement('a'); a.href=items[k][0]; a.textContent=items[k][1];
      if(items[k][2]) a.className='on';
      a.setAttribute('aria-label', items[k][1]==='AR' ? 'العربية' : 'Français');
      w.appendChild(a);
    }
    lay.appendChild(w);
  }
  function run(){
    lang(); avatar();
    var fr=document.getElementsByTagName('iframe');
    for(var i=0;i<fr.length;i++){
      try{
        var d=fr[i].contentDocument; if(!d||!d.body) continue;
        var row=d.querySelector('.top-bar .actions-row');
        if(row && window.innerWidth<=920 && !row.querySelector('.zm-dlv-m')){
          var as=row.querySelectorAll('a');
          if(as.length>=2){
            var a=d.createElement('a'); a.className='btn-action zm-dlv-m'; a.href='javascript:void(0)';
            a.textContent= AR ? '🚚 أسعار التوصيل' : '🚚 Tarifs livraison';
            a.addEventListener('click',function(e){ e.preventDefault(); e.stopPropagation(); var b=document.getElementById('zmdlv-btn'); if(b) b.click(); });
            row.insertBefore(a, as[1]);
            put(d,'zmm-row',ROW);
          }
        }
        var fl=d.querySelector('.footer-links-container');
        if(fl){
          var lis=fl.querySelectorAll('li');
          for(var k=0;k<lis.length;k++){ if(/Tarifs de Livraison|Suivi de commande|أسعار التوصيل|تتبع/.test(lis[k].textContent.replace(/[ً-ْـ]/g,''))) lis[k].parentNode.removeChild(lis[k]); }
          put(d,'zmm-foot',FOOT);
          var le=fr[i].closest('.layout-element');
          if(le && le.style.getPropertyValue('grid-column')!=='1 / -1'){ le.style.setProperty('grid-column','1 / -1','important'); le.style.setProperty('width','100%','important'); fr[i].style.setProperty('width','100%','important'); }
        }
      }catch(e){}
    }
  }
  function go(){ setTimeout(function(){ ready=true; run(); }, 1200); }
  if(document.readyState==='complete') go(); else window.addEventListener('load',go);
  run();
  document.addEventListener('DOMContentLoaded',run);
  window.addEventListener('load',run);
  var n=0,t=setInterval(function(){ run(); if(++n>60) clearInterval(t); },500);
})();
}catch(e){ if(window.console) console.warn("zm bundle: 19-zmm.js", e); }

/* ==== 20-zmar2.js ==== */
try{
// source: Custom code Hostinger, snapshot 2026-11-30, element 20
(function(){
 if(window.__zmar2)return; window.__zmar2=1;
 var D={
"Type":"النوع","Forme":"الشكل",
"Pinces":"كمّاشات","Scies à main":"مناشير يدوية","Ciseaux et Cutters":"مقصّات وقاطعات",
"Étaux et Serre-joints":"ملازم ومشابك","Clés et douilles":"مفاتيح ورؤوس ربط",
"Outillage électroportatif":"أدوات كهربائية محمولة","Limes et râpes":"مبارد","Rabots":"مساحج يدوية",
"Outils pour pneus":"أدوات الإطارات","Marteaux et masses":"مطارق ومهدّات","Embouts de vissage":"رؤوس فكّ وربط",
"Pince universelle":"كمّاشة متعددة الاستعمال","Pince coupante":"كمّاشة قاطعة","Pince à bec long":"كمّاشة بمنقار طويل",
"Pince à bec plat":"كمّاشة بمنقار مسطّح","Pince multiprise":"كمّاشة متعددة الفتحات","Pince-étau":"كمّاشة ملزمة",
"Pince à dénuder":"كمّاشة تقشير الأسلاك","Pince à sertir":"كمّاشة كبس","Pince à circlips":"كمّاشة حلقات سيغر",
"Tenaille":"كلّاب","Riveteuse":"مسدس برشام","Pince crocodile":"ملقط تمساح",
"Mini (moins de 130 mm)":"صغيرة (أقل من 130 مم)","225 mm et plus":"225 مم فأكثر",
"Pince coupe-fil":"قاطعة أسلاك","Pompe à eau":"كمّاشة Pompe à eau","Pince Seeger":"كمّاشة Seeger",
"Dénudeuse":"مقشّرة أسلاك","Pince à cosses":"كمّاشة كوسات",
"Scie à métaux":"منشار حديد","Scie égoïne":"منشار خشب يدوي","Scie cloche":"منشار كأسي","Lame de scie":"شفرة منشار",
"Cutter":"كتر","Lame de rechange":"شفرة احتياطية","Sécateur":"مقص تقليم","Cisaille":"مقص صفائح",
"Ciseaux de tailleur":"مقص خياطة","Ciseaux multi-usage":"مقص متعدد الاستعمال","Jardinier":"بستاني",
"Étau d'établi":"ملزمة طاولة","Serre-joint":"مشبك تثبيت",
"Clé plate":"مفتاح مسطّح","Clé à douille":"مفتاح برؤوس (دوي)","Clé à molette":"مفتاح إنجليزي",
"Clé allen":"مفتاح ألن","Clé mixte":"مفتاح مزدوج","Clé étoile":"مفتاح نجمة","Clé en croix":"مفتاح صليبي",
"Clé à filtre à huile":"مفتاح فلتر الزيت","Clé à double extrémité":"مفتاح بطرفين","Poignée à cliquet":"ذراع تكتكة",
"Clé à bougie":"مفتاح الشمعات","Clé à cliquet":"مفتاح تكتكة","Rallonge de douille":"وصلة تطويل للرؤوس",
"Clé à griffe":"مفتاح أنابيب","Clé polygonale":"مفتاح حلقي",
"Meuleuse d'angle":"مجلخة زاوية (ديسك)","Défonceuse":"راوتر خشب","Pistolet à colle":"مسدس الغراء",
"Lime à aiguille":"مبرد إبري","Demi-ronde":"نصف دائري","Ronde":"دائري","Triangulaire":"مثلّث",
"Plate":"مسطّح","Carrée":"مربّع",
"Démonte-obus":"مفكّ صمام العجلة","Gonflage":"نفخ العجلات","Kit de réparation":"طقم تصليح"
 };
 function tr(el){ if(!el)return; var t=(el.textContent||'').trim(); if(D[t]&&t!==D[t]) el.textContent=D[t]; }
 function run(){
  if(!/^\/ar(\/|$)/.test(location.pathname))return;
  document.querySelectorAll('.block-product-list__category,.zmf-gt,.zmf-chips>a,.zmf-rows>a,.zmf-wrap>a').forEach(tr);
 }
 var t; function sched(){clearTimeout(t);t=setTimeout(run,160);}
 function start(){
  run();
  new MutationObserver(sched).observe(document.body,{childList:true,subtree:true});
  ['pushState','replaceState'].forEach(function(k){var o=history[k];history[k]=function(){var r=o.apply(this,arguments);sched();return r;};});
  addEventListener('popstate',sched);
 }
 if(document.body)start();else document.addEventListener('DOMContentLoaded',start);
})();
}catch(e){ if(window.console) console.warn("zm bundle: 20-zmar2.js", e); }

/* ==== 22-zmh.js ==== */
try{
// source: Custom code Hostinger, snapshot 2026-11-30, element 22
(function(){
  if(window.__zmh) return; window.__zmh=1;
  var AR=location.pathname.indexOf('/ar')===0;
  var BASE=AR?'/ar/tournevis':'/tournevis';
  var API='https://api-ecommerce.hostinger.com/store/scha_01M3931K9MMVP784KCNSDE98X3';
  var U='https://images.unsplash.com/photo-';
  var S=[
    {cat:'pcol_01M5HBJ2GC8FY36J911Q7YWTDH', img:'1621905251918-48416bd8575a', pos:'40% 30%',
     fr:['Outils d’électricien','Le courant passe,','en toute sécurité.','Pinces isolées 1000V, dénudeuses et tournevis : l’équipement complet de l’électricien.','Voir les outils','Installation · Dépannage · Sécurité'],
     ar:['أدوات الكهربائي','الكهرباء بين يديك','بأمان تام.','كمّاشات معزولة 1000 فولت، مقشّرات الأسلاك ومفكّات: كل ما يحتاجه الكهربائي.','شوف الأدوات','تركيب · تصليح · سلامة']},
    {cat:'pcol_01M5HACKXDT9GPX2EMXS2F26SK', img:'1771340012319-0b4fca008b54', pos:'60% 50%',
     fr:['Outils de mécanicien','Le garage','bien équipé.','Pinces, clés et tournevis robustes pour l’entretien et la réparation auto.','Voir les outils','Entretien · Réparation · Atelier'],
     ar:['أدوات الميكانيكي','ورشتك','مجهّزة بالكامل.','كمّاشات، مفاتيح ومفكّات متينة لصيانة وتصليح السيارات.','شوف الأدوات','صيانة · تصليح · ورشة']},
    {cat:'pcol_01M5HBHC6M6K2SG17FWN6SYR3X', img:'1687422810663-c316494f725a', pos:'55% 40%',
     fr:['Outils de menuisier','Le bois prend forme','entre vos mains.','Tenailles, scies à main et outils de précision pour un travail net et durable.','Découvrir','Coupe · Assemblage · Finition'],
     ar:['أدوات النجّار','الخشب يتشكّل','بين يديك.','كلّابات، مناشير يدوية وأدوات دقيقة لعمل متقن.','اكتشف','قصّ · تركيب · تشطيب']}
  ];
  function esc(x){ return String(x).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }
  function q(){ return String.fromCharCode(63); }
  function photo(id,w){ return U+id+q()+'auto=format&fit=crop&q=70&w='+w; }
  function catUrl(c){ return BASE+q()+'category='+c; }
  function build(){
    var logo=document.querySelector('.block-header-logo img');
    var el=document.createElement('section'); el.id='zmh'; if(AR) el.className='rtl';
    el.setAttribute('aria-label', AR?'أدوات حسب المهنة':'Outillage par métier');
    var h='<div class="zh2-stage">';
    S.forEach(function(s,i){
      var t=AR?s.ar:s.fr;
      h+='<div class="zh2-s'+(i===0?' on':'')+'" data-cat="'+s.cat+'">'
        +'<img class="zh2-ph" alt="" loading="'+(i===0?'eager':'lazy')+'" src="'+photo(s.img,1400)+'" srcset="'+photo(s.img,800)+' 800w, '+photo(s.img,1400)+' 1400w" sizes="(max-width:920px) 100vw, 66vw" style="object-position:'+s.pos+'">'
        +'<div class="zh2-fade"></div>'
        +'<div class="zh2-tx">'
        +(logo?'<img class="zh2-logo" alt="ZED Mi Toolz" src="'+esc(logo.currentSrc||logo.src)+'">':'')
        +'<div class="zh2-k">'+esc(t[0])+'</div>'
        +'<h2 class="zh2-h">'+esc(t[1])+'<span>'+esc(t[2])+'</span></h2>'
        +'<p class="zh2-p">'+esc(t[3])+'</p>'
        +'<a class="zh2-b" href="'+catUrl(s.cat)+'">'+esc(t[4])+' <i>↗</i></a>'
        +'<div class="zh2-t">'+esc(t[5])+'</div>'
        +'</div>'
        +'<a class="zh2-card" href="#"></a>'
        +'</div>';
    });
    h+='</div><div class="zh2-dots">'+S.map(function(s,i){ return '<button type="button" aria-label="'+(i+1)+'"'+(i===0?' class="on"':'')+'></button>'; }).join('')+'</div>';
    el.innerHTML=h;
    return el;
  }
  function price(p){
    try{ var v=p.variants[0].prices[0]; var a=(v.sale_amount!=null?v.sale_amount:v.amount)/Math.pow(10,v.currency.decimal_digits||2);
      return Math.round(a).toLocaleString('fr-FR').replace(/ | /g,' ')+(AR?' دج':' DA'); }catch(e){ return ''; }
  }
  function cards(el){
    var go=function(d){
      el.querySelectorAll('.zh2-s').forEach(function(sl){
        var list=(d.c[sl.getAttribute('data-cat')]||[]); if(!list.length) return;
        var p=list[Math.floor(Math.random()*list.length)];
        var a=sl.querySelector('.zh2-card');
        a.href=(AR?'/ar':'')+'/product-redirect/'+p.id;
        a.innerHTML='<img alt="" loading="lazy" src="'+esc(p.img)+'"><b>'+esc(p.t)+'</b><em>'+esc(p.pr)+'</em>';
        a.classList.add('ok');
      });
    };
    // 2026-12-23 : catalogue partage (001-zmdata), telecharge une seule fois, apres l'affichage de la page
    window.zmCatalogue(function(C){
      var c={}; S.forEach(function(s){ c[s.cat]=[]; });
      C.p.forEach(function(p){
        if(!p.ok) return;
        p.c.forEach(function(id){
          if(c[id]) c[id].push({id:p.id, t:p.t, pr:Math.round(p.m).toLocaleString('fr-FR').replace(/\u202f|\u00a0/g,' ')+(AR?' دج':' DA'),
            img:'https://cdn.zyrosite.com/cdn-cgi/image/format=auto,w=300,h=300,fit=contain/'+p.th.replace(/^https:\/\/[^/]+\//,'')});
        });
      });
      go({c:c});
    });
  }
  function play(el){
    var sl=el.querySelectorAll('.zh2-s'), dots=el.querySelectorAll('.zh2-dots button'), i=0, t=null;
    function show(n){ sl[i].classList.remove('on'); dots[i].classList.remove('on'); i=(n+sl.length)%sl.length; sl[i].classList.add('on'); dots[i].classList.add('on'); }
    function start(){ stop(); t=setInterval(function(){ show(i+1); },7000); }
    function stop(){ if(t) clearInterval(t); t=null; }
    dots.forEach(function(b,n){ b.addEventListener('click',function(){ show(n); start(); }); });
    el.addEventListener('mouseenter',stop); el.addEventListener('mouseleave',start);
    var x0=null; el.addEventListener('touchstart',function(e){ x0=e.touches[0].clientX; },{passive:true});
    el.addEventListener('touchend',function(e){ if(x0===null) return; var dx=e.changedTouches[0].clientX-x0; x0=null; if(Math.abs(dx)>45){ show(i+((dx<0)!==AR?1:-1)); start(); } });
    start();
  }
  function trustLE(){
    var fr=document.getElementsByTagName('iframe');
    for(var i=0;i<fr.length;i++){ try{ var d=fr[i].contentDocument; if(d && d.querySelector('.zmt')) return fr[i].closest('.layout-element'); }catch(e){} }
    return null;
  }
  var el=null;
  function place(){
    var le=trustLE(); if(!le || !le.parentNode) return;
    if(!el){ el=build(); play(el); cards(el); }
    if(el.previousElementSibling!==le) le.parentNode.insertBefore(el, le.nextSibling);
    var o=getComputedStyle(le).order; if(el.style.order!==o) el.style.order=o;
  }
  function go(){ place(); var n=0,t=setInterval(function(){ place(); if(++n>40) clearInterval(t); },500); }
  if(document.readyState==='complete') setTimeout(go,1200); else window.addEventListener('load',function(){ setTimeout(go,1200); });
})();
}catch(e){ if(window.console) console.warn("zm bundle: 22-zmh.js", e); }

/* ==== 24-zmb.js ==== */
try{
// source: Custom code Hostinger, snapshot 2026-11-30, element 24
(function(){
  if(window.__zmb) return; window.__zmb=1;
  var AR=location.pathname.indexOf('/ar')===0;
  var U='https://images.unsplash.com/photo-';
  var KF={r:'Notre rayon :',m:'Outillage pour :',a:'ZED Mi Toolz'}, KA={r:'قسم :',m:'أدوات :',a:'ZED Mi Toolz'};
  /* id: [type, photo, position, nomFR, descFR, nomAR, descAR] */
  var C={
    '':['a','1731694411560-050e5b91e943','center','Tous nos outils','Plus de 10 000 références d’outillage professionnel et de bricolage, livrées dans les 69 wilayas avec paiement à la livraison.','كل أدواتنا','أكثر من 10 000 منتج من العدّة الاحترافية وأدوات البريكولاج، مع التوصيل إلى 69 ولاية والدفع عند الاستلام.'],
    'pcol_01M5ATEZJT7X1MT8NE0DAFEWRJ':['r','1670645948769-aee9ff92d59f','center','Outillage à main','Tournevis, pinces, clés, scies et cutters : l’outillage à main de qualité pour l’atelier, le chantier et la maison.','أدوات يدوية','مفكّات، كمّاشات، مفاتيح، مناشير وقاطعات: أدوات يدوية بجودة عالية للورشة والبناء والمنزل.'],
    'pcol_01M5ATEF311YVS30BV6Q6Y121E':['r','1581166397057-235af2b3c6dd','center','Tournevis','Plats, cruciformes, Torx, isolés 1000V ou de précision : trouvez le tournevis adapté à chaque vis et à chaque métier.','مفكّات','مسطّحة، صليبية، توركس، معزولة 1000 فولت أو دقيقة: اختر المفكّ المناسب لكل برغي ولكل مهنة.'],
    'pcol_01M7WNZ62PZR1W11G1MM0YYA97':['r','1645449781249-27c94448f6f7','center','Pinces','Pinces universelles, coupantes, à bec long, à dénuder ou multiprises : une prise sûre et une coupe nette.','كمّاشات','كمّاشات متعددة الاستعمال، قاطعة، بمنقار طويل، لتقشير الأسلاك أو قابلة للضبط: قبضة متينة وقصّ نظيف.'],
    'pcol_01M843AMQF4YC8CZ27ZMV0ZYJS':['r','1630943092426-bd59e28aa361','center','Scies à main','Scies égoïnes, à métaux et à onglet pour des coupes droites et précises dans le bois, le métal et le PVC.','مناشير يدوية','مناشير للخشب والمعادن والزوايا لقصّ مستقيم ودقيق في الخشب والحديد والبلاستيك.'],
    'pcol_01M842QE7MEFYWJYC1CJ5XB1KQ':['r','1760376789494-1fb4641cd596','center','Ciseaux et cutters','Cutters, lames de rechange et ciseaux robustes pour couper carton, câble, moquette et plastique.','مقصّات وقاطعات','قاطعات (كاتر)، شفرات احتياطية ومقصّات متينة لقصّ الكرتون والكوابل والموكيت والبلاستيك.'],
    'pcol_01M86P1ASNR7KR7PA8Z5EC8ER4':['r','1672659605632-895c18f09563','center','Clés et douilles','Clés plates, mixtes, à cliquet et coffrets de douilles pour serrer et desserrer en toute confiance.','مفاتيح ورؤوس ربط','مفاتيح مسطّحة ومركّبة، مفاتيح بالسقاطة وعلب رؤوس ربط للشدّ والفكّ بكل ثقة.'],
    'pcol_01M5HBJ2GC8FY36J911Q7YWTDH':['m','1621905251918-48416bd8575a','40% 30%','Électricien','Pinces isolées 1000V, dénudeuses, tournevis testeurs : l’équipement de l’électricien pour travailler vite et en sécurité.','الكهربائي','كمّاشات معزولة 1000 فولت، مقشّرات أسلاك ومفكّات اختبار: عدّة الكهربائي للعمل بسرعة وأمان.'],
    'pcol_01M5HBMQJMKF2BP2RYT63KV9QT':['m','1581090466619-e945d2e2980e','center','Électronicien','Mini-pinces, tournevis de précision et outils fins pour la réparation de cartes, téléphones et petits appareils.','فنّي الإلكترونيك','كمّاشات صغيرة، مفكّات دقيقة وأدوات رفيعة لتصليح البطاقات الإلكترونية والهواتف والأجهزة الصغيرة.'],
    'pcol_01M5HACKXDT9GPX2EMXS2F26SK':['m','1771340012319-0b4fca008b54','60% 50%','Mécanicien','Pinces à circlips, multiprises, clés et douilles : tout pour l’entretien et la réparation automobile.','الميكانيكي','كمّاشات الحلقات، كمّاشات قابلة للضبط، مفاتيح ورؤوس ربط: كل ما يلزم لصيانة وتصليح السيارات.'],
    'pcol_01M5HBHC6M6K2SG17FWN6SYR3X':['m','1687422810663-c316494f725a','55% 40%','Menuisier','Tenailles, scies à main, tournevis et outils de précision pour la découpe, l’assemblage et la finition du bois.','النجّار','كلّابات، مناشير يدوية، مفكّات وأدوات دقيقة لقصّ وتركيب وتشطيب الخشب.'],
    'pcol_01M5HAD7BXTCYFCMEVQZ0E0AFN':['m','1615774925655-a0e97fc85c14','center','Bobinier / Maintenance','Outils isolés et pinces de précision pour le rebobinage des moteurs et la maintenance industrielle.','البوبيناج والصيانة','أدوات معزولة وكمّاشات دقيقة لإعادة لفّ المحرّكات والصيانة الصناعية.'],
    'pcol_01M5HBNDK869W67FW18KZT9Y0Z':['m','1728379891769-5429538b17fc','center','Artisan créateur','Tournevis de précision et petits outils pour les créations en bois, cuir et bijouterie.','الحرفي المبدع','مفكّات دقيقة وأدوات صغيرة لأعمال الخشب والجلد والمجوهرات.'],
    'pcol_01M5HBNY7J12KPN0ZT2537WXZZ':['m','1646082276009-bb35409086ed','center','Plâtrier','Cutters, scies et outils de coupe pour plaques de plâtre, faux plafonds et finitions.','عامل الجبس','قاطعات، مناشير وأدوات قصّ لألواح الجبس والأسقف المستعارة والتشطيب.'],
    'pcol_01M5HBGP8N19BYE6WND2JTSWGA':['m','1676210134188-4c05dd172f89','center','Plombier / Chauffagiste','Pinces multiprises, clés et outils de serrage pour les installations sanitaires et le chauffage.','السبّاك والتدفئة','كمّاشات قابلة للضبط، مفاتيح وأدوات شدّ لتركيبات السباكة والتدفئة.'],
    'pcol_01M5HACXSM9FQXFMNQYD7WG3YP':['m','1738162837672-de9d735a9b90','center','Tôlier','Pinces, cisailles et outils de frappe pour le travail de la tôle et la carrosserie.','السمكري','كمّاشات، مقصّات صفائح وأدوات طرق لأعمال الصفائح وهيكل السيارات.'],
    'pcol_01M8CP49T5E1EW2WEF3XSJ4MQP':['r','1771340012319-0b4fca008b54','center','Mécanique & Auto','Clés à filtre, outils de vidange et outillage d’atelier pour l’entretien et la réparation des véhicules.','الميكانيك والسيارات','مفاتيح الفلتر وأدوات تغيير الزيت وعدّة الورشة لصيانة السيارات وإصلاحها.'],
    'pcol_01M8CP4F2YHBWEWB3J3SHHW6DF':['r','1771340012319-0b4fca008b54','center','Outils de vidange','Des outils pour vidanger l’huile moteur proprement et rapidement.','أدوات تغيير الزيت','أدوات لتغيير زيت المحرك بسرعة ونظافة.'],
    'pcol_01M8CP45P298ZPCZM8S0GY73P0':['r','1771340012319-0b4fca008b54','center','Clés à filtre et à bougies','Des clés pour déposer et serrer filtres à huile et bougies sans abîmer les pièces.','مفاتيح الفلتر والشمعات','مفاتيح لفكّ فلاتر الزيت والشمعات وشدّها دون إتلاف القطع.'],
    'pcol_01M8CP4CK33C6FNTQCX31ARN4M':['r','1770763233593-74dfd0da7bf0','center','Outillage électroportatif','Visseuses et outils électriques pour travailler plus vite à l’atelier comme sur chantier.','أدوات كهربائية محمولة','مفكّات كهربائية وأدوات كهربائية للعمل بسرعة في الورشة وفي الورش.'],
    'pcol_01M8CP4S7PHSKT2BGGWJ1451ST':['r','1770763233593-74dfd0da7bf0','center','Visseuses et tournevis électriques','Visseuses et tournevis électriques pour visser et dévisser sans effort.','مفكّات براغي كهربائية','مفكّات براغي كهربائية للربط والفك دون جهد.'],
    'pcol_01M8CP47B1CMG7GNY4ZE1J9MEX':['r','1522322512347-a0e57fd1744c','center','Consommables, Accessoires & Pièces','Embouts, douilles à choc, consommables de soudure et accessoires pour vos outils.','مستلزمات وملحقات وقطع الغيار','لقم ورؤوس صدم ومستلزمات اللحام وملحقات لأدواتك.'],
    'pcol_01M8CP47RBMPZCAVH7R4NNZ735':['r','1522322512347-a0e57fd1744c','center','Embouts et douilles à choc','Embouts de vissage et douilles à choc pour visseuses et boulonneuses.','لقم ورؤوس صدم','لقم ربط ورؤوس صدم للمفكّات وآلات ربط البراغي.'],
    'pcol_01M8CP46W86HWK16F9MDVVBAK7':['r','1522322512347-a0e57fd1744c','center','Consommables de soudure','Les consommables pour vos travaux de soudure, à l’atelier et sur chantier.','مستلزمات اللحام','مستلزمات أشغال اللحام في الورشة وفي الورش.'],
    'pcol_01M8CP4PZ0MQGMFZ9KM3N7ARCS':['r','1672659605632-895c18f09563','center','Clés à cliquet','Clés à cliquet pour serrer et desserrer rapidement, même dans les endroits étroits.','مفاتيح السقاطة','مفاتيح سقاطة للشدّ والفكّ بسرعة حتى في الأماكن الضيّقة.'],
    'pcol_01M8P4ND0MBK388GYX8JJ5X5FK':['r','1771340012319-0b4fca008b54','center','Câbles de démarrage','Boosters de démarrage et câbles pour relancer une batterie à plat, au garage comme sur la route.','كوابل التشغيل','معزّزات تشغيل وكوابل لإعادة تشغيل البطارية الفارغة، في الورشة أو على الطريق.'],
    'pcol_01M8P4NDKH20W3VECTWV55YHYQ':['r','1522322512347-a0e57fd1744c','center','Disques, meules et abrasifs','Brosses métalliques, blocs de ponçage et abrasifs pour décaper, poncer et nettoyer les surfaces.','أقراص وأحجار وكاشطات','فرش معدنية وكتل صنفرة وكاشطات لإزالة الصدأ والطلاء وصنفرة الأسطح وتنظيفها.'],
    'pcol_01M8PA2S1TG07H03C326GGM0F0':['r','1621905251918-48416bd8575a','center','Électricité','Adaptateurs, prises et accessoires électriques pour la maison et l’atelier.','الكهرباء','محوّلات ومآخذ وملحقات كهربائية للمنزل والورشة.'],
    'pcol_01M8PA2RQM9GFJR3F3P8XHK757':['r','1764422743505-97c9ea0e43f2','center','Machines & Équipement lourd','Aspirateurs et machines d’atelier pour les gros travaux et le nettoyage du chantier.','الآلات والمعدات الثقيلة','مكانس كهربائية وآلات ورشة للأشغال الكبيرة وتنظيف الورش.'],
    'pcol_01M8P4NE666ZWNAZ5EY0R9TD3X':['r','1774365294150-5d6051b6c53a','center','Maison, Jardin & Saisons','Outils de jardin, rangement et petits équipements pour la maison et l’extérieur.','المنزل والحديقة والمواسم','أدوات الحديقة والترتيب وتجهيزات صغيرة للمنزل والفضاء الخارجي.'],
    'pcol_01M8P6BF2SXY9VYHJQJY0V7DDG':['r','1522322512347-a0e57fd1744c','center','Mandrins et adaptateurs','Adaptateurs hexagonaux, raccords rapides et accessoires pour équiper perceuses et visseuses.','ظروف ومحوّلات','محوّلات سداسية ووصلات سريعة وملحقات لتجهيز المثاقب والمفكات الكهربائية.'],
    'pcol_01M8P4NETKYZ0TB8SYVE5NSBNE':['r','1670645948769-aee9ff92d59f','center','Mesure et traçage','Balances et instruments de mesure pour peser, mesurer et tracer avec précision.','قياس وتخطيط','موازين وأدوات قياس للوزن والقياس والتخطيط بدقة.'],
    'pcol_01M8P6BF8YFEWZQW2MJKEPK2RK':['r','1774365294150-5d6051b6c53a','center','Outillage de jardin','Sécateurs et scies d’élagage pour tailler les arbres et entretenir le jardin.','أدوات البستنة','مقصّات ومناشير تقليم لتشذيب الأشجار والعناية بالحديقة.'],
    'pcol_01M8P4NH8MPF8HHRGS576JC9F5':['r','1676210134188-4c05dd172f89','center','Plomberie & Sanitaire','Clés et pinces serre-tube, coupe-tubes et joints pour installer et réparer la plomberie.','السباكة والصحي','مفاتيح وكماشات الأنابيب وقواطع الأنابيب والجوانات لتركيب السباكة وإصلاحها.'],
    'pcol_01M8P4NHX6V6MECN8E5ZPVRTF0':['r','1779791250933-a7f2d709ffc1','center','Protection & Sécurité (EPI)','Équipements de protection individuelle pour travailler en sécurité : pieds, oreilles et voies respiratoires.','الحماية والسلامة (معدات الوقاية)','معدات الحماية الفردية للعمل بأمان: حماية القدمين والأذنين والتنفس.'],
    'pcol_01M8P4NJCQESDSKX6WRVSFZ0KM':['r','1564226591723-659ff3852b2a','center','Quincaillerie & Fixation','Cadenas, verrous et quincaillerie pour sécuriser portes, portails et rangements.','الخردوات والتثبيت','أقفال ومزاليج وخردوات لتأمين الأبواب والبوابات وأماكن التخزين.'],
    'pcol_01M8P4NJXS74F9JCXQ75ZHR3X3':['r','1564226591723-659ff3852b2a','center','Serrures et verrous','Cadenas et verrous robustes pour sécuriser portes, portails et armoires.','أقفال ومزاليج','أقفال ومزاليج متينة لتأمين الأبواب والبوابات والخزائن.'],
    /* 2026-12-02: sections creees apres le 30/11 (controle mensuel: 9 sans banniere). Photo = celle du rayon (tableau S). */
    'pcol_01M8PT68GAER112115BEMA738T':['r','1770763233593-74dfd0da7bf0','center','Batteries et chargeurs','Batteries lithium-ion, batteries au plomb et chargeurs rapides pour vos outils sans fil et vos équipements.','بطاريات وشواحن','بطاريات ليثيوم ورصاص وشواحن سريعة لأدواتك اللاسلكية ومعداتك.'],
    'pcol_01M8PT691SRYBR1HFWY65090DT':['r','1770763233593-74dfd0da7bf0','center','Boulonneuses et clés à choc','Clés à chocs pneumatiques et boulonneuses sans fil pour serrer et desserrer les écrous les plus résistants.','آلات ربط البراغي','مفاتيح صدمية هوائية وآلات ربط لاسلكية لشدّ وفكّ أصعب الصواميل.'],
    'pcol_01M8PT6H6VJGSPW7N9VMADHS37':['r','1770763233593-74dfd0da7bf0','center','Perforateurs et marteaux piqueurs','Perforateurs et marteaux piqueurs pour percer et démolir le béton et la maçonnerie.','مثقّبات وهدّامات','مثقّبات ومطارق هدم لحفر الخرسانة والبناء وتكسيرها.'],
    'pcol_01M8PT6AJCWA34KJ8EDMP69598':['r','1771340012319-0b4fca008b54','center','Clés en croix et démonte-pneus','Clés en croix, démonte-pneus et démonte-obus pour changer une roue et entretenir les pneus.','مفاتيح صليبية وفكّ الإطارات','مفاتيح صليبية وأدوات فكّ الإطارات والصمامات لتغيير العجلة والعناية بالإطارات.'],
    'pcol_01M8PT6FXTNSDG8EJBYVY97HD3':['r','1771340012319-0b4fca008b54','center','Outils moteur et diagnostic','Testeurs, clés de pompe à injection et outils de démontage pour diagnostiquer et réparer le moteur.','أدوات المحرك والتشخيص','فاحصات ومفاتيح مضخة الحقن وأدوات فكّ لتشخيص المحرك وإصلاحه.'],
    'pcol_01M8PT6A1YJJ9R9BWN18EFEC03':['r','1670645948769-aee9ff92d59f','center','Cloueurs et agrafeuses manuels','Agrafeuses manuelles robustes pour fixer tissus, cartons, isolants et fines baguettes.','مسدسات المسامير والدبابيس','دبّاسات يدوية متينة لتثبيت القماش والكرتون والعوازل والقضبان الرفيعة.'],
    'pcol_01M8PT6DFS8K61EKJ57TD5GGKG':['r','1670645948769-aee9ff92d59f','center','Maçonnerie et carrelage','Coupe-verre, cales de nivellement et outils pour la pose de carrelage et les petits travaux de maçonnerie.','بناء وتبليط','قاطعات زجاج وأسافين تسوية وأدوات لتركيب البلاط وأشغال البناء الصغيرة.'],
    'pcol_01M8PT6FBVKCDY4FT26R7NVWTK':['r','1676210134188-4c05dd172f89','center','Outils de plomberie','Coupe-tubes pour cuivre et PVC et outils pour couper et préparer les tuyaux proprement.','أدوات السباكة','قواطع أنابيب للنحاس وPVC وأدوات لقطع الأنابيب وتجهيزها بإتقان.'],
    'pcol_01M8PT6GEQACMX6ME60XTMNQT1':['r','1562259949-e8e7689d7828','center','Peinture & Droguerie','Colles, adhésifs et produits de droguerie pour réparer, coller et finir vos travaux.','الدهان والمواد الكيميائية','غراء ولواصق ومواد كيميائية للإصلاح واللصق وتشطيب أشغالك.'],
    /* 2026-12-11: 8 sections sans banniere (outil gratuit du site). Textes = produits presents; noms AR = menu (32-zmar3). */
    'pcol_01M9GDYQ3RBDEQJX4VTPWTQ0X2':['r','1771340012319-0b4fca008b54','center','Arrache et extracteurs','Arrache-rotules et arrache-roulements pour déposer rotules, roulements et pièces serrées sans les abîmer.','نازعات ومستخرجات','نازعات المفاصل والمحامل لفكّ المفاصل الكروية والمحامل والقطع المشدودة دون إتلافها.'],
    'pcol_01M9GDYR7N6FS9V51AR1F43HG3':['r','1670645948769-aee9ff92d59f','center','Coffrets multi-outils','Coffrets et caisses à outils complets : douilles, clés, pinces et même perceuse, tout l’outillage réuni dans une seule mallette.','حقائب متعددة الأدوات','علب وصناديق أدوات كاملة: رؤوس ربط ومفاتيح وكمّاشات وحتى مثقاب، كل العدّة في حقيبة واحدة.'],
    'pcol_01M9GDYSD4T3950085P4W5KC9V':['r','1771340012319-0b4fca008b54','center','Crics et chandelles','Crics hydrauliques et électriques et coffrets de dépannage 12V pour soulever un véhicule et changer une roue en sécurité.','رافعات وحوامل','رافعات هيدروليكية وكهربائية وعلب إسعاف 12 فولت لرفع السيارة وتغيير العجلة بأمان.'],
    'pcol_01M9GDYSNS7MEGSH00WBCBX5Z8':['r','1774365294150-5d6051b6c53a','center','Cuisine et salle de bain','Balances de cuisine, ciseaux, aiguiseurs et clés multifonctions d’évier pour la cuisine et la salle de bain.','المطبخ والحمّام','موازين مطبخ ومقصّات ومسنّات سكاكين ومفاتيح متعددة الوظائف للمغاسل، للمطبخ والحمّام.'],
    'pcol_01M9GDYSXQT8RK39KFYGW8W9P9':['r','1621905251918-48416bd8575a','center','Fiches et multiprises','Adaptateurs de prise et adaptateurs secteur 220V pour brancher vos appareils en toute sécurité.','قوابس وموزّعات','محوّلات مآخذ ومحوّلات تيار 220 فولت لتوصيل أجهزتك بأمان.'],
    'pcol_01M9GDYT7788DKEA4077EVM8NM':['r','1522322512347-a0e57fd1744c','center','Forets, mèches et burins','Burins plats de mécanicien et burins SDS MAX pour marteau piqueur, pour tailler, décaper et démolir.','رؤوس حفر ومثاقب وأزاميل','أزاميل مسطّحة للميكانيكي وأزاميل SDS MAX لمطرقة الهدم، للنحت والتقشير والهدم.'],
    'pcol_01M9GDYWR6S4CRN6PHG1579FVB':['r','1779791250933-a7f2d709ffc1','center','Protection des pieds','Bottes de sécurité montantes à embout acier pour protéger vos pieds à l’atelier et sur le chantier.','حماية القدمين','أحذية سلامة عالية بمقدّمة فولاذية لحماية قدميك في الورشة وفي مواقع البناء.'],
    'pcol_01M9GDYY32JZ2FTHRJ7GRSSKK5':['r','1621905251918-48416bd8575a','center','Transformateurs et alimentations','Adaptateurs secteur AC/DC 220V vers 6V ou 12V, fiche 5,5 x 2,5 mm, pour alimenter vos petits appareils.','محوّلات ومزوّدات طاقة','محوّلات تيار AC/DC من 220 فولت إلى 6 أو 12 فولت بقابس 5.5 × 2.5 مم لتغذية أجهزتك الصغيرة.'],
    'pcol_01M9K2Q6YGPXAX6XZJ9H5GPSCS':['r','1621905251918-48416bd8575a','center','Accessoires de câblage','Connecteurs à visser et connecteurs rapides pour raccorder et isoler vos fils électriques, en lots de 100 pièces.','ملحقات التوصيل','موصلات لولبية وموصلات سريعة لربط الأسلاك الكهربائية وعزلها، في علب من 100 قطعة.'],
    'pcol_01M9K2Q83Z4HGACYKDYHM2C5XM':['r','1564226591723-659ff3852b2a','center','Cordes','Cordes torsadées en polypropylène, de plusieurs diamètres et longueurs, pour attacher, tirer et arrimer.','حبال','حبال مجدولة من البولي بروبيلين بأقطار وأطوال مختلفة للربط والشدّ والتثبيت.'],
    'pcol_01M9K7553DN34330S352AXPKFX':['r','1670645948769-aee9ff92d59f','center','Sculpture, gravure et cuir','Ciseaux à bois à lame tranchante pour la menuiserie et la sculpture, du dégrossissage à la finition.','نحت وحفر وجلد','أزاميل خشب بشفرة حادّة للنجارة والنحت، من التشكيل الأوّلي إلى التشطيب.'],
    'pcol_01M9Q9JMVW8JT2C5W7KJ3256FM':['r','1564226591723-659ff3852b2a','center','Poulies et accessoires de portail','Poulies doubles pour portails coulissants, en plusieurs diamètres, pour un portail qui glisse facilement sur son rail.','بكرات وملحقات البوابات','بكرات مزدوجة للبوابات المنزلقة بأقطار مختلفة، لبوابة تنزلق بسهولة على سكّتها.'],
    'pcol_01M9Q9JGMBXSXQTT47T47NPQZK':['r','1770763233593-74dfd0da7bf0','center','Débroussailleuses','Disques, têtes à fil et fils nylon pour débroussailleuse, pour couper les herbes hautes et les broussailles.','آلات قصّ الأعشاب','أقراص ورؤوس خيط وخيوط نايلون لآلات قصّ الأعشاب، لقصّ الأعشاب العالية والأحراش.'],
    'pcol_01M9Q9JDBPJZJ6XP4FHC0B46K0':['r','1774365294150-5d6051b6c53a','center','Arrosage','Enrouleurs, dévidoirs et tuyaux pour arroser le jardin et nettoyer les extérieurs.','الري','بكرات وخراطيم لسقي الحديقة وتنظيف الفضاءات الخارجية.'],
  };
  window.__zmbC=C; /* lu par zmy (fil d'Ariane) */
  /* rayons a venir: une photo par section du menu (index zmr), le nom vient de l'URL */
  var S=['1661447133325-a4a73386b9e4','1670645948769-aee9ff92d59f','1770763233593-74dfd0da7bf0','1764422743505-97c9ea0e43f2','1522322512347-a0e57fd1744c','1779791250933-a7f2d709ffc1','1621905251918-48416bd8575a','1676210134188-4c05dd172f89','1564226591723-659ff3852b2a','1771340012319-0b4fca008b54','1562259949-e8e7689d7828','1774365294150-5d6051b6c53a'];
  var WA='213556676694';
  var SOON=AR
    ? {k:'قسم قريباً :', d:'نحن نجهّز هذا القسم حالياً. إذا كنت تبحث عن منتج معيّن اطلبه منا على واتساب ونوفّره لك.', b:'💬 اطلب منتجاً عبر واتساب', t:'وفي انتظار ذلك، إليك أدواتنا المتوفرة :', w:'السلام عليكم ZED Mi Toolz، أبحث عن : '}
    : {k:'Rayon bientôt disponible :', d:'Nous préparons ce rayon. Vous cherchez un produit précis ? Demandez-le-nous sur WhatsApp, nous vous le trouvons.', b:'💬 Demander un produit sur WhatsApp', t:'En attendant, voici nos outils disponibles :', w:'Bonjour ZED Mi Toolz, je recherche : '};
  function esc(x){ return String(x).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }
  function photo(id,w){ return U+id+String.fromCharCode(63)+'auto=format&fit=crop&q=70&w='+w; }
  function cat(){ try{ return new URLSearchParams(location.search).get('category')||''; }catch(e){ return ''; } }
  function soonParams(){
    try{ var p=new URLSearchParams(location.search); var n=p.get('zmr'); if(n===null) return null;
      var i=parseInt(n,10); if(isNaN(i)||i<0||i>=S.length) i=0;
      var t=(p.get('t')||'').trim(); if(!t) return null;
      return {i:i, t:t}; }catch(e){ return null; }
  }
  var ban=null, desc=null, shown=null;
  // 2026-12-23 : la place de la banniere est gardee en CSS des le premier affichage (telephone, 23-zmb.css) ; on dit
  // tout de suite s'il n'y en aura pas (categorie sans banniere) ou si c'est une page « bientot », avant l'arrivee des produits.
  function etat(){ var de=document.documentElement, sp=soonParams();
    de.classList.toggle('zmb-soon-on', !!sp); de.classList.toggle('zmb-non', !sp && !C[cat()]); }
  try{ etat(); }catch(e){}
  function render(id,c){
    var K=AR?KA:KF, name=AR?c[5]:c[3], d=AR?c[6]:c[4];
    if(!ban){ ban=document.createElement('div'); ban.id='zmb'; if(AR) ban.className='rtl'; desc=document.createElement('p'); desc.id='zmb-d'; if(AR) desc.className='rtl'; }
    ban.setAttribute('aria-label', name);
    ban.innerHTML='<img alt="" src="'+photo(c[1],1400)+'" srcset="'+photo(c[1],800)+' 800w, '+photo(c[1],1400)+' 1400w" sizes="(max-width:920px) 100vw, 80vw" style="object-position:'+c[2]+'">'
      +'<div class="zb-edge"></div><div class="zb-pan"></div>'
      +'<div class="zb-tx"><div class="zb-k">'+esc(K[c[0]])+'</div><div class="zb-n">'+esc(name)+'</div></div>'
      +'<div class="zb-w">ZED Mi</div>';
    desc.textContent=d;
    desc.className=(AR?'rtl':'');
    shown=id;
  }
  function renderSoon(s){
    var ph=S[s.i];
    if(!ban){ ban=document.createElement('div'); ban.id='zmb'; if(AR) ban.className='rtl'; desc=document.createElement('p'); desc.id='zmb-d'; if(AR) desc.className='rtl'; }
    ban.setAttribute('aria-label', s.t);
    ban.innerHTML='<img alt="" src="'+photo(ph,1400)+'" srcset="'+photo(ph,800)+' 800w, '+photo(ph,1400)+' 1400w" sizes="(max-width:920px) 100vw, 80vw" style="object-position:center">'
      +'<div class="zb-edge"></div><div class="zb-pan"></div>'
      +'<div class="zb-tx"><div class="zb-n">'+esc(s.t)+'</div></div>'
      +'<div class="zb-w">ZED Mi</div>';
    desc.className='zmb-soon'+(AR?' rtl':'');
    desc.innerHTML='<span class="zs-d">'+esc(SOON.d)+'</span>'
      +'<a class="zs-b" target="_blank" rel="noopener" href="https://wa.me/'+WA+String.fromCharCode(63)+'text='+encodeURIComponent(SOON.w+s.t)+'">'+esc(SOON.b)+'</a>'
      ;
    shown='soon:'+s.i+':'+s.t;
  }
  var zmCaches=[];
  function zmShow(){ for(var i=0;i<zmCaches.length;i++){ try{ zmCaches[i].style.removeProperty('display'); }catch(e){} } zmCaches=[]; }
  function zmHide(box,h){
    zmShow();
    var k=box.children, i, el;
    for(i=0;i<k.length;i++){ el=k[i]; if(el===ban||el===desc||el===h) continue; el.style.setProperty('display','none','important'); zmCaches.push(el); }
    var w=box.parentElement, cl=w&&w.querySelector('.category-list');
    if(cl){ cl.style.setProperty('display','none','important'); zmCaches.push(cl); }
  }
  // filet de 23-zmb.css : si la liste des categories (telephone) n'est pas la 8 s apres l'en-tete de la liste, on rend sa place
  var t0Liste=0, finListe=0;
  function liste(){ if(finListe) return; var L='.block-product-list--with-categories ';
    if(document.querySelector(L+'.category-list__mobile')){ finListe=1; return; }
    if(!document.querySelector(L+'.product-list__header-item')) return;
    if(!t0Liste) t0Liste=Date.now();
    else if(Date.now()-t0Liste>8000){ finListe=1; document.documentElement.classList.add('zm-liste-fin'); } }
  function tick(){
    try{ etat(); liste(); }catch(e){}
    var box=document.querySelector('.block-product-list__content-container');
    var h=box && box.querySelector('.block-product-list__category');
    if(!box || !h){ return; }
    var sp=soonParams();
    if(sp){
      var key='soon:'+sp.i+':'+sp.t;
      if(shown!==key) renderSoon(sp);
      if(h.textContent!==sp.t) h.textContent=sp.t;
      place(box,h);
      zmHide(box,h);
      return;
    }
    zmShow();
    var id=cat(), c=C[id];
    /* titre: enlever le prefixe "Metier :", "Empreinte :" ... */
    var t=h.textContent;
    if(t.indexOf(':')>-1){ var clean = c ? (AR?c[5]:c[3]) : t.split(':').slice(1).join(':').trim(); if(clean && t!==clean) h.textContent=clean; }
    if(!c){ if(ban && ban.parentNode) ban.parentNode.removeChild(ban); if(desc && desc.parentNode) desc.parentNode.removeChild(desc); shown=null; return; }
    if(shown!==id) render(id,c);
    place(box,h);
  }
  function place(box,h){
    if(window.innerWidth<=920 && box.parentElement){
      /* telephone: le titre est cache et la recherche/tri passent avant -> banniere tout en haut */
      var w=box.parentElement;
      if(ban.parentNode!==w || w.firstElementChild!==ban) w.insertBefore(ban, w.firstElementChild);
      if(ban.nextElementSibling!==desc) w.insertBefore(desc, ban.nextSibling);
      return;
    }
    if(ban.parentNode!==box || ban.nextElementSibling!==h) box.insertBefore(ban,h);
    if(desc.parentNode!==box || h.nextElementSibling!==desc) box.insertBefore(desc,h.nextSibling);
  }
  function go(){ zmEvery(tick,600); }
  if(document.readyState==='complete') setTimeout(go,1000); else window.addEventListener('load',function(){ setTimeout(go,1000); });
})();
}catch(e){ if(window.console) console.warn("zm bundle: 24-zmb.js", e); }

/* ==== 26-zmp.js ==== */
try{
// source: Custom code Hostinger, snapshot 2026-11-30, element 26
(function(){
  if(window.__zmp) return; window.__zmp=1;
  var API='https://api-ecommerce.hostinger.com/store/scha_01M3931K9MMVP784KCNSDE98X3/';
  var CDN='https://cdn.zyrosite.com/';
  function isAR(){ return location.pathname.indexOf('/ar')===0; }
  try{ if(isAR()) sessionStorage.setItem('zm-lang','ar'); else if(location.pathname==='/'||document.querySelector('.block-product-list')) sessionStorage.setItem('zm-lang','fr'); }catch(e){}
  function langAR(){ if(isAR()) return true; try{ return sessionStorage.getItem('zm-lang')==='ar'; }catch(e){ return false; } }
  function img(u,w){ if(!u) return ''; return u.indexOf(CDN)===0 ? CDN+'cdn-cgi/image/format=auto,w='+w+',h='+w+',fit=scale-down/'+u.slice(CDN.length) : u; }
  function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }

  /* ---- donnees boutique (catalogue partage 001-zmdata) ---- */
  var DATA=null, loading=false;
  // 2026-12-23 : catalogue partage (001-zmdata), telecharge une seule fois, apres l'affichage de la page.
  // Il ne contient pas les descriptions : celle du produit affiche est lue a part (desc()).
  function fmt(n){ var s=Math.round(n).toLocaleString('fr-FR').replace(/\u202f|\u00a0/g,' '); return langAR()? s+' دج' : s+' DA'; }
  function load(cb){
    if(DATA) return cb(DATA);
    if(loading) return; loading=true;
    window.zmCatalogue(function(C){
      DATA={p:C.p.map(function(x){ return {id:x.id, s:x.s, t:x.t, st:x.st, d:'', i:x.i, c:x.c, m:fmt(x.m), sku:x.sku}; }), c:C.c};
      loading=false; cb(DATA);
    });
  }
  var DESC={};   // description du produit affiche : un petit appel (≈ 3 Ko) au lieu de tout le catalogue
  function desc(p, cb){
    if(DESC[p.id]!=null){ p.d=DESC[p.id]; return cb(); }
    fetch(API+'products/'+encodeURIComponent(p.s)+'?field=slug').then(function(r){ return r.json(); })
      .then(function(j){ var x=(j&&j.product)||j||{}; DESC[p.id]=x.description||''; p.d=DESC[p.id]; cb(); })
      .catch(function(){ DESC[p.id]=''; cb(); });
  }
  /* le prix est calcule avant le cache : recalcule la devise selon la langue courante */
  function price(p){ return langAR()? p.m.replace(/ DA$/,' دج') : p.m.replace(/ دج$/,' DA'); }

  /* ---- fleche retour ---- */
  var back;
  function home(){ var p=location.pathname; return p==='/'||p==='/ar'||p==='/ar/'; }
  function backBtn(){
    if(!back){
      back=document.createElement('button'); back.id='zmp-back'; back.type='button';
      back.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg><span></span>';
      back.addEventListener('click',function(){
        var same=false; try{ same=document.referrer && new URL(document.referrer).origin===location.origin; }catch(e){}
        if(same && history.length>1) history.back(); else location.href=langAR()?'/ar':'/';
      });
      document.body.appendChild(back);
      /* visible en haut de page et des qu'on remonte ; cache quand on descend (ne couvre pas le contenu) */
      var lastY=window.scrollY||0;
      window.addEventListener('scroll',function(){ var y=window.scrollY||0;
        if(y<150 || y<lastY-6) back.classList.remove('zh'); else if(y>lastY+6) back.classList.add('zh');
        lastY=y; },{passive:true});
    }
    var ar=langAR(); back.classList.toggle('rtl',ar);
    var bl=ar?'رجوع':'Retour', bs=back.querySelector('span'); if(bs.textContent!==bl) bs.textContent=bl; if(back.getAttribute('aria-label')!==bl) back.setAttribute('aria-label',bl);
    var h=document.querySelector('.top-blocks--sticky')||document.querySelector('header');
    var top=h?Math.max(8,h.getBoundingClientRect().bottom):90;
    back.style.top=(top+12)+'px';
    back.style.display=home()?'none':'flex';
  }

  /* ---- cartes : 2e photo au survol ---- */
  function cards(D){
    var by={}; D.p.forEach(function(p){ by[p.s]=p; });
    document.querySelectorAll('a.product-list__link[href]').forEach(function(a){
      var w=a.querySelector('.product-list-item__image-wrapper'); if(!w) return;
      var s=(a.getAttribute('href')||'').split('?')[0].replace(/\/+$/,'').split('/').pop();
      if(w.getAttribute('data-zmp')===s) return;
      var old=w.querySelector('.zmp-alt'); if(old) old.remove();
      w.setAttribute('data-zmp',s);
      var p=by[s]; if(!p || p.i.length<2) return;
      var im=document.createElement('img'); im.className='zmp-alt'; im.loading='lazy'; im.alt=''; im.src=img(p.i[1],400); w.appendChild(im);
    });
  }

  /* ---- fiche produit ---- */
  function similar(D,p){
    var size={}; D.p.forEach(function(x){ x.c.forEach(function(id){ size[id]=(size[id]||0)+1; }); });
    var cats=p.c.filter(function(id){ var t=D.c[id]||''; return t && t.indexOf(' : ')<0; }).sort(function(a,b){ return size[a]-size[b]; });
    for(var k=0;k<cats.length;k++){
      var L=D.p.filter(function(x){ return x.id!==p.id && x.c.indexOf(cats[k])>=0; });
      if(L.length>=4 || k===cats.length-1) return L;
    }
    return [];
  }
  function specs(D,p,ar){
    var rows=[], g={};
    var K=ar?{'Type':'النوع','Longueur':'الطول','Usage':'الاستعمال','Conditionnement':'التعبئة','Métier':'الحرفة','Matière':'المادة','Taille':'المقاس','Embout':'رأس اللقمة','Alimentation':'التغذية','Puissance':'القدرة','Tension':'الجهد','Diamètre':'القطر','Marque':'العلامة','Référence':'المرجع','Catégorie':'الفئة'}:{};
    var tr=function(k){ return K[k]||k; };
    var cats=[];
    p.c.forEach(function(id){ var t=D.c[id]||''; var i=t.indexOf(' : ');
      if(i>0){ var k=t.slice(0,i).trim(), v=t.slice(i+3).trim(); (g[k]=g[k]||[]).push(v); } else if(t) cats.push(t); });
    var m=p.sku && p.t.match(new RegExp('([A-Z][A-Z0-9&\\-]{1,})\\s+'+p.sku.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\s*$'));
    if(m && !/^\d/.test(m[1])) rows.push([tr('Marque'),m[1]]);
    if(p.sku) rows.push([tr('Référence'),p.sku]);
    if(cats.length) rows.push([tr('Catégorie'),cats.join(', ')]);
    Object.keys(g).forEach(function(k){ rows.push([tr(k),g[k].join(', ')]); });
    return rows;
  }
  function descParts(d){
    /* certaines descriptions arrivent en HTML (<p>, <br>) : on garde les paragraphes, on retire les balises */
    if(/<[a-z][^>]*>/i.test(d)){ var tx=document.createElement('textarea');
      tx.innerHTML=d.replace(/<\s*br\s*\/?>/gi,'\n').replace(/<\/(p|div|li|h[1-6])\s*>/gi,'\n').replace(/<[^>]+>/g,''); d=tx.value; }
    var ps=d.split(/\n\s*\n|\n/).map(function(s){return s.trim();}).filter(Boolean);
    var fr=[], ar=[]; ps.forEach(function(s){ (/[\u0600-\u06FF]/.test(s.replace(/[A-Za-z0-9]/g,'')) && (s.match(/[\u0600-\u06FF]/g)||[]).length>s.length/4 ? ar : fr).push(s); });
    return {fr:fr, ar:ar};
  }
  function para(s){ /* "[emoji] Mot clé : explication" -> emoji dans un rond (comme Livraison & paiement) + mot clé en gras */
    var em='', mm=s.match(/^(\S+)\s+/u); /* emoji = premier mot (FE0F, drapeaux, ZWJ, teintes, touches 1️⃣) */
    if(mm && /[\p{Extended_Pictographic}\p{Regional_Indicator}⃣]/u.test(mm[1]) && !/[A-Za-z0-9À-ɏ؀-ۿ]{2}/u.test(mm[1])){ em=mm[1]; s=s.slice(mm[0].length); } else mm=null;
    var m=s.match(/^([^:]{3,60})\s:\s(.+)$/), body= m ? '<b>'+esc(m[1])+' :</b> '+esc(m[2]) : esc(s);
    return em ? '<p class="zp-li"><i>'+em+'</i><span>'+body+'</span></p>' : '<p>'+body+'</p>'; }
  function build(D,p){
    var ar=langAR();
    var L=ar?{d:'الوصف',c:'المواصفات',l:'التوصيل والدفع',s:'منتجات مشابهة'}:{d:'Description',c:'Caractéristiques',l:'Livraison & paiement',s:'Produits similaires'};
    var dp=descParts(p.d), body=(ar&&dp.ar.length?dp.ar:dp.fr.length?dp.fr:dp.ar);
    var desc='<h3 class="zp-h">'+esc(ar&&p.st?p.st:p.t)+'</h3>'+body.map(para).join('');
    var sp=specs(D,p,ar);
    var spec=sp.length?'<table>'+sp.map(function(r){return '<tr><td>'+esc(r[0])+'</td><td>'+esc(r[1])+'</td></tr>';}).join('')+'</table>':'';
    var liv=ar?
      '<ul class="zp-ok"><li><i>🚚</i><span><b>التوصيل إلى كل الولايات</b> عبر ZR Express، إلى المنزل أو إلى مكتب الشركة. <a class="zp-lk" href="#" data-zp="dlv">أسعار التوصيل حسب الولاية</a></span></li>'+
      '<li><i>💵</i><span><b>الدفع عند الاستلام</b>: تدفع عندما يصلك الطرد.</span></li>'+
      '<li><i>📦</i><span><b>تتبّع الطرد</b> برقم التتبّع في أي وقت. <a class="zp-lk" href="#" data-zp="trk">تتبّع طردي</a></span></li>'+
      '<li><i>🔁</i><span><b>الاستبدال والإرجاع ممكن</b>. <a class="zp-lk" href="/ar/politique-de-retour">سياسة الإرجاع</a></span></li>'+
      '<li><i>💬</i><span><b>سؤال عن هذا المنتج؟</b> <a class="zp-lk" target="_blank" rel="noopener" href="https://wa.me/213556676694?text='+encodeURIComponent('السلام عليكم، عندي سؤال عن: '+p.t)+'">راسلنا على واتساب</a></span></li>'+
      '<li><i>❓</i><span><a class="zp-lk" href="#faq">كل الأسئلة الشائعة</a></span></li></ul>'
      :
      '<ul class="zp-ok"><li><i>🚚</i><span><b>Livraison dans toutes les wilayas</b> par ZR Express, à domicile ou au bureau. <a class="zp-lk" href="#" data-zp="dlv">Tarifs par wilaya</a></span></li>'+
      '<li><i>💵</i><span><b>Paiement à la livraison</b> : vous payez à la réception du colis.</span></li>'+
      '<li><i>📦</i><span><b>Suivi du colis</b> avec votre numéro de suivi. <a class="zp-lk" href="#" data-zp="trk">Suivre mon colis</a></span></li>'+
      '<li><i>🔁</i><span><b>Échange et retour possibles</b>. <a class="zp-lk" href="/politique-de-retour">Politique de retour</a></span></li>'+
      '<li><i>💬</i><span><b>Une question sur ce produit ?</b> <a class="zp-lk" target="_blank" rel="noopener" href="https://wa.me/213556676694?text='+encodeURIComponent('Bonjour ZED Mi Toolz, une question sur : '+p.t)+'">Écrivez-nous sur WhatsApp</a></span></li>'+
      '<li><i>❓</i><span><a class="zp-lk" href="#faq">Toutes les questions fréquentes</a></span></li></ul>';
    var tabs=[['d',L.d,desc]]; if(spec) tabs.push(['c',L.c,spec]); tabs.push(['l',L.l,liv]);
    var sim=similar(D,p), simH='';
    if(sim.length){
      var card=function(x){ var t=ar&&x.st?x.st:x.t;
        return '<a class="zp-card" href="/'+esc(x.s)+'"'+(ar&&x.st?' dir="rtl"':'')+'><div class="zp-img"><img loading="lazy" alt="'+esc(x.t)+'" src="'+esc(img(x.i[0],300))+'">'+
          (x.i[1]?'<img class="b" loading="lazy" alt="" src="'+esc(img(x.i[1],300))+'">':'')+'</div><div class="zp-t">'+esc(t)+'</div><div class="zp-p">'+esc(price(x))+'</div></a>'; };
      simH='<div class="zp-sim"><h2>'+L.s+'</h2><div class="zp-track">'+sim.map(card).join('')+'</div></div>';
    }
    var el=document.createElement('section'); el.id='zmp'; if(ar) el.className='rtl'; el.setAttribute('data-path',location.pathname);
    el.innerHTML='<div class="zp-tabs">'+tabs.map(function(t,i){return '<button type="button" class="zp-tab'+(i?'':' on')+'" data-k="'+t[0]+'">'+t[1]+'</button>';}).join('')+'</div>'+
      tabs.map(function(t,i){return '<div class="zp-pane'+(i?'':' on')+'" data-k="'+t[0]+'">'+t[2]+'</div>';}).join('')+simH;
    el.addEventListener('click',function(e){
      var b=e.target.closest('.zp-tab');
      if(b){ el.querySelectorAll('.zp-tab,.zp-pane').forEach(function(x){ x.classList.toggle('on', x.getAttribute('data-k')===b.getAttribute('data-k')); }); return; }
      var a=e.target.closest('[data-zp]');
      if(a){ e.preventDefault(); var k=a.getAttribute('data-zp');
        window.scrollTo({top:0,behavior:'smooth'});
        setTimeout(function(){
          if(k==='dlv'){ var d=document.getElementById('zmdlv-btn'); if(d) d.click(); return; }
          var c=[].slice.call(document.querySelectorAll('[data-zmh="trk"]'));
          document.querySelectorAll('iframe').forEach(function(f){ try{ c=c.concat([].slice.call(f.contentDocument.querySelectorAll('[data-zmh="trk"]'))); }catch(x){} });
          var v=c.filter(function(x){ return x.getClientRects().length && x.offsetParent!==null; })[0]||c[0];
          if(v && window.zmOpenTrack) window.zmOpenTrack(v);
        },350); }
    });
    return el;
  }
  function marquee(track){
    if(track.__zm) return; track.__zm=1;
    if(track.scrollWidth<=track.clientWidth+20){ track.style.justifyContent='center'; return; }
    track.innerHTML+=track.innerHTML; /* boucle infinie */
    var pause=false, last=0, pos=0, SPEED=26; /* px/s : lent */
    ['mouseenter','touchstart','pointerdown','focusin'].forEach(function(ev){ track.addEventListener(ev,function(){ pause=true; },{passive:true}); });
    ['mouseleave','touchend','pointerup','focusout'].forEach(function(ev){ track.addEventListener(ev,function(){ pos=track.scrollLeft; setTimeout(function(){ pause=false; },ev==='mouseleave'?0:2500); },{passive:true}); });
    function step(ts){
      if(!document.body.contains(track)) return;
      var dt=last?Math.min(ts-last,64):0; last=ts;
      if(!pause){ var half=track.scrollWidth/2; pos+=SPEED*dt/1000; if(pos>=half) pos-=half; track.scrollLeft=pos; }
      else pos=track.scrollLeft>=track.scrollWidth/2?track.scrollLeft-track.scrollWidth/2:track.scrollLeft;
      requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  function productPage(D){
    var ex=document.getElementById('zmp');
    if(ex && ex.getAttribute('data-path')!==location.pathname){ ex.remove(); ex=null; }
    var w=document.querySelector('.block-product-wrapper'); if(!w){ if(ex) ex.remove(); return; }
    if(ex) return;
    var s=decodeURIComponent(location.pathname.replace(/^\/+|\/+$/g,'').split('/').pop());
    var p=null; D.p.forEach(function(x){ if(x.s===s) p=x; }); if(!p) return;
    var blk=w; while(blk.parentElement && !blk.parentElement.classList.contains('page__blocks')) blk=blk.parentElement;
    if(!blk.parentElement) return;
    if(p.d==='' && DESC[p.id]==null){ if(!p.__dl){ p.__dl=1; desc(p, function(){ productPage(D); }); } return; }
    if(document.getElementById('zmp')) return;
    var el=build(D,p); blk.parentElement.insertBefore(el, blk.nextSibling);
    var tr=el.querySelector('.zp-track'); if(tr) setTimeout(function(){ marquee(tr); },300);
  }

  /* « Vous aimerez aussi – قد يعجبك أيضًا » : un seul titre selon la langue + la bande des similaires y defile */
  function related(){
    var R=document.querySelector('.block-product__related-products'); if(!R) return;
    var h=R.querySelector('h3.block-product-list__category'), ar=langAR();
    if(h){
      if(!h.getAttribute('data-zmo-t')) h.setAttribute('data-zmo-t',h.textContent.trim());
      var o=h.getAttribute('data-zmo-t'), parts=o.split(/\s+[\u2013\u2014-]\s+/);
      var fr=parts.filter(function(x){ return !/[\u0600-\u06FF]/.test(x); })[0], at=parts.filter(function(x){ return /[\u0600-\u06FF]/.test(x); })[0];
      var want=(ar?at:fr)||o; if(h.textContent!==want) h.textContent=want;
      h.setAttribute('dir',ar?'rtl':'ltr');
    }
    var box=document.getElementById('zmp-rel');
    if(!box){ var sim=document.querySelector('#zmp .zp-sim'); if(!sim) return; box=document.createElement('div'); box.id='zmp-rel'; if(ar) box.className='rtl'; box.appendChild(sim); }
    if(!R.contains(box)){ var c=(h&&h.parentElement)||R; if(h) c.insertBefore(box,h.nextSibling); else c.appendChild(box); }
    R.classList.add('zmp-on');
  }

  function tick(){
    try{ backBtn(); }catch(e){}
    // la 2e photo au survol n'existe que sur un ecran avec souris : sur telephone, les listes n'ont pas besoin du catalogue
    var hover=!window.matchMedia || matchMedia('(hover: hover)').matches;
    var need=(hover && document.querySelector('a.product-list__link')) || document.querySelector('.block-product-wrapper') || document.getElementById('zmp');
    if(!need) return;
    load(function(D){ try{ cards(D); }catch(e){} try{ productPage(D); }catch(e){} try{ related(); }catch(e){} });
  }
  function go(){ zmEvery(tick,700); }
  if(document.readyState==='complete') setTimeout(go,1200); else window.addEventListener('load',function(){ setTimeout(go,1200); });
})();
}catch(e){ if(window.console) console.warn("zm bundle: 26-zmp.js", e); }

/* ==== 28-zmo.js ==== */
try{
// source: Custom code Hostinger, snapshot 2026-11-30, element 28
(function(){
  if(window.__zmo) return; window.__zmo=1;
  var W=[[1,"Adrar","أدرار",1400,1080],[2,"Chlef","الشلف",850,580],[3,"Laghouat","الأغواط",950,680],[4,"Oum El Bouaghi","أم البواقي",850,580],[5,"Batna","باتنة",850,580],[6,"Béjaïa","بجاية",850,580],[7,"Biskra","بسكرة",950,680],[8,"Béchar","بشار",1000,730],[9,"Blida","البليدة",800,580],[10,"Bouira","البويرة",850,580],[11,"Tamanrasset","تمنراست",1700,1280],[12,"Tébessa","تبسة",900,580],[13,"Tlemcen","تلمسان",750,580],[14,"Tiaret","تيارت",800,580],[15,"Tizi Ouzou","تيزي وزو",850,580],[16,"Alger","الجزائر",650,480],[17,"Djelfa","الجلفة",950,680],[18,"Jijel","جيجل",850,580],[19,"Sétif","سطيف",850,580],[20,"Saïda","سعيدة",750,580],[21,"Skikda","سكيكدة",850,580],[22,"Sidi Bel Abbès","سيدي بلعباس",750,580],[23,"Annaba","عنابة",850,580],[24,"Guelma","قالمة",850,580],[25,"Constantine","قسنطينة",850,580],[26,"Médéa","المدية",800,580],[27,"Mostaganem","مستغانم",700,530],[28,"M'Sila","المسيلة",900,680],[29,"Mascara","معسكر",750,580],[30,"Ouargla","ورقلة",1000,730],[31,"Oran","وهران",750,580],[32,"El Bayadh","البيض",1200,780],[33,"Illizi","إليزي",0,0],[34,"Bordj Bou Arreridj","برج بوعريريج",850,580],[35,"Boumerdès","بومرداس",800,580],[36,"El Tarf","الطارف",900,580],[37,"Tindouf","تندوف",0,0],[38,"Tissemsilt","تيسمسيلت",850,580],[39,"El Oued","الوادي",1000,730],[40,"Khenchela","خنشلة",850,580],[41,"Souk Ahras","سوق أهراس",850,580],[42,"Tipaza","تيبازة",850,580],[43,"Mila","ميلة",850,580],[44,"Aïn Defla","عين الدفلى",800,580],[45,"Naâma","النعامة",1000,680],[46,"Aïn Témouchent","عين تموشنت",500,430],[47,"Ghardaïa","غرداية",950,680],[48,"Relizane","غليزان",800,580],[49,"Timimoun","تيميمون",1400,1080],[50,"Bordj Badji Mokhtar","برج باجي مختار",0,0],[51,"Ouled Djellal","أولاد جلال",1000,680],[52,"Béni Abbès","بني عباس",1200,1080],[53,"In Salah","عين صالح",1700,1280],[54,"In Guezzam","عين قزام",1700,0],[55,"Touggourt","تقرت",1000,730],[56,"Djanet","جانت",0,0],[57,"El M'Ghair","المغير",1000,0],[58,"El Meniaa","المنيعة",1000,730]];
  var WA='213556676694', KP='zm_profile_v1';
  var API='https://api-ecommerce.hostinger.com/store/scha_01M3931K9MMVP784KCNSDE98X3/';
  function isAR(){ if(location.pathname.indexOf('/ar')===0) return true; try{ return sessionStorage.getItem('zm-lang')==='ar'; }catch(e){ return false; } }
  var FR={order:'Finaliser ma commande',items:'Votre panier',sub:'Sous-total',fee:'Livraison estimée',tot:'Total estimé',name:'Nom et prénom',phone:'Téléphone',wil:'Wilaya',choose:'Choisir la wilaya',na:'non desservie',addr:'Commune / adresse',mode:'Livraison',dom:'À domicile',desk:'Au bureau ZR Express',
    go:'Envoyer ma commande sur WhatsApp',note:'Paiement à la livraison. WhatsApp s\'ouvre avec votre commande déjà écrite : il suffit d\'appuyer sur Envoyer.',need:'Remplissez le nom, le téléphone et la wilaya.',phErr:'Numéro de téléphone invalide (ex. 0555 12 34 56).',
    okT:'Votre commande est prête dans WhatsApp',okD:'Appuyez sur « Envoyer » dans WhatsApp pour nous la transmettre. Nous vous répondons pour la confirmer.',again:'Rouvrir WhatsApp',empty:'Votre panier est vide.',
    btn:'Commander sur WhatsApp',buy:'Acheter maintenant',cod:'Paiement à la livraison · frais selon la wilaya',
    waHead:'🛒 Nouvelle commande ZED Mi Toolz',lN:'Nom',lP:'Téléphone',lW:'Wilaya',lA:'Adresse',lM:'Livraison',lS:'Sous-total',lF:'Livraison estimée',lT:'Total estimé',pay:'Paiement à la livraison',
    ask:'Bonjour ZED Mi Toolz, je suis intéressé(e) par : ',avail:' Est-il disponible ?',more:'Plus de choix sur WhatsApp',moreAsk:'Bonjour ZED Mi Toolz, je cherche des produits de la gamme : ',badgeW:'Commander',badgeP:'Voir le produit'};
  var AR_={order:'إتمام الطلب',items:'سلّتك',sub:'المجموع',fee:'التوصيل (تقديري)',tot:'الإجمالي التقديري',name:'الاسم واللقب',phone:'رقم الهاتف',wil:'الولاية',choose:'اختر الولاية',na:'غير مخدومة',addr:'البلدية / العنوان',mode:'التوصيل',dom:'إلى المنزل',desk:'إلى مكتب ZR Express',
    go:'أرسل طلبي عبر واتساب',note:'الدفع عند الاستلام. يُفتح واتساب وطلبك مكتوب جاهز: اضغط فقط على «إرسال».',need:'املأ الاسم والهاتف والولاية.',phErr:'رقم الهاتف غير صحيح (مثال 0555123456).',
    okT:'طلبك جاهز في واتساب',okD:'اضغط «إرسال» في واتساب ليصلنا الطلب. سنرد عليك لتأكيده.',again:'أعد فتح واتساب',empty:'سلّتك فارغة.',
    btn:'اطلب عبر واتساب',buy:'اشترِ الآن',cod:'الدفع عند الاستلام · التوصيل حسب الولاية',
    waHead:'🛒 طلب جديد ZED Mi Toolz',lN:'الاسم',lP:'الهاتف',lW:'الولاية',lA:'العنوان',lM:'التوصيل',lS:'المجموع',lF:'التوصيل التقديري',lT:'الإجمالي التقديري',pay:'الدفع عند الاستلام',
    ask:'السلام عليكم ZED Mi Toolz، أريد هذا المنتج: ',avail:' هل هو متوفر؟',more:'خيارات أكثر عبر واتساب',moreAsk:'السلام عليكم ZED Mi Toolz، أبحث عن منتجات من قسم: ',badgeW:'اطلب',badgeP:'عرض المنتج'};
  function T(){ return isAR()?AR_:FR; }
  function ld(k,d){ try{ var v=JSON.parse(localStorage.getItem(k)); return v||d; }catch(e){ return d; } }
  function sv(k,v){ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} }
  function el(t,c,x){ var e=document.createElement(t); if(c) e.className=c; if(x!=null) e.textContent=x; return e; }
  function wrow(c){ for(var i=0;i<W.length;i++){ if(String(W[i][0])===String(c)) return W[i]; } return null; }
  function da(n){ return Math.round(n).toLocaleString('fr-FR').replace(/ | /g,' ')+(isAR()?' دج':' DA'); }
  function num(s){ var m=String(s||'').replace(/\s/g,'').replace(/,/g,'.').match(/[\d.]+/); return m?parseFloat(m[0]):0; }
  function waOpen(text){ var u='https://wa.me/'+WA+'?text='+encodeURIComponent(text); var w=null; try{ w=window.open(u,'_blank','noopener'); }catch(e){} if(!w) location.href=u; }

  /* ---------- fenetre ---------- */
  var ov, pn;
  function modal(title){
    if(!ov){
      ov=el('div'); ov.id='zmo-ov'; pn=el('div'); pn.id='zmo-p'; ov.appendChild(pn); document.body.appendChild(ov);
      ov.addEventListener('click',function(e){ if(e.target===ov) close(); });
      document.addEventListener('keydown',function(e){ if(e.key==='Escape') close(); });
    }
    pn.className=isAR()?'rtl':''; pn.innerHTML='';
    var h=el('div','zo-h'); h.appendChild(el('b',null,title)); var x=el('button','zo-x','×'); x.type='button'; x.addEventListener('click',close); h.appendChild(x); pn.appendChild(h);
    var b=el('div','zo-b'); pn.appendChild(b); ov.classList.add('on'); return b;
  }
  function close(){ if(ov) ov.classList.remove('on'); }

  /* ---------- commande depuis le panier ---------- */
  function cartItems(){
    var out=[];
    document.querySelectorAll('.cart__list-item').forEach(function(li){
      var t=li.querySelector('.cart__title'), q=li.querySelector('input.quantity-picker__amount, input'), p=li.querySelector('.cart__price');
      if(!t) return; var qty=parseInt(q&&q.value,10)||1;
      out.push({t:t.textContent.trim(), q:qty, p:num(p&&p.textContent)*qty});
    });
    return out;
  }
  function orderForm(over){
    var L=T(), items=over||cartItems(); var b=modal(L.order);
    if(!items.length){ b.appendChild(el('p',null,L.empty)); return; }
    var sub=0;
    b.appendChild(el('div','zo-l',L.items)).style.fontWeight='800';
    items.forEach(function(it){ sub+=it.p; var r=el('div','zo-it'); r.appendChild(el('span',null,it.t+' × '+it.q)); r.appendChild(el('span',null,da(it.p))); b.appendChild(r); });
    var pr=ld(KP,{});
    function f(lbl,node){ b.appendChild(el('label','zo-l',lbl)); b.appendChild(node); return node; }
    var nm=el('input'); nm.type='text'; nm.autocomplete='name'; nm.value=pr.name||''; f(L.name,nm);
    var ph=el('input'); ph.type='tel'; ph.autocomplete='tel'; ph.inputMode='tel'; ph.style.direction='ltr'; ph.value=pr.phone||''; f(L.phone,ph);
    var se=el('select'); var o0=el('option',null,L.choose); o0.value=''; se.appendChild(o0);
    W.forEach(function(r){ var o=el('option',null,(r[0]<10?'0':'')+r[0]+' - '+(isAR()?r[2]:r[1])+(r[3]?'':' ('+L.na+')')); o.value=r[0]; if(!r[3]) o.disabled=true; se.appendChild(o); });
    se.value=pr.wil||''; f(L.wil,se);
    var ad=el('input'); ad.type='text'; ad.autocomplete='street-address'; ad.value=pr.addr||''; f(L.addr,ad);
    b.appendChild(el('label','zo-l',L.mode));
    var md=el('div','zo-md');
    [['dom',L.dom],['desk',L.desk]].forEach(function(m){ var l=el('label'); var r=el('input'); r.type='radio'; r.name='zmo-mode'; r.value=m[0]; if((pr.mode||'dom')===m[0]) r.checked=true; r.addEventListener('change',calc); l.appendChild(r); l.appendChild(document.createTextNode(m[1])); md.appendChild(l); });
    b.appendChild(md);
    var sm=el('div'); b.appendChild(sm);
    var err=el('div','zo-err'); b.appendChild(err);
    var go=el('button','zo-go','💬 '+L.go); go.type='button'; b.appendChild(go);
    b.appendChild(el('div','zo-n',L.note));
    function mode(){ var r=md.querySelector('input:checked'); return r?r.value:'dom'; }
    function fee(){ var r=wrow(se.value); if(!r) return null; return mode()==='desk'?r[4]:r[3]; }
    function line(a,v,c){ var d=el('div','zo-sum'+(c?' '+c:'')); d.appendChild(el('span',null,a)); d.appendChild(el('span',null,v)); return d; }
    function calc(){ sm.innerHTML=''; sm.appendChild(line(L.sub,da(sub))); var fv=fee(); if(fv){ sm.appendChild(line(L.fee,da(fv))); sm.appendChild(line(L.tot,da(sub+fv),'zo-tot')); } }
    se.addEventListener('change',calc); calc();
    go.addEventListener('click',function(){
      var d={name:nm.value.trim(), phone:ph.value.replace(/[\s.-]/g,''), wil:se.value, addr:ad.value.trim(), mode:mode()};
      if(!d.name||!d.phone||!d.wil){ err.textContent=L.need; err.style.display='block'; return; }
      if(!/^(0[5-7]\d{8}|\+?213[5-7]\d{8})$/.test(d.phone)){ err.textContent=L.phErr; err.style.display='block'; ph.focus(); return; }
      err.style.display='none'; sv(KP,d);
      var r=wrow(d.wil), fv=fee(), lines=[L.waHead,''];
      items.forEach(function(it,i){ lines.push((i+1)+') '+it.t+' × '+it.q+' = '+da(it.p)); });
      lines.push('', L.lS+' : '+da(sub)); if(fv){ lines.push(L.lF+' : '+da(fv)); lines.push(L.lT+' : '+da(sub+fv)); }
      lines.push('', L.lN+' : '+d.name, L.lP+' : '+d.phone, L.lW+' : '+(r?(isAR()?r[2]:r[1]):''));
      if(d.addr) lines.push(L.lA+' : '+d.addr);
      lines.push(L.lM+' : '+(d.mode==='desk'?L.desk:L.dom), L.pay);
      var text=lines.join('\n'); waOpen(text);
      b.innerHTML=''; var ok=el('div','zo-ok'); ok.appendChild(el('i',null,'✅')); ok.appendChild(el('b',null,L.okT)); ok.appendChild(el('p',null,L.okD));
      var ag=el('button','zo-go','💬 '+L.again); ag.type='button'; ag.addEventListener('click',function(){ waOpen(text); }); ok.appendChild(ag); b.appendChild(ok);
    });
  }
  document.addEventListener('click',function(e){
    var t=e.target&&e.target.closest&&e.target.closest('.cart__checkout-button');
    if(!t) return; e.preventDefault(); e.stopImmediatePropagation(); orderForm();
  },true);
  function cartSkin(){
    var L=T(), b=document.querySelector('.cart__checkout-button');
    var open=!!(b && b.getClientRects().length && b.getBoundingClientRect().width>0);
    document.body.classList.toggle('zmo-cart',open);
    if(!b) return;
    b.classList.add('zmo-wa');
    if(b.textContent.trim()!==L.btn){ var s=b.querySelector('span,p'); (s||b).textContent=L.btn; }
    document.querySelectorAll('.cart__footer *').forEach(function(x){
      if(x.children.length) return; var s=x.textContent.trim();
      if(/Frais de port|calcul|الشحن/i.test(s) && s!==L.cod) x.textContent=L.cod;
      if(/Paiement sécurisé|دفع آمن/i.test(s)) x.style.display='none';
    });
    var lock=document.querySelector('.cart__footer svg'); if(lock && lock.closest('.cart__text--centered')) lock.closest('.cart__text--centered').style.display='none';
  }

  /* ---------- cartes de l'accueil ---------- */
  var PROD=null, plo=false;
  function prods(cb){
    if(PROD) return cb(PROD);
    /* 2026-12-23 : catalogue partage (001-zmdata), telecharge une seule fois pour tous les blocs */
    if(plo) return; plo=true;
    window.zmCatalogue(function(C){
      PROD=C.p.map(function(p){ return [p.id, (p.t||'').toLowerCase(), (p.sku||'').toUpperCase()]; });
      plo=false; cb(PROD);
    });
  }
  function match(title){
    var toks=(title.toUpperCase().match(/[A-Z0-9-]*\d[A-Z0-9-]*/g)||[]).filter(function(t){ return t.length>=4 && /[0-9]/.test(t); });
    var lt=title.toLowerCase().replace(/\s+/g,' ').trim();
    for(var i=0;i<PROD.length;i++){ var p=PROD[i];
      if(p[2] && toks.indexOf(p[2])>=0) return p[0];
      if(p[1]===lt) return p[0]; }
    return null;
  }
  /* demande du proprietaire 2026-11-25 : plus de badge vert ni de bouton WhatsApp dans les rangees ;
     seule une carte qui correspond a un vrai produit de la boutique reste cliquable (vers sa fiche) */
  var CARD_CSS='.product-card[data-zmo^="prod_"]{cursor:pointer;transition:transform .2s,box-shadow .2s}.product-card[data-zmo^="prod_"]:hover{transform:translateY(-3px);box-shadow:0 8px 18px rgba(0,0,0,.14)}'+
    '.voir-plus-bar{visibility:hidden!important}';
  function rows(){
    document.querySelectorAll('iframe').forEach(function(f){
      var d; try{ d=f.contentDocument; }catch(e){ return; } if(!d || !d.querySelector('.product-card')) return;
      if(!d.getElementById('zmo-cc')){ var s=d.createElement('style'); s.id='zmo-cc'; s.textContent=CARD_CSS; (d.head||d.body).appendChild(s); }
      d.querySelectorAll('.product-card').forEach(function(c){
        if(c.getAttribute('data-zmo')) return;
        var t=((c.querySelector('.product-title')||{}).textContent||'').trim(); if(!t) return;
        var id=match(t); c.setAttribute('data-zmo', id||'none');
        if(id) c.addEventListener('click',function(){ window.top.location.href='/product-redirect/'+id; });
      });
    });
  }

  /* ---------- pages info (pied de page) ---------- */
  var INFO={
    fr:{
      qui:['Qui sommes-nous ?','<p><b>ZED Mi Toolz</b> est une boutique en ligne algérienne d\'outillage pour les professionnels et le bricolage : tournevis, pinces, clés et douilles, outillage à main et électroportatif.</p><p>Nous livrons dans toutes les wilayas desservies par <b>ZR Express</b>, à domicile ou au bureau, avec <b>paiement à la livraison</b>.</p><p>Notre équipe vous répond sur WhatsApp au <a href="https://wa.me/213556676694" target="_blank" rel="noopener">0556 67 66 94</a>, de 8 h à 18 h, 6 jours sur 7.</p>'],
      ret:['Politique de retour','<p><b>Échange ou retour possible.</b> Si votre produit arrive endommagé, défectueux ou ne correspond pas à votre commande :</p><p>1. Contactez-nous sur <a href="https://wa.me/213556676694" target="_blank" rel="noopener">WhatsApp</a> dès la réception du colis.<br>2. Envoyez une photo du produit et votre numéro de suivi.<br>3. Nous vous indiquons la marche à suivre pour l\'échange ou le retour.</p><p>Gardez le produit et son emballage d\'origine en bon état.</p>']
    },
    ar:{
      qui:['من نحن؟','<p><b>ZED Mi Toolz</b> متجر جزائري على الإنترنت لأدوات المحترفين والأشغال المنزلية: مفكّات، كمّاشات، مفاتيح ولقم، عدّة يدوية وأدوات كهربائية.</p><p>نوصّل إلى كل الولايات التي تخدمها <b>ZR Express</b>، إلى المنزل أو إلى المكتب، و<b>الدفع عند الاستلام</b>.</p><p>فريقنا يرد عليك في واتساب على الرقم <a href="https://wa.me/213556676694" target="_blank" rel="noopener">0556676694</a> من 8 صباحاً إلى 6 مساءً، 6 أيام في الأسبوع.</p>'],
      ret:['سياسة الإرجاع','<p><b>الاستبدال أو الإرجاع ممكن.</b> إذا وصلك المنتج متضرراً أو معيباً أو غير مطابق لطلبك:</p><p>1. راسلنا على <a href="https://wa.me/213556676694" target="_blank" rel="noopener">واتساب</a> عند استلام الطرد.<br>2. أرسل صورة المنتج ورقم التتبّع.<br>3. نشرح لك خطوات الاستبدال أو الإرجاع.</p><p>احتفظ بالمنتج وتغليفه الأصلي في حالة جيدة.</p>']
    }
  };
  function infoKind(a){
    var h=(a.getAttribute('href')||'').toLowerCase(), t=(a.textContent||'').toLowerCase().replace(/[ً-ْـ]/g,'');
    if(/qui-sommes|qui sommes|من نحن/.test(h+' '+t)) return 'qui';
    if(/politique|retour|سياسة الإرجاع|الارجاع|الإرجاع/.test(h+' '+t) && !/tarif/.test(t)) return 'ret';
    if(/question|faq|الأسئلة|الاسئلة/.test(h+' '+t)) return 'faq';
    return null;
  }
  function showInfo(k){ if(k==='faq'){ location.hash='faq'; return; } /* 40-zmfaq */ var c=INFO[isAR()?'ar':'fr'][k]; var b=modal(c[0]); var w=el('div','zo-info'); w.innerHTML=c[1]; b.appendChild(w); }
  function hookInfo(doc){
    if(doc.__zmoInfo) return; doc.__zmoInfo=1;
    doc.addEventListener('click',function(e){
      var a=e.target&&e.target.closest&&e.target.closest('a'); if(!a) return;
      var h=a.getAttribute('href')||''; if(/^https?:\/\/(?!zedmitoolz)/.test(h) || /^#./.test(h)) return;
      var k=infoKind(a); if(!k) return;
      if(!(h==='#' || /qui-sommes|politique-de-retour|questions-frequentes|faq/.test(h))) return;
      e.preventDefault(); e.stopPropagation(); showInfo(k);
    },true);
  }

  /* total du panier dans l'en-tete (Hostinger affiche toujours 0.0 DA) */
  function headTotal(){
    var a=null; try{ a=JSON.parse(localStorage.getItem('shopping-cart-items')||'null'); }catch(e){}
    var P=a&&a.payload; if(!Array.isArray(P)) return;
    var s=0; P.forEach(function(x){ var v=x&&x.variants&&x.variants[0], pr=v&&v.prices&&v.prices[0]; if(pr) s+=(pr.sale_amount!=null?pr.sale_amount:pr.amount)/Math.pow(10,(pr.currency&&pr.currency.decimal_digits)||2); });
    var f=Math.round(s).toLocaleString('fr-FR').replace(/\u202f|\u00a0/g,' ')+' ';
    document.querySelectorAll('.block-header-cart__cart-text').forEach(function(t){ var n=t.textContent.replace(/\d[\d.,\s\u202f\u00a0]*/, f); if(n!==t.textContent) t.textContent=n; });
  }
  /* « Acheter maintenant » : commande directe de ce seul produit (sans passer par le panier) */
  function buyNow(){
    var bw=document.querySelector('.block-product__button-wrapper'); if(!bw) return;
    var L=T(), ex=bw.querySelector('.zmo-buy');
    if(ex){ if(ex.textContent!==L.buy) ex.textContent=L.buy; return; }
    var b=document.createElement('button'); b.type='button'; b.className='zmo-buy'; b.textContent=L.buy;
    b.addEventListener('click',function(e){
      e.preventDefault();
      var t=((document.querySelector('.block-product__title')||{}).textContent||'').trim();
      var qi=document.querySelector('.block-product__quantity-wrapper input'); var q=parseInt(qi&&qi.value,10)||1;
      var pu=num((document.querySelector('.block-product__price')||{}).textContent);
      orderForm([{t:t, q:q, p:pu*q}]);
    });
    bw.appendChild(b);
  }
  function tick(){
    try{ cartSkin(); }catch(e){}
    try{ headTotal(); }catch(e){}
    try{ buyNow(); }catch(e){}
    try{ hookInfo(document); document.querySelectorAll('iframe').forEach(function(f){ try{ if(f.contentDocument && f.contentDocument.body) hookInfo(f.contentDocument); }catch(e){} }); }catch(e){}
    try{ var has=false; document.querySelectorAll('iframe').forEach(function(f){ try{ if(!has && f.contentDocument && f.contentDocument.querySelector('.product-card:not([data-zmo])')) has=true; }catch(e){} }); if(has) prods(function(){ rows(); }); }catch(e){}
    try{ if(location.pathname.indexOf('/ar')===0 && document.documentElement.lang!=='ar') document.documentElement.lang='ar'; }catch(e){}
  }
  function go(){ zmEvery(tick,800); }
  if(document.readyState==='complete') setTimeout(go,1300); else window.addEventListener('load',function(){ setTimeout(go,1300); });
})();
}catch(e){ if(window.console) console.warn("zm bundle: 28-zmo.js", e); }

/* ==== 30-zmcat.js ==== */
try{
// source: Custom code Hostinger, snapshot 2026-11-30, element 30
(function(){
  if(window.__zmcat) return; window.__zmcat=1;
  var D={"fr":[["Par métier",[["/tournevis?category=pcol_01M5HBJ2GC8FY36J911Q7YWTDH","Électricien"],["/tournevis?category=pcol_01M5HBMQJMKF2BP2RYT63KV9QT","Électronicien"],["/tournevis?category=pcol_01M5HBGP8N19BYE6WND2JTSWGA","Plombier / Chauffagiste"],["/tournevis?category=pcol_01M5HBHC6M6K2SG17FWN6SYR3X","Menuisier"],["/tournevis?category=pcol_01M5HACKXDT9GPX2EMXS2F26SK","Mécanicien"],["/tournevis?category=pcol_01M5HACXSM9FQXFMNQYD7WG3YP","Tôlier"],["/tournevis?category=pcol_01M5HBNY7J12KPN0ZT2537WXZZ","Plâtrier"],["/tournevis?category=pcol_01M5HBNDK869W67FW18KZT9Y0Z","Artisan Créateur"],["/tournevis?category=pcol_01M5HAD7BXTCYFCMEVQZ0E0AFN","Bobinier / Maintenance"],["/tournevis?zmr=0&t=Soudeur%20/%20Ferronnier","Soudeur / Ferronnier"]]],["Outillage à main",[["/tournevis?category=pcol_01M5ATEF311YVS30BV6Q6Y121E","Tournevis"],["/tournevis?category=pcol_01M7WNZ62PZR1W11G1MM0YYA97","Pinces"],["/tournevis?zmr=1&t=Clés%20et%20douilles","Clés et douilles"],["/tournevis?zmr=1&t=Étaux%20et%20serre-joints","Étaux et serre-joints"],["/tournevis?zmr=1&t=Coffrets%20multi-outils","Coffrets multi-outils"],["/tournevis?zmr=1&t=Scies%20à%20main","Scies à main"],["/tournevis?zmr=1&t=Ciseaux%20et%20cutters","Ciseaux et cutters"],["/tournevis?zmr=1&t=Limes,%20râpes%20et%20rabots","Limes, râpes et rabots"],["/tournevis?zmr=1&t=Coupe-boulon","Coupe-boulon"],["/tournevis?zmr=1&t=Filetage%20et%20taraudage","Filetage et taraudage"]]],["Outillage électroportatif",[["/tournevis?zmr=2&t=Perceuses","Perceuses"],["/tournevis?category=pcol_01M5JJY4E8WSBBBNPTP3613DXF","Visseuses et tournevis électriques"],["/tournevis?zmr=2&t=Perforateurs%20et%20marteaux%20piqueurs","Perforateurs et marteaux piqueurs"],["/tournevis?zmr=2&t=Boulonneuses%20et%20clés%20à%20choc","Boulonneuses et clés à choc"],["/tournevis?zmr=2&t=Carotteuses","Carotteuses"],["/tournevis?zmr=2&t=Meuleuses","Meuleuses"],["/tournevis?zmr=2&t=Scies%20électriques","Scies électriques"],["/tournevis?zmr=2&t=Rainureuses","Rainureuses"],["/tournevis?zmr=2&t=Débroussailleuses","Débroussailleuses"],["/tournevis?zmr=2&t=Soudeuses%20de%20tubes%20(PPR)","Soudeuses de tubes (PPR)"]]],["Machines & Équipement lourd",[["/tournevis?zmr=3&t=Compresseurs%20d’air","Compresseurs d’air"],["/tournevis?zmr=3&t=Groupes%20électrogènes","Groupes électrogènes"],["/tournevis?zmr=3&t=Motopompes","Motopompes"],["/tournevis?zmr=3&t=Pompes%20à%20eau%20et%20surpresseurs","Pompes à eau et surpresseurs"],["/tournevis?zmr=3&t=Scies%20à%20onglet","Scies à onglet"],["/tournevis?zmr=3&t=Scies%20sur%20table","Scies sur table"],["/tournevis?zmr=3&t=Scies%20à%20ruban","Scies à ruban"],["/tournevis?zmr=3&t=Tronçonneuses%20à%20métaux","Tronçonneuses à métaux"],["/tournevis?zmr=3&t=Postes%20à%20souder","Postes à souder"],["/tournevis?zmr=3&t=Fers%20à%20souder","Fers à souder"]]],["Consommables, Accessoires & Pièces",[["/tournevis?zmr=4&t=Forets,%20mèches%20et%20burins","Forets, mèches et burins"],["/tournevis?zmr=4&t=Fraises","Fraises"],["/tournevis?zmr=4&t=Scies%20cloches%20et%20trépans","Scies cloches et trépans"],["/tournevis?zmr=4&t=Lames%20de%20scie","Lames de scie"],["/tournevis?zmr=4&t=Disques,%20meules%20et%20abrasifs","Disques, meules et abrasifs"],["/tournevis?zmr=4&t=Embouts%20et%20douilles%20à%20choc","Embouts et douilles à choc"],["/tournevis?zmr=4&t=Mandrins%20et%20adaptateurs","Mandrins et adaptateurs"],["/tournevis?zmr=4&t=Buses%20et%20tiges","Buses et tiges"],["/tournevis?zmr=4&t=Agrafes,%20clous%20et%20rivets","Agrafes, clous et rivets"],["/tournevis?zmr=4&t=Consommables%20de%20soudure","Consommables de soudure"]]],["Protection & Sécurité (EPI)",[["/tournevis?zmr=5&t=Protection%20de%20la%20tête","Protection de la tête"],["/tournevis?zmr=5&t=Protection%20des%20yeux","Protection des yeux"],["/tournevis?zmr=5&t=Protection%20auditive","Protection auditive"],["/tournevis?zmr=5&t=Protection%20respiratoire","Protection respiratoire"],["/tournevis?zmr=5&t=Protection%20des%20mains","Protection des mains"],["/tournevis?zmr=5&t=Protection%20des%20pieds","Protection des pieds"],["/tournevis?zmr=5&t=Protection%20des%20genoux","Protection des genoux"],["/tournevis?zmr=5&t=Protection%20du%20corps","Protection du corps"],["/tournevis?zmr=5&t=Protection%20anti-chute","Protection anti-chute"],["/tournevis?zmr=5&t=Échelles%20et%20échafaudages","Échelles et échafaudages"]]],["Électricité",[["/tournevis?zmr=6&t=Fils%20électriques","Fils électriques"],["/tournevis?zmr=6&t=Câbles%20électriques","Câbles électriques"],["/tournevis?zmr=6&t=Gaines%20et%20tubes","Gaines et tubes"],["/tournevis?zmr=6&t=Goulottes%20et%20moulures","Goulottes et moulures"],["/tournevis?zmr=6&t=Boîtes%20de%20dérivation","Boîtes de dérivation"],["/tournevis?zmr=6&t=Prises%20de%20courant","Prises de courant"],["/tournevis?zmr=6&t=Interrupteurs","Interrupteurs"],["/tournevis?zmr=6&t=Boîtes%20d’encastrement","Boîtes d’encastrement"],["/tournevis?zmr=6&t=Fiches%20et%20multiprises","Fiches et multiprises"],["/tournevis?zmr=6&t=Sonnettes%20et%20carillons","Sonnettes et carillons"]]],["Plomberie & Sanitaire",[["/tournevis?zmr=7&t=Tubes%20et%20raccords%20PVC","Tubes et raccords PVC"],["/tournevis?zmr=7&t=Tubes%20et%20raccords%20multicouche","Tubes et raccords multicouche"],["/tournevis?zmr=7&t=Raccords%20en%20laiton","Raccords en laiton"],["/tournevis?zmr=7&t=Tubes%20et%20raccords%20galvanisés","Tubes et raccords galvanisés"],["/tournevis?zmr=7&t=Tubes%20aluminium","Tubes aluminium"],["/tournevis?zmr=7&t=Flexibles%20d’alimentation","Flexibles d’alimentation"],["/tournevis?zmr=7&t=Mitigeurs%20et%20mélangeurs","Mitigeurs et mélangeurs"],["/tournevis?zmr=7&t=Robinets","Robinets"],["/tournevis?zmr=7&t=Vannes%20et%20robinets%20d’arrêt","Vannes et robinets d’arrêt"],["/tournevis?zmr=7&t=Mécanismes%20de%20chasse%20d’eau","Mécanismes de chasse d’eau"]]],["Quincaillerie & Fixation",[["/tournevis?zmr=8&t=Chevilles%20et%20goujons%20d’ancrage","Chevilles et goujons d’ancrage"],["/tournevis?zmr=8&t=Vis%20à%20bois%20et%20agglo","Vis à bois et agglo"],["/tournevis?zmr=8&t=Vis%20auto-perceuses%20et%20tôle","Vis auto-perceuses et tôle"],["/tournevis?zmr=8&t=Vis%20à%20métaux","Vis à métaux"],["/tournevis?zmr=8&t=Tire-fonds","Tire-fonds"],["/tournevis?zmr=8&t=Boulons,%20écrous%20et%20rondelles","Boulons, écrous et rondelles"],["/tournevis?zmr=8&t=Tiges%20filetées%20et%20manchons","Tiges filetées et manchons"],["/tournevis?zmr=8&t=Entretoises%20et%20rivets","Entretoises et rivets"],["/tournevis?zmr=8&t=Câbles%20en%20acier","Câbles en acier"],["/tournevis?zmr=8&t=Serre-câbles%20et%20tendeurs","Serre-câbles et tendeurs"]]],["Mécanique & Auto",[["/tournevis?zmr=9&t=Crics%20et%20chandelles","Crics et chandelles"],["/tournevis?zmr=9&t=Clés%20à%20filtre%20et%20à%20bougies","Clés à filtre et à bougies"],["/tournevis?zmr=9&t=Clés%20en%20croix%20et%20démonte-pneus","Clés en croix et démonte-pneus"],["/tournevis?zmr=9&t=Arrache%20et%20extracteurs","Arrache et extracteurs"],["/tournevis?zmr=9&t=Outils%20de%20vidange","Outils de vidange"],["/tournevis?zmr=9&t=Outils%20de%20freinage","Outils de freinage"],["/tournevis?zmr=9&t=Câbles%20de%20démarrage","Câbles de démarrage"],["/tournevis?zmr=9&t=Mini-compresseurs%2012V","Mini-compresseurs 12V"],["/tournevis?zmr=9&t=Sangles%20et%20remorquage","Sangles et remorquage"],["/tournevis?zmr=9&t=Entonnoirs%20et%20brocs","Entonnoirs et brocs"]]],["Peinture & Droguerie",[["/tournevis?zmr=10&t=Peinture%20intérieure","Peinture intérieure"],["/tournevis?zmr=10&t=Peinture%20extérieure","Peinture extérieure"],["/tournevis?zmr=10&t=Vernis%20et%20antirouille","Vernis et antirouille"],["/tournevis?zmr=10&t=Diluants%20et%20solvants","Diluants et solvants"],["/tournevis?zmr=10&t=Colles%20et%20adhésifs","Colles et adhésifs"],["/tournevis?zmr=10&t=Rouleaux%20et%20pinceaux","Rouleaux et pinceaux"],["/tournevis?zmr=10&t=Bâches%20et%20rubans%20de%20masquage","Bâches et rubans de masquage"]]],["Maison, Jardin & Saisons",[["/tournevis?zmr=11&t=Tringles%20à%20rideaux","Tringles à rideaux"],["/tournevis?zmr=11&t=Embrasses","Embrasses"],["/tournevis?zmr=11&t=Rangement%20et%20organisation","Rangement et organisation"],["/tournevis?zmr=11&t=Outillage%20de%20jardin","Outillage de jardin"],["/tournevis?zmr=11&t=Arrosage","Arrosage"],["/tournevis?zmr=11&t=Camping","Camping"],["/tournevis?zmr=11&t=Hiver%20et%20automne","Hiver et automne"],["/tournevis?zmr=11&t=Printemps","Printemps"],["/tournevis?zmr=11&t=Été","Été"],["/tournevis?zmr=11&t=Rentrée%20scolaire","Rentrée scolaire"]]]],"ar":[["حسب المهنة",[["/ar/tournevis?category=pcol_01M5HBJ2GC8FY36J911Q7YWTDH","كهربائي"],["/ar/tournevis?category=pcol_01M5HBMQJMKF2BP2RYT63KV9QT","إلكتروني"],["/ar/tournevis?category=pcol_01M5HBGP8N19BYE6WND2JTSWGA","سبّاك / فنّي تدفئة"],["/ar/tournevis?category=pcol_01M5HBHC6M6K2SG17FWN6SYR3X","نجّار"],["/ar/tournevis?category=pcol_01M5HACKXDT9GPX2EMXS2F26SK","ميكانيكي"],["/ar/tournevis?category=pcol_01M5HACXSM9FQXFMNQYD7WG3YP","سمكري سيارات"],["/ar/tournevis?category=pcol_01M5HBNY7J12KPN0ZT2537WXZZ","جبّاس"],["/ar/tournevis?category=pcol_01M5HBNDK869W67FW18KZT9Y0Z","حرفي مبدع"],["/ar/tournevis?category=pcol_01M5HAD7BXTCYFCMEVQZ0E0AFN","لفّاف محركات / صيانة"],["/ar/tournevis?zmr=0&t=لحّام%20/%20حدّاد","لحّام / حدّاد"]]],["أدوات يدوية",[["/ar/tournevis?category=pcol_01M5ATEF311YVS30BV6Q6Y121E","مفكّات"],["/ar/tournevis?category=pcol_01M7WNZ62PZR1W11G1MM0YYA97","كمّاشات"],["/ar/tournevis?zmr=1&t=مفاتيح%20ورؤوس%20ربط","مفاتيح ورؤوس ربط"],["/ar/tournevis?zmr=1&t=ملازم%20ومشابك","ملازم ومشابك"],["/ar/tournevis?zmr=1&t=حقائب%20متعددة%20الأدوات","حقائب متعددة الأدوات"],["/ar/tournevis?zmr=1&t=مناشير%20يدوية","مناشير يدوية"],["/ar/tournevis?zmr=1&t=مقصّات%20وقاطعات","مقصّات وقاطعات"],["/ar/tournevis?zmr=1&t=مبارد%20ومساحج","مبارد ومساحج"],["/ar/tournevis?zmr=1&t=قاطع%20براغي","قاطع براغي"],["/ar/tournevis?zmr=1&t=قطع%20الأسنان%20والتسنين","قطع الأسنان والتسنين"]]],["أدوات كهربائية محمولة",[["/ar/tournevis?zmr=2&t=مثاقيب","مثاقيب"],["/ar/tournevis?category=pcol_01M5JJY4E8WSBBBNPTP3613DXF","مفكّات براغي كهربائية"],["/ar/tournevis?zmr=2&t=مثقّبات%20وهدّامات","مثقّبات وهدّامات"],["/ar/tournevis?zmr=2&t=آلات%20ربط%20البراغي","آلات ربط البراغي"],["/ar/tournevis?zmr=2&t=آلات%20الكاروتاج","آلات الكاروتاج"],["/ar/tournevis?zmr=2&t=مجالخ","مجالخ"],["/ar/tournevis?zmr=2&t=منشار%20كهربائي","منشار كهربائي"],["/ar/tournevis?zmr=2&t=آلات%20حفر%20الأخاديد","آلات حفر الأخاديد"],["/ar/tournevis?zmr=2&t=آلات%20قصّ%20الأعشاب","آلات قصّ الأعشاب"],["/ar/tournevis?zmr=2&t=ماكينات%20لحام%20الأنابيب%20(PPR)","ماكينات لحام الأنابيب (PPR)"]]],["الآلات والمعدات الثقيلة",[["/ar/tournevis?zmr=3&t=ضواغط","ضواغط"],["/ar/tournevis?zmr=3&t=مولّدات%20كهربائية","مولّدات كهربائية"],["/ar/tournevis?zmr=3&t=مضخات%20بمحرك","مضخات بمحرك"],["/ar/tournevis?zmr=3&t=مضخات%20مياه%20ورافعات%20ضغط","مضخات مياه ورافعات ضغط"],["/ar/tournevis?zmr=3&t=منشار%20زاوية","منشار زاوية"],["/ar/tournevis?zmr=3&t=منشار%20طاولة","منشار طاولة"],["/ar/tournevis?zmr=3&t=مناشير%20شريطية","مناشير شريطية"],["/ar/tournevis?zmr=3&t=قاطعات%20معادن","قاطعات معادن"],["/ar/tournevis?zmr=3&t=محطات%20لحام","محطات لحام"],["/ar/tournevis?zmr=3&t=مكاوي%20لحام","مكاوي لحام"]]],["مستلزمات وملحقات وقطع الغيار",[["/ar/tournevis?zmr=4&t=رؤوس%20حفر%20ومثاقب%20وأزاميل","رؤوس حفر ومثاقب وأزاميل"],["/ar/tournevis?zmr=4&t=رؤوس%20فرز","رؤوس فرز"],["/ar/tournevis?zmr=4&t=أكواب%20قطع%20وتريبان","أكواب قطع وتريبان"],["/ar/tournevis?zmr=4&t=شفرات%20مناشير","شفرات مناشير"],["/ar/tournevis?zmr=4&t=أقراص%20وأحجار%20وكاشطات","أقراص وأحجار وكاشطات"],["/ar/tournevis?zmr=4&t=رؤوس%20وصواميم%20صدمية","رؤوس وصواميم صدمية"],["/ar/tournevis?zmr=4&t=ظروف%20ومحوّلات","ظروف ومحوّلات"],["/ar/tournevis?zmr=4&t=فوهات%20وقضبان","فوهات وقضبان"],["/ar/tournevis?zmr=4&t=دبابيس%20ومسامير%20وبراشيم","دبابيس ومسامير وبراشيم"],["/ar/tournevis?zmr=4&t=مستهلكات%20اللحام","مستهلكات اللحام"]]],["الحماية والسلامة (معدات الوقاية)",[["/ar/tournevis?zmr=5&t=حماية%20الرأس","حماية الرأس"],["/ar/tournevis?zmr=5&t=حماية%20العينين","حماية العينين"],["/ar/tournevis?zmr=5&t=حماية%20السمع","حماية السمع"],["/ar/tournevis?zmr=5&t=حماية%20التنفس","حماية التنفس"],["/ar/tournevis?zmr=5&t=حماية%20اليدين","حماية اليدين"],["/ar/tournevis?zmr=5&t=حماية%20القدمين","حماية القدمين"],["/ar/tournevis?zmr=5&t=حماية%20الركبتين","حماية الركبتين"],["/ar/tournevis?zmr=5&t=حماية%20الجسم","حماية الجسم"],["/ar/tournevis?zmr=5&t=الحماية%20من%20السقوط","الحماية من السقوط"],["/ar/tournevis?zmr=5&t=سلالم%20وسقالات","سلالم وسقالات"]]],["الكهرباء",[["/ar/tournevis?zmr=6&t=أسلاك%20كهربائية","أسلاك كهربائية"],["/ar/tournevis?zmr=6&t=كوابل%20كهربائية","كوابل كهربائية"],["/ar/tournevis?zmr=6&t=أغلفة%20وأنابيب","أغلفة وأنابيب"],["/ar/tournevis?zmr=6&t=مجاري%20وقوالب","مجاري وقوالب"],["/ar/tournevis?zmr=6&t=علب%20التوصيل","علب التوصيل"],["/ar/tournevis?zmr=6&t=مآخذ%20التيار","مآخذ التيار"],["/ar/tournevis?zmr=6&t=مفاتيح%20كهربائية","مفاتيح كهربائية"],["/ar/tournevis?zmr=6&t=علب%20التثبيت","علب التثبيت"],["/ar/tournevis?zmr=6&t=قوابس%20وموزّعات","قوابس وموزّعات"],["/ar/tournevis?zmr=6&t=أجراس","أجراس"]]],["السباكة والصحي",[["/ar/tournevis?zmr=7&t=أنابيب%20ووصلات%20PVC","أنابيب ووصلات PVC"],["/ar/tournevis?zmr=7&t=أنابيب%20ووصلات%20متعددة%20الطبقات","أنابيب ووصلات متعددة الطبقات"],["/ar/tournevis?zmr=7&t=وصلات%20نحاسية","وصلات نحاسية"],["/ar/tournevis?zmr=7&t=أنابيب%20ووصلات%20مجلفنة","أنابيب ووصلات مجلفنة"],["/ar/tournevis?zmr=7&t=أنابيب%20ألمنيوم","أنابيب ألمنيوم"],["/ar/tournevis?zmr=7&t=خراطيم%20التغذية","خراطيم التغذية"],["/ar/tournevis?zmr=7&t=خلاطات%20المياه","خلاطات المياه"],["/ar/tournevis?zmr=7&t=حنفيات","حنفيات"],["/ar/tournevis?zmr=7&t=محابس%20وصمامات","محابس وصمامات"],["/ar/tournevis?zmr=7&t=آليات%20صندوق%20الطرد","آليات صندوق الطرد"]]],["الخردوات والتثبيت",[["/ar/tournevis?zmr=8&t=مسامير%20تثبيت%20وأوتاد","مسامير تثبيت وأوتاد"],["/ar/tournevis?zmr=8&t=براغي%20خشب%20وأغلو","براغي خشب وأغلو"],["/ar/tournevis?zmr=8&t=براغي%20ذاتية%20الثقب%20وصفائح","براغي ذاتية الثقب وصفائح"],["/ar/tournevis?zmr=8&t=براغي%20معدنية","براغي معدنية"],["/ar/tournevis?zmr=8&t=براغي%20ثقيلة","براغي ثقيلة"],["/ar/tournevis?zmr=8&t=براغي%20وصواميم%20وحلقات","براغي وصواميم وحلقات"],["/ar/tournevis?zmr=8&t=قضبان%20مسننة%20ووصلات","قضبان مسننة ووصلات"],["/ar/tournevis?zmr=8&t=فواصل%20وبراشيم","فواصل وبراشيم"],["/ar/tournevis?zmr=8&t=كوابل%20فولاذية","كوابل فولاذية"],["/ar/tournevis?zmr=8&t=مشابك%20كوابل%20وشدّادات","مشابك كوابل وشدّادات"]]],["الميكانيك والسيارات",[["/ar/tournevis?zmr=9&t=رافعات%20وحوامل","رافعات وحوامل"],["/ar/tournevis?zmr=9&t=مفاتيح%20الفلتر%20والشمعات","مفاتيح الفلتر والشمعات"],["/ar/tournevis?zmr=9&t=مفاتيح%20صليبية%20وفكّ%20الإطارات","مفاتيح صليبية وفكّ الإطارات"],["/ar/tournevis?zmr=9&t=نازعات%20ومستخرجات","نازعات ومستخرجات"],["/ar/tournevis?zmr=9&t=أدوات%20تغيير%20الزيت","أدوات تغيير الزيت"],["/ar/tournevis?zmr=9&t=أدوات%20الفرامل","أدوات الفرامل"],["/ar/tournevis?zmr=9&t=كوابل%20التشغيل","كوابل التشغيل"],["/ar/tournevis?zmr=9&t=ضواغط%20صغيرة%2012%20فولت","ضواغط صغيرة 12 فولت"],["/ar/tournevis?zmr=9&t=أحزمة%20وسحب","أحزمة وسحب"],["/ar/tournevis?zmr=9&t=أقماع%20وأوعية","أقماع وأوعية"]]],["الدهان والمواد الكيميائية",[["/ar/tournevis?zmr=10&t=دهان%20داخلي","دهان داخلي"],["/ar/tournevis?zmr=10&t=دهان%20خارجي","دهان خارجي"],["/ar/tournevis?zmr=10&t=ورنيش%20ومضاد%20الصدأ","ورنيش ومضاد الصدأ"],["/ar/tournevis?zmr=10&t=مخفّفات%20ومذيبات","مخفّفات ومذيبات"],["/ar/tournevis?zmr=10&t=غراء%20ومواد%20لاصقة","غراء ومواد لاصقة"],["/ar/tournevis?zmr=10&t=رؤوس%20دهان%20وفرشاة","رؤوس دهان وفرشاة"],["/ar/tournevis?zmr=10&t=أشرطة%20وشريط%20لصق","أشرطة وشريط لصق"]]],["المنزل والحديقة والمواسم",[["/ar/tournevis?zmr=11&t=قضبان%20الستائر","قضبان الستائر"],["/ar/tournevis?zmr=11&t=ربّاطات%20الستائر","ربّاطات الستائر"],["/ar/tournevis?zmr=11&t=تنظيم%20وترتيب%20المنزل","تنظيم وترتيب المنزل"],["/ar/tournevis?zmr=11&t=أدوات%20البستنة","أدوات البستنة"],["/ar/tournevis?zmr=11&t=الري","الري"],["/ar/tournevis?zmr=11&t=التخييم","التخييم"],["/ar/tournevis?zmr=11&t=الشتاء%20والخريف","الشتاء والخريف"],["/ar/tournevis?zmr=11&t=الربيع","الربيع"],["/ar/tournevis?zmr=11&t=الصيف","الصيف"],["/ar/tournevis?zmr=11&t=الدخول%20المدرسي","الدخول المدرسي"]]]]};
  function esc(s){ return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }
  function home(){ var p=location.pathname.replace(/\/+$/,''); return p===''||p==='/ar'; }
  function build(ar){
    var base=ar?'/ar/tournevis':'/tournevis', cols=D[ar?'ar':'fr'];
    var L=ar?{t:'أقسامنا <span>المميّزة</span>',all:'عرض الكل ›',p:'السابق',n:'التالي'}:{t:'Nos catégories <span>à l\'affiche</span>',all:'Tout voir ›',p:'Précédent',n:'Suivant'};
    var h='<div class="zc-in"><h2>'+L.t+'</h2><div class="zc-tr">';
    cols.forEach(function(c,i){
      var head= i===0 ? base : i===1 ? base+'?category=pcol_01M5ATEZJT7X1MT8NE0DAFEWRJ' : base+'?zmr='+i+'&t='+encodeURIComponent(c[0]);
      h+='<div class="zc-col"><a class="zc-h" href="'+esc(head)+'">'+esc(c[0])+'</a><ul>';
      c[1].forEach(function(l){ h+='<li><a href="'+esc(l[0])+'">'+esc(l[1])+'</a></li>'; });
      h+='<li><a class="zc-all" href="'+esc(head)+'">'+L.all+'</a></li></ul></div>';
    });
    var arr='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M';
    h+='</div><div class="zc-nav"><button type="button" class="zc-p" aria-label="'+L.p+'">'+arr+'15 18l-6-6 6-6"/></svg></button><button type="button" class="zc-n" aria-label="'+L.n+'">'+arr+'9 18l6-6-6-6"/></svg></button></div></div>';
    var el=document.createElement('section'); el.id='zmcat'; if(ar) el.className='rtl'; el.setAttribute('aria-label',ar?'أقسامنا المميّزة':'Nos catégories à l\'affiche'); el.innerHTML=h;
    var tr=el.querySelector('.zc-tr'), bp=el.querySelector('.zc-p'), bn=el.querySelector('.zc-n');
    function st(){ var max=tr.scrollWidth-tr.clientWidth, x=Math.abs(tr.scrollLeft); bp.disabled=x<=2; bn.disabled=x>=max-2; }
    function go(d){ var s=ar?-1:1; tr.scrollBy({left:d*s*Math.max(220,tr.clientWidth*0.8),behavior:'smooth'}); }
    bp.addEventListener('click',function(){ go(-1); }); bn.addEventListener('click',function(){ go(1); });
    tr.addEventListener('scroll',st,{passive:true}); setTimeout(st,50); window.addEventListener('resize',st);
    return el;
  }
  function tick(){
    var ex=document.getElementById('zmcat');
    if(!home()){ if(ex) ex.remove(); return; }
    var pb=document.querySelector('.page__blocks'); if(!pb) return;
    var secs=[].filter.call(pb.children,function(c){ return c.tagName==='SECTION' && c.id!=='zmcat'; });
    if(secs.length<2) return;
    var foot=secs[secs.length-1];
    if(ex && ex.nextElementSibling===foot) return;
    if(ex) ex.remove();
    pb.insertBefore(build(location.pathname.indexOf('/ar')===0), foot);
  }
  function go(){ zmEvery(tick,900); }
  if(document.readyState==='complete') setTimeout(go,1300); else window.addEventListener('load',function(){ setTimeout(go,1300); });
})();
}catch(e){ if(window.console) console.warn("zm bundle: 30-zmcat.js", e); }

/* ==== 31-zmsb.js ==== */
try{
// source: Custom code Hostinger, snapshot 2026-11-30, element 31
(function(){
  if(window.__zmsb) return; window.__zmsb=1;
  /* styles en ligne !important : une regle existante force .layout-element en position:relative !important */
  var el=null, base=null, on=false;
  var PROPS=['position','top','left','width','margin','padding','z-index','background','box-shadow','box-sizing'];
  function find(){
    var les=document.querySelectorAll('.layout-element');
    for(var i=0;i<les.length;i++){ var f=les[i].querySelector('iframe');
      try{ if(f && f.contentDocument && f.contentDocument.querySelector('.zm-bar .zm-search-input')) return les[i]; }catch(e){} }
    return null;
  }
  function hb(){ var h=document.querySelector('.top-blocks--sticky')||document.querySelector('header'); return h?Math.max(0,h.getBoundingClientRect().bottom):0; }
  function set(k,v){ el.style.setProperty(k,v,'important'); }
  function pop(){ var p=document.getElementById('zs-pop'); if(!p) return;
    if(on){ var r=el.getBoundingClientRect(); p.style.position='fixed'; p.style.top=(r.bottom-4)+'px'; }
    else if(p.style.position==='fixed'){ p.style.position=''; }
  }
  function place(top){
    set('position','fixed'); set('top',top+'px'); set('left','0'); set('width','100%'); set('margin','0');
    set('padding','8px '+Math.max(0,base.l)+'px'); set('box-sizing','border-box'); set('z-index','2147480500');
    set('background','#fff'); set('box-shadow','0 4px 10px rgba(0,0,0,.08)');
    pop();
  }
  function unfix(){ if(el){ PROPS.forEach(function(k){ el.style.removeProperty(k); }); } on=false; base=null; pop(); }
  function upd(){
    if(!el || !document.body.contains(el)){ if(el) unfix(); el=find(); on=false; base=null; if(!el) return; }
    var top=hb();
    if(!on){
      var r=el.getBoundingClientRect();
      if(r.height>0 && r.top<top+8){ base={y:r.top+window.scrollY, l:r.left}; on=true; place(top); }
    } else {
      if(window.scrollY+top+8<=base.y) unfix(); else place(top);
    }
  }
  function go(){ upd(); window.addEventListener('scroll',upd,{passive:true}); window.addEventListener('resize',function(){ unfix(); upd(); }); zmEvery(upd,250); }
  if(document.readyState==='complete') setTimeout(go,1300); else window.addEventListener('load',function(){ setTimeout(go,1300); });
})();
}catch(e){ if(window.console) console.warn("zm bundle: 31-zmsb.js", e); }

/* ==== 32-zmar3.js ==== */
try{
// source: Custom code Hostinger, snapshot 2026-11-30, element 32
(function(){
 if(window.__zmar3)return; window.__zmar3=1;
 var D={
"Abattants WC":"أغطية المراحيض",
"Abrasifs":"الكاشطات",
"Accessoires de câblage":"ملحقات التوصيل",
"Accessoires de douche":"ملحقات الدوش",
"Accessoires de peinture":"مستلزمات الدهان",
"Accessoires de salle de bain":"ملحقات الحمّام",
"Accessoires d’atelier":"ملحقات الورشة",
"Agrafes, clous et rivets":"دبابيس ومسامير وبراشيم",
"Ampoules et tubes LED":"مصابيح وأنابيب LED",
"Anneaux de levage":"حلقات رفع",
"Appareillage":"الأجهزة الكهربائية",
"Application":"التطبيق",
"Arrache et extracteurs":"نازعات ومستخرجات",
"Arrosage":"الري",
"Aspirateurs":"مكانس كهربائية",
"Aïd Al-Adha":"عيد الأضحى",
"Aïd Al-Fitr":"عيد الفطر",
"Batteries et chargeurs":"بطاريات وشواحن",
"Boulonneuses et clés à choc":"آلات ربط البراغي",
"Boulons, écrous et rondelles":"براغي وصواميم وحلقات",
"Boutons et glissières de tiroir":"أزرار وسكك أدراج",
"Boîtes de dérivation":"علب التوصيل",
"Boîtes d’encastrement":"علب التثبيت",
"Buses et tiges":"فوهات وقضبان",
"Bâches et rubans de masquage":"أشرطة وشريط لصق",
"Camping":"التخييم",
"Carotteuses":"آلات الكاروتاج",
"Charnières et paumelles":"مفصّلات",
"Chevilles et goujons d’ancrage":"مسامير تثبيت وأوتاد",
"Cintres professionnels":"علّاقات احترافية",
"Ciseaux et cutters":"مقصّات وقاطعات",
"Cloueurs et agrafeuses manuels":"مسدسات المسامير والدبابيس",
"Clés en croix et démonte-pneus":"مفاتيح صليبية وفكّ الإطارات",
"Clés à choc pneumatiques":"مفتاح صدمي هوائي",
"Clés à filtre et à bougies":"مفاتيح الفلتر والشمعات",
"Coffrets multi-outils":"حقائب متعددة الأدوات",
"Colle PVC":"غراء PVC",
"Colles et adhésifs":"غراء ومواد لاصقة",
"Commerçant":"تاجر",
"Compresseurs":"ضواغط",
"Compresseurs d’air":"ضواغط",
"Consoles et crochets pour magasin":"حوامل وخطافات للمحلات",
"Consommables de soudure":"مستهلكات اللحام",
"Consommables plomberie":"مستهلكات السباكة",
"Consommables, Accessoires & Pièces":"مستلزمات وملحقات وقطع الغيار",
"Cordes":"حبال",
"Coupe et façonnage":"القطع والتشكيل",
"Coupe et meulage":"القطع والجلخ",
"Coupe-boulon":"قاطع براغي",
"Crics et chandelles":"رافعات وحوامل",
"Cuisine et salle de bain":"المطبخ والحمّام",
"Câblerie et levage":"الكوابل والرفع",
"Câbles de démarrage":"كوابل التشغيل",
"Câbles en acier":"كوابل فولاذية",
"Câbles et conduits":"كوابل وأنابيب",
"Câbles électriques":"كوابل كهربائية",
"Diluants et solvants":"مخفّفات ومذيبات",
"Disjoncteurs":"قواطع كهربائية",
"Disques, meules et abrasifs":"أقراص وأحجار وكاشطات",
"Droguerie":"المواد الكيميائية",
"Débroussailleuses":"آلات قصّ الأعشاب",
"Décapeurs thermiques":"مسدس حراري",
"Défonceuses et affleureuses":"فرّاسة وآلات تشطيب",
"Dépannage":"معدات الإسعاف",
"El Mawlid":"المولد النبوي",
"Embouts et douilles à choc":"رؤوس وصواميم صدمية",
"Embrasses":"ربّاطات الستائر",
"Entonnoirs et brocs":"أقماع وأوعية",
"Entretoises et rivets":"فواصل وبراشيم",
"Fers à souder":"مكاوي لحام",
"Fiches et multiprises":"قوابس وموزّعات",
"Filasse":"خيوط الكتان",
"Filetage et taraudage":"قطع الأسنان والتسنين",
"Fils électriques":"أسلاك كهربائية",
"Fixation consommable":"التثبيت المستهلك",
"Flexibles d’alimentation":"خراطيم التغذية",
"Forets, mèches et burins":"رؤوس حفر ومثاقب وأزاميل",
"Fraises":"رؤوس فرز",
"Frappe et fixation":"الطرق والتثبيت",
"Fusibles":"فيوزات",
"Gaines et tubes":"أغلفة وأنابيب",
"Garnitures et pare-brise":"التنجيد والزجاج الأمامي",
"Goulottes et moulures":"مجاري وقوالب",
"Goupilles et ressorts":"دبابيس وزنبركات",
"Groupes électrogènes":"مولّدات كهربائية",
"Hiver et automne":"الشتاء والخريف",
"Infographiste / Designer":"مصمّم غرافيك",
"Interrupteurs":"مفاتيح كهربائية",
"Interrupteurs différentiels":"قواطع تفاضلية",
"Jardin et extérieur":"الحديقة والخارج",
"Joints":"جوانات",
"Lames de scie":"شفرات مناشير",
"Lampes et torches":"مصابيح ومشاعل يدوية",
"Limes, râpes et rabots":"مبارد ومساحج",
"Machines & Équipement lourd":"الآلات والمعدات الثقيلة",
"Maison":"المنزل",
"Maison, Jardin & Saisons":"المنزل والحديقة والمواسم",
"Mandrins et adaptateurs":"ظروف ومحوّلات",
"Marteaux et maillets":"مطارق ومدقات",
"Maçon":"بنّاء",
"Maçonnerie et carrelage":"بناء وتبليط",
"Mesure et finition":"القياس والتشطيب",
"Mesure et traçage":"قياس وتخطيط",
"Meuble et porte":"أثاث وأبواب",
"Meuleuses":"مجالخ",
"Meuleuses pneumatiques":"مجالخ هوائية",
"Mini-compresseurs 12V":"ضواغط صغيرة 12 فولت",
"Mitigeurs et mélangeurs":"خلاطات المياه",
"Monte-charges et levage":"رافعات الأحمال",
"Motopompes":"مضخات بمحرك",
"Mousquetons et manilles":"كرابين وحلقات",
"Mécanique & Auto":"الميكانيك والسيارات",
"Mécanismes de chasse d’eau":"آليات صندوق الطرد",
"Mélangeurs et malaxeurs":"خلّاط وعجّان",
"Nettoyage et jardin":"التنظيف والحديقة",
"Nettoyeurs haute pression":"منظّفات ضغط عالي",
"Occasions":"المناسبات",
"Outillage de jardin":"أدوات البستنة",
"Outillage par profession":"أدوات حسب المهنة",
"Outils de débosselage":"أدوات إزالة البعج",
"Outils de freinage":"أدوات الفرامل",
"Outils de mécanique":"أدوات الميكانيك",
"Outils de plomberie":"أدوات السباكة",
"Outils de vidange":"أدوات تغيير الزيت",
"Outils moteur et diagnostic":"أدوات المحرك والتشخيص",
"Outils multi-fonctions":"أداة متعددة الوظائف",
"Par métier":"حسب المهنة",
"Peintre":"دهّان",
"Peinture":"الدهان",
"Peinture & Droguerie":"الدهان والمواد الكيميائية",
"Peinture extérieure":"دهان خارجي",
"Peinture intérieure":"دهان داخلي",
"Perceuses":"مثاقيب",
"Perceuses pneumatiques":"مثاقيب هوائية",
"Perforateurs et marteaux piqueurs":"مثقّبات وهدّامات",
"Perçage et découpe":"الحفر والقطع",
"Perçage et vissage":"الحفر والربط",
"Piles":"بطاريات جافة",
"Pistolets de peinture":"مسدس دهان",
"Pistolets à mastic et à colle":"مسدسات المعجون والغراء",
"Pièces détachées — machines":"قطع غيار — آلات",
"Pièces détachées — électroportatif":"قطع غيار — أدوات كهربائية",
"Plomberie & Sanitaire":"السباكة والصحي",
"Pneumatique":"هوائيات",
"Poignées et entrées de porte":"مقابض وواجهات أبواب",
"Pompes à eau et surpresseurs":"مضخات مياه ورافعات ضغط",
"Ponceuses et polisseuses":"صنفرة وملمّعة",
"Ponceuses pneumatiques":"صنفرة هوائية",
"Ponçage et finition":"الصنفرة والتشطيب",
"Postes à souder":"محطات لحام",
"Poulies et accessoires de portail":"بكرات وملحقات البوابات",
"Printemps":"الربيع",
"Prises de courant":"مآخذ التيار",
"Projecteurs":"كشّافات",
"Protection & Sécurité (EPI)":"الحماية والسلامة (معدات الوقاية)",
"Protection & distribution":"الحماية والتوزيع",
"Protection anti-chute":"الحماية من السقوط",
"Protection auditive":"حماية السمع",
"Protection de la tête":"حماية الرأس",
"Protection des genoux":"حماية الركبتين",
"Protection des mains":"حماية اليدين",
"Protection des pieds":"حماية القدمين",
"Protection des yeux":"حماية العينين",
"Protection du corps":"حماية الجسم",
"Protection individuelle":"الحماية الشخصية",
"Protection respiratoire":"حماية التنفس",
"Précision et artisanat":"الدقّة والحرف",
"Pâte à joint":"معجون الوصلات",
"Quincaillerie & Fixation":"الخردوات والتثبيت",
"Rabot manuel":"مسحج يدوي",
"Rabots électriques":"مسحج كهربائي",
"Raccords en laiton":"وصلات نحاسية",
"Raccords rapides":"وصلة سريعة",
"Rainureuses":"آلات حفر الأخاديد",
"Rangement et organisation":"تنظيم وترتيب المنزل",
"Rentrée scolaire":"الدخول المدرسي",
"Riveteuses":"آلة برشمة",
"Robinets":"حنفيات",
"Robinetterie":"الحنفيات",
"Rouleaux et pinceaux":"رؤوس دهان وفرشاة",
"Roulettes de meubles":"عجلات أثاث",
"Saisons":"المواسم",
"Sangles et remorquage":"أحزمة وسحب",
"Sanitaire et accessoires":"الصحي وملحقاته",
"Sciage et découpe d’atelier":"النشر والقطع بالورشة",
"Scies cloches et trépans":"أكواب قطع وتريبان",
"Scies sur table":"منشار طاولة",
"Scies à onglet":"منشار زاوية",
"Scies à ruban":"مناشير شريطية",
"Scies électriques":"منشار كهربائي",
"Sculpture, gravure et cuir":"نحت وحفر وجلد",
"Serrage et vissage":"الشد والربط",
"Serre-câbles et tendeurs":"مشابك كوابل وشدّادات",
"Serrures et verrous":"أقفال ومزاليج",
"Siphons et bondes":"سيفونات وسدادات",
"Sonnettes et carillons":"أجراس",
"Soudage et meulage":"اللحام والصنفرة",
"Soudeur / Ferronnier":"لحّام / حدّاد",
"Soudeuses de tubes (PPR)":"ماكينات لحام الأنابيب (PPR)",
"Spatules et mastics carrosserie":"ملاطة ومعجون هيكل",
"Stabilisateurs de tension":"منظّمات الجهد",
"Sécurité domestique et enfant":"الأمان المنزلي وسلامة الطفل",
"Sécurité routière":"السلامة المرورية",
"Sécurité routière et domestique":"السلامة المرورية والمنزلية",
"Tableaux électriques":"لوحات كهربائية",
"Tiges filetées et manchons":"قضبان مسننة ووصلات",
"Tire-fonds":"براغي ثقيلة",
"Tondeuses à gazon":"آلات جزّ العشب",
"Tourets à meuler":"مجلخة طاولة",
"Tourets à meuler d’établi":"مجالخ طاولة الورشة",
"Tourneur / Fraiseur":"خرّاط / فرّاز",
"Transformateurs et alimentations":"محوّلات ومزوّدات طاقة",
"Travail en hauteur":"العمل في المرتفعات",
"Treuils et palans":"ونشات ورافعات",
"Tringles à rideaux":"قضبان الستائر",
"Tronçonneuses à métaux":"قاطعات معادن",
"Tubes aluminium":"أنابيب ألمنيوم",
"Tubes et raccords PVC":"أنابيب ووصلات PVC",
"Tubes et raccords galvanisés":"أنابيب ووصلات مجلفنة",
"Tubes et raccords multicouche":"أنابيب ووصلات متعددة الطبقات",
"Tuyauterie et raccords":"الأنابيب والوصلات",
"Tuyaux d’air":"خراطيم الهواء",
"Téflon":"تيفلون",
"Tôlerie et carrosserie":"السمكرة والهيكل",
"Vannes et robinets d’arrêt":"محابس وصمامات",
"Ventouses de carrosserie":"كاسرات هيكل",
"Vernis et antirouille":"ورنيش ومضاد الصدأ",
"Vis auto-perceuses et tôle":"براغي ذاتية الثقب وصفائح",
"Vis à bois et agglo":"براغي خشب وأغلو",
"Vis à métaux":"براغي معدنية",
"Vissage et adaptation":"الربط والتكييف",
"Visserie et fixation":"البراغي والتثبيت",
"Visseuses et tournevis électriques":"مفكّات براغي كهربائية",
"Vitrier":"زجّاج",
"Vulcanisateur":"مصلح إطارات",
"Échelles et échafaudages":"سلالم وسقالات",
"Éclairage":"الإضاءة",
"Électricité":"الكهرباء",
"Énergie":"الطاقة",
"Énergie et pompage":"الطاقة والضخ",
"Équerres et consoles murales":"زوايا وحوامل جدارية",
"Équipement de magasin":"تجهيزات المحل",
"Étaux et serre-joints":"ملازم ومشابك",
"Été":"الصيف"
 };
 function tr(el){ if(!el)return; var t=(el.textContent||'').trim(); if(D[t]&&t!==D[t]) el.textContent=D[t]; }
 function run(){
  if(!/^\/ar(\/|$)/.test(location.pathname))return;
  document.querySelectorAll('.block-product-list__category,.zmf-gt,.zmf-chips>a,.zmf-rows>a,.zmf-wrap>a').forEach(tr);
 }
 var t; function sched(){clearTimeout(t);t=setTimeout(run,170);}
 function start(){
  run();
  new MutationObserver(sched).observe(document.body,{childList:true,subtree:true});
  ['pushState','replaceState'].forEach(function(k){var o=history[k];history[k]=function(){var r=o.apply(this,arguments);sched();return r;};});
  addEventListener('popstate',sched);
 }
 if(document.body)start();else document.addEventListener('DOMContentLoaded',start);
})();
}catch(e){ if(window.console) console.warn("zm bundle: 32-zmar3.js", e); }

/* ==== 33-zmlien.js ==== */
try{
// source: Custom code Hostinger, snapshot 2026-11-30, element 33
(function(){
 if(window.__zmlien)return; window.__zmlien=1;
 var API='https://api-ecommerce.hostinger.com/store/scha_01M3931K9MMVP784KCNSDE98X3', CACHE='zmc-data-v1';
 var AR2FR={"بكرات وملحقات البوابات": "Poulies et accessoires de portail", "حبال": "Cordes", "المطبخ والحمّام": "Cuisine et salle de bain", "محوّلات ومزوّدات طاقة": "Transformateurs et alimentations", "آلات الكاروتاج": "Carotteuses", "آلات جزّ العشب": "Tondeuses à gazon", "آلات حفر الأخاديد": "Rainureuses", "آلات ربط البراغي": "Boulonneuses et clés à choc", "آلات قصّ الأعشاب": "Débroussailleuses", "آلة برشمة": "Riveteuses", "آليات صندوق الطرد": "Mécanismes de chasse d’eau", "أجراس": "Sonnettes et carillons", "أحزمة وسحب": "Sangles et remorquage", "أداة متعددة الوظائف": "Outils multi-fonctions", "أدوات إزالة البعج": "Outils de débosselage", "أدوات البستنة": "Outillage de jardin", "أدوات الفرامل": "Outils de freinage", "أدوات تغيير الزيت": "Outils de vidange", "أزرار وسكك أدراج": "Boutons et glissières de tiroir", "أسلاك كهربائية": "Fils électriques", "أشرطة وشريط لصق": "Bâches et rubans de masquage", "أغطية المراحيض": "Abattants WC", "أغلفة وأنابيب": "Gaines et tubes", "أقراص وأحجار وكاشطات": "Disques, meules et abrasifs", "أقفال ومزاليج": "Serrures et verrous", "أقماع وأوعية": "Entonnoirs et brocs", "أكواب قطع وتريبان": "Scies cloches et trépans", "أنابيب ألمنيوم": "Tubes aluminium", "أنابيب ووصلات PVC": "Tubes et raccords PVC", "أنابيب ووصلات متعددة الطبقات": "Tubes et raccords multicouche", "أنابيب ووصلات مجلفنة": "Tubes et raccords galvanisés", "الأمان المنزلي وسلامة الطفل": "Sécurité domestique et enfant", "التخييم": "Camping", "الحماية من السقوط": "Protection anti-chute", "الدخول المدرسي": "Rentrée scolaire", "الدقّة والحرف": "Précision et artisanat", "الربيع": "Printemps", "الري": "Arrosage", "السلامة المرورية": "Sécurité routière", "الشتاء والخريف": "Hiver et automne", "الصيف": "Été", "المولد النبوي": "El Mawlid", "براغي ثقيلة": "Tire-fonds", "براغي خشب وأغلو": "Vis à bois et agglo", "براغي ذاتية الثقب وصفائح": "Vis auto-perceuses et tôle", "براغي معدنية": "Vis à métaux", "براغي وصواميم وحلقات": "Boulons, écrous et rondelles", "بستاني": "Jardinier", "بطاريات وشواحن": "Batteries et chargeurs", "بناء وتبليط": "Maçonnerie et carrelage", "بنّاء": "Maçon", "تاجر": "Commerçant", "تنظيم وترتيب المنزل": "Rangement et organisation", "تيفلون": "Téflon", "جوانات": "Joints", "حقائب متعددة الأدوات": "Coffrets multi-outils", "حلقات رفع": "Anneaux de levage", "حماية التنفس": "Protection respiratoire", "حماية الجسم": "Protection du corps", "حماية الرأس": "Protection de la tête", "حماية الركبتين": "Protection des genoux", "حماية السمع": "Protection auditive", "حماية العينين": "Protection des yeux", "حماية القدمين": "Protection des pieds", "حماية اليدين": "Protection des mains", "حنفيات": "Robinets", "خراطيم التغذية": "Flexibles d’alimentation", "خراطيم الهواء": "Tuyaux d’air", "خرّاط / فرّاز": "Tourneur / Fraiseur", "خلاطات المياه": "Mitigeurs et mélangeurs", "خلّاط وعجّان": "Mélangeurs et malaxeurs", "خيوط الكتان": "Filasse", "دبابيس وزنبركات": "Goupilles et ressorts", "دبابيس ومسامير وبراشيم": "Agrafes, clous et rivets", "دهان خارجي": "Peinture extérieure", "دهان داخلي": "Peinture intérieure", "دهّان": "Peintre", "رؤوس حفر ومثاقب وأزاميل": "Forets, mèches et burins", "رؤوس دهان وفرشاة": "Rouleaux et pinceaux", "رؤوس فرز": "Fraises", "رؤوس وصواميم صدمية": "Embouts et douilles à choc", "رافعات وحوامل": "Crics et chandelles", "ربّاطات الستائر": "Embrasses", "زجّاج": "Vitrier", "زوايا وحوامل جدارية": "Équerres et consoles murales", "سلالم وسقالات": "Échelles et échafaudages", "سيفونات وسدادات": "Siphons et bondes", "شفرات مناشير": "Lames de scie", "صنفرة هوائية": "Ponceuses pneumatiques", "صنفرة وملمّعة": "Ponceuses et polisseuses", "ضواغط": "Compresseurs d’air", "ضواغط صغيرة 12 فولت": "Mini-compresseurs 12V", "ظروف ومحوّلات": "Mandrins et adaptateurs", "عجلات أثاث": "Roulettes de meubles", "علب التثبيت": "Boîtes d’encastrement", "علب التوصيل": "Boîtes de dérivation", "علّاقات احترافية": "Cintres professionnels", "عيد الأضحى": "Aïd Al-Adha", "عيد الفطر": "Aïd Al-Fitr", "غراء PVC": "Colle PVC", "غراء ومواد لاصقة": "Colles et adhésifs", "فرّاسة وآلات تشطيب": "Défonceuses et affleureuses", "فواصل وبراشيم": "Entretoises et rivets", "فوهات وقضبان": "Buses et tiges", "فيوزات": "Fusibles", "قاطع براغي": "Coupe-boulon", "قاطعات معادن": "Tronçonneuses à métaux", "قضبان الستائر": "Tringles à rideaux", "قضبان مسننة ووصلات": "Tiges filetées et manchons", "قطع الأسنان والتسنين": "Filetage et taraudage", "قوابس وموزّعات": "Fiches et multiprises", "قواطع تفاضلية": "Interrupteurs différentiels", "قواطع كهربائية": "Disjoncteurs", "قياس وتخطيط": "Mesure et traçage", "كاسرات هيكل": "Ventouses de carrosserie", "كرابين وحلقات": "Mousquetons et manilles", "كشّافات": "Projecteurs", "كوابل التشغيل": "Câbles de démarrage", "كوابل فولاذية": "Câbles en acier", "كوابل كهربائية": "Câbles électriques", "لحّام / حدّاد": "Soudeur / Ferronnier", "لوحات كهربائية": "Tableaux électriques", "مآخذ التيار": "Prises de courant", "ماكينات لحام الأنابيب (PPR)": "Soudeuses de tubes (PPR)", "مبارد ومساحج": "Limes, râpes et rabots", "مثاقيب": "Perceuses", "مثاقيب هوائية": "Perceuses pneumatiques", "مثقّبات وهدّامات": "Perforateurs et marteaux piqueurs", "مجاري وقوالب": "Goulottes et moulures", "مجالخ": "Meuleuses", "مجالخ طاولة الورشة": "Tourets à meuler d’établi", "مجالخ هوائية": "Meuleuses pneumatiques", "مجلخة طاولة": "Tourets à meuler", "محابس وصمامات": "Vannes et robinets d’arrêt", "محطات لحام": "Postes à souder", "مخفّفات ومذيبات": "Diluants et solvants", "مسامير تثبيت وأوتاد": "Chevilles et goujons d’ancrage", "مستلزمات الدهان": "Accessoires de peinture", "مستهلكات اللحام": "Consommables de soudure", "مسحج كهربائي": "Rabots électriques", "مسدس حراري": "Décapeurs thermiques", "مسدس دهان": "Pistolets de peinture", "مسدسات المسامير والدبابيس": "Cloueurs et agrafeuses manuels", "مسدسات المعجون والغراء": "Pistolets à mastic et à colle", "مشابك كوابل وشدّادات": "Serre-câbles et tendeurs", "مصابيح وأنابيب LED": "Ampoules et tubes LED", "مصلح إطارات": "Vulcanisateur", "مصمّم غرافيك": "Infographiste / Designer", "مضخات بمحرك": "Motopompes", "مضخات مياه ورافعات ضغط": "Pompes à eau et surpresseurs", "مطارق ومدقات": "Marteaux et maillets", "معجون الوصلات": "Pâte à joint", "مفاتيح الفلتر والشمعات": "Clés à filtre et à bougies", "مفاتيح صليبية وفكّ الإطارات": "Clés en croix et démonte-pneus", "مفاتيح كهربائية": "Interrupteurs", "مفاتيح ورؤوس ربط": "Clés et douilles", "مفتاح صدمي هوائي": "Clés à choc pneumatiques", "مفصّلات": "Charnières et paumelles", "مقابض وواجهات أبواب": "Poignées et entrées de porte", "مقصّات وقاطعات": "Ciseaux et cutters", "مكانس كهربائية": "Aspirateurs", "مكاوي لحام": "Fers à souder", "ملازم ومشابك": "Étaux et serre-joints", "ملاطة ومعجون هيكل": "Spatules et mastics carrosserie", "ملحقات التوصيل": "Accessoires de câblage", "ملحقات الحمّام": "Accessoires de salle de bain", "ملحقات الدوش": "Accessoires de douche", "مناشير شريطية": "Scies à ruban", "مناشير يدوية": "Scies à main", "منشار زاوية": "Scies à onglet", "منشار طاولة": "Scies sur table", "منشار كهربائي": "Scies électriques", "منظّفات ضغط عالي": "Nettoyeurs haute pression", "مولّدات كهربائية": "Groupes électrogènes", "نازعات ومستخرجات": "Arrache et extracteurs", "نحت وحفر وجلد": "Sculpture, gravure et cuir", "ورنيش ومضاد الصدأ": "Vernis et antirouille", "وصلات نحاسية": "Raccords en laiton", "وصلة سريعة": "Raccords rapides"};
 var EXCL=["4|Boulonneuses", "4|Carotteuses", "4|Cloueurs et agrafeuses", "4|Compresseurs", "4|Débroussailleuses", "4|Décapeurs thermiques", "4|Défonceuses", "4|Groupes électrogènes", "4|Lamelleuses", "4|Meuleuses", "4|Motopompes", "4|Mélangeurs", "4|Nettoyeurs haute pression", "4|Outils multi-fonctions", "4|Perceuses", "4|Perforateurs", "4|Pistolets à peinture", "4|Ponceuses", "4|Postes à souder", "4|Raboteuses murales", "4|Rabots", "4|Rainureuses", "4|Scies circulaires", "4|Scies sabres", "4|Scies sauteuses", "4|Scies à chaîne", "4|Soudeuses PPR", "4|Tondeuses à gazon", "4|Visseuses", "4|آلات الكاروتاج", "4|آلات المسامير والدبابيس", "4|آلات جزّ العشب", "4|آلات حفر الأخاديد", "4|آلات ربط", "4|آلات قصّ الأعشاب", "4|أدوات متعددة الوظائف", "4|خلاطات", "4|صنفرة", "4|ضواغط", "4|فرّاسة", "4|ماكينات لحام PPR", "4|مثاقيب", "4|مثقّبات", "4|مجالخ", "4|محطات لحام", "4|مسدس حراري", "4|مسدسات دهان", "4|مضخات بمحرك", "4|مفكّات براغي", "4|مكاشط جدران", "4|منشار ترددية", "4|منشار جيكسو", "4|منشار دائرية", "4|منشار سلسلة", "4|منظّفات ضغط عالي", "4|مولّدات كهربائية"];
 var D=null, NOM=null;
 function norm(s){ return String(s||'').normalize('NFC').replace(/\s+/g,' ').trim().toLowerCase(); }
 // 2026-12-23 : catalogue partage (001-zmdata), telecharge une seule fois, apres l'affichage de la page
 function charger(){
  return new Promise(function(res){ window.zmCatalogue(function(C){ D={t:C.t, m:C.members(), title:C.c}; res(); }); });
 }
 function cible(href){
  try{
   var u=new URL(href, location.href), z=u.searchParams.get('zmr'), t=(u.searchParams.get('t')||'').trim();
   if(z===null||!t||EXCL.indexOf(z+'|'+t)>=0) return null;
   var id=NOM[norm(AR2FR[t]||t)]; if(!id) return null;
   return (/^\/ar(\/|$)/.test(u.pathname)?'/ar/tournevis':'/tournevis')+'?category='+id;
  }catch(e){ return null; }
 }
 var VU=window.WeakSet?new WeakSet():null; /* chaque lien n'est examine qu'une fois (34 ms -> ~1 ms par passage) */
 function liens(doc){
  try{ [].forEach.call(doc.querySelectorAll('a[href*="zmr="]'), function(a){
   if(VU){ if(VU.has(a)) return; VU.add(a); }
   var c=cible(a.getAttribute('href')); if(c) a.setAttribute('href', c); }); }catch(e){}
 }
 function tout(){
  liens(document);
  [].forEach.call(document.querySelectorAll('iframe'), function(f){
   try{ if(f.contentDocument) liens(f.contentDocument);
        if(!f.__zmlien){ f.__zmlien=1; f.addEventListener('load', function(){ try{ liens(f.contentDocument); }catch(e){} }); } }catch(e){}
  });
 }
 charger().then(function(){
  NOM={};
  Object.keys(D.title).forEach(function(id){ if((D.m[id]||[]).length>0) NOM[norm(D.title[id])]=id; });
  var ici=cible(location.href);
  if(ici){ location.replace(ici); return; }
  tout();
  var w=null; new MutationObserver(function(){ clearTimeout(w); w=setTimeout(tout,300); })
   .observe(document.documentElement, {childList:true, subtree:true});
 }).catch(function(){});
})();
}catch(e){ if(window.console) console.warn("zm bundle: 33-zmlien.js", e); }

/* ==== 34-zmy.js ==== */
try{
// zmy (2026-11-30): prix sans centimes, barre d'achat fixe (telephone), H1 accueil, fil d'Ariane fiche produit,
// accueil compact sur telephone (bandeau orange + 4 cartes en 2x2), bandeau d'accueil en francais sur la version FR.
(function(){
  if(window.__zmy) return; window.__zmy=1;
  function isAR(){ if(location.pathname.indexOf('/ar')===0) return true; try{ return sessionStorage.getItem('zm-lang')==='ar'; }catch(e){ return false; } }
  function home(){ var p=location.pathname.replace(/\/+$/,''); return p===''||p==='/ar'; }
  function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }
  function fmt(n){ return Math.round(n).toLocaleString('fr-FR').replace(/ | /g,' '); }

  /* ---- 1. prix : « 880.00DA » -> « 880 DA » (« 880 دج » sur /ar) ---- */
  var RE=/^\s*(\d[\d\s  ]*)(?:[.,](\d{1,2}))?\s*(DA|دج|د\.ج\.?)\s*$/;
  var PSEL='.product-list-item__price-wrapper *, .block-product__price, .block-product__price-wrapper *, .cart__price, .cart__footer *, .product-list-item__price *';
  function prices(){
    var cur=isAR()?' دج':' DA';
    document.querySelectorAll(PSEL).forEach(function(el){
      if(el.children.length) return;
      var t=el.textContent, m=t.match(RE); if(!m) return;
      if(m[2] && +m[2]!==0) return;
      var v=fmt(+m[1].replace(/[\s  ]/g,''))+cur;
      if(t!==v) el.textContent=v;
    });
  }

  /* ---- 2. barre d'achat fixe en bas (telephone, fiche produit) ---- */
  var io=null, seenBw=null, btnVisible=true;
  function sticky(){
    var bw=document.querySelector('.block-product__button-wrapper'), bar=document.getElementById('zmy-buy');
    if(!bw || !document.querySelector('.block-product-wrapper')){
      if(bar) bar.remove(); document.body.classList.remove('zmy-sbon'); if(io){ io.disconnect(); io=null; seenBw=null; } return;
    }
    var ar=isAR();
    if(!bar){
      bar=document.createElement('div'); bar.id='zmy-buy';
      bar.innerHTML='<div class="zy-p"></div><button type="button" class="zy-add">🛒</button><button type="button" class="zy-buy"></button>';
      bar.querySelector('.zy-buy').addEventListener('click',function(){ var b=document.querySelector('.zmo-buy'); if(b) b.click(); });
      bar.querySelector('.zy-add').addEventListener('click',function(){ var b=document.querySelector('.block-product__button-wrapper .block-product__button'); if(b) b.click(); });
      document.body.appendChild(bar);
    }
    bar.classList.toggle('rtl',ar);
    var bl=ar?'اشترِ الآن':'Acheter maintenant', al=ar?'أضف إلى السلة':'Ajouter au panier';
    var bb=bar.querySelector('.zy-buy'); if(bb.textContent!==bl) bb.textContent=bl;
    var ab=bar.querySelector('.zy-add'); if(ab.getAttribute('aria-label')!==al){ ab.setAttribute('aria-label',al); ab.title=al; }
    var pe=document.querySelector('.block-product__price'), pt=pe?pe.textContent.trim():'';
    var zp=bar.querySelector('.zy-p'); if(zp.getAttribute('data-p')!==pt){ zp.setAttribute('data-p',pt); zp.innerHTML=esc(pt)+'<small>'+(ar?'الدفع عند الاستلام':'Paiement à la livraison')+'</small>'; }
    if(seenBw!==bw && 'IntersectionObserver' in window){
      if(io) io.disconnect();
      io=new IntersectionObserver(function(en){ btnVisible=en[0].isIntersecting; document.body.classList.toggle('zmy-sbon', !btnVisible && window.innerWidth<=767); });
      io.observe(bw); seenBw=bw;
    }
    document.body.classList.toggle('zmy-sbon', !btnVisible && window.innerWidth<=767);
  }

  /* ---- 3. H1 de l'accueil (le titre visible est dans des cadres que Google n'attribue pas a la page) ---- */
  function h1(){
    var ex=document.querySelector('.zmy-h1');
    if(!home()){ if(ex) ex.remove(); return; }
    var t=isAR()?'أدوات احترافية وعدّة البريكولاج في الجزائر — ZED Mi Toolz':'Outillage professionnel et bricolage en Algérie — ZED Mi Toolz';
    if(document.querySelector('h1:not(.zmy-h1)')){ if(ex) ex.remove(); return; }
    if(!ex){ ex=document.createElement('h1'); ex.className='zmy-h1'; document.body.insertBefore(ex, document.body.firstChild); }
    if(ex.textContent!==t) ex.textContent=t;
  }

  /* ---- 4. fil d'Ariane sur la fiche produit (+ donnees structurees BreadcrumbList) ---- */
  function crumbs(){
    var title=document.querySelector('.block-product__title'), ex=document.querySelector('.zmy-bc');
    if(!title){ if(ex) ex.remove(); var j0=document.getElementById('zmy-bcld'); if(j0) j0.remove(); return; }
    var path=location.pathname;
    if(ex && ex.getAttribute('data-path')===path && ex.nextElementSibling===title) return;
    // 2026-12-23 : catalogue partage (001-zmdata) ; s'il n'est pas encore la, le fil d'Ariane attend le prochain passage
    var D=window.zmCatalogue && window.zmCatalogue.peek();
    if(!D) return;
    var slug=decodeURIComponent(path.replace(/^\/+|\/+$/g,'').split('/').pop()), p=D.bySlug(slug);
    if(!p) return;
    var size={}; D.p.forEach(function(x){ x.c.forEach(function(id){ size[id]=(size[id]||0)+1; }); });
    var cats=p.c.filter(function(id){ var t=D.c[id]||''; return t && t.indexOf(' : ')<0; }).sort(function(a,b){ return size[b]-size[a]; });
    var chain=cats.length>1 ? [cats[0], cats[cats.length-1]] : cats.slice(0,1);
    var ar=isAR(), base=ar?'/ar/tournevis':'/tournevis', C=window.__zmbC||{};
    var name=function(id){ var c=C[id]; return c ? (ar?c[5]:c[3]) : D.c[id]; };
    var items=[[ar?'الرئيسية':'Accueil', ar?'/ar':'/']].concat(chain.map(function(id){ return [name(id), base+'?category='+id]; }));
    var h='';
    items.forEach(function(it){ h+='<a href="'+esc(it[1])+'">'+esc(it[0])+'</a><span class="zy-sep">›</span>'; });
    var pt=(ar&&p.st)?p.st:p.t; h+='<span class="zy-cur">'+esc(pt)+'</span>';
    if(!ex){ ex=document.createElement('nav'); ex.className='zmy-bc'; }
    ex.setAttribute('aria-label', ar?'مسار التصفح':'Fil d’Ariane'); ex.classList.toggle('rtl',ar); ex.setAttribute('data-path',path); ex.innerHTML=h;
    title.parentNode.insertBefore(ex, title);
    var ld={'@context':'https://schema.org','@type':'BreadcrumbList','itemListElement':items.concat([[p.t, path]]).map(function(it,i){ return {'@type':'ListItem','position':i+1,'name':it[0],'item':location.origin+it[1]}; })};
    var j=document.getElementById('zmy-bcld'); if(!j){ j=document.createElement('script'); j.type='application/ld+json'; j.id='zmy-bcld'; document.head.appendChild(j); }
    j.textContent=JSON.stringify(ld);
  }

  /* ---- 5. accueil sur telephone : bandeau orange compact + 4 cartes de confiance en 2x2 ---- */
  var TB='@media (max-width:560px){.top-bar{padding:7px 10px 8px!important;text-align:center}.top-bar>.line:nth-of-type(n+3){display:none!important}.top-bar>.line:nth-of-type(-n+2){display:inline-block!important;width:auto!important;font-size:12px!important;margin:0 3px 6px!important;white-space:nowrap;vertical-align:middle}.top-bar>.line span,.top-bar>.line .icon{margin:0 1px!important;padding:0!important}.top-bar>.line .icon{font-size:12px!important}.top-bar>.line .green-dot{margin:0 4px!important}.actions-row{margin-top:2px!important;gap:6px!important}}';
  var ZT='@media (max-width:560px){.zmt{grid-template-columns:1fr 1fr!important;gap:8px!important;padding:6px 8px 4px!important}.zmt-i{min-height:0!important;padding:8px!important;gap:6px!important;align-items:flex-start!important}.zmt-ic{width:26px!important;height:26px!important;font-size:15px!important;flex:none}.zmt-t{font-size:12.5px!important;line-height:1.25!important}.zmt-a{font-size:11px!important;line-height:1.3!important}}';
  function inject(d,id,css){ if(!d || !d.head || d.getElementById(id)) return; var s=d.createElement('style'); s.id=id; s.textContent=css; d.head.appendChild(s); }
  // 2026-12-23 : la meme CSS est mise dans le HTML de l'embed DES SA CREATION (interception srcdoc de 35-zmimg,
  // window.__zmSrcdoc) : le bandeau et les cartes s'affichent deja compacts, au lieu de retrecir 8 s plus tard en
  // faisant remonter toute la page (sauts mesures sur l'accueil telephone). inject() reste pour les embeds deja crees.
  // A la FIN du document : elle doit passer apres la CSS que 12-topbar ajoute dans <head> (cartes en 1 colonne sous 460 px).
  function avecCss(h,id,css){ if(h.indexOf('id="'+id+'"')>=0) return h; var st='<style id="'+id+'" data-zm="creation">'+css+'</style>';
    window.__zmyCree=(window.__zmyCree||0)+1;
    var i=h.search(/<\/body>/i); if(i<0) i=h.search(/<\/html>/i);
    return i<0 ? h+st : h.slice(0,i)+st+h.slice(i); }
  (window.__zmSrcdoc=window.__zmSrcdoc||[]).push(function(h){
    if(!home()) return h;
    if(/class=["'][^"']*\btop-bar\b/.test(h) && h.indexOf('actions-row')>=0) h=avecCss(h,'zmy-tb',TB);
    if(/class=["'][^"']*\bzmt\b/.test(h)) h=avecCss(h,'zmy-zt',ZT);
    return h; });

  /* ---- 6. bandeau d'accueil : version FR en francais, version AR sans les morceaux en francais ---- */
  var FR={
    'فالبرد... و معاك':'Le froid ? On est avec vous.',
    'تدفئة · عزل · راحة الشتاء — Chauffage, isolation & confort':'Chauffage · isolation · confort d’hiver',
    'اكتشف المجموعة ←':'Découvrir la collection →',
    'كلش متوفر... و الحل علينا':'Tout est disponible… la solution, c’est nous',
    'عدة، كهرباء، سباكة، منزل — Tout l\'outillage en un seul endroit':'Outillage, électricité, plomberie, maison : tout en un seul endroit',
    'تصفّح الكتالوج ←':'Parcourir le catalogue →',
    'نوصّلوهالك لباب دارك':'Livré jusqu’à votre porte',
    'الدفع عند الاستلام — Livraison 69 wilayas · Paiement à la livraison':'Livraison 69 wilayas · Paiement à la livraison',
    'اطلب الآن ←':'Commander →',
    'أدوات محترفة بأسعار معقولة':'Des outils pros à prix justes',
    'شوف المنتجات ←':'Voir les produits →'
  };
  function hero(d){
    if(!d || !d.querySelector('.zh')) return;
    var ar=location.pathname.indexOf('/ar')===0;
    d.querySelectorAll('.zh-h,.zh-p,.zh-b').forEach(function(e){
      if(e.children.length) return;
      var t=e.textContent.trim();
      if(!ar){ if(FR[t] && t!==FR[t]) e.textContent=FR[t]; }
      else { var i=t.indexOf(' — '); if(i>0 && /[؀-ۿ]/.test(t.slice(0,i)) && !/[؀-ۿ]/.test(t.slice(i+3))) e.textContent=t.slice(0,i); }
    });
    var cib=d.querySelector('.zh-cib'); if(!cib || cib.getAttribute('data-zmy')) return;
    var it=cib.querySelectorAll(':scope>i'); if(it.length!==3) return;
    if(!ar){
      it[0].innerHTML='<span class="zh-card">CIB</span> <b>Paiement électronique</b> par carte';
      it[1].innerHTML='<span class="zh-card alt">Edahabia</span> Carte Edahabia ou CIB';
      it[2].innerHTML='💵 <b>Paiement à la livraison</b>';
    } else {
      it[2].innerHTML='💵 <b>الدفع عند الاستلام</b>';
    }
    cib.setAttribute('data-zmy','1');
  }

  function frames(){
    if(!home()) return;
    document.querySelectorAll('iframe').forEach(function(f){
      var d; try{ d=f.contentDocument; }catch(e){ return; } if(!d || !d.body) return;
      if(d.querySelector('.top-bar .actions-row')) inject(d,'zmy-tb',TB);
      if(d.querySelector('.zmt')) inject(d,'zmy-zt',ZT);
      if(d.querySelector('.zh')) hero(d);
    });
  }

  function tick(){
    try{ prices(); }catch(e){}
    try{ sticky(); }catch(e){}
    try{ h1(); }catch(e){}
    try{ crumbs(); }catch(e){}
    try{ frames(); }catch(e){}
  }
  function go(){ if(window.zmEvery) zmEvery(tick,500); else { tick(); setInterval(tick,1500); } }
  if(document.readyState==='complete') setTimeout(go,1200); else window.addEventListener('load',function(){ setTimeout(go,1200); });
})();
}catch(e){ if(window.console) console.warn("zm bundle: 34-zmy.js", e); }

/* ==== 35-zmimg-liste.js ==== */
try{
// genere par images_rangees.py (2026-12-23) : copies legeres (WebP 360 px) des images postimg / ibb des rangees de l'accueil,
// servies par jsDelivr depuis le commit a53a62f. 35-zmimg les utilise a la place des originaux (repli : l'original).
window.__zmImgBase='https://cdn.jsdelivr.net/gh/khaledzemmour46-hue/zedmi-site@a53a62f38f41eb8fd4990d14aaeaa26db25c4ecc/img/r/';
window.__zmImgSet='02cKpMb5 02vGx6zC 0NTgQmjF 0yz0p50w 13dHrYfT 158zKBh5 15TtvcQp 1RvxV09Z 1Xk7h7dP 1tcLwfrp 25N1PsQf 26mBBsyT 28KxsS9j 28bNxg5M 2pZw740 2yS6K0yB 2ytt2SmY 3JJHjC6m 3RKzwqnx 3RXXKKf0 3xDLLhwN 44SjJYg0 4dKqtGvp 4dykxdGq 4xyjQwh2 5NjNZgd 63PpcCq2 65kXXqqq 66kr0g68 6RttP5cq 6pPPQVWN 7Y74d326 7ZvfSwpF 7hzNw7fw 856tcxyR 85DTHDhj 8CzHrfYg 8cJVLyFY 8zn9mdS9 8zqNJkP8 90b3Qh9L 9MPpHLy5 9QRL0250 9X6VLRK8 9fzkW7qq B5CMz4hQ B6NVFwCs BQcXkTY5 BQv2Wscg Bb0p6fMy Bv4bwNQ9 Bvg8T82q C1JBjCm7 C1bGTK5X C5KSKGpG CLxYBNgJ CsBndWYq Csvc7Tq1 CxLhDvM9 D0c5SW6h D0gg4bXh DzHY7srF FFL2y5J1 FHZSrcHX FHn5Mw44 FK19mWCD FKC2Cphk G3Zjv5GL GhTzmXWR GhkjfkW2 GpryGVhv GtdJTyyF HLH1rNb3 HW7kW3TG Hs7PjcNk HsWpfsLV HxLw5b98 J0XW8DRJ J0jG1ZR9 J0sfwCW4 J4Q6stwq J7SNM55p JhCCz8vN JnLhwMsL KY4j1dZW KYRFSjz0 KpSXxVF1 KzYzmzMv KzZCYWQq L5Cjmw5F LDdqZFtx LXLqsVB6 LXhNGgkw LhHsn5cm Ls4pbhL2 Ls7WSZCj MDHHcRnH MGCLmXgL MGq4p4p3 My6dtnLZ MyJkP5zC N0Wgp9TY N0kJhPSX NFX1Ys2z NFnMbSsW NFyYKs3P Nj3Kj8Jx Nj8n75v9 NjDksQGN NjdQs1tH PJm2441v PZjLdh91 PfyvQwJM PrdD9B7y QCV4sV2B QFTybcXg QMXqhH7v QMvfCCmz QdYKYCdh R00YSs51 RCWMm38S RCYwzyPK RVf43k4d RZjJt8Wv SQ1HyD9t SQDbhMMq T1NwMnWX T1b88xp8 TPg0G0Hk V6CVkL2c VNdyRpCM Vk8XbsTj Vv9nYc1d W1Q6DBnr W4qq0jDN WbZt3ZSZ Wz0N63yr Wz7xXHnK WzYs9FCP WzxQTY2n XNC5SzZL XvZNjdL4 Y2y7dbwx YCCDmxT1 YCvWYN3z YCx1nMPb YS9mdgYm YSTgPjch YSw2yptD Z5dhmn7K ZKTfyhQf ZR7N696y ZRcnHGTM ZRgfVJH9 ZRh3dgwL ZY21xXST ZYNGTVhQ Zn3TJRFK ZnvpXysH brD9v6C7 brLbwTjg bvDHcktN bvK77R4D cCTBcrzF cJkTLdV2 cSS2SgfD d03xPFxj d07Z0q3d d0RK3wBt d1P6QMdx dtVRS3CD fLP6FB3g fLR4K02f fRQhMB1k fRrGysH8 fT5Zwx7K fTX3RqqT fTrfdPMs fYrtYj5h fy6P5dbP fyJJfLz1 fyL6rRS9 fyVW3Cc3 fyhjPsR1 g2N0BCB8 g2zqpb6Z gbCB877g gjfwJBTK gkVbK4Sn gkfjMPMF h4X7Q1PC h4m8JLPm hPPrt1zW hjBGKQG2 hxnf3t9H j5BJ5pzP jd1BvmY2 jkvFNSZ2 k4wRNV38 k5LbXV3T k5t1DmSK k5tZk4sh kGQ4j32H kXHWZ0LT kXz4r0Q4 kgpVfV4b kvLXLkK m2NQjT9P m2mmrpJh mCMMV0rr mD8J1S53 mDkWnZgT mk2ynq3Q mrP41t8j mrcTXYKm nV7nfz19 ncKkQ4yG ncgqrQ1t ncp8X0n4 nhBTCNky nhwbkx28 nzwwThY2 pB389HNB pXyrQc3q pd0j7fd0 pdF81vgg q7V30vNF qRCcByc6 qRS3BpyN qRXhYtGZ qq1tJ9SK rFzkhQ5J rmgBjrmn rsLs2t0j sXVF5cVX sXYcvn4y sXz7Pgy4 sfk6WDvR sgLK8GgJ tCDR7zWm tJGmZGHh tTbmkLjR tgVDHR1R v8VYgBWw vTMb3XMM vTcCdVHL vTyp7sW6 vZ3Mh7vp vm7Dt1F2 wx7ZJG2L x12Jf2Lt x1zwpMc4 x8zkw6bj xCM6Spbj xTY49Q5V y8CLkw4h yYPBVwCK ydkW97BJ yx0XkZhd yx4cnDLN yxg6JWV7 zB6YvjM8 zBk9jfq1 zDj4WqLB zGNScHdm zGd01q2S zT0LvW3P zfr994rq';
}catch(e){ if(window.console) console.warn("zm bundle: 35-zmimg-liste.js", e); }

/* ==== 35-zmimg.js ==== */
try{
// 35-zmimg (2026-11-30) : les ≈ 268 images des rangees de l'accueil (postimg / ibb) ne sont plus telechargees d'un coup.
// Les rangees sont des iframes « srcdoc » creees par Hostinger (Vue) apres l'affichage. On intercepte iframe.srcdoc :
// dans le HTML d'une rangee (.product-card), chaque <img src="http..."> devient <img data-zsrc="...">. Un
// IntersectionObserver remet src quand l'iframe arrive a 700 px de l'ecran : toute la rangee se charge d'un coup,
// donc le defilement automatique des cartes ne montre pas de trous. La hauteur des images est fixe (.product-img
// 110 px, 150 px sur ordinateur) : rien ne bouge a l'affichage. Le bloc des logos (.logo-track) n'est pas touche
// (13-marques-logos lit les src pour dedoublonner).
// 2026-12-23 : chaque image postimg / ibb qui a une copie legere (WebP 360 px, liste 35-zmimg-liste.js, faite par
// images_rangees.py, servie par jsDelivr) est remplacee par cette copie : 16,7 Mo -> 3,0 Mo pour les 268 images.
// Si la copie ne charge pas, l'image d'origine (gardee dans data-zorig) la remplace.
// Controle : window.__zmimgN = images differees, __zmImgOk = images servies en copie legere,
// window.__zmimgLate = rangees rechargees en retard ; iframe reveillee : f.__zmimgOn.
(function(){
  if(window.__zmimg) return; window.__zmimg=1;
  var P=window.HTMLIFrameElement && HTMLIFrameElement.prototype, D=P && Object.getOwnPropertyDescriptor(P,'srcdoc');
  if(!D || !D.set || !D.configurable || !window.IntersectionObserver) return;
  var RE=/<img\b([^>]*?)\ssrc=(["'])(https?:\/\/[^"'<>]+)\2/gi;
  window.__zmimgN=0; window.__zmImgOk=0;
  var LB=window.__zmImgBase||'', LS=' '+(window.__zmImgSet||'')+' ', LRE=/^https?:\/\/i\.(?:postimg\.cc|ibb\.co)\/([A-Za-z0-9]+)\//;
  function leger(u){ var m=LB && LRE.exec(u); return (m && LS.indexOf(' '+m[1]+' ')>=0) ? LB+m[1]+'.webp' : ''; }
  function tx(h){
    if(typeof h!=='string' || h.indexOf('product-card')<0 || h.indexOf('logo-track')>=0) return h;
    return h.replace(RE, function(m,a,q,u){ window.__zmimgN++; var l=leger(u);
      if(l){ window.__zmImgOk++; return '<img'+a+' data-zsrc='+q+l+q+' data-zorig='+q+u+q; }
      return '<img'+a+' data-zsrc='+q+u+q; });
  }
  function repli(){ var o=this.getAttribute('data-zorig'); if(o){ this.removeAttribute('data-zorig'); this.src=o; } }
  // 36-zmrow (vrais produits de la boutique) remplace d'abord les cartes de la rangee si sa categorie est assez remplie.
  function fill(f){ try{ var d=f.contentDocument; if(!d || d.readyState==='loading') return;
    if(window.__zmrowApply) window.__zmrowApply(d);
    var im=d.querySelectorAll('img[data-zsrc]');
    for(var i=0;i<im.length;i++){ var m=im[i]; if(m.getAttribute('data-zorig')) m.onerror=repli;
      if(!m.getAttribute('src')) m.setAttribute('src', m.getAttribute('data-zsrc')); m.removeAttribute('data-zsrc'); } }catch(e){} }
  // Reveil : on attend les produits de la boutique (36-zmrow) au plus 6 s, pour ne pas telecharger pour rien les
  // images d'origine d'une rangee qui va etre convertie. 2026-12-23 : c'est aussi le reveil de la premiere rangee qui
  // lance le telechargement du catalogue partage (001-zmdata), sinon differe apres l'affichage de la page.
  function wake(f){ if(f.__zmimgOn) return; f.__zmimgOn=1;
    var parti=false, go=function(){ if(parti) return; parti=true; fill(f);
      f.addEventListener('load', function(){ fill(f); setTimeout(function(){ fill(f); }, 1500); });
      setTimeout(function(){ fill(f); }, 4000); };
    var R=window.__zmrowReady; if(R && R.then){ if(window.zmCatalogue) window.zmCatalogue(function(){}, true); R.then(go, go); setTimeout(go, 6000); } else go(); }
  var io=new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting){ io.unobserve(e.target); wake(e.target); } }); }, {rootMargin:'700px 0px'});
  try{
    Object.defineProperty(P,'srcdoc',{configurable:true, enumerable:D.enumerable, get:D.get, set:function(v){
      // autres blocs : retouches du HTML d'un embed avant sa creation (34-zmy : CSS compacte du bandeau et des cartes)
      var H=window.__zmSrcdoc; if(H && typeof v==='string') for(var k=0;k<H.length;k++){ try{ v=H[k](v); }catch(e){} }
      if(this.__zmimgOn) return D.set.call(this, v);
      var t=tx(v); if(t!==v && !this.__zmimgObs){ this.__zmimgObs=1; try{ io.observe(this); }catch(e){} }
      return D.set.call(this, t); }});
  }catch(e){ return; }
  // Hostinger place le Custom code a la FIN du <body> : si la page (Vue) a deja cree des rangees avant ce script
  // (frequent quand son JS est en cache), on recharge celles qui sont loin de l'ecran avec le HTML differe ;
  // le document precedent et ses telechargements d'images en cours sont abandonnes. Rangees proches : on n'y touche pas.
  window.__zmimgLate=0;
  var fr=document.getElementsByTagName('iframe'), vh=window.innerHeight||800;
  for(var i=0;i<fr.length;i++){ var f=fr[i], h; if(f.__zmimgObs || f.__zmimgOn) continue;
    try{ h=D.get.call(f); }catch(e){ continue; }
    if(!h || h.indexOf('product-card')<0 || h.indexOf('logo-track')>=0 || h.indexOf('data-zsrc')>=0) continue;
    var r=f.getBoundingClientRect(); if((r.width || r.height) && r.bottom>-700 && r.top<vh+700) continue;
    window.__zmimgLate++; f.srcdoc=h; }
})();
}catch(e){ if(window.console) console.warn("zm bundle: 35-zmimg.js", e); }

/* ==== 36-zmrow-mains.js ==== */
try{
// 36-zmrow-mains : produits dont la photo principale montre la main (genere par mains.py, ne pas modifier a la main).
// 177 produits a la main, 123 sans main (Sans Gemini), sur 435 produits de la boutique.
(function(){ var M=window.__zmMains={}; ["prod_01M7JZECKF8XAWE7KQA7YN75KN", "prod_01M7JZECKF9NXH6E7SEYPQ2ATQ", "prod_01M7JZECKFTXVJ3FNC8JEYWQBJ", "prod_01M7JZECKG0CQ9DR867FSYPMJ1", "prod_01M7JZECKG1HB1747CHJP6XXJH", "prod_01M7JZECKG2YVTZZT39RCDWDN7", "prod_01M7JZECKG859G7TEKXBZ68G0H", "prod_01M7JZECKGB6KDVJYT70GBKX9V", "prod_01M7JZECKGGSC8TE0ZZV9JV82C", "prod_01M7JZECKH5ADHCBH4FSSXS7WX", "prod_01M7JZECKHF7XCFN0E0PG7A9Q5", "prod_01M7JZECKHK4D9WVSNDYZ9X6CX", "prod_01M7JZECKHM5MJVDKYED0B9HGK", "prod_01M7JZECKHSRT0GYRSCC5ADG1J", "prod_01M7JZECKHVN5K8J42KBE7XHBT", "prod_01M7JZECKJD6BZYS0A4T72WETX", "prod_01M7JZECKJS9HCY6N58MTM0ZF0", "prod_01M7JZECKJW8VG7FVQ2E4PXDCW", "prod_01M7JZECKJWTPBEY10JVHVF9ZH", "prod_01M7JZECKJY4ASRHFJY9RQCRXG", "prod_01M7JZECKKFMTYKCANFHT3JQ9J", "prod_01M83RGY246AT7S6Y2QWN0W1ZA", "prod_01M83RGY247J4MNJ4HDNCQ38WR", "prod_01M83RGY24AST9CG4YVX2A3PHQ", "prod_01M83RGY24S3D38247N0XV1D54", "prod_01M83RGY25663ADZWYY1Q99TC9", "prod_01M83RGY2579MPT8QGY774C6KV", "prod_01M83RGY257B6TRYC3G5QEF9YW", "prod_01M83RGY257RQ7KRRY8JP5WZD5", "prod_01M83RGY25BD5RC137WWY3QT8H", "prod_01M83RGY25FQGV5JDFD912XE5R", "prod_01M83RGY25GX0TTC4R570N92ZE", "prod_01M83RGY25JHBNBGG92ZHXK1ZJ", "prod_01M83RGY25KH4PBNJR6DVBQ0NK", "prod_01M83RGY25M9CJ5FFVB23F6MS1", "prod_01M83RGY25RBFT6VJ2CPHAZMC0", "prod_01M83RGY25TCGGC6GG1MC9DGV1", "prod_01M83RGY25YH1DZB2MVG1KR8SS", "prod_01M83RGY2636K2ZNGGY8MT8HWT", "prod_01M83RGY269809BP92G07MGAEF", "prod_01M83RGY269ESA4ZZ4CK2VJ1A7", "prod_01M83RGY26AHJR4TBV0RDHM7H8", "prod_01M83RGY26J3MQT7WYTEM65P7P", "prod_01M83RGY26KWGMRRMW26D8MH6V", "prod_01M83RGY26SW1P39DB37K8Z012", "prod_01M83RGY26VH8VTX2CC7FS3FEC", "prod_01M83RGY26XPH5PS4YW6T8S834", "prod_01M83RGY272B96CN6YZ417GQQ9", "prod_01M83RGY27K687TJCZ6TCHWKGY", "prod_01M83RGY27QP0CFCFJZBENKG6J", "prod_01M83RGY27QRK55VKRY8BE1ZZC", "prod_01M83RGY27T5YCC6MQ5RGF49FH", "prod_01M83RGY27V46893N0YHJNVX67", "prod_01M83RGY27VCYXP73EC1EQYDVY", "prod_01M83RGY27VJNV889R2NA9BASP", "prod_01M83RGY27WQNW1SSXN08THQH7", "prod_01M83RGY27ZRGZWSSWN9P00D6H", "prod_01M83RGY2808P08X4M3NSRT02C", "prod_01M83RGY282E50X6NKPVCXA00E", "prod_01M83RGY284ZKT37H33CCTVF8E", "prod_01M83RGY289DYX6FWK5W83WWFF", "prod_01M83RGY28AQ507QDPMXXBZ604", "prod_01M83RGY28HRWZKSQ98QA3XPSQ", "prod_01M83RGY28QDM06P3QGZZNQNHX", "prod_01M83RGY28RB929RFXR2B5WHNG", "prod_01M83RGY28RJMQA7TDQ7CZTA1D", "prod_01M83RGY28VBYVG0BTE047DWHM", "prod_01M83RGY28W0N8S3BZ1A3HVF33", "prod_01M83RGY28YF1D1MMNY6CBT4QJ", "prod_01M83RGY290NCF2AG5VP60C69G", "prod_01M83RGY290PMH24DH9N1QF9BZ", "prod_01M83RGY290Z0J010Y130NN83E", "prod_01M83RGY29393F0AX15YGXRP6R", "prod_01M83RGY294YF1NKDNN79WC0ZB", "prod_01M83RGY29B6RKXZWC94WANRCA", "prod_01M83RGY29CYHYSP0D72W5A3D0", "prod_01M83RGY29D8JXPCK5QWSJWQ28", "prod_01M83RGY29ERHACVPDV629ZH40", "prod_01M83RGY29P63SZQ5WV9XG8GBK", "prod_01M83RGY29PAHM03PVHNG3A2B9", "prod_01M83RGY29RRACWCXYXNM31CYG", "prod_01M83RGY29SCTEV1FR0CYXK906", "prod_01M83RGY29XRHYYDX1A5ZC6AZT", "prod_01M83RGY2A0ZM1ZV5ZEKG4TDKB", "prod_01M83RGY2A4Z82ZYS24MPM4GSA", "prod_01M83RGY2ACQ9N2Y695Z6GMZ9D", "prod_01M83RGY2AEH2ST7H8YVDWGERR", "prod_01M83RGY2AFAYRKKJ5C9W72XPY", "prod_01M83RGY2APNHXC00WXXRE34EZ", "prod_01M83RGY2AQ3SBFNAAXWSDHD70", "prod_01M83RGY2ARXCB8YWQV22793S8", "prod_01M83RGY2ATECDWWVPG8KNZ0F2", "prod_01M83RGY2AWCHYDE2JP1GM9EKC", "prod_01M83RGY2BSYSX1SDCDQ83ZAN2", "prod_01M83RGY2BY4Y5FFF8T2HRWN2J", "prod_01M83RGY2CCT7QYV56ZJ9MZ2MY", "prod_01M83RGY2CK6NYB9PMKDPD99BY", "prod_01M83RGY2CTWYSZKW59N0WC2FH", "prod_01M83RGY2D46JBK0VV4W311DXD", "prod_01M83RGY2D6WDGPFGSTR1V0GMX", "prod_01M83RGY2D75E1H4W0TPSGB158", "prod_01M83RGY2D98S097SDMX83CXGF", "prod_01M83RGY2D9SGDQ49103DCVJH9", "prod_01M83RGY2DK0WN3G85V2QH8PNK", "prod_01M83RGY2DSP7K4PW25Q68SGA0", "prod_01M86R4AWD9XB2R4CNQBQ0FRGX", "prod_01M86R4AWDBGEW4KMZRQP55HD9", "prod_01M86R4AWDCD86S9V40VHM3R7J", "prod_01M86R4AWDZXAEPBKESHN18YQD", "prod_01M86R4AWE7RZAHRHEYN6116BZ", "prod_01M86R4AWEVP995YS1HW0WJXK1", "prod_01M86R4AWF4V9CEQTN36379FMB", "prod_01M86R4AWFBW5G3ECEW96EGQSS", "prod_01M86R4AWFG6DMY45RR39E3FWX", "prod_01M86R4AWG0VQS1QWZV1Y5GXYB", "prod_01M86R4AWGMECJVMD9AKWWTV96", "prod_01M86R4AWH8EZPAG4CBT4CBT2C", "prod_01M899WDQ498K0HS7B0P78G1YP", "prod_01M899WDQ49Y65Q7S4FAZB1K8N", "prod_01M899WDQ4Q1GGGDMPRF18Z59R", "prod_01M8CKKZHVYHVG4Z9JMHW6FKQJ", "prod_01M8CKKZHVYWATTJ7JT0X4XRDF", "prod_01M8CKKZHW3KQXVC1X5QDNJWJF", "prod_01M8CKKZHW3MFCXMD89DN605GC", "prod_01M8CKKZHWC9NR1Y4EAG3Q013Y", "prod_01M8CKKZHWGKGNCYPWWGS87DC2", "prod_01M8CKKZHWGSQNJSG2QZND8HSG", "prod_01M8CKKZHWQS331M3TCARNTFA1", "prod_01M8P2MRFAWNND274T2BCRP8K7", "prod_01M8P2MRFB2RJ8T1A4X9MTWX9E", "prod_01M8P2MRFB4QDKFHKBP32YFWST", "prod_01M8P2MRFCAS690Y0ANC5SW8ZP", "prod_01M8P2MRFCFNS1JK55143RVJDN", "prod_01M8P2MRFD8DV20S61SJYRCMDP", "prod_01M8P2MRFDJBVV6P2PZJ0ZRG55", "prod_01M8P2MRFDK3QHWRSGJQZAW5C1", "prod_01M8P2MRFDNARQ9E9VAXWQQY5N", "prod_01M8P2MRFE8VP4EH3NW1WD95FH", "prod_01M8P2MRFETDWFXT3E53TMCVM6", "prod_01M8P2MRFEW47EBV0YX8K9XCFY", "prod_01M8P2MRFG4442K51G5RYA9B0Q", "prod_01M8P2MRFGJRA7ASHW5766VPMM", "prod_01M8P2MRFGXFYKS88NB0RSMV6V", "prod_01M8P2MRFH4HWBWA0RY7BJ08GN", "prod_01M8P2MRFHBRJMFD29HPR72RSB", "prod_01M8P2MRFHMYV76RQ3K09AYF9V", "prod_01M8P2MRFHTF9J142CMQN3CW2Z", "prod_01M8P2MRFJZY242EF34ZAPJ80E", "prod_01M8P2MRFK07TP6MY2MVX37KKF", "prod_01M8P2MRFK41CWM8003FWJDRM9", "prod_01M8P2MRFK6BR4W75XFK6Q06JS", "prod_01M8P2MRFKJ3ZJCH18YKGJVN4K", "prod_01M8PSWH8742NXHVG22SY3KHB8", "prod_01M8PSWH876GN4CKXGZC6XTMHH", "prod_01M8PSWH87C56DQCRKYQAXC9J4", "prod_01M8PSWH87DY8NX4Y7PFQY73AA", "prod_01M8PSWH87FW3YG30ZTEMYZZSC", "prod_01M8PSWH883D99NXDC87CBHD4M", "prod_01M8PSWH885GYBPQRQA4KHMEYG", "prod_01M8PSWH887DKV648CB9NJPPBM", "prod_01M8PSWH888YSN1K4ZEWJ6YS8V", "prod_01M8PSWH88ES4Q551YJ5HERWJH", "prod_01M8PSWH88M36HA2Z0PRWKT0Y6", "prod_01M8PSWH88QKQC4AC49Q65EEH9", "prod_01M8PSWH88RN85BPCGH82FXZW8", "prod_01M8PSWH88RSMDY5DW3GBXC8EA", "prod_01M8PSWH88X6Z5GSZMGW7A1X69", "prod_01M8PSWH88XP64VC8WJM4W8QM7", "prod_01M8PSWH88XXV85E0SZ6FXXCJY", "prod_01M8PSWH88Y9876AMHGHKJKTJV", "prod_01M8PSWH893JG0R07H5M050G95", "prod_01M8PSWH89B57YN9TQQFN63G65", "prod_01M8PSWH89D2MTF61NMJEHT8QW", "prod_01M8PSWH89G5X4QD9MH8VJRFGC", "prod_01M8PSWH89G6TM1Y4QQ4GG4EHD", "prod_01M8PSWH89GW3NH6R0Z821KYZ5", "prod_01M8PSWH89TR6TCN49XQ47F1S1"].forEach(function(id){ M[id]=1; }); })();
}catch(e){ if(window.console) console.warn("zm bundle: 36-zmrow-mains.js", e); }

/* ==== 36-zmrow.js ==== */
try{
// 36-zmrow (2026-11-30, demande du proprietaire « منتجات المتجر ») : les rangees de l'accueil montrent les VRAIS produits
// de la boutique (photo hebergee par Hostinger et redimensionnee, prix reel, clic -> fiche produit, « Voir plus » ->
// la categorie) des que la categorie liee a la rangee contient assez de produits disponibles. Sinon la rangee garde ses
// cartes d'origine (images postimg/ibb differees par 35-zmimg) et bascule toute seule le jour ou la categorie est
// assez remplie (aucune intervention : il suffit d'ajouter des produits a la categorie dans la boutique).
// Priorite aux photos « a la main » (main gantee devant le mur ZED Mi, liste 36-zmrow-mains.js generee par mains.py),
// demande du proprietaire 2026-12-01 ; toutes les collections d'une rangee restent conformes a son titre marketing.
// Une rangee bascule des qu'elle a MIN (6) produits distincts de son theme ; les cases restantes repetent les premiers.
// Le choix des produits change chaque jour (melange stable sur la date) ; un produit n'apparait que dans une rangee ;
// les rangees aux plus petites categories choisissent en premier.
// Donnees : catalogue partage par tous les blocs (001-zmdata, un seul telechargement, garde 30 min).
// Changer la categorie d'une rangee : modifier ROWS (titre FR, titre AR, nombre de cartes, collections, exclusions).
// Controle : window.__zmrowState = { prod: nb de produits, rows: { n° de rangee: 'ok' | 'manque x/y' | 'sans categorie' } }.
(function(){
  if(window.__zmrow) return; window.__zmrow=1;
  var path=location.pathname.replace(/\/+$/,'');
  if(path!=='' && path!=='/ar') return;
  var AR=path==='/ar';
  var API='https://api-ecommerce.hostinger.com/store/scha_01M3931K9MMVP784KCNSDE98X3/';
  var ROWS=[
    ["Le Souffle Qu'il Faut à Votre Travail", "النفَس الذي يحتاجه عملك", 9, ['pcol_01M8PA2RQM9GFJR3F3P8XHK757'], []], // Machines & Équipement lourd
    ["Le Choix des Vrais Tôliers", "خيار سمكريّي السيارات المحترفين", 9, ['pcol_01M5HACXSM9FQXFMNQYD7WG3YP'], []], // Métier : Tôlier
    ["La Sécurité de Votre Enfant Avant Tout.", "سلامة طفلك قبل كل شيء.", 9, [], []], // pas encore de categorie
    ["Fini les Installations Désordonnées", "وداعاً للتركيبات العشوائية", 9, ['pcol_01M8PA2S1TG07H03C326GGM0F0'], []], // Électricité
    ["Équipez Votre Maison.", "جهّز منزلك.", 9, ['pcol_01M8P4NE666ZWNAZ5EY0R9TD3X'], ['pcol_01M8P6BF8YFEWZQW2MJKEPK2RK']], // Maison, Jardin & Saisons sauf Outillage de jardin
    ["Votre Santé n'a Pas de Prix.", "صحتك لا تُقدَّر بثمن.", 9, ['pcol_01M8P4NHX6V6MECN8E5ZPVRTF0'], []], // Protection & Sécurité (EPI)
    ["Ne Restez Plus Bloqué au Milieu du Travail", "لا تتوقف في منتصف العمل بعد اليوم", 12, ['pcol_01M7WNZ62PZR1W11G1MM0YYA97','pcol_01M5ATEZJT7X1MT8NE0DAFEWRJ'], []], // Pinces / Outillage à main
    ["L'Équipement Parfait pour Exposer et Organiser", "التجهيز المثالي للعرض والتنظيم", 9, [], []], // pas encore de categorie
    ["Prenez de la Hauteur en Toute Sécurité.", "اصعد بأمان تام.", 9, [], []], // pas encore de categorie
    ["Le Confort de la Maison, en Pleine Nature", "راحة المنزل في أحضان الطبيعة", 9, [], []], // pas encore de categorie
    ["Ne Laissez Plus Aucun Insecte Chez Vous.", "لا تترك أي حشرة في بيتك بعد اليوم.", 9, [], []], // pas encore de categorie
    ["Un Bon Outil Mérite un Bon Rangement.", "الأداة الجيدة تستحق تخزيناً جيداً.", 9, ['pcol_01M5HBFCQB5ZQMPT89ERRE8JKS'], []], // Conditionnement : Jeu / Coffret
    ["Ne Rachetez Pas du Neuf", "لا حاجة لشراء جهاز جديد", 6, ['pcol_01M8CP47B1CMG7GNY4ZE1J9MEX'], []], // Consommables, Accessoires & Pièces
    ["L'Insécurité Vous Inquiète ?", "هل يقلقك غياب الأمان؟", 9, ['pcol_01M8P4NJXS74F9JCXQ75ZHR3X3'], []], // Serrures et verrous
    ["La Précision d'un Vrai Pro", "دقّة المحترفين الحقيقيين", 9, ['pcol_01M5HBPK56GV8RJKHX0J7CEKF7','pcol_01M5HBMQJMKF2BP2RYT63KV9QT','pcol_01M7WPDNT6B7MFY904B5PETAJN','pcol_01M86P1QZCYM18CNWBSE949MSM'], []], // Usage : De précision / Métier : Électronicien / Type : Pince à bec long / Type : Pince à circlips
    ["Fini la Quincaillerie Peu Fiable.", "وداعاً للخردوات غير الموثوقة.", 9, ['pcol_01M8P4NJCQESDSKX6WRVSFZ0KM','pcol_01M8PT6A1YJJ9R9BWN18EFEC03','pcol_01M8P4NJXS74F9JCXQ75ZHR3X3'], []], // Quincaillerie & Fixation / Cloueurs et agrafeuses manuels / Serrures et verrous
    ["Fini les Fuites d'Eau.", "وداعاً لتسرّب المياه.", 9, ['pcol_01M8P4NH8MPF8HHRGS576JC9F5','pcol_01M8PT6FBVKCDY4FT26R7NVWTK','pcol_01M86P1N6GHTJ2397QHWTRC84J','pcol_01M5HBGP8N19BYE6WND2JTSWGA'], []], // Plomberie & Sanitaire / Outils de plomberie / Type : Clé à griffe / Métier : Plombier / Chauffagiste
    ["Fini le Véhicule Mal Équipé", "وداعاً للسيارة ناقصة التجهيز", 9, ['pcol_01M8CP49T5E1EW2WEF3XSJ4MQP'], []], // Mécanique & Auto
    ["Fini les Traces sur les Murs.", "وداعاً لآثار الطلاء على الجدران.", 9, ['pcol_01M8PT6GEQACMX6ME60XTMNQT1'], []], // Peinture & Droguerie
    ["L'Artisanat Exige la Perfection.", "الحِرف اليدوية تتطلب الإتقان.", 9, ['pcol_01M5HBNDK869W67FW18KZT9Y0Z','pcol_01M842QE7MEFYWJYC1CJ5XB1KQ','pcol_01M843AMQF4YC8CZ27ZMV0ZYJS','pcol_01M5HBHC6M6K2SG17FWN6SYR3X'], []], // Métier : Artisan Créateur / Ciseaux et Cutters / Scies à main / Métier : Menuisier
    ["Le Détail qui Change Tout", "التفصيل الذي يغيّر كل شيء", 9, [], []], // pas encore de categorie
    ["Fini la Jungle dans Votre Cour.", "وداعاً لغابة الأعشاب في فناء منزلك.", 9, ['pcol_01M8P6BF8YFEWZQW2MJKEPK2RK','pcol_01M8P4NFTJ8CJS2XW78EKC30J5'], []], // Outillage de jardin / Métier : Jardinier
    ["L'À-Peu-Près Vous Coûte Cher.", "التقريب يكلّفك غالياً.", 9, ['pcol_01M8P4NETKYZ0TB8SYVE5NSBNE'], []], // Mesure et traçage
    ["Fini le Bricolage Fragile.", "وداعاً للأعمال الهشّة.", 9, ['pcol_01M8PT6GEQACMX6ME60XTMNQT1'], []], // Peinture & Droguerie
    ["La Puissance à l'État Pur", "القوة في أنقى صورها", 9, ['pcol_01M8CP4CK33C6FNTQCX31ARN4M'], []], // Outillage électroportatif
    ["Stop au Froid.", "وداعاً للبرد.", 12, [], []], // pas encore de categorie
    ["Notre Gamme de Plastique Premium", "تشكيلتنا من البلاستيك الفاخر", 9, [], []], // pas encore de categorie
    ["Une Fixation Solide pour Vos Rideaux", "تثبيت متين لستائرك", 9, [], []], // pas encore de categorie
    ["Stop aux Coins Sombres", "وداعاً للزوايا المظلمة", 9, ['pcol_01M8PA2S1TG07H03C326GGM0F0'], []], // Électricité
    ["Ne Soudez Plus de Travers.", "لا تلحم بشكل مائل بعد اليوم.", 9, ['pcol_01M8CP46W86HWK16F9MDVVBAK7'], []]  // Consommables de soudure
  ];
  var DATA=null, ASSIGN=null, MIN=6, MAINS=window.__zmMains||{}, state={prod:0, mains:0, rows:{}};
  window.__zmrowState=state;
  function norm(s){ s=String(s||'').toLowerCase(); try{ s=s.normalize('NFKD'); }catch(e){}
    return s.replace(/[̀-ًͯ-ٰٟـ]/g,'').replace(/[^a-z0-9ء-ي]+/g,''); }
  var IDX={}; ROWS.forEach(function(r,i){ IDX[norm(r[0])]=i; IDX[norm(r[1])]=i; });
  function hash(s){ var h=2166136261; for(var i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619)>>>0; } return h; }
  function has(p,cols){ for(var k=0;k<cols.length;k++) if(p[6].indexOf(cols[k])>=0) return true; return false; }
  // DATA : [id, titre, sous-titre (arabe), slug, prix DA, image, collections, sku, affichable] (depuis 001-zmdata)
  // 2026-12-23 : catalogue partage (001-zmdata). Il part quand la premiere rangee approche de l'ecran (35-zmimg
  // appelle zmCatalogue(..., true)), sinon apres l'affichage de la page ; garde 30 min, un seul telechargement.
  var ready=new Promise(function(res){
    window.zmCatalogue(function(C){
      DATA=C.p.map(function(x){ return [x.id, x.t, x.st, x.s, x.m, x.th, x.c, x.sku, x.ok]; });
      window.__zmrowData=DATA; res(true);
    });
  });
  window.__zmrowReady=ready;
  function assign(){
    if(ASSIGN || !DATA) return; ASSIGN={}; state.prod=DATA.length;
    var day=new Date().toISOString().slice(0,10), used={}, hk={};
    DATA.forEach(function(p){ hk[p[0]]=hash(p[0]+day); });
    ROWS.map(function(r,i){ return [r[3].length ? DATA.filter(function(p){ return p[8] && has(p,r[3]) && !has(p,r[4]); }).length : -1, i]; })
      .filter(function(x){ if(x[0]<0) state.rows[x[1]]='sans categorie'; return x[0]>=0; })
      .sort(function(a,b){ return a[0]-b[0] || a[1]-b[1]; })
      .forEach(function(x){ var i=x[1], r=ROWS[i], cand=[], seen={};
        // candidats : toutes les collections de la rangee (toutes conformes a son titre) ; d'abord les photos
        // « a la main » (36-zmrow-mains, demande du proprietaire 2026-12-01), puis l'ordre des collections, puis le melange du jour
        r[3].forEach(function(c,ci){ DATA.forEach(function(p){
          if(p[8] && p[6].indexOf(c)>=0 && !has(p,r[4]) && !used[p[0]] && !seen[p[0]]){ seen[p[0]]=1; cand.push([p,ci]); } }); });
        cand.sort(function(a,b){ return (MAINS[a[0][0]]?0:1)-(MAINS[b[0][0]]?0:1) || a[1]-b[1] || hk[a[0][0]]-hk[b[0][0]]; });
        var pick=cand.slice(0,r[2]).map(function(c){ return c[0]; }), k=pick.length;
        // une rangee bascule des qu'elle a MIN produits distincts de son theme ; les cases restantes repetent les
        // premiers (comme les rangees d'origine, qui repetaient deja des cartes)
        if(k>=Math.min(r[2],MIN)){
          pick.forEach(function(p){ used[p[0]]=1; });
          for(var j=k; j<r[2]; j++) pick.push(pick[j-k]);
          ASSIGN[i]=pick; state.rows[i]='ok'+(k<r[2] ? ' ('+k+' produits)' : '');
          state.mains+=pick.filter(function(p){ return MAINS[p[0]]; }).length;
        } else state.rows[i]='manque '+k+'/'+Math.min(r[2],MIN);
      });
  }
  var CSS='.product-card[data-zmrow]{cursor:pointer}.product-card[data-zmrow] .product-img{background:#fff}'+
    '.product-card[data-zmrow] .product-img img{object-fit:contain!important}'+
    '.product-card[data-zmrow] .product-title{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}'+
    '.voir-plus-bar[data-zmrow]{visibility:visible!important}';
  function esc(s){ return String(s).replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
  function fmt(n){ return String(n).replace(/\B(?=(\d{3})+(?!\d))/g,' ')+(AR?' دج':' DA'); }
  function img(u){ var b='https://cdn.zyrosite.com/'; return u.indexOf(b+'cdn-ecommerce/')===0 ? b+'cdn-cgi/image/format=auto,w=320,h=320,fit=scale-down/'+u.slice(b.length) : u; }
  // direct=false : appele par 35-zmimg avant de remettre les images (data-zsrc) ; true : rangee deja affichee (src).
  function apply(d, direct){
    if(!d || !d.body || d.__zmrow) return false;
    if(!ASSIGN) assign(); if(!ASSIGN) return false;
    var h=d.querySelector('.section-title h2'); if(!h) return false;
    var i=IDX[norm(h.textContent)], list=(i===undefined) ? null : ASSIGN[i];
    var cards=d.querySelectorAll('.product-card');
    if(!list || cards.length!==list.length){ d.__zmrow='non'; return false; }
    if(!d.getElementById('zmrow-css')){ var s=d.createElement('style'); s.id='zmrow-css'; s.textContent=CSS; (d.head||d.body).appendChild(s); }
    for(var k=0;k<cards.length;k++) (function(c,p){
      var t=(AR && p[2]) ? p[2] : p[1], href=p[3] ? '/'+p[3] : '/product-redirect/'+p[0];
      c.innerHTML='<div class="product-img"><img alt="'+esc(t)+'" '+(direct?'src':'data-zsrc')+'="'+esc(img(p[5]))+'"></div>'+
        '<div class="product-title">'+esc(t)+'</div><div class="product-price">'+fmt(p[4])+'</div>';
      c.setAttribute('data-zmrow','1'); c.setAttribute('data-zmo',p[0]); c.setAttribute('title',t); c.setAttribute('role','link'); c.tabIndex=0;
      function go(){ window.top.location.href=href; }
      c.addEventListener('click',go); c.addEventListener('keydown',function(e){ if(e.key==='Enter') go(); });
    })(cards[k], list[k]);
    var vb=d.querySelector('.voir-plus-bar'), a=vb && vb.querySelector('a');
    if(a){ a.setAttribute('href',(AR?'/ar':'')+'/tournevis?category='+ROWS[i][3][0]); a.setAttribute('target','_top'); vb.setAttribute('data-zmrow','1'); }
    d.__zmrow=1; return true;
  }
  window.__zmrowApply=function(d){ return apply(d,false); };
  // Rangees deja affichees (avant l'arrivee des produits, ou non interceptees par 35-zmimg) : conversion directe.
  // Les rangees encore loin de l'ecran (observees par 35-zmimg, pas encore reveillees) attendent leur tour.
  function sweep(){ if(!DATA) return; var fr=document.getElementsByTagName('iframe');
    for(var i=0;i<fr.length;i++){ var f=fr[i], d; if(f.__zmimgObs && !f.__zmimgOn) continue;
      try{ d=f.contentDocument; }catch(e){ continue; }
      if(d && d.readyState!=='loading' && !d.__zmrow && d.querySelector('.product-card')) apply(d, !d.querySelector('img[data-zsrc]')); } }
  ready.then(function(){ assign(); sweep(); if(window.zmEvery) zmEvery(sweep,1500); });
})();
}catch(e){ if(window.console) console.warn("zm bundle: 36-zmrow.js", e); }

/* ==== 37-zmseo.js ==== */
try{
// 37-zmseo (2026-12-02) : identite de la boutique pour Google (schema.org OnlineStore, sous-type d'Organization) sur les
// pages d'accueil FR et AR : nom et variantes, logo, pages officielles (sameAs : Google relie ainsi Facebook, TikTok et
// Instagram a la marque), telephone, zone servie = toute l'Algerie.
// AUCUNE adresse ni ville, par choix du proprietaire (2026-12-02) : vente en ligne, expeditions depuis plusieurs villes.
// Ne jamais ajouter « address » ni de ville d'expedition ici, ni dans les textes du site.
(function(){
  if(window.__zmseo) return; window.__zmseo=1;
  var p=location.pathname.replace(/\/+$/,'');
  if(p!=='' && p!=='/ar') return;
  if(document.getElementById('zmseo-org')) return;
  var AR=p==='/ar';
  var org={
    '@context':'https://schema.org', '@type':'OnlineStore', '@id':'https://zedmitoolz-dz.com/#boutique',
    name:'ZED Mi Toolz', alternateName:['Zedmi Toolz','ZedMi Toolz','zedmi_toolz'],
    url:'https://zedmitoolz-dz.com/',
    logo:'https://assets.zyrosite.com/2iJwPSN8luLDyYDw/zedmi-logo-black-QuaYk8TbSugy7Fct.png',
    description: AR
      ? 'متجر إلكتروني للأدوات الاحترافية وعدّة البريكولاج في الجزائر: عدّة يدوية، أدوات كهربائية، خردوات ومستلزمات المنزل. توصيل إلى كل الولايات والدفع عند الاستلام.'
      : "Boutique en ligne d'outillage professionnel et de bricolage en Algérie : outillage à main, électroportatif, quincaillerie et équipement de la maison. Livraison dans toutes les wilayas, paiement à la livraison.",
    sameAs:['https://www.facebook.com/profile.php?id=100082439054099','https://www.tiktok.com/@zedmi_toolz','https://www.instagram.com/zedmi_toolz/'],
    telephone:'+213556676694',
    contactPoint:{'@type':'ContactPoint', telephone:'+213556676694', contactType:'customer service', areaServed:'DZ', availableLanguage:['French','Arabic']},
    areaServed:{'@type':'Country', name:'Algérie'}
  };
  var s=document.createElement('script'); s.type='application/ld+json'; s.id='zmseo-org'; s.textContent=JSON.stringify(org);
  (document.head||document.documentElement).appendChild(s);
})();
}catch(e){ if(window.console) console.warn("zm bundle: 37-zmseo.js", e); }

/* ==== 38-zmtheme.js ==== */
try{
// 38-zmtheme (2026-12-08, demande du proprietaire) : bouton lune/soleil dans l'en-tete pour choisir une interface
// claire (par defaut, le site comme avant) ou sombre. Le choix de chaque visiteur est garde dans son navigateur
// (localStorage « zm-theme ») et vaut pour toutes les pages et les onglets ouverts.
// Le sombre est decrit dans 38-zmtheme.css (html[data-zmtheme=dark]) ; ici on pose l'attribut, on cree les boutons
// (ordinateur : a cote de « Tarifs livraison » ; telephone : dans la pastille FR | AR) et on habille aussi l'interieur
// des cadres (rangees de produits, cartes de confiance, catalogue, barre de recherche).
// Ne changent pas : en-tete orange, bandeau du haut, bannieres, pied de page, photos produit sur fond blanc.
(function(){
  if(window.__zmtheme) return; window.__zmtheme=1;
  var KEY='zm-theme', root=document.documentElement;
  function saved(){ try{ return localStorage.getItem(KEY)==='dark' ? 'dark' : 'light'; }catch(e){ return 'light'; } }
  var theme=saved();
  function AR(){ return location.pathname.indexOf('/ar')===0 || (root.lang||'').toLowerCase().indexOf('ar')===0; }

  var MOON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
  var SUN='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2v2.2M12 19.8V22M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2 12h2.2M19.8 12H22M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6"/></svg>';

  // interieur des cadres « Embed » (memes origines, documents srcdoc)
  var FCSS=[
    'html,body{background:#121214!important}',
    /* rangees de produits */
    '.section-title{background:#232327!important}.section-title h2{color:#f2f2f5!important}',
    '.promo-wrapper{border-color:#35353c!important}',
    '.product-card{background:#1c1c1f!important;border-right-color:#303036!important}',
    '.product-title{color:#e9e9ee!important}.product-img{background:#fff!important}',
    '.voir-plus-bar{background:#232327!important;border-color:#35353c!important}',
    /* cartes de confiance, marques, catalogue */
    '.zmt{background:#121214!important}',
    '.zmt-i{background:#201c15!important;border-color:#3d3222!important}',
    '.zmt-t{color:#f0f0f3!important}.zmt-a{color:#b4b4bd!important}',
    '.logo-wrapper{background:#161618!important}.logo-circle{background:#f4f4f4!important;border-color:#3a3a40!important}',
    '.zm-cat-wrap{background:#121214!important}',
    '.zm-catalog-box{background:#1c1c1f!important;color:#ececf0!important}',
    /* barre categories + recherche */
    '.zm-toggle,.zm-panel,.zm-search-box{background:#1c1c1f!important}',
    '.zm-search-input{background:#1c1c1f!important;color:#ececf0!important}',
    '.zm-search-input::placeholder{color:#9a9aa3!important}',
    '.zm-sub-list{background:#232327!important}',
    '.zm-summary{color:#e4e4ea!important}.zm-sub-link{color:#c2c2ca!important}',
    '.zm-group-label{border-color:#35353c!important}'
  ].join('\n');
  function wants(d){ return d.querySelector('.product-card,.zmt,.zm-bar,.zm-catalog-box,.zm-search-box'); }
  function frames(){
    var fr=document.getElementsByTagName('iframe');
    for(var i=0;i<fr.length;i++){ try{
      var d=fr[i].contentDocument; if(!d || !d.documentElement) continue;
      var s=d.getElementById('zmtheme-f');
      if(theme==='dark' && wants(d)){
        if(!s){ s=d.createElement('style'); s.id='zmtheme-f'; (d.head||d.documentElement).appendChild(s); }
        if(s.textContent!==FCSS) s.textContent=FCSS;
      } else if(s) s.parentNode.removeChild(s);
    }catch(e){} }
  }

  function label(){ return theme==='dark' ? (AR() ? 'الوضع الفاتح' : 'Mode clair') : (AR() ? 'الوضع الداكن' : 'Mode sombre'); }
  function paint(b){ var ic=theme==='dark' ? SUN : MOON; if(b.innerHTML!==ic) b.innerHTML=ic;
    var l=label(); if(b.getAttribute('aria-label')!==l){ b.setAttribute('aria-label',l); b.title=l; }
    b.setAttribute('aria-pressed', theme==='dark' ? 'true' : 'false'); }
  function make(cls){ var b=document.createElement('button'); b.type='button'; b.className='zmtheme-btn '+cls;
    b.addEventListener('click', function(e){ e.preventDefault(); e.stopPropagation(); toggle(); }); return b; }
  function buttons(){
    var d=document.querySelector('.block-header-layout-desktop');
    if(d){ var bd=d.querySelector('.zmtheme-btn'); if(!bd){ bd=make('zmt-d'); d.appendChild(bd); }
      // toujours juste apres la derniere pastille (Suivi colis, Mon espace, Tarifs livraison, FAQ), meme si elles arrivent apres
      var acts=d.querySelectorAll('.zm-act,.zmfaq-btn'), last=acts[acts.length-1];
      if(last && last.nextElementSibling!==bd) last.parentNode.insertBefore(bd, last.nextSibling); }
    var m=document.querySelector('.block-header-layout-mobile .zml-lang');
    if(m && !m.querySelector('.zmtheme-btn')) m.appendChild(make('zmt-m'));
    var all=document.querySelectorAll('.zmtheme-btn'); for(var i=0;i<all.length;i++) paint(all[i]);
  }
  function apply(){
    if(theme==='dark') root.setAttribute('data-zmtheme','dark'); else root.removeAttribute('data-zmtheme');
    frames(); buttons();
  }
  function toggle(){ theme = theme==='dark' ? 'light' : 'dark'; try{ localStorage.setItem(KEY, theme); }catch(e){} apply(); }

  apply();   // le plus tot possible : le CSS du theme est deja charge dans <head>
  window.addEventListener('storage', function(e){ if(e.key===KEY){ theme=saved(); apply(); } });   // autres onglets
  document.addEventListener('load', function(e){ if(e.target && e.target.tagName==='IFRAME') frames(); }, true);
  function tick(){ frames(); buttons(); }
  if(window.zmEvery) window.zmEvery(tick, 700);
  else { var n=0, t=setInterval(function(){ tick(); if(++n>80) clearInterval(t); }, 750); }
})();
}catch(e){ if(window.console) console.warn("zm bundle: 38-zmtheme.js", e); }

/* ==== 39-zmas.js ==== */
try{
/* 39-zmas (2026-12-17) : assistant virtuel. L'avatar #zma (19-zmm.js) ouvre une fenetre de discussion.
   Les reponses viennent du robot du magasin (projet Zedmi-Toolz-Auto-Reply sur Cloudflare, POST /site) : prix de la boutique,
   tarifs de livraison, texte du produit affiche. Rien n'est envoye avant que le visiteur ecrive ou choisisse une question.
   La discussion reste dans sessionStorage (zmas-v1) : elle suit le visiteur de page en page et disparait avec l'onglet.
   2026-12-21 : ce que l'assistant ne sait pas va au proprietaire (salle des operations du robot), plus vers WhatsApp ;
   sa reponse revient dans cette fenetre (POST /site/replies, toutes les 15 s tant qu'une question attend, 3 h au plus). */
(function(){
  if(window.__zmas) return; window.__zmas=1;
  var BOT='https://zedmi-auto-reply.zedmi-auto-reply.workers.dev', WA='213556676694', KEY='zmas-v1', CDN='https://cdn.zyrosite.com/';
  var W='أدرار,Adrar|الشلف,Chlef|الأغواط,Laghouat|أم البواقي,Oum El Bouaghi|باتنة,Batna|بجاية,Béjaïa|بسكرة,Biskra|بشار,Béchar|البليدة,Blida|البويرة,Bouira|تمنراست,Tamanrasset|تبسة,Tébessa|تلمسان,Tlemcen|تيارت,Tiaret|تيزي وزو,Tizi Ouzou|الجزائر العاصمة,Alger|الجلفة,Djelfa|جيجل,Jijel|سطيف,Sétif|سعيدة,Saïda|سكيكدة,Skikda|سيدي بلعباس,Sidi Bel Abbès|عنابة,Annaba|قالمة,Guelma|قسنطينة,Constantine|المدية,Médéa|مستغانم,Mostaganem|المسيلة,M\'Sila|معسكر,Mascara|ورقلة,Ouargla|وهران,Oran|البيض,El Bayadh|إيليزي,Illizi|برج بوعريريج,Bordj Bou Arreridj|بومرداس,Boumerdès|الطارف,El Tarf|تندوف,Tindouf|تيسمسيلت,Tissemsilt|الوادي,El Oued|خنشلة,Khenchela|سوق أهراس,Souk Ahras|تيبازة,Tipaza|ميلة,Mila|عين الدفلى,Aïn Defla|النعامة,Naâma|عين تموشنت,Aïn Témouchent|غرداية,Ghardaïa|غليزان,Relizane|تيميمون,Timimoun|برج باجي مختار,Bordj Badji Mokhtar|أولاد جلال,Ouled Djellal|بني عباس,Béni Abbès|عين صالح,In Salah|عين قزام,In Guezzam|تقرت,Touggourt|جانت,Djanet|المغير,El M\'Ghair|المنيعة,El Meniaa'.split('|').map(function(x){ return x.split(','); });
  var TXT={
    ar:{title:'المساعد الافتراضي', open:'المساعد الافتراضي: اسأل عن منتج أو عن التوصيل', tip:'تحوس على منتج ولا على سعر التوصيل؟ اكتب لي هنا',
      hello:'مرحبا بيك في Zedmi Toolz. اكتب واش راك تحوس، ولا اختار من هنا', page:'مرحبا بيك. إذا عندك سؤال على هذا المنتج اكتبو هنا', ph:'اكتب سؤالك هنا', send:'إرسال', close:'إغلاق',
      wa:'أكمل في واتساب', map:'افتح الخريطة', track:'تتبع الطرد', buy:'اشترِ الآن', wil:'اختر ولايتك', wait:'المساعد يكتب',
      fail:'ما قدرتش نجاوبك دروك، عاود جرّب بعد شوية', owner:'صاحب المحل', got:'وصلك رد من صاحب المحل', rates:'أسعار التوصيل', faq:'الأسئلة الشائعة', note:'أجوبة آلية من معلومات المحل.', priv:'الخصوصية',
      waQ:'السلام عليكم، عندي سؤال من الموقع: ', waP:'المنتج: ', cur:' دج',
      chips:[['livraison','سعر التوصيل'],['commander','كيفاش نطلب'],['payer','كيفاش نخلص'],['suivre','تتبع الطرد'],['retour','التبديل والإرجاع']]},
    fr:{title:'Assistant virtuel', open:'Assistant virtuel : une question sur un produit ou la livraison', tip:'Un produit, un prix de livraison ? Écrivez-moi ici',
      hello:'Bienvenue chez Zedmi Toolz. Écrivez ce que vous cherchez, ou choisissez ici', page:'Bienvenue. Une question sur ce produit ? Écrivez-la ici', ph:'Écrivez votre question', send:'Envoyer', close:'Fermer',
      wa:'Continuer sur WhatsApp', map:'Ouvrir la carte', track:'Suivi colis', buy:'Acheter maintenant', wil:'Choisissez votre wilaya', wait:'L’assistant écrit',
      fail:'Je n’arrive pas à répondre pour le moment, réessayez dans un instant', owner:'Le magasin', got:'Le magasin vous a répondu', rates:'Tarifs livraison', faq:'Questions fréquentes', note:'Réponses automatiques, d’après les informations du magasin.', priv:'Confidentialité',
      waQ:'Bonjour, j’ai une question depuis le site : ', waP:'Produit : ', cur:' DA',
      chips:[['livraison','Prix de livraison'],['commander','Comment commander'],['payer','Paiement'],['suivre','Suivi colis'],['retour','Échange et retour']]}
  };
  var X='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>';
  var GO='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 20.5l18.5-8.5L3 3.5v6.6l12 1.9-12 1.9z"/></svg>';
  function isAR(){ if(location.pathname.indexOf('/ar')===0) return true; try{ return sessionStorage.getItem('zm-lang')==='ar'; }catch(e){ return false; } }
  function narrow(){ return window.innerWidth<=640; }
  function el(tag,cls,txt){ var e=document.createElement(tag); if(cls) e.className=cls; if(txt!=null) e.textContent=txt; return e; }
  function button(cls,label,icon){ var b=el('button',cls); b.type='button'; if(icon){ b.innerHTML=icon; b.setAttribute('aria-label',label); b.title=label; } else b.textContent=label; return b; }
  function fmt(n){ return String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g,'\u00a0'); }

  var S={log:[]};
  try{ S=JSON.parse(sessionStorage.getItem(KEY))||S; }catch(e){}
  if(!/^[0-9a-f]{16}$/.test(S.visit||'')){
    S.visit=''; for(var r=0;r<16;r++) S.visit+=Math.floor(Math.random()*16).toString(16);
  }
  function save(){ S.log=S.log.slice(-30); try{ sessionStorage.setItem(KEY,JSON.stringify(S)); }catch(e){} }

  /* ---- la page : produit affiche, lien WhatsApp ---- */
  /* le produit de CETTE page : la page porte la liste des 740 produits, seul currentPageId dit lequel est affiche */
  var seen={};
  function product(){
    if(!document.querySelector('.block-product__title')) return null;
    if(seen.path!==location.pathname){
      var is=document.querySelector('astro-island[props*="currentPageId"]'), m=is && is.getAttribute('props').match(/"currentPageId":\[0,"(prod_[0-9A-Z]{26})"/);
      seen={path:location.pathname, id:m?m[1]:null};
    }
    return seen.id;
  }
  function waUrl(question){
    var t=T(), text=t.waQ+(question||''), title=product() && document.querySelector('.block-product__title');
    if(title) text+='\n'+t.waP+title.textContent.trim()+'\n'+location.origin+location.pathname;
    return 'https://wa.me/'+WA+'?text='+encodeURIComponent(text);
  }
  function T(){ return TXT[isAR()?'ar':'fr']; }

  /* ---- la fenetre ---- */
  var P=null, L=null, I=null, B=null, busy=false, lang='';
  function build(){
    var t=T(); lang=isAR()?'ar':'fr';
    P=el('section'); P.id='zmas'; P.setAttribute('role','dialog'); P.setAttribute('aria-label',t.title); P.lang=lang; P.dir=isAR()?'rtl':'ltr'; if(isAR()) P.className='rtl';
    var h=el('div','as-h'), face=document.querySelector('#zma img');
    if(face){ var i=el('img'); i.src=face.src; i.alt=''; h.appendChild(i); }
    h.appendChild(el('b',null,t.title)); var x=button('as-x',t.close,X); x.addEventListener('click',function(){ toggle(false); }); h.appendChild(x);
    L=el('div','as-l'); L.setAttribute('role','log'); L.setAttribute('aria-live','polite');
    var f=el('form'); I=el('input'); I.type='text'; I.maxLength=400; I.placeholder=t.ph; I.setAttribute('aria-label',t.ph); I.autocomplete='off'; I.enterKeyHint='send'; I.dir='auto';
    B=button('as-s',t.send,GO); B.type='submit'; f.appendChild(I); f.appendChild(B);
    f.addEventListener('submit',function(e){ e.preventDefault(); var q=I.value.trim(); if(!q||busy) return; I.value=''; ask(q,{text:q}); });
    var n=el('p','as-n',t.note+' '), a=el('a',null,t.priv); a.href=BOT+'/confidentialite'; a.target='_blank'; a.rel='noopener'; n.appendChild(a);
    [h,L,f,n].forEach(function(c){ P.appendChild(c); });
    P.addEventListener('keydown',function(e){ if(e.key==='Escape'){ e.stopPropagation(); toggle(false); } });
    document.body.appendChild(P);
    start(); S.log.forEach(function(m){ L.appendChild(show(m)); });
  }
  /* l'accueil : ne fait pas partie de la discussion gardee */
  function start(){
    var t=T(), m=el('div','as-m wide'); m.appendChild(el('p','as-t',product()?t.page:t.hello));
    var a=el('div','as-a'); t.chips.forEach(function(c){
      var b=button('as-b',c[1]); b.addEventListener('click',function(){ if(!busy) ask(c[1],{topic:c[0]}); }); a.appendChild(b);
    });
    var f=button('as-b',t.faq); f.addEventListener('click',function(){ location.hash='faq'; }); a.appendChild(f); /* 40-zmfaq */
    m.appendChild(a); L.appendChild(m);
  }
  function show(m){
    var t=T(), box=el('div','as-m'+(m.me?' me':'')+(m.owner?' owner':''));
    if(m.owner) box.appendChild(el('small','as-o',t.owner));
    if(m.text){ var p=el('p','as-t',m.text); p.dir='auto'; box.appendChild(p); }
    if(m.me) return box;
    (m.products||[]).forEach(function(c){
      var a=el('a','as-c'), s=el('span'); a.href='/'+encodeURIComponent(c.slug);
      if((c.image||'').indexOf(CDN)===0){ var i=el('img'); i.loading='lazy'; i.alt=''; i.src=CDN+'cdn-cgi/image/format=auto,w=160,h=160,fit=scale-down/'+c.image.slice(CDN.length); a.appendChild(i); }
      var title=el('i',null,isAR()&&c.sub?c.sub:c.title); title.dir='auto'; s.appendChild(title); s.appendChild(el('b',null,fmt(c.price)+t.cur)); a.appendChild(s);
      a.addEventListener('click',function(){ if(narrow()){ S.open=false; save(); } });
      box.appendChild(a); box.className='as-m wide';
    });
    var acts=el('div','as-a'), on=m.actions||[];
    function act(label,cls){ var b=button('as-b'+(cls||''),label); acts.appendChild(b); return b; }
    function link(label,href,cls){ var a=el('a','as-b'+(cls||''),label); a.href=href; a.target='_blank'; a.rel='noopener'; acts.appendChild(a); }
    if(on.indexOf('wilaya')>=0) box.appendChild(wilayas());
    if(on.indexOf('buy')>=0 && document.querySelector('.zmo-buy')) act(t.buy).addEventListener('click',function(){ toggle(false); document.querySelector('.zmo-buy').click(); });
    if(on.indexOf('track')>=0 && window.zmOpenTrack) act(t.track).addEventListener('click',function(e){ e.stopPropagation(); track(); });
    if(on.indexOf('rates')>=0 && document.getElementById('zmdlv-btn')) act(t.rates).addEventListener('click',function(e){ e.stopPropagation(); toggle(false); document.getElementById('zmdlv-btn').click(); });
    if(on.indexOf('map')>=0 && /^https:\/\//.test(m.map||'')) link(t.map,m.map);
    if(on.indexOf('wa')>=0) link(t.wa,waUrl(m.q),' wa');
    if(acts.firstChild) box.appendChild(acts);
    return box;
  }
  /* le suivi du colis (15-zmacct.js) s'ouvre a gauche de la discussion ; sur telephone, a sa place */
  function track(){
    if(narrow()){ toggle(false); window.zmOpenTrack(); return; }
    var r=P.getBoundingClientRect();
    window.zmOpenTrack({ownerDocument:document, getBoundingClientRect:function(){ return {bottom:r.top-10, left:r.left-245, width:0}; }});
  }
  function wilayas(){
    var t=T(), s=el('select','as-w'), o=el('option',null,t.wil); o.value=''; s.appendChild(o); s.setAttribute('aria-label',t.wil);
    W.forEach(function(w,i){ var o=el('option',null,(i<9?'0':'')+(i+1)+' '+w[isAR()?0:1]); o.value=i+1; s.appendChild(o); });
    s.addEventListener('change',function(){ if(!s.value||busy) return; S.wilaya=+s.value; ask(W[s.value-1][isAR()?0:1],{topic:'livraison'}); });
    return s;
  }
  function add(m){ S.log.push(m); save(); var b=show(m); L.appendChild(b); return b; }
  function down(){ L.scrollTop=L.scrollHeight; }

  /* ---- une question, une reponse ---- */
  function ask(label,what){
    var turns=S.log.slice(-6).map(function(m){ return {from:m.me?'client':'shop', text:m.text||''}; }), shown=[], page=product();
    /* sur une fiche produit, « celui-ci » est celui de la fiche : les produits montres sur une autre page ne comptent plus */
    for(var i=S.log.length-1;i>=0 && !shown.length;i--) if(!page || S.log[i].at===location.pathname) shown=(S.log[i].products||[]).map(function(p){ return p.id; });
    add({me:1,text:label});
    var wait=el('div','as-m'), d=el('div','as-d'); d.innerHTML='<i></i><i></i><i></i>'; d.setAttribute('role','img'); d.setAttribute('aria-label',T().wait); wait.appendChild(d); L.appendChild(wait); down();
    busy=true; B.disabled=true;
    var body={text:what.text, topic:what.topic, page:page, shown:shown.slice(0,4), turns:turns, wilaya:S.wilaya||null, lang:isAR()?'ar':'fr', visit:S.visit};
    var stop=window.AbortController?new AbortController():null, timer=setTimeout(function(){ if(stop) stop.abort(); },30000);
    /* texte simple : le navigateur n'a pas d'autorisation a demander avant */
    fetch(BOT+'/site',{method:'POST',body:JSON.stringify(body),signal:stop?stop.signal:undefined}).then(function(r){ if(!r.ok) throw new Error(r.status); return r.json(); }).then(function(a){
      if(a.off) throw new Error('off');
      if(a.wilaya) S.wilaya=a.wilaya;
      return a;
    }).catch(function(){ return {text:T().fail, actions:what.topic==='livraison'?['rates']:[]}; }).then(function(a){
      clearTimeout(timer); busy=false; B.disabled=false; wait.remove();
      if(a.human){ S.wait=Date.now(); save(); }
      var b=add({text:a.text, products:a.products, actions:a.actions, map:a.map, q:label, at:location.pathname});
      /* une longue reponse se lit depuis son debut */
      if(b.offsetHeight>L.clientHeight*.7) L.scrollTop=b.offsetTop-L.offsetTop-8; else down();
      if(!narrow() && S.open) I.focus({preventScroll:true});
    });
  }

  /* ---- les reponses du magasin : demandees tant qu'une question attend (3 h au plus) ---- */
  var polling=false;
  function poll(){
    if(polling || !S.wait || document.hidden) return;
    if(Date.now()-S.wait>3*3600e3){ S.wait=0; save(); return; }
    polling=true;
    fetch(BOT+'/site/replies',{method:'POST',body:JSON.stringify({visit:S.visit, after:S.after||0})}).then(function(r){ if(!r.ok) throw new Error(r.status); return r.json(); }).then(function(a){
      var got=(a.replies||[]); if(!got.length) return;
      got.forEach(function(x){
        S.after=Math.max(S.after||0, x.id); var m={text:x.text, owner:1}; S.log.push(m);
        if(P && P.isConnected) L.appendChild(show(m));
      });
      save();
      if(P && P.isConnected && P.classList.contains('on')) down(); else notice();
    }).catch(function(){}).then(function(){ polling=false; });
  }
  /* la reponse arrive fenetre fermee : une bulle qui l'ouvre */
  function notice(){
    if(!document.getElementById('zma')) return;
    tip(false);
    var t=T(); Q=el('div','on'); Q.id='zmas-tip'; Q.dir=isAR()?'rtl':'ltr';
    var b=button('',t.got), x=button('as-x',t.close,X); b.addEventListener('click',function(){ toggle(true); }); x.addEventListener('click',function(){ tip(false); });
    Q.appendChild(b); Q.appendChild(x); document.body.appendChild(Q);
  }

  /* ---- ouvrir, fermer ---- */
  function toggle(on){
    if(on && (!P || lang!==(isAR()?'ar':'fr') || !P.isConnected)){ if(P) P.remove(); build(); }
    if(!P) return;
    S.open=on; S.tip=1; save(); tip(false);
    P.classList.toggle('on',on); document.body.classList.toggle('zmas-open',on);
    var a=document.getElementById('zma'); if(a) a.setAttribute('aria-expanded',on);
    if(on){ fit(); down(); if(!S.log.length) L.scrollTop=0; if(!narrow()) I.focus({preventScroll:true}); }
    else if(a) a.focus({preventScroll:true});
  }
  window.zmAsk=function(){ toggle(true); };
  /* clavier du telephone : la fenetre reste dans la partie visible de l'ecran */
  function fit(){
    var v=window.visualViewport; if(!v||!P) return;
    var kb=narrow() && v.scale<1.05 ? window.innerHeight-v.height-v.offsetTop : 0;
    P.style.bottom=kb>80?kb+'px':''; P.style.height=kb>80?Math.min(v.height-8,680)+'px':''; if(kb>80) down();
  }
  if(window.visualViewport){ visualViewport.addEventListener('resize',fit); visualViewport.addEventListener('scroll',fit); }

  /* une petite bulle, une fois par visite */
  var Q=null;
  function tip(on){
    if(!on){ if(Q) Q.remove(); Q=null; return; }
    if(S.tip||S.open||Q||!document.getElementById('zma')) return;
    var t=T(); S.tip=1; save();
    Q=el('div','on'); Q.id='zmas-tip'; Q.dir=isAR()?'rtl':'ltr';
    var b=button('',t.tip), x=button('as-x',t.close,X); b.addEventListener('click',function(){ toggle(true); }); x.addEventListener('click',function(){ tip(false); });
    Q.appendChild(b); Q.appendChild(x); document.body.appendChild(Q); setTimeout(function(){ tip(false); },12000);
  }
  function wire(){
    var a=document.getElementById('zma'); if(!a) return;
    if(!a.classList.contains('zmas-on')){
      a.classList.add('zmas-on'); a.removeAttribute('aria-hidden'); a.setAttribute('role','button'); a.tabIndex=0; a.setAttribute('aria-haspopup','dialog'); a.setAttribute('aria-expanded',!!S.open);
      a.addEventListener('click',function(){ toggle(!(P && P.classList.contains('on'))); });
      a.addEventListener('keydown',function(e){ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); a.click(); } });
      if(S.open && !narrow()) toggle(true); else S.open=false;
      setTimeout(function(){ tip(true); },6000);
    }
    if(a.getAttribute('aria-label')!==T().open){ a.setAttribute('aria-label',T().open); a.title=T().title; }
  }
  if(window.zmEvery){ zmEvery(wire,600); zmEvery(poll,15000); } else { setInterval(wire,1500); setInterval(poll,15000); }
})();
}catch(e){ if(window.console) console.warn("zm bundle: 39-zmas.js", e); }

/* ==== 40-zmfaq.js ==== */
try{
/* 40-zmfaq (2026-12-17, demande du proprietaire) : « Questions frequentes ». Une fenetre de 20 questions en 6 themes, avec une
   recherche, le prix et le delai de livraison par wilaya, et des boutons utiles (suivi du colis, assistant, WhatsApp).
   Tout passe par l'adresse : #faq ouvre la fenetre, #faq-livraison l'ouvre sur un theme, le bouton Retour du telephone la ferme.
   Entrees : pastille de l'en-tete (ordinateur), bande sous les cartes de confiance (accueil), lien du pied de page (28-zmo),
   onglet « Livraison & paiement » des fiches (26-zmp), assistant (39-zmas).
   Chaque reponse reprend ce que le site, la commande WhatsApp et l'assistant font deja. Regles du proprietaire : pas d'adresse ni de
   ville, pas de « notre equipe ». Les prix viennent de 14-zmdlv.js (window.zmRates) ; les delais sont ceux du robot
   (Zedmi-Toolz-Auto-Reply/src/delivery.js) : en changer un, c'est changer les deux. */
(function(){
  if(window.__zmfaq) return; window.__zmfaq=1;
  var WA='213556676694', H48=[3,7,17,32,45,51,57], H72=[1,8,11,30,33,37,39,47,49,50,52,53,54,55,56,58];
  var SANS=[[33,"Illizi","إليزي",0,0],[37,"Tindouf","تندوف",0,0],[50,"Bordj Badji Mokhtar","برج باجي مختار",0,0],[56,"Djanet","جانت",0,0]]; /* wilayas sans tarif affiche : la table de 14-zmdlv ne les porte pas */
  var TXT={
    fr:{title:'Questions fréquentes', short:'FAQ', sub:'Commande, livraison, paiement, suivi et retour', ph:'Chercher une question', all:'Tout', close:'Fermer', themes:'Thèmes',
      none:'Aucune question ne correspond. Écrivez-nous, ou demandez à l’assistant.', foot:'Vous ne trouvez pas la réponse ?', ask:'Demander à l’assistant', wa:'WhatsApp', track:'Suivi colis', hi:'Bonjour, j’ai une question : ',
      pick:'Choisissez votre wilaya', home:'À domicile', desk:'Au bureau ZR Express', noDesk:'pas de bureau', time:'Délai', about:'environ ', h:' h', cur:' DA', kg:'Prix pour un colis jusqu’à 5 kg. Des frais peuvent s’ajouter au-delà.',
      unk:'Aucun prix n’est affiché pour cette wilaya. Demandez-nous sur WhatsApp.'},
    ar:{title:'الأسئلة الشائعة', short:'الأسئلة الشائعة', sub:'الطلب، التوصيل، الدفع، التتبع والإرجاع', ph:'ابحث عن سؤال', all:'الكل', close:'إغلاق', themes:'المواضيع',
      none:'لم نجد سؤالاً يطابق بحثك. راسلنا، أو اسأل المساعد.', foot:'لم تجد الجواب؟', ask:'اسأل المساعد', wa:'واتساب', track:'تتبع الطرد', hi:'السلام عليكم، عندي سؤال: ',
      pick:'اختر ولايتك', home:'إلى المنزل', desk:'إلى مكتب ZR Express', noDesk:'لا يوجد مكتب', time:'المدة', about:'حوالي ', h:' ساعة', cur:' دج', kg:'السعر لطرد حتى 5 كغ، وقد تُضاف رسوم على الوزن الزائد.',
      unk:'لا يوجد سعر معروض لهذه الولاية. اسألنا في واتساب.'}
  };
  /* [theme, francais, arabe, questions, nom court francais, nom court arabe]. Une question : fr et ar = [question, reponse, message WhatsApp tout pret], k = autres mots
     de recherche (francais, arabe, darija), plus = outils a ajouter : rates, track, ask. */
  var G=[
    ['commander','Commande','الطلب',[
      {k:'acheter achat panier passer kifach nechri ncommandi كيفاش نشري نطلب شراء السلة',
        fr:['Comment commander ?','<ol><li>Sur la page du produit, appuyez sur <b>Acheter maintenant</b>. Pour plusieurs produits, ajoutez-les au panier, puis appuyez sur <b>Commander sur WhatsApp</b>.</li><li>Écrivez votre nom, votre téléphone et votre wilaya, puis choisissez la livraison.</li><li>WhatsApp s’ouvre avec la commande déjà écrite : appuyez sur <b>Envoyer</b>. Nous vous répondons pour la confirmer.</li></ol>'],
        ar:['كيف أطلب؟','<ol><li>في صفحة المنتج اضغط <b>اشترِ الآن</b>. لعدة منتجات: أضفها إلى السلة ثم اضغط <b>اطلب عبر واتساب</b>.</li><li>اكتب اسمك وهاتفك وولايتك، واختر طريقة التوصيل.</li><li>يُفتح واتساب وطلبك مكتوب جاهز: اضغط <b>إرسال</b>. نرد عليك لتأكيده.</li></ol>']},
      {k:'inscription inscrire connexion mot de passe mon espace حسابي تسجيل الدخول',
        fr:['Faut-il créer un compte ?','<p>Non, vous commandez sans compte. « Mon espace » est facultatif : il garde votre nom, votre téléphone et votre adresse sur votre appareil, pour remplir plus vite la commande suivante.</p>'],
        ar:['هل يجب أن أنشئ حساباً؟','<p>لا، تطلب بدون حساب. خانة «حسابي» اختيارية: تحفظ اسمك وهاتفك وعنوانك على جهازك فقط، لتملأ الطلب القادم بسرعة.</p>']},
      {k:'stock dispo rupture kayen كاين موجود التوفر',
        fr:['Le produit est-il disponible ?','<p>Nous vous confirmons la disponibilité sur WhatsApp avant l’envoi du colis. Vous pouvez aussi nous demander avant de commander.</p>','Bonjour, ce produit est-il disponible ? '],
        ar:['هل المنتج متوفر؟','<p>نؤكد لك التوفر في واتساب قبل إرسال الطرد. ويمكنك أن تسألنا قبل أن تطلب.</p>','السلام عليكم، هل هذا المنتج متوفر؟ ']},
      {k:'changer annulation adresse erreur nbedel nalghi تغيير إلغاء نبدل نلغي خطأ العنوان',
        fr:['Comment modifier ou annuler une commande ?','<p>Écrivez-nous sur WhatsApp le plus vite possible, avant le départ du colis.</p>','Bonjour, je voudrais modifier ou annuler ma commande.'],
        ar:['كيف أغيّر طلبي أو ألغيه؟','<p>راسلنا في واتساب في أقرب وقت، قبل خروج الطرد.</p>','السلام عليكم، أريد تغيير طلبي أو إلغاءه.']},
      {k:'gros lot devis professionnel artisan entreprise revendeur الجملة ورشة محترف شركة عرض سعر',
        fr:['Comment commander une grande quantité ?','<p>Envoyez-nous sur WhatsApp la liste des produits et les quantités. Nous vous répondons avec le prix et la disponibilité.</p>','Bonjour, je cherche ces produits en quantité : '],
        ar:['كيف أطلب كمية كبيرة؟','<p>أرسل لنا في واتساب قائمة المنتجات والكميات، ونرد عليك بالسعر والتوفر.</p>','السلام عليكم، أريد كمية من هذه المنتجات: ']}
    ]],
    ['livraison','Livraison','التوصيل',[
      {k:'tarif prix frais port transport chhal ch7al tawsil toussil شحال ثمن الشحن تكلفة', plus:['rates'],
        fr:['Combien coûte la livraison ?','<p>Le prix dépend de votre wilaya et du mode de livraison.</p>'],
        ar:['كم سعر التوصيل؟','<p>السعر حسب ولايتك وطريقة التوصيل.</p>']},
      {k:'delai jours heures quand recevoir duree wa9tach waktach yelhag وقتاش يوصل يلحق أيام ساعات', plus:['rates'],
        fr:['En combien de temps arrive la commande ?','<p>De 24 à 72 heures, selon la wilaya.</p>'],
        ar:['متى يصل الطلب؟','<p>من 24 إلى 72 ساعة، حسب الولاية.</p>']},
      {k:'stopdesk stop desk agence point retrait maison poids lourd 15 kg الدار وزن ثقيل كغ كيلو',
        fr:['À domicile ou au bureau : quelle différence ?','<p><b>À domicile</b> : le livreur vous apporte le colis, jusqu’à 15 kg.</p><p><b>Au bureau ZR Express</b> : vous allez chercher le colis, et la livraison coûte moins cher.</p><p>Un colis de plus de 15 kg se retire toujours au bureau.</p>'],
        ar:['إلى المنزل أم إلى المكتب: ما الفرق؟','<p><b>إلى المنزل</b>: يصلك الطرد إلى بابك، حتى 15 كغ.</p><p><b>إلى مكتب ZR Express</b>: تذهب أنت لاستلامه، والسعر أقل.</p><p>الطرد الذي يفوق 15 كغ يُستلم دائماً من المكتب.</p>']},
      {k:'algerie sud partout zone commune الجزائر الجنوب بلدية ولايتي',
        fr:['Livrez-vous dans toutes les wilayas ?','<p>Nous livrons dans 69 wilayas avec ZR Express. Si aucun prix ne s’affiche pour la vôtre, demandez-nous sur WhatsApp.</p>','Bonjour, livrez-vous dans ma wilaya ? '],
        ar:['هل توصلون إلى كل الولايات؟','<p>نوصل إلى 69 ولاية مع ZR Express. إذا لم يظهر سعر لولايتك فاسألنا في واتساب.</p>','السلام عليكم، هل توصلون إلى ولايتي؟ ']},
      {k:'gratuite gratuit total inclus مجاني باطل المجموع الإجمالي',
        fr:['Le prix du produit comprend-il la livraison ?','<p>Non, la livraison s’ajoute au prix du produit. Le total estimé s’affiche avant l’envoi de la commande.</p>'],
        ar:['هل سعر المنتج يشمل التوصيل؟','<p>لا، يُضاف التوصيل إلى سعر المنتج. يظهر لك الإجمالي التقديري قبل إرسال الطلب.</p>']}
    ]],
    ['paiement','Paiement','الدفع',[
      {k:'paiement especes cash argent kifach nkhalas nkhless khlas كيفاش نخلص الخلاص نقدا',
        fr:['Comment payer ?','<p>À la livraison : vous payez à la réception du colis.</p>'],
        ar:['كيف أدفع؟','<p>عند الاستلام: تدفع عندما يصلك الطرد.</p>']},
      {k:'bancaire en ligne baridimob ccp electronique كارطة بريدي موب إلكتروني',
        fr:['Peut-on payer par carte CIB ou Edahabia ?','<p>Les commandes passées sur le site se paient à la livraison. Pour payer par carte, demandez-nous d’abord sur WhatsApp.</p>','Bonjour, est-ce que je peux payer par carte CIB ou Edahabia ?'],
        ar:['هل يمكن الدفع ببطاقة CIB أو الذهبية؟','<p>الطلبات من الموقع تُدفع عند الاستلام. إذا أردت الدفع بالبطاقة فاسألنا أولاً في واتساب.</p>','السلام عليكم، هل يمكنني الدفع ببطاقة CIB أو الذهبية؟']}
    ]],
    ['suivi','Suivi du colis','تتبع الطرد',[
      {k:'ou est tracking numero win rah win colis وين راه الكوليس الطرد رقم', plus:['track'],
        fr:['Comment suivre mon colis ?','<p>Ouvrez <b>Suivi colis</b> et écrivez le numéro ZR Express reçu par SMS, par exemple <bdi>21-QKG1ELHZOX-ZR</bdi>.</p>'],
        ar:['كيف أتتبع طردي؟','<p>افتح <b>تتبع الطرد</b> واكتب رقم ZR Express الذي وصلك في رسالة SMS، مثال: <bdi>21-QKG1ELHZOX-ZR</bdi></p>']},
      {k:'sms perdu tracking ضاع ما وصلنيش',
        fr:['Je n’ai pas reçu de numéro de suivi, que faire ?','<p>Demandez-le-nous sur WhatsApp, avec le nom et le téléphone de la commande.</p>','Bonjour, je voudrais le numéro de suivi de ma commande. Nom et téléphone : '],
        ar:['لم يصلني رقم التتبع، ماذا أفعل؟','<p>اطلبه منا في واتساب، واكتب الاسم والهاتف اللذين طلبت بهما.</p>','السلام عليكم، أريد رقم تتبع طلبي. الاسم والهاتف: ']},
      {k:'absent rate telephone injoignable ما رديتش الليفرور عيطلي',
        fr:['J’ai manqué l’appel du livreur, que faire ?','<p>Écrivez-nous vite sur WhatsApp avec votre numéro de suivi.</p>','Bonjour, j’ai manqué l’appel du livreur. Mon numéro de suivi : '],
        ar:['فاتني اتصال الموزع، ماذا أفعل؟','<p>راسلنا بسرعة في واتساب مع رقم التتبع.</p>','السلام عليكم، فاتني اتصال الموزع. رقم التتبع: ']}
    ],'Suivi','التتبع'],
    ['retour','Échange et retour','الاستبدال والإرجاع',[
      {k:'casse abime panne defaut rembourser remboursement nbedel nraja3 nredjaa tabdil نبدل نرجع تبديل مكسور عطب خاسر',
        fr:['Peut-on échanger ou retourner un produit ?','<p>Oui, si le produit arrive endommagé, défectueux ou différent de votre commande. Gardez-le en bon état, avec son emballage d’origine.</p>'],
        ar:['هل يمكن استبدال منتج أو إرجاعه؟','<p>نعم، إذا وصلك المنتج متضرراً أو معيباً أو مختلفاً عن طلبك. احتفظ به في حالة جيدة مع تغليفه الأصلي.</p>']},
      {k:'photo reclamation probleme شكوى مشكل صورة كيفاش نبدل',
        fr:['Comment demander un échange ou un retour ?','<ol><li>Écrivez-nous sur WhatsApp dès la réception du colis.</li><li>Envoyez une photo du produit et votre numéro de suivi.</li><li>Nous vous indiquons la suite.</li></ol>','Bonjour, je voudrais échanger ou retourner un produit. Mon numéro de suivi : '],
        ar:['كيف أطلب الاستبدال أو الإرجاع؟','<ol><li>راسلنا في واتساب عند استلام الطرد.</li><li>أرسل صورة المنتج ورقم التتبع.</li><li>نشرح لك الخطوات الباقية.</li></ol>','السلام عليكم، أريد استبدال منتج أو إرجاعه. رقم التتبع: ']}
    ],'Retour','الإرجاع'],
    ['produits','Produits et aide','المنتجات والمساعدة',[
      {k:'chercher recherche absent introuvable photo نحوس ما لقيتش صورة', plus:['ask'],
        fr:['Je ne trouve pas un produit, que faire ?','<p>Demandez à l’assistant du site : il cherche dans tous les produits. Vous pouvez aussi nous envoyer le nom ou une photo sur WhatsApp.</p>','Bonjour, je cherche ce produit : '],
        ar:['لم أجد المنتج الذي أبحث عنه، ماذا أفعل؟','<p>اسأل مساعد الموقع: يبحث في كل المنتجات. ويمكنك أن ترسل لنا اسم المنتج أو صورته في واتساب.</p>','السلام عليكم، أبحث عن هذا المنتج: ']},
      {k:'conseil dimension mesure convient نصيحة قياس يصلح أنصحني',
        fr:['Quelle taille ou quel modèle choisir ?','<p>Dites-nous sur WhatsApp le travail à faire et les dimensions. Une photo nous aide à vous conseiller.</p>','Bonjour, j’ai besoin d’un conseil pour choisir : '],
        ar:['أي مقاس أو نوع أختار؟','<p>قل لنا في واتساب ما العمل الذي تريد إنجازه وما القياسات. الصورة تساعدنا على نصحك.</p>','السلام عليكم، أحتاج نصيحة للاختيار: ']},
      {k:'telephone numero appeler horaires heures ouvert whatsapp رقم الهاتف نمرة أوقات العمل مفتوح',
        fr:['Comment et quand vous contacter ?','<p>Sur WhatsApp ou par téléphone au <a href="tel:+213556676694"><bdi>0556 67 66 94</bdi></a>, de 8 h à 18 h, 6 jours sur 7.</p>','Bonjour, '],
        ar:['كيف أتواصل معكم ومتى؟','<p>في واتساب أو بالهاتف على الرقم <a href="tel:+213556676694"><bdi>0556676694</bdi></a>، من 8 صباحاً إلى 6 مساءً، 6 أيام في الأسبوع.</p>','السلام عليكم، ']}
    ],'Produits','المنتجات']
  ];
  var X='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>';
  var MORE='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 9l7 7 7-7"/></svg>';
  var MARK='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8.2 9.2a3.9 3.9 0 1 1 5.8 3.4c-1.2.7-2 1.4-2 2.8"/><path d="M12 19.6v.1"/></svg>';

  function isAR(){ if(location.pathname.indexOf('/ar')===0) return true; try{ return sessionStorage.getItem('zm-lang')==='ar'; }catch(e){ return false; } }
  function T(){ return TXT[isAR()?'ar':'fr']; }
  function el(tag,cls,txt){ var e=document.createElement(tag); if(cls) e.className=cls; if(txt!=null) e.textContent=txt; return e; }
  function button(cls,label){ var b=el('button',cls,label); b.type='button'; return b; }
  function waLink(label,text){ var a=el('a','fq-b wa',label); a.href='https://wa.me/'+WA+'?text='+encodeURIComponent(text); a.target='_blank'; a.rel='noopener'; return a; }
  /* sans accents ni voyelles arabes ; hamzas, ta marbuta et alif maqsura ramenes a une seule forme */
  function plain(s){ return s.toLowerCase().normalize('NFD').replace(/[̀-ًͯ-ٟـ]/g,'').replace(/[’']/g,' ').replace(/ة/g,'ه').replace(/ى/g,'ي'); }

  /* ---- prix et delai de la wilaya ---- */
  function rates(){
    var t=T(), ar=isAR(), box=el('div','fq-r'), s=el('select'), out=el('dl'), R=(window.zmRates||[]).concat(SANS).sort(function(a,b){ return a[0]-b[0]; }), first=el('option',null,t.pick);
    first.value=''; s.appendChild(first); s.setAttribute('aria-label',t.pick); out.setAttribute('aria-live','polite');
    R.forEach(function(r){ var o=el('option',null,(r[0]<10?'0':'')+r[0]+' - '+r[ar?2:1]); o.value=r[0]; s.appendChild(o); });
    function line(name,value){ var d=el('div'); d.appendChild(el('dt',null,name)); d.appendChild(el('dd',null,value)); out.appendChild(d); }
    function da(n){ return String(n).replace(/\B(?=(\d{3})+$)/g,' ')+t.cur; }
    function show(){
      var n=+s.value, r=R.filter(function(x){ return x[0]===n; })[0]; out.textContent=''; box.classList.toggle('on',!!r); if(!r) return;
      if(!r[3]){ line(r[ar?2:1],t.unk); return; }
      line(t.home,da(r[3])); line(t.desk,r[4]?da(r[4]):t.noDesk);
      line(t.time,t.about+(H72.indexOf(n)>=0?72:H48.indexOf(n)>=0?48:24)+t.h);
    }
    s.addEventListener('change',show);
    try{ s.value=String(JSON.parse(localStorage.getItem('zm_profile_v1')).wil||''); }catch(e){}
    box.appendChild(s); box.appendChild(out); box.appendChild(el('p','fq-n',t.kg)); show();
    return box;
  }

  /* ---- la fenetre ---- */
  var D=null, L=null, I=null, C=null, lang='', theme='', ours=false;
  function build(){
    var t=T(), ar=isAR(); lang=ar?'ar':'fr'; theme='';
    D=el('dialog'); D.id='zmfaq'; D.lang=lang; D.dir=ar?'rtl':'ltr'; D.setAttribute('aria-labelledby','zmfaq-t');
    var h=el('div','fq-h'), ti=el('h2',null,t.title), x=button('fq-x'); ti.id='zmfaq-t'; x.innerHTML=X; x.setAttribute('aria-label',t.close); x.title=t.close; x.addEventListener('click',leave); h.appendChild(ti); h.appendChild(x);
    var f=el('div','fq-f'); I=el('input'); I.type='search'; I.placeholder=t.ph; I.setAttribute('aria-label',t.ph); I.autocomplete='off'; I.enterKeyHint='search'; I.dir='auto'; I.addEventListener('input',filter); f.appendChild(I);
    C=el('div','fq-c'); C.setAttribute('role','group'); C.setAttribute('aria-label',t.themes);
    [['',t.all]].concat(G.map(function(g){ return [g[0],g[ar?5:4]||g[ar?2:1]]; })).forEach(function(c){ var b=button('',c[1]); b.setAttribute('data-g',c[0]); b.addEventListener('click',function(){ I.value=''; pick(c[0]); L.scrollTop=0; }); C.appendChild(b); });
    f.appendChild(C);
    L=el('div','fq-l'); L.tabIndex=-1;
    G.forEach(function(g){
      var s=el('section'); s.setAttribute('data-g',g[0]); s.appendChild(el('h3',null,g[ar?2:1]));
      g[3].forEach(function(q){ s.appendChild(item(q,q[lang])); });
      L.appendChild(s);
    });
    var no=el('p','fq-0',t.none); no.hidden=true; L.appendChild(no);
    var e=el('div','fq-e'); e.appendChild(el('span',null,t.foot)); var d=el('div','fq-d'); if(window.zmAsk) d.appendChild(ask()); d.appendChild(waLink(t.wa,t.hi)); e.appendChild(d);
    [h,f,L,e].forEach(function(c){ D.appendChild(c); });
    D.addEventListener('cancel',function(ev){ ev.preventDefault(); leave(); });
    D.addEventListener('click',function(ev){ if(ev.target===D) leave(); });
    document.body.appendChild(D);
  }
  function item(q,x){
    var d=el('details'), s=el('summary'), a=el('div','fq-a'), b=el('div','fq-d'), t=T(), m=el('i');
    s.appendChild(el('span',null,x[0])); m.innerHTML=MORE; s.appendChild(m); a.innerHTML=x[1];
    (q.plus||[]).forEach(function(p){
      if(p==='rates') a.appendChild(rates());
      if(p==='track' && window.zmOpenTrack){ var k=button('fq-b',t.track); k.addEventListener('click',function(e){ e.stopPropagation(); leave(); var h=[].filter.call(document.querySelectorAll('.zm-act,.zmfaq-btn'),function(x){ return x.getClientRects().length; }); window.zmOpenTrack(h[h.length-1]||{ownerDocument:document, getBoundingClientRect:function(){ return {bottom:70, left:window.innerWidth/2, width:0}; }}); }); b.appendChild(k); }
      if(p==='ask' && window.zmAsk) b.appendChild(ask());
    });
    if(x[2]) b.appendChild(waLink(t.wa,x[2]));
    if(b.firstChild) a.appendChild(b);
    d.appendChild(s); d.appendChild(a); d.__t=plain([q.fr[0],q.fr[1],q.ar[0],q.ar[1]].join(' ').replace(/<[^>]+>/g,' ')+' '+q.k);
    return d;
  }
  function ask(){ var b=button('fq-b',T().ask); b.addEventListener('click',function(e){ e.stopPropagation(); leave(); window.zmAsk(); }); return b; }

  /* un theme (vide = tout), ou les mots de la recherche */
  function pick(g){
    theme=G.some(function(x){ return x[0]===g; })?g:'';
    [].forEach.call(C.children,function(b){ var on=b.getAttribute('data-g')===theme; b.setAttribute('aria-pressed',on); if(on) C.scrollLeft+=b.getBoundingClientRect().left-C.getBoundingClientRect().left-(C.clientWidth-b.offsetWidth)/2; });
    filter();
  }
  function filter(){
    var w=plain(I.value).split(/[\s?؟,،.]+/).filter(Boolean), n=0, last=null;
    if(w.length && theme){ pick(''); return; }
    [].forEach.call(L.querySelectorAll('section'),function(s){
      var here=0;
      [].forEach.call(s.querySelectorAll('details'),function(d){ var ok=w.every(function(m){ return d.__t.indexOf(m)>=0; }); d.hidden=!ok; if(ok){ here++; last=d; } });
      if(theme && s.getAttribute('data-g')!==theme) here=0;
      s.hidden=!here; n+=here;
    });
    L.querySelector('.fq-0').hidden=n>0;
    if(w.length && n===1) last.open=true;
  }

  function open(g){
    if(!D || lang!==(isAR()?'ar':'fr') || !D.isConnected){ if(D) D.remove(); build(); }
    if(!D.open){
      if(D.showModal) D.showModal(); else D.setAttribute('open','');
      document.documentElement.classList.add('zmfaq-on');
      /* sur ordinateur on peut ecrire tout de suite ; sur telephone le clavier ne s'ouvre que si on touche la recherche */
      (window.matchMedia && matchMedia('(hover:hover) and (pointer:fine)').matches ? I : L).focus({preventScroll:true});
    }
    I.value=''; pick(g||''); L.scrollTop=0;
  }
  function shut(){ if(!D || !D.open) return; if(D.close) D.close(); else D.removeAttribute('open'); document.documentElement.classList.remove('zmfaq-on'); }
  /* fermer et remettre l'adresse comme avant */
  function leave(){
    shut(); if(!/^#faq/.test(location.hash)) return;
    if(ours){ ours=false; history.back(); } else history.replaceState(history.state,'',location.pathname+location.search);
  }
  function route(e){ var m=location.hash.match(/^#faq(?:-([a-z]+))?$/); if(m){ if(e) ours=true; open(m[1]); } else shut(); }
  window.addEventListener('hashchange',route);

  /* ---- les entrees ---- */
  function header(){
    var d=document.querySelector('.block-header-layout-desktop'); if(!d) return;
    var b=d.querySelector('.zmfaq-btn'), acts=d.querySelectorAll('.zm-act'), last=acts[acts.length-1], label='❓ '+T().short;
    if(!last) return;
    if(!b){ b=el('a','zmfaq-btn'); b.href='#faq'; }
    if(b.textContent!==label){ b.textContent=label; b.title=T().title; }
    if(last.nextElementSibling!==b) last.parentNode.insertBefore(b,last.nextSibling);
    phone();
  }
  /* bandeau des horaires et du telephone : quand la place manque, le numero reste entier (il etait coupe des deux cotes) */
  var BAR='@media (max-width:470px){.top-bar .line:first-of-type{display:none !important}}@media (max-width:240px){.top-bar .icon{display:none !important}}@media (max-width:135px){.top-bar .green-dot{display:none !important}}@media (max-width:88px){.top-bar{visibility:hidden !important}}';
  function phone(){
    if(window.innerWidth<921) return;
    var f=document.querySelector('[data-zm-moved] iframe'), d=f && f.contentDocument; if(!d || !d.querySelector('.top-bar') || d.getElementById('zmfaq-bar')) return;
    var s=d.createElement('style'); s.id='zmfaq-bar'; s.textContent=BAR; (d.head||d.documentElement).appendChild(s);
  }
  var B=null;
  function strip(){
    var t=T(), dir=isAR()?'rtl':'ltr', fr, le, i;
    if(!B || !B.isConnected){
      fr=document.getElementsByTagName('iframe');
      for(i=0;i<fr.length && !le;i++){ try{ if(fr[i].contentDocument.querySelector('.zmt')) le=fr[i].closest('.layout-element'); }catch(e){} }
      if(!le) return;
      if(!B){ B=el('a','zmfaq-bar'); B.href='#faq'; B.innerHTML='<i>'+MARK+'</i><span><b></b><em></em></span>'+MORE; }
      le.appendChild(B);
    }
    if(B.dir!==dir || !B.title){ B.dir=dir; B.title=t.title; B.querySelector('b').textContent=t.title; B.querySelector('em').textContent=t.sub; }
  }
  function tick(){ try{ header(); }catch(e){} try{ strip(); }catch(e){} }
  if(window.zmEvery) zmEvery(tick,600); else setInterval(tick,1500);
  if(document.body) route(); else document.addEventListener('DOMContentLoaded',function(){ route(); });
})();
}catch(e){ if(window.console) console.warn("zm bundle: 40-zmfaq.js", e); }

/* ==== 99-early-end.js ==== */
try{
// 99-early-end (2026-11-30): fin du Custom code, on rend window.addEventListener d'origine (voir 000-early.js).
(function(){ window.__zmEarly=2; if(window.__zmAEL) window.addEventListener=window.__zmAEL; })();
}catch(e){ if(window.console) console.warn("zm bundle: 99-early-end.js", e); }
