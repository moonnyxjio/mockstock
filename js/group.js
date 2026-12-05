/* MARKET MASTERS — 그룹 경영.
   연결 결산(내부 거래를 지운 그룹 전체의 장부), 조직도, 계열사 간 자금, 자동 배당, 그룹 자본배분, 승인 대기열, 회장 비서실 보고.
   새로 돈을 만들거나 없애지 않는다 — 모든 자금 이동은 기존 법인 장부 함수를 거치고, 매번 감사로 확인한다. */
(function (root) {
  'use strict';
  const MM = root.MM, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), rnd = Math.round, KO = 'ko-KR';
  const big = v => { const a = Math.abs(v), s = v < 0 ? '-' : ''; return a >= 1e8 ? s + (a / 1e8).toFixed(a >= 1e10 ? 0 : 1) + '억' : s + rnd(a / 1e4).toLocaleString(KO) + '만'; };
  const pc = (v, d = 0) => (v * 100).toFixed(d) + '%';
  const h32 = (...xs) => { let h = 2166136261; for (const x of xs) { const s = String(x); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h = Math.imul(h ^ 0x9e3779b9, 2246822519); } return h >>> 0; };
  const ok = (msg, x) => Object.assign({ ok: true, msg }, x || {}), no = msg => ({ ok: false, msg });
  const log = (c, d, t, m) => { c.log.push({ d, t, m }); if (c.log.length > 60) c.log.shift(); };
  const cos = P => MM.ensureBiz(P).cos, coOf = (P, id) => cos(P).find(c => c.id === id), myCo = (G, id) => { const c = coOf(G.P, +id); return c && !c.dead && c.owner === 'me' ? c : null; };
  const mine = P => cos(P).filter(c => !c.dead && c.owner === 'me'), kids = (P, c) => cos(P).filter(x => !x.dead && x.par === c.id), own = c => c.own / c.shares, eqOf = c => c.paidIn + c.retained;
  const sum = (c, k, n = 12, off = 0) => c.fin.slice(Math.max(0, c.fin.length - n - off), Math.max(0, c.fin.length - off)).reduce((s, f) => s + (f[k] || 0), 0);
  const grp = P => P.grp || (P.grp = { seq: 0, log: [], reps: [], appr: [], loans: [], pol: '', stop: { appr: 1 } });
  const holdOf = P => mine(P).find(c => c.hold) || null, rootOf = (P, c) => { let x = c, n = 0; while (x.par && n++ < 4) { const p = coOf(P, x.par); if (!p || p.dead) break; x = p; } return x; };
  const glog = (G, c, k, x, amt, who) => { const g = grp(G.P); g.log.push({ d: G.M.day, cid: c ? c.id : 0, name: c ? c.name : '', k, x, amt: amt || 0, who: who || '' }); if (g.log.length > 120) g.log.shift(); };
  MM.grpState = grp; MM.grpHoldCo = holdOf; MM.grpRoot = rootOf;
  /* 거느릴 수 있는 회사 수: 지주회사가 있으면 20개. 성능 시험에서 50개까지 장부와 속도를 확인했다(docs/autopilot-v7.7.md) */
  MM.grpMax = P => (P.cfg && P.cfg.maxCo) || (holdOf(P) ? 20 : 10);

  /* ═════════ 연결 결산 ═════════
     꼭대기 회사와 그 아래 회사를 하나의 회사처럼 본다.
     · 모회사 장부의 자회사 투자자산(산 값)과 자회사의 자본을 서로 지운다. 산 값이 그때 장부 자본보다 컸던 만큼은 영업권으로 남는다
     · 계열사끼리 빌려준 돈과 그 이자, 자회사가 모회사에 올린 배당은 그룹 밖과의 거래가 아니므로 지운다
     · 자회사에 다른 주주가 있으면 그 몫은 비지배지분으로 따로 적는다 */
  function cons(P, c) { const r = { cash: c.cash, ppe: c.ppe, gw: 0, inv: c.invst || 0, debt: c.debt, lent: c.lent || 0, owed: c.owed || 0, n: 1, elim: 0, attr: eqOf(c), nci: 0 };
    for (const s of kids(P, c)) { const k = cons(P, s), o = own(s), g = Math.max(0, s.gw || 0), b = s.basis || 0; r.cash += k.cash; r.ppe += k.ppe; r.gw += k.gw + g; r.inv += k.inv - b; r.debt += k.debt; r.lent += k.lent; r.owed += k.owed; r.n += k.n; r.elim += b + k.elim; r.attr += o * k.attr - b + g; r.nci += (1 - o) * k.attr + k.nci; }
    return r; }
  MM.grpAttr = (P, c) => cons(P, c).attr;
  const walk = (P, c, e, d, fn) => { fn(c, e, d); for (const s of kids(P, c)) walk(P, s, e * own(s), d + 1, fn); };   // e: 꼭대기 회사 주주에게 돌아가는 실질 지분
  function flows(P, roots, n, off) { const a = { rev: 0, op: 0, ni: 0, niA: 0, dep: 0, int: 0, icx: 0, din: 0, tax: 0 };
    for (const r of roots) walk(P, r, 1, 0, (c, e, d) => { const f = k => sum(c, k, n, off), rev = f('rev'), ni = f('ni'); a.rev += rev; a.op += rev - f('cogs') - f('sga') - f('mktg') - f('rd') - f('sal') - f('over') - f('dep'); a.ni += ni; a.niA += e * ni; a.dep += f('dep'); a.int += f('int') - f('icx'); a.icx += f('icx'); a.tax += f('tax'); a.din += f('din'); });
    return a; }
  /* rootId가 없으면 내가 직접 가진 모든 회사를 합쳐 본다 */
  MM.grpCons = function (G, rootId) { const { M, P } = G, roots = rootId ? [myCo(G, rootId)].filter(Boolean) : mine(P).filter(c => !c.par); if (!roots.length) return null;
    const b = { cash: 0, ppe: 0, gw: 0, inv: 0, debt: 0, lent: 0, owed: 0, n: 0, elim: 0, attr: 0, nci: 0 }; for (const r of roots) { const k = cons(P, r); for (const key in b) b[key] += k[key]; }
    const elimLoan = Math.min(b.lent, b.owed), assets = b.cash + b.ppe + b.gw + b.inv + (b.lent - elimLoan), liab = b.debt + (b.owed - elimLoan), pl = flows(P, roots, 12, 0), prev = flows(P, roots, 12, 12), m1 = flows(P, roots, 1, 0), d3 = roots.reduce((s, r) => s + sum(r, 'din', 3), 0) / 3;
    let hcash = 0, scash = 0, val = 0, bad = 0, hv = 0, myVal = 0, own100 = 0; const ents = [];
    for (const r of roots) { hcash += r.cash; hv += MM.grpHold(P, M, r); myVal += MM.bizMyValue(P, M, r); walk(P, r, 1, 0, (c, e, d) => { const v = c.listed ? c.shares * c.listed.last : MM.bizValue(P, M, c) - MM.grpHold(P, M, c), h = MM.coHealth(c); if (d > 0) scash += c.cash; val += Math.max(0, v); if (h.k >= 3) bad += Math.max(0, v); ents.push({ c, e, my: e * own(rootOf(P, c)), d, h }); }); }
    const eqT = assets - liab, lev = eqT > 0 ? liab / eqT : liab > 0 ? 9 : 0, badSh = val > 0 ? bad / val : 0, risk = badSh > 0.3 || lev > 1.5 ? 2 : badSh > 0.08 || lev > 0.7 || ents.some(x => x.h.k >= 3) ? 1 : 0;
    const divMe = P.incomeLog.filter(x => M.day - x.d < 252 && / 배당$/.test(x.kind || '') && x.sym === 'CASH').reduce((s, x) => s + x.net, 0);
    return { roots, ents, n: b.n, bs: { cash: b.cash, ppe: b.ppe, gw: b.gw, inv: b.inv, assets, debt: b.debt, liab, equity: eqT, attr: b.attr, nci: b.nci, elimInv: b.elim, elimLoan, gap: eqT - b.attr - b.nci }, pl: { rev: pl.rev, op: pl.op, ni: pl.ni, niA: pl.niA, niN: pl.ni - pl.niA, int: pl.int, icx: pl.icx, din: pl.din, tax: pl.tax, cfo: pl.ni + pl.dep, revPrev: prev.rev, growth: prev.rev > 0 ? pl.rev / prev.rev - 1 : null, niM: m1.ni },
      hcash, scash, hv, myVal, divSub: d3, divMe, intY: m1.int * 12, lev, risk, riskKo: ['낮음', '보통', '높음'][risk], badSh, simple: { rev: pl.rev, ni: pl.ni, assets: assets + b.elim + elimLoan } }; };
  /* 조직도: 회사마다 직접 지분, 내가 실제로 가진 몫, 값, 대표, 위임 여부, 상태 */
  MM.grpOrg = function (G) { const { M, P } = G, node = (c, e) => { const f = c.fin[c.fin.length - 1], a = c.auto; return { c, own: own(c), eff: e, val: c.listed ? c.shares * c.listed.last : MM.bizValue(P, M, c), niM: f ? f.ni : 0, cash: c.cash, debt: c.debt, ceo: c.execs.CEO ? c.execs.CEO.name : c.hold ? (c.execs.CFO || c.execs.CIO || {}).name || '' : '', auto: c.hold ? !!(c.alloc && c.alloc.on) : !!(a && a.on), goal: c.hold ? (c.alloc ? c.alloc.strat : '') : a ? a.goal : '', h: MM.coHealth(c), mk: MM.bizMk(c.mk).ko, dpol: !!(c.dpol && c.dpol.on),
      kids: kids(P, c).map(s => node(s, e * own(s))), stakes: MM.grpStakes(P, c.id).map(x => ({ c: x.c, pct: x.i.sh / x.c.shares, val: (x.i.sh / x.c.shares) * (x.c.listed ? x.c.shares * x.c.listed.last : MM.bizValue(P, M, x.c)) })) }; };
    return mine(P).filter(c => !c.par).sort((a, b) => (b.hold || 0) - (a.hold || 0) || a.id - b.id).map(c => node(c, own(c))); };

  /* ═════════ 계열사 간 대여 ═════════ 빌려준 돈은 자산, 빌린 돈은 부채. 원금은 손익이 아니고 이자만 손익이다 */
  const loanRate = M => +(M.macro.r + 2).toFixed(2);
  MM.grpLoanRate = loanRate;
  MM.grpLend = function (G, fromId, toId, amt) { const { M, P } = G, f = myCo(G, fromId), t = myCo(G, toId), g = grp(P); amt = rnd(+amt); if (!f || !t || f === t) return no('회사를 찾을 수 없습니다.'); if (rootOf(P, f) !== rootOf(P, t)) return no('같은 그룹 안의 회사끼리만 빌려줄 수 있습니다.'); if (!(amt >= 1e6)) return no('100만 원 이상을 입력하세요.'); if (f.rehab && !f.rehab.ok) return no('회생 절차 중인 회사는 빌려줄 수 없습니다.'); if (amt > Math.max(0, f.cash)) return no(`${f.name}의 현금이 부족합니다.`);
    f.cash -= amt; f.lent = (f.lent || 0) + amt; t.cash += amt; t.owed = (t.owed || 0) + amt; const L = g.loans.find(x => x.from === f.id && x.to === t.id); if (L) { L.rate = +((L.rate * L.amt + loanRate(M) * amt) / (L.amt + amt)).toFixed(2); L.amt += amt; } else g.loans.push({ id: ++g.seq, from: f.id, to: t.id, amt, rate: loanRate(M), d: M.day });
    log(f, M.day, '', `${t.name}에 ${big(amt)}원 대여`); log(t, M.day, '', `${f.name}에서 ${big(amt)}원 차입`); glog(G, t, '대여', `${f.name} → ${t.name}`, amt, '회장'); return ok(`${MM.jo(f.name, '이', '가')} ${t.name}에 ${big(amt)}원을 빌려줬습니다 (연 ${loanRate(M)}%)`); };
  MM.grpRepay = function (G, loanId, amt) { const P = G.P, g = grp(P), L = g.loans.find(x => x.id === +loanId); if (!L) return no('대여금을 찾을 수 없습니다.'); const f = coOf(P, L.from), t = coOf(P, L.to); amt = Math.min(rnd(+amt) || L.amt, L.amt); if (!(amt > 0)) return no('금액을 입력하세요.'); if (amt > Math.max(0, t.cash)) return no(`${t.name}의 현금이 부족합니다.`);
    t.cash -= amt; t.owed -= amt; f.cash += amt; f.lent -= amt; L.amt -= amt; if (L.amt < 1) g.loans = g.loans.filter(x => x !== L); log(t, G.M.day, '', `${f.name}에 ${big(amt)}원 상환`); return ok(`${MM.jo(t.name, '이', '가')} ${f.name}에 ${big(amt)}원을 갚았습니다`); };
  MM.grpIcPay = function (G, c) { const P = G.P, g = P.grp; if (!g || !g.loans.length || !(c.owed > 0)) return 0; let s = 0; for (const L of g.loans) { if (L.to !== c.id) continue; const f = coOf(P, L.from), x = rnd((L.amt * L.rate) / 100 / 12); if (!f || f.dead || !(x > 0)) continue; f.oth = (f.oth || 0) + x; f.iciAcc = (f.iciAcc || 0) + x; s += x; } c.icxAcc = (c.icxAcc || 0) + s; return s; };
  /* 관계가 끊긴 대여금 정리: 빌린 회사가 사라지면 빌려준 쪽이 손실로 지우고, 그룹을 떠나면 은행 빚으로 바꿔 갚게 한다 */
  function loansSettle(G) { const P = G.P, g = P.grp; if (!g || !g.loans.length) return; for (const L of g.loans.slice()) { const f = coOf(P, L.from), t = coOf(P, L.to), fo = f && !f.dead && f.owner === 'me', to = t && !t.dead && t.owner === 'me'; if (fo && to && rootOf(P, f) === rootOf(P, t)) continue;
      if (!t || t.dead) { if (f && !f.dead) { f.lent -= L.amt; f.retained -= L.amt; log(f, G.M.day, 'bad', `${t ? t.name : '계열사'}에 빌려준 ${big(L.amt)}원을 돌려받지 못하게 됐습니다`); } }
      else { t.owed -= L.amt; t.debt += L.amt; if (f && !f.dead) { f.lent -= L.amt; f.cash += L.amt; } }
      g.loans = g.loans.filter(x => x !== L); } }

  /* ═════════ 자회사를 내 개인 소유로 ═════════ 모회사가 가진 자회사 주식을 내가 받고, 그 값만큼 내 모회사 주식을 없앤다(다른 주주의 몫은 그대로) */
  MM.grpOutCheck = function (G, sid) { const { M, P } = G, s = myCo(G, sid), p = s && s.par ? myCo(G, s.par) : null; if (!s || !p) return { err: '모회사 밑에 있는 회사만 떼어 낼 수 있습니다.' }; if (p.par) return { err: '손자회사는 먼저 그 모회사에서 정리하세요 — 꼭대기 회사 바로 아래 회사만 떼어 낼 수 있습니다.' }; if (p.listed || s.listed) return { err: '상장사가 끼어 있으면 떼어 낼 수 없습니다.' }; if ((s.lent || 0) > 0 || (s.owed || 0) > 0) return { err: '계열사 간 대여금을 먼저 정리하세요.' };
    if (mine(P).filter(c => !c.par && !c.hold && c.kind !== 'store').length >= 3) return { err: '직접 운영할 수 있는 회사는 3개까지입니다.' }; const v = own(s) * MM.bizValue(P, M, s), vp = MM.bizValue(P, M, p), n = vp > 0 ? Math.floor((p.shares * v) / vp) : 0; if (!(v > 0) || n >= p.own) return { err: '내 모회사 지분이 이 회사의 값에 못 미쳐 떼어 낼 수 없습니다.' };
    if (p.hold && p.debt > 0.3 * Math.max(0, MM.grpHold(P, M, p) - v)) return { err: '지주회사의 차입금이 남은 지분 값의 30%를 넘게 됩니다 — 먼저 갚으세요.' }; return { s, p, v, n }; };
  MM.grpOut = function (G, sid) { const ck = MM.grpOutCheck(G, sid); if (ck.err) return no(ck.err); const { s, p, n } = ck, b = s.basis || 0, fp = Math.min(Math.max(0, p.paidIn - 1), rnd((p.paidIn * n) / p.shares), b);
    p.invst = (p.invst || 0) - b; p.paidIn -= fp; p.retained -= b - fp; p.shares -= n; p.own -= n; s.par = 0; s.basis = 0; s.gw = 0; log(p, G.M.day, '', `${s.name} 지분을 주주에게 넘겼습니다 — 내 주식 ${n.toLocaleString(KO)}주 소각`); log(s, G.M.day, '', '내가 직접 보유합니다'); MM.grpSettle(G); glog(G, s, '분리', `${p.name}에서 떼어 내 개인 소유로`, ck.v, '회장');
    return ok(`${MM.jo(s.name, '을', '를')} ${p.name}에서 떼어 내 직접 보유합니다`); };

  /* ═════════ 사업부 매각 ═════════ 내 제품 하나와 그 설비를 같은 시장의 경쟁사에 넘긴다. 받은 돈은 회사 현금, 경쟁사는 그만큼 강해진다 */
  MM.maDivSellOffer = function (G, cid, pid) { const { M, P } = G, c = myCo(G, cid); if (!c || c.hold) return null; const ps = c.prods.filter(x => x.alive), p = ps.find(x => x.id === +pid); if (!p) return null; if (ps.length < 2) return { no: '마지막 제품은 사업부로 팔 수 없습니다 — 회사를 통째로 매각하세요.' }; const K = c.mkt; if (!K.npc.length) return { no: '넘겨받을 경쟁사가 없습니다.' };
    const tot = ps.reduce((s, x) => s + (x.rev || 0), 0), w = tot > 0 ? (p.rev || 0) / tot : 1 / ps.length, ev = Math.max(0, MM.bizValue(P, M, c) - MM.grpHold(P, M, c) - Math.max(0, c.cash) + c.debt), base = Math.max(1e7, (p.dev || 0) * 0.5, (p.rev || 0) * 12 * 0.4, ev * w), R = MM.rng(h32(M.seed, c.id, p.id, Math.floor(c.m / 3), 'divsell')), by = K.npc.slice().sort((a, b) => (b.share || 0) - (a.share || 0))[0];
    const capMove = Math.min(c.cap, Math.ceil((p.units || 0) * 1.15)), ppeMove = c.cap > 0 ? Math.min(c.ppe, rnd((c.ppe * capMove) / c.cap)) : 0; return { p, by: by.name, byId: by.id, price: rnd((base * (0.8 + 0.25 * R.u())) / 1e6) * 1e6, w, capMove, ppeMove }; };
  MM.maDivSell = function (G, cid, pid) { const { M, P } = G, c = myCo(G, cid), o = MM.maDivSellOffer(G, cid, pid); if (!c || !o) return no('제품을 찾을 수 없습니다.'); if (o.no) return no(o.no); const p = o.p, n = c.mkt.npc.find(x => x.id === o.byId);
    c.cash += o.price; c.ppe -= o.ppeMove; c.cap -= o.capMove; c.retained += o.price - o.ppeMove; p.alive = 0; p.end = M.day; p.sold = 1; if (n) { n.Q = Math.max(n.Q, (n.Q + p.Q) / 2); n.B = Math.min(100, n.B + 3); }
    log(c, M.day, 'gold', `「${p.name}」 사업을 ${o.by}에 ${big(o.price)}원에 매각 — 설비 장부가 ${big(o.ppeMove)}원`); (P.ma = P.ma || { seq: 0, dd: {}, tr: {}, war: null, hist: [] }).hist.push({ d: M.day, name: `${c.name} · ${p.name}`, how: `${o.by}에 사업부 매각`, pay: -o.price, f: 1, D: 0, S: 0 }); glog(G, c, '사업부 매각', `「${p.name}」 → ${o.by}`, o.price, '회장');
    return ok(`「${p.name}」 사업을 ${o.by}에 ${big(o.price)}원에 팔았습니다`, { fx: 1 }); };

  /* ═════════ 지주회사 지분 담보 대출 ═════════ 한도는 거느린 회사 값의 30%. 빚을 진 채 현금이 바닥나면 채권단이 거느린 회사를 판다 */
  MM.grpHoldLoan = function (G, id, amt) { const c = myCo(G, id); if (!c || !c.hold) return no('지주회사를 찾을 수 없습니다.'); c.hv = rnd(MM.grpHold(G.P, G.M, c)); const r = MM.bizLoan(G, c.id, amt); if (r.ok) glog(G, c, +amt > 0 ? '담보 대출' : '상환', `거느린 회사 값 ${big(c.hv)}원 기준`, Math.abs(+amt), '회장'); return r; };
  MM.grpSeize = function (G, H, out) { const { M, P } = G; let got = 0; const sold = [];
    for (const s of kids(P, H)) { got += rnd(0.7 * own(s) * MM.bizValue(P, M, s)); const all = []; walk(P, s, 1, 0, c => all.push(c)); for (const c of all) { c.dead = M.day; c.deadWhy = '매각'; sold.push(c.name); P.biz.closed.push({ name: c.name, owner: 'me', d: M.day, how: '채권단 매각', put: c.put, got: 0 }); } }
    for (const x of MM.grpStakes(P, H.id)) { got += rnd(0.7 * (x.i.sh / x.c.shares) * (x.c.listed ? x.c.shares * x.c.listed.last : MM.bizValue(P, M, x.c))); if (x.c.listed) x.c.pub += x.i.sh; else x.c.own += x.i.sh; x.c.inv = x.c.inv.filter(i => i !== x.i); }
    const left = Math.max(0, H.cash + got - H.debt), me = rnd(left * own(H)); if (me > 0) MM.bizPay(G, 'me', -me); H.dead = M.day; H.deadWhy = '현금 고갈'; P.biz.closed.push({ name: H.name, owner: 'me', d: M.day, how: '담보 처분', put: H.put, got: me + (H.got || 0) }); MM.grpSettle(G); if (MM.talSync) MM.talSync(G);
    const m = `[${H.name}] 빚을 갚지 못해 채권단이 거느린 회사를 처분했습니다 (${sold.join(', ') || '없음'}) — 빚을 갚고 남은 ${big(me)}원이 돌아왔습니다`; out.push({ t: 'bad', k: 'biz', bid: H.id, pause: 1, m }); glog(G, H, '담보 처분', sold.join(', '), me, '채권단'); };

  /* ═════════ 자동 배당 ═════════ 이익이 났다고 주는 것이 아니라 현금이 남을 때만 준다. 세금은 게임의 단순한 가상 세제(개인 수령 시 15.4%, 법인 간 0%) */
  MM.dpolOf = c => c.dpol || (c.dpol = { on: false, pay: 0.4, every: 3, minCash: 0, maxLev: 1.5, stop: 1, cut: 1, lock: 0 });
  MM.dpolSet = function (G, cid, patch) { const c = myCo(G, cid); if (!c) return no('회사를 찾을 수 없습니다.'); const d = MM.dpolOf(c); for (const k of ['on', 'stop', 'cut', 'lock']) if (patch[k] !== undefined) d[k] = patch[k] ? 1 : 0; if (patch.pay !== undefined && isFinite(+patch.pay)) d.pay = clamp(+patch.pay, 0, 1); if (patch.every !== undefined && [3, 6, 12].includes(+patch.every)) d.every = +patch.every; if (patch.minCash !== undefined && +patch.minCash >= 0) d.minCash = rnd(+patch.minCash); if (patch.maxLev !== undefined && isFinite(+patch.maxLev)) d.maxLev = clamp(+patch.maxLev, 0, 9); d.on = !!d.on; return ok(d.on ? `자동 배당을 켰습니다 — 이익의 ${pc(d.pay)}, ${d.every}개월마다` : '자동 배당을 껐습니다'); };
  function divAuto(G, c, out) { const d = c.dpol; if (!d || !d.on || c.m % d.every !== 0 || c.fin.length < d.every || (c.rehab && !c.rehab.ok)) return; const n = d.every, ni = sum(c, 'ni', n), din = sum(c, 'din', n), base = ni + din, cfo = base + sum(c, 'dep', n), eq = eqOf(c), opex = (sum(c, 'sal', 3) + sum(c, 'over', 3) + Math.max(0, -sum(c, 'ni', 3))) ; let why = '', amt = 0;
    if (base <= 0) why = d.stop ? '이익이 없어 배당을 쉬었습니다' : '이익이 없습니다';
    else if (eq > 0 && c.debt / eq > d.maxLev) why = `부채비율 ${pc(c.debt / eq)}가 한도 ${pc(d.maxLev)}를 넘어 쉬었습니다`;
    else { amt = base * d.pay; if (d.cut && cfo < base * 0.6) { amt *= 0.5; why = '현금흐름이 이익에 못 미쳐 절반으로 줄였습니다'; } const room = Math.min(c.retained, c.cash - Math.max(d.minCash, opex)); if (amt > room) { amt = room; why = why || '남겨 둘 현금을 지키느라 줄였습니다'; } if (amt < 1e6) { amt = 0; why = c.retained < 1e6 ? '쌓인 이익잉여금이 없어 배당할 수 없습니다(누적 손실)' : '남겨 둘 현금을 빼면 배당할 돈이 없습니다'; } }
    if (amt > 0) { const r = MM.bizDividend(G, c.id, Math.floor(amt)); if (!r.ok) { why = r.msg; amt = 0; } }
    glog(G, c, amt > 0 ? '자동 배당' : '배당 보류', amt > 0 ? `최근 ${n}개월 이익 ${big(base)}원의 ${pc(amt / base)}${why ? ' — ' + why : ''}` : why, amt, '배당 정책'); }

  /* ═════════ 승인 대기열 ═════════ 정한 금액을 넘는 일은 실행하지 않고 회장에게 올린다 */
  function ask(G, a, out) { const g = grp(G.P); if (g.appr.some(x => x.kind === a.kind && x.key === a.key && x.pid === a.pid && x.sid === a.sid)) return false; a.id = ++g.seq; a.d = G.M.day; g.appr.push(a); if (g.appr.length > 12) g.appr.shift(); out.push({ t: 'gold', k: 'biz', bid: a.cid, pause: g.stop.appr ? 1 : 0, m: `[승인 요청] ${a.by}: ${a.title} — ${big(a.X)}원` }); return true; }
  MM.grpApprove = function (G, id, yes) { const P = G.P, g = grp(P), a = g.appr.find(x => x.id === +id); if (!a) return no('요청을 찾을 수 없습니다.'); g.appr = g.appr.filter(x => x !== a); const c = myCo(G, a.cid); if (!yes) { glog(G, c, '승인 거절', a.title, a.X, '회장'); return ok('요청을 돌려보냈습니다'); } if (!c) return no('회사가 더는 없습니다.');
    let r; if (a.kind === 'inj') r = MM.bizInject(G, a.sid, a.X); else if (a.kind === 'div') { r = MM.maDivOffer(G, { key: a.key, pid: a.pid, buyer: a.cid, X: a.X }); if (r.ok && r.st === 'counter' && r.ask <= a.X * 1.15) r = MM.maDivOffer(G, { key: a.key, pid: a.pid, buyer: a.cid, X: r.ask }); }
    else { r = MM.maOffer(G, { key: a.key, buyer: a.cid, kind: 'ctrl', X: a.X }); if (r.ok && r.st === 'counter' && r.ask <= a.X * 1.15) r = MM.maOffer(G, { key: a.key, buyer: a.cid, kind: 'ctrl', X: r.ask }); }
    glog(G, c, r.ok && (a.kind === 'inj' || r.st === 'accept') ? '승인 집행' : '승인했으나 불발', `${a.title} → ${r.msg}`, a.X, '회장'); return r; };

  /* ═════════ CEO가 찾아오는 인수 ═════════ 권한을 받은 CEO만, 분기에 한 번, 한도 안에서. 기업 인수는 늘 승인을 받는다 */
  function ceoDeals(G, c, out) { const a = c.auto; if (!a || !a.on || !c.execs.CEO || c.m % 3 !== 0 || !(a.perm.divacq || a.perm.acq) || !(a.maxInv > 0) || (c.rehab && !c.rehab.ok)) return; const { M, P } = G, ceo = c.execs.CEO, skill = clamp((ceo.ab - 40) / 50, 0, 1), R = MM.rng(h32(M.seed, c.id, c.m, 'ceodeal')), room = Math.min(a.maxInv, Math.max(0, c.cash - a.minCash) * 0.6); if (room < 1e7) return;
    if (a.perm.divacq) { const L = MM.maDivList(G).filter(r => r.mkk === c.mk && !r.core).map(r => ({ r, X: rnd((r.val * (r.sick ? 0.8 : 1.15) * (1 - (c.fx ? c.fx.nego : 0)) * Math.exp(R.n() * 0.15 * (1 - skill))) / 1e6) * 1e6 })).filter(x => x.X <= room && x.X > 0 && (x.r.rev * 0.1) / x.X >= a.minRet).sort((x, y) => y.r.rev / y.X - x.r.rev / x.X)[0];
      if (L) { const title = `${L.r.co}의 「${L.r.name}」 사업 인수`, why = `매출 약 ${big(L.r.rev)}원 · 예상 수익률 ${pc((L.r.rev * 0.1) / L.X)}`; if (L.X >= a.approve) { ask(G, { kind: 'div', cid: c.id, key: L.r.key, pid: L.r.pid, X: L.X, title, why, by: `${c.name} CEO ${ceo.name}` }, out); return; }
        let r = MM.maDivOffer(G, { key: L.r.key, pid: L.r.pid, buyer: c.id, X: L.X }); if (r.ok && r.st === 'counter' && r.ask <= room && r.ask <= L.X * 1.15) r = MM.maDivOffer(G, { key: L.r.key, pid: L.r.pid, buyer: c.id, X: r.ask }); const done = r.ok && r.st === 'accept'; a.rep.push({ m: c.m, d: M.day, x: `${title} ${done ? '체결' : '제안 — 성사되지 않음'} (${why})` }); if (a.rep.length > 12) a.rep.shift(); glog(G, c, done ? '사업부 인수' : '인수 제안 불발', `${title} — ${why}`, L.X, `CEO ${ceo.name}`); if (done) out.push({ t: 'gold', k: 'biz', bid: c.id, m: `[${c.name}] CEO ${MM.jo(ceo.name, '이', '가')} ${title}를 마쳤습니다 — ${big(L.X)}원` }); return; } }
    if (a.perm.acq && MM.grpCanParent(P, c)) { const t = MM.maList(G).filter(r => r.t === 'co' && r.mkk === c.mk && !r.listed && r.val * r.fstake * (r.sick ? 0.8 : 1.3) <= room).sort((x, y) => (y.sick ? 1 : 0) - (x.sick ? 1 : 0) || y.rev - x.rev)[0];
      if (t) ask(G, { kind: 'acq', cid: c.id, key: t.key, X: rnd((t.val * (t.sick ? 0.8 : 1.3)) / 1e6) * 1e6, title: `${t.name} 인수 (${t.h.ko})`, why: `같은 시장 · 매출 약 ${big(t.rev)}원 · 회사 전체 값 기준 제안`, by: `${c.name} CEO ${ceo.name}` }, out); } }

  /* ═════════ 그룹 자본배분 ═════════ 지주회사의 재무·투자 책임자가 정한 전략과 한도 안에서 자회사 사이의 돈을 움직인다 */
  MM.ALLOC = { growth: { ko: 'GROWTH', d: '성장이 빠른 회사에 몰아준다. 배당은 적게 걷는다', pay: 0.2, up: 0 }, dividend: { ko: 'DIVIDEND', d: '배당을 많이 걷어 내 계좌까지 올린다', pay: 0.7, up: 0.7 }, innov: { ko: 'INNOVATION', d: '개발과 연구를 하는 회사에 댄다', pay: 0.2, up: 0 }, value: { ko: 'VALUE', d: '어려워진 회사를 싸게 살 기회를 찾는다(늘 승인 요청)', pay: 0.5, up: 0 }, defend: { ko: 'DEFENSIVE', d: '현금을 쌓고 그룹의 빚부터 갚는다', pay: 0.6, up: 0 }, bal: { ko: 'BALANCED', d: '성장 지원과 배당을 반반', pay: 0.4, up: 0.3 } };
  MM.allocOf = c => c.alloc || (c.alloc = { on: false, strat: 'bal', minCash: 5e8, maxPer: 20e8, approve: 30e8, last: {} });
  MM.allocSet = function (G, cid, patch) { const c = myCo(G, cid); if (!c || !c.hold) return no('지주회사를 찾을 수 없습니다.'); const a = MM.allocOf(c); if (patch.on && !(c.execs.CFO || c.execs.CIO)) return no('재무 책임자(CFO)나 투자 책임자(CIO)를 먼저 영입해야 맡길 수 있습니다.'); if (patch.on !== undefined) a.on = !!patch.on; if (patch.strat && MM.ALLOC[patch.strat]) a.strat = patch.strat; for (const k of ['minCash', 'maxPer', 'approve']) if (patch[k] !== undefined && isFinite(+patch[k]) && +patch[k] >= 0) a[k] = rnd(+patch[k]); return ok(a.on ? `그룹 자본배분을 맡겼습니다 — ${MM.ALLOC[a.strat].ko}` : '자본배분 설정을 바꿨습니다'); };
  function allocRun(G, H, out) { const a = H.alloc; if (!a || !a.on) return; const { M, P } = G, off = [H.execs.CFO, H.execs.CIO].filter(Boolean).sort((x, y) => y.ab - x.ab)[0]; if (!off) { a.on = false; out.push({ t: 'bad', k: 'biz', bid: H.id, pause: 1, m: `[${H.name}] 재무·투자 책임자 자리가 비어 자본배분 위임이 끝났습니다` }); return; }
    const S = MM.ALLOC[a.strat], capSig = [H.execs.CFO, H.execs.CIO].some(e => e && e.tid && MM.talSig(MM.talById(P, e.tid)) === 'cap'), skill = capSig ? 1 : clamp((off.ab - 40) / 50, 0, 1), R = MM.rng(h32(M.seed, H.id, H.m, 'alloc')), who = `${H.execs.CFO === off ? 'CFO' : 'CIO'} ${off.name}`, subs = kids(P, H), all = []; subs.forEach(s => walk(P, s, 1, 0, c => all.push(c)));
    const spend = c => (sum(c, 'sal', 3) + sum(c, 'over', 3) + sum(c, 'mktg', 3) + sum(c, 'rd', 3)) / 3, burnOf = c => (c.fin.length >= 3 ? -(sum(c, 'ni', 3) + sum(c, 'dep', 3)) / 3 : 0), free = () => Math.max(0, H.cash - a.minCash - 6 * spend(H));
    const give = (s, amt, why) => { amt = rnd(Math.min(amt, a.maxPer, free()) / 1e6) * 1e6; if (amt < 1e7 || s.listed) return false; if (amt >= a.approve) return ask(G, { kind: 'inj', cid: H.id, sid: s.id, X: amt, title: `${s.name}에 ${big(amt)}원 출자`, why, by: `${H.name} ${who}` }, out); const r = MM.bizInject(G, s.id, amt); if (r.ok) { a.last[s.id] = H.m; glog(G, s, '출자', why, amt, who); out.push({ t: '', k: 'biz', bid: H.id, m: `[${H.name}] ${who}: ${s.name}에 ${big(amt)}원 출자 — ${why}` }); } return r.ok; };
    /* 1) 배당 정책: 전략이 정한 배당성향을 자회사에 건다(회장이 직접 잠근 회사는 건드리지 않는다) */
    for (const c of all) { const d = MM.dpolOf(c); if (d.lock || (d.on && d.pay === S.pay)) continue; d.on = true; d.pay = S.pay; d.every = 3; glog(G, c, '배당 정책', `${S.ko} 전략 — 이익의 ${pc(S.pay)}를 분기마다`, 0, who); }
    { const d = MM.dpolOf(H); if (!d.lock && (d.on !== S.up > 0 || (S.up > 0 && d.pay !== S.up))) { d.on = S.up > 0; d.pay = S.up || d.pay; d.every = 3; d.minCash = Math.max(d.minCash, a.minCash); glog(G, H, '배당 정책', S.up > 0 ? `받은 배당의 ${pc(S.up)}를 내 계좌로` : '지주회사 배당 중단 — 재투자', 0, who); } }
    /* 2) 구조: 현금이 넉 달 치 아래로 떨어진 자회사. 방어·가치 전략은 회생 절차 중인 회사에 더 넣지 않는다 */
    for (const s of subs) { const b = burnOf(s); if (!(b > 0) || s.cash > b * 4) continue; if ((a.strat === 'defend' || a.strat === 'value') && s.rehab && !s.rehab.ok) { if (a.last['x' + s.id] !== H.m - (H.m % 3)) { a.last['x' + s.id] = H.m - (H.m % 3); glog(G, s, '지원 보류', '회생 절차 중 — 더 넣지 않고 매각·정리를 검토하라고 권고', 0, who); } continue; } if (give(s, b * 6 * (1 + (R.u() - 0.5) * 0.6 * (1 - skill)), `현금이 ${(Math.max(0, s.cash) / b).toFixed(1)}개월 치 — 여섯 달 운영비`)) return; }
    if (H.m % 3 !== 0) return; const ex = free(); if (ex < 5e8) return;
    /* 3) 남는 돈: 전략에 따라 */
    const pick = (score) => { const L = subs.filter(s => !s.listed && !(s.rehab && !s.rehab.ok) && (a.last[s.id] == null || H.m - a.last[s.id] >= 6)).map(s => ({ s, v: score(s) })).filter(x => x.v > 0).sort((x, y) => y.v - x.v); return L.length ? (L.length > 1 && R.chance(0.35 * (1 - skill)) ? L[1] : L[0]).s : null; };   // 역량이 낮으면 차선을 고르기도 한다
    const gr = s => { const r6 = sum(s, 'rev', 6), p6 = sum(s, 'rev', 6, 6); return p6 > 0 ? r6 / p6 - 1 : s.dev ? 0.3 : 0; };
    if (a.strat === 'growth' || a.strat === 'bal') { const s = pick(s => (s.lost > 0.02 || (s.dev && s.dev.st === 'run' && s.cash < s.dev.budget * 8) ? 1 : 0) * (0.2 + Math.max(0, gr(s)))); if (s) return void give(s, ex * (a.strat === 'bal' ? 0.25 : 0.5), s.lost > 0.02 ? `수요를 ${pc(s.lost)} 놓치고 있음 — 설비 자금` : '개발 자금이 여덟 달 치 아래'); }
    if (a.strat === 'innov') { const s = pick(s => ((s.lab && s.lab.lv ? 1 : 0) + (s.dev ? 0.6 : 0)) * (s.cash < 12 * (spend(s) + 1) ? 1 : 0)); if (s) return void give(s, ex * 0.5, s.lab && s.lab.lv ? '연구시설을 가진 회사 — 연구·개발 자금' : '개발 중인 회사 — 개발 자금'); }
    if (a.strat === 'defend') { if (H.debt > 0) { const x = Math.min(H.debt, ex * 0.6); if (MM.bizLoan(G, H.id, -x).ok) { glog(G, H, '상환', '지주회사 차입금 상환', x, who); return; } } const s = subs.filter(s => s.debt > 0 && !s.listed).sort((x, y) => y.debt / Math.max(1, eqOf(y)) - x.debt / Math.max(1, eqOf(x)))[0]; if (s) { const x = Math.min(s.debt, ex * 0.5, a.maxPer); if (x >= 1e7 && x < a.approve && MM.bizInject(G, s.id, x).ok) { MM.bizLoan(G, s.id, -Math.min(s.debt, x)); a.last[s.id] = H.m; glog(G, s, '출자·상환', `부채비율 ${pc(s.debt / Math.max(1, eqOf(s)))} — 출자해 은행 빚을 갚음`, x, who); } } return; }
    if (a.strat === 'value' && !grp(P).appr.some(x => x.kind === 'acq' && x.cid === H.id)) { const t = MM.maList(G).filter(r => r.t === 'co' && !r.listed && r.sick && r.val * r.fstake * 0.8 <= Math.min(ex, a.maxPer)).sort((x, y) => y.rev - x.rev)[0]; if (t) ask(G, { kind: 'acq', cid: H.id, key: t.key, X: rnd((t.val * 0.8) / 1e6) * 1e6, title: `${t.name} 인수 (${t.h.ko})`, why: `어려워진 회사 — 매출 약 ${big(t.rev)}원, 회사 전체 값의 80% 제안`, by: `${H.name} ${who}` }, out); } }

  /* ═════════ 한꺼번에 맡기기 ═════════ CEO가 없는 회사는 시장에서 찾아 영입하고, 모든 회사의 일상 경영을 맡긴다 */
  MM.grpAutoAll = function (G, o) { const P = G.P, res = { on: 0, hired: [], fail: [] }; o = o || {};
    for (const c of mine(P)) { if (MM.coNoProd(c)) continue; if (!c.execs.CEO && o.hire !== false) { const t = hireCeo(G, c); if (t) res.hired.push(`${c.name}: ${t.name}`); }
      if (!c.execs.CEO) { res.fail.push(c.name); continue; } const r = MM.autoSet(G, c.id, Object.assign({ on: true }, o.goal ? { goal: o.goal } : {})); if (r.ok) res.on++; }
    return ok(`${res.on}개 회사의 일상 경영을 맡겼습니다${res.hired.length ? ` · 새로 영입한 CEO ${res.hired.length}명` : ''}${res.fail.length ? ` · CEO를 구하지 못한 회사: ${res.fail.join(', ')}` : ''}`, res); };
  /* 맡겨 둔 회사의 CEO가 떠나면 후임을 찾아 위임을 이어 간다(회장실에서 끌 수 있다). 한 달에 한 번 시도한다 */
  function hireCeo(G, c) { const L = MM.talents(G.P).filter(t => !t.emp && !t.gone && !t.self && MM.TAL_FIELDS[t.field].roles.includes('CEO')).sort((x, y) => MM.talRole(y, 'CEO') - MM.talRole(x, 'CEO')).slice(0, 4); for (const t of L) { const r = MM.talOffer(G, c.id, t.id, { role: 'CEO', sal: MM.talWant(t) * 1.15, term: 3, auto: 1, power: 1 }); if (r.ok) return t; } return null; }
  function refill(G, c, out) { const a = c.auto, g = grp(G.P); if (!a || !a.keep || a.on || c.hold || g.refill === 0) return; const t = c.execs.CEO ? null : hireCeo(G, c); if (!c.execs.CEO) { if (c.m % 3 === 0) out.push({ t: 'bad', k: 'biz', bid: c.id, m: `[${c.name}] 후임 CEO를 아직 구하지 못했습니다 — 직접 경영 중` }); return; }
    a.on = true; glog(G, c, '후임 CEO', t ? `${t.name} 영입 — 위임을 이어 갑니다` : '새 CEO에게 위임을 이어 갑니다', 0, '비서실'); out.push({ t: 'ok', k: 'biz', bid: c.id, m: `[${c.name}] 후임 CEO ${c.execs.CEO.name} — 일상 경영 위임을 이어 갑니다` }); }
  /* 경영 결정 카드를 얼마나 올릴지: all 모두 · key 긴급·전략만 · auto 전부 기본 대응 */
  MM.grpPolAll = function (G, pol) { const P = G.P; if (!['all', 'key', 'auto'].includes(pol)) return no('보고 수준을 고르세요.'); grp(P).pol = pol; for (const c of mine(P)) c.bpol = pol; return ok(pol === 'all' ? '모든 결정을 회장에게 올립니다' : pol === 'key' ? '긴급·전략 결정만 회장에게 올립니다' : '모든 결정을 기본 대응으로 처리합니다'); };

  /* ═════════ 회장 비서실 보고 ═════════ 달·분기·해마다 그룹에 일어난 일을 모아 둔다. 지난 보고와 나란히 볼 수 있다 */
  const CAT = [['prod', /출시/], ['res', /연구 완료|특허/], ['ppl', /영입|퇴사|합류|이탈|떠나/], ['deal', /인수|매각|합병|분사|합작|편입/], ['risk', /현금이 마이너스|회생|부도|담보/]];
  function report(G, per, days) { const { M, P } = G, g = grp(P), d0 = M.day - days, my = mine(P), w = MM.wealth(P, M), it = { prod: [], res: [], ppl: [], deal: [], risk: [], inv: [], auto: [], rival: [], share: [], next: [] }, inP = d => d > d0 && d <= M.day; let rev = 0, ni = 0;
    for (const c of my) { for (const f of c.fin) if (inP(f.d)) { rev += f.rev; ni += f.ni; } for (const l of c.log) { if (!inP(l.d)) continue; const k = CAT.find(x => x[1].test(l.m)); if (k && !/^CEO /.test(l.m)) it[k[0]].push(`${c.name}: ${l.m}`); }
      const fs = c.fin.filter(f => inP(f.d)); if (fs.length >= 2 && !c.hold) { const a = fs[0].share, b = fs[fs.length - 1].share; if (Math.abs(b - a) >= 0.005) it.share.push(`${c.name} ${pc(a, 1)} → ${pc(b, 1)}`); }
      if (c.auto && c.auto.on) for (const r of c.auto.rep) if (inP(r.d || 0)) it.auto.push(`${c.name} CEO: ${r.x}`); const h = MM.coHealth(c); if (h.k >= 3) it.risk.push(`${c.name}: ${h.ko} — 현금 ${big(c.cash)}원`); }
    for (const l of g.log) if (inP(l.d)) (/(배당|정책)/.test(l.k) ? it.auto : it.inv).push(`${l.who ? l.who + ' — ' : ''}${l.name ? l.name + ' ' : ''}${l.k}${l.amt ? ' ' + big(l.amt) + '원' : ''}${l.x ? ' (' + l.x + ')' : ''}`);
    for (const h of (P.ma && P.ma.hist) || []) if (inP(h.d)) it.deal.push(`${h.name} — ${h.how} ${big(Math.abs(h.pay))}원`);
    for (const x of P.biz.closed) if (inP(x.d) && (x.owner || 'me') === 'me') it.deal.push(`${x.name} — ${x.how}`);
    for (const x of (MM.world(P).chron || [])) if (inP(x.d) && x.w !== 'me' && x.t === 'gold') { const r = M.rivals.find(v => v.k === x.w); it.rival.push(`${r ? r.ko : ''}: ${x.m}`); }
    const H = holdOf(P); if (H && H.alloc && H.alloc.on) it.next.push(`그룹 자본배분: ${MM.ALLOC[H.alloc.strat].ko}`); const gs = {}; for (const c of my) if (c.auto && c.auto.on) gs[c.auto.goal] = (gs[c.auto.goal] || 0) + 1; for (const k in gs) it.next.push(`${MM.AUTO_GOALS[k] ? MM.AUTO_GOALS[k].ko : k} ${gs[k]}곳`); const man = my.filter(c => !c.hold && !(c.auto && c.auto.on)).length; if (man) it.next.push(`직접 경영 ${man}곳`); if (g.appr.length) it.next.push(`승인 대기 ${g.appr.length}건`);
    for (const k in it) { const u = [...new Set(it[k])]; it[k] = u.slice(-(k === 'auto' ? 8 : 5)); }
    const divMe = P.incomeLog.filter(x => inP(x.d) && x.sym === 'CASH' && / 배당$/.test(x.kind || '')).reduce((s, x) => s + x.net, 0);
    g.reps.push({ d: M.day, per, nw: rnd(w.total), gv: rnd(w.biz), rev: rnd(rev), ni: rnd(ni), divMe: rnd(divMe), n: my.length, it }); const keep = { M: 12, Q: 8, Y: 10 }; for (const p in keep) { const L = g.reps.filter(r => r.per === p); if (L.length > keep[p]) g.reps.splice(g.reps.indexOf(L[0]), 1); } }

  /* ═════════ 뛰어난 임원이 가져오는 기회 ═════════ 역량이 아주 높거나 고유 특성을 가진 사람만 찾아낸다. 지금 회사 상태에서 나오고, 성공이 보장되지 않는다 */
  const star = (P, c, roles, sig, score) => { let b = null; for (const r of roles) { const e = c.execs[r], t = e && e.tid ? MM.talById(P, e.tid) : null; if (!t) continue; const s = score(t), hit = MM.talSig(t) === sig; if ((hit || s >= 80) && (!b || s + (hit ? 20 : 0) > b.v)) b = { t, role: r, s, hit, v: s + (hit ? 20 : 0) }; } return b; };
  const credit = (G, t, x) => { t.hist.push({ d: G.M.day, x }); if (t.hist.length > 40) t.hist.shift(); };
  MM.GEN_CARDS = {
    gproc: { cd: 30, urg: '전략', on: (G, c, x) => { if (MM.coNoProd(c) || !c.st.launched || (c.proc || 0) >= 0.1 || !x.f || x.f.rev < 1e8) return null; const w = star(G.P, c, ['COO', 'CEO'], 'cost', t => (t.st.org + t.st.exec) / 2); if (!w || !x.R.chance(w.hit ? 0.1 : 0.04)) return null; return { tid: w.t.id, role: w.role, cost: rnd(Math.max(5e7, sum(c, 'cogs', 12) * 0.08) / 1e6) * 1e6, p: +clamp(0.35 + 0.45 * clamp((w.s - 40) / 50, 0, 1) + (w.hit ? 0.15 : 0), 0.3, 0.92).toFixed(2) }; },
      title: (c, x, s, G) => `${MM.talById(G.P, s.tid).name}의 제안 — 생산 공정을 뜯어고치자`, body: (c, x, s, G) => { const t = MM.talById(G.P, s.tid); return `${MM.BIZ_ROLES[s.role].ko} ${MM.jo(t.name, '이', '가')} 지금 공정에서 줄일 수 있는 낭비를 찾아냈다고 합니다. ${big(s.cost)}원을 들여 라인을 바꾸면 제조원가가 5% 내려갑니다. 다만 바꾸는 동안 문제가 생기면 돈만 쓰고 끝납니다 — ${t.name}의 판단으로는 성공 가능성 ${pc(s.p)}.`; },
      o: [['추진한다', (c, x, s) => `${big(s.cost)}원 — 성공하면 제조원가 −5%가 계속 간다 (가능성 ${pc(s.p)})`, (G, c, x, s) => { const t = MM.talById(G.P, s.tid); c.oneoff = (c.oneoff || 0) + s.cost; if (x.R.chance(s.p)) { c.proc = +((c.proc || 0) + 0.05).toFixed(2); if (t) { credit(G, t, `${c.name} 공정 개선 성공 — 제조원가 −5%`); t.sat = clamp(t.sat + 6, 0, 100); } return `공정 개선 성공 — 제조원가가 5% 내려갔습니다 (누적 −${pc(c.proc)})`; } if (t) credit(G, t, `${c.name} 공정 개선 실패`); return '라인을 바꾸는 과정에서 문제가 터져 원래대로 되돌렸습니다 — 비용만 들었습니다'; }, (c, x, s) => (c.cash < s.cost ? '법인 현금이 부족합니다' : '')],
        ['이번에는 넘긴다', () => '돈을 쓰지 않는다', () => '제안을 보류했습니다']], def: (c, x, s) => (s.p >= 0.6 && c.cash > s.cost * 5 ? 0 : 1) },
    gvar: { cd: 36, urg: '전략', on: (G, c, x) => { if (MM.coNoProd(c) || !x.tp || x.ps.length >= 3 || x.tp.rev < 5e7) return null; const w = star(G.P, c, ['CTO', 'CEO'], MM.talSig(c.execs.CTO && c.execs.CTO.tid ? MM.talById(G.P, c.execs.CTO.tid) : null) === 'tech' ? 'tech' : 'vis', t => (t.st.plan + t.st.cre) / 2); if (!w || !x.R.chance(w.hit ? 0.09 : 0.035)) return null; return { tid: w.t.id, role: w.role, pid: x.tp.id, cost: rnd((x.mk.devBase * (c.mkt.pref / x.mk.pref) * 0.3) / 1e6) * 1e6, p: +clamp(0.35 + 0.4 * clamp((w.s - 40) / 50, 0, 1) + (w.hit ? 0.15 : 0), 0.3, 0.9).toFixed(2) }; },
      title: (c, x, s, G) => `${MM.talById(G.P, s.tid).name}의 제안 — 「${(c.prods.find(p => p.id === s.pid) || {}).name}」을 다른 고객에게`, body: (c, x, s, G) => { const t = MM.talById(G.P, s.tid), p = c.prods.find(v => v.id === s.pid); return `${MM.BIZ_ROLES[s.role].ko} ${MM.jo(t.name, '이', '가')} 「${p.name}」을 조금 손봐 지금까지 팔지 못한 고객층에 내놓자고 합니다. 처음부터 개발하는 값의 30%인 ${big(s.cost)}원이면 됩니다. 통하면 제품이 하나 더 생기고, 안 통하면 돈만 씁니다 — 성공 가능성 ${pc(s.p)}.`; },
      o: [['내놓는다', (c, x, s) => `${big(s.cost)}원 — 성공하면 파생 제품 출시 (가능성 ${pc(s.p)})`, (G, c, x, s) => { const t = MM.talById(G.P, s.tid), p = c.prods.find(v => v.id === s.pid); c.oneoff = (c.oneoff || 0) + s.cost; if (!p || !p.alive) return '그사이 제품이 정리돼 없던 일이 됐습니다'; if (!x.R.chance(s.p)) { if (t) credit(G, t, `${c.name} 파생 제품 시도 실패`); return '새 고객층의 반응이 없었습니다 — 비용만 들었습니다'; }
          const np = Object.assign({}, p, { id: ++c.pseq, name: p.name + ' 플러스', Q: +(p.Q + 1.5).toFixed(1), reach: +(p.reach * 0.45).toFixed(3), cum: 0, age: 0, units: 0, rev: 0, cost: 0, share: 0, hist: [], d: G.M.day, by: s.tid }); delete np.acq; delete np._cr; c.prods.push(np); if (t) t.sat = clamp(t.sat + 6, 0, 100); return `「${np.name}」 출시 — 기존 제품의 설계로 새 고객층을 엽니다`; }, (c, x, s) => (c.cash < s.cost ? '법인 현금이 부족합니다' : '')],
        ['이번에는 넘긴다', () => '돈을 쓰지 않는다', () => '제안을 보류했습니다']], def: (c, x, s) => (s.p >= 0.6 && c.cash > s.cost * 5 ? 0 : 1) }
  };

  /* ═════════ 임원 성과 평가 ═════════ 회사 실적을 통째로 그 사람의 공으로 돌리지 않는다 — 맡은 날의 상태와 그동안의 시장 변화를 함께 보여 준다 */
  const gradeAb = ab => { let g = MM.TAL_GRADES[0]; for (const x of MM.TAL_GRADES) if (ab >= x[2]) g = x; return g; };
  MM.grpExecs = function (G) { const { M, P } = G, g = grp(P), rows = [];
    for (const c of mine(P)) for (const role in c.execs) { const e = c.execs[role]; if (!e) continue; const t = e.tid ? MM.talById(P, e.tid) : null, b = e.b0, n = c.fin.length, f = c.fin[n - 1], em = t && t.emp, since = b ? b.d : M.day, inT = d => d >= since;
      const works = t ? t.works.filter(w => w.cid === c.id && inT(w.d)) : [], notes = t ? t.hist.filter(h => inT(h.d)) : [], alloc = c.hold ? g.log.filter(l => l.who && l.who.indexOf(e.name) >= 0 && inT(l.d)) : [];
      rows.push({ c, role, roleKo: MM.BIZ_ROLES[role].ko, name: e.name, tid: e.tid || 0, self: !!e.self, grade: (t ? MM.talGrade(t) : gradeAb(e.ab))[0], sig: t ? MM.talSig(t) : null, ten: em ? c.m - em.m0 : b ? c.m - b.m : 0, paid: e.paid || 0, sal: e.sal, term: em ? em.term - c.m : null, eq: t ? c.inv.filter(i => i.tid === t.id).reduce((s, i) => s + i.sh, 0) / c.shares : 0, opt: !!(em && em.opt), bonus: em ? em.bonus || 0 : 0, auto: !!(em && em.auto), sat: t ? t.sat : null, loy: t ? t.loy : null, ab: e.ab, ab0: b ? b.ab : e.ab, ind: t && !c.hold ? MM.talInd(t, c.mk) : null, late: b ? b.late : 0,
        rec: b && !c.hold ? { d: b.d, rev0: b.rev, rev1: sum(c, 'rev', 12), ni0: b.ni, ni1: sum(c, 'ni', 12), sh0: b.share, sh1: f ? f.share : 0, val0: b.val, val1: MM.bizValue(P, M, c), mkt: b.size > 0 ? c.mkt.size / b.size - 1 : null, n0: b.n } : null,
        decs: role === 'CEO' && c.auto ? c.auto.rep.filter(r => inT(r.d || 0)).slice(-3).map(r => r.x) : alloc.filter(l => /출자|상환|담보/.test(l.k)).slice(-3).map(l => `${l.name} ${l.k} ${big(l.amt)}원 — ${l.x}`),
        wins: works.filter(w => w.q >= 0).map(w => `「${w.name}」 출시 품질 +${w.q}`).concat(notes.filter(h => /성공|특허|스톡옵션/.test(h.x)).map(h => h.x)).slice(-4), fails: works.filter(w => w.q < 0).map(w => `「${w.name}」 출시 품질 ${w.q}`).concat(notes.filter(h => /실패/.test(h.x)).map(h => h.x)).slice(-4),
        cfo: c.hold && alloc.length ? { inj: alloc.filter(l => /출자/.test(l.k)).reduce((s, l) => s + l.amt, 0), nInj: alloc.filter(l => /^출자/.test(l.k)).length, repay: alloc.filter(l => /상환/.test(l.k)).reduce((s, l) => s + l.amt, 0), hold: alloc.filter(l => l.k === '지원 보류').length, divIn: c.divIn || 0, debt: MM.grpCons(G, c.id).bs.debt } : null, fx: role === 'CEO' ? c.fx : null }); }
    return rows; };

  /* ═════════ 감사 ═════════ */
  MM.grpAudit = function (G) { const P = G.P, e = [], g = P.grp;
    for (const r of mine(P).filter(c => !c.par)) { const k = cons(P, r), gap = k.cash + k.ppe + k.gw + k.inv + k.lent - k.debt - k.owed - k.attr - k.nci; if (Math.abs(gap) > 4 * k.n) e.push(`${r.name}: 연결 재무상태표 불일치 ${rnd(gap)}`); if (Math.abs(k.lent - k.owed) > 2) e.push(`${r.name}: 그룹 안 대여금과 차입금이 다름 ${rnd(k.lent - k.owed)}`); if (k.inv < -2) e.push(`${r.name}: 지분 원가 음수`); }
    for (const c of cos(P)) { if (c.dead) continue; const l = g ? g.loans.reduce((s, L) => s + (L.from === c.id ? L.amt : 0), 0) : 0, o = g ? g.loans.reduce((s, L) => s + (L.to === c.id ? L.amt : 0), 0) : 0; if (Math.abs((c.lent || 0) - l) > 2 || Math.abs((c.owed || 0) - o) > 2) e.push(`${c.name}: 대여금 장부와 대여 기록이 다름`); if (c.dpol && c.dpol.on && c.owner !== 'me') e.push(`${c.name}: 남의 회사에 배당 정책`); }
    return e; };

  /* ═════════ 하루 진행 ═════════ */
  const adv0 = MM.advance;
  MM.advance = function (G) { const { M, P } = G, ms = {}; cos(P).forEach(c => (ms[c.id] = c.m)); const res = adv0(G), my = mine(P); if (!my.length && !P.grp) return res; const out = [], g = grp(P), k = M.day - P.startDay;
    loansSettle(G);
    for (const c of cos(P)) { if (c.dead || c.owner !== 'me' || ms[c.id] === undefined || c.m === ms[c.id]) continue; divAuto(G, c, out); if (c.hold) allocRun(G, c, out); else { refill(G, c, out); ceoDeals(G, c, out); } }
    if (g.appr.length) g.appr = g.appr.filter(a => M.day - a.d <= 63 && myCo(G, a.cid));
    if (k > 0 && k % 21 === 0 && (my.length >= 2 || holdOf(P))) { report(G, 'M', 21); if (k % 63 === 0) { report(G, 'Q', 63); out.push({ t: '', k: 'biz', m: '회장 비서실 분기 보고가 올라왔습니다 — BUSINESS › 회장실' }); } if (k % 252 === 0) report(G, 'Y', 252); }
    if (out.length) { res.out.push(...out); P.alerts = P.alerts.concat(out.map(e => ({ d: M.day, t: e.t, m: e.m, bid: e.bid || null }))).slice(-40); if (out.some(e => e.pause)) res.pause = true; }
    return res; };
})(typeof window !== 'undefined' ? window : globalThis);
