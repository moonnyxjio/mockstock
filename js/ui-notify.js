/* MARKET MASTERS — 화면: 알림 센터 · 결정의 순간 카드 (8.7.1 알림·결정 세션)
   - UI.deliver(evs, rest): 시간 진행 뒤 사건을 알림함에 넣고, 등급에 따라 띄울 것만 토스트로 보낸다(ui-core UI.advance가 부른다).
   - 상단 종 단추(UI.header를 감싼다)와 알림 센터(전체 · 중요만 · 등급별 · 브리핑 · 설정).
   - UI.decision을 다시 정의한다: 지금 결정 · 나중에 결정 · 무시 · 위임, 기한과 미결정 시 결과.
   - HOME 맨 위에 미룬 결정 줄을 덧붙인다(UI.views.home.render를 감싼다 — ui-a.js는 고치지 않는다). */
(function () {
  const MM = window.MM, UI = MM.UI, S = UI.S, F = UI.F, esc = UI.esc, ic = UI.ic, $ = s => document.querySelector(s);
  if (!S.v.ntf) S.v.ntf = { tab: 'all', cat: '', span: 5 };
  const LVC = { CRITICAL: 'up', IMPORTANT: 'gold', NORMAL: '', SOCIAL: 'acc', DIGEST: '' };
  const chip = lv => `<span class="chip ${LVC[lv]} ntf-lv">${MM.NTF_KO[lv]}</span>`;
  const TT = { CRITICAL: 'bad', IMPORTANT: 'gold', NORMAL: '', SOCIAL: '', DIGEST: '' };

  /* ── 전달: 긴급은 모두, 중요는 3개까지, 일반은 더 높은 것이 적을 때 1개. 나머지는 알림함에만 */
  UI.deliver = function (evs) {
    if (!S.G) return; const got = MM.ntfIngest(S.G, evs), show = got.filter(o => o.toast && !(o.it.lv === 'SOCIAL'));
    const rk = o => MM.NTF_LV.indexOf(o.it.lv), seen = new Set(), pick = [];
    for (const o of show.sort((a, b) => rk(a) - rk(b))) { if (seen.has(o.it.id)) continue; seen.add(o.it.id);
      const n = pick.filter(x => x.it.lv === o.it.lv).length, hi = pick.filter(x => rk(x) <= 1).length;
      if (o.it.lv === 'CRITICAL' || (o.it.lv === 'IMPORTANT' && n < 3) || (o.it.lv === 'NORMAL' && n < 1 && hi < 2) || (o.it.lv === 'DIGEST' && n < 1 && !hi)) pick.push(o); }
    pick.forEach(o => { const el = UI.toast((o.it.n > 1 ? `[${o.it.n}회] ` : '') + o.it.m, TT[o.it.lv] || ''); if (el && o.it.go) { el.classList.add('go'); el.title = '눌러서 바로 가기'; el.dataset.ntf = o.it.id; } });   // 8.7.6: 바로 가기가 있는 토스트는 누르면 그 화면 · 결정 창을 연다
    const rest = new Set(got.map(o => o.it.id)).size - pick.length; if (rest > 0 && pick.length) UI.toast(`그 밖의 알림 ${rest}건 — 상단 종 단추`, '');
  };

  /* 토스트 누르기 — #toasts는 pointer-events:none이라 .toast.go만 받는다(notify.css) */
  const tb = $('#toasts'); if (tb) tb.addEventListener('click', ev => { const t = ev.target.closest('.toast.go'); if (!t || !S.G) return; t.remove(); UI.act.ntfGo({ dataset: { id: t.dataset.ntf } }); });

  /* ── 상단 종 단추 */
  const h0 = UI.header;
  UI.header = function () {
    h0.apply(this, arguments); if (!S.G) return; const u = MM.ntfUnread(S.G), hot = u.CRITICAL + u.IMPORTANT, dq = (S.P.dq || []).length;
    const b = document.createElement('button'); b.className = 'btn sm ghost ntf-bell' + (u.CRITICAL ? ' crit' : ''); b.dataset.act = 'ntf'; b.title = `알림 센터 — 읽지 않은 알림 ${u.all}건(긴급 ${u.CRITICAL} · 중요 ${u.IMPORTANT})${dq ? ` · 미룬 결정 ${dq}건` : ''}`;
    b.innerHTML = `${ic('bell', 'width:16px;height:16px')}${hot + dq ? `<b class="ntf-badge">${hot + dq > 99 ? '99+' : hot + dq}</b>` : u.all ? '<i class="ntf-dot"></i>' : ''}`;
    const r = $('#top .top-r'), set = r && r.querySelector('[data-act="system"]'); if (set) r.insertBefore(b, set); else (r || $('#top')).appendChild(b);
  };

  /* ── 알림 센터 */
  const TABS = [['all', '전체'], ['imp', '중요만'], ['CRITICAL', '긴급'], ['NORMAL', '일반'], ['SOCIAL', '사람'], ['DIGEST', '요약'], ['brief', '브리핑'], ['cfg', '설정']];
  const goBtn = it => it.go ? `<button class="btn sm" data-act="ntfGo" data-id="${it.id}">바로 가기</button>` : '';
  function list(v) {
    const f = v.tab === 'imp' ? { imp: 1 } : MM.NTF_LV.includes(v.tab) ? { lv: v.tab } : {}; if (v.cat) f.cat = v.cat; if (v.tab === 'NORMAL' || v.tab === 'all') f.max = 150;
    const L = MM.ntfList(S.G, f), cats = Object.keys(MM.NTF_CAT);
    const head = `<div class="ntf-bar"><div class="seg ntf-cats">${[['', '모든 분야']].concat(cats.map(k => [k, MM.NTF_CAT[k]])).map(([k, l]) => `<button class="${v.cat === k ? 'on' : ''}" data-act="ntfSet" data-k="cat" data-v="${k}">${l}</button>`).join('')}</div><button class="btn sm" data-act="ntfRead" data-id="all">전체 읽음</button></div>`;
    const rows = L.map(it => `<div class="ntf-i${it.read ? '' : ' new'}${it.mute ? ' mute' : ''}" data-act="ntfOne" data-id="${it.id}">${chip(it.lv)}<span class="ntf-c">${MM.NTF_CAT[it.cat] || ''}</span><span class="ntf-m">${esc(it.m)}${it.n > 1 ? ` <b class="ntf-n">×${it.n}</b>` : ''}${it.mute ? ' <small class="t3">반복 — 띄우지 않음</small>' : ''}${it.sec ? ' <small class="t3">비서실 분류</small>' : ''}</span><span class="num ntf-d">${MM.dateOf(it.d).slice(2)}</span>${goBtn(it)}</div>`).join('');
    return head + (rows ? `<div class="ntf-list">${rows}</div>` : '<div class="empty">이 조건의 알림이 없습니다.</div>');
  }
  function brief(v) {
    const D = MM.ntfDigest(S.G, v.span), dq = MM.decQueue(S.G), sec = D.sec, by = D.by;
    const title = sec ? `${sec.role} ${esc(sec.name)}의 ${v.span === 1 ? '일간' : v.span === 5 ? '주간' : '월간'} 브리핑` : `${v.span === 1 ? '일간' : v.span === 5 ? '주간' : '월간'} 요약`;
    const cats = Object.keys(D.cat).sort((a, b) => D.cat[b] - D.cat[a]).map(k => `<span class="chip">${MM.NTF_CAT[k]} ${D.cat[k]}</span>`).join(' ');
    return `<div class="ntf-bar">${UI.seg('ntf.span', [[1, '일간'], [5, '주간'], [21, '월간']], v.span)}<span class="t3" style="font-size:11px">${MM.dateOf(D.from)} ~ ${MM.dateOf(D.to)}</span></div>
      <div class="ntf-brief"><h4>${title}</h4><p class="t2">${sec ? `${esc(sec.name)}: ` : ''}이 기간 알림 ${D.total}건 — ${MM.NTF_LV.map(l => `${MM.NTF_KO[l]} ${by[l]}`).join(' · ')}.${dq.length ? ` 미룬 결정 ${dq.length}건이 기다립니다.` : ''}${!sec ? ' <span class="t3">비서실에 비서 · 비서실장을 두면 일상 · 요약 알림을 대신 분류하고 한 달마다 브리핑을 올립니다.</span>' : ''}</p>
      <div style="margin:6px 0">${cats || '<span class="t3">알림 없음</span>'}</div>
      ${dq.length ? `<h5>기다리는 결정</h5>${dq.map(qRow).join('')}` : ''}
      <h5>먼저 볼 것</h5>${D.top.length ? D.top.map(it => `<div class="ntf-i" data-act="ntfOne" data-id="${it.id}">${chip(it.lv)}<span class="ntf-m">${esc(it.m)}</span><span class="num ntf-d">${MM.dateOf(it.d).slice(2)}</span>${goBtn(it)}</div>`).join('') : '<div class="t3">긴급 · 중요 알림이 없었습니다.</div>'}
      ${D.rep.length ? `<h5>자주 반복된 알림</h5>${D.rep.map(it => `<div class="ntf-i">${chip(it.lv)}<span class="ntf-m">${esc(it.m)} <b class="ntf-n">×${it.n}</b></span></div>`).join('')}` : ''}</div>`;
  }
  function cfg() {
    const c = MM.ntfState(S.P).cfg, tg = (act, k, on, dis) => `<button class="btn sm ${on ? 'gold-on' : ''}" data-act="${act}" data-k="${k}" ${dis ? 'disabled' : ''}>${on ? '켬' : '끔'}</button>`;
    const row = (l, d, r) => `<div class="kv ntf-cfg"><span><b>${l}</b><small class="t3">${d}</small></span><span>${r}</span></div>`;
    return `<div class="ntf-brief"><h5>토스트로 띄울 등급</h5><p class="t3" style="font-size:11px">끈 등급도 알림함에는 그대로 남습니다. 긴급 알림은 끌 수 없습니다.</p>
      ${MM.NTF_LV.map(l => row(`${chip(l)} ${MM.NTF_KO[l]}`, { CRITICAL: '즉각 대응이 필요한 위기', IMPORTANT: '중요한 결정 · 기한 · 손실', NORMAL: '일반 경영 · 투자 소식', SOCIAL: '메신저 · 인간관계 (메신저 창에는 따로 옵니다)', DIGEST: '체결 · 배당 · 시세 · 자동 처리' }[l], tg('ntfToast', l, l === 'CRITICAL' || c.toast[l], l === 'CRITICAL'))).join('')}
      <h5>분야별 받기</h5><p class="t3" style="font-size:11px">끈 분야는 띄우지 않고 알림함에만 남깁니다(긴급 제외).</p>
      ${Object.keys(MM.NTF_CAT).map(k => row(MM.NTF_CAT[k], '', tg('ntfCat', k, c.cat[k] !== 0))).join('')}
      <h5>정리</h5>${row('반복 알림 억제', '같은 원인의 알림이 30일 안에 3번 넘게 오면 묶어서 한 줄로 두고 띄우지 않습니다', tg('ntfFlag', 'quiet', c.quiet))}
      ${row('비서실 분류', '비서 · 비서실장이 있으면 일상 · 요약 알림을 읽음으로 정리하고 한 달마다 브리핑을 올립니다', tg('ntfFlag', 'sec', c.sec))}
      <h5>결정의 순간</h5>${row('시간을 멈추는 결정', '긴급만: 투자 결정은 급락 · 악재 징후 · 실적 전날만 멈추고 나머지는 미룬 결정으로 · 모두: 모든 투자 결정에서 멈춤. 회사 경영 결정은 늘 창을 열며, 어떤 카드를 물을지는 사업 화면의 회사별 「대응 방침」이 정합니다', UI.seg('ntf.dec', [['urgent', '긴급만'], ['all', '모두']], c.dec))}</div>`;
  }
  UI.ntfOpen = function () {
    if (!S.G) return; const v = S.v.ntf, u = MM.ntfUnread(S.G), sec = MM.ntfSecretary(S.G);
    const tabs = `<div class="tabs ntf-tabs">${TABS.map(([k, l]) => `<button class="${v.tab === k ? 'on' : ''}" data-act="ntfSet" data-k="tab" data-v="${k}">${l}${k === 'imp' && u.CRITICAL + u.IMPORTANT ? ` <b class="ntf-n">${u.CRITICAL + u.IMPORTANT}</b>` : MM.NTF_LV.includes(k) && u[k] ? ` <small class="t3">${u[k]}</small>` : ''}</button>`).join('')}</div>`;
    const body = v.tab === 'brief' ? brief(v) : v.tab === 'cfg' ? cfg() : list(v);
    UI.modal(`<h3>${ic('bell')} 알림 센터 <small class="t3" style="font:400 11px var(--fm);letter-spacing:0">읽지 않음 ${u.all}${sec ? ` · ${sec.role} ${esc(sec.name)}가 분류 중` : ''}</small></h3><div class="b ntf-b">${tabs}${body}</div><div class="f"><button class="btn" data-act="closeNtf">닫기</button></div>`);
    const m = $('#modal .dlg'); if (m) m.classList.add('ntf-dlg');
  };
  const qRow = D => { const m = MM.decMeta(S.G, D); return `<div class="ntf-i dq">${chip(m.lv)}<span class="ntf-m">${esc(D.title)}<small class="t3"> 기한 ${MM.dateOf(m.exp)} · ${Math.max(0, m.left)}거래일 남음 · 미결정 시 「${esc(m.defKo)}」</small></span><button class="btn sm pri" data-act="decOpen" data-id="${D.id}">결정하기</button></div>`; };
  const re = () => { UI.save(); UI.render(); };
  Object.assign(UI.act, {
    ntf: () => { S.v.ntf.tab = (MM.ntfUnread(S.G).CRITICAL + MM.ntfUnread(S.G).IMPORTANT) ? 'imp' : S.v.ntf.tab; UI.ntfOpen(); },
    closeNtf: () => { UI.closeModal(); UI.header(); },
    ntfSet: e => { const v = S.v.ntf; v[e.dataset.k] = e.dataset.v; UI.ntfOpen(); },
    ntfRead: e => { const r = MM.ntfRead(S.G, e.dataset.id); UI.toast(r.msg, 'ok'); UI.ntfOpen(); UI.header(); },
    ntfOne: (e, ev) => { if (ev && ev.target.closest('[data-act="ntfGo"]')) return; MM.ntfRead(S.G, e.dataset.id); e.classList.remove('new'); UI.header(); },
    ntfGo: e => { const it = MM.ntfState(S.P).items.find(x => x.id === +e.dataset.id); if (!it || !it.go) return; it.read = 1; const g = it.go; UI.closeModal(); if (g.act === 'decOpen' || g.act === 'openDec') UI.setAuto(false, true);
      if (g.act === 'nav') { if (g.v === 'ntf') { S.v.ntf.tab = 'brief'; UI.ntfOpen(); return; } if (g.tab && S.v[g.v === 'tax' ? 'tax' : g.v]) { /* 각 화면의 탭 상태가 있으면 맞춘다 */ } UI.nav(g.v); return; }
      const f = UI.act[g.act]; if (f) f({ dataset: { id: g.id, sym: g.sym } }); UI.header(); },
    ntfToast: e => { MM.ntfCfg(S.G, { toast: { [e.dataset.k]: !MM.ntfState(S.P).cfg.toast[e.dataset.k] } }); UI.ntfOpen(); UI.save(); },
    ntfCat: e => { const c = MM.ntfState(S.P).cfg; MM.ntfCfg(S.G, { cat: { [e.dataset.k]: c.cat[e.dataset.k] === 0 } }); UI.ntfOpen(); UI.save(); },
    ntfFlag: e => { const c = MM.ntfState(S.P).cfg; MM.ntfCfg(S.G, { [e.dataset.k]: !c[e.dataset.k] }); UI.ntfOpen(); UI.save(); },
    /* 결정의 순간 */
    decOpen: e => { const r = MM.decOpen(S.G, e.dataset.id); if (!r.ok) { UI.toast(r.msg, 'bad'); return; } UI.decision(); },
    decLater: () => { const r = MM.decLater(S.G); if (!r.ok) { UI.toast(r.msg, 'bad'); return; } UI.closeModal(); UI.toast(r.msg, 'gold'); re(); const rep = UI._rep; UI._rep = null; if (rep) UI.showReport(rep); },
    decIgnore: () => { const r = MM.decIgnore(S.G); if (!r.ok) { UI.toast(r.msg, 'bad'); return; } UI.closeModal(); UI.toast(r.msg, ''); (r.msgs || []).forEach(m => UI.toast(m, '')); (r.out || []).forEach(x => UI.toast(x.m, 'gold')); re(); const rep = UI._rep; UI._rep = null; if (rep) UI.showReport(rep); },
    decDeleg: () => { const r = MM.decDelegate(S.G); if (!r.ok) { UI.toast(r.msg, 'bad'); return; } UI.closeModal(); UI.toast(r.msg, 'gold'); (r.msgs || []).forEach(m => UI.toast(m, '')); (r.out || []).forEach(x => UI.toast(x.m, 'gold')); re(); const rep = UI._rep; UI._rep = null; if (rep) UI.showReport(rep); }
  });
  /* 설정 화면의 seg(data-act="set")가 ntf.* 키를 고치면 알림 센터를 다시 그린다 */
  const set0 = UI.act.set; UI.act.set = function (e) { const k = e.dataset.k || ''; if (k.startsWith('ntf.')) { const kk = k.slice(4), v = e.dataset.v; if (kk === 'dec') { MM.ntfCfg(S.G, { dec: v }); UI.save(); } else S.v.ntf[kk] = isNaN(+v) ? v : +v; UI.ntfOpen(); return; } return set0.apply(this, arguments); };

  /* ── 결정 카드: 지금 · 나중에 · 무시 · 위임 */
  UI.decision = function () {
    const D = S.P.pend, M = S.M; if (!D) return; const a = D.sym ? M.assets[D.sym] : null, bz = !!D.biz, m = MM.decMeta(S.G, D), urg = m.lv === 'CRITICAL', canLater = m.exp > M.day && (S.P.dq || []).length < 10;
    const dl = `<div class="dec-due">${chip(m.lv)}<span>기한 <b class="num">${MM.dateOf(m.exp)}</b> · ${Math.max(0, m.left)}거래일 남음</span><span class="t3">미결정 시 「${esc(m.defKo)}」${m.defD ? ` — ${esc(m.defD)}` : ''}</span></div>`;
    UI.modal(`<h3><span class="chip gold">${bz ? '경영 결정' : '결정의 순간'}</span>${bz ? ` <span class="chip ${D.urg === '긴급' ? 'up' : D.urg === '전략' ? 'acc' : ''}">${D.urg}</span>${D.stg ? ` <span class="chip">${D.stg}</span>` : ''}` : ''} ${esc(D.title)}</h3><div class="b">${dl}<div style="line-height:1.7">${esc(D.body)}</div>${a ? `<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">${UI.logo(D.sym, 20)}<b>${a.ko}</b><span class="num">${F.px(a, a.last)}</span>${UI.chg(UI.dchg(a))}${UI.spark(a.c.slice(-60), 90, 20)}</div>` : ''}
      <div class="decs">${D.opts.map((o, i) => `<button class="dec" data-act="decide" data-i="${i}" ${o.dis ? 'disabled' : ''}><b>${esc(o.ko)}${i === D.def ? ' <small class="t3">기본 대응</small>' : ''}</b><small>${esc(o.dis || o.d)}</small></button>`).join('')}</div>
      <div class="dec-more"><button class="btn" data-act="decLater" ${canLater ? '' : 'disabled'} title="${canLater ? '미룬 결정에 넣고 시간을 계속 보냅니다' : '기한이 오늘이거나 미룬 결정이 가득합니다'}">${ic('clock')} 나중에 결정</button><button class="btn" data-act="decIgnore" title="기본 대응을 지금 적용합니다">무시 — 기본 대응</button>${m.who ? `<button class="btn" data-act="decDeleg" title="${esc(m.who.role)}가 고릅니다">${esc(m.who.role)} ${esc(m.who.name)}에게 위임 <small class="t3">「${esc(D.opts[m.who.pick].ko)}」 예정</small></button>` : `<span class="t3" style="font-size:11px">${bz ? '회사에 CEO를 두면 위임할 수 있습니다' : '비서실에 자산관리 담당이나 비서실장을 두면 위임할 수 있습니다'}</span>`}</div>
      <div class="t3" style="font-size:11px;line-height:1.55">${bz ? '선택은 곧바로 회사의 가격 · 품질 · 현금 · 지분에 반영되고 1 · 3 · 6개월 뒤 실제 경과를 결정 기록에 남깁니다.' : `어느 쪽이 옳았는지는 지금 알 수 없습니다. ${MM.dateOf(D.due)}에 세 선택의 결과를 실제 가격으로 나란히 보여 드립니다. 미뤘다가 고르면 그날의 가격으로 실행됩니다.`} ${urg ? '긴급 결정이라 고르거나 미루기 전에는 시간이 멈춰 있습니다.' : '이 결정은 시간을 멈추지 않습니다 — 미뤄 두고 기한 안에 고르면 됩니다.'}</div></div>`);
  };

  /* ── HOME: 미룬 결정 줄 */
  if (UI.views.home) { const r0 = UI.views.home.render; UI.views.home.render = function () { const h = r0.apply(this, arguments); const L = S.G ? MM.decQueue(S.G) : []; if (!L.length || typeof h !== 'string') return h;
    const bar = `<section class="pn c12 dq-pn"><div class="pn-h"><h3>미룬 결정 <small>${L.length}건 — 기한이 지나면 기본 대응이 적용됩니다</small></h3></div><div class="pn-b">${L.map(qRow).join('')}</div></section>`;
    return h.replace('<div class="grid">', '<div class="grid">' + bar); }; }
  /* ── 사업 화면: 미룬 회사 결정 줄(8.7.6 — 8.7.1 때 미뤄진 회사 카드를 사업 화면에서도 바로 열 수 있게) */
  if (UI.views.business) { const r1 = UI.views.business.render; UI.views.business.render = function () { const h = r1.apply(this, arguments); const L = S.G ? MM.decQueue(S.G).filter(D => D.biz) : []; if (!L.length || typeof h !== 'string' || h.indexOf('<div class="grid">') < 0) return h;
    const bar = `<section class="pn c12 dq-pn"><div class="pn-h"><h3>기다리는 경영 결정 <small>${L.length}건 — 기한이 지나면 기본 대응이 적용됩니다</small></h3></div><div class="pn-b">${L.map(qRow).join('')}</div></section>`;
    return h.replace('<div class="grid">', '<div class="grid">' + bar); }; }
})();
