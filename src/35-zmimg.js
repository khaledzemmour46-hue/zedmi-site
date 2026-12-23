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
