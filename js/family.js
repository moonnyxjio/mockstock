/* MARKET MASTERS — THE INNER CIRCLE 4차: FAMILY OFFICE (개인 자산운용 위임)
   비서실(PRIVATE OFFICE) 위에 얹는 조직. 비서실을 대체하지 않는다. 비서실 LV 4에서 설립하면 비서실 등급이 LV 5가 된다.
   장부 원칙
   - 개인 장부만 쓴다: 실제 거래는 전부 기존 MM.placeOrder(P, M, …)로 개인 투자 계좌에서 일어난다. 회사(P.biz.cos) 현금·지분은 건드리지 않는다.
   - 위탁 자산은 개인 계좌 안의 "칸"이다: fo.cash(위탁 현금, 실제로는 P.cash의 일부) + fo.pos(운용역이 산 수량과 원가 — 실제 보유 P.pos를 넘지 않게 매일 맞춘다).
   - 운용 수단은 게임에 있는 것만: 주식 · ETF · 채권 · 현금(원자재 ETF 포함). 신용(부채 투자)은 엔진에 없어서 허용하지 않는다. 비상장은 조사 보고만.
   - 수익은 보장하지 않는다: 시장 가격 · 배당 · 이자 · 수수료가 그대로 반영된다. */
(function (root) {
  'use strict';
  const MM = root.MM, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), rnd = Math.round, MON = 21;
  const ok = (msg, x) => Object.assign({ ok: true, msg }, x || {}), no = msg => ({ ok: false, msg });
  const big = v => { const a = Math.abs(v), s = v < 0 ? '-' : ''; return a >= 1e12 ? s + (a / 1e12).toFixed(2) + '조' : a >= 1e8 ? s + (a / 1e8).toFixed(a >= 1e10 ? 0 : 1) + '억' : s + rnd(a / 1e4).toLocaleString('ko-KR') + '만'; };
  const h32 = (...xs) => { let h = 2166136261; for (const x of xs) { const s = String(x); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h = Math.imul(h ^ 0x9e3779b9, 2246822519); } return h >>> 0; };

  MM.FO_SETUP = 10e8;   // 설립비 (법인·시스템·사무실)
  /* 운용 전략: 자산군 목표 비중(%) — cash 현금 · bond 채권(국채·회사채·하이일드) · core 시장 ETF(MKT) · div 고배당 ETF · tec 테크 ETF · gld 금 ETF · stk 개별 주식 */
  MM.FO_STRATS = {
    preserve: { ko: '자산 보존형', d: '원금 보존이 먼저. 현금과 국채 위주', w: { cash: 30, bond: 55, core: 10, gld: 5 }, n: 0 },
    income: { ko: '안정적 현금흐름형', d: '배당과 이자. 고배당 ETF·회사채·배당주', w: { cash: 10, bond: 40, div: 35, stk: 15 }, n: 5, tilt: 'income' },
    balanced: { ko: '균형 성장형', d: '주식과 채권을 반반 가깝게', w: { cash: 5, bond: 35, core: 35, stk: 20, gld: 5 }, n: 6 },
    growth: { ko: '적극 성장형', d: '주식 비중을 높인다', w: { cash: 5, bond: 10, core: 25, tec: 20, stk: 40 }, n: 8 },
    aggressive: { ko: '고위험 공격형', d: '개별 성장주 집중. 크게 벌거나 크게 잃는다', w: { cash: 2, bond: 8, tec: 30, stk: 60 }, n: 6, tilt: 'growth' },
    custom: { ko: '사용자 지정형', d: '자산군 비중을 직접 정한다', w: { cash: 10, bond: 30, core: 30, stk: 30 }, n: 6 }
  };
  const BUCKET = { core: ['MKT'], div: ['DIV'], tec: ['TEC'], gld: ['GLD'] };
  const BOND = { preserve: ['KTB3', 'KTB10'], income: ['CPAA', 'KTB10', 'HYBB'], def: ['KTB10', 'CPAA'], aggressive: ['HYBB'] };
  MM.FO_STYLES = { value: '가치', growth: '성장', momentum: '추세', income: '배당', quality: '우량' };
  MM.FO_TEMPERS = { cautious: ['신중', -10], neutral: ['보통', 0], bold: ['대담', 10] };
  MM.FO_TRAITS = {
    CRISIS_ALPHA: { ko: 'CRISIS ALPHA', d: '시장이 한 달 6% 넘게 빠지거나 석 달 고점보다 12% 넘게 내려가 있으면 주식 비중을 40%p 줄여 현금·채권으로 옮기고, 반등(한 달 +3%)이 확인될 때까지 유지한다. 닷새마다 시장을 본다' },
    QUANT_EDGE: { ko: 'QUANT EDGE', d: '종목 판단 오차가 절반' },
    RISK_GUARDIAN: { ko: 'RISK GUARDIAN', d: '종목 최대 비중을 절반으로 낮추고, 손실 보고 기준을 넘으면 주식을 20% 줄인다' },
    COST_CUTTER: { ko: 'COST CUTTER', d: '비중 차이가 두 배로 벌어질 때만 거래해 수수료를 아낀다' },
    DIVIDEND_HUNTER: { ko: 'DIVIDEND HUNTER', d: '배당수익률이 높은 종목을 더 고른다' }
  };

  const def = G => ({ v: 1, on: 0, act: 0, d0: G.M.day, seq: 0, cash: 0, pos: {}, real: 0, inc: 0, fees: 0, sal: 0, inflow: 0, outflow: 0, hwm: 0, dd: 0, ddRep: 0, picks: [], picked: -1,
    man: { strat: 'balanced', w: null, minCash: 0, maxName: 15, allow: { stock: 1, etf: 1, bond: 1 }, autoLim: 0, lossRep: 15, appr: [], liq: 1, repay: 0, months: 3 },
    mgr: null, past: [], cand: null, pend: [], log: [], nav: [], reps: { m: [], q: [], y: [] }, incD: -1, mon: -1, base: null });
  const st = G => { const P = G.P; if (!P.fo) P.fo = def(G); return P.fo; };
  MM.foState = st;
  const A = (G, s) => G.M.assets[s];
  const px = (G, s) => A(G, s).last;
  const log = (G, m, t) => { const F = st(G); F.log.push({ d: G.M.day, m, t: t || '' }); if (F.log.length > 120) F.log.shift(); };
  MM.foNav = function (G) { const F = G.P.fo; if (!F) return 0; let v = F.cash; for (const s in F.pos) v += F.pos[s].qty * px(G, s); return v; };
  const invested = G => { const F = G.P.fo; let v = 0; for (const s in F.pos) v += F.pos[s].qty * px(G, s); return v; };
  /* 위탁 밖 개인 현금 (생활비·비서실 운영비가 나가는 곳) */
  MM.foFree = G => MM.availCash(G.P, G.M) - (G.P.fo && G.P.fo.act ? G.P.fo.cash : 0);

  /* ═════════ 설립 · 위탁 · 해제 ═════════ */
  MM.foCanOpen = function (G) { const lv = MM.ofLevel ? MM.ofLevel(G).lv : 0, F = G.P.fo; if (F && F.on) return { ok: false, why: '이미 설립함' }; if (lv < 4) return { ok: false, why: `비서실 LV 4가 필요합니다 (지금 LV ${lv})` }; if (MM.availCash(G.P, G.M) < MM.FO_SETUP) return { ok: false, why: `설립비 ${big(MM.FO_SETUP)}원` }; return { ok: true }; };
  MM.foOpen = function (G) { const c = MM.foCanOpen(G); if (!c.ok) return no('설립할 수 없습니다 — ' + c.why); const F = st(G); MM.flow(G.P, G.M, -MM.FO_SETUP); F.on = 1; F.d0 = G.M.day; F.setup = MM.FO_SETUP; log(G, `패밀리오피스 설립 — 설립비 ${big(MM.FO_SETUP)}원`); return ok('패밀리오피스를 설립했습니다 — 운용 책임자를 뽑고 자산을 맡기세요'); };
  MM.foFund = function (G, amt) { const F = st(G); amt = rnd(+amt || 0); if (!F.on) return no('패밀리오피스를 먼저 설립하세요.'); if (!F.mgr) return no('운용 책임자가 없습니다.');
    if (amt > 0) { const free = MM.foFree(G); if (free < amt) return no(`위탁 가능한 개인 현금은 ${big(Math.max(0, free))}원입니다.`); F.cash += amt; F.inflow += amt; if (!F.act) { F.act = 1; F.base = { d: G.M.day, ix: G.M.idx.ALL.last }; } F.hwm = Math.max(F.hwm, MM.foNav(G)); log(G, `위탁 +${big(amt)}원`); return ok(`${big(amt)}원을 맡겼습니다`); }
    if (amt < 0) { const x = Math.min(-amt, F.cash); if (x <= 0) return no('위탁 현금이 없습니다 — 회수하려면 먼저 팔게 하거나 위임을 해제하세요.'); F.cash -= x; F.outflow += x; F.hwm = Math.max(0, F.hwm - x); log(G, `위탁 현금 회수 −${big(x)}원`); return ok(`위탁 현금 ${big(x)}원을 회수했습니다${x < -amt ? ' (위탁 현금 전부)' : ''}`); }
    return no('금액을 입력하세요.'); };
  /* 위임 해제: keep = 보유 종목을 그대로 내 계좌의 직접 보유로 넘긴다 · sell = 모두 팔고 현금으로 */
  MM.foRevoke = function (G, mode) { const F = st(G); if (!F.act) return no('맡긴 자산이 없습니다.'); const out = [];
    if (mode === 'sell') for (const s of Object.keys(F.pos)) trade(G, s, 'sell', F.pos[s].qty, '위임 해제 매도', out, true);
    const kept = Object.keys(F.pos).length, nav = MM.foNav(G); F.outflow += nav; F.pos = {}; F.cash = 0; F.act = 0; F.pend = []; F.work = null; log(G, mode === 'sell' ? `위임 해제 — 전부 매도 후 ${big(nav)}원을 직접 관리로` : `위임 해제 — ${kept}종목 · ${big(nav)}원을 직접 관리로`, 'warn');
    return ok(mode === 'sell' ? `위임을 해제했습니다 — 보유를 팔아 현금 ${big(nav)}원이 직접 관리로 돌아왔습니다` : `위임을 해제했습니다 — ${kept}종목을 그대로 직접 보유합니다`); };
  MM.foMandate = function (G, o) { const F = st(G), m = F.man; o = o || {};
    if (o.strat && MM.FO_STRATS[o.strat]) { m.strat = o.strat; F.picked = -1; }
    if (o.w) { const w = {}; let t = 0; for (const k of ['cash', 'bond', 'core', 'div', 'tec', 'gld', 'stk']) { w[k] = clamp(+o.w[k] || 0, 0, 100); t += w[k]; } if (Math.abs(t - 100) > 0.5) return no(`비중 합이 100%가 아닙니다 (${t}%)`); m.w = w; }
    for (const k of ['minCash', 'autoLim']) if (o[k] != null) m[k] = Math.max(0, rnd(+o[k] || 0));
    if (o.maxName != null) m.maxName = clamp(+o.maxName || 15, 2, 100); if (o.lossRep != null) m.lossRep = clamp(+o.lossRep || 15, 1, 90);
    if (o.allow) m.allow = { stock: o.allow.stock ? 1 : 0, etf: o.allow.etf ? 1 : 0, bond: o.allow.bond ? 1 : 0 };
    if (o.appr) m.appr = o.appr.filter(x => ['stock', 'etf', 'bond'].includes(x));
    for (const k of ['liq', 'repay']) if (o[k] != null) m[k] = o[k] ? 1 : 0; if (o.debt) return no('부채(신용)로 투자하는 기능은 게임에 없어 허용할 수 없습니다.');
    log(G, `위임 조건 변경 — ${MM.FO_STRATS[m.strat].ko}`); return ok('위임 조건을 저장했습니다'); };

  /* ═════════ 운용 책임자 (CIO) ═════════ 분기마다 후보 3명 */
  const SUR = ['권', '마', '탁', '선', '봉', '어', '편', '육', '용', '방'], GIV = ['서진', '태윤', '하율', '도경', '이준', '민서', '건우', '나연', '시후', '유나'];
  /* ═════════ 6차: 등급별 연봉 · 최소 희망 연봉 · 계약 ═════════
     등급은 능력 구간. 연봉은 등급 범위 안에서 능력 · 경력 · 평판(지난 운용 기록) · 희귀 특성으로 정하고, 맡길 자산 규모가 크면 더 부른다.
     범위는 창립자 제안값(게임 밸런스용) — docs/inner-circle-6.md의 시뮬레이션으로 조정한다 */
  MM.FO_GRADES = [['C', 40, 52, 0.6e8, 1e8, 30], ['B', 52, 62, 1e8, 2e8, 30], ['A', 62, 72, 2e8, 4e8, 22], ['S', 72, 82, 4e8, 8e8, 12], ['SS', 82, 90, 8e8, 15e8, 5, 3e10], ['SSS', 90, 99, 15e8, 40e8, 1, 1e11]];   /* [6] 최소 운용 규모: 최상위 운용역은 작은 돈을 맡지 않는다 (ENGINE 3 시뮬: 100억에 SSS 연봉은 운용액의 1/4) */
  MM.FO_PERSONAS = { cautious: '신중한 관리자', aggressive: '공격적인 승부사', genius: '냉철한 천재', showoff: '허세 강한 전문가', awkward: '소통이 서툰 전문가' };
  /* 성향이 연락 · 대화에서 드러나는 방식 (화면 칩 설명용 — 실제 동작은 js/wealth.js · 대사 팩) */
  MM.FO_PERSONA_D = { cautious: '손실이 나면 먼저 낮추자고 하고, 한도를 넘는 일은 혼자 정하지 않는다', aggressive: '상승장에 더 걸자고 밀어붙이고, 반려돼도 다시 올린다', genius: '말이 짧고 숫자로만 말한다. 거절당한 전략을 석 달 뒤 다시 꺼낸다', showoff: '작은 성과도 자랑하고 몸값을 강조한다', awkward: '실력과 별개로 보고가 짧고 머뭇거린다' };
  MM.FO_PERSONA_IC = { cautious: 'shield', aggressive: 'flame', genius: 'brain', showoff: 'crown', awkward: 'circle-dot' };
  MM.foGrade = sk => MM.FO_GRADES.find(g => sk >= g[1] && sk < g[2]) || MM.FO_GRADES[sk >= 99 ? 5 : 0];
  /* 위탁 규모 가산: 100억까지 0, 1조 +30%, 10조 +60%(상한) */
  MM.foAumMul = aum => 1 + clamp(Math.log10(Math.max(1, aum) / 1e10) * 0.15, 0, 0.6);
  MM.foAsk = function (G, c) { const nav = MM.foNav(G), aum = nav > 0 ? nav : Math.max(0, MM.foFree(G));   /* 아직 맡긴 게 없으면 맡길 수 있는 개인 현금을 규모로 본다 */ const ask = rnd(c.base * MM.foAumMul(aum) / 1e6) * 1e6; const g = MM.foGrade(c.sk), minAum = g[6] || 0, small = aum < minAum;
    /* 7차: 최소 운용 규모는 세계 규칙이 아니라 인재의 판단이다. 규모가 작으면 — 허세형은 자존심 때문에 거절, 나머지는 깎아 주지 않고(희망 연봉 전액) 합류한다. 감당하기 어려운 연봉은 경고만 한다 */
    const refuse = small && c.persona === 'showoff' ? `${c.name}: 「그 규모로는 제 이력에 남길 게 없습니다.」 — 운용 규모 ${big(minAum)}원 이상이어야 검토하겠다고 합니다 (현재 ${big(aum)}원)` : null;
    const ratio = aum > 0 ? ask / aum : null, warn = ratio == null ? null : ratio >= 0.05 ? 'heavy' : ratio >= 0.02 ? 'high' : null;
    return { ask, floor: small ? ask : rnd(ask * 0.85 / 1e6) * 1e6, aum, ratio, minAum, small, refuse, warn }; };
  function cands(G) { const F = st(G), q = Math.floor((G.M.day - F.d0) / 63); if (F.cand && F.cand.q === q && F.cand.v === 6) return F.cand.list; const R = MM.rng(h32(G.M.seed, 'foc6', q)), ST = Object.keys(MM.FO_STYLES), TM = Object.keys(MM.FO_TEMPERS), TR = Object.keys(MM.FO_TRAITS), PS = Object.keys(MM.FO_PERSONAS), list = [], W = MM.FO_GRADES.reduce((s, g) => s + g[5], 0);
    for (let i = 0; i < 3; i++) { let u = R.u() * W, g = MM.FO_GRADES[0]; for (const x of MM.FO_GRADES) { u -= x[5]; if (u <= 0) { g = x; break; } }
      const pos = R.u(), sk = rnd(g[1] + (g[2] - g[1] - 1) * pos), yrs = clamp(rnd(2 + (sk - 40) * 0.4 + 6 * R.u()), 1, 35), rep = +((sk - 60) / 400 + 0.04 * (2 * R.u() - 1)).toFixed(3);   // 평판: 지난 운용의 연평균 시장 대비 성과(주장된 기록, 앞으로를 보장하지 않음)
      const trait = R.chance(sk >= 82 ? 0.7 : sk >= 72 ? 0.4 : 0.12) ? TR[Math.floor(R.u() * TR.length)] : null, temper = TM[Math.floor(R.u() * TM.length)];
      const persona = temper === 'cautious' && R.chance(0.6) ? 'cautious' : temper === 'bold' && R.chance(0.5) ? 'aggressive' : sk >= 85 && R.chance(0.5) ? 'genius' : PS[Math.floor(R.u() * PS.length)];
      const t = clamp(0.55 * pos + 0.2 * clamp((rep + 0.05) / 0.15, 0, 1) + 0.1 * clamp(yrs / 25, 0, 1) + (trait ? 0.15 : 0), 0, 1), base = rnd(g[3] * Math.pow(g[4] / g[3], t) / 1e6) * 1e6;   // 등급 범위 안에서 로그 보간
      list.push({ key: `${q}-${i}`, name: SUR[Math.floor(R.u() * SUR.length)] + GIV[Math.floor(R.u() * GIV.length)], age: clamp(26 + yrs + Math.floor(R.u() * 6), 28, 64), sk, grade: g[0], yrs, rep, style: ST[Math.floor(R.u() * ST.length)], temper, persona, trait, base, term: sk >= 62 ? 3 : 2, sevM: sk >= 72 ? 6 : 3 }); }
    /* 8차: 능력 10가지 — 등급(sk) 둘레로 흩어진다. 성향과 따로 뽑는다(허세형이 무능하거나 신중형이 유능한 게 아니다). 국면 특기: 호황형 · 불황형.
       화면에는 「추정치」만 보인다 — 허세형은 부풀리고(+8), 소통이 서툰 사람은 깎아(−6) 말하며 오차가 있다. 1년 함께 일하면 실제 값이 드러난다 */
    for (const c of list) Object.assign(c, MM.foGenAb(G.M.seed, c.key, c.sk, c.persona));
    F.cand = { q, v: 6, list }; return list; }
  MM.foGenAb = function (seed, key, sk, persona) { const A = MM.rng(h32(seed, 'foab', key)), g = () => (A.u() + A.u() + A.u() - 1.5) * 2, ab = {};
    for (const k of MM.FO_ABK) ab[k] = rnd(clamp(sk + 13 * g(), 20, 99)); if (sk < 70 && A.chance(0.06)) ab[MM.FO_ABK[Math.floor(A.u() * MM.FO_ABK.length)]] = rnd(85 + 10 * A.u());   // 숨은 한 가지 재능
    const regime = A.chance(0.12) ? 'boom' : A.chance(0.1) ? 'bear' : null, bias = persona === 'showoff' ? 8 : persona === 'awkward' ? -6 : 0, abShow = {}; for (const k of MM.FO_ABK) abShow[k] = rnd(clamp(ab[k] + bias + 9 * g(), 20, 99)); return { ab, regime, abShow }; };
  MM.FO_ABK = ['pick', 'val', 'macro', 'risk', 'exec', 'liq', 'crisis', 'verify', 'control', 'consist'];
  MM.FO_ABKO = { pick: '종목 선정', val: '가치평가', macro: '거시 분석', risk: '위험 관리', exec: '대규모 집행', liq: '유동성 관리', crisis: '위기 대응', verify: '정보 검증', control: '자기 통제', consist: '전략 일관성' };
  MM.FO_REGIME = { boom: '호황형 — 오르는 장에서 강하고 꺾이는 장에서 과신한다', bear: '불황형 — 떨어지는 장에서 강하고 오르는 장에서 소심하다' };
  const AB = (m, k) => (m && m.ab && m.ab[k] != null ? m.ab[k] : m ? m.sk : 50);   /* 예전 저장의 책임자는 모든 능력 = 종합 능력 */
  MM.foAb = AB;
  MM.foCands = G => cands(G).map(c => Object.assign({}, c, MM.foAsk(G, c), { taken: (st(G).mgr && st(G).mgr.key === c.key) || st(G).past.some(p => p.key === c.key) }));
  /* 고용: 제시 연봉이 최소 희망 연봉보다 낮으면 거절. 희망보다 낮게 주면 만족도가 낮게 시작한다 */
  MM.foHire = function (G, key, offer) { const F = st(G); if (!F.on) return no('패밀리오피스를 먼저 설립하세요.'); const c = cands(G).find(x => x.key === key); if (!c) return no('지난 후보입니다.'); if (F.past.some(p => p.key === key)) return no('이미 함께 일했던 사람입니다.');
    const a = MM.foAsk(G, c), pay = offer == null ? a.ask : rnd(+offer); if (a.refuse) return no(a.refuse); if (!(pay >= a.floor)) { log(G, `${c.name} 영입 결렬 — 제시 ${big(pay || 0)}원 < 최소 희망 ${big(a.floor)}원`, 'warn'); return no(`${c.name}: 최소 ${big(a.floor)}원은 받아야 한다고 합니다 (희망 ${big(a.ask)}원)`); }
    if (F.mgr) MM.foFire(G, '교체'); F.mgr = Object.assign({ d: G.M.day, nav0: MM.foNav(G), ix0: G.M.idx.ALL.last, flow0: F.inflow - F.outflow, sat: pay >= a.ask ? 70 : 50, trust: 50, bonus: 0, paid: 0, yr: [], mem: [] }, c, { pay, ask: a.ask, contract: { start: G.M.day, end: G.M.day + 252 * c.term, sevM: c.sevM } }); F.picked = -1;
    log(G, `운용 책임자 ${c.name}(${c.grade}) 선임 — ${MM.FO_STYLES[c.style]} · ${MM.FO_TEMPERS[c.temper][0]} · ${MM.FO_PERSONAS[c.persona]}${c.trait ? ' · ' + MM.FO_TRAITS[c.trait].ko : ''}, 연봉 ${big(pay)}원, 계약 ${c.term}년`); return ok(`${c.name}을(를) 운용 책임자로 선임했습니다 — 연봉 ${big(pay)}원, 계약 ${c.term}년`); };
  MM.foEval = function (G, m) { m = m || st(G).mgr; if (!m) return null; const F = st(G), days = G.M.day - m.d, nav = m.end ? m.navEnd : MM.foNav(G), flows = (m.end ? m.flowEnd : F.inflow - F.outflow) - m.flow0, base = m.nav0 + flows, ret = base > 0 ? (nav - base) / base : 0, ix = (m.end ? m.ixEnd : G.M.idx.ALL.last) / m.ix0 - 1;
    return { days, ret, bench: ix, alpha: ret - ix, grade: days < 63 ? '평가 전' : ret - ix > 0.05 ? 'A' : ret - ix > 0 ? 'B' : ret - ix > -0.05 ? 'C' : 'D' }; };
  MM.foFire = function (G, why) { const F = st(G), m = F.mgr; if (!m) return no('운용 책임자가 없습니다.'); why = why || '해임';
    if (m.contract && G.M.day < m.contract.end && /해임|교체/.test(why)) { const sev = rnd(m.pay / 12 * m.contract.sevM); if (F.cash >= sev) F.cash -= sev; MM.flow(G.P, G.M, -sev); F.sevT = (F.sevT || 0) + sev; F.sal += sev; m.sev = sev; log(G, `계약 기간 중 해임 — 위약금(${m.contract.sevM}개월분) ${big(sev)}원`, 'warn'); }   /* 6차: 계약 위약금 */
    const e = MM.foEval(G, m); Object.assign(m, { end: G.M.day, navEnd: MM.foNav(G), ixEnd: G.M.idx.ALL.last, flowEnd: F.inflow - F.outflow, why: why || '해임' }); F.past.push(Object.assign({ ev: e }, m)); if (F.past.length > 12) F.past.shift(); F.mgr = null; log(G, `운용 책임자 ${m.name} ${why || '해임'} — 재임 ${(e.days / 252).toFixed(1)}년 · 수익 ${(e.ret * 100).toFixed(1)}% · 시장 ${(e.bench * 100).toFixed(1)}%`, 'warn'); return ok(`${m.name}을(를) 내보냈습니다 — 책임자가 없으면 운용이 멈춥니다`); };

  /* ═════════ 거래: 실제 주문 → 위탁 칸 갱신 ═════════ */
  function trade(G, sym, side, qty, why, out, force) { const { M, P } = G, F = st(G), a = A(G, sym); qty = MM.rq(a.cls, qty); if (!(qty > 0)) return null;
    if (side === 'sell') qty = MM.rq(a.cls, Math.min(qty, (F.pos[sym] || { qty: 0 }).qty, MM.availQty(P, M, sym))); if (!(qty > 0)) return null;
    const fee0 = P.fees, cash0 = P.cash, px0 = a.last, r = MM.placeOrder(P, M, { sym, side, type: 'market', qty }); if (!r.ok || !r.filled) { log(G, `${a.ko} ${side === 'buy' ? '매수' : '매도'} 실패 — ${r.msg || '체결 안 됨'}`, 'bad'); if (r.ok && r.order && r.order.st === 'open') MM.cancelOrder(P, r.order.id, M.day); return null; }
    const fee = P.fees - fee0, dc = P.cash - cash0; F.fees += fee; F.cash += dc; F.slip = (F.slip || 0) + Math.max(0, side === 'buy' ? -dc - fee - qty * px0 : qty * px0 - dc - fee);   /* 7차: 호가 밀림 비용(직전 가격 대비) — 기록만, 계산은 엔진 체결 그대로 */ const p = F.pos[sym] || (F.pos[sym] = { qty: 0, cost: 0 });
    if (side === 'buy') { p.qty += qty; p.cost += -dc; } else { const c = p.cost * qty / p.qty; p.cost -= c; p.qty -= qty; F.real += dc - c; if (p.qty <= 1e-9) delete F.pos[sym]; }
    const m = `${why}: ${a.ko} ${qty.toLocaleString('ko-KR')} ${side === 'buy' ? '매수' : '매도'} · ${big(Math.abs(dc))}원`; log(G, m); if (out) out.push({ t: '', k: 'fo', m: '패밀리오피스 · ' + m }); return { qty, amt: Math.abs(dc) }; }

  /* 살 수량: 호가를 실제로 걸어 본 평균가 + 수수료로 금액 안에 들어오게 (큰 주문은 호가가 밀린다) */
  function buyQty(G, s, amt) { const a = A(G, s), stp = MM.STEP[a.cls], fr = MM.FEES[a.cls][0] * G.P.feeMul + 0.0005; let q = Math.floor(amt / (px(G, s) * (1 + fr)) / stp) * stp; for (let i = 0; i < 6 && q > 0; i++) { const w = MM.walk(G.M, s, 'buy', q); if (w.avg * q * (1 + fr) <= amt) break; q = Math.floor(q * amt / (w.avg * q * (1 + fr)) * 0.995 / stp) * stp; } return MM.rq(a.cls, Math.max(0, q)); }
  /* 7차: 유동성을 보는 집행 — 시장 엔진(MM.walk)은 하루 평균 거래량의 10%를 넘는 주문에 가격 충격을 준다. 운용역은 하루에 거래량의 일정 몫만 내고 나머지는 다음 거래일로 넘긴다(분할 체결).
     하루 몫: 능력이 높을수록 참을성 있게(작게) — 0.06 ~ 0.3 × 하루 거래량. COST_CUTTER는 절반. 엔진의 체결 · 가격 공식은 바꾸지 않는다 */
  const adv = (G, s) => { const v = A(G, s).v, n = v.length; let t = 0, k = 0; for (let i = Math.max(0, n - 20); i < n; i++) { t += v[i]; k++; } return k ? t / k : 0; };
  const sliceF = m => clamp(0.06 + 0.3 * (1 - AB(m, 'exec') / 100) - (AB(m, 'exec') >= 55 ? 0.04 : 0), 0.06, 0.3) * (m.trait === 'COST_CUTTER' ? 0.5 : 1);
  MM.foSliceF = sliceF;
  function work(G, s, side, qty, why, out) { const F = st(G), m = F.mgr, a = A(G, s); if (!m || !(qty > 0)) return trade(G, s, side, qty, why, out); const cap = MM.rq(a.cls, adv(G, s) * sliceF(m));
    if (!(cap > 0) || qty <= cap) return trade(G, s, side, qty, why, out);
    F.work = F.work || {}; F.work[s] = { side, left: MM.rq(a.cls, qty - cap), d: G.M.day, why }; const x = trade(G, s, side, cap, why + ' (분할 1회차)', out);
    if (!F.workLog || G.M.day - F.workLog > 10) { F.workLog = G.M.day; log(G, `${a.ko} ${side === 'buy' ? '매수' : '매도'}를 나눠 체결합니다 — 하루 거래량의 ${(sliceF(m) * 100).toFixed(0)}%씩`); } return x; }
  /* 매일: 남은 분할 주문을 이어서 낸다 (매수는 위탁 현금 안에서) */
  function workRun(G, out) { const F = st(G), m = F.mgr; if (!F.work) return; for (const s of Object.keys(F.work)) { const w = F.work[s], a = A(G, s); if (!m || !a.active || G.M.day - w.d > 63) { delete F.work[s]; continue; }
      let q = Math.min(w.left, MM.rq(a.cls, adv(G, s) * sliceF(m))); if (w.side === 'buy') q = Math.min(q, buyQty(G, s, Math.max(0, F.cash - F.man.minCash))); else q = Math.min(q, (F.pos[s] || { qty: 0 }).qty);
      if (!(q > 0)) { delete F.work[s]; continue; } const x = trade(G, s, w.side, q, w.why + ' (분할)', null); w.left = MM.rq(a.cls, w.left - (x ? x.qty : q)); if (!x || !(w.left > 0)) delete F.work[s]; } }
  MM.foWorkLeft = G => { const F = st(G); return F.work ? Object.keys(F.work).reduce((t, s) => t + F.work[s].left * px(G, s) * (F.work[s].side === 'buy' ? 1 : -1), 0) : 0; };

  /* 승인: 자동 승인 한도를 넘거나 직접 결재 자산군이면 대기 */
  const needAppr = (G, sym, amt) => { const m = st(G).man; return (m.autoLim > 0 && amt > m.autoLim) || m.appr.includes(A(G, sym).cls); };
  MM.foApprove = function (G, id, yes) { const F = st(G), p = F.pend.find(x => x.id === +id); if (!p) return no('대기 중인 거래가 없습니다.'); F.pend = F.pend.filter(x => x !== p); if (yes && p.sym && !F.act) return no('위탁이 해제되어 실행하지 않았습니다.'); if (yes && p.sym) { const cl = A(G, p.sym).cls, al = F.man.allow; if (cl === 'stock' && !al.stock || cl === 'etf' && !al.etf || cl === 'bond' && !al.bond) { log(G, `결재 취소: ${A(G, p.sym).ko} — 위임 권한이 바뀌었습니다`, 'warn'); return no('위임 권한이 바뀌어 실행하지 않았습니다 (해당 자산군 위임 꺼짐).'); } }   /* 6차: 승인 시점 재검증 — 화면·메신저 공통 */ if (!yes) { log(G, `반려: ${A(G, p.sym).ko} ${p.side === 'buy' ? '매수' : '매도'}`); return ok('반려했습니다'); }
    if (p.side === 'buy') { const a = A(G, p.sym), q = buyQty(G, p.sym, Math.min(p.amt, F.cash - F.man.minCash)); if (!(q > 0)) return no('위탁 현금이 부족해 실행하지 못했습니다.'); const x = work(G, p.sym, 'buy', q, '승인 거래'); return x ? ok(`승인 — ${a.ko} ${big(x.amt)}원 매수${F.work && F.work[p.sym] ? ' (나머지는 나눠 체결)' : ''}`) : no('체결되지 않았습니다.'); }
    const x = work(G, p.sym, 'sell', p.qty, '승인 거래'); return x ? ok(`승인 — ${A(G, p.sym).ko} ${big(x.amt)}원 매도${F.work && F.work[p.sym] ? ' (나머지는 나눠 체결)' : ''}`) : no('체결되지 않았습니다.'); };

  /* 종목 선정: 운용역의 스타일 · 능력 · 특성. 판단 오차는 능력이 낮을수록 크다 */
  function pickStocks(G, n) { const { M } = G, F = st(G), m = F.mgr, S = MM.FO_STRATS[F.man.strat], R = MM.rng(h32(M.seed, 'fop', F.seq++, M.day)), ixc = M.idx.ALL.c, ixn = ixc.length, r126 = ixn > 126 ? ixc[ixn - 1] / ixc[ixn - 127] - 1 : 0, reg = m.regime === 'boom' ? (r126 > 0 ? 1.4 : 0.3) : m.regime === 'bear' ? (r126 < 0 ? 1.4 : 0.5) : 1,   /* 국면 특기: 맞는 장에선 판단이 날카롭고, 안 맞는 장에선 과신 · 소심 */
      noise = Math.max(0.08, (1 - AB(m, 'pick') / 100) * 0.9 * (m.trait === 'QUANT_EDGE' ? 0.5 : 1)) * (reg < 1 ? 1.3 : 1), gErr = Math.max(0.06, (1 - AB(m, 'pick') / 100) * 0.5), aErr = Math.max(0.06, (1 - AB(m, 'val') / 100) * 0.5) * (m.trait === 'QUANT_EDGE' ? 0.6 : 1), ins = clamp((AB(m, 'pick') - 55) / 40, 0, 1) * (m.trait === 'QUANT_EDGE' ? 1.25 : 1) * reg;
    const rows = Object.keys(M.assets).filter(s => A(G, s).cls === 'stock' && A(G, s).active && A(G, s).d0 <= M.day).map(s => ({ s, r: MM.ratios(M, s), c: A(G, s).c })).filter(o => o.r && o.r.per > 0 && isFinite(o.r.per)); if (!rows.length) return [];
    const med = rows.map(o => o.r.per).sort((a, b) => a - b)[rows.length >> 1], style = S.tilt || m.style;
    const bySec = {}; for (const o of rows) (bySec[A(G, o.s).sec] = bySec[A(G, o.s).sec] || []).push(o.r.per); const secMed = {}; for (const k in bySec) { const a = bySec[k].sort((x, y) => x - y); secMed[k] = a[a.length >> 1]; }
    const sc = o => { const r = o.r, mo = o.c.length > 60 ? o.c[o.c.length - 1] / o.c[o.c.length - 61] - 1 : 0; let v = style === 'value' ? med / r.per + r.roe : style === 'growth' ? r.growth * 3 + r.roe : style === 'momentum' ? mo * 3 + r.growth : style === 'income' ? r.dy * 30 + (r.ni > 0 ? 0.3 : -1) : r.roe * 2 + (r.debtR < 0.6 ? 0.3 : 0) + (r.ni > 0 ? 0.2 : -1);
      if (m.trait === 'DIVIDEND_HUNTER') v += r.dy * 20;
      /* 7차: 분석 — 공개된 정보만 쓴다. ① 최근 발표 실적의 전년 대비 매출 성장(co.fin, 이미 발표된 분기)과 시장 기대 성장(co.gHat, 공개 컨센서스)의 차이 ② 같은 업종 중간값 대비 PER.
         엔진 내부의 실제 성장(co.g) · 가격 괴리(co.m) · 앞으로의 난수는 읽지 않는다. 추정마다 분석 오차(능력이 높아도 최소 6%)가 붙어 고급 운용역도 틀린다 (6차의 내부 상태 참조는 7차에서 제거 — docs/inner-circle-7.md) */
      const co = M.cos && M.cos[o.s], fin = co && co.fin, nf = fin ? fin.length : 0;
      if (ins > 0 && co && nf >= 5 && fin[nf - 5].rev > 0) { const gPub = fin[nf - 1].rev / fin[nf - 5].rev - 1, sm = secMed[A(G, o.s).sec] || med, gEst = gPub + gErr * 0.3 * (2 * R.u() - 1), vEst = clamp(Math.log(sm / r.per), -1, 1) + aErr * (2 * R.u() - 1);
        v += ins * (gEst - co.gHat) * (MM.FO_SIG ? MM.FO_SIG.g : 3) + clamp((AB(m, 'val') - 50) / 40, 0, 1) * vEst * (MM.FO_SIG ? MM.FO_SIG.v : 0.8); }
      return v + noise * (2 * R.u() - 1); };
    return rows.map(o => ({ s: o.s, v: sc(o) })).sort((a, b) => b.v - a.v).slice(0, n).map(o => o.s); }

  /* 목표 비중 → 종목별 목표 금액 */
  function targets(G, nav, out) { const { M } = G, F = st(G), m = F.mgr, man = F.man, S = MM.FO_STRATS[man.strat], w = Object.assign({}, man.strat === 'custom' && man.w ? man.w : S.w), tilt = MM.FO_TEMPERS[m.temper][1];
    const eq = ['core', 'div', 'tec', 'stk'], eqSum = eq.reduce((s, k) => s + (w[k] || 0), 0); if (eqSum > 0 && tilt) { const f = clamp((eqSum + tilt) / eqSum, 0.5, 1.5); let moved = 0; for (const k of eq) if (w[k]) { const nw = w[k] * f; moved += nw - w[k]; w[k] = nw; } w.bond = Math.max(0, (w.bond || 0) - moved * 0.6); w.cash = Math.max(0, (w.cash || 0) - moved * 0.4); }
    if (F.drift && eqSum > 0) { for (const k of eq) if (w[k]) w[k] *= 1 + F.drift; }   /* 8차: 전략 일관성이 낮으면 분기마다 주식 비중이 흔들린다 */
    const ix = M.idx.ALL, n = ix.c ? ix.c.length : 0, r21 = n > 21 ? ix.c[n - 1] / ix.c[n - 22] - 1 : 0, hi63 = n > 63 ? Math.max(...ix.c.slice(n - 63)) : 0, d63 = hi63 ? ix.c[n - 1] / hi63 - 1 : 0;   // 시장 지수 한 달 수익률 · 석 달 고점 대비
    const crisisCut = m.trait === 'CRISIS_ALPHA' ? 40 : AB(m, 'crisis') >= 75 ? 10 + (AB(m, 'crisis') - 75) : 0;   /* 8차: 위기 대응 능력 75 이상도 급락 때 주식을 줄인다(특성보다 약하게) */
    if (crisisCut && (F.crisisOn || r21 < -0.06 || d63 < -0.12)) { let cut = 0; for (const k of eq) if (w[k]) { const x = Math.min(w[k], crisisCut * w[k] / eqSum); w[k] -= x; cut += x; } w.cash = (w.cash || 0) + cut * 0.5; w.bond = (w.bond || 0) + cut * 0.5; if (!F.crisisLog || G.M.day - F.crisisLog > 42) { F.crisisLog = G.M.day; log(G, `시장 급락(한 달 ${(r21 * 100).toFixed(1)}% · 석 달 고점 대비 ${(d63 * 100).toFixed(1)}%) — CRISIS ALPHA로 주식 비중 축소`, 'warn'); } }
    if (m.trait === 'RISK_GUARDIAN' && F.dd > man.lossRep / 100) for (const k of eq) if (w[k]) { w.cash = (w.cash || 0) + w[k] * 0.2; w[k] *= 0.8; }
    if (!man.allow.stock) { w.cash = (w.cash || 0) + (w.stk || 0); w.stk = 0; } if (!man.allow.etf) { for (const k of ['core', 'div', 'tec', 'gld']) { w.bond = (w.bond || 0) + (w[k] || 0); w[k] = 0; } } if (!man.allow.bond) { w.cash = (w.cash || 0) + (w.bond || 0); w.bond = 0; }
    const tot = Object.values(w).reduce((s, x) => s + x, 0) || 1, T = {}, add = (s, v) => { T[s] = (T[s] || 0) + v; };
    for (const k in BUCKET) if (w[k]) BUCKET[k].forEach(s => add(s, nav * w[k] / tot / BUCKET[k].length));
    if (w.bond) { const bs = BOND[man.strat] || BOND.def; bs.forEach(s => add(s, nav * w.bond / tot / bs.length)); }
    if (w.stk) { const q = Math.floor((G.M.day - F.d0) / 63); if (F.picked !== q || !F.picks.length) { F.picks = pickStocks(G, S.n || 6); F.picked = q; if (F.picks.length) log(G, `종목 선정 (${MM.FO_STYLES[S.tilt || m.style]}): ${F.picks.map(s => A(G, s).ko).join(', ')}`); }
      const cap = nav * (man.maxName / 100) * (m.trait === 'RISK_GUARDIAN' ? 0.5 : 1) * (AB(m, 'risk') >= 70 ? 0.8 : AB(m, 'risk') < 45 ? 1.3 : 1), liqD = AB(m, 'liq') >= 55 ? 15 : 60; let spare = 0;
      /* 7차: 규모 감각 — 한 종목 보유 상한 = 하루 거래량 × 15일치(능력 55 미만은 60일치: 큰 돈이 작은 종목에 묶이는 걸 덜 신경 쓴다). 넘치는 몫은 종합지수 ETF로 */
      for (const s of F.picks) { const v = nav * w.stk / tot / F.picks.length, lc = adv(G, s) * px(G, s) * liqD, c2 = Math.min(cap, lc > 0 ? lc : cap); add(s, Math.min(v, c2)); spare += Math.max(0, v - c2); } if (spare > 0) add('MKT', man.allow.etf ? spare : 0); }
    return { T, cashW: (w.cash || 0) / tot, w, tot }; }

  /* 월 운용: 급여 → 유동성 → 부채 → 리밸런싱 → 손실 감시 */
  function month(G, out) { const { M, P } = G, F = st(G), man = F.man, m = F.mgr, k = Math.floor((M.day - F.d0) / MON);
    if (m.ab && !m.abSeen && M.day - m.d >= 252) { m.abSeen = 1; log(G, `${m.name}과(와) 1년 — 능력 평가가 실제 기록으로 바뀌었습니다`); }   /* 8차: 1년 지나면 실제 능력이 보인다 */
    if (k % 3 === 0) { const c = AB(m, 'consist'), Rd = MM.rng(h32(M.seed, 'fodrift', k)); F.drift = c < 55 ? +((2 * Rd.u() - 1) * (55 - c) / 60).toFixed(3) : 0; }
    const pay = rnd(m.pay / 12);
    /* 7차: 줄 돈이 없으면(위탁 현금 · 개인 현금 모두 모자람) 책임자가 떠난다 — 개인 현금을 음수로 만들며 급여를 주지 않는다 */
    if (F.cash < pay && P.cash - F.cash < pay) { if (MM.icEvent) MM.icEvent(G, 'fo.quit', MM.foWho ? MM.foWho(F) : null, { why: '급여 체불' }); MM.foFire(G, '급여를 받지 못해 사직'); out.push({ t: 'bad', k: 'fo', pause: 1, m: `패밀리오피스 · 급여를 줄 현금이 없어 책임자가 떠났습니다` }); return; }
    if (F.cash >= pay) { F.cash -= pay; MM.flow(P, M, -pay); } else MM.flow(P, M, -pay); F.sal += pay; F.salT = (F.salT || 0) + pay; m.paid = (m.paid || 0) + pay;
    /* 유동성: 위탁 밖 개인 현금이 (생활비 + 비서실 인건비) × 개월 수에 못 미치면 위탁에서 돌려준다 */
    if (man.liq) { const b = P.lx && MM.lxBudget ? MM.lxBudget(G) : null, need = ((b ? Math.max(0, b.net) : 0) + (P.office ? P.office.staff.reduce((s, x) => s + x.pay, 0) / 12 : 0) + pay) * man.months, free = MM.foFree(G);
      if (free < need) { let gap = need - free; if (F.cash < gap) for (const s of Object.keys(F.pos).sort((a, b) => (A(G, a).cls === 'bond' ? 0 : 1) - (A(G, b).cls === 'bond' ? 0 : 1))) { if (F.cash >= gap) break; const p = F.pos[s], q = Math.ceil((gap - F.cash) / px(G, s) * 1.01); trade(G, s, 'sell', Math.min(p.qty, q), '생활비·운영비 확보', out); }
        const x = Math.min(gap, F.cash); if (x > 0) { F.cash -= x; F.outflow += x; F.hwm = Math.max(0, F.hwm - x); log(G, `생활비·비서실 운영비 ${man.months}개월분 확보 — 위탁에서 ${big(x)}원 돌려줌`, 'warn'); out.push({ t: 'warn', k: 'fo', m: `패밀리오피스 · 개인 현금이 부족해 위탁 자산에서 ${big(x)}원을 돌려줬습니다` }); } } }
    /* 부채 상환: 허용하면 남는 위탁 현금으로 주택담보대출을 갚는다 */
    if (man.repay && P.lx && P.lx.debt > 0) { const nav = MM.foNav(G), spare = F.cash - Math.max(man.minCash, nav * 0.1); if (spare > 1e6) { const x = Math.min(spare, P.lx.debt), r = MM.lxLoan(G, -x); if (r.ok) { F.cash -= x; F.outflow += x; F.hwm = Math.max(0, F.hwm - x); log(G, `주택담보대출 ${big(x)}원 상환`); out.push({ t: 'ok', k: 'fo', m: `패밀리오피스 · 대출 ${big(x)}원 상환` }); } } }
    rebalance(G, out, pay);
    F.pend = F.pend.filter(p => M.day - p.d <= MON);
    /* 손실 감시 */
    watch(G, out); report(G, k); }
  /* 리밸런싱 */
  function rebalance(G, out, pay) { const { M } = G, F = st(G), man = F.man, m = F.mgr; pay = pay || 0;
    const nav = Math.max(0, (MM.foLiquid ? MM.foLiquid(G) : MM.foNav(G)) - (MM.pwReserve ? MM.pwReserve(G) : 0)), { T } = targets(G, nav, out),   /* 5차: 증권 비중은 현금·증권 몫으로만 계산 (비상장·건물은 팔 수 없거나 느리다) */ band = nav * 0.03 * (m.trait === 'COST_CUTTER' ? 2 : 1) * (1.4 - m.sk / 100) * (AB(m, 'control') >= 70 ? 1.3 : AB(m, 'control') < 45 ? 0.7 : 1),   /* 자기 통제가 낮으면 자주 사고판다 */ cur = s => (F.pos[s] ? F.pos[s].qty : 0) * px(G, s);
    const syms = new Set([...Object.keys(T), ...Object.keys(F.pos)]), sells = [], buys = [];
    const W = F.work || {}, resv = Object.keys(W).filter(k => W[k].side === 'buy').reduce((t, k) => t + W[k].left * px(G, k), 0);
    for (const s of syms) { if (W[s]) continue; const d = (T[s] || 0) - cur(s); if (!T[s] && F.pos[s]) sells.push([s, cur(s)]); else if (d < -band) sells.push([s, -d]); else if (d > band) buys.push([s, d]); }
    for (const [s, v] of sells) { const amt = v, q = T[s] ? Math.floor(amt / px(G, s)) : F.pos[s].qty; if (needAppr(G, s, amt)) { queue(G, s, 'sell', amt, q, out); continue; } work(G, s, 'sell', q, '리밸런싱', out); }
    for (const [s, v] of buys.sort((a, b) => b[1] - a[1])) { const room = F.cash - man.minCash - pay - resv; if (room <= 0) break; const amt = Math.min(v, room), q = buyQty(G, s, amt); if (!(q > 0)) continue; if (needAppr(G, s, amt)) { queue(G, s, 'buy', amt, q, out); continue; } work(G, s, 'buy', q, '리밸런싱', out); } }
  function watch(G, out) { const F = st(G), man = F.man;
    const nv = MM.foNav(G); F.hwm = Math.max(F.hwm, nv); F.dd = F.hwm > 0 ? 1 - nv / F.hwm : 0; if (F.dd > man.lossRep / 100 && !F.ddRep) { F.ddRep = 1; F.ddN = (F.ddN || 0) + 1; if (MM.icEvent) MM.icEvent(G, 'fo.alert', MM.foWho ? MM.foWho(F) : null, { dd: F.dd, limit: man.lossRep / 100 }); log(G, `손실 보고 기준 초과 — 고점 대비 −${(F.dd * 100).toFixed(1)}%`, 'bad'); out.push({ t: 'bad', k: 'fo', pause: 1, m: `패밀리오피스 · 위탁 자산이 고점 대비 ${(F.dd * 100).toFixed(1)}% 줄었습니다 (보고 기준 ${man.lossRep}%)` }); } if (F.dd < man.lossRep / 200) F.ddRep = 0; }
  function queue(G, sym, side, amt, qty, out) { const F = st(G); if (F.pend.some(p => p.sym === sym && p.side === side)) return; F.pend.push({ id: ++F.seq, d: G.M.day, sym, side, amt: rnd(amt), qty }); if (MM.icEvent) MM.icEvent(G, 'fo.trade.ask', MM.foWho ? MM.foWho(F) : null, { pid: F.seq, sym, side, amt: rnd(amt), act: ['approve', 'reject'] }); out.push({ t: 'warn', k: 'fo', pause: 1, m: `패밀리오피스 · ${A(G, sym).ko} ${side === 'buy' ? '매수' : '매도'} ${big(amt)}원 결재가 필요합니다` }); }

  /* ═════════ 보고서 ═════════ 월간 · 분기(3개월) · 연간(12개월) */
  function snap(G) { const { M, P } = G, F = st(G), nav = MM.foNav(G), cls = { cash: F.cash }; for (const s in F.pos) { const c = A(G, s).cls; cls[c] = (cls[c] || 0) + F.pos[s].qty * px(G, s); }
    if (MM.foSnapX) MM.foSnapX(G, cls);   /* 5차: 비상장 · 부동산 위탁 몫 (js/wealth.js) */
    return { d: M.day, nav, ix: M.idx.ALL.last, flow: F.inflow - F.outflow, real: F.real, inc: F.inc, fees: F.fees, sal: F.sal, cls, free: MM.foFree(G), debt: P.lx ? P.lx.debt : 0, dd: F.dd, logI: F.log.length ? F.log[F.log.length - 1].d : 0 }; }
  function report(G, k) { const F = st(G), s = snap(G), prev = F.nav[F.nav.length - 1]; F.nav.push(s); if (F.nav.length > 240) F.nav.shift(); F.reps.m.push(rep(G, prev, s, '월간')); if (F.reps.m.length > 24) F.reps.m.shift();
    if ((k + 1) % 3 === 0) { F.reps.q.push(rep(G, F.nav[Math.max(0, F.nav.length - 4)], s, '분기')); if (F.reps.q.length > 16) F.reps.q.shift(); } if ((k + 1) % 12 === 0) { F.reps.y.push(rep(G, F.nav[Math.max(0, F.nav.length - 13)], s, '연간')); if (F.reps.y.length > 20) F.reps.y.shift(); } }
  function rep(G, a, b, kind) { const F = st(G); a = a || Object.assign({}, b, { nav: F.inflow - F.outflow, flow: F.inflow - F.outflow, real: 0, inc: 0, fees: 0, sal: 0, ix: F.base ? F.base.ix : b.ix, d: F.base ? F.base.d : b.d });
    const flow = b.flow - a.flow, base = a.nav + flow, ret = base > 0 ? (b.nav - base) / base : 0, bench = b.ix / a.ix - 1, from = a.d, dec = F.log.filter(x => x.d > from && x.d <= b.d), m = F.mgr;
    const issues = dec.filter(x => x.t === 'bad' || x.t === 'warn').map(x => x.m).slice(-5), sug = [];
    if (ret - bench < -0.05) sug.push('시장보다 5%p 넘게 뒤졌습니다 — 전략이나 운용 책임자를 점검하세요'); if (b.free < 0) sug.push('개인 현금이 마이너스입니다 — 생활비 확보를 켜세요'); if (F.pend.length) sug.push(`결재 대기 ${F.pend.length}건 — 한 달이 지나면 취소됩니다`);
    if ((b.cls.cash || 0) / Math.max(1, b.nav) > 0.4 && F.man.strat !== 'preserve') sug.push('현금 비중이 40%를 넘습니다 — 최소 현금이나 자동 승인 한도를 확인하세요');
    const costD = (b.fees - a.fees) + (b.sal - a.sal), retG = base > 0 ? (b.nav - base + costD) / base : 0;   /* 6차: 총운용 비용(수수료 + 인건비·성과 보수·위약금) 차감 전 수익률 */
    return { kind, from, to: b.d, nav: b.nav, flow, ret, retG, cost: costD, bench, gain: b.nav - base, real: b.real - a.real, inc: b.inc - a.inc, fees: b.fees - a.fees, sal: b.sal - a.sal, cls: b.cls, free: b.free, debt: b.debt, dd: b.dd, mgr: m ? m.name : '없음', dec: dec.filter(x => !x.t).map(x => x.m).slice(-6), issues, sug }; }

  /* 비상장 · 부동산: 조사 보고만 (투자는 직접) */
  MM.foPrivScan = function (G) { const F = st(G), m = F.mgr, P = G.P; if (!m) return []; const R = MM.rng(h32(G.M.seed, 'fopv', G.M.day >> 5)), noise = (1 - m.sk / 100) * 0.5; return (P.priv.deals || []).filter(d => d.exp > G.M.day).map(d => ({ d, est: clamp(d.q + noise * (2 * R.u() - 1), 0, 1) })).sort((a, b) => b.est - a.est); };
  MM.foEstate = function (G) { const L = G.P.lx; return { props: (G.P.re && G.P.re.props) ? G.P.re.props.length : null, net: MM.reNet ? MM.reNet(G) : 0, homes: L ? L.props.length : 0, debt: L ? L.debt : 0 }; };

  MM.foView = function (G) { const F = st(G), nav = MM.foNav(G); return { F, nav, inv: F.act ? invested(G) : 0, ev: MM.foEval(G), free: MM.foFree(G), can: MM.foCanOpen(G) }; };
  MM.foAudit = function (G) { const { P, M } = G, F = P.fo, e = []; if (!F) return e; if (F.act) { if (F.cash < -1) e.push('위탁 현금 음수 ' + rnd(F.cash)); if (F.cash > Math.max(0, P.cash) + 1) e.push(`위탁 현금(${rnd(F.cash)})이 실제 현금(${rnd(P.cash)})보다 큼`); }
    for (const s in F.pos) { const real = P.pos[s] ? P.pos[s].qty : 0; if (F.pos[s].qty > real + 1e-6) e.push(`위탁 수량이 실제 보유보다 큼 ${s}: ${F.pos[s].qty} > ${real}`); if (!(F.pos[s].cost >= 0)) e.push('위탁 원가 음수 ' + s); }
    if (!F.act && Object.keys(F.pos).length) e.push('해제 상태인데 위탁 보유 남음'); return e; };

  /* 매일: 실제 보유와 맞추기 · 배당·이자 귀속 / 매달: 운용 */
  const adv0 = MM.advance; MM.advance = function (G) { const res = adv0(G), { M, P } = G, F = P.fo; if (!F || !F.on) return res; const out = [];
    if (F.act) { for (const s of Object.keys(F.pos)) { const real = P.pos[s] ? P.pos[s].qty : 0; if (F.pos[s].qty > real) { const p = F.pos[s]; if (real <= 0) { delete F.pos[s]; log(G, `${A(G, s).ko}: 직접 매도로 위탁 보유에서 빠짐`, 'warn'); } else { p.cost *= real / p.qty; p.qty = real; } } }
      const L = P.incomeLog; for (let i = L.length - 1; i >= 0 && L[i].d >= M.day; i--) { const e = L[i]; if (e.d !== M.day || F.incD === M.day) continue; if (e.sym === 'CASH' && e.kind === '예탁금 이자') { if (e.net > 0 && F.cash > 0) { const cashBefore = Math.max(1, P.cash - e.net), x = e.net * Math.min(1, F.cash / cashBefore); F.cash += x; F.inc += x; } continue; } const p = F.pos[e.sym], real = P.pos[e.sym] ? P.pos[e.sym].qty : 0; if (p && e.net > 0 && real > 0) { const x = e.net * Math.min(1, p.qty / real); F.cash += x; F.inc += x; } } F.incD = M.day;   /* 오늘 들어온 배당·이자 중 위탁 보유분 (incomeLog는 오래된 것을 잘라내므로 날짜로 찾는다) */
      if (F.cash > Math.max(0, P.cash)) { const x = F.cash - Math.max(0, P.cash); F.cash -= x; F.outflow += x; F.hwm = Math.max(0, F.hwm - x); }   // 직접 쓴 돈이 위탁 현금까지 쓰면 그만큼 위탁에서 빠진 것으로 본다
      if (F.pend.length) F.pend = F.pend.filter(p => M.day - p.d <= MON);   // 결재 대기는 한 달이 지나면 취소
      if (F.work) workRun(G, out);
      /* CRISIS ALPHA: 월 운용을 기다리지 않고 닷새마다 시장을 본다 */
      if (F.mgr && (F.mgr.trait === 'CRISIS_ALPHA' || AB(F.mgr, 'crisis') >= 75) && (M.day - F.d0) % 5 === 0) { const c = M.idx.ALL.c, n = c.length, r21 = n > 21 ? c[n - 1] / c[n - 22] - 1 : 0, hi = n > 63 ? Math.max(...c.slice(n - 63)) : 0, d63 = hi ? c[n - 1] / hi - 1 : 0, on = F.crisisOn ? !(r21 > 0.03 && d63 > -0.08) : (r21 < -0.06 || d63 < -0.12); if (on !== !!F.crisisOn) { F.crisisOn = on ? 1 : 0; rebalance(G, out); } }
      const k = Math.floor((M.day - F.d0) / MON); if (F.mgr && k !== F.mon && (M.day - F.d0) % MON === 0) { F.mon = k; month(G, out); } }
    if (out.length) { res.out.push(...out); if (out.some(e => e.pause)) res.pause = true; } return res; };
})(typeof window !== 'undefined' ? window : globalThis);
