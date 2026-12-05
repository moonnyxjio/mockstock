/* 밸런스 측정(개발용) — 실행: npm run balance -- [정책=all] [시드 수=20] [년=5] [난이도=normal] [엔진]
   정책: idle(방치) · index(종합 ETF 보유 + 월 적립) · random(5거래일마다 무작위 매매) · value(내부 적정가 대비 가장 싼 5종목, 실력 상한선)
   research(리서치만 보고 투자: 분석 포인트로 애널리스트 리포트를 받아 범위 중간값 기준 상위 5종목 — 실제 플레이어에 가까운 실력 플레이)
   결정 카드는 항상 첫 선택지. 화면 없이 엔진만 돌린다. 결과는 JSON 한 줄씩. */
const loadEngine = require('./load-engine');
const MM = loadEngine();
const [polArg = 'all', seedsArg = '20', yearsArg = '5', diff = 'normal', engArg] = process.argv.slice(2);
if (process.env.BAL) { const o = JSON.parse(process.env.BAL); Object.assign(MM.BAL[diff], o); Object.assign(MM.BAL4[diff], o); }   // 수치 실험: BAL='{"kap0":0.002}'
const SEEDS = +seedsArg, YEARS = +yearsArg, ENG = engArg ? +engArg : undefined;
const q = (a, p) => { a = [...a].sort((x, y) => x - y); return a.length ? a[Math.min(a.length - 1, Math.floor(p * a.length))] : null; };
const r1 = x => Math.round(x * 1000) / 10;

function run(pol) {
  const res = { lv: Array.from({ length: YEARS }, () => []), ixM: [], ixY: [], ixD: [], exc: [], stops: [], modal: 0, months: 0, xp: 0, ach: {}, pk: {} };
  for (let s = 1; s <= SEEDS; s++) {
    const cfg = { seed: 1000 + s, camp: 'free', diff }; if (ENG) cfg.eng = ENG;
    const G = MM.newGame(cfg), { P, M } = G; let st = 0, rs = s * 7919;
    const rnd = () => ((rs = (rs * 1103515245 + 12345) % 2147483648) / 2147483648);
    const buy = (sym, cash) => { const a = M.assets[sym], qty = Math.floor(cash / (a.last * 1.01)); if (qty > 0) MM.placeOrder(P, M, { sym, side: 'buy', type: 'market', qty }); };
    const sellAll = sym => { const qty = MM.availQty(P, M, sym); if (qty > 0) MM.placeOrder(P, M, { sym, side: 'sell', type: 'market', qty }); };
    if (pol === 'index') buy('MKT', MM.availCash(P, M) * 0.98);
    for (let d = 1; d <= 252 * YEARS; d++) {
      const r = MM.advance(G); if (P.pend) MM.decide(G, 0);
      { const c = M.idx.ALL.c, x = Math.abs(c[c.length - 1] / c[c.length - 2] - 1); if (x >= 0.02) { res.big = (res.big || 0) + 1; if (M.today.why && M.today.why.k !== 'noise') res.bigWhy = (res.bigWhy || 0) + 1; } }
      const hard = r.dec || r.out.some(e => e.pause);
      if (hard) { st++; r.out.filter(e => e.pause).forEach(e => (res.pk[e.k] = (res.pk[e.k] || 0) + 1)); if (r.dec) res.pk['dec:' + r.dec.k] = (res.pk['dec:' + r.dec.k] || 0) + 1; }
      if (r.report) { res.months++; const modal = MM.reportModal ? MM.reportModal(r.report, r) : true; if (modal) res.modal++; res.stops.push(st + (modal ? 1 : 0)); st = 0; }
      if (pol === 'index' && r.report) buy('MKT', MM.availCash(P, M) * 0.98);
      if (pol === 'random' && d % 5 === 0) {
        const syms = M.stocks.filter(x => M.assets[x].active);
        if (rnd() < 0.5) buy(syms[Math.floor(rnd() * syms.length)], MM.availCash(P, M) * 0.2);
        else { const h = Object.keys(P.pos).filter(x => M.assets[x].cls === 'stock'); if (h.length) sellAll(h[Math.floor(rnd() * h.length)]); }
      }
      if (pol === 'value' && r.report) {
        const sc = M.stocks.filter(x => M.assets[x].active && M.cos[x] && !M.cos[x].deal).map(x => [x, MM._fairOf(M, M.cos[x]) / M.assets[x].last]).sort((a, b) => b[1] - a[1]);
        const top = new Set(sc.slice(0, 5).map(z => z[0]));
        Object.keys(P.pos).forEach(x => { if (!top.has(x) && M.assets[x].cls === 'stock') sellAll(x); });
        const nw = MM.netWorth(P, M); top.forEach(x => { const a = M.assets[x], have = ((P.pos[x] && P.pos[x].qty) || 0) * a.last; buy(x, Math.min(nw * 0.19 - have, MM.availCash(P, M))); });
      }
      if (pol === 'research') {
        const est = (G._est = G._est || {});
        if (d % 5 === 0) { const act = M.stocks.filter(x => M.assets[x].active && M.cos[x] && !M.cos[x].deal);
          const hot = act.filter(x => est[x] && est[x].up > 0.15 && M.day - est[x].d < 63 && est[x].n < 3).sort((a, b) => est[b].up - est[a].up), old = act.slice().sort((a, b) => ((est[a] && est[a].d) || 0) - ((est[b] && est[b].d) || 0));
          for (const x of hot.concat(old)) { if (P.ap < MM.repCost(P, 'analyst')) break; const rr = MM.research(G, 'analyst', x); if (!rr.ok) break; const row = rr.rep.L.find(l => l[0] === '현재가 대비(중간값)'), tr = rr.rep.L.find(l => l[0] === '추정 정밀도');
            est[x] = { up: parseFloat(row[1]) / 100, d: M.day, px: M.assets[x].last, n: tr ? parseInt(tr[1]) : 1 }; } }
        if (r.report) { const sc = Object.keys(est).filter(x => M.assets[x].active && M.day - est[x].d <= 126).map(x => [x, (1 + est[x].up) * est[x].px / M.assets[x].last - 1]).filter(z => z[1] > 0.1).sort((a, b) => b[1] - a[1]);
          const top = new Set(sc.slice(0, 5).map(z => z[0])); Object.keys(P.pos).forEach(x => { if (!top.has(x) && M.assets[x].cls === 'stock') sellAll(x); });
          const nw = MM.netWorth(P, M); top.forEach(x => { const a = M.assets[x], have = ((P.pos[x] && P.pos[x].qty) || 0) * a.last; buy(x, Math.min(nw * 0.19 - have, MM.availCash(P, M))); }); }
      }
      if (d % 252 === 0) res.lv[d / 252 - 1].push(P.lv);
    }
    const c = M.idx.ALL.c, s0 = P.startDay;
    for (let d = s0 + 21; d <= M.day; d += 21) res.ixM.push(c[d] / c[d - 21] - 1);
    for (let d = s0 + 252; d <= M.day; d += 252) res.ixY.push(c[d] / c[d - 252] - 1);
    const dr = []; for (let d = s0 + 1; d <= M.day; d++) dr.push(Math.log(c[d] / c[d - 1])); res.ixD.push(Math.sqrt((dr.reduce((a, b) => a + b * b, 0) / dr.length) * 252));
    res.exc.push(Math.pow(1 + MM.perf(P, M).excess, 1 / YEARS) - 1);
    for (const k in P.ach) res.ach[k] = (res.ach[k] || 0) + 1;
    let t = P.xp; for (let l = 1; l < P.lv; l++) t += MM.needXP(l); res.xp += t;
  }
  const abs = res.ixM.map(Math.abs), sd = Math.sqrt(res.ixM.reduce((s, x) => s + x * x, 0) / res.ixM.length);
  return { pol, diff, eng: ENG || 'default', seeds: SEEDS, years: YEARS,
    level: res.lv.map(a => q(a, 0.5)), level5Range: [Math.min(...res.lv[YEARS - 1]), Math.max(...res.lv[YEARS - 1])], xp: Math.round(res.xp / SEEDS),
    excessPerYear: r1(q(res.exc, 0.5)),
    index: { monthSD: r1(sd), monthAbsMed: r1(q(abs, 0.5)), over10: r1(abs.filter(x => x > 0.1).length / abs.length), dailyAnnual: r1(q(res.ixD, 0.5)), bigDaysPerYear: Math.round((res.big || 0) / SEEDS / YEARS), bigWithCause: r1((res.bigWhy || 0) / Math.max(1, res.big || 0)), year: [r1(Math.min(...res.ixY)), r1(q(res.ixY, 0.1)), r1(q(res.ixY, 0.5)), r1(q(res.ixY, 0.9)), r1(Math.max(...res.ixY))] },
    stopsPerMonth: Math.round((res.stops.reduce((a, b) => a + b, 0) / res.stops.length) * 100) / 100, reportModalShare: r1(res.modal / res.months),
    ach: res.ach, pauses: res.pk };
}
for (const p of polArg === 'all' ? ['idle', 'index', 'random', 'research', 'value'] : polArg.split(',')) console.log(JSON.stringify(run(p)));
