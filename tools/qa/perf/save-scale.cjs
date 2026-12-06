/* 장기 플레이 저장 · 복원 규모 시험(브라우저 · 실제 IndexedDB) — node tools/qa/perf/save-scale.cjs <저장.json> [...] [--cpu 4] [--out f.json]
   실제 게임 엔진으로 진행한 저장(일반 플레이 · 공격적 봇)을 하나씩: 불러오기(시장 재생) → 저장(직렬화 · 대용량 저장소 커밋) → 저장 원문 = 저장 직전 상태 → 새로고침 → 같은 판으로 복원.
   기록: 크기 · 성공 여부 · 저장 시간 · 메인 스레드 멈춤(long task) · 대용량 저장소 읽기 · 복원 시간 · 메모리 · 무결성. 합성 데이터 시험은 save-check.cjs --synthetic(따로). */
const http = require('http'), fs = require('fs'), path = require('path');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
const ROOT = path.join(__dirname, '..', '..', '..'), A = process.argv.slice(2), opt = k => { const i = A.indexOf(k); return i >= 0 ? A[i + 1] : null; };
const FILES = A.filter((a, i) => !a.startsWith('--') && !(i > 0 && A[i - 1].startsWith('--'))), CPU = +(opt('--cpu') || 1);
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html; charset=utf-8', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png' };
const srv = http.createServer((q, s) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html'); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(s); });
(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const URL0 = `http://127.0.0.1:${srv.address().port}/index.html`, rows = [];
  for (const F of FILES) {
    const br = await chromium.launch({ args: ['--js-flags=--expose-gc'] }), ctx = await br.newContext({ viewport: { width: 1280, height: 860 } }), p = await ctx.newPage(), cdp = await ctx.newCDPSession(p), errs = [];
    p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
    await p.goto(URL0); await p.waitForFunction(() => window.MM && MM.UI && MM.UI.S.sv && MM.UI.S.sv.lockKnown);
    if (CPU > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
    const raw = fs.readFileSync(F, 'utf8');
    const r = await p.evaluate(async raw => { const UI = MM.UI, S = UI.S, out = {}; let a = performance.now(); UI.setGame(MM.restore(raw)); out.restoreMs = Math.round(performance.now() - a); document.querySelectorAll('#modal.on').forEach(m => m.classList.remove('on')); S.view = 'home'; UI.render();
      const lt = []; const po = new PerformanceObserver(l => l.getEntries().forEach(e => lt.push(Math.round(e.duration)))); try { po.observe({ type: 'longtask' }); } catch (e) { }
      a = performance.now(); const snap = MM.serialize(S.G); out.serializeMs = Math.round(performance.now() - a); out.mb = +(snap.length / 1048576).toFixed(2); out.day = S.G.M.day;
      a = performance.now(); UI.save(true); out.saveCallMs = Math.round(performance.now() - a); while (!UI.saveIdle()) await new Promise(r => setTimeout(r, 20)); out.saveTotalMs = Math.round(performance.now() - a);
      await new Promise(r => setTimeout(r, 200)); po.disconnect(); out.longTasks = lt; out.maxBlockMs = lt.length ? Math.max(...lt) : 0;
      out.st = S.sv.st; out.where = S.sv.where; a = performance.now(); const rd = await MM.SaveStore.read(UI.KEY, 'main'); out.idbReadMs = Math.round(performance.now() - a);
      out.storedSame = !!(rd && rd.ok && rd.data === snap) || (S.sv.where === 'ls' && localStorage.getItem(UI.KEY) === snap); return out; }, raw);
    await p.reload(); const t0 = Date.now(); await p.waitForFunction(() => MM.UI.S.G && MM.UI.saveIdle(), null, { timeout: 180000 }); r.bootLoadMs = Date.now() - t0;
    r.bootDay = await p.evaluate(() => MM.UI.S.G.M.day); r.bootSame = r.bootDay === r.day;
    await cdp.send('HeapProfiler.collectGarbage'); r.heapMB = await p.evaluate(() => (performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null));
    r.file = path.basename(F); r.errors = errs.length; rows.push(r);
    console.log(`${r.file.padEnd(14)} ${String(r.mb).padStart(6)}MB  저장 ${r.st}/${r.where}  직렬화 ${r.serializeMs}ms  저장 완료 ${r.saveTotalMs}ms  최대 멈춤 ${r.maxBlockMs}ms  저장소 읽기 ${r.idbReadMs}ms  불러오기(재생) ${r.restoreMs}ms · 새로고침 ${r.bootLoadMs}ms  메모리 ${r.heapMB}MB  원문 같음 ${r.storedSame} · 복원 같은 날 ${r.bootSame}  오류 ${r.errors}`);
    await br.close();
  }
  if (opt('--out')) fs.writeFileSync(opt('--out'), JSON.stringify({ cpu: CPU, rows }, null, 1));
  const bad = rows.filter(r => r.st !== 'ok' || !r.storedSame || !r.bootSame || r.errors); console.log(bad.length ? `실패 ${bad.length}건` : '모두 통과'); srv.close(); process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
