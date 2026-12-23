# Copies legeres des images des rangees de l'accueil (2026-12-23, demande du proprietaire via la session Methodologie :
# « صور postimg بالحجم الكامل في الواجهة »). Les rangees (embeds Hostinger) affichent des images postimg / ibb en taille
# d'origine (jusqu'a 740 Ko pour une vignette de 110 px). Ce script :
#   1. lit les pages d'accueil publiees (FR et AR) et y trouve les images postimg / ibb ;
#   2. telecharge celles qui n'ont pas encore de copie, et les enregistre en WebP de 360 px au plus dans img/r/<id>.webp ;
#   3. avec --liste <commit> : ecrit src/35-zmimg-liste.js (adresse jsDelivr des copies + liste des id) pour 35-zmimg.
# Les originaux ne sont pas touches (ils restent sur postimg / ibb) : si une copie manque ou ne charge pas, la page
# reprend l'image d'origine. Une image ajoutee plus tard dans une rangee garde l'original jusqu'au prochain passage.
# Usage : python -I images_rangees.py            (copies -> puis commit + push de img/)
#         python -I images_rangees.py --liste <commit des copies>   (puis build.py, commit + push du code)
import argparse, io, os, re, sys, tempfile, time, urllib.parse, urllib.request
from pathlib import Path
sys.stdout.reconfigure(encoding='utf-8')
ICI = Path(__file__).resolve().parent
DOSSIER = ICI / 'img' / 'r'
SITE = 'https://zedmitoolz-dz.com'
COTE, QUALITE = 360, 76
RE_IMG = re.compile(r'https?://i\.(?:postimg\.cc|ibb\.co)/([A-Za-z0-9]+)/[^"\'\s<>\\]*?\.(?:jpe?g|png|webp|avif|gif)', re.I)
AGENT = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) ZedMiToolz-images-rangees'}

def lire(url, essais=3):
    for k in range(essais):
        try:
            sur = urllib.parse.quote(url, safe=':/?&=%#()+,;@!$*~\'')     # noms de fichiers avec accents / signes
            with urllib.request.urlopen(urllib.request.Request(sur, headers=AGENT), timeout=60) as r:
                return r.read()
        except Exception as e:
            if k == essais - 1: raise
            time.sleep(2 + 3 * k)

def images_publiees():
    vus = {}
    for chemin in ('/', '/ar'):
        html = lire(SITE + chemin).decode('utf-8', 'replace').replace('\\/', '/').replace('\\u002F', '/').replace('\\u002f', '/')
        for m in RE_IMG.finditer(html):
            vus.setdefault(m.group(1), m.group(0))
    return vus

def copier(ids):
    from PIL import Image, ImageOps
    DOSSIER.mkdir(parents=True, exist_ok=True)
    avant = apres = 0; faits = 0; echecs = []
    with tempfile.TemporaryDirectory(prefix='zedmi-rangees-') as tmp:      # telechargements a part (donnees externes)
        for n, (i, url) in enumerate(sorted(ids.items()), 1):
            cible = DOSSIER / (i + '.webp')
            if cible.exists(): continue
            try:
                brut = lire(url); Path(tmp, i).write_bytes(brut)
                im = Image.open(io.BytesIO(brut)); im = ImageOps.exif_transpose(im)
                im = im.convert('RGBA' if (im.mode in ('RGBA', 'LA', 'P') and 'transparency' in im.info or im.mode in ('RGBA', 'LA')) else 'RGB')
                im.thumbnail((COTE, COTE), Image.LANCZOS)
                sortie = io.BytesIO(); im.save(sortie, 'WEBP', quality=QUALITE, method=6)
                if sortie.tell() >= len(brut) and url.lower().endswith('.webp'):
                    echecs.append((i, 'deja plus leger que la copie')); continue
                cible.write_bytes(sortie.getvalue()); avant += len(brut); apres += sortie.tell(); faits += 1
                print(f'{n:3}/{len(ids)} {i}: {len(brut)//1024} Ko -> {sortie.tell()//1024} Ko')
            except Exception as e:
                echecs.append((i, str(e)[:80]))
    print(f'{faits} copies ({avant//1024} Ko -> {apres//1024} Ko) ; deja la : {len(ids) - faits - len(echecs)} ; sans copie : {len(echecs)}')
    for e in echecs: print('  sans copie :', e)

def liste(commit):
    ids = sorted(p.stem for p in DOSSIER.glob('*.webp'))
    base = 'https://cdn.jsdelivr.net/gh/khaledzemmour46-hue/zedmi-site@%s/img/r/' % commit
    (ICI / 'src' / '35-zmimg-liste.js').write_text(
        '// genere par images_rangees.py (%s) : copies legeres (WebP %d px) des images postimg / ibb des rangees de l\'accueil,\n'
        '// servies par jsDelivr depuis le commit %s. 35-zmimg les utilise a la place des originaux (repli : l\'original).\n'
        'window.__zmImgBase=%r;\nwindow.__zmImgSet=%r;\n' % (time.strftime('%Y-%m-%d'), COTE, commit[:7], base, ' '.join(ids)),
        encoding='utf-8', newline='\n')
    print(len(ids), 'images dans src/35-zmimg-liste.js (commit %s)' % commit[:7])

if __name__ == '__main__':
    a = argparse.ArgumentParser(); a.add_argument('--liste', metavar='COMMIT'); args = a.parse_args()
    if args.liste: liste(args.liste)
    else:
        ids = images_publiees(); print(len(ids), 'images postimg / ibb dans les pages d\'accueil FR + AR')
        copier(ids)
