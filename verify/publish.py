# -*- coding: utf-8 -*-
"""Git Data API 五步发布：seed -> blobs -> tree -> commit -> ref PATCH。curl --noproxy，python urllib 会被 SSL 掐。"""
import json, base64, subprocess, sys, os

REPO = 'StarrySea1412/token-speedometer'
ROOT = r'D:\project\token-speedometer'
tok = subprocess.run(['git','credential','fill'], input='protocol=https\nhost=github.com\n',
                     capture_output=True, text=True).stdout
TOKEN = [l.split('=',1)[1] for l in tok.splitlines() if l.startswith('password=')][0]
TMPJSON = os.path.join(os.environ['LOCALAPPDATA'], 'Temp', 'ts-payload.json')
def api(method, path, payload=None):
    cmd = ['curl','--noproxy','*','-sS','-X',method,
           '-H','Authorization: Bearer '+TOKEN,
           '-H','Accept: application/vnd.github+json',
           '-H','Content-Type: application/json']
    if payload is not None:
        with open(TMPJSON, 'w', encoding='utf-8') as f:
            json.dump(payload, f, ensure_ascii=False)
        cmd += ['-d', '@'+TMPJSON]
    cmd += ['https://api.github.com'+path]
    r = subprocess.run(cmd, capture_output=True, text=True, encoding='utf-8')
    if r.returncode != 0: raise RuntimeError(r.stderr)
    return json.loads(r.stdout) if r.stdout.strip() else {}

FILES = ['index.html','style.css','demos.js','README.md','.gitignore',
         'assets/hero.webp','assets/prefill.webp','assets/batching.webp','assets/ledger.webp',
         'assets/stopwatch-loop.gif','assets/fonts/wenkai-regular.woff2','assets/fonts/wenkai-medium.woff2','assets/fonts/OFL.txt',
         'verify/site.cjs','verify/meter.py','verify/meter-result.json','verify/timelines.json','verify/tl-compact.json']

def ghpath(rel):
    p = rel.replace('/', os.sep)
    p = os.path.join(ROOT, p)
    with open(p,'rb') as f:
        raw = f.read()
    data = base64.b64encode(raw).decode()
    return {'content': data, 'encoding': 'base64'}

# 1. seed（空仓先 PUT README 种提交）
import urllib.request
def put_file(path_rel, content_obj, message):
    url = f'https://api.github.com/repos/{REPO}/contents/{path_rel}'
    # 先查 sha
    cmd = ['curl','--noproxy','*','-sS','-H','Authorization: Bearer '+TOKEN, url]
    r = subprocess.run(cmd, capture_output=True, text=True, encoding='utf-8')
    try: old = json.loads(r.stdout); sha = old.get('sha')
    except Exception: sha = None
    body = {'message': message, 'content': content_obj['content'], 'encoding': 'base64'}
    if sha: body['sha'] = sha
    with open(TMPJSON, 'w', encoding='utf-8') as f:
        json.dump(body, f, ensure_ascii=False)
    cmd = ['curl','--noproxy','*','-sS','-X','PUT','-H','Authorization: Bearer '+TOKEN,
           '-H','Accept: application/vnd.github+json','-H','Content-Type: application/json',
           '-d', '@'+TMPJSON, url]
    r = subprocess.run(cmd, capture_output=True, text=True, encoding='utf-8')
    out = json.loads(r.stdout)
    if 'commit' not in out: raise RuntimeError(f'seed failed: {r.stdout[:300]}')
    return out['commit']['sha']

print('seed README...')
seed_sha = put_file('README.md', ghpath('README.md'), 'seed: VOL.23 readme')
print('seed commit', seed_sha)

# 2. blobs
tree = []
for rel in FILES:
    if rel == 'README.md': continue
    obj = ghpath(rel)
    b = api('POST', f'/repos/{REPO}/git/blobs', {'content': obj['content'], 'encoding': 'base64'})
    tree.append({'path': rel, 'mode': '100644', 'type': 'blob', 'sha': b['sha']})
    print('blob', rel, b['sha'][:8])

# 3. tree（基于 seed，包含 README）
tree.append({'path': 'README.md', 'mode': '100644', 'type': 'blob', 'sha': api('GET', f'/repos/{REPO}/contents/README.md?ref=main')['sha']})
t = api('POST', f'/repos/{REPO}/git/trees', {'base_tree': seed_sha, 'tree': tree})
print('tree', t['sha'])

# 4. commit
c = api('POST', f'/repos/{REPO}/git/commits', {'message': 'VOL.23 给模型掐秒表：token/s 的三个口径、读写两副脾气与自测方法论', 'tree': t['sha'], 'parents': [seed_sha]})
print('commit', c['sha'])

# 5. ref PATCH
r = api('PATCH', f'/repos/{REPO}/git/refs/heads/main', {'sha': c['sha'], 'force': True})
print('ref patched:', r.get('object',{}).get('sha'))
