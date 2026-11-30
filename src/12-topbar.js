// source: Custom code Hostinger, snapshot 2026-11-30, element 12
(function(){
  var TOP=".top-bar{flex-wrap:nowrap !important;justify-content:center !important;gap:0 22px !important;}.top-bar .line{font-size:16px !important;font-weight:700 !important;}.top-bar .line:nth-of-type(3){display:none !important;}";
  var TRUST=".zmt{grid-template-columns:repeat(4,minmax(0,1fr)) !important;gap:12px !important;max-width:1450px !important;margin:0 auto 18px !important;}.zmt-i{padding:12px 14px !important;border-radius:12px !important;align-items:center !important;}.zmt-ic{font-size:22px !important;}.zmt-t{font-size:15px !important;font-weight:800 !important;}.zmt-a{font-size:12.5px !important;}@media (max-width:760px){.zmt{grid-template-columns:1fr 1fr !important;}}@media (max-width:460px){.zmt{grid-template-columns:1fr !important;}}";
  function put(d,id,css){ try{ if(!d||!d.head) return; var s=d.getElementById(id);
    if(!s){ s=d.createElement("style"); s.id=id; d.head.appendChild(s); }
    if(s.textContent!==css) s.textContent=css; }catch(e){} }
  function acts(){
    if(window.innerWidth<921) return;
    var lay=document.querySelector(".block-header-layout-desktop"); if(!lay) return;
    if(lay.querySelector(".zm-act")) return;
    var el=document.querySelector("[data-zm-moved]"); if(!el) return;
    var fr=el.querySelector("iframe"); if(!fr) return;
    try{ var d=fr.contentDocument; if(!d) return;
      var ar=d.querySelector(".actions-row"); if(!ar) return;
      var as=ar.querySelectorAll("a");
      for(var i=0;i<as.length;i++){ var n=document.importNode(as[i],true); n.className="zm-act"; lay.appendChild(n); }
      ar.parentNode.removeChild(ar);
      put(d,"zmtop-fix2",TOP);
      var h=Math.ceil(d.body.getBoundingClientRect().height); if(h>10) fr.style.height=h+"px";
    }catch(e){}
  }
  function trust(){
    var fr=document.getElementsByTagName("iframe");
    for(var i=0;i<fr.length;i++){ try{ var d=fr[i].contentDocument;
      if(d && d.querySelector(".zmt")) put(d,"zmt-big",TRUST);
      if(d && d.querySelector(".zh-stage") && window.innerWidth>=921) put(d,"zm-hero-big",".zh{height:clamp(176px,23.5vw,400px) !important;}.zh-h{font-size:clamp(20px,3.6vw,50px) !important;}.zh-art{width:clamp(90px,19vw,300px) !important;}.zh-p{font-size:clamp(10px,1.35vw,18px) !important;}"); }catch(e){} }
  }
  function run(){ acts(); trust(); }
  run();
  document.addEventListener("DOMContentLoaded",run);
  window.addEventListener("load",run);
  var n=0,t=setInterval(function(){ run(); if(++n>60) clearInterval(t); },500);
})();
