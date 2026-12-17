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
