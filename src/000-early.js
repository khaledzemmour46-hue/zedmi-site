// 000-early (2026-11-30): les blocs attendent l'evenement « load », qui peut arriver 30-60 s apres l'affichage
// (≈ 260 images postimg/ibb dans les rangees de l'accueil). Pendant l'execution du Custom code, chaque ecouteur
// « load » ajoute par nos blocs est aussi declenche 3,5 s apres DOMContentLoaded si « load » n'est pas encore arrive
// (une seule fois par ecouteur). 99-early-end.js remet window.addEventListener d'origine.
(function(){
  if(window.__zmEarly) return; window.__zmEarly=1;
  var loaded=false, wrapped=[], orig=window.addEventListener;
  orig.call(window,'load',function(){ loaded=true; });
  window.__zmAEL=orig;
  window.addEventListener=function(type, fn, opt){
    if(type==='load' && typeof fn==='function' && window.__zmEarly===1){
      var done=false, g=function(e){ if(done) return; done=true; return fn.call(window, e); };
      wrapped.push(g); return orig.call(window, type, g, opt);
    }
    return orig.apply(window, arguments);
  };
  function fallback(){ setTimeout(function(){ if(loaded) return; window.__zmEarlyFired=wrapped.length; wrapped.forEach(function(g){ try{ g(new Event('load')); }catch(e){} }); }, 3500); }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', fallback); else fallback();
})();
