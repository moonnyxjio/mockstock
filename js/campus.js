/* MARKET MASTERS — ACADEMY III-2 CAMPUS & HONORS (8.6.26): 캠퍼스 시설 4종 · 국제 학술상.
   대학 1~3차(js/academy.js · js/academy3.js) 위에 얹는다. 지키는 것:
   · 돈은 모두 대학 기금(A.fund)에서 나가고 들어온다 — 창립자 개인 재산과 섞지 않는다(기금이 모자라면 기부로 채운다).
   · 사람은 인재 엔진의 같은 ID(교수)만 쓴다. 경쟁 대학의 수상자는 대학 이름으로만 남긴다 — 새 인물 등록소를 만들지 않는다(HUMAN FACTOR H1 연결 지점: prizes[].pid).
   · 시설의 효과는 화면용 숫자가 아니라 엔진 식에 들어간다: 학생 수 · 명성 목표 · 유지비는 academy.js calc, 연구 속도는 과제 진행, 스타 교수 영입 문턱은 academy3.js. */
(function (root) {
  'use strict';
  const MM = root.MM, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), rnd = Math.round, KO = 'ko-KR', no = msg => ({ ok: false, msg }), ok = (msg, x) => Object.assign({ ok: true, msg }, x || {});
  const big = v => { const a = Math.abs(v), s = v < 0 ? '-' : ''; return a >= 1e12 ? s + (a / 1e12).toFixed(2) + '조' : a >= 1e8 ? s + (a / 1e8).toFixed(a >= 1e10 ? 0 : 1) + '억' : s + rnd(a / 1e4).toLocaleString(KO) + '만'; };
  const h32 = (...xs) => { let h = 2166136261; for (const x of xs) { const s = String(x); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h = Math.imul(h ^ 0x9e3779b9, 2246822519); } return h >>> 0; };

  /* cost: 1단계 건설비(다음 단계는 × 단계) · keep: 단계당 연 유지비 · days: 공사 거래일 */
  MM.AC_CAMP = {
    lib: { ko: '중앙도서관', cost: 60e8, keep: 4e8, days: 126, d: '자료와 열람 공간. 대학의 기본 체급이 오른다', fx: lv => `명성 목표 +${2 * lv} · 학술상 +${lv}` },
    dorm: { ko: '기숙사', cost: 80e8, keep: 3e8, days: 168, d: '먼 곳의 학생을 받는다. 학생이 늘어 등록금과 교육비가 함께 커진다', fx: lv => `학생 수 +${6 * lv}%` },
    lab: { ko: '공동 연구소', cost: 120e8, keep: 9e8, days: 189, d: '장비와 연구 인력. 연구 과제가 빨리 끝난다', fx: lv => `연구 속도 +${12 * lv}%` },
    intl: { ko: '국제교류원', cost: 50e8, keep: 5e8, days: 126, d: '해외 대학과 사람이 오간다. 명성이 더 높은 대학의 스타 교수도 데려올 수 있다', fx: lv => `영입 문턱 +${5 * lv} · 명성 +${lv} · 학술상 +${(1.5 * lv).toFixed(1)}` } };
  MM.AC_CAMP_MAX = 3; MM.AC_PRIZE = { ko: '국제학술연맹 올해의 연구상', money: 20e8, rep: 6 };
  const CK = Object.keys(MM.AC_CAMP);
  const camp = A => A.camp || (A.camp = { lv: { lib: 0, dorm: 0, lab: 0, intl: 0 }, job: null, spent: 0, pap0: A.papers || 0, prizes: [], short: null, wins: 0 });
  const ac = G => (G.P.ac && G.P.ac.v2 ? G.P.ac : null);

  /* 엔진이 읽는 효과. 시설이 없으면 모두 중립(1 · 0)이라 예전 저장의 계산이 그대로다 */
  MM.acCampFx = function (G, A) { const C = A && A.camp, L = C ? C.lv : null; if (!L) return { stu: 1, rep: 0, keep: 0, res: 1, scout: 0, prize: 0 };
    return { stu: 1 + 0.06 * L.dorm, rep: 2 * L.lib + L.intl, keep: CK.reduce((s, k) => s + MM.AC_CAMP[k].keep * L[k], 0), res: 1 + 0.12 * L.lab, scout: 5 * L.intl, prize: L.lib + 1.5 * L.intl }; };
  MM.acCampCost = (A, k) => MM.AC_CAMP[k].cost * (camp(A).lv[k] + 1);
  MM.acCampBuild = function (G, k) { const A = ac(G), T = MM.AC_CAMP[k]; if (!A) return no('대학이 없습니다.'); if (!T) return no('없는 시설입니다.'); const C = camp(A), lv = C.lv[k]; if (lv >= MM.AC_CAMP_MAX) return no(`${T.ko}은(는) 이미 최고 단계입니다.`); if (C.job) return no(`${MM.AC_CAMP[C.job.k].ko} 공사가 끝나야 다음 공사를 시작할 수 있습니다.`);
    const cost = MM.acCampCost(A, k); if (A.fund < cost) return no(`대학 기금이 모자랍니다 (${big(cost)}원 필요, 지금 ${big(A.fund)}원). 기부로 기금을 늘릴 수 있습니다.`);
    A.fund -= cost; C.spent += cost; C.job = { k, d0: G.M.day, done: G.M.day + T.days, cost, to: lv + 1 }; return ok(`${T.ko} ${lv + 1}단계 착공 — 기금에서 ${big(cost)}원, ${MM.dateOf(C.job.done)} 완공`, { fx: 1 }); };

  /* 학술상 심사 점수: 그 대학 최고 연구자의 능력 + 교수 한 사람당 그해 논문. 경쟁 대학은 academy3의 실제 지표(ab · pp · pf), 내 대학은 교수 능력과 지난 열두 달 논문 */
  const sc = (top, ppp) => top + 6 * Math.log(1 + Math.max(0, ppp));
  function board(G, A, myPap, R) { const fx = MM.acCampFx(G, A), top = A.profs.reduce((m, t) => Math.max(m, MM.acAb(t)), 0), rows = A.riv.map((r, i) => ({ n: r.n, i, w: r.w, me: 0, s: sc(clamp((r.ab || 60) + 8, 55, 95), (r.pp || 0) / Math.max(1, r.pf || 1)) + (R ? R.n() * 3 : 0) }));
    if (A.profs.length) rows.push({ n: A.name, i: -1, w: 0, me: 1, s: sc(top, myPap / A.profs.length) + fx.prize + (R ? R.n() * 3 : 0) }); return rows.sort((a, b) => b.s - a.s); }
  function prize(G, A, out, y) { const C = camp(A), R = MM.rng(h32(G.M.seed, 'acprize', y)), myPap = Math.max(0, A.papers - C.pap0); C.pap0 = A.papers; const B = board(G, A, myPap, R), w = B[0], rank = B.findIndex(x => x.me) + 1, P = MM.AC_PRIZE;
    C.short = { y, d: G.M.day, top: B.slice(0, 5).map(x => ({ n: x.n, s: +x.s.toFixed(1), me: x.me })), rank, n: B.length, pap: myPap }; const rec = { y, d: G.M.day, n: w.n, me: w.me, rank, pid: null };
    if (w.me) { const t = A.profs.slice().sort((a, b) => (b.prof.papers || 0) - (a.prof.papers || 0) || MM.acAb(b) - MM.acAb(a))[0]; A.fund += P.money; A.repB = Math.min(15, (A.repB || 0) + P.rep); C.wins++; rec.prof = t.name; rec.pid = t.id; t.prof.award = (t.prof.award || 0) + 1; t.hist.push({ d: G.M.day, x: `${P.ko} 수상` });
      /* 수상자에게는 곧바로 이직 제안이 온다 — 3차의 교수 쟁탈(A.offers · 맞제안 · 보내 주기)을 그대로 쓴다 */
      const top = B.find(x => !x.me); if (A.offers && top && !A.offers.some(o => o.pid === t.id)) { A.a3seq = (A.a3seq || 0) + 1; const pay = rnd(t.prof.pay * 1.4 / 1e6) * 1e6; A.offers.push({ id: A.a3seq, pid: t.id, who: t.name, uni: top.n, pay, d: G.M.day, until: G.M.day + 21 }); rec.offer = top.n; }
      out.push({ t: 'gold', k: 'life', m: `${A.name}의 ${t.name} 교수가 「${P.ko}」을 받았습니다 — 상금 ${big(P.money)}원이 대학 기금에 들어오고 명성이 오릅니다.${rec.offer ? ` ${rec.offer}이(가) 곧바로 이직을 제안했습니다 — 대학 화면에서 맞제안할 수 있습니다` : ''}` }); }
    else { const r = A.riv[w.i]; if (r) r.r = clamp(r.r + 1.5, 0, 100); if (A.profs.length) out.push({ t: '', k: 'life', m: `「${P.ko}」은 ${w.n}에 돌아갔습니다 — ${A.name}은 ${B.length}개 대학 중 ${rank}위였습니다` }); }
    C.prizes.push(rec); if (C.prizes.length > 30) C.prizes.shift(); }

  function month(G, A, out) { const C = camp(A), M = G.M, mo = Math.floor((M.day - A.d) / 21);
    if (C.job && M.day >= C.job.done) { const k = C.job.k, T = MM.AC_CAMP[k]; C.lv[k] = Math.min(MM.AC_CAMP_MAX, C.job.to); C.job = null; out.push({ t: 'ok', k: 'life', m: `${A.name}: ${T.ko} ${C.lv[k]}단계가 문을 열었습니다 — ${T.fx(C.lv[k])}` }); }
    if (mo > 0 && mo % 12 === 6) prize(G, A, out, Math.floor(mo / 12)); }

  MM.acCampView = function (G) { const A = ac(G); if (!A) return null; const C = camp(A), fx = MM.acCampFx(G, A), mo = Math.floor((G.M.day - A.d) / 21), B = board(G, A, Math.max(0, A.papers - C.pap0), null);
    return { A, C, fx, list: CK.map(k => { const T = MM.AC_CAMP[k], lv = C.lv[k]; return { k, T, lv, max: lv >= MM.AC_CAMP_MAX, cost: lv >= MM.AC_CAMP_MAX ? 0 : MM.acCampCost(A, k), keep: T.keep * lv, now: lv ? T.fx(lv) : '없음', next: lv < MM.AC_CAMP_MAX ? T.fx(lv + 1) : '', building: C.job && C.job.k === k ? C.job : null, can: !C.job && lv < MM.AC_CAMP_MAX && A.fund >= MM.acCampCost(A, k) }; }),
      job: C.job, prog: C.job ? clamp((G.M.day - C.job.d0) / Math.max(1, C.job.done - C.job.d0), 0, 1) : 0, toPrize: ((6 - (mo % 12)) + 12) % 12 || 12, now: { rank: B.findIndex(x => x.me) + 1, n: B.length, top: B.slice(0, 5).map(x => ({ n: x.n, s: +x.s.toFixed(1), me: x.me })), my: (B.find(x => x.me) || { s: 0 }).s, pap: Math.max(0, A.papers - C.pap0) }, last: C.short, prizes: C.prizes, wins: C.wins }; };
  MM.acCampAudit = function (G) { const A = ac(G), e = []; if (!A || !A.camp) return e; const C = A.camp; for (const k of CK) if (!(C.lv[k] >= 0 && C.lv[k] <= MM.AC_CAMP_MAX)) e.push('시설 단계 범위 밖 ' + k); let s = 0; for (const k of CK) for (let l = 1; l <= C.lv[k]; l++) s += MM.AC_CAMP[k].cost * l; if (C.job) s += C.job.cost; if (Math.abs(s - C.spent) > 1) e.push(`시설 지출 합계 불일치 ${s} ≠ ${C.spent}`); if (C.job && !(C.job.to === C.lv[C.job.k] + 1)) e.push('공사 목표 단계 불일치'); if (!(A.fund >= 0)) e.push('대학 기금 음수'); return e; };

  const adv0 = MM.advance; MM.advance = function (G) { const res = adv0(G), { M, P } = G, A = ac(G); if (!A || M.day <= A.d || (M.day - A.d) % 21 !== 0) return res; const out = []; month(G, A, out);
    if (out.length) { res.out.push(...out); P.alerts = P.alerts.concat(out.map(e => ({ d: M.day, t: e.t, m: e.m }))).slice(-40); } return res; };
  const aud0 = MM.acAudit; if (aud0) MM.acAudit = function (G) { return (aud0(G) || []).concat(MM.acCampAudit(G)); };
})(typeof window !== 'undefined' ? window : globalThis);
