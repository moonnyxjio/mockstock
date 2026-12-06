/* 거래 · 리서치 동선 시험용 공용 도구 — 로컬 서버 + Playwright. 실행: NODE_PATH=$(npm root -g) node tools/qa/link/t-link-1.js */
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' };
exports.boot = async (ROOT, viewport) => {
  const server = http.createServer((req, res) => {
    const rel = path.normalize(decodeURIComponent(req.url.split('?')[0])).replace(/^[/\\]+/, '') || 'index.html', f = path.join(ROOT, rel);
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const BASE = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch(), ctx = await browser.newContext({ viewport: viewport || { width: 1440, height: 900 }, hasTouch: !!(viewport && viewport.width < 600), isMobile: !!(viewport && viewport.width < 600) }), page = await ctx.newPage();
  const errors = [];
  await ctx.route('**/*', route => { const u = route.request().url(); if (u.startsWith(BASE)) route.continue(); else route.abort(); });
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push(String(e)));
  const closeModals = async () => { for (let i = 0; i < 12; i++) { if (!(await page.$('#modal.on'))) return; const b = await page.$('#modal.on .f button:last-child') || await page.$('#modal.on button'); if (!b) return; await b.click(); await page.waitForTimeout(150); } };
  const settle = async () => { await page.waitForTimeout(500); await closeModals(); };
  let clicks = 0;
  const click = async (sel) => { await page.locator(sel).first().scrollIntoViewIfNeeded(); await page.locator(sel).first().click(); clicks++; await page.waitForTimeout(250); };
  const start = async () => {
    await page.goto(BASE); const START = '[data-act="onbStart"], [data-act="startGame"]'; await page.waitForSelector(START, { timeout: 15000 });
    /* 시험 환경: 자유 모드 새 게임을 바로 시작 (가이드 오버레이 없이) */
    await page.evaluate(() => { MM.UI.S.v.ng.camp = 'free'; MM.UI.act.startGame(); }); await settle();
    await page.evaluate(() => { const o = document.querySelector('.onb, #onb'); if (o) o.remove(); });
  };
  return { page, ctx, browser, server, errors, settle, click, start, count: () => clicks, reset: () => (clicks = 0), close: async () => { await browser.close(); server.close(); } };
};
