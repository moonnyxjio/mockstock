/* MARKET MASTERS — 폰 화면 셸(K-05 · QA-03)과 시작 화면 정체성(K-06 · QA-05). PRE-LAUNCH EXPERIENCE OVERHAUL B · C.
   다른 화면 파일을 고치지 않고 UI.header · UI.render · UI.nav · UI.views.start.render를 바깥에서 감싼다(index.html 맨 끝, onboard.js 뒤).
   - 폰(폭 760px 이하): 상단 고정 바 한 줄(순자산 · 날짜 · 1일 · 1주 · 1개월 · 자동 · 더보기). 경기 · AP · 레벨 · 1년 · 장기 · 설정은 「더보기」에 접는다.
     아래쪽 고정 이동 바(HOME · MARKET · RESEARCH · PORTFOLIO · 전체 메뉴). 가이드 잠금(UI.isOpen)을 그대로 따른다.
   - 데스크톱(761px 이상)은 바꾸지 않는다.
   - 시작 화면: 「투자 게임」 한 줄 소개를 종합 자본주의 시뮬레이션 소개로 바꾸고, 지금 실제로 있는 길 7가지를 접힌 목록으로 보여 준다.
   문구는 아래 TXT에 모았다(영어판 때 이 객체만 바꾼다). */
(function () {
  const MM = window.MM, UI = MM && MM.UI; if (!UI) return;
  const S = UI.S, F = UI.F, ic = UI.ic, esc = UI.esc;
  const $ = (s, r) => (r || document).querySelector(s);
  const PHONE = '(max-width: 760px)';
  const mq = window.matchMedia ? window.matchMedia(PHONE) : { matches: false, addEventListener() {} };
  const isPhone = () => !!mq.matches;
  MM.UI.isPhone = isPhone;

  /* ── 문구 (한국어). 아직 없는 기능은 넣지 않는다 — 각 줄은 지금 main에 있는 메뉴와 기능만 가리킨다 */
  const TXT = {
    en: 'THE ULTIMATE CAPITALISM SIMULATOR',
    slogan: '돈을 벌어라. 제국을 건설하라.',
    lead: cap => `${cap}원으로 시작하는 경제 · 경영 · 투자 · 인생 시뮬레이션. 라이벌 8명과 경쟁 기업들이 플레이어와 상관없이 움직이는 세계에서, 어떤 길로 부를 쌓을지는 직접 고릅니다.`,
    more: '가상의 금융시장과 실물경제에서 투자하고, 가게를 열고, 회사를 키우고, 그 결과를 감당하는 자본주의 시뮬레이션',
    pathsH: '이 세계에서 걸을 수 있는 길',
    pathsNote: '직업을 하나 고르는 게임이 아닙니다. 같은 세계에서 여러 길을 섞어 걸을 수 있고, 첫 투자 가이드로 시작하면 메뉴는 하나씩 열립니다.',
    paths: [
      { k: 'inv', icon: 'chart-candlestick', ko: '투자자', en: 'INVESTOR', d: '주식 · 채권 · 외환 · 원자재 · 가상자산을 사고팔고, 분석 포인트로 숨은 정보를 산다', at: 'MARKET · RESEARCH' },
      { k: 'own', icon: 'wallet', ko: '개인사업자', en: 'OWNER', d: '과외 · 프리랜서 · 디지털 콘텐츠 같은 소자본 일부터 가게 · 직영점 · 프랜차이즈까지', at: 'BUSINESS' },
      { k: 'fnd', icon: 'factory', ko: '기업가', en: 'FOUNDER', d: '회사를 세우고 제품을 내고, 투자를 받고, 상장한다', at: 'BUSINESS' },
      { k: 'tyc', icon: 'landmark', ko: '그룹 총수', en: 'TYCOON', d: '다른 회사를 인수하고 지주회사 아래로 묶어 그룹을 만든다', at: 'BUSINESS · WEALTH' },
      { k: 'aca', icon: 'library', ko: '대학 설립자', en: 'PATRON', d: () => `인재를 발굴하고, 설립 기금 ${F.big(MM.AC_MIN || 3e10)}원 이상으로 대학을 세워 연구와 장학생을 키운다`, at: 'ACADEMY' },
      { k: 'wlt', icon: 'gem', ko: '자산가', en: 'WEALTH', d: '부동산 · 명품 · 경매 · 저택, 비서실과 패밀리오피스로 재산을 굴린다', at: 'LIFE · SHOPPING · PRIVATE OFFICE' },
      { k: 'inf', icon: 'users', ko: '영향력 있는 인물', en: 'INFLUENCE', d: 'VIP 면담 · 초청 · 사교 행사, 대학 기부, 사람들과 쌓는 관계', at: 'PRIVATE OFFICE · PEOPLE' }
    ],
    menu: '전체 메뉴', more1: '더보기', fold: '접기', locked: '잠김', help: '도움말'
  };
  /* 튜토리얼 세션(8.6.40)의 언어 단추가 영어를 고르면 소개 블록도 영어로. 메뉴 이름 등 나머지 화면은 아직 한국어다 */
  const TXT_EN = {
    en: TXT.en, slogan: 'BUILD YOUR WEALTH. RULE YOUR WORLD.',
    lead: cap => `An economy, business, investing and life simulator that starts with ₩${cap}. Eight rivals and competing companies move on their own — how you build your fortune is up to you.`,
    pathsH: 'Paths you can take in this world',
    pathsNote: 'You do not pick one job. You can mix paths in the same world; the first-trade guide opens menus one by one.',
    paths: [
      { k: 'inv', d: 'Trade stocks, bonds, FX, commodities and crypto; buy hidden research with analysis points' },
      { k: 'own', d: 'From tutoring, freelancing and digital content to shops, branches and franchises' },
      { k: 'fnd', d: 'Found a company, ship products, raise funding and go public' },
      { k: 'tyc', d: 'Acquire other companies and group them under a holding company' },
      { k: 'aca', d: () => `Scout talent and found a university with an endowment of ₩${F.big(MM.AC_MIN || 3e10)}+, then grow research and scholars` },
      { k: 'wlt', d: 'Real estate, luxury goods, auctions and mansions — run a private office and a family office' },
      { k: 'inf', d: 'VIP meetings, invitations and social events, university donations, relationships with people' }
    ]
  };
  const tx = () => { const en = UI.learnLang && UI.learnLang() === 'en'; if (!en) return TXT; return Object.assign({}, TXT, TXT_EN, { paths: TXT.paths.map((p, i) => Object.assign({}, p, { ko: p.en, d: TXT_EN.paths[i].d })) }); };
  MM.ID_TXT = TXT; MM.ID_TXT_EN = TXT_EN;

  /* ═════════ B. 폰 상단 바 ═════════ */
  const V = { open: false };   // 더보기 펼침 — 화면 상태일 뿐 저장하지 않는다
  const BAR = [['home', 'house', 'HOME'], ['market', 'chart-candlestick', 'MARKET'], ['research', 'microscope', 'RESEARCH'], ['portfolio', 'briefcase-business', 'PORTFOLIO']];

  function phoneTop() {
    const top = $('#top'); if (!top) return;
    const on = isPhone() && !!S.G;
    document.body.classList.toggle('m-shell', on);
    if (!on) { top.classList.remove('m', 'mx'); return; }
    if (top.querySelector('.m-sum')) return;   // 이번 그리기에서 이미 붙였다
    const { M, P } = S; let w = null, pf = null; try { w = MM.wealth(P, M); pf = MM.perf(P, M); } catch (e) { return; }
    const d = MM.dateOf(M.day);
    top.classList.add('m'); top.classList.toggle('mx', V.open);
    top.insertAdjacentHTML('afterbegin', `<button class="m-sum" data-act="mTop" aria-expanded="${V.open}" title="${F.won(w.total)}원 — 눌러서 ${V.open ? TXT.fold : '경기 · 레벨 · 설정 보기'}">
      <b class="num">${F.big(w.total)}<small>원</small></b><span class="num">${esc(String(d).slice(2))} · <i class="${F.cls(pf.day)}">${F.pct(pf.day)}</i></span></button>`);
    /* 1년 · 장기는 한 줄에 안 들어가므로 펼친 줄로 옮겨 보인다 — 원래 단추는 CSS로만 숨긴다(가이드가 disabled를 거는 대상 그대로) */
    const tc = top.querySelector('.tc'), ex = [];
    if (tc) tc.querySelectorAll('[data-act="adv"][data-n="252"], [data-act="longOpen"]').forEach(b => { const c = b.cloneNode(true); c.classList.add('m-cl'); ex.push(c.outerHTML); });
    top.insertAdjacentHTML('beforeend', `<button class="btn sm m-tg" data-act="mTop" aria-expanded="${V.open}" aria-label="${V.open ? TXT.fold : TXT.more1}">${ic(V.open ? 'x' : 'layers', 'width:16px;height:16px')}</button><div class="m-x">${ex.join('')}</div>`);
  }

  /* ═════════ B. 폰 아래쪽 이동 바 ═════════ */
  function phoneBar() {
    let bar = $('#mbar'); const on = isPhone() && !!S.G && S.view !== 'start';
    document.body.classList.toggle('m-bar', on);
    if (!on) { if (bar) bar.remove(); return; }
    if (!bar) { bar = document.createElement('nav'); bar.id = 'mbar'; bar.setAttribute('aria-label', '주요 메뉴'); document.body.appendChild(bar); }
    const open = v => (UI.isOpen ? UI.isOpen(v) : true);
    const hi = sel => { const e = $('#side .nav.onb-hi'); return e && e.dataset.v === sel; };
    const inBar = BAR.some(b => b[0] === S.view);
    const html = BAR.map(([v, i, l]) => `<button class="m-bi${S.view === v ? ' on' : ''}${open(v) ? '' : ' lk'}${hi(v) ? ' onb-hi' : ''}" data-act="${open(v) ? 'mGo' : 'navLk'}" data-v="${v}">${ic(open(v) ? i : 'lock', 'width:19px;height:19px')}<span>${l}</span></button>`).join('')
      + `<button class="m-bi${inBar ? '' : ' on'}" data-act="mMenu">${ic('layers', 'width:19px;height:19px')}<span>${inBar ? TXT.menu : esc(navLabel(S.view))}</span></button>`;
    if (bar.innerHTML !== html) bar.innerHTML = html;
  }
  const navLabel = v => { const b = $(`#side .nav[data-v="${v}"] em`); return b ? b.textContent.replace(/\s*(NEW|\d+|\+\d+)\s*$/, '').trim() : TXT.menu; };

  function menuSheet() {
    const items = [...document.querySelectorAll('#side .nav')].map(b => {
      const v = b.dataset.v, lk = b.classList.contains('lk'), em = b.querySelector('em'), sub = b.querySelector('span i');
      const svg = b.querySelector('svg'); const icon = lk ? ic('lock', 'width:16px;height:16px') : svg ? svg.outerHTML : '';
      return `<button class="m-mi${S.view === v ? ' on' : ''}${lk ? ' lk' : ''}" data-act="${lk ? 'navLk' : 'mGo'}" data-v="${esc(v)}" ${lk && b.title ? `title="${esc(b.title)}"` : ''}>${icon}<span><em>${em ? em.innerHTML : esc(v)}</em><i>${lk ? esc(b.title || TXT.locked) : sub ? esc(sub.textContent) : ''}</i></span></button>`;
    }).join('');
    UI.modal(`<h3>${TXT.menu}</h3><div class="b m-menu">${items}</div><div class="f">${UI.act.lnHelp ? `<button class="btn" data-act="lnHelp">? ${TXT.help}</button>` : ''}<button class="btn" data-act="system">${ic('settings')} 설정 · 저장</button><button class="btn pri" data-act="close">닫기</button></div>`);
    const m = $('#modal'); if (m) m.classList.add('m-sheet');
  }

  Object.assign(UI.act, {
    mTop: () => { V.open = !V.open; V.at = Date.now(); V.y0 = window.scrollY || 0; UI.header(); },
    mGo: e => { const v = e.dataset.v; const m = $('#modal'); if (m && m.classList.contains('on')) UI.closeModal(); UI.nav(v); },
    mMenu: () => menuSheet()
  });

  /* 모달이 닫히면 시트 표시를 지운다 */
  const close0 = UI.closeModal;
  if (close0) UI.closeModal = function () { const m = $('#modal'); if (m) m.classList.remove('m-sheet'); return close0.apply(this, arguments); };

  const header0 = UI.header;
  UI.header = function () { const r = header0.apply(this, arguments); try { phoneTop(); phoneBar(); } catch (e) { console.error('ui-mobile', e); } return r; };

  /* 폰에서 화면을 바꾸면 맨 위로 — 폰은 본문이 아니라 문서 전체가 스크롤된다 */
  const nav0 = UI.nav;
  UI.nav = function (view) { const was = S.view; const r = nav0.apply(this, arguments); if (isPhone() && S.view !== was) { V.open = false; try { window.scrollTo(0, 0); } catch (e) { } UI.header(); } return r; };

  /* 스크롤하면 펼친 더보기를 접고, 상단 바에 그림자를 준다 */
  /* 펼친 직후 0.4초 안의 스크롤(브라우저가 단추를 화면 안으로 끌어오는 것)은 무시하고, 그 뒤 48px 넘게 움직이면 접는다 */
  window.addEventListener('scroll', () => {
    if (!isPhone()) return; const y = window.scrollY || 0, top = $('#top');
    if (top) top.classList.toggle('m-sc', y > 4);
    if (V.open && Date.now() - (V.at || 0) > 400 && Math.abs(y - (V.y0 || 0)) > 48) { V.open = false; UI.header(); }
  }, { passive: true });
  mq.addEventListener && mq.addEventListener('change', () => { V.open = false; if (S.G) UI.render(); else UI.header(); });

  /* ═════════ C. 시작 화면 정체성 ═════════ */
  function hero(capWon) {
    const X = tx();
    return `<div class="id-hero"><div class="onb-logo">MARKET <span class="acc">MASTERS</span></div>
      <div class="id-en">${X.en}</div><div class="id-slogan">${X.slogan}</div>
      <p class="id-lead t2">${X.lead(capWon)}</p></div>`;
  }
  function paths() {
    const X = tx();
    return `<details class="id-paths"><summary>${ic('layers', 'width:15px;height:15px')} ${X.pathsH} <b class="num">${X.paths.length}</b></summary>
      <div class="id-grid">${X.paths.map(p => `<div class="id-p" data-k="${p.k}">${ic(p.icon, 'width:18px;height:18px')}<div><em>${p.en}</em><b>${p.ko}</b><small>${typeof p.d === 'function' ? p.d() : p.d}</small><i>${p.at}</i></div></div>`).join('')}</div>
      <p class="t3 id-note">${X.pathsNote}</p></details>`;
  }
  const start0 = UI.views.start && UI.views.start.render;
  if (start0) UI.views.start.render = function () {
    let h = start0.apply(this, arguments);
    const c = (MM.CAMPAIGNS || []).find(x => x.k === 'first'), cap = F.big(c ? c.cap : 1e7);
    /* 첫 화면(onboard.js · 8.6.40 ui-learn.js): 로고 + 「…투자 게임」 한 줄이면 둘 다 소개 블록으로, 소개 줄이 다르면(튜토리얼의 「어떻게 시작할까요?」) 로고 자리에만 붙인다 */
    const re = /<div class="onb-logo">[\s\S]*?<\/div>\s*<div class="t2">[^<]*<\/div>/;
    if (re.test(h)) h = h.replace(re, hero(cap));
    else if (h.includes('class="onb-logo"')) h = h.replace(/<div class="onb-logo">[\s\S]*?<\/div>/, hero(cap));
    /* 「다른 방식」 화면(ui-c.js)의 한 줄 소개 */
    h = h.replace('가상의 금융시장에서 정보를 모으고, 판단하고, 그 결과를 감당하는 투자 시뮬레이션', `<span class="id-en" style="display:block;margin:2px 0">${TXT.en}</span>${TXT.more}`);
    /* 길 목록: 첫 화면에서만, 저장 불러오기 링크 앞 */
    if (h.includes('id-hero') && !h.includes('id-paths')) h = h.includes('<a class="onb-more"') ? h.replace('<a class="onb-more"', paths() + '<a class="onb-more"') : h + paths();
    return h;
  };
})();
