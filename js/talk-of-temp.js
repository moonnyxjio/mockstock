/* MARKET MASTERS — 비서실 직원의 보수 반응 대화 (Claude 임시 원고 — GPT 공식 원고 아님, QA-13)
   발동은 js/office.js MM.ofSetPay가 보낸다(of_pay_up · of_pay_cut · of_pay_peer · of_pay_ask · of_pay_warn). 화자는 사건이 정한다(bound: event, 분류 who: chief).
   대사는 거래 · 인사를 하지 않는다. 실제 효과(열의 · 의심 · 해이, 형평성 요구, 경고)는 엔진이 이미 반영했다. 공식 원고가 같은 id로 오면 공식이 먼저 쓰인다.
   집필 자료: docs/content/office-pay/ (tools/content/office-pay-export.cjs) */
(function (root) {
  const MM = root.MM || (root.MM = {});
  const C = [], add = c => C.push(Object.assign({ src: 'temp', who: 'chief', start: 'a' }, c));
  const V = (v, ...s) => ({ if: { var: v }, s });
  add({ id: 'TMP-OF-PAY-UP', title: '파격적인 연봉', on: 'of_pay_up', imp: 2, n: {
    a: { s: ['연봉이 {pay}… 시장의 {mult}입니다.'], alt: [
      V('zeal', '{pay}요? 회장님, 이 돈값 하겠습니다.', '오늘부터 퇴근 시간은 잊겠습니다.'),
      V('doubt', '{pay}라니요. 시장의 {mult}입니다.', '실례지만, 제게 바라시는 게 따로 있습니까?'),
      V('slack', '{pay}. 감사합니다.', '…이 정도면 당분간 이직 사이트는 안 봐도 되겠네요.')],
      q: [{ t: '그동안 고생했으니까요', to: 'y', fx: { trust: 2 } }, { t: '그만큼 결과로 보여 주세요', to: 'n', fx: { resp: 1 } }] },
    y: { s: ['…알겠습니다.'], alt: [V('doubt', '그 말을 믿어 보겠습니다.'), V('zeal', '평생 잊지 않겠습니다.')], end: 1 },
    n: { s: ['알겠습니다.'], alt: [V('slack', '네, 네. 물론이죠.'), V('zeal', '기대 이상으로 보여 드리겠습니다.')], end: 1 } } });
  add({ id: 'TMP-OF-PAY-CUT', title: '연봉 삭감', on: 'of_pay_cut', imp: 2, n: {
    a: { s: ['연봉이 {pay}로 줄었습니다. {cut} 삭감입니다.', '이유를 여쭤봐도 되겠습니까.'],
      q: [{ t: '사정이 어렵습니다', to: 'y', fx: { trust: 1 } }, { t: '성과가 부족했습니다', to: 'n', fx: { grudge: 2 } }] },
    y: { s: ['…알겠습니다. 버텨 보겠습니다.'], end: 1 }, n: { s: ['그렇게 보셨군요.'], end: 1 } } });
  add({ id: 'TMP-OF-PAY-PEER', title: '동료의 연봉', on: 'of_pay_peer', imp: 1, n: {
    a: { s: ['{peer} 씨 연봉 이야기, 사무실에 다 퍼졌습니다.', '저와 {gap} 차이라더군요.'],
      q: [{ t: '그 사람 몫이 따로 있어요', to: 'y' }, { t: '당신 몫도 생각하고 있어요', to: 'n', fx: { trust: 1 } }] },
    y: { s: ['…네.'], end: 1 }, n: { s: ['기다려 보겠습니다.'], end: 1 } } });
  add({ id: 'TMP-OF-PAY-ASK', title: '형평성 인상 요구', on: 'of_pay_ask', imp: 2, n: {
    a: { s: ['{peer} 씨 인상 이후로 생각이 많아졌습니다.', '저도 {pay}는 받아야 맞다고 봅니다.', '6주 안에 답을 주십시오. 연봉은 직원 카드에서 정하실 수 있습니다.'],
      q: [{ t: '검토해 볼게요', to: 'y' }, { t: '비교하지 마세요', to: 'n', fx: { grudge: 2 } }] },
    y: { s: ['기다리겠습니다.'], end: 1 }, n: { s: ['…비교하게 만든 건 제가 아닙니다.'], end: 1 } } });
  add({ id: 'TMP-OF-PAY-WARN', title: '비서실장의 경고', on: 'of_pay_warn', imp: 2, n: {
    a: { s: ['회장님, {peer} 건으로 말씀드립니다.', '시장 연봉의 {mult}입니다. 다른 직원들이 이미 수군거립니다.', '돈은 회장님 돈이지만, 조직은 형평으로 굴러갑니다.'],
      q: [{ t: '알아서 다독여 주세요', to: 'y', fx: { trust: 1 } }, { t: '제 돈입니다', to: 'n', fx: { resp: -1 } }] },
    y: { s: ['노력해 보겠습니다. 장담은 못 합니다.'], end: 1 }, n: { s: ['…물론입니다. 기록은 남겨 두겠습니다.'], end: 1 } } });
  (MM.TALK_PACKS = MM.TALK_PACKS || []).push({ id: 'temp-of-pay', src: 'temp', note: 'Claude 임시 대화(QA-13 비서실 보수 반응) — GPT 공식 원고로 교체 예정', convs: C });
})(typeof window !== 'undefined' ? window : globalThis);
