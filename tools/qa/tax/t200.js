// PERSONAL TAX ENGINE 단위 시험 (8.6.31). 사용: node tools/qa/tax/t200.js
// 기본 적용 범위 · 소득 분류(금융투자 · 배당 · 임대 · 부동산 · 점포 · 회사 · 근로 · 소장품 · 주택 · 기부) · 이중 과세 방지 · 이월결손금 · 정산 · 납부 · 가산금 · 기존 저장 정책 · 저장 복원 · 자문 인터페이스
const MM = require('./load.js')(), X = MM.PTAX;
let fail = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fail++; console.log('  FAIL', m); } return c; }, near = (a, b, tol) => Math.abs(a - b) <= (tol == null ? 2 : tol);
const step = (G, d) => { const out = []; for (let i = 0; i < d; i++) { if (G.P.pend) MM.decide(G, G.P.pend.def); out.push(...MM.advance(G).out); } return out; };
const aud = G => [].concat(MM.audit(G.P, G.M), MM.taxAudit(G), MM.riskAudit(G), MM.bizAudit(G.P), MM.sbAudit(G), MM.lxAudit(G), MM.reAudit(G), MM.exAudit(G), MM.grpAudit(G), MM.govAudit(G));
const NG = (o, cash) => { const G = MM.newGame(Object.assign({ seed: 11, camp: 'free', diff: 'normal', risk: false }, o)); if (cash) MM.flow(G.P, G.M, cash - G.P.cash); G.P.tier = MM.TIERS.length - 1; return G; };
const toYearEnd = G => step(G, X.YEAR - ((G.M.day - G.P.tax.d0) % X.YEAR));
const sec = t => console.log('· ' + t);

sec('A. 기본 적용 범위');
ok(MM.taxOn(MM.newGame({ seed: 1, camp: 'free', diff: 'normal' })), '자유 플레이 NORMAL 새 게임은 켜짐');
ok(!MM.taxOn(MM.newGame({ seed: 1, camp: 'free', diff: 'sandbox' })), 'SANDBOX는 기본 꺼짐');
ok(MM.taxOn(MM.newGame({ seed: 1, camp: 'free', diff: 'sandbox', tax: true })), 'SANDBOX도 cfg.tax로 켤 수 있다');
ok(!MM.taxOn(MM.newGame({ seed: 1, camp: 'free', diff: 'normal', tax: false })), 'cfg.tax=false면 꺼짐');
ok(!MM.taxOn(MM.newGame({ seed: 1, camp: MM.CAMPAIGNS[1].k, diff: 'normal' })), '캠페인은 기본 꺼짐');
for (const d of Object.keys(MM.DIFF)) ok(X.k[d] != null, '난이도 배수 ' + d);

sec('B. 금융투자 차익 · 배당 원천징수 · 정산 · 납부');
{ const G = NG({}, 30e8), { M, P } = G, T = P.tax, syms = Object.keys(M.assets).filter(s => M.assets[s].cls === 'stock' && M.assets[s].active).slice(0, 8);
  for (const s of syms) MM.placeOrder(P, M, { sym: s, side: 'buy', type: 'market', qty: Math.floor(2e8 / M.assets[s].last) });
  step(G, 120); for (const s of Object.keys(P.pos)) MM.placeOrder(P, M, { sym: s, side: 'sell', type: 'market', qty: Math.floor(P.pos[s].qty / 2) }); step(G, 60);
  MM.taxSync(G); const exp = P.trades.reduce((s, t) => s + (t.side === 'sell' ? t.pnl - t.tax : 0) - t.fee, 0), dv = P.incomeLog.filter(e => e.gross != null);
  ok(near(T.y.fin, exp, P.trades.length), `금융투자 누계 = Σ(손익 − 거래세 − 수수료): ${T.y.fin} vs ${Math.round(exp)}`);
  ok(dv.length > 0 && near(T.y.fg, dv.reduce((s, e) => s + e.gross, 0)) && near(T.y.fw, dv.reduce((s, e) => s + e.tax, 0)), '배당 · 이자: 총액과 원천징수액을 기록');
  ok(T.est.fin.tax === 0, '원천징수한 배당 · 이자에는 정산 때 세금을 더 매기지 않는다');
  ok(MM.wealth(P, M).taxDue === Math.max(0, T.est.due), '순자산 조회에 낼 세금(taxDue)을 따로 알린다'); const tot0 = MM.wealth(P, M).total; ok(near(tot0, MM.netWorth(P, M) + (MM.wealth(P, M).life || 0) + (MM.wealth(P, M).priv || 0) + (MM.wealth(P, M).hold || 0), 2), '순자산 합계는 세금으로 바뀌지 않는다');
  T.y.fin = 3e8; MM.taxAuto(G, false); const o = toYearEnd(G), h = T.hist[0], c = h.cpi;   /* 정산 값은 누계를 고정해 식을 검증한다 */
  const taxable = h.Y.fin - X.capBase * c, want = Math.round(taxable * 0.2);
  ok(h.r.cap.taxable > 0 && near(h.r.cap.tax, want, 3), `양도세 = (차익 − 기본공제 5,000만×물가) × 20%: ${h.r.cap.tax} vs ${want}`);
  ok(o.some(e => e.k === 'tax' && e.pause) && T.bills.length === 1 && T.bills[0].amt === h.r.due, '정산 알림과 고지서');
  const pf0 = MM.perf(P, M).total, cash0 = P.cash, r = MM.taxPay(G); ok(r.ok && near(cash0 - P.cash, h.r.due) && T.bills.every(b => b.amt - b.paid <= 0), '납부: 투자 계좌에서 나간다');
  ok(near(MM.perf(P, M).total, pf0, 1e-9), '세금을 내도 운용 수익률(기준가)은 그대로다'); ok(aud(G).length === 0, '감사: ' + aud(G).slice(0, 2).join(' / '));
  ok(T.y.fin === 0 && T.yi === 1, '새 과세연도 시작'); }

sec('C. 손실 이월 · 종합소득 누진 · 기부금 공제 · 난이도 배수 (계산 식)');
{ const G = NG({}, 5e8), T = G.P.tax; T.y.fin = -2e8; toYearEnd(G); ok(T.cf.cap.length === 1 && T.cf.cap[0].amt === 2e8 && T.bills.length === 0, '양도 손실은 고지 없이 이월');
  T.y.eq = 3e8; let r = MM.taxCalc(G); ok(r.cap.cf === 2e8 && near(r.cap.taxable, 1e8 - X.capBase * T.cpi, 2), '이월결손금 → 다음 해 차익과 상계 후 기본공제');
  T.y.eq = 0; T.y.fin = 0; T.y.biz = -1e8; T.y.rent = 4e7; r = MM.taxCalc(G); ok(r.comp.inc === -6e7 && r.comp.tax === 0, '사업 손실은 같은 해 임대소득과 통산');
  T.y.biz = 12e8; T.y.rent = 0; r = MM.taxCalc(G); const c = T.cpi, tx = 12e8 - X.base * c, want = Math.round(1e8 * c * 0.08 + 4e8 * c * 0.16 + (tx - 5e8 * c) * 0.24); ok(near(r.comp.tax, want, 3), `누진 구간 계산: ${r.comp.tax} vs ${want}`);
  T.y.don = 10e8; const r2 = MM.taxCalc(G); ok(near(r2.comp.don, 0.3 * 12e8, 2) && r2.comp.tax < r.comp.tax, '기부금 공제는 소득의 30%까지');
  T.y.don = 0; for (const [d, k] of [['casual', 0.6], ['realism', 1.2]]) { const H = NG({ diff: d }, 5e8); H.P.tax.cpi = c; H.P.tax.y.biz = 12e8; ok(near(MM.taxCalc(H).comp.tax, want * k, 3), `난이도 배수 ${d} ×${k}`); }
  for (let y = 0; y < 5; y++) { T.y = Object.assign(T.y, { biz: 0, fin: 0, eq: 0, rent: 0, don: 0 }); toYearEnd(G); } ok(T.cf.cap.length === 0, '이월결손금은 5년 뒤 사라진다'); }

sec('D. 부동산: 임대소득 · 양도차익');
{ const G = NG({}, 5000e8), { M, P } = G, T = P.tax; step(G, 3); const L = MM.reList(G), i = L.findIndex(x => x.l.ask < 2000e8), r = MM.reBuy(G, i, 0); ok(r.ok, '건물 매입 ' + r.msg);
  step(G, 21 * 6 + 2); MM.taxSync(G); const net = P.re.led.reduce((s, l) => s + l.net, 0); ok(P.re.led.length >= 5 && near(T.y.rent, net, 8), `임대소득 = 달마다 정산한 순수입 합계: ${T.y.rent} vs ${net}`);
  const p = P.re.props[0], pr = p.price, s = MM.reSell(G, p.id); MM.taxSync(G); const sd = P.re.sold[P.re.sold.length - 1]; ok(s.ok && near(T.y.re, sd.got - pr * 1.04, 2), `부동산 양도차익 = 받은 돈 − 산 값 × 1.04: ${T.y.re}`); MM.taxSync(G); const again = T.y.re; MM.taxSync(G); ok(T.y.re === again, '여러 번 조회해도 한 번만 센다'); ok(aud(G).length === 0, '감사'); }

sec('E. 점포: 사업소득 · 매각 양도차익 · 회사로 옮긴 뒤 이중 과세 없음');
{ const G = NG({}, 3000e8), { M, P } = G, T = P.tax; step(G, 2); const r = MM.sbFound(G, 'cafe', '세금카페', 'std'); ok(r.ok, '점포 창업 ' + (r.msg || '')); const b = P.sb.brands.find(x => x.id === r.id); MM.sbSet(G, b.id, { ops: 3, mkt: 2, mgr: 1 });
  step(G, 21 * 13 + 1); MM.taxSync(G); const mine = b.hist.reduce((s, h) => s + (h.mine != null ? h.mine : h.net), 0), e = T.eq['b' + b.id];
  const bizAll = T.y.biz + T.hist.reduce((x, h) => x + h.Y.biz, 0); ok(near(bizAll, mine, 20), `사업소득 = 달마다 내 몫 손익 합계: ${bizAll} vs ${mine}`); ok(e && near(e.inv - e.rec, b.put - b.got + mine, 20) && T.y.eq === 0, `자본 추적: 넣은 돈에서 영업 손익을 뺀 값 (${e && Math.round(e.inv - e.rec)})`);
  const basis = e.inv - e.rec, o = MM.sbSellOffer(G, b.id); if (ok(!o.no, '매각 제안 ' + (o.no || ''))) { const eq0 = T.y.eq; MM.sbSell(G, b.id); MM.taxSync(G); ok(near(T.y.eq - eq0, o.price - basis, 10), `점포 매각 양도손익 = 매각 대금 − 남은 원가: ${T.y.eq - eq0} vs ${Math.round(o.price - basis)}`); ok(!T.eq['b' + b.id], '끝난 브랜드는 추적에서 뺀다'); } ok(aud(G).length === 0, '감사 ' + aud(G)[0]); }
{ const G = NG({ seed: 17 }, 2000e8), { M, P } = G, T = P.tax; step(G, 21); const r = MM.sbFound(G, 'cafe', '한잔', 'std'), b = P.sb.brands.find(x => x.id === r.id); MM.sbSet(G, b.id, { ops: 3, mkt: 2, mgr: 1 });
  let m = 0; for (; m < 200; m++) { step(G, 21); if (m % 3 === 0 && b.own < 30) MM.sbOpen(G, b.id, Math.min(3, MM.sbView(G).find(x => x.b === b).maxOpen), 'std'); if (!b.fz && m > 30) MM.sbFranchise(G, b.id, {}); if (!b.corp && MM.sbIncorpCheck(G, b).ok) MM.sbIncorp(G, b.id); if (b.corp && MM.sbIpoCheck(G, b).ok) break; }
  if (ok(b.corp && MM.sbIpoCheck(G, b).ok, '상장 요건까지 성장')) { MM.taxSync(G); const e0 = Object.assign({}, T.eq['b' + b.id]), biz0 = T.y.biz + T.hist.reduce((s, h) => s + h.Y.biz, 0), eqSum = () => T.y.eq + T.hist.reduce((s, h) => s + h.Y.eq, 0), eq0 = eqSum();
    const s = MM.sbIpoStart(G, b.id, { tick: 'HANJ', cap: 2e8 }), c = P.biz.cos.find(x => x.id === s.cid); MM.taxSync(G); const e1 = T.eq['c' + c.id];
    ok(s.ok && e1 && !T.eq['b' + b.id] && near(e1.inv, e0.inv + 2e8, 5) && near(e1.rec, e0.rec, 5), '회사로 옮기면 원가를 그대로 잇는다 (+ 운영자금 출자)'); ok(near(eqSum(), eq0, 5), '옮기는 것만으로는 양도차익이 생기지 않는다');
    step(G, 21 * 14); MM.taxSync(G); const biz1 = T.y.biz + T.hist.reduce((s, h) => s + h.Y.biz, 0); ok(near(biz1, biz0, 5), '옮긴 뒤 점포 이익은 사업소득이 아니다 (회사가 법인세를 낸다)'); ok(near(eqSum(), eq0, 5), '영업 이익을 양도차익으로 다시 세지 않는다');
    for (let k = 0; k < 8 && c.ipo && c.ipo.st !== 'book'; k++) step(G, 21); let ip = MM.bizIpoPrice(G, c.id, 0.9); for (let k = 0; k < 10 && ip.ok && ip.fail; k++) { step(G, 21); ip = MM.bizIpoPrice(G, c.id, 0.85); }
    if (ok(c.listed, '상장')) { step(G, 130); MM.taxSync(G); const rec1 = T.eq['c' + c.id].rec; let g0 = eqSum(), d = MM.bizDeposit(G, c.id, 0.01); MM.taxSync(G); const e2 = T.eq['c' + c.id]; ok(d.ok && e2.rec > rec1 && e2.rec < e2.inv && !T.defer[c.tick] && near(eqSum(), g0, 5), '회수액이 넣은 자본을 넘기 전에는 차익이 없다 (원가 회수 방식)');
      step(G, 22); MM.taxSync(G); e2.inv = e2.rec; g0 = eqSum(); d = MM.bizDeposit(G, c.id, 0.02); MM.taxSync(G); ok(d.ok && T.defer[c.tick] > 0 && near(eqSum(), g0, 5), d.msg + ` 원가를 다 회수한 뒤 창업자 주식을 증권계좌로 옮기면 차익 과세를 팔 때까지 미룬다 (이연 ${Math.round(T.defer[c.tick] / 1e8)}억)`);
      const df = T.defer[c.tick], q = P.pos[c.tick].qty; MM.placeOrder(P, M, { sym: c.tick, side: 'sell', type: 'market', qty: Math.floor(q / 2) }); MM.taxSync(G); ok(near(eqSum() - g0, df * Math.floor(q / 2) / q, df * 0.01 + 5), '판 비율만큼 이연 차익을 과세한다');
      const dv0 = T.y.fg; MM.bizDividend(G, c.id, Math.floor(Math.max(0, Math.min(c.retained, c.cash)) * 0.2)); MM.taxSync(G); ok(T.y.fg > dv0 && T.est.fin.tax === 0, '회사 배당은 15.4% 원천징수로 끝난다'); } ok(aud(G).length === 0, '감사 ' + aud(G)[0]); } }

sec('F. 회사: 매각 차익 · 청산 손실 · 원가 회수');
{ const G = NG({}, 500e8), { M, P } = G, T = P.tax; step(G, 2); const a = MM.bizFound(G, { mk: 'soft', name: '청산테스트', tick: 'CLSE', cap: 20e8 }); ok(a.ok, '창업'); step(G, 30); MM.taxSync(G); const e = T.eq['c' + a.c.id]; ok(e && e.inv === 20e8 && e.rec === 0, '넣은 자본 추적');
  MM.bizInject(G, a.c.id, 5e8); MM.taxSync(G); ok(T.eq['c' + a.c.id].inv === 25e8, '추가 출자'); const cash0 = P.cash, r = MM.bizClose(G, a.c.id); MM.taxSync(G); const got = P.cash - cash0; ok(r.ok && near(T.y.eq, got - 25e8, 5) && T.y.eq < 0, `청산 손실 = 돌려받은 돈 − 넣은 돈: ${Math.round(T.y.eq / 1e8)}억`); ok(!T.eq['c' + a.c.id], '끝난 회사는 추적에서 뺀다'); ok(aud(G).length === 0, '감사 ' + aud(G)[0]); }

sec('G. 근로소득(경영 계약 보수) 원천징수');
{ const G = NG({}, 5e8), { M, P } = G, T = P.tax; step(G, 2); MM.bizPay(G, 'me', -1e8); P.incomeLog.push({ d: M.day, sym: 'CASH', kind: '가나다 경영 보수', net: 1e8 }); const c0 = P.cash; MM.taxSync(G); ok(T.y.wage === 1e8 && near(c0 - P.cash, 8e6) && T.y.wh === 8e6, '보수의 8%를 원천징수'); const r = MM.taxCalc(G); ok(r.prepaid === 8e6 && r.due === r.total - 8e6, '정산 때 이미 낸 세금을 뺀다');
  T.y.wage = 3000e4; T.y.wh = 240e4; const o = toYearEnd(G); ok(T.back === 240e4 - T.hist[0].r.total && o.some(e => /돌려받/.test(e.m)), '더 낸 원천징수는 환급'); ok(aud(G).length === 0, '감사'); }

sec('H. LIFE 소장품 · 주택 · 대학 기부');
{ const G = NG({}, 3000e8), { M, P } = G, T = P.tax; step(G, 2); if (!P.lx) MM.lxStart(G); const q = MM.lxShop(G).filter(x => x.x.kind === 'col' && x.price > 3e8)[0]; MM.lxBuy(G, q.x.sku); const it = P.lx.items[P.lx.items.length - 1];
  it.paid = it.price = 1e8; const v = MM.lxItemVal(G, it); MM.lxSell(G, it.id); ok(near(T.y.other, Math.max(0, v - 1e8 - X.itemFree * T.cpi), 2), `소장품 차익은 한 점 1억 넘는 만큼만 기타소득: ${T.y.other}`);
  ok(MM.lxBuyHome(G, 'villa', true).ok && MM.lxBuyHome(G, 'apt', false).ok, '집 두 채'); const live = P.lx.props.find(p => p.k === 'villa'), other = P.lx.props.find(p => p.k === 'apt'); live.hpi0 *= 0.5; other.hpi0 *= 0.5;
  const g2 = Math.round(MM.lxPropVal(G, other) * 0.98 - other.price * 1.035); MM.lxSellHome(G, other.id); ok(near(T.y.re, g2, 2), `살지 않는 집: 부동산 양도차익 ${T.y.re}`); const re0 = T.y.re; MM.lxSellHome(G, live.id); ok(T.y.re === re0 && T.y.ex > 0, '살고 있는 집은 비과세');
  const d0 = T.y.don, f = MM.acFound(G, '세금대학', MM.AC_MIN); ok(f.ok && T.y.don - d0 === MM.AC_MIN, '대학 설립 기금은 기부금'); MM.acDonate(G, 2e8); ok(T.y.don - d0 === MM.AC_MIN + 2e8, '대학 기부'); ok(aud(G).length === 0, '감사 ' + aud(G)[0]); }

sec('I. 기존 저장 정책: 꺼진 채로 유지 · 켜는 날부터 · 평가이익 면제 한도');
{ const G = NG({ tax: false }, 50e8), { M, P } = G, syms = Object.keys(M.assets).filter(s => M.assets[s].cls === 'stock' && M.assets[s].active).slice(0, 6); for (const s of syms) MM.placeOrder(P, M, { sym: s, side: 'buy', type: 'market', qty: Math.floor(5e8 / M.assets[s].last) });
  step(G, 252 * 2 + 5); ok(!P.tax && !P.risk && MM.wealth(P, M).taxDue === undefined, '꺼진 게임에는 세금 상태가 생기지 않는다'); const H = MM.restore(MM.serialize(G)); step(H, 30); ok(!H.P.tax, '불러온 뒤에도 그대로');
  const unreal = Object.keys(P.pos).reduce((s, k) => s + Math.max(0, P.pos[k].qty * M.assets[k].last - P.pos[k].cost), 0), realized0 = P.realized, r = MM.taxEnable(G, true), T = P.tax;
  ok(r.ok && T.opt === 1 && near(T.gf, unreal, 2), `켜는 날 평가이익 ${Math.round(unreal / 1e8)}억은 면제 한도`); ok(T.y.fin === 0 && T.bills.length === 0 && T.cur.tid === P.tid, '과거 거래 · 소득은 과세하지 않는다 (실현손익 ' + Math.round(realized0 / 1e4) + '만은 읽지 않음)');
  for (const s of Object.keys(P.pos)) MM.placeOrder(P, M, { sym: s, side: 'sell', type: 'market', qty: P.pos[s].qty }); MM.taxSync(G); ok(T.y.fin !== 0 && T.est.cap.tax === 0 && (T.y.fin <= 0 || T.est.cap.gf > 0), '바로 팔아도 그날까지의 차익에는 세금이 없다');
  ok(MM.taxEnable(G, false).ok && !MM.taxOn(G), '세제 도입 전 게임은 다시 끌 수 있다'); const N = NG({}, 1e8); ok(!MM.taxEnable(N, false).ok, '처음부터 세제가 있는 게임은 끌 수 없다'); }

sec('J. 미납 · 가산금: 자산을 강제로 팔지 않는다');
{ const G = NG({}, 20e8), { M, P } = G, T = P.tax, s = Object.keys(M.assets).find(k => M.assets[k].cls === 'etf'); MM.taxAuto(G, false); T.y.fin = 10e8; toYearEnd(G); const bill = T.bills[0].amt; MM.placeOrder(P, M, { sym: s, side: 'buy', type: 'market', qty: Math.floor(MM.availCash(P, M) * 0.995 / M.assets[s].last) }); P.monthly = 0;
  const q0 = P.pos[s].qty, o = step(G, X.DUE + 1); ok(T.late === 1 && T.bills[0].late && T.bills[0].pen >= Math.round((bill - T.bills[0].paid) * 0.03) - 2 && o.some(e => e.k === 'tax' && e.t === 'bad'), '기한을 넘기면 가산금 3%'); ok(P.pos[s].qty === q0, '보유 자산은 그대로'); const pen0 = T.bills[0].pen; step(G, 21); ok(T.bills[0].pen > pen0, '달마다 가산금 1.2%'); step(G, 21 * 60); ok(T.bills[0].pen <= Math.round(bill * 0.5) + 1 && T.bills[0].pen >= Math.round(bill * 0.5) - 2 && P.pos[s].qty === q0, `5년을 밀려도 가산금은 세액의 50%에서 멈춘다 (${Math.round(T.bills[0].pen / 1e4)}만 / 세액 ${Math.round(bill / 1e4)}만), 자산은 그대로`);
  { const H = NG({}, 20e8), U = H.P.tax; if (!H.P.lx) MM.lxStart(H); MM.lxLevel(H, 3); const need = Math.max(0, MM.lxBudget(H).net) * 3; U.y.fin = 60e8; MM.taxAuto(H, false); toYearEnd(H); MM.flow(H.P, H.M, U.bills[0].amt * 0.5 - H.P.cash); step(H, X.DUE + 1); ok(need > 0 && H.P.cash >= need - 3e6 && U.late === 1, `기한일 자동 징수는 석 달 치 생활비(${Math.round(need / 1e4)}만)를 남긴다`); }
  MM.placeOrder(P, M, { sym: s, side: 'sell', type: 'market', qty: q0 }); const r = MM.taxPay(G); ok(r.ok && T.late === 0 && T.bills.every(b => b.amt + b.pen - b.paid <= 0), '다 내면 체납 해제'); ok(aud(G).length === 0, '감사 ' + aud(G)[0]); }

sec('K. 저장 · 복원 · 조회 인터페이스');
{ const G = NG({}, 100e8), { M, P } = G, T = P.tax; step(G, 2); T.y.biz = 8e8; T.y.fin = 4e8; T.y.rent = 1e8; MM.taxSync(G); step(G, 100); const H = MM.restore(MM.serialize(G)); ok(H.rsOK !== false && JSON.stringify(H.P.tax) === JSON.stringify(P.tax), '저장 · 복원 뒤 세금 상태 동일'); step(G, 40); step(H, 40); ok(JSON.stringify(H.P.tax) === JSON.stringify(P.tax) && near(H.P.cash, P.cash, 1), '복원한 게임과 계속 같은 결과');
  const f = MM.taxForecast(G), rp = MM.taxReport(G), fd = MM.taxFunding(G), cal = MM.taxCalendar(G), cmp = MM.taxCompare(G, 20e8, 0), stg = MM.taxStrategies(G);
  ok(f && f.yearEnd.total >= f.now.total && f.settle > M.day && f.dueBy === f.settle + X.DUE, '예상 세금 조회'); ok(rp && rp.income.length === 4 && rp.capital.length === 3 && !rp.final && rp.r.total === T.est.total, '세무 보고서(진행 중)');
  ok(fd && fd.need === fd.due + fd.est && fd.cash > 0 && fd.gapAll === Math.max(0, fd.need - fd.cash), '납부 자금'); ok(cal.some(e => e.kind === 'settle') && cal.some(e => e.kind === 'due' && e.plan) && cal.every((e, i) => !i || e.d >= cal[i - 1].d), '세금 일정');
  ok(cmp.personal.tax > 0 && near(cmp.corpDiv.tax, 20e8 * 0.22 + 20e8 * 0.78 * 0.154, 2) && cmp.corpKeep.tax === 20e8 * 0.22, '과세 구조 비교'); ok(stg.some(s => s.k === 'donate' && s.save > 0) && stg.every(s => s.risk), '절세 전략 검토: 기부금 공제 여력, 모든 항목에 위험 설명');
  toYearEnd(G); const rp1 = MM.taxReport(G, 1); ok(rp1 && rp1.final && rp1.y === 1 && rp1.r.total === T.hist[0].r.total, '세무 보고서(확정)'); const before = JSON.stringify(P.tax); MM.taxForecast(G); MM.taxReport(G); MM.taxFunding(G); MM.taxCalendar(G); MM.taxCompare(G, 1e9); MM.taxStrategies(G); MM.taxView(G); ok(JSON.stringify(P.tax) === before, '조회는 상태를 바꾸지 않는다'); }

console.log(`${n}개 확인 · ` + (fail ? 'FAIL ' + fail : 'ALL OK')); process.exit(fail ? 1 : 0);
