/* MARKET MASTERS — 화면: PRIVATE OFFICE › APPOINTMENTS · VIP ACCESS
   엔진은 js/appt.js. 이 파일은 그리기와 단추만 맡는다. 스타일은 스스로 넣는다(공용 styles.css · 비서실 화면의 of-* 클래스를 고치지 않고 빌려 쓴다).
   js/ui-office.js(비서실 화면)가 탭 두 개를 UI.apptView · UI.vipView로 넘긴다. */
(function () {
  const MM = window.MM, UI = MM.UI; if (!UI || !MM.apState) return;
  const S = UI.S, panel = UI.panel, esc = UI.esc, stat = UI.stat, T = () => MM.AP_TXT, KO = 'ko-KR', $id = id => document.getElementById(id);
  const V = () => S.v.ap || (S.v.ap = { mode: 'week', from: null, sel: '' });
  const pr = v => { const a = Math.abs(v), s = v < 0 ? '-' : ''; return a >= 1e12 ? s + +(a / 1e12).toFixed(2) + '조' : a >= 1e8 ? s + (+(a / 1e8).toFixed(a >= 1e10 ? 0 : 1)).toLocaleString(KO) + '억' : s + Math.round(a / 1e4).toLocaleString(KO) + '만'; };
  const kv = (a, b, c) => `<div class="kv"><span>${a}</span><span class="${c || ''}">${b}</span></div>`;
  const done = r => { if (r && r.ok === false) { UI.toast(r.msg, 'bad'); return false; } if (r && r.msg) UI.toast(r.msg, 'ok'); UI.save(); UI.render(); return true; };
  const TY = k => T().types[k], SL = i => T().slots[i], when = it => `${MM.dateOf(it.day)} ${SL(it.slot)}${TY(it.type).len > 1 ? '~' + SL(it.slot + TY(it.type).len - 1) : ''}`;
  const stChip = it => `<span class="chip ${it.st === 'due' || it.st === 'req' || it.st === 'counter' ? 'gold' : it.st === 'set' || it.st === 'done' ? 'em' : it.st === 'missed' || it.st === 'refused' ? 'dn' : ''}">${T().st[it.st] || it.st}</span>`;
  const TIER = { great: ['아주 좋았음', 'gold'], good: ['좋았음', 'em'], flat: ['그저 그랬음', ''], bad: ['어긋남', 'dn'] };
  const band = p => (p >= 0.6 ? ['가능성 높음', 'em'] : p >= 0.25 ? ['반반', 'gold'] : ['가능성 낮음', '']);
  const DIM = { aff: '친밀', trust: '신뢰', resp: '존경', riv: '경쟁심', grudge: '불만' };

  const css = `.ap-cal{display:grid;grid-template-columns:repeat(auto-fill,minmax(128px,1fr));gap:6px}.ap-day{border:1px solid var(--line2);border-radius:3px;background:var(--p2);padding:6px;min-height:86px;display:flex;flex-direction:column;gap:3px;min-width:0}
@media(min-width:900px){.ap-cal{grid-template-columns:repeat(5,minmax(0,1fr))}}.ap-soon{padding:5px 0;border-bottom:1px dashed var(--line);font-size:11.5px;color:var(--t2);line-height:1.45}.ap-soon small{display:block;color:var(--t3);font-size:10.5px}.ap-soon:last-child{border-bottom:0}
.ap-day.today{border-color:var(--gold)}.ap-day.clash{border-color:var(--up)}.ap-day h5{margin:0;font:600 11px var(--fm);color:var(--t2);display:flex;justify-content:space-between;gap:4px}
.ap-ev{font-size:11px;line-height:1.35;padding:2px 5px;border-radius:2px;background:var(--p3);border-left:2px solid var(--gold);cursor:pointer;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:left;border-top:0;border-right:0;border-bottom:0;color:var(--t1);width:100%}
.ap-ev.q{border-left-color:var(--t3);color:var(--t2)}.ap-ev.px{border-left-style:dashed}.ap-sys{font-size:10.5px;color:var(--t3);line-height:1.35;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ap-it{border-bottom:1px solid var(--line);padding:8px 0;display:flex;flex-direction:column;gap:4px}.ap-it:last-child{border-bottom:0}.ap-row{display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap}
.ap-btns{display:flex;gap:6px;flex-wrap:wrap}.ap-n{color:var(--t3);font-size:11px;line-height:1.55}.ap-line{font-size:12px;color:var(--t1);border-left:2px solid var(--gold);padding:2px 0 2px 8px;line-height:1.55}
.ap-fac{display:flex;align-items:center;gap:6px;font-size:11px;color:var(--t2)}.ap-fac b{flex:0 0 74px;font-weight:500}.ap-fac .goalbar{flex:1;height:5px}.ap-fac i.n{flex:0 0 26px;text-align:right;font-style:normal;font-family:var(--fm)}
.ap-in{display:flex;flex-direction:column;gap:4px;margin:8px 0}.ap-in label{font-size:11px;color:var(--t3)}.ap-in select{height:30px;background:var(--p2);border:1px solid var(--line2);color:var(--t1);padding:0 8px;border-radius:2px;max-width:100%}
.ap-radio{display:flex;gap:6px;flex-wrap:wrap}.ap-radio label{display:flex;gap:5px;align-items:center;font-size:12px;color:var(--t1);border:1px solid var(--line2);border-radius:2px;padding:5px 9px;cursor:pointer}`;
  if (!$id('ap-css')) { const e = document.createElement('style'); e.id = 'ap-css'; e.textContent = css; document.head.appendChild(e); }

  const pick = (k, cur, list) => `<div class="seg" style="flex-wrap:wrap">${list.map(([v, l]) => `<button data-act="apCfg" data-k="${k}" data-v="${v}" class="${cur === v ? 'on' : ''}">${l}</button>`).join('')}</div>`;
  /* 일정 한 줄 */
  function itemRow(G, it, o) {
    o = o || {}; const Ty = TY(it.type), last = it.log[it.log.length - 1], st = MM.apState(G), sf = (G.P.office && G.P.office.staff) || [], by = it.by && sf.find(s => s.id === it.by), px = it.proxy && sf.find(s => s.id === it.proxy), b = [];
    const today = it.st === 'due' && it.day === G.M.day;
    if (today && !it.proxy) b.push(`<button class="btn sm pri" data-act="apAttendAsk" data-id="${it.id}">참석</button>`);
    if (it.st === 'req') b.push(`<button class="btn sm pri" data-act="apAns" data-id="${it.id}" data-v="accept">수락</button><button class="btn sm" data-act="apMoveAsk" data-id="${it.id}">연기 요청</button><button class="btn sm" data-act="apAns" data-id="${it.id}" data-v="decline">거절</button>`);
    if (it.st === 'counter') b.push(`<button class="btn sm pri" data-act="apAns" data-id="${it.id}" data-v="accept">${MM.dateOf(it.day2)}로 수락</button><button class="btn sm" data-act="apAns" data-id="${it.id}" data-v="decline">없던 일로</button>`);
    if ((it.st === 'set' || it.st === 'due') && it.who.src !== 'org') b.push(`<button class="btn sm" data-act="apMoveAsk" data-id="${it.id}">${today ? '당일 연기' : '연기'}</button>`);
    if (['req', 'set', 'due'].includes(it.st) && Ty.proxy) b.push(it.proxy ? `<button class="btn sm" data-act="apDeleg" data-id="${it.id}" data-s="">직접 참석으로</button>` : `<button class="btn sm" data-act="apDelegAsk" data-id="${it.id}">대리 참석</button>`);
    if (['sent', 'set', 'due'].includes(it.st)) b.push(`<button class="btn sm" data-act="apCancel" data-id="${it.id}">${it.st === 'sent' ? '요청 거두기' : '취소'}</button>`);
    return `<div class="ap-it"><div class="ap-row"><b>${esc(it.who.name)} <small class="t3">${Ty.ko}${it.purpose && it.who.src !== 'org' ? ' · ' + T().purposes[it.purpose].ko : ''}${it.rc ? ' · 정기' : ''}</small></b>${stChip(it)}</div>
      <div class="ap-n">${when(it)} · ${it.placeKo || T().places[it.place] || T().places.out}${it.guests ? ` · 초청 ${it.guests.length}명${it.st !== 'sent' ? ` (수락 ${it.guests.filter(g => g.st === 'yes').length})` : ''} · ${T().tiers[it.tier]}` : ''}${by ? ` · 조율 ${esc(by.name)}` : ''}${px ? ` · <span class="gold">대리 ${esc(px.name)}</span>` : ''}${it.st === 'req' ? ` · 답 기한 ${MM.dateOf(it.until)}` : ''}</div>
      ${last ? `<div class="ap-n">${esc(last.m)}</div>` : ''}${b.length ? `<div class="ap-btns">${b.join('')}</div>` : ''}</div>`;
  }
  function histRow(it) {
    const r = it.res || {}, t = r.tier && TIER[r.tier];
    return `<div class="ap-it"><div class="ap-row"><b>${esc(it.who.name)} <small class="t3">${TY(it.type).ko} · ${MM.dateOf(it.end)}</small></b><span>${t ? `<span class="chip ${t[1]}">${t[0]}</span> ` : ''}${stChip(it)}</span></div>
      ${r.line ? `<div class="ap-line">${esc(r.line)}</div>` : `<div class="ap-n">${esc((it.log[it.log.length - 1] || {}).m || '')}</div>`}${r.host ? hostBody(r, 3) : ''}${(r.notes || []).map(n => `<div class="ap-n">${esc(n)}</div>`).join('')}${r.cost ? `<div class="ap-n">지출 ${pr(r.cost)}원 (개인 현금)</div>` : r.paidBy === 'them' ? '<div class="ap-n">현금이 모자라 상대가 계산했습니다</div>' : ''}</div>`;
  }

  const fillT = (t, v) => t.replace(/\{(\w+)\}/g, (m, k) => (v[k] != null ? esc(String(v[k])) : m));
  const hostBody = (r, max) => `<div class="ap-n">${r.guests.map(g => `${esc(g.name)} <span class="chip ${TIER[g.tier][1]}" style="font-size:10px;padding:0 5px">${g.free ? '음식만' : TIER[g.tier][0]}</span>`).join(' ')}</div>${r.incidents.slice(0, max || 99).map(x => `<div class="ap-n">· ${fillT(T().tmpInc[x.k], x)}</div>`).join('')}${max && r.incidents.length > max ? `<div class="ap-n">… 그 밖에 ${r.incidents.length - max}건</div>` : ''}`;
  /* ═════════ APPOINTMENTS ═════════ */
  UI.apptView = function (G) {
    const v = V(), w = MM.apView(G), d = G.M.day, n = v.mode === 'day' ? 1 : v.mode === 'week' ? 5 : 21, from = v.from == null || v.from < d ? d : v.from, cal = MM.apCalendar(G, v.mode, from), A = w.A;
    const seg = `<div class="seg">${[['day', '일간'], ['week', '주간'], ['month', '월간']].map(([k, l]) => `<button data-act="set" data-k="ap.mode" data-v="${k}" class="${v.mode === k ? 'on' : ''}">${l}</button>`).join('')}</div>
      <div class="seg"><button data-act="apNav" data-v="${Math.max(d, from - n)}"${from <= d ? ' disabled' : ''}>◀</button><button data-act="apNav" data-v="${d}">오늘</button><button data-act="apNav" data-v="${from + n}">▶</button></div>`;
    const cells = cal.days.map(x => `<div class="ap-day${x.day === d ? ' today' : ''}${x.clash ? ' clash' : ''}"><h5><span>${x.date.slice(5)}</span>${x.clash ? '<span class="up">겹침</span>' : x.corp ? '<span class="gold">주총</span>' : ''}</h5>
      ${x.items.map(it => `<button class="ap-ev${it.st === 'set' || it.st === 'due' ? '' : ' q'}${it.proxy ? ' px' : ''}" data-act="apOpen" data-id="${it.id}" title="${esc(it.who.name)} · ${TY(it.type).ko} · ${T().st[it.st]}">${SL(it.slot)} ${esc(it.who.name)}</button>`).join('')}
      ${x.sys.map(s => `<div class="ap-sys" title="${esc(s.m)}">· ${esc(s.m)}</div>`).join('')}</div>`).join('');
    const calP = panel(`일정 <small>${cal.days[0].date} ~ ${cal.days[cal.days.length - 1].date}</small>`, `<div class="ap-cal">${cells}</div>${cal.next.length ? `<div class="ap-n" style="margin-top:8px">그 뒤: ${cal.next.map(s => `${MM.dateOf(s.day).slice(5)} ${esc(s.m)}`).join(' · ')}</div>` : ''}<div class="ap-n" style="margin-top:4px">실선 = 확정 · 흐린 줄 = 답을 기다리는 일정 · 작은 글씨 = 게임에 이미 잡혀 있는 일(승부 마감 · 주주총회 · 비서실 기한 등)</div>`, { right: seg });
    const todayP = w.today.length ? panel('오늘 일정', w.today.map(it => itemRow(G, it)).join('') + '<div class="ap-n">오늘을 넘기면 불참으로 남습니다 (대리가 되는 행사는 대리 참석 가능).</div>') : '';
    const inP = panel(`받은 요청 ${w.inbox.length}`, w.inbox.length ? w.inbox.map(it => itemRow(G, it)).join('') : '<div class="empty">지금 답할 요청이 없습니다</div>');
    const host = A.items.find(i => i.type === 'host'), rc = Object.keys(A.recur || {});
    const hostP = panel('행사 열기', `<div class="ap-n">손님을 골라 초청합니다. 올지는 손님이 정하고, 그 자리에서 손님끼리도 일이 벌어집니다. 저택 시설이 있으면 더 크게 열 수 있습니다.</div><div class="ap-btns" style="margin-top:6px">${host ? `<span class="ap-n">준비 중: ${esc(host.who.name)} (${when(host)})</span>` : `<button class="btn sm pri" data-act="apHostAsk" data-kind="dinner">행사 열기</button>`}</div>${rc.length ? `<div style="height:8px"></div><div class="ap-n"><b>정기 약속</b></div>${rc.map(k => { const p = MM.apPerson(G, k), r = A.recur[k]; return p ? `<div class="ap-soon">${esc(p.name)} · ${MM.AP_RECUR[r.every]} 식사 <span class="t3">· 다음 ${MM.dateOf(r.next)}쯤${r.fail ? ` · 연속 불발 ${r.fail}` : ''}</span></div>` : ''; }).join('')}` : ''}`);
    const setP = panel(`확정 · 조율 중 ${w.set.length + w.out.length}`, w.set.concat(w.out).length ? w.set.concat(w.out).map(it => itemRow(G, it)).join('') : '<div class="empty">잡힌 일정이 없습니다 — VIP ACCESS에서 면담을 청할 수 있습니다</div>');
    const histP = panel('일정 기록', w.hist.length ? w.hist.slice(0, 14).map(histRow).join('') : '<div class="empty">아직 끝난 일정이 없습니다</div>');
    const c = w.coord, sec = ((G.P.office && G.P.office.staff) || []).filter(s => s.role === 'chief' || s.role === 'sec');
    const side = panel('비서실 조율', (c ? `${kv('담당', esc(c.name) + ` <small class="t3">능력 ${Math.round(c.sk)}</small>`)}` : sec.length ? '<div class="ap-n">비서가 모두 조율 한도까지 맡고 있습니다 — 새 요청은 직접 연락으로 나갑니다.</div>' : '<div class="ap-n">비서실장이나 개인 비서가 없습니다. 직접 연락은 답이 늦고(5거래일), 사전 조사와 의전이 없습니다.</div>')
      + `<div class="ap-n" style="margin-top:6px">비서의 능력이 높을수록: 답을 빨리 받아 오고 · 겹치는 일정을 알아서 피하고 · 상대를 미리 조사하고 · 날짜 착오가 줄어듭니다.</div>
      <label style="display:flex;gap:6px;align-items:center;font-size:11.5px;margin-top:8px"><input type="checkbox" data-act="apAuto"${A.cfg.autoProxy ? ' checked' : ''}> 내가 못 간 행사는 직원이 대신 참석 (투자 설명회 · 포럼)</label>`)
      + panel('일정 관리 수준', `<div class="ap-in"><label>시간을 길게 진행할 때 멈추는 약속</label>${pick('stop', A.cfg.stop, Object.entries(MM.AP_STOPS))}</div>
        <div class="ap-n">중요한 약속 = 사업 협상 · 인수 협상 · 내기 · 인재 영입 · 나를 추월당한 라이벌의 요청. 멈추지 않아도 그날 가지 않으면 불참으로 남습니다.</div>
        <div class="ap-in"><label>행사 초청 (투자 설명회 · 포럼)</label>${pick('events', A.cfg.sec.events, [['ask', '직접 답함'], ['proxy', '비서가 수락 · 직원 대리'], ['decline', '비서가 사양']])}</div>
        <div class="ap-in"><label>사람의 가벼운 요청 (식사 · 친목)</label>${pick('people', A.cfg.sec.people, [['ask', '직접 답함'], ['known', '만나 본 사람만 비서가 수락'], ['all', '비서가 모두 수락']])}</div>
        <label style="display:flex;gap:6px;align-items:center;font-size:11.5px"><input type="checkbox" data-act="apResched"${A.cfg.sec.resched ? ' checked' : ''}> 못 간 약속은 비서가 한 번 다시 잡음</label>
        <div class="ap-n" style="margin-top:6px">${sec.length ? '위임은 조율을 맡은 비서가 처리합니다. 능력이 낮거나 일이 밀리면 요청을 놓치고, 겹치는 날은 다른 날로 청합니다. 협상 · 인수 · 내기 · 영입은 언제나 직접 답합니다.' : '<span class="up">비서실장이나 개인 비서가 없으면 위임은 작동하지 않습니다.</span>'}</div>`)
      + panel('기록', `${kv('참석', A.stat.done + '회')}${kv('대리 참석', A.stat.proxy + '회')}${kv('불참', A.stat.miss + '회', A.stat.miss ? 'up' : '')}${kv('내가 취소', A.stat.cancel + '회')}${kv('식사 · 접대비 (누적)', pr(A.paid) + '원')}<div class="ap-n">불참과 취소는 평판에 남아 다음 면담을 어렵게 합니다.</div>`)
      + panel('일정 유형', Object.keys(T().types).filter(k => k !== 'host').map(k => `<div class="ap-soon">${TY(k).ko} <span class="t3">· ${TY(k).proxy ? '대리 참석 가능' : '본인만'}</span></div>`).join('') + Object.keys(T().hostKinds).map(k => `<div class="ap-soon">${T().hostKinds[k].ko} <span class="t3">· 내가 여는 행사</span></div>`).join('') + T().hostSoon.concat(T().soon.filter(x => !['estate', 'charity', 'auction'].includes(x[0]))).map(x => `<div class="ap-soon" style="color:var(--t3)">${x[1]} · 준비 중<small>${x[2]}</small></div>`).join(''));
    return `<div class="grid"><div class="c8">${todayP}${inP}${calP}${setP}${histP}</div><div class="c4">${hostP}${side}</div></div>`;
  };

  /* ═════════ VIP ACCESS ═════════ */
  function facBars(a, exact) {
    return a.parts.filter(p => p.w > 0).sort((x, y) => y.w - x.w).map(p => `<div class="ap-fac"><b>${T().factors[p.k]}</b><div class="goalbar"><i style="width:${p.v}%"></i></div><i class="n">${exact ? p.v : ''}</i></div>`).join('')
      + (a.pers ? `<div class="ap-fac"><b>${T().factors.pers}</b><span class="${a.pers > 0 ? 'em' : 'up'}">${a.pers > 0 ? '+' : ''}${a.pers}</span></div>` : '');
  }
  UI.vipView = function (G) {
    const w = MM.apView(G), sd = w.standing, c = w.coord, ppl = MM.apPeople(G), A = w.A, d = G.M.day;
    const top = `<section class="pn c12"><div class="stats six">${stat('사회적 지위', sd.v, sd.ko)}${stat('투자 실적', sd.parts.perf, sd.parts.perf === 35 ? '석 달 뒤부터 평가' : `수익률 ${sd.rkRet}위`)}${stat('전문성', sd.parts.expert, '레벨 · 능력치 · 연구')}${stat('순자산', sd.parts.nw, '100점 만점')}${stat('기업 규모', sd.parts.biz, '내 회사 가치')}${stat('평판', sd.parts.rep, `순자산 ${sd.rank}위 · 약속 이행${sd.ac ? ` · 대학 +${sd.ac.rep}` : ''}`)}</div>${sd.ac ? `<div data-actitles style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:8px"><span class="t3" style="font-size:11px">칭호</span>${sd.ac.titles.map(t => `<span class="chip gold">${t}</span>`).join('')}<span class="t3" style="font-size:11px">학계 영향력 ${sd.ac.acad} · 산업 +${sd.ac.ind} · 인맥 +${sd.ac.net}</span></div>` : ''}</section>`;
    const card = p => { const types = MM.apTypesFor(G, p.key), a = MM.apAccess(G, p.key, types[0], c), rec = A.rec[p.key] || {}, bd = band(a.prob), rel = MM.cxRel ? MM.cxRel(G, p.key) : null, busy = A.items.find(i => i.who.key === p.key), cool = (A.cool[p.key] || 0) > d;
      const relTxt = rel ? Object.keys(DIM).filter(k => Math.abs(rel[k]) >= 3).map(k => `${DIM[k]} ${rel[k] > 0 ? '+' : ''}${Math.round(rel[k])}`).join(' · ') : '';
      return `<div class="of-card"><h4><span>${esc(p.name)}</span><span class="chip ${bd[1]}">${TY(types[0]).ko} ${bd[0]}</span></h4><small>${esc(p.title)}${p.age ? ' · ' + p.age + '세' : ''}${p.src === 'rival' ? ' · 순자산 ' + pr(p.nw) + '원' : ''}</small>
        <div>${p.cats.map(k => `<span class="chip">${T().cats[k]}</span>`).join(' ')}</div>
        <div class="ap-n">${rec.n ? `만남 ${rec.n}회 · 마지막 ${MM.dateOf(rec.last)}` : '아직 만난 적 없음'}${rec.ref ? ` · 거절당함 ${rec.ref}회` : ''}${rec.miss ? ` · <span class="up">불참 ${rec.miss}회</span>` : ''}${rec.prom ? ` · <span class="gold">다시 보기로 함 (~${MM.dateOf(rec.prom.due)})</span>` : ''}${a.told ? ` · <span class="gold">${esc((MM.apPerson(G, a.told) || {}).name || '')}의 소개</span>` : ''}${relTxt ? '<br>' + relTxt : ''}</div>
        <div class="btns">${busy ? `<span class="ap-n">${T().st[busy.st]} — ${when(busy)}</span>` : `<button class="btn sm pri" data-act="apReqAsk" data-key="${p.key}">면담 청하기</button>`}<button class="btn sm" data-act="apWhy" data-key="${p.key}">상대가 보는 것</button>${rec.n ? (A.recur && A.recur[p.key] ? `<button class="btn sm" data-act="apRecur" data-key="${p.key}" data-v="0">정기 약속 해제 (${MM.AP_RECUR[A.recur[p.key].every]})</button>` : `<button class="btn sm" data-act="apRecur" data-key="${p.key}" data-v="21">달마다</button><button class="btn sm" data-act="apRecur" data-key="${p.key}" data-v="63">분기마다</button>`) : ''}</div>${cool && !busy ? `<div class="ap-n up">거절당한 지 얼마 안 됨 — ${MM.dateOf(A.cool[p.key])} 전에 다시 청하면 실례</div>` : ''}</div>`; };
    const rv = ppl.filter(p => p.src === 'rival'), tl = ppl.filter(p => p.src === 'talent');
    const how = `<div class="ap-n">VIP는 돈으로 여는 상점이 아닙니다. 길이 여러 갈래입니다 — 투자 실적, 전문성, 회사, 학술, 평판, 소개, 신뢰, 이해관계. 상대마다 무겁게 보는 것이 달라서, 돈이 적어도 성적이 좋으면 열리는 사람이 있고 돈이 많아도 거절하는 사람이 있습니다.</div>
      <div class="ap-n" style="margin-top:6px">${c ? `${esc(c.name)}이(가) 조율합니다 — 요소별 수치가 보이고, 의전 점수 +${MM.apAccess(G, rv[0].key, 'meal', c).proto}가 붙습니다.` : '비서가 없어 가능성은 대략으로만 보입니다.'}</div>`;
    const soon = T().catSoon.map(x => `<div class="ap-soon" style="color:var(--t3)">${x}</div>`).join('');
    return `<div class="grid">${top}<div class="c8">${panel(`투자자 · 기업 회장 · 기존 라이벌 ${rv.length}`, `<div class="of-grid">${rv.map(card).join('')}</div>`)}${panel(`인재 · 연구자 ${tl.length}`, tl.length ? `<div class="of-grid">${tl.map(card).join('')}</div>` : '<div class="empty">조사된 인재가 없습니다 — 인재 스카우트 보고서를 받은 사람만 여기에 나옵니다</div>')}</div>
      <div class="c4">${panel('접근 방식', how)}${panel('아직 만날 수 없는 사람들', soon + '<div class="ap-n" style="margin-top:6px">공통 인물 ID(HUMAN FACTOR H1)가 들어오면 열립니다. 게임에 아직 없는 사람을 임시로 만들지 않습니다.</div>')}</div></div>`;
  };

  /* ═════════ 창 ═════════ */
  const dayOpts = (from, n, cur) => { let s = ''; for (let i = 0; i < n; i++) s += `<option value="${from + i}"${from + i === cur ? ' selected' : ''}>${MM.dateOf(from + i)} (${i + (from - S.M.day)}거래일 뒤)</option>`; return s; };
  const slotOpts = (type, cur) => T().slots.map((l, i) => (i + TY(type).len <= 3 ? `<option value="${i}"${i === cur ? ' selected' : ''}>${l}</option>` : '')).join('');
  function reqAsk(key, type) {
    const G = S.G, p = MM.apPerson(G, key); if (!p) return; const types = MM.apTypesFor(G, key); type = types.includes(type) ? type : types[0]; const c = MM.apCoordinator(G), a = MM.apAccess(G, key, type, c), bd = band(a.prob), pus = MM.apPurposes(G, key, type), places = MM.apPlaces(G), lead = c ? Math.max(1, Math.round(4 * (1.3 - c.sk / 100)) - (c.trait === 'PERFECT_SECRETARY' ? 1 : 0)) : 5;
    UI.modal(`<h3>${esc(p.name)}에게 면담 청하기</h3><div class="b" style="line-height:1.6"><div class="ap-n">${TY(type).d}</div>
      <div class="ap-in"><label>일정</label><div class="seg" style="flex-wrap:wrap">${types.map(t => `<button data-act="apReqAsk" data-key="${key}" data-type="${t}" class="${t === type ? 'on' : ''}">${TY(t).ko}</button>`).join('')}</div></div>
      <div class="ap-row"><span class="ap-n">성사 가능성${c ? ` (의전 +${a.proto})` : ''}</span><span class="chip ${bd[1]}">${bd[0]}${c ? ` · ${Math.round(a.score)} / ${a.need}` : ''}</span></div>
      <div class="ap-in"><label>목적</label><select id="ap-pu">${pus.map(x => `<option value="${x.k}"${x.soon ? ' disabled' : ''}>${x.ko}${x.soon ? ' — 준비 중' : ' — ' + x.d}</option>`).join('')}</select></div>
      <div class="ap-in"><label>날짜 (답을 받는 데 약 ${lead}거래일)</label><select id="ap-day">${dayOpts(S.M.day + lead + 2, 20)}</select></div>
      <div class="ap-in"><label>시간</label><select id="ap-slot">${slotOpts(type, TY(type).slot)}</select></div>
      <div class="ap-in"><label>장소 ${places.length < 2 ? '<small>(저택 시설을 지으면 집으로 부를 수 있습니다)</small>' : ''}</label><select id="ap-place">${places.map(x => `<option value="${x.k}">${x.ko}${x.k !== 'out' ? ` ${x.lv}단계${x.fit.includes(type) ? ' — 이 자리에 어울림' : ''}` : ''}</option>`).join('')}</select></div>
      <div class="ap-n">${type === 'meal' ? '식사비는 개인 현금에서 나갑니다. ' : ''}면담만으로 돈이나 지분이 오가지 않습니다.</div></div>
      <div class="f"><button class="btn" data-act="close">취소</button><button class="btn pri" data-act="apReqGo" data-key="${key}" data-type="${type}">${c ? '비서실에 지시' : '직접 연락'}</button></div>`);
  }
  function why(key) {
    const G = S.G, p = MM.apPerson(G, key); if (!p) return; const c = MM.apCoordinator(G), rec = MM.apState(G).rec[key] || {}, types = MM.apTypesFor(G, key), a = MM.apAccess(G, key, types[0], c), exact = !!c, note = p.src === 'rival' && ((c && c.sk >= 60) || rec.n >= 2) ? T().persNote[p.rk] : '';
    UI.modal(`<h3>${esc(p.name)} — 상대가 보는 것</h3><div class="b" style="line-height:1.6">${facBars(a, exact)}
      <div style="height:8px"></div>${types.map(t => { const x = MM.apAccess(G, key, t, c), bd = band(x.prob); return kv(TY(t).ko, `<span class="chip ${bd[1]}">${bd[0]}</span>${exact ? ` <small class="t3">${Math.round(x.score)} / ${x.need}</small>` : ''}`); }).join('')}
      <div class="ap-n" style="margin-top:8px">막대가 길수록 상대가 중요하게 보는 요소가 채워져 있다는 뜻입니다. 위에 있는 요소일수록 이 사람이 무겁게 봅니다.${exact ? '' : ' 비서가 조율을 맡으면 수치가 보입니다.'}</div>
      ${note ? `<div class="ap-line" style="margin-top:8px">${esc(note)}</div>` : p.src === 'rival' ? '<div class="ap-n" style="margin-top:8px">성격은 아직 모릅니다 — 두 번 이상 만나거나 능력 60 이상의 비서가 조사하면 알게 됩니다.</div>' : ''}</div>
      <div class="f"><button class="btn" data-act="close">닫기</button></div>`);
  }
  function attendAsk(id) {
    const G = S.G, it = MM.apState(G).items.find(x => x.id === id); if (!it) return; const Ty = TY(it.type), br = MM.apBrief(G, id) || { lines: [] };
    const brief = `${br.lines.map(l => `<div class="ap-n">${esc(l)}</div>`).join('')}${br.by ? `<div class="ap-n">사전 조사: ${esc(br.by)} (준비 +${it.prep || 0})</div>` : Ty.person ? '<div class="ap-n">사전 조사 없음 — 비서가 조율한 면담에는 조사 보고가 붙습니다</div>' : ''}${br.tone ? `<div class="ap-line">${esc(br.by)}의 귀띔: 이 사람은 「${T().tones[br.tone]}」 말하는 쪽을 좋아합니다.</div>` : ''}`;
    if (!Ty.person) { UI.modal(`<h3>${esc(it.who.name)} · ${Ty.ko}</h3><div class="b" style="line-height:1.6">${brief}<div class="ap-n">${Ty.d}</div></div><div class="f"><button class="btn" data-act="close">나중에</button><button class="btn pri" data-act="apAttendGo" data-id="${id}">참석</button></div>`); return; }
    const pus = MM.apPurposes(G, it.who.key, it.type), cost = it.type === 'meal' ? '식사비는 내가 냅니다 (개인 현금). ' : '';
    UI.modal(`<h3>${esc(it.who.name)} · ${Ty.ko}</h3><div class="b" style="line-height:1.6">${brief}
      <div class="ap-in"><label>어떻게 말할까</label><div class="ap-radio">${Object.keys(T().tones).map((k, i) => `<label><input type="radio" name="ap-tone" value="${k}"${i === 0 ? ' checked' : ''}> ${T().tones[k]}</label>`).join('')}</div></div>
      <div class="ap-in"><label>이 자리에서 할 일</label><select id="ap-act">${pus.map(x => `<option value="${x.k}"${x.soon ? ' disabled' : ''}${x.k === it.purpose ? ' selected' : ''}>${x.ko}${x.soon ? ' — 준비 중' : ' — ' + x.d}</option>`).join('')}</select></div>
      <label style="display:flex;gap:6px;align-items:center;font-size:11.5px"><input id="ap-fu" type="checkbox"> 헤어질 때 「석 달 안에 다시 보자」고 약속한다 (어기면 신뢰가 깎입니다)</label>
      <div class="ap-n" style="margin-top:6px">${cost}결과는 준비 · 장소 · 화법 · 지금까지의 관계 · 그날의 운으로 정해집니다.</div></div>
      <div class="f"><button class="btn" data-act="close">나중에</button><button class="btn pri" data-act="apAttendGo" data-id="${id}">참석</button></div>`);
  }
  function resultShow(it, r) {
    const res = r.res || {}, t = !res.host && res.tier && TIER[res.tier], P = res.parts, L = res.host ? { prep: '비서의 준비', venue: '시설', butler: '집사', table: '상차림', show: '전시품', crowd: '붐빔', luck: '그날의 운' } : { prep: '사전 조사', place: '장소', tone: '화법', rel: '지금까지의 관계', fit: '상대의 관심', luck: '그날의 운', rush: '서두름 · 잦은 연기' };
    const rows = P ? Object.keys(L).filter(k => P[k]).map(k => kv(L[k], (P[k] > 0 ? '+' : '') + P[k], P[k] > 0 ? 'em' : 'up')).join('') : '';
    UI.modal(`<h3>${esc(it.who.name)} · ${TY(it.type).ko}${t ? ` <span class="chip ${t[1]}">${t[0]}</span>` : ''}</h3><div class="b" style="line-height:1.6"><div class="ap-line">${esc(r.msg)}</div>${(res.notes || []).map(n => `<div class="ap-n" style="margin-top:4px">${esc(n)}</div>`).join('')}
      ${res.host ? `<div style="height:6px"></div>${hostBody(res)}` : ''}${res.corp ? `<div class="ap-n up">같은 날 ${esc(res.corp)} 주주총회가 있어 서둘러 자리를 떴습니다.</div>` : ''}${rows ? `<div style="height:8px"></div>${rows}` : ''}${res.cost ? kv('지출', pr(res.cost) + '원 (개인 현금)') : res.paidBy === 'them' ? '<div class="ap-n">현금이 모자라 상대가 계산했습니다 — 체면이 조금 깎였습니다.</div>' : ''}
      ${res.deal ? `<div style="margin-top:8px"><button class="btn sm" data-act="nav" data-v="wealth">WEALTH › 비상장에서 보기</button></div>` : ''}${res.duel ? `<div style="margin-top:8px"><button class="btn sm" data-act="nav" data-v="league">LEAGUE에서 승부 보기</button></div>` : ''}</div>
      <div class="f"><button class="btn pri" data-act="close">확인</button></div>`);
  }
  function hostAsk(kind, keep) {
    const G = S.G, KS = T().hostKinds; kind = KS[kind] ? kind : 'dinner'; const K = KS[kind], V = MM.apVenues(G, kind), ppl = MM.apPeople(G), c = MM.apCoordinator(G), sel = new Set(keep || []);
    const seg = `<div class="seg" style="flex-wrap:wrap">${Object.keys(KS).map(k => `<button data-act="apHostAsk" data-kind="${k}" class="${k === kind ? 'on' : ''}">${KS[k].ko}</button>`).join('')}</div>`;
    const guests = ppl.map(p => { const a = MM.apAccess(G, p.key, p.src === 'rival' ? K.base : 'meal', c), bd = band(a.prob); return `<label style="display:flex;gap:6px;align-items:center;font-size:12px;padding:3px 0"><input type="checkbox" class="ap-guest" value="${p.key}"${sel.has(p.key) ? ' checked' : ''}> ${esc(p.name)} <small class="t3">${esc(p.title)}</small> <span class="chip ${bd[1]}" style="font-size:10px;padding:0 5px">${bd[0]}</span></label>`; }).join('');
    UI.modal(`<h3>행사 열기</h3><div class="b" style="line-height:1.6">${seg}<div class="ap-n" style="margin-top:6px">${K.d}</div>
      ${V.length ? `<div class="ap-in"><label>장소</label><select id="ap-hplace">${V.map(v => `<option value="${v.k}">${v.ko}${v.k === 'out' ? ' — 3명까지' : ` ${v.lv}단계 — ${v.cap}명까지`}</option>`).join('')}</select></div>
      <div class="ap-in"><label>상차림 (사람마다 반기는 정도가 다릅니다 — 화려한 자리를 싫어하는 사람도 있습니다)</label><div class="ap-radio">${Object.keys(T().tiers).map(k => `<label><input type="radio" name="ap-htier" value="${k}"${k === 'std' ? ' checked' : ''}> ${T().tiers[k]}</label>`).join('')}</div></div>
      <div class="ap-in"><label>날짜 (초청장을 돌리고 답을 받는 시간이 필요합니다)</label><select id="ap-day">${dayOpts(S.M.day + 8, 25)}</select></div>
      <div class="ap-in"><label>손님 ${c ? '' : '— 다섯 명 이상은 비서가 있어야 합니다'}</label><div style="max-height:190px;overflow:auto;border:1px solid var(--line2);border-radius:2px;padding:4px 8px">${guests}</div></div>
      <div class="ap-n">1인당 약 ${pr(MM.apHostCost(G, kind, 'std', 1, V[0].k === 'out') - (V[0].k === 'out' ? 0 : MM.apHostCost(G, kind, 'std', 0, false)))}원(보통 기준) · 온 사람 수만큼 당일 개인 현금에서 나갑니다.</div><div class="ap-n">행사로 돈이나 지분이 생기지는 않습니다.</div>` : `<div class="ap-n up" style="margin-top:8px">이 행사를 열 장소가 없습니다 — ${K.need}</div>`}</div>
      <div class="f"><button class="btn" data-act="close">취소</button>${V.length ? `<button class="btn pri" data-act="apHostGo" data-kind="${kind}">초청장 보내기</button>` : ''}</div>`);
  }
  function moveAsk(id) {
    const G = S.G, it = MM.apState(G).items.find(x => x.id === id); if (!it) return;
    UI.modal(`<h3>${esc(it.who.name)} · ${TY(it.type).ko} — 연기</h3><div class="b" style="line-height:1.6"><div class="ap-n">지금: ${when(it)}. 받아들일지는 상대가 정합니다 — 자주 미루거나 당일에 미루면 약속이 깨질 수 있습니다${it.moves ? ` (이미 ${it.moves}번 옮김)` : ''}.</div>
      <div class="ap-in"><label>새 날짜</label><select id="ap-day">${dayOpts(S.M.day + 1, 20, it.day + 1 > S.M.day ? it.day + 1 : S.M.day + 1)}</select></div><div class="ap-in"><label>시간</label><select id="ap-slot">${slotOpts(it.type, it.slot)}</select></div></div>
      <div class="f"><button class="btn" data-act="close">그대로</button><button class="btn pri" data-act="apMoveGo" data-id="${id}">연기 청하기</button></div>`);
  }
  function delegAsk(id) {
    const G = S.G, it = MM.apState(G).items.find(x => x.id === id), sf = ((G.P.office && G.P.office.staff) || []).filter(s => !s.leave).sort((a, b) => b.sk - a.sk); if (!it) return;
    UI.modal(`<h3>${esc(it.who.name)} · ${TY(it.type).ko} — 대리 참석</h3><div class="b" style="line-height:1.6">${sf.length ? `<div class="ap-n">대신 간 사람의 능력만큼 정확한 보고가 옵니다. 대리 참석으로는 인맥이 쌓이지 않습니다.</div><div class="ap-in"><label>누구를 보낼까</label><select id="ap-staff">${sf.map(s => `<option value="${s.id}">${esc(s.name)} · ${esc(MM.OF_TXT.roles[s.role].ko)} · 능력 ${Math.round(s.sk)}</option>`).join('')}</select></div>` : '<div class="ap-n">보낼 직원이 없습니다 — 비서실에서 먼저 사람을 고용하세요.</div>'}</div>
      <div class="f"><button class="btn" data-act="close">취소</button>${sf.length ? `<button class="btn pri" data-act="apDeleg" data-id="${id}" data-s="pick">맡기기</button>` : ''}</div>`);
  }
  function openItem(id) {
    const G = S.G, it = MM.apState(G).items.find(x => x.id === id); if (!it) return;
    UI.modal(`<h3>${esc(it.who.name)} · ${TY(it.type).ko}</h3><div class="b">${itemRow(G, it)}<div style="height:6px"></div>${it.log.map(l => `<div class="of-soon"><span>${esc(l.m)}</span><span>${MM.dateOf(l.d).slice(5)}</span></div>`).join('')}</div><div class="f"><button class="btn" data-act="close">닫기</button></div>`);
  }

  Object.assign(UI.act, {
    apNav: e => { V().from = +e.dataset.v; UI.render(); },
    apHostAsk: e => hostAsk(e.dataset.kind, [...document.querySelectorAll('.ap-guest:checked')].map(x => x.value)),
    apHostGo: e => { const r = MM.apHost(S.G, { kind: e.dataset.kind, place: ($id('ap-hplace') || {}).value, tier: (document.querySelector('input[name="ap-htier"]:checked') || {}).value, day: +($id('ap-day') || {}).value, guests: [...document.querySelectorAll('.ap-guest:checked')].map(x => x.value) }); if (done(r)) UI.closeModal(); },
    apRecur: e => done(MM.apRecur(S.G, e.dataset.key, +e.dataset.v)),
    apOpen: e => openItem(e.dataset.id),
    apReqAsk: e => reqAsk(e.dataset.key, e.dataset.type),
    apReqGo: e => { const r = MM.apRequest(S.G, { key: e.dataset.key, type: e.dataset.type, purpose: $id('ap-pu').value, day: +$id('ap-day').value, slot: +$id('ap-slot').value, place: $id('ap-place').value }); if (done(r)) UI.closeModal(); },
    apWhy: e => why(e.dataset.key),
    apAns: e => { if (done(MM.apAnswer(S.G, e.dataset.id, e.dataset.v))) UI.closeModal(); },
    apMoveAsk: e => moveAsk(e.dataset.id),
    apMoveGo: e => { const G = S.G, it = MM.apState(G).items.find(x => x.id === e.dataset.id); if (!it) return; const day = +$id('ap-day').value, slot = +$id('ap-slot').value, r = it.st === 'req' ? MM.apAnswer(G, it.id, 'move', { day, slot }) : MM.apMove(G, it.id, day, slot); UI.closeModal(); if (!r.ok) { UI.toast(r.msg, 'bad'); UI.save(); UI.render(); } else done(r); },
    apDelegAsk: e => delegAsk(e.dataset.id),
    apDeleg: e => { const sid = e.dataset.s === 'pick' ? ($id('ap-staff') || {}).value : e.dataset.s; if (done(MM.apDelegate(S.G, e.dataset.id, sid || null))) UI.closeModal(); },
    apCancel: e => { const it = MM.apState(S.G).items.find(x => x.id === e.dataset.id); if (!it) return; if (it.st === 'sent') { done(MM.apCancel(S.G, it.id)); return; } UI.confirm(`${esc(it.who.name)} · ${TY(it.type).ko} 취소`, it.who.src === 'org' ? '불참을 알립니다.' : '확정된 약속을 깨면 상대의 불만이 쌓이고 평판에 남습니다.', '취소하기', () => done(MM.apCancel(S.G, it.id))); },
    apAuto: e => done(MM.apConfig(S.G, { autoProxy: e.checked })), apResched: e => done(MM.apConfig(S.G, { resched: e.checked })), apCfg: e => done(MM.apConfig(S.G, { [e.dataset.k]: e.dataset.v })),
    apAttendAsk: e => attendAsk(e.dataset.id),
    apAttendGo: e => { const G = S.G, id = e.dataset.id, it = MM.apState(G).items.find(x => x.id === id); if (!it) return; const tone = (document.querySelector('input[name="ap-tone"]:checked') || {}).value, r = MM.apAttend(G, id, { tone, act: ($id('ap-act') || {}).value, fu: !!($id('ap-fu') || {}).checked });
      if (!r.ok) { UI.closeModal(); UI.toast(r.msg, 'bad'); UI.save(); UI.render(); return; } UI.save(); UI.render(); resultShow(it, r); }
  });
})();
