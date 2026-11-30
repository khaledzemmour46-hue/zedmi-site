# Verifie que le site publie zedmitoolz-dz.com execute bien le code de ce depot.
# Usage : python -I verifier_live.py
# 1. Lit le Custom code publie (props ClientHead de la page d'accueil) et l'enregistre dans custom-code-live.html.
# 2. Mode jsDelivr (depuis le 2026-11-30) : trouve le commit dans l'URL, compare dist/ de ce commit avec les fichiers
#    servis par jsDelivr, et signale si HEAD contient des changements de dist/ pas encore publies.
# 3. Mode « code colle » (ancien) : compare chaque bloc <script>/<style> avec src/.
import re, sys, os, json, html, random, difflib, hashlib, subprocess, urllib.request
sys.stdout.reconfigure(encoding='utf-8')
HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, 'src')

def get(url):
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (site check)'})
    return urllib.request.urlopen(req, timeout=60).read()

page = get('https://zedmitoolz-dz.com/?zmv=%d' % random.randint(1, 10**9)).decode('utf-8')
m = re.search(r'<astro-island[^>]*component-url="[^"]*ClientHead[^"]*"[^>]*\sprops="([^"]*)"', page)
if not m: sys.exit('ClientHead introuvable : la structure Hostinger a change')
live = json.loads(html.unescape(m.group(1)))['site-meta'][1]['customMeta'][1]
open(os.path.join(HERE, 'custom-code-live.html'), 'w', encoding='utf-8', newline='\n').write(live)
print('Custom code en ligne :', len(live), 'caracteres ; page d\'accueil :', len(page), 'caracteres')

shas = set(re.findall(r'zedmi-site@([0-9a-f]{7,40})/dist/zm\.(?:js|css)', live))
if shas:
    if len(shas) != 1: sys.exit('ECART : le Custom code cite plusieurs commits %s' % sorted(shas))
    sha = shas.pop(); ecarts = 0
    print('Mode jsDelivr, commit', sha[:7])
    for f in ('zm.js', 'zm.css'):
        try: au_commit = subprocess.check_output(['git', 'show', '%s:dist/%s' % (sha, f)], cwd=HERE)
        except subprocess.CalledProcessError: print('ECART : commit %s introuvable localement (git fetch ?)' % sha[:7]); ecarts += 1; continue
        cdn = get('https://cdn.jsdelivr.net/gh/khaledzemmour46-hue/zedmi-site@%s/dist/%s' % (sha, f))
        h1, h2 = hashlib.sha256(au_commit).hexdigest()[:12], hashlib.sha256(cdn).hexdigest()[:12]
        print('  %-7s commit %s  jsDelivr %s  %s' % (f, h1, h2, 'OK' if h1 == h2 else 'ECART')); ecarts += h1 != h2
    diff = subprocess.run(['git', 'diff', '--stat', sha, '--', 'dist'], cwd=HERE, capture_output=True, text=True).stdout.strip()
    if diff: print('A PUBLIER : dist/ local differe du commit en ligne (commit + push, puis python -I custom_code.py) :\n' + diff)
    print('OK : le site execute dist/ du commit %s' % sha[:7] if not ecarts else '%d ecart(s)' % ecarts)
    sys.exit(0)

# Ancien mode : code colle dans le Custom code. Ordre en ligne : 000-early, blocs 01..33, section zmy
# (00-scheduler + zmy), 35-zmimg, 99-early-end.
anciens = sorted(f for f in os.listdir(SRC) if re.match(r'(0[1-9]|[12]\d|3[0-3])-', f))
ORDRE_LIVE = ['000-early.js'] + anciens + ['00-scheduler.js', '34-zmy.css', '34-zmy.js', '35-zmimg.js', '99-early-end.js']
pat = re.compile(r'<!--([\s\S]*?)-->|<(script|style)\b([^>]*)>([\s\S]*?)</\2>', re.I)
blocs = [(x.group(2).lower(), x.group(4)) for x in pat.finditer(live) if x.group(1) is None]
def corps(f):
    t = open(os.path.join(SRC, f), encoding='utf-8').read()
    if re.match(r'(//|/\*) source: Custom code Hostinger', t): t = t.split('\n', 1)[1]
    return t.strip('\n')
print('Mode code colle : blocs en ligne', len(blocs), '/ attendus', len(ORDRE_LIVE))
ecarts = 0
for f, (k, b) in zip(ORDRE_LIVE, blocs):
    e, l = corps(f), b.strip('\n')
    if e != l or k != ('style' if f.endswith('.css') else 'script'):
        ecarts += 1; print('ECART', f)
        for ligne in list(difflib.unified_diff(e.split('\n'), l.split('\n'), 'src', 'en ligne', n=0, lineterm=''))[:10]: print('   ', ligne[:200])
if len(blocs) != len(ORDRE_LIVE): ecarts += 1; print('ECART nombre de blocs')
print('OK : src/ = Custom code en ligne' if not ecarts else '%d ecart(s)' % ecarts)
