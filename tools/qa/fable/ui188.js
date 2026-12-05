// V8.6 화면 확인 (브라우저): 점포 법인의 상장 준비 창 → 회사 화면(개요·재무·경영진·자본) → 상장 뒤 엑시트·주주총회·그룹 화면 → 경영권을 넘긴 뒤의 점포 화면.
// 저장 세 개를 엔진으로 만들어 넣고, 화면마다 콘솔 오류 · 'undefined' · 'NaN' · 가로 넘침을 본다. 폭 1280 · 390 두 가지.
// 사용: CHROME=/usr/bin/google-chrome SHOTS=/tmp/shots node tools/qa/fable/ui188.js   (화면 폭 시험이지 실제 휴대폰 시험이 아니다)
const http = require('http'), fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '../../..'), { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const p = ROOT + '/js/'; globalThis.window = globalThis;
['build', 'data', 'engine', 'ledger', 'analytics', 'savecodec', 'game', 'drama', 'biz', 'world', 'talent', 'tech', 'deal', 'group', 'exit', 'life', 'estate', 'store', 'gov', 'academy', 'board', 'office-text', 'office', 'mansion', 'family', 'wealth', 'dialogue'].forEach(f => require(p + f + '.js'));
const MM = globalThis.MM, step = (G, n) => { for (let i = 0; i < n; i++) { if (G.P.pend) MM.decide(G, G.P.pend.def); MM.advance(G); } };
// ── 저장 만들기: A 상장 요건을 채운 법인 · B 상장 뒤(지주회사 포함) · C 경영권을 넘긴 뒤
const G = MM.newGame({ seed: 31, camp: 'free', diff: 'normal', monthly: 0 }); MM.flow(G.P, G.M, 300e8 - G.P.cash); G.P.tier = MM.TIERS.length - 1; step(G, 21);
const pc = MM.bizFound(G, { mk: 'soft', name: '대조소프트', tick: 'CTRL', cap: 20e8 }); MM.bizDevStart(G, pc.c.id, { name: '대조 1', delta: 3, budget: 3e7, risk: 'safe' });
const id = MM.sbFound(G, 'cafe', '한잔', 'univ').id, b = G.P.sb.brands[0], R = ['new', 'local', 'univ', 'std', 'new', 'local', 'cbd', 'univ', 'new', 'std']; MM.sbSet(G, id, { ops: 3, mkt: 2, mgr: 1 });
for (let m = 0; m < 200 && !(b.corp && b.corp.inv.length && b.fr >= 5 && MM.sbIpoCheck(G, b).ok); m++) { step(G, 21); if (pc.c.dev && pc.c.dev.st === 'done') MM.bizLaunch(G, pc.c.id, Math.round(pc.c.mkt.pref)); if (b.own < 12 && m % 3 === 0) MM.sbOpen(G, id, 1, R[b.own % R.length]); if (!b.fz && m > 36) MM.sbFranchise(G, id, {}); if (!b.corp && MM.sbIncorpCheck(G, b).ok) MM.sbIncorp(G, id); if (b.corp && !b.corp.inv.length) MM.sbStake(G, id, 0.2); }
MM.sbFound(G, 'truck', '빚트럭', 'local', true);   /* 8.6.1: 창업 대출이 있는 채로 */
const A = MM.serialize(G);
MM.sbIpoStart(G, id, { tick: 'HANJ', cap: 2e8 }); const c = G.P.biz.cos.find(x => x.kind === 'store'); for (let m = 0; m < 8 && c.ipo.st !== 'book'; m++) step(G, 21); const BOOK = MM.serialize(G);
let r = MM.bizIpoPrice(G, c.id, 0.9); for (let i = 0; i < 8 && r.fail; i++) { step(G, 21); r = MM.bizIpoPrice(G, c.id, 0.85); } for (let m = 0; m < 8; m++) step(G, 21); MM.bizFound(G, { hold: 1, mk: 'hold', name: '한잔홀딩스', tick: 'HJH', cap: 5e8 }); MM.dpolSet(G, c.id, { on: 1, pay: 0.5, every: 3 }); for (let m = 0; m < 4; m++) step(G, 21); const B = MM.serialize(G);
{ const o = MM.exBids(G, c.id), i = o.bids.findIndex(x => !x.no); MM.exSell(G, c.id, i); step(G, 42); } const C = MM.serialize(G);
console.log('저장 준비: A 법인', A.length, '· BOOK 수요예측', BOOK.length, '· B 상장', B.length, '· C 매각 뒤', C.length, '| 상장', !!c.listed, '주인', c.owner);

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => { const rel = path.normalize(decodeURIComponent(req.url.split('?')[0])).replace(/^[/\\]+/, '') || 'index.html', f = path.join(ROOT, rel); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
let failed = 0; const ok = (cond, msg) => { if (!cond) { failed++; console.log('FAIL  ' + msg); } else if (process.env.V) console.log('ok    ' + msg); };
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const BASE = `http://127.0.0.1:${server.address().port}/`, SH = process.env.SHOTS;
  const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  for (const [W, H] of [[1280, 860], [390, 844]]) {
    const errors = []; let n = 0, ctx = null, page = null;
    /* 저장마다 새 브라우저 컨텍스트를 연다 — 앞 단계의 판이 페이지를 떠나며 자동 저장해 넣어 둔 저장을 덮어쓰지 않게 */
    const load = async save => { if (ctx) await ctx.close(); ctx = await browser.newContext({ viewport: { width: W, height: H } }); page = await ctx.newPage(); await ctx.route('**/*', route => (route.request().url().startsWith(BASE) ? route.continue() : route.abort()));
      page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_FAILED/.test(m.text())) errors.push(m.text().slice(0, 200)); }); page.on('pageerror', e => errors.push('PE ' + String(e).slice(0, 240)));
      await page.goto(BASE); await page.waitForTimeout(400); await page.evaluate(v => { localStorage.clear(); localStorage.setItem(MM.UI.KEY, v); }, save); await page.reload(); await page.waitForTimeout(900); for (let i = 0; i < 8; i++) { const m = await page.$('#modal.on'); if (!m) break; await page.evaluate(() => MM.UI.closeModal()); await page.waitForTimeout(100); } return page.evaluate(() => !!MM.UI.S.G); };
    // 화면 하나를 본다: 본문에 undefined · NaN이 없고, 가로로 넘치지 않고, 콘솔 오류가 없어야 한다
    const look = async (name, sel) => { await page.waitForTimeout(250); const t = await page.evaluate(s => (document.querySelector(s) || document.body).innerText, sel || '#app'), ow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth); n++;
      ok(!/undefined|NaN|\[object/.test(t), `${W} ${name}: 본문에 undefined · NaN (${(t.match(/.{0,30}(undefined|NaN|\[object).{0,30}/) || [''])[0].replace(/\s+/g, ' ')})`); ok(ow <= 1, `${W} ${name}: 가로 넘침 ${ow}px`); ok(errors.length === 0, `${W} ${name}: 콘솔 오류 ${errors.slice(0, 2).join(' | ')}`); errors.length = 0; if (SH) await page.screenshot({ path: `${SH}/${W}_${String(n).padStart(2, '0')}_${name.replace(/[^\w가-힣]+/g, '_')}.png`, fullPage: W < 600 }); return t; };
    const bz = async patch => { await page.evaluate(o => { Object.assign(MM.UI.S.v.bz, o); MM.UI.nav('business'); }, patch); };

    // ── A. 상장 준비 창 → 회사로 옮김
    ok(await load(A), `${W} A 저장 열림`); await bz({ sb: true, ma: false, neu: false }); let t = await look('A 점포 화면'); ok(/상장 준비/.test(t) && /투자 유치/.test(t), `${W} A: 법인 브랜드에 「상장 준비」 단추`); ok(/창업 대출/.test(t) && /빚트럭/.test(t), `${W} A: 점포 화면에 창업 대출 표`);
    await page.click('[data-act="sbValAsk"]'); t = await look('A 평가 내역 창', '#modal'); ok(/업종 배수/.test(t) && /가맹 확장성/.test(t) && /점포 평가/.test(t), `${W} A: 평가 내역 창`); await page.evaluate(() => MM.UI.closeModal());
    await page.click('[data-act="sbIpoAsk"]'); t = await look('A 상장 준비 창', '#modal'); ok(/설립 후 24개월/.test(t) && /되돌릴 수 없습니다/.test(t), `${W} A: 요건표와 안내`);
    await page.fill('#sbi-tick', 'ctrl'); await page.click('[data-act="sbIpoGo"]'); await page.waitForTimeout(300); ok(await page.$('#modal.on') !== null, `${W} A: 겹치는 티커면 창이 닫히지 않는다`);
    await page.fill('#sbi-tick', 'hanj'); await page.click('[data-act="sbIpoGo"]'); t = await look('A 옮긴 직후 회사 화면'); ok(/상장 준비 중/.test(t) && /HANJ/.test(t) && /점포 법인/.test(t), `${W} A: 회사 화면 · 자본 탭 · 상장 준비 중`);
    ok(await page.evaluate(() => { const c = MM.UI.S.P.biz.cos.find(x => x.kind === 'store'); return !!c && c.tick === 'HANJ' && MM.UI.S.v.bz.id === c.id; }), `${W} A: 회사 객체가 생기고 그 화면으로 이동`);
    const tabs = await page.$$eval('.tabs button', bs => bs.map(x => x.innerText.trim())); ok(tabs.join('|') === '개요|재무|경영진|자본·상장', `${W} A: 탭 = ${tabs.join('|')}`);
    for (const k of ['over', 'fin', 'ppl', 'cap']) { await bz({ tab: k }); t = await look('A 회사 ' + k); if (k === 'over') ok(/점포 운영 화면으로/.test(t) && /회사 장부/.test(t) && /업종 배수/.test(t) && /수익 안정성/.test(t) && /회사 값/.test(t), `${W} A: 개요에 점포 · 장부 · 가치평가 내역`); if (k === 'fin') ok(/매출액/.test(t) && /배당/.test(t) && !/인력 감축/.test(t), `${W} A: 재무 — 손익표 · 배당, 제품 회사용 위기 대응 없음`); if (k === 'ppl') ok(/재무 총괄/.test(t) && !/기술 총괄/.test(t) && !/CEO 위임/.test(t), `${W} A: 경영진 — CFO · CIO만`); }
    await bz({ tab: 'prod' }); t = await look('A 없는 탭 → 개요'); ok(/점포 운영 화면으로/.test(t), `${W} A: 제품 탭을 가리키면 개요로 돌아온다`);
    await bz({ sb: true }); t = await look('A 옮긴 뒤 점포 화면'); ok(/회사 장부 · HANJ/.test(t) && /내 주식 가치/.test(t) && /법인 현금/.test(t) && (await page.$$('[data-act="sbStakeAsk"]')).length === 0 && (await page.$$('[data-act="sbSellAsk"]')).length === 1, `${W} A: 옮긴 브랜드 표시 — 지분 · 매각 단추는 옮기지 않은 가게에만`);
    await page.click('[data-act="sbCoGo"]'); t = await look('A 점포 → 회사'); ok(/자본·상장/.test(t), `${W} A: 「내 회사」 단추`);
    // ── 수요예측
    ok(await load(BOOK), `${W} BOOK 저장 열림`); const cid = await page.evaluate(() => MM.UI.S.P.biz.cos.find(x => x.kind === 'store').id); await bz({ id: cid, sb: false, tab: 'cap' }); t = await look('BOOK 수요예측'); ok(/기준 공모가/.test(t) && /수요예측 진행/.test(t), `${W} BOOK: 공모가 화면`);
    // ── B. 상장 뒤
    ok(await load(B), `${W} B 저장 열림`); await bz({ id: cid, sb: false, ma: false, neu: false, tab: 'cap' }); t = await look('B 주주·주가'); ok(/시가총액/.test(t) && /주주총회/.test(t) && /MARKET에서 거래/.test(t), `${W} B: 상장사 화면`);
    await page.click('[data-act="exOpen"]'); t = await look('B 엑시트 창', '#modal'); ok(/블록딜|경영권/.test(t), `${W} B: 지분 · 경영권 거래 창`); await page.evaluate(() => MM.UI.closeModal());
    await page.click('[data-act="govOpen"]'); t = await look('B 주주총회 창', '#modal'); ok(/의결권|재신임/.test(t), `${W} B: 주주총회 창`); await page.evaluate(() => MM.UI.closeModal());
    for (const k of ['over', 'fin', 'ppl']) { await bz({ tab: k }); await look('B 회사 ' + k); }
    for (const mt of ['deal', 'grp', 'office']) { await bz({ ma: true, mt }); t = await look('B 그룹 ' + mt); if (mt === 'grp') ok(/한잔/.test(t), `${W} B: 내 그룹에 점포 법인`); }
    for (const ot of ['office', 'org', 'auto', 'cap', 'exec', 'rep']) { await bz({ ma: true, mt: 'office', ot }); await look('B 회장실 ' + ot); }
    await bz({ ma: false, id: await page.evaluate(() => MM.UI.S.P.biz.cos.find(x => x.hold).id), ht: 'office' }); await look('B 지주회사');
    await page.evaluate(() => MM.UI.nav('market', 'HANJ')); t = await look('B MARKET HANJ'); ok(/한잔/.test(t), `${W} B: MARKET에 종목`);
    for (const v of ['home', 'portfolio', 'league', 'news', 'research']) { await page.evaluate(x => MM.UI.nav(x), v); await look('B ' + v); }
    for (const it of ['over', 'fin', 'val', 'ind']) { await page.evaluate(k => { MM.UI.S.v.rs.it = k; MM.UI.nav('research', 'HANJ'); }, it); t = await look('B research ' + it); if (it === 'over') ok(/점포 수/.test(t) && !/판매 중인 제품이 없습니다/.test(t) && !/기술 총괄/.test(t) && !/임원 공석/.test(t), `${W} B: 기업 분석 개요가 점포 법인에 맞게 나온다`); }
    await page.evaluate(() => MM.UI.nav('business')); for (const a of ['exChron']) { const el = await page.$(`[data-act="${a}"]`); if (el) { await el.click(); await look('B ' + a, '#modal'); await page.evaluate(() => MM.UI.closeModal()); } }
    await bz({ sb: true }); t = await look('B 점포 화면'); ok(/상장 · HANJ/.test(t), `${W} B: 점포 화면에 상장 표시`);
    const mo = await page.$('button:has-text("1개월")'); if (mo) { await mo.click(); await page.waitForTimeout(1500); for (let i = 0; i < 8 && await page.$('#modal.on'); i++) { await page.evaluate(() => MM.UI.closeModal()); await page.waitForTimeout(80); } await look('B 1개월 진행 뒤'); }
    // ── C. 경영권을 넘긴 뒤
    ok(await load(C), `${W} C 저장 열림`); await bz({ sb: true, ma: false, neu: false }); t = await look('C 점포 화면'); ok(/경영권 없음/.test(t) && /경영권을 넘긴 브랜드/.test(t), `${W} C: 넘긴 브랜드 표시`); ok(await page.evaluate(() => { const el = document.querySelector('.sb-act'); return !!el && getComputedStyle(el).display === 'none'; }), `${W} C: 조작 단추가 숨겨짐`);
    await bz({ sb: false, id: null }); await look('C 기업 화면'); await bz({ ma: true, mt: 'deal' }); t = await look('C 인수 대상'); await page.evaluate(() => MM.UI.nav('market', 'HANJ')); await look('C MARKET HANJ'); await page.evaluate(() => MM.UI.nav('home')); await look('C home');
    console.log(`폭 ${W}: 화면 ${n}개 확인`); await ctx.close();
  }
  await browser.close(); server.close(); console.log(failed ? 'FAIL ' + failed : 'ALL OK'); process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
