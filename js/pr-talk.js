/* MARKET MASTERS — 개인 세제 · 위험 사건 → 대사 엔진 연결 (8.6.38). js/talk.js 뒤에 읽는다.
   세제(js/ptax2.js) · 위험(js/threat.js)이 「실제로 일어난 일」을 대사 엔진의 발동으로 보낸다. 문장은 여기에 없다 — 원고(docs/content/conv-volNN.md)가 이 발동 이름을 쓰면 대화가 열리고, 원고가 없으면 아무 일도 없다.
   화자는 실제 인물 키(of:<비서실 직원 id> · rv:<라이벌> · fo · tl:<인재 id>)만 쓴다. 그 사람이 없으면 보내지 않는다. 인물을 만들어 내지 않는다. */
(function (root) {
  'use strict';
  const MM = root.MM; if (!MM || !MM.cxDeclare || !MM.cxEmit) return;
  MM.PR_TALK = {
    tax_bill: { vars: ['amt', 'days'], desc: '세금 정산 고지 — 화자: 일정 담당 비서실 직원' },
    tax_due_soon: { vars: ['amt', 'days'], desc: '세금 납부 기한 10거래일 전(아직 안 냄)' },
    tax_short: { vars: ['gap', 'days'], desc: '기한 21거래일 전인데 현금이 모자람' },
    tax_late: { vars: ['left', 'pen'], desc: '세금을 기한까지 내지 못함' },
    risk_sign: { vars: ['type', 'target', 'days'], desc: '위험 징후 — 화자: 사건과 얽힌 실제 인물, 없으면 경호 · 총괄 담당 직원' },
    risk_offer: { vars: ['name', 'ask', 'mult'], desc: '투자 제안이 들어옴(사기일 수 있음) — 화자: 제안을 가져온 실제 인물' },
    risk_hit: { vars: ['type', 'loss', 'days'], desc: '사건 발생 — 대응을 골라야 함' },
    risk_probe: { vars: ['type', 'found'], desc: '징후를 조사한 결과' },
    risk_resolved: { vars: ['type', 'result', 'rec'], desc: '사건이 끝남' },
    risk_after: { vars: ['type', 'effect'], desc: '사건의 후속 영향(소송 · 평판 · 직원 신뢰 · 회수)' }
  };
  for (const k in MM.PR_TALK) MM.cxDeclare(k, Object.assign({ bound: 'event' }, MM.PR_TALK[k]));
  /* who: { key, name, src } — 실제 인물. inst가 같으면 한 번만 보낸다 */
  MM.prTalk = function (G, on, inst, vars, who, imp) { if (!MM.PR_TALK[on] || !who || !who.key) return false; try { const r = MM.cxEmit(G, on, { bind: { key: who.key, name: who.name, src: who.src || 'office' }, vars: vars || {}, imp: imp == null ? 1 : imp, inst }); return !!(r && r.ok); } catch (e) { return false; } };   // 대사 엔진이 바뀌어도 세제 · 위험은 그대로 돈다
})(typeof window !== 'undefined' ? window : globalThis);
