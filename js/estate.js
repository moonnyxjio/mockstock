/* MARKET MASTERS — 부동산 투자. 사는 집(LIFE › 주거)과 별개로, 임대료를 받으려고 사는 건물이다.
   값 = 순영업소득 ÷ 자본환원율. 임대료는 물가·지역 성장·경기를 따라 움직이고, 금리가 오르면 자본환원율이 올라 값이 내린다.
   공실·수선비·이자는 달마다 실제로 나간다. 위험은 유형마다 다르다 — 호텔은 경기에, 물류센터는 임차인 한 곳에, 오피스는 금리에 약하다. */
(function (root) {
  'use strict';
  const MM = root.MM, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), rnd = Math.round, KO = 'ko-KR';
  const big = v => { const a = Math.abs(v), s = v < 0 ? '-' : ''; return a >= 1e12 ? s + (a / 1e12).toFixed(2) + '조' : a >= 1e8 ? s + (a / 1e8).toFixed(a >= 1e10 ? 0 : 1) + '억' : s + rnd(a / 1e4).toLocaleString(KO) + '만'; };
  const h32 = (...xs) => { let h = 2166136261; for (const x of xs) { const s = String(x); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h = Math.imul(h ^ 0x9e3779b9, 2246822519); } return h >>> 0; };
  const ok = (msg, x) => Object.assign({ ok: true, msg }, x || {}), no = msg => ({ ok: false, msg });
  /* price 기준가(게임 시작 시점) · cap 자본환원율 · vac 평소 공실률 · cyc 경기 민감도 · opx 운영비(잠재 임대료 대비, 공실이어도 나간다) · one 임차인이 한 곳 */
  MM.RE_TYPES = [
    { k: 'rooms', ko: '원룸 건물', price: 18e8, cap: 0.052, vac: 0.07, cyc: 0.4, opx: 0.22, w: 5, d: '대학가·역세권 다가구. 방이 많아 공실이 조금씩 생겼다 찬다', risk: '수선이 잦고, 주변에 신축이 들어서면 공실이 는다' },
    { k: 'offi', ko: '오피스텔 한 동', price: 60e8, cap: 0.047, vac: 0.06, cyc: 0.5, opx: 0.2, w: 4, d: '1인 가구와 소형 사무실이 섞여 든다', risk: '공급이 몰리는 지역에서는 임대료가 오래 눌린다' },
    { k: 'shop', ko: '근린 상가', price: 45e8, cap: 0.055, vac: 0.1, cyc: 1.0, opx: 0.18, w: 4, d: '1층 가게와 위층 학원·병원', risk: '경기에 민감하다. 침체기에 가게가 빠지면 오래 빈다' },
    { k: 'office', ko: '오피스 빌딩', price: 600e8, cap: 0.048, vac: 0.08, cyc: 0.8, opx: 0.25, w: 3, d: '기업이 층 단위로 빌려 쓴다', risk: '금리가 오르면 값이 크게 내린다' },
    { k: 'logis', ko: '물류센터', price: 900e8, cap: 0.066, vac: 0.03, cyc: 0.6, opx: 0.12, one: 1, w: 2, d: '유통 대기업 한 곳과 장기 계약', risk: '임차인이 한 곳뿐이다 — 나가면 통째로 빈다' },
    { k: 'hotel', ko: '호텔', price: 1500e8, cap: 0.065, vac: 0.28, cyc: 1.6, opx: 0.55, w: 2, d: '객실을 날마다 새로 판다', risk: '인건비는 그대로인데 손님은 경기를 탄다 — 수입이 크게 출렁인다' },
    { k: 'resort', ko: '리조트', price: 2500e8, cap: 0.07, vac: 0.35, cyc: 1.8, opx: 0.52, w: 1, d: '성수기 장사', risk: '침체기에는 적자가 나기도 한다' },
    { k: 'mall', ko: '쇼핑센터', price: 4000e8, cap: 0.058, vac: 0.09, cyc: 1.2, opx: 0.3, w: 1, d: '입점 브랜드의 매출 수수료', risk: '소비 침체에 약하다' },
    { k: 'data', ko: '데이터센터', price: 8000e8, cap: 0.07, vac: 0.03, cyc: 0.2, opx: 0.35, one: 1, w: 1, d: '클라우드 기업 한 곳이 통째로 쓴다', risk: '전력비·설비 교체비가 크고 임차인 한 곳에 달렸다' },
    { k: 'plant', ko: '산업단지', price: 12000e8, cap: 0.054, vac: 0.1, cyc: 0.9, opx: 0.15, w: 1, d: '공장 부지와 창고를 제조업체에 빌려준다', risk: '제조업 경기를 그대로 탄다' }
  ];
  MM.RE_REGIONS = [{ k: 'cbd', ko: '도심 업무지구', g: 0.012, pm: 1.35 }, { k: 'new', ko: '신도시', g: 0.02, pm: 0.9 }, { k: 'univ', ko: '대학가', g: 0.006, pm: 0.8 }, { k: 'port', ko: '항만 배후단지', g: 0.01, pm: 0.7 }, { k: 'coast', ko: '해안 관광지', g: 0.014, pm: 0.85 }];
  const T_ = k => MM.RE_TYPES.find(t => t.k === k), RG = k => MM.RE_REGIONS.find(r => r.k === k);
  function st(G) { const { M, P } = G; if (!P.re) { P.re = { seq: 0, d0: M.day, r0: M.macro.r, h0: M.macro.hpi, ri: {}, props: [], mkt: null, led: [], sold: [] }; for (const r of MM.RE_REGIONS) P.re.ri[r.k] = M.macro.hpi; } return P.re; }
  MM.reState = st;
  const capNow = (G, t) => Math.max(0.025, t.cap + (0.6 * (G.M.macro.r - st(G).r0)) / 100), margin = t => 1 - t.vac - t.opx;
  const rentOf = (G, p) => p.rent0 * (st(G).ri[p.rg] / p.ri0);                                    // 지금의 잠재 임대료(만실 기준, 연)
  const valOf = (G, p) => { const t = T_(p.k); const mc = G.M.macro, cyc = G.M.v5 && mc.hpiT ? clamp(Math.sqrt(mc.hpi / mc.hpiT), 0.6, 1.2) : 1;   // 엔진 5: 집값이 추세에서 벗어난 만큼(제곱근) 건물 값도 따라 출렁이고, 회복도 같이 한다
    return Math.max(0, (rentOf(G, p) * margin(t)) / capNow(G, t) * (1 - 0.5 * Math.max(0, p.vac - t.vac)) * cyc); };
  const noiM = (G, p) => { const t = T_(p.k), r = rentOf(G, p) / 12; return r * (1 - p.vac) - r * t.opx; }, rateOf = G => G.M.macro.r + 2.2, intM = (G, p) => (p.debt * rateOf(G)) / 1200;
  MM.reValue = valOf; MM.reRate = rateOf;
  MM.reNet = G => (G.P.re ? rnd(G.P.re.props.reduce((s, p) => s + noiM(G, p) - intM(G, p), 0)) : 0);
  /* 매물: 분기마다 여덟 건. 호가는 평가액보다 0~8% 높다 */
  function listNew(G) { const { M } = G, S = st(G), q = Math.floor((M.day - S.d0) / 63), R = MM.rng(h32(M.seed, 're', q)), lots = [], W = MM.RE_TYPES.reduce((s, t) => s + t.w, 0);
    for (let i = 0; i < 8; i++) { let u = R.u() * W, t = MM.RE_TYPES[0]; for (const x of MM.RE_TYPES) { u -= x.w; if (u <= 0) { t = x; break; } } const rg = MM.RE_REGIONS[Math.floor(R.u() * MM.RE_REGIONS.length)], sz = 0.6 + 1.2 * R.u(), rent0 = (t.price * sz * rg.pm * t.cap) / margin(t) * S.ri[rg.k], vac = clamp(t.vac * (0.6 + 0.9 * R.u()), 0.01, 0.6);
      const p = { k: t.k, rg: rg.k, rent0, ri0: S.ri[rg.k], vac: t.one ? 0.02 : vac, debt: 0 }, v = valOf(G, p); lots.push({ k: t.k, rg: rg.k, rent0, vac: p.vac, ask: Math.ceil(v * (1 + 0.08 * R.u()) / 1e7) * 1e7, age: 2 + Math.floor(R.u() * 25), st: '' }); } S.mkt = { q, lots }; }
  MM.reList = function (G) { const S = st(G), q = Math.floor((G.M.day - S.d0) / 63); if (!S.mkt || S.mkt.q !== q) listNew(G); return S.mkt.lots.map((l, i) => { const t = T_(l.k), p = { k: l.k, rg: l.rg, rent0: l.rent0, ri0: S.ri[l.rg], vac: l.vac, debt: 0 }, v = valOf(G, p), n = noiM(G, p) * 12; return { i, l, t, rg: RG(l.rg), value: v, noi: n, yld: n / l.ask, cap: capNow(G, t), fee: rnd(l.ask * 0.04) }; }); };
  MM.reBuy = function (G, i, ltv) { const { M, P } = G, S = st(G), L = MM.reList(G)[+i]; if (!L || L.l.st) return no('이미 팔린 매물입니다.'); ltv = clamp(+ltv || 0, 0, 0.6); const loan = rnd(L.l.ask * ltv), need = L.l.ask + L.fee - loan; if (MM.availCash(P, M) < need) return no(`${big(need)}원이 필요합니다 (호가 ${big(L.l.ask)}원 + 취득 비용 4% − 대출 ${big(loan)}원). 주문 가능 현금 ${big(MM.availCash(P, M))}원.`);
    MM.flow(P, M, -need); const p = { id: ++S.seq, k: L.l.k, rg: L.l.rg, d: M.day, price: L.l.ask, rent0: L.l.rent0, ri0: S.ri[L.l.rg], vac: L.l.vac, debt: loan, age: L.l.age, fix: M.day + 252 * (7 - (L.l.age % 7)), out: 0, inv: need }; S.props.push(p);   /* inv: 내 돈으로 넣은 원금 — 매입 때 + 대출 상환 − 추가 대출 (8.6.10, 상세 화면의 원금 대비 성과) */ L.l.st = 'sold';
    return ok(`${L.rg.ko} ${L.t.ko} 매입 — ${big(L.l.ask)}원${loan ? ` (대출 ${big(loan)}원)` : ''} + 취득 비용 ${big(L.fee)}원`, { fx: 1, id: p.id }); };
  MM.reSell = function (G, id) { const { M, P } = G, S = st(G), p = S.props.find(x => x.id === +id); if (!p) return no('건물을 찾을 수 없습니다.'); const v = valOf(G, p), net = rnd(v * 0.97), got = net - p.debt; if (got < 0 && MM.availCash(P, M) < -got) return no(`팔아도 대출 ${big(p.debt)}원을 다 갚지 못합니다 — ${big(-got)}원이 더 필요합니다.`);
    MM.flow(P, M, got); S.props = S.props.filter(x => x !== p); S.sold.push({ k: p.k, rg: p.rg, d0: p.d, d: M.day, price: p.price, got: net }); if (S.sold.length > 40) S.sold.shift(); return ok(`${RG(p.rg).ko} ${T_(p.k).ko} 매각 — ${big(net)}원 (산 값 ${big(p.price)}원, 거래 비용 3%)${p.debt ? `, 대출 ${big(p.debt)}원 상환` : ''}`); };
  MM.reLoan = function (G, id, amt) { const { M, P } = G, S = st(G), p = S.props.find(x => x.id === +id); amt = rnd(+amt); if (!p || !amt) return no('금액을 입력하세요.'); if (amt > 0) { const lim = rnd(valOf(G, p) * 0.6); if (p.debt + amt > lim) return no(`이 건물 담보로는 ${big(lim)}원까지 빌릴 수 있습니다 (지금 ${big(p.debt)}원).`); p.debt += amt; MM.flow(P, M, amt); if (p.inv != null) p.inv -= amt; return ok(`담보대출 ${big(amt)}원 — 연 ${rateOf(G).toFixed(1)}%`); }
    const x = Math.min(-amt, p.debt); if (!(x > 0)) return no('갚을 대출이 없습니다.'); if (MM.availCash(P, M) < x) return no('주문 가능 현금이 부족합니다.'); MM.flow(P, M, -x); p.debt -= x; if (p.inv != null) p.inv += x; return ok(`대출 ${big(x)}원 상환`); };
  MM.reView = function (G) { const S = st(G); return S.props.map(p => { const t = T_(p.k), v = valOf(G, p), n = noiM(G, p), it = intM(G, p); return { p, t, rg: RG(p.rg), value: v, eq: v - p.debt, noi: n * 12, int: it * 12, net: (n - it) * 12, yld: (n * 12) / v, cap: capNow(G, t), ltv: v > 0 ? p.debt / v : 0, gain: v - p.price }; }); };
  MM.reTotals = function (G) { const V = G.P.re ? MM.reView(G) : []; return { n: V.length, value: V.reduce((s, x) => s + x.value, 0), debt: V.reduce((s, x) => s + x.p.debt, 0), net: V.reduce((s, x) => s + x.net, 0), cost: V.reduce((s, x) => s + x.p.price, 0), vac: V.length ? V.reduce((s, x) => s + x.p.vac * x.value, 0) / Math.max(1, V.reduce((s, x) => s + x.value, 0)) : 0 }; };
  /* 건물 상세 화면 자료: 최근 12개월 합계, 보유 기간 누계, 이력. 이력이 없는(8.6.8 이전에 산) 건물은 다음 정산부터 쌓인다 */
  MM.reDetail = function (G, id) { const x = MM.reView(G).find(v => v.p.id === +id); if (!x) return null; const H = x.p.hist || [], L = H.slice(-12), s = k => L.reduce((a, h) => a + h[k], 0), A = x.p.acc || { r: 0, o: 0, i: 0, f: 0, m: 0 };
    return { x, hist: H, n: L.length, rent: s('r'), opx: s('o'), int: s('i'), fix: s('f'), net: s('r') - s('o') - s('i') - s('f'), vac: L.length ? s('vac') / L.length : x.p.vac, vacMax: L.reduce((a, h) => Math.max(a, h.vac), 0), chg: L.length > 1 ? x.value / L[0].v - 1 : 0, acc: A, accNet: A.r - A.o - A.i - A.f, full: rentOf(G, x.p) }; };
  MM.reAudit = function (G) { const e = []; if (!G.P.re) return e; for (const p of G.P.re.props) { const v = valOf(G, p); if (!isFinite(v) || v < 0) e.push('부동산 평가액 오류'); if (p.debt < -1) e.push('부동산 대출 음수'); if (!(p.vac >= 0 && p.vac <= 1)) e.push('공실률 범위 오류'); } return e; };
  const w0 = MM.wealth; MM.wealth = function (P, M) { const w = w0(P, M); if (P.re && P.re.props.length) { const t = MM.reTotals({ P, M }); w.re = t.value - t.debt; w.life += w.re; w.total += w.re; } return w; };
  /* 달마다: 임대료 지수, 공실, 임대 수입·운영비·이자 정산, 대수선 */
  function month(G, out) { const { M, P } = G, S = P.re, y = M.macro.y, pi = clamp(M.macro.pi, 0, 8) / 100; for (const r of MM.RE_REGIONS) S.ri[r.k] *= 1 + (pi + r.g + 0.012 * y) / 12; let net = 0, rent = 0, opx = 0, int = 0, fix = 0;
    for (const p of S.props) { const t = T_(p.k), R = MM.rng(h32(M.seed, 'rev', p.id, M.day)), nm = `${RG(p.rg).ko} ${t.ko}`;
      if (t.one) { if (p.out > 0) { p.out--; p.vac = 1; if (!p.out) { p.vac = 0.02; out.push({ t: 'ok', k: 'life', m: `${nm}: 새 임차인이 들어왔습니다` }); } } else if (R.chance(0.012 * (1 + Math.max(0, -y) * t.cyc * 2))) { p.out = 4 + Math.floor(R.u() * 7); p.vac = 1; out.push({ t: 'bad', k: 'life', pause: 1, m: `${nm}: 임차인이 계약을 끝내고 나갔습니다 — 새 임차인을 구할 때까지 임대료가 끊깁니다 (예상 ${p.out}개월)` }); } }
      else { const tg = clamp(t.vac - t.cyc * 0.04 * y, 0.01, 0.9); p.vac = clamp(p.vac + (tg - p.vac) * 0.15 + (R.u() - 0.5) * 0.02, 0.005, 0.95); }
      const r = rentOf(G, p) / 12, a = r * (1 - p.vac), b = r * t.opx, c = intM(G, p); rent += a; opx += b; int += c; net += a - b - c;
      let fx = 0; if (M.day >= p.fix) { const f = rnd(valOf(G, p) * 0.025); fx = f; fix += f; net -= f; p.fix = M.day + 252 * 7; out.push({ t: 'warn', k: 'life', m: `${nm}: 대수선 — 설비 교체와 외벽 보수에 ${big(f)}원이 들었습니다` }); }
      /* 건물별 이력(UI RELEASE 2): 값 · 받은 임대료 · 운영비 · 이자 · 대수선 · 공실. 최근 60개월만 두고, 보유 기간 누계는 p.acc에 따로 쌓는다 */
      (p.hist || (p.hist = [])).push({ d: M.day, v: rnd(valOf(G, p)), r: rnd(a), o: rnd(b), i: rnd(c), f: fx, vac: Math.round(p.vac * 1000) / 1000 }); if (p.hist.length > 60) p.hist.shift();
      const A = p.acc || (p.acc = { r: 0, o: 0, i: 0, f: 0, m: 0 }); A.r += rnd(a); A.o += rnd(b); A.i += rnd(c); A.f += fx; A.m++; }
    net = rnd(net); if (net >= 0) MM.flow(P, M, net); else { const pay = Math.min(-net, Math.max(0, P.cash)); if (pay > 0) MM.flow(P, M, -pay); if (pay < -net) { P.arrears = (P.arrears || 0) + (-net - pay); out.push({ t: 'bad', k: 'life', pause: 1, m: `부동산 운영 적자 ${big(-net - pay)}원을 내지 못했습니다 — 미납금이 정리될 때까지 매수 주문을 낼 수 없습니다` }); } }
    S.led.push({ d: M.day, rent: rnd(rent), opx: rnd(opx), int: rnd(int), fix, net }); if (S.led.length > 36) S.led.shift(); }
  const adv0 = MM.advance; MM.advance = function (G) { const res = adv0(G), { M, P } = G, S = P.re; if (!S || M.day <= S.d0 || (M.day - S.d0) % 21 !== 0) return res; const out = []; month(G, out);
    if (out.length) { res.out.push(...out); P.alerts = P.alerts.concat(out.map(e => ({ d: M.day, t: e.t, m: e.m }))).slice(-40); if (out.some(e => e.pause)) res.pause = true; } return res; };
})(typeof window !== 'undefined' ? window : globalThis);
