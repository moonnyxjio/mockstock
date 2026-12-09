/* 인물 도감 「알게 된 것」 패널 화면 시험 — 데스크톱 1280 · 폰 폭 390(폭 흉내, 실기기 아님). node tools/qa/ci/cxp-ui.cjs  (OUT=스크린샷 폴더) */
const http = require('http'), fs = require('fs'), path = require('path'), ROOT = path.resolve(__dirname, '../../..');
const { chromium } = require('playwright'); const OUT = process.env.OUT || require('os').tmpdir(); fs.mkdirSync(OUT, { recursive: true });
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };
const srv = http.createServer((q, r) => { const rel = path.normalize(decodeURIComponent(q.url.split('?')[0])).replace(/^[/\\]+/, '') || 'index.html', f = path.join(ROOT, rel); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const B = `http://127.0.0.1:${srv.address().port}/`; const br = await chromium.launch(); const FAIL = [], R = {};
  for (const [W, H, mob] of [[1280, 900, 0], [390, 844, 1]]) {
    const ctx = await br.newContext({ viewport: { width: W, height: H }, isMobile: !!mob, hasTouch: !!mob, deviceScaleFactor: 2 }); const pg = await ctx.newPage(); const errs = [];
    pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await pg.goto(B); await pg.waitForTimeout(700); await pg.click('[data-act="onbStart"]'); await pg.waitForTimeout(900);
    for (let i = 0; i < 5 && await pg.$('#modal.on'); i++) { await pg.evaluate(() => MM.UI.closeModal()); await pg.waitForTimeout(80); }
    const info = await pg.evaluate(() => { const G = MM.UI.S.G, MMx = window.MM, x = MMx.cxState(G.P); x.cv = []; delete x.used['MM-KO-C0036'];
      const c = MMx.cxOpen(G, 'MM-KO-C0036', {}); MMx.cxReply(G, c.iid, 0); MMx.cxReply(G, c.iid, 0); MMx.cxReply(G, c.iid, 0);
      const id = MMx.hfId(G, MMx.cxPerson(G, 'risk').key); MMx.UI.S.v.hf = { tab: 'all', sel: id }; if (G.P.onb) G.P.onb.open.people = 1; MMx.UI.S.view = 'people'; MMx.UI.render(); return { id }; });   // 새 게임은 가이드가 PEOPLE을 잠가 둔다 — 시험에서만 연다
    await pg.waitForTimeout(500);
    const r = await pg.evaluate(() => { const t = document.querySelector('#view').innerText; return { panel: /알게 된 것/.test(t), novel: /추리 소설/.test(t), leak: /로맨스 영화/.test(t), hidden: /아직 모르는 것 \d+가지/.test(t), overflow: document.documentElement.scrollWidth - innerWidth }; });
    const el = await pg.$('xpath=//h3[contains(., "알게 된 것")]/ancestor::section[1]'); if (el) await el.scrollIntoViewIfNeeded();
    await pg.screenshot({ path: `${OUT}/cxp_${W}.png`, fullPage: false }); if (el) await el.screenshot({ path: `${OUT}/cxp_${W}_panel.png` });
    R[W] = Object.assign(r, { errs: errs.slice(0, 5) });
    if (!r.panel) FAIL.push(W + ': 패널 없음'); if (!r.novel) FAIL.push(W + ': 발견한 사실 안 보임'); if (r.leak) FAIL.push(W + ': 미발견 사실 노출'); if (!r.hidden) FAIL.push(W + ': 미발견 개수 없음'); if (r.overflow > 1) FAIL.push(W + ': 가로 넘침 ' + r.overflow); if (errs.length) FAIL.push(W + ': 콘솔 오류 ' + errs[0]);
    await ctx.close();
  }
  await br.close(); srv.close(); console.log(JSON.stringify(R)); console.log(FAIL.length ? 'FAIL\n  ' + FAIL.join('\n  ') : 'PASS'); process.exit(FAIL.length ? 1 : 0);
})();
