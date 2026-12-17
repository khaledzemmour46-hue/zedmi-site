// source: Custom code Hostinger, snapshot 2026-11-30, element 26
(function(){
  if(window.__zmp) return; window.__zmp=1;
  var API='https://api-ecommerce.hostinger.com/store/scha_01M3931K9MMVP784KCNSDE98X3/';
  var CDN='https://cdn.zyrosite.com/';
  function isAR(){ return location.pathname.indexOf('/ar')===0; }
  try{ if(isAR()) sessionStorage.setItem('zm-lang','ar'); else if(location.pathname==='/'||document.querySelector('.block-product-list')) sessionStorage.setItem('zm-lang','fr'); }catch(e){}
  function langAR(){ if(isAR()) return true; try{ return sessionStorage.getItem('zm-lang')==='ar'; }catch(e){ return false; } }
  function img(u,w){ if(!u) return ''; return u.indexOf(CDN)===0 ? CDN+'cdn-cgi/image/format=auto,w='+w+',h='+w+',fit=scale-down/'+u.slice(CDN.length) : u; }
  function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }
  function money(p){ var v=p.variants&&p.variants[0], pr=v&&v.prices&&v.prices[0]; if(!pr) return '';
    var a=(pr.sale_amount!=null?pr.sale_amount:pr.amount)/Math.pow(10,(pr.currency&&pr.currency.decimal_digits)||2);
    var s=a.toLocaleString('fr-FR').replace(/\u202f|\u00a0/g,' '); return langAR()? s+' دج' : s+' DA'; }

  /* ---- donnees boutique (cache 10 min) ---- */
  var DATA=null, loading=false;
  function load(cb){
    if(DATA) return cb(DATA);
    try{ var c=JSON.parse(sessionStorage.getItem('zmp-v1')||'null'); if(c && Date.now()-c.t<600000){ DATA=c.d; return cb(DATA); } }catch(e){}
    if(loading) return; loading=true;
    var all=[];
    function page(off){
      fetch(API+'products?offset='+off+'&limit=200&exclude_types=subscription').then(function(r){return r.json();}).then(function(j){
        var ps=j.products||[]; all=all.concat(ps);
        if(ps.length===200) return page(off+200);
        return fetch(API+'collections').then(function(r){return r.json();}).then(function(c){
          var cols={}; (c.collections||c||[]).forEach(function(x){ cols[x.id]=x.title; });
          var P=all.map(function(p){ var v=p.variants&&p.variants[0];
            return {id:p.id, s:p.slug||(p.seo_settings&&p.seo_settings.slug)||'', t:p.title, st:p.subtitle||'', d:p.description||'',
              i:(p.images||[]).map(function(x){return x.url;}), c:(p.product_collections||[]).map(function(x){return x.collection_id;}),
              m:money(p), pr:p.variants, sku:(v&&v.sku)||''}; });
          P.forEach(function(p){ delete p.pr; });
          DATA={p:P, c:cols};
          try{ sessionStorage.setItem('zmp-v1', JSON.stringify({t:Date.now(), d:DATA})); }catch(e){}
          loading=false; cb(DATA);
        });
      }).catch(function(){ loading=false; });
    }
    page(0);
  }
  /* le prix est calcule avant le cache : recalcule la devise selon la langue courante */
  function price(p){ return langAR()? p.m.replace(/ DA$/,' دج') : p.m.replace(/ دج$/,' DA'); }

  /* ---- fleche retour ---- */
  var back;
  function home(){ var p=location.pathname; return p==='/'||p==='/ar'||p==='/ar/'; }
  function backBtn(){
    if(!back){
      back=document.createElement('button'); back.id='zmp-back'; back.type='button';
      back.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg><span></span>';
      back.addEventListener('click',function(){
        var same=false; try{ same=document.referrer && new URL(document.referrer).origin===location.origin; }catch(e){}
        if(same && history.length>1) history.back(); else location.href=langAR()?'/ar':'/';
      });
      document.body.appendChild(back);
      /* visible en haut de page et des qu'on remonte ; cache quand on descend (ne couvre pas le contenu) */
      var lastY=window.scrollY||0;
      window.addEventListener('scroll',function(){ var y=window.scrollY||0;
        if(y<150 || y<lastY-6) back.classList.remove('zh'); else if(y>lastY+6) back.classList.add('zh');
        lastY=y; },{passive:true});
    }
    var ar=langAR(); back.classList.toggle('rtl',ar);
    var bl=ar?'رجوع':'Retour', bs=back.querySelector('span'); if(bs.textContent!==bl) bs.textContent=bl; if(back.getAttribute('aria-label')!==bl) back.setAttribute('aria-label',bl);
    var h=document.querySelector('.top-blocks--sticky')||document.querySelector('header');
    var top=h?Math.max(8,h.getBoundingClientRect().bottom):90;
    back.style.top=(top+12)+'px';
    back.style.display=home()?'none':'flex';
  }

  /* ---- cartes : 2e photo au survol ---- */
  function cards(D){
    var by={}; D.p.forEach(function(p){ by[p.s]=p; });
    document.querySelectorAll('a.product-list__link[href]').forEach(function(a){
      var w=a.querySelector('.product-list-item__image-wrapper'); if(!w) return;
      var s=(a.getAttribute('href')||'').split('?')[0].replace(/\/+$/,'').split('/').pop();
      if(w.getAttribute('data-zmp')===s) return;
      var old=w.querySelector('.zmp-alt'); if(old) old.remove();
      w.setAttribute('data-zmp',s);
      var p=by[s]; if(!p || p.i.length<2) return;
      var im=document.createElement('img'); im.className='zmp-alt'; im.loading='lazy'; im.alt=''; im.src=img(p.i[1],400); w.appendChild(im);
    });
  }

  /* ---- fiche produit ---- */
  function similar(D,p){
    var size={}; D.p.forEach(function(x){ x.c.forEach(function(id){ size[id]=(size[id]||0)+1; }); });
    var cats=p.c.filter(function(id){ var t=D.c[id]||''; return t && t.indexOf(' : ')<0; }).sort(function(a,b){ return size[a]-size[b]; });
    for(var k=0;k<cats.length;k++){
      var L=D.p.filter(function(x){ return x.id!==p.id && x.c.indexOf(cats[k])>=0; });
      if(L.length>=4 || k===cats.length-1) return L;
    }
    return [];
  }
  function specs(D,p,ar){
    var rows=[], g={};
    var K=ar?{'Type':'النوع','Longueur':'الطول','Usage':'الاستعمال','Conditionnement':'التعبئة','Métier':'الحرفة','Matière':'المادة','Taille':'المقاس','Embout':'رأس اللقمة','Alimentation':'التغذية','Puissance':'القدرة','Tension':'الجهد','Diamètre':'القطر','Marque':'العلامة','Référence':'المرجع','Catégorie':'الفئة'}:{};
    var tr=function(k){ return K[k]||k; };
    var cats=[];
    p.c.forEach(function(id){ var t=D.c[id]||''; var i=t.indexOf(' : ');
      if(i>0){ var k=t.slice(0,i).trim(), v=t.slice(i+3).trim(); (g[k]=g[k]||[]).push(v); } else if(t) cats.push(t); });
    var m=p.sku && p.t.match(new RegExp('([A-Z][A-Z0-9&\\-]{1,})\\s+'+p.sku.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\s*$'));
    if(m && !/^\d/.test(m[1])) rows.push([tr('Marque'),m[1]]);
    if(p.sku) rows.push([tr('Référence'),p.sku]);
    if(cats.length) rows.push([tr('Catégorie'),cats.join(', ')]);
    Object.keys(g).forEach(function(k){ rows.push([tr(k),g[k].join(', ')]); });
    return rows;
  }
  function descParts(d){
    /* certaines descriptions arrivent en HTML (<p>, <br>) : on garde les paragraphes, on retire les balises */
    if(/<[a-z][^>]*>/i.test(d)){ var tx=document.createElement('textarea');
      tx.innerHTML=d.replace(/<\s*br\s*\/?>/gi,'\n').replace(/<\/(p|div|li|h[1-6])\s*>/gi,'\n').replace(/<[^>]+>/g,''); d=tx.value; }
    var ps=d.split(/\n\s*\n|\n/).map(function(s){return s.trim();}).filter(Boolean);
    var fr=[], ar=[]; ps.forEach(function(s){ (/[\u0600-\u06FF]/.test(s.replace(/[A-Za-z0-9]/g,'')) && (s.match(/[\u0600-\u06FF]/g)||[]).length>s.length/4 ? ar : fr).push(s); });
    return {fr:fr, ar:ar};
  }
  function para(s){ /* "[emoji] Mot clé : explication" -> emoji dans un rond (comme Livraison & paiement) + mot clé en gras */
    var em='', mm=s.match(/^(\S+)\s+/u); /* emoji = premier mot (FE0F, drapeaux, ZWJ, teintes, touches 1️⃣) */
    if(mm && /[\p{Extended_Pictographic}\p{Regional_Indicator}⃣]/u.test(mm[1]) && !/[A-Za-z0-9À-ɏ؀-ۿ]{2}/u.test(mm[1])){ em=mm[1]; s=s.slice(mm[0].length); } else mm=null;
    var m=s.match(/^([^:]{3,60})\s:\s(.+)$/), body= m ? '<b>'+esc(m[1])+' :</b> '+esc(m[2]) : esc(s);
    return em ? '<p class="zp-li"><i>'+em+'</i><span>'+body+'</span></p>' : '<p>'+body+'</p>'; }
  function build(D,p){
    var ar=langAR();
    var L=ar?{d:'الوصف',c:'المواصفات',l:'التوصيل والدفع',s:'منتجات مشابهة'}:{d:'Description',c:'Caractéristiques',l:'Livraison & paiement',s:'Produits similaires'};
    var dp=descParts(p.d), body=(ar&&dp.ar.length?dp.ar:dp.fr.length?dp.fr:dp.ar);
    var desc='<h3 class="zp-h">'+esc(ar&&p.st?p.st:p.t)+'</h3>'+body.map(para).join('');
    var sp=specs(D,p,ar);
    var spec=sp.length?'<table>'+sp.map(function(r){return '<tr><td>'+esc(r[0])+'</td><td>'+esc(r[1])+'</td></tr>';}).join('')+'</table>':'';
    var liv=ar?
      '<ul class="zp-ok"><li><i>🚚</i><span><b>التوصيل إلى كل الولايات</b> عبر ZR Express، إلى المنزل أو إلى مكتب الشركة. <a class="zp-lk" href="#" data-zp="dlv">أسعار التوصيل حسب الولاية</a></span></li>'+
      '<li><i>💵</i><span><b>الدفع عند الاستلام</b>: تدفع عندما يصلك الطرد.</span></li>'+
      '<li><i>📦</i><span><b>تتبّع الطرد</b> برقم التتبّع في أي وقت. <a class="zp-lk" href="#" data-zp="trk">تتبّع طردي</a></span></li>'+
      '<li><i>🔁</i><span><b>الاستبدال والإرجاع ممكن</b>. <a class="zp-lk" href="/ar/politique-de-retour">سياسة الإرجاع</a></span></li>'+
      '<li><i>💬</i><span><b>سؤال عن هذا المنتج؟</b> <a class="zp-lk" target="_blank" rel="noopener" href="https://wa.me/213556676694?text='+encodeURIComponent('السلام عليكم، عندي سؤال عن: '+p.t)+'">راسلنا على واتساب</a></span></li>'+
      '<li><i>❓</i><span><a class="zp-lk" href="#faq">كل الأسئلة الشائعة</a></span></li></ul>'
      :
      '<ul class="zp-ok"><li><i>🚚</i><span><b>Livraison dans toutes les wilayas</b> par ZR Express, à domicile ou au bureau. <a class="zp-lk" href="#" data-zp="dlv">Tarifs par wilaya</a></span></li>'+
      '<li><i>💵</i><span><b>Paiement à la livraison</b> : vous payez à la réception du colis.</span></li>'+
      '<li><i>📦</i><span><b>Suivi du colis</b> avec votre numéro de suivi. <a class="zp-lk" href="#" data-zp="trk">Suivre mon colis</a></span></li>'+
      '<li><i>🔁</i><span><b>Échange et retour possibles</b>. <a class="zp-lk" href="/politique-de-retour">Politique de retour</a></span></li>'+
      '<li><i>💬</i><span><b>Une question sur ce produit ?</b> <a class="zp-lk" target="_blank" rel="noopener" href="https://wa.me/213556676694?text='+encodeURIComponent('Bonjour ZED Mi Toolz, une question sur : '+p.t)+'">Écrivez-nous sur WhatsApp</a></span></li>'+
      '<li><i>❓</i><span><a class="zp-lk" href="#faq">Toutes les questions fréquentes</a></span></li></ul>';
    var tabs=[['d',L.d,desc]]; if(spec) tabs.push(['c',L.c,spec]); tabs.push(['l',L.l,liv]);
    var sim=similar(D,p), simH='';
    if(sim.length){
      var card=function(x){ var t=ar&&x.st?x.st:x.t;
        return '<a class="zp-card" href="/'+esc(x.s)+'"'+(ar&&x.st?' dir="rtl"':'')+'><div class="zp-img"><img loading="lazy" alt="'+esc(x.t)+'" src="'+esc(img(x.i[0],300))+'">'+
          (x.i[1]?'<img class="b" loading="lazy" alt="" src="'+esc(img(x.i[1],300))+'">':'')+'</div><div class="zp-t">'+esc(t)+'</div><div class="zp-p">'+esc(price(x))+'</div></a>'; };
      simH='<div class="zp-sim"><h2>'+L.s+'</h2><div class="zp-track">'+sim.map(card).join('')+'</div></div>';
    }
    var el=document.createElement('section'); el.id='zmp'; if(ar) el.className='rtl'; el.setAttribute('data-path',location.pathname);
    el.innerHTML='<div class="zp-tabs">'+tabs.map(function(t,i){return '<button type="button" class="zp-tab'+(i?'':' on')+'" data-k="'+t[0]+'">'+t[1]+'</button>';}).join('')+'</div>'+
      tabs.map(function(t,i){return '<div class="zp-pane'+(i?'':' on')+'" data-k="'+t[0]+'">'+t[2]+'</div>';}).join('')+simH;
    el.addEventListener('click',function(e){
      var b=e.target.closest('.zp-tab');
      if(b){ el.querySelectorAll('.zp-tab,.zp-pane').forEach(function(x){ x.classList.toggle('on', x.getAttribute('data-k')===b.getAttribute('data-k')); }); return; }
      var a=e.target.closest('[data-zp]');
      if(a){ e.preventDefault(); var k=a.getAttribute('data-zp');
        window.scrollTo({top:0,behavior:'smooth'});
        setTimeout(function(){
          if(k==='dlv'){ var d=document.getElementById('zmdlv-btn'); if(d) d.click(); return; }
          var c=[].slice.call(document.querySelectorAll('[data-zmh="trk"]'));
          document.querySelectorAll('iframe').forEach(function(f){ try{ c=c.concat([].slice.call(f.contentDocument.querySelectorAll('[data-zmh="trk"]'))); }catch(x){} });
          var v=c.filter(function(x){ return x.getClientRects().length && x.offsetParent!==null; })[0]||c[0];
          if(v && window.zmOpenTrack) window.zmOpenTrack(v);
        },350); }
    });
    return el;
  }
  function marquee(track){
    if(track.__zm) return; track.__zm=1;
    if(track.scrollWidth<=track.clientWidth+20){ track.style.justifyContent='center'; return; }
    track.innerHTML+=track.innerHTML; /* boucle infinie */
    var pause=false, last=0, pos=0, SPEED=26; /* px/s : lent */
    ['mouseenter','touchstart','pointerdown','focusin'].forEach(function(ev){ track.addEventListener(ev,function(){ pause=true; },{passive:true}); });
    ['mouseleave','touchend','pointerup','focusout'].forEach(function(ev){ track.addEventListener(ev,function(){ pos=track.scrollLeft; setTimeout(function(){ pause=false; },ev==='mouseleave'?0:2500); },{passive:true}); });
    function step(ts){
      if(!document.body.contains(track)) return;
      var dt=last?Math.min(ts-last,64):0; last=ts;
      if(!pause){ var half=track.scrollWidth/2; pos+=SPEED*dt/1000; if(pos>=half) pos-=half; track.scrollLeft=pos; }
      else pos=track.scrollLeft>=track.scrollWidth/2?track.scrollLeft-track.scrollWidth/2:track.scrollLeft;
      requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  function productPage(D){
    var ex=document.getElementById('zmp');
    if(ex && ex.getAttribute('data-path')!==location.pathname){ ex.remove(); ex=null; }
    var w=document.querySelector('.block-product-wrapper'); if(!w){ if(ex) ex.remove(); return; }
    if(ex) return;
    var s=decodeURIComponent(location.pathname.replace(/^\/+|\/+$/g,'').split('/').pop());
    var p=null; D.p.forEach(function(x){ if(x.s===s) p=x; }); if(!p) return;
    var blk=w; while(blk.parentElement && !blk.parentElement.classList.contains('page__blocks')) blk=blk.parentElement;
    if(!blk.parentElement) return;
    var el=build(D,p); blk.parentElement.insertBefore(el, blk.nextSibling);
    var tr=el.querySelector('.zp-track'); if(tr) setTimeout(function(){ marquee(tr); },300);
  }

  /* « Vous aimerez aussi – قد يعجبك أيضًا » : un seul titre selon la langue + la bande des similaires y defile */
  function related(){
    var R=document.querySelector('.block-product__related-products'); if(!R) return;
    var h=R.querySelector('h3.block-product-list__category'), ar=langAR();
    if(h){
      if(!h.getAttribute('data-zmo-t')) h.setAttribute('data-zmo-t',h.textContent.trim());
      var o=h.getAttribute('data-zmo-t'), parts=o.split(/\s+[\u2013\u2014-]\s+/);
      var fr=parts.filter(function(x){ return !/[\u0600-\u06FF]/.test(x); })[0], at=parts.filter(function(x){ return /[\u0600-\u06FF]/.test(x); })[0];
      var want=(ar?at:fr)||o; if(h.textContent!==want) h.textContent=want;
      h.setAttribute('dir',ar?'rtl':'ltr');
    }
    var box=document.getElementById('zmp-rel');
    if(!box){ var sim=document.querySelector('#zmp .zp-sim'); if(!sim) return; box=document.createElement('div'); box.id='zmp-rel'; if(ar) box.className='rtl'; box.appendChild(sim); }
    if(!R.contains(box)){ var c=(h&&h.parentElement)||R; if(h) c.insertBefore(box,h.nextSibling); else c.appendChild(box); }
    R.classList.add('zmp-on');
  }

  function tick(){
    try{ backBtn(); }catch(e){}
    var need=document.querySelector('a.product-list__link') || document.querySelector('.block-product-wrapper') || document.getElementById('zmp');
    if(!need) return;
    load(function(D){ try{ cards(D); }catch(e){} try{ productPage(D); }catch(e){} try{ related(); }catch(e){} });
  }
  function go(){ zmEvery(tick,700); }
  if(document.readyState==='complete') setTimeout(go,1200); else window.addEventListener('load',function(){ setTimeout(go,1200); });
})();
