/* 성능 구조 시험(PERFORMANCE & SCALABILITY) — 시간으로 재지 않고 「같은 결과 · 다시 하지 않음」을 본다(환경에 따라 흔들리지 않게).
   1) 곡선 통계 · 계좌 성과를 다시 써도 처음 계산과 값이 똑같다
   2) 제보(루머)용 미리 본 시장: 뒤처져도 처음부터 다시 만들지 않고, 결과(저장 전체)가 예전 방식과 똑같다
   3) 쉬는 틈에 조금씩 만든 미리 본 시장도 결과가 똑같다
   4) 저장 크기 증가 — 1년 진행당 늘어나는 크기가 예산 안(기록 삭제 없이) */
const test = require('node:test'), assert = require('node:assert');
const loadEngine = require('./load-engine.js');
const hash = s => require('crypto').createHash('sha1').update(s).digest('hex');

test('곡선 통계: 같은 배열을 다시 물어도 · 끝에 값이 붙어도 새로 계산한 값과 똑같다', () => {
  const MM = loadEngine(), R = MM.rng(7), v = [1000]; for (let i = 0; i < 900; i++) v.push(v[v.length - 1] * (1 + (R.u() - 0.5) * 0.04));
  const fresh = a => JSON.stringify(MM.curveStats(a.slice(), 2.5));         // 새 배열 = 다시 쓰기 없음
  const a1 = MM.curveStats(v, 2.5), a2 = MM.curveStats(v, 2.5); assert.strictEqual(JSON.stringify(a1), fresh(v)); assert.strictEqual(JSON.stringify(a2), fresh(v));
  a2.ret = 999; assert.notStrictEqual(MM.curveStats(v, 2.5).ret, 999, '돌려준 값을 고쳐도 기억한 값은 그대로');
  v.push(v[v.length - 1] * 1.01); assert.strictEqual(JSON.stringify(MM.curveStats(v, 2.5)), fresh(v), '끝에 붙으면 다시 계산');
  assert.strictEqual(JSON.stringify(MM.curveStats(v, 3)), JSON.stringify(MM.curveStats(v.slice(), 3)), '금리가 바뀌면 다시 계산');
});

test('계좌 성과(MM.perf): 같은 날 여러 번 불러도 · 기록이 늘어도 다시 쓰기 전과 같은 값', () => {
  const MM = loadEngine(), G = MM.newGame({ seed: 4242, camp: 'free', diff: 'normal' });
  for (let i = 0; i < 400; i++) MM.advance(G);
  const viaMemo = () => JSON.stringify(MM.perf(G.P, G.M)), noMemo = () => { const e = G.P.eq; G.P.eq = e.slice(); const r = JSON.stringify(MM.perf(G.P, G.M)); G.P.eq = e; return r; };
  const a = viaMemo(), b = viaMemo(); assert.strictEqual(a, b); assert.strictEqual(a, noMemo());
  for (let i = 0; i < 30; i++) MM.advance(G); assert.strictEqual(viaMemo(), noMemo(), '날이 지나면 새로 계산');
  assert.strictEqual(JSON.stringify(MM.rank(G.P, G.M)), JSON.stringify(MM.rank(G.P, G.M)));
});

test('제보용 미리 본 시장: 뒤처져도 처음부터 다시 만들지 않고 결과가 똑같다 (300일, 저장 전체 비교)', () => {
  const run = (prep) => { const MM = loadEngine(), G = MM.newGame({ seed: 77, camp: 'free', diff: 'normal' }); for (let i = 0; i < 250; i++) MM.advance(G);
    prep(MM, G); let made = 0; const cm = MM.createMarket; MM.createMarket = function () { made++; return cm.apply(this, arguments); };
    for (let i = 0; i < 300; i++) MM.advance(G); MM.createMarket = cm; return { h: hash(MM.serialize(G)), made }; };
  const base = run(() => {});
  /* 오래 안 쓴 것처럼: 미리 본 시장을 지금보다 한참 뒤의 날짜로 만들어 둔다 → 예전 코드는 다시 만들었고, 지금은 앞으로 진행한다 */
  const behind = run((MM, G) => { const opt = MM.buildOpt(Object.assign({}, G.P.cfg, { seed: G.M.seed }), G.P.world && G.P.world.ov); G.L = MM.createMarket(G.M.seed, opt, G.M.day - 60); });
  assert.strictEqual(behind.h, base.h, '저장 전체가 같다');
  assert.strictEqual(behind.made, 0, `미리 본 시장을 다시 만든 횟수 ${behind.made} (뒤처져도 다시 만들지 않음)`);
});

test('쉬는 틈에 조금씩 만든 미리 본 시장(MM.lookWarm)도 결과가 똑같다', () => {
  const run = warm => { const MM = loadEngine(), G = MM.newGame({ seed: 91, camp: 'free', diff: 'normal' }); for (let i = 0; i < 200; i++) MM.advance(G);
    const G2 = MM.restore(MM.serialize(G)); if (warm) { let n = 0; while (!MM.lookWarm(G2, 1) && n < warm) n++; } for (let i = 0; i < 200; i++) MM.advance(G2); return hash(MM.serialize(G2)); };
  const none = run(0), part = run(3), full = run(1e6); assert.strictEqual(part, none); assert.strictEqual(full, none);
});

test('저장 크기: 플레이어가 아무것도 하지 않을 때 1년 진행당 늘어나는 크기 ≤ 80KB (기록 삭제 없이)', () => {
  const MM = loadEngine(), G = MM.newGame({ seed: 20261206, camp: 'free', diff: 'normal' }); for (let i = 0; i < 252 * 2; i++) MM.advance(G);
  const s2 = MM.serialize(G).length; for (let i = 0; i < 252 * 3; i++) MM.advance(G); const s5 = MM.serialize(G).length, perYear = (s5 - s2) / 3 / 1024;
  assert.ok(perYear <= 80, `1년당 ${perYear.toFixed(1)}KB`);
});

test('저장소(MM.SaveStore): IndexedDB가 없는 곳에서는 「쓸 수 없음」으로 답하고, 검사값은 잘림 · 바뀜을 잡는다', async () => {
  const MM = loadEngine(), S = MM.SaveStore; assert.ok(S, 'js/savestore.js가 엔진과 함께 실린다(DOM 없이)');
  assert.strictEqual(await S.available(), false); const r = await S.commit('k', 'x', {}); assert.strictEqual(r.ok, false); assert.strictEqual(r.reason, 'unavailable');
  const big = 'a'.repeat(5e5) + 'b' + 'c'.repeat(5e5), h = S.check(big);
  assert.notStrictEqual(S.check(big.slice(0, -1)), h, '잘림'); assert.notStrictEqual(S.check(big.slice(0, 4000) + 'X' + big.slice(4001)), h, '앞부분 바뀜');
  const a = S.nextSeq(), b = S.nextSeq(); assert.ok(b > a, '순번은 늘 증가');
});
