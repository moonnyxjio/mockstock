/* MARKET MASTERS — 엑시트 · 소유권과 경영권 · 매수자 자금 · 창업자 연대기 · 진단 보고.
   상장사는 「회사」를 파는 것이 아니라 「지분과 경영권」을 거래한다. 큰 물량은 시장이 한 번에 받아 주지 않고,
   사 줄 사람의 돈에는 한도가 있다. 지분과 경영권을 잃으면 그 회사는 더 이상 내 것이 아니다 — 새 주인 아래에서 계속 굴러간다. */
(function (root) {
  'use strict';
  const MM = root.MM, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), rnd = Math.round, KO = 'ko-KR';
  const big = v => { const a = Math.abs(v), s = v < 0 ? '-' : ''; return a >= 1e12 ? s + (a / 1e12).toFixed(2) + '조' : a >= 1e8 ? s + (a / 1e8).toFixed(a >= 1e10 ? 0 : 1) + '억' : s + rnd(a / 1e4).toLocaleString(KO) + '만'; };
  const h32 = (...xs) => { let h = 2166136261; for (const x of xs) { const s = String(x); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h = Math.imul(h ^ 0x9e3779b9, 2246822519); } return h >>> 0; };
  const ok = (msg, x) => Object.assign({ ok: true, msg }, x || {}), no = msg => ({ ok: false, msg });
  const cos = P => MM.ensureBiz(P).cos, coOf = (G, id) => cos(G.P).find(c => c.id === +id), W_ = P => MM.world(P), ttm = (c, k, n) => c.fin.slice(-(n || 12)).reduce((s, f) => s + (f[k] || 0), 0);
  const subsOf = (P, c) => cos(P).filter(x => !x.dead && x.par === c.id), allSubs = (P, c) => { const o = []; for (const s of subsOf(P, c)) o.push(s, ...allSubs(P, s)); return o; };
  const log = (c, d, t, m) => { c.log.push({ d, t, m }); if (c.log.length > 60) c.log.shift(); };
  const alert_ = (G, t, m) => { G.P.alerts = G.P.alerts.concat([{ d: G.M.day, t, m }]).slice(-40); };
  const news = (G, c, head, body, sev) => { const W = W_(G.P); W.cn = W.cn || []; W.cseq = (W.cseq || 0) + 1; W.cn.push({ id: 1e9 + W.cseq, d: G.M.day, type: 'corp', ct: 'ma', sev: sev || 2, head, body: body || '', syms: c && c.listed ? [c.tick] : [], cid: c ? c.id : null, owner: c ? c.owner : null }); if (W.cn.length > 300) W.cn.shift(); };
  MM.EX_CTL = 0.2; MM.EX_GONE = 0.05;        // 의결권 20% 아래: 석 달 안에 회복하지 못하면 경영권 상실 · 5% 아래: 곧바로 상실
  MM.EX_PE = ['한강프라이빗에쿼티', '북악캐피탈', '센트럴파트너스', '블루오션인베스트먼트', '남산크레딧펀드'];

  /* ═════════ 인수 자금 풀 ═════════ 기관·사모펀드가 한 해에 지분 인수에 쓸 수 있는 돈. 상장 시장 시가총액의 0.8%쯤이 해마다 채워지고 두 해 치까지 쌓인다.
     내 지분을 받아 주는 돈은 여기서 나온다 — 시가총액이 얼마든 이 돈보다 많이 한꺼번에 현금으로 바꿀 수는 없다 */
  const mcap = M => { let v = 0; for (const s of M.stocks) { const a = M.assets[s], c = M.cos[s]; if (a && a.active && c) v += (c.shares || 0) * a.last; } return v; };
  function st(G) { const P = G.P; if (!P.ex) P.ex = { seq: 0, log: [], pool: null }; if (!P.ex.pool) P.ex.pool = { cash: rnd(mcap(G.M) * 0.008), m: -1 }; return P.ex; }
  MM.exState = st; MM.exPool = G => { const U = mcap(G.M); return { cash: st(G).pool.cash, year: rnd(U * 0.008), max: rnd(U * 0.016), mcap: U }; };
  const newExt = (G, name, kind) => { const E = st(G), k = 'x' + (++E.seq), e = MM.extOwner(G, k); e.name = name; e.kind = kind; e.d = G.M.day; return k; };
  const adv = (G, c) => { const dy = W_(G.P).dyn[c.tick], v = dy ? dy.v.slice(-20) : []; return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0; };
  const posQ = (G, c) => (!c.par && G.P.pos[c.tick] ? G.P.pos[c.tick].qty : 0), votes = (G, c) => c.own + posQ(G, c);
  const mine = (G, c) => c && !c.dead && c.owner === 'me';
  const rec = (G, c, how, x) => { const E = st(G); E.log.push(Object.assign({ cid: c.id, name: c.name, d: G.M.day, how }, x || {})); if (E.log.length > 120) E.log.shift(); };
  /* 증권계좌로 옮기기 / 되가져오기 (한도 없이, 내부용). 평가액만큼 입출금으로 처리해 투자 수익률을 흐리지 않는다 */
  function toBroker(G, c, n) { const { M, P } = G, v = rnd(n * c.listed.last), nw = MM.netWorth(P, M), nav = nw > 0 ? nw / P.units : 1000, p = P.pos[c.tick] || (P.pos[c.tick] = { qty: 0, cost: 0, since: M.day, aq: 0, ac: 0, th: null, c0: { ph: M.macro.phase, r: M.macro.r, pi: M.macro.pi } }); c.own -= n; c.pub += n; p.qty += n; p.cost += v; P.netIn += v; P.units += v / nav; }
  function fromBroker(G, c) { const { M, P } = G, p = P.pos[c.tick]; if (!p || !(p.qty > 0)) return 0; const n = p.qty, v = rnd(n * c.listed.last), nw = MM.netWorth(P, M), nav = nw > 0 ? nw / P.units : 1000; delete P.pos[c.tick]; P.realized += v - p.cost;   /* 시가로 넘기므로 그때까지의 평가손익이 확정된다 — 빠지면 현금 + 취득가 = 넣은 돈 + 손익 식이 평가손익만큼 어긋난다 (8.6.22, 봇 시드 4에서 발견) */ P.netIn -= v; P.units = Math.max(1e-9, P.units - v / nav); c.own += n; c.pub -= n; P.orders.forEach(o => { if (o.sym === c.tick && o.st === 'open') { o.st = 'cancelled'; o.why = '출고'; o.dd = M.day; } }); return n; }

  MM.exInfo = function (G, id) { const { M, P } = G, c = coOf(G, id), L = c && c.listed; if (!c || !L) return null; const a = adv(G, c), v = votes(G, c), E = st(G);
    return { c, last: L.last, cap: c.shares * L.last, own: c.own, ownPct: c.own / c.shares, pos: posQ(G, c), votePct: v / c.shares, pubPct: c.pub / c.shares, lock: Math.max(0, L.lock - M.day), adv: a, advAmt: a * L.last, xs: MM.bizXs(c), depLeft: Math.max(0, Math.floor(c.shares * 0.02) - (L.depM === c.m ? L.depN || 0 : 0)), blkWait: L.blkM != null ? Math.max(0, 3 - (c.m - L.blkM)) : 0, warn: L.warn != null ? Math.max(0, 63 - (M.day - L.warn)) : null, pool: E.pool.cash, par: MM.bizParent(G, c), mine: mine(G, c) }; };

  /* ═════════ 1. 장내 매도 ═════════ 창업자 지분을 증권계좌로 옮겨 시장에서 판다. 한 달에 발행주식의 2%까지 */
  const dep0 = MM.bizDeposit; MM.bizDeposit = function (G, id, pct) { const c = coOf(G, id), L = c && c.listed; if (!L) return dep0(G, id, pct); if (L.depM !== c.m) { L.depM = c.m; L.depN = 0; } const lim = Math.floor(c.shares * 0.02) - L.depN; if (!(lim > 0)) return no('장내 매도용 입고는 한 달에 발행주식의 2%까지입니다 — 더 큰 물량은 블록딜이나 경영권 매각으로 넘기세요.'); const n0 = c.own, r = dep0(G, id, Math.min(+pct || 0.02, lim / c.shares)); if (r.ok) { L.depN += n0 - c.own; ctl(G, c, []); } return r; };

  /* 내 지분을 팔고 받은 돈을 주인(나 또는 모회사)에게 넣는다. 모회사는 장부가만큼 투자자산을 줄이고 차액을 이익으로 잡는다 */
  function settle(G, c, n, n0, net) { const p = MM.bizParent(G, c); if (p) { const cost = rnd(((c.basis || 0) * n) / n0); p.cash += net; p.retained += net - cost; p.invst = (p.invst || 0) - cost; c.basis = (c.basis || 0) - cost; } else { MM.bizPay(G, 'me', -net); c.got = (c.got || 0) + net; } return p; }

  /* ═════════ 2. 블록딜 ═════════ 장이 끝난 뒤 기관에 한꺼번에 넘긴다. 물량이 클수록 더 깎아 줘야 하고, 기관이 가진 돈까지만 팔린다 */
  MM.exBlockOffer = function (G, id, pct) { const { M } = G, c = coOf(G, id), L = c && c.listed; if (!L || !mine(G, c)) return { no: '내가 경영하는 상장사만 가능합니다.' }; if (M.day < L.lock) return { no: `보호예수 기간입니다 (${L.lock - M.day}거래일 남음).` }; if (L.blkM != null && c.m - L.blkM < 3) return { no: `블록딜은 분기에 한 번 할 수 있습니다 (${3 - (c.m - L.blkM)}개월 남음).` };
    pct = clamp(+pct || 0.05, 0.01, 0.3); const E = st(G), h = MM.coHealth(c).k; let n = Math.min(c.own, Math.floor(c.shares * pct)); if (!(n > 0)) return { no: '팔 지분이 없습니다.' };
    const disc = clamp(0.03 + 0.5 * (n / c.shares) + (h >= 3 ? 0.1 : h >= 2 ? 0.04 : 0) + (M.macro.y < -0.3 ? 0.03 : 0), 0.03, 0.4), px = Math.max(1, rnd(L.last * (1 - disc))); let capped = false; if (n * px > E.pool.cash) { n = Math.floor(E.pool.cash / px); capped = true; }
    if (n < c.shares * 0.005) return { no: `지금은 기관에 살 돈이 없습니다 (인수 자금 ${big(E.pool.cash)}원). 자금은 달마다 다시 채워집니다.` };
    const gross = n * px, net = rnd(gross * 0.99), after = (votes(G, c) - n) / c.shares; return { n, pct: n / c.shares, px, disc, gross, net, capped, after, lose: after < MM.EX_GONE, warn: after < MM.EX_CTL, by: '기관 투자자' }; };
  MM.exBlock = function (G, id, pct) { const { M } = G, c = coOf(G, id), o = MM.exBlockOffer(G, id, pct); if (!c || o.no) return no(o.no || '회사를 찾을 수 없습니다.'); const n0 = c.own, E = st(G); settle(G, c, o.n, n0, o.net); c.own -= o.n; c.pub += o.n; E.pool.cash -= o.gross; c.listed.blkM = c.m;
    log(c, M.day, 'gold', `블록딜 — ${o.n.toLocaleString(KO)}주(${(o.pct * 100).toFixed(1)}%)를 주당 ${o.px.toLocaleString(KO)}원(${(o.disc * 100).toFixed(1)}% 할인)에 기관에 매각`); news(G, c, `${c.name} 최대주주, 지분 ${(o.pct * 100).toFixed(1)}% 블록딜`, `시간외 대량매매로 ${big(o.gross)}원어치가 기관으로 넘어갔다. 할인율 ${(o.disc * 100).toFixed(1)}%.`, 2); rec(G, c, '블록딜', { amt: o.net, pct: o.pct, px: o.px }); const out = []; ctl(G, c, out);
    return ok(`${(o.pct * 100).toFixed(1)}%를 ${big(o.net)}원에 넘겼습니다 (할인 ${(o.disc * 100).toFixed(1)}%)${out.length ? ' — ' + out[0].m : ''}`, { fx: 1 }); };

  /* ═════════ 경영권 넘기기 ═════════ 회사는 사라지지 않는다. 새 주인(k)의 회사가 되어 계속 운영된다 */
  function hand(G, c, k, how, x) { const { M, P } = G; for (const s of allSubs(P, c)) { s.owner = k; s.auto = null; } (c.exOwn = c.exOwn || []).push('me'); P.biz.closed.push({ name: c.name, owner: 'me', d: M.day, how, put: c.put, got: c.got || 0 }); c.owner = k; c.par = 0; c.basis = 0; c.put = (x && x.paid) || 0; c.got = 0; c.auto = null; c.dpol = null; c.acq = { d: M.day, from: 'me', paid: (x && x.paid) || 0 }; if (c.listed) delete c.listed.warn;
    if (P.pend && P.pend.biz === c.id) P.pend = null; if (MM.talSync) MM.talSync(G); rec(G, c, how, x); }
  /* 경영권 상실: 남은 지분은 그대로 내 것이지만(증권계좌 또는 모회사의 단순 투자) 회사는 이사회가 뽑은 경영진이 맡는다 */
  function lose(G, c, why, out) { const { M } = G, p = MM.bizParent(G, c), k = newExt(G, c.name + ' 이사회', 'board'); if (c.own > 0) { if (p) { c.inv.push({ name: p.name, sh: c.own, d: M.day, amt: c.basis || 0, kind: 'stake', by: p.id }); c.own = 0; } else toBroker(G, c, c.own); }
    hand(G, c, k, '경영권 상실'); log(c, M.day, 'bad', `경영권 상실 — ${why}`); news(G, c, `${c.name}, 창업자 경영권 상실`, `${why}. 이사회가 전문경영인을 선임했다.`, 3); const m = `${c.name}의 경영권을 잃었습니다 — ${why}. 이제 이 회사를 직접 경영할 수 없습니다`; alert_(G, 'bad', m); if (out) out.push({ t: 'bad', k: 'biz', pause: 1, m }); }
  /* 의결권 점검: 내가 직접 가진 주식 + 증권계좌 보유분(직접 소유일 때) */
  function ctl(G, c, out) { const L = c.listed; if (!L || !mine(G, c) || c.ctr || G.M.day < L.lock) return; const f = votes(G, c) / c.shares;
    if (f < MM.EX_GONE) return lose(G, c, `의결권이 ${(f * 100).toFixed(1)}%로 줄었습니다`, out);
    if (f < MM.EX_CTL) { if (L.warn == null) { L.warn = G.M.day; const m = `${c.name}: 의결권이 ${(f * 100).toFixed(1)}%입니다 — 석 달 안에 20% 이상으로 되돌리지 못하면 이사회가 경영진을 바꿉니다`; alert_(G, 'bad', m); if (out) out.push({ t: 'bad', k: 'biz', pause: 1, m }); } else if (G.M.day - L.warn >= 63) lose(G, c, `의결권 ${(f * 100).toFixed(1)}% — 석 달 동안 20%를 회복하지 못했습니다`, out); }
    else if (L.warn != null) delete L.warn; }
  MM.exCtl = ctl; MM.exLose = lose; MM.exSubs = allSubs; MM.exVotes = (G, c) => votes(G, c);

  /* ═════════ 3 · 4. 경영권 매각 / 전량 매각과 은퇴 ═════════ 인수 후보가 값을 부른다. 웃돈은 사업에만 붙고(쌓아 둔 현금에는 붙지 않는다) 후보가 가진 돈만큼만 사 간다 */
  MM.exBids = function (G, id) { const { M, P } = G, c = coOf(G, id), L = c && c.listed; if (!L || !mine(G, c)) return { no: '내가 경영하는 상장사만 가능합니다.' }; if (M.day < L.lock) return { no: `보호예수 기간입니다 (${L.lock - M.day}거래일 남음).` }; if ((c.lent || 0) > 0 || (c.owed || 0) > 0) return { no: '계열사 간 대여금을 먼저 정리하세요.' }; if (!(c.own > 0)) return { no: '넘길 지분이 없습니다.' };
    const E = st(G), R = MM.rng(h32(M.seed, c.id, Math.floor(c.m / 3), 'ctl')), h = MM.coHealth(c).k, cap = c.shares * L.last, xsS = clamp(MM.bizXs(c) / Math.max(cap, 1), 0, 1), sh = c.fin.length ? c.fin[c.fin.length - 1].share : 0, n0 = c.own, K = c.mkt, bids = [];
    const mk = (name, kind, prem, own, pool, d) => { const pe = prem > 0 ? prem * (1 - xsS) : prem, px = Math.max(1, rnd(L.last * (1 + pe))), funds = own + pool, n = Math.min(n0, Math.floor(funds / px)), amt = n * px; bids.push({ name, kind, prem: pe, px, funds, own, n, pct: n / c.shares, amt, net: rnd(amt * 0.98), keep: n0 - n, full: n === n0, d, no: n / c.shares < MM.EX_CTL && n < n0 ? '자금이 모자라 경영권을 가질 만큼 사지 못합니다' : '' }); };
    const top = K.npc.slice().sort((a, b) => (b.share || 0) - (a.share || 0))[0];
    if (top) mk(top.name, 'strat', h >= 4 ? -(0.1 + 0.15 * R.u()) : h >= 3 ? -0.05 + 0.1 * R.u() : 0.18 + 0.2 * R.u() + Math.min(0.15, sh), rnd((top.share || 0) * K.size * 2.5), rnd(E.pool.cash * 0.5), '같은 시장의 경쟁사 — 사업을 합치려는 인수');
    mk(MM.EX_PE[h32(M.seed, c.id, 'pe') % MM.EX_PE.length], 'pe', h >= 3 ? -(0.15 + 0.15 * R.u()) : 0.08 + 0.14 * R.u(), 0, E.pool.cash, '사모펀드 — 몇 해 키워 되팔려는 인수');
    return { bids, n0, last: L.last, cap, xsS, h, pool: E.pool.cash }; };
  MM.exSell = function (G, id, i) { const { M, P } = G, c = coOf(G, id), o = MM.exBids(G, id); if (!c || o.no) return no(o.no || '회사를 찾을 수 없습니다.'); const b = o.bids[+i]; if (!b || b.no) return no(b ? b.no : '인수 후보를 찾을 수 없습니다.');
    const E = st(G), n0 = c.own, k = newExt(G, b.name, b.kind), p = settle(G, c, b.n, n0, b.net); E.pool.cash = Math.max(0, E.pool.cash - Math.max(0, b.amt - b.own));
    if (b.keep > 0) { if (p) { c.inv.push({ name: p.name, sh: b.keep, d: M.day, amt: c.basis || 0, kind: 'stake', by: p.id }); c.own = b.n; } else { toBroker(G, c, b.keep); } } c.own = b.n;
    hand(G, c, k, b.full ? '경영권 매각' : '경영권 매각 (일부 지분 남김)', { paid: b.amt, amt: b.net, pct: b.pct, px: b.px, by: b.name });
    log(c, M.day, 'gold', `경영권 매각 — ${b.name}에 ${(b.pct * 100).toFixed(1)}%를 주당 ${b.px.toLocaleString(KO)}원에`); news(G, c, `${b.name}, ${c.name} 경영권 인수`, `창업자가 지분 ${(b.pct * 100).toFixed(1)}%를 ${big(b.amt)}원에 넘기고 경영에서 물러났다.`, 3); const out = []; MM.grant(G, 'exit1', out);
    return ok(`${MM.jo(c.name, '을', '를')} ${b.name}에 넘겼습니다 — ${big(b.net)}원${b.keep > 0 ? ` · 남은 ${(b.keep / c.shares * 100).toFixed(1)}%는 ${p ? p.name + '의 단순 투자로' : '증권계좌에'} 남았습니다` : ''}`, { fx: 1, out }); };

  /* ═════════ 6. 공개매수와 상장폐지 ═════════ 시장에 풀린 주식을 웃돈을 주고 모두 사들여 비상장으로 돌아간다 */
  MM.exTenderOffer = function (G, id) { const { M, P } = G, c = coOf(G, id), L = c && c.listed; if (!L || !mine(G, c)) return { no: '내가 경영하는 상장사만 가능합니다.' }; if (M.day < L.lock) return { no: `보호예수 기간입니다 (${L.lock - M.day}거래일 남음).` };
    const R = MM.rng(h32(M.seed, c.id, Math.floor(c.m / 3), 'tob')), p = MM.bizParent(G, c), mineQ = posQ(G, c), n = c.pub - mineQ, prem = 0.25 + 0.15 * R.u(), px = Math.max(1, rnd(L.last * (1 + prem))), cost = rnd(n * px * 1.01), funds = p ? Math.max(0, p.cash) : MM.availCash(P, M);
    if (!(n > 0)) return { no: '시장에 풀린 주식이 없습니다.' }; return { n, pct: n / c.shares, px, prem, cost, funds, short: cost > funds, payer: p ? p.name : '내 투자 계좌', mineQ }; };
  MM.exTender = function (G, id) { const { M, P } = G, c = coOf(G, id), o = MM.exTenderOffer(G, id); if (!c || o.no) return no(o.no || '회사를 찾을 수 없습니다.'); if (o.short) return no(`${big(o.cost)}원이 필요합니다 (${o.payer} ${big(o.funds)}원).`);
    fromBroker(G, c); MM.bizPayOwner(G, c, o.cost); c.own += o.n; c.pub -= o.n; st(G).pool.cash += rnd(o.cost * 0.5); const dy = W_(P).dyn[c.tick], a = M.assets[c.tick]; if (dy) dy.gone = 1; if (a) a.active = false; P.orders.forEach(x => { if (x.sym === c.tick && x.st === 'open') { x.st = 'cancelled'; x.why = '상장폐지'; x.dd = M.day; } });
    c.delist = { d: M.day, px: o.px }; c.listed = null; c.mark = 0; log(c, M.day, 'gold', `공개매수 — 주당 ${o.px.toLocaleString(KO)}원(웃돈 ${(o.prem * 100).toFixed(0)}%)에 ${o.n.toLocaleString(KO)}주를 사들이고 상장폐지`); news(G, c, `${c.name}, 공개매수 뒤 자진 상장폐지`, `최대주주가 주당 ${o.px.toLocaleString(KO)}원에 잔여 지분을 모두 사들였다.`, 3); rec(G, c, '공개매수·상장폐지', { amt: -o.cost, pct: o.pct, px: o.px });
    return ok(`${MM.jo(c.name, '을', '를')} 비상장으로 되돌렸습니다 — ${big(o.cost)}원`, { fx: 1 }); };
  const ipo0 = MM.bizIpoStart; MM.bizIpoStart = function (G, id, a, b) { const c = coOf(G, id); if (c && c.delist) return no('자진 상장폐지한 회사는 다시 상장할 수 없습니다.'); return ipo0(G, id, a, b); };

  /* ═════════ 경영 권한 ═════════ 주인이 바뀐 회사는 내 회사 목록에서 빠지고, 화면의 경영 행동은 이 검사를 통과해야 한다 */
  MM.exCan = (G, id) => { const c = coOf(G, id); return !!c && c.owner === 'me'; };

  /* ═════════ 창업자 연대기 ═════════ 내가 세웠거나 인수했던 회사가 지금 어떻게 됐는지 */
  MM.exChron = function (G) { const { M, P } = G, E = st(G), W = W_(P);
    return cos(P).filter(c => !c.hold && (c.owner === 'me' || (c.exOwn || []).includes('me'))).map(c => { const first = c.exOwn && c.exOwn.length ? c.exOwn[0] : c.owner, mineNow = c.owner === 'me', n = c.fin.length, ex = E.log.filter(l => l.cid === c.id), cl = P.biz.closed.filter(x => x.name === c.name && x.owner === 'me').slice(-1)[0], r = M.rivals.find(x => x.k === c.owner), e = (W.ext || {})[c.owner];
      const got = ex.reduce((s, l) => s + (l.amt > 0 ? l.amt : 0), 0) + (c.sold ? c.sold.mine || 0 : 0);
      return { id: c.id, name: c.name, tick: c.tick, mk: MM.bizMk(c.mk).ko, d0: c.d0, founded: first === 'me', mine: mineNow, dead: c.dead || 0, why: c.deadWhy || '', st: c.dead ? (c.deadWhy === '매각' ? `${c.sold ? c.sold.by : ''}에 매각 · 흡수` : c.deadWhy || '정리') : mineNow ? '경영 중' : cl ? cl.how : '매각', owner: mineNow ? '나' : c.dead ? '' : r ? r.ko : e ? e.name : '', listed: !!c.listed, last: c.listed ? c.listed.last : 0, cap: c.dead ? 0 : c.listed ? c.shares * c.listed.last : MM.bizValue(P, M, c), rev: n ? ttm(c, 'rev') : 0, ni: n ? ttm(c, 'ni') : 0, share: n ? c.fin[n - 1].share : 0, h: c.dead ? null : MM.coHealth(c), exitD: mineNow ? 0 : cl ? cl.d : c.dead || 0, got, put: mineNow ? c.put : cl ? cl.put : 0, ex };
    }).sort((a, b) => b.d0 - a.d0); };

  /* ═════════ 진단 보고 ═════════ 순자산이 어디서 왔는지. 시가총액 · 평가 가치 · 지금 현금으로 바꿀 수 있는 돈을 구분한다 */
  MM.diag = function (G) { const { M, P } = G, w = MM.wealth(P, M), E = st(G), W = W_(P), pool = MM.exPool(G), yrs = (M.day - P.startDay) / 252, my = cos(P).filter(c => c.owner === 'me' && !c.dead);
    const coRow = c => { const n = c.fin.length, p = MM.bizParent(G, c); return { id: c.id, name: c.name, mk: c.mk, hold: !!c.hold, par: p ? p.name : '', months: c.m, listed: !!c.listed, stake: +(c.own / c.shares).toFixed(4), put: rnd(c.put || 0), got: rnd(c.got || 0), value: rnd(MM.bizValue(P, M, c)), myValue: rnd(MM.bizMyValue(P, M, c)), cap: c.listed ? rnd(c.shares * c.listed.last) : 0, rev12: n ? rnd(ttm(c, 'rev')) : 0, ni12: n ? rnd(ttm(c, 'ni')) : 0, share: n ? +c.fin[n - 1].share.toFixed(4) : 0, cash: rnd(c.cash), debt: rnd(c.debt), xs: rnd(MM.bizXs(c)), divAll: rnd(c.divAll || 0), auto: !!(c.auto && c.auto.on), health: c.hold ? '' : MM.coHealth(c).ko, saleNow: (() => { if (c.hold || p) return null; if (c.listed) { const o = MM.exBids(G, c.id); if (o.no) return null; const b = o.bids.filter(x => !x.no).sort((x, y) => y.net - x.net)[0]; return b ? { way: '경영권 매각', net: b.net, pct: +b.pct.toFixed(4) } : { way: '경영권 매각', net: 0, pct: 0 }; } const o = MM.bizSaleOffer(G, c.id); return o && !o.no ? { way: '회사 매각', net: o.mine, capped: !!o.capped } : null; })() }; };
    const rows = my.map(coRow), top = rows.filter(r => !r.par), cashable = top.reduce((s, r) => s + (r.saleNow ? r.saleNow.net : 0), 0);
    const src = { '시작 자본·입금 합계': rnd(P.netIn), '주식·채권 매매 실현손익': rnd(P.realized || 0), '배당·이자(세후)': rnd(P.income || 0), '그중 내 회사 배당': rnd(P.incomeC || 0), '회사에 넣은 돈(살아 있는 회사)': rnd(top.reduce((s, r) => s + r.put, 0)), '회사에서 꺼낸 돈(매각·상장 구주 매출 포함)': rnd(top.reduce((s, r) => s + r.got, 0)), '정리한 회사: 넣은 돈': rnd(P.biz.closed.filter(x => x.owner === 'me').reduce((s, x) => s + (x.put || 0), 0)), '정리한 회사: 받은 돈': rnd(P.biz.closed.filter(x => x.owner === 'me').reduce((s, x) => s + (x.got || 0), 0)) };
    return { app: 'MARKET MASTERS', kind: 'diag', v: 1, seed: M.seed, diff: P.cfg.diff, camp: P.cfg.camp, day: M.day, years: +yrs.toFixed(2), date: MM.dateOf(M.day),
      wealth: { total: rnd(w.total), fin: rnd(w.fin), cash: rnd(P.cash), biz: rnd(w.biz || 0), priv: rnd(w.priv || 0), hold: rnd(w.hold || 0), life: rnd(w.life || 0) },
      liquid: { '지금 현금': rnd(P.cash), '상장 주식·채권(시가)': rnd(w.fin - P.cash), '내 회사 평가 가치': rnd(w.biz || 0), '그중 지금 팔면 받을 돈(경영권·회사 매각 최고 제안)': rnd(cashable), '기관·사모펀드 인수 자금(지금)': pool.cash, '한 해에 채워지는 인수 자금': pool.year, '상장 시장 전체 시가총액': rnd(pool.mcap) },
      src, eq: P.eq.filter((e, i) => i % 252 === 0 || i === P.eq.length - 1).map(e => ({ d: e.d, nw: rnd(e.nw) })), cos: rows, closed: P.biz.closed.filter(x => x.owner === 'me').slice(-60), exits: E.log.slice(-60),
      markets: Object.values(W.mk).map(K => ({ k: K.k, size: rnd(K.size), growth: K.ge != null ? +K.ge.toFixed(4) : null, sat: K.sat != null ? +K.sat.toFixed(2) : null, npc: K.npc.length, mine: +my.filter(c => c.mk === K.k && c.fin.length).reduce((s, c) => s + c.fin[c.fin.length - 1].share, 0).toFixed(4) })),
      group: MM.grpCons && my.length ? (() => { const C = MM.grpCons(G, null); return C ? { n: C.n, assets: rnd(C.bs.assets), equity: rnd(C.bs.equity), rev: rnd(C.pl.rev), ni: rnd(C.pl.ni), myVal: rnd(C.myVal) } : null; })() : null,
      counts: { trades: P.trades.length, founded: cos(P).filter(c => (c.exOwn && c.exOwn.length ? c.exOwn[0] : c.owner) === 'me').length, alive: my.length, maxCo: MM.grpMax ? MM.grpMax(P) : 0 }, audit: MM.audit(P, M).concat(MM.bizAudit(P)).slice(0, 10) }; };

  /* ═════════ 감사 ═════════ */
  MM.exAudit = function (G) { const { P } = G, e = [], E = st(G), W = W_(P); if (!(E.pool.cash >= -1)) e.push('인수 자금 음수'); for (const c of cos(P)) { if (c.dead) continue; const s = c.own + c.pub + c.inv.reduce((a, i) => a + i.sh, 0); if (Math.abs(s - c.shares) > 0.5) e.push(`${c.name}: 주식 수 합계 불일치 ${s} / ${c.shares}`); if (c.own < 0 || c.pub < 0) e.push(`${c.name}: 음수 지분`); if (c.owner !== 'me' && !G.M.rivals.some(r => r.k === c.owner) && !(W.ext || {})[c.owner]) e.push(`${c.name}: 주인 없는 회사`); if (c.owner !== 'me' && c.auto && c.auto.on) e.push(`${c.name}: 남의 회사에 위임 설정이 남음`); if (c.par && !cos(P).some(x => x.id === c.par && x.owner === c.owner)) e.push(`${c.name}: 모회사와 주인이 다름`); } return e; };

  /* ═════════ 달마다 ═════════ */
  const adv0 = MM.advance; MM.advance = function (G) { const res = adv0(G), { M, P } = G; if (!P.biz) return res; const E = st(G), out = [], mth = Math.floor((M.day - P.startDay) / 21);
    if (E.pool.m !== mth) { E.pool.m = mth; const U = mcap(M); E.pool.cash = Math.min(U * 0.016, E.pool.cash + (U * 0.008) / 12); }
    for (const c of cos(P)) if (c.listed && c.owner === 'me' && !c.dead) ctl(G, c, out);
    if (out.length) { res.out.push(...out); if (out.some(e => e.pause)) res.pause = true; } return res; };
})(typeof window !== 'undefined' ? window : globalThis);
