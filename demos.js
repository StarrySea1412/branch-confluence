/* VOL.26 三条分支各自长大 —— 七段确定性小样
   数据来源：portfolio-source-reader-skill 真实 git log 与合并现场（2026-11-23 ~ 11-29） */
'use strict';
const $ = (id) => document.getElementById(id);

const COMMITS = [
  {h:'0da4727', t:'11-23 14:57', line:'base', msg:'initial: skill v1.0', delta:'8 个文件', day:0},
  {h:'c258d3e', t:'11-23 17:21', line:'ef',   msg:'取材流程重写为可验证口径', delta:'+625 / −533', day:0},
  {h:'9817671', t:'11-23 19:38', line:'ef',   msg:'加 MCP 证据服务 + 评测夹具', delta:'+394 · 线上 49 文件', day:0},
  {h:'0565754', t:'11-24 13:53', line:'cx',   msg:'提取归属证据 + 发现助手脚本', delta:'+1,244 / −492', day:1},
  {h:'ae0730e', t:'11-25 00:23', line:'cx',   msg:'文档改写 + 安装测试', delta:'线上 16 文件', day:2},
  {h:'a696e37', t:'11-27 11:42', line:'mn',   msg:'六篇文档精简重写', delta:'+129 / −505', day:4},
  {h:'702a481', t:'11-27 11:56', line:'mn',   msg:'对照参考简历工作流', delta:'3 文件 +9 / −1', day:4},
  {h:'adf985e', t:'11-29 09:57', line:'m1',   msg:'合并① 证据层并回 main', delta:'6 个冲突文件', day:6},
  {h:'15a204e', t:'11-29 09:58', line:'m2',   msg:'合并② 评测+MCP 并回 main', delta:'9 个冲突文件', day:6},
  {h:'2f83bb8', t:'11-29 10:03', line:'rr',   msg:'目录重排 + 7 处引用同步', delta:'终局 55 文件', day:6},
];
const LINE_NAME = {base:'v1.0', ef:'evidence-first', cx:'codex 证据层', mn:'main', m1:'合并①', m2:'合并②', rr:'重排'};
const LINE_CLS = {base:'ln-base', ef:'ln-ef', cx:'ln-cx', mn:'ln-mn', m1:'ln-m', m2:'ln-m', rr:'ln-r'};

/* ---------- 互动 01 · 分叉时间线 ---------- */
const d1 = {i: 0, timer: null};
function d1Render() {
  const out = $('d1-out');
  if (d1.i === 0) { out.innerHTML = '<span class="dim">点「播放」从头走这 6 天。</span>'; }
  else {
    out.innerHTML = COMMITS.slice(0, d1.i).map((c) =>
      `<div class="tl-line"><span class="${LINE_CLS[c.line]}">●</span> <span class="mono">${c.h}</span> ${c.t} <b>${LINE_NAME[c.line]}</b> ${c.msg} <span class="dim">${c.delta}</span></div>`
    ).join('') + (d1.i < COMMITS.length ? '<div class="dim">…</div>' : '<div class="tl-done">终局：55 文件 · main 单线可达 10 提交</div>');
  }
  const shown = Math.min(d1.i, COMMITS.length);
  $('d1-read').textContent = shown ? `第 ${shown}/10 个提交 · 分叉后第 ${COMMITS[shown-1].day} 天 · ${LINE_NAME[COMMITS[shown-1].line]} 刚写入` : '10 个提交待回放';
}
function d1Play() {
  clearInterval(d1.timer);
  if (d1.i >= COMMITS.length) d1.i = 0;
  d1.timer = setInterval(() => {
    d1.i += 1; d1Render();
    if (d1.i >= COMMITS.length) { clearInterval(d1.timer); d1.timer = null; }
  }, 900);
}
$('d1-play').addEventListener('click', d1Play);
$('d1-step').addEventListener('click', () => { clearInterval(d1.timer); d1.timer = null;
  d1.i = Math.min(d1.i + 1, COMMITS.length); d1Render(); });
$('d1-reset').addEventListener('click', () => { clearInterval(d1.timer); d1.timer = null; d1.i = 0; d1Render(); });

/* ---------- 互动 02 · 三方合并台（diff3 逐行真算） ---------- */
/* 算法：行级 LCS 得到两侧对 base 的编辑区块 → 全部区块按 base 起点排序 →
   相互重叠的区块吸收成一个区：单侧改动直接取，双侧改动标冲突（经典 diff3 语义） */
function diffHunks(base, other) {
  const n = base.length, m = other.length;
  const dp = Array.from({length: n + 1}, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--)
    dp[i][j] = base[i] === other[j] ? dp[i+1][j+1] + 1 : Math.max(dp[i+1][j], dp[i][j+1]);
  const hunks = []; let i = 0, j = 0;
  while (i < n && j < m) {
    if (base[i] === other[j]) { i++; j++; continue; }
    const a0 = i, b0 = j;
    let guard = n + m + 2;
    while (guard-- > 0) {
      if (i < n && j < m && base[i] === other[j]) break;
      if (i < n && j < m) { dp[i+1][j] >= dp[i][j+1] ? i++ : j++; }
      else if (i < n) { i++; }
      else if (j < m) { j++; }
      else break;
    }
    if (i > a0 || j > b0) hunks.push({a0, a1: i, b0, b1: j});
  }
  if (i < n || j < m) hunks.push({a0: i, a1: n, b0: j, b1: m});
  return hunks;
}
function mergeDiff3(base, ours, theirs) {
  const all = [
    ...diffHunks(base, ours).map(h => ({...h, side: 'A'})),
    ...diffHunks(base, theirs).map(h => ({...h, side: 'B'})),
  ].sort((x, y) => x.a0 - y.a0);
  const out = []; let pos = 0, conflicts = 0, auto = 0, k = 0;
  while (k < all.length) {
    let start = all[k].a0, end = all[k].a1;
    all[k].g = true; const group = [all[k]]; k++;
    let grew = true;
    while (grew) {
      grew = false;
      for (let j = k; j < all.length; j++) {
        const h = all[j];
        if (!h.g && h.a0 < end && h.a1 > start) {
          h.g = true; group.push(h);
          start = Math.min(start, h.a0); end = Math.max(end, h.a1); grew = true;
        }
      }
    }
    while (k < all.length && all[k].g) k++;
    for (let l = pos; l < start; l++) { out.push({t: 'base', s: base[l]}); auto++; }
    const sides = new Set(group.map(g => g.side));
    if (sides.size === 1) {
      const g = group[0], txt = g.side === 'A' ? ours : theirs;
      for (let l = g.b0; l < g.b1; l++) { out.push({t: g.side === 'A' ? 'a' : 'b', s: txt[l]}); auto++; }
    } else {
      const mapIdx = (idx, hunks) => {
        let off = 0;
        for (const h of hunks) {
          if (h.a1 <= idx) off += (h.b1 - h.b0) - (h.a1 - h.a0);
          else break;
        }
        return idx + off;
      };
      const sliceOf = (side, txt) => {
        const mine = group.filter(g => g.side === side);
        if (!mine.length) return [];
        const s0 = mapIdx(start, mine), e0 = mapIdx(Math.min(end, base.length), mine);
        return txt.slice(s0, e0);
      };
      const oursLines = sliceOf('A', ours), theirsLines = sliceOf('B', theirs);
      if (oursLines.length === theirsLines.length && oursLines.every((l, i) => l === theirsLines[i])) {
        oursLines.forEach(l => { out.push({t: 'a', s: l}); auto++; });
      } else {
        conflicts++;
        out.push({t: 'mark', s: '<<<<<<< ours（main 线）'});
        oursLines.forEach(l => out.push({t: 'a', s: l}));
        out.push({t: 'mark', s: '======='});
        theirsLines.forEach(l => out.push({t: 'b', s: l}));
        out.push({t: 'mark', s: '>>>>>>> theirs'});
      }
    }
    pos = end;
  }
  for (let l = pos; l < base.length; l++) { out.push({t: 'base', s: base[l]}); auto++; }
  return {out, conflicts, auto};
}
const SCENES = {
  apart: {base:['# 项目简介','','本 skill 从本地仓库提取素材。','','## 安装','克隆到 skills 目录。','','## 用法','给 agent 一份现稿。'],
    ours:['# 项目简介','','本 skill 从本地仓库、GitHub 和档案提取素材。','','## 安装','克隆到 skills 目录。','','## 用法','给 agent 一份现稿。'],
    theirs:['# 项目简介','','本 skill 从本地仓库提取素材。','','## 安装','克隆到 skills 目录。','','## 用法','给 agent 一份现稿或目录。']},
  same: {base:['从项目资料提取贡献、技术栈和成果，用于更新简历或档案。','支持单项目聚焦，也支持多项目选材。'],
    ours:['从本地仓库、GitHub/Gitee 和项目档案提取可核对的个人贡献、技术栈和成果。用于更新投递简历、写项目档案或准备面试。','支持单项目聚焦，也支持多项目选材。'],
    theirs:['从本地仓库、GitHub/Gitee 和历史项目档案中采集经历素材，保留来源、版本、数字口径与个人贡献依据。输出可用于简历选材、项目复盘和面试准备。','支持单项目聚焦，也支持多项目选材。']},
  del: {base:['保留这段校验说明：安装前检查目标目录。','已有安装默认不覆盖。','安装完成后输出提示。'],
    ours:['保留这段校验说明：安装前检查目标目录并校验包完整性。','已有安装默认不覆盖。','安装完成后输出提示。'],
    theirs:['安装完成后输出提示。']}
};

/* ---------- 互动 02 接线 ---------- */
function d2Load(scene) {
  const sc = SCENES[scene];
  $('d2-base').value = sc.base.join('\n');
  $('d2-ours').value = sc.ours.join('\n');
  $('d2-theirs').value = sc.theirs.join('\n');
}
function d2Run() {
  const split = (v) => v.replace(/\r/g, '').split('\n');
  const r = mergeDiff3(split($('d2-base').value), split($('d2-ours').value), split($('d2-theirs').value));
  $('d2-out').innerHTML = r.out.map(l => {
    if (l.t === 'mark') return `<span class="mk">${l.s}</span>`;
    const pre = l.t === 'a' ? ' ' : l.t === 'b' ? ' ' : '  ';
    const cls = l.t === 'a' ? 'la' : l.t === 'b' ? 'lb' : '';
    return `<span class="${cls}">${pre}${l.s}</span>`;
  }).join('\n');
  $('d2-read').innerHTML = `冲突块 <b>${r.conflicts}</b> · 自动并入 <b>${r.auto}</b> 行 · ` +
    (r.conflicts ? '撞了——归属留给知道背景的人' : '没撞——git 自己缝好了');
}
document.querySelectorAll('#d2 .ctl-btn[data-scene]').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#d2 .ctl-btn[data-scene]').forEach(b => b.classList.remove('on'));
    btn.classList.add('on');
    d2Load(btn.dataset.scene); d2Run();
  });
});
['d2-base', 'd2-ours', 'd2-theirs'].forEach(id => $(id).addEventListener('input', d2Run));
$('d2-reset').addEventListener('click', () => {
  const on = document.querySelector('#d2 .ctl-btn[data-scene].on');
  d2Load(on ? on.dataset.scene : 'same'); d2Run();
});

/* ---------- 互动 03 · 归属决策台 ---------- */
const D3_FILES = [
  {f: 'README.md',                real: 'weave', loss: {main: '丢 MCP 段落、SOURCES.md 防误提交说明（只在 evidence-first 版有）', codex: '丢三条示例 prompt 与对照简历工作流（只在 main 版有）'}},
  {f: 'SKILL.md',                 real: 'weave', loss: {main: '丢发现助手用法与证据规则入口', codex: '丢对照参考简历引用与精简后的交付流程'}},
  {f: 'references/star-template.md', real: 'weave', loss: {main: '丢顶部「先读证据规则」指针', codex: '丢 11-27 重排后的简历要点结构'}},
  {f: 'references/examples.md',   real: 'main',  loss: {codex: '丢精简版「证据怎样约束表述」的新框架'}},
  {f: 'references/sources-map-template.md', real: 'main', loss: {codex: '丢精简后的使用规则'}},
  {f: 'assets/sources-map.example.md', real: 'main', loss: {codex: '丢精简后的示例结构'}},
  {f: 'install.sh',               real: 'ours2', loss: {ef: 'evidence-first 版是 v1.0 式整目录拷贝，装不进 scripts/ 单文件校验'}},
  {f: '.gitattributes',           real: 'ours2', loss: {ef: '只有 1 行 *.sh 规则；codex 版是 7 类文件的换行规范超集'}},
  {f: '.gitignore',               real: 'union', loss: {main: '丢 /SOURCES.md 防误提交', codex: '丢 *.py[cod] 模式'}},
];
const D3_OPTS = {main: '取 main（11-27 精简版）', codex: '取 codex（11-24 证据层）', ours2: '取另一条线的版本', ef: '取 evidence-first 版', union: '两侧并集', weave: '织入（骨架 + 增量缝合）'};
function d3Init() {
  $('d3-files').innerHTML = D3_FILES.map((it, i) => `
    <div class="d3-row"><div class="d3-f mono">${it.f}</div>
      <div class="d3-opts">${Object.keys(D3_OPTS).map(k =>
        `<button class="chip" data-i="${i}" data-k="${k}">${D3_OPTS[k].replace('（', '<br/>（')}</button>`).join('')}</div>
      <div class="d3-verdict mono" id="d3-v-${i}"></div>
    </div>`).join('');
  $('d3-files').querySelectorAll('.chip').forEach(btn => btn.addEventListener('click', () => {
    btn.parentElement.querySelectorAll('.chip').forEach(b => b.classList.remove('on'));
    btn.classList.add('on');
  }));
  $('d3-read').innerHTML = '9 个文件，每个选一个归属；选完交卷。';
}
$('d3-grade').addEventListener('click', () => {
  let hits = 0, answered = 0;
  D3_FILES.forEach((it, i) => {
    const on = document.querySelector(`#d3-files [data-i="${i}"].chip.on`);
    const v = $('d3-v-' + i);
    if (!on) { v.textContent = '未选'; v.className = 'd3-verdict mono dim'; return; }
    answered++;
    const k = on.dataset.k;
    if (k === it.real) { hits++; v.textContent = '✓ 与当天归属一致'; v.className = 'd3-verdict mono good'; }
    else { v.textContent = '✗ 会丢：' + (it.loss[k] || '另一条线的增量'); v.className = 'd3-verdict mono bad'; }
  });
  $('d3-read').innerHTML = `已答 ${answered}/9 · 与 2026-11-29 真实归属一致 <b>${hits}</b> 个${answered === 9 && hits === 9 ? ' · 全对，合并①②就是这么落的' : ''}`;
});
$('d3-reset').addEventListener('click', () => { d3Init(); });
d3Init();

/* ---------- 互动 04 · 时序对台 ---------- */
const D4 = {
  late: {cap: '先合后理 · 实际执行的账本（2f83bb8）', read: '内容冲突 6+9 = 15 · 重排冲突 0 · 每步一个变量', steps: [
    '① fetch 全线 + 画图：3 条分支、7 个未合并提交',
    '② 合并① adf985e：6 个冲突文件逐个归属（09:57）',
    '③ 合并② 15a204e：9 个冲突文件逐个归属（09:58）',
    '④ 目录重排 2f83bb8：搬 2 个文件、改 6 个文件 7 处引用（10:03）',
    '⑤ 测试 23+8 项 → 抓出 2 处引用断裂 → 修复 → 全绿',
    '⑥ 推送 main + 删 2 条远端分支（10:06 前后）',
  ]},
  early: {cap: '边合边理 · 推演账本（未实际执行，按叠加规则推）', read: '内容冲突 15 · rename 撞 modify 追加 ≈7 处路径核对 · 每步两个变量', steps: [
    '① 合并①解到一半 → 顺手 git mv assets/… references/',
    '② 对方分支在旧路径 assets/sources-map.example.md 上还有改动 → rename+modify 叠加',
    '③ 每个冲突要同时判断：内容归谁 + 路径归谁',
    '④ 7 处引用分散在 5 个文件里，改一次混进一层合并语义',
    '⑤ 测试照跑，但失败时排查面扩大一倍',
    '（推演口径：rename 与 modify 相遇按叠加冲突计，未实测）',
  ]},
};
function d4Show(key) {
  const d = D4[key];
  $('d4-cap').textContent = d.cap;
  $('d4-out').innerHTML = d.steps.map(s => s.startsWith('（') ? `<span class="dim">${s}</span>` : s).join('\n');
  $('d4-read').innerHTML = d.read;
}
$('d4-late').addEventListener('click', () => { d4Show('late');
  $('d4-late').classList.add('on'); $('d4-early').classList.remove('on'); });
$('d4-early').addEventListener('click', () => { d4Show('early');
  $('d4-early').classList.add('on'); $('d4-late').classList.remove('on'); });
d4Show('late');

/* ---------- 互动 05 · 守门回放 ---------- */
const D5 = {
  1: {cap: '重排后首跑 · 2026-11-29 10:0x 真实输出摘录', read: '<b class="bad">红 ×2</b>：安装快照对比失败 + 评测 copytree 报错',
    out: [
      ['sys', 'tests：Ran 23 tests in 8.118s'], ['bad', 'FAILED (failures=1)'],
      ['dim', "AssertionError: {'LICENSE': …, 'references': ('directory', b'')} != {'LICENSE': …, 'scripts': …}"],
      ['dim', '—— 包里缺了整棵 references/ 目录，快照对比当场暴露'],
      ['sys', 'evals：Ran 8 tests in 0.063s'], ['bad', 'FAILED (errors=1)'],
      ['dim', 'FileNotFoundError … shutil.copytree(ROOT.parent / folder, skill / folder)'],
      ['dim', '—— check.py 还在复制已被重排消失的 assets/'],
    ]},
  2: {cap: '两处修复 · 各一行', read: '修复① install.sh cp 补回 references 参数 · 修复② check.py 复制清单 assets → scripts',
    out: [
      ['fix', 'install.sh: cp -R -- SKILL.md LICENSE \\'],
      ['fix', '  "references" \            ← 被批量替换误删的一行，补回'],
      ['fix', '  "scripts" "$stage/"'],
      ['fix', 'evals/check.py: for folder in ("references", "scripts"):   ← 原 "assets"'],
    ]},
  3: {cap: '复跑 · 全绿', read: '<b class="good">23 + 8 = 31 项全绿</b> · 引用完整性恢复',
    out: [
      ['good', 'tests：Ran 23 tests in 6.727s'], ['good', 'OK'],
      ['good', 'evals：Ran 8 tests in 0.063s'], ['good', 'OK'],
      ['dim', '快照对比通过：安装产物 = SKILL.md + LICENSE + references/ + scripts/'],
    ]},
};
let d5Step = 0;
function d5Show(n) {
  d5Step = n;
  const d = D5[n];
  $('d5-cap').textContent = d.cap;
  $('d5-out').innerHTML = d.out.map(([cls, s]) => `<span class="${cls}">${s}</span>`).join('\n');
  $('d5-read').innerHTML = d.read;
  [1, 2, 3].forEach(i => $('d5-s' + i).classList.toggle('on', i === n));
}
[1, 2, 3].forEach(n => $('d5-s' + n).addEventListener('click', () => d5Show(n)));
$('d5-reset').addEventListener('click', () => {
  d5Step = 0;
  $('d5-cap').textContent = 'python -X utf8 -m unittest discover';
  $('d5-out').innerHTML = '点击第一步，重放 2026-11-29 当天的真实输出。';
  $('d5-read').innerHTML = ''; [1, 2, 3].forEach(i => $('d5-s' + i).classList.remove('on'));
});

/* ---------- 互动 06 · 删枝实验 ---------- */
const D6_NODES = [
  {id: 'c0',  x: 40,  y: 100, line: 'base', h: '0da4727'},
  {id: 'e1',  x: 220, y: 40,  line: 'ef', h: 'c258d3e'},
  {id: 'e2',  x: 420, y: 40,  line: 'ef', h: '9817671'},
  {id: 'x1',  x: 240, y: 100, line: 'cx', h: '0565754'},
  {id: 'x2',  x: 330, y: 100, line: 'cx', h: 'ae0730e'},
  {id: 'm1',  x: 220, y: 160, line: 'mn', h: 'a696e37'},
  {id: 'm2',  x: 330, y: 160, line: 'mn', h: '702a481'},
  {id: 'g1',  x: 500, y: 90,  line: 'mg', h: 'adf985e'},
  {id: 'g2',  x: 545, y: 110, line: 'mg', h: '15a204e'},
  {id: 'r1',  x: 600, y: 100, line: 'rr', h: '2f83bb8'},
];
const D6_EDGES = [
  ['c0', 'e1'], ['e1', 'e2'], ['c0', 'x1'], ['x1', 'x2'], ['c0', 'm1'], ['m1', 'm2'],
  ['e2', 'g1'], ['x2', 'g1'], ['g1', 'g2'], ['m2', 'g2'], ['g2', 'r1'],
];
const D6_REFS = {
  before: [{name: 'main', at: 'r1'}, {name: 'codex/…20261124', at: 'x2'}, {name: 'evidence-first', at: 'e2'}],
  after: [{name: 'main', at: 'r1'}],
};
let d6Pruned = false;
function d6Render() {
  const refs = d6Pruned ? D6_REFS.after : D6_REFS.before;
  $('d6-stage').innerHTML = `
  <svg viewBox="0 0 640 200" class="fig-svg">
    ${D6_EDGES.map(([a, b]) => {
      const A = D6_NODES.find(n => n.id === a), B = D6_NODES.find(n => n.id === b);
      return `<line x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}" class="ge ge-${A.line}"/>`;
    }).join('')}
    ${D6_NODES.map(n => `<circle cx="${n.x}" cy="${n.y}" r="7" class="gn gn-${n.line}"><title>${n.h}</title></circle>`).join('')}
    ${D6_NODES.map(n => `<text x="${n.x}" y="${n.y + 20}" class="gt mono gt-s">${n.h}</text>`).join('')}
    ${refs.map(rf => {
      const n = D6_NODES.find(x => x.id === rf.at);
      return `<rect x="${n.x - 52}" y="${n.y - 44}" width="104" height="20" rx="4" class="gref"/><text x="${n.x}" y="${n.y - 30}" class="gt gref-t">« ${rf.name} »</text>`;
    }).join('')}
  </svg>`;
  $('d6-read').innerHTML = d6Pruned
    ? '远端分支引用 <b>3 → 1</b> · 对象库提交 <b>10 → 10</b>（一个没少）· main 可达 <b>10</b> —— 删的是标签，三条线的颜色还在'
    : '合并后、删除前：3 个 ref · 10 个提交全部可达';
}
$('d6-prune').addEventListener('click', () => { d6Pruned = true; d6Render(); });
$('d6-reset').addEventListener('click', () => { d6Pruned = false; d6Render(); });
d6Render();

/* ---------- 互动 07 · 合并工作单 ---------- */
const D7_STEPS = [
  {t: 'fetch 全线 + 画图', cmd: 'git fetch origin --prune && git log --oneline --graph --all',
   got: '看到 3 条分支、7 个未合并提交——先摸清再动手'},
  {t: '定归属原则（先原则后执行）', cmd: '文档取最新 / 基础设施全收 / 增量逐条织入',
   got: '15 个冲突文件由此归成三类，决策从 15 次降到 3 次'},
  {t: '小步合并① 证据层', cmd: 'git merge codex/source-reader-evidence-20261124',
   got: '6 个冲突文件 → 交卷 adf985e（09:57）'},
  {t: '小步合并② 评测+MCP', cmd: 'git merge origin/evidence-first',
   got: '9 个冲突文件 → 交卷 15a204e（09:58）'},
  {t: '目录重排放最后', cmd: 'git mv assets/sources-map.example.md references/ && git mv assets/demo evals/demo',
   got: '另加 6 个文件 7 处引用同步 → 2f83bb8（10:03）'},
  {t: '测试全量', cmd: 'py -X utf8 -m unittest discover -s tests -v  &&  … discover -s evals',
   got: '23+8 项：先红 2 处（cp 参数、assets 路径）→ 修复 → 全绿'},
  {t: '推送 + 删枝 + 核对终局', cmd: 'git push origin main && git push origin --delete codex/… evidence-first',
   got: '远端只剩 main：55 文件 · 10 个提交全部可达'},
];
let d7Done = new Set();
function d7Render() {
  $('d7-list').innerHTML = D7_STEPS.map((s, i) => `
    <div class="d7-item ${d7Done.has(i) ? 'done' : ''}">
      <label><input type="checkbox" data-i="${i}" ${d7Done.has(i) ? 'checked' : ''}/> <b>${i + 1}. ${s.t}</b></label>
      <pre class="d7-cmd mono">${s.cmd}</pre>
      <p class="d7-got">当天：${s.got}</p>
    </div>`).join('');
  $('d7-list').querySelectorAll('input[type=checkbox]').forEach(cb => cb.addEventListener('change', () => {
    const i = +cb.dataset.i;
    cb.checked ? d7Done.add(i) : d7Done.delete(i);
    cb.closest('.d7-item').classList.toggle('done', cb.checked);
    $('d7-read').innerHTML = `进度 <b>${d7Done.size}/7</b>${d7Done.size === 7 ? ' · 全部走完，40 分钟——其中真正解冲突不超过 15 分钟' : ''}`;
  }));
  $('d7-read').innerHTML = `进度 <b>${d7Done.size}/7</b>${d7Done.size === 7 ? ' · 全部走完' : ''}`;
}
$('d7-reset').addEventListener('click', () => { d7Done = new Set(); d7Render(); });
d7Render();

/* ---------- 顶栏进度条 ---------- */
window.addEventListener('scroll', () => {
  const h = document.documentElement;
  const p = h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight);
  const bar = $('progress');
  if (bar) bar.style.width = (p * 100).toFixed(1) + '%';
}, {passive: true});

d1Render();
