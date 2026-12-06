// PERSONAL TAX II 단위 시험 (8.6.38). 사용: node tools/qa/tax/t205.js
// 소수 지분 · 구 개인 자산 · 소득 알림 계약 · 취득원가 대장 · 법인↔개인 흐름 · 상속·증여 계약 · 미리 내기 · 납부 계획 · 세무 고문 · 대사 발동 · 저장 복원 · 꺼진 게임
const MM = require('./load.js')(), X = MM.PTAX;
let fail = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fail++; console.log('  FAIL', m); } return c; }, near = (a, b, tol) => Math.abs(a - b) <= (tol == null ? 2 : tol);
const step = (G, d) => { const out = []; for (let i = 0; i < d; i++) { if (G.P.pend) MM.decide(G, G.P.pend.def); out.push(...MM.advance(G).out); } return out; };
const aud = G => [].concat(MM.audit(G.P, G.M), MM.taxAudit(G), MM.riskAudit(G), MM.bizAudit(G.P), MM.lxAudit(G), MM.grpAudit(G), MM.govAudit(G));
const NG = (o, cash) => { const G = MM.newGame(Object.assign({ seed: 11, camp: 'free', diff: 'normal', risk: false }, o)); if (cash) MM.flow(G.P, G.M, cash - G.P.cash); G.P.tier = MM.TIERS.length - 1; return G; };
const toYearEnd = G => step(G, X.YEAR - ((G.M.day - G.P.tax.d0) % X.YEAR));
const sec = t => console.log('· ' + t);
const buy = (G, each, k) => { const { M, P } = G; for (const s of Object.keys(M.assets).filter(s => M.assets[s].cls === 'stock' && M.assets[s].active).slice(0, k || 6)) MM.placeOrder(P, M, { sym: s, side: 'buy', type: 'market', qty: Math.floor(each / M.assets[s].last) }); step(G, 3); };
/* 남의 회사 소수 지분을 만든다: 내 회사를 세운 뒤 라이벌 소유로 바꾸고 내 몫을 지분으로 남긴 상태(경영권 매각 뒤 남은 지분과 같은 모양) */
const stake = (G, cost, share) => { const { M, P } = G, a = MM.bizFound(G, { mk: 'soft', name: '소수지분', tick: 'MINO', cap: 20e8 }), c = a.c, rv = M.rivals[0].k, sh = Math.floor(c.shares * share); c.owner = rv; c.own -= sh; const i = { name: '나', sh, d: M.day, amt: cost, kind: 'stake', by: 'me' }; c.inv.push(i); return { c, i }; };

sec('A. 소수 지분: 원가 추적 · 배당 분리 · 매각 손익');
{ const G = NG({}, 500e8), { M, P } = G, T = P.tax; step(G, 2); const { c, i } = stake(G, 3e8, 0.2); step(G, 1); MM.taxSync(G); const e = T.eq['m' + c.id];
  ok(e && e.m && e.inv === 3e8 && e.rec === 0, '산 값이 원가로 잡힌다'); ok(!T.eq['c' + c.id], '내 회사가 아닌 회사는 회사 지분으로 추적하지 않는다');
  const fg0 = T.y.fg, fw0 = T.y.fw, eq0 = T.y.eq, dv = 5e8, x = Math.round(dv * i.sh / c.shares), net = Math.round(x * 0.846); c.divAll = (c.divAll || 0) + dv; i.got = (i.got || 0) + net; MM.taxSync(G);   /* biz.js paySide(…, 0.846)가 하는 일 */
  ok(near(T.y.fg - fg0, x) && near(T.y.fw - fw0, x - net), `배당은 금융소득(원천징수 끝): 총액 ${x} · 세금 ${x - net}`); ok(T.y.eq === eq0 && T.eq['m' + c.id].rec === 0, '배당을 자본 회수로 세지 않는다 — 양도차익 0');
  const want = Math.round((i.sh / c.shares) * MM.bizValue(P, M, c) * 0.9), r = MM.maStakeSell(G, c.id, 'me'); ok(r.ok && r.tax, '지분 매각'); ok(near(r.tax.gain, want - 3e8, 3) && near(T.y.eq - eq0, want - 3e8, 3), `양도손익 = 받은 돈 − 산 값: ${r.tax.gain} vs ${want - 3e8}`);
  ok(!T.eq['m' + c.id], '판 뒤 추적 종료'); ok(aud(G).length === 0, '감사 ' + aud(G).join(' / ')); }
{ const G = NG({}, 500e8), T = G.P.tax; step(G, 2); const { c } = stake(G, 90e8, 0.2); step(G, 1); const r = MM.maStakeSell(G, c.id, 'me'); ok(r.ok && r.tax.gain < 0 && T.y.eq === r.tax.gain, '비싸게 산 지분을 팔면 양도손실로 인정: ' + r.tax.gain); }
{ const G = NG({}, 500e8), T = G.P.tax; step(G, 2); const { c, i } = stake(G, 3e8, 0.2); i.d = G.M.day - 400; i.got = 5e8; step(G, 1); MM.taxSync(G); const e = T.eq['m' + c.id]; ok(e.inv === 3e8 && e.rec === 0 && T.y.eq === 0, '세제 II 전부터 있던 지분: 그동안 받은 돈에 소급해 과세하지 않는다');
  i.got += 4e8; MM.taxSync(G); ok(T.y.eq === 1e8, '그 뒤 회수분은 원가(3억)를 넘는 만큼만 과세: ' + T.y.eq);
  c.owner = 'me'; c.put = 50e8; c.got = 0; MM.taxSync(G); ok(!T.eq['m' + c.id], '경영권을 인수하면 소수 지분 추적을 끝낸다'); }

sec('B. 구 개인 자산(P.life) 매각');
{ const G = NG({}, 100e8), { M, P } = G, T = P.tax; P.life.push({ k: 'pent', price: 1e8, d: M.day }); const v = Math.round(MM.lifeValue(M, P.life[P.life.length - 1])), free = X.itemFree * T.cpi, r = MM.sellLife(G, P.life.length - 1);
  ok(r.ok, '매각'); ok(v - 1e8 > free ? near(T.y.other, v - 1e8 - free) : T.y.other === 0, `차익이 1억을 넘는 만큼만 기타소득: ${T.y.other} (평가 ${v})`);
  P.life.push({ k: 'car', price: 9e9, d: M.day }); const o0 = T.y.other; MM.sellLife(G, P.life.length - 1); ok(T.y.other === o0, '손실은 공제하지 않는다'); }

sec('C. 소득 알림 계약 MM.taxIncome · 근로소득 이름');
{ const G = NG({}, 10e8), { M, P } = G, T = P.tax, c0 = P.cash, r = MM.taxIncome(G, 'wage', 1e8, { memo: '강연료' }); ok(r && r.ok && T.y.wage === 1e8, '근로소득 누계'); ok(r.wh === Math.round(1e8 * X.wageWh * T.k) && near(c0 - P.cash, r.wh) && T.y.wh === r.wh, '8% 원천징수: ' + r.wh);
  const c1 = P.cash; ok(MM.taxIncome(G, 'other', 5e7).wh === 0 && P.cash === c1 && T.y.other === 5e7, '기타소득은 원천징수 없음'); ok(MM.taxIncome(G, 'bonus', 1e7) === false && MM.taxIncome(G, 'wage', NaN) === false, '모르는 종류 · 잘못된 금액은 거절');
  ok(MM.taxIncome(G, 'wage', 2e7, { wh: false }).wh === 0, 'wh: false면 원천징수하지 않는다');
  for (const k of ['사외이사 보수', '자문료', '강연료', '성과급']) { const w0 = T.y.wage; P.incomeLog.push({ d: M.day, sym: 'CASH', kind: k, net: 1e7 }); MM.taxSync(G); ok(T.y.wage === w0 + 1e7, 'P.incomeLog 「' + k + '」 = 근로소득'); }
  const G2 = NG({ tax: false }, 10e8); ok(MM.taxIncome(G2, 'wage', 1e8) === false && !G2.P.tax, '세제가 꺼진 게임에서는 아무 일도 하지 않는다'); }

sec('D. 취득원가 대장 · 법인↔개인 자금 흐름');
{ const G = NG({}, 800e8), { M, P } = G, T = P.tax; buy(G, 3e8); const a = MM.bizFound(G, { mk: 'soft', name: '원가소프트', tick: 'BASI', cap: 30e8 }), c = a.c; MM.lxBuyHome(G, 'apt', false); step(G, 5);
  const B = MM.taxBasis(G), L = B.filter(r => r.type === 'listed'); ok(L.length === Object.keys(P.pos).length && near(L.reduce((s, r) => s + r.cost, 0), Object.values(P.pos).reduce((s, p) => s + p.cost, 0), L.length), '상장 자산: 원가 = 증권계좌 원가');
  const co = B.find(r => r.type === 'company' && String(r.id) === String(c.id)); ok(co && co.cost === 30e8 && co.basket === 'eq', '회사: 원가 = 넣은 자본'); const h = B.find(r => r.type === 'home'); ok(!P.lx || !P.lx.props.length || (h && near(h.cost, h.parts.price * (1 + X.homeCost) + h.parts.fac)), '주택: 원가 = 취득가 + 부대비용 + 시설 건설비');
  ok(B.every(r => Number.isFinite(r.cost) && Number.isFinite(r.value) && r.gain === r.value - r.cost), '모든 행의 값이 유한하다');
  const r1 = MM.bizInject(G, c.id, 5e8); MM.taxSync(G); const e = T.eq['c' + c.id]; ok(r1.ok && e.inv === 35e8 && T.y.eq === 0 && T.y.biz === 0, '출자: 원가만 늘고 소득은 없다');
  c.cash += 60e8; c.retained += 60e8; c.m = (c.m || 0) + 12; const fg0 = T.y.fg, rec0 = e.rec, r2 = MM.bizDividend(G, c.id, 10e8); if (r2.ok) { MM.taxSync(G); const mine = Math.round(10e8 * MM.bizStake(c)); ok(near(T.y.fg - fg0, mine) && e.rec === rec0 && T.y.eq === 0, '배당: 금융소득으로만 — 지분 원가 회수 · 양도차익으로 다시 세지 않는다'); const F = MM.taxFlows(G).find(x => x.id === c.id); ok(F && F.tracked && F.basis === 35e8 && F.divGross === mine, '자금 흐름 표: 원가 35억 · 배당 총액'); } else console.log('    (배당 불가: ' + r2.msg + ' — 배당 검사 생략)');
  ok(MM.TAX_FLOW_RULES.length === 5 && aud(G).length === 0, '감사 ' + aud(G).join(' / ')); }

sec('E. 상속 · 증여 연결 계약 — 원가 승계만, 세금은 걷지 않는다');
{ const G = NG({}, 100e8), { M, P } = G, T = P.tax; buy(G, 5e8, 2); const s = Object.keys(P.pos)[0], c0 = P.cash, v = Math.round(P.pos[s].qty * M.assets[s].last * 1.5);
  const g = MM.taxTransfer(G, { kind: 'gift', dir: 'out', value: v, asset: { type: 'listed', id: s }, who: { key: 'person:1', name: '자녀' } }); ok(g.ok && g.rule === 'carryover' && near(g.basis, P.pos[s].cost, 1), '증여: 준 사람의 원가를 잇는다'); ok(g.levied === false && g.tax === 0 && P.cash === c0 && g.quote >= 0, '세금을 걷지 않는다(참고 세액만)');
  const h = MM.taxTransfer(G, { kind: 'inherit', dir: 'in', value: 80e8, basis: 10e8 }); ok(h.ok && h.rule === 'stepup' && h.basis === 80e8 && h.quote > 0, '상속: 시가로 원가를 다시 잡는다'); ok(!MM.taxTransfer(G, { kind: 'sale', dir: 'in', value: 1 }).ok && !MM.taxTransfer(G, { kind: 'gift', dir: 'x', value: 1 }).ok, '잘못된 요청 거절');
  ok(T.xfer.length === 2 && MM.prEvents(G).filter(e => e.kind === 'tax.xfer').length === 2 && MM.prEvents(G).some(e => e.who && e.who.key === 'person:1'), '기록 · 사건(인물 키 그대로)'); ok(X.xfer.on === false, '상속 · 증여세는 꺼져 있다'); }

sec('F. 미리 내기 · 달마다 나눠 내기 — 세금 총액은 같다');
{ const mk = () => { const G = NG({}, 60e8); MM.taxAuto(G, false); step(G, 30); G.P.tax.y.fin = 8e8; G.P.tax.est = MM.taxCalc(G); return G; }, A = mk(), B = mk(), C = mk(), TA = A.P.tax, TB = B.P.tax, TC = C.P.tax;
  const due0 = TB.est.due, c0 = B.P.cash, r = MM.taxPrepay(B, 5e7); ok(r.ok && r.paid === 5e7 && near(c0 - B.P.cash, 5e7) && near(due0 - TB.est.due, 5e7), '미리 낸 만큼 현금이 나가고 낼 세금이 준다'); ok(!MM.taxPrepay(B, 1e15).paid || TB.est.due >= -1, '올해 예상 세액보다 많이 미리 낼 수 없다');
  MM.taxPreAuto(C, true); ok(TC.pre === 1, '나눠 내기 켬'); toYearEnd(A); toYearEnd(B); toYearEnd(C); const hA = TA.hist[0], hB = TB.hist[0], hC = TC.hist[0];
  ok(hA.r.total === hB.r.total && hA.r.total === hC.r.total, `세금 총액 동일: ${hA.r.total} · ${hB.r.total} · ${hC.r.total}`); ok(TC.preAll > 0 && hC.r.due < hA.r.due && near(hC.r.due + hC.r.prepaid, hA.r.due + hA.r.prepaid, 2), '나눠 낸 만큼 정산 고지액이 준다: ' + hC.r.due + ' < ' + hA.r.due);
  ok(MM.taxForecast(C) && aud(A).concat(aud(B), aud(C)).length === 0, '감사 ' + aud(B).concat(aud(C)).join(' / '));
  const D = mk(); MM.taxPrepay(D, 1e8); D.P.tax.y.fin = 0; D.P.tax.est = MM.taxCalc(D); const o = toYearEnd(D); ok(D.P.tax.back >= 1e8 - 2 && o.some(e => /돌려받/.test(e.m)), '더 낸 세금은 정산 때 돌려받는다'); }

sec('G. 납부 계획 · 자금 마련 · 세무 고문');
{ const G = NG({}, 40e8), { M, P } = G, T = P.tax; ok(MM.taxPlan(G).status === 'none', '소득이 없으면 계획 없음'); buy(G, 5e8, 6); MM.taxAuto(G, false); T.y.fin = 60e8; toYearEnd(G); const b = T.bills[0]; ok(b && b.amt > P.cash, '현금보다 큰 고지서: ' + b.amt);
  const pl = MM.taxPlan(G); ok(pl.status === 'short' && pl.gap === pl.due - pl.cash && pl.nextIn === X.DUE, `현금 확보 상태 short · 부족 ${pl.gap} · 기한 ${pl.nextIn}거래일`); ok(pl.sources.length > 0 && pl.sources.every(s => s.k === 'sell' || s.k === 'div') && pl.sources.every((s, i, a) => !i || a[i - 1].ratio <= s.ratio), '자금 마련 방법은 세금 부담이 낮은 순');
  const sh = pl.advice.find(a => a.k === 'short'); ok(sh && sh.data.pick.length > 0 && near(sh.data.pick.reduce((s, x) => s + x.raise, 0) + sh.data.uncovered, pl.gap, 5), '부족액을 메우는 조합 제시'); ok(pl.depth === 'basic' && !pl.advisor && !pl.advice.some(a => ['prepay', 'divVsSell', 'structure', 'strategies'].includes(a.k)), '고문이 없으면 기본 안내만');
  const total0 = T.est.total, due0 = pl.due; MM.flow(P, M, 9e12); const O = MM.ofState(G), m = Math.floor((M.day - O.d0) / 21); for (const r of ['wm', 'sec']) MM.ofHire(G, `${m}-${r}-0`); MM.flow(P, M, -9e12);
  const p2 = MM.taxPlan(G); ok(p2.advisor && /^of:/.test(p2.advisor.key) && p2.advisor.role === 'wm' && p2.depth === 'full', '세무 고문 = 실제 비서실 직원(자산관리 담당): ' + (p2.advisor && p2.advisor.key)); ok(p2.keeper && p2.keeper.role === 'sec', '일정 담당 = 비서'); ok(p2.due === due0 && T.est.total === total0, '고문을 고용해도 세금은 한 푼도 줄지 않는다');
  const s0 = p2.sources.find(s => s.k === 'sell'), q0 = P.pos[s0.sym].qty, r = MM.taxRaise(G, 'sell', { sym: s0.sym, amt: 1e8 }); step(G, 1); ok(r.ok && P.pos[s0.sym] ? P.pos[s0.sym].qty < q0 : r.ok, '매도로 자금 마련: 기존 주문 기능을 그대로 쓴다'); ok(!MM.taxRaise(G, 'sell', { sym: 'NOPE' }).ok && !MM.taxRaise(G, 'gift', {}).ok, '없는 종목 · 모르는 방법 거절');
  ok(MM.prEvents(G).some(e => e.kind === 'tax.raise'), '자금 마련 사건 기록'); const n0 = T.lateN || 0; step(G, X.DUE + 1); ok(T.late === 1 && T.lateN === n0 + 1 && MM.taxPlan(G).status === 'late' && MM.taxPlan(G).advice[0].k === 'late', '기한을 넘기면 납부불능 1회로 센다');
  ok(aud(G).length === 0, '감사 ' + aud(G).join(' / ')); }

sec('H. 대사 발동 · 저장 복원 · 꺼진 게임');
{ const G = NG({}, 40e8), { M, P } = G, T = P.tax; MM.taxAuto(G, false); T.y.fin = 30e8; let err = null; try { toYearEnd(G); step(G, X.DUE + 2); } catch (e) { err = e; } ok(!err, '직원이 없어도 발동 때문에 멈추지 않는다 ' + (err || ''));
  const H = NG({}, 40e8); MM.taxAuto(H, false); step(H, X.YEAR - 1); MM.flow(H.P, H.M, 9e12); const O = MM.ofState(H), m = Math.floor((H.M.day - O.d0) / 21); ok(MM.ofHire(H, `${m}-sec-0`).ok, '비서 고용'); MM.flow(H.P, H.M, -9e12); H.P.tax.y.fin = 30e8; step(H, 1); ok(H.P.tax.bills.length === 1, '정산 고지'); { const al = H.P.alerts.filter(x => x.tab === 'tax'); ok(al.length > 0 && al.every(x => x.go === 'tax' && /TAX & SECURITY › 세금/.test(x.m)), '알림에 처리할 화면이 적혀 있다'); } const cx = MM.cxState ? MM.cxState(H.P) : null; ok(!cx || Object.keys(cx.mk).some(k => /^tax_bill:/.test(k)), '비서가 있으면 고지 발동을 보낸다(원고가 없으면 대화는 열리지 않음)');
  const S = JSON.parse(JSON.stringify(H.P)), s1 = JSON.stringify(MM.taxPlan(H)); H.P = S; ok(JSON.stringify(MM.taxPlan(H)) === s1, '저장 복원 뒤 납부 계획 동일');
  const Z = MM.newGame({ seed: 5, camp: 'free', diff: 'normal', tax: false, risk: false }), z0 = JSON.stringify(Z.P); ok(MM.taxPlan(Z) === null && !MM.taxPrepay(Z, 1e7).ok && MM.taxAdvisor(Z) === null && Array.isArray(MM.taxBasis(Z)) && MM.taxTransfer(Z, { kind: 'gift', dir: 'out', value: 1e8 }).ok && JSON.stringify(Z.P) === z0, '꺼진 게임: 조회만 되고 상태는 바뀌지 않는다'); }

console.log(`${n}개 확인 · ${fail ? fail + '개 실패' : 'ALL OK'}`); process.exit(fail ? 1 : 0);
