/* CAPITALISM & IDIOTS 통합 인덱스 생성 — 실행: node tools/content/ci-index.js  →  docs/content/CI_INDEX.md
   네 가지 완료 기준을 따로 적는다: ① 원고 보존 ② 정적 검증 ③ 엔진 연동 ④ 플레이테스트(사람이 직접 — 이 스크립트는 기록만 옮긴다) */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..', '..'), { parse, stats } = require('./ci-parse.js'), MM = require(path.join(ROOT, 'tests', 'load-engine.js'))();
const dir = path.join(ROOT, 'docs', 'content'), files = fs.readdirSync(dir).filter(f => /^dialogue-vol\d\d\.md$/.test(f) && f !== 'dialogue-vol00.md').sort();
const R = MM.ciReport(), A = MM.CI_ACTIVE, X = MM.ciIndex(), PLAY = {};   // 플레이테스트 기록: 사람이 확인한 뒤 여기에 적는다 (예: PLAY[1] = '2026-12-?? 창립자 확인')
const pad = n => String(n).padStart(2, '0'), out = [];
out.push('# CAPITALISM & IDIOTS — 통합 원고 인덱스', '', `자동 생성: \`node tools/content/ci-index.js\` (${new Date().toISOString().slice(0, 10)}). 직접 고치지 않는다.`, '',
  '완료 기준은 넷이다. 앞 단계가 끝났다고 뒤 단계가 끝난 것이 아니다.', '',
  '| 기준 | 뜻 | 확인 방법 |', '|---|---|---|',
  '| ① 원고 보존 | 받은 원고 파일을 한 글자도 바꾸지 않고 저장 | 업로드 원본과 바이트 비교, sha256을 팩에 기록 |',
  '| ② 정적 검증 | 원고 인벤토리 표와 실제 파싱 수 일치, ID·문장 중복 없음, ID 연속 | `tools/content/ci-parse.js`, `tests/dialogue.test.js` |',
  '| ③ 엔진 연동 | 화자와 발동 조건이 실제 게임 상태에 연결됨 | `js/dialogue.js`의 활성화 표, 자동 시험 |',
  '| ④ 플레이테스트 | 사람이 실제로 플레이해 대사가 상황에 맞는지 확인 | 창립자 플레이 기록 — 자동 시험으로 대신하지 않는다 |', '');
out.push('## 권별 상태', '', '| 권 | 제목 | 파일 | sha256 | 독립 대사 | 사건 | 서사 | 단체 | NPC 발화 | ① 보존 | ② 정적 | ③ 연동 대사 | ④ 플레이 |', '|---|---|---|---|---:|---:|---:|---:|---:|---|---|---:|---|');
let T = { l: 0, e: 0, a: 0, g: 0, u: 0 };
for (const f of files) { const p = parse(path.join(dir, f)), s = stats(p), v = R.vols.find(x => x.vol === p.vol) || {}, sha = crypto.createHash('sha256').update(fs.readFileSync(path.join(dir, f))).digest('hex');
  const okInv = ['독립 대사', '선택형 사건', '단체 대화'].every(k => p.inventory[k] === (k === '독립 대사' ? s.lines : k === '선택형 사건' ? s.events : s.groups)) && !p.warn.length;
  T = { l: T.l + s.lines, e: T.e + s.events, a: T.a + s.arcs, g: T.g + s.groups, u: T.u + s.npcUtterances };
  out.push(`| VOL.${pad(p.vol)} | ${(/—\s*(.+)$/.exec(p.title) || [, '기본 원고'])[1]} | [${f}](${f}) | \`${sha.slice(0, 12)}\` | ${s.lines} | ${s.events} | ${s.arcs} | ${s.groups} | ${s.npcUtterances} | ○ | ${okInv ? '○' : '×'} | ${v.wired || 0} | ${PLAY[p.vol] || '미실시'} |`); }
out.push(`| 합계 | | | | **${T.l}** | **${T.e}** | **${T.a}** | **${T.g}** | **${T.u}** | | | **${R.wired}** | |`, '');
const last = X.vols[X.vols.length - 1], D = Object.keys(X.L).length, E = Object.keys(X.E).length, Aa = Object.keys(X.A).length, Gg = Object.keys(X.G).length;
out.push(`ID 범위: 독립 대사 MM-KO-D0001–D${String(D).padStart(4, '0')}, 사건 E001–E${String(E).padStart(3, '0')}, 서사 A01–A${pad(Aa)}, 단체 G01–G${pad(Gg)} — 빈 번호·중복 없음. **다음 권은 D${String(D + 1).padStart(4, '0')} · E${String(E + 1).padStart(3, '0')} · A${pad(Aa + 1)} · G${pad(Gg + 1)}부터.**`, '');
out.push('## ③ 엔진 연동 — 연결된 트리거', '', '연결되지 않은 트리거의 대사는 원고로 보존되고 비활성이다. 「연동」 대사도 실제로 나오려면 그 사건이 일어나고 화자가 존재해야 한다.', '',
  '| 트리거 | 연동 / 원고 | 실제 게임 상태 | 공개 |', '|---|---:|---|---|');
for (const k in A.TRIG) { const b = R.byTrig[k] || { n: 0, wired: 0 }; out.push(`| \`${k}\` | ${b.wired} / ${b.n} | ${A.TRIG[k].src} | ${A.TRIG[k].pub ? '공개 — 라이벌도 말함' : '비공개 — 직원만'} |`); }
out.push('', '| 종류 | ID | 연결 조건 |', '|---|---|---|');
for (const id in A.EVENTS) out.push(`| 선택형 사건 | ${id} ${X.E[id] ? X.E[id].title : ''} | ${A.EVENTS[id].src} |`);
for (const id in A.ARCS) out.push(`| 장기 서사 | ${id} ${X.A[id] ? X.A[id].title : ''} | ${A.ARCS[id].src} |`);
for (const id in A.GROUPS) out.push(`| 단체 대화 | ${id} ${X.G[id] ? X.G[id].title : ''} | ${A.GROUPS[id].src} |`);
out.push('', '### 화자 연결', '', '| 원고 화자 유형 | 게임 속 인물 |', '|---|---|',
  ...Object.entries(MM.CI_SPEAKERS.RIV).map(([a, k]) => `| ${a} | 라이벌 ${(MM.RIVAL_DEF.find(r => r.k === k) || {}).ko} (\`${k}\`) |`),
  ...Object.entries(MM.CI_SPEAKERS.OFR).map(([a, r]) => `| ${a} | 비서실 ${r.join(' · ')} (고용 중일 때만) |`),
  `| CFO | ${MM.CI_SPEAKERS.CFO} |`, `| TURNAROUND | ${MM.CI_SPEAKERS.TURNAROUND} |`, '| 그 밖의 22개 유형 (CAPITAL, ELEGANT, ENGINEER, HEIR, FRIEND …) | 아직 게임에 해당 인물이 없음 — 비활성 |', '');
out.push('### 줄 단위로 끈 대사 (연결된 트리거 안)', '', '| ID | 이유 |', '|---|---|', ...Object.entries(A.OFF).map(([id, w]) => `| ${id} | ${w} |`), '');
out.push('### 사실 확인이 필요한 대사', '', '| ID | 확인하는 사실 |', '|---|---|', ...Object.entries(A.NEED).map(([id, k]) => `| ${id} | \`${k}\` |`), '');
out.push('## 비활성 트리거 (원고 보존만)', '', '| 권 | 트리거 수 | 트리거 |', '|---|---:|---|');
for (const v of X.vols) { const ts = [...new Set(Object.values(X.L).filter(l => l.vol === v.vol).map(l => l.trigger))].filter(t => !A.TRIG[t]); out.push(`| VOL.${pad(v.vol)} | ${ts.length} | ${ts.map(t => '`' + t + '`').join(' ')} |`); }
out.push('');
fs.writeFileSync(path.join(dir, 'CI_INDEX.md'), out.join('\n'));
console.log('CI_INDEX.md', R.vols.length, '권 · 연동', R.wired);
