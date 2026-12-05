/* MARKET MASTERS — 첫 30분: '첫 투자' 시나리오, 메뉴 단계적 개방, 가이드 퀘스트 5단계.
   기존 화면 코드는 건드리지 않고 UI·MM 함수를 감싸서 붙인다. P.onb가 없는 게임(기존 저장, 다른 캠페인)은 지금과 똑같이 모든 메뉴가 열려 있다. */
(function () {
  const MM = window.MM, UI = MM.UI, S = UI.S, F = UI.F, ic = UI.ic, esc = UI.esc;
  const $ = (s, r) => (r || document).querySelector(s);

  /* ── 시나리오: 자유 플레이 바로 뒤에 둔다(CAMPAIGNS[0]은 기본값이라 그대로) */
  MM.CAMPAIGNS.splice(1, 0, { k: 'first', ko: '첫 투자', en: 'FIRST TRADE', cap: 1e7, monthly: 3e5, years: 1,
    d: 'AI 열풍이 막 시작됐다. 가이드를 따라 뉴스를 읽고, 사고, 기다리고, 결과를 확인하는 한 바퀴를 돈다. 메뉴는 하나씩 열린다.', goal: '1년 뒤 리그 3위 이내',
    scen: { macro: { y: 0.6, r: 2.25, s: 0.5 }, m: { TECH: 0.12, SEMI: 0.1 }, script: [[4, 'ai_boom'], [70, 'new_tech']], hype: 0.4 } });

  /* ── 퀘스트: 조건은 결과가 아니라 행동이다. 손해를 봐도 진행된다 */
  const QUESTS = [
    { k: 'news', ko: '오늘의 뉴스', d: 'NEWS에서 기사 하나를 눌러 읽어 보세요. "오른다 · 내린다" 버튼이 보이면 예측도 남겨 두세요 — 며칠 뒤 채점됩니다.', rw: '경험치 +20',
      ok: (P, o) => o.f.news || Object.keys(P.calls || {}).length > 0, give: G => MM.addXP(G, 20, '가이드'), hi: () => (S.view !== 'news' ? '.nav[data-v="news"]' : '[data-act="call"], .news-i') },
    { k: 'buy', ko: '첫 매수', d: 'MARKET에서 종목을 골라 사 보세요. 매수 근거를 고르면 나중에 투자 복기에서 판단을 평가받습니다.', rw: 'PORTFOLIO 개방',
      ok: P => !!(P.ach && P.ach.first) || (P.trades || []).some(t => t.side === 'buy' && !t.auto), give: () => {}, hi: () => (S.view !== 'market' ? '.nav[data-v="market"]' : '[data-act="order"]') },
    { k: 'week', ko: '시간 보내기', d: '위쪽 "1주" 버튼으로 시간을 보내 보세요. 큰 뉴스가 나오면 자동으로 멈춥니다. 며칠만 지나도 완료됩니다.', rw: '분석 포인트 +2 · RESEARCH 개방',
      ok: (P, o) => S.M.day - o.d0 >= 3, give: G => { G.P.ap += 2; }, hi: () => '[data-act="adv"][data-n="5"]' },
    { k: 'research', ko: '숨은 정보', d: '뉴스만으로는 부족합니다. RESEARCH › 심층 리서치 탭에서 분석 포인트로 보고서 한 건을 사 보세요. 보유 종목부터 보면 좋습니다.', rw: '경험치 +30 · LEAGUE 개방',
      ok: (P, o) => ((P.st && P.st.rep) || 0) > o.rep0, give: G => MM.addXP(G, 30, '가이드'), hi: () => (S.view !== 'research' ? '.nav[data-v="research"]' : S.v.rs.tab !== 'deep' ? '[data-k="rs.tab"][data-v="deep"]' : '[data-act="report"]:not([disabled])') },
    { k: 'month', ko: '첫 달 결산', d: '"1개월" 버튼으로 한 달을 마감해 보세요. 라이벌 8명 가운데 몇 위인지 결산에 나옵니다.', rw: '능력치 포인트 +1 · CAREER 개방',
      ok: (P, o) => o.f.rep || S.M.day - o.d0 >= 21, give: G => { G.P.sp += 1; }, hi: () => '[data-act="adv"][data-n="21"]' }
  ];
  MM.ONB_QUESTS = QUESTS;

  /* ── 메뉴 개방 조건. 표에 없는 메뉴(나중에 생기는 메뉴)는 가이드가 끝나면 열린다 */
  const days = (P, o) => S.M.day - o.d0, nw = P => MM.wealth(P, S.M).total;
  const UNLOCK = {
    home: { why: '처음부터', ok: () => true }, market: { why: '처음부터', ok: () => true }, news: { why: '처음부터', ok: () => true },
    portfolio: { why: '가이드 2단계(첫 매수)를 마치면 열립니다', ok: (P, o) => o.q >= 2 },
    research: { why: '가이드 3단계(시간 보내기)를 마치면 열립니다', ok: (P, o) => o.q >= 3 },
    league: { why: '가이드 4단계(숨은 정보)를 마치면 열립니다', ok: (P, o) => o.q >= 4 },
    career: { why: '가이드 5단계(첫 달 결산)를 마치면 열립니다', ok: (P, o) => o.q >= 5 },
    life: { why: '게임 안에서 2개월이 지나면 열립니다', ok: (P, o) => o.q >= 5 && days(P, o) >= 42 },
    business: { why: '레벨 3이 되거나 게임 안에서 3개월이 지나면 열립니다', ok: (P, o) => o.q >= 5 && (P.lv >= 3 || days(P, o) >= 63) },
    wealth: { why: '레벨 5가 되거나 순자산 1,500만 원을 넘으면 열립니다', ok: (P, o) => o.q >= 5 && (P.lv >= 5 || nw(P) >= 1.5e7) },
    shop: { why: 'LIFE가 열리고 순자산 2,000만 원을 넘으면 열립니다', ok: (P, o) => o.q >= 5 && days(P, o) >= 42 && nw(P) >= 2e7 },
    office: { why: 'LIFE가 열리고 순자산 2,000만 원을 넘으면 열립니다', ok: (P, o) => o.q >= 5 && days(P, o) >= 42 && nw(P) >= 2e7 },
    academy: { why: 'BUSINESS와 함께 열립니다 (레벨 3 또는 3개월)', ok: (P, o) => o.q >= 5 && (P.lv >= 3 || days(P, o) >= 63) }   /* 통합(8.6.0): 이 PR 뒤에 생긴 메뉴 */
  };
  MM.NAV_UNLOCK = UNLOCK;
  const live = () => { const P = S.P; return P && P.onb && !P.onb.off ? P.onb : null; };
  const isOpen = v => { const o = live(); if (!o || v === 'start') return true; if (o.open[v]) return true; const u = UNLOCK[v]; return u ? !!u.ok(S.P, o) : o.q >= QUESTS.length; };
  const why = v => (UNLOCK[v] ? UNLOCK[v].why : '가이드를 마치면 열립니다');
  const label = v => { const b = $(`.nav[data-v="${v}"] em`); return b ? b.textContent.replace(/\s*NEW$/, '').trim() : v.toUpperCase(); };
  UI.isOpen = isOpen;

  /* ── 새 게임: '첫 투자'로 시작하면 가이드 상태를 만든다 */
  const newGame0 = MM.newGame;
  MM.newGame = function (cfg) {
    const G = newGame0(cfg);
    if (cfg && cfg.camp === 'first') G.P.onb = { q: 0, d0: G.M.day, rep0: (G.P.st && G.P.st.rep) || 0, f: {}, open: { home: 1, market: 1, news: 1 }, fresh: {}, t0: Date.now(), at: [] };
    return G;
  };

  /* ── 캠페인 목표: 1년 뒤 리그 3위 이내. 순위 계산은 5거래일마다 한 번만 */
  const goal0 = MM.goal;
  MM.goal = function (G) {
    const g = goal0(G); if (g.camp.k !== 'first') return g;
    const P = G.P, M = G.M; if (!P._rk || M.day - P._rk.d >= 5 || (g.days != null && g.days <= 0)) P._rk = { d: M.day, me: MM.rank(P, M).me };
    const n = (M.rivals ? M.rivals.length : 8) + 1, me = P._rk.me;
    g.prog = Math.max(0, Math.min(1, (n - me) / (n - 3))); g.cur = `리그 ${me}위 / ${n}명`; if (g.days != null && g.days <= 0) g.win = me <= 3;
    return g;
  };

  /* ── 진행 검사: 렌더가 끝날 때마다 상태를 보고 판정한다(버튼마다 훅을 걸지 않는다) */
  let busy = false;
  function check() {
    if (busy) return; const o = live(); if (!o || !S.G) { card(); highlight(); return; } busy = true; let changed = false;
    try {
      while (o.q < QUESTS.length && QUESTS[o.q].ok(S.P, o)) {
        const Q = QUESTS[o.q]; Q.give(S.G); o.at.push(Date.now() - o.t0); o.q++; changed = true;
        UI.toast(`가이드 ${o.q}/${QUESTS.length} 완료: ${Q.ko} — ${Q.rw}`, 'gold');
        if (o.q === QUESTS.length) UI.toast(`가이드 완료 (${Math.max(1, Math.round(o.at[o.at.length - 1] / 60000))}분). 다음 목표: 1년 뒤 리그 3위`, 'gold');
      }
      for (const v in UNLOCK) if (!o.open[v] && isOpen(v)) { o.open[v] = 1; o.fresh[v] = 1; changed = true; if (UNLOCK[v].why !== '처음부터') UI.toast(`새 메뉴: ${v.toUpperCase()}`, 'gold'); }
      if (changed) { UI.header(); UI.save(); }
    } finally { busy = false; }
    card(); highlight();
  }
  UI.onbCheck = check;

  /* ── 가이드 카드(오른쪽 아래 고정) */
  function card() {
    let el = $('#onb'); if (!el) { el = document.createElement('div'); el.id = 'onb'; document.body.appendChild(el); }
    const o = live(); if (!o || !S.G || S.view === 'start' || o.fin) { el.className = ''; el.innerHTML = ''; return; }
    const n = QUESTS.length;
    if (o.q >= n) { el.className = 'on'; el.innerHTML = `<div class="onb-h"><span class="chip gold">가이드 완료</span><button class="btn sm ghost" data-act="onbFin" title="닫기">${ic('x')}</button></div><b>한 바퀴를 돌았습니다</b><p>다음 목표는 <b>1년 뒤 리그 3위 이내</b>입니다. 남은 메뉴는 레벨과 순자산에 따라 열립니다 — 잠긴 메뉴를 누르면 조건이 나옵니다.</p><div class="onb-f"><button class="btn sm pri" data-act="onbFin">계속하기</button></div>`; return; }
    const Q = QUESTS[o.q];
    el.className = 'on'; el.innerHTML = `<div class="onb-h"><span class="chip acc">가이드 ${o.q + 1} / ${n}</span><div class="onb-dots">${QUESTS.map((_, i) => `<i class="${i < o.q ? 'd' : i === o.q ? 'c' : ''}"></i>`).join('')}</div></div>
      <b>${esc(Q.ko)}</b><p>${esc(Q.d)}</p><div class="onb-rw">${ic('medal')} 보상: ${esc(Q.rw)}</div>
      <div class="onb-f"><button class="btn sm ghost" data-act="onbOff" title="모든 메뉴를 열고 가이드를 끕니다">가이드 끄기</button><button class="btn sm" data-act="onbSkip">이 단계 건너뛰기</button></div>`;
  }
  /* 지금 눌러야 할 곳에 테두리 표시 */
  function highlight() {
    document.querySelectorAll('.onb-hi').forEach(e => e.classList.remove('onb-hi'));
    const o = live(); if (!o || o.q >= QUESTS.length || !S.G || S.view === 'start') return;
    const sel = QUESTS[o.q].hi(); if (!sel) return; const t = $(sel); if (t) t.classList.add('onb-hi');
  }

  /* ── 사이드 메뉴: 잠금 표시와 NEW 배지. 가이드 중에는 1년·장기·자동 진행을 잠근다 */
  const header0 = UI.header;
  UI.header = function () {
    header0.apply(this, arguments); const o = live(); if (!o || !S.G) return;
    document.querySelectorAll('#side .nav').forEach(b => {
      const v = b.dataset.v; if (!isOpen(v)) { b.classList.add('lk'); b.dataset.act = 'navLk'; b.title = why(v); const k = b.querySelector('kbd'); if (k) k.innerHTML = ic('lock', 'width:11px;height:11px'); }
      else if (o.fresh[v]) { const em = b.querySelector('em'); if (em) em.insertAdjacentHTML('beforeend', ' <b class="onb-new">NEW</b>'); }
    });
    if (o.q < QUESTS.length) {
      document.querySelectorAll('#top [data-act="longOpen"], #top [data-act="adv"][data-n="252"]').forEach(b => { b.disabled = true; b.title = '가이드를 마치면 쓸 수 있습니다'; });
      if (o.q < 2) { const a = $('#top [data-act="auto"]'); if (a && !S.auto) { a.disabled = true; a.title = '첫 매수를 마치면 쓸 수 있습니다'; } }
    }
  };

  /* ── 이동 막기: 메뉴·단축키·화면 안 링크가 모두 UI.nav를 지난다. 주소창(#hash)은 렌더에서 막는다 */
  const nav0 = UI.nav;
  UI.nav = function (view, sym) {
    if (S.G && !isOpen(view)) { UI.toast(`${label(view)} — ${why(view)}`, ''); return; }
    const o = live(); if (o && o.fresh[view]) { delete o.fresh[view]; S.dirty = true; }
    return nav0.call(this, view, sym);
  };
  const render0 = UI.render;
  UI.render = function () {
    if (S.G && !isOpen(S.view)) S.view = 'home';
    const o = live(); if (o && o.fresh[S.view]) { delete o.fresh[S.view]; S.dirty = true; }
    render0.apply(this, arguments); check();
  };

  /* ── 결산 모달이 뜨면 5단계 완료 */
  const report0 = UI.showReport;
  UI.showReport = function (r) { const o = live(); if (o && r && !r.year) o.f.rep = 1; report0.apply(this, arguments); check(); };

  /* ── 기사를 직접 누르면 1단계 완료 */
  const set0 = UI.act.set;
  UI.act.set = function (e) { const o = live(); if (o && e.dataset.k === 'nw.sel') o.f.news = 1; return set0.apply(this, arguments); };

  Object.assign(UI.act, {
    navLk: e => UI.nav(e.dataset.v),
    onbSkip: () => { const o = live(); if (!o || o.q >= QUESTS.length) return; const Q = QUESTS[o.q]; o.at.push(Date.now() - o.t0); o.q++; (o.skip = o.skip || []).push(Q.k); UI.toast(`건너뜀: ${Q.ko}`, ''); UI.save(); UI.render(); },
    onbOff: () => UI.confirm('가이드 끄기', '<div>모든 메뉴가 바로 열리고 가이드 카드가 사라집니다. 이 게임에서는 다시 켤 수 없습니다.</div>', '끄기', () => { const o = live(); if (!o) return; o.off = 1; UI.save(); UI.render(); }),
    onbFin: () => { const o = live(); if (!o) return; o.fin = 1; UI.save(); card(); },
    onbStart: () => { S.v.ng.camp = 'first'; S.v.ng.seed = ''; UI.act.startGame(); },
    onbMore: () => { S.v.ng.more = !S.v.ng.more; if (S.v.ng.more && S.v.ng.camp === 'first') S.v.ng.camp = 'free'; UI.render(); }
  });

  /* ── 시작 화면: 처음에는 카드 한 장과 버튼 하나. 나머지 방식은 펼쳐서 고른다 */
  const start0 = UI.views.start.render;
  UI.views.start.render = function () {
    if (S.v.ng.more) return `<div style="max-width:1080px;margin:0 auto;padding:6px 0 0"><button class="btn sm ghost" data-act="onbMore">${ic('rotate-ccw')} 첫 화면으로</button></div>` + start0.apply(this, arguments);
    const c = MM.CAMPAIGNS.find(x => x.k === 'first');
    return `<div class="onb-start">
      <div class="onb-logo">MARKET <span class="acc">MASTERS</span></div>
      <div class="t2">${F.big(c.cap)}원으로 시작해 라이벌 8명을 이기는 투자 게임</div>
      <button class="onb-card" data-act="onbStart"><em>${c.en}</em><b>${c.ko}</b><small>AI 열풍이 막 시작됐다. 뉴스를 읽고, 사고, 결과를 확인하라. 가이드가 다섯 단계로 안내하고, 메뉴는 하나씩 열린다.</small><i>${F.big(c.cap)}원 · 매월 ${F.big(c.monthly)}원 · 목표: ${c.goal}</i></button>
      <button class="btn pri onb-go" data-act="onbStart">${ic('play')} 시작하기</button>
      ${(() => { const Cs = MM.CAMPAIGNS.filter(x => x.k !== 'first' && x.k !== 'free'), nD = Object.keys(MM.DIFF || {}).length;   /* 다른 방식도 첫 투자와 같은 크기의 카드로 — 링크 한 줄이면 첫 투자만 있는 줄 안다 (창립자 지적 2026-12-05) */
        return `<div class="onb-or"><span>또는</span></div><button class="onb-card alt" data-act="onbMore"><em>MORE WAYS TO PLAY</em><b>다른 방식으로 시작</b><small>시나리오 캠페인 ${Cs.length}종, 목표 없이 마음대로 하는 자유 플레이. 난이도와 시드(같은 세계를 다시 여는 번호)도 직접 고른다.</small><span class="onb-chips">${Cs.map(x => `<span>${esc(x.ko)}</span>`).join('')}<span class="free">자유 플레이</span></span><i>캠페인 ${Cs.length}종 · 자유 플레이 · 난이도 ${nD}단계 · 시드</i></button>
      <button class="btn onb-go alt" data-act="onbMore">${ic('layers')} 방식 고르기</button>`; })()}
      ${S.G ? `<button class="btn" data-act="nav" data-v="home">${ic('x')} 진행 중인 게임으로 돌아가기</button>` : ''}
      <a class="onb-more" data-act="import">저장 불러오기 — 내보낸 저장이나 기기에 남은 보관본</a>
      <span class="t3" style="font-size:11px;max-width:460px;line-height:1.5;text-align:center">등장하는 기업·가격·뉴스는 모두 가상 데이터입니다. 실제 금융시장과 무관하며 투자 조언이 아닙니다.</span></div>`;
  };

  /* ── 환영 모달: '첫 투자'는 두 줄로 줄이고, 개념 설명은 가이드 카드로 나눴다 */
  const welcome0 = UI.welcome;
  UI.welcome = function () {
    if (!live()) return welcome0.apply(this, arguments);
    UI.modal(`<h3>FIRST TRADE</h3><div class="b"><div style="line-height:1.7">투자 계좌에 <b class="gold num">${F.won(S.P.cap)}원</b>이 있고, 매월 <b class="num">${F.won(S.P.monthly)}원</b>이 더 들어옵니다.<br>오른쪽 아래 <b>가이드</b>를 따라가면 20분쯤 걸려 한 바퀴를 돕니다. 목표는 <b>1년 뒤 리그 3위</b>입니다.</div></div><div class="f"><button class="btn pri" data-act="close">시작</button></div>`);
  };
})();
