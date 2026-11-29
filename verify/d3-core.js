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
globalThis.SCENES = {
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
