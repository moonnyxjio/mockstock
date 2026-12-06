#!/usr/bin/env node
/* gx-r03: 출시 검증 스레드의 tools/qa/release/r03-balance.cjs(PR #13, claude/release-verify 46c15ac)를 그대로 복사하고
   결과에 분야 숙련도(gx)·대표 칭호(title) 두 칸만 더했다. ROOT 환경변수로 다른 작업 트리를 잴 수 있다.
   사용: OUT=/tmp/r03 node tools/qa/growth/gx-r03.cjs <전략|all> 10 10 */
/* R-03 출시 필수 검증: 주요 성장 경로(투자 · 1인 사업 · 점포 · 창업 · 생활)의 밸런스를 여러 전략 × 여러 시드로 잰다.
   성공만 보지 않는다 — 붕괴 · 손실 · 정체 · 회생과 「잘못된 결정」 전략의 결과도 같이 센다. 게임 코드는 바꾸지 않는다.
   사용: node tools/qa/release/r03-balance.cjs [전략,…|all] [시드 수=6] [년=10]   결과: $OUT/r03-<전략>.json (판 하나당 한 줄)
   병렬: 전략마다 따로 띄운다(예: for s in …; do node r03-balance.cjs $s 6 10 & done).
   기준(판 하나): 투입 원금 = 시작 순자산 + 월 적립 누계(P.monthly × 개월). P.netIn은 소비를 인출로 빼므로 쓰지 않는다. 최종 순자산(MM.wealth total) / 원금 = 배수, 연복리 CAGR.
     붕괴: 어느 시점이든 순자산 ≤ 0, 또는 최종 배수 < 0.2      손실: 최종 배수 < 1      정체: CAGR < 3% (원금은 지킴)
     성장: 3% ≤ CAGR < 15%      급성장: CAGR ≥ 15%      회생: 어느 시점 배수 < 0.5 였다가 최종 배수 ≥ 1 */
const fs = require('fs'), path = require('path'), os = require('os');
const ROOT = process.env.ROOT || path.resolve(__dirname, '../../..'), OUT = process.env.OUT || os.tmpdir();
const MM = require(path.join(ROOT, 'tools/qa/load.js'))(ROOT);
const quiet = console.log; console.log = () => {};
const [stArg = 'all', seedArg = '6', yrArg = '10'] = process.argv.slice(2), SEEDS = +seedArg, YEARS = +yrArg;
const T = f => { try { return f(); } catch (e) { return { ok: false, ex: e.message }; } };
const W = G => MM.wealth(G.P, G.M).total, cash = G => MM.availCash(G.P, G.M);
const stocks = G => G.M.stocks ? G.M.stocks.filter(s => G.M.assets[s].active) : Object.keys(G.M.assets).filter(s => G.M.assets[s].cls === 'stock' && G.M.assets[s].active);
const mom = (G, s, n = 21) => { const c = G.M.assets[s].c || []; return c.length > n ? c[c.length - 1] / c[c.length - 1 - n] - 1 : 0; };
const buy = (G, s, amt) => { const a = G.M.assets[s]; if (!a || !a.active) return; const q = Math.floor(amt / (a.last * 1.01) / (MM.STEP[a.cls] || 1)) * (MM.STEP[a.cls] || 1); if (q > 0) return T(() => MM.placeOrder(G.P, G.M, { sym: s, side: 'buy', type: 'market', qty: q })); };
const sellAll = (G, s) => { const q = MM.availQty ? MM.availQty(G.P, G.M, s) : (G.P.pos[s] || {}).qty; if (q > 0) return T(() => MM.placeOrder(G.P, G.M, { sym: s, side: 'sell', type: 'market', qty: q })); };
const myCos = G => G.P.biz ? G.P.biz.cos.filter(c => c.owner === 'me' && !c.dead && !c.hold) : [];
function runCo(G, c, good) {
  if (!c.execs.CEO && c.cands && c.cands.length) { const k = c.cands.filter(x => x.role === 'CEO').sort((a, b) => b.ab - a.ab)[0]; if (k) T(() => MM.bizHire(G, c.id, k.id)); }
  if (c.execs.CEO && !(c.auto && c.auto.on)) T(() => MM.autoSet(G, c.id, { on: true, goal: 'bal', perm: { hire: 1, debt: 1, raise: 0, div: 1, dev: 1, mktg: 1, capex: 1 }, maxSpend: 5e10, maxRD: 5e10, maxDebt: 1e10 }));
  /* 성실한 플레이어(good): 개발이 없으면 착수, 끝나면 출시, 법인 현금이 석 달 운영비 밑이면 투자 유치 → 대출 → 개인 출자(개인 현금의 절반까지) 순으로 메운다 */
  if (good) { const mk = (MM.BIZ_MARKETS || []).find(x => x.k === c.mk) || { devBase: 1e8, devMon: 10, over: 1e7 }, b0 = mk.devBase / mk.devMon;
    if (!c.dev && !c.prods.some(p => p.alive)) T(() => MM.bizDevStart(G, c.id, { name: c.name + ' 1', delta: 0, budget: b0, risk: 'safe' }));
    if (c.dev && c.dev.st === 'done') T(() => MM.bizLaunch(G, c.id, Math.round(c.mkt.pref)));
    const burn = mk.over + (c.dev ? c.dev.budget : 0) + (c.mktg || 0);
    if (c.cash < burn * 3) { let r = T(() => MM.bizRaise(G, c.id, 0.15)); if (!(r && r.ok)) { const lim = MM.bizLoanLimit ? MM.bizLoanLimit(c) - c.debt : 0; if (lim > 1e7) r = T(() => MM.bizLoan(G, c.id, Math.min(lim, burn * 6))); }
      if (!(r && r.ok)) { const amt = Math.floor(Math.min(cash(G) * 0.5, burn * 6)); if (amt > 1e6) r = T(() => MM.bizInject(G, c.id, amt)); } if (r && r.ok) G._rescue = (G._rescue || 0) + 1; } }
  if (!c.listed && !c.ipo && T(() => MM.bizIpoCheck(c)).ok) T(() => MM.bizIpoStart(G, c.id, 0.2, 0.1));
  if (c.ipo && c.ipo.st === 'book') T(() => MM.bizIpoPrice(G, c.id, 0.95));
}
/* 전략: cfg = 새 판 설정, m(G, 월, S) = 매달 한 번 하는 일. S는 전략별 메모 */
const ST = {
  idle:      { cfg: { diff: 'normal' }, d: '방치(월 적립만, 현금 보유)', m() {} },
  index:     { cfg: { diff: 'normal' }, d: '종합 ETF 적립식', m(G) { buy(G, 'MKT', cash(G) * 0.98); } },
  chaser:    { cfg: { diff: 'normal' }, d: '매달 1개월 수익률 상위 2종목으로 갈아타기', m(G) { for (const s in G.P.pos) sellAll(G, s); const top = stocks(G).sort((a, b) => mom(G, b) - mom(G, a)).slice(0, 2); for (const s of top) buy(G, s, cash(G) * 0.45); } },
  panic:     { cfg: { diff: 'normal' }, d: '[나쁜 결정] 급등주 몰빵 → 15% 빠지면 손절 → 석 달 쉼', m(G, m, S) { for (const s in G.P.pos) { const p = G.P.pos[s], a = G.M.assets[s]; if (p.qty > 0 && a.last < (p.cost / p.qty || p.avg || a.last) * 0.85) { sellAll(G, s); S.wait = m + 3; } } if (!Object.keys(G.P.pos).some(s => G.P.pos[s].qty > 0) && !(S.wait > m)) { const top = stocks(G).sort((a, b) => mom(G, b) - mom(G, a))[0]; buy(G, top, cash(G) * 0.97); } } },
  allin:     { cfg: { diff: 'normal' }, d: '[나쁜 결정] 가장 변동성 큰 종목(암호화폐) 몰빵 후 방치', m(G, m) { const c = Object.keys(G.M.assets).filter(s => G.M.assets[s].cls === 'crypto'); if (c.length) buy(G, c[0], cash(G) * 0.97); } },
  solo:      { cfg: { diff: 'hard' }, d: 'HARDCORE 100만 원 — 과외로 시작, 돈이 모이면 단위 추가 · 두 번째 1인 사업', m(G, m, S) { if (m === 1) { const r = T(() => MM.sbFound(G, 'tutor', '과외' + m, 'std')); if (r && r.ok) S.open = 1; else S.fail = r && (r.msg || r.ex); } const b = G.P.sb && G.P.sb.brands[0]; if (b && m % 6 === 0 && cash(G) > 300e4) T(() => MM.sbOpen(G, b.id, 1, 'std')); if (m === 12 && cash(G) > 100e4) T(() => MM.sbFound(G, 'digital', '디지털', 'std')); } },
  solowise:  { cfg: { diff: 'hard' }, d: 'solo와 같지만 점포 진단 경고(2단계 이상)가 뜨면 확장을 멈추고, 단위당 이익이 적자면 한 단위씩 닫는다', m(G, m, S) { if (m === 1) { const r = T(() => MM.sbFound(G, 'tutor', '과외' + m, 'std')); if (r && r.ok) S.open = 1; else S.fail = r && (r.msg || r.ex); } const b = G.P.sb && G.P.sb.brands[0]; if (!b) return; const h = T(() => MM.sbHealth(G, b.id)) || {}; if (h.lv >= 2 || h.ownUnit < 0) { if (h.ownUnit < 0 && b.own > 1) T(() => MM.sbShut(G, b.id, 1)); } else if (m % 6 === 0 && cash(G) > 300e4) T(() => MM.sbOpen(G, b.id, 1, 'std')); if (m === 12 && cash(G) > 100e4) T(() => MM.sbFound(G, 'digital', '디지털', 'std')); } },
  ladder:    { cfg: { diff: 'normal' }, d: 'NORMAL 사다리 — 과외 → 2,500만 원 모이면 푸드트럭(대출) → 5,000만 원 자기 자금이면 카페(대출) → 3억이면 소프트웨어 회사', m(G, m, S) { const sb = () => (G.P.sb ? G.P.sb.brands : []); if (m === 1) T(() => MM.sbFound(G, 'tutor', '과외', 'std'));
    if (!S.truck && cash(G) > 1500e4) { const r = T(() => MM.sbFound(G, 'truck', '트럭', 'std', true)); if (r && r.ok) S.truck = m; else S.fail = S.fail || r.msg; }
    if (S.truck && !S.cafe && cash(G) > 6000e4) { const r = T(() => MM.sbFound(G, 'cafe', '사다리카페', 'std', true)); if (r && r.ok) S.cafe = S.open = m; }
    if (S.cafe && !S.co && cash(G) > 3e8) { const r = T(() => MM.bizFound(G, { mk: 'soft', name: '사다리', tick: 'LADR', cap: Math.floor(cash(G) * 0.7) })); if (r && r.ok) S.co = m; }
    for (const b of sb()) { const h = T(() => MM.sbHealth(G, b.id)) || {}; if (!(h.lv >= 2) && h.ownUnit > 0 && m % 12 === 0 && cash(G) > 1e8 && b.k !== 'tutor') T(() => MM.sbOpen(G, b.id, 1, 'std')); }
    for (const c of myCos(G)) runCo(G, c, true); } },
  cafe:      { cfg: { diff: 'normal' }, d: '카페 — 창업 대출로 열 수 있게 되는 즉시 개점 → 반년마다 여유 있으면 직영점 추가', m(G, m, S) { if (!S.open) { const r = T(() => MM.sbFound(G, 'cafe', '한잔', 'std', true)); if (r && r.ok) S.open = m; else S.fail = S.fail || (r && (r.msg || r.ex)); } const b = G.P.sb && G.P.sb.brands[0]; if (b && m % 6 === 0 && cash(G) > 1.6e8) T(() => MM.sbOpen(G, b.id, 1, 'std')); if (b && !b.corp && m % 12 === 0 && MM.sbIncorpCheck && T(() => MM.sbIncorpCheck(G, b)).ok) T(() => MM.sbIncorp(G, b.id)); } },
  reckless:  { cfg: { diff: 'normal' }, d: '[나쁜 결정] 음식점 최대 대출 개점 → 두 달마다 무리하게 지점 추가 · 첫해 가맹', m(G, m, S) { if (!S.open) { const r = T(() => MM.sbFound(G, 'food', '무리식당', 'cbd', true)); if (r && r.ok) S.open = m; else S.fail = S.fail || (r && (r.msg || r.ex)); } const b = G.P.sb && G.P.sb.brands[0]; if (b && m % 2 === 0) T(() => MM.sbOpen(G, b.id, 2, 'cbd')); if (b && S.open && m === S.open + 8) T(() => MM.sbFranchise(G, b.id, 2)); } },
  founder:   { cfg: { diff: 'normal', path: 'founder' }, d: '창업가 경로(2억) — 소프트웨어 회사, CEO 영입 · 자동경영 · 개발 착수 · 출시 · 자금 부족 시 투자 유치/대출/출자 · 조건 되면 상장', m(G, m, S) { if (m === 1) { const r = T(() => MM.bizFound(G, { mk: 'soft', name: '가온', tick: 'GAON', cap: Math.floor(cash(G) * 0.8) })); if (r && r.ok) S.open = 1; else S.fail = r && (r.msg || r.ex); } for (const c of myCos(G)) runCo(G, c, true); } },
  thin:      { cfg: { diff: 'normal' }, d: '[나쁜 결정] 1,000만 원 + 적립으로 최소 자본(3,000만) 회사 — 모이자마자 설립, 개발 · 자금 보충은 CEO 자동경영에만 맡김', m(G, m, S) { if (!S.open && cash(G) >= 3000e4) { const r = T(() => MM.bizFound(G, { mk: 'soft', name: '얇은', tick: 'THIN', cap: 3000e4 })); if (r && r.ok) S.open = m; else S.fail = S.fail || (r && (r.msg || r.ex)); } for (const c of myCos(G)) runCo(G, c); } },
  spender:   { cfg: { diff: 'casual' }, d: '[나쁜 결정] CASUAL 1억 — 매달 살 수 있는 가장 비싼 물건 구매', m(G) { if (!G.P.lx || !MM.lxShop) return; const L = MM.lxShop(G).filter(x => x.price <= cash(G) && (x.left == null || x.left > 0)).sort((a, b) => b.price - a.price); if (L[0]) T(() => MM.lxBuy(G, L[0].x.sku)); } },
  tycoon:    { cfg: { diff: 'tycoon' }, d: 'TYCOON 10억 — 절반 ETF · 카페 · 소프트웨어 회사', m(G, m) { if (m === 1) { buy(G, 'MKT', cash(G) * 0.5); T(() => MM.sbFound(G, 'cafe', '큰잔', 'cbd')); T(() => MM.bizFound(G, { mk: 'soft', name: '타이쿤', tick: 'TYCN', cap: 2e8 })); } for (const c of myCos(G)) runCo(G, c, true); } }
};
const names = stArg === 'all' ? Object.keys(ST) : stArg.split(',');
for (const name of names) {
  const S0 = ST[name], file = path.join(OUT, `r03-${name}.json`), rows = [];
  for (let k = 1; k <= SEEDS; k++) {
    const seed = 2026 * 100 + k * 17, t0 = Date.now();
    const G = MM.newGame(Object.assign({ seed, camp: 'free' }, S0.cfg)), S = {};
    const yr = [], start = W(G); let inv = start, minX = 1, peak = start, mdd = 0, neg = 0, crash = 0, rehab = 0, err = 0;
    for (let m = 1; m <= 12 * YEARS; m++) {
      const r = T(() => S0.m(G, m, S)); if (r && r.ex) err++;
      for (let i = 0; i < 21; i++) { if (G.P.pend) T(() => MM.decide(G, G.P.pend.def)); try { MM.advance(G); } catch (e) { err++; } }
      inv += G.P.monthly || 0; const w = W(G); minX = Math.min(minX, w / inv); if (w <= 0) neg++; peak = Math.max(peak, w); mdd = Math.max(mdd, 1 - w / peak);
      if (m % 12 === 0) yr.push(Math.round(w));
      if (G.P.sb && MM.sbHealth) for (const b of G.P.sb.brands) { const h = T(() => MM.sbHealth(G, b.id)) || {}; if (h.lv >= 2 && !S.warn) S.warn = m; if (h.ownUnit < 0 && !S.unitLoss) S.unitLoss = m; }
      if (m % 12 === 0 && yr.length > 1 && yr[yr.length - 1] < yr[yr.length - 2] * 0.8 && !S.drop) S.drop = m;
    }
    const fin = W(G), x = fin / inv, cagr = Math.pow(Math.max(x, 1e-9), 1 / YEARS) - 1;
    const cos = G.P.biz ? G.P.biz.cos.filter(c => c.owner === 'me') : [];
    for (const c of cos) { if (c.rehabN) rehab++; if (c.dead) crash++; }
    const sb = G.P.sb || { brands: [], closed: [] };
    const out = neg || x < 0.2 ? '붕괴' : x < 1 ? '손실' : cagr < 0.03 ? '정체' : cagr < 0.15 ? '성장' : '급성장';
    const row = { st: name, seed, diff: S0.cfg.diff, years: YEARS, start: Math.round(start), invested: Math.round(inv), final: Math.round(fin), x: +x.toFixed(3), cagr: +(cagr * 100).toFixed(2), minX: +minX.toFixed(3), mdd: +(mdd * 100).toFixed(1), out, recovered: minX < 0.5 && x >= 1,
      yr, lv: G.P.lv, xp: G.P.xp, ach: Object.keys(G.P.ach || {}).length, cos: cos.length, cosDead: crash, cosRehab: rehab, listed: cos.filter(c => c.listed).length,
      stores: sb.brands.reduce((s, b) => s + (b.own || 0), 0), brands: sb.brands.length, closed: (sb.closed || []).map(c => c.how), sbDebt: Math.round((sb.loans || []).reduce((s, l) => s + l.bal, 0)),
      rescue: G._rescue || 0, gx: G.P.gx ? Object.fromEntries(Object.entries(G.P.gx.m).map(([k,v]) => [k, MM.gxLevel(v).lv])) : null, title: T(() => { const t = MM.gxTitles(G); return t.cur.ko; }), prods: cos.reduce((s, c) => s + c.prods.length, 0), lx: G.P.lx ? (G.P.lx.items || []).length : 0, opened: S.open || 0, warnM: S.warn || 0, unitLossM: S.unitLoss || 0, dropM: S.drop || 0, fail: S.fail || null, busts: Object.keys(G.P.pos).filter(s => G.M.assets[s] && G.M.assets[s].bankrupt).length, audit: MM.audit(G.P, G.M).length, err, sec: +((Date.now() - t0) / 1000).toFixed(1) };
    rows.push(row); fs.writeFileSync(file, rows.map(r => JSON.stringify(r)).join('\n') + '\n');
    quiet(`${name.padEnd(9)} seed ${seed} ${out.padEnd(3)} x${row.x} CAGR ${row.cagr}% minX ${row.minX} MDD ${row.mdd}% lv${row.lv} 회사${row.cos}(죽음${crash}) 점포${row.stores}/${row.brands} 폐업${row.closed.length} 개점m${row.opened}${row.fail ? ' 실패:' + String(row.fail).slice(0, 50) : ''} err${err} ${row.sec}s`);
  }
}
