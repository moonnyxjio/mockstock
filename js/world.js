/* MARKET MASTERS — 세계 계층: 라이벌의 독립 창업과 경영, 경제인 프로필, 경제 연대기
   라이벌의 회사는 플레이어의 회사와 같은 엔진·같은 장부·같은 제품 시장에서 돈다. 창업 자금은 라이벌 자신의 금융자산에서 빠져나간다. */
(function (root) {
  'use strict';
  const MM = root.MM, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), KO = 'ko-KR';
  const big = v => { const a = Math.abs(v), s = v < 0 ? '-' : ''; return a >= 1e12 ? s + (a / 1e12).toFixed(2) + '조' : a >= 1e8 ? s + (a / 1e8).toFixed(a >= 1e10 ? 0 : 1) + '억' : s + Math.round(a / 1e4).toLocaleString(KO) + '만'; };
  const h32 = (...xs) => { let h = 2166136261; for (const x of xs) { const s = String(x); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h = Math.imul(h ^ 0x9e3779b9, 2246822519); } return h >>> 0; };
  const MK = k => MM.bizMk(k), ttm = MM.bizTTM;

  /* 성향별 사업 방식. 여기 없는 라이벌(단기 모멘텀·거시경제·위험관리)은 창업하지 않고 투자만 한다 */
  MM.VENTURE = {
    growth: { save: 0.5, lev: 1, fold: 0, mks: ['soft', 'game'], p: 0.16, minY: 2, price: 0.97, delta: 6, risk: 'bold', bud: 1.4, vc: 1, mk: 1.2, ipoM: 1.1, cos: [['넥스트웨이브', 'NXTW'], ['루프스튜디오', 'LOOP'], ['서클랩스', 'CRCL']], ko: '외부 자금을 끌어와 빠르게 키운다', q: { found: '투자만 하는 건 구경이죠. 직접 만듭니다.', ipo: '상장은 시작이에요. 이제 진짜 성장을 보여 드리죠.', bust: '실패했네요. 배운 값이라고 생각합니다. 다음엔 더 빨리 갑니다.' } },
    contra: { save: 0.4, lev: 0, fold: 0, mks: ['food', 'game', 'soft'], p: 0.09, minY: 2, price: 0.8, delta: 2, risk: 'safe', bud: 1, vc: 0, mk: 0.7, ipoM: 0.9, down: 1, cos: [['리바운드', 'RBND'], ['언더독', 'UDOG'], ['세컨드윈드', 'SCWD']], ko: '남들이 떠나는 시장에 싸게 들어간다', q: { found: '다들 이 시장은 끝났다고 하더군요. 그래서 들어갑니다.', ipo: '아무도 안 믿던 회사가 상장하네요. 늘 그런 식이죠.', bust: '이번에는 다수가 옳았습니다. 인정합니다.' } },
    income: { save: 0.15, lev: 0, fold: 1, mks: ['health', 'food', 'soft'], p: 0.07, minY: 3, price: 1.05, delta: 4, risk: 'safe', bud: 1, vc: 0, mk: 0.8, div: 1, ipoM: 1, cos: [['혜린케어', 'HRCR'], ['온기식품', 'ONGI']], ko: '빚을 꺼리고 이익이 나면 배당한다', q: { found: '약국 손님들이 필요하다던 걸 직접 만들어 보려고요.', ipo: '상장해도 달라질 건 없어요. 벌면 나누는 회사예요.', bust: '욕심을 냈나 봐요. 정리했습니다.' } },
    value: { save: 0.2, lev: 0, fold: 1, mks: ['food', 'soft'], p: 0.06, minY: 4, price: 1.0, delta: 3, risk: 'safe', bud: 0.8, vc: 0, mk: 0.9, div: 1, ipoM: 0.9, cos: [['가람식품', 'GRAM'], ['한결소프트', 'HGSF']], ko: '작게 시작해 흑자부터 낸다', q: { found: '남의 재무제표만 30년 봤습니다. 이제 제 것을 만들어 보지요.', ipo: '제값을 받는 것이 중요합니다. 싸게 팔 생각은 없습니다.', bust: '장부는 거짓말을 하지 않더군요. 접었습니다.' } },
    cmdty: { save: 0.3, lev: 1, fold: 0, mks: ['food', 'batt'], p: 0.06, minY: 4, price: 0.95, delta: 3, risk: 'safe', bud: 1, vc: 1, mk: 0.6, ipoM: 1, cos: [['하베스트', 'HRVT'], ['현우에너지', 'HWEN']], ko: '원가를 아는 사업만 한다', q: { found: '원가는 내가 제일 잘 알아. 직접 만든다!', ipo: '공장 굴뚝에서 나온 돈이 진짜 돈이지. 상장했다!', bust: '원자재 값이 날 배신했어. 접는다.' } }
  };
  const W_ = P => MM.world(P), cosOf = (P, k) => MM.ensureBiz(P).cos.filter(c => c.owner === k), live = (P, k) => cosOf(P, k).filter(c => !c.dead);
  const chron = (P, d, w, m, t, eid) => { const W = W_(P); W.chron.push({ d, w, m, t: t || '', eid: eid || null }); if (W.chron.length > 260) W.chron.shift(); };
  const feed = (P, f) => { P.feed.push(f); if (P.feed.length > 80) P.feed = P.feed.slice(-80); };

  /* 라이벌의 개인 순자산 = 금융자산(사업에 넣은 돈 제외) + 보유 회사 지분 가치 */
  const rnw0 = MM.rivalNW;
  MM.rivalBiz = (G, k) => live(G.P, k).reduce((s, c) => s + MM.bizMyValue(G.P, G.M, c), 0) + MM.ensureBiz(G.P).cos.reduce((s, c) => s + (c.dead ? 0 : c.inv.reduce((x, i) => x + (i.rid === k ? (c.listed ? i.sh * c.listed.last : (i.sh / c.shares) * MM.bizValue(G.P, G.M, c)) : 0), 0)), 0);
  MM.rivalNW = function (M, r) { const G = M.G; if (!G || G.M !== M || !G.P.world) return rnw0(M, r); const W = G.P.world, nav = r.nav.length ? r.nav[r.nav.length - 1] : 1000; return rnw0(M, r) - (W.wd[r.k] || 0) * nav + MM.rivalBiz(G, r.k); };
  const rank0 = MM.rank; MM.rank = function (P, M) { const rk = rank0(P, M); rk.byNw.forEach(x => { if (x.r) { x.nw = MM.rivalNW(M, x.r); x.biz = M.G ? MM.rivalBiz(M.G, x.k) : 0; } }); rk.byNw.sort((a, b) => b.nw - a.nw); rk.me = rk.byNw.findIndex(x => x.me) + 1; return rk; };

  /* ═════════ 라이벌의 창업 결정 ═════════ */
  function maybeFound(G, r, i, out) {
    const { M, P } = G, V = MM.VENTURE[r.k], d = M.day, k = d - P.startDay; if (!V || k < 252 * V.minY || (k + i * 8) % 63 || live(P, r.k).length) return; const made = cosOf(P, r.k).length; if (made >= V.cos.length) return;
    const fin = MM.rivalFin(G, r.k), R = MM.rng(h32(M.seed, r.k, d, 'venture')), W = W_(P), mine = MM.ensureBiz(P).cos.filter(c => c.owner === 'me' && !c.dead);
    const can = V.mks.filter(m => fin * 0.5 >= MK(m).minCap * 0.5); if (!can.length) return;
    const hot = can.find(m => mine.some(c => c.mk === m && c.fin.length && c.fin[c.fin.length - 1].share >= 0.08)), cold = V.down && can.find(m => W.mk[m] && (W.mk[m].dm || 1) < 0.97);
    let p = V.p * MM.bizRules(P).rivalF + (hot && (r.k === 'growth' || r.k === 'contra') ? 0.25 : 0) + (cold || (V.down && M.macro.y < -0.5) ? 0.12 : 0); if (!R.chance(p)) return;
    const mk = MK(hot || cold || R.pick(can)), cap = Math.round(clamp(fin * 0.5, mk.minCap * 0.5, mk.minCap * 3) / 1e6) * 1e6, nm = V.cos[made], res = MM.bizFound(G, { mk: mk.k, name: nm[0], tick: nm[1], cap, owner: r.k }); if (!res.ok) return;
    const c = res.c; c.why = hot ? 'hot' : cold ? 'cold' : ''; MM.bizDevStart(G, c.id, { name: nm[0] + ' 1', delta: V.delta, budget: (mk.devBase / mk.devMon) * V.bud, risk: V.risk }); { const o = MM.bizOffer(G, c.id); if (o && !o.no) MM.bizRaise(G, c.id, V.vc ? 0.25 : 0.15); }
  }
  /* 라이벌 회사의 월간 경영: 플레이어가 쓰는 것과 같은 경영 행동을 성향에 맞춰 고른다 */
  /* o: 플레이어가 CEO에게 위임했을 때의 조건 — perm(허용한 일), minCash·maxSpend·maxDebt(한도), skill(CEO 역량 0~1). 라이벌은 o 없이 전부 스스로 한다 */
  function manage(G, c, V, o) {
    if (c.kind === 'store') { if (!o && c.m % 12 === 0 && c.retained > 0 && c.cash > 0) MM.bizDividend(G, c.id, Math.floor(Math.min(c.retained, c.cash) * 0.5)); return []; }   // 점포 법인(8.6): 제품 · 설비 · 개발이 없다. 점포는 마지막 설정대로 굴러가고, 새 주인은 해마다 쌓인 이익의 절반을 배당한다(현금을 쌓아 두기만 하면 주가가 저절로 오른다)
    V = V || MM.VENTURE[c.owner] || MM.VENTURE_EXT; const { M, P } = G, mk = MK(c.mk), K = c.mkt, b0 = mk.devBase / mk.devMon, act = c.prods.filter(p => p.alive), rev = c.fin.length ? c.fin[c.fin.length - 1].rev : 0, U = K.size / 12 / K.pref, done = [];
    const LAG = { dev: 1, mktg: 1, capex: 1, hire: 1 }, can = k => !o || (!!o.perm[k] && !(o.lag && LAG[k])), R = o ? MM.rng(h32(M.seed, c.id, c.m, 'ceo')) : null, slip = s => { if (!o) return 1; const sd = s * (1 - o.skill); return Math.exp(R.n() * sd - (sd * sd) / 2); }, free = () => (o ? Math.max(0, c.cash - o.minCash) : Math.max(0, c.cash)), cap$ = x => (o ? Math.min(x, o.maxSpend) : x);
    if (can('dev') && !c.dev && act.length < 2 && act.every(p => p.Q - K.T < (c.rehab && !c.rehab.ok ? -6 : 3 + (o && c.fx && c.fx.J ? 2 * (c.fx.J.strat - 0.5) : 0))) && (!o || free() > b0 * 4)) { const r = MM.bizDevStart(G, c.id, { name: c.name + ' ' + (c.pseq + 2), delta: V.delta, budget: Math.min(cap$(b0 * V.bud), o && o.maxRD != null ? o.maxRD : 1e18), risk: V.risk }); if (r.ok) done.push(o ? (act.length ? '신제품 개발 착수 (기존 제품이 시장 수준에서 밀리기 전에)' : '신제품 개발 착수 (팔 제품이 없음)') : '신제품 개발 착수'); }
    if (can('dev') && c.dev && c.dev.st === 'done') { const r = MM.bizLaunch(G, c.id, Math.round(K.pref * V.price * (1 + 0.01 * (c.dev.Q - K.T)) * slip(0.22))); if (r.ok) done.push(`「${c.prods[c.prods.length - 1].name}」 출시`); }
    if (can('dev')) act.forEach(p => { if (act.length > 1 && p.Q - K.T < -14) { MM.bizDiscontinue(G, c.id, p.id); done.push(`「${p.name}」 단종`); } });
    const rh = c.rehab && !c.rehab.ok;                                   // 회생 중에는 돈 쓰는 일을 줄인다
    if (can('mktg')) { const mk0 = c.mktg, t = act.length ? (rh ? 0.5 : 1) * Math.min(Math.max(V.mk * MM.bizM0(c) * 0.3, rev * 0.06), free() * 0.08) * slip(0.5) : 0; MM.bizMktg(G, c.id, cap$(t)); if (o && Math.abs(c.mktg - mk0) > mk0 * 0.2 + 1e6) done.push(`마케팅비 월 ${big(c.mktg)}원`); }
    const want = act.reduce((s, p) => s + p.units, 0), pend = c.capQ.reduce((s, q) => s + q.u, 0), target = (c.dev && c.dev.prog > 0.6 && c.cap + pend < U * 0.01 ? U * 0.01 : c.lost > 0.02 || want > c.cap * 0.85 ? (c.cap + pend) * 1.4 + U * 0.003 : 0) * slip(0.35);
    if (can('capex') && target > c.cap + pend) { let u = Math.floor(target - c.cap - pend); const uc = MM.bizCapCost(c, M, 1000) / 1000; if (V.vc && can('debt') && u * uc > c.cash * 0.5) { const room = Math.min(MM.bizLoanLimit(c), o ? o.maxDebt : 1e18) - c.debt; if (room > 1e7) MM.bizLoan(G, c.id, Math.min(room, u * uc)); } u = Math.min(u, Math.floor((free() * 0.5) / uc)); if (V.hoard && c.lost <= 0.05) u = 0; if (u > 0 && MM.bizCapex(G, c.id, u).ok) done.push(o ? `생산능력 +${u.toLocaleString(KO)} (수요가 설비를 넘어섬)` : `생산능력 +${u.toLocaleString(KO)}`); }
    const burn = c.fin.length >= 3 ? -(ttm(c, 'ni', 3) + ttm(c, 'dep', 3)) / 3 : b0;
    if (burn > 0 && c.cash < burn * Math.max(7, (V.cutAt || 4) + 3)) { const tight = c.cash < burn * (V.cutAt || 4), idle = MM.bizIdleCap(c); let got = false;
      if (can('cut') && tight && !(c.lean > c.m) && c.st.launched && MM.bizLayoff(G, c.id).ok) done.push(o ? `인력 감축 (현금이 ${(c.cash / burn).toFixed(0)}개월 치)` : '인력 감축');                // 긴축
      if (can('cut') && tight && idle > c.cap * 0.3 && MM.bizSellCap(G, c.id, Math.floor(idle * 0.7)).ok) done.push('남는 설비 매각');   // 남는 설비를 판다
      if (can('raise') && !c.listed) { const f = V.vc || c.inv.filter(i => i.kind !== 'swap' && i.kind !== 'emp').length < 2 ? MM.bizOffer(G, c.id) : null; if (f && !f.no) { got = MM.bizRaise(G, c.id, 0.2).ok; if (got) done.push('투자 유치'); } }
      if (!got && V.lev && can('debt')) { const room = Math.min(MM.bizLoanLimit(c), o ? o.maxDebt : 1e18) - c.debt; if (room > 1e7) { got = MM.bizLoan(G, c.id, Math.min(room, burn * 8)).ok; if (got) done.push(o ? '은행 대출 (운영 자금 확보)' : '은행 대출'); } }
      if (!o && !got && !c.listed) { const fin = MM.rivalFin(G, c.owner), amt = Math.round(Math.min(fin * 0.25, burn * 8, Math.max(0, (fin + c.put) * (0.3 + V.save) - c.put)) / 1e6) * 1e6; if (amt >= 1e6) got = MM.bizInject(G, c.id, amt).ok; }   // 금융자산을 헐어 넣는다 — 성향마다 한도가 다르다
      if (!got && can('debt') && tight && !MM.bizDebtReCheck(c)) { got = MM.bizDebtRe(G, c.id).ok; if (got) done.push('채무 조정'); }
      if (!o && !got && c.neg > 0 && V.fold && !c.listed) { const s = MM.bizSaleOffer(G, c.id); if (s && !s.no) { MM.bizSell(G, c.id); return done; } } }   // 보수적인 성향은 회생에 매달리지 않고 판다
    if (can('hire') && MM.talFill) { const h = MM.talFill(G, c, Math.max(rev * 0.03, free() * 0.004) * 12); if (h.length) done.push(h.join(', ') + ' 영입'); }
    if (can('hire')) for (const role in c.execs) if (c.execs[role] && c.execs[role].ask) { MM.bizRaiseSal(G, c.id, role); done.push(`${c.execs[role].name} 연봉 인상`); }
    if (!o && !c.listed) { if (!c.ipo && MM.bizIpoCheck(c).ok) MM.bizIpoStart(G, c.id, 0.2, 0.1); else if (c.ipo && c.ipo.st === 'book') MM.bizIpoPrice(G, c.id, V.ipoM); }
    if (can('div') && V.div && !(c.dpol && c.dpol.on) && c.m % 12 === 0 && c.retained > 0 && c.cash > c.retained * 0.6 && (!o || c.cash * 0.7 > o.minCash)) { const r = MM.bizDividend(G, c.id, Math.floor(Math.min(c.retained, c.cash) * Math.min(0.6, 0.3 * V.div))); if (r.ok) done.push(o ? '배당 (전략에 따른 연 배당)' : '배당'); }
    if (o && can('repay') && c.debt > 0 && burn <= 0 && free() > c.debt * (V.hoard ? 0.2 : 0.5) && MM.bizLoan(G, c.id, -Math.min(c.debt, free() * (V.hoard ? 0.5 : 0.3))).ok) done.push('대출 상환 (영업에서 현금이 남음)');
    return done;
  }
  MM.manageCo = manage;
  /* 라이벌이 아닌 소유자(기관·인수 기업)가 가진 회사의 경영 성향: 무리하지 않고 흑자를 지킨다 */
  MM.VENTURE_EXT = Object.assign({}, MM.VENTURE.value, { fold: 0, vc: 0, lev: 1, div: 1, ipoM: 0.95, cos: [] });

  /* ═════════ 사건 → 동향 피드·연대기·알림 ═════════ */
  function digest(G, out) {
    const { M, P } = G, W0 = W_(P), evs = W0.wev || []; W0.wev = []; const B = MM.ensureBiz(P);
    for (const e of evs) { const c = B.cos.find(x => x.id === e.cid); if (!c) continue; if (e.owner !== 'me' && !M.rivals.some(x => x.k === e.owner)) continue; const mk = MK(c.mk), me = e.owner === 'me', r = me ? null : M.rivals.find(x => x.k === e.owner), who = me ? '내 회사' : `${r.ko}의`, clash = !me && B.cos.some(x => x.owner === 'me' && !x.dead && x.mk === c.mk);
      const txt = { found: `${who} ${c.name} 설립 — ${mk.ko}`, launch: `${who} ${c.name}, 첫 제품 「${e.name}」 출시`, profit1: `${who} ${c.name} 첫 분기 흑자`, raise: `${who} ${c.name}, ${big(e.amt)}원 투자 유치 (투자 전 가치 ${big(e.pre)}원)`, ipo: `${who} ${c.name}(${c.tick}) 상장 — 공모가 ${Math.round(e.px).toLocaleString(KO)}원, 경쟁률 ${(e.ratio || 0).toFixed(1)} 대 1`, bust: `${who} ${c.name} 부도`, close: `${who} ${c.name} 청산`, dev: `${who} ${c.name}, 신제품 「${e.name}」 개발 ${e.res === '실패' ? '실패' : '완료 — ' + e.res}`, div: `${who} ${c.name}, ${big(e.amt)}원 배당 결정`, fo: `${who} ${c.name} 유상증자 — ${big(e.amt)}원 조달`, price: `${who} ${c.name}, 「${e.name}」 가격 ${e.to < e.from ? '인하' : '인상'} (${e.to < e.from ? '−' : '+'}${Math.abs((e.to / e.from - 1) * 100).toFixed(0)}%)`, exec: `${who} ${c.name}, ${e.role} ${e.name} 퇴사`, rehab: `${who} ${c.name} 회생 절차 개시 — 채권단이 ${big(e.conv || 0)}원을 주식으로 전환`, rehabok: `${who} ${c.name} 회생 절차 졸업`, sold: `${who} ${c.name}, ${e.by}에 ${big(e.price || 0)}원에 매각`, innov: `${who} ${c.name}의 「${e.name}」, 시장 수준을 뛰어넘는 제품 — ${mk.ko} 시장이 넓어진다`, layoff: `${who} ${c.name} 인력 감축`, debtre: `${who} ${c.name} 채무 조정 — ${big(e.cut || 0)}원 출자전환`, ipofail: `${who} ${c.name} 공모 연기 — 수요예측 경쟁률 ${(e.ratio || 0).toFixed(2)} 대 1` }[e.type]; if (!txt) continue;
      const nw = MM.corpNewsAdd ? MM.corpNewsAdd(G, c, e, txt) : null, eid = nw ? nw.id : null; if (['dev', 'div', 'fo', 'ipofail', 'price', 'exec', 'layoff', 'debtre'].includes(e.type)) continue;        // 기사만 남기는 사건
      if (me) { if (e.type !== 'raise' || !c._r1) chron(P, e.d, 'me', txt.replace('내 회사 ', ''), e.type, eid); if (e.type === 'raise') c._r1 = 1; continue; }
      if (e.type !== 'profit1') feed(P, { d: e.d, k: e.owner, t: 'v' + e.type, cid: c.id, eid, m: txt.replace(who + ' ', '') });
      if (['found', 'ipo', 'bust', 'close', 'rehab', 'rehabok', 'sold', 'innov'].includes(e.type)) chron(P, e.d, 'world', txt, e.type, eid);
      const R = (W_(P).rv[e.owner] = W_(P).rv[e.owner] || { found: 0, ipo: 0, fail: 0 }); if (e.type === 'found') R.found++; else if (e.type === 'ipo') R.ipo++; else if (e.type === 'bust' || e.type === 'close') R.fail++; else if (e.type === 'sold') R.sold = (R.sold || 0) + 1;
      if (e.type === 'ipo') out.push({ t: 'gold', k: 'world', sym: c.tick, nid: eid, m: `${txt} — MARKET의 「신규 상장」에서 거래할 수 있습니다` });
      else if (clash && (e.type === 'found' || e.type === 'launch')) out.push({ t: 'bad', k: 'world', pause: 1, nid: eid, m: `${txt} — 내 회사와 같은 시장입니다` });
      else if (['found', 'bust', 'rehab', 'rehabok', 'sold'].includes(e.type)) out.push({ t: '', k: 'world', nid: eid, m: txt });
    }
  }
  const feed0 = MM.feedLine;
  MM.feedLine = function (M, f) {
    if (f.t[0] !== 'v' || !f.cid) return feed0(M, f); const r = M.rivals.find(x => x.k === f.k), V = MM.VENTURE[f.k], ty = f.t.slice(1);
    return { r, ps: MM.PERSONA[f.k], text: f.m, quote: ty === 'found' ? V.q.found : ty === 'ipo' ? V.q.ipo : ty === 'bust' || ty === 'close' ? V.q.bust : ty === 'raise' ? '돈은 수단입니다. 이제 속도를 냅니다.' : ty === 'rehab' ? '끝난 게 아닙니다. 다시 일으켜 세웁니다.' : ty === 'rehabok' ? '바닥을 찍고 돌아왔습니다.' : ty === 'sold' ? '좋은 값에 넘겼습니다. 다음 판을 준비하죠.' : ty === 'innov' ? '시장을 따라가는 게 아니라 시장을 만듭니다.' : '드디어 시장에 내놓습니다. 평가는 고객이 하겠지요.', tone: ty === 'ipo' || ty === 'rehabok' || ty === 'innov' ? 'gold' : ty === 'bust' || ty === 'close' || ty === 'rehab' ? 'dn' : 'acc', sym: null, nid: f.eid || null, cid: f.cid };
  };

  /* ═════════ 경제인 프로필 ═════════ */
  MM.profile = function (G, k) {
    const { M, P } = G, B = MM.ensureBiz(P), me = k === 'me', cs = B.cos.filter(c => c.owner === k), co = c => ({ id: c.id, name: c.name, tick: c.tick, mk: MK(c.mk).ko, dead: c.dead, why: c.deadWhy, listed: !!c.listed, val: MM.bizValue(P, M, c), mine: MM.bizMyValue(P, M, c), stake: MM.bizStake(c), rev: ttm(c, 'rev'), ni: ttm(c, 'ni'), share: c.fin.length ? c.fin[c.fin.length - 1].share : 0, m: c.m, put: c.put, got: c.got || 0, stage: c.listed ? '상장' : c.kind === 'store' ? '점포 운영' : c.prods.some(p => p.alive) ? '판매 중' : '개발 중' });
    if (me) { const w = MM.wealth(P, M), pf = MM.perf(P, M); return { k, fin: w.fin, biz: w.biz, other: w.priv + w.hold + w.life, total: w.total, ret: pf.total, cos: cs.map(co), closed: B.closed.filter(x => (x.owner || 'me') === 'me'), mainMk: cs.length ? MK(cs.slice().sort((a, b) => MM.bizMyValue(P, M, b) - MM.bizMyValue(P, M, a))[0].mk).ko : null }; }
    const r = M.rivals.find(x => x.k === k), fin = MM.rivalFin(G, k), biz = MM.rivalBiz(G, k), V = MM.VENTURE[k]; return { k, fin, biz, other: 0, total: fin + biz, ret: r.nav.length ? r.nav[r.nav.length - 1] / 1000 - 1 : 0, cos: cs.map(co), closed: B.closed.filter(x => x.owner === k), mainMk: cs.length ? MK(cs[cs.length - 1].mk).ko : null, style: V ? V.ko : '창업하지 않고 금융 투자에 집중한다', rec: W_(P).rv[k] || { found: 0, ipo: 0, fail: 0 } };
  };

  /* ═════════ 하루 진행 ═════════ */
  const adv0 = MM.advance;
  MM.advance = function (G) {
    const { M, P } = G, W = W_(P), tier0 = P.tier, res = adv0(G), out = [], d = M.day, k = d - P.startDay;
    if (!W.r2) { W.r2 = d; if (k > 21) chron(P, d, 'world', '경제 규칙 개정 — 이제부터 조직 비용·시장 성숙·실적 기반 투자 심사·회생 절차가 적용된다(지난 기록은 그대로)', 'rule'); }
    M.rivals.forEach((r, i) => maybeFound(G, r, i, out));
    for (const c of MM.ensureBiz(P).cos) if (c.owner !== 'me' && !c.dead && d > c.d0 && (d - c.mkt.d0) % 21 === 0) manage(G, c);
    digest(G, out);
    // 연대기: 세계
    for (const e of res.out) { if (e.k === 'news' && e.nid) { const n = M.news.find(x => x.id === e.nid); if (n && !n.sign && (n.sev >= 3 || ['bankrupt', 'mna', 'ipo'].includes(n.type)) && n.type !== 'earnings') chron(P, d, 'world', n.head, n.type); }
      else if (e.k === 'ach' || e.k === 'tier') chron(P, d, 'me', e.m.replace(/ \(\+\d+ XP\)/, ''), e.k); else if (e.k === 'duel' && e.t === 'gold') chron(P, d, 'me', e.m, 'duel'); }
    const ix = M.idx.ALL.c, hi = Math.max(...ix.slice(-252)), dd = ix[ix.length - 1] / hi - 1; if (!W.bear && dd <= -0.2) { W.bear = d; chron(P, d, 'world', `종합지수, 1년 고점 대비 ${Math.abs(dd * 100).toFixed(0)}% 하락 — 약세장`, 'bear'); } else if (W.bear && dd > -0.02 && d - W.bear > 60) { chron(P, d, 'world', `종합지수 전고점 회복 — 약세장 ${Math.round((d - W.bear) / 21)}개월 만에 종료`, 'bull'); W.bear = 0; }
    if (k === 1) chron(P, d, 'me', `투자 시작 — 원금 ${big(P.cap)}원`, 'start');
    if (out.length) { res.out.push(...out); P.alerts = P.alerts.concat(out.map(e => ({ d, t: e.t, m: e.m, sym: e.nid ? null : e.sym || null, nid: e.nid || null }))).slice(-40); if (out.some(e => e.pause)) res.pause = true; }
    return res;
  };
  /* 무결성: 라이벌의 인출 기록과 회사 장부 */
  MM.worldAudit = function (G) { const { M, P } = G, e = [], W = W_(P); for (const r of M.rivals) { const fin = MM.rivalFin(G, r.k); if (!isFinite(fin)) e.push(`${r.ko}: 금융자산 값 이상`); if (fin < -1e6) e.push(`${r.ko}: 금융자산 음수 ${Math.round(fin)}`); if ((W.wd[r.k] || 0) < -1e-6 && !cosOf(P, r.k).length && !MM.ensureBiz(P).cos.some(c => (c.exOwn || []).includes(r.k) || c.inv.some(i => i.rid === r.k))) e.push(`${r.ko}: 근거 없는 입금`); } for (const s in W.dyn) { const a = M.assets[s], dy = W.dyn[s]; if (!a) e.push(`${s}: 상장 종목이 시장에 없음`); else if (dy.c.length !== dy.o.length || dy.c.length !== dy.v.length || (!dy.gone && dy.d0 + dy.c.length - 1 !== M.day)) e.push(`${s}: 가격 기록 길이 불일치`); } return e; };
})(typeof window !== 'undefined' ? window : globalThis);
