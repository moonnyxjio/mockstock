/* MARKET MASTERS — 지배구조 계층: 주주총회(대표 재신임) · 이사회 승인 · 경영 계약
   소유(지분)와 경영(직책)을 나눈다. 지분이 과반이 아니면 다른 주주의 평가가 자리를 좌우하고, 지분을 다 팔아도 계약이 있으면 계약 범위 안에서 경영한다.
   주주 만족도는 주가(시장 대비) · 순이익 · 배당 정책 · 재무 상태 같은 실제 값으로만 계산한다. */
(function (root) {
  'use strict';
  const MM = root.MM, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), rnd = Math.round, KO = 'ko-KR', no = msg => ({ ok: false, msg });
  const cos = P => MM.ensureBiz(P).cos, coOf = (G, id) => cos(G.P).find(c => c.id === +id), W_ = P => MM.world(P), ttm = (c, k, n) => c.fin.slice(-(n || 12)).reduce((s, f) => s + (f[k] || 0), 0);
  const big = v => { const a = Math.abs(v), s = v < 0 ? '-' : ''; return a >= 1e12 ? s + (a / 1e12).toFixed(2) + '조' : a >= 1e8 ? s + (a / 1e8).toFixed(a >= 1e10 ? 0 : 1) + '억' : s + rnd(a / 1e4).toLocaleString(KO) + '만'; }, pc = v => (v * 100).toFixed(1) + '%';
  const log = (c, d, t, m) => { c.log.push({ d, t, m }); if (c.log.length > 60) c.log.shift(); }, alert_ = (G, t, m) => { G.P.alerts = G.P.alerts.concat([{ d: G.M.day, t, m }]).slice(-40); };
  const news = (G, c, head, body, sev) => { const W = W_(G.P); W.cn = W.cn || []; W.cseq = (W.cseq || 0) + 1; W.cn.push({ id: 1e9 + W.cseq, d: G.M.day, type: 'corp', ct: 'gov', sev: sev || 2, head, body: body || '', syms: c.listed ? [c.tick] : [], cid: c.id, owner: c.owner }); if (W.cn.length > 300) W.cn.shift(); };
  MM.GOV_SEATS = 7; MM.GOV_YRS = 3; MM.GOV_BONUS = 0.03; MM.GOV_PASS = 0.5;

  /* ═════════ 주주 만족도 ═════════ 0.5가 보통. 주가가 시장보다 10%p 앞서면 +0.08, 흑자 +0.08(적자 −0.15), 배당 정책 +0.05, 재무 악화 −0.1 */
  MM.govSat = function (G, c) { const M = G.M, dy = (W_(G.P).dyn || {})[c.tick], ix = M.idx.ALL.c, n = dy ? dy.c.length : 0, back = Math.min(252, n - 1);
    const ret = back > 0 ? dy.c[n - 1] / dy.c[n - 1 - back] - 1 : 0, mkt = back > 0 && ix.length > back ? ix[ix.length - 1] / ix[ix.length - 1 - back] - 1 : 0, ni = ttm(c, 'ni', 12), h = MM.coHealth(c).k, div = !!(c.dpol && c.dpol.on !== false);
    return { sat: clamp(0.5 + 0.8 * (ret - mkt) + (ni > 0 ? 0.08 : -0.15) + (div ? 0.05 : 0) - (h >= 3 ? 0.1 : 0), 0.05, 0.95), ret, mkt, ni, h, div, days: back }; };
  /* 이사회 7석: 의결권 50% 이상 5석 · 35% 이상 4석(과반) · 20% 이상 3석 · 그 아래 2석. 나머지는 사외이사 */
  MM.govSeats = function (G, c) { const f = MM.exVotes(G, c) / c.shares; return { f, mine: f >= 0.5 ? 5 : f >= 0.35 ? 4 : f >= 0.2 ? 3 : 2, all: MM.GOV_SEATS }; };
  const gs = (G, c) => { const L = c.listed; if (!c.gov) c.gov = { next: L.d + 252 * Math.ceil((G.M.day - L.d + 1) / 252), hist: [] }; return c.gov; };
  const can = (G, c) => c && c.listed && !c.dead && c.owner === 'me' && !c.ctr;
  MM.govView = function (G, id) { const c = coOf(G, id); if (!c || !c.listed || c.owner !== 'me' || c.dead) return null; if (c.ctr) { const t = c.ctr, cap = c.shares * c.listed.last; return { c, ctr: t, left: t.until - G.M.day, bonus: rnd(Math.min(Math.max(0, cap - t.cap0) * MM.GOV_BONUS, Math.max(0, c.cash) * 0.2)), cap, h: MM.coHealth(c) }; }
    const s = MM.govSeats(G, c), q = MM.govSat(G, c), g = gs(G, c); return { c, s, q, sup: s.f + (1 - s.f) * q.sat, next: g.next, left: g.next - G.M.day, hist: g.hist, lock: G.M.day < c.listed.lock }; };

  /* ═════════ 주주총회 ═════════ 해마다 대표이사 재신임. 찬성 = 내 의결권 + 나머지 주주 × 만족도. 과반이 안 되면 경영권을 잃는다 */
  function agm(G, c, out) { const M = G.M, g = gs(G, c), s = MM.govSeats(G, c), q = MM.govSat(G, c), sup = s.f + (1 - s.f) * q.sat, pass = sup >= MM.GOV_PASS; g.hist.push({ d: M.day, f: s.f, sat: q.sat, sup, ok: pass }); if (g.hist.length > 12) g.hist.shift(); g.next += 252; delete g.warn;
    if (pass) { const m = `${c.name} 정기 주주총회: 대표이사 재신임 — 찬성 ${pc(sup)} (내 의결권 ${pc(s.f)}, 다른 주주 만족도 ${Math.round(q.sat * 100)})`; log(c, M.day, 'ok', m); news(G, c, `${c.name}, 주주총회서 대표이사 재신임`, `찬성 ${pc(sup)}.`, 1); if (s.f < 0.5) { alert_(G, 'ok', m); out.push({ t: 'ok', k: 'biz', m }); } }
    else { news(G, c, `${c.name} 주주총회, 대표이사 재신임 부결`, `찬성 ${pc(sup)}. 주가가 1년 동안 ${pc(q.ret)} 움직였고 시장은 ${pc(q.mkt)} 움직였다.`, 3); MM.exLose(G, c, `주주총회에서 재신임을 얻지 못했습니다 (찬성 ${pc(sup)})`, out); } }
  function warn(G, c, out) { const g = gs(G, c), d = g.next - G.M.day; if (d > 42 || d <= 0 || g.warn === g.next) return; const s = MM.govSeats(G, c); if (s.f >= 0.5) return; const q = MM.govSat(G, c), sup = s.f + (1 - s.f) * q.sat; if (sup >= 0.55) return; g.warn = g.next;
    const m = `${c.name}: 두 달 뒤 주주총회 — 지금대로면 재신임 찬성이 ${pc(sup)}입니다 (과반 필요). 의결권을 늘리거나 실적·주가를 끌어올려야 합니다`; alert_(G, 'bad', m); out.push({ t: 'bad', k: 'biz', pause: 1, m }); }

  /* ═════════ 이사회 승인 ═════════ 내 이사가 과반(4석)이 아니면 사외이사가 소수주주에게 불리한 안건을 막는다. 일상 경영은 승인이 필요 없다 */
  MM.govBoard = function (G, c, kind, amt) { if (!can(G, c)) return { ok: true }; const s = MM.govSeats(G, c); if (s.mine >= 4) return { ok: true }; const o = s.all - s.mine, tail = ' 의결권이 35% 이상이면 이사회 과반을 차지합니다.';
    if (kind === 'div') { const ni = Math.max(0, ttm(c, 'ni', 12)); if (amt > ni) return { ok: false, why: `이사회가 승인하지 않았습니다 — 사외이사 ${o}명이 최근 1년 순이익(${big(ni)}원)을 넘는 배당에 반대했습니다.` + tail }; }
    if (kind === 'lend') { const lim = Math.max(0, c.cash) * 0.1; if (amt > lim) return { ok: false, why: `이사회가 승인하지 않았습니다 — 사외이사 ${o}명이 회사 현금의 10%(${big(lim)}원)를 넘는 계열사 대여에 반대했습니다.` + tail }; }
    return { ok: true }; };

  /* ═════════ 경영 계약 ═════════ 경영권을 사모펀드에 넘긴 뒤에도 3년 동안 대표로 남는다. 지분은 없다 — 보수와 성과급만 받고, 지분·배당·매각은 대주주 권한이다 */
  MM.govCtrOffer = function (G, id, i) { const c = coOf(G, id), B = MM.exBids(G, id); if (!c || B.no) return { ok: false, why: B.no || '회사를 찾을 수 없습니다' }; const b = B.bids[+i]; if (!b || b.no) return { ok: false, why: '인수 후보가 없습니다' };
    if (b.kind !== 'pe') return { ok: false, why: '경쟁사는 자기 경영진을 보냅니다. 경영 계약은 사모펀드만 제안합니다' }; if (B.h >= 3) return { ok: false, why: '회사 상태가 나빠 인수자가 경영진부터 바꾸려 합니다' };
    return { ok: true, yrs: MM.GOV_YRS, pay: rnd(clamp(B.cap * 0.002, 1.2e8, 50e8)), bonus: MM.GOV_BONUS, by: b.name }; };
  const payMe = (G, c, x, kind) => { if (!(x > 0)) return; c.cash -= x; c.retained -= x; MM.bizPay(G, 'me', -x); c.ctr.got = (c.ctr.got || 0) + x; (G.P.incomeLog = G.P.incomeLog || []).push({ d: G.M.day, sym: 'CASH', kind: `${c.name} ${kind}`, net: x }); };
  function start(G, c, of) { const { M, P } = G, k = c.owner, e = MM.extOwner(G, k), put0 = c.put || 0; for (const s of MM.exSubs(P, c)) s.owner = 'me'; c.owner = 'me'; c.inv.push({ name: e.name, sh: c.own, d: M.day, amt: put0, kind: 'ctl', ext: k });   /* by를 쓰지 않는다 — by는 내 계열사가 가진 지분에만 쓰는 표시다 */ c.own = 0; c.put = 0; c.got = 0;
    c.ctr = { by: k, name: e.name, d: M.day, until: M.day + 252 * of.yrs, pay: of.pay, cap0: c.shares * c.listed.last, put0, bad: 0, m: 0, got: 0 }; delete c.gov; log(c, M.day, 'ok', `경영 계약 — ${e.name}와 ${of.yrs}년, 연 보수 ${big(of.pay)}원`); }
  function end(G, c, why, bonus, out) { const { M, P } = G, t = c.ctr, i = c.inv.findIndex(x => x.kind === 'ctl' && x.ext === t.by), sh = i >= 0 ? c.inv[i].sh : 0; let bn = 0;
    if (bonus) { bn = rnd(Math.min(Math.max(0, c.shares * c.listed.last - t.cap0) * MM.GOV_BONUS, Math.max(0, c.cash) * 0.2)); payMe(G, c, bn, '경영 성과급'); }
    const got = t.got || 0; if (i >= 0) c.inv.splice(i, 1); c.own = sh; for (const s of MM.exSubs(P, c)) { s.owner = t.by; s.auto = null; } c.owner = t.by; c.auto = null; c.dpol = null; c.put = t.put0 || 0; c.got = 0; delete c.ctr; if (P.pend && P.pend.biz === c.id) P.pend = null; if (MM.talSync) MM.talSync(G);
    const m = `${c.name} 경영 계약 종료 — ${why}. 받은 보수 ${big(got)}원${bn > 0 ? ` (성과급 ${big(bn)}원 포함)` : ''}. 이제 이 회사를 경영할 수 없습니다`; log(c, M.day, bonus ? 'ok' : 'bad', m); news(G, c, `${c.name}, 대표이사 교체`, `${t.name}이(가) 새 경영진을 선임했다.`, 2); alert_(G, bonus ? 'ok' : 'bad', m); if (out) out.push({ t: bonus ? 'ok' : 'bad', k: 'biz', pause: 1, m }); return { ok: true, msg: m }; }
  MM.govResign = function (G, id) { const c = coOf(G, id); if (!c || !c.ctr) return no('경영 계약 중인 회사가 아닙니다.'); return end(G, c, '스스로 물러났습니다', false); };
  const sell0 = MM.exSell; MM.exSell = function (G, id, i, o) { const of = o && o.stay ? MM.govCtrOffer(G, id, i) : null; if (of && !of.ok) return no('경영 계약을 맺을 수 없습니다 — ' + of.why); const r = sell0(G, id, i); if (!of || !r || r.ok === false) return r; const c = coOf(G, id); if (!c || c.owner === 'me' || !c.listed) return r; start(G, c, of); r.msg = (r.msg || '') + ` · ${of.yrs}년 경영 계약 (연 보수 ${big(of.pay)}원)`; return r; };

  /* 계약 범위 밖: 지분 · 배당 · 증자 · 매각 · 계열사 자금. (가격 · 개발 · 설비 · 인사 · 차입은 그대로 할 수 있다) */
  const OUT = '경영 계약 범위 밖입니다 — 지분 · 배당 · 증자 · 매각은 대주주 권한입니다.';
  for (const k of ['bizDividend', 'bizRaise', 'bizInject', 'bizIpoStart', 'bizDeposit', 'bizSellBlock', 'bizFollowOn', 'bizClose', 'bizSell', 'exBlock', 'exTender', 'grpOut', 'grpHoldLoan', 'grpMove']) { const f = MM[k]; if (typeof f !== 'function') continue; MM[k] = function (G, id) { const c = coOf(G, id); if (c && c.ctr) return no(OUT); return f.apply(this, arguments); }; }
  const div0 = MM.bizDividend; MM.bizDividend = function (G, id, amt) { const b = MM.govBoard(G, coOf(G, id), 'div', +amt || 0); if (!b.ok) return no(b.why); return div0.apply(this, arguments); };
  const lend0 = MM.grpLend; if (lend0) MM.grpLend = function (G, fromId, toId, amt) { const a = coOf(G, fromId), z = coOf(G, toId); if ((a && a.ctr) || (z && z.ctr)) return no(OUT); const b = MM.govBoard(G, a, 'lend', +amt || 0); if (!b.ok) return no(b.why); return lend0.apply(this, arguments); };
  const es0 = MM.exSell; MM.exSell = function (G, id) { const c = coOf(G, id); if (c && c.ctr) return no(OUT); return es0.apply(this, arguments); };

  if (MM.diag) { const d0 = MM.diag; MM.diag = function (G) { const r = d0.apply(this, arguments); if (r && typeof r === 'object') r.build = MM.BUILD ? MM.BUILD.id : ''; return r; }; }   /* 진단 보고에 빌드 식별자를 넣는다 */
  MM.govIncome = G => rnd(cos(G.P).reduce((s, c) => s + (c.ctr && !c.dead ? c.ctr.pay / 12 : 0), 0));
  if (MM.lxBudget) { const b0 = MM.lxBudget; MM.lxBudget = function (G) { const r = b0.apply(this, arguments); if (r) r.ctr = MM.govIncome(G); return r; }; }
  MM.govAudit = function (G) { const e = []; for (const c of cos(G.P)) { if (c.dead) continue; const n = c.inv.filter(x => x.kind === 'ctl').length; if (c.ctr && (c.owner !== 'me' || c.own !== 0 || n !== 1)) e.push(`${c.name}: 경영 계약 상태 불일치`); if (!c.ctr && n) e.push(`${c.name}: 계약 없이 대주주 지분 표시가 남음`); } return e; };

  const adv0 = MM.advance; MM.advance = function (G) { const res = adv0(G), { M, P } = G; if (!P.biz) return res; const out = [];
    for (const c of cos(P).slice()) { if (c.dead || !c.listed || c.owner !== 'me') continue;
      if (c.ctr) { const t = c.ctr, m = Math.floor((M.day - t.d) / 21); if (m > t.m) { t.m = m; payMe(G, c, Math.min(rnd(t.pay / 12), Math.max(0, rnd(c.cash))), '경영 보수'); t.bad = MM.coHealth(c).k >= 4 ? t.bad + 1 : 0; if (t.bad >= 3) { end(G, c, '석 달째 회사가 위기 상태라 대주주가 대표를 바꿨습니다', false, out); continue; } } if (M.day >= t.until) end(G, c, '계약 기간이 끝났습니다', true, out); continue; }
      if (M.day < c.listed.lock) continue; const g = gs(G, c); if (M.day >= g.next) agm(G, c, out); else warn(G, c, out); }
    if (out.length) { res.out.push(...out); if (out.some(e => e.pause)) res.pause = true; } return res; };
})(typeof window !== 'undefined' ? window : globalThis);
