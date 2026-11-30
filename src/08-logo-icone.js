// source: Custom code Hostinger, snapshot 2026-11-30, element 8
(function(){
  var SRC="https://assets.zyrosite.com/cdn-cgi/image/format=auto,w=192,h=192,fit=crop,f=png/2iJwPSN8luLDyYDw/favicon-512-FQ4XqCXqzXS5U3EB.png";
  function apply(){
    var head=document.head; if(!head) return;
    var list=head.querySelectorAll('link[rel~="icon"]');
    var ok=false;
    for(var i=0;i<list.length;i++){
      var l=list[i];
      if((l.getAttribute("href")||"").indexOf("data:")===0){ l.parentNode.removeChild(l); }
      else if(l.getAttribute("href")===SRC){ ok=true; }
    }
    if(!ok){ var n=document.createElement("link"); n.rel="icon"; n.type="image/png"; n.setAttribute("href",SRC); head.appendChild(n); }
  }
  apply();
  document.addEventListener("DOMContentLoaded",apply);
  window.addEventListener("load",apply);
  try{ new MutationObserver(apply).observe(document.head||document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:["href"]}); }catch(e){}
  var n=0, t=setInterval(function(){ apply(); if(++n>40) clearInterval(t); },500);
})();
