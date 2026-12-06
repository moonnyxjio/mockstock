const ROOT = process.env.ROOT || require('path').resolve(__dirname, '../..'), OUT = process.env.OUT || require('os').tmpdir();
// 브라우저 저장 검증: 큰 저장의 압축 쓰기·다시 읽기·손상 복구
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext(); const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push('PE ' + e.message.slice(0, 200)));
  const url = 'file://' + ROOT + '/index.html';
  await p.goto(url); await p.waitForTimeout(1500);
  const r1 = await p.evaluate(() => { const si = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (String(v).length > 1e6) throw new DOMException('quota', 'QuotaExceededError'); return si.call(this, k, v); }; const G = MM.newGame({ seed: 6, camp: 'free', diff: 'sandbox', cap: 3e10, allOpen: true, path: 'founder' }); for (let d = 0; d < 252 * 22; d++) MM.advance(G); MM.UI.setGame(G); MM.UI.S && (MM.UI.S.view = 'home'); const t = performance.now(); MM.UI.save(true); const ms = performance.now() - t; const v = localStorage.getItem(MM.UI.KEY) || ''; return { raw: MM.serialize(G).length, stored: v.length, packed: v.slice(0, 4), where: '8.6.31부터 큰 저장은 IndexedDB(압축 없음) — localStorage 칸이 비어 있어도 정상', st: MM.UI.S.sv && MM.UI.S.sv.st, ms: Math.round(ms), bak: (localStorage.getItem(MM.UI.KEY + '-bak') || '').length, w: MM.wealth(G.P, G.M).total }; });
  await p.waitForFunction(() => !MM.UI.saveIdle || MM.UI.saveIdle(), null, { timeout: 60000 }); await p.reload(); await p.waitForTimeout(2500);
  const r2 = await p.evaluate(() => ({ day: MM.UI.S.G ? MM.UI.S.G.M.day : null, w: MM.UI.S.G ? MM.wealth(MM.UI.S.G.P, MM.UI.S.G.M).total : null, view: MM.UI.S.view, foot: (document.querySelector('#savest') || {}).textContent }));
  await p.evaluate(() => { MM.UI.S.G = null; localStorage.setItem(MM.UI.KEY, 'MMZ1garbage:xx'); });
  await p.reload(); await p.waitForTimeout(2500);
  const r3 = await p.evaluate(() => ({ ok: !!MM.UI.S.G, w: MM.UI.S.G ? MM.wealth(MM.UI.S.G.P, MM.UI.S.G.M).total : null, unreadable: (localStorage.getItem(MM.UI.KEY + '-unreadable') || '').slice(0, 15), toast: document.querySelector('#toasts').textContent.slice(0, 120) }));
  console.log(JSON.stringify({ r1, r2, r3, errs: errs.slice(0, 5) }, null, 1)); await b.close();
})();
