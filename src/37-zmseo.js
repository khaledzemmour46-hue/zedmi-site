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
