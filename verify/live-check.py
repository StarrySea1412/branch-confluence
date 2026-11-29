# -*- coding: utf-8 -*-
import subprocess, time, sys
def get(url):
    r = subprocess.run(['curl','--noproxy','*','-sS','--max-time','25',url], capture_output=True, encoding='utf-8', errors='replace')
    return r.stdout or ''
def check(name, url, needles, tries=14, pause=30):
    for i in range(tries):
        s = get(url)
        ok = all(n in s for n in needles)
        if ok:
            print(f'PASS {name} (try {i+1})'); return True
        if i < tries-1: time.sleep(pause)
    miss = [n for n in needles if n not in s]
    print(f'FAIL {name} missing: {miss[:3]} (last body {len(s)}B)'); return False
ok = True
ok &= check('token-speedometer VOL.25', 'https://starrysea1412.github.io/token-speedometer/', ['VOL.25','给模型','掐秒表'])
ok &= check('hub 卡片+计数', 'https://starrysea1412.github.io/makers-notebook/', ['token-speedometer','VOL.25','25 VOL','33 站'])
ok &= check('vol24 下一篇接龙', 'https://starrysea1412.github.io/vol24-skill-mcp/', ['token-speedometer','VOL.25 给模型掐秒表'])
sys.exit(0 if ok else 1)
