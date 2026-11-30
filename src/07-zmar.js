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
