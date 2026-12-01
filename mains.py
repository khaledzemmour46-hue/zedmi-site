# Liste des produits de la boutique dont la photo principale montre la main (rendu Gemini de la chaine de production :
# main gantee qui tient le produit devant le mur ZED Mi). 36-zmrow les met en premier dans les rangees de l'accueil.
# Source : Desktop\zedmi-pipeline-images\manifest.csv — statut=publie, ligne de la photo principale (photo_de vide),
# traitement different de « local » (« local » = Sans Gemini : photo du fournisseur, sans main).
# Correspondance avec la boutique : titre exact (titre_fr), sinon reference (sku_final).
# Usage : python -I mains.py   -> ecrit src/36-zmrow-mains.js ; puis build.py, commit + push, custom_code.py.
# A relancer apres chaque publication de la chaine de production.
import csv, json, os, sys, urllib.request
sys.stdout.reconfigure(encoding='utf-8')
HERE = os.path.dirname(os.path.abspath(__file__))
MANIFEST = r'C:\Users\PCSTAR\Desktop\zedmi-pipeline-images\manifest.csv'
API = 'https://api-ecommerce.hostinger.com/store/scha_01M3931K9MMVP784KCNSDE98X3/products?offset=%d&limit=500&exclude_types=subscription'

def get(off):
    req = urllib.request.Request(API % off, headers={'User-Agent': 'Mozilla/5.0 (site check)'})
    return json.loads(urllib.request.urlopen(req, timeout=60).read())

j = get(0); prods = j['products']
while len(prods) < j.get('count', len(prods)) and j['products']:
    j = get(len(prods)); prods += j['products']
par_titre = {p['title']: p['id'] for p in prods}
par_sku = {v['sku']: p['id'] for p in prods for v in (p.get('variants') or []) if v.get('sku')}

lignes = [x for x in csv.DictReader(open(MANIFEST, encoding='utf-8-sig'))
          if x.get('statut') == 'publie' and not x.get('photo_de')]
mains, sans_main, introuvables = set(), 0, []
for x in lignes:
    pid = par_titre.get(x.get('titre_fr')) or par_sku.get(x.get('sku_final'))
    if not pid: introuvables.append(x.get('titre_fr') or x.get('fichier')); continue
    if x.get('traitement') == 'local': sans_main += 1
    else: mains.add(pid)

ids = sorted(mains)
js = ('// 36-zmrow-mains : produits dont la photo principale montre la main (genere par mains.py, ne pas modifier a la main).\n'
      '// %d produits a la main, %d sans main (Sans Gemini), sur %d produits de la boutique.\n'
      '(function(){ var M=window.__zmMains={}; %s.forEach(function(id){ M[id]=1; }); })();\n'
      % (len(ids), sans_main, len(prods), json.dumps(ids)))
open(os.path.join(HERE, 'src', '36-zmrow-mains.js'), 'w', encoding='utf-8', newline='\n').write(js)
print('produits a la main :', len(ids), '| sans main :', sans_main, '| boutique :', len(prods))
if introuvables: print('publies mais introuvables dans la boutique :', len(introuvables), introuvables[:5])
