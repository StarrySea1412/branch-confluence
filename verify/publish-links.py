# -*- coding: utf-8 -*-
"""hub 卡片 + VOL.24 页脚接龙 + profile 计数，三连 Contents API 更新。"""
import json, base64, subprocess, os, io

def tok():
    r = subprocess.run(['git','credential','fill'], input='protocol=https\nhost=github.com\n',
                       capture_output=True, text=True).stdout
    return [l.split('=',1)[1] for l in r.splitlines() if l.startswith('password=')][0]
TOKEN = tok()
TMP = os.path.join(os.environ['LOCALAPPDATA'],'Temp','ts-links.json')

def curl(method, url, payload=None, out_json=True):
    cmd = ['curl','--noproxy','*','-sS','-X',method,'-H','Authorization: Bearer '+TOKEN,
           '-H','Accept: application/vnd.github+json','-H','Content-Type: application/json']
    if payload:
        json.dump(payload, open(TMP,'w',encoding='utf-8'), ensure_ascii=False)
        cmd += ['-d','@'+TMP]
    cmd += [url]
    r = subprocess.run(cmd, capture_output=True, text=True, encoding='utf-8')
    return json.loads(r.stdout) if out_json and r.stdout.strip() else r.stdout

def update_file(repo, path, text, message):
    url = f'https://api.github.com/repos/{repo}/contents/{path}'
    old = curl('GET', url)
    body = {'message': message,
            'content': base64.b64encode(text.encode('utf-8')).decode(),
            'encoding': 'base64'}
    if isinstance(old, dict) and old.get('sha'):
        body['sha'] = old['sha']
    out = curl('PUT', url, body)
    ok = isinstance(out, dict) and 'commit' in out
    print(('OK  ' if ok else 'FAIL') + f' {repo}/{path} -> ' + (out.get('commit',{}).get('sha','')[:8] if ok else str(out)[:200]))
    return ok

# ---------- 1. hub ----------
hub = io.open(r'C:\Users\45111\AppData\Local\Temp\hub.html', encoding='utf-8').read()
hub = hub.replace('<div class="meta">23 VOL · 4 手册 · 4 番外 · 全部确定性互动</div>',
                  '<div class="meta">25 VOL · 4 手册 · 4 番外 · 全部确定性互动</div>')
hub = hub.replace('2026 · 32 站 · 零依赖单页 · GitHub Pages', '2026 · 33 站 · 零依赖单页 · GitHub Pages')
hub = hub.replace('01 · <b>造物手记</b> VOL.01–24 · Agent 与工程解剖', '01 · <b>造物手记</b> VOL.01–25 · Agent 与工程解剖')
newcard = '\n<a class="vol" style="--dot:#35648c" href="https://starrysea1412.github.io/token-speedometer/"><span class="no">VOL.25</span><span><b>给模型掐秒表</b><span>token/s 的三个口径：TTFT/生成/聚合、prefill 与 decode 两副脾气、batch 交换律、reasoning 隐形账本——15,287 行日志实算</span></span></a>'
anchor = '五段互动与五张 GPT 插画</span></span></a>'
assert anchor in hub
hub = hub.replace(anchor, anchor + newcard, 1)
print('hub updates:', hub.count('VOL.25'), 'card |', '25 VOL' in hub, '| 33 站' in hub or '33 站' in hub)
update_file('StarrySea1412/makers-notebook', 'index.html', hub, 'hub: 收编 VOL.25 给模型掐秒表（meta 25 VOL / 33 站 / VOL.01–25）')

# ---------- 2. VOL.24 页脚接龙 ----------
v24 = io.open(r'D:\project\agent-skill-mcp\index.html', encoding='utf-8').read()
oldnav = '<a href="https://starrysea1412.github.io/vol23-linger/">← VOL.23 别人家的造物：Linger</a><a class="hub" href="https://starrysea1412.github.io/makers-notebook/">☰ 全系列目录</a><a href="#contents">回到本篇目录 ↑</a>'
newnav = '<a href="https://starrysea1412.github.io/vol23-linger/">← VOL.23 别人家的造物：Linger</a><a class="hub" href="https://starrysea1412.github.io/makers-notebook/">☰ 全系列目录</a><a href="https://starrysea1412.github.io/token-speedometer/">VOL.25 给模型掐秒表 →</a><a href="#contents">回到本篇目录 ↑</a>'
assert oldnav in v24
v24 = v24.replace(oldnav, newnav)
io.open(r'D:\project\agent-skill-mcp\index.html', 'w', encoding='utf-8').write(v24)
update_file('StarrySea1412/vol24-skill-mcp', 'index.html', v24, 'nav: 下一篇 → VOL.25 给模型掐秒表')

# ---------- 3. profile README ----------
pp = r'D:\project\StarrySea1412\README.md'
prof = io.open(pp, encoding='utf-8').read()
prof = prof.replace('**22 册 VOL + 4 部手册 + 4 个番外**', '**25 册 VOL + 4 部手册 + 4 个番外**')
oldrows = '''| [VOL.19 服务器收到了吗](https://starrysea1412.github.io/backend-receipt/) | 端口→受理→PostgreSQL 并发→worker 接管 · 20→1 并发插入实测 |
| [VOL.18 给 RAG 装一条证据链](https://starrysea1412.github.io/rag-evidence-chain/) | 315 行混合检索 · 32 个测试 · 词法分逐位对拍 |
| [VOL.17 把危险关进笼子](https://starrysea1412.github.io/agent-sandbox/) | 执行边界三件套 471 行 · 17 个测试 |'''
newrows = '''| [VOL.25 给模型掐秒表](https://starrysea1412.github.io/token-speedometer/) | token/s 三个口径 · 15,287 行网关日志实算 · 逐 chunk 时间线重放 |
| [VOL.24 把流程接上工具](https://starrysea1412.github.io/vol24-skill-mcp/) | Skill/MCP/CLI 三条路 · 技能加载与工具契约 |
| [VOL.23 别人家的造物：Linger](https://starrysea1412.github.io/vol23-linger/) | 拆一台本地个人 Agent · PolyStrata 专家放置 |
| [VOL.22 借来的状态机](https://starrysea1412.github.io/agent-borrowed-states/) | Easel 接入 OpenClaw 五起事故 · 台账式复盘 |'''
assert oldrows in prof
prof = prof.replace(oldrows, newrows)
io.open(pp, 'w', encoding='utf-8').write(prof)
update_file('StarrySea1412/StarrySea1412', 'README.md', prof, 'profile: 对齐 hub 口径 25 册 VOL，最近三册滚到 VOL.25/24/23')
