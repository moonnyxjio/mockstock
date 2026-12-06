/* MARKET MASTERS — PERSONAL TAX ENGINE (개인 세제) · 설계 문서: docs/personal-tax-design.md · 인터페이스: docs/TAX_RISK_API.md
   현실의 특정 국가 세법이 아니라 이 세계의 가상 세제다. 원칙
   - 관찰만 한다: 다른 엔진의 코드와 난수 순서를 바꾸지 않는다. 각 엔진이 이미 남기는 기록(P.trades · P.incomeLog · P.re.led/sold · P.sb 브랜드 이력 · P.biz.closed · P.priv.done …)을
     커서로 읽어 소득을 분류한다. 기록이 없는 처분(LIFE 소장품·주택, 구 지주 자회사, 대학 기부)만 MM 함수를 감싼다.
   - 실현만 과세한다: 평가이익(미실현)은 세금이 없다. 법인 안의 이익은 법인세(js/biz.js 22%)만 내고, 개인에게 넘어올 때(배당·지분 처분) 개인세가 붙는다.
   - 이미 뗀 세금은 다시 떼지 않는다: 배당·이자 15.4% 원천징수는 그것으로 끝난다(분리과세). 증권거래세는 양도차익의 필요경비다.
   - 기존 저장은 그대로다: P.tax가 없으면 아무 일도 하지 않는다. 켜는 날부터의 소득만 과세하고, 켜는 날의 평가이익은 면제 한도(gf)로 남긴다.
   - 세금 납부는 MM.flow(개인 투자 계좌 출금)로 한다 — 장부 불변식과 기준가(운용 수익률)를 건드리지 않는다.
   세무 고문(INNER CIRCLE)은 이 파일의 조회 함수(MM.taxForecast · taxReport · taxFunding · taxCompare · taxCalendar · taxStrategies)를 쓴다. 고문을 고용했다고 세금이 줄지는 않는다. */
(function (root) {
  'use strict';
  const MM = root.MM, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), rnd = Math.round, sum = a => a.reduce((s, x) => s + x.amt, 0);
  const ok = (msg, x) => Object.assign({ ok: true, msg }, x || {}), no = msg => ({ ok: false, msg });
  const big = v => { const a = Math.abs(v), s = v < 0 ? '-' : ''; return a >= 1e12 ? s + (a / 1e12).toFixed(2) + '조' : a >= 1e8 ? s + (a / 1e8).toFixed(a >= 1e10 ? 0 : 1) + '억' : s + rnd(a / 1e4).toLocaleString('ko-KR') + '만'; };

  /* ═════════ 세제 값 ═════════ 금액 기준은 모두 켠 날 = 1인 물가 지수(T.cpi)에 연동한다 — 30년 뒤에 공제가 사라지지 않게.
     comp 종합소득(근로·사업·임대·기타) 누진 구간 [상한, 세율] · cap 양도소득(금융투자·지분·부동산) 구간 · fin 금융소득 분리과세율(기존 원천징수와 같다)
     k 난이도별 세율 배수(공제 금액은 그대로) — 쉬운 난이도는 낮게, REALISM은 높게. SANDBOX와 캠페인은 기본으로 꺼져 있다 */
  MM.PTAX = {
    on: true, YEAR: 252, MON: 21, DUE: 42,
    base: 2400e4, capBase: 5000e4, itemFree: 1e8,
    comp: [[1e8, 0.08], [5e8, 0.16], [30e8, 0.24], [100e8, 0.30], [Infinity, 0.35]],
    cap: [[30e8, 0.20], [Infinity, 0.25]],
    fin: 0.154, corp: 0.22, wageWh: 0.08, donCap: 0.3, cfYears: 5, late0: 0.03, lateM: 0.012, lateCap: 0.5, reCost: 0.04, homeCost: 0.035,
    k: { casual: 0.6, tycoon: 0.6, normal: 1, genius: 1, wall: 1, hard: 1, realism: 1.2, sandbox: 1 }
  };
  const X = MM.PTAX;
  /* 8.6.32 확장 자리: scans = 관찰할 때 함께 도는 원가 추적(소수 지분 …), hooks = 달 · 정산 · 체납 시점에 부르는 함수. js/ptax2.js가 쓴다 */
  X.scans = []; X.hooks = { day: [], month: [], settle: [], late: [] }; X.wageRe = /(보수|성과급|급여|수당|자문료|강연료)$/;
  X.where = ' → 메뉴 TAX & SECURITY › 세금';
  const st = G => (G && G.P && G.P.tax) || null, on = G => { const T = st(G); return !!(T && T.on); };
  MM.taxState = st; MM.taxOn = on;
  const newY = () => ({ wage: 0, biz: 0, rent: 0, other: 0, fin: 0, eq: 0, re: 0, fg: 0, fw: 0, fu: 0, don: 0, wh: 0, ex: 0 });
  const led = (T, d, kind, amt, m) => { T.led.push({ d, kind, amt: rnd(amt), m: m || '' }); if (T.led.length > 80) T.led.shift(); };

  /* ═════════ 사건 기록 P.prev ═════════ 개인 세제 · 위험 엔진이 쓰고 메신저·대사 엔진은 읽기만 한다. P.icev(docs/IC_EVENTS.md)와 같은 모양이라 그대로 합쳐 읽을 수 있다. 문장은 넣지 않는다.
     who: { src, key, name, role, pid } — pid는 HUMAN FACTOR의 공통 인물 ID 자리(지금은 null) */
  MM.PR_EV_KINDS = ['tax.on', 'tax.bill', 'tax.refund', 'tax.paid', 'tax.late', 'tax.clear', 'risk.on', 'risk.sign', 'risk.averted', 'risk.hit', 'risk.respond', 'risk.resolved', 'risk.offer', 'risk.offer.end', 'risk.prot'];
  MM.prEvent = function (G, kind, who, data) { const P = G.P, L = P.prev || (P.prev = { seq: 0, list: [] }); const e = { id: ++L.seq, d: G.M.day, kind, who: who || null, data: data || {} }; L.list.push(e); if (L.list.length > 300) L.list.shift(); return e; };
  MM.prEvents = (G, since) => ((G.P.prev && G.P.prev.list) || []).filter(e => e.id > (since || 0));

  /* ═════════ 커서 ═════════ 날짜(d)가 있는 기록 배열에서 아직 읽지 않은 항목만 돌려준다. 같은 날 항목은 개수로 구분한다 */
  function scan(arr, cur) { const out = []; if (!arr || !arr.length) return out; let n = 0, md = cur.d; for (const e of arr) { if (e.d > cur.d) { out.push(e); if (e.d > md) md = e.d; } else if (e.d === cur.d && ++n > cur.n) out.push(e); }
    if (out.length) { cur.n = arr.reduce((s, e) => s + (e.d === md ? 1 : 0), 0); cur.d = md; } return out; }
  const cur0 = (arr, d) => ({ d, n: (arr || []).reduce((s, e) => s + (e.d === d ? 1 : 0), 0) });

  /* ═════════ 세액 계산 ═════════ Y: 과세연도 누계. 저장 상태를 바꾸지 않는다 */
  const prog = (v, tb, c) => { let t = 0, lo = 0; for (const [hi, r] of tb) { const top = hi * c; if (v > lo) t += (Math.min(v, top) - lo) * r; lo = top; } return t; };
  function calc(T, Y) { const c = T.cpi, k = T.k;
    const compInc = Y.wage + Y.biz + Y.rent + Y.other, cfC = compInc > 0 ? Math.min(sum(T.cf.comp), compInc) : 0, a1 = compInc - cfC, base = a1 > 0 ? Math.min(a1, X.base * c) : 0, don = a1 > 0 ? Math.max(0, Math.min(Y.don, X.donCap * a1, a1 - base)) : 0, compTaxable = Math.max(0, a1 - base - don), compTax = rnd(prog(compTaxable, X.comp, c) * k);
    const capInc = Y.fin + Y.eq + Y.re, gf = capInc > 0 ? Math.min(T.gf, capInc) : 0, a2 = capInc - gf, cfK = a2 > 0 ? Math.min(sum(T.cf.cap), a2) : 0, a3 = a2 - cfK, capBase = a3 > 0 ? Math.min(a3, X.capBase * c) : 0, capTaxable = Math.max(0, a3 - capBase), capTax = rnd(prog(capTaxable, X.cap, c) * k);
    const finTax = rnd(Math.max(0, Y.fu) * X.fin), total = compTax + capTax + finTax;
    return { comp: { inc: compInc, cf: cfC, base, don, taxable: compTaxable, tax: compTax }, cap: { inc: capInc, gf, cf: cfK, base: capBase, taxable: capTaxable, tax: capTax }, fin: { gross: Y.fg, wh: Y.fw, un: Y.fu, tax: finTax }, total, prepaid: Y.wh, due: total - Y.wh }; }
  MM.taxCalc = (G, Y) => { const T = st(G); return T ? calc(T, Y || T.y) : null; };

  /* ═════════ 지분(회사 · 점포 브랜드) 원가 추적 ═════════
     내가 직접 가진 회사(모회사 없음)와 회사로 옮기지 않은 점포 브랜드마다 넣은 자본(inv)과 회수한 자본(rec)을 따로 쌓는다. 원가 회수 방식: 회수액이 넣은 돈을 넘는 만큼만 양도차익이다(hw = 이미 과세한 차익).
     점포의 달마다 손익(mine)은 사업소득이므로 자본 흐름에서 뺀다 — 같은 돈을 사업소득과 양도차익으로 두 번 세지 않는다. 상장 주식을 증권계좌로 옮긴 몫은 팔 때까지 과세를 미룬다(T.defer). */
  const cosOf = P => (P.biz && P.biz.cos) || [], direct = c => c.owner === 'me' && !c.dead && !c.par;
  const fresh = (c, d) => (c.acq ? c.acq.d : c.d0) >= d - 1;
  const mkEq = (name, put, got, inv) => ({ name, put, got, inv, rec: 0, hw: 0 });
  function eqGain(T, e, add, dep, tick) { const g = Math.max(0, e.rec - e.inv), inc = g - e.hw; if (inc <= 0) return; e.hw = g; const df = Math.min(inc, dep || 0); if (df > 0 && tick) T.defer[tick] = (T.defer[tick] || 0) + df; if (inc - df > 0) add('eq', inc - df); }
  function eqDelta(T, e, put, got) { const dp = put - e.put, dg = got - e.got; e.put = put; e.got = got; if (dp < 0 || dg < 0) { T.resync = (T.resync || 0) + 1; return false; } e.inv += dp; e.rec += dg; return true; }   // 값이 줄었다면 다른 엔진이 장부를 다시 시작한 것 — 과세하지 않고 맞추기만 한다
  function posDep(P, e, tick, trades) { if (!tick) return 0; const p = P.pos[tick] || { cost: 0, qty: 0 }, o = e.pos || { c: 0, q: 0 }; let c = p.cost - o.c, q = p.qty - o.q; for (const t of trades) { if (t.sym !== tick) continue; if (t.side === 'buy') { c -= t.amt; q -= t.qty; } else { c += t.amt - t.pnl; q += t.qty; } } e.pos = { c: p.cost, q: p.qty }; return q > 0 && c > 1 ? c : 0; }   // 거래로 설명되지 않는 원가 증가 = 창업자 주식의 증권계좌 입고(시가)
  function eqScan(G, T, add, trades, init) { const { M, P } = G, d = M.day, E = T.eq, S = P.sb;
    /* 점포 브랜드: 달 손익은 사업소득, 나머지 증감은 자본 */
    if (S) for (const b of S.brands) { const key = 'b' + b.id; let e = E[key]; if (!e) { if (b.cid) continue; e = E[key] = init ? mkEq(b.name, b.put, b.got, Math.max(0, b.put - b.got)) : mkEq(b.name, 0, 0, 0); e.hd = init ? d : (b.d != null ? b.d : d) - 1; }
      let op = 0; for (const h of b.hist) if (h.d > e.hd) { op += h.mine != null ? h.mine : h.net; e.hd = h.d; } if (op) add('biz', op);
      if (op > 0) e.got += op; else e.put -= op;   // 달 손익이 b.got / b.put에 섞여 들어간 만큼 기준을 옮겨 자본 증감에서 뺀다
      eqDelta(T, e, b.put, b.got); eqGain(T, e, add); }
    /* 끝난 브랜드(매각 · 폐업): 마지막 값으로 정산. 회사로 옮긴 브랜드는 회사 쪽에서 정산한다 */
    if (S) for (const x of scan(S.closed, T.cur.sbc)) { const key = Object.keys(E).find(k => k[0] === 'b' && E[k].name === x.name && !S.brands.some(b => 'b' + b.id === k)); if (!key) continue; const e = E[key]; eqDelta(T, e, Math.max(e.put, x.put), Math.max(e.got, x.got)); const fin = e.rec - e.inv - e.hw; if (fin) add('eq', fin); delete E[key]; }
    /* 끝난 회사(매각 · 청산 · 부도 · 경영권 상실): 자회사였던 회사는 법인의 손익이므로 뺀다 */
    for (const x of scan(P.biz && P.biz.closed, T.cur.bzc)) { if (x.owner !== 'me') continue; const key = Object.keys(E).find(k => k[0] === 'c' && E[k].name === x.name); if (!key) continue; const e = E[key], c = cosOf(P).find(v => 'c' + v.id === key), tick = c && c.listed ? c.tick : null, dep = posDep(P, e, tick, trades);
      eqDelta(T, e, Math.max(e.put, x.put), Math.max(e.got, x.got || 0)); if (dep > 0) e.rec += dep; const g = e.rec - e.inv, fin = g - e.hw; if (fin > 0) { const df = Math.min(fin, dep); if (df > 0) T.defer[tick] = (T.defer[tick] || 0) + df; if (fin - df > 0) add('eq', fin - df); } else if (fin < 0) add('eq', fin); delete E[key]; }
    /* 살아 있는 회사 */
    const live = new Set();
    for (const c of cosOf(P)) { const key = 'c' + c.id; let e = E[key]; if (!direct(c)) { if (e && c.owner === 'me' && !c.dead && c.par) { const rem = Math.max(0, e.inv - e.rec); let p = c, n = 0; while (p && p.par && n++ < 8) p = cosOf(P).find(v => v.id === p.par); const pe = p && p !== c ? E['c' + p.id] : null; if (pe) pe.inv += rem; delete E[key]; } continue; }   // 지주회사 밑으로 넣으면(현물 출자) 남은 원가를 지주회사 지분의 원가로 옮긴다
      live.add(key);
      if (!e) { const bk = c.kind === 'store' && c.sb != null ? 'b' + c.sb : null, be = bk && E[bk];
        if (be) { e = E[key] = { name: c.name, put: be.put, got: be.got, inv: be.inv, rec: be.rec, hw: be.hw }; delete E[bk]; }   // 점포 브랜드를 회사로 옮김: 원가를 그대로 잇는다 (c.put = b.put, c.got = b.got으로 시작한다)
        else if (init || !fresh(c, d) || c.kind === 'store') e = E[key] = mkEq(c.name, c.put, c.got || 0, Math.max(0, c.put - (c.got || 0)));
        else e = E[key] = mkEq(c.name, 0, 0, 0);
        e.pos = { c: (P.pos[c.tick] || {}).cost || 0, q: (P.pos[c.tick] || {}).qty || 0 }; if (init) continue; }
      e.name = c.name; const tick = c.listed ? c.tick : null, dep = posDep(P, e, tick, trades); eqDelta(T, e, c.put, c.got || 0); if (dep > 0) e.rec += dep; eqGain(T, e, add, dep, tick); }
    for (const k in E) if (k[0] === 'c' && !live.has(k)) { const c = cosOf(P).find(v => 'c' + v.id === k); if (!c || c.dead || c.owner !== 'me') delete E[k]; }   // 기록 없이 사라진 회사(다른 엔진이 정리)
  }

  /* ═════════ 관찰 ═════════ 지난 관찰 뒤에 생긴 소득을 읽어 과세연도 누계(T.y)에 넣는다. 여러 번 불러도 같은 결과(커서) */
  function observe(G) { const T = st(G); if (!T || !T.on) return; const { M, P } = G, C = T.cur, Y = T.y, add = (k, v) => { Y[k] += rnd(v); };
    const trades = P.trades.filter(t => t.id > C.tid); if (trades.length) C.tid = trades[trades.length - 1].id;
    /* 금융투자: 매도 손익 − 수수료 − 거래세. 창업자 주식을 판 만큼 미뤄 둔 차익을 과세한다 */
    const sold = {}; for (const t of trades) { add('fin', (t.side === 'sell' ? t.pnl - (t.tax || 0) : 0) - (t.fee || 0)); if (t.side === 'sell') sold[t.sym] = (sold[t.sym] || 0) + t.qty; }
    eqScan(G, T, add, trades, false); for (const f of X.scans) f(G, T, add, trades, false);
    for (const s in sold) if (T.defer[s] > 0) { const q = (P.pos[s] && P.pos[s].qty) || 0, rel = rnd(T.defer[s] * sold[s] / (q + sold[s])); add('eq', rel); T.defer[s] -= rel; if (q <= 0 || T.defer[s] < 1) delete T.defer[s]; }
    /* 배당 · 이자(원천징수로 끝남) · 경영 계약 보수(근로소득, 8% 원천징수) */
    for (const e of scan(P.incomeLog, C.il)) { if (e.gross != null) { Y.fg += e.gross; Y.fw += e.tax || 0; continue; } if (e.cat === 'wage' || X.wageRe.test(e.kind || '')) { add('wage', e.net); const w = Math.min(rnd(e.net * X.wageWh * T.k), Math.max(0, rnd(MM.availCash(P, M)))); if (w > 0) { MM.flow(P, M, -w); Y.wh += w; T.wh += w; T.paid += w; led(T, M.day, 'wh', w, e.kind); } } }
    /* 임대 · 부동산 매각 */
    if (P.re) { for (const l of scan(P.re.led, C.rl)) add('rent', l.net); for (const s of scan(P.re.sold, C.rs)) add('re', s.got - s.price * (1 + X.reCost)); }
    /* 비상장 투자 회수 · 운용사 보수 · 구 지주 자회사 배당(원천징수 없음 → 정산 때 분리과세) */
    for (const x of scan(P.priv && P.priv.done, C.pv)) add('eq', x.got - x.cost);
    const ff = P.fundFees || 0; if (ff > C.ff) add('biz', ff - C.ff); C.ff = ff;
    const hi = (P.hold && P.hold.inc) || 0; if (hi > C.hi) Y.fu += rnd(hi - C.hi); C.hi = hi;
    T.est = calc(T, Y); }
  MM.taxSync = function (G) { if (on(G)) observe(G); return st(G); };

  /* ═════════ 납부 ═════════ */
  const owed = b => b.amt + b.pen - b.paid, unpaid = T => T.bills.reduce((s, b) => s + Math.max(0, owed(b)), 0);
  /* 자동 징수(자동 납부 · 기한일 · 체납 중 달마다)는 석 달 치 생활비를 남기고 가져간다 — 세금 때문에 생활비가 밀리지 않게. 직접 납부에는 적용하지 않는다 */
  const spare = G => { let m = 0; try { const b = G.P.lx && MM.lxBudget ? MM.lxBudget(G) : null; m = b ? Math.max(0, b.net) : 0; } catch (e) { m = 0; } return Math.max(0, rnd(MM.availCash(G.P, G.M) - 3 * m)); };
  function payBills(G, lim, auto) { const T = st(G), { M, P } = G; let left = Math.min(lim == null ? Infinity : lim, auto ? spare(G) : Math.max(0, rnd(MM.availCash(P, M)))), tot = 0; for (const b of T.bills) { const x = Math.min(left, owed(b)); if (!(x > 0)) continue; b.paid += x; left -= x; tot += x; }
    if (tot > 0) { MM.flow(P, M, -tot); T.paid += tot; led(T, M.day, auto ? 'auto' : 'pay', tot); MM.prEvent(G, 'tax.paid', null, { amt: tot, auto: auto ? 1 : 0, left: unpaid(T) }); if (T.late && unpaid(T) <= 0) { T.late = 0; MM.prEvent(G, 'tax.clear', null, {}); } }
    T.bills = T.bills.filter(b => owed(b) > 0 || M.day < b.due); return tot; }
  MM.taxPay = function (G, amt) { const T = st(G); if (!T) return no('개인 세제가 적용되지 않는 게임입니다.'); const u = unpaid(T); if (!(u > 0)) return no('낼 세금이 없습니다.'); const x = payBills(G, amt == null ? u : Math.max(0, rnd(+amt))); if (!(x > 0)) return no('주문 가능 현금이 없습니다.'); return ok(`세금 ${big(x)}원을 냈습니다${unpaid(T) > 0 ? ` — 남은 세금 ${big(unpaid(T))}원` : ''}`, { paid: x }); };
  MM.taxAuto = function (G, v) { const T = st(G); if (!T) return no('개인 세제가 적용되지 않는 게임입니다.'); T.auto = v ? 1 : 0; return ok(v ? '세금을 고지되는 대로 자동으로 냅니다 (석 달 치 생활비는 남깁니다. 모자라면 기한일에 있는 만큼)' : '세금을 직접 냅니다 — 기한일에는 남은 세금이 계좌에서 빠져나갑니다 (석 달 치 생활비는 남깁니다)'); };
  /* 다른 엔진(재단 · 사회 환원 …)이 공제 대상 지출을 알릴 때 쓴다. kind: 'don'(기부금) */
  MM.taxDeduct = function (G, kind, amt, memo) { const T = st(G); if (!T || !T.on || kind !== 'don' || !(amt > 0)) return false; T.y.don += rnd(amt); led(T, G.M.day, 'don', amt, memo); T.est = calc(T, T.y); return true; };

  /* ═════════ 켜기 · 끄기 ═════════ 켜는 날이 과세 기준일이다. 그 전의 소득 · 거래는 읽지 않는다 */
  function gfPool(G) { const { M, P } = G; let v = 0; const pos = x => { if (x > 0) v += x; };
    for (const s in P.pos) if (M.assets[s]) pos(P.pos[s].qty * M.assets[s].last - P.pos[s].cost);
    if (P.re && MM.reValue) for (const p of P.re.props) pos(MM.reValue(G, p) - p.price * (1 + X.reCost));
    if (P.lx && MM.lxPropVal) for (const p of P.lx.props) if (!(P.lx.home && P.lx.home.pid === p.id)) pos(MM.lxPropVal(G, p) - p.price * (1 + X.homeCost));
    for (const c of cosOf(P)) if (direct(c)) pos(MM.bizMyValue(P, M, c) - Math.max(0, c.put - (c.got || 0)));
    if (P.sb && MM.sbValue) for (const b of P.sb.brands) if (!b.cid) pos(MM.sbValue(G, b) - Math.max(0, b.put - b.got));
    for (const i of (P.priv && P.priv.inv) || []) pos(i.stake * i.val - i.cost);
    for (const s of (P.hold && P.hold.subs) || []) pos(MM.subValue(s) - s.paid);
    return rnd(v); }
  function init(G, optIn) { const { M, P } = G, d = M.day, diff = (P.cfg && P.cfg.diff) || 'normal';
    const T = P.tax = { v: 1, on: 1, opt: optIn ? 1 : 0, d0: d, k: X.k[diff] != null ? X.k[diff] : 1, cpi: 1, yi: 0, mon: 0, y: newY(), est: null, eq: {}, defer: {}, cf: { comp: [], cap: [] }, gf: 0, bills: [], hist: [], led: [], paid: 0, wh: 0, pen: 0, back: 0, auto: 1, late: 0, seq: 0,
      cur: { tid: P.tid || 0, il: cur0(P.incomeLog, d), rl: cur0(P.re && P.re.led, d), rs: cur0(P.re && P.re.sold, d), pv: cur0(P.priv && P.priv.done, d), bzc: cur0(P.biz && P.biz.closed, d), sbc: cur0(P.sb && P.sb.closed, d), ff: P.fundFees || 0, hi: (P.hold && P.hold.inc) || 0 } };
    if (optIn) T.gf = gfPool(G); eqScan(G, T, () => {}, [], true); for (const f of X.scans) f(G, T, () => {}, [], true); T.est = calc(T, T.y); MM.prEvent(G, 'tax.on', null, { opt: T.opt, gf: T.gf, k: T.k }); return T; }
  /* 기본 적용: 자유 플레이 새 게임(SANDBOX 제외). cfg.tax로 강제할 수 있다(true 켬 · false 끔) */
  const wants = cfg => (cfg && cfg.tax != null ? !!cfg.tax : X.on && (!cfg || !cfg.camp || cfg.camp === 'free') && !(cfg && cfg.diff === 'sandbox'));
  MM.taxEnable = function (G, v) { const T = st(G); if (v) { if (T && T.on) return no('이미 개인 세제가 적용되고 있습니다.'); if (T) { const u = T.bills; init(G, true); G.P.tax.bills = u; G.P.tax.late = unpaid(G.P.tax) > 0 && u.some(b => b.late) ? 1 : 0; } else init(G, true); return ok(`개인 세제를 적용합니다 — 오늘부터 생기는 소득만 과세하고, 오늘까지의 평가이익 ${big(G.P.tax.gf)}원은 팔 때 세금을 매기지 않습니다`); }
    if (!T || !T.on) return no('개인 세제가 꺼져 있습니다.'); if (!T.opt && G.P.cfg.diff !== 'sandbox') return no('이 게임은 개인 세제가 규칙입니다 — SANDBOX와 세제 도입 전에 시작한 게임만 끌 수 있습니다.'); T.on = 0; return ok(`개인 세제를 껐습니다${unpaid(T) > 0 ? ` — 이미 고지된 세금 ${big(unpaid(T))}원은 내야 합니다` : ''}`); };
  const ng0 = MM.newGame; MM.newGame = function (cfg) { const G = ng0.apply(this, arguments); if (G && G.P && wants(G.P.cfg)) init(G, false); return G; };

  /* ═════════ 기록이 없는 처분: 함수 감싸기 ═════════ */
  const wrap = (k, f) => { const o = MM[k]; if (typeof o === 'function') MM[k] = function (G) { return f.call(this, o, G, arguments); }; };
  /* LIFE 소장품: 생활용 자산. 한 점의 차익이 1억(물가 연동)을 넘는 만큼만 기타소득. 손실은 공제하지 않는다 */
  wrap('lxSell', (o, G, a) => { const T = st(G), L = G.P.lx, it = T && T.on && L && L.items.find(i => i.id === +a[1]), paid = it ? it.paid || it.price : 0, c0 = G.P.cash, r = o.apply(MM, a); if (it && r && r.ok) { const g = G.P.cash - c0 - paid, free = X.itemFree * T.cpi; if (g > free) { T.y.other += rnd(g - free); T.est = calc(T, T.y); } else if (g > 0) T.y.ex += rnd(g); } return r; });
  /* LIFE 주택: 살고 있는 집은 비과세, 다른 집은 부동산 양도소득 */
  wrap('lxSellHome', (o, G, a) => { const T = st(G), L = G.P.lx, p = T && T.on && L && L.props.find(x => x.id === +a[1]), lived = p && L.home && L.home.pid === p.id, n = L ? L.hist.length : 0, fac = p && L.fac ? L.fac.slots.reduce((s, f) => s + (f.pid === p.id ? f.spent || 0 : 0), 0) : 0, r = o.apply(MM, a); if (p && r && r.ok) { const h = L.hist[L.hist.length - 1], v = h && h.k === 'sell' && (L.hist.length > n || h.d === G.M.day) ? h.amt : 0, g = rnd(v - p.price * (1 + X.homeCost) - fac);   /* 그 집에 지은 저택 시설의 건설비도 원가다 (8.6.16부터 시설 잔존가치가 매각가에 들어간다) */ if (lived) { if (g > 0) T.y.ex += g; } else T.y.re += g; T.est = calc(T, T.y); } return r; });
  /* 구 투자 지주의 자회사 매각 */
  wrap('holdSell', (o, G, a) => { const T = st(G), s = T && T.on && G.P.hold.subs.find(x => x.id === a[1]), paid = s ? s.paid : 0, c0 = G.P.cash, r = o.apply(MM, a); if (s && r && r.ok) { T.y.eq += rnd(G.P.cash - c0 - paid); T.est = calc(T, T.y); } return r; });
  /* 대학 설립 기금 · 기부: 기부금 공제 */
  for (const k of ['acDonate', 'acFound']) wrap(k, (o, G, a) => { const c0 = G.P.cash, r = o.apply(MM, a); if (r && r.ok && c0 > G.P.cash) MM.taxDeduct(G, 'don', c0 - G.P.cash, k === 'acFound' ? '대학 설립 기금' : '대학 기부'); return r; });

  /* ═════════ 정산 ═════════ 과세연도는 켠 날부터 252거래일. 연도가 끝나면 세액을 확정해 고지하고, 42거래일 안에 낸다 */
  function settle(G, out) { const T = st(G), { M, P } = G, Y = T.y, r = calc(T, Y), y = T.yi + 1;
    T.gf -= r.cap.gf; for (const [k, use] of [['comp', r.comp.cf], ['cap', r.cap.cf]]) { let u = use; for (const x of T.cf[k]) { const q = Math.min(u, x.amt); x.amt -= q; u -= q; } if (r[k].inc < 0) T.cf[k].push({ y, amt: -r[k].inc }); T.cf[k] = T.cf[k].filter(x => x.amt > 0 && y - x.y < X.cfYears); }
    T.hist.push({ y, d: M.day, Y, r, cpi: T.cpi, k: T.k }); if (T.hist.length > 12) T.hist.shift(); T.yi = y; T.y = newY(); T.est = calc(T, T.y);
    if (r.due >= 1000) { const b = { id: ++T.seq, y, amt: r.due, due: M.day + X.DUE, paid: 0, pen: 0, late: 0 }; T.bills.push(b); MM.prEvent(G, 'tax.bill', null, { y, amt: r.due, due: b.due, comp: r.comp.tax, cap: r.cap.tax, fin: r.fin.tax, prepaid: r.prepaid });
      out.push({ t: 'warn', k: 'tax', pause: 1, m: `${y}년차 세금 정산 — 낼 세금 ${big(r.due)}원 (${[['종합소득', r.comp.tax], ['양도소득', r.cap.tax], ['배당', r.fin.tax]].filter(x => x[1] > 0).map(x => x[0] + ' ' + big(x[1])).join(' · ')}${r.prepaid ? ' − 이미 낸 ' + big(r.prepaid) : ''}). ${X.DUE}거래일 안에 내야 합니다${T.auto ? ' — 자동 납부가 켜져 있습니다' : ''}` }); }
    else if (r.due <= -1000) { MM.flow(P, M, -r.due); T.back += -r.due; led(T, M.day, 'refund', -r.due); MM.prEvent(G, 'tax.refund', null, { y, amt: -r.due }); out.push({ t: 'ok', k: 'tax', m: `${y}년차 세금 정산 — 미리 낸 세금 ${big(-r.due)}원을 돌려받았습니다` }); }
    else if (r.total > 0 || Y.fw > 0) out.push({ t: '', k: 'tax', m: `${y}년차 세금 정산 — 더 낼 세금이 없습니다` }); }
  /* 가산금: 아직 못 낸 세액(가산금에는 다시 붙지 않는다)에 비율을 곱한다. 한 고지서의 가산금은 세액의 50%를 넘지 않는다 — 눈덩이처럼 불어나지 않게 */
  const penOf = (b, rate) => Math.max(0, Math.min(rnd(Math.min(owed(b), b.amt) * rate), rnd(b.amt * X.lateCap) - b.pen));
  function bills(G, out, month) { const T = st(G), { M, P } = G; if (!T.bills.length) return;
    if (T.auto && unpaid(T) > 0 && spare(G) >= unpaid(T)) payBills(G, null, true);
    for (const b of T.bills) { const o = owed(b); if (!(o > 0)) continue;
      if (!b.late && M.day >= b.due) { payBills(G, null, true); const left = owed(b); if (left > 0) { b.late = 1; T.late = 1; T.lateN = (T.lateN || 0) + 1; for (const f of X.hooks.late) f(G, T, b, left); const pen = penOf(b, X.late0); b.pen += pen; T.pen += pen; MM.prEvent(G, 'tax.late', null, { y: b.y, left, pen }); out.push({ t: 'bad', k: 'tax', pause: 1, m: `세금 ${big(left)}원을 기한까지 내지 못했습니다 — 가산금 ${big(pen)}원이 붙었고, 다 낼 때까지 달마다 ${(X.lateM * 100).toFixed(1)}%씩 더 붙습니다(세액의 ${X.lateCap * 100}%까지). 자산을 강제로 팔지는 않습니다` }); } }
      else if (!b.late && M.day === b.due - 10 && !T.auto) out.push({ t: 'warn', k: 'tax', m: `세금 납부 기한이 10거래일 남았습니다 — ${big(o)}원` }); }
    if (month && T.late) { payBills(G, null, true); for (const b of T.bills) { if (b.late && owed(b) > 0) { const pen = penOf(b, X.lateM); b.pen += pen; T.pen += pen; } } if (unpaid(T) > 0) out.push({ t: 'bad', k: 'tax', m: `밀린 세금 ${big(unpaid(T))}원 (가산금 포함) — 현금이 생기는 대로 빠져나갑니다` }); }
    T.bills = T.bills.filter(b => owed(b) > 0 || M.day < b.due); }

  const adv0 = MM.advance; MM.advance = function (G) { const res = adv0(G), T = st(G); if (!T) return res; const { M, P } = G, out = [], k = M.day - T.d0, month = k > 0 && k % X.MON === 0;
    if (T.on) { observe(G); if (month) { T.mon++; T.cpi *= 1 + clamp(M.macro.pi, 0, 8) / 1200; } if (month) for (const f of X.hooks.month) f(G, T, out); if (k > 0 && k % X.YEAR === 0) { settle(G, out); for (const f of X.hooks.settle) f(G, T, out); } }
    bills(G, out, month); if (T.on) for (const f of X.hooks.day) f(G, T, out);
    for (const e of out) if (e.pause || e.t === 'bad' || e.t === 'warn') { e.m += X.where; e.go = 'tax'; e.tab = 'tax'; }   /* 어디서 처리하는지 알림에 적는다 (창립자 피드백 2026-12-06: 알림만 보고는 화면을 찾기 어려웠다) */
    if (out.length) { res.out.push(...out); P.alerts = P.alerts.concat(out.map(e => ({ d: M.day, t: e.t, m: e.m, go: e.go, tab: e.tab }))).slice(-40); if (out.some(e => e.pause)) res.pause = true; } return res; };
  /* 순자산에는 더하지도 빼지도 않는다(기존 화면 · 순위 · 시험을 바꾸지 않기 위해). 낼 세금은 w.taxDue로 따로 알린다 */
  const w0 = MM.wealth; MM.wealth = function (P, M) { const w = w0(P, M), T = P.tax; if (T) w.taxDue = unpaid(T) + (T.on && T.est ? Math.max(0, T.est.due) : 0); return w; };

  /* ═════════ 조회 · 세무 자문 인터페이스 ═════════ 모두 읽기 전용(관찰 커서만 움직인다) */
  const yrLeft = (G, T) => X.YEAR - ((G.M.day - T.d0) % X.YEAR);
  MM.taxView = function (G) { const T = MM.taxSync(G) || st(G); if (!T) return { on: false, has: false, canOpt: true }; const d = G.M.day;
    return { on: !!T.on, has: true, T, opt: !!T.opt, canOff: !!T.on && (!!T.opt || G.P.cfg.diff === 'sandbox'), year: T.yi + 1, left: yrLeft(G, T), y: T.y, est: T.est, unpaid: unpaid(T), bills: T.bills.map(b => ({ id: b.id, y: b.y, amt: b.amt, pen: b.pen, paid: b.paid, owed: owed(b), due: b.due, in: b.due - d, late: !!b.late })), late: !!T.late, auto: !!T.auto, gf: T.gf, cf: { comp: sum(T.cf.comp), cap: sum(T.cf.cap) }, defer: Object.keys(T.defer).reduce((s, k) => s + T.defer[k], 0), hist: T.hist, led: T.led, paid: T.paid, pen: T.pen, back: T.back, k: T.k, cpi: T.cpi, base: X.base * T.cpi, capBase: X.capBase * T.cpi }; };
  /* 예상 세금: 지금까지의 실제 누계(now)와, 남은 기간에도 같은 속도로 번다고 볼 때의 연간 추정(year). 양도소득은 일회성이라 늘려 잡지 않는다 */
  MM.taxForecast = function (G) { const T = MM.taxSync(G); if (!T || !T.on) return null; const el = X.YEAR - yrLeft(G, T), f = el > 0 ? X.YEAR / el : 1, Y = Object.assign({}, T.y); for (const k of ['wage', 'biz', 'rent', 'fu']) Y[k] = rnd(Y[k] * f); Y.wh = rnd((Y.wh - (Y.pre || 0)) * f) + (Y.pre || 0);   /* 미리 낸 세금(pre)은 늘려 잡지 않는다 */ const yr = calc(T, Y);
    return { year: T.yi + 1, elapsed: el, left: yrLeft(G, T), settle: G.M.day + yrLeft(G, T), dueBy: G.M.day + yrLeft(G, T) + X.DUE, now: T.est, yearEnd: yr, monthly: rnd(Math.max(0, yr.due) / 12), unpaid: unpaid(T) }; };
  /* 세무 보고서: y를 주면 확정된 그 해, 없으면 진행 중인 해 */
  MM.taxReport = function (G, y) { const T = MM.taxSync(G) || st(G); if (!T) return null; const h = y ? T.hist.find(x => x.y === +y) : null, Y = h ? h.Y : T.y, r = h ? h.r : T.est || calc(T, T.y), tot = Math.max(0, r.comp.inc) + Math.max(0, r.cap.inc) + Y.fg + Y.fu;
    return { y: h ? h.y : T.yi + 1, final: !!h, d: h ? h.d : G.M.day, income: [['근로소득', Y.wage], ['사업소득', Y.biz], ['임대소득', Y.rent], ['기타소득', Y.other]], capital: [['금융투자 차익', Y.fin], ['지분 · 사업 양도차익', Y.eq], ['부동산 양도차익', Y.re]], financial: { gross: Y.fg, withheld: Y.fw, unwithheld: Y.fu }, exempt: Y.ex, donation: Y.don, r, rate: tot > 0 ? (r.total + Y.fw) / tot : 0, paidAll: r.total + Y.fw }; };
  /* 납부 자금: 낼 돈(고지 + 올해 예상)과 바로 쓸 수 있는 돈. liquid = 팔면 며칠 안에 현금이 되는 상장 자산 평가액 */
  MM.taxFunding = function (G) { const T = MM.taxSync(G) || st(G); if (!T) return null; const { M, P } = G, cash = Math.max(0, rnd(MM.availCash(P, M))), due = unpaid(T), est = T.on && T.est ? Math.max(0, T.est.due) : 0; let liquid = 0; for (const s in P.pos) if (M.assets[s] && M.assets[s].active) liquid += P.pos[s].qty * M.assets[s].last;
    const next = T.bills.filter(b => owed(b) > 0).sort((a, b) => a.due - b.due)[0]; return { due, est, need: due + est, cash, liquid: rnd(liquid), gapNow: Math.max(0, due - cash), gapAll: Math.max(0, due + est - cash), covered: cash >= due, nextDue: next ? next.due : null, nextIn: next ? next.due - M.day : null, monthly: rnd(est / Math.max(1, (X.YEAR - yrLeft(G, T)) / X.MON)) }; };
  /* 과세 구조 비교: 한 해 세전 이익 profit을 (1) 개인 사업으로 벌 때 (2) 법인으로 벌어 전부 배당할 때 (3) 법인에 남겨 둘 때. other = 이미 있는 다른 종합소득 */
  MM.taxCompare = function (G, profit, other) { const T = st(G) || { cpi: 1, k: 1, cf: { comp: [], cap: [] }, gf: 0 }; profit = Math.max(0, +profit || 0); other = other == null ? (T.y ? T.y.wage + T.y.rent + T.y.other : 0) : +other || 0;
    const Y0 = Object.assign(newY(), { other }), Y1 = Object.assign(newY(), { other, biz: profit }), t0 = calc(T, Y0).comp.tax, t1 = calc(T, Y1).comp.tax, pTax = t1 - t0, corp = rnd(profit * X.corp), div = rnd((profit - corp) * X.fin);
    return { profit, personal: { tax: pTax, net: profit - pTax, rate: profit ? pTax / profit : 0 }, corpDiv: { corpTax: corp, divTax: div, tax: corp + div, net: profit - corp - div, rate: profit ? (corp + div) / profit : 0 }, corpKeep: { corpTax: corp, tax: corp, net: profit - corp, rate: X.corp, note: '회사에 남긴 돈은 개인 돈이 아니다 — 꺼낼 때 배당세 또는 양도세가 붙는다' }, better: pTax <= corp + div ? 'personal' : 'corp', even: (() => { let lo = 0, hi = 1e13; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2, a = calc(T, Object.assign(newY(), { other, biz: m })).comp.tax - t0, b = m * X.corp + m * (1 - X.corp) * X.fin; if (a > b) hi = m; else lo = m; } return lo > 9e12 ? null : rnd(lo); })() }; };
  /* 세금 일정 */
  MM.taxCalendar = function (G) { const T = st(G); if (!T) return []; const d = G.M.day, ev = []; for (const b of T.bills) if (owed(b) > 0) ev.push({ d: b.due, in: b.due - d, kind: b.late ? 'late' : 'due', amt: owed(b), y: b.y });
    if (T.on) { const k = d - T.d0; ev.push({ d: d + (X.MON - (k % X.MON)), in: X.MON - (k % X.MON), kind: 'month', amt: T.est ? Math.max(0, T.est.due) : 0 }); ev.push({ d: d + yrLeft(G, T), in: yrLeft(G, T), kind: 'settle', amt: T.est ? Math.max(0, T.est.due) : 0, y: T.yi + 1 }); ev.push({ d: d + yrLeft(G, T) + X.DUE, in: yrLeft(G, T) + X.DUE, kind: 'due', amt: T.est ? Math.max(0, T.est.due) : 0, y: T.yi + 1, plan: 1 }); for (const k2 of ['comp', 'cap']) for (const x of T.cf[k2]) ev.push({ d: T.d0 + (x.y + X.cfYears - 1) * X.YEAR, in: T.d0 + (x.y + X.cfYears - 1) * X.YEAR - d, kind: 'cfExpire', amt: x.amt, basket: k2 }); }
    return ev.sort((a, b) => a.d - b.d); };
  /* 허용된 공제 · 절세 전략 검토: 지금 상태에서 쓸 수 있는 것만, 예상 절감액(save)과 함께. 실행은 플레이어(또는 위임받은 고문)가 기존 기능으로 한다 */
  MM.taxStrategies = function (G) { const T = MM.taxSync(G); if (!T || !T.on) return []; const { M, P } = G, r = T.est, Y = T.y, out = [], alt = ch => calc(T, Object.assign({}, Y, ch)).total, mrC = (r.comp.taxable > 0 ? X.comp.find(b => r.comp.taxable <= b[0] * T.cpi)[1] : 0) * T.k;
    /* 1. 손실 실현: 평가손이 난 종목을 팔아 올해 양도차익과 상계 */
    if (r.cap.taxable > 0) { const ls = []; let tot = 0; for (const s in P.pos) { const a = M.assets[s]; if (!a || !a.active) continue; const l = P.pos[s].cost - P.pos[s].qty * a.last; if (l > 0) { ls.push({ sym: s, ko: a.ko, loss: rnd(l) }); tot += l; } } if (tot > 0) out.push({ k: 'harvest', save: r.total - alt({ fin: Y.fin - Math.min(tot, r.cap.taxable) }), amt: rnd(tot), list: ls.sort((a, b) => b.loss - a.loss).slice(0, 8), risk: '판 종목이 다시 오르면 그 수익을 놓친다. 거래 비용이 든다' }); }
    /* 2. 남은 양도 기본공제 · 면제 한도: 올해 세금 없이 실현할 수 있는 차익 */
    { const room = Math.max(0, X.capBase * T.cpi - r.cap.base) + Math.max(0, T.gf - r.cap.gf) + Math.max(0, sum(T.cf.cap) - r.cap.cf) - Math.min(0, r.cap.inc); if (room > 0 && r.cap.taxable <= 0) out.push({ k: 'capRoom', save: 0, amt: rnd(room), left: yrLeft(G, T), risk: '기본공제는 해가 바뀌면 사라지고 다음 해로 넘어가지 않는다' }); }
    /* 3. 기부금 공제 여력 */
    if (r.comp.taxable > 0) { const cap = Math.max(0, X.donCap * (r.comp.inc - r.comp.cf) - r.comp.don), amt = rnd(Math.min(cap, r.comp.taxable)); if (amt > 0) out.push({ k: 'donate', save: r.total - alt({ don: Y.don + amt }), amt, rate: mrC, risk: '기부한 돈은 돌아오지 않는다. 줄어드는 세금은 기부액의 일부다' }); }
    /* 4. 법인 전환 비교: 개인 사업 이익이 누진 구간 위쪽에 있을 때 */
    if (Y.biz > 0 && mrC > X.corp) { const el = X.YEAR - yrLeft(G, T), yr = rnd(Y.biz * (el > 0 ? X.YEAR / el : 1)), c = MM.taxCompare(G, yr, Y.wage + Y.rent + Y.other); out.push({ k: 'incorp', save: Math.max(0, c.personal.tax - c.corpDiv.tax), defer: Math.max(0, c.personal.tax - c.corpKeep.tax), amt: yr, even: c.even, cmp: c, risk: '법인 설립 · 유지 비용이 들고, 회사 돈은 배당하기 전에는 개인 돈이 아니다. 전부 배당하면 법인세 + 배당세를 모두 낸다' }); }
    /* 5. 이월결손금: 곧 사라지는 것 */
    for (const k of ['comp', 'cap']) for (const x of T.cf[k]) if (T.yi + 1 - x.y >= X.cfYears - 1) out.push({ k: 'cfExpire', save: 0, amt: x.amt, basket: k, risk: '올해 안에 같은 종류의 소득과 상계하지 않으면 사라진다' });
    /* 6. 살고 있는 집 */
    if (P.lx && P.lx.home && P.lx.home.pid && MM.lxPropVal) { const p = P.lx.props.find(x => x.id === P.lx.home.pid), g = p ? MM.lxPropVal(G, p) - p.price * (1 + X.homeCost) : 0; if (g > 0) out.push({ k: 'home', save: rnd(g * X.cap[0][1] * T.k), amt: rnd(g), risk: '살고 있는 집만 비과세다 — 다른 집으로 옮긴 뒤 팔면 과세된다' }); }
    return out; };

  /* ═════════ 감사 ═════════ */
  MM.taxAudit = function (G) { const T = st(G), e = []; if (!T) return e; const fin = v => Number.isFinite(v);
    for (const k in T.y) if (!fin(T.y[k])) e.push('세금 누계 값 오류 ' + k); if (!fin(T.cpi) || T.cpi <= 0) e.push('물가 지수 오류'); if (T.gf < -1) e.push('면제 한도 음수');
    for (const b of T.bills) { if (b.paid > b.amt + b.pen + 1) e.push('고지서 초과 납부 ' + b.id); if (b.amt < 0 || b.pen < 0 || b.paid < 0) e.push('고지서 음수 ' + b.id); }
    for (const k in T.eq) { const x = T.eq[k]; if (!fin(x.inv) || !fin(x.rec) || x.inv < -1 || x.rec < -1 || x.hw < -1) e.push('지분 원가 추적 오류 ' + x.name); }   /* hw가 rec − inv보다 클 수 있다: 차익을 과세한 뒤 자본을 더 넣은 경우. 끝날 때 최종 손익과의 차이를 손실로 정산한다 */
    for (const k in T.defer) if (!(T.defer[k] >= 0)) e.push('이연 차익 음수 ' + k);
    const pays = T.led.reduce((s, l) => s + (l.kind === 'pay' || l.kind === 'auto' || l.kind === 'wh' || l.kind === 'pre' ? l.amt : 0), 0); if (T.led.length < 80 && Math.abs(pays - T.paid) > 2) e.push(`납부 합계 불일치 ${pays} ≠ ${T.paid}`);
    for (const k of ['comp', 'cap']) for (const x of T.cf[k]) if (!(x.amt > 0)) e.push('이월결손금 값 오류'); return e; };
  MM._ptax = { calc, observe, unpaid, owed, spare, led, yrLeft, mkEq, eqDelta, eqGain, cosOf, payBills, newY, sum, big, scan, cur0, prog };
})(typeof window !== 'undefined' ? window : globalThis);
