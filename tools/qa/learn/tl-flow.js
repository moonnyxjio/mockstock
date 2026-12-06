/* 배움터 브라우저 시험 — 실행: node tools/qa/learn/tl-flow.js  (PLAYWRIGHT=경로 로 playwright 위치 지정 가능)
   신규 유저(처음이에요) 12단계를 실제 클릭으로 끝까지 · 저장/새로고침 이어하기 · 이전/건너뛰기/나중에/끝내기 · 주식은 알아요 · 바로 시작 ·
   기존 저장(P.tut 없음) · 도움말 재실행 · 모바일 폭(390px). 콘솔 오류가 하나라도 나면 실패. */
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const ROOT = path.resolve(__dirname, '../../..'), OUT = process.env.OUT || require('os').tmpdir();
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.json': 'application/json' };
const server = http.createServer((req, res) => { const rel = path.normalize(decodeURIComponent(req.url.split('?')[0])).replace(/^[/\\]+/, '') || 'index.html', f = path.join(ROOT, rel); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
let failed = 0; const ok = (c, m) => { console.log((c ? 'ok    ' : 'FAIL  ') + m); if (!c) failed++; };
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const BASE = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  async function open(vp) {
    const ctx = await browser.newContext({ viewport: vp }), page = await ctx.newPage(), errors = [];
    await ctx.route('**/*', r => (r.request().url().startsWith(BASE) ? r.continue() : r.abort()));
    page.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|net::/.test(m.text())) errors.push(m.text()); }); page.on('pageerror', e => errors.push(String(e)));
    await page.goto(BASE, { waitUntil: 'load' }); await page.waitForTimeout(900); return { ctx, page, errors };
  }
  const tut = page => page.evaluate(() => { const t = MM.UI.S.P && MM.UI.S.P.tut; return t ? { i: t.i, k: t.steps[t.i], st: t.st, done: Object.keys(t.done), skip: Object.keys(t.skip), mode: t.mode } : null; });
  const click = async (page, sel) => { await page.click(sel); await page.waitForTimeout(250); };
  const closeModals = async page => { for (let i = 0; i < 8; i++) { if (!(await page.$('#modal.on'))) return; const b = await page.$('#modal.on .f button:last-child'); if (!b) return; await b.click(); await page.waitForTimeout(150); } };

  /* ═══ A. 신규 유저 · 데스크톱: 12단계를 실제 조작으로 */
  { const { ctx, page, errors } = await open({ width: 1280, height: 860 }); const t0 = Date.now();
    ok(await page.$('[data-act="onbStart"]') && await page.$('[data-act="lnStartPro"]') && await page.$('[data-act="lnStartNow"]'), 'A 시작 화면: 처음이에요 · 주식은 알아요 · 바로 시작');
    await click(page, '[data-act="onbStart"]'); await page.waitForTimeout(500);
    ok(!(await page.$('#modal.on')), 'A 환영 창 없이 바로 시작 (닫아야 하는 팝업 없음)');
    let s = await tut(page); ok(s && s.k === 'cash' && s.mode === 'full', 'A 1단계 현금과 순자산');
    ok(await page.$('#ln-card.on'), 'A 튜토리얼 카드 보임'); ok(!(await page.isVisible('#onb')), 'A 옛 가이드 카드 숨김');
    ok(await page.$('#top .nwm.ln-hi'), 'A 순자산 강조');
    await click(page, '[data-act="lnOk"]'); s = await tut(page); ok(s.k === 'find', 'A 2단계 기업 찾기');
    ok(await page.$('#side .nav[data-v="market"].ln-hi'), 'A MARKET 메뉴 강조');
    await click(page, '#side .nav[data-v="market"]'); s = await tut(page); ok(s.k === 'find', 'A 메뉴만 열어서는 완료 안 됨(종목을 직접 골라야)');
    await click(page, '#alist .li:nth-child(3)'); s = await tut(page); ok(s.k === 'price', 'A 종목을 고르면 3단계 주가와 등락률');
    await click(page, '[data-k="mk.range"][data-v="1Y"]'); s = await tut(page); ok(s.k === 'research', 'A 기간 버튼 → 4단계 리서치');
    await click(page, '.qhead [data-act="research"]'); s = await tut(page); ok(s.k === 'fund', 'A 분석 버튼 → 5단계 기업 체력');
    ok(await page.$('#ln-brief'), 'A 판단 도우미 표시'); const qs = await page.$$eval('#ln-brief .ln-q', x => x.length); ok(qs === 6, 'A 판단 도우미 질문 6개 (' + qs + ')');
    const brief = await page.textContent('#ln-brief'); ok(!/undefined|NaN|\{\w+\}/.test(brief), 'A 판단 도우미에 빈 값 · 미치환 없음');
    await click(page, '#ln-brief [data-act="lnQ"][data-k="q3"]'); s = await tut(page); ok(s.k === 'qty', 'A 질문 펼치기 → 6단계 수량');
    ok(await page.$('#ln-card [data-act="pick"]'), 'A 리서치에서 주문창으로 가는 버튼(이동만)');
    await click(page, '#ln-card [data-act="pick"]'); ok(await page.evaluate(() => MM.UI.S.view) === 'market', 'A 주문창으로 이동');
    const tr0 = await page.evaluate(() => MM.UI.S.P.trades.length); ok(tr0 === 0, 'A 튜토리얼이 대신 매수하지 않음');
    await click(page, '[data-act="qpct"][data-p="10"]'); s = await tut(page); ok(s.k === 'buy', 'A 10% 버튼 → 7단계 매수');
    ok(await page.$('#tk-go.ln-hi'), 'A 매수 버튼 강조');
    await click(page, '#tk-go'); s = await tut(page); ok(s.k === 'hold', 'A 매수 체결 → 8단계 보유');
    const firstBuy = (Date.now() - t0) / 1000; ok(firstBuy < 180, `A 첫 매수까지 ${firstBuy.toFixed(1)}초 (자동 클릭 기준, 3분 목표)`);
    await click(page, '#side .nav[data-v="portfolio"]'); s = await tut(page); ok(s.k === 'time', 'A PORTFOLIO → 9단계 시간');
    await click(page, '#top [data-act="adv"][data-n="5"]'); await closeModals(page); for (let g = 0; g < 4 && (await tut(page)).k === 'time'; g++) { await click(page, '#top [data-act="adv"][data-n="1"]'); await closeModals(page); }
    s = await tut(page); ok(s.k === 'sell', 'A 5거래일 → 10단계 매도');
    await click(page, '#side .nav[data-v="market"]'); const sym = await page.evaluate(() => Object.keys(MM.UI.S.P.pos)[0]); await page.evaluate(s => MM.UI.act.pick({ dataset: { sym: s } }), sym); await page.waitForTimeout(200);
    await click(page, '[data-k="mk.side"][data-v="sell"]'); await click(page, '[data-act="qpct"][data-p="100"]'); await click(page, '#tk-go'); s = await tut(page); ok(s.k === 'spread', 'A 매도 → 11단계 분산');
    const sellT = (Date.now() - t0) / 1000; ok(sellT < 300, `A 매수~매도까지 ${sellT.toFixed(1)}초 (5분 목표)`);
    const realized = await page.evaluate(() => MM.UI.S.P.trades.filter(x => x.side === 'sell').map(x => x.pnl)); ok(realized.length === 1 && isFinite(realized[0]), 'A 실현손익 기록 ' + Math.round(realized[0]));
    await click(page, '[data-act="lnOk"]'); s = await tut(page); ok(s.k === 'risk', 'A 12단계 상장폐지');
    const rtxt = await page.textContent('#ln-card'); ok(!/\{\w+\}/.test(rtxt), 'A 카드 문장 치환 완료');
    await click(page, '[data-act="lnOk"]'); s = await tut(page); ok(s.st === 'done' && s.done.length === 12, 'A 완료 12/12');
    const onb = await page.evaluate(() => { const P = MM.UI.S.P; return { q: P.onb.q, fin: P.onb.fin, rw: P.tut.rw, open: MM.UI.isOpen('league') }; }); ok(onb.q === 5 && onb.fin === 1 && onb.rw === 1 && onb.open, 'A 옛 가이드 정리 · 보상 1회 · 메뉴 개방');
    ok(await page.$('#ln-card.on [data-act="lnSeen"]'), 'A 완료 카드'); await click(page, '[data-act="lnSeen"]'); ok(!(await page.$('#ln-card.on')), 'A 완료 카드 닫힘');
    await page.screenshot({ path: OUT + '/learn_A_done.png' });
    /* 재접속: 완료한 유저에게 다시 보이지 않음 */
    await page.waitForTimeout(600); await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(1200); await closeModals(page);
    ok(!(await page.$('#ln-card.on')) && !(await page.$('#ln-pill.on')), 'A 재접속 시 튜토리얼 다시 강제하지 않음');
    /* 도움말에서 다시 실행 — 보상은 다시 주지 않음 */
    await click(page, '#top [data-act="lnHelp"]'); ok(await page.$('#modal.on [data-act="lnRun"][data-v="full"]'), 'A 도움말(?)에서 재실행 버튼');
    const mods = await page.$$eval('#modal .ln-mods span', x => x.map(e => e.className)); ok(mods.length === 10 && mods.filter(c => c === 'on').length === 2, 'A 학습 모듈 10개 중 열림 2 · 준비 중 8');
    const xp0 = await page.evaluate(() => MM.UI.S.P.xp + MM.UI.S.P.lv * 1e6);
    await click(page, '#modal [data-act="lnRun"][data-v="full"]'); s = await tut(page); ok(s.st === 'run' && s.k === 'cash', 'A 재실행 1단계부터');
    for (let g = 0; g < 12; g++) { await click(page, '[data-act="lnSkip"]'); } s = await tut(page); ok(s.st === 'done', 'A 전부 건너뛰기 → 끝');
    ok(await page.evaluate(() => MM.UI.S.P.xp + MM.UI.S.P.lv * 1e6) === xp0, 'A 재실행 보상 없음');
    ok(errors.length === 0, 'A 콘솔 오류 없음 ' + errors.slice(0, 3).join(' | ')); await ctx.close(); }

  /* ═══ B. 중도 종료 · 이어하기 · 이전 · 나중에 · 언어 */
  { const { ctx, page, errors } = await open({ width: 1280, height: 860 });
    await click(page, '[data-act="onbStart"]'); await click(page, '[data-act="lnOk"]'); let s = await tut(page);
    await click(page, '[data-act="lnBack"]'); s = await tut(page); ok(s.k === 'cash', 'B 이전 단계');
    await click(page, '[data-act="lnSkip"]'); s = await tut(page); ok(s.k === 'find', 'B 건너뛰기 → 다음 단계 (이미 한 단계는 건너뜀으로 적지 않음)');
    await click(page, '[data-act="lnLang"]'); const en = await page.textContent('#ln-card'); ok(/Find a company/.test(en), 'B 영어 전환');
    await click(page, '[data-act="lnLang"]'); ok(/기업 찾기/.test(await page.textContent('#ln-card')), 'B 한국어 복귀');
    await click(page, '[data-act="lnLater"]'); ok(await page.$('#ln-pill.on') && !(await page.$('#ln-card.on')), 'B 나중에 → 작은 버튼');
    ok(!(await page.isVisible('#onb')), 'B 멈춘 동안 옛 가이드도 숨김');
    await page.waitForTimeout(600); await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(1200);
    s = await tut(page); ok(s && s.st === 'pause' && s.k === 'find', 'B 새로고침 뒤 진행 상태 복원(멈춤 · 2단계)');
    await click(page, '#ln-pill [data-act="lnResume"]'); s = await tut(page); ok(s.st === 'run' && s.k === 'find', 'B 이어하기');
    await click(page, '#ln-card [data-act="lnHide"]'); ok(!(await page.$('#ln-card p')), 'B 설명 접기'); await click(page, '#ln-card [data-act="lnHide"]'); ok(await page.$('#ln-card p'), 'B 설명 다시 보기');
    await click(page, '[data-act="lnQuit"]'); s = await tut(page); ok(s.st === 'quit' && !(await page.$('#ln-card.on')), 'B 끝내기 즉시(확인 창 없음)');
    ok(await page.evaluate(() => MM.UI.isOpen('research') && MM.UI.isOpen('portfolio') && MM.UI.isOpen('career')), 'B 끝낸 뒤 기본 메뉴 열림');
    await page.waitForTimeout(600); await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(1200);
    ok(!(await page.$('#ln-card.on')) && !(await page.$('#ln-pill.on')), 'B 끝낸 유저 재접속 시 다시 안 뜸');
    ok(errors.length === 0, 'B 콘솔 오류 없음 ' + errors.slice(0, 3).join(' | ')); await ctx.close(); }

  /* ═══ C. 주식은 알아요 · 바로 시작 */
  { const { ctx, page, errors } = await open({ width: 1280, height: 860 });
    await click(page, '[data-act="lnStartPro"]'); await page.waitForTimeout(400); let s = await tut(page);
    ok(s && s.mode === 'quick' && s.k === 'find', 'C 주식은 알아요 → 6단계 안내');
    ok(await page.evaluate(() => MM.UI.S.P.cfg.camp === 'free' && !MM.UI.S.P.onb), 'C 자유 플레이 · 메뉴 제한 없음');
    ok(!(await page.$('#modal.on')), 'C 환영 창 없음');
    await click(page, '[data-act="lnQuit"]'); ok(!(await page.$('#ln-card.on')), 'C 즉시 종료');
    await page.evaluate(() => { MM.UI.S.view = 'start'; MM.UI.render(); }); await page.waitForTimeout(200);
    await click(page, '[data-act="lnStartNow"]'); await page.waitForTimeout(300); await closeModals(page); s = await tut(page);
    ok(s && s.st === 'quit' && s.mode === 'none' && !(await page.$('#ln-card.on')), 'C 바로 시작 → 튜토리얼 없음');
    ok(await page.evaluate(() => MM.UI.S.P.cfg.camp === 'free'), 'C 바로 시작 = 자유 플레이');
    ok(errors.length === 0, 'C 콘솔 오류 없음 ' + errors.slice(0, 3).join(' | ')); await ctx.close(); }

  /* ═══ D. 모바일 폭 390 — 처음이에요 첫 매수까지 */
  { const { ctx, page, errors } = await open({ width: 390, height: 844 });
    await click(page, '[data-act="onbStart"]'); await page.waitForTimeout(300);
    const box = await page.$eval('#ln-card', e => { const r = e.getBoundingClientRect(); return { w: r.width, h: r.height, b: r.bottom }; }); ok(box.w <= 390 && box.h < 844 * 0.55, `D 카드 크기 ${Math.round(box.w)}×${Math.round(box.h)}`);
    ok(!(await page.$('#ln-card p')), 'D 좁은 화면은 설명 접힌 상태로 시작');
    await click(page, '[data-act="lnOk"]'); await click(page, '#side .nav[data-v="market"]'); await click(page, '#alist .li:nth-child(2)'); await click(page, '[data-k="mk.range"][data-v="1M"]');
    await click(page, '.qhead [data-act="research"]'); await click(page, '#ln-brief [data-act="lnQ"][data-k="q1"]'); await click(page, '#ln-card [data-act="pick"]');
    await click(page, '[data-act="qpct"][data-p="25"]'); await click(page, '#tk-go'); const s = await tut(page); ok(s.k === 'hold', 'D 모바일 폭에서 첫 매수까지 (' + s.k + ')');
    const ow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); ok(ow <= 1, 'D 가로 넘침 없음 ' + ow);
    await page.screenshot({ path: OUT + '/learn_D_mobile.png' });
    await page.evaluate(() => MM.UI.nav('research')); await page.waitForTimeout(300); await page.screenshot({ path: OUT + '/learn_D_brief.png', fullPage: false });
    ok(errors.length === 0, 'D 콘솔 오류 없음 ' + errors.slice(0, 3).join(' | ')); await ctx.close(); }

  /* ═══ E. 기존 유저(P.tut 없는 저장) — 튜토리얼이 끼어들지 않음 */
  { const { ctx, page, errors } = await open({ width: 1280, height: 860 });
    await page.evaluate(() => { const G = MM.newGame({ seed: 4242, camp: 'free', diff: 'normal' }); MM.UI.setGame(G); MM.UI.S.view = 'home'; MM.UI.save(true); MM.UI.render(); }); await page.waitForTimeout(800);
    await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(1200); await closeModals(page);
    ok(await page.evaluate(() => !!MM.UI.S.G && !MM.UI.S.P.tut), 'E 기존 저장 불러옴 · P.tut 없음');
    ok(!(await page.$('#ln-card.on')) && !(await page.$('#ln-pill.on')), 'E 튜토리얼 강제 없음');
    ok(await page.$('#top [data-act="lnHelp"]'), 'E 도움말 버튼 있음');
    await page.evaluate(() => MM.UI.nav('research')); await page.waitForTimeout(300); ok(await page.$('#ln-brief'), 'E 기존 유저도 판단 도우미 사용');
    ok(errors.length === 0, 'E 콘솔 오류 없음 ' + errors.slice(0, 3).join(' | ')); await ctx.close(); }

  await browser.close(); server.close(); console.log(failed ? `\n${failed} FAILED` : '\nALL OK'); process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
