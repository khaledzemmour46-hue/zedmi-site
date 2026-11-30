// source: Custom code Hostinger, snapshot 2026-11-30, element 22
(function(){
  if(window.__zmh) return; window.__zmh=1;
  var AR=location.pathname.indexOf('/ar')===0;
  var BASE=AR?'/ar/tournevis':'/tournevis';
  var API='https://api-ecommerce.hostinger.com/store/scha_01M3931K9MMVP784KCNSDE98X3';
  var U='https://images.unsplash.com/photo-';
  var S=[
    {cat:'pcol_01M5HBJ2GC8FY36J911Q7YWTDH', img:'1621905251918-48416bd8575a', pos:'40% 30%',
     fr:['Outils d’électricien','Le courant passe,','en toute sécurité.','Pinces isolées 1000V, dénudeuses et tournevis : l’équipement complet de l’électricien.','Voir les outils','Installation · Dépannage · Sécurité'],
     ar:['أدوات الكهربائي','الكهرباء بين يديك','بأمان تام.','كمّاشات معزولة 1000 فولت، مقشّرات الأسلاك ومفكّات: كل ما يحتاجه الكهربائي.','شوف الأدوات','تركيب · تصليح · سلامة']},
    {cat:'pcol_01M5HACKXDT9GPX2EMXS2F26SK', img:'1771340012319-0b4fca008b54', pos:'60% 50%',
     fr:['Outils de mécanicien','Le garage','bien équipé.','Pinces, clés et tournevis robustes pour l’entretien et la réparation auto.','Voir les outils','Entretien · Réparation · Atelier'],
     ar:['أدوات الميكانيكي','ورشتك','مجهّزة بالكامل.','كمّاشات، مفاتيح ومفكّات متينة لصيانة وتصليح السيارات.','شوف الأدوات','صيانة · تصليح · ورشة']},
    {cat:'pcol_01M5HBHC6M6K2SG17FWN6SYR3X', img:'1687422810663-c316494f725a', pos:'55% 40%',
     fr:['Outils de menuisier','Le bois prend forme','entre vos mains.','Tenailles, scies à main et outils de précision pour un travail net et durable.','Découvrir','Coupe · Assemblage · Finition'],
     ar:['أدوات النجّار','الخشب يتشكّل','بين يديك.','كلّابات، مناشير يدوية وأدوات دقيقة لعمل متقن.','اكتشف','قصّ · تركيب · تشطيب']}
  ];
  function esc(x){ return String(x).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }
  function q(){ return String.fromCharCode(63); }
  function photo(id,w){ return U+id+q()+'auto=format&fit=crop&q=70&w='+w; }
  function catUrl(c){ return BASE+q()+'category='+c; }
  function build(){
    var logo=document.querySelector('.block-header-logo img');
    var el=document.createElement('section'); el.id='zmh'; if(AR) el.className='rtl';
    el.setAttribute('aria-label', AR?'أدوات حسب المهنة':'Outillage par métier');
    var h='<div class="zh2-stage">';
    S.forEach(function(s,i){
      var t=AR?s.ar:s.fr;
      h+='<div class="zh2-s'+(i===0?' on':'')+'" data-cat="'+s.cat+'">'
        +'<img class="zh2-ph" alt="" loading="'+(i===0?'eager':'lazy')+'" src="'+photo(s.img,1400)+'" srcset="'+photo(s.img,800)+' 800w, '+photo(s.img,1400)+' 1400w" sizes="(max-width:920px) 100vw, 66vw" style="object-position:'+s.pos+'">'
        +'<div class="zh2-fade"></div>'
        +'<div class="zh2-tx">'
        +(logo?'<img class="zh2-logo" alt="ZED Mi Toolz" src="'+esc(logo.currentSrc||logo.src)+'">':'')
        +'<div class="zh2-k">'+esc(t[0])+'</div>'
        +'<h2 class="zh2-h">'+esc(t[1])+'<span>'+esc(t[2])+'</span></h2>'
        +'<p class="zh2-p">'+esc(t[3])+'</p>'
        +'<a class="zh2-b" href="'+catUrl(s.cat)+'">'+esc(t[4])+' <i>↗</i></a>'
        +'<div class="zh2-t">'+esc(t[5])+'</div>'
        +'</div>'
        +'<a class="zh2-card" href="#"></a>'
        +'</div>';
    });
    h+='</div><div class="zh2-dots">'+S.map(function(s,i){ return '<button type="button" aria-label="'+(i+1)+'"'+(i===0?' class="on"':'')+'></button>'; }).join('')+'</div>';
    el.innerHTML=h;
    return el;
  }
  function price(p){
    try{ var v=p.variants[0].prices[0]; var a=(v.sale_amount!=null?v.sale_amount:v.amount)/Math.pow(10,v.currency.decimal_digits||2);
      return Math.round(a).toLocaleString('fr-FR').replace(/ | /g,' ')+(AR?' دج':' DA'); }catch(e){ return ''; }
  }
  function cards(el){
    var K='zmh-v1', d=null;
    try{ d=JSON.parse(sessionStorage.getItem(K)||'null'); if(d && Date.now()-d.t>600000) d=null; }catch(e){}
    var go=function(d){
      el.querySelectorAll('.zh2-s').forEach(function(sl){
        var list=(d.c[sl.getAttribute('data-cat')]||[]); if(!list.length) return;
        var p=list[Math.floor(Math.random()*list.length)];
        var a=sl.querySelector('.zh2-card');
        a.href=(AR?'/ar':'')+'/product-redirect/'+p.id;
        a.innerHTML='<img alt="" loading="lazy" src="'+esc(p.img)+'"><b>'+esc(p.t)+'</b><em>'+esc(p.pr)+'</em>';
        a.classList.add('ok');
      });
    };
    if(d){ go(d); return; }
    fetch(API+'/products'+q()+'offset=0&limit=200&exclude_types=subscription').then(function(r){ return r.json(); }).then(function(j){
      var c={}; S.forEach(function(s){ c[s.cat]=[]; });
      (j.products||[]).forEach(function(p){
        if(!p.thumbnail || p.is_available===false) return;
        (p.product_collections||[]).forEach(function(pc){
          if(c[pc.collection_id]) c[pc.collection_id].push({id:p.id,t:p.title,pr:price(p),img:'https://cdn.zyrosite.com/cdn-cgi/image/format=auto,w=300,h=300,fit=contain/'+p.thumbnail.replace(/^https:\/\/[^/]+\//,'')});
        });
      });
      d={t:Date.now(),c:c}; try{ sessionStorage.setItem(K,JSON.stringify(d)); }catch(e){}
      go(d);
    }).catch(function(){});
  }
  function play(el){
    var sl=el.querySelectorAll('.zh2-s'), dots=el.querySelectorAll('.zh2-dots button'), i=0, t=null;
    function show(n){ sl[i].classList.remove('on'); dots[i].classList.remove('on'); i=(n+sl.length)%sl.length; sl[i].classList.add('on'); dots[i].classList.add('on'); }
    function start(){ stop(); t=setInterval(function(){ show(i+1); },7000); }
    function stop(){ if(t) clearInterval(t); t=null; }
    dots.forEach(function(b,n){ b.addEventListener('click',function(){ show(n); start(); }); });
    el.addEventListener('mouseenter',stop); el.addEventListener('mouseleave',start);
    var x0=null; el.addEventListener('touchstart',function(e){ x0=e.touches[0].clientX; },{passive:true});
    el.addEventListener('touchend',function(e){ if(x0===null) return; var dx=e.changedTouches[0].clientX-x0; x0=null; if(Math.abs(dx)>45){ show(i+((dx<0)!==AR?1:-1)); start(); } });
    start();
  }
  function trustLE(){
    var fr=document.getElementsByTagName('iframe');
    for(var i=0;i<fr.length;i++){ try{ var d=fr[i].contentDocument; if(d && d.querySelector('.zmt')) return fr[i].closest('.layout-element'); }catch(e){} }
    return null;
  }
  var el=null;
  function place(){
    var le=trustLE(); if(!le || !le.parentNode) return;
    if(!el){ el=build(); play(el); cards(el); }
    if(el.previousElementSibling!==le) le.parentNode.insertBefore(el, le.nextSibling);
    var o=getComputedStyle(le).order; if(el.style.order!==o) el.style.order=o;
  }
  function go(){ place(); var n=0,t=setInterval(function(){ place(); if(++n>40) clearInterval(t); },500); }
  if(document.readyState==='complete') setTimeout(go,1200); else window.addEventListener('load',function(){ setTimeout(go,1200); });
})();
