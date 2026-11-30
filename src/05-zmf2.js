// source: Custom code Hostinger, snapshot 2026-11-30, element 5
(function(){
 if(window.__zmf2)return; window.__zmf2=1;
 var ORDER=['Empreinte','Taille','Longueur','Usage','Particularit\u00e9','Conditionnement','M\u00e9tier','Tag'];
 var ROWS={'M\u00e9tier':1,'Usage':1,'Conditionnement':1,'Longueur':1,'Particularit\u00e9':1,'Tag':1};
 var SEP=' : ';
 function catId(a){try{return new URL(a.getAttribute('href')||'',location.origin).searchParams.get('category');}catch(e){return null;}}
 function mark(){
  var cur=new URL(location.href).searchParams.get('category');
  document.querySelectorAll('.zmf-wrap>a,.zmf-chips>a').forEach(function(a){
   var id=catId(a);
   var on=cur?(id===cur):(!id&&a.parentElement.classList.contains('zmf-wrap'));
   if(on)a.setAttribute('data-zmf','on');else a.removeAttribute('data-zmf');
  });
 }
 function heal(){
  document.querySelectorAll('.zmf-chips>a').forEach(function(a){
   var t=(a.textContent||'').trim(),i=t.indexOf(SEP);
   if(i>0)a.textContent=t.slice(i+SEP.length).trim();
  });
 }
 function build(ul){
  if(!ul||ul.querySelector('.zmf-wrap'))return;
  var lis=Array.prototype.filter.call(ul.children,function(li){return li.querySelector&&li.querySelector('a');});
  if(lis.length<4)return;
  var general=[],groups={},seen=[];
  lis.forEach(function(li){
   var a=li.querySelector('a'),t=(a.textContent||'').trim(),i=t.indexOf(SEP);
   if(i>0){var g=t.slice(0,i).trim(),v=t.slice(i+SEP.length).trim();
    if(!groups[g]){groups[g]=[];seen.push(g);}groups[g].push({a:a,v:v});}
   else general.push({a:a,v:t});
  });
  if(!seen.length)return;
  var wrap=document.createElement('div');wrap.className='zmf-wrap';
  general.forEach(function(o){o.a.textContent=o.v;wrap.appendChild(o.a);});
  ORDER.filter(function(g){return groups[g];})
   .concat(seen.filter(function(g){return ORDER.indexOf(g)<0;}))
   .forEach(function(g){
    var box=document.createElement('div');box.className='zmf-grp'+(ROWS[g]?' zmf-rows':'');
    var h=document.createElement('div');h.className='zmf-gt';h.textContent=g;box.appendChild(h);
    var ch=document.createElement('div');ch.className='zmf-chips';
    groups[g].forEach(function(o){o.a.textContent=o.v;ch.appendChild(o.a);});
    box.appendChild(ch);wrap.appendChild(box);
   });
  ul.innerHTML='';ul.style.cssText='list-style:none;padding:0;margin:0';ul.appendChild(wrap);
 }
 var t;
 function run(){document.querySelectorAll('ul.category-list__list').forEach(build);heal();mark();}
 function start(){
  run();
  new MutationObserver(function(){clearTimeout(t);t=setTimeout(run,120);}).observe(document.body,{childList:true,subtree:true});
  ['pushState','replaceState'].forEach(function(k){var o=history[k];history[k]=function(){var r=o.apply(this,arguments);setTimeout(run,150);return r;};});
  addEventListener('popstate',function(){setTimeout(run,250);});
 }
 if(document.body)start();else document.addEventListener('DOMContentLoaded',start);
})();
