# Mesure la vitesse du site publie dans un Chrome cache (memes conditions que vitesse_site.py de la chaine de
# production : telephone 412x823, reseau 4G faible, client sans cache) et dit EN PLUS d'ou viennent les sauts de page
# (layout-shift : elements deplaces) et les blocages (longtasks), et quels appels au catalogue partent.
# --local : la page charge dist/zm.js et dist/zm.css de CE dossier au lieu des fichiers jsDelivr publies
#           (interception Fetch) : on mesure une modification AVANT de la publier.
# Les Workers (001-zmdata telecharge le catalogue dans un Worker) sont suivis aussi : leurs telechargements comptent dans le
# poids et subissent le meme reseau lent (vitesse_site.py ne les voit pas : il ne s'attache pas aux Workers).
# --sans-code : la page charge un zm.js et un zm.css VIDES (comme si notre code n'existait pas) : ce qui reste est a Hostinger.
# N'ecrit rien dans la chaine de production. Usage : python -I mesure_locale.py [--local | --sans-code] [--pages accueil,section,produit]
#   [--page cle=/chemin ...] (autre page, a citer aussi dans --pages)
import argparse, base64, collections, importlib.util, json, sys, time
from pathlib import Path
sys.stdout.reconfigure(encoding='utf-8')
ICI = Path(__file__).resolve().parent
# vitesse_site.py appartient a la chaine de production (Bureau\zedmi-pipeline-images\scripts) : on s'en sert sans le modifier.
spec = importlib.util.spec_from_file_location('vs', Path.home() / 'Desktop' / 'zedmi-pipeline-images' / 'scripts' / 'vitesse_site.py')
vs = importlib.util.module_from_spec(spec); spec.loader.exec_module(vs)

OBSERVE2 = vs.OBSERVE + """
window.__v.shifts=[]; window.__v.lt=[];
const zmNom=n=>{ if(!n||!n.tagName) return String(n&&n.nodeName||'?'); let s=n.tagName.toLowerCase();
  if(n.id) s+='#'+n.id; if(typeof n.className==='string'&&n.className.trim()) s+='.'+n.className.trim().split(/\\s+/).slice(0,2).join('.');
  const p=n.parentElement; if(p) s=(p.id?'#'+p.id:(typeof p.className==='string'&&p.className.trim()?'.'+p.className.trim().split(/\\s+/)[0]:p.tagName.toLowerCase()))+' > '+s; return s.slice(0,110); };
o('layout-shift',e=>{ if(!e.hadRecentInput) __v.shifts.push({v:+e.value.toFixed(3), t:Math.round(e.startTime),
  src:(e.sources||[]).map(s=>zmNom(s.node)+' '+Math.round(s.previousRect.y)+'->'+Math.round(s.currentRect.y)+' h'+Math.round(s.currentRect.height))}); });
o('longtask',e=>{ __v.lt.push([Math.round(e.startTime), Math.round(e.duration)]); });"""

RESEAU = dict(offline=False, latency=562.5, downloadThroughput=1474.56 * 128, uploadThroughput=675 * 128)

def envoyer(o, methode, session=None, **p):
    # comme vs.Onglet.__call__, mais peut viser une session (Worker attache, mode « flatten »)
    o.n += 1; m = {"id": o.n, "method": methode, "params": p}
    if session: m["sessionId"] = session
    o.ws.send(json.dumps(m))
    while True:
        r = json.loads(o.ws.recv(timeout=20))
        if r.get("id") == o.n and r.get("sessionId") == session:
            return r.get("result", {})
        o.ev.append(r)

def mesurer(local, pages, vide=False):
    import subprocess, tempfile, urllib.request, shutil
    dossier = tempfile.mkdtemp(prefix='zedmi-mesure-')
    p = subprocess.Popen([vs.chrome(), '--headless=new', '--remote-debugging-port=0', f'--user-data-dir={dossier}', '--no-first-run',
                          '--disable-extensions', '--mute-audio', '--disable-background-networking', 'about:blank'],
                         stderr=subprocess.DEVNULL, creationflags=subprocess.CREATE_NO_WINDOW)
    try:
        f, fin = Path(dossier) / 'DevToolsActivePort', time.time() + 30
        while not (f.exists() and f.read_text().strip()):
            if time.time() > fin: raise RuntimeError('Chrome ne demarre pas')
            time.sleep(0.2)
        port = f.read_text().split()[0]
        onglets = json.load(urllib.request.urlopen(f'http://127.0.0.1:{port}/json', timeout=10))
        o = vs.Onglet(next(x for x in onglets if x['type'] == 'page')['webSocketDebuggerUrl'])
        for m in ('Page.enable', 'Network.enable', 'Runtime.enable'): o(m)
        version = o('Browser.getVersion')['product'].split('/')[-1].split('.')[0]
        o('Emulation.setDeviceMetricsOverride', width=412, height=823, deviceScaleFactor=1.75, mobile=True)
        o('Emulation.setTouchEmulationEnabled', enabled=True)
        o('Network.setUserAgentOverride', userAgent='Mozilla/5.0 (Linux; Android 11; moto g power (2022)) AppleWebKit/537.36 '
          f'(KHTML, like Gecko) Chrome/{version}.0.0.0 Mobile Safari/537.36')
        o('Network.emulateNetworkConditions', **RESEAU)
        o('Target.setAutoAttach', autoAttach=True, waitForDebuggerOnStart=True, flatten=True)
        o('Network.setBlockedURLs', urls=vs.COMPTEURS)
        o('Page.addScriptToEvaluateOnNewDocument', source=OBSERVE2)
        if local:
            o('Fetch.enable', patterns=[{'urlPattern': '*cdn.jsdelivr.net/gh/khaledzemmour46-hue/zedmi-site@*/dist/zm.*', 'requestStage': 'Request'}])
        res = {}
        for cle, nom, chemin in vs.PAGES:
            if cle not in pages: continue
            url = vs.SITE + chemin
            o('Network.clearBrowserCache'); o('Storage.clearDataForOrigin', origin=vs.SITE, storageTypes='all'); o.ev.clear()
            debut = dernier = time.time(); o('Page.navigate', url=url); charge = False; vus = 0
            while time.time() - debut < vs.LIMITE and not (charge and time.time() - dernier > 2.5):
                try: o.ev.append(json.loads(o.ws.recv(timeout=0.5)))
                except TimeoutError: pass
                while vus < len(o.ev):
                    e = o.ev[vus]; vus += 1
                    m = e.get('method')
                    charge |= m == 'Page.loadEventFired' and not e.get('sessionId')
                    if m in ('Network.requestWillBeSent', 'Network.dataReceived', 'Network.loadingFinished'): dernier = time.time()
                    if m == 'Target.attachedToTarget':
                        sid = e['params']['sessionId']
                        try:
                            if e['params']['targetInfo']['type'] == 'worker':
                                envoyer(o, 'Network.enable', sid); envoyer(o, 'Network.emulateNetworkConditions', sid, **RESEAU)
                            envoyer(o, 'Runtime.runIfWaitingForDebugger', sid)
                        except Exception: pass
                    if m == 'Fetch.requestPaused':
                        q = e['params']; u = q['request']['url']
                        fichier = ICI / 'dist' / ('zm.css' if u.endswith('.css') else 'zm.js')
                        corps = b'' if vide else fichier.read_bytes()
                        o('Fetch.fulfillRequest', requestId=q['requestId'], responseCode=200,
                          responseHeaders=[{'name': 'Content-Type', 'value': 'text/css' if u.endswith('.css') else 'application/javascript'},
                                           {'name': 'Access-Control-Allow-Origin', 'value': '*'}],
                          body=base64.b64encode(corps).decode())
            v = json.loads(o('Runtime.evaluate', returnByValue=True, expression='JSON.stringify(__v)')['result']['value'])
            etat = o('Runtime.evaluate', returnByValue=True, expression="JSON.stringify({src:window.__zmCatSrc||null, t:Math.round(window.__zmCatT||0),"
                     " rows:window.__zmrowState||null, differees:window.__zmimgN||0, jsdelivr:(window.__zmImgOk||0)})")['result']['value']
            rep, taille, debuts = {}, collections.Counter(), {}
            for e in o.ev:
                q, m = e.get('params', {}), e.get('method')
                if 'requestId' not in q: continue
                rid = (e.get('sessionId'), q['requestId'])
                if m == 'Network.requestWillBeSent': debuts[rid] = q['timestamp']
                if m == 'Network.responseReceived': rep[rid] = (q['type'], q['response']['url'])
                elif m == 'Network.dataReceived': taille[rid] += q['encodedDataLength']
                elif m == 'Network.loadingFinished': taille[rid] = max(taille[rid], q['encodedDataLength'])
            t0 = min([t for (sid, _), t in debuts.items() if not sid] or [0])
            cat = sorted([(round((debuts.get(i, t0) - t0) * 1000), taille[i], u.split('/store/')[-1][-60:]) for i, (t, u) in rep.items() if 'api-ecommerce' in u])
            poids = collections.Counter()
            for i, (t, u) in rep.items(): poids[vs.genre(t, u)] += taille[i]
            lourds = sorted([(taille[i], round((debuts.get(i, t0) - t0) * 1000), u[:150]) for i, (t, u) in rep.items() if t == 'Image'], reverse=True)[:15]
            res[cle] = {'lcp': round(v['lcp']), 'cls': round(v['cls'], 3), 'tbt': round(v['tbt']), 'poids': sum(poids.values()), 'genres': dict(poids),
                        'images_lourdes': lourds, 'images_n': sum(1 for t, u in rep.values() if t == 'Image'), 'etat': json.loads(etat or 'null'),
                        'scripts': sorted([(taille[i], round((debuts.get(i, t0) - t0) * 1000), u[:110]) for i, (t, u) in rep.items() if t == 'Script'], reverse=True)[:6],
                        'element': v.get('el', '')[:120], 'catalogue': cat, 'shifts': sorted(v['shifts'], key=lambda s: -s['v'])[:8],
                        'longtasks': sorted(v['lt'], key=lambda x: -x[1])[:8]}
        o('Browser.close'); return res
    finally:
        try: p.wait(8)
        except Exception: p.kill()
        shutil.rmtree(dossier, ignore_errors=True)

if __name__ == '__main__':
    a = argparse.ArgumentParser(); a.add_argument('--local', action='store_true'); a.add_argument('--sans-code', action='store_true')
    a.add_argument('--pages', default='accueil,section,produit')
    a.add_argument('--page', action='append', default=[], metavar='CLE=/chemin', help="page en plus de celles de vitesse_site.py")
    a.add_argument('--json'); args = a.parse_args()
    for x in args.page:   # ex. --page filtre=/tournevis?category=pcol_... --pages filtre
        cle, chemin = x.split('=', 1); vs.PAGES.append((cle, cle, chemin))
    r = mesurer(args.local or args.sans_code, args.pages.split(','), vide=args.sans_code)
    for cle, x in r.items():
        print(f"== {cle}: LCP {x['lcp']/1000:.1f} s | CLS {x['cls']} | TBT {x['tbt']} ms | {x['poids']/1e6:.2f} Mo {x['genres']}")
        print('   LCP element:', x['element'])
        print('   catalogue (ms, octets, url):', len(x['catalogue']), 'appels,', sum(c[1] for c in x['catalogue']) // 1000, 'Ko')
        for c in x['catalogue'][:12]: print('     ', c)
        print('   sauts:'); [print('     ', s) for s in x['shifts']]
        print('   blocages (debut, duree ms):', x['longtasks'])
        print('   etat:', json.dumps(x['etat'], ensure_ascii=False)[:400])
        print('   scripts les plus lourds:', x['scripts'])
        print('   images:', x['images_n'], '| plus lourdes (octets, debut ms, url):')
        for im in x['images_lourdes'][:10]: print('     ', im)
    if args.json: Path(args.json).write_text(json.dumps(r, ensure_ascii=False, indent=1), encoding='utf-8')
