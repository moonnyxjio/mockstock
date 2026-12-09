/* MARKET MASTERS — CHARACTER PROFILE & DISCOVERY (2026-12-09, NPC 대화 세션)
   인물의 숨겨진 성격 · 취향 · 습관을 대화로 「발견」한다. 글은 js/cx-profile-text.js(MM.CXP), 명세는 docs/content/CHARACTER_PROFILES.md.
   - 발견 조건: 플레이어가 그 대화의 그 노드를 실제로 지나감(MM.cxOpen · MM.cxReply를 감싸 지난 노드를 계산) 또는 그 사람에게 기억 태그가 남음.
   - 저장: 대사 계층 MM.ciState(P).pf = { v: 1, k: { 인물키: { 사실id: 발견한 날 } } } — 대화 기록(80개 제한)이 지워져도 발견은 남는다.
   - 미발견 사실은 개수만 알려 주고 내용은 어디에도 내보내지 않는다(MM.cxProfile 결과에 글이 없음).
   - 다른 엔진 파일은 고치지 않는다: talk.js의 공개 함수 두 개를 감싸고, people.js의 MM.hfHook.view에 결과를 붙인다.
     index.html에서 people-econ.js 뒤(hfHook이 생긴 다음). MM.advance는 감싸지 않는다. */
(function (root) {
  const MM = root.MM || (root.MM = {});
  if (!MM.cxOpen || !MM.cxReply || !MM.cxDefs) return;
  const TXT = () => MM.CXP || {}, FRESH = 21;
  const st = P => { const D = MM.ciState(P); if (!D.pf || D.pf.v !== 1) D.pf = { v: 1, k: {} }; return D.pf; };
  /* 대화 id → [{ code, fact, node }] 색인 (글 파일이 바뀌면 다시) */
  let IX = null, IXsrc = null;
  function index() {
    const T = TXT(); if (IX && IXsrc === T) return IX; IX = {}; IXsrc = T;
    for (const code in T) for (const f of T[code]) for (const [cid, nid] of f.u || []) (IX[cid] = IX[cid] || []).push({ code, f, nid });
    return IX;
  }
  /* 인물 키 ↔ 화자 코드: 라이벌은 rv:<코드>, 비서실장은 지금 그 자리에 있는 사람 */
  function keyOf(G, code) { const p = MM.cxPerson(G, code); return p ? p.key : null; }
  function codeOf(G, key) {
    if (!key) return null; const T = TXT();
    for (const code in T) { if (code === 'chief') continue; if (keyOf(G, code) === key) return code; }
    if (T.chief && keyOf(G, 'chief') === key) return 'chief';
    return null;
  }
  function chain(def, nid) { const out = []; let k = 0; while (nid && def.n[nid] && k++ < 16) { out.push(nid); nid = def.n[nid].go || null; } return out; }
  function mark(G, key, fid) { if (!key) return; const S = st(G.P), m = S.k[key] || (S.k[key] = {}); if (m[fid] == null) m[fid] = G.M.day; }
  function visit(G, c, nodes) {
    const hits = index()[c.id]; if (!hits) return;
    for (const h of hits) if (nodes.includes(h.nid)) mark(G, h.code === 'chief' ? (c.bind && c.bind.key) || keyOf(G, 'chief') : keyOf(G, h.code), h.f.id);
  }
  const _open = MM.cxOpen;
  MM.cxOpen = function (G, id) {
    const c = _open.apply(this, arguments);
    try { const def = c && MM.cxDefs().by[c.id]; if (def) visit(G, c, chain(def, def.start)); } catch (e) { (G.P.dlgErr = G.P.dlgErr || []).push('cxp:' + e.message); }
    return c;
  };
  const _reply = MM.cxReply;
  MM.cxReply = function (G, iid, i) {
    let pre = null;
    try { const c = MM.cxGet(G, iid), def = c && MM.cxDefs().by[c.id], nd = def && def.n[c.node], q = nd && nd.q && nd.q[i]; if (q) pre = { c, nodes: chain(def, q.to) }; } catch (e) { pre = null; }
    const r = _reply.apply(this, arguments);
    if (r && r.ok && pre) try { visit(G, pre.c, pre.nodes); } catch (e) { (G.P.dlgErr = G.P.dlgErr || []).push('cxp:' + e.message); }
    return r;
  };
  /* 엔진이 스스로 연 대화(일상 연락 · 사건 뒤 · 사람 탭)는 MM.cxOpen을 거치지 않는다 — 볼 때 열린 · 지난 대화의 시작 노드와 현재 노드를 훑는다 */
  function scan(G) { const D = MM.ciState(G.P), x = D.x; if (!x) return; const by = MM.cxDefs().by;
    for (const c of (x.cv || []).concat(x.hist || [])) { const def = by[c.id]; if (!def || !index()[c.id]) continue; visit(G, c, chain(def, def.start).concat(c.node ? chain(def, c.node) : [])); } }
  /* 기억 태그로 여는 사실은 볼 때 확인해 남긴다 */
  function syncTags(G, key, code) { const tg = MM.cxTags ? MM.cxTags(G, key) : {}; for (const f of TXT()[code] || []) if (f.tag && tg[f.tag]) mark(G, key, f.id); }
  /* 프로필: 발견한 사실만 글과 함께, 못 찾은 것은 개수만 */
  MM.cxProfile = function (G, key) {
    const code = codeOf(G, key); if (!code) return null; scan(G); syncTags(G, key, code);
    const L = TXT()[code] || [], got = (st(G.P).k[key]) || {}, F = (MM.CXP_TXT || {}).f || {}, d = G.M.day, found = [];
    let hidden = 0;
    for (const f of L) {
      const open = !f.u && !f.tag;
      if (open || got[f.id] != null) found.push({ id: f.id, f: f.f, label: F[f.f] || f.f, t: f.t, d: open ? null : got[f.id], fresh: !open && d - got[f.id] <= FRESH, by: f.by ? (MM.cxPerson(G, f.by) || {}).name || null : null });
      else hidden++;
    }
    return { key, code, found, hidden, total: L.length };
  };
  MM.cxProfileCount = function (G) { let found = 0, total = 0; const T = TXT(); for (const code in T) { const k = keyOf(G, code); if (!k) continue; const p = MM.cxProfile(G, k); if (p) { found += p.found.length; total += p.total; } } return { found, total }; };
  /* 감사: 글 파일의 열림 조건이 실제 원고의 대화 · 노드를 가리키는지, 필드 · id 중복 */
  MM.cxProfileAudit = function () {
    const out = [], by = MM.cxDefs().by, T = TXT(), F = (MM.CXP_TXT || {}).f || {};
    for (const code in T) { const ids = new Set();
      for (const f of T[code]) { if (ids.has(f.id)) out.push(`${code}.${f.id}: id 중복`); ids.add(f.id); if (!F[f.f]) out.push(`${code}.${f.id}: 모르는 항목 ${f.f}`);
        for (const [cid, nid] of f.u || []) { const def = by[cid]; if (!def) out.push(`${code}.${f.id}: 없는 대화 ${cid}`); else if (!def.n[nid]) out.push(`${code}.${f.id}: ${cid}에 없는 노드 ${nid}`); } } }
    return out;
  };
  if (MM.hfHook && MM.hfHook.view) MM.hfHook.view.push(function (G, H, p, V) { try { if (V.cx && V.cx.key) V.cxp = MM.cxProfile(G, V.cx.key); } catch (e) { V.cxp = null; } });
})(typeof window !== 'undefined' ? window : globalThis);
