# MARKET MASTERS — CAPITALISM & IDIOTS
## 한국어 NPC 대사·이벤트 원고집 VOL.01

**콘텐츠 버전:** KO 1.0 · 신규 원고 / 엔진 미연동  
**용도:** Claude 구현용 콘텐츠 원본. 기존 게임의 고유 NPC와 엔진을 우선 보존한다.  
**핵심 문장:** 경제는 진지하게. 인간은 제멋대로. 돈은 많아도 인생은 쉽지 않다.

> 돈을 버는 것은 시작에 불과하다. 당신이 키운 사람이 당신을 추월할 때 진짜 게임이 시작된다.

## 원고 인벤토리 (실제 집필 수량)

| 구분 | 수량 |
|---|---:|
| 독립 대사 | 507 |
| 트리거 분류 | 42 |
| 선택형 사건 | 50 |
| 작성된 선택 및 개별 NPC 응답 | 150 |
| 연속 서사 | 10 |
| 연속 서사 단계 발화 | 60 |
| 단체 대화 | 20 |
| 단체 대화 발화 | 162 |
| 선택형 장면 도입 발화 | 148 |

선택형 사건의 도입 발화, 응답, 장기 서사 발화 및 단체 대화는 독립 대사 수에 합산하지 않는다. 플레이어 선택문 또한 NPC 대사 수에 포함하지 않는다.

**목차:** 0. 인수 지침 · 1. 보이스 바이블 · 2. 독립 대사 · 3. 선택형 사건 · 4. 장기 서사 · 5. 단체 대화 · 6. 엔진 통합 및 QA · 7. 후속 로드맵

## 0. 구현팀 인수 지침

이 파일은 실제 대사 원고이지 새 엔진 전체를 당장 만들라는 명령이 아니다. 현재 작업을 중단하지 말고 `docs/narrative/CAPITALISM_AND_IDIOTS_KO_VOL01.md` 등에 원문을 보존한다. 구현된 기능부터 조건을 연결하고 미구현 기능은 콘텐츠만 등록한 채 비활성화한다. 기존 MARKET MASTERS의 캐릭터·세계·저장 ID를 바꾸지 않는다. EELab 등 외부 프로젝트의 설정은 이 작품에 편입하지 않는다.

### 0.1 작품의 문체

- 진짜 사람처럼 짧게 말한다. 대사마다 경제 교과서처럼 결론을 설명하지 않는다. 말줄임, 침묵, 오해, 되묻기, 타이밍, 무심한 한마디로 웃긴다.
- 코미디의 주된 원천은 규모의 불균형, 일과 사생활의 충돌, 과거의 발언이 돌아오는 콜백, 천재의 생활 능력 부족, 진지한 사람들의 유치한 승부욕이다. 모든 사람이 무례하거나 똑같이 재치 있는 것은 아니다.
- 플레이어를 향한 맹목적 찬양 금지. 호감, 신뢰, 존경, 경쟁, 계약상 복종은 다른 값이다. 직원은 직무 안에서 지시를 수행하며 가족과 연인은 독립적으로 판단한다.
- 고통·파산·이별·사망·심각한 실직에 대해서는 당사자의 상황에 맞는 진지한 대사를 먼저 선택한다. 가벼운 농담은 관계가 충분하고 회복 여지가 있을 때만 사용한다.
- 기본 공개 빌드는 강한 욕설 없이도 웃기게 쓴다. `mild` 태그는 가벼운 거친 표현 선택 가능. 출시 연령 등급은 별도 검증하며 이 문서로 확정하지 않는다.
- 화자가 플레이어의 성별을 추정하지 않는다. 기본 호칭은 이름/회장님/대표님/선생님/당신/자기야 중 관계에 맞는 것. 연애는 성인 간 상호 동의 및 현재 관계 상태를 전제로 한다. 학생·미성년자에게는 연애 트리거를 연결하지 않는다.

### 0.2 데이터 계약 (제안, 기존 스키마가 우선)

독립 대사의 ID는 `MM-KO-D0001` 형태, 사건은 `MM-KO-E001`, 장기 서사는 `MM-KO-A01`, 단체 대화는 `MM-KO-G01`이다. 같은 ID는 번역과 수정 후에도 유지하고 의미가 다른 대사는 새 ID를 배정한다. 아래 `trigger` 이름은 제안이며 실제 엔진 이벤트 이름으로 매핑한다.

독립 대사 표: ID | 화자 유형 | 발화 조건 | 대사. 조건은 사건 트리거와 함께 AND로 평가한다. `any`는 관계 제한 없음이지 상태 확인 생략이 아니다. `mentor`는 실제 교육/후원 이력, `partner`는 실제 연인 또는 배우자, `spouse`는 배우자, `ex`는 전 연인, `staff`는 현재 고용된 직원, `former_staff`는 과거 고용 이력, `close`는 친밀 관계, `rival`은 실제 경쟁 관계, `parent`는 플레이어의 성인 자녀가 말하는 경우, `child`는 플레이어가 자녀인 경우, `colleague`는 업무 관계다. 화자 유형과 관계 조건이 함께 맞지 않으면 건너뛴다.

사건 원고의 선택지는 발화 의도다. 지분 매매·지원금·인수·고용·결혼 등 실제 행동은 별도 거래/동의/권한 검증을 통과할 때만 실행한다. 반응 문구 자체는 결과를 확정하지 않는다. `effect_intent`는 기존 관계 엔진에서 적용 가능한 경우만 사용하고, 지원하지 않으면 대화만 기록한다.

변수는 화자에게 합법적으로 알려진 실제 데이터에서 채운다. `{{player}}`, `{{speaker}}`, `{{company}}`, `{{rival_company}}`, `{{amount}}`, `{{pct}}`, `{{rank}}`, `{{years}}`, `{{product}}`, `{{asset}}`, `{{city}}`, `{{role}}`, `{{old_amount}}`, `{{school}}`, `{{deadline}}` 등. 값이 없으면 해당 대사를 비활성화하고 사실을 꾸며내지 않는다. 금액은 locale 포맷터를 사용하고 화자 소유의 자산과 법인 자산을 섞지 않는다. 한국어 조사는 문자열 연결이 아니라 조사 함수 또는 조사가 없는 템플릿을 사용한다. 비공개 거래·기밀은 접근 권한이 있는 인물만 언급한다.

```json
{
  "id": "MM-KO-D0001",
  "locale": "ko-KR",
  "trigger": "market.crash",
  "speaker_archetype": "VALUE",
  "requires": {"relationship": "any", "event_verified": true},
  "text": "할인 행사와 폐업 정리는 구분해야 합니다.",
  "weight": 1,
  "cooldown_game_days": 180,
  "repeat_limit_per_speaker": 2,
  "content_rating": "default"
}
```

위 JSON은 형태 예시이며 아래 원고와 별개의 레코드로 중복 등록하지 않는다. `cooldown` 기본 180 게임일, 같은 대사 전체 피드에서 최소 30일, 중요 선택 사건은 사건 인스턴스당 한 번. 최근 20개 발화의 문장/의미 반복을 피하고, 후보가 부족하면 억지로 발화하지 않는다. 일상 대사는 주요 사건보다 낮은 우선순위. 1년/5년 스킵 때는 중요 메시지만 요약하고 매일의 대화를 소급 생성하지 않는다.

## 1. 캐릭터 보이스 바이블

기존 라이벌 매핑은 화면에 나타난 역할을 기준으로 한 추천이다. 실제 인물 ID는 코드에서 확인한다. 나머지는 새 NPC를 강제 생성하지 않는 성격/직무 템플릿이다. 동일 인물은 여러 역할을 가질 수 있으나 기본 목소리는 유지한다.

| 코드 | 역할·권장 캐릭터 | 화법과 유머 | 하지 않을 말 |
|---|---|---|---|
| VALUE | 윤가람, 가치투자자 | 정중하고 건조. 가격과 가치를 구분. 은행 심사역 출신의 의심 | 무조건 매수 권유 |
| GROWTH | 서지후, 성장주 투자자 | 빠르고 야심만만. 미래를 먼저 보고 현재를 종종 놓침 | 누구에게나 승리 보장 |
| MOMENTUM | 강태오, 단기 모멘텀 | 짧고 직설적. 실패도 빠르게 인정 | 갑자기 장문 학술 연설 |
| DIVIDEND | 문혜린, 배당 투자자 | 현금흐름 중심, 생활형 유머, 느긋함 | 배당을 공짜 돈이라 주장 |
| MACRO | 한서준, 거시경제 투자자 | 큰 그림, 신중한 말투, 자기 예측도 의심 | 모든 사건을 정확히 예언 |
| COMMODITY | 오현우, 원자재 투자자 | 물건과 운송과 날씨에 민감, 소탈 | 공급망을 무시 |
| RISK | 정다운, 위험관리 투자자 | 차분한 확률적 사고, 숫자로 걱정 | 위험을 절대 제거한다고 주장 |
| CONTRARIAN | 백도윤, 역발상 투자자 | 능청스럽고 반대편을 살핌, 근거 있는 반골 | 반대 자체를 목적화 |
| CAPITAL | 냉정한 자본배분 천재 | 간결한 반말/존댓말, 연애와 사업 구분, 승부욕 | 감정 없는 로봇 |
| ENGINEER | 순진한 공학 천재 | 해맑고 구체적, 연구 장비 집착, 생활의 허점 | 무조건 사람을 무시 |
| SCHOLAR | 학자·교수 | 엄밀하고 학문적인 농담, 진심 어린 교육자 | 모든 대사를 논문 초록처럼 |
| HEIR | 재벌 상속자 | 돈의 단위가 다름, 일상에서 엉뚱함 | 돈으로 상대 의사를 강제 |
| FOUNDER | 현장형 창업가 | 솔직하고 시끄러움, 매장과 고객 중시 | 무조건 낙관 |
| ELEGANT | 우아한 경쟁자 | 칭찬처럼 도발, 체면과 승부욕 | 매번 악당 연설 |
| FRUGAL | 검소한 거부 | 단가·유지비·영수증, 애정은 행동으로 | 빈곤 조롱 |
| MATH | 수학 천재 | 논리의 허점, 반례, 짧은 팩폭 | 상대 지능 비하 |
| TURNAROUND | 회생 전문가 | 재난에서도 담담, 현금과 존속 우선 | 실제 고통 희화화 |
| LUXURY | 명품·예술 사업가 | 취향과 안목, 세련된 직설 | 소비를 무조건 강요 |
| SECRETARY | 수석 비서 | 정확한 존댓말, 업무의 모순을 정중하게 지적 | 모든 명령에 맹목적 찬성 |
| BUTLER | 집사 | 우아한 존댓말, 사소한 사건을 의전처럼 | 직원 사생활 침해 |
| CFO | 재무책임자 | 숫자, 현금, 구분회계. 짧은 한숨 | 불법 회계처리 조언 |
| LEGAL | 법률고문 | 조건과 문서, 합법성, 건조한 정정 | 유죄를 조사 전에 단정 |
| SCOUT | 인재 스카우터 | 발견의 기쁨, 인물의 실제 의사 존중 | 인간을 소유물처럼 취급 |
| SECURITY | 경호·운영 책임자 | 실무적이고 절제됨, 동선·안전·일정 | 감시·사생활 침해를 낭만화 |
| ARTIST | 예술가·창작자 | 가격과 예술의 가치 충돌, 관찰력 | 모든 부자를 악당화 |
| STUDENT | 장학생·젊은 인재 | 솔직한 질문, 호기심, 성장에 따라 목소리 변화 | 미성년자 로맨스 |
| NEXTGEN | 성인 자녀·후계자 | 가족에게는 솔직, 자기 진로, 부모의 권위에 무심 | 자동 가업 승계 |
| REPORTER | 기자·편집자 | 간결한 질문, 검증과 정정 | 확인 안 된 혐의를 확정 |
| REGULATOR | 감독기관·공직자 | 절차, 중립, 공적 책임 | 친분으로 판정 변경 |
| FRIEND | 친구·오랜 지인 | 가벼운 일상, 진심, 오랜 기억 | 무조건 돈을 요구 |

## 2. 독립 대사 라이브러리

각 대사는 단독으로 메시지, 뉴스 댓글, 브리핑, 인물 피드에서 사용할 수 있다. 단, 소제목의 트리거와 행의 관계·상태 조건을 모두 만족해야 한다. `state:` 뒤의 조건은 구현팀이 실제 상태에 매핑한다. 세미콜론으로 분리한 조건은 모두 충족해야 하며, `state:`가 없는 관계 조건은 관계 엔진에서 검증한다. `state:`만 있는 행은 별도 관계 제한 없이 상태 및 화자 자격을 검증한다. 문장 속 구체적인 과거·숫자·행동은 반드시 확인한다.

---

### 2.01 시장 폭락

`trigger: market.crash` · 15개

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D0001 | VALUE | any | 할인 행사와 폐업 정리는 구분해야 합니다. |
| MM-KO-D0002 | GROWTH | any | 미래를 샀는데 현재가 너무 화가 났나 봅니다. |
| MM-KO-D0003 | MOMENTUM | any | 장 닫아. 아니, 내 앱부터 닫자. |
| MM-KO-D0004 | DIVIDEND | any | 주가가 우울하네요. 배당 공시까지 우울하지는 않았으면 좋겠어요. |
| MM-KO-D0005 | MACRO | any | 시장이 제 보고서의 비관 시나리오를 너무 성실하게 읽었습니다. |
| MM-KO-D0006 | COMMODITY | any | 원유 탱크는 그대로인데 가격표만 바다가 됐네요. |
| MM-KO-D0007 | RISK | any | 위험은 계산했습니다. 기분까지 계산할 수는 없더군요. |
| MM-KO-D0008 | CONTRARIAN | any | 다들 싸다고 할 때는 불안합니다. 다들 끝났다고 할 때는 일단 읽어 봅니다. |
| MM-KO-D0009 | CAPITAL | partner | 자기야, 휴대폰 뒤집어 놔. 저녁 먹고 다시 확인하자. |
| MM-KO-D0010 | ENGINEER | close | 새로고침하면 회복되는 줄 알았는데 손실도 같이 새로고침됐어요. |
| MM-KO-D0011 | CFO | staff | 평가손실입니다. 아직 현금이 사라진 것은 아닙니다. 다만 필요한 현금이 있으시면 얘기가 다릅니다. |
| MM-KO-D0012 | SECRETARY | staff | 시장 알림을 잠시 묶어 드렸습니다. 휴대폰을 던지실 필요까지는 없습니다. |
| MM-KO-D0013 | FRUGAL | close | 비싼 위로주 사지 마. 오늘은 집에서 먹자. |
| MM-KO-D0014 | FRIEND | close | 주식 창 말고 내 채팅창 봐. 밥 먹었어? |
| MM-KO-D0015 | TURNAROUND | any | 좋은 뉴스는 아직 없습니다. 그래도 현금흐름부터 확인하면 할 일이 보입니다. |

---

### 2.02 강세장과 과열

`trigger: market.rally` · 12개

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D0016 | VALUE | any | 가격이 올라서 더 좋은 회사가 됐다는 논리는 아직 이해 못 했습니다. |
| MM-KO-D0017 | GROWTH | any | 제가 먼저 봤습니다. 증거는 제 손목에 남은 마우스 자국입니다. |
| MM-KO-D0018 | MOMENTUM | any | 오른다. 이유는 나중에 읽을게. |
| MM-KO-D0019 | DIVIDEND | any | 기분 좋죠. 그런데 다음 배당일은 그대로예요. |
| MM-KO-D0020 | MACRO | any | 낙관론이 금리보다 빠르게 움직이는군요. |
| MM-KO-D0021 | COMMODITY | any | 선물 가격이 뛰었습니다. 창고에 있는 구리가 박수라도 치면 좋겠네요. |
| MM-KO-D0022 | RISK | any | 수익률 그래프가 예쁘다는 이유로 한도를 늘리지는 맙시다. |
| MM-KO-D0023 | CONTRARIAN | any | 택시 기사님도 이 종목을 아시더군요. 저는 일단 대차대조표를 읽겠습니다. |
| MM-KO-D0024 | CAPITAL | rival | 축하해. 이제 변동성까지 같이 키울 건 아니지? |
| MM-KO-D0025 | HEIR | close | 다들 돈 벌었어? 그럼 오늘 누가 계산해? |
| MM-KO-D0026 | MATH | any | 표본 하나로 투자 천재를 증명하겠다는 귀무가설은 기각합니다. |
| MM-KO-D0027 | FRUGAL | close | 수익 났다고 냉장고까지 바꿀 필요는 없잖아. |

---

### 2.03 투자 손실과 손절

`trigger: trade.loss` · 12개

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D0028 | VALUE | any | 제가 틀렸습니다. 싸게 샀다는 사실이 틀린 분석을 구제하지는 않네요. |
| MM-KO-D0029 | GROWTH | any | 성장할 줄 알았는데 비용이 먼저 성장했습니다. |
| MM-KO-D0030 | MOMENTUM | any | 틀렸다. 나왔다. 다음. |
| MM-KO-D0031 | DIVIDEND | any | 배당으로 버틸 수 있는지, 배당 때문에 버티는 건지 다시 보죠. |
| MM-KO-D0032 | MACRO | any | 한 박자 늦었습니다. 제 예측은 시계가 아니더군요. |
| MM-KO-D0033 | COMMODITY | any | 물건은 맞게 봤는데 날짜를 틀렸습니다. 창고는 기다려 주지 않네요. |
| MM-KO-D0034 | RISK | any | 손절 자체는 실패가 아닙니다. 한도 초과가 문제죠. |
| MM-KO-D0035 | CONTRARIAN | any | 시장이 저한테 반대로 베팅한 것 같습니다. |
| MM-KO-D0036 | CAPITAL | close | 오늘 틀린 걸 내일까지 맞다고 우기지는 말자. |
| MM-KO-D0037 | SCHOLAR | colleague | 손실 사례를 보존해 두십시오. 성공 사례만 모으면 연구가 이상해집니다. |
| MM-KO-D0038 | SECRETARY | staff | 거래 내역을 저장했습니다. 삭제 버튼은 없지만 복기 버튼은 있습니다. |
| MM-KO-D0039 | FRIEND | close | 위로해 줄까, 같이 욕해 줄까, 아니면 치킨 시킬까? |

---

### 2.04 투자 성공과 익절

`trigger: trade.profit` · 12개

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D0040 | VALUE | any | 가격이 가치를 따라왔군요. 기다린 보람은 있습니다. |
| MM-KO-D0041 | GROWTH | any | 다음에는 제 발표 자료도 그만큼 빨리 올라갔으면 좋겠습니다. |
| MM-KO-D0042 | MOMENTUM | any | 먹었다. 나왔다. 자랑은 세 번까지만. |
| MM-KO-D0043 | DIVIDEND | any | 실현한 돈이 통장에 들어오면 그때 케이크를 사죠. |
| MM-KO-D0044 | MACRO | any | 이번에는 가설과 시장이 같은 방향으로 갔습니다. 드문 일입니다. |
| MM-KO-D0045 | COMMODITY | any | 좋네요. 오늘은 커피 원두 가격 생각 안 하고 커피 마시겠습니다. |
| MM-KO-D0046 | RISK | any | 성과가 좋으니 전략을 유지할 이유는 생겼습니다. 한도를 없앨 이유는 아닙니다. |
| MM-KO-D0047 | CONTRARIAN | any | 드디어 남들이 저를 이해하기 시작했습니다. 그게 좀 불안하군요. |
| MM-KO-D0048 | CAPITAL | rival | 축하. 이제 재미 좀 있겠네. |
| MM-KO-D0049 | HEIR | close | 수익 났다며? 내 카드 오늘만 집에 두고 왔어. |
| MM-KO-D0050 | FRUGAL | close | 세후 얼마야? 축하는 그다음에. |
| MM-KO-D0051 | MATH | any | 실력과 운의 비율은 아직 미지수입니다. 기분은 확실히 좋군요. |

---

### 2.05 금리 인상·인하와 거시경제

`trigger: macro.rate_change` · 12개

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D0052 | MACRO | any | 중앙은행이 움직였군요. 이제 시장이 그 한 문장을 백 가지로 해석하겠죠. |
| MM-KO-D0053 | VALUE | any | 할인율이 바뀌었습니다. 좋은 회사인지부터 다시 계산하겠습니다. |
| MM-KO-D0054 | GROWTH | any | 우리 미래의 현재가치가 오늘 회의에 불참했나 봅니다. |
| MM-KO-D0055 | MOMENTUM | any | 발표 나왔다. 방향 확인. 감상문은 나중에. |
| MM-KO-D0056 | DIVIDEND | any | 예금이랑 배당이 다시 경쟁하겠네요. 둘 다 저한테 잘해 줬으면 좋겠어요. |
| MM-KO-D0057 | COMMODITY | any | 환율도 같이 봐야죠. 물건이 국경에서 가격표를 바꾸거든요. |
| MM-KO-D0058 | RISK | any | 변동금리 부채부터 확인하죠. 뉴스 제목보다 이자 청구서가 정확합니다. |
| MM-KO-D0059 | CONTRARIAN | any | 예상대로인데도 시장이 놀랐다는 게 흥미롭네요. |
| MM-KO-D0060 | CFO | staff | 차환 일정표를 업데이트했습니다. 중앙은행은 회장님 결재를 기다려 주지 않습니다. |
| MM-KO-D0061 | SCHOLAR | any | 정책의 의도와 결과는 다른 장에 있습니다. 둘 다 읽어야 합니다. |
| MM-KO-D0062 | FRUGAL | close | 대출 이자 바뀌었어? 그럼 커피는 일단 내가 살게. |
| MM-KO-D0063 | REGULATOR | any | 이번 결정의 목적은 특정 기업의 주가가 아닙니다. |

---

### 2.06 뉴스·소문·실사

`trigger: information.due_diligence` · 12개

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D0064 | VALUE | any | 소문을 샀다가 공시를 보고 팔면 분석 순서가 거꾸로 된 겁니다. |
| MM-KO-D0065 | GROWTH | any | 피치덱은 멋집니다. 고객도 멋지다고 생각하는지는 확인해야죠. |
| MM-KO-D0066 | MOMENTUM | any | 찌라시랑 체결 내역은 다른 파일이야. |
| MM-KO-D0067 | DIVIDEND | any | 익명의 관계자 말보다 지난 배당 공시가 읽기 편하네요. |
| MM-KO-D0068 | MACRO | any | 발표된 숫자와 시장이 기대한 숫자를 구분해 봅시다. |
| MM-KO-D0069 | RISK | any | 모르는 건 위험입니다. 아는 척하는 건 위험에 수수료를 붙이는 일이고요. |
| MM-KO-D0070 | CONTRARIAN | any | 모두 같은 기사를 인용하고 있네요. 원문을 읽은 사람이 한 명은 있겠죠? |
| MM-KO-D0071 | REPORTER | any | 확인된 사실은 여기까지입니다. 나머지는 취재 중입니다. |
| MM-KO-D0072 | LEGAL | staff | 제보는 증거의 출발점이지 판결문이 아닙니다. |
| MM-KO-D0073 | SECRETARY | staff | 보고서를 세 줄로 줄였습니다. 다만 세 줄로 사실을 늘리지는 않았습니다. |
| MM-KO-D0074 | ENGINEER | colleague | 기술 데모는 돌아갑니다. 양산이 되는지는 별도로 시험해야 해요. |
| MM-KO-D0075 | SCHOLAR | any | 유의미한 것과 흥미로운 것은 같은 말이 아닙니다. |

---

### 2.07 창업·첫 고객·첫 흑자

`trigger: business.milestone` · 12개

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D0076 | FOUNDER | state:first_customer | 첫 손님이다! 직원들아 침착해. 나부터 침착해야겠다. |
| MM-KO-D0077 | FOUNDER | state:first_profit | 흑자다! 오늘 회의 간식은 본사에서 산다. 비싼 건 말고! |
| MM-KO-D0078 | CFO | staff;state:first_profit | 흑자입니다. 대표님께서 추가 지출 결재를 올리시기 전까지는요. |
| MM-KO-D0079 | SECRETARY | staff;state:founding | 대표님 직함이 생겼습니다. 아직 대표님이 하실 일도 그대로입니다. |
| MM-KO-D0080 | ENGINEER | colleague;state:first_customer | 사용자가 생겼어요! 이제 제 컴퓨터에서만 돌아가면 안 되겠네요. |
| MM-KO-D0081 | VALUE | any;state:first_profit | 이제 기업을 설명할 때 형용사 하나를 줄이고 숫자 하나를 더할 수 있겠군요. |
| MM-KO-D0082 | GROWTH | any;state:founding | 작은 회사네요. 그래서 더 많은 미래가 들어갈 공간이 있죠. |
| MM-KO-D0083 | HEIR | close;state:founding | 사무실 구했어? 화분 보내 줄게. 건물은 안 보내. |
| MM-KO-D0084 | FRUGAL | close;state:first_profit | 축하해. 법인카드 한도는 올리지 마. |
| MM-KO-D0085 | SCHOLAR | mentor;state:founding | 학생 때 질문하던 일이 이제 사업이 되었군요. 잘 시작했습니다. |
| MM-KO-D0086 | CAPITAL | close;state:first_profit | 잘했어. 내일도 흑자면 더 좋고. |
| MM-KO-D0087 | REPORTER | any;state:first_customer | 첫 고객을 확보했습니다. 창업자는 아직 첫 고객의 이름을 잊지 못한다고 합니다. |

---

### 2.08 제품 개발·출시·쇠퇴

`trigger: product.lifecycle` · 12개

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D0088 | ENGINEER | colleague;state:release | 드디어 출시했습니다. 이제 사용자가 저희가 예상 못 한 방법으로 쓰겠죠. |
| MM-KO-D0089 | ENGINEER | colleague;state:delay | 완성은 했는데 안전하게 완성하려면 조금 더 걸립니다. |
| MM-KO-D0090 | FOUNDER | colleague;state:release | 광고 문구 좋다! 근데 손님한테 뭐 하는 제품인지 한 문장으로 설명해 봐. |
| MM-KO-D0091 | CFO | staff;state:overbudget | 개발 예산을 초과했습니다. 혁신의 정의에 예산 초과가 포함되어 있지는 않습니다. |
| MM-KO-D0092 | LUXURY | any;state:release | 기능은 좋은데 포장이 회의실 프린터처럼 생겼네요. |
| MM-KO-D0093 | MATH | colleague;state:failure | 가설 하나가 반박되었습니다. 아주 비싼 방법으로요. |
| MM-KO-D0094 | SCOUT | staff;state:release | 핵심 개발자의 공헌을 기록했습니다. 회사 이름만 남으면 사람은 서운해합니다. |
| MM-KO-D0095 | VALUE | any;state:decline | 옛날에 잘 팔렸다는 사실은 내년에 잘 팔릴 이유가 되지 않습니다. |
| MM-KO-D0096 | TURNAROUND | staff;state:decline | 단종을 검토하겠습니다. 추억은 재고자산으로 잡지 않습니다. |
| MM-KO-D0097 | SECRETARY | staff;state:delay | 발표 일정과 개발 완료 일정을 다시 분리했습니다. 두 날짜가 친해지길 바랍니다. |
| MM-KO-D0098 | CAPITAL | colleague;state:release | 좋아. 고객이 지갑을 열면 그때 진짜 성공이야. |
| MM-KO-D0099 | ARTIST | colleague;state:release | 제품 이름을 그렇게 지을 거면 차라리 번호를 붙여 주세요. 번호는 변명이라도 됩니다. |

---

### 2.09 매출 성장·시장점유율 경쟁

`trigger: business.competition` · 12개

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D0100 | FOUNDER | rival;state:share_lost | 우리 가게 앞에 네 가게 왜 열었어! 손님한테 물어보니까 커피가 더 맛있대! |
| MM-KO-D0101 | CAPITAL | rival;state:share_gained | 잘 받았어. 네 시장점유율 일부 말이야. |
| MM-KO-D0102 | ELEGANT | rival;state:share_gained | 고객분들이 저희를 선택하셨습니다. 당신의 안목에도 감사드리죠. |
| MM-KO-D0103 | VALUE | any;state:revenue_growth | 매출이 늘었습니다. 마진도 같이 왔는지 문 앞에서 확인하죠. |
| MM-KO-D0104 | GROWTH | any;state:revenue_growth | 이 속도면 업계 지도 다시 그려야겠습니다. 연필로요. 아직 바뀔 수 있으니까. |
| MM-KO-D0105 | CFO | staff;state:revenue_growth | 매출 목표는 달성했습니다. 수금 목표가 아직 문 밖에 서 있습니다. |
| MM-KO-D0106 | MATH | any;state:share_lost | 시장점유율 합은 100입니다. 우리 몫만 100에 가까울 필요는 없습니다. |
| MM-KO-D0107 | ENGINEER | colleague;state:share_lost | 경쟁 제품을 사 봤는데요. 기분 나쁘게도 잘 만들었어요. |
| MM-KO-D0108 | SECRETARY | staff;state:share_lost | 경쟁사 제품 비교표입니다. 화가 나시는 항목은 빨간색이 아니라 성능 순으로 정리했습니다. |
| MM-KO-D0109 | DIVIDEND | any;state:revenue_growth | 좋은 매출이 좋은 배당으로 이어지면 좋겠네요. 그 사이에 비용이 너무 많지만요. |
| MM-KO-D0110 | CONTRARIAN | any;state:share_lost | 시장을 뺏긴 건지 우리가 스스로 고객을 내보낸 건지부터 보죠. |
| MM-KO-D0111 | REPORTER | any;state:share_gained | 경쟁사 측은 점유율보다 수익성을 중시한다고 밝혔습니다. 다음 분기 숫자가 답할 겁니다. |

---

### 2.10 생산·재고·공급망

`trigger: supply.disruption` · 12개

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D0112 | COMMODITY | any | 원자재가 없는데 생산 목표가 올라갔습니다. 목표는 금속이 아니어서 다행입니다. |
| MM-KO-D0113 | FOUNDER | colleague | 손님은 줄 서 있고 재고는 없어. 제일 슬픈 종류의 인기다. |
| MM-KO-D0114 | ENGINEER | colleague | 부품 하나가 없어서 나머지 천 개가 장식품이 됐어요. |
| MM-KO-D0115 | CFO | staff | 싼 공급처를 고른 비용이 이번 달에 청구됐습니다. |
| MM-KO-D0116 | RISK | any | 공급처가 하나라는 것은 단순함이 아니라 집중 위험일 수 있습니다. |
| MM-KO-D0117 | SECRETARY | staff | 공급업체 회의를 잡았습니다. 서로 책임을 미루기 전에 납기부터 확인하겠습니다. |
| MM-KO-D0118 | VALUE | any | 공장 가동률 100%는 자랑일 수도 있고 경고일 수도 있습니다. |
| MM-KO-D0119 | MACRO | any | 물류 병목이 가격에 반영되기까지는 시차가 있습니다. 고객의 불평은 시차가 없고요. |
| MM-KO-D0120 | TURNAROUND | colleague | 팔 수 있는 재고부터 분류합시다. 창고가 박물관이 되면 곤란합니다. |
| MM-KO-D0121 | FRUGAL | colleague | 대량 구매 할인 좋지. 안 쓰면 대량 손실이야. |
| MM-KO-D0122 | LUXURY | colleague | 한정판이라서 물량이 적은 것과 그냥 납품을 못 한 건 다릅니다. |
| MM-KO-D0123 | REPORTER | any | 공급 부족이 확인됐습니다. 가격 인상 폭은 아직 업체별로 다릅니다. |

---

### 2.11 IPO·상장 첫날

`trigger: business.ipo` · 12개

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D0124 | CAPITAL | close | 축하해. 이제 네 회사에 의견을 내는 사람이 가족보다 많아졌어. |
| MM-KO-D0125 | CFO | staff | 상장했습니다. 회장님 기분과 주가를 별도로 보고하겠습니다. |
| MM-KO-D0126 | SECRETARY | staff | 축하 화환은 접수했습니다. 다음 실적 발표 일정도 접수했습니다. |
| MM-KO-D0127 | VALUE | any | 공모가는 의견이고 실적은 시간이 증명할 사실입니다. |
| MM-KO-D0128 | GROWTH | any | 첫 거래일이군요. 이제 미래를 매일 가격으로 보여 주게 됐습니다. |
| MM-KO-D0129 | MOMENTUM | any | 상장 축하. 차트부터 볼게. |
| MM-KO-D0130 | DIVIDEND | any | 주주가 됐습니다. 명함 말고 배당도 언젠가 부탁드려요. |
| MM-KO-D0131 | SCHOLAR | mentor | 공개시장에 나간다는 것은 평가받을 권리와 설명할 책임을 함께 얻는 일이죠. |
| MM-KO-D0132 | HEIR | close | 종 치는 행사 멋있더라. 다음에는 나도 옆에 서도 돼? |
| MM-KO-D0133 | FRUGAL | close | 공모 성공했으니 축하한다. 파티 비용은 개인 돈으로 해. |
| MM-KO-D0134 | REPORTER | any | 신규 상장사가 거래를 시작했습니다. 기업가치와 실제 조달금은 구분해 보도합니다. |
| MM-KO-D0135 | FOUNDER | colleague | 우리 회사 주가가 생겼어! 이제 손님 리뷰랑 주가를 번갈아 봐야겠네. |

---

### 2.12 블록딜·경영권 매각·은퇴

`trigger: business.exit` · 12개

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D0136 | CAPITAL | rival;state:offer | 가격을 제시할게. 네 추억값은 따로 계산하지 않을 거야. |
| MM-KO-D0137 | ELEGANT | rival;state:offer | 당신이 만든 회사를 이어받는다는 것은 영광입니다. 조건은 별개고요. |
| MM-KO-D0138 | CFO | staff;state:completed | 매각대금은 주주 개인 계좌로 들어갑니다. 법인 현금은 그대로입니다. |
| MM-KO-D0139 | LEGAL | staff;state:offer | 지분과 직책의 이전 범위를 각각 확인하십시오. 악수만으로 둘 다 넘어가지는 않습니다. |
| MM-KO-D0140 | SECRETARY | staff;state:completed | 퇴임 일정을 정리했습니다. 내일부터 그 회사 임원회의는 참석 대상이 아닙니다. |
| MM-KO-D0141 | FOUNDER | close;state:completed | 내가 키운 가게인데 남의 간판 달리는 거 보니까 좀 이상하다. |
| MM-KO-D0142 | VALUE | any;state:offer | 지분의 평가액과 실제 매수 제안은 다른 숫자입니다. 오늘은 두 번째 숫자가 중요하죠. |
| MM-KO-D0143 | TURNAROUND | colleague;state:completed | 이제 회사의 회생은 새 경영진의 책임입니다. 전 창업자는 쉬셔도 됩니다. |
| MM-KO-D0144 | HEIR | close;state:completed | 은퇴했어? 그럼 내일 하루 같이 놀자. 회사는 사지 말고. |
| MM-KO-D0145 | FRUGAL | close;state:completed | 드디어 현금이 들어왔네. 수수료부터 보여 줘. |
| MM-KO-D0146 | SCHOLAR | close;state:completed | 한 장이 끝난 겁니다. 당신의 삶까지 매각된 것은 아니죠. |
| MM-KO-D0147 | FRIEND | close;state:completed | 내일 늦잠 자도 되는 거야? 그거 되게 큰 업적인데. |

---

### 2.13 인수합병·지주회사

`trigger: business.acquisition` · 12개

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D0148 | CAPITAL | colleague;state:offer | 회사 사는 건 장바구니에 담는 것보다 오래 걸려. 법인부터 구분하자. |
| MM-KO-D0149 | CFO | staff | 연결재무제표에서는 내부거래가 사라집니다. 실제 돈이 사라지는 건 아닙니다. |
| MM-KO-D0150 | LEGAL | staff | 인수 계약서가 두껍다고 위험이 얇아지는 것은 아닙니다. |
| MM-KO-D0151 | SECRETARY | staff | 새 자회사 명단을 업데이트했습니다. 회사명이 비슷해서 회의 초대장은 두 번 확인했습니다. |
| MM-KO-D0152 | ENGINEER | colleague | 연구팀 인수면 연구원들도 동의해야 하는 거죠? 서버처럼 옮기는 건 아니잖아요. |
| MM-KO-D0153 | FOUNDER | colleague | 간판은 합쳤는데 직원들 회식 메뉴는 아직 합의가 안 됐어. |
| MM-KO-D0154 | VALUE | any | 좋은 회사라도 너무 비싸게 사면 나쁜 투자가 됩니다. |
| MM-KO-D0155 | RISK | any | 인수자금보다 인수 후 버틸 자금이 궁금합니다. |
| MM-KO-D0156 | HEIR | close | 회사 하나 샀다며? 이번에는 진짜 필요한 거였어? |
| MM-KO-D0157 | FRUGAL | close | 합병으로 비용 절감한다며. 회장실은 왜 두 개 유지해? |
| MM-KO-D0158 | TURNAROUND | colleague | 시너지라는 단어를 삭제하고 실제 절감 항목부터 적겠습니다. |
| MM-KO-D0159 | REPORTER | any | 거래가 발표됐습니다. 규제 승인과 실제 종결 여부는 아직 별개입니다. |

---

### 2.14 이사회·주주·경영권

`trigger: governance.dispute` · 12개

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D0160 | LEGAL | staff | 창립자라는 사실과 현재 의결권은 다른 항목입니다. |
| MM-KO-D0161 | CFO | staff | 의결권 표를 출력했습니다. 회장님의 목소리 크기는 반영하지 않았습니다. |
| MM-KO-D0162 | SECRETARY | staff | 이사회 안건을 정리했습니다. 가족 단체 채팅방에서 이미 통과된 안건도 다시 상정해야 합니다. |
| MM-KO-D0163 | CAPITAL | colleague | 네 회사였다는 건 기억해. 지금 네 회사인지는 주주명부를 보자. |
| MM-KO-D0164 | ELEGANT | rival | 감정은 존중합니다. 표는 별도로 행사하겠습니다. |
| MM-KO-D0165 | VALUE | any | 좋은 지배구조는 창업자가 언제나 옳다는 가정에서 출발하지 않습니다. |
| MM-KO-D0166 | RISK | any | 우호 지분이라고 영원히 같은 방향으로 투표한다는 뜻은 아니죠. |
| MM-KO-D0167 | SCHOLAR | colleague | 권위와 권한은 구별해야 합니다. 오늘은 그 차이가 아주 선명하군요. |
| MM-KO-D0168 | FOUNDER | colleague | 내가 만든 회사에서 내가 결재 못 한다고? 그래, 규정부터 읽어 보자. |
| MM-KO-D0169 | REPORTER | any | 경영진과 주요 주주의 입장이 엇갈립니다. 표결 결과는 아직 나오지 않았습니다. |
| MM-KO-D0170 | REGULATOR | any | 최종 결정은 관련 절차에 따라 확인하겠습니다. |
| MM-KO-D0171 | FRIEND | close | 회장님 소리 못 듣는다고 네가 다른 사람이 되는 건 아니잖아. |

---

### 2.15 유동성 위기·회생·파산

`trigger: business.distress` · 12개

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D0172 | TURNAROUND | staff | 오늘의 목표는 멋진 회사가 아니라 다음 달에도 존재하는 회사입니다. |
| MM-KO-D0173 | CFO | staff | 이익이 나도 지급할 현금이 부족할 수 있습니다. 지금이 그 상황입니다. |
| MM-KO-D0174 | LEGAL | staff | 계약을 정리하겠습니다. 지급할 수 없는 약속을 더 만들지는 맙시다. |
| MM-KO-D0175 | SECRETARY | staff | 긴급 안건만 남겼습니다. 새 사업 회의는 현재 사업이 살아난 뒤로 옮겼습니다. |
| MM-KO-D0176 | FOUNDER | close | 나도 실패해 봤어. 오늘은 숫자 보고 내일은 문을 어떻게 열지 생각하자. |
| MM-KO-D0177 | VALUE | any | 회생 가치가 남았는지 확인할 때입니다. 싼 주가만 보고 들어갈 때는 아니죠. |
| MM-KO-D0178 | RISK | any | 손실의 크기보다 남은 선택지가 중요합니다. |
| MM-KO-D0179 | CAPITAL | close | 네 잘못이 전부라고 생각하지 마. 대신 네가 바꿀 수 있는 부분부터 보자. |
| MM-KO-D0180 | ELEGANT | rival | 이번에는 경쟁보다 회복을 바라겠습니다. 다시 만날 날을 기대하죠. |
| MM-KO-D0181 | SCHOLAR | close | 실패를 견디는 것과 실패를 합리화하는 것은 다릅니다. 오늘은 견디는 날입니다. |
| MM-KO-D0182 | ENGINEER | colleague | 장비를 팔아야 해도 연구 기록은 보존해 주세요. 다음에 다시 만들 수 있게요. |
| MM-KO-D0183 | FRIEND | close | 회사 문을 닫아도 우리 약속은 취소 안 해. 밥 먹으러 가자. |

---

### 2.16 스타트업 투자·라운드·회수

`trigger: venture.lifecycle` · 12개

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D0184 | GROWTH | any;state:offer | 고객은 아직 작지만 문제가 아주 크군요. 그 문제를 정말 풀 수 있는지가 궁금합니다. |
| MM-KO-D0185 | VALUE | any;state:offer | 기업가치에 미래가 많이 들어가 있네요. 현재는 어디쯤 있습니까? |
| MM-KO-D0186 | ENGINEER | colleague;state:offer | 데모는 자신 있어요. 양산 일정은 제가 자신 있어 한다고 빨라지지 않아요. |
| MM-KO-D0187 | CFO | staff;state:offer | 투자금과 투자 후 지분율을 계산했습니다. 피치덱의 희망사항은 제외했습니다. |
| MM-KO-D0188 | SCOUT | staff;state:offer | 창업팀이 뛰어납니다. 팀원들이 서로 좋아하는지는 별도 면담이 필요합니다. |
| MM-KO-D0189 | HEIR | close;state:offer | 로고가 예쁘다. 아, 사업계획서도 읽어야 돼? |
| MM-KO-D0190 | LEGAL | staff;state:round | 후속 투자 조건을 확인하십시오. 지분율이 그대로라는 약속은 없습니다. |
| MM-KO-D0191 | MATH | any;state:round | 기업가치가 두 배여도 보유 지분 가치가 정확히 두 배라는 결론은 성급합니다. |
| MM-KO-D0192 | MOMENTUM | any;state:exit | 돈 들어왔어? 그래. 이제 수익률을 말해. |
| MM-KO-D0193 | DIVIDEND | any;state:exit | 오래 기다린 보람이 있군요. 다음에는 현금 들어오는 기업도 봅시다. |
| MM-KO-D0194 | CONTRARIAN | any;state:failure | 좋은 아이디어였을 수 있습니다. 좋은 사업이었다는 결론과는 다르죠. |
| MM-KO-D0195 | FRUGAL | close;state:failure | 원금 잃었어? 오늘은 회사 로고 예쁘다는 얘기 금지야. |

---

### 2.17 기술혁신·특허·산업 교체

`trigger: technology.breakthrough` · 12개

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D0196 | ENGINEER | colleague | 이론이 맞았습니다! 이제 현실에도 맞는지 확인하겠습니다. |
| MM-KO-D0197 | MATH | colleague | 증명은 끝났습니다. 공학팀이 저를 미워하기 시작할 단계군요. |
| MM-KO-D0198 | SCHOLAR | colleague | 발견의 공로와 상업적 성공은 분리해서 기록해야 합니다. |
| MM-KO-D0199 | CAPITAL | rival | 기술은 인정해. 이제 그 기술로 시장에서 만날 일만 남았네. |
| MM-KO-D0200 | VALUE | any | 특허 수보다 실제로 돈을 벌거나 비용을 줄이는 특허가 몇 개인지 궁금합니다. |
| MM-KO-D0201 | GROWTH | any | 새로운 산업이 열렸습니다. 기존 업계 지도는 아직 버리지 마세요. 비교해야 하니까. |
| MM-KO-D0202 | COMMODITY | any | 신소재가 나온다니 좋네요. 원료 조달이 되는지도 봐야 합니다. |
| MM-KO-D0203 | CFO | staff | 연구 성공을 축하드립니다. 양산 예산은 새로 승인해야 합니다. |
| MM-KO-D0204 | SECRETARY | staff | 기술 발표회와 경쟁사 대응 회의를 연달아 잡았습니다. 같은 기술 때문에 열린 회의입니다. |
| MM-KO-D0205 | REPORTER | any | 연구 결과가 공개됐습니다. 독립 재현 여부는 후속 보도로 확인하겠습니다. |
| MM-KO-D0206 | ARTIST | colleague | 발명품 이름은 제가 지어도 될까요? 모델 번호만으로는 감동하기 어렵습니다. |
| MM-KO-D0207 | TURNAROUND | colleague | 옛 기술이 당장 쓸모없어지는 것은 아닙니다. 다만 남은 수명을 다시 계산해야죠. |

---

### 2.18 부동산·임대·공실

`trigger: property.operation` · 12개

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D0208 | FRUGAL | close;state:purchase | 집값만 보고 산 건 아니지? 집은 매달 영수증도 같이 보내. |
| MM-KO-D0209 | BUTLER | staff;state:purchase | 새 거주지의 관리 일정을 준비하겠습니다. 열쇠가 늘어난 만큼 열쇠함도 늘려야겠군요. |
| MM-KO-D0210 | CFO | staff;state:vacancy | 공실률이 올랐습니다. 건물은 여전히 제시간에 유지비를 청구합니다. |
| MM-KO-D0211 | VALUE | any;state:purchase | 좋은 위치와 좋은 매입가는 각각 검토해야 합니다. |
| MM-KO-D0212 | RISK | any;state:vacancy | 임대료가 내려가는 시나리오를 다시 계산해 봅시다. |
| MM-KO-D0213 | HEIR | close;state:purchase | 건물 이름이 마음에 들어? 안 들어도 건물은 괜찮겠지? |
| MM-KO-D0214 | FOUNDER | colleague;state:tenant | 임차인 입장에서 엘리베이터 하나가 매출에 얼마나 중요한지 아냐? |
| MM-KO-D0215 | SECRETARY | staff;state:purchase | 매물 세 곳을 추렸습니다. 네 번째는 회장님 소유라 제외했습니다. |
| MM-KO-D0216 | LUXURY | any;state:purchase | 외관은 아름답습니다. 관리비 고지서도 그만큼 아름다운지는 모르겠네요. |
| MM-KO-D0217 | COMMODITY | any;state:development | 건설비 견적을 다시 보죠. 철강 가격이 지난달과 같은 기분은 아닙니다. |
| MM-KO-D0218 | LEGAL | staff;state:lease | 계약 기간과 보증금 반환 조건을 확인하겠습니다. 전망이 좋은 건 계약 조항이 아닙니다. |
| MM-KO-D0219 | FRIEND | close;state:purchase | 집들이 언제 해? 나한테 부동산 강의는 하지 말고. |

---

### 2.19 쇼핑·희귀품·경매

`trigger: luxury.collection` · 12개

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D0220 | LUXURY | close;state:purchase | 그건 시계야. 회장님의 하루가 25시간이 되는 건 아니고. |
| MM-KO-D0221 | FRUGAL | close;state:purchase | 가방이 그렇게 비싸면 가방에도 자산관리인을 붙여야 하는 거 아니야? |
| MM-KO-D0222 | HEIR | close;state:purchase | 예쁘다. 나도 하나 살까? 아, 한정판 하나뿐이네. 네가 먼저 샀으니 됐어. |
| MM-KO-D0223 | ARTIST | colleague;state:auction | 제 그림이 저보다 더 많은 인터뷰를 받고 있네요. |
| MM-KO-D0224 | BUTLER | staff;state:purchase | 컬렉션에 등록했습니다. 기존에 같은 작품이 있는지는 확인했습니다. |
| MM-KO-D0225 | SECRETARY | staff;state:auction | 입찰 한도에 도달했습니다. 자존심은 별도 통화로 결제할 수 없습니다. |
| MM-KO-D0226 | CAPITAL | rival;state:auction | 네가 그 작품을 좋아한다는 건 알아. 나도 좋아하더라. |
| MM-KO-D0227 | ELEGANT | rival;state:auction_lost | 좋은 안목이십니다. 오늘은 가격을 올려 드린 것으로 만족하죠. |
| MM-KO-D0228 | CFO | staff;state:purchase | 취득가와 현재 평가액을 구분했습니다. 영수증에 찍힌 금액이 수익은 아닙니다. |
| MM-KO-D0229 | MATH | any;state:complete | 전집을 완성했군요. 집합론의 승리입니다. |
| MM-KO-D0230 | ENGINEER | close;state:purchase | 저 시계 분해해 보면 안 되죠? 알겠습니다. 질문을 취소할게요. |
| MM-KO-D0231 | FRIEND | close;state:purchase | 너 그거 예뻐서 산 거야, 아니면 빨간 품절 표시가 싫어서 산 거야? |

---

### 2.20 순자산 목표와 부자 순위

`trigger: wealth.milestone` · 12개

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D0232 | CAPITAL | rival;state:rank_up | 이제 네 이름이 내 화면에 자꾸 뜨네. 좋은 일이겠지. |
| MM-KO-D0233 | ELEGANT | rival;state:rank_down | 오늘 순위표가 아주 보기 좋군요. 당신에게도 곧 그렇게 되기를 바랍니다. |
| MM-KO-D0234 | VALUE | any | 숫자가 커졌습니다. 그것이 얼마나 현금화 가능한지는 따로 봐야죠. |
| MM-KO-D0235 | GROWTH | rival | 축하합니다. 이제 더 큰 시장을 찾으셔야 제가 추격할 맛이 납니다. |
| MM-KO-D0236 | DIVIDEND | any | 좋은 소식이네요. 생활비가 이미 충당되면 나머지는 선택의 문제겠죠. |
| MM-KO-D0237 | MOMENTUM | rival | 위에 있네? 기다려. 길은 안 물어봐도 알아. |
| MM-KO-D0238 | RISK | any | 목표를 달성했으니 감당할 위험도 다시 정의할 때입니다. |
| MM-KO-D0239 | FRUGAL | close | 자산 자릿수가 늘어도 냉장고 유통기한은 안 늘어나. |
| MM-KO-D0240 | HEIR | close | 이제 내가 돈 많은 친구한테 얻어먹는 기분이 뭔지 알겠다. |
| MM-KO-D0241 | MATH | any | 자릿수가 바뀌었군요. 축하도 로그 스케일로 드리겠습니다. |
| MM-KO-D0242 | SECRETARY | staff | 순위 변동 알림을 정리했습니다. 회장님의 표정은 순위 산정에서 제외되어 있습니다. |
| MM-KO-D0243 | FRIEND | close | 축하해. 너 옛날에 이 금액 얘기할 때 진짜 눈 반짝였는데. |

---

### 2.21 스카우트·면접·채용

`trigger: talent.recruitment` · 12개

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D0244 | SCOUT | staff | 잠재력이 높은 후보를 찾았습니다. 다만 아직 본인은 이력서보다 자기 연구가 중요하답니다. |
| MM-KO-D0245 | ENGINEER | state:candidate | 연봉은 괜찮습니다. 실험실 전력 용량부터 여쭤봐도 돼요? |
| MM-KO-D0246 | MATH | state:candidate | 채용 공고에 논리적 사고를 강조하셨는데 면접 질문이 세 개나 모순됩니다. |
| MM-KO-D0247 | CAPITAL | state:candidate | 제가 필요하신 건지 제 수익률이 필요하신 건지 먼저 알고 싶습니다. |
| MM-KO-D0248 | SCHOLAR | state:candidate | 강의 시간이 확보되면 좋겠습니다. 연구 시간도요. 회의 시간은 가능한 한 없었으면 하고요. |
| MM-KO-D0249 | TURNAROUND | state:candidate | 흑자 회사네요. 저를 왜 부르셨습니까? 아, 예방이군요. |
| MM-KO-D0250 | LUXURY | state:candidate | 제품이 좋으면 제가 팔 수 있습니다. 제품이 나쁘면 제가 먼저 말씀드리겠습니다. |
| MM-KO-D0251 | SECRETARY | state:candidate | 업무 범위와 결재권부터 합의하겠습니다. 초능력은 계약서에 포함되어 있지 않습니다. |
| MM-KO-D0252 | FRUGAL | state:candidate | 연봉이 높다고 꼭 일을 많이 시켜야 하는 건 아닙니다. 효율부터 보십시오. |
| MM-KO-D0253 | FOUNDER | state:candidate | 제가 현장은 잘 압니다. 회장님도 매장 한번 나오시죠. |
| MM-KO-D0254 | CFO | staff | 후보자의 능력과 인건비를 같이 비교했습니다. 희귀도는 비용 계정이 아닙니다. |
| MM-KO-D0255 | LEGAL | staff | 계약서에는 실제 합의한 권한만 넣겠습니다. 영원한 충성은 계약 기간이 아닙니다. |

---

### 2.22 천재 성장·승진·퇴사

`trigger: talent.career` · 12개

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D0256 | SCOUT | staff;state:promotion | 입사 때 발견했던 장점이 실제 성과로 이어졌습니다. 이제 더 큰 역할을 제안해 보시죠. |
| MM-KO-D0257 | ENGINEER | colleague;state:promotion | 승진했는데 제 연구 시간이 줄었어요. 혹시 승진을 조금만 취소할 수 있나요? |
| MM-KO-D0258 | CFO | staff;state:promotion | 승진에 따른 권한과 보상을 같이 갱신하겠습니다. 명함만 바꾸면 안 됩니다. |
| MM-KO-D0259 | SECRETARY | staff;state:promotion | 새 직책을 축하드립니다. 이전 직책 업무는 인수인계하셔야 합니다. 기념품이 아닙니다. |
| MM-KO-D0260 | CAPITAL | former_staff;state:departure | 좋은 경험이었어. 다음에는 거래 상대방으로 만나자. |
| MM-KO-D0261 | ENGINEER | former_staff;state:departure | 연구 방향이 달라져서 떠납니다. 제가 여기서 배운 건 가져가도 되겠죠? 파일은 규정대로 두고 갈게요. |
| MM-KO-D0262 | SCOUT | staff;state:departure | 경쟁사가 더 높은 연봉만 제안한 것은 아닙니다. 연구 자율성도 중요했다고 합니다. |
| MM-KO-D0263 | SCHOLAR | mentor;state:promotion | 학생에게 배울 날이 왔군요. 이게 교육의 좋은 결과입니다. |
| MM-KO-D0264 | FOUNDER | former_staff;state:departure | 사장님, 저도 한번 가게 해 보려고요. 힘들면 전화해도 되죠? |
| MM-KO-D0265 | MATH | colleague;state:promotion | 능력치가 올라간 만큼 제 회의 참석 확률도 올라갔습니다. 부작용이군요. |
| MM-KO-D0266 | FRIEND | close;state:departure | 그만두는 게 꼭 미워한다는 뜻은 아니잖아. 너도 옛날에 새 일 하고 싶어 했고. |
| MM-KO-D0267 | LEGAL | staff;state:departure | 인수인계와 접근 권한 해제를 진행하겠습니다. 인간관계까지 해제할 필요는 없습니다. |

---

### 2.23 비서실 일상·업무 명령

`trigger: office.command` · 12개

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D0268 | SECRETARY | staff;state:accepted | 접수했습니다. 이번에는 조사까지만 할지, 구매까지 할지 먼저 확인하겠습니다. |
| MM-KO-D0269 | SECRETARY | staff;state:ambiguous | 회장님, 제일 좋은 것이라는 표현에는 가격, 품질, 희소성 중 무엇을 넣을까요? |
| MM-KO-D0270 | SECRETARY | staff;state:overload | 오늘 신규 사업 검토가 일곱 건입니다. 회장님께서 생각하시는 오늘의 정의를 확인해도 되겠습니까? |
| MM-KO-D0271 | SECRETARY | staff;state:completed | 요청하신 건은 완료했습니다. 새로 추가하신 요청은 새로운 업무입니다. 완료율에는 아직 넣지 않았습니다. |
| MM-KO-D0272 | SECRETARY | staff;state:approval | 승인만 남았습니다. 승인 버튼은 아직 회장님의 전속 업무입니다. |
| MM-KO-D0273 | BUTLER | staff;state:accepted | 준비하겠습니다. 이번 일정에는 손님을 몇 분 모실까요? |
| MM-KO-D0274 | CFO | staff;state:ambiguous | 알아서 굴리라는 지시에는 위험 한도가 빠져 있습니다. 그 부분까지는 알아서 정하지 않겠습니다. |
| MM-KO-D0275 | LEGAL | staff;state:approval | 검토 결과를 첨부했습니다. 서명은 제가 대신 판단할 수 없습니다. |
| MM-KO-D0276 | SCOUT | staff;state:accepted | 후보자를 찾아보겠습니다. 천재를 발견하는 것과 입사를 결정하는 것은 별개입니다. |
| MM-KO-D0277 | SECURITY | staff;state:accepted | 이동 일정을 확인하겠습니다. 회장님도 도착 시간을 하나 정해 주십시오. |
| MM-KO-D0278 | FRUGAL | staff;state:overload | 예산 초과 건이 세 건입니다. 돈이 많다는 건 예산이 없다는 뜻이 아닙니다. |
| MM-KO-D0279 | SECRETARY | staff;state:cancelled | 업무를 취소했습니다. 이미 집행한 비용은 취소라는 단어를 이해하지 못하므로 별도 정산합니다. |

---

### 2.24 수행원·집사·저택 관리

`trigger: estate.daily` · 12개

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D0280 | BUTLER | staff;state:move_in | 새 저택에 오신 것을 환영합니다. 첫날에는 길을 잃지 않도록 안내하겠습니다. |
| MM-KO-D0281 | BUTLER | staff;state:maintenance | 오늘은 분수 점검일입니다. 분수도 휴무가 필요합니다. |
| MM-KO-D0282 | BUTLER | staff;state:collection | 미술관 동선을 정리했습니다. 작품을 보려면 우선 본관에서 미술관까지 도착하셔야 합니다. |
| MM-KO-D0283 | BUTLER | staff;state:guest | 손님 맞이 준비를 마쳤습니다. 회장님께서 손님 이름을 기억하시는 일만 남았습니다. |
| MM-KO-D0284 | SECRETARY | staff;state:maintenance | 저택 관리비 보고서입니다. 구매는 한 번이지만 운영은 매달입니다. |
| MM-KO-D0285 | SECURITY | staff;state:travel | 차량은 준비됐습니다. 목적지가 아직 미정입니다. 차량은 추측하지 않습니다. |
| MM-KO-D0286 | CFO | staff;state:maintenance | 빈 객실도 난방비를 냅니다. 손님이 없는 기간에는 운영 계획을 조정하시죠. |
| MM-KO-D0287 | LUXURY | staff;state:collection | 보석 진열 순서를 변경했습니다. 가격순보다 색상과 시대가 보기 좋습니다. |
| MM-KO-D0288 | ENGINEER | close;state:visit | 집에 연구실이 있어요? 그런데 왜 주방도 실험실처럼 생겼어요? |
| MM-KO-D0289 | HEIR | close;state:visit | 너네 집 화장실 찾다가 도서관 왔어. 데리러 와. |
| MM-KO-D0290 | FRIEND | close;state:visit | 네 집 현관에서 본관까지 택시 타야 되는 거 아니야? |
| MM-KO-D0291 | BUTLER | staff;state:meal | 오늘 저녁은 평소처럼 준비했습니다. 평소라는 말의 범위가 상당히 넓어졌군요. |

---

### 2.25 VIP 행사·면담·의전

`trigger: social.vip` · 12개

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D0292 | SECRETARY | staff;state:request | 면담 요청이 접수됐습니다. 요청자의 순자산보다 안건을 먼저 정리했습니다. |
| MM-KO-D0293 | SECRETARY | staff;state:declined | 면담을 정중히 사양했습니다. 영원히 만나지 않겠다는 뜻으로 전달하지는 않았습니다. |
| MM-KO-D0294 | BUTLER | staff;state:event | 행사 좌석을 배치했습니다. 경쟁 관계인 두 분은 서로 마주 보지 않게 했습니다. |
| MM-KO-D0295 | ELEGANT | any;state:invite | 초대해 주셔서 감사합니다. 오늘만큼은 순위표를 언급하지 않겠습니다. 먼저 언급하지 않으신다면요. |
| MM-KO-D0296 | CAPITAL | rival;state:request | 비서실 거쳐야 만나? 알았어. 면담 안건은 저녁 식사로 적어. |
| MM-KO-D0297 | HEIR | close;state:event | 입장권이 그렇게 귀하다며? 나 입장하고 바로 떡볶이 먹으러 나가도 돼? |
| MM-KO-D0298 | FRUGAL | close;state:event | 초대장이 무료라는 말이지 이동비가 무료라는 말은 아니잖아. |
| MM-KO-D0299 | LUXURY | any;state:event | 오늘 드레스코드는 우아함입니다. 회사 시가총액은 명찰에 쓰지 않으셔도 됩니다. |
| MM-KO-D0300 | SCHOLAR | any;state:invite | 연설 요청은 받겠습니다. 연구 결과를 미리 정해 달라는 요청은 받지 않습니다. |
| MM-KO-D0301 | SECURITY | staff;state:event | 동선 확인을 마쳤습니다. 예정에 없는 즉석 인수 협상은 이동 일정에 넣지 않았습니다. |
| MM-KO-D0302 | REPORTER | any;state:event | 오늘 행사에서 중요한 발표가 있는지는 아직 확인되지 않았습니다. |
| MM-KO-D0303 | FRIEND | close;state:invite | VIP 테이블 좋네. 근데 우리 그냥 옛날 분식집 가면 안 돼? |

---

### 2.26 친구와 일상·선물

`trigger: social.friendship` · 12개

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D0304 | FRIEND | close | 네 회사는 잘되는 거 알겠고, 너는 요즘 어때? |
| MM-KO-D0305 | FRIEND | close;state:gift | 고맙긴 한데 생일마다 차를 받으면 주차장도 선물 받아야 해. |
| MM-KO-D0306 | FRIEND | close;state:meal | 오늘은 내가 사는 날이야. 메뉴판 가격 가리지 마. |
| MM-KO-D0307 | HEIR | close;state:gift | 네가 예전에 좋아하던 과자 발견했어. 그거만 샀어. 공장 안 샀고. |
| MM-KO-D0308 | FRUGAL | close;state:gift | 비싼 선물보다 전에 내가 잃어버린 그 책 찾아준 게 더 좋다. |
| MM-KO-D0309 | SCHOLAR | close | 오늘은 토론하지 말고 산책합시다. 산책하면서 토론하면 그건 별개 문제고요. |
| MM-KO-D0310 | ENGINEER | close;state:visit | 컵 고장 나서 새로 만들어 왔어요. 온도 조절 기능이 있어요. 컵인데요. |
| MM-KO-D0311 | FOUNDER | close | 야 회장님이라고 부르면 어색해. 그냥 이름 부를게. |
| MM-KO-D0312 | LUXURY | close;state:gift | 이거 너한테 어울릴 것 같아서 가져왔어. 영수증은 선물에 포함 안 돼. |
| MM-KO-D0313 | MATH | close | 우리 우정에 정산 기한은 없습니다. 밥값은 정산해도 됩니다. |
| MM-KO-D0314 | CAPITAL | close | 돈 빌려달라는 전화 아니야. 그냥 오랜만이라 전화했어. |
| MM-KO-D0315 | FRIEND | close;state:memory_verified | 옛날에는 너랑 편의점에서 가격 비교했는데 오늘은 여기네. 그래도 메뉴는 똑같다. |

---

### 2.27 성인 연애 시작·데이트

`trigger: romance.date` · 12개

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D0316 | CAPITAL | partner | 오늘은 회사 얘기 안 하기로 했지. 좋아. 그럼 내일 몇 시에 회의할지만 정하자. 아, 이것도 회사 얘기네. |
| MM-KO-D0317 | ENGINEER | partner | 꽃 대신 제가 만든 조명 가져왔어요. 스위치 누르면 좋아한다고 나와요. 평소에는 그냥 조명이고요. |
| MM-KO-D0318 | SCHOLAR | partner | 시간의 기회비용을 생각하다가 그만뒀어. 오늘은 그냥 같이 있고 싶어서. |
| MM-KO-D0319 | HEIR | partner | 어디 가고 싶어? 예약은 내가 할게. 장소를 사라는 말은 아니지? |
| MM-KO-D0320 | FOUNDER | partner | 나 오늘 회식 취소했다! 근데 우리 가게에서 데이트하면 안 돼? 할인 돼! |
| MM-KO-D0321 | ELEGANT | partner | 오늘 게임에서는 당신에게 져 드리겠습니다. 딱 한 판만요. |
| MM-KO-D0322 | FRUGAL | partner | 도시락 싸 왔어. 네가 좋아하는 거 넣었어. 할인해서 산 건 중요하지 않고. |
| MM-KO-D0323 | MATH | partner | 우리 관계를 그래프로 그려 봤는데 네가 웃으니까 분석할 필요가 없어졌어. |
| MM-KO-D0324 | LUXURY | partner | 옷 잘 골랐네. 내가 골라 준 거 말고 네가 직접 고른 게 더 마음에 들어. |
| MM-KO-D0325 | ARTIST | partner | 네 얼굴을 그리다 보니 오늘 일이 다 밀렸어. 이 정도면 충분히 좋은 하루야. |
| MM-KO-D0326 | SECRETARY | staff;state:date_schedule | 저녁 일정에는 투자 보고서를 첨부하지 않겠습니다. 요청하셔도 한 번은 되묻겠습니다. |
| MM-KO-D0327 | FRIEND | close;state:date_report | 데이트 후기부터 말해. 상대 회사 시가총액은 나중에. |

---

### 2.28 연인끼리 경쟁·질투·경계

`trigger: romance.competition` · 12개

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D0328 | CAPITAL | partner;state:rival | 사랑해. 내일 입찰에서 봐. 둘 다 진심이야. |
| MM-KO-D0329 | ELEGANT | partner;state:rival | 당신의 승리를 축하합니다. 아쉽게도 다음에는 제 차례일 것 같군요. |
| MM-KO-D0330 | FOUNDER | partner;state:rival | 우리 매장 바로 옆에 네 매장? 최소한 주말에는 같이 밥 먹자! |
| MM-KO-D0331 | MATH | partner;state:rival | 두 기업의 이익함수가 다르다고 두 사람의 행복함수까지 다를 필요는 없어. |
| MM-KO-D0332 | ENGINEER | partner;state:rival | 제 기술 때문에 속상해요? 회사에는 라이선스 제안을 할게요. 집에서는 얘기 들어 줄게요. |
| MM-KO-D0333 | FRUGAL | partner;state:gift | 나 화났다고 비싼 선물 보내지 마. 무슨 일인지 얘기부터 해. |
| MM-KO-D0334 | SCHOLAR | partner;state:conflict | 네가 옳다고 인정하는 것과 네 의견에 동의하는 건 다르지. 다시 이야기해 보자. |
| MM-KO-D0335 | CAPITAL | partner;state:conflict | 나를 이기고 싶어 하는 건 좋아. 다만 나랑 싸우는 건 다른 일이야. |
| MM-KO-D0336 | HEIR | partner;state:jealous | 나 좀 질투했나 봐. 투자금이 아니라 저녁 시간을 더 받고 싶었어. |
| MM-KO-D0337 | LUXURY | partner;state:conflict | 사과할 때는 네 브랜드 홍보 문구 말고 네 말을 듣고 싶어. |
| MM-KO-D0338 | SECRETARY | staff;state:conflict | 두 분의 기업 회의와 개인 약속은 별도 캘린더로 분리했습니다. |
| MM-KO-D0339 | LEGAL | staff;state:rival | 두 기업의 비공개 정보는 가정에서도 보호해야 합니다. 관계와 계약은 별개입니다. |

---

### 2.29 청혼·결혼·공동생활

`trigger: family.marriage` · 12개

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D0340 | CAPITAL | partner;state:proposal | 같이 살래? 조건 협상 아니라 진짜 질문이야. 대답은 천천히 해. |
| MM-KO-D0341 | ENGINEER | partner;state:proposal | 반지를 만들려고 했는데 설계가 너무 복잡해져서 그냥 샀어요. 결혼하고 싶어요. |
| MM-KO-D0342 | SCHOLAR | partner;state:proposal | 같이 늙는다는 말이 요즘 아주 구체적인 미래처럼 느껴져. 너도 그랬으면 좋겠다. |
| MM-KO-D0343 | HEIR | partner;state:proposal | 큰 집도 좋지만 네가 들어오는 소리가 제일 좋더라. 같이 살래? |
| MM-KO-D0344 | FOUNDER | partner;state:proposal | 나 말 잘 못하잖아. 그래서 그냥 말할게. 우리 결혼할래? |
| MM-KO-D0345 | ELEGANT | partner;state:proposal | 평생 당신과 경쟁하고 싶습니다. 집에 돌아갈 때는 같은 방향이었으면 좋겠고요. |
| MM-KO-D0346 | FRUGAL | partner;state:proposal | 우리 밥 같이 먹은 게 벌써 꽤 오래됐지. 앞으로도 계속 그랬으면 좋겠어. |
| MM-KO-D0347 | MATH | partner;state:proposal | 확실한 미래는 없겠지만 그 불확실성을 너랑 같이 감당하고 싶어. |
| MM-KO-D0348 | BUTLER | staff;state:wedding | 예식 준비를 마쳤습니다. 신랑·신부 또는 두 배우자의 호칭은 두 분이 정하신 대로 사용하겠습니다. |
| MM-KO-D0349 | CFO | staff;state:wedding | 결혼식 비용은 개인 비용으로 분류했습니다. 기업 합병은 아닙니다. |
| MM-KO-D0350 | LEGAL | staff;state:wedding | 혼인 관련 재산 약정은 두 분의 동의와 해당 세계의 제도에 따라 별도로 검토합니다. |
| MM-KO-D0351 | FRIEND | close;state:wedding | 축하해. 오늘만큼은 시장 시간 진행 버튼 누르지 말자. |

---

### 2.30 부부 일상·육아·기념일

`trigger: family.daily` · 12개

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D0352 | CAPITAL | spouse | 자기야, 이번 주 저녁 약속을 왜 비서실 통해서 잡아야 돼? |
| MM-KO-D0353 | ENGINEER | spouse | 세탁기 고쳤어요. 이제 양말 분류도 해요. 근데 양말을 어디에 넣는지는 아직 설명서 봐야 해요. |
| MM-KO-D0354 | SCHOLAR | spouse | 오늘 식사 시간에는 논문도 주가도 보지 말자. 나부터 지킬게. |
| MM-KO-D0355 | HEIR | spouse | 기념일 선물 뭐 갖고 싶어? 아니, 현금 말고 진짜 좋아하는 거. |
| MM-KO-D0356 | FOUNDER | spouse | 애들이 오늘 내 가게보다 네 가게가 좋대. 우리 집에 자유로운 소비자들이 너무 많아. |
| MM-KO-D0357 | ELEGANT | spouse | 당신과 사는 것이 가장 흥미로운 장기 프로젝트입니다. 수익률 보고는 하지 않겠습니다. |
| MM-KO-D0358 | FRUGAL | spouse | 세상에서 제일 비싼 냉장고 사놓고 왜 맨날 배달 시켜? |
| MM-KO-D0359 | MATH | spouse | 우리 집 일정표는 최적화 문제입니다. 해는 가족 모두가 늦잠을 포기하지 않는 것입니다. |
| MM-KO-D0360 | NEXTGEN | parent;state:adult | 우리 가족은 밥 먹으면서 사업계획서 검토 안 하면 대화가 안 돼요? |
| MM-KO-D0361 | SECRETARY | staff;state:anniversary | 오늘은 기념일입니다. 작년처럼 이사회 일정을 겹치게 하지 않았습니다. |
| MM-KO-D0362 | BUTLER | staff;state:anniversary | 저녁 준비를 마쳤습니다. 두 분이 처음 만난 날 좋아하셨던 메뉴입니다. |
| MM-KO-D0363 | CFO | staff;state:family_budget | 가족 지출 보고서입니다. 가족애는 금액으로 평가하지 않았습니다. |

---

### 2.31 이별·화해·전 연인

`trigger: romance.change` · 12개

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D0364 | CAPITAL | partner;state:reconcile | 네가 속상한 이유를 이제 알 것 같아. 변명부터 하지 않을게. |
| MM-KO-D0365 | ENGINEER | partner;state:reconcile | 해결 방법을 찾으려고만 했어요. 먼저 듣는 게 필요했네요. |
| MM-KO-D0366 | SCHOLAR | partner;state:breakup | 우리의 시간이 실패였다고 생각하지 않아. 다른 선택을 존중할게. |
| MM-KO-D0367 | HEIR | partner;state:breakup | 선물은 돌려주지 않아도 돼. 그때는 정말 주고 싶었던 거니까. |
| MM-KO-D0368 | FOUNDER | partner;state:reconcile | 미안하다. 오늘은 말 끊지 않고 듣는다. 진짜로. |
| MM-KO-D0369 | ELEGANT | ex;state:rank_overtake | 오랜만입니다. 순위표에서 먼저 뵙게 될 줄은 몰랐군요. |
| MM-KO-D0370 | CAPITAL | ex;state:rank_overtake | 잘 지내? 난 네 바로 위에서 잘 지내. 순위 얘기야. |
| MM-KO-D0371 | FRUGAL | ex;state:reunion | 오랜만이네. 네가 좋아하던 가게 아직 있더라. 그냥 알려 주고 싶었어. |
| MM-KO-D0372 | MATH | ex;state:reunion | 우리가 헤어진 이유는 없어지지 않았지만 그때의 우리도 그대로는 아니겠죠. |
| MM-KO-D0373 | LUXURY | ex;state:reunion | 예전보다 옷을 잘 입네. 내가 없어도 잘 지냈나 봐. |
| MM-KO-D0374 | FRIEND | close;state:breakup | 오늘은 결론 안 내도 돼. 필요하면 같이 있어 줄게. |
| MM-KO-D0375 | SECRETARY | staff;state:breakup | 공유 일정을 정리하겠습니다. 상대방의 접근 권한 변경은 해당 동의와 규정에 맞춰 처리합니다. |

---

### 2.32 성인 자녀·교육·가업 거부

`trigger: family.nextgen` · 12개

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D0376 | NEXTGEN | parent;state:career_choice | 저 경영학과 말고 철학과 가려고요. 대학을 인수해 달라는 말은 아니고요. |
| MM-KO-D0377 | NEXTGEN | parent;state:career_choice | 가업을 이어받는 게 제 꿈은 아니에요. 부모님 꿈인 건 알아요. |
| MM-KO-D0378 | NEXTGEN | parent;state:career_choice | 제가 연구하고 싶은 게 생겼어요. 수익 모델은 아직 모르겠어요. 그래서 연구잖아요. |
| MM-KO-D0379 | NEXTGEN | parent;state:funding_request | 용돈 5만 원만 주세요. 전략적 투자 유치라는 표현을 쓰면 결재가 빠를까요? |
| MM-KO-D0380 | NEXTGEN | parent;state:startup | 이번엔 집안 이름 안 걸고 시작해 보려고요. 안 되면 안 되는 이유부터 알고 싶어요. |
| MM-KO-D0381 | NEXTGEN | parent;state:success | 제 회사 첫 흑자예요! 가족 단톡에 올리는 건 괜찮죠? 기사에는 제발 내지 마세요. |
| MM-KO-D0382 | NEXTGEN | parent;state:failure | 망했어요. 돈보다 제가 잘못한 판단이 뭔지 같이 보고 싶어요. |
| MM-KO-D0383 | SCHOLAR | colleague;state:career_choice | 학생의 적성과 가족기업의 인력 수요는 별도로 평가해야 합니다. |
| MM-KO-D0384 | SCOUT | staff;state:career_choice | 후계자 후보로 평가할 수는 있습니다. 원하지 않는 직무를 확정할 수는 없습니다. |
| MM-KO-D0385 | CAPITAL | spouse;state:career_choice | 우리 애가 자기 길을 고른다는데 왜 그래. 네가 제일 좋아하는 게 창업이잖아. |
| MM-KO-D0386 | BUTLER | staff;state:family_visit | 자녀분 방을 그대로 두었습니다. 돌아오실 때 언제든 쓸 수 있도록요. |
| MM-KO-D0387 | FRIEND | close;state:career_choice | 너 닮아서 하고 싶은 거 하는 거 아니냐? 어디서 많이 본 성격인데. |

---

### 2.33 상속·후계·가문 경영

`trigger: family.succession` · 12개

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D0388 | LEGAL | staff | 후계자 지정과 실제 지분 이전은 다른 절차입니다. 문서를 나눠 준비하겠습니다. |
| MM-KO-D0389 | CFO | staff | 가족 자산과 그룹 자산을 분리해서 보고하겠습니다. 가족회의 결의가 이사회 결의를 대체하지 않습니다. |
| MM-KO-D0390 | NEXTGEN | parent;state:succession_offer | 받을지 말지 생각해 볼게요. 책임까지 같이 오는 거잖아요. |
| MM-KO-D0391 | NEXTGEN | parent;state:succession_declined | 회사를 싫어해서가 아니라 제가 운영할 사람이 아니라고 생각해서 거절하는 거예요. |
| MM-KO-D0392 | CAPITAL | spouse | 유산보다 어떤 결정을 내려도 돌아올 집이 있다는 걸 남겨 주자. |
| MM-KO-D0393 | SCHOLAR | close | 교육의 목적은 같은 답을 쓰는 후계자를 만드는 것이 아닙니다. |
| MM-KO-D0394 | SECRETARY | staff | 권한 위임 계획을 작성했습니다. 은퇴하신 뒤에도 모든 결재를 받으시면 은퇴가 아닙니다. |
| MM-KO-D0395 | BUTLER | staff | 가족 앨범을 정리했습니다. 오래된 사진 속에는 아직 이 집이 없군요. |
| MM-KO-D0396 | TURNAROUND | colleague | 후계자가 바뀌어도 고객은 그대로 서비스를 기대합니다. 그 부분부터 준비합시다. |
| MM-KO-D0397 | VALUE | any | 창업자의 명성과 다음 경영진의 능력은 별도로 평가하겠습니다. |
| MM-KO-D0398 | RISK | any | 가문의 지속성은 한 사람의 수명에만 의존하지 않아야 합니다. |
| MM-KO-D0399 | FRIEND | close | 네가 없을 때도 네가 좋아하던 게 계속 남는다면 꽤 잘 만든 거 아니야? |

---

### 2.34 대학 설립·교수 영입

`trigger: academy.operation` · 12개

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D0400 | SCHOLAR | colleague;state:founding | 총장님, 대학의 목표부터 정하시죠. 기업가치 순위표는 잠시 옆에 두고요. |
| MM-KO-D0401 | ENGINEER | colleague;state:budget | 연구실 전력 용량이 부족합니다. 발전소까지는 아직 안 지어도 될 것 같아요. |
| MM-KO-D0402 | MATH | colleague;state:curriculum | 시험이 너무 쉬웠습니다. 문제를 바꿨습니다. 교수님들과 재검토 중입니다. |
| MM-KO-D0403 | CFO | staff;state:budget | 등록금 수입과 장학금 지출을 나눴습니다. 학생은 판매 단위가 아닙니다. |
| MM-KO-D0404 | HEIR | close;state:donation | 도서관 기부하고 싶어. 이름은 학생들이 편하게 부르는 걸로 해. |
| MM-KO-D0405 | SECRETARY | staff;state:founding | 설립 절차를 정리했습니다. 개교식부터 예약하시려는 것은 잠시 보류했습니다. |
| MM-KO-D0406 | SCOUT | staff;state:recruitment | 최고 수준 후보들이 있습니다. 연구 자유와 처우가 각각 다릅니다. |
| MM-KO-D0407 | SCHOLAR | colleague;state:ranking | 대학 순위가 바뀌었습니다. 순위와 교육의 질을 같은 지표로 취급하지는 맙시다. |
| MM-KO-D0408 | ARTIST | colleague;state:curriculum | 예술대학도 넣어 주세요. 사람은 손익계산서만 보고 살지 않습니다. |
| MM-KO-D0409 | STUDENT | state:admitted | 합격했어요! 근데 강의실 찾다가 도서관에서 두 시간 보냈어요. |
| MM-KO-D0410 | LEGAL | staff;state:founding | 학교 운영 주체와 개인 자산의 법적 관계는 세계 설정에 맞춰 검토하겠습니다. |
| MM-KO-D0411 | FOUNDER | colleague;state:curriculum | 학생들이 사업 발표만 하지 말고 진짜 고객한테 물어봤으면 좋겠어. |

---

### 2.35 장학금·제자·독립 창업

`trigger: academy.mentorship` · 12개

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D0412 | STUDENT | mentor;state:scholarship | 장학금 받았습니다. 이번 학기에는 일하는 시간을 조금 줄이고 공부할 수 있을 것 같아요. |
| MM-KO-D0413 | STUDENT | mentor;state:progress | 선생님, 저 이제 처음 논문을 읽었어요. 모르는 단어가 절반인데 그래도 읽었어요. |
| MM-KO-D0414 | STUDENT | mentor;state:graduation | 졸업했어요. 예전에 해 주신 말 중에 질문을 부끄러워하지 말라는 게 제일 기억나요. |
| MM-KO-D0415 | ENGINEER | mentor;state:startup | 선생님, 이번에는 제가 직접 회사를 만들어 보고 싶어요. 연구를 제품으로 가져가려고요. |
| MM-KO-D0416 | ENGINEER | mentor;state:competition | 선생님이 기존 산업을 혁신하라고 하셨잖아요. 저도 이렇게 직접 경쟁하게 될 줄은 몰랐어요. |
| MM-KO-D0417 | ENGINEER | mentor;state:competition | 저 성공했어요! 근데 그 기존 산업이 선생님 회사였어요. 같이 기뻐해 주실 수 있을까요? |
| MM-KO-D0418 | SCHOLAR | mentor;state:progress | 이제 저보다 이 분야를 더 잘 아는군요. 좋은 질문을 하나 가져왔습니다. |
| MM-KO-D0419 | SCOUT | staff;state:discovery | 성적표만 보면 평범한데 연구 질문이 아주 좋습니다. 한번 만나 보시죠. |
| MM-KO-D0420 | NEXTGEN | parent;state:scholarship | 우리 재단 출신이래요? 그러면 저도 지원받을 수 있냐고요? 아니요, 농담이에요. |
| MM-KO-D0421 | CFO | staff;state:scholarship | 장학금을 집행했습니다. 지분을 취득한 것은 아니며 수혜자의 미래 소득은 우리 자산이 아닙니다. |
| MM-KO-D0422 | FRIEND | close;state:competition | 네가 잘 키운 거지. 문제는 너무 잘 키웠다는 거고. |
| MM-KO-D0423 | ARTIST | mentor;state:graduation | 예전에 제 첫 작품을 봐 주셨죠. 이번 전시회에 꼭 오셨으면 좋겠어요. |

---

### 2.36 연구 성공·실패·학술상

`trigger: academy.research` · 12개

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D0424 | ENGINEER | colleague;state:success | 재현 실험까지 끝났어요! 이제 기뻐해도 되는 단계예요! |
| MM-KO-D0425 | ENGINEER | colleague;state:failure | 틀렸습니다. 다음 실험에서는 그 가정을 뺄 수 있어요. 연구 노트는 꼭 남겨 주세요. |
| MM-KO-D0426 | MATH | colleague;state:success | 증명이 완료됐습니다. 중간에 틀린 종이가 책상 한쪽에 한 산 있습니다. |
| MM-KO-D0427 | MATH | colleague;state:failure | 불가능하다는 사실을 알아냈습니다. 예산도 상당 부분 불가능해졌고요. |
| MM-KO-D0428 | SCHOLAR | colleague;state:award | 감사합니다. 공동 연구자들과 학생들의 이름도 같이 발표해 주십시오. |
| MM-KO-D0429 | ENGINEER | colleague;state:award | 상 받았어요! 이제 연구실 전자레인지 바꿔도 되나요? |
| MM-KO-D0430 | CFO | staff;state:award | 상금 수령 주체를 확인 중입니다. 법인 매출로 자동 입력하지 않겠습니다. |
| MM-KO-D0431 | SECRETARY | staff;state:award | 축하 메시지가 많습니다. 수상자 본인의 실험 일정도 존중해야 해서 일정을 분리했습니다. |
| MM-KO-D0432 | ELEGANT | rival;state:award | 인류에게 훌륭한 소식입니다. 경쟁 연구기관 총장들에게는 잠 못 이루는 소식이겠지만요. |
| MM-KO-D0433 | VALUE | any;state:success | 의미 있는 연구입니다. 다만 모든 의미가 바로 매출로 나타나지는 않습니다. |
| MM-KO-D0434 | ARTIST | close;state:award | 오늘은 논문 말고 사진 찍자. 기념하는 것도 필요해. |
| MM-KO-D0435 | STUDENT | mentor;state:award | 제가 예전에 질문했던 거 기억하세요? 이번 연구가 그 질문에서 시작됐어요. |

---

### 2.37 사회 환원·재단·공익 프로젝트

`trigger: legacy.philanthropy` · 12개

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D0436 | SCHOLAR | colleague | 기부 규모만큼 지원이 실제로 어떤 결과를 냈는지 기록합시다. |
| MM-KO-D0437 | ENGINEER | mentor;state:former_beneficiary | 저도 예전에 지원받았는데 이제 제가 지원하는 쪽이 됐어요. 기분이 좀 이상하고 좋네요. |
| MM-KO-D0438 | HEIR | close | 아이들 밥 먹는 데 쓰고 싶어. 이름 붙이는 건 나중에 생각하자. |
| MM-KO-D0439 | FRUGAL | close | 이번만큼은 영수증 봐도 잔소리 안 할게. 대신 필요한 곳에 제대로 갔는지 보자. |
| MM-KO-D0440 | CFO | staff | 재단 계좌와 개인 계좌를 분리했습니다. 기부금을 다시 개인 돈처럼 쓸 수는 없습니다. |
| MM-KO-D0441 | LEGAL | staff | 지원 기준과 독립적인 심사 절차를 마련하겠습니다. |
| MM-KO-D0442 | MATH | colleague | 수혜 학생 수와 실제 교육 성과는 서로 다른 변수입니다. |
| MM-KO-D0443 | FOUNDER | colleague | 지역 점주들하고 같이 해 보자. 비용은 약속한 주체가 부담하고. |
| MM-KO-D0444 | SCOUT | staff | 유망한 학생을 찾았지만 지원은 잠재력 순위 하나로 결정할 필요는 없습니다. |
| MM-KO-D0445 | ARTIST | colleague | 오래된 극장을 복원하면 동네 사람들도 같이 쓸 수 있었으면 좋겠습니다. |
| MM-KO-D0446 | REPORTER | any | 재단의 지원 계획이 공개됐습니다. 이후 성과를 독립적으로 확인하겠습니다. |
| MM-KO-D0447 | FRIEND | close | 네가 옛날에 이런 거 하고 싶다고 했잖아. 실제로 하네. |

---

### 2.38 권력·정책·감독기관

`trigger: power.policy` · 12개

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D0448 | REGULATOR | any | 귀사의 규모는 검토 대상의 한 요소입니다. 규모만으로 위반을 확정하지는 않습니다. |
| MM-KO-D0449 | REGULATOR | any | 오늘의 회의에서는 개인적인 친분이 아니라 공개된 기준을 적용합니다. |
| MM-KO-D0450 | LEGAL | staff | 조사 개시와 위반 확정은 다른 상태입니다. 보도자료도 그 차이를 지켜야 합니다. |
| MM-KO-D0451 | CFO | staff | 정책 변경에 따른 비용을 다시 추산했습니다. 희망하는 결과는 별도 열에 넣지 않았습니다. |
| MM-KO-D0452 | SECRETARY | staff | 공식 면담을 요청했습니다. 상대 기관의 일정까지 회장님 권한으로 변경할 수는 없습니다. |
| MM-KO-D0453 | MACRO | any | 산업 지원책과 경쟁정책이 동시에 작동할 수 있습니다. 어느 하나만 읽으면 헷갈리죠. |
| MM-KO-D0454 | SCHOLAR | colleague | 기업의 성공과 사회의 후생은 같은 방향으로 갈 때도 있고 그렇지 않을 때도 있습니다. |
| MM-KO-D0455 | CAPITAL | rival | 권력 순위에서 내가 위라고? 그럼 오늘 저녁 계산도 내가 먼저 하지. |
| MM-KO-D0456 | ELEGANT | rival | 영향력은 꽤 흥미로운 지표군요. 당신의 재산 순위와는 다르게 말입니다. |
| MM-KO-D0457 | NEXTGEN | parent;state:public_role | 가족회의에서는 가족 의견을 듣고 공적 회의에서는 근거를 보겠습니다. 두 회의가 같지는 않아요. |
| MM-KO-D0458 | REPORTER | any | 기업과 정부의 발표를 각각 확인했습니다. 양쪽 표현이 동일한 사실을 뜻하는지는 검토 중입니다. |
| MM-KO-D0459 | FRIEND | close | 세계에서 영향력 있는 사람이 됐다는 건 알겠어. 그래서 우리 오늘 몇 시에 만나는데? |

---

### 2.39 언론 인터뷰·평판·공적 비판

`trigger: media.reputation` · 12개

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D0460 | REPORTER | any;state:interview | 매출 성장의 원인을 한 가지로 꼽으신다면 무엇입니까? 자서전 분량의 답은 다음 인터뷰에 부탁드립니다. |
| MM-KO-D0461 | REPORTER | any;state:interview | 공개 자료와 대표님의 설명 사이에 차이가 있습니다. 추가 자료를 확인할 수 있을까요? |
| MM-KO-D0462 | LEGAL | staff;state:criticism | 비판과 명백한 허위 사실을 구분하겠습니다. 불편한 내용이라는 이유만으로 허위는 아닙니다. |
| MM-KO-D0463 | SECRETARY | staff;state:interview | 예상 질문을 정리했습니다. 모든 질문에 신규 사업 발표로 답하실 필요는 없습니다. |
| MM-KO-D0464 | SCHOLAR | colleague;state:criticism | 연구 대상에 우리 후원기관도 포함됩니다. 결과는 데이터에 따라 발표하겠습니다. |
| MM-KO-D0465 | ENGINEER | colleague;state:interview | 기자가 기술 설명을 한 문장으로 해 달래요. 일단 그림 하나 가져왔어요. |
| MM-KO-D0466 | FOUNDER | colleague;state:criticism | 손님 불만은 먼저 들어 봐. 광고 문구로 설득할 일은 아니야. |
| MM-KO-D0467 | VALUE | any;state:criticism | 기업의 대응 방식도 투자 판단에 포함할 필요가 있겠군요. |
| MM-KO-D0468 | CAPITAL | close;state:interview | 인터뷰 잘했더라. 마지막 질문에 우리 저녁 약속까지 발표할 필요는 없었지만. |
| MM-KO-D0469 | LUXURY | colleague;state:interview | 사진은 좋았어요. 그런데 제품 사진에 제품이 안 보였어요. |
| MM-KO-D0470 | FRIEND | close;state:criticism | 인터넷에서 너 얘기하더라. 내가 아는 너는 지금 잠을 좀 자야 할 것 같아. |
| MM-KO-D0471 | REGULATOR | any;state:criticism | 사실관계가 확인되면 절차에 따라 결과를 공개하겠습니다. |

---

### 2.40 장기 플레이·은퇴·기억

`trigger: legacy.reflection` · 12개

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D0472 | SECRETARY | staff;state:anniversary | 창립 기념일입니다. 첫 사무실 사진을 찾아 두었습니다. 현재 본사 회의실보다 작군요. |
| MM-KO-D0473 | BUTLER | staff;state:anniversary | 오래된 물건을 버리지 않으신 이유를 이제 알 것 같습니다. 하나하나 이야기가 있군요. |
| MM-KO-D0474 | CAPITAL | close;state:retire | 이제 네가 하고 싶은 일만 해도 되잖아. 그런데 또 회사를 만들 것 같아서 걱정이네. |
| MM-KO-D0475 | ENGINEER | mentor;state:memory_verified | 옛날에 제 연구 장비 하나 사 주셨죠. 이번엔 제가 다음 세대에게 그 장비를 사 줬어요. |
| MM-KO-D0476 | SCHOLAR | close;state:retire | 직함이 사라져도 쌓아온 경험은 사라지지 않습니다. |
| MM-KO-D0477 | HEIR | close;state:memory_verified | 우리 처음 만났을 때 어디서 밥 먹었는지 기억나? 거기 아직 있더라. |
| MM-KO-D0478 | FOUNDER | close;state:retire | 이제 손님으로 와. 주문하면 내가 직접 가져다줄게. |
| MM-KO-D0479 | ELEGANT | rival;state:memory_verified | 오랜 경쟁이었습니다. 당신 덕분에 제 실력도 꽤 좋아졌군요. |
| MM-KO-D0480 | FRUGAL | close;state:retire | 드디어 쉬어? 가방은 작게 싸. 이번 여행에는 서류 안 가져가도 되잖아. |
| MM-KO-D0481 | MATH | close;state:anniversary | 시간이 많이 지났네요. 그래도 우리가 처음 풀던 문제는 아직 꽤 좋은 문제입니다. |
| MM-KO-D0482 | NEXTGEN | parent;state:retire | 이제 제가 알아서 할게요. 그래도 가끔 조언은 부탁드려도 되죠? |
| MM-KO-D0483 | FRIEND | close;state:memory_verified | 그때 네가 하고 싶은 거 많다고 했잖아. 생각보다 진짜 많이 했네. |

---

### 2.41 게임 세계의 생활 개그

`trigger: life.small_talk` · 12개

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D0484 | SECRETARY | staff | 회장님께서 심심하다고 하신 뒤 신규 프로젝트 요청이 늘어나는 경향을 확인했습니다. |
| MM-KO-D0485 | BUTLER | staff | 책상 위에 놓인 사업계획서는 정리했습니다. 새로 생긴 것은 아직 정리하지 못했습니다. |
| MM-KO-D0486 | CFO | staff | 비용 항목에 기타가 너무 많습니다. 기타도 이제 부서가 필요합니다. |
| MM-KO-D0487 | ENGINEER | close | 저 배고픈데요. 연구비하고는 관계없어요. 이번에는 진짜요. |
| MM-KO-D0488 | MATH | close | 오늘 계획을 다 지키려면 하루가 31시간이어야 합니다. 새로운 물리학은 아직 준비되지 않았습니다. |
| MM-KO-D0489 | HEIR | close | 용돈 얘기하다가 자꾸 투자 얘기하네. 우리 그냥 아이스크림 먹자. |
| MM-KO-D0490 | FOUNDER | close | 나는 매장 열고 너는 회사 열고 얘는 노트북 열고. 우리 모임 뭐냐? |
| MM-KO-D0491 | SCHOLAR | close | 취미의 정의에 사업계획서 작성이 들어가는지는 토론이 필요합니다. |
| MM-KO-D0492 | FRUGAL | close | 가격표 안 보고 사는 게 부자의 특권이라고? 나는 가격표 보고도 안 사는 게 특권이라고 생각해. |
| MM-KO-D0493 | ELEGANT | close | 당신은 정말 흥미로운 분입니다. 조용한 주말이란 말을 창업으로 해석하시다니. |
| MM-KO-D0494 | LUXURY | close | 취향이 발전한 건 좋은데 옷장 공간도 같이 발전할 수는 없어. |
| MM-KO-D0495 | FRIEND | close | 너 지금 쉬는 거야, 아니면 쉬는 방법을 사업으로 만들고 있는 거야? |

---

### 2.42 개인 비서실 인사·측근 갈등

`trigger: office.staff_change` · 12개

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D0496 | SECRETARY | staff;state:hire | 비서실에 오신 것을 환영합니다. 회장님 말씀 중에서 실제 명령과 감탄사를 구분하는 교육부터 시작하겠습니다. |
| MM-KO-D0497 | BUTLER | staff;state:hire | 새 직원을 안내하겠습니다. 저택 안내도가 필요한 건 신입뿐만은 아닙니다. |
| MM-KO-D0498 | CFO | staff;state:raise_request | 급여 협상 요청이 들어왔습니다. 충성심은 무료 복지가 아닙니다. |
| MM-KO-D0499 | SECRETARY | staff;state:overwork | 업무 처리가 늦어진 원인은 인력 부족입니다. 보고서 제목을 더 크게 한다고 해결되지는 않습니다. |
| MM-KO-D0500 | SCOUT | staff;state:poach | 경쟁사에서 우리 핵심 직원에게 제안했습니다. 조건을 듣고 대응하겠습니다. |
| MM-KO-D0501 | CAPITAL | rival;state:poach | 너희 비서 능력 좋더라. 제안을 하긴 했어. 결정은 그 사람 몫이지만. |
| MM-KO-D0502 | LEGAL | staff;state:dispute | 직원 간 의견 충돌은 당사자별로 확인하겠습니다. 누가 회장님과 더 친한지는 조사 기준이 아닙니다. |
| MM-KO-D0503 | SECRETARY | staff;state:dispute | 두 담당자 모두 자기 부서가 우선이라고 합니다. 우선순위를 지정해 주십시오. 제가 왕위 계승까지 결정할 수는 없습니다. |
| MM-KO-D0504 | SECURITY | staff;state:overwork | 이동 일정이 연속으로 배정됐습니다. 교대 인력을 확보해야 합니다. |
| MM-KO-D0505 | FRUGAL | staff;state:raise_request | 돈을 아끼는 것과 필요한 비용을 안 쓰는 것은 다릅니다. 이번에는 급여를 검토하시죠. |
| MM-KO-D0506 | BUTLER | former_staff;state:retire | 오랜 시간 모실 수 있어 영광이었습니다. 이제는 제 아침 식사 시간을 제가 정해 보려고 합니다. |
| MM-KO-D0507 | SECRETARY | staff;state:completed | 업무를 넘겨주실수록 제 권한이 커집니다. 승인 범위도 함께 갱신해 주시면 감사하겠습니다. |

---

## 3. 선택형 사건 원고

아래 사건은 실제 상태가 일치할 때만 노출한다. `조건`은 필수 가드이며 추가 권한 검증을 대체하지 않는다. 장면의 대사는 예시 텍스트가 아니라 원고다. 선택 1~3의 문구와 반응을 그대로 활용할 수 있다. 선택 효과는 강제 수치가 아닌 처리 의도다. 실제 거래가 실패하면 거래 실패 대사를 우선하고 성공을 선언하지 않는다. 대화 종료/나중에 답장하기는 공통 선택지로 별도 제공하되 원고 수에 넣지 않는다.

각 이벤트에 선택지가 존재해도 기본 엔진이 아직 구현되지 않았으면 이벤트 전체를 비활성화한다. 화자에게 사적 정보를 보여주는 경우 접근 권한을 확인한다. 아래의 배우자·연인은 모두 성인이다. 장학생 및 지도 관계에서는 로맨스 연결을 하지 않는다.

---

### MM-KO-E001 — 아침 인사와 경영권

**트리거:** `governance.spouse_bid`  
**조건:** 배우자가 실제 지분 매입을 공개했고 양사 경쟁 관계. 매입 규모 {{pct}} 검증.

> 배우자: 자기야 일어났어?
> 배우자: 네 회사 지분 {{pct}} 샀어.
> 배우자: 아침 뭐 먹을래?

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 너 지금 인수하려는 거야? | CAPITAL: 아침 먹고 얘기할까? 공시는 이미 나갔어. | `open_public_ownership` |
| 2. 왜 그만큼만 샀어? | CAPITAL: 네가 나머지를 팔지는 아직 모르니까. | `open_bid_terms` |
| 3. 사랑해. 근데 방어할 거야. | CAPITAL: 나도 사랑해. 그럼 회사에서 보자. | `rivalry_playful` |

---

### MM-KO-E002 — 스승의 업보

**트리거:** `academy.alumnus_competes`  
**조건:** 성인 졸업생, 실제 후원 또는 지도 이력, 새 기술로 플레이어 기업의 점유율 감소 확인.

> ENGINEER: 선생님! 저 성공했어요!
> ENGINEER: 선생님이 기존 산업을 혁신하라고 하셨잖아요.
> ENGINEER: 근데 그 기존 산업이 선생님 회사였어요.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 내가 널 너무 잘 키웠구나. | ENGINEER: 그렇게 말씀해 주시니까 더 열심히 해야겠네요! | `respect_up` |
| 2. 특허 협력 가능하니? | ENGINEER: 조건이 맞으면요! 저희 팀이랑 같이 검토할게요. | `open_license_offer` |
| 3. 기특하다. 진짜 열받지만. | ENGINEER: 감사합니다. 다음 기술은 발표 전에 공개 자료부터 보내 드릴게요. | `rivalry_playful` |

---

### MM-KO-E003 — 전 연인의 순위표

**트리거:** `league.ex_overtake`  
**조건:** 전 연인이 실제 순자산 순위에서 플레이어를 추월. 연락 가능 관계.

> ELEGANT: 오랜만입니다. 잘 지내셨습니까?
> ELEGANT: 저는 당신 바로 위에서 아주 잘 지내고 있습니다.
> ELEGANT: 순위표 말입니다.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 다음 달에 보자. | ELEGANT: 다음 달에도 같은 대화를 할 수 있기를 바랍니다. | `open_rival_challenge` |
| 2. 축하해. 밥 한번 사. | ELEGANT: 승자의 의무라면 기쁘게. | `offer_meeting` |
| 3. 아직도 그런 걸로 놀리냐? | ELEGANT: 당신이 여전히 반응해 주시니까요. | `rivalry_playful` |

---

### MM-KO-E004 — 철학과에 가고 싶어요

**트리거:** `family.major_choice`  
**조건:** 성인 자녀가 철학 전공 선택 의사를 실제 표명.

> NEXTGEN: 저 철학과 가려고요.
> NEXTGEN: 가업은 아직 생각 없어요.
> NEXTGEN: 그리고 대학은 인수하지 말아 주세요.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 그래. 네가 하고 싶은 걸 해. | NEXTGEN: 감사합니다. 자본주의 비판 수업도 들어 보려고요. | `support_career` |
| 2. 왜 철학이야? | NEXTGEN: 부모님 회사 말고 세상이 어떻게 돌아가는지 궁금해서요. | `discuss_career` |
| 3. 그 대학 좋은 데인지 알아봐 줄까? | NEXTGEN: 조사만요. 주주명부는 열지 마세요. | `open_education_info` |

---

### MM-KO-E005 — 용돈의 피치덱

**트리거:** `family.allowance_request`  
**조건:** 성인 자녀가 소액 생활비 지원 요청. {{amount}} 실제 요청액.

> NEXTGEN: 생활비 {{amount}}만 지원해 주세요.
> NEXTGEN: 전략적 자본 유치라고 부르면 더 빨리 승인되나요?

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 사업계획서 한 장 제출해. | NEXTGEN: 사용처는 식사, 기대 효과는 생존입니다. | `show_allowance_request` |
| 2. 그냥 밥 같이 먹자. | NEXTGEN: 그게 더 좋아요. 근데 메뉴 선택권은 제게 주세요. | `offer_meeting` |
| 3. 다음엔 직접 예산 세워 봐. | NEXTGEN: 알겠습니다. 우리 집 재무 교육은 식사부터 시작이네요. | `discuss_budget` |

---

### MM-KO-E006 — 유능한 비서의 퇴근

**트리거:** `office.overtime`  
**조건:** 비서 업무량이 계약 범위에 근접하고 신규 업무가 접수됨.

> SECRETARY: 금일 업무는 모두 분류했습니다.
> SECRETARY: 회장님께서 새로 지시하신 업무는 내일 업무로 등록하겠습니다.
> SECRETARY: 오늘은 24시간으로 이미 마감되었습니다.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 내일 처리해. | SECRETARY: 감사합니다. 내일의 회장님께도 오늘의 결정을 공유하겠습니다. | `reschedule_task` |
| 2. 긴급한 것만 남겨. | SECRETARY: 우선순위를 다시 정리하겠습니다. | `open_task_priority` |
| 3. 사람 더 고용해야겠네. | SECRETARY: 적절한 결론입니다. 채용 예산부터 검토하겠습니다. | `open_recruitment` |

---

### MM-KO-E007 — 저택의 길 잃은 손님

**트리거:** `estate.guest_lost`  
**조건:** 확장된 저택, 초대된 친한 성인 손님, 길 찾기 사건.

> FRIEND: 너 어디야?
> FRIEND: 나 화장실 찾다가 도서관 왔어.
> BUTLER: 손님을 모시러 가겠습니다.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 거기 책 재미있는 거 많아. | FRIEND: 일단 화장실이 재미있었으면 좋겠어. | `social_banter` |
| 2. 집사님 안내해 주세요. | BUTLER: 바로 모시겠습니다. 다음에는 안내도를 준비하겠습니다. | `assign_staff_task` |
| 3. 내가 갈게. | FRIEND: 그래. 지도 앱 켜고 와. | `offer_meeting` |

---

### MM-KO-E008 — 경매장에서의 부부싸움

**트리거:** `auction.partner_competition`  
**조건:** 배우자와 플레이어가 같은 공개 경매품에 실제 입찰.

> 배우자: 이 작품 괜찮지?
> 경매 진행자: 새로운 입찰이 접수되었습니다.
> SECRETARY: 회장님, 현재 경쟁 입찰자가 배우자분입니다.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 우리 집에 하나면 되잖아. | 배우자: 그건 맞네. 누구 컬렉션인지가 문제지. | `discuss_auction` |
| 2. 한도까지만 입찰한다. | SECRETARY: 설정한 한도 안에서만 주문을 확인하겠습니다. | `open_bid_confirmation` |
| 3. 이번에는 네가 가져. | 배우자: 고마워. 낙찰되면 같이 감상하자. | `withdraw_bid_review` |

---

### MM-KO-E009 — 연구실 전자레인지

**트리거:** `academy.award_appliance`  
**조건:** 연구자가 학술상 수상, 연구실 예산 요청 권한 있음.

> ENGINEER: 상 받았어요!
> ENGINEER: 기자회견도 끝났고요.
> ENGINEER: 이제 연구실 전자레인지 바꿔도 돼요?

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 그게 왜 아직도 고장 나 있어? | ENGINEER: 연구비 신청 양식에서 기타 장비 항목을 못 찾았어요. | `open_facility_request` |
| 2. 최고급으로 하나 알아봐. | ENGINEER: 데우기만 되면 돼요. 회장님 제발. | `open_purchase_review` |
| 3. 수상 축하해. 정말 자랑스럽다. | ENGINEER: 감사합니다. 이 상은 팀원들이랑 같이 받은 거예요. | `respect_up` |

---

### MM-KO-E010 — 내 돈으로 나를 연구하다

**트리거:** `academy.sponsor_critique`  
**조건:** 플레이어 후원 대학이 플레이어 기업을 분석한 연구를 실제 발표, 독립 연구 보장.

> SCHOLAR: 연구 결과가 발표됐습니다.
> SCHOLAR: 거대 기업의 시장 지배력에 관한 연구입니다.
> SCHOLAR: 분석 대상에 회장님 기업집단이 포함되어 있습니다.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 논문부터 보내 줘. | SCHOLAR: 감사드립니다. 반론은 데이터와 함께 받겠습니다. | `open_research_report` |
| 2. 공개 토론회를 열자. | SCHOLAR: 좋습니다. 독립 진행자를 요청하겠습니다. | `offer_public_debate` |
| 3. 우리 대학 제대로 일하네. | SCHOLAR: 후원기관에 그렇게 말해 주시는 분은 드뭅니다. | `respect_up` |

---

### MM-KO-E011 — 첫 고객의 이름

**트리거:** `business.first_customer`  
**조건:** 플레이어 기업 첫 유료 고객 확인.

> FOUNDER: 첫 손님 들어왔다!
> CFO: 매출이 발생했습니다.
> FOUNDER: 오늘 간식 사자!

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 첫 고객한테 감사 인사 하자. | FOUNDER: 좋아. 상품 사라는 말은 빼고! | `open_customer_followup` |
| 2. 간식은 예산 안에서. | CFO: 드디어 회의에서 듣고 싶었던 문장입니다. | `celebrate_small` |
| 3. 이제 두 번째 고객을 찾자. | FOUNDER: 알겠어! 근데 기쁨은 5분만 누리자. | `open_growth_plan` |

---

### MM-KO-E012 — 개발자와 마케팅의 전쟁

**트리거:** `product.launch_delay`  
**조건:** 제품 개발 지연과 사전 공지된 출시 일정이 충돌.

> ENGINEER: 테스트가 더 필요합니다.
> FOUNDER: 포스터를 이미 붙였는데?
> SECRETARY: 두 분의 날짜가 서로 다른 우주에 존재하고 있습니다.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 출시 연기하고 공지해. | FOUNDER: 알겠습니다. 손님한테 사과부터 할게요. | `open_delay_decision` |
| 2. 기능 범위를 줄일 수 있나? | ENGINEER: 핵심 기능과 선택 기능을 구분해 보겠습니다. | `open_scope_review` |
| 3. 일정과 위험을 같이 보고해. | SECRETARY: 한 장으로 정리하겠습니다. 이견도 포함해서요. | `request_joint_report` |

---

### MM-KO-E013 — 회장님의 회사가 아닙니다

**트리거:** `governance.control_lost`  
**조건:** 경영권·직책 상실이 실제 확정.

> SECRETARY: 이전 회사 임원회의에서 참석 권한이 종료됐습니다.
> LEGAL: 지분 매각 및 경영권 이전 절차가 완료됐습니다.
> SECRETARY: 오늘 오후에는 빈 시간이 생기셨습니다.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 공개 실적은 계속 보고 싶어. | SECRETARY: 공개 자료 기반 관심 기업으로 등록하겠습니다. | `watch_former_company` |
| 2. 새 사업을 알아보자. | SECRETARY: 신규 검토 목록을 준비하겠습니다. 오늘은 퇴임 기념 식사도 있습니다. | `open_business_research` |
| 3. 오늘은 그냥 쉬자. | SECRETARY: 아주 좋은 일정입니다. 수정하지 않겠습니다. | `schedule_rest` |

---

### MM-KO-E014 — 상장 첫날의 전화

**트리거:** `business.ipo_day`  
**조건:** 플레이어 회사 신규 상장 완료.

> CFO: 첫 거래가 시작됐습니다.
> FRIEND: 축하한다! 이제 네 회사 이름 검색하면 나오는 거지?
> CFO: 네. 그리고 실적 공시도 검색됩니다.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 다들 고생했다. | CFO: 임직원 공헌을 기록하겠습니다. | `celebrate_team` |
| 2. 주가 차트부터 보자. | CFO: 차트는 여기입니다. 하루 성과로 경영을 판단하지는 마십시오. | `open_stock_chart` |
| 3. 이제 배당 계획을 보자. | CFO: 조달금 사용 계획과 재무 상태를 먼저 검토하겠습니다. | `open_dividend_review` |

---

### MM-KO-E015 — 인수 협상과 점심 메뉴

**트리거:** `business.acquisition_lunch`  
**조건:** 양측 동의된 인수 협상 중.

> ELEGANT: 제안서를 검토했습니다.
> ELEGANT: 제시 가격에는 동의하지 않습니다.
> ELEGANT: 그런데 이 식당에는 동의합니다.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 가격 근거를 다시 맞춰 보자. | ELEGANT: 좋습니다. 현금과 사업가치를 나눠서 보죠. | `open_negotiation` |
| 2. 오늘은 밥만 먹자. | ELEGANT: 훌륭합니다. 기업을 사지 않아도 디저트는 살 수 있죠. | `pause_negotiation` |
| 3. 다른 조건은 가능해? | ELEGANT: 거래 구조는 열어 두겠습니다. 실사는 유지하죠. | `open_term_review` |

---

### MM-KO-E016 — 주가가 아니라 월급날

**트리거:** `business.payroll_risk`  
**조건:** 실제 지급 가능 현금이 임박한 급여보다 부족.

> CFO: 급여일이 다가옵니다.
> CFO: 현재 법인 현금으로는 예정 지급액이 부족합니다.
> TURNAROUND: 지금은 성장이 아니라 지급 계획부터 세워야 합니다.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 현금흐름과 조달안을 확인해. | CFO: 지급 기한과 부족액을 정리하겠습니다. | `open_liquidity_plan` |
| 2. 비핵심 지출부터 줄이자. | TURNAROUND: 중단 가능한 비용과 계약상 의무를 구분하겠습니다. | `open_cost_review` |
| 3. 회생 전문가 의견을 더 듣자. | TURNAROUND: 좋습니다. 남은 선택지를 좁히기 전에 확인하시죠. | `offer_expert_meeting` |

---

### MM-KO-E017 — 기술이 너무 앞서갔다

**트리거:** `technology.prototype_gap`  
**조건:** 실험실 기술 성능이 입증됐으나 양산 실패 또는 지연 확인.

> ENGINEER: 기술 자체는 작동합니다.
> CFO: 그래서 이번 달에 몇 개 판매할 수 있습니까?
> ENGINEER: 지금은 실험실에서 한 개 만들 수 있습니다.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 양산 비용부터 계산하자. | ENGINEER: 공정별 필요한 장비를 정리하겠습니다. | `open_production_review` |
| 2. 협력 제조사를 찾자. | SCOUT: 제조 파트너 후보를 조사하겠습니다. | `open_supplier_search` |
| 3. 기술 검증을 더 하자. | ENGINEER: 좋습니다. 아직 과장된 발표는 하지 않겠습니다. | `open_research_plan` |

---

### MM-KO-E018 — 부동산 건물주의 첫 공실

**트리거:** `property.vacancy_notice`  
**조건:** 플레이어 임대 건물 공실 실제 발생.

> CFO: 임차인이 퇴거했습니다.
> BUTLER: 건물 자체는 매우 아름답습니다.
> CFO: 아름다움이 이번 달 대출 이자를 대신 납부하지는 않습니다.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 적정 임대료 조사해. | CFO: 인근 계약 사례와 비용을 비교하겠습니다. | `open_rent_review` |
| 2. 시설을 개선할까? | BUTLER: 필요한 수선과 사치성 개선을 분리해 보겠습니다. | `open_renovation_review` |
| 3. 다음 임차인을 알아봐. | SECRETARY: 중개 담당자에게 조사 업무를 배정하겠습니다. | `open_tenant_search` |

---

### MM-KO-E019 — 피치덱이 너무 예쁨

**트리거:** `venture.pretty_pitch`  
**조건:** 실제 투자 제안 존재, 실사 미완료.

> HEIR: 이 스타트업 로고 진짜 예쁘다.
> VALUE: 재무 자료는 보셨습니까?
> HEIR: 로고 옆에 있는 숫자 말하는 거야?

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 실사부터 해 보자. | VALUE: 아주 좋습니다. 아름다운 로고는 실사 후에도 그대로 있을 겁니다. | `open_due_diligence` |
| 2. 조건을 비교하자. | CFO: 기업가치와 투자금, 희석 조건을 정리하겠습니다. | `open_venture_terms` |
| 3. 소액 검토만 해. | HEIR: 알겠어. 그림만 보고 건물째 사지는 말자. | `open_investment_review` |

---

### MM-KO-E020 — 스타트업 청산 통지

**트리거:** `venture.failed`  
**조건:** 투자한 스타트업 폐업 확정 및 회수액 확인.

> CFO: 투자한 기업의 청산 절차 결과가 도착했습니다.
> GROWTH: 성장 가능성은 있었지만 자금이 먼저 끝났군요.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 손실 원인을 복기하자. | GROWTH: 제품, 시장, 자금조달을 나눠 살펴보겠습니다. | `open_investment_review` |
| 2. 창업자에게 안부만 전해. | SECRETARY: 금전 제안 없이 안부를 전달할 수 있도록 확인하겠습니다. | `offer_support_message` |
| 3. 포트폴리오 위험을 다시 보자. | RISK: 남은 투자에 미치는 영향을 확인하겠습니다. | `open_risk_report` |

---

### MM-KO-E021 — 연구원 채용과 발전소

**트리거:** `talent.engineer_interview`  
**조건:** 공학 인재 면접, 연구 인프라 요구 확인.

> ENGINEER: 급여 조건은 괜찮습니다.
> ENGINEER: 장비 요구 목록을 보셨나요?
> CFO: 첫 페이지는 봤습니다. 첫 페이지가 30억 원이더군요.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 필수 장비부터 알려 줘. | ENGINEER: 네! 장비 목록을 우선순위별로 줄이겠습니다. | `open_research_budget` |
| 2. 공동 연구시설은 어때? | ENGINEER: 사용 가능 시간과 보안 조건이 맞으면 좋습니다. | `open_facility_review` |
| 3. 이번 채용은 보류하자. | ENGINEER: 이해합니다. 나중에 연구 여건이 바뀌면 연락 주세요. | `defer_offer` |

---

### MM-KO-E022 — 희귀 인재는 희귀 동물이 아님

**트리거:** `talent.scout_discovery`  
**조건:** 스카우터가 실제 높은 잠재력 후보 발견, 본인 의사 미확인.

> SCOUT: 잠재력이 높은 인재를 발견했습니다.
> SCOUT: 아직 면담은 수락하지 않았습니다.
> SECRETARY: 도감에 등록한다고 계약이 체결되는 것은 아닙니다.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 면담만 요청해. | SCOUT: 부담 없는 방식으로 제안하겠습니다. | `offer_talent_meeting` |
| 2. 지원 프로그램을 소개해. | SCOUT: 조건을 투명하게 안내하겠습니다. | `open_support_offer` |
| 3. 이번엔 넘어가자. | SCOUT: 알겠습니다. 인재는 본인 커리어를 이어갑니다. | `dismiss_candidate` |

---

### MM-KO-E023 — 핵심 인재의 독립

**트리거:** `talent.resignation_startup`  
**조건:** 현재 임원이 독립 창업을 이유로 사직 의사를 전달.

> CAPITAL: 그동안 많이 배웠습니다.
> CAPITAL: 이제 제 회사를 만들어 보고 싶습니다.
> SECRETARY: 인수인계 계획이 함께 제출됐습니다.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 잘해 봐. 나중에 보자. | CAPITAL: 다음에는 대표 대 대표로 만나겠습니다. | `accept_departure_review` |
| 2. 협력 가능성을 검토하자. | CAPITAL: 거래 조건이 맞으면 좋겠습니다. | `open_partnership_review` |
| 3. 대체 인재를 찾자. | SCOUT: 빈 직책과 필요한 능력부터 정리하겠습니다. | `open_recruitment` |

---

### MM-KO-E024 — 회생 전문가가 너무 즐거움

**트리거:** `business.turnaround_arrival`  
**조건:** 재무위기 기업에 회생 CEO가 면담 또는 취임.

> TURNAROUND: 재무제표를 읽었습니다.
> TURNAROUND: 적어도 지루하지는 않겠군요.
> CFO: 저는 지루하고 싶습니다.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 90일 계획을 세워. | TURNAROUND: 현금, 핵심 고객, 공급처 순으로 확인하겠습니다. | `open_recovery_plan` |
| 2. 직원 영향도 검토해. | TURNAROUND: 지급 의무와 운영 인력 유지안을 같이 보겠습니다. | `open_workforce_review` |
| 3. 현실적으로 존속 가능해? | TURNAROUND: 검증된 시나리오를 가져오겠습니다. 장담은 하지 않겠습니다. | `request_distress_report` |

---

### MM-KO-E025 — 가족회의와 이사회의 혼동

**트리거:** `family.board_confusion`  
**조건:** 배우자 또는 성인 자녀가 실제 같은 그룹 주주, 공식 이사회 안건 존재.

> 배우자: 어제 저녁에 합의했잖아.
> LEGAL: 가족회의에서 합의한 내용은 아직 이사회 결의가 아닙니다.
> NEXTGEN: 그럼 어제 설거지 당번도 다시 표결해요?

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 이사회 안건으로 정식 처리해. | LEGAL: 절차와 이해충돌 여부를 확인하겠습니다. | `open_board_agenda` |
| 2. 설거지는 그대로 해. | NEXTGEN: 가족 내 권력 구조가 너무 견고하네요. | `social_banter` |
| 3. 사적인 얘기는 따로 하자. | 배우자: 그래. 회사 일은 회사에서 하자. | `separate_family_business` |

---

### MM-KO-E026 — 기념일과 실적 발표

**트리거:** `romance.anniversary_conflict`  
**조건:** 배우자 기념일 일정과 플레이어 기업 실적 발표 일정 실제 충돌.

> SECRETARY: 기념일 저녁 일정과 실적 발표가 겹칩니다.
> 배우자: 회사는 분기마다 실적이 나오잖아.
> 배우자: 우리 결혼한 날은 일 년에 한 번이야.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 대리 발표 가능한지 검토해. | SECRETARY: 발표 권한과 담당자를 확인하겠습니다. | `open_delegation_review` |
| 2. 저녁 시간을 조정할까? | 배우자: 같이 정하면 괜찮아. 일방 통보만 하지 마. | `reschedule_date` |
| 3. 둘 다 중요한 일정이야. 방법을 찾자. | SECRETARY: 가능한 대안을 두 분께 전달하겠습니다. | `request_schedule_options` |

---

### MM-KO-E027 — 도서관을 하나 사 드릴까요

**트리거:** `estate.library_gift`  
**조건:** 친한 학자가 실제 도서 추천 또는 소액 도서 지원 요청.

> SCHOLAR: 이 책이 절판돼서 찾기 어렵더군요.
> HEIR: 도서관 사 줄까?
> SCHOLAR: 책 한 권이면 됩니다.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 희귀 도서만 찾아보자. | SECRETARY: 도서 검색 업무로 등록하겠습니다. | `open_book_search` |
| 2. 도서관 후원도 별도 검토해. | SCHOLAR: 필요성부터 조사하면 좋겠습니다. | `open_library_project` |
| 3. 같이 헌책방 가자. | SCHOLAR: 그게 가장 재미있겠군요. | `offer_meeting` |

---

### MM-KO-E028 — 작가의 그림이 오른 날

**트리거:** `art.artist_success`  
**조건:** 실제 구매 이력의 작품 가치가 작가 커리어 변화로 상승.

> ARTIST: 예전에 제 그림 사 주셨죠?
> ARTIST: 이번 전시 이후 문의가 많아졌어요.
> ARTIST: 그림보다 제가 먼저 유명해질 줄 알았는데요.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 전시 축하해. 작품 보러 갈게. | ARTIST: 정말 기쁩니다. 이번에는 새 작품도 보여 드릴게요. | `offer_exhibition_visit` |
| 2. 가치 변화가 궁금해. | LUXURY: 거래 사례를 비교하겠습니다. 평가액은 확정 매각액이 아닙니다. | `open_art_appraisal` |
| 3. 그 그림은 계속 소장할래. | ARTIST: 아직 가지고 계셨군요. 고맙습니다. | `mark_collection_intent` |

---

### MM-KO-E029 — 경호실의 일정표

**트리거:** `office.security_schedule`  
**조건:** 경호팀 고용, 물리적으로 양립하기 어려운 공개 일정 충돌.

> SECURITY: 오전에 두 도시 일정이 잡혀 있습니다.
> SECRETARY: 회장님께서 두 건 모두 직접 참석한다고 하셨습니다.
> SECURITY: 회장님은 한 분입니다.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 하나는 화상으로 전환해. | SECRETARY: 상대측 동의와 장비를 확인하겠습니다. | `open_schedule_review` |
| 2. 하나는 담당자 보내. | SECURITY: 대리 참석 권한을 확인하겠습니다. | `open_delegation_review` |
| 3. 둘 다 다시 잡아. | SECRETARY: 가장 덜 불편한 시간대를 찾겠습니다. | `reschedule_task` |

---

### MM-KO-E030 — 주주총회에 찾아온 친구

**트리거:** `governance.friend_shareholder`  
**조건:** 친구가 공개 주식을 실제 보유하고 주주총회 참석.

> FRIEND: 나 이번에 네 회사 주주총회 간다.
> FRIEND: 친구 자격 말고 주주 자격으로.
> CFO: 질문을 받을 준비를 하겠습니다.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 질문 뭐 할 건데? | FRIEND: 배당이랑 제품 고객 불만. 둘 다 공개 질문이야. | `open_public_agenda` |
| 2. 와. 끝나고 밥 먹자. | FRIEND: 좋아. 밥값은 배당으로 내지는 말고. | `offer_meeting` |
| 3. 다른 주주와 같은 절차를 적용해. | CFO: 물론입니다. 안내를 보내겠습니다. | `review_shareholder_access` |

---

### MM-KO-E031 — 비서실장의 연봉 협상

**트리거:** `office.secretary_raise`  
**조건:** 비서가 실제 연봉 협상을 요청.

> SECRETARY: 업무 범위가 처음 계약보다 확대되었습니다.
> SECRETARY: 연봉 및 권한 조정을 요청드립니다.
> CFO: 회장님, 이번에는 인수 제안서가 아니라 고용 계약서입니다.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 업무 성과와 시장 급여를 비교해. | SECRETARY: 자료를 준비하겠습니다. 제 의견도 함께 제출하겠습니다. | `open_salary_review` |
| 2. 업무를 나누고 인력을 보강하자. | SECRETARY: 인력 구성과 책임선을 제안하겠습니다. | `open_staff_plan` |
| 3. 원하는 조건부터 말해 봐. | SECRETARY: 감사합니다. 보상과 권한을 각각 말씀드리겠습니다. | `open_contract_negotiation` |

---

### MM-KO-E032 — 비서실의 독립선언

**트리거:** `office.secretary_departure`  
**조건:** 핵심 비서의 실제 독립 창업 의사 및 퇴사 요청.

> SECRETARY: 개인적인 커리어 계획을 말씀드리고 싶습니다.
> SECRETARY: 저도 회사를 설립하려고 합니다.
> SECRETARY: 회장님께 신규 사업을 자제해 달라고 말씀드리던 제가 말입니다.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 너도 결국 이렇게 됐구나. | SECRETARY: 아무래도 장기 근무의 영향이 있는 듯합니다. | `rivalry_playful` |
| 2. 좋은 회사를 만들었으면 좋겠어. | SECRETARY: 감사합니다. 인수인계는 끝까지 책임지겠습니다. | `accept_departure_review` |
| 3. 투자자로 만나자. | SECRETARY: 사업 제안서를 정식으로 제출하겠습니다. | `open_venture_review` |

---

### MM-KO-E033 — 배당금으로 데이트

**트리거:** `romance.dividend_date`  
**조건:** 연인이 실제 배당금을 수령했고 만남에 동의.

> DIVIDEND: 오늘 배당 들어왔어.
> DIVIDEND: 저녁은 내가 살게.
> DIVIDEND: 재투자 안 하고 먹는 돈이 이렇게 귀하네.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 좋아. 네가 고르는 데로 가자. | DIVIDEND: 예약했어. 종목 이야기는 안 해도 돼. | `offer_meeting` |
| 2. 배당보다 네가 더 좋아. | DIVIDEND: 기분 좋다. 이건 배당 재투자보다 오래 기억할게. | `affection_up` |
| 3. 다음번엔 내가 살게. | DIVIDEND: 공평하네. 장기적으로 지속 가능한 데이트다. | `social_banter` |

---

### MM-KO-E034 — 연구실에 가져온 꽃

**트리거:** `romance.engineer_gift`  
**조건:** 성인 연인인 공학자가 선물을 준비.

> ENGINEER: 꽃을 사려고 했는데 금방 시들잖아요.
> ENGINEER: 그래서 작은 자동 급수 화분을 만들었어요.
> ENGINEER: 사용 설명서는 여섯 페이지예요.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 귀엽다. 고마워. | ENGINEER: 다행이다! 설명서는 안 읽어도 돼요. 제가 알려 줄게요. | `affection_up` |
| 2. 꽃을 사면 되는 건데. | ENGINEER: 다음에는 그냥 꽃 살게요. 그래도 이번 건 키워 줄래요? | `discuss_preferences` |
| 3. 이거 제품화하지 않을래? | ENGINEER: 오늘은 선물이에요. 제품 회의는 내일 해요. | `social_banter` |

---

### MM-KO-E035 — 첫 데이트에 온 CFO

**트리거:** `romance.work_intrusion`  
**조건:** 실제 데이트 일정 중 비긴급 업무 보고가 도착.

> SECRETARY: 회장님, 재무팀의 정기 보고서가 도착했습니다.
> 연인: 혹시 우리 데이트 참석자가 셋이야?
> SECRETARY: 제가 자리를 비우겠습니다.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 내일 보고해. | SECRETARY: 비긴급 보고는 내일 일정에 넣겠습니다. | `defer_nonurgent_report` |
| 2. 미안. 오늘은 너랑 있을게. | 연인: 좋아. 핸드폰은 뒤집어 놓자. | `affection_up` |
| 3. 긴급 여부만 확인해. | SECRETARY: 긴급 사항만 확인하고 나머지는 보류하겠습니다. | `open_alert_priority` |

---

### MM-KO-E036 — 논문을 선물로 받았다

**트리거:** `social.scholar_gift`  
**조건:** 친한 성인 학자가 본인의 공개 논문을 선물.

> SCHOLAR: 출판된 논문 한 부를 가져왔습니다.
> SCHOLAR: 헌정 문구도 넣었습니다.
> SCHOLAR: 읽으라는 뜻은 아닙니다. 물론 읽으시면 좋겠지만요.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 진짜 읽을게. | SCHOLAR: 좋습니다. 각주까지는 읽지 않으셔도 됩니다. | `open_public_paper` |
| 2. 서명해 줘. | SCHOLAR: 영광입니다. 학계에서는 드문 요청이거든요. | `mark_keepsake` |
| 3. 논문 얘기하면서 밥 먹자. | SCHOLAR: 저에게는 아주 좋은 제안입니다. | `offer_meeting` |

---

### MM-KO-E037 — 밥 먹다 만든 사업

**트리거:** `social.dinner_idea`  
**조건:** 친한 성인 지인과 식사 중 창업 아이디어 발생.

> FOUNDER: 여기 음식 맛있네.
> HEIR: 프랜차이즈 하면 잘되겠다.
> SECRETARY: 회장님, 오늘은 식사 일정으로만 기록되어 있습니다.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 그냥 먹자. | FOUNDER: 맞아. 고객으로 살 시간도 있어야지. | `social_banter` |
| 2. 사업성은 다음 주에 검토해. | SECRETARY: 신규 검토 업무로 분리하겠습니다. | `open_business_research` |
| 3. 사장님께 운영 얘기를 들어 볼까? | FOUNDER: 바쁜 시간 끝나고 정중하게 물어보자. | `offer_business_meeting` |

---

### MM-KO-E038 — 현금의 왕과 종이의 왕

**트리거:** `league.liquidity_comparison`  
**조건:** 플레이어와 라이벌의 자산 순위 및 유동성 차이가 실제로 확인됨.

> VALUE: 순자산은 당신이 더 높습니다.
> VALUE: 즉시 사용 가능한 현금에서는 결과가 다르군요.
> VALUE: 순위표가 두 장이면 재미있겠습니다.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 둘 다 비교해 보자. | VALUE: 자산 구성과 평가 기준부터 맞추죠. | `open_wealth_breakdown` |
| 2. 현금도 늘려 봐야겠군. | VALUE: 급하게 매각하지 말고 선택지를 보십시오. | `open_liquidity_review` |
| 3. 난 사업이 더 재밌어. | VALUE: 그것도 합리적인 선호입니다. 위험을 알고 선택하면요. | `discuss_strategy` |

---

### MM-KO-E039 — 부자 친구의 편의점

**트리거:** `life.convenience_store`  
**조건:** 친한 고액 자산가 친구와 소액 일상 구매.

> HEIR: 이 과자 두 개 사면 하나 더 주는데?
> HEIR: 나 이런 거 너무 좋아.
> FRUGAL: 지난주에 전용기 산 사람 맞지?

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 세 개 사자. | HEIR: 좋아! 하나 공짜래! | `open_small_purchase` |
| 2. 먹을 만큼만 사. | FRUGAL: 아주 현명한 자본배분이다. | `social_banter` |
| 3. 그냥 각자 먹고 싶은 거 사자. | HEIR: 알겠어. 난 이 맛도 궁금해. | `offer_meeting` |

---

### MM-KO-E040 — 사모펀드의 현금 한도

**트리거:** `business.buyer_budget`  
**조건:** 실제 인수자가 자금 한도로 제안을 축소하거나 철회.

> CFO: 매수자가 전체 지분을 살 자금이 부족합니다.
> CAPITAL: 가격표를 마음에 들어 한다고 카드 한도가 생기는 건 아니야.
> LEGAL: 거래 구조를 다시 검토할 수 있습니다.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 부분 매각 검토. | CFO: 실제 매수 가능 물량과 가격을 확인하겠습니다. | `open_block_trade` |
| 2. 다른 매수자를 찾자. | SECRETARY: 자금력 및 관심 분야가 맞는 후보를 추리겠습니다. | `open_buyer_search` |
| 3. 일단 유지하자. | CAPITAL: 서두를 이유가 없다면 그것도 선택이지. | `defer_exit` |

---

### MM-KO-E041 — 주문이 시장을 밀어 버렸다

**트리거:** `market.large_order`  
**조건:** 플레이어 대량 주문의 실제 슬리피지 발생 또는 사전 경고.

> MOMENTUM: 거래량 봤어?
> MOMENTUM: 네 주문이 시장보다 커.
> RISK: 체결 예상가는 주문 규모에 따라 달라집니다.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 주문을 다시 검토해. | RISK: 가격 충격과 실행 가능 물량을 확인하겠습니다. | `open_execution_review` |
| 2. 시간을 나눠 집행할까? | RISK: 기간에 따른 위험과 비용을 비교하겠습니다. | `open_order_schedule` |
| 3. 오늘은 보류. | MOMENTUM: 그래. 안 들어가는 것도 거래야. | `defer_order` |

---

### MM-KO-E042 — 내 기업을 비판하는 자녀

**트리거:** `power.nextgen_policy`  
**조건:** 성인 자녀가 실제 공적 역할에서 독과점 규제안을 지지.

> NEXTGEN: 오늘 제가 경쟁정책 제안을 발표했어요.
> NEXTGEN: 가족 기업도 적용 대상이 될 수 있습니다.
> 배우자: 저녁은 집에서 먹을 거지?

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 근거 자료를 읽고 싶어. | NEXTGEN: 공개 자료를 보내 드릴게요. 가족 할인은 없어요. | `open_public_policy` |
| 2. 공적 역할을 존중할게. | NEXTGEN: 감사합니다. 집에서는 평소처럼 이야기하고 싶어요. | `respect_up` |
| 3. 가족끼리 저녁 먹자. | 배우자: 좋아. 오늘은 규제 말고 메뉴부터 정하자. | `offer_meeting` |

---

### MM-KO-E043 — 조사 통지와 뉴스 헤드라인

**트리거:** `power.investigation`  
**조건:** 가상 감독기관이 실제 조사 개시, 위반 확정 전.

> REGULATOR: 자료 제출 요청이 발송되었습니다.
> REPORTER: 조사 개시 사실을 확인했습니다.
> LEGAL: 아직 판단 결과는 나오지 않았습니다.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 자료를 정리하고 협조하자. | LEGAL: 요청 범위와 기한을 확인하겠습니다. | `open_compliance_task` |
| 2. 공개 가능한 사실만 발표하자. | REPORTER: 발표 내용을 독립적으로 확인하겠습니다. | `open_public_statement` |
| 3. 법률 검토부터 요청해. | LEGAL: 절차와 가능한 대응을 정리하겠습니다. | `open_legal_review` |

---

### MM-KO-E044 — 순위에 없는 학자의 영향력

**트리거:** `power.scholar_rank`  
**조건:** 실제 학술 또는 영향력 순위에서 친한 학자가 플레이어보다 높음.

> SCHOLAR: 저는 재산 순위에는 없던데요.
> SECRETARY: 영향력 순위에는 높게 등록돼 계십니다.
> SCHOLAR: 그래요? 오늘 강의실 빔프로젝터는 고장 났는데.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 학술 성과를 보고 싶어. | SCHOLAR: 공개 연구 목록부터 보시면 됩니다. | `open_scholar_profile` |
| 2. 빔프로젝터부터 고쳐야겠네. | SCHOLAR: 시설 요청으로만 등록해 주세요. 순위와는 무관하게요. | `open_facility_request` |
| 3. 영향력과 돈이 정말 다르네. | SCHOLAR: 그런 구별을 하는 것부터 좋은 출발입니다. | `discuss_power` |

---

### MM-KO-E045 — 장학재단의 독립성

**트리거:** `legacy.foundation_selection`  
**조건:** 재단이 실제 수혜자 심사를 진행하고 플레이어가 이해관계 있는 후보 언급.

> SCOUT: 지원 후보 목록입니다.
> LEGAL: 심사는 독립 기준에 따라 진행됩니다.
> CFO: 후원자의 가족 이름은 가산점 항목에 없습니다.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 독립 심사대로 진행해. | LEGAL: 심사 기록과 결과를 보존하겠습니다. | `open_foundation_review` |
| 2. 기준이 적절한지 검토해. | SCOUT: 전체 후보에 동일한 기준을 적용하는지 확인하겠습니다. | `open_criteria_review` |
| 3. 결과가 나오면 알려 줘. | SECRETARY: 공개 가능한 결과만 보고하겠습니다. | `schedule_report` |

---

### MM-KO-E046 — 전임자의 창립 기념일

**트리거:** `legacy.former_company_anniversary`  
**조건:** 경영권 매각된 옛 회사 실제 기념일, 공개 행사 초청.

> SECRETARY: 과거에 창립하신 회사에서 초청장이 왔습니다.
> 현 CEO: 창립 기념 행사에 모시고 싶습니다.
> SECRETARY: 이번에는 손님으로 초청받으셨습니다.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 기쁘게 참석하자. | 현 CEO: 감사합니다. 처음 이야기를 들려주시면 좋겠습니다. | `accept_invitation_review` |
| 2. 축하 메시지만 보내자. | SECRETARY: 회사의 독립 운영을 존중하는 문구로 준비하겠습니다. | `offer_congratulations` |
| 3. 공개 연대기를 보고 싶어. | SECRETARY: 창립 이후 현재까지 기록을 정리하겠습니다. | `open_company_chronicle` |

---

### MM-KO-E047 — 부부의 다른 투자 성향

**트리거:** `family.asset_strategy`  
**조건:** 성인 배우자와 별도 자산 관리, 서로 상이한 실제 전략.

> 배우자: 내 포트폴리오는 당분간 현금 비중을 높이려고.
> CFO: 회장님 전략과는 다릅니다.
> 배우자: 우리 결혼했지 펀드를 합병한 건 아니잖아.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 각자 전략 유지하자. | 배우자: 좋아. 공동 지출 계획만 따로 맞추자. | `separate_portfolio` |
| 2. 공동 비용만 점검해. | CFO: 각자 소유권과 공동 부담을 구분하겠습니다. | `open_family_budget` |
| 3. 서로 전략을 설명해 보자. | 배우자: 좋은데? 이번에는 설득보다 이해부터 하자. | `discuss_strategy` |

---

### MM-KO-E048 — 부자 순위의 마지막 자리

**트리거:** `league.rank_lost`  
**조건:** 플레이어가 실제 순위 목표를 상실했으나 존속 가능.

> ELEGANT: 이번에는 제가 앞섰습니다.
> ELEGANT: 당신의 다음 전략이 궁금하군요.
> RISK: 순위 하락과 재무 위기는 별개의 문제입니다.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 다음 목표를 세워 보자. | ELEGANT: 기다리겠습니다. 경쟁자가 있어야 즐겁죠. | `open_rival_challenge` |
| 2. 위험부터 점검해. | RISK: 순위보다 자산 구성을 먼저 확인하겠습니다. | `open_risk_report` |
| 3. 난 다른 걸 해 볼래. | ELEGANT: 당신은 항상 예상 밖의 선택을 하는군요. | `discuss_new_goal` |

---

### MM-KO-E049 — 은퇴 첫날의 빈 일정

**트리거:** `legacy.retirement_day`  
**조건:** 플레이어 실제 퇴임 또는 은퇴 모드 활성화.

> SECRETARY: 오늘 일정은 없습니다.
> SECRETARY: 아무 일정도 없다는 보고를 드리기 위해 이 일정을 잡았습니다.
> BUTLER: 아침 식사를 준비했습니다.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 오늘은 진짜 아무것도 안 해. | SECRETARY: 신규 지시가 들어오지 않기를 기대하겠습니다. | `schedule_rest` |
| 2. 옛 친구 만나러 가자. | BUTLER: 원하시는 장소를 준비하겠습니다. | `offer_meeting` |
| 3. 새로운 대학을 만들어 볼까? | SECRETARY: 검토 업무로만 등록하겠습니다. 은퇴 첫날이니까요. | `open_academy_research` |

---

### MM-KO-E050 — 창업자의 마지막 질문

**트리거:** `legacy.long_friendship`  
**조건:** 실제 20년 이상 친밀 관계 및 기억 존재, 평온한 시기.

> FRIEND: 우리 처음 만났을 때 기억나?
> FRIEND: 넌 그때도 만들고 싶은 게 많았어.
> FRIEND: 지금은 어떤 게 제일 재밌어?

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 아직도 새로운 걸 만드는 거. | FRIEND: 역시. 하나도 안 변했네. | `trust_up` |
| 2. 사람들이 성장하는 걸 보는 거. | FRIEND: 이제 네가 만든 것보다 네가 키운 사람들이 더 많겠네. | `discuss_legacy` |
| 3. 그냥 너랑 밥 먹는 거. | FRIEND: 그래. 오늘은 그 정도면 됐다. | `affection_friend_up` |

---

## 4. 장기 연속 서사 — 콜백 아카이브

각 서사는 필수 단계 순서가 있지만 달성 연차를 고정하지 않는다. 실제 사건의 ID를 기억에 저장한다. 중간 단계가 발생하지 않으면 후속 대사를 사용하지 않는다. 경제 엔진이 사건을 발생시키며 이 원고가 강제로 사건을 만들지는 않는다. 실패한 경로는 실패 상태로 종료하거나 별도 회생 경로를 선택한다. 각 행은 고유 발화다.

---

### MM-KO-A01 — 장학금으로 시작한 산업혁명

**연결 조건:** 동일 인물의 학업·후원·연구·독립 창업 기록 유지. 경쟁은 실제 시장 연결이 있을 때만.

| 단계 | 실제 발생 조건 | 콜백 대사 |
|---|---|---|
| 1 | 후원 수락 | STUDENT: 이번 학기에는 야간 일을 조금 줄일 수 있어요. 꼭 공부하고 싶었어요. |
| 2 | 졸업 및 연구 진입 | ENGINEER: 선생님, 예전에 읽던 책 아직 갖고 있어요. 거기서 시작한 질문이 연구가 됐어요. |
| 3 | 독립 창업 | ENGINEER: 제가 회사를 만들어 보려고요. 직접 세상에 내놓고 싶어요. |
| 4 | 경쟁 산업 점유율 증가 | ENGINEER: 저희 제품이 잘 팔려요. 근데 선생님 회사 고객도 저희 쪽으로 오더라고요. 이거 말씀드려도 되는 거죠? |
| 5 | 후원받았던 사람의 신규 재단 설립 | ENGINEER: 저도 장학금을 주기 시작했어요. 이제 그때 선생님 마음을 조금 알겠어요. |
| 6 | 그 재단 출신 성인 인재의 회사가 졸업생 회사를 실제 추월 | ENGINEER: 선생님. 제가 키운 애가 제 시장을 가져갔어요. 그때 선생님이 왜 웃다가 한숨 쉬셨는지 알겠어요. |

---

### MM-KO-A02 — 배우자와 반세기 경쟁

**연결 조건:** 성인 연애·혼인·실제 경쟁기업 운영. 관계가 종료되면 배우자 단계 중단.

| 단계 | 실제 발생 조건 | 콜백 대사 |
|---|---|---|
| 1 | 첫 성인 데이트 | CAPITAL: 네가 나랑 다른 의견 내는 게 좋더라. 회의에서는 좀 귀찮았지만. |
| 2 | 혼인 | CAPITAL: 같이 살자. 포트폴리오는 각자 해도 되고. |
| 3 | 기업 경쟁 발생 | CAPITAL: 오늘 저녁 뭐 먹을래? 아, 입찰은 내가 이겼어. |
| 4 | 공개 지분 경쟁 | CAPITAL: 우리 둘이 너무 자주 지분 얘기를 하네. 오늘은 주주명부 말고 가족 앨범 볼까? |
| 5 | 실제 동반 은퇴 | CAPITAL: 드디어 둘 다 시간이 생겼네. 이번 여행에서 기업 인수 제안서는 금지야. |
| 6 | 오랜 기념일 | CAPITAL: 그때 이긴 입찰은 잘 기억 안 나. 너랑 처음 먹은 저녁은 기억나. |

---

### MM-KO-A03 — 비서실장도 결국 창업한다

**연결 조건:** 동일 비서의 채용·승진·퇴사·독립 창업, 이후 계약이 생기면 연계.

| 단계 | 실제 발생 조건 | 콜백 대사 |
|---|---|---|
| 1 | 첫 채용 | SECRETARY: 업무와 감탄사를 구분해 두겠습니다. 회장님은 생각보다 감탄사가 많으시군요. |
| 2 | 비서실 확장 | SECRETARY: 새 팀원들이 들어왔습니다. 회장님 말씀을 업무로 번역하는 교육을 진행하겠습니다. |
| 3 | 장기 근속 | SECRETARY: 오늘도 신규 사업이 세 건입니다. 저도 창업 아이디어가 생길 정도군요. |
| 4 | 독립 선언 | SECRETARY: 말씀드린 그 아이디어를 직접 실행해 보려고 합니다. 그동안 감사했습니다. |
| 5 | 새 회사 흑자 | 전 비서: 대표가 되니 예전 회장님 마음을 알 것 같습니다. 그런데 제 비서도 저한테 그만 만들라고 하네요. |
| 6 | 실제 협력 체결 | 전 비서: 이제 업무 요청은 계약서로 받겠습니다. 예전처럼 새벽에 추가하시면 비용이 발생합니다. |

---

### MM-KO-A04 — 철학과 간 후계자

**연결 조건:** 성인 자녀가 가업을 거절하고 철학·사회 연구 진로를 실제 택함.

| 단계 | 실제 발생 조건 | 콜백 대사 |
|---|---|---|
| 1 | 전공 선택 | NEXTGEN: 대학 사지 마세요. 저는 학생으로 가고 싶어요. |
| 2 | 학업 중 | NEXTGEN: 가족기업이 수업 사례에 나왔어요. 익명인데 다들 누군지 아는 것 같아요. |
| 3 | 연구 발표 | NEXTGEN: 논문 썼어요. 제목에 우리 집 회사 이름은 없는데 데이터에는 있어요. |
| 4 | 공적 역할 | NEXTGEN: 정책 제안이 나왔어요. 우리 집에도 적용되는 기준이에요. |
| 5 | 가족 토론 | NEXTGEN: 집에서는 부모님이랑 의견 달라도 괜찮다고 배웠어요. 그걸 공적인 일에서도 지키고 싶어요. |
| 6 | 후원 독립 연구 | NEXTGEN: 이제 다음 세대 학생을 지원하고 있어요. 가업은 안 이었지만 배운 건 이어 가고 싶었어요. |

---

### MM-KO-A05 — 세상에서 가장 오래된 가방

**연결 조건:** 특정 소장품의 구매·보존·전시 이력과 실제 가치 변화 유지.

| 단계 | 실제 발생 조건 | 콜백 대사 |
|---|---|---|
| 1 | 첫 구매 | LUXURY: 정말 좋아서 고른 물건이라면 오래 가지고 있어 봐. |
| 2 | 구매 기념일 | BUTLER: 소장품 정기 점검을 마쳤습니다. 첫 구매 목록에 있던 물건이군요. |
| 3 | 시장 평가액 상승 | LUXURY: 가치가 많이 변했네. 그때 좋았던 이유는 그대로야? |
| 4 | 매각 제안 | SECRETARY: 매수 제안이 접수됐습니다. 보유 이유도 함께 검토하시면 좋겠습니다. |
| 5 | 실제 전시 결정 | ARTIST: 물건도 시간이 쌓이면 사람 이야기가 되는군요. |
| 6 | 다음 세대 관람 | NEXTGEN: 이걸 왜 아직도 갖고 있냐고 물었는데, 이제 좀 알 것 같아요. |

---

### MM-KO-A06 — 라이벌과 한 세대

**연결 조건:** 동일 실제 라이벌의 첫 승부·패배·재승부·장기 인연.

| 단계 | 실제 발생 조건 | 콜백 대사 |
|---|---|---|
| 1 | 첫 승부 신청 | VALUE: 세 달은 짧지만 좋습니다. 같은 기준으로 비교하시죠. |
| 2 | 플레이어 패배 | VALUE: 제가 이번에는 앞섰습니다. 다음에는 다른 결론이 나올 수 있겠죠. |
| 3 | 플레이어 승리 | VALUE: 훌륭한 성과입니다. 제 분석에서 놓친 부분이 있군요. |
| 4 | 공통 경제위기 | VALUE: 오늘은 승부보다 양쪽 위험 관리가 중요해 보입니다. |
| 5 | 장기 우정·경쟁 유지 | VALUE: 오랜 기간 서로 다른 방식으로 투자했군요. 비교할 상대가 있어 다행이었습니다. |
| 6 | 재회 | VALUE: 이번에는 주식이 아니라 점심입니다. 계산은 각자 하시죠. |

---

### MM-KO-A07 — 공장 밖으로 나온 기술

**연결 조건:** 동일 연구 프로젝트의 실패→개선→제품→산업 적용.

| 단계 | 실제 발생 조건 | 콜백 대사 |
|---|---|---|
| 1 | 첫 실패 | ENGINEER: 작동하지 않았어요. 그 대신 작동하지 않는 이유를 하나 알았습니다. |
| 2 | 독립 재현 성공 | MATH: 이번에는 다른 팀에서도 같은 결과가 나왔습니다. 이제 발표할 수 있겠네요. |
| 3 | 실제 양산 | ENGINEER: 실험실에서 한 개 만들던 걸 공장에서 만들어요! 이게 더 신기해요. |
| 4 | 신규 기업 적용 | FOUNDER: 손님들이 기술 이름은 모르는데 좋아하더라. 그게 진짜 좋은 기술 아니냐? |
| 5 | 구 기술 매출 감소 | TURNAROUND: 우리 기술이 우리 기존 제품을 대체하고 있습니다. 전환 계획이 필요하죠. |
| 6 | 후속 연구의 성공 | ENGINEER: 우리가 만든 기술보다 더 좋은 기술이 나왔어요. 드디어 다음 문제가 생겼네요. |

---

### MM-KO-A08 — 내가 팔았던 회사

**연결 조건:** 동일 회사가 엑시트 후에도 세계에 남고 경영 기록 지속.

| 단계 | 실제 발생 조건 | 콜백 대사 |
|---|---|---|
| 1 | 창업 | FOUNDER: 우리 간판 생겼다! 이제 손님만 오면 돼. |
| 2 | 상장 | CFO: 공개 주식 거래가 시작됐습니다. 회장님만의 회사는 아닙니다. |
| 3 | 경영권 매각 완료 | SECRETARY: 직책과 지분 이전을 기록했습니다. 매각 이후의 역사도 계속 남습니다. |
| 4 | 새 경영진의 실적 성장 | REPORTER: 새 경영진의 사업 전략이 성과를 내고 있습니다. 전 창립자와는 별개입니다. |
| 5 | 초청 행사 | 현 CEO: 창립 당시 이야기를 직원들에게 들려주실 수 있을까요? |
| 6 | 실제 장기 존속 | SECRETARY: 창립 기념일입니다. 오늘은 회장님이 시작하신 회사가 스스로 걸어온 역사도 보고드립니다. |

---

### MM-KO-A09 — 작은 재단의 큰 결과

**연결 조건:** 동일 재단의 기부금 집행·성과·수혜자 실제 후원 이력.

| 단계 | 실제 발생 조건 | 콜백 대사 |
|---|---|---|
| 1 | 재단 설립 | CFO: 재단 운영계좌를 분리했습니다. 성과는 별도로 집계하겠습니다. |
| 2 | 첫 지원 집행 | STUDENT: 제 이름으로 온 지원서가 승인됐어요. 이번에는 학교를 계속 다닐 수 있어요. |
| 3 | 첫 성과 보고 | SCHOLAR: 지원받은 사람들의 결과는 서로 다릅니다. 모두 같은 방식으로 성공할 필요는 없습니다. |
| 4 | 독립 진로 | 성인 수혜자: 저는 연구보다 지역 교육 일을 하고 싶어졌어요. 예전에는 선택할 여유도 없었는데요. |
| 5 | 수혜자의 재후원 | 성인 수혜자: 지금은 제가 한 명의 학생을 후원합니다. 작게 시작하고 있어요. |
| 6 | 장기 영향 보고 | SECRETARY: 첫해 자료를 찾았습니다. 처음에는 숫자 몇 개였는데 지금은 사람들의 경력과 이야기로 남았군요. |

---

### MM-KO-A10 — 편의점에서 시작한 우정

**연결 조건:** 동일 친구와 초기 소액 소비 및 오랜 친밀 관계 실제 이력.

| 단계 | 실제 발생 조건 | 콜백 대사 |
|---|---|---|
| 1 | 초기 만남 | FRIEND: 삼각김밥 하나씩 사서 나눠 먹자. 난 참치. |
| 2 | 첫 창업 | FRIEND: 너 회사 만들었어? 좋아. 근데 밥 먹을 시간은 있어? |
| 3 | 큰 자산 달성 | FRIEND: 이제 비싼 데 가도 되지? 그래도 그 삼각김밥은 아직 맛있더라. |
| 4 | 실제 사업 위기 | FRIEND: 오늘은 회사 얘기 안 해도 돼. 그냥 같이 편의점 가자. |
| 5 | 회복 이후 | FRIEND: 잘 풀렸구나. 축하해. 이번에는 네가 삼각김밥 사. |
| 6 | 20년 이상 재회 | FRIEND: 그때는 우리가 돈 때문에 메뉴 골랐는데 이제는 맛 때문에 고르네. 같은 메뉴지만. |

---

## 5. 다중 인물 단체 채팅 및 회의 대본

모든 등장인물의 역할·관계·사건이 실제로 존재할 때만 재생한다. 발화 순서는 고정하되 사건 규모와 실제 변수는 검증한다. 아래 대화는 단체 채팅, 임원회의, 가족회의 등에서 재생할 수 있으며 독립 대사처럼 임의로 잘라 사용하지 않는다. 플레이어에게 특정 대답을 강제로 입력시키지 않으며 플레이어 발화가 필요한 경우 선택지로 전환한다.

---

### MM-KO-G01 — 가족 단톡방: 투자 유치

**조건:** 배우자와 성인 자녀, 자녀 생활비 요청, 배우자 실제 투자 프로젝트.

**NEXTGEN:** 생활비 조금만 주세요.

**배우자:** 네가 이제 성인이잖아.

**NEXTGEN:** 아빠도 엄마한테 투자금 요청하잖아요.

**배우자:** 그건 전략적 자본 유치야.

**NEXTGEN:** 저도 전략적 자본 유치인데요.

**CFO:** 요청 목적을 확인해도 되겠습니까?

**NEXTGEN:** 떡볶이요.

**배우자:** 예상 수익률은?

**NEXTGEN:** 배부름.

**SECRETARY:** 가족 채팅방에서 CFO를 제외하는 것을 검토해 보겠습니다.

---

### MM-KO-G02 — 비서실 아침 보고

**조건:** 비서실, CFO, 집사, 신규 업무가 누적된 날.

**SECRETARY:** 금일 일정은 총 여섯 건입니다.

**CFO:** 신규 사업 검토가 세 건 추가됐습니다.

**BUTLER:** 저녁 식사는 몇 시에 준비할까요?

**SECRETARY:** 일정상 오후 일곱 시입니다.

**CFO:** 사업 검토를 추가하면 오후 열 시입니다.

**BUTLER:** 저녁 식사의 회계연도를 변경할 수는 없습니다.

**SECRETARY:** 긴급 안건만 다시 분류하겠습니다.

**CFO:** 제발 식사부터 하시죠.

---

### MM-KO-G03 — 대학 교수 채팅방: 시험 난이도

**조건:** 대학 및 학과, 교수 회의에서 시험 난이도 논의.

**MATH:** 지난 시험이 너무 쉬웠습니다.

**SCHOLAR:** 평균 점수는 얼마였습니까?

**MATH:** 학생들은 괜찮았습니다.

**ENGINEER:** 교수님 문제 제가 못 풀었는데요.

**MATH:** 그래서 학생들한테만 출제했습니다.

**SCHOLAR:** 시험은 교육 목표를 평가하는 도구입니다.

**MATH:** 알겠습니다. 교수 평가 문제는 따로 만들겠습니다.

**ENGINEER:** 제발요.

---

### MM-KO-G04 — 연구실: 예산의 단위

**조건:** 실제 연구 예산 요청 및 CFO 검토.

**ENGINEER:** 장비 견적서 보냈습니다.

**CFO:** 첨부파일이 14개군요.

**ENGINEER:** 필수 장비만 넣었습니다.

**MATH:** 수학팀은 종이와 컴퓨터만 필요합니다.

**CFO:** 드디어 마음이 편해집니다.

**MATH:** 컴퓨터가 대형 연산 클러스터입니다.

**CFO:** 제가 왜 마음을 놓았을까요.

**SCHOLAR:** 필수와 선택을 나눠 다시 제출합시다.

---

### MM-KO-G05 — 라이벌 채팅방: 시장 급락

**조건:** 주요 시장 급락 및 라이벌 피드 활성.

**MOMENTUM:** 장 닫자.

**VALUE:** 시장이 개인 일정을 따르지는 않습니다.

**GROWTH:** 장기적으로 보면 기회일 수 있어요.

**MOMENTUM:** 나는 단기적으로 보고 있잖아.

**DIVIDEND:** 다들 밥은 먹었어요?

**MACRO:** 금리 경로부터 다시 확인하겠습니다.

**COMMODITY:** 저는 점심 먹으면서 원유 재고 보고 있습니다.

**RISK:** 일단 각자 위험 한도 확인합시다.

**CONTRARIAN:** 오늘은 다들 의견이 너무 비슷하군요.

**MOMENTUM:** 넌 좀 조용히 해.

---

### MM-KO-G06 — 경매장: 집에 하나면 됩니다

**조건:** 두 배우자의 실제 동일 경매품 관심, 비서·집사 지원.

**배우자:** 이 그림 예쁘다.

**SECRETARY:** 회장님도 같은 작품에 관심 등록하셨습니다.

**배우자:** 그럼 누가 갖지?

**BUTLER:** 두 분이 같은 저택에 거주하시므로 작품 한 점이면 전시가 가능합니다.

**배우자:** 소유권이 문제죠.

**LEGAL:** 공동 소유 조건은 별도 검토할 수 있습니다.

**BUTLER:** 그림은 벽에서 움직이지 않을 것으로 예상됩니다.

**SECRETARY:** 입찰 한도를 먼저 설정해 주십시오.

---

### MM-KO-G07 — 스타트업 피치: 현실의 벽

**조건:** 실제 피치덱 검토 중, 성장·가치 투자자 모두 참석 가능.

**GROWTH:** 시장 규모가 매력적입니다.

**VALUE:** 현재 고객은 몇 명입니까?

**창업자:** 아직 초기 단계입니다.

**HEIR:** 로고는 진짜 예뻐요.

**CFO:** 로고와 고객 수는 다른 항목입니다.

**창업자:** 기술 데모를 보여 드리겠습니다.

**ENGINEER:** 이건 실제 작동하네요. 생산 비용도 볼 수 있나요?

**HEIR:** 그럼 로고 디자인 비용은요?

**VALUE:** 이 분도 나름대로 실사를 하고 계시군요.

---

### MM-KO-G08 — 이사회: 감탄사는 안건이 아니다

**조건:** 실제 사업 아이디어 검토, 아직 공식 승인 전.

**SECRETARY:** 신규 사업 아이디어가 접수됐습니다.

**CFO:** 기존 투자 예산과 충돌합니다.

**LEGAL:** 아직 이사회 안건으로 상정되지 않았습니다.

**FOUNDER:** 아이디어는 재밌는데 일단 손님이 있는지 봐야지.

**ENGINEER:** 기술적으로는 가능할 수 있어요.

**CFO:** 가능하다는 단어를 비용 항목 옆에 쓰지 말아 주십시오.

**SECRETARY:** 타당성 조사까지만 등록하겠습니다.

**LEGAL:** 좋습니다. 오늘은 회사가 추가로 생기지 않았습니다.

---

### MM-KO-G09 — 인재 스카우트 회의

**조건:** 실제 후보자 정보 공개 범위 내, 영입 검토.

**SCOUT:** 매우 뛰어난 연구자를 찾았습니다.

**CFO:** 희망 연봉은요?

**SCOUT:** 연구 시설이 더 중요하다고 합니다.

**ENGINEER:** 훌륭하네요!

**CFO:** 저는 그 문장이 무섭습니다.

**SECRETARY:** 우선 면담 의사를 확인하겠습니다.

**SCOUT:** 본인 목표가 무엇인지 먼저 듣죠.

**CFO:** 장비 목록은 면담 후에 받겠습니다. 오늘은 마음의 준비가 안 됐습니다.

---

### MM-KO-G10 — 가족 저녁: 회사 얘기 금지

**조건:** 배우자·성인 자녀·친밀 가족, 일상 저녁.

**배우자:** 오늘은 회사 얘기 하지 말자.

**NEXTGEN:** 좋아요. 주말에 뭐 해요?

**배우자:** 신규 시장 조사하러 가야 해.

**NEXTGEN:** 아빠부터 어겼어요.

**BUTLER:** 식사 후 일정은 개인 시간으로 비워 두었습니다.

**배우자:** 그럼 뭐 하지?

**NEXTGEN:** 영화요.

**배우자:** 어느 제작사 영화인데?

**NEXTGEN:** 아빠 그냥 봐요.

---

### MM-KO-G11 — 기업 회생: 중요한 것부터

**조건:** 실제 재무위기와 회생 회의. 유머는 조직 간 업무 중심.

**TURNAROUND:** 먼저 급여와 필수 비용을 확보하겠습니다.

**CFO:** 지급 일정을 정리했습니다.

**FOUNDER:** 핵심 고객이 어디서 이탈하는지 조사할게요.

**ENGINEER:** 제품별 유지보수에 필요한 인력도 정리하겠습니다.

**LEGAL:** 계약상 중단 가능한 범위를 확인하겠습니다.

**SECRETARY:** 오늘 회의는 이 다섯 가지로 끝내겠습니다.

**TURNAROUND:** 좋습니다. 근사한 발표 자료는 필요 없습니다.

**CFO:** 드디어 발표 자료를 안 만드는 회의군요.

---

### MM-KO-G12 — 기념일과 법인카드

**조건:** 배우자 기념일 개인 지출, CFO 정산.

**배우자:** 오늘 저녁은 내가 예약했어.

**SECRETARY:** 일정에 추가했습니다.

**CFO:** 비용은 개인 계좌로 처리하겠습니다.

**배우자:** 당연하지.

**SECRETARY:** 선물은 별도 일정으로 등록할까요?

**배우자:** 아니. 그건 깜짝 선물이야.

**CFO:** 그럼 회계 분류만 하고 금액은 권한 범위 안에서 보호하겠습니다.

**SECRETARY:** 훌륭합니다. 오늘은 회계팀도 낭만적입니다.

---

### MM-KO-G13 — 기자가 물어본 창업 동기

**조건:** 게임 내 가상 소프트웨어 또는 게임 기업 인터뷰, 플레이어 창업 이력과 답변은 선택형으로.

**REPORTER:** 창업의 가장 큰 동기는 무엇입니까?

**SECRETARY:** 회장님의 답변을 기다리고 있습니다.

**CFO:** 사업 계획서의 동기 항목에는 시장 기회라고 적혀 있습니다.

**FOUNDER:** 직접 써 보고 불편해서 시작하는 경우도 많지.

**REPORTER:** 그렇다면 제품을 만드는 것 자체가 즐거우셨군요?

**CFO:** 즐거움과 매출의 상관관계는 아직 검증 중입니다.

**SECRETARY:** 후속 질문은 제품 출시 이후에 부탁드립니다.

---

### MM-KO-G14 — 대학 연구 발표: 후원기업 포함

**조건:** 실제 독립 연구가 후원 기업을 비판적으로 분석한 뒤 발표.

**SCHOLAR:** 논문 발표를 마쳤습니다.

**ENGINEER:** 데이터 분석은 제가 도왔어요!

**CFO:** 시장 반응을 확인 중입니다.

**LEGAL:** 연구의 독립성과 기업의 공개 대응은 별도로 다룹니다.

**SCHOLAR:** 후원기관의 기업도 연구 대상에 포함했습니다.

**SECRETARY:** 공개 원문을 회장님께 전달하겠습니다.

**ENGINEER:** 선생님이 데이터는 정직하게 보라고 하셨거든요.

**CFO:** 그 원칙에는 동의합니다. 그래프가 덜 무서웠으면 좋겠습니다.

---

### MM-KO-G15 — 수행원 휴가 계획

**조건:** 실제 개인 조직의 휴가·교대 일정.

**SECURITY:** 교대 근무표를 제출했습니다.

**BUTLER:** 저도 휴가 일정을 신청했습니다.

**SECRETARY:** 대체 인력 배정을 확인하겠습니다.

**CFO:** 필요한 예산을 반영하겠습니다.

**BUTLER:** 회장님께서 일주일 동안 직접 커피를 내리셔야 할 수도 있습니다.

**SECRETARY:** 그 업무의 자동화 여부를 확인하겠습니다.

**SECURITY:** 커피 머신은 이미 자동입니다.

**SECRETARY:** 다행입니다. 핵심 인프라가 안정적이군요.

---

### MM-KO-G16 — 기부 이후 첫 보고

**조건:** 실제 재단 사업 첫 지원 집행 및 성과 확인.

**SCHOLAR:** 초기 지원 성과가 도착했습니다.

**SCOUT:** 다양한 진로를 택한 학생들이 있습니다.

**CFO:** 예산 집행 내역을 정리했습니다.

**HEIR:** 지원받은 사람들이 행복하면 좋겠어.

**SCHOLAR:** 그것도 중요한 목표입니다. 다만 결과를 직접 듣고 개선합시다.

**SECRETARY:** 공개 가능한 의견을 정리하겠습니다.

**FRIEND:** 예전에 하고 싶다고 했던 거잖아. 드디어 시작했네.

---

### MM-KO-G17 — 후계자와 이사회

**조건:** 성인 후계자 후보가 실제 경영진 제안을 검토.

**NEXTGEN:** 제가 꼭 CEO가 되어야 하나요?

**CFO:** 후보 중 한 분이실 뿐입니다.

**LEGAL:** 직책은 정식 절차에 따라 결정됩니다.

**CAPITAL:** 하고 싶은 일이 있으면 그거 해.

**NEXTGEN:** 그럼 일단 연구실에 갈게요.

**SCOUT:** 다른 CEO 후보 검토를 계속하겠습니다.

**SECRETARY:** 가족 일정과 회사 채용 일정은 분리했습니다.

---

### MM-KO-G18 — 친구 모임: 다들 부자인데

**조건:** 오랜 친구들이 함께 식사, 가벼운 농담 가능한 관계.

**HEIR:** 오늘 누가 사?

**FRUGAL:** 지난번 네가 산다고 했잖아.

**FOUNDER:** 우리 매장 가면 할인 되는데.

**LUXURY:** 오늘은 손님으로 밥 먹자.

**SCHOLAR:** 비용 분담에 관한 합리적 합의가 필요하군요.

**FRIEND:** 그냥 각자 계산해!

**HEIR:** 알겠어. 근데 디저트는 내가 사도 돼?

**FRUGAL:** 그건 좋지.

---

### MM-KO-G19 — 회장님의 첫 휴일

**조건:** 비서실 모든 긴급 업무 완료, 실제 휴일.

**SECRETARY:** 오늘 긴급 업무는 없습니다.

**BUTLER:** 아침 식사는 준비됐습니다.

**CFO:** 정기 결제도 정상 처리됐습니다.

**SECRETARY:** 회장님께서 새로운 업무를 지시하지 않으시면 완벽한 휴일입니다.

**SCOUT:** 새 인재 보고서는 내일 전달할까요?

**SECRETARY:** 네. 오늘은 그 문장을 보고하지 않는 것이 중요합니다.

**BUTLER:** 저녁까지 아무 일도 없기를 바라겠습니다.

---

### MM-KO-G20 — 30년 뒤 다시 만난 사람들

**조건:** 실제 오랜 인연과 성과·가족·경쟁 기억이 존재하는 인물만 선택.

**FRIEND:** 우리 처음 만났을 때 이 정도가 될 줄 알았어?

**FOUNDER:** 난 그냥 가게 하나 열고 싶었어.

**SCHOLAR:** 저는 연구실 하나면 충분할 줄 알았습니다.

**ENGINEER:** 저는 아직 만들고 싶은 게 많아요.

**SECRETARY:** 그 문장을 듣고 오늘 일정표를 다시 확인했습니다.

**CAPITAL:** 그만해. 오늘은 우리가 이룬 것 좀 보자.

**FRIEND:** 그래. 다음 사업은 내일 시작해.

**SECRETARY:** 내일 일정에 아직 등록하지는 않겠습니다.

---

## 6. 관계 및 사건 선택 엔진 — 통합 체크리스트

1. 원고를 고유 ID 기반 데이터로 파싱하고 각 이벤트의 상태 조건을 실제 코드와 연결한다. 이름이나 직무만 보고 스피커를 강제 배정하지 않는다.
2. 기존 라이벌 8명의 personality / strategy를 보존하며 기존 문구와 새 문구의 반복 관리 범위를 통합한다. 모든 화자에게 모든 문장을 열지 않는다.
3. 동일 회사·인물·자산 ID의 과거 사건을 구조화된 메모리로 기록한다. 실제 발생 일자와 결과, 관계 유형, 공개 여부를 포함한다. 플레이어와 NPC의 성인 관계 및 현재 관계 상태를 확인한다.
4. 인물별 최근 발화 ID, 중요 사건 발생 ID, 아크 단계, 선택 결과를 저장한다. 저장·복원·장기 스킵 이후 동일 사건을 반복 발화하지 않는다.
5. `state:` 조건은 반드시 이벤트 payload / 세계 상태에 대응한다. 예를 들어 `share_lost`는 실제 관련 기업의 점유율이 떨어진 경우, `rank_overtake`는 실제 상대 순위 교차, `former_beneficiary`는 실제 지원 이력, `memory_verified`는 문장에 대응하는 특정 과거 사건이 검증된 경우다. 구체적인 문장이 참인지까지 확인한다. 코드가 지원하지 않는 조건은 false로 처리한다.
6. `effect_intent`를 엔진 명령에 매핑하되 `open_*`는 화면/검토만 연다. `offer_*`는 상대의 수락을 필요로 하고 `*_review`는 미확정 상태다. `*_up`은 관계 모듈의 실제 규칙으로 처리하며 무조건 +수치가 아니다. 돈·지분·계약·재산 이전은 기존 거래 엔진으로만 확정한다.
7. 대화 중 비용·금액·계약 조건을 임의 생성하지 않는다. 고정 숫자가 농담에 쓰인 경우(예: 24시간, 설명서 여섯 페이지, 떡볶이) 사실을 주장하는 구체적인 장면이면 별도 이벤트 상태로 기록하거나 유효 변수로 교체한다. 실제 금액이 표시되는 문장은 필수 데이터로 검증한다. 의미가 바뀌지 않는 조사/호칭 수정은 허용한다.
8. 중요한 감정적 사건은 과도한 개그를 차단한다. `close`라 해도 심각한 위기에서는 진지한 후보를 우선한다. 사생활, 기밀, 지분 거래를 웃기기 위해 노출하지 않는다.
9. 그룹 채팅은 등장 인물 전원의 조건을 충족할 때만 표시한다. 동의가 필요한 메시지·초청·관계 상태의 변경은 실제 엔진에서 확인한다. 공적 인물에게 가족 친분으로 혜택이나 판정 변경을 자동 제공하지 않는다.
10. 외부 AI API 없이 템플릿과 트리로 작동하게 한다. 추후 자유 대화 기능을 별도 확장할 수 있지만 경제 명령으로 직접 연결하지 않는다.
11. ko-KR 원문을 번역 기준으로 유지하고 en-US 현지화 키를 마련한다. 말장난은 의미 직역보다 해당 화자의 성격과 장면의 리듬을 살린다. 아직 영어판 원고는 제공하지 않았다.
12. UI는 메시지, 개인 인물 프로필, 이벤트 창, 경제 뉴스, 비서실 보고서에서 각 대화의 유형을 구분한다. 사용자가 일상 알림 빈도를 조절할 수 있어야 한다.

### 6.1 출시 전 QA 시나리오

| 검사 | 합격 기준 |
|---|---|
| 고유 ID | 원고 ID 중복 없음, 동일 텍스트 중복 검토 |
| 관계 가드 | 전 연인/배우자/제자/자녀 조건 불일치 시 발화 없음 |
| 데이터 가드 | 금액·지분·순위·상태와 대사 일치, 미확인 정보 생성 없음 |
| 가상 명령 | 농담 선택만으로 실제 매매·지출·인사 발령이 발생하지 않음 |
| 미구현 모듈 | 기능 없는 메뉴나 관계를 대사가 실제 기능처럼 약속하지 않음 |
| 소유권 | 옛 회사는 과거 창업 이력만 유지, 경영권 상실 후 조작 불가 |
| 저장/복원 | 사건 ID, 최근 대사, 기억과 단계가 보존됨 |
| 스킵 | 1/5/10년 진행에서 중요 사건 우선, 중복·일상 메시지 폭주 없음 |
| 장기 플레이 | 10/50/100년 테스트에서 다양한 사건, 관계 조건 오류 없음 |
| 말투 | 8명 기존 라이벌과 핵심 직무별 블라인드 샘플이 구별됨 |
| 한국어 | 조사·호칭·문장부호·숫자 단위 검수 |
| 안전한 콘텐츠 | 성인 로맨스만 노출, 공적 판단·권한·기밀 조건 준수 |
| 모바일 | 메시지/선택지/보고서에 가로 넘침 없음 |
| 로컬라이징 | 미번역 원고는 명확히 관리, 다른 언어에 한국어 키 노출 금지 |

## 7. 후속 콘텐츠 로드맵

이번 원고집은 KO 1.0 초기 대량 콘텐츠다. 5,000개의 고유 독립 대사와 300개 사건은 장기 제작 목표로 유지한다. 원고의 수를 채우기 위해 이름·숫자·조사만 바꾸지 않는다. 실제 플레이에서 특정 사건이나 화자가 반복되면 해당 영역의 새 대사를 우선 집필한다.

- VOL.02 — WALL STREET: 금융위기, 공매도, 경쟁기업, 채권, 투자자 갈등, 기업 회생
- VOL.03 — PRIVATE LIFE: 연애, 가족, 일상, 개인 비서실, 저택, 여행, 쇼핑
- VOL.04 — THE ACADEMY: 대학, 연구자, 천재 인재, 멘토링, 특허, 학술상
- VOL.05 — POWER & LEGACY: 기관, 권력, 언론, 세대교체, 재단, 가문의 역사

엔진 개발자에게: 원고를 임의로 기업 홍보 문구처럼 정중하게 다시 쓰지 않는다. 조건이 맞지 않는 문장을 제거하거나 제한하는 것은 허용하되, 재미를 이유로 실제 세계 상태를 조작하지 않는다. 대사의 재미와 경제 엔진의 정합성을 함께 보존한다.
