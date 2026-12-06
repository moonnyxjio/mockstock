/* MARKET MASTERS — THE HUMAN FACTOR H1: 공통 인물 등록소 (공통 person ID · 인생 데이터 · 관계 지표 · 기억)
   한 사람은 직업이 바뀌어도 같은 사람이다. 라이벌 · 인재(임원 · 연구원 · 교수 · 졸업생) · 비서실 직원 · 패밀리오피스 운용 책임자를 하나의 인물 체계로 묶는다.
   원칙
   - 읽기만 한다: 다른 엔진(인재 js/talent.js · 대학 js/academy*.js · 비서실 js/office.js · 패밀리오피스 js/family.js · 라이벌 js/engine.js·world.js)의 상태를 읽어 등록소(P.hf)에 기록한다.
     그 엔진들의 데이터 · 난수 · 장부는 건드리지 않는다. 시장 난수(M.rs)를 쓰지 않고 시드 · ID 해시만 쓴다.
   - 재산은 복사하지 않는다: 인물의 재산 · 소득은 원래 장부를 가리키는 "참조"다(MM.hfWealth가 그때그때 읽는다). 같은 돈을 두 번 세지 않는다(MM.hfAudit).
   - 사람을 지우지 않는다: 원래 엔진이 명단에서 지운 사람(오래된 인재 · 퇴사한 직원 · 물러난 책임자)도 등록소에 남는다. 플레이어와 인연이 없던 사람만 5년 뒤 요약본(stub)으로 줄인다.
   - 대화 엔진(js/talk.js)은 고치지 않는다: 등록 함수(MM.cxKeyType · MM.cxDeclare · MM.cxEmit · MM.cxRekey)만 부른다 — docs/CX_INTEGRATION.md.
     · 살아 있는 원래 키(rv: · of: · fo: · tl:)는 그 엔진들이 계속 쓰므로 그대로 둔다. 등록소가 키 ↔ 인물 ID를 양쪽으로 찾아 준다.
     · 원래 키가 죽으면(퇴사 · 해임 · 명단에서 사라짐) 그 키의 관계 · 기억 · 대화 기록을 MM.cxRekey로 'person:<ID>'에 옮긴다 — 기억이 직업과 함께 사라지지 않는다.
   상태: P.hf (옛 저장에는 없고 처음 맞출 때 만든다 — 그때 지난 책임자 · 떠난 직원 · 도감에 남은 사람을 되살려 등록한다).
   설명: docs/human-factor-h1.md · 콘텐츠 계약: docs/HF_CONTENT_CONTRACT.md */
(function (root) {
  'use strict';
  const MM = root.MM; if (!MM || !MM.advance) return;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), rnd = Math.round, YEAR = 252, MON = 21;
  const h32 = (...xs) => { let h = 2166136261; for (const x of xs) { const s = String(x); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h = Math.imul(h ^ 0x9e3779b9, 2246822519); } return h >>> 0; };
  const u01 = (...xs) => h32(...xs) / 4294967296;
  const T = () => MM.HF_TXT, r2 = v => +(+v).toFixed(2);
  MM.HF_VER = 2;   // 2: 확장 성격(px) · 개인 장부(js/people-econ.js)
  /* 다른 HUMAN FACTOR 파일이 등록소의 흐름에 끼어드는 자리 — 달마다 · 상태가 바뀔 때 · 사람이 처음 등록될 때 · 감사 · 프로필 */
  const HOOK = (MM.hfHook = { monthly: [], state: [], born: [], audit: [], view: [] });
  const run = (k, ...a) => { for (const f of HOOK[k]) f(...a); };
  MM.HF_DIMS = ['like', 'close', 'trust', 'resp', 'love', 'riv', 'envy', 'stake', 'val', 'conf'];
  const CAR_MAX = 40, MEM_MAX = 60, EV_MAX = 200, STUB_AFTER = YEAR * 5;

  /* ═════════ 0. 상태 ═════════ */
  const fresh = () => ({ v: MM.HF_VER, seq: 0, eseq: 0, d: -1, d0: -1, p: {}, ix: {}, ties: {}, ev: [], pend: [], mig: null });
  function st(P) { return P.hf || (P.hf = fresh()); }
  MM.hfState = st;

  /* ═════════ 1. 다른 엔진 읽기 (만들지 않고 있는 것만) ═════════ */
  const talList = P => (P.world && P.world.tal ? P.world.tal.list : []);
  const cosOf = P => (P.biz && P.biz.cos ? P.biz.cos : []);
  const coById = (P, id) => cosOf(P).find(c => c.id === id);
  const acOf = P => P.ac || null;
  /* 인재 엔진의 같은 사람은 세 곳 중 하나에 있다: 인재 시장 · 내 대학 교수 명단 · 경쟁 대학으로 떠난 교수 명단 */
  function talWhere(P, id) {
    const t = talList(P).find(x => x.id === id); if (t) return { t, w: 'list' };
    const A = acOf(P); if (A && A.profs) { const p = A.profs.find(x => x.id === id); if (p) return { t: p, w: 'prof' }; }
    if (A && A.away) { const a = A.away.find(x => x.t && x.t.id === id); if (a) return { t: a.t, w: 'away', uni: a.uni, d: a.d }; }
    return null;
  }
  MM.hfTalent = (G, id) => { const r = talWhere(G.P, +id); return r ? r.t : null; };
  const staffOf = P => (P.office && P.office.staff ? P.office.staff : []);
  const foOf = P => (P.fo && P.fo.on !== false ? P.fo : null);
  const rivalOf = (G, k) => G.M.rivals.find(r => r.k === k);
  const coVal = (G, c, sh) => (c.listed ? sh * c.listed.last : c.shares > 0 && MM.bizValue ? (sh / c.shares) * MM.bizValue(G.P, G.M, c) : 0);

  /* ═════════ 2. 인물 만들기 · 키 ═════════ */
  const keyParts = key => { const i = key.indexOf(':'); return [key.slice(0, i), key.slice(i + 1)]; };
  function link(H, p, key) { const [k, v] = keyParts(key); p.ref[k] = v; if (!p.keys.includes(key)) p.keys.push(key); H.ix[key] = p.id; }
  function make(G, H, o) {
    const id = o.id || 'h' + (++H.seq), d = G.M.day;
    const p = { id, name: o.name, born: (o.at != null ? o.at : d) - rnd((o.age != null ? o.age : 30) * YEAR), d0: d, src: o.src, ref: {}, keys: [], st: 'active', role: 'none', aff: null, sig: '', car: [], pers: null, val: null, likes: null, habit: null, goal: null, snap: null, mem: [], me: {} };
    H.p[id] = p; if (o.key) link(H, p, o.key); return p;
  }
  const ageOf = (G, p) => Math.floor((G.M.day - p.born) / YEAR);
  /* 원래 엔진의 나이와 어긋나면 그쪽에 맞춘다(그 엔진이 정본) — 원래 기록이 사라진 뒤에는 태어난 날로 계속 센다 */
  function ageSync(G, p, a) { if (a == null || !isFinite(a)) return; a = Math.floor(a); if (ageOf(G, p) !== a) p.born = G.M.day - a * YEAR; }
  const byKey = (H, key) => { if (!key) return null; if (key === 'me') return H.p.me || null; if (key.startsWith('person:')) return H.p[key.slice(7)] || null; const id = H.ix[key]; return id ? H.p[id] || null : null; };
  /* 지금 이 사람과 대화할 때 쓰는 키: 원래 엔진의 키가 살아 있으면 그것, 없으면 person:<ID> */
  function cxKey(p) { for (const k of ['rv', 'of', 'fo', 'tl']) if (p.ref[k] != null) return k + ':' + p.ref[k]; return p.id === 'me' ? null : 'person:' + p.id; }

  /* ═════════ 3. 성격 · 가치관 · 취향 · 습관 ═════════ 한 번 정하면 바뀌지 않는다(시드와 첫 키의 해시). 원래 엔진에 성격 자료가 있으면 그것을 쓴다 */
  const RIVAL_PERS = {   /* 라이벌: 투자 규칙(js/engine.js)과 창업 성향(MM.VENTURE)에서 옮긴 값. 취향 · 습관은 공식 원고(CAPITALISM & IDIOTS)가 정본이라 여기서 만들지 않는다 */
    value: { amb: 0.45, indep: 0.7, comp: 0.5, risk: 0.2, loyal: 0.75, money: 0.5, social: 0.35 }, growth: { amb: 0.95, indep: 0.85, comp: 0.8, risk: 0.85, loyal: 0.4, money: 0.6, social: 0.75 },
    momo: { amb: 0.7, indep: 0.6, comp: 0.95, risk: 0.9, loyal: 0.35, money: 0.8, social: 0.55 }, income: { amb: 0.35, indep: 0.5, comp: 0.3, risk: 0.15, loyal: 0.9, money: 0.45, social: 0.7 },
    macro: { amb: 0.6, indep: 0.65, comp: 0.55, risk: 0.5, loyal: 0.55, money: 0.5, social: 0.45 }, cmdty: { amb: 0.35, indep: 0.6, comp: 0.3, risk: 0.6, loyal: 0.7, money: 0.25, social: 0.6 },
    risk: { amb: 0.4, indep: 0.55, comp: 0.4, risk: 0.1, loyal: 0.7, money: 0.4, social: 0.5 }, contra: { amb: 0.65, indep: 0.95, comp: 0.7, risk: 0.7, loyal: 0.45, money: 0.55, social: 0.25 }
  };
  MM.HF_CANON = MM.HF_CANON || {};   /* 공식 원고가 정한 인물 설정을 넣는 자리: MM.HF_CANON['rv:momo'] = { val: [...], likes: [...], habit: '...' } — 지금은 비어 있다 */
  const GOAL_OF = ps => [['wealth', ps.money], ['mastery', (1 - ps.social + ps.indep) / 2], ['founder', ps.indep * 0.6 + ps.amb * 0.4], ['stability', ps.loyal], ['fame', ps.amb]].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0][0];
  function character(G, p, s) {
    if (p.pers) return; const k0 = p.keys[0] || p.id, u = k => u01(G.M.seed, 'hf', k0, k), ps = {};
    if (s && s.pers) Object.assign(ps, { amb: s.pers.amb, indep: s.pers.indep, risk: s.pers.risk, loyal: s.pers.loyal, money: s.pers.money, comp: r2(clamp(0.5 * s.pers.amb + 0.5 * u('comp'), 0, 1)), social: r2(clamp(0.6 * u('social') + 0.4 * (1 - (s.pers.auto != null ? s.pers.auto : 0.5)), 0, 1)) });
    else if (p.ref.rv && RIVAL_PERS[p.ref.rv]) Object.assign(ps, RIVAL_PERS[p.ref.rv]);
    else { for (const k of ['amb', 'indep', 'comp', 'risk', 'loyal', 'money', 'social']) ps[k] = r2(u(k)); if (s && s.temper) ps.risk = r2(clamp({ cautious: 0.2, neutral: 0.5, bold: 0.8 }[s.temper] + 0.2 * (u('risk') - 0.5), 0, 1)); if (s && s.persona === 'aggressive') ps.comp = r2(Math.max(ps.comp, 0.75)); if (s && s.persona === 'showoff') ps.social = r2(Math.max(ps.social, 0.7)); }
    p.pers = ps; p.goal = (s && s.goal) || GOAL_OF(ps); extend(G, p);
    const canon = MM.HF_CANON[k0]; if (canon) { p.val = canon.val ? canon.val.slice() : null; p.likes = canon.likes ? canon.likes.slice() : null; p.habit = canon.habit || null; return; }
    if (p.ref.rv || p.id === 'me') return;   // 라이벌(공식 원고의 인물)과 플레이어는 취향 · 습관을 만들지 않는다
    const VW = { achieve: ps.amb, wealth: ps.money, freedom: ps.indep, family: 0.5 * ps.loyal + 0.5 * ps.social, honor: 0.5 * ps.amb + 0.5 * ps.loyal, knowledge: 1 - ps.money, stability: 1 - ps.risk, fun: 0.5 * ps.social + 0.5 * ps.risk, duty: ps.loyal, craft: 1 - ps.social };
    p.val = Object.keys(VW).map(k => [k, VW[k] + 0.35 * u('v' + k)]).sort((a, b) => b[1] - a[1]).slice(0, 2).map(x => x[0]);
    const LK = Object.keys(T().likes), HB = Object.keys(T().habit), pick = []; for (let i = 0; pick.length < 3 && i < 12; i++) { const k = LK[h32(G.M.seed, 'hf', k0, 'lk', i) % LK.length]; if (!pick.includes(k)) pick.push(k); }
    p.likes = pick; p.habit = HB[h32(G.M.seed, 'hf', k0, 'hb') % HB.length];
  }
  /* 확장 성격(명세 THE HUMAN NETWORK 2장) — 자존심 · 인정 욕구 · 질투 성향 · 충동성 · 인내심 · 절제력 · 유머 · 책임감 · 관대함 · 과시욕 + 스트레스 대응 · 실패 극복.
     기본 7축에서 이어지되 사람마다 다르다(시드와 첫 키의 해시). 라이벌은 기존 인물 설정(MM.PERSONA)과 GPT 캐릭터 제안(docs/specs/human-network-gpt-notes.md)에 맞춘 표 */
  const RIVAL_PX = {
    value: { pride: 0.9, recog: 0.4, envy: 0.55, impulse: 0.1, patience: 0.95, thrift: 0.9, humor: 0.3, duty: 0.8, gener: 0.35, show: 0.1, resil: 0.8, cope: 'plan' }, growth: { pride: 0.8, recog: 0.95, envy: 0.85, impulse: 0.65, patience: 0.3, thrift: 0.35, humor: 0.5, duty: 0.5, gener: 0.45, show: 0.7, resil: 0.7, cope: 'work' },
    momo: { pride: 0.7, recog: 0.8, envy: 0.6, impulse: 0.95, patience: 0.1, thrift: 0.1, humor: 0.7, duty: 0.3, gener: 0.75, show: 0.95, resil: 0.6, cope: 'joke' }, income: { pride: 0.4, recog: 0.3, envy: 0.15, impulse: 0.15, patience: 0.85, thrift: 0.8, humor: 0.5, duty: 0.9, gener: 0.7, show: 0.15, resil: 0.75, cope: 'talk' },
    macro: { pride: 0.65, recog: 0.6, envy: 0.35, impulse: 0.35, patience: 0.6, thrift: 0.55, humor: 0.6, duty: 0.6, gener: 0.5, show: 0.3, resil: 0.6, cope: 'plan' }, cmdty: { pride: 0.3, recog: 0.15, envy: 0.1, impulse: 0.4, patience: 0.7, thrift: 0.6, humor: 0.65, duty: 0.6, gener: 0.7, show: 0.1, resil: 0.7, cope: 'hobby' },
    risk: { pride: 0.6, recog: 0.3, envy: 0.2, impulse: 0.05, patience: 0.9, thrift: 0.85, humor: 0.25, duty: 0.9, gener: 0.4, show: 0.1, resil: 0.8, cope: 'plan' }, contra: { pride: 0.6, recog: 0.5, envy: 0.3, impulse: 0.7, patience: 0.5, thrift: 0.4, humor: 0.95, duty: 0.45, gener: 0.65, show: 0.4, resil: 0.85, cope: 'joke' }
  };
  /* 라이벌의 가치관 · 취향: GPT 캐릭터 제안에 글로 적힌 것만(공식 원고가 더 정하면 MM.HF_CANON을 덮어쓴다) */
  const RIVAL_CANON = { 'rv:value': { val: ['honor', 'craft'] }, 'rv:growth': { val: ['achieve', 'honor'] }, 'rv:momo': { val: ['fun', 'wealth'] }, 'rv:income': { val: ['family', 'stability'] }, 'rv:macro': { val: ['knowledge', 'achieve'] }, 'rv:cmdty': { val: ['fun', 'freedom'], likes: ['fishing'] }, 'rv:risk': { val: ['stability', 'duty'] }, 'rv:contra': { val: ['freedom', 'fun'] } };
  for (const k in RIVAL_CANON) if (!MM.HF_CANON[k]) MM.HF_CANON[k] = RIVAL_CANON[k];
  const COPE = ['work', 'hide', 'talk', 'joke', 'blame', 'plan', 'hobby'];
  function extend(G, p) {
    if (p.px || !p.pers) return p.px || null; const k0 = p.keys[0] || p.id, u = k => u01(G.M.seed, 'hfx', k0, k), ps = p.pers, c1 = v => r2(clamp(v, 0, 1)), set = v => { Object.defineProperty(p, 'px', { value: v, enumerable: false, configurable: true, writable: true }); return v; };   // 저장하지 않는다 — 시드와 키에서 언제나 같은 값이 나온다
    if (p.ref.rv && RIVAL_PX[p.ref.rv]) return set(Object.assign({}, RIVAL_PX[p.ref.rv]));
    const impulse = c1(0.45 * ps.risk + 0.55 * u('imp')), recog = c1(0.4 * ps.amb + 0.2 * ps.social + 0.4 * u('rec')), patience = c1(0.6 * (1 - impulse) + 0.4 * u('pat'));
    return set({ pride: c1(0.5 * ps.amb + 0.5 * u('pri')), recog, envy: c1(0.5 * ps.comp + 0.5 * u('env')), impulse, patience, thrift: c1(0.5 * (1 - impulse) + 0.5 * u('thr')), humor: r2(u('hum')), duty: c1(0.5 * ps.loyal + 0.5 * u('dut')), gener: c1(0.4 * (1 - ps.money) + 0.6 * u('gen')),
      show: c1(0.35 * ps.money + 0.25 * recog + 0.4 * u('sho')), resil: c1(0.4 * patience + 0.3 * ps.amb + 0.3 * u('res')), cope: COPE[h32(G.M.seed, 'hfx', k0, 'cope') % COPE.length] });
  }
  /* 공개: 성격 조회 — 다른 세션(대화 반응 강도 · 직원 행동)이 읽는다. 키(rv: · of: · fo: · tl: · person:)나 인물 ID. 0~1 값과 cope(스트레스 대응) */
  MM.hfTraits = function (G, k) { const H = sync(G), p = H.p[k] || byKey(H, k); if (!p || !p.pers) return null; extend(G, p); return Object.assign({ goal: p.goal, val: p.val ? p.val.slice() : null }, p.pers, p.px); };

  /* 가치관 일치도 0~1 — 두 사람의 성격 거리에서 계산(저장하지 않는다) */
  function compat(a, b) { if (!a.pers || !b.pers) return 0.5; let s = 0, n = 0; for (const k of ['amb', 'indep', 'risk', 'loyal', 'money', 'social']) { s += Math.abs(a.pers[k] - b.pers[k]); n++; } const shared = a.val && b.val ? a.val.filter(v => b.val.includes(v)).length : 0; return r2(clamp(1 - s / n * 1.4 + 0.12 * shared, 0, 1)); }
  MM.hfCompat = (G, a, b) => { const H = st(G.P), x = H.p[a], y = H.p[b]; return x && y ? compat(x, y) : null; };

  /* ═════════ 4. 기록 — 연대기 · 기억 · 사건 ═════════ */
  function career(G, p, k, n, title, x, d) { p.car.push({ d: d != null ? d : G.M.day, k, n: n || '', t: title || '', x: x || '' }); if (p.car.length > CAR_MAX) p.car.splice(1, 1); }   // 첫 기록은 남긴다
  function remember(G, p, k, o, d) { p.mem.push(Object.assign({ d: d != null ? d : G.M.day, k }, o || {})); if (p.mem.length > MEM_MAX) p.mem.splice(1, 1); }
  /* 공개: 다른 엔진이 실제로 일어난 일을 인물의 기억으로 남긴다. k는 자유 문자열, o는 { n, t, x, y, o(상대 인물 ID) } */
  MM.hfRemember = function (G, pid, k, o) { const p = st(G.P).p[pid]; if (!p || !k) return { ok: false, msg: '없는 인물' }; remember(G, p, String(k), o); return { ok: true }; };
  MM.hfMemory = (G, pid) => { const p = st(G.P).p[pid]; return p ? p.mem.slice() : []; };

  /* 사건: 실제로 일어난 인물의 변화. 등록소 기록(H.ev)에 남기고, 받을 대화 원고가 있을 때만 대화 엔진으로 보낸다 */
  const EVENTS = {
    hf_joined_me: { vars: ['org', 'title'], desc: '그 사람이 내 조직(회사 임원 · 비서실 · 패밀리오피스 · 내 대학 교수)에 들어옴' },
    hf_left_me: { vars: ['org', 'title', 'yrs', 'why'], desc: '그 사람이 내 조직을 떠남 (yrs = 함께한 햇수, why = 원래 엔진이 남긴 사유 — 없을 수 있음)' },
    hf_ex_to_rival: { vars: ['org', 'title', 'rival'], desc: '내 조직에 있던 사람이 라이벌의 회사 임원이 됨 (rival = 그 회사 주인 이름)' },
    hf_ex_founded: { vars: ['lab'], desc: '내 조직에 있던 사람 · 내 대학 졸업생이 독립 창업함 (지금은 인재 엔진의 「○○랩」)' },
    hf_alum_joined: { vars: ['org', 'title', 'univ', 'mine'], desc: '내 대학 졸업생이 회사 임원 · 연구원으로 취업함 (내 회사면 mine = 1)' },
    hf_tenure: { vars: ['org', 'yrs'], desc: '내 조직에서 함께한 지 1 · 3 · 5 · 10 · 15 · 20 · 25 · 30년 되는 날' },
    hf_retired: { vars: ['org'], desc: '나와 인연이 있는 사람이 은퇴함' }
  };
  MM.HF_EVENTS = EVENTS;
  if (MM.cxDeclare) for (const k in EVENTS) MM.cxDeclare(k, { bound: 'event', vars: EVENTS[k].vars, desc: 'HUMAN FACTOR — ' + EVENTS[k].desc });
  const hasScript = on => { try { return !!(MM.cxDefs && MM.cxDefs().list.some(df => df.on === on)); } catch (e) { return false; } };
  function emit(G, H, on, p, vars, imp, inst) {
    const e = { id: ++H.eseq, d: G.M.day, k: on, p: p.id, v: vars || {} }; H.ev.push(e); if (H.ev.length > EV_MAX) H.ev.shift();
    const key = cxKey(p); if (!key || !MM.cxEmit || !hasScript(on)) return e;   // 받을 원고가 없으면 대화 엔진에 흔적을 남기지 않는다
    const v = {}; for (const k in vars) if (vars[k] != null && vars[k] !== '') v[k] = vars[k];
    try { const r = MM.cxEmit(G, on, { bind: { key, name: p.name, src: 'hf', role: p.role }, vars: v, imp: imp == null ? 1 : imp, inst: inst || on + ':' + p.id + ':' + G.M.day }); e.cx = r && r.ok ? 1 : 0; } catch (err) { e.cx = 0; }
    return e;
  }
  MM.hfEvents = (G, since) => st(G.P).ev.filter(e => e.id > (since || 0));

  /* ═════════ 5. 관계 ═════════ 사람과 사람 사이. 종류(고용 · 동료 · 스승 · 경쟁 · 모교 · 지인)는 겹칠 수 있고, 지표 열 가지는 방향이 있다(ab = a가 b에게, ba = b가 a에게) */
  const tk = (a, b) => (a < b ? a + '|' + b : b + '|' + a);
  function tieOf(G, H, a, b) { const k = tk(a, b); return H.ties[k] || (H.ties[k] = { a: a < b ? a : b, b: a < b ? b : a, d: G.M.day, t: {}, ab: {}, ba: {} }); }
  const dimsOf = (e, from) => (from === e.a ? e.ab : e.ba);
  function bump(e, from, dl) { const D = dimsOf(e, from); for (const k in dl) { if (!MM.HF_DIMS.includes(k)) continue; const lo = k === 'like' || k === 'stake' ? -100 : 0, v = clamp((D[k] || 0) + dl[k], lo, 100); if (v) D[k] = r2(v); else delete D[k]; } }
  function tieStart(G, H, a, b, type, o) { const e = tieOf(G, H, a, b), x = e.t[type]; if (x && !x.e) { if (o && o.n) x.n = o.n; return e; } e.t[type] = Object.assign({ d: G.M.day }, o || {}); return e; }
  function tieEnd(G, H, a, b, type) { const e = H.ties[tk(a, b)], x = e && e.t[type]; if (x && !x.e) x.e = G.M.day; }
  /* 공개: 관계 종류를 시작 · 끝내고, 지표를 바꾼다. 다른 엔진(친목 · 연애 · 가족)이 같은 저장을 쓴다 */
  MM.hfTie = function (G, a, b, type, o) { const H = st(G.P); if (!H.p[a] || !H.p[b] || a === b) return { ok: false, msg: '없는 인물' }; if (o && o.end) { tieEnd(G, H, a, b, type); return { ok: true }; } tieStart(G, H, a, b, type, o); return { ok: true }; };
  MM.hfRelAdd = function (G, from, to, dl, why) { const H = st(G.P); if (!H.p[from] || !H.p[to] || from === to) return { ok: false, msg: '없는 인물' }; const e = tieOf(G, H, from, to); if (!Object.keys(e.t).length) e.t.acq = { d: G.M.day }; bump(e, from, dl || {});
    if (why) { (e.mem = e.mem || []).push({ d: G.M.day, f: from, x: String(why).slice(0, 80) }); if (e.mem.length > 12) e.mem.shift(); } return { ok: true }; };
  /* a가 b를 어떻게 여기는가. 상대가 플레이어면 대화 엔진이 쌓은 관계(친밀 · 신뢰 · 존경 · 경쟁심 · 불만)를 더한다 — 그 값은 대화 엔진에만 저장돼 있다 */
  const CX_MAP = { aff: 'close', trust: 'trust', resp: 'resp', riv: 'riv', grudge: 'conf' };
  MM.hfRel = function (G, from, to) {
    const H = st(G.P), a = H.p[from], b = H.p[to]; if (!a || !b) return null; const e = H.ties[tk(from, to)], out = {}; for (const k of MM.HF_DIMS) out[k] = e ? dimsOf(e, from)[k] || 0 : 0;
    out.val = rnd(compat(a, b) * 100);
    if (to === 'me' && G.P.dlg && G.P.dlg.x && MM.cxRel) { const key = cxKey(a), r = key && G.P.dlg.x.rel[key]; if (r) { for (const k in CX_MAP) out[CX_MAP[k]] = clamp(out[CX_MAP[k]] + (r[k] || 0), k === 'aff' ? -100 : 0, 100); out.love = clamp(out.love + (r.n || 0) * 0.6 - (r.grudge || 0) * 0.5, 0, 100); } }   // 애착: 함께한 세월(등록소) + 나눈 대화(대화 엔진)
    return { dims: out, types: e ? Object.keys(e.t).map(k => Object.assign({ k }, e.t[k])) : [], mem: e && e.mem ? e.mem.slice() : [] };
  };
  MM.hfTies = function (G, pid) { const H = st(G.P), out = []; for (const k in H.ties) { const e = H.ties[k]; if (e.a !== pid && e.b !== pid) continue; const o = e.a === pid ? e.b : e.a, p = H.p[o]; if (!p) continue; out.push({ id: o, name: p.name, types: Object.keys(e.t).map(x => Object.assign({ k: x }, e.t[x])), live: Object.values(e.t).some(x => !x.e), d: e.d }); } return out.sort((x, y) => y.live - x.live || x.d - y.d); };

  /* ═════════ 6. 상태 바꾸기 — 원래 엔진에서 읽은 "지금"을 등록소의 "지난 것"과 비교한다 ═════════ */
  const orgId = a => (a ? a.t + ':' + (a.id != null ? a.id : a.n) : '');
  const sigOf = s => s.role + '|' + orgId(s.aff) + '|' + (s.aff ? (s.aff.title || '') + '|' + (s.aff.mine ? 1 : 0) : '') + '|' + s.st;
  const yrsOf = (G, d) => Math.max(0, Math.floor((G.M.day - d) / YEAR));
  function setState(G, H, p, s, first, init) {   /* first: 이 사람의 첫 기록 · init: 등록소를 처음 만드는 중(지난 일이라 사건을 보내지 않는다) */
    const sig = sigOf(s); if (p.sig === sig) { if (p.aff && s.aff && s.aff.pay != null) p.aff.pay = s.aff.pay; return false; }
    const a0 = p.aff, a1 = s.aff, same = a0 && a1 && orgId(a0) === orgId(a1), TX = T(), at = a1 && !same && a1.d != null ? a1.d : G.M.day;   // 들어온 날은 원래 엔진의 기록을 따른다
    if (first) { career(G, p, 'first', a1 ? a1.n : '', a1 ? a1.title : TX.role[s.role], '', a1 ? at : undefined); }
    else {
      if (a0 && !same) career(G, p, s.st === 'retired' ? 'retire' : 'leave', a0.n, a0.title, s.why || '');
      if (a1 && !same) career(G, p, s.role === 'founder' || (a1.own && p.ref.rv === a1.own) ? 'found' : 'join', a1.n, a1.title, '', at);
      else if (same && (a0.title || '') !== (a1.title || '')) career(G, p, 'title', a1.n, a1.title);
      else if (same && !!a0.mine !== !!a1.mine) career(G, p, 'owner', a1.n, '', a1.mine ? TX.owner.mine : TX.owner.other);
      if (!a0 && !a1 && s.st !== p.st) { if (s.st === 'retired') career(G, p, 'retire', '', '', s.why || ''); else if (s.st === 'left') career(G, p, 'out', '', '', s.why || ''); }
      if (s.st === 'lost' && p.st !== 'lost') career(G, p, 'lost');
    }
    /* 나와의 인연 */
    const was = !!(a0 && a0.mine), is = !!(a1 && a1.mine);
    if (is && !was) { const again = !!p.me.ex; p.me.mine = 1; p.me.since = same ? G.M.day : at; if (!p.me.met || p.me.met > p.me.since) p.me.met = p.me.since; p.me.ten = 0; remember(G, p, again ? 'rejoin_me' : 'join_me', { n: a1.n, t: a1.title, o: 'me' }, p.me.since);
      if (!init) emit(G, H, 'hf_joined_me', p, { org: a1.n, title: a1.title }, 0); }
    if (was && !is) { const y = p.me.since != null ? yrsOf(G, p.me.since) : null; delete p.me.mine; p.me.ex = 1; p.me.left = G.M.day; remember(G, p, 'left_me', { n: a0.n, t: a0.title, x: s.why || '', y, o: 'me' });
      if (!init) emit(G, H, 'hf_left_me', p, { org: a0.n, title: a0.title, yrs: y, why: s.why || null }, 1); }
    if (!init) {
      if (a1 && !same && a1.t === 'co' && !a1.mine && p.me.ex && a1.own && H.ix['rv:' + a1.own]) { const rv = H.p[H.ix['rv:' + a1.own]]; remember(G, p, 'rival_co', { n: a1.n, t: a1.title, x: rv.name, o: rv.id }); emit(G, H, 'hf_ex_to_rival', p, { org: a1.n, title: a1.title, rival: rv.name }, 2); }
      if (s.role === 'founder' && p.role !== 'founder') { remember(G, p, 'found', { n: a1 ? a1.n : '' }); if (p.me.ex || p.me.alma) emit(G, H, 'hf_ex_founded', p, { lab: a1 ? a1.n : '' }, 2); }
      if (a1 && !same && a1.t === 'co' && p.me.alma) emit(G, H, 'hf_alum_joined', p, { org: a1.n, title: a1.title, univ: p.me.univ || '', mine: a1.mine ? 1 : null }, 1);
      if (s.st === 'retired' && p.st !== 'retired') { remember(G, p, 'retire', {}); if (p.me.ex || p.me.mine || p.me.alma) emit(G, H, 'hf_retired', p, { org: a0 ? a0.n : '' }, 1); }
    }
    /* 고용 관계: 조직의 주인(나 · 라이벌)과 그 사람 */
    const boss = a => (a ? (a.mine ? 'me' : a.t === 'co' && a.own && H.ix['rv:' + a.own] ? H.ix['rv:' + a.own] : null) : null), b0 = boss(a0), b1 = boss(a1);
    if (b0 && b0 !== b1 && b0 !== p.id) tieEnd(G, H, b0, p.id, 'boss');
    if (b1 && b1 !== p.id && (b0 !== b1 || first)) { const e = tieStart(G, H, b1, p.id, 'boss', { n: a1.n, from: b1 }); if (!e.seed) { e.seed = 1; bump(e, p.id, { resp: 8, trust: 8 }); bump(e, b1, { trust: 5 }); } }
    const prev = { role: p.role, st: p.st, aff: a0 };
    p.role = s.role; p.st = s.st; p.sig = sig;
    p.aff = a1 ? Object.assign({}, a1, { d: same && a0.d != null ? a0.d : at }) : null;
    run('state', G, H, p, prev, s, !!init);
    return true;
  }

  /* ═════════ 7. 원래 엔진별 읽기 ═════════ */
  const roleKo = r => (MM.BIZ_ROLES && MM.BIZ_ROLES[r] ? MM.BIZ_ROLES[r].ko : /^RS\d$/.test(r) || r === 'RES' ? '연구원' : r);
  const lastHist = (t, d) => { const h = t.hist && t.hist[t.hist.length - 1]; return h && h.d >= d - 1 ? h.x : ''; };
  function talState(G, t, w) {
    const P = G.P, A = acOf(P);
    if (w.w === 'prof') return { role: 'prof', st: 'active', aff: { t: 'univ', id: 'my', n: A.name || '내 대학', title: T().role.prof, mine: 1, d: t.prof ? t.prof.d : undefined, pay: t.prof ? t.prof.pay : 0, dep: t.field } };
    if (w.w === 'away') return { role: 'prof', st: 'active', aff: { t: 'runiv', n: w.uni || '다른 대학', title: T().role.prof, d: w.d }, why: lastHist(t, G.M.day) };
    if (t.emp) { const c = coById(P, t.emp.cid); if (c && !c.dead) return { role: 'exec', st: 'active', aff: { t: 'co', id: c.id, n: c.name, title: roleKo(t.emp.role), mine: c.owner === 'me' ? 1 : 0, own: c.owner, d: t.emp.since, pay: t.emp.sal || 0 } }; }
    if (t.gone === '창업') return { role: 'founder', st: 'active', aff: { t: 'lab', n: t.name + '랩', title: T().role.founder }, why: lastHist(t, G.M.day) };
    if (t.gone && t.gone !== '대기') return { role: 'none', st: 'left', aff: null, why: lastHist(t, G.M.day) || t.gone };
    return { role: 'free', st: 'active', aff: null, why: lastHist(t, G.M.day) };
  }
  /* 등록할 만한 인재인가 — 아무와도 인연이 없이 인재 시장을 스쳐 가는 사람은 등록하지 않는다(일반 인구는 집계로 둔다 — 명세 9장) */
  const worth = t => !!(t.emp || t.prof || t.alma || t.known >= 1 || t.fav || (t.works && t.works.length) || t.gone === '창업' || (t.inv && t.inv.length) || t.mentor != null || (MM.talSig && MM.talSig(t)));
  const talSnap = (G, p, t) => { const v = MM.talView ? MM.talView(G, t) : null, b = MM.talBest ? MM.talBest(t) : null, s = { f: t.field, g: v ? v.grade : '', ab: b ? rnd(b.ab) : 0, r: b ? b.role : '', kn: t.known || 0 }; if (t.alma) s.alma = 1; const sg = MM.talSig ? MM.talSig(t) : null; if (sg) s.sig = sg;
    if (p.me.mine || p.me.ex || p.me.alma || p.me.met) Object.assign(s, { st: Object.assign({}, t.st), pot: t.pot, pers: Object.assign({}, t.pers), goal: t.goal });   // 인연이 있는 사람은 원래 기록이 사라져도 다시 살릴 수 있게 능력치까지 남긴다
    return s; };

  function syncTalent(G, H, t, w, seen, first) {
    const key = 'tl:' + t.id; let p = byKey(H, key), isNew = false;
    if (t.self) { const me = H.p.me; if (me && me.ref.tl == null) link(H, me, key); seen[key] = 1; ageSync(G, me, t.age); return; }
    if (!p) { if (!worth(t)) return; p = make(G, H, { name: t.name, age: t.age, src: 'tl', key }); character(G, p, t); isNew = true; }
    seen[key] = 1;
    if (p.ref.tl == null) link(H, p, key);   // 다시 나타난 사람(교수로 돌아옴 등)
    if (t.alma && !p.me.alma) { const A = acOf(G.P), n = (A && A.name) || '내 대학'; p.me.alma = 1; p.me.univ = n; if (!p.me.met) p.me.met = t.d != null ? t.d : G.M.day; remember(G, p, 'alma', { n, o: 'me' }, p.me.met); const e = tieStart(G, H, 'me', p.id, 'alma', { n, from: 'me' }); if (!e.almaSeed) { e.almaSeed = 1; bump(e, p.id, { like: 5 + 2 * ((A && A.schol) || 0), resp: 5 }); } }
    if (t.mentor != null && !p.me.mt) { p.me.mt = 1; const m = byKey(H, 'tl:' + t.mentor); if (m) { remember(G, p, 'mentor', { n: m.name, o: m.id }); const e = tieStart(G, H, m.id, p.id, 'mentor', { from: m.id }); if (!e.mtSeed) { e.mtSeed = 1; bump(e, p.id, { resp: 20, like: 10 }); bump(e, m.id, { like: 10 }); } } }
    setState(G, H, p, talState(G, t, w), isNew, first);
    if (first && isNew && !p.me.mine) {   // 등록소가 생기기 전에 내 회사에 있었던 사람: 인재 엔진의 마지막 소속 · 도감 기록에서 읽는다
      const lc = t.last ? coById(G.P, t.last.cid) : null, T0 = G.P.world && G.P.world.tal, dx = T0 && T0.dex ? T0.dex.p[t.id] : null;
      if ((lc && lc.owner === 'me') || (dx && dx.mine)) { p.me.ex = 1; if (!p.me.met) p.me.met = dx && dx.d != null ? dx.d : t.d; remember(G, p, 'left_me', { n: lc ? lc.name : (dx && dx.co) || '', t: t.last ? roleKo(t.last.role) : '', x: '', o: 'me' }, t.d); }
    }
    let fresh = isNew; if (t.known >= 1 && !p.me.met) { p.me.met = G.M.day; remember(G, p, 'met', { o: 'me' }); fresh = true; }
    if (fresh || !p.snap || (!p.snap.st && (p.me.mine || p.me.alma))) p.snap = talSnap(G, p, t);   // 인연이 생긴 날 바로 능력 기록을 남긴다(그 뒤로는 달마다)
    ageSync(G, p, t.age);
  }
  function syncStaff(G, H, s, seen, first) {
    const key = 'of:' + s.id; let p = byKey(H, key), isNew = false;
    if (!p) { p = make(G, H, { name: s.name, age: s.age, src: 'of', key }); character(G, p, {}); isNew = true; }
    seen[key] = 1; const TX = T(), title = MM.OF_TXT && MM.OF_TXT.roles[s.role] ? MM.OF_TXT.roles[s.role].ko : s.role;
    setState(G, H, p, { role: 'staff', st: 'active', aff: { t: 'office', id: 'my', n: TX.org.office, title, mine: 1, d: s.d, pay: s.pay || 0 } }, isNew, first);
    p.snap = { sk: s.sk, pot: s.pot, trait: s.trait || null, r: s.role }; ageSync(G, p, s.age);
  }
  function syncFo(G, H, m, seen, first) {
    const key = 'fo:' + m.key; let p = byKey(H, key), isNew = false;
    if (!p) { p = make(G, H, { name: m.name, age: m.age, src: 'fo', key }); character(G, p, { temper: m.temper, persona: m.persona }); isNew = true; }
    seen[key] = 1; const TX = T();
    setState(G, H, p, { role: 'cio', st: 'active', aff: { t: 'fo', id: 'my', n: TX.org.fo, title: TX.role.cio, mine: 1, d: m.d, pay: m.pay || 0 } }, isNew, first);
    p.snap = { sk: m.sk, g: m.grade || '', style: m.style, temper: m.temper, persona: m.persona || null, trait: m.trait || null, yrs: m.yrs }; ageSync(G, p, m.age);
  }
  function syncRival(G, H, r, seen, first) {
    const key = 'rv:' + r.k; let p = byKey(H, key), isNew = false; const PS = (MM.PERSONA || {})[r.k] || {};
    if (!p) { p = make(G, H, { name: r.ko, age: PS.age || 40, src: 'rv', key, at: G.P.startDay != null ? G.P.startDay : G.M.day }); character(G, p, null); p.me.met = p.d0; isNew = true; }
    seen[key] = 1; const live = cosOf(G.P).filter(c => c.owner === r.k && !c.dead), c = live[live.length - 1];
    setState(G, H, p, { role: 'rival', st: 'active', aff: c ? { t: 'co', id: c.id, n: c.name, title: T().role.founder, own: r.k, d: c.d0 } : null }, isNew, first);
    if (!p.snap) p.snap = { style: r.style, title: PS.title || '' };
  }

  /* 원래 기록이 사라진 사람: 등록소가 이어받는다. 왜 떠났는지는 원래 엔진이 남긴 기록에서 읽는다 */
  function detach(G, H, key, first) {
    const p = byKey(H, key); if (!p) return; const [k, v] = keyParts(key), P = G.P; if (p.ref[k] !== v) return; delete p.ref[k];
    let why = '', st2 = 'active';   // 비서실 · 패밀리오피스를 떠난 사람은 세상 어딘가에서 계속 산다(은퇴가 아니면) — 그 뒤의 직업은 H2가 만든다
    if (k === 'of') { const e = P.icev && P.icev.list ? P.icev.list.slice().reverse().find(x => x.kind === 'of.depart' && x.who && String(x.who.key) === v) : null; why = e && e.data ? e.data.why || '' : ''; if (/은퇴/.test(why)) st2 = 'retired'; }
    else if (k === 'fo') { const m = P.fo && P.fo.past ? P.fo.past.slice().reverse().find(x => String(x.key) === v) : null; why = m ? m.why || '' : ''; if (/은퇴/.test(why)) st2 = 'retired'; }
    else if (k === 'tl') { if (p.role === 'founder' || (p.role === 'prof' && p.aff && p.aff.t === 'runiv') || p.st === 'left' || p.st === 'retired') { queue(G, H, key, p); return; } st2 = 'lost'; }   // 창업자 · 다른 대학 교수는 하던 일을 계속한다
    setState(G, H, p, { role: 'none', st: st2, aff: null, why }, false, first);
    queue(G, H, key, p);
  }

  /* ═════════ 8. 대화 엔진 연결 ═════════ */
  function hasCx(G, key) { const D = G.P.dlg; if (!D) return false; const x = D.x; if (x && (x.rel[key] || x.tags[key] || x.lastC[key] != null || x.cv.some(c => c.key === key) || x.hist.some(c => c.key === key))) return true; return !!((D.mem && D.mem.some(m => m.who === key)) || (D.inbox && D.inbox.some(i => i.who && i.who.key === key))); }
  function queue(G, H, key, p) { if (!H.pend.some(q => q.from === key)) H.pend.push({ from: key, to: 'person:' + p.id }); flush(G, H); }
  /* 죽은 키의 관계 · 기억 · 대화 기록을 person:<ID>로 옮긴다. 그 키로 열려 있는 대화가 있으면 대화 엔진이 닫을 때까지 기다린다 */
  function flush(G, H) {
    if (!H.pend.length) return; const x = G.P.dlg && G.P.dlg.x, keep = [];
    for (const q of H.pend) {
      if (x && x.cv.some(c => c.key === q.from)) { keep.push(q); continue; }
      if (MM.cxRekey && hasCx(G, q.from)) { const r = MM.cxRekey(G, q.from, q.to); if (r && r.ok) H.rk = (H.rk || 0) + 1; }
    }
    H.pend = keep;
  }
  if (MM.cxKeyType) {
    /* person:<ID> — 원래 엔진의 명단을 떠난 사람. 사망 · 요약본이 아니면 대화할 수 있다(누구에게 언제 말을 걸지는 사건을 보내는 엔진이 정한다) */
    MM.cxKeyType('person', { alive: (G, id) => { const p = st(G.P).p[id]; return !!p && p.st !== 'dead' && !p.stub; } });
    /* tl:<인재 ID> — 기본 등록은 숫자 ID를 문자열과 비교해 늘 "없음"이 됐고 교수(인재 시장 밖 명단)를 못 찾았다. 같은 뜻(그 사람이 인재 엔진에 있다)으로 다시 등록한다 */
    MM.cxKeyType('tl', { alive: (G, id) => !!talWhere(G.P, +id) });
  }

  /* ═════════ 9. 맞추기 ═════════ 하루에 한 번. 같은 날 다시 부르면 아무것도 하지 않는다(force면 다시) */
  const TEN = [1, 3, 5, 10, 15, 20, 25, 30];
  let busy = false;   // 맞추는 도중에 조회 함수가 다시 부르면 그대로 돌려준다
  function sync(G, force) { const H = st(G.P); if (busy || (H.d === G.M.day && !force)) return H; busy = true; try { return sync1(G, H); } finally { busy = false; } }
  function sync1(G, H) {
    const { M, P } = G, d = M.day, first = H.d0 < 0, seen = {}, A = acOf(P);
    if (!H.p.me) { const me = make(G, H, { id: 'me', name: T().me, age: 30, src: 'me', at: P.startDay != null ? P.startDay : d }); me.role = 'player'; me.sig = 'player'; character(G, me, { pers: { amb: 0.5, indep: 0.5, risk: 0.5, loyal: 0.5, money: 0.5, auto: 0.5 } }); career(G, me, 'first', '', T().role.player, '', P.startDay); }
    for (const r of M.rivals) syncRival(G, H, r, seen, first);
    /* 교수를 먼저(스승 관계는 교수가 등록돼 있어야 이어진다) */
    if (A && A.profs) for (const t of A.profs) syncTalent(G, H, t, { w: 'prof' }, seen, first);
    if (A && A.away) for (const a of A.away) if (a.t) syncTalent(G, H, a.t, { w: 'away', uni: a.uni, d: a.d }, seen, first);
    for (const t of talList(P)) syncTalent(G, H, t, { w: 'list' }, seen, first);
    for (const s of staffOf(P)) syncStaff(G, H, s, seen, first);
    const F = foOf(P); if (F && F.mgr) syncFo(G, H, F.mgr, seen, first);
    if (first) migrate(G, H, seen);
    for (const key in H.ix) { const p = H.p[H.ix[key]], [k, v] = keyParts(key); if (p && p.ref[k] === v && !seen[key]) detach(G, H, key, first); }
    flush(G, H);
    /* 근속 기념일 · 라이벌 관계 */
    for (const id in H.p) { const p = H.p[id]; if (p.me.mine && p.me.since != null && p.aff) { const y = yrsOf(G, p.me.since); if (y > (p.me.ten || 0) && TEN.includes(y) && (d - p.me.since) % YEAR === 0) { p.me.ten = y; emit(G, H, 'hf_tenure', p, { org: p.aff.n, yrs: y }, 1, 'hf_tenure:' + p.id + ':' + y); } } }
    if (first || !H.rvTie) { H.rvTie = 1; const ids = ['me'].concat(M.rivals.map(r => H.ix['rv:' + r.k]).filter(Boolean)); for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) { const e = tieStart(G, H, ids[i], ids[j], 'rival', { n: T().org.league, d: P.startDay != null ? P.startDay : d }); if (!e.rvSeed) { e.rvSeed = 1; bump(e, ids[i], { riv: 30 }); bump(e, ids[j], { riv: 30 }); } } }
    if (H.v !== MM.HF_VER) H.v = MM.HF_VER;   // 옛 등록소(1)를 이어받는다 — 확장 성격은 저장하지 않으므로 옮길 것이 없다
    if (first || d - (H.mon || 0) >= MON) { H.mon = d; monthly(G, H); run('monthly', G, H, first); }
    if (first) { H.d0 = d; H.mig = Object.assign({ d, n: 0, past: 0 }, H.mig || {}); H.mig.n = Object.keys(H.p).length; H.mig.rekey = H.rk || 0; }
    H.d = d; return H;
  }
  MM.hfSync = (G, force) => sync(G, force);

  /* 한 달에 한 번: 능력 기록 갱신 · 동료 관계 · 요약본 */
  function monthly(G, H) {
    const P = G.P, d = G.M.day, groups = {};
    for (const id in H.p) { const p = H.p[id]; if (p.ref.tl != null && id !== 'me') { const w = talWhere(P, +p.ref.tl); if (w) p.snap = talSnap(G, p, w.t); }
      if (p.aff && p.st === 'active' && id !== 'me' && (p.aff.t === 'co' || p.aff.t === 'office' || p.aff.t === 'fo' || p.aff.t === 'univ') && (p.ref.tl != null || p.ref.of != null || p.ref.fo != null)) { const g = orgId(p.aff) + (p.aff.t === 'univ' ? ':' + (p.aff.dep || '') : ''); (groups[g] = groups[g] || []).push(p); } }
    const now = {};
    for (const g in groups) { const L = groups[g]; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j], k = tk(a.id, b.id); now[k] = 1; const e = tieStart(G, H, a.id, b.id, 'col', { n: a.aff.n }), c = compat(a, b);
      /* 같이 일한 시간이 관계를 만든다: 친밀 · 신뢰가 천천히 쌓이고, 가치관이 맞으면 호감이, 안 맞으면 갈등이, 둘 다 경쟁심이 강하면 경쟁심이 는다 */
      for (const f of [a.id, b.id]) { const D = dimsOf(e, f), dl = {}; if ((D.close || 0) < 40) dl.close = 1; if ((D.trust || 0) < 30) dl.trust = 0.5; if (c > 0.65 && (D.like || 0) < 30) dl.like = 0.5; if (c < 0.35 && (D.conf || 0) < 25) dl.conf = 0.5; if (a.pers && b.pers && a.pers.comp > 0.7 && b.pers.comp > 0.7 && (D.riv || 0) < 30) dl.riv = 0.5; bump(e, f, dl); } } }
    for (const k in H.ties) { const e = H.ties[k], x = e.t.col; if (x && !x.e && !now[k]) x.e = d; }
    /* 요약본: 플레이어와 인연이 없고, 원래 기록이 사라진 지 5년이 넘은 사람 */
    for (const id in H.p) { const p = H.p[id]; if (p.stub || id === 'me' || Object.keys(p.ref).length || p.me.mine || p.me.ex || p.me.alma || p.me.met) continue; const last = p.car.length ? p.car[p.car.length - 1].d : p.d0; if (d - last < STUB_AFTER) continue;
      p.stub = 1; p.car = p.car.slice(0, 1).concat(p.car.slice(-2)).filter((x, i, L) => L.indexOf(x) === i); p.mem = []; p.snap = p.snap ? { f: p.snap.f, g: p.snap.g } : null; p.pers = null; delete p.px; p.val = null; p.likes = null; p.habit = null; delete p.ac; delete p.now; delete p.wh;
      for (const k in H.ties) { const e = H.ties[k]; if ((e.a === id || e.b === id) && Object.values(e.t).every(x => x.e)) delete H.ties[k]; } }
  }

  /* ═════════ 10. 옛 저장 이전 ═════════ 등록소가 없던 저장을 처음 맞출 때 한 번. 원래 엔진에 남아 있는 "지난 사람" 기록을 되살리고, 그 사람들의 죽은 대화 키를 person:<ID>로 옮긴다 */
  function migrate(G, H, seen) {
    const P = G.P, d = G.M.day, TX = T(); let past = 0;
    /* 지난 운용 책임자 (P.fo.past) */
    for (const m of (P.fo && P.fo.past) || []) { const key = 'fo:' + m.key; if (H.ix[key]) continue; const p = make(G, H, { name: m.name, age: m.age, src: 'fo', key, at: m.end != null ? m.end : d }); delete p.ref.fo; character(G, p, { temper: m.temper, persona: m.persona });
      p.snap = { sk: m.sk, g: m.grade || '', style: m.style, temper: m.temper, persona: m.persona || null, trait: m.trait || null, yrs: m.yrs }; career(G, p, 'first', TX.org.fo, TX.role.cio, '', m.d); career(G, p, /은퇴/.test(m.why || '') ? 'retire' : 'leave', TX.org.fo, TX.role.cio, m.why || '', m.end);
      p.st = /은퇴/.test(m.why || '') ? 'retired' : 'active'; p.sig = sigOf({ role: 'none', st: p.st, aff: null }); p.me = { met: m.d, ex: 1, left: m.end }; remember(G, p, 'join_me', { n: TX.org.fo, t: TX.role.cio, o: 'me' }, m.d); remember(G, p, 'left_me', { n: TX.org.fo, t: TX.role.cio, x: m.why || '', y: m.end != null && m.d != null ? Math.floor((m.end - m.d) / YEAR) : null, o: 'me' }, m.end);
      const e = tieStart(G, H, 'me', p.id, 'boss', { n: TX.org.fo, from: 'me', d: m.d }); e.t.boss.e = m.end != null ? m.end : d; H.pend.push({ from: key, to: 'person:' + p.id }); past++; }
    /* 떠난 비서실 직원 (P.icev의 of.depart — 최근 300건 안에 남은 것) */
    for (const e of (P.icev && P.icev.list) || []) { if (e.kind !== 'of.depart' || !e.who || !e.who.key) continue; const key = 'of:' + e.who.key; if (H.ix[key]) continue; const why = (e.data && e.data.why) || '', title = MM.OF_TXT && MM.OF_TXT.roles[e.who.role] ? MM.OF_TXT.roles[e.who.role].ko : e.who.role || '';
      const p = make(G, H, { name: e.who.name, age: 35, src: 'of', key, at: e.d }); delete p.ref.of; p.ageQ = 1; character(G, p, {}); career(G, p, 'first', TX.org.office, title, '', e.d); career(G, p, /은퇴/.test(why) ? 'retire' : 'leave', TX.org.office, title, why, e.d);
      p.st = /은퇴/.test(why) ? 'retired' : 'active'; p.sig = sigOf({ role: 'none', st: p.st, aff: null }); p.me = { met: e.d, ex: 1, left: e.d }; remember(G, p, 'left_me', { n: TX.org.office, t: title, x: why, o: 'me' }, e.d); H.pend.push({ from: key, to: 'person:' + p.id }); past++; }
    /* 인재 도감에 남은, 명단에서 사라진 사람 (내 회사에 있었던 사람 · 내 대학 출신 · 고유 특성 보유자) */
    const dex = P.world && P.world.tal && P.world.tal.dex ? P.world.tal.dex.p : null;
    if (dex) for (const k in dex) { const e = dex[k], key = 'tl:' + e.id; if (H.ix[key] || seen[key] || talWhere(P, +e.id) || !(e.mine || e.alma || e.sig || e.prof)) continue;
      const p = make(G, H, { name: e.name, age: e.age != null ? e.age : 35, src: 'tl', key, at: e.last != null ? e.last : d }); delete p.ref.tl; character(G, p, null); p.snap = { f: e.field, g: e.g || '' }; if (e.sig) p.snap.sig = e.sig;
      career(G, p, 'first', e.co || '', e.role || '', '', e.d); career(G, p, 'lost', '', '', '', e.last); p.st = e.where === 'gone' && e.why !== '창업' ? 'left' : 'lost'; p.sig = sigOf({ role: 'none', st: p.st, aff: null }); p.me = { met: e.d };
      if (e.mine) { p.me.ex = 1; remember(G, p, 'left_me', { n: e.co || '', t: e.role || '', x: e.why || '', o: 'me' }, e.last); } if (e.alma) { p.me.alma = 1; p.me.univ = (P.ac && P.ac.name) || ''; remember(G, p, 'alma', { n: p.me.univ, o: 'me' }, e.d); tieStart(G, H, 'me', p.id, 'alma', { n: p.me.univ, from: 'me', d: e.d }); }
      H.pend.push({ from: key, to: 'person:' + p.id }); past++; }
    /* 대화 엔진에만 흔적이 남은 사람 (위 기록에서 못 찾은 죽은 키) — 이름은 지난 대화에서 읽는다 */
    const x = P.dlg && P.dlg.x; if (x) { const names = {}; for (const c of x.hist.concat(x.cv)) if (c.key && c.name) names[c.key] = c.name; const keys = new Set(Object.keys(x.rel).concat(Object.keys(x.tags), Object.keys(names)));
      for (const key of keys) { const k = keyParts(key)[0]; if (!['of', 'fo', 'tl'].includes(k) || H.ix[key] || seen[key] || !names[key]) continue; if (MM.cxAlive && MM.cxAlive(G, key)) continue;
        const p = make(G, H, { name: names[key], age: 35, src: k, key }); delete p.ref[k]; p.ageQ = 1; character(G, p, null); career(G, p, 'lost'); p.st = 'lost'; p.sig = sigOf({ role: 'none', st: 'lost', aff: null }); p.me = { met: x.lastC[key] != null ? x.lastC[key] : d, ex: k !== 'tl' ? 1 : undefined }; H.pend.push({ from: key, to: 'person:' + p.id }); past++; } }
    H.mig = { d, n: 0, past };
  }

  /* ═════════ 11. 재산 · 소득 (참조) ═════════ 값은 저장하지 않는다. 원래 장부에서 그때그때 읽는다 */
  MM.hfWealth = function (G, pid) {
    const H = sync(G), p = H.p[pid]; if (!p) return null; const { M, P } = G, out = { fin: 0, biz: 0, eq: 0, total: 0, income: 0, tracked: [], untracked: [], shares: [] };
    if (pid === 'me') { const w = MM.wealth(P, M); out.fin = w.fin != null ? w.fin : 0; out.biz = w.biz || 0; out.total = w.total; out.tracked.push('ledger'); return out; }
    if (p.ref.rv) { const r = rivalOf(G, p.ref.rv); if (r) { const biz = MM.rivalBiz ? MM.rivalBiz(G, r.k) : 0, tot = MM.rivalNW(M, r); out.biz = biz; out.fin = tot - biz; out.total = tot; out.tracked.push('rival'); } }
    if (p.ref.tl != null) { const id = +p.ref.tl; for (const c of cosOf(P)) { if (c.dead) continue; for (const i of c.inv || []) if (i.kind === 'emp' && i.tid === id) { const v = coVal(G, c, i.sh); out.eq += v; out.shares.push({ cid: c.id, name: c.name, sh: i.sh, v }); } } out.total += out.eq; out.tracked.push('emp-shares'); }
    if (p.aff && p.aff.pay) out.income = p.aff.pay;
    if (!p.ref.rv) out.untracked.push('savings');   // 급여를 모은 개인 저축 · 개인 투자는 H2에서 장부를 만든다
    return out;
  };

  /* ═════════ 12. 조회 ═════════ */
  MM.hfId = (G, key) => { const p = byKey(sync(G), key); return p ? p.id : null; };
  MM.hfByKey = (G, key) => byKey(sync(G), key);
  MM.hfPerson = (G, pid) => sync(G).p[pid] || null;
  MM.hfKeyOf = (G, pid) => { const p = sync(G).p[pid]; return p ? cxKey(p) : null; };
  MM.hfAge = (G, pid) => { const p = st(G.P).p[pid]; return p ? ageOf(G, p) : null; };
  /* 플레이어가 아는 사람인가 — 만난 사람 · 라이벌 · 회사 임원(공개된 자리) · 교수 · 창업자 */
  const known = p => p.id !== 'me' && !!(p.me.met || p.me.mine || p.me.ex || p.me.alma || p.role === 'rival' || p.role === 'exec' || p.role === 'prof' || p.role === 'founder');
  MM.hfPeople = function (G, f) {
    const H = sync(G), L = Object.values(H.p).filter(known).filter(p => f === 'mine' ? p.me.mine : f === 'ex' ? p.me.ex && !p.me.mine : f === 'rival' ? p.role === 'rival' : f === 'world' ? !p.me.mine && !p.me.ex && p.role !== 'rival' : true);
    const rank = p => (p.me.mine ? 0 : p.role === 'rival' ? 1 : p.me.ex ? 2 : p.me.alma ? 3 : 4);
    return L.sort((a, b) => rank(a) - rank(b) || (b.me.since || b.me.met || b.d0) - (a.me.since || a.me.met || a.d0) || (a.id < b.id ? -1 : 1));
  };
  MM.hfCount = function (G) { const H = sync(G), c = { all: 0, mine: 0, ex: 0, rival: 0, world: 0, stub: 0, ties: Object.keys(H.ties).length }; for (const id in H.p) { const p = H.p[id]; if (id === 'me') continue; c.all++; if (p.stub) c.stub++; if (!known(p)) continue; if (p.me.mine) c.mine++; else if (p.me.ex) c.ex++; else if (p.role === 'rival') c.rival++; else c.world++; } return c; };
  MM.hfView = function (G, pid) {
    const H = sync(G), p = H.p[pid]; if (!p) return null; const TX = T(), key = cxKey(p), kn = p.snap && p.snap.kn != null ? p.snap.kn : 2;
    const showPers = !!p.pers && (p.src !== 'tl' || kn >= 2 || p.me.mine || p.me.ex);   // 인재의 성격은 정밀 조사(인재 엔진 규칙)나 함께 일한 뒤에만 보인다
    const ps = p.pers, dec = ps ? [ps.risk >= 0.55 ? 'bold' : 'steady', ps.indep >= 0.55 ? 'solo' : 'team'] : [];
    const cx = key && G.P.dlg && G.P.dlg.x ? { key, rel: MM.cxRel ? MM.cxRel(G, key) : null, recall: MM.cxRecall ? MM.cxRecall(G, key).slice(0, 6) : [], n: (G.P.dlg.x.hist || []).filter(c => c.key === key).length } : { key, rel: null, recall: [], n: 0 };
    const V = { p, id: p.id, name: p.name, age: ageOf(G, p), ageQ: !!p.ageQ, bornY: 2025 + Math.floor(p.born / YEAR), role: p.role, roleKo: TX.role[p.role] || p.role, st: p.st, stKo: TX.st[p.st] || p.st, aff: p.aff, since: p.aff && p.aff.d != null ? yrsOf(G, p.aff.d) : null,
      car: p.car.slice(), mem: p.mem.filter(m => m.o === 'me' || !m.o), pers: showPers ? ps : null, goal: showPers ? p.goal : null, val: showPers ? p.val : null, likes: showPers ? p.likes : null, habit: showPers ? p.habit : null, dec: showPers ? dec : [], canon: !!p.ref.rv,
      snap: p.snap, wealth: MM.hfWealth(G, pid), ties: MM.hfTies(G, pid), relMe: pid === 'me' ? null : MM.hfRel(G, pid, 'me'), cx, keys: p.keys.slice(), me: p.me, stub: !!p.stub, px: showPers ? extend(G, p) : null };
    run('view', G, H, p, V);
    return V;
  };
  MM.hfCarText = c => { const f = T().car[c.k]; return f ? f(c.n, c.t, c.x) : c.k; };
  MM.hfMemText = m => { const f = T().mem[m.k]; return f ? f(m.n, m.t, m.x, m.y) : m.k; };

  /* 공개: 원래 엔진에 없는 사람을 등록한다(가족 · 친구 등 — H3 이후). 이미 있는 사람에게 새 원래 키를 잇는다(같은 사람이 다른 엔진에 다시 나타날 때) */
  MM.hfRegister = function (G, o) { const H = sync(G); if (!o || !o.name) return { ok: false, msg: '이름이 필요합니다.' }; const p = make(G, H, { name: String(o.name), age: o.age, src: 'hf' }); character(G, p, o.pers ? { pers: o.pers } : null); if (o.role && T().role[o.role]) p.role = o.role; p.sig = sigOf({ role: p.role, st: 'active', aff: null }); career(G, p, 'first', '', T().role[p.role]); if (o.met) { p.me.met = G.M.day; remember(G, p, 'met', { o: 'me' }); } return { ok: true, id: p.id, key: 'person:' + p.id }; };
  MM.hfLink = function (G, pid, key) { const H = sync(G), p = H.p[pid]; if (!p) return { ok: false, msg: '없는 인물' }; if (!/^(rv|of|fo|tl):.+/.test(key)) return { ok: false, msg: '알 수 없는 키' }; const o = H.ix[key]; if (o && o !== pid) return { ok: false, msg: '그 키는 이미 다른 인물의 것입니다: ' + o }; const k = keyParts(key)[0]; if (p.ref[k] != null && k + ':' + p.ref[k] !== key) return { ok: false, msg: '그 인물은 이미 같은 종류의 키를 갖고 있습니다.' };
    const old = cxKey(p); link(H, p, key); const now = cxKey(p); if (old && now && old !== now && MM.cxRekey && hasCx(G, old)) MM.cxRekey(G, old, now); sync(G, true); return { ok: true }; };

  /* ═════════ 13. 감사 ═════════ 틀린 것이 있으면 문장으로 돌려준다(없으면 빈 배열) */
  MM.hfAudit = function (G) {
    const H = sync(G), P = G.P, e = [], own = {};
    for (const key in H.ix) { const p = H.p[H.ix[key]]; if (!p) { e.push(`키 ${key}: 없는 인물 ${H.ix[key]}`); continue; } if (!p.keys.includes(key)) e.push(`키 ${key}: ${p.name}의 키 목록에 없음`); }
    for (const id in H.p) { const p = H.p[id]; if (p.id !== id) e.push(`${id}: ID 불일치`);
      for (const k in p.ref) { const key = k + ':' + p.ref[k]; if (H.ix[key] !== id) e.push(`${p.name}: 연결 ${key}가 색인과 다름`); if (own[key]) e.push(`${key}: 두 인물(${own[key]} · ${id})이 같은 원래 기록을 가리킴`); own[key] = id; }
      for (const key of p.keys) if (H.ix[key] !== id) e.push(`${p.name}: 지난 키 ${key}의 주인이 다름`);
      if (!isFinite(p.born)) e.push(`${p.name}: 태어난 날 오류`); const a = ageOf(G, p); if (a < 15 || a > 120) e.push(`${p.name}: 나이 ${a}`);
      if (p.ref.tl != null) { const w = talWhere(P, +p.ref.tl); if (!w) e.push(`${p.name}: 인재 기록 없음 (tl:${p.ref.tl})`); else if (w.t.name !== p.name && !w.t.self) e.push(`${p.name}: 인재 엔진의 이름(${w.t.name})과 다름`); else if (!w.t.self && Math.abs(Math.floor(w.t.age) - a) > 1) e.push(`${p.name}: 나이 어긋남 ${a} / ${w.t.age}`); }
      if (p.ref.of != null && !staffOf(P).some(s => String(s.id) === p.ref.of)) e.push(`${p.name}: 비서실 기록 없음`);
      if (p.ref.fo != null && !(P.fo && P.fo.mgr && String(P.fo.mgr.key) === p.ref.fo)) e.push(`${p.name}: 운용 책임자 기록 없음`);
      if (p.me.mine && !(p.aff && p.aff.mine)) e.push(`${p.name}: 내 사람 표시와 소속이 어긋남`);
      if (p.car.length > CAR_MAX || p.mem.length > MEM_MAX) e.push(`${p.name}: 기록 한도 초과`); }
    /* 원래 엔진의 사람이 빠짐없이 한 번씩 등록됐는가 */
    for (const s of staffOf(P)) if (!H.ix['of:' + s.id]) e.push(`비서실 ${s.name}: 미등록`);
    if (P.fo && P.fo.mgr && foOf(P) && !H.ix['fo:' + P.fo.mgr.key]) e.push(`운용 책임자 ${P.fo.mgr.name}: 미등록`);
    for (const r of G.M.rivals) if (!H.ix['rv:' + r.k]) e.push(`라이벌 ${r.ko}: 미등록`);
    for (const t of talList(P).concat((P.ac && P.ac.profs) || [])) if (!t.self && worth(t) && !H.ix['tl:' + t.id]) e.push(`인재 ${t.name}: 미등록`);
    /* 재산 이중 계산: 회사마다 사람들이 가진 주식의 합이 발행 주식을 넘지 않고, 임직원 주식 한 묶음은 한 사람에게만 잡힌다 */
    for (const c of cosOf(P)) { if (c.dead) continue; let sum = c.own || 0; const seenT = {}; for (const i of c.inv || []) { sum += i.sh; if (i.kind === 'emp' && i.tid != null) { const pid = H.ix['tl:' + i.tid]; if (pid && seenT[i.tid] && seenT[i.tid] !== pid) e.push(`${c.name}: 임직원 주식이 두 인물에게 잡힘`); seenT[i.tid] = pid || 1; } } if (sum > c.shares + 0.5) e.push(`${c.name}: 주주 주식 합 ${sum} > 발행 ${c.shares}`); }
    for (const r of G.M.rivals) { const pid = H.ix['rv:' + r.k], w = pid && MM.hfWealth(G, pid); if (!w) continue; if (!isFinite(w.total)) e.push(`${r.ko}: 재산 값 이상`); if (Math.abs(w.total - MM.rivalNW(G.M, r)) > 1) e.push(`${r.ko}: 등록소 재산 ${rnd(w.total)} ≠ 순위표 ${rnd(MM.rivalNW(G.M, r))}`); if (Math.abs(w.fin + w.biz - w.total) > 1) e.push(`${r.ko}: 금융 + 사업 ≠ 합계`); }
    { const w = MM.hfWealth(G, 'me'); if (Math.abs(w.total - MM.wealth(P, G.M).total) > 1) e.push('나: 등록소 재산 ≠ 장부 순자산'); }
    run('audit', G, H, e);
    for (const k in H.ties) { const t = H.ties[k]; if (!H.p[t.a] || !H.p[t.b]) e.push(`관계 ${k}: 없는 인물`); if (t.a >= t.b) e.push(`관계 ${k}: 순서 오류`); for (const D of [t.ab, t.ba]) for (const x in D) if (!isFinite(D[x]) || D[x] > 100 || D[x] < -100) e.push(`관계 ${k}: ${x} 값 ${D[x]}`); }
    return e;
  };

  /* 같은 엔진의 다른 파일(js/people-econ.js)이 쓰는 안쪽 도구 */
  MM.hfX = { st, byKey, cxKey, ageOf, yrsOf, emit, career, remember, tieOf, bump, dimsOf, tk, compat, known, h32, u01, cosOf, talWhere, staffOf, YEAR, MON, extend };

  /* ═════════ 14. 엔진에 붙이기 ═════════ 모든 엔진(대화 엔진 포함)이 하루를 끝낸 뒤 읽는다. 오류가 나도 게임은 멈추지 않는다 */
  const adv0 = MM.advance;
  MM.advance = function (G) { const res = adv0(G); try { sync(G); } catch (e) { const L = (G.P.hfErr = G.P.hfErr || []); L.push(G.M.day + ' ' + String((e && e.message) || e).slice(0, 160)); if (L.length > 5) L.shift(); } return res; };
})(typeof window !== 'undefined' ? window : globalThis);
