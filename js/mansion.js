/* MARKET MASTERS — THE INNER CIRCLE 5단계: 저택 시설 슬롯 P.lx.fac
   자가로 가진 집(LIFE의 L.props)에 시설을 짓는다. 집 등급마다 슬롯 수가 다르다.
   시설은 건설비(즉시 · 소비), 관리 인력, 월 유지비, 수용량, 실제 효과, 만족도를 가진다. 되팔 수 없는 소비다(집값에 더하지 않는다).
   월 유지비는 LIFE 가계부의 유지비(keep)에 들어가 LIFE 월 결산이 실제로 낸다 (life.js의 훅 두 줄: budget · sat).
   집사(비서실 butler)가 시설을 맡으면 유지비가 줄고 시설 상태가 유지된다. 맡는 사람이 없으면 상태가 떨어지고 효과가 줄어든다.
   데이터 구조는 docs/MANSION_FAC.md — UI RELEASE 2의 저택 배치도도 이 구조를 그대로 읽는다. */
(function (root) {
  'use strict';
  const MM = root.MM, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), rnd = Math.round, MON = 21;
  const ok = (msg, x) => Object.assign({ ok: true, msg }, x || {}), no = msg => ({ ok: false, msg });
  const big = v => { const a = Math.abs(v), s = v < 0 ? '-' : ''; return a >= 1e12 ? s + (a / 1e12).toFixed(2) + '조' : a >= 1e8 ? s + (a / 1e8).toFixed(a >= 1e10 ? 0 : 1) + '억' : s + rnd(a / 1e4).toLocaleString('ko-KR') + '만'; };

  /* 집 등급별 시설 슬롯 (LIFE의 MM.LX_HOMES 키) */
  MM.FAC_SLOTS = { town: 1, villa: 2, pent: 2, mansion: 6, abroad: 6, castle: 9, island: 12 };
  /* 시설 종류. cost 건설비(1단계) · up 월 유지비(관리 인력 급여 포함) · staff 관리 인력 · days 공사 기간 · sat 만족도(사는 집일 때) · cats·cap 전시 수용량(단계마다 ×단계) · save 전시품 보험·관리비 절감률
     fx: 실제 효과 — ap(분석 포인트/월) · xp(경험치/월) · scout(인재 스카우트 1회 조사 인원 +) · staff(비서실 직원 만족 +, 이직 제안 확률 ×0.5, 수용 인원) */
  MM.FAC_TYPES = {
    library: { ko: '개인 도서관', cost: 8e8, up: 600e4, staff: 1, days: 42, sat: 2, cats: ['book'], cap: 20, fx: { ap: 1 }, d: '희귀 도서를 전시하고, 매달 분석 포인트를 준다' },
    lab: { ko: '개인 연구실', cost: 25e8, up: 2500e4, staff: 2, days: 63, sat: 1, fx: { xp: 6 }, d: '혼자 공부하고 실험하는 방. 매달 경험치를 준다 (레벨이 높을수록 적게)' },
    gallery: { ko: '미술관', cost: 40e8, up: 3000e4, staff: 3, days: 84, sat: 3, cats: ['art'], cap: 12, save: 0.5, d: '미술품을 전시한다. 전시한 작품의 보험·관리비가 절반' },
    vault: { ko: '보석·시계 보관실', cost: 6e8, up: 300e4, staff: 1, days: 21, sat: 1, cats: ['watch', 'jewel'], cap: 20, save: 0.5, d: '시계와 주얼리를 보관한다. 보관한 물건의 보험·관리비가 절반' },
    garage: { ko: '차량 컬렉션 시설', cost: 12e8, up: 800e4, staff: 1, days: 42, sat: 1, cats: ['car', 'super'], cap: 6, save: 0.4, d: '차를 모아 둔다. 넣어 둔 차의 관리비 40% 절감' },
    hall: { ko: '연회장', cost: 30e8, up: 2000e4, staff: 4, days: 84, sat: 2, fx: { scout: 1 }, d: '사람을 불러 모은다. 인재 스카우트가 한 번에 더 많이 조사한다' },
    garden: { ko: '정원', cost: 5e8, up: 400e4, staff: 2, days: 42, sat: 3, d: '걷고 생각하는 곳. 만족도가 오른다' },
    theater: { ko: '개인 극장', cost: 20e8, up: 1200e4, staff: 2, days: 63, sat: 3, d: '혼자 또는 가족과 영화를 본다. 만족도가 오른다 (VIP 초청 상영은 VIP 시스템 이후)' },
    pool: { ko: '실내외 수영장', cost: 10e8, up: 700e4, staff: 1, days: 42, sat: 2, d: '물에 들어가 머리를 식힌다. 만족도가 오른다' },
    secfac: { ko: '경호시설', cost: 25e8, up: 1500e4, staff: 2, days: 63, sat: 0, d: '경비실 · 출입 통제 · 감시 설비. 위협 엔진의 시설 보안(무단 침입 · 시설 사고 · 도난)과 자산 보안에 반영된다 — 위험을 줄이지만 없애지는 못한다' },
    guest: { ko: '게스트하우스', cost: 15e8, up: 900e4, staff: 1, days: 63, sat: 1, fx: { staff: 6 }, d: '수행원 숙소. 묵는 비서실 직원의 만족도가 오르고 이직 제안이 줄어든다' }
  };
  MM.FAC_SOON = [['개인 체육시설', '건강 시스템 (HEALTH ENGINE)'], ['영빈관', 'VIP·의전 (APPOINTMENTS & VIP ACCESS)'], ['격납고 · 헬리패드', '이동 시스템 (MOBILITY ENGINE)']];
  const MAXLV = 3, BUTLER_CAP = 6, mult = lv => 1 + 0.6 * (lv - 1);

  const st = G => { const L = G.P.lx; if (!L) return null; if (!L.fac) L.fac = { v: 1, seq: 0, slots: [], led: [], paid: 0, mon: -1 }; return L.fac; };
  MM.facState = st;
  const HOME = k => MM.LX_HOMES.find(h => h.k === k);
  const cpi = G => (G.P.lx && G.P.lx.cpi) || 1;
  const live = (G, f) => { const L = G.P.lx; return L.home && L.home.pid === f.pid; };
  const log = (G, m, amt) => { const F = st(G); F.led.push({ d: G.M.day, m, amt: rnd(amt || 0) }); if (F.led.length > 80) F.led.shift(); };

  /* 잔존가치 (8.6.16): 지은 시설은 집값에 일부 남는다 — 쓴 돈 × 35% × 상태 × 경과 감가(해마다 5%, 최저 20%). 공사 중이면 들어간 돈 × 35%.
     LIFE의 집 평가액(propVal)에 더해져 순자산 · 담보 한도 · 매각가에 함께 반영된다. 시설이 없는 집은 0이라 결과가 바뀌지 않는다. 상태를 만들지 않고 읽기만 한다. */
  MM.FAC_RESID = { keep: 0.35, perYr: 0.05, floor: 0.2 };
  MM.facResid = function (G, pid) { const F = G.P.lx && G.P.lx.fac; if (!F || !F.slots.length) return 0; const R = MM.FAC_RESID; let v = 0;
    for (const f of F.slots) { if (f.pid !== pid) continue; const age = f.done != null && f.st === 'ok' ? Math.max(0, (G.M.day - f.done) / 252) : 0; v += (f.spent || 0) * R.keep * (f.st === 'ok' ? (f.cond || 100) / 100 : 1) * Math.max(R.floor, 1 - R.perYr * age); }
    return rnd(v); };

  /* 7차: 장소 인터페이스 — 여가 활동 · NPC 초청(APPOINTMENTS & VIP ACCESS 담당 세션)이 시설을 장소로 쓸 때 읽는다. 상태를 바꾸지 않는다.
     쓰임새(uses)는 제안이다: 일정 엔진이 PLACE_FIT로 고른다. 수용 인원 = 기본 × 단계, 상태 60 미만이면 「손님을 들이기 어려움」 */
  MM.FAC_USES = { secfac: { uses: [], cap: 0 }, theater: { uses: ['screening', 'party'], cap: 20 }, pool: { uses: ['leisure', 'party'], cap: 12 }, hall: { uses: ['banquet', 'party', 'meeting'], cap: 80 }, gallery: { uses: ['exhibit', 'meal', 'tour'], cap: 30 }, garden: { uses: ['party', 'walk', 'meal'], cap: 50 }, guest: { uses: ['stay'], cap: 6 }, library: { uses: ['meeting', 'talent'], cap: 8 }, lab: { uses: ['talent', 'research'], cap: 6 }, vault: { uses: [], cap: 0 }, garage: { uses: ['tour'], cap: 10 } };
  MM.facVenues = function (G, use) { const L = G.P.lx, F = L && L.fac; if (!F) return []; const H = MM.facHomes(G), out = [];
    for (const f of F.slots) { if (f.st !== 'ok' && !(f.lv > 1 && f.to)) continue; const U = MM.FAC_USES[f.k] || { uses: [], cap: 0 }; if (use && !U.uses.includes(use)) continue; const h = H.find(x => x.p.id === f.pid);
      out.push({ id: f.id, k: f.k, ko: MM.FAC_TYPES[f.k].ko, pid: f.pid, home: h ? h.H.ko : '', live: !!(L.home && L.home.pid === f.pid), lv: lvOf(f), cond: f.cond, uses: U.uses.slice(), cap: U.cap * Math.max(1, lvOf(f)), ready: f.cond >= 60 }); }
    return out; };

  /* 8차: 경호시설 → 위협 엔진(MM.riskGuard 'facility'). 가장 좋은 경호시설 하나만 센다(여러 채에 지어도 겹치지 않음): 시설 보안 = 0.3 × 단계 × 상태, 자산 보안 = 0.2 × 단계 × 상태. 경호원이 있으면 시설 보안 +0.1 */
  MM.facSecSync = function (G) { if (!MM.riskGuard) return null; const F = G.P.lx && G.P.lx.fac; const best = F ? F.slots.filter(f => f.k === 'secfac' && f.st === 'ok').map(f => lvOf(f) * (f.cond || 100) / 100).sort((a, b) => b - a)[0] : 0;
    if (!best) { if (G.P.risk && G.P.risk.ext && G.P.risk.ext.facility) MM.riskGuard(G, 'facility', null); return null; } const guards = G.P.office && G.P.office.staff.some(s => s.role === 'guard' && !s.leave), lv = { fac: Math.min(0.85, 0.3 * best + (guards ? 0.1 : 0)), asset: Math.min(0.6, 0.2 * best) }; MM.riskGuard(G, 'facility', lv); return lv; };

  /* 집별 슬롯 현황 */
  MM.facHomes = function (G) { const L = G.P.lx; if (!L) return []; const F = st(G); return L.props.map(p => { const H = HOME(p.k), n = MM.FAC_SLOTS[p.k] || 0; return { p, H, n, used: F.slots.filter(f => f.pid === p.id), live: L.home && L.home.pid === p.id }; }).filter(x => x.n > 0); };
  MM.facCost = (G, k, lv) => rnd(MM.FAC_TYPES[k].cost * (lv > 1 ? 1.5 * (lv - 1) : 1) * cpi(G) / 1e6) * 1e6;
  MM.facBuild = function (G, pid, k) { const { M, P } = G, L = P.lx; if (!L) return no('LIFE를 먼저 시작하세요.'); const F = st(G), T = MM.FAC_TYPES[k], p = L.props.find(x => x.id === +pid); if (!T) return no('없는 시설입니다.'); if (!p) return no('내가 가진 집에만 지을 수 있습니다.');
    const n = MM.FAC_SLOTS[p.k] || 0, used = F.slots.filter(f => f.pid === p.id); if (!n) return no(`${HOME(p.k).ko}에는 시설을 지을 자리가 없습니다 — 타운하우스 이상`); if (used.length >= n) return no(`슬롯 ${n}개를 다 썼습니다`); if (used.some(f => f.k === k)) return no('같은 집에 같은 시설은 하나만 지을 수 있습니다.');
    const c = MM.facCost(G, k, 1); if (MM.availCash(P, M) < c) return no(`건설비 ${big(c)}원이 필요합니다.`); MM.flow(P, M, -c); F.paid += c; F.seq++;
    F.slots.push({ id: F.seq, pid: p.id, k, lv: 1, st: 'build', d0: M.day, done: M.day + T.days, cond: 100, spent: c }); log(G, `${HOME(p.k).ko} · ${T.ko} 착공`, c); return ok(`${T.ko} 공사를 시작했습니다 — ${big(c)}원, ${T.days}거래일`); };
  MM.facUpgrade = function (G, id) { const { M, P } = G, F = st(G), f = F && F.slots.find(x => x.id === +id); if (!f) return no('시설을 찾을 수 없습니다.'); if (f.st !== 'ok') return no('공사 중입니다.'); if (f.lv >= MAXLV) return no(`최고 단계(${MAXLV})입니다.`);
    const T = MM.FAC_TYPES[f.k], c = MM.facCost(G, f.k, f.lv + 1); if (MM.availCash(P, M) < c) return no(`확장비 ${big(c)}원이 필요합니다.`); MM.flow(P, M, -c); F.paid += c; f.spent += c; f.st = 'build'; f.to = f.lv + 1; f.d0 = M.day; f.done = M.day + rnd(T.days * 0.7); log(G, `${T.ko} ${f.lv + 1}단계 확장 착공`, c); return ok(`${T.ko} ${f.lv + 1}단계 확장 — ${big(c)}원`); };
  MM.facRepair = function (G, id) { const { M, P } = G, F = st(G), f = F && F.slots.find(x => x.id === +id); if (!f || f.st !== 'ok') return no('보수할 수 없습니다.'); if (f.cond >= 100) return no('상태가 이미 100입니다.'); const c = rnd(MM.facCost(G, f.k, 1) * (100 - f.cond) / 100 * 0.2 / 1e5) * 1e5;
    if (MM.availCash(P, M) < c) return no(`보수비 ${big(c)}원이 필요합니다.`); MM.flow(P, M, -c); F.paid += c; f.spent += c; f.cond = 100; log(G, `${MM.FAC_TYPES[f.k].ko} 보수`, c); return ok(`${MM.FAC_TYPES[f.k].ko} 보수 완료 — ${big(c)}원`); };
  MM.facDemolish = function (G, id) { const F = st(G), f = F && F.slots.find(x => x.id === +id); if (!f) return no('시설을 찾을 수 없습니다.'); F.slots = F.slots.filter(x => x !== f); F.gone = (F.gone || 0) + f.spent; log(G, `${MM.FAC_TYPES[f.k].ko} 철거 (건설비는 돌려받지 못함)`); return ok(`${MM.FAC_TYPES[f.k].ko}을(를) 철거했습니다`); };

  /* 집사 배정: 집사 한 명이 시설 6곳까지. 시설 id 순서로 맡는다 */
  function butlers(G) { const O = G.P.office; return O ? O.staff.filter(s => s.role === 'butler' && !s.leave) : []; }
  function coverage(G) { const F = st(G), map = new Map(), bs = butlers(G); let i = 0; for (const f of F.slots.filter(x => x.st === 'ok' || x.lv > 1 || x.to)) { const b = bs[Math.floor(i / BUTLER_CAP)]; if (b) map.set(f.id, b); i++; } return map; }
  const bRate = b => (0.04 + 0.08 * b.sk / 100) * (b.trait === 'MASTER_BUTLER' ? 2 : 1);
  const lvOf = f => f.st === 'ok' ? f.lv : f.lv - (f.to ? 0 : 1);   // 첫 공사 중에는 0단계, 확장 공사 중에는 기존 단계로 돌아간다
  /* 전시: 시설 종류별로 해당 분야 물건을 비싼 순으로 수용량만큼 */
  MM.facShow = function (G, f) { const T = MM.FAC_TYPES[f.k]; if (!T.cats || !G.P.lx) return []; const SK = new Map((MM.LX_ITEMS || []).map(x => [x.sku, x])); return G.P.lx.items.filter(it => SK.has(it.sku) && T.cats.includes(SK.get(it.sku).cat)).sort((a, b) => b.price - a.price).slice(0, T.cap * Math.max(1, lvOf(f))).map(it => ({ it, x: SK.get(it.sku) })); };

  /* LIFE 가계부 훅: 월 유지비(up)와 전시품 관리비 절감(save). life.js budget()이 keep에 up − save를 더한다 */
  MM.facKeep = function (G) { const L = G.P.lx; if (!L || !L.fac || !L.fac.slots.length) return { up: 0, save: 0, base: 0, butler: 0 }; const F = L.fac, cov = coverage(G), c = cpi(G); let up = 0, save = 0, base = 0, bsave = 0, seen = new Set();
    for (const f of F.slots) { const T = MM.FAC_TYPES[f.k], lv = lvOf(f); if (lv < 1) continue; const u = T.up * mult(lv) * c, b = cov.get(f.id), cut = b ? u * bRate(b) : 0; base += u; up += u - cut; bsave += cut;
      if (T.save) for (const { it, x } of MM.facShow(G, f)) { if (seen.has(it)) continue; seen.add(it); const C = MM.LX_CATS[x.cat]; if (C && C.up) save += it.price * C.up / 12 * T.save * f.cond / 100; } }
    return { up: rnd(up), save: rnd(save), base: rnd(base), butler: rnd(bsave) }; };
  /* LIFE 만족도 훅: 사는 집의 시설만. 최대 +10 */
  MM.facSat = function (G) { const L = G.P.lx; if (!L || !L.fac) return 0; let s = 0; for (const f of L.fac.slots) { const lv = lvOf(f); if (lv >= 1 && live(G, f)) s += MM.FAC_TYPES[f.k].sat * (1 + 0.5 * (lv - 1)) * f.cond / 100; } return Math.min(10, rnd(s)); };
  /* 비서실이 읽는 효과 */
  MM.facFx = function (G, key) { const L = G.P.lx; if (!L || !L.fac) return 0; let v = 0; for (const f of L.fac.slots) { const T = MM.FAC_TYPES[f.k], lv = lvOf(f); if (lv >= 1 && T.fx && T.fx[key]) v += T.fx[key] * (key === 'scout' ? (lv >= 3 ? 2 : 1) : key === 'staff' ? lv : lv) * (key === 'scout' || key === 'staff' ? 1 : f.cond / 100); } return key === 'scout' || key === 'staff' ? Math.floor(v) : rnd(v); };

  MM.facView = function (G) { const F = st(G); if (!F) return null; const k = MM.facKeep(G), cov = coverage(G); return { F, homes: MM.facHomes(G), keep: k, sat: MM.facSat(G), cov, bs: butlers(G), ap: MM.facFx(G, 'ap'), xp: MM.facFx(G, 'xp'), scout: MM.facFx(G, 'scout'), staff: MM.facFx(G, 'staff') }; };
  MM.facAudit = function (G) { const L = G.P.lx, e = []; if (!L || !L.fac) return e; const ids = new Set(), pids = new Set(L.props.map(p => p.id)); for (const f of L.fac.slots) { if (ids.has(f.id)) e.push('시설 ID 중복 ' + f.id); ids.add(f.id); if (!MM.FAC_TYPES[f.k]) e.push('없는 시설 종류 ' + f.k); if (!pids.has(f.pid)) e.push('팔린 집에 남은 시설 ' + f.id); if (!(f.cond >= 0 && f.cond <= 100)) e.push('시설 상태 범위 ' + f.id); if (f.lv < 1 || f.lv > MAXLV) e.push('시설 단계 범위 ' + f.id); }
    for (const p of L.props) { const n = MM.FAC_SLOTS[p.k] || 0, u = L.fac.slots.filter(f => f.pid === p.id).length; if (u > n) e.push(`슬롯 초과 ${p.id}: ${u}/${n}`); } const sum = L.fac.slots.reduce((s, f) => s + f.spent, 0) + (L.fac.gone || 0); if (Math.abs(sum - L.fac.paid) > L.fac.slots.length + 2) e.push(`시설 지출 합계 불일치 ${sum} ≠ ${L.fac.paid}`); return e; };

  /* 매일: 공사 완료 · 팔린 집의 시설 정리. 매달: 상태 변화 · 분석 포인트 · 경험치 */
  const adv0 = MM.advance; MM.advance = function (G) { const res = adv0(G), { M, P } = G, L = P.lx; if (!L || !L.fac || !L.fac.slots.length) { if (P.risk && P.risk.ext && P.risk.ext.facility && MM.riskGuard) MM.riskGuard(G, 'facility', null); return res; } const F = L.fac, out = [], pids = new Set(L.props.map(p => p.id));
    for (const f of F.slots.slice()) { if (!pids.has(f.pid)) { F.slots = F.slots.filter(x => x !== f); F.gone = (F.gone || 0) + f.spent; log(G, `집을 팔아 ${MM.FAC_TYPES[f.k].ko}도 넘어감`); out.push({ t: 'warn', k: 'life', m: `집을 팔면서 ${MM.FAC_TYPES[f.k].ko}도 함께 넘어갔습니다 — 시설 건설비는 집값에 들어가지 않습니다` }); continue; }
      if (f.st === 'build' && M.day >= f.done) { if (f.to) { f.lv = f.to; delete f.to; } f.st = 'ok'; if (f.k === 'secfac') F.secDirty = 1; out.push({ t: 'ok', k: 'life', m: `${MM.FAC_TYPES[f.k].ko} ${f.lv > 1 ? f.lv + '단계 확장' : '완공'}` }); log(G, `${MM.FAC_TYPES[f.k].ko} ${f.lv}단계 완공`); } }
    const m = Math.floor((M.day - L.d0) / MON); if (m !== F.mon && (M.day - L.d0) % MON === 0) { F.mon = m; const cov = coverage(G);
      for (const f of F.slots) if (f.st === 'ok') f.cond = clamp(f.cond + (cov.has(f.id) ? 5 : -3), 40, 100);
      if (F.slots.some(f => f.k === 'secfac') || (P.risk && P.risk.ext && P.risk.ext.facility)) MM.facSecSync(G);
      const ap = MM.facFx(G, 'ap'); if (ap > 0) P.ap = Math.min(MM.apWeekly(P) * 3, P.ap + ap); const xp = rnd(MM.facFx(G, 'xp') * Math.max(0.3, 1 - P.lv / 25)); if (xp > 0 && MM.addXP) MM.addXP(G, xp, '개인 연구실', out); }   /* 8.6.2 밸런스: 15 → 6/단계, 레벨이 오를수록 감소 — 10년 방치 플레이에서 레벨 6 → 12가 되던 것을 줄였다 (t173) */
    if (F.secDirty) { delete F.secDirty; MM.facSecSync(G); }
    if (out.length) res.out.push(...out); return res; };
})(typeof window !== 'undefined' ? window : globalThis);
