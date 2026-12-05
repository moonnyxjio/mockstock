/* MARKET MASTERS — 인재: 고유한 사람들의 시장. 플레이어와 라이벌이 같은 인재를 두고 경쟁하고, 사람은 자기 사정에 따라 들어오고 자라고 떠난다.
   임원 자리(c.execs)는 그대로 두고, 그 자리에 앉은 사람의 능력치가 자리의 역량(ab)이 된다 — 회사 성과와의 연결은 기존 경영 엔진이 맡는다. */
(function (root) {
  'use strict';
  const MM = root.MM, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), rnd = Math.round, KO = 'ko-KR';
  const big = v => { const a = Math.abs(v), s = v < 0 ? '-' : ''; return a >= 1e8 ? s + (a / 1e8).toFixed(a >= 1e10 ? 0 : 1) + '억' : s + rnd(a / 1e4).toLocaleString(KO) + '만'; }, pc = (v, d = 0) => (v * 100).toFixed(d) + '%';
  const h32 = (...xs) => { let h = 2166136261; for (const x of xs) { const s = String(x); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h = Math.imul(h ^ 0x9e3779b9, 2246822519); } return h >>> 0; };
  const MK = k => MM.bizMk(k), ttm = MM.bizTTM;
  MM.TAL_STATS = [['sci', '과학'], ['eng', '공학'], ['prog', '프로그래밍'], ['rnd', '연구개발'], ['cre', '창의성'], ['plan', '제품 기획'], ['fin', '재무'], ['inv', '투자'], ['strat', '경영 전략'], ['nego', '협상'], ['org', '조직관리'], ['mkt', '마케팅'], ['lead', '리더십'], ['exec', '실행력']];
  const SK = MM.TAL_STATS.map(s => s[0]);
  MM.TAL_FIELDS = { tech: { ko: '기술·연구', main: ['rnd', 'eng', 'prog', 'sci', 'cre'], roles: ['CTO', 'RES', 'RS2', 'RS3', 'RS4', 'RS5', 'RS6'] }, prod: { ko: '제품·마케팅', main: ['mkt', 'plan', 'cre', 'nego'], roles: ['CMO'] }, ops: { ko: '운영', main: ['org', 'exec', 'lead'], roles: ['COO'] }, fin: { ko: '재무·투자', main: ['fin', 'inv', 'nego', 'strat'], roles: ['CFO', 'CIO'] }, mgmt: { ko: '경영', main: ['strat', 'lead', 'exec', 'nego'], roles: ['CEO'] } };
  const RW = { CEO: { strat: 0.35, lead: 0.3, exec: 0.2, nego: 0.15 }, CTO: { rnd: 0.3, eng: 0.25, prog: 0.2, sci: 0.15, lead: 0.1 }, CMO: { mkt: 0.5, cre: 0.2, plan: 0.15, nego: 0.15 }, COO: { org: 0.45, exec: 0.35, lead: 0.2 }, CFO: { fin: 0.5, nego: 0.2, strat: 0.15, inv: 0.15 }, RES: { rnd: 0.4, sci: 0.25, cre: 0.2, eng: 0.15 }, CIO: { inv: 0.5, fin: 0.2, strat: 0.15, nego: 0.15 } };
  ['RS2', 'RS3', 'RS4', 'RS5', 'RS6'].forEach(r => (RW[r] = RW.RES));
  const isRS = r => /^RS\d$/.test(r), isTech = r => r === 'CTO' || r === 'RES' || isRS(r);
  MM.TAL_SRC = { open: { ko: '공개 채용', fee: 0.1 }, head: { ko: '헤드헌팅', fee: 0.25 }, univ: { ko: '대학·연구기관', fee: 0.03 }, event: { ko: '스타트업 행사', fee: 0.05 }, net: { ko: '업계 인맥', fee: 0.05 }, contest: { ko: '경진대회', fee: 0.03 }, distress: { ko: '위기 기업 출신', fee: 0.05 }, tip: { ko: '특별 제보', fee: 0.1 }, legacy: { ko: '기존 임원', fee: 0.1 }, self: { ko: '창업자 본인', fee: 0 } };
  MM.TAL_GRADES = [['D', '수습 인재', 0], ['C', '일반 실무자', 45], ['B', '숙련 전문가', 56], ['A', '핵심 인재', 67], ['S', '업계 최상위 전문가', 78], ['SS', '천재', 87], ['SSS', '시대를 대표하는 혁신가', 94]];
  const GOALS = { wealth: '큰돈을 버는 것', mastery: '자기 분야의 정점', founder: '언젠가 내 회사', stability: '오래 다닐 회사', fame: '이름을 남기는 것' };
  MM.TAL_GOALS = GOALS;
  const SUR = ['김', '이', '박', '최', '정', '강', '조', '윤', '장', '임', '한', '오', '서', '신', '권', '황', '안', '송', '류', '홍'], GIV = ['도현', '서윤', '민재', '하린', '준우', '지안', '태경', '수아', '현서', '유진', '시우', '채원', '건우', '다인', '선호', '예린', '재하', '소율', '은호', '나연', '주원', '세아', '동하', '가은', '윤재', '보민', '해준', '서진'];

  const store = P => { const W = MM.world(P); return W.tal || (W.tal = { list: [], seq: 0, mon: -1 }); };
  MM.talents = P => store(P).list;
  const byId = (P, id) => store(P).list.find(t => t.id === id), cos = P => MM.ensureBiz(P).cos, coOf = (P, id) => cos(P).find(c => c.id === id);
  MM.talById = byId;
  const roleAb = (t, role) => { const w = RW[role]; let s = 0; for (const k in w) s += w[k] * t.st[k]; return s; };
  MM.talRole = roleAb;
  const best = t => { let b = null, bv = -1; for (const r in RW) { const v = roleAb(t, r); if (v > bv) { bv = v; b = r; } } return { role: b, ab: bv }; };
  MM.talBest = best;
  const want = t => rnd(((2600e4 + Math.pow(best(t).ab, 2) * 1.1e4) * (0.85 + 0.3 * t.pers.money)) / 1e5) * 1e5;
  MM.talWant = want;
  const gradeOf = sc => { let g = MM.TAL_GRADES[0]; for (const x of MM.TAL_GRADES) if (sc >= x[2]) g = x; return g; };
  MM.talGrade = t => gradeOf(0.5 * best(t).ab + 0.5 * t.pot);                     // 실제 등급(화면에는 talView가 아는 만큼만 보여 준다)
  const note = (G, t, x) => { t.hist.push({ d: G.M.day, x }); if (t.hist.length > 40) t.hist.shift(); };

  /* ═════════ 고유 특성 ═════════ 잠재력이 아주 높은 드문 사람만 가진다. 타고나는 것이라 평생 바뀌지 않는다(잠재력과 고유번호로 정해진다).
     능력치를 올려 주는 것이 아니라, 맞는 자리와 맞는 회사에 앉았을 때 그 사람만 낼 수 있는 효과를 낸다 */
  MM.TAL_SIGS = {
    cap: { en: 'CAPITAL ALLOCATOR', ko: '자본배분 전문가', roles: ['CEO', 'CFO', 'CIO'], d: '쉬는 현금을 굴리고, 인수 값을 깎고, 지주회사에서는 자본배분을 빈틈없이 한다' },
    turn: { en: 'TURNAROUND GENIUS', ko: '부실기업 회생 전문가', roles: ['CEO', 'COO'], d: '적자이거나 위기에 빠진 회사에서만 힘을 쓴다 — 관리비·원가·대출 금리를 크게 줄인다. 흑자 회사에서는 평범하다' },
    vis: { en: 'VISIONARY', ko: '미래를 먼저 보는 사람', roles: ['CEO', 'CTO'], d: '차기 제품의 품질이 오르고, 새 사업 기회를 더 자주 찾아온다' },
    tech: { en: 'TECH PRODIGY', ko: '기술 천재', roles: ['CTO', 'CEO', 'RES', 'RS2', 'RS3', 'RS4', 'RS5', 'RS6'], d: '차기 제품 품질이 크게 오르고 연구가 빨라진다' },
    nego: { en: 'NEGOTIATOR', ko: '협상가', roles: ['CEO', 'CFO'], d: '회사·사업부를 살 때 파는 쪽이 받아들이는 값이 내려간다' },
    org: { en: 'ORGANIZATION MASTER', ko: '조직 운영의 대가', roles: ['CEO', 'COO', 'CFO', 'CIO'], d: '관리비를 줄이고 다른 임원의 성과를 끌어올린다. 지주회사 관리비도 크게 줄인다' },
    cost: { en: 'COST KILLER', ko: '원가 절감 전문가', roles: ['COO', 'CFO', 'CEO'], d: '제조원가와 관리비를 줄인다' },
    brand: { en: 'BRAND ARCHITECT', ko: '브랜드 설계자', roles: ['CMO', 'CEO'], d: '같은 마케팅비로 브랜드가 더 빨리 쌓인다' },
    risk: { en: 'RISK MASTER', ko: '위험 관리의 대가', roles: ['CFO', 'CEO', 'CIO'], d: '대출 금리가 내려가고 쉬는 현금에 이자가 붙는다' },
    founder: { en: 'SERIAL FOUNDER', ko: '연쇄 창업가', roles: ['CEO'], d: '세운 지 4년이 안 된 회사에서 제품 품질과 비용이 모두 좋아진다. 그 뒤로는 평범하다' }
  };
  const SIG_BY = { tech: ['tech', 'tech', 'vis'], prod: ['brand', 'brand', 'vis', 'nego'], ops: ['org', 'cost', 'turn'], fin: ['cap', 'risk', 'nego'], mgmt: ['cap', 'turn', 'vis', 'org', 'founder', 'nego', 'risk'] };
  MM.talSig = t => { if (!t || t.self || !(t.pot >= 85)) return null; const L = SIG_BY[t.field]; return L[h32(t.id, t.name, 'sig') % L.length]; };
  /* 산업 경력: 사람마다 주로 일해 온 시장이 있고(나이만큼 쌓여 있다), 우리 회사에서 일한 달수도 더해진다. 0~1 */
  const homeOf = t => MM.BIZ_MARKETS[h32(t.id, t.name, 'home') % MM.BIZ_MARKETS.length].k;
  MM.talHome = t => ({ mk: homeOf(t), mon: clamp((t.age - 26) * 6, 0, 96) });
  MM.talInd = (t, mk) => clamp(((homeOf(t) === mk ? clamp((t.age - 26) * 6, 0, 96) : 0) + ((t.xp && t.xp[mk]) || 0)) / 72, 0, 1);
  /* 경영 판단 프로필: 그 자리에 앉은 사람의 능력치가 실제 결정에 쓰인다. 0(평범)~1(최고). 낯선 산업에서는 덜, 익숙한 산업에서는 더 */
  const jv = v => clamp((v - 40) / 50, 0, 1);
  function profile(P, c, role) { const e = c.execs[role]; if (!e) return null; const t = e.tid ? byId(P, e.tid) : null; if (!t) { const j = jv(e.ab); return { strat: j, exec: j, lead: j, nego: j, fin: j, org: j, mkt: j, tech: j, ind: 0.5, sig: null, k: 1 }; }
    const ind = MM.coNoProd(c) ? 0.5 : MM.talInd(t, c.mk), k = (0.85 + 0.2 * (t.sat / 100)) * (0.82 + 0.32 * ind), s = t.st, J = { ind, sig: MM.talSig(t), k }; for (const [a, b] of [['strat', s.strat], ['exec', s.exec], ['lead', s.lead], ['nego', s.nego], ['fin', Math.max(s.fin, s.inv)], ['org', s.org], ['mkt', s.mkt], ['tech', Math.max(s.rnd, s.plan)]]) J[a] = jv(b * k); return J; }
  MM.talJ = profile;
  /* 경영진 효과: 달마다 다시 계산해 회사에 적어 둔다(c.fx). 경영 엔진은 이 값만 읽는다. 내 회사에만 있다 */
  function fxCalc(G, c) { const { M, P } = G, fx = { over: 0, cost: 0, z: 0, yld: 0, rate: 0, brand: 0, lead: 0, nego: 0, res: 0, why: [] }, J = profile(P, c, 'CEO'), F = profile(P, c, 'CFO'), h = MM.coHealth(c).k, hard = h >= 3 || c.lean > c.m || (c.rehab && !c.rehab.ok) || (c.st.launched && c.fin.length >= 30 && ttm(c, 'ni') < 0);   // 어려운 회사: 위기 상태이거나, 자리 잡을 때가 지났는데도 최근 한 해 적자(갓 세운 회사의 적자는 치지 않는다)
    if (J) { fx.over += 0.15 * J.exec; fx.lead += 0.16 * (J.lead - 0.4); fx.z += 2.2 * J.strat; fx.J = { strat: +J.strat.toFixed(2), nego: +J.nego.toFixed(2), exec: +J.exec.toFixed(2), ind: +J.ind.toFixed(2) }; }
    fx.yld = 0.6 * Math.max(J ? J.fin : 0, F ? F.fin : 0);
    for (const role in c.execs) { const e = c.execs[role], t = e && e.tid ? byId(P, e.tid) : null, k = t && MM.talSig(t); if (!k || !MM.TAL_SIGS[k].roles.includes(role)) continue; const S = MM.TAL_SIGS[k]; let on = true;
      if (k === 'cap') { fx.yld += 0.4; fx.nego += 0.05; } else if (k === 'turn') { if (hard) { fx.over += 0.25; fx.cost += 0.04; fx.rate += 1.5; } else on = false; } else if (k === 'vis') fx.z += 2; else if (k === 'tech') { fx.z += role === 'CEO' || role === 'CTO' ? 3 : 1; fx.res += 0.25; }
      else if (k === 'nego') fx.nego += 0.1; else if (k === 'org') { fx.over += c.hold ? 0.3 : 0.1; fx.lead += 0.05; } else if (k === 'cost') { fx.cost += 0.04; fx.over += 0.06; } else if (k === 'brand') fx.brand += 0.3; else if (k === 'risk') { fx.rate += 1; fx.yld += 0.2; }
      else if (k === 'founder') { if (c.m <= 48) { fx.z += 2; fx.over += 0.1; } else on = false; }
      fx.why.push(`${t.name} · ${S.en}${on ? '' : ' (지금 이 회사에서는 발휘되지 않음)'}`); }
    fx.over = +clamp(fx.over, 0, 0.42).toFixed(3); fx.cost = +clamp(fx.cost, 0, 0.08).toFixed(3); fx.yld = +clamp(fx.yld, 0, 1.2).toFixed(2); fx.lead = +clamp(fx.lead, -0.06, 0.16).toFixed(3); fx.z = +fx.z.toFixed(2); fx.nego = +clamp(fx.nego, 0, 0.15).toFixed(2); c.fx = fx;
    /* 임원 평가용 기록: 누적 급여와, 맡은 날의 회사·시장 상태 */
    for (const role in c.execs) { const e = c.execs[role]; if (!e) continue; e.paid = (e.paid || 0) + rnd(e.sal / 12); if (!e.b0) { const n = c.fin.length, f = c.fin[n - 1]; e.b0 = { m: c.m, d: M.day, late: e.tid && byId(P, e.tid) && byId(P, e.tid).emp && c.m - byId(P, e.tid).emp.m0 > 1 ? 1 : 0, ab: e.ab, rev: rnd(ttm(c, 'rev')), ni: rnd(ttm(c, 'ni')), share: f ? f.share : 0, val: rnd(MM.bizValue(P, M, c)), size: c.hold ? 0 : rnd(c.mkt.size), n: Math.min(12, n) }; } } }
  MM.talFxCalc = fxCalc;

  /* ═════════ 인재 생성 ═════════ */
  function make(G, R, src, o) {
    const { M, P } = G, T = store(P); o = o || {}; const fk = o.field || R.pick(src === 'univ' || src === 'contest' ? ['tech', 'tech', 'tech', 'prod', 'fin'] : src === 'head' ? ['mgmt', 'mgmt', 'ops', 'fin', 'tech', 'prod'] : ['tech', 'prod', 'ops', 'fin', 'mgmt']), F = MM.TAL_FIELDS[fk];
    const age = o.age || (src === 'univ' ? 22 + Math.floor(R.u() * 6) : src === 'contest' ? 20 + Math.floor(R.u() * 8) : src === 'head' ? 34 + Math.floor(R.u() * 18) : 25 + Math.floor(R.u() * 24));
    let pot = o.pot || clamp(rnd((src === 'univ' || src === 'contest' ? 66 : src === 'head' ? 72 : src === 'tip' ? 92 : 62) + R.n() * 12), 35, 99); if (src === 'tip') pot = Math.max(pot, 88);
    const mat = o.mat || clamp(Math.pow((age - 19) / 20, 0.6), 0.45, 1), st = {}; SK.forEach(k => { const i = F.main.indexOf(k); st[k] = rnd(clamp(i >= 0 ? pot * mat * (0.97 - 0.05 * i + 0.08 * R.u()) + R.n() * 2.5 : 20 + R.u() * 30, 8, pot)); });
    const pers = {}; ['money', 'env', 'indep', 'loyal', 'amb', 'auto', 'risk'].forEach(k => (pers[k] = +R.u().toFixed(2))); if (fk === 'tech') pers.auto = +clamp(pers.auto + 0.2, 0, 1).toFixed(2);
    const gk = [['wealth', pers.money], ['mastery', (pers.env + pers.auto) / 2], ['founder', pers.indep], ['stability', pers.loyal], ['fame', pers.amb]].sort((a, b) => b[1] - a[1])[0][0];
    let name = o.name; for (let i = 0; !name && i < 40; i++) { const n = R.pick(SUR) + R.pick(GIV); if (!T.list.some(t => t.name === n)) name = n; } if (!name) name = R.pick(SUR) + R.pick(GIV) + (T.seq + 1);
    const t = { id: ++T.seq, name, age, yr: Math.floor((M.day - P.startDay) / 252), field: fk, st, pot, pers, goal: gk, src, d: M.day, known: 0, sat: 60, loy: 50, emp: null, hist: [], works: [], neg: {} };
    T.list.push(t); note(G, t, `${MM.TAL_SRC[src].ko}로 알려짐`); return t;
  }
  /* 화면에 보여 줄 수 있는 정보. 조사하지 않은 사람은 능력치가 어림값이고 잠재력은 모른다 */
  MM.talMake = make;
  MM.talView = function (G, t) {
    const k = t.known, st = {}; SK.forEach(s => { st[s] = k >= 1 ? t.st[s] : clamp(rnd((t.st[s] + ((h32(G.M.seed, t.id, s) % 17) - 8)) / 5) * 5, 5, 95); });
    const j = (h32(G.M.seed, t.id, 'pot') % 9) - 4, w = k >= 2 ? 3 : 8, pot = k >= 1 ? [clamp(t.pot - w + (k >= 2 ? Math.sign(j) : j), 30, 99), clamp(t.pot + w + (k >= 2 ? Math.sign(j) : j), 30, 99)] : null, cur = best({ st }).ab;
    const g = pot ? [gradeOf(0.5 * cur + 0.5 * pot[0]), gradeOf(0.5 * cur + 0.5 * pot[1])] : [gradeOf(cur), gradeOf(cur)];
    return { st, pot, cur, best: best({ st }).role, grade: g[0][0] === g[1][0] ? g[0][0] : g[0][0] + '~' + g[1][0], gradeKo: pot ? (g[0][0] === g[1][0] ? g[1][1] : '잠재력에 따라 달라짐') : '현재 능력만 본 평가 — 잠재력 미확인', pers: k >= 2 ? t.pers : null, goal: k >= 2 ? GOALS[t.goal] : null, want: want(t) };
  };
  MM.talScout = function (G, tid) { const P = G.P, t = byId(P, tid); if (!t || t.gone) return { ok: false, msg: '찾을 수 없는 인재입니다.' }; if (t.known >= 2) return { ok: false, msg: '이미 정밀 조사를 마쳤습니다.' }; const ap = t.known + 1; if (P.ap < ap) return { ok: false, msg: `분석 포인트 ${ap}이 필요합니다 (매주 충전).` };
    P.ap -= ap; t.known++; note(G, t, t.known === 1 ? '스카우트 보고서 — 능력치와 잠재력 범위 확인' : '정밀 조사 — 성향과 목표 확인'); const v = MM.talView(G, t); return { ok: true, msg: `${t.name}: 등급 ${v.grade} · 잠재력 ${v.pot[0]}~${v.pot[1]}${t.known === 2 ? ' · 목표 「' + v.goal + '」' : ''}${t.known === 1 && MM.talSig(t) ? ' · 고유 특성 발견 — ' + MM.TAL_SIGS[MM.talSig(t)].en : ''}` }; };

  /* ═════════ 영입 협상 ═════════ */
  const stakeOf = (c, t) => c.inv.filter(i => i.tid === t.id).reduce((s, i) => s + i.sh, 0) / c.shares;
  function judge(G, c, t, of) {
    const { M, P } = G, p = t.pers, w = want(t), V = MM.bizValue(P, M, c), F = MM.TAL_FIELDS[t.field], h = MM.coHealth(c).k, stg = MM.coStage(c).k, own = (of.eq || 0) + (of.opt || 0);
    const uM = (of.sal + (of.bonus || 0) * of.sal * 0.5 + ((of.eq || 0) * V + (of.opt || 0) * V * 0.5) / 4) / w;
    const money = 0.55 * uM * (0.6 + 0.8 * p.money), env = p.env * (0.25 * (of.lab > 0 ? Math.min(1, (of.lab * 12) / (w * 0.25)) : 0) + (of.own ? 0.25 : 0)) + p.auto * (of.auto ? 0.3 : -0.15);
    const owner = p.indep * ((own >= 0.01 ? 0.25 : 0) + (of.power ? 0.2 : 0) + (of.role === 'CEO' ? 0.1 : 0) - 0.1), status = p.amb * (of.role === 'CEO' ? 0.3 : of.role === 'RES' ? 0.05 : isRS(of.role) ? 0.02 : 0.18) + (stg === 'leader' ? 0.08 : stg === 'estab' ? 0.04 : 0);
    const safe = p.loyal * (0.06 * (of.term || 1) + (h === 0 ? 0.1 : h <= 2 ? 0 : h <= 5 ? -0.2 : -0.4)), fit = F.roles.includes(of.role) ? 0.05 : -0.15, base = t.emp ? (1 - t.sat / 100) * 0.35 - 0.1 : 0.35 + Math.min(0.1, ((M.day - t.d) / 21) * 0.012);
    const score = money + env + owner + status + safe + fit + base, hints = [];
    if (uM < 1.05) hints.push([(1.1 - uM) * (0.6 + 0.8 * p.money), `보수가 기대에 못 미칩니다 — 연 ${big(w)}원 수준을 바랍니다`]); if (!of.auto && p.auto >= 0.5) hints.push([p.auto * 0.45, '일하는 방식을 스스로 정할 자율권을 중요하게 봅니다']);
    if (p.env >= 0.5 && !(of.lab > 0 || of.own)) hints.push([p.env * 0.4, '연구 예산이나 시설이 있는 환경을 원합니다']); if (p.indep >= 0.5 && own < 0.01) hints.push([p.indep * 0.4, '회사의 지분이나 경영 권한을 원합니다']);
    if (p.amb >= 0.6 && of.role !== 'CEO') hints.push([p.amb * 0.2, '더 무게 있는 직책을 바랍니다']); if (h >= 3 && p.loyal >= 0.4) hints.push([p.loyal * 0.4, '회사의 재무 상태를 불안해합니다']); if ((of.term || 1) < 3 && p.loyal >= 0.65) hints.push([p.loyal * 0.2, '오래 다닐 수 있는 장기 계약을 원합니다']);
    if (fit < 0) hints.push([0.2, '전문 분야와 맞지 않는 자리라고 느낍니다']); if (t.emp) hints.push([(t.sat / 100) * 0.4, '지금 회사에 만족하고 있어 웬만한 조건으로는 움직이지 않습니다']);
    return { ok: score >= 1, score, hints: hints.sort((a, b) => b[0] - a[0]).slice(0, 2).map(x => x[1]) };
  }
  MM.talCost = function (G, c, t, of) { const mk = MK(c.mk), V = MM.bizValue(G.P, G.M, c); return { fee: rnd(of.sal * (t.emp ? 0.3 : MM.TAL_SRC[t.src].fee)), lab1: of.own ? rnd(mk.devBase * 0.4) : 0, year: rnd(of.sal + (of.lab || 0) * 12), eqVal: rnd((of.eq || 0) * V), optVal: rnd((of.opt || 0) * V) }; };
  function seat(G, c, t, of) {                                   // 실제 입사 처리
    const { M, P } = G, old = c.execs[of.role], k = MM.talCost(G, c, t, of); if (old) { c.oneoff = (c.oneoff || 0) + rnd(old.sal * 0.25); const ot = old.tid && byId(P, old.tid); c.execs[of.role] = null; if (ot) free(G, ot, `${c.name}에서 교체되어 퇴사`); }
    if (t.emp) { const c2 = coOf(P, t.emp.cid); if (c2 && c2.execs[t.emp.role] && c2.execs[t.emp.role].tid === t.id) { c2.execs[t.emp.role] = null; MM.bizEmit(G, c2, 'exec', { name: t.name, role: MM.BIZ_ROLES[t.emp.role].ko }); } note(G, t, `${c2 ? c2.name : '이전 회사'}를 떠남`); }
    c.oneoff = (c.oneoff || 0) + k.fee + k.lab1; if (of.eq > 0) { const n = Math.floor((c.shares * of.eq) / (1 - of.eq)); c.shares += n; c.inv.push({ name: t.name, sh: n, d: M.day, amt: 0, kind: 'emp', tid: t.id }); }
    t.emp = { cid: c.id, role: of.role, since: M.day, m0: c.m, sal: rnd(of.sal), bonus: of.bonus || 0, lab: rnd(of.lab || 0), auto: of.auto ? 1 : 0, own: of.own ? 1 : 0, power: of.power ? 1 : 0, term: c.m + 12 * clamp(of.term || 1, 1, 5), opt: of.opt > 0 ? { pct: of.opt, vest: c.m + 24 } : null };
    t.sat = clamp(t.sat + 12, 0, 100); t.known = Math.max(t.known, 1); t.neg = {}; c.execs[of.role] = { tid: t.id, name: t.name, age: t.age, ab: rnd(roleAb(t, of.role)), sal: rnd(of.sal + (of.lab || 0) * 12), trait: t.pers.loyal >= 0.65 ? 'loyal' : t.pers.indep >= 0.7 ? 'ambi' : t.pers.money >= 0.65 ? 'merc' : 'loyal', q: 0, ask: 0 };
    note(G, t, `${c.name} ${ro(MM.BIZ_ROLES[of.role].ko)} 입사 — 연봉 ${big(of.sal)}원${of.eq > 0 ? `, 지분 ${pc(of.eq, 1)}` : ''}${of.opt > 0 ? `, 스톡옵션 ${pc(of.opt, 1)}` : ''}`); c.log.push({ d: M.day, t: 'ok', m: `${MM.BIZ_ROLES[of.role].ko} ${t.name} 영입 — 연봉 ${big(of.sal)}원` }); if (c.log.length > 60) c.log.shift();
  }
  function free(G, t, why, gone) { if (t.emp) { t.last = { cid: t.emp.cid, role: t.emp.role }; t.emp = null; } t.d = G.M.day; t.sat = 55; t.neg = {}; if (gone) t.gone = gone; note(G, t, why); }
  MM.talOffer = function (G, cid, tid, of) {
    const { M, P } = G, c = coOf(P, cid), t = byId(P, tid); if (!c || c.dead || c.owner !== 'me') return { ok: false, msg: '회사를 찾을 수 없습니다.' }; if (!t || t.gone) return { ok: false, msg: '찾을 수 없는 인재입니다.' }; if (!RW[of.role]) return { ok: false, msg: '직책을 고르세요.' };
    if (MM.coNoProd(c) && of.role !== 'CFO' && of.role !== 'CIO') return { ok: false, msg: `${c.hold ? '지주회사' : '점포 법인'}에는 재무 책임자와 투자 책임자만 둘 수 있습니다.` }; if (t.self) return { ok: false, msg: '본인입니다.' }; if (t.emp && t.emp.cid === cid) return { ok: false, msg: '이미 우리 회사 사람입니다.' }; if (isRS(of.role) && !c.execs[of.role] && MM.BIZ_TEAM.filter(r => c.execs[r]).length >= MM.teamCap(c)) return { ok: false, msg: `연구 인력 정원(${MM.teamCap(c)}명)이 찼습니다. 연구시설을 키우면 늘어납니다.` }; of = Object.assign({}, of, { sal: rnd(+of.sal || 0), bonus: clamp(+of.bonus || 0, 0, 0.5), opt: clamp(+of.opt || 0, 0, 0.05), eq: clamp(+of.eq || 0, 0, 0.1), lab: Math.max(0, rnd(+of.lab || 0)), term: clamp(Math.round(+of.term || 1), 1, 5) });
    if (!(of.sal >= 1e7)) return { ok: false, msg: '연봉은 1,000만 원 이상이어야 합니다.' }; const k = MM.talCost(G, c, t, of); if (k.fee + k.lab1 > c.cash) return { ok: false, msg: `영입 비용 ${big(k.fee + k.lab1)}원을 낼 법인 현금이 부족합니다.` };
    const q = Math.floor(c.m / 3), n = t.neg[cid] && t.neg[cid][1] === q ? t.neg[cid][0] : 0; if (n >= 3) return { ok: false, msg: `${MM.jo(t.name, '이', '가')} 더는 협상에 응하지 않습니다. 다음 분기에 다시 제안하세요.` };
    const r = judge(G, c, t, of); if (!r.ok) { t.neg[cid] = [n + 1, q]; return { ok: false, rej: 1, msg: `${MM.jo(t.name, '이', '가')} 제안을 거절했습니다 (이번 분기 ${n + 1}/3회)`, hints: r.hints }; }
    seat(G, c, t, of); return { ok: true, msg: `${MM.jo(t.name, '을', '를')} ${ro(MM.BIZ_ROLES[of.role].ko)} 영입했습니다`, fx: MM.talGrade(t)[0] };
  };
  MM.talFire = function (G, cid, role) { const P = G.P, c = coOf(P, cid), e = c && c.execs[role], t = e && e.tid && byId(P, e.tid); if (!e) return { ok: false, msg: '해당 임원이 없습니다.' }; if (e.self) return { ok: false, msg: '본인은 해임할 수 없습니다. 다른 사람을 이 자리에 영입하면 연구원 자리로 옮겨 갑니다.' }; const left = t && t.emp ? Math.max(0, t.emp.term - c.m) : 0, pen = rnd((e.sal / 12) * Math.min(12, 3 + left * 0.5));
    c.oneoff = (c.oneoff || 0) + pen; c.execs[role] = null; if (t) free(G, t, `${c.name}에서 해임`); return { ok: true, msg: `${MM.jo(e.name, '을', '를')} 내보냈습니다 — 위로금·잔여 계약 보상 ${big(pen)}원` }; };
  /* 빈자리 채우기: 라이벌과 위임받은 CEO가 쓴다. 조사 없이 지금 보이는 능력만 보고 뽑는다 */
  const ro = w => { const c = w.charCodeAt(w.length - 1), j = c >= 0xac00 && c <= 0xd7a3 ? (c - 0xac00) % 28 : 0; return w + (j && j !== 8 ? '으로' : '로'); };
  MM.talFill = function (G, c, capYear) { const P = G.P, got = []; if (c.m % 3 !== 1) return got; for (const role of ['CTO', 'CMO', 'COO', 'CFO', 'RES']) { if (c.execs[role]) continue; if (role === 'RES' && !(c.fin.length && c.fin[c.fin.length - 1].rev > 0)) continue;
      const cand = store(P).list.filter(t => !t.emp && !t.gone && MM.TAL_FIELDS[t.field].roles.includes(role) && want(t) <= capYear).sort((a, b) => roleAb(b, role) - roleAb(a, role))[0]; if (!cand || roleAb(cand, role) < 45) continue; const w = want(cand), fee = rnd(w * MM.TAL_SRC[cand.src].fee); if (fee > c.cash) continue;
      seat(G, c, cand, { role, sal: w, term: 2, auto: cand.pers.auto > 0.6 ? 1 : 0 }); got.push(cand.name); } return got; };

  /* ═════════ 매달: 성장 · 만족도 · 이직 ═════════ */
  function migrate(G) {                                          // 옛 방식 임원 → 고유 인재
    const { M, P } = G; for (const c of cos(P)) { if (c.dead) continue; if (!('CEO' in c.execs)) c.execs.CEO = null; if (!('RES' in c.execs)) c.execs.RES = null;
      for (const role in c.execs) { const e = c.execs[role]; if (!e || e.tid) continue; const R = MM.rng(h32(M.seed, c.id, role, e.name, 'mig')), F = Object.keys(MM.TAL_FIELDS).find(k => MM.TAL_FIELDS[k].roles.includes(role));
        const t = make(G, R, 'legacy', { field: F, age: e.age, name: store(P).list.some(x => x.name === e.name) ? null : e.name, pot: clamp(e.ab + 3 + Math.floor(R.u() * (e.age < 40 ? 12 : 5)), 40, 99), mat: 1 }); let k = e.ab / Math.max(1, roleAb(t, role)); for (const s in RW[role]) t.st[s] = rnd(clamp(t.st[s] * k, 8, 99)); t.pot = Math.max(t.pot, ...Object.keys(RW[role]).map(s => t.st[s]));
        if (e.trait === 'loyal') t.pers.loyal = Math.max(t.pers.loyal, 0.7); else if (e.trait === 'ambi') t.pers.indep = Math.max(t.pers.indep, 0.75); else if (e.trait === 'merc') t.pers.money = Math.max(t.pers.money, 0.75);
        t.emp = { cid: c.id, role, since: M.day - e.q * 63, m0: Math.max(0, c.m - e.q * 3), sal: e.sal, bonus: 0, lab: 0, auto: 0, own: 0, power: 0, term: c.m, opt: null }; t.known = 1; t.hist = []; note(G, t, `${c.name} ${MM.BIZ_ROLES[role].ko} 재직 중`); e.tid = t.id; } }
  }
  /* 발명가로 시작하면 내가 직접 연구원으로 일한다. 급여는 없고 떠나지 않는다. 회사가 없어지면 다음 회사로 옮겨 간다 */
  function selfSync(G) { const { M, P } = G; if (!P.cfg || P.cfg.path !== 'inventor') return; const T = store(P); let t = T.list.find(x => x.self);
    if (!t) { t = make(G, MM.rng(h32(M.seed, 'self')), 'self', { field: 'tech', age: 30, pot: 93, mat: 0.78, name: '나 (창업자)' }); t.self = 1; t.known = 2; t.sat = 100; t.loy = 100; t.pers = { money: 0, env: 0.5, indep: 0, loyal: 1, amb: 0.5, auto: 0.5, risk: 0.5 }; }
    if (t.emp) return; t.gone = '대기'; const c = MM.ensureBiz(P).cos.filter(x => x.owner === 'me' && !x.dead).sort((a, b) => (b.lab ? b.lab.lv : 0) - (a.lab ? a.lab.lv : 0) || a.id - b.id).find(x => x.kind !== 'store' && MM.BIZ_TEAM.filter(r => x.execs[r]).length < MM.teamCap(x)); if (!c) return;
    const role = MM.BIZ_TEAM.find(r => !c.execs[r]); t.emp = { cid: c.id, role, since: M.day, m0: c.m, sal: 0, bonus: 0, lab: 0, auto: 1, own: 0, power: 0, term: c.m + 9999, opt: null }; t.gone = null; c.execs[role] = { tid: t.id, name: t.name, age: t.age, ab: rnd(roleAb(t, role)), sal: 0, trait: 'loyal', q: 0, ask: 0, self: 1 }; note(G, t, `${c.name}에서 직접 연구를 맡음`); c.log.push({ d: M.day, t: 'ok', m: `내가 직접 ${MM.BIZ_ROLES[role].ko}으로 일합니다` }); }
  function sync(G) {                                             // 자리와 사람이 어긋난 곳을 맞춘다(해임·퇴사·회사 정리)
    const { M, P } = G; for (const t of store(P).list) { if (!t.emp) continue; const c = coOf(P, t.emp.cid), e = c && !c.dead && c.execs[t.emp.role];
      if (e && e.tid === t.id) continue; if (!c || c.dead) { t.src = 'distress'; free(G, t, `${c ? c.name : '회사'} ${c && c.deadWhy === '매각' ? '매각으로' : c && c.deadWhy === '합병' ? '합병으로' : '폐업으로'} 시장에 나옴`); continue; }
      const lab = c.mkt.npc.some(n => n.name === t.name + '랩'), ab0 = roleAb(t, t.emp.role); free(G, t, lab ? `${MM.jo(c.name, '을', '를')} 떠나 ${t.name}랩 창업` : `${c.name} 퇴사`, lab ? '창업' : null); if (lab && c.owner === 'me') labDeal(G, c, t, ab0); }
  }
  /* 회사를 떠나 창업한 사람의 회사는 스타트업 투자 제안으로 나온다. 성공 가능성은 그 사람의 역량에서 나온다 */
  function labDeal(G, c, t, ab) { const { M, P } = G, pv = P.priv, name = t.name + '랩'; if (!pv || pv.deals.some(d => d.name === name) || pv.inv.some(d => d.name === name)) return; const R = MM.rng(h32(M.seed, t.id, 'labdeal'));
    pv.deals.push({ id: ++pv.seq, name, field: MK(c.mk).ko, val: rnd(12 + ab * 0.35 + R.u() * 14) * 1e8, q: +clamp(0.2 + (ab - 45) / 60 + (t.pot - 70) / 150, 0.12, 0.95).toFixed(3), min: 5e6, exp: M.day + 126, pref: true, nego: 0, dd: null, tid: t.id });
    t.lab = name; P.alerts.push({ d: M.day, t: 'gold', m: `${name}이 첫 투자자를 찾습니다 — ${t.name}(${c.name} 출신)의 회사. WEALTH › 스타트업 투자`, tid: t.id }); if (P.alerts.length > 40) P.alerts.shift(); }
  function poolMonth(G, out) {
    const { M, P } = G, T = store(P), mo = Math.floor((M.day - P.startDay) / 21), R = MM.rng(h32(M.seed, 'tal', mo)); T.mon = mo;
    T.list.forEach(t => { if (t.fav && !t.emp && M.day - t.d > 21 * 18) t.fav = 0; }); T.list = T.list.filter(t => (t.emp || t.gone === '창업' || t.works.length || t.fav || t.hist.length > 2 ? true : M.day - t.d < 21 * 9)); { const g = T.list.filter(t => t.gone); if (g.length > 40) { const drop = new Set(g.slice(0, g.length - 40).map(t => t.id)); T.list = T.list.filter(t => !drop.has(t.id)); } }            // 아홉 달 동안 아무도 데려가지 않은 사람은 다른 길로 간다
    T.list.forEach(t => { if (!t.emp && !t.gone && (t.works.length || t.hist.length > 2) && M.day - t.d > 21 * 14 && !t.fav) { t.gone = '업계를 떠남'; note(G, t, '다른 일을 찾아 업계를 떠남'); } });
    const freeN = T.list.filter(t => !t.emp && !t.gone).length, n = freeN < 8 ? 4 : freeN < 16 ? 3 : 1; for (let i = 0; i < n; i++) { const x = R.u(), src = x < 0.3 ? 'open' : x < 0.45 ? 'head' : x < 0.65 ? 'univ' : x < 0.77 ? 'net' : x < 0.87 ? 'event' : x < 0.97 ? 'contest' : 'tip'; const t = make(G, R, src);
      if (src === 'tip' && cos(P).some(c => c.owner === 'me' && !c.dead)) out.push({ t: 'gold', k: 'tal', tid: t.id, m: `특별 제보 — 업계에서 조용히 이름이 도는 인재가 있습니다: ${t.name}(${t.age}세, ${MM.TAL_FIELDS[t.field].ko})` }); }
    if ((M.day - P.startDay) % 252 < 21) T.list.forEach(t => { if (!t.gone) t.age++; });
    T.list.forEach(t => { if (!t.emp && !t.gone) for (const k of MM.TAL_FIELDS[t.field].main) t.st[k] = Math.min(t.pot, +(t.st[k] + 0.01 * (t.pot - t.st[k])).toFixed(2)); });
  }
  const envOf = (c, t) => { const e = t.emp, peer = Math.max(0, ...Object.values(c.execs).filter(x => x && x.tid !== t.id).map(x => x.ab)), tech = isTech(e.role); return 1 + (c.execs[e.role] && c.execs[e.role].proj ? 0.6 : tech && c.dev && c.dev.st === 'run' ? (c.dev.risk === 'bold' ? 0.7 : 0.5) : 0) + (e.lab > 0 ? 0.3 : 0) + (e.own ? 0.3 : 0) + (e.auto && t.pers.auto > 0.5 ? 0.2 : 0) + (peer >= roleAb(t, e.role) + 8 ? 0.2 : 0) - (c.lean > c.m ? 0.3 : 0); };
  function coMonth(G, c, out) {                                  // 회사의 월 결산 날, 그 회사 사람들
    const { M, P } = G, me = c.owner === 'me';
    for (const role in c.execs) { const e = c.execs[role], t = e && e.tid && byId(P, e.tid); if (!t || !t.emp) continue; const em = t.emp, ten = c.m - em.m0, env = envOf(c, t), af = t.age < 30 ? 1.3 : t.age < 40 ? 1 : t.age < 50 ? 0.6 : 0.25, gx = (em.auto ? 1.1 : 1) * (Object.values(c.execs).some(x => x && x.tid !== t.id && x.ab >= 80) ? 1.12 : 1) * (MM.coHealth(c).k >= 3 ? 1.15 : 1) * (role === 'CEO' && c.auto && c.auto.on ? 1.15 : 1); let grew = 0; if (!MM.coNoProd(c)) (t.xp = t.xp || {})[c.mk] = (t.xp[c.mk] || 0) + 1;
      for (const k of SK) { const g = (RW[role][k] ? 0.035 * env * af * gx : 0.004) * (t.pot - t.st[k]); if (g > 0) { t.st[k] = Math.min(t.pot, +(t.st[k] + g).toFixed(2)); if (RW[role][k]) grew += g * RW[role][k]; } }
      if (t.self) { t.sat = 100; t.loy = 100; e.ab = rnd(clamp(roleAb(t, role), 1, 99)); e.age = t.age; e.sal = 0; continue; }
      const w = want(t), pay = em.sal / w, F = MM.TAL_FIELDS[t.field], h = MM.coHealth(c).k, fitv = F.roles.includes(role) ? 0 : -10, peer = Object.values(c.execs).some(x => x && x.tid !== t.id && x.ab >= 80);
      const tg = 52 + clamp(40 * (pay - 1), -22, 18) * (0.5 + t.pers.money) + (t.pers.auto > 0.55 ? (em.auto ? 10 : -12) : em.auto ? 3 : 0) + (t.pers.env > 0.5 ? (em.lab > 0 || em.own ? 9 : -6) : 0) + (grew > 0.25 ? 6 : 0) + (h >= 6 ? -15 : h >= 3 ? -8 : 0) + (c.lean > c.m ? -6 : 0) + (c.listed ? 4 : 0) + fitv + (peer ? 4 : 0) + (stakeOf(c, t) > 0 || em.opt ? 6 + 8 * t.pers.indep : t.pers.indep > 0.7 && ten > 24 ? -8 : 0);
      t.sat = +clamp(t.sat + (tg - t.sat) * 0.15, 0, 100).toFixed(1); t.loy = +clamp(t.loy + (t.sat > 60 ? 0.6 : t.sat < 40 ? -1.2 : 0), 0, 100).toFixed(1); if (ten >= 12) t.known = 2;
      if (e.sal > em.sal + em.lab * 12 + 1) { em.sal = e.sal - em.lab * 12; t.sat = clamp(t.sat + 10, 0, 100); em.term = Math.max(em.term, c.m + 12); note(G, t, `${c.name} 연봉 인상 — ${big(em.sal)}원`); }
      e.ab = rnd(clamp(roleAb(t, role) * (0.85 + 0.2 * (t.sat / 100)), 1, 99)); e.age = t.age; e.sal = em.sal + em.lab * 12;
      if (em.opt && c.m >= em.opt.vest) { const n = Math.floor((c.shares * em.opt.pct) / (1 - em.opt.pct)); c.shares += n; c.inv.push({ name: t.name, sh: n, d: M.day, amt: 0, kind: 'emp', tid: t.id }); em.opt = null; note(G, t, `스톡옵션 행사 — ${c.name} 주식 ${n.toLocaleString(KO)}주`); if (me) out.push({ t: '', k: 'biz', bid: c.id, m: `[${c.name}] ${t.name}의 스톡옵션이 행사됐습니다 — 내 지분 ${pc(MM.bizStake(c), 1)}` }); }
      if (em.bonus > 0 && c.m % 12 === 0 && c.fin.length >= 12 && ttm(c, 'ni') > 0) { c.oneoff = (c.oneoff || 0) + rnd(em.sal * em.bonus); t.sat = clamp(t.sat + 5, 0, 100); }
      const lock = c.m < em.term, R = MM.rng(h32(M.seed, t.id, c.m, 'mind'));
      if (c.m === em.term && w > em.sal * 1.05 && !e.ask) { e.ask = rnd(w / 1e5) * 1e5; (G.bev = G.bev || []).push({ type: 'ask', mk: c.mk, cid: c.id, role }); c.log.push({ d: M.day, t: '', m: `${t.name}의 계약이 끝났습니다 — 재계약 조건으로 연봉 ${big(e.ask)}원을 요구합니다` }); }
      else if (!lock && !e.ask && ten % 3 === 0 && t.sat < 40 && w > em.sal) { e.ask = rnd((w * 1.03) / 1e5) * 1e5; (G.bev = G.bev || []).push({ type: 'ask', mk: c.mk, cid: c.id, role }); if (me) out.push({ t: '', k: 'biz', bid: c.id, pause: 1, m: `[${c.name}] ${MM.BIZ_ROLES[role].ko} ${MM.jo(t.name, '이', '가')} 연봉 ${big(e.ask)}원을 요구합니다` }); }
      else if (!lock && t.sat < 22 && ten >= 6 && R.chance(0.5)) { c.execs[role] = null; MM.bizEmit(G, c, 'exec', { name: t.name, role: MM.BIZ_ROLES[role].ko }); c.log.push({ d: M.day, t: 'bad', m: `${MM.BIZ_ROLES[role].ko} ${t.name} 퇴사 — 불만이 쌓였습니다` }); if (me) out.push({ t: 'bad', k: 'biz', bid: c.id, pause: 1, m: `[${c.name}] ${MM.jo(t.name, '이', '가')} 회사를 떠났습니다 — 만족도가 바닥이었습니다` }); free(G, t, `${c.name} 퇴사 — 처우와 환경에 대한 불만`); }
    }
    for (const p of c.prods) if (p.by && !p._cr) { p._cr = 1; const t = byId(P, p.by); if (t) { t.works.push({ d: p.d, cid: c.id, co: c.name, name: p.name, q: rnd(p.Q - p.Tl) }); const ok = p.Q - p.Tl >= 0; for (const k of ok ? ['rnd', 'cre'] : ['exec', 'strat']) t.st[k] = Math.min(Math.max(t.pot, t.st[k]), +(t.st[k] + 1.5).toFixed(2)); note(G, t, `${c.name} 「${p.name}」 개발 — 출시 품질 ${p.Q - p.Tl >= 0 ? '+' : ''}${rnd(p.Q - p.Tl)}`); } }
  }

  /* 연구 성과: 참여한 사람의 이력에 남고, 성공하면 연구 능력이 조금 오른다 */
  MM.talCredit = function (G, tids, x) { for (const id of tids) { const t = byId(G.P, id); if (!t) continue; (t.inv = t.inv || []).push({ d: G.M.day, co: x.co, tech: x.tech, res: x.res }); if (t.inv.length > 20) t.inv.shift(); for (const k of x.ok ? ['rnd', 'sci'] : ['exec']) t.st[k] = Math.min(Math.max(t.pot, t.st[k]), +(t.st[k] + 1.5).toFixed(2)); t.sat = clamp(t.sat + (x.ok ? 6 : -3), 0, 100); note(G, t, `${x.co} 「${x.tech}」 연구 — ${x.res}`); } };

  /* ═════════ CEO 위임 ═════════ */
  MM.AUTO_PERM = [['price', '제품 가격 조정'], ['mktg', '마케팅 예산'], ['dev', '제품 개발·출시·단종'], ['res', '연구 착수'], ['capex', '생산설비 투자'], ['hire', '임원 채용·연봉'], ['cut', '인력 감축·설비 매각'], ['raise', '외부 투자 유치'], ['debt', '대출·채무 조정'], ['repay', '부채 상환'], ['div', '배당'], ['divacq', '사업부 인수'], ['acq', '기업 인수 (늘 승인 요청)']];
  /* 전략 프리셋: CEO가 같은 경영 행동을 어떤 강도로 고르는지를 정한다. 수익을 보장하는 스위치가 아니다 */
  MM.AUTO_GOALS = {
    growth: { ko: '공격적 성장', d: '싸게 팔고 크게 개발하고 빚도 쓴다', V: { price: 0.97, delta: 6, risk: 'bold', bud: 1.4, vc: 1, mk: 1.2, lev: 1, div: 0, save: 0, fold: 0 } },
    tech: { ko: '기술혁신', d: '개발·연구에 가장 많이 쓴다. 제값을 받는다', V: { price: 1.03, delta: 8, risk: 'bold', bud: 1.6, vc: 1, mk: 0.9, lev: 0, div: 0, save: 0, fold: 0 } },
    share: { ko: '시장점유율 확대', d: '가격을 낮추고 마케팅을 크게 한다', V: { price: 0.92, delta: 4, risk: 'safe', bud: 1.0, vc: 1, mk: 1.5, lev: 1, div: 0, save: 0, fold: 0 } },
    bal: { ko: '균형', d: '성장과 수익을 반반', V: { price: 1.0, delta: 4, risk: 'safe', bud: 1.1, vc: 1, mk: 1.0, lev: 1, div: 0, save: 0, fold: 0 } },
    profit: { ko: '안정적 수익', d: '제값을 받고 지출을 줄인다. 해마다 배당', V: { price: 1.05, delta: 3, risk: 'safe', bud: 0.9, vc: 0, mk: 0.8, lev: 0, div: 1, save: 0, fold: 0 } },
    lean: { ko: '비용 절감', d: '지출을 죄고 일찍 감축한다', V: { price: 1.02, delta: 3, risk: 'safe', bud: 0.7, vc: 0, mk: 0.6, lev: 0, div: 0, save: 0, fold: 0, cutAt: 7 } },
    cash: { ko: '현금 축적', d: '설비·개발을 미루고 빚부터 갚는다', V: { price: 1.04, delta: 3, risk: 'safe', bud: 0.6, vc: 0, mk: 0.6, lev: 0, div: 0, save: 0, fold: 0, hoard: 1 } },
    divd: { ko: '고배당', d: '남는 돈을 주주에게 돌린다', V: { price: 1.05, delta: 3, risk: 'safe', bud: 0.8, vc: 0, mk: 0.8, lev: 0, div: 2, save: 0, fold: 0 } },
    turn: { ko: '부실기업 회생', d: '일찍 줄이고, 필요하면 빚과 투자로 버틴다', V: { price: 1.0, delta: 4, risk: 'safe', bud: 0.8, vc: 1, mk: 0.7, lev: 1, div: 0, save: 0, fold: 0, cutAt: 8 } }
  };
  /* CEO와 전략의 궁합: 성격과 능력에 맞는 전략을 맡기면 판단이 더 정확해진다 */
  MM.autoFit = function (P, c, goal) { const e = c.execs.CEO, t = e && e.tid ? byId(P, e.tid) : null; if (!t) return { f: 1, ko: '보통' }; const r = t.pers.risk, am = t.pers.amb, s = t.st;
    const f = clamp(goal === 'growth' || goal === 'share' ? 0.88 + 0.24 * (r + am) / 2 : goal === 'tech' ? 0.88 + 0.24 * (r * 0.5 + (s.strat || 50) / 200) : goal === 'profit' || goal === 'divd' || goal === 'cash' ? 1.12 - 0.24 * r : goal === 'lean' || goal === 'turn' ? 0.88 + 0.24 * ((s.exec || 50) / 100) : 1, 0.85, 1.15); return { f, ko: f >= 1.05 ? '잘 맞음' : f <= 0.95 ? '안 맞음' : '보통' }; };
  MM.autoOf = c => { const a = c.auto || (c.auto = { on: false, goal: 'bal', perm: { price: 1, mktg: 1, dev: 1, capex: 1, hire: 0, cut: 1, debt: 0, raise: 0, div: 0 }, minCash: 0, maxSpend: 1e9, maxDebt: 0, rep: [] }); if (a.perm.repay == null) a.perm.repay = a.perm.debt ? 1 : 0; if (a.maxRD == null) { a.maxRD = a.maxSpend; a.maxLev = -1; a.maxInv = 0; a.minRet = 0.08; a.approve = 5e8; } return a; };   // maxLev<0 이면 부채 한도를 금액(maxDebt)으로 본다
  MM.autoSet = function (G, cid, patch) { const c = coOf(G.P, cid); if (!c || c.owner !== 'me') return { ok: false, msg: '회사를 찾을 수 없습니다.' }; const a = MM.autoOf(c); if (patch.on && c.hold) return { ok: false, msg: '지주회사에는 맡길 일상 경영이 없습니다.' }; if (patch.on && c.kind === 'store') return { ok: false, msg: '점포 법인의 운영은 「점포 · 프랜차이즈」에서 정합니다 — 맡길 제품 경영이 없습니다.' }; if (patch.on && !c.execs.CEO) return { ok: false, msg: '대표 경영인(CEO)을 먼저 영입해야 맡길 수 있습니다.' };
    if (patch.perm) Object.assign(a.perm, patch.perm); ['on', 'goal'].forEach(k => { if (patch[k] !== undefined) a[k] = patch[k]; }); if (patch.on !== undefined) a.keep = patch.on ? 1 : 0; ['minCash', 'maxSpend', 'maxDebt', 'maxRD', 'maxInv', 'approve'].forEach(k => { if (patch[k] !== undefined && isFinite(+patch[k]) && +patch[k] >= 0) a[k] = rnd(+patch[k]); }); if (patch.maxLev !== undefined && isFinite(+patch.maxLev)) a.maxLev = +patch.maxLev < 0 ? -1 : clamp(+patch.maxLev, 0, 5); if (patch.minRet !== undefined && isFinite(+patch.minRet)) a.minRet = clamp(+patch.minRet, 0, 1); if (!MM.AUTO_GOALS[a.goal]) a.goal = 'bal'; return { ok: true, msg: a.on ? '일상 경영을 CEO에게 맡겼습니다' : '위임 설정을 바꿨습니다' }; };
  function autoRun(G, c, out) {
    const { M, P } = G, a = c.auto && MM.autoOf(c), ceo = c.execs.CEO; if (!a || !a.on) return; if (!ceo) { a.on = false; out.push({ t: 'bad', k: 'biz', bid: c.id, pause: 1, m: `[${c.name}] CEO 자리가 비어 위임이 끝났습니다 — 직접 경영으로 돌아갑니다` }); return; }
    const skill = clamp(((ceo.ab - 40) / 50) * MM.autoFit(P, c, a.goal).f, 0, 1), V = (MM.AUTO_GOALS[a.goal] || MM.AUTO_GOALS.bal).V, lag = MM.rng(h32(M.seed, c.id, c.m, 'ceolag')).chance(0.5 * (1 - skill)), o = { perm: a.perm, minCash: a.minCash, maxSpend: a.maxSpend, maxRD: a.maxRD, maxDebt: a.maxLev >= 0 ? Math.max(0, rnd(a.maxLev * (c.paidIn + c.retained))) : a.maxDebt, skill, lag }, done = MM.manageCo(G, c, V, o) || [], K = c.mkt;   // 역량이 낮을수록 결정을 미루는 달이 많다
    if (lag) done.push('판단 지연 — 이번 달은 개발·마케팅·설비·채용 결정을 미룸');
    if (a.perm.price && !lag) for (const p of c.prods.filter(x => x.alive)) { const mis = Math.exp(MM.rng(h32(M.seed, c.id, p.id, 'ceoprice', ceo.tid || 0)).n() * 0.2 * (1 - skill)), cap0 = c.cap > 0 ? clamp(MM.bizIdleCap(c) / c.cap, 0, 1) : 0, read = 1 + (c.fx && c.fx.J ? c.fx.J.strat : skill) * clamp(0.6 * (c.lost || 0) - 0.12 * Math.max(0, cap0 - 0.25), -0.06, 0.12), fair = K.pref * V.price * (1 + 0.01 * (p.Q - K.T)) * mis * read, gap = fair / p.price - 1; if (Math.abs(gap) > 0.06) { const np = rnd(p.price * (1 + clamp(gap, -0.04, 0.04))); MM.bizPrice(G, c.id, p.id, np); done.push(`「${p.name}」 가격 ${gap > 0 ? '인상' : '인하'}`); } }
    if (a.perm.res && !lag && MM.resStart && c.lab && c.lab.lv) { const I = MM.labInfo(c), fr = MM.BIZ_TEAM.filter(r => c.execs[r] && !c.execs[r].proj);
      if (fr.length && I.used < I.cap) { const R2 = MM.rng(h32(M.seed, c.id, c.m, 'ceores')), V2 = MM.techView(G, c).filter(v => v.st === 'can' && v.n.cost / v.n.mon <= Math.min(a.maxSpend, a.maxRD) && c.cash - v.n.cost * 1.5 > a.minCash), fit = V2.filter(v => MM.TECH_TREES[v.n.tree].mk.includes(c.mk) && v.ck.patentable), pool = fit.length && R2.chance(0.4 + 0.6 * skill) ? fit : V2, v = pool.sort((x, y) => x.n.cost - y.n.cost)[0];
        if (v) { const r = MM.resStart(G, c.id, { tech: v.n.k, budget: v.n.cost / v.n.mon, risk: a.goal === 'growth' || a.goal === 'tech' ? 'bold' : 'safe', team: fr.slice(0, Math.max(1, Math.ceil(fr.length / (I.cap - I.used)))) }); if (r.ok) done.push(`「${v.n.ko}」 연구 착수`); } } }
    if (done.length) { c.log.push({ d: M.day, t: '', m: `CEO ${ceo.name}: ${done.join(' · ')}` }); if (c.log.length > 60) c.log.shift(); a.rep.push({ m: c.m, d: M.day, x: done.join(' · ') }); if (a.rep.length > 12) a.rep.shift(); }
    if (c.m % 3 === 0 && c.fin.length >= 3) out.push({ t: '', k: 'biz', bid: c.id, m: `[${c.name}] CEO ${ceo.name}의 분기 보고 — 매출 ${big(ttm(c, 'rev', 3))}원 · 순이익 ${big(ttm(c, 'ni', 3))}원 · 현금 ${big(c.cash)}원` });
  }

  /* ═════════ 인재 사건 → 경영 결정 카드 ═════════ */
  const T_ = (G, s) => byId(G.P, s.tid), dil = (G, c, t, pct) => { const n = Math.floor((c.shares * pct) / (1 - pct)); c.shares += n; c.inv.push({ name: t.name, sh: n, d: G.M.day, amt: 0, kind: 'emp', tid: t.id }); return n; }, mine = (P, c) => Object.keys(c.execs).map(r => c.execs[r] && c.execs[r].tid && byId(P, c.execs[r].tid)).filter(Boolean);
  const slotFor = (o, role) => (MM.BIZ_TEAM.includes(role) ? (MM.BIZ_TEAM.filter(r => o.execs[r]).length < MM.teamCap(o) ? MM.BIZ_TEAM.find(r => !o.execs[r]) : null) : o.execs[role] ? null : role);   // 옮겨 갈 회사에 앉을 자리가 있는가
  const mineC = (P, c) => mine(P, c).filter(t => !t.self);          // 카드에는 창업자 본인이 나오지 않는다
  MM.TAL_CARDS = {
    gem: { cd: 9, urg: '전략', on: (G, c, x) => { const t = store(G.P).list.find(t => !t.emp && !t.gone && !t.gem && t.known === 0 && t.pot >= 86 && t.age <= 29 && MM.TAL_FIELDS[t.field].roles.some(r => !c.execs[r])); if (!t || !x.R.chance(0.3)) return null; t.gem = 1; t.fav = 1; return { tid: t.id }; }, title: (c, x, s) => '아직 이름 없는 인재에 대한 소문',
      body: (c, x, s, G) => { const t = T_(G, s), v = MM.talView(G, t); return `${MM.TAL_SRC[t.src].ko} 쪽에서 ${t.name}(${t.age}세, ${MM.TAL_FIELDS[t.field].ko}) 씨가 남다르다는 이야기가 들립니다. 지금 드러난 능력은 ${v.grade}등급 수준이고 희망 연봉은 ${big(v.want)}원입니다. 잠재력은 조사해 봐야 압니다 — 소문이 과장일 수도 있습니다.`; },
      o: [['정밀 조사를 맡긴다', () => '분석 포인트 3으로 능력·잠재력·성향 확인', (G, c, x, s) => { const t = T_(G, s); let m = ''; while (t.known < 2) { const r = MM.talScout(G, t.id); m = r.msg; if (!r.ok) break; } return m; }, (c, x, G) => (G.P.ap < 3 ? '분석 포인트 부족' : '')],
        ['조사 없이 바로 제안한다', (c, x, s, G) => `희망 연봉 +10%, 자율권 보장 — ${big(want(T_(G, s)) * 1.1)}원`, (G, c, x, s) => { const t = T_(G, s), role = MM.TAL_FIELDS[t.field].roles.find(r => !c.execs[r]); if (!role) return '맡길 빈자리가 없습니다'; const r = MM.talOffer(G, c.id, t.id, { role, sal: want(t) * 1.1, auto: 1, term: 3 }); return r.msg + (r.hints ? ' — ' + r.hints[0] : ''); }],
        ['지켜본다', () => '인재 시장 관심 목록에 남는다', () => '']], def: 2 },
    indep: { cd: 18, urg: '긴급', on: (G, c, x) => { const t = mineC(G.P, c).find(t => t.pers.indep >= 0.65 && roleAb(t, t.emp.role) >= 68 && c.m - t.emp.m0 >= 12 && t.sat < 62 && stakeOf(c, t) === 0 && !t.emp.opt); return t && x.R.chance(0.25) ? { tid: t.id } : null; }, title: (c, x, s, G) => `${byId(G.P, s.tid).name}의 독립 계획`,
      body: (c, x, s, G) => { const t = T_(G, s); return `${MM.BIZ_ROLES[t.emp.role].ko} ${t.name}(직책 역량 ${rnd(roleAb(t, t.emp.role))}) 씨가 나가서 자기 회사를 차릴 생각을 하고 있습니다. 월급쟁이로 끝나고 싶지 않다는 것입니다. 붙잡으려면 회사의 일부를 나눠야 하고, 보내면 같은 시장의 경쟁자가 됩니다.`; },
      o: [['지분 2%를 준다', c => `신주 발행 — 내 지분 ${pc(MM.bizStake(c), 1)} → ${pc(MM.bizStake(c) * 0.98, 1)}`, (G, c, x, s) => { const t = T_(G, s); dil(G, c, t, 0.02); t.sat = clamp(t.sat + 25, 0, 100); t.loy = clamp(t.loy + 20, 0, 100); note(G, t, `${c.name} 지분 2%를 받고 남음`); return `${MM.jo(t.name, '이', '가')} 주주가 되어 남기로 했습니다`; }],
        ['사내에서 독립적으로 일하게 한다', (c, x) => `자율권 + 연구 예산 월 ${big(x.b0 * 0.3)}원`, (G, c, x, s) => { const t = T_(G, s); t.emp.auto = 1; t.emp.lab = Math.max(t.emp.lab, rnd(x.b0 * 0.3)); t.emp.power = 1; t.sat = clamp(t.sat + 14, 0, 100); note(G, t, `${c.name}에서 독립 조직을 맡음`); return x.R.chance(0.4 + 0.5 * (1 - t.pers.indep)) ? `${MM.jo(t.name, '이', '가')} 받아들였습니다` : (t.sat = clamp(t.sat - 10, 0, 100), `${MM.jo(t.name, '이', '가')} 일단 남았지만 마음은 반쯤 떠났습니다`); }],
        ['보내 준다', () => '같은 시장의 경쟁사가 된다', (G, c, x, s) => { const t = T_(G, s), K = c.mkt, role = t.emp.role; c.execs[role] = null; if (K.npc.length < 6 && !MM.coNoProd(c)) K.npc.push({ id: ++K.nseq, name: t.name + '랩', strat: 'fast', Q: K.T + roleAb(t, role) / 14, adj: 1, B: 40, next: K.m + 12, low: 0, sh0: 0, war: 0 }); MM.bizEmit(G, c, 'exec', { name: t.name, role: MM.BIZ_ROLES[role].ko }); const ab0 = roleAb(t, role); free(G, t, `${MM.jo(c.name, '을', '를')} 떠나 ${t.name}랩 창업`, '창업'); labDeal(G, c, t, ab0); return `${MM.jo(t.name, '이', '가')} 회사를 떠나 ${t.name}랩을 세웠습니다 — 스타트업 투자 제안으로 올라왔습니다`; }]], def: 2 },
    nomgmt: { cd: 24, urg: '전략', on: (G, c, x) => { const e = c.execs.CTO, t = e && e.tid && byId(G.P, e.tid); return t && !c.execs.RES && t.pers.auto >= 0.7 && t.sat < 58 && c.m - t.emp.m0 >= 6 ? { tid: t.id } : null; }, title: (c, x, s, G) => `${byId(G.P, s.tid).name}, 경영보다 연구를 원한다`,
      body: (c, x, s, G) => { const t = T_(G, s); return `기술 총괄 ${MM.jo(t.name, '이', '가')} 회의와 보고에 지쳤다며 연구에만 집중하고 싶다고 합니다. 수석 연구원으로 옮기면 개발 중인 제품의 완성도는 오르지만 기술 총괄 자리가 빕니다.`; },
      o: [['수석 연구원으로 옮긴다', () => '자율권 보장 — 기술 총괄은 공석', (G, c, x, s) => { const t = T_(G, s), e = c.execs.CTO; c.execs.CTO = null; t.emp.role = 'RES'; t.emp.auto = 1; c.execs.RES = Object.assign(e, { ab: rnd(roleAb(t, 'RES')) }); if (c.dev) c.dev.lead = t.id; t.sat = clamp(t.sat + 22, 0, 100); note(G, t, `${c.name} 수석 연구원으로 전환`); return `${MM.jo(t.name, '이', '가')} 수석 연구원이 됐습니다`; }],
        ['연봉을 올려 설득한다', (c, x, s, G) => `연봉 +15% — ${big(T_(G, s).emp.sal * 1.15)}원`, (G, c, x, s) => { const t = T_(G, s); t.emp.sal = rnd((t.emp.sal * 1.15) / 1e5) * 1e5; t.sat = clamp(t.sat + 8, 0, 100); return `${MM.jo(t.name, '이', '가')} 당분간 자리를 지키기로 했습니다`; }], ['지금 역할을 요구한다', () => '만족도가 크게 떨어진다', (G, c, x, s) => { const t = T_(G, s); t.sat = clamp(t.sat - 15, 0, 100); return ''; }]], def: 2 },
    breakthrough: { cd: 12, urg: '운영', on: (G, c, x) => { if (!x.dev || x.dev.prog < 0.3 || x.dev.prog > 0.85 || x.dev.bt) return null; const t = x.dev.lead && byId(G.P, x.dev.lead); return t && t.emp && t.emp.cid === c.id && x.R.chance(0.04 + Math.max(0, t.pot - 70) * 0.004 + (t.emp.auto ? 0.03 : 0)) ? (x.dev.bt = 1, x.dev.z += 3, { tid: t.id }) : null; }, title: (c, x, s, G) => `${byId(G.P, s.tid).name}의 돌파구`,
      body: (c, x, s, G) => { const t = T_(G, s); return `「${c.dev.name}」 개발을 맡은 ${MM.jo(t.name, '이', '가')} 막혀 있던 문제를 풀어냈습니다. 완성 품질이 예상보다 3 올라갑니다(이미 반영됨). 이 성과를 어떻게 대우하느냐에 따라 이 사람이 회사를 보는 눈이 달라집니다.`; },
      o: [['성과급을 준다', (c, x, s, G) => `연봉의 20% — ${big(T_(G, s).emp.sal * 0.2)}원`, (G, c, x, s) => { const t = T_(G, s); MM.boardSpend(c, t.emp.sal * 0.2); t.sat = clamp(t.sat + 15, 0, 100); t.loy = clamp(t.loy + 10, 0, 100); note(G, t, `「${c.dev.name}」 돌파구 — 성과급`); return `${t.name}에게 성과급을 지급했습니다`; }],
        ['자율권과 연구 예산을 준다', (c, x) => `월 ${big(x.b0 * 0.2)}원`, (G, c, x, s) => { const t = T_(G, s); t.emp.auto = 1; t.emp.lab = Math.max(t.emp.lab, rnd(x.b0 * 0.2)); t.sat = clamp(t.sat + 12, 0, 100); note(G, t, `「${c.dev.name}」 돌파구 — 연구 예산 확보`); return `${t.name}의 연구 예산을 잡았습니다`; }], ['회사의 성과로 돌린다', () => '비용 없음 — 만족도가 떨어진다', (G, c, x, s) => { const t = T_(G, s); t.sat = clamp(t.sat - 12, 0, 100); note(G, t, `「${c.dev.name}」 돌파구 — 별다른 보상 없음`); return ''; }]], def: 2 },
    rivalpoach: { cd: 9, urg: '긴급', on: (G, c, x) => { const rc = MM.ensureBiz(G.P).cos.filter(o => o.owner !== 'me' && !o.dead && o.kind !== 'store' && o.cash > 1e8); for (const t of mineC(G.P, c)) { if (c.m < t.emp.term && t.sat >= 45) continue; const o = rc.find(o => slotFor(o, t.emp.role) && want(t) * 1.2 < Math.max(o.cash * 0.05, (o.fin.length ? o.fin[o.fin.length - 1].rev : 0) * 0.4)); if (o && (t.sat < 55 || roleAb(t, t.emp.role) >= 78) && x.R.chance(0.2)) return { tid: t.id, oc: o.id }; } return null; }, title: (c, x, s, G) => `${(coOf(G.P, s.oc) || {}).name}, ${byId(G.P, s.tid).name}에게 영입 제안`,
      body: (c, x, s, G) => { const t = T_(G, s), o = coOf(G.P, s.oc), r = G.M.rivals.find(v => v.k === o.owner); return `${r ? r.ko + '의 ' : ''}${MM.jo(o.name, '이', '가')} ${MM.BIZ_ROLES[t.emp.role].ko} ${t.name}에게 연봉 ${big(want(t) * 1.2)}원을 제시했습니다. 지금 연봉은 ${big(t.emp.sal)}원입니다. 보내면 그 회사의 같은 자리에 앉습니다.`; },
      o: [['같은 연봉을 맞춰 준다', (c, x, s, G) => `연봉 ${big(want(T_(G, s)) * 1.2)}원`, (G, c, x, s) => { const t = T_(G, s); t.emp.sal = rnd((want(t) * 1.2) / 1e5) * 1e5; t.sat = clamp(t.sat + 15, 0, 100); t.emp.term = Math.max(t.emp.term, c.m + 12); note(G, t, `${MM.jo(c.name, '이', '가')} 영입 제안에 맞서 연봉 인상`); return `${MM.jo(t.name, '이', '가')} 남기로 했습니다`; }],
        ['스톡옵션 1%를 준다', () => '2년 뒤 행사 — 그때 지분이 희석된다', (G, c, x, s) => { const t = T_(G, s); t.emp.opt = { pct: 0.01, vest: c.m + 24 }; t.emp.term = Math.max(t.emp.term, c.m + 24); t.sat = clamp(t.sat + 10 + 12 * t.pers.indep, 0, 100); note(G, t, `${c.name} 스톡옵션 1% 부여`); return `${MM.jo(t.name, '이', '가')} 2년 더 남기로 했습니다`; }],
        ['보내 준다', () => '상대 회사가 그만큼 강해진다', (G, c, x, s) => { const t = T_(G, s), o = coOf(G.P, s.oc); if (!o || o.dead) return ''; const nr = slotFor(o, t.emp.role); if (!nr) return `${o.name}에 자리가 없어 이직이 무산됐습니다`; seat(G, o, t, { role: nr, sal: want(t) * 1.2, term: 2 }); return `${MM.jo(t.name, '이', '가')} ${ro(o.name)} 옮겼습니다`; }]], def: 2 },
    clash: { cd: 24, urg: '전략', on: (G, c, x) => { const ts = mineC(G.P, c).filter(t => roleAb(t, t.emp.role) >= 72 && c.m - t.emp.m0 >= 6 && (t.pers.amb >= 0.55 || t.pers.auto >= 0.6)).sort((a, b) => roleAb(b, b.emp.role) - roleAb(a, a.emp.role)); return ts.length >= 2 && x.R.chance(0.15) ? { tid: ts[0].id, tid2: ts[1].id } : null; }, title: (c, x, s, G) => `${MM.jo(byId(G.P, s.tid).name, '과', '와')} ${byId(G.P, s.tid2).name}, 방향을 두고 충돌`,
      body: (c, x, s, G) => { const a = T_(G, s), b = byId(G.P, s.tid2); return `${MM.BIZ_ROLES[a.emp.role].ko} ${a.name}(역량 ${rnd(roleAb(a, a.emp.role))}) 씨와 ${MM.BIZ_ROLES[b.emp.role].ko} ${b.name}(역량 ${rnd(roleAb(b, b.emp.role))}) 씨가 회사가 갈 방향을 두고 부딪치고 있습니다. 둘 다 물러설 사람이 아닙니다. 누구 손을 들어도 한쪽은 상처를 입고, 그대로 두면 둘 다 지칩니다.`; },
      o: [[(c, x, s, G) => `${T_(G, s).name}의 손을 든다`, (c, x, s, G) => `${byId(G.P, s.tid2).name}의 만족도가 크게 떨어진다`, (G, c, x, s) => { const a = T_(G, s), b = byId(G.P, s.tid2); a.sat = clamp(a.sat + 8, 0, 100); b.sat = clamp(b.sat - 18, 0, 100); note(G, b, `${c.name}에서 ${MM.jo(a.name, '과', '와')}의 방향 다툼에서 밀림`); return `${a.name}의 방향으로 정리했습니다`; }],
        [(c, x, s, G) => `${byId(G.P, s.tid2).name}의 손을 든다`, (c, x, s, G) => `${T_(G, s).name}의 만족도가 크게 떨어진다`, (G, c, x, s) => { const a = T_(G, s), b = byId(G.P, s.tid2); b.sat = clamp(b.sat + 8, 0, 100); a.sat = clamp(a.sat - 18, 0, 100); note(G, a, `${c.name}에서 ${MM.jo(b.name, '과', '와')}의 방향 다툼에서 밀림`); return `${b.name}의 방향으로 정리했습니다`; }],
        ['영역을 나눠 각자 맡긴다', (c, x) => `둘 다 자율권 + 연구 예산 월 ${big(x.b0 * 0.1)}원씩`, (G, c, x, s) => { for (const t of [T_(G, s), byId(G.P, s.tid2)]) { t.emp.auto = 1; t.emp.lab = Math.max(t.emp.lab, rnd(x.b0 * 0.1)); t.sat = clamp(t.sat + 6, 0, 100); note(G, t, `${c.name}에서 독자 영역을 맡음`); } return '두 사람에게 각자의 영역을 줬습니다'; }],
        ['경쟁하게 둔다', () => '둘 다 지치지만, 개발 중이면 결과가 좋아질 수도 있다', (G, c, x, s) => { for (const t of [T_(G, s), byId(G.P, s.tid2)]) t.sat = clamp(t.sat - 6, 0, 100); const D = c.dev; if (D && D.st === 'run') { if (x.R.chance(0.35)) { D.z += 2; return '경쟁이 개발 결과를 끌어올렸습니다 (완성 품질 +2)'; } D.prog = Math.max(0, D.prog - 0.05); return '다툼으로 개발 일정이 밀렸습니다'; } return ''; }]], def: 3 },
    ownlab: { cd: 24, urg: '전략', on: (G, c, x) => { const t = mineC(G.P, c).find(t => isTech(t.emp.role) && t.pers.env >= 0.6 && roleAb(t, t.emp.role) >= 70 && !t.emp.own && c.m - t.emp.m0 >= 9); return t && x.R.chance(0.2) ? { tid: t.id } : null; }, title: (c, x, s, G) => `${byId(G.P, s.tid).name}, 독립 연구시설을 요구`,
      body: (c, x, s, G) => { const t = T_(G, s); return `${MM.BIZ_ROLES[t.emp.role].ko} ${t.name}(역량 ${rnd(roleAb(t, t.emp.role))}) 씨가 다른 부서의 간섭 없이 일할 자기 연구시설을 요구합니다. 지어 주면 더 빨리 자라고 오래 남지만 돈이 듭니다. 법인 현금 ${big(c.cash)}원.`; },
      o: [['독립 연구시설을 지어 준다', (c, x) => `${big(x.mk.devBase * 0.4)}원`, (G, c, x, s) => { const t = T_(G, s); MM.boardSpend(c, x.mk.devBase * 0.4); t.emp.own = 1; t.sat = clamp(t.sat + 20, 0, 100); t.loy = clamp(t.loy + 10, 0, 100); note(G, t, `${c.name}에서 독립 연구시설을 받음`); return `${t.name}의 연구시설을 지었습니다`; }, (c, x) => (c.cash < x.mk.devBase * 0.4 ? '법인 현금 부족' : '')],
        ['연구 예산을 늘려 준다', (c, x) => `월 ${big(x.b0 * 0.25)}원`, (G, c, x, s) => { const t = T_(G, s); t.emp.lab = t.emp.lab + rnd(x.b0 * 0.25); t.sat = clamp(t.sat + 10, 0, 100); note(G, t, `${c.name} 연구 예산 증액`); return `${t.name}의 연구 예산을 늘렸습니다`; }],
        ['지금은 어렵다고 한다', () => '만족도가 떨어진다', (G, c, x, s) => { const t = T_(G, s); t.sat = clamp(t.sat - 14, 0, 100); return ''; }]], def: 2 },
    turnaround: { cd: 24, urg: '긴급', on: (G, c, x) => { if (c.execs.CEO || MM.coHealth(c).k < 3) return null; const t = store(G.P).list.filter(t => !t.emp && !t.gone && t.field === 'mgmt' && t.st.exec >= 62).sort((a, b) => roleAb(b, 'CEO') - roleAb(a, 'CEO'))[0]; return t && x.R.chance(0.35) ? ((t.fav = 1), { tid: t.id }) : null; }, title: (c, x, s, G) => `${byId(G.P, s.tid).name}, 회사를 맡아 보겠다는 제안`,
      body: (c, x, s, G) => { const t = T_(G, s); return `어려운 회사를 여럿 지켜본 ${t.name}(${t.age}세, 대표 경영인 역량 ${rnd(roleAb(t, 'CEO'))}) 씨가 ${MM.jo(c.name, '을', '를')} 맡아 보겠다고 연락해 왔습니다. 지금 상태는 「${MM.coHealth(c).ko}」입니다. 조건은 지분입니다 — 살려 내면 같이 벌자는 것입니다.`; },
      o: [['지분 3%와 연봉으로 맡긴다', (c, x, s, G) => `연봉 ${big(want(T_(G, s)))}원 · 신주 3%`, (G, c, x, s) => { const t = T_(G, s), r = MM.talOffer(G, c.id, t.id, { role: 'CEO', sal: want(t), eq: 0.03, power: 1, term: 3 }); return r.msg + (r.hints ? ' — ' + r.hints[0] : ''); }], ['연봉만 제시한다', () => '받아들일지는 모른다', (G, c, x, s) => { const t = T_(G, s), r = MM.talOffer(G, c.id, t.id, { role: 'CEO', sal: want(t) * 1.1, term: 2 }); return r.msg + (r.hints ? ' — ' + r.hints[0] : ''); }], ['거절한다', () => '직접 헤쳐 나간다', () => '']], def: 2 }
  };

  /* ═════════ 하루 진행 · 감사 ═════════ */
  MM.talSync = function (G) { sync(G); selfSync(G); };
  MM.talAudit = function (G) { const P = G.P, e = [], seen = {}; for (const c of cos(P)) { if (c.dead) continue; for (const r in c.execs) { const x = c.execs[r]; if (!x || !x.tid) continue; const t = byId(P, x.tid); if (!t) e.push(`${c.name} ${r}: 없는 인재`); else if (!t.emp || t.emp.cid !== c.id || t.emp.role !== r) e.push(`${c.name} ${r}: ${t.name}의 소속이 어긋남`); if (seen[x.tid]) e.push(`${t ? t.name : x.tid}: 두 자리에 동시에 있음`); seen[x.tid] = 1; } }
    for (const t of store(P).list) { if (t.emp && !seen[t.id]) e.push(`${t.name}: 자리 없이 재직 중으로 표시`); for (const k of SK) if (!(t.st[k] >= 0 && t.st[k] <= 99.5)) e.push(`${t.name}: 능력치 범위 밖 ${k}=${t.st[k]}`); if (MM.TAL_FIELDS[t.field].main.some(k => t.st[k] > t.pot + 0.01)) e.push(`${t.name}: 잠재력을 넘은 능력치`); } return e; };
  const adv0 = MM.advance;
  MM.advance = function (G) {
    const { M, P } = G, B = MM.ensureBiz(P), ms = {}; B.cos.forEach(c => (ms[c.id] = c.m)); const res = adv0(G), out = [], T = store(P);
    migrate(G); sync(G); selfSync(G); if (Math.floor((M.day - P.startDay) / 21) !== T.mon && M.day >= P.startDay) poolMonth(G, out);
    for (const c of B.cos) { if (c.dead || ms[c.id] === undefined || c.m === ms[c.id]) continue; coMonth(G, c, out); if (c.owner === 'me') { fxCalc(G, c); autoRun(G, c, out); } }
    sync(G); selfSync(G);
    if (out.length) { res.out.push(...out); P.alerts = P.alerts.concat(out.map(e => ({ d: M.day, t: e.t, m: e.m, bid: e.bid || null, tid: e.tid || null }))).slice(-40); if (out.some(e => e.pause)) res.pause = true; }
    return res;
  };
  const res0 = MM.restore; MM.restore = function (json) { const G = res0(json); store(G.P); return G; };
})(typeof window !== 'undefined' ? window : globalThis);
