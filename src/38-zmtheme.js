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
