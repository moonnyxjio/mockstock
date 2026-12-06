/* NPC EXPERIENCE 2.0 브라우저 플레이 시험 — 실행: node tools/qa/ci/p-npc-x2.js  (Playwright 필요)
   실제 게임을 띄워: 시장 화면에서 시간 진행 → NPC가 먼저 연락 → 미리보기 → 화면 이동 없이 답장 → 3번 이상 주고받기 → 단체 대화 끼어들기
   → 사람 탭(관계 · 기억) → 「무슨 일?」 설명 → 새로고침 뒤 대화 상태 유지 → 모바일 390폭. 스크린샷: docs/shots/npcx2-*.png */
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..', '..', '..'), SHOTS = path.join(ROOT, 'docs', 'shots');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
  const rel = path.normalize(decodeURIComponent(req.url.split('?')[0])).replace(/^[/\\]+/, '') || 'index.html', f = path.join(ROOT, rel);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
let failed = 0; const ok = (c, m) => { console.log((c ? 'ok    ' : 'FAIL  ') + m); if (!c) failed++; };
const START = '[data-act="onbStart"], [data-act="startGame"]';

async function session(browser, BASE, vp, tag, errors) {
  const ctx = await browser.newContext({ viewport: vp }), page = await ctx.newPage();
  await ctx.route('**/*', r => (r.request().url().startsWith(BASE) ? r.continue() : r.abort()));
  page.on('console', m => { if (m.type() === 'error') errors.push(tag + ' ' + m.text()); }); page.on('pageerror', e => errors.push(tag + ' ' + e));
  const closeModals = async () => { for (let i = 0; i < 12; i++) { if (!(await page.$('#modal.on'))) return; const b = await page.$('#modal.on .f button:last-child') || await page.$('#modal.on button'); if (!b) return; await b.click().catch(() => {}); await page.waitForTimeout(150); } };
  const settle = async () => { await page.waitForTimeout(500); await closeModals(); };
  await page.goto(BASE); await page.waitForSelector(START, { timeout: 15000 }); await page.click(START); await settle();
  await page.evaluate(() => { MM.UI.setAuto(false, true); MM.UI.nav('market'); }); await settle();
  return { ctx, page, settle };
}
const replyThrough = async (page, max) => { let n = 0; for (; n < (max || 8); n++) { const b = await page.$('.mg-opts [data-act="mgReply"]'); if (!b) break; await b.click(); await page.waitForTimeout(120); } return n; };

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const BASE = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch(), errors = [];
  /* ── 데스크톱 1280 ── */
  const { page, settle } = await session(browser, BASE, { width: 1280, height: 860 }, '1280', errors);
  ok(!!(await page.$('.mg-fab')), '모든 화면 오른쪽 아래에 메시지 단추');
  await page.click('.mg-fab'); await page.click('[data-act="mgLv"][data-v="vhigh"]'); await page.click('[data-act="mgClose"]');
  ok(await page.evaluate(() => MM.cxLevel(MM.UI.S.G)) === 'vhigh', '연락 빈도 「매우 활발」로 설정');
  let got = null;
  for (let m = 0; m < 30 && !got; m++) { await page.evaluate(() => MM.UI.advance(21)); await settle(); got = await page.$('.mg-peek [data-act="mgConv"]'); }
  ok(!!got, 'NPC가 먼저 연락 — 시장 화면에서 미리보기 카드가 뜸');
  ok(await page.evaluate(() => MM.UI.S.view) === 'market', '연락이 와도 화면은 시장 그대로, 시간 진행은 멈추지 않음(자동 진행 버튼 상태 유지)');
  const firstId = await page.evaluate(() => { const x = MM.cxState(MM.UI.S.P); const all = x.cv.concat(x.hist); return all.length ? all[0].id : null; });
  ok(/^MM-KO-C\d{4}/.test(firstId || ''), '먼저 온 연락이 GPT 공식 대화(VOL.01): ' + firstId);
  if (got) { await page.screenshot({ path: path.join(SHOTS, 'npcx2-peek-desk.png') }); await got.click(); await page.waitForTimeout(200);
    ok(!!(await page.$('.mg-pn .mg-opts')), '미리보기 「답장」 → 작은 대화창에 답장 선택지');
    const n = await replyThrough(page); ok(n >= 2, `먼저 온 대화에 ${n}번 답장`); ok(await page.evaluate(() => MM.UI.S.view) === 'market', '답장하는 동안 시장 화면을 떠나지 않음'); }
  /* 대표 대화 3턴: 강태오 (순위 추월 대화를 같은 엔진 경로로 연다) */
  const iid = await page.evaluate(() => { const c = MM.cxOpen(MM.UI.S.G, 'TMP-C-MOMO-01', {}); const v = MM.UI.S.v.mg || (MM.UI.S.v.mg = {}); v.open = true; v.iid = c && c.iid; MM.UI.mgDraw(); return c && c.iid; });
  ok(!!iid, '강태오 대화 열림');
  await page.screenshot({ path: path.join(SHOTS, 'npcx2-chat-desk.png') });
  const n3 = await replyThrough(page); ok(n3 >= 3, `강태오와 ${n3}번 주고받음`);
  await page.screenshot({ path: path.join(SHOTS, 'npcx2-chat-end-desk.png') });
  /* 단체 대화 */
  await page.evaluate(() => { const c = MM.cxOpen(MM.UI.S.G, 'TMP-G-CRASH-B', {}); const v = MM.UI.S.v.mg; v.open = true; v.iid = c.iid; MM.UI.mgDraw(); });
  const ng = await replyThrough(page); const who = await page.evaluate(() => new Set([...document.querySelectorAll('.mg-nm')].map(e => e.textContent)).size);
  ok(ng >= 1 && who >= 3, `단체 대화에 끼어들기 (${ng}번, ${who}명)`);
  await page.screenshot({ path: path.join(SHOTS, 'npcx2-group-desk.png') });
  /* 사람 탭: 관계 · 기억 */
  await page.evaluate(() => { const v = MM.UI.S.v.mg; v.iid = null; v.tab = 'people'; v.who = 'momo'; MM.UI.mgDraw(); });
  const mem = await page.evaluate(() => [...document.querySelectorAll('.mg-pn .mg-row')].map(e => e.innerText).join('\n'));
  ok(/친밀/.test(mem) && /경쟁심/.test(mem), '사람 탭에 관계(친밀 · 신뢰 · 존경 · 경쟁심 · 불만)');
  ok(/대화 \d+번/.test(mem), '사람 탭에 실제 기억(대화 기록)이 보임');
  await page.screenshot({ path: path.join(SHOTS, 'npcx2-people-desk.png') });
  /* 「무슨 일?」: 대량 매수 → 가격 충격 한마디에 쉬운 설명 */
  const lab = await page.evaluate(() => { const { G, P, M } = MM.UI.S; MM.advance(G); MM.flow(P, M, 2e12); const sym = M.stocks.filter(s => M.assets[s].active).sort((x, y) => M.assets[x].v.slice(-20).reduce((s, v) => s + v, 0) - M.assets[y].v.slice(-20).reduce((s, v) => s + v, 0))[0];
    MM.placeOrder(P, M, { sym, side: 'buy', type: 'market', qty: Math.floor(1e12 / M.assets[sym].last) }); const i = MM.ciState(P).inbox.filter(z => z.trig === 'trade.slippage').pop();
    if (!i) return null; MM.UI.S.v.mg.open = false; return [i.lab, i.who.key]; });
  await settle(); await page.evaluate(k => { if (MM.UI.S.P.onb) MM.UI.S.P.onb.off = 1; const v = MM.UI.S.v.ci || (MM.UI.S.v.ci = { tab: 'inbox' }); v.tab = 'inbox'; v.cat = 'all'; v.th = k; MM.UI.nav('talk'); }, lab && lab[1]); await page.waitForTimeout(400);
  const what = await page.evaluate(() => { const e = document.querySelector('.ci-thread .mg-what'); return e ? [e.innerText, getComputedStyle(e.querySelector('.mg-what-h b')).fontSize] : null; });
  ok(!!lab && !!what && /가격이 [\d.]+% 올라갔다/.test(what[0]), '가격 충격 한마디에 「무슨 일?」 쉬운 설명: ' + (what ? what[0].replace(/\s+/g, ' ').slice(0, 90) : '없음 lab=' + lab + ' view=' + (await page.evaluate(() => MM.UI.S.view + ' ' + (document.querySelector('.ci-thread') ? document.querySelector('.ci-thread').innerText.slice(0, 200) : 'no thread')))));
  ok(what && parseFloat(what[1]) >= 14, '근거 표시 글자 크기 ' + (what && what[1]));
  await page.screenshot({ path: path.join(SHOTS, 'npcx2-what-desk.png') });
  /* 공식 원고 사건(E041)을 메신저에서 바로 답장 → 이어지는 대화 */
  await page.evaluate(() => { MM.UI.nav('market'); const v = MM.UI.S.v.mg; v.open = true; v.iid = null; v.tab = 'chat'; MM.UI.mgDraw(); }); await page.waitForTimeout(200);
  const evb = await page.$('.mg-pn [data-act="mgAns"][data-n="3"]'); ok(!!evb, '공식 원고 사건이 메신저에 「무슨 일?」과 함께 보임');
  await page.screenshot({ path: path.join(SHOTS, 'npcx2-event-desk.png') });
  if (evb) { await evb.click(); await page.waitForTimeout(200); const nx = await replyThrough(page); ok(nx >= 1 && await page.evaluate(() => MM.UI.S.view) === 'market', `사건 답장 뒤 강태오가 이어서 말함 (${nx}번 더 주고받음, 화면 그대로)`); }
  /* 패밀리오피스 결재(실제 P.icev 사건) → 메신저 카드에서 승인 → MM.icAction이 실행 · 처리 표시 (t175와 같은 준비) */
  const fo = await page.evaluate(() => { const G = MM.UI.S.G, P = G.P; MM.flow(P, G.M, 1500e8 - P.cash);
    for (const r of ['chief', 'wm', 'buyer', 'estate', 'scout', 'sec']) { const c = MM.ofCandidates(G).filter(x => x.role === r)[0]; if (c) MM.ofHire(G, c.key); }
    MM.ofRules(G, 1e9); for (let i = 0; i < 20; i++) P.office.cmds.push({ id: 'T' + i, k: 'FIN_REPORT', st: 'done', by: 'x', d0: 0, log: [] });
    const o = MM.foOpen(G); if (!o.ok) return 'open ' + o.msg; const c = MM.foCands(G).filter(c => !c.small).sort((a, b) => b.sk - a.sk)[0]; const h = MM.foHire(G, c.key); if (!h.ok) return 'hire ' + h.msg;
    MM.foMandate(G, { strat: 'balanced', autoLim: 5e8 }); MM.foFund(G, 1000e8);
    /* 8.6.24부터 APPOINTMENTS 일정 요청(ap.req · 받아들이기/거절)도 같은 메신저 카드로 온다 — 패밀리오피스 결재(fo.* · 승인)가 생길 때까지 진행한다(2026-12-06 시험 수정: 첫 카드가 일정 요청이면 승인 단추가 없어 실패하던 것) */
    const foPend = () => MM.UI.mgIcPending().filter(e => /^fo\./.test(e.kind) && e.data.act.includes('approve'));
    for (let i = 0; i < 120 && !foPend().length; i++) MM.advance(G); MM.UI.render(); window.__apCards = MM.UI.mgIcPending().filter(e => /^ap\./.test(e.kind)).length; return foPend().length; });
  ok(fo > 0, '패밀리오피스 결재 사건 생김: ' + fo);
  if (fo > 0) { await page.evaluate(() => { const v = MM.UI.S.v.mg; v.open = true; v.iid = null; v.tab = 'chat'; MM.UI.mgDraw(); });
    await page.screenshot({ path: path.join(SHOTS, 'npcx2-fo-desk.png') });
    const b = await page.$('.mg-pn [data-act="mgIc"][data-v="approve"]'); ok(!!b, '메신저에 결재 카드 · 승인 단추');
    const id = b ? +(await b.getAttribute('data-id')) : 0; if (b) await b.click(); await page.waitForTimeout(300);
    const done = await page.evaluate(id => { const e = MM.UI.S.P.icev.list.find(x => x.id === id); return e && e.done ? e.done.by + ':' + e.done.act : null; }, id);
    ok(done === 'messenger:approve', '메신저 승인 → MM.icAction 처리 표시 ' + done);
    ok(!(await page.$(`.mg-pn [data-act="mgIc"][data-id="${id}"]`)), '처리된 결재는 카드에서 사라짐'); }
  /* 새로고침 → 대화 · 관계 유지 */
  const before = await page.evaluate(() => { MM.UI.save(); const x = MM.cxState(MM.UI.S.P); return JSON.stringify([x.hist.length, x.cv.map(c => c.iid), x.rel['rv:momo']]); });
  await page.reload(); await settle();
  const after = await page.evaluate(() => { const x = MM.cxState(MM.UI.S.P); return JSON.stringify([x.hist.length, x.cv.map(c => c.iid), x.rel['rv:momo']]); });
  ok(before === after, '새로고침 뒤 대화 기록 · 열린 대화 · 관계 그대로');
  /* ── 모바일 390 ── */
  const m = await session(browser, BASE, { width: 390, height: 844 }, '390', errors);
  await m.page.evaluate(() => { const c = MM.cxOpen(MM.UI.S.G, 'TMP-C-CONTRA-01', {}) || MM.cxOpen(MM.UI.S.G, 'TMP-C-RISK-02', {}); const v = MM.UI.S.v.mg || (MM.UI.S.v.mg = {}); v.open = true; v.iid = c.iid; MM.UI.mgDraw(); });
  await m.page.screenshot({ path: path.join(SHOTS, 'npcx2-chat-mob.png') });
  const box = await m.page.evaluate(() => { const r = document.querySelector('.mg-pn').getBoundingClientRect(); return [r.left, r.right, document.documentElement.scrollWidth]; });
  ok(box[0] >= 0 && box[1] <= 390.5 && box[2] <= 391, '모바일: 대화창이 화면 폭 안 (' + box.map(Math.round).join(',') + ')');
  ok((await replyThrough(m.page)) >= 2, '모바일: 아래 판에서 답장');
  ok(errors.length === 0, '콘솔 오류 없음' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  await browser.close(); server.close(); console.log(failed ? `\n실패 ${failed}건` : '\n모두 통과'); process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
