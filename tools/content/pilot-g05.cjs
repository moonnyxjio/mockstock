/* GPT INTERACTION V2 프로토타입의 G05 그래프 → 대화 그래프 규격(CONV_GRAPH_SPEC) 팩 js/talk-pilot.js
   실행: node tools/content/pilot-g05.cjs   ·  문장은 옮기기만 한다(고치지 않는다). 화자 유형(slot) → 라이벌 키, choices → q, terminal → end.
   콜백(callbacks[])은 그 화자에게 남는 기억 태그 + 한 줄짜리 콜백 대화로 옮긴다 */
'use strict';
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const ROOT = path.resolve(__dirname, '../..'), src = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs/content/pilot-g05-source.json'), 'utf8')).graph;
const SLOT = { VALUE: 'value', GROWTH: 'growth', MOMENTUM: 'momo', DIVIDEND: 'income', MACRO: 'macro', COMMODITY: 'cmdty', RISK: 'risk', CONTRARIAN: 'contra' };
const cbTag = {}; for (const c of src.callbacks || []) cbTag[c.tag] = `g05_${c.tag}`;
const n = {};
for (const [id, nd] of Object.entries(src.nodes)) {
  const s = nd.lines.map(l => { assert(SLOT[l.slot], 'slot ' + l.slot); return [SLOT[l.slot], l.text]; });
  if (nd.terminal) { n[id] = { s, end: 1 }; continue; }
  assert(nd.choices && nd.choices.length, id + ' 선택지 없음');
  n[id] = { s, q: nd.choices.map(c => { const q = { t: c.text, to: c.next }; const cb = (c.tags || []).find(t => cbTag[t]); if (cb) { const who = SLOT[src.callbacks.find(x => x.tag === cb).slot]; q.tag = `${who}:${cbTag[cb]}`; } return q; }) };
}
const convs = [{ id: src.id, who: 'grp', title: src.title, on: 'group_g05', imp: 2, cool: 1, start: src.entry, src: 'pilot', n }];
const tags = {};
for (const c of src.callbacks || []) { const who = SLOT[c.slot], tag = cbTag[c.tag]; tags[tag] = '시장 급락 날 단체방에서 강태오의 「장 닫자」를 놀림';
  convs.push({ id: `${src.id}-${c.id}`, who, title: '지난번 단체방', on: 'callback', imp: 0, cool: 1000000000, need: { tag, ago: c.delay }, start: 'a', src: 'pilot', n: { a: { s: [c.text], end: 1 } } }); }
const js = `/* 생성 파일 — tools/content/pilot-g05.cjs 가 docs/content/pilot-g05-source.json(GPT INTERACTION V2 프로토타입 G05)에서 만든다. 손으로 고치지 않는다.
   GPT 프로토타입 문장(시험 단계). 공식 VOL.01보다 우선순위가 낮고 Claude 임시 대사보다 높다. js/talk.js 다음에 불러온다. */
(function (root) { const MM = root.MM || (root.MM = {});
  (MM.TALK_PACKS = MM.TALK_PACKS || []).push(${JSON.stringify({ id: 'pilot-g05', src: 'pilot', convs }, null, 1)});
  Object.assign(MM.CX_TAG_TXT || (MM.CX_TAG_TXT = {}), ${JSON.stringify(tags)});
})(typeof window !== 'undefined' ? window : globalThis);
`;
fs.writeFileSync(path.join(ROOT, 'js/talk-pilot.js'), js); console.log('talk-pilot.js:', convs.length, '대화,', Object.keys(n).length, '노드');
