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
    /* accueil : 36-zmrow telecharge deja tous les produits (cache localStorage 30 min) : on reutilise ses donnees */
    if(window.__zmrowData){ PROD=window.__zmrowData.map(function(p){ return [p[0], (p[1]||'').toLowerCase(), (p[7]||'').toUpperCase()]; }); return cb(PROD); }
    if(window.__zmrowReady && !window.__zmrowFailed){ if(!plo){ plo=true; window.__zmrowReady.then(function(ok){ plo=false; if(!ok) window.__zmrowFailed=1; prods(cb); }); } return; }
    try{ var c=JSON.parse(sessionStorage.getItem('zmo-p1')||'null'); if(c&&Date.now()-c.t<600000){ PROD=c.d; return cb(PROD); } }catch(e){}
    if(plo) return; plo=true; var all=[];
    (function pg(off){ fetch(API+'products?offset='+off+'&limit=200&exclude_types=subscription').then(function(r){return r.json();}).then(function(j){
      var ps=j.products||[]; all=all.concat(ps.map(function(p){ var v=p.variants&&p.variants[0]; return [p.id, (p.title||'').toLowerCase(), ((v&&v.sku)||'').toUpperCase()]; }));
      if(ps.length===200) return pg(off+200);
      PROD=all; try{ sessionStorage.setItem('zmo-p1',JSON.stringify({t:Date.now(),d:all})); }catch(e){} cb(PROD);
    }).catch(function(){ plo=false; }); })(0);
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
      ret:['Politique de retour','<p><b>Échange ou retour possible.</b> Si votre produit arrive endommagé, défectueux ou ne correspond pas à votre commande :</p><p>1. Contactez-nous sur <a href="https://wa.me/213556676694" target="_blank" rel="noopener">WhatsApp</a> dès la réception du colis.<br>2. Envoyez une photo du produit et votre numéro de suivi.<br>3. Nous vous indiquons la marche à suivre pour l\'échange ou le retour.</p><p>Gardez le produit et son emballage d\'origine en bon état.</p>'],
      faq:['Questions fréquentes','<h3>Comment commander ?</h3><p>Ajoutez vos produits au panier, puis « Commander sur WhatsApp ». Votre commande s\'écrit toute seule, il suffit de l\'envoyer. Vous pouvez aussi cliquer sur n\'importe quel produit de la page d\'accueil.</p><h3>Combien coûte la livraison ?</h3><p>Le prix dépend de votre wilaya et du mode (domicile ou bureau ZR Express). Consultez le bouton « Tarifs livraison » en haut du site.</p><h3>Comment payer ?</h3><p>Vous payez à la livraison, à la réception du colis.</p><h3>Comment suivre mon colis ?</h3><p>Utilisez « Suivi colis » en haut du site avec le numéro de suivi ZR Express que nous vous envoyons.</p><h3>Un produit n\'est pas sur le site ?</h3><p>Demandez-le sur <a href="https://wa.me/213556676694" target="_blank" rel="noopener">WhatsApp</a> : nous vous disons s\'il est disponible.</p><h3>Puis-je échanger un produit ?</h3><p>Oui, voir notre politique de retour : contactez-nous sur WhatsApp dès la réception.</p>']
    },
    ar:{
      qui:['من نحن؟','<p><b>ZED Mi Toolz</b> متجر جزائري على الإنترنت لأدوات المحترفين والأشغال المنزلية: مفكّات، كمّاشات، مفاتيح ولقم، عدّة يدوية وأدوات كهربائية.</p><p>نوصّل إلى كل الولايات التي تخدمها <b>ZR Express</b>، إلى المنزل أو إلى المكتب، و<b>الدفع عند الاستلام</b>.</p><p>فريقنا يرد عليك في واتساب على الرقم <a href="https://wa.me/213556676694" target="_blank" rel="noopener">0556676694</a> من 8 صباحاً إلى 6 مساءً، 6 أيام في الأسبوع.</p>'],
      ret:['سياسة الإرجاع','<p><b>الاستبدال أو الإرجاع ممكن.</b> إذا وصلك المنتج متضرراً أو معيباً أو غير مطابق لطلبك:</p><p>1. راسلنا على <a href="https://wa.me/213556676694" target="_blank" rel="noopener">واتساب</a> عند استلام الطرد.<br>2. أرسل صورة المنتج ورقم التتبّع.<br>3. نشرح لك خطوات الاستبدال أو الإرجاع.</p><p>احتفظ بالمنتج وتغليفه الأصلي في حالة جيدة.</p>'],
      faq:['الأسئلة الشائعة','<h3>كيف أطلب؟</h3><p>أضف منتجاتك إلى السلة ثم اضغط «اطلب عبر واتساب». يُكتب طلبك تلقائياً وما عليك إلا إرساله. ويمكنك أيضاً الضغط على أي منتج في الصفحة الرئيسية.</p><h3>كم سعر التوصيل؟</h3><p>السعر حسب ولايتك وطريقة الاستلام (المنزل أو مكتب ZR Express). اطّلع على زر «أسعار التوصيل» أعلى الموقع.</p><h3>كيف أدفع؟</h3><p>الدفع عند الاستلام، عندما يصلك الطرد.</p><h3>كيف أتتبّع طردي؟</h3><p>استعمل «تتبّع الطرد» أعلى الموقع برقم تتبّع ZR Express الذي نرسله لك.</p><h3>منتج غير موجود في الموقع؟</h3><p>اطلبه على <a href="https://wa.me/213556676694" target="_blank" rel="noopener">واتساب</a> ونخبرك إن كان متوفراً.</p><h3>هل يمكن استبدال منتج؟</h3><p>نعم، انظر سياسة الإرجاع: راسلنا على واتساب عند الاستلام.</p>']
    }
  };
  function infoKind(a){
    var h=(a.getAttribute('href')||'').toLowerCase(), t=(a.textContent||'').toLowerCase().replace(/[ً-ْـ]/g,'');
    if(/qui-sommes|qui sommes|من نحن/.test(h+' '+t)) return 'qui';
    if(/politique|retour|سياسة الإرجاع|الارجاع|الإرجاع/.test(h+' '+t) && !/tarif/.test(t)) return 'ret';
    if(/question|faq|الأسئلة|الاسئلة/.test(h+' '+t)) return 'faq';
    return null;
  }
  function showInfo(k){ var c=INFO[isAR()?'ar':'fr'][k]; var b=modal(c[0]); var w=el('div','zo-info'); w.innerHTML=c[1]; b.appendChild(w); }
  function hookInfo(doc){
    if(doc.__zmoInfo) return; doc.__zmoInfo=1;
    doc.addEventListener('click',function(e){
      var a=e.target&&e.target.closest&&e.target.closest('a'); if(!a) return;
      var h=a.getAttribute('href')||''; if(/^https?:\/\/(?!zedmitoolz)/.test(h)) return;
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
