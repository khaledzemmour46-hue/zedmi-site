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
