// V8.6 FROM STORE TO EMPIRE — 전체 경로 한 판:
// 카페 1호점 → 직영 → 가맹 → 법인 → 투자 유치 → 재매입 → (다시 투자 유치) → 회사 장부로 옮김·상장 준비 → 공모 → MARKET 거래 → 배당 → 주주총회 → 지주회사 편입 → 경영권 매각
// 단계마다: 순자산이 한 장부에서만 세어지는지, 지분 합계, 재무상태표, 모든 감사.
// 사용: node tools/qa/fable/t188.js [seed]
const p = require('path').join(__dirname, '../../../js') + '/'; globalThis.window = globalThis;
['build', 'data', 'engine', 'ledger', 'analytics', 'savecodec', 'game', 'drama', 'biz', 'world', 'talent', 'tech', 'deal', 'group', 'exit', 'life', 'estate', 'store', 'gov', 'academy', 'board', 'office-text', 'office', 'mansion', 'family', 'wealth', 'dialogue'].forEach(f => require(p + f + '.js'));
const MM = globalThis.MM, SEED = +process.argv[2] || 31, jo = v => (Math.abs(v) >= 1e8 ? (v / 1e8).toFixed(1) + '억' : Math.round(v / 1e4) + '만');
let fail = 0; const ok = (c, m) => { if (!c) { fail++; console.log('  FAIL', m); } return c; };
const aud = G => [].concat(MM.audit(G.P, G.M), MM.sbAudit(G), MM.lxAudit(G), MM.bizAudit(G.P), MM.govAudit(G), MM.exAudit(G), MM.grpAudit(G), MM.maAudit(G), MM.talAudit(G), MM.techAudit(G), MM.worldAudit(G));
const step = (G, n) => { for (let i = 0; i < n; i++) { if (G.P.pend) MM.decide(G, G.P.pend.def); MM.advance(G); } };
const coOf = G => G.P.biz.cos.find(c => c.kind === 'store');
// 단일 장부: 순자산 = 금융 + 점포 층(옮기지 않은 브랜드의 내 몫) + 회사 층(내 주식 × 주당 값). 같은 가게가 두 층에 동시에 잡히면 안 된다
const ledger = (G, tag) => { const { P, M } = G, w = MM.wealth(P, M), V = MM.sbView(G), sbMine = V.reduce((s, x) => s + x.value, 0), c = coOf(G), top = c && !c.dead && c.owner === 'me' && !MM.bizParent(G, c);
  const coMine = P.biz.cos.reduce((s, x) => s + (x.owner === 'me' && !x.dead && !MM.bizParent(G, x) ? MM.bizMyValue(P, M, x) : 0), 0), other = w.total - w.fin - sbMine - coMine, a = aud(G);
  console.log(`[${tag}] 순자산 ${jo(w.total)} = 금융 ${jo(w.fin)} + 점포 층 ${jo(sbMine)} + 회사 층 ${jo(coMine)} + 그 밖 ${jo(other)}${c ? ` | 회사 값 ${jo(MM.bizValue(P, M, c))} · 현금 ${jo(c.cash)} · 내 지분 ${(c.own / c.shares * 100).toFixed(1)}%${c.listed ? ' · 주가 ' + c.listed.last : ''}` : ''} | 감사 ${a.length}`);
  if (a.length) console.log('   ', a.slice(0, 4).join(' / '));
  ok(a.length === 0, '감사 (' + tag + ')'); ok(Math.abs((w.sb || 0) - sbMine) < 2, '점포 층 = 옮기지 않은 브랜드의 내 몫 (' + tag + ')'); ok(Math.abs(other) < Math.abs(w.total) * 1e-9 + 2, '같은 자산이 다른 항목에 또 잡히지 않음 (' + tag + ')');
  if (c) { const b = MM.sbOfCo(P, c); ok(!b || V.find(x => x.b === b).value === 0, '옮긴 브랜드는 점포 층에서 0 (' + tag + ')'); if (!c.dead) ok(c.own + c.inv.reduce((s, i) => s + i.sh, 0) + c.pub === c.shares, '주식 수 합계 (' + tag + ')'); }
  return w.total; };

const G = MM.newGame({ seed: SEED, camp: 'free', diff: 'normal', monthly: 0 }); MM.flow(G.P, G.M, 300e8 - G.P.cash); G.P.tier = MM.TIERS.length - 1; step(G, 21);
// 회귀 대조용: 평범한 제품 회사 하나를 같이 굴린다
const pc = MM.bizFound(G, { mk: 'soft', name: '대조소프트', tick: 'CTRL', cap: 20e8 }); ok(pc.ok, '제품 회사 설립'); MM.bizDevStart(G, pc.c.id, { name: '대조 1', delta: 3, budget: 3e7, risk: 'safe' });
const id = MM.sbFound(G, 'cafe', '한잔', 'univ').id, b = G.P.sb.brands[0]; MM.sbSet(G, id, { ops: 3, mkt: 2, mgr: 1 }); ledger(G, '1호점');
const R = ['new', 'local', 'univ', 'std', 'new', 'local', 'cbd', 'univ', 'new', 'std', 'local', 'new'];
for (let m = 0; m < 36; m++) { step(G, 21); if (pc.c.dev && pc.c.dev.st === 'done') MM.bizLaunch(G, pc.c.id, Math.round(pc.c.mkt.pref)); if (b.own < 10 && m % 3 === 0) MM.sbOpen(G, id, 1, R[b.own]); } ledger(G, '직영 ' + b.own + '곳');
let fz = MM.sbFranchise(G, id, {}); for (let m = 0; m < 24 && !fz.ok; m++) { step(G, 21); fz = MM.sbFranchise(G, id, {}); } for (let m = 0; m < 18; m++) step(G, 21); ledger(G, '가맹 ' + b.fr + '곳');
let ic = MM.sbIncorpCheck(G, b); for (let m = 0; m < 36 && !ic.ok; m++) { step(G, 21); ic = MM.sbIncorpCheck(G, b); } ok(MM.sbIncorp(G, id).ok, '법인 전환'); ledger(G, '법인 전환');
ok(MM.sbStake(G, id, 0.2).ok, '투자 유치 20%'); ledger(G, '투자 유치'); step(G, 253); ok(MM.sbBuyback(G, id, 0).ok, '재매입'); ledger(G, '재매입');
const s2 = MM.sbStake(G, id, 0.15); ok(s2.ok, '두 번째 투자 유치 15% — 투자자가 있는 채로 상장한다'); ledger(G, '투자 유치 2');

// ── 회사 장부로 옮김 + 상장 준비
let ck = MM.sbIpoCheck(G, b); console.log('   상장 요건:', ck.L.map(x => `${x[1] ? 'O' : 'X'} ${x[0]} (${x[2]})`).join(' · '));
for (let m = 0; m < 60 && !ck.ok; m++) { step(G, 21); if (b.own < 14 && m % 2 === 0) MM.sbOpen(G, id, 2, R[b.own % R.length]); ck = MM.sbIpoCheck(G, b); }
ok(ck.ok, '상장 요건 충족'); ok(!MM.sbIpoStart(G, id, { tick: 'CTRL' }).ok, '겹치는 티커는 거절'); ok(!G.P.biz.cos.some(c => c.kind === 'store') && !b.cid, '거절되면 아무것도 만들지 않는다');
const fInv = b.corp.inv.reduce((s, i) => s + i.pct, 0), invV0 = fInv * MM.sbView(G)[0].full, w0 = ledger(G, '옮기기 직전'), cash0 = G.P.cash, rs = MM.sbIpoStart(G, id, { tick: 'HANJ', cap: 2e8, newPct: 0.2, oldPct: 0.1 }); ok(rs.ok, '회사 장부로 옮김 + 상장 준비: ' + rs.msg);
const c = coOf(G); const w1 = ledger(G, '옮긴 직후');
ok(c && b.cid === c.id && c.sb === b.id && c.ipo && c.ipo.st === 'prep', '회사 객체 연결 · 상장 준비 상태'); ok(Math.abs(w1 - w0) < MM.bizValue(G.P, G.M, c) * 2e-6 + 2, `옮겨도 순자산은 그대로 (차이 ${Math.round(w1 - w0)}원)`); ok(Math.abs(cash0 - G.P.cash - 2e8) < 1, '내 계좌에서는 운영자금만 나간다');
{ const invV1 = (c.inv.reduce((s, i) => s + i.sh, 0) / c.shares) * MM.bizValue(G.P, G.M, c); console.log('   투자자 몫:', jo(invV0), '→', jo(invV1), `(지분 ${(fInv * 100).toFixed(2)}% → ${(c.inv.reduce((s, i) => s + i.sh, 0) / c.shares * 100).toFixed(2)}% — 운영자금 출자로 주식 수가 늘어 비율은 줄고 값은 같다)`); ok(c.inv.length === b.corp.inv.length && Math.abs(invV1 - invV0) < invV0 * 1e-5 + 2, '투자자 몫의 값이 그대로 주식으로 옮겨짐'); } ok(c.fin.length >= 24 && c.m === c.fin.length, '과거 손익이 회사 손익 행으로 옮겨짐');
ok(!MM.sbStake(G, id, 0.1).ok && !MM.sbSell(G, id).ok && MM.sbBuybackOffer(G, id, 0).no, '옮긴 뒤 브랜드 단위 지분 거래는 닫힘'); ok(!MM.bizDevStart(G, c.id, { name: 'x', delta: 0, budget: 1e8 }).ok && !MM.bizCapex(G, c.id, 100).ok && !MM.bizMktg(G, c.id, 1e7).ok && MM.bizOffer(G, c.id).no && MM.bizSaleOffer(G, c.id).no, '제품 회사 전용 기능은 거절');
ok(!MM.autoSet || !MM.autoSet(G, c.id, { on: 1 }).ok, 'CEO 위임 거절');
// 손익이 회사에 쌓이는지: 한 달 뒤 내 계좌에는 점포 손익이 들어오지 않고, 회사 현금 = 이전 현금 + 점포 순이익
{ const c0 = c.cash; step(G, 21); const h = b.hist[b.hist.length - 1]; ok(h.mine === 0 && MM.sbNet(G) === 0, '옮긴 뒤 점포 손익은 내 계좌로 오지 않는다'); console.log('   첫 달: 점포 순이익', jo(h.net), '· 회사 현금', jo(c0), '→', jo(c.cash)); ledger(G, '옮긴 뒤 1개월'); }
// 회사 돈으로 개점 · 폐점
{ const c0 = c.cash, p0 = c.ppe, n0 = b.own, my0 = G.P.cash, r = MM.sbOpen(G, id, 1, 'new'); ok(r.ok && b.own === n0 + 1 && c.cash < c0 && Math.abs((c0 - c.cash) - (c.ppe - p0)) < 1 && Math.abs(G.P.cash - my0) < 1, '개점비는 회사 현금에서 나가 설비가 된다: ' + r.msg); ledger(G, '회사 돈으로 개점');
  const big = MM.sbOpen(G, id, 1, 'cbd'); console.log('   같은 달 재개점:', big.ok, (big.msg || '').slice(0, 40)); }
for (let m = 0; m < 6 && !(c.ipo && c.ipo.st === 'book'); m++) step(G, 21); ok(c.ipo && c.ipo.st === 'book', '석 달 뒤 수요예측 단계'); ledger(G, '수요예측 전');
{ const f = c.fin[c.fin.length - 1], gap = c.cash + c.ppe - c.debt - c.paidIn - c.retained; console.log('   회사 결산 행: 매출', jo(f.rev), '원가', jo(f.cogs), '판관', jo(f.sga), '관리', jo(f.over), '감가', jo(f.dep), '세금', jo(f.tax), '순이익', jo(f.ni), '| 재무상태표 차이', gap); ok(Math.abs(gap) <= 2, '재무상태표'); ok(Math.abs(f.rev - f.cogs - f.sga - f.mktg - f.sal - f.over - f.dep - f.int - f.one + f.oth - f.tax - f.ni) <= 2, '손익 행의 항목 합 = 순이익'); }
// ── 공모
let wPre = MM.wealth(G.P, G.M).total, ip = MM.bizIpoPrice(G, c.id, 1.0); for (let i = 0; i < 8 && ip.ok && ip.fail; i++) { step(G, 21); wPre = MM.wealth(G.P, G.M).total; ip = MM.bizIpoPrice(G, c.id, 0.9); } ok(ip.ok && !ip.fail && c.listed, '상장: ' + (ip.msg || '')); const wl = ledger(G, '상장 직후');
console.log(`   상장 직전 순자산 ${jo(wPre)} → 직후 ${jo(wl)} (${((wl / wPre - 1) * 100).toFixed(2)}%) · 배수 ${MM.sbView(G).find(x => x.b === b).mult.m.toFixed(2)}`); ok(wl <= wPre * 1.005, '상장했다는 이유만으로 순자산이 늘지 않는다');
ok(G.M.assets.HANJ && G.M.assets.HANJ.active && G.M.assets.HANJ.cls === 'ipo', 'MARKET에 종목 등록'); ok(G.M.day < c.listed.lock && !MM.bizDeposit(G, c.id, 0.01).ok, '보호예수 중에는 지분을 옮길 수 없다');
step(G, 5); const px0 = c.listed.last, fair = MM.bizValue(G.P, G.M, c) / c.shares; console.log('   주가', px0, '적정가', Math.round(fair), '· 공모가', c.listed.ipoPx);
// ── MARKET 거래: 내 회사 주식을 시장에서 산다 → 금융자산으로 잡히고 회사 층과 겹치지 않는다
{ const q = Math.floor(c.pub * 0.05), r = MM.placeOrder(G.P, G.M, { sym: 'HANJ', side: 'buy', type: 'market', qty: q }); step(G, 2); const pos = G.P.pos.HANJ; ok(r.ok && pos && pos.qty > 0, 'MARKET 매수: ' + (r.msg || '')); ledger(G, 'MARKET 매수 뒤'); ok(MM.exVotes(G, c) === c.own + (pos ? pos.qty : 0), '의결권 = 직접 지분 + 계좌 보유'); }
for (let m = 0; m < 7; m++) step(G, 21); ok(G.M.day >= c.listed.lock, '보호예수 해제'); { const o0 = c.own, r = MM.bizDeposit(G, c.id, 0.01); ok(r.ok && c.own < o0, '지분 1% 증권계좌 입고: ' + r.msg); const q = Math.floor(G.P.pos.HANJ.qty / 2), s = MM.placeOrder(G.P, G.M, { sym: 'HANJ', side: 'sell', type: 'market', qty: q }); step(G, 2); ok(s.ok, 'MARKET 매도'); ledger(G, '입고 · 매도 뒤'); }
// ── 배당
{ step(G, 42); const amt = Math.floor(Math.min(c.retained, c.cash) * 0.3), c0 = G.P.cash, cc = c.cash, r = MM.bizDividend(G, c.id, amt), pos = G.P.pos.HANJ, exp = Math.round(Math.round(amt * (c.own / c.shares) + (amt * (pos ? pos.qty : 0)) / c.shares) * 0.846); console.log('   배당', jo(amt), '→', r.ok, (r.msg || '').slice(0, 60)); ok(r.ok && Math.abs(cc - c.cash - amt) < 1 && Math.abs(G.P.cash - c0 - exp) <= 2, '배당: 회사 현금 감소 = 총액, 내 몫 = 지분(직접 + 계좌) × 84.6%'); ledger(G, '배당 뒤'); }
ok(MM.dpolSet(G, c.id, { on: 1, pay: 0.5, every: 3 }).ok, '자동 배당 정책');
// ── 주주총회 · 이사회
{ const gv = MM.govView(G, c.id); ok(gv && gv.s && gv.q, '주주총회 화면 자료'); console.log('   의결권', (gv.s.f * 100).toFixed(1) + '% · 이사', gv.s.mine + '/' + gv.s.all, '· 주주 만족', Math.round(gv.q.sat * 100), '· 다음 주총까지', gv.left); const n0 = (c.gov && c.gov.hist.length) || 0; step(G, Math.max(1, gv.left + 2)); ok(c.gov && c.gov.hist.length === n0 + 1, '정기 주주총회 개최'); ok(c.owner === 'me', '재신임 통과(과반 의결권)'); ledger(G, '주주총회 뒤'); const d0 = (c.divLog || []).length; for (let m = 0; m < 9 && (c.divLog || []).length === d0; m++) step(G, 21); ok((c.divLog || []).length > d0, '자동 배당이 돌았다'); ledger(G, '자동 배당 뒤'); }
// 저장·복원
{ const H = MM.restore(MM.serialize(G)), hc = coOf(H); ok(Math.abs(MM.wealth(H.P, H.M).total - MM.wealth(G.P, G.M).total) < 1 && hc && hc.mkt === H.P.world.sk && aud(H).length === 0, '저장·복원: 순자산 동일 · 회사 연결 유지 · 감사 0'); step(H, 63); ok(aud(H).length === 0 && coOf(H).m === c.m + 3, '복원한 판도 이어서 결산한다'); }
// ── 지주회사 편입
{ const hd = MM.bizFound(G, { hold: 1, mk: 'hold', name: '한잔홀딩스', tick: 'HJH', cap: 5e8 }); ok(hd.ok, '지주회사 설립'); const wA = ledger(G, '편입 전'), r = MM.grpMove(G, c.id, hd.c.id); ok(r.ok && c.par === hd.c.id, '지주회사 편입: ' + r.msg); const wB = ledger(G, '편입 뒤'); console.log('   편입 전후 순자산 차이', jo(wB - wA), `(${((wB / wA - 1) * 100).toFixed(2)}%)`); ok(Math.abs(wB / wA - 1) < 0.02, '편입으로 순자산이 부풀지 않는다');
  for (let m = 0; m < 6; m++) step(G, 21); ledger(G, '편입 뒤 6개월'); ok((hd.c.divIn || 0) > 0, '자회사 배당이 지주회사로 올라간다'); }
// ── 경영권 매각
{ const B = MM.exBids(G, c.id); ok(!B.no && B.bids.length, '인수 후보: ' + (B.no || B.bids.map(x => `${x.name} ${(x.prem * 100).toFixed(0)}% ${jo(x.amt)}${x.no ? ' (불가)' : ''}`).join(' · '))); const i = B.bids.findIndex(x => !x.no), wA = MM.wealth(G.P, G.M).total, par = MM.bizParent(G, c), pc0 = par.cash, bid = B.bids[i], r = MM.exSell(G, c.id, i); ok(r.ok && c.owner !== 'me', '경영권 매각: ' + r.msg); ok(par.cash - pc0 === bid.net, '대금은 모회사(지주회사)로'); const wB = ledger(G, '경영권 매각 뒤'); console.log('   매각 전후 순자산', jo(wA), '→', jo(wB));
  ok(!MM.sbOpen(G, id, 1, 'std').ok && !MM.sbSet(G, id, { ops: 0 }).ok && !MM.sbShut(G, id, 1).ok, '넘긴 브랜드는 손댈 수 없다'); ok(G.P.sb.brands.includes(b), '브랜드는 새 주인 아래 남는다'); const m0 = c.m; for (let m = 0; m < 12; m++) step(G, 21); ok(c.m === m0 + 12 && !c.dead && G.M.assets.HANJ.active, '새 주인 아래에서 계속 결산 · 거래'); ledger(G, '매각 뒤 1년'); }
ok(!pc.c.dead && pc.c.fin.length > 60 && MM.bizAudit(G.P).length === 0, '대조용 제품 회사는 그대로 굴러간다');
console.log(fail ? 'FAIL ' + fail : 'ALL OK', '(seed ' + SEED + ')');
