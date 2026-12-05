/* MARKET MASTERS — 화면 MESSAGES: CAPITALISM & IDIOTS NPC 대화 · 선택형 사건 · 원고 연동 현황
   대화는 대화일 뿐이다 — 이 화면의 버튼은 대사를 기록하고 관련 화면을 열 뿐, 매매·지출·인사를 하지 않는다. */
(function () {
  const MM = window.MM, UI = MM.UI, S = UI.S, panel = UI.panel, esc = UI.esc, stat = UI.stat;
  const V = () => S.v.ci || (S.v.ci = { tab: 'inbox' });
  const SRC = { rival: '라이벌', office: '비서실', exec: '임원' }, KIND = { line: '', event: '사건', arc: '장기 서사', group: '단체 대화' };
  const css = `.ci-it{border-bottom:1px solid var(--line);padding:9px 2px;display:flex;flex-direction:column;gap:4px}.ci-it:last-child{border-bottom:0}
.ci-h{display:flex;gap:8px;align-items:baseline;flex-wrap:wrap;font-size:11.5px}.ci-q{font-size:13px;line-height:1.55;border-left:2px solid var(--acc);padding:1px 0 1px 9px}
.ci-me{font-size:12px;color:var(--t2);text-align:right;padding:2px 9px 2px 0;border-right:2px solid var(--gold)}.ci-g{display:grid;grid-template-columns:auto 1fr;gap:3px 10px;font-size:12.5px;line-height:1.5}
.ci-ev{border:1px solid rgba(242,184,75,.45);background:rgba(242,184,75,.05);border-radius:3px;padding:10px;display:flex;flex-direction:column;gap:6px;margin-bottom:8px}.ci-ch{display:flex;flex-direction:column;gap:5px}.ci-ch button{text-align:left}`;
  if (!document.getElementById('ci-css')) { const e = document.createElement('style'); e.id = 'ci-css'; e.textContent = css; document.head.appendChild(e); }
  const day = d => `<small class="t3 num">${MM.dateOf(d)}</small>`, role = w => (w.role && MM.OF_TXT && MM.OF_TXT.roles[w.role] ? MM.OF_TXT.roles[w.role].ko : SRC[w.src] || ''), who = w => `<b style="font-weight:600">${esc(w.name)}</b> <small class="t3">${role(w)}${w.co ? ' · ' + esc(w.co) : ''}</small>`;

  function item(i) {
    if (i.kind === 'group') return `<div class="ci-it"><div class="ci-h"><span class="chip acc">단체 대화</span><b>${esc(i.title)}</b>${day(i.d)}</div><div class="ci-g">${i.lines.map(l => `<b style="font-weight:600">${esc(l.name)}</b><span>${esc(l.text)}</span>`).join('')}</div></div>`;
    if (i.kind === 'event') return `<div class="ci-it"><div class="ci-h"><span class="chip gold">사건</span><b>${esc(i.title)}</b>${day(i.d)}${i.lab ? `<small class="t3">${esc(i.lab)}</small>` : ''}</div><div class="ci-g">${i.intro.map(l => `<b style="font-weight:600">${esc(l.name)}</b><span>${esc(l.text)}</span>`).join('')}</div><div class="ci-me">${esc(i.me)}</div><div class="ci-g"><b style="font-weight:600">${esc(i.reply.name)}</b><span>${esc(i.reply.text)}</span></div></div>`;
    if (i.kind === 'conv') { const c = MM.cxGet && MM.cxGet(S.G, i.iid); const log = c ? c.log.map(l => l.sys ? `<span></span><span class="t3" style="font-size:12px">${esc(l.t)}</span>` : l.me ? `<b style="font-weight:600;color:var(--gold)">나</b><span>${esc(l.t)}</span>` : `<b style="font-weight:600">${esc(l.nm)}</b><span>${esc(l.t)}</span>`).join('') : '';
      return `<div class="ci-it"><div class="ci-h"><span class="chip acc">대화</span><b>${esc(i.title)}</b>${day(i.d)}${c && c.st === 'wait' ? `<button class="btn sm gold-on" data-act="mgConv" data-iid="${i.iid}">답장하기</button>` : c && c.st === 'missed' ? '<small class="t3">답하지 않고 지나감</small>' : ''}</div><div class="ci-g" style="font-size:14px">${log}</div></div>`; }
    return `<div class="ci-it"><div class="ci-h">${who(i.who)}${KIND[i.kind] ? `<span class="chip">${KIND[i.kind]}${i.title ? ' · ' + esc(i.title) : ''}</span>` : ''}${day(i.d)}</div>${UI.ciWhat ? UI.ciWhat(i) : (i.lab ? `<small class="t3">${esc(i.lab)}</small>` : '')}<div class="ci-q" style="font-size:15px">${esc(i.text)}</div></div>`;
  }
  function pending(p) {
    return `<div class="ci-ev"><div class="ci-h"><span class="chip gold">답장 대기</span><b>${esc(p.E.title)}</b>${day(p.d)}</div>${UI.ciWhatEv ? UI.ciWhatEv(p) : (p.lab ? `<small class="t3">${esc(p.lab)}</small>` : '')}
      <div class="ci-g">${p.E.intro.map(l => `<b style="font-weight:600">${esc(p.map[l.spk] ? p.map[l.spk].name : l.spk)}</b><span>${esc(l.text)}</span>`).join('')}</div>
      <div class="ci-ch">${p.E.choices.map(c => `<button class="btn" data-act="ciAns" data-iid="${p.iid}" data-n="${c.n}">${esc(c.choice)}</button>`).join('')}<button class="btn" data-act="ciDis" data-iid="${p.iid}" style="opacity:.7">대화 닫기</button></div>
      <div class="t3" style="font-size:10.5px">답장은 대화 기록과 관련 화면 열기만 합니다. 실제 매매·지출·계약은 각 화면에서 직접 확인해야 실행됩니다.</div></div>`;
  }
  function status() {
    const R = MM.ciReport(), A = MM.CI_ACTIVE;
    const rows = R.vols.map(v => `<tr><td>VOL.${String(v.vol).padStart(2, '0')}</td><td>${esc((/—\s*(.+)$/.exec(v.title) || [, '기본 원고'])[1])}</td><td class="n">${v.lines}</td><td class="n">${v.events}</td><td class="n">${v.arcs}</td><td class="n">${v.groups}</td><td class="n">${v.utter.toLocaleString('ko-KR')}</td><td class="n ${v.wired ? 'gold' : 't3'}">${v.wired}</td></tr>`).join('');
    const trig = Object.keys(A.TRIG).map(k => { const b = R.byTrig[k] || { n: 0, wired: 0 }; return `<tr><td class="num" style="font-size:11px">${k}</td><td class="n">${b.wired} / ${b.n}</td><td class="t2" style="font-size:11px">${esc(A.TRIG[k].src)}</td></tr>`; }).join('');
    return `<div class="grid" style="padding:8px"><div class="c12">${panel('원고 보존 · 정적 검증 · 엔진 연동', `<div class="stats six">${stat('원고', R.vols.length + '권')}${stat('독립 대사', R.tot.lines.toLocaleString('ko-KR'))}${stat('선택형 사건', R.tot.events)}${stat('장기 서사 · 단체 대화', R.tot.arcs + ' · ' + R.tot.groups)}${stat('전체 NPC 발화', R.tot.utter.toLocaleString('ko-KR'))}${stat('엔진 연동 대사', `<span class="gold">${R.wired}</span>`, `사건 ${R.events.length} · 서사 ${R.arcs.length} · 단체 ${R.groups.length}`)}</div>
      <div class="scroll" style="margin-top:8px"><table class="tb"><thead><tr><th>권</th><th>제목</th><th class="n">대사</th><th class="n">사건</th><th class="n">서사</th><th class="n">단체</th><th class="n">발화</th><th class="n">연동</th></tr></thead><tbody>${rows}</tbody></table></div>
      <div class="edu" style="margin-top:8px">원고 문장은 모두 보존되어 있습니다. 「연동」은 화자와 발동 조건이 실제 게임 상태에 연결된 대사 수이고, 실제로 나오려면 그 사건이 일어나고 화자가 존재해야 합니다(예: 비서실 직원을 고용해야 비서의 대사가 나옵니다). 나머지는 해당 기능이 생길 때까지 비활성 원고입니다.</div>`)}</div>
      <div class="c12">${panel('연결된 트리거', `<div class="scroll"><table class="tb"><thead><tr><th>트리거</th><th class="n">연동 / 원고</th><th>실제 게임 상태</th></tr></thead><tbody>${trig}</tbody></table></div>`)}</div></div>`;
  }
  /* 스레드: 보낸 사람(인물 키)마다 하나. 같은 이름이라도 키가 다르면 다른 사람이다 */
  const CAT = { all: '전체', work: '업무 보고', rival: '라이벌', story: '사건·서사', group: '단체 대화', imp: '중요' };
  const catOf = i => i.kind === 'group' ? 'group' : i.kind === 'event' || i.kind === 'arc' ? 'story' : i.who && (i.who.src === 'office' || i.who.src === 'exec') ? 'work' : 'rival';
  function threads(D) { const T = {}; for (const i of D.inbox) { const k = MM.ciThread(i), t = T[k] || (T[k] = { k, items: [], cats: new Set(), imp: 0 }); t.items.push(i); t.cats.add(catOf(i)); if (i.imp) t.imp = 1; }
    for (const k in T) { const t = T[k], l = t.items[t.items.length - 1]; t.last = l; t.cat = catOf(t.items[0]); t.title = l.kind === 'group' ? l.title : l.kind === 'event' ? '선택형 사건' : l.who ? l.who.name : '기타';
      t.sub = l.kind === 'group' ? '단체 대화' : l.kind === 'event' ? '답장한 사건 기록' : l.who ? role(l.who) + (l.who.co ? ' · ' + l.who.co : '') : ''; t.unread = t.items.filter(i => i.n > (D.rd[k] || 0)).length; }
    return Object.values(T).sort((a, b) => b.last.n - a.last.n); }
  const snip = i => esc(((i.kind === 'group' ? i.lines[i.lines.length - 1].text : i.kind === 'event' ? i.reply.text : i.text) || '').slice(0, 46));
  function inbox(D, pend) {
    const v = V(), cat = v.cat || 'all', all = threads(D), list = all.filter(t => cat === 'all' ? true : cat === 'imp' ? t.imp : t.cats.has(cat)), sel = v.th && all.find(t => t.k === v.th);
    if (sel && sel.unread) { MM.ciMarkRead(S.G, sel.k); sel.unread = 0; }
    const chips = `<div class="seg" style="flex-wrap:wrap;margin-bottom:8px">${Object.keys(CAT).map(k => { const n = all.filter(t => (k === 'all' ? true : k === 'imp' ? t.imp : t.cats.has(k))).reduce((u, t) => u + t.unread, 0); return `<button class="${cat === k ? 'on' : ''}" data-act="set" data-k="ci.cat" data-v="${k}">${CAT[k]}${n ? ` <span class="chip gold">${n}</span>` : ''}</button>`; }).join('')}</div>`;
    const rows = list.map(t => `<button class="ci-th${sel && sel.k === t.k ? ' on' : ''}" data-act="set" data-k="ci.th" data-v="${esc(t.k)}"><span class="ci-th-h"><b>${esc(t.title)}</b>${t.unread ? `<span class="chip gold">${t.unread}</span>` : ''}${t.imp ? '<span class="chip">중요</span>' : ''}<small class="t3 num" style="margin-left:auto">${MM.dateOf(t.last.d)}</small></span><small class="t3">${esc(t.sub)}</small><span class="t2 ci-sn">${snip(t.last)}</span></button>`).join('');
    const left = `<div class="ci-list${sel ? ' has-sel' : ''}">${chips}${pend.map(pending).join('')}${list.length ? `<div class="scroll" data-keep="cith" style="max-height:calc(100vh - 260px)">${rows}</div>` : '<div class="empty">이 분류의 대화가 없습니다. 시장의 큰 움직임, 라이벌의 매매와 추월, 대량 주문, 엑시트, 임대 부동산, 비서실 업무가 생기면 실제 관련된 사람이 말을 겁니다.</div>'}</div>`;
    const right = sel ? `<div class="ci-thread"><div class="ci-h" style="margin-bottom:6px"><button class="btn ci-back" data-act="set" data-k="ci.th" data-v="">← 목록</button><b style="font-size:14px">${esc(sel.title)}</b><small class="t3">${esc(sel.sub)}</small></div><div class="scroll" data-keep="cimsg" style="max-height:calc(100vh - 250px)">${sel.items.map(item).join('')}</div></div>`
      : `<div class="ci-thread ci-empty-sel">${panel('누가 말하나', `<div class="t2" style="line-height:1.6">대화는 보낸 사람마다 묶입니다. 라이벌 8명은 공개된 사건과 자기 매매에만, 비서실 직원은 고용 중일 때 자기가 맡은 업무에 대해, 회사 임원은 내 회사에 재직 중일 때만 말합니다. 업무 보고와 개인 대화는 위의 분류로 나뉩니다. 퇴사한 직원의 대화도 기록으로 남습니다.</div>`)}</div>`;
    return `<div class="ci-split">${left}${right}</div>`;
  }
  const css2 = `.ci-split{display:grid;grid-template-columns:minmax(260px,380px) 1fr;gap:12px;padding:8px}.ci-th{display:flex;flex-direction:column;gap:2px;width:100%;text-align:left;padding:8px;border:0;border-bottom:1px solid var(--line);background:none;color:inherit;cursor:pointer}.ci-th.on{background:rgba(242,184,75,.08)}.ci-th-h{display:flex;gap:6px;align-items:center}.ci-sn{font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ci-back{display:none}
@media(max-width:760px){.ci-split{grid-template-columns:1fr}.ci-list.has-sel{display:none}.ci-empty-sel{display:none}.ci-back{display:inline-block}}`;
  if (!document.getElementById('ci-css2')) { const e = document.createElement('style'); e.id = 'ci-css2'; e.textContent = css2; document.head.appendChild(e); }
  UI.views.talk = { render() {
    const v = V(), D = MM.ciState(S.P), pend = MM.ciPending(S.G), un = Object.values(MM.ciUnread(S.G)).reduce((a, b) => a + b, 0);
    const tabs = [['inbox', `대화${pend.length + un ? ` <span class="chip gold">${pend.length + un}</span>` : ''}`], ['status', '원고 연동 현황'], ['cfg', '알림 설정']];
    const head = `<div class="tabs">${tabs.map(([k, l]) => `<button class="${v.tab === k ? 'on' : ''}" data-act="set" data-k="ci.tab" data-v="${k}">${l}</button>`).join('')}</div>`;
    let body;
    if (v.tab === 'status') body = status();
    else if (v.tab === 'cfg') body = `<div class="grid" style="padding:8px"><div class="c6">${panel('NPC 연락 빈도', `<div class="seg" style="flex-wrap:wrap">${MM.CX_LEVELS.map(([k, l]) => `<button class="${MM.cxLevel(S.G) === k ? 'on' : ''}" data-act="mgLv" data-v="${k}">${l}</button>`).join('')}</div><div class="t2" style="margin-top:8px;line-height:1.55">먼저 오는 연락(대화)의 양입니다. 「최소」는 순위 추월·승부 결과·큰 손실 같은 중요한 일만, 「음소거」는 아무 연락도 받지 않습니다. 일상 연락은 시간 진행을 멈추지 않고, 동시에 열려 있는 대화 수에 한도가 있어 오래 건너뛰어도 쏟아지지 않습니다(밀린 대화는 「지나간 대화」로 남습니다).</div>`)}${panel('한마디(사건 반응) 규칙', `<div class="t2" style="margin-top:8px;line-height:1.55">같은 대사는 같은 사람이 180거래일 안에 다시 하지 않고(최대 2번), 최근 20개와 겹치지 않습니다. 일상 대사는 시장·라이벌과 비서실을 따로 세어 하루 3줄을 넘지 않아, 1년·5년 건너뛰기에도 메시지가 쏟아지지 않습니다. 사건·서사·중요 알림은 대화함이 차도 지우지 않습니다.</div>`)}</div></div>`;
    else body = inbox(D, pend);
    return `<div class="grid"><section class="pn c12">${head}${body}</section></div>`;
  } };
  const done = r => { if (r && r.ok === false) { UI.toast(r.msg, 'bad'); return; } if (r && r.msg) UI.toast(r.msg, 'ok'); UI.save(); if (r && r.nav) UI.nav(r.nav); else UI.render(); };
  Object.assign(UI.act, {
    ciAns: e => { const r = MM.ciAnswer(S.G, e.dataset.iid, e.dataset.n); if (r && r.cx) { const v = S.v.mg || (S.v.mg = {}); v.open = true; v.iid = r.cx; v.keep = 0; } done(r); },   // 이어지는 대화가 있으면 메신저 창으로 연다
    ciDis: e => done(MM.ciDismiss(S.G, e.dataset.iid)),
    ciFreq: e => done(MM.ciSetFreq(S.G, e.dataset.v))
  });
})();
