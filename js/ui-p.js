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
    return `<div class="ci-it"><div class="ci-h">${who(i.who)}${KIND[i.kind] ? `<span class="chip">${KIND[i.kind]}${i.title ? ' · ' + esc(i.title) : ''}</span>` : ''}${day(i.d)}${i.lab ? `<small class="t3">${esc(i.lab)}</small>` : ''}</div><div class="ci-q">${esc(i.text)}</div></div>`;
  }
  function pending(p) {
    return `<div class="ci-ev"><div class="ci-h"><span class="chip gold">답장 대기</span><b>${esc(p.E.title)}</b>${day(p.d)}${p.lab ? `<small class="t3">${esc(p.lab)}</small>` : ''}</div>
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
  UI.views.talk = { render() {
    const v = V(), D = MM.ciState(S.P), pend = MM.ciPending(S.G), inbox = D.inbox.slice().reverse();
    const tabs = [['inbox', `대화${pend.length ? ` <span class="chip gold">${pend.length}</span>` : ''}`], ['status', '원고 연동 현황'], ['cfg', '알림 설정']];
    const head = `<div class="tabs">${tabs.map(([k, l]) => `<button class="${v.tab === k ? 'on' : ''}" data-act="set" data-k="ci.tab" data-v="${k}">${l}</button>`).join('')}</div>`;
    let body;
    if (v.tab === 'status') body = status();
    else if (v.tab === 'cfg') body = `<div class="grid" style="padding:8px"><div class="c6">${panel('NPC 대화 빈도', `<div class="seg">${[['all', '모두'], ['major', '중요한 사건만'], ['off', '받지 않음']].map(([k, l]) => `<button class="${D.cfg.freq === k ? 'on' : ''}" data-act="ciFreq" data-v="${k}">${l}</button>`).join('')}</div><div class="t2" style="margin-top:8px;line-height:1.55">같은 대사는 같은 사람이 180거래일 안에 다시 하지 않고, 최근 20개와 겹치지 않으며, 하루 ${3}줄을 넘지 않습니다. 장기 진행 중에도 이 규칙으로 쌓인 대사만 남습니다.</div>`)}</div></div>`;
    else body = `<div class="grid" style="padding:8px"><div class="c8">${pend.map(pending).join('')}${inbox.length ? `<div class="scroll" data-keep="cibox" style="max-height:calc(100vh - 230px)">${inbox.map(item).join('')}</div>` : '<div class="empty">아직 대화가 없습니다. 시장의 큰 움직임, 라이벌의 매매와 추월, 대량 주문, 엑시트, 임대 부동산 사건이 생기면 실제 관련된 사람이 말을 겁니다.</div>'}</div>
      <div class="c4">${panel('누가 말하나', `<div class="t2" style="line-height:1.6">라이벌 8명은 공개된 사건과 자기 매매에만 말합니다. 비서실 직원은 고용 중일 때만, 회사 임원은 내 회사에 재직 중일 때만 말합니다. 내 부동산·포트폴리오 같은 비공개 정보는 그 정보를 다루는 직원만 압니다.</div>`)}</div></div>`;
    return `<div class="grid"><section class="pn c12">${head}${body}</section></div>`;
  } };
  const done = r => { if (r && r.ok === false) { UI.toast(r.msg, 'bad'); return; } if (r && r.msg) UI.toast(r.msg, 'ok'); UI.save(); if (r && r.nav) UI.nav(r.nav); else UI.render(); };
  Object.assign(UI.act, {
    ciAns: e => done(MM.ciAnswer(S.G, e.dataset.iid, e.dataset.n)),
    ciDis: e => done(MM.ciDismiss(S.G, e.dataset.iid)),
    ciFreq: e => done(MM.ciSetFreq(S.G, e.dataset.v))
  });
})();
