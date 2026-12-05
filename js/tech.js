/* MARKET MASTERS — 기술: 연구시설 · 기술 트리 · 연구 프로젝트 · 특허.
   연구는 버튼 하나로 끝나지 않는다. 시설과 사람과 돈을 넣고, 결과는 끝나 봐야 안다.
   완성한 기술은 내 제품을 바꾸고(품질·원가), 남에게 빌려주면 기술료가 들어오고, 세계가 먼저 알아내면 특허를 놓친다. */
(function (root) {
  'use strict';
  const MM = root.MM, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), rnd = Math.round, KO = 'ko-KR';
  const big = v => { const a = Math.abs(v), s = v < 0 ? '-' : ''; return a >= 1e8 ? s + (a / 1e8).toFixed(a >= 1e10 ? 0 : 1) + '억' : s + rnd(a / 1e4).toLocaleString(KO) + '만'; };
  const pc = (v, d = 0) => (v * 100).toFixed(d) + '%';
  const h32 = (...xs) => { let h = 2166136261; for (const x of xs) { const s = String(x); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h = Math.imul(h ^ 0x9e3779b9, 2246822519); } return h >>> 0; };
  const MK = k => MM.bizMk(k);
  const ok = msg => ({ ok: true, msg }), no = msg => ({ ok: false, msg });
  const log = (c, d, t, m) => { c.log.push({ d, t, m }); if (c.log.length > 60) c.log.shift(); };
  const W_ = P => MM.world(P), cos = P => MM.ensureBiz(P).cos, coOf = (P, id) => cos(P).find(c => c.id === id);
  const ro = w => { const c = w.charCodeAt(w.length - 1), j = c >= 0xac00 && c <= 0xd7a3 ? (c - 0xac00) % 28 : 0; return w + (j && j !== 8 ? '으로' : '로'); };
  const jq = (ko, a, b) => `「${ko}」` + MM.jo(ko, a, b).slice(ko.length);
  const ach = (G, k) => { const o = []; MM.grant(G, k, o); if (o.length) G.P.alerts = G.P.alerts.concat(o.map(e => ({ d: G.M.day, t: e.t, m: e.m }))).slice(-40); };
  const mine = (G, id) => { const c = coOf(G.P, id); return c && !c.dead && c.owner === 'me' ? c : null; };

  /* ═════════ 연구시설 ═════════ */
  MM.LABS = [null,
    { lv: 1, ko: '개인 연구실', build: 0.5e8, keep: 200e4, cap: 1, team: 3, tier: 2 },
    { lv: 2, ko: '소형 기업 연구소', build: 3e8, keep: 1200e4, cap: 2, team: 4, tier: 3 },
    { lv: 3, ko: '산업 연구센터', build: 15e8, keep: 5000e4, cap: 3, team: 5, tier: 5 },
    { lv: 4, ko: '글로벌 종합연구소', build: 80e8, keep: 2e8, cap: 4, team: 6, tier: 6 },
    { lv: 5, ko: '미래기술 연구단지', build: 400e8, keep: 8e8, cap: 6, team: 6, tier: 7 }];
  MM.LAB_ADD = {
    ai: { ko: 'AI 데이터센터', build: 10e8, keep: 4000e4 }, robot: { ko: '로봇 연구소', build: 8e8, keep: 3000e4 }, semi: { ko: '반도체 연구시설', build: 20e8, keep: 6000e4 },
    energy: { ko: '에너지 실증시설', build: 12e8, keep: 4000e4 }, med: { ko: '바이오 연구시설', build: 12e8, keep: 4000e4 }, space: { ko: '우주 연구센터', build: 25e8, keep: 8000e4 } };
  const ADD_TIER = 4;                       // 이 단계부터는 그 분야의 전문 시설이 있어야 한다

  /* ═════════ 기술 트리 ═════════ */
  const TREES = {
    ai: { ko: '인공지능', base: 1.2e8, mk: ['soft', 'game'], fx: 'z', sec: { TECH: 1 }, add: 'ai', nodes: [['ml', '기초 머신러닝'], ['dnn', '심층신경망'], ['gen', '생성형 AI'], ['mm', '멀티모달 AI'], ['agent', '자율 에이전트'], ['autow', '범용 업무 자동화'], ['adv', '고도화된 인공지능']] },
    robot: { ko: '로봇', base: 1.5e8, mk: ['food', 'health', 'semi', 'batt'], fx: 'cost', sec: { INDUS: 1 }, add: 'robot', nodes: [['ind', '산업용 로봇'], ['ctrl', '정밀 제어'], ['logi', '물류 자동화'], ['amr', '자율 이동 로봇', ['ai.dnn']], ['home', '가정용 로봇'], ['human', '휴머노이드', ['ai.mm']], ['grs', '범용 로봇 시스템']] },
    semi: { ko: '반도체', base: 4e8, mk: ['semi'], fx: 'z', sec: { SEMI: 1 }, add: 'semi', nodes: [['ic', '기초 집적회로'], ['cpu', '고성능 프로세서'], ['lp', '저전력 설계'], ['acc', 'AI 가속기', ['ai.dnn']], ['pkg', '차세대 패키징'], ['photon', '광컴퓨팅'], ['next', '차세대 반도체']] },
    energy: { ko: '에너지', base: 3e8, mk: ['batt'], fx: 'z', sec: { UTIL: 1, ENERGY: -0.5 }, add: 'energy', nodes: [['solar', '고효율 태양광'], ['cell', '차세대 배터리'], ['grid', '스마트그리드'], ['ldes', '장주기 에너지 저장'], ['nuc', '고도화된 원자력'], ['fusion', '핵융합 연구']] },
    med: { ko: '의학', base: 2.5e8, mk: ['health'], fx: 'z', sec: { BIO: 1 }, add: 'med', nodes: [['diag', '정밀 진단'], ['drug', '신약 설계'], ['gene', '유전자 분석'], ['pmed', '맞춤형 치료'], ['regen', '재생의학'], ['plat', '차세대 치료 플랫폼']] },
    space: { ko: '우주', base: 5e8, mk: [], fx: null, sec: { TRANS: 1, UTIL: 0.3 }, add: 'space', nodes: [['sat', '소형 위성'], ['net', '위성통신망'], ['reuse', '재사용 발사체'], ['orbit', '궤도 물류'], ['mfg', '우주 제조'], ['moon', '달 기지 기술'], ['mine', '우주 자원 탐사']] },
    food: { ko: '식량', base: 0.6e8, mk: ['food'], fx: 'both', sec: { CONSUMER: 0.5 }, add: null, nodes: [['ferm', '정밀 발효'], ['prot', '대체 단백질'], ['farm', '스마트 농장'], ['keep', '식품 보존 기술']] }
  };
  MM.TECH_TREES = TREES;
  MM.TECH = []; const NODE = {};
  Object.keys(TREES).forEach(tk => TREES[tk].nodes.forEach((n, i) => {
    const T = TREES[tk], tier = i + 1, cost = rnd(T.base * Math.pow(2, i)), z0 = 0.8 + 0.5 * tier, c0 = 0.006 + 0.004 * tier;
    const node = { k: tk + '.' + n[0], tree: tk, tier, ko: n[1], cost, mon: 6 + 2 * tier, diff: +(0.2 * i).toFixed(2), pre: (i ? [tk + '.' + T.nodes[i - 1][0]] : []).concat(n[2] || []),
      z: T.fx === 'z' ? z0 : T.fx === 'both' ? z0 * 0.6 : 0, cut: T.fx === 'cost' ? c0 : T.fx === 'both' ? c0 * 0.6 : 0, roy: 0.45 + 0.03 * tier, nMax: 3 + tier };
    MM.TECH.push(node); NODE[node.k] = node; }));
  MM.techNode = k => NODE[k];
  const succ = k => MM.TECH.filter(n => n.pre.includes(k));
  MM.techFxText = function (n) { const T = TREES[n.tree], mk = T.mk.map(k => MK(k).ko).join('·'); if (!T.fx) return '내 제품에 직접 쓰이지는 않는다 — 기술료와 매각으로 번다'; const a = []; if (n.z) a.push(`차기 제품 품질 +${n.z.toFixed(1)}`); if (n.cut) a.push(`제조원가 −${(n.cut * 100).toFixed(1)}%`); return `${mk} 시장의 내 회사: ${a.join(', ')} (연구 품질만큼)`; };

  /* 회사가 쓸 수 있는 기술: 내 특허 · 자체 기술 · 도입 기술 · 공개 기술 */
  const patOf = (c, k) => (c.pats || []).find(p => p.tech === k);
  const has = (c, k) => { const p = patOf(c, k); return p ? { q: p.q, src: 'pat' } : (c.tk && c.tk[k]) || null; };
  MM.techHas = has;
  const FXCAP = { z: 12, cut: 0.12 };
  MM.techFx = function (c) { let z = 0, cut = 0; const list = [];
    const add = (k, q) => { const n = NODE[k]; if (!n || !TREES[n.tree].mk.includes(c.mk)) return; z += n.z * q; cut += n.cut * q; list.push(k); };
    (c.pats || []).forEach(p => add(p.tech, p.q)); if (c.tk) for (const k in c.tk) if (!patOf(c, k)) add(k, c.tk[k].q);
    return { z: Math.min(FXCAP.z, z), cost: Math.min(FXCAP.cut, cut), list }; };

  const labOf = c => (c.lab && c.lab.lv ? MM.LABS[c.lab.lv] : null), runs = c => (c.res || []).filter(p => p.st === 'run');
  MM.labInfo = function (c) { const L = labOf(c), adds = c.lab ? Object.keys(c.lab.add || {}) : []; return { lv: L ? L.lv : 0, L, next: MM.LABS[(L ? L.lv : 0) + 1] || null, upCost: MM.LABS[(L ? L.lv : 0) + 1] ? MM.LABS[(L ? L.lv : 0) + 1].build - (L ? L.build : 0) : 0, adds, keep: (L && !(c.lab.own && L.lv === 1) ? L.keep : 0) + adds.reduce((s, a) => s + MM.LAB_ADD[a].keep, 0), cap: L ? L.cap : 0, used: runs(c).length, team: MM.teamCap(c), tier: L ? L.tier : 0 }; };
  MM.labBuild = function (G, cid) { const c = mine(G, cid); if (!c) return no('회사를 찾을 수 없습니다.'); const I = MM.labInfo(c); if (!I.next) return no('가장 큰 연구시설입니다.'); if (I.upCost > c.cash) return no(`법인 현금이 부족합니다 (필요 ${big(I.upCost)}원).`);
    c.cash -= I.upCost; c.ppe += I.upCost; c.lab = c.lab || { lv: 0, add: {} }; c.lab.lv = I.next.lv; log(c, G.M.day, 'gold', `${I.next.ko} ${I.lv ? '확장' : '설립'} — ${big(I.upCost)}원`); return ok(I.lv ? `${ro(I.next.ko)} 확장했습니다` : `${MM.jo(I.next.ko, '을', '를')} 세웠습니다`); };
  MM.labAdd = function (G, cid, a) { const c = mine(G, cid), A = MM.LAB_ADD[a]; if (!c || !A) return no('지을 수 없습니다.'); if (!labOf(c) || c.lab.lv < 3) return no('전문 시설은 산업 연구센터 이상에 붙여 짓습니다.'); if (c.lab.add[a]) return no('이미 있습니다.'); if (A.build > c.cash) return no(`법인 현금이 부족합니다 (필요 ${big(A.build)}원).`);
    c.cash -= A.build; c.ppe += A.build; c.lab.add[a] = 1; log(c, G.M.day, 'gold', `${A.ko} 건설 — ${big(A.build)}원`); return ok(`${MM.jo(A.ko, '을', '를')} 지었습니다`); };

  /* ═════════ 연구 프로젝트 ═════════ */
  const TW = [1, 0.4, 0.25, 0.15, 0.15, 0.15];
  const teamPower = (c, p) => 35 + p.team.map(r => c.execs[r]).filter(e => e && e.proj === p.id).map(e => Math.max(0, e.ab - 35)).sort((a, b) => b - a).reduce((s, v, i) => s + v * TW[i], 0);
  MM.resPower = teamPower;
  const world = (P, k) => (W_(P).tech || {})[k] || null;
  MM.techWorld = world;
  /* 연구를 시작할 수 있는가 — 이유를 돌려준다 */
  MM.resCheck = function (G, c, k) { const n = NODE[k], L = labOf(c), T = n && TREES[n.tree], w = n && world(G.P, k); if (!n) return { ok: false, why: '없는 기술입니다.' };
    const miss = n.pre.filter(p => !has(c, p)), why = [];
    if (patOf(c, k)) why.push('이미 특허를 가지고 있습니다'); else if (c.tk && c.tk[k] && c.tk[k].src === 'own') why.push('이미 자체 기술로 확보했습니다');
    if ((c.res || []).some(p => p.tech === k && p.st === 'run')) why.push('이미 연구 중입니다'); if ((c.pq || []).some(x => x.tech === k)) why.push('연구를 마쳤습니다 — 특허 활용 방식을 정하면 쓸 수 있습니다');
    if (!L) why.push('연구시설이 없습니다'); else { if (n.tier > L.tier) why.push(`${MM.LABS.find(x => x && x.tier >= n.tier).ko} 이상이 필요합니다`); if (runs(c).length >= L.cap) why.push(`동시에 ${L.cap}건까지만 연구할 수 있습니다`); if (n.tier >= ADD_TIER && T.add && !c.lab.add[T.add]) why.push(`${MM.jo(MM.LAB_ADD[T.add].ko, '이', '가')} 필요합니다`); }
    if (miss.length) why.push('선행 기술: ' + miss.map(p => NODE[p].ko).join(', '));
    return { ok: !why.length, why: why.join(' · '), miss, patentable: !w, know: (c.rk && c.rk[k]) || 0 }; };
  const needOf = (c, n, base) => n.cost * (1 - ((c.rk && c.rk[n.k]) || 0)) * (base ? 0.85 : 1);
  const stepOf = (c, p, b) => { const n = NODE[p.tech], b0 = n.cost / n.mon, tf = 0.55 + teamPower(c, p) / 130; return (b0 * Math.pow(Math.max(b, 1) / b0, 0.7) * tf * (p.risk === 'bold' ? 1.15 : 1) * (c.lean > c.m ? 0.85 : 1) * (p.team.some(r => c.execs[r] && c.execs[r].self) ? 1.3 : 1) * (1 + (c.fx ? c.fx.res : 0))) / p.need; };
  MM.resEta = function (c, p) { const s = stepOf(c, p, p.budget), m = (1 - p.prog) / Math.max(s, 1e-9); return [Math.max(1, Math.floor(m * 0.9)), Math.ceil(m * (p.risk === 'bold' ? 1.6 : 1.35)) + 1]; };
  MM.resStart = function (G, cid, o) {
    const c = mine(G, cid), n = NODE[o.tech]; if (!c || !n) return no('시작할 수 없습니다.'); const ck = MM.resCheck(G, c, n.k); if (!ck.ok) return no(ck.why);
    const b0 = n.cost / n.mon, budget = rnd(+o.budget || b0), team = (o.team || []).filter(r => MM.BIZ_TEAM.includes(r) && c.execs[r] && !c.execs[r].proj);
    if (!(budget >= b0 * 0.25)) return no(`월 연구비는 최소 ${big(b0 * 0.25)}원입니다.`); if (!team.length) return no('연구원을 한 명 이상 배치해야 합니다. 다른 연구에 묶이지 않은 사람만 배치할 수 있습니다.');
    c.res = c.res || []; c.rseq = (c.rseq || 0) + 1; const risk = o.risk === 'bold' ? 'bold' : 'safe', R = MM.rng(h32(G.M.seed, c.id, c.rseq, n.k, 'res'));
    let z = R.n() * (risk === 'bold' ? 1.3 : 0.8); if (risk === 'bold' && R.chance(0.15)) z += 1.2; if (o.base) z -= 0.3;
    const p = { id: c.rseq, tech: n.k, st: 'run', budget, risk, base: o.base ? 1 : 0, team, prog: 0, need: needOf(c, n, o.base), z, spent: 0, months: 0, delays: 0, sig: null, d0: G.M.day };
    team.forEach(r => (c.execs[r].proj = p.id)); c.res.push(p); log(c, G.M.day, '', `「${n.ko}」 연구 착수 — 월 ${big(budget)}원, 연구원 ${team.length}명`); return ok(`「${n.ko}」 연구를 시작했습니다`);
  };
  MM.resSet = function (G, cid, pid, o) { const c = mine(G, cid), p = c && (c.res || []).find(x => x.id === pid && x.st === 'run'); if (!p) return no('진행 중인 연구가 아닙니다.'); const n = NODE[p.tech], b0 = n.cost / n.mon;
    if (o.budget != null) { const b = rnd(+o.budget); if (!(b >= b0 * 0.25)) return no(`월 연구비는 최소 ${big(b0 * 0.25)}원입니다.`); p.budget = b; }
    if (o.add) { const e = c.execs[o.add]; if (!e || !MM.BIZ_TEAM.includes(o.add) || e.proj) return no('배치할 수 없는 사람입니다.'); e.proj = p.id; p.team.push(o.add); }
    if (o.drop) { const e = c.execs[o.drop]; if (e && e.proj === p.id) e.proj = 0; p.team = p.team.filter(r => r !== o.drop); }
    return ok('연구 계획을 바꿨습니다'); };
  MM.resSync = c => { for (const p of c.res || []) if (p.st === 'run') p.team = p.team.filter(r => c.execs[r] && c.execs[r].proj === p.id); for (const r of MM.BIZ_TEAM) { const e = c.execs[r]; if (e && e.proj && !(c.res || []).some(p => p.st === 'run' && p.id === e.proj)) e.proj = 0; } };
  const release = (c, p) => { p.team.forEach(r => { const e = c.execs[r]; if (e && e.proj === p.id) e.proj = 0; }); };
  MM.resStop = function (G, cid, pid) { const c = mine(G, cid), p = c && (c.res || []).find(x => x.id === pid && x.st === 'run'); if (!p) return no('진행 중인 연구가 아닙니다.'); const n = NODE[p.tech];
    c.rk = c.rk || {}; c.rk[n.k] = +Math.min(0.5, (c.rk[n.k] || 0) + p.prog * 0.4).toFixed(3); p.st = 'stop'; release(c, p); log(c, G.M.day, '', `「${n.ko}」 연구 중단 — 쌓은 지식 ${pc(c.rk[n.k])}는 남습니다`); return ok('연구를 중단했습니다. 쌓은 지식 일부는 남아 다시 시작할 때 기간이 줄어듭니다'); };

  /* 세계가 어떤 기술을 처음 알게 됐을 때: 관련 업종 상장사의 실적 전망이 움직이고 기사가 난다 */
  function news(G, sev, head, body, syms, owner) { const W = W_(G.P); W.cn = W.cn || []; W.cseq = (W.cseq || 0) + 1; W.cn.push({ id: 1e9 + W.cseq, d: G.M.day, type: 'tech', ct: 'tech', sev, head, body, syms: syms || [], cid: null, owner: owner || null }); if (W.cn.length > 320) W.cn.shift(); }
  function debut(G, n, by, mineCo) {
    const { M, P } = G, W = W_(P), T = TREES[n.tree], syms = [], e = 0.003 + 0.002 * n.tier;
    if (M.v2 && M.opt.ov) { W.tf = W.tf || {};
      for (const sym in M.cos) { const w = T.sec[M.cos[sym].sec]; if (!w || !M.assets[sym] || !M.assets[sym].active) continue; W.tf[sym] = +((W.tf[sym] || 1) * (1 + w * e)).toFixed(4); if (MM.linkPush) MM.linkPush(G, sym); if (w > 0 && syms.length < 4) syms.push(sym); } }
    const secs = Object.keys(T.sec).map(s => `${MM.SECTORS[s].ko} ${T.sec[s] > 0 ? '수혜' : '압박'}`).join(', ');
    news(G, n.tier >= 5 ? 3 : 2, `${by}, 「${n.ko}」 기술 개발`, `${T.ko} 분야의 ${n.tier}단계 기술 ${jq(n.ko, '이', '가')} 처음 개발됐다. ${T.mk.length ? T.mk.map(k => MK(k).ko).join('·') + ' 시장의 제품 경쟁에 쓰일 수 있다. ' : ''}시장은 ${secs}로 본다${M.v2 ? ` — 관련 상장사의 매출 전망이 약 ${(e * 100).toFixed(1)}%씩 움직인다` : ''}.`, syms, mineCo ? 'me' : null);
  }
  /* 연구 완료: 결과를 정하고, 특허를 낼 수 있으면 결정 대기열에 넣는다 */
  function finish(G, c, p, out) {
    const { M, P } = G, n = NODE[p.tech], me = c.owner === 'me', tp = teamPower(c, p), s = p.z + (tp - 60) / 22 - n.diff + MM.bizRules(P).rd / 4, R = MM.rng(h32(M.seed, c.id, p.id, 'fin'));
    const res = s >= 1 ? '완전 성공' : s >= 0 ? '부분 성공' : s >= -1 ? '기대 이하' : '실패', q = +(s >= 1 ? clamp(0.85 + 0.05 * (s - 1), 0.85, 1) : s >= 0 ? 0.6 + 0.2 * s : s >= -1 ? 0.35 + 0.2 * (s + 1) : 0).toFixed(3);
    p.st = 'done'; p.res = res; p.q = q; p.d1 = M.day; const tids = p.team.map(r => c.execs[r] && c.execs[r].tid).filter(Boolean); release(c, p); c.rk = c.rk || {};
    const push = (t, m) => { log(c, M.day, t, m); if (me) out.push({ t, k: 'biz', bid: c.id, pause: 1, m: `[${c.name}] ${m}` }); };
    if (MM.talCredit) MM.talCredit(G, tids, { cid: c.id, co: c.name, tech: n.ko, res, ok: q > 0 });
    if (!q) { c.rk[n.k] = +Math.min(0.5, (c.rk[n.k] || 0) + 0.35).toFixed(3); push('bad', `「${n.ko}」 연구 실패 — ${big(p.spent)}원을 썼지만 목표에 닿지 못했습니다. 쌓은 지식 ${pc(c.rk[n.k])}는 남아 다시 도전하면 그만큼 빨라집니다`); }
    else { delete c.rk[n.k]; const w = world(P, n.k);
      if (w) { c.tk = c.tk || {}; c.tk[n.k] = { q, src: 'own' }; push('gold', `「${n.ko}」 연구 완료 — ${res} (품질 ${pc(q)}). 이미 ${w.by}의 기술이라 특허는 낼 수 없지만 자체 기술로 내 제품에 씁니다`); }
      else { c.pq = c.pq || []; c.pq.push({ tech: n.k, q, res, tids, d: M.day }); push('gold', `「${n.ko}」 연구 완료 — ${res} (품질 ${pc(q)}). 세계 최초입니다 — 특허를 어떻게 쓸지 정해야 합니다`); }
      if (me) ach(G, 'inv1'); }
    /* 뜻밖의 발견: 이웃한 기술의 실마리 */
    const cand = succ(n.k).concat(MM.TECH.filter(x => x.tier === n.tier && x.tree !== n.tree)).filter(x => !has(c, x.k) && !((c.rk || {})[x.k] >= 0.4));
    if (cand.length && R.chance((p.risk === 'bold' ? 0.14 : 0.06) + (q ? 0.02 : 0.05))) { const x = R.pick(cand); c.dq = { tech: x.k, from: n.k, tids }; push('gold', `「${n.ko}」 연구 중 뜻밖의 발견 — 「${x.ko}」의 실마리를 잡았습니다`); }
  }
  /* 특허 등록과 활용 방식 */
  const royFull = n => n.cost * n.roy;                                      // 계약이 다 찼을 때의 연 기술료(품질 100% 기준)
  const indOf = (G, p) => { const T = TREES[NODE[p.tech].tree], g = T.mk.length ? T.mk.reduce((s, k) => s + MK(k).g, 0) / T.mk.length : 0.06; return Math.pow(1 + g, (G.M.day - p.d) / 252) * (G.M.macro.phase === 'recession' ? 0.85 : 1); };
  MM.patIncome = (G, p) => { const n = NODE[p.tech]; return p.mode === 'lic' ? royFull(n) * p.q * (p.lic.length / n.nMax) * indOf(G, p) * (1 - p.sub) : 0; };   // 지금 계약 기준 연 기술료
  MM.patValue = function (G, c, p) { const n = NODE[p.tech], yrs = Math.max(0, (p.exp - G.M.day) / 252); return rnd(royFull(n) * p.q * indOf(G, p) * (1 - p.sub) * Math.min(yrs, 4) * 0.7); };   // 지금 팔면 받을 값: 기술료 약 3년 치. 오래 쥐고 빌려주는 쪽이 더 번다
  function register(G, c, x, mode, out) {
    const { M, P } = G, n = NODE[x.tech], W = W_(P); c.pats = c.pats || []; c.patSeq = (c.patSeq || 0) + 1; W.tech = W.tech || {};
    const p = { id: c.patSeq, tech: n.k, q: x.q, d: M.day, exp: M.day + 252 * 15, mode, lic: [], sub: 0, cum: 0, tids: x.tids || [], auto: 1 }; c.pats.push(p);
    W.tech[n.k] = { d: M.day, by: c.name, cid: c.id }; debut(G, n, c.name, c.owner === 'me'); if (c.owner === 'me') ach(G, 'pat1'); return p;
  }
  function openUp(G, c, x) { const { M, P } = G, n = NODE[x.tech], W = W_(P), T = TREES[n.tree]; W.tech = W.tech || {}; W.tech[n.k] = { d: M.day, by: c.name, cid: c.id, open: 1 }; c.tk = c.tk || {}; c.tk[n.k] = { q: x.q, src: 'own' };
    c.B = Math.min(100, c.B + 3 + n.tier); for (const k of T.mk) { const K = W.mk[k]; if (K) { K.mat = Math.min(1.25, (K.mat == null ? 1 : K.mat) + 0.01 * n.tier); K.npc.forEach(o => (o.Q += n.z * x.q * 0.3)); } }
    if (MM.talById) (x.tids || []).forEach(id => { const t = MM.talById(P, id); if (t) t.sat = clamp(t.sat + 10 * (0.5 + t.pers.amb), 0, 100); }); debut(G, n, c.name, c.owner === 'me'); }
  const sellPat = (G, c, p, mult) => { const v = rnd(MM.patValue(G, c, p) * (mult || 1)); c.oth = (c.oth || 0) + v; c.pats = c.pats.filter(x => x !== p); c.tk = c.tk || {}; c.tk[p.tech] = { q: p.q, src: 'own' }; const W = W_(G.P); if (W.tech && W.tech[p.tech]) { W.tech[p.tech].by = '인수 기업'; W.tech[p.tech].cid = null; } log(c, G.M.day, 'gold', `「${NODE[p.tech].ko}」 특허 매각 — ${big(v)}원`); return v; };
  MM.patSell = function (G, cid, pid) { const c = mine(G, cid), p = c && (c.pats || []).find(x => x.id === pid); if (!p) return no('특허를 찾을 수 없습니다.'); const v = sellPat(G, c, p, 1); return ok(`특허를 ${big(v)}원에 매각했습니다 — 다음 달 결산의 기타수익에 잡힙니다. 내 제품에는 계속 쓸 수 있습니다`); };
  MM.patMode = function (G, cid, pid, mode) { const c = mine(G, cid), p = c && (c.pats || []).find(x => x.id === pid); if (!p) return no('특허를 찾을 수 없습니다.'); if (mode === p.mode) return no('이미 그 방식입니다.');
    if (mode === 'lic') { p.mode = 'lic'; return ok('라이선스를 받기 시작합니다 — 계약 기업이 차례로 늘어납니다'); }
    if (mode === 'excl') { if (p.lic.length) return no(`계약 중인 기업이 ${p.lic.length}곳 있습니다. 계약은 되돌릴 수 없습니다.`); p.mode = 'excl'; return ok('독점 적용으로 바꿨습니다'); }
    return no('알 수 없는 방식입니다.'); };
  /* 기술 도입: 남이 가진 기술을 돈을 내고 쓴다. 공개 기술은 도입 비용만 든다 */
  MM.techBuyCost = function (G, k) { const n = NODE[k], w = world(G.P, k); if (!n || !w) return null; return w.open ? { once: rnd(n.cost * 0.1), year: 0, q: 0.5, by: w.by, open: 1 } : { once: 0, year: rnd(n.cost * 0.08), q: 0.6, by: w.by, open: 0 }; };
  MM.techBuy = function (G, cid, k) { const c = mine(G, cid), n = NODE[k], b = MM.techBuyCost(G, k); if (!c || !b) return no('도입할 수 있는 기술이 아닙니다.'); if (has(c, k)) return no('이미 쓰고 있는 기술입니다.'); const miss = n.pre.filter(p => !has(c, p)); if (miss.length) return no('선행 기술이 필요합니다: ' + miss.map(p => NODE[p].ko).join(', ')); if (b.once > c.cash) return no('법인 현금이 부족합니다.');
    c.tk = c.tk || {}; c.tk[k] = { q: b.q, src: b.open ? 'pub' : 'buy', fee: b.year }; if (b.once) c.rdx = (c.rdx || 0) + b.once; log(c, G.M.day, '', `「${n.ko}」 기술 도입 — ${b.open ? '공개 기술, 도입비 ' + big(b.once) + '원' : b.by + '에 연 ' + big(b.year) + '원'}`); return ok(`${jq(n.ko, '을', '를')} 도입했습니다`); };
  MM.techDrop = function (G, cid, k) { const c = mine(G, cid); if (!c || !c.tk || !c.tk[k] || c.tk[k].src !== 'buy') return no('해지할 계약이 없습니다.'); const dep = MM.TECH.filter(n => n.pre.includes(k) && ((c.res || []).some(p => p.tech === n.k && p.st === 'run'))); if (dep.length) return no('이 기술을 바탕으로 한 연구가 진행 중입니다.'); delete c.tk[k]; return ok('기술 도입 계약을 해지했습니다'); };

  /* ═════════ 매달 ═════════ */
  function licPool(G, n) { const T = TREES[n.tree], M = G.M, a = []; T.mk.forEach(k => MK(k).npc.forEach(nm => a.push({ name: nm, mk: k }))); for (const sym in M.cos) if (T.sec[M.cos[sym].sec] > 0 && M.assets[sym] && M.assets[sym].active) a.push({ name: M.assets[sym].ko, sym }); return a; }
  function coMonth(G, c, out) {
    const { M, P } = G, me = c.owner === 'me', W = W_(P); let spend = 0;
    const push = (t, m, pause) => { log(c, M.day, t, m); if (me) out.push({ t, k: 'biz', bid: c.id, pause: pause ? 1 : 0, m: `[${c.name}] ${m}` }); };
    if (c.lab && c.lab.lv) spend += MM.labInfo(c).keep;                 // labInfo가 발명가의 개인 연구실 유지비 면제를 반영한다
    if (c.tk) for (const k in c.tk) if (c.tk[k].src === 'buy') { const fee = rnd(c.tk[k].fee / 12); spend += fee; const w = world(P, k), h = w && w.cid && coOf(P, w.cid); if (h && !h.dead && h !== c) h.oth = (h.oth || 0) + fee; if (w && w.open) { c.tk[k].src = 'pub'; c.tk[k].fee = 0; } }
    for (const p of runs(c)) { const n = NODE[p.tech], R = MM.rng(h32(M.seed, c.id, p.id, c.m, 'resm'));
      p.team = p.team.filter(r => c.execs[r] && c.execs[r].proj === p.id); if (!p.team.length) { if (!p.idle) { p.idle = 1; push('bad', `「${n.ko}」 연구가 멈췄습니다 — 배치된 연구원이 없습니다`, 1); } continue; } p.idle = 0;
      const b = Math.min(p.budget, Math.max(0, c.cash - spend)); spend += b; p.spent += b; p.months++; if (b < p.budget * 0.5) log(c, M.day, 'bad', `현금이 부족해 「${n.ko}」 연구가 늦어지고 있습니다`);
      if (p.prog > 0.15 && p.prog < 0.9 && R.chance(p.risk === 'bold' ? 0.07 : 0.04)) { p.prog = Math.max(0, p.prog - 0.07); p.delays++; p.dl = 1; push('bad', `「${n.ko}」 연구 차질 — 실험 결과가 예상과 달라 일정이 밀렸습니다`); }
      p.prog = Math.min(1, p.prog + stepOf(c, p, b));
      if (p.prog >= 0.5 && p.sig == null) { const tp = teamPower(c, p), s = p.z + (tp - 60) / 22 - n.diff; p.sig = R.chance(0.7) ? (s >= 0 ? 1 : -1) : s >= 0 ? -1 : 1; log(c, M.day, '', `「${n.ko}」 중간 평가: ${p.sig > 0 ? '목표에 닿을 조짐' : '목표에 못 미칠 조짐'} (틀릴 수 있음)`); }
      const w = world(P, n.k); if (w && !p.late && w.cid !== c.id) { p.late = 1; push('bad', `${MM.jo(w.by, '이', '가')} ${jq(n.ko, '을', '를')} 먼저 발표했습니다 — 완성해도 특허는 낼 수 없고 자체 기술로만 쓸 수 있습니다`, 1); }
      if (p.prog >= 1) finish(G, c, p, out); }
    if (c.res && c.res.length > 30) c.res = c.res.filter(p => p.st === 'run').concat(c.res.filter(p => p.st !== 'run').slice(-20));
    for (const p of (c.pats || []).slice()) { const n = NODE[p.tech], R = MM.rng(h32(M.seed, c.id, 'pat', p.id, c.m));
      if (M.day >= p.exp) { c.pats = c.pats.filter(x => x !== p); c.tk = c.tk || {}; c.tk[n.k] = { q: p.q, src: 'own' }; if (W.tech && W.tech[n.k]) W.tech[n.k].open = 1; push('', `「${n.ko}」 특허 만료 — 누구나 쓸 수 있는 기술이 됐습니다 (누적 기술료 ${big(p.cum)}원)`); continue; }
      p.sub = +(succ(n.k).some(x => { const w = world(P, x.k); return w && w.cid !== c.id; }) ? Math.min(0.5, p.sub + 0.02) : p.sub).toFixed(3); spend += rnd((n.cost * 0.005) / 12);
      if (p.mode === 'lic') { if (p.lic.length < n.nMax && R.chance(0.6 * (0.5 + 0.5 * p.q) * (1 - p.sub))) { const pool = licPool(G, n).filter(x => !p.lic.includes(x.name) && x.name !== c.name); if (pool.length) { const x = R.pick(pool); p.lic.push(x.name); const K = x.mk && W.mk[x.mk], o = K && K.npc.find(v => v.name === x.name); if (o) o.Q += n.z * p.q * 0.5; push('ok', `${MM.jo(x.name, '과', '와')} 「${n.ko}」 라이선스 계약 — 계약 기업 ${p.lic.length}/${n.nMax}곳`); if (me) ach(G, 'lic1'); } }
        const inc = rnd(MM.patIncome(G, p) / 12); if (inc > 0) { c.oth = (c.oth || 0) + inc; p.cum += inc; } } }
    if (spend > 0) c.rdx = (c.rdx || 0) + rnd(spend);
  }
  /* 세계의 연구: 누군가는 언젠가 알아낸다. 라이벌 회사가 그 시장에 있으면 그 회사의 특허가 된다 */
  function worldMonth(G, mo, out) {
    const { M, P } = G, W = W_(P); W.tech = W.tech || {};
    for (const n of MM.TECH) { if (W.tech[n.k] || !n.pre.every(p => W.tech[p])) continue; const R = MM.rng(h32(M.seed, 'wtech', mo, n.k)); if (!R.chance(1 / (12 * (2.5 + 1.2 * n.tier)))) continue;
      const T = TREES[n.tree], rc = cos(P).filter(c => c.owner !== 'me' && !c.dead && T.mk.includes(c.mk) && c.cash > n.cost * 0.2), syms = Object.keys(M.cos).filter(s => T.sec[M.cos[s].sec] > 0 && M.assets[s] && M.assets[s].active);
      if (rc.length && R.chance(0.5)) { const c = R.pick(rc); register(G, c, { tech: n.k, q: +(0.6 + 0.3 * R.u()).toFixed(3), tids: [] }, 'lic', null); log(c, M.day, 'gold', `「${n.ko}」 특허 등록`); }
      else { const by = syms.length ? M.assets[R.pick(syms)].ko : '해외 연구소'; W.tech[n.k] = { d: M.day, by, cid: null }; debut(G, n, by, false); }
      if (cos(P).some(c => c.owner === 'me' && !c.dead && c.lab && c.lab.lv)) out.push({ t: '', k: 'tech', m: `${W.tech[n.k].by}, 「${n.ko}」 기술 개발 — 이제 돈을 내고 도입할 수 있습니다` }); }
  }

  /* ═════════ 경영 결정 카드 ═════════ */
  const applies = (c, n) => TREES[n.tree].mk.includes(c.mk);
  MM.TECH_CARDS = {
    patent: { cd: 0, urg: '전략', on: (G, c) => (c.pq && c.pq.length ? { tech: c.pq[0].tech } : null), title: (c, x, s) => `「${NODE[s.tech].ko}」 — 세계 최초의 기술을 어떻게 쓸 것인가`,
      body: (c, x, s, G) => { const n = NODE[s.tech], q = c.pq[0], T = TREES[n.tree]; return `${c.name}의 연구팀이 ${jq(n.ko, '을', '를')} 세계 최초로 완성했습니다 (${q.res}, 품질 ${pc(q.q)}). ${applies(c, n) ? `우리 제품에 쓰면 ${n.z ? `차기 제품 품질이 +${(n.z * q.q).toFixed(1)}` : ''}${n.z && n.cut ? ', ' : ''}${n.cut ? `제조원가가 −${(n.cut * q.q * 100).toFixed(1)}%` : ''} 됩니다. ` : `${T.mk.length ? MM.BIZ_MARKETS.filter(m => T.mk.includes(m.k)).map(m => m.ko).join('·') + ' 시장의 기술이라 ' : ''}우리 제품에 직접 쓰이지는 않습니다. `}라이선스를 주면 계약이 다 찼을 때 연 ${big(royFull(n) * q.q)}원쯤 들어오지만${applies(c, n) ? ', 같은 시장의 경쟁사도 그만큼 좋아집니다' : ''}. 특허는 15년 갑니다.`; },
      o: [['특허를 내고 우리만 쓴다', (c, x, s) => (applies(c, NODE[s.tech]) ? '경쟁사는 쓸 수 없다 — 나중에 라이선스로 바꿀 수 있다' : '쓸 제품이 없다 — 보유만 한다'), (G, c, x, s) => { const q = c.pq.shift(), out = []; register(G, c, q, 'excl', out); return `「${NODE[q.tech].ko}」 특허 등록 — 독점 적용`; }],
        ['특허를 내고 라이선스를 준다', (c, x, s) => `계약 기업이 차례로 늘어난다 (최대 ${NODE[s.tech].nMax}곳)`, (G, c, x, s) => { const q = c.pq.shift(), out = []; register(G, c, q, 'lic', out); return `「${NODE[q.tech].ko}」 특허 등록 — 라이선스 개시`; }],
        ['특허를 내고 바로 판다', (c, x, s, G) => `약 ${big(royFull(NODE[s.tech]) * c.pq[0].q * 4 * 0.7)}원 — 내 제품에는 계속 쓸 수 있다`, (G, c, x, s) => { const q = c.pq.shift(), p = register(G, c, q, 'excl', []), v = sellPat(G, c, p, 1); return `특허를 ${big(v)}원에 매각했습니다`; }],
        ['누구나 쓰도록 공개한다', () => '수익은 없다 — 브랜드가 오르고, 시장이 넓어지고, 연구원들이 자랑스러워한다', (G, c, x, s) => { const q = c.pq.shift(); openUp(G, c, q); return `${jq(NODE[q.tech].ko, '을', '를')} 공개 기술로 풀었습니다`; }]], def: 1 },
    resdelay: { cd: 6, urg: '운영', on: (G, c) => { const p = runs(c).find(p => p.dl); return p ? ((p.dl = 0), { pid: p.id }) : null; }, title: (c, x, s) => { const p = c.res.find(v => v.id === s.pid); return `「${NODE[p.tech].ko}」 연구가 벽에 부딪혔다`; },
      body: (c, x, s) => { const p = c.res.find(v => v.id === s.pid), n = NODE[p.tech], e = MM.resEta(c, p); return `「${n.ko}」 연구가 ${p.delays}번째 차질을 겪고 있습니다. 진척 ${pc(p.prog)}, 지금 속도라면 ${e[0]}~${e[1]}개월 더 걸립니다. 지금까지 ${big(p.spent)}원을 썼습니다.`; },
      o: [['예산을 늘려 돌파한다', (c, x, s) => `월 연구비 +30% — ${big(c.res.find(v => v.id === s.pid).budget * 1.3)}원`, (G, c, x, s) => { const p = c.res.find(v => v.id === s.pid); p.budget = rnd(p.budget * 1.3); p.prog = Math.min(0.99, p.prog + 0.04); return '연구비를 늘렸습니다'; }],
        ['목표를 낮춰 일정을 지킨다', () => '진척 +10% — 완성 품질은 떨어진다', (G, c, x, s) => { const p = c.res.find(v => v.id === s.pid); p.prog = Math.min(0.99, p.prog + 0.1); p.z -= 0.5; return '연구 범위를 줄였습니다'; }],
        ['연구팀에 맡기고 기다린다', () => '', () => '']], def: 2 },
    discovery: { cd: 0, urg: '전략', on: (G, c) => (c.dq ? { tech: c.dq.tech, from: c.dq.from } : null), title: (c, x, s) => `뜻밖의 발견 — 「${NODE[s.tech].ko}」의 실마리`,
      body: (c, x, s) => `「${NODE[s.from].ko}」 연구 도중 계획에 없던 결과가 나왔습니다. 「${NODE[s.tech].ko}」(${TREES[NODE[s.tech].tree].ko} ${NODE[s.tech].tier}단계)로 이어질 수 있는 실마리입니다. 그대로 쥐고 있으면 그 연구를 시작할 때 기간이 크게 줄고, 논문으로 내면 회사와 연구원의 이름이 알려집니다.`,
      o: [['후속 연구의 밑천으로 쥔다', (c, x, s) => `「${NODE[s.tech].ko}」 연구 기간 −40%`, (G, c, x, s) => { c.rk = c.rk || {}; c.rk[s.tech] = +Math.min(0.5, (c.rk[s.tech] || 0) + 0.4).toFixed(3); c.dq = null; return `「${NODE[s.tech].ko}」의 지식 ${pc(c.rk[s.tech])}를 확보했습니다`; }],
        ['논문으로 공개한다', () => '브랜드 +4, 발견한 연구원들의 만족도가 오른다', (G, c, x, s) => { c.B = Math.min(100, c.B + 4); if (MM.talById) (c.dq.tids || []).forEach(id => { const t = MM.talById(G.P, id); if (t) { t.sat = clamp(t.sat + 12, 0, 100); t.hist.push({ d: G.M.day, x: `${c.name}에서 「${NODE[s.tech].ko}」의 실마리를 논문으로 발표` }); } }); c.dq = null; return '발견을 논문으로 공개했습니다'; }],
        ['지금은 덮어 둔다', () => '아무 일도 없다', (G, c) => { c.dq = null; return ''; }]], def: 0 },
    patbuy: { cd: 18, urg: '전략', on: (G, c, x) => { const p = (c.pats || []).find(p => !p.off && G.M.day - p.d > 126 && p.sub < 0.3); return p && x.R.chance(0.12) ? ((p.off = 1), { pid: p.id, mult: +(0.9 + 0.5 * x.R.u()).toFixed(2) }) : null; }, title: (c, x, s) => `「${NODE[c.pats.find(p => p.id === s.pid).tech].ko}」 특허를 사겠다는 제안`,
      body: (c, x, s, G) => { const p = c.pats.find(v => v.id === s.pid), n = NODE[p.tech]; return `한 대기업이 「${n.ko}」 특허를 ${big(MM.patValue(G, c, p) * s.mult)}원에 통째로 사겠다고 합니다. 지금 방식은 ${p.mode === 'lic' ? `라이선스(계약 ${p.lic.length}곳, 연 ${big(MM.patIncome(G, p))}원)` : '독점 적용'}이고 누적 기술료는 ${big(p.cum)}원, 남은 기간은 ${((p.exp - G.M.day) / 252).toFixed(1)}년입니다. 팔아도 내 제품에는 계속 쓸 수 있습니다.`; },
      o: [['판다', (c, x, s, G) => `${big(MM.patValue(G, c, c.pats.find(v => v.id === s.pid)) * s.mult)}원`, (G, c, x, s) => { const p = c.pats.find(v => v.id === s.pid), v = sellPat(G, c, p, s.mult); return `특허를 ${big(v)}원에 매각했습니다`; }], ['팔지 않는다', () => '계속 보유한다', () => '']], def: 1 }
  };

  /* ═════════ 화면용 요약 · 감사 ═════════ */
  MM.techView = function (G, c) { const P = G.P; return MM.TECH.map(n => { const h = has(c, n.k), p = (c.res || []).find(x => x.tech === n.k && x.st === 'run'), w = world(P, n.k), ck = MM.resCheck(G, c, n.k);
    return { n, st: h ? (h.src === 'pat' ? 'pat' : h.src) : (c.pq || []).some(x => x.tech === n.k) ? 'pq' : p ? 'run' : ck.ok ? 'can' : w ? 'world' : 'lock', q: h ? h.q : 0, p, w, ck }; }); };
  MM.techAudit = function (G) { const P = G.P, e = [];
    for (const c of cos(P)) { if (c.dead) continue; const L = labOf(c);
      for (const p of runs(c)) { if (!NODE[p.tech]) e.push(`${c.name}: 없는 기술 연구`); if (!(p.prog >= 0 && p.prog <= 1)) e.push(`${c.name}: 진척 범위 밖`); for (const r of p.team) if (!c.execs[r] || c.execs[r].proj !== p.id) e.push(`${c.name}: ${r} 배치가 어긋남`); }
      if (L && runs(c).length > L.cap) e.push(`${c.name}: 연구 건수가 시설 능력을 넘음`); if (!L && runs(c).length) e.push(`${c.name}: 시설 없이 연구 중`);
      for (const r of MM.BIZ_TEAM) { const x = c.execs[r]; if (x && x.proj && !runs(c).some(p => p.id === x.proj && p.team.includes(r))) e.push(`${c.name}: ${r}가 없는 연구에 묶임`); }
      const seen = {}; for (const p of c.pats || []) { if (seen[p.tech]) e.push(`${c.name}: 같은 특허가 둘`); seen[p.tech] = 1; if (!(p.q > 0 && p.q <= 1)) e.push(`${c.name}: 특허 품질 범위 밖`); if (p.lic.length > NODE[p.tech].nMax) e.push(`${c.name}: 계약 수 초과`); const w = world(P, p.tech); if (!w) e.push(`${c.name}: 세계 기록에 없는 특허 ${p.tech}`); }
      if (MM.BIZ_TEAM.filter(r => c.execs[r]).length > MM.teamCap(c)) e.push(`${c.name}: 연구 인력이 정원을 넘음`); }
    const own = {}; for (const c of cos(P)) for (const p of c.pats || []) { if (own[p.tech] && !c.dead) e.push(`${NODE[p.tech].ko}: 특허권자가 둘`); if (!c.dead) own[p.tech] = 1; }
    return e; };

  /* 발명가로 시작하면 첫 회사에 개인 연구실이 딸려 온다 */
  for (const fn of ['labBuild', 'labAdd', 'resStart', 'techBuy']) { const f0 = MM[fn]; MM[fn] = function (G, cid, a) { const c = mine(G, cid); if (c && c.hold) return no('지주회사는 연구를 직접 하지 않습니다 — 자회사에서 하세요.'); if (c && c.kind === 'store') return no('점포 법인에는 연구시설을 두지 않습니다.'); return f0(G, cid, a); }; }
  const found0 = MM.bizFound;
  MM.bizFound = function (G, o) { const r = found0(G, o), P = G.P; if (r.ok && r.c.owner === 'me' && !r.c.hold && P.cfg && P.cfg.path === 'inventor' && !P.invLab) { P.invLab = 1; r.c.lab = { lv: 1, add: {}, own: 1 }; log(r.c, G.M.day, 'gold', '개인 연구실을 열었습니다 — 「연구」 탭에서 첫 연구를 시작하세요'); } return r; };

  /* ═════════ 하루 진행 ═════════ */
  const adv0 = MM.advance;
  MM.advance = function (G) {
    const { M, P } = G, B = MM.ensureBiz(P), ms = {}; B.cos.forEach(c => (ms[c.id] = c.m)); const res = adv0(G), out = [], W = W_(P), mo = Math.floor((M.day - P.startDay) / 21);
    for (const c of B.cos) { if (c.dead) { if (c.res) (c.res || []).forEach(p => { if (p.st === 'run') p.st = 'stop'; }); continue; } if (c.res) MM.resSync(c); if (ms[c.id] === undefined || c.m === ms[c.id]) continue; if (c.lab || c.pats || c.tk || c.res) coMonth(G, c, out); }
    if (M.day >= P.startDay && W.tmon !== mo) { W.tmon = mo; worldMonth(G, mo, out); }
    if (out.length) { res.out.push(...out); P.alerts = P.alerts.concat(out.map(e => ({ d: M.day, t: e.t, m: e.m, bid: e.bid || null }))).slice(-40); if (out.some(e => e.pause)) res.pause = true; }
    return res;
  };
})(typeof window !== 'undefined' ? window : globalThis);
