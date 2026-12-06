# THE HUMAN FACTOR H1 — 공통 인물 등록소 (8.6.30)

지시 원문: [specs/directive-2026-12-06-human-factor.md](specs/directive-2026-12-06-human-factor.md) · 명세: [specs/human-factor.md](specs/human-factor.md) · 콘텐츠 계약서: [HF_CONTENT_CONTRACT](HF_CONTENT_CONTRACT.md)

파일: `js/people.js`(엔진) · `js/people-text.js`(문자열) · `js/ui-hf.js`(PEOPLE 화면). 담당 브랜치 `claude/human-factor-h1`.

## 1. 무엇이 생겼나

한 사람은 직업이 바뀌어도 같은 사람이다. 지금까지 따로 놀던 네 종류의 사람을 하나의 인물 ID로 묶었다.

| 원래 엔진 | 원래 키 | 누구 |
|---|---|---|
| 라이벌 (`js/engine.js` · `world.js`) | `rv:<k>` | 투자자 8명. ID는 어느 판에서나 `h1`~`h8` (윤가람 · 서지후 · 강태오 · 문혜린 · 한서준 · 오현우 · 정다은 · 백도윤) |
| 인재 (`js/talent.js` · `academy*.js`) | `tl:<id>` | 회사 임원 · 연구원(내 회사 · 라이벌 회사 · 다른 회사), 내 대학 교수, 경쟁 대학으로 떠난 교수, 졸업생, 조사한 사람 · 관심 인재 · 고유 특성 보유자 |
| 비서실 (`js/office.js`) | `of:<OFn>` | 고용한 직원 |
| 패밀리오피스 (`js/family.js`) | `fo:<key>` | 운용 책임자 |
| 플레이어 | — | ID `me` (인재 엔진의 「나 (창업자)」 기록과 같은 사람) |

인재 시장을 스쳐 가기만 한 사람(조사 · 고용 · 관심 표시가 없던 사람)은 등록하지 않는다 — 명세 9장의 「일반 인구는 집계로」.

## 2. 지키는 것

- **읽기만 한다.** 다른 엔진의 데이터 · 난수 · 장부를 바꾸지 않는다. 등록소가 있어도 없어도 시장 · 장부 · 회사 · 인재 · 비서실 · 대학 결과가 같다(시험 「경제 불변」, 시드 2개 × 3년).
- **재산은 복사하지 않는다.** `MM.hfWealth(G, id)`가 원래 장부에서 그때그때 읽는다: 나 = `MM.wealth`, 라이벌 = `MM.rivalNW`(순위표와 같은 값), 임직원 = 회사 주주 명부의 임직원 주식(`c.inv` 중 `kind: 'emp'`). 저장에는 재산 값이 없다.
- **사람을 지우지 않는다.** 원래 엔진이 명단에서 지운 사람도 등록소에 남는다. 플레이어와 인연이 없던 사람만 원래 기록이 사라지고 5년 뒤 요약본(`stub`: 이름 · 나이 · 첫 기록 · 마지막 기록 둘)으로 줄인다.
- **대화 엔진(`js/talk.js`)을 고치지 않는다.** 등록 함수만 부른다.

## 3. 저장 구조 `P.hf`

```js
P.hf = { v: 1, seq, eseq, d, d0, mon,
  p:  { h12: { id, name, born, d0, src, ref: { tl: '6' }, keys: ['tl:6'], st, role, aff, sig, car: [], pers, val, likes, habit, goal, snap, mem: [], me: {} } },
  ix: { 'tl:6': 'h12' },          // 그 사람이 가졌던 모든 키 → 인물 ID (지난 키도 남는다)
  ties: { 'h12|me': { a, b, d, t: { boss: { d, e, n, from }, col: {…} }, ab: { trust: 8 }, ba: {…}, mem: [] } },
  ev: [ { id, d, k: 'hf_left_me', p: 'h12', v: { org, title, yrs, why }, cx } ],   // 최근 200건
  pend: [ { from: 'of:OF2', to: 'person:h18' } ],   // 열린 대화 때문에 미룬 키 이전
  mig: { d, n, past, rekey }, rk }
```

| 필드 | 뜻 |
|---|---|
| `born` | 태어난 날(거래일 번호, 음수 가능). 나이 = (오늘 − born) / 252. 원래 엔진의 나이와 어긋나면 그쪽에 맞춘다 |
| `ref` · `keys` | `ref` = 지금 살아 있는 원래 기록, `keys` = 가졌던 모든 키 |
| `st` | `active` 활동 중 · `left` 업계를 떠남 · `retired` 은퇴 · `lost` 소식 끊김 · `dead` 사망(H5) |
| `role` | `player` · `rival` · `exec` · `prof` · `staff` · `cio` · `founder` · `free` · `none` |
| `aff` | 소속 `{ t: co/univ/runiv/office/fo/lab, id, n, title, mine, own, d, pay }` |
| `car` | 인생 기록(최대 40): `first` · `join` · `leave` · `title` · `owner` · `found` · `retire` · `lost` · `out` |
| `pers` | 성격 7축 0~1: 야망 · 독립심 · 경쟁심 · 위험 선호 · 의리 · 돈 욕심 · 사교성. 인재는 인재 엔진의 성격에서, 라이벌은 투자 규칙 · 창업 성향에서, 나머지는 시드와 첫 키의 해시. 한 번 정하면 바뀌지 않는다 |
| `val` · `likes` · `habit` · `goal` | 가치관 2 · 취향 3 · 습관 1 · 목표. **라이벌은 만들지 않는다** — 공식 원고(CAPITALISM & IDIOTS)가 정본. 원고가 정한 설정은 `MM.HF_CANON['rv:momo'] = { val, likes, habit }`에 넣는다(지금 비어 있음) |
| `snap` | 능력 기록(달마다 갱신). 인연이 있는 인재는 능력치 14종 · 잠재력 · 성격까지 — 원래 기록이 사라져도 H2가 다시 살릴 수 있게 |
| `mem` | 기억(최대 60): `met` · `join_me` · `left_me` · `rejoin_me` · `alma` · `mentor` · `found` · `retire` · `rival_co` + 다른 엔진이 `MM.hfRemember`로 남긴 것 |
| `me` | 나와의 인연: `met` 처음 안 날 · `mine` 지금 내 사람 · `since` · `ex` 거쳐 간 사람 · `alma` 내 대학 출신 |

## 4. 관계

- 종류(겹칠 수 있다): `boss` 고용 · `col` 동료 · `mentor` 스승 · 제자 · `rival` 경쟁자 · `alma` 모교 · 후원 · `acq` 지인. 끝난 관계는 `e`(끝난 날)가 붙은 채 남는다.
- 지표 열 가지(명세 2장), 방향이 있다(`ab` = a가 b에게): 호감 · 친밀 · 신뢰 · 존경 · 애정 · 경쟁심 · 질투 · 이해관계 · 가치관 일치 · 갈등. 가치관 일치는 두 사람의 성격에서 계산하고 저장하지 않는다.
- H1에서 실제로 움직이는 것: 같은 조직에서 일한 달수만큼 친밀(상한 40) · 신뢰(상한 30)가 쌓이고, 가치관이 맞으면 호감이, 안 맞으면 갈등이, 둘 다 경쟁심이 강하면 경쟁심이 조금씩 는다. 난수는 없다. 그 밖의 변화(친목 · 다툼 · 연애)는 H3 · H4.
- 상대가 플레이어면 `MM.hfRel(G, id, 'me')`가 대화 엔진이 쌓은 관계(친밀 · 신뢰 · 존경 · 경쟁심 · 불만)를 더해 보여 준다. 그 값은 대화 엔진에만 저장돼 있다(두 곳에 저장하지 않는다).

## 5. 대화 엔진 연결 (CX_INTEGRATION 계약)

| 한 일 | 내용 |
|---|---|
| `MM.cxKeyType('person', …)` | `person:<ID>` — 원래 엔진의 명단을 떠난 사람. 사망 · 요약본이 아니면 대화할 수 있다 |
| `MM.cxKeyType('tl', …)` 재등록 | 기본 등록은 숫자 ID를 문자열과 비교해 **늘 "없음"** 이 됐고, 교수(인재 시장 밖 명단)를 찾지 못했다. 같은 뜻(그 사람이 인재 엔진에 있다)으로 다시 등록했다. `talk.js`는 고치지 않았다 — **대화 엔진 세션 확인 요청** |
| `MM.cxDeclare` 7종 | 아래 사건. 받을 원고가 없으면 대화 엔진에 흔적(`x.mk`)을 남기지 않는다 |
| `MM.cxRekey` | 원래 키가 죽으면(퇴사 · 해임 · 명단에서 사라짐) 그 키의 관계 · 기억 태그 · 대화 기록 · 대사 엔진 기억 · 대화함을 `person:<ID>`로. 그 키로 열려 있는 대화가 있으면 대화 엔진이 닫을 때까지 미룬다(`P.hf.pend`) |

**살아 있는 원래 키(`rv:` · `of:` · `fo:` · `tl:`)는 옮기지 않는다.** 대사 엔진(`js/dialogue.js`)과 대화 엔진이 그 키를 직접 만들어 쓰기 때문에, 옮기면 같은 사람의 기억이 둘로 갈린다. 등록소가 키 ↔ 인물 ID를 양쪽으로 찾아 준다(`MM.hfId` · `MM.hfKeyOf`). 모든 대화 키를 `person:`으로 통일하려면 그 두 파일이 화자 키를 등록소에 물어야 한다 — 대화 엔진 세션의 결정 사항이다.

사건(실제로 일어난 인물의 변화, `P.hf.ev`에 기록):

| 발동 | 언제 | 값 |
|---|---|---|
| `hf_joined_me` | 내 조직(회사 임원 · 비서실 · 패밀리오피스 · 내 대학 교수)에 들어옴 | org, title |
| `hf_left_me` | 내 조직을 떠남 | org, title, yrs, why(없을 수 있음) |
| `hf_ex_to_rival` | 거쳐 간 사람이 라이벌의 회사 임원이 됨 | org, title, rival |
| `hf_ex_founded` | 거쳐 간 사람 · 졸업생이 독립 창업(지금은 인재 엔진의 「○○랩」) | lab |
| `hf_alum_joined` | 내 대학 졸업생이 취업 | org, title, univ, mine |
| `hf_tenure` | 내 조직에서 1 · 3 · 5 · 10 · 15 · 20 · 25 · 30년 되는 날 | org, yrs |
| `hf_retired` | 인연 있는 사람이 은퇴 | org |

## 6. 옛 저장

`P.hf`가 없는 저장을 처음 맞출 때(불러온 뒤 첫 하루 진행 또는 PEOPLE 화면) 한 번:

1. 지금 있는 사람을 모두 등록한다. 인재 중 내 회사에 있었던 사람(`t.last` · 도감의 `mine`)은 「거쳐 간 사람」으로 표시한다.
2. 지난 사람을 되살린다: 지난 운용 책임자(`P.fo.past`), 떠난 비서실 직원(`P.icev`의 `of.depart` — 최근 300건 안), 도감에 남은 사라진 인재(내 회사 출신 · 내 대학 출신 · 고유 특성), 대화 엔진에만 흔적이 남은 죽은 키.
3. 그 사람들의 죽은 키를 `person:<ID>`로 옮긴다.
4. 지난 일로는 사건을 보내지 않는다.

되살릴 수 없는 것: `P.icev`에서 밀려난 오래전 퇴사자, 인재 엔진이 지우고 도감에도 없는 사람, 사라진 사람의 정확한 나이(화면에 나이를 표시하지 않는다). 저장 형식 번호(`SAVE_VER`)는 그대로다 — 새 키 `P.hf`만 생긴다.

## 7. 공개 함수

| 함수 | 용도 |
|---|---|
| `MM.hfSync(G, force)` | 원래 엔진과 맞춘다. 하루 진행 끝에 자동. 화면에서 바로 반영하려면 `force` |
| `MM.hfId(G, key)` · `MM.hfByKey(G, key)` · `MM.hfKeyOf(G, id)` | 키 ↔ 인물. 지난 키 · `person:<ID>`도 된다 |
| `MM.hfPerson(G, id)` · `MM.hfView(G, id)` · `MM.hfPeople(G, 'mine'/'ex'/'rival'/'world')` · `MM.hfCount(G)` | 조회. `hfView`는 조사하지 않은 인재의 성격을 가린다 |
| `MM.hfWealth(G, id)` | 재산 · 소득 참조 `{ fin, biz, eq, total, income, tracked, untracked, shares }` |
| `MM.hfRel(G, a, b)` · `MM.hfTies(G, id)` · `MM.hfCompat(G, a, b)` | 관계 조회 |
| `MM.hfTie(G, a, b, type, { n, from, end })` · `MM.hfRelAdd(G, from, to, { like: 5 }, why)` | 관계 쓰기 — H3 · H4와 다른 세션용 |
| `MM.hfRemember(G, id, k, { n, t, x, o })` · `MM.hfMemory(G, id)` | 기억 |
| `MM.hfRegister(G, { name, age, role, pers, met })` | 원래 엔진에 없는 사람(가족 · 친구) 등록 → `{ id, key: 'person:<id>' }` |
| `MM.hfLink(G, id, key)` | 이미 있는 사람에게 새 원래 키를 잇는다(같은 사람이 다른 엔진에 다시 나타날 때 — 예: 물러난 책임자가 인재 엔진의 창업자로) |
| `MM.hfEvents(G, sinceId)` · `MM.HF_EVENTS` | 사건 기록 |
| `MM.hfAudit(G)` | 감사: 키 색인 · 중복 연결 · 미등록 · 나이 · 재산(순위표 · 장부와 일치, 주주 주식 합 ≤ 발행 주식) · 관계 범위 |

다른 세션 연결 지점: 일정 · 면담(`js/appt.js`)은 `rv:` · `tl:` 키를 그대로 쓴다 — 인재 엔진에서 사라진 사람은 `MM.hfByKey(G, 'tl:<id>')`로 찾고, 그 사람의 대화 관계는 `MM.hfKeyOf`가 돌려주는 키(`person:<ID>`)에 있다 · 경매 응찰자 `bid[].pid` ← `MM.hfId(G, 'rv:' + rk)` · 저택 시설 인력 `slots[].staff` ← `MM.hfRegister` · 책임자 독립 창업 ← `MM.hfLink` · 일정 · 면담 · 초청 대상 ← `MM.hfPeople` · `MM.hfRel`.

## 8. 화면

메뉴 **PEOPLE** (`js/ui-hf.js`): 내 사람 · 거쳐 간 사람 · 라이벌 · 업계 인물 · 전체 탭, 프로필(인생 기록 · 성격 · 가치관 · 재산 · 소득 · 관계 · 나와의 기억 · 대화 기억). 읽기 전용 — 채용 · 해임은 각 화면에서 한다. 조사하지 않은 인재는 목록에 없고, 성격은 정밀 조사나 함께 일한 뒤에만 보인다.

화면 기록(폭 시험): [1280 내 사람](shots/hf/people-1280-mine.png) · [390 거쳐 간 사람](shots/hf/people-390-ex.png) · [1280 옛 저장을 연 뒤](shots/hf/people-1280-oldsave-ex.png)

## 9. 시험

| 시험 | 내용 | 결과 |
|---|---|---|
| `tests/people.test.js` (`npm test`) | 16개: 등록 · ID 고정 · 역할 변경(임원 → 해임 → 교수) 기억 유지 · 해고/해임 뒤 키 이전 · 열린 대화 중 이전 미룸 · 사라진 인재 · 요약본 · 재산 참조 · 감사 실패 사례 · 공개 함수 거절 · 관계 · 시간 · 사건 → 대화 · 숨은 정보 · 경제 불변 · 저장 복원 · 옛 저장 이전 | 16/16 |
| `npm test` 전체 | 기존 시험 + 16개 | 전부 통과 (수는 BUILDS · 개발 보고) |
| `tools/qa/hf/th1.js` | 사람 많은 판 시드 3 × 20년, 해마다 감사 · 크기 · 시간 | ALL OK — 20년 뒤 인물 110~115명(요약본 20~26) · 관계 178~187 · 등록소 114~116KB(저장의 7.6~8.5%) · 하루 진행 +0.4ms |
| `tools/qa/hf/uih1.js` | 브라우저 1280 · 390 × 사람 많은 판 · 옛 저장 · 새 게임: 목록 수 = 엔진, 전원 프로필, 넘침 · 깨진 글자 · 콘솔 오류, 화면을 그려도 경제 상태 불변, 저장 | ALL OK |
| 다른 세션 시험 | `t170`~`t177` · `tacad3` · `t190` · `t-appt-1` | `t175` 「인상 요청 발생」 1건은 main에서도 실패(이번 변경과 무관), 나머지 통과 |

하지 않은 것: 실제 휴대폰, 사람 플레이, 30년 넘는 판, 시드 3개 밖.

## 10. 아직 없는 것 → 다음 (H2)

- 개인 저축 · 개인 투자 장부(급여가 쌓이는 재산) — `MM.hfWealth`의 `untracked: ['savings']`.
- 등록소가 스스로 만드는 인생: 비서실 · 패밀리오피스를 떠난 사람의 다음 직업, 졸업생의 진짜 회사(지금 「○○랩」은 제품 시장의 경쟁자일 뿐 회사 객체가 아니다), 승진 · 재도전 · 은퇴 · 후계.
- 플레이어와 무관한 관계 변화 · 친목(H3), 연애 · 가족(H4), 사망 · 세대(H5).
- 대화 조건으로 등록소의 기억 · 관계를 직접 쓰는 것(지금은 사건 값으로만 전한다 — 대화 엔진에 조건 종류가 필요).

H2 시작 위치: `js/people.js` `detach()`(떠난 사람의 상태를 정하는 곳)와 `monthly()` — 여기에 등록소 소유의 커리어 진행을 붙인다. 독립 창업은 `MM.bizFound(G, { owner })`가 받는 주인 종류에 인물 ID를 더해야 한다(`js/biz.js` · `js/exit.js`의 주인 판정 — 기업 세션과 협의).
