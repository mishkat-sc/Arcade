#!/usr/bin/env python3
"""Write offline.json: every file an exhibition screen needs to run with no internet.
Usage: make_offline.py REPO_DIR [skip-glob ...]"""
import fnmatch, json, os, sys, hashlib
root = sys.argv[1]; skip = ['.git/*', '.github/*', '*.md', '.nojekyll', 'sw.js', 'offline.json', 'dashboard*', '*.v[0-9]*', '*/index.v*.html', '*.bak'] + sys.argv[2:]
files, h = [], hashlib.sha1()
for d, ds, fs in os.walk(root):
    ds.sort()
    for f in sorted(fs):
        p = os.path.relpath(os.path.join(d, f), root).replace(os.sep, '/')
        if any(fnmatch.fnmatch(p, s) for s in skip): continue
        files.append(p); h.update(p.encode()); h.update(str(os.path.getsize(os.path.join(d, f))).encode())
fonts = sorted({l for f in files if f.endswith('.html') for l in __import__('re').findall(r'https://fonts\.googleapis\.com/css2\?[^"\']+', open(os.path.join(root, f), encoding='utf8', errors='ignore').read())})
json.dump({'v': h.hexdigest()[:12], 'files': ['./'] + files, 'fonts': fonts}, open(os.path.join(root, 'offline.json'), 'w'), indent=0)
print(len(files), 'files', round(sum(os.path.getsize(os.path.join(root, f)) for f in files) / 1e6, 1), 'MB', len(fonts), 'font sheets')
