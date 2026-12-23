// source: Custom code Hostinger, snapshot 2026-11-30, element 24
(function(){
  if(window.__zmb) return; window.__zmb=1;
  var AR=location.pathname.indexOf('/ar')===0;
  var U='https://images.unsplash.com/photo-';
  var KF={r:'Notre rayon :',m:'Outillage pour :',a:'ZED Mi Toolz'}, KA={r:'قسم :',m:'أدوات :',a:'ZED Mi Toolz'};
  /* id: [type, photo, position, nomFR, descFR, nomAR, descAR] */
  var C={
    '':['a','1731694411560-050e5b91e943','center','Tous nos outils','Plus de 10 000 références d’outillage professionnel et de bricolage, livrées dans les 69 wilayas avec paiement à la livraison.','كل أدواتنا','أكثر من 10 000 منتج من العدّة الاحترافية وأدوات البريكولاج، مع التوصيل إلى 69 ولاية والدفع عند الاستلام.'],
    'pcol_01M5ATEZJT7X1MT8NE0DAFEWRJ':['r','1670645948769-aee9ff92d59f','center','Outillage à main','Tournevis, pinces, clés, scies et cutters : l’outillage à main de qualité pour l’atelier, le chantier et la maison.','أدوات يدوية','مفكّات، كمّاشات، مفاتيح، مناشير وقاطعات: أدوات يدوية بجودة عالية للورشة والبناء والمنزل.'],
    'pcol_01M5ATEF311YVS30BV6Q6Y121E':['r','1581166397057-235af2b3c6dd','center','Tournevis','Plats, cruciformes, Torx, isolés 1000V ou de précision : trouvez le tournevis adapté à chaque vis et à chaque métier.','مفكّات','مسطّحة، صليبية، توركس، معزولة 1000 فولت أو دقيقة: اختر المفكّ المناسب لكل برغي ولكل مهنة.'],
    'pcol_01M7WNZ62PZR1W11G1MM0YYA97':['r','1645449781249-27c94448f6f7','center','Pinces','Pinces universelles, coupantes, à bec long, à dénuder ou multiprises : une prise sûre et une coupe nette.','كمّاشات','كمّاشات متعددة الاستعمال، قاطعة، بمنقار طويل، لتقشير الأسلاك أو قابلة للضبط: قبضة متينة وقصّ نظيف.'],
    'pcol_01M843AMQF4YC8CZ27ZMV0ZYJS':['r','1630943092426-bd59e28aa361','center','Scies à main','Scies égoïnes, à métaux et à onglet pour des coupes droites et précises dans le bois, le métal et le PVC.','مناشير يدوية','مناشير للخشب والمعادن والزوايا لقصّ مستقيم ودقيق في الخشب والحديد والبلاستيك.'],
    'pcol_01M842QE7MEFYWJYC1CJ5XB1KQ':['r','1760376789494-1fb4641cd596','center','Ciseaux et cutters','Cutters, lames de rechange et ciseaux robustes pour couper carton, câble, moquette et plastique.','مقصّات وقاطعات','قاطعات (كاتر)، شفرات احتياطية ومقصّات متينة لقصّ الكرتون والكوابل والموكيت والبلاستيك.'],
    'pcol_01M86P1ASNR7KR7PA8Z5EC8ER4':['r','1672659605632-895c18f09563','center','Clés et douilles','Clés plates, mixtes, à cliquet et coffrets de douilles pour serrer et desserrer en toute confiance.','مفاتيح ورؤوس ربط','مفاتيح مسطّحة ومركّبة، مفاتيح بالسقاطة وعلب رؤوس ربط للشدّ والفكّ بكل ثقة.'],
    'pcol_01M5HBJ2GC8FY36J911Q7YWTDH':['m','1621905251918-48416bd8575a','40% 30%','Électricien','Pinces isolées 1000V, dénudeuses, tournevis testeurs : l’équipement de l’électricien pour travailler vite et en sécurité.','الكهربائي','كمّاشات معزولة 1000 فولت، مقشّرات أسلاك ومفكّات اختبار: عدّة الكهربائي للعمل بسرعة وأمان.'],
    'pcol_01M5HBMQJMKF2BP2RYT63KV9QT':['m','1581090466619-e945d2e2980e','center','Électronicien','Mini-pinces, tournevis de précision et outils fins pour la réparation de cartes, téléphones et petits appareils.','فنّي الإلكترونيك','كمّاشات صغيرة، مفكّات دقيقة وأدوات رفيعة لتصليح البطاقات الإلكترونية والهواتف والأجهزة الصغيرة.'],
    'pcol_01M5HACKXDT9GPX2EMXS2F26SK':['m','1771340012319-0b4fca008b54','60% 50%','Mécanicien','Pinces à circlips, multiprises, clés et douilles : tout pour l’entretien et la réparation automobile.','الميكانيكي','كمّاشات الحلقات، كمّاشات قابلة للضبط، مفاتيح ورؤوس ربط: كل ما يلزم لصيانة وتصليح السيارات.'],
    'pcol_01M5HBHC6M6K2SG17FWN6SYR3X':['m','1687422810663-c316494f725a','55% 40%','Menuisier','Tenailles, scies à main, tournevis et outils de précision pour la découpe, l’assemblage et la finition du bois.','النجّار','كلّابات، مناشير يدوية، مفكّات وأدوات دقيقة لقصّ وتركيب وتشطيب الخشب.'],
    'pcol_01M5HAD7BXTCYFCMEVQZ0E0AFN':['m','1615774925655-a0e97fc85c14','center','Bobinier / Maintenance','Outils isolés et pinces de précision pour le rebobinage des moteurs et la maintenance industrielle.','البوبيناج والصيانة','أدوات معزولة وكمّاشات دقيقة لإعادة لفّ المحرّكات والصيانة الصناعية.'],
    'pcol_01M5HBNDK869W67FW18KZT9Y0Z':['m','1728379891769-5429538b17fc','center','Artisan créateur','Tournevis de précision et petits outils pour les créations en bois, cuir et bijouterie.','الحرفي المبدع','مفكّات دقيقة وأدوات صغيرة لأعمال الخشب والجلد والمجوهرات.'],
    'pcol_01M5HBNY7J12KPN0ZT2537WXZZ':['m','1646082276009-bb35409086ed','center','Plâtrier','Cutters, scies et outils de coupe pour plaques de plâtre, faux plafonds et finitions.','عامل الجبس','قاطعات، مناشير وأدوات قصّ لألواح الجبس والأسقف المستعارة والتشطيب.'],
    'pcol_01M5HBGP8N19BYE6WND2JTSWGA':['m','1676210134188-4c05dd172f89','center','Plombier / Chauffagiste','Pinces multiprises, clés et outils de serrage pour les installations sanitaires et le chauffage.','السبّاك والتدفئة','كمّاشات قابلة للضبط، مفاتيح وأدوات شدّ لتركيبات السباكة والتدفئة.'],
    'pcol_01M5HACXSM9FQXFMNQYD7WG3YP':['m','1738162837672-de9d735a9b90','center','Tôlier','Pinces, cisailles et outils de frappe pour le travail de la tôle et la carrosserie.','السمكري','كمّاشات، مقصّات صفائح وأدوات طرق لأعمال الصفائح وهيكل السيارات.'],
    'pcol_01M8CP49T5E1EW2WEF3XSJ4MQP':['r','1771340012319-0b4fca008b54','center','Mécanique & Auto','Clés à filtre, outils de vidange et outillage d’atelier pour l’entretien et la réparation des véhicules.','الميكانيك والسيارات','مفاتيح الفلتر وأدوات تغيير الزيت وعدّة الورشة لصيانة السيارات وإصلاحها.'],
    'pcol_01M8CP4F2YHBWEWB3J3SHHW6DF':['r','1771340012319-0b4fca008b54','center','Outils de vidange','Des outils pour vidanger l’huile moteur proprement et rapidement.','أدوات تغيير الزيت','أدوات لتغيير زيت المحرك بسرعة ونظافة.'],
    'pcol_01M8CP45P298ZPCZM8S0GY73P0':['r','1771340012319-0b4fca008b54','center','Clés à filtre et à bougies','Des clés pour déposer et serrer filtres à huile et bougies sans abîmer les pièces.','مفاتيح الفلتر والشمعات','مفاتيح لفكّ فلاتر الزيت والشمعات وشدّها دون إتلاف القطع.'],
    'pcol_01M8CP4CK33C6FNTQCX31ARN4M':['r','1770763233593-74dfd0da7bf0','center','Outillage électroportatif','Visseuses et outils électriques pour travailler plus vite à l’atelier comme sur chantier.','أدوات كهربائية محمولة','مفكّات كهربائية وأدوات كهربائية للعمل بسرعة في الورشة وفي الورش.'],
    'pcol_01M8CP4S7PHSKT2BGGWJ1451ST':['r','1770763233593-74dfd0da7bf0','center','Visseuses et tournevis électriques','Visseuses et tournevis électriques pour visser et dévisser sans effort.','مفكّات براغي كهربائية','مفكّات براغي كهربائية للربط والفك دون جهد.'],
    'pcol_01M8CP47B1CMG7GNY4ZE1J9MEX':['r','1522322512347-a0e57fd1744c','center','Consommables, Accessoires & Pièces','Embouts, douilles à choc, consommables de soudure et accessoires pour vos outils.','مستلزمات وملحقات وقطع الغيار','لقم ورؤوس صدم ومستلزمات اللحام وملحقات لأدواتك.'],
    'pcol_01M8CP47RBMPZCAVH7R4NNZ735':['r','1522322512347-a0e57fd1744c','center','Embouts et douilles à choc','Embouts de vissage et douilles à choc pour visseuses et boulonneuses.','لقم ورؤوس صدم','لقم ربط ورؤوس صدم للمفكّات وآلات ربط البراغي.'],
    'pcol_01M8CP46W86HWK16F9MDVVBAK7':['r','1522322512347-a0e57fd1744c','center','Consommables de soudure','Les consommables pour vos travaux de soudure, à l’atelier et sur chantier.','مستلزمات اللحام','مستلزمات أشغال اللحام في الورشة وفي الورش.'],
    'pcol_01M8CP4PZ0MQGMFZ9KM3N7ARCS':['r','1672659605632-895c18f09563','center','Clés à cliquet','Clés à cliquet pour serrer et desserrer rapidement, même dans les endroits étroits.','مفاتيح السقاطة','مفاتيح سقاطة للشدّ والفكّ بسرعة حتى في الأماكن الضيّقة.'],
    'pcol_01M8P4ND0MBK388GYX8JJ5X5FK':['r','1771340012319-0b4fca008b54','center','Câbles de démarrage','Boosters de démarrage et câbles pour relancer une batterie à plat, au garage comme sur la route.','كوابل التشغيل','معزّزات تشغيل وكوابل لإعادة تشغيل البطارية الفارغة، في الورشة أو على الطريق.'],
    'pcol_01M8P4NDKH20W3VECTWV55YHYQ':['r','1522322512347-a0e57fd1744c','center','Disques, meules et abrasifs','Brosses métalliques, blocs de ponçage et abrasifs pour décaper, poncer et nettoyer les surfaces.','أقراص وأحجار وكاشطات','فرش معدنية وكتل صنفرة وكاشطات لإزالة الصدأ والطلاء وصنفرة الأسطح وتنظيفها.'],
    'pcol_01M8PA2S1TG07H03C326GGM0F0':['r','1621905251918-48416bd8575a','center','Électricité','Adaptateurs, prises et accessoires électriques pour la maison et l’atelier.','الكهرباء','محوّلات ومآخذ وملحقات كهربائية للمنزل والورشة.'],
    'pcol_01M8PA2RQM9GFJR3F3P8XHK757':['r','1764422743505-97c9ea0e43f2','center','Machines & Équipement lourd','Aspirateurs et machines d’atelier pour les gros travaux et le nettoyage du chantier.','الآلات والمعدات الثقيلة','مكانس كهربائية وآلات ورشة للأشغال الكبيرة وتنظيف الورش.'],
    'pcol_01M8P4NE666ZWNAZ5EY0R9TD3X':['r','1774365294150-5d6051b6c53a','center','Maison, Jardin & Saisons','Outils de jardin, rangement et petits équipements pour la maison et l’extérieur.','المنزل والحديقة والمواسم','أدوات الحديقة والترتيب وتجهيزات صغيرة للمنزل والفضاء الخارجي.'],
    'pcol_01M8P6BF2SXY9VYHJQJY0V7DDG':['r','1522322512347-a0e57fd1744c','center','Mandrins et adaptateurs','Adaptateurs hexagonaux, raccords rapides et accessoires pour équiper perceuses et visseuses.','ظروف ومحوّلات','محوّلات سداسية ووصلات سريعة وملحقات لتجهيز المثاقب والمفكات الكهربائية.'],
    'pcol_01M8P4NETKYZ0TB8SYVE5NSBNE':['r','1670645948769-aee9ff92d59f','center','Mesure et traçage','Balances et instruments de mesure pour peser, mesurer et tracer avec précision.','قياس وتخطيط','موازين وأدوات قياس للوزن والقياس والتخطيط بدقة.'],
    'pcol_01M8P6BF8YFEWZQW2MJKEPK2RK':['r','1774365294150-5d6051b6c53a','center','Outillage de jardin','Sécateurs et scies d’élagage pour tailler les arbres et entretenir le jardin.','أدوات البستنة','مقصّات ومناشير تقليم لتشذيب الأشجار والعناية بالحديقة.'],
    'pcol_01M8P4NH8MPF8HHRGS576JC9F5':['r','1676210134188-4c05dd172f89','center','Plomberie & Sanitaire','Clés et pinces serre-tube, coupe-tubes et joints pour installer et réparer la plomberie.','السباكة والصحي','مفاتيح وكماشات الأنابيب وقواطع الأنابيب والجوانات لتركيب السباكة وإصلاحها.'],
    'pcol_01M8P4NHX6V6MECN8E5ZPVRTF0':['r','1779791250933-a7f2d709ffc1','center','Protection & Sécurité (EPI)','Équipements de protection individuelle pour travailler en sécurité : pieds, oreilles et voies respiratoires.','الحماية والسلامة (معدات الوقاية)','معدات الحماية الفردية للعمل بأمان: حماية القدمين والأذنين والتنفس.'],
    'pcol_01M8P4NJCQESDSKX6WRVSFZ0KM':['r','1564226591723-659ff3852b2a','center','Quincaillerie & Fixation','Cadenas, verrous et quincaillerie pour sécuriser portes, portails et rangements.','الخردوات والتثبيت','أقفال ومزاليج وخردوات لتأمين الأبواب والبوابات وأماكن التخزين.'],
    'pcol_01M8P4NJXS74F9JCXQ75ZHR3X3':['r','1564226591723-659ff3852b2a','center','Serrures et verrous','Cadenas et verrous robustes pour sécuriser portes, portails et armoires.','أقفال ومزاليج','أقفال ومزاليج متينة لتأمين الأبواب والبوابات والخزائن.'],
    /* 2026-12-02: sections creees apres le 30/11 (controle mensuel: 9 sans banniere). Photo = celle du rayon (tableau S). */
    'pcol_01M8PT68GAER112115BEMA738T':['r','1770763233593-74dfd0da7bf0','center','Batteries et chargeurs','Batteries lithium-ion, batteries au plomb et chargeurs rapides pour vos outils sans fil et vos équipements.','بطاريات وشواحن','بطاريات ليثيوم ورصاص وشواحن سريعة لأدواتك اللاسلكية ومعداتك.'],
    'pcol_01M8PT691SRYBR1HFWY65090DT':['r','1770763233593-74dfd0da7bf0','center','Boulonneuses et clés à choc','Clés à chocs pneumatiques et boulonneuses sans fil pour serrer et desserrer les écrous les plus résistants.','آلات ربط البراغي','مفاتيح صدمية هوائية وآلات ربط لاسلكية لشدّ وفكّ أصعب الصواميل.'],
    'pcol_01M8PT6H6VJGSPW7N9VMADHS37':['r','1770763233593-74dfd0da7bf0','center','Perforateurs et marteaux piqueurs','Perforateurs et marteaux piqueurs pour percer et démolir le béton et la maçonnerie.','مثقّبات وهدّامات','مثقّبات ومطارق هدم لحفر الخرسانة والبناء وتكسيرها.'],
    'pcol_01M8PT6AJCWA34KJ8EDMP69598':['r','1771340012319-0b4fca008b54','center','Clés en croix et démonte-pneus','Clés en croix, démonte-pneus et démonte-obus pour changer une roue et entretenir les pneus.','مفاتيح صليبية وفكّ الإطارات','مفاتيح صليبية وأدوات فكّ الإطارات والصمامات لتغيير العجلة والعناية بالإطارات.'],
    'pcol_01M8PT6FXTNSDG8EJBYVY97HD3':['r','1771340012319-0b4fca008b54','center','Outils moteur et diagnostic','Testeurs, clés de pompe à injection et outils de démontage pour diagnostiquer et réparer le moteur.','أدوات المحرك والتشخيص','فاحصات ومفاتيح مضخة الحقن وأدوات فكّ لتشخيص المحرك وإصلاحه.'],
    'pcol_01M8PT6A1YJJ9R9BWN18EFEC03':['r','1670645948769-aee9ff92d59f','center','Cloueurs et agrafeuses manuels','Agrafeuses manuelles robustes pour fixer tissus, cartons, isolants et fines baguettes.','مسدسات المسامير والدبابيس','دبّاسات يدوية متينة لتثبيت القماش والكرتون والعوازل والقضبان الرفيعة.'],
    'pcol_01M8PT6DFS8K61EKJ57TD5GGKG':['r','1670645948769-aee9ff92d59f','center','Maçonnerie et carrelage','Coupe-verre, cales de nivellement et outils pour la pose de carrelage et les petits travaux de maçonnerie.','بناء وتبليط','قاطعات زجاج وأسافين تسوية وأدوات لتركيب البلاط وأشغال البناء الصغيرة.'],
    'pcol_01M8PT6FBVKCDY4FT26R7NVWTK':['r','1676210134188-4c05dd172f89','center','Outils de plomberie','Coupe-tubes pour cuivre et PVC et outils pour couper et préparer les tuyaux proprement.','أدوات السباكة','قواطع أنابيب للنحاس وPVC وأدوات لقطع الأنابيب وتجهيزها بإتقان.'],
    'pcol_01M8PT6GEQACMX6ME60XTMNQT1':['r','1562259949-e8e7689d7828','center','Peinture & Droguerie','Colles, adhésifs et produits de droguerie pour réparer, coller et finir vos travaux.','الدهان والمواد الكيميائية','غراء ولواصق ومواد كيميائية للإصلاح واللصق وتشطيب أشغالك.'],
    /* 2026-12-11: 8 sections sans banniere (outil gratuit du site). Textes = produits presents; noms AR = menu (32-zmar3). */
    'pcol_01M9GDYQ3RBDEQJX4VTPWTQ0X2':['r','1771340012319-0b4fca008b54','center','Arrache et extracteurs','Arrache-rotules et arrache-roulements pour déposer rotules, roulements et pièces serrées sans les abîmer.','نازعات ومستخرجات','نازعات المفاصل والمحامل لفكّ المفاصل الكروية والمحامل والقطع المشدودة دون إتلافها.'],
    'pcol_01M9GDYR7N6FS9V51AR1F43HG3':['r','1670645948769-aee9ff92d59f','center','Coffrets multi-outils','Coffrets et caisses à outils complets : douilles, clés, pinces et même perceuse, tout l’outillage réuni dans une seule mallette.','حقائب متعددة الأدوات','علب وصناديق أدوات كاملة: رؤوس ربط ومفاتيح وكمّاشات وحتى مثقاب، كل العدّة في حقيبة واحدة.'],
    'pcol_01M9GDYSD4T3950085P4W5KC9V':['r','1771340012319-0b4fca008b54','center','Crics et chandelles','Crics hydrauliques et électriques et coffrets de dépannage 12V pour soulever un véhicule et changer une roue en sécurité.','رافعات وحوامل','رافعات هيدروليكية وكهربائية وعلب إسعاف 12 فولت لرفع السيارة وتغيير العجلة بأمان.'],
    'pcol_01M9GDYSNS7MEGSH00WBCBX5Z8':['r','1774365294150-5d6051b6c53a','center','Cuisine et salle de bain','Balances de cuisine, ciseaux, aiguiseurs et clés multifonctions d’évier pour la cuisine et la salle de bain.','المطبخ والحمّام','موازين مطبخ ومقصّات ومسنّات سكاكين ومفاتيح متعددة الوظائف للمغاسل، للمطبخ والحمّام.'],
    'pcol_01M9GDYSXQT8RK39KFYGW8W9P9':['r','1621905251918-48416bd8575a','center','Fiches et multiprises','Adaptateurs de prise et adaptateurs secteur 220V pour brancher vos appareils en toute sécurité.','قوابس وموزّعات','محوّلات مآخذ ومحوّلات تيار 220 فولت لتوصيل أجهزتك بأمان.'],
    'pcol_01M9GDYT7788DKEA4077EVM8NM':['r','1522322512347-a0e57fd1744c','center','Forets, mèches et burins','Burins plats de mécanicien et burins SDS MAX pour marteau piqueur, pour tailler, décaper et démolir.','رؤوس حفر ومثاقب وأزاميل','أزاميل مسطّحة للميكانيكي وأزاميل SDS MAX لمطرقة الهدم، للنحت والتقشير والهدم.'],
    'pcol_01M9GDYWR6S4CRN6PHG1579FVB':['r','1779791250933-a7f2d709ffc1','center','Protection des pieds','Bottes de sécurité montantes à embout acier pour protéger vos pieds à l’atelier et sur le chantier.','حماية القدمين','أحذية سلامة عالية بمقدّمة فولاذية لحماية قدميك في الورشة وفي مواقع البناء.'],
    'pcol_01M9GDYY32JZ2FTHRJ7GRSSKK5':['r','1621905251918-48416bd8575a','center','Transformateurs et alimentations','Adaptateurs secteur AC/DC 220V vers 6V ou 12V, fiche 5,5 x 2,5 mm, pour alimenter vos petits appareils.','محوّلات ومزوّدات طاقة','محوّلات تيار AC/DC من 220 فولت إلى 6 أو 12 فولت بقابس 5.5 × 2.5 مم لتغذية أجهزتك الصغيرة.'],
    'pcol_01M9K2Q6YGPXAX6XZJ9H5GPSCS':['r','1621905251918-48416bd8575a','center','Accessoires de câblage','Connecteurs à visser et connecteurs rapides pour raccorder et isoler vos fils électriques, en lots de 100 pièces.','ملحقات التوصيل','موصلات لولبية وموصلات سريعة لربط الأسلاك الكهربائية وعزلها، في علب من 100 قطعة.'],
    'pcol_01M9K2Q83Z4HGACYKDYHM2C5XM':['r','1564226591723-659ff3852b2a','center','Cordes','Cordes torsadées en polypropylène, de plusieurs diamètres et longueurs, pour attacher, tirer et arrimer.','حبال','حبال مجدولة من البولي بروبيلين بأقطار وأطوال مختلفة للربط والشدّ والتثبيت.'],
    'pcol_01M9K7553DN34330S352AXPKFX':['r','1670645948769-aee9ff92d59f','center','Sculpture, gravure et cuir','Ciseaux à bois à lame tranchante pour la menuiserie et la sculpture, du dégrossissage à la finition.','نحت وحفر وجلد','أزاميل خشب بشفرة حادّة للنجارة والنحت، من التشكيل الأوّلي إلى التشطيب.'],
    'pcol_01M9Q9JMVW8JT2C5W7KJ3256FM':['r','1564226591723-659ff3852b2a','center','Poulies et accessoires de portail','Poulies doubles pour portails coulissants, en plusieurs diamètres, pour un portail qui glisse facilement sur son rail.','بكرات وملحقات البوابات','بكرات مزدوجة للبوابات المنزلقة بأقطار مختلفة، لبوابة تنزلق بسهولة على سكّتها.'],
    'pcol_01M9Q9JGMBXSXQTT47T47NPQZK':['r','1770763233593-74dfd0da7bf0','center','Débroussailleuses','Disques, têtes à fil et fils nylon pour débroussailleuse, pour couper les herbes hautes et les broussailles.','آلات قصّ الأعشاب','أقراص ورؤوس خيط وخيوط نايلون لآلات قصّ الأعشاب، لقصّ الأعشاب العالية والأحراش.'],
    'pcol_01M9Q9JDBPJZJ6XP4FHC0B46K0':['r','1774365294150-5d6051b6c53a','center','Arrosage','Enrouleurs, dévidoirs et tuyaux pour arroser le jardin et nettoyer les extérieurs.','الري','بكرات وخراطيم لسقي الحديقة وتنظيف الفضاءات الخارجية.'],
  };
  window.__zmbC=C; /* lu par zmy (fil d'Ariane) */
  /* rayons a venir: une photo par section du menu (index zmr), le nom vient de l'URL */
  var S=['1661447133325-a4a73386b9e4','1670645948769-aee9ff92d59f','1770763233593-74dfd0da7bf0','1764422743505-97c9ea0e43f2','1522322512347-a0e57fd1744c','1779791250933-a7f2d709ffc1','1621905251918-48416bd8575a','1676210134188-4c05dd172f89','1564226591723-659ff3852b2a','1771340012319-0b4fca008b54','1562259949-e8e7689d7828','1774365294150-5d6051b6c53a'];
  var WA='213556676694';
  var SOON=AR
    ? {k:'قسم قريباً :', d:'نحن نجهّز هذا القسم حالياً. إذا كنت تبحث عن منتج معيّن اطلبه منا على واتساب ونوفّره لك.', b:'💬 اطلب منتجاً عبر واتساب', t:'وفي انتظار ذلك، إليك أدواتنا المتوفرة :', w:'السلام عليكم ZED Mi Toolz، أبحث عن : '}
    : {k:'Rayon bientôt disponible :', d:'Nous préparons ce rayon. Vous cherchez un produit précis ? Demandez-le-nous sur WhatsApp, nous vous le trouvons.', b:'💬 Demander un produit sur WhatsApp', t:'En attendant, voici nos outils disponibles :', w:'Bonjour ZED Mi Toolz, je recherche : '};
  function esc(x){ return String(x).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }
  function photo(id,w){ return U+id+String.fromCharCode(63)+'auto=format&fit=crop&q=70&w='+w; }
  function cat(){ try{ return new URLSearchParams(location.search).get('category')||''; }catch(e){ return ''; } }
  function soonParams(){
    try{ var p=new URLSearchParams(location.search); var n=p.get('zmr'); if(n===null) return null;
      var i=parseInt(n,10); if(isNaN(i)||i<0||i>=S.length) i=0;
      var t=(p.get('t')||'').trim(); if(!t) return null;
      return {i:i, t:t}; }catch(e){ return null; }
  }
  var ban=null, desc=null, shown=null;
  // 2026-12-23 : la place de la banniere est gardee en CSS des le premier affichage (telephone, 23-zmb.css) ; on dit
  // tout de suite s'il n'y en aura pas (categorie sans banniere) ou si c'est une page « bientot », avant l'arrivee des produits.
  function etat(){ var de=document.documentElement, sp=soonParams();
    de.classList.toggle('zmb-soon-on', !!sp); de.classList.toggle('zmb-non', !sp && !C[cat()]); }
  try{ etat(); }catch(e){}
  function render(id,c){
    var K=AR?KA:KF, name=AR?c[5]:c[3], d=AR?c[6]:c[4];
    if(!ban){ ban=document.createElement('div'); ban.id='zmb'; if(AR) ban.className='rtl'; desc=document.createElement('p'); desc.id='zmb-d'; if(AR) desc.className='rtl'; }
    ban.setAttribute('aria-label', name);
    ban.innerHTML='<img alt="" src="'+photo(c[1],1400)+'" srcset="'+photo(c[1],800)+' 800w, '+photo(c[1],1400)+' 1400w" sizes="(max-width:920px) 100vw, 80vw" style="object-position:'+c[2]+'">'
      +'<div class="zb-edge"></div><div class="zb-pan"></div>'
      +'<div class="zb-tx"><div class="zb-k">'+esc(K[c[0]])+'</div><div class="zb-n">'+esc(name)+'</div></div>'
      +'<div class="zb-w">ZED Mi</div>';
    desc.textContent=d;
    desc.className=(AR?'rtl':'');
    shown=id;
  }
  function renderSoon(s){
    var ph=S[s.i];
    if(!ban){ ban=document.createElement('div'); ban.id='zmb'; if(AR) ban.className='rtl'; desc=document.createElement('p'); desc.id='zmb-d'; if(AR) desc.className='rtl'; }
    ban.setAttribute('aria-label', s.t);
    ban.innerHTML='<img alt="" src="'+photo(ph,1400)+'" srcset="'+photo(ph,800)+' 800w, '+photo(ph,1400)+' 1400w" sizes="(max-width:920px) 100vw, 80vw" style="object-position:center">'
      +'<div class="zb-edge"></div><div class="zb-pan"></div>'
      +'<div class="zb-tx"><div class="zb-n">'+esc(s.t)+'</div></div>'
      +'<div class="zb-w">ZED Mi</div>';
    desc.className='zmb-soon'+(AR?' rtl':'');
    desc.innerHTML='<span class="zs-d">'+esc(SOON.d)+'</span>'
      +'<a class="zs-b" target="_blank" rel="noopener" href="https://wa.me/'+WA+String.fromCharCode(63)+'text='+encodeURIComponent(SOON.w+s.t)+'">'+esc(SOON.b)+'</a>'
      ;
    shown='soon:'+s.i+':'+s.t;
  }
  var zmCaches=[];
  function zmShow(){ for(var i=0;i<zmCaches.length;i++){ try{ zmCaches[i].style.removeProperty('display'); }catch(e){} } zmCaches=[]; }
  function zmHide(box,h){
    zmShow();
    var k=box.children, i, el;
    for(i=0;i<k.length;i++){ el=k[i]; if(el===ban||el===desc||el===h) continue; el.style.setProperty('display','none','important'); zmCaches.push(el); }
    var w=box.parentElement, cl=w&&w.querySelector('.category-list');
    if(cl){ cl.style.setProperty('display','none','important'); zmCaches.push(cl); }
  }
  // filet de 23-zmb.css : si la liste des categories (telephone) n'est pas la 8 s apres l'en-tete de la liste, on rend sa place
  var t0Liste=0, finListe=0;
  function liste(){ if(finListe) return; var L='.block-product-list--with-categories ';
    if(document.querySelector(L+'.category-list__mobile')){ finListe=1; return; }
    if(!document.querySelector(L+'.product-list__header-item')) return;
    if(!t0Liste) t0Liste=Date.now();
    else if(Date.now()-t0Liste>8000){ finListe=1; document.documentElement.classList.add('zm-liste-fin'); } }
  function tick(){
    try{ etat(); liste(); }catch(e){}
    var box=document.querySelector('.block-product-list__content-container');
    var h=box && box.querySelector('.block-product-list__category');
    if(!box || !h){ return; }
    var sp=soonParams();
    if(sp){
      var key='soon:'+sp.i+':'+sp.t;
      if(shown!==key) renderSoon(sp);
      if(h.textContent!==sp.t) h.textContent=sp.t;
      place(box,h);
      zmHide(box,h);
      return;
    }
    zmShow();
    var id=cat(), c=C[id];
    /* titre: enlever le prefixe "Metier :", "Empreinte :" ... */
    var t=h.textContent;
    if(t.indexOf(':')>-1){ var clean = c ? (AR?c[5]:c[3]) : t.split(':').slice(1).join(':').trim(); if(clean && t!==clean) h.textContent=clean; }
    if(!c){ if(ban && ban.parentNode) ban.parentNode.removeChild(ban); if(desc && desc.parentNode) desc.parentNode.removeChild(desc); shown=null; return; }
    if(shown!==id) render(id,c);
    place(box,h);
  }
  function place(box,h){
    if(window.innerWidth<=920 && box.parentElement){
      /* telephone: le titre est cache et la recherche/tri passent avant -> banniere tout en haut */
      var w=box.parentElement;
      if(ban.parentNode!==w || w.firstElementChild!==ban) w.insertBefore(ban, w.firstElementChild);
      if(ban.nextElementSibling!==desc) w.insertBefore(desc, ban.nextSibling);
      return;
    }
    if(ban.parentNode!==box || ban.nextElementSibling!==h) box.insertBefore(ban,h);
    if(desc.parentNode!==box || h.nextElementSibling!==desc) box.insertBefore(desc,h.nextSibling);
  }
  function go(){ zmEvery(tick,600); }
  if(document.readyState==='complete') setTimeout(go,1000); else window.addEventListener('load',function(){ setTimeout(go,1000); });
})();
