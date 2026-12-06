/* MARKET MASTERS — CAPITALISM & IDIOTS 대사 엔진 1차 (콘텐츠 팩 VOL.01~ 연동)
   원고(docs/content/dialogue-volNN.md)를 tools/content/ci-parse.js가 js/ci-volNN.js 팩으로 옮기고, 이 파일이 실제 게임 상태에 맞을 때만 고른다.
   지키는 것
   - 대사는 원고 그대로 쓴다. 문장을 고치지 않는다. 조건이 안 맞으면 그 대사를 쓰지 않는다.
   - 대사를 고르려고 경제 엔진을 바꾸지 않는다. 시장 난수(M.rs)를 쓰지 않고 시드·날짜·ID 해시로만 고른다 — 저장·불러오기 뒤에도 같은 결과.
   - 선택지는 대화 기록과 화면 이동만 한다. 매매·지출·인사·지분 이동은 하지 않는다 (effect_intent는 기록만).
   - 화자는 실제로 있는 사람만: 라이벌 8명, 고용 중인 비서실 직원, 내 회사 임원. 없는 화자 유형의 대사는 비활성으로 남는다.
   - 공개되지 않은 정보(내 부동산 공실, 내 포트폴리오 구성)는 그 정보를 볼 수 있는 직원만 말한다. 라이벌은 공개된 사건에만 말한다.
   상태: P.dlg (옛 저장에는 없고 처음 쓸 때 만든다). */
(function (root) {
  'use strict';
  const MM = root.MM, KO = 'ko-KR';
  const h32 = (...xs) => { let h = 2166136261; for (const x of xs) { const s = String(x); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h = Math.imul(h ^ 0x9e3779b9, 2246822519); } return h >>> 0; };
  const big = v => { const a = Math.abs(v), s = v < 0 ? '-' : ''; return a >= 1e12 ? s + (a / 1e12).toFixed(1) + '조' : a >= 1e8 ? s + Math.round(a / 1e8).toLocaleString(KO) + '억' : s + Math.round(a / 1e4).toLocaleString(KO) + '만'; };
  const DAY_CAP = 3, YEAR = 252, SIM_GAP = 30, QUIET = 5, LINE_GAP = 126;   // 반복 억제(8.6.39): 같은 사람 같은 종류 30거래일 · 같은 사람 연속 5거래일 · 같은 줄 126거래일

  /* ═════════ 1. 콘텐츠 색인 ═════════ 팩을 몇 권 더 넣어도 이 색인이 알아서 합친다 */
  let IX = null;
  function ix() {
    const packs = MM.CI_PACKS || []; if (IX && IX.n === packs.length) return IX;
    const X = { n: packs.length, vols: [], L: {}, E: {}, A: {}, G: {}, trig: {}, dup: [] };
    for (const p of packs.slice().sort((a, b) => a.vol - b.vol)) {
      X.vols.push({ vol: p.vol, title: p.title, sha256: p.sha256, lines: p.lines.length, events: p.events.length, arcs: p.arcs.length, groups: p.groups.length,
        utter: p.lines.length + p.events.reduce((t, e) => t + e.intro.length + e.choices.length, 0) + p.arcs.reduce((t, a) => t + a.stages.length, 0) + p.groups.reduce((t, g) => t + g.lines.length, 0) });
      for (const a of p.lines) { const l = { id: a[0], spk: a[1], rel: a[2], state: a[3], text: a[4], trigger: a[5], cat: a[6], vol: p.vol }; if (X.L[l.id]) X.dup.push(l.id); X.L[l.id] = l; (X.trig[l.trigger] = X.trig[l.trigger] || []).push(l); }
      for (const [arr, m] of [[p.events, X.E], [p.arcs, X.A], [p.groups, X.G]]) for (const x of arr) { if (m[x.id]) X.dup.push(x.id); m[x.id] = Object.assign({ vol: p.vol }, x); }
    }
    return (IX = X);
  }
  MM.ciIndex = ix;

  /* ═════════ 2. 활성화 표 ═════════
     TRIG: 실제 게임 상태에 연결한 트리거만 적는다. 여기 없는 트리거의 대사는 원고로만 보존된다(비활성).
       pub 공개 사건(라이벌도 말할 수 있다) · dom 재무 화자(CFO)가 누구인가: personal = 비서실 자산관리인, corp = 해당 회사 CFO
       states 이 트리거가 실제로 확인해 주는 state: 값 · major 일상 알림을 「중요만」으로 줄여도 나오는 것 · gap 같은 트리거 최소 간격(거래일) */
  const TRIG = {
    'market.crash': { pub: 1, dom: 'personal', major: 1, gap: 30, src: '종합지수 하루 -3% 이하 또는 10거래일 -8% 이하' },
    'market.rally': { pub: 1, dom: 'personal', gap: 60, src: '종합지수 21거래일 +8% 이상' },
    'macro.rate_change': { pub: 1, dom: 'corp', gap: 15, src: '중앙은행 기준금리 변경 (M.macro.r)' },
    'trade.loss': { pub: 1, dom: 'personal', gap: 5, src: '라이벌의 실제 손실 매도(P.feed) · 내 손실 매도(P.trades)' },
    'trade.profit': { pub: 1, dom: 'personal', gap: 5, src: '라이벌의 실제 이익 매도(P.feed)' },
    'information.due_diligence': { pub: 1, dom: 'personal', gap: 15, src: '새 제보·루머 도착 (P.rum)' },
    'wealth.milestone': { pub: 1, dom: 'personal', major: 1, gap: 10, src: '라이벌 순자산 추월(P.feed) · 개인 순자산 자릿수 돌파' },
    'trade.slippage': { pub: 1, dom: 'personal', states: ['large_fill'], major: 1, gap: 10, src: '내 시장가 매수가 호가를 밀어냄 (MM.walk 가격 충격 2% 이상, 1억 원 이상)' },
    'market.liquidity_shock': { pub: 1, dom: 'personal', major: 1, gap: 10, src: '내 시장가 매도가 호가를 밀어냄 (가격 충격 2% 이상, 1억 원 이상)' },
    'trade.concentration': { pub: 0, dom: 'personal', gap: YEAR, src: '금융 계좌 한 종목 비중 70% 이상 (비공개 — 직원만)' },
    'trade.cash_drag': { pub: 0, dom: 'personal', gap: YEAR, src: '금융 계좌 현금 비중 60% 이상이 반년 넘게 (비공개 — 직원만)' },
    'business.exit': { pub: 1, dom: 'corp', states: ['completed'], major: 1, gap: 1, src: 'V7.9 블록딜·경영권 매각 완료 (P.ex.log)' },
    'exit.block_bid': { pub: 1, dom: 'corp', major: 1, gap: 1, src: 'V7.9 블록딜 완료 — 종결 전 대사는 끔' },
    'exit.control_loss': { pub: 1, dom: 'personal', major: 1, gap: 1, src: 'V7.9 경영권 매각·상실 (P.ex.log)' },
    'exit.buyer_capacity': { pub: 1, dom: 'corp', major: 1, gap: 1, src: 'V7.9 블록딜이 인수 자금 한도에 걸려 일부만 팔림' },
    'property.tenant_exit': { pub: 0, dom: 'personal', major: 1, gap: 1, src: 'V8.0 단일 임차인 건물 퇴거 (P.re.props[].out)' },
    'property.vacancy_cluster': { pub: 0, dom: 'personal', gap: 126, src: 'V8.0 보유 임대 부동산 가중 공실률 20% 이상' },
    'property.leverage_stress': { pub: 0, dom: 'personal', gap: 126, src: 'V8.0 부동산 월 정산 적자 (P.re.led)' },
    /* CI 2차 (8.6.3) — PRIVATE OFFICE. 비서실 엔진(js/office.js)의 실제 상태 변화를 읽기만 한다. 화자는 그 일을 맡은 직원 본인(onlyKey) 또는 같은 비서실 동료 */
    'office.first_hire': { pub: 0, dom: 'personal', ch: 'office', major: 1, gap: 1, src: '첫 비서실 직원 고용 (P.office.staff)' },
    'office.onboarding': { pub: 0, dom: 'personal', ch: 'office', gap: 1, src: '두 번째 이후 직원 고용 — 그 직원의 첫날' },
    'office.command_received': { pub: 0, dom: 'personal', ch: 'office', states: ['scout_command', 'duplicate_command'], gap: 5, src: '비서실 명령 접수 (P.office.cmds 새 항목) — 담당자 본인' },
    'office.approval_pending': { pub: 0, dom: 'personal', ch: 'office', gap: 1, src: '명령이 회장 결재 대기로 넘어감 (office.js가 MM.ciOfficeLine(…, \'wait\')로 요청)' },
    'office.task_completed': { pub: 0, dom: 'personal', ch: 'office', states: ['scout_task_complete', 'under_budget', 'early_completion'], gap: 3, src: '명령 완료 (st: done, 회장 반려 제외) — 담당자 본인' },
    'office.task_failed': { pub: 0, dom: 'personal', ch: 'office', states: ['over_budget', 'deadline_missed'], gap: 3, src: '명령 실패 (st: fail) — 담당자 본인' },
    'office.queue_overflow': { pub: 0, dom: 'personal', ch: 'office', states: ['scout_queue', 'household_queue'], gap: 63, src: '직원의 진행 업무가 처리 한도(OF_ROLES cap)를 넘음' },
    'office.executive_brief': { pub: 0, dom: 'personal', ch: 'office', gap: 15, src: '월간 정기 보고 (office.js가 MM.ciOfficeLine(…, \'report\')로 요청) — 보고자 본인' },
    'office.daily_brief': { pub: 0, dom: 'personal', ch: 'office', states: ['tasks_completed', 'no_pending_tasks', 'overbooked'], gap: 15, src: '월간 정기 보고 — 완료 업무·진행 업무 상태 확인' },
    'office.salary_review': { pub: 0, dom: 'personal', ch: 'office', states: ['raise_approved'], major: 1, gap: 1, src: '회장이 연봉 인상 (staff.raise 증가) — 그 직원' },
    'office.retention_review': { pub: 0, dom: 'personal', ch: 'office', major: 1, gap: 21, src: '사직서 제출 또는 외부 이직 제안 수신 — 그 직원' },
    'office.staff_departure': { pub: 0, dom: 'personal', ch: 'office', states: ['own_external_offer', 'own_retirement_notice'], major: 1, gap: 1, src: '이직 제안 · 정년 은퇴 예고(본인) · 실제 퇴사(동료의 말)' },
    'office.handover': { pub: 0, dom: 'personal', ch: 'office', gap: 1, src: '직원 퇴사 예정 — 남는 동료의 말 (인수인계 기능이 없어 인계 완료를 말하는 문장은 끔)' },
    /* NPC 반응 (8.6.39, PRE-LAUNCH F · H-06) — 플레이어의 실제 행동을 js/npc-react.js가 장부에서 읽어 보낸다. SEASON 1 원고 중 이 상황에서 참인 줄만 켠다(새 문장 없음) */
    'life.luxury_purchase': { pub: 0, dom: 'personal', ch: 'life', states: ['item_delivered', 'duplicate_item'], gap: 5, src: '사치품 구매 (P.lx.hist buy) — 순자산 대비 큰 지출 · 같은 모델 재구매 · 배송되는 물건만' },
    'luxury.collection': { pub: 0, dom: 'personal', ch: 'life', states: ['purchase'], gap: 5, src: '큰 사치품 · 작품 구매 (P.lx.hist buy, 순자산의 2% 이상 또는 등급 5)' },
    'life.auction': { pub: 0, dom: 'personal', ch: 'life', states: ['auction_delivery'], major: 1, gap: 1, src: '경매 낙찰 (P.lx.hist 「경매 낙찰」) — 패찰(bid_outbid)은 패찰 기록 연결 전이라 끔' },
    'life.residence_move': { pub: 0, dom: 'personal', ch: 'life', states: ['move_unpacking'], gap: 1, src: '이사 (P.lx.home 변경, 원룸으로 밀려난 이사 제외)' },
    'estate.daily': { pub: 0, dom: 'personal', ch: 'life', states: ['move_in'], gap: 1, src: '저택급 집으로 입주 (매매가 30억 원 이상) — 다른 상태(관리 · 손님 · 식사)는 아직 끔' },
    'property.operation': { pub: 0, dom: 'personal', ch: 'life', states: ['purchase'], gap: 1, src: '집 매입 (P.lx.hist home 매매). 라이벌은 30억 원 이상일 때만(공개 거래)' },
    'business.milestone': { pub: 1, dom: 'corp', ch: 'biz', states: ['founding', 'first_profit'], gap: 1, src: '첫 사업 시작(회사 · 점포) · 내 회사 첫 분기 흑자 (c.st.profitQ)' },
    'business.ipo': { pub: 1, dom: 'corp', ch: 'biz', major: 1, gap: 1, src: '내 회사 상장 (c.listed 새로 생김)' },
    'ipo.lockup_expiry': { pub: 1, dom: 'corp', ch: 'biz', major: 1, gap: 1, src: '내 상장사 보호예수 해제 (c.listed.lock)' },
    'business.acquisition': { pub: 1, dom: 'corp', ch: 'biz', major: 1, gap: 1, src: '내가 회사를 인수 (c.acq, 매도자가 내가 아님)' },
    'academy.founded': { pub: 0, dom: 'personal', ch: 'life', major: 1, gap: 1, src: '대학 설립 (P.ac 새로 생김)' },
    'academy.scholarship_offer': { pub: 0, dom: 'personal', ch: 'life', gap: 1, src: '장학 제도 시작 · 확대 (P.ac.schol 증가)' }
  };
  /* 줄 단위로 끈 대사와 이유 — 원고는 그대로 두고 지금 게임 상태로는 참이 될 수 없는 문장만 고르지 않는다 */
  const OFF = {
    'MM-KO-D0023': '「이 종목」이 가리킬 종목이 없음', 'MM-KO-D0059': '금리 결정이 예상과 같았는지 대사 쪽에서 확인 못 함', 'MM-KO-D0060': '법인 차입 일정 연결 전',
    'MM-KO-D0065': '피치덱 실사용 — 루머와 다름', 'MM-KO-D0070': '기사 인용 상황 아님', 'MM-KO-D0073': '세 줄 보고서가 실제로 없음',
    'MM-KO-D0508': '매수자 관점 문장 — 매도 체결 사건과 다름', 'MM-KO-D0517': '미체결 상황 아님 (시장가 매도는 체결됨)', 'MM-KO-D0525': '화자 자신의 주문 이야기',
    'MM-KO-D0711': '종결 전 문장', 'MM-KO-D0713': '종결 전 문장', 'MM-KO-D0716': '종결 전 문장', 'MM-KO-D0717': '협상 중 문장', 'MM-KO-D0729': '미종결 문장 — 블록딜은 즉시 종결', 'MM-KO-D0736': '미종결 문장', 'MM-KO-D0242': '순위 변동 알림 — 추월 사건은 그 라이벌만 말하는 구조라 비서가 끼어들 자리가 아직 없음',
    'MM-KO-D0876': '첫 결재 요청이 실제로 없음', 'MM-KO-D0899': '세 부서 예산 상황이 확인되지 않음', 'MM-KO-D0903': '우선순위 설정 기능이 없음', 'MM-KO-D0938': '독립 의사 — 게임의 사직 사유(처우 불만·은퇴)와 다름',
    'MM-KO-D0928': '연봉 인상 요청 단계가 없음 — 인상은 회장이 직접 함', 'MM-KO-D0929': '연봉 인상 요청 단계가 없음', 'MM-KO-D0931': '연봉 인상 요청 단계가 없음', 'MM-KO-D0932': '외부 제안 상황과 연봉 인상 시점이 다름', 'MM-KO-D0933': '직급 변경 기능이 없음',
    'MM-KO-D0215': '매물을 추리는 문장 — 매입이 끝난 사건과 다름', 'MM-KO-D0225': '입찰 한도 기능이 없음',
    'MM-KO-D2394': '계약 서명 단계가 없음', 'MM-KO-D2396': '객실 예약 명령이 없음', 'MM-KO-D2440': '인수인계 기능이 없음 — 담당 업무는 퇴사 때 취소됨', 'MM-KO-D2442': '인수인계 기능이 없음', 'MM-KO-D2443': '인수인계 기능이 없음', 'MM-KO-D2446': '인수인계 기능이 없음', 'MM-KO-D2293': '하루 두 번 보고하는 구조가 아님 — 정기 보고는 월 1회'
  };
  /* 문장 속 사실을 확인해야 쓰는 대사 → 사건에서 확인한 사실 키 */
  const NEED = {
    'MM-KO-D0006': 'oilDown', 'MM-KO-D0011': 'unrealLoss', 'MM-KO-D0017': 'growthBeat', 'MM-KO-D0021': 'copperUp', 'MM-KO-D0054': 'rateUp', 'MM-KO-D0056': 'rateUp',
    'MM-KO-D0038': 'playerTrade', 'MM-KO-D0068': 'rumorEarn', 'MM-KO-D0235': 'playerAboveSpk', 'MM-KO-D0237': 'playerAboveSpk', 'MM-KO-D0238': 'nwMilestone', 'MM-KO-D0242': 'rankEvent',
    'MM-KO-D0138': 'directOwn', 'MM-KO-D0140': 'transfer', 'MM-KO-D0143': 'transfer', 'MM-KO-D0719': 'sold', 'MM-KO-D0571': 'singleStock', 'MM-KO-D0848': 'singleTenant', 'MM-KO-D2395': 'profWait', 'MM-KO-D2424': 'orgLarge',
    /* NPC 반응 (8.6.39) */
    'MM-KO-D0993': 'apparel', 'MM-KO-D0224': 'artwork', 'MM-KO-D0079': 'firstBiz', 'MM-KO-D0082': 'smallCo', 'MM-KO-D0151': 'hasOtherCo'
  };
  /* 화자 자신의 거래를 말하는 1인칭 대사 — 그 화자의 실제 거래에서만 */
  const OWN = new Set(['MM-KO-D0028', 'MM-KO-D0029', 'MM-KO-D0030', 'MM-KO-D0031', 'MM-KO-D0032', 'MM-KO-D0033', 'MM-KO-D0034', 'MM-KO-D0035', 'MM-KO-D0040', 'MM-KO-D0041', 'MM-KO-D0042', 'MM-KO-D0043', 'MM-KO-D0044', 'MM-KO-D0045', 'MM-KO-D0046', 'MM-KO-D0047']);
  /* 선택형 사건: 켠 것만. dom은 그 사건의 CFO가 누구인지 */
  const EVENTS = {
    'MM-KO-E038': { dom: 'personal', src: '라이벌 윤가람보다 순자산은 높고 즉시 쓸 현금은 적음 (분기마다 확인)' },
    'MM-KO-E041': { dom: 'personal', src: '내 대량 시장가 매수의 가격 충격' },
    'MM-KO-E051': { dom: 'personal', src: '내 대량 시장가 매도의 가격 충격 · 자산관리인 고용' },
    'MM-KO-E061': { dom: 'corp', src: '내 상장사 보호예수 해제 · 비서실장/비서와 그 회사 CFO 재직' },
    'MM-KO-E075': { dom: 'personal', src: 'V8.0 단일 임차인 퇴거 · 자산관리인과 법률고문 고용' }
  };
  const INTENT_NAV = { open_wealth_breakdown: 'league', open_liquidity_review: 'portfolio', open_execution_review: 'market', open_order_schedule: 'market', open_execution_report: 'portfolio', open_execution_plan: 'market', open_block_deal_review: 'business', open_exit_schedule: 'business', open_property_cashflow: 'life', open_tenant_review: 'life' };
  const ARCS = { 'MM-KO-A06': { rk: 'value', src: '윤가람과의 분기 승부 기록 (P.duel · P.duelLog) · 6단계 「재회」는 만남 기능이 없어 끔' } };
  const GROUPS = { 'MM-KO-G05': { src: '시장 급락일, 라이벌 8명 전원 (다섯 해에 한 번 — 같은 대화가 해마다 반복되지 않게)' } };
  MM.CI_ACTIVE = { TRIG, OFF, NEED, EVENTS, ARCS, GROUPS };

  /* ═════════ 3. 화자 ═════════ 원고의 화자 유형 → 지금 게임에 실제로 있는 사람 */
  /* 라이벌 화자는 이름이 아니라 키로 찾는다. RISK = 'risk' — 게임 데이터의 이름은 「정다은」. 원고 VOL.01 보이스 바이블 표의 「정다운」은 원고 쪽 표기라 원문은 고치지 않고, 화면에는 게임 이름을 쓴다 */
  const RIV = { VALUE: 'value', GROWTH: 'growth', MOMENTUM: 'momo', DIVIDEND: 'income', MACRO: 'macro', COMMODITY: 'cmdty', RISK: 'risk', CONTRARIAN: 'contra' };
  const OFR = { SECRETARY: ['chief', 'sec'], BUTLER: ['butler'], LEGAL: ['legal'], SCOUT: ['scout'] };
  MM.CI_SPEAKERS = { RIV, OFR, CFO: '공개·개인 사건: 비서실 자산관리인(wm) · 회사 사건: 그 회사 CFO 자리에 앉은 인재', TURNAROUND: '내 회사 CEO·COO 자리의 부실기업 회생 전문가(고유 특성 turn)' };
  const STAFF = ['any', 'staff', 'colleague'], RIVREL = ['any', 'rival'];
  const myCos = P => (P.biz && P.biz.cos ? P.biz.cos.filter(c => c.owner === 'me' && !c.dead) : []);
  function speakers(P, M, arch, ctx) {
    const out = [], T = TRIG[ctx.trig] || {}, pub = ctx.pub != null ? ctx.pub : T.pub, dom = ctx.dom || T.dom;
    if (RIV[arch]) { const r = M.rivals.find(x => x.k === RIV[arch]); if (r && (pub || ctx.only === r.k) && (!ctx.only || ctx.only === r.k)) out.push({ key: 'rv:' + r.k, name: r.ko, arch, rels: RIVREL, src: 'rival', rk: r.k }); return out; }
    if (ctx.only) return out;                                                    // 라이벌 본인 사건에는 그 라이벌만 말한다
    const O = P.office, staff = O ? O.staff.filter(s => (!s.leave || ctx.onlyKey === 'of:' + s.id) && (!ctx.onlyKey || ctx.onlyKey === 'of:' + s.id) && ctx.notKey !== 'of:' + s.id) : [];
    if (OFR[arch]) { for (const s of staff) if (OFR[arch].includes(s.role)) out.push({ key: 'of:' + s.id, name: s.name, arch, rels: STAFF, src: 'office', role: s.role }); return out; }
    if (arch === 'CFO') {
      if (dom === 'personal') { for (const s of staff) if (s.role === 'wm') out.push({ key: 'of:' + s.id, name: s.name, arch, rels: STAFF, src: 'office', role: 'wm' }); return out; }
      for (const c of myCos(P)) { if (ctx.cid && c.id !== ctx.cid) continue; const e = c.execs && c.execs.CFO, t = e && e.tid && MM.talById ? MM.talById(P, e.tid) : null; if (t) out.push({ key: 'tl:' + t.id, name: t.name, arch, rels: STAFF, src: 'exec', co: c.name }); }
      return out;
    }
    if (arch === 'TURNAROUND' && pub) { for (const c of myCos(P)) for (const role of ['CEO', 'COO']) { const e = c.execs && c.execs[role], t = e && e.tid && MM.talById ? MM.talById(P, e.tid) : null; if (t && MM.talSig && MM.talSig(t) === 'turn' && !out.some(x => x.key === 'tl:' + t.id)) out.push({ key: 'tl:' + t.id, name: t.name, arch, rels: STAFF, src: 'exec', co: c.name }); } }
    return out;
  }
  MM.ciSpeakers = (G, arch, ctx) => speakers(G.P, G.M, arch, ctx || {});

  /* ═════════ 4. 상태 ═════════ */
  function st(P) {
    if (!P.dlg) P.dlg = { v: 1, seq: 0, used: {}, recent: [], inbox: [], pend: [], done: {}, mem: [], arcs: {}, last: {}, seen: { rum: 0, tid: 0, ex: 0 }, re: {}, cfg: { freq: 'all' }, nwHi: 0, cnt: {}, lastR: null, rd: {}, of: null, alumni: {} };
    if (!P.dlg.rd) P.dlg.rd = {}; if (!P.dlg.alumni) P.dlg.alumni = {};
    return P.dlg;
  }
  MM.ciState = st;
  const remember = (D, d, type, x) => { D.mem.push(Object.assign({ d, type }, x)); if (D.mem.length > 200) D.mem.shift(); };
  /* 받은 대화함: 200개를 넘으면 중요하지 않은 오래된 것부터 지운다 — 사건 · 서사 · 단체 대화 · 중요 트리거는 남긴다 */
  const box = (D, item) => { const it = Object.assign({ n: ++D.seq }, item); if (it.imp == null) it.imp = it.kind !== 'line' || !!(TRIG[it.trig] && TRIG[it.trig].major); D.inbox.push(it);
    if (D.inbox.length > 200) { const i = D.inbox.findIndex(x => !x.imp); D.inbox.splice(i >= 0 ? i : 0, 1); } };
  const pushFeed = (P, f) => { if (!P.feed) P.feed = []; P.feed.push(f); if (P.feed.length > 80) P.feed = P.feed.slice(-80); };

  /* ═════════ 5. 대사 고르기 ═════════ */
  const fill = (text, vars) => { let ok = true; const s = text.replace(/\{\{(\w+)\}\}/g, (m, k) => { const v = vars && vars[k]; if (v == null || v === '') { ok = false; return m; } return String(v); }); return ok ? s : null; };
  function eligible(P, M, trig, ctx) {
    const X = ix(), D = st(P), d = M.day, T = TRIG[trig]; if (!T) return [];
    const states = new Set(ctx.states || []), out = [];
    for (const l of X.trig[trig] || []) {
      if (OFF[l.id]) continue;
      if (!l.state.every(s => states.has(s))) continue;
      if (NEED[l.id] && !(ctx.f && ctx.f[NEED[l.id]])) continue;
      if (ctx.own ? !OWN.has(l.id) : OWN.has(l.id)) continue;
      const text = fill(l.text, ctx.vars); if (text == null) continue;
      const U = D.used[l.id] || [];
      /* 반복 억제 (8.6.39, H-06): 같은 줄은 반년(126거래일) 안에 다시 쓰지 않는다 — 예전 30거래일 */
      if (D.recent.includes(l.id) || U.some(u => d - u[1] < LINE_GAP)) continue;
      for (const s of speakers(P, M, l.spk, Object.assign({ trig }, ctx))) {
        if (!s.rels.includes(l.rel)) continue;
        const mine = U.filter(u => u[0] === s.key); if (mine.length >= 2 || mine.some(u => d - u[1] < 180)) continue;
        out.push({ l, s, text, n: U.length });
      }
    }
    return out;
  }
  /* 고르기 (8.6.39): 덜 쓴 줄 먼저 → 최근 5거래일 안에 말한 사람은 뒤로 → 같은 사람이 같은 종류의 일로 30거래일 안에 또 말하지 않게(뜻이 비슷한 반복).
     strict(일상 대사)면 조용한 사람이 없을 때 아무도 말하지 않는다 — 중요한 사건(major · force)은 그래도 한 사람은 말한다 */
  function choose(P, M, list, salt, strict, trig) {
    if (!list.length) return null; const D = st(P), d = M.day;
    const spoke = k => D.inbox.some(i => i.who && i.who.key === k && d - i.d < QUIET), same = k => D.inbox.some(i => i.kind === 'line' && i.trig === trig && i.who && i.who.key === k && d - i.d < SIM_GAP);
    let L = list.filter(x => !same(x.s.key)); if (!L.length) { if (strict) return null; L = list; }
    const quiet = L.filter(x => !spoke(x.s.key)); if (quiet.length) L = quiet; else if (strict) return null;
    const sp = Math.max(...L.map(x => x.l.state.length)); L = L.filter(x => x.l.state.length === sp);   // 지금 상황(state)을 더 많이 짚는 줄 먼저
    const lo = Math.min(...L.map(x => x.n)); L = L.filter(x => x.n === lo);
    return L[h32(M.seed, d, salt, L.length) % L.length];
  }
  /* 사건 하나에 대사 한 줄. 돌려주는 값은 기록된 항목(없으면 null) */
  function say(P, M, trig, ctx) {
    const D = st(P), T = TRIG[trig], d = M.day; if (!T) return null;
    const fq = D.cfg.freq; if (fq === 'off' || (fq === 'major' && !T.major && !ctx.force)) return null;
    if (!ctx.force && D.last[trig] != null && d - D.last[trig] < T.gap) return null;
    const chn = T.ch || 'world', today = D.cnt.d === d ? (D.cnt[chn] || 0) : 0; if (today >= DAY_CAP && !ctx.force && !T.major) return null;   // 하루 상한은 일상 대사만, 시장·라이벌과 비서실을 따로 센다 — 중요한 사건은 막지 않는다
    const pick = choose(P, M, eligible(P, M, trig, ctx), trig + ':' + (ctx.salt || ''), !ctx.force && !T.major, trig); if (!pick) return null;
    const { l, s, text } = pick; (D.used[l.id] = D.used[l.id] || []).push([s.key, d]); if (D.used[l.id].length > 4) D.used[l.id].shift();
    D.recent.push(l.id); if (D.recent.length > 20) D.recent.shift(); D.last[trig] = d; if (D.cnt.d !== d) D.cnt = { d }; D.cnt[chn] = today + 1;
    const item = { d, kind: 'line', id: l.id, trig, lab: ctx.lab || '', who: { key: s.key, name: s.name, arch: s.arch, src: s.src, role: s.role || null, co: s.co || null }, text }; if (ctx.act) item.act = ctx.act;   // 플레이어 행동에 대한 반응(js/npc-react.js) — 알림 묶음 키
    box(D, item); if (s.src === 'rival' && !ctx.noFeed) pushFeed(P, { d, k: s.rk, t: 'ci', id: l.id, lab: ctx.lab || '' });
    return item;
  }
  MM.ciSay = (G, trig, ctx) => say(G.P, G.M, trig, ctx || {});
  MM.ciEligible = (G, trig, ctx) => eligible(G.P, G.M, trig, ctx || {});

  /* ═════════ 6. 선택형 사건 ═════════ 등장하는 화자 유형이 모두 실제로 있을 때만 연다. 사건 인스턴스마다 한 번 */
  function raise(P, M, id, inst, ctx) {
    const D = st(P), E = ix().E[id], C = EVENTS[id]; if (!E || !C) return null; const key = id + ':' + inst; if (D.done[key] != null) return null;
    if (D.cfg.freq === 'off') return null;
    const archs = [...new Set(E.intro.map(x => x.spk).concat(E.choices.map(x => x.spk)))], map = {};
    for (const a of archs) { const L = speakers(P, M, a, Object.assign({ trig: null, pub: 1, dom: C.dom }, ctx)); if (!L.length) return null; map[a] = { key: L[0].key, name: L[0].name, src: L[0].src, rk: L[0].rk || null }; }
    D.done[key] = M.day; const pend = { iid: ++D.seq, id, inst: String(inst), d: M.day, map, lab: ctx.lab || '' }; D.pend.push(pend); if (D.pend.length > 12) D.pend.shift();
    remember(D, M.day, 'event', { id, inst: String(inst) }); return pend;
  }
  MM.ciPending = G => st(G.P).pend.map(p => { const E = ix().E[p.id]; return E ? Object.assign({ E }, p) : null; }).filter(Boolean);
  /* 답장: 대화만 기록한다. 경제 효과 없음 — 의도(intent)와 열어 볼 화면만 돌려준다 */
  MM.ciAnswer = function (G, iid, n) {
    const { P, M } = G, D = st(P), i = D.pend.findIndex(p => p.iid === +iid); if (i < 0) return { ok: false, msg: '이미 지난 대화입니다.' };
    const p = D.pend[i], E = ix().E[p.id], c = E && E.choices.find(x => x.n === +n); if (!c) return { ok: false, msg: '선택지를 찾을 수 없습니다.' };
    D.pend.splice(i, 1); const who = p.map[c.spk];
    box(D, { d: M.day, kind: 'event', id: p.id, title: E.title, lab: p.lab, intro: E.intro.map(x => ({ name: p.map[x.spk] ? p.map[x.spk].name : x.spk, arch: x.spk, text: x.text })), me: c.choice, reply: { name: who.name, arch: c.spk, text: c.text }, intent: c.intent });
    remember(D, M.day, 'choice', { id: p.id, inst: p.inst, n: c.n, intent: c.intent });
    return { ok: true, intent: c.intent, nav: INTENT_NAV[c.intent] || null, msg: `${who.name}: ${c.text}` };
  };
  MM.ciDismiss = function (G, iid) { const D = st(G.P), i = D.pend.findIndex(p => p.iid === +iid); if (i < 0) return { ok: false, msg: '이미 지난 대화입니다.' }; const p = D.pend.splice(i, 1)[0]; remember(D, G.M.day, 'dismiss', { id: p.id, inst: p.inst }); return { ok: true }; };
  MM.ciSetFreq = function (G, f) { if (!['all', 'major', 'off'].includes(f)) return { ok: false, msg: '알 수 없는 설정' }; st(G.P).cfg.freq = f; return { ok: true, msg: f === 'all' ? 'NPC 대화를 모두 받습니다' : f === 'major' ? '중요한 사건의 대화만 받습니다' : 'NPC 대화를 받지 않습니다' }; };

  /* ═════════ 7. 장기 서사 · 단체 대화 ═════════ 단계는 순서대로만 — 앞 단계가 실제로 없었으면 뒤 단계 대사는 쓰지 않는다 */
  function arcStage(P, M, id, n, why) {
    const D = st(P), A = ix().A[id], C = ARCS[id]; if (!A || !C) return null; const S = D.arcs[id] || (D.arcs[id] = { stage: 0, log: [] }); if (S.stage !== n - 1) return null;
    const g = A.stages.find(x => x.n === n), r = M.rivals.find(x => x.k === C.rk); if (!g || !r || RIV[g.spk] !== r.k) return null;
    S.stage = n; S.log.push({ n, d: M.day, why }); if (n === 1) S.d1 = M.day;
    box(D, { d: M.day, kind: 'arc', id: id + '.' + n, arc: id, title: A.title, step: g.when, who: { key: 'rv:' + r.k, name: r.ko, arch: g.spk, src: 'rival' }, text: g.text });
    pushFeed(P, { d: M.day, k: r.k, t: 'ci', id: id + '.' + n, lab: `${A.title} · ${g.when}` }); remember(D, M.day, 'arc', { id, n, why }); return S;
  }
  function group(P, M, id, inst) {
    const D = st(P), Gp = ix().G[id]; if (!Gp || !GROUPS[id] || D.cfg.freq === 'off') return null; const key = id + ':' + inst; if (D.done[key] != null) return null;
    if (Object.keys(D.done).filter(k => k.startsWith(id + ':')).length >= 5) return null;   // 8.6.39: 같은 단체 대화는 한 판에 다섯 번까지
    const lines = []; for (const x of Gp.lines) { const L = speakers(P, M, x.spk, { trig: null, pub: 1 }); if (!L.length) return null; lines.push({ name: L[0].name, arch: x.spk, text: x.text }); }
    D.done[key] = M.day; box(D, { d: M.day, kind: 'group', id, title: Gp.title, lines, who: { key: 'grp:rivals', name: '라이벌 채팅방', src: 'group', role: null }, imp: false }); remember(D, M.day, 'group', { id }); return lines;   // H-08: 단체 대화 항목에도 방 이름(who)을 — 알림 · 목록이 화자를 비우지 않게
  }

  /* ═════════ 8. 사건 감지 ═════════ 모두 실제 상태를 읽기만 한다 */
  const ret = (c, k) => { const n = c.length; return n > k ? c[n - 1] / c[n - 1 - k] - 1 : 0; };
  const NW_STEPS = [1e9, 1e10, 1e11, 1e12, 1e13, 1e14];
  function market(P, M, D) {
    const c = M.idx.ALL.c; if (c.length < 25) return;
    const r1 = ret(c, 1), r10 = ret(c, 10), r21 = ret(c, 21), A = M.assets, d = M.day;
    if (r1 <= -0.03 || r10 <= -0.08) {
      let unreal = 0; for (const s in P.pos) unreal += P.pos[s].qty * A[s].last - P.pos[s].cost;
      const fresh = D.last['market.crash'] == null || d - D.last['market.crash'] >= TRIG['market.crash'].gap;
      say(P, M, 'market.crash', { lab: `종합지수 ${(r1 * 100).toFixed(1)}% · 10일 ${(r10 * 100).toFixed(1)}%`, salt: 'c', f: { oilDown: A.OIL && ret(A.OIL.c, 10) <= -0.05, unrealLoss: unreal < 0 } });
      if (fresh) { group(P, M, 'MM-KO-G05', Math.floor((d - P.startDay) / (YEAR * 5))); arcStage(P, M, 'MM-KO-A06', 4, '시장 급락'); }
    } else if (r21 >= 0.08) {
      const g = M.rivals.find(r => r.k === 'growth'), gn = g && g.nav.length > 21 ? g.nav[g.nav.length - 1] / g.nav[g.nav.length - 22] - 1 : 0;
      say(P, M, 'market.rally', { lab: `종합지수 21일 +${(r21 * 100).toFixed(1)}%`, salt: 'r', f: { copperUp: A.COPR && ret(A.COPR.c, 10) >= 0.05, growthBeat: gn > r21 } });
    }
    const r = M.macro.r; if (D.lastR != null && Math.abs(r - D.lastR) > 1e-9) say(P, M, 'macro.rate_change', { lab: `기준금리 ${D.lastR.toFixed(2)}% → ${r.toFixed(2)}%`, salt: 'k', f: { rateUp: r > D.lastR } }); D.lastR = r;
  }
  /* 라이벌 동향(drama.js가 실제 포트폴리오 변화로 만든 항목)에 원고 대사를 붙인다 — 절반쯤은 기존 인물 대사를 그대로 둔다 */
  function feed(P, M, D) {
    for (const f of P.feed || []) {
      if (f.ck || f.t === 'ci') continue; f.ck = 1; if (f.d !== M.day) continue;
      let trig = null, ctx = { only: f.k, salt: 'f' + f.k + f.t + (f.sym || ''), noFeed: 1 };
      if ((f.t === 'sell' && f.ret < 0) || f.t === 'bust') { trig = 'trade.loss'; ctx.own = 1; }
      else if (f.t === 'sell') { trig = 'trade.profit'; ctx.own = 1; }
      else if (f.t === 'down') { trig = 'wealth.milestone'; ctx.f = { playerAboveSpk: 1, rankEvent: 1 }; ctx.force = 1; }
      if (!trig || h32(M.seed, f.d, f.k, f.t, 'mix') % 2) continue;
      const it = say(P, M, trig, ctx); if (it) f.ci = it.id;
    }
  }
  function mine(P, M, D) {
    const d = M.day;
    for (const t of P.trades) { if (t.id <= D.seen.tid) continue; D.seen.tid = t.id;    // 내 손실 매도: 비서만 (직접 주문, 15% 이상 손실, 순자산의 1% 이상)
      if (t.side === 'sell' && t.oid && t.pnl < 0 && t.amt > 0 && t.pnl / (t.amt - t.pnl) <= -0.15 && -t.pnl >= MM.netWorth(P, M) * 0.01) say(P, M, 'trade.loss', { lab: `${M.assets[t.sym] ? M.assets[t.sym].ko : t.sym} 손실 매도`, salt: 't' + t.id, f: { playerTrade: 1 } }); }
    if (P.rum && P.rum.list) for (const r of P.rum.list) { if (r.id <= D.seen.rum) continue; D.seen.rum = r.id; say(P, M, 'information.due_diligence', { lab: '새 제보 도착', salt: 'u' + r.id, f: { rumorEarn: /^earn/.test(r.kind) } }); }
    const w = MM.wealth(P, M).total; let hi = D.nwHi; for (const s of NW_STEPS) if (w >= s && s > hi) hi = s;
    if (hi > D.nwHi) { const first = D.nwHi === 0 && d - P.startDay < 5; D.nwHi = hi; if (!first) { say(P, M, 'wealth.milestone', { lab: `개인 순자산 ${big(hi)}원 돌파`, salt: 'w' + hi, f: { nwMilestone: 1 }, force: 1 }); remember(D, d, 'nw', { at: hi }); } }
    if ((d - P.startDay) % 21 !== 0) return;
    const nw = MM.netWorth(P, M); if (nw >= 1e9) {
      let top = 0; for (const s in P.pos) top = Math.max(top, P.pos[s].qty * M.assets[s].last / nw);
      if (top >= 0.7) say(P, M, 'trade.concentration', { lab: `한 종목 비중 ${(top * 100).toFixed(0)}%`, salt: 'cc', f: { singleStock: 1 } });
      const cr = P.cash / nw; D.cashRun = cr >= 0.6 ? (D.cashRun || 0) + 1 : 0;
      if (D.cashRun >= 6) say(P, M, 'trade.cash_drag', { lab: `현금 비중 ${(cr * 100).toFixed(0)}% · ${D.cashRun}개월째`, salt: 'cd' });
    }
    if ((d - P.startDay) % 63 === 0 && d - P.startDay >= 63 && MM.rank) {                        // E038: 순자산은 내가 위, 즉시 쓸 현금은 윤가람이 위
      const rk = MM.rank(P, M), me = rk.byNw.find(x => x.me), v = rk.byNw.find(x => x.k === 'value'), r = M.rivals.find(x => x.k === 'value');
      if (me && v && r && me.nw > v.nw && r.cash > MM.availCash(P, M)) raise(P, M, 'MM-KO-E038', Math.floor((d - P.startDay) / YEAR), { lab: `순자산 나 ${big(me.nw)} · 윤가람 ${big(v.nw)} / 현금 윤가람 ${big(r.cash)} · 나 ${big(MM.availCash(P, M))}` });
    }
  }
  /* V7.9 엑시트 장부(P.ex.log)에서 새로 끝난 거래 */
  function exits(P, M, D) {
    const E = P.ex; if (!E || !E.log) return; const n = E.log.length;
    for (const x of E.log) { const k = `${x.d}:${x.cid}:${x.how}`; if (D.re['x' + k]) continue; D.re['x' + k] = 1; if (x.d < M.day - 1) continue;
      const c = P.biz && P.biz.cos.find(y => y.id === x.cid), lab = `${x.name} · ${x.how}`, cid = x.cid;
      if (x.how === '블록딜') { say(P, M, 'business.exit', { lab, cid, states: ['completed'], salt: 'b' + k, f: { directOwn: c && !c.par } }); say(P, M, 'exit.block_bid', { lab, cid, salt: 'bb' + k }); if (x.capped) say(P, M, 'exit.buyer_capacity', { lab, cid, salt: 'bc' + k }); remember(D, M.day, 'exit', { cid, how: x.how }); }
      else if (/^경영권 (매각|상실)/.test(x.how)) { const sold = /매각/.test(x.how); say(P, M, 'business.exit', { lab, cid, states: ['completed'], salt: 'e' + k, f: { transfer: 1 } }); say(P, M, 'exit.control_loss', { lab, cid, salt: 'l' + k, f: { sold } }); remember(D, M.day, 'exit', { cid, how: x.how }); }
    }
    if (n) for (const c of myCos(P)) { const L = c.listed; if (L && L.lock && M.day >= L.lock && !D.re['lock' + c.id] && c.own > 0) { D.re['lock' + c.id] = 1; raise(P, M, 'MM-KO-E061', c.id, { cid: c.id, lab: `${c.name} 보호예수 해제` }); } }
  }
  function lockups(P, M, D) { if (P.ex && P.ex.log && P.ex.log.length) return; for (const c of myCos(P)) { const L = c.listed; if (L && L.lock && M.day >= L.lock && M.day - L.lock < 5 && !D.re['lock' + c.id] && c.own > 0) { D.re['lock' + c.id] = 1; raise(P, M, 'MM-KO-E061', c.id, { cid: c.id, lab: `${c.name} 보호예수 해제` }); } } }
  /* V8.0 임대 부동산 */
  function estate(P, M, D) {
    const S = P.re; if (!S || !S.props) return; const T = MM.RE_TYPES ? k => MM.RE_TYPES.find(t => t.k === k) : () => null;
    for (const p of S.props) { const key = 'out' + p.id;
      if (p.out > 0 && !D.re[key]) { D.re[key] = M.day; const t = T(p.k), nm = t ? t.ko : '건물', lab = `${nm} 임차인 퇴거`;
        say(P, M, 'property.tenant_exit', { lab, salt: 'p' + p.id + ':' + M.day, f: { singleTenant: !!(t && t.one) } }); raise(P, M, 'MM-KO-E075', p.id + ':' + M.day, { lab }); remember(D, M.day, 'tenant_exit', { pid: p.id }); }
      else if (!(p.out > 0) && D.re[key]) delete D.re[key]; }
    if ((M.day - S.d0) % 21 !== 0 || M.day === S.d0) return;
    const many = S.props.filter(p => { const t = T(p.k); return !(t && t.one); }); if (many.length >= 2 && MM.reTotals) { const v = MM.reTotals({ P, M }).vac; if (v >= 0.2) say(P, M, 'property.vacancy_cluster', { lab: `임대 부동산 공실률 ${(v * 100).toFixed(0)}%`, salt: 'v' }); }
    const last = S.led && S.led[S.led.length - 1]; if (last && last.d === M.day && last.net < 0) say(P, M, 'property.leverage_stress', { lab: `부동산 월 정산 ${big(last.net)}원`, salt: 'ls' });
  }
  function arcs(P, M, D) {
    const S = D.arcs['MM-KO-A06'] || { stage: 0 };
    if (S.stage === 0 && P.duel && P.duel.k === 'value') arcStage(P, M, 'MM-KO-A06', 1, '첫 분기 승부 신청');
    const last = P.duelLog && P.duelLog[P.duelLog.length - 1];
    if (last && last.k === 'value' && last.d === M.day) { if (last.res === 'l') arcStage(P, M, 'MM-KO-A06', 2, '분기 승부 패배'); else if (last.res === 'w') arcStage(P, M, 'MM-KO-A06', 3, '분기 승부 승리'); }
    const S2 = D.arcs['MM-KO-A06']; if (S2 && S2.stage === 4 && M.day - S2.d1 >= YEAR * 5) { const r = P.duels && P.duels.value; if (r && r.w + r.l + r.d >= 3) arcStage(P, M, 'MM-KO-A06', 5, '다섯 해 넘는 승부 관계'); }
  }
  /* ═════════ 8-b. PRIVATE OFFICE (CI 2차) ═════════ js/office.js의 상태를 읽기만 한다 — 명령·직원·급여는 그 모듈이 처리한다.
     퇴사한 직원은 비서실 명단에서 빠지지만, 대화 쪽에는 인물 ID와 기록(D.alumni)을 남긴다 */
  const OF_ARCH = { chief: 'SECRETARY', sec: 'SECRETARY', butler: 'BUTLER', legal: 'LEGAL', scout: 'SCOUT', wm: 'CFO' };
  const SCOUT_K = ['TALENT', 'PROF_SCOUT'];
  const actv = c => !['done', 'fail', 'cancel'].includes(c.st);
  function office(P, M, D) {
    const O = P.office; if (!O) { if (!D.of) D.of = { init: 1, hired: 0, cmd: {}, staff: {} }; return; }   // 비서실이 생기기 전부터 지켜봤으면 첫 고용을 알 수 있다. 옛 저장에서 처음 보는 직원은 새 입사로 치지 않는다
    const d = M.day, F = D.of || (D.of = { init: 0, hired: 0, cmd: {}, staff: {} });
    const first = !F.init; F.init = 1;
    for (const s of O.staff) { const k = 'of:' + s.id, S = F.staff[s.id];
      if (!S) { F.staff[s.id] = { raise: s.raise || 0, leave: s.leave || 0, offer: s.offer ? 1 : 0, name: s.name, role: s.role, d0: s.d };
        if (!first) { say(P, M, F.hired ? 'office.onboarding' : 'office.first_hire', { onlyKey: k, lab: `${s.name} 입사`, salt: 'h' + s.id }); remember(D, d, 'hire', { pid: s.id, name: s.name, role: s.role }); }
        F.hired = 1; continue; }
      if ((s.raise || 0) > S.raise) { say(P, M, 'office.salary_review', { onlyKey: k, states: ['raise_approved'], lab: `${s.name} 연봉 인상`, salt: 'r' + s.id + s.raise }); remember(D, d, 'raise', { pid: s.id }); }
      if (s.offer && !S.offer) { say(P, M, 'office.staff_departure', { onlyKey: k, states: ['own_external_offer'], lab: `${s.name}에게 ${s.offer.who} 이직 제안`, salt: 'o' + s.id });
        say(P, M, 'office.retention_review', { onlyKey: k, lab: `${s.name} 이직 제안`, salt: 'rt' + s.id, f: { orgLarge: O.staff.length >= 3 && O.staff.some(x => x.role === 'chief') } }); }
      if (s.leave && !S.leave) { const ret = /은퇴/.test(s.why || '');
        if (ret) say(P, M, 'office.staff_departure', { onlyKey: k, states: ['own_retirement_notice'], lab: `${s.name} 정년 은퇴 예정`, salt: 'rr' + s.id });
        else say(P, M, 'office.retention_review', { onlyKey: k, lab: `${s.name} 사직서 제출`, salt: 'rq' + s.id, f: { orgLarge: O.staff.length >= 3 && O.staff.some(x => x.role === 'chief') } });
        say(P, M, 'office.handover', { notKey: k, lab: `${s.name} 퇴사 예정`, salt: 'ho' + s.id }); }
      S.raise = s.raise || 0; S.leave = s.leave || 0; S.offer = s.offer ? 1 : 0;
      if (O.cmds.filter(c => actv(c) && c.by === s.id).length > (MM.OF_ROLES[s.role] || { cap: 1 }).cap + 1) say(P, M, 'office.queue_overflow', { onlyKey: k, states: s.role === 'scout' ? ['scout_queue'] : s.role === 'butler' ? ['household_queue'] : [], lab: `${s.name} 업무 과부하`, salt: 'q' + s.id }); }
    for (const id in F.staff) if (!O.staff.some(s => s.id === id) && !D.alumni[id]) { const S = F.staff[id]; D.alumni[id] = { id, name: S.name, role: S.role, d0: S.d0, d1: d };   // 퇴사: 권한은 office.js가 이미 회수. 인물 기록은 여기 남긴다
      say(P, M, 'office.staff_departure', { notKey: 'of:' + id, lab: `${S.name} 퇴사`, salt: 'x' + id }); remember(D, d, 'depart', { pid: id, name: S.name }); }
    for (const c of O.cmds) { const k = 'of:' + c.by, was = F.cmd[c.id];
      if (was === undefined) { F.cmd[c.id] = c.st; if (first) continue; const dup = O.cmds.some(x => x !== c && actv(x) && x.k === c.k);
        say(P, M, 'office.command_received', { onlyKey: k, states: [SCOUT_K.includes(c.k) ? 'scout_command' : null, dup ? 'duplicate_command' : null].filter(Boolean), lab: `명령 접수 · ${(MM.OF_TXT && MM.OF_TXT.cmds[c.k] || {}).ko || c.k}`, salt: 'c' + c.id }); continue; }
      if (was === c.st) continue; F.cmd[c.id] = c.st; const nm = (MM.OF_TXT && MM.OF_TXT.cmds[c.k] || {}).ko || c.k;
      if (c.st === 'done' && !/반려/.test(c.res || '')) { const cost = c.plan && (c.plan.buy ? c.plan.buy.price : c.plan.price) || 0, st = [];
        if (SCOUT_K.includes(c.k)) st.push('scout_task_complete'); if (cost > 0 && c.budget > 0 && cost < c.budget) st.push('under_budget'); if (c.end < c.due) st.push('early_completion');
        say(P, M, 'office.task_completed', { onlyKey: k, states: st, lab: `${nm} 완료 — ${c.res || ''}`.slice(0, 90), salt: 'd' + c.id }); remember(D, d, 'task', { id: c.id, k: c.k, st: 'done' }); }
      else if (c.st === 'fail') { const st = []; if (/예산/.test(c.res || '')) st.push('over_budget'); if (/한 달 넘게/.test(c.res || '')) st.push('deadline_missed');
        say(P, M, 'office.task_failed', { onlyKey: k, states: st, lab: `${nm} 실패 — ${c.res || ''}`.slice(0, 90), salt: 'f' + c.id }); remember(D, d, 'task', { id: c.id, k: c.k, st: 'fail' }); } }
  }
  /* js/office.js가 직원의 한마디를 정할 때 부르는 연결점 (INNER CIRCLE 3차가 만든 자리). 원고 대사가 없으면 null — 그때는 office.js의 임시 대사를 쓴다 */
  MM.ciOfficeLine = function (G, s, k) {
    try { const { P, M } = G, D = st(P), O = P.office, key = 'of:' + s.id; if (!O || D.cfg.freq === 'off') return null;
      if (k === 'wait') { const c = O.cmds.find(x => x.by === s.id && x.st === 'wait' && x.wait === M.day) || O.cmds.find(x => x.by === s.id && x.st === 'wait');
        const it = say(P, M, 'office.approval_pending', { onlyKey: key, lab: c ? `결재 대기 · ${(MM.OF_TXT && MM.OF_TXT.cmds[c.k] || {}).ko || c.k}` : '결재 대기', salt: 'w' + (c ? c.id : M.day), f: { profWait: !!(c && c.k === 'PROF_SCOUT') }, force: 1 }); return it ? it.text : null; }
      if (k === 'report') { const act = O.cmds.filter(c => actv(c)).length, done = O.cmds.filter(c => c.st === 'done' && c.end > M.day - 21).length, st2 = [];
        if (done > 0) st2.push('tasks_completed'); if (!act) st2.push('no_pending_tasks'); if (O.cmds.filter(c => actv(c) && c.by === s.id).length > (MM.OF_ROLES[s.role] || { cap: 1 }).cap) st2.push('overbooked');
        const it = say(P, M, 'office.executive_brief', { onlyKey: key, lab: '정기 보고', salt: 'eb' + M.day, force: 1 }) || say(P, M, 'office.daily_brief', { onlyKey: key, states: st2, lab: '정기 보고', salt: 'db' + M.day, force: 1 }); return it ? it.text : null; }
      return null; } catch (e) { return null; } };
  MM.ciMarkRead = function (G, thread) { const D = st(G.P), last = D.inbox.reduce((m, i) => (MM.ciThread(i) === thread ? Math.max(m, i.n) : m), 0); if (last) D.rd[thread] = last; return { ok: true }; };
  MM.ciThread = i => i.kind === 'group' ? 'grp:' + i.id : i.kind === 'event' ? 'ev' : i.who ? i.who.key : 'etc';
  MM.ciUnread = function (G) { const D = st(G.P), u = {}; for (const i of D.inbox) { const t = MM.ciThread(i); if (i.n > (D.rd[t] || 0)) u[t] = (u[t] || 0) + 1; } return u; };

  function daily(G) { const { P, M } = G, D = st(P); market(P, M, D); feed(P, M, D); mine(P, M, D); exits(P, M, D); lockups(P, M, D); estate(P, M, D); arcs(P, M, D); office(P, M, D); }
  MM.ciDaily = daily;

  /* ═════════ 9. 엔진에 붙이기 ═════════ 하루 진행이 끝난 뒤 읽기만 한다. 대사 쪽 오류가 게임 진행을 막지 않게 한다 */
  const adv0 = MM.advance;
  MM.advance = function (G) {
    const res = adv0(G); try { const D = st(G.P), n0 = D.pend.length; daily(G);
      if (D.pend.length > n0) { const p = D.pend[D.pend.length - 1], E = ix().E[p.id]; res.out.push({ t: 'gold', k: 'ci', m: `[대화] ${E ? E.title : p.id} — MESSAGES에서 답장할 수 있습니다` }); }
    } catch (e) { (G.P.dlgErr = G.P.dlgErr || []).push(String(e && e.message || e).slice(0, 160)); if (G.P.dlgErr.length > 5) G.P.dlgErr.shift(); }
    return res;
  };
  /* 대량 시장가 주문: 체결가가 호가를 얼마나 밀었는지는 MM.walk가 계산한 값 그대로 읽는다 */
  const po0 = MM.placeOrder;
  MM.placeOrder = function (P, M, q) {
    const r = po0(P, M, q);
    try { if (r && r.ok && r.filled && q.type === 'market' && !q.auto) { const qty = r.order.qty, w = MM.walk(M, q.sym, q.side, qty), amt = r.px * qty, a = M.assets[q.sym];
      if (w.imp >= 0.02 && amt >= 1e8) { const lab = `${a.ko} ${q.side === 'buy' ? '매수' : '매도'} 가격 충격 ${(w.imp * 100).toFixed(1)}%`;
        if (q.side === 'buy') { say(P, M, 'trade.slippage', { lab, states: ['large_fill'], salt: 's' + r.order.id }); raise(P, M, 'MM-KO-E041', r.order.id, { lab }); }
        else { say(P, M, 'market.liquidity_shock', { lab, salt: 'q' + r.order.id }); raise(P, M, 'MM-KO-E051', r.order.id, { lab }); } } } } catch (e) { /* 대사 오류는 주문 결과를 바꾸지 않는다 */ }
    return r;
  };
  /* 라이벌 동향 화면: 원고 대사가 붙은 항목 */
  const fl0 = MM.feedLine;
  MM.feedLine = function (M, f) {
    if (f.t === 'ci') { const r = M.rivals.find(x => x.k === f.k), X = ix(), id = String(f.id), l = X.L[id]; let q = l ? l.text : '';
      if (!l && /^MM-KO-A\d+\.\d+$/.test(id)) { const [a, n] = id.split('.'), A = X.A[a], g = A && A.stages.find(x => x.n === +n); q = g ? g.text : ''; }
      return { r, ps: MM.PERSONA[f.k], text: f.lab || '', quote: q, tone: '', sym: null, nid: null }; }
    const o = fl0(M, f); if (f.ci) { const l = ix().L[f.ci]; if (l) o.quote = l.text; } return o;
  };

  /* ═════════ 10. 현황 보고 ═════════ 원고 보존 · 정적 검증 · 엔진 연동 · 플레이테스트를 따로 센다 */
  const RELS = { rival: RIVREL, office: STAFF, exec: STAFF };
  function canSpeak(l) {                                     // 이 대사를 말할 화자가 이 빌드에 존재할 수 있는가(고용 여부와 무관)
    const T = TRIG[l.trigger]; if (!T) return false;
    if (RIV[l.spk]) return !!T.pub && RIVREL.includes(l.rel);
    if (OFR[l.spk]) return STAFF.includes(l.rel);
    if (l.spk === 'CFO') return STAFF.includes(l.rel);
    if (l.spk === 'TURNAROUND') return !!T.pub && STAFF.includes(l.rel);
    return false;
  }
  MM.ciReport = function () {
    const X = ix(), vol = {}, byTrig = {};
    for (const id in X.L) { const l = X.L[id], v = vol[l.vol] || (vol[l.vol] = { lines: 0, wired: 0 }); v.lines++;
      const T = TRIG[l.trigger], ok = !!T && !OFF[l.id] && l.state.every(s => (T.states || []).includes(s)) && canSpeak(l) && (!OWN.has(l.id) || ['trade.loss', 'trade.profit'].includes(l.trigger));
      if (ok) { v.wired++; const b = byTrig[l.trigger] || (byTrig[l.trigger] = { n: 0, wired: 0, ids: [] }); b.wired++; b.ids.push(l.id); }
      if (T) { const b = byTrig[l.trigger] || (byTrig[l.trigger] = { n: 0, wired: 0, ids: [] }); b.n++; } }
    const tot = X.vols.reduce((t, v) => ({ lines: t.lines + v.lines, events: t.events + v.events, arcs: t.arcs + v.arcs, groups: t.groups + v.groups, utter: t.utter + v.utter }), { lines: 0, events: 0, arcs: 0, groups: 0, utter: 0 });
    return { vols: X.vols.map(v => Object.assign({ wired: (vol[v.vol] || {}).wired || 0 }, v)), tot, dup: X.dup, wired: Object.values(vol).reduce((t, v) => t + v.wired, 0), byTrig, events: Object.keys(EVENTS).filter(id => X.E[id]), arcs: Object.keys(ARCS).filter(id => X.A[id]), groups: Object.keys(GROUPS).filter(id => X.G[id]), triggers: Object.keys(X.trig).length };
  };
})(typeof window !== 'undefined' ? window : globalThis);
