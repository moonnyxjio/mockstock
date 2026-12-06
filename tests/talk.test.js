/* NPC EXPERIENCE 2.0 — 대화 그래프 엔진(js/talk.js) 시험. 실행: node --test tests/talk.test.js */
const test = require('node:test'), assert = require('node:assert');
const vm = require('vm'), fs = require('fs'), path = require('path');
const loadEngine = require('./load-engine'), ROOT = loadEngine.ROOT;
const MM = loadEngine();
/* 대화 그래프 없이(js/talk*.js 빼고) 엔진만 — 경제 불변성 비교용 */
function loadBare() {
  const ctx = { console }; ctx.window = ctx; vm.createContext(ctx);
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  for (const f of html.match(/js\/[a-z0-9-]+\.js/g).filter(f => !/^js\/(ui-|icons|notices|onboard|daily|share|talk)/.test(f))) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f });
  return ctx.MM;
}
/* 대화 시험은 엔진 4 세계에 고정한다 — 시장 엔진이 바뀌어도(엔진 5, 2026-12-06) 대화 고정 장면이 시드 따라 흔들리지 않게 */
const game = (seed, n) => { const G = MM.newGame({ seed: seed || 7, camp: 'free', diff: 'normal', eng: 4 }); for (let i = 0; i < (n == null ? 30 : n); i++) MM.advance(G); return G; };
const replyAll = (G, c, pick) => { let k = 0; while (c.st === 'wait' && k < 10) { const o = MM.cxOptions(G, c.iid); if (!o.length) break; const r = MM.cxReply(G, c.iid, (pick ? pick(o, k) : o[0]).i); assert.ok(r.ok, r.msg); k++; } return k; };

test('대화 그래프: 모든 노드 연결 · 화자 · 태그 설명이 맞다', () => {
  const X = MM.cxDefs(), codes = new Set(['momo', 'value', 'risk', 'contra', 'chief', 'grp', 'income', 'growth', 'macro', 'cmdty', 'cio']);
  assert.ok(X.list.length >= 20, '대화 수 ' + X.list.length);
  for (const d of X.list) {
    assert.ok(d.n[d.start], d.id + ' 시작 노드');
    assert.ok(codes.has(d.who), d.id + ' 화자 ' + d.who);
    for (const id in d.n) { const nd = d.n[id];
      assert.ok(nd.end || nd.go || (nd.q && nd.q.length), `${d.id}.${id} 끝도 다음도 없음`);
      if (nd.go) assert.ok(d.n[nd.go], `${d.id}.${id} go→${nd.go}`);
      for (const o of nd.q || []) { assert.ok(d.n[o.to], `${d.id}.${id} → ${o.to}`); if (o.tag) assert.ok(MM.CX_TAG_TXT[o.tag.replace(/^\w+:/, '')], '태그 설명 없음 ' + o.tag); }
      if (nd.tag) assert.ok(MM.CX_TAG_TXT[nd.tag], '태그 설명 없음 ' + nd.tag);
      for (const l of (nd.s || []).concat(...(nd.alt || []).map(a => a.s))) if (typeof l !== 'string') assert.ok(codes.has(l[0]), `${d.id}.${id} 화자 ${l[0]}`); }
  }
});

test('다중 턴: 대표 대화가 3번 이상 주고받는다 (강태오 · 윤가람 · 정다은 · 비서실장)', () => {
  const G = game(7); MM.flow(G.P, G.M, 8e12); const O = MM.ofState(G), m = Math.floor((G.M.day - O.d0) / 21); MM.ofHire(G, `${m}-chief-0`);
  for (const [id, vars] of [['TMP-C-MOMO-01', {}], ['TMP-C-VALUE-01', { w: 2, l: 1, won: 1 }], ['TMP-C-RISK-01', { drop: '18%' }], ['TMP-C-CHIEF-01', {}], ['TMP-C-MOMO-03', {}]]) {
    const c = MM.cxOpen(G, id, vars); assert.ok(c, id + ' 열림');
    const n = replyAll(G, c, o => o.find(z => !z.act) || o[0]);
    assert.ok(n >= 3, `${id} 답장 ${n}번`); assert.strictEqual(c.st, 'done');
    assert.ok(c.log.filter(l => !l.me && !l.sys).length >= 4, id + ' NPC 발화 수');
  }
});

test('관계가 다르면 같은 답장에도 다른 반응', () => {
  const run = riv => { const G = game(7), x = MM.cxState(G.P); x.rel['rv:momo'] = { aff: 0, trust: 0, resp: 0, riv, grudge: 0, n: 0 };
    const c = MM.cxOpen(G, 'TMP-C-MOMO-01', {}); MM.cxReply(G, c.iid, 0); return c.log.filter(l => !l.me).map(l => l.t).join('|'); };
  assert.notStrictEqual(run(0), run(30));
});

test('기억: 약속 태그 → 몇 달 뒤 콜백, 태그가 없으면 열리지 않는다', () => {
  const G = game(7); assert.strictEqual(MM.cxOpen(G, 'TMP-C-MOMO-04', {}), null, '태그 없이 콜백이 열림');
  const c = MM.cxOpen(G, 'TMP-C-MOMO-02', {}); const o = MM.cxOptions(G, c.iid).find(z => /컵라면/.test(z.t)); MM.cxReply(G, c.iid, o.i);
  assert.ok(MM.cxTags(G, 'rv:momo').ramen); assert.strictEqual(MM.cxOpen(G, 'TMP-C-MOMO-04', {}), null, '너무 이르게 열림');
  for (let i = 0; i < 70; i++) MM.advance(G);
  const x = MM.cxState(G.P); x.cv = x.cv.filter(z => z.key !== 'rv:momo');
  const cb = MM.cxOpen(G, 'TMP-C-MOMO-04', {}); assert.ok(cb, '콜백 안 열림'); assert.ok(/전 라면 얘기/.test(cb.log[0].t), cb.log[0].t);
  assert.ok(MM.cxRecall(G, 'rv:momo').some(m => /컵라면/.test(m.t)), '기억 조회에 약속 없음');
  replyAll(G, cb); assert.ok(!MM.cxTags(G, 'rv:momo').ramen, '해결된 약속이 남음');
});

test('단체 대화: 플레이어가 끼어들고 여러 사람의 관계가 바뀐다', () => {
  const G = game(7), c = MM.cxOpen(G, 'TMP-G-CRASH-B', {}); assert.ok(c);
  const before = MM.cxRel(G, 'rv:contra').aff; MM.cxReply(G, c.iid, 0);
  assert.ok(MM.cxRel(G, 'rv:contra').aff > before); assert.ok(MM.cxRel(G, 'rv:momo').riv > 5);
  assert.ok(new Set(c.log.filter(l => l.who).map(l => l.who)).size >= 3, '말한 사람 수');
  const G2 = game(7); G2.M.day += 0; const c2 = MM.cxOpen(G2, 'TMP-G-CRASH-A', {}); assert.ok(c2 && c2.log.filter(l => l.off).length === 10, '공식 원고 G05 10줄로 시작');
});

test('선택지의 게임 행동은 분기 승부 신청뿐 — 현금·보유·주문 그대로', () => {
  const G = game(7), { P } = G, snap = JSON.stringify([P.cash, P.pos, P.trades.length, P.orders.length]);
  const c = MM.cxOpen(G, 'TMP-C-MOMO-06', {}); const o = MM.cxOptions(G, c.iid).find(z => z.act === 'duel'); const r = MM.cxReply(G, c.iid, o.i);
  assert.ok(r.act && r.act.ok, r.act && r.act.msg); assert.strictEqual(P.duel.k, 'momo'); assert.strictEqual(JSON.stringify([P.cash, P.pos, P.trades.length, P.orders.length]), snap);
  assert.strictEqual(MM.cxTopics(G, 'momo').find(t => t.id === 'TMP-C-MOMO-06').ok, false, '승부 중인데 또 신청 가능');
});

test('경제 불변: 대화 그래프가 켜져 있고 답장을 해도 시장 · 장부 결과가 같다 (2년, 시드 2개)', () => {
  const B = loadBare();
  for (const seed of [11, 4242]) {
    const g1 = MM.newGame({ seed, camp: 'free', diff: 'normal' }), g2 = B.newGame({ seed, camp: 'free', diff: 'normal' }); MM.cxSetLevel(g1, 'vhigh'); let n = 0;
    for (let i = 0; i < 504; i++) { MM.advance(g1); B.advance(g2);
      for (const c of MM.cxState(g1.P).cv.slice()) { const o = MM.cxOptions(g1, c.iid).find(z => !z.act); if (o) { MM.cxReply(g1, c.iid, o.i); n++; } } }
    assert.ok(n > 20, '답장 수 ' + n);
    const pick = G => JSON.stringify([G.M.day, G.P.cash, G.P.pos, G.P.trades, G.P.eq.slice(-5), G.M.rivals.map(r => [r.cash, r.pos, r.nav.slice(-3)]), MM.rngState(G.M)]);
    assert.strictEqual(pick(g1), pick(g2));
  }
});

test('저장 → 불러오기: 대화 도중 상태 · 관계 · 기억이 그대로 이어진다', () => {
  const G = game(7), c = MM.cxOpen(G, 'TMP-C-MOMO-01', {}); MM.cxReply(G, c.iid, 0);
  const R = MM.restore(MM.serialize(G)), c2 = MM.cxState(R.P).cv.find(z => z.iid === c.iid); assert.ok(c2); assert.strictEqual(JSON.stringify(c2.log), JSON.stringify(c.log));
  assert.deepStrictEqual(MM.cxOptions(R, c.iid), MM.cxOptions(G, c.iid)); MM.cxReply(R, c.iid, 0); MM.cxReply(G, c.iid, 0);
  for (let i = 0; i < 120; i++) { MM.advance(R); MM.advance(G); } assert.strictEqual(MM.serialize(R), MM.serialize(G));
});

test('연락 빈도: 음소거 0 · 등급이 오를수록 많아지고 · 열린 대화 한도를 넘지 않는다 (답장하지 않고 2년)', () => {
  const caps = { min: 2, norm: 3, high: 4, vhigh: 6 }, cnt = {};
  for (const lv of ['off', 'min', 'norm', 'high', 'vhigh']) { const G = MM.newGame({ seed: 7, camp: 'free', diff: 'normal' }); MM.cxSetLevel(G, lv); let mx = 0;
    for (let i = 0; i < 504; i++) { MM.advance(G); mx = Math.max(mx, MM.cxState(G.P).cv.length); }
    const x = MM.cxState(G.P); cnt[lv] = x.hist.length + x.cv.length; if (caps[lv]) assert.ok(mx <= caps[lv], `${lv} 열린 대화 ${mx}`); }
  assert.strictEqual(cnt.off, 0); assert.ok(cnt.min <= cnt.norm && cnt.norm <= cnt.high && cnt.high <= cnt.vhigh, JSON.stringify(cnt)); assert.ok(cnt.norm >= 6, JSON.stringify(cnt));
});

test('답하지 않으면 한 번 재촉하고, 그 뒤 지나간 대화가 되며 불만이 남는다', () => {
  const G = game(7); MM.cxSetLevel(G, 'min'); const c = MM.cxOpen(G, 'TMP-C-MOMO-03', {}); for (let i = 0; i < 45; i++) MM.advance(G);
  assert.ok(c.log.some(l => MM.cxDefs().nudge.momo.includes(l.t)), '재촉 없음'); assert.ok(MM.cxDefs().nudge.momo.length === 3, '공식 재촉 한마디가 임시보다 먼저'); assert.strictEqual(c.st, 'missed'); assert.ok(MM.cxRel(G, 'rv:momo').grudge >= 2);
  assert.ok(MM.cxRecall(G, 'rv:momo').some(m => /지나간/.test(m.t)));
});

test('결정성: 같은 시드 · 같은 답장이면 같은 연락이 같은 날 온다', () => {
  const run = () => { const G = MM.newGame({ seed: 99, camp: 'free', diff: 'normal' }); MM.cxSetLevel(G, 'high'); const out = [];
    for (let i = 0; i < 300; i++) { MM.advance(G); for (const c of MM.cxState(G.P).cv.slice()) { if (!c._s) { c._s = 1; out.push(c.d0 + c.id); } } } return out.join(','); };
  assert.strictEqual(run(), run());
});

test('공식 원고 사건 E041의 답장 뒤에 이어지는 대화', () => {
  const G = game(7), { P, M } = G; MM.flow(P, M, 8e12); const O = MM.ofState(G), m = Math.floor((M.day - O.d0) / 21); for (const r of ['wm', 'sec']) MM.ofHire(G, `${m}-${r}-0`);
  const D = MM.ciState(P), sym = M.stocks.filter(s => M.assets[s].active).sort((x, y) => M.assets[x].v.slice(-20).reduce((s, v) => s + v, 0) - M.assets[y].v.slice(-20).reduce((s, v) => s + v, 0))[0];
  MM.placeOrder(P, M, { sym, side: 'buy', type: 'market', qty: Math.floor(3e11 / M.assets[sym].last) }); const ev = D.pend.find(p => p.id === 'MM-KO-E041'); assert.ok(ev);
  const r = MM.ciAnswer(G, ev.iid, 3); assert.ok(r.ok && r.cx, '이어지는 대화 없음'); const c = MM.cxGet(G, r.cx);
  assert.strictEqual(c.id, 'MM-KO-C0006', '공식 확장이 임시 대사(TMP-X-E041-3)보다 먼저여야 함'); assert.ok(replyAll(G, c) >= 3);
  assert.strictEqual(MM.cxState(P).cv.concat(MM.cxState(P).hist).filter(z => /E041|C000[4-6]/.test(z.id)).length, 1, '같은 사건 확장이 두 번 열림');
});

/* ───────── 공식 VOL.01 (GPT, CONV_GRAPH_SPEC) 통합 ───────── */
const OFF = require('../docs/content/conv-vol01-manifest.json');
test('공식 원고: VOL.01 78개 모두 활성(보류 해제 14개 기록) · 모든 권의 활성/비활성이 원고 상태 기록(CONV_STATUS)과 같다', () => {
  const X = MM.cxDefs(), ST = require('../docs/content/CONV_STATUS.json');
  assert.strictEqual(X.list.filter(d => d.pack === 'official-vol01').length, 78); assert.deepStrictEqual(OFF.blocked, {}); assert.strictEqual(OFF.unblocked.ids.length, 14);
  for (const v of ST.vols) for (const [id, st] of Object.entries(v.state)) assert.strictEqual(st === 'active', !!X.by[id], `${id} 상태 ${st}`);
  const src = fs.readFileSync(path.join(ROOT, 'docs/content/conv-vol01.md'), 'utf8'); assert.strictEqual((src.match(/```json/g) || []).length, 78);
});
test('공식 VOL.01: 78개 대화의 모든 길(분기 전부)을 실제 게임 엔진에서 끝까지 — 3번 답장 · 빈 값 없음 · 화자 실재 (다른 권은 conv-build가 시험)', () => {
  const G = game(7); MM.flow(G.P, G.M, 8e12); const O = MM.ofState(G), m = Math.floor((G.M.day - O.d0) / 21); MM.ofHire(G, `${m}-chief-0`);
  const x = MM.cxState(G.P), V = { w: 2, l: 1, won: 1 }; let paths = 0, lines = 0;
  for (const d of MM.cxDefs().list.filter(z => z.pack === 'official-vol01')) {
    const p = MM.cxPerson(G, d.who); assert.ok(p, d.id + ' 화자 없음 ' + d.who);
    const play = route => { x.cv = []; delete x.used[d.id];
      if (d.need && d.need.tag) { (x.tags[p.key] = x.tags[p.key] || {})[d.need.tag] = { d: G.M.day - (d.need.ago || 0) - 1, n: 1 }; }
      const c = MM.cxOpen(G, d.id, V, 't', d.x_bind ? { bind: { key: p.key, name: p.name, src: p.src } } : null); assert.ok(c, d.id + ' 열리지 않음'); let k = 0;
      while (c.st === 'wait') { const o = MM.cxOptions(G, c.iid); const pick = o[(route >> k) & 1] || o[0]; assert.ok(MM.cxReply(G, c.iid, pick.i).ok); k++; assert.ok(k < 8); }
      assert.strictEqual(c.st, 'done'); assert.ok(k >= 3, `${d.id} 답장 ${k}번`);
      for (const l of c.log) { assert.ok(!/\{\w+\}/.test(l.t), `${d.id} 빈 값: ${l.t}`); if (!l.me && !l.sys) { assert.ok(l.nm, d.id + ' 이름 없음'); lines++; } }
      paths++; };
    for (let r = 0; r < 8; r++) play(r);
  }
  assert.strictEqual(paths, 624); assert.ok(lines > 2500, '발화 ' + lines);
});
test('우선순위: 같은 때 열 수 있으면 공식 > 프로토타입 > 임시, 공식 수동 주제가 있으면 임시 주제는 숨김', () => {
  const G = game(7); MM.cxSetLevel(G, 'vhigh'); const ids = [];
  for (let i = 0; i < 504; i++) { MM.advance(G); for (const c of MM.cxState(G.P).cv.slice()) { if (!c._s) { c._s = 1; ids.push(c.id); } const o = MM.cxOptions(G, c.iid).find(z => !z.act); if (o) MM.cxReply(G, c.iid, o.i); } }
  const off = ids.filter(id => /^MM-KO-C/.test(id)).length, tmp = ids.filter(id => /^TMP-/.test(id)).length;
  assert.ok(off > 0 && off > tmp * 2, `공식 ${off} · 임시 ${tmp}`);
  for (const code of ['momo', 'value', 'risk', 'contra']) assert.ok(MM.cxTopics(G, code).every(t => /^MM-KO-C/.test(t.id) || t.id === 'TMP-C-MOMO-06'), code + ' 임시 주제가 보임');
});
test('G05 프로토타입: 공식 G05가 나온 날 단체방이 열리고, 놀린 기억은 강태오에게 남아 30거래일 뒤 콜백', () => {
  const G = game(7); MM.cxEmit(G, 'group_g05', { code: 'grp', imp: 2 }); const c = MM.cxState(G.P).cv.find(z => z.key === 'grp:rivals'); assert.ok(c && c.id === 'MM-KO-G05.v2', c && c.id);
  assert.ok(new Set(c.log.map(l => l.who)).size >= 4); const o = MM.cxOptions(G, c.iid).find(z => /안 닫혀/.test(z.t)); MM.cxReply(G, c.iid, o.i);
  while (c.st === 'wait') MM.cxReply(G, c.iid, MM.cxOptions(G, c.iid)[0].i);
  assert.ok(MM.cxTags(G, 'rv:momo').g05_tease, '강태오 기억에 없음'); assert.ok(!MM.cxTags(G, 'grp:rivals').g05_tease);
  assert.strictEqual(MM.cxOpen(G, 'MM-KO-G05.v2-c1', {}), null, '30거래일 전에 열림');
  for (let i = 0; i < 32; i++) MM.advance(G); const x = MM.cxState(G.P); x.cv = x.cv.filter(z => z.key !== 'rv:momo');
  const cb = MM.cxOpen(G, 'MM-KO-G05.v2-c1', {}); assert.ok(cb && /지난번에 네가/.test(cb.log[0].t));
});
test('예전 저장 호환: 임시 대사(TMP) 대화가 열린 저장을 불러와도 이어서 답장되고 기록이 남는다', () => {
  const G = game(7), c = MM.cxOpen(G, 'TMP-C-MOMO-01', {}); MM.cxReply(G, c.iid, 0); const s = MM.serialize(G);
  const R = MM.restore(s), c2 = MM.cxState(R.P).cv.find(z => z.iid === c.iid); assert.ok(c2 && c2.id === 'TMP-C-MOMO-01');
  while (c2.st === 'wait') assert.ok(MM.cxReply(R, c2.iid, MM.cxOptions(R, c2.iid)[0].i).ok); assert.ok(MM.cxState(R.P).hist.some(z => z.id === 'TMP-C-MOMO-01'));
});

/* ───────── 8.6.15: 화자 고정 · 나머지 라이벌 · 급등 · INNER CIRCLE · 확장 등록부 · 인물 ID 이전 · 자동 통합 ───────── */
test('화자 고정(x_bind): E051 답장 뒤 C0007은 사건에서 실제로 답한 사람이 말하고, 그 사람이 떠나면 열리지 않는다', () => {
  const G = game(7), { P, M } = G; MM.flow(P, M, 8e12); const O = MM.ofState(G), m = Math.floor((M.day - O.d0) / 21); for (const r of ['wm', 'chief']) MM.ofHire(G, `${m}-${r}-0`);
  const sym = M.stocks.filter(s => M.assets[s].active).sort((x, y) => M.assets[x].v.slice(-20).reduce((s, v) => s + v, 0) - M.assets[y].v.slice(-20).reduce((s, v) => s + v, 0))[0];
  MM.placeOrder(P, M, { sym, side: 'buy', type: 'market', qty: Math.floor(2e11 / M.assets[sym].last) }); MM.advance(G);
  const q = (P.pos[sym] || { qty: 0 }).qty; assert.ok(q > 0, '보유 없음'); MM.placeOrder(P, M, { sym, side: 'sell', type: 'market', qty: q });
  const D = MM.ciState(P), ev = D.pend.find(z => z.id === 'MM-KO-E051'); assert.ok(ev, 'E051 없음'); const cfo = ev.map.CFO; assert.ok(cfo && cfo.key, 'CFO 화자 없음');
  const r = MM.ciAnswer(G, ev.iid, 1); assert.ok(r.cx, '이어지는 대화 없음'); const c = MM.cxGet(G, r.cx);
  assert.strictEqual(c.id, 'MM-KO-C0007'); assert.strictEqual(c.key, cfo.key); assert.ok(c.log.filter(l => !l.me && !l.sys).every(l => l.who === cfo.key && l.nm === cfo.name), '다른 사람이 말함');
  replyAll(G, c); assert.ok(MM.cxRel(G, cfo.key).n >= 1);
  const s = P.office.staff.find(z => 'of:' + z.id === cfo.key); s.leave = M.day; const x = MM.cxState(P); delete x.used['MM-KO-C0007'];
  assert.strictEqual(MM.cxOpen(G, 'MM-KO-C0007', {}, 't', { bind: { key: cfo.key, name: cfo.name, src: 'office' } }), null, '떠난 사람에게 열림');
  assert.strictEqual(MM.cxOpen(G, 'MM-KO-C0007', {}), null, '화자 고정 없이 열림');
});
test('나머지 라이벌 4명도 일상 연락(확률 절반) · 사람 탭 9명', () => {
  const G = MM.newGame({ seed: 7, camp: 'free', diff: 'normal' }); MM.cxSetLevel(G, 'vhigh'); const who = new Set();
  for (let i = 0; i < 756; i++) { MM.advance(G); for (const c of MM.cxState(G.P).cv.slice()) { who.add(c.key); const o = MM.cxOptions(G, c.iid).find(z => !z.act); if (o) MM.cxReply(G, c.iid, o.i); } }
  const n2 = ['growth', 'income', 'macro', 'cmdty'].filter(k => who.has('rv:' + k)).length; assert.ok(n2 >= 3, '연락 온 라이벌(나머지 4명 중) ' + n2);
  assert.strictEqual(MM.cxPeople(G).filter(p => p.src === 'rival').length, 8);
});
test('급등 감지: 종합지수 21거래일 +8% → 급등 단체방(C0075), 급락 단체방으로 나가지 않는다', () => {
  const G = game(7), c = G.M.idx.ALL.c, base = c[c.length - 22]; c[c.length - 1] = base * 1.1; c[c.length - 2] = base * 1.09;
  MM.cxDaily(G); const cvs = MM.cxState(G.P).cv.filter(z => z.key === 'grp:rivals'); assert.ok(cvs.some(z => z.id === 'MM-KO-C0075'), cvs.map(z => z.id).join(','));
  assert.ok(!MM.cxState(G.P).cv.some(z => /CRASH|C007[3-4]/.test(z.id)));
});
/* INNER CIRCLE 사건 → 운용 책임자 대화 · 결재는 INNER CIRCLE 세션의 tools/qa/fable/t176.js가 시험한다 */
test('확장 등록부: 모르는 화자 · 발동은 자동 비활성 → 다른 엔진이 등록하면 켜지고, cxEmit으로 실제 인물에게 대화 · cxRekey로 기억 이전', () => {
  MM.TALK_PACKS.push({ id: 'test-hf', src: 'official', convs: [{ id: 'MM-KO-C9002', who: 'scholar', title: '장학생 연락', on: 'scholar_win', imp: 2, cool: 1, start: 'a', src: 'official', n: { a: { s: ['선생님 저 이겼어요.'], q: [{ t: '축하해.', to: 'b', fx: { aff: 3 }, tag: 'ramen' }, { t: '누구?', to: 'b' }] }, b: { s: ['헤헤.'], end: 1 } } }] });
  try {
    assert.ok(/발동/.test(MM.cxInactive()['MM-KO-C9002'] || ''), '비활성 사유 없음');
    MM.cxDeclare('scholar_win', { bound: 'event', desc: '시험' }); MM.cxKeyType('hf', { alive: (G, id) => id === 's1' });
    assert.ok(!MM.cxInactive()['MM-KO-C9002'], '등록했는데 비활성');
    const G = game(7); assert.ok(MM.cxEmit(G, 'scholar_win', { bind: { key: 'hf:s1', name: '백시우', src: 'hf' }, inst: 'a1' }).ok);
    assert.strictEqual(MM.cxEmit(G, 'scholar_win', { bind: { key: 'hf:s1', name: '백시우', src: 'hf' }, inst: 'a1' }).ok, false, '같은 발동 두 번');
    const c = MM.cxState(G.P).cv.find(z => z.id === 'MM-KO-C9002'); assert.ok(c && c.log[0].nm === '백시우'); MM.cxReply(G, c.iid, 0);
    assert.strictEqual(MM.cxRel(G, 'hf:s1').aff, 3); const r = MM.cxRekey(G, 'hf:s1', 'person:42'); assert.ok(r.ok && r.n >= 1);
    assert.strictEqual(MM.cxRel(G, 'person:42').aff, 3); assert.ok(MM.cxTags(G, 'person:42').ramen); assert.ok(!MM.cxState(G.P).rel['hf:s1']); assert.ok(MM.cxState(G.P).hist.some(z => z.key === 'person:42'));
  } finally { MM.TALK_PACKS.pop(); }
});
test('원고 자동 통합: conv-build.cjs --check — 생성 팩 · 색인 · index.html이 원고와 같고 모든 길 통과', () => {
  const r = require('child_process').spawnSync(process.execPath, [path.join(ROOT, 'tools/content/conv-build.cjs'), '--check'], { encoding: 'utf8' });
  assert.strictEqual(r.status, 0, r.stdout + r.stderr); assert.ok(/오류 0/.test(r.stdout) && +(/시험한 길 (\d+)/.exec(r.stdout) || [0, 0])[1] >= 624, r.stdout);
});
test('저장 호환: 원고 개정으로 열린 대화의 원고 · 노드가 사라지면 오류 없이 「원고가 바뀌어 닫힌 대화」로 닫히고 기록 · 관계는 남는다', () => {
  const G = game(7), c = MM.cxOpen(G, 'TMP-C-MOMO-01', {}); MM.cxReply(G, c.iid, 0); const rel = MM.cxRel(G, 'rv:momo');
  const s = JSON.parse(MM.serialize(G)); s.player.dlg.x.cv.find(z => z.iid === c.iid).id = 'MM-KO-C9999'; const R = MM.restore(JSON.stringify(s));
  assert.strictEqual(MM.cxOptions(R, c.iid).length, 0); MM.advance(R); const h = MM.cxState(R.P).hist.find(z => z.iid === c.iid);
  assert.ok(h && h.st === 'retired' && /원고가 바뀌어/.test(h.log[h.log.length - 1].t)); assert.strictEqual(JSON.stringify(MM.cxRel(R, 'rv:momo')), JSON.stringify(rel)); assert.strictEqual((R.P.dlgErr || []).length, 0);
  const s2 = JSON.parse(MM.serialize(G)); s2.player.dlg.x.cv.find(z => z.iid === c.iid).node = 'zz'; const R2 = MM.restore(JSON.stringify(s2)); MM.advance(R2);
  assert.strictEqual(MM.cxState(R2.P).hist.find(z => z.iid === c.iid).st, 'retired');
});
