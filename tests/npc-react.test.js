/* PRE-LAUNCH F (8.6.39) — NPC 반응(js/npc-react.js) · 반복 억제(js/talk.js · js/dialogue.js) · 단체방 화자 이름(H-08). 실행: node --test tests/npc-react.test.js */
const test = require('node:test'), assert = require('node:assert');
const MM = require('./load-engine')();
const step = (G, n) => { for (let i = 0; i < n; i++) { if (G.P.pend) MM.decide(G, G.P.pend.def); MM.advance(G); } };
/* 부자 + 비서실 4명(비서실장 · 비서 · 자산관리인 · 구매 담당) — tools/qa/exp/qa-react.js와 같은 출발점 */
function rich(seed) {
  const G = MM.newGame({ seed: seed || 21, camp: 'free', diff: 'sandbox', cap: 3000e8, allOpen: true }); MM.flow(G.P, G.M, 3000e8 - G.P.cash);
  for (const role of ['chief', 'sec', 'wm', 'buyer']) { const c = MM.ofCandidates(G).filter(x => x.role === role).sort((a, b) => b.sk - a.sk)[0]; MM.ofHire(G, c.key); }
  step(G, 42); return G;
}
const newLines = (G, n0) => G.P.dlg.inbox.filter(i => i.n > n0 && i.kind === 'line');
const seq = G => G.P.dlg.seq;

test('행동 → 반응: 저택 매입·입주, 창업, 점포, 대학, 장학금, 첫 요트에 실제 인물이 공식 원고로 반응하고 행동 기록 · 기억이 남는다', () => {
  const base = MM.serialize(rich());
  const yacht = MM.LX_ITEMS.filter(x => x.cat === 'yacht')[0];
  const cases = {
    'home.buy': G => MM.lxBuyHome(G, MM.LX_HOMES[MM.LX_HOMES.length - 3].k, true),
    'biz.found': G => MM.bizFound(G, { mk: 'soft', name: '시험랩', tick: 'TSTL', cap: 50e8 }),
    'store.open': G => MM.sbFound(G, 'cafe', '한잔', 'univ'),
    'academy.found': G => MM.acFound(G, '시험대학교', 500e8),
    'academy.scholarship': G => { MM.acFound(G, '시험대학교', 500e8); MM.advance(G); return MM.acSchol(G, 2); },
    'lux.buy': G => MM.lxBuy(G, yacht.sku)
  };
  for (const [k, f] of Object.entries(cases)) {
    const G = MM.restore(base), n0 = seq(G), r = f(G); assert.ok(r && r.ok !== false, k + ' 실행 ' + (r && r.msg));
    step(G, 3);
    const L = newLines(G, n0).filter(i => i.act === k || (k === 'home.buy' && i.act === 'home.move'));   // 사서 바로 들어가면 이사 쪽 한 사람만 말할 수 있다(같은 사람 연속 금지)
    assert.ok(L.length >= 1, k + ' 반응 없음');
    for (const i of L) { assert.ok(/^MM-KO-D\d+$/.test(i.id), k + ' 공식 원고가 아님 ' + i.id); assert.ok(i.who && i.who.name, k + ' 화자 이름'); assert.ok(MM.cxAlive(G, i.who.key), k + ' 화자가 실제 인물 ' + i.who.key); }
    const A = MM.npcActs(G).filter(a => a.k === k); assert.ok(A.length >= 1, k + ' 행동 기록');
    const who = L[0].who.key, mem = MM.cxRecall(G, who).map(m => m.t).join(' / '); assert.ok(/내/.test(mem), k + ' 기억에 남지 않음: ' + mem);
  }
});

test('반응 강도: 순자산에 비해 작은 두 번째 물건에는 아무도 말하지 않는다(침묵), 같은 모델 재구매는 비서가 짚는다', () => {
  const G = rich(), x = MM.LX_ITEMS.find(i => i.cat === 'fashion' && i.grade <= 2 && !i.stock && !i.auc);
  assert.ok(MM.lxBuy(G, x.sku).ok); step(G, 2); const n0 = seq(G);
  assert.ok(MM.lxBuy(G, MM.LX_ITEMS.find(i => i.cat === 'fashion' && i.sku !== x.sku && i.grade <= 2 && !i.stock && !i.auc).sku).ok); step(G, 2);
  assert.strictEqual(newLines(G, n0).filter(i => i.act === 'lux.buy').length, 0, '작은 지출에 반응함');
  const n1 = seq(G); assert.ok(MM.lxBuy(G, x.sku).ok); step(G, 2);
  const L = newLines(G, n1).filter(i => i.act === 'lux.buy'); assert.ok(L.length === 1 && L[0].id === 'MM-KO-D0996', '재구매 반응 ' + JSON.stringify(L.map(i => i.id)));
});

test('상장 · 인수 감지: 회사 장부가 바뀐 다음 날 그 회사 사람이나 라이벌이 말한다 (장부 상태를 직접 바꾼 감지 시험)', () => {
  const G = rich(); assert.ok(MM.bizFound(G, { mk: 'soft', name: '상장시험', tick: 'IPOT', cap: 50e8 }).ok); step(G, 2);
  const c = G.P.biz.cos.find(z => z.tick === 'IPOT'), n0 = seq(G);
  c.listed = { d: G.M.day, ipoPx: 10000, last: 10000, lock: G.M.day + 126, ratio: 0.2, soldM: -1, lastFo: -99 }; step(G, 1);
  const L = newLines(G, n0).filter(i => i.act === 'biz.ipo'); assert.ok(L.length >= 1, '상장 반응 없음'); assert.ok(L.some(i => i.who.src === 'rival'), '공개된 일인데 라이벌 반응 없음');
  /* 인수: 라이벌 회사가 내 것이 됨 */
  const n1 = seq(G); const t = G.P.biz.cos.find(z => z.owner !== 'me' && !z.dead);
  if (t) { t.owner = 'me'; t.acq = { d: G.M.day, from: t.owner0 || 'value', paid: 100e8 }; step(G, 1); assert.ok(newLines(G, n1).some(i => i.act === 'biz.acquire'), '인수 반응 없음'); }
  else { const n = G.P.biz.cos.length; G.P.biz.cos.push(Object.assign({}, c, { id: 'X' + n, name: '인수시험', tick: 'ACQT', listed: null, acq: { d: G.M.day, from: 'value', paid: 100e8 } })); step(G, 1); assert.ok(newLines(G, n1).some(i => i.act === 'biz.acquire'), '인수 반응 없음'); }
});

test('옛 저장: 처음 열 때는 기준점만 잡고 지난 일에 반응하지 않는다', () => {
  const G = rich(); MM.lxBuyHome(G, MM.LX_HOMES[MM.LX_HOMES.length - 3].k, true); MM.bizFound(G, { mk: 'soft', name: '옛회사', tick: 'OLDC', cap: 50e8 });
  delete G.P.dlg.rx; G.P.dlg.act = []; const n0 = seq(G); step(G, 3);
  assert.strictEqual(newLines(G, n0).filter(i => i.act).length, 0, '지난 일에 반응함'); assert.strictEqual(MM.npcActs(G).length, 0);
  const s = MM.restore(MM.serialize(G)); assert.ok(s.P.dlg.rx, '기준점 저장');
});

test('반복 억제 10년(방치): 같은 대화 1년 안 재등장 0, 한 판 5번 이하, 같은 화자 5거래일 연속 ≤ 1, 화자 이름 빈 항목 0, 「중요」 ≤ 20%', () => {
  const G = MM.newGame({ seed: 9, camp: 'free', diff: 'normal', monthly: 300000 }), seen = new Map(), cv = new Map();
  for (let m = 0; m < 120; m++) { for (let d = 0; d < 21; d++) { if (G.P.pend) MM.decide(G, G.P.pend.def); MM.advance(G); }
    for (const i of G.P.dlg.inbox) if (!seen.has(i.n)) seen.set(i.n, i); for (const h of G.P.dlg.x.hist.concat(G.P.dlg.x.cv)) if (!cv.has(h.iid)) cv.set(h.iid, h); }
  const C = [...cv.values()].sort((a, b) => a.d0 - b.d0), last = {}, cnt = {}; let near = 0;
  for (const c of C) { if (last[c.id] != null && c.d0 - last[c.id] <= 252 && MM.cxAmbient(MM.cxDefs().by[c.id] || {})) near++; last[c.id] = c.d0; cnt[c.id] = (cnt[c.id] || 0) + 1; }
  assert.strictEqual(near, 0, '1년 안 재등장'); assert.ok(Math.max(...Object.values(cnt)) <= 5, '5번 넘음');
  const L = [...seen.values()].sort((a, b) => a.d - b.d); let b2b = 0; for (let i = 1; i < L.length; i++) if (L[i].who && L[i - 1].who && L[i].who.key === L[i - 1].who.key && L[i].d - L[i - 1].d <= 5) b2b++;
  assert.ok(b2b <= 1, '같은 화자 연속 ' + b2b);
  assert.strictEqual(L.filter(i => !i.who || !i.who.name).length, 0, '화자 이름 빈 항목');
  const convs = L.filter(i => i.kind === 'conv'); assert.ok(convs.filter(i => i.imp).length / Math.max(1, convs.length) <= 0.2, '중요 비율');
  for (const i of L.filter(i => i.kind === 'group')) assert.ok(i.lines.every(l => l.name), '단체방 줄 화자');
});

test('알림 등급: MM.ntfNpcLevel은 알림 스레드의 다섯 등급 문자열 또는 null만 돌려준다', () => {
  const G = rich(), ok = new Set(['CRITICAL', 'IMPORTANT', 'NORMAL', 'SOCIAL', 'DIGEST', null]);
  step(G, 60); for (const i of G.P.dlg.inbox) assert.ok(ok.has(MM.ntfNpcLevel(G, i)), JSON.stringify(i).slice(0, 80));
});

test('경제 불변: 반응 층(js/npc-react.js)을 빼고 돌린 같은 시드와 순자산 · 현금 · 거래 수가 같다', () => {
  const vm = require('vm'), fs = require('fs'), path = require('path'), ROOT = require('./load-engine').ROOT;
  const ctx = { console }; ctx.window = ctx; vm.createContext(ctx);
  for (const f of fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').match(/js\/[a-z0-9-]+\.js/g).filter(f => !/^js\/(ui-|icons|notices|onboard|daily|share|npc-react)/.test(f))) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f });
  const run = M2 => { const G = M2.newGame({ seed: 5, camp: 'free', diff: 'normal' }); for (let i = 0; i < 400; i++) M2.advance(G); return [Math.round(M2.wealth(G.P, G.M).total), Math.round(G.P.cash), G.P.trades.length].join(':'); };
  assert.ok(!ctx.MM.npcScan, '반응 층이 빠졌는지'); assert.strictEqual(run(MM), run(ctx.MM));
});
