// V8.7-1 화면 확인(브라우저): 온라인 소매 카드의 계약 탭 — 납품 제안 수락 · 매입 계약 체결 · 해지 확인 창, 상품 표의 유통기한 · 임박 표시. 폭 1280 · 390.
// 사용: CHROME=/usr/bin/google-chrome SHOTS=/tmp/shots node tools/qa/fable/uisolo3.js   (화면 폭 시험이지 실제 휴대폰 시험이 아니다)
const http = require('http'), fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '../../..'), { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const MM = require(ROOT + '/tests/load-engine.js')();
let failed = 0; const ok = (c, m) => { console.log((c ? 'ok    ' : 'FAIL  ') + m); if (!c) failed++; };
const G = MM.newGame({ seed: 52, camp: 'free', diff: 'normal' }); MM.flow(G.P, G.M, 2e8); MM.sbFound(G, 'eshop', '온샵', 'std'); const b = G.P.sb.brands[0];
const sf = MM.supMake(MM.rng(3), 'food', MM.sbState(G).cpi, G); sf.id = 901; sf.lead = 0; b.ec.sup.push(sf); MM.ecBuy(G, b.id, 901, sf.moq * 40); MM.ecItem(G, b.id, b.ec.items[0].sku, 'px', b.ec.items[0].px * 2);
const sl = MM.supMake(MM.rng(4), 'life', MM.sbState(G).cpi, G); sl.id = 902; sl.lead = 0; b.ec.sup.push(sl); MM.ecBuy(G, b.id, 902, sl.moq * 4);
for (let m = 0; m < 5; m++) for (let d = 0; d < 21; d++) { if (G.P.pend) MM.decide(G, G.P.pend.def); MM.advance(G); }
const it = b.ec.items.find(i => i.cat === 'life'); b.ec.scOff = [MM.scOffer(MM.rng(9), ++b.ec.seq, Object.assign({}, it, { last: 40 }), MM.sbState(G).cpi, G.M.day)]; const SAVE = MM.serialize(G);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => { const rel = path.normalize(decodeURIComponent(req.url.split('?')[0])).replace(/^[/\\]+/, '') || 'index.html', f = path.join(ROOT, rel); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
(async () => { await new Promise(r => server.listen(0, '127.0.0.1', r)); const BASE = `http://127.0.0.1:${server.address().port}/`, SH = process.env.SHOTS, browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  for (const [W, H] of [[1280, 860], [390, 844]]) { const ctx = await browser.newContext({ viewport: { width: W, height: H } }), page = await ctx.newPage(), errors = [];
    page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_FAILED/.test(m.text())) errors.push(m.text().slice(0, 200)); }); page.on('pageerror', e => errors.push('PE ' + String(e).slice(0, 240)));
    await page.goto(BASE); await page.waitForTimeout(400); await page.evaluate(v => { localStorage.clear(); localStorage.setItem(MM.UI.KEY, v); }, SAVE); await page.reload(); await page.waitForTimeout(900); for (let i = 0; i < 8 && await page.$('#modal.on'); i++) { await page.evaluate(() => MM.UI.closeModal()); await page.waitForTimeout(80); }
    const go = () => page.evaluate(() => { const S = MM.UI.S; S.view = 'business'; S.v.bz = Object.assign(S.v.bz || {}, { sb: true }); MM.UI.render(); }); await go(); await page.waitForTimeout(250);
    const card = () => page.evaluate(() => ([...document.querySelectorAll('.sb-card')].find(c => c.innerText.includes('온샵')) || { innerText: '' }).innerText), bad = t => (t.match(/.{0,30}(undefined|NaN|\[object).{0,30}/) || [''])[0];
    const EC = () => page.evaluate(() => { const ec = MM.UI.S.P.sb.brands[0].ec; return { pc: ec.pc.length, sc: ec.sc.length, off: ec.scOff.length, cost: ec.cost }; }), id = await page.evaluate(() => MM.UI.S.P.sb.brands[0].id);
    await page.click(`[data-act="ecTab"][data-id="${id}"][data-k="st"]`); await page.waitForTimeout(120); let t = await card(); ok(/기한 \d개월/.test(t), `${W}: 상품 표에 유통기한 (${(t.match(/기한 \d개월[^·\n]*/) || [''])[0]})`);
    ok(/계약 0 · 제안 1/.test(t), `${W}: 계약 탭 단추에 제안 수 표시`);
    await page.click(`[data-act="ecTab"][data-id="${id}"][data-k="ct"]`); await page.waitForTimeout(150); t = await card(); ok(/납품 계약/.test(t) && /매입 계약/.test(t) && /수락/.test(t) && !bad(t), `${W}: 계약 탭 표시 ${bad(t)}`); if (SH) await page.screenshot({ path: `${SH}/ct-${W}-a.png`, fullPage: false });
    await page.click(`[data-act="ecSc"][data-id="${id}"]`); await page.waitForTimeout(150); let e = await EC(); ok(e.sc === 1 && e.off === 0, `${W}: 수락 단추 → 납품 계약 1건`);
    await page.click(`[data-act="ecPc"][data-id="${id}"]`); await page.waitForTimeout(150); e = await EC(); ok(e.pc === 1, `${W}: 매입 계약 단추 → 1건`); t = await card(); ok(/해지/.test(t) && !bad(t), `${W}: 계약 목록에 해지 단추`);
    if (SH) await page.screenshot({ path: `${SH}/ct-${W}-b.png`, fullPage: true });
    const c0 = e.cost; await page.click(`[data-act="ecPcEnd"][data-id="${id}"]`); await page.waitForTimeout(150); ok(!!(await page.$('#modal.on')), `${W}: 해지 확인 창`); await page.evaluate(() => { const bt = [...document.querySelectorAll('#modal .btn')].find(x => x.innerText.trim() === '해지'); if (bt) bt.click(); }); await page.waitForTimeout(150);
    e = await EC(); ok(e.pc === 0 && e.cost > c0, `${W}: 해지 → 위약금 다음 결산 비용 +${Math.round(e.cost - c0)}원`);
    for (let i = 0; i < 2; i++) await page.evaluate(() => { for (let d = 0; d < 21; d++) { const G = MM.UI.S.G; if (G.P.pend) MM.decide(G, G.P.pend.def); MM.advance(G); } MM.UI.render(); });
    await go(); await page.waitForTimeout(200); for (const k of ['st', 'ct', 'rp', 'au']) { await page.click(`[data-act="ecTab"][data-id="${id}"][data-k="${k}"]`); await page.waitForTimeout(100); t = await card(); ok(t && !bad(t), `${W}: 두 달 뒤 탭 ${k}`); }
    const ov = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2); ok(!ov, `${W}: 가로 넘침 없음`); ok(errors.length === 0, `${W}: 콘솔 오류 0 ${errors.slice(0, 3).join(' | ')}`); await ctx.close(); }
  await browser.close(); server.close(); console.log(failed ? `FAIL ${failed}` : 'ALL OK'); process.exit(failed ? 1 : 0); })().catch(e => { console.error(e); process.exit(1); });
