/* MARKET MASTERS — 화면 M: 주주총회 · 이사회 · 경영 계약 */
(function () {
  const MM = window.MM, UI = MM.UI, S = UI.S, F = UI.F, ic = UI.ic, esc = UI.esc, KO = 'ko-KR';
  const pr = v => { const a = Math.abs(v), s = v < 0 ? '-' : ''; return a >= 1e12 ? s + +(a / 1e12).toFixed(2) + '조' : a >= 1e8 ? s + (+(a / 1e8).toFixed(a >= 1e10 ? 0 : 1)).toLocaleString(KO) + '억' : s + Math.round(a / 1e4).toLocaleString(KO) + '만'; };
  const p1 = v => (v * 100).toFixed(1) + '%', sp = v => (v >= 0 ? '+' : '') + (v * 100).toFixed(0) + '%', kv = (a, b, c) => `<div class="kv"><span>${a}</span><span class="${c || ''}">${b}</span></div>`;
  const done = r => { if (r && r.ok === false) { UI.toast(r.msg, 'bad'); return false; } if (r && r.msg) UI.toast(r.msg, 'ok'); UI.save(); UI.render(); return true; };
  UI.govModal = function (id) { const G = S.G, v = MM.govView(G, id); if (!v) return UI.closeModal(); const c = v.c; UI._gvId = id;
    if (v.ctr) { const t = v.ctr; return UI.modal(`<h3>${esc(c.name)} — 경영 계약</h3><div class="b gv">
      <p class="gv-p">지분은 없고 대표이사 자리만 맡고 있습니다. 대주주는 <b>${esc(t.name)}</b>입니다.</p>
      ${kv('계약 만료', `${MM.dateOf(t.until)} (${v.left}거래일 남음)`)}${kv('연 보수', pr(t.pay) + '원 · 달마다 회사 현금에서 받는다')}${kv('지금까지 받은 보수', pr(t.got || 0) + '원')}${kv('만료 때 성과급 (지금 기준)', pr(v.bonus) + '원', v.bonus > 0 ? 'gold' : '')}${kv('회사 상태', esc(v.h.ko || ''), v.h.k >= 4 ? 'warn' : '')}
      <div class="gv-n"><b>성과급</b> 계약 때보다 늘어난 시가총액(${pr(t.cap0)}원 → ${pr(v.cap)}원)의 3%. 회사 현금의 20%를 넘지 않고, 만료까지 채워야 받습니다.<br><b>할 수 있는 것</b> 가격 · 제품 개발 · 설비 · 마케팅 · 인사 · 차입<br><b>할 수 없는 것</b> 배당 · 증자 · 지분 거래 · 매각 · 계열사 자금<br><b>해임</b> 회사가 석 달 연속 위기 상태면 대주주가 대표를 바꿉니다.</div>
      </div><div class="f"><button class="btn" data-act="close">닫기</button><button class="btn" data-act="gvResignAsk">사임한다</button></div>`); }
    const s = v.s, q = v.q, out = s.all - s.mine, seat = Array.from({ length: s.all }, (_, i) => `<i class="${i < s.mine ? 'me' : ''}"></i>`).join('');
    UI.modal(`<h3>${esc(c.name)} — 주주총회 · 이사회</h3><div class="b gv">
      <div class="gv-h">주주총회 <small>해마다 대표이사 재신임 · 찬성 과반이 필요</small></div>
      ${v.lock ? '<div class="t3">보호예수 기간에는 주주총회가 열리지 않습니다.</div>' : `${kv('다음 주주총회', `${MM.dateOf(v.next)} (${v.left}거래일 뒤)`)}${kv('내 의결권', p1(s.f))}${kv('다른 주주의 만족도', Math.round(q.sat * 100) + ' / 100', q.sat < 0.4 ? 'warn' : '')}${kv('지금 표결하면 찬성', p1(v.sup), v.sup < 0.5 ? 'warn' : v.sup < 0.55 ? 'gold' : 'em')}
      <div class="gv-n">찬성 = 내 의결권 + 나머지 주주 × 만족도. 의결권이 50% 이상이면 언제나 통과합니다.<br>만족도는 보통 50에서 시작해 · 주가 1년 ${sp(q.ret)} (시장 ${sp(q.mkt)}) → ${sp(0.8 * (q.ret - q.mkt)).replace('%', '')} · ${q.ni > 0 ? '흑자 +8' : '적자 −15'} · ${q.div ? '배당 정책 +5' : '배당 정책 없음 0'}${q.h >= 3 ? ' · 재무 악화 −10' : ''}</div>`}
      ${v.hist.length ? `<table class="tb" style="margin-top:8px"><thead><tr><th>지난 총회</th><th class="n">내 의결권</th><th class="n">만족도</th><th class="n">찬성</th><th></th></tr></thead><tbody>${v.hist.slice(-5).reverse().map(h => `<tr><td>${MM.dateOf(h.d)}</td><td class="n num">${p1(h.f)}</td><td class="n num">${Math.round(h.sat * 100)}</td><td class="n num">${p1(h.sup)}</td><td>${h.ok ? '재신임' : '<span class="warn">부결</span>'}</td></tr>`).join('')}</tbody></table>` : ''}
      <div class="gv-h" style="margin-top:14px">이사회 <small>${s.all}석 중 내 쪽 ${s.mine}석 · 사외이사 ${out}석</small></div>
      <div class="gv-seat">${seat}</div>
      <div class="gv-n">${s.mine >= 4 ? '내 쪽 이사가 과반이라 안건이 그대로 통과합니다.' : `사외이사가 과반입니다. <b>최근 1년 순이익을 넘는 배당</b>과 <b>회사 현금의 10%를 넘는 계열사 대여</b>는 승인되지 않습니다.`}<br>의결권 50% 이상 5석 · 35% 이상 4석 · 20% 이상 3석 · 그 아래 2석. 가격 · 개발 · 설비 · 인사 같은 일상 경영은 승인이 필요 없습니다.</div>
      </div><div class="f"><button class="btn pri" data-act="close">닫기</button></div>`); };
  Object.assign(UI.act, {
    govOpen: e => UI.govModal(+e.dataset.id),
    gvResignAsk: () => { const id = UI._gvId; UI.confirm('경영 계약 사임', '<div style="line-height:1.65">지금 물러나면 <b class="up">성과급을 받지 못하고</b> 이 회사를 더 경영할 수 없습니다. 되돌릴 수 없습니다.</div>', '사임한다', () => done(MM.govResign(S.G, id))); },
    exSellAsk: e => { const id = UI._exId, i = +e.dataset.i, B = MM.exBids(S.G, id); if (B.no) return UI.toast(B.no, 'bad'); const b = B.bids[i], c = MM.exInfo(S.G, id).c, o = MM.govCtrOffer(S.G, id, i);
      UI.modal(`<h3>경영권 매각</h3><div class="b gv" style="line-height:1.65"><b>${esc(c.name)}</b>의 지분 <b>${p1(b.pct)}</b>와 경영권을 <b>${esc(b.name)}</b>에 넘기고 <b class="gold">${pr(b.net)}원</b>을 받습니다 (주당 ${F.won(b.px)}원, 거래 비용 2%).${b.keep > 0 ? `<br>인수자의 자금이 모자라 ${p1(b.keep / c.shares)}는 내 몫으로 남습니다 — 경영권 없는 단순 투자가 됩니다.` : ''}<br><b class="up">되돌릴 수 없습니다.</b> 회사는 새 주인 아래에서 계속 운영됩니다.
        <div class="gv-n" style="margin-top:10px">${o.ok ? `<b>경영 계약 제안</b> ${esc(o.by)}이(가) ${o.yrs}년 동안 대표로 남아 달라고 합니다 — 연 보수 ${pr(o.pay)}원, 만료 때 늘어난 시가총액의 3% 성과급. 지분은 없고 배당 · 증자 · 매각은 할 수 없습니다.` : `<b>경영 계약 없음</b> ${esc(o.why)}.`}</div></div>
        <div class="f"><button class="btn" data-act="close">취소</button>${o.ok ? `<button class="btn" data-act="exSellGo" data-i="${i}" data-stay="1">넘기고 ${o.yrs}년 경영 계약</button>` : ''}<button class="btn pri" data-act="exSellGo" data-i="${i}" data-stay="0">넘기고 물러난다</button></div>`); },
    exSellGo: e => { const id = UI._exId, i = +e.dataset.i, stay = e.dataset.stay === '1'; UI.closeModal(); done(MM.exSell(S.G, id, i, { stay })); }
  });
})();
