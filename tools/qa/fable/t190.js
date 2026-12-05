// 8.6.1 창업 대출 × 점포 법인 — 돈이 장부에 정확히 적히는가.
// A 대출 60개월: 달마다 내 계좌에서 나간 돈 = 이자 + 원금, 빌린 돈 − 갚은 원금 = 잔액, 순자산 = 금융 + 가게 − 빚
// B 사업 실패: 가게를 닫아도 빚은 남고, 현금이 없으면 이자가 잔액에 붙고 석 달째 가산금리
// C 개인 빚과 법인 빚: 브랜드를 회사 장부로 옮기고 상장해도 창업 대출은 개인에게 남는다. 회사 차입은 회사 값에서만 빠진다. 회사가 부도나도 개인 빚은 그대로
// 사용: node tools/qa/fable/t190.js [seed]
const p = require('path').join(__dirname, '../../../js') + '/'; globalThis.window = globalThis;
['build', 'data', 'engine', 'ledger', 'analytics', 'savecodec', 'game', 'drama', 'biz', 'world', 'talent', 'tech', 'deal', 'group', 'exit', 'life', 'estate', 'store', 'gov', 'academy', 'board', 'office-text', 'office', 'mansion', 'family', 'wealth', 'dialogue'].forEach(f => require(p + f + '.js'));
const MM = globalThis.MM, SEED = +process.argv[2] || 31, jo = v => (Math.abs(v) >= 1e8 ? (v / 1e8).toFixed(2) + '억' : Math.round(v / 1e4) + '만');
let fail = 0, tag = ''; const ok = (c, m) => { if (!c) { fail++; console.log('  FAIL [' + tag + ']', m); } return c; };
const aud = G => [].concat(MM.audit(G.P, G.M), MM.sbAudit(G), MM.lxAudit(G), MM.bizAudit(G.P), MM.govAudit(G), MM.exAudit(G), MM.grpAudit(G), MM.maAudit(G), MM.talAudit(G), MM.techAudit(G), MM.worldAudit(G));
const step = (G, n) => { for (let i = 0; i < n; i++) { if (G.P.pend) MM.decide(G, G.P.pend.def); MM.advance(G); } };
const debt = G => (G.P.sb.loans || []).reduce((s, l) => s + l.bal, 0);
// 순자산 = 금융 + 점포 층 + 회사 층 − 창업 대출. 그 밖의 항목은 0이어야 한다
const chk = (G, t) => { const { P, M } = G, w = MM.wealth(P, M), sb = MM.sbView(G).reduce((s, x) => s + x.value, 0), co = P.biz ? P.biz.cos.reduce((s, x) => s + (x.owner === 'me' && !x.dead && !MM.bizParent(G, x) ? MM.bizMyValue(P, M, x) : 0), 0) : 0, d = debt(G), other = w.total - w.fin - sb - co + d, a = aud(G);
  if (a.length) console.log('   감사:', a.slice(0, 3).join(' / ')); ok(a.length === 0, '감사 (' + t + ')'); ok(Math.abs(other) < Math.abs(w.total) * 1e-9 + 2, `순자산 = 금융 + 가게 + 회사 − 빚 (${t}) 차이 ${Math.round(other)}`); ok(Math.abs((w.sbDebt || 0) - d) < 2, '순자산에서 뺀 빚 = 대출 잔액 합 (' + t + ')'); return w; };

// ── A. 60개월 장부
{ tag = 'A 상환'; const G = MM.newGame({ seed: SEED, camp: 'free', diff: 'normal', monthly: 0 }); MM.flow(G.P, G.M, 3e8 - G.P.cash); step(G, 21);
  const Q = MM.sbLoanQuote(G, 'cafe', 'local'), c0 = G.P.cash, r = MM.sbFound(G, 'cafe', '빚카페', 'local', true), l = G.P.sb.loans[0]; ok(r.ok && l && Math.abs(l.amt - Q.max) < 2 && Math.abs(c0 - G.P.cash - Q.self) < 2, '개점: 내 계좌에서는 내 돈만 나간다'); chk(G, '개점 직후');
  let paid = 0, intSum = 0, priSum = 0, bad = 0, months = 0; const amt = l.amt;
  for (let m = 0; m < 70 && G.P.sb.loans.length; m++) { const b0 = l.bal, i0 = l.int, p0 = l.pri; let out = 0; const f0 = MM.flow; MM.flow = function (P, M, x) { if (x < 0) out += -x; return f0.apply(this, arguments); };   /* 이 달에 내 계좌에서 빠져나간 돈을 모두 잰다 */
    step(G, 21); MM.flow = f0; months++; const di = l.int - i0, dp = l.pri - p0, loss = Math.max(0, -(G.P.sb.brands[0] ? G.P.sb.brands[0].hist.slice(-1)[0].net : 0));
    if (Math.abs(out - di - dp - loss) > 2) bad++; if (Math.abs(b0 - dp - l.bal) > 2 && !l.late) bad++; if (m < 12 && dp !== 0) bad++; paid += di + dp; intSum += di; priSum += dp; if (m % 12 === 11) chk(G, (m + 1) + '개월'); }
  ok(bad === 0, `달마다 나간 돈 = 이자 + 원금 (+ 가게 적자), 잔액 = 직전 잔액 − 원금 — 어긋난 달 ${bad}`); ok(!G.P.sb.loans.length && months === 60, `60개월에 다 갚음 (${months}개월)`); ok(Math.abs(priSum - amt) < 3, `갚은 원금 합 = 빌린 돈 (${jo(priSum)} / ${jo(amt)})`); ok(intSum > 0 && Math.abs(l.int - intSum) < 2, '이자 합계 기록');
  const w = chk(G, '완납 뒤'); ok(!w.sbDebt, '완납 뒤 순자산에서 빼는 빚 없음'); console.log(`[A] 빌린 돈 ${jo(amt)} · 60개월 · 이자 합 ${jo(intSum)} (원금의 ${(intSum / amt * 100).toFixed(1)}%) · 낸 돈 합 ${jo(paid)}`);
  const Hs = MM.restore(MM.serialize(G)); ok(Math.abs(MM.wealth(Hs.P, Hs.M).total - w.total) < 1, '저장·복원'); }

// ── B. 사업 실패
{ tag = 'B 실패'; const G = MM.newGame({ seed: SEED, camp: 'free', diff: 'normal', monthly: 0 }); MM.flow(G.P, G.M, 5000e4 - G.P.cash); step(G, 21);
  const r = MM.sbFound(G, 'truck', '망한트럭', 'local', true), l = G.P.sb.loans[0], amt = l.amt; ok(r.ok, '개점'); step(G, 63); const w0 = chk(G, '석 달 뒤');
  const c0 = G.P.cash, sh = MM.sbShut(G, G.P.sb.brands[0].id, 1); ok(sh.ok && !G.P.sb.brands.length, '폐업: ' + sh.msg); ok(G.P.sb.loans.length === 1 && Math.abs(l.bal - amt) < 2, '가게를 닫아도 빚은 그대로 남는다'); const w1 = chk(G, '폐업 직후'); ok(w1.sbDebt > 0 && w1.sb === undefined || !w1.sb, '가게 가치는 0, 빚은 남음');
  console.log(`[B] 폐업: 처분 회수 ${jo(G.P.cash - c0)} · 남은 빚 ${jo(l.bal)} · 순자산 ${jo(w0.total)} → ${jo(w1.total)}`);
  MM.flow(G.P, G.M, -G.P.cash); G.P.monthly = 0;   /* 현금이 바닥나고 다달이 넣는 돈도 끊긴 사장 */ let lateMax = 0, b0 = l.bal; for (let m = 0; m < 5; m++) { step(G, 21); lateMax = Math.max(lateMax, l.late); chk(G, '무일푼 ' + (m + 1) + '개월'); }
  ok(l.late >= 3 && l.bal > b0, `못 낸 이자가 잔액에 붙는다 (${jo(b0)} → ${jo(l.bal)}, 연체 ${l.late}개월)`); const rt = MM.sbLoans(G)[0].rate; ok(rt >= Math.max(1, G.M.macro.r) + MM.SB_LOAN.spread + MM.SB_LOAN.late - 1e-9, `석 달째부터 가산금리 (지금 ${rt.toFixed(1)}%)`); ok(MM.wealth(G.P, G.M).total < 0, '빚만 남으면 순자산은 음수');
  MM.flow(G.P, G.M, 2e8); const pay = MM.sbLoanPay(G, l.id); ok(pay.ok && !G.P.sb.loans.length, '한 번에 갚기: ' + pay.msg); chk(G, '완납'); }

// ── C. 개인 빚과 법인 빚
{ tag = 'C 개인·법인'; const G = MM.newGame({ seed: SEED, camp: 'free', diff: 'normal', monthly: 0 }); MM.flow(G.P, G.M, 300e8 - G.P.cash); G.P.tier = MM.TIERS.length - 1; step(G, 21);
  const id = MM.sbFound(G, 'cafe', '한잔', 'univ', true).id, b = G.P.sb.brands[0], R = ['univ', 'coast', 'univ', 'cbd', 'coast', 'univ', 'cbd', 'univ', 'coast', 'univ']; MM.sbSet(G, id, { ops: 3, mkt: 2, mgr: 1 });   /* 8.6.14: 카페는 모방 경쟁이 있는 저마진 업종 — 맞는 상권(대학가 · 관광지 · 도심)에 연다 */ ok(G.P.sb.loans.length === 1, '1호점을 대출로');
  for (let m = 0; m < 200 && !(b.corp && MM.sbIpoCheck(G, b).ok); m++) { step(G, 21); if (b.own < 24 && m % 3 === 0) MM.sbOpen(G, id, 1, R[b.own % R.length]); if (!b.corp && MM.sbIncorpCheck(G, b).ok) MM.sbIncorp(G, id); }
  console.log('   카페', b.own, '점 · 12개월', Math.round(b.hist.slice(-12).reduce((s, h) => s + h.net, 0) / 1e6), '백만 · 품질', b.q.toFixed(2), '· 모방', (b.cp || 0).toFixed(2), '· 법인', !!b.corp, MM.sbIncorpCheck(G, b).why || ''); ok(MM.sbIpoCheck(G, b).ok, '상장 요건'); chk(G, '법인');
  // 옮기기 직전에 둘째 가게를 대출로 열어 개인 빚을 만든다 (첫 대출은 그사이 다 갚았을 수 있다)
  const r2 = MM.sbFound(G, 'truck', '둘째', 'local', true); ok(r2.ok && debt(G) > 0, '둘째 가게 대출'); const d0 = debt(G), w0 = chk(G, '옮기기 전');
  const rI = MM.sbIpoStart(G, id, { tick: 'HANJ', cap: 1e8 }); ok(rI.ok, '회사 장부로 옮김 ' + (rI.msg || '')); const c = G.P.biz.cos.find(x => x.kind === 'store'), w1 = chk(G, '옮긴 직후');
  ok(c.debt === 0 && Math.abs(debt(G) - d0) < 1, '창업 대출은 회사로 넘어가지 않는다 — 회사 차입 0, 개인 빚 그대로'); ok(Math.abs(w1.total - w0.total) < MM.bizValue(G.P, G.M, c) * 2e-6 + 2, '옮겨도 순자산 그대로');
  // 회사 차입: 회사 값에서만 빠지고, 받은 돈은 회사 현금 — 순자산 불변, 개인 빚 불변
  const lim = MM.bizLoanLimit(c), v0 = MM.bizValue(G.P, G.M, c), cc = c.cash, wa = MM.wealth(G.P, G.M).total, br = MM.bizLoan(G, c.id, Math.floor(lim / 2)); ok(br.ok && c.debt > 0 && c.cash - cc === c.debt, '회사 차입: ' + br.msg); const wb = chk(G, '회사 차입 뒤');
  { const v1 = MM.bizValue(G.P, G.M, c), L = MM.sbCoLev(G.P, G.M, c); ok(v1 <= v0 + 2 && v1 >= v0 - L.earn * (1 - L.f) - 2 && wb.total <= wa + 2 && Math.abs(debt(G) - d0) < 1, `빌린 돈은 회사 현금과 회사 빚으로 — 회사 값은 차입 위험 할인만큼만 준다 (차입 ${Math.round(L.lev * 100)}% · 이익 가치 × ${L.f.toFixed(3)}), 개인 빚 그대로`); } console.log(`[C] 개인 빚(창업 대출) ${jo(d0)} · 회사 차입 ${jo(c.debt)} (한도 ${jo(lim)}) · 회사 값 ${jo(v0)}`);
  // 회사 이자는 회사 손익에, 개인 이자는 내 계좌에
  step(G, 42); const f = c.fin[c.fin.length - 1]; ok(f.int > 0 && !f.pre, `회사 이자는 회사 손익 행에 (${jo(f.int)}/월)`); chk(G, '두 달 뒤');
  for (let m = 0; m < 8 && c.ipo.st !== 'book'; m++) step(G, 21); let ip = MM.bizIpoPrice(G, c.id, 0.9); for (let i = 0; i < 8 && ip.fail; i++) { step(G, 21); ip = MM.bizIpoPrice(G, c.id, 0.85); } ok(c.listed, '상장'); chk(G, '상장 뒤'); ok(G.P.sb.loans.length >= 1, '상장해도 개인 빚은 그대로');
  // 회사 부도: 회사 빚은 회사와 함께 끝나고(주주는 유한책임), 개인 빚은 남는다
  const dP = debt(G); c.cash -= 800e8; c.retained -= 800e8; let n = 0; while (!c.dead && n++ < 12) step(G, 21); ok(c.dead, '회사 부도'); const w9 = chk(G, '부도 뒤'); ok(debt(G) > 0 && debt(G) <= dP + 1, '회사가 부도나도 개인의 창업 대출은 남는다'); ok(!G.P.sb.brands.some(x => x.name === '한잔') && G.P.sb.brands.some(x => x.name === '둘째'), '옮긴 브랜드만 문을 닫고 다른 가게는 그대로');
  ok(!(G.P.arrears > 0), '회사 빚은 내 미납금으로 넘어오지 않는다 (유한책임)'); console.log(`    부도 뒤: 개인 빚 ${jo(debt(G))} · 순자산 ${jo(w9.total)}`); step(G, 63); chk(G, '부도 석 달 뒤'); }
console.log(fail ? 'FAIL ' + fail : 'ALL OK', '(seed ' + SEED + ')');
