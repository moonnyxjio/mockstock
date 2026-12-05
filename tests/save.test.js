/* 저장 형식 버전·이전(migration) 테스트 — 실행: node --test tests/ */
const test = require('node:test'), assert = require('node:assert');
const loadEngine = require('./load-engine');
const MM = loadEngine();

const play = (seed, days) => { const G = MM.newGame({ seed, camp: 'free', diff: 'normal' }); for (let i = 0; i < days; i++) MM.advance(G); return G; };
const G = play(12345, 45), JSON0 = MM.serialize(G), S0 = JSON.parse(JSON0);

test('저장에 엔진 버전과 저장 형식 버전이 함께 기록된다', () => {
  assert.strictEqual(S0.app, 'MARKET MASTERS');
  assert.strictEqual(S0.ver, MM.ENGINE_VER);
  assert.strictEqual(S0.fmt, MM.SAVE_VER);
});

test('저장 → 불러오기 하면 같은 날, 같은 난수 흐름, 같은 장부로 돌아온다', () => {
  const R = MM.restore(JSON0);
  assert.strictEqual(R.M.day, G.M.day);
  assert.strictEqual(R.rsOK, true);
  assert.strictEqual(R.P.cash, G.P.cash);
  assert.strictEqual(MM.serialize(R), JSON0);
});

test('불러온 게임을 이어서 진행해도 원래 게임과 같은 시장이 된다', () => {
  const R = MM.restore(JSON0); for (let i = 0; i < 21; i++) { MM.advance(R); MM.advance(G); }
  assert.strictEqual(MM.serialize(R), MM.serialize(G));
});

test('V8.3 이전 저장(fmt 없음 = 형식 1)도 열리고 지금 형식으로 올라간다', () => {
  const old = JSON.parse(JSON0); delete old.fmt;
  const R = MM.restore(JSON.stringify(old));
  assert.strictEqual(R.rsOK, true);
  assert.strictEqual(JSON.parse(MM.serialize(R)).fmt, MM.SAVE_VER);
});

test('이전 단계가 1부터 지금 형식 직전까지 빠짐없이 있다', () => {
  for (let f = 1; f < MM.SAVE_VER; f++) assert.strictEqual(typeof MM.SAVE_MIGRATIONS[f], 'function', '형식 ' + f + ' → ' + (f + 1) + ' 단계 없음');
});

test('더 새 형식의 저장은 데이터를 건드리지 않고 거부한다', () => {
  const s = JSON.parse(JSON0); s.fmt = MM.SAVE_VER + 1; const before = JSON.stringify(s);
  assert.throws(() => MM.restore(s), /더 새 버전/);
  assert.strictEqual(JSON.stringify(s), before);
});

test('엔진 버전이 다른 저장은 거부한다 (옛 엔진을 함께 싣기 전까지)', () => {
  const s = JSON.parse(JSON0); s.ver = MM.ENGINE_VER + 1;
  assert.throws(() => MM.restore(s), /엔진 버전/);
});

test('저장 파일이 아니거나 깨진 값은 거부한다', () => {
  assert.throws(() => MM.restore('{"hello":1}'), /저장 파일이 아닙니다/);
  assert.throws(() => MM.restore(JSON0.slice(0, 200)));
  const s = JSON.parse(JSON0); s.player.cash = 'NaN'; assert.throws(() => MM.restore(s), /장부/);
  const d = JSON.parse(JSON0); d.day = 3; assert.throws(() => MM.restore(d), /날짜/);
});

test('시드가 같으면 시장이 같고, 다르면 다르다 (저장 방식의 전제)', () => {
  assert.strictEqual(MM.serialize(play(777, 30)), MM.serialize(play(777, 30)));
  assert.notStrictEqual(JSON.stringify(play(777, 30).M.assets[G.M.stocks[0]].c.slice(-5)), JSON.stringify(play(778, 30).M.assets[G.M.stocks[0]].c.slice(-5)));
});
