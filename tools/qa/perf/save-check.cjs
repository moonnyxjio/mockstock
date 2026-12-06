/* 저장 시스템 시험(브라우저 · 실제 IndexedDB) — node tools/qa/perf/save-check.cjs [--big f.json] [--synthetic] [--out f.json]
   PERFORMANCE II · SAVE SYSTEM 5단계. 장애를 일부러 일으켜 「실패가 직전 정상본을 망가뜨리지 않는지」를 본다.
   A 작은 판 · B 큰 판(봇 100년 등, --big) 저장 → 새로고침 → 같은 상태(저장 전체 문자열 비교)
   C 옛 빌드 저장(localStorage만 · 메타 없음 · 평문 / MMZ1 압축) 자동 인식 → 다음 저장부터 대용량 저장소
   D 손상된 최신본(길이 불일치 · 검사값은 맞지만 JSON이 깨진 것) → 직전 저장으로 복구 · 원본 rescue 보관
   E 저장 공간 부족 · 트랜잭션 실패를 흉내 → 「저장 실패」 표시 · 직전 정상본 그대로
   F 저장 도중 탭 닫기 → 다시 열면 옛것 또는 새것 중 하나가 온전히(반쯤 쓴 것 없음)
   G 연속 저장 요청 10번 → 마지막 상태가 남음(오래된 요청이 덮지 않음) · 동시에 하나만 씀
   H 여러 탭 → 두 번째 탭은 읽기 전용 · 「이 탭에서 이어하기」 → 첫 탭이 읽기 전용
   I 화면 숨김(백그라운드) → 즉시 저장
   S 합성 데이터 10 · 25 · 50 · 100MB를 저장소에 직접 쓰고 읽기(게임 엔진 시험과 따로) */
const http = require('http'), fs = require('fs'), path = require('path');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
const ROOT = path.join(__dirname, '..', '..', '..'), A = process.argv.slice(2), opt = k => { const i = A.indexOf(k); return i >= 0 ? A[i + 1] : null; };
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html; charset=utf-8', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png' };
const srv = http.createServer((q, s) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html'); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(s); });
let fail = 0; const res = {}; const ok = (c, m) => { console.log((c ? 'ok    ' : 'FAIL  ') + m); if (!c) fail++; };
(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const URL0 = `http://127.0.0.1:${srv.address().port}/index.html`;
  const br = await chromium.launch(); const ctx = await br.newContext({ viewport: { width: 1280, height: 860 } }); const errs = [];
  const page = async () => { const p = await ctx.newPage(); p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); }); await p.goto(URL0); await p.waitForFunction(() => window.MM && MM.UI && MM.UI.S && MM.UI.S.sv && document.querySelector('#view') && !/불러오는 중/.test(document.querySelector('#view').textContent)); return p; };
  const idle = p => p.waitForFunction(() => MM.UI.saveIdle(), null, { timeout: 120000 });
  const clear = async p => { await p.evaluate(async () => { localStorage.clear(); await MM.SaveStore.close(); await new Promise(r => { const q = indexedDB.deleteDatabase('market-masters'); q.onsuccess = q.onerror = q.onblocked = () => r(); }); MM.SaveStore._reset(); }); };
  const newGame = (p, days) => p.evaluate(d => { const UI = MM.UI, S = UI.S; UI.setGame(MM.newGame({ seed: 20261206, camp: 'free', diff: 'normal' })); for (let i = 0; i < d; i++) MM.advance(S.G); document.querySelectorAll('#modal.on').forEach(m => m.classList.remove('on')); S.view = 'home'; UI.render(); return MM.serialize(S.G).length; }, days);
  const status = p => p.evaluate(() => ({ st: MM.UI.S.sv.st, where: MM.UI.S.sv.where, day: MM.UI.S.sv.day, why: MM.UI.S.sv.why, text: (document.getElementById('savest') || {}).textContent || '' }));
  const sig = p => p.evaluate(() => { const s = MM.serialize(MM.UI.S.G); let h = 0; for (let i = 0; i < s.length; i += 1) h = (h * 31 + s.charCodeAt(i)) | 0; return s.length + ':' + h; });

  let p = await page(); await clear(p); await p.close(); p = await page();
  /* A 작은 판 */
  await newGame(p, 252); await p.evaluate(() => MM.UI.save(true)); await idle(p); const sA = await sig(p), stA = await status(p);
  const where = await p.evaluate(async () => ({ ls: !!localStorage.getItem(MM.UI.KEY), idb: !!(await MM.SaveStore.read(MM.UI.KEY, 'main')) }));
  ok(stA.st === 'ok' && where.ls && where.idb, `A 작은 판 저장: localStorage ${where.ls} · 대용량 저장소 ${where.idb} · 표시 「${stA.text.slice(0, 40)}」`);
  await p.reload(); await p.waitForFunction(() => MM.UI.S.G && MM.UI.saveIdle()); ok(await sig(p) === sA, 'A 새로고침 뒤 같은 상태(저장 전체 비교)');

  /* B 큰 판 */
  const BIG = opt('--big');
  if (BIG && fs.existsSync(BIG)) {
    const raw = fs.readFileSync(BIG, 'utf8');
    const b = await p.evaluate(async raw => { const UI = MM.UI, S = UI.S; let a = performance.now(); UI.setGame(MM.restore(raw)); const restoreMs = performance.now() - a; document.querySelectorAll('#modal.on').forEach(m => m.classList.remove('on')); S.view = 'home'; UI.render();
      const lt = []; const po = new PerformanceObserver(l => l.getEntries().forEach(e => lt.push(e.duration))); try { po.observe({ type: 'longtask', buffered: false }); } catch (e) { }
      a = performance.now(); const s0 = MM.serialize(S.G); const serMs = performance.now() - a;
      a = performance.now(); UI.save(true); const syncMs = performance.now() - a; const st0 = S.sv.st;
      while (!UI.saveIdle()) await new Promise(r => setTimeout(r, 20)); const totalMs = performance.now() - a; po.disconnect();
      a = performance.now(); const r = await MM.SaveStore.read(UI.KEY, 'main'); const readMs = performance.now() - a;
      return { len: s0.length, restoreMs: Math.round(restoreMs), serializeMs: Math.round(serMs), saveCallMs: Math.round(syncMs), stDuring: st0, commitTotalMs: Math.round(totalMs), longTasks: lt.map(Math.round), idbReadMs: Math.round(readMs), readOk: !!(r && r.ok && r.data.length === s0.length), st: S.sv.st, where: S.sv.where, lsHasThisDay: (() => { try { const m = JSON.parse(localStorage.getItem(UI.KEY + '-meta')); return m && m.day === S.G.M.day; } catch (e) { return false; } })() }; }, raw);
    res.big = b; console.log('      큰 판', JSON.stringify(b));
    ok(b.readOk && b.st === 'ok' && b.where === 'idb' && b.stDuring === 'saving', `B 큰 판 ${Math.round(b.len / 1048576)}MB 대용량 저장소 저장 성공 · 쓰는 동안 「저장 중」 · 압축 없음`);
    const sB = await sig(p); await p.reload(); await p.waitForFunction(() => MM.UI.S.G && MM.UI.saveIdle(), null, { timeout: 120000 });
    ok(await sig(p) === sB, 'B 새로고침 뒤 대용량 저장소에서 같은 상태로 복원');
    const bootSrc = await p.evaluate(() => MM.UI.S.sv.where); ok(bootSrc === 'idb', 'B 시작할 때 대용량 저장소를 골랐다(오래된 localStorage 본보다 최신)');
  } else console.log('      (B 건너뜀: --big 저장 파일 없음)');

  /* C 옛 빌드 저장 */
  await clear(p); await p.reload(); await p.waitForFunction(() => MM.UI.S.sv.lockKnown);
  const old = await p.evaluate(() => { const G = MM.newGame({ seed: 77, camp: 'free', diff: 'normal' }); for (let i = 0; i < 300; i++) MM.advance(G); const raw = MM.serialize(G); localStorage.setItem(MM.UI.KEY, raw); return raw.length; });
  await p.reload(); await p.waitForFunction(() => MM.UI.S.G && MM.UI.saveIdle()); const cDay = await p.evaluate(() => MM.UI.S.G.M.day);
  await p.evaluate(() => MM.UI.save(true)); await idle(p); const cIdb = await p.evaluate(async () => !!(await MM.SaveStore.read(MM.UI.KEY, 'main')));
  ok(cDay > 0 && cIdb, `C 옛 빌드 평문 저장(메타 없음) 자동 인식 → 다음 저장부터 대용량 저장소에도 (${Math.round(old / 1024)}KB)`);
  await clear(p); await p.evaluate(() => { const G = MM.newGame({ seed: 78, camp: 'free', diff: 'normal' }); for (let i = 0; i < 200; i++) MM.advance(G); MM.UI.S.G = null; localStorage.setItem(MM.UI.KEY, MM.pack(MM.serialize(G))); });   // S.G=null: 새로 연 브라우저처럼(떠날 때 저장이 심어 둔 옛 저장을 덮지 않게)
  await p.reload(); await p.waitForFunction(() => MM.UI.S.G && MM.UI.saveIdle()); ok(await p.evaluate(() => MM.UI.S.G.M.seed === 78), 'C 옛 빌드 압축(MMZ1) 저장 자동 인식');

  /* D 손상된 최신본 */
  await newGame(p, 100); await p.evaluate(() => MM.UI.save(true)); await idle(p); const dPrev = await p.evaluate(() => MM.UI.S.G.M.day);
  await p.evaluate(() => { for (let i = 0; i < 30; i++) MM.advance(MM.UI.S.G); MM.UI.save(true); }); await idle(p);
  await p.evaluate(async () => { MM.UI.S.G = null; localStorage.removeItem(MM.UI.KEY); const r = await MM.SaveStore.read(MM.UI.KEY, 'main'); await MM.SaveStore.put(MM.UI.KEY, 'main', r.data.slice(0, r.data.length >> 1), { day: r.day }); });   // 반쯤 잘린 최신본(검사값은 잘린 것 기준으로 맞음 → JSON 오류)
  await p.reload(); await p.waitForFunction(() => MM.UI.S.G && MM.UI.saveIdle());
  const d = await p.evaluate(async () => ({ day: MM.UI.S.G.M.day, rescue: !!(await MM.SaveStore.get(MM.UI.KEY, 'rescue')) }));
  ok(d.day === dPrev && d.rescue, `D 잘린 최신본 → 직전 저장(게임 ${d.day}일)으로 복구 · 원본은 rescue에 보관`);
  await p.evaluate(async () => { const db = await new Promise(r => { const q = indexedDB.open('market-masters'); q.onsuccess = () => r(q.result); }); MM.UI.S.G = null; await new Promise(r => { const t = db.transaction('saves', 'readwrite'), st = t.objectStore('saves'), g = st.get(MM.UI.KEY + ':main'); g.onsuccess = () => { const x = g.result; x.data = x.data.replace(/"seed":\d+/, '"seed":1'); st.put(x, MM.UI.KEY + ':main'); }; t.oncomplete = r; }); db.close(); await MM.SaveStore.close(); localStorage.removeItem(MM.UI.KEY); });   // 검사값과 맞지 않게 바뀐 최신본
  await p.reload(); await p.waitForFunction(() => MM.UI.S.G && MM.UI.saveIdle()); ok(await p.evaluate(() => MM.UI.S.G.M.seed === 20261206), 'D 검사값이 맞지 않는 최신본은 쓰지 않고 다른 칸으로 복구');

  /* E 저장 공간 부족 · 트랜잭션 실패 */
  for (const kind of ['QuotaExceededError', 'abort']) {
    await newGame(p, 60); await p.evaluate(() => MM.UI.save(true)); await idle(p);
    const before = await p.evaluate(async () => (await MM.SaveStore.read(MM.UI.KEY, 'main')).data.length);
    const e = await p.evaluate(async kind => { const UI = MM.UI, S = UI.S; for (let i = 0; i < 20; i++) MM.advance(S.G); const put0 = IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put = function (v, k) { if (String(k).endsWith(':main')) { if (kind === 'abort') { this.transaction.abort(); return put0.call(this, v, k + ':never'); } throw new DOMException('quota', 'QuotaExceededError'); } return put0.apply(this, arguments); };
      S.bigSave = true; const ls0 = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === UI.KEY) throw new DOMException('full', 'QuotaExceededError'); return ls0.apply(this, arguments); };   // localStorage도 가득 찬 상태
      UI.save(true); while (!UI.saveIdle()) await new Promise(r => setTimeout(r, 20)); IDBObjectStore.prototype.put = put0; Storage.prototype.setItem = ls0;
      const r = await MM.SaveStore.read(UI.KEY, 'main'); return { st: S.sv.st, why: S.sv.why, text: document.getElementById('savest').textContent, mainLen: r && r.ok ? r.data.length : -1 }; }, kind);
    ok(e.st === 'fail' && e.mainLen === before && /실패/.test(e.text) && /다시 시도/.test(e.text), `E ${kind}: 「${e.text.slice(0, 46)}…」 · 직전 정상본 그대로(${e.mainLen === before})`);
    await p.evaluate(() => { MM.UI.S.bigSave = false; MM.UI.save(true); }); await idle(p); ok((await status(p)).st === 'ok', `E ${kind} 뒤 다시 시도 → 저장 정상`);
  }

  /* F 저장 도중 탭 닫기 */
  if (BIG && fs.existsSync(BIG)) {
    await p.evaluate(raw => { const UI = MM.UI; UI.setGame(MM.restore(raw)); UI.save(true); }, fs.readFileSync(BIG, 'utf8')); await idle(p);
    const rawSig = q => q.evaluate(async () => { const s = MM.serialize(MM.UI.S.G); let h = 0; for (let i = 0; i < s.length; i += 1) h = (h * 31 + s.charCodeAt(i)) | 0; return s.length + ':' + h; });
    const sOld = await p.evaluate(async () => { const r = await MM.SaveStore.read(MM.UI.KEY, 'main'); const s = r.data; let h = 0; for (let i = 0; i < s.length; i += 1) h = (h * 31 + s.charCodeAt(i)) | 0; return s.length + ':' + h; }); const p2 = await page(); await p.close();          // 두 번째 탭이 주인이 되지 않게 첫 탭을 닫기 전에 연다 → 읽기 전용
    await p2.evaluate(() => MM.UI.claimWriter(true)); await p2.waitForFunction(() => MM.UI.S.G); await p2.evaluate(() => { const S = MM.UI.S; for (let i = 0; i < 5; i++) MM.advance(S.G); S.bigSave = true; const s = MM.serialize(S.G); MM.UI.save(true); let h = 0; for (let i = 0; i < s.length; i += 1) h = (h * 31 + s.charCodeAt(i)) | 0; window.__sNew = s.length + ':' + h; });
    const sNew = await p2.evaluate(() => window.__sNew); await p2.close({ runBeforeUnload: false });       // 쓰는 도중에 닫는다
    p = await page(); await p.waitForFunction(() => MM.UI.S.G, null, { timeout: 120000 });
    const sNow = await p.evaluate(async () => { const r = await MM.SaveStore.read(MM.UI.KEY, 'main'); const s = r.data; let h = 0; for (let i = 0; i < s.length; i += 1) h = (h * 31 + s.charCodeAt(i)) | 0; return s.length + ':' + h; });   // 저장된 원문 그대로 비교(불러온 뒤 화면이 붙이는 표시 값은 빼고)
    const fOk = await p.evaluate(() => MM.UI.S.G.M.day > 0 && MM.UI.S.sv.st === 'ok');
    ok(fOk && (sNow === sOld || sNow === sNew), `F 저장 도중 탭을 닫아도 다시 열면 온전한 판(저장 원문이 ${sNow === sNew ? '새것' : sNow === sOld ? '옛것' : '어느 쪽과도 다름'}과 같음) · 정상 불러오기`);
  } else { console.log('      (F 건너뜀: --big 저장 파일 없음)'); }

  /* G 연속 저장 */
  await newGame(p, 50); const g = await p.evaluate(async () => { const UI = MM.UI, S = UI.S; let maxIn = 0; const c0 = MM.SaveStore.commit; let live = 0; MM.SaveStore.commit = async function () { live++; maxIn = Math.max(maxIn, live); try { return await c0.apply(this, arguments); } finally { live--; } };
    for (let i = 0; i < 10; i++) { MM.advance(S.G); S.bigSave = true; UI.save(true); } while (!UI.saveIdle()) await new Promise(r => setTimeout(r, 20)); MM.SaveStore.commit = c0;
    const r = await MM.SaveStore.read(UI.KEY, 'main'); return { day: S.G.M.day, saved: r.day, maxIn }; });
  ok(g.saved === g.day && g.maxIn === 1, `G 연속 저장 10번: 마지막 상태(게임 ${g.saved}일)가 남음 · 동시에 쓴 수 ${g.maxIn}`);

  /* H 여러 탭 */
  const p3 = await page(); await p3.waitForTimeout(300); const h3 = await status(p3); const h1 = await status(p);
  ok(h3.st === 'readonly' && /다른 탭/.test(h3.text) && h1.st !== 'readonly', `H 두 번째 탭은 읽기 전용 「${h3.text.slice(0, 30)}…」`);
  const before3 = await p.evaluate(async () => (await MM.SaveStore.read(MM.UI.KEY, 'main')).seq);
  await p3.evaluate(() => { const S = MM.UI.S; if (S.G) { MM.advance(S.G); MM.UI.save(true); } }); await p3.waitForTimeout(300);
  ok(await p.evaluate(async () => (await MM.SaveStore.read(MM.UI.KEY, 'main')).seq) === before3, 'H 읽기 전용 탭의 저장 요청은 아무것도 쓰지 않는다');
  await p3.evaluate(() => MM.UI.act.saveTakeover()); await p3.waitForTimeout(800); const h3b = await status(p3), h1b = await status(p);
  ok(h3b.st !== 'readonly' && h1b.st === 'readonly', `H 「이 탭에서 이어하기」 → 두 번째 탭이 저장 · 첫 탭은 읽기 전용`);
  await p3.close(); await p.close(); p = await page();

  /* I 화면 숨김 */
  await newGame(p, 30); const i0 = await p.evaluate(async () => (await MM.SaveStore.read(MM.UI.KEY, 'main') || {}).seq || 0);
  await p.evaluate(() => { MM.advance(MM.UI.S.G); Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }); await idle(p);
  ok(await p.evaluate(async () => (await MM.SaveStore.read(MM.UI.KEY, 'main')).day === MM.UI.S.G.M.day), 'I 화면을 숨기면 즉시 저장(백그라운드 전환)');

  /* S 합성 데이터 — 저장소 자체 한계 */
  if (A.includes('--synthetic')) {
    res.synthetic = [];
    for (const mb of [10, 25, 50, 100]) {
      const r = await p.evaluate(async mb => { const n = mb * 1048576, chunk = 'x'.repeat(1 << 20).split('').map((c, i) => String.fromCharCode(48 + ((i * 7919) % 75))).join(''); let s = ''; while (s.length < n) s += chunk; s = s.slice(0, n);
        let a = performance.now(); const w = await MM.SaveStore.put('synthetic-test', 'main', s, {}); const wMs = performance.now() - a; a = performance.now(); const r = await MM.SaveStore.read('synthetic-test', 'main'); const rMs = performance.now() - a;
        const ok = !!(w.ok && r && r.ok && r.data.length === n); await MM.SaveStore.del('synthetic-test', 'main'); const heap = performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null; s = null; return { mb, ok, writeMs: Math.round(wMs), readMs: Math.round(rMs), why: w.reason || null, heapMB: heap }; }, mb);
      res.synthetic.push(r); ok(r.ok, `S 합성 ${mb}MB: 쓰기 ${r.writeMs}ms · 읽기 ${r.readMs}ms · 힙 ${r.heapMB}MB${r.why ? ' · ' + r.why : ''}`);
    }
    const est = await p.evaluate(() => MM.SaveStore.estimate()); console.log('      저장소 추정 한도', est ? `${Math.round(est.quota / 1048576)}MB` : '알 수 없음');
  }
  ok(errs.length === 0, `콘솔 오류 ${errs.length}` + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  if (opt('--out')) fs.writeFileSync(opt('--out'), JSON.stringify(res, null, 1));
  console.log(fail ? `실패 ${fail}건` : '모두 통과'); await br.close(); srv.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
