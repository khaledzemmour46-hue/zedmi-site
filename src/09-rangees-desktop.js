// source: Custom code Hostinger, snapshot 2026-11-30, element 9
(function(){
  if(window.innerWidth<921) return;
  var CSS=".section-title{padding:8px 0 !important;}.promo-track{width:150% !important;}@keyframes groupScroll{0%,46%{transform:translateX(0)}50%,96%{transform:translateX(-33.3333%)}100%{transform:translateX(0)}}.product-card{padding:0 6px !important;box-sizing:border-box !important;}.product-img{height:150px !important;display:flex !important;align-items:center !important;justify-content:center !important;background:#fff !important;overflow:hidden !important;}.product-img img{width:auto !important;height:auto !important;max-width:100% !important;max-height:100% !important;object-fit:contain !important;}.product-title{font-size:11px !important;line-height:1.3 !important;}";
  function apply(){
    var fr=document.getElementsByTagName("iframe");
    for(var i=0;i<fr.length;i++){
      try{
        var d=fr[i].contentDocument;
        if(!d||!d.head||!d.querySelector(".product-card")) continue;
        var s=d.getElementById("zmp-fix");
        if(!s){ s=d.createElement("style"); s.id="zmp-fix"; d.head.appendChild(s); }
        if(s.textContent!==CSS) s.textContent=CSS;
      }catch(e){}
    }
  }
  apply();
  document.addEventListener("DOMContentLoaded",apply);
  window.addEventListener("load",apply);
  var n=0,t=setInterval(function(){ apply(); if(++n>60) clearInterval(t); },500);
})();
