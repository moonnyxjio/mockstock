// 성장 화면 확인: CAREER 4개 탭 · 상단 칭호 · 가로 넘침 · 콘솔 오류 · 칭호 고르기 · 저장/복원 뒤 유지.
// 사용: PLAYWRIGHT=/opt/node22/lib/node_modules/playwright OUT=/tmp node tools/qa/growth/gx-ui.js
// 폭 390은 화면 폭 흉내일 뿐 실제 iPhone 시험이 아니다.
const ROOT = process.env.ROOT || require('path').resolve(__dirname, '../../..'), OUT = process.env.OUT || require('os').tmpdir();
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
(async () => {
  const b = await chromium.launch(), res = {};
  for (const [w, h] of [[1280, 860], [390, 844]]) {
    const p = await b.newPage({ viewport: { width: w, height: h } }), errs = [];
    p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 160)); }); p.on('pageerror', e => errs.push('PE ' + e.message.slice(0, 200)));
    await p.goto('file://' + ROOT + '/index.html', { waitUntil: 'load' }); await p.waitForTimeout(1500);
    await p.evaluate(() => { const G = MM.newGame({ seed: 5, camp: 'free', diff: 'hard', allOpen: true }); MM.sbFound(G, 'tutor', '과외', 'local'); for (let d = 0; d < 21 * 30; d++) { if (G.P.pend) MM.decide(G, G.P.pend.def); MM.advance(G); } MM.UI.setGame(G); MM.UI.nav('career'); });
    await p.waitForTimeout(500); const r = { tabs: {} };
    r.top = await p.evaluate(() => (document.querySelector('#top .xpbar .row span') || {}).textContent);
    for (const t of ['grow', 'goal', 'lock', 'inv']) {
      await p.evaluate(t => { MM.UI.S.v.gx = { tab: t }; MM.UI.render(); }, t); await p.waitForTimeout(300);
      const ow = await p.evaluate(() => { const v = document.querySelector('#view'); let worst = 0; v.querySelectorAll('*').forEach(e => { const r = e.getBoundingClientRect(); if (r.right - window.innerWidth > worst && getComputedStyle(e).position !== 'fixed') worst = r.right - window.innerWidth; }); return { page: document.documentElement.scrollWidth - window.innerWidth, el: Math.round(worst) }; });
      r.tabs[t] = { overflow: ow, txt: (await p.textContent('#view')).replace(/\s+/g, ' ').slice(0, 220) };
      await p.screenshot({ path: `${OUT}/gx_${t}_${w}.png`, fullPage: true });
    }
    // 칭호 고르기 → 저장 문자열로 복원해도 유지
    r.pick = await p.evaluate(() => { const G = MM.UI.S.G, T = MM.gxTitles(G), last = T.list[T.list.length - 1]; if (!last) return null; MM.gxPick(G, last.id); const s = MM.serialize(G), R = MM.restore(s), G2 = { M: R.M, P: R.P }; return { want: last.ko, after: MM.gxTitles(G2).cur.ko, rsOK: R.rsOK }; });
    r.errs = errs.slice(0, 8); res[w] = r; await p.close();
  }
  console.log(JSON.stringify(res, null, 1)); await b.close();
})();
