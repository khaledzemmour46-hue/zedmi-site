# Affiche le Custom code Hostinger a coller pour un commit donne (par defaut : HEAD, qui doit etre pousse sur GitHub).
# Usage : python -I custom_code.py [commit]
# Le Custom code entier est remplace par ce texte (3 lignes). Si jsDelivr (cdn.) ne repond pas, le navigateur
# retente sur fastly.jsdelivr.net.
import subprocess, sys, os
sys.stdout.reconfigure(encoding='utf-8')
HERE = os.path.dirname(os.path.abspath(__file__))
ref = sys.argv[1] if len(sys.argv) > 1 else 'HEAD'
sha = subprocess.check_output(['git', 'rev-parse', ref], cwd=HERE, text=True).strip()
pushed = subprocess.run(['git', 'branch', '-r', '--contains', sha], cwd=HERE, capture_output=True, text=True).stdout.strip()
if not pushed:
    sys.exit('Le commit %s n\'est pas encore sur GitHub : faire git push avant de changer le Custom code.' % sha[:7])
B = 'https://cdn.jsdelivr.net/gh/khaledzemmour46-hue/zedmi-site@%s/dist/' % sha
print("<!-- ZED Mi Toolz : tout le code du site est dans le depot GitHub khaledzemmour46-hue/zedmi-site (dossier dist/), "
      "servi par jsDelivr. Pour modifier : src/ -> python -I build.py -> commit + push -> remplacer l'identifiant de commit "
      "ci-dessous (2 fois) -> Save -> Update website. Ancien code colle (retour arriere) : custom-code-inline-2026-11-30.html "
      "dans le depot. -->")
print('<link rel="stylesheet" href="%szm.css" onerror="this.onerror=null;this.href=this.href.replace(\'//cdn.\',\'//fastly.\')">' % B)
print('<script src="%szm.js" onerror="var s=document.createElement(\'script\');s.src=this.src.replace(\'//cdn.\',\'//fastly.\');document.body.appendChild(s)"></script>' % B)
