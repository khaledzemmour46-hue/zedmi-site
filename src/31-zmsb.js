// source: Custom code Hostinger, snapshot 2026-11-30, element 31
(function(){
  if(window.__zmsb) return; window.__zmsb=1;
  /* styles en ligne !important : une regle existante force .layout-element en position:relative !important */
  var el=null, base=null, on=false;
  var PROPS=['position','top','left','width','margin','padding','z-index','background','box-shadow','box-sizing'];
  function find(){
    var les=document.querySelectorAll('.layout-element');
    for(var i=0;i<les.length;i++){ var f=les[i].querySelector('iframe');
      try{ if(f && f.contentDocument && f.contentDocument.querySelector('.zm-bar .zm-search-input')) return les[i]; }catch(e){} }
    return null;
  }
  function hb(){ var h=document.querySelector('.top-blocks--sticky')||document.querySelector('header'); return h?Math.max(0,h.getBoundingClientRect().bottom):0; }
  function set(k,v){ el.style.setProperty(k,v,'important'); }
  function pop(){ var p=document.getElementById('zs-pop'); if(!p) return;
    if(on){ var r=el.getBoundingClientRect(); p.style.position='fixed'; p.style.top=(r.bottom-4)+'px'; }
    else if(p.style.position==='fixed'){ p.style.position=''; }
  }
  function place(top){
    set('position','fixed'); set('top',top+'px'); set('left','0'); set('width','100%'); set('margin','0');
    set('padding','8px '+Math.max(0,base.l)+'px'); set('box-sizing','border-box'); set('z-index','2147480500');
    set('background','#fff'); set('box-shadow','0 4px 10px rgba(0,0,0,.08)');
    pop();
  }
  function unfix(){ if(el){ PROPS.forEach(function(k){ el.style.removeProperty(k); }); } on=false; base=null; pop(); }
  function upd(){
    if(!el || !document.body.contains(el)){ if(el) unfix(); el=find(); on=false; base=null; if(!el) return; }
    var top=hb();
    if(!on){
      var r=el.getBoundingClientRect();
      if(r.height>0 && r.top<top+8){ base={y:r.top+window.scrollY, l:r.left}; on=true; place(top); }
    } else {
      if(window.scrollY+top+8<=base.y) unfix(); else place(top);
    }
  }
  function go(){ upd(); window.addEventListener('scroll',upd,{passive:true}); window.addEventListener('resize',function(){ unfix(); upd(); }); zmEvery(upd,250); }
  if(document.readyState==='complete') setTimeout(go,1300); else window.addEventListener('load',function(){ setTimeout(go,1300); });
})();
