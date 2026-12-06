/* 경제 QA(2026-12-06) 회귀 테스트 — 실력 없이 돈·경험치가 생기는 구멍이 다시 열리지 않는지. 실행: npm test */
const test = require('node:test'), assert = require('node:assert');
const MM = require('./load-engine')();
const game = (cfg, days) => { const G = MM.newGame(Object.assign({ camp: 'free', diff: 'normal' }, cfg)); for (let i = 0; i < (days || 0); i++) { MM.advance(G); if (G.P.pend) MM.decide(G, 0); } return G; };
const step = G => { const r = MM.advance(G); if (G.P.pend) MM.decide(G, 0); return r; };

test('엔진 5: 채권을 이자 지급일 하루만 들어서는 돈을 벌 수 없다(경과 이자)', () => {
  for (const sym of ['HYBB', 'KTB10']) {
    const G = game({ seed: 21 }), { P, M } = G; P.monthly = 0; let gain = 0, n = 0;
    while (n < 4) { step(G); if ((M.day + 1) % 63 === 0) { const nw0 = MM.netWorth(P, M), q = Math.floor(MM.availCash(P, M) * 0.95 / M.assets[sym].last); MM.placeOrder(P, M, { sym, side: 'buy', type: 'market', qty: q }); step(G); MM.placeOrder(P, M, { sym, side: 'sell', type: 'market', qty: MM.availQty(P, M, sym) }); gain += MM.netWorth(P, M) / nw0 - 1; n++; } }
    assert.ok(gain / n < 0.002, `${sym} 하루 보유 평균 ${(gain / n * 100).toFixed(2)}%`);   // 엔진 4에서는 하이일드 회당 약 +1.5%
  }
});

test('엔진 2~4 게임은 채권 가격 공식이 그대로다(경과 이자 없음)', () => {
  const G = game({ seed: 21, eng: 4 }, 70), a = G.M.assets.KTB10;
  assert.strictEqual(a.cl, undefined); assert.strictEqual(G.M.v5, false);
});

test('지주사: 사자마자 방침을 바꿔 팔아도 산 값보다 비싸게 팔리지 않는다', () => {
  const G = game({ seed: 3, diff: 'tycoon' }), { P, M } = G; P.cash = 3e10; P.netIn = 3e10;
  for (let i = 0; i < 80 && !P.hold.market.length; i++) step(G);
  assert.ok(P.hold.market.length > 0);
  for (const m of P.hold.market.slice()) { const c0 = P.cash; MM.holdBuy(G, m.id); const s = P.hold.subs[P.hold.subs.length - 1]; const v = MM.subValue(s);
    for (const k of ['div', 'bal', 'growth']) { MM.holdDir(G, s.id, k); assert.strictEqual(Math.round(MM.subValue(s)), Math.round(v), '방침 변경으로 값이 바뀜'); }
    MM.holdSell(G, s.id); assert.ok(P.cash < c0, '사고 바로 팔아서 이익'); }
});

test('지주사: 예전 저장의 자회사는 처음 볼 때 값을 그대로 이어받는다', () => {
  const s = { profit: 1e8, dir: 'growth' }, v = MM.subValue(s);
  assert.strictEqual(Math.round(v), Math.round(1e8 * (8 + 40 * 0.07))); s.dir = 'div'; assert.strictEqual(Math.round(MM.subValue(s)), Math.round(v));
});

test('뉴스 예측: 모든 뉴스에 아무 자산이나 찍어도 경험치가 거의 쌓이지 않는다', () => {
  const G = game({ seed: 5 }), { P, M } = G; let calls = 0; const xp0 = () => { let t = P.xp; for (let l = 1; l < P.lv; l++) t += MM.needXP(l); return t; }; let callXP = 0;
  for (let d = 0; d < 252; d++) { const r = step(G); (r.out || []).filter(e => e.k === 'call').forEach(e => { const m = /\+(\d+) XP/.exec(e.m); if (m) callXP += +m[1]; });
    M.news.filter(n => n.d === M.day && MM.callable(M, n)).forEach(n => { if (MM.makeCall(G, n.id, 'PUPP', 1).ok) calls++; }); }
  assert.ok(calls > 20, '예측 수 ' + calls); assert.ok(callXP <= 60, '예측 경험치 ' + callXP);   // 고치기 전: 1년 약 1,500 (예측 155건)
});

test('엔진 5: 예약 주문도 대량이면 시장가와 같은 충격을 맞는다', () => {
  const G = game({ seed: 8, diff: 'tycoon' }, 30), { P, M } = G, sym = M.stocks.filter(x => M.assets[x].active).sort((a, b) => M.assets[a].last * M.cos[a].shares - M.assets[b].last * M.cos[b].shares)[2], a = M.assets[sym];
  const qty = Math.floor(P.cash * 0.45 / a.last), imp = MM.walk(M, sym, 'buy', qty).avg / a.last - 1;
  MM.placeOrder(P, M, { sym, side: 'buy', type: 'sched', qty, days: 1 }); step(G); const t = P.trades[P.trades.length - 1];
  assert.strictEqual(t.sym, sym); const paid = t.px / a.o[a.o.length - 1] - 1; assert.ok(paid > imp * 0.5, `예약 ${(paid * 100).toFixed(2)}% vs 시장가 ${(imp * 100).toFixed(2)}%`);
});
