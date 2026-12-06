/* MARKET MASTERS — ACADEMY IV-1 KNOWLEDGE, CAPITAL & POWER (8.6.32): 대학을 본편과 잇는다.
   ① 특허 기술 정보(기술명 · 희소성 · 상용화 확률 · 장부 가치 대 실제 현금)  ② 상장사의 인수 · 라이선스 제안, 협상, 수락  ③ 경쟁 대학의 선행 연구
   ④ 이사장 영향력 MM.acPower — 새 스탯이 아니라 기존 사회적 지위(js/appt.js apStanding · VIP 접근)의 입력으로 들어간다  ⑤ 대학 뉴스 — 기존 기업 뉴스 저장소(W.cn, NEWS 화면)
   지키는 것: 특허는 대학 것이다. 판 돈 · 기술료는 대학 기금(A.fund)으로만 들어온다 — 이사장이라고 내 계좌나 내 회사로 그냥 오지 않는다(내 회사는 3차의 ac3LicMine으로 값을 치르고 쓴다).
   1 · 2 · 3차와 캠퍼스(js/academy.js · academy3.js · campus.js)는 그대로 두고 그 위에 얹는다. 긴 기록을 쌓지 않는다(제안은 기한이 지나면 지우고, 뉴스는 W.cn의 기존 상한 320을 쓴다). */
(function (root) {
  'use strict';
  const MM = root.MM, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), rnd = Math.round, KO = 'ko-KR', no = msg => ({ ok: false, msg }), ok = (msg, x) => Object.assign({ ok: true, msg }, x || {});
  const big = v => { const a = Math.abs(v), s = v < 0 ? '-' : ''; return a >= 1e12 ? s + (a / 1e12).toFixed(2) + '조' : a >= 1e8 ? s + (a / 1e8).toFixed(a >= 1e10 ? 0 : 1) + '억' : s + rnd(a / 1e4).toLocaleString(KO) + '만'; };
  const h32 = (...xs) => { let h = 2166136261; for (const x of xs) { const s = String(x); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h = Math.imul(h ^ 0x9e3779b9, 2246822519); } return h >>> 0; };
  const ac = G => (G.P.ac && G.P.ac.v2 ? G.P.ac : null), m6 = v => rnd(v / 1e6) * 1e6;
  /* 처음 만들 때 그때까지의 과제 · 특허 · 이직은 「이미 본 것」으로 표시한다 — 예전 저장을 열자마자 지난 일이 뉴스로 쏟아지지 않게 */
  const k4 = A => A.k4 || (A.k4 = (() => { for (const j of A.proj || []) j.n4 = 1; for (const p of A.pats || []) p.nw4 = 1; return { seq: 0, offers: [], deals: 0, pre: 0, awayD: Math.max(0, ...(A.away || []).map(a => a.d)), rank: 0, pz: A.camp ? A.camp.prizes.length : 0 }; })());

  /* 기술 트리에 없는 특허의 기술명(단과대학별). 트리에 있는 특허는 그 기술 이름을 쓴다 */
  MM.AC4_NAMES = { tech: ['차세대 AI 추론 모델', '저전력 반도체 설계', '고밀도 배터리 소재', '양자 내성 암호 모듈', '자율 로봇 제어 알고리즘'], prod: ['사용자 행동 분석 모델', '실감형 인터페이스 설계', '친환경 포장 소재', '개인화 추천 엔진'], ops: ['공급망 최적화 모델', '예지 정비 알고리즘', '무인 물류 분류 시스템', '식품 보존 공정'], fin: ['시장 예측 모델', '신용위험 평가 모델', '결제 사기 탐지 엔진'], mgmt: ['수요 예측 프레임워크', '가격 최적화 모델', '조직 성과 진단 도구'] };
  MM.AC4_RAR = [['SS', 150e8], ['S', 60e8], ['A', 20e8], ['B', 0]];
  const rarOf = est => MM.AC4_RAR.find(x => est >= x[1])[0];
  /* 기술 정보: 특허가 생기면 한 번 매긴다. est = 장부상 예상 가치(앞으로 받을 수 있는 기술료의 할인 합) — 실제로 들어온 돈은 p.cash에 따로 센다 */
  function dossier(G, A, p) { if (p.x4) return p; const R = MM.rng(h32(G.M.seed, 'ac4d', p.id)), n = p.tk && MM.techNode(p.tk), t = A.profs.find(x => x.name === p.who), ab = t ? MM.acAb(t) : 55, L = MM.AC4_NAMES[p.dk] || MM.AC4_NAMES.tech;
    p.x4 = 1; p.nm = n ? `${n.ko} 응용 기술` : L[h32(G.M.seed, 'ac4n', p.id) % L.length]; p.est = m6((p.val || 0) * p.yrs * 0.7 + (n ? n.cost * 0.08 : 0)); p.rar = rarOf(p.est); p.cp = +clamp(0.35 + 0.4 * R.u() + (ab - 60) / 200, 0.2, 0.9).toFixed(2); p.ci = m6(p.est * 0.2); p.cash = p.cash || 0; return p; }
  const secsOf = p => { const n = p.tk && MM.techNode(p.tk), T = n && MM.TECH_TREES[n.tree]; return T ? Object.keys(T.sec || {}).filter(k => T.sec[k] > 0) : null; };

  /* 대학 뉴스: 기업 뉴스와 같은 저장소 · 같은 화면. 실제 상태에서만 만든다 */
  function news(G, ct, head, body, sev, syms) { const W = MM.world(G.P); W.cn = W.cn || []; W.cseq = (W.cseq || 0) + 1; const n = { id: 1e9 + W.cseq, d: G.M.day, type: 'corp', ct: 'ac.' + ct, sev: sev || 1, head, body: body || '', syms: syms || [], cid: 0, owner: 'me', ac: 1 }; W.cn.push(n); if (W.cn.length > 320) W.cn.shift(); return n; }
  MM.ac4News = news;

  /* 제안: 그 기술을 쓸 업종의 실제 상장사가 낸다. 한 번에 내는 돈은 그 회사 현금의 20%를 넘지 않는다. 63거래일 뒤 사라진다 */
  function offers(G, A, p, out) { const K = k4(A), M = G.M, R = MM.rng(h32(M.seed, 'ac4o', p.id, p.ofr || 0)), secs = secsOf(p), L = (M.stocks || []).filter(s => M.cos[s] && M.assets[s] && M.assets[s].active !== false && (!secs || secs.includes(M.cos[s].sec))); if (!L.length) return 0;
    const n = 1 + (R.chance(0.6) ? 1 : 0) + (p.rar === 'S' || p.rar === 'SS' ? 1 : 0), used = new Set(); let made = 0;
    for (let i = 0; i < n; i++) { const s = L[Math.floor(R.u() * L.length)]; if (used.has(s)) continue; used.add(s); const co = M.cos[s], cap = Math.max(0, co.cash || 0) * 0.2, excl = R.chance(0.5), o = { id: ++K.seq, pid: p.id, sym: s, ko: M.assets[s].ko, d: M.day, until: M.day + 63, yrs: p.yrs, hag: 0 };
      if (excl) { o.kind = 'excl'; o.amt = m6(Math.min(cap, p.est * (0.7 + 0.4 * R.u()))); if (o.amt < p.est * 0.3) continue; } else { o.kind = 'roy'; o.up = m6(Math.min(cap, p.est * (0.08 + 0.1 * R.u()))); o.yr = m6(p.val * (0.85 + 0.35 * R.u())); if (o.yr < 1e7) continue; }
      K.offers.push(o); made++; }
    p.ofr = (p.ofr || 0) + 1; p.ofd = M.day; if (made) out.push({ t: 'gold', k: 'life', m: `${A.name}의 「${p.nm}」(${p.rar}급)에 기업 ${made}곳이 제안을 냈습니다 — 대학 화면의 기술 사업화에서 조건을 비교하세요` }); return made; }
  const touch = () => { if (MM.apTouch) MM.apTouch(); };
  const offOf = (G, id) => { const A = ac(G), o = A && k4(A).offers.find(x => x.id === +id), p = o && A.pats.find(x => x.id === o.pid); return { A, o, p }; };
  /* 자동 운영(2차 MM.acAuto)과의 약속: 제안을 기다리는 특허는 총장이 먼저 넘기지 않는다. A급 이하는 기한 직전에 가장 나은 조건을 총장이 받고, S급 이상은 이사장에게 남긴다 */
  MM.ac4Hold = (G, A, p) => p.val > 0 && ((p.ofr || 0) < 2 || k4(A).offers.some(o => o.pid === p.id));
  MM.ac4Ev = (p, o) => (o.kind === 'excl' ? o.amt : o.up + o.yr * (1 + p.cp * (o.yrs - 1)));   /* 기대값: 라이선스는 상용화에 실패하면 첫해로 끝난다 */
  MM.ac4Haggle = function (G, id) { const { A, o, p } = offOf(G, id); if (!o || !p || p.st !== 'new') return no('제안이 없어졌습니다.'); if (o.hag) return no('이 제안은 이미 한 번 협상했습니다.'); const K = k4(A), R = MM.rng(h32(G.M.seed, 'ac4h', o.id)), rivals = K.offers.filter(x => x.pid === o.pid).length - 1; o.hag = 1;
    if (R.chance(clamp({ SS: 0.7, S: 0.6, A: 0.5, B: 0.35 }[p.rar] + 0.15 * Math.min(1, rivals), 0.1, 0.9))) { if (o.kind === 'excl') o.amt = m6(o.amt * 1.15); else { o.up = m6(o.up * 1.15); o.yr = m6(o.yr * 1.15); } return ok(`${o.ko}이(가) 조건을 15% 올렸습니다${rivals > 0 ? ' — 다른 제안이 있다는 것을 압니다' : ''}`, { fx: 1 }); }
    if (R.chance(0.3)) { K.offers = K.offers.filter(x => x !== o); return ok(`${o.ko}이(가) 제안을 거두었습니다 — 더 올릴 생각이 없었습니다`, { gone: 1 }); } return ok(`${o.ko}은(는) 조건을 바꾸지 않았습니다. 원래 제안은 그대로입니다`); };
  MM.ac4Accept = function (G, id) { const { A, o, p } = offOf(G, id); if (!o || !p) return no('제안이 없어졌습니다.'); if (p.st !== 'new') return no('이미 넘긴 특허입니다.'); const K = k4(A), M = G.M, excl = o.kind === 'excl', got = excl ? o.amt : o.up;
    A.fund += got; p.cash = (p.cash || 0) + got; p.to = o.sym; if (excl) { p.st = 'sold'; p.sold = { amt: o.amt, d: M.day }; p.val = 0; } else { p.st = 'lic'; p.val = o.yr; p.until = M.day + 252 * p.yrs; p.cz = { d: M.day + 252 }; }   /* 라이선스: 1년 뒤 상용화 판정 — 실패하면 계약이 끊긴다. 독점 인수는 그 위험을 산 쪽이 진다 */
    if (excl && MM.ac3Effect) MM.ac3Effect(G, A, p, o.sym); K.deals++; K.offers = K.offers.filter(x => x.pid !== p.id); touch();
    news(G, 'deal', `${A.name}, 「${p.nm}」 기술을 ${o.ko}에 ${excl ? '매각' : '이전'}`, excl ? `${o.ko}이(가) ${big(o.amt)}원에 특허를 사들였습니다. 돈은 대학 기금으로 들어갑니다.${p.eco ? ` ${o.ko}의 원가가 몇 분기 동안 낮아질 것으로 보입니다.` : ''}` : `${o.ko}이(가) 선급금 ${big(o.up)}원과 ${p.yrs}년 동안 해마다 ${big(o.yr)}원의 기술료를 냅니다. 특허는 대학에 남습니다. 1년 뒤 상용화에 실패하면 계약은 끝납니다.`, p.rar === 'SS' || p.rar === 'S' ? 3 : 2, [o.sym]);
    return ok(excl ? `「${p.nm}」을(를) ${o.ko}에 ${big(o.amt)}원에 팔았습니다 — 대학 기금으로 들어갑니다` : `「${p.nm}」을(를) ${o.ko}에 이전했습니다 — 선급금 ${big(o.up)}원, 상용화에 성공하면 ${p.yrs}년 동안 연 ${big(o.yr)}원이 대학 기금으로 들어옵니다`, { fx: 1 }); };

  function month(G, A, out) { const K = k4(A), M = G.M, mo = Math.floor((M.day - A.d) / 21);
    for (const p of A.pats) { dossier(G, A, p); if (p.st === 'lic' && M.day < p.until) p.cash = (p.cash || 0) + p.val / 12;   /* 2차 장부의 기술 이전료(tt)와 같은 값 — 여기서는 특허별로 센다 */
      if (p.st === 'new' && p.val > 0 && (p.ofr || 0) < 2 && M.day - (p.ofd || p.d) >= 42 && !K.offers.some(o => o.pid === p.id)) offers(G, A, p, out); }
    if (A.auto && A.auto.on) for (const p of A.pats) { if (p.st !== 'new' || p.rar === 'S' || p.rar === 'SS') continue; const of = K.offers.filter(o => o.pid === p.id); if (!of.length || Math.min(...of.map(o => o.until)) - M.day > 21) continue; const b = of.slice().sort((x, y) => MM.ac4Ev(p, y) - MM.ac4Ev(p, x))[0], r = MM.ac4Accept(G, b.id); if (r.ok) { A.auto.log.push({ d: M.day, m: `「${p.nm}」(${p.rar}급) ${b.ko}에 ${b.kind === 'excl' ? '매각' : '이전'} — 총장 결정` }); if (A.auto.log.length > 12) A.auto.log.shift(); } }
    K.offers = K.offers.filter(o => M.day <= o.until && A.pats.some(p => p.id === o.pid && p.st === 'new'));
    /* 상용화 판정: 라이선스 1년 뒤, 그 특허의 상용화 확률로 한 번. 성공하면 그 회사 원가가 실제로 낮아지고, 실패하면 남은 기술료가 사라진다 */
    for (const p of A.pats) { const z = p.cz; if (!z || z.done || p.st !== 'lic' || M.day < z.d) continue; z.done = 1; z.ok = MM.rng(h32(M.seed, 'ac4z', p.id)).chance(p.cp) ? 1 : 0; const ko = M.assets[p.to] ? M.assets[p.to].ko : '이전받은 기업';
      if (z.ok) { if (MM.ac3Effect && M.cos[p.to]) MM.ac3Effect(G, A, p, p.to); K.czOk = (K.czOk || 0) + 1; news(G, 'cz', `${ko}, ${A.name}의 「${p.nm}」 상용화 성공`, `${ko}이(가) 이 기술을 제품과 공정에 넣었습니다. 대학은 ${MM.dateOf(p.until).slice(0, 4)}년까지 해마다 ${big(p.val)}원의 기술료를 받습니다.`, 2, [p.to]); out.push({ t: 'gold', k: 'life', m: `「${p.nm}」 상용화 성공 — ${ko}의 기술료(연 ${big(p.val)}원)가 계약 기간 끝까지 이어집니다` }); }
      else { const lost = p.val * Math.max(0, p.until - M.day) / 252; p.until = M.day; K.czNo = (K.czNo || 0) + 1; news(G, 'czf', `${ko}, 「${p.nm}」 상용화 포기 — ${A.name}과의 계약 해지`, `1년 동안 제품화를 시도했지만 성과가 없었습니다. 대학이 받을 예정이던 기술료 ${big(lost)}원이 사라졌습니다.`, 2, [p.to]); out.push({ t: 'bad', k: 'life', m: `「${p.nm}」 상용화 실패 — ${ko}이(가) 계약을 해지했습니다. 남은 기술료 ${big(lost)}원은 들어오지 않습니다` }); } touch(); }
    /* 경쟁 대학의 선행 연구: 묵혀 둔 특허일수록, 상용화가 어려운 기술일수록 먼저 발표될 위험이 크다. 분기마다 */
    if (mo % 3 === 1 && A.riv && A.riv.length) for (const p of A.pats) { if (p.st !== 'new' || p.pre || !(p.val > 0) || M.day - p.d < 252) continue;   /* 찾는 기업이 없는 기술은 밀려도 잃을 것이 없다 */ const R = MM.rng(h32(M.seed, 'ac4p', p.id, mo)); if (!R.chance(clamp(0.015 + 0.05 * (1 - p.cp), 0.015, 0.06))) continue;   /* 분기 1.5~6% — 8년 묵히면 열에 예닐곱은 밀린다 */
      const top = A.riv.slice().sort((a, b) => (b.pp || 0) - (a.pp || 0)).slice(0, 8), r = top[Math.floor(R.u() * top.length)]; p.pre = { n: r.n, d: M.day }; p.val = m6((p.val || 0) * 0.4); p.est = m6(p.est * 0.4); p.rar = rarOf(p.est); r.pat = (r.pat || 0) + 1; K.pre++; K.offers = K.offers.filter(o => o.pid !== p.id);
      news(G, 'pre', `${r.n}, ${A.name}보다 먼저 「${p.nm}」 계열 기술 발표`, `${A.name}이(가) 출원만 해 두고 넘기지 않은 기술입니다. 예상 가치가 ${big(p.est)}원으로 줄었고, 와 있던 제안은 모두 거두어졌습니다.`, 2); out.push({ t: 'bad', k: 'life', m: `${r.n}이(가) 「${p.nm}」과 같은 계열의 기술을 먼저 발표했습니다 — 예상 가치가 60% 줄고 제안이 사라졌습니다` }); }
    /* 뉴스: 새 특허(S급 이상) · 큰 과제의 실패(한 해 한 번까지) · 교수 이직 · 학술상 · 순위 변동 */
    for (const p of A.pats) if (!p.nw4) { p.nw4 = 1; if (M.day - p.d <= 42 && (p.rar === 'S' || p.rar === 'SS')) news(G, 'pat', `${A.name}, ${p.rar}급 「${p.nm}」 특허 출원`, `${p.who} 교수 연구실의 성과입니다. 예상 가치 ${big(p.est)}원, 상용화 성공 확률 ${Math.round(p.cp * 100)}%로 평가됩니다.`, 2); }
    for (const j of A.proj) if (j.st === 'done' && !j.n4) { j.n4 = 1; if (!j.pat && j.bud >= 30e8 && M.day - (j.end || M.day) <= 42 && M.day - (K.failD || -999) >= 252 && (K.failD = M.day)) news(G, 'fail', `${A.name}의 연 ${big(j.bud)}원 연구 과제, 특허 없이 종료`, `${j.who} 교수가 이끈 과제입니다. 논문은 남았지만 사업화할 기술은 나오지 않았습니다.`, 1); }
    for (const a of (A.away || [])) if (a.d > K.awayD) { news(G, 'left', `${a.t.name} 교수, ${A.name} 떠나 ${a.uni || '다른 대학'}(으)로`, `${a.uni || '다른 대학'}의 이직 제안을 받아들였습니다. 맡고 있던 연구 과제는 멈춥니다.`, MM.acAb(a.t) >= 75 ? 2 : 1); } K.awayD = Math.max(K.awayD, ...(A.away || []).map(a => a.d), 0);
    const C = A.camp; if (C && C.prizes.length > K.pz) { const z = C.prizes[C.prizes.length - 1]; if (z.me) news(G, 'prize', `${A.name} ${z.prof} 교수, 「${MM.AC_PRIZE.ko}」 수상`, `${A.riv.length + 1}개 대학 가운데 1위입니다. 상금 ${big(MM.AC_PRIZE.money)}원이 대학 기금에 들어갑니다.${z.offer ? ` 수상 직후 ${z.offer}이(가) 이직을 제안한 것으로 알려졌습니다.` : ''}`, 3); K.pz = C.prizes.length; } else if (C) K.pz = Math.min(K.pz, C.prizes.length);
    if (mo > 0 && mo % 12 === 0 && MM.acRank) { const rk = MM.acRank(G).rank; if (K.rank && Math.abs(rk - K.rank) >= 3) news(G, 'rank', `${A.name}, 대학 순위 ${K.rank}위 → ${rk}위`, rk < K.rank ? '한 해 사이 순위가 크게 올랐습니다.' : '한 해 사이 순위가 크게 떨어졌습니다. 교수 유출과 연구 성과가 원인으로 꼽힙니다.', 2); K.rank = rk; } }

  /* 이사장 영향력: 대학의 실제 성과에서 나온다. apStanding(사회적 지위)과 VIP 접근 판정이 이 값을 읽는다 — 새 스탯을 만들지 않는다 */
  MM.acPower = function (G) { const A = ac(G); if (!A) return null; const K = k4(A), C = A.camp, wins = C ? C.wins : 0, deals = A.pats.filter(p => p.st === 'lic' || p.st === 'sold' || p.st === 'end').length, cash = A.pats.reduce((s, p) => s + (p.cash || 0), 0), given = A.given || 0, rk = MM.acRank ? MM.acRank(G) : { rank: 99, dom: 99 };
    const live = A.pats.filter(p => p.st === 'sold' || (p.st === 'lic' && !(p.cz && p.cz.done && !p.cz.ok))).length;   /* 산업 영향력은 실제로 쓰이는 기술만 센다 — 상용화에 실패한 계약은 빠진다 */
    const acad = clamp(A.rep + Math.min(10, (A.papers || 0) / 10) + 6 * Math.min(3, wins) + Math.min(6, 2 * deals), 0, 100);
    const fame = 4 + (rk.rank <= 10 ? 6 : rk.dom <= 3 ? 4 : rk.dom <= 10 ? 2 : 0) + 2 * Math.min(2, wins), trust = Math.min(4, 2 * (A.schol || 0)) + Math.min(5, 2.5 * Math.log10(1 + given / 100e8));
    const ind = Math.min(30, 8 * live + Math.min(10, cash / 50e8)), net = Math.min(30, 2 * A.profs.length + (A.alumni || 0) / 400 + 3 * deals);
    const T = [['대학 설립자', true, `${A.name} 설립`], ['학술 후원자', given >= 1000e8 || (A.schol || 0) >= 2, '누적 기부 1,000억 또는 장학 2단계'], ['기술 사업가', deals >= 3, '기술 이전 · 매각 3건'], ['석학의 후원자', wins >= 1, '올해의 연구상 수상 교수 배출']];
    return { acad: rnd(acad), rep: rnd(Math.min(15, fame + trust)), fame: rnd(fame), trust: rnd(trust), ind: rnd(ind), net: rnd(net), titles: T.filter(x => x[1]).map(x => x[0]), next: T.filter(x => !x[1]).map(x => ({ ko: x[0], need: x[2] })), deals, cash, given, wins, pre: K.pre }; };

  MM.ac4View = function (G) { const A = ac(G); if (!A) return null; const K = k4(A); for (const p of A.pats) dossier(G, A, p);
    const pats = A.pats.slice().sort((a, b) => b.d - a.d).map(p => ({ p, offers: K.offers.filter(o => o.pid === p.id), node: p.tk ? MM.techNode(p.tk) : null, age: G.M.day - p.d, stKo: p.st === 'new' ? (p.val > 0 ? '보유 중' : '찾는 기업 없음') : p.st === 'lic' ? (p.cz && p.cz.done && !p.cz.ok ? '상용화 실패 · 해지' : G.M.day < p.until ? (p.cz && !p.cz.done ? '상용화 시도 중' : '기술료 받는 중') : '계약 끝') : p.st === 'sold' ? '매각' : p.st === 'end' ? (p.cz && p.cz.done && !p.cz.ok ? '상용화 실패 · 해지' : '계약 끝') : '이전 실패' }));
    return { A, K, pats, open: K.offers.length, est: A.pats.filter(p => p.st === 'new').reduce((s, p) => s + (p.est || 0), 0), cash: A.pats.reduce((s, p) => s + (p.cash || 0), 0), yr: A.pats.filter(p => p.st === 'lic' && G.M.day < p.until).reduce((s, p) => s + p.val, 0), power: MM.acPower(G) }; };
  MM.ac4Audit = function (G) { const A = ac(G), e = []; if (!A || !A.k4) return e; const K = A.k4; for (const o of K.offers) { const p = A.pats.find(x => x.id === o.pid); if (!p) e.push('제안이 가리키는 특허가 없음 ' + o.id); else if (p.st !== 'new') e.push('넘긴 특허에 제안이 남음 ' + o.id); if (!G.M.cos[o.sym]) e.push('제안 기업이 시장에 없음 ' + o.sym); if (!((o.kind === 'excl' ? o.amt : o.up) >= 0)) e.push('제안 금액 이상 ' + o.id); }
    for (const p of A.pats) { if (p.cz && p.cz.done && !p.cz.ok && p.until > p.cz.d) e.push('상용화 실패 특허의 계약이 살아 있음 ' + p.id); if (p.cash < 0) e.push('특허 현금 수입 음수 ' + p.id); if (p.st === 'sold' && !(p.sold && Math.abs(p.sold.amt - p.cash) < 1)) e.push('매각 특허의 현금 ≠ 매각가 ' + p.id); } return e; };

  /* 설립 · 큰 기부는 그 순간 뉴스가 된다 */
  const f0 = MM.acFound; MM.acFound = function (G) { const r = f0.apply(this, arguments), A = r && r.ok && G.P.ac; if (A) touch(); if (A) news(G, 'found', `${A.name} 설립 — 기금 ${big(A.fund)}원`, '개인이 세운 대학입니다. 기금은 대학의 것이며 설립자가 다시 꺼내 갈 수 없습니다.', 3); return r; };
  const d0 = MM.acDonate; MM.acDonate = function (G, amt) { const r = d0.apply(this, arguments), A = r && r.ok && G.P.ac; if (A) touch(); if (A && +amt >= 100e8) news(G, 'gift', `${A.name} 설립자, 대학에 ${big(+amt)}원 추가 출연`, `누적 기부 ${big(A.given || 0)}원. 대학 기금은 ${big(A.fund)}원이 됐습니다.`, +amt >= 1000e8 ? 3 : 2); return r; };

  const adv0 = MM.advance; MM.advance = function (G) { const res = adv0(G), { M, P } = G, A = ac(G); if (!A || M.day <= A.d || (M.day - A.d) % 21 !== 0) return res; const out = []; month(G, A, out);
    if (out.length) { res.out.push(...out); P.alerts = P.alerts.concat(out.map(e => ({ d: M.day, t: e.t, m: e.m }))).slice(-40); } return res; };
  const aud0 = MM.acAudit; if (aud0) MM.acAudit = function (G) { return (aud0(G) || []).concat(MM.ac4Audit(G)); };
})(typeof window !== 'undefined' ? window : globalThis);
