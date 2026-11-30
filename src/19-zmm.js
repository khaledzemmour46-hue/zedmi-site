// source: Custom code Hostinger, snapshot 2026-11-30, element 19
(function(){
  if(window.__zmm) return; window.__zmm=1;
  var AR=location.pathname.indexOf('/ar')===0;
  var ROW='html body .top-bar .actions-row{gap:6px !important;justify-content:space-between !important;padding:0 !important}'
    +'html body .top-bar .actions-row a.btn-action{font-size:12px !important;padding:8px 10px !important;white-space:nowrap !important;flex:0 1 auto !important;min-width:0 !important;width:auto !important}'
    +'@media (max-width:360px){html body .top-bar .actions-row a.btn-action{font-size:11px !important;padding:7px 7px !important}}';
  var FOOT='.footer-links-container{display:flex !important;flex-wrap:wrap !important;justify-content:center !important;align-items:center !important;gap:8px 36px !important;width:100% !important}'
    +'.footer-column,.footer-list{display:contents !important}.footer-list li{list-style:none !important;margin:0 !important}.footer-list a{font-size:15px !important}';
  function put(d,id,css){ if(d.getElementById(id)) return; var s=d.createElement('style'); s.id=id; s.textContent=css; d.head.appendChild(s); }
  var AVA='<img src="data:image/webp;base64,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" alt="" width="168" height="168" decoding="async">';
  function avatar(){
    if(!ready || document.getElementById('zma')) return;
    var d=document.createElement('div'); d.id='zma'; d.setAttribute('aria-hidden','true');
    d.innerHTML=AVA; document.body.appendChild(d);
  }
  var ready=false;
  function lang(){
    if(!ready) return;
    var lay=document.querySelector('.block-header-layout-mobile');
    if(!lay || lay.querySelector('.zml-lang')) return;
    var src=lay.querySelector('.language-switcher');
    var items=[];
    if(src){ var as=src.querySelectorAll('a.language-switcher__dropdown-link');
      for(var i=0;i<as.length;i++){ items.push([as[i].getAttribute('href'), /[؀-ۿ]/.test(as[i].textContent)?'AR':'FR', as[i].className.indexOf('--current')>-1]); } }
    if(items.length<2) items=[['/','FR',!AR],['/ar','AR',AR]];
    var w=document.createElement('div'); w.className='zml-lang';
    for(var k=0;k<items.length;k++){
      var a=document.createElement('a'); a.href=items[k][0]; a.textContent=items[k][1];
      if(items[k][2]) a.className='on';
      a.setAttribute('aria-label', items[k][1]==='AR' ? 'العربية' : 'Français');
      w.appendChild(a);
    }
    lay.appendChild(w);
  }
  function run(){
    lang(); avatar();
    var fr=document.getElementsByTagName('iframe');
    for(var i=0;i<fr.length;i++){
      try{
        var d=fr[i].contentDocument; if(!d||!d.body) continue;
        var row=d.querySelector('.top-bar .actions-row');
        if(row && window.innerWidth<=920 && !row.querySelector('.zm-dlv-m')){
          var as=row.querySelectorAll('a');
          if(as.length>=2){
            var a=d.createElement('a'); a.className='btn-action zm-dlv-m'; a.href='javascript:void(0)';
            a.textContent= AR ? '🚚 أسعار التوصيل' : '🚚 Tarifs livraison';
            a.addEventListener('click',function(e){ e.preventDefault(); e.stopPropagation(); var b=document.getElementById('zmdlv-btn'); if(b) b.click(); });
            row.insertBefore(a, as[1]);
            put(d,'zmm-row',ROW);
          }
        }
        var fl=d.querySelector('.footer-links-container');
        if(fl){
          var lis=fl.querySelectorAll('li');
          for(var k=0;k<lis.length;k++){ if(/Tarifs de Livraison|Suivi de commande|أسعار التوصيل|تتبع/.test(lis[k].textContent.replace(/[ً-ْـ]/g,''))) lis[k].parentNode.removeChild(lis[k]); }
          put(d,'zmm-foot',FOOT);
          var le=fr[i].closest('.layout-element');
          if(le && le.style.getPropertyValue('grid-column')!=='1 / -1'){ le.style.setProperty('grid-column','1 / -1','important'); le.style.setProperty('width','100%','important'); fr[i].style.setProperty('width','100%','important'); }
        }
      }catch(e){}
    }
  }
  function go(){ setTimeout(function(){ ready=true; run(); }, 1200); }
  if(document.readyState==='complete') go(); else window.addEventListener('load',go);
  run();
  document.addEventListener('DOMContentLoaded',run);
  window.addEventListener('load',run);
  var n=0,t=setInterval(function(){ run(); if(++n>60) clearInterval(t); },500);
})();
