// source: Custom code Hostinger, snapshot 2026-11-30, element 14
(function(){
  if(window.__zmDlv) return; window.__zmDlv=1;
  var D=[[1,"Adrar","أدرار",1400,1080],[2,"Chlef","الشلف",850,580],[3,"Laghouat","الأغواط",950,680],[4,"Oum El Bouaghi","أم البواقي",850,580],[5,"Batna","باتنة",850,580],[6,"Béjaïa","بجاية",850,580],[7,"Biskra","بسكرة",950,680],[8,"Béchar","بشار",1000,730],[9,"Blida","البليدة",800,580],[10,"Bouira","البويرة",850,580],[11,"Tamanrasset","تمنراست",1700,1280],[12,"Tébessa","تبسة",900,580],[13,"Tlemcen","تلمسان",750,580],[14,"Tiaret","تيارت",800,580],[15,"Tizi Ouzou","تيزي وزو",850,580],[16,"Alger","الجزائر",650,480],[17,"Djelfa","الجلفة",950,680],[18,"Jijel","جيجل",850,580],[19,"Sétif","سطيف",850,580],[20,"Saïda","سعيدة",750,580],[21,"Skikda","سكيكدة",850,580],[22,"Sidi Bel Abbès","سيدي بلعباس",750,580],[23,"Annaba","عنابة",850,580],[24,"Guelma","قالمة",850,580],[25,"Constantine","قسنطينة",850,580],[26,"Médéa","المدية",800,580],[27,"Mostaganem","مستغانم",700,530],[28,"M'Sila","المسيلة",900,680],[29,"Mascara","معسكر",750,580],[30,"Ouargla","ورقلة",1000,730],[31,"Oran","وهران",750,580],[32,"El Bayadh","البيض",1200,780],[34,"Bordj Bou Arreridj","برج بوعريريج",850,580],[35,"Boumerdès","بومرداس",800,580],[36,"El Tarf","الطارف",900,580],[38,"Tissemsilt","تيسمسيلت",850,580],[39,"El Oued","الوادي",1000,730],[40,"Khenchela","خنشلة",850,580],[41,"Souk Ahras","سوق أهراس",850,580],[42,"Tipaza","تيبازة",850,580],[43,"Mila","ميلة",850,580],[44,"Aïn Defla","عين الدفلى",800,580],[45,"Naâma","النعامة",1000,680],[46,"Aïn Témouchent","عين تموشنت",500,430],[47,"Ghardaïa","غرداية",950,680],[48,"Relizane","غليزان",800,580],[49,"Timimoun","تيميمون",1400,1080],[51,"Ouled Djellal","أولاد جلال",1000,680],[52,"Béni Abbès","بني عباس",1200,1080],[53,"In Salah","عين صالح",1700,1280],[54,"In Guezzam","عين قزام",1700,0],[55,"Touggourt","تقرت",1000,730],[57,"El M'Ghair","المغير",1000,0],[58,"El Meniaa","المنيعة",1000,730]];
  window.zmRates=D; /* [numero, francais, arabe, domicile, bureau] : lu aussi par 40-zmfaq */
  var CSS="#zmdlv-btn{cursor:pointer}\n#zmdlv{position:absolute;z-index:2147483000;background:#fff;border:2px solid #FF9900;border-radius:14px;\nbox-shadow:0 18px 50px rgba(0,0,0,.28);display:none;overflow:hidden;font-family:Tahoma,Arial,sans-serif;width:680px;max-width:94vw}\n#zmdlv.on{display:block}\n#zmdlv .zd-hd{background:#141414;color:#fff;padding:12px 16px;display:flex;align-items:center;gap:10px;flex-wrap:wrap}\n#zmdlv .zd-lg{background:#FFC400;color:#141414;font-weight:900;font-size:13px;padding:4px 10px;border-radius:6px;letter-spacing:.5px}\n#zmdlv .zd-t{font-weight:800;font-size:14px}\n#zmdlv .zd-s{font-size:12px;color:#c9c9c9;margin-inline-start:auto}\n#zmdlv .zd-srch{padding:10px 14px;border-bottom:1px solid #eee}\n#zmdlv .zd-srch input{width:100%;box-sizing:border-box;padding:9px 12px;border:1.5px solid #e4e4e4;border-radius:9px;font-size:14px;outline:none;color:#111}\n#zmdlv .zd-srch input:focus{border-color:#FF9900}\n#zmdlv .zd-sc{max-height:56vh;overflow:auto}\n#zmdlv table{width:100%;border-collapse:collapse;font-size:13.5px}\n#zmdlv thead th{position:sticky;top:0;background:#fff7ec;color:#7a4a00;font-weight:800;font-size:12.5px;\npadding:9px 14px;text-align:start;border-bottom:1px solid #ffe2bd;white-space:nowrap}\n#zmdlv tbody td{padding:9px 14px;border-bottom:1px solid #f3f3f3;color:#222}\n#zmdlv tbody tr:nth-child(even){background:#fcfcfc}\n#zmdlv tbody tr:hover{background:#fff6e8}\n#zmdlv .zd-w{font-weight:700;white-space:nowrap}\n#zmdlv .zd-n{color:#111;font-size:12.5px;margin-inline-end:8px;font-weight:800;display:inline-block;min-width:22px}\n#zmdlv .zd-p{font-weight:800;color:#FF9900;white-space:nowrap}\n#zmdlv .zd-p,#zmdlv .zd-p2{direction:ltr;unicode-bidi:isolate}#zmdlv.rtl .zd-p,#zmdlv.rtl .zd-p2,#zmdlv.rtl .zd-na{text-align:right}\n#zmdlv .zd-p2{font-weight:800;color:#222;white-space:nowrap}\n#zmdlv .zd-na{color:#bbb;font-weight:600}\n#zmdlv .zd-ft{padding:10px 14px;background:#fff5f5;border-top:1px solid #ffd9d9;font-size:12px;color:#d10000;font-weight:700;line-height:1.55}\n#zmdlv.rtl{direction:rtl}\n@media (max-width:620px){#zmdlv{width:96vw}#zmdlv .zd-sc{max-height:62vh}}\n";
  var AR=(document.documentElement.lang||'').toLowerCase().indexOf('ar')===0 || location.pathname.indexOf('/ar')===0;
  var T=AR?{btn:'أسعار التوصيل',title:'أسعار التوصيل',from:'إلى كل ولايات الوطن',ph:'ابحث عن ولايتك…',
            w:'الولاية',d:'🏠 التوصيل إلى المنزل',s:'🏢 الاستلام من المكتب',na:'غير متوفر',
            ft:'الأسعار بالدينار الجزائري لطرد حتى 5 كغ · قد تُضاف رسوم على الوزن الزائد · الدفع عند الاستلام متاح.'}
         :{btn:'Tarifs livraison',title:'Tarifs de livraison',from:'Livraison dans toute l\'Algérie',ph:'Rechercher une wilaya…',
            w:'Wilaya',d:'🏠 Livraison à domicile',s:'🏢 Retrait au bureau',na:'Non desservie',
            ft:'Prix en DA pour un colis jusqu\'à 5 kg · des frais peuvent s\'ajouter au-delà · paiement à la livraison disponible.'};
  function st(){ if(document.getElementById('zmdlv-css')) return;
    var s=document.createElement('style'); s.id='zmdlv-css'; s.textContent=CSS; document.head.appendChild(s); }
  function esc(x){ return String(x).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }
  var panel;
  function build(){
    if(panel) return panel;
    panel=document.createElement('div'); panel.id='zmdlv'; if(AR) panel.className='rtl';
    var h='<div class="zd-hd"><span class="zd-lg">ZR EXPRESS</span><span class="zd-t">'+T.title+'</span><span class="zd-s">'+T.from+'</span></div>'
      +'<div class="zd-srch"><input type="text" id="zmdlv-q" placeholder="'+T.ph+'"></div>'
      +'<div class="zd-sc"><table><thead><tr><th>'+T.w+'</th><th>'+T.d+'</th><th>'+T.s+'</th></tr></thead><tbody>';
    for(var i=0;i<D.length;i++){
      var r=D[i], nm=AR?r[2]:r[1], alt=AR?r[1]:r[2];
      h+='<tr data-k="'+esc((r[1]+' '+r[2]+' '+r[0]).toLowerCase())+'">'
       +'<td class="zd-w"><span class="zd-n">'+(r[0]<10?'0':'')+r[0]+'</span>'+esc(nm)+'</td>'
       +'<td class="zd-p">'+r[3]+' DA</td>'
       +'<td class="'+(r[4]?'zd-p2':'zd-na')+'">'+(r[4]? r[4]+' DA' : '—')+'</td></tr>';
    }
    h+='</tbody></table></div><div class="zd-ft">'+T.ft+'</div>';
    panel.innerHTML=h;
    document.body.appendChild(panel);
    panel.querySelector('#zmdlv-q').addEventListener('input',function(){
      var q=this.value.trim().toLowerCase();
      var rs=panel.querySelectorAll('tbody tr');
      for(var i=0;i<rs.length;i++){ rs[i].style.display = (!q || rs[i].getAttribute('data-k').indexOf(q)>-1) ? '' : 'none'; }
    });
    panel.addEventListener('click',function(e){ e.stopPropagation(); });
    panel.addEventListener('mouseenter',keep);
    panel.addEventListener('mouseleave',delayClose);
    return panel;
  }
  function place(btn){
    var r=btn.getBoundingClientRect(), p=build();
    p.style.top=(r.bottom+window.scrollY+8)+'px';
    var w=p.offsetWidth||680;
    var left=r.left+window.scrollX+r.width/2-w/2;
    left=Math.max(10, Math.min(left, document.documentElement.clientWidth-w-10));
    p.style.left=left+'px';
  }
  var hideT; function close(){ clearTimeout(hideT); if(panel) panel.classList.remove('on'); }
  function delayClose(){ clearTimeout(hideT); hideT=setTimeout(close,320); }
  function keep(){ clearTimeout(hideT); }
  function mk(){
    var lay=document.querySelector('.block-header-layout-desktop');
    if(!lay || lay.offsetParent===null) lay=document.querySelector('.block-header-layout-mobile')||lay;
    if(!lay) return;
    if(lay.querySelector('#zmdlv-btn')) return;
    st();
    var a=document.createElement('a');
    a.id='zmdlv-btn'; a.className='zm-act'; a.href='javascript:void(0)';
    a.innerHTML='<span>🚚</span><span>'+T.btn+'</span>';
    lay.appendChild(a);
    a.addEventListener('mouseenter',keep);
    a.addEventListener('mouseleave',delayClose);
    a.addEventListener('click',function(e){
      e.preventDefault(); e.stopPropagation();
      var p=build();
      if(p.classList.contains('on')){ close(); return; }
      place(a); p.classList.add('on');
      var q=p.querySelector('#zmdlv-q'); if(q) setTimeout(function(){q.focus();},50);
    });
    document.addEventListener('click',close);
    document.addEventListener('keydown',function(e){ if(e.key==='Escape') close(); });
    window.addEventListener('resize',function(){ if(panel&&panel.classList.contains('on')) place(a); });
  }
  mk();
  document.addEventListener('DOMContentLoaded',mk);
  window.addEventListener('load',mk);
  var n=0,t=setInterval(function(){ mk(); if(++n>60) clearInterval(t); },500);
})();
