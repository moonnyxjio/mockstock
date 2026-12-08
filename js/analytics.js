/* MARKET MASTERS — 분석 계층: 기술지표, 재무비율, 성과 통계, 시나리오 충격. 모두 공개 데이터에서 계산. */
(function (root) {
  const MM = root.MM, TAX = 0.22;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const sum = (a, k) => a.reduce((s, x) => s + (k ? x[k] : x), 0);
  const mean = a => (a.length ? sum(a) / a.length : 0);
  const sd = a => { if (a.length < 2) return 0; const m = mean(a); return Math.sqrt(a.reduce((s, x) => s + (x - m) * (x - m), 0) / (a.length - 1)); };
  MM.stat = { mean, sd, sum };

  /* ── 기술지표 (입력과 같은 길이, 계산 불가 구간은 null) */
  MM.sma = (c, n) => { const o = new Array(c.length).fill(null); let s = 0; for (let i = 0; i < c.length; i++) { s += c[i]; if (i >= n) s -= c[i - n]; if (i >= n - 1) o[i] = s / n; } return o; };
  MM.ema = (c, n) => { const o = new Array(c.length).fill(null), k = 2 / (n + 1); let e = null; for (let i = 0; i < c.length; i++) { if (c[i] == null) continue; e = e == null ? c[i] : c[i] * k + e * (1 - k); o[i] = e; } return o; };
  MM.rsi = (c, n = 14) => { const o = new Array(c.length).fill(null); let g = 0, l = 0; for (let i = 1; i < c.length; i++) { const d = c[i] - c[i - 1], up = Math.max(d, 0), dn = Math.max(-d, 0); if (i <= n) { g += up / n; l += dn / n; } else { g = (g * (n - 1) + up) / n; l = (l * (n - 1) + dn) / n; } if (i >= n) o[i] = l === 0 ? 100 : 100 - 100 / (1 + g / l); } return o; };
  MM.macd = (c, f = 12, s = 26, g = 9) => { const a = MM.ema(c, f), b = MM.ema(c, s), m = c.map((_, i) => (i >= s - 1 ? a[i] - b[i] : null)), sig = MM.ema(m, g); return { m, sig, hist: m.map((x, i) => (x != null && sig[i] != null && i >= s + g - 2 ? x - sig[i] : null)) }; };
  MM.boll = (c, n = 20, k = 2) => { const mid = MM.sma(c, n), up = [], lo = []; for (let i = 0; i < c.length; i++) { if (mid[i] == null) { up.push(null); lo.push(null); continue; } let v = 0; for (let j = i - n + 1; j <= i; j++) v += (c[j] - mid[i]) ** 2; const s = Math.sqrt(v / n); up.push(mid[i] + k * s); lo.push(mid[i] - k * s); } return { mid, up, lo }; };
  const rets = c => { const r = []; for (let i = 1; i < c.length; i++) r.push(c[i] / c[i - 1] - 1); return r; };
  const mddOf = v => { let pk = -Infinity, m = 0; for (const x of v) { if (x > pk) pk = x; m = Math.min(m, x / pk - 1); } return m; };
  MM.rets = rets; MM.mddOf = mddOf;
  const curve0 = function (v, rfAnnual) {
    const r = rets(v), n = r.length, tot = v[n] / v[0] - 1, s = sd(r) * Math.sqrt(252), rf = (rfAnnual || 0) / 100;
    return { ret: tot, cagr: n > 20 ? Math.pow(1 + tot, 252 / n) - 1 : null, vol: n >= 20 ? s : null, mdd: n >= 20 ? mddOf(v) : null, sharpe: n >= 60 && s > 0 ? ((mean(r) - rf / 252) * 252) / s : null, n };
  };
  /* 성능(PERF 1): 같은 배열 · 같은 값이면 계산 결과를 다시 쓴다 — 결과는 처음 계산과 똑같다(같은 함수, 같은 입력).
     라이벌 기준가(r.nav)처럼 날마다 끝에만 붙는 배열을 하루에도 여러 번(머리줄 · HOME · 순위) 처음부터 다시 훑던 비용. 배열 길이 · 처음 · 끝 두 값 · 금리가 같아야 다시 쓴다 */
  const curveMemo = new WeakMap();
  MM.curveStats = function (v, rfAnnual) {
    if (!Array.isArray(v) || v.length < 3) return curve0(v, rfAnnual);
    const n = v.length, m = curveMemo.get(v);
    if (m && m.n === n && m.a === v[0] && m.y === v[n - 2] && m.z === v[n - 1] && m.rf === rfAnnual) return Object.assign({}, m.res);
    const res = curve0(v, rfAnnual); curveMemo.set(v, { n, a: v[0], y: v[n - 2], z: v[n - 1], rf: rfAnnual, res }); return Object.assign({}, res);
  };

  /* ── 재무비율: 공시된 최근 4분기(TTM) 기준 */
  MM.ratios = function (M, sym) {
    const co = M.cos[sym], a = M.assets[sym], f = co.fin, n = f.length, l4 = f.slice(-4), p4 = n >= 8 ? f.slice(-8, -4) : [], last = f[n - 1], y1 = f[n - 5] || last;
    const rev = sum(l4, 'rev'), ni = sum(l4, 'ni'), ebit = sum(l4, 'ebit'), da = sum(l4, 'da'), gp = sum(l4, 'gp'), fcf = sum(l4, 'fcf'), dps = sum(l4, 'dps'), cfo = sum(l4, 'cfo');
    const sh = co.shares, px = a.last, cap = px * sh, eps = ni / sh, bps = last.equity / sh, avgEq = (last.equity + y1.equity) / 2, avgA = (last.assets + y1.assets) / 2, ebitda = ebit + da;
    return { px, cap, sh, eps, bps, rev, ni, ebit, ebitda, gp, fcf, cfo, dps, netDebt: last.debt - last.cash,
      per: eps > 0 ? px / eps : null, pbr: bps > 0 ? px / bps : null, psr: cap / rev, roe: avgEq > 0 ? ni / avgEq : null, roa: ni / avgA,
      evEbitda: ebitda > 0 ? (cap + last.debt - last.cash) / ebitda : null, debtR: last.equity > 0 ? last.liab / last.equity : null, dy: dps / px,
      growth: p4.length === 4 ? rev / sum(p4, 'rev') - 1 : null, opm: ebit / rev, gpm: gp / rev, nm: ni / rev };
  };
  MM.sectorMedian = function (M, sec, key) {
    const v = M.stocks.filter(s => M.assets[s].active && M.cos[s].sec === sec).map(s => MM.ratios(M, s)[key]).filter(x => x != null).sort((a, b) => a - b);
    return v.length ? v[v.length >> 1] : null;
  };
  MM.priceStats = function (a) {
    const c = a.c, n = c.length, r = k => (n > k ? c[n - 1] / c[n - 1 - k] - 1 : null);
    const rr = rets(c.slice(-61)), v = a.v.slice(-20);
    return { r1: r(1), r5: r(5), r21: r(21), r63: r(63), r252: r(252), vol: rr.length >= 20 ? sd(rr) * Math.sqrt(252) : null, avgVol: mean(v), hi52: Math.max(...a.h.slice(-252)), lo52: Math.min(...a.l.slice(-252)) };
  };
  MM.sectorPerf = function (M, days) {
    const out = {};
    for (const s of M.stocks) { const a = M.assets[s], co = M.cos[s], n = a.c.length; if (!a.active || n <= days) continue; const cap = a.last * co.shares, r = a.c[n - 1] / a.c[n - 1 - days] - 1; const o = (out[co.sec] = out[co.sec] || { cap: 0, w: 0, n: 0 }); o.cap += cap; o.w += cap * r; o.n++; }
    for (const k in out) out[k].ret = out[k].w / out[k].cap;
    return out;
  };

  /* ── 공포·탐욕 지수: 모멘텀, 상승 종목 비율, 변동성, 안전자산 선호, 신용 */
  MM.fearGreed = function (M) {
    const c = M.idx.ALL.c, n = c.length, A = M.assets, r20 = a => { const k = a.c.length; return k > 20 ? a.c[k - 1] / a.c[k - 21] - 1 : 0; };
    const mom = (c[n - 1] / mean(c.slice(-125)) - 1) / 0.08;
    let up = 0, tot = 0; for (const s of M.stocks) { const a = A[s]; if (!a.active || a.c.length < 20) continue; tot++; if (a.last > mean(a.c.slice(-20))) up++; }
    const breadth = (up / Math.max(tot, 1) - 0.5) * 3;
    const ri = rets(c.slice(-251)), vol = -(sd(ri.slice(-20)) / (sd(ri) || 1) - 1) * 1.5;
    const haven = (c[n - 1] / c[n - 21] - 1 - r20(A.B10)) / 0.06, credit = (r20(A.HYBB) - r20(A.KTB3)) / 0.02;
    const comps = [['주가 모멘텀', mom], ['상승 종목 비율', breadth], ['변동성', vol], ['안전자산 선호', haven], ['신용 스프레드', credit]].map(([k, v]) => ({ k, v: clamp(v, -1.5, 1.5) }));
    const score = Math.round(50 + 50 * Math.tanh(mean(comps.map(x => x.v))));
    return { score, label: score < 25 ? '극단적 공포' : score < 45 ? '공포' : score < 55 ? '중립' : score < 75 ? '탐욕' : '극단적 탐욕', comps };
  };

  /* ── 계좌 성과: 기준가(NAV) 기준이라 입출금의 영향을 받지 않는다 */
  /* 성능(PERF 1): 계좌 기준가 곡선 통계 · 지수 최대낙폭은 입력(기록 길이 · 처음 · 중간 · 직전 · 지금 기준가 · 금리 / 날짜)이 같으면 다시 쓴다 — 머리줄 · HOME · 순위가 하루에 7번 부르던 30년치(7,560개) 곡선 계산 */
  const perfMemo = new WeakMap();
  MM.perf = function (P, M) {
    const e = P.eq, n = e.length, nw = MM.netWorth(P, M), nav = nw / P.units, idx = M.idx.ALL.c, rf = Math.max(M.macro.r - 1, 0), bm = idx[M.day] / idx[P.startDay] - 1;
    let pm = perfMemo.get(e); const fp = n > 1 ? [n, e[0].nav, e[n >> 1].nav, e[n - 2].nav, nav, rf] : null;
    let st; if (fp && pm && pm.fp.every((x, i) => x === fp[i])) st = Object.assign({}, pm.st); else { const v = e.map(x => x.nav); v[n - 1] = nav; st = MM.curveStats(v, rf); if (fp) { pm = Object.assign(pm || {}, { fp, st: Object.assign({}, st) }); perfMemo.set(e, pm); } }
    const bk = M.day + ':' + P.startDay + ':' + idx.length; let bmMdd = null; if (n > 20) { if (pm && pm.bk === bk) bmMdd = pm.bmMdd; else { bmMdd = mddOf(idx.slice(P.startDay, M.day + 1)); if (pm) { pm.bk = bk; pm.bmMdd = bmMdd; } } }
    let unreal = 0; for (const s in P.pos) unreal += P.pos[s].qty * M.assets[s].last - P.pos[s].cost;
    return { nw, nav, total: nav / 1000 - 1, day: n > 1 ? nav / e[n - 2].nav - 1 : 0, dayAmt: n > 1 ? e[n - 2].nw * (nav / e[n - 2].nav - 1) : 0, bm, excess: nav / 1000 - 1 - bm, unreal, realizedNet: P.realized - P.fees - P.taxes,
      gain: nw - P.netIn, mdd: st.mdd, vol: st.vol, sharpe: st.sharpe, cagr: st.cagr, n: n - 1, bmMdd };
  };
  MM.phaseTable = function (M) {
    const h = M.mh, A = M.assets, series = [['MM 종합', M.idx.ALL.c], ['MM 테크', M.idx.TEC.c], ['MM 밸류', M.idx.VAL.c], ['국채10년', A.B10.c], ['금', A.GOLD.c], ['원유', A.OIL.c], ['달러', A.USD.c]], out = {};
    for (let k = 1; k < h.d.length; k++) { const ph = h.phase[k], o = (out[ph] = out[ph] || { n: 0, r: series.map(() => 0) }); o.n++; series.forEach((s, i) => { o.r[i] += s[1][h.d[k]] / s[1][h.d[k - 1]] - 1; }); }
    return { names: series.map(s => s[0]), rows: out };
  };
  /* 업종 지수 수익률(시가총액 가중, 배당 제외): d0 종가 → d1 종가 */
  MM.sectorRet = function (M, sec, d0, d1) { let a = 0, b = 0; for (const s of M.stocks) { const x = M.assets[s]; if (M.cos[s].sec !== sec) continue; const i0 = d0 - x.d0, i1 = Math.min(d1 - x.d0, x.c.length - 1); if (i0 < 0 || i1 <= i0) continue; const w = x.c[i0] * M.cos[s].shares; a += w; b += w * (x.c[i1] / x.c[i0]); } return a ? b / a - 1 : 0; };

  MM.dcf = function ({ fcf, g, years, gT, wacc, netDebt, shares }) {
    if (wacc <= gT) return null; const rows = []; let cf = fcf, pv = 0;
    for (let t = 1; t <= years; t++) { cf *= 1 + g * (1 - (t - 1) / years) + (gT * (t - 1)) / years; const d = cf / Math.pow(1 + wacc, t); pv += d; rows.push({ t, cf, pv: d }); }
    const tv = (cf * (1 + gT)) / (wacc - gT), pvTv = tv / Math.pow(1 + wacc, years), ev = pv + pvTv;
    return { rows, tv, pvTv, ev, eq: ev - netDebt, per: (ev - netDebt) / shares, tvShare: pvTv / ev };
  };
  /* 시나리오 충격: 엔진이 쓰는 것과 같은 민감도 계수로 보유 자산별 1차 근사 */
  MM.SCEN = {
    recession: { ko: '경기 침체', dy: -2.5, dr: -1.5, oil: -0.3, sent: -0.15, fx: 0.08, gold: 0.1, hy: 3, crypto: -0.45, note: '산출갭 −2.5%p, 기준금리 −1.5%p, 유가 −30%, 위험회피 −15%, 원화 약세 8%, 하이일드 스프레드 +3%p' },
    rate: { ko: '금리 급등', dy: -0.5, dr: 2, oil: 0, sent: -0.08, fx: -0.03, gold: -0.06, hy: 1, crypto: -0.25, note: '기준금리 +2%p, 산출갭 −0.5%p, 위험회피 −8%, 하이일드 스프레드 +1%p' },
    oil: { ko: '유가 급등', dy: -1, dr: 0.5, oil: 0.5, sent: -0.07, fx: 0.05, gold: 0.06, hy: 1, crypto: -0.1, note: '유가 +50%, 산출갭 −1%p, 기준금리 +0.5%p, 원화 약세 5%' }
  };
  const PASS = { 3: 0.8, 5: 0.7, 10: 0.6, 30: 0.5 };
  MM.shock = function (M, sym, sc) {
    const a = M.assets[sym], dy10 = sc.dr * 0.6;
    const stock = s => {
      const co = M.cos[s], p = co.p, r = MM.ratios(M, s), last = co.fin[co.fin.length - 1];
      const dRev = p.cyc * 0.03 * sc.dy + (p.oilRev || 0) * Math.log(1 + sc.oil) + p.exp * 0.5 * sc.fx + (p.rateRev || 0) * sc.dr;
      let dMargin = p.cyc * 0.012 * sc.dy - (p.oilCost || 0) * sc.oil;
      const dNI = (dRev * r.rev * (r.gpm - 0.45 * (r.gpm - r.opm)) + dMargin * r.rev - (last.debt - last.cash) * sc.dr / 100) * (1 - TAX);
      const e = clamp(dNI / Math.max(Math.abs(r.ni), 0.02 * r.rev), -0.75, 0.6);
      return Math.max(-0.95, Math.exp((-p.dur * dy10) / 100 + p.beta * sc.sent + p.oil * 0.5 * Math.log(1 + sc.oil)) * (1 + co.w * e) - 1);
    };
    const basket = e => { let w = 0, v = 0; for (const s of M.stocks) { const co = M.cos[s]; if (!M.assets[s].active) continue; if (e.syms ? !e.syms.includes(s) : e.secs && !e.secs.includes(co.sec)) continue; const wt = e.syms ? 1 : M.assets[s].last * co.shares; w += wt; v += wt * stock(s); } return w ? v / w : 0; };
    const bond = b => { const def = MM.BONDS.find(x => x.sym === b.sym), y2 = b.y + sc.dr * PASS[b.T] + (def.spread === 'hy' ? sc.hy : def.spread === 'ig' ? sc.hy * 0.25 : 0); return MM.bondPx(b.cpn, Math.max(0.1, y2), b.T) / b.last - 1; };
    if (a.cls === 'stock') return stock(sym);
    if (a.cls === 'bond') return bond(a);
    if (a.cls === 'fx') return sc.fx;
    if (a.cls === 'crypto') return sc.crypto;
    if (a.cls === 'cmd') { const u = sym === 'OIL' ? sc.oil : sym === 'GOLD' ? sc.gold : sym === 'SILV' ? 0.7 * sc.gold + 0.02 * sc.dy : sym === 'COPR' ? 0.05 * sc.dy : sym === 'NGAS' ? 0.25 * sc.oil : sym === 'LITH' ? 0.04 * sc.dy : 0; return (1 + u) * (1 + sc.fx) - 1; }
    const all = { secs: null };
    /* 8.7.7: 신규 상장(ipo — 내 회사 · 세계 NPC 회사의 상장 주식)은 재무 모형(M.cos)이 없다 → 상장 주식 전체 바스켓(베타 1)으로 근사한다.
       예전에는 ETF 표에서 찾다가 없어서 오류가 났고, 이런 종목을 보유하면 PORTFOLIO › 위험 분석이 그려지지 않아 포트폴리오 화면이 열리지 않았다. */
    if (a.cls === 'ipo' || (a.cls === 'stock' && !M.cos[sym])) return Math.max(-0.95, basket(all));
    const e = MM.ETFS.find(x => x.sym === sym); if (!e) return Math.max(-0.95, basket(all));
    return e.kind === 'eq' ? basket(e) : e.kind === 'bond' ? bond(M.assets[e.under]) : e.kind === 'cmd' ? (1 + sc.gold) * (1 + sc.fx) - 1 : Math.max(-0.95, e.mult * basket(all));
  };

  /* 거래 기록 기반 실수 분석 */
  MM.mistakes = function (P, M) {
    const out = [], buys = P.trades.filter(t => t.side === 'buy' && !t.auto), sells = P.trades.filter(t => t.side === 'sell' && t.oid), nw = MM.netWorth(P, M), hs = MM.holdings(P, M);
    const cost = P.fees + P.taxes; if (cost / P.netIn > 0.005) out.push({ t: '거래 비용 누적', sev: cost / P.netIn > 0.015 ? 3 : 2, d: `수수료와 세금으로 ${Math.round(cost).toLocaleString('ko-KR')}원(원금의 ${((cost / P.netIn) * 100).toFixed(2)}%)을 썼습니다. 잦은 매매는 수익과 무관하게 확실한 비용을 만듭니다.` });
    if (hs.length && hs[0].val / nw > 0.4) out.push({ t: '한 종목 집중', sev: hs[0].val / nw > 0.6 ? 3 : 2, d: `${hs[0].a.ko} 비중이 ${((hs[0].val / nw) * 100).toFixed(0)}%입니다. 한 번의 실적 쇼크가 계좌 전체를 흔들 수 있습니다.` });
    const chase = buys.filter(t => t.ctx && t.ctx.r5 > 0.15); if (chase.length >= 2) out.push({ t: '급등 후 추격 매수', sev: 2, d: `5일간 15% 넘게 오른 뒤 매수한 거래가 ${chase.length}건입니다. 이미 호재가 반영된 가격일 수 있습니다.` });
    const rich = buys.filter(t => t.ctx && t.ctx.per && t.ctx.secPer && t.ctx.per > 2 * t.ctx.secPer); if (rich.length) out.push({ t: '업종 대비 고평가 매수', sev: 1, d: `매수 시점 PER이 업종 중앙값의 2배를 넘은 거래가 ${rich.length}건입니다. 높은 성장 기대가 실현되어야 정당화됩니다.` });
    const panic = sells.filter(t => t.pnl < 0 && t.ctx && t.ctx.r5 < -0.1); if (panic.length) out.push({ t: '급락 직후 손실 매도', sev: 2, d: `5일간 10% 넘게 내린 직후 손실을 확정한 거래가 ${panic.length}건입니다. 하락 이유가 기업가치 훼손인지 일시적 심리인지 먼저 구분해 보세요.` });
    const quick = sells.filter(t => t.held != null && t.held <= 3); if (quick.length >= 3) out.push({ t: '초단기 매매 반복', sev: 1, d: `보유 3일 이내 매도가 ${quick.length}건입니다. 단기 변동은 대부분 예측하기 어려운 잡음입니다.` });
    const lev = hs.filter(h => h.sym === 'INV'); if (lev.length && lev.some(h => M.day - P.pos[h.sym].since > 40)) out.push({ t: '인버스 장기 보유', sev: 2, d: '일간 수익률을 추종하는 상품은 보유 기간이 길수록 변동성 잠식으로 기초지수와 괴리가 커집니다.' });
    return out;
  };
})(typeof window !== 'undefined' ? window : globalThis);
