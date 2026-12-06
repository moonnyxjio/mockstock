/* 알림 센터 · 결정 카드 화면 시험 (8.6.41) — node tools/qa/ntf/ui-ntf.js [폭...]
   게임 시작 → 결정 카드가 뜰 때까지 진행 → 「나중에 결정」 → 시간이 흐르는지 → HOME 미룬 결정 줄 → 다시 열어 결정
   → 알림 센터 각 탭 · 전체 읽음 · 설정 → 화면 글자에서 「0.0억」 · 「-0만」 같은 숫자 찾기 → 가로 넘침 · 콘솔 오류.
   브라우저 화면 폭 에뮬레이션일 뿐 실제 기기 시험이 아니다. */
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const ROOT = path.join(__dirname, '../../..'), SHOTS = path.join(ROOT, 'docs/shots');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png' };
const server = http.createServer((q, r) => { const rel = path.normalize(decodeURIComponent(q.url.split('?')[0])).replace(/^[/\\]+/, '') || 'index.html', f = path.join(ROOT, rel); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
let failed = 0; const ok = (c, m) => { console.log((c ? 'ok    ' : 'FAIL  ') + m); if (!c) failed++; };
const BADNUM = /(^|[^0-9.,])-?0\.0+억|-0만|(^|[\s(:])-0원|-0\.0+조/;
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const BASE = `http://127.0.0.1:${server.address().port}/`;
  const widths = process.argv.slice(2).map(Number).filter(Boolean); if (!widths.length) widths.push(1280, 390);
  const browser = await chromium.launch();
  for (const W of widths) {
    console.log(`── 폭 ${W}px`);
    const ctx = await browser.newContext({ viewport: { width: W, height: W > 600 ? 860 : 844 }, deviceScaleFactor: W > 600 ? 1 : 2 }), page = await ctx.newPage(), errors = [];
    await ctx.route('**/*', rt => rt.request().url().startsWith(BASE) ? rt.continue() : rt.abort());
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); page.on('pageerror', e => errors.push(String(e)));
    await page.goto(BASE); await page.waitForSelector('[data-act="onbStart"], [data-act="startGame"]', { timeout: 15000 }); await page.click('[data-act="onbStart"], [data-act="startGame"]'); await page.waitForTimeout(600);
    for (let i = 0; i < 10 && await page.$('#modal.on'); i++) { const b = await page.$('#modal.on .f button:last-child') || await page.$('#modal.on button'); if (!b) break; await b.click(); await page.waitForTimeout(150); }
    /* 결정 카드: 「모두 멈춤」으로 바꿔 카드가 뜰 때까지 진행 */
    const got = await page.evaluate(() => { const { S } = MM.UI, G = S.G; MM.ntfCfg(G, { dec: 'all' }); for (let i = 0; i < 252 * 4 && !G.P.pend; i++) { const r = MM.advance(G); if (r.out) MM.ntfIngest(G, r.out); } MM.ntfCfg(G, { dec: 'urgent' }); MM.UI.render(); return !!G.P.pend; });
    ok(got, '결정 카드가 생김');
    await page.evaluate(() => MM.UI.advance(1)); await page.waitForTimeout(300);
    ok(!!(await page.$('#modal.on [data-act="decLater"]')), '결정 카드에 「나중에 결정」'); ok(!!(await page.$('#modal.on [data-act="decIgnore"]')), '「무시 — 기본 대응」'); ok(!!(await page.$('#modal.on .dec-due')), '기한 · 미결정 시 결과 표시');
    const dueTxt = await page.$eval('#modal.on .dec-due', e => e.textContent); ok(/기한 .*거래일 남음/.test(dueTxt) && /미결정 시/.test(dueTxt), '기한 문구: ' + dueTxt.trim().slice(0, 70));
    await page.screenshot({ path: path.join(SHOTS, `ntf-${W}-decision.png`) });
    const ov1 = await page.$eval('#modal.on .dlg', e => e.scrollWidth - e.clientWidth); ok(ov1 <= 1, `결정 카드 가로 넘침 없음 (${ov1}px)`);
    const later = await page.$('#modal.on [data-act="decLater"]:not([disabled])'); ok(!!later, '「나중에 결정」 누를 수 있음');
    if (later) { await later.click(); await page.waitForTimeout(250); }
    const d0 = await page.evaluate(() => MM.UI.S.M.day); await page.evaluate(() => MM.UI.advance(5)); await page.waitForTimeout(250);
    for (let i = 0; i < 5 && await page.$('#modal.on [data-act="decLater"]'); i++) { const b = await page.$('#modal.on [data-act="decLater"]:not([disabled])') || await page.$('#modal.on [data-act="decIgnore"]'); await b.click(); await page.waitForTimeout(150); }
    const d1 = await page.evaluate(() => MM.UI.S.M.day); ok(d1 > d0, `미룬 뒤 시간이 흐름 (${d0} → ${d1})`);
    await page.evaluate(() => MM.UI.nav('home')); await page.waitForTimeout(250); ok(!!(await page.$('.dq-pn [data-act="decOpen"]')), 'HOME에 미룬 결정 줄');
    await page.screenshot({ path: path.join(SHOTS, `ntf-${W}-home.png`) });
    await page.click('.dq-pn [data-act="decOpen"]'); await page.waitForTimeout(200); const dbtn = await page.$('#modal.on [data-act="decide"]:not([disabled])'); ok(!!dbtn, '미룬 결정을 다시 열어 고를 수 있음');
    if (dbtn) { await dbtn.click(); await page.waitForTimeout(200); }
    ok(await page.evaluate(() => MM.decAudit(MM.UI.S.G).length === 0), '결정 상태 점검 0건');
    /* 알림을 쌓는다: 반년 진행(멈추면 결정 처리) */
    for (let k = 0; k < 6; k++) { await page.evaluate(() => MM.UI.advance(21)); await page.waitForTimeout(120); for (let i = 0; i < 8 && await page.$('#modal.on'); i++) { const b = await page.$('#modal.on [data-act="decIgnore"]') || await page.$('#modal.on .f button:last-child') || await page.$('#modal.on button'); if (!b) break; await b.click(); await page.waitForTimeout(100); } }
    const bell = await page.$('#top [data-act="ntf"]'); ok(!!bell, '상단 종 단추');
    if (bell) await bell.click(); await page.waitForTimeout(250); ok(!!(await page.$('#modal.on .ntf-tabs')), '알림 센터 열림');
    const n = await page.$$eval('#modal.on .ntf-i', l => l.length); ok(n > 0, `알림 목록 ${n}줄`);
    await page.screenshot({ path: path.join(SHOTS, `ntf-${W}-center.png`) });
    for (const t of ['all', 'imp', 'CRITICAL', 'NORMAL', 'SOCIAL', 'DIGEST', 'brief', 'cfg']) { await page.click(`#modal.on [data-act="ntfSet"][data-k="tab"][data-v="${t}"]`); await page.waitForTimeout(80); const ov = await page.$eval('#modal.on .dlg', e => e.scrollWidth - e.clientWidth); ok(ov <= 1, `탭 ${t} 가로 넘침 없음 (${ov}px)`); if (t === 'brief') await page.screenshot({ path: path.join(SHOTS, `ntf-${W}-brief.png`) }); if (t === 'cfg') await page.screenshot({ path: path.join(SHOTS, `ntf-${W}-cfg.png`) }); }
    await page.click('#modal.on [data-act="ntfSet"][data-k="tab"][data-v="all"]'); await page.click('#modal.on [data-act="ntfRead"][data-id="all"]'); await page.waitForTimeout(100);
    ok(await page.evaluate(() => MM.ntfUnread(MM.UI.S.G).all === 0), '전체 읽음');
    const go = await page.$('#modal.on [data-act="ntfGo"]'); if (go) { await go.click(); await page.waitForTimeout(250); ok(!(await page.$('#modal.on .ntf-tabs')), '바로 가기 → 관련 화면으로 이동'); }
    /* 화면 글자에서 틀린 숫자 찾기 */
    const bad = [];
    for (const v of ['home', 'portfolio', 'business', 'league', 'wealth', 'life', 'tax', 'career']) { await page.evaluate(x => MM.UI.nav(x), v); await page.waitForTimeout(200); const t = await page.$eval('#main', e => e.innerText).catch(() => ''); const m = t.split('\n').filter(l => BADNUM.test(l)); if (m.length) bad.push(v + ': ' + m.slice(0, 2).join(' / ')); }
    ok(!bad.length, '화면 숫자에 「0.0억」 · 「-0만」 없음' + (bad.length ? ' — ' + bad.join(' | ') : ''));
    ok(await page.evaluate(() => MM.ntfAudit(MM.UI.S.G).length === 0), '알림함 점검 0건');
    /* 저장 → 새로고침 → 알림함 · 미룬 결정 유지 */
    const before = await page.evaluate(() => { MM.UI.save(true); return JSON.stringify([MM.UI.S.P.ntf.items.length, (MM.UI.S.P.dq || []).length]); });
    await page.reload(); await page.waitForTimeout(1500); const after = await page.evaluate(() => MM.UI.S.P && MM.UI.S.P.ntf ? JSON.stringify([MM.UI.S.P.ntf.items.length, (MM.UI.S.P.dq || []).length]) : 'none');
    ok(before === after, `저장 · 새로고침 뒤 알림함 · 미룬 결정 유지 ${before} → ${after}`);
    ok(!errors.length, '콘솔 오류 없음' + (errors.length ? ' — ' + errors.slice(0, 3).join(' | ') : ''));
    await ctx.close();
  }
  await browser.close(); server.close(); console.log(failed ? `\n실패 ${failed}건` : '\n모두 통과'); process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
