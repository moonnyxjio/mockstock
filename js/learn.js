/* MARKET MASTERS — 배움터(LEARN) 엔진: 체험형 「첫 투자」 튜토리얼 상태와 초보자 판단 도우미 자료.
   DOM을 쓰지 않는다(시험에서 그대로 불러온다). 화면은 js/ui-learn.js, 문장은 js/learn-text.js.
   원칙: 정답을 대신 눌러 주지 않는다 · 시장 엔진을 건드리지 않는다(특정 종목 상승 보장 없음) · 손실도 정상 진행 ·
         판단 도우미는 기존 재무비율 · 업종 중앙값 · 뉴스 · 실적 기록만 읽는다(새 분석 수치를 만들지 않는다).
   상태: P.tut = { v, mode: full|quick|none, i, st: run|pause|done|quit, steps:[키], done:{}, skip:{}, mk:{단계 시작 기준}, t0, at:[], runs, rw }
   P.tut가 없는 저장(기존 유저) = 튜토리얼 없음. 도움말에서 언제든 다시 시작한다. */
(function (root) {
  const MM = (root.MM = root.MM || {});

  /* ── 단계 정의: kind act = 플레이어가 화면에서 직접 해야 끝남, read = 개념 확인(「알겠어요」) */
  const STEPS = [
    { k: 'cash', kind: 'read', view: 'home' },
    { k: 'find', kind: 'act', view: 'market' },
    { k: 'price', kind: 'act', view: 'market' },
    { k: 'research', kind: 'act', view: 'research' },
    { k: 'fund', kind: 'act', view: 'research' },
    { k: 'qty', kind: 'act', view: 'market' },
    { k: 'buy', kind: 'act', view: 'market' },
    { k: 'hold', kind: 'act', view: 'portfolio' },
    { k: 'time', kind: 'act', view: null },
    { k: 'sell', kind: 'act', view: 'market' },
    { k: 'spread', kind: 'read', view: 'portfolio' },
    { k: 'risk', kind: 'read', view: null }
  ];
  MM.TUT_STEPS = STEPS;
  MM.TUT_MODES = { full: STEPS.map(s => s.k), quick: ['find', 'research', 'qty', 'buy', 'time', 'sell'] };
  MM.TUT_TIME_DAYS = 5;                                   /* 「시간 보내기」 단계: 5거래일(= 1주 버튼 한 번) */

  /* ── 학습 모듈 목록(확장 구조). ready만 실제로 실행된다 — planned는 「준비 중」으로만 보인다(작동하는 척하지 않음) */
  MM.LEARN_MODULES = [
    { k: 'first', st: 'ready', mode: 'full' },
    { k: 'quick', st: 'ready', mode: 'quick' },
    { k: 'fin', st: 'planned' }, { k: 'etf', st: 'planned' }, { k: 'bond', st: 'planned' }, { k: 'cmdfx', st: 'planned' },
    { k: 'port', st: 'planned' }, { k: 'value', st: 'planned' }, { k: 'biz', st: 'planned' }, { k: 'ipo', st: 'planned' }
  ];
  /* 다른 세션이 모듈을 추가할 때: MM.learnRegister({ k, st:'ready', steps:[STEPS 형식] }) — 단계 키는 겹치지 않게 */
  MM.learnRegister = function (mod) { if (!mod || !mod.k) return false; const i = MM.LEARN_MODULES.findIndex(m => m.k === mod.k); if (i >= 0) MM.LEARN_MODULES[i] = Object.assign({}, MM.LEARN_MODULES[i], mod); else MM.LEARN_MODULES.push(mod); if (mod.steps && mod.st === 'ready') { mod.steps.forEach(s => { if (!STEPS.some(x => x.k === s.k)) STEPS.push(s); }); MM.TUT_MODES[mod.k] = mod.steps.map(s => s.k); } return true; };

  const stepDef = k => STEPS.find(s => s.k === k);
  MM.tutStepDef = stepDef;
  const live = P => (P && P.tut && (P.tut.st === 'run' || P.tut.st === 'pause') ? P.tut : null);
  MM.tutLive = live;
  MM.tutCur = P => { const t = live(P); return t ? stepDef(t.steps[t.i]) : null; };

  /* 단계에 들어설 때 기준을 적는다 — 「이 단계를 시작한 뒤에」 한 행동만 인정한다 */
  function mark(t, P, M, ui) {
    const n = P.trades ? P.trades.length : 0;
    t.mk = { d: M ? M.day : 0, n, sym: ui && ui.sym, range: ui && ui.range, int: ui && ui.int, tab: ui && ui.rsTab, flags: {} };
  }
  /* mode: full(처음이에요) · quick(주식은 알아요) · none(바로 시작 — 기록만) */
  MM.tutInit = function (P, M, mode, ui) {
    const prev = P.tut, runs = (prev && prev.runs) || 0;
    if (mode === 'none') { P.tut = { v: 1, mode: 'none', i: 0, st: 'quit', steps: [], done: {}, skip: {}, t0: Date.now(), at: [], runs, rw: prev && prev.rw }; return P.tut; }
    const steps = (MM.TUT_MODES[mode] || MM.TUT_MODES.full).slice();
    P.tut = { v: 1, mode: MM.TUT_MODES[mode] ? mode : 'full', i: 0, st: 'run', steps, done: {}, skip: {}, t0: Date.now(), at: [], runs: runs + 1, rw: prev && prev.rw, day0: M ? M.day : 0 };
    mark(P.tut, P, M, ui); return P.tut;
  };

  /* 단계 완료 판정. ui = 화면 상태 스냅숏 { view, sym, cls, side, qty(숫자), range, int, rsTab, flags } — 화면이 만들어 넘긴다 */
  MM.tutCheck = function (P, M, ui) {
    const t = live(P); if (!t || t.st !== 'run') return false; const s = stepDef(t.steps[t.i]); if (!s) return false;
    const mk = t.mk || {}, f = Object.assign({}, mk.flags, ui && ui.flags), tr = (P.trades || []).slice(mk.n || 0), v = ui || {};
    switch (s.k) {
      case 'find': return v.view === 'market' && !!f.pick;
      case 'price': return v.view === 'market' && (v.range !== mk.range || v.int !== mk.int || !!f.chart);
      case 'research': return v.view === 'research';
      case 'fund': return v.view === 'research' && (!!f.brief || v.rsTab === 'fin' || v.rsTab === 'value');
      case 'qty': return v.view === 'market' && v.side === 'buy' && v.qty > 0;
      case 'buy': return tr.some(x => x.side === 'buy' && !x.auto);
      case 'hold': return v.view === 'portfolio';
      case 'time': return M.day - (mk.d || 0) >= MM.TUT_TIME_DAYS;
      case 'sell': return tr.some(x => x.side === 'sell' && !x.auto);
      default: return !!f.ok;                                /* read 단계: 「알겠어요」 */
    }
  };
  function go(t, P, M, ui, to) { t.i = to; if (t.i >= t.steps.length) { t.st = 'done'; t.end = Date.now(); return; } mark(t, P, M, ui); }
  /* 완료 → 다음 단계. 돌려줌: 방금 끝난 단계 키 */
  MM.tutAdvance = function (P, M, ui) { const t = live(P); if (!t) return null; const k = t.steps[t.i]; t.done[k] = 1; delete t.skip[k]; t.at.push([k, Date.now() - t.t0]); go(t, P, M, ui, t.i + 1); return k; };
  MM.tutSkip = function (P, M, ui) { const t = live(P); if (!t) return null; const k = t.steps[t.i]; if (!t.done[k]) t.skip[k] = 1; go(t, P, M, ui, t.i + 1); return k; };
  MM.tutBack = function (P, M, ui) { const t = live(P); if (!t || t.i <= 0) return false; go(t, P, M, ui, t.i - 1); t.st = 'run'; return true; };
  MM.tutPause = function (P) { const t = live(P); if (!t) return false; t.st = 'pause'; return true; };
  MM.tutResume = function (P, M, ui) { const t = live(P); if (!t) return false; t.st = 'run'; mark(t, P, M, ui); return true; };
  MM.tutQuit = function (P) { const t = live(P); if (!t) return false; t.st = 'quit'; t.end = Date.now(); return true; };
  MM.tutFlag = function (P, k) { const t = live(P); if (!t || !t.mk) return; t.mk.flags = t.mk.flags || {}; t.mk.flags[k] = 1; };
  MM.tutProgress = P => { const t = P && P.tut; if (!t || !t.steps.length) return null; return { i: Math.min(t.i, t.steps.length), n: t.steps.length, done: Object.keys(t.done).length, skip: Object.keys(t.skip).length, st: t.st, mode: t.mode }; };

  /* ── 초보자 판단 도우미: 기존 엔진 값만 읽는다. 수치가 없으면 null(화면에 「자료 부족」) */
  MM.learnBrief = function (M, P, sym) {
    const a = M.assets[sym], co = M.cos[sym]; if (!a || !co || a.cls !== 'stock') return null;
    const def = (MM.COMPANIES || []).find(c => c.sym === sym) || {}, rt = MM.ratios(M, sym), ps = MM.priceStats(a), f = co.fin, n = f.length;
    const med = k => MM.sectorMedian(M, co.sec, k), sp21 = MM.sectorPerf(M, 21)[co.sec], idx = M.idx && M.idx.ALL ? M.idx.ALL.c : null;
    const mkt21 = idx && idx.length > 21 ? idx[idx.length - 1] / idx[idx.length - 22] - 1 : null;
    const sumK = (arr, k) => arr.reduce((s, x) => s + (x[k] || 0), 0), ni4 = n >= 4 ? sumK(f.slice(-4), 'ni') : null, niP4 = n >= 8 ? sumK(f.slice(-8, -4), 'ni') : null;
    const last = f[n - 1], yAgo = f[n - 5];
    const news = (M.news || []).filter(x => x.syms && x.syms.includes(sym) && x.d >= M.day - 63).slice(-3).reverse().map(x => ({ id: x.id, d: x.d, head: x.head, type: x.type, sur: x.sur }));
    const per = rt.per, sPer = med('per'), pbr = rt.pbr, sPbr = med('pbr');
    const lvl = per == null || sPer == null ? 'na' : per > sPer * 1.25 ? 'high' : per < sPer * 0.8 ? 'low' : 'mid';
    const risks = [];
    if (def.risk) risks.push({ k: 'biz', v: def.risk });
    if (rt.debtR != null && rt.debtR > (co.sec === 'FIN' ? 8 : 2)) risks.push({ k: 'debt', v: rt.debtR });
    if (co.lossStreak >= 2) risks.push({ k: 'loss', v: co.lossStreak });
    if (ps.vol != null && ps.vol > 0.4) risks.push({ k: 'vol', v: ps.vol });
    if (last && last.fcf < 0 && co.cash < -3 * last.fcf) risks.push({ k: 'cash', v: co.cash / -last.fcf });
    if (co.deal) risks.push({ k: 'deal' });
    if (!a.active) risks.push({ k: 'halt' });
    const pos = P && P.pos ? P.pos[sym] : null, nw = P ? MM.netWorth(P, M) : 0;
    const held = pos ? { qty: pos.qty, avg: pos.cost / pos.qty, pnl: pos.qty * a.last - pos.cost, ret: (pos.qty * a.last) / pos.cost - 1, w: nw > 0 ? (pos.qty * a.last) / nw : null } : null;
    const review = [];
    const relIn = co.pending && co.relDay != null ? co.relDay - M.day : null; review.push({ k: 'earn', v: relIn });
    if (held && held.w != null && held.w > 0.3) review.push({ k: 'weight', v: held.w });
    if (held && held.ret < -0.15) review.push({ k: 'drop', v: held.ret });
    if (co.lossStreak >= 1) review.push({ k: 'lossq', v: co.lossStreak });
    if (rt.debtR != null && rt.debtR > (co.sec === 'FIN' ? 8 : 1.5)) review.push({ k: 'rate' });
    review.push({ k: 'thesis' });
    return {
      sym, name: a.ko, sec: co.sec, secKo: MM.SECTORS && MM.SECTORS[co.sec] ? MM.SECTORS[co.sec].ko : co.sec, biz: def.biz || null, prod: def.prod || null, active: a.active,
      px: a.last, move: { r1: ps.r1, r21: ps.r21, r252: ps.r252, sec21: sp21 ? sp21.ret : null, mkt21, news },
      earn: { growth: rt.growth, ni4, niP4, niUp: ni4 != null && niP4 != null ? ni4 > niP4 : null, lastNi: last ? last.ni : null, yAgoNi: yAgo ? yAgo.ni : null, lossStreak: co.lossStreak || 0, opm: rt.opm, debtR: rt.debtR },
      value: { per, sPer, pbr, sPbr, lvl, dy: rt.dy, gHat: co.gHat },
      risks, review, held
    };
  };

  /* 분산 vs 몰빵 설명용 산수: 내 계좌의 가장 큰 종목 비중(엔진 값 그대로) */
  MM.learnTopWeight = function (P, M) { const nw = MM.netWorth(P, M); let top = null; for (const s in P.pos) { const v = P.pos[s].qty * M.assets[s].last; if (!top || v > top.v) top = { sym: s, v }; } return top && nw > 0 ? { sym: top.sym, w: top.v / nw, n: Object.keys(P.pos).length } : null; };
  /* 상장폐지 위험 설명용: 지금 연속 적자 2분기 이상인 상장사 수와 이미 상장폐지된 수(엔진 값 그대로) */
  MM.learnWeakCount = function (M) { let weak = 0, gone = 0; for (const s of M.stocks) { const a = M.assets[s]; if (!a.active) { if (a.bankrupt) gone++; continue; } if ((M.cos[s].lossStreak || 0) >= 2) weak++; } return { weak, gone }; };
})(typeof window !== 'undefined' ? window : globalThis);
