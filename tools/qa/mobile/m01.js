/* 폰 셸 · 시작 화면 정체성 화면 시험 (K-05 · K-06). 폭 흉내(Chromium) — 실기기 시험이 아니다.
   node tools/qa/mobile/m01.js   (PLAYWRIGHT=플레이라이트 경로, CHROME=크롬 실행 파일, OUT=스크린샷 폴더) */
const http = require('http'), fs = require('fs'), path = require('path'), ROOT = path.resolve(__dirname, '../../..');
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const OUT = process.env.OUT || require('os').tmpdir(); fs.mkdirSync(OUT, { recursive: true });
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { const rel = path.normalize(decodeURIComponent(q.url.split('?')[0])).replace(/^[/\\]+/, '') || 'index.html', f = path.join(ROOT, rel); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
const R = {}, FAIL = [];
const ok = (c, m) => { if (!c) FAIL.push(m); };
(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const B = `http://127.0.0.1:${srv.address().port}/`;
  const br = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  const open = async (W, H, touch) => { const ctx = await br.newContext({ viewport: { width: W, height: H }, hasTouch: !!touch, isMobile: !!touch, deviceScaleFactor: touch ? 2 : 1 }); const pg = await ctx.newPage(); pg._err = []; pg.on('pageerror', e => pg._err.push(String(e).slice(0, 200))); pg.on('console', m => { if (m.type() === 'error' && !/Failed to load|fonts\.g|ERR_/.test(m.text())) pg._err.push(m.text().slice(0, 200)); }); return { ctx, pg }; };
  const M = pg => pg.evaluate(() => { const r = e => e ? e.getBoundingClientRect() : null, top = r(document.querySelector('#top')), bar = r(document.querySelector('#mbar'));
    const vis = [...document.querySelectorAll('#top button, #mbar button')].filter(e => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0; });
    return { topH: top && Math.round(top.height), barH: bar && Math.round(bar.height), vh: innerHeight, overflow: document.documentElement.scrollWidth - innerWidth,
      sticky: getComputedStyle(document.querySelector('#top')).position, topBtnMin: vis.length ? Math.round(Math.min(...vis.map(e => e.getBoundingClientRect().height))) : null,
      wideEls: [...document.querySelectorAll('#view *, #modal *')].filter(e => { const b = e.getBoundingClientRect(); return b.width > 0 && b.right > innerWidth + 1 && !e.closest('[style*="overflow"], .tbw, .tape, .scroll, table, .tb, .seg') && getComputedStyle(e).position !== 'fixed'; }).slice(0, 3).map(e => e.className || e.tagName) }; });
  /* 1) 시작 화면 → 첫 투자 시작 */
  for (const [W, H, touch] of [[360, 780, 1], [390, 844, 1], [430, 932, 1], [768, 1024, 1], [1280, 860, 0]]) {
    const { ctx, pg } = await open(W, H, touch); await pg.goto(B); await pg.waitForTimeout(700);
    const st = await pg.evaluate(() => { const t = document.querySelector('#view').innerText; return { idEn: /THE ULTIMATE CAPITALISM SIMULATOR/.test(t), oldLine: /투자 게임/.test(t), paths: document.querySelectorAll('.id-p').length, title: document.title }; });
    await pg.screenshot({ path: `${OUT}/m_${W}_0start.png`, fullPage: true });
    await pg.click('.id-paths summary'); await pg.waitForTimeout(150); await pg.screenshot({ path: `${OUT}/m_${W}_0paths.png`, fullPage: true });
    const m0 = await M(pg);
    await pg.click('[data-act="onbStart"]'); await pg.waitForTimeout(900);
    for (let i = 0; i < 4 && await pg.$('#modal.on'); i++) { await pg.evaluate(() => MM.UI.closeModal()); await pg.waitForTimeout(80); }
    const m1 = await M(pg); await pg.screenshot({ path: `${OUT}/m_${W}_1first.png` });
    let mx = null, sheet = null, lockOk = null;
    if (W <= 760) {
      await pg.click('#top .m-tg'); await pg.waitForTimeout(150); mx = await M(pg); await pg.screenshot({ path: `${OUT}/m_${W}_2expanded.png` });
      mx.d1y = await pg.evaluate(() => [document.querySelector('#top .tc [data-n="252"]').disabled, document.querySelector('#top .m-x [data-n="252"]').disabled]);   // 원래 1년 단추와 복제 단추의 잠금이 같은지
      await pg.click('#top .m-tg'); await pg.waitForTimeout(100);
      lockOk = await pg.evaluate(() => [...document.querySelectorAll('#mbar [data-v]')].every(b => (b.dataset.act === 'navLk') === !(MM.UI.isOpen ? MM.UI.isOpen(b.dataset.v) : true)));   // 아래 바 잠금 = 가이드 잠금
      await pg.click('#mbar [data-act="mMenu"]'); await pg.waitForTimeout(200); sheet = await pg.evaluate(() => ({ items: document.querySelectorAll('#modal .m-mi').length, locked: document.querySelectorAll('#modal .m-mi.lk').length })); await pg.screenshot({ path: `${OUT}/m_${W}_3menu.png` });
      await pg.click('#modal .m-mi[data-v="news"]'); await pg.waitForTimeout(300); sheet.after = await pg.evaluate(() => ({ view: MM.UI.S.view, modal: document.querySelector('#modal').classList.contains('on') }));
      /* 스크롤해도 상단 바가 남는지 */
      await pg.evaluate(() => window.scrollTo(0, 600)); await pg.waitForTimeout(150); sheet.topAfterScroll = await pg.evaluate(() => Math.round(document.querySelector('#top').getBoundingClientRect().top));
      await pg.screenshot({ path: `${OUT}/m_${W}_4scrolled.png` });
    }
    R['start_' + W] = { st, m0, m1, mx, sheet, lockOk, err: pg._err.slice(0, 4) };
    ok(st.idEn && !st.oldLine && st.paths === 7, `${W} 시작 화면 문구`); ok(m0.overflow <= 0 && m1.overflow <= 0, `${W} 가로 넘침`); ok(!pg._err.length, `${W} 콘솔 오류 ${pg._err[0]}`);
    if (W <= 760) { ok(m1.topH <= 64, `${W} 상단 높이 ${m1.topH}`); ok(m1.barH >= 56, `${W} 아래 바`); ok(lockOk, `${W} 가이드 잠금 반영`); ok(sheet.after.view === 'news' && !sheet.after.modal, `${W} 메뉴 이동`); ok(sheet.topAfterScroll === 0, `${W} 상단 고정`); ok(mx.d1y[0] === mx.d1y[1], `${W} 1년 복제 단추 잠금 일치`); }
    else ok(!m1.barH, `${W} 데스크톱에 아래 바 없음`);
    await ctx.close();
  }
  /* 2) 자유 플레이 6개월 — 화면별 가로 넘침 (390) */
  for (const [W, H] of [[390, 844], [360, 780]]) {
    const { ctx, pg } = await open(W, H, 1); await pg.goto(B); await pg.waitForTimeout(600);
    await pg.evaluate(() => { const S = MM.UI.S; S.v.ng.more = true; S.v.ng.camp = 'free'; S.v.ng.seed = '7'; MM.UI.act.startGame(); }); await pg.waitForTimeout(600);
    for (let i = 0; i < 6 && await pg.$('#modal.on'); i++) { await pg.evaluate(() => MM.UI.closeModal()); await pg.waitForTimeout(60); }
    await pg.evaluate(() => { for (let i = 0; i < 6; i++) { MM.UI.advance(21); MM.UI.closeModal && MM.UI.closeModal(); } }); await pg.waitForTimeout(500);
    for (let i = 0; i < 10 && await pg.$('#modal.on'); i++) { await pg.evaluate(() => MM.UI.closeModal()); await pg.waitForTimeout(60); }
    const rec = {};
    for (const v of ['home', 'market', 'research', 'news', 'portfolio', 'business', 'career', 'league', 'wealth', 'life', 'shop', 'office', 'academy', 'talk', 'tax', 'people']) {
      await pg.evaluate(k => MM.UI.nav(k), v); await pg.waitForTimeout(250); const m = await M(pg); rec[v] = { ov: m.overflow, wide: m.wideEls, topH: m.topH };
      if (W === 390) await pg.screenshot({ path: `${OUT}/m_${W}_v_${v}.png` });
      ok(m.overflow <= 0, `${W} ${v} 가로 넘침 ${m.overflow}`);
    }
    /* 주문창 */
    await pg.evaluate(() => MM.UI.nav('market')); await pg.waitForTimeout(250); const ob = await pg.$('[data-act="order"]:not([disabled])');
    if (ob) { await ob.click(); await pg.waitForTimeout(300); rec.order = await M(pg); await pg.screenshot({ path: `${OUT}/m_${W}_order.png` }); ok(rec.order.overflow <= 0, `${W} 주문창 넘침`); await pg.evaluate(() => MM.UI.closeModal()); }
    rec.err = pg._err.slice(0, 4); ok(!pg._err.length, `${W} 플레이 콘솔 오류 ${pg._err[0]}`);
    R['play_' + W] = rec; await ctx.close();
  }
  fs.writeFileSync(OUT + '/m01.json', JSON.stringify(R, null, 1));
  console.log(JSON.stringify(R, null, 1)); console.log(FAIL.length ? 'FAIL ' + FAIL.length + '\n- ' + FAIL.join('\n- ') : 'PASS');
  await br.close(); srv.close(); process.exit(FAIL.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
