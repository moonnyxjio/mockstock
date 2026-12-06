/* MARKET MASTERS — 개인 세제 II (PERSONAL TAX II, 8.6.38). js/ptax.js 뒤에 읽는다.
   ptax.js의 확장 자리(MM.PTAX.scans · hooks)와 내부 함수(MM._ptax)만 쓴다. 다른 엔진의 장부 · 난수를 바꾸지 않는다. 세제가 꺼진 게임에서는 아무 일도 하지 않는다.
   1. 과세 범위: 남의 회사 소수 지분(inv[].by === 'me')의 매각 · 인수 대금 · 청산 분배, 구 개인 자산(P.life) 매각, 다른 엔진이 알리는 소득(MM.taxIncome)
   2. 취득원가 대장 MM.taxBasis — 자산마다 원가 · 평가액 · 과세 바구니. 법인 ↔ 개인 자금 흐름 MM.taxFlows
   3. 상속 · 증여 연결 계약 MM.taxTransfer — 원가 승계 규칙과 기록만. 세금은 걷지 않는다(X.xfer.on = false). LEGACY 엔진이 켠다
   4. 납부 계획 MM.taxPlan — 낼 돈 · 현금 확보 상태 · 기한 · 세무 고문 의견 · 자금 마련 방법. 실행은 MM.taxPrepay(미리 내기) · MM.taxPreAuto(달마다 나눠 내기) · MM.taxRaise(매도 · 배당)
   5. 대사 엔진 발동(tax_bill · tax_due_soon · tax_short · tax_late): 문장은 넣지 않는다. 화자는 실제 비서실 직원(of:<id>)이고, 없으면 보내지 않는다
   세무 고문(비서실의 자산관리 · 법률 담당)이 있으면 의견이 자세해질 뿐, 세금은 한 푼도 줄지 않는다. */
(function (root) {
  'use strict';
  const MM = root.MM, X = MM.PTAX, I = MM._ptax, rnd = Math.round, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  if (!X || !I) return;
  const ok = (msg, x) => Object.assign({ ok: true, msg }, x || {}), no = msg => ({ ok: false, msg }), big = I.big, st = MM.taxState;
  const cashOf = G => Math.max(0, rnd(MM.availCash(G.P, G.M))), sid = (a, b) => String(a) === String(b);
  const safe = (f, d) => { try { const v = f(); return Number.isFinite(v) ? v : d; } catch (e) { return d; } };
  MM.PR_EV_KINDS.push('tax.prepay', 'tax.xfer', 'tax.raise');

  /* ═════════ 1. 소수 지분 ═════════ 남의 회사에 개인 명의로 가진 지분. 원가 회수 방식(ptax.js의 회사 지분과 같다).
     배당은 회사가 15.4%를 떼고 준 돈(paySide)이라 자본 회수에서 빼고 금융소득(원천징수 끝)으로만 적는다 — 같은 돈을 배당세와 양도세로 두 번 세지 않는다 */
  const stakeOf = c => (c.inv || []).find(v => v.by === 'me' && v.kind === 'stake');
  const stakeVal = (G, c, i) => safe(() => (c.listed ? i.sh * c.listed.last : (i.sh / c.shares) * MM.bizValue(G.P, G.M, c)), i.amt || 0);
  function minor(G, T, add, trades, init) { const P = G.P, d = G.M.day, E = T.eq, live = new Set();
    for (const c of I.cosOf(P)) { if (c.owner === 'me' || c.dead) continue; const i = stakeOf(c); if (!i) continue; const key = 'm' + c.id; let e = E[key]; live.add(key);
      if (!e) { const old = init || !(i.d >= d - 1); e = E[key] = old ? I.mkEq(c.name, i.amt || 0, i.got || 0, i.amt || 0) : I.mkEq(c.name, 0, 0, 0); e.m = 1; e.dv = c.divAll || 0; e.dn = 0; if (init) continue; }
      e.name = c.name; const dd = (c.divAll || 0) - (e.dv || 0); e.dv = c.divAll || 0;
      if (dd > 0) { const x = rnd((dd * i.sh) / c.shares), net = rnd(x * (1 - X.fin)); if (x > 0) { e.dn += net; add('fg', x); add('fw', x - net); } }
      I.eqDelta(T, e, i.amt || 0, (i.got || 0) - e.dn); I.eqGain(T, e, add); }
    for (const k in E) { const e = E[k]; if (!e.m || live.has(k)) continue; const c = I.cosOf(P).find(v => 'm' + v.id === k), i = c && stakeOf(c);
      if (c && !c.dead && c.owner === 'me') { const ce = E['c' + c.id], rem = Math.max(0, e.inv - e.rec); if (ce) ce.inv += rem; delete E[k]; continue; }   // 경영권 인수: 남은 원가를 회사 지분 원가로 잇는다 (deal.js take()는 인수 대금만 c.put에 적는다)
      if (i) I.eqDelta(T, e, i.amt || 0, (i.got || 0) - e.dn); const fin = e.rec - e.inv - e.hw; if (fin) add('eq', fin); delete E[k]; } }   // 회사가 팔렸거나 청산됨: 받은 돈까지 반영해 손익 확정
  X.scans.push(minor);

  const wrap = (k, f) => { const o = MM[k]; if (typeof o === 'function') MM[k] = function (G) { return f.call(this, o, G, arguments); }; };
  /* 소수 지분 매각: 받은 돈 − 남은 원가 = 양도손익. 손실도 인정한다 */
  wrap('maStakeSell', (o, G, a) => { const T = st(G); if (!T || !T.on || a[2] !== 'me') return o.apply(MM, a); I.observe(G);
    const c = I.cosOf(G.P).find(v => sid(v.id, a[1])), i = c && stakeOf(c), key = c ? 'm' + c.id : '', c0 = G.P.cash, amt0 = i ? i.amt || 0 : 0, r = o.apply(MM, a);
    if (i && r && r.ok) { const got = G.P.cash - c0, e = T.eq[key] || I.mkEq(c.name, amt0, 0, amt0); e.rec += got; const fin = rnd(e.rec - e.inv - e.hw); T.y.eq += fin; delete T.eq[key]; T.est = I.calc(T, T.y); r.tax = { gain: fin, basket: 'eq' }; } return r; });
  /* 구 개인 자산(LIFE 이전의 집 · 미술품 · 차): 생활용 자산 — 한 점의 차익이 1억(물가 연동)을 넘는 만큼만 기타소득. 손실은 공제하지 않는다 (LIFE 소장품과 같은 규칙) */
  wrap('sellLife', (o, G, a) => { const T = st(G), l = T && T.on && G.P.life && G.P.life[a[1]], paid = l ? l.price || 0 : 0, c0 = G.P.cash, r = o.apply(MM, a);
    if (l && r && r.ok) { const g = G.P.cash - c0 - paid, free = X.itemFree * T.cpi; if (g > free) { T.y.other += rnd(g - free); T.est = I.calc(T, T.y); } else if (g > 0) T.y.ex += rnd(g); } return r; });

  /* ═════════ 소득 알림 계약 ═════════ 기록(P.incomeLog)을 남기지 않는 엔진이 개인에게 돈을 준 뒤 부른다. 돈은 부르는 쪽이 이미 MM.flow로 줬어야 한다.
     근로소득은 여기서 8% × 난이도 배수를 원천징수한다(o.wh === false면 하지 않음). 같은 돈을 P.incomeLog에 근로소득 이름으로 또 적으면 안 된다 */
  MM.TAX_INCOME_CATS = { wage: '근로소득', biz: '사업소득', rent: '임대소득', other: '기타소득' };
  MM.taxIncome = function (G, cat, amt, o) { const T = st(G); amt = rnd(+amt); if (!T || !T.on || !MM.TAX_INCOME_CATS[cat] || !Number.isFinite(amt) || !amt) return false; o = o || {}; T.y[cat] += amt; let w = 0;
    if (cat === 'wage' && amt > 0 && o.wh !== false) { w = Math.min(rnd(amt * X.wageWh * T.k), cashOf(G)); if (w > 0) { MM.flow(G.P, G.M, -w); T.y.wh += w; T.wh += w; T.paid += w; I.led(T, G.M.day, 'wh', w, o.memo || MM.TAX_INCOME_CATS[cat]); } }
    T.est = I.calc(T, T.y); return { ok: true, cat, amt, wh: w }; };

  /* ═════════ 2. 취득원가 대장 ═════════ 읽기 전용. type: listed 상장 · re 투자 부동산 · home LIFE 주택 · item 소장품 · life 구 개인 자산 · company 회사 · brand 점포 · stake 소수 지분 · priv 비상장 투자 · sub 구 지주 자회사
     cost = 지금 팔 때 원가로 인정되는 금액(부대비용 · 시설 건설비 포함, 이미 회수한 자본은 뺀 값), basket = 팔 때 들어가는 바구니 */
  MM.taxBasis = function (G) { const T = (MM.taxSync && MM.taxSync(G)) || st(G), { M, P } = G, out = [], cpi = T ? T.cpi : 1;
    const row = (type, id, name, cost, value, o) => out.push(Object.assign({ type, id, name, cost: rnd(cost), value: rnd(value), gain: rnd(value - cost) }, o || {}));
    for (const s in P.pos) { const a = M.assets[s], p = P.pos[s]; if (a && p.qty > 0) row('listed', s, a.ko || s, p.cost, p.qty * a.last, { basket: 'fin', defer: T && T.defer[s] ? rnd(T.defer[s]) : 0 }); }
    for (const p of (P.re && P.re.props) || []) row('re', p.id, p.name || '투자 부동산', p.price * (1 + X.reCost), safe(() => MM.reValue(G, p), p.price), { basket: 're', acq: p.d, parts: { price: p.price, cost: rnd(p.price * X.reCost) } });
    const L = P.lx; if (L) { for (const p of L.props) { const fac = L.fac ? L.fac.slots.reduce((s, f) => s + (f.pid === p.id ? f.spent || 0 : 0), 0) : 0, lived = !!(L.home && L.home.pid === p.id), h = (MM.LX_HOMES || []).find(x => x.k === p.k);
        row('home', p.id, (h && h.ko) || '주택', p.price * (1 + X.homeCost) + fac, safe(() => MM.lxPropVal(G, p), p.price), { basket: lived ? 'exempt' : 're', lived, acq: p.d, parts: { price: p.price, cost: rnd(p.price * X.homeCost), fac } }); }
      for (const it of L.items) { const x = MM.lxItem ? MM.lxItem(it.sku) : null; row('item', it.id, x ? x.brand + ' ' + x.name : it.sku, it.paid || it.price, safe(() => MM.lxItemVal(G, it), it.price), { basket: 'other', free: rnd(X.itemFree * cpi), acq: it.d }); } }
    (P.life || []).forEach((l, i) => { const def = (MM.LIFE || []).find(x => x.k === l.k); row('life', i, (def && def.ko) || l.k, l.price || 0, safe(() => MM.lifeValue(M, l), l.price || 0), { basket: 'other', free: rnd(X.itemFree * cpi) }); });
    if (T) for (const k in T.eq) { const e = T.eq[k], id = k.slice(1); let v = 0, type = 'company';
        if (k[0] === 'c') { const c = I.cosOf(P).find(x => sid(x.id, id)); v = c ? safe(() => MM.bizMyValue(P, M, c), 0) : 0; }
        else if (k[0] === 'b') { type = 'brand'; const b = P.sb && P.sb.brands.find(x => sid(x.id, id)); v = b ? safe(() => MM.sbValue(G, b), 0) : 0; }
        else { type = 'stake'; const c = I.cosOf(P).find(x => sid(x.id, id)), i = c && stakeOf(c); v = i ? stakeVal(G, c, i) : 0; }
        row(type, id, e.name, Math.max(0, e.inv - e.rec), v, { basket: 'eq', inv: rnd(e.inv), rec: rnd(e.rec), taxed: rnd(e.hw) }); }
    for (const i of (P.priv && P.priv.inv) || []) row('priv', i.id, i.name || '비상장 투자', i.cost, i.stake * i.val, { basket: 'eq' });
    for (const s of (P.hold && P.hold.subs) || []) row('sub', s.id, s.name || '자회사', s.paid, safe(() => MM.subValue(s), s.paid), { basket: 'eq' });
    return out; };

  /* 법인 ↔ 개인 자금 흐름: 내가 직접 가진 회사마다. 출자 = 원가(세금 없음), 배당 = 금융소득(15.4% 원천징수로 끝), 보수 = 근로소득, 원가를 넘는 자본 회수 · 매각 = 양도소득. 회사 안의 이익은 법인세만 */
  MM.TAX_FLOW_RULES = [['출자 · 증자', '개인 → 법인', '세금 없음. 지분 원가가 늘어난다'], ['배당', '법인 → 개인', '금융소득 15.4% 원천징수로 끝. 지분 원가는 그대로'], ['경영 보수 · 성과급', '법인 → 개인', '근로소득. 8% 원천징수 뒤 연말 정산'], ['자본 회수 · 지분 매각 · 청산', '법인 → 개인', '넣은 돈을 넘는 만큼만 양도소득'], ['회사에 남긴 이익', '법인 안', '법인세만. 개인에게 넘어올 때 과세']];
  MM.taxFlows = function (G) { const T = (MM.taxSync && MM.taxSync(G)) || st(G), P = G.P, out = [];
    for (const c of I.cosOf(P)) { if (c.owner !== 'me' || c.dead || c.par) continue; const e = T && T.eq['c' + c.id]; out.push({ id: c.id, name: c.name, put: c.put || 0, got: c.got || 0, divGross: rnd((c.divPaid || 0)), divTax: rnd((c.divPaid || 0) * X.fin), basis: e ? Math.max(0, rnd(e.inv - e.rec)) : Math.max(0, (c.put || 0) - (c.got || 0)), taxed: e ? rnd(e.hw) : 0, tracked: !!e }); }
    return out; };

  /* ═════════ 3. 상속 · 증여 연결 계약 ═════════ LEGACY(가문 · 상속) 엔진이 재산을 옮길 때 부른다. 지금은 원가 승계 규칙을 답하고 기록만 한다 — 세금을 걷지 않는다(X.xfer.on).
     o: { kind: 'gift' | 'inherit', dir: 'out'(내가 줌) | 'in'(내가 받음), value: 시가, asset?: { type, id }(MM.taxBasis의 행), basis?: 준 사람의 원가(dir 'in'), who?: { key, name } }
     돌려주는 basis = 받은 사람이 나중에 팔 때 쓸 원가. 증여는 준 사람의 원가를 잇고(carryover), 상속은 시가로 다시 잡는다(stepup). quote = 표에 따른 참고 세액(걷지 않음) */
  X.xfer = { on: false, gift: [[5e8, 0.10], [30e8, 0.20], [Infinity, 0.30]], inherit: [[10e8, 0.10], [50e8, 0.20], [Infinity, 0.30]], free: { gift: 5e7, inherit: 10e8 }, basis: { gift: 'carryover', inherit: 'stepup' } };
  MM.taxTransfer = function (G, o) { o = o || {}; const T = st(G), V = X.xfer, value = rnd(+o.value); if (!V.basis[o.kind] || (o.dir !== 'in' && o.dir !== 'out') || !(value >= 0)) return no('상속 · 증여 계약: kind(gift · inherit) · dir(in · out) · value가 필요합니다.');
    let from = o.basis; if (o.asset && o.dir === 'out') { const b = MM.taxBasis(G).find(x => x.type === o.asset.type && sid(x.id, o.asset.id)); if (b) from = b.cost; } const rule = V.basis[o.kind], cpi = T ? T.cpi : 1, k = T ? T.k : 1;
    const basis = rule === 'stepup' || from == null ? value : rnd(from), quote = rnd(I.prog(Math.max(0, value - V.free[o.kind] * cpi), V[o.kind], cpi) * k), res = { ok: true, kind: o.kind, dir: o.dir, value, basis, rule, quote, levied: false, tax: 0 };
    if (T && T.on) { (T.xfer = T.xfer || []).push({ d: G.M.day, kind: o.kind, dir: o.dir, value, basis, asset: o.asset || null, who: o.who || null }); if (T.xfer.length > 60) T.xfer.shift(); MM.prEvent(G, 'tax.xfer', o.who || null, { kind: o.kind, dir: o.dir, value, basis, rule, quote }); } return res; };

  /* ═════════ 4. 납부 계획 ═════════ */
  const unpaidPen = T => T.bills.reduce((s, b) => s + (b.late ? Math.max(0, Math.min(rnd(Math.min(I.owed(b), b.amt) * X.lateM), rnd(b.amt * X.lateCap) - b.pen)) : 0), 0);
  /* 미리 내기(기납부): 올해 예상 세액 안에서 지금 낸다. 정산 때 그대로 빠지고, 더 냈으면 돌려받는다. 세금이 줄지는 않는다 — 한꺼번에 낼 돈을 나눌 뿐이다 */
  function prepay(G, T, amt, auto) { const fc = MM.taxForecast(G), room = fc ? Math.max(0, rnd(fc.yearEnd.due)) : 0; amt = Math.min(rnd(amt), room, auto ? I.spare(G) : cashOf(G)); if (!(amt >= 1e4)) return 0;
    MM.flow(G.P, G.M, -amt); T.y.wh += amt; T.y.pre = (T.y.pre || 0) + amt; T.paid += amt; T.preAll = (T.preAll || 0) + amt; I.led(T, G.M.day, 'pre', amt, auto ? '달마다 나눠 내기' : '미리 내기'); T.est = I.calc(T, T.y); MM.prEvent(G, 'tax.prepay', null, { amt, auto: auto ? 1 : 0 }); return amt; }
  MM.taxPrepay = function (G, amt) { const T = st(G); if (!T || !T.on) return no('개인 세제가 꺼져 있습니다.'); const fc = MM.taxForecast(G), room = fc ? Math.max(0, rnd(fc.yearEnd.due)) : 0; if (!(room >= 1e4)) return no('올해 예상 세액이 없습니다 — 미리 낼 것이 없습니다.');
    const x = prepay(G, T, amt == null ? room : +amt, false); if (!(x > 0)) return no('주문 가능 현금이 없습니다.'); return ok(`올해 세금 ${big(x)}원을 미리 냈습니다 — 정산 때 그만큼 빠집니다`, { paid: x }); };
  MM.taxPreAuto = function (G, v) { const T = st(G); if (!T) return no('개인 세제가 적용되지 않는 게임입니다.'); T.pre = v ? 1 : 0; return ok(v ? '달마다 그 달까지의 예상 세액을 나눠 냅니다 (석 달 치 생활비는 남깁니다). 정산 때 한꺼번에 낼 돈이 줄어듭니다 — 세금 총액은 같습니다' : '달마다 나눠 내기를 껐습니다 — 정산 뒤 한 번에 냅니다'); };
  X.hooks.month.push((G, T) => { if (!T.pre) return; const due = T.est ? Math.max(0, rnd(T.est.due)) : 0; if (due >= 1e4) prepay(G, T, due, true); });   // 지금까지 번 것에 대한 세액(이미 낸 것 제외)만 — 아직 벌지 않은 소득의 세금을 당겨 걷지 않는다

  /* 세무 고문 · 일정 담당: 실제 비서실 직원. 고문이 있다고 세금이 줄지 않는다 */
  const staffBy = (G, roles) => { const O = G.P.office, ss = O ? O.staff.filter(s => !s.leave) : []; for (const r of roles) { const s = ss.find(x => x.role === r); if (s) { let pid = null; try { pid = MM.hfId ? MM.hfId(G, 'of:' + s.id) || null : null; } catch (e) { pid = null; } return { src: 'office', key: 'of:' + s.id, name: s.name, role: s.role, pid }; } } return null; };   // pid = HUMAN FACTOR 공통 인물 ID
  MM.taxAdvisor = G => staffBy(G, ['wm', 'legal']);
  MM.taxKeeper = G => staffBy(G, ['sec', 'chief', 'wm', 'legal']);
  /* 자금 마련 방법: 실제로 실행할 수 있는 것만. cost = 그 돈을 만드는 데 더 드는 세금(올해 세액 계산에 그대로 넣어 본 값), net = 손에 들어오는 돈 */
  function sources(G, T) { const { M, P } = G, out = [], base = T.on && T.est ? T.est.total : 0, extra = ch => (T.on ? I.calc(T, Object.assign({}, T.y, ch)).total - base : 0);
    for (const s in P.pos) { const a = M.assets[s], p = P.pos[s]; if (!a || !a.active || !(p.qty > 0)) continue; const v = p.qty * a.last, g = v - p.cost, fee = v * 0.003, tax = rnd(extra({ fin: T.y.fin + g - fee })); out.push({ k: 'sell', sym: s, name: a.ko || s, value: rnd(v), gain: rnd(g), cost: tax, net: rnd(v - fee - Math.max(0, tax)), ratio: v > 0 ? tax / v : 0 }); }
    for (const c of I.cosOf(P)) { if (c.owner !== 'me' || c.dead || c.par) continue; const stake = safe(() => MM.bizStake(c), 0), cap = Math.max(0, rnd(Math.min(c.retained || 0, (c.cash || 0) * 0.5))), mine = rnd(cap * stake); if (!(mine >= 100e4)) continue; out.push({ k: 'div', id: c.id, name: c.name, total: cap, value: mine, gain: mine, cost: rnd(mine * X.fin), net: rnd(mine * (1 - X.fin)), ratio: X.fin, est: 1 }); }
    return out.sort((a, b) => a.ratio - b.ratio || b.net - a.net); }
  MM.taxPlan = function (G) { const T = (MM.taxSync && MM.taxSync(G)) || st(G); if (!T) return null; const { M, P } = G, d = M.day, f = MM.taxFunding(G), fc = T.on ? MM.taxForecast(G) : null, cash = f.cash, spare = I.spare(G), due = f.due, est = fc ? Math.max(0, rnd(fc.yearEnd.due)) : 0, now = T.on && T.est ? Math.max(0, rnd(T.est.due)) : 0;
    const gap = Math.max(0, due - cash), gapEst = Math.max(0, due + now - cash), status = T.late ? 'late' : due > 0 ? (gap > 0 ? 'short' : spare < due ? 'tight' : 'ok') : now > 0 ? (gapEst > 0 ? 'plan' : 'ok') : 'none';
    const src = sources(G, T), advisor = MM.taxAdvisor(G), keeper = MM.taxKeeper(G), need = gap || gapEst, adv = [], push = (k, sev, data) => adv.push({ k, sev, data: data || {} });
    let left = need; const pick = []; for (const s of src) { if (left <= 0) break; if (s.net <= 0) continue; const use = Math.min(s.net, left); pick.push({ k: s.k, sym: s.sym, id: s.id, name: s.name, raise: rnd(use), cost: rnd(s.cost * use / s.net) }); left -= use; }
    if (T.late) push('late', 'bad', { unpaid: due, penNext: unpaidPen(T), n: T.lateN || 0 });
    if (status === 'short') push('short', 'bad', { gap, in: f.nextIn, pick, uncovered: Math.max(0, rnd(left)) });
    if (status === 'tight') push('tight', 'warn', { due, spare, in: f.nextIn });
    if (status === 'plan') push('plan', 'warn', { gap: gapEst, in: fc.left + X.DUE, pick: advisor ? pick : [], uncovered: Math.max(0, rnd(left)) });
    if (fc && fc.left <= X.DUE && now > 0) push('settleSoon', 'info', { left: fc.left, due: now });
    if (advisor && T.on) {   // 고문이 있을 때만: 숫자를 붙인 검토. 실행은 플레이어가 한다
      if (!T.pre && est >= 1e8 * T.cpi && cash >= est * 1.5) push('prepay', 'info', { est, now });
      const sl = src.find(s => s.k === 'sell' && s.net > 0), dv = src.find(s => s.k === 'div'); if (need > 0 && sl && dv) push('divVsSell', 'info', { sell: { name: sl.name, ratio: sl.ratio }, div: { name: dv.name, ratio: dv.ratio }, better: sl.ratio <= dv.ratio ? 'sell' : 'div' });
      const direct = I.cosOf(P).filter(c => c.owner === 'me' && !c.dead && !c.par), nw = safe(() => MM.wealth(P, M).total, 0), fw = T.hist.length ? T.hist[T.hist.length - 1].Y.fw : T.y.fw; if (nw >= 1e12 && direct.length >= 2 && !direct.some(c => c.kind === 'hold')) push('structure', 'info', { nw, direct: direct.length, divTax: rnd(fw) });
      const n = MM.taxStrategies(G).filter(s => s.save > 0); if (n.length) push('strategies', 'info', { n: n.length, save: n.reduce((s, x) => s + x.save, 0) }); }
    return { on: !!T.on, status, due, now, est, nextDue: f.nextDue, nextIn: f.nextIn, settleIn: fc ? fc.left : null, dueByIn: fc ? fc.left + X.DUE : null, dueBy: fc ? d + fc.left + X.DUE : null, cash, spare, liquid: f.liquid, gap, gapEst, auto: !!T.auto, pre: !!T.pre, prepaid: T.y.pre || 0, lateN: T.lateN || 0, sources: src.slice(0, 12), pick, advice: adv, advisor, keeper, depth: advisor ? 'full' : 'basic' }; };
  /* 자금 마련 실행: 기존 엔진의 주문 · 배당 기능을 그대로 부른다(검증 · 이사회 · 한도는 그 엔진이 한다). o: { sym, amt }(손에 쥘 금액 기준, 없으면 전량) · { id, amt }(배당 총액) */
  MM.taxRaise = function (G, k, o) { const T = st(G); o = o || {}; if (!T) return no('개인 세제가 적용되지 않는 게임입니다.'); const { M, P } = G; let r;
    if (k === 'sell') { const a = M.assets[o.sym], p = P.pos[o.sym]; if (!a || !p || !(p.qty > 0)) return no('가진 종목이 아닙니다.'); const qty = o.amt > 0 ? Math.min(p.qty, Math.ceil(o.amt / a.last)) : p.qty; r = MM.placeOrder(P, M, { sym: o.sym, side: 'sell', type: 'market', qty }); }
    else if (k === 'div') { const c = I.cosOf(P).find(v => sid(v.id, o.id)); if (!c || c.owner !== 'me') return no('내 회사가 아닙니다.'); r = MM.bizDividend(G, c.id, rnd(+o.amt)); }
    else return no('알 수 없는 방법입니다.');
    if (r && r.ok) MM.prEvent(G, 'tax.raise', null, { k, sym: o.sym || null, id: o.id || null, amt: rnd(+o.amt || 0) }); return r; };

  /* ═════════ 5. 대사 엔진 발동 ═════════ 실제로 일어난 일만, 실제 직원이 있을 때만 보낸다. 원고가 없으면 아무 일도 없다 */
  const say = (G, on, inst, vars) => { const w = MM.prTalk && MM.taxKeeper(G); if (w) MM.prTalk(G, on, inst, vars, w, on === 'tax_late' || on === 'tax_short' ? 2 : 1); };   // 발동 등록과 보내기는 js/pr-talk.js (대사 엔진 뒤에 읽는다)
  X.hooks.settle.push((G, T) => { const b = T.bills[T.bills.length - 1]; if (b && b.due - G.M.day === X.DUE) say(G, 'tax_bill', 'bill:' + b.id, { amt: big(b.amt), days: String(X.DUE) }); });
  X.hooks.day.push((G, T) => { const d = G.M.day; for (const b of T.bills) { const o = I.owed(b), n = b.due - d; if (!(o > 0) || b.late) continue; if (n === 10) say(G, 'tax_due_soon', 'soon:' + b.id, { amt: big(o), days: '10' }); if (n === 21 && o > cashOf(G)) say(G, 'tax_short', 'short:' + b.id, { gap: big(o - cashOf(G)), days: '21' }); } });
  X.hooks.late.push((G, T, b, left) => say(G, 'tax_late', 'late:' + b.id, { left: big(left), pen: (X.late0 * 100).toFixed(0) + '%' }));

  /* ═════════ 감사 ═════════ 기존 MM.taxAudit에 더한다 */
  const a0 = MM.taxAudit; MM.taxAudit = function (G) { const e = a0(G), T = st(G); if (!T) return e;
    if ((T.y.pre || 0) > T.y.wh + 1) e.push('미리 낸 세금이 기납부 합계보다 큼'); if ((T.preAll || 0) > T.paid + 1) e.push('미리 낸 세금 누계 오류');
    for (const k in T.eq) { const x = T.eq[k]; if (x.m && !(x.dn >= 0)) e.push('소수 지분 배당 누계 오류 ' + x.name); }
    for (const x of T.xfer || []) if (!(x.value >= 0) || !(x.basis >= 0)) e.push('상속 · 증여 기록 값 오류'); return e; };
})(typeof window !== 'undefined' ? window : globalThis);
