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
  function calc(G, A) { const lv = lvSum(A), students = rnd((400 + 350 * lv) * (0.6 + A.rep / 100)), tuition = students * 800e4, teach = students * 780e4, base = 15e8, dept = lv * 5e8, schol = students * MM.AC_SCHOL[A.schol].per, rate = clamp(G.M.macro.r + 2, 1, 9) / 100, endow = Math.max(0, A.fund) * rate;
    const target = clamp(8 + 11 * (lv / 5) + 7 * A.schol + Math.min(15, (15 * A.fund) / 3000e8), 0, 100), grads = 1 + Math.floor(A.rep / 22), gp = 0.005 + 0.008 * A.schol + A.rep / 4000;
    return { lv, students, tuition, teach, base, dept, schol, rate, endow, net: tuition + endow - teach - base - dept - schol, target, grads, gp }; }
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
