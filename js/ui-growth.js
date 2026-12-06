/* MARKET MASTERS — 화면: 통합 성장(CAREER › 성장 · 목표 · 해금). 엔진은 js/growth.js. 성장 시스템 세션(2026-12-06).
   기존 CAREER 화면(js/ui-c.js)은 고치지 않고 감싼다: 위에 탭을 두고, 「투자 능력치」 탭에서 원래 화면을 그대로 그린다.
   상단 경험치 막대의 칭호는 UI.header를 감싸 바꾼다(마크업이 바뀌면 이 표시만 꺼진다). */
(function () {
  const MM = window.MM, UI = MM.UI, S = UI.S, F = UI.F, ic = UI.ic, esc = UI.esc, panel = UI.panel, V = UI.views;
  const pctBar = (p, col) => `<div class="bar" style="height:5px;margin:3px 0"><i style="width:${(Math.max(0, Math.min(1, p)) * 100).toFixed(0)}%;background:${col || 'var(--gold)'}"></i></div>`;
  const go = (nav, label) => `<button class="btn sm" data-act="nav" data-v="${nav}">${esc(label || '바로 가기')} ${ic('arrow-right')}</button>`;
  const NAVK = { market: 'MARKET', business: 'BUSINESS', academy: 'ACADEMY', people: 'PEOPLE', shop: 'SHOPPING', office: 'PRIVATE OFFICE', life: 'LIFE', home: 'HOME' };

  function grow(w) {
    const T = w.titles, top = `<section class="pn c12"><div class="gx-head" style="display:flex;gap:14px;align-items:center;padding:12px 14px;flex-wrap:wrap">
      <div style="width:58px;height:58px;border:1px solid var(--gold);display:flex;flex-direction:column;align-items:center;justify-content:center;background:rgba(242,184,75,.07);flex:none"><small class="gold" style="font:600 9.5px var(--fd);letter-spacing:.14em">LEVEL</small><b class="gold num" style="font-size:22px;line-height:1">${S.P.lv}</b></div>
      <div style="flex:1;min-width:0"><div class="t3" style="font-size:10.5px">대표 칭호 · ${esc(T.cur.d)}</div><div style="font:700 19px var(--fd);letter-spacing:.04em;overflow-wrap:anywhere">${esc(T.cur.ko)}</div>
      <div class="t3" style="font-size:10.5px;margin-top:3px;line-height:1.5">공통 레벨은 모든 활동의 성과로 오릅니다. 아래 분야 숙련도는 무엇으로 성장했는지 보여 주고, 칭호는 순자산이 아니라 그 조합으로 정해집니다.${w.mult !== 1 ? ` 이 난이도의 성장 배율 ×${w.mult}.` : ''}</div></div></div></section>`;
    const on = w.doms.filter(d => d.xp > 0), off = w.doms.filter(d => !(d.xp > 0));
    const doms = `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,230px),1fr));gap:6px">${on.map(d => `<div style="padding:9px 11px;border:1px solid ${d.lv.lv ? 'rgba(242,184,75,.35)' : 'var(--line)'};background:var(--p2);border-radius:3px;min-width:0">
      <div style="display:flex;justify-content:space-between;gap:6px;align-items:baseline"><b style="font:700 12px var(--fd);letter-spacing:.08em" class="${d.lv.lv ? 'gold' : 't2'}">${d.D.en}</b><span class="num ${d.lv.lv ? 'gold' : 't3'}">LV ${d.lv.lv}</span></div>
      <div style="font-weight:600;margin-top:2px">${d.rank ? esc(d.rank) : '<span class="t3">칭호 없음</span>'}</div>${pctBar(d.lv.need ? d.lv.x / d.lv.need : 1)}
      <div class="t3 num" style="font-size:10.5px">${d.lv.need ? `${d.lv.x} / ${d.lv.need}` : '최고 단계'}${d.next ? ` · LV ${d.next.lv} 「${esc(d.next.ko)}」` : ''}</div>
      <div class="t3" style="font-size:10.5px;margin-top:3px;line-height:1.45">${esc(d.D.d)}</div></div>`).join('')}</div>${off.length ? `<div style="margin-top:8px"><div class="t3" style="font-size:10.5px;margin-bottom:4px">아직 시작하지 않은 분야 — 누르면 관련 메뉴로</div><div style="display:flex;gap:6px;flex-wrap:wrap">${off.map(d => `<button class="btn sm" data-act="nav" data-v="${d.D.nav}" title="${esc(d.D.d)}">${d.D.en}</button>`).join('')}</div></div>` : ''}`;
    const all = !!(S.v.gx && S.v.gx.all), lad = w.lad.filter(x => x.l.dom !== 'inv' && (all || x.i >= 0 || x.v > 0)), byDom = MM.GX_DOMS.filter(D => D.k !== 'inv').map(D => ({ D, xs: lad.filter(x => x.l.dom === D.k) }));
    const recs = `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr));gap:8px">${byDom.map(g => `<div style="min-width:0"><div class="t3" style="font:600 10.5px var(--fd);letter-spacing:.1em;margin-bottom:2px">${g.D.en}</div>${g.xs.map(x => { const n = x.l.t.length, got = x.i + 1; return `<div style="padding:5px 0;border-bottom:1px solid var(--line)"><div style="display:flex;justify-content:space-between;gap:6px"><span style="min-width:0;overflow-wrap:anywhere">${esc(x.l.ko)}</span><span class="num ${got ? 'gold' : 't3'}" style="flex:none">${got}/${n}</span></div>
      <div class="t3 num" style="font-size:10.5px">지금 ${esc(x.l.fmt(x.v))}${x.next != null ? ` · 다음 ${esc(x.l.fmt(x.next))}${x.xp ? ` (+${x.xp} XP)` : ''}` : ' · 모두 달성'}</div>${x.next != null ? pctBar(x.next > 0 ? x.v / x.next : 0, 'var(--acc)') : ''}</div>`; }).join('')}</div>`).filter((h, i) => byDom[i].xs.length).join('') || '<div class="t3">아직 시작한 기록이 없습니다.</div>'}</div><div style="margin-top:8px"><button class="btn sm ghost" data-act="set" data-k="gx.all" data-v="${all ? 'false' : 'true'}">${all ? '진행 중인 기록만 보기' : `모든 기록 보기 (${w.lad.filter(x => x.l.dom !== 'inv').length}종)`}</button></div>`;
    const how = `<div class="t2" style="line-height:1.6;font-size:11.5px">
      <div>• <b>성과 기록</b>은 게임에 남은 결과(살아남은 기간 · 이익 · 점포 · 특허 · 졸업생 · 관계 · 소장품)를 매달 읽습니다. 단계마다 <b>처음 넘을 때 한 번</b>만 경험치를 줍니다.</div>
      <div>• 해마다 흑자 유지 · 관계 유지 같은 <b>지속 성과</b>도 경험치를 주지만 분야마다 한 해 60까지입니다.</div>
      <div>• 사는 것 · 누르는 것 · 시간만 보내는 것으로는 쌓이지 않습니다. 수집품은 석 달 넘게 지닌 것만 셉니다.</div>
      <div>• 투자 숙련도는 기존 투자 경험치(결산 · 실현 이익 · 리서치 · 예측 · 복기)에서 오고, 현금만 쥐고 있을 때 나오는 결산 경험치는 투자 숙련도로 치지 않습니다.</div>
      <div>• 실패해도 경험치를 빼앗지 않습니다. 대신 사업을 잃은 뒤 다시 흑자를 만들면 「다시 일어선 사람」 기록이 있습니다.</div></div>`;
    const tl = `<div style="display:flex;gap:6px;flex-wrap:wrap">${T.list.map(t => `<button class="btn sm ${T.cur.id === t.id ? 'gold-on' : ''}" data-act="gxPick" data-id="${esc(t.id)}" title="${esc(t.src + ' · ' + t.d)}">${esc(t.ko)}</button>`).join('') || '<span class="t3">아직 얻은 칭호가 없습니다.</span>'}${S.P.gx && S.P.gx.pick ? `<button class="btn sm ghost" data-act="gxPick" data-id="">자동으로 고르기</button>` : ''}</div><div class="t3" style="font-size:10.5px;margin-top:6px">누르면 대표 칭호로 씁니다. 자동이면 가장 높은 분야와 그다음 분야를 섞어 정합니다.</div>`;
    const log = w.log.length ? w.log.map(e => `<div style="display:flex;gap:8px;justify-content:space-between;padding:4px 0;border-bottom:1px solid var(--line);font-size:11.5px"><span style="flex:1;min-width:0;overflow-wrap:anywhere;line-height:1.4">${esc(e.m)}</span><span class="num t3" style="flex:none;text-align:right">${e.n ? '+' + e.n + '<br>' : ''}${MM.dateOf(e.d).slice(2)}</span></div>`).join('') : '<div class="t3">아직 없습니다.</div>';
    return `<div class="grid">${top}${panel('분야별 숙련도', doms, { cls: 'c12' })}<div class="c8" style="min-width:0">${panel('성과 기록', recs)}</div><div class="c4" style="display:flex;flex-direction:column;gap:8px;min-width:0">${panel('칭호', tl)}${panel('최근 성장', log)}${panel('경험치를 얻는 방법', how)}</div></div>`;
  }

  function goals(w) {
    const g = w.goals, rec = g.rec.length ? g.rec.map(r => `<div style="padding:9px 11px;border:1px solid var(--line2);border-radius:3px;background:var(--p2);min-width:0"><div class="t3" style="font-size:10.5px">${esc(r.why)}</div><b style="font-weight:700">${esc(r.ko)}</b><div class="t2" style="font-size:11.5px;line-height:1.45;overflow-wrap:anywhere">${esc(r.d)}</div>${pctBar(r.p)}<div style="margin-top:4px">${go(r.nav, NAVK[r.nav] || '바로 가기')}</div></div>`).join('') : '<div class="t3">추천할 목표가 없습니다.</div>';
    const stages = g.stages.map((s, i) => `<div style="display:flex;gap:8px;padding:6px 0;border-bottom:1px solid var(--line);align-items:flex-start${g.cur === s ? ';background:rgba(242,184,75,.05)' : ''}"><span class="${s.done ? 'gold' : g.cur === s ? 'acc' : 't3'}" style="flex:none">${s.done ? ic('check') : g.cur === s ? ic('circle-dot') : ic('circle')}</span><div style="flex:1;min-width:0"><div><b style="font-weight:600">${i + 1}. ${esc(s.ko)}</b> <span class="t3" style="font-size:11px">${esc(s.d)}</span></div><div class="t3 num" style="font-size:10.5px;overflow-wrap:anywhere">${s.done ? '달성' : esc(s.cur)}${!s.done ? ' · ' + esc(s.how) : ''}</div>${!s.done ? pctBar(s.p, 'var(--acc)') : ''}</div></div>`).join('');
    const beyond = `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,220px),1fr));gap:6px">${g.beyond.map(b => `<div style="padding:8px 10px;border:1px solid ${b.done ? 'rgba(242,184,75,.45)' : 'var(--line)'};background:var(--p2);border-radius:3px;min-width:0;${b.na ? 'opacity:.6' : ''}"><div style="display:flex;justify-content:space-between;gap:6px"><b style="font-weight:600" class="${b.done ? 'gold' : ''}">${b.done ? ic('medal') : ''} ${esc(b.ko)}</b>${b.na ? '<span class="chip">개발 예정</span>' : `<span class="t3" style="font:600 10px var(--fd)">${MM.GX_DOMS.find(d => d.k === b.dom).en}</span>`}</div><div class="t2" style="font-size:11px;line-height:1.45">${esc(b.d)}</div>${b.na ? '' : `${pctBar(b.p)}<div class="t3 num" style="font-size:10.5px">${esc(b.cur)}</div>`}</div>`).join('')}</div>`;
    return `<div class="grid">${panel('지금 해 볼 만한 것', `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,230px),1fr));gap:8px">${rec}</div><div class="t3" style="font-size:10.5px;margin-top:8px">추천일 뿐입니다 — 어떤 삶을 살지는 직접 고릅니다. 목표를 이뤄도 다른 길이 닫히지 않습니다.</div>`, { cls: 'c12' })}
      <div class="c6" style="min-width:0">${panel('성장 단계', stages)}</div><div class="c6" style="min-width:0">${panel('돈 말고 남길 것', beyond + `<div class="t3" style="font-size:10.5px;margin-top:6px">${g.rich ? '이미 큰 부를 이뤘습니다. 이제는 무엇을 남기는지가 칭호와 숙련도를 가릅니다.' : '큰 부를 이룬 뒤의 목표입니다. 지금 시작해도 됩니다.'}</div>`)}</div></div>`;
  }

  function locks(w) {
    const L = w.locks; if (!L.length) return `<div class="grid">${panel('잠긴 콘텐츠', '<div class="empty">지금 조건을 기다리는 콘텐츠가 없습니다.</div>', { cls: 'c12' })}</div>`;
    const row = x => `<div style="padding:10px 12px;border:1px solid var(--line);border-radius:3px;background:var(--p2);min-width:0">
      <div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline;flex-wrap:wrap"><b style="font-weight:700;overflow-wrap:anywhere">${ic('lock')} ${esc(x.ko)}</b><span class="t3" style="font-size:10.5px">${esc(x.area)} · ${Math.round(x.p * 100)}%</span></div>${pctBar(x.p, 'var(--acc)')}
      ${x.L.length ? x.L.map(c => `<div class="kv" style="font-size:11.5px"><span style="min-width:0">${c.ok ? `<span class="gold">${ic('check')}</span>` : `<span class="t3">${ic('circle')}</span>`} ${esc(c.ko)}</span><span class="num ${c.ok ? 'gold' : ''}" style="flex:none">${esc(c.txt)}${c.wait ? ` <span class="warn">· ${c.wait}개월 남음</span>` : ''}</span></div>`).join('') : `<div class="t2" style="font-size:11.5px">${esc(x.todo)}</div>`}
      ${x.wait ? `<div class="t2" style="font-size:11px;margin-top:4px;line-height:1.45">${ic('hourglass')} 기다려야 열립니다 — 최소 ${x.wait}개월. ${esc(x.todo)}</div>` : x.L.length ? `<div class="t2" style="font-size:11px;margin-top:4px;line-height:1.45">할 일: ${esc(x.todo)}</div>` : ''}
      <div class="t3" style="font-size:11px;margin-top:4px;line-height:1.45">열리면: ${esc(x.after)}</div><div style="margin-top:6px">${go(x.nav, NAVK[x.nav] || '바로 가기')}</div></div>`;
    return `<div class="grid">${panel('잠긴 콘텐츠 · 기다리는 해금', `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr));gap:8px">${L.map(row).join('')}</div><div class="t3" style="font-size:10.5px;margin-top:8px">조건은 게임이 실제로 확인하는 값입니다. 기간 조건(설립 24개월 · 운영 12개월 등)은 시간이 지나야 채워집니다 — 그동안 할 수 있는 일을 함께 적었습니다.</div>`, { cls: 'c12' })}</div>`;
  }

  const career0 = V.career.render;
  V.career.render = function () {
    if (!MM.gxView) return career0.call(this);
    const v = S.v.gx || (S.v.gx = { tab: 'grow' }), w = MM.gxView(S.G), nL = w.locks.length;
    const tabs = `<section class="pn c12" style="margin-bottom:8px"><div class="tabs">${[['grow', '성장 · 칭호'], ['goal', '목표'], ['lock', `잠긴 콘텐츠${nL ? ` <span class="chip">${nL}</span>` : ''}`], ['inv', '투자 능력치']].map(([k, l]) => `<button class="${v.tab === k ? 'on' : ''}" data-act="set" data-k="gx.tab" data-v="${k}">${l}</button>`).join('')}</div></section>`;
    const body = v.tab === 'goal' ? goals(w) : v.tab === 'lock' ? locks(w) : v.tab === 'inv' ? career0.call(this) : grow(w);
    return tabs + body;
  };
  UI.act.gxPick = e => { const r = MM.gxPick(S.G, e.dataset.id || null); UI.toast(r.msg, r.ok ? 'gold' : 'warn'); if (r.ok) { UI.save(); UI.header(); UI.render(); } };

  /* 상단 막대: 「LV.n 투자 커리어 단계」 → 「LV.n 대표 칭호」 */
  const header0 = UI.header;
  UI.header = function () { header0.apply(this, arguments); try { if (!S.G || !MM.gxTitles) return; const el = document.querySelector('#top .xpbar .row span'); if (el) el.textContent = `LV.${S.P.lv} ${MM.gxTitles(S.G).cur.ko}`; } catch (e) {} };
})();
