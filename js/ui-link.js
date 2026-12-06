/* MARKET MASTERS — CONNECTED INVESTMENT (8.6.39, 거래·리서치 동선 세션 · 브랜치 claude/trade-research-link)
   베타테스터 요청 「매수창에 리서치 연결 버튼 만들어 주세요. 왔다 갔다 하기 힘들어요.」 → 종목 하나를 중심으로
   분석 · 판단 · 주문 · 보유 관리를 잇는 공통 종목 연결 층.

   공통 컴포넌트 (다른 화면 · 향후 통합 UI에서 그대로 쓴다):
     UI.lk.openTrade(sym, { side, type })    해당 종목이 선택된 주문창 (돌아가기 기록)
     UI.lk.openResearch(sym, { tab })        해당 종목의 상세 리서치 (돌아가기 기록)
     UI.lk.card()                            주문창 아래 「종목 핵심 정보」 카드 (#lk-card)
     UI.lk.tradeBar(sym)                     리서치 머리의 매수 · 매도 · 조건 주문 · 보유 현황 단추 (#lk-rsbar)
     UI.lk.rowBtns(sym)                      목록 줄 끝의 「분석 · 매도」 작은 단추
   data-act: lkTrade(sym, side, type) · lkRs(sym, tab) · lkBack · lkTab(k) · lkFold · lkTip(k) · lkChart · lkHold(sym)

   원칙
   - 엔진을 고치지 않는다. 숫자는 모두 기존 엔진(MM.ratios · MM.sectorMedian · MM.priceStats · MM.dcf · MM.holdings ·
     M.news · MM.COMPANIES)에서 읽는다. 엔진이 내지 않는 지표는 만들지 않는다. 잠긴 분석은 UI.gate로 똑같이 잠근다.
   - 주문 초안(방향 · 방식 · 수량 · 지정가 · 손절가 · 예약일 · 근거)을 종목별로 보관 → 다른 화면을 다녀와도 그대로,
     다른 종목의 수량이 딸려 오지 않는다. 주문을 자동으로 내지 않는다 — 복원은 입력값만, 체결은 사용자가 단추를 눌러야.
   - 리서치 중 가격이 바뀌면 주문창에 알림 · 예상 금액은 늘 최신 가격으로 다시 계산(calc) · 체결 직전 엔진(placeOrder)이 다시 검증.
   - 보관 상태는 화면 상태(S.v)에만 둔다 — 저장 형식은 바뀌지 않는다.
   - 튜토리얼 세션이 강조할 수 있도록 고정 id를 쓴다: #lk-card · #lk-tabs · #lk-open · #lk-back · #lk-rsbar · #lk-buy · #lk-sell · #lk-cond · #lk-hold */
(function () {
  const MM = window.MM, UI = MM.UI; if (!UI || !UI.views || !UI.views.market) return;
  const S = UI.S, F = UI.F, V = UI.views, ic = UI.ic, esc = UI.esc, $ = s => document.querySelector(s);

  /* ── 문자열 (ko / en) ── */
  const TXT = {
    ko: { card: '종목 핵심 정보', open: '상세 리서치', back: '돌아가기', backTo: { market: '주문창으로 돌아가기', research: '리서치로 돌아가기', portfolio: '포트폴리오로 돌아가기', news: '뉴스로 돌아가기' },
      tabs: { sum: '요약', fin: '재무', val: '가치평가', news: '뉴스', risk: '위험', chart: '차트' }, more: '자세히', less: '접기',
      buy: '매수', sell: '매도', cond: '조건 주문', hold: '보유 현황', noPos: '보유하지 않음', analyze: '분석',
      pxMoved: (a, b, p) => `리서치를 보는 동안 가격이 ${a} → ${b}(${p}) 바뀌었습니다. 예상 주문 금액을 최신 가격으로 다시 계산했습니다.`,
      draftKept: '입력하던 주문을 그대로 가져왔습니다', noRs: '이 자산은 기업 리서치가 없습니다. 시세 · 차트 · 뉴스로 판단합니다.' },
    en: { card: 'Key facts', open: 'Full research', back: 'Back', backTo: { market: 'Back to order ticket', research: 'Back to research', portfolio: 'Back to portfolio', news: 'Back to news' },
      tabs: { sum: 'Summary', fin: 'Financials', val: 'Valuation', news: 'News', risk: 'Risks', chart: 'Chart' }, more: 'More', less: 'Less',
      buy: 'Buy', sell: 'Sell', cond: 'Conditional', hold: 'Holding', noPos: 'Not held', analyze: 'Research',
      pxMoved: (a, b, p) => `Price moved ${a} → ${b} (${p}) while you were researching. Order estimate recalculated at the latest price.`,
      draftKept: 'Your order draft was kept', noRs: 'No company research for this asset. Use price, chart and news.' }
  };
  const T = () => TXT[(MM.LANG || 'ko') === 'en' ? 'en' : 'ko'];
  /* 초보자용 짧은 용어 설명 — 누르면 토스트, 데스크톱은 마우스를 올려도 보인다 */
  const GL = {
    per: 'PER(주가수익비율) = 주가 ÷ 1주당 순이익. 이익에 비해 주가가 몇 배인지. 높을수록 미래 성장을 많이 기대하거나 비싸다는 뜻.',
    pbr: 'PBR(주가순자산비율) = 주가 ÷ 1주당 순자산. 1배보다 낮으면 장부상 자산보다 싸게 거래되는 중.',
    roe: 'ROE(자기자본이익률) = 순이익 ÷ 자기자본. 주주 돈으로 1년에 몇 %를 벌었는지.',
    debt: '부채비율 = 부채 ÷ 자기자본. 높을수록 빚이 많아 불황 · 금리 상승에 약하다. 금융업은 원래 높다.',
    opm: '영업이익률 = 영업이익 ÷ 매출. 본업으로 100원 팔아 몇 원 남기는지.',
    growth: '매출 성장률 = 최근 4분기 매출 ÷ 그 전 4분기 매출 − 1.',
    pnl: '평가손익 = 지금 팔면 얻을 금액 − 산 금액. 팔기 전까지는 확정되지 않는다(실현손익과 다름).',
    avg: '평균 매입단가 = 지금까지 산 금액 ÷ 보유 수량.',
    wt: '비중 = 이 종목 평가금액 ÷ 순자산. 한 종목 비중이 30%를 넘으면 그 종목 하나에 크게 흔들린다.',
    vol: '연 변동성 = 최근 60거래일 하루 수익률이 얼마나 출렁였는지를 1년 기준으로 환산한 값. 높을수록 위아래로 크게 움직인다.',
    med: '업종 중앙값 = 같은 업종 상장사들을 줄 세웠을 때 가운데 값. 이 기업이 업종 안에서 비싼지 싼지 비교하는 기준.',
    dcf: 'DCF = 앞으로 벌 현금을 현재 가치로 할인해 더한 값. 가정(성장률 · 할인율)에 따라 크게 달라진다.',
    cyc: '경기 민감도 = 경기가 좋아지고 나빠질 때 실적이 얼마나 크게 흔들리는지.',
    loss: '연속 적자 = 최근 공시 분기 가운데 순이익이 마이너스인 분기가 이어진 수. 적자가 길어지고 빚이 많으면 부도 · 상장폐지 위험이 커진다.'
  };
  const tip = (k, label) => `<span class="lk-tip" data-act="lkTip" data-k="${k}" title="${esc(GL[k])}">${label}</span>`;

  /* ── 상태: 종목별 주문 초안 · 돌아가기 · 가격 변동 알림 ── */
  const L = (UI.lk = UI.lk || {});
  const D = {};                 // 종목별 주문 초안 { side, type, qty, limit, stop, days, th, px }
  const FIELDS = ['side', 'type', 'qty', 'limit', 'stop', 'days', 'th'];
  let cur = null;               // 주문창이 지금 보여 주는 초안의 종목
  let linking = 0;              // 연결 이동 중이면 1 — 이때만 돌아가기 기록을 남긴다
  L.back = null;                // { view, sym, label, win, main, keeps }
  L.note = null;                // { sym, from, to }
  L.D = D;

  const stash = () => { const t = S.v.mk, s = cur || S.sym; if (!s || !S.M || !S.M.assets[s]) return; const d = {}; FIELDS.forEach(k => (d[k] = t[k])); d.px = S.M.assets[s].last; D[s] = d; };
  const load = (sym, intent) => {
    const t = S.v.mk, d = D[sym];
    if (d) FIELDS.forEach(k => (t[k] = d[k]));
    else { t.qty = ''; t.limit = ''; t.stop = ''; t.th = ''; if (t.type !== 'market' && t.type !== 'sched') t.type = 'market'; }
    if (intent && intent.side) t.side = intent.side;
    if (intent && intent.type) { t.type = intent.type; const a = S.M.assets[sym]; if (t.type === 'limit' && !t.limit) t.limit = String(MM.roundPx(a, a.last * (t.side === 'sell' ? 1.1 : 0.97))); }
    cur = sym;
  };
  const label = () => {
    const v = S.view, A = S.M.assets, a = A[S.sym], t = S.v.mk;
    if (v === 'market') { const q = F.num(t.qty); return a ? `${a.ko} ${t.side === 'buy' ? T().buy : T().sell}${q > 0 ? ' ' + F.qty(q) : ''}` : ''; }
    if (v === 'research') return a ? a.ko : '';
    return '';
  };
  const snap = () => {
    const main = $('#view'), keeps = {}; if (main) main.querySelectorAll('[data-keep]').forEach(e => { if (e.scrollTop) keeps[e.dataset.keep] = e.scrollTop; });
    return { view: S.view, sym: S.sym, label: label(), win: window.scrollY || 0, main: main ? main.scrollTop : 0, keeps };
  };
  const LINKABLE = ['market', 'research', 'portfolio', 'news'];
  /* 연결 이동: 지금 화면을 돌아가기로 기록하고 이동한다 */
  const go = (fn, toView) => {
    if (S.view === 'market') stash();
    const from = LINKABLE.includes(S.view) && S.view !== toView ? snap() : null, prev = L.back;
    if (from) L.back = from;   // 이동하면서 바로 그리므로 먼저 기록한다
    linking = 1; try { fn(); } finally { linking = 0; }
    if (S.view === (from || {}).view) L.back = prev;   // 실제로 화면이 바뀌지 않았으면(잠김 · 없는 종목) 되돌린다
    else if (L.back && L.back.view === S.view) { L.back = null; UI.render(); }
  };
  const restoreScroll = b => requestAnimationFrame(() => { const main = $('#view'); if (!main) return; for (const k in b.keeps) { const e = main.querySelector(`[data-keep="${k}"]`); if (e) e.scrollTop = b.keeps[k]; } main.scrollTop = b.main; if (b.win) window.scrollTo(0, b.win); });

  L.openTrade = (sym, o = {}) => go(() => {
    const A = S.M.assets; if (!A[sym]) return; if (S.view === 'market') stash();
    if (sym !== cur) load(sym, o); else { if (o.side) S.v.mk.side = o.side; if (o.type) load(sym, o); }
    S.v.mk.tab = 'trade'; UI.nav('market', sym);
  }, 'market');
  L.openResearch = (sym, o = {}) => {
    const a = S.M.assets[sym]; if (!a) return;
    if (a.cls !== 'stock' && a.cls !== 'ipo') return L.openTrade(sym);
    go(() => { if (o.tab) S.v.rs.tab = o.tab; UI.nav('research', sym); }, 'research');
  };

  /* ── 기존 동작 감싸기: 다른 화면에서 종목으로 이어지는 모든 단추가 같은 규칙을 따른다 ── */
  const A0 = UI.act;
  const wrapAct = (k, toView) => { const f0 = A0[k]; if (!f0) return; A0[k] = function (e) { const args = arguments; return go(() => f0.apply(this, args), toView); }; };
  { const pick0 = A0.pick; A0.pick = function (e) { const args = arguments; if (S.view === 'market') stash(); return go(() => pick0.apply(this, args), 'market'); }; }
  wrapAct('go', 'market'); wrapAct('research', 'research'); wrapAct('openNews', 'news');
  { const nav0 = UI.nav; UI.nav = function (view) { if (!linking && S.view === 'market') stash(); const r = nav0.apply(this, arguments); if (!linking) L.back = null; return r; }; }
  { const o0 = A0.order; A0.order = function () { const r = o0.apply(this, arguments); if (S.v.mk.qty === '' && D[S.sym]) { D[S.sym].qty = ''; } L.note = null; return r; }; }

  Object.assign(A0, {
    lkTrade: e => L.openTrade(e.dataset.sym || S.sym, { side: e.dataset.side, type: e.dataset.type }),
    lkRs: e => L.openResearch(e.dataset.sym || S.sym, { tab: e.dataset.tab }),
    lkBack: () => { const b = L.back; if (!b) return; if (S.view === 'market') stash(); L.back = null; linking = 1; try { if (b.view === 'market' && b.sym !== cur) load(b.sym); UI.nav(b.view, b.sym); } finally { linking = 0; } restoreScroll(b); },
    lkTab: e => { const t = S.v.mk; t.lkTab = e.dataset.k; t.lkOpen = true; UI.render(); },
    lkFold: () => { const t = S.v.mk; t.lkOpen = !t.lkOpen; UI.render(); },
    lkTip: e => UI.toast(GL[e.dataset.k] || '', ''),
    lkChart: () => { const el = $('#mk-chart'); if (el) el.scrollIntoView({ block: 'center', behavior: 'auto' }); },
    lkHold: e => go(() => { S.v.pf.tab = 'hold'; UI.nav('portfolio', e.dataset.sym); }, 'portfolio')
  });

  /* ── 돌아가기 막대 ── */
  L.bar = () => { const b = L.back; if (!b || b.view === S.view) return ''; const tx = T(); return `<div class="lk-back" id="lk-back" data-act="lkBack"><button class="btn sm" data-act="lkBack">← ${tx.backTo[b.view] || tx.back}</button>${b.label ? `<span class="t2">${esc(b.label)}</span>` : ''}</div>`; };

  /* ── 주문창 아래 「종목 핵심 정보」 ── */
  const relNews = (sym, n, since) => S.M.news.filter(x => x.syms && x.syms.includes(sym) && (since == null || x.d >= since)).slice(-n).reverse();
  const newsList = (arr) => arr.length ? arr.map(n => `<div class="news-i" data-act="openNews" data-id="${n.id}"><span class="sev s${n.sev}"></span><div class="hd"><b>${esc(n.head)}</b><small>${MM.dateOf(n.d)}</small></div></div>`).join('') : '<div class="empty" style="padding:8px">관련 뉴스 없음</div>';
  const kv = (k, v, cls) => `<div class="kv"><span>${k}</span><span class="${cls || ''}">${v}</span></div>`;
  const lossRun = fin => { let n = 0; for (let i = fin.length - 1; i >= 0 && fin[i].ni < 0; i--) n++; return n; };
  const weightAfter = () => {
    const { M, P } = S, t = S.v.mk, a = M.assets[S.sym], pos = P.pos[S.sym], q = MM.rq(a.cls, F.num(t.qty) || 0), nw = MM.netWorth(P, M); if (!(q > 0) || !(nw > 0)) return null;
    const have = pos ? pos.qty * a.last : 0, v = t.side === 'buy' ? have + q * a.last : Math.max(0, have - Math.min(q, pos ? pos.qty : 0) * a.last);
    return v / nw;
  };

  const stockTabs = (sym, k) => {
    const { M, P } = S, a = M.assets[sym], co = M.cos[sym], def = MM.COMPANIES.find(c => c.sym === sym) || {}, rt = MM.ratios(M, sym), ps = MM.priceStats(a), fin = co.fin, med = x => MM.sectorMedian(M, co.sec, x), pos = P.pos[sym];
    const more = tab => `<button class="btn sm lk-more" data-act="lkRs" data-sym="${sym}" data-tab="${tab}">${T().open} ${ic('chevron-right')}</button>`;
    if (k === 'sum') {
      const n = relNews(sym, 1)[0];
      return `<div class="lk-q">이 회사는 무엇으로 돈을 버나요?</div><div class="lk-a">${esc(def.biz || '–')}</div>
        <div class="lk-q">최근 주가는 왜 움직였나요?</div><div class="lk-a">1개월 ${UI.chg(ps.r21, 1)} · 3개월 ${UI.chg(ps.r63, 1)}. ${n ? `가장 최근 관련 뉴스: <a href="#news" data-act="openNews" data-id="${n.id}">${esc(n.head)}</a> <small class="t3">${MM.dateOf(n.d)}</small>` : '최근 관련 뉴스가 없습니다 — 시장 전체 · 업종 흐름의 영향일 수 있습니다.'}</div>
        <div class="lk-q">실적은 좋아지고 있나요?</div><div class="lk-a">최근 4분기 매출 ${F.big(rt.rev)} (${tip('growth', '성장률')} ${UI.chg(rt.growth, 1)}), 순이익 ${F.big(rt.ni)}${rt.ni < 0 ? ' <span class="warn">적자</span>' : ''}.</div>${more('overview')}`;
    }
    if (k === 'fin') {
      const q = fin.slice(-4);
      return `<table class="tb lk-fin"><thead><tr><th>(억 원)</th>${q.map(f => `<th class="n">${MM.qLabel(f.qi).slice(2)}</th>`).join('')}</tr></thead><tbody>
        <tr><td>매출</td>${q.map(f => `<td class="n">${F.eok(f.rev)}</td>`).join('')}</tr><tr><td>영업이익</td>${q.map(f => `<td class="n ${f.ebit < 0 ? 'dn' : ''}">${F.eok(f.ebit)}</td>`).join('')}</tr><tr><td>순이익</td>${q.map(f => `<td class="n ${f.ni < 0 ? 'dn' : ''}">${F.eok(f.ni)}</td>`).join('')}</tr></tbody></table>
        ${kv(tip('growth', '매출 성장률'), F.pct(rt.growth, 1))}${kv(tip('opm', '영업이익률'), `${F.p0(rt.opm)} <small class="t3">업종 ${F.p0(med('opm'))}</small>`)}${kv(tip('roe', 'ROE'), `${F.p0(rt.roe)} <small class="t3">업종 ${F.p0(med('roe'))}</small>`)}${kv(tip('debt', '부채비율'), F.p0(rt.debtR, 0), rt.debtR > 2 && co.sec !== 'FIN' ? 'warn' : '')}${more('fin')}`;
    }
    if (k === 'val') {
      const v = S.v.rs, g = v.dg === '' ? Math.max(0, Math.min(co.gHat, 0.4)) : (F.num(v.dg) || 0) / 100, wacc = (F.num(v.dwacc) || 9) / 100, gT = (F.num(v.dgt) || 0) / 100, baseV = co.sec === 'FIN' ? rt.ni : rt.fcf;
      return `${kv(tip('per', 'PER'), F.x(rt.per))}${kv(tip('pbr', 'PBR'), F.x(rt.pbr, 2))}
        ${UI.gate('val', 3, () => `<div class="lk-q">업종과 비교하면 ${tip('med', '(업종 중앙값)')}</div>${[['PER', 'per', F.x], ['PBR', 'pbr', x => F.x(x, 2)]].map(([l, key, f]) => { const m = med(key), x = rt[key]; return kv(l, `${f(x)} <small class="t3">vs ${f(m)}</small> ${x != null && m ? UI.chg(x / m - 1, 0) : ''}`); }).join('')}`)}
        ${UI.gate('val', 10, () => { const d = baseV > 0 ? MM.dcf({ fcf: baseV, g, years: 5, gT, wacc, netDebt: rt.netDebt, shares: rt.sh }) : null; return d ? `${kv(tip('dcf', 'DCF 주당 가치'), `<span class="gold">${F.won(d.per)}원</span>`)}${kv('현재 주가 대비', UI.chg(d.per / rt.px - 1, 1))}<div class="t3 lk-fine">리서치 「가치 평가」 탭의 가정(성장률 · 할인율 · 영구 성장률)을 그대로 씁니다. 가정이 바뀌면 값도 바뀝니다.</div>` : `<div class="t3 lk-fine">최근 4분기 ${co.sec === 'FIN' ? '순이익' : '잉여현금흐름'}이 마이너스여서 DCF를 쓰기 어렵습니다.</div>`; })}
        <div class="t3 lk-fine">가치평가는 판단의 근거일 뿐 매수 · 매도 추천이 아닙니다.</div>${more('value')}`;
    }
    if (k === 'news') return `<div class="lk-news">${newsList(relNews(sym, 5))}</div>${more('overview')}`;
    if (k === 'risk') {
      const lr = lossRun(fin), h = pos ? MM.holdings(P, M).find(x => x.sym === sym) : null, since = h ? relNews(sym, 4, h.since) : [];
      return `<div class="lk-q">주요 위험</div><div class="lk-a warn">${esc(def.risk || '–')}</div>
        ${kv(tip('vol', '연 변동성'), F.p0(ps.vol, 0), ps.vol > 0.4 ? 'warn' : '')}${kv(tip('debt', '부채비율'), F.p0(rt.debtR, 0) + (co.sec === 'FIN' ? ' <small class="t3">금융업</small>' : ''), rt.debtR > 2 && co.sec !== 'FIN' ? 'warn' : '')}${kv(tip('cyc', '경기 민감도'), co.p.cyc >= 1.2 ? '높음' : co.p.cyc >= 0.6 ? '보통' : '낮음')}${kv(tip('loss', '연속 적자'), lr ? `<span class="${lr >= 3 ? 'up' : 'warn'}">${lr}분기</span>` : '없음')}
        ${!a.active ? `<div class="warn lk-fine">${a.bankrupt ? '상장폐지(부도) — 보유 주식은 손실로 확정됩니다.' : '상장폐지(피인수)'}</div>` : ''}
        ${h ? `<div class="lk-q">산 뒤로 무엇이 바뀌었나요?</div>${kv('보유 기간', `${M.day - h.since}일`)}${kv(tip('pnl', '평가손익'), `<span class="${F.cls(h.pnl)}">${F.sgn(h.pnl)}원 (${F.pct(h.ret, 1)})</span>`)}<div class="lk-news">${since.length ? newsList(since) : '<div class="t3 lk-fine">산 뒤로 이 종목 관련 뉴스가 없습니다 — 시장 · 업종 전체의 흐름일 수 있습니다.</div>'}</div>` : ''}${more('overview')}`;
    }
    return `<div class="lk-a">위쪽 차트에서 일 · 주 · 월 봉과 이동평균을 볼 수 있습니다.</div><div style="margin:6px 0">${UI.spark(a.c.slice(-90), 240, 36)}</div><button class="btn sm" data-act="lkChart">${ic('chart-candlestick')} 차트로 이동</button>`;
  };
  const otherBody = sym => {
    const M = S.M, a = M.assets[sym], ps = MM.priceStats(a), x = [];
    if (a.cls === 'etf') { const e = MM.ETFS.find(z => z.sym === sym); if (e) x.push(`<div class="lk-a">${esc(e.desc)}</div>`); }
    if (a.cls === 'bond') x.push(kv('수익률', a.y.toFixed(2) + '%') + kv('표면금리', a.cpn.toFixed(2) + '%') + kv('만기', a.T + '년') + '<div class="t3 lk-fine">시장 금리가 오르면 채권 가격은 내리고, 만기가 길수록 더 크게 움직입니다.</div>');
    if (a.cls === 'cmd' && a.uLast != null) x.push(kv('국제가', `$${a.uLast.toFixed(2)} / ${a.unit}`));
    x.push(kv('1개월', UI.chg(ps.r21, 1)) + kv('1년', UI.chg(ps.r252, 1)) + kv(tip('vol', '연 변동성'), F.p0(ps.vol, 0)));
    return x.join('') + `<div class="lk-q">관련 뉴스</div><div class="lk-news">${newsList(relNews(sym, 3))}</div><div class="t3 lk-fine">${T().noRs}</div>`;
  };

  L.card = () => {
    const { M, P } = S, sym = S.sym, a = M.assets[sym]; if (!a) return '';
    const t = S.v.mk, tx = T(), stock = a.cls === 'stock' && M.cos[sym], pos = P.pos[sym], h = pos ? MM.holdings(P, M).find(x => x.sym === sym) : null, wt = weightAfter(), co = stock ? M.cos[sym] : null, def = stock ? MM.COMPANIES.find(c => c.sym === sym) || {} : {};
    const k = stock ? (t.lkTab || 'sum') : null, open = t.lkOpen == null ? window.innerWidth > 820 : t.lkOpen, nt = L.note && L.note.sym === sym ? L.note : null;
    const core = `${nt ? `<div class="lk-note" id="lk-note">${ic('triangle-alert')} ${esc(tx.pxMoved(F.px(a, nt.from), F.px(a, nt.to), F.pct(nt.to / nt.from - 1)))}</div>` : ''}
      ${kv('현재가', `${F.px(a, a.last)} ${UI.chg(UI.dchg(a))}`)}${kv('분류', `${MM.CLASSES[a.cls]}${a.sec ? ' · ' + MM.SECTORS[a.sec].ko : ''}`)}
      ${h ? kv(tx.hold, `${F.qty(h.qty)} · ${tip('avg', '평단')} ${F.px(a, h.avg)}`) + kv(tip('pnl', '평가손익'), `<span class="${F.cls(h.pnl)}">${F.sgn(h.pnl)}원 (${F.pct(h.ret, 1)})</span>`) : kv(tx.hold, `<span class="t3">${tx.noPos}</span>`)}
      ${stock ? kv(tip('per', 'PER'), `${F.x(MM.ratios(M, sym).per)} <small class="t3">업종 ${F.x(MM.sectorMedian(M, co.sec, 'per'))}</small>`) + kv('주요 위험', `<span class="warn lk-risk">${esc(def.risk || '–')}</span>`) : ''}
      ${wt != null ? kv(tip('wt', '주문 후 예상 비중'), F.p0(wt, 0) + (wt > 0.3 ? ' — 집중 주의' : ''), wt > 0.3 ? 'warn' : '') : ''}`;
    const tabs = stock ? `<div class="seg lk-tabs" id="lk-tabs">${['sum', 'fin', 'val', 'news', 'risk', 'chart'].map(x => `<button class="${open && k === x ? 'on' : ''}" data-act="lkTab" data-k="${x}" id="lk-t-${x}">${tx.tabs[x]}</button>`).join('')}</div>` : '';
    const right = (stock || a.cls === 'ipo' ? `<button class="btn sm" id="lk-open" data-act="lkRs" data-sym="${sym}" data-tab="${({ sum: 'overview', fin: 'fin', val: 'value' })[k] || ''}">${ic('microscope')} ${tx.open}</button>` : '') + `<button class="btn sm" id="lk-fold" data-act="lkFold" title="${open ? tx.less : tx.more}">${ic('chevron-down', open ? 'transform:rotate(180deg)' : '')}</button>`;
    return UI.panel(tx.card, `<div class="lk-core">${core}</div>${tabs}${open ? `<div class="lk-body" id="lk-body">${stock ? stockTabs(sym, k) : otherBody(sym)}</div>` : ''}`, { id: 'lk-card', right, cls: 'lk-card' });
  };

  /* 주문창 머리의 「리서치」 단추 — 아래 카드를 펼치고 그 자리로 옮겨 준다. 주문 입력은 그대로 둔다 */
  L.tkBtn = () => `<button class="btn sm" id="lk-tkrs" data-act="lkFocus" title="${T().card}">${ic('microscope')} 리서치</button>`;
  A0.lkFocus = () => { const t = S.v.mk; if (!t.lkTab) t.lkTab = 'sum'; t.lkOpen = true; UI.render(); const el = $('#lk-card'); if (el) el.scrollIntoView({ block: 'nearest', behavior: 'auto' }); };

  /* ── 리서치 머리 단추 ── */
  L.tradeBar = sym => {
    const { M, P } = S, a = M.assets[sym], tx = T(), h = P.pos[sym] ? MM.holdings(P, M).find(x => x.sym === sym) : null; if (!a) return '';
    return `<span class="lk-rsbar" id="lk-rsbar"><button class="btn buy sm" id="lk-buy" data-act="lkTrade" data-sym="${sym}" data-side="buy" ${a.active ? '' : 'disabled'}>${tx.buy}</button><button class="btn sell sm" id="lk-sell" data-act="lkTrade" data-sym="${sym}" data-side="sell" ${h && a.active ? '' : 'disabled'} title="${h ? '' : tx.noPos}">${tx.sell}</button><button class="btn sm" id="lk-cond" data-act="lkTrade" data-sym="${sym}" data-side="${h ? 'sell' : 'buy'}" data-type="limit" ${a.active ? '' : 'disabled'} title="지정가 · 목표가 · 손절매 · 예약 주문">${ic('clock')} ${tx.cond}</button>${h ? `<button class="btn sm" id="lk-hold" data-act="lkHold" data-sym="${sym}" title="${tx.hold}">${F.qty(h.qty)}주 <span class="${F.cls(h.pnl)}">${F.pct(h.ret, 1)}</span></button>` : ''}</span>`;
  };
  L.rowBtns = sym => { const a = S.M.assets[sym]; if (!a) return ''; const tx = T(), rs = a.cls === 'stock' || a.cls === 'ipo'; return `<span class="lk-row">${rs ? `<button class="btn sm" data-act="lkRs" data-sym="${sym}" data-tab="overview" title="${tx.analyze}">${ic('microscope')}</button>` : ''}<button class="btn sm sell" data-act="lkTrade" data-sym="${sym}" data-side="sell" ${a.active ? '' : 'disabled'}>${tx.sell}</button></span>`; };

  /* ── 화면 감싸기 ── */
  const mk0 = V.market.render;
  V.market.render = function () {
    const t = S.v.mk;
    if (t.tab === 'trade') {
      const main = $('#view'), arrived = !main || main.dataset.v !== 'market';
      if (cur == null) cur = S.sym; else if (cur !== S.sym) load(S.sym);
      /* 다른 화면에서 돌아왔는데 그 사이 가격이 바뀌었으면 알린다 (입력한 수량이 있을 때만). 같은 화면에서 시간이 흐르는 건 주문창 숫자가 바로 바뀌므로 알리지 않는다 */
      const d = D[S.sym], a = S.M.assets[S.sym];
      if (arrived && d && d.px && a && d.px !== a.last && F.num(t.qty) > 0) L.note = { sym: S.sym, from: d.px, to: a.last };
      else if (arrived && L.note && L.note.sym !== S.sym) L.note = null;
    }
    return L.bar() + mk0.apply(this, arguments);
  };
  ['research', 'portfolio', 'news'].forEach(k => { const v = V[k]; if (!v) return; const r0 = v.render; v.render = function () { return L.bar() + r0.apply(this, arguments); }; });
})();
