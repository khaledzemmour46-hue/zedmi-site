// 00-scheduler (2026-11-30): ordonnanceur commun. Remplace les setInterval permanents (250-900 ms) :
// chaque tache s'execute quand la page change (DOM, chargement d'un iframe, navigation, retour sur l'onglet),
// au plus une fois par `ms`, plus un filet de securite lent (au moins 4 s). Rien ne tourne quand l'onglet est cache.
(function(){
  if(window.zmEvery) return;
  var subs=[], dirty=true, timer=null;
  window.__zmRuns=0;
  function schedule(delay){ if(timer) return; timer=setTimeout(run, delay); }
  function wake(){ dirty=true; schedule(120); }
  function run(){
    timer=null;
    if(document.hidden) return;
    var now=Date.now(), wasDirty=dirty, later=0;
    dirty=false;
    subs.forEach(function(s){
      var due=wasDirty || s.pending || (now-s.last>=s.slow);
      if(!due) return;
      var wait=s.ms-(now-s.last);
      if(wait>0){ s.pending=true; later=later?Math.min(later,wait):wait; return; }
      s.pending=false; s.last=now; window.__zmRuns++;
      try{ s.fn(); }catch(e){ if(window.console) console.warn('zmEvery', e); }
    });
    if(later) schedule(later+10);
  }
  window.zmEvery=function(fn, ms){
    var s={fn:fn, ms:ms||500, slow:Math.max(4000,(ms||500)*6), last:0, pending:false};
    subs.push(s); s.last=Date.now();
    try{ fn(); }catch(e){ if(window.console) console.warn('zmEvery', e); }
    return s;
  };
  function start(){
    try{ new MutationObserver(wake).observe(document.documentElement,{childList:true,subtree:true}); }catch(e){}
    document.addEventListener('load', function(e){ var t=e.target; if(t && t.tagName==='IFRAME') wake(); }, true);
    ['popstate','resize','pageshow','focus'].forEach(function(ev){ window.addEventListener(ev, wake); });
    document.addEventListener('visibilitychange', function(){ if(!document.hidden) wake(); });
    ['pushState','replaceState'].forEach(function(k){ var o=history[k]; history[k]=function(){ var r=o.apply(this, arguments); wake(); return r; }; });
    setInterval(function(){ if(!document.hidden) run(); }, 1000);
  }
  if(document.documentElement) start(); else document.addEventListener('DOMContentLoaded', start);
})();
