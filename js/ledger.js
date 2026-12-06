/* MARKET MASTERS — 거래 장부. 시장(M)과 분리된 순수 로직.
   불변식: 현금 + Σ매입원가 = 순입금 + 실현손익 − 수수료 − 세금 + 배당·이자  (원 단위 정수)
   수익률은 기준가(NAV) 방식: 입출금이 있어도 운용 성과만 반영된다. 자동투자분은 별도 로트로 추적한다. */
(function (root) {
  const MM = root.MM;
  const rq = (cls, q) => { const s = MM.STEP[cls]; return Math.round(q / s) * s === 0 ? 0 : +(Math.round(q / s) * s).toFixed(4); };
  MM.rq = rq;

  MM.newLedger = function (M, cap) {
    return { tid: 0, cap, cash: cap, netIn: cap, units: cap / 1000, pos: {}, orders: [], trades: [], oid: 0, realized: 0, realA: 0, fees: 0, taxes: 0, income: 0, incomeA: 0, incomeLog: [], paid: {}, buyA: 0, buyM: 0,
      eq: [{ d: M.day, nw: cap, nav: 1000 }], startDay: M.day, watch: ['NOVA', 'HANA', 'DAON', 'PETR', 'TELO', 'MKT'], feeMul: 1, tier: 0, ban: null, arrears: 0 };
  };

  const hash = (s, d, i) => { let h = 2166136261 ^ d; for (let k = 0; k < s.length; k++) h = Math.imul(h ^ s.charCodeAt(k), 16777619); h = Math.imul(h ^ (i * 40503), 2246822519); h ^= h >>> 13; return ((h >>> 0) % 1000) / 1000; };
  MM.spreadOf = (a, p) => (a.cls === 'stock' ? MM.tick(p) : a.cls === 'etf' ? 5 : a.cls === 'fx' || p < 1000 ? Math.max(0.01, Math.round(p * 0.0004 * 100) / 100) : Math.max(1, Math.round(p * (a.cls === 'bond' ? 0.0002 : 0.0005))));
  /* 호가창: 최근 거래량과 종목·일자에서 결정적으로 생성 */
  MM.book = function (M, sym) {
    const a = M.assets[sym], last = a.last, t = MM.spreadOf(a, last), n = a.v.length; let av = 0, k = 0;
    for (let i = Math.max(0, n - 20); i < n; i++) { av += a.v[i]; k++; } av = k ? av / k : 0;
    const base = av > 0 ? av : 5e9 / last, st = MM.STEP[a.cls], asks = [], bids = [];
    for (let i = 1; i <= 10; i++) { asks.push({ p: +(last + t * i).toFixed(2), q: Math.max(st, rq(a.cls, base * (0.004 + 0.008 * hash(sym, M.day, i)))) }); bids.push({ p: +Math.max(t, last - t * (i - 1)).toFixed(2), q: Math.max(st, rq(a.cls, base * (0.004 + 0.008 * hash(sym, M.day, -i)))) }); }
    return { asks, bids, tick: t, last };
  };
  MM.walk = function (M, sym, side, qty) {
    const b = MM.book(M, sym), lv = side === 'buy' ? b.asks : b.bids; let left = qty, amt = 0, i = 0, worst = lv[0].p;
    while (left > 1e-9 && i < lv.length) { const q = Math.min(left, lv[i].q); amt += q * lv[i].p; left -= q; worst = lv[i].p; i++; }
    if (left > 1e-9) { const p = side === 'buy' ? worst + b.tick * 3 : Math.max(b.tick, worst - b.tick * 3); amt += left * p; }
    /* 호가창을 넘는 대량 주문은 가격을 밀어낸다: 하루 평균 거래량의 x배를 한 번에 내면 평균 체결가가 약 1.3% × √x + 0.2% × x 만큼 불리해진다 (최대 60%) */
    const a = M.assets[sym], n = a.v.length; let av = 0, k = 0; for (let j = Math.max(0, n - 20); j < n; j++) { av += a.v[j]; k++; } av = k ? av / k : 0; const x = av > 0 ? qty / av : 0, imp = x > 0.1 ? Math.min(0.6, 0.0133 * Math.sqrt(x) + 0.002 * x) : 0, avg = (amt / qty) * (side === 'buy' ? 1 + imp : 1 - imp);
    return { avg, imp, x };
  };
  /* 체결 강도: 당일 봉에서 매수 우위 정도를 추정 (100 = 균형) */
  MM.strength = function (a, i) { i = i == null ? a.c.length - 1 : i; const r = a.h[i] - a.l[i]; if (!(r > 0)) return 100; const b = (a.c[i] - a.l[i]) / r; return Math.round(Math.max(20, Math.min(400, (100 * (0.15 + b)) / (1.15 - b)))); };

  MM.reserved = function (P, M) {
    let cash = 0; const qty = {};
    for (const o of P.orders) { if (o.st !== 'open') continue; const a = M.assets[o.sym]; if (o.side === 'buy') cash += Math.ceil((o.limit || o.stop || a.last) * o.qty * (1 + MM.FEES[a.cls][0] * P.feeMul)); else qty[o.sym] = (qty[o.sym] || 0) + o.qty; }
    return { cash, qty };
  };
  MM.availCash = (P, M) => Math.max(0, P.cash - MM.reserved(P, M).cash);
  MM.availQty = (P, M, sym) => { const p = P.pos[sym]; return p ? rq(M.assets[sym].cls, p.qty - (MM.reserved(P, M).qty[sym] || 0)) : 0; };
  MM.netWorth = function (P, M) { let v = P.cash; for (const s in P.pos) v += P.pos[s].qty * M.assets[s].last; return v; };
  MM.holdings = function (P, M) {
    const out = []; for (const s in P.pos) { const p = P.pos[s], a = M.assets[s], val = p.qty * a.last; out.push({ sym: s, a, qty: p.qty, cost: p.cost, avg: p.cost / p.qty, val, pnl: val - p.cost, ret: val / p.cost - 1, aq: p.aq, ac: p.ac, since: p.since, th: p.th }); }
    return out.sort((x, y) => y.val - x.val);
  };

  /* 매매 시점의 공개 정보 스냅숏 — 투자 복기에서 사용 */
  function context(M, P, a, amt) {
    const n = a.c.length, mc = M.macro, c = { r5: n > 5 ? a.c[n - 1] / a.c[n - 6] - 1 : 0, ph: mc.phase, r: mc.r, pi: mc.pi, y10: mc.y10, ix: M.idx.ALL.last, w: amt / Math.max(MM.netWorth(P, M), 1) };
    if (a.cls === 'stock' && MM.ratios) { const r = MM.ratios(M, a.sym); c.per = r.per; c.pbr = r.pbr; c.gr = r.growth; c.dy = r.dy; c.eps = r.eps; c.rev = r.rev; c.ni = r.ni; c.secPer = MM.sectorMedian(M, a.sec, 'per'); }
    return c;
  }
  function exec(P, M, o, px) {
    const a = M.assets[o.sym], [fr0, tr] = MM.FEES[a.cls], fr = fr0 * P.feeMul, d = M.day;
    if (o.st !== 'open') return false;                               // 중복 체결 방지
    const fail = why => { o.st = 'rejected'; o.why = why; o.dd = d; return false; };
    if (!a.active) return fail('거래 정지 종목');
    if (o.side === 'buy') {
      const amt = Math.round(px * o.qty), fee = Math.round(amt * fr);
      if (P.cash < amt + fee) return fail('현금 부족');
      const ctx = context(M, P, a, amt), p = P.pos[o.sym] || (P.pos[o.sym] = { qty: 0, cost: 0, since: d, aq: 0, ac: 0, th: o.th || null, c0: ctx });
      p.qty = rq(a.cls, p.qty + o.qty); p.cost += amt; if (o.auto) { p.aq = rq(a.cls, p.aq + o.qty); p.ac += amt; } if (!p.th && o.th) p.th = o.th;
      P.cash -= amt + fee; P.fees += fee; if (o.auto) P.buyA += amt; else P.buyM += amt;
      P.trades.push({ id: ++P.tid, oid: o.id, d, sym: o.sym, side: 'buy', qty: o.qty, px, amt, fee, tax: 0, pnl: 0, type: o.type, auto: o.auto ? 1 : 0, th: o.th || null, ctx });
    } else {
      const p = P.pos[o.sym]; if (!p || p.qty + 1e-9 < o.qty) return fail('보유 수량 부족');
      const amt = Math.round(px * o.qty), fee = Math.round(amt * fr), tax = Math.round(amt * tr), all = Math.abs(p.qty - o.qty) < 1e-9;
      const mq = rq(a.cls, p.qty - p.aq), first = o.auto ? p.aq : mq, q1 = Math.min(o.qty, first), q2 = rq(a.cls, o.qty - q1), qa = o.auto ? q1 : q2, qm = o.auto ? q2 : q1;   // 자기 로트부터 소진
      const cA = all ? p.ac : qa > 0 ? Math.round((p.ac * qa) / p.aq) : 0, cM = all ? p.cost - p.ac : qm > 0 ? Math.round(((p.cost - p.ac) * qm) / mq) : 0, costOut = cA + cM, pnl = amt - costOut, pnlA = Math.round((amt * qa) / o.qty) - cA;
      const t = { id: ++P.tid, oid: o.id, d, sym: o.sym, side: 'sell', qty: o.qty, px, amt, fee, tax, pnl, pnlA, held: d - p.since, since: p.since, avg: p.cost / p.qty, type: o.type, auto: o.auto ? 1 : 0, th: p.th, c0: p.c0, ctx: context(M, P, a, amt) };
      p.cost -= costOut; p.ac -= cA; p.aq = all ? 0 : rq(a.cls, p.aq - qa); p.qty = all ? 0 : rq(a.cls, p.qty - o.qty);
      P.cash += amt - fee - tax; P.fees += fee; P.taxes += tax; P.realized += pnl; P.realA += pnlA; P.trades.push(t);
      if (all) delete P.pos[o.sym];
    }
    o.st = 'filled'; o.fpx = px; o.dd = d; return true;
  }
  const fmtPx = (a, p) => p.toLocaleString('ko-KR', { maximumFractionDigits: a.cls === 'fx' || p < 1000 ? 2 : 0 });

  /* 주문 접수. type: market 시장가 | limit 지정가 | target 목표가 매도 | stop 손절매(매도)·돌파(매수) | sched 예약 */
  MM.placeOrder = function (P, M, q) {
    const a = M.assets[q.sym]; if (!a || !a.active) return { ok: false, msg: '거래할 수 없는 종목입니다.' };
    if (a.d0 > M.day) return { ok: false, msg: '상장 첫 거래일 이후부터 주문할 수 있습니다.' };
    if (MM.CLASS_TIER[a.cls] > P.tier) return { ok: false, msg: `${MM.CLASSES[a.cls]} 거래는 ${MM.TIERS[MM.CLASS_TIER[a.cls]].ko} 단계에서 열립니다.` };
    if (q.side === 'buy' && P.ban && ((P.ban.cls || []).includes(a.cls) || (P.ban.syms || []).includes(q.sym))) return { ok: false, msg: '이 캠페인에서는 매수할 수 없는 자산입니다.' };
    if (q.side === 'buy' && P.arrears > 0) return { ok: false, msg: `미납 유지비 ${Math.round(P.arrears).toLocaleString('ko-KR')}원을 먼저 정리해야 매수할 수 있습니다.` };
    const qty = rq(a.cls, +q.qty); if (!(qty > 0)) return { ok: false, msg: `수량은 ${MM.STEP[a.cls]} 단위로 입력하세요.` };
    const type = q.type === 'target' ? 'limit' : q.type, b = MM.book(M, q.sym), ask = b.asks[0].p, bid = b.bids[0].p, fr = MM.FEES[a.cls][0] * P.feeMul;
    if (q.type !== 'market' && q.type !== 'sched') { const n = a.v.length; let av = 0, k = 0; for (let j = Math.max(0, n - 20); j < n; j++) { av += a.v[j]; k++; } av = k ? av / k : 0; const same = M.v5 ? P.orders.filter(x => x.st === 'open' && x.sym === q.sym && x.side === q.side && x.type !== 'market').reduce((t, x) => t + x.qty, 0) : 0;   // 엔진 5: 같은 종목·같은 방향 대기 주문을 합쳐서 센다(쪼개 내기로 한도를 피할 수 없다)
      if (av > 0 && qty + same > av * 0.25) return { ok: false, msg: `지정가·조건 주문은 하루 평균 거래량의 25%(${Math.floor(av * 0.25).toLocaleString('ko-KR')})까지 낼 수 있습니다 — 더 큰 물량은 나눠 내거나, 가격 충격을 감수하고 시장가로 내야 합니다.` }; }
    const o = { id: ++P.oid, d: M.day, sym: q.sym, side: q.side, type, qty, st: 'open', auto: q.auto ? 1 : 0, th: q.th || null, tg: q.type === 'target' ? 1 : 0 };
    if (type === 'limit') { o.limit = +q.limit; if (!(o.limit > 0)) return { ok: false, msg: '가격을 입력하세요.' }; }
    if (type === 'stop') { o.stop = +q.stop; if (!(o.stop > 0)) return { ok: false, msg: '조건 가격을 입력하세요.' };
      if (q.side === 'sell' && o.stop >= bid) return { ok: false, msg: '손절매 가격은 현재가보다 낮아야 합니다. 더 높은 가격에 팔려면 목표가 매도를 쓰세요.' };
      if (q.side === 'buy' && o.stop <= ask) return { ok: false, msg: '돌파 매수 가격은 현재가보다 높아야 합니다. 더 낮은 가격에 사려면 지정가를 쓰세요.' }; }
    if (type === 'sched') o.day = M.day + Math.max(1, Math.round(+q.days || 1));
    if (q.side === 'sell') { if (MM.availQty(P, M, q.sym) + 1e-9 < qty) return { ok: false, msg: `매도 가능 수량(${MM.availQty(P, M, q.sym)})을 넘었습니다.` }; }
    else { const ref = type === 'market' ? MM.walk(M, q.sym, 'buy', qty).avg : o.limit || o.stop || ask, need = Math.ceil(ref * qty * (1 + fr)); if (need > MM.availCash(P, M)) return { ok: false, msg: `주문 가능 현금이 부족합니다. 필요 ${need.toLocaleString('ko-KR')}원` }; }
    P.orders.push(o);
    if (type === 'market' || (type === 'limit' && (q.side === 'buy' ? o.limit >= ask : o.limit <= bid))) {
      const w = MM.walk(M, q.sym, q.side, qty);
      if (type === 'limit' && (q.side === 'buy' ? w.avg > o.limit : w.avg < o.limit)) return { ok: true, order: o, msg: '호가 잔량이 부족해 대기 주문으로 남습니다.' };
      return exec(P, M, o, w.avg) ? { ok: true, order: o, filled: true, px: w.avg, msg: `${a.ko} ${qty.toLocaleString('ko-KR')} ${q.side === 'buy' ? '매수' : '매도'} 체결 · ${fmtPx(a, w.avg)}원` } : { ok: false, msg: o.why };
    }
    return { ok: true, order: o, msg: type === 'sched' ? `${MM.dateOf(o.day)} 시가에 체결되도록 예약했습니다.` : '주문이 접수되어 대기 중입니다.' };
  };
  MM.cancelOrder = function (P, id, d) { const o = P.orders.find(x => x.id === id); if (o && o.st === 'open') { o.st = 'cancelled'; o.dd = d; return true; } return false; };
  /* 외부 자금 이동(월 적립, 보수 수입, 실물자산·비상장 장부와의 이체). 기준가를 건드리지 않도록 좌수를 조정한다. */
  MM.flow = function (P, M, amt) { const nw = MM.netWorth(P, M), nav = nw > 0 ? nw / P.units : 1000; P.cash += amt; P.netIn += amt; P.units = Math.max(1e-9, P.units + amt / nav); };

  /* 하루가 지난 뒤 장부 갱신: 기업 이벤트 → 배당·이자(전일 보유분) → 대기 주문 → 평가 기록 */
  MM.ledgerDay = function (P, M) {
    const d = M.day, ev = [];
    for (const x of M.today.actions) {
      const p = P.pos[x.sym], a = M.assets[x.sym];
      if (x.type === 'split') { if (p) { p.qty = rq(a.cls, p.qty * x.k); p.aq = rq(a.cls, p.aq * x.k); } P.orders.forEach(o => { if (o.sym === x.sym && o.st === 'open') { o.qty = rq(a.cls, o.qty * x.k); if (o.limit) o.limit /= x.k; if (o.stop) o.stop /= x.k; } }); continue; }
      P.orders.forEach(o => { if (o.sym === x.sym && o.st === 'open') { o.st = 'cancelled'; o.why = '상장폐지'; o.dd = d; } });
      if (!p) continue;
      const px = x.type === 'cashout' ? x.px : 0, amt = Math.round(px * p.qty), pnl = amt - p.cost, pnlA = Math.round((amt * p.aq) / p.qty) - p.ac;
      P.cash += amt; P.realized += pnl; P.realA += pnlA;
      P.trades.push({ id: ++P.tid, oid: 0, d, sym: x.sym, side: 'sell', qty: p.qty, px, amt, fee: 0, tax: 0, pnl, pnlA, held: d - p.since, since: p.since, avg: p.cost / p.qty, type: x.type, th: p.th, c0: p.c0, ctx: context(M, P, a, amt) });
      ev.push({ t: x.type === 'cashout' ? 'ok' : 'bad', k: 'corp', sym: x.sym, m: x.type === 'cashout' ? `${a.ko} 인수 완료 — 주당 ${Math.round(px).toLocaleString('ko-KR')}원 현금 수령` : `${a.ko} 상장폐지 — 보유분 전액 손실` });
      delete P.pos[x.sym];
    }
    for (const dv of M.today.divs) {
      if (P.paid[dv.id]) continue; P.paid[dv.id] = 1;                  // 중복 지급 방지
      const p = P.pos[dv.sym]; if (!p || p.since >= d) continue;
      const gross = Math.round(p.qty * dv.per), tax = Math.round(gross * 0.154), net = gross - tax, netA = Math.round((net * p.aq) / p.qty);
      P.cash += net; P.income += net; P.incomeA += netA; P.incomeLog.push({ d, sym: dv.sym, kind: dv.cpn ? '이자' : '배당', gross, tax, net });
      ev.push({ t: 'ok', k: 'div', sym: dv.sym, net, m: `${M.assets[dv.sym].ko} ${dv.cpn ? '이자' : '배당금'} ${net.toLocaleString('ko-KR')}원 입금` });
    }
    if (M.v5) { P.cashSum = (P.cashSum || 0) + Math.max(P.cash, 0); P.cashN = (P.cashN || 0) + 1; }   // 엔진 5: 예탁금 이자는 한 달 평균 잔고로 준다(지급일 하루만 현금으로 바꿔 두는 요령 차단)
    if (d % 21 === 0 && !P.paid['int:' + d]) { P.paid['int:' + d] = 1; const base = M.v5 && P.cashN ? P.cashSum / P.cashN : Math.max(P.cash, 0); if (M.v5) { P.cashSum = 0; P.cashN = 0; } const gross = Math.round((base * Math.max(M.macro.r - 1, 0.1)) / 100 / 12), net = Math.round(gross * 0.846); if (net > 0) { P.cash += net; P.income += net; P.incomeC = (P.incomeC || 0) + net; P.incomeLog.push({ d, sym: 'CASH', kind: '예탁금 이자', gross, tax: gross - net, net }); } }
    for (const o of P.orders) {
      if (o.st !== 'open') continue;
      const a = M.assets[o.sym], i = MM.barAt(a, d); if (i < 0) continue;
      const op = a.o[i], hi = a.h[i], lo = a.l[i], t = MM.spreadOf(a, op); let px = null;
      if (o.type === 'limit') { if (o.side === 'buy' && lo <= o.limit) px = Math.min(o.limit, op); else if (o.side === 'sell' && hi >= o.limit) px = Math.max(o.limit, op); }
      else if (o.type === 'stop') { if (o.side === 'sell' && lo <= o.stop) px = Math.max(t, Math.min(o.stop, op) - t); else if (o.side === 'buy' && hi >= o.stop) px = Math.max(o.stop, op) + t; }
      else if (o.type === 'sched') { if (d >= o.day) { px = o.side === 'buy' ? op + t : op; if (M.v5) { const w = MM.walk(M, o.sym, o.side, o.qty); px = (op * w.avg) / a.last; } } }   // 엔진 5: 예약 주문도 시가 기준으로 호가창·대량 주문 충격을 똑같이 맞는다
      if (px == null) continue;
      const ok = exec(P, M, o, px);
      ev.push({ t: ok ? 'ok' : 'bad', k: 'fill', sym: o.sym, side: o.side, m: ok ? `${a.ko} ${o.qty.toLocaleString('ko-KR')} ${o.side === 'buy' ? '매수' : '매도'} 체결 · ${fmtPx(a, px)}원` : `${a.ko} 주문 거부 — ${o.why}` });
    }
    if (P.trades.length > 520) P.trades = P.trades.slice(-480); if (P.incomeLog.length > 420) P.incomeLog = P.incomeLog.slice(-380);
    if (P.orders.length > 300) P.orders = P.orders.filter(o => o.st === 'open').concat(P.orders.filter(o => o.st !== 'open').slice(-150)).sort((a, b) => a.id - b.id);
    return ev;
  };
  MM.markDay = function (P, M) { const nw = Math.round(MM.netWorth(P, M)); P.eq.push({ d: M.day, nw, nav: nw / P.units }); };

  MM.audit = function (P, M) {
    const err = []; let cost = 0;
    for (const s in P.pos) { const p = P.pos[s]; cost += p.cost; if (!(p.qty > 0)) err.push('수량 0 이하: ' + s); if (p.cost < 0 || p.ac < -0.5 || p.ac > p.cost + 0.5 || p.aq > p.qty + 1e-9) err.push('로트 불일치: ' + s); }
    const lhs = P.cash + cost, rhs = P.netIn + P.realized - P.fees - P.taxes + P.income;
    if (Math.abs(lhs - rhs) > 0.5) err.push(`장부 불일치: ${lhs} ≠ ${rhs}`);
    if (P.cash < -0.5) err.push('현금 음수');
    const ids = new Set(); for (const t of P.trades) { if (t.oid && ids.has(t.oid)) err.push('중복 체결: 주문 ' + t.oid); if (t.oid) ids.add(t.oid); }
    const dv = new Set(); for (const x of P.incomeLog) { const k = x.d + '|' + x.sym + '|' + x.kind; if (dv.has(k)) err.push('중복 지급: ' + k); dv.add(k); }
    return err;
  };
})(typeof window !== 'undefined' ? window : globalThis);
