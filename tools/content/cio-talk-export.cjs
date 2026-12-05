// CIO(패밀리오피스 운용 책임자) 대사 집필 자료 내보내기 — GPT 공식 원고 집필용
// 실행: node tools/content/cio-talk-export.cjs  → docs/content/cio/ 에 JSON 3개를 다시 만든다 (손으로 고치지 않는다)
// 원본: js/talk-fo-temp.js(임시 대사) · js/family.js(성향 · 등급 · 전략) · js/wealth.js(사건 종류 · 기억) · js/talk.js(조건 · 변수 · 답장 동작)
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '../..'), OUT = path.join(ROOT, 'docs/content/cio');
globalThis.window = globalThis;
for (const f of ['build', 'data', 'engine', 'ledger', 'analytics', 'game', 'life', 'office-text', 'office', 'mansion', 'family', 'wealth', 'talk-fo-temp']) require(path.join(ROOT, 'js', f + '.js'));
const MM = globalThis.MM, pack = MM.TALK_PACKS.find(p => p.id === 'temp-fo');
const src = fs.readFileSync(path.join(ROOT, 'js/talk.js'), 'utf8'), m = /const IC_TALK = (\{[^}]*\})/.exec(src);
const IC_TALK = m ? Function('return ' + m[1])() : {};
/* 사건 → 대화 발동 이름 · 값 · 답장 */
const EV = {
  'fo.trade.ask': { on: 'ic_trade_ask', when: '자동 승인 한도를 넘는 증권 매수·매도 결재', vars: { sym: '종목 이름', side: '매수 | 매도', amt: '금액(○억원)' }, act: { approve: '결재 승인 → 실제 주문(큰 주문은 나눠 체결)', reject: '반려' } },
  'fo.priv.propose': { on: 'ic_priv_propose', when: '비상장 투자 · 후속 투자 제안', vars: { name: '회사 이름', amt: '투자액', score: '실사 점수(신규만)', follow: '후속 투자면 1' }, act: { approve: '투자 실행', reject: '반려(같은 회사는 다시 안 올림)' } },
  'fo.re.propose': { on: 'ic_re_propose', when: '부동산 매입 · 매각 제안', vars: { name: '건물 이름', amt: '금액', buy: '매입이면 1', sell: '매각이면 1' }, act: { approve: '실행', reject: '보류' } },
  'fo.raise.ask': { on: 'ic_raise_ask', when: '연봉 인상 요청(계약 갱신 때 포함)', vars: { pct: '인상률(○%)', pay: '요구 연봉', renew: '계약 갱신이면 1' }, act: { accept: '인상(만족 +15)', decline: '거절(만족 −20, 기억에 남음)' } },
  'fo.offer': { on: 'ic_offer', when: '다른 곳의 이직 제안', vars: { who: '제안한 곳', pay: '제안 연봉' }, act: { match: '같은 조건으로 붙잡음', letgo: '보냄(책임자 떠남)' } },
  'fo.strat.suggest': { on: 'ic_strat_suggest', when: '책임자의 전략 변경 제안', vars: { from: '지금 전략', to: '제안 전략', dd: '고점 대비 손실', r63: '석 달 시장 수익률', insist: '거절당한 제안을 다시 꺼내면 1' }, act: { accept: '전략 변경', decline: '유지(기억에 남음)' } },
  'fo.alert': { on: 'ic_alert', when: '손실이 보고 기준을 넘음', vars: { dd: '고점 대비 손실', limit: '보고 기준' }, act: null },
  'fo.perf': { on: 'ic_perf', when: '연간 성과가 시장보다 높음(허세형은 작은 차이도)', vars: { ret: '수익률', bench: '시장' }, act: null },
  'fo.quit.intent': { on: 'ic_quit_intent', when: '만족도 40 미만 — 사직 예고', vars: { sat: '만족도(숫자 — 대사에 직접 쓰지 않는 것을 권함)' }, act: null },
  'fo.bonus': { on: 'ic_bonus', when: '연간 성과 보수 지급', vars: { amt: '보수', alpha: '시장 대비 초과 수익' }, act: null },
  'fo.contract': { on: 'ic_contract', when: '계약 갱신', vars: { until: '새 계약 만료일' }, act: null }
};
for (const k in EV) EV[k].imp = IC_TALK[k] != null ? IC_TALK[k] : null;
const personas = Object.keys(MM.FO_PERSONAS).map(k => ({ key: k, ko: MM.FO_PERSONAS[k], how: MM.FO_PERSONA_D[k] }));
const memory = { raise: '연봉 인상을 받아 줌 (x=인상률%)', raiseNo: '연봉 인상 거절당함 (x=%)', ignored: '연봉 협상에 답을 못 받음', matched: '이직 제안을 같은 조건으로 붙잡아 줌 (x=제안한 곳)', bonus: '성과 보수 받음 (x=금액)', nobonus: '성과 보수 없음', stratYes: '전략 제안 수락됨 (x=전략 키)', stratNo: '전략 제안 거절됨 (x=전략 키)' };
const spec = {
  v: 1, made: new Date().toISOString().slice(0, 10), speaker: 'cio', speakerKey: 'fo:<책임자 key> — 책임자가 바뀌면 다른 사람이다',
  events: EV, personas, grades: MM.FO_GRADES.map(g => ({ grade: g[0], skill: [g[1], g[2] - 1] })), strategies: Object.fromEntries(Object.entries(MM.FO_STRATS).map(([k, v]) => [k, v.ko])),
  conditions: {
    persona: '{ "persona": "showoff" } 또는 { "persona": ["genius","showoff"] } — 지금 책임자의 성향',
    ic: '{ "ic": "open" } — 연결된 사건이 아직 처리되지 않았을 때만(결정 답장에 꼭 붙인다)',
    var: '{ "var": "renew" } — 그 값이 있을 때만',
    rel: '{ "rel": { "trust": ">=10" } } — 관계(친밀 aff · 신뢰 trust · 존경 resp · 경쟁심 riv · 불만 grudge)',
    tag: '{ "tag": "키" } · { "notag": "키" } — 이 대화 그래프가 남긴 기억 태그'
  },
  actions: 'act: "ic:<응답>" — 사건의 응답(events[].act) 하나. 엔진(MM.icAction)이 화면과 같은 결재·협상 함수를 부른다. 실패하면 엔진 메시지가 남고 fail 노드로 간다. 대사만으로는 아무 거래도 일어나지 않는다.',
  followUp: 'end 노드에 then: { id, after } — after 거래일 뒤 같은 사람이 이어서 연락(talk.js 공통 규칙)',
  memory: { stored: memory, where: 'P.fo.mgr.mem (최근 30건) — 메신저 「사람」 탭에 보이고, 앞으로 조건으로 쓰려면 엔진 쪽 추가가 필요하다(지금 조건으로 읽지 않음)' },
  replace: [
    '같은 id로 공식 대화를 만든다(src: "official"). 엔진은 공식 > 프로토타입 > 임시 순으로 고른다(talk.js rank).',
    '공식 팩은 js/talk-volNN.js처럼 MM.TALK_PACKS에 넣는다. tools/content/conv-build.cjs가 검증(id 중복 · 연결 · 순환 · 태그)한다.',
    '임시 팩(js/talk-fo-temp.js)은 지우지 않는다 — 공식이 없는 사건의 대체이자 저장 기록 호환용.',
    '결정 답장 규칙: act는 events[].act 키만, need.ic = "open" 필수, fail 노드 권장.',
    '값은 vars에 있는 것만. 숫자를 지어내지 않는다.'
  ],
  wants: '업무 보고 외에: 투자 철학, 자존심, 고집(insist), 농담, 플레이어와의 관계(rel), 지난 일 기억(memory). 플레이어의 판단에 반박해도 된다 — 실제 실행은 엔진 권한 규칙이 결정한다.'
};
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'cio-spec.json'), JSON.stringify(spec, null, 1));
fs.writeFileSync(path.join(OUT, 'cio-temp-convs.json'), JSON.stringify({ pack: pack.id, src: pack.src, note: pack.note, nudge: pack.nudge, convs: pack.convs }, null, 1));
const lines = []; for (const c of pack.convs) { lines.push(`## ${c.id} — ${c.title} (on: ${c.on}, 중요도 ${c.imp})`); for (const [id, nd] of Object.entries(c.n)) { lines.push(`- **${id}**: ${(nd.s || []).join(' / ')}`); for (const a of nd.alt || []) lines.push(`  - 조건 ${JSON.stringify(a.if)}: ${a.s.join(' / ')}`); for (const q of nd.q || []) lines.push(`  - 답장 「${q.t}」 → ${q.to}${q.act ? ' · ' + q.act : ''}${q.fx ? ' · ' + JSON.stringify(q.fx) : ''}`); if (nd.end) lines.push('  - (끝)'); } lines.push(''); }
fs.writeFileSync(path.join(OUT, 'cio-temp-convs.md'), `# CIO 임시 대사 전체 (자동 생성 — 손으로 고치지 않는다)\n\n원본 js/talk-fo-temp.js · 생성 tools/content/cio-talk-export.cjs\n\n${lines.join('\n')}`);
console.log(`docs/content/cio: 대화 ${pack.convs.length}개 · 사건 ${Object.keys(EV).length}종 · 성향 ${personas.length}종`);
