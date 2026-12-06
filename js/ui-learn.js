/* MARKET MASTERS — 화면: 배움터(LEARN). 체험형 「첫 투자」 튜토리얼 카드 · 시작 화면 세 갈래 · 도움말(?) · 초보자 판단 도우미.
   상태와 판정은 js/learn.js, 문장은 js/learn-text.js. 기존 화면 코드는 고치지 않고 감싼다(js/onboard.js 뒤에 불러온다).
   - 카드는 모달이 아니다: 화면을 막지 않고, 대기 시간 · 애니메이션 강제가 없고, 언제든 접기 · 건너뛰기 · 끝내기.
   - 8.6.39 CONNECTED INVESTMENT(js/ui-link.js)의 고정 id(#lk-buy · #lk-sell · #lk-rsbar)가 있으면 리서치에서 그 단추를 강조한다 — 없으면 자체 이동 단추.
   - 「처음이에요」는 기존 「첫 투자」 시나리오와 메뉴 단계 개방(js/onboard.js)을 그대로 쓰고, 옛 5단계 가이드 카드 자리를 대신한다. */
(function () {
  const MM = window.MM, UI = MM.UI, S = UI.S, F = UI.F, ic = UI.ic, esc = UI.esc;
  const $ = (s, r) => (r || document).querySelector(s);
  const fill = MM.learnFill;
  S.v.ln = S.v.ln || { open: {}, hide: null };

  /* ── 언어: 기기에 기억한다(저장 파일과 무관) */
  const LK = 'mm-learn-lang';
  let lang = (() => { try { return localStorage.getItem(LK) || 'ko'; } catch (e) { return 'ko'; } })();
  const T = () => MM.LEARN_TXT[lang] || MM.LEARN_TXT.ko;
  UI.learnLang = () => lang;
  const setLang = l => { lang = MM.LEARN_TXT[l] ? l : 'ko'; try { localStorage.setItem(LK, lang); } catch (e) { } };
  const won = v => (v == null || !isFinite(v) ? '–' : lang === 'en' ? (v < 0 ? '-₩' : '₩') + F.won(Math.abs(v)) : F.won(v) + '원');
  const wonS = v => (v == null || !isFinite(v) ? '–' : (v > 0 ? '+' : v < 0 ? '-' : '') + won(Math.abs(v)).replace(/^-/, ''));
  const pct = (v, d = 1) => F.pct(v, d), p0 = (v, d = 0) => F.p0(v, d);

  const live = () => (S.P ? MM.tutLive(S.P) : null);
  const snap = () => { const t = S.v.mk, r = S.v.rs; return { view: S.view, sym: S.sym, cls: t.cls, side: t.side, qty: F.num(t.qty) || 0, range: t.range, int: t.int, rsTab: r.tab }; };

  /* ── 옛 5단계 가이드(js/onboard.js)와의 연결: 튜토리얼이 살아 있는 동안 옛 가이드는 멈추고 카드도 숨긴다 */
  const hold = P => !!(P && P.onb && MM.tutLive(P));
  if (MM.ONB_QUESTS) MM.ONB_QUESTS.forEach(q => { const ok0 = q.ok, hi0 = q.hi; q.ok = (P, o) => !hold(P) && ok0(P, o); q.hi = () => (hold(S.P) ? null : hi0()); });
  if (MM.NAV_UNLOCK) ['research', 'portfolio'].forEach(v => { const u = MM.NAV_UNLOCK[v]; if (!u) return; const ok0 = u.ok; u.ok = (P, o) => (P && P.tut && P.tut.steps && P.tut.steps.length && (MM.tutLive(P) || P.tut.st === 'done')) || ok0(P, o); });
  const onbQ = n => { const o = S.P && S.P.onb; if (o && !o.off && o.q < n) { o.q = n; } };
  function settleOnb() { const o = S.P && S.P.onb; if (!o || o.off) return; o.q = Math.max(o.q, (MM.ONB_QUESTS || []).length); o.fin = 1; }

  /* ── 단계마다 화면 값 */
  function heldSym() { const P = S.P, t = P.tut, tr = (P.trades || []).filter(x => x.side === 'buy' && !x.auto && P.pos[x.sym]); if (tr.length) return tr[tr.length - 1].sym; if (P.pos[S.sym]) return S.sym; return Object.keys(P.pos)[0] || null; }
  function ctx(k) {
    const P = S.P, M = S.M, a = M.assets[S.sym], c = { name: a ? a.ko : S.sym };
    if (k === 'cash') { const nw = MM.wealth(P, M).total, st = MM.netWorth(P, M) - P.cash; Object.assign(c, { cash: won(P.cash), stock: won(st), nw: won(nw) }); }
    if (k === 'price' || k === 'qty') { const n = a.c.length, ps = MM.priceStats(a), chg = a.c[n - 1] - (a.c[n - 2] || a.c[n - 1]); Object.assign(c, { px: won(a.last), chg: (chg >= 0 ? '+' : '') + F.won(chg), pct: pct(UI.dchg(a), 2), r21: pct(ps.r21), r252: ps.r252 == null ? '–' : pct(ps.r252), px10: won(a.last * 10), cash: won(MM.availCash(P, M)) }); }
    if (k === 'hold' || k === 'sell') { const s = heldSym(); if (s) { const p = P.pos[s], x = M.assets[s]; Object.assign(c, { name: x.ko, qty: F.qty(p.qty), avg: won(p.cost / p.qty), pnl: wonS(p.qty * x.last - p.cost), ret: pct((p.qty * x.last) / p.cost - 1) }); c.has = 1; } }
    if (k === 'spread') { const tw = MM.learnTopWeight(P, M); c.top = tw ? fill(T().topW, { name: M.assets[tw.sym].ko, w: p0(tw.w), n: tw.n }) : T().topNone; }
    if (k === 'risk') Object.assign(c, MM.learnWeakCount(M));
    return c;
  }
  const navSel = v => `#side .nav[data-v="${v}"]`;
  function target(k) {
    const v = S.view, t = S.v.mk;
    switch (k) {
      case 'cash': return '#top .nwm';
      case 'find': return v !== 'market' ? navSel('market') : '#alist';
      case 'price': { if (v !== 'market') return navSel('market'); const b = $('[data-k="mk.range"]'); return b ? b.closest('.seg') : null; }
      case 'research': return v !== 'market' && v !== 'research' ? navSel('market') : '.qhead [data-act="research"]';
      case 'fund': return v !== 'research' ? navSel('research') : '#ln-brief';
      case 'qty': return v === 'research' && $('#lk-buy') ? '#lk-buy' : v !== 'market' ? navSel('market') : t.side !== 'buy' ? '[data-k="mk.side"][data-v="buy"]' : '#tk-qty';
      case 'buy': return v === 'research' && $('#lk-buy') ? '#lk-buy' : v !== 'market' ? navSel('market') : t.side !== 'buy' ? '[data-k="mk.side"][data-v="buy"]' : !(F.num(t.qty) > 0) ? '#tk-qty' : '#tk-go';
      case 'hold': return navSel('portfolio');
      case 'time': return '#top [data-act="adv"][data-n="5"]';
      case 'sell': return v === 'research' && $('#lk-sell:not([disabled])') ? '#lk-sell' : v !== 'market' ? navSel('market') : t.side !== 'sell' ? '[data-k="mk.side"][data-v="sell"]' : !(F.num(t.qty) > 0) ? '#tk-qty' : '#tk-go';
      case 'spread': return v === 'portfolio' ? null : navSel('portfolio');
      default: return null;
    }
  }
  let lastKey = null, lastTgt = null;
  function highlight(scroll) {
    document.querySelectorAll('.ln-hi').forEach(e => e.classList.remove('ln-hi'));
    const t = live(); if (!t || t.st !== 'run' || !S.G || S.view === 'start') return; const k = t.steps[t.i]; let el = target(k); const key = k + '|' + S.view + '|' + (typeof el === 'string' ? el : el && (el.id || el.className)); if (typeof el === 'string') el = $(el); if (!el) return;
    el.classList.add('ln-hi'); if (key !== lastTgt) { lastTgt = key; scroll = true; }
    if (scroll) try { const r = el.getBoundingClientRect(), ch = parseFloat(getComputedStyle(document.body).getPropertyValue('--ln-h')) || 0; if (r.top < 0 || r.bottom > innerHeight - (narrow() ? ch : 0)) el.scrollIntoView({ block: 'center', inline: 'center' }); else if (el.closest('#side')) el.scrollIntoView({ block: 'nearest', inline: 'center' }); } catch (e) { }
  }

  /* ── 카드 */
  function el(id) { let e = $('#' + id); if (!e) { e = document.createElement('div'); e.id = id; document.body.appendChild(e); } return e; }
  const narrow = () => (typeof innerWidth === 'number' ? innerWidth <= 820 : false);
  function card() { card0(); const box = $('#ln-card'), pill = $('#ln-pill'), h = box && box.classList.contains('on') ? box.offsetHeight : pill && pill.classList.contains('on') ? pill.offsetHeight : 0; document.body.style.setProperty('--ln-h', h + 'px'); }
  function card0() {
    const box = el('ln-card'), pill = el('ln-pill'), P = S.P, t = P && P.tut;
    document.body.classList.toggle('ln-on', !!(S.G && t && (live() || (t.st === 'done' && !t.seen))));
    if (!S.G || S.view === 'start' || !t) { box.className = ''; box.innerHTML = ''; pill.className = ''; pill.innerHTML = ''; return; }
    const tx = T(), u = tx.ui, n = t.steps.length;
    if (t.st === 'done' && !t.seen) {
      const skipN = Object.keys(t.skip).length, min = Math.max(1, Math.round(((t.end || Date.now()) - t.t0) / 60000));
      box.className = 'on'; pill.className = ''; pill.innerHTML = '';
      box.innerHTML = `<div class="ln-h"><span class="chip gold">${esc(u.doneT)}</span><button class="btn sm ghost" data-act="lnLang" title="Language">${esc(u.lang)}</button></div>
        <b>${esc(t.mode === 'quick' ? u.quickTitle : u.title)}</b><p>${esc(fill(u.doneB, { min, done: Object.keys(t.done).length, skip: skipN ? fill(u.doneSkip, { n: skipN }) : '' }))}</p>${t.rwNow ? `<div class="ln-rw">${ic('medal')} ${esc(u.reward)}</div>` : ''}<p class="t3">${esc(u.doneNext)}</p>
        <div class="ln-f"><button class="btn sm pri" data-act="lnSeen">${esc(u.close)}</button></div>`; return;
    }
    if (t.st === 'pause') { box.className = ''; box.innerHTML = ''; pill.className = 'on'; pill.innerHTML = `<button class="btn sm" data-act="lnResume">${ic('play')} ${esc(u.resume)} <small class="t3">${t.i + 1}/${n}</small></button>`; return; }
    pill.className = ''; pill.innerHTML = '';
    if (t.st !== 'run') { box.className = ''; box.innerHTML = ''; return; }
    const k = t.steps[t.i], def = MM.tutStepDef(k), st = tx.steps[k] || { t: k, b: '', d: '' }, c = ctx(k), hide = S.v.ln.hide == null ? narrow() : S.v.ln.hide;
    let body = st.b; if ((k === 'hold' || k === 'sell') && !c.has) body = u.noHold;
    let extra = '';
    if (k === 'time') extra = `<div class="ln-prog"><i style="width:${Math.min(100, ((S.M.day - (t.mk.d || 0)) / MM.TUT_TIME_DAYS) * 100).toFixed(0)}%"></i></div><small class="t3">${esc(fill(u.timeN, { n: Math.min(MM.TUT_TIME_DAYS, S.M.day - (t.mk.d || 0)), need: MM.TUT_TIME_DAYS }))}</small>`;
    if (k === 'buy' && S.P.orders.some(o => o.st === 'open' && o.side === 'buy')) extra += `<small class="warn">${esc(u.openOrder)}</small>`;
    const goBtn = (() => {   /* 이동만 도와준다 — 주문 · 선택은 플레이어가 한다 */
      if ((k === 'find' || k === 'price' || k === 'qty' || k === 'buy' || k === 'sell' || k === 'research') && S.view !== 'market' && S.view !== 'research') return `<button class="btn sm" data-act="nav" data-v="market">${esc(u.toMarket)}</button>`;
      if ((k === 'qty' || k === 'buy' || k === 'sell') && S.view === 'research' && !$('#lk-rsbar')) return `<button class="btn sm" data-act="pick" data-sym="${esc(k === 'sell' ? heldSym() || S.sym : S.sym)}">${esc(u.toOrder)}</button>`;
      if (k === 'research' && S.view === 'research') return '';
      if (k === 'fund' && S.view !== 'research') return `<button class="btn sm" data-act="research" data-sym="${esc(S.sym)}">${esc(u.toResearch)}</button>`;
      if ((k === 'hold' || k === 'spread') && S.view !== 'portfolio') return `<button class="btn sm" data-act="nav" data-v="portfolio">${esc(u.toPortfolio)}</button>`;
      if (k === 'sell' && S.view === 'market') { const s = heldSym(); if (s && s !== S.sym) return `<button class="btn sm" data-act="pick" data-sym="${esc(s)}">${esc(S.M.assets[s].ko)}</button>`; }
      return '';
    })();
    box.className = 'on' + (hide ? ' cmp' : '');
    box.innerHTML = `<div class="ln-h"><span class="chip acc">${esc(t.mode === 'quick' ? u.quickTitle : u.title)} · ${esc(fill(u.step, { i: t.i + 1, n }))}</span><div class="ln-dots">${t.steps.map((s, i) => `<i class="${t.done[s] ? 'd' : t.skip[s] ? 's' : i === t.i ? 'c' : ''}"></i>`).join('')}</div><button class="btn sm ghost" data-act="lnLang" title="Language">${esc(u.lang)}</button></div>
      <b>${esc(st.t)}</b>${hide ? '' : `<p>${esc(fill(body, c))}</p>`}
      <div class="ln-do">${ic('target')}<span><em>${esc(u.doIt)}</em> ${esc(fill(st.d, c))}</span></div>${extra}
      <div class="ln-f"><span class="ln-l"><button class="btn sm ghost" data-act="lnBack" ${t.i ? '' : 'disabled'} title="${esc(u.back)}">${ic('chevron-right', 'transform:rotate(180deg)')}<span class="ln-tx">${esc(u.back)}</span></button><button class="btn sm ghost" data-act="lnHide">${esc(hide ? u.again : u.hide)}</button></span>
        <span class="ln-r">${goBtn}${def.kind === 'read' ? `<button class="btn sm pri" data-act="lnOk">${esc(u.ok)}</button>` : ''}<button class="btn sm" data-act="lnSkip">${esc(u.skip)}</button></span></div>
      <div class="ln-f2"><button class="lnk" data-act="lnLater">${esc(u.later)}</button><button class="lnk" data-act="lnQuit">${esc(u.quit)}</button></div>`;
  }

  /* ── 진행 검사: 렌더 · 주문창 입력 · 시간 진행 뒤마다 */
  let busy = false;
  function check() {
    if (busy) return; busy = true; let scroll = false;
    try {
      const P = S.P, t = live();
      if (S.G && t && t.st === 'run' && S.view !== 'start') {
        let moved = false;
        for (let g = 0; g < 3 && t.st === 'run' && MM.tutCheck(P, S.M, snap()); g++) { const k = MM.tutAdvance(P, S.M, snap()); moved = true; if (k === 'buy') onbQ(2); if (k === 'time') onbQ(3); }
        if (moved) { if (t.st === 'done') finish(); UI.save(); UI.header(); scroll = true; }
      }
      const k = t && t.st === 'run' ? t.steps[t.i] : null; if (k !== lastKey) { lastKey = k; scroll = true; }
      card(); highlight(scroll);
    } finally { busy = false; }
  }
  UI.learnCheck = check;
  function finish() {
    const P = S.P, t = P.tut; settleOnb();
    if (t.mode === 'full' && P.onb && !t.rw) { t.rw = 1; t.rwNow = 1; MM.addXP(S.G, 50, '튜토리얼'); P.ap += 2; P.sp += 1; }
  }

  /* ── 기존 함수 감싸기 */
  const render0 = UI.render; UI.render = function () { const r = render0.apply(this, arguments); check(); return r; };
  const hook0 = UI.hook.ticket; UI.hook.ticket = function () { const r = hook0 ? hook0.apply(this, arguments) : undefined; check(); return r; };
  const pick0 = UI.act.pick; UI.act.pick = function (e) { if (S.P) MM.tutFlag(S.P, 'pick'); return pick0.apply(this, arguments); };
  const header0 = UI.header;
  UI.header = function () {
    header0.apply(this, arguments); if (!S.G) return;
    const sys = $('#top [data-act="system"]'); if (sys && !$('#top [data-act="lnHelp"]')) sys.insertAdjacentHTML('beforebegin', `<button class="btn sm ghost ln-help" data-act="lnHelp" title="${lang === 'en' ? 'Help · tutorial' : '도움말 · 튜토리얼'}" aria-label="help">?</button>`);
  };
  /* 새 게임 직후: 고른 방식으로 튜토리얼 상태를 만들고, 튜토리얼이 대신 안내하므로 환영 창은 띄우지 않는다 */
  const welcome0 = UI.welcome;
  UI.welcome = function () {
    const m = UI._lnPend; UI._lnPend = null;
    if (!m || !S.P) return welcome0.apply(this, arguments);
    MM.tutInit(S.P, S.M, m, snap()); S.v.ln.hide = null; UI.save(); UI.render();
  };

  /* ── 시작 화면: 세 갈래 */
  const start0 = UI.views.start.render;
  UI.views.start.render = function () {
    if (S.v.ng.more) return start0.apply(this, arguments);
    const s = T().start, c = MM.CAMPAIGNS.find(x => x.k === 'first');
    const cardB = (act, cls, en, t, d, i) => `<button class="onb-card ${cls}" data-act="${act}"><em>${en}</em><b>${esc(t)}</b><small>${esc(d)}</small><i>${esc(i)}</i></button>`;
    return `<div class="onb-start ln-start">
      <div class="onb-logo">MARKET <span class="acc">MASTERS</span></div>
      <div class="t2">${esc(s.h)} <button class="btn sm ghost" data-act="lnLang" style="margin-left:6px">${esc(T().ui.lang)}</button></div>
      ${cardB('onbStart', '', 'NEW TO STOCKS', s.newT, s.newD, s.newI)}
      ${cardB('lnStartPro', 'pro', 'I KNOW STOCKS', s.proT, s.proD, s.proI)}
      ${cardB('lnStartNow', 'now', 'START NOW', s.skipT, s.skipD, s.skipI)}
      <span class="t3" style="font-size:11px">${esc(s.sub)}</span>
      <div class="onb-or"><span>${lang === 'en' ? 'or' : '또는'}</span></div>
      <button class="btn onb-go alt" data-act="onbMore">${ic('layers')} ${lang === 'en' ? 'Other campaigns · difficulty · seed' : '다른 방식으로 시작 — 캠페인 · 난이도 · 시드'}</button>
      ${S.G ? `<button class="btn" data-act="nav" data-v="home">${ic('x')} ${lang === 'en' ? 'Back to current game' : '진행 중인 게임으로 돌아가기'}</button>` : ''}
      <a class="onb-more" data-act="import">${lang === 'en' ? 'Load a save' : '저장 불러오기 — 내보낸 저장이나 기기에 남은 보관본'}</a>
      <span class="t3" style="font-size:11px;max-width:460px;line-height:1.5;text-align:center">${lang === 'en' ? 'All companies, prices and news are fictional. Not investment advice.' : '등장하는 기업·가격·뉴스는 모두 가상 데이터입니다. 실제 금융시장과 무관하며 투자 조언이 아닙니다.'}</span></div>`;
  };
  const freeStart = mode => { UI._lnPend = mode; const v = S.v.ng; v.camp = 'free'; v.diff = 'normal'; v.path = 'investor'; v.seed = ''; UI.act.startGame(); };
  const onbStart0 = UI.act.onbStart, onbMore0 = UI.act.onbMore;

  /* ── 도움말 */
  function help() {
    const h = T().help, u = T().ui, P = S.P, t = P && P.tut, lv = live(), pr = MM.tutProgress(P);
    const row = (title, d, btns) => `<div class="ln-hrow"><div><b>${esc(title)}</b><div class="t3">${esc(d)}</div></div><div class="ln-hb">${btns}</div></div>`;
    UI.modal(`<h3>${esc(h.h)}</h3><div class="b ln-helpb">
      ${lv ? `<button class="btn pri" data-act="lnResume">${ic('play')} ${esc(fill(h.resume, { i: pr.i + 1, n: pr.n }))}</button>` : ''}
      ${row(h.first, h.firstD, `<button class="btn sm ${lv ? '' : 'pri'}" data-act="lnRun" data-v="full">${esc(t && t.mode === 'full' && t.steps.length ? h.restart : h.start)}</button>`)}
      ${row(h.quick, h.quickD, `<button class="btn sm" data-act="lnRun" data-v="quick">${esc(t && t.mode === 'quick' ? h.restart : h.start)}</button>`)}
      <div class="ln-sec">${esc(h.modules)}</div><div class="ln-mods">${MM.LEARN_MODULES.map(m => `<span class="${m.st === 'ready' ? 'on' : ''}">${esc(h.mods[m.k] || m.k)} <small>${esc(m.st === 'ready' ? h.ready : h.planned)}</small></span>`).join('')}</div><div class="t3" style="font-size:10.5px">${esc(h.modNote)}</div>
      <div class="ln-sec">${esc(h.terms)}</div><table class="tb"><tbody>${h.gl.map(([a, b]) => `<tr><td style="width:96px">${esc(a)}</td><td class="t2" style="white-space:normal">${esc(b)}</td></tr>`).join('')}</tbody></table>
      <div class="ln-hrow"><div><b>${esc(h.lang)}</b></div><div class="seg"><button data-act="lnLangSet" data-v="ko" class="${lang === 'ko' ? 'on' : ''}">한국어</button><button data-act="lnLangSet" data-v="en" class="${lang === 'en' ? 'on' : ''}">English</button></div></div>
      </div><div class="f"><button class="btn" data-act="close">${esc(u.close)}</button></div>`);
  }
  UI.learnHelp = help;

  Object.assign(UI.act, {
    onbStart: e => { UI._lnPend = 'full'; return onbStart0 ? onbStart0(e) : undefined; },
    onbMore: e => { UI._lnPend = null; return onbMore0 ? onbMore0(e) : undefined; },
    lnStartPro: () => freeStart('quick'),
    lnStartNow: () => freeStart('none'),
    lnOk: () => { const P = S.P; if (!live()) return; MM.tutFlag(P, 'ok'); check(); },
    lnSkip: () => { const P = S.P, t = live(); if (!t) return; MM.tutSkip(P, S.M, snap()); if (t.st === 'done') finish(); UI.save(); UI.header(); check(); },
    lnBack: () => { if (MM.tutBack(S.P, S.M, snap())) { UI.save(); check(); } },
    lnLater: () => { if (MM.tutPause(S.P)) { UI.toast(T().ui.pauseT, ''); UI.save(); check(); } },
    lnResume: () => { UI.closeModal(); if (MM.tutResume(S.P, S.M, snap())) { S.v.ln.hide = null; UI.toast(T().ui.resumeT, ''); UI.save(); lastKey = null; check(); } },
    lnQuit: () => { if (MM.tutQuit(S.P)) { settleOnb(); UI.toast(T().ui.quitT, ''); UI.save(); UI.header(); UI.render(); } },
    lnSeen: () => { const t = S.P && S.P.tut; if (t) { t.seen = 1; delete t.rwNow; } UI.save(); check(); },
    lnHide: () => { const cur = S.v.ln.hide == null ? narrow() : S.v.ln.hide; S.v.ln.hide = !cur; card(); highlight(!cur ? false : true); },
    lnLang: () => { setLang(lang === 'ko' ? 'en' : 'ko'); if (S.view === 'start' || S.view === 'research') UI.render(); else { UI.header(); check(); } },
    lnLangSet: e => { setLang(e.dataset.v); UI.render(); help(); },
    lnHelp: () => help(),
    lnRun: e => { UI.closeModal(); MM.tutInit(S.P, S.M, e.dataset.v, snap()); S.v.ln.hide = null; lastKey = null; UI.save(); UI.render(); },
    lnQ: e => { const k = e.dataset.k; S.v.ln.open[k] = !S.v.ln.open[k]; if (S.P) MM.tutFlag(S.P, 'brief'); UI.render(); }
  });

  /* ── 초보자 판단 도우미 (RESEARCH 개요 맨 위) */
  UI.learnBrief = function (sym) {
    const B = MM.learnBrief(S.M, S.P, sym); if (!B) return '';
    const b = T().brief, open = S.v.ln.open, nd = `<span class="t3">${esc(b.nd)}</span>`;
    const q = (k, title, line, det) => `<div class="ln-q ${open[k] ? 'on' : ''}"><button class="ln-qh" data-act="lnQ" data-k="${k}">${ic(open[k] ? 'chevron-down' : 'chevron-right')}<b>${esc(title)}</b></button><div class="ln-qa">${line}</div>${open[k] && det ? `<div class="ln-qd">${det}</div>` : ''}</div>`;
    const m = B.move, e = B.earn, v = B.value;
    const same = m.r21 != null && m.sec21 != null && Math.abs(m.r21 - m.sec21) < 0.04;
    const mvLine = esc(fill(b.mv, { r21: m.r21 == null ? '–' : pct(m.r21), sec21: m.sec21 == null ? '–' : pct(m.sec21), mkt21: m.mkt21 == null ? '–' : pct(m.mkt21) })) + ' ' + esc(m.r21 == null || m.sec21 == null ? '' : same ? b.mvSame : b.mvMore);
    const mvDet = m.news.length ? `<div class="t3">${esc(b.mvNews)}</div>` + m.news.map(n => `<div class="news-i" data-act="openNews" data-id="${n.id}"><div class="hd"><b>${esc(n.head)}</b><small>${MM.dateOf(n.d)}</small></div></div>`).join('') : `<div class="t3">${esc(b.mvNoNews)}</div>`;
    const eLine = e.growth == null ? esc(b.eNA) : esc(fill(b.e1, { g: (e.growth >= 0 ? b.eUp : b.eDn) + ` (${pct(e.growth)})` })) + (e.lossStreak >= 2 ? ' <span class="warn">' + esc(fill(b.eLoss, { n: e.lossStreak })) + '</span>' : '');
    const eDet = e.ni4 != null && e.niP4 != null ? esc(fill(b.e2, { ni: F.eok(e.ni4), nip: F.eok(e.niP4), dir: e.niUp ? b.eBetter : b.eWorse })) : esc(b.eNA);
    const vLine = v.lvl === 'na' ? esc(fill(b.vNA, { pbr: F.x(v.pbr, 2), spbr: F.x(v.sPbr, 2) })) : esc(fill(b.v1, { per: F.x(v.per), sper: F.x(v.sPer) })) + ' <b>' + esc(v.lvl === 'high' ? b.vHigh : v.lvl === 'low' ? b.vLow : b.vMid) + '</b>';
    const vDet = esc(fill(b.v2, { g: pct(v.gHat) })) + ` <button class="btn sm" data-act="set" data-k="rs.tab" data-v="value">${esc(b.toVal)}</button>`;
    const rkTxt = r => { const s = b.rk[r.k]; if (!s) return ''; const val = r.k === 'debt' ? p0(r.v) : r.k === 'vol' ? p0(r.v) : r.k === 'cash' ? r.v.toFixed(1) : r.v; return esc(fill(s, { v: val })); };
    const rLine = B.risks.length ? rkTxt(B.risks[0]) + (B.risks.length > 1 ? ` <span class="t3">+${B.risks.length - 1}</span>` : '') : nd;
    const rDet = B.risks.slice(1).map(r => `<div>· ${rkTxt(r)}</div>`).join('');
    const rvTxt = r => { if (r.k === 'earn') return esc(r.v == null ? b.rv.earnNA : fill(b.rv.earn, { v: 'D-' + r.v })); const s = b.rv[r.k]; return s ? esc(fill(s, { v: r.k === 'weight' ? p0(r.v) : r.k === 'drop' ? pct(r.v) : '' })) : ''; };
    const rvLine = rvTxt(B.review[0]), rvDet = B.review.slice(1).map(r => `<div>· ${rvTxt(r)}</div>`).join('');
    const bizLine = (B.biz ? esc(B.biz) : nd) + (lang === 'en' && b.bizKo ? ` <span class="t3">${esc(b.bizKo)}</span>` : '');
    const bizDet = [B.prod ? esc(fill(b.prod, { v: B.prod })) : '', esc(fill(b.sec, { v: B.secKo }))].filter(Boolean).map(x => `<div>${x}</div>`).join('');
    const held = B.held ? `<div class="ln-held">${ic('briefcase-business')} ${esc(fill(b.held, { qty: F.qty(B.held.qty), avg: won(B.held.avg), pnl: wonS(B.held.pnl), ret: pct(B.held.ret) }))}</div>` : '';
    return `<section class="pn c12 ln-brief" id="ln-brief"><div class="pn-h"><h3>${esc(b.h)}<small>${esc(b.sub)}</small></h3><div class="r"><button class="btn sm ghost" data-act="lnLang">${esc(T().ui.lang)}</button><button class="btn sm" data-act="set" data-k="rs.tab" data-v="fin">${esc(b.toFin)}</button></div></div><div class="pn-b">
      ${held}<div class="ln-qs">${q('q1', b.q1, bizLine, bizDet)}${q('q2', b.q2, mvLine, mvDet)}${q('q3', b.q3, eLine, eDet)}${q('q4', b.q4, vLine, vDet)}${q('q5', b.q5, rLine, rDet)}${q('q6', b.q6, rvLine, rvDet)}</div>
      <div class="t3 ln-foot">${esc(b.foot)}</div></div></section>`;
  };
  if (UI.views.research) {
    const rs0 = UI.views.research.render;
    UI.views.research.render = function () {
      const html = rs0.apply(this, arguments), a = S.M && S.M.assets[S.sym];
      if (!a || a.cls !== 'stock' || S.v.rs.tab !== 'overview') return html;
      const br = UI.learnBrief(S.sym); if (!br) return html; const i = html.indexOf('<div class="grid">');
      return i < 0 ? br + html : html.slice(0, i) + '<div class="grid" style="margin-bottom:8px">' + br + '</div>' + html.slice(i);
    };
  }
  addEventListener('resize', () => { if (live() && S.v.ln.hide == null) card(); });
})();
