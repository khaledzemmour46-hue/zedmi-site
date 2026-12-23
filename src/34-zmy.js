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
