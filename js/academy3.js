/* MARKET MASTERS — ACADEMY III (8.6.14): 경쟁 대학 · 입학 경쟁 · 교수 쟁탈 · 산학 공동 연구 · 대학 특허의 경제 효과.
   1차(js/academy.js 앞부분) · 2차(같은 파일 뒷부분)를 고치지 않고 감싼다. 저장: A.v3 · A.riv[i]의 운영 지표 · A.offers · A.away · A.spo · A.a3log · 특허 p.tk/p.q/p.to · 과제 p.sp.
   인물: 교수는 인재 엔진의 같은 사람(같은 ID)이다. 경쟁 대학으로 떠난 교수도 지우지 않고 A.away에 그대로 둔다 — HUMAN FACTOR H1 공통 인물 등록소가 들어오면 그곳으로 옮긴다.
   경쟁 대학의 교수 · 학생은 사람 단위가 아니라 수(數)다. 새 인물 DB를 만들지 않는다. 스타 교수 영입 때만 인재 엔진(MM.talMake)으로 한 사람을 만든다.
   설명: docs/academy-3-v8.6.14.md */
(function (root) {
  'use strict';
  const MM = root.MM, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), rnd = Math.round, KO = 'ko-KR', no = msg => ({ ok: false, msg }), ok = (msg, x) => Object.assign({ ok: true, msg }, x || {});
  const big = v => { const a = Math.abs(v), s = v < 0 ? '-' : ''; return a >= 1e12 ? s + (a / 1e12).toFixed(2) + '조' : a >= 1e8 ? s + (a / 1e8).toFixed(a >= 1e10 ? 0 : 1) + '억' : s + rnd(a / 1e4).toLocaleString(KO) + '만'; };
  const h32 = (...xs) => { let h = 2166136261; for (const x of xs) { const s = String(x); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h = Math.imul(h ^ 0x9e3779b9, 2246822519); } return h >>> 0; };
  const ab = t => MM.acAb(t), cos = P => MM.ensureBiz(P).cos, myCo = (G, id) => cos(G.P).find(c => c.id === +id && !c.dead && c.owner === 'me' && !c.hold);
  const say = (A, out, t, m, pause) => { out.push({ t, k: 'life', m, pause }); A.a3log.push({ d: 0, t, m }); if (A.a3log.length > 30) A.a3log.shift(); };

  /* 경쟁 대학의 운영 지표. 처음 값은 기존 순위 점수(r)에서 만들고, 그 뒤로는 돈과 사람과 연구로 움직인다 */
  const PAY = w => (w ? 2.4e8 : 1.1e8), TU = w => (w ? 2600e4 : 800e4), OPC = w => (w ? 1900e4 : 650e4);
  function strength(r) { return Math.pow(r.ab / 60, 2) * (0.6 + 0.4 * Math.log10(10 + r.pp / Math.max(1, r.pf) * 40)) * (0.85 + 0.15 * Math.log10(10 + r.fund / Math.max(1, r.st) / 1e7)); }
  function fix3(G, A) { if (A.v3) return A; A.v3 = 1; A.offers = []; A.away = []; A.spo = []; A.a3log = []; A.a3seq = 0; A.y3 = -1;
    const R = MM.rng(h32(G.M.seed, 'ac3'));
    for (const r of A.riv) { const w = r.w ? 1 : 0, s = r.b / 100; r.fund = rnd(Math.pow(s, 2.2) * (w ? 4e12 : 1.4e12) * (0.8 + 0.4 * R.u())); r.pf = rnd((w ? 900 : 380) * s * (0.85 + 0.3 * R.u())); r.st = rnd(r.pf * (w ? 11 : 17)); r.ab = +(42 + 38 * s + R.n() * 2).toFixed(1); r.pp = rnd(r.pf * 0.9 * Math.pow(r.ab / 70, 2)); r.pap = r.pp * 5; r.pat = rnd(r.pp * 0.04 * 5); r.tt = rnd(r.pat * 0.08e8); r.cr = 0; r.h3 = []; r.s0 = strength(r); r.r0 = r.r; }
    return A; };
  const ac = G => { const A = G.P.ac; if (!A) return null; if (!A.v2) MM.acView(G); return A.v2 ? fix3(G, A) : null; };
  MM.ac3 = ac;

  /* 입학 경쟁: 국내 순위가 높을수록 · 장학 제도가 좋을수록 좋은 학생이 온다. 1.0이 보통 */
  function adm(G, A) { const rk = MM.acRank(G); return clamp(1.15 - 0.3 * (rk.dom - 1) / Math.max(1, rk.domN - 1) + 0.05 * (A.schol || 0), 0.8, 1.3); }
  MM.ac3Adm = G => { const A = ac(G); return A ? adm(G, A) : 1; };

  /* 경쟁 대학 한 해 결산 */
  function rivYear(G, A, mo, out) { const R = MM.rng(h32(G.M.seed, 'ac3y', mo));
    for (const r of A.riv) { const w = r.w ? 1 : 0, inc = r.fund * 0.045 + r.st * TU(w) + r.pf * Math.max(0, r.ab - 50) * 0.012e8 + r.tt + r.fund * 0.01 * (r.r / 60), cost = r.pf * PAY(w) + r.st * OPC(w), net = inc - cost;
      r.fund = Math.max(0, rnd(r.fund + net)); const hire = net > 0 && r.fund > r.pf * PAY(w) * 3 ? Math.ceil(r.pf * 0.03) : net < 0 ? -Math.ceil(r.pf * 0.04) : 0; r.pf = Math.max(20, r.pf + hire); r.st = rnd(r.st + (r.pf * (w ? 11 : 17) - r.st) * 0.3);
      r.ab = +clamp(r.ab + (hire > 0 ? 0.3 : hire < 0 ? -0.4 : 0) + R.n() * 0.4, 30, 92).toFixed(1); r.pp = rnd(r.pf * 0.9 * Math.pow(r.ab / 70, 2) * (0.85 + 0.3 * R.u())); r.pap += r.pp; const np = rnd(r.pp * 0.04 * (r.ab / 70)); r.pat += np; r.tt = rnd(r.tt * 0.8 + np * 0.08e8 * (r.ab / 70));
      const sc = clamp(r.r0 * strength(r) / r.s0, 5, 99); r.r = +(r.r * 0.6 + sc * 0.4).toFixed(2); r.b = +(r.b * 0.8 + sc * 0.2).toFixed(2); r.h3.push({ y: mo / 12, r: r.r, pp: r.pp, f: r.fund }); if (r.h3.length > 10) r.h3.shift(); }
    /* 산업체의 공동 연구 제안: 순위가 높을수록 자주 온다. 수락하면 기업이 연구비를 대고, 특허가 나오면 그 기업이 먼저 쓴다 */
    A.spo = A.spo.filter(o => G.M.day < o.until); const n = clamp(Math.floor(A.rep / 30 + R.u() * 1.5), 0, 3), syms = (G.M.stocks || []).filter(s => G.M.cos[s]);
    for (let i = 0; i < n && syms.length; i++) { const sym = syms[Math.floor(R.u() * syms.length)], dk = R.u() < 0.6 ? 'tech' : R.pick(['prod', 'ops', 'fin', 'mgmt']); A.a3seq++; A.spo.push({ id: A.a3seq, sym, ko: (G.M.assets[sym] || {}).ko || sym, dk, bud: rnd((4 + 12 * R.u()) * A.rep / 50) * 1e8, yrs: 2 + Math.floor(R.u() * 3), until: G.M.day + 63 }); }
    if (n) say(A, out, 'ok', `${A.name}: 기업 ${n}곳이 공동 연구를 제안했습니다 — ACADEMY › 대학 › 산학 협력에서 고를 수 있습니다 (석 달 안에)`); }

  /* 교수 쟁탈: 분기마다 나보다 순위가 높은 대학이 내 우수 교수에게 이직을 제안한다 */
  function poach(G, A, mo, out) { const R = MM.rng(h32(G.M.seed, 'ac3p', mo)), up = A.riv.filter(r => r.r > A.rep && r.fund > r.pf * PAY(r.w) * 2);
    if (!up.length) return; for (const t of A.profs.slice().sort((a, b) => ab(b) - ab(a)).slice(0, 4)) { if (ab(t) < 62 || A.offers.some(o => o.pid === t.id)) continue;
      const r = up[Math.floor(R.u() * up.length)], p = clamp(0.05 + (r.r - A.rep) / 300 + (ab(t) - 62) / 200 - ((t.loy || 50) - 50) / 400, 0.02, 0.35); if (!R.chance(p)) continue;
      A.a3seq++; const pay = rnd(t.prof.pay * (1.2 + 0.4 * R.u()) / 1e6) * 1e6; A.offers.push({ id: A.a3seq, pid: t.id, who: t.name, uni: r.n, pay, d: G.M.day, until: G.M.day + 21 });
      say(A, out, 'bad', `${r.n}이(가) ${t.name} 교수에게 연봉 ${big(pay)}원으로 이직을 제안했습니다 (지금 ${big(t.prof.pay)}원). 한 달 안에 맞제안하지 않으면 떠날 수 있습니다`, 1); } }
  function depart(G, A, t, r, why) { A.profs = A.profs.filter(p => p !== t); for (const p of A.proj) if (p.st === 'run' && p.lead === t.id) { p.st = 'stop'; p.end = G.M.day; } t.hist.push({ d: G.M.day, x: `${A.name} 교수 → ${r ? r.n : '다른 대학'} ${why}` }); delete t.prof; t.emp = null;
    A.away.push({ t, uni: r ? r.n : '', d: G.M.day }); if (A.away.length > 30) A.away.shift(); if (r) { r.pf++; r.ab = +(r.ab + (ab(t) - r.ab) / r.pf).toFixed(2); } }
  function settle(G, A, out) { const R = MM.rng(h32(G.M.seed, 'ac3s', G.M.day)); for (const o of A.offers.slice()) { if (G.M.day < o.until) continue; A.offers = A.offers.filter(x => x !== o); const t = A.profs.find(p => p.id === o.pid); if (!t) continue;
      if (t.prof.pay >= o.pay * 0.9 || !R.chance(0.7)) { t.loy = Math.min(100, (t.loy || 50) + 5); say(A, out, 'ok', `${t.name} 교수가 ${o.uni}의 제안을 거절하고 남기로 했습니다`); continue; }
      depart(G, A, t, A.riv.find(r => r.n === o.uni), '이직'); say(A, out, 'bad', `${t.name} 교수가 ${o.uni}(으)로 떠났습니다 — 맡던 연구는 멈췄습니다`); } }
  MM.ac3Counter = function (G, id) { const A = ac(G), o = A && A.offers.find(x => x.id === +id), t = o && A.profs.find(p => p.id === o.pid); if (!t) return no('제안을 찾을 수 없습니다.'); const pay = rnd(o.pay * 0.95 / 1e6) * 1e6;
    if (A.fund < pay * 0.5) return no('대학 기금이 맞제안을 감당하지 못합니다.'); A.offers = A.offers.filter(x => x !== o); t.prof.pay = Math.max(t.prof.pay, pay); t.loy = Math.min(100, (t.loy || 50) + 10); t.hist.push({ d: G.M.day, x: `${o.uni}의 제안에 맞제안 — 연봉 ${big(pay)}원` });
    return ok(`${t.name} 교수 연봉을 ${big(pay)}원으로 올렸습니다 — ${o.uni}의 제안을 거절하고 남습니다`); };
  MM.ac3Release = function (G, id) { const A = ac(G), o = A && A.offers.find(x => x.id === +id), t = o && A.profs.find(p => p.id === o.pid); if (!t) return no('제안을 찾을 수 없습니다.'); A.offers = A.offers.filter(x => x !== o); depart(G, A, t, A.riv.find(r => r.n === o.uni), '이직 (보내 줌)'); return ok(`${t.name} 교수가 ${o.uni}(으)로 옮겼습니다`); };

  /* 스타 교수 영입: 경쟁 대학의 최고 연구자 한 사람을 데려온다. 한 대학에서 한 해 한 번. 나보다 너무 강한 대학의 교수는 오지 않는다 */
  MM.ac3ScoutInfo = function (G, i) { const A = ac(G), r = A && A.riv[+i]; if (!r) return null; const y = Math.floor((G.M.day - A.d) / 252), gap = 15 + (MM.acCampFx ? MM.acCampFx(G, A).scout : 0),   /* 국제교류원(js/campus.js)이 영입 문턱을 넓힌다 */ lvl = clamp(rnd(r.ab + 8), 55, 95), fee = rnd(lvl * lvl * 1e5 / 1e6) * 1e6, pay = rnd(((0.6 + Math.pow(Math.max(0, lvl - 40) / 60, 2) * 4.4) * 1.3) * 100) * 1e6;
    const why = r.sc === y ? '올해 이미 이 대학에서 데려왔습니다' : A.rep < r.r - gap ? `우리 대학 명성(${A.rep.toFixed(0)})이 ${r.n}(${r.r.toFixed(0)})보다 ${gap} 넘게 낮아 오지 않습니다` : A.fund < fee + pay ? `영입 비용 ${big(fee)}원과 첫해 연봉이 대학 기금에 없습니다` : ''; return { r, lvl, fee, pay, why, y }; };
  MM.ac3Scout = function (G, i, dk) { const A = ac(G), I = MM.ac3ScoutInfo(G, i); if (!I) return no('대학을 찾을 수 없습니다.'); if (I.why) return no(I.why); dk = MM.AC_DEPTS[dk] ? dk : 'tech';
    if (A.profs.filter(p => p.field === dk).length >= A.dept[dk] * 2) return no(`${MM.AC_DEPTS[dk].ko} 교수 정원이 찼습니다 — 단과대학을 확장하세요.`);
    const R = MM.rng(h32(G.M.seed, 'ac3sc', i, I.y)), t = MM.talMake(G, R, 'head', { field: dk, pot: clamp(I.lvl + 4, 50, 99), age: 40 + Math.floor(R.u() * 15), mat: 1 }); t.known = 2; t.hist.push({ d: G.M.day, x: `${I.r.n} 교수 출신 — ${A.name}이(가) 영입 제안` });
    const h = MM.acProfHire(G, t.id); if (!h.ok) { MM.talents(G.P).splice(MM.talents(G.P).indexOf(t), 1); return h; } t.prof.pay = I.pay; A.fund -= I.fee; A.ttCost = (A.ttCost || 0) + I.fee; I.r.sc = I.y; I.r.pf = Math.max(20, I.r.pf - 1); I.r.ab = +(I.r.ab - Math.max(0, ab(t) - I.r.ab) / I.r.pf).toFixed(2);
    return ok(`${I.r.n}의 ${t.name} 교수를 영입했습니다 — 능력 ${ab(t).toFixed(0)}, 연봉 ${big(I.pay)}원 (영입 비용 ${big(I.fee)}원은 대학 기금에서)`, { fx: 1 }); };

  /* 특허 → 기술: 공과 · 자연과학 특허는 기술 트리의 한 기술로 이어진다(산업공학은 로봇 · 식량). 디자인 · 경영 · 금융 특허는 기술 트리에 없고 기술료로만 판다 */
  const TREE_OF = { tech: ['ai', 'robot', 'semi', 'energy', 'med', 'ai'], ops: ['robot', 'food'] };
  function tag(G, A) { for (const p of A.pats) { if (p.a3) continue; p.a3 = 1; const L = TREE_OF[p.dk]; if (!L || !MM.TECH_TREES) { p.tk = null; continue; } const R = MM.rng(h32(G.M.seed, 'ac3t', p.id)), T = L[Math.floor(R.u() * L.length)], nodes = MM.TECH_TREES[T].nodes, tier = clamp(1 + (R.u() < 0.35 ? 1 : 0) + ((p.val || 0) >= 15e8 ? 1 : 0), 1, Math.min(3, nodes.length));   /* 대학 특허는 대개 기초 기술(1~3단계) */ p.tk = T + '.' + nodes[tier - 1][0]; p.q = +(0.5 + 0.3 * R.u()).toFixed(2); } }
  /* 내 회사로 기술 이전: 회사가 해마다 기술료를 대학에 내고(회사 연구개발비), 그 기술을 내 제품에 쓴다. 계약이 끝나면 특허가 풀려 공개 기술로 남는다 */
  MM.ac3Effect = (G, A, p, sym) => effect(G, A, p, sym, []);   /* 4차(js/acad4.js): 기업이 사 간 특허의 원가 효과를 같은 식으로 건다 */
  MM.ac3LicFee = (G, p) => { const n = p.tk && MM.techNode(p.tk); return n ? rnd(Math.max(p.val || 0, n.cost * 0.06) / 1e6) * 1e6 : 0; };
  MM.ac3LicMine = function (G, pid, cid, disc) { const A = ac(G), p = A && A.pats.find(x => x.id === +pid), c = myCo(G, cid); if (!p || p.st !== 'new') return no('아직 아무에게도 넘기지 않은 특허만 이전할 수 있습니다.'); if (!p.tk) return no('기술 트리에 없는 특허입니다 — 기술 이전(기술료)으로만 팔 수 있습니다.'); if (!c) return no('내 회사(지주회사 제외)를 고르세요.');
    const n = MM.techNode(p.tk); if (MM.techHas(c, p.tk)) return no(`${c.name}은(는) 이미 「${n.ko}」 기술을 씁니다.`); const miss = n.pre.filter(k => !MM.techHas(c, k)); if (miss.length) return no('선행 기술이 필요합니다: ' + miss.map(k => MM.techNode(k).ko).join(', '));
    const fee = rnd(MM.ac3LicFee(G, p) * (disc || 1)); p.st = 'lic'; p.val = fee; p.to = c.id; p.until = G.M.day + 252 * p.yrs; c.tk = c.tk || {}; c.tk[p.tk] = { q: p.q, src: 'univ', fee, ac: p.id };
    return ok(`「${n.ko}」 특허를 ${c.name}에 넘겼습니다 — ${p.yrs}년 동안 연 ${big(fee)}원을 회사가 대학에 내고, 이 기술을 제품에 씁니다`, { fx: 1 }); };

  /* 산학 공동 연구 */
  MM.ac3Joint = function (G, cid, dk, bud) { const A = ac(G), c = myCo(G, cid); if (!A) return no('대학이 없습니다.'); if (!c) return no('내 회사(지주회사 제외)를 고르세요.'); bud = rnd(+bud || 0); if (!(bud >= 3e8)) return no('공동 연구비는 연 3억 원 이상입니다.'); if (c.cash < bud / 2) return no(`${c.name}의 법인 현금이 반년치 연구비에도 못 미칩니다.`);
    const f0 = A.fund; A.fund = Math.max(A.fund, bud); const r = MM.acProjStart(G, dk, bud); A.fund = f0; if (!r.ok) return r; const p = A.proj[A.proj.length - 1]; p.sp = { cid: c.id, ko: c.name };
    return ok(`${c.name} × ${A.name} 공동 연구 — ${p.who} 교수, 연 ${big(bud)}원을 회사가 냅니다. 특허가 나오면 ${c.name}이(가) 할인된 기술료로 먼저 씁니다`); };
  MM.ac3SpoAccept = function (G, id) { const A = ac(G), o = A && A.spo.find(x => x.id === +id); if (!o) return no('제안이 없어졌습니다.'); const f0 = A.fund; A.fund = Math.max(A.fund, o.bud); const r = MM.acProjStart(G, o.dk, o.bud); A.fund = f0; if (!r.ok) return r;
    const p = A.proj[A.proj.length - 1]; p.sp = { sym: o.sym, ko: o.ko, until: G.M.day + 252 * o.yrs }; A.spo = A.spo.filter(x => x !== o); return ok(`${o.ko}의 공동 연구를 맡았습니다 — ${p.who} 교수, 연 ${big(o.bud)}원을 기업이 냅니다`); };

  /* 대학 특허의 실제 경제 효과: 기술을 사 간 상장사의 원가가 몇 분기 동안 낮아진다(매출총이익률). 시장 엔진의 일시 충격 칸(co.tmpGm)만 쓴다 */
  function effect(G, A, p, sym, out) { const n = p.tk && MM.techNode(p.tk), T = n && MM.TECH_TREES[n.tree]; let s = sym && G.M.cos[sym] ? sym : null;
    if (!s && T) { const secs = Object.keys(T.sec || {}).filter(k => T.sec[k] > 0), L = (G.M.stocks || []).filter(x => G.M.cos[x] && secs.includes(G.M.cos[x].sec)); if (L.length) s = L[h32(G.M.seed, 'ac3e', p.id) % L.length]; }
    if (!s) return; const co = G.M.cos[s], g = +clamp((p.val || 0) / 1e10 * 0.01 + 0.002, 0.002, 0.01).toFixed(4); co.tmpGm = (co.tmpGm || 0) + g; p.eco = { sym: s, g, d: G.M.day };
    say(A, out, 'ok', `기술 이전 효과: ${(G.M.assets[s] || {}).ko || s}이(가) ${A.name}의 ${n ? `「${n.ko}」` : ''} 특허로 원가를 낮춥니다 — 매출총이익률 +${(g * 100).toFixed(1)}%p (몇 분기에 걸쳐 줄어듦)`); }

  function month(G, A, out) { const { M } = G, mo = Math.floor((M.day - A.d) / 21); tag(G, A); settle(G, A, out);
    /* 공동 연구비: 기업이 낸 돈이 대학 기금으로 들어온다 (2차 장부의 연구비 지출과 상쇄) · 내 회사는 연구개발비 */
    let inS = 0; for (const p of A.proj) { if (p.st !== 'run' || !p.sp) continue; const m = rnd(p.bud / 12); if (p.sp.cid) { const c = myCo(G, p.sp.cid); if (!c) { p.sp.gone = 1; continue; } c.rdx = (c.rdx || 0) + m; } inS += m; }
    /* 내 회사가 쓰는 대학 기술: 기술료를 연구개발비로 낸다(대학 수입은 2차 장부의 기술 이전료) · 계약이 끝나면 공개 기술 */
    for (const c of cos(G.P)) { if (c.dead || !c.tk) continue; for (const k in c.tk) { const x = c.tk[k]; if (x.src !== 'univ') continue; const p = A.pats.find(q => q.id === x.ac); if (!p || p.st !== 'lic' || M.day >= p.until) { c.tk[k] = { q: x.q, src: 'pub' }; continue; } c.rdx = (c.rdx || 0) + rnd(x.fee / 12); } }
    /* 공동 연구에서 나온 특허: 내 회사는 기술료 절반으로 바로 쓰고, 기업 후원 과제는 그 기업이 사 가며 실제 원가 효과가 난다 */
    for (const p of A.proj) { if (p.st !== 'done' || !p.sp || p.sp.out) continue; p.sp.out = 1; const pt = p.pat && A.pats.find(q => q.id === p.pat); if (!pt || pt.st !== 'new') continue; tag(G, A);
      if (p.sp.cid && pt.tk) { const r = MM.ac3LicMine(G, pt.id, p.sp.cid, 0.5); say(A, out, r.ok ? 'gold' : 'bad', `공동 연구 특허: ${r.msg}`); }
      else if (p.sp.sym) { pt.st = 'lic'; pt.val = Math.max(pt.val || 0, rnd(p.bud * 0.25)); pt.until = M.day + 252 * pt.yrs; pt.to = p.sp.sym; say(A, out, 'gold', `공동 연구 특허를 ${p.sp.ko}이(가) 가져갑니다 — ${pt.yrs}년 동안 연 ${big(pt.val)}원`); effect(G, A, pt, p.sp.sym, out); } }
    /* 2차의 기술 이전(acTransfer)으로 다른 기업에 넘어간 특허도 경제 효과를 낸다 */
    for (const p of A.pats) if (p.st === 'lic' && !p.to && !p.eco) effect(G, A, p, null, out);
    if (inS) A.fund += inS; A.a3in = inS;
    if (mo > 0 && mo % 3 === 0) poach(G, A, mo, out);
    if (mo > 0 && mo % 12 === 0 && A.y3 !== mo) { A.y3 = mo; rivYear(G, A, mo, out);
      /* 입학 경쟁: 올해 졸업생의 잠재력과 등록금 수입이 순위에 따라 달라진다 */
      const a = adm(G, A); A.adm = +a.toFixed(3); for (const t of MM.talents(G.P)) if (t.alma && !t.a3 && t.d >= M.day - 1) { t.a3 = 1; const d = rnd((a - 1) * 20); if (d) { t.pot = clamp(t.pot + d, 40, 99); t.hist.push({ d: M.day, x: `입학 경쟁 ${d > 0 ? '우위' : '열세'} — 잠재력 ${d > 0 ? '+' : ''}${d}` }); } } }
    if (A.adm && A.adm !== 1) { const c = MM.acCalc(G, A), x = rnd(c.tuition / 12 * (A.adm - 1) * 0.5); A.fund = Math.max(0, A.fund + x); A.a3tu = x; }
    if (A.auto && A.auto.on) for (const o of A.offers.slice()) { const t = A.profs.find(p => p.id === o.pid); if (!t) continue; const g = Math.max(0, ab(t) - 55) * 0.25e8 * (0.5 + A.rep / 100); if (g > o.pay && A.fund > o.pay * 3) { MM.ac3Counter(G, o.id); A.auto.log.push({ d: M.day, m: `${t.name} 교수 맞제안 (연구비 ${big(g)} > 제안 연봉 ${big(o.pay)})` }); } }
    for (const e of A.a3log) if (!e.d) e.d = M.day; }

  const adv0 = MM.advance; MM.advance = function (G) { const res = adv0(G), { M, P } = G, A0 = P.ac; if (!A0 || !A0.v2 || M.day <= A0.d || (M.day - A0.d) % 21 !== 0) return res; const A = fix3(G, A0), out = []; month(G, A, out);
    if (out.length) { res.out.push(...out); P.alerts = P.alerts.concat(out.map(e => ({ d: M.day, t: e.t, m: e.m }))).slice(-40); if (out.some(e => e.pause)) res.pause = true; } return res; };

  MM.ac3View = function (G) { const A = ac(G); if (!A) return null; const rk = MM.acRank(G), mine = cos(G.P).filter(c => !c.dead && c.owner === 'me' && !c.hold);
    return { A, rk, adm: adm(G, A), riv: A.riv.map((r, i) => ({ r, i, sc: MM.ac3ScoutInfo(G, i) })), offers: A.offers.map(o => ({ o, t: A.profs.find(p => p.id === o.pid) })).filter(x => x.t), away: A.away, spo: A.spo.filter(o => G.M.day < o.until), mine,
      pats: A.pats.filter(p => p.st === 'new' && p.tk).map(p => ({ p, n: MM.techNode(p.tk), fee: MM.ac3LicFee(G, p) })), joint: A.proj.filter(p => p.sp), eco: A.pats.filter(p => p.eco), log: A.a3log.slice(-8).reverse() }; };

  const au0 = MM.acAudit; MM.acAudit = function (G) { const e = au0(G), A = G.P.ac; if (!A || !A.v3) return e; const ids = new Set(MM.talents(G.P).map(t => t.id).concat(A.profs.map(t => t.id)));
    for (const r of A.riv) if (![r.fund, r.pf, r.st, r.ab, r.pp, r.r].every(Number.isFinite) || r.fund < 0 || r.pf < 1) e.push(`경쟁 대학 ${r.n}: 지표 오류`);
    for (const o of A.offers) if (!A.profs.some(t => t.id === o.pid)) e.push(`이직 제안 ${o.id}: 교수 없음`);
    for (const x of A.away) if (ids.has(x.t.id)) e.push(`떠난 교수 ${x.t.name}이(가) 아직 대학 · 시장에 있음 (인물 중복)`);
    for (const c of cos(G.P)) if (c.tk) for (const k in c.tk) if (c.tk[k].src === 'univ' && !A.pats.some(p => p.id === c.tk[k].ac && p.to === c.id)) e.push(`${c.name}: 대학 기술 「${k}」의 특허 계약 없음`);
    for (const p of A.pats) if (p.to && typeof p.to === 'number' && !cos(G.P).some(c => c.id === p.to)) e.push(`대학 특허 ${p.id}: 받은 회사 없음`);
    return e; };
})(typeof window !== 'undefined' ? window : globalThis);
