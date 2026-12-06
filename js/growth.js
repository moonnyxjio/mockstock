/* MARKET MASTERS — 통합 성장 시스템 (PRE-LAUNCH D · E, 2026-12-06 성장 시스템 세션)
   공통 레벨(P.lv · P.xp, 기존 그대로) + 분야별 숙련도 8개 + 성과 기록(래더) + 칭호 + 목표 · 해금 안내.
   원칙
   - 경험치는 행동 횟수가 아니라 게임 상태에 남은 실제 성과에서 나온다. 기록은 단계마다 한 번(최초 달성)만 준다 — 끝이 있다.
   - 해마다 이어지는 성과(흑자 유지 등)는 분야마다 연 상한이 있다. 구매 · 클릭 · 시간 진행만으로는 쌓이지 않는다.
   - 기존 투자 경험치(결산 · 실현 · 리서치 · 예측 · 복기 · 도전과제)는 손대지 않고, 공통 레벨에 들어간 양을 분야로 나눠 적는다.
   - 다른 엔진은 고치지 않고 읽기만 한다. 감싸는 것: MM.advance · MM.addXP · MM.grant · MM.newGame.
   - 저장: P.gx 한 키. 저장 형식(fmt)은 바꾸지 않는다(저장 P0 R-01과 독립). P.gx가 없는 옛 저장은 처음 진행할 때 지금 상태로 한 번 소급한다. */
(function (root) {
  const MM = root.MM, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), rnd = Math.round;
  const big = v => (MM.UI && MM.UI.F ? MM.UI.F.big(v) : String(rnd(v)));

  /* ── 분야 */
  const DOMS = [
    { k: 'inv', en: 'INVESTOR', ko: '투자', d: '금융 투자 성과 — 결산 · 실현 이익 · 리서치 · 예측 · 복기', nav: 'market', ep: '투자 감각을 지닌', ranks: ['초보 투자자', '노련한 투자자', '시장의 큰손', '시장의 승부사', '전설적인 투자자'] },
    { k: 'ent', en: 'ENTREPRENEUR', ko: '창업', d: '개인사업 · 점포 · 창업 — 살아남고 이익을 내고 키운 사업', nav: 'business', ep: '사업가 기질의', ranks: ['동네 사장님', '골목의 강자', '연쇄 창업가', '프랜차이즈 제왕', '자수성가의 신화'] },
    { k: 'exe', en: 'EXECUTIVE', ko: '경영', d: '기업 경영 · 상장 · 조직 · 비서실 — 회사를 크게 오래 굴린 기록', nav: 'business', ep: '경영 수완의', ranks: ['초보 경영자', '중견기업 대표', '상장사 CEO', '그룹 총수', '재계의 거인'] },
    { k: 'str', en: 'STRATEGIST', ko: '전략', d: '인수합병 · 지주회사 · 라이벌 승부 · 패밀리오피스', nav: 'business', ep: '판을 읽는', ranks: ['수읽기 입문자', '노련한 협상가', '기업 사냥꾼', '판을 짜는 자', '자본의 설계자'] },
    { k: 'sch', en: 'SCHOLAR', ko: '학술', d: '연구개발 · 특허 · 기술 이전 · 대학 명성 · 논문', nav: 'academy', ep: '학구파', ranks: ['연구실 지망생', '현장 연구자', '발명가', '석학', '시대의 두뇌'] },
    { k: 'pat', en: 'PATRON', ko: '후원', d: '인재 영입 · 육성 · 졸업생 · 교육 기부', nav: 'academy', ep: '사람을 키우는', ranks: ['후원자', '인재 감별사', '멘토', '교육 재단가', '시대의 후견인'] },
    { k: 'soc', en: 'SOCIALITE', ko: '사교', d: '가까운 관계 · 오래 이어진 인연 · 면담 · 사회적 지위', nav: 'people', ep: '인맥 넓은', ranks: ['사교계 신입', '마당발', '사교계 인사', '명사', '사교계의 중심'] },
    { k: 'col', en: 'COLLECTOR', ko: '수집', d: '수집품 · 세트 완성 · 경매 낙찰 · 저택 시설 · 오래 지닌 소장품', nav: 'shop', ep: '수집가 기질의', ranks: ['수집 입문자', '안목 있는 수집가', '컬렉터', '명품 감정가', '전설의 컬렉터'] }
  ];
  const DK = DOMS.map(d => d.k), DOM = k => DOMS.find(d => d.k === k);
  MM.GX_DOMS = DOMS;
  const RANK_LV = [1, 3, 6, 10, 15], MAXLV = 20;
  const MNEED = l => 100 + 60 * l;   // 숙련도 l → l+1 에 필요한 경험치
  MM.gxLevel = function (x) { let l = 0; x = Math.max(0, x || 0); while (l < MAXLV && x >= MNEED(l)) { x -= MNEED(l); l++; } return { lv: l, x: rnd(x), need: l < MAXLV ? MNEED(l) : 0 }; };
  const rankOf = (d, lv) => { let i = -1; RANK_LV.forEach((r, j) => { if (lv >= r) i = j; }); return i < 0 ? null : d.ranks[i]; };

  /* 난이도: 오늘의 시드(daily.js XP_MULT)와 같은 비율. SANDBOX는 자본을 마음대로 정하므로 절반 */
  const DM = { casual: 0.8, tycoon: 0.8, normal: 1, genius: 1, wall: 1, hard: 1.2, realism: 1.2, sandbox: 0.5 };
  const dm = P => (DM[P.cfg && P.cfg.diff] == null ? 1 : DM[P.cfg.diff]);

  /* 공통 레벨 누적 경험치 — game.js MM.needXP(lv) = 80 + 40·lv */
  const cum = P => { const l = P.lv || 1; let s = 0; for (let i = 1; i < l; i++) s += MM.needXP(i); return s + (P.xp || 0); };

  /* ── 기존 경험치의 분야 귀속 */
  const WHY = { '승부': 'str', '추월': 'inv', '제보 판단': 'str', '경영 결정 복기': 'exe', '개인 연구실': 'sch' };
  const ACH_DOM = { found: 'ent', launch1: 'ent', profit1: 'exe', ipo1: 'exe', rehab1: 'exe', acq1: 'str', merge1: 'str', hold1: 'str', exit1: 'str', over3: 'str', duel3: 'str', rumor5: 'str', inv1: 'sch', pat1: 'sch', lic1: 'sch' };

  const addXP0 = MM.addXP, grant0 = MM.grant;   /* 원래 함수 — give()는 감싼 MM.addXP를 거치지 않는다(이중 귀속 방지) */
  /* ── 상태 */
  const fresh = P => ({ v: 1, m: Object.fromEntries(DK.map(k => [k, 0])), r: {}, y: {}, ly: {}, c: cum(P), pend: 0, log: [], t: {}, pick: null, retro: null });
  const has = P => P && P.gx && P.gx.v === 1;
  function ensure(G) {
    const P = G.P; if (has(P)) return P.gx;
    const X = (P.gx = fresh(P)), C = cum(P); let other = 0;
    for (const k in P.ach || {}) { const a = MM.ACH.find(x => x.k === k), dk = ACH_DOM[k]; if (a && dk) { X.m[dk] += a.xp; other += a.xp; } }
    X.m.inv += Math.max(0, C - other) * invShare(G); X.c = C;
    if ((G.M.day - P.startDay) > 0) { X.retro = G.M.day; const out = []; check(G, out, true); const n = out.filter(e => e.k === 'gx').length; if (n) { const m = `성장 기록 소급 — 이 저장의 지금까지 성과 ${n}건을 분야별 숙련도에 반영했습니다 (CAREER)`; X.log.push({ d: G.M.day, k: 'retro', m }); P.alerts = (P.alerts || []).concat([{ d: G.M.day, t: 'gold', m }]).slice(-40); } }
    return X;
  }
  MM.gxEnsure = ensure;

  const invShare = G => { try { const P = G.P, M = G.M, nw = MM.netWorth(P, M); if (!(nw > 0)) return 0; let v = 0; for (const s in P.pos) { const a = M.assets[s], q = P.pos[s].qty; if (a && q > 0 && a.last > 0) v += q * a.last; } return clamp(v / nw / 0.5, 0, 1); } catch (e) { return 0; } };
  /* 공통 경험치 증가분을 분야에 적는다. track 안에서 오른 만큼은 dom에, 나머지(game.js 안쪽의 투자 경험치)는 투자에 */
  function track(G, dom, fn) { const P = G.P; if (!has(P)) return fn(); const c0 = cum(P); try { return fn(); } finally { const d = cum(P) - c0; if (d > 0) { P.gx.m[dom] += dom === 'inv' ? d * invShare(G) : d; P.gx.pend += d; } } }
  /* 투자 숙련도는 실제로 투자하고 있을 때만 쌓는다: 게임 안쪽 투자 경험치(월 결산 등)는 현금만 쥐고 있어도 조금씩 나오므로, 금융 순자산 가운데 투자 자산 비중(절반 이상이면 전부)만큼만 투자 숙련도에 적는다. 공통 레벨은 그대로 */
  function reconcile(G) { const P = G.P; if (!has(P)) return; const X = P.gx, now = cum(P), d = now - X.c - X.pend; if (d > 0) X.m.inv += d * invShare(G); X.c = now; X.pend = 0; }
  MM.gxReconcile = reconcile;

  /* 분야 경험치 지급: 숙련도와 공통 레벨에 같은 양(난이도 배율 적용) */
  function give(G, dom, n, why, out) {
    const P = G.P, X = ensure(G), v = rnd(n * dm(P)); if (!(v > 0)) return 0; const lv0 = MM.gxLevel(X.m[dom]).lv;
    track(G, dom, () => addXP0(G, v, why, out));
    const lv1 = MM.gxLevel(X.m[dom]).lv, D = DOM(dom); if (lv1 > lv0 && out) { const r0 = rankOf(D, lv0), r1 = rankOf(D, lv1); out.push({ t: 'gold', k: 'gx', lv: 'NORMAL', m: `${D.en} 숙련도 레벨 ${lv1}${r1 && r1 !== r0 ? ` — 칭호 「${r1}」` : ''}` }); if (r1 && r1 !== r0) X.t[dom + ':' + r1] = G.M.day; }
    X.log.push({ d: G.M.day, k: dom, n: v, m: why }); if (X.log.length > 40) X.log.splice(0, X.log.length - 40); return v;
  }
  /* 다른 세션용 등록 지점: 실제 성과에 따른 경험치(예: CAREER 세션의 승진). 출처(src)마다 연 상한 — 같은 출처를 반복 호출해도 무한히 쌓이지 않는다 */
  MM.gxAward = function (G, dom, n, src, why, out) { if (!DK.includes(dom) || !(n > 0)) return 0; const X = ensure(G), yr = Math.floor((G.M.day - G.P.startDay) / 252), key = 'a:' + src, Y = (X.y[key] = X.y[key] && X.y[key].yr === yr ? X.y[key] : { yr, n: 0 }), room = Math.max(0, 120 - Y.n), v = Math.min(n, room); if (v <= 0) return 0; Y.n += v; return give(G, dom, v, why || src, out); };

  /* ── 게임 상태 읽기(읽기만 — 다른 엔진의 지연 생성 함수를 부르지 않는다) */
  const sumLast = (a, f, n) => { if (!a || !a.length) return 0; let s = 0; for (let i = Math.max(0, a.length - n); i < a.length; i++) s += +a[i][f] || 0; return s; };
  function ctx(G) {
    const P = G.P, M = G.M, B = P.biz, all = B && B.cos ? B.cos.filter(c => c.owner === 'me') : [], live = all.filter(c => !c.dead), ops = live.filter(c => !c.hold);
    const brands = (P.sb && P.sb.brands) || [], L = P.lx, items = (L && L.items) || [], SKU = MM.lxItem || (() => null), d = M.day;
    const ids = new Set(all.map(c => c.id)), W = MM.world ? MM.world(P) : {}, tal = (W.tal && W.tal.list) || [];
    return { P, M, d, all, live, ops, brands, L, items, SKU, ids, W, tal };
  }
  const bAlive = b => (b.own || 0) + (b.fr || 0) > 0 && !b.gone;
  const colItems = C => C.items.filter(i => { const x = C.SKU(i.sku); return x && x.kind === 'col'; });

  /* ── 성과 기록(래더). t: 단계 기준, x: 단계별 경험치, ach: 1단계를 도전과제로도 보여 줄 때 */
  const L = [
    /* 창업 · 개인사업 · 점포 */
    { k: 'ent.run', dom: 'ent', ko: '사업을 이어 간 기간(한 사업, 개월)', t: [6, 12, 24, 60, 120], x: [25, 40, 60, 90, 130], fmt: v => v + '개월',
      m: C => Math.max(0, ...C.brands.filter(bAlive).map(b => (b.hist || []).length), ...C.ops.map(c => c.m || 0)), ach: { k: 'g_run1', ko: '첫해를 버텼다', d: '점포 · 개인사업 · 회사 하나를 12개월 이상 이어 간다', tier: 1 } },
    { k: 'ent.units', dom: 'ent', ko: '한 브랜드의 점포 · 일하는 사람 수', t: [2, 3, 5, 10, 30, 100, 300], x: [20, 30, 45, 70, 110, 160, 220], fmt: v => v + '곳',
      m: C => Math.max(0, ...C.brands.filter(bAlive).map(b => (b.own || 0) + (b.fr || 0))), ach: { k: 'g_store3', ko: '점포 셋', d: '한 브랜드로 점포(일하는 사람) 3곳 이상을 운영한다', tier: 1 } },
    { k: 'ent.profit', dom: 'ent', ko: '한 사업의 최근 12개월 이익', t: [1e7, 3e7, 1e8, 3e8, 1e9, 1e10, 1e11], x: [30, 45, 65, 90, 130, 180, 250], fmt: v => big(v) + '원',
      m: C => Math.max(0, ...C.brands.filter(bAlive).map(b => sumLast(b.hist, 'net', 12))), ach: { k: 'g_profit1', ko: '내 가게가 번 돈', d: '점포 · 개인사업 하나가 최근 12개월 1,000만 원 넘게 번다', tier: 0 } },
    { k: 'ent.fz', dom: 'ent', ko: '가맹점 수', t: [1, 10, 50, 200, 1000], x: [50, 80, 120, 170, 240], fmt: v => v + '곳',
      m: C => Math.max(0, ...C.brands.filter(bAlive).map(b => b.fr || 0)), ach: { k: 'g_fz1', ko: '첫 가맹점', d: '가맹사업으로 첫 가맹점을 연다', tier: 0 } },
    { k: 'ent.corp', dom: 'ent', ko: '거느린 법인 수(창업 · 인수 · 법인 전환)', t: [1, 3, 6], x: [40, 70, 110], fmt: v => v + '곳',
      m: C => C.all.filter(c => !c.hold).length + C.brands.filter(b => b.corp && !b.cid).length },
    { k: 'ent.back', dom: 'ent', ko: '실패 뒤 재기', t: [1], x: [120], fmt: v => (v ? '재기' : '—'),
      m: C => { const fails = C.all.filter(c => c.dead && !c.sold).map(c => +c.dead || 0).concat(C.brands.filter(b => !bAlive(b) && (b.hist || []).length >= 3).map(b => b.d || 0)); if (!fails.length) return 0; const f0 = Math.min(...fails); return C.brands.some(b => bAlive(b) && b.d > f0 && sumLast(b.hist, 'net', 12) > 0) || C.ops.some(c => (c.d || 0) > f0 && sumLast(c.fin, 'ni', 12) > 0) ? 1 : 0; },
      ach: { k: 'g_back', ko: '다시 일어선 사람', d: '사업 하나를 잃은 뒤, 그 뒤에 시작한 사업을 흑자로 만든다', tier: 0 } },
    /* 경영 */
    { k: 'exe.rev', dom: 'exe', ko: '한 회사(브랜드)의 최근 12개월 매출', t: [1e9, 1e10, 1e11, 1e12, 1e13], x: [40, 70, 110, 160, 230], fmt: v => big(v) + '원',
      m: C => Math.max(0, ...C.ops.map(c => sumLast(c.fin, 'rev', 12)), ...C.brands.filter(bAlive).map(b => sumLast(b.hist, 'rev', 12))) },
    { k: 'exe.pm', dom: 'exe', ko: '한 회사가 흑자를 낸 달 수', t: [12, 36, 72, 120], x: [40, 70, 110, 160], fmt: v => v + '개월',
      m: C => Math.max(0, ...C.ops.map(c => (c.fin || []).filter(f => f.ni > 0).length)) },
    { k: 'exe.ipo', dom: 'exe', ko: '상장시킨 회사 수', t: [1, 2, 3, 5], x: [0, 90, 120, 160], fmt: v => v + '곳', m: C => C.all.filter(c => c.listed).length },   /* 1곳은 도전과제 「상장사 대표」(+200)가 이미 준다 */
    { k: 'exe.cap', dom: 'exe', ko: '내 상장사의 시가총액', t: [1e10, 1e11, 1e12, 1e13, 1e14], x: [50, 80, 120, 170, 240], fmt: v => big(v) + '원',
      m: C => Math.max(0, ...C.live.filter(c => c.listed && c.shares).map(c => (c.listed.last || 0) * c.shares)) },
    { k: 'exe.team', dom: 'exe', ko: '내 회사들의 임원 수', t: [3, 8, 20, 40], x: [30, 50, 80, 120], fmt: v => v + '명',
      m: C => C.live.reduce((s, c) => s + Object.values(c.execs || {}).filter(e => e && !e.self).length, 0) },
    { k: 'exe.office', dom: 'exe', ko: '비서실 단계', t: [1, 2, 3, 4, 5], x: [15, 25, 45, 70, 100], fmt: v => 'LV ' + v,
      m: (C, G) => (G.P.office && MM.ofLevel ? MM.ofLevel(G).lv : 0), ach: { k: 'g_office3', ko: '비서실 · 자산관리팀', d: '비서실을 LV 3(비서실장 + 자산관리인 + 4명 이상)으로 꾸린다', tier: 2 } },
    /* 전략 */
    { k: 'str.ma', dom: 'str', ko: '인수 · 합병 · 사업부 거래 건수', t: [1, 3, 6, 12, 25], x: [0, 60, 90, 130, 180], fmt: v => v + '건', m: C => (C.P.ma && C.P.ma.hist ? C.P.ma.hist.length : 0) },   /* 첫 건은 도전과제가 준다 */
    { k: 'str.subs', dom: 'str', ko: '한 지주회사 아래 자회사 수', t: [2, 4, 8, 15], x: [0, 70, 110, 160], fmt: v => v + '곳', m: C => Math.max(0, ...C.live.filter(c => c.hold).map(h => C.live.filter(c => c.par === h.id).length)) },
    { k: 'str.fo', dom: 'str', ko: '패밀리오피스 운용 자산', t: [1, 1e10, 1e11, 1e12], x: [80, 70, 110, 160], fmt: v => (v <= 1 ? (v ? '설립' : '—') : big(v) + '원'),
      m: (C, G) => (G.P.fo && G.P.fo.on ? Math.max(1, MM.foNav ? MM.foNav(G) || 0 : 1) : 0), ach: { k: 'g_fo1', ko: '패밀리오피스', d: '패밀리오피스를 세운다', tier: 0 } },
    /* 학술 */
    { k: 'sch.pat', dom: 'sch', ko: '내 회사가 세계 최초로 개발한 기술', t: [1, 3, 6, 12, 25], x: [0, 60, 90, 130, 180], fmt: v => v + '건', m: C => Object.values((C.W && C.W.tech) || {}).filter(t => t && C.ids.has(t.cid)).length },
    { k: 'sch.lic', dom: 'sch', ko: '특허 라이선스 계약', t: [1, 3, 10, 30], x: [0, 50, 80, 120], fmt: v => v + '건', m: C => C.all.reduce((s, c) => s + (c.pats || []).reduce((t, p) => t + ((p.lic && p.lic.length) || 0), 0), 0) },
    { k: 'sch.univ', dom: 'sch', ko: '내 대학의 명성', t: [10, 25, 40, 60, 80], x: [80, 50, 80, 120, 170], fmt: v => rnd(v) + '점', m: C => (C.P.ac ? C.P.ac.rep || 0 : 0), ach: { k: 'g_univ1', ko: '대학 설립자', d: '대학을 세운다', tier: 0 } },
    { k: 'sch.paper', dom: 'sch', ko: '내 대학의 논문', t: [10, 50, 200, 1000], x: [30, 60, 100, 150], fmt: v => rnd(v) + '편', m: C => (C.P.ac ? C.P.ac.papers || 0 : 0) },
    /* 후원 · 인재 */
    { k: 'pat.tal', dom: 'pat', ko: '내 회사에서 일하는 발굴 인재', t: [1, 3, 8, 15, 30], x: [25, 40, 70, 110, 160], fmt: v => v + '명', m: C => C.tal.filter(t => t.emp && C.ids.has(t.emp.cid) && !t.gone).length, ach: { k: 'g_tal1', ko: '첫 영입', d: '인재 도감의 인재를 내 회사에 들인다', tier: 0 } },
    { k: 'pat.alumni', dom: 'pat', ko: '내 대학 졸업생', t: [50, 500, 3000, 10000], x: [40, 70, 110, 160], fmt: v => rnd(v) + '명', m: C => (C.P.ac ? C.P.ac.alumni || 0 : 0) },
    { k: 'pat.give', dom: 'pat', ko: '교육에 내놓은 돈', t: [3e10, 1e11, 5e11, 2e12], x: [50, 70, 100, 140], fmt: v => big(v) + '원', m: C => (C.P.ac ? C.P.ac.given || 0 : 0) },
    /* 사교 */
    { k: 'soc.close', dom: 'soc', ko: '가까운 사람(친밀 30 이상)', t: [1, 3, 6, 10, 20], x: [20, 35, 55, 80, 120], fmt: v => v + '명', m: C => { const x = C.P.dlg && C.P.dlg.x && C.P.dlg.x.rel; return x ? Object.values(x).filter(r => r && (r.aff || 0) >= 30).length : 0; }, ach: { k: 'g_ties3', ko: '내 사람들', d: '친밀도 30 이상인 사람을 3명 만든다', tier: 1 } },
    { k: 'soc.long', dom: 'soc', ko: '스무 번 넘게 이야기를 나눈 사람', t: [1, 3, 8], x: [30, 50, 80], fmt: v => v + '명', m: C => { const x = C.P.dlg && C.P.dlg.x && C.P.dlg.x.rel; return x ? Object.values(x).filter(r => r && (r.n || 0) >= 20 && (r.aff || 0) >= 10).length : 0; } },   /* NPC가 먼저 건 대화만 쌓인 관계(원한 · 무관심)는 세지 않는다 */
    { k: 'soc.met', dom: 'soc', ko: '면담 · 만남 횟수', t: [3, 10, 30, 100], x: [20, 40, 70, 110], fmt: v => v + '번', m: C => { const R = C.P.appt && C.P.appt.rec; return R ? Object.values(R).reduce((s, r) => s + ((r && r.n) || 0), 0) : 0; } },
    /* 수집 */
    { k: 'col.uniq', dom: 'col', ko: '석 달 넘게 지닌 서로 다른 수집품', t: [3, 10, 25, 50, 100], x: [20, 35, 55, 80, 110], fmt: v => v + '점', m: C => new Set(colItems(C).filter(i => C.d - (i.d || C.d) >= 63).map(i => i.sku)).size },
    { k: 'col.set', dom: 'col', ko: '완성한 세트', t: [1, 3, 6, 10], x: [40, 70, 110, 160], fmt: v => v + '개', m: C => (C.L && C.L.sets ? Object.keys(C.L.sets).filter(k => C.L.sets[k]).length : 0), ach: { k: 'g_set1', ko: '세트 완성', d: '수집 세트 하나를 완성한다', tier: 0 } },
    { k: 'col.auc', dom: 'col', ko: '경매 낙찰', t: [1, 5, 15, 40], x: [30, 50, 80, 120], fmt: v => v + '건', m: C => C.items.filter(i => i.how === 'auc' || i.how === 'auction').length },
    { k: 'col.fac', dom: 'col', ko: '저택 시설', t: [1, 3, 6, 10], x: [25, 45, 70, 100], fmt: v => v + '곳', m: C => (C.L && C.L.fac ? (Array.isArray(C.L.fac) ? C.L.fac.length : Object.keys(C.L.fac).length) : 0) },
    { k: 'col.keep', dom: 'col', ko: '5년 넘게 지닌 수집품', t: [1, 5, 20], x: [40, 70, 110], fmt: v => v + '점', m: C => colItems(C).filter(i => C.d - (i.d || C.d) >= 252 * 5).length }
  ];
  const LK = 1.5;   /* 밸런스(gx-sim 10유형): 투자 외 경로가 3년에 투자자와 비슷한 숙련도에 닿도록 */
  L.forEach(l => (l.x = l.x.map(x => rnd(x * LK))));
  MM.GX_LADDERS = L;
  /* 래더 1단계 일부를 도전과제 목록(LEAGUE)에도 올린다 — 경험치는 래더가 준다(도전과제는 표시 · 기록용, xp 표시는 래더 단계 값) */
  L.forEach(l => { if (l.ach && !MM.ACH.some(a => a.k === l.ach.k)) MM.ACH.push({ k: l.ach.k, ko: l.ach.ko, xp: l.x[l.ach.tier], d: l.ach.d, gx: l.dom }); });

  const safe = (fn, dflt) => { try { const v = fn(); return Number.isFinite(v) ? v : dflt; } catch (e) { return dflt; } };
  function check(G, out, quiet) {
    const X = ensure(G), C = ctx(G), o = quiet ? [] : out;
    for (const l of L) {
      const v = safe(() => l.m(C, G), 0), done = X.r[l.k] == null ? -1 : X.r[l.k]; let i = done;
      while (i + 1 < l.t.length && v >= l.t[i + 1]) {
        i++; const D = DOM(l.dom), x = l.x[i];
        if (l.ach && l.ach.tier === i && !G.P.ach[l.ach.k]) G.P.ach[l.ach.k] = G.M.day;
        if (x > 0) give(G, l.dom, x, `${D.en} · ${l.ko} ${l.fmt(l.t[i])}`, o);
        o.push({ t: 'gold', k: 'gx', lv: 'DIGEST', m: `성장 기록 [${D.en}] ${l.ko} ${l.fmt(l.t[i])} 달성${x > 0 ? ` (경험치 +${rnd(x * dm(G.P))})` : ''}` });
      }
      X.r[l.k] = i;
    }
    if (quiet && out) out.push(...o.filter(e => e.k === 'gx'));
  }
  MM.gxCheck = check;

  /* ── 해마다 이어진 성과: 분야마다 연 상한 60 */
  function yearly(G, out) {
    const X = ensure(G), C = ctx(G), P = G.P, ly = X.ly, A = P.ac, add = (dom, n, why) => { if (n > 0) give(G, dom, Math.min(60, n), why, out); };
    /* 사업 · 회사 연 이익이 지난 최고치를 넘으면 +25 — 투자의 「지수 대비 신고점」 경험치와 같은 성격(R-03 REL-05) */
    const bNet = C.brands.filter(b => bAlive(b) && (b.hist || []).length >= 12).reduce((s, b) => s + sumLast(b.hist, 'net', 12), 0), cNi = C.ops.filter(c => (c.fin || []).length >= 12).reduce((s, c) => s + sumLast(c.fin, 'ni', 12), 0);
    const bHi = bNet > 0 && bNet > (ly.bHi || 0) * 1.1, cHi = cNi > 0 && cNi > (ly.cHi || 0) * 1.1;
    add('ent', 15 * Math.min(3, C.brands.filter(b => bAlive(b) && (b.hist || []).length >= 12 && sumLast(b.hist, 'net', 12) > 0).length) + (bHi ? 25 : 0), '한 해 흑자 사업 유지');
    add('exe', 20 * Math.min(3, C.ops.filter(c => (c.fin || []).length >= 12 && sumLast(c.fin, 'ni', 12) > 0).length) + (cHi ? 25 : 0), '한 해 흑자 회사 유지');
    add('str', C.live.some(h => h.hold && C.live.filter(c => c.par === h.id).length >= 2) ? 20 : 0, '그룹 유지');
    add('sch', (A && ly.rep != null && (A.rep || 0) > ly.rep ? 20 : 0) + (C.all.some(c => (c.pats || []).some(p => (p.cum || 0) > 0)) ? 20 : 0), '연구 · 대학 성과');
    add('pat', (C.tal.filter(t => t.emp && C.ids.has(t.emp.cid) && !t.gone).length >= 3 ? 15 : 0) + (A && ly.alumni != null && (A.alumni || 0) > ly.alumni ? 15 : 0), '인재 · 교육 성과');
    const rel = P.dlg && P.dlg.x && P.dlg.x.rel; add('soc', rel && Object.values(rel).filter(r => r && (r.aff || 0) >= 30).length >= 3 ? 15 : 0, '관계 유지');
    add('col', colItems(C).length >= 10 ? 10 : 0, '소장품 관리');
    X.ly = { rep: A ? A.rep || 0 : null, alumni: A ? A.alumni || 0 : null, bHi: Math.max(ly.bHi || 0, bNet), cHi: Math.max(ly.cHi || 0, cNi) };
  }

  /* ── 감싸기 */
  MM.addXP = function (G, n, why, out) { if (!G || !has(G.P)) return addXP0.apply(this, arguments); return track(G, WHY[why] || 'inv', () => addXP0.call(this, G, n, why, out)); };
  MM.grant = function (G, k, out) { if (!G || !has(G.P)) return grant0.apply(this, arguments); return track(G, ACH_DOM[k] || 'inv', () => grant0.call(this, G, k, out)); };
  /* R-03(REL-05): 월 결산의 「참여」 경험치(투자 비중 20% 이상 4~6, 아니면 2, 난이도 가산)는 시간만 흘러도 쌓여
     10년 적립식이 LV 7~8, 방치가 LV 3~4가 됐다. 첫 1년(배우는 기간)만 그대로 주고, 그 뒤에는 분산 투자 2 · 투자 1 · 미투자 0.
     지수 대비 신고점 초과 성과(gain)와 연말 지수 초과 보너스는 손대지 않는다 — 성과로 오르는 경험치는 그대로. */
  const skill0 = MM.skillXP;
  if (skill0) MM.skillXP = function (G, nw, inv, d) {
    const r = skill0.apply(this, arguments); if (!r || !G || !G.P) return r;
    const P = G.P, M = G.M; if (((d - (P.startDay || 0)) / 21) <= 12) return r;
    const B = (M.v3 && M.opt && M.opt.bal) || (MM.BAL && MM.BAL.normal) || { xpSk: 1 }, cap = Math.round(80 * B.xpSk);
    const gp = Math.max(0, Math.min(cap, Math.round(500 * B.xpSk * (r.gain || 0))));
    return Object.assign({}, r, { xp: gp + (inv >= 0.2 ? (r.div ? 2 : 1) : 0) });
  };
  const new0 = MM.newGame; MM.newGame = function (cfg) { const G = new0.apply(this, arguments); G.P.gx = fresh(G.P); return G; };
  const adv0 = MM.advance; MM.advance = function (G) {
    ensure(G); reconcile(G); const P = G.P, lv0 = P.lv, res = adv0.apply(this, arguments), k = G.M.day - P.startDay, out = [];
    reconcile(G);
    if (k > 0 && k % 21 === 0) check(G, out);
    if (k > 0 && k % 252 === 0) yearly(G, out);
    reconcile(G);
    if (out.length && res) { res.out = res.out || []; res.out.push(...out); P.alerts = (P.alerts || []).concat(out.map(e => ({ d: G.M.day, t: e.t, m: e.m, lv: e.lv }))).slice(-40); res.lvUp = res.lvUp || P.lv > lv0; }
    return res;
  };

  /* ── 칭호: 순자산이 아니라 무엇으로 이뤘는가 */
  const SPECIAL = [
    { k: 'ipo1', ko: '상장사 대표', d: '회사를 거래소에 올렸다' }, { k: 'rehab1', ko: '불사조', d: '회생 절차의 회사를 살려 냈다' }, { k: 'g_back', ko: '다시 일어선 사업가', d: '실패 뒤 흑자 사업을 다시 만들었다' },
    { k: 'pat1', ko: '세계 최초', d: '세계 최초의 기술로 특허를 냈다' }, { k: 'fi', ko: '경제적 자유인', d: '투자 현금흐름이 생활비를 넘었다' }, { k: 'rank1', ko: '리그 1위', d: '라이벌을 모두 제쳤다' },
    { k: 'g_univ1', ko: '대학 설립자', d: '대학을 세웠다' }, { k: 'g_fo1', ko: '가문의 금고지기', d: '패밀리오피스를 세웠다' }, { k: 'g_set1', ko: '세트 컬렉터', d: '수집 세트를 완성했다' }, { k: 'crisis', ko: '폭락장의 생존자', d: '대폭락 속에서 자산을 지켰다' }
  ];
  MM.gxTitles = function (G) {
    const P = G.P, X = ensure(G), lv = DK.map(k => ({ k, lv: MM.gxLevel(X.m[k]).lv, x: X.m[k] })).sort((a, b) => b.x - a.x), list = [];
    for (const r of lv) { const D = DOM(r.k); D.ranks.forEach((t, i) => { if (r.lv >= RANK_LV[i]) list.push({ id: r.k + ':' + i, ko: t, src: D.en, d: `${D.en} 숙련도 ${RANK_LV[i]}` }); }); }
    for (const s of SPECIAL) if (P.ach && P.ach[s.k]) list.push({ id: 's:' + s.k, ko: s.ko, src: '업적', d: s.d });
    const top = lv[0], sec = lv[1], wide = lv.filter(r => r.lv >= 5).length;
    let rep = null;
    if (wide >= 4) rep = { id: 'c:wide', ko: '만능 자본가', src: '종합', d: '네 분야 이상에서 숙련도 5 이상' };
    else if (top.lv >= 1) { const T = rankOf(DOM(top.k), top.lv); rep = sec && sec.lv >= 3 && sec.x >= top.x * 0.5 ? { id: 'c:' + top.k + ':' + sec.k, ko: `${DOM(sec.k).ep} ${T}`, src: '종합', d: `${DOM(top.k).en} 중심 · ${DOM(sec.k).en} 겸비` } : { id: 'c:' + top.k, ko: T, src: DOM(top.k).en, d: `가장 높은 분야: ${DOM(top.k).en}` }; }
    if (rep) list.unshift(rep);
    for (let i = list.length - 1; i > 0; i--) if (list.findIndex(t => t.ko === list[i].ko) < i) list.splice(i, 1);   /* 같은 이름은 하나만 */
    const pick = X.pick && list.find(t => t.id === X.pick), cur = pick || rep || { id: 'c:none', ko: '무명의 신인', src: '—', d: '아직 두드러진 분야가 없다' };
    return { list, cur, auto: rep, lv };
  };
  MM.gxPick = function (G, id) { const X = ensure(G), T = MM.gxTitles(G); if (id && !T.list.some(t => t.id === id)) return { ok: false, msg: '아직 얻지 못한 칭호입니다.' }; X.pick = id || null; return { ok: true, msg: id ? `대표 칭호: ${T.list.find(t => t.id === id).ko}` : '대표 칭호를 자동으로 고릅니다' }; };

  /* ── 해금 안내(K-08 · E-03): 무엇이 잠겨 있고, 조건 · 진행률 · 남은 것 · 관련 행동 · 열린 뒤 할 수 있는 것 */
  const pc = (v, n) => clamp(n > 0 ? v / n : v ? 1 : 0, 0, 1);
  const cond = (ko, cur, need, fmt, wait) => ({ ko, cur, need, ok: cur >= need, p: pc(cur, need), txt: fmt ? `${fmt(cur)} / ${fmt(need)}` : `${rnd(cur)} / ${need}`, wait: wait && cur < need ? need - cur : 0 });
  function locks(G) {
    const P = G.P, M = G.M, C = ctx(G), out = [], mo = v => rnd(v) + '개월', won = v => big(v) + '원', avail = MM.availCash ? MM.availCash(P, M) : P.cash;
    for (const b of C.brands.filter(bAlive)) {
      const v = MM.sbView ? (MM.sbView(G).find(x => x.b === b) || {}) : {}, T = (MM.SB_TYPES || []).find(t => t.k === b.k) || {}, solo = !!T.solo;
      if (!b.fz && !solo && v.canFz !== undefined && !v.canFz) out.push({ k: 'fz:' + b.id, ko: `「${b.name}」 가맹사업`, area: '점포', nav: 'business', after: '가맹점주가 점포를 열고 본부는 가맹비 · 로열티를 받는다 — 내 돈 없이 점포 수를 늘린다', todo: '직영점을 늘리고 품질 · 인지도를 올린다', L: [cond('직영점', b.own || 0, 3, v => v + '곳'), cond('운영 기록', (b.hist || []).length, 12, mo, 1), cond('최근 12개월 이익', Math.max(0, sumLast(b.hist, 'net', 12)), 1, v => (v > 0 ? '흑자' : '적자')), cond('브랜드 인지도', rnd((b.b || 0) * 100), 35)] });
      if (!b.corp && v.inc && !v.inc.ok && !v.inc.done) { const need = (solo ? 3e7 : 3e8) * ((P.sb && P.sb.cpi) || 1); out.push({ k: 'inc:' + b.id, ko: `「${b.name}」 법인 전환`, area: '점포', nav: 'business', after: '법인으로 바꾸면 투자 유치 · 지분 매각 · 상장을 준비할 수 있다', todo: '점포를 늘리고 이익을 쌓는다', L: [cond(solo ? '일하는 사람' : '점포', (b.own || 0) + (b.fr || 0), solo ? 3 : 5, v => v + (solo ? '명' : '곳')), cond('운영 기록', (b.hist || []).length, 24, mo, 1), cond('최근 12개월 이익', Math.max(0, sumLast(b.hist, 'net', 12)), need, won)] }); }
    }
    for (const c of C.ops.filter(c => !c.listed && !c.ipo && c.kind !== 'store' && c.fin)) {
      const ck = MM.bizIpoCheck ? MM.bizIpoCheck(c) : null; if (!ck || ck.ok) continue;
      out.push({ k: 'ipo:' + c.id, ko: `${c.name} 상장`, area: '기업', nav: 'business', after: '공모로 회사 돈을 모으고, 내 지분이 시장 가격으로 평가된다 · 상장사 대표 칭호', todo: '그동안: 제품 개발 · 점유율 · 흑자 전환. 설립 기간은 기다리는 수밖에 없다', L: [cond('설립 후', c.m || 0, 24, mo, 1), cond('최근 12개월 매출', Math.max(0, sumLast(c.fin, 'rev', 12)), 30e8, won), cond('최근 2분기 흑자', sumLast(c.fin, 'ni', 6) > 0 ? 1 : 0, 1, v => (v ? '흑자' : '적자')), cond('자본 잠식 아님', (c.paidIn || 0) + (c.retained || 0) > 0 ? 1 : 0, 1, v => (v ? '정상' : '잠식'))] });
    }
    if (!P.ac) { const need = MM.AC_MIN || 300e8; out.push({ k: 'univ', ko: '대학 설립', area: '학술', nav: 'academy', after: '학과 · 교수 · 장학생 · 연구 과제 · 졸업생 — SCHOLAR · PATRON 성장', todo: '설립 기금은 대학의 돈이 되어 돌아오지 않는다 — 사업 · 투자로 여유 자금을 만든다', L: [cond('주문 가능 현금(설립 기금)', Math.max(0, avail), need, won)] }); }
    if (!(P.fo && P.fo.on)) { const lv = P.office && MM.ofLevel ? MM.ofLevel(G) : { lv: 0, next: '직원 1명 고용' }; out.push({ k: 'fo', ko: '패밀리오피스', area: '자산관리', nav: 'office', after: '운용 책임자에게 자산을 맡기고 위임 · 성과를 관리한다 — STRATEGIST 성장', todo: `다음 비서실 단계: ${lv.next}`, L: [cond('비서실 단계', lv.lv, 4, v => 'LV ' + v), cond('설립비', Math.max(0, avail), MM.FO_SETUP || 0, won)] }); }
    if (!P.lx) out.push({ k: 'life', ko: '개인 생활 · 쇼핑', area: '생활', nav: 'life', after: '주거 · 쇼핑 · 경매 · 수집 · 저택 시설 — COLLECTOR 성장', todo: 'LIFE 메뉴에서 생활을 시작한다', L: [cond('생활 시작', 0, 1, v => (v ? '시작' : '아직'))] });
    const o = P.onb && !P.onb.off ? P.onb : null;
    if (o && MM.NAV_UNLOCK) for (const v in MM.NAV_UNLOCK) { const u = MM.NAV_UNLOCK[v]; if (o.open[v] || u.why === '처음부터') continue; let ok = false; try { ok = u.ok(P, o); } catch (e) {} if (!ok) out.push({ k: 'nav:' + v, ko: `${v.toUpperCase()} 메뉴`, area: '메뉴', nav: 'home', after: '새 메뉴가 열린다', todo: u.why, L: [] }); }
    for (const x of out) { const n = x.L.length; x.p = n ? x.L.reduce((s, c) => s + c.p, 0) / n : 0; x.left = x.L.filter(c => !c.ok).map(c => `${c.ko} ${c.txt}`); x.wait = Math.max(0, ...x.L.map(c => c.wait)); }
    return out.sort((a, b) => b.p - a.p);
  }
  MM.gxLocks = locks;

  /* ── 목표: 성장 단계 + 부자 이후의 목표. 강제하지 않는다 — 추천일 뿐 */
  function goals(G) {
    const P = G.P, M = G.M, C = ctx(G), X = ensure(G), w = MM.wealth(P, M).total, fi = MM.fi ? safe(() => MM.fi(P, M).ratio, 0) : 0, liveBiz = C.brands.filter(bAlive).length + C.ops.length;
    const bizInc = Math.max(0, C.brands.filter(bAlive).reduce((s, b) => s + sumLast(b.hist, 'net', 12), 0) + C.ops.reduce((s, c) => s + Math.max(0, sumLast(c.fin, 'ni', 12)), 0)) / 12, living = MM.LIVING || 2.5e6;
    const subs = Math.max(0, ...C.live.filter(c => c.hold).map(h => C.live.filter(c => c.par === h.id).length)), st = P.appt && MM.apStanding ? safe(() => MM.apStanding(G).v, 0) : 0;
    const S = [
      { k: 's1', ko: '초기 자본 형성', d: '순자산 1억 원', p: pc(w, 1e8), cur: big(w) + '원', how: '투자 · 1인 사업 · 점포로 첫 1억을 만든다', nav: 'market' },
      { k: 's2', ko: '안정적인 수입', d: '투자 현금흐름 또는 사업 이익이 생활비를 넘는다', p: clamp(Math.max(fi, bizInc / living), 0, 1), cur: `투자 ${rnd(fi * 100)}% · 사업 월 ${big(bizInc)}원 / 생활비 ${big(living)}원`, how: '배당 · 이자 자산을 늘리거나, 흑자 사업을 만든다', nav: 'business' },
      { k: 's3', ko: '사업 성장', d: '점포 3곳 이상 또는 흑자 회사', p: Math.max(pc(Math.max(0, ...C.brands.filter(bAlive).map(b => b.own + b.fr)), 3), C.ops.some(c => sumLast(c.fin, 'ni', 12) > 0) ? 1 : 0), cur: `사업 ${liveBiz}개`, how: 'BUSINESS에서 점포를 늘리거나 회사를 흑자로 만든다', nav: 'business' },
      { k: 's4', ko: '법인 설립', d: '회사를 세우거나 점포를 법인으로 바꾼다', p: C.all.length || C.brands.some(b => b.corp) ? 1 : 0, cur: `법인 ${C.all.length + C.brands.filter(b => b.corp && !b.cid).length}곳`, how: 'BUSINESS › 창업, 또는 점포 법인 전환', nav: 'business' },
      { k: 's5', ko: '상장', d: '내 회사를 거래소에 올린다', p: C.all.some(c => c.listed) ? 1 : 0, cur: C.all.some(c => c.listed) ? '상장사 보유' : '아직 없음', how: '설립 24개월 · 매출 30억 · 2분기 흑자 · 자본 잠식 아님', nav: 'business' },
      { k: 's6', ko: '기업 인수', d: '다른 회사를 사거나 합친다', p: P.ach && (P.ach.acq1 || P.ach.merge1) ? 1 : 0, cur: `거래 ${(P.ma && P.ma.hist && P.ma.hist.length) || 0}건`, how: 'BUSINESS › 인수합병', nav: 'business' },
      { k: 's7', ko: '그룹 형성', d: '지주회사 아래 자회사 2곳 이상', p: pc(subs, 2), cur: `자회사 ${subs}곳`, how: '지주회사를 세우고 회사를 옮긴다', nav: 'business' },
      { k: 's8', ko: '사회적 영향력', d: '사회적 지위 65 이상(VIP) 또는 대학 설립', p: Math.max(pc(st, 65), P.ac ? 1 : 0), cur: `지위 ${rnd(st)}${P.ac ? ' · 대학 보유' : ''}`, how: 'PRIVATE OFFICE › 일정 · VIP, ACADEMY › 대학', nav: 'office' }
    ];
    S.forEach(s => (s.done = s.p >= 1)); const cur = S.find(s => !s.done) || null;
    const top = C.live.filter(c => c.listed && c.shares).map(c => (c.listed.last || 0) * c.shares), cap = Math.max(0, ...top), pats = safe(() => L.find(l => l.k === 'sch.pat').m(C, G), 0), rk = safe(() => MM.rank(P, M).me, 9), old = Math.max(0, ...C.ops.map(c => c.m || 0));
    const acr = P.ac && MM.acRank ? safe(() => { const r = MM.acRank(G); return r && r.me ? r.me : r && r.dom ? r.dom.findIndex(x => x.me) + 1 : 0; }, 0) : 0;
    const B = [
      { k: 'b_ind', ko: '세계적인 기업', d: '내 상장사 시가총액 10조 원', p: pc(cap, 1e13), cur: big(cap) + '원', dom: 'exe' },
      { k: 'b_tech', ko: '기술적 업적', d: '세계 최초 기술 10건', p: pc(pats, 10), cur: pats + '건', dom: 'sch' },
      { k: 'b_univ', ko: '명문 대학', d: '내 대학 명성 80', p: P.ac ? pc(P.ac.rep || 0, 80) : 0, cur: P.ac ? `명성 ${rnd(P.ac.rep || 0)}${acr ? ` · ${acr}위` : ''}` : '대학 없음', dom: 'sch' },
      { k: 'b_tal', ko: '인재 발굴', d: '발굴 인재 15명이 내 회사에서 일한다', p: pc(safe(() => L.find(l => l.k === 'pat.tal').m(C, G), 0), 15), cur: safe(() => L.find(l => l.k === 'pat.tal').m(C, G), 0) + '명', dom: 'pat' },
      { k: 'b_rival', ko: '라이벌과의 경쟁', d: '순자산 리그 1위', p: rk <= 1 ? 1 : clamp(1 - (rk - 1) / 8, 0, 1), cur: rk + '위', dom: 'str' },
      { k: 'b_fame', ko: '사회적 명성', d: '사회적 지위 85(최상위 VIP)', p: pc(st, 85), cur: rnd(st) + '', dom: 'soc' },
      { k: 'b_cult', ko: '문화적 유산', d: '수집 세트 6개 완성', p: pc(safe(() => L.find(l => l.k === 'col.set').m(C, G), 0), 6), cur: safe(() => L.find(l => l.k === 'col.set').m(C, G), 0) + '개', dom: 'col' },
      { k: 'b_long', ko: '장기적인 기업 생존', d: '한 회사를 20년(240개월) 이어 간다', p: pc(old, 240), cur: old + '개월', dom: 'exe' },
      { k: 'b_heir', ko: '세대 계승', d: '가문 · 상속 · 후계자 — 해당 엔진 구현 뒤 연결', p: 0, cur: '개발 예정', dom: 'pat', na: 1 }
    ];
    B.forEach(b => (b.done = b.p >= 1));
    const lk = locks(G), weak = DK.map(k => ({ k, x: X.m[k] })).sort((a, b) => a.x - b.x);
    const rec = [];
    if (cur) rec.push({ ko: cur.ko, d: cur.d, why: '지금 성장 단계', nav: cur.nav, p: cur.p });
    const near = lk.filter(x => x.p >= 0.5 && x.p < 1)[0]; if (near) rec.push({ ko: near.ko, d: near.left.join(' · '), why: '거의 열린 콘텐츠', nav: near.nav, p: near.p });
    const rich = w >= 1e11 || S.slice(0, 5).every(s => s.done);
    if (rich) { const b = B.filter(b => !b.done && !b.na).sort((a, b2) => b2.p - a.p)[0]; if (b) rec.push({ ko: b.ko, d: b.d, why: '돈 말고 남길 것', nav: DOM(b.dom).nav, p: b.p }); }
    const nx = L.filter(l => (X.r[l.k] == null ? -1 : X.r[l.k]) + 1 < l.t.length).map(l => { const v = safe(() => l.m(C, G), 0), i = (X.r[l.k] == null ? -1 : X.r[l.k]) + 1; return { l, v, need: l.t[i], p: l.t[i] > 0 ? clamp(v / l.t[i], 0, 0.999) : 0 }; }).filter(x => x.v > 0).sort((a, b) => b.p - a.p)[0];
    if (nx) rec.push({ ko: `${DOM(nx.l.dom).en} 기록`, d: `${nx.l.ko} ${nx.l.fmt(nx.v)} → ${nx.l.fmt(nx.need)}`, why: '가장 가까운 성장 기록', nav: DOM(nx.l.dom).nav, p: nx.p });
    return { stages: S, cur, beyond: B, rich, rec: rec.slice(0, 4), weak: weak[0].k };
  }
  MM.gxGoals = goals;

  /* ── 화면용 한 번에 */
  MM.gxView = function (G) {
    const X = ensure(G); reconcile(G); const C = ctx(G);
    const doms = DOMS.map(D => { const lv = MM.gxLevel(X.m[D.k]), r = rankOf(D, lv.lv), nr = RANK_LV.find(x => x > lv.lv); return { D, xp: rnd(X.m[D.k]), lv, rank: r, next: nr ? { lv: nr, ko: D.ranks[RANK_LV.indexOf(nr)] } : null }; });
    const lad = L.map(l => { const i = X.r[l.k] == null ? -1 : X.r[l.k], v = safe(() => l.m(C, G), 0); return { l, i, v, next: i + 1 < l.t.length ? l.t[i + 1] : null, xp: i + 1 < l.t.length ? rnd(l.x[i + 1] * dm(G.P)) : 0 }; });
    return { X, doms, lad, titles: MM.gxTitles(G), goals: goals(G), locks: locks(G), mult: dm(G.P), log: X.log.slice(-12).reverse() };
  };
})(typeof window !== 'undefined' ? window : globalThis);
