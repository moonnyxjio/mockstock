/* MARKET MASTERS — THE HUMAN FACTOR H2-A: 개인 경제 (인물마다 개인 장부) + 근황 + 재산 이력 + 공개 범위
   등록소(js/people.js)의 사람들이 달마다 월급을 받고, 세금을 내고, 성격대로 쓰고 모으고, 남는 돈을 시장 지수에 넣거나 예금에 둔다.
   소득이 끊기면 저축을 헐고, 모자라면 빚을 지고, 빚을 못 버티면 파산하고, 다시 벌면 재기한다.
   원칙
   - 돈을 지어내지 않는다. 월급은 원래 엔진이 실제로 내는 연봉(회사 임원 c.execs · 교수 t.prof · 비서실 s.pay · 운용 책임자 m.pay)의 1/12이다.
     회사 · 플레이어 · 대학의 장부는 건드리지 않는다(그쪽은 이미 그 돈을 냈다) — 받는 쪽 기록이 생긴 것이다.
     투자 손익은 실제 시장 지수(M.idx.ALL)의 움직임뿐이다. 예금 · 대출 금리는 기준금리(M.macro.r)에서 나온다.
   - 처음 장부를 만들 때의 잔액(지금까지 살며 모은 돈)은 세계의 초기 조건이다: 나이 · 연봉 · 씀씀이에서 한 번 계산하고 장부에 「시작 잔액」으로 남긴다. 그 뒤로는 흐름만 있다.
   - 장부마다 보존식이 맞아야 한다: 현금 + 투자 − 빚 = 시작 잔액 + 번 돈 − 세금 − 쓴 돈 + 이자 + 투자 손익 + 탕감(MM.hfAudit).
   - 라이벌 · 플레이어는 개인 장부를 만들지 않는다 — 이미 자기 장부(M.rivals · P)가 있다. 같은 돈을 두 번 세지 않는다.
   - 모델 밖 일자리: 게임이 다루지 않는 회사에 다니는 사람(다른 집안 비서실로 옮긴 직원 · 경쟁 대학 교수)의 월급은 바깥 경제에서 들어온다. 진짜 노동시장은 H2-D.
   상태: P.hf.p[id].ac(장부) · .now(근황) · .wh(재산 이력). 설명: docs/human-factor-h2a.md */
(function (root) {
  'use strict';
  const MM = root.MM; if (!MM || !MM.hfX) return;
  const X = MM.hfX, YEAR = X.YEAR, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), rnd = Math.round, T = () => MM.HF_TXT;
  const SUBSIST = 1.5e6;                       // 한 달 최저 생활비
  /* 소득세: 플레이어와 같은 세법을 쓴다 — 개인 세제 엔진(js/ptax.js)의 종합과세 표(MM.PTAX.comp)와 기본 공제(MM.PTAX.base). 그 엔진이 없을 때만 아래 표 */
  const TAXB = [[1e8, 0.08], [5e8, 0.16], [30e8, 0.24], [100e8, 0.30], [Infinity, 0.35]], TAX0 = 2400e4;
  const taxY = y => { const B = (MM.PTAX && MM.PTAX.comp) || TAXB, base = MM.PTAX && MM.PTAX.base != null ? MM.PTAX.base : TAX0; let t = 0, lo = 0; y -= base; for (const [hi, r] of B) { if (y <= lo) break; t += (Math.min(y, hi) - lo) * r; lo = hi; } return t; };
  MM.hfTax = taxY;
  const idxNow = G => { const c = G.M.idx.ALL.c; return +c[c.length - 1].toFixed(4); };
  const drawdown = G => { const c = G.M.idx.ALL.c, n = c.length; let mx = 0; for (let i = Math.max(0, n - 252); i < n; i++) if (c[i] > mx) mx = c[i]; return c[n - 1] / mx - 1; };
  const baseRate = G => clamp(((G.M.macro && G.M.macro.r) || 3) / 100, 0, 0.2);
  const PX = (G, p) => p.px || X.extend(G, p);
  const eligible = p => p.id !== 'me' && !p.ref.rv && !p.stub && !!p.pers;
  /* 장부가 멈추는 사람: 소식이 끊긴 사람 · 업계를 떠난 사람, 그리고 「○○랩」 창업자 — 그 회사는 아직 장부가 없어(제품 시장의 경쟁자일 뿐) 벌이를 알 수 없다. 진짜 회사가 되면(H2-E) 이어진다 */
  const frozen = p => p.st === 'lost' || p.st === 'left' || p.st === 'dead' || p.role === 'founder';
  const tied = p => !!(p.me.mine || p.me.ex || p.me.alma);
  /* 씀씀이: 번 돈(최저 생활비 위)에서 쓰는 비율. 절제력이 낮고 과시욕이 높을수록 크다 — 1을 넘으면 버는 것보다 많이 쓴다 */
  const propOf = p => clamp(0.22 + 0.58 * (1 - p.px.thrift) + 0.3 * p.px.show, 0.2, 1.12);
  const investShare = p => clamp(0.1 + 0.8 * p.pers.risk, 0, 0.92);
  const bufferMonths = p => 2 + 6 * (1 - p.pers.risk);

  /* ═════════ 근황 ═════════ [날, 종류, 값] 최근 몇 건만 */
  function doing(G, p, k, x) { const L = p.now || (p.now = []); L.push(x == null ? [G.M.day, k] : [G.M.day, k, x]); const cap = tied(p) || p.ref.rv ? 8 : 3; while (L.length > cap) L.shift(); }
  /* 평소 생활비 안의 취미 — 돈이 따로 나가지 않는다. 같은 얘기를 연달아 하지 않는다 */
  function hobby(G, p, ok) { if (!ok || !p.likes || !p.likes.length || X.u01(G.M.seed, 'hfhb', p.id, G.M.day) >= 0.3) return; const L = p.now || [], last = L.slice().reverse().find(x => x[1] === 'hobby'), k = p.likes[X.h32(G.M.seed, p.id, G.M.day, 'hb') % p.likes.length];
    if (last && (last[2] === k && p.likes.length > 1 || G.M.day - last[0] < 60)) return; doing(G, p, 'hobby', k); }
  const PUBLIC_DO = { job: 1, unemp: 1, newjob: 1, found: 1, retire: 1, qret: 1, peak: 1, ms: 1 };   // 누구나 아는 일. 나머지는 아는 사이여야 들린다

  /* ═════════ 장부 열기 ═════════ */
  function open(G, p) {
    PX(G, p); const u = k => X.u01(G.M.seed, 'hfe', p.keys[0] || p.id, k), age = X.ageOf(G, p), pay = (p.aff && p.aff.pay) || 0, ref = pay || market(G, p) * 0.8 || 42e6, yrs = Math.max(0, age - 26), prop = propOf(p);
    const net = ref - taxY(ref), base = rnd(clamp(yrs * net * Math.max(0.04, 1 - prop) * 0.35 * (0.6 + 0.8 * u('o')), 2e6, 3e9) / 1e4) * 1e4, sh = base > 2e7 ? investShare(p) : 0, ix = idxNow(G);
    p.ac = { c: rnd(base * (1 - sh)), u: rnd(base * sh) / ix, ix, d: 0, l: rnd(SUBSIST + prop * Math.max(0, net / 12 - SUBSIST)), s: 0, sd: G.M.day, w: pay, f: { o: 0, w: 0, t: 0, s: 0, i: 0, g: 0, wo: 0 } };
    p.ac.f.o = p.ac.c + p.ac.u * ix; p.ac.f.g = 0;
    if (p.role === 'free' && !(p.me.alma && age <= 26)) { const mk = market(G, p); if (mk) p.ac.x = { pay: rnd(mk * 0.8 / 1e5) * 1e5, d: G.M.day }; }
    return p.ac;
  }
  const nwA = a => a.c + a.u * a.ix - a.d;
  /* 인재의 시장 몸값(인재 엔진의 희망 연봉) — 인재 시장에 나와 있는 사람은 어딘가(모델 밖)에서 그보다 조금 낮게 받고 일하는 중이다 */
  function market(G, p) { if (p.ref.tl == null || !MM.talWant) return 0; const w = X.talWhere(G.P, +p.ref.tl); return w ? MM.talWant(w.t) : 0; }

  /* ═════════ 한 달 ═════════ */
  function unpaidOffice(G) { const O = G.P.office; return !!(O && O.chron && O.chron.some(c => c.d > G.M.day - X.MON && /급여 체불/.test(c.m || ''))); }
  function tick(G, H, p) {
    const a = p.ac || open(G, p); if (frozen(p)) return; const px = PX(G, p), d = G.M.day, ix = idxNow(G), r = baseRate(G), me = tied(p);
    /* 1. 투자 평가 */
    if (a.u > 0) a.f.g += a.u * (ix - a.ix); a.ix = ix;
    /* 2. 소득 */
    let gross = 0;
    if (p.aff && p.aff.pay > 0 && (p.aff.mine || p.aff.t === 'co')) { gross = p.aff.pay / 12; if (p.aff.t === 'office' && unpaidOffice(G)) gross = 0; if (a.w && p.aff.pay >= a.w * 1.1 && a.wo === X.h32(p.aff.t, p.aff.id)) doing(G, p, 'raise', rnd((p.aff.pay / a.w - 1) * 100)); a.w = p.aff.pay; a.wo = X.h32(p.aff.t, p.aff.id); a.x = null; }
    else if (a.x) gross = a.x.pay / 12;
    else if (p.st === 'retired') gross = Math.min(0.35 * (a.w || 0), 36e6) / 12;   // 연금: 마지막 연봉의 35%, 연 3,600만 원까지(바깥 경제에서 들어온다)
    else if (p.st === 'active' && (p.role === 'none' || p.role === 'free')) {   // 직장을 떠난 사람 · 갓 졸업한 사람이 모델 밖에서 자리를 찾는다 — 능력이 좋고 젊을수록 빨리
      const sk = p.snap && p.snap.sk != null ? p.snap.sk / 100 : p.snap && p.snap.ab ? p.snap.ab / 100 : 0.5, ch = clamp(0.05 + 0.22 * sk - 0.004 * Math.max(0, X.ageOf(G, p) - 50), 0.02, 0.35);
      if (X.u01(G.M.seed, 'hfjob', p.id, d) < ch) { const pay = rnd(Math.max(30e6, (a.w || market(G, p) || 42e6) * (0.65 + 0.5 * X.u01(G.M.seed, 'hfjp', p.id, d))) / 1e5) * 1e5; a.x = { pay, d }; X.career(G, p, 'ext'); doing(G, p, 'newjob'); if (me) X.emit(G, H, 'hf_newjob', p, { pay: T().won(pay) }, 1); }
    }
    gross = rnd(gross); const tax = gross > 0 ? rnd(taxY(gross * 12) / 12) : 0, net = gross - tax;
    /* 3. 생활비: 형편이 좋아지면 금방 늘고, 나빠져도 천천히 준다(인내심이 있을수록 빨리 줄인다). 어려우면 최저 생활비로 */
    const prop = propOf(p), want = SUBSIST + prop * Math.max(0, net - SUBSIST);
    if (a.s >= 2) a.l = SUBSIST; else if (want > a.l) a.l += (want - a.l) * 0.3; else a.l += (want - a.l) * (0.03 + 0.09 * px.patience) * (net <= 0 ? 2 : 1);
    a.l = rnd(Math.max(SUBSIST, a.l)); let spend = a.l;
    /* 4. 충동 구매: 실제로 가진 돈에서 나간다 */
    if (a.s < 2 && a.c > a.l * 2 && X.u01(G.M.seed, 'hfsp', p.id, d) < 0.02 + 0.07 * px.impulse) { const amt = rnd(Math.min(a.c * 0.3, Math.max(net, a.l) * (0.6 + 2.4 * px.show)) / 1e4) * 1e4; if (amt >= 5e5) { spend += amt; const L = p.likes && p.likes.length ? p.likes : ['travel'], it = L[X.h32(G.M.seed, p.id, d, 'it') % L.length]; doing(G, p, 'splurge', it); if (me && amt >= 2e7) X.emit(G, H, 'hf_splurge', p, { item: T().likes[it] || it, amt: T().won(amt) }, 0); } }
    else hobby(G, p, a.s < 2);   // 평소 생활비 안의 취미 — 돈이 따로 나가지 않는다
    /* 5. 이자 */
    const ir = a.d > 0 ? rnd(a.d * (r + 0.045) / 12) : 0, dep = a.c > 0 ? rnd(a.c * Math.max(0, r - 0.01) / 12) : 0; spend += ir;
    a.c += net - spend + dep; a.f.w += gross; a.f.t += tax; a.f.s += spend; a.f.i += dep;
    /* 6. 폭락장: 인내심이 없으면 던지고, 배짱과 인내심이 있으면 더 산다 */
    const dd = drawdown(G), buf = a.l * bufferMonths(p);
    if (dd < -0.2) { if (a.u > 0 && px.patience < 0.35 && !a.pn) { const got = rnd(a.u * 0.6 * ix); a.u -= got / ix; a.c += got; a.pn = d; doing(G, p, 'panic'); } else if (!a.pn && p.pers.risk > 0.6 && px.patience > 0.5 && a.c > buf * 1.5) { const amt = rnd((a.c - buf) * 0.5); a.c -= amt; a.u += amt / ix; a.pn = d; doing(G, p, 'dip'); } }
    else if (dd > -0.08 && a.pn) delete a.pn;
    /* 7. 모자라면: 투자를 헐고 → 빚. 남으면: 빚부터 갚고 → 비상금 위는 투자 */
    if (a.c < 0) { const got = Math.min(-a.c, Math.floor(a.u * ix)); a.u = Math.max(0, a.u - got / ix); a.c += got; if (a.u * ix < 1 && a.u > 0) { a.f.g -= a.u * ix; a.u = 0; } if (a.c < 0) { if (a.s === 3) { a.f.s += a.c; a.c = 0; } else { if (a.d === 0) doing(G, p, 'debt'); a.d += -a.c; a.c = 0; } } }
    if (a.d > 0 && a.c > buf * 0.5) { const pay = Math.min(a.d, rnd(a.c - buf * 0.5)); a.d -= pay; a.c -= pay; if (a.d < 1) { a.d = 0; doing(G, p, 'paid'); } }
    if (a.d === 0 && a.c > buf * 1.2 && !a.pn) { const amt = rnd((a.c - buf) * investShare(p)); if (amt > 1e5) { if (a.u === 0 && !a.inv1) { a.inv1 = 1; doing(G, p, 'invest'); } a.c -= amt; a.u += amt / ix; } }
    /* 8. 형편: 0 괜찮음 · 1 빠듯함 · 2 어려움 · 3 파산(2년 동안 빚을 못 낸다) */
    const lim = gross > 0 ? gross * 12 * 0.6 : 1e7, s0 = a.s;
    if (a.s === 3) { if (d - a.sd >= YEAR * 2 && net > 0 && nwA(a) > 0) { a.s = 0; a.sd = d; doing(G, p, 'recover'); if (me) X.emit(G, H, 'hf_recovered', p, { yrs: X.yrsOf(G, a.bkD) }, 2); } }
    else if (a.d > lim * 2 || (a.d > lim && gross === 0 && a.s === 2 && d - a.sd >= X.MON * 6)) { const liq = rnd(a.u * ix); a.f.g += liq - a.u * ix; a.u = 0; a.c += liq; const pay = Math.min(a.d, a.c); a.c -= pay; a.d -= pay; a.f.wo += a.d; a.d = 0; a.s = 3; a.sd = d; a.bk = (a.bk || 0) + 1; a.bkD = d; doing(G, p, 'bankrupt'); X.remember(G, p, 'bankrupt', {}); if (me) X.emit(G, H, 'hf_bankrupt', p, {}, 2); }
    else if (a.d > lim) { if (a.s !== 2) { a.s = 2; a.sd = d; doing(G, p, 'distress'); if (me) X.emit(G, H, 'hf_distress', p, { debt: T().won(a.d) }, 2); } }
    else { const s = a.d > 0 || a.c + a.u * ix < a.l * 3 ? 1 : 0; if (s !== a.s) { a.s = s; a.sd = d; if (s === 1 && s0 === 0) doing(G, p, 'tight'); } }
    a.f.g = +a.f.g.toFixed(2);
    /* 9. 최고 기록 · 문턱 */
    const nw = nwA(a); if (nw > (a.hi || 0)) { a.hi = rnd(nw); a.hiD = d; }
    for (const m of [1e8, 1e9, 1e10, 1e11]) if (nw >= m && (a.ms || 0) < m) { a.ms = m; if (a.f.o < m) { doing(G, p, 'ms', m); if (me) X.emit(G, H, 'hf_milestone', p, { amt: T().won(m) }, 1); } }
  }

  /* ═════════ 재산 이력 ═════════ 분기마다, 만 원 단위. 60점이 차면 반으로 줄이고 간격을 두 배로 */
  function nwOf(G, p) { if (p.ref.rv) { const r = G.M.rivals.find(z => z.k === p.ref.rv); return r ? MM.rivalNW(G.M, r) : 0; } const w = MM.hfWealth(G, p.id); return w ? w.total : 0; }
  function sample(G, p) { const h = p.wh || (p.wh = { d: G.M.day, n: 1, k: 0, v: [] }); if (h.k++ % h.n) return; h.v.push(rnd(nwOf(G, p) / 1e4)); if (h.v.length > 60) { h.v = h.v.filter((_, i) => i % 2 === 0); h.n *= 2; } }

  /* ═════════ 플레이어를 향한 질투 · 애착 ═════════ 분기마다. 재산 차이와 함께한 세월이라는 사실에서 움직인다. 돈이 많다고 호감이 오르지 않는다 */
  function feelings(G, H, p, my) {
    if (!PX(G, p) || !(tied(p) || p.ref.rv)) return; const their = Math.max(1e6, nwOf(G, p)), e = X.tieOf(G, H, p.id, 'me'), D = X.dimsOf(e, p.id);
    const gap = clamp(Math.log10(Math.max(1, my) / their) / 2, 0, 1), peer = p.ref.rv ? 1 : p.me.mine ? 0.35 : 0.6, tEnvy = 100 * p.px.envy * gap * peer,   // 질투는 견줄 만한 사이에서 크다(라이벌 > 옛 동료 · 졸업생 > 지금 내 직원)
       envy = (D.envy || 0) + (tEnvy - (D.envy || 0)) * 0.2;
    const yrs = p.me.met != null ? (G.M.day - p.me.met) / YEAR : 0;   // 대화에서 쌓인 몫은 조회할 때 대화 엔진 값으로 더한다(MM.hfRel) — 여기 저장하지 않는다
    const tLove = clamp(yrs * 3.5 * (0.5 + p.pers.social / 2), 0, 100), love = (D.love || 0) + (tLove - (D.love || 0)) * 0.12;
    X.bump(e, p.id, { envy: envy - (D.envy || 0), love: love - (D.love || 0) }); if (!Object.keys(e.t).length) e.t.acq = { d: G.M.day };
  }

  /* ═════════ 라이벌의 근황 ═════════ 개인 장부는 없다 — 실제 운용 성과와 취미 */
  function rivalDoings(G, p) {
    const r = G.M.rivals.find(z => z.k === p.ref.rv); if (!r) return; const nav = r.nav, n = nav.length; p.rq = (p.rq || 0) + 1;
    if (p.rq % 3 === 0 && n > 64) { const q = nav[n - 1] / nav[n - 64] - 1; if (Math.abs(q) >= 0.08) doing(G, p, 'qret', rnd(q * 100)); }
    const nw = MM.rivalNW(G.M, r); if (nw > (p.hi || 0) * 1.25 && n > 252) { if (p.hi) doing(G, p, 'peak', rnd(nw)); p.hi = rnd(nw); } else if (!p.hi) p.hi = rnd(nw);
    hobby(G, p, true);
  }

  /* ═════════ 등록소에 붙이기 ═════════ */
  MM.hfHook.monthly.push(function (G, H, first) {
    H.eq = (H.eq || 0) + 1; const q = first || H.eq % 3 === 0, my = q ? MM.wealth(G.P, G.M).total : 0;
    for (const id in H.p) { const p = H.p[id]; if (p.stub) continue;
      if (p.ref.rv) { if (!first) rivalDoings(G, p); if (q) { sample(G, p); feelings(G, H, p, my); } continue; }
      if (!eligible(p) || (!p.ac && frozen(p))) continue; if (frozen(p) && p.ac) { if (p.wh) delete p.wh; if (p.now && p.now.length > 2) p.now = p.now.slice(-2); continue; }   /* 멈춘 장부는 가볍게 둔다 */
      if (first || !p.ac) { if (!p.ac) open(G, p); } else tick(G, H, p);
      if (q && tied(p)) { sample(G, p); feelings(G, H, p, my); } }
  });
  /* 상태가 바뀔 때: 장부가 따라간다 */
  MM.hfHook.state.push(function (G, H, p, prev, next, init) {
    if (!eligible(p)) return; const a = p.ac || open(G, p), a0 = prev.aff, a1 = p.aff;
    if (a1 && a1.t === 'runiv') a.x = { pay: a.w || 6e7, d: G.M.day };                                   // 경쟁 대학 교수 — 그 대학이 준다(모델 밖)
    else if (!a1 && p.st === 'active' && p.role === 'none' && a0 && /이직|스카우트|옮/.test(next.why || '')) a.x = { pay: rnd((a.w || 42e6) * 1.1 / 1e5) * 1e5, d: G.M.day };   // 다른 집으로 옮긴 직원
    else if (a1 || p.st !== 'active') a.x = null;
    if (init) return;
    if (a0 && !a1 && p.st === 'active' && !a.x) doing(G, p, 'unemp'); else if (a1 && (!a0 || a0.n !== a1.n)) doing(G, p, p.role === 'founder' ? 'found' : 'job', a1.n); else if (p.st === 'retired' && prev.st !== 'retired') doing(G, p, 'retire');
  });

  /* 재산 조회에 개인 장부를 더한다 — 임직원 주식(회사 주주 명부)과 겹치지 않는다 */
  const wealth0 = MM.hfWealth;
  MM.hfWealth = function (G, pid) {
    const out = wealth0(G, pid); if (!out) return out; const p = X.st(G.P).p[pid], a = p && p.ac; if (!a) return out;
    const ix = frozen(p) ? a.ix : idxNow(G); out.cash = a.c; out.inv = a.u * ix; out.debt = a.d; out.total += a.c + a.u * ix - a.d; out.tracked.push('account'); out.untracked = out.untracked.filter(k => k !== 'savings');
    if (!out.income && a.x) out.income = a.x.pay; return out;
  };

  /* 공개 범위: 0 모르는 사람 · 1 아는 사이 · 2 가까운 사이(또는 3년 넘게 내 사람) · 3 속을 터놓는 사이 */
  MM.hfLevel = function (G, pid) {
    const p = X.st(G.P).p[pid]; if (!p) return 0; if (pid === 'me') return 3; const R = MM.hfRel(G, pid, 'me'), r = R ? R.dims : {}, yrs = p.me.since != null ? (G.M.day - p.me.since) / YEAR : 0;
    let L = p.me.mine || p.me.ex || p.me.alma || p.me.met || p.role === 'rival' ? 1 : 0; if ((r.close || 0) + (r.trust || 0) >= 60 || (p.me.mine && yrs >= 3)) L = Math.max(L, 2); if ((r.close || 0) >= 50 && (r.trust || 0) >= 50) L = 3; return L;
  };
  const band = a => (a.s === 3 ? 'bk' : a.s === 2 ? 'hard' : a.d > 0 ? 'debt' : a.c + a.u * a.ix > a.l * 60 ? 'rich' : a.c + a.u * a.ix > a.l * 12 ? 'ok' : 'tight');
  MM.hfHook.view.push(function (G, H, p, V) {
    const L = (V.level = MM.hfLevel(G, p.id)), a = p.ac;
    V.now = (p.now || []).filter(x => PUBLIC_DO[x[1]] || L >= 1).filter(x => L >= 2 || !/^(distress|debt|tight|bankrupt|paid)$/.test(x[1]) || p.me.mine).slice().reverse().map(x => ({ d: x[0], k: x[1], x: x[2] }));
    V.hist = p.wh && (p.ref.rv || L >= 3) ? { d: p.wh.d, step: p.wh.n * 63, v: p.wh.v.map(x => x * 1e4) } : null; V.peak = p.ref.rv ? p.hi || null : a && L >= 3 ? a.hi || null : null;
    if (a) { const ix = frozen(p) ? a.ix : idxNow(G), gross = p.aff && p.aff.pay && (p.aff.mine || p.aff.t === 'co') ? p.aff.pay : a.x ? a.x.pay : 0;
      V.econ = { band: band(a), st: a.s, frozen: frozen(p), ext: !!a.x, bk: a.bk || 0, full: L >= 3, income: L >= 3 || p.me.mine ? gross : null };
      if (L >= 3) Object.assign(V.econ, { cash: a.c, inv: a.u * ix, debt: a.d, nw: a.c + a.u * ix - a.d, tax: gross ? taxY(gross) : 0, spend: a.l * 12, save: gross ? 1 - (taxY(gross) + a.l * 12) / gross : null, flow: Object.assign({}, a.f) }); }
    if (V.relMe && L < 2) { V.relMe = { dims: Object.assign({}, V.relMe.dims, { envy: null, love: null }), types: V.relMe.types, mem: V.relMe.mem }; }
  });

  /* 감사: 장부마다 보존식, 음수 없음, 라이벌 · 나는 장부 없음 */
  MM.hfHook.audit.push(function (G, H, e) {
    for (const id in H.p) { const p = H.p[id], a = p.ac; if (!a) continue; if (id === 'me' || p.ref.rv) { e.push(`${p.name}: 개인 장부가 있으면 안 됨(자기 장부가 따로 있음)`); continue; }
      const lhs = a.c + a.u * a.ix - a.d, f = a.f, rhs = f.o + f.w - f.t - f.s + f.i + f.g + f.wo, tol = 50 + 1e-9 * (Math.abs(f.o) + f.w + f.s);
      if (!(Math.abs(lhs - rhs) <= tol)) e.push(`${p.name}: 개인 장부 보존식 어긋남 ${rnd(lhs)} ≠ ${rnd(rhs)}`);
      if (a.c < -1 || a.u < -1e-9 || a.d < -1 || !isFinite(lhs)) e.push(`${p.name}: 개인 장부 음수 · 오류 (현금 ${rnd(a.c)} · 빚 ${rnd(a.d)})`); if (a.l < SUBSIST - 1) e.push(`${p.name}: 생활비 오류`); }
  });

  /* 사건 선언 */
  const EV = {
    hf_distress: { vars: ['debt'], desc: '인연 있는 사람이 빚을 감당 못 하게 됨 (debt = 빚 크기 글)' }, hf_bankrupt: { vars: [], desc: '인연 있는 사람이 개인 파산' }, hf_recovered: { vars: ['yrs'], desc: '파산했던 사람이 재기 (yrs = 파산 뒤 햇수)' },
    hf_splurge: { vars: ['item', 'amt'], desc: '인연 있는 사람이 2,000만 원 넘는 충동 구매 (item = 취향 분야)' }, hf_milestone: { vars: ['amt'], desc: '인연 있는 사람의 개인 재산이 1억 · 10억 · 100억 · 1,000억을 처음 넘음' }, hf_newjob: { vars: ['pay'], desc: '직장을 떠났던 사람이 다른 곳(게임 밖 회사)에 자리를 잡음' }
  };
  Object.assign(MM.HF_EVENTS, EV); if (MM.cxDeclare) for (const k in EV) MM.cxDeclare(k, { bound: 'event', vars: EV[k].vars, desc: 'HUMAN FACTOR — ' + EV[k].desc });
  MM.hfEcon = { SUBSIST, propOf: (G, p) => (PX(G, p), propOf(p)), investShare, open, tick };   // 시험 · 다음 단계용
})(typeof window !== 'undefined' ? window : globalThis);
