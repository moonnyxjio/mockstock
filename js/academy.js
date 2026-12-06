/* MARKET MASTERS — ACADEMY: 인재 도감(만난 사람과 발견한 특성의 기록) · 대학(기금 · 학과 · 장학금 · 졸업생)
   대학 기금은 창립자의 재산과 분리된다 — 기부한 돈은 돌아오지 않고 순자산에 잡히지 않는다. 졸업생은 기존 인재 시장에 실제 인물로 나온다. */
(function (root) {
  'use strict';
  const MM = root.MM, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), rnd = Math.round, KO = 'ko-KR', no = msg => ({ ok: false, msg }), ok = (msg, x) => Object.assign({ ok: true, msg }, x || {});
  const big = v => { const a = Math.abs(v), s = v < 0 ? '-' : ''; return a >= 1e12 ? s + (a / 1e12).toFixed(2) + '조' : a >= 1e8 ? s + (a / 1e8).toFixed(a >= 1e10 ? 0 : 1) + '억' : s + rnd(a / 1e4).toLocaleString(KO) + '만'; };
  const h32 = (...xs) => { let h = 2166136261; for (const x of xs) { const s = String(x); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h = Math.imul(h ^ 0x9e3779b9, 2246822519); } return h >>> 0; };
  const cos = P => MM.ensureBiz(P).cos;

  /* ═════════ 인재 도감 ═════════ 인재 시장은 오래된 사람을 지운다. 도감은 한 번 본 사람의 마지막 모습을 남긴다(최대 240명 — 내 회사에 있었던 사람과 고유 특성이 있는 사람은 지우지 않는다) */
  const dexOf = P => { MM.talents(P); const T = MM.world(P).tal; return T.dex || (T.dex = { p: {}, sig: {} }); };
  MM.acDexSync = function (G) { const { M, P } = G, D = dexOf(P), live = {};
    for (const t of MM.talents(P)) { const v = MM.talView(G, t), c = t.emp ? cos(P).find(x => x.id === t.emp.cid) : null, where = t.gone ? 'gone' : c ? (c.owner === 'me' ? 'mine' : 'other') : 'free', e = D.p[t.id] || (D.p[t.id] = { id: t.id, name: t.name, field: t.field, d: M.day, mine: 0 }); live[t.id] = 1;
      e.g = v.grade; e.where = where; e.co = c ? c.name : ''; e.role = t.emp ? t.emp.role : ''; e.why = t.gone || ''; e.age = t.age; e.known = t.known; e.last = M.day; if (t.alma) e.alma = 1; if (where === 'mine') e.mine = 1; if (t.known >= 1 || where === 'mine') { const s = MM.talSig(t); if (s) { e.sig = s; if (!D.sig[s]) D.sig[s] = M.day; } } }
    const ks = Object.keys(D.p); for (const k of ks) if (!live[k] && D.p[k].where !== 'lost') { if (D.p[k].where !== 'gone') D.p[k].where = 'lost'; }
    if (ks.length > 240) { const drop = ks.map(k => D.p[k]).filter(e => !live[e.id] && !e.mine && !e.sig && !e.alma).sort((a, b) => a.last - b.last).slice(0, ks.length - 240); for (const e of drop) delete D.p[e.id]; } return D; };
  MM.acDex = function (G) { const D = MM.acDexSync(G), list = Object.values(D.p).sort((a, b) => (b.where === 'mine') - (a.where === 'mine') || b.last - a.last || a.id - b.id), n = w => list.filter(e => e.where === w).length;
    return { list, sigs: Object.keys(MM.TAL_SIGS).map(k => ({ k, s: MM.TAL_SIGS[k], d: D.sig[k] || 0 })), found: Object.keys(D.sig).length, cnt: { all: list.length, mine: n('mine'), past: list.filter(e => e.mine && e.where !== 'mine').length, free: n('free'), other: n('other'), gone: n('gone') + n('lost'), alma: list.filter(e => e.alma).length } }; };

  /* ═════════ 대학 ═════════ */
  MM.AC_DEPTS = { tech: { ko: '공과 · 자연과학대학', d: '기술 · 연구 인재' }, prod: { ko: '디자인 · 미디어대학', d: '제품 · 마케팅 인재' }, ops: { ko: '산업공학 · 행정대학', d: '운영 인재' }, fin: { ko: '경제 · 금융대학', d: '재무 · 투자 인재' }, mgmt: { ko: '경영대학', d: '경영 인재' } };
  MM.AC_SCHOL = [{ ko: '없음', per: 0 }, { ko: '성적 우수 장학금', per: 30e4 }, { ko: '전액 장학금', per: 90e4 }, { ko: '전액 + 생활비', per: 160e4 }];
  MM.AC_MIN = 300e8; MM.AC_LVL = 5;
  const lvSum = A => Object.keys(MM.AC_DEPTS).reduce((s, k) => s + A.dept[k], 0);
  function calc(G, A) { const cp = MM.acCampFx ? MM.acCampFx(G, A) : { stu: 1, rep: 0, keep: 0 },   /* 캠퍼스 시설(js/campus.js, 8.6.26): 기숙사 → 학생 수, 도서관 · 국제교류원 → 명성 목표, 유지비. 시설이 없으면 1 · 0 · 0 */ lv = lvSum(A), students = rnd((400 + 350 * lv) * (0.6 + A.rep / 100) * cp.stu), tuition = students * 800e4, teach = students * 780e4, base = 15e8, dept = lv * 5e8, schol = students * MM.AC_SCHOL[A.schol].per, rate = clamp(G.M.macro.r + 2, 1, 9) / 100, endow = Math.max(0, A.fund) * rate;
    const target = clamp(8 + 11 * (lv / 5) + 7 * A.schol + Math.min(15, (15 * A.fund) / 3000e8) + cp.rep, 0, 100), grads = 1 + Math.floor(A.rep / 22), gp = (0.005 + 0.008 * A.schol + A.rep / 4000) * (((MM.DIFF[G.P.cfg.diff] || {}).ac || {}).gp || 1);
    return { lv, students, tuition, teach, base, dept, schol, rate, endow, camp: cp.keep, net: tuition + endow - teach - base - dept - schol - cp.keep, target, grads, gp }; }
  MM.acCalc = calc;
  MM.acView = function (G) { const A = G.P.ac; if (!A) return null; const c = calc(G, A), mo = Math.floor((G.M.day - A.d) / 21); return Object.assign({ A, nextGrad: 12 - (mo % 12), deptCost: k => A.dept[k] >= MM.AC_LVL ? 0 : 40e8 * A.dept[k], runway: c.net < 0 ? A.fund / -c.net : Infinity }, c); };
  MM.acFound = function (G, name, amt) { const { M, P } = G; if (P.ac) return no('이미 대학을 세웠습니다.'); name = String(name || '').trim().slice(0, 16); if (!name) return no('대학 이름을 입력하세요.'); amt = rnd(+amt || 0); if (!(amt >= MM.AC_MIN)) return no(`설립 기금은 ${big(MM.AC_MIN)}원 이상이어야 합니다.`); if (MM.availCash(P, M) < amt) return no(`주문 가능 현금이 부족합니다 (${big(amt)}원).`);
    MM.flow(P, M, -amt); P.ac = { name, d: M.day, fund: amt, given: amt, rep: 10, dept: { tech: 1, prod: 1, ops: 1, fin: 1, mgmt: 1 }, schol: 0, tight: 0, alumni: 0, hist: [] }; return ok(`${name}을(를) 세웠습니다 — 설립 기금 ${big(amt)}원. 이 돈은 대학의 것이고 돌아오지 않습니다`, { fx: 1 }); };
  MM.acDonate = function (G, amt) { const { M, P } = G, A = P.ac; if (!A) return no('대학이 없습니다.'); amt = rnd(+amt || 0); if (!(amt >= 1e8)) return no('기부는 1억 원 이상부터입니다.'); if (MM.availCash(P, M) < amt) return no(`주문 가능 현금이 부족합니다 (${big(amt)}원).`); MM.flow(P, M, -amt); A.fund += amt; A.given += amt; return ok(`${A.name}에 ${big(amt)}원을 기부했습니다 — 누적 ${big(A.given)}원`, { fx: 1 }); };
  MM.acDept = function (G, k) { const A = G.P.ac; if (!A || !MM.AC_DEPTS[k]) return no('학과를 찾을 수 없습니다.'); if (A.dept[k] >= MM.AC_LVL) return no('이미 최고 수준입니다.'); const cost = 40e8 * A.dept[k]; if (A.fund < cost) return no(`대학 기금이 모자랍니다 (${big(cost)}원 필요, 지금 ${big(A.fund)}원). 기부로 기금을 늘릴 수 있습니다.`); A.fund -= cost; A.dept[k]++; return ok(`${MM.AC_DEPTS[k].ko} 수준 ${A.dept[k]} — 기금에서 ${big(cost)}원`); };
  MM.acSchol = function (G, lv) { const A = G.P.ac; if (!A) return no('대학이 없습니다.'); A.schol = clamp(+lv | 0, 0, 3); return ok(`장학 제도: ${MM.AC_SCHOL[A.schol].ko}`); };
  MM.acAudit = function (G) { const A = G.P.ac, e = []; if (!A) return e; if (!(A.fund >= -1) || !isFinite(A.fund)) e.push('대학 기금 오류'); if (!(A.rep >= 0 && A.rep <= 100)) e.push('대학 명성 범위 오류'); for (const k in MM.AC_DEPTS) if (!(A.dept[k] >= 1 && A.dept[k] <= MM.AC_LVL)) e.push('학과 수준 오류'); if (A.given < MM.AC_MIN - 1) e.push('기부 누계 오류'); return e; };

  function month(G, out) { const { M, P } = G, A = P.ac, c = calc(G, A), mo = Math.floor((M.day - A.d) / 21); let f = A.fund + c.net / 12;
    if (f < 0) { f = 0; A.tight++; A.rep = Math.max(0, A.rep - 0.8); if (A.tight === 1) out.push({ t: 'bad', k: 'life', pause: 1, m: `${A.name}: 기금이 바닥났습니다 — 긴축 운영에 들어가 명성이 떨어집니다. 기부하거나 장학 제도를 줄여야 합니다` });
      if (A.tight % 12 === 0) { const k = Object.keys(MM.AC_DEPTS).sort((a, b) => A.dept[b] - A.dept[a])[0]; if (A.dept[k] > 1) { A.dept[k]--; out.push({ t: 'bad', k: 'life', m: `${A.name}: 재정난으로 ${MM.AC_DEPTS[k].ko}를 축소했습니다 (수준 ${A.dept[k]})` }); } } } else A.tight = 0;
    A.fund = f; A.rep = clamp(A.rep + (c.target - A.rep) * 0.04, 0, 100);
    if (mo > 0 && mo % 12 === 0 && MM.talMake) { const R = MM.rng(h32(M.seed, 'ac', mo)), ks = Object.keys(MM.AC_DEPTS), tot = lvSum(A), names = []; let top = 0;
      for (let i = 0; i < c.grads; i++) { let x = R.u() * tot, fk = ks[0]; for (const k of ks) { x -= A.dept[k]; if (x <= 0) { fk = k; break; } } let pot = clamp(rnd(56 + A.rep * 0.14 + A.dept[fk] * 1.5 + R.n() * 8), 40, 99); if (R.chance(c.gp)) pot = Math.max(pot, 88 + Math.floor(R.u() * 8));
        const t = MM.talMake(G, R, 'univ', { field: fk, pot, age: 22 + Math.floor(R.u() * 5) }); t.alma = 1; t.known = 2; t.loy = 60 + 5 * A.schol; A.alumni++; names.push(t.name); top = Math.max(top, pot); }
      A.hist.push({ d: M.day, n: names.length, top, rep: rnd(A.rep) }); if (A.hist.length > 30) A.hist.shift(); out.push({ t: 'ok', k: 'life', m: `${A.name} 졸업식: 눈에 띄는 졸업생 ${names.length}명이 인재 시장에 나왔습니다 (${names.join(' · ')})${top >= 88 ? ' — 그중 천재급이 있습니다' : ''}` }); } }
  const adv0 = MM.advance; MM.advance = function (G) { const res = adv0(G), { M, P } = G; if ((M.day - P.startDay) % 21 === 0 && P.biz) MM.acDexSync(G); const A = P.ac; if (!A || M.day <= A.d || (M.day - A.d) % 21 !== 0) return res; const out = []; month(G, out);
    if (out.length) { res.out.push(...out); P.alerts = P.alerts.concat(out.map(e => ({ d: M.day, t: e.t, m: e.m }))).slice(-40); if (out.some(e => e.pause)) res.pause = true; } return res; };
})(typeof window !== 'undefined' ? window : globalThis);


/* ═════════ ACADEMY 2차 (8.5.2): 교수 · 연구 · 논문 · 특허 · 기술 이전 · 대학 순위 · 대학 장부 · 자동 운영 ═════════
   교수는 인재 시장의 같은 인물(같은 ID)이다 — 임용하면 시장에서 대학으로 옮겨 오고, 떠나면 같은 사람이 시장으로 돌아간다.
   수입원: 등록금 · 기금 운용 · 외부 연구비(교수 능력) · 동문 기부 · 기술 이전료. 연구가 끝나도 특허가 안 나올 수 있고, 특허가 나도 사 가는 기업이 없을 수 있다. */
(function (root) {
  'use strict';
  const MM = root.MM, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), rnd = Math.round, KO = 'ko-KR', no = msg => ({ ok: false, msg }), ok = (msg, x) => Object.assign({ ok: true, msg }, x || {});
  const big = v => { const a = Math.abs(v), s = v < 0 ? '-' : ''; return a >= 1e12 ? s + (a / 1e12).toFixed(2) + '조' : a >= 1e8 ? s + (a / 1e8).toFixed(a >= 1e10 ? 0 : 1) + '억' : s + rnd(a / 1e4).toLocaleString(KO) + '만'; };
  const h32 = (...xs) => { let h = 2166136261; for (const x of xs) { const s = String(x); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h = Math.imul(h ^ 0x9e3779b9, 2246822519); } return h >>> 0; };
  const DK = Object.keys(MM.AC_DEPTS), gz = G => (MM.DIFF[G.P.cfg.diff] || {}).ac || { min: 1, res: 1, gp: 1 };
  if (MM.DIFF.genius) MM.DIFF.genius.ac = { min: 0.5, res: 1.3, gp: 1.5 };   /* GENIUS 프리셋: 설립 기금 절반 · 연구 속도 1.3배 · 천재급 확률 1.5배 */
  MM.AC_DOM = ['한국과학대', '서연대', '태성대', '동해대', '백두대', '가람대', '누리대', '솔빛대', '청운대'];
  MM.AC_WORLD = ['Northbridge', 'Alder Institute', 'Kestrel', 'Halden', 'Meridian Tech', 'Saint Orrin', 'Vantor', 'Lindqvist', 'Corvane', 'Pacifica Poly', 'Ostrava Royal', 'Tessaly', 'Wrenfield', 'Kagami', 'Bellmere', 'Sundar Institute', 'Auberon', 'Nordhaven', 'Castellan', 'Yumeji'];
  const fix = (G, A) => { if (A.v2) return A; A.v2 = 1; A.profs = []; A.proj = []; A.pats = []; A.led = []; A.papers = 0; A.cites = 0; A.repB = 0; A.auto = { on: 0, log: [] }; A.seq = 0; A.ry = -1;
    const R = MM.rng(h32(G.M.seed, 'acr')); A.riv = MM.AC_DOM.map((n, i) => { const b = 82 - i * 6 + R.n() * 3; return { n, b, r: b, w: 0 }; }).concat(MM.AC_WORLD.map((n, i) => { const b = 97 - i * 2.2 + R.n() * 2; return { n, b, r: b, w: 1 }; })); return A; };
  const ac = G => (G.P.ac ? fix(G, G.P.ac) : null);
  /* 교수의 능력 = 그 분야 주력 능력치의 평균 (인재 엔진의 능력치를 그대로 쓴다) */
  const ab = t => { const m = MM.TAL_FIELDS[t.field].main; return m.reduce((x, k) => x + (t.st[k] || 0), 0) / m.length; }; MM.acAb = ab;
  MM.acProfPay = t => rnd((0.6 + Math.pow(Math.max(0, ab(t) - 40) / 60, 2) * 4.4) * 100) * 1e6;
  const grantOf = (A, t) => Math.max(0, ab(t) - 55) * 0.25e8 * (0.5 + A.rep / 100);
  const idle = (A, t) => !A.proj.some(p => p.st === 'run' && p.lead === t.id);
  /* 2차 수입 · 지출 (연) */
  MM.acExtra = function (G) { const A = ac(G); if (!A) return null; const gr = A.profs.reduce((s, t) => s + grantOf(A, t), 0), pf = A.profs.reduce((s, t) => s + t.prof.pay, 0), rs = A.proj.filter(p => p.st === 'run').reduce((s, p) => s + p.bud, 0), tt = A.pats.filter(p => p.st === 'lic' && G.M.day < p.until).reduce((s, p) => s + p.val, 0), dn = A.alumni * 200e4 * (A.rep / 50);
    return { gr, pf, rs, tt, dn, net: gr + tt + dn - pf - rs }; };
  MM.acRank = function (G) { const A = ac(G); if (!A) return null; const me = { n: A.name, r: A.rep, me: 1 }, dom = A.riv.filter(x => !x.w).concat([Object.assign({ w: 0 }, me)]).sort((a, b) => b.r - a.r), all = A.riv.concat([Object.assign({ w: 0 }, me)]).sort((a, b) => b.r - a.r);
    return { dom: dom.findIndex(x => x.me) + 1, domN: dom.length, world: all.findIndex(x => x.me) + 1, worldN: all.length, list: dom, top: all.slice(0, 8) }; };
  const v0 = MM.acView; MM.acView = function (G) { const v = v0(G); if (!v) return v; const A = ac(G), x = MM.acExtra(G); v.x = x; v.net2 = v.net + x.net; v.runway = v.net2 < 0 ? A.fund / -v.net2 : Infinity; v.rank = MM.acRank(G); v.cap = k => A.dept[k] * 2; v.idle = t => idle(A, t); v.min = MM.AC_MIN * gz(G).min; return v; };
  const f0 = MM.acFound; MM.acFound = function (G) { const m = MM.AC_MIN; MM.AC_MIN = m * gz(G).min; try { return f0.apply(this, arguments); } finally { MM.AC_MIN = m; } };

  /* 교수 후보 = 인재 시장에서 내가 조사해 본(능력을 아는) 28세 이상 자유 인재 */
  MM.acProfCands = function (G) { const A = ac(G); if (!A) return []; return MM.talents(G.P).filter(t => !t.emp && !t.gone && t.age >= 28 && t.known >= 1).sort((a, b) => ab(b) - ab(a)).slice(0, 12).map(t => ({ t, pay: MM.acProfPay(t), grant: rnd(grantOf(A, t)), full: A.profs.filter(p => p.field === t.field).length >= A.dept[t.field] * 2 })); };
  MM.acProfHire = function (G, id) { const A = ac(G); if (!A) return no('대학이 없습니다.'); const T = MM.talents(G.P), i = T.findIndex(t => t.id === +id), t = T[i]; if (!t || t.emp || t.gone) return no('임용할 수 없는 사람입니다 — 이미 다른 곳에 있습니다.'); if (t.known < 1) return no('먼저 조사해서 능력을 알아야 합니다.');
    if (A.profs.filter(p => p.field === t.field).length >= A.dept[t.field] * 2) return no(`${MM.AC_DEPTS[t.field].ko} 교수 정원(수준 × 2)이 찼습니다 — 단과대학을 확장하세요.`); T.splice(i, 1); t.prof = { d: G.M.day, pay: MM.acProfPay(t), papers: 0 }; t.hist.push({ d: G.M.day, x: `${A.name} 교수 임용` }); A.profs.push(t);
    return ok(`${t.name}을(를) ${MM.AC_DEPTS[t.field].ko} 교수로 임용했습니다 — 연봉 ${big(t.prof.pay)}원 (대학 기금에서 지급)`, { fx: 1 }); };
  function leave(G, A, t, why, back) { A.profs = A.profs.filter(p => p !== t); for (const p of A.proj) if (p.st === 'run' && p.lead === t.id) { p.st = 'stop'; p.end = G.M.day; } t.hist.push({ d: G.M.day, x: `${A.name} 교수 ${why}` }); delete t.prof; if (back) MM.talents(G.P).push(t); }
  MM.acProfFire = function (G, id) { const A = ac(G), t = A && A.profs.find(p => p.id === +id); if (!t) return no('교수를 찾을 수 없습니다.'); leave(G, A, t, '퇴임', true); return ok(`${t.name} 교수가 떠났습니다 — 인재 시장으로 돌아갑니다. 맡던 연구는 중단됩니다`); };

  /* 연구 과제: 책임 교수 1명 · 연 예산. 진행 속도 = 교수 능력 × 예산 규모 × 단과대학 수준 */
  MM.acProjStart = function (G, dk, bud) { const A = ac(G); if (!A || !MM.AC_DEPTS[dk]) return no('단과대학을 찾을 수 없습니다.'); bud = rnd(+bud || 0); if (!(bud >= 3e8)) return no('연구 예산은 연 3억 원 이상이어야 합니다.'); const t = A.profs.filter(p => p.field === dk && idle(A, p)).sort((a, b) => ab(b) - ab(a))[0]; if (!t) return no('이 단과대학에 과제를 맡을 수 있는 교수가 없습니다 (교수 한 명이 과제 하나).');
    if (A.fund < bud / 2) return no('대학 기금이 반년치 연구비에도 못 미칩니다.'); A.seq++; A.proj.push({ id: A.seq, dk, lead: t.id, who: t.name, bud, d: G.M.day, p: 0, st: 'run' }); return ok(`${t.name} 교수가 ${MM.AC_DEPTS[dk].ko} 연구 과제를 시작했습니다 — 연 ${big(bud)}원`); };
  MM.acProjStop = function (G, id) { const A = ac(G), p = A && A.proj.find(x => x.id === +id && x.st === 'run'); if (!p) return no('진행 중인 과제가 아닙니다.'); p.st = 'stop'; p.end = G.M.day; return ok('연구 과제를 중단했습니다 — 쓴 연구비는 돌아오지 않습니다'); };
  function finish(G, A, p, out) { const t = A.profs.find(x => x.id === p.lead), R = MM.rng(h32(G.M.seed, 'acp', p.id)), q = clamp(((t ? ab(t) : 50) / 100) * (0.6 + 0.8 * R.u()), 0.1, 1), n = 1 + Math.floor(q * 4); p.st = 'done'; p.end = G.M.day; p.papers = n; A.papers += n; A.cites += rnd(n * q * 40); A.repB = Math.min(15, A.repB + n * q * 0.6); if (t) { t.prof.papers += n; t.hist.push({ d: G.M.day, x: `연구 과제 완료 — 논문 ${n}편` }); }
    let m = `${A.name}: ${p.who} 교수의 ${MM.AC_DEPTS[p.dk].ko} 연구가 끝났습니다 — 논문 ${n}편`;
    if (R.chance(clamp(0.15 + ((t ? ab(t) : 50) - 60) / 100 + (p.dk === 'tech' ? 0.1 : 0), 0.05, 0.7))) { A.seq++; const val = R.chance(0.4) ? rnd((2 + 30 * Math.pow(R.u(), 2)) * 1e8) : 0; A.pats.push({ id: A.seq, dk: p.dk, who: p.who, d: G.M.day, val, yrs: 5 + Math.floor(R.u() * 6), st: 'new' }); p.pat = A.seq; m += ' · 특허 1건 출원 (팔릴지는 기술 이전을 시도해 봐야 압니다)'; } else m += ' · 특허로 이어지지는 않았습니다';
    out.push({ t: 'ok', k: 'life', m }); }
  /* 기술 이전: 비용 2억. 사 가는 기업이 있으면 해마다 이전료가 들어오고, 없으면 그것으로 끝이다 */
  MM.acTransfer = function (G, id) { const A = ac(G), p = A && A.pats.find(x => x.id === +id); if (!p || p.st !== 'new') return no('기술 이전을 시도할 수 있는 특허가 아닙니다.'); if (A.fund < 2e8) return no('기술 이전 추진비 2억 원이 대학 기금에 없습니다.'); A.fund -= 2e8; A.ttCost = (A.ttCost || 0) + 2e8;
    if (!(p.val > 0)) { p.st = 'none'; return ok('사 가겠다는 기업이 없었습니다 — 추진비 2억 원만 들었습니다'); } p.st = 'lic'; p.until = G.M.day + 252 * p.yrs; return ok(`기술 이전 계약 — ${p.yrs}년 동안 해마다 ${big(p.val)}원이 대학 기금으로 들어옵니다`, { fx: 1 }); };
  MM.acAuto = function (G, on) { const A = ac(G); if (!A) return no('대학이 없습니다.'); A.auto.on = on ? 1 : 0; return ok(on ? '대학 자동 운영을 켰습니다 — 교수 임용 · 연구 과제 · 기술 이전 · 장학 조정을 총장이 맡습니다' : '대학 자동 운영을 껐습니다'); };
  function auto(G, A, v, out) { const log = m => { A.auto.log.push({ d: G.M.day, m }); if (A.auto.log.length > 12) A.auto.log.shift(); };
    if ((A.tight || v.runway < 3) && A.schol > 0) { A.schol--; log(`재정이 빠듯해 장학 제도를 「${MM.AC_SCHOL[A.schol].ko}」로 낮춤`); }
    const c = MM.acProfCands(G).filter(x => !x.full && x.grant > x.pay)[0]; if (c) { const r = MM.acProfHire(G, c.t.id); if (r.ok) log(`${c.t.name} 교수 임용 (연구비 ${big(c.grant)}원 > 연봉 ${big(c.pay)}원)`); }
    for (const p of A.pats) if (p.st === 'new' && A.fund >= 10e8 && !(MM.ac4Hold && MM.ac4Hold(G, A, p))) { const r = MM.acTransfer(G, p.id);   /* 4차: 기업 제안을 기다리는 특허는 건드리지 않는다 */ log(`특허 기술 이전 시도 — ${r.msg.slice(0, 30)}`); break; }
    if (v.net2 > 12e8 && v.runway > 8) for (const dk of DK) if (A.profs.some(t => t.field === dk && idle(A, t))) { const r = MM.acProjStart(G, dk, 8e8); if (r.ok) { log(`${MM.AC_DEPTS[dk].ko} 연구 과제 시작 (연 8억)`); break; } } }

  const a0 = MM.acAudit; MM.acAudit = function (G) { const e = a0(G), A = G.P.ac; if (!A || !A.v2) return e; const ids = new Set(MM.talents(G.P).map(t => t.id)); for (const t of A.profs) { if (ids.has(t.id)) e.push(`교수 ${t.name}이(가) 인재 시장에도 있음 (인물 중복)`); if (!t.prof || !(t.prof.pay > 0)) e.push(`교수 ${t.name} 연봉 오류`); } for (const k of DK) if (A.profs.filter(t => t.field === k).length > A.dept[k] * 2) e.push(`${k} 교수 정원 초과`); for (const p of A.proj) if (p.st === 'run' && !A.profs.some(t => t.id === p.lead)) e.push(`책임 교수 없는 연구 과제 ${p.id}`); if (!(A.fund >= -1)) e.push('대학 기금 음수'); return e; };
  const d0 = MM.acDexSync; MM.acDexSync = function (G) { const D = d0(G), A = G.P.ac; if (A && A.v2) for (const t of A.profs) { const e = D.p[t.id] || (D.p[t.id] = { id: t.id, name: t.name, field: t.field, d: G.M.day, mine: 0 }); e.g = MM.talView(G, t).grade; e.where = 'prof'; e.co = A.name; e.role = '교수'; e.age = t.age; e.known = t.known; e.last = G.M.day; e.prof = 1; if (t.alma) e.alma = 1; const s = MM.talSig(t); if (s) { e.sig = s; if (!D.sig[s]) D.sig[s] = G.M.day; } } return D; };
  MM.acProfOf = (G, id) => (G.P.ac && G.P.ac.profs ? G.P.ac.profs.find(t => t.id === +id) : null);

  const adv0 = MM.advance; MM.advance = function (G) { const fund0 = G.P.ac ? G.P.ac.fund : 0, res = adv0(G), { M, P } = G, A = P.ac; if (!A || M.day <= A.d || (M.day - A.d) % 21 !== 0) return res; fix(G, A); const out = [], x = MM.acExtra(G), c = MM.acCalc(G, A), mo = Math.floor((M.day - A.d) / 21);
    let f = A.fund + x.net / 12; if (f < 0) { f = 0; A.tight = (A.tight || 0) + 1; } A.fund = f; A.repB *= 0.99; A.rep = clamp(A.rep + Math.min(15, A.repB) * 0.04, 0, 100);
    A.led.push({ d: M.day, tu: rnd(c.tuition / 12), en: rnd(c.endow / 12), gr: rnd(x.gr / 12), tt: rnd(x.tt / 12), dn: rnd(x.dn / 12), te: rnd(c.teach / 12), ba: rnd((c.base + c.dept) / 12), sc: rnd(c.schol / 12), pf: rnd(x.pf / 12), rs: rnd(x.rs / 12), fund: rnd(A.fund) }); if (A.led.length > 36) A.led.shift();
    for (const t of A.profs.slice()) { t.age += 1 / 12; for (const k of MM.TAL_FIELDS[t.field].main) t.st[k] = Math.min(t.pot, (t.st[k] || 0) + 0.06);   /* 연구하며 주력 능력이 조금씩 는다 */ if (t.age >= 68) { leave(G, A, t, '정년 퇴임', false); out.push({ t: 'ok', k: 'life', m: `${A.name}: ${t.name} 교수가 정년 퇴임했습니다` }); } }
    for (const p of A.proj) if (p.st === 'run') { const t = A.profs.find(z => z.id === p.lead); if (!t) { p.st = 'stop'; p.end = M.day; continue; } p.p += (ab(t) / 70) * Math.sqrt(p.bud / 10e8) * (0.8 + 0.1 * A.dept[p.dk]) * gz(G).res * 3.2 * (MM.acCampFx ? MM.acCampFx(G, A).res : 1);   /* 공동 연구소(js/campus.js)가 과제를 앞당긴다 */ if (p.p >= 100) finish(G, A, p, out); } if (A.proj.length > 40) A.proj = A.proj.filter(p => p.st === 'run').concat(A.proj.filter(p => p.st !== 'run').slice(-30));
    for (const p of A.pats) if (p.st === 'lic' && M.day >= p.until) p.st = 'end';
    /* 졸업생 멘토링: 같은 단과대학의 가장 뛰어난 교수가 지도 교수가 된다 */
    for (const t of MM.talents(P)) if (t.alma && !t.mt) { t.mt = 1; if (t.d < M.day - 1) continue; const pr = A.profs.filter(z => z.field === t.field).sort((a, b) => ab(b) - ab(a))[0]; if (pr) { const up = clamp(rnd((ab(pr) - 60) * 0.1), 0, 4); t.pot = Math.min(99, t.pot + up); t.mentor = pr.id; t.hist.push({ d: M.day, x: `${pr.name} 교수의 지도를 받음${up ? ` (잠재력 +${up})` : ''}` }); } }
    if (mo % 12 === 0 && A.ry !== mo) { A.ry = mo; const R = MM.rng(h32(M.seed, 'acy', mo)); for (const r of A.riv) r.r = clamp(r.r + (r.b - r.r) * 0.2 + R.n() * 2, 5, 99); }
    if (A.auto.on) auto(G, A, MM.acView(G), out);
    if (out.length) { res.out.push(...out); P.alerts = P.alerts.concat(out.map(e => ({ d: M.day, t: e.t, m: e.m }))).slice(-40); } return res; };
})(typeof window !== 'undefined' ? window : globalThis);
