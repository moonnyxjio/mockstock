// 비서실 보수 반응 대사 집필 자료 내보내기 (QA-13, GPT 공식 원고용) — node tools/content/office-pay-export.cjs → docs/content/office-pay/
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '../..'), OUT = path.join(ROOT, 'docs/content/office-pay');
globalThis.window = globalThis; for (const f of ['build', 'data', 'engine', 'ledger', 'analytics', 'game', 'life', 'office-text', 'office', 'talk-of-temp']) require(path.join(ROOT, 'js', f + '.js'));
const MM = globalThis.MM, pack = MM.TALK_PACKS.find(p => p.id === 'temp-of-pay');
const spec = { v: 1, made: new Date().toISOString().slice(0, 10), speaker: '사건이 정한다(bound: event) — 키 of:<직원 id>, 분류 who: chief',
  events: {
    of_pay_up: { when: '연봉을 시장의 3배 이상 또는 지금의 2배 이상으로 올림', vars: { name: '직원 이름', pay: '새 연봉', mult: '시장 대비 배수', zeal: '정서형(또는 완벽한 비서) — 열의: 반년 명령 기간 −20% · 실패 −40% · 이직 제안 무시', doubt: '원칙형 — 의심: 신뢰 −10, 석 달 뒤 회복', slack: '실리형 — 해이: 반년 명령 기간 +30% · 실패 +50%' }, engineEvent: 'of.pay (react)' },
    of_pay_cut: { when: '연봉 삭감', vars: { name: '', pay: '새 연봉', cut: '삭감률' }, engineEvent: 'of.pay (react: cut)', effect: '만족도 −(삭감률×80) · 신뢰 −15 · 반응 효과 사라짐' },
    of_pay_peer: { when: '동료의 파격 인상을 본 직원(능력 55 미만)', vars: { name: '', peer: '인상받은 동료', gap: '시장 대비 배수 차이' }, effect: '만족도 −(최대 15)' },
    of_pay_ask: { when: '동료의 파격 인상을 본 능력 55 이상 직원 — 형평성 인상 요구(6주)', vars: { name: '', peer: '', pay: '요구 연봉' }, effect: '기한 안에 요구액 이상이면 해소, 아니면 만족도 −15 · 신뢰 −10' },
    of_pay_warn: { when: '시장 5배 이상 인상 — 비서실장 경고', vars: { name: '비서실장', peer: '인상받은 직원', mult: '배수' } } },
  tones: MM.OF_TXT.tones, replace: ['같은 id(TMP-OF-PAY-…)로 공식 대화를 만든다(src: official) — 공식이 먼저 쓰인다.', '대사로 인사 · 지급을 하지 않는다. 효과는 엔진이 이미 반영했다.', '스키마 docs/content/CONV_GRAPH_SPEC.md, 시험 tools/qa/fable/tic01.js'] };
fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, 'office-pay-spec.json'), JSON.stringify(spec, null, 1)); fs.writeFileSync(path.join(OUT, 'office-pay-temp-convs.json'), JSON.stringify({ pack: pack.id, src: pack.src, note: pack.note, convs: pack.convs }, null, 1));
console.log('docs/content/office-pay: 대화 ' + pack.convs.length + ' · 사건 ' + Object.keys(spec.events).length);
