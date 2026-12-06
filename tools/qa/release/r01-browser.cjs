#!/usr/bin/env node
/* R-01 보조: 옛 버전 저장을 「실제 화면의 시작 경로」로 여는지 — 데스크톱 Chromium(Playwright). 실기기 시험이 아니다.
   옛 빌드는 localStorage `market-masters-save-v1`에 평문(작은 판) 또는 MMZ1 압축(큰 판)으로, 메타(-meta) 없이 저장했다.
   그 상태를 그대로 만든 뒤 지금 main의 index.html을 열어 UI.loadNewest가 그 판을 고르는지, 날짜 · 현금이 같은지, 콘솔 오류가 없는지,
   다시 저장(IndexedDB · localStorage)이 성공하는지 본다.
   사용: node tools/qa/release/r01-browser.cjs <저장 파일…>   (r01-compat.cjs를 SAVEDIR=폴더 로 돌리면 파일이 생긴다)
   Playwright: NODE_PATH에 playwright가 있어야 한다. 브라우저는 PLAYWRIGHT_BROWSERS_PATH의 chromium */
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '../../..'), FILES = process.argv.slice(2);
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html; charset=utf-8', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json' };
const srv = http.createServer((q, s) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html'); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(s); });
(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const URL0 = `http://127.0.0.1:${srv.address().port}/index.html`, rows = [];
  const br = await chromium.launch();
  for (const F of FILES) for (const packed of [false, true]) {
    const ctx = await br.newContext({ viewport: { width: 1280, height: 860 } }), p = await ctx.newPage(), errs = [];
    p.on('pageerror', e => errs.push(String(e.stack || e))); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
    const raw = fs.readFileSync(F, 'utf8'), S0 = JSON.parse(raw);
    await p.goto(URL0); await p.waitForFunction(() => window.MM && MM.UI && MM.UI.S.sv && MM.UI.S.sv.lockKnown, null, { timeout: 60000 });
    const stored = await p.evaluate(({ raw, packed }) => { const KEY = MM.UI.KEY; localStorage.clear(); const v = packed ? MM.pack(raw) : raw; localStorage.setItem(KEY, v); return { KEY, len: v.length }; }, { raw, packed });
    await p.reload(); const t0 = Date.now();
    let r; try { await p.waitForFunction(() => MM.UI.S.G && MM.UI.S.G.M, null, { timeout: 120000 }); r = await p.evaluate(() => ({ day: MM.UI.S.G.M.day, cash: MM.UI.S.G.P.cash, where: MM.UI.S.sv.where, st: MM.UI.S.sv.st, unreadable: !!localStorage.getItem(MM.UI.KEY + '-unreadable') })); }
    catch (e) { r = { err: e.message.slice(0, 120) }; }
    r.loadMs = Date.now() - t0;
    if (!r.err) { r.saved = await p.evaluate(async () => { MM.UI.save(true); for (let i = 0; i < 300 && !MM.UI.saveIdle(); i++) await new Promise(q => setTimeout(q, 20)); const SS = MM.SaveStore, m = SS ? await SS.read(MM.UI.KEY, 'main') : null; return { st: MM.UI.S.sv.st, idb: !!(m && m.ok) }; }); }
    r.file = path.basename(F); r.packed = packed; r.KEY = stored.KEY; r.errors = errs.slice(0, 3); r.same = !r.err && r.day === S0.day && r.cash === S0.player.cash;
    r.pass = r.same && !errs.length && r.saved && r.saved.st === 'ok' && !r.unreadable; rows.push(r);
    console.log(`${r.file.padEnd(22)} ${packed ? 'MMZ1' : '평문'}  ${r.pass ? 'PASS' : 'FAIL'}  같은 날·현금 ${r.same}  불러오기 ${r.loadMs}ms  다시 저장 ${r.saved ? r.saved.st + (r.saved.idb ? '+IDB' : '') : '-'}  오류 ${errs.length}${r.err ? ' ' + r.err : ''}${errs[0] ? ' ' + errs[0].slice(0, 100) : ''}`);
    await ctx.close();
  }
  await br.close(); srv.close();
  if (process.env.OUT) fs.writeFileSync(path.join(process.env.OUT, 'r01-browser.json'), JSON.stringify(rows, null, 1));
  const bad = rows.filter(r => !r.pass); console.log(bad.length ? `실패 ${bad.length}/${rows.length}` : `모두 통과 ${rows.length}`); process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
