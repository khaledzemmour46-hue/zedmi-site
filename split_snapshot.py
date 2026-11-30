# One-time: split the Hostinger Custom code snapshot into ordered source files (src/NN-name.css|js).
import re, sys, os
sys.stdout.reconfigure(encoding='utf-8')
HERE = os.path.dirname(os.path.abspath(__file__))
snap = open(os.path.join(HERE, 'custom-code-snapshot-2026-11-30.html'), encoding='utf-8').read()
src = os.path.join(HERE, 'src'); os.makedirs(src, exist_ok=True)
pat = re.compile(r'<!--([\s\S]*?)-->|<(script|style)\b([^>]*)>([\s\S]*?)</\2>', re.I)
n = 0; label = None; out = []
for m in pat.finditer(snap):
    if m.group(1) is not None:
        c = m.group(1).strip()
        mm = re.match(r'(z[a-zA-Z0-9]+):', c)
        if mm: label = mm.group(1)
        elif c.lower().startswith('barre sociale'): label = 'social'
        continue
    kind = m.group(2).lower(); attrs = m.group(3); body = m.group(4)
    name = label
    flag = re.search(r'window\.(__zm[A-Za-z0-9]+)', body)
    sid = re.search(r'id="([^"]+)"', attrs)
    if not name:
        if flag: name = flag.group(1).lstrip('_')
        elif sid: name = sid.group(1)
        else:
            first = re.sub(r'\W+', '-', body.strip()[:40]).strip('-').lower()
            name = 'bloc'
    n += 1
    ext = 'css' if kind == 'style' else 'js'
    fn = '%02d-%s.%s' % (n, re.sub(r'[^a-z0-9]+', '-', name.lower()).strip('-'), ext)
    header = ('/* ' if ext == 'css' else '// ') + ('source: Custom code Hostinger, snapshot 2026-11-30, element %d' % n) + (' */' if ext == 'css' else '')
    open(os.path.join(src, fn), 'w', encoding='utf-8', newline='\n').write(header + '\n' + body.strip('\n') + '\n')
    out.append((fn, len(body)))
    # a label covers the style+script of the same block, reset after its script
    if kind == 'script': label = None
for fn, ln in out: print(fn, ln)
print('total', sum(l for _, l in out), 'snapshot', len(snap))
