/* CAPITALISM & IDIOTS 대사 엔진 시험 — 실행: node --test tests/
   원고 보존 · 정적 검증 · 엔진 연동을 따로 확인한다. 플레이테스트(사람이 실제로 해 보는 것)는 여기서 대신하지 않는다. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), crypto = require('crypto'), vm = require('vm');
const loadEngine = require('./load-engine'), ROOT = loadEngine.ROOT, { parse, stats } = require('../tools/content/ci-parse.js');
const MM = loadEngine();
const vols = fs.readdirSync(path.join(ROOT, 'docs/content')).filter(f => /^dialogue-vol(0[1-9]|[1-9]\d)\.md$/.test(f)).sort();

test('원고 보존: 원고 파일마다 팩이 있고, 팩은 그 원고의 해시를 기록한다', () => {
  assert.ok(vols.length >= 11);
  for (const f of vols) { const raw = fs.readFileSync(path.join(ROOT, 'docs/content', f)), sha = crypto.createHash('sha256').update(raw).digest('hex'), v = f.slice(12, 14);
    const pack = MM.CI_PACKS.find(p => p.vol === +v); assert.ok(pack, `VOL.${v} 팩 없음`); assert.strictEqual(pack.sha256, sha, `VOL.${v} 팩이 원고와 다름 — node tools/content/ci-parse.js 다시 실행`); }
});
test('정적 검증: 원고 인벤토리 수량 = 파싱 수량, ID 중복·동일 문장 중복 없음, ID 연속', () => {
  const seen = new Set(), texts = new Set(); let D = 0;
  for (const f of vols) { const p = parse(path.join(ROOT, 'docs/content', f)), s = stats(p);
    assert.strictEqual(p.warn.length, 0, `${f} 형식 경고: ${p.warn.slice(0, 3)}`);
    for (const [k, got] of [['독립 대사', s.lines], ['선택형 사건', s.events], ['단체 대화', s.groups]]) assert.strictEqual(p.inventory[k], got, `${f} ${k}`);
    for (const l of p.lines) { assert.ok(!seen.has(l.id), '중복 ID ' + l.id); seen.add(l.id); assert.ok(!texts.has(l.text), '동일 문장 ' + l.id); texts.add(l.text); assert.strictEqual(+l.id.slice(7), ++D, 'ID 순서 ' + l.id); }
    for (const x of [...p.events, ...p.arcs, ...p.groups]) { assert.ok(!seen.has(x.id), '중복 ID ' + x.id); seen.add(x.id); } }
  assert.strictEqual(MM.ciIndex().dup.length, 0);
});
test('엔진 연동: 대사 엔진이 있어도 시장·장부·회사 결과가 같다 (경제 엔진 불변)', () => {
  const ctx = { console }; ctx.window = ctx; vm.createContext(ctx);
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'), files = html.match(/js\/[a-z0-9-]+\.js/g).filter(f => !/^js\/(ui-|icons|notices|onboard|daily|share|ci-vol|dialogue)/.test(f));
  for (const f of files) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f }); const B = ctx.MM;
  const g1 = MM.newGame({ seed: 4242, camp: 'free', diff: 'normal' }), g2 = B.newGame({ seed: 4242, camp: 'free', diff: 'normal' });
  for (let i = 0; i < 504; i++) { MM.advance(g1); B.advance(g2); if (i === 30) { MM.duelStart(g1, 'value'); B.duelStart(g2, 'value'); } }
  const J = x => JSON.stringify(x);   // 두 실행 환경(vm)의 객체라 내용으로 비교한다
  assert.strictEqual(J(MM.rngState(g1.M)), J(B.rngState(g2.M))); assert.strictEqual(J(g1.M.idx.ALL.c), J(g2.M.idx.ALL.c));
  const a = JSON.parse(JSON.stringify(g1.P)), b = JSON.parse(JSON.stringify(g2.P)); delete a.dlg; delete a.feed; delete b.feed;
  delete a.appt; delete b.appt; delete a.icev; delete b.icev;   // 2026-12-06 일정 세션: 일정 계층(js/appt.js)은 대사 계층처럼 NPC와의 관계에 따라 달라지는 층이라 비교에서 뺀다 — 일정 엔진의 경제 불변은 tools/qa/appt/t-appt-1.js [1]
  assert.strictEqual(J(a), J(b));
  assert.ok(g1.P.dlg.inbox.length > 0, '두 해 동안 대사가 하나도 없음'); assert.deepStrictEqual(g1.P.dlgErr || [], []);
});
test('엔진 연동: 대량 주문 → 실제 화자만, 답장은 장부를 바꾸지 않음, 사건은 한 번', () => {
  const G = MM.newGame({ seed: 7, camp: 'free', diff: 'normal' }), { P, M } = G; for (let i = 0; i < 30; i++) MM.advance(G);
  MM.flow(P, M, 8e12); const O = MM.ofState(G), m = Math.floor((M.day - O.d0) / 21); for (const r of ['wm', 'sec', 'legal']) assert.ok(MM.ofHire(G, `${m}-${r}-0`).ok);
  const D = MM.ciState(P), sym = M.stocks.filter(s => M.assets[s].active).sort((x, y) => M.assets[x].v.slice(-20).reduce((s, v) => s + v, 0) - M.assets[y].v.slice(-20).reduce((s, v) => s + v, 0))[0];
  const r = MM.placeOrder(P, M, { sym, side: 'buy', type: 'market', qty: Math.floor(3e11 / M.assets[sym].last) }); assert.ok(r.ok && r.filled);
  const ev = D.pend.find(p => p.id === 'MM-KO-E041'); assert.ok(ev, 'E041 없음'); assert.ok(ev.map.MOMENTUM.name === '강태오' && ev.map.RISK.name === M.rivals.find(x => x.k === 'risk').ko);
  const n = D.pend.length; MM.ciDaily(G); assert.strictEqual(D.pend.length, n);
  const snap = JSON.stringify([P.cash, P.pos, P.trades.length, P.orders.length]); const a = MM.ciAnswer(G, ev.iid, 1); assert.ok(a.ok); assert.strictEqual(JSON.stringify([P.cash, P.pos, P.trades.length, P.orders.length]), snap);
  for (const i of D.inbox.filter(x => x.kind === 'line')) { const l = MM.ciIndex().L[i.id]; assert.strictEqual(i.text, l.text, '원고와 다른 문장'); assert.ok(!MM.CI_ACTIVE.OFF[i.id]); }
});
test('엔진 연동: 비공개 사건(부동산 퇴거)은 직원만 말하고 라이벌은 말하지 않는다', () => {
  const G = MM.newGame({ seed: 7, camp: 'free', diff: 'normal' }), { P, M } = G; for (let i = 0; i < 30; i++) MM.advance(G);
  MM.flow(P, M, 8e12); const O = MM.ofState(G), m = Math.floor((M.day - O.d0) / 21); for (const r of ['wm', 'legal']) MM.ofHire(G, `${m}-${r}-0`);
  const L = MM.reList(G), i = L.findIndex(x => x.t.one && !x.l.st); if (i < 0) return; assert.ok(MM.reBuy(G, i, 0).ok);
  const p = P.re.props[P.re.props.length - 1]; p.out = 5; p.vac = 1; MM.ciDaily(G); const D = MM.ciState(P);
  assert.ok(D.pend.some(x => x.id === 'MM-KO-E075')); const lines = D.inbox.filter(x => x.trig === 'property.tenant_exit'); assert.strictEqual(lines.length, 1); assert.strictEqual(lines[0].who.src, 'office');
});
test('엔진 연동: 저장 → 불러오기 뒤에도 같은 대화가 이어진다', () => {
  const G = MM.newGame({ seed: 99, camp: 'free', diff: 'normal' }); for (let i = 0; i < 300; i++) MM.advance(G);
  const R = MM.restore(MM.serialize(G)); for (let i = 0; i < 252; i++) { MM.advance(R); MM.advance(G); } assert.strictEqual(MM.serialize(R), MM.serialize(G));
});
test('반복 방지: 다섯 해 동안 같은 화자가 같은 대사를 세 번 이상 하지 않고, 180거래일 안에 다시 하지 않는다', () => {
  const G = MM.newGame({ seed: 3, camp: 'free', diff: 'normal' }); for (let i = 0; i < 1260; i++) MM.advance(G);
  const by = {}; for (const i of G.P.dlg.inbox.filter(x => x.kind === 'line')) (by[i.id + '|' + i.who.key] = by[i.id + '|' + i.who.key] || []).push(i.d);
  for (const k in by) { assert.ok(by[k].length <= 2, k); if (by[k].length === 2) assert.ok(by[k][1] - by[k][0] >= 180, k); }
});

test('CI 2차: 비서실 상태 변화 → 맡은 직원 본인이 말하고, 퇴사자는 권한 없이 기록만 남는다', () => {
  const G = MM.newGame({ seed: 5, camp: 'free', diff: 'normal' }), { P, M } = G; for (let i = 0; i < 25; i++) MM.advance(G); MM.ciState(P); MM.advance(G);
  MM.flow(P, M, 5e12); const O = MM.ofState(G), m = Math.floor((M.day - O.d0) / 21); for (const r of ['sec', 'wm', 'scout', 'legal']) assert.ok(MM.ofHire(G, `${m}-${r}-0`).ok);
  MM.advance(G); MM.ofOrder(G, 'TALENT', {}); for (let i = 0; i < 25; i++) MM.advance(G); const sec = O.staff.find(s => s.role === 'sec'); MM.ofRaise(G, sec.id); MM.advance(G);
  const D = MM.ciState(P), L = D.inbox.filter(i => i.who && i.who.src === 'office');
  assert.ok(L.some(i => i.trig === 'office.first_hire'), '첫 고용 대사'); assert.ok(L.some(i => i.trig === 'office.salary_review' && i.who.key === 'of:' + sec.id), '연봉 인상은 그 직원');
  for (const i of L) { assert.strictEqual(i.text, MM.ciIndex().L[i.id].text); assert.ok(!MM.CI_ACTIVE.OFF[i.id]); assert.ok(O.staff.some(s => 'of:' + s.id === i.who.key)); }
  const leg = O.staff.find(s => s.role === 'legal'); MM.ofFire(G, leg.id); MM.advance(G);
  assert.ok(!O.staff.includes(leg), '권한 회수(명단에서 빠짐)'); assert.strictEqual(D.alumni[leg.id].name, leg.name, '인물 ID와 기록은 보존');
});
test('인물 식별은 이름이 아니라 키: 라이벌과 같은 이름의 비서 후보가 나오지 않고, 대화 스레드는 키로 나뉜다', () => {
  let col = 0; for (let seed = 1; seed <= 20; seed++) { const G = MM.newGame({ seed, camp: 'free', diff: 'normal' }), R = new Set(G.M.rivals.map(r => r.ko)); for (let k = 0; k < 12; k++) { G.M.day += 21; for (const c of MM.ofCandidates(G)) if (R.has(c.name)) col++; } }
  assert.strictEqual(col, 0);
  assert.notStrictEqual(MM.ciThread({ kind: 'line', who: { key: 'rv:growth', name: '서지후' } }), MM.ciThread({ kind: 'line', who: { key: 'of:OF1', name: '서지후' } }));
  assert.strictEqual(MM.ciSpeakers(MM.newGame({ seed: 1, camp: 'free', diff: 'normal' }), 'RISK', { trig: 'market.crash' })[0].rk, 'risk');
});
