/* THE HUMAN FACTOR H1 — 공통 인물 등록소(js/people.js) 시험. 실행: node --test tests/people.test.js
   성공 사례와 실패 사례를 함께 본다: ID 중복 · 역할 변경 시 기억 유지 · 재산 이중 계산 · 경제 불변 · 저장 복원 · 옛 저장 이전 · 시간 경과 · 관계 · 사건 → 대화. */
const test = require('node:test'), assert = require('node:assert');
const vm = require('vm'), fs = require('fs'), path = require('path');
const loadEngine = require('./load-engine'), ROOT = loadEngine.ROOT;
const MM = loadEngine();
/* 등록소 없이(js/people*.js 빼고) — 경제 불변 비교 · 옛 저장 만들기용 */
function loadNoHf() {
  const ctx = { console }; ctx.window = ctx; vm.createContext(ctx);
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  for (const f of html.match(/js\/[a-z0-9-]+\.js/g).filter(f => !/^js\/(ui-|icons|notices|onboard|daily|share|people)/.test(f))) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f });
  return ctx.MM;
}
const stepOf = E => (G, n) => { for (let i = 0; i < n; i++) { if (G.P.pend) E.decide(G, G.P.pend.def); E.advance(G); } };
const step = stepOf(MM);
/* 사람이 많은 판: 내 회사 임원 4 · 내 대학 교수 6 · 비서실 6 · 패밀리오피스 운용 책임자 1 */
function world(E, seed) {
  const st = stepOf(E), G = E.newGame({ seed, camp: 'free', diff: 'normal', monthly: 0 }); E.flow(G.P, G.M, 8000e8 - G.P.cash); st(G, 21);
  E.bizFound(G, { mk: 'soft', name: '가온', tick: 'GAON', cap: 300e8 }); st(G, 42);
  const c = E.ensureBiz(G.P).cos.find(x => x.owner === 'me');
  for (const role of ['CTO', 'CMO', 'COO', 'CFO']) { const t = E.talents(G.P).filter(t => !t.emp && !t.gone && !t.self && E.TAL_FIELDS[t.field].roles.includes(role)).sort((a, b) => E.talRole(b, role) - E.talRole(a, role))[0]; if (t) E.talOffer(G, c.id, t.id, { role, sal: E.talWant(t) * 1.6, opt: 0.02, term: 3 }); }
  E.acFound(G, '가온대학교', 2000e8); for (const k in E.AC_DEPTS) E.acDept(G, k); for (const t of E.talents(G.P)) if (!t.emp && !t.gone && t.age >= 28) t.known = 2; E.acView(G);
  for (const x of E.acProfCands(G).filter(x => !x.full).slice(0, 6)) E.acProfHire(G, x.t.id);
  for (const r of ['chief', 'wm', 'buyer', 'estate', 'scout', 'sec']) { const k = E.ofCandidates(G).filter(x => x.role === r)[0]; E.ofHire(G, k.key); } E.ofRules(G, 1e9);
  for (let i = 0; i < 20; i++) G.P.office.cmds.push({ id: 'T' + i, k: 'FIN_REPORT', st: 'done', by: 'x', d0: 0, log: [] });
  E.foOpen(G); const m = E.foCands(G).filter(x => !x.small).sort((a, b) => b.sk - a.sk)[0]; E.foHire(G, m.key); E.foMandate(G, { strat: 'balanced', autoLim: 5e8 }); E.foFund(G, 1000e8);
  return G;
}
const myCo = G => MM.ensureBiz(G.P).cos.find(x => x.owner === 'me' && !x.dead);
const audit = G => { const e = MM.hfAudit(G); assert.strictEqual(e.length, 0, '감사: ' + e.slice(0, 4).join(' / ')); };

test('새 게임: 나와 라이벌 8명이 한 번씩 등록되고 ID · 키가 겹치지 않는다', () => {
  const G = MM.newGame({ seed: 7, camp: 'free', diff: 'normal' }); step(G, 5); const H = G.P.hf;
  assert.ok(H && H.p.me, '등록소 없음'); assert.strictEqual(H.p.me.role, 'player');
  const ids = G.M.rivals.map(r => MM.hfId(G, 'rv:' + r.k)); assert.strictEqual(new Set(ids).size, 8); assert.ok(ids.every(Boolean));
  assert.strictEqual(ids.join(), 'h1,h2,h3,h4,h5,h6,h7,h8', '라이벌 ID는 어느 판에서나 같다');
  assert.strictEqual(MM.hfByKey(G, 'rv:momo').name, '강태오'); assert.strictEqual(MM.hfKeyOf(G, 'h3'), 'rv:momo');
  assert.strictEqual(MM.hfAge(G, 'h1'), MM.PERSONA.value.age, '라이벌 나이는 인물 설정에서');
  assert.strictEqual(Object.keys(H.ties).length, 36, '나 + 라이벌 8명의 경쟁 관계'); audit(G); assert.ok(!G.P.hfErr);
});

test('원래 엔진의 사람(임원 · 교수 · 비서실 · 운용 책임자)이 빠짐없이 한 번씩 등록된다', () => {
  const G = world(MM, 23); step(G, 30); const H = G.P.hf, c = myCo(G);
  for (const r in c.execs) { const x = c.execs[r]; if (!x || !x.tid || x.self) continue; const p = MM.hfByKey(G, 'tl:' + x.tid); assert.ok(p, r + ' 미등록'); assert.strictEqual(p.role, 'exec'); assert.strictEqual(p.aff.n, '가온'); assert.ok(p.me.mine); }
  for (const t of G.P.ac.profs) { const p = MM.hfByKey(G, 'tl:' + t.id); assert.ok(p && p.role === 'prof' && p.aff.mine, t.name + ' 교수'); }
  for (const s of G.P.office.staff) { const p = MM.hfByKey(G, 'of:' + s.id); assert.ok(p && p.role === 'staff' && p.name === s.name); assert.strictEqual(MM.hfKeyOf(G, p.id), 'of:' + s.id); }
  const m = G.P.fo.mgr, pm = MM.hfByKey(G, 'fo:' + m.key); assert.ok(pm && pm.role === 'cio'); assert.strictEqual(MM.hfWealth(G, pm.id).income, m.pay, '소득은 원래 계약을 가리킨다');
  const self = MM.talents(G.P).find(t => t.self); if (self) assert.strictEqual(MM.hfId(G, 'tl:' + self.id), 'me', '창업자 본인 인재 기록은 나');
  const c2 = MM.hfCount(G); assert.ok(c2.mine >= 14, '내 사람 ' + c2.mine); audit(G);
});

test('역할이 바뀌어도 같은 사람: 임원 → 해임 → 인재 시장 → 교수. ID · 연대기 · 기억 · 대화 관계가 이어진다', () => {
  const G = world(MM, 23); step(G, 10); const c = myCo(G), role = Object.keys(c.execs).find(r => c.execs[r] && c.execs[r].tid && !c.execs[r].self), tid = c.execs[role].tid, key = 'tl:' + tid;
  const pid = MM.hfId(G, key); assert.ok(pid); const x = MM.cxState(G.P); x.rel[key] = { aff: 12, trust: 7, resp: 0, riv: 0, grudge: 0, n: 3 }; x.tags[key] = { ramen: { d: G.M.day } };
  MM.hfRemember(G, pid, 'gift', { n: '만년필', o: 'me' });
  const r = MM.talFire(G, c.id, role); assert.ok(r.ok !== false, r.msg); step(G, 1);
  let p = MM.hfPerson(G, pid); assert.strictEqual(MM.hfId(G, key), pid, 'ID가 바뀜'); assert.strictEqual(p.role, 'free'); assert.ok(p.me.ex && !p.me.mine);
  assert.ok(p.car.some(z => z.k === 'leave' && z.n === '가온'), '퇴사 기록 없음'); assert.ok(p.mem.some(m => m.k === 'left_me'), '떠난 기억 없음'); assert.ok(p.mem.some(m => m.k === 'gift'), '다른 엔진이 남긴 기억 유실');
  assert.ok(G.P.hf.ev.some(e => e.k === 'hf_left_me' && e.p === pid && e.v.org === '가온'), '사건 기록 없음');
  const t = MM.talById(G.P, tid); t.known = 2; t.age = Math.max(t.age, 30); const pr = MM.acProfHire(G, tid);
  if (pr.ok) { step(G, 1); p = MM.hfPerson(G, pid); assert.strictEqual(p.role, 'prof'); assert.strictEqual(MM.hfId(G, key), pid); assert.ok(p.me.mine, '다시 내 사람'); assert.ok(p.mem.some(m => m.k === 'rejoin_me'), '돌아온 기억'); assert.ok(MM.cxAlive(G, key), '교수가 대화 불가'); }
  assert.strictEqual(MM.cxRel(G, key).aff, 12, '대화 관계 유실'); assert.ok(MM.cxTags(G, key).ramen, '기억 태그 유실');
  assert.strictEqual(MM.hfRel(G, pid, 'me').dims.close >= 12, true, '관계 조회에 대화 엔진 값이 안 더해짐'); audit(G);
});

test('비서실 직원 해고 · 운용 책임자 해임: 사람은 남고, 죽은 키의 관계 · 기억 · 대화 기록이 person:<ID>로 옮겨진다', () => {
  const G = world(MM, 23); step(G, 10); const s = G.P.office.staff.find(z => z.role === 'buyer'), key = 'of:' + s.id, pid = MM.hfId(G, key), m = G.P.fo.mgr, fkey = 'fo:' + m.key, fpid = MM.hfId(G, fkey);
  const x = MM.cxState(G.P); x.rel[key] = { aff: 9, trust: 4, resp: 2, riv: 0, grudge: 1, n: 2 }; x.tags[key] = { umbrella: { d: G.M.day } }; x.rel[fkey] = { aff: 5, trust: 20, resp: 6, riv: 0, grudge: 0, n: 4 };
  MM.ciState(G.P).mem.push({ d: G.M.day, type: 'conv', who: key, conv: 'T' });
  assert.ok(MM.ofFire(G, s.id).ok !== false); assert.ok(MM.foFire(G, '해임').ok !== false); step(G, 1);
  const p = MM.hfPerson(G, pid), f = MM.hfPerson(G, fpid); assert.ok(p && f, '사람이 사라짐'); assert.strictEqual(p.name, s.name);
  assert.strictEqual(p.role, 'none'); assert.strictEqual(p.st, 'active'); assert.ok(p.me.ex); assert.strictEqual(MM.hfKeyOf(G, pid), 'person:' + pid);
  assert.strictEqual(MM.hfId(G, key), pid, '옛 키로 못 찾음'); assert.strictEqual(MM.hfByKey(G, 'person:' + pid).id, pid);
  assert.ok(!x.rel[key] && !x.tags[key], '죽은 키에 기록이 남음'); assert.strictEqual(MM.cxRel(G, 'person:' + pid).aff, 9); assert.ok(MM.cxTags(G, 'person:' + pid).umbrella);
  assert.ok(MM.ciState(G.P).mem.some(z => z.who === 'person:' + pid), '대사 엔진 기억이 안 옮겨짐'); assert.strictEqual(MM.cxRel(G, 'person:' + fpid).trust, 20);
  assert.ok(MM.cxAlive(G, 'person:' + pid), 'person 키가 살아 있지 않음'); assert.ok(!MM.cxAlive(G, key)); assert.ok(!MM.cxAlive(G, 'person:nobody'));
  assert.ok(f.car.some(z => z.k === 'leave' && /해임/.test(z.x)), '해임 사유 없음: ' + JSON.stringify(f.car)); assert.ok(f.snap && f.snap.sk === m.sk, '능력 기록 유실');
  const tie = MM.hfTies(G, pid).find(z => z.id === 'me'); assert.ok(tie && tie.types.some(z => z.k === 'boss' && z.e), '고용 관계가 끝난 것으로 남아야 함');
  step(G, 300); assert.ok(MM.hfPerson(G, pid), '시간이 지나 사라짐'); assert.strictEqual(MM.hfAge(G, pid) >= s.age + 1, true, '떠난 뒤에도 나이를 먹는다'); audit(G);
});

test('열려 있는 대화가 있으면 키 이전을 미룬다 (대화 엔진이 닫은 뒤에 옮긴다)', () => {
  const G = world(MM, 23); step(G, 10); const s = G.P.office.staff.find(z => z.role === 'chief'), key = 'of:' + s.id, pid = MM.hfId(G, key), x = MM.cxState(G.P);
  x.cv = x.cv.filter(c => c.key !== key); const c = MM.cxOpen(G, 'TMP-C-CHIEF-01', {}); assert.ok(c && c.key === key, '비서실장 대화가 안 열림');
  MM.ofFire(G, s.id); step(G, 1); assert.ok(x.cv.some(z => z.key === key), '대화가 사라짐'); assert.ok(G.P.hf.pend.some(q => q.from === key), '미룬 기록 없음'); assert.ok(x.rel[key], '열린 대화 중에 옮김');
  step(G, 45); assert.ok(!x.cv.some(z => z.key === key)); assert.strictEqual(G.P.hf.pend.length, 0); assert.ok(x.hist.some(z => z.key === 'person:' + pid), '지난 대화가 안 옮겨짐'); audit(G);
});

test('인재 엔진이 명단에서 지운 사람: 등록소에 남고(소식 끊김) 능력 기록을 간직한다. 인연 없는 사람은 5년 뒤 요약본이 된다', () => {
  const G = world(MM, 23); step(G, 10); const T = G.P.world.tal, t = MM.talMake(G, MM.rng(5), 'open'), g = MM.talMake(G, MM.rng(6), 'open'); t.known = 2; g.known = 0; g.fav = 1; step(G, 1);
  const pid = MM.hfId(G, 'tl:' + t.id), gid = MM.hfId(G, 'tl:' + g.id); assert.ok(pid, '조사한 인재 미등록'); assert.ok(gid, '관심 인재 미등록');
  const P0 = MM.hfPerson(G, gid); delete P0.me.met;
  T.list = T.list.filter(z => z !== t && z !== g); step(G, 1);
  const p = MM.hfPerson(G, pid); assert.strictEqual(p.st, 'lost'); assert.ok(p.snap && p.snap.st && p.snap.pot, '능력 기록 없음'); assert.strictEqual(MM.hfKeyOf(G, pid), 'person:' + pid); assert.ok(!MM.cxAlive(G, 'tl:' + t.id));
  step(G, 252 * 5 + 30); assert.ok(!MM.hfPerson(G, pid).stub, '만난 사람은 요약하지 않는다'); const q = MM.hfPerson(G, gid); assert.ok(q && q.stub, '요약본이 아님'); assert.ok(q.name && q.car.length >= 1); assert.ok(!MM.cxAlive(G, 'person:' + gid)); audit(G);
});

test('재산은 참조: 라이벌 = 순위표 값, 나 = 장부 순자산, 임직원 주식은 한 사람에게 한 번만', () => {
  const G = world(MM, 23); step(G, 252 * 2);
  for (const r of G.M.rivals) { const w = MM.hfWealth(G, MM.hfId(G, 'rv:' + r.k)); assert.ok(Math.abs(w.total - MM.rivalNW(G.M, r)) < 1, r.ko); assert.ok(Math.abs(w.fin + w.biz - w.total) < 1); }
  assert.ok(Math.abs(MM.hfWealth(G, 'me').total - MM.wealth(G.P, G.M).total) < 1);
  const c = myCo(G), t = MM.talents(G.P).find(z => z.emp && z.emp.cid === c.id && !z.self); c.inv.push({ name: t.name, sh: 1000, d: G.M.day, amt: 0, kind: 'emp', tid: t.id }); c.shares += 1000;
  const pid = MM.hfId(G, 'tl:' + t.id), w = MM.hfWealth(G, pid); assert.strictEqual(w.shares.length, c.inv.filter(i => i.kind === 'emp' && i.tid === t.id).length); assert.ok(w.eq > 0 && Math.abs(w.total - (w.eq + w.cash + w.inv - w.debt)) < 1e-6, '합계 = 임직원 주식 + 개인 장부'); assert.ok(w.tracked.includes('account') && !w.untracked.length, '개인 장부(H2-A)');
  const sum = Object.values(G.P.hf.p).reduce((s, p) => s + (p.id === 'me' || p.ref.rv ? 0 : MM.hfWealth(G, p.id).eq), 0), all = MM.ensureBiz(G.P).cos.reduce((s, x) => s + (x.dead ? 0 : x.inv.reduce((a, i) => a + (i.kind === 'emp' ? (x.listed ? i.sh * x.listed.last : (i.sh / x.shares) * MM.bizValue(G.P, G.M, x)) : 0), 0)), 0);
  assert.ok(sum <= all + 1e-6 && sum >= w.eq - 1e-6, `사람들의 임직원 주식 합 ${sum} > 장부의 임직원 주식 ${all}`); audit(G);
  assert.ok(!('cash' in G.P.hf.p[pid]) && !JSON.stringify(G.P.hf).includes('"total"'), '등록소가 재산 값을 저장함');
});

test('감사가 잘못을 잡는다 (실패 사례): 같은 원래 기록을 두 사람이 가리킴 · 색인 어긋남 · 주식 초과', () => {
  const G = world(MM, 23); step(G, 5); audit(G); const H = G.P.hf, a = MM.hfByKey(G, 'of:' + G.P.office.staff[0].id), b = MM.hfByKey(G, 'of:' + G.P.office.staff[1].id);
  const keep = b.ref.of; b.ref.of = a.ref.of; assert.ok(MM.hfAudit(G).some(e => /두 인물|색인/.test(e)), '중복 연결을 못 잡음'); b.ref.of = keep; audit(G);
  H.ix['tl:99999'] = 'ghost'; assert.ok(MM.hfAudit(G).some(e => /없는 인물/.test(e))); delete H.ix['tl:99999'];
  const c = myCo(G); c.inv.push({ name: 'x', sh: c.shares * 2, d: 0, amt: 0, kind: 'emp', tid: 1 }); assert.ok(MM.hfAudit(G).some(e => /주식 합/.test(e))); c.inv.pop(); audit(G);
});

test('공개 함수의 실패 사례: 없는 인물 · 남의 키 · 이름 없는 등록은 거절하고 아무것도 바꾸지 않는다', () => {
  const G = world(MM, 23); step(G, 5); const before = JSON.stringify(G.P.hf), s0 = G.P.office.staff[0], s1 = G.P.office.staff[1], a = MM.hfId(G, 'of:' + s0.id);
  assert.strictEqual(MM.hfRemember(G, 'nobody', 'x').ok, false); assert.strictEqual(MM.hfTie(G, a, 'nobody', 'acq').ok, false); assert.strictEqual(MM.hfRelAdd(G, a, a, { like: 5 }).ok, false);
  assert.strictEqual(MM.hfLink(G, a, 'of:' + s1.id).ok, false, '남의 키를 이음'); assert.strictEqual(MM.hfLink(G, a, 'zz:1').ok, false); assert.strictEqual(MM.hfRegister(G, {}).ok, false);
  assert.strictEqual(MM.hfView(G, 'nobody'), null); assert.strictEqual(MM.hfWealth(G, 'nobody'), null); assert.strictEqual(JSON.stringify(G.P.hf), before, '거절했는데 상태가 바뀜');
  const r = MM.hfRegister(G, { name: '시험 인물', age: 41, met: 1 }); assert.ok(r.ok && MM.hfPerson(G, r.id).name === '시험 인물'); assert.strictEqual(MM.hfAge(G, r.id), 41); assert.ok(MM.cxAlive(G, r.key)); audit(G);
});

test('관계: 같은 회사 임원은 동료가 되고 시간이 쌓이면 친밀 · 신뢰가 오른다(상한). 떠나면 예전 동료로 남는다. 지표는 범위를 넘지 않는다', () => {
  const G = world(MM, 23); step(G, 30); const c = myCo(G), ids = Object.keys(c.execs).filter(r => c.execs[r] && c.execs[r].tid && !c.execs[r].self).map(r => MM.hfId(G, 'tl:' + c.execs[r].tid)); assert.ok(ids.length >= 2, '임원 ' + ids.length);
  const [a, b] = ids, r0 = MM.hfRel(G, a, b); assert.ok(r0.types.some(t => t.k === 'col' && !t.e), '동료 관계 없음'); step(G, 252);
  const r1 = MM.hfRel(G, a, b); assert.ok(r1.dims.close > r0.dims.close, `친밀 ${r0.dims.close} → ${r1.dims.close}`); step(G, 252 * 4); const r2 = MM.hfRel(G, a, b); assert.ok(r2.dims.close <= 40 && r2.dims.trust <= 30, '상한 초과');
  assert.ok(r1.dims.val >= 0 && r1.dims.val <= 100); assert.strictEqual(MM.hfRel(G, a, b).dims.val, MM.hfRel(G, b, a).dims.val, '가치관 일치도는 양쪽이 같다');
  const boss = MM.hfRel(G, a, 'me'); assert.ok(boss.types.some(t => t.k === 'boss'), '고용 관계 없음');
  MM.hfRelAdd(G, a, b, { like: 500, conf: -500, bogus: 9 }, '시험'); const r3 = MM.hfRel(G, a, b); assert.strictEqual(r3.dims.like, 100); assert.strictEqual(r3.dims.conf, 0); assert.ok(r3.mem.some(m => m.x === '시험')); assert.notStrictEqual(MM.hfRel(G, b, a).dims.like, 100, '방향이 있는 지표가 양쪽에 들어감');
  const role = Object.keys(c.execs).find(r => c.execs[r] && c.execs[r].tid && MM.hfId(G, 'tl:' + c.execs[r].tid) === a); MM.talFire(G, c.id, role); step(G, 22);
  const r4 = MM.hfRel(G, a, b); assert.ok(r4.types.some(t => t.k === 'col' && t.e), '예전 동료로 남지 않음'); assert.strictEqual(r4.dims.like, 100, '떠났다고 지표가 지워짐'); audit(G);
});

test('시간 경과: 252거래일마다 한 살. 근속 1년 사건이 실제 날짜에 한 번 기록된다', () => {
  const G = world(MM, 23); step(G, 3); const s = G.P.office.staff[0], pid = MM.hfId(G, 'of:' + s.id), a0 = MM.hfAge(G, pid), r0 = MM.hfAge(G, 'h3'), since = MM.hfPerson(G, pid).me.since;
  step(G, 252 * 2 + 5); assert.strictEqual(MM.hfAge(G, 'h3'), r0 + 2); assert.ok(Math.abs(MM.hfAge(G, pid) - (a0 + 2)) <= 1);
  if (G.P.office.staff.includes(s)) { const ev = G.P.hf.ev.filter(e => e.k === 'hf_tenure' && e.p === pid); assert.strictEqual(ev.length, 1, '근속 사건 ' + ev.length); assert.strictEqual(ev[0].d, since + 252); assert.strictEqual(ev[0].v.yrs, 1); }
  audit(G);
});

test('사건 → 대화: 받을 원고가 없으면 대화 엔진에 흔적이 없고, 원고가 있으면 실제 인물 · 실제 값으로 열린다. 답장해도 경제 상태는 그대로', () => {
  const G0 = world(MM, 23); step(G0, 5); const c0 = myCo(G0), r0 = Object.keys(c0.execs).find(r => c0.execs[r] && c0.execs[r].tid && !c0.execs[r].self); MM.talFire(G0, c0.id, r0); step(G0, 1);
  assert.ok(G0.P.hf.ev.some(e => e.k === 'hf_left_me' && e.cx == null), '사건 기록'); assert.ok(!Object.keys(MM.cxState(G0.P).mk).some(k => /^hf_/.test(k)), '원고가 없는데 발동 기록이 남음');
  assert.ok(MM.CX_CAPS().on.hf_left_me && MM.CX_CAPS().on.hf_tenure && MM.CX_CAPS().keys.includes('person'), '발동 · 키 종류 미등록');
  MM.TALK_PACKS.push({ id: 'test-hf1', src: 'official', convs: [{ id: 'MM-KO-C9101', who: 'ex', title: '떠난 사람', on: 'hf_left_me', imp: 2, cool: 1, start: 'a', src: 'official', n: { a: { s: ['{org} {title} 자리, {yrs}년이었네요.'], q: [{ t: '잘 가요.', to: 'b', fx: { aff: 2 } }] }, b: { s: ['연락할게요.'], end: 1 } } }] });
  try {
    assert.ok(!MM.cxInactive()['MM-KO-C9101'], '발동이 등록돼 있어야 활성');
    const G = world(MM, 23); step(G, 5); const c = myCo(G), role = Object.keys(c.execs).find(r => c.execs[r] && c.execs[r].tid && !c.execs[r].self), tid = c.execs[role].tid, name = c.execs[role].name; MM.talFire(G, c.id, role); step(G, 1);
    const cv = MM.cxState(G.P).cv.find(z => z.id === 'MM-KO-C9101'); assert.ok(cv, '대화가 안 열림'); assert.strictEqual(cv.key, 'tl:' + tid); assert.strictEqual(cv.name, name); assert.ok(/가온 .+ 자리, 0년/.test(cv.log[0].t), cv.log[0].t);
    const w0 = JSON.stringify([G.P.cash, G.P.pos, MM.wealth(G.P, G.M).total, c.cash, c.execs]); assert.ok(MM.cxReply(G, cv.iid, 0).ok); assert.strictEqual(JSON.stringify([G.P.cash, G.P.pos, MM.wealth(G.P, G.M).total, c.cash, c.execs]), w0, '대화가 경제 상태를 바꿈');
    assert.strictEqual(MM.cxRel(G, 'tl:' + tid).aff, 2); assert.ok(G.P.hf.ev.some(e => e.k === 'hf_left_me' && e.cx === 1));
  } finally { MM.TALK_PACKS.pop(); }
});

test('숨은 정보: 조사하지 않은 인재는 PEOPLE 목록에 없고, 성격은 정밀 조사나 함께 일한 뒤에만 보인다', () => {
  const G = world(MM, 23); step(G, 5); const t = MM.talMake(G, MM.rng(77), 'tip'); t.known = 0; t.pot = 95; step(G, 1); const pid = MM.hfId(G, 'tl:' + t.id);
  if (pid) { assert.ok(!MM.hfPeople(G).some(p => p.id === pid), '모르는 천재가 목록에 나옴'); assert.strictEqual(MM.hfView(G, pid).pers, null); }
  t.known = 1; step(G, 22); const p2 = MM.hfId(G, 'tl:' + t.id); assert.ok(p2 && MM.hfPeople(G).some(p => p.id === p2)); assert.strictEqual(MM.hfView(G, p2).pers, null, '1차 조사로 성격이 보임');
  t.known = 2; step(G, 22); assert.ok(MM.hfView(G, p2).pers, '정밀 조사 뒤에도 안 보임');
  const v = MM.hfView(G, 'h1'); assert.ok(v.pers && v.canon && !v.likes, '라이벌의 취향은 공식 원고가 정본');
});

test('경제 불변: 등록소가 있어도 없어도 시장 · 장부 · 회사 · 사람 · 대화 결과가 같다 (3년, 시드 2개)', () => {
  const B = loadNoHf(); assert.ok(!B.hfSync);
  for (const seed of [23, 4242]) {
    const g1 = world(MM, seed), g2 = world(B, seed); step(g1, 252 * 3); stepOf(B)(g2, 252 * 3);
    const pick = (E, G) => JSON.stringify([G.M.day, G.P.cash, G.P.pos, G.P.eq.slice(-5), E.wealth(G.P, G.M).total, G.M.rivals.map(r => [r.cash, r.pos, r.nav.slice(-3)]), E.rngState(G.M), G.P.biz.cos.map(c => [c.id, c.cash, c.shares, c.execs]), G.P.world.tal.list.map(t => [t.id, t.emp, t.gone, t.sat]), G.P.office.staff.map(s => [s.id, s.sat, s.pay]), G.P.fo.mgr && G.P.fo.mgr.key, G.P.ac.fund, G.P.lx, G.P.re, G.P.sb, G.P.icev]);
    assert.strictEqual(pick(MM, g1), pick(B, g2), '시드 ' + seed); assert.ok(!g1.P.hfErr); audit(g1);
    /* 대화 상태는 떠난 사람의 키만 person:<ID>로 바뀐다 — 되돌려 놓으면 글자 하나 다르지 않다 */
    const canon = v => (Array.isArray(v) ? v.map(canon) : v && typeof v === 'object' ? Object.keys(v).sort().reduce((o, k) => ((o[k] = canon(v[k])), o), {}) : v);   // 옮긴 키는 객체 안에서 자리만 바뀐다
    let d1 = JSON.stringify(g1.P.dlg); for (const id in g1.P.hf.p) d1 = d1.split('"person:' + id + '"').join('"' + g1.P.hf.p[id].keys[0] + '"'); assert.strictEqual(JSON.stringify(canon(JSON.parse(d1))), JSON.stringify(canon(JSON.parse(JSON.stringify(g2.P.dlg)))), '대화 상태 시드 ' + seed);
    if (g1.P.appt) assert.strictEqual(JSON.stringify(g1.P.appt), JSON.stringify(g2.P.appt), '일정 상태 시드 ' + seed);
  }
});

test('저장 복원: 저장했다 불러와 이어 한 판과 끊지 않고 한 판의 등록소가 같다 (결정적)', () => {
  const a = world(MM, 23); step(a, 300); const s = MM.restore(MM.serialize(a)), b = { M: s.M, P: s.P }; b.M.G = b; assert.notStrictEqual(s.rsOK, false);
  assert.strictEqual(JSON.stringify(b.P.hf), JSON.stringify(a.P.hf), '저장 직후 다름'); step(a, 400); step(b, 400);
  assert.strictEqual(JSON.stringify(b.P.hf), JSON.stringify(a.P.hf), '이어 한 뒤 다름'); audit(b);
  const z = MM.restore(MM.pack ? MM.pack(MM.serialize(b)) : MM.serialize(b)); assert.strictEqual(JSON.stringify(z.P.hf), JSON.stringify(b.P.hf), '압축 저장 뒤 다름');
});

test('옛 저장 이전: 등록소가 없던 저장을 열면 지금 사람 + 지난 책임자 · 떠난 직원을 되살려 등록하고, 죽은 키의 대화 기록을 옮긴다. 경제 값은 그대로', () => {
  const B = loadNoHf(), g = world(B, 23), st = stepOf(B); st(g, 40);
  const s = g.P.office.staff.find(z => z.role === 'buyer'), key = 'of:' + s.id, m0 = g.P.fo.mgr, fkey = 'fo:' + m0.key, x = B.cxState(g.P);
  x.rel[key] = { aff: 6, trust: 3, resp: 0, riv: 0, grudge: 0, n: 1 }; x.tags[key] = { phone: { d: g.M.day } }; x.rel[fkey] = { aff: 2, trust: 11, resp: 0, riv: 0, grudge: 0, n: 2 };
  s.leave = g.M.day; s.why = '다른 재벌가 비서실(으)로 이직'; st(g, 2); assert.ok(!g.P.office.staff.includes(s), '직원이 안 떠남'); assert.ok(B.foFire(g, '해임').ok !== false);
  const m1 = B.foCands(g).filter(c => !c.small && !c.taken)[0]; if (m1) B.foHire(g, m1.key); st(g, 30);
  assert.ok(!g.P.hf, '옛 저장에 등록소가 있음'); const json = B.serialize(g), w0 = B.wealth(g.P, g.M).total;
  const r = MM.restore(json), G = { M: r.M, P: r.P }; G.M.G = G; assert.ok(Math.abs(MM.wealth(G.P, G.M).total - w0) < 1, '불러오니 순자산이 다름');
  MM.hfSync(G); const H = G.P.hf; assert.ok(H.mig && H.mig.past >= 2, '되살린 사람 ' + JSON.stringify(H.mig));
  const p = MM.hfByKey(G, key), f = MM.hfByKey(G, fkey); assert.ok(p && f, '지난 사람 미등록'); assert.strictEqual(p.name, s.name); assert.strictEqual(f.name, m0.name); assert.ok(p.me.ex && f.me.ex);
  assert.ok(/이직/.test(p.car[p.car.length - 1].x), '떠난 사유: ' + JSON.stringify(p.car)); assert.strictEqual(MM.cxRel(G, 'person:' + p.id).aff, 6); assert.ok(MM.cxTags(G, 'person:' + p.id).phone); assert.strictEqual(MM.cxRel(G, 'person:' + f.id).trust, 11);
  assert.ok(!MM.cxState(G.P).rel[key] && !MM.cxState(G.P).rel[fkey], '죽은 키가 남음'); assert.strictEqual(H.ev.length, 0, '지난 일로 사건을 만들면 안 됨');
  if (m1) assert.ok(MM.hfByKey(G, 'fo:' + m1.key).me.mine); for (const z of G.P.office.staff) assert.ok(MM.hfId(G, 'of:' + z.id)); audit(G);
  assert.ok(Math.abs(MM.wealth(G.P, G.M).total - w0) < 1, '이전이 순자산을 바꿈'); step(G, 60); audit(G); assert.ok(!G.P.hfErr);
  const again = MM.restore(MM.serialize(G)); assert.strictEqual(Object.keys(again.P.hf.p).length, Object.keys(G.P.hf.p).length, '다시 열 때 또 이전함');
});
