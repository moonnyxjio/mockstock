const ROOT = process.env.ROOT || require('path').resolve(__dirname, '../..'), OUT = process.env.OUT || require('os').tmpdir();
// 화면 확인: 푸터·크레딧·가로 넘침·콘솔 오류 (file:// 로 연다)
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
(async () => {
  const b = await chromium.launch(); const out = {};
  for (const [w, h] of [[1280, 860], [390, 844]]) {
    const p = await b.newPage({ viewport: { width: w, height: h } }); const errs = [];
    p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 160)); }); p.on('pageerror', e => errs.push('PE ' + e.message.slice(0, 160)));
    await p.goto('file://' + ROOT + '/index.html', { waitUntil: 'load' }); await p.waitForTimeout(2500);
    const txt0 = (await p.textContent('#app')).replace(/\s+/g, ' ').slice(0, 160);
    const foot = await p.$('footer.foot'); const footTxt = foot ? (await foot.textContent()).replace(/\s+/g, ' ') : null;
    await p.screenshot({ path: OUT + `/ui_${w}.png` });
    let cred = null; const ca = await p.$('[data-act="credits"]'); if (ca) { await ca.click(); await p.waitForTimeout(400); cred = (await p.textContent('#modal')).replace(/\s+/g, ' ').slice(0, 400); }
    const ow = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    out[w] = { txt0, footTxt, cred, overflowX: ow, errs: errs.slice(0, 6) };
  }
  console.log(JSON.stringify(out, null, 1)); await b.close();
})();
