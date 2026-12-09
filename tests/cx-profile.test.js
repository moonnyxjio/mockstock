/* CHARACTER PROFILE & DISCOVERY (js/cx-profile.js) 시험. 실행: node --test tests/cx-profile.test.js */
const test = require('node:test'), assert = require('node:assert');
const MM = require('./load-engine')();
const game = (seed, n) => { const G = MM.newGame({ seed: seed || 7, camp: 'free', diff: 'normal', eng: 4 }); for (let i = 0; i < (n == null ? 30 : n); i++) MM.advance(G); return G; };
const fresh = (G, id) => { const x = MM.cxState(G.P); x.cv = []; delete x.used[id]; };
const T = MM.CXP;

test('글 파일 감사: 모든 열림 조건이 실제 원고의 대화 · 노드를 가리키고 id · 항목이 맞다', () => {
  assert.strictEqual(JSON.stringify(MM.cxProfileAudit()), '[]');
  let n = 0; for (const k in T) n += T[k].length; assert.ok(n >= 45, '사실 ' + n);
  for (const k of ['momo', 'value', 'risk', 'contra', 'growth', 'income', 'macro', 'cmdty', 'chief']) assert.ok(T[k] && T[k].some(f => f.f === 'pub'), k + ' 공개 성격 없음');
});

test('처음엔 공개 성격만 보이고, 미발견 사실의 글은 결과 어디에도 없다', () => {
  const G = game(7, 0), k = MM.cxPerson(G, 'contra').key, P = MM.cxProfile(G, k);
  assert.strictEqual(P.found.length, 1); assert.strictEqual(P.found[0].id, 'pub'); assert.strictEqual(P.hidden, T.contra.length - 1);
  const s = JSON.stringify(P); for (const f of T.contra) if (f.id !== 'pub') assert.ok(!s.includes(f.t), '미발견 글 노출: ' + f.t);
  const V = MM.hfView(G, MM.hfId(G, k)); const sv = JSON.stringify(V.cxp); for (const f of T.contra) if (f.id !== 'pub') assert.ok(!sv.includes(f.t), '프로필 화면 자료에 미발견 글 노출');
});

test('대화의 그 노드를 지나야 열린다 — 다른 길로 가면 안 열림', () => {
  const G = game(7, 0), k = MM.cxPerson(G, 'risk').key;
  fresh(G, 'MM-KO-C0036'); let c = MM.cxOpen(G, 'MM-KO-C0036', {}); MM.cxReply(G, c.iid, 0); MM.cxReply(G, c.iid, 1);   // b2(우산한테 사과) — b1(소설) 아님
  let ids = MM.cxProfile(G, k).found.map(f => f.id); assert.ok(ids.includes('gossip'), 'b에서 열려야 함'); assert.ok(!ids.includes('novel'), 'b1을 안 지났는데 열림');
  fresh(G, 'MM-KO-C0036'); c = MM.cxOpen(G, 'MM-KO-C0036', {}); MM.cxReply(G, c.iid, 0); MM.cxReply(G, c.iid, 0);
  ids = MM.cxProfile(G, k).found.map(f => f.id); assert.ok(ids.includes('novel'));
  const nv = MM.cxProfile(G, k).found.find(f => f.id === 'novel'); assert.strictEqual(nv.d, G.M.day); assert.strictEqual(nv.fresh, true);
});

test('제보: 정다은 대화에서 다른 라이벌의 사실이 열리고 제보자 이름이 붙는다', () => {
  const G = game(7, 0); fresh(G, 'MM-KO-C0036'); const c = MM.cxOpen(G, 'MM-KO-C0036', {}); MM.cxReply(G, c.iid, 0);
  const v = MM.cxProfile(G, MM.cxPerson(G, 'value').key).found.find(f => f.id === 'home'); assert.ok(v, '윤가람 사실 안 열림'); assert.strictEqual(v.by, MM.cxPerson(G, 'risk').name);
});

test('기억 태그로도 열린다 · 저장/불러오기 뒤에도 남고 대화 기록이 지워져도 남는다', () => {
  const G = game(7, 0), k = MM.cxPerson(G, 'momo').key; fresh(G, 'MM-KO-C0016');
  const c = MM.cxOpen(G, 'MM-KO-C0016', {}); const o = MM.cxOptions(G, c.iid).find(z => /차트가 아니야/.test(z.t)); MM.cxReply(G, c.iid, o.i);
  assert.ok(MM.cxTags(G, k).momo_sky); assert.ok(MM.cxProfile(G, k).found.some(f => f.id === 'sky'));
  const R = MM.restore(MM.serialize(G)); MM.cxState(R.P).hist = []; MM.cxState(R.P).cv = [];
  assert.ok(MM.cxProfile(R, k).found.some(f => f.id === 'sky'), '불러온 뒤 사라짐');
});

test('비서실장: 지금 그 자리의 사람에게 붙는다 · 엔진이 스스로 연 대화도 훑는다', () => {
  const G = game(7); MM.flow(G.P, G.M, 8e12); const O = MM.ofState(G), m = Math.floor((G.M.day - O.d0) / 21); MM.ofHire(G, `${m}-chief-0`);
  const p = MM.cxPerson(G, 'chief'); assert.ok(p, '비서실장 없음'); fresh(G, 'MM-KO-C0053');
  const c = MM.cxOpen(G, 'MM-KO-C0053', {}); MM.cxReply(G, c.iid, 0);
  assert.ok(MM.cxProfile(G, p.key).found.some(f => f.id === 'duck'));
  const G2 = game(9, 0), x = MM.cxState(G2.P), k2 = MM.cxPerson(G2, 'value').key; x.hist.push({ id: 'MM-KO-C0025', key: k2, node: 'c1', iid: 999, log: [], st: 'done' });
  assert.ok(MM.cxProfile(G2, k2).found.some(f => f.id === 'glasses'), '기록만 있는 대화를 못 훑음');
});

test('경제 불변: 발견 기록은 대사 계층(P.dlg.pf)에만 쓴다', () => {
  const G = game(7, 0); fresh(G, 'MM-KO-C0036'); const before = JSON.stringify(Object.assign({}, G.P, { dlg: null }));
  const c = MM.cxOpen(G, 'MM-KO-C0036', {}); MM.cxReply(G, c.iid, 0); MM.cxProfile(G, MM.cxPerson(G, 'risk').key);
  assert.strictEqual(JSON.stringify(Object.assign({}, G.P, { dlg: null })), before); assert.ok(G.P.dlg.pf && G.P.dlg.pf.v === 1);
});
