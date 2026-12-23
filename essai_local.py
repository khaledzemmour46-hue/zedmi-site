# Essai fonctionnel AVANT publication : ouvre les pages du site publie dans un Chrome cache, avec dist/zm.js et
# dist/zm.css de CE dossier a la place des fichiers jsDelivr (comme mesure_locale.py --local), sans ralentir le reseau,
# en telephone et en ordinateur. Attend le catalogue partage (001-zmdata), verifie que chaque bloc a fait son travail
# et enregistre une capture d'ecran par page (dossier donne par --captures). N'ecrit rien sur le site.
# Usage : python -I essai_local.py --captures <dossier>
import argparse, base64, json, sys, time
from pathlib import Path
sys.stdout.reconfigure(encoding='utf-8')
import importlib.util
ICI = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location('ml', ICI / 'mesure_locale.py'); ml = importlib.util.module_from_spec(spec); spec.loader.exec_module(ml)
vs = ml.vs

CONTROLE = r"""(function(){
  function docs(){ var r=[]; [].forEach.call(document.querySelectorAll('iframe'),function(f){ try{ if(f.contentDocument) r.push(f.contentDocument); }catch(e){} }); return r; }
  var D=docs(), q=function(s){ return document.querySelectorAll(s).length; }, qi=function(s){ var n=0; D.forEach(function(d){ n+=d.querySelectorAll(s).length; }); return n; };
  var z=document.getElementById('zmp'), bc=document.querySelector('.zmy-bc'), zd=document.getElementById('zmb-d');
  var pane=z && z.querySelector('.zp-pane'), st=window.__zmrowState;
  return JSON.stringify({
    catalogue: window.__zmCatSrc||null, arrivee_ms: Math.round(window.__zmCatT||0),
    rangees_ok: st ? Object.keys(st.rows).filter(function(k){ return /^ok/.test(st.rows[k]); }).length : null,
    cartes_boutique: qi('.product-card[data-zmrow]'), photos_main: st ? st.mains : null,
    images_legeres: window.__zmImgOk||0, images_legeres_affichees: qi('img[src*="/img/r/"]'), images_postimg_affichees: qi('img[src*="postimg.cc"],img[src*="ibb.co"]'),
    hero_cartes: q('#zmh .zh2-card.ok'), css_bandeau_dans_embed: qi('style#zmy-tb'), css_cartes_dans_embed: qi('style#zmy-zt'),
    css_mise_a_la_creation: qi('style[data-zm="creation"]'), embeds_retouches: window.__zmyCree||0,
    embeds_haut: (function(){ var r=[]; [].forEach.call(document.querySelectorAll('iframe'),function(f){ try{ var d=f.contentDocument; if(!d) return;
      var k=d.querySelector('.top-bar')?'bandeau':d.querySelector('.zmt')?'cartes':''; if(k) r.push(k+' '+Math.round(f.getBoundingClientRect().height)+'px'+(d.querySelector('style[data-zm="creation"]')?' (creation)':'')); }catch(e){} }); return r; })(),
    banniere: !!document.getElementById('zmb'), banniere_desc_h: zd ? Math.round(zd.getBoundingClientRect().height) : null,
    classes_html: document.documentElement.className.split(' ').filter(function(c){ return /^zmb/.test(c); }),
    reserve_banniere: (function(){ var w=document.querySelector('.block-product-list__wrapper--full-width'); if(!w) return null; var b=getComputedStyle(w,'::before');
      return (b.content==='none'||b.display==='none') ? 'aucune' : b.height; })(),
    filtres_total: q('.zmf-wrap a'), filtres_caches: q('.zmf-wrap a[data-zmc="off"]'), filtres_marques: q('.zmf-wrap a[data-zmc="up"],.zmf-wrap a[data-zmc="kid"]'),
    fiche_zmp: !!z, fiche_description_car: pane ? pane.textContent.trim().length : null, similaires: z ? z.querySelectorAll('.zp-track a, .zp-card').length : null,
    fil_ariane: bc ? bc.textContent.replace(/\s+/g,' ').slice(0,90) : null,
    liens_menu_categorie: qi('a[href*="category="]'),
    erreurs_zm: (window.__zmErr||[]).slice(0,5)
  });
})()"""

ATTENTE = r"""(function(){ var p=location.pathname.replace(/\/+$/,'');
  if(!window.__zmCatSrc) return false;
  if(document.querySelector('.block-product-wrapper') && !document.getElementById('zmp')) return false;
  if((p===''||p==='/ar') && !(window.__zmrowState && Object.keys(window.__zmrowState.rows).length)) return false;
  return true; })()"""

PAGES = [('accueil', '/'), ('accueil-ar', '/ar'), ('section', '/tournevis?category=pcol_01M5ATEF311YVS30BV6Q6Y121E'),
         ('filtre', '/tournevis?category=pcol_01M5HB416ZEA9RANQDANDA785P'), ('produit', '/tournevis-torx-t30-toptul'),
         ('section-ar', '/ar/tournevis?category=pcol_01M5ATEF311YVS30BV6Q6Y121E')]

PUBLIE = False   # --publie : le site tel qu'il est en ligne (sans remplacer zm.js / zm.css), pour comparer

def essayer(captures, ecrans):
    import subprocess, tempfile, urllib.request, shutil
    dossier = tempfile.mkdtemp(prefix='zedmi-essai-')
    p = subprocess.Popen([vs.chrome(), '--headless=new', '--remote-debugging-port=0', f'--user-data-dir={dossier}', '--no-first-run',
                          '--disable-extensions', '--mute-audio', '--disable-background-networking', 'about:blank'],
                         stderr=subprocess.DEVNULL, creationflags=subprocess.CREATE_NO_WINDOW)
    res = {}
    try:
        f, fin = Path(dossier) / 'DevToolsActivePort', time.time() + 30
        while not (f.exists() and f.read_text().strip()):
            if time.time() > fin: raise RuntimeError('Chrome ne demarre pas')
            time.sleep(0.2)
        port = f.read_text().split()[0]
        onglets = json.load(urllib.request.urlopen(f'http://127.0.0.1:{port}/json', timeout=10))
        o = vs.Onglet(next(x for x in onglets if x['type'] == 'page')['webSocketDebuggerUrl'])
        for m in ('Page.enable', 'Network.enable', 'Runtime.enable'): o(m)
        o('Network.setBlockedURLs', urls=vs.COMPTEURS)
        o('Page.addScriptToEvaluateOnNewDocument', source="window.__zmErr=[];(function(w){var c=w.console&&w.console.warn;"
          "if(c) w.console.warn=function(){ try{ var s=[].join.call(arguments,' '); if(/zm bundle/.test(s)) w.__zmErr.push(s.slice(0,160)); }catch(e){} return c.apply(this,arguments); };"
          "w.addEventListener('error',function(e){ w.__zmErr.push(String(e.message).slice(0,160)); });})(window);")
        if not PUBLIE: o('Fetch.enable', patterns=[{'urlPattern': '*cdn.jsdelivr.net/gh/khaledzemmour46-hue/zedmi-site@*/dist/zm.*', 'requestStage': 'Request'}])
        for ecran, (lw, lh, mobile) in ecrans.items():
            o('Emulation.setDeviceMetricsOverride', width=lw, height=lh, deviceScaleFactor=1, mobile=mobile)
            o('Emulation.setTouchEmulationEnabled', enabled=mobile)
            for cle, chemin in PAGES:
                o('Network.clearBrowserCache'); o('Storage.clearDataForOrigin', origin=vs.SITE, storageTypes='all'); o.ev.clear()
                o('Page.navigate', url=vs.SITE + chemin); debut = time.time(); pret = False; vus = 0
                while time.time() - debut < 45:
                    try: o.ev.append(json.loads(o.ws.recv(timeout=0.5)))
                    except TimeoutError: pass
                    while vus < len(o.ev):
                        e = o.ev[vus]; vus += 1
                        if e.get('method') == 'Fetch.requestPaused':
                            q = e['params']; u = q['request']['url']
                            fichier = ICI / 'dist' / ('zm.css' if u.endswith('.css') else 'zm.js')
                            o('Fetch.fulfillRequest', requestId=q['requestId'], responseCode=200,
                              responseHeaders=[{'name': 'Content-Type', 'value': 'text/css' if u.endswith('.css') else 'application/javascript'},
                                               {'name': 'Access-Control-Allow-Origin', 'value': '*'}],
                              body=base64.b64encode(fichier.read_bytes()).decode())
                    if time.time() - debut > 6:
                        try: pret = o('Runtime.evaluate', returnByValue=True, expression=ATTENTE)['result'].get('value')
                        except Exception: pret = False
                        if pret: break
                time.sleep(3)
                r = json.loads(o('Runtime.evaluate', returnByValue=True, expression=CONTROLE)['result']['value'])
                r['pret'] = bool(pret); r['secondes'] = round(time.time() - debut, 1)
                res[f'{ecran}/{cle}'] = r
                if captures:
                    haut = o('Runtime.evaluate', returnByValue=True, expression='document.documentElement.scrollHeight')['result'].get('value') or lh
                    img = o('Page.captureScreenshot', format='jpeg', quality=60, captureBeyondViewport=True,
                            clip={'x': 0, 'y': 0, 'width': lw, 'height': min(haut, 2600), 'scale': 1})['data']
                    (Path(captures) / f'{ecran}-{cle}.jpg').write_bytes(base64.b64decode(img))
        o('Browser.close')
    finally:
        try: p.wait(8)
        except Exception: p.kill()
        shutil.rmtree(dossier, ignore_errors=True)
    return res

if __name__ == '__main__':
    a = argparse.ArgumentParser(); a.add_argument('--captures'); a.add_argument('--ecrans', default='telephone,ordinateur')
    a.add_argument('--pages', help='cles separees par des virgules (defaut : toutes)'); a.add_argument('--publie', action='store_true')
    args = a.parse_args(); PUBLIE = args.publie
    if args.pages: PAGES = [x for x in PAGES if x[0] in args.pages.split(',')]
    E = {'telephone': (412, 823, True), 'ordinateur': (1366, 800, False)}
    if args.captures: Path(args.captures).mkdir(parents=True, exist_ok=True)
    r = essayer(args.captures, {k: E[k] for k in args.ecrans.split(',')})
    for k, v in r.items():
        utiles = {a: b for a, b in v.items() if b not in (None, 0, False, [], '')}
        print('==', k, json.dumps(utiles, ensure_ascii=False))
