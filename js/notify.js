/* MARKET MASTERS — 알림 전달 계층 (A · H-07 · QA-09, 8.6.39 알림·결정 세션)
   원칙: 사건 발생과 알림 전달을 분리한다. 엔진은 지금처럼 res.out · P.alerts · P.dlg.inbox에 사건을 남기고,
   이 파일은 그 기록을 읽어 등급을 매기고, 같은 원인끼리 묶고, 받을지 · 띄울지만 정한다. 어떤 사건도 지우거나 막지 않는다.

   등급 MM.NTF_LV (높은 순)
     CRITICAL  즉각 대응이 필요한 위기 — 끌 수 없다. 시간 진행을 멈추는 사건, 파산 · 압류 · 위협 같은 손실
     IMPORTANT 중요한 의사결정 · 기한 — 결정 대기, 속보, 손실 경고
     NORMAL    일반 경영 · 투자 소식
     SOCIAL    인간관계 · 일상 대화 (메신저 · 대사)
     DIGEST    요약으로 충분한 정보 — 체결 · 배당 · 시세 움직임 · 자동 처리

   다른 엔진이 등급을 직접 정하려면 out 항목에 lv: 'IMPORTANT' 같은 값을 넣는다(넣지 않으면 아래 규칙).
   NPC 쪽은 MM.ntfNpcLevel(G, inboxItem) → 등급 | null 하나만 정의한다(없어도 동작).
   상태: P.ntf = { seq, items[], cfg, dn(가져간 대화 순번), brief(비서 브리핑 날) } — 옛 저장에는 없고 처음 쓸 때 만든다. 항목은 최근 300개만 둔다. */
(function (root) {
  'use strict';
  const MM = root.MM;
  const LV = (MM.NTF_LV = ['CRITICAL', 'IMPORTANT', 'NORMAL', 'SOCIAL', 'DIGEST']);
  MM.NTF_KO = { CRITICAL: '긴급', IMPORTANT: '중요', NORMAL: '일반', SOCIAL: '사람', DIGEST: '요약' };
  MM.NTF_CAT = { market: '투자', biz: '사업', wealth: '자산 · 생활', people: '사람', office: '비서실', academy: '대학 · 연구', risk: '세무 · 안전', career: '성장', world: '세계', system: '시스템' };
  const MAX = 300, MERGE_DAYS = 10, MUTE_N = 3, MUTE_DAYS = 30;
  const DEF = () => ({ toast: { CRITICAL: 1, IMPORTANT: 1, NORMAL: 1, SOCIAL: 0, DIGEST: 0 }, cat: {}, quiet: 1, dec: 'urgent', sec: 1 });
  const st = (MM.ntfState = P => { if (!P.ntf) P.ntf = { seq: 0, items: [], cfg: DEF(), dn: P.dlg ? P.dlg.seq || 0 : 0, brief: 0 }; const c = P.ntf.cfg, d = DEF(); for (const k in d) if (c[k] === undefined) c[k] = d[k]; return P.ntf; });
  const rank = lv => LV.indexOf(lv);

  /* ── 분야 */
  const K_MARKET = new Set(['mkt', 'fill', 'div', 'move', 'news', 'auto', 'duel', 'rumor', 'rank', 'rival', 'earn', 'crash', 'fund', 'port', 'bond', 'macro']);
  const K_BIZ = new Set(['biz', 'board', 'store', 'b_', 'tal', 'tech', 'deal', 'mna', 'exit', 'corp', 'incorp', 'startup', 'supply', 'solo', 'tutor', 'freel']);
  const K_WEALTH = new Set(['life', 'shop', 'lx', 'estate', 'prop', 'art', 'mansion', 'villa', 'priv']);
  const K_OFFICE = new Set(['office', 'fo', 'appt', 'offi']);
  const K_ACAD = new Set(['acad', 'univ', 'campus', 'research', 'study']);
  const K_RISK = new Set(['risk', 'tax', 'threat', 'safe', 'vuln', 'trust']);
  const K_CAREER = new Set(['lv', 'ach', 'first', 'tier']);
  function catOf(e) {
    if (e.cat && MM.NTF_CAT[e.cat]) return e.cat; const k = e.k || '';
    if (e.go === 'tax' || K_RISK.has(k)) return 'risk';
    if (e.bid || e.tid || K_BIZ.has(k) || /^b_/.test(k)) return 'biz';
    if (K_OFFICE.has(k) || e.go === 'office') return 'office';
    if (K_ACAD.has(k) || e.go === 'academy') return 'academy';
    if (K_WEALTH.has(k) || e.go === 'life' || e.go === 'shop') return 'wealth';
    if (K_CAREER.has(k)) return 'career';
    if (e.sym || e.nid || e.rid || K_MARKET.has(k) || k === 'dec') return 'market';
    const m = e.m || '';
    if (/^\[|회사|매장|점포|가맹|제품|공장|직원|CEO|이사회|상장/.test(m)) return 'biz';
    if (/비서|집사|책임자|패밀리오피스|경호/.test(m)) return 'office';
    if (/대학|교수|학생|연구|특허|논문/.test(m)) return 'academy';
    if (/세금|세무|국세|위협|협박|경호|소송/.test(m)) return 'risk';
    if (/레벨|칭호|업적|경험치/.test(m)) return 'career';
    if (/저택|요트|경매|컬렉션|부동산|쇼핑/.test(m)) return 'wealth';
    return 'world';
  }
  /* ── 등급: 사건의 성격과 플레이어에게 미치는 영향 */
  const CRIT = /파산|부도|상장 ?폐지|압류|해킹|납치|협박|횡령|적대적|경영권|체포|구속|세무조사|화재|폭발|붕괴|자금(이)? ?(바닥|부족)|현금(이)? ?부족|연체|유동성 위기|강제 (매도|청산)|반대매매|청산됐|살해|테러/;
  const ROUTINE = /체결|배당|이자|입금|결산|매수 완료|매도 완료|자동투자|적립|출시|새 컬렉션|더 낼 세금이 없/;
  const held = (G, sym) => !!(G && sym && G.P.pos && G.P.pos[sym]);
  const symsOf = (G, e) => { if (e.sym) return [e.sym]; if (G && e.nid) { const n = G.M.news.find(x => x.id === e.nid); if (n && n.syms) return n.syms; } return []; };
  function levelOf(e, cat, G) {
    if (e.lv && rank(e.lv) >= 0) return e.lv; const m = e.m || '', k = e.k || '', ss = symsOf(G, e), mine = !ss.length || ss.some(x => held(G, x));
    if (e.pause && (e.t === 'bad' || CRIT.test(m)) && mine) return 'CRITICAL';
    if (e.t === 'bad' && CRIT.test(m) && cat !== 'market') return 'CRITICAL';
    if (k === 'dec' || e.pause) return 'IMPORTANT';
    if (e.t === 'brk') return mine ? 'IMPORTANT' : 'NORMAL';   // 내 보유와 무관한 회사의 속보는 일반
    if (['div', 'fill', 'auto', 'move', 'mkt', 'week'].includes(k) || ROUTINE.test(m)) return 'DIGEST';
    if (k === 'news') return ss.length && mine ? 'NORMAL' : 'DIGEST';
    if (k === 'rival' || k === 'rank') return 'NORMAL';
    if (e.t === 'bad') return cat === 'market' && !mine ? 'NORMAL' : 'IMPORTANT';
    if (cat === 'people') return 'SOCIAL';
    return 'NORMAL';
  }
  MM.ntfClass = function (e, G) { const cat = catOf(e); return { lv: levelOf(e, cat, G), cat }; };
  /* 같은 원인 키: 분야 + 대상 + 숫자를 지운 문장 앞부분. 금액 · 날짜만 다른 반복은 한 줄로 묶인다 */
  const norm = m => String(m || '').replace(/[0-9][0-9,.]*\s*(%|원|억|만|조|주|건|일|개월|년|위|배|명|곳|개)?/g, '#').replace(/[「」'"]/g, '').replace(/\s+/g, ' ').trim().slice(0, 48);
  const keyOf = (e, cat) => [cat, e.bid || e.sym || e.tid || e.who || e.go || '', e.act || '', norm(e.m)].join('|');
  /* 바로 가기: 화면의 기존 단추 동작을 그대로 쓴다 */
  function goOf(e, cat) {
    if (e.nid) return { act: 'openNews', id: e.nid }; if (e.rid) return { act: 'openRumor', id: e.rid }; if (e.dq) return { act: 'decOpen', id: e.dq }; if (e.did) return { act: 'openDec', id: e.did };
    if (e.tid) return { act: 'talProf', id: e.tid }; if (e.bid) return { act: 'openBiz', id: e.bid }; if (e.sym) return { act: 'go', sym: e.sym };
    if (e.talk) return { act: 'nav', v: 'talk' }; if (e.go) return { act: 'nav', v: e.go, tab: e.tab || null };
    const V = { market: 'portfolio', biz: 'business', wealth: 'wealth', office: 'office', academy: 'academy', risk: 'tax', people: 'talk', career: 'career' }; return V[cat] ? { act: 'nav', v: V[cat] } : null;
  }

  /* ── 받기: 사건 목록을 알림함에 넣는다. 반환값은 이번에 새로 생기거나 갱신된 항목(띄울지 판단용) */
  function put(G, e, out) {
    const P = G.P, N = st(P), d = G.M.day, { lv, cat } = MM.ntfClass(e, G), g = keyOf(e, cat);
    let it = null; for (let i = N.items.length - 1; i >= 0 && i >= N.items.length - 80; i--) { const x = N.items[i]; if (x.g === g && d - x.d <= MERGE_DAYS) { it = x; break; } }
    if (it) {   // 같은 원인 반복 — 묶는다. 등급은 더 높은 쪽
      it.n++; it.d = d; it.m = e.m; if (rank(lv) < rank(it.lv)) it.lv = lv; it.hist = (it.hist || []).concat(d).filter(x => d - x <= MUTE_DAYS).slice(-12);
      const muted = N.cfg.quiet && it.lv !== 'CRITICAL' && it.hist.length >= MUTE_N; it.mute = muted ? 1 : 0; if (!muted) it.read = 0;
      out.push({ it, merged: 1 }); return;
    }
    it = { id: ++N.seq, d, lv, cat, m: e.m, n: 1, g, go: goOf(e, cat), read: 0, hist: [d] }; if (e.who) it.who = e.who; N.items.push(it);
    if (N.items.length > MAX) { const i = N.items.findIndex(x => x.lv !== 'CRITICAL' && (x.read || rank(x.lv) >= 3)); N.items.splice(i >= 0 ? i : 0, 1); }
    out.push({ it, merged: 0 });
  }
  /* 메신저 · 대사함(P.dlg.inbox)에서 새로 온 것만 가져온다 — NPC 엔진 파일은 고치지 않는다 */
  function npcLevel(G, x) {
    if (MM.ntfNpcLevel) { try { const v = MM.ntfNpcLevel(G, x); if (v && rank(v) >= 0) return v; } catch (e) { } }
    if (x.kind === 'event' || x.kind === 'arc') return x.imp ? 'IMPORTANT' : 'NORMAL'; return 'SOCIAL';
  }
  function pullNpc(G, out) {
    const P = G.P, N = st(P), D = P.dlg; if (!D || !D.inbox) return; const fresh = D.inbox.filter(x => x.n > N.dn); if (!fresh.length) return; N.dn = Math.max(N.dn, ...fresh.map(x => x.n));
    for (const x of fresh) { const who = x.who && x.who.name ? x.who.name : x.kind === 'group' ? '단체 대화' : ''; const t = x.title || x.text || x.t || (x.kind === 'conv' ? '새 대화' : '새 메시지');
      put(G, { m: who ? `${who} — ${t}` : t, lv: npcLevel(G, x), cat: 'people', who: x.who && x.who.key ? x.who.key : who || null, act: x.act || x.kind || '', talk: 1 }, out); }
  }
  MM.ntfIngest = function (G, evs) {
    const out = []; for (const e of evs || []) { if (!e || !e.m) continue; put(G, e, out); } pullNpc(G, out); brief(G, out);
    const N = st(G.P), sec = MM.ntfSecretary(G);
    if (sec && N.cfg.sec) for (const o of out) if (!o.it.read && (o.it.lv === 'DIGEST' || o.it.lv === 'SOCIAL')) { o.it.read = 1; o.it.sec = 1; }   // 비서실이 분류해 요약으로 넘긴다
    return out.map(o => Object.assign({ toast: wants(N, o) }, o));
  };
  function wants(N, o) { const it = o.it, c = N.cfg; if (it.lv === 'CRITICAL') return true; if (it.mute) return false; if (c.cat[it.cat] === 0) return false; return !!c.toast[it.lv]; }

  /* ── 비서실: 비서 · 비서실장이 있으면 일상 · 요약 알림을 대신 읽어 두고, 한 달마다 브리핑을 올린다 */
  MM.ntfSecretary = function (G) { const O = G.P.office; if (!O || !O.staff) return null; const s = O.staff.find(x => x.role === 'chief' && !x.leave) || O.staff.find(x => x.role === 'sec' && !x.leave); return s ? { name: s.name, role: s.role === 'chief' ? '비서실장' : '비서' } : null; };
  function brief(G, out) {
    const N = st(G.P), d = G.M.day, sec = MM.ntfSecretary(G); if (!sec || !N.cfg.sec) return; if (!N.brief) { N.brief = d; return; } if (d - N.brief < 21) return; N.brief = d;
    const D = MM.ntfDigest(G, 21), dq = (G.P.dq || []).length;
    put(G, { m: `${sec.role} ${sec.name}의 월간 브리핑 — 긴급 ${D.by.CRITICAL} · 중요 ${D.by.IMPORTANT} · 일반 ${D.by.NORMAL} · 사람 ${D.by.SOCIAL} · 요약 ${D.by.DIGEST}건${dq ? ` · 미룬 결정 ${dq}건` : ''}`, lv: 'NORMAL', cat: 'office', go: 'ntf' }, out);
  }

  /* ── 조회 · 읽음 · 요약 · 설정 */
  MM.ntfList = function (G, f) {
    f = f || {}; const N = st(G.P); let L = N.items.slice().reverse();
    if (f.imp) L = L.filter(x => rank(x.lv) <= 1); if (f.lv) L = L.filter(x => x.lv === f.lv); if (f.cat) L = L.filter(x => x.cat === f.cat); if (f.unread) L = L.filter(x => !x.read);
    return L.slice(0, f.max || 200);
  };
  MM.ntfUnread = function (G) { const N = st(G.P), r = { all: 0, CRITICAL: 0, IMPORTANT: 0, NORMAL: 0, SOCIAL: 0, DIGEST: 0 }; for (const x of N.items) if (!x.read) { r.all++; r[x.lv]++; } return r; };
  MM.ntfRead = function (G, id) { const N = st(G.P); let n = 0; for (const x of N.items) if (!x.read && (id === 'all' || x.id === +id || (typeof id === 'object' && id.lv && x.lv === id.lv))) { x.read = 1; n++; } return { ok: true, n, msg: n ? `${n}건을 읽음으로 표시했습니다` : '새 알림이 없습니다' }; };
  /* 일간(1) · 주간(5) · 월간(21) 요약: 등급 · 분야별 건수, 먼저 볼 것, 많이 반복된 것 */
  MM.ntfDigest = function (G, span) {
    const N = st(G.P), d = G.M.day, L = N.items.filter(x => x.d > d - span), by = { CRITICAL: 0, IMPORTANT: 0, NORMAL: 0, SOCIAL: 0, DIGEST: 0 }, cat = {};
    for (const x of L) { by[x.lv] += x.n; cat[x.cat] = (cat[x.cat] || 0) + x.n; }
    const top = L.filter(x => rank(x.lv) <= 1).sort((a, b) => rank(a.lv) - rank(b.lv) || b.d - a.d).slice(0, 8), rep = L.filter(x => x.n > 1).sort((a, b) => b.n - a.n).slice(0, 5);
    return { span, from: d - span + 1, to: d, total: L.reduce((s, x) => s + x.n, 0), lines: L.length, by, cat, top, rep, sec: MM.ntfSecretary(G), unread: L.filter(x => !x.read).length };
  };
  MM.ntfCfg = function (G, patch) {
    const c = st(G.P).cfg; patch = patch || {};
    if (patch.toast) for (const k in patch.toast) if (k !== 'CRITICAL' && rank(k) >= 0) c.toast[k] = patch.toast[k] ? 1 : 0;
    if (patch.cat) for (const k in patch.cat) if (MM.NTF_CAT[k]) { if (patch.cat[k]) delete c.cat[k]; else c.cat[k] = 0; }
    if (patch.quiet != null) c.quiet = patch.quiet ? 1 : 0; if (patch.sec != null) c.sec = patch.sec ? 1 : 0;
    if (patch.dec && ['urgent', 'all'].includes(patch.dec)) c.dec = patch.dec;
    return { ok: true, msg: '알림 설정을 바꿨습니다', cfg: c };
  };
  /* 저장 점검: 순번 중복 · 등급 값 */
  MM.ntfAudit = function (G) { const N = G.P.ntf, e = []; if (!N) return e; const ids = new Set(); for (const x of N.items) { if (ids.has(x.id)) e.push('알림 순번 중복 ' + x.id); ids.add(x.id); if (rank(x.lv) < 0) e.push('알 수 없는 등급 ' + x.lv); } if (N.items.length > MAX) e.push('알림함이 상한을 넘음'); return e; };
})(typeof window !== 'undefined' ? window : globalThis);
