/* 회사 결정 카드 · 누를 수 있는 토스트 화면 시험 (8.7.6) — node tools/qa/ntf/ui-bizdec.js [폭...]
   Jane 플레이 버그: BUSINESS 2단계 회사 경영 중 문제 카드가 알림으로만 오고 선택 창이 안 열렸다 · 토스트를 눌러도 그냥 사라졌다.
   1) 회사를 세우고 화면의 시간 진행(UI.advance)으로 회사 카드가 생기면 결정 창이 바로 열리는지(등급 무관)
   2) 미룬 결정 토스트를 누르면 결정 창이 열리는지 3) 옛 저장에 미뤄져 있던 회사 카드가 사업 화면에 보이고 열리는지.
   브라우저 화면 폭 에뮬레이션일 뿐 실제 기기 시험이 아니다. */
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const ROOT = path.join(__dirname, '../../..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png' };
const server = http.createServer((q, r) => { const rel = path.normalize(decodeURIComponent(q.url.split('?')[0])).replace(/^[/\\]+/, '') || 'index.html', f = path.join(ROOT, rel); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
let failed = 0; const ok = (c, m) => { console.log((c ? 'ok    ' : 'FAIL  ') + m); if (!c) failed++; };
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const BASE = `http://127.0.0.1:${server.address().port}/`;
  const widths = process.argv.slice(2).map(Number).filter(Boolean); if (!widths.length) widths.push(1280, 390);
  const browser = await chromium.launch();
  for (const W of widths) {
    console.log(`── 폭 ${W}px`);
    const ctx = await browser.newContext({ viewport: { width: W, height: W > 600 ? 860 : 844 } }), page = await ctx.newPage(), errors = [];
    await ctx.route('**/*', rt => rt.request().url().startsWith(BASE) ? rt.continue() : rt.abort());
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); page.on('pageerror', e => errors.push(String(e)));
    await page.goto(BASE); await page.waitForSelector('[data-act="onbStart"], [data-act="startGame"]', { timeout: 15000 }); await page.click('[data-act="onbStart"], [data-act="startGame"]'); await page.waitForTimeout(600);
    for (let i = 0; i < 10 && await page.$('#modal.on'); i++) { const b = await page.$('#modal.on .f button:last-child') || await page.$('#modal.on button'); if (!b) break; await b.click(); await page.waitForTimeout(150); }
    /* 1) 회사 세우기 → 화면 진행으로 회사 카드까지 */
    const st = await page.evaluate(() => { const { S } = MM.UI, G = S.G; MM.flow(G.P, G.M, 8000e8 - G.P.cash); const f = MM.bizFound(G, { mk: 'soft', name: '결정시험', tick: 'DECT', cap: 300e8 }); MM.UI.closeModal();
      const urg = []; for (let i = 0; i < 3000; i++) { if (G.P.pend && !G.P.pend.biz) MM.decide(G, G.P.pend.def); MM.UI.closeModal(); MM.UI.advance(1); if (G.P.pend && G.P.pend.biz) { urg.push(G.P.pend.urg); if (G.P.pend.urg !== '긴급') break; MM.decide(G, G.P.pend.def); } }
      return { found: f.ok, urg, pend: G.P.pend ? { biz: G.P.pend.biz, urg: G.P.pend.urg } : null, dqBiz: (G.P.dq || []).filter(d => d.biz).length }; });
    ok(st.found, '회사 설립'); ok(st.pend && st.pend.biz, `회사 카드가 열린 채 멈춤 (${st.pend ? st.pend.urg : '없음'} · 앞서 본 등급 ${st.urg.join(',') || '-'})`); if (st.pend && st.pend.urg === '긴급') console.log('note  이 회차는 긴급 카드만 나옴 — 전략·운영 카드는 tests/notify.test.js 고정 시드에서 확인'); ok(st.dqBiz === 0, '미룬 결정에 회사 카드 없음');
    await page.waitForTimeout(200);
    ok(!!(await page.$('#modal.on [data-act="decide"]')), '회사 결정 창에 선택지 단추');
    ok(/경영 결정/.test(await page.$eval('#modal.on', e => e.textContent)), '「경영 결정」 창');
    await page.click('#modal.on [data-act="decide"]'); await page.waitForTimeout(300);
    ok(!(await page.evaluate(() => MM.UI.S.P.pend)), '선택지를 누르면 결정됨');
    for (let i = 0; i < 6 && await page.$('#modal.on'); i++) { const b = await page.$('#modal.on .f button:last-child'); if (!b) break; await b.click(); await page.waitForTimeout(120); }
    /* 2) 미룬 결정(시장 카드) 토스트를 누르면 결정 창이 열린다 */
    const t = await page.evaluate(() => { const { S } = MM.UI, G = S.G; for (let i = 0; i < 1500; i++) { if (G.P.pend) MM.decide(G, G.P.pend.def); const r = MM.advance(G), e = r.out.find(x => x.k === 'dec' && x.dq); if (e) { document.querySelector('#toasts').innerHTML = ''; MM.UI.deliver([e]); return { id: e.dq, m: e.m }; } } return null; });
    ok(!!t, '미룬 결정 알림 생김' + (t ? ': ' + t.m.slice(0, 60) : ''));
    if (t) { const el = await page.$('#toasts .toast.go'); ok(!!el, '토스트에 바로 가기 표시'); if (el) { await el.click(); await page.waitForTimeout(250); }
      ok(!!(await page.$('#modal.on [data-act="decide"]')), '토스트를 누르면 결정 창이 열림'); ok(await page.evaluate(id => MM.UI.S.P.pend && MM.UI.S.P.pend.id === id, t.id), '열린 카드가 그 결정');
      await page.click('#modal.on [data-act="decLater"]'); await page.waitForTimeout(200); }
    /* 3) 옛 저장(8.7.1~8.7.5)에 미뤄진 회사 카드 → 사업 화면 줄에서 열기 */
    const old = await page.evaluate(() => { const { S } = MM.UI, G = S.G, c = MM.ensureBiz(G.P).cos.find(x => x.owner === 'me' && !x.dead); const k = MM.BOARD_KEYS.find(k => { try { return MM.boardCard(G, c, k, {}); } catch (e) { return false; } });
      if (!k) return null; const D = MM.boardCard(G, c, k, {}); D.exp = G.M.day + 10; (G.P.dq || (G.P.dq = [])).push(D); const o = G.P.onb; if (o && o.open) o.open.business = 1; MM.UI.nav("business"); return D.id; });
    if (old) { await page.waitForTimeout(300); const b = await page.$(`.dq-pn [data-act="decOpen"][data-id="${old}"]`); ok(!!b, '사업 화면에 기다리는 경영 결정 줄'); if (b) { await b.click(); await page.waitForTimeout(250); ok(await page.evaluate(id => MM.UI.S.P.pend && MM.UI.S.P.pend.id === id, old), '줄에서 누르면 그 카드가 열림'); } }
    else ok(false, '시험용 회사 카드를 만들지 못함');
    ok(!errors.length, '콘솔 오류 없음' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
    await ctx.close();
  }
  await browser.close(); server.close(); console.log(failed ? `실패 ${failed}건` : '모두 통과'); process.exit(failed ? 1 : 0);
})();
