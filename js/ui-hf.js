/* MARKET MASTERS — 화면 HF: PEOPLE (HUMAN FACTOR H1) — 공통 인물 등록소를 보여 주기만 한다. 엔진은 js/people.js, 문자열은 js/people-text.js.
   여기서는 아무 거래 · 인사도 하지 않는다(채용 · 해임은 각 화면에서). 조사하지 않은 인재의 숨은 정보는 인재 엔진 규칙대로 가린다. */
(function () {
  const MM = window.MM, UI = MM.UI; if (!MM.hfSync || !UI) return;
  const S = UI.S, esc = UI.esc, KO = 'ko-KR', T = () => MM.HF_TXT;
  const pr = v => { const a = Math.abs(v), s = v < 0 ? '-' : ''; return a >= 1e12 ? s + +(a / 1e12).toFixed(2) + '조' : a >= 1e8 ? s + (+(a / 1e8).toFixed(a >= 1e10 ? 0 : 1)).toLocaleString(KO) + '억' : s + Math.round(a / 1e4).toLocaleString(KO) + '만'; };
  const V = () => S.v.hf || (S.v.hf = { tab: 'mine', sel: null });
  if (!document.getElementById('hf-css')) { const st = document.createElement('style'); st.id = 'hf-css'; st.textContent = `
.hf-wrap{display:grid;grid-template-columns:minmax(240px,340px) minmax(0,1fr);gap:8px;align-items:start}
.hf-list{max-height:calc(100vh - 230px);overflow:auto}
.hf-row{display:grid;grid-template-columns:34px minmax(0,1fr) auto;gap:8px;align-items:center;width:100%;padding:7px 10px;border:0;border-bottom:1px solid var(--line);background:none;color:inherit;text-align:left;cursor:pointer;font:inherit}
.hf-row:hover{background:var(--p2)} .hf-row.on{background:var(--p3);box-shadow:inset 2px 0 0 var(--acc)}
.hf-av{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;font:600 13px var(--fb);color:#fff;flex:none}
.hf-row b{display:block;font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis} .hf-row small{display:block;color:var(--t3);font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hf-head{display:flex;gap:12px;align-items:center;flex-wrap:wrap} .hf-head .hf-av{width:52px;height:52px;font-size:19px} .hf-head h2{margin:0;font:600 18px var(--fb)} .hf-head p{margin:2px 0 0;color:var(--t2);font-size:12px;line-height:1.5}
.hf-chips{display:flex;gap:4px;flex-wrap:wrap;margin-top:6px}
.hf-cols{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:8px}
.hf-tl{list-style:none;margin:0;padding:0} .hf-tl li{display:grid;grid-template-columns:74px minmax(0,1fr);gap:8px;padding:4px 0;border-bottom:1px dashed var(--line);font-size:12px;line-height:1.5} .hf-tl li:last-child{border-bottom:0} .hf-tl small{color:var(--t3);font-family:var(--fm);font-size:11px}
.hf-bar{display:grid;grid-template-columns:76px minmax(0,1fr) 30px;gap:8px;align-items:center;font-size:11.5px;padding:2px 0} .hf-bar span:first-child{color:var(--t3)} .hf-bar i{display:block;height:6px;background:var(--p3);border-radius:3px;overflow:hidden} .hf-bar i u{display:block;height:100%;background:var(--acc)} .hf-bar b{font:500 11px var(--fm);text-align:right}
.hf-tie{display:flex;justify-content:space-between;gap:8px;align-items:center;width:100%;padding:5px 0;border:0;border-bottom:1px dashed var(--line);background:none;color:inherit;font:inherit;font-size:12px;cursor:pointer;text-align:left} .hf-tie:hover b{color:var(--acc)} .hf-tie span{color:var(--t3);font-size:11px;text-align:right}
.hf-note{color:var(--t3);font-size:11px;line-height:1.55;margin-top:6px}
.hf-say{font-size:12.5px;line-height:1.6;margin:0 0 8px;color:var(--t1,inherit)}
.hf-spark{display:block;width:100%;height:56px;margin-top:8px}
.hf-more{margin-top:8px} .hf-more summary{cursor:pointer;color:var(--t3);font-size:11px} .mg-top b{cursor:pointer}
@media (max-width:900px){.hf-wrap{grid-template-columns:1fr}.hf-list{max-height:260px}.hf-cols{grid-template-columns:1fr}}`; document.head.appendChild(st); }
  const hue = id => { let h = 0; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) % 360; return `hsl(${h},42%,38%)`; };
  const av = p => `<span class="hf-av" style="background:${hue(p.id)}">${esc(p.name.replace(/^나.*/, '나').slice(0, 1))}</span>`;
  const line = p => { const TX = T(); return p.aff ? `${p.aff.n} · ${p.aff.title || TX.role[p.role]}` : p.st !== 'active' ? TX.st[p.st] : TX.role[p.role]; };
  const bar = (l, v, max) => `<div class="hf-bar"><span>${l}</span><i><u style="width:${Math.max(0, Math.min(100, (v / (max || 100)) * 100)).toFixed(0)}%"></u></i><b>${Math.round(v)}</b></div>`;
  const day = d => MM.dateOf(d).slice(0, 7);

  /* 재산 이력 꺾은선 — 실제 기록만(분기마다) */
  const spark = h => { const v = h.v; if (!v || v.length < 3) return ''; const mn = Math.min(...v, 0), mx = Math.max(...v, 1), W = 280, HH = 56, x = i => (i / (v.length - 1)) * W, y = z => HH - 4 - ((z - mn) / (mx - mn || 1)) * (HH - 8);
    return `<svg class="hf-spark" viewBox="0 0 ${W} ${HH}" preserveAspectRatio="none" role="img" aria-label="재산 이력">${mn < 0 ? `<line x1="0" x2="${W}" y1="${y(0).toFixed(1)}" y2="${y(0).toFixed(1)}" stroke="var(--line)" stroke-dasharray="3 3"/>` : ''}<polyline fill="none" stroke="var(--acc)" stroke-width="1.6" points="${v.map((z, i) => x(i).toFixed(1) + ',' + y(z).toFixed(1)).join(' ')}"/></svg><div class="hf-note" style="display:flex;justify-content:space-between;margin-top:0"><span>${day(h.d)}</span><span>지금 ${pr(v[v.length - 1])}원</span></div>`; };
  /* 성격을 말로 — 두드러진 것만 */
  const traitTags = v => { const TX = T(), all = Object.assign({}, v.pers, v.px), o = []; for (const k in TX.trait) { const z = all[k]; if (z == null) continue; if (z >= 0.72) o.push([z, TX.trait[k][0]]); else if (z <= 0.28) o.push([1 - z, TX.trait[k][1]]); } return o.sort((a, b) => b[0] - a[0]).slice(0, 7).map(x => x[1]); };

  function profile(G, id) {
    const v = MM.hfView(G, id), TX = T(), U = TX.ui; if (!v) return `<div class="t3" style="padding:16px">${U.empty}</div>`; const p = v.p, w = v.wealth, L = v.level, E = v.econ;
    const chips = [`<span class="chip ${v.st === 'active' ? 'em' : ''}">${v.stKo}</span>`, `<span class="chip">${v.roleKo}</span>`, id !== 'me' ? `<span class="chip ${L >= 2 ? 'acc' : ''}">${TX.level[L]}</span>` : '', v.me.mine ? '<span class="chip gold">내 사람</span>' : '', v.me.ex && !v.me.mine ? '<span class="chip">거쳐 간 사람</span>' : '', v.me.alma ? `<span class="chip acc">${esc(v.me.univ || '내 대학')} 출신</span>` : '', v.snap && v.snap.g ? `<span class="chip">등급 ${esc(v.snap.g)}</span>` : '', v.snap && v.snap.sig && MM.TAL_SIGS && MM.TAL_SIGS[v.snap.sig] && (v.snap.kn >= 1 || v.me.mine || v.me.ex) ? `<span class="chip gold">${esc(MM.TAL_SIGS[v.snap.sig].ko)}</span>` : ''].join('');
    const head = `<div class="hf-head">${av(p)}<div><h2>${esc(v.name)}</h2><p>${v.ageQ ? '' : U.age(v.age) + ' · ' + U.born(v.bornY) + ' · '}${esc(line(p))}${v.since != null && v.aff ? ' · ' + U.since(v.since + 1) : ''}</p><div class="hf-chips">${chips}</div></div></div>`;
    const life = `<ul class="hf-tl">${v.car.slice().reverse().map(c => `<li><small>${day(c.d)}</small><span>${esc(MM.hfCarText(c))}</span></li>`).join('') || `<li><small></small><span class="t3">${U.none}</span></li>`}</ul>`;
    /* 요즘 */
    const now = v.now && v.now.length ? `<ul class="hf-tl">${v.now.map(n => `<li><small>${day(n.d)}</small><span>${esc(TX.now[n.k] ? TX.now[n.k](n.x) : n.k)}</span></li>`).join('')}</ul>` : `<div class="t3">${id === 'me' ? U.none : L < 1 ? '아는 사이가 되면 소식이 들립니다.' : '요즘 들리는 소식이 없습니다.'}</div>`;
    /* 성격 */
    const tags = v.pers ? traitTags(v) : [];
    const pers = v.pers ? (tags.length ? `<div class="hf-chips" style="margin:0 0 8px">${tags.map(t => `<span class="chip">${t}</span>`).join('')}</div>` : '') + (v.px && v.px.cope ? `<div class="kv"><span>힘들 때</span><span>${TX.cope[v.px.cope]}</span></div>` : '') +
      `<div class="kv"><span>목표</span><span>${TX.goal[v.goal] || ''}</span></div><div class="kv"><span>결정 방식</span><span>${v.dec.map(k => TX.dec[k]).join(' · ')}</span></div><div class="kv"><span>가치관</span><span>${(v.val || []).map(k => TX.val[k]).join(' · ') || U.none}</span></div>` +
      (v.canon && !v.likes ? `<div class="kv"><span>취향 · 습관</span><span class="t3">아직 알려진 것이 없음</span></div>` : `<div class="kv"><span>취향</span><span>${(v.likes || []).map(k => TX.likes[k]).join(' · ') || U.none}</span></div>${v.habit ? `<div class="kv"><span>습관</span><span>${TX.habit[v.habit]}</span></div>` : ''}`) +
      `<details class="hf-more"><summary>수치로 보기</summary>${Object.keys(TX.pers).map(k => bar(TX.pers[k], v.pers[k] * 100)).join('')}${v.px ? Object.keys(TX.px).map(k => bar(TX.px[k], v.px[k] * 100)).join('') : ''}</details>`
      : `<div class="t3" style="font-size:12px">${v.stub ? '오래 소식이 없어 요약만 남았습니다.' : U.hidden + ' — 인재 화면에서 정밀 조사하거나 함께 일하면 보입니다.'}</div>`;
    /* 재산 · 소득 */
    const kv = (a, b) => `<div class="kv"><span>${a}</span><span>${b}</span></div>`;
    let money;
    if (id === 'me') money = kv('순자산', pr(w.total) + '원') + `<div class="hf-note">내 재산은 장부(Portfolio · Wealth) 그대로입니다.</div>`;
    else if (w.tracked.includes('rival')) money = kv(TX.wealth.fin, pr(w.fin) + '원') + kv(TX.wealth.biz, pr(w.biz) + '원') + kv('합계', pr(w.total) + '원') + (v.peak ? kv(TX.econ.peak, pr(v.peak) + '원') : '') + (v.hist ? spark(v.hist) : '');
    else if (E) { const S = TX.econ; money = `<div class="hf-say">${E.frozen ? (p.role === 'founder' ? S.founder : S.frozen) : '살림이 ' + S.band[E.band] + '.'}${E.ext ? ' ' + S.ext + '.' : !E.frozen && E.income === 0 ? ' ' + S.nojob + '.' : ''}${E.bk ? ' (' + S.bk(E.bk) + ')' : ''}</div>` +
      (E.income ? kv(S.income, pr(E.income) + '원') : '') + w.shares.map(s => kv(esc(s.name) + ' ' + TX.wealth.eq, pr(s.v) + '원')).join('') +
      (E.full ? kv(S.cash, pr(E.cash) + '원') + kv(S.inv, pr(E.inv) + '원') + (E.debt > 0 ? kv(S.debt, pr(E.debt) + '원') : '') + kv(S.nw, `<b>${pr(E.nw + w.eq)}원</b>`) + (E.income ? kv(S.tax, pr(E.tax) + '원') + kv(S.spend, pr(E.spend) + '원') + kv(S.save, Math.round(E.save * 100) + '%') : kv(S.spend, pr(E.spend) + '원')) + (v.peak ? kv(S.peak, pr(v.peak) + '원') : '') + (v.hist ? spark(v.hist) : '') : `<div class="hf-note">${S.private}</div>`); }
    else money = (w.income ? kv(TX.wealth.income, pr(w.income) + '원') : '') || `<div class="t3">${U.none}</div>`;
    /* 관계 */
    const tieTxt = t => t.types.map(x => (x.e ? TX.tieEnd[x.k] || TX.tie[x.k] : TX.tie[x.k]) + (x.n ? ` (${esc(x.n)})` : '')).join(' · ');
    const ties = v.ties.length ? v.ties.slice(0, 14).map(t => `<button class="hf-tie" data-act="hfSel" data-id="${t.id}"><b>${esc(t.name)}</b><span>${tieTxt(t)}</span></button>`).join('') + (v.ties.length > 14 ? `<div class="hf-note">외 ${v.ties.length - 14}명</div>` : '') : `<div class="t3">${U.none}</div>`;
    const R = v.relMe, known = v.me.met != null ? Math.floor((G.M.day - v.me.met) / 252) : 0, since = v.me.since != null && v.me.mine ? Math.floor((G.M.day - v.me.since) / 252) : 0;
    const rel = R ? `<div class="hf-say">${TX.relSay(R.dims, { mine: !!v.me.mine, yrs: since, known })}</div>` + ['close', 'trust', 'resp', 'riv', 'conf', 'envy', 'love'].filter(k => R.dims[k] != null && (R.dims[k] || k === 'close' || k === 'trust')).map(k => bar(TX.dim[k], Math.abs(R.dims[k]))).join('') + bar(TX.dim.val, R.dims.val) + (R.dims.envy == null ? `<div class="hf-note">${TX.relHidden}</div>` : '') +
      `<div class="hf-note">알고 지낸 지 ${known}년${v.cx.n ? ' · 나눈 대화 ' + v.cx.n + '번' : ''}</div>` : '';
    const mem = v.mem.length ? `<ul class="hf-tl">${v.mem.slice().reverse().map(m => `<li><small>${day(m.d)}</small><span>${esc(MM.hfMemText(m))}</span></li>`).join('')}</ul>` : `<div class="t3">${U.none}</div>`;
    const talk = v.cx.recall.length ? `<ul class="hf-tl">${v.cx.recall.map(m => `<li><small>${m.d ? day(m.d) : ''}</small><span>${esc(m.t)}</span></li>`).join('')}</ul>` : '';
    const hist = mem + (talk ? `<div class="hf-note" style="margin:8px 0 2px">${U.sec.talk}</div>` + talk : '');
    return `${UI.panel(U.sec.life, head + '<div style="height:10px"></div>' + life)}
      <div class="hf-cols"><div>${id === 'me' ? '' : UI.panel(U.sec.rel, rel) + '<div style="height:8px"></div>'}${UI.panel(U.sec.pers, pers)}${id === 'me' ? '' : UI.panel(U.sec.mem, hist, { style: 'margin-top:8px' })}</div>
      <div>${id === 'me' ? '' : UI.panel(U.sec.now, now) + '<div style="height:8px"></div>'}${UI.panel(U.sec.money, money)}${UI.panel(U.sec.ties, ties, { style: 'margin-top:8px', sub: ' ' + U.cnt(v.ties.length) })}</div></div>`;
  }

  UI.views.people = {
    render() {
      const G = S.G, v = V(), TX = T(), U = TX.ui; MM.hfSync(G, true); const C = MM.hfCount(G);
      if (!U.tabs[v.tab]) v.tab = 'mine'; let L = MM.hfPeople(G, v.tab === 'all' ? null : v.tab); if (!L.length && v.tab === 'mine') { v.tab = 'rival'; L = MM.hfPeople(G, 'rival'); }
      if (v.sel !== 'me' && !MM.hfPerson(G, v.sel)) v.sel = null; if (!v.sel) v.sel = L.length ? L[0].id : 'me';
      const n = { mine: C.mine, ex: C.ex, rival: C.rival, world: C.world, all: C.mine + C.ex + C.rival + C.world };
      const tabs = UI.seg('hf.tab', Object.keys(U.tabs).map(k => [k, `${U.tabs[k]} ${n[k]}`]), v.tab);
      const rows = L.slice(0, 200).map(p => `<button class="hf-row ${p.id === v.sel ? 'on' : ''}" data-act="hfSel" data-id="${p.id}">${av(p)}<span><b>${esc(p.name)}</b><small>${esc(line(p))}</small></span><span class="chip ${p.me.mine ? 'gold' : ''}">${p.snap && p.snap.g ? esc(p.snap.g) : TX.role[p.role]}</span></button>`).join('') || `<div class="t3" style="padding:14px">${U.empty}</div>`;
      const meRow = `<button class="hf-row ${v.sel === 'me' ? 'on' : ''}" data-act="hfSel" data-id="me">${av({ id: 'me', name: '나' })}<span><b>${TX.me}</b><small>${TX.role.player}</small></span><span class="chip gold">ME</span></button>`;
      return `<div class="grid"><section class="pn c12"><div class="pn-h"><h3>${U.title}<small> ${U.sub}</small></h3><div class="r">${tabs}</div></div></section></div>
        <div class="hf-wrap" style="margin-top:8px"><section class="pn"><div class="hf-list" data-keep="hf-list">${meRow}${rows}</div></section><div>${profile(G, v.sel)}</div></div>`;
    }
  };
  /* 다른 화면에서 그 사람의 프로필로: UI.hfOpen('rv:momo' | 'of:OF3' | 인물 ID) */
  UI.hfOpen = function (k) { const p = MM.hfByKey(S.G, k) || MM.hfPerson(S.G, k); if (!p) return false; const v = V(); v.tab = 'all'; v.sel = p.id; if (UI.act.mgClose && document.querySelector('.mg-top')) { try { UI.act.mgClose(); } catch (e) { } } UI.nav('people'); return true; };
  /* 메신저(js/ui-q.js — 다른 세션 파일, 고치지 않는다) 대화 머리의 이름을 누르면 그 사람의 프로필이 열린다 */
  document.addEventListener('click', ev => { const b = ev.target && ev.target.closest ? ev.target.closest('.mg-top b') : null; if (!b || !S.G) return; const name = (b.firstChild && b.firstChild.nodeType === 3 ? b.firstChild.textContent : b.textContent).trim(); if (!name || name === '메시지') return; const p = MM.hfPeople(S.G).find(x => x.name === name); if (p) UI.hfOpen(p.id); });
  Object.assign(UI.act, { hfSel: e => { const v = V(), id = e.dataset.id; v.sel = id; const p = MM.hfPerson(S.G, id); if (p && id !== 'me') { const L = MM.hfPeople(S.G, v.tab === 'all' ? null : v.tab); if (!L.some(x => x.id === id)) v.tab = 'all'; } UI.render(); } });
})();
