/* QA-09 재측정: 새 게임 → 「1개월」 12번 → 뜬 토스트 수 · 결정 창 수 · 멈춘 횟수. 결정 창은 바로 첫 선택지로 고른다(옛 빌드와 같은 조건).
   사용: node tools/qa/ntf/count.js [저장소 경로] [시드] — 옛 빌드와 비교하려면 main을 다른 폴더(git worktree)에 두고 그 경로를 준다. */
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '../../..')), SEED = process.argv[3] || '777';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2' };
const server = http.createServer((q, r) => { const rel = path.normalize(decodeURIComponent(q.url.split('?')[0])).replace(/^[/\\]+/, '') || 'index.html', f = path.join(ROOT, rel); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const BASE = `http://127.0.0.1:${server.address().port}/`;
  const b = await chromium.launch(), page = await b.newPage({ viewport: { width: 1280, height: 860 } });
  await page.goto(BASE); await page.waitForSelector('[data-act="onbStart"], [data-act="startGame"]');
  await page.evaluate(s => { MM.UI.S.v.ng.seed = s; }, SEED); await page.click('[data-act="onbStart"], [data-act="startGame"]'); await page.waitForTimeout(500);
  for (let i = 0; i < 10 && await page.$('#modal.on'); i++) { const x = await page.$('#modal.on .f button:last-child') || await page.$('#modal.on button'); if (!x) break; await x.click(); await page.waitForTimeout(100); }
  await page.evaluate(() => { window.__t = []; new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => n.classList && n.classList.contains('toast') && window.__t.push(n.textContent)))).observe(document.querySelector('#toasts'), { childList: true }); });
  let dec = 0, clicks = 0; const d0 = await page.evaluate(() => MM.UI.S.M.day);
  for (let k = 0; k < 12; k++) {
    const t0 = await page.evaluate(() => MM.UI.S.M.day); let guard = 0;
    while ((await page.evaluate(() => MM.UI.S.M.day)) - t0 < 21 && guard++ < 30) { await page.click('#top button[data-n="21"]'); clicks++; await page.waitForTimeout(120);
      for (let i = 0; i < 6 && await page.$('#modal.on'); i++) { if (await page.$('#modal.on [data-act="decide"]')) { dec++; await page.click('#modal.on [data-act="decide"]:not([disabled])'); } else { const x = await page.$('#modal.on .f button:last-child') || await page.$('#modal.on button'); if (!x) break; await x.click(); } await page.waitForTimeout(80); } }
  }
  const r = await page.evaluate(() => ({ toasts: window.__t.length, sample: window.__t.slice(0, 12), day: MM.UI.S.M.day, build: MM.BUILD.id, ntf: MM.ntfState ? MM.ntfUnread(MM.UI.S.G) : null, dq: (MM.UI.S.P.dq || []).length }));
  console.log(JSON.stringify({ root: ROOT, seed: SEED, build: r.build, days: r.day - d0, monthClicks: clicks, decisionModals: dec, toasts: r.toasts, unread: r.ntf, deferred: r.dq }, null, 0)); console.log(r.sample.join('\n'));
  await b.close(); server.close();
})().catch(e => { console.error(e); process.exit(1); });
