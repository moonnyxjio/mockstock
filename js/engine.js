/* MARKET MASTERS — 시장 엔진 (DOM 비의존). 시드와 게임 설정이 같으면 시장·사건·라이벌이 완전히 같게 재현된다.
   시장은 플레이어의 주문과 무관하게 움직이므로, 저장 데이터에는 시드·설정·경과일만 있으면 전체를 복원할 수 있다. */
(function (root) {
  const MM = root.MM;
  MM.ENGINE_VER = 1;
  const H = (MM.HIST = 504), Q = 63, MO = 21;
  const FX0 = 1350, OIL0 = 78, Y10_0 = 3.45, R0 = 2.75, TAX = 0.22;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const pad = n => (n < 10 ? '0' : '') + n;

  MM.rng = function (seed) {
    let a = seed >>> 0, spare = null;
    const u = () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    return { u, n() { if (spare !== null) { const s = spare; spare = null; return s; } let x = 0; while (x === 0) x = u(); const y = u(), r = Math.sqrt(-2 * Math.log(x)); spare = r * Math.sin(6.283185307179586 * y); return r * Math.cos(6.283185307179586 * y); },
      range: (lo, hi) => lo + (hi - lo) * u(), chance: p => u() < p, pick: arr => arr[Math.floor(u() * arr.length)], st: () => [a | 0, spare] };
  };
  /* 난수 흐름. 엔진 1(옛 저장)은 모든 흐름이 하나의 난수를 공유한다. 엔진 2는 거시경제·금융시장·사건·뉴스·초기 설정·기업별로 나뉘어 한쪽이 몇 번 뽑든 다른 쪽이 흔들리지 않는다 */
  const hs = (...xs) => { let h = 2166136261; for (const x of xs) { const t = String(x); for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); h = Math.imul(h ^ 0x9e3779b9, 2246822519); } return h >>> 0; };
  const STREAMS = ['mac', 'mkt', 'ev', 'news', 'init'];
  const best = (arr, f) => { let b = null, bv = -1; for (const x of arr) { const v = f(x); if (v > bv) { bv = v; b = x; } } return b; };
  const kr = (M, ...k) => MM.rng(hs(M.seed, 'ev', ...k));          // 엔진 2의 사건: 날짜·사건마다 따로 뽑는다. 사건이 몇 번 일어났든 다른 날의 사건이 밀리지 않는다
  const rc = (M, sym) => (M.v2 ? M.RC[sym] || (M.RC[sym] = MM.rng(hs(M.seed, 'co', sym))) : M.R);
  MM.rngState = function (M) { if (!M.v2) return { one: M.R.st() }; const o = { co: {} }; STREAMS.forEach(k => (o[k] = M.RS[k].st())); Object.keys(M.RC).sort().forEach(k => (o.co[k] = M.RC[k].st())); return o; };
  /* 가상 달력: 1년 = 252거래일 = 12개월 × 21일, 분기 = 63일 */
  MM.dateOf = d => { const y = 2025 + Math.floor(d / 252), j = ((d % 252) + 252) % 252; return y + '-' + pad(Math.floor(j / 21) + 1) + '-' + pad(1 + Math.floor(((j % 21) * 4) / 3)); };
  MM.qLabel = qi => (2025 + Math.floor(qi / 4)) + ' Q' + ((((qi % 4) + 4) % 4) + 1);
  MM.tick = p => (p < 2000 ? 1 : p < 5000 ? 5 : p < 20000 ? 10 : p < 50000 ? 50 : p < 200000 ? 100 : p < 500000 ? 500 : 1000);
  const rTick = p => { const t = MM.tick(p); return Math.max(t, Math.round(p / t) * t); };
  MM.roundPx = (a, p) => (a.cls === 'stock' ? rTick(p) : a.cls === 'etf' ? Math.max(5, Math.round(p / 5) * 5) : a.cls === 'fx' || (a.cls === 'crypto' && p < 1000) ? Math.max(0.01, Math.round(p * 100) / 100) : Math.max(1, Math.round(p)));
  MM.bondPx = (c, y, T) => { const n = 4 * T, v = 1 / (1 + y / 400); const vn = Math.pow(v, n); return 10000 * ((c / y) * (1 - vn) + vn); };
  const jo = (w, a, b) => { const c = w.charCodeAt(w.length - 1); return w + (c >= 0xac00 && c <= 0xd7a3 ? ((c - 0xac00) % 28 ? a : b) : b); };
  MM.jo = jo;
  function news(M, type, sev, head, body, syms, o) { const n = Object.assign({ id: ++M.nid, d: M.day, type, sev, head, body, syms: syms || [] }, o || {}); M.news.push(n); if (M.v3) n.syms.forEach(s => { const co = M.cos[s]; if (co) co.attIn = Math.min(1, (co.attIn || 0) + 0.15 * (sev || 1)); }); return n; }   // 엔진 3: 기사에 나온 기업은 주목받는다
  const eok = v => Math.round(v / 1e8).toLocaleString('ko-KR');
  const pct = (v, d = 1) => (v >= 0 ? '+' : '') + (v * 100).toFixed(d) + '%';
  const phaseKo = M => MM.PHASES.find(p => p.key === M.macro.phase).ko;

  function mkAsset(M, sym, cls, ko, last, extra) { const a = Object.assign({ sym, cls, ko, d0: M.day + 1, o: [], h: [], l: [], c: [], v: [], last, active: true }, extra); M.assets[sym] = a; M.order.push(sym); return a; }
  function pushBar(M, a, close, sig, vol, lim) {
    const R = a.cls === 'stock' ? rc(M, a.sym) : M.RS.mkt, prev = a.last; close = MM.roundPx(a, close);
    let open = prev * (1 + (close / prev - 1) * 0.25 + R.n() * sig * 0.3), hi = Math.max(open, close) * (1 + Math.abs(R.n()) * sig * 0.5), lo = Math.min(open, close) * (1 - Math.abs(R.n()) * sig * 0.5);
    if (lim) { hi = Math.min(hi, prev * 1.3); lo = Math.max(lo, prev * 0.7); open = clamp(open, lo, hi); }
    open = MM.roundPx(a, open); hi = Math.max(MM.roundPx(a, hi), open, close); lo = Math.min(MM.roundPx(a, lo), open, close);
    a.o.push(open); a.h.push(hi); a.l.push(lo); a.c.push(close); a.v.push(vol); a.last = close;
  }

  /* 공개된 거시 변수로 설명되는 매출·마진 요인. 애널리스트는 이 중 70%를 분기 중에 전망에 반영한다. */
  const mfOf = (p, mac) => (1 + p.cyc * 0.03 * mac.y) * (1 + p.exp * 0.5 * (mac.fx / FX0 - 1)) * Math.pow(mac.oil / OIL0, p.oilRev || 0) * (1 + (p.rateRev || 0) * (mac.r - R0)) * (1 + Math.max(p.geo, 0) * 0.04 * mac.geo);
  const maOf = (p, mac) => { let g = p.cyc * 0.012 * mac.y - (p.oilCost || 0) * (mac.oil / OIL0 - 1); if (p.cmd) for (const k in p.cmd) if (mac.cmd[k]) g -= p.cmd[k] * (mac.cmd[k] - 1); return g; };
  const SEEN = 0.7, SEENC = 0.5;         // 애널리스트는 경쟁 구도 변화의 절반을 실적 발표 전에 전망에 반영한다

  /* ───────── 기업 ───────── */
  function initCo(M, def, firstDayNoise) {
    const p = Object.assign({}, MM.SECTORS[def.sec], def), R = rc(M, def.sym);
    const g = def.g, back = Math.pow(1 + g / 4, 4), revQ0 = (def.rev * 1e8) / 4 / back;
    const assets = (revQ0 * 4) / p.at, equity = assets / (1 + p.lev), liab = assets - equity, loss = def.om < 0;
    const cash = assets * (loss ? 0.4 : def.sec === 'FIN' ? 0.08 : 0.13);
    const co = { sym: def.sym, sec: def.sec, arch: def.arch, p, g, g0: g, gm: def.gm, payout: def.pay || 0, revTrend: revQ0, lastRev: revQ0 / (1 + g / 4),
      fixedOpex: (def.gm - def.om) * revQ0 * 0.55, varOpex: (def.gm - def.om) * 0.45, debt: liab * p.ds, opLiab: liab * (1 - p.ds), cash, nca: assets - cash,
      spread: 0.015 + 0.004 * Math.min(p.lev, 3), nwcR: def.sec === 'FIN' ? 0 : 0.1, revSig: 0.006 + p.sig * 0.35, gmSig: clamp(0.06 * Math.abs(def.om), 0.0015, 0.006), eqR0: 1 / (1 + p.lev),
      fin: [], pending: null, relDay: -1, lossStreak: 0, oneOff: 0, xfin: 0, xinv: 0, rescued: false, shares: 1, m: 0, jump: 0, deal: null,
      om0: def.om, tmp: 1, tmpGm: 0, comp: 1, cpPrev: 1, cpNews: 1, tech: clamp(def.tech + Math.round(R.range(-1.2, 1.2)), 1, 5), mgmt: clamp(def.mgmt + Math.round(R.range(-1.2, 1.2)), 1, 5), bias: def.bias || 0, hype: false, turnP: 0, turnQ: -1 };
    co.daRate = (0.7 * p.capex * revQ0) / co.nca;
    const qNow = Math.floor((M.day + 1) / Q);
    for (let k = 4; k >= 1; k--) { const f = closeQuarter(M, co, qNow - k, M.qtd, true); f.rel = M.day; co.fin.push(f); }
    const last = co.fin[co.fin.length - 1], nm4 = co.fin.reduce((s, f) => s + f.ni, 0) / co.fin.reduce((s, f) => s + f.rev, 0);
    co.gHat = g; co.expRev = last.rev * (1 + g / 4); co.nmExp = nm4; co.expDay = M.day + 1; co.mfPrev = last.mf; co.maPrev = last.ma;
    co.nmLT = def.nmLT != null ? def.nmLT : nm4; co.w = def.w != null ? def.w : 0.75;
    const nmS = Math.max(co.w * co.nmExp + (1 - co.w) * co.nmLT, 0.01);
    co.shares = Math.round((co.expRev * 4 * nmS * def.pe) / def.px); co.pe = (def.px * co.shares) / (co.expRev * 4 * nmS);
    co.fin.forEach(f => { f.shares = co.shares; f.dps = 0; });
    co.m = co.bias + R.n() * 0.07 + (firstDayNoise || 0);
    M.cos[def.sym] = co;
    const a = mkAsset(M, def.sym, 'stock', def.ko, def.px, { sec: def.sec });
    a.last = MM.roundPx(a, fairOf(M, co) * Math.exp(co.m)); M.stocks.push(def.sym);
    return co;
  }
  function closeQuarter(M, co, qi, mac, pre) {
    const p = co.p, R = rc(M, co.sym);
    const mf = mfOf(p, mac), ma = maOf(p, mac), rev = co.revTrend * co.tmp * (M.v2 ? co.comp : 1) * mf * (1 + R.n() * co.revSig), gm = clamp(co.gm + co.tmpGm + ma + R.n() * co.gmSig, -0.3, 0.92);
    co.tmp = 1 + (co.tmp - 1) * 0.6; co.tmpGm *= 0.6;                         // 일시적 충격은 분기마다 40%씩 사라진다
    const gp = rev * gm, opex = co.fixedOpex + co.varOpex * rev + co.oneOff, ebit = gp - opex, da = co.daRate * co.nca;
    const interest = (co.debt * (mac.r / 100 + co.spread)) / 4 - (co.cash * Math.max(mac.r - 0.5, 0)) / 400;
    const pretax = ebit - interest, tax = pretax > 0 ? pretax * TAX : 0, ni = pretax - tax;
    const dOp = co.opLiab * clamp(rev / co.lastRev - 1, -0.1, 0.15), dNwc = co.nwcR * (rev - co.lastRev) * 4, cfo = ni + da - dNwc + dOp, capex = p.capex * rev;
    co.opLiab += dOp;
    let dps = 0, div = 0;
    if (!pre && ni > 0 && co.payout > 0) { dps = Math.floor((ni * co.payout) / co.shares); div = dps * co.shares; } else if (pre && ni > 0) div = ni * co.payout;
    let cashPre = co.cash + cfo - capex - div, dDebt = 0; const minCash = 0.3 * rev;
    if (cashPre < minCash) dDebt = minCash * 1.3 - cashPre; else if (cashPre > 1.2 * rev && co.debt > 0) dDebt = -Math.min(co.debt * 0.15, cashPre - rev);
    const xfin = co.xfin, xinv = co.xinv, oneOff = co.oneOff; co.xfin = 0; co.xinv = 0;
    co.cash = cashPre + dDebt; co.debt += dDebt; co.nca += capex - da + dNwc;
    const assets = co.cash + co.nca, liab = co.debt + co.opLiab, equity = assets - liab;
    co.lossStreak = ni < 0 ? co.lossStreak + 1 : 0; co.oneOff = 0; co.lastRev = rev;
    co.fixedOpex *= 1 + (Math.max(co.g, -0.01) * (co.arch === 'startup' ? 0.55 : 1)) / 4 + (mac.pi - 2) / 1600;   // 스타트업은 매출이 커질수록 고정비 부담이 줄어든다      // 매출이 줄어도 고정비는 잘 줄지 않는다
    co.revTrend *= 1 + co.g / 4;
    const gT = co.hype ? 0.04 : Math.min(co.g0, 0.04);
    co.g = Math.max(-0.12, co.g + (gT - co.g) * 0.045 * (1.35 - 0.1 * (co.tech || 3)) + R.n() * 0.003);
    return { qi, rev, cogs: rev - gp, gp, opex, ebit, da, interest, tax, ni, cash: co.cash, assets, liab, debt: co.debt, equity, cfo, cfi: -capex + xinv, capex, cff: -div + dDebt + xfin, fcf: cfo - capex, div, dps, oneOff, mf, ma, cp: co.comp, shares: co.shares, consRev: null, consNI: null, rel: null };
  }
  function fairOf(M, co) {
    const t = Math.max(0, M.day - co.expDay), cur = co.pending, mfNow = cur ? cur.mf : mfOf(co.p, M.qtd), maNow = cur ? cur.ma : maOf(co.p, M.qtd);
    const fwdRev = co.expRev * 4 * Math.pow(1 + co.gHat, t / 252) * Math.pow(mfNow / co.mfPrev, SEEN) * (M.v2 ? Math.pow((cur ? cur.cp : co.comp) / co.cpPrev, SEENC) : 1);
    const nmS = Math.max(co.w * (co.nmExp + SEEN * (1 - TAX) * (maNow - co.maPrev)) + (1 - co.w) * co.nmLT, 0.01);
    const pe = co.pe * Math.exp(((M.v3 ? -0.7 : -1) * co.p.dur * (M.macro.y10 - Y10_0)) / 100) * Math.exp(2 * clamp(co.gHat - co.g0, -0.25, 0.2)) * (1 + 0.04 * M.macro.liq);
    const last = co.fin[co.fin.length - 1];
    return Math.max((fwdRev * nmS * pe) / co.shares, last && last.equity > 0 ? (0.3 * last.equity) / co.shares : 1, 50);
  }
  MM._fairOf = fairOf;

  function release(M, co, a) {
    const d = M.day, R = rc(M, co.sym), f = co.pending; co.pending = null;
    f.consRev = co.expRev * Math.pow(f.mf / co.mfPrev, SEEN) * (M.v2 ? Math.pow(f.cp / co.cpPrev, SEENC) : 1); if (M.v2) co.cpPrev = f.cp; f.consNI = f.consRev * (co.nmExp + SEEN * (1 - TAX) * (f.ma - co.maPrev)); f.rel = d; co.fin.push(f); co.mfPrev = f.mf; co.maPrev = f.ma;
    const sRev = f.rev / f.consRev - 1, sNI = (f.ni - f.consNI) / Math.max(Math.abs(f.consNI), 0.01 * f.rev), nm = (f.ni + f.oneOff * (1 - TAX)) / f.rev;
    const p4 = co.fin[co.fin.length - 5], yoy = p4 ? f.rev / p4.rev - 1 : co.gHat, yoyOp = p4 && p4.ebit > 0 ? f.ebit / p4.ebit - 1 : null;
    co.gHat = clamp(0.85 * co.gHat + 0.15 * yoy + 0.2 * sRev, -0.12, 0.9); co.gHat += (Math.min(co.g0, 0.04) - co.gHat) * 0.045;
    co.expRev = f.rev * (1 + co.gHat / 4); co.nmExp = 0.4 * nm + 0.6 * co.nmExp; co.expDay = d;
    co.jump += 0.035 * Math.tanh(sNI * 2.5) + 0.1 * sRev + R.n() * 0.008;
    const ql = MM.qLabel(f.qi), tag = sNI > 0.08 ? '예상 상회' : sNI < -0.08 ? '예상 하회' : '예상 부합';
    news(M, 'earnings', Math.abs(sNI) > 0.25 ? 3 : Math.abs(sNI) > 0.08 ? 2 : 1, `${a.ko} ${ql} 실적 발표: ${tag}`,
      `${jo(a.ko, '이', '가')} ${ql} 매출 ${eok(f.rev)}억 원(전년 동기 대비 ${pct(yoy)}), 영업이익 ${eok(f.ebit)}억 원${yoyOp != null ? `(${pct(yoyOp)})` : ''}, 순이익 ${eok(f.ni)}억 원을 발표했다. 컨센서스 대비 매출 ${pct(sRev)}, 순이익 ${pct(clamp(sNI, -9.99, 9.99))}.`,
      [co.sym], { hint: '주가는 실적의 절대 수준이 아니라 기대(컨센서스)와의 차이에 반응합니다. 전년보다 늘었어도 기대에 못 미치면 내릴 수 있습니다.', sur: sNI });
    if (f.dps > 0) M.divQ.push({ id: 'div:' + co.sym + ':' + f.qi, sym: co.sym, per: f.dps, day: d + 10 });
    if (co.lossStreak >= 2 && co.payout > 0) { co.payout = Math.max(0, co.payout - 0.15); co.jump -= 0.03; news(M, 'dividend', 2, `${a.ko}, 실적 악화로 배당 축소`, `${jo(a.ko, '이', '가')} 2분기 연속 적자를 이유로 배당성향을 ${(co.payout * 100).toFixed(0)}%로 낮췄다.`, [co.sym], { hint: '높은 배당수익률은 주가 하락의 결과일 수 있습니다. 배당을 감당할 이익이 있는지 확인하세요.' }); }
    const weak = f.equity < 0.3 * co.eqR0 * M.opt.bankr * f.assets || (co.lossStreak >= 5 && co.debt > 0.6 * f.assets), burn = -f.fcf;
    if (weak && (co.rescued || f.equity < -0.2 * f.assets)) {
      a.active = false; a.bankrupt = true; M.today.actions.push({ type: 'bankrupt', sym: co.sym });
      news(M, 'bankrupt', 3, `${a.ko} 회생절차 신청, 상장폐지`, `${jo(a.ko, '이', '가')} 누적 적자와 차입 부담을 견디지 못하고 법원에 회생절차를 신청했다. 주식은 거래가 정지되고 보유 주식은 전액 손실 처리된다.`, [co.sym], { brk: 1, why: '부채비율이 높고 적자가 이어지는 기업은 금리 상승이나 신용 경색 때 자금 조달이 막힌다. 재무상태표의 현금과 차입금이 예고한 결과다.' });
    } else if (weak || (co.lossStreak >= 2 && burn > 0 && co.cash < 3 * burn)) {
      const ns = weak ? Math.round(co.shares * 0.25) : Math.min(Math.round(co.shares * 0.3), Math.ceil((10 * burn) / (a.last * 0.88))), ratio = ns / co.shares, raise = ns * a.last * 0.88, repay = Math.min(co.debt, raise * (weak ? 0.6 : 0.2));
      co.shares += ns; co.cash += raise - repay; co.debt -= repay; co.xfin += raise - repay; co.rescued = co.rescued || weak; co.jump -= 0.05 + ratio * 0.2;
      news(M, 'offering', 3, `${a.ko}, ${eok(raise)}억 원 유상증자`, `${jo(a.ko, '이', '가')} 운영자금 확보를 위해 기존 주식의 ${(ratio * 100).toFixed(0)}%에 해당하는 신주를 12% 할인 발행한다.`, [co.sym], { hint: '주식 수가 늘면 기존 주주의 몫은 어떻게 될까요? 적자 기업의 현금 잔고와 분기 지출을 비교하면 미리 가늠할 수 있습니다.' });
    }
  }

  /* ───────── 이벤트: 징후 → (확률적으로) 본 사건 → 며칠에 걸친 가격 반영 ───────── */
  const DEF = k => MM.EVENTS.find(e => e.k === k);
  const txt = (M, s, ev) => s.replace(/\{(co|sec)(?:\|([^|}]*)\|([^}]*))?\}/g, (_, k, a, b) => { const w = k === 'co' ? (ev.co ? M.assets[ev.co].ko : '') : ev.sec ? MM.SECTORS[ev.sec].ko : ''; return a != null ? jo(w, a, b) : w; });
  function pool(M, key) {
    const A = M.assets, C = s => M.cos[s], act = M.stocks.filter(s => A[s].active && !C(s).deal && A[s].c.length > 70), cap = s => A[s].last * C(s).shares, lf = s => C(s).fin[C(s).fin.length - 1];
    const rich = s => { const f = lf(s); return C(s).sec !== 'FIN' && f.ni > 0 && f.cash > 1.1 * f.rev && C(s).payout < 0.7; };
    switch (key) {
      case 'any': return act;
      case 'big': return act.slice().sort((a, b) => cap(b) - cap(a)).slice(0, 6);
      case 'weakMgmt': return act.filter(s => C(s).mgmt <= 2 && C(s).sec !== 'FIN' && C(s).arch !== 'blue');
      case 'weakMgmtAll': return act.filter(s => C(s).mgmt <= 2 && !C(s).ceoDone);
      case 'weakBank': return act.includes('SEJO') ? ['SEJO'] : act.filter(s => C(s).sec === 'FIN').sort((a, b) => lf(a).equity / lf(a).assets - lf(b).equity / lf(b).assets).slice(0, 1);
      case 'highTech': return act.filter(s => C(s).tech >= 4 && C(s).sec !== 'FIN' && C(s).sec !== 'BUILD');
      case 'cashRich': return act.filter(rich);
      case 'digital': return act.filter(s => ['TECH', 'FIN', 'UTIL'].includes(C(s).sec));
      case 'maker': return act.filter(s => ['SEMI', 'INDUS', 'CONSUMER', 'TRANS'].includes(C(s).sec));
      case 'bio': return act.filter(s => C(s).sec === 'BIO' && C(s).arch !== 'blue');
      case 'ip': return act.filter(s => ['TECH', 'SEMI', 'BIO'].includes(C(s).sec));
      case 'hot': return act.filter(s => C(s).arch === 'growth' || C(s).arch === 'startup');
      case 'cheap': return act.filter(s => C(s).bias < -0.05);
      case 'cheapCash': return act.filter(s => rich(s) && C(s).arch !== 'growth');
      default: return [];
    }
  }
  function startEvent(M, def, onDay) {
    const R = M.v2 ? kr(M, 's', M.day, def.k) : M.RS.ev, d = M.day, A = M.assets, ev = { id: ++M.eid, k: def.k, d0: d, st: 'sign', forced: onDay != null };
    if (def.pick === 'sector') ev.sec = R.pick(Object.keys(MM.SECTORS));
    else if (def.pick === 'target') {
      const act = pool(M, 'any').filter(s => A[s].c.length > 130), cap = s => A[s].last * M.cos[s].shares, pairs = [];
      act.forEach(b => act.forEach(t => { if (b !== t && M.cos[b].sec === M.cos[t].sec && cap(t) < 0.4 * cap(b) && M.cos[b].lossStreak === 0) pairs.push([b, t]); }));
      if (!pairs.length || M.dealOpen || M.dealCount >= 3 || M.stocks.filter(s => A[s].active).length < 29) return null;
      const pr = M.v2 ? best(pairs, x => kr(M, 't', d, x[0], x[1]).u()) : R.pick(pairs); ev.acq = pr[0]; ev.co = pr[1]; M.dealOpen = true;
    } else if (def.pick) { const pl = pool(M, def.pick); if (!pl.length) return null; ev.co = M.v2 ? best(pl, x => kr(M, 'k', d, def.k, x).u()) : R.pick(pl); }      // 엔진 2: 후보마다 따로 뽑아 가장 큰 값을 고른다 — 후보 목록이 조금 달라져도 뽑힌 쪽이 그대로면 결과가 같다
    const lead = onDay != null ? Math.max(0, onDay - d) : def.lead ? Math.max(2, def.lead + Math.floor(R.range(-2, 4))) : 0;
    ev.on = d + lead; M.evs.push(ev); M.lastEv[def.k] = d;
    if (lead > 0 && def.sign) ev.signNid = news(M, 'sign', 1, txt(M, def.sign, ev), '아직 확인되지 않은 관측이다. 현실화 여부와 시점은 불확실하다.', ev.co ? [ev.co] : [], { ev: ev.id, sign: 1 }).id;
    return ev;
  }
  function fireEvent(M, ev, def) {
    const R = M.v2 ? kr(M, 'f', ev.d0, ev.k) : M.RS.ev, A = M.assets, mc = M.macro, fx = def.fx || {}, sc = def.neg ? M.opt.crisis : 1, co = ev.co ? M.cos[ev.co] : null, hid = new Set();
    let head = def.head, body = def.body; ev.cm = fx.co ? fx.co[0] : 0; ev.sc = sc;
    const fund = (c, rev, gm, g, tmp) => { const k = clamp(Math.abs(c.om0) / 0.15, 0.25, 1);       // 마진이 얇은 기업에는 마진 충격을 비례해 줄인다
      if (rev && rev !== 1) { if (tmp) c.tmp *= rev; else c.revTrend *= rev; c.expRev *= 1 + (rev - 1) * 0.5; } if (gm) { if (tmp) c.tmpGm += gm * k; else c.gm += gm * k; c.nmExp += gm * k * 0.4; } if (g) { c.g += g; c.gHat += g * 0.6; } };
    const inSec = k => M.stocks.filter(s => A[s].active && M.cos[s].sec === k);
    switch (fx.spec) {
      case 'trial': { const ok = R.chance(0.3 + 0.08 * co.tech), T = MM.EVTEXT[ok ? 'trialOk' : 'trialNo']; ev.ok = ok; head = T[0]; body = T[1]; ev.cm = ok ? R.range(0.16, 0.28) : -R.range(0.2, 0.34);
        if (ok) { co.revTrend *= 1.15; co.expRev *= 1.07; co.g += 0.03; co.gHat += 0.02; } else { co.g -= 0.04; co.gHat -= 0.03; co.nmLT *= 0.85; } break; }
      case 'buyback': { const cost = 0.03 * A[ev.co].last * co.shares; co.shares = Math.round(co.shares * 0.97); co.cash -= cost; co.xfin -= cost; if (co.cash < 0) { co.debt -= co.cash; co.xfin -= co.cash; co.cash = 0; } break; }
      case 'divup': co.payout = Math.min(0.8, co.payout > 0 ? co.payout + 0.08 : 0.15); break;
      case 'cmdNormal': MM.CMDS.forEach(c => { A[c.sym].shift *= 0.3; hid.add(c.sym); }); break;
      case 'geoCalm': mc.geo *= 0.3; ['GOLD', 'OIL', 'AEGI', 'SKYW'].forEach(s => hid.add(s)); break;
      case 'oneoff': co.oneOff += R.range(0.01, 0.04) * co.lastRev; break;
      case 'ceo': co.mgmt = Math.min(5, co.mgmt + 2); co.ceoDone = 1; co.fixedOpex *= 0.97; if (co.turnP) co.turnP += 0.2; break;
      case 'short': ev.truth = !!co.hype; if (ev.truth) co.gHat -= 0.04; else ev.rebound = M.day + 12 + Math.floor(R.u() * 8); break;
      case 'rerate': ev.cm = -co.bias * 0.75; co.bias = 0; break;
      case 'mna': { const t = co, prem = R.range(0.22, 0.42), a = A[ev.co], b = A[ev.acq]; t.deal = { acq: ev.acq, offer: a.last * (1 + prem), start: M.day, close: M.day + 42, fail: R.chance(0.12) }; M.cos[ev.acq].jump -= R.range(0.01, 0.04);
        head = `${b.ko}, ${a.ko} 인수 제안`; body = `${jo(b.ko, '이', '가')} ${jo(a.ko, '을', '를')} 주당 ${Math.round(t.deal.offer).toLocaleString('ko-KR')}원(전일 종가 대비 ${pct(prem, 0)})에 전량 현금 인수하겠다고 발표했다. 경쟁 당국 심사를 거쳐 약 2개월 뒤 종결 예정이다.`; hid.add(ev.acq); break; }
    }
    if (fx.s) mc.s = clamp(mc.s + fx.s * sc, -1, 1); if (fx.y) mc.y += fx.y * sc; if (fx.pi) mc.pi += fx.pi;
    if (fx.r) { mc.r = Math.max(0.25, mc.r + fx.r); mc.lastMove = fx.r; ['KTB10', 'TEC', 'DAON', 'LAND'].forEach(s => hid.add(s)); }
    if (fx.geo) { mc.geo += fx.geo * sc; ['GOLD', 'OIL', 'AEGI', 'SKYW'].forEach(s => hid.add(s)); }
    if (fx.hy) { mc.hy += fx.hy * sc; hid.add('HYBB'); hid.add('KTB10'); } if (fx.hpi) mc.hpi *= 1 + fx.hpi * sc;
    if (fx.fxk) { mc.fxShift += fx.fxk; mc.fx *= Math.exp(fx.fxk * 0.4); ['USD', 'BELA', 'SKYW'].forEach(s => hid.add(s)); }
    if (fx.y || fx.mkt) { hid.add('MKT'); hid.add('B10'); } if (fx.cry) hid.add('BTX');
    if (fx.cmd) for (const k in fx.cmd) { A[k].shift += fx.cmd[k]; A[k].jolt += fx.cmd[k] * 0.45; hid.add(k); }
    if (fx.sec) for (const k in fx.sec) { const v = fx.sec[k]; inSec(k).forEach(s => { fund(M.cos[s], v[1], v[2], 0, 1); }); inSec(k).slice(0, 3).forEach(s => hid.add(s)); }
    if (fx.secPick) inSec(ev.sec).forEach(s => { fund(M.cos[s], fx.secPick[1], fx.secPick[2]); hid.add(s); });
    if (fx.co && co) fund(co, fx.co[1], fx.co[2], fx.co[3], def.tmp);
    if (co) hid.add(ev.co);
    if (fx.riv && co) { ev.riv = inSec(co.sec).filter(s => s !== ev.co); ev.riv.forEach(s => { fund(M.cos[s], fx.riv[1]); hid.add(s); }); }
    if (fx.list) for (const s in fx.list) if (A[s] && A[s].active) { fund(M.cos[s], fx.list[s][1], 0, 0, def.tmp); hid.add(s); }
    if (fx.debt) { ev.debtors = M.stocks.filter(s => A[s].active && M.cos[s].p.lev >= 2 && M.cos[s].sec !== 'FIN'); ev.debtors.forEach(s => hid.add(s)); }
    if (fx.cmd && (fx.cmd.OIL || 0) !== 0) ['PETR', 'SKYW', 'PARC'].forEach(s => hid.add(s));
    if (fx.cmd && fx.cmd.WHEAT) hid.add('MASI'); if (fx.cmd && fx.cmd.COFFEE) hid.add('ROAS'); if (fx.cmd && fx.cmd.LITH) hid.add('SOLA'); if (fx.cmd && fx.cmd.COPR) hid.add('VOLT');
    ev.st = 'run'; ev.rem = def.days; ev.days = def.days; ev.fx = fx;
    const named = ev.co && /\{co/.test(def.head) ? [ev.co] : fx.spec === 'mna' ? [ev.co, ev.acq] : [];
    ev.nid = news(M, 'event', def.sev, txt(M, head, ev), txt(M, body, ev), named, { ev: ev.id, k: def.k, hint: def.hint, why: def.why, hid: [...hid].filter(s => A[s]), rev: M.day + def.days + 2, brk: def.sev === 3 ? 1 : 0 }).id;
  }
  function eventsDay(M, F) {
    const R = M.v2 ? kr(M, 'd', M.day) : M.RS.ev, d = M.day, A = M.assets;
    for (const s of M.script) if (!s.done) { const def = DEF(s.k); if (d >= s.day - (def.lead || 0)) { s.done = 1; startEvent(M, def, Math.max(s.day, d)); } }
    const live = M.evs.filter(e => e.st === 'sign' || e.st === 'run').length;
    if (d > 30 && live < 4 && R.chance(0.075 * M.opt.evRate)) {
      const mc = M.macro, ok = { notRec: mc.phase !== 'recession', piHigh: mc.pi > 3, weak: mc.y < -0.3, techHot: (M.secM.TECH || 0) > 0.2 || (M.secM.SEMI || 0) > 0.2, cmdHigh: MM.CMDS.reduce((s, c) => s + A[c.sym].shift, 0) / 8 > 0.06, geoHigh: mc.geo > 0.8 };
      const cand = MM.EVENTS.filter(e => (!e.when || ok[e.when]) && (!e.post || d >= M.start) && !(M.lastEv[e.k] > d - (e.cool || 170))), tot = cand.reduce((s, e) => s + e.w * (e.neg ? M.opt.neg : 1), 0);
      if (M.v2) { const e = best(cand.filter(e => e.w * (e.neg ? M.opt.neg : 1) > 0), e => Math.pow(kr(M, 'c', d, e.k).u(), 1 / (e.w * (e.neg ? M.opt.neg : 1)))); if (e) startEvent(M, e); }
      else { let x = R.u() * tot; for (const e of cand) { x -= e.w * (e.neg ? M.opt.neg : 1); if (x <= 0) { startEvent(M, e); break; } } }
    }
    for (const ev of M.evs) {
      const def = DEF(ev.k);
      if (ev.st === 'sign' && d >= ev.on) {
        if (ev.co && (!A[ev.co].active || (M.cos[ev.co].deal && def.fx.spec !== 'mna'))) { ev.st = 'fizz'; if (def.pick === 'target') M.dealOpen = false; continue; }
        if (ev.forced || (M.v2 ? kr(M, 'p', ev.d0, ev.k) : R).chance(M.v3 ? eraP(M, def.p) : def.p)) fireEvent(M, ev, def);
        else { ev.st = 'fizz'; if (def.pick === 'target') M.dealOpen = false; if (ev.signNid && (M.v2 ? kr(M, 'z', ev.d0, ev.k) : M.RS.news).chance(0.5)) news(M, 'sign', 1, '후속: ' + txt(M, def.sign, ev).replace(/…/g, ',') + ' — 현실화되지 않아', MM.EVTEXT.fizz, ev.co ? [ev.co] : [], { ev: ev.id, sign: 1, fizz: 1 }); }
      }
      if (ev.st === 'run') {
        const fx = ev.fx, f = 1 / ev.days;
        if (fx.mkt) F.m += fx.mkt * ev.sc * f; if (fx.cry) F.cry += fx.cry * f;
        if (fx.sec) for (const k in fx.sec) F.s[k] += fx.sec[k][0] * ev.sc * f; if (fx.secPick) F.s[ev.sec] += fx.secPick[0] * f;
        if (ev.cm && ev.co) F.co[ev.co] = (F.co[ev.co] || 0) + ev.cm * f;
        if (ev.riv) ev.riv.forEach(s => (F.co[s] = (F.co[s] || 0) + fx.riv[0] * f));
        if (fx.list) for (const s in fx.list) F.co[s] = (F.co[s] || 0) + fx.list[s][0] * f;
        if (ev.debtors) ev.debtors.forEach(s => (F.co[s] = (F.co[s] || 0) + fx.debt * ev.sc * f));
        if (--ev.rem <= 0) ev.st = ev.rebound ? 'wait' : 'done';
      } else if (ev.st === 'wait' && d >= ev.rebound) {
        ev.st = 'done'; if (A[ev.co].active) { F.co[ev.co] = (F.co[ev.co] || 0) + 0.11; news(M, 'event', 2, `${A[ev.co].ko}, 공매도 보고서 반박 자료 공개`, `${jo(A[ev.co].ko, '이', '가')} 고객사 계약서와 감사 자료를 공개하며 보고서의 주장을 반박했다.`, [ev.co], { why: '근거가 약한 공매도 보고서로 인한 급락은 사실 확인 뒤 되돌려진다.' }); }
      }
    }
    if (M.evs.length > 80) M.evs = M.evs.filter(e => e.st === 'sign' || e.st === 'run' || e.st === 'wait' || e.d0 > d - 250);
  }

  /* ───────── 거시경제 ───────── */
  function publishMacro(M) { const mc = M.macro, h = M.mh; h.d.push(Math.max(M.day, 0)); h.gdp.push(mc.gdp); h.cpi.push(mc.pi); h.rate.push(mc.r); h.unemp.push(mc.u); h.cci.push(mc.cci); h.pmi.push(mc.pmi); h.y10.push(mc.y10); h.fx.push(mc.fx); h.gap.push(mc.y); h.phase.push(mc.phase); }
  function monthly(M) {
    const mc = M.macro, R = M.RS.mac, h = M.mh, n = h.gap.length, oilA = M.assets.OIL, oilRet = oilA.u.length > MO ? oilA.u[oilA.u.length - 1] / oilA.u[oilA.u.length - 1 - MO] - 1 : 0;
    const real = mc.r - mc.pi, yPrev = mc.y, eY = R.n() * (M.v3 ? 0.22 : 0.27), ePi = R.n() * 0.12;
    mc.y = 0.94 * mc.y - 0.1 * (real - 0.75) + eY - 0.08 * Math.max(mc.geo - 1, 0) + 0.07 * Math.max(-1 - mc.y, 0);
    const piPrev = mc.pi, cpiS = ePi + 1.2 * oilRet; mc.pi = Math.max(-1, mc.pi + 0.07 * yPrev - 0.06 * (mc.pi - 2) + cpiS);
    const dy = n >= 4 ? (mc.y + h.gap[n - 1]) / 2 - (h.gap[n - 3] + h.gap[n - 4]) / 2 : mc.y - yPrev;
    mc.gdp = 2.2 + 0.9 * mc.y + 2.5 * (mc.y - yPrev) + R.n() * 0.15; mc.u = Math.max(1.5, mc.u + 0.2 * (3.9 - 0.55 * mc.y - mc.u) + R.n() * 0.04);
    mc.pmi = 50 + 3.5 * mc.y + 5 * (mc.y - yPrev) + R.n() * 0.5; mc.cci = 100 + 7 * mc.y - 3 * (mc.pi - 2) - 5 * (mc.u - 3.9) + R.n();
    mc.m2 = 6.5 - 1.3 * (mc.r - R0) + 0.6 * mc.y + R.n() * 0.2; mc.liq = clamp((mc.m2 - 6.5) / 2 - 0.3 * (real - 0.75), -1.5, 1.5);
    const ph0 = mc.phase, y = mc.y; let cand = ph0;
    if (y < -0.7 && dy < -0.1 && ph0 !== 'recovery') cand = 'recession';
    else if (ph0 === 'recession') { if (dy > 0.3) cand = y > -0.1 ? 'expansion' : 'recovery'; }
    else if (ph0 === 'recovery') { if (y > -0.1) cand = 'expansion'; else if (dy < -0.35 && y < -0.7) cand = 'recession'; }
    else if (ph0 === 'expansion') { if (y > 0.9 && mc.pi > 2.6) cand = 'overheat'; else if (dy < -0.35) cand = 'slowdown'; }
    else if (ph0 === 'overheat') { if (dy < -0.3 || y < 0.5) cand = 'slowdown'; }
    else if (ph0 === 'slowdown') { if (y < -0.7) cand = 'recession'; else if (dy > 0.3) cand = y > -0.1 ? 'expansion' : 'recovery'; }
    mc.phaseAge++; if (cand !== mc.phase && mc.phaseAge >= 4) { mc.phase = cand; mc.phaseAge = 0; }
    const hot = Math.abs(cpiS) > 0.2;
    news(M, 'macro', hot ? 2 : 1, `월간 경제지표: 물가 ${mc.pi.toFixed(1)}%${hot ? (cpiS > 0 ? ', 예상 상회' : ', 예상 하회') : ''} · 제조업 PMI ${mc.pmi.toFixed(1)}`,
      `소비자물가 상승률 ${mc.pi.toFixed(2)}%(전월 ${piPrev.toFixed(2)}%, 예상 대비 ${cpiS >= 0 ? '+' : ''}${cpiS.toFixed(2)}%p), 성장률 추정 ${mc.gdp.toFixed(1)}%, 실업률 ${mc.u.toFixed(1)}%, 제조업 PMI ${mc.pmi.toFixed(1)}, 소비자심리 ${mc.cci.toFixed(0)}.`, [],
      { hint: '물가가 예상보다 높으면 금리 인상 기대가 커집니다. PMI 50 위는 제조업 확장, 아래는 수축입니다.', hid: ['KTB10', 'MKT', 'USD'] });
    publishMacro(M); return { eY, cpiS };
  }
  /* 테일러 준칙이 정하는 다음 금리 결정 폭 — 엔진 5는 장기 금리가 이 예상치를 미리 반영한다 */
  function ruleMove(mc) { const gap = 0.75 + mc.pi + 0.5 * (mc.pi - 2) + 0.5 * mc.y - mc.r; return gap > 0.9 ? 0.5 : gap > 0.3 ? 0.25 : gap < -0.9 ? -0.5 : gap < -0.3 ? -0.25 : 0; }
  function rateDecision(M) {
    const mc = M.macro, R = M.RS.mac, target = 0.75 + mc.pi + 0.5 * (mc.pi - 2) + 0.5 * mc.y, gap = target - mc.r;
    const rule = gap > 0.9 ? 0.5 : gap > 0.3 ? 0.25 : gap < -0.9 ? -0.5 : gap < -0.3 ? -0.25 : 0; let move = rule;
    if (R.chance(0.12)) move += R.chance(0.5) ? 0.25 : -0.25; if (mc.r + move < 0.25) move = 0.25 - mc.r;
    const surprise = move - rule; mc.r += move; mc.lastMove = move;
    const act = move > 0 ? `${(move * 100).toFixed(0)}bp 인상` : move < 0 ? `${(-move * 100).toFixed(0)}bp 인하` : '동결';
    news(M, 'rate', surprise !== 0 || Math.abs(move) >= 0.5 ? 3 : move !== 0 ? 2 : 1, `중앙은행, 기준금리 ${act}… ${mc.r.toFixed(2)}%${surprise > 0 ? ' (예상보다 긴축적)' : surprise < 0 ? ' (예상보다 완화적)' : ''}`,
      `통화정책위원회가 기준금리를 ${mc.r.toFixed(2)}%로 결정했다. 물가 ${mc.pi.toFixed(1)}%(목표 2.0%), 실업률 ${mc.u.toFixed(1)}%를 근거로 들었다.`, [],
      { hint: '시장은 결정 자체보다 예상과의 차이에 반응합니다. 금리에 민감한 자산이 무엇인지 떠올려 보세요.', hid: ['KTB10', 'TEC', 'DAON', 'LAND'], why: '금리 인상은 성장주·리츠·장기채에 불리하고 은행의 이자 마진에 유리하다. 인하는 그 반대다.', rev: M.day + 5, brk: surprise !== 0 ? 1 : 0 });
    return surprise;
  }

  /* 역방향 연결(엔진 2): 제품 시장 계층이 남긴 기록을 정해진 날에 반영한다. 기록은 항상 25거래일 뒤 날짜로 남기므로 미리 돌려 둔 시장도 같은 날 같은 값을 본다 */
  function applyOv(M, e) {
    const co = M.cos[e.sym], a = M.assets[e.sym]; if (!co || !a || !a.active) return; co.comp = clamp(+e.v || 1, 0.4, 1.2); if (e.q) { co.cpNews = co.comp; return; }
    if (Math.abs(co.comp - co.cpNews) >= 0.03) { const down = co.comp < co.cpNews, imp = pct(co.comp - 1); co.cpNews = co.comp;
      news(M, 'compete', Math.abs(co.comp - 1) >= 0.1 ? 3 : 2, down ? `${a.ko}, ${e.mk} 시장에서 신생 기업에 밀려` : `${a.ko}, ${e.mk} 시장 점유율 되찾아`,
        `${e.mk} 시장에서 신생 기업들의 점유율이 ${(e.s * 100).toFixed(0)}%${down ? '까지 올랐다' : '로 내려왔다'}. ${jo(a.ko, '은', '는')} 이 시장을 주력 사업의 하나로 두고 있어, 회사 전체 매출에 미치는 영향은 신생 기업이 없을 때와 비교해 ${imp}로 추정된다.`, [e.sym],
        { hint: '경쟁사에 내준 시장은 다음 분기 매출에 나타납니다. 고정비는 그대로라 이익은 매출보다 크게 움직입니다.', why: '점유율 변화는 매출 → 이익 → 성장 기대 순으로 번진다. 주가는 실적 발표 전에 전망이 바뀌는 만큼 먼저 움직이고, 발표된 숫자가 전망과 다르면 한 번 더 움직인다.' }); }
  }

  /* ───────── 하루 진행 ───────── */
  /* 엔진 3 난이도 곡선: 처음 2년은 징후가 잘 맞고(원리를 배우는 구간), 5년 차부터는 헛소문이 늘어난다 */
  function eraP(M, p) { const y = (M.day - M.start) / 252; return y < 2 ? Math.min(0.95, p + (1 - p) * 0.4) : y < 4 ? p : p * 0.8; }
  /* 지수가 하루 ±2% 넘게 움직인 날의 가장 큰 원인 한 줄 */
  function whyOf(parts, rateS, cpiS, eY, M) {
    const ks = ['mood', 'macro', 'rate', 'event'], k = ks.reduce((a, b) => (Math.abs(parts[b]) > Math.abs(parts[a]) ? b : a)), up = parts[k] > 0;
    if (Math.abs(parts[k]) < Math.abs(parts.noise) * 0.6) return { k: 'noise', m: '뚜렷한 재료 없이 수급으로 움직였습니다' };
    if (k === 'rate') return { k, m: `금리 결정이 예상과 달랐습니다 — 기준금리 ${M.macro.r.toFixed(2)}%, 예상보다 ${rateS > 0 ? '매파적' : '비둘기파적'}` };
    if (k === 'macro') return { k, m: Math.abs((0.014 * eY) / 0.3) >= Math.abs(0.035 * cpiS) ? `경기 지표가 예상보다 ${eY > 0 ? '좋았습니다' : '나빴습니다'}` : `물가가 예상보다 ${cpiS > 0 ? '높게' : '낮게'} 나왔습니다` };
    if (k === 'event') { const ev = M.evs.filter(e => e.st === 'run').map(e => ({ e, d: DEF(e.k) })).filter(x => x.d.fx && x.d.fx.mkt).sort((a, b) => Math.abs(b.d.fx.mkt * b.e.sc) - Math.abs(a.d.fx.mkt * a.e.sc))[0]; return { k, m: ev ? `${ev.d.ko || '시장 사건'} 진행 중` : '시장 전체에 영향을 주는 사건' }; }
    return { k, m: up ? '투자 심리가 살아났습니다' : '투자 심리가 얼어붙었습니다' };
  }
  function step(M) {
    const Rm = M.RS.mac, Rk = M.RS.mkt, mc = M.macro, d = ++M.day, A = M.assets;
    M.today = { divs: [], actions: [] };
    if (M.v2 && M.opt.ov) { const ov = M.opt.ov; while (M.ovi < ov.length && ov[M.ovi].d <= d) applyOv(M, ov[M.ovi++]); }
    if (d === M.start) applyStart(M);
    let eY = 0, cpiS = 0, rateS = 0;
    if (d > 0 && d % MO === 0) { const r = monthly(M); eY = r.eY; cpiS = r.cpiS; }
    if (d > 0 && d % 42 === 10) rateS = rateDecision(M);
    const r1 = mc.r;
    const F = { m: 0, s: {}, co: {}, cry: 0 }; for (const s in MM.SECTORS) F.s[s] = 0;
    const geoPrev = mc.geo, sBefore = mc.s; mc.geo *= 0.985;
    eventsDay(M, F);
    const dGeo = Math.max(mc.geo - geoPrev, 0), sPrev = sBefore; rateS += mc.r - r1;      // 이벤트로 인한 금리 변경은 전부 예상 밖
    const V3 = M.v3, ixc = M.idx.ALL.c, ddn = V3 && ixc.length > 21 ? ixc[ixc.length - 1] / Math.max(...ixc.slice(-252)) - 1 : 0, rec = V3 ? clamp(-ddn - 0.2, 0, 0.25) : 0;   // 엔진 3: 고점 대비 20% 넘게 빠지면 심리가 평균으로 돌아오는 힘(회복장)
    const sT = clamp(0.3 * mc.y - 0.15 * (mc.pi - 2.5) + 0.35 * mc.liq + 3 * rec, -1, 1);
    mc.s = clamp(mc.s + (0.03 + 0.12 * rec) * (sT - mc.s) + 0.035 * Rm.n() - 0.12 * dGeo, -1, 1);
    /* 엔진 3(엔진 3 밸런스): 평소 잡음은 줄이고, 원인이 있는 날(경기 지표·물가·금리 결정·사건)의 반응은 키운다 */
    const K4 = M.v4 ? M.opt.bal : null, parts = V3 ? { noise: (K4 ? K4.fm : 0.7) * 0.0062 * Rk.n(), mood: (K4 ? K4.mood : 0.05) * (mc.s - sPrev), macro: (0.014 * eY) / 0.3 - 0.035 * cpiS, rate: -0.05 * rateS, event: (K4 ? K4.ev : 1.5) * F.m } : null;
    let Fm = V3 ? parts.noise + parts.mood + parts.macro + parts.rate + parts.event : 0.0062 * Rk.n() + 0.08 * (mc.s - sPrev) + (0.01 * eY) / 0.3 - 0.02 * cpiS - 0.03 * rateS + F.m;
    const y10T = 0.45 * (M.v5 ? mc.r + ruleMove(mc) : mc.r) + 0.55 * (2.75 + 0.6 * (mc.pi - 2)) + 0.45 + 0.2 * mc.y, y10Prev = mc.y10;
    mc.y10 = Math.max(0.3, mc.y10 + 0.04 * (y10T - mc.y10) + (V3 ? 0.7 : 1) * 0.035 * Rm.n() + 0.25 * cpiS + 0.35 * rateS);
    const dY10 = mc.y10 - y10Prev;
    mc.y3 = mc.r + 0.5 * (mc.y10 - mc.r) + 0.05; mc.y5 = mc.r + 0.7 * (mc.y10 - mc.r) + 0.05;
    mc.ig = Math.max(0.3, mc.ig + 0.06 * (0.75 + 0.35 * Math.max(-mc.y, 0) - 0.25 * mc.s - mc.ig) + 0.01 * Rm.n() - 5 * Fm);
    mc.hy = Math.max(1.5, mc.hy + 0.06 * (3.4 + 1.6 * Math.max(-mc.y, 0) - 1.6 * mc.s - mc.hy) + 0.04 * Rm.n() - 25 * Fm);
    if (M.v5) { const g = (mc.pi / 100 + 0.01 + 0.01 * mc.y) / 252; mc.hpiT = (mc.hpiT || mc.hpi) * (1 + g); mc.hpi *= Math.exp(g + 0.003 * Math.log(mc.hpiT / mc.hpi)); }   // 엔진 5: 사건으로 빠진 집값은 추세로 천천히 돌아온다(반감기 약 1년)
    else mc.hpi *= 1 + (mc.pi / 100 + 0.01 + 0.01 * mc.y) / 252;
    // 외환
    mc.rf += 0.01 * (3.25 - mc.rf) + 0.012 * Rm.n(); mc.fxShift *= 0.995;
    const fxEq = FX0 * Math.exp(-0.035 * (mc.r - mc.rf + 0.5) + mc.fxShift), fxPrev = mc.fx;
    mc.fx *= Math.exp(0.006 * Math.log(fxEq / mc.fx) - 0.03 * (mc.s - sPrev) + 0.03 * M.prevOil + 0.0045 * Rk.n() - 0.012 * rateS + 0.004 * dGeo);
    const rFx = mc.fx / fxPrev - 1;
    mc.eur *= Math.exp(0.004 * Math.log(1.08 / mc.eur) + 0.004 * Rk.n()); mc.jpy *= Math.exp(0.003 * Math.log(150 / mc.jpy) + 0.0055 * Rk.n() + 0.05 * (mc.s - sPrev)); mc.cny *= Math.exp(0.006 * Math.log(7.2 / mc.cny) + 0.002 * Rk.n());
    // 원자재 (달러 기준 → 원화 환산)
    const month = Math.floor((d % 252) / 21), ezn = eY / 0.3, C = {}; MM.CMDS.forEach(c => (C[c.sym] = c));
    const cmdStep = (sym, drv, eqMul) => { const def = C[sym], a = A[sym], up = a.uLast, eq = def.p0 * mc.infl * (eqMul || 1) * (1 + a.shift); a.shift *= 0.995; let r = def.k * Math.log(eq / up) + drv + def.sig * Rk.n() + a.jolt; a.jolt = 0; r = clamp(r, -0.25, 0.25); a.uLast = up * Math.exp(r); a.u.push(a.uLast); return r; };
    const rOil = cmdStep('OIL', 0.004 * ezn + 0.05 * dGeo); M.prevOil = rOil;
    cmdStep('NGAS', 0.25 * rOil, 1 + (M.v5 ? 0.05 : 0.22) * Math.cos((6.283 * month) / 12));
    const rGold = cmdStep('GOLD', -0.04 * dY10 - 0.03 * (mc.s - sPrev) + 0.03 * dGeo + 0.0001); cmdStep('SILV', 0.9 * rGold + 0.002 * ezn);
    const rCu = cmdStep('COPR', 0.006 * ezn + 0.06 * (mc.s - sPrev)); cmdStep('WHEAT', 0); cmdStep('COFFEE', 0); cmdStep('LITH', 0.004 * ezn + 0.05 * (mc.s - sPrev));
    mc.infl *= 1 + mc.pi / 100 / 252;
    MM.CMDS.forEach(c => pushBar(M, A[c.sym], A[c.sym].uLast * mc.fx, c.sig, 0));
    pushBar(M, A.USD, mc.fx, 0.004, 0); pushBar(M, A.EUR, mc.fx * mc.eur, 0.005, 0); pushBar(M, A.JPY, (mc.fx / mc.jpy) * 100, 0.006, 0); pushBar(M, A.CNY, mc.fx / mc.cny, 0.004, 0);
    // 암호화폐
    let rB = 0.0003 + 1.2 * Fm + 0.0008 * mc.liq + (M.v5 ? (mc.heat > 0.45 ? 0.00925 : 0) : 0.008 * mc.heat) + 0.03 * Rk.n() + F.cry;   // 엔진 5: 오른 만큼 더 오르는 힘은 없앴다. 과열 구간의 붕괴 위험(하루 5% × 평균 −18.5%)은 같은 크기의 웃돈으로 기대값 0
    if (mc.heat > 0.45 && Rk.chance(0.05)) rB -= Rk.range(0.12, 0.25);
    rB = clamp(rB, -0.35, 0.3); mc.heat = 0.985 * mc.heat + rB;
    MM.CRYPTO.forEach((c, i) => { const a = A[c.sym], r = i === 0 ? rB : clamp(c.beta * rB + c.sig * 0.7 * Rk.n(), -0.45, 0.4); pushBar(M, a, a.last * Math.exp(r), c.sig, Math.round(((2e11 / a.last) * Math.exp(0.4 * Rk.n()) * (1 + 20 * Math.abs(r))))); });
    // 분기 누적 평균(공개 거시 변수)
    const qa = M.qa; qa.n++; qa.y += mc.y; qa.pi += mc.pi; qa.r += mc.r; qa.oil += A.OIL.uLast / mc.infl; qa.fx += mc.fx; qa.geo += mc.geo;
    ['WHEAT', 'COFFEE', 'COPR', 'LITH'].forEach(k => (qa.cmd[k] += A[k].uLast / (C[k].p0 * mc.infl)));
    const qtd = (M.qtd = { y: qa.y / qa.n, pi: qa.pi / qa.n, r: qa.r / qa.n, oil: qa.oil / qa.n, fx: qa.fx / qa.n, geo: qa.geo / qa.n, cmd: {} });
    for (const k in qa.cmd) qtd.cmd[k === 'COPR' ? 'COPPER' : k] = qa.cmd[k] / qa.n;
    // 업종 요인
    const Fs = F.s; for (const s in MM.SECTORS) Fs[s] = (K4 ? K4.secEv : 1) * Fs[s] + (K4 ? K4.sec : 1) * 0.004 * Rk.n() + MM.SECTORS[s].cyc * 0.004 * ezn;
    const due = {}; M.divQ = M.divQ.filter(q => { if (q.day === d) { due[q.sym] = q; return false; } return true; });
    // 주식
    const capPrev = { ALL: 0, T: 0, V: 0 }, capNow = { ALL: 0, T: 0, V: 0 }, secAgg = {}, tr = {}; let sumM = 0, nM = 0;
    for (const sym of M.stocks) {
      const a = A[sym], co = M.cos[sym]; if (!a.active) continue; const R = rc(M, sym);
      if (co.pending && d === co.relDay) { release(M, co, a); if (!a.active) continue; }
      const prev = a.last, p = co.p, fair = fairOf(M, co); let px, dps = 0;
      if (due[sym]) { dps = due[sym].per; M.today.divs.push(due[sym]); co.m -= dps / prev; }
      if (co.deal) { const t = (d - co.deal.start) / (co.deal.close - co.deal.start); px = co.deal.offer * (0.95 + 0.05 * t) * (1 + R.n() * 0.003); co.m = Math.log(px / fair); co.jump = 0; }
      else {
        const B = M.v3 && (M.opt.bal || { kap0: 0.002, kapBig: 0.005, attJump: 0.1 }), tgt = co.bias, dev = co.m - tgt;
        /* 엔진 3(효율적 시장): 아무도 안 보는 괴리는 천천히 닫힌다. 기사·급등락으로 주목받는 순간 괴리의 일부가 그날 한 번에 닫힌다 — 먼저 찾은 사람만 그 몫을 갖는다 */
        const jf = B ? Math.min(0.6, (co.attIn || 0) * B.attJump * 2) : 0, kap = B ? 1 - (1 - (Math.abs(dev) > 0.45 ? B.kapBig : B.kap0)) * (1 - jf) : Math.abs(dev) > 0.45 ? 0.012 : 0.004; if (B) co.attIn = 0;
        co.m = tgt + dev * (1 - kap) + p.beta * Fm + Fs[co.sec] + p.oil * 0.5 * rOil + p.geo * 0.012 * dGeo + p.cu * rCu + p.exp * 0.15 * rFx + (V3 ? (K4 ? K4.idio : 0.8) : 1) * p.sig * R.n() + co.jump + (F.co[sym] || 0); co.jump = 0;
        px = fair * Math.exp(co.m);
        if (px > prev * 1.3) { px = prev * 1.3; co.m = Math.log(px / fair); } else if (px < prev * 0.7) { px = prev * 0.7; co.m = Math.log(px / fair); }
      }
      const pc = prev * co.shares, ret = px / prev - 1, vol = Math.round(co.shares * 0.004 * Math.exp(Math.min((0.45 * Math.abs(ret)) / p.sig, 2.5) + 0.35 * R.n()));
      pushBar(M, a, px, p.sig * 1.1, vol, true); tr[sym] = (a.last + dps) / prev - 1; if (M.v3 && Math.abs(tr[sym]) >= 0.05) co.attIn = Math.min(1, (co.attIn || 0) + 0.2);
      const cn = a.last * co.shares, isT = co.sec === 'TECH' || co.sec === 'SEMI', isV = co.sec === 'FIN' || co.sec === 'UTIL' || co.sec === 'CONSUMER' || co.sec === 'ENERGY' || co.sec === 'BUILD';
      capPrev.ALL += pc; capNow.ALL += cn; if (isT) { capPrev.T += pc; capNow.T += cn; } if (isV) { capPrev.V += pc; capNow.V += cn; }
      sumM += co.m - co.bias; nM++; (secAgg[co.sec] = secAgg[co.sec] || [0, 0])[0] += co.m - co.bias; secAgg[co.sec][1]++;
    }
    M.avgM = nM ? sumM / nM : 0; for (const s in secAgg) M.secM[s] = secAgg[s][0] / secAgg[s][1];
    const ix = M.idx, rIdx = capPrev.ALL ? capNow.ALL / capPrev.ALL - 1 : 0;
    ix.ALL.last *= 1 + rIdx; if (V3) M.today.why = Math.abs(rIdx) >= 0.02 ? whyOf(parts, rateS, cpiS, eY, M) : null; ix.ALL.c.push(ix.ALL.last); ix.TEC.last *= capPrev.T ? capNow.T / capPrev.T : 1; ix.TEC.c.push(ix.TEC.last); ix.VAL.last *= capPrev.V ? capNow.V / capPrev.V : 1; ix.VAL.c.push(ix.VAL.last);
    // 채권
    MM.BONDS.forEach(b => { const a = A[b.sym], y = mc[b.curve] + (b.spread ? mc[b.spread] : 0), cl = MM.bondPx(a.cpn, y, b.T); a.y = y; if (M.v5) { a.clp = a.cl == null ? cl : a.cl; a.cl = cl; } pushBar(M, a, M.v5 ? cl + a.cpn * 25 * ((d % Q) / Q) : cl, 0.0012, 0);   /* 엔진 5: 가격에 경과 이자를 넣는다 — 이자 지급일에 그만큼 빠지므로 하루만 들고 분기 이자를 받을 수 없다 */ if (d > 0 && d % Q === 0) M.today.divs.push({ id: 'cpn:' + b.sym + ':' + d, sym: b.sym, per: a.cpn * 25, cpn: true }); });
    // ETF (기초자산 수익률로 NAV 계산)
    MM.ETFS.forEach(e => {
      const a = A[e.sym]; let r = 0;
      if (e.kind === 'eq') { let w = 0, s = 0; for (const sym of M.stocks) { if (tr[sym] == null) continue; const co = M.cos[sym]; if (e.syms ? !e.syms.includes(sym) : e.secs && !e.secs.includes(co.sec)) continue; const wt = e.syms ? 1 : (A[sym].last / (1 + tr[sym])) * co.shares; w += wt; s += wt * tr[sym]; } r = w ? s / w : 0; }
      else if (e.kind === 'bond') { const b = A[e.under], n = b.c.length; r = (M.v5 ? b.cl / b.clp - 1 : n > 1 ? b.c[n - 1] / b.c[n - 2] - 1 : 0) + b.y / 100 / 252; }
      else if (e.kind === 'cmd') { const b = A[e.under], n = b.c.length; r = n > 1 ? b.c[n - 1] / b.c[n - 2] - 1 : 0; }
      else r = e.mult * rIdx;
      a.nav *= 1 + r - e.fee / 252; pushBar(M, a, a.nav, 0.006 + Math.abs(r) * 0.3, Math.round((3e10 / a.nav) * Math.exp(0.4 * Rk.n()) * (1 + 15 * Math.abs(r))));
    });
    // 분기 말 결산
    if (d > 0 && d % Q === 0) {
      const qi = d / Q - 1; let i = 0;
      for (const sym of M.stocks) {
        const co = M.cos[sym], a = A[sym]; if (!a.active || co.deal) continue;
        if (co.turnQ === qi) {                                  // 구조조정의 성패가 드러나는 분기
          if (rc(M, sym).chance(clamp(co.turnP, 0.05, 0.95))) { co.fixedOpex *= 0.8; co.gm += 0.025; co.g += 0.03; co.gHat += 0.02; co.nmExp += 0.02; co.jump += 0.2; co.turnQ = -1; co.turned = 1;
            news(M, 'turn', 3, `${a.ko} 구조조정 성과 가시화`, `${jo(a.ko, '이', '가')} 부실 사업 정리와 인력 재배치를 마무리했다. 고정비가 크게 줄어 다음 분기부터 이익 체력이 달라질 전망이다.`, [sym], { brk: 1, why: '구조조정이 성공하면 고정비가 내려가 같은 매출에서도 이익이 크게 늘어난다. 성공 여부는 경영진 역량과 재무 여력에 달려 있었다.' }); }
          else { co.oneOff += 0.06 * co.lastRev; co.jump -= 0.14; co.turnP -= 0.08; co.turnQ = qi + 5;
            news(M, 'turn', 2, `${a.ko} 구조조정 차질, 추가 손실 반영`, `${a.ko}의 자산 매각이 지연되면서 구조조정 비용이 예상보다 불어났다.`, [sym], { why: '구조조정은 실패하면 비용만 남는다. 차입금이 많을수록 버틸 시간이 짧다.' }); }
        }
        co.pending = closeQuarter(M, co, qi, qtd, false); co.relDay = d + 3 + (i++ % 13);
      }
      M.qa = newQa();
    }
    corporateActions(M);
    rivalsDay(M);
  }
  const newQa = () => ({ n: 0, y: 0, pi: 0, r: 0, oil: 0, fx: 0, geo: 0, cmd: { WHEAT: 0, COFFEE: 0, COPR: 0, LITH: 0 } });

  function corporateActions(M) {
    const d = M.day, A = M.assets, R = M.RS.init;
    for (const sym of M.stocks) {
      const t = M.cos[sym], a = A[sym]; if (!a.active || !t.deal || d < t.deal.close) continue;
      const acq = M.cos[t.deal.acq], aa = A[t.deal.acq];
      if (t.deal.fail || !aa.active) { t.deal = null; t.m -= 0.2; M.dealOpen = false; news(M, 'mna', 3, `${aa.ko}의 ${a.ko} 인수 무산`, `경쟁 당국이 시장 지배력 확대를 이유로 기업결합을 불허했다.`, [sym, aa.sym], { why: '인수 발표 뒤 주가가 제안가보다 낮게 거래되는 폭은 무산 위험의 가격이다.' }); continue; }
      const cost = t.deal.offer * t.shares, cashPart = Math.min(acq.cash * 0.5, cost * 0.3), debtPart = cost - cashPart, tEq = t.cash + t.nca - t.debt - t.opLiab;
      acq.revTrend += t.revTrend; acq.lastRev += t.lastRev; acq.expRev += t.expRev; acq.fixedOpex += t.fixedOpex * 0.9;
      acq.cash += t.cash - cashPart; acq.debt += debtPart + t.debt; acq.nca += t.nca + cost - tEq; acq.opLiab += t.opLiab; acq.xfin += debtPart + t.debt; acq.xinv -= cost + t.debt - t.cash;
      a.active = false; a.acquired = true; M.dealOpen = false; M.dealCount++; M.today.actions.push({ type: 'cashout', sym, px: t.deal.offer });
      news(M, 'mna', 2, `${aa.ko}, ${a.ko} 인수 완료`, `${jo(aa.ko, '이', '가')} ${a.ko} 지분 전량을 주당 ${Math.round(t.deal.offer).toLocaleString('ko-KR')}원에 인수했다. ${a.ko} 주주는 현금을 받고 주식은 상장폐지된다.`, [aa.sym]);
    }
    for (const sym of M.stocks) {                                 // 액면분할
      const a = A[sym], co = M.cos[sym]; if (!a.active || co.deal || a.last < 500000) continue; const k = 10;
      ['o', 'h', 'l', 'c'].forEach(f => { a[f] = a[f].map(x => x / k); }); a.v = a.v.map(x => x * k); a.last /= k; co.shares *= k;
      co.fin.forEach(f => { f.shares *= k; f.dps /= k; }); if (co.pending) { co.pending.shares *= k; co.pending.dps /= k; } M.divQ.forEach(q => { if (q.sym === sym) q.per /= k; });
      M.today.actions.push({ type: 'split', sym, k }); news(M, 'split', 1, `${a.ko}, 1주를 ${k}주로 액면분할`, `보유 수량은 ${k}배가 되고 주가는 ${k}분의 1로 조정된다. 보유 가치는 변하지 않는다.`, [sym]);
    }
    M.ipo = M.ipo.filter(x => {
      const def = MM.COMPANIES.find(c => c.sym === x.sym);
      if (d === x.day - 20) news(M, 'sign', 1, `${def.ko}, 상장 예비심사 청구`, `${def.biz} 심사를 통과하면 약 한 달 뒤 상장한다.`, [], { sign: 1 });
      if (x.day !== d) return true;
      initCo(M, def, R.range(-0.05, 0.3));
      news(M, 'ipo', 2, `${def.ko}(${def.sym}) 신규 상장`, `${jo(def.ko, '이', '가')} 공모가 ${def.px.toLocaleString('ko-KR')}원으로 상장했다. ${def.biz} 다음 거래일부터 매매할 수 있다.`, [def.sym], { hint: '신규 상장주는 공개된 실적이 짧아 변동성이 큽니다.' });
      return false;
    });
  }

  /* 게임 시작일에 적용되는 숨은 속성과 시나리오 */
  function applyStart(M) {
    const R = M.RS.init, o = M.opt, sc = o.scen || {}, mc = M.macro, A = M.assets, d = M.day;
    for (const sym of M.stocks) {
      const co = M.cos[sym]; if (!A[sym].active) continue;
      if ((co.arch === 'growth' || co.arch === 'startup') && R.chance(sc.hype || o.hype)) { co.hype = true; co.g *= 0.5; }      // 기대만 높은 기업: 실제 성장은 이미 꺾였다
      if (co.arch === 'turn') { co.turnP = R.range(0.35, 0.7) + (co.mgmt - 3) * 0.08; co.turnQ = Math.floor(d / Q) + 3 + Math.floor(R.u() * 6); }
      if (sc.mAll) co.m += sc.mAll; if (sc.m && sc.m[co.sec]) co.m += sc.m[co.sec];
    }
    if (sc.macro) Object.assign(mc, sc.macro);
    (sc.script || []).forEach(([off, k]) => M.script.push({ day: d + (off < 0 ? 280 + Math.floor(R.u() * 280) : off), k }));
    const ip = MM.COMPANIES.filter(c => c.ipo), win = [[130, 330], [430, 800]]; ip.forEach((c, i) => M.ipo.push({ sym: c.sym, day: d + Math.round(R.range(win[i][0], win[i][1])) }));
  }

  /* ───────── 라이벌 투자자: 같은 시장, 같은 원금, 공개 정보만으로 규칙에 따라 매매 ───────── */
  const RIVALS = [
    { k: 'value', ko: '윤가람', style: '가치투자', every: 21, d: '이익과 자산에 비해 싼 기업을 사서 기다린다.' },
    { k: 'growth', ko: '서지후', style: '성장주', every: 21, d: '매출이 가장 빠르게 느는 기업에 집중한다.' },
    { k: 'momo', ko: '강태오', style: '단기 모멘텀', every: 5, d: '최근 가장 강한 종목으로 매주 갈아탄다.' },
    { k: 'income', ko: '문혜린', style: '배당', every: 21, d: '배당수익률이 높은 종목과 국채를 모은다.' },
    { k: 'macro', ko: '한서준', style: '거시경제', every: 21, d: '경기 국면에 따라 자산군 비중을 바꾼다.' },
    { k: 'cmdty', ko: '오현우', style: '원자재', every: 10, d: '오르는 원자재와 에너지 기업에 투자한다.' },
    { k: 'risk', ko: '정다은', style: '위험관리', every: 21, d: '주식·채권·금을 나눠 담고 낙폭이 커지면 줄인다.' },
    { k: 'contra', ko: '백도윤', style: '역발상', every: 21, d: '가장 많이 떨어진 흑자 기업을 산다.' }
  ];
  MM.RIVAL_DEF = RIVALS;
  const rnw = (M, r) => { let v = r.cash; for (const s in r.pos) v += r.pos[s].qty * M.assets[s].last; return v; };
  function rivalTarget(M, r) {
    const A = M.assets, act = M.stocks.filter(s => A[s].active && !M.cos[s].deal && A[s].c.length > 130), w = {}, ret = (s, k) => { const c = A[s].c, n = c.length; return n > k ? c[n - 1] / c[n - 1 - k] - 1 : 0; };
    const rt = {}; const R_ = s => rt[s] || (rt[s] = MM.ratios(M, s)), top = (list, f, n) => list.slice().sort((a, b) => f(b) - f(a)).slice(0, n);
    if (r.k === 'value') top(act.filter(s => R_(s).per && R_(s).pbr), s => -R_(s).per * R_(s).pbr, 6).forEach(s => (w[s] = 0.15));
    else if (r.k === 'growth') top(act.filter(s => R_(s).growth != null && ret(s, 63) > -0.15), s => R_(s).growth, 5).forEach(s => (w[s] = 0.18));
    else if (r.k === 'momo') top(act.concat(['MKT', 'TEC']).filter(s => { const c = A[s].c, n = c.length; let m = 0; for (let i = n - 60; i < n; i++) m += c[i]; return ret(s, 63) > 0 && c[n - 1] > m / 60; }), s => ret(s, 63), 4).forEach(s => (w[s] = 0.235));
    else if (r.k === 'income') { top(act.filter(s => R_(s).ni > 0), s => R_(s).dy, 6).forEach(s => (w[s] = 0.12)); w.KTB10 = 0.2; }
    else if (r.k === 'macro') Object.assign(w, { recovery: { MKT: 0.6, TEC: 0.2, COPR: 0.1 }, expansion: { MKT: 0.7, TEC: 0.2 }, overheat: { MKT: 0.3, OIL: 0.2, GOLD: 0.15, PETR: 0.15 }, slowdown: { B10: 0.4, MKT: 0.2, GOLD: 0.2, DIV: 0.1 }, recession: { B10: 0.5, GOLD: 0.25, MKT: 0.1, USD: 0.1 } }[M.macro.phase]);
    else if (r.k === 'cmdty') { top(MM.CMDS.map(c => c.sym).filter(s => ret(s, 63) > 0), s => ret(s, 63), 3).forEach(s => (w[s] = 0.2)); w.PETR = 0.15; w.GLD = 0.15; }
    else if (r.k === 'risk') { const pk = Math.max(...r.nav.slice(-126), 1), dd = r.nav.length ? r.nav[r.nav.length - 1] / pk - 1 : 0; Object.assign(w, dd < -0.08 ? { MKT: 0.15, B10: 0.45, GLD: 0.1 } : { MKT: 0.35, B10: 0.35, GLD: 0.1, DIV: 0.1 }); }
    else top(act.filter(s => R_(s).ni > 0 && R_(s).debtR != null && R_(s).debtR < 3), s => -ret(s, 126), 5).forEach(s => (w[s] = 0.17));
    for (const s in w) if (!A[s] || !A[s].active) delete w[s];
    return w;
  }
  function rivalTrade(M, r, sym, dv) {            // dv: 목표 대비 부족(+)·초과(−) 금액
    const a = M.assets[sym], st = MM.STEP[a.cls], [fr, tr] = MM.FEES[a.cls], f = M.opt.fee, p = r.pos[sym];
    if (dv < 0) { if (!p) return; let q = Math.min(p.qty, Math.ceil(-dv / a.last / st) * st); if (p.qty - q < st) q = p.qty; const px = a.last * 0.9995, amt = px * q, co = (p.cost * q) / p.qty;
      r.cash += amt * (1 - fr * f - tr); const pr = { sym, ret: amt / co - 1, pnl: amt - co, d: M.day }; if (!r.best || pr.pnl > r.best.pnl) r.best = pr; if (!r.worst || pr.pnl < r.worst.pnl) r.worst = pr; r.trades++;
      p.cost -= co; p.qty = +(p.qty - q).toFixed(4); if (p.qty < st) delete r.pos[sym]; }
    else { const px = a.last * 1.0005, q = Math.floor(Math.min(dv, r.cash * 0.995) / (px * (1 + fr * f)) / st) * st; if (q <= 0) return; const amt = px * q; r.cash -= amt * (1 + fr * f); const o = r.pos[sym] || (r.pos[sym] = { qty: 0, cost: 0 }); o.qty = +(o.qty + q).toFixed(4); o.cost += amt; r.trades++; }
  }
  function rivalsDay(M) {
    const d = M.day, o = M.opt; if (d < M.start) return;
    for (const r of M.rivals) {
      if (d === M.start) { r.cash = o.cap; r.units = o.cap / 1000; r.dep = o.cap; }
      for (const x of M.today.actions) { const p = r.pos[x.sym]; if (!p) continue; if (x.type === 'split') { p.qty *= x.k; continue; } const amt = x.type === 'cashout' ? x.px * p.qty : 0, pr = { sym: x.sym, ret: amt / p.cost - 1, pnl: amt - p.cost, d }; r.cash += amt; if (!r.best || pr.pnl > r.best.pnl) r.best = pr; if (!r.worst || pr.pnl < r.worst.pnl) r.worst = pr; delete r.pos[x.sym]; }
      for (const dv of M.today.divs) { const p = r.pos[dv.sym]; if (p) r.cash += p.qty * dv.per * 0.846; }
      if (d > M.start && (d - M.start) % 21 === 0 && o.monthly) { const nw = rnw(M, r); r.units += o.monthly / (nw / r.units); r.cash += o.monthly; r.dep += o.monthly; }
      if ((d - M.start) % r.every === 0) {
        const w = rivalTarget(M, r), nw = rnw(M, r), band = nw * 0.025, diff = {};
        for (const s in r.pos) diff[s] = (w[s] || 0) * nw - r.pos[s].qty * M.assets[s].last; for (const s in w) if (!(s in diff)) diff[s] = w[s] * nw;
        Object.keys(diff).filter(s => diff[s] < -band || (!w[s] && diff[s] < 0)).forEach(s => rivalTrade(M, r, s, diff[s]));
        Object.keys(diff).filter(s => diff[s] > band).sort((a, b) => diff[b] - diff[a]).forEach(s => rivalTrade(M, r, s, diff[s]));
      }
      const nw = rnw(M, r); r.eq.push(nw); r.nav.push(nw / r.units);
    }
  }
  MM.rivalNW = rnw;

  /* opt: { start 게임 시작일, cap 원금, monthly 월 적립, fee 수수료 배수, crisis 위기 강도, neg 악재 빈도, evRate 사건 빈도, hype 과대평가 비율, bankr 부도 민감도, scen 시나리오 } */
  MM.createMarket = function (seed, opt, toDay) {
    const R = MM.rng(seed), o = Object.assign({ start: H, cap: 1e7, monthly: 3e5, fee: 1, crisis: 1, neg: 1, evRate: 1, hype: 0.33, bankr: 1, scen: null, eng: 1, ov: null }, opt || {}), v2 = o.eng >= 2, RS = {}; STREAMS.forEach(k => (RS[k] = v2 ? MM.rng(hs(seed, 's', k)) : R));
    if (o.scen && o.scen.neg) o.neg = o.scen.neg;
    const M = { seed, opt: o, start: o.start, day: -1, R, v2, v3: o.eng >= 3, v4: o.eng >= 4, v5: o.eng >= 5, RS, RC: {}, ovi: 0, assets: {}, order: [], stocks: [], cos: {}, news: [], nid: 0, eid: 0, evs: [], script: [], lastEv: {}, today: { divs: [], actions: [] }, divQ: [], ipo: [], qa: newQa(), avgM: 0, secM: {}, dealOpen: false, dealCount: 0, prevOil: 0,
      macro: { y: 0.3, pi: 2.6, r: R0, u: 3.9, gdp: 2.5, pmi: 51, cci: 101, m2: 6.7, liq: 0.1, s: 0.1, geo: 0, y10: Y10_0, y3: 3.1, y5: 3.25, ig: 0.75, hy: 3.4, rf: 3.25, fx: FX0, fxShift: 0, eur: 1.08, jpy: 150, cny: 7.2, infl: 1, heat: 0, hpi: 1, phase: 'expansion', phaseAge: 0, lastMove: 0 },
      mh: { d: [], gdp: [], cpi: [], rate: [], unemp: [], cci: [], pmi: [], y10: [], fx: [], gap: [], phase: [] },
      idx: { ALL: { ko: 'MM 종합', c: [], last: 1000 }, TEC: { ko: 'MM 테크', c: [], last: 1000 }, VAL: { ko: 'MM 밸류', c: [], last: 1000 } },
      rivals: RIVALS.map(r => Object.assign({ cash: 0, pos: {}, units: 1, dep: 0, eq: [], nav: [], best: null, worst: null, trades: 0 }, r)) };
    const mc = M.macro;
    M.qtd = { y: mc.y, pi: mc.pi, r: mc.r, oil: OIL0, fx: FX0, geo: 0, cmd: { WHEAT: 1, COFFEE: 1, COPPER: 1, LITH: 1 } };
    MM.CMDS.forEach(c => mkAsset(M, c.sym, 'cmd', c.ko, c.p0 * FX0, { u: [], uLast: c.p0, shift: 0, jolt: 0, unit: c.unit }));
    mkAsset(M, 'USD', 'fx', '미국 달러', FX0, { unit: '1달러' }); mkAsset(M, 'EUR', 'fx', '유로', FX0 * 1.08, { unit: '1유로' }); mkAsset(M, 'JPY', 'fx', '일본 엔', (FX0 / 150) * 100, { unit: '100엔' }); mkAsset(M, 'CNY', 'fx', '중국 위안', FX0 / 7.2, { unit: '1위안' });
    MM.CRYPTO.forEach(c => mkAsset(M, c.sym, 'crypto', c.ko, c.p0, {}));
    MM.BONDS.forEach(b => { const y = mc[b.curve] + (b.spread ? mc[b.spread] : 0), cpn = Math.round(y * 4) / 4; mkAsset(M, b.sym, 'bond', b.ko, MM.bondPx(cpn, y, b.T), { cpn, T: b.T, y, unit: '액면 1만 원' }); });
    MM.COMPANIES.forEach(def => { if (!def.ipo) initCo(M, def); });
    MM.ETFS.forEach(e => mkAsset(M, e.sym, 'etf', e.ko, e.px, { nav: e.px, kind: e.kind }));
    publishMacro(M);
    const end = Math.max(o.start, toDay || o.start);
    while (M.day < end) step(M);
    return M;
  };
  MM.stepMarket = step;
  MM.barAt = (a, d) => { const i = d - a.d0; return i >= 0 && i < a.c.length ? i : -1; };
  MM.upcoming = function (M) {
    const d = M.day, ev = []; let rd = d + 1; while (rd % 42 !== 10) rd++;
    ev.push({ d: d + (MO - (d % MO)), t: '월간 경제지표 발표', k: '물가 · 고용 · PMI', ic: 'chart-column' }, { d: rd, t: '기준금리 결정', k: `현재 ${M.macro.r.toFixed(2)}%`, ic: 'landmark' });
    for (const sym of M.stocks) { const co = M.cos[sym], a = M.assets[sym]; if (!a.active) continue; if (co.pending) ev.push({ d: co.relDay, t: a.ko + ' 실적 발표', k: MM.qLabel(co.pending.qi), sym, ic: 'file-text' }); if (co.deal) ev.push({ d: co.deal.close, t: a.ko + ' 인수 종결 예정', k: '주당 ' + Math.round(co.deal.offer).toLocaleString('ko-KR') + '원', sym, ic: 'git-merge' }); }
    M.divQ.forEach(q => ev.push({ d: q.day, t: M.assets[q.sym].ko + ' 배당 지급', k: '주당 ' + q.per.toLocaleString('ko-KR') + '원', sym: q.sym, ic: 'coins' }));
    return ev.sort((a, b) => a.d - b.d);
  };
})(typeof window !== 'undefined' ? window : globalThis);
