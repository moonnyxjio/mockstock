/* MARKET MASTERS — 화면: 개인 과외 (js/solo.js). 점포 카드 자리에 과외 전용 화면을 그린다.
   학생 명단 · 새 문의 · 사장 시간표 · 수강료와 운영 정책 · 강사 · 월간 보고서. 회계(손익 · 평가 · 법인 · 매각)는 점포 장부 버튼을 그대로 쓴다. */
(function () {
  const MM = window.MM, UI = MM.UI, S = UI.S, F = UI.F, ic = UI.ic, esc = UI.esc, stat = UI.stat, KO = 'ko-KR';
  const pr = v => { const a = Math.abs(v), s = v < 0 ? '-' : ''; return a >= 1e8 ? s + (+(a / 1e8).toFixed(1)).toLocaleString(KO) + '억' : s + Math.round(a / 1e4).toLocaleString(KO) + '만'; };
  const sg = v => `<span class="${F.cls(v)}">${v > 0 ? '+' : ''}${pr(v)}원</span>`, pc = v => Math.round(v * 100);
  const done = r => { if (r && r.ok === false) { UI.toast(r.msg, 'bad'); return false; } if (r && r.msg) UI.toast(r.msg, 'ok'); UI.save(); UI.render(); return true; };
  const bar = (v, c) => `<span class="sb-bar"><i style="width:${Math.max(0, Math.min(100, pc(v)))}%;background:${c || 'var(--acc)'}"></i></span>`;
  const seg = (id, k, list, cur) => `<span class="seg">${list.map((l, i) => `<button data-act="tuSet" data-id="${id}" data-k="${k}" data-v="${i}" class="${cur === i ? 'on' : ''}">${l}</button>`).join('')}</span>`;
  const segS = (id, k, list, cur) => `<span class="seg">${list.map(([v, l]) => `<button data-act="tuSet" data-id="${id}" data-k="${k}" data-v="${v}" class="${cur === v ? 'on' : ''}">${l}</button>`).join('')}</span>`;
  const tab = (id, k, l, cur) => `<button class="btn sm ${cur === k ? 'pri' : ''}" data-act="tuTab" data-id="${id}" data-k="${k}">${l}</button>`;
  const tch = (tu, s) => (s.tch ? (tu.ins.find(i => i.id === s.tch) || {}).nm || '–' : s.tch === 0 ? '나' : '미배정');
  const sub = s => `${esc(s.gr)} ${esc(s.sub)}`;

  function students(b) { const tu = b.tu, G = S.G; if (!tu.st.length) return '<div class="t3" style="padding:10px 0">아직 학생이 없습니다 — 「새 문의」에서 받아 보세요.</div>';
    const opt = s => ['one', 'grp', 'onl'].map(m => `<option value="${m}" ${s.mode === m ? 'selected' : ''}>${MM.TU_MODE[m].ko}</option>`).join('');
    const tOpt = s => [`<option value="0" ${s.tch === 0 ? 'selected' : ''}>나</option>`].concat(tu.ins.map(i => `<option value="${i.id}" ${s.tch === i.id ? 'selected' : ''}>${esc(i.nm)}</option>`)).join('');
    return `<div style="overflow-x:auto"><table class="tb" style="min-width:640px"><thead><tr><th>학생</th><th>점수 → 목표</th><th class="n">동기</th><th class="n">만족</th><th>방식</th><th>담당</th><th class="n">수강료</th><th class="n">기간</th><th></th></tr></thead><tbody>${tu.st.map(s => `<tr>
      <td><b>${esc(s.nm)}</b> <small class="t3">${sub(s)}${s.ref ? ' · 소개' : ''}${s.tm >= 12 ? ' · 주3회' : ''}</small></td>
      <td>${bar(s.sc / 100, s.sc >= s.tg ? 'var(--em)' : 'var(--gold)')} <span class="num">${Math.round(s.sc)}</span> → ${s.tg}${s.fl >= 2 ? ' <span class="chip up">정체</span>' : ''}${s.hit ? ' <span class="chip">달성</span>' : ''}</td>
      <td class="n">${pc(s.mot)}</td><td class="n ${s.sat < 0.4 ? 'up' : s.sat > 0.7 ? 'em' : ''}">${pc(s.sat)}</td>
      <td><select class="in" style="padding:2px 4px;font-size:11px" data-chg="tuMode" data-id="${b.id}" data-s="${s.id}">${opt(s)}</select></td>
      <td>${tu.ins.length ? `<select class="in" style="padding:2px 4px;font-size:11px" data-chg="tuTch" data-id="${b.id}" data-s="${s.id}">${tOpt(s)}</select>` : '나'}</td>
      <td class="n">${pr(s.fee)}${s.fee > s.bud ? ' <small class="up">예산 초과</small>' : ''}</td><td class="n">${s.m}/${s.dur}개월</td>
      <td><button class="btn sm" data-act="tuDrop" data-id="${b.id}" data-s="${s.id}" title="수업 정리">${ic('x')}</button></td></tr>`).join('')}</tbody></table></div>`; }

  function offers(b) { const tu = b.tu, G = S.G, row = (s, w) => { const fee = MM.tuFee(G, b, s), fit = s.bud >= fee * 0.9;
      return `<div class="sb-type" style="padding:8px 10px"><div class="kv"><span><b>${esc(s.nm)}</b> <small class="t3">${sub(s)}${s.ref ? ` · ${esc(s.ref)} 소개` : ''}</small></span><span>${w ? '<span class="chip gold">대기</span>' : ''}</span></div>
        <div class="t3" style="font-size:11px;line-height:1.55">지금 ${s.sc}점 → 목표 ${s.tg}점 · 동기 ${pc(s.mot)} · 관리 난도 ${pc(s.dif)} · 주 ${s.tm >= 12 ? 3 : s.tm <= 6 ? 1.5 : 2}회 가능 · ${s.dur}개월 예정<br>예산 월 <b class="${fit ? '' : 'up'}">${pr(s.bud)}원</b> · 우리 수강료 ${pr(fee)}원 (${MM.TU_MODE[s.mode].ko})</div>
        <div class="sb-act" style="margin-top:4px"><button class="btn sm pri" data-act="tuOff" data-id="${b.id}" data-s="${s.id}" data-a="ok" ${fit ? '' : 'disabled'}>받기</button>${!fit ? `<button class="btn sm" data-act="tuOff" data-id="${b.id}" data-s="${s.id}" data-a="disc">${pr(s.bud)}원에 할인해 받기</button>` : ''}${w ? '' : `<button class="btn sm" data-act="tuOff" data-id="${b.id}" data-s="${s.id}" data-a="wait">대기자로</button>`}<button class="btn sm" data-act="tuOff" data-id="${b.id}" data-s="${s.id}" data-a="no">거절</button></div></div>`; };
    const free = MM.tuFree(b);
    return `<div class="t3" style="font-size:11px;margin-bottom:6px">빈자리 <b>${free}</b> · 문의는 평판 · 마케팅 · 소개 · 시험 시즌에 늘고 수강료가 높을수록 줄어듭니다. 자동 수락을 켜 두면 예산 · 난도가 맞는 문의는 알아서 받습니다.</div>
      <div class="sb-types">${tu.off.map(s => row(s, 0)).join('') || '<div class="t3">새 문의가 없습니다</div>'}</div>${tu.wl.length ? `<div style="margin-top:10px"><b>대기자 ${tu.wl.length}명</b> <span class="t3" style="font-size:11px">자리가 나면 차례로 등록합니다. 대기자가 쌓이면 수강료를 올려도 빈자리가 금방 찹니다</span></div><div class="sb-types">${tu.wl.map(s => row(s, 1)).join('')}</div>` : ''}`; }

  function timetable(b) { const h = MM.tuHours(b), L = MM.sbLabor(S.G), cap = 100 * L.cap, rows = [['맡은 수업', h.teach], ['수업 준비', h.prep], ['강사 관리 · 교육', h.mgmt], ['교재 제작', h.mat], ['시험 특강', h.sp], ['이동', h.trav || 0], ['강의 촬영 · 업데이트', h.lec || 0]];
    return `<div class="kv"><span>이 과외에 쓰는 내 시간</span><b>${Math.round(h.tot)}시간 / 월</b></div>${rows.filter(r => r[1] > 0).map(([k, v]) => `<div class="kv"><span>${k}</span><span>${bar(v / Math.max(cap, h.tot), 'var(--acc)')} ${Math.round(v)}h</span></div>`).join('')}
      <div class="kv" style="margin-top:6px"><span>지금 구간 · 피로</span><span>${MM.sbFatigueBand(L.r).ko} · 피로 ${pc(MM.sbFatigue(S.G))}</span></div>
      <div class="kv"><span>전체 사업 업무량 (모든 1인 사업 합)</span><span class="${L.r > 1.35 ? 'up' : ''}">${bar(Math.min(1, L.r / 2), L.r > 1.35 ? 'var(--up)' : 'var(--em)')} ${pc(L.r)}%</span></div>
      <div class="t3" style="font-size:10.5px;line-height:1.5;margin-top:4px">100% = 한 달 ${Math.round(cap)}시간. 70% 이하면 실력이 늘고, 100%를 넘으면 피로가 쌓이고, 135%를 넘기면 수업을 미루고 환불하며, 170%를 넘기면 해지가 나옵니다. 과로를 감수하고 더 벌 수도 있지만 피로는 쉬어야 풀립니다. 그룹 · 고액 수업 · 교재 판매 · 온라인 강의 · 강사로 시간당 수입을 올릴 수 있습니다.</div>`; }

  function policy(b) { const tu = b.tu, id = b.id, G = S.G, need = [0, 0, 0, 35, 60], ml = MM.tuMatLv(tu);
    return `<div class="sb-ctl"><div><label>수업 장소</label>${segS(id, 'place', Object.keys(MM.TU_PLACE).map(k => [k, MM.TU_PLACE[k].ko]), tu.place || 'visit')}<div class="t3" style="font-size:10px">${MM.TU_PLACE[tu.place || 'visit'].d}</div></div><div><label>수강료 단계 (1:1 한 달 · 새 학생부터, 기존 학생은 재등록 때)</label>${seg(id, 'px', MM.TU_PX.map((p, i) => `${p.ko} ${pr(p.f * MM.sbState(G).cpi)}`), tu.px)}<div class="t3" style="font-size:10px">${MM.TU_PX[tu.px].d}${tu.px < 4 && need[tu.px + 1] ? ` · 다음 단계는 평판 ${need[tu.px + 1]} 필요` : ''}</div></div>
      <div><label>내가 직접 맡는 정원</label>${segS(id, 'cap', [[2, '2'], [4, '4'], [6, '6'], [8, '8'], [10, '10'], [12, '12'], [16, '16']], tu.cap)}</div>
      <div><label>새 학생 기본 수업 방식</label>${segS(id, 'mode', [['one', '1:1'], ['grp', '그룹 (55%)'], ['onl', '온라인 (72%)']], tu.mode)}</div>
      <div><label>문의 처리</label>${seg(id, 'aa', MM.TU_AA, tu.aa)}</div>
      <div><label>시험 기간</label>${seg(id, 'ex', MM.TU_EX, tu.ex)}</div>
      <div><label>자체 교재 만들기 (월 시간)</label>${seg(id, 'mk', ['안 함', '10시간', '20시간'], tu.mk)}<div class="t3" style="font-size:10px">교재 ${ml}단계 · ${Math.round(tu.mp)}시간 쌓임${ml < 3 ? ` · 다음 ${MM.TU_MAT[ml + 1]}시간` : ' · 완성'}</div></div>
      <div><label>장기 커리큘럼 (재등록↑ · 교재 1단계부터)</label>${seg(id, 'lc', ['안 함', '운영'], tu.lc)}</div>
      <div><label>교재 판매 (교재 1단계부터 · 수업 시간 없이 팔림)</label>${seg(id, 'ms', ['안 함', '판매'], tu.ms || 0)}${tu.side && tu.side.wb ? ` <span class="t3" style="font-size:11px">지난달 ${pr(tu.side.wb)}원</span>` : ''}</div>
      <div><label>온라인 강의</label>${!tu.lec ? `<button class="btn sm" data-act="tuSet" data-id="${id}" data-k="lec" data-v="1" ${MM.tuMatLv(tu) >= 1 ? '' : 'disabled'} title="교재 1단계부터 · 월 15시간 × 4달">강의 찍기 (60시간)</button>` : tu.lec.live ? `<span class="t3" style="font-size:11px">「${esc(tu.lec.nm)}」 누적 ${tu.lec.n || 0}명 · 지난달 ${tu.lec.last || 0}명 · 노출 ${pc(tu.lec.fresh)}%</span> <button class="btn sm" data-act="tuSet" data-id="${id}" data-k="lec" data-v="1">업데이트 (6시간)</button>` : `<span class="t3" style="font-size:11px">촬영 중 ${Math.round(tu.lec.h)}/${tu.lec.need}시간</span>`}</div>
      <div><label>마케팅</label>${MM.SB_MKT.map((l, i) => `<button class="btn sm ${b.mkt === i ? 'pri' : ''}" data-act="sbSet" data-id="${id}" data-k="mkt" data-v="${i}">${l}</button>`).join('')}</div></div>`; }

  function teachers(b) { const tu = b.tu, G = S.G, c = MM.sbState(G).cpi;
    const mine = i => tu.st.filter(s => s.tch === i.id).length;
    return `<div class="t3" style="font-size:11px;line-height:1.55;margin-bottom:6px">강사는 기본급 + 맡은 학생 수강료의 50%를 받습니다. 학생이 없어도 기본급은 나갑니다 — 문의 · 대기자가 쌓였을 때 쓰세요. 교육을 하면 실력이 오르고(내 시간 · 교육비), 실력 좋은 강사는 독립해 학생을 데려갈 수 있습니다.</div>
      ${tu.ins.length ? `<div style="overflow-x:auto"><table class="tb" style="min-width:420px"><thead><tr><th>강사</th><th class="n">실력</th><th class="n">학생</th><th class="n">기본급</th><th class="n">근무</th><th></th></tr></thead><tbody>${tu.ins.map(i => `<tr><td><b>${esc(i.nm)}</b></td><td class="n">${pc(i.sk)}</td><td class="n">${mine(i)}/${i.cap}</td><td class="n">${pr(i.base * c)}</td><td class="n">${i.m}개월</td><td><button class="btn sm" data-act="tuFire" data-id="${b.id}" data-i="${i.id}">내보내기</button></td></tr>`).join('')}</tbody></table></div>` : ''}
      <div class="sb-ctl"><div><label>강사 교육</label>${seg(b.id, 'trn', ['안 함', '기본 (월 10만·2h/명)', '집중 (월 20만·4h/명)'], tu.trn)}</div></div>
      <div style="margin-top:6px"><b style="font-size:12px">이번 분기 지원자</b></div><div class="sb-types">${tu.cand.map(i => `<div class="sb-type" style="padding:8px 10px"><div class="kv"><span><b>${esc(i.nm)}</b></span><span>실력 ${pc(i.sk)}</span></div><div class="t3" style="font-size:11px">기본급 월 ${pr(i.base * c)}원 + 수수료 50% · 최대 학생 ${i.cap}명</div><button class="btn sm pri" data-act="tuHire" data-id="${b.id}" data-c="${i.id}" style="margin-top:4px">고용</button></div>`).join('') || '<div class="t3">지원자가 없습니다 — 다음 분기에 다시 옵니다</div>'}</div>`; }

  function report(b) { const tu = b.tu, rp = tu.rp, h = b.hist[b.hist.length - 1], m = MM.tuMoney(S.G, b);
    const nx = `<div class="kv"><span>다음 달 예상 수입</span><span>${pr(m.rev)}원${m.spRev ? ` (특강 ${pr(m.spRev)} 포함)` : ''}${m.wb ? ` · 교재 ${pr(m.wb)}` : ''}${m.lec ? ` · 강의 ${pr(m.lec)}` : ''}${m.lost ? ` · 환불 예상 −${pr(m.lost)}` : ''}</span></div><div class="kv"><span>다음 달 고정비</span><span>강사 기본급 ${pr(m.base)} · 수수료 ${pr(m.com)} · 교실·도구 ${pr(m.room)} · 교육비 ${pr(m.trn)} · 기타 ${pr(m.rent)}</span></div>`;
    if (!rp) return nx + '<div class="t3" style="margin-top:6px">첫 달 결산 뒤에 보고서가 나옵니다.</div>';
    return `<div class="stats">${stat('지난달 손익', h ? sg(h.net) : '–', h ? `매출 ${pr(h.rev)}원` : '')}${stat('학생', `${tu.st.length}명`, `새로 ${rp.inS} · 떠남 ${rp.outS} · 재등록 ${rp.ren}`)}${stat('평균 성적 상승', `${rp.gain > 0 ? '+' : ''}${rp.gain}점`, '학생 한 명 · 한 달')}${stat('내 시간', `${rp.h}h`, `업무량 ${rp.load}%`)}</div>${nx}
      <div style="margin-top:8px;max-height:220px;overflow:auto">${tu.log.slice().reverse().slice(0, 14).map(e => `<div class="t3" style="font-size:11px;line-height:1.5;padding:2px 0;border-bottom:1px solid var(--line)"><span class="${e.t === 'bad' ? 'up' : e.t === 'ok' ? 'em' : ''}">${MM.dateOf(e.d).slice(0, 7)}</span> ${esc(e.m)}</div>`).join('') || '<div class="t3">기록 없음</div>'}</div>`; }

  UI.tuCard = function (x) { const b = x.b, tu = b.tu, id = b.id, St = MM.tuStage(b), cur = (S.v.tu || {})[id] || 'st', L = MM.sbLabor(S.G), h = x.last;
    if (!x.run) return null;
    const avg = tu.st.length ? tu.st.reduce((a, s) => a + s.sat, 0) / tu.st.length : 0;
    const body = cur === 'off' ? offers(b) : cur === 'tt' ? timetable(b) : cur === 'pol' ? policy(b) : cur === 'ins' ? teachers(b) : cur === 'rp' ? report(b) : students(b);
    return `<section class="pn sb-card"><div class="sb-hd">${UI.mark(b.name, 34)}<div><b>${esc(b.name)}</b><small>개인 과외 · ${MM.dateOf(b.d).slice(0, 7)} 시작 · 수강료 ${MM.TU_PX[tu.px].ko}</small></div><div class="sb-n"><span><b class="num">${tu.st.length}</b> 학생</span><span><b class="num">${tu.ins.length}</b> 강사</span>${tu.wl.length ? `<span><b class="num gold">${tu.wl.length}</b> 대기</span>` : ''}</div></div>
      <div class="sb-rgl">${MM.TU_STAGES.map((s, i) => `<span class="chip ${i === St.i ? 'gold' : i < St.i ? '' : 't3'}" style="${i > St.i ? 'opacity:.45' : ''}">${s}</span>`).join(' ')}</div>
      ${L.r > 1.35 ? `<div class="sb-warn">업무량 ${pc(L.r)}% — 수업을 미루고 환불하는 중입니다. 정원을 줄이거나 그룹 · 강사로 나누세요</div>` : ''}${tu.bo ? '<div class="sb-warn">탈진 — 이번 달 사장 수업을 쉽니다</div>' : ''}${tu.rival ? `<div class="sb-warn">경쟁 과외의 공세 — ${tu.rival}개월 남음, 문의 감소</div>` : ''}
      <div class="stats">${stat('지난달 손익', h ? sg(h.net) : '–', h ? `매출 ${pr(h.rev)}원` : '첫 정산 전')}${stat('최근 12개월', sg(x.net12), `매출 ${pr(x.rev12)}원`)}${stat('평판', `${pc(tu.rep)}`, `학생 만족 평균 ${pc(avg)}`)}${stat('내 시간', `${Math.round(MM.tuHours(b).tot)}h`, `전체 업무량 ${pc(L.r)}%`)}${stat('평가액', pr(x.value) + '원', '처분가 + 이익 × 배수')}</div>
      <div class="sb-act" style="margin:8px 0">${tab(id, 'st', `학생 ${tu.st.length}`, cur)}${tab(id, 'off', `새 문의 ${tu.off.length}${tu.wl.length ? ` · 대기 ${tu.wl.length}` : ''}`, cur)}${tab(id, 'tt', '시간표', cur)}${tab(id, 'pol', '수강료 · 운영', cur)}${tab(id, 'ins', `강사 ${tu.ins.length}`, cur)}${tab(id, 'rp', '월간 보고서', cur)}</div>
      <div>${body}</div>
      <div class="sb-act">${tu.st.length && !tu.sp ? `<button class="btn sm" data-act="tuSet" data-id="${id}" data-k="sp" data-v="1" title="다음 달 수강료 35% 추가 · 내 시간 증가 · 성적 효과">다음 달 특강 열기</button>` : tu.sp ? `<button class="btn sm" data-act="tuSet" data-id="${id}" data-k="sp" data-v="0">특강 취소</button>` : ''}${b.corp ? `<button class="btn sm" data-act="sbStakeAsk" data-id="${id}">투자 유치</button><button class="btn sm" data-act="sbBuyAsk" data-id="${id}">지분 되사기</button><button class="btn sm ${MM.sbIpoCheck(S.G, b).ok ? 'pri' : ''}" data-act="sbIpoAsk" data-id="${id}">상장 준비</button>` : `<button class="btn sm ${x.inc.ok ? 'pri' : ''}" data-act="sbIncAsk" data-id="${id}" ${x.inc.ok ? '' : 'disabled'} title="${x.inc.ok ? '' : '조건: ' + esc(x.inc.why)}">교육 법인 전환</button>`}<button class="btn sm" data-act="sbValAsk" data-id="${id}">평가 내역</button><button class="btn sm" data-act="sbSellAsk" data-id="${id}" style="margin-left:auto">과외 넘기기</button></div>
      <div class="t3" style="font-size:10.5px;line-height:1.5;margin-top:6px"><b class="up">위험</b> 성적이 안 오르면 소개가 끊기고, 혼자 너무 많이 맡으면 탈진하며, 강사를 너무 많이 쓰면 기본급이 이익을 먹습니다.</div></section>`; };

  Object.assign(UI.act, {
    tuTab: e => { (S.v.tu = S.v.tu || {})[+e.dataset.id] = e.dataset.k; UI.render(); },
    tuSet: e => { const o = {}, v = e.dataset.v; o[e.dataset.k] = /^-?\d+$/.test(v) ? +v : v; done(MM.tuSet(S.G, +e.dataset.id, o)); },
    tuOff: e => done(MM.tuOffer(S.G, +e.dataset.id, +e.dataset.s, e.dataset.a)),
    tuDrop: e => UI.confirm('수업 정리', '이 학생의 수업을 끝냅니다. 남은 기간 수강료는 받지 않습니다.', '정리', () => done(MM.tuStu(S.G, +e.dataset.id, +e.dataset.s, 'drop'))),
    tuHire: e => done(MM.tuHire(S.G, +e.dataset.id, +e.dataset.c)),
    tuFire: e => UI.confirm('강사 내보내기', '맡던 학생은 나나 다른 강사에게 옮기고, 자리가 없으면 그만둡니다.', '내보내기', () => done(MM.tuFire(S.G, +e.dataset.id, +e.dataset.i)))
  });
  document.addEventListener('change', ev => { const el = ev.target.closest('[data-chg]'); if (!el) return; const k = el.dataset.chg;
    if (k === 'tuMode') done(MM.tuStu(S.G, +el.dataset.id, +el.dataset.s, 'mode', el.value)); else if (k === 'tuTch') done(MM.tuStu(S.G, +el.dataset.id, +el.dataset.s, 'tch', el.value)); });
})();
