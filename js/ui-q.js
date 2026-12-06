/* MARKET MASTERS — LIVE MESSENGER (NPC EXPERIENCE 2.0의 화면 쪽)
   어느 화면에서든: 오른쪽 아래 메시지 단추(읽지 않음 표시) · 새 연락 미리보기 · 작은 대화창(모바일은 아래에서 올라오는 판)에서 바로 답장.
   시간 진행을 멈추지 않는다. MESSAGES 메뉴는 전체 기록을 보는 곳으로 남는다.
   「무슨 일?」: NPC 한마디가 어떤 사건에 대한 말인지, 그 사건이 쉬운 말로 무슨 뜻인지 함께 보여 준다 (창립자 피드백 2026-12-05). */
(function () {
  const MM = window.MM, UI = MM.UI, S = UI.S, esc = UI.esc;
  const V = () => S.v.mg || (S.v.mg = { open: false, tab: 'chat', iid: null, who: null, hist: null });

  /* ═════════ 1. 무슨 일? — 사건을 쉬운 말로 ═════════ 화면 도움말이다. NPC 대사(원고)는 고치지 않는다 */
  const pctIn = s => { const m = /(-?\d+(?:\.\d+)?)%/.exec(s || ''); return m ? m[1] + '%' : null; };
  const EXPLAIN = {
    'trade.slippage': l => `한 번에 아주 많이 사서, 주문이 체결되는 동안 가격이 ${pctIn(l) || '크게'} 올라갔다는 뜻입니다. 뒤로 갈수록 더 비싸게 샀으니 평균 매수 단가가 그만큼 비싸졌어요. 여러 날로 나눠 사면 줄어듭니다.`,
    'market.liquidity_shock': l => `한 번에 아주 많이 팔아서, 주문이 체결되는 동안 가격이 ${pctIn(l) || '크게'} 내려갔다는 뜻입니다. 뒤로 갈수록 더 싸게 팔렸으니 손에 쥔 돈이 그만큼 줄었어요. 나눠서 팔면 줄어듭니다.`,
    'macro.rate_change': l => /→/.test(l || '') && (() => { const m = /([\d.]+)%\s*→\s*([\d.]+)%/.exec(l); return m && +m[2] < +m[1]; })()
      ? '중앙은행이 정하는 기본 이자율(기준금리)이 내렸습니다. 돈 빌리기가 싸지면 주식·부동산으로 돈이 몰리기 쉽고, 예금·채권 이자는 줄어요. 환율과 원자재 값도 같이 흔들립니다.'
      : '중앙은행이 정하는 기본 이자율(기준금리)이 올랐습니다. 돈 빌리기가 비싸지면 주식·부동산 가격에 부담이 되고, 예금·채권 이자는 늘어요. 환율과 원자재 값도 같이 흔들립니다.',
    'market.crash': () => '시장 전체(종합지수)가 짧은 기간에 크게 떨어졌습니다. 내 종목이 멀쩡해도 같이 끌려 내려가기 쉬운 날이에요.',
    'market.rally': () => '시장 전체(종합지수)가 한 달 사이에 크게 올랐습니다. 이런 때는 비싸게 사는 실수도 늘어요.',
    'trade.loss': () => '주식을 팔아서 손실이 확정됐다는 뜻입니다. 들고 있을 때의 평가 손실과 달리 이제 되돌릴 수 없어요.',
    'trade.profit': () => '주식을 팔아서 이익이 확정됐다는 뜻입니다.',
    'information.due_diligence': () => '새 소문(제보)이 들어왔습니다. 공시로 확인되기 전 정보라 맞을 수도, 틀릴 수도 있어요. 소문만 믿고 사는 게 가장 흔한 실수입니다.',
    'wealth.milestone': () => '순자산이 새 구간에 올라섰거나, 라이벌과 순위가 바뀌었습니다.',
    'trade.concentration': () => '내 투자 계좌의 대부분(70% 이상)이 한 종목에 들어 있습니다. 그 종목 하나가 흔들리면 계좌 전체가 같이 흔들려요.',
    'trade.cash_drag': () => '계좌의 절반 넘게가 반년 넘도록 현금으로 놀고 있습니다. 시장이 올라도 현금은 그대로라 수익이 뒤처져요.',
    'business.exit': () => '회사 지분을 크게 팔아 정리(엑시트)했습니다.',
    'exit.block_bid': () => '큰 지분을 시장이 아니라 기관에 한 덩어리로 넘겼습니다(블록딜). 한꺼번에 사 주는 대신 보통 시세보다 조금 싸게 팝니다.',
    'exit.control_loss': () => '회사를 지배할 만큼의 지분을 팔아서 경영권이 다른 쪽으로 넘어갔습니다.',
    'exit.buyer_capacity': () => '사려는 쪽이 돈이 모자라 팔려던 지분의 일부만 팔렸습니다.',
    'property.tenant_exit': () => '건물을 통째로 쓰던 세입자가 나갔습니다. 새 세입자가 올 때까지 월세가 들어오지 않아요.',
    'property.vacancy_cluster': () => '갖고 있는 임대 부동산 중 비어 있는 곳이 많습니다(공실률 20% 이상). 비어 있어도 관리비·이자는 나갑니다.',
    'property.leverage_stress': () => '부동산에서 들어오는 월세보다 대출 이자·관리비가 더 많이 나가 매달 적자가 나고 있습니다.',
    'office.approval_pending': () => '비서실이 일을 진행하려면 회장님 결재가 필요합니다. 비서실 화면의 결재함에서 승인하거나 반려할 수 있어요.',
    'office.task_completed': () => '비서실에 맡긴 일이 끝났습니다.', 'office.task_failed': () => '비서실에 맡긴 일이 실패했습니다. 이유는 비서실 화면의 업무 기록에 있습니다.',
    'office.queue_overflow': () => '한 직원에게 맡긴 일이 그 사람이 한 번에 처리할 수 있는 양보다 많습니다. 일이 늦어집니다.'
  };
  const EV_TRIG = { 'MM-KO-E041': 'trade.slippage', 'MM-KO-E051': 'market.liquidity_shock', 'MM-KO-E075': 'property.tenant_exit' };
  UI.ciWhatEv = p => UI.ciWhat({ trig: EV_TRIG[p.id], lab: p.lab });
  /* 대사 한 줄 앞에 붙는 「무슨 일?」 상자 — 근거 표시(lab)를 읽을 수 있는 크기로, 쉬운 설명과 함께 */
  UI.ciWhat = function (i) {
    if (!i || (!i.lab && !EXPLAIN[i.trig])) return '';
    const f = EXPLAIN[i.trig], plain = f ? f(i.lab || '') : '';
    return `<div class="mg-what"><div class="mg-what-h"><span>무슨 일?</span><b>${esc(i.lab || '')}</b></div>${plain ? `<div class="mg-what-p">${esc(plain)}</div>` : ''}</div>`;
  };

  /* INNER CIRCLE 결재(P.icev의 act 사건) — 화면 도움말 문장. 실행은 MM.icAction이 다시 검증한 뒤에만 */
  const IC_T = { 'fo.priv.propose': '비상장 투자 결재', 'fo.re.propose': '부동산 결재', 'fo.trade.ask': '증권 매매 결재', 'fo.raise.ask': '연봉 인상 요청', 'fo.offer': '책임자 이직 제안', 'fo.strat.suggest': '전략 변경 제안' };
  const IC_A = { approve: '승인', reject: '거절', accept: '받아들이기', decline: '거절', match: '조건 맞춰 붙잡기', letgo: '보내 주기', later: '며칠 뒤로 미루기', proxy: '직원을 대신 보내기' };   /* later · proxy = 일정(ap.*) 응답 — 일정 세션 8.6.30 */
  const icBig = v => { const a = Math.abs(v); return a >= 1e12 ? (v / 1e12).toFixed(1) + '조' : a >= 1e8 ? Math.round(v / 1e8).toLocaleString('ko-KR') + '억' : Math.round(v / 1e4).toLocaleString('ko-KR') + '만'; };
  /* 일정 요청(APPOINTMENTS ap.req · ap.counter) — 종류 · 날짜 · 시간대 · 사유는 일정 엔진의 글(MM.AP_TXT)과 일정 항목에서 읽는다(사유 키를 그대로 보이지 않는다) */
  const apItem = e => { try { const A = S.P.appt; return A && A.items.find(i => i.id === e.data.appt) || null; } catch (er) { return null; } };
  const apTitle = e => { const T = MM.AP_TXT, ty = T && T.types && T.types[e.data.type], org = e.who && e.who.role === 'org'; return e.kind === 'ap.due' ? `오늘 ${ty ? ty.ko : '약속'}` : e.kind === 'ap.counter' ? `${ty ? ty.ko : '약속'} 날짜 변경 요청` : `${ty ? ty.ko : '면담'} ${org ? '초청' : '요청'}`; };
  const apDesc = e => { const T = MM.AP_TXT, d = e.data, it = apItem(e), slot = T && T.slots && it && T.slots[it.slot]; const day = e.kind === 'ap.counter' && d.day2 != null ? d.day2 : d.day;
    return [day != null ? MM.dateOf(day) + (slot ? ' ' + slot : '') : null, it && it.why ? it.why : null].filter(Boolean).join(' · '); };
  const icDesc = e => { if (/^ap\./.test(e.kind)) return apDesc(e); const d = e.data || {}; return [d.name, d.sym, d.side === 'buy' ? '매수' : d.side === 'sell' ? '매도' : null, d.amt != null ? icBig(d.amt) + '원' : null, d.pay != null ? '연봉 ' + icBig(d.pay) + '원' : null, d.pct != null ? '+' + Math.round(d.pct * (d.pct < 1 ? 100 : 1)) + '%' : null, d.score != null ? '점수 ' + d.score : null, d.from && d.to ? `${d.from} → ${d.to}` : null, d.why].filter(Boolean).join(' · '); };
  /* 대화(운용 책임자 연락)가 열려 있는 결재는 대화 안에서 답한다 — 카드는 대화가 없는 결재만(원고 없음 · 연락 꺼짐 · 지나간 대화) */
  const icPending = () => { const inConv = new Set(MM.cxOpenList(S.G).map(c => c.vars && c.vars.ev).filter(v => v != null).map(Number)); return ((S.P.icev && S.P.icev.list) || []).filter(e => e.data && Array.isArray(e.data.act) && !e.done && S.M.day - e.d <= 42 && !inConv.has(e.id)); };
  UI.mgIcPending = icPending;

  /* ═════════ 2. 모양 ═════════ */
  const css = `
.mg-fab{position:fixed;right:16px;bottom:44px;z-index:74;width:52px;height:52px;border-radius:50%;border:1px solid var(--acc);background:var(--p2,#151c2b);color:var(--t1,#e8ecf4);display:flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 8px 24px rgba(0,0,0,.55)}
.mg-fab svg{width:22px;height:22px}.mg-fab .mg-n{position:absolute;top:-4px;right:-4px;min-width:20px;height:20px;padding:0 5px;border-radius:10px;background:var(--gold,#f2b84b);color:#111;font:700 11.5px/20px var(--fm,monospace);text-align:center}
body.has-mg #toasts{right:80px}
.mg-peek{position:fixed;right:16px;bottom:106px;z-index:74;width:330px;max-width:calc(100vw - 32px);background:var(--p2,#151c2b);border:1px solid var(--acc);border-radius:6px;box-shadow:0 12px 32px rgba(0,0,0,.6);padding:12px 13px;display:flex;flex-direction:column;gap:7px;animation:mgIn .22s ease-out}
@keyframes mgIn{from{transform:translateY(10px);opacity:0}to{transform:none;opacity:1}}
.mg-peek-h{display:flex;gap:8px;align-items:baseline}.mg-peek-h b{font-size:15px}.mg-peek-h small{color:var(--t3);font-size:12px}.mg-peek-t{font-size:15px;line-height:1.5}
.mg-peek-a{display:flex;gap:6px}.mg-peek-a .btn{flex:1}
.mg-pn{position:fixed;right:16px;bottom:106px;z-index:75;width:400px;height:min(640px,calc(100vh - 140px));background:var(--p1,#0f1420);border:1px solid var(--line2,#2a3346);border-radius:8px;box-shadow:0 18px 48px rgba(0,0,0,.7);display:flex;flex-direction:column;overflow:hidden}
.mg-top{display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid var(--line)}.mg-top b{font-size:15px;flex:1}
.mg-tabs{display:flex;border-bottom:1px solid var(--line)}.mg-tabs button{flex:1;background:none;border:0;border-bottom:2px solid transparent;color:var(--t2);padding:9px 4px;font-size:13.5px;cursor:pointer}.mg-tabs button.on{color:var(--t1);border-bottom-color:var(--acc)}
.mg-body{flex:1;overflow:auto;padding:10px 12px;display:flex;flex-direction:column;gap:8px}
.mg-row{display:flex;flex-direction:column;gap:3px;padding:10px;border:1px solid var(--line);border-radius:6px;background:none;color:inherit;text-align:left;cursor:pointer;width:100%}
.mg-row.new{border-color:var(--gold,#f2b84b)}.mg-row-h{display:flex;gap:7px;align-items:baseline;flex-wrap:wrap}.mg-row-h b{font-size:14.5px}.mg-row-h small{color:var(--t3);font-size:12px}.mg-row-t{font-size:14px;color:var(--t2);line-height:1.45}
.mg-chat{display:flex;flex-direction:column;gap:6px}.mg-b{max-width:86%;padding:8px 11px;border-radius:12px;font-size:15px;line-height:1.5;word-break:keep-all}
.mg-b.npc{align-self:flex-start;background:var(--p3,#1d2536);border-top-left-radius:3px}.mg-b.me{align-self:flex-end;background:rgba(106,140,255,.22);border:1px solid rgba(106,140,255,.45);border-top-right-radius:3px}
.mg-b.sys{align-self:center;background:none;color:var(--t3);font-size:12.5px;padding:2px}.mg-nm{font-size:12px;color:var(--t3);margin:4px 0 -2px 3px}
.mg-opts{border-top:1px solid var(--line);padding:10px 12px;display:flex;flex-direction:column;gap:6px;background:var(--p2,#151c2b)}
.mg-opts .btn{text-align:left;justify-content:flex-start;white-space:normal;line-height:1.4;padding:9px 11px;font-size:14px}.mg-opts .mg-later{opacity:.75;font-size:12.5px}
.mg-lv{display:flex;flex-wrap:wrap;gap:4px}.mg-lv button{background:none;border:1px solid var(--line);color:var(--t2);border-radius:12px;padding:3px 9px;font-size:12px;cursor:pointer}.mg-lv button.on{border-color:var(--acc);color:var(--t1)}
.mg-rel{display:grid;grid-template-columns:52px 1fr 30px;gap:3px 8px;align-items:center;font-size:12px}.mg-bar{height:6px;background:var(--line);border-radius:3px;overflow:hidden}.mg-bar i{display:block;height:100%;background:var(--acc)}.mg-bar.neg i{background:var(--dn,#e5605f)}
.mg-what{border:1px solid var(--line2,#2a3346);background:rgba(106,140,255,.06);border-radius:5px;padding:8px 10px;display:flex;flex-direction:column;gap:5px}
.mg-what-h{display:flex;gap:8px;align-items:baseline;flex-wrap:wrap}.mg-what-h span{font-size:11.5px;color:var(--acc);font-weight:700}.mg-what-h b{font-size:14px;font-weight:600}.mg-what-p{font-size:13.5px;line-height:1.55;color:var(--t2)}
.mg-tmp{font-size:11px;color:var(--t3)}
@media(max-width:760px){.mg-fab{right:12px;bottom:72px}.mg-pn{left:0;right:0;bottom:0;width:auto;height:82vh;border-radius:12px 12px 0 0}.mg-peek{left:12px;right:12px;width:auto;bottom:132px}}`;
  if (!document.getElementById('mg-css')) { const e = document.createElement('style'); e.id = 'mg-css'; e.textContent = css; document.head.appendChild(e); }
  const ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>';

  /* ═════════ 3. 상태 읽기 ═════════ */
  const D = () => MM.ciState(S.P), X = () => MM.cxState(S.P);
  const live = () => S.G && S.view !== 'start';
  /* 메신저가 「읽음」으로 친 한마디 위치 — 저장에 남긴다 */
  const lineItems = () => D().inbox.filter(i => i.kind === 'line' || i.kind === 'arc');
  const newLines = () => { const r = X().lineRd || 0; return lineItems().filter(i => i.n > r); };
  const badge = () => MM.cxUnseen(S.G) + newLines().length + MM.ciPending(S.G).length + icPending().length;
  const lastNpc = c => { for (let k = c.log.length - 1; k >= 0; k--) if (!c.log[k].me && !c.log[k].sys) return c.log[k]; return c.log[c.log.length - 1] || { t: '' }; };
  /* 운용 책임자 성향을 이름 옆에 작게 (지금 책임자일 때만) */
  const foPer = w => { const m = S.G && S.G.P.fo && S.G.P.fo.mgr; return m && m.persona && MM.FO_PERSONAS && (w.key === 'fo:' + m.key || w.name === m.name) ? ' · ' + MM.FO_PERSONAS[m.persona] : ''; };
  const roleOf = w => (w && w.role && MM.OF_TXT && MM.OF_TXT.roles[w.role] ? MM.OF_TXT.roles[w.role].ko : w && w.src === 'fo' ? '운용 책임자' + foPer(w) : w && w.src === 'rival' ? '라이벌' : w && w.src === 'group' ? '단체 대화' : '');

  /* ═════════ 4. 그리기 ═════════ */
  function chatHtml(c, ro) {
    const opts = ro ? [] : MM.cxOptions(S.G, c.iid); let prev = null;
    const body = c.log.map(l => { if (l.sys) { prev = null; return `<div class="mg-b sys">${esc(l.t)}</div>`; } if (l.me) { prev = 'me'; return `<div class="mg-b me">${esc(l.t)}</div>`; }
      const nm = prev !== l.who ? `<div class="mg-nm">${esc(l.nm)}</div>` : ''; prev = l.who; return `${nm}<div class="mg-b npc">${esc(l.t)}</div>`; }).join('');
    const tmp = (MM.cxDefs().by[c.id] || {}).src === 'temp' ? '<div class="mg-tmp">임시 대사(공식 원고 교체 예정)</div>' : '';
    const foot = !ro && c.st === 'wait' && opts.length ? `<div class="mg-opts">${opts.map(o => `<button class="btn" data-act="mgReply" data-iid="${c.iid}" data-i="${o.i}">${esc(o.t)}${o.act === 'duel' ? ' <small class="gold">· 분기 승부 신청</small>' : o.act && o.act.startsWith('ic:') ? ` <small class="gold">· ${({ approve: '결재 승인', reject: '결재 반려', accept: '수락', decline: '거절', match: '연봉 맞춤', letgo: '보내기' })[o.act.slice(3)] || '실행'}</small>` : ''}</button>`).join('')}<button class="btn mg-later" data-act="mgLater" data-iid="${c.iid}">나중에 답장</button></div>` : '';
    return { body: `<div class="mg-chat">${body}</div>${tmp}`, foot };
  }
  function listHtml() {
    const cv = MM.cxOpenList(S.G), nl = newLines().slice(-8).reverse();
    const rows = cv.map(c => `<button class="mg-row${c.seen ? '' : ' new'}" data-act="mgConv" data-iid="${c.iid}"><span class="mg-row-h"><b>${esc(c.name)}</b><small>${esc((MM.cxDefs().by[c.id] || {}).title || '')}</small>${c.seen ? '' : '<span class="chip gold">새 연락</span>'}${(MM.cxImp ? MM.cxImp(c) : c.imp >= 2) ? '<span class="chip">중요</span>' : ''}</span><span class="mg-row-t">${esc(lastNpc(c).t)}</span></button>`).join('');
    const lines = nl.map(i => `<div class="mg-row" style="cursor:default"><span class="mg-row-h"><b>${esc(i.who ? i.who.name : '')}</b><small>${esc(roleOf(i.who))} · ${MM.dateOf(i.d)}</small></span>${UI.ciWhat(i)}<span class="mg-row-t" style="color:var(--t1);font-size:15px">${esc(i.text)}</span></div>`).join('');
    const ev = MM.ciPending(S.G).map(p => `<div class="mg-row new" style="cursor:default"><span class="mg-row-h"><span class="chip gold">사건</span><b>${esc(p.E.title)}</b></span>${UI.ciWhatEv(p)}<div class="mg-chat">${p.E.intro.map(l => `<div class="mg-nm">${esc(p.map[l.spk] ? p.map[l.spk].name : l.spk)}</div><div class="mg-b npc">${esc(l.text)}</div>`).join('')}</div><div style="display:flex;flex-direction:column;gap:5px">${p.E.choices.map(c => `<button class="btn" style="text-align:left;justify-content:flex-start;white-space:normal" data-act="mgAns" data-iid="${p.iid}" data-n="${c.n}">${esc(c.choice)}</button>`).join('')}</div></div>`).join('');
    const ic = icPending().map(e => `<div class="mg-row new" style="cursor:default"><span class="mg-row-h"><span class="chip gold">${/^ap\./.test(e.kind) ? '일정' : '결재'}</span><b>${esc(/^ap\./.test(e.kind) ? apTitle(e) : IC_T[e.kind] || '결재')}</b><small>${esc(e.who ? e.who.name : '')} · ${MM.dateOf(e.d)}</small></span><span class="mg-row-t" style="color:var(--t1)">${esc(icDesc(e))}</span><div style="display:flex;gap:6px;flex-wrap:wrap">${e.data.act.map(a => `<button class="btn${a === 'approve' || a === 'accept' || a === 'match' ? ' gold-on' : ''}" data-act="mgIc" data-id="${e.id}" data-v="${a}">${esc(IC_A[a] || a)}</button>`).join('')}</div><small class="t3" style="font-size:11.5px">${/^ap\./.test(e.kind) ? 'PRIVATE OFFICE › APPOINTMENTS 화면의 응답과 같은 처리입니다. 기한이 지났으면 처리되지 않습니다.' : 'FAMILY OFFICE 화면의 결재와 같은 처리입니다. 기한이 지났거나 조건이 바뀌면 거절됩니다.'}</small></div>`).join('');
    return ic + ev + (rows ? `<div class="t3" style="font-size:12px">답장을 기다리는 대화</div>${rows}` : ev || ic ? '' : '<div class="t3" style="font-size:13px;padding:4px">지금 답장을 기다리는 대화가 없습니다.</div>')
      + (lines ? `<div class="t3" style="font-size:12px;margin-top:6px">새로 온 한마디</div>${lines}<button class="btn sm" data-act="mgLinesRead">한마디 모두 읽음</button>` : '');
  }
  function peopleHtml() {
    const v = V(), ppl = MM.cxPeople(S.G);
    if (!ppl.length) return '<div class="t3">아직 연락하는 사람이 없습니다.</div>';
    return ppl.map(p => {
      const r = p.rel, bars = Object.keys(MM.CX_DIMS).map(k => { const val = r[k] || 0; return `<span class="t3">${MM.CX_DIMS[k]}</span><span class="mg-bar${val < 0 ? ' neg' : ''}"><i style="width:${Math.min(100, Math.abs(val) * 4)}%"></i></span><span class="num t2">${val}</span>`; }).join('');
      const mem = MM.cxRecall(S.G, p.key).slice(0, 4), tp = MM.cxTopics(S.G, p.code);
      const opn = v.who === p.code;
      return `<div class="mg-row" style="cursor:default"><span class="mg-row-h"><b>${esc(p.name)}</b><small>${esc(roleOf(p))}</small>${p.open ? '<span class="chip gold">대화 중</span>' : ''}</span>
        <button class="btn sm" data-act="mgWho" data-v="${opn ? '' : p.code}" style="align-self:flex-start">${opn ? '접기' : '관계 · 기억 보기'}</button>
        ${opn ? `<div class="mg-rel">${bars}</div>${mem.length ? `<div class="t2" style="font-size:13px;line-height:1.6">${mem.map(m => '· ' + esc(m.t)).join('<br>')}</div>` : '<div class="t3" style="font-size:12.5px">아직 함께 남긴 기억이 없습니다.</div>'}` : ''}
        ${tp.length ? `<div style="display:flex;gap:6px;flex-wrap:wrap">${tp.map(t => `<button class="btn sm" data-act="mgTalk" data-id="${t.id}" ${t.ok ? '' : 'disabled'}>💬 ${esc(t.label)}</button>`).join('')}</div>` : ''}</div>`;
    }).join('');
  }
  function histHtml() {
    const v = V(), H = X().hist.slice(-25).reverse();
    if (v.hist) { const c = MM.cxGet(S.G, v.hist); if (c) return `<button class="btn sm" data-act="mgHist" data-v="">← 지난 대화</button><div class="t3" style="font-size:12px">${esc(c.name)} · ${MM.dateOf(c.d0)}${c.st === 'missed' ? ' · 답하지 않고 지나감' : ''}</div>${chatHtml(c, 1).body}`; }
    return H.length ? H.map(c => `<button class="mg-row" data-act="mgHist" data-v="${c.iid}"><span class="mg-row-h"><b>${esc(c.name)}</b><small>${esc((MM.cxDefs().by[c.id] || {}).title || '')} · ${MM.dateOf(c.d0)}</small>${c.st === 'missed' ? '<span class="chip">지나감</span>' : ''}</span><span class="mg-row-t">${esc(lastNpc(c).t)}</span></button>`).join('') : '<div class="t3">아직 끝난 대화가 없습니다.</div>';
  }
  function panelHtml() {
    const v = V(), cur = v.iid && MM.cxGet(S.G, v.iid);
    if (cur) { const live = cur.st === 'wait'; if (live) MM.cxSeen(S.G, cur.iid); const h = chatHtml(cur, !live);
      const foot = live ? h.foot : `<div class="mg-opts"><div class="t3" style="font-size:12.5px;text-align:center">${cur.st === 'missed' ? '답하지 않고 지나간 대화입니다' : '대화가 끝났습니다 — 이 대화는 기억에 남습니다'}</div><button class="btn" data-act="mgBack">목록으로</button></div>`;
      return `<div class="mg-top"><button class="btn sm" data-act="mgBack">←</button><b>${esc(cur.name)} <small class="t3" style="font-weight:400">${esc(roleOf(cur))}</small></b><button class="btn sm" data-act="mgClose">✕</button></div><div class="mg-body" id="mg-scroll">${h.body}</div>${foot}`; }
    v.iid = null; const nOpen = MM.cxOpenList(S.G).length;
    const lv = MM.cxLevel(S.G), lvs = `<div class="mg-lv">${MM.CX_LEVELS.map(([k, l]) => `<button class="${lv === k ? 'on' : ''}" data-act="mgLv" data-v="${k}">${l}</button>`).join('')}</div>`;
    const tabs = [['chat', `대화${nOpen ? ' ' + nOpen : ''}`], ['people', '사람'], ['hist', '지난 대화']];
    const body = v.tab === 'people' ? peopleHtml() : v.tab === 'hist' ? histHtml() : listHtml();
    return `<div class="mg-top"><b>메시지</b><button class="btn sm" data-act="nav" data-v="talk" title="전체 기록">전체 기록</button><button class="btn sm" data-act="mgClose">✕</button></div>
      <div style="padding:8px 12px;border-bottom:1px solid var(--line)"><div class="t3" style="font-size:11.5px;margin-bottom:4px">연락 빈도 — 일상 연락은 시간을 멈추지 않습니다</div>${lvs}</div>
      <div class="mg-tabs">${tabs.map(([k, l]) => `<button class="${v.tab === k ? 'on' : ''}" data-act="mgTab" data-v="${k}">${l}</button>`).join('')}</div><div class="mg-body">${body}</div>`;
  }
  let peekIid = null, peekLine = null, peekT = null, lastHtml = null, lastKey = null;
  function draw() {
    let root = document.getElementById('mg-root'); if (!root) { root = document.createElement('div'); root.id = 'mg-root'; document.body.appendChild(root); }
    if (!live()) { root.innerHTML = ''; lastHtml = null; document.body.classList.remove('has-mg'); return; }
    document.body.classList.add('has-mg'); if (X().lineRd == null) X().lineRd = D().seq;   // 처음 켤 때: 예전 한마디를 한꺼번에 「새 것」으로 세지 않는다
    const v = V(), n = badge(), sc = document.getElementById('mg-scroll'), keep = sc ? sc.scrollTop : null;
    let peek = '';
    if (!v.open && peekIid) { const c = X().cv.find(z => z.iid === peekIid); if (c) { const l = c.log.find(z => !z.me && !z.sys) || { t: '' };
      peek = `<div class="mg-peek" role="status"><div class="mg-peek-h"><b>${esc(c.name)}</b><small>${esc(roleOf(c))}</small></div><div class="mg-peek-t">${esc(l.t)}</div><div class="mg-peek-a"><button class="btn gold-on" data-act="mgConv" data-iid="${c.iid}">답장</button><button class="btn" data-act="mgPeekX">닫기</button></div></div>`; } }
    else if (!v.open && peekLine) { const i = D().inbox.find(z => z.n === peekLine); if (i) peek = `<div class="mg-peek" role="status"><div class="mg-peek-h"><b>${esc(i.who ? i.who.name : '')}</b><small>${esc(roleOf(i.who))}</small></div>${UI.ciWhat(i)}<div class="mg-peek-t">${esc(i.text)}</div><div class="mg-peek-a"><button class="btn" data-act="mgOpen">메시지 열기</button><button class="btn" data-act="mgPeekX">닫기</button></div></div>`; }
    const html = `${v.open ? `<div class="mg-pn" role="dialog" aria-label="메시지">${panelHtml()}</div>` : ''}${peek}<button class="mg-fab" data-act="${v.open ? 'mgClose' : 'mgOpen'}" aria-label="메시지${n ? ' ' + n + '건' : ''}">${ICON}${n ? `<span class="mg-n">${n > 99 ? '99+' : n}</span>` : ''}</button>`;
    /* 바뀐 게 없으면 DOM을 그대로 둔다 — 시간이 흐르는 동안(하루마다 그리기) 단추가 계속 새로 만들어져 누르기가 씹히고 스크롤이 튀던 문제 */
    if (html === lastHtml && root.firstChild) return;
    const key = `${v.open}|${v.tab}|${v.iid || ''}|${v.hist || ''}|${v.who || ''}`, lb = root.querySelector('.mg-body:not(#mg-scroll)'), lbTop = lb && key === lastKey ? lb.scrollTop : null;
    root.innerHTML = html; lastHtml = html; lastKey = key;
    const sc2 = document.getElementById('mg-scroll'); if (sc2) sc2.scrollTop = keep != null && V().keep ? keep : sc2.scrollHeight;
    const lb2 = root.querySelector('.mg-body:not(#mg-scroll)'); if (lb2 && lbTop != null) lb2.scrollTop = lbTop;
  }
  UI.mgDraw = draw;
  const peekOff = () => { peekIid = null; peekLine = null; clearTimeout(peekT); };
  const peekOn = () => { clearTimeout(peekT); peekT = setTimeout(() => { peekIid = null; peekLine = null; draw(); }, 9000); };

  /* ═════════ 5. 기존 화면에 붙이기 ═════════ */
  const r0 = UI.render; UI.render = function () { r0.apply(this, arguments); try { draw(); } catch (e) { } };
  const a0 = UI.advance; UI.advance = function (n) {
    const live0 = S.G ? { s: X().seq, n: D().seq } : null; a0.apply(this, arguments);
    try { if (!live0 || V().open) return draw();
      const x = X(), fresh = x.cv.filter(c => c.iid > live0.s && !c.seen).sort((a, b) => b.imp - a.imp)[0];
      if (fresh) { peekIid = fresh.iid; peekLine = null; peekOn(); }
      else { const ln = D().inbox.filter(i => i.n > live0.n && (i.kind === 'line') && i.imp).pop(); if (ln) { peekLine = ln.n; peekIid = null; peekOn(); } }
      draw(); } catch (e) { }
  };
  const save = () => { try { UI.save(); } catch (e) { } };
  Object.assign(UI.act, {
    mgOpen: () => { const v = V(); v.open = true; v.tab = v.tab || 'chat'; peekOff(); draw(); },
    mgClose: () => { const v = V(); v.open = false; v.iid = null; draw(); },
    mgTab: e => { V().tab = e.dataset.v; V().hist = null; draw(); },
    mgBack: () => { V().iid = null; draw(); },
    mgPeekX: () => { if (peekIid) MM.cxSeen(S.G, peekIid); peekOff(); draw(); },
    mgConv: e => { const v = V(); v.open = true; v.iid = +e.dataset.iid; v.keep = 0; peekOff(); draw(); save(); },
    mgReply: e => { const r = MM.cxReply(S.G, e.dataset.iid, e.dataset.i); if (!r.ok) { UI.toast(r.msg, 'bad'); return; }
      V().keep = 0; if (r.act) { UI.toast(r.act.msg, r.act.ok ? 'gold' : 'bad'); save(); UI.render(); return; } save(); draw(); if (r.done) setTimeout(() => { const v = V(); if (v.iid === +e.dataset.iid) draw(); }, 0); },
    mgLater: e => { MM.cxLater(S.G, e.dataset.iid); V().iid = null; save(); draw(); },
    mgLv: e => { const r = MM.cxSetLevel(S.G, e.dataset.v); if (r.ok) UI.toast(r.msg, 'ok'); save(); if (S.view === 'talk') UI.render(); else draw(); },
    mgWho: e => { V().who = e.dataset.v || null; draw(); },
    mgTalk: e => { const r = MM.cxTalk(S.G, e.dataset.id); if (!r.ok) { UI.toast(r.msg, 'bad'); return; } const v = V(); v.iid = r.iid; v.tab = 'chat'; save(); draw(); },
    mgHist: e => { V().hist = e.dataset.v ? +e.dataset.v : null; draw(); },
    mgAns: e => { const r = MM.ciAnswer(S.G, e.dataset.iid, e.dataset.n); if (!r || r.ok === false) { UI.toast(r ? r.msg : '답장할 수 없습니다', 'bad'); return; }
      if (r.nav && UI.views[r.nav]) UI.toast('관련 화면은 왼쪽 메뉴에서 열 수 있습니다 — 지금 화면은 그대로 둡니다', '');
      const v = V(); if (r.cx) { v.iid = r.cx; v.keep = 0; } save(); if (S.view === 'talk') UI.render(); else draw(); },
    mgIc: e => { if (!MM.icAction) return; let r; try { r = MM.icAction(S.G, +e.dataset.id, e.dataset.v, 'messenger') || { ok: false }; } catch (er) { r = { ok: false, msg: '지금은 처리할 수 없습니다' }; } UI.toast(r.msg || (r.ok ? '처리했습니다' : '처리하지 못했습니다'), r.ok ? 'ok' : 'bad'); save(); UI.render(); },
    mgLinesRead: () => { X().lineRd = D().seq; save(); draw(); }
  });
})();
