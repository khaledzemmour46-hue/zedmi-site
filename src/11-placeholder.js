// source: Custom code Hostinger, snapshot 2026-11-30, element 11
(function(){
  var PH="input::placeholder{color:#111 !important;opacity:1 !important}input::-webkit-input-placeholder{color:#111 !important;opacity:1 !important}input{color:#111 !important}";
  function order(){
    var mob = window.innerWidth < 921;
    var bls = document.querySelectorAll(".block-layout");
    for(var b=0;b<bls.length;b++){
      var st=bls[b].getAttribute("style")||"";
      if(st.indexOf("36.60% 26.80%")===-1) continue;
      var ch=bls[b].children;
      for(var i=0;i<ch.length;i++){
        var e=ch[i];
        if(!e.classList || !e.classList.contains("layout-element")) continue;
        var s=e.getAttribute("style")||"";
        var m=s.match(mob?/--m-grid-row:\s*(\d+)/:/(?:^|;)\s*--grid-row:\s*(\d+)/);
        var o=m?m[1]:"999";
        if(e.style.order!==o) e.style.order=o;
      }
    }
  }
  function ph(){
    var fr=document.getElementsByTagName("iframe");
    for(var i=0;i<fr.length;i++){
      try{ var d=fr[i].contentDocument; if(!d||!d.head||!d.querySelector("input")) continue;
        var s=d.getElementById("zms-ph");
        if(!s){ s=d.createElement("style"); s.id="zms-ph"; d.head.appendChild(s); }
        if(s.textContent!==PH) s.textContent=PH;
      }catch(e){}
    }
  }
  function run(){ order(); ph(); }
  run();
  document.addEventListener("DOMContentLoaded",run);
  window.addEventListener("load",run);
  window.addEventListener("resize",order);
  var n=0,t=setInterval(function(){ run(); if(++n>60) clearInterval(t); },500);
})();
