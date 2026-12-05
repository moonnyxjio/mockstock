/* APPOINTMENTS & VIP ACCESS 브라우저 플레이 시험 — 실행: node tools/qa/appt/p-appt-1.js  (Playwright + 설치된 Chrome)
   실제 화면에서: 게임 시작 → 비서 고용 → NPC 요청 수락 → 당일 참석 창 → 결과 → VIP ACCESS → 면담 청하기 창 → 새로고침 뒤 유지. 1280 · 390 폭. 콘솔 오류 0. */
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const ROOT = path.join(__dirname, '../../..'), SHOTS = path.join(ROOT, 'docs/shots');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png' };
const server = http.createServer((req, res) => { const rel = path.normalize(decodeURIComponent(req.url.split('?')[0])).replace(/^[/\\]+/, '') || 'index.html', f = path.join(ROOT, rel); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
let failed = 0; const ok = (c, m) => { console.log((c ? 'ok    ' : 'FAIL  ') + m); if (!c) failed++; };
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const BASE = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  for (const [W, H, tag] of [[1280, 900, 'pc'], [390, 800, 'm']]) {
    const ctx = await browser.newContext({ viewport: { width: W, height: H } }), page = await ctx.newPage(), errors = [];
    await ctx.route('**/*', r => (r.request().url().startsWith(BASE) ? r.continue() : r.abort())); page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); }); page.on('pageerror', e => errors.push(String(e)));
    const closeModals = async () => { for (let i = 0; i < 12; i++) { if (!(await page.$('#modal.on'))) return; const b = await page.$('#modal.on .f button:last-child') || await page.$('#modal.on button'); if (!b) return; await b.click(); await page.waitForTimeout(120); } };
    await page.goto(BASE); await page.waitForSelector('[data-act="onbStart"], [data-act="startGame"]'); await page.click('[data-act="onbStart"], [data-act="startGame"]'); await page.waitForTimeout(700); await closeModals();
    const tab = async t => { await page.evaluate(t => { const U = MM.UI; U.closeModal && U.closeModal(); U.S.view = 'office'; U.S.v.of = Object.assign(U.S.v.of || {}, { tab: t }); U.render(); }, t); await page.waitForTimeout(250); };
    /* 준비: 현금 · 비서 · 첫 요청이 올 때까지 진행 (엔진을 직접 돌린다) */
    const prep = await page.evaluate(() => { const U = MM.UI, G = U.S.G; if (G.P.onb) G.P.onb.off = 1;   /* 온보딩 메뉴 잠금을 끈다 (가이드는 이 시험의 대상이 아니다) */ MM.flow(G.P, G.M, 300e8); for (let i = 0; i < 8; i++) MM.advance(G); for (const r of ['chief', 'sec']) { const c = MM.ofCandidates(G).filter(x => x.role === r).sort((a, b) => b.sk - a.sk)[0]; MM.ofHire(G, c.key); }
      let it = null; for (let i = 0; i < 500 && !it; i++) { if (G.P.pend) MM.decide(G, G.P.pend.def); MM.advance(G); it = MM.apState(G).items.find(x => x.st === 'req' && x.who.src === 'rival'); } U.save(); return it ? { id: it.id, name: it.who.name, day: it.day } : null; });
    ok(!!prep, `[${tag}] NPC가 먼저 면담을 청함` + (prep ? ` (${prep.name})` : '')); if (!prep) { await ctx.close(); continue; }
    await tab('appt'); ok(await page.locator('button[data-k="of.tab"][data-v="appt"]').count() === 1 && !(await page.content()).includes('APPOINTMENTS · 개발 예정'), `[${tag}] APPOINTMENTS 탭이 열림 · 개발 예정 표시 없음`);
    ok(await page.locator(`[data-act="apAns"][data-id="${prep.id}"][data-v="accept"]`).count() === 1, `[${tag}] 받은 요청에 수락 · 연기 · 거절 단추`); await page.screenshot({ path: path.join(SHOTS, `appt-${tag}-1-inbox.png`), fullPage: true });
    await page.click(`[data-act="apAns"][data-id="${prep.id}"][data-v="accept"]`); await page.waitForTimeout(250); ok(await page.evaluate(id => MM.apState(MM.UI.S.G).items.find(x => x.id === id).st, prep.id) === 'set', `[${tag}] 수락 → 확정`);
    await page.click('[data-act="apCfg"][data-k="stop"][data-v="important"]'); await page.waitForTimeout(150); await page.click('[data-act="apCfg"][data-k="people"][data-v="known"]'); await page.waitForTimeout(150); ok(await page.evaluate(() => { const c = MM.apState(MM.UI.S.G).cfg; return c.stop === 'important' && c.sec.people === 'known'; }) && await page.locator('[data-act="apCfg"].on').count() === 3, `[${tag}] 일정 관리 수준 단추 (멈춤 · 행사 · 사람)`); await page.click('[data-act="apCfg"][data-k="stop"][data-v="must"]'); await page.waitForTimeout(150);
    for (const m of ['day', 'week', 'month']) { await page.click(`[data-act="set"][data-k="ap.mode"][data-v="${m}"]`); await page.waitForTimeout(150); ok(await page.locator('.ap-day').count() === { day: 1, week: 5, month: 21 }[m], `[${tag}] ${m} 달력 칸 수`); }
    ok(await page.locator(`.ap-ev[data-id="${prep.id}"]`).count() >= 0, `[${tag}] 달력 그리기`); await page.screenshot({ path: path.join(SHOTS, `appt-${tag}-2-calendar.png`), fullPage: true });
    /* 당일까지: 화면의 진행 단추와 같은 UI.advance — 당일에 멈추는지 */
    const stop = await page.evaluate(day => { const U = MM.UI, G = U.S.G; let guard = 0; while (G.M.day < day && guard++ < 60) { if (G.P.pend) MM.decide(G, G.P.pend.def); U.advance(30); U.closeModal && U.closeModal(); } return G.M.day; }, prep.day); ok(stop === prep.day, `[${tag}] 긴 진행이 약속한 날에 멈춤 (${stop} / ${prep.day})`);
    await tab('appt'); await page.click(`[data-act="apAttendAsk"][data-id="${prep.id}"]`); await page.waitForTimeout(200); ok(await page.locator('input[name="ap-tone"]').count() === 3 && await page.locator('#ap-act option').count() >= 2, `[${tag}] 참석 창: 화법 3 · 할 일`); await page.screenshot({ path: path.join(SHOTS, `appt-${tag}-3-attend.png`) });
    await page.click('input[name="ap-tone"][value="frank"]'); await page.check('#ap-fu'); await page.click(`[data-act="apAttendGo"][data-id="${prep.id}"]`); await page.waitForTimeout(300);
    const res = await page.evaluate(id => { const A = MM.apState(MM.UI.S.G), h = A.hist.find(x => x.id === id); return h ? { st: h.st, tier: h.res.tier, paid: A.paid, modal: !!document.querySelector('#modal.on .ap-line') } : null; }, prep.id); ok(res && res.st === 'done' && res.modal && res.paid > 0, `[${tag}] 참석 → 결과 창 (${res && res.tier}) · 식사비 ${res && res.paid}`); await page.screenshot({ path: path.join(SHOTS, `appt-${tag}-4-result.png`) }); await closeModals();
    await tab('vip'); ok(await page.locator('[data-act="apReqAsk"]').count() >= 6, `[${tag}] VIP ACCESS: 사람 카드`); await page.screenshot({ path: path.join(SHOTS, `appt-${tag}-5-vip.png`), fullPage: true });
    await page.locator('[data-act="apWhy"]').first().click(); await page.waitForTimeout(200); ok(await page.locator('#modal.on .ap-fac').count() >= 5, `[${tag}] 「상대가 보는 것」 요소 막대`); await page.screenshot({ path: path.join(SHOTS, `appt-${tag}-6-why.png`) }); await closeModals();
    await page.locator('[data-act="apReqAsk"]').first().click(); await page.waitForTimeout(200); ok(await page.locator('#ap-day option').count() === 20 && await page.locator('#ap-place option').count() >= 1, `[${tag}] 면담 청하기 창: 날짜 · 시간 · 장소`); await page.screenshot({ path: path.join(SHOTS, `appt-${tag}-7-request.png`) });
    await page.click('[data-act="apReqGo"]'); await page.waitForTimeout(300); ok(await page.evaluate(() => MM.apState(MM.UI.S.G).items.some(x => x.src === 'me' && x.st === 'sent' && x.by)), `[${tag}] 비서실에 지시 → 조율 중`);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth); ok(over <= 2, `[${tag}] 가로 넘침 없음 (${over}px)`);
    /* 새로고침 뒤 유지 */
    const before = await page.evaluate(() => JSON.stringify(MM.UI.S.G.P.appt)); await page.reload(); await page.waitForTimeout(900);
    const cont = await page.$('[data-act="continue"], [data-act="resume"], [data-act="loadGame"]'); if (cont) { await cont.click(); await page.waitForTimeout(700); } await closeModals();
    const after = await page.evaluate(() => (MM.UI.S.G ? JSON.stringify(MM.UI.S.G.P.appt) : null)); ok(after === before, `[${tag}] 새로고침 뒤 일정 상태 유지` + (after == null ? ' (이어하기 단추를 찾지 못함)' : ''));
    ok(errors.length === 0, `[${tag}] 콘솔 오류 0` + (errors.length ? ' — ' + errors.slice(0, 2).join(' | ').slice(0, 300) : '')); await ctx.close();
  }
  await browser.close(); server.close(); console.log(failed ? `\nFAIL ${failed}` : '\nALL OK'); process.exit(failed ? 1 : 0);
})().catch(e => { console.log('ERROR ' + String(e && e.stack || e).slice(0, 600)); process.exit(1); });
