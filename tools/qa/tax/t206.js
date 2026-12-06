// THREAT & INCIDENT II 단위 시험 (8.6.38). 사용: node tools/qa/tax/t206.js
// 발생 조건 확장 · 피해가 순자산에 묶이지 않음 · 실제 인물 연결 · 조사 · 후속 영향(회수 · 평판 · 신뢰 · 취약 · 소송 · 보험료) · 장부 일치 · 예방의 한계 · 비용 대비 효과 · 대사 발동 · 저장 복원 · 꺼진 게임
const load = require('./load.js'), MM = load(), E = MM;
let fail = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fail++; console.log('  FAIL', m); } return c; }, near = (a, b, tol) => Math.abs(a - b) <= (tol == null ? 2 : tol), sec = t => console.log('· ' + t);
const step = (G, d) => { const out = []; for (let i = 0; i < d; i++) { if (G.P.pend) E.decide(G, G.P.pend.def); out.push(...E.advance(G).out); } return out; };
const aud = G => [].concat(E.audit(G.P, G.M), E.taxAudit(G), E.riskAudit(G), E.bizAudit(G.P), E.lxAudit(G), E.facAudit(G), E.reAudit(G), E.ofAudit(G));
const NG = (o, cash) => { const G = E.newGame(Object.assign({ seed: 31, camp: 'free', diff: 'normal', tax: false }, o)); E.flow(G.P, G.M, cash - G.P.cash); G.P.tier = E.TIERS.length - 1; if (!G.P.lx) E.lxStart(G); return G; };
function rich(G, o) { o = o || {}; step(G, 3); const P = G.P; let nb = 0; for (const q of E.lxShop(G).filter(q => q.x.kind === 'col' && q.price > 1e8)) { if (nb >= 8) break; if (E.lxBuy(G, q.x.sku).ok) nb++; }
  E.lxBuyHome(G, 'mansion', true); const pid = P.lx.props[0].id; for (const k of ['library', 'garden']) E.facBuild(G, pid, k);
  if (o.co !== false) { const c = E.bizFound(G, { mk: 'soft', name: '위험소프트', tick: 'RISK', cap: 300e8 }); E.bizDevStart(G, c.c.id, { name: '제품', delta: 3, budget: 5e8, risk: 'safe' }); }
  if (o.staff !== false) for (const role of o.roles || ['chief', 'sec', 'butler']) { const c = E.ofCandidates(G).find(x => x.role === role && !x.taken); if (c) E.ofHire(G, c.key); }
  step(G, o.days || 60); const R = G.P.risk; R.inc = []; for (const t in E.RISK_TYPES) R.cool[t] = 1e9; return G; }
const force = (G, k, tg, x) => { const R = G.P.risk, I = Object.assign({ id: ++R.seq, k, st: 'sign', d0: G.M.day - 30, due: G.M.day + 1, x: 0.5, pv0: 0, why: [['시험', '1']], tg, sev: 0.8, loss: 0, ins: 0, rec: 0, cost: 0 }, x || {}); R.inc.push(I); return I; };
const until = (G, id, st0, max) => { for (let i = 0; i < (max || 200) && G.P.risk.inc.find(x => x.id === id).st !== st0; i++) step(G, 1); return G.P.risk.inc.find(x => x.id === id); };
const hz = (G, k) => E.riskView(G).hazards.find(h => h.k === k);

sec('A. 발생 조건: 순자산이 같아도 실제 상태가 다르면 위험이 다르다');
{ const G = rich(NG({}, 3000e8)), P = G.P, v = E.riskView(G), x0 = hz(G, 'insider').x;
  ok(v.trust === 60 && v.liquid >= P.cash && v.access > 0 && v.probeCost > 0 && v.residual.cap < 1, `조회: 직원 신뢰 ${v.trust} · 유동자산 · 직원 권한 평균 ${v.access.toFixed(2)}`);
  P.risk.trust = 20; const x1 = hz(G, 'insider').x; ok(x1 > x0 && hz(G, 'insider').why.some(w => /직원 신뢰/.test(w[0])), `직원 신뢰가 낮으면 내부자 위험이 오른다: ${x0.toFixed(3)} → ${x1.toFixed(3)}`); P.risk.trust = 60;
  const s0 = hz(G, 'imperson').x; E.cxState(P).rel['rv:' + G.M.rivals[0].k] = { aff: 0, trust: 0, resp: 0, riv: 40, grudge: 30 }; const s1 = hz(G, 'imperson').x; ok(s1 > s0 && hz(G, 'imperson').why.some(w => /경쟁자/.test(w[0])) && E.riskView(G).foe.key === 'rv:' + G.M.rivals[0].k, `사이가 나쁜 경쟁자가 있으면 사칭 · 평판 · 기밀 · 분쟁 위험이 오른다: ${s0.toFixed(3)} → ${s1.toFixed(3)}`);
  P.risk.vuln.accident = G.M.day + 100; ok(hz(G, 'accident').why.some(w => /뒤탈/.test(w[0])), '지난 사건의 뒤탈이 노출도에 반영된다');
  const a = hz(G, 'theft').x; E.flow(P, G.M, 5000e8); const b = hz(G, 'theft').x; ok(near(b, a, 0.08), `현금만 5,000억 늘어도 도난 위험은 거의 그대로(소장품이 기준): ${a.toFixed(3)} → ${b.toFixed(3)}`); }

sec('B. 피해는 순자산이 아니라 걸린 자산 · 거래 · 권한에서 나온다');
{ const run = cashAdd => { const G = rich(NG({}, 3000e8)), P = G.P; if (cashAdd) E.flow(P, G.M, cashAdd); const I = force(G, 'trespass', { home: P.lx.props[0].id, name: '저택' }); step(G, 2); const J = force(G, 'imperson', {}); step(G, 2); return { tr: P.risk.inc.find(i => i.id === I.id).loss, im: P.risk.inc.find(i => i.id === J.id).claim, price: P.lx.props[0].price }; }, A = run(0), B = run(20000e8);
  ok(A.tr > 0 && near(A.tr, B.tr, A.tr * 0.02) && A.tr <= A.price * 0.01 + 2, `침입 피해 = 집 값의 1% 안쪽, 순자산이 7배여도 같다: ${A.tr} · ${B.tr}`); ok(A.im > 0 && B.im <= A.im * 1.6, `사칭 배상 요구는 노출도에서 나온다(순자산 비례 아님): ${A.im} · ${B.im}`);
  const G = rich(NG({}, 3000e8)), P = G.P, ss = P.office.staff, hi = ss.find(s => s.role === 'chief'), lo = ss.find(s => s.role === 'butler'); const one = (s, acc) => { const c0 = P.cash, I = force(G, 'insider', { staff: s.id, name: s.name, role: s.role, acc }); step(G, 2); return { loss: P.risk.inc.find(i => i.id === I.id).loss, dc: c0 - P.cash }; };
  if (hi && lo) { const a = one(hi, E.RISK.ACCESS.chief) , b = one(lo, E.RISK.ACCESS.butler); ok(a.loss / (hi.pay || 1) > b.loss / (lo.pay || 1), `내부자 피해는 그 직원의 권한에 비례: 총괄 ${a.loss} · 집사 ${b.loss}`); E.riskProt(G, 'acc', 3); const c = one(hi, E.RISK.ACCESS.chief); ok(c.loss < a.loss, '접근 권한 관리 3단계면 같은 사건의 피해가 준다: ' + c.loss); }
  const D = force(G, 'dispute', { name: '매각한 회사의 인수자', base: 'sale', amt: 3e8 }); step(G, 2); const d1 = P.risk.inc.find(i => i.id === D.id); ok(near(d1.claim, 3e8 * (0.5 + 0.8), 3), '분쟁 요구액 = 다툼이 생긴 거래의 크기 × 강도: ' + d1.claim); }

sec('C. 실제 인물 연결 — 사람을 만들어 내지 않는다');
{ const HOT = load(); for (const k in HOT.RISK_TYPES) HOT.RISK_TYPES[k].base = Math.min(0.9, HOT.RISK_TYPES[k].base * 10); const st2 = (G, d) => { for (let i = 0; i < d; i++) { if (G.P.pend) HOT.decide(G, G.P.pend.def); HOT.advance(G); } };
  const G = HOT.newGame({ seed: 9, camp: 'free', diff: 'normal', tax: false }); HOT.flow(G.P, G.M, 3000e8 - G.P.cash); G.P.tier = HOT.TIERS.length - 1; if (!G.P.lx) HOT.lxStart(G); st2(G, 3); for (const role of ['chief', 'sec', 'butler']) { const c = HOT.ofCandidates(G).find(x => x.role === role && !x.taken); if (c) HOT.ofHire(G, c.key); }
  HOT.bizFound(G, { mk: 'soft', name: '인물소프트', tick: 'WHOO', cap: 300e8 }); HOT.cxState(G.P).rel['rv:' + G.M.rivals[2].k] = { aff: 0, trust: 0, resp: 0, riv: 60, grudge: 40 }; st2(G, 252 * 4);
  const evs = HOT.prEvents(G).filter(e => /^risk\./.test(e.kind) && e.who), keys = new Set(evs.map(e => e.who.key)), staff = new Set((G.P.office ? G.P.office.staff : []).map(s => 'of:' + s.id)), riv = new Set(G.M.rivals.map(r => 'rv:' + r.k));
  ok(evs.length > 0, '당사자가 있는 사건 ' + evs.length + '건 (4년, 빈도 10배)'); ok([...keys].every(k => /^(of|rv|tl):/.test(k)), '모든 당사자 키가 대사 엔진의 인물 키 형식: ' + [...keys].join(' '));
  ok([...keys].filter(k => /^rv:/.test(k)).every(k => riv.has(k)), '라이벌 키는 실제 라이벌'); ok(evs.filter(e => /^of:/.test(e.who.key)).every(e => e.who.name && e.who.role), '직원 당사자는 이름 · 직무가 있다'); ok(evs.every(e => 'pid' in e.who), '공통 인물 ID 자리(pid)');
  const sc = G.P.risk.inc.concat([]).filter(i => i.k === 'scam'); ok(sc.every(i => i.tg.trust === null ? !i.who : i.who && i.who.role === 'introducer' && typeof i.tg.trust === 'number'), '투자 제안: 아는 사람이 가져온 제안에는 그 사람과 신뢰도가 붙는다');
  ok(HOT.riskAudit(G).length === 0 && HOT.audit(G.P, G.M).length === 0, '감사 ' + HOT.riskAudit(G).join(' / ')); }

sec('D. 연쇄: 징후 → 조사 → 대응 → 결과 → 후속 영향');
{ const G = rich(NG({}, 3000e8)), P = G.P, R = P.risk, s = P.office.staff[0], I = force(G, 'insider', { staff: s.id, name: s.name, role: s.role, acc: 1 }, { due: G.M.day + 20, who: { src: 'office', key: 'of:' + s.id, name: s.name, role: s.role, pid: null }, log: [{ d: G.M.day, st: 'sign' }] });
  const w = E.riskView(G).warn.find(r => r.id === I.id); ok(w.canProbe && w.who === null && !w.whoKnown, '조사 전에는 관련 인물을 보여 주지 않는다'); const c0 = P.cash, r = E.riskProbe(G, I.id); ok(r.ok && near(c0 - P.cash, r.cost, 2) && r.cost > 0 && I.pb && I.cost === r.cost, '조사 비용이 실제로 나간다: ' + r.cost);
  ok(!E.riskProbe(G, I.id).ok, '조사는 한 번만'); const w2 = E.riskView(G).warn.find(x => x.id === I.id); ok(I.pb.found ? w2.who && w2.who.key === 'of:' + s.id : w2.who === null, I.pb.found ? '찾아내면 관련 인물이 드러난다' : '못 찾으면 드러나지 않는다');
  ok(E.prEvents(G).some(e => e.kind === 'risk.probe' && e.data.inc === I.id), '조사 사건 기록'); I.due = G.M.day + 1; I.pb.found = 0; R.prot = { sec: 0, ins: 0, acc: 0, vault: 0, audit: 0, vet: 0, er: 0 }; let J = null; for (let t = 0; t < 12 && !J; t++) { const K2 = force(G, 'insider', { staff: s.id, name: s.name, role: s.role, acc: 1 }); step(G, 2); if (K2.st === 'open') J = K2; }
  ok(J && J.loss > 0, '발생'); const tr0 = R.trust; ok(E.riskRespond(G, J.id, 'audit').ok, '대응: 내부 감사'); const D = until(G, J.id, 'done'); ok(D.res === 'resolved' && D.log.map(l => l.st).join('>') === 'hit>respond>done' || /sign/.test(D.log.map(l => l.st).join('>')), '사건 기록에 단계가 남는다: ' + D.log.map(l => l.st).join('>'));
  const fx = E.riskView(G).fx.filter(x => x.inc === J.id); ok(fx.length === 1 && fx[0].k === 'trust', '감사로 끝낸 내부자 사건 → 후속 영향: 직원 신뢰'); step(G, 22); ok(R.trust === tr0 + 6 || R.trust === tr0 + 5, `21거래일 뒤 직원 신뢰 +6 (달마다 60으로 1씩 돌아감): ${tr0} → ${R.trust}`); ok(E.prEvents(G).some(e => e.kind === 'risk.fx' && e.data.inc === J.id && e.data.fx === 'trust'), '후속 영향 사건 기록');
  ok(D.log.some(l => l.st === 'fx') && aud(G).length === 0, '감사 ' + aud(G).join(' / ')); }

sec('E. 후속 영향별 장부 · 상태 반영');
{ const G = rich(NG({}, 3000e8)), P = G.P, R = P.risk, L = P.lx; R.fx = R.fx || []; R.v = 2; R.fseq = R.fseq || 0; R.vuln = R.vuln || {}; if (R.trust == null) R.trust = 60;
  const it = L.items[0], v = E.lxItemVal(G, it); L.items = L.items.filter(i => i !== it); R.fx.push({ id: ++R.fseq, inc: 9001, ik: 'theft', k: 'recover', due: G.M.day + 1, it, v, name: '시험 소장품' }); ok(E.riskAudit(G).length === 0, '회수 대기: 물건은 자산 목록에 없다'); const rec0 = R.tot.rec || 0; step(G, 1); ok(L.items.includes(it) && near((R.tot.rec || 0) - rec0, v, 1) && R.fx.length === 0, '뒤늦은 회수: 물건이 돌아오고 회수액이 장부에 남는다');
  const c0 = P.cash; R.fx.push({ id: ++R.fseq, inc: 9002, ik: 'scam', k: 'recover', due: G.M.day + 1, left: 10e8, share: 0.15 }); const o = step(G, 1); ok(P.cash - c0 >= 1.5e8 - 2 && o.some(e => /더 돌려받/.test(e.m)), '사기 피해 뒤늦은 회수: 현금이 실제로 들어온다 +' + (P.cash - c0));
  const rep0 = R.rep; R.fx.push({ id: ++R.fseq, inc: 9003, ik: 'secret', k: 'rep', due: G.M.day + 1, amt: -3 }, { id: ++R.fseq, inc: 9003, ik: 'secret', k: 'vuln', due: G.M.day + 1, days: 252 }, { id: ++R.fseq, inc: 9004, ik: 'theft', k: 'ins', due: G.M.day + 1, days: 252 }); E.riskProt(G, 'ins', 2); const ins0 = E.riskView(G).prot.find(p => p.k === 'ins').cost; step(G, 1);
  ok(R.rep <= rep0 - 2 && R.vuln.secret > G.M.day + 200, '평판 하락 · 재발 취약 기간'); const ins1 = E.riskView(G).prot.find(p => p.k === 'ins').cost; ok(near(ins1, ins0 * 1.25, ins0 * 0.02) && E.riskView(G).insUp > 200, `보험금을 받은 뒤 보험료 25% 할증: ${ins0} → ${ins1}`);
  R.fx.push({ id: ++R.fseq, inc: 9005, ik: 'imperson', k: 'suit', due: G.M.day + 1, base: 4e8, share: 0.5, name: '사칭 피해자 모임' }); R.cool.dispute = 1e9; const o2 = step(G, 1), S = R.inc.find(i => i.from === 9005); ok(S && S.k === 'dispute' && S.st === 'sign' && S.tg.amt === 2e8 && o2.some(e => /소송을 준비/.test(e.m)), '후속 소송: 앞 사건에서 이어지는 분쟁 징후(요구액 = 앞 사건 금액의 절반)');
  ok(E.riskView(G).warn.some(w => w.from === 9005) && aud(G).length === 0, '감사 ' + aud(G).join(' / '));
  ok(Object.keys(E.RISK_AFTER).length === Object.keys(E.RISK_TYPES).length && Object.keys(E.RISK_FX).every(k => E.RISK_FX_KO[k]), '후속 영향 표는 모든 사건 종류를, 처리기는 모든 영향 종류를 덮는다');
  E.RISK_FX.test = (G2, R2, x) => ({ amt: 1, m: '확장 시험' }); R.fx.push({ id: ++R.fseq, inc: 9006, ik: 'theft', k: 'test', due: G.M.day + 1 }); const o3 = step(G, 1); ok(o3.some(e => /확장 시험/.test(e.m)), '다른 엔진이 새 영향 종류를 등록할 수 있다'); delete E.RISK_FX.test; }

sec('F. 예방의 한계 · 비용 대비 효과');
{ const G = rich(NG({}, 3000e8)), P = G.P, R = P.risk; for (const t in E.RISK_TYPES) delete R.cool[t]; for (const k in E.RISK_PROT) E.riskProt(G, k, 3); E.riskGuard(G, 'test', { person: 1, asset: 1, fac: 1, cyber: 1, staff: 1, legal: 1 }); const H = E.riskView(G).hazards;
  ok(H.every(h => h.pv <= 0.92 + 1e-9) && H.filter(h => h.x > 0).every(h => h.p > 0), '모든 예방을 최고로 올려도 노출된 사건의 확률은 0이 되지 않는다(예방 효과 상한 92%)'); E.riskGuard(G, 'test', null); for (const k in E.RISK_PROT) E.riskProt(G, k, 0);
  const s0 = JSON.stringify(P), cb = E.riskCostBenefit(G); ok(JSON.stringify(P) === s0, '비용 대비 효과 조회는 상태를 바꾸지 않는다'); ok(cb.length === Object.keys(E.RISK_PROT).length && cb.every(c => c.add > 0 && c.save >= 0 && typeof c.worth === 'boolean'), '수단마다 더 드는 연 비용 · 줄어드는 연 기대 피해');
  console.log('    무방비에서 1단계: ' + cb.map(c => `${c.ko} +${Math.round(c.add / 1e4)}만/년 → −${Math.round(c.save / 1e4)}만/년${c.worth ? ' ○' : ''}`).join(' | ')); ok(cb.some(c => c.worth) && cb.some(c => !c.worth), '이득인 수단과 손해인 수단이 섞여 있다 — 전부 사는 것이 답이 아니다');
  for (const k in E.RISK_PROT) E.riskProt(G, k, 3); const cb3 = E.riskCostBenefit(G); ok(cb3.every(c => c.max && c.add === 0), '최고 단계에서는 더 올릴 것이 없다'); ok(E.riskEstLoss(G, 'theft') > 0 && E.riskEstLoss(G, 'repute') === 0, '직접 피해 추정'); }

sec('G. 대사 발동 · 저장 복원 · 기존 저장 · 꺼진 게임');
{ const G = rich(NG({}, 3000e8)), P = G.P, R = P.risk, s = P.office.staff[0], I = force(G, 'trespass', { home: P.lx.props[0].id, name: '저택' }, { log: [] }); step(G, 2); const mk = Object.keys(E.cxState(P).mk); ok(I.st !== 'open' || mk.some(k => /^risk_hit:/.test(k)), '직원이 있으면 발생 발동을 보낸다(화자 = 실제 직원)');
  ok(Object.keys(E.PR_TALK).filter(k => /^risk_/.test(k)).length === 6, '위험 발동 6종 등록'); { const al = P.alerts.filter(x => x.tab === 'risk'); ok(al.length > 0 && al.every(x => x.go === 'tax' && /TAX & SECURITY › 위험 · 보안/.test(x.m)), '알림에 처리할 화면이 적혀 있다: ' + (al[0] ? al[0].m.slice(-34) : '')); } const S = JSON.parse(JSON.stringify(P)), v1 = JSON.stringify(E.riskView(G)); G.P = S; ok(JSON.stringify(E.riskView(G)) === v1, '저장 복원 뒤 조회 동일'); step(G, 30); ok(aud(G).length === 0, '복원 뒤 진행 · 감사');
  const O = rich(NG({ seed: 5 }, 3000e8)), RO = O.P.risk; delete RO.fx; delete RO.trust; delete RO.vuln; delete RO.fseq; delete RO.insUp; RO.v = 1; for (const t in E.RISK_TYPES) delete RO.cool[t]; let err = null; try { E.riskView(O); step(O, 300); E.riskCostBenefit(O); } catch (e) { err = e; } ok(!err && RO.v === 2 && Array.isArray(RO.fx) && E.riskAudit(O).length === 0, '8.6.31에서 켠 저장(v1)은 진행하면서 그대로 이어진다 ' + (err || ''));
  const Z = E.newGame({ seed: 5, camp: 'free', diff: 'normal', tax: false, risk: false }), z0 = JSON.stringify(Z.P); ok(!E.riskProbe(Z, 1).ok && E.riskCostBenefit(Z).length === 0 && JSON.stringify(Z.P) === z0, '꺼진 게임: 아무것도 바뀌지 않는다'); }

sec('H. 다른 세션 연결: INNER CIRCLE 경호 인력 · 세무 고문 · 약속');
if (E.OF_ROLES.guard) { const G = rich(NG({}, 3000e8), { roles: ['chief', 'sec', 'guard', 'gchief', 'wm'] }), P = G.P, R = P.risk, has = r => P.office.staff.some(s => s.role === r && !s.leave); step(G, 25);
  ok(has('guard') || has('gchief'), '경호 직무 고용(INNER CIRCLE 8차)'); ok(R.ext.guard && Object.values(R.ext.guard).some(v => v > 0), '경호 인력의 보호 수준이 위협 엔진에 들어온다: ' + JSON.stringify(R.ext.guard)); ok(hz(G, 'trespass').pv > 0 || hz(G, 'imperson').pv > 0, '그만큼 예방 효과가 생긴다(예방 계약 0단계)');
  const g = P.office.staff.find(s => s.role === 'gchief' || s.role === 'guard'); ok(E.RISK.ACCESS[g.role] > 0, '경호 직무도 권한 표에 있다'); const I = force(G, 'trespass', { home: P.lx.props[0].id, name: '저택' }, { due: G.M.day + 30, log: [] }); E.riskProbe(G, I.id); const ev = E.cxState(P).mk; ok(Object.keys(ev).some(k => /^risk_probe:/.test(k)), '조사 결과 발동의 화자 = 경호 · 총괄 직원');
  E.taxEnable(G, true); ok(E.taxAdvisor(G) && E.taxAdvisor(G).role === 'wm' && E.taxKeeper(G).role === 'sec', '세무 고문 = 자산관리 담당, 일정 = 비서'); ok(aud(G).length === 0, '감사 ' + aud(G).join(' / ')); }
else console.log('    (경호 직무가 없는 트리 — 생략)');
if (E.hfId) { const G = rich(NG({ seed: 77 }, 3000e8)), P = G.P, R = P.risk, ss = P.office.staff, s = ss[0], pid = E.hfId(G, 'of:' + s.id); ok(!!pid, 'HUMAN FACTOR 등록소가 직원의 공통 인물 ID를 준다: ' + pid);
  const x0 = hz(G, 'insider').x, a = E.hfPerson(G, pid), w0 = E.hfWealth(G, pid), d0 = a.ac ? a.ac.d : null; if (a.ac) { a.ac.d = (w0.cash || 0) + (w0.inv || 0) + 5e8; const h = hz(G, 'insider'); ok(E.hfWealth(G, pid).debt > w0.cash + w0.inv && h.x > x0 && h.why.some(w => /빚에 쫓기는 직원/.test(w[0])), `그 사람의 실제 장부(빚 > 재산)가 내부자 위험의 원인으로 잡힌다: ${x0.toFixed(3)} → ${h.x.toFixed(3)}`); a.ac.d = d0; ok(Math.abs(hz(G, 'insider').x - x0) < 1e-9, '빚이 없어지면 원래대로'); }   /* 장부 값을 잠깐 바꿔 읽기만 확인하고 되돌린다 */
  for (const t in E.RISK_TYPES) delete R.cool[t]; const HOT = E.RISK_TYPES.insider.base; E.RISK_TYPES.insider.base = 0.9; let I = null; for (let i = 0; i < 12 && !I; i++) { step(G, 21); I = R.inc.find(v => v.k === 'insider'); } E.RISK_TYPES.insider.base = HOT;
  ok(I && I.who && I.who.pid === E.hfId(G, I.who.key) && /^h/.test(String(I.who.pid)), '내부자 사건의 당사자에 공통 인물 ID가 붙는다: ' + (I && I.who ? I.who.key + ' = ' + I.who.pid : '없음')); ok(E.prEvents(G).filter(e => e.who && /^risk\./.test(e.kind)).every(e => e.who.pid === E.hfId(G, e.who.key)), '사건 기록의 pid = 등록소의 ID'); ok(E.hfAudit(G).length === 0 && aud(G).length === 0, '인물 등록소 · 장부 감사'); }
else console.log('    (HUMAN FACTOR가 없는 트리 — 생략)');

console.log(`${n}개 확인 · ${fail ? fail + '개 실패' : 'ALL OK'}`); process.exit(fail ? 1 : 0);
