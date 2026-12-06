/* MARKET MASTERS — NPC 반응 (8.6.39, PRE-LAUNCH EXPERIENCE OVERHAUL F · H-06)
   「내 행동 → 그 사람 반응」 연결 층. 새 대화 엔진이 아니다 — 문장은 SEASON 1 공식 원고(js/ci-volNN.js)를 대사 엔진(MM.ciSay)으로, 대화는 대화 엔진 등록부(MM.cxDeclare · MM.cxEmit)로만 낸다.
   하는 일
   - 하루가 끝날 때 다른 엔진의 장부를 읽기만 해서 플레이어가 실제로 한 일을 찾는다: 사치품 구매 · 경매 낙찰 · 집 매입 · 이사 · 회사 창업 · 첫 분기 흑자 · 상장 · 보호예수 해제 · 인수 · 점포 창업 · 가맹 시작 · 대학 설립 · 장학 제도 · 패밀리오피스.
     행동 함수를 감싸지 않는다(다른 세션 파일 무수정). 비서실 · 패밀리오피스 · 자동 결재로 한 일도 같은 장부에 남으므로 같이 잡힌다.
   - 반응 강도: 금액 · 순자산 대비 비율(scale) · 처음인지 · 같은 물건 재구매인지. 순자산에 비해 작은 지출에는 아무도 말하지 않는다(침묵이 자연스러운 상황).
   - 화자: 그 일을 실제로 알 수 있는 사람만 — 비서실 직원(비공개 생활), 그 회사의 CFO, 공개된 사건(상장 · 인수 · 창업 · 30억 원 이상 집)만 라이벌. 없으면 아무도 말하지 않는다.
   - 기억: 말한 사람의 대화 기억 태그(P.dlg.x.tags)에 남겨 사람 탭 「관계 · 기억」에 보이고, 원고가 그 태그를 조건으로 쓰면 콜백 대화가 열린다.
   - 행동 기록: P.dlg.act(최근 60건) — 다른 엔진은 MM.npcActs(G)로 읽기만 한다.
   - 알림 등급: MM.ntfNpcLevel(G, item) — 알림 스레드(js/notify.js)의 MM.NTF_LV 문자열을 돌려준다.
   지키는 것: 경제 상태를 바꾸지 않는다. 난수(M.rs)를 쓰지 않는다. 옛 저장은 처음 볼 때 지금 상태를 기준점으로만 잡고 지난 일에 반응하지 않는다. */
(function (root) {
  'use strict';
  const MM = root.MM; if (!MM || !MM.ciSay || !MM.ciState || !MM.cxDeclare) return;
  const h32 = (...xs) => { let h = 2166136261; for (const x of xs) { const s = String(x); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h = Math.imul(h ^ 0x9e3779b9, 2246822519); } return h >>> 0; };
  const big = v => { const a = Math.abs(v), s = v < 0 ? '-' : ''; return a >= 1e12 ? s + (a / 1e12).toFixed(1) + '조' : a >= 1e8 ? s + (a >= 1e10 ? Math.round(a / 1e8).toLocaleString('ko-KR') : (a / 1e8).toFixed(1)) + '억' : s + Math.round(a / 1e4).toLocaleString('ko-KR') + '만'; };
  const ACT_MAX = 60, ESTATE = 30e8;
  const ro = w => { const c = String(w).charCodeAt(String(w).length - 1) - 0xac00; if (c < 0 || c > 11171) return w + '(으)로'; const j = c % 28; return w + (j === 0 || j === 8 ? '로' : '으로'); };   // 받침 없음 · ㄹ받침 = 로
  /* 행동 종류 — 대화 엔진 발동 이름은 act_<종류>(점 → 밑줄). 원고가 이 이름을 쓰면 대화가 열린다(지금은 원고 없음 → GPT 요청 목록) */
  MM.NPC_ACTS = {
    'lux.buy': '사치품 구매', 'lux.auction': '경매 낙찰', 'home.buy': '집 매입', 'home.move': '이사',
    'biz.found': '회사 창업', 'biz.profit': '첫 분기 흑자', 'biz.ipo': '상장', 'biz.lockup': '보호예수 해제', 'biz.acquire': '기업 인수',
    'store.open': '점포 창업', 'store.franchise': '가맹 사업 시작', 'academy.found': '대학 설립', 'academy.scholarship': '장학 제도', 'fo.open': '패밀리오피스 설립'
  };
  const onOf = k => 'act_' + k.replace('.', '_');
  for (const k in MM.NPC_ACTS) MM.cxDeclare(onOf(k), { bound: 'event', vars: ['what', 'amt', 'scale', 'first'], desc: `플레이어 행동 — ${MM.NPC_ACTS[k]} (화자: 반응한 실제 인물 · 없으면 비서실장)` });
  /* 사람 탭 「관계 · 기억」에 보이는 문장 */
  MM.CX_TAG_TXT = Object.assign(MM.CX_TAG_TXT || {}, {
    act_lux: '내가 큰돈을 쓴 물건을 챙김', act_auction: '내 경매 낙찰을 지켜봄', act_home: '내 집 매입을 거듦', act_move: '내 이사를 도움',
    act_found: '내 첫 사업 시작을 봄', act_profit: '내 회사 첫 흑자를 봄', act_ipo: '내 회사 상장을 지켜봄', act_lockup: '보호예수 해제 날을 같이 봄', act_acquire: '내 기업 인수를 봄',
    act_store: '내 점포 개업을 봄', act_academy: '내 대학 설립을 봄', act_schol: '내 장학 제도를 도움'
  });

  /* ═════════ 상태 ═════════ */
  function rx(G) { const D = MM.ciState(G.P); if (!D.act) D.act = []; return D.rx || null; }
  MM.npcActs = G => (MM.ciState(G.P).act || []).slice();
  /* 기준점: 지금 상태를 「이미 본 것」으로 — 옛 저장에서 지난 일에 반응하지 않는다 */
  function snap(G) {
    const { P, M } = G, D = MM.ciState(P), L = P.lx, R = { v: 1, hd: -1, hn: 0, home: L && L.home ? L.home.k : null, cos: {}, sb: {}, ac: P.ac ? 1 : 0, sch: P.ac ? P.ac.schol || 0 : 0, fo: P.fo && P.fo.on ? 1 : 0, biz: 0 };
    if (L && L.hist.length) { const e = L.hist[L.hist.length - 1]; R.hd = e.d; R.hn = L.hist.filter(x => x.d === e.d).length; }
    for (const c of (P.biz && P.biz.cos) || []) R.cos[c.id] = cosSig(c, M);
    for (const b of (P.sb && P.sb.brands) || []) R.sb[b.id] = b.fz ? 1 : 0;
    R.biz = Object.keys(R.cos).some(id => R.cos[id].me) || Object.keys(R.sb).length ? 1 : 0;
    D.rx = R; if (!D.act) D.act = []; return R;
  }
  const cosSig = (c, M) => ({ me: c.owner === 'me' && !c.dead ? 1 : 0, l: c.listed ? 1 : 0, p: c.st && c.st.profitQ ? 1 : 0, k: c.listed && c.listed.lock && M.day >= c.listed.lock ? 1 : 0 });

  /* ═════════ 반응 ═════════ */
  const nwOf = G => { try { return Math.max(1, MM.wealth ? MM.wealth(G.P, G.M).total : MM.netWorth(G.P, G.M)); } catch (e) { return 1; } };
  const scaleTxt = s => s >= 0.1 ? 'huge' : s >= 0.02 ? 'big' : s >= 0.005 ? 'notable' : 'small';
  /* 한 사건에 한 줄 — 앞의 시도가 말하면 끝. 각 시도: [발동, ctx] */
  function sayOne(G, tries, base) {
    for (const [trig, ctx] of tries) { const it = MM.ciSay(G, trig, Object.assign({}, base, ctx)); if (it) return it; }
    return null;
  }
  /* 공개된 일에는 라이벌 한 명이 따로 한마디(상장 · 인수) — 해시 순서로 돌며 말할 수 있는 첫 사람 */
  function rivalOne(G, trig, base) {
    const R = (G.M.rivals || []).slice(), n = R.length; if (!n) return null; const o = h32(G.M.seed, G.M.day, trig, base.salt || '') % n;
    for (let i = 0; i < n; i++) { const r = R[(o + i) % n], it = MM.ciSay(G, trig, Object.assign({}, base, { only: r.k, force: 1, salt: (base.salt || '') + ':' + r.k })); if (it) return it; }
    return null;
  }
  function tag(G, key, t) { if (!key || !MM.cxState) return; const x = MM.cxState(G.P), T = x.tags[key] || (x.tags[key] = {}), e = T[t] || (T[t] = { d: G.M.day, n: 0 }); e.d = G.M.day; e.n++; }
  /* 기록 + 기억 + 대화 발동. said: 이 일에 실제로 말한 대사 항목들 */
  function act(G, k, o, said, tg) {
    const D = MM.ciState(G.P), d = G.M.day, who = said.filter(Boolean).map(i => i.who && i.who.key).filter(Boolean);
    const rec = { k, d, what: o.what || '', amt: o.amt || 0, scale: o.scale != null ? +o.scale.toFixed(4) : null, first: o.first ? 1 : 0, who };
    D.act.push(rec); if (D.act.length > ACT_MAX) D.act.shift();
    D.mem.push({ d, type: 'act', k, what: rec.what, who: who[0] || null }); if (D.mem.length > 200) D.mem.shift();
    if (tg) for (const w of who) tag(G, w, tg);
    /* 대화 원고가 생기면 열린다 — 반응한 사람에게 고정, 아무도 말하지 않았으면 비서실장 */
    let b = said.find(i => i && i.who) ? said.find(i => i && i.who).who : null; if (!b && MM.cxPerson) { const p = MM.cxPerson(G, 'chief'); if (p) b = { key: p.key, name: p.name, src: p.src }; }
    if (b) try { MM.cxEmit(G, onOf(k), { bind: { key: b.key, name: b.name, src: b.src || 'office', role: b.role || null }, vars: { what: rec.what, amt: rec.amt ? big(rec.amt) + '원' : '', scale: scaleTxt(rec.scale || 0), first: rec.first ? 1 : null }, imp: o.imp || 0, inst: k + ':' + (o.inst != null ? o.inst : d) }); } catch (e) { }
    return rec;
  }
  const DELIV = new Set(['fashion', 'bag', 'shoes', 'watch', 'jewel', 'furn', 'interior', 'tech', 'hobby', 'book', 'art', 'antique', 'collect']), APPAREL = new Set(['fashion', 'bag', 'shoes']), WORK = new Set(['art', 'antique', 'collect']), BIGCAT = new Set(['yacht', 'jet', 'heli', 'super', 'art', 'antique']);

  function scan(G) {
    const { P, M } = G, R = rx(G) || snap(G), d = M.day, nw = nwOf(G), L = P.lx;
    /* 1. 쇼핑 · 경매 · 집 — P.lx.hist (생활 엔진의 거래 기록) */
    if (L && L.hist) {
      const fresh = [], per = {}; for (const e of L.hist) { per[e.d] = (per[e.d] || 0) + 1; if (e.d > R.hd || (e.d === R.hd && per[e.d] > R.hn)) fresh.push(e); }
      if (L.hist.length) { const e = L.hist[L.hist.length - 1]; R.hd = e.d; R.hn = per[e.d]; }
      /* 같은 날 여러 개를 사면 가장 큰 한 건에만 반응한다(장바구니 결제 · 쇼핑 몰아치기) */
      const buys = fresh.filter(e => e.k === 'buy' && MM.lxItem && MM.lxItem(e.sku)), auc = buys.filter(e => e.x === '경매 낙찰'), shop = buys.filter(e => e.x !== '경매 낙찰');
      if (auc.length) { const e = auc.reduce((a, b) => (b.amt > a.amt ? b : a)), x = MM.lxItem(e.sku), sc = e.amt / nw, lab = `경매 낙찰 · ${x.brand} ${x.name} ${big(e.amt)}원`;
        const it = sayOne(G, [['life.auction', { states: x.kind !== 'use' ? ['auction_delivery'] : [] }], ['luxury.collection', { states: ['purchase'], f: { artwork: WORK.has(x.cat) } }]], { lab, salt: 'au' + e.sku + e.d, act: 'lux.auction' });
        act(G, 'lux.auction', { what: `${x.brand} ${x.name}`, amt: e.amt, scale: sc, imp: 1, inst: e.sku + ':' + e.d }, [it], 'act_auction'); }
      if (shop.length) { const e = shop.reduce((a, b) => (b.amt > a.amt ? b : a)), x = MM.lxItem(e.sku), sc = e.amt / nw, own = L.items.filter(i => i.sku === e.sku).length, dup = x.kind !== 'use' && own >= 2,
          first = !L.hist.some(h => h !== e && h.k === 'buy' && MM.lxItem(h.sku) && MM.lxItem(h.sku).cat === x.cat);
        if (sc >= 0.02 || x.grade >= 5 || dup || (first && BIGCAT.has(x.cat))) {   // 순자산에 비해 작은 지출은 아무도 말하지 않는다 — 다만 첫 요트 · 첫 전용기 같은 「처음」은 크기와 상관없이 일이다
          const lab = `${x.brand} ${x.name} 구매 ${big(e.amt)}원 (순자산의 ${(sc * 100).toFixed(sc < 0.1 ? 1 : 0)}%)`, st = [];
          if (dup) st.push('duplicate_item'); if (DELIV.has(x.cat) && x.kind !== 'use') st.push('item_delivered');
          const big1 = ['luxury.collection', { states: ['purchase'], f: { artwork: WORK.has(x.cat) } }], small1 = ['life.luxury_purchase', { states: st, f: { apparel: APPAREL.has(x.cat) } }];
          const it = sayOne(G, dup ? [small1, big1] : sc >= 0.02 || BIGCAT.has(x.cat) ? [big1, small1] : [small1, big1], { lab, salt: 'lx' + e.sku + e.d, act: 'lux.buy' });
          act(G, 'lux.buy', { what: `${x.brand} ${x.name}`, amt: e.amt, scale: sc, first, inst: e.sku + ':' + e.d }, [it], 'act_lux'); } }
      for (const e of fresh.filter(z => z.k === 'home' && z.x === '매매')) { const H = MM.LX_HOMES && MM.LX_HOMES.find(h => 'h:' + h.k === e.sku), nm = H ? H.ko : '집', sc = e.amt / nw, pub = e.amt >= ESTATE ? 1 : 0;
        const it = MM.ciSay(G, 'property.operation', { states: ['purchase'], pub, lab: `${nm} 매입 ${big(e.amt)}원`, salt: 'hb' + e.sku + e.d, act: 'home.buy' });
        act(G, 'home.buy', { what: nm, amt: e.amt, scale: sc, imp: pub, inst: e.sku + ':' + e.d }, [it], 'act_home'); }
    }
    /* 2. 이사 — P.lx.home */
    if (L && L.home) { const k = L.home.k; if (R.home != null && k !== R.home && k !== 'studio') {
      const H = MM.LX_HOMES && MM.LX_HOMES.find(h => h.k === k), nm = H ? H.ko : '새 집', pr = L.home.pid ? ((L.props.find(p => p.id === L.home.pid) || {}).price || 0) : 0, tries = [];
      if (pr >= ESTATE) tries.push(['estate.daily', { states: ['move_in'] }]); tries.push(['life.residence_move', { states: L.items.length >= 5 ? ['move_unpacking'] : [] }]);
      const it = sayOne(G, tries, { lab: `${ro(nm)} 이사`, salt: 'mv' + k + d, act: 'home.move' }); act(G, 'home.move', { what: nm, amt: pr, scale: pr / nw, inst: k + ':' + d }, [it], 'act_move'); }
      R.home = k; }
    /* 3. 회사 — P.biz.cos */
    const cos = (P.biz && P.biz.cos) || [];
    for (const c of cos) { const was = R.cos[c.id], now = cosSig(c, M); R.cos[c.id] = now; if (!now.me) continue;
      const base = { cid: c.id, salt: 'co' + c.id };
      if (!was || !was.me) {
        if (c.acq && c.acq.from !== 'me') { const paid = c.acq.paid || 0, mine = cos.filter(z => z !== c && z.owner === 'me' && !z.dead).length;
          const it = MM.ciSay(G, 'business.acquisition', Object.assign({}, base, { lab: `${c.name} 인수${paid ? ' ' + big(paid) + '원' : ''}`, f: { hasOtherCo: mine >= 1 }, act: 'biz.acquire' })), r2 = rivalOne(G, 'business.acquisition', Object.assign({}, base, { lab: `${c.name} 인수`, act: 'biz.acquire' }));
          act(G, 'biz.acquire', { what: c.name, amt: paid, scale: paid / nw, imp: 1, inst: c.id }, [it, r2], 'act_acquire'); }
        else if (!was && !c.hold) { const first = !R.biz, cap = c.paidIn || 0;
          const it = MM.ciSay(G, 'business.milestone', Object.assign({}, base, { states: ['founding'], lab: `${c.name} 창업`, f: { firstBiz: first, smallCo: cap > 0 && cap < 100e8 }, act: 'biz.found' }));
          act(G, 'biz.found', { what: c.name, amt: cap, scale: cap / nw, first, inst: c.id }, [it], 'act_found'); }
        R.biz = 1; continue; }
      if (now.p && !was.p) { const it = MM.ciSay(G, 'business.milestone', Object.assign({}, base, { states: ['first_profit'], lab: `${c.name} 첫 분기 흑자`, act: 'biz.profit' })); act(G, 'biz.profit', { what: c.name, inst: c.id }, [it], 'act_profit'); }
      if (now.l && !was.l) { const it = MM.ciSay(G, 'business.ipo', Object.assign({}, base, { lab: `${c.name} 상장`, act: 'biz.ipo' })), r2 = rivalOne(G, 'business.ipo', Object.assign({}, base, { lab: `${c.name} 상장`, act: 'biz.ipo' }));
        act(G, 'biz.ipo', { what: c.name, imp: 1, inst: c.id }, [it, r2], 'act_ipo'); }
      if (now.k && !was.k && c.own > 0) { const it = MM.ciSay(G, 'ipo.lockup_expiry', Object.assign({}, base, { lab: `${c.name} 보호예수 해제`, act: 'biz.lockup' })) || rivalOne(G, 'ipo.lockup_expiry', Object.assign({}, base, { lab: `${c.name} 보호예수 해제`, act: 'biz.lockup' }));
        act(G, 'biz.lockup', { what: c.name, inst: c.id }, [it], 'act_lockup'); }
    }
    /* 4. 점포 — P.sb.brands */
    for (const b of (P.sb && P.sb.brands) || []) { const was = R.sb[b.id], T = MM.SB_TYPES && MM.SB_TYPES.find(t => t.k === b.k), nm = b.name || (T ? T.ko : '점포');
      if (was == null) { const first = !R.biz; const it = MM.ciSay(G, 'business.milestone', { states: ['founding'], lab: `${nm} 개업`, salt: 'sb' + b.id, f: { firstBiz: first, smallCo: false }, act: 'store.open' }); act(G, 'store.open', { what: nm, first, inst: b.id }, [it], 'act_store'); R.biz = 1; }
      else if (b.fz && !was) act(G, 'store.franchise', { what: nm, inst: b.id }, [], null);
      R.sb[b.id] = b.fz ? 1 : 0; }
    /* 5. 대학 · 장학 · 패밀리오피스 */
    if (P.ac && !R.ac) { const f = P.ac.fund || 0, it = MM.ciSay(G, 'academy.founded', { lab: `${P.ac.name} 설립 — 기금 ${big(f)}원`, salt: 'ac', act: 'academy.found' }); act(G, 'academy.found', { what: P.ac.name, amt: f, scale: f / nw, imp: 1, inst: 1 }, [it], 'act_academy'); R.ac = 1; }
    if (P.ac) { const s = P.ac.schol || 0; if (s > R.sch) { const lv = MM.AC_SCHOL && MM.AC_SCHOL[s] ? MM.AC_SCHOL[s].ko : '장학 제도', it = MM.ciSay(G, 'academy.scholarship_offer', { lab: `${P.ac.name} 장학 제도 — ${lv}`, salt: 'sc' + s, act: 'academy.scholarship' }); act(G, 'academy.scholarship', { what: lv, inst: s + ':' + d }, [it], 'act_schol'); } R.sch = s; }
    if (P.fo && P.fo.on && !R.fo) { act(G, 'fo.open', { what: '패밀리오피스', amt: P.fo.setup || 0, imp: 1, inst: 1 }, [], null); R.fo = 1; }
  }
  MM.npcScan = G => { scan(G); return MM.npcActs(G); };

  /* ═════════ 알림 등급 ═════════ 알림 스레드(js/notify.js)가 부른다. null이면 그쪽 기본 규칙 */
  const CRIT = new Set(['risk_hit', 'tax_late']), IMPC = new Set(['tax_due_soon', 'tax_short', 'risk_sign', 'risk_offer', 'my_drop']), IMPL = new Set(['office.retention_review', 'property.leverage_stress', 'exit.control_loss', 'trade.margin_call']);
  MM.ntfNpcLevel = function (G, i) {
    try { if (!i) return null;
      if (i.kind === 'conv') { const c = MM.cxGet && MM.cxGet(G, i.iid), why = c ? c.why : ''; if (CRIT.has(why)) return 'CRITICAL'; if (IMPC.has(why) || /^ic_/.test(why || '')) return 'IMPORTANT'; if (/^act_/.test(why || '') && c && c.imp >= 1) return 'NORMAL'; return 'SOCIAL'; }
      if (i.kind === 'event') return 'IMPORTANT';
      if (i.kind === 'line') { if (IMPL.has(i.trig)) return 'IMPORTANT'; if (i.act === 'biz.ipo' || i.act === 'biz.acquire' || i.act === 'academy.found') return 'NORMAL'; if (/^(market|macro)\./.test(i.trig || '')) return 'DIGEST'; return 'SOCIAL'; }
      if (i.kind === 'group' || i.kind === 'arc') return 'SOCIAL';
      return null; } catch (e) { return null; } };

  /* ═════════ 엔진에 붙이기 ═════════ 하루가 끝난 뒤 읽기만 한다. 새 판은 시작하자마자 기준점을 잡아 첫날 한 일도 잡는다 */
  const adv0 = MM.advance;
  MM.advance = function (G) { const res = adv0(G); try { scan(G); } catch (e) { (G.P.dlgErr = G.P.dlgErr || []).push('rx ' + String(e && e.message || e).slice(0, 150)); if (G.P.dlgErr.length > 5) G.P.dlgErr.shift(); } return res; };
  const ng0 = MM.newGame;
  if (ng0) MM.newGame = function () { const G = ng0.apply(this, arguments); try { if (G && G.P) snap(G); } catch (e) { } return G; };
})(typeof window !== 'undefined' ? window : globalThis);
