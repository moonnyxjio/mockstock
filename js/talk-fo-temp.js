/* MARKET MASTERS — INNER CIRCLE 6차 · 패밀리오피스 운용 책임자의 메신저 연락 (Claude 임시 원고 — GPT 공식 원고 아님)
   ※ 시험·연결용 임시 대사다. GPT 공식 원고가 오면 같은 id로 공식 팩(src: 'official')을 넣는다 — 엔진은 공식 > 프로토타입 > 임시 순으로 고른다.
   스키마: docs/content/CONV_GRAPH_SPEC.md. 화자 'cio' = 지금의 운용 책임자(P.fo.mgr). 사건 데이터는 js/talk.js의 icVars가 채운다(docs/IC_EVENTS.md).
   지키는 것
   - 대사는 거래를 하지 않는다. 결정 답장에만 act: 'ic:<응답>'을 달고, 엔진(MM.icAction)이 기존 결재·협상 함수로 실행·재검증한다.
   - 응답 답장에는 need: { ic: 'open' } — 화면에서 먼저 처리되면 단추가 사라진다.
   - 숫자·이름은 사건 값만 쓴다. 성향(persona)은 alt 줄로만 바꾼다: cautious 신중 · aggressive 공격 · genius 냉철한 천재 · showoff 허세 · awkward 소통 서툼. */
(function (root) {
  const MM = root.MM || (root.MM = {});
  const C = [], add = c => C.push(Object.assign({ src: 'temp', who: 'cio', start: 'a' }, c));
  const P = (p, ...s) => ({ if: { persona: p }, s });
  const YES = (t, act, to) => ({ t, act: 'ic:' + act, to: to || 'y', need: { ic: 'open' } }), NO = (t, act, to) => ({ t, act: 'ic:' + act, to: to || 'n', need: { ic: 'open' } });
  const FAIL = { s: ['…처리가 안 됐습니다. FAMILY OFFICE 화면에서 상황을 확인해 주십시오.'], alt: [P('awkward', '…안 됐어요.', '화면에서 봐 주세요.')], end: 1 };

  add({ id: 'TMP-FO-TRADE', title: '매매 결재 요청', on: 'ic_trade_ask', imp: 2, n: {
    a: { s: ['{sym} {side}, {amt}입니다.', '자동 승인 한도를 넘어 결재 올립니다.'], alt: [
      P('cautious', '{sym} {side} 건입니다. {amt}.', '한도를 넘는 금액이라 혼자 정하지 않았습니다.'),
      P('aggressive', '{sym} {side}. {amt}.', '지금 해야 합니다. 결재만 주세요.'),
      P('genius', '{sym} {side} {amt}.', '근거는 화면에 있습니다. 승인 여부만.'),
      P('showoff', '회장님, {sym} {side} {amt} 올립니다.', '이런 자리는 아무나 못 봅니다.'),
      P('awkward', '저… {sym}요.', '{side}. {amt}.', '결재…가 필요해서요.')],
      q: [YES('승인합니다', 'approve'), NO('이번 건은 반려합니다', 'reject')] },
    y: { s: ['실행했습니다.'], alt: [P('showoff', '역시 보는 눈이 있으십니다.'), P('awkward', '네. 했습니다.')], end: 1 },
    n: { s: ['알겠습니다. 반려로 처리합니다.'], alt: [P('aggressive', '…알겠습니다.', '다음에 같은 자리가 오면 다시 올리겠습니다.'), P('genius', '기록해 두겠습니다.')], end: 1 },
    fail: FAIL } });

  add({ id: 'TMP-FO-PRIV', title: '비상장 투자 제안', on: 'ic_priv_propose', imp: 2, need: { var: 'score' }, n: {
    a: { s: ['{name} 투자 제안입니다.', '실사 점수 {score}점, 투자액 {amt}.'], alt: [
      P('cautious', '{name} 건입니다. 실사 점수 {score}점.', '{amt}. 폐업 위험도 같이 적어 두었습니다.'),
      P('aggressive', '{name}. {score}점.', '{amt} 넣읍시다.'),
      P('genius', '{name}, {score}점. {amt}.', '숫자는 거짓말 안 합니다.'),
      P('showoff', '{name} — 제가 먼저 찾은 회사입니다.', '{score}점, {amt}.'),
      P('awkward', '{name}…요.', '{score}점이에요. {amt}.')],
      q: [YES('투자합니다', 'approve'), NO('이번엔 넘어갑니다', 'reject')] },
    y: { s: ['투자 실행했습니다. 진행 상황은 보고서로 올리겠습니다.'], end: 1 },
    n: { s: ['반려했습니다. 같은 회사는 다시 올리지 않겠습니다.'], end: 1 }, fail: FAIL } });

  add({ id: 'TMP-FO-PRIV-FOLLOW', title: '후속 투자 제안', on: 'ic_priv_propose', imp: 2, need: { var: 'follow' }, n: {
    a: { s: ['{name} 후속 라운드입니다. {amt}.'], alt: [P('cautious', '{name} 후속 라운드입니다. {amt}.', '지분이 줄어드는 걸 막는 정도로만 잡았습니다.'), P('aggressive', '{name} 후속입니다. {amt}. 더 넣어도 됩니다.')],
      q: [YES('따라 들어갑니다', 'approve'), NO('이번 라운드는 빠집니다', 'reject')] },
    y: { s: ['참여했습니다.'], end: 1 }, n: { s: ['빠지겠습니다.'], end: 1 }, fail: FAIL } });

  add({ id: 'TMP-FO-RE-BUY', title: '부동산 매입 제안', on: 'ic_re_propose', imp: 2, need: { var: 'buy' }, n: {
    a: { s: ['{name} 매입 제안입니다. {amt}.'], alt: [P('cautious', '{name}입니다. {amt}.', '공실과 운영비를 보수적으로 잡았습니다.'), P('showoff', '{name} — 이런 매물은 잘 안 나옵니다. {amt}.')],
      q: [YES('매입합니다', 'approve'), NO('보류합니다', 'reject')] },
    y: { s: ['매입했습니다.'], end: 1 }, n: { s: ['보류하겠습니다.'], end: 1 }, fail: FAIL } });

  add({ id: 'TMP-FO-RE-SELL', title: '부동산 매각 제안', on: 'ic_re_propose', imp: 2, need: { var: 'sell' }, n: {
    a: { s: ['{name} 매각을 제안합니다. 예상 {amt}.'], alt: [P('aggressive', '{name}, 팔 때입니다. {amt}.')],
      q: [YES('매각합니다', 'approve'), NO('계속 보유합니다', 'reject')] },
    y: { s: ['매각했습니다.'], end: 1 }, n: { s: ['보유하겠습니다.'], end: 1 }, fail: FAIL } });

  add({ id: 'TMP-FO-RAISE', title: '연봉 협상', on: 'ic_raise_ask', imp: 2, n: {
    a: { s: ['연봉 이야기를 드려도 되겠습니까.', '{pct} 인상, {pay}를 요청드립니다.'], alt: [
      { if: { var: 'renew' }, s: ['계약 갱신 건입니다.', '운용 규모가 커졌으니 {pay}({pct} 인상)로 맞춰 주셨으면 합니다.'] },
      P('genius', '{pay}. {pct} 인상입니다.', '성과는 숫자로 보셨을 겁니다.'),
      P('showoff', '시장에서 저를 얼마에 부르는지 아십니까.', '{pay}면 싸게 드리는 겁니다. {pct}.'),
      P('awkward', '저… 연봉 얘긴데요.', '{pct}… {pay}요.')],
      q: [YES('올려 드리죠', 'accept'), NO('지금은 어렵습니다', 'decline')] },
    y: { s: ['감사합니다. 숫자로 갚겠습니다.'], alt: [P('awkward', '…감사합니다.')], end: 1 },
    n: { s: ['…알겠습니다.'], alt: [P('genius', '알겠습니다. 기억하겠습니다.'), P('showoff', '아쉽네요. 정말로.')], end: 1 }, fail: FAIL } });

  add({ id: 'TMP-FO-OFFER', title: '이직 제안을 받았다', on: 'ic_offer', imp: 2, n: {
    a: { s: ['미리 말씀드립니다.', '{who}에서 {pay}를 제안받았습니다.'], alt: [
      P('showoff', '{who}에서 연락이 왔습니다. {pay}.', '뭐, 예상은 했습니다.'),
      P('cautious', '숨길 일이 아니라서 말씀드립니다.', '{who}에서 {pay}를 제시했습니다.'),
      P('awkward', '저… {who}에서요.', '{pay}…래요.')],
      q: [YES('같은 조건으로 맞춰 드릴게요', 'match'), NO('좋은 기회네요. 보내 드리죠', 'letgo')] },
    y: { s: ['남겠습니다.'], alt: [P('showoff', '역시 회장님이십니다.')], end: 1 },
    n: { s: ['그동안 감사했습니다.'], end: 1 }, fail: FAIL } });

  add({ id: 'TMP-FO-STRAT', title: '전략 변경 제안', on: 'ic_strat_suggest', imp: 2, n: {
    a: { s: ['운용 전략을 {from}에서 {to}(으)로 바꾸자고 제안합니다.'], alt: [
      { if: { var: 'insist', persona: ['genius', 'showoff'] }, s: ['지난번에 거절하셨던 그 이야기입니다.', '{from} → {to}. 생각은 그대로입니다.'] },
      P('cautious', '고점 대비 {dd} 빠졌습니다.', '{from}에서 {to}(으)로 낮추는 걸 제안합니다.'),
      P('aggressive', '석 달 시장이 {r63}입니다.', '{from}은 너무 얌전합니다. {to}(으)로 갑시다.'),
      P('genius', '{from} → {to}.', '이유는 보고서에 있습니다.')],
      q: [YES('그렇게 바꿉시다', 'accept'), NO('지금 전략을 유지합니다', 'decline')] },
    y: { s: ['바꿨습니다. 다음 리밸런싱부터 반영됩니다.'], end: 1 },
    n: { s: ['알겠습니다.'], alt: [P('genius', '알겠습니다. 다시 말씀드릴 날이 올 겁니다.'), P('showoff', '…나중에 제 말이 맞았다고 하실 겁니다.')], end: 1 }, fail: FAIL } });

  add({ id: 'TMP-FO-ALERT', title: '손실 경보', on: 'ic_alert', imp: 1, n: {
    a: { s: ['보고드립니다. 위탁 자산이 고점 대비 {dd} 빠졌습니다.', '정해 주신 보고 기준은 {limit}입니다.'], alt: [
      P('cautious', '기준 {limit}를 넘었습니다. 고점 대비 {dd}.', '현금 비중을 다시 보겠습니다.'),
      P('aggressive', '{dd} 빠졌습니다. 기준 {limit}.', '흔들릴 때가 사는 때입니다.'),
      P('showoff', '{dd}… 이 정도는 다들 빠졌습니다.', '(보고 기준 {limit})'),
      P('awkward', '저… {dd} 빠졌어요.', '기준이 {limit}라서요.')],
      q: [{ t: '확인했습니다', to: 'y', fx: { trust: 1 } }, { t: '버틸 수 있겠어요?', to: 'q', fx: { trust: -1 } }] },
    y: { s: ['계속 지켜보겠습니다.'], end: 1 },
    q: { s: ['전략과 한도 안에서 움직이고 있습니다. 바꾸실 거면 FAMILY OFFICE에서 정해 주십시오.'], alt: [P('aggressive', '버팁니다. 그게 일입니다.')], end: 1 } } });

  add({ id: 'TMP-FO-PERF', title: '연간 성과', on: 'ic_perf', imp: 1, n: {
    a: { s: ['올해 위탁 자산 {ret}, 시장 {bench}였습니다.'], alt: [
      P('showoff', '보셨습니까? {ret}. 시장은 {bench}.', '이게 제 값입니다.'),
      P('genius', '{ret}. 시장 {bench}.'),
      P('cautious', '올해 {ret}입니다. 시장 {bench}. 운도 있었습니다.'),
      P('awkward', '저… {ret}요. 시장은 {bench}.')],
      q: [{ t: '잘했어요', to: 'y', fx: { resp: 2, aff: 1 } }, { t: '운이 좋았네요', to: 'n', fx: { grudge: 1 } }] },
    y: { s: ['내년에도 숫자로 말씀드리겠습니다.'], alt: [P('showoff', '당연한 결과죠.')], end: 1 },
    n: { s: ['…운도 실력입니다.'], alt: [P('cautious', '그 말씀도 맞습니다.')], end: 1 } } });

  add({ id: 'TMP-FO-QUIT', title: '책임자의 고민', on: 'ic_quit_intent', imp: 2, n: {
    a: { s: ['드릴 말씀이 있습니다.', '요즘 이 자리에 계속 있어야 하나 생각하고 있습니다.'], alt: [
      P('showoff', '솔직히 말씀드리죠. 저를 원하는 곳은 많습니다.'), P('awkward', '저… 요즘 좀…', '그만둘까 생각 중이에요.'), P('genius', '계속 일할지 다시 계산하고 있습니다.')],
      q: [{ t: '무엇이 문제인지 말해 줘요', to: 'w', fx: { trust: 2 } }, { t: '알겠어요', to: 'k', fx: { aff: -1 } }] },
    w: { s: ['대우와 권한, 둘 다입니다.', '조건은 FAMILY OFFICE에서 보시면 아실 겁니다.'], end: 1 },
    k: { s: ['…네.'], end: 1 } } });

  add({ id: 'TMP-FO-BONUS', title: '성과 보수', on: 'ic_bonus', imp: 1, n: {
    a: { s: ['올해 성과 보수 {amt} 받았습니다. 시장 대비 {alpha}였습니다.'], alt: [P('showoff', '성과 보수 {amt}. 제 몫을 했다는 뜻이죠.'), P('awkward', '보수… {amt} 받았어요. 감사합니다.')], end: 1 } } });

  add({ id: 'TMP-FO-CONTRACT', title: '계약 갱신', on: 'ic_contract', imp: 0, n: {
    a: { s: ['계약을 갱신했습니다. {until}까지입니다.'], alt: [P('awkward', '계약… 갱신했어요. {until}까지요.')], end: 1 } } });

  const NUDGE = { cio: ['확인 부탁드립니다.', '결재가 아직입니다.', '답이 없으시면 그대로 기다리겠습니다.'] };
  (MM.TALK_PACKS = MM.TALK_PACKS || []).push({ id: 'temp-fo', src: 'temp', note: 'Claude 임시 대화(INNER CIRCLE 6차 운용 책임자) — GPT 공식 원고로 교체 예정', convs: C, nudge: NUDGE });
})(typeof window !== 'undefined' ? window : globalThis);
