/* 배움터(js/learn.js) 시험. 실행: node --test tests/learn.test.js
   튜토리얼 상태 전이 · 「행동해야 완료」 판정 · 시장 불변(튜토리얼이 시세를 건드리지 않음) · 저장 복원 · 옛 저장 호환 · 판단 도우미가 엔진 값만 쓰는지. */
const test = require('node:test'), assert = require('node:assert');
const loadEngine = require('./load-engine'); const MM = loadEngine();
const ui = o => Object.assign({ view: 'home', sym: 'NOVA', cls: 'stock', side: 'buy', qty: 0, range: '6M', int: 'D', rsTab: 'overview' }, o || {});
const game = seed => MM.newGame({ seed: seed || 777, camp: 'first', diff: 'normal' });

test('처음이에요: 12단계, 행동 없이는 넘어가지 않음', () => {
  const G = game(); const { P, M } = G; MM.tutInit(P, M, 'full', ui());
  assert.strictEqual(P.tut.steps.length, 12); assert.strictEqual(P.tut.st, 'run');
  assert.strictEqual(MM.tutCheck(P, M, ui()), false, 'read 단계는 「알겠어요」 전에는 미완료');
  MM.tutFlag(P, 'ok'); assert.ok(MM.tutCheck(P, M, ui())); MM.tutAdvance(P, M, ui());
  assert.strictEqual(MM.tutCur(P).k, 'find'); assert.strictEqual(MM.tutCheck(P, M, ui({ view: 'market' })), false, '메뉴만 열면 미완료');
  MM.tutFlag(P, 'pick'); assert.ok(MM.tutCheck(P, M, ui({ view: 'market' })));
  MM.tutAdvance(P, M, ui({ view: 'market' }));
  assert.strictEqual(MM.tutCheck(P, M, ui({ view: 'market' })), false, '기간을 안 바꾸면 미완료'); assert.ok(MM.tutCheck(P, M, ui({ view: 'market', range: '1Y' })));
});
test('매수 · 시간 · 매도는 단계 시작 뒤의 실제 체결 · 날짜만 인정', () => {
  const G = game(31); const { P, M } = G; MM.tutInit(P, M, 'full', ui()); P.tut.i = P.tut.steps.indexOf('buy'); MM.tutBack(P, M, ui()); MM.tutAdvance(P, M, ui());
  assert.strictEqual(MM.tutCur(P).k, 'buy'); assert.strictEqual(MM.tutCheck(P, M, ui()), false);
  const r = MM.placeOrder(P, M, { sym: 'NOVA', side: 'buy', type: 'market', qty: 10 }); assert.ok(r.ok && r.filled, '시장가 매수 체결');
  assert.ok(MM.tutCheck(P, M, ui())); MM.tutAdvance(P, M, ui()); MM.tutAdvance(P, M, ui({ view: 'portfolio' }));
  assert.strictEqual(MM.tutCur(P).k, 'time'); for (let i = 0; i < 4; i++) MM.advance(G); assert.strictEqual(MM.tutCheck(P, M, ui()), false, '4일은 부족'); MM.advance(G); assert.ok(MM.tutCheck(P, M, ui()));
  MM.tutAdvance(P, M, ui()); assert.strictEqual(MM.tutCur(P).k, 'sell'); assert.strictEqual(MM.tutCheck(P, M, ui()), false);
  const s = MM.placeOrder(P, M, { sym: 'NOVA', side: 'sell', type: 'market', qty: 10 }); assert.ok(s.ok && s.filled); assert.ok(MM.tutCheck(P, M, ui()));
  assert.strictEqual(MM.audit(P, M).length, 0, '장부 감사 통과');
});
test('이전 · 건너뛰기 · 나중에 · 이어하기 · 끝내기', () => {
  const G = game(); const { P, M } = G; MM.tutInit(P, M, 'full', ui());
  assert.strictEqual(MM.tutBack(P, M, ui()), false, '첫 단계에서는 이전 없음');
  MM.tutSkip(P, M, ui()); assert.ok(P.tut.skip.cash); assert.strictEqual(MM.tutCur(P).k, 'find');
  assert.ok(MM.tutBack(P, M, ui())); assert.strictEqual(MM.tutCur(P).k, 'cash');
  MM.tutPause(P); assert.strictEqual(P.tut.st, 'pause'); assert.ok(MM.tutLive(P)); assert.strictEqual(MM.tutCheck(P, M, ui()), false, '멈춘 동안 판정 안 함');
  MM.tutResume(P, M, ui()); assert.strictEqual(P.tut.st, 'run');
  MM.tutQuit(P); assert.strictEqual(P.tut.st, 'quit'); assert.strictEqual(MM.tutLive(P), null);
  for (let i = 0; i < 12; i++) MM.tutSkip(P, M, ui()); assert.strictEqual(P.tut.st, 'quit', '끝낸 뒤에는 바뀌지 않음');
  MM.tutInit(P, M, 'full', ui()); for (let i = 0; i < 12; i++) MM.tutSkip(P, M, ui()); assert.strictEqual(P.tut.st, 'done'); assert.strictEqual(P.tut.runs, 2);
});
test('주식은 알아요 6단계 · 바로 시작은 기록만', () => {
  const G = MM.newGame({ seed: 9, camp: 'free', diff: 'normal' }); MM.tutInit(G.P, G.M, 'quick', ui());
  assert.deepStrictEqual(Array.from(G.P.tut.steps), ['find', 'research', 'qty', 'buy', 'time', 'sell']);
  MM.tutInit(G.P, G.M, 'none', ui()); assert.strictEqual(G.P.tut.st, 'quit'); assert.strictEqual(MM.tutLive(G.P), null);
});
test('튜토리얼은 시장을 바꾸지 않는다(같은 시드 · 같은 진행 = 같은 시세)', () => {
  const A = game(555), B = game(555); MM.tutInit(A.P, A.M, 'full', ui()); for (let i = 0; i < 12; i++) { MM.tutFlag(A.P, 'ok'); MM.tutSkip(A.P, A.M, ui()); }
  for (let i = 0; i < 30; i++) { MM.advance(A); MM.advance(B); }
  for (const s of A.M.order) assert.strictEqual(A.M.assets[s].last, B.M.assets[s].last, s);
});
test('저장 · 복원: 진행 상태 보존, 옛 저장(P.tut 없음)은 그대로', () => {
  const G = game(88); MM.tutInit(G.P, G.M, 'full', ui()); MM.tutFlag(G.P, 'ok'); MM.tutAdvance(G.P, G.M, ui()); MM.tutPause(G.P);
  const R = MM.restore(MM.serialize(G)); assert.strictEqual(R.P.tut.st, 'pause'); assert.strictEqual(R.P.tut.steps[R.P.tut.i], 'find'); assert.ok(R.P.tut.done.cash);
  const O = game(89); delete O.P.tut; const R2 = MM.restore(MM.serialize(O)); assert.strictEqual(R2.P.tut, undefined); assert.strictEqual(MM.tutLive(R2.P), null); assert.strictEqual(MM.tutProgress(R2.P), null);
});
test('판단 도우미: 엔진 값 그대로 · 주식 아닌 자산은 없음 · 상장폐지 종목도 오류 없음', () => {
  const G = game(123); const { P, M } = G; for (let i = 0; i < 70; i++) MM.advance(G);
  for (const s of M.stocks) { const b = MM.learnBrief(M, P, s), rt = MM.ratios(M, s); assert.ok(b); assert.strictEqual(b.value.per, rt.per); assert.strictEqual(b.earn.growth, rt.growth); assert.strictEqual(b.value.sPer, MM.sectorMedian(M, M.cos[s].sec, 'per')); assert.ok(b.review.length >= 2); }
  assert.strictEqual(MM.learnBrief(M, P, 'GOLD'), null); assert.strictEqual(MM.learnBrief(M, P, 'B10'), null);
  const s0 = M.stocks[0]; M.assets[s0].active = false; const b = MM.learnBrief(M, P, s0); assert.ok(b.risks.some(r => r.k === 'halt'));
  const w = MM.learnWeakCount(M); assert.ok(w.weak >= 0 && w.gone >= 0);
});
test('학습 모듈 확장: 준비된 모듈만 실행 단계가 있다', () => {
  assert.strictEqual(MM.LEARN_MODULES.filter(m => m.st === 'ready').length, 2);
  assert.ok(MM.learnRegister({ k: 'zz-test', st: 'ready', steps: [{ k: 'zz1', kind: 'read', view: null }] })); assert.deepStrictEqual(Array.from(MM.TUT_MODES['zz-test']), ['zz1']);
  const G = game(); MM.tutInit(G.P, G.M, 'zz-test', ui()); assert.strictEqual(MM.tutCur(G.P).k, 'zz1');
  MM.LEARN_MODULES.splice(MM.LEARN_MODULES.findIndex(m => m.k === 'zz-test'), 1); MM.TUT_STEPS.splice(MM.TUT_STEPS.findIndex(s => s.k === 'zz1'), 1); delete MM.TUT_MODES['zz-test'];
});
test('문장: 한국어 · 영어 단계 키가 모두 있다', () => {
  for (const l of ['ko', 'en']) for (const s of MM.TUT_STEPS) { const x = MM.LEARN_TXT[l].steps[s.k]; assert.ok(x && x.t && x.b && x.d, l + ' ' + s.k); }
  const keys = o => Object.keys(o).sort().join(); assert.strictEqual(keys(MM.LEARN_TXT.ko.ui), keys(MM.LEARN_TXT.en.ui)); assert.strictEqual(keys(MM.LEARN_TXT.ko.brief), keys(MM.LEARN_TXT.en.brief)); assert.strictEqual(keys(MM.LEARN_TXT.ko.help.mods), keys(MM.LEARN_TXT.en.help.mods));
});
