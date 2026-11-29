'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs/promises'), http=require('node:http'), path=require('node:path');
const {chromium}=require('playwright-core');
const EXE=process.env.CHROME_EXE || path.join(process.env.LOCALAPPDATA,'ms-playwright','chromium-1248','chrome-win64','chrome.exe');
const root=path.resolve(__dirname,'..');
const mime={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.webp':'image/webp','.gif':'image/gif','.svg':'image/svg+xml','.json':'application/json','.woff2':'font/woff2'};
(async()=>{
  const server=http.createServer(async(req,res)=>{try{const p=new URL(req.url,'http://localhost').pathname;const f=path.resolve(root,'.'+(p==='/'?'/index.html':p));if(!f.startsWith(root+path.sep))throw Error('Invalid path');res.setHeader('Content-Type',mime[path.extname(f)]||'text/plain');res.end(await fs.readFile(f));}catch{res.writeHead(404);res.end();}});
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  let browser; try {
    browser=await chromium.launch({headless:true,executablePath:EXE});
    for(const width of [1440,390]) {
      const page=await browser.newPage({viewport:{width,height:900}});
      const errors=[];
      page.on('pageerror',err=>errors.push(err.message));
      page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text());});
      const {port}=server.address();
      const address=process.env.ARTICLE_URL||`http://127.0.0.1:${port}/`;
      assert.equal((await page.goto(address,{waitUntil:'domcontentloaded'})).status(),200);
      assert.match(await page.title(),/VOL\.26/);
      assert.equal(await page.locator('.chapter').count(),7);
      assert.equal(await page.locator('.demo').count(),7);
      // 互动 01：时间线回放
      await page.locator('#d1-step').click();
      assert.match(await page.locator('#d1-out').textContent(),/0da4727/);
      await page.locator('#d1-play').click();
      await page.waitForFunction(()=>document.getElementById('d1-out').textContent.includes('2f83bb8'),null,{timeout:30000});
      assert.match(await page.locator('#d1-read').textContent(),/第 10\/10/);
      await page.locator('#d1-reset').click();
      // 互动 02：三方合并台
      await page.locator('#d2 .ctl-btn[data-scene="apart"]').click();
      await page.waitForFunction(()=>document.getElementById('d2-read').textContent.includes('自动并入'),null,{timeout:15000});
      assert.match(await page.locator('#d2-read').textContent(),/冲突块 0/);
      await page.locator('#d2 .ctl-btn[data-scene="same"]').click();
      assert.match(await page.locator('#d2-read').textContent(),/冲突块 1/);
      assert.match(await page.locator('#d2-out').textContent(),/<<<<<<< ours/);
      await page.locator('#d2 .ctl-btn[data-scene="del"]').click();
      assert.match(await page.locator('#d2-read').textContent(),/冲突块 1/);
      // 可编辑：回到 same 剧本，把 ours 改回 base 原文 → 只剩 theirs 单侧修改
      await page.locator('#d2 .ctl-btn[data-scene="same"]').click();
      await page.locator('#d2-ours').fill(['从项目资料提取贡献、技术栈和成果，用于更新简历或档案。', '支持单项目聚焦，也支持多项目选材。'].join(String.fromCharCode(10)));
      assert.match(await page.locator('#d2-read').textContent(),/冲突块 0/);
      // 互动 03：归属决策台
      const real=['weave','weave','weave','main','main','main','ours2','ours2','union'];
      for(let i=0;i<9;i++) await page.locator(`#d3-files [data-i="${i}"][data-k="${real[i]}"]`).click();
      await page.locator('#d3-grade').click();
      assert.match(await page.locator('#d3-read').textContent(),/一致 9 个/);
      await page.locator('#d3-files [data-i="0"][data-k="codex"]').click();
      await page.locator('#d3-grade').click();
      assert.match(await page.locator('#d3-read').textContent(),/一致 8 个/);
      assert.match(await page.locator('#d3-v-0').textContent(),/会丢/);
      await page.locator('#d3-reset').click();
      // 互动 04：时序对台
      assert.match(await page.locator('#d4-cap').textContent(),/实际执行的账本/);
      assert.match(await page.locator('#d4-out').textContent(),/合并① adf985e/);
      await page.locator('#d4-early').click();
      assert.match(await page.locator('#d4-read').textContent(),/追加 ≈7/);
      await page.locator('#d4-late').click();
      // 互动 05：守门回放
      await page.locator('#d5-s1').click();
      assert.match(await page.locator('#d5-read').textContent(),/红 ×2/);
      await page.locator('#d5-s3').click();
      assert.match(await page.locator('#d5-read').textContent(),/31 项全绿/);
      await page.locator('#d5-reset').click();
      // 互动 06：删枝实验
      assert.match(await page.locator('#d6-read').textContent(),/3 个 ref/);
      await page.locator('#d6-prune').click();
      assert.match(await page.locator('#d6-read').textContent(),/3 → 1/);
      assert.match(await page.locator('#d6-read').textContent(),/10 → 10/);
      await page.locator('#d6-reset').click();
      assert.match(await page.locator('#d6-read').textContent(),/3 个 ref/);
      // 互动 07：工作单
      for(let i=0;i<7;i++) await page.locator(`#d7-list input[data-i="${i}"]`).check();
      assert.match(await page.locator('#d7-read').textContent(),/进度 7\/7/);
      await page.locator('#d7-reset').click();
      // 媒体与溢出与报错
      const imageResults=await page.locator('img').evaluateAll(imgs=>Promise.all(imgs.map(async img=>{img.loading='eager';try{await img.decode();return img.naturalWidth>0;}catch{return false;}})));
      assert.deepEqual(imageResults,Array(4).fill(true));
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0);
      assert.deepEqual(errors,[]);
      if(!process.env.ARTICLE_URL){
        const target=path.join(root,'shots');
        await fs.mkdir(target,{recursive:true});
        await page.screenshot({path:path.join(target,`main-${width}.png`),fullPage:true});
      }
      await page.close();
    }
    console.log('site.cjs ALL GREEN (both viewports)');
  } finally {
    if(browser) await browser.close();
    server.close();
  }
})().catch(e=>{console.error('FAIL:',e.message);process.exit(1);});
