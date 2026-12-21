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
