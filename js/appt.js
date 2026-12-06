/* MARKET MASTERS — THE INNER CIRCLE · APPOINTMENTS & VIP ACCESS (A1 ~ A3)
   회장 개인의 일정 · 면담 · VIP 접근. 기존 INNER CIRCLE(비서실 · 패밀리오피스 · 저택 시설)과 따로 만든 층이고, 그쪽 코드를 고치지 않는다.
   A1 일정 달력: 내 면담 일정 + 게임에 이미 있는 날짜 있는 일(분기 승부 마감 · 주주총회 · 경매 교체 · 비서실 명령 기한 · 책임자 계약 · 시설 완공)을 한 달력에 모은다.
   A2 면담: NPC가 먼저 청한다 / 내가 청한다(비서가 있으면 조율) → 수락 · 거절 · 연기 · 대리 참석 · 충돌 → 참석 → 기록 · 후속 약속.
   A3 VIP 접근: 돈으로 사는 해금이 아니다. 순자산 · 기업 · 금융 · 산업 · 학술 · 평판 · 인맥 · 신뢰 · 이해관계 · 성격으로 상대가 판단하고, 거절하거나 다른 날을 부르거나 먼저 연락한다.
   지키는 것
   - 사람을 새로 만들지 않는다. 지금 게임에 실제로 있는 사람만 쓴다: 라이벌(rv:<키>) · 인재(tl:<id>). 공통 인물 ID(HUMAN FACTOR H1)가 생기면 키만 옮긴다 — 인물 능력치 · 생애는 여기에 두지 않는다.
   - 관계 수치는 대화 엔진(js/talk.js)의 P.dlg.x.rel 하나만 쓴다(없으면 P.appt.relx에 임시 보관). 여기에는 만남의 사실(횟수 · 약속 · 불참)만 남긴다.
   - 시장 난수(M.rs)를 쓰지 않는다. 시드 · 날짜 · ID 해시만 쓴다. 플레이어가 아무것도 하지 않으면 장부 · 시장 · 라이벌 결과가 바뀌지 않는다.
   - 면담만으로 돈 · 지분이 생기지 않는다. 실제 행동은 기존 엔진을 부른다: 분기 승부(MM.duelStart), 인재 조사 단계(t.known). 식사비는 개인 현금(MM.flow)에서 나가고 P.appt.led에 적는다.
   - 외부 AI API를 쓰지 않는다.
   상태: P.appt (옛 저장에는 없고 처음 쓸 때 만든다). 사건: P.icev 에 ap.* 로 남긴다(메신저 연결 지점 — MM.icAction이 ap.* 응답을 받는다). */
(function (root) {
  'use strict';
  const MM = root.MM; if (!MM || !MM.advance) return;
  const T = () => MM.AP_TXT, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), rnd = Math.round;
  const ok = (msg, x) => Object.assign({ ok: true, msg }, x || {}), no = msg => ({ ok: false, msg });
  const h32 = (...xs) => { let h = 2166136261; for (const x of xs) { const s = String(x); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h = Math.imul(h ^ 0x9e3779b9, 2246822519); } return h >>> 0; };
  const u01 = (...xs) => h32(...xs) / 4294967296;
  const MON = 21, WEEK = 5, QTR = 63;
  const OPEN = ['sent', 'counter', 'req', 'set', 'due'];           // 아직 끝나지 않은 상태
  const COOL = 42;                                                  // 거절당한 뒤 다시 청하기까지
  const TY = k => T().types[k];
  const fillT = (t, v) => t.replace(/\{(\w+)\}/g, (m, k) => (v[k] != null ? String(v[k]) : m));

  /* ═════════ 1. 상태 ═════════ */
  function st(G) {
    const P = G.P;
    if (!P.appt) P.appt = { v: 1, d0: G.M.day, seq: 0, items: [], hist: [], rec: {}, cool: {}, fu: [], seen: { ir: {}, forum: -1 }, led: [], paid: 0, stat: { done: 0, miss: 0, cancel: 0, forum: 0, proxy: 0 }, cfg: { autoProxy: 0 }, relx: {} };
    const A = P.appt; if (!A.cfg.stop) A.cfg.stop = 'must'; if (!A.cfg.sec) A.cfg.sec = { events: 'ask', people: 'ask', resched: 0 }; if (!A.intros) A.intros = {}; if (!A.recur) A.recur = {}; if (!A.pair) A.pair = {}; if (A.stat.host == null) A.stat.host = 0;   // 3차(8.6.30): 정기 약속 · 손님끼리의 일 · 내가 연 행사   // 2차(8.6.21): 멈춤 수준 · 비서 위임 · 소개
    return A;
  }
  MM.apState = st;
  const recOf = (A, key) => A.rec[key] || (A.rec[key] = { n: 0, last: -1, decl: 0, ref: 0, miss: 0, moves: 0, kept: 0, broke: 0, prom: null });
  const log = (G, it, m) => { it.log.push({ d: G.M.day, m }); if (it.log.length > 12) it.log.shift(); };
  const ev = (G, kind, it, data) => (MM.icEvent ? MM.icEvent(G, kind, it.who ? { src: 'appt', key: it.who.key, name: it.who.name, role: it.who.src } : null, Object.assign({ appt: it.id, type: it.type, day: it.day }, data || {})) : null);
  function close(G, it, s, m) { const A = st(G); it.st = s; it.end = G.M.day; if (G.P.icev) for (const e of G.P.icev.list) if (e.data && e.data.appt === it.id && Array.isArray(e.data.act) && !e.done) e.done = { d: G.M.day, act: 'closed', by: 'engine' };   /* 끝난 일정의 응답 단추가 메신저에 남지 않게 */ if (m) log(G, it, m); const i = A.items.indexOf(it); if (i >= 0) A.items.splice(i, 1); A.hist.push(it); if (A.hist.length > 150) A.hist.shift(); BC.d = -1; }
  const spend = (G, amt, kind) => { const A = st(G); MM.flow(G.P, G.M, -amt); A.paid += amt; A.led.push({ d: G.M.day, kind, amt: rnd(amt) }); if (A.led.length > 120) { const x = A.led.shift(); A.ledOld = (A.ledOld || 0) + x.amt; } };

  /* 관계: 대화 엔진의 저장소 하나만 쓴다 (js/talk.js relOf와 같은 모양 · 같은 범위). 대화 엔진이 없으면 P.appt.relx */
  const relStore = G => (MM.cxState ? MM.cxState(G.P).rel : st(G).relx);
  const relGet = (G, key) => relStore(G)[key] || { aff: 0, trust: 0, resp: 0, riv: 0, grudge: 0 };
  function relBump(G, key, fx) { if (!fx || !/^(rv|tl|of):/.test(key)) return; const S = relStore(G), r = S[key] || (S[key] = { aff: 0, trust: 0, resp: 0, riv: key.startsWith('rv:') ? 5 : 0, grudge: 0, n: 0 }); for (const k of ['aff', 'trust', 'resp', 'riv', 'grudge']) if (fx[k]) r[k] = clamp(r[k] + fx[k], -50, 100); }

  /* ═════════ 2. 사람 — 지금 게임에 실제로 있는 사람만 ═════════ */
  const cosOf = P => (P.biz && P.biz.cos) || [];
  const talList = P => (P.world && P.world.tal && P.world.tal.list) || [];
  const myCos = P => cosOf(P).filter(c => c.owner === 'me' && !c.dead);
  function person(G, key) {
    const { P, M } = G; if (!key) return null;
    if (key.startsWith('rv:')) { const r = M.rivals.find(x => x.k === key.slice(3)); if (!r) return null; const owns = cosOf(P).filter(c => c.owner === r.k && !c.dead), ps = (MM.PERSONA || {})[r.k] || {};
      return { key, src: 'rival', rk: r.k, name: r.ko, title: ps.title || r.style, style: r.style, age: ps.age || null, nw: MM.rivalNW ? MM.rivalNW(M, r) : 0, owns, cats: ['rival', 'investor'].concat(owns.length ? ['chair'] : []) }; }
    if (key.startsWith('tl:')) { const t = talList(P).find(x => x.id === +key.slice(3)); if (!t || t.gone) return null; const mine = !!(t.emp && myCos(P).some(c => c.id === t.emp.cid));
      return { key, src: 'talent', tid: t.id, name: t.name, title: (MM.TAL_FIELDS && MM.TAL_FIELDS[t.field] ? MM.TAL_FIELDS[t.field].ko : '인재'), age: rnd(t.age), known: t.known, mine, t, cats: ['talent'].concat(t.field === 'tech' ? ['researcher'] : []).concat(t.known >= 2 && t.goal === 'founder' ? ['founder'] : []) }; }
    return null;
  }
  MM.apPerson = person;
  /* 면담을 청할 수 있는 사람들: 라이벌 전원 + 조사된 인재(내 회사 직원 제외) 상위 24명 */
  function people(G) {
    const { P, M } = G, out = M.rivals.map(r => person(G, 'rv:' + r.k)).filter(Boolean);
    const tl = talList(P).filter(t => !t.gone && t.known >= 1).map(t => person(G, 'tl:' + t.id)).filter(p => p && !p.mine).sort((a, b) => b.t.pot - a.t.pot).slice(0, 24);
    return out.concat(tl);
  }
  MM.apPeople = people;
  const typesFor = p => (p.src === 'rival' ? ['meal', 'biz'].concat(p.owns.length ? ['ma'] : []) : ['talent', 'meal']);
  MM.apTypesFor = (G, key) => { const p = person(G, key); return p ? typesFor(p) : []; };
  const purposesFor = (p, type) => (type === 'ma' ? ['ma'] : type === 'talent' ? ['recruit', 'social', 'research'] : type === 'biz' ? ['social', 'jv', 'invest'] : p.src === 'rival' ? ['social', 'bet'] : ['social']);
  MM.apPurposes = (G, key, type) => { const p = person(G, key); return p ? purposesFor(p, type).map(k => Object.assign({ k }, T().purposes[k])) : []; };

  /* ═════════ 3. 내 위치(기초 수치) — 실제 게임 상태에서만 읽는다 ═════════ */
  const sc = v => (v > 0 ? clamp(20 * Math.log10(v / 1e8) + 20, 0, 100) : 0);   // 1억 20 · 10억 40 · 100억 60 · 1,000억 80 · 1조 100
  const BC = { d: -1, G: null, v: null };
  MM.apTouch = () => { BC.d = -1; };   /* 대학 거래 · 기부처럼 같은 날 지위 입력이 바뀌는 일이 부른다(js/acad4.js) */
  function basis(G) {
    if (BC.G === G && BC.d === G.M.day) return BC.v;
    const { P, M } = G, A = st(G), w = MM.wealth(P, M), mine = myCos(P); let bizV = w.hold || 0; for (const c of mine) { try { bizV += MM.bizValue(P, M, c); } catch (e) { } }
    const nwOf = r => (MM.rivalNW ? MM.rivalNW(M, r) : 0), rank = 1 + M.rivals.filter(r => nwOf(r) > w.total).length;
    const v = { nw: w.total, fin: w.fin, bizV, nco: mine.length, nlisted: mine.filter(c => c.listed).length, mks: new Set(mine.map(c => c.mk)), stores: !!(P.sb && P.sb.brands && P.sb.brands.length), acad: P.ac ? clamp(P.ac.rep || 0, 0, 100) : 0, rank,
      duelW: (P.st && P.st.duelW) || 0, years: Math.max(0, (M.day - (P.startDay || 0)) / 252), met: Object.keys(A.rec).filter(k => A.rec[k].n > 0).length };
    const nav = P.eq && P.eq.length ? P.eq[P.eq.length - 1].nav : 1000, myRet = nav / 1000 - 1, rkRet = 1 + M.rivals.filter(r => r.nav.length && r.nav[r.nav.length - 1] / 1000 - 1 > myRet).length;
    v.ret = myRet; v.rkRet = rkRet; v.perf = (P.eq || []).length < 63 ? 35 : clamp(100 - (rkRet - 1) * 11 + (myRet > 0 ? 5 : -10), 0, 100);   // 투자 실적: 시작 뒤 수익률 순위(라이벌 8명과 비교). 석 달이 안 되면 판단 보류(35)
    v.expert = clamp((P.lv || 1) * 3 + Math.max(0, ...Object.values(P.sk || {})) * 4 + (P.ac ? Math.min(20, (P.ac.papers || 0) / 3) : 0), 0, 100);   // 전문성 대용치: 레벨 · 가장 높은 능력치 · 대학 논문
    v.rep = clamp(45 + (rank === 1 ? 20 : rank <= 3 ? 10 : 0) + Math.min(15, v.duelW * 3) + Math.min(10, v.years * 2) - 8 * A.stat.miss - 3 * A.stat.cancel, 0, 100);
    /* 대학(js/acad4.js acPower): 학계 영향력 · 명성 · 신뢰는 대학의 실제 성과에서 온다. 대학이 없으면 예전 값 그대로 */
    if (MM.acPower) { const pw = MM.acPower(G); if (pw) { v.acad = pw.acad; v.rep = clamp(v.rep + pw.rep, 0, 100); v.acP = pw; } }
    BC.G = G; BC.d = M.day; BC.v = v; return v;
  }
  /* 사회적 지위(초청 명단에 오르는 정도). 평판 엔진(THE POWER GAME W1)이 생기면 rep 항을 그쪽 값으로 바꾼다 */
  MM.apStanding = function (G) { const B = basis(G), v = rnd(clamp(0.22 * sc(B.nw) + 0.15 * sc(B.bizV) + 0.1 * sc(B.fin) + 0.08 * B.acad + 0.2 * B.rep + 0.15 * B.perf + 0.1 * B.expert, 0, 100)), L = [[85, '최상위 VIP'], [65, 'VIP'], [45, '초청 명단'], [25, '알려진 투자자'], [0, '무명']].find(x => v >= x[0]);
    return { v, ko: L[1], parts: { nw: rnd(sc(B.nw)), biz: rnd(sc(B.bizV)), fin: rnd(sc(B.fin)), acad: rnd(B.acad), rep: rnd(B.rep), perf: rnd(B.perf), expert: rnd(B.expert) }, rank: B.rank, rkRet: B.rkRet, ac: B.acP || null }; };

  /* ═════════ 4. VIP 접근 판정 ═════════ 성격마다 무엇을 보는지가 다르다 (합 1) */
  const PERS = {
    value: { w: { perf: 0.2, rep: 0.15, trust: 0.2, intro: 0.1, stake: 0.1, net: 0.05, expert: 0.05, fin: 0.05, biz: 0.05, acad: 0.05 }, tone: 'formal', lavish: -1 },
    growth: { w: { biz: 0.25, ind: 0.15, expert: 0.15, perf: 0.1, stake: 0.1, trust: 0.1, intro: 0.05, nw: 0.05, net: 0.05 }, tone: 'frank', lavish: 1 },
    momo: { w: { perf: 0.35, stake: 0.2, fin: 0.1, nw: 0.1, trust: 0.1, rep: 0.05, intro: 0.05, net: 0.05 }, tone: 'tease', lavish: 1 },
    income: { w: { rep: 0.2, trust: 0.2, net: 0.15, perf: 0.15, fin: 0.1, intro: 0.1, biz: 0.05, stake: 0.05 }, tone: 'formal', lavish: 0 },
    macro: { w: { acad: 0.25, expert: 0.2, perf: 0.1, rep: 0.1, trust: 0.1, fin: 0.1, intro: 0.05, stake: 0.05, ind: 0.05 }, tone: 'formal', lavish: 0 },
    cmdty: { w: { ind: 0.25, biz: 0.2, stake: 0.1, perf: 0.1, trust: 0.1, rep: 0.05, nw: 0.05, net: 0.05, intro: 0.05, expert: 0.05 }, tone: 'frank', lavish: 1 },
    risk: { w: { rep: 0.2, trust: 0.2, perf: 0.2, fin: 0.1, intro: 0.1, acad: 0.05, expert: 0.05, net: 0.05, stake: 0.05 }, tone: 'formal', lavish: -1 },
    contra: { w: { stake: 0.3, trust: 0.15, perf: 0.15, intro: 0.1, net: 0.05, biz: 0.05, fin: 0.05, acad: 0.05, expert: 0.05, rep: 0.05 }, tone: 'frank', lavish: -1 }
  };
  const GOALW = {   // 인재: 그 사람의 목표가 무엇을 보는지를 정한다
    wealth: { nw: 0.3, biz: 0.2, perf: 0.15, trust: 0.15, rep: 0.1, net: 0.05, intro: 0.05 }, mastery: { acad: 0.3, expert: 0.25, ind: 0.1, biz: 0.1, rep: 0.1, trust: 0.1, intro: 0.05 },
    founder: { biz: 0.25, ind: 0.15, expert: 0.15, fin: 0.15, trust: 0.15, rep: 0.1, intro: 0.05 }, stability: { rep: 0.3, trust: 0.25, biz: 0.2, net: 0.1, nw: 0.1, intro: 0.05 }, fame: { rep: 0.3, biz: 0.2, nw: 0.15, acad: 0.1, ind: 0.1, trust: 0.1, perf: 0.05 }
  };
  MM.AP_PERS = PERS;
  const FKEYS = ['perf', 'expert', 'nw', 'biz', 'fin', 'ind', 'acad', 'rep', 'net', 'intro', 'trust', 'stake'];
  function stake(G, p, B) {
    const { P, M } = G;
    if (p.src === 'rival') { const r = M.rivals.find(x => x.k === p.rk), shared = Object.keys(P.pos || {}).filter(s => r.pos[s]).length, comp = p.owns.some(c => B.mks.has(c.mk)), rk = 1 + M.rivals.filter(x => x !== r && MM.rivalNW(M, x) > p.nw).length + (B.nw > p.nw ? 1 : 0);
      return clamp(Math.min(66, shared * 22) + (comp ? 30 : 0) + (Math.abs(rk - B.rank) <= 1 ? 15 : 0) + (P.duel && P.duel.k === p.rk ? 20 : 0), 0, 100); }
    return clamp((B.nco ? 40 : 0) + (P.ac && p.t.field === 'tech' ? 30 : 0) + (p.t.emp ? 0 : 20), 0, 100);
  }
  /* 성격에 따른 가감 — 실제 기록만 본다 */
  function quirk(G, p, B, rec) {
    if (p.src !== 'rival') return 0; const { P } = G, A = st(G), k = p.rk, d = (P.duels || {})[k] || { w: 0, l: 0 };
    if (k === 'value') return clamp(rnd(B.years * 2), 0, 10);
    if (k === 'growth') return B.nco ? 8 : -5;
    if (k === 'momo') return clamp((d.w - d.l) * 4, -8, 12);
    if (k === 'income') return clamp((rec.n || 0) * 3, 0, 9);
    if (k === 'macro') return P.ac ? 8 : -3;
    if (k === 'cmdty') return B.stores ? 8 : B.nco ? 3 : -4;
    if (k === 'risk') return -clamp(((rec.moves || 0) + (rec.miss || 0) * 2 + A.stat.cancel) * 5, 0, 20);
    if (k === 'contra') return B.rank === 1 ? -12 : B.nw < p.nw ? 10 : 0;
    return 0;
  }
  function access(G, key, type, by) {
    const p = person(G, key); if (!p) return null; const A = st(G), B = basis(G), rec = A.rec[key] || {}, rel = relGet(G, key), Ty = TY(type) || TY('meal'), s = {};
    s.nw = p.src === 'rival' ? clamp(50 + 25 * Math.log10(Math.max(B.nw, 1) / Math.max(p.nw, 1)), 0, 100) : sc(B.nw);
    s.biz = sc(B.bizV); s.fin = sc(B.fin); s.ind = clamp(B.nco * 18 + B.nlisted * 14 + (B.stores ? 10 : 0) + (B.acP ? B.acP.ind : 0), 0, 100); s.acad = B.acad; s.rep = B.rep;
    s.net = clamp((rec.n || 0) * 14 + B.met * 5 + A.stat.forum * 4 + (B.acP ? B.acP.net : 0), 0, 100);
    s.trust = clamp(45 + rel.aff + rel.trust + rel.resp * 0.5 - rel.grudge * 1.5 + (rec.kept || 0) * 4 - (rec.broke || 0) * 8, 0, 100);
    s.stake = stake(G, p, B); s.perf = B.perf; s.expert = B.expert;
    /* 소개: 내가 이미 만나서 사이가 괜찮은 다른 사람 수 + 누군가 이 사람에게 내 이야기를 해 뒀는가 */
    let friends = 0; for (const k in A.rec) { if (k === key || !(A.rec[k].n > 0)) continue; const r2 = relGet(G, k); if (r2.aff + r2.trust >= 8) friends++; } const told = A.intros[key] && A.intros[key].until > G.M.day;
    s.intro = clamp(friends * 35 + (told ? 40 : 0), 0, 100);
    const W = p.src === 'rival' ? (PERS[p.rk] || PERS.value).w : GOALW[p.t.goal] || GOALW.stability; let score = 0; for (const k of FKEYS) score += (W[k] || 0) * s[k];
    const pv = quirk(G, p, B, rec), pb = by ? protocol(by) : 0, total = score + pv + pb;
    let weak = null, gap = -1; for (const k of FKEYS) { const g = (W[k] || 0) * (100 - s[k]); if (g > gap) { gap = g; weak = k; } } if (pv <= -8) weak = 'pers';
    return { p, type, score: total, need: Ty.need, prob: 1 / (1 + Math.exp(-(total - Ty.need) / 7)), parts: FKEYS.map(k => ({ k, v: rnd(s[k]), w: W[k] || 0 })), pers: pv, proto: pb, weak, told: told ? A.intros[key].by : null };
  }
  MM.apAccess = access;

  /* ═════════ 5. 비서실 — 조율 · 사전 조사 · 대리 참석 ═════════ 비서실 상태(P.office)는 읽기만 한다 */
  const staff = G => ((G.P.office && G.P.office.staff) || []).filter(s => !s.leave);
  const coordCap = s => (s.role === 'chief' ? 4 : 3) + (s.trait === 'PERFECT_SECRETARY' ? 2 : 0);
  const coordLoad = (A, s) => A.items.filter(i => i.by === s.id).length;
  function coordinator(G) { const A = st(G); return staff(G).filter(s => (s.role === 'chief' || s.role === 'sec') && coordLoad(A, s) < coordCap(s)).sort((a, b) => b.sk - a.sk)[0] || null; }
  MM.apCoordinator = coordinator;
  const staffById = (G, id) => staff(G).find(s => s.id === id) || null;
  const protocol = s => rnd(clamp((s.sk - 40) / 7, 0, 8)) + (s.trait === 'PERFECT_SECRETARY' ? 2 : 0);          // 의전: 접근 점수에 더한다
  const leadOf = s => (s ? Math.max(1, rnd(4 * (1.3 - s.sk / 100)) - (s.trait === 'PERFECT_SECRETARY' ? 1 : 0)) : 5);   // 답을 받아 오기까지 걸리는 거래일
  const prepOf = s => (s ? rnd(15 * s.sk / 100) + (s.trait === 'PERFECT_SECRETARY' ? 3 : 0) : 0);                 // 사전 조사: 면담 품질에 더한다
  const slipP = (G, s) => (s ? clamp((1 - s.sk / 100) * 0.2 * (s.sat < 45 ? 2 : 1) * (staff(G).some(x => x.role === 'chief' && x.trait === 'CRISIS_MANAGER') ? 0.5 : 1), 0, 0.3) : 0);   // 일정 착오 확률
  /* 사전 조사 보고 — 실제 상태에서 읽는다. 담당 비서의 능력에 따라 보이는 것이 달라진다 */
  MM.apBrief = function (G, id) {
    const A = st(G), it = A.items.find(x => x.id === id) || A.hist.find(x => x.id === id); if (!it) return null; const s = it.by ? staffById(G, it.by) : null, out = { by: s ? s.name : null, sk: s ? rnd(s.sk) : 0, lines: [] };
    if (it.type === 'host') { const y = it.guests.filter(g => g.st === 'yes').map(g => g.name), n = it.guests.filter(g => g.st === 'no').map(g => g.name), w = it.guests.filter(g => g.st === 'inv').length; out.lines.push(`${it.placeKo} · ${T().tiers[it.tier]} · 예상 비용 ${man(hostCost(G, it.kind, it.tier, Math.max(1, y.length || it.guests.length), it.place === 'out'))}`); if (w) out.lines.push(`답을 기다리는 중: ${w}명`); if (y.length) out.lines.push(`참석: ${y.join(', ')}`); if (n.length) out.lines.push(`사양: ${n.join(', ')}`); return out; }
    if (it.ref && it.ref.deal != null) { const d = (G.P.priv.deals || []).find(x => x.id === it.ref.deal); if (d) out.lines.push(`${d.name} · ${d.field} · 기업가치 ${rnd(d.val / 1e8)}억 원 · 마감 ${MM.dateOf(d.exp)}`); return out; }
    const p = it.who && person(G, it.who.key); if (!p) return out; const { P, M } = G, rec = A.rec[p.key] || {};
    if (p.src === 'rival') { out.lines.push(`${p.name} · ${p.title} · ${p.style}`); if (rec.n) out.lines.push(`지금까지 ${rec.n}번 만남 · 마지막 ${MM.dateOf(rec.last)}`);
      if (s) { const r = M.rivals.find(x => x.k === p.rk), sh = Object.keys(P.pos || {}).filter(x => r.pos[x]).map(x => M.assets[x].ko || x); out.lines.push(`순자산 약 ${rnd(p.nw / 1e8).toLocaleString('ko-KR')}억 원`); if (sh.length) out.lines.push(`같이 들고 있는 종목: ${sh.slice(0, 4).join(', ')}`); if (p.owns.length) out.lines.push(`경영하는 회사: ${p.owns.map(c => c.name).slice(0, 3).join(', ')}`); }
      if (s && s.sk >= 60) out.lines.push(T().persNote[p.rk] || ''); if (s && (s.sk >= 75 || s.trait === 'PERFECT_SECRETARY')) out.tone = (PERS[p.rk] || {}).tone; }
    else { out.lines.push(`${p.name} · ${p.title} · ${p.age}세${p.t.emp ? ' · 재직 중' : ' · 소속 없음'}`); if (s && p.known >= 2 && MM.TAL_GOALS) out.lines.push(`목표: ${MM.TAL_GOALS[p.t.goal]}`); }
    out.lines = out.lines.filter(Boolean); return out;
  };

  /* ═════════ 6. 일정 충돌 ═════════ */
  /* 중요도: 2 = 협상 · 인수 · 내기 · 영입 · 추월당한 라이벌의 요청, 1 = 그 밖의 사람 만남, 0 = 행사(대리가 되는 자리) */
  const impOf = it => (it.type === 'host' ? 2 : !TY(it.type).person ? 0 : it.type === 'biz' || it.type === 'ma' || ['bet', 'recruit', 'ma'].includes(it.purpose) || it.whyK === 'rank_lost' ? 2 : 1);
  const stopFor = (A, it) => (A.cfg.stop === 'all' ? true : A.cfg.stop === 'important' ? impOf(it) >= 2 : A.cfg.stop === 'must' ? impOf(it) >= 1 : false);
  MM.apImp = impOf;
  const span = it => { const o = []; for (let i = 0; i < (TY(it.type).len || 1); i++) o.push(it.slot + i); return o; };
  function conflicts(G, day, slot, type, exceptId) { const want = span({ type, slot }); return st(G).items.filter(i => i.id !== exceptId && !i.proxy && (i.st === 'set' || i.st === 'due') && i.day === day && span(i).some(x => want.includes(x))); }
  MM.apConflicts = conflicts;
  /* 회사 일정(내 상장사 주주총회)과 겹치는가 — 막지는 않고 알린다 */
  function corpClash(G, day, slot) { if (slot !== 0 || !MM.govView) return null; for (const c of myCos(G.P)) { if (!c.listed) continue; try { const v = MM.govView(G, c.id); if (v && !v.ctr && G.M.day + v.left === day) return c.name; } catch (e) { } } return null; }
  const nextFree = (G, day, slot, type, id) => { for (let k = 0; k < 15; k++) if (!conflicts(G, day + k, slot, type, id).length) return day + k; return day; };

  /* ═════════ 7. 요청 만들기 ═════════ */
  function make(G, o) { const A = st(G); A.seq++; const it = Object.assign({ id: 'A' + A.seq, d0: G.M.day, moves: 0, by: null, proxy: null, log: [], res: null }, o); A.items.push(it); BC.d = -1; return it; }
  const busyWith = (A, key) => A.items.some(i => i.who && i.who.key === key);
  /* 내가 청한다. o: { key, type, purpose, day, slot, place } — 비서(비서실장 · 개인 비서)가 있으면 조율을 맡는다 */
  MM.apRequest = function (G, o) {
    const A = st(G), d = G.M.day, p = person(G, o.key); if (!p) return no('지금 연락할 수 없는 사람입니다.'); if (p.mine) return no('내 회사 직원입니다 — 회사 안에서 만나면 됩니다.');
    const Ty = TY(o.type); if (!Ty || !Ty.person || !typesFor(p).includes(o.type)) return no('이 사람에게 청할 수 없는 일정입니다.');
    const pu = o.purpose || purposesFor(p, o.type)[0]; if (!purposesFor(p, o.type).includes(pu)) return no('이 일정에 맞지 않는 목적입니다.'); if (T().purposes[pu].soon) return no(`아직 할 수 없습니다 — ${T().purposes[pu].soon}`);
    if (busyWith(A, p.key)) return no(`${p.name}와(과) 이미 잡혀 있거나 조율 중인 일정이 있습니다.`);
    const place = o.place || 'out'; if (place !== 'out' && !MM.apPlaces(G).some(x => x.k === place && x.ok)) return no('그 시설은 지금 쓸 수 없습니다.');
    const s = coordinator(G), lead = leadOf(s), slot = o.slot == null ? Ty.slot : clamp(+o.slot | 0, 0, 3 - Ty.len), day = Math.max(+o.day || 0, d + lead + 2);
    const cf = conflicts(G, day, slot, o.type); if (cf.length) return no(`${MM.dateOf(day)} ${T().slots[slot]}에는 이미 ${cf[0].who.name} 일정이 있습니다.`);
    const it = make(G, { src: 'me', type: o.type, purpose: pu, who: { key: p.key, name: p.name, src: p.src }, day, slot, place, st: 'sent', until: d + lead, by: s ? s.id : null });
    log(G, it, s ? `${s.name}이(가) 조율을 맡음 · 답 예상 ${lead}거래일` : `직접 연락 · 답 예상 ${lead}거래일 (비서가 없어 사전 조사가 없습니다)`);
    if (A.cool[p.key] > d) it.rude = 1;
    return ok(`${p.name}에게 ${Ty.ko}을(를) 청했습니다 — ${MM.dateOf(day)} ${T().slots[slot]}, 답은 약 ${lead}거래일 뒤`, { id: it.id });
  };
  /* 상대의 답 */
  function answerMine(G, it, out) {
    const A = st(G), d = G.M.day, p = person(G, it.who.key); if (!p || p.mine) { close(G, it, 'withdrawn', '상대와 연락이 닿지 않음'); return; }
    const s = it.by ? staffById(G, it.by) : null, rec = recOf(A, p.key), nm = { nm: p.name };
    if (it.rude) { rec.ref++; relBump(G, p.key, { grudge: 2 }); A.cool[p.key] = d + COOL; close(G, it, 'refused', fillT(T().refuse.cool, nm)); ev(G, 'ap.refused', it, { why: 'cool' }); out.push({ t: 'bad', k: 'appt', m: it.log[it.log.length - 1].m }); return; }
    const a = access(G, p.key, it.type, s), u = u01(G.M.seed, 'apA', it.id);
    if (u >= a.prob) { rec.ref++; A.cool[p.key] = d + COOL; if (it.rc && A.recur[p.key]) A.recur[p.key].fail++; close(G, it, 'refused', fillT(T().refuse[a.weak] || T().refuse.stake, nm)); it.why = a.weak; ev(G, 'ap.refused', it, { why: a.weak }); out.push({ t: 'warn', k: 'appt', m: it.log[it.log.length - 1].m }); return; }
    /* 수락 — 다만 상대도 일정이 있다: 다섯 번에 한 번은 다른 날을 부른다 */
    if (u01(G.M.seed, 'apC', it.id) < 0.2) { it.st = 'counter'; it.day2 = it.day + 1 + (h32(G.M.seed, 'apD', it.id) % 5); it.until = d + 5; log(G, it, `${p.name}: ${MM.dateOf(it.day2)}이라면 가능하다고 함`); ev(G, 'ap.counter', it, { day2: it.day2, act: ['accept', 'decline'] }); out.push({ t: 'warn', k: 'appt', pause: stopFor(A, it) ? 1 : 0, m: `${p.name}이(가) ${TY(it.type).ko} 날짜를 ${MM.dateOf(it.day2)}(으)로 바꾸자고 합니다` }); return; }
    confirm(G, it, s, out);
  }
  function confirm(G, it, s, out) {
    const d = G.M.day; if (it.day <= d) it.day = d + 1;
    if (s && u01(G.M.seed, 'apS', it.id) < slipP(G, s)) { const k = 1 + (h32(G.M.seed, 'apS2', it.id) % 3); it.day += k; it.slip = k; log(G, it, `${s.name}의 일정 착오로 ${k}일 밀림`); }   // 착오는 충돌을 확인하지 않는다 — 겹칠 수 있다
    else if (s) { const f = nextFree(G, it.day, it.slot, it.type, it.id); if (f !== it.day) { log(G, it, `${s.name}이(가) 겹치는 일정을 피해 ${MM.dateOf(f)}(으)로 조정`); it.day = f; } }
    it.st = 'set'; it.prep = prepOf(s); log(G, it, `확정 — ${MM.dateOf(it.day)} ${T().slots[it.slot]}`); ev(G, 'ap.set', it, {});
    out.push({ t: 'ok', k: 'appt', m: `${it.who.name} · ${TY(it.type).ko} 확정 — ${MM.dateOf(it.day)} ${T().slots[it.slot]}${it.slip ? ' (비서의 착오로 날짜가 밀렸습니다)' : ''}` });
  }
  /* NPC가 먼저 청한다 */
  function incoming(G, o, out) {
    const A = st(G), d = G.M.day, Ty = TY(o.type), day = d + 3 + (h32(G.M.seed, 'apI', A.seq + 1, o.who.key) % 6), slot = Ty.slot;
    const it = make(G, Object.assign({ src: 'npc', st: 'req', day, slot, place: 'out', until: day - 1, purpose: o.purpose || 'social' }, o)); const s = coordinator(G); if (s) { it.by = s.id; it.prep = prepOf(s); }
    log(G, it, `${o.who.name}${o.who.src === 'org' ? '에서 초청' : '이(가) 먼저 청함'} — ${MM.dateOf(day)} ${T().slots[slot]}${o.why ? ' · ' + o.why : ''}`);
    ev(G, 'ap.req', it, { why: o.whyK || '', act: ['accept', 'later', 'decline'].concat(Ty.proxy && staff(G).length ? ['proxy'] : []).filter(a => a !== 'later' || o.who.src !== 'org') });
    out.push({ t: 'gold', k: 'appt', pause: A.cfg.stop === 'all' || (o.imp && A.cfg.stop !== 'none') ? 1 : 0, m: `${o.who.name}: ${Ty.ko} ${o.who.src === 'org' ? '초청' : '요청'} — ${MM.dateOf(day)} ${T().slots[slot]} (PRIVATE OFFICE › APPOINTMENTS)` });
    return it;
  }

  /* 비서 위임: 받은 요청을 비서가 정책대로 처리한다. 조율을 맡은 비서가 있어야 하고(업무 한도 안), 능력이 낮으면 놓친다.
     협상 · 인수 · 내기 · 영입처럼 중요한 자리(중요도 2)는 언제나 회장에게 남긴다 */
  function secHandle(G, it, out) {
    const A = st(G), C = A.cfg.sec, s = it.by ? staffById(G, it.by) : null; it.secSeen = 1; if (!s) return; const org = it.who.src === 'org', pol = org ? C.events : C.people; if (pol === 'ask') return;
    if (u01(G.M.seed, 'apSec', it.id) < slipP(G, s)) { log(G, it, `${s.name}이(가) 이 요청을 챙기지 못함 — 직접 답해야 합니다`); return; }
    if (org) { if (pol === 'decline') { MM.apAnswer(G, it.id, 'decline'); out.push({ t: 'ok', k: 'appt', m: `${s.name}: ${it.who.name} ${TY(it.type).ko} 초청을 사양했습니다 (위임)` }); return; }
      const px = staff(G).filter(x => x.id !== s.id || staff(G).length === 1).sort((a, b) => (it.type === 'ir' ? (b.role === 'wm') - (a.role === 'wm') : 0) || b.sk - a.sk)[0]; if (!px) return; const r = MM.apDelegate(G, it.id, px.id); if (r.ok) out.push({ t: 'ok', k: 'appt', m: `${s.name}: ${it.who.name} ${TY(it.type).ko}에 ${px.name}을(를) 보냅니다 (위임)` }); return; }
    if (impOf(it) >= 2) return; const rec = A.rec[it.who.key] || {}; if (pol === 'known' && !(rec.n > 0)) return;
    const free = nextFree(G, it.day, it.slot, it.type, it.id), r = free === it.day ? MM.apAnswer(G, it.id, 'accept') : MM.apAnswer(G, it.id, 'move', { day: free });
    out.push({ t: r.ok ? 'ok' : 'warn', k: 'appt', m: `${s.name}: ${r.msg} (위임)` });
  }

  /* ═════════ 8. 내 응답 — 수락 · 거절 · 연기 · 취소 · 위임 ═════════ */
  const find = (G, id) => st(G).items.find(x => x.id === id);
  MM.apAnswer = function (G, id, act, o) {
    const A = st(G), it = find(G, id), d = G.M.day; if (!it) return no('이미 끝난 일정입니다.'); o = o || {};
    if (it.st === 'counter') { if (act === 'decline') { close(G, it, 'cancel', '바뀐 날짜가 맞지 않아 없던 일로 함'); return ok('없던 일로 했습니다'); }
      if (act !== 'accept') return no('수락하거나 거절할 수 있습니다.'); const c = conflicts(G, it.day2, it.slot, it.type, it.id); if (c.length) return no(`${MM.dateOf(it.day2)} ${T().slots[it.slot]}에는 ${c[0].who.name} 일정이 있습니다 — 그 일정을 먼저 옮기거나 거절하세요.`);
      it.day = it.day2; delete it.day2; const out = []; it.by && !staffById(G, it.by) && (it.by = null); it.st = 'set'; it.prep = prepOf(it.by ? staffById(G, it.by) : null); log(G, it, `확정 — ${MM.dateOf(it.day)} ${T().slots[it.slot]}`); ev(G, 'ap.set', it, {}); return ok(`${MM.dateOf(it.day)} ${T().slots[it.slot]}로 확정했습니다`); }
    if (it.st !== 'req') return no('답할 요청이 아닙니다.');
    const key = it.who.key, rec = it.who.src === 'org' ? null : recOf(A, key);
    if (act === 'decline') { if (rec) { rec.decl++; relBump(G, key, it.who.src === 'rival' && ['momo', 'cmdty'].includes(key.slice(3)) ? { grudge: 2, riv: 2 } : { grudge: 1 }); } close(G, it, 'declined', '정중히 거절함'); ev(G, 'ap.declined', it, {}); return ok(`${it.who.name}의 요청을 거절했습니다`); }
    if (act === 'move') { const day = +o.day, slot = o.slot == null ? it.slot : +o.slot; if (!(day > d)) return no('내일 이후의 날짜를 고르세요.'); const c = conflicts(G, day, slot, it.type, it.id); if (c.length) return no(`그 시간에는 ${c[0].who.name} 일정이 있습니다.`);
      it.moves++; if (rec) rec.moves++; const rel = relGet(G, key), pOk = it.who.src === 'org' ? 0 : clamp(0.75 + rel.trust / 400 - 0.25 * (it.moves - 1), 0.05, 0.95);
      if (u01(G.M.seed, 'apM', it.id, it.moves) < pOk) { it.day = day; it.slot = slot; it.st = 'set'; log(G, it, `연기 요청을 받아들임 — ${MM.dateOf(day)} ${T().slots[slot]}`); ev(G, 'ap.set', it, {}); if (rec && key === 'rv:risk') relBump(G, key, { grudge: 1 }); return ok(`${it.who.name}이(가) ${MM.dateOf(day)} ${T().slots[slot]}로 옮기는 데 동의했습니다`); }
      if (rec) relBump(G, key, { grudge: 1 }); close(G, it, 'withdrawn', it.who.src === 'org' ? '행사 날짜는 바꿀 수 없어 불참 처리' : '날짜가 맞지 않아 상대가 요청을 거둠'); return no(it.who.src === 'org' ? '행사 날짜는 바꿀 수 없습니다 — 초청이 취소됐습니다.' : `${it.who.name}은(는) 그날은 어렵다며 요청을 거뒀습니다.`); }
    if (act !== 'accept') return no('알 수 없는 응답입니다.');
    if (it.ref && it.ref.deal != null && !(G.P.priv.deals || []).some(x => x.id === it.ref.deal)) { close(G, it, 'withdrawn', '투자 건이 마감되어 설명회가 취소됨'); return no('그 투자 건은 이미 마감됐습니다.'); }
    const c = conflicts(G, it.day, it.slot, it.type, it.id); if (c.length) return no(`${MM.dateOf(it.day)} ${T().slots[it.slot]}에는 ${c[0].who.name} · ${TY(c[0].type).ko}이(가) 있습니다 — 연기를 청하거나${TY(it.type).proxy ? ' 대리 참석을 맡기거나' : ''} 거절하세요.`);
    it.st = 'set'; log(G, it, `수락 — ${MM.dateOf(it.day)} ${T().slots[it.slot]}`); ev(G, 'ap.set', it, {}); const corp = corpClash(G, it.day, it.slot);
    return ok(`${it.who.name} · ${TY(it.type).ko} 수락 — ${MM.dateOf(it.day)} ${T().slots[it.slot]}${corp ? ` (같은 날 ${corp} 주주총회가 있습니다)` : ''}`);
  };
  /* 확정된 일정을 옮긴다 — 상대가 받아들일지는 상대가 정한다. 자주 옮기면 약속이 깨진다 */
  MM.apMove = function (G, id, day, slot) {
    const A = st(G), it = find(G, id), d = G.M.day; if (!it || !(it.st === 'set' || it.st === 'due')) return no('옮길 수 있는 일정이 아닙니다.'); if (it.who.src === 'org') return no('행사 날짜는 바꿀 수 없습니다 — 대리 참석을 맡기거나 취소하세요.');
    day = +day; slot = slot == null ? it.slot : +slot; if (!(day > d)) return no('내일 이후의 날짜를 고르세요.'); const c = conflicts(G, day, slot, it.type, it.id); if (c.length) return no(`그 시간에는 ${c[0].who.name} 일정이 있습니다.`);
    const key = it.who.key, rec = recOf(A, key), rel = relGet(G, key), same = it.st === 'due'; it.moves++; rec.moves++; relBump(G, key, key === 'rv:risk' ? { grudge: 2, trust: -1 } : { trust: -1 });
    const pOk = clamp(0.8 - 0.25 * (it.moves - 1) - (same ? 0.3 : 0) + rel.trust / 200, 0.05, 0.95);
    if (u01(G.M.seed, 'apM', it.id, it.moves) < pOk) { it.day = day; it.slot = slot; it.st = 'set'; delete it.told; log(G, it, `${same ? '당일 ' : ''}연기 — ${MM.dateOf(day)} ${T().slots[slot]}`); BC.d = -1; return ok(`${it.who.name}이(가) ${MM.dateOf(day)} ${T().slots[slot]}로 옮기는 데 동의했습니다`); }
    relBump(G, key, { grudge: 2 }); A.stat.cancel++; close(G, it, 'withdrawn', `${it.moves}번째 연기 요청에 상대가 약속을 취소함`); ev(G, 'ap.withdrawn', it, {}); return no(`${it.who.name}은(는) 더 미룰 수 없다며 약속을 취소했습니다.`);
  };
  MM.apCancel = function (G, id) {
    const A = st(G), it = find(G, id); if (!it) return no('이미 끝난 일정입니다.'); if (it.st === 'req') return MM.apAnswer(G, id, 'decline');
    if (it.st === 'sent' || it.st === 'counter') { close(G, it, 'cancel', '답을 받기 전에 거둠'); return ok('요청을 거뒀습니다'); }
    if (it.type === 'host') { for (const g of it.guests) if (g.st === 'yes') relBump(G, g.key, { grudge: 2, trust: -1 }); A.stat.cancel++; }
    if (it.who.src !== 'org') { relBump(G, it.who.key, { grudge: 2, trust: -2 }); A.stat.cancel++; } close(G, it, 'cancel', '확정된 약속을 취소함'); ev(G, 'ap.cancel', it, {}); return ok(it.who.src === 'org' ? '불참을 알렸습니다' : `${it.who.name}와(과)의 약속을 취소했습니다 — 좋게 보지 않을 것입니다`);
  };
  /* 대리 참석: 대리가 되는 일정만. staffId 없이 부르면 위임을 거둔다 */
  MM.apDelegate = function (G, id, staffId) {
    const it = find(G, id); if (!it || !['req', 'set', 'due'].includes(it.st)) return no('위임할 수 있는 일정이 아닙니다.'); if (!TY(it.type).proxy) return no(`${TY(it.type).ko}은(는) 본인이 가야 하는 자리입니다 — 대리 참석이 되지 않습니다.`);
    if (!staffId) { it.proxy = null; log(G, it, '대리 참석 지시를 거둠'); return ok('직접 참석합니다'); } const s = staffById(G, staffId); if (!s) return no('맡길 수 있는 직원이 아닙니다.');
    if (it.st === 'req') { const r = MM.apAnswer(G, id, 'accept'); if (!r.ok) { const c = conflicts(G, it.day, it.slot, it.type, it.id); if (!c.length) return r; it.st = 'set'; log(G, it, '수락 (대리 참석)'); } }   // 대리 참석이면 내 일정과 겹쳐도 된다
    it.proxy = s.id; log(G, it, `${s.name}에게 대리 참석 지시`); return ok(`${s.name}이(가) 대신 참석합니다`);
  };
  MM.AP_STOPS = { all: '모든 약속', important: '중요한 약속만', must: '직접 가야 하는 약속만', none: '멈추지 않음' };
  MM.apConfig = function (G, o) { const A = st(G); o = o || {}; if (o.stop && MM.AP_STOPS[o.stop]) { A.cfg.stop = o.stop; return ok(`시간 진행: ${MM.AP_STOPS[o.stop]}${o.stop === 'none' ? '' : '에서 멈춥니다'}`); }
    if (o.events && ['ask', 'proxy', 'decline'].includes(o.events)) { A.cfg.sec.events = o.events; return ok({ ask: '행사 초청은 직접 답합니다', proxy: '행사 초청은 비서가 수락하고 직원을 대신 보냅니다', decline: '행사 초청은 비서가 사양합니다' }[o.events]); }
    if (o.people && ['ask', 'known', 'all'].includes(o.people)) { A.cfg.sec.people = o.people; return ok({ ask: '사람의 요청은 직접 답합니다', known: '만나 본 사람의 가벼운 요청은 비서가 수락합니다', all: '가벼운 요청은 비서가 모두 수락합니다 (협상 · 인수 · 내기 · 영입은 직접)' }[o.people]); }
    if (o.resched != null) { A.cfg.sec.resched = o.resched ? 1 : 0; return ok(A.cfg.sec.resched ? '못 간 약속은 비서가 한 번 다시 잡습니다' : '못 간 약속은 불참으로 남습니다'); }
    if (o.autoProxy != null) A.cfg.autoProxy = o.autoProxy ? 1 : 0; return ok(A.cfg.autoProxy ? '참석하지 못한 행사는 비서가 대신 갑니다 (대리가 되는 일정만)' : '참석하지 못한 일정은 불참으로 남습니다'); };

  /* ═════════ 9. 장소 — 저택 시설(P.lx.fac)을 실제로 갖고 있을 때만 ═════════ */
  const PLACE_FIT = { hall: ['meal', 'biz'], guest: ['meal', 'biz', 'ma', 'talent'], gallery: ['meal'], garden: ['meal'], library: ['talent'], lab: ['talent'] };
  MM.apPlaces = function (G) {
    const out = [{ k: 'out', ko: T().places.out, ok: true, lv: 0 }], F = G.P.lx && G.P.lx.fac; if (!F) return out;
    for (const k of Object.keys(PLACE_FIT)) { const f = F.slots.filter(x => x.k === k && x.st === 'ok').sort((a, b) => b.lv - a.lv)[0]; if (f) out.push({ k, ko: T().places[k], ok: true, lv: f.lv, cond: f.cond, fit: PLACE_FIT[k] }); }
    return out;
  };
  function placeBonus(G, it, p) { if (it.place === 'out') return 0; const pl = MM.apPlaces(G).find(x => x.k === it.place); if (!pl) return 0; const fit = pl.fit.includes(it.type), lav = p && p.src === 'rival' ? (PERS[p.rk] || {}).lavish || 0 : 0;
    return rnd(((fit ? 4 + 3 * pl.lv : 2) * (pl.cond || 100)) / 100) + (lav < 0 && pl.lv >= 2 ? -4 : lav > 0 ? 2 : 0); }
  const mealCost = G => [2e5, 5e5, 12e5, 30e5, 80e5][clamp((G.P.lx && G.P.lx.lvl) | 0, 0, 4)];

  /* ═════════ 10. 참석 ═════════ */
  const TIERS = [[68, 'great'], [50, 'good'], [36, 'flat'], [-999, 'bad']];
  const TIER_FX = { great: { aff: 6, trust: 4, resp: 3 }, good: { aff: 3, trust: 2, resp: 1 }, flat: {}, bad: { aff: -2, trust: -1, grudge: 3 } };
  function resultLine(G, it, tier) { const ci = MM.ciApptLine ? MM.ciApptLine(G, it, tier) : null; if (ci) return ci; const L = T().tmpResult[tier]; return fillT(L[h32(G.M.seed, it.id, 'rl') % L.length], { nm: it.who.name, ty: TY(it.type).ko }); }
  /* o: { tone: formal|frank|tease, act: 목적(없으면 요청 때 정한 목적), fu: 후속 면담을 약속할지 } */
  MM.apAttend = function (G, id, o) {
    const A = st(G), it = find(G, id), d = G.M.day; o = o || {}; if (!it) return no('이미 끝난 일정입니다.'); if (it.st !== 'due' || it.day !== d) return no(it.st === 'set' ? `${MM.dateOf(it.day)} 일정입니다 — 그날 참석할 수 있습니다.` : '참석할 수 있는 일정이 아닙니다.');
    if (it.proxy) return no('대리 참석을 맡긴 일정입니다 — 직접 가려면 위임을 먼저 거두세요.');
    const clash = A.hist.concat(A.items).find(x => x !== it && x.at === d && span(x).some(s => span(it).includes(s))); if (clash) return no(`${T().slots[it.slot]}에는 이미 ${clash.who.name} 일정에 참석했습니다 — 이 일정은 연기를 청하거나 불참하게 됩니다.`);
    if (it.type === 'host') return attendHost(G, it, o);
    if (!TY(it.type).person) return attendEvent(G, it, null);
    const p = person(G, it.who.key); if (!p || p.mine) { close(G, it, 'withdrawn', '상대가 나오지 못함'); return no('상대가 나오지 못했습니다.'); }
    const act = o.act || it.purpose, tone = T().tones[o.tone] ? o.tone : 'formal'; if (!purposesFor(p, it.type).includes(act) || T().purposes[act].soon) return no('이 자리에서 할 수 없는 일입니다.');
    const rec = recOf(A, p.key), rel = relGet(G, p.key), a = access(G, p.key, it.type, null), pref = p.src === 'rival' ? (PERS[p.rk] || {}).tone : 'frank', corp = corpClash(G, d, it.slot);
    const parts = { base: 50, prep: it.prep || 0, place: placeBonus(G, it, p), tone: tone === pref ? 8 : tone === 'tease' && pref === 'formal' ? -6 : 0, rel: rnd(clamp((rel.aff + rel.trust) / 8, -8, 10) - clamp(rel.grudge / 4, 0, 10)), fit: rnd(clamp((a.score - a.need) / 4, -10, 10)), luck: rnd(u01(G.M.seed, 'apQ', it.id) * 20 - 10), rush: (corp ? -6 : 0) + (it.moves >= 2 ? -4 : 0) };
    const q = Object.values(parts).reduce((s, v) => s + v, 0), tier = TIERS.find(x => q >= x[0])[1], fx = Object.assign({}, TIER_FX[tier]); if (tone === 'tease') fx.riv = (fx.riv || 0) + 2; if (tone === pref && tier !== 'bad') fx.aff = (fx.aff || 0) + 1;
    if (it.rc && A.recur[p.key]) A.recur[p.key].fail = 0;
    if (it.rc) { rec.rcn = (rec.rcn || 0) + 1; if (fx.aff > 0) fx.aff = Math.max(1, rnd(fx.aff / (1 + rec.rcn / 3))); if (fx.resp > 0) fx.resp = rnd(fx.resp / (1 + rec.rcn / 3)); fx.trust = (fx.trust || 0) + 1; }   // 정기 약속: 새로움은 줄고(친밀 · 존경 증가폭 감소) 꾸준함은 쌓인다(신뢰 +1)
    relBump(G, p.key, fx);
    /* 식사비 · 접대비: 개인 현금. 낼 돈이 없으면 상대가 낸다 */
    let cost = it.type === 'meal' ? mealCost(G) : it.place !== 'out' ? mealCost(G) * 0.5 : 0, paidBy = 'me'; if (it.place !== 'out' && it.type === 'meal') cost *= 0.6;
    if (cost > 0) { if (MM.availCash(G.P, G.M) >= cost) spend(G, cost, `${TY(it.type).ko} · ${p.name}`); else { paidBy = 'them'; cost = 0; relBump(G, p.key, { resp: -2 }); } }
    /* 그 자리에서 한 일 — 실제 엔진을 부른다 */
    const res = { q, tier, parts, tone, act, cost, paidBy, corp: corp || null, line: '' }, notes = [];
    if (act === 'bet') { if (G.P.duel) notes.push('이미 진행 중인 분기 승부가 있어 새 내기는 다음으로 미뤘습니다.'); else if (tier === 'bad' && p.rk !== 'momo') notes.push(`${p.name}은(는) 내기 이야기를 받지 않았습니다.`); else { const r = MM.duelStart ? MM.duelStart(G, p.rk) : null; if (r && r.ok !== false) { res.duel = 1; notes.push(r.msg || `${p.name}와(과) 분기 승부를 시작했습니다.`); } else notes.push((r && r.msg) || '분기 승부를 시작할 수 없었습니다.'); } }
    if (act === 'recruit' && p.src === 'talent') { const k0 = p.t.known, k1 = tier === 'bad' ? k0 : Math.max(k0, tier === 'flat' ? 1 : 2); if (k1 > k0) { p.t.known = k1; res.known = k1; notes.push(k1 >= 2 ? `${p.name}의 성향과 목표를 알게 됐습니다 (정밀 조사와 같은 수준).` : `${p.name}의 능력을 확인했습니다.`); } (p.t.hist = p.t.hist || []).push({ d, x: '회장이 직접 면담' }); if (p.t.hist.length > 40) p.t.hist.shift(); if (tier === 'great' || tier === 'good') { const had = Object.keys(p.t.neg || {}).length; p.t.neg = {}; if (had) { res.negReset = 1; notes.push('막혔던 협상을 다시 열기로 했습니다 — 이번 분기 영입 제안 횟수가 처음으로 돌아갑니다.'); } } notes.push('영입 조건은 인재 화면에서 제안합니다 (수락 여부는 영입 엔진이 정합니다).'); }
    if (act === 'ma') { if (tier === 'great' || tier === 'good') { rec.maOpen = d; notes.push(`${p.name}은(는) 제안이 오면 들어는 보겠다고 했습니다. 가격 · 실사 · 계약은 BUSINESS의 인수 절차로 진행합니다 (이 자리로 조건이 바뀌지는 않습니다).`); } else notes.push(`${p.name}은(는) 회사를 내놓을 생각이 없다고 했습니다.`); }
    /* 지난 약속을 지켰는가 */
    if (rec.prom) { rec.kept++; rec.prom = null; relBump(G, p.key, { trust: 3 }); notes.push('지난번에 한 「다시 보자」는 약속을 지켰습니다.'); }
    /* 후속: 아주 잘 풀리면 상대가 먼저 다음을 청한다. 내가 약속하면 석 달 안에 다시 만나야 한다 */
    if (tier === 'great' && p.src === 'rival') { const cs = G.M.rivals.map(r => 'rv:' + r.k).filter(k => k !== p.key && !((A.rec[k] || {}).n > 0) && !(A.intros[k] && A.intros[k].until > d)); if (cs.length) { const k2 = cs[h32(G.M.seed, 'apIn', it.id) % cs.length], p2 = person(G, k2); A.intros[k2] = { by: p.key, until: d + 126 }; res.intro = k2; notes.push(`${p.name}이(가) ${p2.name}에게 당신 이야기를 해 두겠다고 했습니다 — 반년 동안 ${p2.name}에게 닿기가 쉬워집니다.`); } }
    if (tier === 'great' && p.src === 'rival') A.fu.push({ key: p.key, at: d + 21 + (h32(G.M.seed, 'apF', it.id) % 21), type: 'meal', why: 'followup' });
    if (o.fu && tier !== 'bad') { rec.prom = { d, due: d + QTR }; res.fu = 1; notes.push(`석 달 안에 다시 보기로 했습니다 (${MM.dateOf(d + QTR)}까지).`); }
    res.line = resultLine(G, it, tier); res.notes = notes; it.res = res; it.at = d; rec.n++; rec.last = d; A.stat.done++; close(G, it, 'done', res.line); ev(G, 'ap.done', it, { tier, act, duel: res.duel ? 1 : 0 });
    return ok(res.line, { res });
  };
  /* 행사(투자 설명회 · 포럼): 본인 또는 대리 */
  function attendEvent(G, it, proxy) {
    const A = st(G), d = G.M.day, res = { proxy: proxy ? proxy.name : null, notes: [] };
    if (it.type === 'ir') { const dl = (G.P.priv.deals || []).find(x => x.id === it.ref.deal); if (!dl) { close(G, it, 'withdrawn', '투자 건이 마감되어 설명회가 취소됨'); return no('투자 건이 마감되어 설명회가 취소됐습니다.'); }
      /* 발표자는 자기 회사를 부풀린다: 과장 = 대표의 성향(건마다 다름) + 마감이 급할수록 + 회사가 부실할수록. 듣는 사람의 안목(내 정보 능력 · 대리의 능력)이 높을수록 과장을 걸러 낸다 */
      const band = e => (e >= 0.62 ? '탄탄함' : e >= 0.38 ? '보통' : '불안함'), hype = 0.08 + 0.22 * u01(G.M.seed, 'apHype', dl.id) + (dl.exp - d < 20 ? 0.08 : 0) + (dl.q < 0.4 ? 0.1 : 0);
      const eye = proxy ? clamp(proxy.sk / 100, 0, 1) : clamp(((G.P.sk || {}).info || 0) / 20, 0, 1), noise = 0.3 * (1 - 0.6 * eye), e = clamp(dl.q + hype * (1 - eye) * 0.6 + (u01(G.M.seed, 'apIR', it.id) * 2 - 1) * noise, 0, 1), claim = band(clamp(dl.q + hype + 0.1, 0, 1)), imp = band(e);
      res.deal = { id: dl.id, name: dl.name, field: dl.field, val: dl.val, claim, imp }; res.line = `${dl.name} 투자 설명회 — 발표자의 주장 「${claim}」 · ${proxy ? proxy.name + '의 보고' : '내가 받은 인상'} 「${imp}」`;
      res.notes.push('발표자의 주장은 검증되지 않은 말입니다. 인상도 발표만 보고 받은 것이라 틀릴 수 있습니다(정보 능력이 높을수록 과장을 잘 걸러 냅니다). 사실 확인은 WEALTH › 비상장의 실사뿐입니다.'); }

    else if (it.type === 'forum') { const ks = G.M.rivals.map(r => r.k).sort((a, b) => h32(G.M.seed, 'apFo', it.id, a) - h32(G.M.seed, 'apFo', it.id, b)).slice(0, 2), names = [];
      for (const k of ks) { const p = person(G, 'rv:' + k); if (!p) continue; names.push(p.name); if (!proxy) { relBump(G, p.key, { trust: 1, resp: 1 }); recOf(A, p.key).seen = (recOf(A, p.key).seen || 0) + 1; } }
      if (!proxy) A.stat.forum++; res.met = names; res.line = proxy ? `${proxy.name}이(가) 경제 포럼에 대신 다녀왔습니다 — ${names.join(', ')}이(가) 와 있었다고 합니다` : `경제 포럼에서 ${names.join(', ')}와(과) 인사를 나눴습니다`; if (proxy) res.notes.push('대리 참석으로는 인맥이 쌓이지 않습니다.'); }
    it.res = res; if (proxy) A.stat.proxy++; else { it.at = d; A.stat.done++; } close(G, it, proxy ? 'proxy' : 'done', res.line); ev(G, 'ap.done', it, { proxy: proxy ? 1 : 0 }); return ok(res.line, { res });
  }

  /* ═════════ 10-2. 내가 여는 행사 (A6) ═════════ 장소 = 완공된 저택 시설(MM.facVenues — INNER CIRCLE) 또는 외부 식당(저녁 식사 3명까지).
     손님은 내가 고르고, 올지는 손님이 정한다. 비용은 당일 개인 현금. 그날 손님끼리도 일이 벌어진다(같은 시장의 경쟁자 · 붙어 있는 순위 · 같이 든 종목 · 투자 성향 · 지난 행사의 기억).
     돈 · 지분은 생기지 않는다. 남는 것: 관계 변화, 소개, 후속 요청(내기 · 인재 면담 · 사업 협상 — 기존 엔진으로 이어짐), 다른 라이벌의 실제 보유 정보 */
  const HK = k => T().hostKinds[k], TIER_MUL = { modest: 0.6, std: 1, lavish: 2.2 }, man = v => rnd(v / 1e4).toLocaleString('ko-KR') + '만 원';
  const HOST_FX = { great: { aff: 4, trust: 2, resp: 2 }, good: { aff: 2, trust: 1, resp: 1 }, flat: {}, bad: { aff: -2, grudge: 2 } };
  const CHEM = { 'momo|value': -1, 'momo|risk': -1, 'contra|momo': -1, 'income|value': 1, 'macro|value': 1, 'growth|momo': 1, 'income|risk': 1, 'cmdty|macro': -1 };   // 투자 성향의 궁합(키는 가나다순이 아니라 영문 정렬)
  function venuesFor(G, kind) { const K = HK(kind), out = K.out ? [{ k: 'out', ko: T().places.out, cap: 3, lv: 0, cond: 100, ready: true, uses: [] }] : []; if (MM.facVenues) for (const v of MM.facVenues(G).sort((a, b) => b.cap - a.cap)) if (v.ready && v.uses.some(u => K.uses.includes(u)) && !out.some(x => x.k === v.k)) out.push(v); return out; }
  MM.apVenues = venuesFor;
  const hostCost = (G, kind, tier, n, out) => rnd(mealCost(G) * HK(kind).per * (TIER_MUL[tier] || 1) * (out ? 1.3 : 1) * n + (out ? 0 : mealCost(G) * 2));
  MM.apHostCost = hostCost;
  function appeal(kind, p, tier) { if (p.src !== 'rival') return (kind === 'salon' && p.t.field === 'tech' ? 8 : kind === 'party' ? 2 : 0); const lav = (PERS[p.rk] || {}).lavish || 0, k = p.rk;
    return (tier === 'lavish' ? (lav < 0 ? -6 : lav > 0 ? 3 : 0) : 0) + (kind === 'party' && lav < 0 ? -4 : 0) + (kind === 'salon' ? (k === 'macro' ? 8 : k === 'value' ? 3 : 0) : 0) + (kind === 'investors' ? 3 : 0) + (kind === 'bizmeet' && (k === 'growth' || k === 'cmdty') ? 4 : 0) + (kind === 'exhibit' && (k === 'value' || k === 'macro') ? 3 : 0); }
  MM.apHost = function (G, o) {
    const A = st(G), d = G.M.day, K = HK(o.kind); if (!K) return no('열 수 없는 행사입니다.');
    const v = venuesFor(G, o.kind).find(x => x.k === (o.place || 'out')); if (!v) return no(K.out && (o.place || 'out') === 'out' ? '그 장소는 쓸 수 없습니다.' : `${K.ko}을(를) 열 시설이 없습니다 — ${K.need}`);
    const keys = [...new Set(o.guests || [])], ps = keys.map(k => person(G, k)).filter(p => p && !p.mine); if (!keys.length) return no('손님을 한 명 이상 고르세요.'); if (ps.length !== keys.length) return no('부를 수 없는 사람이 있습니다.'); if (ps.length > v.cap) return no(`${v.ko}은(는) ${v.cap}명까지 부를 수 있습니다.`);
    const s = coordinator(G); if (ps.length > 4 && !s) return no('손님이 다섯 명 이상이면 초청을 맡을 비서(비서실장 · 개인 비서)가 있어야 합니다.'); if (A.items.some(i => i.type === 'host')) return no('준비 중인 행사가 이미 있습니다 — 한 번에 하나씩 엽니다.');
    const tier = TIER_MUL[o.tier] ? o.tier : 'std', lead = leadOf(s) + 2 + Math.ceil(ps.length / 4), day = Math.max(+o.day || 0, d + lead + 2), slot = TY('host').slot, cf = conflicts(G, day, slot, 'host'); if (cf.length) return no(`${MM.dateOf(day)} ${T().slots[slot]}에는 이미 ${cf[0].who.name} 일정이 있습니다.`);
    const cost = hostCost(G, o.kind, tier, ps.length, v.k === 'out'); if (MM.availCash(G.P, G.M) < cost) return no(`예상 비용 ${man(cost)}을 낼 개인 현금이 모자랍니다.`);
    const it = make(G, { src: 'me', type: 'host', kind: o.kind, purpose: 'social', who: { key: 'org:host', name: K.ko, src: 'org' }, guests: ps.map(p => ({ key: p.key, name: p.name, st: 'inv' })), day, slot, place: v.k, placeKo: v.ko, venue: { lv: v.lv, cap: v.cap }, tier, st: 'sent', until: d + lead, by: s ? s.id : null, est: cost });
    log(G, it, `${s ? s.name + '이(가) 초청장을 보냄' : '직접 초청'} — ${ps.length}명 · 답 예상 ${lead}거래일`);
    return ok(`${K.ko} 준비를 시작했습니다 — ${MM.dateOf(day)} ${T().slots[slot]} · ${v.ko} · 초청 ${ps.length}명 (예상 비용 ${man(cost)}, 당일 지불)`, { id: it.id });
  };
  /* 손님들의 답 */
  function hostAnswer(G, it, out) {
    const A = st(G), d = G.M.day, K = HK(it.kind), s = it.by ? staffById(G, it.by) : null; let n = 0;
    for (const g of it.guests) { const p = person(G, g.key); if (!p || p.mine) { g.st = 'no'; g.why = 'gone'; continue; } const a = access(G, g.key, p.src === 'rival' ? K.base : 'meal', s), bonus = (it.venue.lv || 0) * 2 + appeal(it.kind, p, it.tier), pr = (1 / (1 + Math.exp(-(a.score + bonus - a.need) / 7))) * (A.cool[g.key] > d ? 0.5 : 1);
      if (u01(G.M.seed, 'apH', it.id, g.key) < pr) { g.st = 'yes'; g.low = a.score + bonus < a.need ? 1 : 0; n++; } else { g.st = 'no'; g.why = a.weak; recOf(A, g.key).ref++; } }
    if (!n) { close(G, it, 'withdrawn', '초청한 사람이 모두 사양함'); out.push({ t: 'warn', k: 'appt', m: `${K.ko}: 초청한 ${it.guests.length}명이 모두 사양했습니다 — 행사를 접습니다` }); return; }
    it.st = 'set'; it.prep = prepOf(s); log(G, it, `수락 ${n}명 · 사양 ${it.guests.length - n}명`); ev(G, 'ap.set', it, { yes: n });
    out.push({ t: 'ok', k: 'appt', m: `${K.ko} — 초청 ${it.guests.length}명 중 ${n}명 수락 (${it.guests.filter(g => g.st === 'yes').map(g => g.name).join(', ')})` });
  }
  const hfPair = (G, ka, kb, dv) => { try { if (MM.hfId && MM.hfRelAdd) { const a = MM.hfId(G, ka), b = MM.hfId(G, kb); if (a && b) { MM.hfRelAdd(G, a, b, { like: dv * 3 }, 'host'); MM.hfRelAdd(G, b, a, { like: dv * 3 }, 'host'); } } } catch (e) { } };   // 공통 인물(H1)이 있으면 손님끼리의 관계를 그쪽에도 남긴다
  function attendHost(G, it, o) {
    const A = st(G), { P, M } = G, d = M.day, K = HK(it.kind), s = it.by ? staffById(G, it.by) : null, yes = it.guests.filter(g => g.st === 'yes' && person(G, g.key) && !person(G, g.key).mine), notes = [];
    if (!yes.length) { close(G, it, 'withdrawn', '올 사람이 없어 행사를 접음'); return no('올 수 있는 손님이 없어 행사를 접었습니다.'); }
    let tier = it.tier, cost = hostCost(G, it.kind, tier, yes.length, it.place === 'out');
    if (MM.availCash(P, M) < cost && tier !== 'modest') { tier = 'modest'; cost = hostCost(G, it.kind, tier, yes.length, it.place === 'out'); notes.push('현금이 모자라 상차림을 줄였습니다.'); }
    if (MM.availCash(P, M) < cost) { for (const g of yes) relBump(G, g.key, { grudge: 2, resp: -2 }); A.stat.cancel++; close(G, it, 'cancel', '비용을 낼 현금이 없어 당일 취소'); return no('비용을 낼 개인 현금이 없어 행사를 당일에 취소했습니다 — 손님들의 불만이 쌓입니다.'); }
    spend(G, cost, `${K.ko} · ${yes.length}명`);
    const v = it.place === 'out' || !MM.facVenues ? null : MM.facVenues(G).filter(x => x.k === it.place).sort((a, b) => b.lv - a.lv)[0] || null, butler = staff(G).some(x => x.role === 'butler'); let shown = 0;
    if (it.kind === 'exhibit' && v && MM.facShow) { try { shown = MM.facShow(G, P.lx.fac.slots.find(x => x.id === v.id)).length; } catch (e) { } }
    const parts = { base: 50, prep: prepOf(s), venue: v ? rnd(3 * v.lv * v.cond / 100) + 3 : it.place === 'out' ? 0 : -6, butler: butler ? 4 : 0, table: tier === 'lavish' ? 5 : tier === 'modest' ? -4 : 0, show: Math.min(10, shown * 2), crowd: v && yes.length > v.cap * 0.9 ? -3 : 0, luck: rnd(u01(M.seed, 'apHQ', it.id) * 16 - 8) };
    const base = Object.values(parts).reduce((a, b) => a + b, 0), mood = {}, inc = []; for (const g of yes) mood[g.key] = 0;
    /* 손님끼리 — 라이벌 둘씩 */
    const rv = yes.filter(g => g.key.startsWith('rv:')).map(g => person(G, g.key)), byNW = M.rivals.slice().sort((a, b) => MM.rivalNW(M, b) - MM.rivalNW(M, a)).map(r => r.k);
    for (let i = 0; i < rv.length; i++) for (let j = i + 1; j < rv.length; j++) { const a = rv[i], b = rv[j], pk = [a.rk, b.rk].sort().join('|'), ra = M.rivals.find(r => r.k === a.rk), rb = M.rivals.find(r => r.k === b.rk);
      const comp = a.owns.some(x => b.owns.some(y => y.mk === x.mk)), near = Math.abs(byNW.indexOf(a.rk) - byNW.indexOf(b.rk)) <= 1, sh = Object.keys(ra.pos).filter(x => rb.pos[x]).length, mem = clamp((A.pair[pk] || { v: 0 }).v, -2, 2);
      const chem = (comp ? -2 : 0) + (near ? -1 : 0) + (sh >= 2 ? 1 : 0) + (CHEM[pk] || 0) + mem, u = u01(M.seed, 'apPair', it.id, pk), P2 = A.pair[pk] || (A.pair[pk] = { v: 0, d });
      if ((chem <= -2 && u < 0.6) || (chem === -1 && u < 0.25)) { P2.v--; P2.d = d; mood[a.key] -= 8; mood[b.key] -= 8; hfPair(G, a.key, b.key, -1); inc.push({ k: 'clash', a: a.name, b: b.name, why: comp ? '같은 시장에서 싸우는 사이' : mem < 0 ? '지난번 일을 잊지 않았다' : near ? '순위가 붙어 있는 사이' : '투자 성향이 정반대' }); }
      else if (chem >= 1 && u < 0.5) { P2.v++; P2.d = d; mood[a.key] += 5; mood[b.key] += 5; hfPair(G, a.key, b.key, 1); inc.push({ k: 'bond', a: a.name, b: b.name, why: sh >= 2 ? '같은 종목을 들고 있다' : '투자 성향이 통한다' }); } }
    /* 손님 한 사람씩 */
    const gs = [];
    for (const g of yes) { const p = person(G, g.key), rel = relGet(G, g.key), rec = recOf(A, g.key), lav = p.src === 'rival' ? (PERS[p.rk] || {}).lavish || 0 : 0;
      const q = base + mood[g.key] + rnd(clamp((rel.aff + rel.trust) / 8, -8, 10) - clamp(rel.grudge / 4, 0, 10)) + (tier === 'lavish' ? (lav < 0 ? -8 : lav > 0 ? 4 : 0) : tier === 'modest' ? (lav < 0 ? 3 : lav > 0 ? -3 : 0) : 0) + appeal(it.kind, p, 'std') + rnd(u01(M.seed, 'apHG', it.id, g.key) * 16 - 8);
      const free = !!g.low && q < 50, t = TIERS.find(x => q >= x[0])[1]; if (!free) relBump(G, g.key, HOST_FX[t]); rec.n++; rec.last = d; if (rec.prom) { rec.kept++; rec.prom = null; relBump(G, g.key, { trust: 2 }); } gs.push({ key: g.key, name: g.name, tier: free ? 'flat' : t, free, src: p.src, rk: p.rk || null });
      if (free) inc.push({ k: 'free', a: g.name }); try { if (MM.hfId && MM.hfRemember) { const id = MM.hfId(G, g.key); if (id) MM.hfRemember(G, id, 'host', { t: d, x: it.kind + ':' + t }); } } catch (e) { } }
    /* 소개 · 제안 · 소문 — 한 번씩만 */
    const good = gs.filter(x => !x.free && (x.tier === 'great' || x.tier === 'good')), star = gs.find(x => x.src === 'rival' && x.tier === 'great');
    if (star) { const cs = M.rivals.map(r => 'rv:' + r.k).filter(k => !it.guests.some(g => g.key === k) && !((A.rec[k] || {}).n > 0) && !(A.intros[k] && A.intros[k].until > d)); if (cs.length) { const k2 = cs[h32(M.seed, 'apIn', it.id) % cs.length]; A.intros[k2] = { by: star.key, until: d + 126 }; inc.push({ k: 'intro', a: star.name, b: person(G, k2).name }); } }
    const pb = good.find(x => x.src === 'rival' && ['momo', 'cmdty', 'growth'].includes(x.rk)); if (pb && !P.duel) { A.fu.push({ key: pb.key, at: d + 3 + (h32(M.seed, 'apPb', it.id) % 5), type: 'meal', purpose: 'bet', why: 'party', whyT: `${K.ko}에서 나온 이야기` }); inc.push({ k: 'prop', a: pb.name, x: '분기 승부를 걸겠다고 한다' }); }
    const pt = good.find(x => x.src === 'talent'); if (pt) { A.fu.push({ key: pt.key, at: d + 3 + (h32(M.seed, 'apPt', it.id) % 5), type: 'talent', purpose: 'recruit', why: 'party', whyT: `${K.ko}에서 나온 이야기` }); inc.push({ k: 'prop', a: pt.name, x: '따로 만나 일 이야기를 하고 싶어 한다' }); }
    const B = basis(G), pc = (it.kind === 'investors' || it.kind === 'bizmeet') && good.find(x => x.src === 'rival' && x !== pb && person(G, x.key).owns.some(c => B.mks.has(c.mk))); if (pc) { A.fu.push({ key: pc.key, at: d + 4 + (h32(M.seed, 'apPc', it.id) % 5), type: 'biz', purpose: 'social', why: 'party', whyT: `${K.ko}에서 나온 이야기` }); inc.push({ k: 'prop', a: pc.name, x: '같은 시장 이야기를 따로 하자고 한다' }); }
    const teller = gs.find(x => x.src === 'rival' && x.tier !== 'bad' && !x.free), outs = M.rivals.filter(r => !it.guests.some(g => g.key === 'rv:' + r.k) && Object.keys(r.pos).length);
    if (teller && outs.length) { const r = outs[h32(M.seed, 'apRu', it.id) % outs.length], top = Object.keys(r.pos).sort((x, y) => r.pos[y].qty * M.assets[y].last - r.pos[x].qty * M.assets[x].last)[0]; if (top) inc.push({ k: 'rumor', a: teller.name, b: r.ko, x: M.assets[top].ko || top, sym: top }); }
    const nGood = good.length, nClash = inc.filter(x => x.k === 'clash').length, line = `${K.ko} — ${yes.length}명 참석 · ${nGood}명이 좋은 시간을 보냄${nClash ? ` · 손님끼리 언쟁 ${nClash}건` : ''}`;
    if (s) notes.push(`${s.name}의 행사 보고: 초청 ${it.guests.length}명 · 참석 ${yes.length}명 · 비용 ${man(cost)} (개인 현금)`);
    it.res = { host: 1, kind: it.kind, q: base, parts, tier, guests: gs, incidents: inc, cost, paidBy: 'me', notes, line }; it.at = d; A.stat.done++; A.stat.host++; close(G, it, 'done', line); ev(G, 'ap.done', it, { host: 1, n: yes.length, clash: nClash });
    return ok(line, { res: it.res });
  }

  /* ═════════ 10-3. 정기 약속 ═════════ 한 번 만난 사람과 달마다 · 분기마다. 때가 되면 (비서가 있으면 비서가) 청한다. 세 번 연속 성사되지 않으면 끊긴다 */
  MM.AP_RECUR = { 21: '달마다', 63: '분기마다' };
  MM.apRecur = function (G, key, every) {
    const A = st(G), p = person(G, key); if (!p || p.mine) return no('정기 약속을 잡을 수 없는 사람입니다.'); every = +every | 0;
    if (!every) { delete A.recur[key]; return ok(`${p.name}와(과)의 정기 약속을 그만둡니다`); } if (!MM.AP_RECUR[every]) return no('달마다 또는 분기마다만 됩니다.'); if (!((A.rec[key] || {}).n > 0)) return no('한 번은 만난 뒤에 정기 약속을 잡을 수 있습니다.');
    A.recur[key] = { every, type: 'meal', next: G.M.day + every, n: 0, fail: 0 }; return ok(`${p.name}와(과) ${MM.AP_RECUR[every]} 식사 — 때가 되면 ${coordinator(G) ? '비서가' : '자동으로'} 청합니다 (상대가 거절할 수 있습니다)`);
  };
  function recurStep(G, out) { const A = st(G), d = G.M.day;
    for (const key of Object.keys(A.recur)) { const r = A.recur[key], p = person(G, key); if (!p || p.mine) { delete A.recur[key]; continue; }
      if (r.fail >= 3) { delete A.recur[key]; out.push({ t: 'warn', k: 'appt', m: `${p.name}와(과)의 정기 약속이 끊겼습니다 — 세 번 연속 성사되지 않았습니다` }); continue; }
      if (d < r.next - 8 || busyWith(A, key) || A.cool[key] > d) { if (d > r.next + 20) r.next = d + 8; continue; }
      const q = MM.apRequest(G, { key, type: r.type, purpose: 'social', day: Math.max(r.next, d + 2) }); if (q.ok) { find(G, q.id).rc = 1; r.n++; r.next = Math.max(r.next, d) + r.every; } else r.next = d + 13; } }

  /* ═════════ 11. 하루 처리 ═════════ */
  const cxLv = G => (MM.cxLevel ? MM.cxLevel(G) : 'norm');
  function step(G, out) {
    const A = st(G), { P, M } = G, d = M.day;
    for (const it of A.items.slice()) {
      if (it.st === 'sent' && d >= it.until) { if (it.type === 'host') hostAnswer(G, it, out); else answerMine(G, it, out); continue; }
      if (it.st === 'counter' && d > it.until) { close(G, it, 'expired', '바뀐 날짜에 답하지 않아 없던 일이 됨'); continue; }
      if (it.st === 'req' && !it.secSeen && it.d0 < d) { secHandle(G, it, out); if (!A.items.includes(it)) continue; }
      if (it.st === 'req' && d > it.until) { if (it.proxy) { it.st = 'set'; } else { if (it.who.src !== 'org') relBump(G, it.who.key, { grudge: 1, aff: -1 }); close(G, it, 'expired', '답하지 않고 지나감'); ev(G, 'ap.expired', it, {}); continue; } }
      if (it.st === 'set' && d >= it.day) { it.st = 'due';
        if (it.proxy) { const s = staffById(G, it.proxy); if (s) { const r = attendEvent(G, it, s); out.push({ t: r.ok ? 'ok' : 'warn', k: 'appt', m: r.msg }); continue; } it.proxy = null; }
        if (d === it.day) { ev(G, 'ap.due', it, it.type === 'host' ? {} : { act: it.who.src === 'org' ? (staff(G).length ? ['proxy'] : []) : ['later'] }); out.push({ t: 'gold', k: 'appt', pause: stopFor(A, it) ? 1 : 0, m: `오늘 ${T().slots[it.slot]} — ${it.who.name} · ${TY(it.type).ko} (PRIVATE OFFICE › APPOINTMENTS에서 참석)` }); continue; } }
      if (it.st === 'due' && d > it.day) {   // 그날을 넘겼다
        const s = TY(it.type).proxy && A.cfg.autoProxy ? staff(G).sort((a, b) => b.sk - a.sk)[0] : null;
        if (s) { it.day = d; const r = attendEvent(G, it, s); out.push({ t: 'ok', k: 'appt', m: r.msg + ' (자동 대리 참석)' }); continue; }
        if (A.cfg.sec.resched && !it.auto && it.who.src !== 'org' && it.by && staffById(G, it.by)) { it.auto = 1; const nm = it.who.name, r = MM.apMove(G, it.id, nextFree(G, d + 2, it.slot, it.type, it.id)); out.push({ t: r.ok ? 'ok' : 'bad', k: 'appt', m: r.ok ? `비서가 ${nm}와(과)의 약속을 다시 잡았습니다 — ${r.msg}` : `비서가 다시 잡으려 했지만: ${r.msg}` }); continue; }   // 일정 자동 조정(한 번만)
        A.stat.miss++; if (it.who.src !== 'org') { const rec = recOf(A, it.who.key); rec.miss++; relBump(G, it.who.key, { grudge: 3, trust: -3 }); if (it.rc && A.recur[it.who.key]) A.recur[it.who.key].fail++; }
        if (it.type === 'host') for (const g of it.guests) if (g.st === 'yes') { recOf(A, g.key).miss++; relBump(G, g.key, { grudge: 4, trust: -3 }); }   // 손님을 불러 놓고 주인이 없었다
        close(G, it, 'missed', '약속한 날 나타나지 않음'); ev(G, 'ap.missed', it, {}); out.push({ t: 'bad', k: 'appt', m: `${it.who.name} · ${TY(it.type).ko}에 가지 않았습니다 — ${it.who.src === 'org' ? '불참 기록이 남습니다' : '바람맞은 쪽은 오래 기억합니다'}` }); }
    }
    /* 지키지 않은 「다시 보자」 */
    for (const key in A.rec) { const r = A.rec[key]; if (r.prom && d > r.prom.due && !busyWith(A, key)) { r.prom = null; r.broke++; relBump(G, key, { trust: -4, grudge: 1 }); const p = person(G, key); if (p) out.push({ t: 'warn', k: 'appt', m: `${p.name}와(과) 다시 보기로 한 약속을 지키지 못했습니다` }); } }
    if (d < (P.startDay || 0) + 10) return;
    const lv = cxLv(G), pendIn = () => A.items.filter(i => i.st === 'req').length;
    /* 후속 요청(상대가 먼저) */
    for (const f of A.fu.filter(z => z.at <= d)) { const p = person(G, f.key); if (p && !busyWith(A, f.key) && lv !== 'off' && pendIn() < 3) incoming(G, { type: f.type, purpose: f.purpose, who: { key: p.key, name: p.name, src: p.src }, why: f.whyT || '지난 만남의 후속', whyK: f.why || 'followup' }, out); } A.fu = A.fu.filter(z => z.at > d);
    try { recurStep(G, out); } catch (e) { }
    /* 오래 연락하지 않으면 소원해진다 (한 해에 한 번) — 라이벌은 가끔 먼저 연락한다 */
    if (d % MON === 0) for (const key in A.rec) { const r = A.rec[key]; if (!(r.n > 0) || d - Math.max(r.last, r.driftAt || 0) <= 252) continue; r.driftAt = d; relBump(G, key, { aff: -3, trust: -1 }); const p = person(G, key); if (p && p.src === 'rival' && lv !== 'off' && lv !== 'min' && !busyWith(A, key) && pendIn() < 3 && u01(M.seed, d, key, 'apLong') < 0.3) { touch(A, key, d); incoming(G, { type: 'meal', purpose: 'social', who: { key, name: p.name, src: 'rival' }, why: '오랜만에', whyK: 'longtime' }, out); } }
    if (lv === 'off') return;
    /* 라이벌: 실제 사건(추월 · 승부 결과)에 반응해 먼저 청한다 */
    for (const f of P.feed || []) { if (f.d !== d || pendIn() >= 3) continue; const key = 'rv:' + f.k, p = person(G, key); if (!p || busyWith(A, key) || (A.cool2 || {})[key] > d) continue; const u = u01(M.seed, d, f.k, 'apFeed');
      if (f.t === 'down' && u < 0.5) { if (f.k === 'contra' && basis(G).rank === 1) continue; const hot = ['momo', 'cmdty', 'growth'].includes(f.k); touch(A, key, d); incoming(G, { type: 'meal', purpose: hot && !P.duel ? 'bet' : 'social', who: { key, name: p.name, src: 'rival' }, why: '순자산을 추월당한 뒤', whyK: 'rank_lost', imp: 1 }, out); }
      else if ((f.t === 'dW' || f.t === 'dL' || f.t === 'dD') && u < 0.35) { touch(A, key, d); incoming(G, { type: 'meal', purpose: 'social', who: { key, name: p.name, src: 'rival' }, why: '분기 승부가 끝난 뒤', whyK: 'duel_end' }, out); } }
    /* 라이벌: 평소에 — 나를 만날 이유가 있는 사람만 (접근 점수가 문턱을 넘을 때) */
    const sd = MM.apStanding(G).v;
    if (lv !== 'min') { const mul = (lv === 'vhigh' ? 3 : lv === 'high' ? 1.8 : 1) * (1 + sd / 40);   // 지위가 오를수록 찾아오는 사람이 는다
      for (const r of M.rivals) { if (pendIn() >= 3) break; const key = 'rv:' + r.k; if (busyWith(A, key) || (A.cool2 || {})[key] > d) continue; if (u01(M.seed, d, r.k, 'apIdle') >= mul / 150) continue; const a = access(G, key, 'meal', null); if (!a || a.score < TY('meal').need + 4) continue;
        const comp = a.p.owns.some(c => basis(G).mks.has(c.mk)); touch(A, key, d); incoming(G, { type: comp ? 'biz' : 'meal', purpose: 'social', who: { key, name: a.p.name, src: 'rival' }, why: comp ? '같은 시장에서 경쟁 중' : '', whyK: comp ? 'compete' : 'idle' }, out); }
      /* 인재: 일주일에 한 번 — 조사된 사람 가운데 야망이 있고 내가 만날 만한 사람이라고 볼 때 */
      if (d % WEEK === 0 && pendIn() < 3) { const B = basis(G); if (B.nco || P.ac) for (const t of talList(P)) { if (t.gone || t.known < 1 || !['founder', 'wealth', 'fame'].includes(t.goal)) continue; const key = 'tl:' + t.id; if (busyWith(A, key) || (A.cool2 || {})[key] > d || u01(M.seed, d, key, 'apTl') >= mul / 60) continue; const p = person(G, key); if (!p || p.mine) continue; const a = access(G, key, 'talent', null); if (a.score < TY('talent').need) continue; touch(A, key, d, 126); incoming(G, { type: 'talent', purpose: 'recruit', who: { key, name: p.name, src: 'talent' }, why: t.emp ? '지금 회사를 떠날 생각이 있음' : '일할 곳을 찾는 중', whyK: 'talent' }, out); break; } } }
    /* 투자 설명회: 실제로 나온 비상장 투자 건마다 한 번 (초청 명단에 오를 만할 때) */
    if (sd >= 30) for (const dl of (P.priv && P.priv.deals) || []) { if (A.seen.ir[dl.id] || dl.exp - d < 12 || pendIn() >= 3) continue; A.seen.ir[dl.id] = d; incoming(G, { type: 'ir', who: { key: 'org:deal:' + dl.id, name: dl.name, src: 'org' }, ref: { deal: dl.id }, why: `${dl.field} · 기업가치 ${rnd(dl.val / 1e8)}억 원`, whyK: 'ir' }, out); break; }
    const ids = new Set(((P.priv && P.priv.deals) || []).map(x => String(x.id))); for (const k of Object.keys(A.seen.ir)) if (!ids.has(k) && d - A.seen.ir[k] > 126) delete A.seen.ir[k];
    /* 경제 포럼: 분기마다. 열리기 12거래일 전에 초청 */
    const ph = (d - (P.startDay || 0)) % QTR, q = Math.floor((d - (P.startDay || 0)) / QTR);
    if (ph === 28 && sd >= 35 && A.seen.forum !== q) { A.seen.forum = q; const it = incoming(G, { type: 'forum', who: { key: 'org:forum', name: 'MM 경제 포럼', src: 'org' }, why: `초청 명단 (지위 ${sd})`, whyK: 'forum' }, out); it.day = d + 12; it.until = it.day - 1; it.log[0].m = `MM 경제 포럼에서 초청 — ${MM.dateOf(it.day)} ${T().slots[it.slot]} · 초청 명단 (지위 ${sd})`; }
  }
  const touch = (A, key, d, n) => { (A.cool2 = A.cool2 || {})[key] = d + (n || 30); };   // 같은 사람이 연달아 청하지 않게

  /* ═════════ 12. 달력 (A1) ═════════ 내 일정 + 게임에 이미 있는 날짜 있는 일. 읽기만 한다 */
  function sysEvents(G) {
    const { P, M } = G, d = M.day, out = [], add = (day, kind, m, nav) => { if (day >= d && isFinite(day)) out.push({ day: rnd(day), sys: 1, kind, m, nav: nav || '' }); }, tr = f => { try { f(); } catch (e) { } };
    tr(() => { if (P.duel) { const r = M.rivals.find(x => x.k === P.duel.k); add(P.duel.due, 'duel', `분기 승부 마감 — ${r ? r.ko : ''}`, 'league'); } });
    tr(() => { for (const c of myCos(P)) { if (!c.listed || !MM.govView) continue; const v = MM.govView(G, c.id); if (v && v.left > 0) add(d + v.left, 'agm', v.ctr ? `${c.name} 경영 계약 만료` : `${c.name} 정기 주주총회`, 'business'); } });
    tr(() => { const L = P.lx; if (L && L.auc) add(L.d0 + (L.auc.q + 1) * QTR, 'auction', '분기 경매 물건 교체', 'shop'); });
    tr(() => { const O = P.office; if (!O) return; for (const c of O.cmds) if (!['done', 'fail', 'cancel'].includes(c.st)) add(c.st === 'wait' ? c.wait + MON : c.due, 'cmd', `비서실 · ${MM.OF_TXT.cmds[c.k].ko} ${c.st === 'wait' ? '결재 기한' : '보고 예정'} (${c.who})`, 'office'); for (const s of O.staff) { if (s.offer) add(s.offer.until, 'staff', `${s.name} 이직 제안 답변 기한`, 'office'); if (s.leave) add(s.leave, 'staff', `${s.name} 퇴사 예정`, 'office'); } if (O.staff.length) add(d + MON - ((d - O.d0) % MON), 'pay', '비서실 급여 · 월간 보고', 'office'); });
    tr(() => { const F = P.fo; if (F && F.on && F.mgr && F.mgr.contract) add(F.mgr.contract.end, 'fo', `운용 책임자 ${F.mgr.name} 계약 만료`, 'office'); });
    tr(() => { const F = P.lx && P.lx.fac; if (F) for (const f of F.slots) if (f.st === 'build') add(f.done, 'fac', `${MM.FAC_TYPES[f.k].ko} ${f.to ? '확장' : '완공'}`, 'office'); });
    tr(() => { const A = P.ac; if (A && A.d != null) { const mo = Math.floor((d - A.d) / MON); add(A.d + (mo + 12 - (mo % 12)) * MON, 'acad', `${A.name || '대학'} 졸업식`, 'academy'); } });
    tr(() => { const ph = (d - (P.startDay || 0)) % QTR; add(d + ((40 - ph) + QTR) % QTR, 'forum', 'MM 경제 포럼 개최일', ''); });
    return out;
  }
  /* 달력 한 구간. mode: day(1) · week(5) · month(21). 돌려주는 값: { from, to, days: [{ day, date, items: [...], clash }] } */
  MM.apCalendar = function (G, mode, from) {
    const A = st(G), d = G.M.day, n = mode === 'day' ? 1 : mode === 'week' ? WEEK : MON; from = from == null ? d : Math.max(d, +from); const to = from + n - 1, sys = sysEvents(G), days = [];
    for (let x = from; x <= to; x++) { const mine = A.items.filter(i => i.day === x && ['set', 'due', 'req', 'sent', 'counter'].includes(i.st)).sort((a, b) => a.slot - b.slot), fixed = mine.filter(i => i.st === 'set' || i.st === 'due'); let clash = false; for (let i = 0; i < fixed.length; i++) for (let j = i + 1; j < fixed.length; j++) if (!fixed[i].proxy && !fixed[j].proxy && span(fixed[i]).some(s => span(fixed[j]).includes(s))) clash = true;
      days.push({ day: x, date: MM.dateOf(x), items: mine, sys: sys.filter(s => s.day === x), clash, corp: corpClash(G, x, 0) }); }
    return { mode, from, to, days, next: sys.concat(A.items.filter(i => i.day > to).map(i => ({ day: i.day, m: `${i.who.name} · ${TY(i.type).ko}`, id: i.id }))).filter(s => s.day > to).sort((a, b) => a.day - b.day).slice(0, 8) };
  };
  MM.apView = function (G) { const A = st(G), d = G.M.day; return { A, cfg: A.cfg, today: A.items.filter(i => i.st === 'due' && i.day === d), inbox: A.items.filter(i => i.st === 'req' || i.st === 'counter'), out: A.items.filter(i => i.st === 'sent'), set: A.items.filter(i => i.st === 'set').sort((a, b) => a.day - b.day), hist: A.hist.slice().reverse(), standing: MM.apStanding(G), coord: coordinator(G), cool: A.cool }; };

  /* ═════════ 13. 감사 ═════════ */
  MM.apAudit = function (G) {
    const A = G.P.appt, e = []; if (!A) return e; const ids = new Set(), OKS = Object.keys(T().st);
    for (const it of A.items.concat(A.hist)) { if (ids.has(it.id)) e.push('일정 ID 중복 ' + it.id); ids.add(it.id); if (!OKS.includes(it.st)) e.push(`알 수 없는 상태 ${it.id} ${it.st}`); if (!TY(it.type)) e.push('알 수 없는 유형 ' + it.id); if (!it.who || !it.who.key) e.push('상대 없는 일정 ' + it.id); }
    for (const it of A.items) { if (!OPEN.includes(it.st)) e.push(`끝난 일정이 진행 목록에 있음 ${it.id}`); if (!(it.slot >= 0 && it.slot + TY(it.type).len <= 3)) e.push('시간대 범위 ' + it.id); if (it.proxy && !TY(it.type).proxy) e.push('대리 불가 일정에 대리 지정 ' + it.id); }
    for (const it of A.items.concat(A.hist)) if (it.type === 'host' && (!Array.isArray(it.guests) || !it.guests.length || !T().hostKinds[it.kind])) e.push('손님 · 종류 없는 행사 ' + it.id);
    for (const k in A.recur || {}) if (!MM.AP_RECUR[A.recur[k].every]) e.push('정기 약속 주기 오류 ' + k);
    for (const it of A.hist) if (OPEN.includes(it.st)) e.push(`진행 중인 일정이 기록에 있음 ${it.id}`);
    const keys = A.items.filter(i => i.who.src !== 'org').map(i => i.who.key); if (new Set(keys).size !== keys.length) e.push('같은 사람과 진행 중인 일정이 둘 이상');
    const sum = A.led.reduce((t, x) => t + x.amt, 0) + (A.ledOld || 0); if (Math.abs(sum - A.paid) > A.led.length + 1) e.push(`일정 장부 합계 불일치 ${sum} ≠ ${A.paid}`);
    for (const k in A.rec) { const r = A.rec[k]; if (r.n < 0 || r.miss < 0 || r.moves < 0) e.push('만남 기록 음수 ' + k); }
    return e;
  };

  /* ═════════ 14. 엔진에 붙이기 ═════════ */
  if (MM.IC_EV_KINDS) for (const k of ['ap.req', 'ap.counter', 'ap.set', 'ap.refused', 'ap.declined', 'ap.due', 'ap.done', 'ap.missed', 'ap.expired', 'ap.cancel', 'ap.withdrawn']) if (!MM.IC_EV_KINDS.includes(k)) MM.IC_EV_KINDS.push(k);
  /* 메신저 연결 지점: 응답이 필요한 ap.* 사건(ap.req · ap.counter)은 MM.icAction(G, 사건ID, 'accept' | 'decline')으로 받는다 — 화면 응답과 같은 함수(MM.apAnswer)를 부른다 */
  const act0 = MM.icAction, A0 = G => st(G);
  MM.icAction = function (G, evId, act, by) {
    const e = ((G.P.icev && G.P.icev.list) || []).find(x => x.id === +evId); if (!e || !/^ap\./.test(e.kind)) return act0 ? act0.apply(this, arguments) : no('사건을 찾을 수 없습니다.');
    if (e.done) return no(`이미 처리된 일입니다 (${e.done.act}, ${MM.dateOf(e.done.d)})`); if (!(e.data.act || []).includes(act)) return no('이 사건에 할 수 없는 응답입니다.');
    const it = find(G, e.data.appt); if (!it || !['req', 'counter', 'due'].includes(it.st) || (it.st === 'due') !== (e.kind === 'ap.due')) { e.done = { d: G.M.day, act: 'expired', by: 'engine' }; return no('이미 지나간 요청입니다.'); }
    /* 미루기 = 비서가 잡듯 가장 가까운 빈 날(사흘 뒤부터)로 청한다 · 대리 = 능력이 가장 높은 직원을 보낸다. 화면과 같은 함수를 부른다 */
    let r; if (act === 'later') { const day = nextFree(G, Math.max(it.day, G.M.day) + 3, it.slot, it.type, it.id); r = it.st === 'due' ? MM.apMove(G, it.id, day) : MM.apAnswer(G, it.id, 'move', { day }); }
    else if (act === 'proxy') { const px = staff(G).sort((a, b) => b.sk - a.sk)[0]; r = px ? MM.apDelegate(G, it.id, px.id) : no('보낼 직원이 없습니다.'); }
    else r = MM.apAnswer(G, it.id, act);
    if (r.ok || !A0(G).items.includes(it)) e.done = { d: G.M.day, act, by: by || 'messenger' }; return r;
  };
  /* 화면에서 답한 요청은 사건에도 처리 표시를 남긴다 — 메신저가 응답 단추를 다시 그리지 않게 */
  const ans0 = MM.apAnswer;
  MM.apAnswer = function (G, id, act) { const r = ans0.apply(this, arguments); if (r.ok && G.P.icev) for (const e of G.P.icev.list) if (/^ap\.(req|counter)$/.test(e.kind) && e.data.appt === id && (!e.done || e.done.by === 'engine')) e.done = { d: G.M.day, act, by: 'screen' }; return r; };

  const adv0 = MM.advance;
  MM.advance = function (G) {
    const res = adv0(G); if (!res || !res.out) return res; const out = [];
    try { step(G, out); } catch (e) { (G.P.apErr = G.P.apErr || []).push(String(e && e.message || e).slice(0, 150)); if (G.P.apErr.length > 5) G.P.apErr.shift(); }
    if (out.length) { res.out.push(...out); if (out.some(e => e.pause)) res.pause = true; }   // P.alerts에는 쓰지 않는다 — 일정 알림은 P.appt와 P.icev(ap.*)에만 남긴다
    return res;
  };
})(typeof window !== 'undefined' ? window : globalThis);
