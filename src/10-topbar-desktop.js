// source: Custom code Hostinger, snapshot 2026-11-30, element 10
(function(){
  if(window.innerWidth<921) return;
  var CSS="html,body{height:auto !important;overflow:hidden !important}.top-bar{display:flex !important;flex-wrap:wrap !important;align-items:center !important;justify-content:center !important;gap:4px 20px !important;height:auto !important;min-height:0 !important;padding:4px 6px !important;}.top-bar .line{margin:0 !important;height:auto !important;white-space:nowrap !important;}.top-bar .actions-row{margin:0 !important;display:inline-flex !important;gap:10px !important;height:auto !important;}";
  function inner(f){ try{ var d=f.contentDocument; if(!d||!d.body) return;
    var s=d.getElementById("zmtop-fix");
    if(!s){ s=d.createElement("style"); s.id="zmtop-fix"; (d.head||d.documentElement).appendChild(s); }
    if(s.textContent!==CSS) s.textContent=CSS;
    var h=Math.ceil(d.body.getBoundingClientRect().height);
    if(h>20 && f.style.height!==h+"px"){ f.style.height=h+"px"; f.style.minHeight="0"; }
  }catch(e){} }
  function findInfo(){ var els=document.querySelectorAll(".layout-element");
    for(var i=0;i<els.length;i++){ var f=els[i].querySelector("iframe"); if(!f) continue;
      try{ var d=f.contentDocument; if(d&&d.querySelector(".top-bar")&&d.querySelector(".actions-row")) return els[i]; }catch(e){} }
    return null; }
  function collapse(a,b){ var bl=document.querySelector(".block-layout"); if(!bl) return;
    ["--grid-template-rows","--small-desktop-grid-template-rows"].forEach(function(n){
      var cur=bl.style.getPropertyValue(n); if(!cur) return;
      var tr=cur.match(/minmax\([^)]*\)|[^\s]+/g); if(!tr) return;
      for(var i=a-1;i<=b-2 && i<tr.length;i++){ if(i>=0) tr[i]="0px"; }
      bl.style.setProperty(n, tr.join(" "));
    }); }
  function run(){ var lay=document.querySelector(".block-header-layout-desktop"); if(!lay) return;
    var mv=document.querySelector("[data-zm-moved]");
    if(mv){ var mf=mv.querySelector("iframe"); if(mf) inner(mf); return; }
    var el=findInfo(); if(!el) return;
    var m=(el.getAttribute("style")||"").match(/--grid-row:(\d+)\/(\d+)/);
    var a=m?parseInt(m[1],10):1, b=m?parseInt(m[2],10):2;
    el.setAttribute("data-zm-moved","1");
    lay.appendChild(el);
    el.style.cssText="grid-column:2 !important;grid-row:1 !important;width:100% !important;height:auto !important;z-index:5;";
    var f=el.querySelector("iframe");
    if(f){ f.style.cssText="width:100% !important;height:auto !important;border:0;display:block;";
      f.addEventListener("load",function(){ setTimeout(function(){inner(f);},60); });
      setTimeout(function(){inner(f);},300); }
    collapse(a,b);
  }
  run();
  document.addEventListener("DOMContentLoaded",run);
  window.addEventListener("load",run);
  var n=0,t=setInterval(function(){ run(); if(++n>60) clearInterval(t); },500);
})();
