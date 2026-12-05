/* MARKET MASTERS — 인수합병과 그룹.
   회사를 사고, 합치고, 떼어 낸다. 개인도 살 수 있고 내 회사가 살 수도 있다(그러면 자회사가 된다).
   값은 협상으로 정해지고, 실사를 하지 않으면 숨은 부실을 떠안을 수 있으며, 합병은 실패할 수 있다. */
(function (root) {
  'use strict';
  const MM = root.MM, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), rnd = Math.round, KO = 'ko-KR';
  const big = v => { const a = Math.abs(v), s = v < 0 ? '-' : ''; return a >= 1e8 ? s + (a / 1e8).toFixed(a >= 1e10 ? 0 : 1) + '억' : s + rnd(a / 1e4).toLocaleString(KO) + '만'; };
  const pc = (v, d = 0) => (v * 100).toFixed(d) + '%';
  const h32 = (...xs) => { let h = 2166136261; for (const x of xs) { const s = String(x); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h = Math.imul(h ^ 0x9e3779b9, 2246822519); } return h >>> 0; };
  const MK = k => MM.bizMk(k), ttm = (c, k, n, o) => MM.bizTTM(c, k, n, o);
  const ok = (msg, x) => Object.assign({ ok: true, msg }, x || {}), no = msg => ({ ok: false, msg });
  const log = (c, d, t, m) => { c.log.push({ d, t, m }); if (c.log.length > 60) c.log.shift(); };
  const W_ = P => MM.world(P), cos = P => MM.ensureBiz(P).cos, coOf = (P, id) => cos(P).find(c => c.id === id);
  const ro = w => { const c = w.charCodeAt(w.length - 1), j = c >= 0xac00 && c <= 0xd7a3 ? (c - 0xac00) % 28 : 0; return w + (j && j !== 8 ? '으로' : '로'); };
  const rivalOf = (G, k) => G.M.rivals.find(r => r.k === k), rname = (G, k) => (rivalOf(G, k) || {}).ko || ((W_(G.P).ext || {})[k] || {}).name || '창업자';
  const myCo = (G, id) => { const c = coOf(G.P, id); return c && !c.dead && c.owner === 'me' ? c : null; };
  const ma = P => P.ma || (P.ma = { seq: 0, dd: {}, tr: {}, war: null, hist: [] });
  const ach = (G, k) => { const o = []; MM.grant(G, k, o); if (o.length) G.P.alerts = G.P.alerts.concat(o.map(e => ({ d: G.M.day, t: e.t, m: e.m }))).slice(-40); };
  const news = (G, c, head, body, sev) => { const W = W_(G.P); W.cn = W.cn || []; W.cseq = (W.cseq || 0) + 1; W.cn.push({ id: 1e9 + W.cseq, d: G.M.day, type: 'corp', ct: 'ma', sev: sev || 2, head, body: body || '', syms: c && c.listed ? [c.tick] : [], cid: c ? c.id : null, owner: c ? c.owner : null }); if (W.cn.length > 320) W.cn.shift(); };
  const alert = (G, t, m, bid) => { G.P.alerts.push({ d: G.M.day, t, m, bid: bid || null }); if (G.P.alerts.length > 40) G.P.alerts.shift(); };
  const mktVal = (G, c) => (c.listed ? c.shares * c.listed.last : MM.bizValue(G.P, G.M, c));   // 회사 전체(100%)의 값: 상장사는 시가총액

  /* ═════════ 그룹: 회사가 가진 회사 ═════════ */
  MM.grpHold = function (P, M, c) { let v = 0; for (const x of cos(P)) { if (x.dead || x === c) continue; const sh = (x.par === c.id ? x.own : 0) + x.inv.reduce((s, i) => s + (i.by === c.id ? i.sh : 0), 0); if (sh > 0) v += sh * (x.listed ? x.listed.last : MM.bizValue(P, M, x) / x.shares); } return v; };
  const subsOf = (P, c) => cos(P).filter(x => !x.dead && x.par === c.id);
  MM.grpSubs = subsOf;
  const stakesOf = (P, by) => { const a = []; for (const x of cos(P)) if (!x.dead) for (const i of x.inv) if (i.by === by) a.push({ c: x, i }); return a; };
  MM.grpStakes = stakesOf;
  const nCtrl = P => cos(P).filter(c => !c.dead && c.owner === 'me').length, maxCo = P => (MM.grpMax ? MM.grpMax(P) : 10), canPar = (P, c) => MM.grpCanParent(P, c);
  /* 장부 정리: 사라진 자회사·지분을 모회사 장부에서 지우고, 모회사가 사라진 자회사는 내가 직접 갖는다 */
  function settle(G) { const P = G.P;
    for (const x of cos(P)) { const p = x.par ? coOf(P, x.par) : null;
      if (x.par && (!p || p.dead || p.owner !== x.owner)) { const gp = p && p.dead && p.par && p.owner === x.owner ? coOf(P, p.par) : null;
        if (gp && !gp.dead && gp.owner === x.owner && !x.dead) { x.par = gp.id; gp.invst = (gp.invst || 0) + (x.basis || 0); gp.retained += x.basis || 0; log(x, G.M.day, '', `모회사가 사라져 ${gp.name}의 자회사가 됐습니다`); continue; }   // 손자회사는 지주회사가 이어받는다
        if (!x.dead && x.owner === 'me') log(x, G.M.day, '', '모회사가 사라져 내가 직접 보유합니다'); x.par = 0; x.basis = 0; continue; }
      if (x.dead && x.basis > 0 && p) { p.invst = (p.invst || 0) - x.basis; p.retained -= x.basis; x.basis = 0; }
      if (x.dead) for (const i of x.inv) if (i.by && i.by !== 'me' && !i.wo) { const h = coOf(P, i.by); if (h && !h.dead) { h.invst = (h.invst || 0) - (i.amt || 0); h.retained -= i.amt || 0; } i.wo = 1; } }
    for (const x of cos(P)) { if (x.dead) continue; for (const i of x.inv.slice()) { if (!i.by || i.by === 'me') continue; const h = coOf(P, i.by); if (h && !h.dead && h.owner === 'me') continue;
        const e = x.inv.find(v => v.by === 'me' && v.kind === 'stake'); if (e) { e.sh += i.sh; e.amt = (e.amt || 0) + (i.amt || 0); x.inv = x.inv.filter(v => v !== i); } else { i.by = 'me'; i.name = '나'; } } }
    for (const c of cos(P)) if (c.invst != null && Math.abs(c.invst) < 1) c.invst = 0; }
  MM.grpSettle = settle;
  for (const fn of ['bizSell', 'bizClose']) { const f0 = MM[fn]; MM[fn] = function (G, id, x) { const r = f0(G, id, x); settle(G); if (MM.talSync) MM.talSync(G); return r; }; }
  /* 현물출자: 내가 직접 가진 회사를 다른 내 회사 밑으로 넣는다. 그 값만큼 모회사 주식을 새로 받는다 */
  MM.grpMove = function (G, subId, parId) { const { M, P } = G, s = myCo(G, subId), p = myCo(G, parId); if (!s || !p || s === p) return no('회사를 찾을 수 없습니다.'); if (s.hold) return no('지주회사는 다른 회사 밑에 둘 수 없습니다.'); if (s.par) return no('이미 다른 회사의 자회사입니다.'); if (!canPar(P, p)) return no('자회사의 자회사는 지주회사 아래에서만 둘 수 있습니다.'); if (subsOf(P, s).length && !(p.hold && !p.par)) return no('자회사를 거느린 회사는 지주회사 밑으로만 옮길 수 있습니다.'); if (s.listed && M.day < s.listed.lock) return no('보호예수 기간에는 옮길 수 없습니다.');
    const v = rnd(MM.bizMyValue(P, M, s)), ps = Math.max(1, (p.listed ? p.listed.last : MM.bizValue(P, M, p) / p.shares)), n = Math.floor(v / ps); if (!(v > 0) || !(n > 0)) return no('옮길 만한 가치가 없습니다.');
    p.shares += n; p.own += n; p.paidIn += v; p.invst = (p.invst || 0) + v; s.par = p.id; s.basis = v; s.gw = rnd(v - (s.own / s.shares) * (MM.grpAttr ? MM.grpAttr(P, s) : s.paidIn + s.retained)); log(p, M.day, 'gold', `${s.name} 지분을 넘겨받아 자회사로 편입 — 신주 ${n.toLocaleString(KO)}주 발행`); log(s, M.day, '', `${p.name}의 자회사가 됐습니다`);
    return ok(`${MM.jo(s.name, '을', '를')} ${p.name}의 자회사로 넣었습니다 — 그 값 ${big(v)}원만큼 ${p.name} 주식을 받았습니다`); };
  MM.grpView = function (G) { const { M, P } = G, mine = cos(P).filter(c => !c.dead && c.owner === 'me'), tops = mine.filter(c => !c.par), row = c => { const n = c.fin.length; return { c, rev: n ? ttm(c, 'rev') : 0, ni: n ? ttm(c, 'ni') : 0, cash: c.cash, debt: c.debt, val: mktVal(G, c), stake: c.own / c.shares, h: MM.coHealth(c) }; };
    const stk = id => stakesOf(P, id).map(x => ({ c: x.c, i: x.i, val: (x.i.sh / x.c.shares) * mktVal(G, x.c) })), tree = tops.map(c => ({ top: row(c), subs: subsOf(P, c).map(x => Object.assign(row(x), { subs: subsOf(P, x).map(row), stakes: stk(x.id) })), stakes: stk(c.id) })), all = mine.map(row), per = stakesOf(P, 'me').map(x => ({ c: x.c, i: x.i, val: (x.i.sh / x.c.shares) * mktVal(G, x.c) }));
    return { tree, per, n: mine.length, max: maxCo(P), cons: { rev: all.reduce((s, r) => s + r.rev, 0), ni: all.reduce((s, r) => s + r.ni, 0), cash: all.reduce((s, r) => s + r.cash, 0), debt: all.reduce((s, r) => s + r.debt, 0) }, mine: MM.wealth(P, M).biz }; };

  /* ═════════ 인수 대상 ═════════ */
  const npcBase = (K, n) => { const rev = (n.share || 0) * K.size * (K.dm || 1); return rev * clamp(0.9 + (n.Q - K.T) / 40 + (n.B - 40) / 200, 0.6, 1.6); };
  function tgt(G, key) { const P = G.P; if (key[0] === 'c') { const c = coOf(P, +key.slice(1)); return c && !c.dead && c.owner !== 'me' ? { t: 'co', key, c, name: c.name, mk: c.mk } : null; }
    const a = key.split(':'), K = W_(P).mk[a[1]], n = K && K.npc.find(x => x.id === +a[2]); return n && !n.sym ? { t: 'npc', key, K, n, name: n.name, mk: a[1] } : null; }
  const baseOf = (G, T) => (T.t === 'co' ? mktVal(G, T.c) : npcBase(T.K, T.n));
  /* 파는 쪽의 사정: 분기마다 달라진다. 어려운 회사는 싸게라도 팔고, 잘나가는 회사는 웃돈을 원하거나 아예 안 판다 */
  function seller(G, T) { const { M, P } = G, q = Math.floor((M.day - P.startDay) / 63), R = MM.rng(h32(M.seed, T.key, q, 'sell')), Ry = MM.rng(h32(M.seed, T.key, Math.floor(q / 4), 'hid')), base = baseOf(G, T);
    if (T.t === 'co') { const h = MM.coHealth(T.c).k, sick = h >= 3, slow = h >= 1; return { base, sick, m: sick ? 0.55 + 0.3 * R.u() : slow ? 0.95 + 0.2 * R.u() : 1.25 + 0.35 * R.u(), refuse: !sick && !slow && R.chance(0.35), hid: Ry.chance(0.3) ? rnd(base * (0.04 + 0.14 * Ry.u())) : 0 }; }
    return { base, sick: T.n.low >= 6, m: T.n.low >= 6 ? 0.8 + 0.2 * R.u() : 1.15 + 0.3 * R.u(), refuse: T.n.share > 0.3 && R.chance(0.5), hid: Ry.chance(0.2) ? rnd(base * (0.03 + 0.1 * Ry.u())) : 0 }; }
  const ddOf = (G, key) => { const d = ma(G.P).dd[key]; return d && G.M.day - d.d <= 126 ? d : null; };
  const fuzz = (G, key, tag, v) => v * (1 + 0.3 * (MM.rng(h32(G.M.seed, key, tag, Math.floor((G.M.day - G.P.startDay) / 63))).u() - 0.5));   // 실사 전에는 ±15% 어림값
  MM.maList = function (G) { const { M, P } = G, W = W_(P), out = [], myMk = {}; cos(P).forEach(c => { if (!c.dead && c.owner === 'me' && canPar(P, c)) myMk[c.mk] = 1; });
    for (const c of cos(P)) { if (c.dead || c.owner === 'me' || c.kind === 'store') continue; const key = 'c' + c.id, dd = ddOf(G, key), n = c.fin.length, h = MM.coHealth(c), v = mktVal(G, c);
      out.push({ key, t: 'co', name: c.name, mk: MK(c.mk).ko, mkk: c.mk, who: rname(G, c.owner), listed: !!c.listed, tick: c.tick, stage: MM.coStage(c).ko, h, sick: h.k >= 3, rev: n ? (dd ? ttm(c, 'rev') : fuzz(G, key, 'rev', ttm(c, 'rev'))) : 0, ni: n ? (dd ? ttm(c, 'ni') : null) : 0, val: c.listed || dd ? v : fuzz(G, key, 'val', v), exact: !!(c.listed || dd), fstake: c.own / c.shares, pats: (c.pats || []).length, dd: !!dd }); }
    for (const k in W.mk) { if (!myMk[k]) continue; const K = W.mk[k]; for (const n of K.npc) { if (n.sym) continue; const key = `n:${k}:${n.id}`, dd = ddOf(G, key), v = npcBase(K, n), rev = (n.share || 0) * K.size * (K.dm || 1);
      out.push({ key, t: 'npc', name: n.name, mk: MK(k).ko, mkk: k, who: MM.BIZ_STRAT[n.strat].ko + ' 전략', listed: false, stage: '기존 경쟁사', h: { ko: n.low >= 6 ? '점유율 급락' : '영업 중', t: n.low >= 6 ? 'bad' : 'ok', k: n.low >= 6 ? 3 : 0 }, sick: n.low >= 6, rev: dd ? rev : fuzz(G, key, 'rev', rev), ni: null, val: dd ? v : fuzz(G, key, 'val', v), exact: !!dd, fstake: 1, share: n.share || 0, q: n.Q - K.T, dd: !!dd }); } }
    return out; };
  /* 실사: 분석 포인트 2와 자문료. 정확한 장부, 숨은 부실, 파는 쪽의 기대 수준이 보인다. 여섯 달 동안 유효 */
  MM.maDDCost = (G, key) => { const T = tgt(G, key); return T ? Math.max(5e6, rnd(baseOf(G, T) * 0.003)) : 0; };
  MM.maDD = function (G, key) { const { M, P } = G, T = tgt(G, key); if (!T) return no('대상을 찾을 수 없습니다.'); if (ddOf(G, key)) return no('이미 실사를 마쳤습니다.'); const fee = MM.maDDCost(G, key); if ((P.ap || 0) < 2) return no('분석 포인트가 부족합니다 (2 필요).'); if (MM.availCash(P, M) < fee) return no(`자문료 ${big(fee)}원이 부족합니다.`);
    const S = seller(G, T); P.ap -= 2; MM.bizPay(G, 'me', fee); ma(P).dd[key] = { d: M.day, hid: S.hid, base: S.base }; return ok(`${T.name} 실사 완료 — ${S.hid ? `숨은 부실 ${big(S.hid)}원을 찾았습니다. 값을 그만큼 깎을 수 있습니다` : '숨은 부실은 없습니다'}`); };
  MM.maInfo = function (G, key) { const T = tgt(G, key); if (!T) return null; const { M, P } = G, dd = ddOf(G, key), S = seller(G, T), base = S.base, tr = ma(P).tr[key], q = Math.floor((M.day - P.startDay) / 63), tries = tr && tr.q === q ? tr.n : 0;
    const o = { T, key, name: T.name, dd: !!dd, base: dd || (T.t === 'co' && T.c.listed) ? base : fuzz(G, key, 'val', base), exact: !!dd || (T.t === 'co' && !!T.c.listed), hid: dd ? S.hid : null, ask: dd ? rnd((base * S.m - S.hid) / 1e6) * 1e6 : null, refuse: dd ? S.refuse : null, sick: S.sick, tries, left: 3 - tries, fee: MM.maDDCost(G, key) };
    if (T.t === 'co') { const c = T.c, n = c.fin.length; Object.assign(o, { c, fstake: c.own / c.shares, cash: dd ? c.cash : null, debt: dd ? c.debt : null, rev: n ? (dd ? ttm(c, 'rev') : fuzz(G, key, 'rev', ttm(c, 'rev'))) : 0, ni: dd && n ? ttm(c, 'ni') : null, dcap: dd ? debtCap(c) : null, execs: dd ? Object.keys(c.execs).filter(r => c.execs[r]).map(r => ({ role: r, name: c.execs[r].name, ab: c.execs[r].ab })) : null, prods: c.prods.filter(p => p.alive).map(p => ({ name: p.name, q: p.Q - c.mkt.T, share: p.share })), pats: (c.pats || []).map(p => MM.techNode(p.tech).ko), lab: c.lab ? c.lab.lv : 0 }); }
    else { const K = T.K, n = T.n; Object.assign(o, { share: n.share || 0, q: n.Q - K.T, B: n.B, rev: dd ? (n.share || 0) * K.size * (K.dm || 1) : fuzz(G, key, 'rev', (n.share || 0) * K.size * (K.dm || 1)), strat: MM.BIZ_STRAT[n.strat].ko }); }
    return o; };
  const debtCap = c => { const e = c.fin.length ? ttm(c, 'ni') + ttm(c, 'dep') + ttm(c, 'int') + ttm(c, 'tax') : 0; return Math.max(0, rnd(3 * e - c.debt)); };   // 차입 인수로 대상 회사에 더 얹을 수 있는 빚: 연 영업현금의 3배까지

  /* ═════════ 제안과 협상 ═════════ */
  function buyerOf(G, b) { if (b === 'me' || b == null) return { me: 1, cash: MM.availCash(G.P, G.M), name: '나' }; const c = myCo(G, +b); return c && canPar(G.P, c) ? { c, cash: Math.max(0, c.cash), name: c.name } : null; }
  /* o: { key, buyer:'me'|회사 id, kind:'ctrl'|'part', pct(부분 지분), X(회사 전체 100% 기준 값), lev(차입 비중), swap(주식 교환 비중) } */
  MM.maPlan = function (G, o) { const T = tgt(G, o.key), B = buyerOf(G, o.buyer); if (!T || !B) return { err: '대상이나 인수 주체를 찾을 수 없습니다.' }; const X = rnd(+o.X); if (!(X > 0)) return { err: '값을 입력하세요.' };
    if (T.t === 'npc') { if (!B.c || B.c.mk !== T.mk) return { err: '기존 경쟁사는 같은 시장에 있는 내 회사만 인수할 수 있습니다.' }; if (T.K.npc.length <= 2) return { err: '경쟁사가 둘밖에 남지 않아 더는 인수할 수 없습니다.' }; const f = B.c.fin[B.c.fin.length - 1], sh = (f ? f.share : 0) + (T.n.share || 0); if (sh > 0.5) return { err: `인수하면 점유율이 ${pc(sh)}가 됩니다 — 50%를 넘는 결합은 공정거래 심사를 통과하지 못합니다.` };
      const D = rnd(X * clamp(+o.lev || 0, 0, 0.6)), lim = Math.max(0, MM.bizLoanLimit(B.c) - B.c.debt); if (D > lim) return { err: `차입 한도를 넘습니다 (추가로 빌릴 수 있는 돈 ${big(lim)}원).` }; return { T, B, X, pay: X, D, S: 0, C: X - D, kind: 'npc', f: 1 }; }
    const c = T.c, ctrl = o.kind !== 'part', f = ctrl ? c.own / c.shares : clamp(+o.pct || 0, 0, 0.49); if (!ctrl && (!(f >= 0.05) || Math.floor(f * c.shares) >= c.own)) return { err: '부분 지분은 5%~49%, 창업자가 가진 주식 안에서만 살 수 있습니다.' }; if (ctrl && nCtrl(G.P) >= maxCo(G.P)) return { err: `거느릴 수 있는 회사는 ${maxCo(G.P)}개까지입니다.` }; if (ctrl && B.c && c.listed) return { err: '상장사의 경영권은 개인 자격으로만 인수할 수 있습니다.' };
    const pay = rnd(X * f), D = ctrl ? rnd(pay * clamp(+o.lev || 0, 0, 0.6)) : 0, S = ctrl && B.c ? rnd(pay * clamp(+o.swap || 0, 0, 0.5)) : 0; if (D > debtCap(c)) return { err: `대상 회사가 감당할 수 있는 빚을 넘습니다 (최대 ${big(debtCap(c))}원).` }; return { T, B, X, pay, D, S, C: pay - D - S, kind: ctrl ? 'ctrl' : 'part', f }; };
  MM.maOffer = function (G, o) {
    const { M, P } = G, pl = MM.maPlan(G, o); if (pl.err) return no(pl.err); const { T, B, X } = pl, A = ma(P), q = Math.floor((M.day - P.startDay) / 63), tr = A.tr[o.key] && A.tr[o.key].q === q ? A.tr[o.key] : (A.tr[o.key] = { q, n: 0 }); if (tr.n >= 3) return no('이번 분기에는 더 제안할 수 없습니다 — 세 번 거절당했습니다. 다음 분기에 다시 시도하세요.'); if (pl.C > B.cash) return no(`${B.me ? '주문 가능 현금' : B.name + '의 현금'}이 부족합니다 (현금으로 낼 돈 ${big(pl.C)}원).`);
    if (A.war && A.war.key === o.key) return no('경쟁 입찰이 진행 중입니다 — 먼저 응할지 물러설지 정하세요.');
    const S = seller(G, T), dd = ddOf(G, o.key), res = (pl.kind === 'part' ? S.base * Math.max(1.05, S.m * 0.9) : S.base * S.m - (dd ? S.hid : 0)) * (1 - (B.c && B.c.fx ? B.c.fx.nego : 0)), eff = X * (1 - 0.1 * (pl.pay ? pl.S / pl.pay : 0)); tr.n++;
    if (S.refuse && pl.kind !== 'part') return { ok: true, st: 'reject', msg: `${T.name}: 지금은 팔 생각이 없다고 합니다.${T.t === 'co' && T.c.listed ? ' 상장사이므로 공개매수로 주주들에게 직접 제안할 수 있습니다.' : ' 다음 분기에 사정이 달라질 수 있습니다.'}` };
    if (pl.kind === 'part' && !S.sick && eff < S.base * 1.05) return { ok: true, st: 'reject', msg: `${T.name}: 급하지 않아 지분을 헐값에 넘기지 않겠다고 합니다.` };
    if (eff >= res) return close(G, pl, dd, S);
    if (eff >= res * 0.85) { const ask = Math.ceil((res * 1.02) / 1e6) * 1e6, R = MM.rng(h32(M.seed, o.key, q, tr.n, 'war'));
      if (pl.kind === 'ctrl' && R.chance(0.2)) { const rv = M.rivals.filter(r => MM.VENTURE[r.k] && r.k !== T.c.owner && MM.rivalFin(G, r.k) > ask * pl.f * 1.2 && cos(P).filter(c => !c.dead && c.owner === r.k).length < 2)[0]; if (rv) { A.war = { key: o.key, k: rv.k, bid: rnd(ask * 1.03), d: M.day, plan: o }; return { ok: true, st: 'war', msg: `${MM.jo(rv.ko, '이', '가')} ${T.name} 인수전에 뛰어들었습니다 — ${big(A.war.bid)}원(회사 전체 기준)을 불렀습니다. 한 달 안에 더 높이 부르지 않으면 넘어갑니다.` }; } }
      return { ok: true, st: 'counter', ask, msg: `${T.name}: 그 값으로는 어렵다고 합니다. ${big(ask)}원(회사 전체 기준)이면 응하겠다고 합니다.` }; }
    return { ok: true, st: 'reject', msg: `${T.name}: 한참 모자란 값이라며 거절했습니다.${dd ? '' : ' 실사를 하면 파는 쪽이 기대하는 값을 알 수 있습니다.'} (이번 분기 남은 제안 ${3 - tr.n}번)` };
  };
  /* 경쟁 입찰: 더 높이 부르면 내가 가져오고, 물러서면 라이벌이 가져간다 */
  MM.maWar = function (G, raise) { const P = G.P, A = ma(P), w = A.war; if (!w) return no('진행 중인 경쟁 입찰이 없습니다.'); const T = tgt(G, w.key); A.war = null; if (!T) return no('대상이 사라졌습니다.');
    if (!raise) { rivalTake(G, T.c, w.k, w.bid * 0.98, '경쟁 입찰'); return ok(`${T.name} 인수를 포기했습니다 — ${rname(G, w.k)}에게 넘어갔습니다`); }
    const o = Object.assign({}, w.plan, { X: rnd(w.bid * 1.05) }), pl = MM.maPlan(G, o); if (pl.err) { A.war = w; return no(pl.err); } if (pl.C > pl.B.cash) { A.war = w; return no(`현금이 부족합니다 (현금으로 낼 돈 ${big(pl.C)}원).`); } return close(G, pl, ddOf(G, w.key), seller(G, T)); };

  /* ═════════ 체결 ═════════ */
  function payFrom(G, B, C) { if (!(C > 0)) return; if (B.me) MM.bizPay(G, 'me', C); else { B.c.cash -= C; B.c.invst = (B.c.invst || 0) + C; } }
  function close(G, pl, dd, S) { const { M, P } = G, { T, B } = pl, A = ma(P); delete A.dd[T.key];
    if (pl.kind === 'npc') return closeNpc(G, pl, dd, S);
    const c = T.c, k0 = c.owner, who = rname(G, k0);
    if (pl.kind === 'part') { const n = Math.floor(pl.f * c.shares), by = B.me ? 'me' : B.c.id; c.own -= n; const e = c.inv.find(i => i.by === by && i.kind === 'stake'); if (e) { e.sh += n; e.amt += pl.pay; } else c.inv.push({ name: B.name, sh: n, d: M.day, amt: pl.pay, kind: 'stake', by });
      payFrom(G, B, pl.pay); MM.bizPay(G, k0, -pl.pay); A.hist.push({ d: M.day, name: c.name, how: '부분 지분', pay: pl.pay, f: pl.f }); news(G, c, `${B.me ? '개인 투자자' : B.name}, ${c.name} 지분 ${pc(pl.f)} 인수`, `${MM.jo(who, '이', '가')} 지분 일부를 ${big(pl.pay)}원에 넘겼다. 경영권은 그대로다.`, 1);
      return ok(`${c.name} 지분 ${pc(pl.f)}를 ${big(pl.pay)}원에 샀습니다 — 경영권은 없고 배당과 지분 가치를 얻습니다`, { st: 'accept', fx: 1 }); }
    /* 경영권 인수: 창업자 주식을 전부 산다. 차입분은 대상 회사가 빚을 내 나에게 주고, 그 돈으로 대금을 치른다 */
    if (pl.D > 0) { c.debt += pl.D; c.retained -= pl.D; }
    if (pl.S > 0) { const b = B.c, n = Math.max(1, Math.floor(pl.S / Math.max(1, MM.bizValue(P, M, b) / b.shares))); b.shares += n; b.inv.push({ name: who, sh: n, d: M.day, amt: pl.S, kind: 'swap', rid: k0 }); b.paidIn += pl.S; b.invst = (b.invst || 0) + pl.S; }
    payFrom(G, B, pl.C); MM.bizPay(G, k0, -(pl.C + pl.D)); take(G, c, B, pl.C + pl.S, k0);
    if (S.hid > 0) c.hid = { amt: S.hid, m: c.m + 2 + Math.floor(MM.rng(h32(M.seed, c.id, 'hidm')).u() * 5), known: dd ? 1 : 0 };
    A.hist.push({ d: M.day, name: c.name, how: B.me ? '경영권 인수' : `${B.name}의 자회사로 인수`, pay: pl.pay, f: pl.f, D: pl.D, S: pl.S });
    news(G, c, `${B.me ? '개인 투자자' : B.name}, ${c.name} 인수`, `${MM.jo(who, '이', '가')} 세운 ${MM.jo(c.name, '이', '가')} ${big(pl.pay)}원에 팔렸다(지분 ${pc(pl.f)}).${pl.D ? ` 대금 가운데 ${big(pl.D)}원은 ${MM.jo(c.name, '이', '가')} 진 빚으로 치렀다.` : ''}${pl.S ? ` ${big(pl.S)}원어치는 ${B.name} 주식으로 받았다.` : ''}`, 3); ach(G, 'acq1');
    return ok(`${MM.jo(c.name, '을', '를')} 인수했습니다 — ${big(pl.pay)}원${pl.D ? ` (그중 ${big(pl.D)}원은 대상 회사의 빚)` : ''}${pl.S ? ` (그중 ${big(pl.S)}원은 주식 교환)` : ''}`, { st: 'accept', fx: 1, cid: c.id });
  }
  /* 경영권이 넘어온다: 주인이 바뀌고, 임원들이 흔들린다 */
  function take(G, c, B, paid, k0) { const { M, P } = G; (c.exOwn = c.exOwn || []).push(k0); c.owner = 'me'; c.par = B.c ? B.c.id : 0; c.basis = B.c ? paid : 0; c.put = paid; c.got = 0; c.acq = { d: M.day, from: k0, paid }; c.auto = null; c.bpol = 'all';
    const by = B.me ? 'me' : B.c.id, e = c.inv.find(i => i.by === by && i.kind === 'stake'); if (e) { c.own += e.sh; if (B.c) c.basis += e.amt || 0; c.inv = c.inv.filter(i => i !== e); }   // 먼저 사 둔 소수 지분은 지배 지분에 합친다
    c.gw = B.c ? rnd(c.basis - (c.own / c.shares) * (c.paidIn + c.retained)) : 0;
    for (const x of subsOf(P, c)) x.owner = 'me';
    if (MM.talById) for (const r in c.execs) { const s = c.execs[r], t = s && s.tid && MM.talById(P, s.tid); if (t) { t.sat = clamp(t.sat - 10, 0, 100); t.hist.push({ d: M.day, x: `${c.name}의 주인이 바뀜` }); } }
    log(c, M.day, 'gold', `${B.me ? '내가' : MM.jo(B.name, '이', '가')} 경영권을 인수했습니다`); if (B.c) log(B.c, M.day, 'gold', `${c.name} 인수 — 자회사로 편입`); }
  /* 기존 경쟁사 흡수: 그 회사의 제품과 설비가 내 회사로 들어온다. 통합이 매끄럽지 않으면 고객 일부를 잃는다 */
  function closeNpc(G, pl, dd, S) { const { M, P } = G, { T, B } = pl, b = B.c, K = T.K, n = T.n, st = MM.BIZ_STRAT[n.strat], R = MM.rng(h32(M.seed, T.key, 'integ', M.day)), U = (K.size / 12 / K.pref) * (K.dm || 1), coo = b.execs.COO ? b.execs.COO.ab : 35, ceo = b.execs.CEO ? b.execs.CEO.ab : 35;
    const fail = R.chance(clamp(0.38 - (coo - 35) / 200 - (ceo - 35) / 300, 0.08, 0.4)), keep = fail ? 0.5 + 0.1 * R.u() : 0.78 + 0.14 * R.u(), units = Math.ceil((n.share || 0) * U * 1.15);
    if (pl.D > 0) { b.debt += pl.D; b.cash += pl.D; } b.cash -= pl.X; b.ppe += pl.X; b.cap += units; b.B = Math.max(b.B, n.B * 0.8);
    b.prods.push({ id: ++b.pseq, name: n.name, Q: n.Q, Tl: K.T, price: rnd(K.pref * st.p * n.adj), reach: +keep.toFixed(3), cum: units * 12, age: 12, st: '성숙', units: 0, rev: 0, cost: 0, uc: 0, share: 0, alive: 1, hist: [], d: M.day, dev: 0, by: null, acq: 1 }); b.st.launched = 1;
    K.npc = K.npc.filter(x => x !== n); b.oneoff = (b.oneoff || 0) + rnd(pl.X * 0.03) + (dd ? 0 : S.hid); ma(P).hist.push({ d: M.day, name: n.name, how: `${b.name}에 흡수`, pay: pl.X, f: 1, D: pl.D, S: 0, fail });
    log(b, M.day, fail ? 'bad' : 'gold', `${n.name} 인수 — ${big(pl.X)}원. ${fail ? '통합이 삐걱거려 고객의 절반 가까이를 잃었습니다' : `고객의 ${pc(keep)}를 이어받았습니다`}${!dd && S.hid ? ` · 인수 뒤에 드러난 부실 ${big(S.hid)}원` : ''}`);
    news(G, b, `${b.name}, 경쟁사 ${n.name} 인수`, `${MK(T.mk).ko} 시장의 ${MM.jo(n.name, '이', '가')} ${big(pl.X)}원에 ${b.name}에 넘어갔다. 제품과 설비는 ${MM.jo(b.name, '이', '가')} 이어받는다.`, 3); ach(G, 'acq1');
    return ok(`${MM.jo(n.name, '을', '를')} 인수했습니다 — ${fail ? '통합이 삐걱거려 고객을 많이 잃었습니다' : `고객의 ${pc(keep)}를 이어받았습니다`}${!dd && S.hid ? `. 실사를 하지 않아 숨은 부실 ${big(S.hid)}원을 떠안았습니다` : ''}`, { st: 'accept', fx: fail ? 0 : 1 }); }

  /* ═════════ 사업부 인수: 회사를 통째로 사지 않고 제품 하나와 그 설비만 떼어 온다 ═════════
     회사의 빚과 숨은 부실은 따라오지 않는다. 파는 쪽은 어려울 때 싸게 내놓고, 주력 사업은 잘 내놓지 않는다 */
  const qOf = G => Math.floor((G.M.day - G.P.startDay) / 63);
  function divOf(G, key, pid) { const T = tgt(G, key); if (!T || T.t !== 'co') return null; const c = T.c, ps = c.prods.filter(x => x.alive), p = ps.find(x => x.id === pid); if (!p || ps.length < 2) return null; const tot = ps.reduce((s, x) => s + (x.rev || 0), 0); return { T, key, c, p, w: tot > 0 ? (p.rev || 0) / tot : 1 / ps.length }; }
  const divBase = (G, D) => Math.max(1e7, (D.p.dev || 0) * 0.5, (D.p.rev || 0) * 12 * 0.4, Math.max(0, mktVal(G, D.c) - Math.max(0, D.c.cash) + D.c.debt) * D.w);   // 회사 값(현금 빼고 빚 더한 사업 가치)에서 이 제품의 매출 비중만큼. 갓 나온 제품은 개발비의 절반이 바닥
  function divSeller(G, D) { const R = MM.rng(h32(G.M.seed, D.key, D.p.id, qOf(G), 'div')), sick = MM.coHealth(D.c).k >= 3, core = D.w >= 0.6, base = divBase(G, D); return { base, sick, core, m: sick ? 0.6 + 0.25 * R.u() : core ? 1.5 + 0.3 * R.u() : 1.05 + 0.3 * R.u(), refuse: !sick && core && R.chance(0.6) }; }
  const divBuyers = (G, mk) => cos(G.P).filter(c => !c.dead && c.owner === 'me' && c.mk === mk && !c.hold);
  const divTry = (G, D) => { const A = ma(G.P), k = `d:${D.key}:${D.p.id}`, q = qOf(G); return A.tr[k] && A.tr[k].q === q ? A.tr[k] : (A.tr[k] = { q, n: 0 }); };
  MM.maDivList = function (G) { const out = []; for (const c of cos(G.P)) { if (c.dead || c.owner === 'me' || !divBuyers(G, c.mk).length) continue; const ps = c.prods.filter(x => x.alive); if (ps.length < 2) continue; const key = 'c' + c.id, dd = ddOf(G, key), h = MM.coHealth(c);
      for (const p of ps) { const D = divOf(G, key, p.id), v = divBase(G, D), r = (p.rev || 0) * 12, fk = key + ':' + p.id; out.push({ key, pid: p.id, name: p.name, co: c.name, who: rname(G, c.owner), mk: MK(c.mk).ko, mkk: c.mk, h, sick: h.k >= 3, core: D.w >= 0.6, w: D.w, share: p.share || 0, q: p.Q - c.mkt.T, rev: dd ? r : fuzz(G, fk, 'rev', r), val: dd ? v : fuzz(G, fk, 'val', v), exact: !!dd, dd: !!dd }); } }
    return out; };
  MM.maDivInfo = function (G, key, pid) { const D = divOf(G, key, pid); if (!D) return null; const { c, p } = D, dd = ddOf(G, key), S = divSeller(G, D), t = divTry(G, D), fk = key + ':' + p.id, r = (p.rev || 0) * 12, capMove = Math.min(c.cap, Math.ceil((p.units || 0) * 1.15));
    return { key, pid, name: p.name, co: c.name, who: rname(G, c.owner), mk: c.mk, dd: !!dd, base: dd ? S.base : fuzz(G, fk, 'val', S.base), exact: !!dd, rev: dd ? r : fuzz(G, fk, 'rev', r), share: p.share || 0, q: p.Q - c.mkt.T, price: p.price, units: p.units || 0, capMove, w: D.w, core: S.core, sick: S.sick, ask: dd ? Math.ceil((S.base * S.m) / 1e6) * 1e6 : null, refuse: dd ? S.refuse : null, left: 3 - t.n, fee: MM.maDDCost(G, key), buyers: divBuyers(G, c.mk).map(b => ({ id: b.id, name: b.name, cash: b.cash, room: Math.max(0, MM.bizLoanLimit(b) - b.debt) })) }; };
  /* o: { key, pid, buyer(내 회사 id), X(값), lev(내 회사가 빌려서 낼 비중) } */
  MM.maDivPlan = function (G, o) { const D = divOf(G, o.key, +o.pid); if (!D) return { err: '사업부를 찾을 수 없습니다 — 제품이 둘 이상인 회사만 사업부를 떼어 팝니다.' }; const b = myCo(G, +o.buyer); if (!b || b.hold || b.mk !== D.c.mk) return { err: '같은 시장에 있는 내 회사만 사업부를 넘겨받을 수 있습니다.' }; if (b.rehab && !b.rehab.ok) return { err: '회생 절차 중인 회사는 인수할 수 없습니다.' };
    const X = rnd(+o.X); if (!(X > 0)) return { err: '값을 입력하세요.' }; const f = b.fin[b.fin.length - 1], sh = (f ? f.share : 0) + (D.p.share || 0); if (sh > 0.5) return { err: `인수하면 점유율이 ${pc(sh)}가 됩니다 — 50%를 넘는 결합은 공정거래 심사를 통과하지 못합니다.` };
    const Dbt = rnd(X * clamp(+o.lev || 0, 0, 0.6)), lim = Math.max(0, MM.bizLoanLimit(b) - b.debt); if (Dbt > lim) return { err: `차입 한도를 넘습니다 (추가로 빌릴 수 있는 돈 ${big(lim)}원).` }; return { D, b, X, Dbt, C: X - Dbt }; };
  MM.maDivOffer = function (G, o) { const pl = MM.maDivPlan(G, o); if (pl.err) return no(pl.err); const { D, b, X } = pl, t = divTry(G, D); if (t.n >= 3) return no('이번 분기에는 더 제안할 수 없습니다 — 세 번 거절당했습니다. 다음 분기에 다시 시도하세요.'); if (pl.C > Math.max(0, b.cash)) return no(`${b.name}의 현금이 부족합니다 (현금으로 낼 돈 ${big(pl.C)}원).`);
    const S = divSeller(G, D), res = S.base * S.m * (1 - (b.fx ? b.fx.nego : 0)), dd = ddOf(G, o.key); t.n++;
    if (S.refuse) return { ok: true, st: 'reject', msg: `${D.c.name}: 「${D.p.name}」은 주력 사업이라 내놓지 않겠다고 합니다. 다음 분기에 사정이 달라질 수 있습니다.` };
    if (X >= res) return divClose(G, pl);
    if (X >= res * 0.85) { const ask = Math.ceil((res * 1.02) / 1e6) * 1e6; return { ok: true, st: 'counter', ask, msg: `${D.c.name}: 그 값으로는 어렵다고 합니다. ${big(ask)}원이면 「${D.p.name}」 사업을 넘기겠다고 합니다.` }; }
    return { ok: true, st: 'reject', msg: `${D.c.name}: 한참 모자란 값이라며 거절했습니다.${dd ? '' : ' 실사를 하면 파는 쪽이 기대하는 값을 알 수 있습니다.'} (이번 분기 남은 제안 ${3 - t.n}번)` }; };
  function divClose(G, pl) { const { M, P } = G, { D, b, X } = pl, c = D.c, p = D.p, R = MM.rng(h32(M.seed, 'divint', c.id, p.id, M.day)), coo = b.execs.COO ? b.execs.COO.ab : 35, ceo = b.execs.CEO ? b.execs.CEO.ab : 35;
    const fail = R.chance(clamp(0.3 - (coo - 35) / 200 - (ceo - 35) / 300, 0.06, 0.32)), keep = fail ? 0.55 + 0.1 * R.u() : 0.82 + 0.13 * R.u(), capMove = Math.min(c.cap, Math.ceil((p.units || 0) * 1.15)), ppeMove = c.cap > 0 ? Math.min(c.ppe, rnd((c.ppe * capMove) / c.cap)) : 0;
    const np = Object.assign({}, p, { id: ++b.pseq, reach: +(p.reach * keep).toFixed(3), hist: p.hist.slice(), acq: 1, by: null });
    c.cash += X; c.ppe -= ppeMove; c.cap -= capMove; c.retained += X - ppeMove; p.alive = 0; p.end = M.day; p.sold = 1;                       // 파는 쪽: 설비 장부가를 넘는 돈은 처분 이익
    if (pl.Dbt > 0) { b.debt += pl.Dbt; b.cash += pl.Dbt; } b.cash -= X; b.ppe += X; b.cap += capMove; b.B = Math.max(b.B, c.B * 0.8); b.prods.push(np); b.st.launched = 1; b.oneoff = (b.oneoff || 0) + rnd(X * 0.03);   // 사는 쪽: 치른 값이 그대로 설비·영업권
    ma(P).hist.push({ d: M.day, name: `${c.name} · ${p.name}`, how: `${b.name}의 사업부 인수`, pay: X, f: 1, D: pl.Dbt, S: 0, fail });
    log(b, M.day, fail ? 'bad' : 'gold', `${c.name}의 「${p.name}」 사업 인수 — ${big(X)}원, 생산능력 ${capMove.toLocaleString(KO)} 이전. ${fail ? '넘겨받는 과정이 삐걱거려 고객을 많이 잃었습니다' : `고객의 ${pc(keep)}를 이어받았습니다`}`); log(c, M.day, '', `「${p.name}」 사업을 ${b.name}에 ${big(X)}원에 넘겼습니다`);
    news(G, b, `${b.name}, ${c.name}의 「${p.name}」 사업 인수`, `${MK(c.mk).ko} 시장의 ${MM.jo(c.name, '이', '가')} 제품 하나와 그 설비를 ${big(X)}원에 넘겼다. 회사는 남은 사업을 이어 간다.`, 2); ach(G, 'div1');
    return ok(`${c.name}의 「${p.name}」 사업을 ${big(X)}원에 인수했습니다 — ${fail ? '넘겨받는 과정이 삐걱거려 고객을 많이 잃었습니다' : `고객의 ${pc(keep)}를 이어받았습니다`}`, { st: 'accept', fx: fail ? 0 : 1, cid: b.id }); }

  /* ═════════ 공개매수: 상장사 주주에게 직접 웃돈을 제안한다 ═════════ */
  MM.maTender = function (G, o) { const { M, P } = G, T = tgt(G, o.key), B = buyerOf(G, 'me'), A = ma(P); if (!T || T.t !== 'co' || !T.c.listed) return no('상장사만 공개매수할 수 있습니다.'); const c = T.c, q = Math.floor((M.day - P.startDay) / 63), tk = 't' + o.key; if (A.tr[tk] === q) return no('공개매수는 한 분기에 한 번만 할 수 있습니다.'); if (nCtrl(P) >= maxCo(P)) return no(`거느릴 수 있는 회사는 ${maxCo(G.P)}개까지입니다.`);
    const prem = clamp(+o.prem || 0, 0.05, 0.6), want = Math.floor(clamp(+o.pct || 0, 0.01, 1) * c.shares), R = MM.rng(h32(M.seed, o.key, q, 'tender')), acc = clamp(0.1 + 2.5 * prem + 0.08 * R.n(), 0, 0.95), n = Math.min(want, Math.floor(c.pub * acc)), px = c.listed.last * (1 + prem), cost = rnd(n * px); if (!(n > 0)) return no('응할 주식이 없습니다.'); if (cost > B.cash) return no(`주문 가능 현금이 부족합니다 (최대 ${big(want * px)}원이 필요할 수 있습니다).`);
    A.tr[tk] = q; MM.bizPay(G, 'me', cost); c.pub -= n; let e = c.inv.find(i => i.by === 'me' && i.kind === 'stake'); if (e) { e.sh += n; e.amt += cost; } else { e = { name: '나', sh: n, d: M.day, amt: cost, kind: 'stake', by: 'me' }; c.inv.push(e); }
    const k0 = c.owner, dy = W_(P).dyn[c.tick], np = Math.max(1, rnd(c.listed.last * (1 + prem * 0.4))); c.listed.last = np; if (dy) dy.last = np; if (M.assets[c.tick]) M.assets[c.tick].last = np; let msg = `공개매수 결과 ${n.toLocaleString(KO)}주(${pc(n / c.shares, 1)})를 주당 ${rnd(px).toLocaleString(KO)}원에 샀습니다.`;
    const held = (P.pos[c.tick] ? P.pos[c.tick].qty : 0), fin = MM.rivalFin(G, k0), sick = MM.coHealth(c).k >= 3;
    if (!sick && e.sh + held > c.shares * 0.2 && MM.rng(h32(M.seed, o.key, q, 'def')).chance(0.6)) { const nd = Math.min(c.pub, Math.floor((Math.max(0, fin) * 0.4) / np)); if (nd > 0) { c.pub -= nd; c.own += nd; MM.bizPay(G, k0, nd * np); msg += ` ${MM.jo(rname(G, k0), '이', '가')} 방어에 나서 ${pc(nd / c.shares, 1)}를 더 사들였습니다.`; } }
    if (e.sh + held > c.own) { const fs = c.own; c.inv.push({ name: rname(G, k0), sh: fs, d: M.day, amt: 0, kind: 'founder', rid: k0 }); c.own = 0; take(G, c, B, e.amt, k0); A.hist.push({ d: M.day, name: c.name, how: '공개매수로 경영권 확보', pay: cost, f: n / c.shares }); news(G, c, `${c.name}, 공개매수로 주인이 바뀌었다`, `개인 투자자가 주당 ${rnd(px).toLocaleString(KO)}원(웃돈 ${pc(prem)})에 주식을 사 모아 ${rname(G, k0)}보다 많은 지분을 확보했다. 창업자는 소수 주주로 남는다.`, 3); ach(G, 'acq1');
      return ok(msg + ` 창업자보다 많은 지분을 확보해 경영권을 가져왔습니다.`, { fx: 1, cid: c.id }); }
    news(G, c, `${c.name}에 공개매수`, `개인 투자자가 웃돈 ${pc(prem)}를 얹어 ${pc(n / c.shares, 1)}를 사들였다. 창업자 지분 ${pc(c.own / c.shares, 1)}에는 미치지 못했다.`, 2);
    return ok(msg + ` 내 지분 ${pc((e.sh + held) / c.shares, 1)}, 창업자 ${pc(c.own / c.shares, 1)} — 아직 경영권에는 못 미칩니다.`); };
  /* 소수 지분 처분: 상장사는 시장에, 비상장은 창업자에게 되판다 */
  MM.maStakeSell = function (G, cid, by) { const { M, P } = G, c = coOf(P, cid), i = c && !c.dead && c.inv.find(x => x.by === by && x.kind === 'stake'); if (!i) return no('가진 지분이 없습니다.'); const h = by === 'me' ? null : myCo(G, by); if (by !== 'me' && !h) return no('보유 회사를 찾을 수 없습니다.');
    const amt = rnd(c.listed ? i.sh * c.listed.last * 0.97 : (i.sh / c.shares) * MM.bizValue(P, M, c) * 0.9); if (c.listed) c.pub += i.sh; else { c.own += i.sh; if (c.owner !== 'me') MM.bizPay(G, c.owner, amt); } c.inv = c.inv.filter(x => x !== i);
    if (h) { h.cash += amt; h.invst = (h.invst || 0) - (i.amt || 0); h.retained += amt - (i.amt || 0); } else MM.bizPay(G, 'me', -amt); settle(G); return ok(`${c.name} 지분을 ${big(amt)}원에 팔았습니다 (산 값 ${big(i.amt || 0)}원)`); };

  /* ═════════ 합병: 같은 시장의 자회사를 모회사에 합친다 ═════════ */
  MM.maMergeCheck = function (G, subId) { const { M, P } = G, s = myCo(G, subId), p = s && s.par ? myCo(G, s.par) : null; if (!s || !p) return { err: '모회사 밑에 있는 자회사만 합병할 수 있습니다.' }; if (s.mk !== p.mk) return { err: '같은 시장의 회사끼리만 합병할 수 있습니다.' }; if (s.listed) return { err: '상장 자회사는 합병할 수 없습니다.' }; if (s.rehab && !s.rehab.ok) return { err: '회생 절차 중인 회사는 합병할 수 없습니다.' }; if ((s.lent || 0) > 0 || (s.owed || 0) > 0) return { err: '계열사 간 대여금을 먼저 정리하세요.' };
    const v = MM.bizValue(P, M, s), out = rnd((1 - s.own / s.shares) * v), cost = rnd(ttm(s, 'rev') * 0.04 + ttm(p, 'rev') * 0.01), coo = p.execs.COO ? p.execs.COO.ab : 35, ceo = p.execs.CEO ? p.execs.CEO.ab : 35, risk = clamp(0.35 - (coo - 35) / 200 - (ceo - 35) / 300, 0.08, 0.4), save = rnd(ttm(s, 'over') * 0.6);
    return { s, p, out, cost, risk, save, need: out, ok: p.cash >= out }; };
  MM.maMerge = function (G, subId) { const { M, P } = G, ck = MM.maMergeCheck(G, subId); if (ck.err) return no(ck.err); const { s, p } = ck; if (!ck.ok) return no(`소수 주주의 주식을 사들일 돈 ${big(ck.out)}원이 모회사에 없습니다.`);
    const R = MM.rng(h32(M.seed, s.id, p.id, 'merge')), fail = R.chance(ck.risk), keep = fail ? 0.7 : 0.94, W = W_(P);
    if (ck.out > 0) { p.cash -= ck.out; p.invst = (p.invst || 0) + ck.out; s.basis = (s.basis || 0) + ck.out; for (const i of s.inv) { const x = rnd((i.sh / s.shares) * MM.bizValue(P, M, s)); if (i.by === 'me') MM.bizPay(G, 'me', -x); else if (i.by) { const h = coOf(P, i.by); if (h && !h.dead) { h.cash += x; h.invst = (h.invst || 0) - (i.amt || 0); h.retained += x - (i.amt || 0); } } else if (i.rid) MM.bizPay(G, i.rid, -x); } s.inv = []; s.pub = 0; s.own = s.shares; }
    const E = s.cash + s.ppe + (s.invst || 0) - s.debt, basis = s.basis || 0, gw = basis - E; p.cash += s.cash; p.ppe += s.ppe + Math.max(0, gw); p.debt += s.debt; p.invst = (p.invst || 0) - basis; if (gw < 0) p.retained += -gw;
    for (const x of s.prods.filter(v => v.alive)) p.prods.push(Object.assign({}, x, { id: ++p.pseq, reach: +(x.reach * keep).toFixed(3), hist: x.hist.slice(), acq: 1 })); p.cap += s.cap; p.capQ = p.capQ.concat(s.capQ.map(q => ({ m: p.m + Math.max(1, q.m - s.m), u: q.u }))); p.B = Math.max(p.B, s.B * 0.8); if (s.prods.some(v => v.alive)) p.st.launched = 1; p.know = Math.max(p.know, s.know); p.lossCF = (p.lossCF || 0) + (s.lossCF || 0);
    if (s.lab && s.lab.lv) { p.lab = p.lab || { lv: 0, add: {} }; p.lab.lv = Math.max(p.lab.lv, s.lab.lv); Object.assign(p.lab.add, s.lab.add || {}); }
    for (const x of s.pats || []) { (p.pats = p.pats || []).push(Object.assign(x, { id: (p.patSeq = (p.patSeq || 0) + 1) })); if (W.tech && W.tech[x.tech]) W.tech[x.tech].cid = p.id; } for (const k in s.tk || {}) { p.tk = p.tk || {}; if (!p.tk[k] || p.tk[k].q < s.tk[k].q) p.tk[k] = s.tk[k]; } for (const k in s.rk || {}) { p.rk = p.rk || {}; p.rk[k] = Math.max(p.rk[k] || 0, s.rk[k]); }
    for (const x of s.res || []) if (x.st === 'run') { p.rk = p.rk || {}; p.rk[x.tech] = +Math.min(0.5, Math.max(p.rk[x.tech] || 0, x.prog * 0.4)).toFixed(3); x.st = 'stop'; } s.pats = []; if (p.pq || s.pq) p.pq = (p.pq || []).concat(s.pq || []);
    let moved = 0, left = 0; for (const r in s.execs) { const e = s.execs[r]; if (!e) continue; const t = e.tid && MM.talById ? MM.talById(P, e.tid) : null, slot = MM.BIZ_TEAM.includes(r) ? (MM.BIZ_TEAM.filter(z => p.execs[z]).length < MM.teamCap(p) ? MM.BIZ_TEAM.find(z => !p.execs[z]) : null) : p.execs[r] ? null : r; s.execs[r] = null;
      if (slot && !(fail && !e.self && R.chance(0.5))) { e.proj = 0; p.execs[slot] = e; if (t && t.emp) { t.emp.cid = p.id; t.emp.role = slot; t.emp.m0 = p.m; t.emp.term = p.m + 12; t.sat = clamp(t.sat - (fail ? 20 : 5), 0, 100); t.hist.push({ d: M.day, x: `합병으로 ${p.name} ${ro(MM.BIZ_ROLES[slot].ko)} 옮김` }); } moved++; } else left++; }
    p.oneoff = (p.oneoff || 0) + ck.cost; s.cash = 0; s.ppe = 0; s.debt = 0; s.invst = 0; s.paidIn = 0; s.retained = 0; s.basis = 0; s.dead = M.day; s.deadWhy = '합병'; P.biz.closed.push({ name: s.name, owner: 'me', d: M.day, how: `${p.name}에 합병`, put: s.put, got: 0 }); settle(G); if (MM.talSync) MM.talSync(G);
    log(p, M.day, fail ? 'bad' : 'gold', `${s.name} 합병 — ${fail ? '통합이 삐걱거려 고객과 사람 일부를 잃었습니다' : '통합이 순조롭습니다'}. 통합 비용 ${big(ck.cost)}원, 임원 ${moved}명 합류${left ? ` · ${left}명 이탈` : ''}`); news(G, p, `${p.name}, 자회사 ${s.name} 합병`, `두 회사가 하나가 됐다. ${fail ? '통합 과정에서 잡음이 나오고 있다.' : '제품과 설비, 연구 조직을 합친다.'}`, 2); ach(G, 'merge1');
    return ok(`${MM.jo(s.name, '을', '를')} ${p.name}에 합쳤습니다 — ${fail ? '통합이 삐걱거려 고객과 사람 일부를 잃었습니다' : '통합이 순조롭습니다'}`, { fx: fail ? 0 : 1 }); };

  /* ═════════ 특허로 회사를 세운다: 분사와 합작 ═════════ */
  MM.maSpinCheck = function (G, cid, pid) { const P = G.P, c = myCo(G, cid), p = c && (c.pats || []).find(x => x.id === pid); if (!p) return { err: '특허를 찾을 수 없습니다.' }; if (!canPar(P, c)) return { err: '이 회사는 자회사를 둘 수 없습니다 — 자회사의 자회사는 지주회사 아래에서만 둘 수 있습니다.' }; const n = MM.techNode(p.tech), mks = MM.TECH_TREES[n.tree].mk; if (!mks.length) return { err: '제품 시장에 바로 쓸 수 없는 기술입니다 — 라이선스나 매각으로 활용하세요.' }; if (p.lic.length) return { err: '이미 라이선스 계약이 있는 특허는 넘길 수 없습니다.' };
    const { M } = G, T = MM.TECH_TREES[n.tree], syms = Object.keys(M.cos).filter(s => T.sec[M.cos[s].sec] > 0 && M.assets[s] && M.assets[s].active), partner = syms.length ? M.assets[syms[h32(M.seed, c.id, p.id, 'jv') % syms.length]].ko : '해외 기업'; return { c, p, n, mks, val: MM.patValue(G, c, p), partner }; };
  /* jv=false 분사: 내 회사가 100% 자회사를 세우고 특허를 넘긴다. jv=true 합작: 상대 회사가 (특허 값 + 내 출자금)만큼 현금을 내고 절반을 갖는다 */
  MM.maSpin = function (G, cid, pid, o) { const { M, P } = G, ck = MM.maSpinCheck(G, cid, pid); if (ck.err) return no(ck.err); const { c, p, n } = ck, mk = ck.mks.includes(o.mk) ? o.mk : null; if (!mk) return no('이 기술을 쓸 수 있는 시장을 고르세요.'); if (nCtrl(P) >= maxCo(P)) return no(`거느릴 수 있는 회사는 ${maxCo(G.P)}개까지입니다.`);
    const cap = rnd(+o.cap); if (!(cap >= MK(mk).minCap)) return no(`출자금은 최소 ${big(MK(mk).minCap)}원입니다.`); const r = MM.bizFound(G, { mk, name: o.name, tick: o.tick, cap, par: c.id }); if (!r.ok) return r; const s = r.c, W = W_(P);
    c.pats = c.pats.filter(x => x !== p); c.tk = c.tk || {}; c.tk[n.k] = { q: p.q, src: 'own' }; s.pats = [Object.assign(p, { id: 1, mode: 'excl' })]; s.patSeq = 1; if (W.tech && W.tech[n.k]) W.tech[n.k].cid = s.id; s.know = Math.max(s.know, 0.3);
    if (o.jv) { const put = rnd(ck.val + cap); s.inv.push({ name: ck.partner, sh: s.shares, d: M.day, amt: put, kind: 'jv' }); s.shares *= 2; s.cash += put; s.paidIn += put; s.B = Math.max(s.B, 25); s.jv = ck.partner; }
    log(c, M.day, 'gold', `「${n.ko}」 특허로 ${o.jv ? `${MM.jo(ck.partner, '과', '와')} 합작회사` : '자회사'} ${s.name} 설립 — 출자 ${big(cap)}원`); log(s, M.day, 'gold', `「${n.ko}」 특허를 가지고 출발합니다${o.jv ? ` — ${MM.jo(ck.partner, '이', '가')} ${big(ck.val + cap)}원을 내고 지분 50%를 가집니다` : ''}`);
    news(G, s, o.jv ? `${c.name}·${ck.partner}, 합작회사 ${s.name} 설립` : `${c.name}, ${s.name} 분사`, `「${n.ko}」 기술을 ${MK(mk).ko} 시장의 제품으로 만들 회사다.`, 2);
    return ok(o.jv ? `${MM.jo(ck.partner, '과', '와')} 합작회사 ${MM.jo(s.name, '을', '를')} 세웠습니다 — 상대가 ${big(ck.val + cap)}원을 냈습니다` : `${MM.jo(s.name, '을', '를')} 분사했습니다`, { c: s, fx: 1 }); };

  /* ═════════ 라이벌도 산다 · 내 회사도 노린다 ═════════ */
  function rivalTake(G, c, k2, X, why) { const { M, P } = G, k0 = c.owner, f = c.own / c.shares, pay = rnd(X * f); MM.bizPay(G, k2, pay); MM.bizPay(G, k0, -pay); (c.exOwn = c.exOwn || []).push(k0); c.owner = k2; c.par = 0; c.basis = 0; c.put = pay; c.got = 0; c.acq = { d: M.day, from: k0, paid: pay }; c.auto = null;
    news(G, c, `${rname(G, k2)}, ${c.name} 인수`, `${rname(G, k0)}의 ${MM.jo(c.name, '이', '가')} ${big(pay)}원에 ${rname(G, k2)}에게 넘어갔다${why ? ` (${why})` : ''}.`, 3); W_(P).chron.push({ d: M.day, w: k2, m: `${c.name} 인수 — ${big(pay)}원`, t: 'gold', eid: null }); if (W_(P).chron.length > 260) W_(P).chron.shift(); }
  function rivalMonth(G, q, out) { const { M, P } = G, A = ma(P);
    for (const c of cos(P)) { if (c.dead || c.owner === 'me' || c.listed || !MM.VENTURE[c.owner] || MM.coHealth(c).k < 3 || c.fin.length < 12) continue; const R = MM.rng(h32(M.seed, c.id, q, 'rma')); if (!R.chance(0.25)) continue; const X = mktVal(G, c) * 0.7;
      const b = M.rivals.filter(r => r.k !== c.owner && MM.VENTURE[r.k] && MM.rivalFin(G, r.k) > X * (c.own / c.shares) * 1.5 && cos(P).filter(x => !x.dead && x.owner === r.k).length < 2)[0]; if (!b) continue;
      rivalTake(G, c, b.k, X, '부실기업 인수'); out.push({ t: '', k: 'biz', m: `${MM.jo(b.ko, '이', '가')} 어려워진 ${MM.jo(c.name, '을', '를')} 사들였습니다` }); if (A.dd['c' + c.id]) delete A.dd['c' + c.id]; } }
  /* 내 회사를 통째로 라이벌에게 넘긴다(적대적 인수 카드에서 쓴다). keep=true면 내 주식은 소수 지분으로 남는다 */
  function handOver(G, c, k2, px, keep) { const { M, P } = G, n = c.own, amt = rnd(n * px * 0.97), p = MM.bizParent(G, c);
    if (keep) { c.inv.push({ name: p ? p.name : '나', sh: n, d: M.day, amt: p ? c.basis || 0 : 0, kind: 'stake', by: p ? p.id : 'me' }); c.own = 0; c.basis = 0; }
    else { MM.bizPayOwner(G, c, -amt); MM.bizPay(G, k2, amt); if (p) { p.invst = (p.invst || 0) - (c.basis || 0); p.retained -= c.basis || 0; c.basis = 0; } c.got = (c.got || 0) + amt; }
    if (keep) { const fl = Math.min(c.pub, Math.floor(c.shares * 0.3)); c.pub -= fl; c.own = fl; MM.bizPay(G, k2, fl * px); }
    P.biz.closed.push({ name: c.name, owner: 'me', d: M.day, how: keep ? '경영권 상실' : '경영권 매각', put: c.put, got: c.got || 0 }); for (const x of subsOf(P, c)) x.owner = k2; (c.exOwn = c.exOwn || []).push('me'); c.owner = k2; c.par = 0; c.put = rnd(c.own * px); c.got = 0; c.auto = null; c.acq = { d: M.day, from: 'me', paid: amt };
    news(G, c, `${rname(G, k2)}, ${c.name} 경영권 확보`, keep ? `시장에서 주식을 사 모은 ${MM.jo(rname(G, k2), '이', '가')} 최대주주가 됐다.` : `창업자가 지분을 주당 ${rnd(px).toLocaleString(KO)}원에 넘겼다.`, 3); return amt; }
  MM.MA_CARDS = {
    raid: { cd: 48, urg: '긴급', on: (G, c, x) => { if (!c.listed || c.par || c.own / c.shares >= 0.5 || G.M.day < c.listed.lock) return null; const cap = c.shares * c.listed.last, rv = G.M.rivals.filter(r => MM.VENTURE[r.k] && MM.rivalFin(G, r.k) > cap * 0.3 && cos(G.P).filter(v => !v.dead && v.owner === r.k).length < 2)[0]; return rv && x.R.chance(0.03) ? { k: rv.k, prem: +(0.2 + 0.25 * x.R.u()).toFixed(2) } : null; },
      title: (c, x, s, G) => `${rname(G, s.k)}, ${c.name} 주식을 사 모으고 있다`,
      body: (c, x, s, G) => `${MM.jo(rname(G, s.k), '이', '가')} 시장에서 ${c.name} 주식을 사 모으며 경영권을 노리고 있습니다. 내 지분은 ${pc(c.own / c.shares, 1)}, 시장에 풀린 주식은 ${pc(c.pub / c.shares, 1)}입니다. 지분을 넘기면 주당 ${rnd(c.listed.last * (1 + s.prem)).toLocaleString(KO)}원(웃돈 ${pc(s.prem)})을 주겠다고 합니다. 법인 현금 ${big(c.cash)}원.`,
      o: [['자사주를 사들여 방어한다', (c) => `회사 현금 ${big(c.shares * 0.05 * c.listed.last * 1.1)}원으로 5%를 사서 없앤다 — 내 지분율이 오른다`, (G, c, x, s) => { const n = Math.min(c.pub, Math.floor(c.shares * 0.05)), cost = rnd(n * c.listed.last * 1.1); c.cash -= cost; c.retained -= cost; c.pub -= n; c.shares -= n; return `자사주 ${pc(n / (c.shares + n), 1)}를 사서 없앴습니다 — 내 지분 ${pc(c.own / c.shares, 1)}. ${MM.jo(rname(G, s.k), '이', '가')} 물러났습니다`; }, (c) => (c.cash < c.shares * 0.05 * c.listed.last * 1.1 ? '법인 현금 부족' : c.pub < c.shares * 0.05 ? '시장에 풀린 주식이 모자람' : '')],
        ['웃돈을 받고 경영권을 넘긴다', (c, x, s) => `내 몫 약 ${big(c.own * c.listed.last * (1 + s.prem) * 0.97)}원 — 회사는 내 손을 떠난다`, (G, c, x, s) => { const amt = handOver(G, c, s.k, c.listed.last * (1 + s.prem), false); settle(G); return `${c.name}의 경영권을 ${big(amt)}원에 넘겼습니다`; }],
        ['주주들을 믿고 버틴다', () => '열에 셋은 경영권을 빼앗긴다 — 그래도 내 주식은 남는다', (G, c, x, s) => { if (x.R.chance(0.3)) { handOver(G, c, s.k, c.listed.last * (1 + s.prem * 0.5), true); settle(G); return `${MM.jo(rname(G, s.k), '이', '가')} 최대주주가 되어 경영권을 가져갔습니다. 내 주식은 소수 지분으로 남았습니다`; } return `주주들이 창업자 편에 섰습니다 — ${MM.jo(rname(G, s.k), '이', '가')} 물러났습니다`; }]], def: c => (c.cash >= c.shares * 0.05 * c.listed.last * 1.1 && c.pub >= c.shares * 0.05 ? 0 : 2) }
  };

  /* ═════════ 감사 ═════════ */
  MM.maAudit = function (G) { const P = G.P, e = [];
    for (const c of cos(P)) { if (c.dead) continue; const p = c.par ? coOf(P, c.par) : null; if (c.par && (!p || p.dead || p.owner !== c.owner || (c.owner === 'me' && !canPar(P, p)) || (c.hold))) e.push(`${c.name}: 모회사 관계가 어긋남`); if (c.hold && (c.ppe || c.prods.length || c.cap)) e.push(`${c.name}: 지주회사에 사업 자산이 있음`);
      const want = subsOf(P, c).reduce((s, x) => s + (x.basis || 0), 0) + stakesOf(P, c.id).reduce((s, x) => s + (x.i.amt || 0), 0); if (Math.abs((c.invst || 0) - want) > 2) e.push(`${c.name}: 투자자산 ${rnd(c.invst || 0)} ≠ 자회사·지분 원가 ${rnd(want)}`);
      for (const i of c.inv) { if (i.by && i.by !== 'me') { const h = coOf(P, i.by); if (!h || h.dead || h.owner !== 'me') e.push(`${c.name}: 지분 보유 회사가 없음`); } if (i.rid && !rivalOf(G, i.rid)) e.push(`${c.name}: 없는 라이벌의 지분`); if (!(i.sh > 0)) e.push(`${c.name}: 0주 지분 기록`); }
      if (c.own < 0 || c.pub < 0) e.push(`${c.name}: 주식 수 음수`); }
    if (nCtrl(P) > Math.max(20, maxCo(P))) e.push('거느린 회사가 한도를 넘음'); return e; };

  /* ═════════ 하루 진행 ═════════ */
  const adv0 = MM.advance;
  MM.advance = function (G) { const { M, P } = G, ms = {}; cos(P).forEach(c => (ms[c.id] = c.m)); const res = adv0(G), out = [], A = ma(P), q = Math.floor((M.day - P.startDay) / 63);
    for (const c of cos(P)) { if (c.dead || ms[c.id] === undefined || c.m === ms[c.id]) continue;
      if (c.hid && c.m >= c.hid.m) { c.oneoff = (c.oneoff || 0) + c.hid.amt; const m = c.hid.known ? `실사에서 확인한 부실 ${big(c.hid.amt)}원을 정리했습니다` : `인수 전에 드러나지 않았던 부실 ${big(c.hid.amt)}원이 터졌습니다 — 실사를 했다면 값을 깎을 수 있었습니다`; log(c, M.day, c.hid.known ? '' : 'bad', m); if (c.owner === 'me') out.push({ t: c.hid.known ? '' : 'bad', k: 'biz', bid: c.id, pause: c.hid.known ? 0 : 1, m: `[${c.name}] ${m}` }); c.hid = null; } }
    if (A.war && M.day - A.war.d > 21) { const T = tgt(G, A.war.key), w = A.war; A.war = null; if (T) { rivalTake(G, T.c, w.k, w.bid * 0.98, '경쟁 입찰'); out.push({ t: 'bad', k: 'biz', pause: 1, m: `${MM.jo(rname(G, w.k), '이', '가')} ${MM.jo(T.name, '을', '를')} 가져갔습니다 — 한 달 안에 응하지 않았습니다` }); } }
    if (M.day >= P.startDay && A.rq !== q) { A.rq = q; rivalMonth(G, q, out); }
    settle(G); if (!P.ach || !P.ach.hold1) { const h = cos(P).find(c => c.hold && !c.dead && c.owner === 'me'); if (h && subsOf(P, h).length >= 2) ach(G, 'hold1'); }
    if (out.length) { res.out.push(...out); P.alerts = P.alerts.concat(out.map(e => ({ d: M.day, t: e.t, m: e.m, bid: e.bid || null }))).slice(-40); if (out.some(e => e.pause)) res.pause = true; }
    return res; };
})(typeof window !== 'undefined' ? window : globalThis);
