# 三条分支各自长大 · 造物手记 VOL.26

一次真实三线合并的走查：一个 skill 仓库从 v1.0 分叉 6 天，长出三条互不知情的线（8 文件、16 文件、49 文件），15 个冲突文件逐个归属，31 项测试抓出两处人眼放过的引用断裂。七站走查 + 七段确定性互动，三方合并算法逐行真算。

**线上**：https://starrysea1412.github.io/branch-confluence/

## 标本

全部哈希、日期、增删行数与冲突清单来自公开仓 [portfolio-source-reader-skill](https://github.com/StarrySea1412/portfolio-source-reader-skill) 的 git log 与合并现场（`0da4727` 2026-11-23 14:57 → `2f83bb8` 2026-11-29 10:03）：两条分支各 2 个提交、合并① 6 个冲突文件、合并② 9 个、终局 55 文件单 main。互动 02 的 diff3 为逐行可审计实现（verify/d3-core.js 可独立运行）；互动 04 的「边合边理」账本为推演并已标注。

## 结构

- `index.html` — 手册体正文（7 章 + 7 互动 + 速查卡），零依赖
- `style.css` — 全局样式（自 VOL.25 程序化换皮）+ 小样专属样式
- `demos.js` — 七段确定性状态机：时间线回放 / diff3 真算 / 归属决策 / 时序对台 / 守门回放 / 删枝实验 / 工作单
- `assets/` — GPT 系模型生成的插画（webp）+ LXGW 文楷字体（OFL）
- `verify/` — site.cjs（playwright 行为断言 + 390px 溢出检查 + 截图）、d3-core.js（diff3 核心抽取，node 直测）

## 本地跑

```bash
npm i playwright-core
node verify/site.cjs   # 双视口 1440/390 全部断言 + 截图到 shots/
```

## AI 技术栈全景图

造物手记 VOL.26 的技术栈与产线见系列总目录：[makers-notebook](https://github.com/StarrySea1412/makers-notebook)。本篇标本、口径与确定性声明见页脚 colophon。
