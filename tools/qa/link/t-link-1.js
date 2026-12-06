/* 거래 · 리서치 동선 시험 (8.6.39 CONNECTED INVESTMENT) — 실제 브라우저(Chromium)에서 실제 클릭으로.
   실행: NODE_PATH=$(npm root -g) node tools/qa/link/t-link-1.js
   시나리오 A~D + 종목별 초안 보관 + 비주식 자산 + 중복 주문 방지 + 저장 · 불러오기 + 콘솔 오류. 클릭 수를 센다. */
const path = require('path'), { boot } = require('./lib.js');
const ROOT = path.join(__dirname, '..', '..', '..');
let failed = 0; const ok = (c, m) => { console.log((c ? 'ok    ' : 'FAIL  ') + m); if (!c) failed++; };
const ev = (p, f, a) => p.evaluate(f, a);

(async () => {
  /* ───────── 데스크톱 1440×900 ───────── */
  let T = await boot(ROOT); await T.start(); let p = T.page;
  const S = () => ev(p, () => { const s = MM.UI.S; return { view: s.view, sym: s.sym, mk: Object.assign({}, s.v.mk), orders: s.P.orders.length, trades: s.P.trades.length, pos: Object.keys(s.P.pos), back: MM.UI.lk.back && MM.UI.lk.back.view }; });
  const big = await ev(p, () => { const M = MM.UI.S.M; return M.stocks.filter(s => M.assets[s].active).sort((x, y) => M.assets[y].last * M.cos[y].shares - M.assets[x].last * M.cos[x].shares); });
  const X = big[3], Y = big[4];

  // 시나리오 A — 주식 발견 → 매수창 → 리서치 확인 → 매수창 복귀 → 주문
  await T.click('.nav[data-v="market"]'); T.reset();
  await p.fill('#mk-q', ''); await T.click(`#alist [data-sym="${X}"]`);
  await T.click('[data-act="otype"][data-v="limit"]');
  await p.fill('#tk-qty', '3');
  const lim0 = (await S()).mk.limit;
  await ev(p, () => { const e = document.querySelector('#alist'); if (e) e.scrollTop = 120; });
  await T.click('#lk-tkrs');
  ok(await p.isVisible('#lk-card #lk-body'), 'A: 주문창 「리서치」 → 같은 화면에서 핵심 정보 카드가 펼쳐짐');
  for (const k of ['fin', 'val', 'news', 'risk']) { await T.click('#lk-t-' + k); ok(await p.isVisible('#lk-body'), `A: 카드 탭 「${k}」 — 주문창을 떠나지 않음`); }
  let s = await S(); ok(s.view === 'market' && s.mk.qty === '3', 'A: 카드를 보는 동안 수량 3 유지');
  const inlineClicks = T.count();
  await T.click('#lk-open'); s = await S();
  ok(s.view === 'research' && s.sym === X, 'A: 「상세 리서치」 → 같은 종목 상세 리서치로 직행 (목록 재검색 없음)');
  ok(await p.isVisible('#lk-back'), 'A: 리서치 화면 위에 「주문창으로 돌아가기」 막대');
  ok((await p.textContent('#lk-back')).includes('3'), 'A: 돌아가기 막대에 입력 중인 주문(수량) 표시');
  await T.click('[data-act="set"][data-k="rs.tab"][data-v="fin"]');
  await T.click('#lk-back'); s = await S();
  ok(s.view === 'market' && s.sym === X, 'A: 돌아가기 → 주문창, 같은 종목');
  ok(s.mk.qty === '3' && s.mk.type === 'limit' && s.mk.limit === lim0 && s.mk.side === 'buy', `A: 수량 · 주문 방식 · 지정가 · 방향 복원 (${s.mk.qty}/${s.mk.type}/${s.mk.limit})`);
  ok(await p.inputValue('#tk-qty') === '3', 'A: 화면의 수량 입력칸에도 3');
  const at = await ev(p, () => (document.querySelector('#alist') || {}).scrollTop || 0); ok(at >= 100, 'A: 종목 목록 스크롤 위치 복원 (' + at + ')');
  const o0 = s.orders + s.trades; await T.click('#tk-go'); s = await S();
  ok(s.orders + s.trades === o0 + 1, 'A: 주문은 한 번만 접수 (복원 과정에서 자동 주문 없음)');
  ok(s.mk.qty === '', 'A: 주문 뒤 수량 칸 비움 — 같은 주문을 실수로 다시 내기 어렵게');
  const clicksA = T.count(); console.log(`      A 클릭 수: 종목 선택~카드 탭 4개 ${inlineClicks}회 · 상세 리서치 왕복과 주문 포함 ${clicksA}회`);

  // 종목별 초안 — 다른 종목 수량이 딸려 오지 않음
  await p.fill('#tk-qty', '7'); await T.click(`#alist [data-sym="${Y}"]`); s = await S();
  ok(s.sym === Y && s.mk.qty === '', '초안: 다른 종목을 고르면 앞 종목 수량(7)이 딸려 오지 않음');
  await T.click(`#alist [data-sym="${X}"]`); s = await S(); ok(s.mk.qty === '7', '초안: 앞 종목으로 돌아오면 입력하던 수량 7 복원');
  await p.fill('#tk-qty', '');

  // 시나리오 B — 기업 분석 → 뉴스 확인 → 매수 → 보유 확인
  const Z = await ev(p, () => { const M = MM.UI.S.M; return M.stocks.find(s => M.assets[s].active && !MM.UI.S.P.pos[s] && M.news.some(n => n.syms && n.syms.includes(s))); });
  await T.click('.nav[data-v="research"]'); T.reset();
  await T.click(`[data-keep="rslist"] [data-sym="${Z}"]`); await T.click('[data-act="set"][data-k="rs.tab"][data-v="overview"]');
  await T.click('.news-i[data-act="openNews"]'); s = await S();
  ok(s.view === 'news', 'B: 리서치의 관련 뉴스 → 뉴스 상세');
  ok(await p.isVisible('#lk-back') && (await p.textContent('#lk-back')).includes('리서치'), 'B: 뉴스 화면에 「리서치로 돌아가기」');
  await T.click('#lk-back'); s = await S(); ok(s.view === 'research' && s.sym === Z, 'B: 리서치로 복귀, 같은 종목');
  await T.click('#lk-buy'); s = await S();
  ok(s.view === 'market' && s.sym === Z && s.mk.side === 'buy', 'B: 리서치 「매수」 → 그 종목이 선택된 매수 주문창');
  ok(s.mk.qty === '', 'B: 다른 종목에서 입력한 수량이 딸려 오지 않음');
  await T.click('[data-act="qpct"][data-p="10"]'); await T.click('#tk-go'); s = await S();
  ok(s.pos.includes(Z), 'B: 매수 체결');
  ok((await p.textContent('#lk-card')).includes('평가손익'), 'B: 주문창 아래 카드에서 보유 수량 · 평가손익 바로 확인');
  const clicksB = T.count(); console.log(`      B 클릭 수: ${clicksB}회`);

  // 시나리오 C — 보유 종목 → 손실 원인 분석 → 매도 판단 → 주문
  await ev(p, () => MM.UI.advance(5)); await T.settle();
  await T.click('.nav[data-v="portfolio"]'); T.reset();
  await T.click(`.lk-row [data-act="lkRs"][data-sym="${Z}"]`); s = await S();
  ok(s.view === 'research' && s.sym === Z, 'C: 보유 종목 줄의 「분석」 → 그 종목 리서치');
  ok(await p.isVisible('#lk-hold') && await p.isEnabled('#lk-sell'), 'C: 리서치 머리에 보유 현황 · 매도 단추');
  ok((await p.textContent('#lk-back')).includes('포트폴리오'), 'C: 「포트폴리오로 돌아가기」');
  await T.click('#lk-sell'); s = await S();
  ok(s.view === 'market' && s.sym === Z && s.mk.side === 'sell', 'C: 「매도」 → 매도 방향 주문창');
  await T.click('#lk-t-risk'); const risk = await p.textContent('#lk-body');
  ok(risk.includes('산 뒤로') && risk.includes('주요 위험'), 'C: 위험 탭에 「산 뒤로 무엇이 바뀌었나요」(보유 기간 · 평가손익 · 매입 뒤 뉴스)');
  await T.click('[data-act="qpct"][data-p="100"]'); await T.click('#tk-go'); s = await S();
  ok(!s.pos.includes(Z), 'C: 전량 매도 체결');
  const clicksC = T.count(); console.log(`      C 클릭 수: ${clicksC}회`);

  // 비주식 자산 — 리서치가 없으면 만들지 않는다
  const bond = await ev(p, () => MM.UI.S.M.order.find(s => MM.UI.S.M.assets[s].cls === 'bond'));
  await ev(p, b => MM.UI.lk.openTrade(b), bond); await T.settle();
  ok(await p.isVisible('#lk-card') && !(await p.$('#lk-open')) && !(await p.$('#lk-tabs')), '채권: 카드는 시세 · 금리 정보만, 기업 리서치 단추 · 탭 없음');
  ok((await p.textContent('#lk-card')).includes('수익률'), '채권: 엔진 값(수익률 · 표면금리 · 만기) 표시');

  // 저장 · 불러오기 · 저장 형식
  await ev(p, () => MM.UI.save()); const fmt = await ev(p, () => JSON.parse(localStorage.getItem(MM.UI.KEY)).fmt);
  await p.reload(); await T.settle(); ok(await ev(p, () => !!MM.UI.S.G), '저장 뒤 새로고침 → 이어하기');
  ok(fmt === await ev(p, () => MM.SAVE_VER), '저장 형식 버전 그대로 (' + fmt + ')');
  ok(T.errors.length === 0, '데스크톱 콘솔 오류 없음' + (T.errors.length ? ': ' + T.errors.slice(0, 3).join(' | ') : ''));
  await T.close();

  /* ───────── 모바일 폭 390×844 (터치) — 시나리오 D ───────── */
  T = await boot(ROOT, { width: 390, height: 844 }); await T.start(); p = T.page;
  await ev(p, () => { MM.UI.S.v.mk.tab = 'trade'; MM.UI.nav('market', 'NOVA'); }); await T.settle(); T.reset();
  await p.locator('#tk-qty').scrollIntoViewIfNeeded(); await p.fill('#tk-qty', '4');
  const y0 = await ev(p, () => window.scrollY + document.querySelector('#view').scrollTop);
  await T.click('#lk-tkrs'); ok(await p.isVisible('#lk-body'), 'D: 모바일 — 「리서치」로 카드 펼침');
  await T.click('#lk-t-val'); await p.locator('#lk-open').scrollIntoViewIfNeeded(); const yL = await ev(p, () => window.scrollY + document.querySelector('#view').scrollTop); await T.click('#lk-open');
  let m = await ev(p, () => [MM.UI.S.view, !!document.querySelector('#lk-back')]); ok(m[0] === 'research' && m[1], 'D: 상세 리서치 + 돌아가기 막대');
  const bb = await p.locator('#lk-back').boundingBox(); ok(bb && bb.height >= 32, 'D: 돌아가기 막대 높이 ≥32px (손가락으로 누르기)');
  await T.click('#lk-back');
  m = await ev(p, () => [MM.UI.S.view, MM.UI.S.v.mk.qty, document.querySelector('#tk-qty').value, window.scrollY + document.querySelector('#view').scrollTop]);
  ok(m[0] === 'market' && m[1] === '4' && m[2] === '4', 'D: 모바일 — 주문창 복귀, 수량 4 복원');
  ok(m[3] > 200 && Math.abs(m[3] - yL) < 60, `D: 떠날 때 보던 위치로 복귀 — 맨 위로 튀지 않음 (떠난 위치 ${Math.round(yL)}, 복귀 위치 ${Math.round(m[3])})`);
  const ow = await ev(p, () => document.documentElement.scrollWidth <= window.innerWidth + 1); ok(ow, 'D: 가로 넘침 없음');
  if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT, fullPage: false });
  console.log(`      D 클릭 수: ${T.count()}회`);
  ok(T.errors.length === 0, '모바일 콘솔 오류 없음' + (T.errors.length ? ': ' + T.errors.slice(0, 3).join(' | ') : ''));
  await T.close();
  console.log(failed ? `\n${failed}개 실패` : '\n모두 통과'); process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
