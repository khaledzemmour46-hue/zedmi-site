# Verifie que src/ correspond exactement au Custom code publie sur zedmitoolz-dz.com.
# Usage : python -I verifier_live.py      (telecharge la page d'accueil publiee)
# Ecrit custom-code-live.html (copie exacte du Custom code en ligne) puis compare chaque bloc <script>/<style>
# avec le fichier src/ correspondant, dans l'ordre ou ils sont colles en ligne (voir ORDRE_LIVE).
import re, sys, os, json, html, random, difflib, urllib.request
sys.stdout.reconfigure(encoding='utf-8')
HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, 'src')

url = 'https://zedmitoolz-dz.com/?zmv=%d' % random.randint(1, 10**9)
req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (site check)'})
page = urllib.request.urlopen(req, timeout=60).read().decode('utf-8')
m = re.search(r'<astro-island[^>]*component-url="[^"]*ClientHead[^"]*"[^>]*\sprops="([^"]*)"', page)
if not m: sys.exit('ClientHead introuvable : la structure Hostinger a change')
live = json.loads(html.unescape(m.group(1)))['site-meta'][1]['customMeta'][1]
open(os.path.join(HERE, 'custom-code-live.html'), 'w', encoding='utf-8', newline='\n').write(live)
print('Custom code en ligne :', len(live), 'caracteres')

# Ordre en ligne : 000-early en tete, blocs 01..33, puis section zmy (ordonnanceur + zmy), zmimg, 99-early-end en fin.
anciens = sorted(f for f in os.listdir(SRC) if re.match(r'(0[1-9]|[12]\d|3[0-3])-', f))
ORDRE_LIVE = ['000-early.js'] + anciens + ['00-scheduler.js', '34-zmy.css', '34-zmy.js', '35-zmimg.js', '99-early-end.js']

pat = re.compile(r'<!--([\s\S]*?)-->|<(script|style)\b([^>]*)>([\s\S]*?)</\2>', re.I)
blocs = [(x.group(2).lower(), x.group(4)) for x in pat.finditer(live) if x.group(1) is None]
def corps(f):
    t = open(os.path.join(SRC, f), encoding='utf-8').read()
    if re.match(r'(//|/\*) source: Custom code Hostinger', t): t = t.split('\n', 1)[1]
    return t.strip('\n')
print('blocs en ligne :', len(blocs), '/ attendus :', len(ORDRE_LIVE))
ecarts = 0
for f, (k, b) in zip(ORDRE_LIVE, blocs):
    e, l = corps(f), b.strip('\n')
    if e != l or k != ('style' if f.endswith('.css') else 'script'):
        ecarts += 1; print('ECART', f)
        for ligne in list(difflib.unified_diff(e.split('\n'), l.split('\n'), 'src', 'en ligne', n=0, lineterm=''))[:10]: print('   ', ligne[:200])
if len(blocs) != len(ORDRE_LIVE): ecarts += 1; print('ECART nombre de blocs (bloc ajoute ou retire en ligne ?)')
print('OK : src/ = Custom code en ligne' if not ecarts else '%d ecart(s)' % ecarts)
