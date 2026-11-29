# -*- coding: utf-8 -*-
import json, subprocess, os
REPO='StarrySea1412/token-speedometer'
tok=subprocess.run(['git','credential','fill'],input='protocol=https\nhost=github.com\n',capture_output=True,text=True).stdout
TOKEN=[l.split('=',1)[1] for l in tok.splitlines() if l.startswith('password=')][0]
def curl(method,path,payload=None):
    cmd=['curl','--noproxy','*','-sS','-X',method,'-H','Authorization: Bearer '+TOKEN,'-H','Accept: application/vnd.github+json']
    if payload:
        f=os.path.join(os.environ['LOCALAPPDATA'],'Temp','ts-pages.json')
        json.dump(payload,open(f,'w',encoding='utf-8'))
        cmd+=['-d','@'+f]
    cmd+=[f'https://api.github.com{path}']
    r=subprocess.run(cmd,capture_output=True,text=True,encoding='utf-8')
    return json.loads(r.stdout) if r.stdout.strip() else {}
# 开 Pages（legacy: main / root）
out=curl('POST','/repos/%s/pages'%REPO,{'source':{'branch':'main','path':'/'}})
print('pages enable:', json.dumps(out)[:200])
