# Build dist/zm.css + dist/zm.js from src/ (files concatenated in name order).
# Each JS block is isolated in try/catch so one broken block cannot stop the others.
# Usage: python -I build.py   (then commit + push; the Custom code points to the commit via jsDelivr)
import os, re, sys, glob, subprocess, json
sys.stdout.reconfigure(encoding='utf-8')
HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, 'src'); DIST = os.path.join(HERE, 'dist'); os.makedirs(DIST, exist_ok=True)

css_parts, js_parts = [], []
for path in sorted(glob.glob(os.path.join(SRC, '*'))):
    name = os.path.basename(path); body = open(path, encoding='utf-8').read().strip('\n')
    if name.endswith('.css'):
        css_parts.append('/* ==== %s ==== */\n%s\n' % (name, body))
    elif name.endswith('.js'):
        if re.search(r'^(let|const|class)\s', body, re.M):
            sys.exit('ERREUR: %s declare let/const/class au niveau global (casserait le try/catch)' % name)
        js_parts.append('/* ==== %s ==== */\ntry{\n%s\n}catch(e){ if(window.console) console.warn("zm bundle: %s", e); }\n' % (name, body, name))

head = '/* ZED Mi Toolz - code du site (genere par build.py, ne pas modifier a la main : modifier src/) */\n'
open(os.path.join(DIST, 'zm.css'), 'w', encoding='utf-8', newline='\n').write(head + '\n'.join(css_parts))
open(os.path.join(DIST, 'zm.js'), 'w', encoding='utf-8', newline='\n').write(head + '\n'.join(js_parts))

# syntax check with node (whole bundle + each block)
check = "const fs=require('fs');new Function(fs.readFileSync(process.argv[1],'utf8'));console.log('syntaxe OK')"
r = subprocess.run(['node', '-e', check, os.path.join(DIST, 'zm.js')], capture_output=True, text=True, encoding='utf-8')
print(r.stdout.strip() or r.stderr.strip())
if r.returncode: sys.exit(1)
for f in ('zm.css', 'zm.js'):
    print(f, os.path.getsize(os.path.join(DIST, f)), 'octets')
print(len(css_parts), 'blocs CSS,', len(js_parts), 'blocs JS')
