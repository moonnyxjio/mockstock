/* MARKET MASTERS — 이사회 계층: 경영 결정 카드, 기업 뉴스, 결정 이후의 실제 경과, 부문별 순위
   카드는 회사의 실제 상태(현금·점유율·개발·경쟁사·임원)에서만 생기고, 선택은 가격·품질·브랜드·현금·지분 같은 실제 변수를 바꾼다. */
(function (root) {
  'use strict';
  const MM = root.MM, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), KO = 'ko-KR', rnd = Math.round;
  const big = v => { const a = Math.abs(v), s = v < 0 ? '-' : ''; return a >= 1e12 ? s + (a / 1e12).toFixed(2) + '조' : a >= 1e8 ? s + (a / 1e8).toFixed(a >= 1e10 ? 0 : 1) + '억' : s + rnd(a / 1e4).toLocaleString(KO) + '만'; }, pc = (v, d = 0) => (v * 100).toFixed(d) + '%';
  const h32 = (...xs) => { let h = 2166136261; for (const x of xs) { const s = String(x); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h = Math.imul(h ^ 0x9e3779b9, 2246822519); } return h >>> 0; };
  const MK = k => MM.bizMk(k), ttm = MM.bizTTM, W_ = P => MM.world(P);

  /* ═════════ 기업 뉴스: 사건 하나에 ID 하나. 알림·동향·연대기가 같은 ID를 가리킨다 ═════════ */
  function news(G, c, ct, head, body, sev) { const W = W_(G.P); W.cn = W.cn || []; W.cseq = (W.cseq || 0) + 1; const n = { id: 1e9 + W.cseq, d: G.M.day, type: 'corp', ct, sev: sev || 1, head, body: body || '', syms: c.listed ? [c.tick] : [], cid: c.id, owner: c.owner }; W.cn.push(n); if (W.cn.length > 320) W.cn.shift(); return n; }
  MM.corpNews = P => W_(P).cn || [];
  const facts = (G, c) => { const mk = MK(c.mk), f = c.fin[c.fin.length - 1], r = ttm(c, 'rev'); return `${mk.ko} 시장. ${c.fin.length ? `최근 12개월 매출 ${big(r)}원, 순이익 ${big(ttm(c, 'ni'))}원, 점유율 ${pc(f.share, 1)}.` : '아직 매출이 없습니다.'} ${c.listed ? `시가총액 ${big(c.listed.last * c.shares)}원.` : '비상장.'}`; };
  MM.corpNewsAdd = function (G, c, e, txt) { const sev = e.type === 'ipo' || e.type === 'bust' ? 3 : e.type === 'found' || e.type === 'raise' || e.type === 'ipofail' ? 2 : 1; return news(G, c, e.type, txt.replace('내 회사 ', ''), facts(G, c), sev); };

  /* ═════════ 경영 결정 카드 ═════════ */
  const act = c => c.prods.filter(p => p.alive), price = (c, k) => act(c).forEach(p => (p.price = Math.max(1, rnd(p.price * k)))), spend = (c, amt) => (c.oneoff = (c.oneoff || 0) + rnd(amt));
  const raiseAt = (G, c, pre, pct, by) => { const n = Math.floor((c.shares * pct) / (1 - pct)), amt = rnd((pre * pct) / (1 - pct)); c.shares += n; c.inv.push({ name: by, sh: n, d: G.M.day, amt }); c.cash += amt; c.paidIn += amt; c.lastRound = c.m; c.mark = pre + amt; MM.bizEmit(G, c, 'raise', { amt, pre }); return `${big(amt)}원 유치 — 내 지분 ${pc(MM.bizStake(c), 1)}`; };
  function ctx(G, c) {
    const { M, P } = G, K = c.mkt, mk = MK(c.mk), ps = act(c), tp = ps.slice().sort((a, b) => b.rev - a.rev)[0] || null, f = c.fin[c.fin.length - 1], burn = c.fin.length >= 3 ? -(ttm(c, 'ni', 3) + ttm(c, 'dep', 3)) / 3 : 0;
    return { K, mk, ps, tp, f, share: f ? f.share : 0, margin: tp && tp.uc ? (tp.price - tp.uc) / tp.price - mk.sga : 0, burn, run: burn > 0 ? c.cash / burn : 99, runTxt: burn > 0 ? `약 ${(c.cash / burn).toFixed(1)}개월 치` : '현금 창출 중', b0: mk.devBase / mk.devMon, m0: MM.bizM0(c), U: K.size / 12 / K.pref, dev: c.dev && c.dev.st === 'run' ? c.dev : null, me: MM.availCash(P, M), stg: MM.coStage(c), idle: MM.bizIdleCap(c) };
  }
  /* on: 발생 조건(회사 상태) → 상황 값 s. o: [선택지, 설명, 실행, 불가 사유] */
  const CARDS = {
    cashlow: { cd: 6, urg: '긴급', on: (G, c, x) => (x.run < 4 && x.burn > 0 && !(c.rehab && !c.rehab.ok) ? { burn: x.burn } : null), title: c => `${c.name} 현금 고갈 임박 — 어디서 돈을 구할 것인가`,
      body: (c, x) => `법인 현금 ${big(c.cash)}원, 매달 약 ${big(x.burn)}원이 나갑니다(${x.runTxt}). 석 달 연속 현금이 바닥나면 부도입니다. 출자는 내 돈을 더 묶고, 대출은 이자를, 투자 유치는 지분을, 긴축은 성장을 내줍니다.`,
      o: [['내 돈을 더 넣는다', (c, x) => `투자 계좌에서 ${big(x.burn * 6)}원 추가 출자`, (G, c, x) => MM.bizInject(G, c.id, rnd(x.burn * 6 / 1e6) * 1e6).msg, (c, x) => (c.listed ? '상장사는 출자 대신 유상증자' : x.me < x.burn * 6 ? '투자 계좌 현금 부족' : '')],
        ['은행에서 빌린다', c => `한도 ${big(Math.max(0, MM.bizLoanLimit(c) - c.debt))}원까지 대출`, (G, c) => MM.bizLoan(G, c.id, MM.bizLoanLimit(c) - c.debt).msg, c => (MM.bizLoanLimit(c) - c.debt < 1e6 ? '대출 한도 없음' : '')],
        ['지분을 팔아 투자받는다', () => '이번 분기 조건으로 지분 20% 유치', (G, c) => MM.bizRaise(G, c.id, 0.2).msg, (c, x, G) => { const o = MM.bizOffer(G, c.id); return !o || o.no ? (o ? o.no : '불가') : ''; }],
        ['구조조정에 들어간다', (c, x) => `인력 감축(12개월 운영비 −25%) · 마케팅비 절반${x.idle > c.cap * 0.3 ? ' · 남는 설비 매각' : ''}`, (G, c, x) => { const r = MM.bizLayoff(G, c.id); c.mktg = rnd(c.mktg * 0.5); if (x.idle > c.cap * 0.3) MM.bizSellCap(G, c.id, Math.floor(x.idle * 0.7)); return r.ok ? r.msg : '마케팅비를 줄였습니다 (' + r.msg + ')'; }],
        ['이대로 버틴다', () => '아무것도 바꾸지 않는다', () => '']], def: 4 },
    rehabplan: { cd: 1, urg: '긴급', on: (G, c) => (c.rehab && !c.rehab.ok && !c.rehab.card ? (c.rehab.card = 1, {}) : null), title: c => `${c.name} 회생 절차 — 어떻게 살릴 것인가`,
      body: (c, x) => `채권단이 빚 일부를 주식으로 바꾸고 운영자금을 댔습니다. 내 지분은 ${pc(MM.bizStake(c), 1)}로 줄었고, 1년 안에 영업에서 현금을 벌지 못하면 청산입니다. 지금 매출은 월 ${big(x.f ? x.f.rev : 0)}원, 점유율 ${pc(x.share, 1)}입니다. 살려내면 줄어든 지분으로도 다시 키울 수 있고, 지금 팔면 헐값이지만 확실한 돈입니다.`,
      o: [['회생 계획대로 버틴다', () => '긴축 운영 12개월 — 제품과 개발은 유지', () => '회생 계획대로 갑니다'],
        ['주력 하나만 남긴다', (c, x) => `개발 중단${x.ps.length > 1 ? ' · 주력 외 제품 단종' : ''}${x.idle > 0 ? ' · 남는 설비 매각' : ''}`, (G, c, x) => { if (c.dev && c.dev.st === 'run') MM.bizScrap(G, c.id); x.ps.filter(p => p !== x.tp).forEach(p => MM.bizDiscontinue(G, c.id, p.id)); if (x.idle > 0) MM.bizSellCap(G, c.id, Math.floor(x.idle * 0.8)); return '주력 제품에 집중합니다'; }],
        ['회사를 판다', (c, x, s, G) => { const o = MM.bizSaleOffer(G, c.id); return o && !o.no ? `${o.by}에 ${big(o.price)}원 — 내 몫 ${big(o.mine)}원` : '헐값 매각'; }, (G, c) => MM.bizSell(G, c.id).msg, (c, x, G) => { const o = MM.bizSaleOffer(G, c.id); return !o || o.no ? (o ? o.no : '불가') : ''; }],
        ['스스로 청산한다', () => '남은 재산을 나누고 끝낸다', (G, c) => MM.bizClose(G, c.id).msg, c => (c.listed ? '상장사는 청산할 수 없습니다' : '')]], def: 0 },
    debtre: { cd: 12, urg: '긴급', on: (G, c) => (c.debt > 0 && !MM.bizDebtReCheck(c) && c.fin.length >= 6 ? {} : null), title: c => `${c.name} 이자 부담 — 은행과 다시 협상할 것인가`,
      body: (c, x) => `차입금 ${big(c.debt)}원의 이자를 영업이익으로 감당하지 못하고 있습니다. 법인 현금 ${big(c.cash)}원(${x.runTxt}). 은행은 빚의 30%를 주식으로 바꿔 줄 수 있지만 지분을 내줘야 하고 2년 동안 새 대출이 막힙니다.`,
      o: [['채무 조정을 받아들인다', c => `차입금 −${big(c.debt * 0.3)}원 · 지분 일부를 은행에`, (G, c) => MM.bizDebtRe(G, c.id).msg], ['남는 설비를 팔아 갚는다', (c, x) => `유휴 설비 ${x.idle.toLocaleString(KO)} 매각(장부가의 절반)`, (G, c, x) => { const r = MM.bizSellCap(G, c.id, x.idle); if (r.ok) MM.bizLoan(G, c.id, -Math.min(c.debt, Math.max(0, c.cash) * 0.5)); return r.msg; }, (c, x) => (x.idle > 0 ? '' : '남는 설비 없음')], ['이대로 간다', () => '이익이 돌아오길 기다린다', () => '']], def: 2 },
    execraise: { cd: 3, urg: '긴급', on: (G, c, x, ev) => { const e = ev.find(b => b.type === 'ask' && b.cid === c.id); return e && c.execs[e.role] && c.execs[e.role].ask ? { role: e.role } : null; }, title: (c, x, s) => `${c.execs[s.role].name} ${MM.BIZ_ROLES[s.role].ko}의 연봉 인상 요구`,
      body: (c, x, s) => { const e = c.execs[s.role]; return `${MM.BIZ_ROLES[s.role].ko} ${e.name}(능력 ${e.ab}, 재직 ${e.q}분기)이 연봉을 ${big(e.sal)}원에서 ${big(e.ask)}원으로 올려 달라고 합니다. 거절한다고 당장 떠나지는 않지만, 다음 분기까지 답이 없으면 회사를 나가고, 야심이 큰 사람이라면 경쟁사를 차릴 수도 있습니다.`; },
      o: [['요구를 받아들인다', (c, x, s) => `연봉 ${big(c.execs[s.role].ask)}원`, (G, c, x, s) => MM.bizRaiseSal(G, c.id, s.role).msg],
        ['절반만 올려 주겠다고 한다', () => '받아들일지는 반반', (G, c, x, s) => { const e = c.execs[s.role]; if (x.R.chance(0.5)) { e.sal = rnd((e.sal + e.ask) / 2 / 1e5) * 1e5; e.ask = 0; e.q = 0; return `${MM.jo(e.name, '이', '가')} 받아들였습니다 — 연봉 ${big(e.sal)}원`; } return `${MM.jo(e.name, '이', '가')} 거절했습니다. 다음 분기에 떠날 수 있습니다`; }],
        ['거절한다', () => '다음 분기에 떠날 수 있다', () => '요구를 거절했습니다']], def: 2 },
    defect: { cd: 1, urg: '긴급', on: (G, c, x) => (x.dev && x.dev.prog >= 0.85 && !x.dev.df && x.R.chance(0.3) ? (x.dev.df = 1, {}) : null), title: c => `「${c.dev.name}」 출시 직전 결함 발견`,
      body: (c, x) => `출시를 앞둔 「${c.dev.name}」(진척 ${pc(c.dev.prog)})에서 결함이 나왔습니다. 고치면 일정이 밀리고 그사이 시장 기술은 더 앞서갑니다. 그대로 내면 일정은 지키지만, 출시 뒤 리콜로 돌아올 수 있습니다.`,
      o: [['출시를 미루고 고친다', (c, x) => `일정 약 한 달 반 지연, 수정비 ${big(x.mk.devBase * 0.1)}원`, (G, c, x) => { c.dev.prog = Math.max(0, c.dev.prog - 0.12); spend(c, x.mk.devBase * 0.1); return '결함을 수정합니다'; }],
        ['그대로 출시한다', () => '일정 유지 — 출시 뒤 리콜 위험', (G, c) => { c.dev.z -= 2; c.flaw = c.dev.name; return '결함을 안은 채 진행합니다'; }],
        ['문제 기능을 뺀다', () => '일정 유지, 품질 −2', (G, c) => { c.dev.target -= 2; return '기능을 줄였습니다'; }]], def: 1 },
    pricecut: { cd: 9, urg: '긴급', on: (G, c, x, ev) => { const e = ev.find(b => b.type === 'war' && b.mk === c.mk); return e && x.tp && x.share >= 0.03 ? { nm: e.name } : null; }, title: (c, x, s) => `${s.nm}의 가격 인하 — ${c.name}의 대응`,
      body: (c, x, s) => `경쟁사 ${MM.jo(s.nm, '이', '가')} 6개월 동안 가격을 10% 내립니다. ${c.name}의 점유율은 ${pc(x.share, 1)}, 주력 「${x.tp.name}」의 마진은 ${pc(x.margin)}, 법인 현금은 ${big(c.cash)}원(${x.runTxt})입니다. 마진이 얇거나 현금이 적으면 맞불은 위험하고, 원가가 낮고 현금이 넉넉하면 점유율을 넓힐 기회입니다.`,
      o: [['같은 폭으로 내린다', (c, x) => `전 제품 가격 −10% · 마진 ${pc(x.margin)} → 약 ${pc(x.margin - 0.1)}`, (G, c) => (price(c, 0.9), '전 제품 가격을 10% 내렸습니다')],
        ['가격을 지키고 품질을 올린다', (c, x) => `개선비 ${big(x.mk.devBase * 0.15)}원, 주력 제품 품질 +2`, (G, c, x) => { spend(c, x.mk.devBase * 0.15); x.tp.Q += 2; return '주력 제품 품질을 끌어올렸습니다'; }],
        ['고급 시장으로 옮긴다', () => '가격 +8%, 마케팅비 1.5배', (G, c, x) => { price(c, 1.08); c.mktg = rnd(Math.max(c.mktg * 1.5, x.m0 * 0.2)); return '가격을 올리고 브랜드에 투자합니다'; }],
        ['마케팅을 두 배로 늘린다', (c, x) => `월 ${big(Math.max(c.mktg * 2, x.m0 * 0.3))}원`, (G, c, x) => { c.mktg = rnd(Math.max(c.mktg * 2, x.m0 * 0.3)); return '마케팅비를 늘렸습니다'; }],
        ['지금 전략을 유지한다', () => '6개월을 버틴다', () => '']], def: 4 },
    rivalenter: { cd: 12, urg: '전략', on: (G, c, x) => { c.rvSeen = c.rvSeen || []; const e = x.tp && G.P.biz.cos.find(o => o.owner !== 'me' && !o.dead && o.mk === c.mk && o.m <= 4 && !c.rvSeen.includes(o.id)); if (!e) return null; c.rvSeen.push(e.id); const r = G.M.rivals.find(v => v.k === e.owner); return { nm: e.name, who: r ? r.ko : '라이벌' }; }, title: (c, x, s) => `${s.who}의 ${s.nm}, ${x.mk.ko} 시장 진입`,
      body: (c, x, s) => `라이벌 ${MM.jo(s.who, '이', '가')} 세운 ${MM.jo(s.nm, '이', '가')} 같은 시장에 들어왔습니다. 첫 제품이 나오기까지는 시간이 걸립니다. ${c.name}의 점유율은 ${pc(x.share, 1)}, 주력 제품의 상대 품질은 ${(x.tp.Q - x.K.T).toFixed(0)}입니다.`,
      o: [['가격을 미리 내려 자리를 지킨다', () => '전 제품 가격 −8%', (G, c) => (price(c, 0.92), '가격을 8% 내렸습니다')], ['마케팅으로 고객을 묶는다', () => '마케팅비 1.5배', (G, c, x) => { c.mktg = rnd(Math.max(c.mktg * 1.5, x.m0 * 0.2)); return '마케팅비를 늘렸습니다'; }],
        ['후속 제품 개발을 시작한다', (c, x) => `목표 품질 +6, 월 ${big(x.b0)}원`, (G, c, x) => MM.bizDevStart(G, c.id, { name: c.name + ' ' + (c.pseq + 2), delta: 6, budget: x.b0, risk: 'safe' }).msg, c => (c.dev ? '이미 개발 중' : c.prods.filter(p => p.alive).length >= 3 ? '제품 수 한도' : '')], ['지켜본다', () => '첫 제품을 보고 판단', () => '']], def: 3 },
    devmore: { cd: 1, urg: '전략', on: (G, c, x) => (x.dev && x.dev.prog >= 0.4 && x.dev.prog <= 0.8 && !x.dev.asked && (x.dev.sig === -1 || x.dev.delays > 0) ? (x.dev.asked = 1, {}) : null), title: c => `개발팀, 「${c.dev.name}」 추가 예산 요청`,
      body: (c, x) => `「${c.dev.name}」(진척 ${pc(c.dev.prog)}, 차질 ${c.dev.delays}회${c.dev.sig === -1 ? ', 중간 평가는 기대 이하 조짐' : ''})의 개발팀이 목표 품질을 맞추려면 돈이나 시간이 더 필요하다고 합니다. 법인 현금은 ${big(c.cash)}원(${x.runTxt})입니다.`,
      o: [['추가 예산을 승인한다', c => `${big(c.dev.need * 0.2)}원 — 완성 품질 +3 기대`, (G, c) => { spend(c, c.dev.need * 0.2); c.dev.z += 3; return '추가 예산을 승인했습니다'; }, c => (c.cash < c.dev.need * 0.2 ? '법인 현금 부족' : '')],
        ['일정을 늘려 준다', () => '약 한 달 지연 — 품질 +2 기대', (G, c) => { c.dev.prog = Math.max(0, c.dev.prog - 0.1); c.dev.z += 2; return '일정을 늘렸습니다'; }], ['목표를 낮춘다', () => '목표 품질 −3, 대신 빨리 끝낸다', (G, c) => { c.dev.target -= 3; c.dev.prog = Math.min(0.99, c.dev.prog + 0.08); return '목표를 낮췄습니다'; }], ['거절한다', () => '지금 계획대로', () => '']], def: 3 },
    rivaltech: { cd: 1, urg: '전략', on: (G, c, x, ev) => { const e = ev.find(b => b.type === 'npclaunch' && b.mk === c.mk); return e && x.dev && x.dev.prog < 0.85 && !x.dev.rt ? (x.dev.rt = 1, { nm: e.name }) : null; }, title: (c, x, s) => `개발 도중 ${MM.jo(s.nm, '이', '가')} 신제품 발표`,
      body: (c, x, s) => `「${c.dev.name}」 개발이 ${pc(c.dev.prog)} 진행된 시점에 경쟁사 ${MM.jo(s.nm, '이', '가')} 품질을 크게 올린 신제품을 냈습니다. 지금 목표(${c.dev.target.toFixed(0)}, 시장 기술 수준 ${x.K.T.toFixed(0)})로는 출시 때 돋보이기 어려울 수 있습니다.`,
      o: [['목표를 올린다', () => '목표 품질 +4, 남은 개발 25% 증가', (G, c) => { c.dev.target += 4; c.dev.need *= 1.25; c.dev.prog /= 1.25; return '목표를 올렸습니다'; }], ['출시를 앞당긴다', () => '진척 +15%, 완성도 −3', (G, c) => { c.dev.prog = Math.min(0.99, c.dev.prog + 0.15); c.dev.z -= 3; return '출시를 서두릅니다'; }], ['계획을 유지한다', () => '흔들리지 않는다', () => '']], def: 2 },
    demand: { cd: 12, urg: '전략', on: (G, c, x) => (x.tp && (x.K.dm || 1) >= 1.03 && (c.lost > 0.01 || (x.f && c.cap > 0 && x.f.units / c.cap > 0.85)) ? {} : null), title: (c, x) => `${x.mk.ko} 수요 급증 — 얼마나 키울 것인가`,
      body: (c, x) => `경기 호조로 시장 수요가 평소보다 ${pc((x.K.dm || 1) - 1)} 늘었습니다. ${c.name}의 가동률은 ${pc(x.f && c.cap ? x.f.units / c.cap : 0)}${c.lost > 0.01 ? `, 설비가 모자라 수요의 ${pc(c.lost)}를 놓쳤습니다` : ''}. 지금 증설하면 완공까지 ${x.mk.lead}개월, 경기가 꺾이면 설비가 남습니다.`,
      o: [['크게 증설한다', (c, x) => { const u = Math.ceil(Math.max(c.cap * 0.5, x.U * 0.005)); return `생산능력 +${u.toLocaleString(KO)} — ${big(MM.bizCapCost(c, null, u))}원`; }, (G, c, x) => MM.bizCapex(G, c.id, Math.ceil(Math.max(c.cap * 0.5, x.U * 0.005))).msg, (c, x) => (MM.bizCapCost(c, null, Math.ceil(Math.max(c.cap * 0.5, x.U * 0.005))) > c.cash ? '법인 현금 부족' : '')],
        ['가격을 올린다', () => '전 제품 가격 +7%', (G, c) => (price(c, 1.07), '가격을 7% 올렸습니다')], ['그대로 둔다', () => '경기는 돌아온다', () => '']], def: 2 },
    vcoffer: { cd: 12, urg: '전략', on: (G, c, x) => { if (c.listed || c.fin.length < 12 || c.m - c.lastRound < 12) return null; const p6 = ttm(c, 'rev', 6, 6); return p6 > 0 && ttm(c, 'rev', 6) / p6 > 1.25 && x.R.chance(0.2) ? { pre: rnd((MM.bizValue(G.P, G.M, c, 1) * 1.15) / 1e7) * 1e7, by: x.R.pick(['그로스캐피탈', '한강파트너스', '미래성장펀드']) } : null; }, title: (c, x, s) => `${s.by}의 투자 제안`,
      body: (c, x, s) => `매출이 반년 새 ${pc(ttm(c, 'rev', 6) / ttm(c, 'rev', 6, 6) - 1)} 늘자 ${s.by}가 먼저 찾아왔습니다. 투자 전 기업가치 ${big(s.pre)}원. 내 지분은 지금 ${pc(MM.bizStake(c), 1)}, 법인 현금은 ${big(c.cash)}원(${x.runTxt})입니다. 받은 돈은 회사 돈이지 내 돈이 아닙니다.`,
      o: [['지분 20%를 내주고 받는다', (c, x, s) => `${big(s.pre * 0.25)}원 유치 · 내 지분 ${pc(MM.bizStake(c) * 0.8, 1)}`, (G, c, x, s) => raiseAt(G, c, s.pre, 0.2, s.by)], ['10%만 받는다', (c, x, s) => `${big(s.pre / 9)}원 유치 · 내 지분 ${pc(MM.bizStake(c) * 0.9, 1)}`, (G, c, x, s) => raiseAt(G, c, s.pre, 0.1, s.by)],
        ['더 높은 가치를 요구한다', () => '기업가치 +15% — 결렬될 수 있다', (G, c, x, s) => (x.R.chance(0.4) ? raiseAt(G, c, rnd(s.pre * 1.15), 0.2, s.by) : (c.lastRound = c.m, `${s.by}가 제안을 거뒀습니다. 당분간 투자 유치가 어렵습니다`))], ['거절한다', () => '지분을 지킨다', () => '']], def: 3 },
    bigorder: { cd: 18, urg: '전략', on: (G, c, x) => (x.tp && x.share >= 0.02 && x.share <= 0.2 && x.R.chance(0.06) ? {} : null), title: (c, x) => `대형 고객의 독점 공급 제안`,
      body: (c, x) => `대형 고객사가 「${x.tp.name}」을 대량으로 쓰겠다며 독점 공급을 제안했습니다. 조건은 가격 10% 인하입니다. 유통망이 단숨에 넓어지지만(인지도 ${pc(x.tp.reach)}), 마진 ${pc(x.margin)}에서 10%가 깎이고 설비 가동률은 ${pc(x.f && c.cap ? x.f.units / c.cap : 0)}입니다.`,
      o: [['독점 조건으로 수락한다', () => '주력 제품 가격 −10%, 인지도 +20%p, 브랜드 +4', (G, c, x) => { x.tp.price = rnd(x.tp.price * 0.9); x.tp.reach = Math.min(1, x.tp.reach + 0.2); c.B = Math.min(100, c.B + 4); return '독점 공급 계약을 맺었습니다'; }],
        ['비독점으로 역제안한다', () => '가격 유지, 성사되면 인지도 +10%p — 반반', (G, c, x) => (x.R.chance(0.5) ? ((x.tp.reach = Math.min(1, x.tp.reach + 0.1)), '비독점 계약이 성사됐습니다') : '고객사가 거절했습니다')], ['거절한다', () => '가격을 지킨다', () => '']], def: 2 },
    decline: { cd: 12, urg: '전략', on: (G, c, x) => (x.tp && x.tp.st === '쇠퇴' && !c.dev ? {} : null), title: (c, x) => `주력 제품 「${x.tp.name}」의 쇠퇴`,
      body: (c, x) => `「${x.tp.name}」의 상대 품질이 ${(x.tp.Q - x.K.T).toFixed(0)}까지 내려왔고 매출이 정점의 ${pc(x.tp.rev / Math.max(1, ...x.tp.hist))} 수준입니다. 후속 제품이 없습니다. 법인 현금 ${big(c.cash)}원(${x.runTxt}).`,
      o: [['후속 제품을 개발한다', (c, x) => `목표 품질 +4, 월 ${big(x.b0)}원`, (G, c, x) => MM.bizDevStart(G, c.id, { name: c.name + ' ' + (c.pseq + 2), delta: 4, budget: x.b0, risk: 'safe' }).msg, c => (c.prods.filter(p => p.alive).length >= 3 ? '제품 수 한도' : '')],
        ['가격을 내려 수명을 늘린다', () => '주력 제품 가격 −12%', (G, c, x) => { x.tp.price = rnd(x.tp.price * 0.88); return '가격을 내렸습니다'; }], ['마케팅으로 버틴다', () => '마케팅비 1.5배', (G, c, x) => { c.mktg = rnd(Math.max(c.mktg * 1.5, x.m0 * 0.2)); return '마케팅비를 늘렸습니다'; }], ['그대로 둔다', () => '수확만 한다', () => '']], def: 3 },
    poach: { cd: 12, urg: '전략', on: (G, c, x) => { const r = Object.keys(c.execs).find(k => c.execs[k] && !c.execs[k].self && c.execs[k].ab >= 70 && c.execs[k].q >= 3 && !c.execs[k].ask); return r && x.R.chance(0.05) ? { role: r, nm: x.K.npc.length ? x.R.pick(x.K.npc).name : '경쟁사' } : null; }, title: (c, x, s) => `${MM.jo(s.nm, '이', '가')} ${c.execs[s.role].name} ${MM.BIZ_ROLES[s.role].ko}에게 영입 제안`,
      body: (c, x, s) => { const e = c.execs[s.role]; return `경쟁사 ${MM.jo(s.nm, '이', '가')} ${MM.BIZ_ROLES[s.role].ko} ${e.name}(능력 ${e.ab}, 연봉 ${big(e.sal)}원)을 데려가려 합니다. 붙잡으려면 돈이나 지분이 듭니다. 보내면 그 자리는 공석이 되고 상대는 강해집니다.`; },
      o: [['연봉을 20% 올려 붙잡는다', (c, x, s) => `연봉 ${big(c.execs[s.role].sal * 1.2)}원`, (G, c, x, s) => { const e = c.execs[s.role]; e.sal = rnd((e.sal * 1.2) / 1e5) * 1e5; e.q = 0; return `${MM.jo(e.name, '이', '가')} 남기로 했습니다`; }],
        ['지분 1%를 준다', c => `신주 발행 — 내 지분 ${pc(MM.bizStake(c), 1)} → ${pc(MM.bizStake(c) / 1.01, 1)}`, (G, c, x, s) => { const n = Math.floor(c.shares * 0.01), e = c.execs[s.role]; c.shares += n; c.inv.push({ name: '임직원', sh: n, d: G.M.day, amt: 0 }); e.trait = 'loyal'; e.q = 0; return `${e.name}에게 주식을 줬습니다. 이제 쉽게 떠나지 않습니다`; }],
        ['보내 준다', () => '자리는 공석, 경쟁사 품질 +2', (G, c, x, s) => { const e = c.execs[s.role], n = x.K.npc.find(v => v.name === s.nm); c.execs[s.role] = null; if (n) n.Q += 2; return `${MM.jo(e.name, '이', '가')} ${(w => { const c = w.charCodeAt(w.length - 1), j = c >= 0xac00 && c <= 0xd7a3 ? (c - 0xac00) % 28 : 0; return w + (j && j !== 8 ? '으로' : '로'); })(s.nm)} 옮겼습니다`; }]], def: 2 },
    npcissue: { cd: 12, urg: '운영', on: (G, c, x, ev) => { const e = ev.find(b => b.type === 'npcissue' && b.mk === c.mk); return e && x.tp ? { nm: e.name } : null; }, title: (c, x, s) => `경쟁사 ${s.nm}의 악재 — 기회로 쓸 것인가`,
      body: (c, x, s) => `MARKET에 상장된 경쟁사 ${s.nm}에 악재가 터져 브랜드가 흔들립니다. ${c.name}의 브랜드는 ${c.B.toFixed(0)}, 점유율은 ${pc(x.share, 1)}입니다.`,
      o: [['비교 광고로 고객을 데려온다', (c, x) => `일회성 ${big(x.m0 * 0.6)}원 — 브랜드 +6, 인지도 +5%p`, (G, c, x) => { spend(c, x.m0 * 0.6); c.B = Math.min(100, c.B + 6); x.ps.forEach(p => (p.reach = Math.min(1, p.reach + 0.05))); return '비교 광고를 집행했습니다'; }, (c, x) => (c.cash < x.m0 * 0.6 ? '법인 현금 부족' : '')], ['가격을 올린다', () => '전 제품 가격 +5%', (G, c) => (price(c, 1.05), '가격을 5% 올렸습니다')], ['조용히 둔다', () => '남의 불행에 기대지 않는다', () => '']], def: 2 },
    acq: { cd: 18, urg: '전략', on: (G, c, x) => { if (c.listed || x.stg.k === 'startup' || (c.rehab && !c.rehab.ok) || !x.R.chance(0.06)) return null; const o = MM.bizSaleOffer(G, c.id); return o && !o.no && !o.sick ? { by: o.by } : null; }, title: (c, x, s) => `${s.by}의 인수 제안`,
      body: (c, x, s, G) => { const o = MM.bizSaleOffer(G, c.id); return `경쟁사 ${MM.jo(s.by, '이', '가')} ${MM.jo(c.name, '을', '를')} 통째로 사겠다고 합니다. 제시 가격 ${big(o.price)}원 — 내 지분 ${pc(MM.bizStake(c), 1)}의 몫은 수수료를 떼고 ${big(o.mine)}원이며 바로 투자 계좌로 들어옵니다. 팔면 회사는 내 손을 떠나고, 계속 키우면 더 큰 가치가 될 수도 아닐 수도 있습니다.`; },
      o: [['제안을 받아들인다', (c, x, s, G) => `내 몫 ${big(MM.bizSaleOffer(G, c.id).mine)}원 회수`, (G, c) => MM.bizSell(G, c.id).msg], ['값을 15% 더 부른다', () => '성사 가능성 40% — 결렬되면 제안은 사라진다', (G, c, x) => (x.R.chance(0.4) ? MM.bizSell(G, c.id, 1.15).msg : '상대가 제안을 거뒀습니다')], ['거절한다', () => '내 회사는 내가 키운다', () => '']], def: 2 },
    saturate: { cd: 18, urg: '전략', on: (G, c, x) => (x.stg.k === 'leader' && x.share >= 0.25 && c.fin.length >= 24 && ttm(c, 'rev') < ttm(c, 'rev', 12, 12) * 1.08 ? {} : null), title: (c, x) => `${x.mk.ko} 시장의 1위 — 다음 성장은 어디서 오는가`,
      body: (c, x) => `${c.name}의 점유율은 ${pc(x.share, 1)}이고 매출 성장은 연 ${pc(ttm(c, 'rev') / ttm(c, 'rev', 12, 12) - 1)}로 느려졌습니다. 지금 시장에서 더 빼앗아 올 몫은 많지 않습니다. 시장 수준을 크게 뛰어넘는 제품은 시장 자체를 넓히지만 비싸고 실패할 수 있습니다. 법인 현금 ${big(c.cash)}원.`,
      o: [['시장을 넓힐 혁신 제품에 건다', (c, x) => `목표 품질 +10 · 공격적 개발 · 월 ${big(x.b0 * 1.5)}원`, (G, c, x) => MM.bizDevStart(G, c.id, { name: c.name + ' X' + (c.pseq + 1), delta: 10, budget: x.b0 * 1.5, risk: 'bold' }).msg, c => (c.dev ? '이미 개발 중' : c.prods.filter(p => p.alive).length >= 3 ? '제품 수 한도' : '')],
        ['가격을 올려 수익을 거둔다', () => '전 제품 가격 +6%', (G, c) => (price(c, 1.06), '가격을 6% 올렸습니다')], ['번 돈을 주주에게 돌려준다', c => `이익잉여금의 20% 배당 — 총 ${big(Math.max(0, Math.min(c.retained, c.cash)) * 0.2)}원`, (G, c) => MM.bizDividend(G, c.id, Math.floor(Math.min(c.retained, c.cash) * 0.2)).msg, c => (c.retained > 0 && c.cash > 0 ? '' : '배당할 이익 없음')],
        ['조직을 가볍게 한다', () => '인력 감축 — 12개월 운영비 −25%', (G, c) => MM.bizLayoff(G, c.id).msg, c => (c.lean > c.m ? '이미 긴축 중' : '')], ['지금 방식을 유지한다', () => '', () => '']], def: 4 },
    divask: { cd: 12, urg: '운영', on: (G, c, x) => (c.listed && c.m % 12 === 0 && c.retained > 0 && x.burn <= 0 && c.cash > c.retained * 0.5 && c.m - c.lastDiv >= 3 ? { amt: Math.floor(Math.min(c.retained, c.cash) * 0.3) } : null), title: c => `기관투자자, ${c.name}에 배당 확대 요구`,
      body: (c, x, s) => `이익잉여금 ${big(c.retained)}원, 현금 ${big(c.cash)}원을 쌓아 둔 ${c.name}에 기관투자자들이 배당을 요구합니다. 배당하면 내 몫(지분 ${pc(MM.bizStake(c), 1)})은 세후 현금으로 들어오지만 회사의 투자 여력은 줄어듭니다. 거절하면 주가가 실망으로 내립니다.`,
      o: [['요구대로 배당한다', (c, x, s) => `총 ${big(s.amt)}원`, (G, c, x, s) => MM.bizDividend(G, c.id, s.amt).msg], ['절반만 배당한다', (c, x, s) => `총 ${big(s.amt / 2)}원`, (G, c, x, s) => MM.bizDividend(G, c.id, Math.floor(s.amt / 2)).msg],
        ['성장 투자를 이유로 거절한다', () => '주가 −3%', (G, c) => { const dy = W_(G.P).dyn[c.tick], a = G.M.assets[c.tick]; if (dy && a) { dy.last = a.last = c.listed.last = Math.max(1, rnd(dy.last * 0.97)); dy.c[dy.c.length - 1] = dy.last; dy.l[dy.l.length - 1] = Math.min(dy.l[dy.l.length - 1], dy.last); } return '배당을 거절했습니다 — 주가가 내렸습니다'; }]], def: 2 }
  };
  if (MM.TAL_CARDS) Object.assign(CARDS, MM.TAL_CARDS); if (MM.TECH_CARDS) Object.assign(CARDS, MM.TECH_CARDS); if (MM.MA_CARDS) Object.assign(CARDS, MM.MA_CARDS); if (MM.GEN_CARDS) Object.assign(CARDS, MM.GEN_CARDS);            // 인재 사건(talent.js)
  const ORDER = ['raid', 'rehabplan', 'cashlow', 'turnaround', 'debtre', 'rivalpoach', 'indep', 'patent', 'discovery', 'execraise', 'defect', 'pricecut', 'rivalenter', 'devmore', 'rivaltech', 'demand', 'vcoffer', 'bigorder', 'decline', 'poach', 'gem', 'nomgmt', 'clash', 'ownlab', 'acq', 'saturate', 'breakthrough', 'gproc', 'gvar', 'resdelay', 'patbuy', 'npcissue', 'divask'].filter(k => CARDS[k]);
  function build(G, c, k, s, x) { const C = CARDS[k]; return { id: ++G.P.decSeq, k: 'b_' + k, bk: k, biz: c.id, d: G.M.day, def: typeof C.def === 'function' ? C.def(c, x, s, G) : C.def, urg: C.urg, due: 1e9, s, stg: x.stg.ko, title: C.title(c, x, s, G), body: C.body(c, x, s, G), opts: C.o.map(o => ({ ko: typeof o[0] === 'function' ? o[0](c, x, s, G) : o[0], d: o[1](c, x, s, G), dis: o[3] ? o[3](c, x, G) : '' })) }; }
  function trigger(G, evs) {
    const { M, P } = G; if (P.pend) return null;
    for (const c of MM.ensureBiz(P).cos) { if (c.owner !== 'me' || c.dead || MM.coNoProd(c) || c.m < 2 || (c.bLast != null && c.m - c.bLast < 2)) continue; c.bcd = c.bcd || {}; const x = ctx(G, c); x.R = MM.rng(h32(M.seed, c.id, c.m, 'board'));
      for (const k of ORDER) { const C = CARDS[k]; if (c.bcd[k] != null && c.m - c.bcd[k] < C.cd / MM.bizRules(P).evt) continue; const s = C.on(G, c, x, evs); if (!s) continue; return build(G, c, k, s, x); } }
    return null;
  }
  const snapOf = (G, c) => { const f = c.fin[c.fin.length - 1]; return { rev: f ? f.rev : 0, ni: f ? f.ni : 0, share: f ? f.share : 0, cash: c.cash, val: MM.bizValue(G.P, G.M, c) }; };
  const dec0 = MM.decide;
  MM.decide = function (G, i) {
    const { M, P } = G, D = P.pend; if (!D || !D.biz) return dec0(G, i); const c = MM.ensureBiz(P).cos.find(x => x.id === D.biz), C = CARDS[D.bk];
    if (!c || c.dead) { P.pend = null; return { ok: true, msg: '회사가 이미 정리됐습니다', msgs: [], out: [] }; } if (!D.opts[i] || D.opts[i].dis) return { ok: false, msg: D.opts[i] ? D.opts[i].dis : '선택지가 없습니다.' };
    const x = ctx(G, c); x.R = MM.rng(h32(M.seed, c.id, D.id, 'pick', i)); const base = snapOf(G, c), pr0 = x.ps.map(p => p.price), ex0 = Object.keys(c.execs).map(r => c.execs[r]), msg = C.o[i][2](G, c, x, D.s) || '';
    x.ps.forEach((p, j) => { if (Math.abs(p.price / pr0[j] - 1) >= 0.05) MM.bizEmit(G, c, 'price', { name: p.name, from: pr0[j], to: p.price }); }); Object.keys(c.execs).forEach((r, j) => { if (ex0[j] && !c.execs[r] && !Object.values(c.execs).some(e => e && e.name === ex0[j].name) && !(W_(P).wev || []).some(e => e.type === 'exec' && e.cid === c.id && e.name === ex0[j].name)) MM.bizEmit(G, c, 'exec', { name: ex0[j].name, role: MM.BIZ_ROLES[r].ko }); });
    if (c.dead) c.flaw = null; c.bcd = c.bcd || {}; c.bcd[D.bk] = c.m; c.bLast = c.m; c.log.push({ d: M.day, t: 'gold', m: `경영 결정 — ${D.title}: ${D.opts[i].ko}` }); if (c.log.length > 60) c.log.shift();
    P.decs.push({ id: D.id, k: D.k, biz: c.id, cname: c.name, d: D.d, sym: null, title: D.title, body: D.body, urg: D.urg, opts: D.opts.map(o => o.ko), pick: i, due: 1e9, res: null, base, track: [], m0: c.m, note: msg }); if (P.decs.length > 40) P.decs.shift();
    P.decLast = M.day; P.pend = null; if (MM.talSync) MM.talSync(G); return { ok: true, msg: `결정: ${D.opts[i].ko}`, msgs: msg ? [msg] : [], out: [] };   // 결정으로 사람이 떠났으면 그 자리에서 정리한다
  };
  /* 결정 뒤 1·3·6개월의 실제 경과를 기록한다(다른 선택의 결과는 계산하지 않는다) */
  function follow(G, out) {
    const { M, P } = G, B = MM.ensureBiz(P);
    for (const D of P.decs) { if (!D.biz || D.done) continue; const c = B.cos.find(x => x.id === D.biz), at = [1, 3, 6][D.track.length]; if (!c || c.dead) { D.track.push({ m: c ? c.m - D.m0 : 0, dead: 1 }); D.done = 1; continue; }
      if (c.m - D.m0 >= at) { D.track.push(Object.assign({ m: at }, snapOf(G, c))); if (D.track.length === 3) { D.done = 1; D.seen = 0; out.push({ t: 'gold', k: 'dec', did: D.id, m: `[${c.name}] 경영 결정 6개월 경과 보고 — ${D.title}` }); } } }
    for (const c of B.cos) { if (c.dead) continue; if (c._vm !== c.m) { c._vm = c.m; (c.vh = c.vh || []).push({ m: c.m, v: rnd(MM.bizValue(P, M, c)), s: +MM.bizStake(c).toFixed(4) }); if (c.vh.length > 132) c.vh.shift(); }                     // 후속 사건: 결함을 안고 출시한 제품의 리콜
      if (c.flaw) { const p = c.prods.find(q => q.alive && q.name === c.flaw); if (p && p.age >= 2 && MM.rng(h32(M.seed, c.id, c.m, 'recall')).chance(0.15)) { const cost = rnd(p.rev * 2); c.oneoff = (c.oneoff || 0) + cost; c.B = Math.max(0, c.B - 10); c.flaw = null; const n = news(G, c, 'recall', `${c.name}, 「${p.name}」 리콜 — 비용 ${big(cost)}원`, `출시 전 발견된 결함이 문제가 됐습니다. ${facts(G, c)}`, 2); c.log.push({ d: M.day, t: 'bad', m: `「${p.name}」 리콜 — 비용 ${big(cost)}원, 브랜드 −10` }); if (c.owner === 'me') out.push({ t: 'bad', k: 'biz', bid: c.id, nid: n.id, pause: 1, m: `[${c.name}] 「${p.name}」 리콜 — 출시 전 결함을 안고 간 결정의 결과입니다` }); } else if (p && p.age > 8) c.flaw = null; }
      // 분기 실적·점유율 기사(상장사, 그리고 내 회사)
      if (c._nm !== c.m && c.m > 0 && c.m % 3 === 0 && c.fin.length >= 3 && (c.listed || c.owner === 'me')) { c._nm = c.m; const q = ttm(c, 'rev', 3), n = ttm(c, 'ni', 3), py = c.fin.length >= 15 ? ttm(c, 'rev', 3, 12) : 0; if (q > 0) news(G, c, 'earn', `${c.name} 분기 매출 ${big(q)}원${py > 0 ? `(전년 동기 대비 ${q >= py ? '+' : ''}${pc(q / py - 1)})` : ''}, 순이익 ${big(n)}원`, facts(G, c), 1); }
      const sh = c.fin.length ? c.fin[c.fin.length - 1].share : 0; c.st = c.st || {}; for (const t of [0.1, 0.2, 0.3]) { const key = 'sh' + t * 100; if (sh >= t && !c.st[key]) { c.st[key] = 1; const n = news(G, c, 'share', `${c.name}, ${MK(c.mk).ko} 시장 점유율 ${pc(t)} 돌파`, facts(G, c), 2); if (c.owner === 'me') { W_(P).chron.push({ d: M.day, w: 'me', m: n.head, t: 'launch', eid: n.id }); out.push({ t: 'gold', k: 'biz', bid: c.id, nid: n.id, m: n.head }); } } } }
  }

  /* ═════════ 기업 지표: 기존 상장기업과 같은 정의. 정의되지 않으면 null(N/A) ═════════ */
  MM.coMetrics = function (G, c) {
    const { M, P } = G, f = c.fin, n = f.length, full = n >= 12, t = (k, m, off) => ttm(c, k, m, off), eq = c.paidIn + c.retained, rev12 = n ? t('rev') : 0, ni12 = n ? t('ni') : 0, opOf = (m, off) => ['cogs', 'sga', 'mktg', 'rd', 'sal', 'over', 'dep'].reduce((s, k) => s - t(k, m, off), t('rev', m, off));
    const px = c.listed ? c.listed.last : null, cap = c.listed ? px * c.shares : null, eq0 = n >= 13 ? f[n - 13].eq : null, avgEq = eq0 != null ? (eq + eq0) / 2 : eq, prev = n >= 24 ? t('rev', 12, 12) : 0, div12 = (c.divLog || []).filter(d => c.m - d.m < 12).reduce((s, d) => s + d.amt, 0), burn = n >= 3 ? -(t('ni', 3) + t('dep', 3)) / 3 : 0;
    return { px, cap, shares: c.shares, eq, rev12, ni12, op12: n ? opOf(12, 0) : 0, full, val: MM.bizValue(P, M, c), per: cap != null && full && ni12 > 0 ? cap / ni12 : null, pbr: cap != null && eq > 0 ? cap / eq : null, psr: cap != null && full && rev12 > 0 ? cap / rev12 : null, roe: full && avgEq > 0 ? ni12 / avgEq : null, opm: full && rev12 > 0 ? opOf(12, 0) / rev12 : null,
      growth: prev > 0 ? rev12 / prev - 1 : null, div12, divY: cap != null && cap > 0 ? div12 / cap : null, debtR: eq > 0 ? c.debt / eq : null, burn, run: burn > 0 ? c.cash / burn : null, share: n ? f[n - 1].share : 0, stake: MM.bizStake(c) };
  };
  /* 분기별 손익과 현금흐름(월 결산을 석 달씩 묶는다). 현금흐름: 영업 = 순이익+감가상각, 투자 = −설비투자, 재무 = 나머지(차입·증자·배당) */
  MM.coQuarters = function (c, k) { const f = c.fin, out = []; for (let e = f.length; e - 3 >= 0 && out.length < (k || 8); e -= 3) { const q = f.slice(e - 3, e), s = key => q.reduce((a, x) => a + x[key], 0), p = f[e - 4] || null, op = s('rev') - s('cogs') - s('sga') - s('mktg') - s('rd') - s('sal') - s('over') - s('dep'), L = q[2];
      const cfo = s('ni') + s('dep'), cfi = p ? -(L.ppe - p.ppe + s('dep')) : null, cff = p ? L.cash - p.cash - cfo - cfi : null; out.push({ m: L.m, d: L.d, rev: s('rev'), op, ni: s('ni'), cash: L.cash, ppe: L.ppe, debt: L.debt, eq: L.eq, share: L.share, cfo, cfi, cff }); } return out.reverse(); };
  /* 경영 위험: 공개된 회사 상태에서만 뽑는다 */
  MM.coRisks = function (G, c) { const K = c.mkt, m = MM.coMetrics(G, c), ps = act(c), tp = ps.slice().sort((a, b) => b.rev - a.rev)[0], out = [], vac = MM.BIZ_CORE.filter(r => !c.execs[r]).map(r => MM.BIZ_ROLES[r].ko);
    if (m.run != null) out.push([m.run < 6 ? 'bad' : 'warn', `현금 소진 — 지금 속도라면 약 ${m.run.toFixed(1)}개월 치 현금`]); const noP = MM.coNoProd(c); if (ps.length === 1) out.push(['warn', `매출이 제품 하나(「${tp.name}」)에 달려 있습니다`]); if (!ps.length && !noP) out.push(['bad', '판매 중인 제품이 없습니다']);
    if (c.kind === 'store' && MM.sbOfCo) { const b = MM.sbOfCo(G.P, c), x = b ? MM.sbView(G).find(v => v.b === b) : null; if (x) { if (x.u.profit < 0) out.push(['bad', '직영점 한 곳이 지금 조건에서 적자입니다']); if (b.inc > 0) out.push(['warn', `위생·서비스 사고 수습 중 (${b.inc}개월 남음)`]); if (b.fz && x.f.margin < 0) out.push(['warn', '가맹점이 적자입니다 — 적자가 이어지면 문을 닫습니다']); if (x.crowd > 0.25) out.push(['', `업종 경쟁이 심합니다 (포화 ${Math.round(x.crowd * 100)}%)`]); } }   /* 점포 법인(8.6): 공개된 점포 상태에서 뽑는다 */
    if (tp && tp.Q - K.T < 0) out.push(['warn', `주력 제품이 시장 기술 수준보다 ${(K.T - tp.Q).toFixed(0)} 뒤처져 있습니다${c.dev ? ' (후속 개발 중)' : ' — 후속 개발 없음'}`]); if (m.debtR != null && m.debtR > 1) out.push(['warn', `부채가 자기자본의 ${m.debtR.toFixed(1)}배`]); if (m.eq <= 0) out.push(['bad', '자본잠식']);
    if (vac.length && !noP) out.push(['', `임원 공석: ${vac.join(', ')}`]); if (K.npc.some(x => x.war > 0)) out.push(['warn', '시장에서 가격 인하 경쟁이 진행 중입니다']); if (c.lost > 0.02) out.push(['', `생산능력 부족으로 수요의 ${pc(c.lost)}를 놓치고 있습니다`]);
    if (c.listed && c.listed.lock > G.M.day) out.push(['', `대주주 보호예수 — ${MM.dateOf(c.listed.lock)}까지 창업자 지분 매각 제한`]); if (m.stake >= 0.5) out.push(['', `창업자 지분 ${pc(m.stake)} — 의사결정이 한 사람에게 집중`]); return out; };

  /* ═════════ 부문별 순위 ═════════ */
  MM.ranks = function (G) {
    const { M, P } = G, rk = MM.rank(P, M), B = MM.ensureBiz(P), of = k => B.cos.filter(c => c.owner === k), name = x => (x.me ? '나' : x.ko);
    const cum = k => of(k).reduce((s, c) => s + c.retained + (c.divAll || 0), 0), dv = k => of(k).reduce((s, c) => s + (c.divLog || []).filter(d => c.m - d.m < 12).reduce((a, d) => a + d.own, 0), 0), bz = x => (x.me ? MM.wealth(P, M).biz : x.biz || 0);
    const mkL = (ko, note, val, fmt, has) => ({ ko, note, rows: rk.byNw.map(x => ({ who: name(x), me: !!x.me, k: x.k, v: val(x) })).filter(r => !has || has(r)).sort((a, b) => (b.v == null ? -1e18 : b.v) - (a.v == null ? -1e18 : a.v)), fmt });
    return { nw: mkL('종합 순자산', '금융자산 + 기업 지분(상장은 시가, 비상장은 추정 가치) + 기타 자산', x => x.nw, 'won'), inv: mkL('금융투자 성과', '투자 계좌의 시간가중 수익률 — 추가 납입금과 기업 지분 가치는 들어가지 않는다', x => x.ret, 'pct'), biz: mkL('기업가치', '보유한 회사 지분의 가치', bz, 'won'),
      mgmt: mkL('기업 경영 성과', '세운 회사들이 설립 이후 벌어들인 누적 순이익(배당으로 내보낸 몫 포함)', x => (of(x.k).length ? cum(x.k) : null), 'won'), cash: mkL('기업 배당 현금흐름', '최근 12개월 동안 자기 회사에서 실제로 받은 배당(세후)', x => (of(x.k).length ? dv(x.k) : null), 'won'), risk: mkL('위험조정 투자 성과', '투자 계좌의 샤프 비율', x => x.sharpe, 'num'),
      tech: mkL('특허 가치', '보유한 회사들이 가진 특허를 지금 팔면 받을 값의 합', x => (MM.patValue ? of(x.k).reduce((s, c) => s + (c.dead ? 0 : (c.pats || []).reduce((a, p) => a + MM.patValue(G, c, p), 0)), 0) : 0), 'won') };
  };

  /* ═════════ 하루 진행 ═════════ */
  const adv0 = MM.advance;
  MM.advance = function (G) {
    const { M, P } = G, B = MM.ensureBiz(P), ms = {}; B.cos.forEach(c => (ms[c.id] = c.m)); G.bev = []; const res = adv0(G), evs = G.bev || [], out = []; G.bev = [];
    const ticked = B.cos.some(c => ms[c.id] !== undefined && c.m !== ms[c.id]); if (!ticked) return res;
    follow(G, out); const card = trigger(G, evs);
    if (card) { const c = B.cos.find(x => x.id === card.biz), pol = c.bpol || 'all';                       // 회사별 대응 방침: all 모두 묻기 · key 긴급·전략만 · auto 전부 기본 대응
      const ceo = c.auto && c.auto.on && c.execs.CEO; if (pol === 'auto' || ((pol === 'key' || ceo) && card.urg === '운영')) { P.pend = card; MM.decide(G, card.def); const D = P.decs[P.decs.length - 1]; if (D && D.id === card.id) D.auto = 1; out.push({ t: '', k: 'dec', did: card.id, m: `[${c.name}] ${ceo && pol !== 'auto' ? 'CEO ' + MM.jo(c.execs.CEO.name, '이', '가') + ' 처리' : '기본 대응으로 처리'} — ${card.title}: ${card.opts[card.def].ko}` }); }
      else { P.pend = card; res.dec = card; res.pause = true; } }
    if (out.length) { res.out.push(...out); P.alerts = P.alerts.concat(out.map(e => ({ d: M.day, t: e.t, m: e.m, bid: e.nid ? null : e.bid || null, nid: e.nid || null, did: e.did || null }))).slice(-40); if (out.some(e => e.pause)) res.pause = true; }
    return res;
  };
  MM.boardCard = (G, c, k, s) => build(G, c, k, s, Object.assign(ctx(G, c), { R: MM.rng(1) }));   // 검증용: 조건을 건너뛰고 카드를 만든다(게임 화면에서는 쓰지 않는다)
  MM.BOARD_KEYS = ORDER; MM.BOARD_CARDS = Object.keys(CARDS).length;
  MM.boardAdd = (k, C, first) => { CARDS[k] = C; if (first) ORDER.unshift(k); else ORDER.push(k); MM.BOARD_CARDS = Object.keys(CARDS).length; };
  MM.boardPrice = price; MM.boardSpend = spend; MM.BOARD_POL = [['all', '모두 묻기'], ['key', '긴급·전략만'], ['auto', '전부 기본 대응']];
  MM.bizPolicy = function (G, id, v) { const c = MM.ensureBiz(G.P).cos.find(x => x.id === id && x.owner === 'me'); if (!c || !MM.BOARD_POL.some(p => p[0] === v)) return { ok: false, msg: '설정할 수 없습니다.' }; c.bpol = v; return { ok: true, msg: '경영 결정 방침을 바꿨습니다' }; };
  const seen0 = MM.decSeen; MM.decSeen = function (G, id) { const D = G.P.decs.find(x => x.id === id); if (D && D.biz) { const out = []; if (D.done && !D.seen) { D.seen = 1; MM.addXP(G, 8, '경영 결정 복기', out); } return out; } return seen0(G, id); };
})(typeof window !== 'undefined' ? window : globalThis);
