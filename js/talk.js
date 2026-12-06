/* MARKET MASTERS — NPC EXPERIENCE 2.0 · 대화 그래프 엔진 (LIVE MESSENGER의 엔진 쪽)
   기존 대사 엔진(js/dialogue.js)은 "사건 하나 → 한 줄"이다. 이 파일은 그 위에 "주고받는 대화"를 얹는다.
   - 대화 = 노드 그래프. 노드마다 NPC 발화 여러 줄 → 플레이어 답장 선택지 → 다음 노드. 갈라진 길은 공통 노드로 다시 합친다.
   - NPC가 먼저 연락한다: 실제 게임 상태(순위 추월 · 분기 승부 결과 · 라이벌의 큰 매매 · 내 순자산 급감 · 시장 급락 · 급등 · INNER CIRCLE 사건)와 일상 연락(대화 전용 해시).
   - 인물별 관계(친밀 · 신뢰 · 존경 · 경쟁심 · 불만)와 기억(태그 · 답장 기록)을 저장하고, 실제로 조회해 다음 대사와 선택지를 바꾼다.
   확장(8.6.18): 다른 엔진이 대화를 받을 수 있게 하는 등록부 — 원고 팩만 추가하면 되고 이 파일은 고치지 않는다.
   - 화자: MM.cxSpeaker(code, resolver)  · 인물 키 종류: MM.cxKeyType(prefix, { alive, name })
   - 발동: MM.cxDeclare(on, { vars, bound, desc }) 뒤 MM.cxEmit(G, on, { bind, code, vars, imp, inst })
   - 인물 ID 이전: MM.cxRekey(G, oldKey, newKey) — 공통 인물 ID가 생기면 관계 · 기억 · 대화 기록을 옮긴다
   - 지원하지 않는 화자 · 발동을 쓰는 대화는 자동으로 비활성(MM.cxInactive)으로 남는다 — 기능이 생기면 그때 켜진다
   지키는 것
   - 경제 엔진을 바꾸지 않는다. 시장 난수(M.rs)를 쓰지 않고 시드·날짜·ID 해시만 쓴다. 대화의 감정 효과는 P.dlg.x 안에만 남는다.
   - 선택지의 게임 행동은 플레이어가 고른 것만: 「분기 승부 신청」(MM.duelStart), INNER CIRCLE 결재(act 'ic:<응답>' → MM.icAction, 그쪽이 다시 검증한다 — INNER CIRCLE 6차 세션 설계). 대사만으로는 아무 거래도 없다.
   - 값({sym}{ret}{w}{l}{drop}{ago}…)은 실제 상태에서만 채운다. 값이 없으면 그 대화는 열지 않는다.
   - 사건 응답 뒤 대화(x_bind)는 그 사건에서 실제로 답한 사람에게 고정한다 — 고용 중인 다른 직원으로 바꾸지 않는다.
   상태: P.dlg.x (옛 저장에는 없고 처음 쓸 때 만든다). 인물 키: rv:<라이벌> · of:<비서실 직원> · tl:<인재> · fo:<패밀리오피스 책임자> · grp:<단체방>. */
(function (root) {
  'use strict';
  const MM = root.MM; if (!MM || !MM.ciState) return;   // 대사 엔진(js/dialogue.js) 없이 불러오면 아무것도 하지 않는다
  const h32 = (...xs) => { let h = 2166136261; for (const x of xs) { const s = String(x); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h = Math.imul(h ^ 0x9e3779b9, 2246822519); } return h >>> 0; };
  const u01 = (...xs) => h32(...xs) / 4294967296;
  const big = v => { const a = Math.abs(v), s = v < 0 ? '-' : ''; return a >= 1e12 ? s + (a / 1e12).toFixed(1) + '조' : a >= 1e8 ? s + Math.round(a / 1e8).toLocaleString('ko-KR') + '억' : s + Math.round(a / 1e4).toLocaleString('ko-KR') + '만'; };
  const DIMS = ['aff', 'trust', 'resp', 'riv', 'grudge'];
  MM.CX_DIMS = { aff: '친밀', trust: '신뢰', resp: '존경', riv: '경쟁심', grudge: '불만' };
  /* 연락 빈도: p = 대표 인물 한 명이 하루에 일상 연락을 보낼 확률(나머지 라이벌은 절반), open = 동시에 열려 있을 수 있는 대화, day = 하루 새 대화, imp = 이 등급 이상만 */
  const LV = { off: { p: 0, open: 0, day: 0, imp: 9 }, min: { p: 0, open: 2, day: 1, imp: 2 }, norm: { p: 1 / 40, open: 3, day: 1, imp: 0 }, high: { p: 1 / 20, open: 4, day: 2, imp: 0 }, vhigh: { p: 1 / 9, open: 6, day: 3, imp: 0 } };
  MM.CX_LEVELS = [['vhigh', '매우 활발'], ['high', '활발'], ['norm', '보통'], ['min', '최소'], ['off', '음소거']];
  const TO_FREQ = { off: 'off', min: 'major', norm: 'all', high: 'all', vhigh: 'all' }, FROM_FREQ = { off: 'off', major: 'min', all: 'norm' };
  const NUDGE_AFTER = 10, EXPIRE_AFTER = 40, IDLE_GAP = 12, HIST = 80;
  /* 반복 억제 (8.6.39, PRE-LAUNCH F · H-06 — QA-06 「30년 방치 반복 91%」): 실제 사건에 묶이지 않은 연락(일상 · 콜백 · 시장 · 순위 · 단체방)은
     같은 대화 1년(252거래일) 안에 다시 열지 않고, 한 판에 5번까지만, 제목이 같은 대화(뜻이 같은 대화)도 1년 간격, 같은 사람은 5거래일 안에 다시 먼저 연락하지 않는다.
     쓸 대화가 없으면 아무도 연락하지 않는다(침묵). 사건이 정한 대화(bound 'event' · 사건 잇기 · INNER CIRCLE 결재 · 말 걸기)는 그 사건의 값이 매번 달라 이 규칙 밖이다 */
  const CONV_GAP = 252, LIFE_CAP = 5, QUIET_D = 5;
  const REP = ['momo', 'value', 'risk', 'contra', 'chief'], REP2 = ['growth', 'income', 'macro', 'cmdty'];   // REP2: 일상 연락 확률 절반
  MM.CX_REP = REP.concat(REP2);

  /* ═════════ 0. 등록부 — 화자 · 인물 키 · 발동 ═════════ */
  const SPK = {}, KEYT = {}, ONS = {}; let DX = null;
  MM.cxSpeaker = (code, resolver, desc) => { SPK[code] = { resolver, desc: desc || '' }; DX = null; };
  MM.cxKeyType = (prefix, o) => { KEYT[prefix] = o; };
  MM.cxDeclare = (on, o) => { ONS[on] = Object.assign({ vars: [], bound: false, desc: '' }, o || {}); DX = null; };
  const RIVK = () => (MM.CI_SPEAKERS && MM.CI_SPEAKERS.RIV) || {};
  const rivP = (G, k) => { const r = G.M.rivals.find(x => x.k === k); return r ? { code: k, key: 'rv:' + r.k, name: r.ko, src: 'rival', rk: r.k } : null; };
  for (const k of ['value', 'growth', 'momo', 'income', 'macro', 'cmdty', 'risk', 'contra']) MM.cxSpeaker(k, G => rivP(G, k), '라이벌');
  MM.cxSpeaker('chief', G => { const O = G.P.office, s = O && (O.staff.find(x => x.role === 'chief' && !x.leave) || O.staff.find(x => x.role === 'sec' && !x.leave)); return s ? { code: 'chief', key: 'of:' + s.id, name: s.name, src: 'office', role: s.role } : null; }, '비서실장(없으면 비서)');
  MM.cxSpeaker('grp', () => ({ code: 'grp', key: 'grp:rivals', name: '라이벌 채팅방', src: 'group' }), '라이벌 단체방');
  MM.cxSpeaker('cio', G => { const m = G.P.fo && G.P.fo.mgr; return m ? { code: 'cio', key: 'fo:' + m.key, name: m.name, src: 'fo', role: 'cio', persona: m.persona || null } : null; }, '패밀리오피스 운용 책임자 (INNER CIRCLE 6차)');
  MM.cxKeyType('rv', { alive: (G, id) => G.M.rivals.some(r => r.k === id) });
  MM.cxKeyType('of', { alive: (G, id) => !!(G.P.office && G.P.office.staff.some(s => String(s.id) === String(id) && !s.leave)) });
  MM.cxKeyType('tl', { alive: (G, id) => !!(MM.talById && MM.talById(G.P, id)) });
  MM.cxKeyType('fo', { alive: (G, id) => !!(G.P.fo && G.P.fo.mgr && String(G.P.fo.mgr.key) === String(id)) });
  MM.cxKeyType('grp', { alive: () => true });
  /* 그 사람이 지금도 대화할 수 있는 상태인가(퇴사 · 해임 · 사라진 인재는 아님). 모르는 종류의 키는 등록한 엔진이 정한다 */
  const alive = (G, key) => { const i = key.indexOf(':'), t = KEYT[key.slice(0, i)]; return !!(t && t.alive(G, key.slice(i + 1))); };
  MM.cxAlive = alive;
  /* 기본 발동 — vars: 엔진이 실제 값으로 채워 주는 자리표시자, bound: 사건이 화자를 정해 준다 */
  const BUILTIN = {
    rank_lost: { desc: '그 라이벌이 순자산으로 나를 앞지름' }, rank_won: { desc: '내가 그 라이벌을 앞지름' },
    duel_end: { vars: ['w', 'l'], desc: '그 라이벌과의 분기 승부 끝(조건 won · lost)' }, rv_bigwin: { vars: ['sym', 'ret'], desc: '라이벌이 25% 넘게 벌고 팜' },
    my_drop: { vars: ['drop'], desc: '내 순자산이 최근 고점보다 15% 넘게 빠짐' }, crash: { desc: '시장 급락' }, crash_grp: { desc: '시장 급락(단체방)' },
    group_g05: { desc: '공식 G05 단체 대화가 나온 날' }, rally: { desc: '시장 급등' }, rally_grp: { desc: '시장 급등(단체방) — 종합지수 21거래일 +8% 이상' },
    idle: { desc: '일상 연락' }, group_idle: { desc: '단체방 잡담' }, callback: { vars: ['ago'], desc: '기억 태그 + 시간 경과' },
    after_event: { bound: 'x_bind', desc: '공식 사건 답장 뒤 (ev · ch, 응답 화자 고정은 x_bind)' }, manual: { desc: '플레이어가 먼저 말 걸기' }
  };
  for (const k in BUILTIN) MM.cxDeclare(k, BUILTIN[k]);
  /* INNER CIRCLE 사건(P.icev) → 운용 책임자의 연락 — INNER CIRCLE 6차 세션 설계(8.6.15 CIO MESSENGER). 발동 이름 ic_<종류>, 자리표시자는 icVars */
  const IC_TALK = { 'fo.trade.ask': 2, 'fo.priv.propose': 2, 'fo.re.propose': 2, 'fo.raise.ask': 2, 'fo.offer': 2, 'fo.strat.suggest': 2, 'fo.alert': 1, 'fo.perf': 1, 'fo.quit.intent': 2, 'fo.bonus': 1, 'fo.contract': 0 };
  const IC_V = { 'fo.trade.ask': ['sym', 'side', 'amt'], 'fo.priv.propose': ['name', 'amt', 'score', 'follow'], 'fo.re.propose': ['name', 'amt', 'buy', 'sell'], 'fo.raise.ask': ['pct', 'pay', 'renew'], 'fo.offer': ['who', 'pay'],
    'fo.strat.suggest': ['from', 'to', 'dd', 'r63', 'insist'], 'fo.alert': ['dd', 'limit'], 'fo.perf': ['ret', 'bench'], 'fo.quit.intent': ['sat'], 'fo.bonus': ['amt', 'alpha'], 'fo.contract': ['until'] };
  const icOn = k => 'ic_' + k.slice(3).replace('.', '_');
  for (const k in IC_TALK) MM.cxDeclare(icOn(k), { vars: ['ev'].concat(IC_V[k]), desc: 'INNER CIRCLE 사건 ' + k + ' — 화자 cio(지금의 운용 책임자), 응답 act: "ic:<응답>"' });
  MM.CX_CAPS = () => ({ on: Object.assign({}, ONS), who: Object.keys(SPK), keys: Object.keys(KEYT) });

  /* ═════════ 1. 내용 색인 ═════════ 팩 순서대로 합친다(같은 id면 뒤 팩). 지원하지 않는 화자 · 발동은 비활성으로 */
  function supported(c) {
    const on = ONS[c.on]; if (!on) return '지원하지 않는 발동: ' + c.on;
    if (!SPK[c.who] && !(on.bound === 'event' || (on.bound === 'x_bind' && c.x_bind))) return '지원하지 않는 화자: ' + c.who;
    if (c.x_bind && !(on.bound === 'x_bind')) return 'x_bind는 after_event에서만';
    for (const id in c.n) for (const l of [].concat(c.n[id].s || [], ...(c.n[id].alt || []).map(a => a.s))) if (Array.isArray(l) && !SPK[l[0]]) return '지원하지 않는 화자(대사 줄): ' + l[0];
    return null;
  }
  function defs() {
    const packs = MM.TALK_PACKS || [], sig = packs.map(p => p.id + ':' + p.convs.length).join('|'); if (DX && DX.n === sig) return DX;   // 팩이 바뀌면(추가 · 교체) 다시 만든다
    const X = { n: sig, by: {}, nudge: {}, off: {}, packs: packs.map(p => ({ id: p.id, src: p.src, n: p.convs.length })) };
    for (const p of packs) { for (const c of p.convs) { const why = supported(c); if (why) { X.off[c.id] = why; delete X.by[c.id]; } else { X.by[c.id] = Object.assign({ pack: p.id }, c); delete X.off[c.id]; } } Object.assign(X.nudge, p.nudge || {}); }
    X.list = Object.values(X.by); return (DX = X);
  }
  MM.cxDefs = defs;
  MM.cxInactive = () => Object.assign({}, defs().off);

  /* ═════════ 2. 상태 ═════════ */
  function X(P) {
    const D = MM.ciState(P);
    if (!D.x) D.x = { v: 1, seq: 0, cv: [], hist: [], rel: {}, tags: {}, lastC: {}, cnt: { d: -1, n: 0 }, used: {}, flw: [], nw: [], lv: FROM_FREQ[D.cfg.freq] || 'norm', man: {} };
    const x = D.x; if (!x.emit) x.emit = []; if (!x.mk) x.mk = {};
    if (!x.useN) { x.useN = {}; for (const c of x.hist.concat(x.cv)) x.useN[c.id] = (x.useN[c.id] || 0) + 1; }   // 옛 저장: 남아 있는 대화 기록으로 횟수를 채운다
    if (!x.fam) x.fam = {};
    return x;
  }
  MM.cxState = P => X(P);
  const lvl = P => LV[X(P).lv] || LV.norm;
  MM.cxLevel = G => X(G.P).lv;
  MM.cxSetLevel = function (G, lv) {
    if (!LV[lv]) return { ok: false, msg: '알 수 없는 설정' }; const x = X(G.P); x.lv = lv; MM.ciState(G.P).cfg.freq = TO_FREQ[lv];
    return { ok: true, msg: `NPC 연락: ${MM.CX_LEVELS.find(l => l[0] === lv)[1]}` };
  };

  /* ═════════ 3. 사람 ═════════ */
  const person = (G, code) => { const s = SPK[code]; return s ? s.resolver(G) : null; };
  MM.cxPerson = person;
  /* 대화 안의 화자: 대화 주인 코드는 고정된 인물(bind)이 있으면 그 사람 */
  const who = (G, c, code, def) => (c.bind && code === def.who ? c.bind : person(G, code));
  const relOf = (x, key) => x.rel[key] || (x.rel[key] = { aff: 0, trust: 0, resp: 0, riv: key.startsWith('rv:') ? 5 : 0, grudge: 0, n: 0 });
  function bump(x, key, fx) { if (!fx) return; const r = relOf(x, key); for (const k of DIMS) if (fx[k]) r[k] = Math.max(-50, Math.min(100, r[k] + fx[k])); }
  const tagSet = (x, key, tag, d) => { const T = x.tags[key] || (x.tags[key] = {}), t = T[tag] || (T[tag] = { d, n: 0 }); t.d = d; t.n++; };
  const tagOf = (x, key, tag) => (x.tags[key] || {})[tag] || null;
  function remember(G, type, o) { const D = MM.ciState(G.P); D.mem.push(Object.assign({ d: G.M.day, type }, o)); if (D.mem.length > 200) D.mem.shift(); }
  const agoTxt = n => n < 15 ? '얼마 전' : n < 42 ? '한 달쯤 전' : n < 105 ? '몇 달 전' : n < 189 ? '반년쯤 전' : n < 315 ? '작년' : `${Math.round(n / 252)}년쯤 전`;

  /* ═════════ 4. 조건 ═════════ */
  const cmp = (v, s) => { const m = /^(>=|<=|>|<|=)?(-?\d+)$/.exec(String(s)); if (!m) return false; const n = +m[2]; switch (m[1]) { case '>': return v > n; case '<': return v < n; case '<=': return v <= n; case '=': return v === n; default: return v >= n; } };
  function ok(G, c, cond, salt) {
    if (!cond) return true; const x = X(G.P), key = c.key;
    if (cond.rel) for (const k in cond.rel) { const v = cond.rel[k];
      if (typeof v === 'object') { const p = person(G, k); if (!p || !Object.keys(v).every(d => cmp(relOf(x, p.key)[d], v[d]))) return false; }
      else if (!cmp(relOf(x, key)[k], v)) return false; }
    if (cond.tag && !tagOf(x, key, cond.tag)) return false;
    if (cond.tag && cond.ago && G.M.day - tagOf(x, key, cond.tag).d < cond.ago) return false;
    if (cond.notag && tagOf(x, key, cond.notag)) return false;
    if (cond.duel === 'none' && G.P.duel) return false; if (cond.duel === 'on' && !G.P.duel) return false;
    if (cond.var && (c.vars || {})[cond.var] == null) return false;
    if (cond.h && h32(G.M.seed, c.iid, salt || '', 'h') % cond.h[1] !== cond.h[0]) return false;
    if (cond.persona) { const m = G.P.fo && G.P.fo.mgr, ps = [].concat(cond.persona); if (!m || !ps.includes(m.persona)) return false; }   /* 책임자 성향(신중 · 공격 · 냉철한 천재 · 허세 · 소통 서툼) */
    if (cond.ic === 'open') { const e = icEv(G, (c.vars || {}).ev); if (!e || e.done) return false; }   /* 응답할 사건이 아직 열려 있을 때만 */
    return true;
  }
  const icEv = (G, id) => id == null ? null : ((G.P.icev && G.P.icev.list) || []).find(e => e.id === +id) || null;
  MM.CX_COND_KEYS = ['rel', 'tag', 'ago', 'notag', 'duel', 'var', 'h', 'persona', 'ic'];
  const VARS = /\{(\w+)\}/g;
  function textsOf(def) { const out = []; for (const id in def.n) { const nd = def.n[id]; for (const s of [nd.s || []].concat((nd.alt || []).map(a => a.s))) for (const l of s) out.push(typeof l === 'string' ? l : l[1]); } return out; }
  const fill = (t, v) => t.replace(VARS, (m, k) => (v[k] != null ? String(v[k]) : m));

  /* ═════════ 5. 대화 열기 · 진행 ═════════ o: { bind, test } — bind: 사건이 정한 실제 인물 */
  /* 사건에 묶이지 않은 연락인가 — 반복 억제 대상 */
  const ambient = def => { const on = ONS[def.on] || {}; return !(on.bound || def.x_bind || def.on === 'manual' || /^ic_/.test(def.on)); };
  /* 최근 5거래일 안에 한마디(대사 엔진 line)를 보낸 사람 — 하루 한 번만 계산한다(저장하지 않음) */
  let LC = null;
  const lineFrom = (G, key) => { const D = MM.ciState(G.P), d = G.M.day; if (!LC || LC.P !== G.P || LC.d !== d || LC.n !== D.seq) { LC = { P: G.P, d, n: D.seq, s: new Set() }; for (const i of D.inbox) if (i.kind === 'line' && i.who && d - i.d < QUIET_D) LC.s.add(i.who.key); } return LC.s.has(key); };
  const famOf = def => def.fam || (def.who + '|' + String(def.title || def.id).replace(/[\s\d]+$/, ''));
  MM.cxAmbient = ambient;
  MM.cxImp = c => { const df = defs().by[c.id]; return !!df && (df.imp || 0) >= 2 && (!ambient(df) || df.on === 'my_drop'); };   // 메신저 「중요」 표시와 받은편지함 imp를 같은 규칙으로
  function canOpen(G, def, vars, o) {
    o = o || {}; const x = X(G.P), d = G.M.day, p = o.bind || person(G, def.who); if (!p) return null;
    if (o.bind && !o.test && !alive(G, o.bind.key)) return null;   // 고정된 화자가 이미 떠났으면 열지 않는다
    if ((ONS[def.on] || {}).bound && !o.bind && def.on !== 'after_event') return null;
    if (def.x_bind && !o.bind) return null;
    if (def.cool != null && x.used[def.id] != null && d - x.used[def.id] < def.cool) return null;
    if (x.cv.some(c => c.id === def.id)) return null;
    if (ambient(def) && !o.test && !o.direct) {   // 자동 연락에만 — MM.cxOpen(다른 엔진 · 시험이 직접 여는 것)은 부른 쪽이 정한다
      if (x.used[def.id] != null && d - x.used[def.id] <= CONV_GAP) return null;
      if ((x.useN[def.id] || 0) >= LIFE_CAP) return null;
      const f = x.fam[famOf(def)]; if (f != null && d - f <= CONV_GAP) return null;
      if (x.lastC[p.key] != null && d - x.lastC[p.key] < QUIET_D) return null;
      if (lineFrom(G, p.key)) return null;   // 같은 일로 이미 한마디 한 사람(대사 엔진)은 대화를 또 걸지 않는다 — 한 사건에 연락 하나
    }
    const c = { iid: 0, id: def.id, key: p.key, vars: Object.assign({ nm: p.name }, vars || {}) };
    if (def.need && def.need.tag) { const t = tagOf(x, p.key, def.need.tag); if (t) c.vars.ago = agoTxt(d - t.d); }
    if (!ok(G, c, def.need)) return null;
    for (const t of textsOf(def)) { VARS.lastIndex = 0; let m; while ((m = VARS.exec(t))) if (c.vars[m[1]] == null) return null; }   // 채울 값이 없는 대화는 열지 않는다
    return { p, c };
  }
  function inboxPush(G, c, def) {
    const D = MM.ciState(G.P); D.inbox.push({ n: ++D.seq, d: G.M.day, kind: 'conv', iid: c.iid, id: def.id, title: def.title, who: { key: c.key, name: c.name, src: c.src, role: c.role || null }, imp: (def.imp || 0) >= 2 && (!ambient(def) || def.on === 'my_drop') });   // 8.6.39: 「중요」는 답이 필요한 사건(결재 · 세금 · 위험 등 imp 2)과 내 순자산 급감만 — 예전엔 imp 1 이상이라 대화 대부분이 중요였다(QA-06). 순위 · 단체방 · 일상은 아님
    if (D.inbox.length > 200) { const i = D.inbox.findIndex(z => !z.imp); D.inbox.splice(i >= 0 ? i : 0, 1); }
  }
  function open(G, def, vars, why, o) {
    o = o || {}; const x = X(G.P), d = G.M.day, r = canOpen(G, def, vars, o); if (!r) return null; const { p, c } = r;
    Object.assign(c, { iid: ++x.seq, name: p.name, src: p.src, role: p.role || null, d0: d, last: d, st: 'wait', node: null, log: [], seen: 0, imp: def.imp || 0, why: why || def.on, src2: def.src || 'temp' });
    if (o.bind) c.bind = { key: p.key, name: p.name, src: p.src, role: p.role || null };
    x.cv.push(c); x.used[def.id] = d; x.lastC[p.key] = d; relOf(x, p.key).n++; x.useN[def.id] = (x.useN[def.id] || 0) + 1; x.fam[famOf(def)] = d;
    if (def.on === 'group_g05') { const D = MM.ciState(G.P), k = D.inbox.findIndex(i => i.kind === 'group' && i.id === 'MM-KO-G05' && i.d === d); if (k >= 0) D.inbox.splice(k, 1); }   // 같은 원고 줄(G05)이 이 대화의 첫 장면 — 받은편지함 중복을 대화 하나로 합친다
    inboxPush(G, c, def); enter(G, c, def.start); remember(G, 'conv', { who: p.key, conv: def.id, iid: c.iid });
    return c;
  }
  /* 시험 · 다른 엔진용: o.bind = { key, name, src, role } */
  MM.cxOpen = (G, id, vars, why, o) => { const def = defs().by[id]; return def ? open(G, def, vars, why, Object.assign({ direct: 1 }, o || {})) : null; };
  function lines(G, c, def, nd, nid) {
    let s = nd.s || []; for (const a of nd.alt || []) if (ok(G, c, a.if, nid)) { s = a.s; break; }
    const out = [];
    if (nd.grp) { const g = MM.ciIndex().G[nd.grp]; if (g) for (const l of g.lines) { const p = person(G, RIVK()[l.spk]); if (p) out.push({ who: p.key, nm: p.name, t: l.text, off: 1 }); } }
    for (const l of s) { const code = typeof l === 'string' ? def.who : l[0], txt = typeof l === 'string' ? l : l[1], p = who(G, c, code, def); if (!p) continue; out.push({ who: p.key, nm: p.name, t: fill(txt, c.vars) }); }
    return out;
  }
  function enter(G, c, nid, guard) {
    const def = defs().by[c.id], nd = def && def.n[nid], x = X(G.P), d = G.M.day; if (!nd || (guard || 0) > 12) { close(G, c, 'done'); return; }
    c.node = nid; c.last = d; for (const l of lines(G, c, def, nd, nid)) c.log.push(Object.assign({ d }, l)); c.seen = 0;
    if (nd.fx) bump(x, c.key, nd.fx); if (nd.tag) tagSet(x, c.key, nd.tag, d); if (nd.tagOff && x.tags[c.key]) delete x.tags[c.key][nd.tagOff];
    if (nd.end) { if (nd.then) x.flw.push({ id: nd.then.id, at: d + (nd.then.after || 21), vars: c.vars, bind: c.bind || null }); close(G, c, 'done'); return; }
    if (nd.go) { enter(G, c, nd.go, (guard || 0) + 1); return; }
    if (!options(G, c).length) close(G, c, 'done'); else c.st = 'wait';
  }
  function options(G, c) { const def = defs().by[c.id], nd = def && def.n[c.node]; if (!nd || !nd.q) return []; return nd.q.map((o, i) => ({ i, t: o.t, act: o.act || null, o })).filter(z => ok(G, c, z.o.need, c.node + ':' + z.i)); }
  MM.cxOptions = (G, iid) => { const c = X(G.P).cv.find(z => z.iid === +iid); return c ? options(G, c).map(({ i, t, act }) => ({ i, t, act })) : []; };
  function close(G, c, st) {
    const x = X(G.P); c.st = st; c.d1 = G.M.day; const i = x.cv.indexOf(c); if (i >= 0) x.cv.splice(i, 1);
    x.hist.push(c); if (x.hist.length > HIST) x.hist.shift(); remember(G, st === 'done' ? 'conv_end' : 'conv_' + st, { who: c.key, conv: c.id, iid: c.iid });
  }
  /* 플레이어 답장 */
  MM.cxReply = function (G, iid, i) {
    const x = X(G.P), c = x.cv.find(z => z.iid === +iid); if (!c) return { ok: false, msg: '이미 끝난 대화입니다.' };
    const opt = options(G, c).find(z => z.i === +i); if (!opt) return { ok: false, msg: '지금 고를 수 없는 답장입니다.' };
    const o = opt.o, d = G.M.day, def = defs().by[c.id]; c.log.push({ d, me: 1, t: o.t }); c.later = 0;
    if (o.fx) { if (def.who === 'grp') { for (const k in o.fx) { const p = person(G, k); if (p) bump(x, p.key, o.fx[k]); } } else bump(x, c.key, o.fx); }
    if (o.tag) { const m = /^(\w+):(.+)$/.exec(o.tag), p = m && person(G, m[1]); if (m) { if (p) tagSet(x, p.key, m[2], d); } else tagSet(x, c.key, o.tag, d); }   // 단체 대화: "momo:태그" = 그 사람의 기억
    remember(G, 'reply', { who: c.key, conv: c.id, node: c.node, n: opt.i, t: o.t.slice(0, 40) });
    let act = null;
    if (o.act === 'duel' && MM.duelStart && def.who !== 'grp') { const p = person(G, def.who); act = p && p.rk ? MM.duelStart(G, p.rk) : null; if (act) c.log.push({ d, sys: 1, t: act.msg }); }
    /* INNER CIRCLE 사건 응답: 대사가 아니라 MM.icAction이 기존 결재·협상 함수를 부른다 (화면과 같은 함수 · 재검증 · 중복 실행 없음) */
    if (o.act && o.act.startsWith('ic:') && MM.icAction) { try { act = MM.icAction(G, c.vars.ev, o.act.slice(3), 'messenger') || { ok: false }; } catch (e) { act = { ok: false, msg: '지금은 처리할 수 없습니다' }; }
      c.log.push({ d, sys: 1, t: act.msg || (act.ok ? '처리했습니다' : '처리하지 못했습니다') }); remember(G, 'ic', { who: c.key, ev: c.vars.ev, act: o.act.slice(3), ok: act.ok ? 1 : 0 });
      if (!act.ok) { if (def.n.fail) enter(G, c, 'fail'); else close(G, c, 'done'); return { ok: true, act, done: c.st !== 'wait' }; } }
    enter(G, c, o.to); return { ok: true, act, done: c.st !== 'wait' };
  };
  MM.cxLater = function (G, iid) { const c = X(G.P).cv.find(z => z.iid === +iid); if (!c) return { ok: false }; c.later = 1; c.seen = 1; return { ok: true }; };
  MM.cxSeen = function (G, iid) { const c = X(G.P).cv.find(z => z.iid === +iid); if (c) c.seen = 1; };
  MM.cxGet = (G, iid) => { const x = X(G.P); return x.cv.find(z => z.iid === +iid) || x.hist.find(z => z.iid === +iid) || null; };
  MM.cxOpenList = G => X(G.P).cv.slice().sort((a, b) => (b.imp - a.imp) || (b.last - a.last));
  MM.cxUnseen = G => X(G.P).cv.filter(c => !c.seen).length;

  /* ═════════ 6. 직접 말 걸기 ═════════ 인물마다 주제(on:'manual'), 같은 사람에게 하루 한 번 */
  MM.cxTopics = function (G, code) {
    const x = X(G.P), p = person(G, code); if (!p) return [];
    /* 게임 행동(분기 승부 신청)이 있는 주제는 늘 보이고, 나머지는 공식 원고가 있으면 공식만 */
    const all = defs().list.filter(df => df.on === 'manual' && df.who === code), hasAct = df => Object.values(df.n).some(nd => (nd.q || []).some(o => o.act));
    return all.filter(hasAct).concat(best(all.filter(df => !hasAct(df)))).map(df => ({ id: df.id, label: df.label || df.title, ok: !!canOpen(G, df) && x.man[p.key] !== G.M.day && !x.cv.some(c => c.key === p.key) }));
  };
  MM.cxTalk = function (G, id) {
    const df = defs().by[id]; if (!df || df.on !== 'manual') return { ok: false, msg: '없는 주제입니다.' }; const x = X(G.P), p = person(G, df.who); if (!p) return { ok: false, msg: '지금 연락할 수 없는 사람입니다.' };
    if (x.man[p.key] === G.M.day) return { ok: false, msg: `${p.name}에게는 오늘 이미 말을 걸었습니다.` };
    if (x.cv.some(c => c.key === p.key)) return { ok: false, msg: `${p.name}와 이어지는 대화가 이미 있습니다.` };
    const c = open(G, df, {}, 'manual'); if (!c) return { ok: false, msg: '지금은 그 이야기를 꺼낼 때가 아닙니다.' }; x.man[p.key] = G.M.day; c.seen = 1; return { ok: true, iid: c.iid };
  };

  /* ═════════ 7. 관계 · 기억 조회 ═════════ */
  MM.cxRel = (G, key) => Object.assign({}, relOf(X(G.P), key));
  MM.cxTags = (G, key) => Object.assign({}, X(G.P).tags[key] || {});
  MM.cxRecall = function (G, key) {
    const { P, M } = G, D = MM.ciState(P), x = X(P), out = [], rk = key.startsWith('rv:') ? key.slice(3) : null;
    if (rk && P.duels && P.duels[rk]) { const r = P.duels[rk]; out.push({ d: (P.duelLog || []).filter(l => l.k === rk).map(l => l.d).pop() || 0, t: `분기 승부 전적 ${r.w}승 ${r.l}패${r.d ? ' ' + r.d + '무' : ''}` }); }
    if (rk && P.rv && P.rv.beat && P.rv.beat[rk]) out.push({ d: 0, t: `순자산으로 ${P.rv.beat[rk]}번 앞질렀음` });
    const T = x.tags[key] || {}, TAGS = MM.CX_TAG_TXT || {};
    for (const t in T) out.push({ d: T[t].d, t: (TAGS[t] || t) + ` (${agoTxt(M.day - T[t].d)})` });
    const conv = x.hist.filter(c => c.key === key); if (conv.length) out.push({ d: conv[conv.length - 1].d1, t: `대화 ${conv.length}번 · 마지막: ${defs().by[conv[conv.length - 1].id] ? defs().by[conv[conv.length - 1].id].title : ''}` });
    if (key.startsWith('fo:') && P.fo && P.fo.mgr && key === 'fo:' + P.fo.mgr.key) {   /* 운용 책임자가 기억하는 일 (js/wealth.js m.mem) */
      const big = v => v >= 1e8 ? (v / 1e8).toFixed(1) + '억원' : Math.round(v / 1e4) + '만원', S = k => (MM.FO_STRATS && MM.FO_STRATS[k] ? MM.FO_STRATS[k].ko : k);
      const T = { raise: x => `연봉 ${x}% 인상을 받아 줌`, raiseNo: x => `연봉 ${x}% 인상 요청을 거절당함`, ignored: () => '연봉 협상에 답을 못 받음', matched: x => `${x}의 이직 제안을 같은 조건으로 붙잡아 줌`, bonus: x => `성과 보수 ${typeof x === 'number' ? big(x) : ''} 받음`, nobonus: () => '성과 보수 없음', stratYes: x => `전략 제안(${S(x)})이 받아들여짐`, stratNo: x => `전략 제안(${S(x)})이 거절됨` };
      for (const e of (P.fo.mgr.mem || []).slice(-6)) if (T[e.k]) out.push({ d: e.d, t: T[e.k](e.x) + ` (${agoTxt(M.day - e.d)})` }); }
    const ign = D.mem.filter(m => m.who === key && m.type === 'conv_missed').length; if (ign) out.push({ d: 0, t: `답하지 않고 지나간 대화 ${ign}번` });
    return out.sort((a, b) => b.d - a.d);
  };
  MM.CX_TAG_TXT = Object.assign(MM.CX_TAG_TXT || {}, { ramen: '진 쪽이 컵라면 사기로 한 말 약속', nickname: '연락처에 「(일시적)」이라고 저장했다고 놀림', sleep: '새벽 「자냐」 연락', phone: '휴대폰 앱 쓰는 법 알려 주겠다고 함', wrongtext: '잘못 보낸 문자 사건', range: '손실 범위를 먼저 정하라는 조언을 받음', alarm: '알람을 세 개 맞춘다는 얘기', umbrella: '우산 컨센서스', blocked: '강태오에게 차단당한 얘기', philosopher: '점심 「아무거나」 철학자 사건', vow: '다음 승부는 이기겠다고 선언함', kimchi: '김치찌개 고집' });
  MM.cxPeople = function (G) {
    const x = X(G.P); return MM.CX_REP.concat(MM.CX_REP.includes('cio') ? [] : ['cio']).map(code =>   /* cio: 패밀리오피스 운용 책임자 — 있을 때만 */ { const p = person(G, code); if (!p) return null; return Object.assign(p, { rel: Object.assign({}, relOf(x, p.key)), last: x.lastC[p.key] == null ? null : x.lastC[p.key], open: x.cv.some(c => c.key === p.key) }); }).filter(Boolean);
  };
  /* 공통 인물 ID 이전: 같은 사람의 키가 바뀌면 관계 · 기억 태그 · 마지막 연락 · 대화 기록 · 대사 엔진 기억(D.mem) · 대화함까지 새 키로 */
  MM.cxRekey = function (G, from, to) {
    if (!from || !to || from === to) return { ok: false, msg: '키가 같거나 비었습니다.' }; const x = X(G.P), D = MM.ciState(G.P);
    const merge = (o, k) => { if (o[from] == null) return; if (o[to] == null) o[to] = o[from]; else if (k === 'rel') { for (const d of DIMS) o[to][d] = Math.max(-50, Math.min(100, (o[to][d] || 0) + (o[from][d] || 0))); o[to].n = (o[to].n || 0) + (o[from].n || 0); } else Object.assign(o[to], o[from]); delete o[from]; };
    merge(x.rel, 'rel'); merge(x.tags, 'tags'); if (x.lastC[from] != null) { x.lastC[to] = Math.max(x.lastC[to] || 0, x.lastC[from]); delete x.lastC[from]; }
    let n = 0; for (const c of x.cv.concat(x.hist)) { if (c.key === from) { c.key = to; if (c.bind) c.bind.key = to; n++; } for (const l of c.log) if (l.who === from) l.who = to; }
    for (const m of D.mem) if (m.who === from) m.who = to; for (const i of D.inbox) if (i.who && i.who.key === from) i.who.key = to;
    return { ok: true, n };
  };

  /* ═════════ 8. 먼저 연락 ═════════ 실제 상태만 읽는다 */
  /* 내용 우선순위: GPT 공식 원고 > GPT 프로토타입 > Claude 임시 대사 */
  const RANK = { official: 2, pilot: 1, temp: 0 }, rank = df => RANK[df.src] != null ? RANK[df.src] : 0;
  MM.cxRank = rank;
  const best = L => { if (!L.length) return L; const top = Math.max(...L.map(rank)); return L.filter(df => rank(df) === top); };
  /* 고르기 (8.6.39): 공식 원고 우선 → 덜 쓴 대화 → 조건이 더 구체적인 대화(관계 · 기억 · 상황을 보는 대화가 아무 때나 되는 대화보다 먼저) → 해시 */
  const spec = df => { const n = df.need || {}; return Object.keys(n).length + (n.rel ? Object.keys(n.rel).length : 0); };
  function pickDef(G, on, code, vars, salt, o) {
    let L = best(defs().list.filter(df => df.on === on && (code == null || df.who === code)).filter(df => canOpen(G, df, vars, o))); if (!L.length) return null;
    const x = X(G.P), lo = Math.min(...L.map(df => x.useN[df.id] || 0)); L = L.filter(df => (x.useN[df.id] || 0) === lo);
    const hi = Math.max(...L.map(spec)); L = L.filter(df => spec(df) === hi);
    return L[h32(G.M.seed, G.M.day, on, code, salt || '', L.length) % L.length];
  }
  /* 다른 엔진에서 대화를 부른다: MM.cxEmit(G, on, { bind, code, vars, imp, inst }). 같은 inst는 한 번만. 받을 원고가 없으면 아무 일도 없다 */
  MM.cxEmit = function (G, on, o) { if (!ONS[on]) return { ok: false, msg: '등록하지 않은 발동: ' + on }; o = o || {}; const x = X(G.P), k = on + ':' + (o.inst != null ? o.inst : G.M.day + ':' + ((o.bind && o.bind.key) || o.code || ''));
    if (x.mk[k]) return { ok: false, msg: '이미 보낸 발동' }; x.mk[k] = G.M.day; x.emit.push({ on, code: o.code || null, bind: o.bind || null, vars: o.vars || {}, imp: o.imp == null ? 1 : o.imp }); if (!inAdv) flush(G, true); return { ok: true }; };
  let inAdv = false;
  const ret = (c, n) => c.length > n ? c[c.length - 1] / c[c.length - 1 - n] - 1 : 0;
  /* ── INNER CIRCLE 6차 세션 코드(8.6.15 CIO MESSENGER) 그대로 ── */
  const STRAT_KO = k => (MM.FO_STRATS && MM.FO_STRATS[k] ? MM.FO_STRATS[k].ko : null);
  const bigW = v => { if (v == null || !isFinite(v)) return null; const a = Math.abs(v), s = v < 0 ? '-' : ''; return a >= 1e12 ? s + (a / 1e12).toFixed(2) + '조원' : a >= 1e8 ? s + (a / 1e8).toFixed(a >= 1e10 ? 0 : 1) + '억원' : s + Math.round(a / 1e4).toLocaleString('ko-KR') + '만원'; };
  const pctW = (v, sign) => v == null || !isFinite(v) ? null : (sign && v > 0 ? '+' : '') + (v * 100).toFixed(1) + '%';
  function icVars(G, e) {
    const D = e.data || {}, A = G.M.assets, v = { ev: e.id };
    if (e.kind === 'fo.trade.ask') Object.assign(v, { sym: A[D.sym] ? A[D.sym].ko : null, side: D.side === 'buy' ? '매수' : '매도', amt: bigW(D.amt) });
    if (e.kind === 'fo.priv.propose') Object.assign(v, { name: D.name, amt: bigW(D.amt), score: D.score != null ? Math.round(D.score) : null, follow: D.follow ? 1 : null });
    if (e.kind === 'fo.re.propose') Object.assign(v, { name: D.name, amt: bigW(D.amt), buy: D.side === 'buy' ? 1 : null, sell: D.side === 'sell' ? 1 : null });
    if (e.kind === 'fo.raise.ask') Object.assign(v, { pct: D.pct != null ? D.pct + '%' : null, pay: bigW(D.pay), renew: D.renew ? 1 : null });
    if (e.kind === 'fo.offer') Object.assign(v, { who: D.who, pay: bigW(D.pay) });
    if (e.kind === 'fo.strat.suggest') Object.assign(v, { from: STRAT_KO(D.from), to: STRAT_KO(D.to), dd: pctW(D.dd), r63: pctW(D.r63, 1), insist: D.insist ? 1 : null });
    if (e.kind === 'fo.alert') Object.assign(v, { dd: pctW(D.dd), limit: pctW(D.limit) });
    if (e.kind === 'fo.perf') Object.assign(v, { ret: pctW(D.ret, 1), bench: pctW(D.bench, 1) });
    if (e.kind === 'fo.quit.intent') Object.assign(v, { sat: D.sat });
    if (e.kind === 'fo.bonus') Object.assign(v, { amt: bigW(D.amt), alpha: pctW(D.alpha, 1) });
    if (e.kind === 'fo.contract') Object.assign(v, { until: MM.dateOf ? MM.dateOf(D.until) : null });
    for (const k in v) if (v[k] == null) delete v[k]; return v;
  }
  /* 새 사건 → 연락 후보 (커서 x.icSeen: 연락을 꺼 둔 동안의 사건도 넘겨서, 다시 켰을 때 밀린 연락이 쏟아지지 않게 · 한 달 지난 사건은 연락하지 않는다) */
  function icScan(G, x) {
    if (!G.P.icev) return [];   /* 사건 기록이 없는 판은 상태를 건드리지 않는다 (저장 결과 그대로) */
    const L = G.P.icev.list || [], out = [], m = G.P.fo && G.P.fo.mgr; if (x.icSeen == null) x.icSeen = 0;
    for (const e of L) { if (e.id <= x.icSeen) continue; x.icSeen = e.id; if (G.M.day - e.d > 21 || IC_TALK[e.kind] == null || e.done || !m || !e.who || e.who.key !== m.key) continue;
      out.push({ on: icOn(e.kind), vars: icVars(G, e), imp: IC_TALK[e.kind] }); }
    return out;
  }
  /* 화면에서 이미 처리됐거나 기한이 지난 결재, 책임자가 바뀐 대화는 닫는다 */
  function icClose(G, x, d) {
    const m = G.P.fo && G.P.fo.mgr;
    for (const c of x.cv.slice()) { if (!c.key.startsWith('fo:')) continue;
      if (!m || c.key !== 'fo:' + m.key) { c.log.push({ d, sys: 1, t: '책임자가 바뀌어 끝난 대화' }); close(G, c, 'missed'); continue; }
      const e = c.vars && c.vars.ev != null ? icEv(G, c.vars.ev) : null; if (!e || !e.done || c.st !== 'wait' || e.done.by === 'messenger') continue;
      c.log.push({ d, sys: 1, t: e.done.by === 'screen' ? `FAMILY OFFICE 화면에서 처리됨 (${e.done.act === 'approve' || e.done.act === 'accept' || e.done.act === 'match' ? '승인' : '거절'})` : '기한이 지나 지나간 일' }); close(G, c, e.done.by === 'screen' ? 'done' : 'missed'); }
  }
  MM.cxIcVars = icVars;
  /* 저장 호환: 원고 개정으로 대화나 노드가 없어졌으면(manifest retired) 열린 대화를 조용히 닫는다 — 기록 · 관계 · 기억은 남긴다 */
  function sweep(G) { const x = X(G.P), d = G.M.day, X0 = defs(); for (const c of x.cv.slice()) { const df = X0.by[c.id]; if (df && df.n[c.node]) continue; c.log.push({ d, sys: 1, t: '원고가 바뀌어 닫힌 대화' }); close(G, c, 'retired'); }
    if (d % 63 === 0) for (const k in x.mk) if (d - x.mk[k] > 504) delete x.mk[k]; }   // 같은 발동 막기 기록은 2년이 지나면 지운다(저장 용량)
  MM.cxSweep = sweep;
  function daily(G) {
    const { P, M } = G, x = X(P), L = lvl(P), d = M.day, D = MM.ciState(P); sweep(G);
    /* 오래 답하지 않은 대화: 한 번 재촉, 그래도 없으면 지나간 대화로 */
    for (const c of x.cv.slice()) {
      if (d - c.last >= EXPIRE_AFTER) { c.log.push({ d, sys: 1, t: '답하지 않고 지나간 대화' }); bump(x, c.key, { grudge: 2, aff: -1 }); close(G, c, 'missed'); continue; }
      if (!c.nudged && d - c.last >= NUDGE_AFTER && c.key !== 'grp:rivals') { const def = defs().by[c.id], code = c.key.startsWith('rv:') ? c.key.slice(3) : def ? def.who : 'chief', n = defs().nudge[code]; if (n && n.length) { c.log.push({ d, who: c.key, nm: c.name, t: n[h32(M.seed, c.iid) % n.length] }); c.nudged = 1; c.seen = 0; } }
    }
    const cands = [], add = (on, code, vars, imp, why) => cands.push({ on, code, vars, imp, why });
    /* 시장: 대사 엔진과 같은 기준을 직접 계산한다(대사 한 줄이 안 나온 날에도 감지) */
    const c = M.idx && M.idx.ALL && M.idx.ALL.c;
    if (c && c.length > 25) {
      if ((ret(c, 1) <= -0.03 || ret(c, 10) <= -0.08) && (x.crashD == null || d - x.crashD >= 30)) { x.crashD = d; const g05 = D.inbox.some(i => i.kind === 'group' && i.id === 'MM-KO-G05' && i.d === d); add(g05 ? 'group_g05' : 'crash_grp', 'grp', {}, g05 ? 2 : 1); add('crash', null, {}, 1); }
      else if (ret(c, 21) >= 0.08 && (x.rallyD == null || d - x.rallyD >= 60)) { x.rallyD = d; add('rally_grp', 'grp', {}, 1); add('rally', null, {}, 0); }
    }
    for (const f of P.feed || []) { if (f.d !== d) continue;
      if (f.t === 'up') add('rank_lost', f.k, {}, 2); else if (f.t === 'down') add('rank_won', f.k, {}, 2);
      else if (f.t === 'dW' || f.t === 'dL' || f.t === 'dD') { const r = (P.duels || {})[f.k] || { w: 0, l: 0 }; add('duel_end', f.k, Object.assign({ w: r.w, l: r.l }, f.t === 'dL' ? { won: 1 } : f.t === 'dW' ? { lost: 1 } : {}), 2); }
      else if (f.t === 'sell' && f.ret >= 0.25 && M.assets[f.sym]) add('rv_bigwin', f.k, { sym: M.assets[f.sym].ko, ret: '+' + Math.round(f.ret * 100) + '%' }, 1);
    }
    if ((d - (P.startDay || 0)) % 5 === 0 && MM.wealth) { const w = MM.wealth(P, M).total; x.nw.push(w); if (x.nw.length > 13) x.nw.shift();
      const pk = Math.max(...x.nw); if (x.nw.length >= 5 && pk > 0 && w < pk * 0.85 && (x.dropD == null || d - x.dropD >= 63)) { x.dropD = d; add('my_drop', null, { drop: Math.round((1 - w / pk) * 100) + '%' }, 2); } }
    /* INNER CIRCLE 사건 → 지금의 운용 책임자(cio)가 연락. 연락을 꺼 둔 동안에도 커서는 넘긴다(다시 켰을 때 쏟아지지 않게) */
    icClose(G, x, d); for (const k of icScan(G, x)) add(k.on, 'cio', k.vars, k.imp, 'ic');
    for (const f of x.flw.filter(z => z.at <= d)) { const df = defs().by[f.id]; if (df) cands.push({ def: df, vars: f.vars, imp: df.imp || 0, why: 'follow', o: f.bind ? { bind: f.bind } : null }); }
    x.flw = x.flw.filter(z => z.at > d);
    for (const e of x.emit) cands.push({ on: e.on, code: e.code, vars: e.vars, imp: e.imp, why: 'emit', o: e.bind ? { bind: e.bind, icev: e.icev } : null }); x.emit = [];
    if (!L.open) return;
    if (L.p > 0) {
      for (const code of MM.CX_REP) { const p = person(G, code); if (!p || x.cv.some(c => c.key === p.key)) continue; if (x.lastC[p.key] != null && d - x.lastC[p.key] < IDLE_GAP) continue;
        if (u01(M.seed, d, code, 'idle') >= L.p * (REP2.includes(code) ? 0.5 : 1)) continue; const cb = pickDef(G, 'callback', code, {}, 'cb'); if (cb) cands.push({ def: cb, vars: {}, imp: cb.imp || 0, why: 'callback' }); else add('idle', code, {}, 0); }
      if (u01(M.seed, d, 'grp', 'idle') < L.p / 3) add('group_idle', 'grp', {}, 0);
    }
    run(G, cands);
  }
  function run(G, cands) {
    const x = X(G.P), L = lvl(G.P), d = G.M.day; if (!L.open) return; cands.sort((a, b) => b.imp - a.imp);
    if (x.cnt.d !== d) x.cnt = { d, n: 0 };
    for (const k of cands) {
      if (k.imp < L.imp) continue; if (k.imp < 2 && x.cnt.n >= L.day) continue;
      const def = k.def || pickDef(G, k.on, k.code, k.vars, '', k.o); if (!def) continue;
      if (x.cv.length >= L.open) {   // 꽉 찼다: 이번 것이 더 중요하면 덜 중요한 대화를 지나간 대화로 넘긴다 — 긴 시간 건너뛰기에도 열린 대화 수는 넘지 않는다
        const low = x.cv.filter(c => c.imp < k.imp).sort((a, b) => a.imp - b.imp || a.last - b.last)[0]; if (!low) continue; low.log.push({ d, sys: 1, t: '더 급한 연락에 밀려 지나간 대화' }); close(G, low, 'missed'); }
      if (open(G, def, k.vars, k.why, k.o)) x.cnt.n++;
    }
  }
  function flush(G) { const x = X(G.P), E = x.emit; x.emit = []; run(G, E.map(e => ({ on: e.on, code: e.code, vars: e.vars, imp: e.imp, why: 'emit', o: e.bind ? { bind: e.bind } : null }))); }
  MM.cxDaily = daily;

  /* ═════════ 9. 엔진에 붙이기 ═════════ 기존 대사 엔진 다음에 읽기만 한다 */
  const adv0 = MM.advance;
  MM.advance = function (G) { inAdv = true; let res; try { res = adv0(G); } finally { inAdv = false; } try { daily(G); } catch (e) { (G.P.dlgErr = G.P.dlgErr || []).push('cx ' + String(e && e.message || e).slice(0, 150)); if (G.P.dlgErr.length > 5) G.P.dlgErr.shift(); } return res; };
  /* 공식 원고 사건의 답장 뒤에 이어지는 대화 (on:'after_event', ev, ch, x_bind) */
  const ans0 = MM.ciAnswer;
  MM.ciAnswer = function (G, iid, n) {
    const D = MM.ciState(G.P), p = D.pend.find(z => z.iid === +iid), r = ans0(G, iid, n);
    try { if (r && r.ok && p && lvl(G.P).open) { const L = defs().list.filter(z => z.on === 'after_event' && z.ev === p.id && z.ch === +n).sort((a, b) => rank(b) - rank(a));   // 공식 확장이 먼저, 없으면 임시
      for (const df of L) { let o = null;
        if (df.x_bind) { const s = p.map && p.map[df.x_bind]; if (!s || !s.key) continue; o = { bind: { key: s.key, name: s.name, src: s.src, role: s.role || null } }; }   // 사건에서 실제로 답한 그 사람
        const c = open(G, df, {}, 'after_event', o); if (c) { r.cx = c.iid; break; } } } } catch (e) { }
    return r;
  };
  /* 기존 빈도 설정(모두 · 중요한 사건만 · 받지 않음)을 바꾸면 이쪽 등급도 맞춘다 */
  const freq0 = MM.ciSetFreq;
  MM.ciSetFreq = function (G, f) { const r = freq0(G, f); if (r && r.ok) X(G.P).lv = FROM_FREQ[f] || 'norm'; return r; };
})(typeof window !== 'undefined' ? window : globalThis);
