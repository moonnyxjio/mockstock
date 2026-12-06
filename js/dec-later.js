/* MARKET MASTERS — 결정의 순간: 지금 · 나중에 · 무시 · 위임 (G · K-07 · QA-15, 8.7.1 알림·결정 세션)
   예전: 결정 카드가 뜨면 고를 때까지 시간이 흐르지 않았다(60번 눌러도 0일).
   지금: 카드마다 등급 · 기한 · 미결정 시 기본 선택을 정한다.
     - 긴급(CRITICAL) 카드만 시간을 멈춘다 — 시장 급락 · 보유 종목 급락 · 악재 징후 · 실적 발표 전날 · 회사의 「긴급」 결정.
     - 8.7.6: 회사(경영) 결정 카드는 등급과 상관없이 시간을 멈추고 선택 창을 연다. 어떤 카드를 플레이어에게 물을지는 회사별 「대응 방침」(board.js bpol:
       모두 묻기 · 긴급·전략만 · 전부 기본 대응)이 이미 정한다 — 그 방침을 넘어 미룬 결정으로 보내면 플레이어가 고를 창을 못 본다(Jane 플레이 버그 2026-12-06).
     - 나머지는 시간을 멈추지 않고 「미룬 결정」(P.dq)에 들어가 알림으로 알린다(설정 「모든 결정에서 멈춤」을 고르면 예전처럼 멈춘다).
     - 멈춘 카드도 「나중에 결정」으로 미룰 수 있다. 기한이 지나면 기본 선택이 적용되고 알림이 남는다.
     - 「무시」 = 지금 기본 선택을 적용한다. 「위임」 = 담당자(회사 CEO · 비서실 자산관리 · 비서실장)가 고른다.
   엔진 파일(drama.js · board.js)은 고치지 않는다 — 결정은 언제나 기존 MM.decide로 처리한다.
   상태: P.dq = [카드] (옛 저장에는 없고 처음 쓸 때 만든다). 카드에는 exp(기한 거래일)만 더한다. */
(function (root) {
  'use strict';
  const MM = root.MM;
  const DQ_MAX = 10;   // 미룬 결정 상한 — 넘치면 기한이 가장 가까운 것에 기본 대응을 먼저 적용한다(시간을 멈추지 않는다)
  /* 시장 결정의 기한(거래일)과 등급. stop = 시간을 멈추는 카드 */
  const MK = { crash: { lv: 'CRITICAL', days: 10 }, plunge: { lv: 'CRITICAL', days: 5 }, sign: { lv: 'CRITICAL', due: -7, days: 5 }, earn: { lv: 'CRITICAL', days: 1 },
    deal: { lv: 'IMPORTANT', due: -4, days: 20 }, offering: { lv: 'IMPORTANT', days: 15 }, surge: { lv: 'IMPORTANT', days: 15 }, fomo: { lv: 'NORMAL', days: 21 } };
  const BZ = { 긴급: { lv: 'CRITICAL', days: 5 }, 전략: { lv: 'IMPORTANT', days: 21 }, 운영: { lv: 'NORMAL', days: 10 } };
  const dq = P => (P.dq || (P.dq = []));
  MM.decMeta = function (G, D) {
    const d = G.M.day, R = D.biz ? BZ[D.urg] || BZ['전략'] : MK[D.k] || { lv: 'IMPORTANT', days: 10 };
    let exp = D.exp; if (exp == null) { exp = D.d + R.days; if (R.due != null && D.due && D.due < 1e8) exp = Math.max(D.d + 1, Math.min(exp, D.due + R.due)); }
    const def = D.opts[D.def] || D.opts[0];
    return { lv: R.lv, stop: R.lv === 'CRITICAL' || !!D.biz, exp, left: exp - d, defKo: def ? def.ko : '', defD: def ? def.d || '' : '', who: MM.decWho(G, D) };
  };
  /* 위임할 수 있는 사람: 회사 결정 → 그 회사 CEO, 투자 결정 → 비서실 자산관리 담당 · 비서실장 */
  const PRUDENT = { crash: 0, plunge: 0, sign: 1, earn: 1, deal: 0, offering: 1, surge: 1, fomo: 2 };
  MM.decWho = function (G, D) {
    const P = G.P;
    if (D.biz) { const c = MM.ensureBiz ? MM.ensureBiz(P).cos.find(x => x.id === D.biz) : null, ceo = c && c.execs && c.execs.CEO; return ceo ? { name: ceo.name, role: `${c.name} CEO`, pick: D.def } : null; }
    const O = P.office; if (!O || !O.staff) return null; const s = O.staff.find(x => x.role === 'wm' && !x.leave) || O.staff.find(x => x.role === 'chief' && !x.leave); if (!s) return null;
    let pick = (s.sk || 0) >= 55 && PRUDENT[D.k] != null ? PRUDENT[D.k] : D.def; if (!D.opts[pick] || D.opts[pick].dis) pick = D.def;   // 실력 있는 담당자는 신중한 선택, 아니면 기본 대응
    return { name: s.name, role: s.role === 'wm' ? '자산관리 담당' : '비서실장', pick };
  };
  const mark = (G, D, f) => { const L = G.P.decs || [], x = L[L.length - 1]; if (x && x.id === D.id) Object.assign(x, f); };
  /* 지금 열린 카드를 미룬다 */
  MM.decLater = function (G) {
    const P = G.P, D = P.pend; if (!D) return { ok: false, msg: '결정할 사안이 없습니다.' }; const m = MM.decMeta(G, D);
    if (m.exp <= G.M.day) return { ok: false, msg: '기한이 오늘이라 미룰 수 없습니다.' }; if (dq(P).length >= DQ_MAX) return { ok: false, msg: `미룬 결정이 ${DQ_MAX}건이라 더 미룰 수 없습니다 — 먼저 하나를 처리하세요.` };
    D.exp = m.exp; dq(P).push(D); P.pend = null;
    return { ok: true, msg: `나중에 결정 — 기한 ${MM.dateOf(m.exp)}(${m.left}거래일). 그때까지 고르지 않으면 「${m.defKo}」` };
  };
  /* 미룬 카드를 다시 연다. 이미 열린 카드가 있으면 그 카드를 미룬 목록으로 돌린다 */
  MM.decOpen = function (G, id) {
    const P = G.P, L = dq(P), i = L.findIndex(x => x.id === +id); if (P.pend && P.pend.id === +id) return { ok: true }; if (i < 0) return { ok: false, msg: '이미 처리됐거나 없는 결정입니다.' };
    const D = L.splice(i, 1)[0]; if (P.pend) { P.pend.exp = MM.decMeta(G, P.pend).exp; L.push(P.pend); } P.pend = D; return { ok: true };
  };
  MM.decIgnore = function (G) { const D = G.P.pend; if (!D) return { ok: false, msg: '결정할 사안이 없습니다.' }; const r = MM.decide(G, D.def); if (r.ok) { mark(G, D, { ign: 1 }); r.msg = `무시 — 기본 대응 「${D.opts[D.def].ko}」을(를) 적용했습니다`; } return r; };
  MM.decDelegate = function (G) {
    const D = G.P.pend; if (!D) return { ok: false, msg: '결정할 사안이 없습니다.' }; const w = MM.decWho(G, D); if (!w) return { ok: false, msg: '맡길 담당자가 없습니다.' };
    const r = MM.decide(G, w.pick); if (r.ok) { mark(G, D, { by: w.name, byRole: w.role }); r.msg = `${w.role} ${w.name}에게 위임 — 「${D.opts[w.pick].ko}」`; } return r;
  };
  MM.decQueue = G => dq(G.P).slice().sort((a, b) => (a.exp || 0) - (b.exp || 0));
  /* 기한이 지난 미룬 결정에 기본 선택을 적용한다 — 지금 열린 카드는 그대로 둔다 */
  function expire(G, out) {
    const P = G.P, d = G.M.day, L = dq(P); for (let i = L.length - 1; i >= 0; i--) { const D = L[i]; if (D.exp > d) continue; L.splice(i, 1);
      const cur = P.pend; P.pend = D; let r; try { r = MM.decide(G, D.def); } catch (e) { r = { ok: false, msg: String(e) }; } P.pend = cur;
      if (r && r.ok) { mark(G, D, { exp: 1 }); out.push({ t: 'bad', k: 'dec', lv: 'IMPORTANT', did: D.id, bid: D.biz || null, m: `${D.over ? `미룬 결정이 ${DQ_MAX}건을 넘어 먼저 처리` : '기한 경과'} — ${D.title.split(' — ')[0]}: 기본 대응 「${D.opts[D.def].ko}」 적용` }); } }
  }
  const adv0 = MM.advance;
  MM.advance = function (G) {
    const res = adv0(G), P = G.P, out = [];
    if (res.dec && P.pend === res.dec) {
      const D = P.pend, m = MM.decMeta(G, D); D.exp = m.exp; const mode = P.ntf && P.ntf.cfg ? P.ntf.cfg.dec : 'urgent';
      if (!m.stop && mode !== 'all' && m.exp > G.M.day) { if (dq(P).length >= DQ_MAX) { const L = dq(P), o = L.slice().sort((a, b) => a.exp - b.exp)[0]; o.exp = G.M.day; o.over = 1; }   // 넘침: 가장 급한 것의 기한을 오늘로 당긴다 → 아래 expire가 처리
        dq(P).push(D); P.pend = null; delete res.dec;
        out.push({ t: 'gold', k: 'dec', lv: m.lv === 'NORMAL' ? 'NORMAL' : 'IMPORTANT', dq: D.id, bid: D.biz || null, m: `결정 대기 — ${D.title} · 눌러서 결정 · ${MM.dateOf(m.exp)}까지 고르지 않으면 「${m.defKo}」` }); }
    }
    expire(G, out);
    if (out.length) { res.out.push(...out); P.alerts = P.alerts.concat(out.map(e => ({ d: G.M.day, t: e.t, m: e.m, did: e.did || null, bid: e.bid || null }))).slice(-40); }
    return res;
  };
  MM.decAudit = function (G) { const P = G.P, e = [], ids = new Set(); for (const D of P.dq || []) { if (ids.has(D.id)) e.push('미룬 결정 중복 ' + D.id); ids.add(D.id); if (P.pend && P.pend.id === D.id) e.push('열린 결정과 미룬 결정이 같음 ' + D.id); if (!D.opts || !D.opts[D.def]) e.push('기본 선택 없음 ' + D.id); } return e; };
})(typeof window !== 'undefined' ? window : globalThis);
