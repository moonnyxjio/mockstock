/* THE HUMAN FACTOR H2-A — 개인 경제(js/people-econ.js) 시험. 실행: node --test tests/people-econ.test.js
   월급은 원래 엔진의 연봉에서만, 장부는 보존식이 맞고, 성격에 따라 모으거나 무너지고, 못 버티면 파산하고 다시 벌면 재기한다. 성공 · 실패 사례를 함께 본다. */
const test = require('node:test'), assert = require('node:assert');
const MM = require('./load-engine')();
const step = (G, n) => { for (let i = 0; i < n; i++) { if (G.P.pend) MM.decide(G, G.P.pend.def); MM.advance(G); } };
function world(seed) {
  const G = MM.newGame({ seed, camp: 'free', diff: 'normal', monthly: 0 }); MM.flow(G.P, G.M, 8000e8 - G.P.cash); step(G, 21); MM.bizFound(G, { mk: 'soft', name: '가온', tick: 'GAON', cap: 300e8 }); step(G, 42);
  const c = MM.ensureBiz(G.P).cos.find(x => x.owner === 'me'); for (const role of ['CTO', 'CMO', 'COO', 'CFO']) { const t = MM.talents(G.P).filter(t => !t.emp && !t.gone && !t.self && MM.TAL_FIELDS[t.field].roles.includes(role)).sort((a, b) => MM.talRole(b, role) - MM.talRole(a, role))[0]; if (t) MM.talOffer(G, c.id, t.id, { role, sal: MM.talWant(t) * 1.6, opt: 0.02, term: 3 }); }
  MM.acFound(G, '가온대학교', 2000e8); for (const k in MM.AC_DEPTS) MM.acDept(G, k); for (const t of MM.talents(G.P)) if (!t.emp && !t.gone && t.age >= 28) t.known = 2; MM.acView(G); for (const x of MM.acProfCands(G).filter(x => !x.full).slice(0, 6)) MM.acProfHire(G, x.t.id);
  for (const r of ['chief', 'wm', 'buyer', 'estate', 'scout', 'sec']) MM.ofHire(G, MM.ofCandidates(G).filter(x => x.role === r)[0].key); MM.ofRules(G, 1e9); for (let i = 0; i < 20; i++) G.P.office.cmds.push({ id: 'T' + i, k: 'FIN_REPORT', st: 'done', by: 'x', d0: 0, log: [] });
  MM.foOpen(G); MM.foHire(G, MM.foCands(G).filter(x => !x.small).sort((a, b) => b.sk - a.sk)[0].key); MM.foMandate(G, { strat: 'balanced', autoLim: 5e8 }); MM.foFund(G, 1000e8); return G;
}
const audit = G => { const e = MM.hfAudit(G); assert.strictEqual(e.length, 0, '감사: ' + e.slice(0, 4).join(' / ')); };
const nw = a => a.c + a.u * a.ix - a.d;
/* 시험용 인물: 성격과 연봉을 정해 모델 밖 직장에 앉힌다(장부 규칙만 본다) */
function person(G, name, px, pay, age) { const r = MM.hfRegister(G, { name, age: age || 35, met: 1 }), p = MM.hfPerson(G, r.id); p.px = Object.assign({ pride: 0.5, recog: 0.5, envy: 0.5, impulse: 0.5, patience: 0.5, thrift: 0.5, humor: 0.5, duty: 0.5, gener: 0.5, show: 0.5, resil: 0.5, cope: 'plan' }, px); p.me.ex = 1; const a = MM.hfEcon.open(G, p); if (pay) a.x = { pay, d: G.M.day }; return p; }
const months = (G, n) => step(G, 21 * n);

test('장부는 임원 · 교수 · 직원 · 운용 책임자에게만 생긴다. 라이벌과 나는 자기 장부가 따로 있어 만들지 않는다. 시작 잔액이 기록된다', () => {
  const G = world(23); step(G, 30); const H = G.P.hf; assert.ok(!H.p.me.ac); for (const r of G.M.rivals) assert.ok(!MM.hfByKey(G, 'rv:' + r.k).ac, r.ko);
  for (const s of G.P.office.staff) { const a = MM.hfByKey(G, 'of:' + s.id).ac; assert.ok(a && a.f.o >= 2e6, s.name); assert.strictEqual(a.w, s.pay); }
  assert.ok(MM.hfByKey(G, 'fo:' + G.P.fo.mgr.key).ac); for (const t of G.P.ac.profs) assert.ok(MM.hfByKey(G, 'tl:' + t.id).ac, t.name); audit(G);
  assert.ok(!JSON.stringify(H).includes('"px"'), '확장 성격은 저장하지 않는다');
});

test('월급은 원래 엔진이 내는 연봉의 1/12 — 세금은 누진, 받는 만큼만 장부에 들어온다', () => {
  const G = world(23); step(G, 25); const s = G.P.office.staff.find(z => z.role === 'sec'), p = MM.hfByKey(G, 'of:' + s.id), w0 = p.ac.f.w, t0 = p.ac.f.t, pay = s.pay; months(G, 12);
  if (G.P.office.staff.includes(s) && s.pay === pay) { assert.strictEqual(p.ac.f.w - w0, 12 * Math.round(pay / 12), '받은 월급 ≠ 연봉'); assert.strictEqual(p.ac.f.t - t0, 12 * Math.round(MM.hfTax(Math.round(pay / 12) * 12) / 12), '세금'); }
  assert.ok(MM.hfTax(3e7) / 3e7 < MM.hfTax(3e8) / 3e8, '누진'); assert.strictEqual(MM.hfTax(0), 0); audit(G);
});

test('보존식: 5년 동안 달마다 — 현금 + 투자 − 빚 = 시작 + 번 돈 − 세금 − 쓴 돈 + 이자 + 투자 손익 + 탕감. 음수 없음', () => {
  for (const seed of [23, 31]) { const G = world(seed); for (let m = 0; m < 60; m++) { months(G, 1); if (m % 6 === 5) audit(G); } assert.ok(!G.P.hfErr, String(G.P.hfErr));
    let n = 0; for (const id in G.P.hf.p) { const a = G.P.hf.p[id].ac; if (!a) continue; n++; assert.ok(a.c >= 0 && a.u >= 0 && a.d >= 0 && a.l >= MM.hfEcon.SUBSIST); } assert.ok(n >= 20, '장부 ' + n); }
});

test('같은 연봉, 다른 성격: 아끼는 사람은 모으고, 씀씀이가 큰 사람은 못 모은다 (저소득 저축가 > 고소득 낭비가도 가능)', () => {
  const G = world(23); step(G, 25);
  const saver = person(G, '모으는 사람', { thrift: 0.95, show: 0.05, impulse: 0.05, patience: 0.9 }, 6e7), spender = person(G, '쓰는 사람', { thrift: 0.05, show: 0.95, impulse: 0.95, patience: 0.1 }, 6e7), rich = person(G, '많이 벌고 다 쓰는 사람', { thrift: 0.02, show: 1, impulse: 1, patience: 0.05 }, 3e8), low = person(G, '적게 벌고 모으는 사람', { thrift: 1, show: 0, impulse: 0, patience: 1 }, 3.6e7);
  for (const p of [saver, spender, rich, low]) { p.ac.c = 1e7; p.ac.u = 0; p.ac.f.o = 1e7; p.ac.f.g = 0; }
  assert.ok(MM.hfEcon.propOf(G, rich) > 1, '버는 것보다 많이 쓰는 성격'); assert.ok(MM.hfEcon.propOf(G, low) < 0.3);
  months(G, 120); audit(G);
  assert.ok(nw(saver.ac) > 1.5e8, '아끼는 사람 10년 재산 ' + Math.round(nw(saver.ac))); assert.ok(nw(saver.ac) > nw(spender.ac) * 3, '성격 차이가 재산에 안 보임');
  assert.ok(nw(rich.ac) < 5e7, '연봉 3억인데 재산 ' + Math.round(nw(rich.ac))); assert.ok(rich.ac.d > 0 || (rich.now || []).some(x => /debt|distress|tight/.test(x[1])) || rich.ac.bk, '과소비의 흔적이 없음');
  assert.ok(nw(low.ac) > 8e7 && nw(low.ac) > nw(rich.ac), `적게 벌어도 모은 사람 ${Math.round(nw(low.ac))} vs 많이 벌고 쓴 사람 ${Math.round(nw(rich.ac))}`);
  assert.ok(saver.ac.f.s < spender.ac.f.s, '쓴 돈'); assert.ok((spender.now || []).some(x => x[1] === 'splurge') || spender.ac.f.s > saver.ac.f.s * 1.3);
});

test('수입이 끊기면: 저축을 헐고 → 빚 → 빚에 쫓김 → 파산(빚 탕감, 2년 신용 불가) → 다시 벌면 재기. 사건과 기억이 남는다', () => {
  const G = world(23); step(G, 25); const p = person(G, '무너지는 사람', { thrift: 0.5, patience: 0.5 }, 0, 50); p.st = 'retired'; p.ac.c = 4e6; p.ac.u = 0; p.ac.f.o = 4e6; p.ac.f.g = 0;
  months(G, 5); assert.ok(p.ac.d > 0 && p.ac.c === 0, '빚이 안 생김'); assert.ok(p.now.some(x => x[1] === 'debt'));
  months(G, 14); assert.strictEqual(p.ac.s, 3, '파산하지 않음 (형편 ' + p.ac.s + ', 빚 ' + p.ac.d + ')'); assert.strictEqual(p.ac.d, 0); assert.ok(p.ac.f.wo > 0, '탕감 기록'); assert.strictEqual(p.ac.bk, 1);
  assert.ok(G.P.hf.ev.some(e => e.k === 'hf_distress' && e.p === p.id) && G.P.hf.ev.some(e => e.k === 'hf_bankrupt' && e.p === p.id), '사건 기록'); assert.ok(p.mem.some(m => m.k === 'bankrupt'));
  const d0 = p.ac.d; months(G, 6); assert.strictEqual(p.ac.d, d0, '파산 중에는 새 빚을 못 낸다'); assert.strictEqual(p.ac.l, MM.hfEcon.SUBSIST); audit(G);
  p.st = 'active'; p.ac.x = { pay: 5e7, d: G.M.day }; months(G, 30); assert.strictEqual(p.ac.s < 3, true, '재기하지 못함'); assert.ok(p.now.some(x => x[1] === 'recover') || G.P.hf.ev.some(e => e.k === 'hf_recovered' && e.p === p.id)); assert.ok(nw(p.ac) > 0); audit(G);
});

test('해고된 직원은 일자리를 잃고(근황), 능력에 따라 몇 달~몇 년 안에 게임 밖 회사에 자리를 잡는다. 다른 집으로 옮긴 직원은 바로 일한다', () => {
  const G = world(23); step(G, 25); const s = G.P.office.staff.find(z => z.role === 'buyer'), pid = MM.hfId(G, 'of:' + s.id), m = G.P.office.staff.find(z => z.role === 'estate'), mid = MM.hfId(G, 'of:' + m.id);
  MM.ofFire(G, s.id); m.leave = G.M.day; m.why = '다른 재벌가 비서실(으)로 이직'; step(G, 1); const p = MM.hfPerson(G, pid), q = MM.hfPerson(G, mid); assert.ok(p.now.some(x => x[1] === 'unemp'), '실직 근황'); for (let i = 0; i < 30 && G.P.office.staff.includes(m); i++) step(G, 1); step(G, 1); assert.ok(!G.P.office.staff.includes(m), '직원이 안 떠남');
  assert.ok(q.ac.x && q.ac.x.pay >= m.pay, '옮긴 직원의 새 연봉'); const w0 = q.ac.f.w; months(G, 2); assert.ok(q.ac.f.w > w0, '옮긴 직원이 월급을 못 받음');
  let found = -1; for (let i = 0; i < 72 && found < 0; i++) { months(G, 1); if (p.ac.x) found = i; } assert.ok(found >= 0, '6년 동안 재취업 못 함'); assert.ok(p.car.some(c => c.k === 'ext') && p.now.some(x => x[1] === 'newjob')); assert.ok(G.P.hf.ev.some(e => e.k === 'hf_newjob' && e.p === pid)); audit(G);
});

test('폭락장: 참을성 없는 사람은 던지고, 배짱과 참을성이 있는 사람은 더 산다 — 같은 시장, 다른 행동', () => {
  const G = world(23); step(G, 25); const weak = person(G, '던지는 사람', { patience: 0.1 }, 8e7), bold = person(G, '더 사는 사람', { patience: 0.9 }, 8e7); bold.pers.risk = 0.9; weak.pers.risk = 0.5;
  const ix = G.M.idx.ALL.c[G.M.idx.ALL.c.length - 1]; for (const p of [weak, bold]) { p.ac.c = 2e8; p.ac.u = 3e8 / ix; p.ac.ix = +ix.toFixed(4); p.ac.f.o = 5e8; p.ac.f.g = 0; }
  const c = G.M.idx.ALL.c, keep = c.slice(); for (let i = c.length - 5; i < c.length; i++) c[i] *= 0.7; const u0 = weak.ac.u, u1 = bold.ac.u; MM.hfEcon.tick(G, G.P.hf, weak); MM.hfEcon.tick(G, G.P.hf, bold);
  assert.ok(weak.ac.u < u0 * 0.5 && weak.now.some(x => x[1] === 'panic'), '던지지 않음'); assert.ok(bold.ac.u > u1 && bold.now.some(x => x[1] === 'dip'), '더 사지 않음'); for (let i = 0; i < c.length; i++) c[i] = keep[i]; MM.hfEcon.tick(G, G.P.hf, weak); MM.hfEcon.tick(G, G.P.hf, bold); audit(G);
});

test('공개 범위: 아는 사이에는 살림의 형편만, 속을 터놓는 사이가 되어야 금액과 속마음(질투 · 애착)이 보인다. 근황은 아는 사이부터', () => {
  const G = world(23); step(G, 25 + 21 * 8); const s = G.P.office.staff[0], pid = MM.hfId(G, 'of:' + s.id); let v = MM.hfView(G, pid);
  assert.ok(v.level >= 1 && v.level < 3); assert.ok(v.econ && v.econ.band && v.econ.cash === undefined, '금액이 보이면 안 됨'); assert.strictEqual(v.econ.income, s.pay, '내 직원의 연봉은 안다'); if (v.level < 2) assert.strictEqual(v.relMe.dims.envy, null);
  assert.ok(Array.isArray(v.now)); const x = MM.cxState(G.P); x.rel['of:' + s.id] = { aff: 70, trust: 70, resp: 10, riv: 0, grudge: 0, n: 30 }; v = MM.hfView(G, pid);
  assert.strictEqual(v.level, 3); assert.ok(v.econ.cash >= 0 && v.econ.nw != null && v.econ.spend > 0, '금액이 안 보임'); assert.ok(v.relMe.dims.envy != null); assert.ok(MM.HF_TXT.relSay(v.relMe.dims).includes('믿고 가까이'));
  const t = MM.talMake(G, MM.rng(9), 'open'); t.known = 0; t.fav = 1; step(G, 22); const u = MM.hfView(G, MM.hfId(G, 'tl:' + t.id)); assert.strictEqual(u.level, 0); assert.ok(!u.now.some(n => n.k === 'hobby' || n.k === 'splurge'), '모르는 사람의 사생활이 보임');
});

test('질투는 재산 차이라는 사실에서, 견줄 만한 사이일수록 크게 자란다. 내가 부자라고 호감 · 친밀이 오르지 않는다', () => {
  const G = MM.newGame({ seed: 7, camp: 'free', diff: 'normal' }); step(G, 21 * 4); const a = MM.hfRel(G, 'h2', 'me').dims, b = MM.hfRel(G, 'h6', 'me').dims;   // 서지후(질투 0.85) · 오현우(0.1)
  MM.flow(G.P, G.M, 5e12); step(G, 21 * 12); const a2 = MM.hfRel(G, 'h2', 'me').dims, b2 = MM.hfRel(G, 'h6', 'me').dims;
  assert.ok(a2.envy > a.envy + 30, `서지후 질투 ${a.envy} → ${a2.envy}`); assert.ok(b2.envy < 15, `오현우 질투 ${b2.envy}`); assert.ok(a2.envy > b2.envy * 3); assert.ok(a2.like <= a.like && a2.close <= a.close + 0.01 && b2.like <= b.like, '돈으로 호감이 오름');
  assert.ok(MM.hfTraits(G, 'rv:growth').recog > 0.9 && MM.hfTraits(G, 'h6').likes === undefined && MM.hfPerson(G, 'h6').likes[0] === 'fishing'); assert.strictEqual(MM.hfTraits(G, 'rv:momo').cope, 'joke'); assert.strictEqual(MM.hfTraits(G, 'nobody'), null);
});

test('라이벌 근황 · 재산 이력은 실제 운용 기록에서: 분기 수익률 · 순자산 기록, 이력의 마지막 값 = 순위표 순자산', () => {
  const G = MM.newGame({ seed: 7, camp: 'free', diff: 'normal' }); step(G, 252 * 3); const p = MM.hfPerson(G, 'h3'), r = G.M.rivals.find(z => z.k === 'momo'), v = MM.hfView(G, 'h3');
  assert.ok(p.wh && p.wh.v.length >= 10, '재산 이력'); assert.ok(v.hist && v.hist.v.length === p.wh.v.length); assert.ok((p.now || []).length > 0, '근황 없음'); assert.ok(p.now.every(x => ['qret', 'peak', 'hobby'].includes(x[1])));
  step(G, 63 - (G.P.hf.eq * 21 % 63 || 63) + 1); const last = MM.hfPerson(G, 'h3').wh.v.slice(-1)[0] * 1e4; assert.ok(Math.abs(last - MM.rivalNW(G.M, r)) / Math.max(1, MM.rivalNW(G.M, r)) < 0.25, '이력이 실제 순자산과 동떨어짐');
});

test('저장 복원 뒤 이어 한 판과 끊지 않고 한 판의 장부가 같다. H1 등록소(장부 없음)를 열면 장부가 생기고 감사에 통과한다', () => {
  const a = world(23); step(a, 300); const s = MM.restore(MM.serialize(a)), b = { M: s.M, P: s.P }; b.M.G = b; step(a, 300); step(b, 300); assert.strictEqual(JSON.stringify(b.P.hf), JSON.stringify(a.P.hf)); audit(b);
  const o = JSON.parse(MM.serialize(a)); for (const id in o.player.hf.p) { const p = o.player.hf.p[id]; delete p.ac; delete p.now; delete p.wh; delete p.hi; delete p.rq; } o.player.hf.v = 1; delete o.player.hf.eq;
  const r = MM.restore(JSON.stringify(o)), G = { M: r.M, P: r.P }; G.M.G = G; const w0 = MM.wealth(G.P, G.M).total; step(G, 22); assert.strictEqual(G.P.hf.v, 2); assert.ok(Object.values(G.P.hf.p).filter(p => p.ac).length >= 15, '장부가 안 생김'); audit(G); step(G, 252); audit(G); assert.ok(!G.P.hfErr);
  assert.ok(isFinite(w0));
});
