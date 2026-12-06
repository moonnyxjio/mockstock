/* MARKET MASTERS — 게임 계층: 설정·진행, 분석 포인트와 심층 리서치, 뉴스 예측, 경험치·능력치, 자동투자,
   커리어(비상장·운용사·지주), 개인 자산, 캠페인, 결산, 투자 복기, 저장. DOM 비의존. */
(function (root) {
  const MM = root.MM, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), KO = 'ko-KR';
  const won = v => Math.round(v).toLocaleString(KO), pct = (v, d = 1) => (v >= 0 ? '+' : '') + (v * 100).toFixed(d) + '%';
  const h32 = (...xs) => { let h = 2166136261; for (const x of xs) { const s = String(x); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h = Math.imul(h ^ 0x9e3779b9, 2246822519); } return h >>> 0; };
  const grng = (G, ...salt) => MM.rng(h32(G.M.seed, G.M.day, ...salt));
  const PRESET = { boom: { macro: { y: 1.2, pi: 3.2, s: 0.4 } }, recession: { macro: { y: -1.6, pi: 1.6, s: -0.5 } }, highrate: { macro: { r: 5, pi: 4.5 } } };

  /* 난이도별 밸런스(엔진 3). 시장 쪽 값(kap0·att)은 시드·난이도로 정해지므로 저장에서 그대로 재현된다.
     kap0 아무도 안 보는 가격 괴리가 닫히는 속도(하루, 괴리 45% 넘으면 kapBig) · attJump 기사·급등락으로 주목받는 날 괴리가 한 번에 닫히는 정도 · rsig 리서치 범위 배수 · rtier 조사 단계 수(3~4)
     xpSk 실력 경험치 배수 · xpBase 기본 경험치 가산 · rxp 리서치 1건 경험치 */
  MM.BAL = {
    normal:  { kap0: 0.002,  kapBig: 0.005,  attJump: 0.1,  rsig: 1.15, rtier: 3, xpSk: 1,   xpBase: 0, rxp: 3 },
    casual:  { kap0: 0.0025, kapBig: 0.006,  attJump: 0.08, rsig: 1,    rtier: 3, xpSk: 1.2, xpBase: 1, rxp: 4 },
    hard:    { kap0: 0.0018, kapBig: 0.0045, attJump: 0.12, rsig: 1.3,  rtier: 3, xpSk: 1,   xpBase: 0, rxp: 3 },
    tycoon:  { kap0: 0.0026, kapBig: 0.007,  attJump: 0.08, rsig: 1,    rtier: 3, xpSk: 1.5, xpBase: 2, rxp: 4 },    // 부의 축적·후반 콘텐츠 접근성: 괴리가 빨리 닫히고 경험치가 많다
    realism: { kap0: 0.0015, kapBig: 0.004,  attJump: 0.15, rsig: 1.4,  rtier: 3, xpSk: 1,   xpBase: 0, rxp: 2 },    // 현실적인 성과: 괴리는 느리게 닫히고, 정보는 거칠다
    genius:  { kap0: 0.002,  kapBig: 0.005,  attJump: 0.1,  rsig: 0.9,  rtier: 4, xpSk: 1.3, xpBase: 0, rxp: 4 },    // 분석 보상: 4단계 조사(±5%대)까지 좁아지고 실력 경험치가 많다
    wall:    { kap0: 0.0017, kapBig: 0.005,  attJump: 0.35, rsig: 1.3,  rtier: 3, xpSk: 1.2, xpBase: 0, rxp: 3 },    // 정보 경쟁: 분석 포인트는 많지만 기사에 나오는 순간 기회의 3분의 1이 사라지고 리포트는 거칠다
    sandbox: { kap0: 0.002,  kapBig: 0.005,  attJump: 0.1,  rsig: 1.15, rtier: 3, xpSk: 1,   xpBase: 0, rxp: 3 }
  };
  /* 엔진 4: 엔진 3 위에 시장 쪽 값만 덮어쓴다(엔진 3 저장은 MM.BAL 그대로 재현). fm 시장 공통 잡음 · sec 업종 잡음 · idio 종목 잡음 배수 · mood 심리 변화 반영 · ev 사건 반영(시장 전체) · secEv 사건 반영(업종)
     rsig·cons는 리포트 쪽(시장에 영향 없음): cons 리포트의 적정가가 이미 시장이 아는 만큼 현재가 쪽으로 끌려가는 정도(정보 경쟁) */
  MM.BAL4 = {
    normal:  { fm: 0.8, sec: 1, idio: 0.6, mood: 0.05, ev: 1.5, secEv: 0.4, rsig: 0.9,  cons: 0 },
    casual:  { fm: 0.8, sec: 1, idio: 0.6, mood: 0.05, ev: 1.5, secEv: 0.4, rsig: 0.8,  cons: 0 },
    hard:    { fm: 0.8, sec: 1, idio: 0.6, mood: 0.05, ev: 1.5, secEv: 0.4, rsig: 0.9,  cons: 0 },
    tycoon:  { fm: 0.8, sec: 1, idio: 0.6, mood: 0.05, ev: 1.5, secEv: 0.4, rsig: 0.8,  cons: 0 },
    realism: { fm: 0.8, sec: 1, idio: 0.6, mood: 0.05, ev: 1.5, secEv: 0.4, rsig: 1.15, cons: 0.15 },
    genius:  { fm: 0.8, sec: 1, idio: 0.6, mood: 0.05, ev: 1.5, secEv: 0.4, rsig: 0.75, cons: 0 },
    wall:    { fm: 0.8, sec: 1, idio: 0.6, mood: 0.05, ev: 1.5, secEv: 0.4, rsig: 1.1,  cons: 0.35 },
    sandbox: { fm: 0.8, sec: 1, idio: 0.6, mood: 0.05, ev: 1.5, secEv: 0.4, rsig: 0.9,  cons: 0 }
  };
  /* cfg: { seed, camp, diff, cap, monthly, startOff(년), crisis, cond, allOpen } */
  MM.buildOpt = function (cfg, ov) {
    const camp = MM.CAMPAIGNS.find(c => c.k === cfg.camp) || MM.CAMPAIGNS[0], df = MM.DIFF[cfg.diff] || MM.DIFF.normal, free = camp.k === 'free', pth = free && MM.PATHS.find(p => p.k === cfg.path);
    return { start: MM.HIST + (free && cfg.diff === 'sandbox' ? clamp(Math.round(cfg.startOff || 0), 0, 8) * 252 : 0), cap: free ? (cfg.diff === 'sandbox' && cfg.cap > 0 ? cfg.cap : (pth && pth.cap && pth.cap[cfg.diff]) || df.cap) : camp.cap, monthly: free ? (cfg.diff === 'sandbox' && cfg.monthly >= 0 ? cfg.monthly : 3e5) : camp.monthly,
      eng: cfg.eng || 1, bal: (cfg.eng || 1) >= 4 ? Object.assign({}, MM.BAL[cfg.diff] || MM.BAL.normal, MM.BAL4[cfg.diff] || MM.BAL4.normal) : MM.BAL[cfg.diff] || MM.BAL.normal, ov: ov || null, fee: df.fee, crisis: free ? (cfg.diff === 'sandbox' && cfg.crisis ? cfg.crisis : df.crisis) : (camp.scen && camp.scen.crisis) || df.crisis, bankr: df.bankr || (cfg.diff === 'hard' ? 1.6 : 1), scen: free ? (cfg.diff === 'sandbox' && PRESET[cfg.cond]) || null : camp.scen || null };
  };
  MM.newGame = function (cfg) {
    cfg = Object.assign({ eng: 5 }, cfg);                       // 새 게임은 엔진 5(엔진 4 + 채권 경과 이자·암호화폐 추세 제거·천연가스 계절 축소·금리 선반영·집값 회복, docs/econ-qa-engine5.md). 엔진 4는 엔진 3 + 업종 사건 축소·종목 잡음 축소·정보 경쟁(MM.BAL4). 저장된 게임은 만든 엔진 그대로 복원
    const opt = MM.buildOpt(cfg), M = MM.createMarket(cfg.seed, opt), camp = MM.CAMPAIGNS.find(c => c.k === cfg.camp) || MM.CAMPAIGNS[0], df = MM.DIFF[cfg.diff] || MM.DIFF.normal;
    const P = Object.assign(MM.newLedger(M, opt.cap), { tid: 0, cfg: Object.assign({ hint: df.hint > 0, pause: { brk: true, hold: true, report: true }, speed: 2 }, cfg), monthly: opt.monthly, feeMul: opt.fee, ban: camp.ban || null,
      xp: 0, lv: 1, sp: 0, sk: {}, ap: df.ap, reports: [], rid: 0, calls: {}, st: { rep: 0, hit: 0, miss: 0, rev: {}, autoM: 0 }, ach: {}, alerts: [], journal: [], result: null,
      auto: { on: true, dca: [], drip: false, reb: { on: false, w: {}, every: 63, band: 5 }, cashMin: 0 },
      priv: { deals: [], inv: [], seq: 0, done: [] }, fund: null, hold: { market: [], subs: [], seq: 0, inc: 0 }, life: [], fundFees: 0, peak: opt.cap, tierMax: 0 });
    MM.SKILLS.forEach(s => (P.sk[s.k] = 0)); if (cfg.allOpen) { P.tier = 4; P.tierMax = 4; }
    if (camp.k === 'free' && cfg.path === 'founder') P.alerts.push({ d: M.day, t: 'gold', m: '창업가로 시작했습니다 — BUSINESS에서 시장을 골라 회사를 세우세요' }); else if (camp.k === 'free' && cfg.path === 'inventor') P.alerts.push({ d: M.day, t: 'gold', m: '발명가로 시작했습니다 — BUSINESS에서 첫 회사를 세우면 개인 연구실이 생기고, 내가 직접 연구원으로 들어갑니다' }); else if (camp.k === 'free' && cfg.path === 'fund') P.alerts.push({ d: M.day, t: 'gold', m: '투자사 대표로 시작했습니다 — WEALTH › 자산운용사에서 회사를 세우세요' });
    if (camp.port) for (const sym in camp.port) { const a = M.assets[sym], q = Math.floor((opt.cap * camp.port[sym]) / a.last); if (q > 0) MM.placeOrder(P, M, { sym, side: 'buy', type: 'market', qty: q }); }      // 캠페인 시작 포트폴리오
    const G0 = { M, P }; P.priv.boot = 1; privQuarter(G0, []); holdQuarter(G0, []);
    return G0;
  };
  /* ── 저장 형식 버전과 이전(migration)
     ver = 시장 엔진 버전: 바뀌면 같은 시드로 같은 시장을 다시 만들 수 없으므로, 옛 엔진을 함께 싣기 전에는 열 수 없다.
     fmt = 저장 형식 버전: 플레이어 데이터 구조가 바뀔 때 올린다. 옛 형식은 아래 단계를 차례로 거쳐 지금 형식이 된다.
     규칙 — 새 단계는 맨 끝에만 추가하고, 이미 배포한 단계는 고치지 않는다. 각 단계는 입력 fmt 하나만 받아 fmt + 1로 바꾼다. */
  MM.SAVE_VER = 3;
  MM.SAVE_MIGRATIONS = {
    1: s => s,   // V8.3까지의 저장(fmt 없음 = 1). 구조는 같고 이 단계부터 fmt를 기록한다
    2: s => { const st = s.player && s.player.st; if (st && st.xhw === undefined) st.xhw = null; if (st && !st.rsch) st.rsch = {}; return s; }   // 엔진 3 밸런스: 지수 대비 초과수익 최고치(결산 경험치, null이면 다음 결산에서 시작), 기업별 조사 단계
  };
  MM.migrateSave = function (s) {
    let f = Number.isInteger(s.fmt) ? s.fmt : 1;
    if (f > MM.SAVE_VER) throw new Error('더 새 버전의 게임에서 만든 저장입니다 (저장 형식 ' + f + ', 지금 게임 ' + MM.SAVE_VER + '). 게임을 업데이트한 뒤 불러오세요.');
    if (f < 1) throw new Error('저장 형식 번호가 올바르지 않습니다: ' + f);
    while (f < MM.SAVE_VER) { const step = MM.SAVE_MIGRATIONS[f]; if (!step) throw new Error('저장 형식 ' + f + ' → ' + (f + 1) + ' 이전 단계가 없습니다.'); s = step(s) || s; f += 1; s.fmt = f; }
    s.fmt = f; return s;
  };
  MM.serialize = G => JSON.stringify({ app: 'MARKET MASTERS', ver: MM.ENGINE_VER, fmt: MM.SAVE_VER, seed: G.M.seed, day: G.M.day, cfg: G.P.cfg, rs: MM.rngState(G.M), player: G.P });   // rs: 난수 흐름의 현재 상태 — 불러와 다시 만든 시장이 같은 자리에 와 있는지 확인하는 지점
  MM.restore = function (json) {
    const s = typeof json === 'string' ? JSON.parse(MM.unpack ? MM.unpack(json.trimStart()) : json) : json;   // 압축 저장(MMZ1…)도 읽는다. 압축 본문에는 공백 문자가 섞일 수 있어 앞쪽만 다듬는다
    if (!s || s.app !== 'MARKET MASTERS' || !Number.isFinite(s.seed) || !Number.isFinite(s.day) || !s.player || !s.cfg || !Array.isArray(s.player.eq)) throw new Error('MARKET MASTERS 저장 파일이 아닙니다.');
    MM.migrateSave(s);
    if (s.ver !== MM.ENGINE_VER) throw new Error('엔진 버전(' + s.ver + ')이 현재(' + MM.ENGINE_VER + ')와 달라 시장을 동일하게 복원할 수 없습니다.');
    if (s.day < MM.HIST || s.day > MM.HIST + 252 * 1000) throw new Error('저장 데이터의 날짜가 올바르지 않습니다.');   /* 날짜 검사는 깨진 저장을 거르는 용도다. 70년으로 두었더니 70년 넘게 플레이한 판의 저장을 다시 열 수 없었다(t191 100년) — 게임에는 기간 제한이 없다 */
    const cfg = Object.assign({}, s.cfg, { seed: s.seed }), M = MM.createMarket(s.seed, MM.buildOpt(cfg, s.player.world && s.player.world.ov), s.day), P = s.player, dyn = (P.world && P.world.dyn) || {}, ok = k => typeof k === 'string' && (!!M.assets[k] || !!dyn[k]);   // 신규 상장 종목은 저장 파일 안의 가격 기록으로 복원된다
    for (const k in P.pos) if (!ok(k)) throw new Error('알 수 없는 자산: ' + k);
    if (![P.cash, P.netIn, P.units, P.realized, P.fees, P.taxes, P.income, P.xp, P.lv].every(Number.isFinite)) throw new Error('장부 값이 올바르지 않습니다.');
    P.trades = (P.trades || []).filter(t => ok(t.sym)); P.orders = (P.orders || []).filter(o => ok(o.sym)); P.watch = (P.watch || []).filter(ok); P.incomeLog = (P.incomeLog || []).filter(x => x.sym === 'CASH' || ok(x.sym));
    P.auto.dca = (P.auto.dca || []).filter(x => ok(x.sym)); for (const k in P.auto.reb.w) if (!ok(k)) delete P.auto.reb.w[k];
    return { M, P, rsOK: s.rs ? JSON.stringify(s.rs) === JSON.stringify(MM.rngState(M)) : null };
  };

  /* ── 기본 조회 */
  MM.has = (P, k, lv) => !!P.cfg.allOpen || (P.sk[k] || 0) >= lv;
  MM.needXP = lv => 80 + 40 * lv;
  MM.apWeekly = P => (MM.DIFF[P.cfg.diff] || MM.DIFF.normal).ap + (P.sk.info >= 4 ? 1 : 0) + (P.sk.info >= 8 ? 1 : 0);
  MM.repCost = (P, k) => MM.REPORTS.find(r => r.k === k).ap + (MM.DIFF[P.cfg.diff] || MM.DIFF.normal).apAdd;
  const yrs = (M, d) => (M.day - d) / 252;
  MM.lifeValue = function (M, l) { const def = MM.LIFE.find(x => x.k === l.k), y = yrs(M, l.d); return def.kind === 'dep' ? l.price * 0.85 * Math.pow(0.88, y) : def.kind === 'home' ? l.price * (M.macro.hpi / l.hpi0) * (l.k === 'villa' ? 0.9 : 0.95) : def.kind === 'flat' ? l.price * 0.6 : def.kind === 'art' ? l.price * 0.9 * Math.pow(1.035, y) * (1 + 0.12 * Math.sin(h32(M.seed, l.d) % 7 + Math.floor(y) * 2.1)) : 0; };
  /* 자회사 값: 산 값에서 출발해 이익이 늘어난 만큼만 오른다(경제 QA C2). 경영 방침은 이익 성장과 배당 비율만 바꾸고, 바꾸는 순간 값이 뛰지 않는다.
     예전 저장의 자회사는 처음 볼 때의 값(옛 공식)을 기준으로 삼는다 — 값이 갑자기 바뀌지 않는다 */
  MM.subValue = s => { if (s.p0 == null) { s.v0 = s.profit * (8 + 40 * (s.dir === 'growth' ? 0.07 : s.dir === 'div' ? 0 : 0.03)); s.p0 = s.profit; } return s.p0 > 0 ? (s.v0 * s.profit) / s.p0 : 0; };
  MM.wealth = function (P, M) {
    const priv = P.priv.inv.reduce((s, i) => s + i.stake * i.val, 0), hold = P.hold.subs.reduce((s, x) => s + MM.subValue(x), 0), life = P.life.reduce((s, l) => s + MM.lifeValue(M, l), 0), fin = MM.netWorth(P, M);
    return { fin, priv, hold, life, total: fin + priv + hold + life };
  };
  MM.fwdIncome = function (P, M) {
    let v = 0; for (const s in P.pos) { const a = M.assets[s], q = P.pos[s].qty; if (a.cls === 'stock') v += q * M.cos[s].fin.slice(-4).reduce((x, f) => x + f.dps, 0); else if (a.cls === 'bond') v += q * a.cpn * 100; }
    v = v * 0.846 + Math.max(P.cash, 0) * Math.max(M.macro.r - 1, 0.1) / 100 * 0.846;
    return v + P.hold.subs.reduce((s, x) => s + x.profit * (x.dir === 'growth' ? 0.2 : x.dir === 'div' ? 0.9 : 0.5), 0);
  };
  MM.fi = function (P, M) { const inc = MM.fwdIncome(P, M) / 12, keep = P.life.reduce((s, l) => s + MM.LIFE.find(x => x.k === l.k).keep, 0), exp = MM.LIVING + keep, n = P.eq.length, k = Math.min(21, n - 1), nw = MM.netWorth(P, M);
    return { inc, keep, exp, ratio: inc / exp, runway: nw / exp, mRet: k > 0 ? (nw / P.units / P.eq[n - 1 - k].nav - 1) * nw : 0 }; };
  MM.rank = function (P, M) {
    const w = MM.wealth(P, M), pf = MM.perf(P, M), rows = M.rivals.map(r => { const nav = r.nav, n = nav.length, st = n > 1 ? MM.curveStats(nav, Math.max(M.macro.r - 1, 0)) : { ret: 0 }; return { k: r.k, ko: r.ko, style: r.style, d: r.d, nw: n ? r.eq[n - 1] : M.opt.cap, ret: n ? nav[n - 1] / 1000 - 1 : 0, r21: n > 21 ? nav[n - 1] / nav[n - 22] - 1 : null, r63: n > 63 ? nav[n - 1] / nav[n - 64] - 1 : null, mdd: st.mdd, sharpe: st.sharpe, vol: st.vol, r }; });
    rows.push({ k: 'me', ko: '나', style: '플레이어', nw: w.total, ret: pf.total, r21: P.eq.length > 21 ? pf.nav / P.eq[P.eq.length - 22].nav - 1 : null, r63: P.eq.length > 63 ? pf.nav / P.eq[P.eq.length - 64].nav - 1 : null, mdd: pf.mdd, sharpe: pf.sharpe, vol: pf.vol, me: 1 });
    const byNw = rows.slice().sort((a, b) => b.nw - a.nw), byRisk = rows.slice().sort((a, b) => (b.sharpe == null ? -9 : b.sharpe) - (a.sharpe == null ? -9 : a.sharpe));
    return { byNw, byRisk, me: byNw.findIndex(x => x.me) + 1, meRisk: byRisk.findIndex(x => x.me) + 1 };
  };

  /* ── 경험치·능력치 */
  function addXP(G, n, why, out) { const P = G.P; if (!(n > 0)) return; P.xp += n; while (P.xp >= MM.needXP(P.lv)) { P.xp -= MM.needXP(P.lv); P.lv++; P.sp += 2 + (P.lv % 5 === 0 ? 1 : 0); if (out) out.push({ t: 'gold', k: 'lv', m: `레벨 ${P.lv} 달성 — 능력치 포인트 +${2 + (P.lv % 5 === 0 ? 1 : 0)}` }); } }
  MM.addXP = addXP;
  /* 수익 실현 경험치: 10거래일 이상 보유한 수동 매도만, 순자산 대비 이익에 비례(쪼개 팔아도 합은 같다) */
  MM.tradeXP = function (G, t, out) { if (t.side === 'sell' && !t.auto && t.oid && t.held >= 10 && t.pnl > 0) addXP(G, clamp(Math.round((300 * t.pnl) / MM.netWorth(G.P, G.M)), 0, 60), '실현', out); };
  MM.skillUp = function (G, k) { const P = G.P; if (P.sp <= 0 || P.sk[k] >= 20) return null; P.sp--; P.sk[k]++; const def = MM.SKILLS.find(s => s.k === k); return def.un[P.sk[k]] || ''; };
  function grant(G, k, out) { const P = G.P; if (P.ach[k]) return; const a = MM.ACH.find(x => x.k === k); P.ach[k] = G.M.day; out.push({ t: 'gold', k: 'ach', m: `도전과제 달성: ${a.ko} (+${a.xp} XP)` }); addXP(G, a.xp, a.ko, out); }

  MM.grant = grant;
  /* ── 심층 리서치: 숨은 현재 상태를 오차와 함께 보여 준다. 미래의 난수는 쓰지 않는다. */
  const GR = ['E', 'D', 'C', 'B', 'A'];
  /* 엔진 3: 적정가는 정답이 아니라 추정치. 같은 기업을 한 분기 안에 거듭 조사할수록 범위가 좁아지고(±30% → ±18% → ±10%), 한 분기가 지날 때마다 한 단계씩 낡는다 */
  MM.researchTier = function (G, sym) {
    const { M, P } = G, T = (P.st.rsch = P.st.rsch || {}), o = T[sym] || { n: 0, d: M.day };
    const B = M.opt.bal || MM.BAL.normal, n = Math.min(B.rtier, Math.max(0, o.n - Math.floor((M.day - o.d) / 63)) + 1); T[sym] = { n, d: M.day };
    return { n, max: B.rtier, sig: [0, 0.3, 0.18, 0.1, 0.06][n] * B.rsig };
  };
  MM.research = function (G, kind, target) {
    const { M, P } = G, cost = MM.repCost(P, kind), def = MM.REPORTS.find(r => r.k === kind), A = M.assets;
    if (P.ap < cost) return { ok: false, msg: `분석 포인트가 부족합니다 (필요 ${cost}, 보유 ${P.ap}).` };
    const R = grng(G, kind, target, P.rid), q = P.sk.info >= 7 ? 0.7 : 1, L = [], sec = kind === 'industry' ? target : null, sym = sec ? null : target, co = sym ? M.cos[sym] : null, a = sym ? A[sym] : null;
    if (sym && (!co || !a.active)) return { ok: false, msg: '조사할 수 없는 기업입니다.' };
    const live = M.evs.filter(e => e.st === 'sign'), evDef = e => MM.EVENTS.find(x => x.k === e.k), lv = p => (p >= 0.66 ? '높음' : p >= 0.4 ? '중간' : '낮음'), est = p => clamp(p + R.n() * 0.13 * q, 0.05, 0.95);
    let title = def.ko + ' — ' + (sec ? MM.SECTORS[sec].ko : a.ko), conf = Math.round((1 - 0.35 * q) * 100);
    if (kind === 'analyst') {
      const tier = M.v3 ? MM.researchTier(G, sym) : null, sig = (tier ? tier.sig : 0.16) * q * (MM.has(P, 'val', 14) ? 0.55 : 1), fair = MM._fairOf(M, co) * Math.exp(tier ? clamp(1.5 * (co.g - co.gHat), -0.2, 0.2) : clamp(3 * (co.g - co.gHat), -0.35, 0.35)), cons = (tier && M.opt.bal && M.opt.bal.cons) || 0, mid = Math.pow(fair, 1 - cons) * Math.pow(a.last, cons) * Math.exp(sig * R.n()), up = mid / a.last - 1;
      L.push(['적정 주가 범위', won(mid * Math.exp(-sig)) + ' ~ ' + won(mid * Math.exp(sig)) + '원', up > 0.15 ? 'up' : up < -0.15 ? 'dn' : ''], ['현재가 대비(중간값)', pct(up), up > 0 ? 'up' : 'dn'], ['투자 의견', up > 0.15 ? '매수' : up < -0.15 ? '매도' : '중립', ''], ...(tier ? [['추정 정밀도', `${tier.n}차 조사 — 범위 ±${Math.round(sig * 100)}%${tier.n < tier.max ? ' · 한 분기 안에 다시 조사하면 좁아집니다' : ''}`, '']] : []),
        ['성장률 판단', co.g - co.gHat < -0.05 ? '컨센서스보다 낮게 추정' : co.g - co.gHat > 0.04 ? '컨센서스보다 높게 추정' : '컨센서스와 비슷', ''], ['추정 오차', '±' + (sig * 100).toFixed(0) + '%', '']); conf = Math.round((1 - sig * 2) * 100);
    } else if (kind === 'moat') {
      const g = v => GR[clamp(v + (R.chance(0.25 * q) ? (R.chance(0.5) ? 1 : -1) : 0), 1, 5) - 1], gap = co.g - co.gHat, flag = gap < -0.06 ? R.chance(0.78) : R.chance(0.1 * q);
      const sg = M.stocks.filter(s => M.cos[s].sec === co.sec && A[s].active).reduce((s, x, _, arr) => s + M.cos[x].g / arr.length, 0);
      L.push(['기술 경쟁력', g(co.tech) + ' 등급', ''], ['경영진 역량', g(co.mgmt) + ' 등급', ''], ['점유율 추세', co.g > sg + 0.02 ? '업종 평균보다 빠르게 확대' : co.g < sg - 0.02 ? '업종 평균에 뒤처짐' : '업종 평균 수준', co.g > sg + 0.02 ? 'up' : co.g < sg - 0.02 ? 'dn' : ''],
        ['수요 점검', flag ? '실제 수요 증가세가 시장 기대에 못 미치는 조짐' : '시장 기대와 어긋나는 신호 없음', flag ? 'dn' : ''], co.arch === 'turn' ? ['구조조정 진척', lv(est(clamp(co.turnP, 0.05, 0.95))) + ' (성공 가능성 추정)', ''] : ['사업 유형', MM.ARCH[co.arch], '']);
    } else if (kind === 'industry') {
      const cos = M.stocks.filter(s => M.cos[s].sec === sec && A[s].active).map(s => M.cos[s]), dg = cos.reduce((s, c) => s + (c.g - c.gHat) / cos.length, 0), S = MM.SECTORS[sec], n = M.mh.gap.length, dy = M.macro.y - M.mh.gap[Math.max(0, n - 4)], score = S.cyc * dy * 0.6 + dg * 6;
      L.push(['수요 전망(2~3분기)', score > 0.25 ? '확대' : score < -0.25 ? '위축' : '유지', score > 0.25 ? 'up' : score < -0.25 ? 'dn' : ''], ['경기 민감도', S.cyc >= 1.2 ? '높음' : S.cyc >= 0.6 ? '보통' : '낮음', ''], ['업종 기대 대비 실제 성장', dg < -0.03 ? '기대에 못 미침' : dg > 0.02 ? '기대 이상' : '기대 수준', '']);
      let found = 0; live.forEach(e => { const d = evDef(e), hit = (d.fx.sec && d.fx.sec[sec]) || e.sec === sec || (e.co && M.cos[e.co].sec === sec); if (hit && R.chance(0.75 / q > 1 ? 1 : 0.75)) { found++; L.push(['감지된 변화', `${d.ko} — 현실화 가능성 ${lv(est(d.p))}`, 'warn']); } });
      if (!found) L.push(['감지된 변화', '진행 중인 특이 동향 없음', '']);
    } else if (kind === 'product') {
      const evs = live.filter(e => e.co === sym && ['contract', 'new_tech', 'trial', 'strike', 'ceo'].includes(e.k));
      evs.forEach(e => { const d = evDef(e), p = e.k === 'trial' ? 0.3 + 0.08 * co.tech : d.p; L.push([d.ko, `${e.k === 'trial' ? '성공' : '현실화'} 가능성 ${lv(est(p))} (약 ${Math.round(est(p) * 100)}%) · 예상 시점 ${Math.max(1, e.on - M.day)}거래일 안팎`, 'warn']); });
      if (!evs.length) L.push(['진행 중인 대형 건', '확인된 것 없음', '']);
      L.push(['신제품 성공률(기술력 기준)', Math.round(est(0.3 + 0.1 * co.tech) * 100) + '% 안팎', '']);
    } else if (kind === 'health') {
      const f = co.fin[co.fin.length - 1], burn = -f.fcf, cov = f.interest > 0 ? f.ebit / f.interest : null, run = burn > 0 ? co.cash / burn : null, fr = live.find(e => e.co === sym && e.k === 'fraud'), fl = fr ? R.chance(0.72) : R.chance(0.05 * q), bank = live.find(e => e.co === sym && e.k === 'bank_fail');
      L.push(['현금 소진까지', run == null ? '현금 창출 중' : run.toFixed(1) + '분기', run != null && run < 6 ? 'dn' : ''], ['이자보상배율', cov == null ? '순이자 수익' : cov.toFixed(1) + '배', cov != null && cov < 1.5 ? 'dn' : ''], ['자본 여력(자기자본/자산)', (f.equity / f.assets * 100).toFixed(0) + '% (업종 정상 ' + (co.eqR0 * 100).toFixed(0) + '%)', f.equity / f.assets < 0.5 * co.eqR0 ? 'dn' : ''],
        ['증자 가능성(1년 내)', run != null && run < 5 && co.lossStreak >= 1 ? '높음' : run != null && run < 9 ? '중간' : '낮음', run != null && run < 5 ? 'dn' : ''], ['회계 품질', fl ? '공시·감사 관련 주의 신호' : '특이사항 없음', fl ? 'dn' : ''], ['유동성 평판', bank && R.chance(0.7) ? '예금·조달 관련 불안 신호' : '안정적', bank ? 'dn' : '']);
    } else if (kind === 'mna') {
      const e = live.find(x => x.co === sym && ['mna', 'activist', 'rerate'].includes(x.k)), rt = MM.ratios(M, sym), base = rt.cap < 3e12 && rt.pbr != null && rt.pbr < 1.2 ? 0.3 : 0.12;
      if (e && R.chance(0.8)) L.push([evDef(e).ko, `거론 가능성 ${lv(est(evDef(e).p))} (약 ${Math.round(est(evDef(e).p) * 100)}%)`, 'warn']); else L.push(['인수·주주행동 표적 가능성', lv(est(base)), '']);
      L.push(['시가총액', won(rt.cap / 1e8) + '억 원', ''], ['순현금', rt.netDebt < 0 ? won(-rt.netDebt / 1e8) + '억 원' : '순차입 상태', ''], ['주가순자산비율', rt.pbr == null ? '–' : rt.pbr.toFixed(2) + '배', '']);
    } else {
      const p = co.p, ex = []; if (p.oilCost) ex.push('유가 10% 상승 → 매출총이익률 −' + (p.oilCost * 10).toFixed(1) + '%p'); if (p.oilRev) ex.push('유가 10% 상승 → 매출 +' + (p.oilRev * 10).toFixed(0) + '%');
      const NM = { WHEAT: '밀', COFFEE: '커피', COPPER: '구리', LITH: '리튬' }; for (const k in p.cmd || {}) ex.push(`${NM[k]} 10% 상승 → 매출총이익률 −${(p.cmd[k] * 10).toFixed(1)}%p`);
      if (p.exp >= 0.3) ex.push('수출 비중 ' + Math.round(p.exp * 100) + '% — 원화 약세에 유리'); if (p.rateRev) ex.push('금리 1%p 상승 → 영업수익 +' + (p.rateRev * 100).toFixed(0) + '%'); if (p.lev >= 2 && co.sec !== 'FIN') ex.push('차입 의존도 높음 — 금리·신용 경색에 취약');
      (ex.length ? ex : ['원자재·환율 노출이 작음']).forEach(t => L.push(['노출', t, '']));
      const KEY = { COPPER: 'COPR' }, mine = Object.keys(p.cmd || {}).map(k => KEY[k] || k).concat(p.oilCost || p.oilRev ? ['OIL'] : []); let f = 0;
      live.forEach(e => { const d = evDef(e); if (d.fx.cmd && Object.keys(d.fx.cmd).some(k => mine.includes(k)) && R.chance(0.75)) { f++; L.push(['진행 중인 수급 변화', `${d.ko} — 현실화 가능성 ${lv(est(d.p))}`, 'warn']); } });
      if (!f) L.push(['진행 중인 수급 변화', '감지된 것 없음', '']);
    }
    P.ap -= cost; const rep = { id: ++P.rid, d: M.day, kind, sym, sec, title, L, conf, px: a ? a.last : null }; P.reports.push(rep); if (P.reports.length > 60) P.reports.shift(); P.st.rep++;
    const out = []; addXP(G, M.v3 ? (M.opt.bal || MM.BAL.normal).rxp : 8, '리서치', out); if (P.st.rep >= 10) grant(G, 'rep10', out);
    return { ok: true, rep, out };
  };
  /* 주간 시장 레이더(정보 수집 12): 진행 중인 징후 한 건의 실현 가능성 */
  MM.radar = function (G) { const { M } = G, live = M.evs.filter(e => e.st === 'sign'); if (!live.length) return null; const R = MM.rng(h32(M.seed, Math.floor(M.day / 5), 'radar')), e = R.pick(live), d = MM.EVENTS.find(x => x.k === e.k); return { ko: d.ko, p: clamp(d.p + R.n() * 0.1, 0.1, 0.95), days: Math.max(1, e.on - M.day), co: e.co }; };

  /* ── 뉴스 예측: 뉴스가 나온 지 2거래일 안에 자산과 방향을 기록하고, 반영 기간이 끝나면 채점 */
  MM.callable = (M, n) => (n.type === 'event' || n.type === 'rate' || n.type === 'sign' || n.type === 'earnings') && !n.fizz && M.day - n.d <= 2;
  MM.makeCall = function (G, nid, sym, dir) {
    const { M, P } = G, n = M.news.find(x => x.id === nid), a = M.assets[sym];
    if (!n || !a || !a.active || P.calls[nid] || !MM.callable(M, n)) return { ok: false, msg: '지금은 예측을 기록할 수 없습니다.' };
    if (Object.values(P.calls).filter(c => !c.res).length >= 3) return { ok: false, msg: '채점을 기다리는 예측이 3개 있습니다. 하나가 채점된 뒤에 새로 기록할 수 있습니다.' };   // 경제 QA C3: 겹치는 예측을 무더기로 걸어 한 방향 장세에 올라타는 것을 막는다
    const due = Math.max(n.rev || 0, M.day + (n.type === 'sign' ? 20 : 8)), c = a.c, k = Math.min(60, c.length - 1); let ss = 0; for (let i = c.length - k; i < c.length; i++) ss += Math.pow(Math.log(c[i] / c[i - 1]), 2);
    /* 경제 QA C3: 채점 기준은 그 자산의 평소 변동폭(기간 표준편차)이고, 주식은 같은 기간 종합지수 움직임을 뺀다. 아무 자산이나 찍어서는 적중이 쌓이지 않는다 */
    const rel = n.syms.includes(sym) || (n.hid || []).includes(sym) || sym === 'MKT'; P.calls[nid] = { sym, dir, d: M.day, px: a.last, ix: M.idx.ALL.last, rel: rel ? 1 : 0, sg: Math.max(0.015, Math.sqrt((k > 0 ? ss / k : 0) * (due - M.day))), due, head: n.head }; return { ok: true };
  };
  function settleCalls(G, out) {
    const { M, P } = G;
    for (const id in P.calls) { const c = P.calls[id]; if (c.res || M.day < c.due) continue; const a = M.assets[c.sym], r = a.last / c.px - 1, rel = a.cls === 'stock' && c.ix ? r - (M.idx.ALL.last / c.ix - 1) : r, s = c.dir * rel, sg = c.sg || 0.015; c.ret = r; c.res = s > sg ? 'hit' : s < -sg ? 'miss' : 'flat';
      if (c.res === 'hit') P.st.hit++; else if (c.res === 'miss') P.st.miss++;
      /* 경험치는 (적중 − 빗나감)이 최고치를 넘길 때만: 무작위로 찍으면 적중과 빗나감이 비슷해 거의 쌓이지 않는다 */
      P.st.cnet = (P.st.cnet || 0) + (c.res === 'hit' ? 1 : c.res === 'miss' ? -1 : 0); const up = Math.max(0, P.st.cnet - (P.st.chw || 0)); P.st.chw = Math.max(P.st.chw || 0, P.st.cnet); const xpc = c.rel === 0 ? 5 : 15; if (up > 0) addXP(G, xpc * up, '뉴스 예측', out);   // 뉴스에 나온 자산(또는 종합지수)이면 15, 아니면 5
      out.push({ t: c.res === 'hit' ? 'ok' : '', k: 'call', nid: +id, m: `뉴스 예측 ${c.res === 'hit' ? '적중' : c.res === 'miss' ? '빗나감' : '변화 미미'}: ${a.ko} ${pct(r)}${rel !== r ? ` · 지수 대비 ${pct(rel)}` : ''} (${c.dir > 0 ? '상승' : '하락'} 예상, 평소 변동폭 ±${(sg * 100).toFixed(1)}%)${up > 0 ? ` +${xpc * up} XP` : c.res === 'hit' ? ' — 앞서 빗나간 만큼을 메웠습니다' : ''}` }); }
    if (P.st.hit >= 5) grant(G, 'call5', out);
    const ks = Object.keys(P.calls); if (ks.length > 80) ks.slice(0, ks.length - 80).forEach(k => delete P.calls[k]);
  }

  /* ── 자동투자 */
  MM.AUTO_PRESET = {
    index: { ko: '지수 적립', d: '매월 종합지수 ETF를 산다', set: (a, m) => { a.dca = [{ sym: 'MKT', amt: m }]; a.reb.on = false; } },
    s6040: { ko: '주식 60 · 채권 40', d: '분기마다 비중을 되돌린다', set: (a, m) => { a.dca = [{ sym: 'MKT', amt: Math.round(m * 0.6) }, { sym: 'B10', amt: Math.round(m * 0.4) }]; a.reb = { on: true, w: { MKT: 60, B10: 40 }, every: 63, band: 5 }; } },
    income: { ko: '배당 재투자', d: '매월 고배당 ETF를 사고 배당을 다시 넣는다', set: (a, m) => { a.dca = [{ sym: 'DIV', amt: m }]; a.drip = true; a.reb.on = false; } },
    allw: { ko: '사계절', d: '주식 30 · 채권 40 · 금 15 · 고배당 15', set: (a, m) => { a.dca = [{ sym: 'MKT', amt: Math.round(m * 0.3) }, { sym: 'B10', amt: Math.round(m * 0.4) }, { sym: 'GLD', amt: Math.round(m * 0.15) }, { sym: 'DIV', amt: Math.round(m * 0.15) }]; a.reb = { on: true, w: { MKT: 30, B10: 40, GLD: 15, DIV: 15 }, every: 63, band: 5 }; } },
    tech: { ko: '테크 집중', d: '매월 테크·반도체 ETF를 산다', set: (a, m) => { a.dca = [{ sym: 'TEC', amt: m }]; a.reb.on = false; } }
  };
  function autoBuy(G, sym, amt, out) {
    const { M, P } = G, a = M.assets[sym]; if (!a || !a.active) return; const nw = MM.netWorth(P, M), room = MM.availCash(P, M) - (P.auto.cashMin / 100) * nw, st = MM.STEP[a.cls], px = MM.book(M, sym).asks[0].p;
    const q = MM.rq(a.cls, Math.floor(Math.min(amt, room) / (px * 1.002) / st) * st); if (!(q > 0)) return;
    const r = MM.placeOrder(P, M, { sym, side: 'buy', type: 'market', qty: q, auto: 1 }); if (r.ok && r.filled) out.push({ t: '', k: 'auto', sym, m: `자동투자: ${a.ko} ${q.toLocaleString(KO)} 매수` });
  }
  function autoMonth(G, out, k) {
    const { M, P } = G, au = P.auto; if (!au.on) return;
    au.dca.forEach(x => autoBuy(G, x.sym, x.amt, out));
    if (au.reb.on && k % Math.round(au.reb.every / 21) === 0) {
      const nw = MM.netWorth(P, M), band = (au.reb.band / 100) * nw, diff = {};
      for (const s in au.reb.w) { const a = M.assets[s]; if (!a || !a.active) continue; diff[s] = (au.reb.w[s] / 100) * nw - (P.pos[s] ? P.pos[s].qty * a.last : 0); }
      Object.keys(diff).filter(s => diff[s] < -band).forEach(s => { const a = M.assets[s], q = MM.rq(a.cls, Math.min(MM.availQty(P, M, s), Math.floor(-diff[s] / a.last / MM.STEP[a.cls]) * MM.STEP[a.cls])); if (q > 0) { const r = MM.placeOrder(P, M, { sym: s, side: 'sell', type: 'market', qty: q, auto: 1 }); if (r.ok) out.push({ t: '', k: 'auto', sym: s, m: `리밸런싱: ${a.ko} ${q.toLocaleString(KO)} 매도` }); } });
      Object.keys(diff).filter(s => diff[s] > band).sort((a, b) => diff[b] - diff[a]).forEach(s => autoBuy(G, s, diff[s], out));
    }
    if (au.dca.length || au.reb.on) { P.st.autoM++; if (P.st.autoM >= 3) grant(G, 'auto', out); }
  }
  MM.autoStats = function (P, M) {
    let va = 0, ca = 0, vm = 0, cm = 0; for (const s in P.pos) { const p = P.pos[s], px = M.assets[s].last; va += p.aq * px; ca += p.ac; vm += (p.qty - p.aq) * px; cm += p.cost - p.ac; }
    const ga = va - ca + P.realA + P.incomeA, ic = P.income - P.incomeA - (P.incomeC || 0), gm = vm - cm + (P.realized - P.realA) + ic;
    return { auto: { buy: P.buyA, val: va, cost: ca, unreal: va - ca, real: P.realA, inc: P.incomeA, gain: ga, ret: ca > 0 ? va / ca - 1 : null }, man: { buy: P.buyM, val: vm, cost: cm, unreal: vm - cm, real: P.realized - P.realA, inc: ic, gain: gm, ret: cm > 0 ? vm / cm - 1 : null } };
  };

  /* ── 개인 자산 */
  MM.buyLife = function (G, k) { const { M, P } = G, def = MM.LIFE.find(x => x.k === k); if (P.life.some(l => l.k === k) && def.kind !== 'exp') return { ok: false, msg: '이미 보유하고 있습니다.' }; if (MM.availCash(P, M) < def.price) return { ok: false, msg: '주문 가능 현금이 부족합니다.' }; MM.flow(P, M, -def.price); P.life.push({ k, d: M.day, price: def.price, hpi0: M.macro.hpi }); return { ok: true, msg: `${def.ko} 구입 — ${won(def.price)}원` }; };
  MM.sellLife = function (G, i) { const { M, P } = G, l = P.life[i]; if (!l) return { ok: false }; const v = Math.round(MM.lifeValue(M, l)); if (v <= 0) return { ok: false, msg: '되팔 수 없는 자산입니다.' }; MM.flow(P, M, v); P.life.splice(i, 1); return { ok: true, msg: `${MM.LIFE.find(x => x.k === l.k).ko} 매각 — ${won(v)}원 (구입가 ${won(l.price)}원)` }; };

  /* ── 엔젤 투자 */
  function privQuarter(G, out) {
    const { M, P } = G, R = grng(G, 'priv'), pv = P.priv; pv.deals = pv.deals.filter(d => d.exp > M.day);
    for (let i = 0, n = 1 + (R.chance(0.5) ? 1 : 0); i < n && pv.deals.length < 4; i++) { const s = R.pick(MM.STARTUPS); if (pv.deals.some(d => d.name === s[0]) || pv.inv.some(d => d.name === s[0])) continue; pv.deals.push({ id: ++pv.seq, name: s[0], field: s[1], val: Math.round(R.range(20, 90)) * 1e8, q: R.range(0.12, 0.95), min: 5e6, exp: M.day + 63, pref: R.chance(0.5), nego: 0, dd: null }); }
    if (pv.deals.length) out.push({ t: '', k: 'deal', m: `새 스타트업 투자 제안 ${pv.deals.length}건 — WEALTH에서 검토` });
  }
  function privDay(G, out) {
    const { M, P } = G, pv = P.priv;
    for (const iv of pv.inv.slice()) {
      if (M.day < iv.next) continue; const R = grng(G, 'round', iv.id), bad = M.macro.phase === 'recession' ? 1.4 : 1;
      if (R.chance((1 - iv.q) * 0.3 * bad)) { const rec = iv.pref ? Math.round(iv.cost * 0.25) : 0; if (rec) MM.flow(P, M, rec); pv.inv.splice(pv.inv.indexOf(iv), 1); pv.done.push({ name: iv.name, cost: iv.cost, got: rec, d: M.day, how: '폐업' }); out.push({ t: 'bad', k: 'priv', pause: 1, m: `${iv.name} 폐업 — 투자금 ${won(iv.cost)}원 중 ${won(rec)}원 회수${iv.pref ? ' (청산우선권)' : ''}` }); continue; }
      iv.stage++; iv.val = Math.round(iv.val * (1 + 0.3 + 2.4 * iv.q * R.u()) / 1e7) * 1e7;
      if (iv.stage >= 3) { const ipo = R.chance(0.5), got = Math.round(iv.stake * iv.val * (ipo ? 1.25 : 1.05)); MM.flow(P, M, got); pv.inv.splice(pv.inv.indexOf(iv), 1); pv.done.push({ name: iv.name, cost: iv.cost, got, d: M.day, how: ipo ? 'IPO' : '매각' });
        out.push({ t: 'gold', k: 'priv', pause: 1, m: `${iv.name} ${ipo ? '상장(IPO)' : '매각'} — ${won(got)}원 회수 (투자 ${won(iv.cost)}원, ${(got / iv.cost).toFixed(1)}배)` }); addXP(G, 60, '회수', out); grant(G, 'exit', out); continue; }
      iv.stake *= 0.8; iv.next = M.day + 126 + Math.floor(R.u() * 126); iv.fo = { until: M.day + 42, max: Math.round(iv.stake0 * 0.2 * iv.val * 1.25) };
      out.push({ t: 'ok', k: 'priv', m: `${iv.name} 후속 투자 유치 — 기업가치 ${won(iv.val / 1e8)}억 원. 지분이 희석되었고 후속 투자에 참여할 수 있습니다.` });
    }
  }
  MM.privInvest = function (G, id, amt) { const { M, P } = G, pv = P.priv, d = pv.deals.find(x => x.id === id); amt = Math.round(amt); if (!d) return { ok: false, msg: '만료된 제안입니다.' }; if (!(amt >= d.min)) return { ok: false, msg: `최소 투자금은 ${won(d.min)}원입니다.` }; if (amt > MM.availCash(P, M)) return { ok: false, msg: '주문 가능 현금이 부족합니다.' };
    const post = d.val * 1.25, R = grng(G, 'inv', id); MM.flow(P, M, -amt); pv.deals.splice(pv.deals.indexOf(d), 1); pv.inv.push({ id: d.id, name: d.name, field: d.field, stage: 0, val: post, stake: amt / post, stake0: amt / post, cost: amt, q: d.q, pref: d.pref, d: M.day, next: M.day + 126 + Math.floor(R.u() * 126) }); return { ok: true, msg: `${d.name}에 ${won(amt)}원 투자 — 지분 ${(amt / post * 100).toFixed(2)}%` }; };
  MM.privFollow = function (G, id, amt) { const { M, P } = G, iv = P.priv.inv.find(x => x.id === id); amt = Math.round(amt); if (!iv || !iv.fo || M.day > iv.fo.until) return { ok: false, msg: '후속 투자 기간이 지났습니다.' }; if (!(amt > 0) || amt > iv.fo.max) return { ok: false, msg: `참여 한도는 ${won(iv.fo.max)}원입니다.` }; if (amt > MM.availCash(P, M)) return { ok: false, msg: '현금이 부족합니다.' }; MM.flow(P, M, -amt); iv.stake += amt / (iv.val * 1.25); iv.cost += amt; iv.fo = null; return { ok: true, msg: `${iv.name} 후속 투자 ${won(amt)}원 — 지분 ${(iv.stake * 100).toFixed(2)}%` }; };
  MM.privDD = function (G, id) { const P = G.P, d = P.priv.deals.find(x => x.id === id); if (!d || d.dd) return { ok: false, msg: '이미 실사를 마쳤습니다.' }; if (P.ap < 2) return { ok: false, msg: '분석 포인트 2가 필요합니다.' }; P.ap -= 2; const R = grng(G, 'dd', id), e = clamp(d.q + R.n() * 0.15, 0, 1); d.dd = e > 0.7 ? '우수 — 팀과 기술 모두 검증됨' : e > 0.45 ? '보통 — 성장 가능성과 위험이 공존' : '미흡 — 핵심 가정이 검증되지 않음'; return { ok: true, msg: '실사 완료: ' + d.dd }; };
  MM.privNego = function (G, id) { const P = G.P, d = P.priv.deals.find(x => x.id === id); if (!d || d.nego) return { ok: false, msg: '협상은 한 번만 할 수 있습니다.' }; if (P.ap < 1) return { ok: false, msg: '분석 포인트 1이 필요합니다.' }; P.ap -= 1; d.nego = 1; const R = grng(G, 'nego', id); if (R.chance(0.45 + 0.02 * (P.sk.val || 0))) { d.val = Math.round(d.val * 0.88 / 1e7) * 1e7; return { ok: true, msg: `협상 성공 — 기업가치를 ${won(d.val / 1e8)}억 원으로 낮췄습니다.` }; } return { ok: true, msg: '협상 결렬 — 조건은 그대로입니다.' }; };

  /* ── 자산운용사: 고객 자금은 내 포트폴리오의 수익률을 그대로 따른다 */
  MM.canFund = () => true;          // 자산운용사는 처음부터 세울 수 있다 (설립 자본만 있으면)
  MM.fundOpen = function (G, bm, feeM) { const { M, P } = G; if (!MM.canFund(P) || P.fund) return { ok: false, msg: '아직 열 수 없습니다.' }; if (MM.availCash(P, M) < 3e7) return { ok: false, msg: '설립 비용 3,000만 원이 필요합니다.' }; MM.flow(P, M, -3e7); P.fund = { d: M.day, bm, feeM, aum: 2e9, unit: 1, hwm: 1, trust: 60, peak: 1, fees: 0, hist: [] }; return { ok: true, msg: '자산운용사를 설립했습니다. 초기 고객 자금 20억 원이 들어왔습니다.' }; };
  function fundMonth(G, out, mRet, ixRet, yearEnd) {
    const { M, P } = G, f = P.fund; if (!f) return;
    f.aum *= 1 + mRet; f.unit *= 1 + mRet; f.peak = Math.max(f.peak, f.unit); const bmR = f.bm === 'abs' ? 0.005 : ixRet, dd = f.unit / f.peak - 1;
    f.trust = clamp(f.trust + clamp(150 * (mRet - bmR), -8, 6) + (dd < -0.15 ? -4 : 0) - (f.feeM - 0.01) * 80, 0, 100);
    const flowPct = ((f.trust - 55) / 45) * 0.035 + (ixRet < -0.06 ? -0.03 : 0), flow = f.aum * flowPct; f.aum = Math.max(0, f.aum + flow);
    let fee = (f.aum * f.feeM) / 12, pf = 0; if (yearEnd && f.unit > f.hwm) { pf = 0.15 * (f.unit / f.hwm - 1) * f.aum; f.hwm = f.unit; }
    MM.flow(P, M, Math.round(fee + pf)); f.fees += fee + pf; P.fundFees += fee + pf; f.hist.push({ d: M.day, aum: f.aum, flow, fee: fee + pf, trust: f.trust }); if (f.hist.length > 60) f.hist.shift();
    if (flow < -0.04 * f.aum) out.push({ t: 'bad', k: 'fund', m: `고객 자금 ${won(-flow / 1e8)}억 원 이탈 — 신뢰도 ${f.trust.toFixed(0)}` });
    if (pf > 0) out.push({ t: 'gold', k: 'fund', m: `성과보수 ${won(pf)}원 수령` });
    if (f.trust < 12 || f.aum < 1e8) { P.fund = null; out.push({ t: 'bad', k: 'fund', pause: 1, m: '고객이 모두 떠나 자산운용사가 문을 닫았습니다.' }); }
  }

  /* ── 투자 지주회사 */
  function holdQuarter(G, out) {
    const { M, P } = G, H = P.hold, R = grng(G, 'hold');
    if ((H.market.length === 0 || (M.day - P.startDay) % 252 < 63)) { H.market = []; MM.PRIVCO.slice().sort(() => R.u() - 0.5).slice(0, 3).forEach(c => { if (!H.subs.some(s => s.name === c[0])) H.market.push({ id: ++H.seq, name: c[0], field: c[1], price: Math.round(c[2] * R.range(0.85, 1.2) / 1e7) * 1e7, yld: R.range(0.085, 0.13), cyc: c[3] }); }); }
    for (const s of H.subs) {
      const pq = (s.profit / 4) * (1 + s.cyc * 0.05 * M.macro.y), pay = s.dir === 'growth' ? 0.2 : s.dir === 'div' ? 0.9 : 0.5, div = Math.round(pq * pay);
      if (div > 0) { MM.flow(P, M, div); H.inc += div; }
      s.profit *= 1 + (s.dir === 'growth' ? 0.07 : s.dir === 'div' ? 0 : 0.03) / 4; if (s.eff > 0 && --s.eff === 0) { const g = 0.12 / Math.pow(2, s.effN || 0); s.effN = (s.effN || 0) + 1; s.profit *= 1 + g; out.push({ t: 'ok', k: 'hold', m: `${s.name} 효율화 완료 — 이익 체력 ${Math.round(g * 100)}% 개선${s.effN > 1 ? ' (거듭할수록 줄어든다)' : ''}` }); }
    }
    if (H.subs.length) out.push({ t: 'ok', k: 'hold', m: `자회사 분기 배당 입금 (${H.subs.length}곳)` });
  }
  MM.holdBuy = function (G, id) { const { M, P } = G, H = P.hold, m = H.market.find(x => x.id === id); if (!m) return { ok: false, msg: '인수할 수 없습니다.' }; if (MM.availCash(P, M) < m.price) return { ok: false, msg: '현금이 부족합니다.' }; MM.flow(P, M, -m.price); H.market.splice(H.market.indexOf(m), 1); H.subs.push({ id: m.id, name: m.name, field: m.field, paid: m.price, profit: m.price * m.yld, p0: m.price * m.yld, v0: m.price, cyc: m.cyc, dir: 'bal', eff: 0, d: M.day }); return { ok: true, msg: `${m.name} 지분 100% 인수 — ${won(m.price / 1e8)}억 원` }; };
  MM.holdDir = function (G, id, dir) { const { M, P } = G, s = P.hold.subs.find(x => x.id === id); if (!s) return { ok: false }; if (dir === 'eff') { if (s.eff > 0) return { ok: false, msg: '이미 효율화가 진행 중입니다.' }; const c = Math.round(MM.subValue(s) * 0.05); if (MM.availCash(P, M) < c) return { ok: false, msg: `효율화 비용 ${won(c)}원이 필요합니다.` }; MM.flow(P, M, -c); s.eff = 4; return { ok: true, msg: `${s.name} 구조 효율화 착수 — 비용 ${won(c)}원, 4분기 뒤 반영` }; } s.dir = dir; return { ok: true, msg: `${s.name} 경영 방침 변경` }; };
  MM.holdSell = function (G, id) { const { M, P } = G, H = P.hold, s = H.subs.find(x => x.id === id); if (!s) return { ok: false }; const v = Math.round(MM.subValue(s) * 0.95); MM.flow(P, M, v); H.subs.splice(H.subs.indexOf(s), 1); return { ok: true, msg: `${s.name} 매각 — ${won(v / 1e8)}억 원 (인수가 ${won(s.paid / 1e8)}억 원)` }; };
  MM.holdMerge = function (G, a, b) { const { M, P } = G, H = P.hold, x = H.subs.find(s => s.id === a), y = H.subs.find(s => s.id === b); if (!x || !y || x === y) return { ok: false, msg: '합병할 두 회사를 고르세요.' }; const c = Math.round((MM.subValue(x) + MM.subValue(y)) * 0.03); if (MM.availCash(P, M) < c) return { ok: false, msg: `합병 비용 ${won(c)}원이 필요합니다.` }; MM.flow(P, M, -c); const vx = MM.subValue(x), vy = MM.subValue(y), k = 0.94 + 0.18 * grng(G, 'merge', a, b).u(); x.v0 = vx + vy; x.p0 = x.profit + y.profit; x.profit = x.p0 * k; x.paid += y.paid + c; x.name = x.name + '·' + y.name; x.cyc = (x.cyc + y.cyc) / 2; H.subs.splice(H.subs.indexOf(y), 1);   // 시너지는 확실하지 않다: 이익 −6%~+12%(평균 +3%, 비용 3%와 비슷)
    return { ok: true, msg: `합병 완료 — ${x.name}, 통합 뒤 이익 ${k >= 1 ? '+' : ''}${((k - 1) * 100).toFixed(1)}% (${k >= 1.03 ? '시너지가 났습니다' : k >= 1 ? '시너지는 비용 수준' : '통합 비용이 시너지보다 컸습니다'})` }; };

  /* ── 캠페인 목표 */
  MM.goal = function (G) {
    const { M, P } = G, camp = MM.CAMPAIGNS.find(c => c.k === P.cfg.camp) || MM.CAMPAIGNS[0], pf = MM.perf(P, M), w = MM.wealth(P, M), days = camp.years ? P.startDay + camp.years * 252 - M.day : null;
    let prog = 0, cur = '', win = null;
    if (camp.k === 'crash') { prog = clamp((pf.total + 0.2) / 0.2, 0, 1); cur = `수익률 ${pct(pf.total)} · 최대 낙폭 ${pf.mdd == null ? '–' : pct(pf.mdd)}`; if (days <= 0) win = pf.total >= 0 && (pf.mdd == null || pf.mdd >= -0.25); if (pf.mdd != null && pf.mdd < -0.25) win = false; }
    else if (camp.k === 'boom') { prog = clamp(pf.total / 0.5, 0, 1); cur = `수익률 ${pct(pf.total)}`; if (days <= 0) win = pf.total >= 0.5; }
    else if (camp.k === 'divking') { const inc = MM.fwdIncome(P, M); prog = clamp(inc / 1.2e7, 0, 1); cur = `예상 연 배당·이자 ${won(inc)}원`; if (inc >= 1.2e7) win = true; }
    else if (camp.k === 'contra') { prog = clamp(pf.total, 0, 1); cur = `수익률 ${pct(pf.total)}`; if (days <= 0) win = pf.total >= 1; }
    else if (camp.k === 'zero') { prog = clamp(w.total / 1e8, 0, 1); cur = `순자산 ${won(w.total)}원`; if (w.total >= 1e8) win = true; }
    else if (camp.k === 'beat') { prog = clamp(0.5 + pf.excess * 2, 0, 1); cur = `나 ${pct(pf.total)} · 지수 ${pct(pf.bm)}`; if (days <= 0) win = pf.excess > 0; }
    else if (camp.k === 'survivor') { prog = clamp(pf.total / 1.5, 0, 1); cur = `수익률 ${pct(pf.total)} · 최대 낙폭 ${pf.mdd == null ? '–' : pct(pf.mdd)}`; if (days <= 0) win = pf.total >= 1.5 && pf.mdd >= -0.5; if (pf.mdd != null && pf.mdd < -0.5) win = false; }
    return { camp, prog, cur, days, win };
  };

  /* ── 결산 경험치: 실력 연동(엔진 3 밸런스). 기본(참여)은 작게, 지수 대비 누적 초과수익이 지금까지의 최고치를 넘긴 만큼만 크게 준다.
     운 좋은 달 뒤에는 그만큼 다시 벌어야 보상이 나오므로, 무작위 매매가 지수 보유보다 레벨이 높아지지 않는다. P.st.xhw = 초과수익(로그) 최고치 */
  MM.skillXP = function (G, nw, inv, d) {
    const { M, P } = G, ix = M.idx.ALL.c, rel = Math.log(nw / P.units) - Math.log(ix[d] / ix[P.startDay]);
    const hs = MM.holdings(P, M), fin = Math.max(nw, 1), div = hs.some(h => h.a.cls === 'etf' && h.val / fin >= 0.2) || (new Set(hs.filter(h => h.a.cls === 'stock').map(h => h.a.sec)).size >= 4 && hs.every(h => h.val / fin <= 0.25));
    if (P.st.xhw == null) P.st.xhw = Math.max(0, rel);
    const gain = inv >= 0.2 ? Math.max(0, rel - P.st.xhw) : 0; P.st.xhw = Math.max(P.st.xhw, rel);
    const B = (M.v3 && M.opt.bal) || MM.BAL.normal; return { xp: (inv >= 0.2 ? (div ? 6 : 4) + B.xpBase : 2) + clamp(Math.round(500 * B.xpSk * gain), 0, Math.round(80 * B.xpSk)), gain, div };
  };
  /* 큰 손실(월 −8% 이하)의 원인 한 줄: 엔진이 이미 아는 것 중 가장 큰 것 */
  MM.lossWhy = function (G, mRet, ixRet) {
    const { M, P } = G, hs = MM.holdings(P, M), fin = Math.max(MM.netWorth(P, M), 1), top = hs.slice().sort((a, b) => b.val - a.val)[0];
    const r21 = a => (a.c.length > 21 ? a.c[a.c.length - 1] / a.c[a.c.length - 22] - 1 : 0), worst = hs.filter(h => h.a.cls === 'stock').map(h => ({ h, r: r21(h.a), hit: (r21(h.a) * h.val) / fin })).sort((a, b) => a.hit - b.hit)[0];
    if (ixRet <= -0.05 && Math.abs(mRet - ixRet) < 0.03) return `시장 전체 하락 — 종합지수가 ${pct(ixRet)} 빠졌고 내 손실도 거의 같았습니다. 종목 선택보다 시장 비중의 문제입니다.`;
    if (top && top.val / fin >= 0.4 && r21(top.a) < -0.08) return `한 종목 쏠림 — ${top.a.ko}이 금융자산의 ${Math.round((top.val / fin) * 100)}%였고 한 달에 ${pct(r21(top.a))} 움직였습니다.`;
    if (worst && worst.hit <= mRet * 0.5) { const earn = M.news.some(n => n.type === 'earnings' && n.syms[0] === worst.h.sym && n.d > M.day - 21 && n.sur < -0.05);
      if (earn) return `실적 쇼크 — ${worst.h.a.ko} 실적이 기대에 못 미쳐 ${pct(worst.r)} 빠졌습니다. 발표 전 비중을 점검할 차례입니다.`;
      return `${worst.h.a.ko} 하락(${pct(worst.r)})이 손실의 대부분입니다. 산 이유가 아직 유효한지 복기해 보세요.`; }
    return `여러 종목이 함께 빠졌습니다(지수 ${pct(ixRet)}, 나 ${pct(mRet)}). 업종이 겹치지 않았는지 확인해 보세요.`;
  };
  /* 결산 모달은 의미 있는 달에만: 처음 두 달, 분기 말, 연말, 레벨업, 지수 대비 ±8%p, 큰 손실. 설정 「매달 결산 보기」를 켜면 매달 */
  MM.reportModal = function (rep, r, P) { return !!(rep && (rep.year || rep.mi <= 2 || rep.mi % 3 === 0 || (r && r.lvUp) || Math.abs(rep.ret - rep.ix) >= 0.08 || rep.why || (P && P.cfg.pause.repAll))); };

  /* ── 하루 진행: 시장 → 장부 → 자동투자·월간 처리 → 채점·도전과제 → 평가 기록 */
  MM.advance = function (G) {
    const { M, P } = G, nid0 = M.nid, lv0 = P.lv; MM.stepMarket(M);
    const d = M.day, out = MM.ledgerDay(P, M), k = d - P.startDay, A = M.assets; let report = null;
    P.trades.filter(t => t.d === d && t.oid).forEach(t => MM.tradeXP(G, t, out));
    if (M.today.why) { const c = M.idx.ALL.c, r = c[c.length - 1] / c[c.length - 2] - 1; out.push({ t: r > 0 ? 'ok' : 'bad', k: 'mkt', m: `종합지수 ${pct(r)} — ${M.today.why.m}` }); }
    if (P.auto.on && P.auto.drip) out.filter(e => e.k === 'div' && A[e.sym] && A[e.sym].cls === 'stock').forEach(e => autoBuy(G, e.sym, e.net, out));
    if (out.some(e => e.k === 'div')) grant(G, 'div1', out);
    if (k % 5 === 0) P.ap = Math.min(MM.apWeekly(P) * 3, P.ap + MM.apWeekly(P));
    privDay(G, out);
    if (k > 0 && k % 21 === 0) {
      const mi = k / 21, n = P.eq.length, nav0 = P.eq[Math.max(0, n - 21)].nav, ix = M.idx.ALL.c, ixRet = ix[d] / ix[d - 21] - 1;
      if (P.monthly > 0) { MM.flow(P, M, P.monthly); if (P.arrears > 0) { const pay = Math.min(P.arrears, P.cash); MM.flow(P, M, -pay); P.arrears -= pay; } }
      const keep = P.life.reduce((s, l) => s + MM.LIFE.find(x => x.k === l.k).keep, 0); if (keep > 0) { const pay = Math.min(keep, Math.max(P.cash, 0)); MM.flow(P, M, -pay); if (pay < keep) { P.arrears += keep - pay; out.push({ t: 'bad', k: 'life', m: `유지비 ${won(keep - pay)}원 미납 — 정리 전까지 매수 불가` }); } }
      autoMonth(G, out, mi);
      const nw = MM.netWorth(P, M), mRet = nw / P.units / nav0 - 1, inv = 1 - P.cash / Math.max(nw, 1), yearEnd = mi % 12 === 0;
      fundMonth(G, out, mRet, ixRet, yearEnd);
      if (mi % 3 === 0) { privQuarter(G, out); holdQuarter(G, out); P.priv.boot = 1; } else if (!P.priv.boot) { P.priv.boot = 1; if (!P.priv.deals.length) privQuarter(G, out); if (!P.hold.market.length) holdQuarter(G, out); }
      const sk = MM.skillXP(G, nw, inv, d), xp = sk.xp, inc = P.incomeLog.filter(x => x.d > d - 21).reduce((s, x) => s + x.net, 0), hs = MM.holdings(P, M).map(h => ({ ko: h.a.ko, r: h.a.c.length > 21 ? h.a.last / h.a.c[h.a.c.length - 22] - 1 : 0 })).sort((a, b) => b.r - a.r), rk = MM.rank(P, M);
      report = { d, mi, year: yearEnd ? mi / 12 : 0, ret: mRet, ix: ixRet, nw, total: MM.wealth(P, M).total, dep: P.monthly, inc, best: hs[0] || null, worst: hs.length > 1 ? hs[hs.length - 1] : null, rank: rk.me, xp, xpSk: sk.gain, div: sk.div, why: mRet <= -0.08 ? MM.lossWhy(G, mRet, ixRet) : null, phase: M.macro.phase, rate: M.macro.r };
      if (yearEnd) { const n2 = P.eq.length, y0 = P.eq[Math.max(0, n2 - 252)].nav; report.yRet = nw / P.units / y0 - 1; report.yIx = ix[d] / ix[d - 252] - 1; report.rows = rk.byNw.map(x => ({ ko: x.ko, nw: x.nw, ret: x.ret, me: x.me })); if (report.yRet > report.yIx && inv >= 0.2) report.xp += 30 + clamp(Math.round(300 * (report.yRet - report.yIx)), 0, 120); }
      addXP(G, report.xp, '결산', out); P.journal.push(report); if (P.journal.length > 48) P.journal = P.journal.filter((r, i) => r.year || i >= P.journal.length - 36);
    }
    settleCalls(G, out);
    // 도전과제
    const hs = MM.holdings(P, M), pf = MM.perf(P, M), w = MM.wealth(P, M);
    if (P.trades.length) grant(G, 'first', out);
    if (new Set(hs.filter(h => h.a.cls === 'stock').map(h => h.a.sec)).size >= 5) grant(G, 'sec5', out);
    if (hs.some(h => d - h.since >= 252)) grant(G, 'hold1y', out);
    if (k >= 252 && pf.excess > 0.04 * (k / 252) && P.trades.length) grant(G, 'beat1', out);   // 연 4%p 이상 — 종합 ETF의 배당(연 2~3%p)만으로는 넘지 못한다
    if (pf.total >= 1) grant(G, 'nw2', out); if (w.total >= 1e8) grant(G, 'nw1e8', out); if (w.total >= 1e9) grant(G, 'nw1e9', out);
    if (k >= 63 && k % 21 === 0 && P.trades.length && MM.rank(P, M).me === 1) grant(G, 'rank1', out);
    if (pf.bmMdd != null && pf.bmMdd < -0.2 && pf.mdd != null && pf.mdd > -0.1 && P.trades.length && k > 120) grant(G, 'crisis', out);
    if (k % 21 === 0 && MM.fi(P, M).ratio >= 1) grant(G, 'fi', out);
    // 커리어 단계
    let tr = 0; MM.TIERS.forEach((t, i) => { if (P.lv >= t.lv && w.total >= t.nw) tr = i; });
    if (tr > P.tierMax) { P.tierMax = tr; P.tier = Math.max(P.tier, tr); out.push({ t: 'gold', k: 'tier', pause: 1, m: `커리어 승급: ${MM.TIERS[tr].ko} — ${MM.TIERS[tr].d}` }); }
    // 알림
    hs.forEach(h => { const c = h.a.c, n = c.length; if (n > 1 && h.a.active) { const r = c[n - 1] / c[n - 2] - 1; if (Math.abs(r) >= 0.07) out.push({ t: r > 0 ? 'ok' : 'bad', k: 'move', sym: h.sym, pause: Math.abs(r) >= 0.1 && h.val > 0.05 * w.fin ? 1 : 0, m: `보유 종목 ${h.a.ko} ${pct(r)} ${r > 0 ? '급등' : '급락'}` }); } });
    const mine = new Set(Object.keys(P.pos).concat(P.watch)), fresh = M.news.filter(n => n.id > nid0);
    fresh.forEach(n => { if (n.type === 'earnings' && P.pos[n.syms[0]]) out.push({ t: n.sur > 0.08 ? 'ok' : n.sur < -0.08 ? 'bad' : '', k: 'earn', sym: n.syms[0], nid: n.id, m: n.head }); else if (n.brk) out.push({ t: 'brk', k: 'news', nid: n.id, pause: 1, m: n.head }); else if (n.sev >= 2 && n.syms.some(s => mine.has(s))) out.push({ t: '', k: 'news', nid: n.id, m: n.head }); });
    // 캠페인 판정
    if (!P.result) { const g = MM.goal(G); if (g.win != null) { P.result = { win: g.win, d, text: g.cur }; out.push({ t: g.win ? 'gold' : 'bad', k: 'camp', pause: 1, m: `${g.camp.ko} ${g.win ? '목표 달성' : '실패'} — ${g.cur}` }); if (g.win) addXP(G, 300, '캠페인', out); } }
    MM.markDay(P, M); P.peak = Math.max(P.peak, w.total);
    const keepA = out.filter(e => e.k !== 'auto' || true).map(e => ({ d, t: e.t, m: e.m, sym: e.sym || null, nid: e.nid || null })); P.alerts = P.alerts.concat(keepA).slice(-40);
    return { out, report, pause: out.some(e => e.pause), lvUp: P.lv > lv0, fills: out.filter(e => e.k === 'fill' && e.t === 'ok').length };
  };

  /* ── 투자 복기: 결과가 아니라 판단 과정을 따로 평가한다 */
  MM.review = function (G, tid) {
    const { M, P } = G, t = P.trades.find(x => x.id === tid); if (!t || t.side !== 'sell') return null;
    const a = M.assets[t.sym], c0 = t.c0 || {}, c1 = t.ctx || {}, ret = t.px / t.avg - 1, ix = c0.ix ? c1.ix / c0.ix - 1 : 0, co = M.cos[t.sym], beta = co ? co.p.beta : 1;
    const out = { t, a, ret, ix, days: t.held, th: t.th, c0, c1, parts: [], notes: [], cf: [] };
    if (co) {
      const secR = MM.sectorRet(M, a.sec, t.since, t.d), mk = beta * ix, sc = secR - ix; out.parts = [['시장 전체', mk], [MM.SECTORS[a.sec].ko + ' 업종', sc], ['기업 고유 요인', ret - mk - sc]];
      if (c0.eps > 0 && c1.eps > 0 && c0.per && c1.per) { out.eps = c1.eps / c0.eps - 1; out.mult = c1.per / c0.per - 1; }
      const f0 = co.fin.filter(f => f.rel != null && f.rel <= t.since).slice(-4), f1 = co.fin.filter(f => f.rel != null && f.rel <= t.d).slice(-4), s = (f, k) => f.reduce((x, y) => x + y[k], 0);
      if (f0.length === 4 && f1.length === 4) out.fund = { rev: s(f1, 'rev') / s(f0, 'rev') - 1, ni0: s(f0, 'ni'), ni1: s(f1, 'ni') };
      out.sur = co.fin.filter(f => f.rel > t.since && f.rel <= t.d && f.consNI != null).map(f => ({ q: MM.qLabel(f.qi), s: (f.ni - f.consNI) / Math.max(Math.abs(f.consNI), 0.01 * f.rev) }));
    } else out.parts = [['시장 전체(참고)', ix], ['자산 고유 요인', ret - ix]];
    out.evs = M.news.filter(n => n.d > t.since && n.d <= t.d && n.sev >= 2 && (n.syms.includes(t.sym) || (n.hid || []).includes(t.sym))).slice(-6);
    // 과정 평가
    let sc = 0, mx = 0; const chk = (ok, good, bad, w = 1) => { mx += w; if (ok) sc += w; out.notes.push({ ok, m: ok ? good : bad }); };
    chk(!!t.th, `매수 근거를 '${MM.THESIS[t.th] || ''}'(으)로 기록했다.`, '매수 근거를 기록하지 않았다. 근거가 없으면 틀렸을 때 무엇을 고칠지 알 수 없다.');
    chk((c0.w || 0) <= 0.3, '한 번의 매수가 순자산의 30% 이내였다.', `한 번에 순자산의 ${Math.round((c0.w || 0) * 100)}%를 넣었다. 틀렸을 때의 손실이 너무 커진다.`);
    chk((c0.r5 || 0) <= 0.15, '급등 직후의 추격 매수가 아니었다.', `5일간 ${pct(c0.r5 || 0)} 오른 뒤에 샀다. 호재가 이미 가격에 들어 있었을 수 있다.`);
    if (co) { const fit = t.th === 'value' ? c0.per != null && c0.secPer && c0.per < c0.secPer : t.th === 'growth' ? (c0.gr || 0) > 0.12 : t.th === 'div' ? (c0.dy || 0) > 0.03 : t.th === 'mom' ? (c0.r5 || 0) > 0 : t.th === 'research' ? P.reports.some(r => r.sym === t.sym && r.d <= t.since && r.d > t.since - 30) : null;
      if (fit != null) chk(fit, '기록한 근거가 당시 데이터와 맞았다.', '기록한 근거가 당시 데이터와 맞지 않았다(예: 저평가라 했지만 업종보다 비쌌다).', 2);
      if (c0.per && c0.secPer && t.th !== 'growth') chk(c0.per <= 2 * c0.secPer, '업종 대비 지나치게 비싼 가격은 아니었다.', `매수 당시 PER ${c0.per.toFixed(0)}배로 업종 중앙값(${c0.secPer.toFixed(0)}배)의 2배를 넘었다.`); }
    chk(!(t.pnl < 0 && (c1.r5 || 0) < -0.1 && t.type !== 'stop'), '급락 직후의 공포 매도가 아니었다.', '급락 직후에 손실을 확정했다. 하락 이유가 기업가치 훼손인지 먼저 확인할 필요가 있었다.');
    out.proc = sc / mx; out.grade = out.proc >= 0.85 ? 'A' : out.proc >= 0.65 ? 'B' : out.proc >= 0.45 ? 'C' : 'D';
    out.verdict = out.proc >= 0.65 ? (ret > 0 ? '좋은 판단, 좋은 결과' : '좋은 판단, 나쁜 결과 — 과정이 옳았다면 같은 방식으로 계속할 가치가 있다') : ret > 0 ? '운이 좋았다 — 결과는 좋았지만 같은 방식이 다음에도 통한다는 근거는 약하다' : '판단도 결과도 아쉬웠다 — 아래 항목부터 고쳐 보자';
    out.cf = [['같은 금액을 종합지수에 넣었다면', (t.amt / (1 + ret)) * ix], ['팔지 않고 지금까지 들고 있었다면', a.active ? t.qty * a.last - t.amt / (1 + ret) : -t.amt / (1 + ret)], ['실제 결과(비용 차감 전)', t.pnl]];
    return out;
  };
  MM.reviewSeen = function (G, tid) { const P = G.P, t = P.trades.find(x => x.id === tid), out = []; if (!t || P.st.rev[tid]) return out; P.st.rev[tid] = 1; if (t.held >= 10 && (t.c0 && t.c0.w >= 0.02)) addXP(G, 5, '복기', out); if (Object.keys(P.st.rev).length >= 5) grant(G, 'review5', out); return out; };
})(typeof window !== 'undefined' ? window : globalThis);
