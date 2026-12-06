/* 엔진 3 밸런스(엔진 3·실력 연동 경험치) 회귀 테스트 — 실행: npm test */
const test = require('node:test'), assert = require('node:assert');
const MM = require('./load-engine')();
const play = (cfg, days) => { const G = MM.newGame(Object.assign({ camp: 'free', diff: 'normal' }, cfg)); for (let i = 0; i < days; i++) { MM.advance(G); if (G.P.pend) MM.decide(G, 0); } return G; };

test('새 게임은 엔진 5, 엔진 3으로 만든 게임도 그대로 저장·복원된다', () => {
  const N = MM.newGame({ seed: 7, camp: 'free', diff: 'normal' }); assert.strictEqual(N.M.v4, true); assert.strictEqual(N.M.v5, true); assert.strictEqual(N.M.opt.eng, 5);
  const G = play({ seed: 7, eng: 3 }, 60), R = MM.restore(MM.serialize(G));
  assert.strictEqual(R.M.v3, true); assert.strictEqual(R.M.v4, false); assert.strictEqual(R.rsOK, true);
  for (let i = 0; i < 21; i++) { MM.advance(R); MM.advance(G); if (R.P.pend) MM.decide(R, 0); if (G.P.pend) MM.decide(G, 0); }
  assert.strictEqual(MM.serialize(R), MM.serialize(G));
});

test('엔진 3과 엔진 4는 같은 시드에서 다른 시장을 만든다', () => {
  const a = play({ seed: 9, eng: 3 }, 40).M.idx.ALL.c.slice(-1)[0], b = play({ seed: 9 }, 40).M.idx.ALL.c.slice(-1)[0];
  assert.notStrictEqual(a, b);
});

test('새 게임은 엔진 3 이상, 엔진 2로 만든 게임도 그대로 저장·복원된다', () => {
  assert.strictEqual(MM.newGame({ seed: 7, camp: 'free', diff: 'normal' }).M.v3, true); // 엔진 4도 v3 계열
  const G = play({ seed: 7, eng: 2 }, 60), J = MM.serialize(G), R = MM.restore(J);
  assert.strictEqual(R.M.v3, false); assert.strictEqual(R.rsOK, true);
  for (let i = 0; i < 21; i++) { MM.advance(R); MM.advance(G); if (R.P.pend) MM.decide(R, 0); if (G.P.pend) MM.decide(G, 0); }
  assert.strictEqual(MM.serialize(R), MM.serialize(G));
});

test('엔진 2와 엔진 3은 같은 시드에서 다른 시장을 만든다(엔진 2는 바뀌지 않는다)', () => {
  const a = play({ seed: 9, eng: 2 }, 40).M.idx.ALL.c.slice(-1)[0], b = play({ seed: 9 }, 40).M.idx.ALL.c.slice(-1)[0];
  assert.notStrictEqual(a, b);
});

test('아무것도 안 하면 결산 경험치는 기본값(2)만 쌓인다', () => {
  const G = play({ seed: 11 }, 21 * 6), reps = G.P.journal;
  assert.ok(reps.length >= 5); reps.forEach(r => assert.strictEqual(r.xp, 2));
});

test('결산 모달: 처음 두 달·분기 말·연말·큰 변화만 띄운다', () => {
  const base = { mi: 4, ret: 0.01, ix: 0.0, year: 0, why: null };
  assert.strictEqual(MM.reportModal(base, { lvUp: false }), false);
  assert.strictEqual(MM.reportModal(Object.assign({}, base, { mi: 6 }), {}), true);
  assert.strictEqual(MM.reportModal(Object.assign({}, base, { mi: 1 }), {}), true);
  assert.strictEqual(MM.reportModal(Object.assign({}, base, { ret: 0.1 }), {}), true);
  assert.strictEqual(MM.reportModal(base, { lvUp: true }), true);
  assert.strictEqual(MM.reportModal(base, {}, { cfg: { pause: { repAll: true } } }), true);
});

test('저장 형식 2 → 3: 초과수익 최고치와 조사 단계 칸이 생긴다', () => {
  const s = JSON.parse(MM.serialize(play({ seed: 13 }, 30))); s.fmt = 2; delete s.player.st.xhw; delete s.player.st.rsch;
  const R = MM.restore(JSON.stringify(s));
  assert.strictEqual(R.P.st.xhw, null); assert.strictEqual(JSON.stringify(R.P.st.rsch), "{}");
});
