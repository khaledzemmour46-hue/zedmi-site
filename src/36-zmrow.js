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
// Donnees : un seul telechargement de la boutique, garde 30 min dans localStorage (zmrow-p1), partage avec 28-zmo.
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
  var KEY='zmrow-p1', TTL=1800000, DATA=null, ASSIGN=null, MIN=6, MAINS=window.__zmMains||{}, state={prod:0, mains:0, rows:{}};
  window.__zmrowState=state;
  function norm(s){ s=String(s||'').toLowerCase(); try{ s=s.normalize('NFKD'); }catch(e){}
    return s.replace(/[̀-ًͯ-ٰٟـ]/g,'').replace(/[^a-z0-9ء-ي]+/g,''); }
  var IDX={}; ROWS.forEach(function(r,i){ IDX[norm(r[0])]=i; IDX[norm(r[1])]=i; });
  function hash(s){ var h=2166136261; for(var i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619)>>>0; } return h; }
  function has(p,cols){ for(var k=0;k<cols.length;k++) if(p[6].indexOf(cols[k])>=0) return true; return false; }
  // [id, titre, sous-titre (arabe), slug, prix DA, image, collections, sku, affichable]
  function rec(p){ var v=(p.variants||[])[0]||{}, pr=(v.prices||[])[0]||{}, a=pr.sale_amount||pr.amount||0;
    return [p.id, p.title||'', p.subtitle||'', p.slug||(p.seo_settings&&p.seo_settings.slug)||'', Math.round(a/100), p.thumbnail||'',
      (p.product_collections||[]).map(function(c){ return c.collection_id; }), v.sku||'', !!(p.is_available && p.purchasable!==false && p.thumbnail && a>0)]; }
  var ready=new Promise(function(res){
    try{ var c=JSON.parse(localStorage.getItem(KEY)||'null'); if(c && Date.now()-c.t<TTL && c.d && c.d.length){ DATA=c.d; window.__zmrowData=DATA; return res(true); } }catch(e){}
    // une seule requete (limit=500 renvoie tout le catalogue, ≈ 260 Ko compresses) ; si le catalogue depasse une page,
    // les pages suivantes partent en parallele grace au total « count » renvoye par l'API
    function get(off){ return fetch(API+'products?offset='+off+'&limit=500&exclude_types=subscription').then(function(r){ return r.json(); }); }
    get(0).then(function(j){
      var all=(j.products||[]).map(function(p){ return rec(p); }), total=j.count||all.length, step=all.length, offs=[];
      for(var o=step; step && o<total; o+=step) offs.push(o);
      return Promise.all(offs.map(get)).then(function(js){ js.forEach(function(k){ (k.products||[]).forEach(function(p){ all.push(rec(p)); }); }); return all; });
    }).then(function(all){
      DATA=all; window.__zmrowData=DATA; try{ localStorage.setItem(KEY, JSON.stringify({t:Date.now(), d:all})); }catch(e){}
      res(true);
    }).catch(function(){ res(false); });
  });
  window.__zmrowReady=ready;
  function assign(){
    if(ASSIGN || !DATA) return; ASSIGN={}; state.prod=DATA.length;
    var day=new Date().toISOString().slice(0,10), used={};
    ROWS.map(function(r,i){ return [r[3].length ? DATA.filter(function(p){ return p[8] && has(p,r[3]) && !has(p,r[4]); }).length : -1, i]; })
      .filter(function(x){ if(x[0]<0) state.rows[x[1]]='sans categorie'; return x[0]>=0; })
      .sort(function(a,b){ return a[0]-b[0] || a[1]-b[1]; })
      .forEach(function(x){ var i=x[1], r=ROWS[i], cand=[], seen={};
        // candidats : toutes les collections de la rangee (toutes conformes a son titre) ; d'abord les photos
        // « a la main » (36-zmrow-mains, demande du proprietaire 2026-12-01), puis l'ordre des collections, puis le melange du jour
        r[3].forEach(function(c,ci){ DATA.forEach(function(p){
          if(p[8] && p[6].indexOf(c)>=0 && !has(p,r[4]) && !used[p[0]] && !seen[p[0]]){ seen[p[0]]=1; cand.push([p,ci]); } }); });
        cand.sort(function(a,b){ return (MAINS[a[0][0]]?0:1)-(MAINS[b[0][0]]?0:1) || a[1]-b[1] || hash(a[0][0]+day)-hash(b[0][0]+day); });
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
