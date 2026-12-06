/* MARKET MASTERS — 드라마 계층: 라이벌의 성격·동향·승부, 결정의 순간, 루머와 제보
   시장 엔진은 건드리지 않는다. 모든 결과는 실제 가격·실제 사건·실제 장부에서 계산한다. */
(function (root) {
  'use strict';
  const MM = root.MM, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), KO = 'ko-KR';
  const won = v => Math.round(v).toLocaleString(KO), pct = (v, d = 1) => (v >= 0 ? '+' : '') + (v * 100).toFixed(d) + '%';
  const h32 = (...xs) => { let h = 2166136261; for (const x of xs) { const s = String(x); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h = Math.imul(h ^ 0x9e3779b9, 2246822519); } return h >>> 0; };
  const pickBy = (arr, ...salt) => arr[h32(...salt) % arr.length];

  /* ═════════ 라이벌 인물 설정 ═════════ */
  MM.PERSONA = {
    value: { age: 58, title: '전직 은행 심사역', bio: '30년 동안 남의 재무제표에서 거짓말을 찾아냈다. 싸지 않으면 쳐다보지 않는다.', q: {
      buy: ['숫자가 싸다고 말해 줄 때까지 기다렸습니다. 이제 삽니다.', '인기가 없다는 것이 제가 이 회사를 좋아하는 이유지요.'], win: ['제값을 받았으니 내려놓습니다. 욕심은 다음 사람 몫으로 두지요.'], loss: ['싸 보인 데는 이유가 있었군요. 제 계산이 틀렸습니다.'],
      up: ['서두르지 않아도 순위는 따라옵니다. 당신도 곧 알게 될 겁니다.'], down: ['잘하시는군요. 다만 한 해 성적으로 투자자를 판단하지는 않습니다.'],
      neg: ['다들 팔 때 장부를 펴는 사람이 결국 웃습니다.', '나쁜 소식은 가격표를 바꿔 줄 뿐이지요. 회사를 바꾸는 소식인지부터 봐야 합니다.'], pos: ['좋은 소식에는 이미 웃돈이 붙어 있습니다. 저는 구경만 하지요.'],
      d0: ['승부라, 오랜만이군요. 석 달은 제게 너무 짧지만 받아들이지요.'], dW: ['이번에는 제가 운이 좋았습니다. 다음에도 그럴지는 모르지요.'], dL: ['졌습니다. 석 달짜리 승부에서 저를 이긴 걸 오래 기억하진 마십시오.'] } },
    growth: { age: 29, title: '스타트업 출신 투자자', bio: '창업한 회사를 팔고 투자자가 됐다. 5년 뒤의 매출만 본다.', q: {
      buy: ['PER 따질 시간에 성장률을 보세요. 이 회사, 아직 초입이에요.', '비싸다고요? 5년 뒤 매출을 넣어 보면 지금이 세일이죠.'], win: ['여기까지. 더 빨리 크는 곳으로 옮깁니다.'], loss: ['성장이 꺾이면 미련 없이 자릅니다. 그게 규칙이에요.'],
      up: ['미안해요, 먼저 갑니다. 성장주는 원래 계단식으로 오르거든요.'], down: ['오, 제쳤네요? 금리만 꺾이면 다시 봅시다.'],
      neg: ['이런 날 성장주를 던지는 사람들이 3년 뒤에 제일 후회하죠.', '솔직히 아프네요. 그래도 매출이 꺾인 건 아니잖아요.'], pos: ['거봐요. 미래는 항상 생각보다 빨리 옵니다.'],
      d0: ['좋죠, 석 달이면 분기 실적 한 번은 나오니까. 받을게요.'], dW: ['제가 이겼네요. 성장은 거짓말을 안 해요.'], dL: ['졌네요. 인정. 이번 분기는 당신 판이었어요.'] } },
    momo: { age: 34, title: '전업 트레이더', bio: '모니터 여섯 대 앞에서 산다. 오르는 것만 사고, 꺾이면 이유를 묻지 않고 판다.', q: {
      buy: ['이유는 몰라. 오르니까 산다.', '추세가 살아 있다. 올라탄다.'], win: ['먹을 만큼 먹었다. 다음.'], loss: ['손절. 틀리면 바로 나온다, 그게 전부다.'],
      up: ['비켜. 추세는 내 편이다.'], down: ['운 좋네. 장이 횡보하면 원래 내가 밀린다.'],
      neg: ['떨어지는 칼은 안 잡는다. 바닥은 지나고 나서 사도 늦지 않다.', '이럴 땐 현금이 포지션이다.'], pos: ['뉴스 보고 사면 늦다. 차트는 이미 알고 있었다.'],
      d0: ['석 달? 길다. 그래도 받는다.'], dW: ['끝. 내가 이겼다.'], dL: ['졌다. 장이 안 맞았다.'] } },
    income: { age: 46, title: '약사 겸 배당 투자자', bio: '약국을 하면서 20년째 배당주를 모은다. 주가보다 배당 달력을 먼저 본다.', q: {
      buy: ['주가는 몰라도 배당은 통장에 찍히잖아요. 그래서 삽니다.', '이 가격이면 배당수익률이 예금의 두 배예요.'], win: ['배당보다 시세 차익이 커졌어요. 이럴 땐 파는 게 맞죠.'], loss: ['배당을 깎는 회사는 안 들고 갑니다. 아쉽지만 정리해요.'],
      up: ['천천히 가도 도착은 하더라고요. 먼저 실례할게요.'], down: ['축하해요. 저는 제 속도로 갈게요, 배당은 복리니까.'],
      neg: ['주가가 빠지면 배당수익률은 올라가요. 저는 장바구니를 꺼냅니다.', '이럴 때일수록 이익으로 배당을 감당하는 회사인지 봐야 해요.'], pos: ['좋은 소식이네요. 그래도 저는 배당 올려 준다는 공시가 더 반가워요.'],
      d0: ['승부는 체질이 아닌데… 석 달 배당은 제가 유리하겠죠? 받을게요.'], dW: ['어머, 제가 이겼네요. 조용히 모으는 것도 전략이에요.'], dL: ['졌어요. 대신 저는 그동안 배당을 받았답니다.'] } },
    macro: { age: 41, title: '전 경제연구소 연구원', bio: '기업은 잘 모른다고 스스로 말한다. 금리와 경기 국면만 보고 자산군을 옮긴다.', q: {
      buy: ['개별 종목은 관심 없습니다. 지금 국면에서는 이 자산군이 맞습니다.', '국면이 바뀌었습니다. 비중을 옮깁니다.'], win: ['사이클의 이 구간은 끝났습니다. 다음 구간으로 넘어갑니다.'], loss: ['국면 판단이 한 박자 늦었습니다. 인정합니다.'],
      up: ['종목이 아니라 국면을 맞히면 이렇게 됩니다.'], down: ['단기적으로는 종목 선택이 이깁니다. 사이클 한 바퀴 돌고 다시 비교하시죠.'],
      neg: ['놀랄 일이 아닙니다. 지표는 석 달 전부터 이 방향을 가리켰습니다.', '금리 경로가 바뀌는지가 핵심입니다. 나머지는 소음입니다.'], pos: ['좋은 뉴스지만 금리가 어떻게 반응하는지부터 보십시오.'],
      d0: ['석 달이면 국면 하나를 보기엔 짧지만, 좋습니다.'], dW: ['제가 이겼군요. 거시가 미시를 이긴 분기였습니다.'], dL: ['졌습니다. 이번 분기는 종목의 시간이었네요.'] } },
    cmdty: { age: 52, title: '전 원자재 트레이더', bio: '유조선과 곡물 창고를 직접 보러 다녔다. 화면 속 숫자보다 현물을 믿는다.', q: {
      buy: ['재고가 바닥이야. 종이 말고 진짜 물건이 모자라다고.', '세상은 결국 뭔가를 캐고 태워서 돌아가. 그래서 이걸 산다.'], win: ['사이클 꼭대기 냄새가 난다. 여기서 내린다.'], loss: ['공급이 생각보다 빨리 풀렸어. 내가 졌다.'],
      up: ['원자재가 달릴 땐 아무도 못 따라와. 먼저 간다!'], down: ['허허, 잘하네. 원자재가 쉬는 해에는 나도 쉬는 거지.'],
      neg: ['공장이 멈추면 구리부터 안 팔려. 나는 그걸 본다.', '위기 때마다 금고에 금 넣어 둔 사람만 웃더라.'], pos: ['경기가 돌면 원자재가 제일 먼저 뛴다. 두고 봐.'],
      d0: ['승부? 좋지! 석 달이면 배 한 척 들어올 시간이야.'], dW: ['내가 이겼네! 현물은 거짓말을 안 해.'], dL: ['졌다, 졌어. 다음 사이클에 보자고.'] } },
    risk: { age: 38, title: '전 보험계리사', bio: '수익률보다 낙폭을 먼저 계산한다. 잃지 않는 것이 버는 것이라고 믿는다.', q: {
      buy: ['기대수익이 아니라 최악의 경우를 계산했습니다. 감당할 만합니다.', '분산은 유일한 공짜 점심입니다. 비중을 맞춥니다.'], win: ['비중이 한도를 넘었습니다. 규칙대로 덜어냅니다.'], loss: ['손실 한도에 닿았습니다. 줄입니다. 감정은 없습니다.'],
      up: ['크게 잃지 않으면 결국 앞에 서게 됩니다.'], down: ['수익률은 당신이 높군요. 낙폭도 같이 비교해 보셨습니까?'],
      neg: ['이런 날을 위해 채권과 금을 들고 있었습니다.', '확률이 낮다고 일어나지 않는 건 아닙니다. 오늘처럼요.'], pos: ['좋은 날일수록 한도를 다시 확인합니다.'],
      d0: ['승부를 받겠습니다. 다만 저는 석 달 동안 평소와 똑같이 운용할 겁니다.'], dW: ['제가 이겼군요. 방어가 공격을 이긴 분기였습니다.'], dL: ['졌습니다. 그래도 제 낙폭은 계획 안에 있었습니다.'] } },
    contra: { age: 45, title: '독학 개인 투자자', bio: '남들이 버린 주식만 줍는다. 모두가 동의하는 의견을 가장 의심한다.', q: {
      buy: ['다들 끝났다고 하더군요. 그래서 샀습니다.', '공포가 가격표를 써 줄 때가 제일 쌉니다.'], win: ['이제 다들 좋다고 하네요. 그럼 저는 팝니다.'], loss: ['떨어지는 데는 이유가 있었네요. 바닥인 줄 알았는데 지하실이 있었습니다.'],
      up: ['남들 반대로만 했는데 여기까지 왔네요.'], down: ['앞서가시네요. 그런데 지금 당신이 들고 있는 것, 다들 좋다고 하지 않습니까?'],
      neg: ['신문 1면이 공포일 때가 매수 신호입니다. 늘 그랬어요.', '모두 같은 쪽으로 뛸 때 저는 반대편 문을 봅니다.'], pos: ['다들 환호하네요. 저는 슬슬 출구를 확인합니다.'],
      d0: ['승부요? 다들 당신이 이긴다고 하면 제가 이기겠네요.'], dW: ['제가 이겼습니다. 인기 없는 쪽이 또 맞았네요.'], dL: ['졌습니다. 이번엔 다수가 옳았군요. 드문 일입니다.'] } }
  };

  /* ═════════ 상태 준비(이전 저장 파일 호환) ═════════ */
  function ensure(P) {
    if (!P.feed) P.feed = []; if (!P.rv) P.rv = { pos: {}, last: {}, beat: {} }; if (P.duel === undefined) P.duel = null; if (!P.duels) P.duels = {}; if (!P.duelLog) P.duelLog = [];
    if (!P.rum) P.rum = { list: [], seq: 0, src: {} }; if (!P.decs) P.decs = []; if (P.pend === undefined) P.pend = null; if (!P.decCd) P.decCd = {}; if (!P.decSeq) P.decSeq = 0;
    if (P.st.rumHit == null) { P.st.rumHit = 0; P.st.rumMiss = 0; P.st.duelW = 0; }
    return P;
  }
  MM.ensureDrama = ensure;
  const feed = (P, f) => { P.feed.push(f); if (P.feed.length > 80) P.feed = P.feed.slice(-80); };

  /* ═════════ 1. 라이벌 동향·추월·승부 ═════════ */
  function rivalFeed(G, snap) {
    const { M, P } = G, A = M.assets, d = M.day, cands = [];
    M.rivals.forEach((r, i) => {
      if ((d - M.start) % r.every) return; const b = snap[i], nw = MM.rivalNW(M, r); let best = null; const take = c => { if (!best || c.sc > best.sc) best = c; };
      for (const s in b.pos) if (!r.pos[s]) { const [q, c] = b.pos[s], a = A[s]; if (!a.active) { if (a.bankrupt && c / b.nw >= 0.04) take({ t: 'bust', sym: s, ret: -1, w: c / b.nw, sc: 2 }); continue; } const ret = (a.last * q) / c - 1, w = c / b.nw; if (w >= 0.06) take({ t: 'sell', sym: s, ret, w, sc: w + Math.abs(ret) }); }
      for (const s in r.pos) if (!b.pos[s]) { const w = (r.pos[s].qty * A[s].last) / nw; if (w >= 0.08) take({ t: 'buy', sym: s, w, sc: w + 0.12 }); }
      if (!best) return; const big = best.t === 'bust' || (best.t === 'sell' && Math.abs(best.ret) >= 0.25); if (!big && (P.rv.last[r.k] || 0) > d - 15) return;
      cands.push(Object.assign({ d, k: r.k }, best));
    });
    cands.sort((a, b) => b.sc - a.sc).slice(0, 2).forEach(c => { P.rv.last[c.k] = d; delete c.sc; feed(P, c); });
  }
  function rankWatch(G, out) {
    const { M, P } = G, d = M.day, k = d - P.startDay; if (k < 42 || k % 5) return; const me = MM.wealth(P, M).total;
    for (const r of M.rivals) {
      const nw = MM.rivalNW(M, r), now = nw > me * 1.01 ? 1 : nw < me * 0.99 ? -1 : 0, was = P.rv.pos[r.k]; if (!now) continue; P.rv.pos[r.k] = now; if (was == null || was === now) continue;
      if (now === -1) { feed(P, { d, k: r.k, t: 'down' }); const first = !P.rv.beat[r.k]; P.rv.beat[r.k] = (P.rv.beat[r.k] || 0) + 1; out.push({ t: 'gold', k: 'rival', rk: r.k, fx: 1, m: `${r.ko}(${r.style})을 순자산으로 추월했습니다` }); if (first) MM.addXP(G, 15, '추월', out); if (Object.keys(P.rv.beat).length >= 3) MM.grant(G, 'over3', out); }
      else { feed(P, { d, k: r.k, t: 'up' }); out.push({ t: 'bad', k: 'rival', rk: r.k, m: `${r.ko}(${r.style})에게 순자산을 추월당했습니다` }); }
    }
  }
  MM.duelReward = (P, M, k) => { const rk = M.rivals.map(r => ({ k: r.k, nw: MM.rivalNW(M, r) })).sort((a, b) => b.nw - a.nw).findIndex(x => x.k === k) + 1; return 20 + 5 * (9 - rk); };
  MM.duelStart = function (G, k) {
    const { M, P } = G, r = M.rivals.find(x => x.k === k); ensure(P); if (!r) return { ok: false, msg: '상대를 찾을 수 없습니다.' };
    if (P.duel) return { ok: false, msg: '이미 진행 중인 승부가 있습니다.' }; if (M.day - P.startDay < 21) return { ok: false, msg: '첫 달이 지난 뒤에 승부를 걸 수 있습니다.' };
    P.duel = { k, d0: M.day, due: M.day + 63, me0: P.eq[P.eq.length - 1].nav, rv0: r.nav[r.nav.length - 1], xp: MM.duelReward(P, M, k) }; feed(P, { d: M.day, k, t: 'd0' });
    return { ok: true, msg: `${r.ko}에게 분기 승부를 걸었습니다 — 63거래일 뒤 수익률로 가립니다` };
  };
  MM.duelNow = function (P, M) { const D = P.duel; if (!D) return null; const r = M.rivals.find(x => x.k === D.k); return { D, r, me: P.eq[P.eq.length - 1].nav / D.me0 - 1, rv: r.nav[r.nav.length - 1] / D.rv0 - 1, left: Math.max(0, D.due - M.day) }; };
  function duelDay(G, out) {
    const { M, P } = G, n = MM.duelNow(P, M); if (!n || M.day < n.D.due) return; const diff = n.me - n.rv, res = diff > 0.005 ? 'w' : diff < -0.005 ? 'l' : 'd', k = n.D.k, rec = P.duels[k] || (P.duels[k] = { w: 0, l: 0, d: 0 }); rec[res]++;
    P.duelLog.push({ k, d0: n.D.d0, d: M.day, me: n.me, rv: n.rv, res }); if (P.duelLog.length > 24) P.duelLog.shift(); P.duel = null; feed(P, { d: M.day, k, t: res === 'w' ? 'dL' : res === 'l' ? 'dW' : 'dD', me: n.me, rv: n.rv });
    out.push({ t: res === 'w' ? 'gold' : res === 'l' ? 'bad' : '', k: 'duel', rk: k, pause: 1, fx: res === 'w' ? 1 : 0, m: `분기 승부 ${res === 'w' ? '승리' : res === 'l' ? '패배' : '무승부'}: 나 ${pct(n.me)} · ${n.r.ko} ${pct(n.rv)}` });
    if (res === 'w') { P.st.duelW++; MM.addXP(G, n.D.xp, '승부', out); P.ap = Math.min(MM.apWeekly(P) * 3, P.ap + 2); if (P.st.duelW >= 3) MM.grant(G, 'duel3', out); }
  }
  function newsSay(G, res) {
    const { M, P } = G; for (const e of res.out) { if (e.k !== 'news' || e.t !== 'brk' || !e.nid) continue; const n = M.news.find(x => x.id === e.nid); if (!n) continue; const ix = M.idx.ALL.c, r = pickBy(M.rivals, M.seed, n.id, 'say'); feed(P, { d: M.day, k: r.k, t: 'say', nid: n.id, neg: ix[ix.length - 1] < ix[ix.length - 2] ? 1 : 0 }); break; }   // 그날 시장이 내렸으면 악재로 받아들인 것
  }
  /* 동향 한 줄을 화면용 문장으로 */
  MM.feedLine = function (M, f) {
    const r = M.rivals.find(x => x.k === f.k), ps = MM.PERSONA[f.k], a = f.sym ? M.assets[f.sym] : null, q = (key, ...s) => pickBy(ps.q[key], M.seed, f.d, f.k, ...s); let text = '', quote = '', tone = '';
    if (f.t === 'buy') { text = `${a.ko} 신규 매수 — 포트폴리오의 ${(f.w * 100).toFixed(0)}%`; quote = q('buy', f.sym); }
    else if (f.t === 'sell') { text = `${a.ko} 전량 매도 — 수익률 ${pct(f.ret)}`; quote = q(f.ret >= 0 ? 'win' : 'loss'); tone = f.ret >= 0 ? 'up' : 'dn'; }
    else if (f.t === 'bust') { text = `보유하던 ${a.ko} 상장폐지 — 투자금 전액 손실`; quote = q('loss'); tone = 'dn'; }
    else if (f.t === 'up') { text = '순자산에서 나를 추월'; quote = q('up'); tone = 'warn'; }
    else if (f.t === 'down') { text = '내가 순자산에서 추월'; quote = q('down'); tone = 'gold'; }
    else if (f.t === 'd0') { text = '분기 승부 시작'; quote = q('d0'); tone = 'acc'; }
    else if (f.t === 'dW' || f.t === 'dL' || f.t === 'dD') { text = `분기 승부 ${f.t === 'dW' ? '패배' : f.t === 'dL' ? '승리' : '무승부'} — 나 ${pct(f.me)} · 상대 ${pct(f.rv)}`; quote = f.t === 'dD' ? '비겼군요. 다음에 다시 가리지요.' : q(f.t); tone = f.t === 'dL' ? 'gold' : f.t === 'dW' ? 'warn' : ''; }
    else if (f.t === 'say') { const n = M.news.find(x => x.id === f.nid); text = n ? `「${n.head}」에 대해` : '속보에 대해'; quote = q(f.neg ? 'neg' : 'pos', f.nid); }
    return { r, ps, text, quote, tone, sym: f.sym || null, nid: f.nid || null };
  };

  /* ═════════ 2. 루머와 제보 ═════════ */
  MM.SOURCES = [
    { k: 'msg', ko: '여의도 메신저', d: '증권가 단체 대화방에 도는 글을 누군가 요약해 보내 준다' }, { k: 'pal', ko: '업계 지인 한 과장', d: '제조업체 구매팀에 있는 대학 동기' },
    { k: 'board', ko: '종목 게시판 「불개미」', d: '익명 게시판에서 팔로워가 많은 필명' }, { k: 'exec', ko: '전직 임원 K', d: '은퇴 뒤 여러 회사의 자문역을 맡고 있다' }, { k: 'jr', ko: '사모펀드 주니어', d: '술자리에서 말이 많아지는 운용역 후배' }
  ];
  /* 출처별 실제 적중 확률은 시드마다 다르게 섞인다 — 플레이어는 적중 기록으로만 알 수 있다 */
  MM.srcRel = function (M) { const R = MM.rng(h32(M.seed, 'src')), v = [0.8, 0.65, 0.5, 0.35, 0.2], o = {}; for (let i = v.length - 1; i > 0; i--) { const j = Math.floor(R.u() * (i + 1)); [v[i], v[j]] = [v[j], v[i]]; } MM.SOURCES.forEach((s, i) => (o[s.k] = v[i])); return o; };
  const RUM = {
    contract: [1, c => `${c}, 대형 공급 계약에 도장만 남았다는 얘기`], new_tech: [1, c => `${c} 신기술이 양산 검증을 통과했다는 전언`], buyback: [1, c => `${c} 이사회에 자사주 매입 안건이 올라갔다고 함`], div_up: [1, c => `${c}, 배당을 크게 올린다는 말이 돈다`],
    mna: [1, c => `${c} 매각 협상이 막바지라는 소문`], rerate: [1, c => `기관들이 ${c} 주식을 조용히 모으고 있다는 얘기`], activist: [1, c => `행동주의 펀드가 ${c} 지분을 사들이는 중이라고 함`],
    fraud: [-1, c => `${c} 회계 장부에 문제가 있다는 내부 제보`], big_miss: [-1, c => `${c}, 조만간 실적 경고를 낼 거라는 얘기`], bank_fail: [-1, c => `${c}에서 예금이 빠져나가고 있다는 소문`], cyber: [-1, c => `${c} 전산망이 뚫렸는데 아직 공개하지 않았다는 제보`],
    strike: [-1, c => `${c} 노조가 전면 파업을 결의했다는 얘기`], patent: [-1, c => `${c}, 특허 소송에서 질 것 같다는 법조계 전언`], short_report: [-1, c => `공매도 기관이 ${c} 보고서를 준비 중이라는 소문`],
    trialOk: [1, c => `${c} 임상 데이터가 아주 좋게 나왔다는 얘기`], trialNo: [-1, c => `${c} 임상이 평가지표를 맞추지 못했다는 소문`], earnUp: [1, c => `${c} 이번 분기 실적이 시장 기대를 크게 웃돈다고 함`], earnDn: [-1, c => `${c} 이번 분기 실적이 기대에 한참 못 미친다고 함`]
  };
  MM.rumorText = (M, r) => RUM[r.kind][1](M.assets[r.sym].ko);
  const H = 24, fired = e => e.st === 'run' || e.st === 'wait' || e.st === 'done';
  /* 성능(PERF 1): 미리 본 시장이 뒤처지면(24일 넘게 안 썼을 때) 처음부터 다시 만들지 않고 앞으로 진행한다 — 30년 판에서 하루 2.9초 멈추던 곳.
     같은 결과다: createMarket(시드, 설정, 날짜)는 처음부터 날짜까지 step을 되풀이할 뿐이고, 역방향 연결(world.ov)은 언제나 25일 뒤에 걸려(LINK_LAG 25 > H 24)
     미리 본 시장이 이미 지난 날짜에 새 항목이 끼는 일이 없다. 같은 ov 배열을 보고 있을 때만 이어 쓰고, 아니면 예전처럼 다시 만든다 */
  const lookOpt = G => MM.buildOpt(Object.assign({}, G.P.cfg, { seed: G.M.seed }), G.P.world && G.P.world.ov);
  const lookOk = G => G.L && G.L.seed === G.M.seed && G.L.day <= G.M.day + H && G.L.opt.ov === ((G.P.world && G.P.world.ov) || null);
  function look(G) {                                     // 같은 시드로 H일 앞까지 미리 돌린 시장(플레이어와 무관하므로 실제 미래와 같다)
    const { M } = G; if (!lookOk(G)) G.L = MM.createMarket(M.seed, lookOpt(G), M.day + H);
    while (G.L.day < M.day + H) MM.stepMarket(G.L); return G.L;
  }
  /* 불러온 뒤 미리 본 시장을 쉬는 틈에 조금씩 만든다(ms 안에서만). 다 만들기 전에 look이 필요하면 남은 날만 이어서 진행한다 — 결과는 한 번에 만든 것과 같다 */
  MM.lookWarm = function (G, ms) {
    if (!G || !G.M || !G.P || !G.P.rum) return true; const t0 = Date.now();
    if (!lookOk(G)) { G.L = MM.createMarket(G.M.seed, lookOpt(G)); }
    while (G.L.day < G.M.day + H) { MM.stepMarket(G.L); if (Date.now() - t0 >= (ms || 8)) break; }
    return G.L.day >= G.M.day + H;
  };
  function rumorDay(G, out) {
    const { M, P } = G, A = M.assets, d = M.day, k = d - P.startDay, U = P.rum, src = k => MM.SOURCES.find(s => s.k === k);
    for (const r of U.list) {                              // 판정
      if (r.res || d < r.due) continue; const a = A[r.sym]; r.res = r.t ? 'true' : 'false'; r.ret = (a.bankrupt ? 0 : a.last) / r.px - 1; const rec = U.src[r.src] || (U.src[r.src] = { n: 0, hit: 0 }); rec.n++; if (r.t) rec.hit++;
      if (r.stance) { const ok = (r.stance === 'b') === !!r.t; r.ok = ok ? 1 : 0; if (ok) P.st.rumHit++; else P.st.rumMiss++; MM.addXP(G, ok ? 12 : 2, '제보 판단', out); if (P.st.rumHit >= 5) MM.grant(G, 'rumor5', out); }
      out.push({ t: r.stance ? (r.ok ? 'ok' : 'bad') : '', k: 'rumor', rid: r.id, m: `제보 판정 — ${src(r.src).ko}: ${r.t ? '사실로 확인' : '헛소문'}${r.stance ? (r.ok ? ' (내 판단 적중)' : ' (내 판단 빗나감)') : ''}` });
    }
    if (U.list.length > 40) U.list = U.list.filter((r, i) => !r.res || i >= U.list.length - 40);
    if (k < 6 || k % 5 !== 2 || U.list.filter(r => !r.res).length >= 4) return; const R = MM.rng(h32(M.seed, d, 'rumor')); if (!R.chance(0.5)) return;
    const L = look(G), open = new Set(U.list.filter(r => !r.res).map(r => r.sym)), ok = s => A[s] && A[s].active && !open.has(s) && !M.cos[s].deal, cands = [];
    for (const e of L.evs) { if (!e.co || !fired(e) || e.on < d + 3 || e.on > d + 16 || !ok(e.co)) continue; const kind = e.k === 'trial' ? (e.ok ? 'trialOk' : 'trialNo') : e.k; if (RUM[kind]) cands.push({ kind, sym: e.co, due: e.on + 3 }); }
    const earn = L.news.filter(n => n.type === 'earnings' && n.d >= d + 3 && n.d <= d + 16 && ok(n.syms[0]));
    earn.forEach(n => { if (Math.abs(n.sur) >= 0.1) cands.push({ kind: n.sur > 0 ? 'earnUp' : 'earnDn', sym: n.syms[0], due: n.d + 2 }); });
    if (!cands.length) return;                             // 전할 진짜 소식이 없는 주에는 제보도 없다(출처별 확률이 치우치지 않게)
    const s = R.pick(MM.SOURCES), truth = R.chance(MM.srcRel(M)[s.k]); let c = null;
    if (truth) c = R.pick(cands);
    else for (let i = 0; i < 12 && !c; i++) {              // 헛소문: 실제로는 일어나지 않을 일을 그럴듯하게
      const kind = R.pick(Object.keys(RUM)), base = kind.startsWith('trial') ? 'trial' : kind;
      if (kind.startsWith('earn')) { const n = earn.length ? R.pick(earn) : null; if (n && (kind === 'earnUp' ? n.sur < 0.03 : n.sur > -0.03)) c = { kind, sym: n.syms[0], due: n.d + 2 }; continue; }
      const pool = M.stocks.filter(x => ok(x) && A[x].c.length > 130 && (base !== 'trial' || M.cos[x].sec === 'BIO') && (base !== 'bank_fail' || M.cos[x].sec === 'FIN') && !L.evs.some(e => e.co === x && e.k === base && fired(e) && e.on >= d - 2));
      if (pool.length) c = { kind, sym: R.pick(pool), due: d + 8 + Math.floor(R.u() * 8) };
    }
    if (!c) return; const r = { id: ++U.seq, d, src: s.k, kind: c.kind, sym: c.sym, dir: RUM[c.kind][0], t: truth ? 1 : 0, due: c.due, px: A[c.sym].last, chk: null, stance: null, res: null };
    U.list.push(r); out.push({ t: '', k: 'rumor', rid: r.id, sym: r.sym, m: `새 제보 — ${s.ko}: ${MM.rumorText(M, r)}` });
  }
  MM.rumorAcc = P => clamp(0.62 + 0.015 * (P.sk.info || 0), 0.62, 0.9);
  MM.rumorCost = P => 1 + ((MM.DIFF[P.cfg.diff] || MM.DIFF.normal).apAdd > 0 ? 1 : 0);
  MM.rumorCheck = function (G, id) {
    const { M, P } = G, r = P.rum.list.find(x => x.id === id), c = MM.rumorCost(P); if (!r || r.res || r.chk) return { ok: false, msg: '이미 확인했거나 끝난 제보입니다.' }; if (P.ap < c) return { ok: false, msg: '분석 포인트가 부족합니다.' };
    P.ap -= c; const acc = MM.rumorAcc(P), right = MM.rng(h32(M.seed, r.id, 'chk')).chance(acc); r.chk = { v: right ? r.t : 1 - r.t, acc }; return { ok: true, msg: `확인 결과: ${r.chk.v ? '신빙성 있음' : '근거 약함'} (확인 정확도 약 ${(acc * 100).toFixed(0)}%)` };
  };
  MM.rumorStance = function (G, id, st) { const r = G.P.rum.list.find(x => x.id === id); if (!r || r.res || r.stance || (st !== 'b' && st !== 'n')) return { ok: false, msg: '지금은 판단을 기록할 수 없습니다.' }; r.stance = st; r.sd = G.M.day; return { ok: true, msg: `판단 기록: ${st === 'b' ? '믿는다' : '믿지 않는다'} — 판정일에 채점됩니다` }; };

  /* ═════════ 3. 결정의 순간 ═════════ */
  const RISK = a => a.cls === 'stock' || a.cls === 'crypto' || (a.cls === 'etf' && !['B10', 'GLD', 'INV'].includes(a.sym));
  const canBuy = (P, M, sym) => { const a = M.assets[sym]; return a && a.active && MM.CLASS_TIER[a.cls] <= P.tier && !(P.ban && ((P.ban.cls || []).includes(a.cls) || (P.ban.syms || []).includes(sym))) && !(P.arrears > 0); };
  function trigger(G, res) {
    const { M, P } = G, A = M.assets, d = M.day, k = d - P.startDay; if (P.pend || P.cfg.pause.dec === false || k < 10 || d - (P.decLast || 0) < 12) return null;
    const hs = MM.holdings(P, M), fin = MM.netWorth(P, M), ix = M.idx.ALL.c, cash = MM.availCash(P, M), cd = (key, n) => d - (P.decCd[key] || -9999) >= n, wt = h => h.val / fin, last = (a, n) => { const c = a.c, m = c.length; return m > n ? c[m - 1] / c[m - 1 - n] - 1 : 0; };
    const fresh = M.news.filter(n => n.d === d), mk = (kk, o) => Object.assign({ id: ++P.decSeq, k: kk, d, def: 0 }, o), pos = h => ({ sym: h.sym, val: h.val }), stock = hs.filter(h => h.a.cls === 'stock' && h.a.active);
    // 인수 제안
    for (const h of stock) { const co = M.cos[h.sym]; if (co.deal && co.deal.start === d && wt(h) >= 0.03) { const gap = h.a.last / co.deal.offer - 1; return mk('deal', { sym: h.sym, due: co.deal.close + 2, snap: { L: [pos(h)], offer: co.deal.offer, px: h.a.last },
      title: `${h.a.ko} 인수 제안 — 지금 팔 것인가`, body: `보유 중인 ${h.a.ko}에 주당 ${won(co.deal.offer)}원의 인수 제안이 나왔습니다. 현재가는 ${won(h.a.last)}원으로 제안가보다 ${Math.abs(gap * 100).toFixed(1)}% 낮습니다. 심사를 통과하면 약 두 달 뒤 제안가를 현금으로 받지만, 무산되면 주가는 제안 전 수준으로 돌아갈 수 있습니다. 시장이 남겨 둔 그 차이가 무산 위험의 가격입니다.`,
      opts: [{ ko: '끝까지 보유한다', d: '제안가를 받거나, 무산 위험을 진다' }, { ko: '지금 전량 매도한다', d: '차이를 포기하고 확정한다' }, { ko: '절반만 매도한다', d: '위험을 반으로 줄인다' }] }); } }
    // 시장 급락
    const hi = Math.max(...ix.slice(-252)), ddn = ix[ix.length - 1] / hi - 1, risk = hs.filter(h => RISK(h.a) && h.a.active), rv = risk.reduce((s, h) => s + h.val, 0);
    if (ddn <= -0.15 && last({ c: ix }, 10) <= -0.06 && rv / fin >= 0.3 && cd('crash', 252)) return mk('crash', { due: d + 126, snap: { L: risk.map(pos), cash: Math.floor(cash / 2), mkt: 'MKT' },
      title: '시장 급락 — 버틸 것인가', body: `종합지수가 1년 고점에서 ${Math.abs(ddn * 100).toFixed(0)}% 내려왔고 최근 2주 동안에만 ${Math.abs(last({ c: ix }, 10) * 100).toFixed(0)}% 빠졌습니다. 금융자산의 ${((rv / fin) * 100).toFixed(0)}%가 주식형 자산입니다. 바닥이 어디인지는 아무도 모릅니다. 반년 뒤에 세 선택의 결과를 나란히 보여 드립니다.`,
      opts: [{ ko: '버틴다', d: '아무것도 바꾸지 않는다' }, { ko: '주식형 자산을 절반 줄인다', d: `약 ${won(rv / 2)}원어치를 시장가로 매도` }, { ko: '현금의 절반으로 더 산다', d: `MM 종합 ETF를 약 ${won(cash / 2)}원어치 매수`, dis: cash < fin * 0.05 || !canBuy(P, M, 'MKT') ? '쓸 수 있는 현금이 부족하거나 매수할 수 없습니다' : '' }] });
    // 보유 종목 급락
    if (cd('plunge', 60)) for (const h of stock) { const r1 = last(h.a, 1), r5 = last(h.a, 5); if (wt(h) >= 0.08 && (r1 <= -0.12 || r5 <= -0.2)) { const add = Math.floor(h.val * 0.3); return mk('plunge', { sym: h.sym, due: d + 63, snap: { L: [pos(h)], add },
      title: `${h.a.ko} 급락 — 손절할 것인가`, body: `금융자산의 ${(wt(h) * 100).toFixed(0)}%를 차지하는 ${h.a.ko}가 ${r1 <= -0.12 ? '하루 만에 ' + Math.abs(r1 * 100).toFixed(0) : '닷새 동안 ' + Math.abs(r5 * 100).toFixed(0)}% 빠졌습니다. 평가손익은 ${pct(h.ret)}입니다. 급락의 이유가 회사를 바꾸는 일인지, 가격만 바꾸는 일인지가 갈림길입니다. NEWS와 RESEARCH에서 이유를 확인할 수 있지만 결정은 지금 해야 합니다.`,
      opts: [{ ko: '버틴다', d: '아무것도 바꾸지 않는다' }, { ko: '전량 매도한다', d: `손실을 확정하고 약 ${won(h.val)}원을 회수` }, { ko: '더 산다(물타기)', d: `약 ${won(add)}원어치 추가 매수`, dis: cash < add || !canBuy(P, M, h.sym) ? '쓸 수 있는 현금이 부족합니다' : '' }] }); } }
    // 보유 종목 악재 징후
    if (cd('sign', 40)) for (const n of fresh) { if (!n.sign || n.fizz || !n.syms[0]) continue; const ev = M.evs.find(x => x.id === n.ev), h = stock.find(x => x.sym === n.syms[0]); if (!ev || !h || !['fraud', 'big_miss', 'bank_fail', 'strike'].includes(ev.k) || wt(h) < 0.05) continue;
      return mk('sign', { sym: h.sym, due: ev.on + 6, nid: n.id, snap: { L: [pos(h)] }, title: `${h.a.ko}에 나쁜 징후 — 먼저 움직일 것인가`, body: `「${n.head}」 — 아직 확인되지 않은 관측입니다. 현실이 되면 주가는 크게 빠질 수 있고, 아무 일 없이 지나갈 수도 있습니다. ${h.a.ko}는 금융자산의 ${(wt(h) * 100).toFixed(0)}%입니다. 결정한 뒤에도 RESEARCH의 심층 보고서로 가능성을 가늠할 수 있습니다.`,
        opts: [{ ko: '지켜본다', d: '확인될 때까지 보유' }, { ko: '절반을 줄인다', d: '틀려도 덜 아프게' }, { ko: '전량 매도한다', d: '의심스러우면 나온다' }] }); }
    // 실적 발표 전날
    if (cd('earn', 189)) for (const h of stock) { const co = M.cos[h.sym]; if (co.pending && co.relDay === d + 1 && wt(h) >= 0.15 && cd('earn:' + h.sym, 378)) return mk('earn', { sym: h.sym, due: d + 6, snap: { L: [pos(h)] },
      title: `${h.a.ko} 실적 발표 전날 — 비중을 그대로 둘 것인가`, body: `내일 ${h.a.ko}가 분기 실적을 발표합니다. 이 종목은 금융자산의 ${(wt(h) * 100).toFixed(0)}%입니다. 실적이 좋아도 기대에 못 미치면 주가는 빠집니다. 시장의 기대는 RESEARCH의 컨센서스에서 볼 수 있습니다.`,
      opts: [{ ko: '그대로 간다', d: '발표를 비중 그대로 맞는다' }, { ko: '절반을 줄이고 본다', d: '결과를 보고 다시 판단' }, { ko: '전량 매도한다', d: '발표 위험을 지지 않는다' }] }); }
    // 유상증자
    if (cd('offering', 60)) for (const n of fresh) { const h = n.type === 'offering' ? stock.find(x => x.sym === n.syms[0]) : null; if (!h || wt(h) < 0.05) continue;
      return mk('offering', { sym: h.sym, due: d + 63, nid: n.id, snap: { L: [pos(h)] }, title: `${h.a.ko} 유상증자 — 주주로 남을 것인가`, body: `「${n.head}」 — 새 주식이 발행되면 기존 주주의 몫은 희석됩니다. 다만 그 돈으로 회사가 살아나거나 성장한다면 이야기가 달라집니다. 조달한 돈이 어디에 쓰이는지가 핵심입니다.`,
        opts: [{ ko: '보유한다', d: '회사의 자금 사용을 믿는다' }, { ko: '절반을 줄인다', d: '희석 위험을 반으로' }, { ko: '전량 매도한다', d: '주주를 그만둔다' }] }); }
    // 급등한 보유 종목
    if (cd('surge', 126)) for (const h of stock) { if (h.ret >= 0.6 && wt(h) >= 0.15 && cd('surge:' + h.sym, 378)) { const stop = MM.roundPx(h.a, h.a.last * 0.88); return mk('surge', { sym: h.sym, due: d + 63, snap: { L: [pos(h)], stop: 0.88 },
      title: `${h.a.ko} ${pct(h.ret, 0)} — 수익을 지킬 것인가`, body: `${h.a.ko}의 평가수익률이 ${pct(h.ret, 0)}이 됐고, 금융자산의 ${(wt(h) * 100).toFixed(0)}%를 차지합니다. 더 오를 수도 있고, 한 번의 실적 쇼크로 수익의 상당 부분이 사라질 수도 있습니다.`,
      opts: [{ ko: '계속 보유한다', d: '달리는 말에서 내리지 않는다' }, { ko: '절반을 수익 실현한다', d: `약 ${won(h.val / 2)}원 회수` }, { ko: '손절매 주문으로 지킨다', d: `${won(stop)}원(현재가 −12%)에 전량 손절매 주문` }] }); } }
    // 상승장 소외
    if (k >= 126 && last({ c: ix }, 126) >= 0.2 && cash / fin >= 0.6 && cd('fomo', 252) && canBuy(P, M, 'MKT')) return mk('fomo', { due: d + 126, snap: { cash: Math.floor(cash / 2), mkt: 'MKT' },
      title: '시장은 달리는데 현금이 60% — 지금 탈 것인가', body: `종합지수가 반년 동안 ${pct(last({ c: ix }, 126), 0)} 올랐습니다. 금융자산의 ${((cash / fin) * 100).toFixed(0)}%가 현금입니다. 뒤늦게 올라타 꼭지를 잡을 수도 있고, 기다리다 더 멀어질 수도 있습니다.`,
      opts: [{ ko: '계획대로 기다린다', d: '현금을 그대로 둔다' }, { ko: '현금의 절반을 지금 넣는다', d: `MM 종합 ETF 약 ${won(cash / 2)}원어치` }, { ko: '현금의 4분의 1만 넣는다', d: `MM 종합 ETF 약 ${won(cash / 4)}원어치` }] });
    return null;
  }
  const FR = { deal: [0, 1, 0.5], crash: [0, 0.5, 0], plunge: [0, 1, 0], sign: [0, 0.5, 1], earn: [0, 0.5, 1], offering: [0, 0.5, 1], surge: [0, 0.5, 0], fomo: [0, 0, 0] };   // 선택지별 매도 비율
  MM.decide = function (G, i) {
    const { M, P } = G, D = P.pend, A = M.assets, msgs = []; if (!D) return { ok: false, msg: '결정할 사안이 없습니다.' }; if (!D.opts[i] || D.opts[i].dis) return { ok: false, msg: D.opts[i] ? D.opts[i].dis : '선택지가 없습니다.' };
    const tid0 = P.tid, sellF = (sym, f) => { const q = MM.rq(A[sym].cls, MM.availQty(P, M, sym) * f); if (q > 0) { const r = MM.placeOrder(P, M, { sym, side: 'sell', type: 'market', qty: q }); msgs.push(r.ok ? `${A[sym].ko} ${q.toLocaleString(KO)}주 매도` : r.msg); } };
    const buyAmt = (sym, amt) => { const a = A[sym], q = MM.rq(a.cls, Math.floor(amt / (a.last * 1.004) / MM.STEP[a.cls]) * MM.STEP[a.cls]); if (q > 0) { const r = MM.placeOrder(P, M, { sym, side: 'buy', type: 'market', qty: q, th: 'news' }); msgs.push(r.ok ? `${a.ko} ${q.toLocaleString(KO)}주 매수` : r.msg); } };
    const f = FR[D.k][i];
    if (f > 0) (D.snap.L || []).forEach(p => { if (A[p.sym].active) sellF(p.sym, f); });
    if (D.k === 'crash' && i === 2) buyAmt('MKT', D.snap.cash); if (D.k === 'plunge' && i === 2) buyAmt(D.sym, D.snap.add); if (D.k === 'fomo' && i > 0) buyAmt('MKT', i === 1 ? D.snap.cash : D.snap.cash / 2);
    if (D.k === 'surge' && i === 2) { const a = A[D.sym], q = MM.availQty(P, M, D.sym), r = q > 0 ? MM.placeOrder(P, M, { sym: D.sym, side: 'sell', type: 'stop', qty: q, stop: MM.roundPx(a, a.last * D.snap.stop) }) : { ok: false, msg: '주문 가능한 수량이 없습니다.' }; msgs.push(r.ok ? `${a.ko} 손절매 주문 접수` : r.msg); }
    const out = []; P.trades.filter(t => t.id > tid0).forEach(t => MM.tradeXP(G, t, out));
    P.decs.push({ id: D.id, k: D.k, d: D.d, sym: D.sym || null, title: D.title, body: D.body, opts: D.opts.map(o => o.ko), pick: i, snap: D.snap, due: D.due, res: null }); if (P.decs.length > 30) P.decs.shift();
    P.decLast = M.day; P.decCd[D.k] = M.day; if (D.sym) P.decCd[D.k + ':' + D.sym] = M.day; P.pend = null;
    return { ok: true, msg: `결정: ${D.opts[i].ko}`, msgs, out };
  };
  /* 판정일에 세 선택지의 결과를 실제 가격으로 나란히 계산한다(거래 비용·배당 제외, '아무것도 하지 않음' 대비 차이) */
  function decResolve(G, out) {
    const { M, P } = G, A = M.assets, d = M.day;
    for (const D of P.decs) {
      if (D.res || d < D.due) continue; const S = D.snap, ret = (sym, k) => { const a = A[sym], i0 = D.d - a.d0, end = k === 'deal' && a.acquired ? S.offer * (a.c[i0] / S.px) : a.bankrupt ? 0 : a.last; return end / a.c[i0] - 1; };
      const held = (S.L || []).reduce((s, p) => s + p.val * ret(p.sym, D.k), 0), sold = fr => -fr * held, mk = S.mkt ? ret(S.mkt) : 0; let v = FR[D.k].map(sold), note = '';
      if (D.k === 'crash') v[2] = S.cash * mk; else if (D.k === 'plunge') v[2] = S.add * ret(D.sym); else if (D.k === 'fomo') v = [0, S.cash * mk, (S.cash / 2) * mk];
      else if (D.k === 'surge') { const a = A[D.sym], i0 = D.d - a.d0, stop = a.c[i0] * S.stop; let hit = false; for (let i = i0 + 1; i < a.l.length; i++) if (a.l[i] <= stop) { hit = true; break; } v[2] = hit ? S.L[0].val * (S.stop - 1) - held : 0; note = hit ? '손절매 주문은 그 뒤 실제로 체결되는 가격까지 내려갔습니다.' : '손절매 가격까지 내려가지 않아 주문은 체결되지 않았습니다.'; }
      else if (D.k === 'deal') note = A[D.sym].acquired ? '인수는 완료됐고 보유자는 제안가를 받았습니다.' : '인수는 무산됐습니다.';
      const r0 = D.sym ? ret(D.sym, D.k) : mk; D.res = { d, v: v.map(Math.round), r: r0, note, best: v.indexOf(Math.max(...v)) };
      out.push({ t: 'gold', k: 'dec', did: D.id, m: `결정의 결과가 나왔습니다 — ${D.title.split(' — ')[0]}` });
    }
  }
  MM.decSeen = function (G, id) { const D = G.P.decs.find(x => x.id === id), out = []; if (D && D.res && !D.seen) { D.seen = 1; MM.addXP(G, 8, '결정 복기', out); } return out; };

  /* ═════════ 하루 진행에 연결 ═════════ */
  const adv0 = MM.advance;
  MM.advance = function (G) {
    const { M, P } = G; ensure(P); if (P.pend) MM.decide(G, P.pend.def);            // 결정을 미룬 채 시간이 가면 '아무것도 하지 않음'으로 처리
    const lv0 = P.lv, snap = M.rivals.map(r => { const pos = {}; for (const s in r.pos) pos[s] = [r.pos[s].qty, r.pos[s].cost]; return { nw: MM.rivalNW(M, r), pos }; });
    const res = adv0(G), out = [], d = M.day;
    rivalFeed(G, snap); newsSay(G, res); rankWatch(G, out); duelDay(G, out); rumorDay(G, out); decResolve(G, out);
    const dec = trigger(G, res); if (dec) { P.pend = dec; res.dec = dec; res.pause = true; }
    if (out.length) { res.out.push(...out); P.alerts = P.alerts.concat(out.map(e => ({ d, t: e.t, m: e.m, sym: e.sym || null, nid: e.nid || null, rid: e.rid || null, did: e.did || null }))).slice(-40); if (out.some(e => e.pause)) res.pause = true; }
    res.lvUp = res.lvUp || P.lv > lv0; return res;
  };
  const new0 = MM.newGame; MM.newGame = function (cfg) { const G = new0(cfg); ensure(G.P); G.P.cfg.pause.dec = true; return G; };
  const res0 = MM.restore; MM.restore = function (json) { const G = res0(json); ensure(G.P); if (G.P.cfg.pause && G.P.cfg.pause.dec === undefined) G.P.cfg.pause.dec = true; return G; };
})(typeof window !== 'undefined' ? window : globalThis);
