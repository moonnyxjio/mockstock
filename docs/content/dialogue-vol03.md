# MARKET MASTERS — CAPITALISM & IDIOTS
## 한국어 NPC 대사·이벤트 원고집 VOL.03 — PRIVATE LIFE

**콘텐츠 버전:** KO 3.0 · VOL.01–02 추가 원고 / 엔진 미연동  
**기준:** V8.0 및 라이선스 감사 개발 보고, VOL.01–02 원문. 실제 저장소 구현 여부는 개발팀 확인 필요.  
**문체:** 세계를 경영하는 사람도 집에 오면 리모컨을 찾는다.

> 회장님, 업무가 모두 끝났습니다. 새로운 사업을 시작하지 않으시면 됩니다.

## 원고 인벤토리

| 구분 | 실제 수량 |
|---|---:|
| 독립 대사 | 380 |
| 트리거 분류 | 38 |
| 선택형 사건 | 31 |
| 선택지 및 개별 NPC 응답 | 93쌍 |
| 선택형 사건 도입 발화 | 93 |
| 연속 서사 | 8 |
| 연속 서사 단계 발화 | 48 |
| 단체 대화 | 15 |
| 단체 대화 발화 | 120 |
| 총 NPC 발화 | 734 |

플레이어 선택문은 NPC 발화 수에서 제외했다. 기존 두 권의 원고 인벤토리 기준으로 독립 대사 누계 1247개, 선택형 사건 누계 111개, 연속 서사 누계 26개, 단체 대화 누계 47개, 총 NPC 발화 누계 2445개다. 이번 권은 개인 생활과 권력 판타지에 집중하며 금융 대사는 필요한 상황에만 사용한다.

## 0. 인수 및 활성화 지침

- 원문을 `docs/content/dialogue-vol03.md`에 보존한다. 기존 두 권을 대체하지 않는다. 독립 대사 `MM-KO-D0868`부터, 선택 사건 `MM-KO-E081`부터, 연속 서사 `MM-KO-A19`부터, 단체 대화 `MM-KO-G33`부터 연결한다.
- V8.0 보고에 있는 주거·상품·중고·경매·컬렉션에 실제 연결 가능한 이벤트가 있으면 우선 적용한다. 비서실, 연애, 가족, 자유로운 여행, 저택 시설, VIP 초청, 수행원, 가족 재무·승계 등은 보고상 아직 미구현 또는 확인되지 않았다. 관련 기능의 활성화 전에는 해당 원고를 비활성 보존한다.
- 화자 유형 30종과 관계 태그는 VOL.01 정의를 따른다. `parent`는 화자가 플레이어의 자녀라는 의미다. `partner`는 실제 성인 연인 또는 배우자, `spouse`는 실제 배우자, `ex`는 성인 전 연인이다. 서로의 감정은 독립 상태로 관리한다.
- `state:`와 트리거는 의미 키 제안이며 실제 엔진 상태에 매핑한다. 모든 조건은 AND. 실제 고용 관계, 소유권, 사건 인스턴스, 날짜, 연령, 참여자, 현재 친밀도, 정보 접근 권한을 함께 확인한다. `any`는 관계 제한 없음이지 아무 사건이나 허용한다는 뜻이 아니다. 각 문장에 등장하는 구체적 사실도 확인한다.
- 로맨스는 성인 사이에서만, 상호 동의와 현재 관계에 맞춰 진행한다. 첫 호감·데이트·청혼·이별 후 연락은 별도의 동의 및 연락 허용 상태를 검사한다. 현재 직접 감독·교육·직속 고용 관계인 인물은 로맨스 후보에서 제외한다. 거절 이후 재접촉을 강제로 생성하지 않는다.
- 직장과 사적 관계를 분리한다. 신뢰·친밀도·만족도·직무 권한·계약상 의무는 각각 관리하며, 직원의 자율적 퇴사·휴가·협상·사생활을 보장한다. 게임의 핵심 보상은 실제 조직 운영·업무 위임·특별한 대우다. 직원이나 가족의 의사를 구매 가능한 수치로 취급하지 않는다.
- 초대·구매·선물·고용·연봉·청혼·혼인·부동산·여행 예약 등의 결과는 실제 모듈의 확정 이벤트에서만 발생한다. 대사에서 농담으로 제시한 인수나 선물, 자산 이전은 실행 명령이 아니다. `open_*`는 화면 연결 또는 검토 의도이며 모듈 미지원 시 선택지 비활성 또는 대화로만 기록한다.
- 부부, 친구, 자녀, 직원이 같은 단체 채팅에 등장한다고 모든 참여자가 상대 회사 내부 정보를 볼 수 있는 것은 아니다. 당사자가 공유한 사실, 공개 정보 및 업무 권한으로 범위를 제한한다.
- 단체 대화의 유형은 실제 인물에 할당한다. 서로 다른 사람의 발화는 서로 다른 인물 ID가 필요하며, 일부 대화에서 여러 배우자처럼 해석될 수 있는 역할은 한 배우자와 다른 친족·친구 등 실제 구성에 맞춰 배정한다. 적합한 캐스팅이 불가능하면 해당 장면을 건너뛴다. 같은 인물의 기본 성격은 유지한다.
- 엄마·아빠 등 성별 호칭, 가족 구성, 집 규모, 보유 자산, 여행 수단, 실제 방문자, 식사 일정, 생일 등 명시된 사실은 정확히 일치할 때만 발동한다. 다른 호칭이 필요하면 동일 ID의 검수된 로컬라이징 변형을 사용하고 임의로 성별을 추정하지 않는다.
- 불편한 갈등에서는 개그보다 상대방의 감정과 대화가 중요하다. 상실·심각한 실패·위기·강제 관계 변화에는 가벼운 대사를 출력하지 않는다.
- 원고의 구체적 사적 일상 장면(푸딩, 리모컨 등)은 해당 모듈이 지원하면 기록 가능한 가상 일상 사건으로 생성해도 된다. 단 실제 자산과 관계가 바뀌는 사실을 대사를 맞추기 위해 만들어서는 안 된다. 일상 사건은 경제 상태와 독립적인 시드로 발생시킨다.
- 관계형 대사 선택 엔진은 외부 AI API 없이 작동 가능해야 한다. 번역 키와 고유 ID를 유지한다. 원문 파일 저장과 실제 연동·QA 완료를 구분한다.

## 1. PRIVATE LIFE 보이스 지침

| 화자 유형 | 일상에서의 말투와 캐릭터 |
|---|---|
| SECRETARY | 정중하고 유능하다. 명령을 받되 일의 모순을 정확히 말한다. 최고급 서비스의 효율과 자존심을 함께 표현한다. |
| BUTLER | 품격 있는 표현으로 일상의 사소한 사고를 다룬다. 저택을 살아 있는 공간으로 만든다. |
| SECURITY | 실무형, 짧고 침착하다. 회장님의 소소한 외출도 큰 작전처럼 말할 수 있다. |
| CFO | 과도한 확장과 구매에 숫자로 제동을 건다. 개인과 법인 장부를 혼동하지 않는다. |
| LEGAL | 사람들의 농담을 계약으로 오해하지 않으면서 약속과 권한을 확인한다. |
| SCOUT | 인재를 발견하는 기쁨이 크다. 후보의 독립 의사를 존중한다. |
| CAPITAL | 냉정한 투자자이자 연인이 될 수 있다. 사적인 사랑과 시장의 승패를 따로 취급한다. |
| ENGINEER | 기계에는 익숙하지만 평범한 데이트에는 서툴다. 소박한 애정을 표현한다. |
| HEIR | 돈의 규모 감각이 다르다. 때로는 자신에게 돈 이상의 의미를 주는 작은 일에 집중한다. |
| ELEGANT | 예의 바르고 승부욕이 강하다. 칭찬 사이에 작은 도발이 있다. |
| FRUGAL | 검소하고 실제 생활을 챙긴다. 선물 대신 시간과 행동으로 애정을 표현하기도 한다. |
| MATH | 정확함과 반례를 사랑하지만 감정도 인정한다. |
| SCHOLAR | 궁금한 것을 함께 생각한다. 학문과 인간의 선택을 존중한다. |
| FOUNDER | 직설적이고 현장감 있다. 집에서 사업을 잊으려 해도 쉽지 않다. |
| LUXURY | 가격과 취향을 구분한다. 소장과 소비의 재미를 잘 안다. |
| ARTIST | 감정과 관찰을 중시한다. 값보다 이야기를 먼저 본다. |
| NEXTGEN | 독립적인 성인 자녀. 부모의 돈에 익숙할 수 있지만 자신의 성취를 원한다. |
| FRIEND | 직급을 무시하고 옛 친구로 대한다. 성공을 축하하되 평범한 일상을 되돌려 준다. |

나머지 유형은 기존 보이스 바이블을 유지한다. 직원의 존댓말, 연인의 호칭, 친분에 따른 반말 전환은 상황에 맞춘다. 같은 인물이 직원에서 창업자로 변해도 과거의 목소리와 기억이 남아야 한다.

## 2. 독립 대사 라이브러리

### 2.01 비서 첫 채용

`trigger: office.first_hire` · 10개 · 조건: 첫 비서 고용 확정, 계약 시작

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D0868 | SECRETARY | staff | 앞으로 일정은 제가 정리하겠습니다. 대표님께서 하루를 두 번 쓰고 계시더군요. |
| MM-KO-D0869 | SECRETARY | staff | 책상 하나만 주시면 됩니다. 업무가 늘어나면 책상도 늘리겠습니다. |
| MM-KO-D0870 | FRIEND | close | 야 드디어 네가 네 일정한테 해방되는 거냐? |
| MM-KO-D0871 | CAPITAL | close | 비서를 고용했구나. 이제 네가 바쁜 이유를 다른 사람이 설명해 주겠네. |
| MM-KO-D0872 | FRUGAL | close | 급여만큼 시간을 돌려받는지 첫 달부터 기록해 봐. |
| MM-KO-D0873 | HEIR | close | 비서한테 비서 채용해 달라고 해 봐. 우리 집은 그렇게 커졌어. |
| MM-KO-D0874 | SECRETARY | staff | 제 연락처는 저장해 주십시오. 채용 공고에 다시 문의하지 마시고요. |
| MM-KO-D0875 | FOUNDER | close | 부럽다. 나는 내가 대표인지 배달 기사인지 아직도 모르겠어. |
| MM-KO-D0876 | SECRETARY | staff | 첫 결재 요청입니다. 결재를 어디서 받으면 되는지 결정해 주십시오. |
| MM-KO-D0877 | BUTLER | staff; state:office_staff_intro | 새 식구가 오셨군요. 커피는 제가, 커피 마실 시간은 그분이 담당하십니다. |

---

### 2.02 비서실 일일 보고

`trigger: office.daily_brief` · 10개 · 조건: 실제 일정과 보고서 존재

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D0878 | SECRETARY | staff | 오늘은 결재함이 아니라 달력을 먼저 열어 주십시오. 두 화면의 상황이 다릅니다. |
| MM-KO-D0879 | SECRETARY | staff | 보고서를 한 장으로 줄였습니다. 원래 열 장이었다는 사실도 지웠습니다. |
| MM-KO-D0880 | SECRETARY | staff; state:overbooked | 하루에 오전이 한 번뿐이라는 제약이 여전히 존재합니다. |
| MM-KO-D0881 | CFO | staff; state:budget_pending | 일정은 확정됐는데 예산은 아직 소문으로만 존재합니다. |
| MM-KO-D0882 | BUTLER | staff; state:meal_scheduled | 회의가 길어지면 식사가 식습니다. 정책이 아니라 열역학입니다. |
| MM-KO-D0883 | SECURITY | staff; state:travel_scheduled | 차량은 준비됐습니다. 회장님만 아직 준비 중이십니다. |
| MM-KO-D0884 | SECRETARY | staff; state:tasks_completed | 완료된 업무는 뒤에 두었습니다. 새 업무를 만들지는 마십시오. |
| MM-KO-D0885 | SECRETARY | staff; state:no_pending_tasks | 오늘 결재할 일이 없습니다. 이 상태를 보존하는 것도 성과입니다. |
| MM-KO-D0886 | FRIEND | close; state:brief_shared | 너 아침마다 나라 하나 운영하는 표정이야. |
| MM-KO-D0887 | SECRETARY | staff; state:urgent_task | 긴급 표시를 붙이는 기준을 바꿨습니다. 빨간색을 좋아하시는 것과는 별개입니다. |

---

### 2.03 명령 접수와 위임

`trigger: office.command_received` · 10개 · 조건: 실제 명령이 접수됨

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D0888 | SECRETARY | staff | 명령의 첫 문장은 이해했습니다. 마지막 문장은 신규 사업부에 가깝습니다. |
| MM-KO-D0889 | SECRETARY | staff; state:missing_budget | 얼마까지 써도 되는지 말씀해 주십시오. '적당히'의 단위가 매번 달라집니다. |
| MM-KO-D0890 | CFO | staff; state:budget_pending | 검토 예산과 실행 예산을 분리하겠습니다. 생각하는 데도 돈은 들지만 건물을 사는 것과는 다릅니다. |
| MM-KO-D0891 | SCOUT | staff; state:scout_command | 사람을 찾겠습니다. 데려오는 건 그분과 협의한 뒤의 일입니다. |
| MM-KO-D0892 | LEGAL | staff; state:contract_review | 계약서에 넣을 수 있는 문장으로 바꾸겠습니다. 방금 말씀하신 감탄사는 빼겠습니다. |
| MM-KO-D0893 | SECRETARY | staff; state:duplicate_command | 같은 명령이 이미 접수돼 있습니다. 한 번 더 지시하시면 일이 아니라 기록만 늘어납니다. |
| MM-KO-D0894 | BUTLER | staff; state:household_command | 취향을 확인하겠습니다. 지난번 취향과 오늘 취향 중 어느 쪽을 따를까요? |
| MM-KO-D0895 | SECRETARY | staff; state:deadline_conflict | 오늘까지라는 기한을 확인했습니다. 오늘의 남은 길이도 확인했습니다. |
| MM-KO-D0896 | CFO | staff; state:spending_limit_set | 자동 승인 한도를 등록했습니다. 한도 자체는 자동으로 커지지 않습니다. |
| MM-KO-D0897 | SECRETARY | staff | 직접 하실 수도 있습니다. 다만 저를 채용한 이유부터 다시 확인해야겠습니다. |

---

### 2.04 너무 많은 명령

`trigger: office.queue_overflow` · 10개 · 조건: 실제 업무 대기열 과부하

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D0898 | SECRETARY | staff | 접수함이 업무 목록에서 창업 박람회로 바뀌었습니다. |
| MM-KO-D0899 | CFO | staff | 예산은 세 부서에 동시에 존재할 수 없습니다. 열정은 가능하더군요. |
| MM-KO-D0900 | SCOUT | staff; state:scout_queue | 천재를 찾기 위한 천재 스카우터를 찾고 있습니다. 채용의 재귀 단계입니다. |
| MM-KO-D0901 | ENGINEER | colleague; state:research_queue | 연구 자동화부터 자동화하면 되지 않을까요? 아, 그게 또 프로젝트네요. |
| MM-KO-D0902 | FRIEND | close | 너 심심하다는 말을 회사 메일로 보내지 마. 사람들 밤새잖아. |
| MM-KO-D0903 | SECRETARY | staff | 우선순위를 모두 최상으로 설정하셨습니다. 다시 원점으로 돌아왔습니다. |
| MM-KO-D0904 | LEGAL | staff; state:contract_queue | 제 검토함에 식당 예약 요청이 들어왔습니다. 식당을 인수하는 게 아니라면 돌려보내겠습니다. |
| MM-KO-D0905 | BUTLER | staff; state:household_queue | 저택의 방은 충분합니다. 하루의 시간은 증축할 수 없습니다. |
| MM-KO-D0906 | SECRETARY | staff | 이달 안에 끝낼 업무와 이달 안에 시작만 할 업무를 구별해 주십시오. |
| MM-KO-D0907 | CFO | staff; state:queue_cost_rising | 일을 시키는 데도 규모의 경제가 있겠지요. 지금은 규모만 확인했습니다. |

---

### 2.05 완료 보고와 칭찬

`trigger: office.task_completed` · 10개 · 조건: 해당 담당자의 명령 완료 기록

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D0908 | SECRETARY | staff | 완료했습니다. 확인 버튼만 눌러 주시면 이 업무와 작별할 수 있습니다. |
| MM-KO-D0909 | BUTLER | staff; state:estate_task_complete | 손님이 오실 준비를 마쳤습니다. 손님이 없으시면 저희끼리라도 즐기겠습니다. |
| MM-KO-D0910 | SCOUT | staff; state:scout_task_complete | 후보를 찾았습니다. 이력서를 읽다가 저도 공부하고 싶어졌습니다. |
| MM-KO-D0911 | CFO | staff; state:under_budget | 예산 안에서 끝냈습니다. 남은 돈은 다음 업무의 핑계가 아닙니다. |
| MM-KO-D0912 | SECRETARY | staff; state:early_completion | 예정보다 일찍 마쳤습니다. 남은 시간은 그대로 남겨 두어도 됩니다. |
| MM-KO-D0913 | FRIEND | close; state:delegation_success_shared | 어? 네가 안 했는데 일이 됐어? 역사적 순간이다. |
| MM-KO-D0914 | CAPITAL | close; state:delegation_success_shared | 네가 해야 하는 일과 네가 시켜야 하는 일을 드디어 구분했네. |
| MM-KO-D0915 | SECRETARY | staff; state:praise_received | 칭찬은 감사히 받겠습니다. 업무 평가란에도 똑같이 써 주시면 더 감사하겠습니다. |
| MM-KO-D0916 | BUTLER | staff; state:praise_received | 편안하셨다면 충분합니다. 오늘의 소동은 기록하지 않겠습니다. |
| MM-KO-D0917 | CFO | staff; state:savings_verified | 절감액을 확인했습니다. 이번에는 엑셀에서만 절감한 것이 아닙니다. |

---

### 2.06 실패와 재작업

`trigger: office.task_failed` · 10개 · 조건: 실제 명령 실패, 경미하거나 회복 가능

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D0918 | SECRETARY | staff | 결과가 좋지 않습니다. 보고서 제목까지 좋게 바꾸지는 않겠습니다. |
| MM-KO-D0919 | CFO | staff; state:over_budget | 견적이 예산을 초과했습니다. 0을 하나 빼는 방식의 협상은 실패했습니다. |
| MM-KO-D0920 | SCOUT | staff; state:candidate_declined | 후보가 정중히 거절했습니다. 회장님 성함도 정확히 알고 있었습니다. |
| MM-KO-D0921 | BUTLER | staff; state:booking_failed | 원하신 객실은 예약이 끝났습니다. 호텔 전체가 매물인지 확인하라는 지시는 아직 받지 않았습니다. |
| MM-KO-D0922 | LEGAL | staff; state:contract_rejected | 상대방도 계약서를 읽었습니다. 예상보다 꼼꼼했습니다. |
| MM-KO-D0923 | SECRETARY | staff; state:deadline_missed | 기한을 놓쳤습니다. 원인과 다음 가능한 일정을 따로 적었습니다. |
| MM-KO-D0924 | FRUGAL | close; state:failed_purchase_shared | 돈을 못 썼다고 손해 본 건 아니야. 드문 일인데 축하해. |
| MM-KO-D0925 | SECRETARY | staff; state:own_error | 제 판단이 잘못됐습니다. 수정 방법과 재발 방지안을 함께 올리겠습니다. |
| MM-KO-D0926 | FRIEND | close; state:failed_task_shared | 다 되는 줄 알고 있다가 안 되는 거 하나 나오니까 표정이 진짜 오랜만에 인간 같다. |
| MM-KO-D0927 | CFO | staff; state:refund_pending | 환불 신청은 했습니다. 입금된 것처럼 잔고를 축하하기엔 이릅니다. |

---

### 2.07 인사·연봉 협상

`trigger: office.salary_review` · 10개 · 조건: 실제 급여 또는 계약 재검토

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D0928 | SECRETARY | staff | 업무 범위가 처음 계약보다 넓어졌습니다. 저도 제 업무를 위임하고 싶어졌습니다. |
| MM-KO-D0929 | BUTLER | staff | 저택이 커졌다고 제가 걸음을 두 배 빠르게 옮길 수는 없습니다. |
| MM-KO-D0930 | SECURITY | staff | 교대 인원을 충원해야 합니다. 경호의 핵심은 경호원이 잠을 자는 것입니다. |
| MM-KO-D0931 | CFO | staff | 직원 급여는 비용입니다. 직원이 모두 나가면 그때는 사업 문제입니다. |
| MM-KO-D0932 | SCOUT | staff | 경쟁사 제안이 좋더군요. 저도 가끔 스카우트의 대상이 됩니다. |
| MM-KO-D0933 | LEGAL | staff | 명함의 직급이 올랐습니다. 계약서의 숫자도 그 사실을 알면 좋겠습니다. |
| MM-KO-D0934 | SECRETARY | staff; state:raise_approved | 인상에 감사드립니다. 다음 달 급여 명세서에서 다시 감사드리겠습니다. |
| MM-KO-D0935 | FRUGAL | close; state:salary_review_shared | 좋은 사람한테 돈 아끼고 나쁜 사람 수습하는 데 돈 쓰지 마. |
| MM-KO-D0936 | HEIR | close; state:salary_review_shared | 우리 집 집사는 할아버지 때부터 있었어. 연봉을 깎자고 했던 사람이 먼저 그만뒀어. |
| MM-KO-D0937 | CFO | staff; state:raise_rejected | 거절을 기록하겠습니다. 인력 유지 계획도 함께 수정해야겠군요. |

---

### 2.08 측근 독립과 이직

`trigger: office.staff_departure` · 10개 · 조건: 실제 퇴사 의사 또는 외부 제안

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D0938 | SECRETARY | staff; state:own_resignation_notice | 저도 제 이름으로 일해 보고 싶습니다. 인수인계부터 준비하겠습니다. |
| MM-KO-D0939 | SCOUT | staff; state:own_external_offer | 이번에는 제가 발견된 모양입니다. 조건을 비교하고 있습니다. |
| MM-KO-D0940 | BUTLER | staff; state:own_retirement_notice | 오래 모셨습니다. 이제 제 집의 정원도 돌볼 때가 됐군요. |
| MM-KO-D0941 | CAPITAL | close; state:departure_shared | 네가 사람을 잘 키웠다는 증거일 수도 있어. 물론 불편한 증거지만. |
| MM-KO-D0942 | CFO | staff | 빈자리를 메우는 비용과 그 사람이 남긴 성과를 따로 보겠습니다. |
| MM-KO-D0943 | SECRETARY | staff; state:succession_planned | 후임에게 주의사항을 적었습니다. 업무 매뉴얼보다 대표님 사용설명서가 길어졌습니다. |
| MM-KO-D0944 | FRIEND | close; state:departure_shared | 너 이제 그 사람 회사에 취직 신청할 거 아니지? |
| MM-KO-D0945 | LEGAL | staff | 계약 종료일과 권한 회수일을 확인하겠습니다. 연락처까지 지울 필요는 없습니다. |
| MM-KO-D0946 | SECRETARY | former_staff; state:own_new_business | 오늘 제 비서가 일정이 너무 많다고 했습니다. 과거의 제 말이 돌아왔습니다. |
| MM-KO-D0947 | BUTLER | former_staff; state:own_retired | 늦잠을 자 봤습니다. 의외로 세계가 정상적으로 돌아가더군요. |

---

### 2.09 VIP 대우와 면담

`trigger: social.vip_access` · 10개 · 조건: 실제 초청·서비스 자격·면담 요청

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D0948 | SECRETARY | staff | 면담 요청을 정리했습니다. 이제 직접 찾아가실 일보다 찾아오시는 분이 많군요. |
| MM-KO-D0949 | ELEGANT | rival; state:shared_vip_event | 초청 명단에 당신이 있더군요. 자리는 제 옆이었으면 좋겠어요. 비교하기 편하게. |
| MM-KO-D0950 | HEIR | close; state:vip_service | 예전에 대기표 뽑던 거 기억나? 요즘은 우리가 오면 대기표 기계가 쉬더라. |
| MM-KO-D0951 | FRIEND | close; state:vip_service | 같은 커피인데 잔 밑에 접시 하나 더 있다고 사람이 이렇게 우아해지냐. |
| MM-KO-D0952 | SECRETARY | staff; state:meeting_requests_many | 면담을 위한 면담이 접수되었습니다. 원래 면담 목적을 다시 묻겠습니다. |
| MM-KO-D0953 | REPORTER | any; state:public_event | 오늘 행사의 주요 참석자라는 점은 확인했습니다. 참석했다고 모든 제안에 동의하신 건 아니죠? |
| MM-KO-D0954 | LEGAL | staff; state:gift_offer | 초대와 선물의 조건을 확인하겠습니다. 공짜인지는 마지막 페이지에 나옵니다. |
| MM-KO-D0955 | BUTLER | staff; state:vip_guest_list | 귀빈 명단은 준비했습니다. 가족분들은 명단 없이 들어오십니다. |
| MM-KO-D0956 | CAPITAL | rival; state:meeting_request | 네 비서랑 일정 잡는 게 투자 심사보다 오래 걸린다. |
| MM-KO-D0957 | SECRETARY | staff; state:meeting_declined | 정중히 거절했습니다. 다음 분에게도 같은 문장을 사용할 수 있어 다행입니다. |

---

### 2.10 의전과 경호

`trigger: office.protocol_event` · 10개 · 조건: 실제 행사 또는 이동 의전

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D0958 | SECURITY | staff | 이동 계획을 확인했습니다. 신호등까지 저희 직원인 것은 아닙니다. |
| MM-KO-D0959 | BUTLER | staff | 의전 순서를 준비했습니다. 누구를 먼저 소개하는지가 오늘의 주요 정치입니다. |
| MM-KO-D0960 | SECRETARY | staff; state:late_arrival | 행사에 늦으실 가능성이 있습니다. 시간을 인수하는 방안은 검토하지 않겠습니다. |
| MM-KO-D0961 | HEIR | close; state:entourage_present | 너랑 밥 먹으러 왔는데 우리 둘보다 수행원이 더 많아. |
| MM-KO-D0962 | FRIEND | close; state:entourage_present | 야 그냥 편의점 가는데 이 정도로 인원이 필요해? |
| MM-KO-D0963 | SECURITY | staff; state:route_changed | 동선이 변경됐습니다. 회장님이 갑자기 빵집을 발견하셨기 때문입니다. |
| MM-KO-D0964 | BUTLER | staff; state:formal_dinner | 좌석을 배치했습니다. 라이벌 두 분 사이에는 충분한 식탁이 있습니다. |
| MM-KO-D0965 | SECRETARY | staff; state:protocol_optional | 이번에는 격식을 줄여도 됩니다. 휴가에까지 직급을 입고 가실 필요는 없습니다. |
| MM-KO-D0966 | LEGAL | staff; state:public_event | 기념사진을 촬영해도 되는지 참석자 동의를 확인하겠습니다. |
| MM-KO-D0967 | SECURITY | staff; state:entourage_idle | 지금은 안전합니다. 보고를 더 극적으로 만들어 드리지는 않겠습니다. |

---

### 2.11 저택 이사

`trigger: life.residence_move` · 10개 · 조건: 실제 주거 이전 완료

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D0968 | BUTLER | staff | 새 집의 구조를 확인했습니다. 손님께 길을 설명할 지도부터 만들겠습니다. |
| MM-KO-D0969 | FRIEND | close | 집들이 간다고 했지 견학 신청한다고는 안 했는데. |
| MM-KO-D0970 | HEIR | close; state:large_estate | 방이 많으면 싸워도 좋아. 서로 찾는 데 하루가 걸려서 화가 풀려. |
| MM-KO-D0971 | FRUGAL | close | 집값 얘기는 들었어. 관리비도 같은 목소리로 말해 봐. |
| MM-KO-D0972 | ENGINEER | close; state:estate_lab_exists | 새 집에 연구실 있네요! 주방보다 먼저 봐도 돼요? |
| MM-KO-D0973 | CAPITAL | partner | 이번 집은 우리 둘이 살기 괜찮겠네. 나머지 방은 누가 살지 궁금하지만. |
| MM-KO-D0974 | SECRETARY | staff | 주소 변경은 끝냈습니다. 주소를 외우는 일은 각자 하기로 했습니다. |
| MM-KO-D0975 | LUXURY | close | 집이 커졌으면 가구를 더 사기 전에 빈 공간의 아름다움부터 즐겨 봐. |
| MM-KO-D0976 | BUTLER | staff; state:move_unpacking | 짐 정리가 끝나기 전에는 새로운 컬렉션 배송을 받지 않겠습니다. 부탁입니다. |
| MM-KO-D0977 | NEXTGEN | parent; state:large_estate | 부모님 집에서 방을 찾다가 저녁 약속에 늦었어요. |

---

### 2.12 저택 시설과 사용

`trigger: life.estate_facility` · 10개 · 조건: 시설 개장 또는 실제 이용

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D0978 | BUTLER | staff; state:library_open | 서재를 개방했습니다. 이제 책을 사는 일과 책을 읽는 일이 모두 가능해졌습니다. |
| MM-KO-D0979 | ENGINEER | close; state:lab_open | 여기서 연구해도 돼요? 침실보다 실험실이 아늑해요. |
| MM-KO-D0980 | FRIEND | close; state:cinema_open | 극장까지 있는데 영화 고르는 데 한 시간 걸리는 건 여전하네. |
| MM-KO-D0981 | CFO | staff; state:facility_underused | 시설의 이용률을 검토했습니다. 물건을 사 놓고 아끼시는 방식과 비슷합니다. |
| MM-KO-D0982 | BUTLER | staff; state:garden_open | 정원이 완성되었습니다. 자연을 유지하는 데 상당한 인공적 노력이 들었습니다. |
| MM-KO-D0983 | LUXURY | close; state:gallery_open | 작품끼리 숨 쉴 공간을 줘. 그림이 주식 포트폴리오는 아니잖아. |
| MM-KO-D0984 | HEIR | close; state:pool_open | 수영장 좋다. 나는 수영을 못해서 경치만 볼게. |
| MM-KO-D0985 | SECURITY | staff; state:guest_facility_open | 영빈관이 준비됐습니다. 손님이 길을 잃어도 안내할 수 있습니다. |
| MM-KO-D0986 | NEXTGEN | parent; state:library_open | 책은 좋은데 이거 도서관 회원증 만들어야 들어가요? |
| MM-KO-D0987 | SECRETARY | staff; state:facility_budget_review | 기존 시설을 이용하는 일정부터 잡았습니다. 증축은 아직 결재 전입니다. |

---

### 2.13 명품 쇼핑

`trigger: life.luxury_purchase` · 10개 · 조건: 실제 구매, 과도한 손실 상황 제외

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D0988 | LUXURY | close | 잘 골랐어. 이번에는 가격표보다 물건이 먼저 보였네. |
| MM-KO-D0989 | FRUGAL | close | 그 가격에 시간을 알려 주면 틀린 시간은 말하면 안 되겠다. |
| MM-KO-D0990 | CAPITAL | partner | 예뻐. 영수증은 나중에 볼게. 오늘은 사랑하는 날이니까. |
| MM-KO-D0991 | FRIEND | close | 너 쇼핑했다는 말이랑 기업 인수했다는 말이 점점 비슷한 크기로 들려. |
| MM-KO-D0992 | HEIR | close | 나도 살까? 먼저 네 거 구경하고 정할게. 우리가 친한 이유가 이런 거였지. |
| MM-KO-D0993 | CFO | staff | 개인 지출로 분류했습니다. 옷이 업무에 잘 어울리는 것과 법인 비용은 다른 문제입니다. |
| MM-KO-D0994 | BUTLER | staff; state:item_delivered | 상품이 도착했습니다. 포장만으로도 보관함 한 칸이 필요하군요. |
| MM-KO-D0995 | MATH | close | 같은 물건을 세 개 사면 다양성은 늘지 않는다는 반례를 준비했어. |
| MM-KO-D0996 | SECRETARY | staff; state:duplicate_item | 이미 같은 모델을 보유 중입니다. 이번에는 어느 쪽이 소장용입니까? |
| MM-KO-D0997 | ARTIST | close; state:art_purchase | 마음에 들면 오래 봐 줘. 가격만 확인할 거면 숫자를 벽에 걸어도 돼. |

---

### 2.14 중고와 컬렉션

`trigger: life.collection_market` · 10개 · 조건: 실제 중고 조회·구매·컬렉션 변동

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D0998 | LUXURY | close; state:rare_resale_found | 그 모델은 매장에 없어. 이번 중고 매물은 상태부터 확인해. |
| MM-KO-D0999 | FRIEND | close; state:resale_purchase | 돈 많은 사람도 중고 앱 새로고침 한다는 거 진짜 좋다. |
| MM-KO-D1000 | FRUGAL | close; state:resale_discount | 정가보다 낮게 샀다고 차액을 새 물건 예산으로 만들지는 마. |
| MM-KO-D1001 | BUTLER | staff; state:collection_complete | 마지막 빈칸을 채웠습니다. 이제 진열장의 제목을 바꿀 수 있겠습니다. |
| MM-KO-D1002 | CFO | staff; state:resale_sale | 매각 대금이 들어왔습니다. 첫 구매 때의 흥분은 감가상각이 불가능합니다. |
| MM-KO-D1003 | HEIR | close; state:collection_missing | 하나가 없다고? 뭐야, 드디어 너도 모자라는 게 있네. |
| MM-KO-D1004 | LUXURY | close; state:item_condition_low | 희귀하다는 것과 상태가 좋다는 건 다른 칭찬이야. |
| MM-KO-D1005 | SECRETARY | staff; state:wishlist_match | 위시리스트에 있던 매물이 올라왔습니다. 일단 링크만 보내 드립니다. |
| MM-KO-D1006 | ARTIST | close; state:collection_display | 좋은 수집가는 자기 물건을 다시 볼 줄 알아. 전시 축하해. |
| MM-KO-D1007 | CAPITAL | rival; state:collection_complete | 이건 네가 먼저 완성했네. 다음 컬렉션은 나도 참가할까? |

---

### 2.15 경매 경쟁

`trigger: life.auction` · 10개 · 조건: 실제 경매 참여 및 상태

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D1008 | ELEGANT | rival; state:shared_auction | 당신이 계시니 작품보다 낙찰가의 미래가 걱정되는군요. |
| MM-KO-D1009 | CAPITAL | partner; state:shared_auction | 우리 같은 물건에 입찰하는 거야? 저녁에 누구 집 벽에 걸지 결정하자. |
| MM-KO-D1010 | FRUGAL | close; state:bid_lost | 한도를 지켰으면 오늘은 네가 이긴 거야. 기분은 반대겠지만. |
| MM-KO-D1011 | LUXURY | close; state:bid_won | 낙찰 축하해. 작품이 좋아서인지 상대를 이겨서인지 나중에 구별해 봐. |
| MM-KO-D1012 | CFO | staff; state:bid_limit_set | 상한을 설정했습니다. 박수 소리에 따라 올라가는 옵션은 껐습니다. |
| MM-KO-D1013 | SECRETARY | staff; state:bid_outbid | 상대가 더 높은 가격을 제시했습니다. 제게 전화하지 마시고 한도를 확인해 주십시오. |
| MM-KO-D1014 | ARTIST | any; state:own_work_auction | 제 작품 가격이 오르는 걸 보는데 제가 가장 놀라고 있습니다. |
| MM-KO-D1015 | HEIR | close; state:bid_won | 오 축하해! 나는 숫자 올라가는 게 재밌어서 구경만 했어. |
| MM-KO-D1016 | BUTLER | staff; state:auction_delivery | 낙찰품을 받을 공간을 마련했습니다. 박수는 배송되지 않는다고 합니다. |
| MM-KO-D1017 | MATH | close; state:bid_tie | 취향이 같고 자존심도 같으면 이 문제의 해가 비싸져. |

---

### 2.16 여행·휴가

`trigger: social.trip` · 10개 · 조건: 실제 여행 계획 또는 출발

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D1018 | SECRETARY | staff | 휴가 일정은 확보했습니다. 일정표에 아무것도 없는 칸을 넣는 데 시간이 꽤 들었습니다. |
| MM-KO-D1019 | SECURITY | staff; state:flight_planned | 비행 일정은 확인됐습니다. 목적지 날씨는 저희가 결재할 수 없습니다. |
| MM-KO-D1020 | FRIEND | close | 놀러 와서 호텔 매출 분석하지 마. 부탁이다. |
| MM-KO-D1021 | CAPITAL | partner | 노트북 두고 가자. 하나만 가져가면 둘이 나눠 보게 되잖아. |
| MM-KO-D1022 | HEIR | close | 여행 갈 때 집을 예약하는 거야, 집을 사는 거야? 나 아직 구별이 느려. |
| MM-KO-D1023 | BUTLER | staff; state:luggage_prepared | 짐을 줄였습니다. 여행 중 새로운 짐이 늘어날 것을 고려했습니다. |
| MM-KO-D1024 | FRUGAL | close; state:trip_budget_shared | 물가 비싼 도시라고 네가 물가를 더 올리고 오지는 마. |
| MM-KO-D1025 | ENGINEER | close; state:trip_shared | 박물관 먼저 가요. 기념품 가게는 실험 장비 파는지 볼게요. |
| MM-KO-D1026 | LUXURY | close | 휴가 사진에 가격표 넣지 말고 햇빛을 넣어. |
| MM-KO-D1027 | SECRETARY | staff; state:vacation_work_intrusion | 휴가 중 확인할 결재만 따로 모았습니다. 나머지는 지구 반대편까지 따라가지 않겠습니다. |

---

### 2.17 취미와 평범한 일상

`trigger: social.hobby` · 10개 · 조건: 실제 취미 활동 또는 사적 만남

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D1028 | FRIEND | close | 부자 되면 취미가 달라질 줄 알았는데 넌 아직도 이 게임 하네. |
| MM-KO-D1029 | CAPITAL | close | 내가 이길 수 있는 게임을 골라 달라고 한 건 아니야. 가능하면 좋겠지만. |
| MM-KO-D1030 | ENGINEER | close; state:boardgame_play | 규칙서부터 읽어요. 게임을 시작하기 전에 이미 개선할 점이 세 개예요. |
| MM-KO-D1031 | MATH | close; state:puzzle_play | 힌트 달라고 했지 정답 달라고 안 했어. 그 차이가 재밌는 거야. |
| MM-KO-D1032 | HEIR | close; state:cooking_activity | 이거 몇 인분이야? 우리 집에서는 숫자로 주문해서 잘 몰라. |
| MM-KO-D1033 | FRUGAL | close; state:meal_at_home | 오늘은 집에서 먹자. 네가 요리하면 남은 식재료는 내가 구조할게. |
| MM-KO-D1034 | BUTLER | staff; state:player_cooking | 주방은 사용 가능하십니다. 저희도 긴장을 늦추지 않겠습니다. |
| MM-KO-D1035 | ARTIST | close; state:art_activity | 잘 그리려고 하지 말고 네가 보고 싶은 걸 그려. 수익은 오늘 안 계산해도 돼. |
| MM-KO-D1036 | SCHOLAR | close; state:reading_activity | 읽다 이해 안 되면 표시해 둬. 모르는 게 있어야 다음 장을 읽지. |
| MM-KO-D1037 | SECRETARY | staff; state:personal_day | 오늘의 목표는 아무 목표도 달성하지 않는 것으로 기록하겠습니다. |

---

### 2.18 친구와 재회

`trigger: social.friend_reunion` · 10개 · 조건: 실제 오랜 친구 재회

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D1038 | FRIEND | close | 야 목소리는 똑같네. 경호원이 생겨서 좀 당황했을 뿐이야. |
| MM-KO-D1039 | FRIEND | close; state:old_shared_meal | 예전에 우리 밥값 반씩 냈잖아. 오늘도 반씩 낼 거야. 메뉴는 내가 정한다. |
| MM-KO-D1040 | FOUNDER | close | 너 돈 좀 벌었다더니 뉴스로 근황을 듣게 됐더라. |
| MM-KO-D1041 | CAPITAL | close | 옛날에 네가 하겠다고 한 일 기억해. 실제로 해냈구나. |
| MM-KO-D1042 | FRUGAL | close | 오랜만이다. 네 자산 목록 말고 네 얘기부터 해. |
| MM-KO-D1043 | SCHOLAR | close | 다시 만나기까지 걸린 시간만큼 이야기가 많겠지. 천천히 해. |
| MM-KO-D1044 | HEIR | close | 옛날 사진 찾았다. 우리가 그렇게 진지하게 머리 모양을 골랐다는 게 믿기지 않아. |
| MM-KO-D1045 | FRIEND | close; state:past_failure_shared | 그때 진짜 힘들었지. 오늘 웃으면서 말할 수 있어서 좋다. |
| MM-KO-D1046 | ARTIST | close | 너한테 성공 축하한다는 말은 나중에 할게. 일단 보고 싶었어. |
| MM-KO-D1047 | FRIEND | close; state:old_contact_kept | 번호 안 바꿨더라. 이건 사업 확장 목록에 없었나 봐? |

---

### 2.19 첫 만남과 호감

`trigger: social.adult_first_interest` · 10개 · 조건: 성인 양측, 적절한 상황 및 실제 상호 관심

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D1048 | CAPITAL | state:mutual_interest | 아까 대화 즐거웠어. 다음엔 회의실 아닌 곳에서 보자. |
| MM-KO-D1049 | ELEGANT | state:mutual_interest | 오늘 당신이 웃는 걸 보니 계약서 밖에서도 만날 이유가 생겼군요. |
| MM-KO-D1050 | ENGINEER | state:mutual_interest | 저기 혹시 다음에도 만날 수 있을까요? 연구 협업 말고요. 그러니까 그냥요. |
| MM-KO-D1051 | SCHOLAR | state:mutual_interest | 이야기가 아직 안 끝난 것 같은데, 다음에 이어서 할래요? |
| MM-KO-D1052 | HEIR | state:mutual_interest | 나랑 밥 먹을래? 아무것도 사 줄 필요 없고 그냥 같이 먹자. |
| MM-KO-D1053 | FRUGAL | state:mutual_interest | 시간 되면 산책하자. 거창한 건 없는데 얘기할 건 있어. |
| MM-KO-D1054 | MATH | state:mutual_interest | 나 보통 약속 하나 잡는 데 오래 안 걸리는데 이번엔 문장을 다섯 번 고쳤어. |
| MM-KO-D1055 | FOUNDER | state:mutual_interest | 다음에 또 보자. 나 오늘 명함 두고 간 게 아니라 일부러 안 꺼냈어. |
| MM-KO-D1056 | ARTIST | state:mutual_interest | 다음엔 내가 좋아하는 장소를 보여 줄게. 너도 한 곳 골라 줘. |
| MM-KO-D1057 | LUXURY | state:mutual_interest | 오늘 분위기 좋았어. 스타일 말고 너 자체가 마음에 들었어. |

---

### 2.20 데이트 신청과 준비

`trigger: social.date_plan` · 10개 · 조건: 성인 연인 또는 상호 동의한 데이트 계획

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D1058 | CAPITAL | partner | 금요일 저녁 비웠어. 이상하게 이 일정은 수익률을 계산하고 싶지 않네. |
| MM-KO-D1059 | ENGINEER | partner | 데이트 장소 골랐어요. 과학관 휴관일도 확인했어요. 발전했죠? |
| MM-KO-D1060 | HEIR | partner | 식당 예약했어. 이번엔 식당만 예약했어. 칭찬해 줘. |
| MM-KO-D1061 | ELEGANT | partner | 이번 약속의 승자는 당신이 정하시죠. 저는 디저트를 선택하겠습니다. |
| MM-KO-D1062 | SCHOLAR | partner | 산책할까? 오늘은 결론이 안 나는 얘기도 좋을 것 같아. |
| MM-KO-D1063 | FRUGAL | partner | 비 오는 날이라 집에서 먹을 걸 준비했어. 너 오면 따뜻하게 데울게. |
| MM-KO-D1064 | MATH | partner | 같이 있고 싶은 시간이 늘어나는데 일정은 유한해. 이건 좀 곤란한 문제야. |
| MM-KO-D1065 | FOUNDER | partner | 내 매장은 안 갈 거야. 직원들이 나 쉬는 꼴도 좀 봐야지. |
| MM-KO-D1066 | LUXURY | partner | 오늘 예쁘게 입어. 사진도 찍고 네가 좋아하는 거 먹자. |
| MM-KO-D1067 | ARTIST | partner | 오늘은 목적지 정하지 말자. 길에 뭐가 있는지 보면서 걷고 싶어. |

---

### 2.21 데이트 중 엉뚱한 대화

`trigger: social.date_active` · 10개 · 조건: 실제 성인 데이트 진행 중, 가벼운 분위기

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D1068 | CAPITAL | partner | 메뉴판 마지막까지 읽어. 내가 투자 검토할 때보다 네가 더 신중해. |
| MM-KO-D1069 | ENGINEER | partner | 여기 조명 구조 되게 흥미로운데. 아 맞다, 사람 보고 말해야지. |
| MM-KO-D1070 | SCHOLAR | partner | 내가 너무 설명했지? 오늘은 네가 얘기하고 내가 들을게. |
| MM-KO-D1071 | HEIR | partner | 작은 케이크 하나 골랐어. 직원분이 몇 명이 먹냐고 묻는 거야. 우리 둘인데. |
| MM-KO-D1072 | ELEGANT | partner | 오늘 당신이 고른 와인이 제 선택보다 낫군요. 이 사실은 비밀로 합시다. |
| MM-KO-D1073 | FRUGAL | partner | 계산은 내가 할게. 네가 지난번에 산 커피 기억하고 있어. |
| MM-KO-D1074 | MATH | partner | 우리 사진 열 장 찍었는데 네가 고른 건 첫 번째야. 표본 추가의 의미를 모르겠다. |
| MM-KO-D1075 | FOUNDER | partner | 내가 식당에서 직원 동선 보는 거 걸렸지? 직업병이다. 미안. |
| MM-KO-D1076 | LUXURY | partner | 자꾸 휴대폰 보면 내가 그 휴대폰이랑 데이트하는 줄 알겠어. |
| MM-KO-D1077 | ARTIST | partner | 잠깐만. 지금 네 표정 너무 좋아. 그림으로 기억해 둘게. |

---

### 2.22 선물과 기념일

`trigger: social.gift` · 10개 · 조건: 실제 선물 전달 또는 기념일, 관계 검증

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D1078 | CAPITAL | partner; state:gift_received | 내가 전에 말했던 거 기억했네. 가격은 안 물어볼게. |
| MM-KO-D1079 | ENGINEER | partner; state:gift_received | 이거 제가 갖고 싶었던 거예요! 근데 포장지까지 이렇게 예쁘면 못 뜯겠는데요. |
| MM-KO-D1080 | HEIR | partner; state:gift_sent | 이번 선물은 정말 작아. 주머니에 들어가. 차량 등록증 아니야. |
| MM-KO-D1081 | FRUGAL | partner; state:gift_received | 손편지까지 썼네. 편지 값은 영수증에 안 나오더라. |
| MM-KO-D1082 | MATH | partner; state:anniversary | 우리가 처음 만난 지 딱 일 년이야. 윤년 계산은 하지 말자. 오늘은. |
| MM-KO-D1083 | ELEGANT | partner; state:anniversary | 경쟁에서 이긴 날보다 당신과 처음 만난 날을 더 선명하게 기억합니다. |
| MM-KO-D1084 | BUTLER | staff; state:gift_prepared | 선물을 준비했습니다. 카드의 문장은 직접 쓰셔야 의미가 있습니다. |
| MM-KO-D1085 | LUXURY | close; state:gift_consult | 그 사람이 좋아하는 걸 사. 네 취향을 증여하는 날이 아니야. |
| MM-KO-D1086 | SECRETARY | staff; state:anniversary_reminder | 기념일 알림입니다. 이 알림을 받았다는 사실은 굳이 자랑하지 않으셔도 됩니다. |
| MM-KO-D1087 | ARTIST | partner; state:gift_received | 잘 간직할게. 물건도 그렇고 네가 나를 생각했다는 것도. |

---

### 2.23 애정과 신뢰

`trigger: social.affection` · 10개 · 조건: 실제 성인 연인, 상호 애정 및 적절한 친밀도

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D1088 | CAPITAL | partner | 밖에서 내가 누구랑 싸웠든 너한테까지 이기고 싶진 않아. |
| MM-KO-D1089 | ENGINEER | partner | 너한테 잘 보이고 싶어서 이상한 실험까지 할 뻔했어. 그냥 좋아한다고 하면 되더라. |
| MM-KO-D1090 | HEIR | partner | 오늘은 돈 얘기 하지 말자. 나 좋아하는 이유가 더 궁금해. |
| MM-KO-D1091 | ELEGANT | partner | 사람들 앞에서야 경쟁을 즐기지만, 당신 앞에서는 조금 느슨해져도 좋겠어요. |
| MM-KO-D1092 | FRUGAL | partner | 오늘 힘들었지? 밥부터 먹어. 나머지는 내일 생각해도 돼. |
| MM-KO-D1093 | SCHOLAR | partner | 너랑 있으면 내가 모르는 걸 인정하는 게 덜 어렵다. |
| MM-KO-D1094 | MATH | partner | 내가 설명할 수 없는 감정도 있다는 걸 너한테 배웠어. 꽤 근사한 발견이야. |
| MM-KO-D1095 | FOUNDER | partner | 오늘 진짜 보고 싶었어. 가게 문 닫는 시간이 이렇게 기다려질 줄 몰랐다. |
| MM-KO-D1096 | LUXURY | partner | 나한테는 잘 꾸민 모습만 보여 줄 필요 없어. 편하게 와. |
| MM-KO-D1097 | ARTIST | partner | 네가 아무것도 이루지 않은 날의 표정도 좋아해. |

---

### 2.24 연인 간 경쟁

`trigger: social.partner_rivalry` · 10개 · 조건: 실제 성인 연인과 경제적 경쟁 사건

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D1098 | CAPITAL | partner; state:shared_bid_rivalry | 너랑 입찰 경쟁을 한다고 해서 오늘 저녁을 취소할 생각은 없어. |
| MM-KO-D1099 | ELEGANT | partner; state:partner_overtake | 당신이 앞서 가셨군요. 축하합니다. 다음번 축하는 제가 받겠습니다. |
| MM-KO-D1100 | FOUNDER | partner; state:nearby_competing_store | 우리 매장 옆에 네 매장 들어온다는 거 직원들한테 들었어. 진짜야? |
| MM-KO-D1101 | ENGINEER | partner; state:own_tech_competes | 내 기술이 네 제품이랑 경쟁하게 됐어. 결과는 공개 자료로 같이 보자. |
| MM-KO-D1102 | MATH | partner; state:shared_rank_competition | 순위를 다투는 거랑 관계를 다투는 거는 다른 게임이라고 합의하자. |
| MM-KO-D1103 | HEIR | partner; state:shared_bid_rivalry | 우리 서로 양보 안 하면 제일 좋아하는 사람은 매도자겠다. |
| MM-KO-D1104 | FRUGAL | partner; state:price_war | 가격을 낮추는 건 사업 전략인데 저녁 식사까지 할인하자는 건 아니야. |
| MM-KO-D1105 | SCHOLAR | partner; state:business_disagreement | 우리 둘의 이해관계가 다르다는 사실을 인정하는 것부터 시작하자. |
| MM-KO-D1106 | SECRETARY | staff; state:partner_rival_meeting | 배우자분 회사와 협상 일정이 잡혔습니다. 개인 일정과 구분해 놓겠습니다. |
| MM-KO-D1107 | CAPITAL | partner; state:own_competitive_win | 오늘은 내가 이겼어. 네가 화나면 케이크는 두 조각 사 갈게. |

---

### 2.25 질투·소외·일정 충돌

`trigger: social.partner_conflict` · 10개 · 조건: 실제 관계 갈등, 감정 표현 및 대화 가능

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D1108 | CAPITAL | partner; state:missed_date | 보고서가 중요한 건 알아. 나도 중요한 일정으로 잡아 주면 좋겠어. |
| MM-KO-D1109 | ENGINEER | partner; state:own_work_overrun | 미안, 또 실험 때문에 늦었어. 끝나는 시간을 약속했어야 했는데. |
| MM-KO-D1110 | HEIR | partner; state:gift_instead_of_time | 선물은 고마운데 오늘은 네가 오는 줄 알았어. |
| MM-KO-D1111 | ELEGANT | partner; state:public_attention_conflict | 사람들이 당신에게 관심을 갖는 것과 제가 서운한 건 동시에 사실일 수 있습니다. |
| MM-KO-D1112 | MATH | partner; state:missed_date | 시간이 없다는 말은 이해해. 근데 내 시간이 없어지는 것도 같이 생각해 줘. |
| MM-KO-D1113 | FRUGAL | partner; state:spending_conflict | 네가 산 게 싫은 게 아니라 우리끼리 정한 계획이 바뀐 게 싫은 거야. |
| MM-KO-D1114 | SCHOLAR | partner | 누가 옳은지 증명하기 전에 서로 무슨 말을 하는지부터 확인하자. |
| MM-KO-D1115 | FOUNDER | partner; state:work_life_conflict | 나도 가게 일 안 놓이는 거 알아. 그래도 집에선 우리 일도 있잖아. |
| MM-KO-D1116 | LUXURY | partner; state:privacy_conflict | 나한테 얘기하기 전에 다른 사람들이 알게 된 건 좀 속상해. |
| MM-KO-D1117 | ARTIST | partner | 지금은 농담으로 넘기고 싶지 않아. 진지하게 들어 줘. |

---

### 2.26 화해와 경계

`trigger: social.reconciliation` · 10개 · 조건: 실제 갈등 후 대화, 상대 의사 검증

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D1118 | CAPITAL | partner | 이해했어. 내가 협상하듯 말한 건 잘못이야. 다음엔 먼저 물어볼게. |
| MM-KO-D1119 | ENGINEER | partner | 사과할게. 변명부터 준비해 왔는데 그거부터 잘못한 것 같아. |
| MM-KO-D1120 | HEIR | partner | 미안. 선물로 끝내지 않을게. 내가 해야 할 일부터 말해 줘. |
| MM-KO-D1121 | ELEGANT | partner | 당신에게 이기는 데 몰두하다가 중요한 것을 잃을 뻔했군요. |
| MM-KO-D1122 | FRUGAL | partner | 사과는 받았어. 약속은 다음에 지키는 걸로 확인하자. |
| MM-KO-D1123 | SCHOLAR | partner | 서로에게 필요한 게 달랐네. 다시 이야기해 줘서 고마워. |
| MM-KO-D1124 | MATH | partner | 내 논리가 맞아도 내 태도가 틀릴 수 있어. 이번에는 그랬어. |
| MM-KO-D1125 | FOUNDER | partner | 오늘은 문 닫고 왔어. 얘기하자. 안 풀리면 조금 더 듣고. |
| MM-KO-D1126 | LUXURY | partner | 우리 둘만의 시간은 사진 찍지 않아도 기억에 남아. |
| MM-KO-D1127 | ARTIST | partner | 급하게 괜찮다고 말하지 않아도 돼. 우리 천천히 다시 맞춰 보자. |

---

### 2.27 청혼과 결혼

`trigger: social.commitment` · 10개 · 조건: 성인 상호 동의, 실제 청혼 또는 혼인 상태별 분기

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D1128 | CAPITAL | partner; state:own_proposal | 너와 미래를 같이 계획하고 싶어. 이번 제안서에는 기한도 수익률도 없어. |
| MM-KO-D1129 | ENGINEER | partner; state:own_proposal | 결혼해 줄래? 반지 규격을 세 번 확인했는데 대사는 아직도 떨리네. |
| MM-KO-D1130 | HEIR | partner; state:own_proposal | 내가 가진 것보다 너랑 함께 만들 게 궁금해. 같이 살래? |
| MM-KO-D1131 | ELEGANT | partner; state:own_proposal | 평생 경쟁해도 좋겠습니다. 가끔은 같은 편도 되어 주시겠어요? |
| MM-KO-D1132 | SCHOLAR | partner; state:own_proposal | 답을 정해 놓고 묻고 싶지 않아. 충분히 생각해 줘. |
| MM-KO-D1133 | FRUGAL | partner; state:own_proposal | 둘이서 살고 싶어. 작은 집이어도 좋고 큰 집이면 청소는 나눠 하자. |
| MM-KO-D1134 | MATH | partner; state:own_proposal | 어떤 증명도 없이 확신하는 건 드문데, 이번에는 그래. |
| MM-KO-D1135 | SECRETARY | staff; state:marriage_confirmed | 결혼을 축하드립니다. 이번 일정만큼은 대리 참석이 불가능했습니다. |
| MM-KO-D1136 | LEGAL | staff; state:marriage_planning | 함께 사는 계획과 재산 계약을 따로 논의하시면 됩니다. 서로의 의사가 중요합니다. |
| MM-KO-D1137 | BUTLER | staff; state:wedding_complete | 두 분의 새로운 생활을 축하드립니다. 집안의 식탁이 더 따뜻해지겠군요. |

---

### 2.28 배우자 일상

`trigger: social.married_daily` · 10개 · 조건: 실제 성인 배우자와 일상

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D1138 | CAPITAL | spouse | 아침에 나한테도 인사해. 시장 개장 전에 내가 먼저 일어났잖아. |
| MM-KO-D1139 | HEIR | spouse | 자기야 우유 없어. 부동산은 많은데 우유는 없어. |
| MM-KO-D1140 | ENGINEER | spouse | 건조기 설명서 읽었어. 이제 설명서 없이도 옷을 줄일 수 있을 것 같아. 아. |
| MM-KO-D1141 | MATH | spouse | 장보기 목록에 토마토가 세 번 나와. 하나의 토마토가 세 번 필요한 건지 세 개가 필요한 건지 알려 줘. |
| MM-KO-D1142 | FRUGAL | spouse | 불 끄고 나와. 우리가 발전소 지분을 갖고 있는지는 중요하지 않아. |
| MM-KO-D1143 | FOUNDER | spouse | 오늘 저녁 내가 할게. 배달시키는 데도 경영 능력은 필요하거든. |
| MM-KO-D1144 | ELEGANT | spouse | 외부 행사에선 당신을 회장님이라 부르지만 집에서는 설거지 순번이 있습니다. |
| MM-KO-D1145 | SCHOLAR | spouse | 내 책 어디 뒀어? 아니, 서재를 정리했다는 말이 이럴 때 가장 무서워. |
| MM-KO-D1146 | LUXURY | spouse | 옷은 내가 골라 줄게. 세탁물은 네가 골라서 분류해. |
| MM-KO-D1147 | ARTIST | spouse | 오늘 집에 꽃이 예쁘더라. 덕분에 아침을 좀 오래 봤어. |

---

### 2.29 부부의 자산과 공동 계획

`trigger: social.household_finance` · 10개 · 조건: 실제 성인 배우자와 재정 논의

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D1148 | CAPITAL | spouse | 우리 개인 자산과 공동 비용을 따로 적자. 싸울 이유를 줄이는 투자야. |
| MM-KO-D1149 | FRUGAL | spouse | 공동 생활비가 충분하면 각자 돈은 각자 계획대로 쓰면 되잖아. |
| MM-KO-D1150 | HEIR | spouse; state:joint_purchase_discussion | 집 하나를 같이 고르자. 집 두 채를 각자 사는 건 이번 계획이 아니래. |
| MM-KO-D1151 | CFO | staff; state:household_budget_requested | 생활비 보고서입니다. 두 분의 개인 포트폴리오 수익률 대결표는 아닙니다. |
| MM-KO-D1152 | LEGAL | staff; state:joint_contract_review | 공동 구매의 명의와 부담액을 확인해 주십시오. 결혼 축하 메시지는 계약서가 아닙니다. |
| MM-KO-D1153 | SCHOLAR | spouse | 돈을 쓰는 목적이 서로 다를 수 있지. 기준을 같이 만들어 보자. |
| MM-KO-D1154 | MATH | spouse; state:budget_mismatch | 총합은 맞는데 내역이 안 맞아. 우리가 합의한 숫자를 다시 보자. |
| MM-KO-D1155 | FOUNDER | spouse | 우리 집은 본사 아니야. 식탁에서 실적 발표 안 해도 돼. |
| MM-KO-D1156 | ELEGANT | spouse | 당신의 재산이 제 자랑인 것과 그것이 제 재산인 것은 별개입니다. |
| MM-KO-D1157 | SECRETARY | staff; state:joint_approval_pending | 공동 결재 대기입니다. 두 분께 각각 확인을 요청했습니다. |

---

### 2.30 이별·재회·전 연인

`trigger: social.former_partner` · 10개 · 조건: 성인 전 연인, 적절한 상황 및 공개 정보만

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D1158 | CAPITAL | ex; state:rank_overtake_public | 오랜만이야. 네가 요즘 잘한다는 건 순위표로 알았어. 축하해. |
| MM-KO-D1159 | ELEGANT | ex; state:own_rank_overtake | 제가 먼저 올라갔습니다. 안부를 순위 발표에 맞춰 보내는 버릇은 못 고쳤군요. |
| MM-KO-D1160 | ENGINEER | ex; state:consented_contact | 잘 지냈어? 예전에 추천해 준 책 아직 갖고 있어. |
| MM-KO-D1161 | FRUGAL | ex; state:consented_contact | 네가 행복하면 됐지. 연락은 불편하면 안 해도 돼. |
| MM-KO-D1162 | SCHOLAR | ex; state:consented_contact | 함께했던 시간이 틀렸다고 생각하지 않아. 다만 지금은 다른 길을 가는 거지. |
| MM-KO-D1163 | HEIR | ex; state:public_reunion | 오랜만이다. 오늘은 각자 친구들 만나러 온 거니까 편하게 있어. |
| MM-KO-D1164 | FOUNDER | ex; state:public_business_meeting | 이건 회사 간 계약이니까 조건만 보고 이야기하자. |
| MM-KO-D1165 | MATH | ex; state:consented_contact | 끝난 관계에도 좋은 기억이 남는다는 걸 알았어. 그걸 다시 시작한다는 뜻으로 말한 건 아니야. |
| MM-KO-D1166 | LUXURY | ex; state:public_reunion | 잘 어울리는 모습이네. 진심으로 잘 지내길 바랐어. |
| MM-KO-D1167 | ARTIST | ex; state:consented_contact | 옛날 사진을 정리했어. 예쁜 장면은 여전히 예쁘더라. |

---

### 2.31 가족 단체 채팅

`trigger: family.chat` · 10개 · 조건: 실제 가족 구성·채팅 활성화

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D1168 | NEXTGEN | parent; state:adult_child | 가족 채팅방 이름에 홀딩스 붙이는 거 반대합니다. |
| MM-KO-D1169 | CAPITAL | spouse | 여기선 읽었으면 답장을 해 줘. 결재 대기 상태 표시가 없잖아. |
| MM-KO-D1170 | HEIR | spouse | 가족 사진에 왜 회사 로고가 붙어 있어? 원본 보내 줘. |
| MM-KO-D1171 | NEXTGEN | parent; state:adult_child | 가족회의 안건이 왜 사업보고서처럼 열두 페이지예요? |
| MM-KO-D1172 | BUTLER | staff; state:family_group_member | 식사 시간 변경을 안내드립니다. 이번에는 참석 여부만 회신해 주시면 됩니다. |
| MM-KO-D1173 | SECRETARY | staff; state:family_group_member | 가족 채팅에 결재 문서를 올리셨습니다. 업무 채널로 옮기겠습니다. |
| MM-KO-D1174 | FRUGAL | spouse | 이번 주는 밖에서 안 먹는 날 하나 만들자. 우리 집 식탁도 이용률이 있어야지. |
| MM-KO-D1175 | NEXTGEN | parent; state:adult_child | 오늘은 엄마 아빠 말고 그냥 사람 둘이랑 밥 먹는 느낌이면 좋겠어요. |
| MM-KO-D1176 | MATH | spouse | 생일 케이크 초의 개수는 금융 정보처럼 기밀 처리해 줘. |
| MM-KO-D1177 | NEXTGEN | parent; state:adult_child | 가족끼리 안건 채택하지 말고 그냥 영화 하나 고르면 안 돼요? |

---

### 2.32 자녀 교육과 생활

`trigger: family.education` · 10개 · 조건: 실제 자녀 교육 사건, 학생은 연애 불가

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D1178 | NEXTGEN | parent; state:adult_child | 성적표 말고 제가 만든 프로젝트도 봐 주세요. 그쪽이 더 오래 걸렸거든요. |
| MM-KO-D1179 | SCHOLAR | colleague; state:education_review | 흥미를 가진 과목과 성적이 좋은 과목이 다를 수 있습니다. 둘 다 기록하죠. |
| MM-KO-D1180 | ENGINEER | colleague; state:student_project | 이 질문은 좋네요. 답을 알려 주기보다 실험부터 해 보게 합시다. |
| MM-KO-D1181 | NEXTGEN | parent; state:adult_child | 공부방을 사 달라고 한 건 책상 있는 방 하나였는데요. |
| MM-KO-D1182 | SECRETARY | staff; state:tutor_search | 선생님 후보를 조사했습니다. 본인이 원하는 공부 방식도 확인해야 합니다. |
| MM-KO-D1183 | NEXTGEN | parent; state:adult_child | 부모님 돈으로 학교 다니는 건 감사해요. 시험을 대신 볼 수는 없지만요. |
| MM-KO-D1184 | FRUGAL | spouse; state:education_budget_discussion | 교육비는 쓰자. 근데 교재를 읽기 전에 서점부터 인수할 필요는 없어. |
| MM-KO-D1185 | SCOUT | staff; state:aptitude_review | 검사 점수만으로 진로를 확정하기 어렵습니다. 관심 분야도 같이 보겠습니다. |
| MM-KO-D1186 | NEXTGEN | parent; state:adult_child | 이번에 제가 고른 수업은 조금 어려워요. 그래도 끝까지 들어 보려고요. |
| MM-KO-D1187 | MATH | colleague; state:student_project | 틀린 풀이에도 생각이 들어 있습니다. 어디에서 갈라졌는지 같이 찾아보죠. |

---

### 2.33 성인 자녀의 가업 거부

`trigger: family.career_independence` · 10개 · 조건: 실제 성인 자녀의 진로 선택·가업 논의

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D1188 | NEXTGEN | parent | 저는 제 이름으로 이력서를 써 보고 싶어요. 부모님 기업명이 맨 위에 안 나오는 걸로. |
| MM-KO-D1189 | NEXTGEN | parent; state:philosophy_choice | 철학을 공부하고 싶어요. 투자 회수 기간은 아직 모릅니다. |
| MM-KO-D1190 | CAPITAL | spouse; state:child_independent_career | 우리 애가 경영을 안 한다면 후임을 구하면 되지. 애를 채용 공고로 보지는 말자. |
| MM-KO-D1191 | NEXTGEN | parent; state:own_job_offer | 면접 붙었어요! 부모님 회사는 아니에요. 그래서 더 기뻐요. |
| MM-KO-D1192 | HEIR | spouse; state:child_independent_career | 나도 처음엔 상속 말고 뭐가 하고 싶은지 몰랐어. 우리 애는 알면 좋겠다. |
| MM-KO-D1193 | NEXTGEN | parent; state:own_startup_plan | 창업은 하고 싶은데 제 사업계획서를 제가 쓰고 싶어요. |
| MM-KO-D1194 | SECRETARY | staff; state:successor_declined | 후계자 후보 명단을 수정하겠습니다. 가족 명단은 그대로입니다. |
| MM-KO-D1195 | NEXTGEN | parent; state:art_career | 미술을 할래요. 제 그림을 첫날 전부 사 가지는 말아 주세요. |
| MM-KO-D1196 | SCHOLAR | close; state:career_advice_requested | 자녀가 네가 생각한 것과 다른 선택을 한다면, 그것도 교육의 결과일 수 있어. |
| MM-KO-D1197 | NEXTGEN | parent | 부모님은 부모님 시대의 주인공이잖아요. 저도 제 시대를 살아보고 싶어요. |

---

### 2.34 자녀 창업과 경쟁

`trigger: family.child_business` · 10개 · 조건: 실제 성인 자녀의 독립 기업·공개 경쟁

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D1198 | NEXTGEN | parent; state:own_startup_launched | 법인 설립했어요. 가족 채팅방에 제 홍보 글을 한 번만 올려도 되죠? |
| MM-KO-D1199 | NEXTGEN | parent; state:own_first_profit | 첫 흑자예요! 엄마 아빠한테는 작겠지만 저한테는 엄청 커요. |
| MM-KO-D1200 | CAPITAL | spouse; state:child_overtake_public | 우리 애가 이번에 우리보다 성장률이 높대. 기쁘고 기분 나쁘고 둘 다야. |
| MM-KO-D1201 | NEXTGEN | parent; state:own_competing_product | 부모님 제품과 고객층이 겹치더라고요. 먼저 말씀드리는 게 나을 것 같았어요. |
| MM-KO-D1202 | CFO | staff; state:child_company_competes | 시장 보고서에 가족 호칭을 넣지 않았습니다. 객관적인 비교를 위해서입니다. |
| MM-KO-D1203 | NEXTGEN | parent; state:own_rank_overtake | 이번 달 순위 봤어요? 축하받고 싶은데 가족회의가 무서워요. |
| MM-KO-D1204 | FOUNDER | spouse; state:child_company_competes | 애한테 잘하라고 했는데 우리 매장 손님까지 데려오라고 한 건 아니었거든. |
| MM-KO-D1205 | LEGAL | staff; state:family_deal_proposed | 가족 간 거래도 다른 거래처럼 조건을 검토하겠습니다. 설날과는 무관합니다. |
| MM-KO-D1206 | NEXTGEN | parent; state:own_fundraise_success | 다른 투자자에게 투자를 받았어요. 이번엔 진짜 제 발표를 듣고 결정한 거예요. |
| MM-KO-D1207 | NEXTGEN | parent; state:own_startup_struggles | 생각보다 어렵네요. 정답 말고 부모님도 어떻게 버텼는지 듣고 싶어요. |

---

### 2.35 가족 재산과 상속

`trigger: family.succession_review` · 10개 · 조건: 실제 가족·승계 또는 상속 계획 검토

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D1208 | LEGAL | staff | 가족 관계와 기업 의결권을 분리해서 검토하겠습니다. 이름표가 주식은 아닙니다. |
| MM-KO-D1209 | NEXTGEN | parent; state:adult_child | 기업을 물려받는 것 말고 부모님이 건강하게 오래 있는 것도 좋은 선택지인데요. |
| MM-KO-D1210 | CAPITAL | spouse | 계획은 미리 세워 두자. 우리 자녀가 숫자 때문에 서로 미워하지 않았으면 좋겠어. |
| MM-KO-D1211 | CFO | staff | 유동성 계획을 함께 확인하겠습니다. 큰 자산을 보유했다고 현금 의무가 자동으로 해결되지는 않습니다. |
| MM-KO-D1212 | NEXTGEN | parent; state:adult_child | 제가 맡고 싶은 역할과 실제 잘할 수 있는 역할부터 얘기하고 싶어요. |
| MM-KO-D1213 | SECRETARY | staff; state:succession_meeting | 승계 회의 자료입니다. 이번에는 참석자들이 가족이라는 사실도 잊지 않겠습니다. |
| MM-KO-D1214 | HEIR | spouse | 우리도 상속받아 봤잖아. 다음 세대는 준비된 상태로 받았으면 좋겠어. |
| MM-KO-D1215 | SCHOLAR | close; state:legacy_discussion | 돈과 이름을 남기는 일과 선택할 자유를 남기는 일은 다를 수 있어. |
| MM-KO-D1216 | NEXTGEN | parent; state:adult_child | 형제끼리 돈을 나누는 얘기 전에 각자 원하는 삶부터 이야기하면 좋겠어요. |
| MM-KO-D1217 | LEGAL | staff; state:succession_plan_approved | 계획을 보존했습니다. 실제 이전은 정해진 절차와 시점에서만 발생합니다. |

---

### 2.36 직원과 가족의 경계

`trigger: office.family_boundary` · 10개 · 조건: 실제 가족·직원 업무 범위 조율

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D1218 | SECRETARY | staff | 가족분의 개인 요청은 본인의 동의를 확인한 뒤 일정에 넣겠습니다. |
| MM-KO-D1219 | BUTLER | staff; state:family_household_request | 가족분께서는 방을 직접 꾸미고 싶다고 하셨습니다. 저희는 필요한 부분만 돕겠습니다. |
| MM-KO-D1220 | LEGAL | staff; state:family_business_request | 가족분의 요청도 회사 규정에 따라 검토해야 합니다. 친족 관계는 별도 결재권이 아닙니다. |
| MM-KO-D1221 | NEXTGEN | parent; state:adult_child | 제 친구들한테까지 비서를 통해 연락하지 말아 주세요. 제가 연락할게요. |
| MM-KO-D1222 | CAPITAL | spouse; state:private_schedule_request | 내 일정은 나한테 직접 물어봐. 네 비서에게 나랑 약속 잡지 말고. |
| MM-KO-D1223 | CFO | staff; state:household_business_mix | 가족 여행 비용을 법인 장부에서 분리했습니다. 명칭이 연수라고 달라지진 않습니다. |
| MM-KO-D1224 | SECRETARY | staff; state:family_direct_contact_needed | 배우자분께서 직접 연락을 원하십니다. 이번 업무는 회장님 본인에게 배정하겠습니다. |
| MM-KO-D1225 | FRIEND | close; state:assistant_contact | 야 너한테 밥 먹자고 했더니 비서실에서 가능한 시간 세 개 보내 줬어. |
| MM-KO-D1226 | SECURITY | staff; state:privacy_request | 공개 행사 관련 일정은 안내할 수 있지만 개인의 사생활은 확인 대상이 아닙니다. |
| MM-KO-D1227 | BUTLER | staff | 저희가 집을 관리하더라도 집안의 대화는 두 분의 몫입니다. |

---

### 2.37 사교 모임과 연회

`trigger: social.formal_gathering` · 10개 · 조건: 실제 참석·행사 및 인물 관계

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D1228 | ELEGANT | any | 오늘은 경쟁자를 만나도 악수부터 합니다. 계산기는 저녁이 끝난 다음에. |
| MM-KO-D1229 | BUTLER | staff | 식순은 준비했습니다. 회장님께서 즉석에서 신규 사업 발표만 안 하시면 됩니다. |
| MM-KO-D1230 | HEIR | close | 여기 누가 제일 부자야? 아니, 누구랑 친해질까 해서가 아니라 자리 찾으려고. |
| MM-KO-D1231 | FRIEND | close | 다들 명함 교환하는데 나만 디저트 두 번 받았어. 오늘 수확 좋다. |
| MM-KO-D1232 | CAPITAL | rival | 저쪽 테이블에 경쟁사 CEO가 있네. 그냥 밥 먹는 날도 있어야지. |
| MM-KO-D1233 | ARTIST | any; state:art_event | 여기서는 작품 얘기를 해 주세요. 저도 오늘은 시세표를 닫아 놨습니다. |
| MM-KO-D1234 | SCHOLAR | any; state:academic_event | 연회에서도 질문을 받을 줄 몰랐습니다. 답은 내일 정리해서 보내죠. |
| MM-KO-D1235 | SECRETARY | staff; state:event_running_late | 행사 종료 예정 시각이 지났습니다. 대화가 모두 투자 건으로 변하고 있습니다. |
| MM-KO-D1236 | LUXURY | close | 오늘 가장 비싼 옷이 가장 멋있다는 보장은 없더라. 다행이지? |
| MM-KO-D1237 | FOUNDER | close | 내가 명함 가져오랬지 카탈로그 가져오랬냐. 직원들 진짜 열심히 한다. |

---

### 2.38 부유함에 지친 날

`trigger: social.quiet_day` · 10개 · 조건: 실제 휴식 선택 또는 자발적 감정 대화

| ID | 화자 | 조건 | 대사 |
|---|---|---|---|
| MM-KO-D1238 | FRIEND | close | 아무것도 안 하는 날도 하루야. 너한테 설명하려니까 이상하다. |
| MM-KO-D1239 | CAPITAL | partner | 오늘 수치가 어땠는지 말 안 해도 돼. 같이 좀 있자. |
| MM-KO-D1240 | BUTLER | staff | 따뜻한 음료를 준비하겠습니다. 다른 요청은 없으셔도 됩니다. |
| MM-KO-D1241 | SECRETARY | staff; state:rest_requested | 휴식 시간을 비워 두었습니다. 빈칸을 오류로 처리하지 않겠습니다. |
| MM-KO-D1242 | FRUGAL | close | 하루 쉬었다고 평생 벌어 둔 게 사라지진 않아. |
| MM-KO-D1243 | ARTIST | close | 요즘 네 눈에는 예쁜 게 많이 보이니, 아니면 값이 많이 보이니? |
| MM-KO-D1244 | SCHOLAR | close | 목표가 없는 시간에 떠오르는 생각도 귀한 거야. |
| MM-KO-D1245 | ENGINEER | close | 오늘은 저도 실험 안 하려고요. 실패 기록이랑 노는 기록은 다른 거니까요. |
| MM-KO-D1246 | HEIR | close | 그냥 옛날처럼 편한 옷 입고 만나자. 장소 내가 고를게. |
| MM-KO-D1247 | NEXTGEN | parent; state:adult_child | 오늘은 일 말고 옛날 얘기 들려주세요. 제가 모르는 시절 이야기요. |

---

## 3. 선택형 사건

선택지는 NPC 반응 및 검토 화면 연결을 의미한다. 결과 확정은 실제 게임 모듈에서 수행한다.

### MM-KO-E081 — 비서의 첫날

**트리거:** `office.first_hire`  
**조건:** 첫 개인 비서 계약 완료, 해당 비서가 화자.

> SECRETARY: 안녕하십니까. 오늘부터 개인 일정을 담당하겠습니다.
> SECRETARY: 먼저 업무 범위를 정해 주시겠습니까?
> SECRETARY: '제가 귀찮아하는 모든 것'은 직무 기술서로 조금 어렵습니다.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 일정과 예약만 부탁해. | SECRETARY: 좋습니다. 업무시간과 연락 방법을 먼저 합의하겠습니다. | `open_staff_scope` |
| 2. 투자 기회도 조사해 줘. | SECRETARY: 조사 업무의 범위와 필요한 전문 인력을 함께 검토하겠습니다. | `open_command_review` |
| 3. 나 대신 출근도 해 줘. | SECRETARY: 대표님이 안 계신 대표 직책의 운영 방식은 별도 논의가 필요합니다. | `none` |

---

### MM-KO-E082 — 전부 긴급

**트리거:** `office.queue_overflow`  
**조건:** 비서실 업무가 실제 처리능력을 초과, 긴급 분류 다수.

> SECRETARY: 결재함에 긴급 업무가 쌓였습니다.
> SECRETARY: 가장 먼저 해야 할 일을 지정해 주십시오.
> CFO: 예산 신청서까지 모두 빨간색이라 어느 것이 위험인지 모르겠습니다.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 현금과 기한 기준으로 정렬해. | SECRETARY: 지급 기한과 업무 영향을 기준으로 우선순위를 재검토하겠습니다. | `open_priority_review` |
| 2. 사람을 더 뽑자. | CFO: 채용비와 실제 필요한 업무량을 먼저 비교하겠습니다. | `open_staffing_review` |
| 3. 그럼 긴급보다 위에 초긴급을 만들어. | SECRETARY: 새 색상을 추가해도 사람의 손은 두 개입니다. | `none` |

---

### MM-KO-E083 — 할 일이 없는 날

**트리거:** `office.queue_empty`  
**조건:** 실제 비서실 대기 업무 없음.

> SECRETARY: 오늘 남은 업무는 없습니다.
> SECRETARY: 결재함도 비었습니다.
> SECRETARY: 이 보고를 받으시자마자 새로운 지시를 내리실 것 같아 걱정됩니다.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 오늘은 다들 쉬어. | SECRETARY: 휴식 일정을 검토하겠습니다. 긴급 연락망은 유지하겠습니다. | `open_rest_schedule` |
| 2. 나도 쉬어야지. | SECRETARY: 좋은 결정입니다. 그 결정을 별도 프로젝트로 만들지는 않겠습니다. | `none` |
| 3. 아 맞다, 게임회사 하나 만들까? | SECRETARY: 방금까지 완벽한 하루였습니다. | `open_business_review` |

---

### MM-KO-E084 — 비서에게 비서를

**트리거:** `office.staffing_review`  
**조건:** 실제 비서실 처리량 부족, 인력 검토 요청.

> SECRETARY: 제 업무를 분담할 인력이 필요합니다.
> CFO: 증원 비용을 산출했습니다.
> SECRETARY: 제가 대표님을 돕고, 새 직원이 저를 돕는 구조입니다. 대표님이 새 직원을 직접 관리하시면 다시 원점입니다.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 비서실에 채용권을 주자. | SECRETARY: 예산과 채용 권한 범위를 확인하겠습니다. | `open_delegation_settings` |
| 2. 업무를 먼저 줄이자. | CFO: 불필요한 정기 보고와 중복 절차를 검토하겠습니다. | `open_workload_review` |
| 3. 비서의 비서의 비서까지 채용하면 되겠네. | SECRETARY: 그 구조에서 업무를 하는 사람의 위치부터 찾아야겠습니다. | `none` |

---

### MM-KO-E085 — 면담을 신청한 배우자

**트리거:** `office.spouse_appointment`  
**조건:** 실제 배우자가 면담 요청 또는 비서를 통한 일정 조율, 현재 관계 안정.

> SECRETARY: 배우자분께서 저녁 약속을 요청하셨습니다.
> CAPITAL: 네 비서한테 물어봤더니 다음 주에 가능하대.
> CAPITAL: 내가 너희 회사 거래처였으면 좀 더 빨리 만나 줬을까?

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 오늘 저녁은 비워 줘. | SECRETARY: 기존 일정 변경 가능성을 확인하겠습니다. | `open_calendar_review` |
| 2. 나한테 직접 전화하면 되잖아. | CAPITAL: 그래. 그래서 지금 직접 말하고 있잖아. | `none` |
| 3. 사업 제안서를 제출해 봐. | CAPITAL: 제안 내용은 밥 먹기. 투자 기간은 두 시간. 위험 요인은 네가 안 오는 것. | `none` |

---

### MM-KO-E086 — 경호팀의 편의점 출동

**트리거:** `office.small_errand`  
**조건:** 실제 경호팀 동행 소규모 외출, 안전한 일상.

> SECURITY: 차량과 동행 인력을 확인했습니다.
> FRIEND: 우리 과자 사러 가는 거 맞지?
> SECURITY: 예. 현재 작전명은 간식입니다.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 같이 먹을 것도 사자. | SECURITY: 감사합니다. 근무 교대 후에 먹겠습니다. | `open_shopping` |
| 2. 걸어서 가면 안 돼? | SECURITY: 상황에 맞는 도보 이동 계획을 확인하겠습니다. | `open_travel_plan` |
| 3. 편의점을 사면 이동할 필요 없지 않아? | FRIEND: 네가 말하는 편의점은 항상 부동산이 되는구나. | `none` |

---

### MM-KO-E087 — 휴가 신청서

**트리거:** `office.staff_leave`  
**조건:** 직원의 실제 휴가 요청 및 대체 인력 조율.

> BUTLER: 휴가를 신청하고 싶습니다.
> SECRETARY: 대체 인력을 확인하는 중입니다.
> BUTLER: 제가 돌아올 때까지 회장님께서 직접 리모컨을 찾으셔야 할 수도 있습니다.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 물론이지. 푹 쉬어. | BUTLER: 감사합니다. 돌아와서 여행 이야기를 들려 드리겠습니다. | `open_leave_approval` |
| 2. 대체 인력부터 확인하자. | SECRETARY: 필요한 직무와 근무시간을 확인하겠습니다. | `open_staffing_review` |
| 3. 리모컨 위치는 알려 주고 가. | BUTLER: 소파 오른쪽입니다. 가끔 왼쪽으로 이주합니다. | `none` |

---

### MM-KO-E088 — 스카우터의 스카우트

**트리거:** `office.staff_offer`  
**조건:** 실제 스카우터가 외부 채용 제안 수신, 본인 공개 동의.

> SCOUT: 외부에서 채용 제안이 왔습니다.
> SCOUT: 이번에는 제가 인재 보고서에 들어간 모양입니다.
> CFO: 보상과 근무 조건을 재검토할 수 있습니다.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 원하는 조건이 뭐야? | SCOUT: 제가 성장할 수 있는 역할과 연구할 시간부터 이야기하고 싶습니다. | `open_contract_review` |
| 2. 네 결정 존중할게. | SCOUT: 감사합니다. 아직 결정한 것은 아니지만 솔직히 이야기할 수 있어 좋습니다. | `none` |
| 3. 누가 널 스카우트했는데? 내가 그 회사 사게. | CFO: 회장님, 이직 제안 하나를 인수합병으로 해결하시는 건 비용이 큽니다. | `none` |

---

### MM-KO-E089 — 직원의 생일

**트리거:** `office.staff_birthday`  
**조건:** 직원 생일 정보 공유 동의, 실제 생일.

> SECRETARY: 오늘은 제 생일입니다. 일정표에 직접 입력했습니다.
> BUTLER: 작은 케이크를 준비할 수 있습니다.
> SECRETARY: 축하 인사가 결재 요청으로 이어지지 않는 날이면 충분합니다.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 생일 축하해! | SECRETARY: 감사합니다. 오늘은 그 말씀만으로도 좋습니다. | `none` |
| 2. 케이크를 준비하자. | BUTLER: 취향과 인원을 확인하겠습니다. | `open_gift_review` |
| 3. 연봉도 한 살씩 올려 줄까? | SECRETARY: 생일과 연봉 협상을 한 번에 해결할 수 있다면 매달 생일이었으면 좋겠습니다. | `none` |

---

### MM-KO-E090 — 집 안에서 길을 잃다

**트리거:** `life.estate_visit`  
**조건:** 대형 저택 실제 방문, 친밀한 친구의 길 찾기 사건.

> FRIEND: 나 화장실 가려고 나왔는데 지금 도서관 앞이야.
> BUTLER: 안내하겠습니다. 현재 계신 층을 알려 주십시오.
> FRIEND: 그것도 모르겠어.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 직접 데리러 갈게. | FRIEND: 그래. 네 집에서 너 만나기 어렵다는 게 말이 되냐. | `none` |
| 2. 집사에게 안내 부탁해. | BUTLER: 손님과 연락해 위치를 확인하겠습니다. | `open_household_task` |
| 3. 안내 지도 만들자. | BUTLER: 훌륭합니다. 방문객용 안내부터 검토하겠습니다. | `open_facility_review` |

---

### MM-KO-E091 — 빈 방의 정체

**트리거:** `life.estate_room_plan`  
**조건:** 실제 사용하지 않는 저택 공간, 시설 확장 검토.

> BUTLER: 사용하지 않는 공간이 있습니다.
> ENGINEER: 연구실로 쓰면 안 될까요?
> CFO: 빈 방 하나의 운명이 수백억 규모로 바뀌고 있습니다.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 작은 서재로 만들자. | BUTLER: 도서 보관과 이용 목적에 맞는 배치를 검토하겠습니다. | `open_facility_review` |
| 2. 연구실 비용부터 조사해. | ENGINEER: 장비를 필수와 선택으로 구분해서 견적을 내겠습니다. | `open_research_review` |
| 3. 그냥 비워 둬. | CFO: 빈 공간을 빈 공간으로 유지하는 안입니다. 비용이 마음에 듭니다. | `none` |

---

### MM-KO-E092 — 전용기 대신 기차

**트리거:** `social.travel_choice`  
**조건:** 실제 여행 수단 선택 가능, 전용기 보유 또는 이용 가능.

> FRIEND: 이번엔 기차 타고 가면 안 돼?
> SECRETARY: 해당 노선의 시간표를 확인할 수 있습니다.
> FRIEND: 너랑 창밖 보면서 과자 먹고 싶다고. 항공기 실적 보고서 말고.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 좋아, 기차로 가자. | SECRETARY: 좌석과 이동 시간을 검토하겠습니다. | `open_travel_plan` |
| 2. 편한 이동 수단을 비교해 줘. | SECRETARY: 소요 시간과 비용을 구분해서 보여 드리겠습니다. | `open_travel_compare` |
| 3. 전용기에 기차 객실을 설치할까? | FRIEND: 아니, 내가 기차를 타고 싶다니까 왜 비행기를 개조해. | `none` |

---

### MM-KO-E093 — 품절의 충격

**트리거:** `life.sold_out`  
**조건:** 실제 품절 상품 조회, 구매 실패.

> LUXURY: 그 상품은 품절이야.
> SECRETARY: 중고 매물과 다음 입고 일정은 확인할 수 있습니다.
> LUXURY: 세계 최고의 부자가 매진 버튼 하나에 멈추는 장면, 귀하네.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 중고 시장을 알아봐. | SECRETARY: 가격과 상태를 비교해서 보고하겠습니다. | `open_resale_market` |
| 2. 다음 입고를 기다릴게. | LUXURY: 좋아. 기다리는 것도 수집의 일부지. | `open_wishlist` |
| 3. 회사를 인수하면 재고가 생기나? | SECRETARY: 생산과 소유권은 별개입니다. 우선 상품 하나를 구하는 편이 빠르겠습니다. | `none` |

---

### MM-KO-E094 — 경매장의 부부

**트리거:** `life.auction_partner`  
**조건:** 동일 경매에 성인 배우자가 실제 경쟁 입찰, 공동 자금 아닌 각자 예산.

> CAPITAL: 저 작품 네가 입찰한 거였어?
> CAPITAL: 나도 마음에 들더라.
> BUTLER: 두 분 모두에게 같은 벽면을 추천해 드린 제 실수일지도 모르겠습니다.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 한 명만 입찰하자. | CAPITAL: 좋아. 누가 얼마나 원하는지 먼저 얘기하자. | `open_bid_review` |
| 2. 각자 한도 내에서 경쟁하자. | CAPITAL: 동의해. 집에 가서 결과로 싸우지는 말자. | `open_auction` |
| 3. 그럼 다음 그림도 같이 사자. | BUTLER: 벽면 면적부터 확인하겠습니다. | `none` |

---

### MM-KO-E095 — 수집품 보험

**트리거:** `life.collection_insurance`  
**조건:** 실제 고가 컬렉션 보유 및 보호 검토 가능.

> CFO: 소장품 가치가 커졌습니다.
> BUTLER: 보관 조건도 다시 확인해야 합니다.
> FRUGAL: 너 물건 살 때는 번개처럼 빠르더니 관리 얘기 나오니까 갑자기 명상하네.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 보험과 보관 비용을 알아봐. | CFO: 보장 범위와 비용을 조사하겠습니다. | `open_asset_protection_review` |
| 2. 전시부터 정리하자. | BUTLER: 물건별 보관 환경과 전시 가능 공간을 검토하겠습니다. | `open_collection_review` |
| 3. 내가 집에 있으면 안전하지 않아? | FRUGAL: 네가 집에 있을 때 물건이 더 늘어난다는 문제가 있지. | `none` |

---

### MM-KO-E096 — 만남 뒤에 남은 명함

**트리거:** `social.adult_interest`  
**조건:** 성인 두 사람 상호 관심, 직속 고용·교육 권력관계 없음, 연락 동의.

> ELEGANT: 오늘 대화가 인상적이었습니다.
> ELEGANT: 다음에는 투자 이야기 없이 만나고 싶군요.
> ELEGANT: 물론 당신이 원하신다면요.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 좋아, 식사하자. | ELEGANT: 기쁘군요. 가능한 시간을 같이 정하죠. | `open_date_plan` |
| 2. 친구로 지내고 싶어. | ELEGANT: 좋습니다. 좋은 대화 상대를 잃고 싶지는 않으니까요. | `none` |
| 3. 아직은 생각해 볼게. | ELEGANT: 편하게 결정하세요. 답을 재촉하지 않겠습니다. | `none` |

---

### MM-KO-E097 — 데이트의 피치덱

**트리거:** `social.date_pitch`  
**조건:** 실제 성인 연인 데이트, 화자 엔지니어가 준비한 발표 자료.

> ENGINEER: 오늘 데이트 계획을 준비했어요.
> ENGINEER: 장소별 이동 거리와 장점이 정리돼 있어요.
> ENGINEER: 제목은 '데이트 최적화 제안서'인데 검토해 주실래요?

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 첫 장만 보여 줘. 나머진 산책하면서. | ENGINEER: 네! 슬라이드는 나중에 같이 웃으면서 봐요. | `none` |
| 2. 네가 제일 가고 싶은 데 가자. | ENGINEER: 그럼 과학관이요. 아, 식당도 예약할게요. | `open_date_plan` |
| 3. 투자 설명회 끝나면 데이트 시작이야? | ENGINEER: 발표 질의응답은 생략할게요. 저도 놀고 싶어요. | `none` |

---

### MM-KO-E098 — 명품이 아닌 선물

**트리거:** `social.simple_gift`  
**조건:** 성인 연인에게 실제 작은 선물 전달 완료.

> FRUGAL: 네가 전에 좋아한다고 한 과자를 샀어.
> FRUGAL: 그냥 생각나서.
> FRUGAL: 명품 상자에 넣지는 않았어. 먹기 어렵잖아.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 나 이거 진짜 좋아해. | FRUGAL: 알아. 다음에도 생각나면 사 올게. | `none` |
| 2. 같이 먹자. | FRUGAL: 그럴 줄 알고 두 개 샀지. | `none` |
| 3. 영수증도 선물로 줄 거야? | FRUGAL: 그건 내가 간직할게. 추억의 가격은 정확히 알아야지. | `none` |

---

### MM-KO-E099 — 기념일 알림

**트리거:** `social.anniversary`  
**조건:** 실제 성인 연인 기념일 임박, 공유 캘린더 동의.

> SECRETARY: 두 분의 기념일이 다가옵니다.
> CAPITAL: 이번에는 비서가 아니라 네가 먼저 기억해 줬으면 했는데.
> CAPITAL: 그래도 기억하려는 노력은 인정할게.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 내가 직접 준비할게. | CAPITAL: 좋아. 비싼 것보다 네가 고른 게 궁금해. | `open_date_plan` |
| 2. 같이 계획하자. | CAPITAL: 그러자. 이번에는 서로 일정부터 맞추자. | `open_date_plan` |
| 3. 기념일을 월간 정기 결재로 넣어 줘. | SECRETARY: 기념일의 발생 주기와 회장님의 결재 주기가 다릅니다. | `none` |

---

### MM-KO-E100 — 데이트 중 시장 폭락

**트리거:** `social.date_market_alert`  
**조건:** 실제 성인 데이트 중 공개 시장 급락, 양측 경제활동 확인.

> CAPITAL: 휴대폰 알림이 울렸네.
> CAPITAL: 시장이 꽤 크게 움직이는 모양이야.
> CAPITAL: 긴급한 포지션이면 먼저 확인하자. 아니면 저녁부터 먹고.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 위험한 포지션만 확인할게. | CAPITAL: 좋아. 필요한 조치를 끝내고 다시 얘기하자. | `open_risk_report` |
| 2. 오늘은 위임한 팀에게 맡길래. | CAPITAL: 이미 맡긴 범위를 확인하고 휴대폰은 내려놓자. | `open_delegation_review` |
| 3. 시장한테 데이트 중이라고 말해 줘. | CAPITAL: 시장이 네 약속을 존중해 주면 우리 결혼기념일도 공휴일로 지정하자. | `none` |

---

### MM-KO-E101 — 애인이 경쟁 매장을 열다

**트리거:** `social.partner_competing_store`  
**조건:** 성인 연인 양측이 동일 상권 실제 경쟁 점포 보유.

> FOUNDER: 야, 우리 매장 바로 근처에 네 매장이 생겼어.
> FOUNDER: 오픈 행사 풍선 색깔도 예쁘더라.
> FOUNDER: 내가 질투하는 건 풍선이 아니라 고객 수야.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 사업은 사업이지. 저녁은 같이 먹자. | FOUNDER: 좋아. 오늘 서로 매장 리뷰는 안 보는 거다. | `none` |
| 2. 상권 데이터를 비교해 보자. | FOUNDER: 공개된 자료로만 비교하자. 우리 직원들한테 내부 숫자는 안 묻기. | `open_market_research` |
| 3. 풍선 색부터 바꿔 줄까? | FOUNDER: 아니, 고객이 풍선 먹으러 오는 거 아니거든. | `none` |

---

### MM-KO-E102 — 사과의 가격

**트리거:** `social.reconcile_gift`  
**조건:** 성인 연인 실제 갈등, 선물 제안은 있으나 관계 회복 미확정.

> HEIR: 내가 늦어서 미안해.
> HEIR: 선물을 사 왔는데 이걸로 끝낼 생각은 없어.
> HEIR: 네가 뭐 때문에 속상했는지 제대로 듣고 싶어.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 오늘 약속이 중요했어. | HEIR: 알겠어. 다음부터 일정을 비울 때 내가 먼저 확인할게. | `none` |
| 2. 선물은 나중에 열자. | HEIR: 그래. 지금은 우리 얘기부터 하자. | `none` |
| 3. 조금 시간을 갖고 싶어. | HEIR: 알겠어. 연락하고 싶을 때 알려 줘. | `none` |

---

### MM-KO-E103 — 청혼의 문장

**트리거:** `social.proposal`  
**조건:** 성인 연인 실제 청혼 이벤트, 상호 관계 진전 가능, 응답 전.

> CAPITAL: 나랑 결혼할래?
> CAPITAL: 이 질문은 네가 어떤 순위에 있든 같았을 거야.
> CAPITAL: 사업 계획처럼 답을 빨리 달라고 하지는 않을게.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 나도 함께하고 싶어. | CAPITAL: 고마워. 앞으로의 생활을 같이 계획하자. | `open_mutual_commitment` |
| 2. 조금 생각할 시간이 필요해. | CAPITAL: 물론이지. 네가 편하게 결정할 때까지 기다릴게. | `none` |
| 3. 나는 지금 관계가 좋아. | CAPITAL: 알겠어. 네가 원하는 관계를 존중할게. | `none` |

---

### MM-KO-E104 — 혼인 계약과 결혼식

**트리거:** `social.wedding_plan`  
**조건:** 실제 성인 양측 혼인 계획, 법률고문 고용 및 상담.

> LEGAL: 결혼식 준비와 재산 관련 합의는 별도로 진행합니다.
> CAPITAL: 알겠어. 오늘은 꽃 색깔부터 고르자.
> SECRETARY: 두 분이 모두 승인해야 하는 항목을 따로 정리하겠습니다.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 작고 조용한 결혼식이 좋아. | SECRETARY: 양측의 초청 명단과 장소를 조율하겠습니다. | `open_wedding_plan` |
| 2. 성대한 연회를 열자. | SECRETARY: 예산과 참석자의 일정부터 확인하겠습니다. | `open_wedding_plan` |
| 3. 법률고문도 축가 불러 줘. | LEGAL: 제 전문 분야는 조항입니다. 음정에 대해서는 책임을 지기 어렵습니다. | `none` |

---

### MM-KO-E105 — 부부의 아침

**트리거:** `social.spouse_morning`  
**조건:** 성인 배우자, 가벼운 일상, 실제 공동 주거.

> HEIR: 자기야, 냉장고에 아무것도 없어.
> BUTLER: 장보기 목록을 확인하고 있습니다.
> HEIR: 아니, 어제 사 둔 내 푸딩만 없어졌어.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 내가 먹었어. 미안. | HEIR: 아 진짜? 그럼 오늘은 두 개 사자. | `none` |
| 2. 같이 사러 갈까? | HEIR: 좋아! 이번엔 푸딩만 사는 거야. | `open_shopping` |
| 3. 푸딩 공장을 인수해. | BUTLER: 식품 소매점 방문으로 우선 계획하겠습니다. | `none` |

---

### MM-KO-E106 — 전 연인의 순위 인사

**트리거:** `social.ex_rank_message`  
**조건:** 성인 전 연인, 연락 허용, 공개 순위 실제 역전.

> ELEGANT: 오랜만입니다. 잘 지내시나요?
> ELEGANT: 오늘 발표된 순위에서 당신보다 앞에 서게 되었군요.
> ELEGANT: 축하를 받으려고 연락한 것은 아닙니다. 절반 정도는요.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 축하해. 잘했네. | ELEGANT: 감사합니다. 당신에게 듣는 축하는 역시 특별하군요. | `none` |
| 2. 다음 발표 때 보자. | ELEGANT: 좋은 경쟁을 기대하겠습니다. | `none` |
| 3. 순위 알림만 끌게. | ELEGANT: 현명한 휴식이군요. 순위 자체는 계속 집계되겠지만요. | `open_notification_settings` |

---

### MM-KO-E107 — 철학과를 선택한 자녀

**트리거:** `family.philosophy_choice`  
**조건:** 성인 자녀가 실제 철학 진로 희망을 밝힘.

> NEXTGEN: 부모님, 저는 철학을 공부하고 싶어요.
> NEXTGEN: 가업은 제 꿈이 아닌 것 같아요.
> NEXTGEN: 제가 무엇을 중요하게 생각하는지 알아보고 싶어요.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 그래. 원하는 공부를 해 봐. | NEXTGEN: 감사해요. 나중에 제가 읽은 책도 같이 이야기해요. | `none` |
| 2. 진로와 생활 계획을 함께 생각해 보자. | NEXTGEN: 좋아요. 저도 현실적인 계획은 세우고 싶어요. | `open_education_review` |
| 3. 철학과가 있는 대학을 사 줄까? | NEXTGEN: 입학 원서를 낼 건데 주식 인수 계약서는 필요 없어요. | `none` |

---

### MM-KO-E108 — 자녀 회사의 첫 흑자

**트리거:** `family.child_first_profit`  
**조건:** 성인 독립 창업 자녀 실제 첫 흑자.

> NEXTGEN: 첫 흑자 냈어요!
> NEXTGEN: 이번 달은 제 회사가 스스로 직원 월급을 냈어요.
> NEXTGEN: 부모님이 옛날에 얼마나 기뻤을지 알겠어요.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 정말 잘했다. | NEXTGEN: 감사해요! 오늘은 직원들과 작은 파티 하려고요. | `none` |
| 2. 무슨 전략이 효과 있었어? | NEXTGEN: 공개할 수 있는 범위에서 설명해 드릴게요. 저도 정리해 보고 싶었어요. | `open_public_business_report` |
| 3. 회사 팔 생각은 없고? | NEXTGEN: 부모님, 저 방금 첫 흑자 냈다고 했어요. 좀 즐기면 안 돼요? | `none` |

---

### MM-KO-E109 — 가족 기업의 경쟁

**트리거:** `family.child_overtake`  
**조건:** 성인 자녀 기업이 실제 동일 시장에서 부모 기업 성과 지표 추월, 공시 확인.

> CFO: 경쟁사 실적이 발표됐습니다.
> NEXTGEN: 저희 회사도 이제 업계에서 조금 인정받는 것 같아요.
> CFO: 회장님, 이번 비교에서 해당 기업이 당사보다 앞섰습니다.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 기특하다. 전략을 다시 검토하자. | CFO: 시장 자료를 토대로 원인을 정리하겠습니다. | `open_strategy_review` |
| 2. 가족으로서 축하하고 경쟁자로서 대비할게. | NEXTGEN: 그게 제가 가장 듣고 싶었던 말이에요. | `none` |
| 3. 내가 너 키운 비용도 원가에 넣어라. | NEXTGEN: 그럼 양육비는 부모님 투자 활동으로 분류해 주세요. | `none` |

---

### MM-KO-E110 — 은퇴한 집사의 방문

**트리거:** `office.butler_reunion`  
**조건:** 실제 과거 집사 은퇴, 이후 자발적 재회.

> BUTLER: 오래간만에 방문했습니다.
> BUTLER: 이제는 손님으로 차를 마실 수 있군요.
> SECRETARY: 오늘은 제가 차를 가져오겠습니다.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 그동안 어떻게 지냈어? | BUTLER: 제 정원이 생각보다 손이 많이 갑니다. 그래도 즐겁습니다. | `none` |
| 2. 다시 와서 일하고 싶지는 않아? | BUTLER: 고맙습니다만 지금의 생활이 좋습니다. 가끔 인사 드리겠습니다. | `none` |
| 3. 오늘은 내가 차를 가져올게. | BUTLER: 영광입니다. 뜨거운 물은 조심하십시오. | `none` |

---

### MM-KO-E111 — 아무것도 없는 저녁

**트리거:** `social.quiet_evening`  
**조건:** 성인 연인 또는 배우자, 자발적 휴식, 실제 중대한 위기 없음.

> ARTIST: 오늘은 그냥 같이 앉아 있을까?
> ARTIST: 네가 무슨 목표를 세웠는지 말 안 해도 돼.
> ARTIST: 우리 둘 다 아무것도 안 하는 데에도 재능이 있으면 좋겠어.

| 선택 | NPC 반응 | effect_intent |
|---|---|---|
| 1. 좋아. 영화 한 편 보자. | ARTIST: 내가 하나 고를게. 마음에 안 들면 중간에 바꾸자. | `open_leisure_plan` |
| 2. 산책하고 싶어. | ARTIST: 그러자. 멀리 갈 필요는 없지. | `open_leisure_plan` |
| 3. 아무것도 안 하기 프로젝트를 시작한다. | ARTIST: 프로젝트 이름을 붙이는 순간 이미 실패했어. | `none` |

---

## 4. 장기 연속 서사

각 단계는 동일한 인물 또는 대상 ID로 실제 사건과 연결한다. 모든 단계의 도달을 보장하지 않는다. 앞 단계의 기억이 없으면 콜백은 발동하지 않는다.

### MM-KO-A19 — 비서실장의 두 번째 명함

**연결 조건:** 동일 비서 ID, 실제 고용과 승진, 자발적 퇴사 및 독립 창업 기록. 창업은 선택 결과가 아니라 실제 후속 사건..

| 단계 | 실제 발생 조건 | 콜백 대사 |
|---|---|---|
| 1 | 첫 계약 완료 | SECRETARY: 대표님 일정부터 제가 책임지겠습니다. 일정에 없는 사업은 미리 말씀해 주십시오. |
| 2 | 실제 업무 위임 확대 | SECRETARY: 저도 이제 업무를 배정할 사람이 필요하겠습니다. 대표님이 제게 하셨던 말을 제가 하고 있군요. |
| 3 | 실제 승진 확정 | SECRETARY: 명함을 바꿨습니다. 직책은 길어졌는데 보고서는 더 짧게 쓰겠습니다. |
| 4 | 자발적 독립 창업 의사 표명 | SECRETARY: 제 사업을 시작해 보고 싶습니다. 여기서 배운 것을 제가 직접 시험해 보겠습니다. |
| 5 | 실제 독립 기업 첫 직원 고용 | SECRETARY: 제 첫 직원이 채용됐습니다. 업무 범위를 정확히 쓰는 일이 이렇게 어려울 줄 몰랐습니다. |
| 6 | 퇴사 전 과부하 이력 및 독립 후 과부하 확인 | SECRETARY: 오늘 제 비서가 업무를 그만 추가하라고 했습니다. 이제야 대표님께 제가 왜 그렇게 들렸는지 알겠습니다. |

---

### MM-KO-A20 — 집사의 작은 정원

**연결 조건:** 동일 집사 ID, 고용·저택 정원·퇴직 및 재회 실제 이력.

| 단계 | 실제 발생 조건 | 콜백 대사 |
|---|---|---|
| 1 | 첫 집사 계약 | BUTLER: 저택을 맡겠습니다. 회장님이 편안히 쉬는 공간부터 만들겠습니다. |
| 2 | 실제 정원 개장 | BUTLER: 꽃이 피었습니다. 이번 프로젝트의 성과는 숫자보다 향기가 먼저 알려 주는군요. |
| 3 | 자발적 취미 공유 | BUTLER: 언젠가 제 작은 정원을 만들고 싶습니다. 면적은 지금보다 훨씬 작아도 됩니다. |
| 4 | 실제 은퇴 예정 통지 | BUTLER: 오랜 시간 함께했습니다. 후임에게 꽃의 이름까지 전해 두겠습니다. |
| 5 | 실제 개인 정원 조성 후 초대 | BUTLER: 제 정원에 오시겠습니까? 주차장은 한 대 분량입니다. 수행원은 식사를 따로 하셔야 할지도 모르겠습니다. |
| 6 | 재회 및 실제 방문 | BUTLER: 오늘은 제가 집주인이고 회장님은 손님입니다. 차를 드시겠습니까? 아, 여전히 제가 차를 내고 있군요. |

---

### MM-KO-A21 — 사랑은 공동 사업이 아니다

**연결 조건:** 동일 성인 연인 두 사람, 실제 첫 만남·관계 진전·사업 경쟁·합의 이력.

| 단계 | 실제 발생 조건 | 콜백 대사 |
|---|---|---|
| 1 | 상호 관심 확인 | CAPITAL: 다음엔 명함 없이 만나자. 네 회사가 아니라 네가 궁금해. |
| 2 | 상호 동의로 연애 시작 | CAPITAL: 우리 사귀는 건 투자 공시 안 해도 되지? 그냥 기쁘면 되는 거잖아. |
| 3 | 실제 경쟁 기업 관계 형성 | CAPITAL: 이번 시장에서 우리 둘이 경쟁하게 됐어. 미리 직접 얘기하고 싶었어. |
| 4 | 실제 경쟁 승패 공개 | CAPITAL: 오늘 결과는 결과대로 받아들이자. 예약해 둔 저녁은 취소하지 말고. |
| 5 | 실제 혼인 성립 | CAPITAL: 이제 가족이네. 기업집단 조직도는 각자 그대로 두자. |
| 6 | 실제 장기 공동생활 및 과거 경쟁 회상 | CAPITAL: 예전에 너랑 계약 협상 끝내고 케이크 먹던 날 기억나? 그때보다 우리가 서로를 더 잘 알게 된 것 같아. |

---

### MM-KO-A22 — 낙찰가보다 중요한 것

**연결 조건:** 동일 작품·작가·수집가 ID, 실제 구매 및 공개 작가 경력.

| 단계 | 실제 발생 조건 | 콜백 대사 |
|---|---|---|
| 1 | 실제 무명 작가 작품 매입 | ARTIST: 제 그림을 골라 주셨군요. 그림을 오래 봐 주시면 좋겠습니다. |
| 2 | 소장 작품 실제 전시 | BUTLER: 작품의 위치를 정했습니다. 오후에 빛이 가장 잘 드는 벽입니다. |
| 3 | 작가의 실제 경력 성장 및 공개 전시 | ARTIST: 이번에 첫 개인전을 열게 됐습니다. 그때 제 그림을 골라 주신 것 기억합니다. |
| 4 | 실제 작품 가격 상승 | LUXURY: 이제 그 작품을 찾는 사람이 많아졌네. 처음에는 가격을 보고 산 게 아니었잖아. |
| 5 | 실제 매입 제안 수신 | CFO: 매입 제안이 왔습니다. 보유 목적과 현재 제안가를 별도로 검토할 수 있습니다. |
| 6 | 계속 보유하고 작가와 재회 | ARTIST: 아직 걸려 있네요. 저 그림이 값이 오르기 전에도 좋아해 주신 분이 있다는 게 참 좋습니다. |

---

### MM-KO-A23 — 철학자의 집안

**연결 조건:** 동일 성인 자녀 ID, 진로 선택 및 실제 학술·취업 이력.

| 단계 | 실제 발생 조건 | 콜백 대사 |
|---|---|---|
| 1 | 실제 철학 전공 선택 | NEXTGEN: 전 철학과 가고 싶어요. 기업 가치 말고 다른 가치도 좀 공부해 볼래요. |
| 2 | 실제 학업 진행 | NEXTGEN: 이번 수업은 자유의지에 관한 거예요. 진로를 제가 골랐으니 실습은 이미 했네요. |
| 3 | 실제 졸업 | NEXTGEN: 졸업했어요. 제 전공이 부모님 기업의 사업부 목록에 없다는 사실이 좋습니다. |
| 4 | 실제 독립 연구 또는 취업 | NEXTGEN: 제 이름으로 일하게 됐어요. 크기는 작아도 제가 정한 일이에요. |
| 5 | 실제 공개 연구 또는 강의 성과 | NEXTGEN: 이번 강의에 부모님 오셔도 돼요. 후원자석 말고 일반 좌석도 있습니다. |
| 6 | 오래된 진로 갈등의 회상 및 친밀 관계 | NEXTGEN: 그때 제 선택을 들어 주셔서 감사해요. 저도 다른 사람의 선택을 듣는 어른이 되고 싶습니다. |

---

### MM-KO-A24 — 우리 집 경쟁사

**연결 조건:** 동일 성인 자녀·기업 ID, 실제 창업과 경쟁 결과.

| 단계 | 실제 발생 조건 | 콜백 대사 |
|---|---|---|
| 1 | 독립 창업 계획 공개 | NEXTGEN: 사업계획서를 작성했어요. 부모님 회사 로고는 빼고요. |
| 2 | 실제 창업 완료 | NEXTGEN: 제 법인이 생겼어요. 사업 실패하면 집에 못 오는 건 아니죠? |
| 3 | 실제 첫 흑자 | NEXTGEN: 이번 달은 직원 월급도 제 회사가 냈어요. 부모님께 자랑하고 싶었어요. |
| 4 | 실제 동일 산업 진출 | NEXTGEN: 시장이 겹치게 됐어요. 저희도 독립적인 사업체니까 조건대로 경쟁해요. |
| 5 | 실제 공개 실적 추월 | NEXTGEN: 이번에는 저희 회사가 앞섰어요. 축하랑 경영 전략 회의는 따로 할까요? |
| 6 | 장기 재회 및 실제 자녀 기업 후속 창업 인재 존재 | NEXTGEN: 저희 회사 출신 직원이 경쟁사를 만들었어요. 부모님이 그때 왜 표정이 복잡했는지 알겠네요. |

---

### MM-KO-A25 — 여행 가방 하나

**연결 조건:** 동일 친밀 친구, 실제 여행과 이후 회상.

| 단계 | 실제 발생 조건 | 콜백 대사 |
|---|---|---|
| 1 | 여행 제안 | FRIEND: 우리 둘이 놀러 가자. 직원 명단 말고 가방만 챙겨. |
| 2 | 실제 여행 계획 확정 | FRIEND: 숙소는 이 정도면 좋다. 건물 전체를 살 필요는 없어. |
| 3 | 실제 여행 시작 | FRIEND: 와, 너랑 같이 버스 타는 게 얼마 만이냐. 재밌네. |
| 4 | 실제 업무 알림을 위임 처리 | SECRETARY: 긴급한 업무는 지정된 담당자에게 배정했습니다. 여행 일정은 유지됩니다. |
| 5 | 실제 귀환 | FRIEND: 기념품 뭐 샀냐고? 같이 찍은 사진이면 됐지. |
| 6 | 이후 실제 재회 및 여행 회상 | FRIEND: 그때 여행 진짜 좋았다. 네가 돈 얘기 안 한 시간이 무려 이틀이나 됐잖아. |

---

### MM-KO-A26 — 가족 사진의 빈칸

**연결 조건:** 동일 가족 구성원, 실제 공동생활·독립·재회, 심각한 상실 제외.

| 단계 | 실제 발생 조건 | 콜백 대사 |
|---|---|---|
| 1 | 실제 가족 사진 촬영 | ARTIST: 사진 찍을 때는 서로 회사 직책 말고 이름을 불러 볼까? |
| 2 | 실제 성인 자녀 독립 | NEXTGEN: 저 이제 나가서 살려고요. 제 방은 그대로 안 둬도 돼요. |
| 3 | 실제 새 생활 적응과 연락 | NEXTGEN: 빨래를 직접 하니까 집사님이 얼마나 대단한 분인지 알겠어요. |
| 4 | 실제 가족 재회 약속 | CAPITAL: 다들 일정 맞춰서 만나자. 이번에는 회의록 안 남기는 걸로. |
| 5 | 실제 가족 식사 및 사진 | NEXTGEN: 엄마 아빠 오늘 표정 좋은데요. 증권 기사에 나올 사진 말고 가족 사진으로 찍어요. |
| 6 | 실제 오래된 사진 회상 | ARTIST: 여기 보세요. 그때와 지금이 많이 다르지만 웃는 표정은 그대로네요. |

---

## 5. 단체 대화 및 일상 회의

발화자 전원이 실제 참여할 수 있는 상황에서만 재생한다. 사건당 1회, 건너뛰기 가능. 채팅에 플레이어가 반드시 참여하는 것은 아니다.

### MM-KO-G33 — 비서실: 긴급의 등급

**조건:** 비서실 대기열 과부하, 실제 참석자와 역할.

**SECRETARY:** 모두 긴급으로 표시된 업무 목록입니다.

**CFO:** 이 가운데 실제 지급 기한이 있는 업무는 따로 정리했습니다.

**SCOUT:** 인재 채용도 급합니다.

**BUTLER:** 저녁 식사는 식기 전에 드셔야 합니다.

**SECRETARY:** 식사까지 긴급 목록에 올리면 회장님은 굶게 됩니다.

**SECURITY:** 이동 준비도 필요합니다.

**CFO:** 우선순위를 정하는 회의를 먼저 해야겠군요.

**SECRETARY:** 그 회의도 긴급으로 만들지는 마십시오.

---

### MM-KO-G34 — 개인 사무실: 자동화의 최종 단계

**조건:** 실제 개인 업무 위임 및 자동화 사용, 오류 없는 상태.

**SECRETARY:** 반복되는 예약 업무를 위임했습니다.

**CFO:** 정기 지출도 승인 범위 내에서 자동 처리됩니다.

**BUTLER:** 저택 유지 일정도 등록했습니다.

**SCOUT:** 인재 후보 보고서는 필요한 때만 보내겠습니다.

**SECRETARY:** 이제 회장님께서 하실 일은 중요한 결정을 내리는 것입니다.

**CFO:** 새 사업을 시작하는 것도 중요한 결정이긴 합니다.

**BUTLER:** 그 말씀은 회장님께 하지 않는 게 좋겠습니다.

**SECRETARY:** 이미 들으신 표정입니다.

---

### MM-KO-G35 — 비서실의 채용 공고

**조건:** 실제 비서실 증원 검토.

**SECRETARY:** 채용 공고를 작성했습니다.

**SCOUT:** 지원자에게 가장 중요한 역량이 뭘까요?

**CFO:** 여러 예산을 동시에 구분하는 능력입니다.

**BUTLER:** 서로 다른 회장님의 취향을 구분하는 능력입니다.

**SECURITY:** 갑작스러운 일정 변경에 대처하는 능력입니다.

**SECRETARY:** 신규 업무 제안을 정중히 거절하는 능력입니다.

**SCOUT:** 그 조건을 다 충족하는 사람을 찾으라고요?

**SECRETARY:** 그렇습니다. 저희도 그분을 기다리고 있습니다.

---

### MM-KO-G36 — 저택: 사라진 리모컨

**조건:** 실제 저택, 가벼운 생활 사건.

**CAPITAL:** 리모컨 어디 있어?

**BUTLER:** 소파 주변을 확인하겠습니다.

**HEIR:** 새 텔레비전 사면 리모컨도 같이 오잖아.

**CFO:** 기존 리모컨이 존재한다면 신규 구매는 비효율적입니다.

**SECRETARY:** 마지막 사용자를 확인하고 있습니다.

**NEXTGEN:** 그거 아빠 손에 있는데요.

**CAPITAL:** 아.

**BUTLER:** 금일 수색은 성공적으로 종료되었습니다.

---

### MM-KO-G37 — 경매: 한 집의 두 고객

**조건:** 배우자 및 경매 실제 중복 관심, 각자 자금 사용 가능.

**CAPITAL:** 나도 그 그림 마음에 들어.

**ELEGANT:** 저도요. 이 집의 취향이 상당히 일관적이군요.

**BUTLER:** 두 분 모두에게 같은 벽면을 추천했습니다.

**CFO:** 예산 한도를 따로 확인하겠습니다.

**CAPITAL:** 한 명이 사면 같이 볼 수 있는데 왜 우리가 경쟁하지?

**ELEGANT:** 그 한 명이 제가 되면 좋겠습니다.

**BUTLER:** 두 분께서 화목하게 논의하시는 모습을 기록하겠습니다.

**CFO:** 아직 입찰 버튼은 누르지 마십시오.

---

### MM-KO-G38 — 데이트: 예약 인원 두 명

**조건:** 성인 연인 데이트 및 수행원 일정 조율.

**SECRETARY:** 저녁 식사 예약을 확인했습니다.

**SECURITY:** 동행 인력을 배정했습니다.

**CAPITAL:** 둘이 밥 먹는 거 맞지?

**BUTLER:** 좌석은 두 분 몫만 준비하겠습니다.

**CAPITAL:** 좋아. 내가 네 옆에 앉아도 되겠네.

**SECRETARY:** 그 항목은 사전 결재가 필요하지 않습니다.

**FRIEND:** 뭐야, 데이트도 프로젝트 관리하냐?

**CAPITAL:** 이번 프로젝트는 다른 사람들 없이 진행할게.

---

### MM-KO-G39 — 친구 모임: 밥값

**조건:** 실제 친밀 친구 네 명 사교 모임.

**FRIEND:** 오늘은 내가 밥 살게.

**HEIR:** 괜찮아. 내가 내도 돼.

**FRUGAL:** 누구라도 먼저 결제하면 되는 일이다.

**CAPITAL:** 지난번엔 네가 샀으니까 내가 낼게.

**FRIEND:** 여기서 누가 돈이 없어서 계산 못 하는 거냐고.

**HEIR:** 사실 나는 지갑을 안 가져왔어.

**FRUGAL:** 돈이 없지는 않지만 결제는 못 하는 사례군.

**CAPITAL:** 다음에 커피 사. 오늘은 끝내자.

---

### MM-KO-G40 — 가족 단톡방: 오천 원의 투자

**조건:** 성인 자녀·배우자·가족 채팅, 소액 요청은 발화로만 처리.

**NEXTGEN:** 오늘 떡볶이 먹게 용돈 조금만 주세요.

**CAPITAL:** 너 이제 성인이잖아.

**NEXTGEN:** 아빠도 엄마한테 사업 자금 달라고 하잖아요.

**CAPITAL:** 그건 투자 제안이지.

**NEXTGEN:** 저도 소규모 소비 촉진 사업을 제안합니다.

**CFO:** 이 대화에는 관여하지 않겠습니다.

**FRUGAL:** 밥 먹고 들어와. 지원금은 집에서 이야기하자.

**NEXTGEN:** 역시 소비 사업은 인허가가 어렵네요.

---

### MM-KO-G41 — 가족 단톡방: 철학적 반대

**조건:** 실제 성인 자녀 철학 전공 및 가족 대화.

**NEXTGEN:** 자본주의와 자유에 관한 책을 읽고 있어요.

**CAPITAL:** 재밌어?

**NEXTGEN:** 네. 부모님의 인생을 다시 생각하게 됐어요.

**HEIR:** 뭐라고 생각했는데?

**NEXTGEN:** 가진 것이 많다고 자유로운 건 아니구나.

**SECRETARY:** 회장님, 오늘 남은 결재가 있습니다.

**CAPITAL:** 설명이 너무 빠르게 검증됐네.

**NEXTGEN:** 좋은 사례 연구 감사합니다.

---

### MM-KO-G42 — 부부: 냉장고 감사

**조건:** 실제 공동 주거, 가벼운 일상.

**HEIR:** 내 푸딩이 사라졌어.

**CAPITAL:** 마지막 재고가 하나였는데.

**BUTLER:** 냉장고를 확인했습니다.

**NEXTGEN:** 제가 먹었어요. 죄송해요.

**HEIR:** 다음부터 두 개 사자.

**CFO:** 제가 이 감사에 왜 참석했는지 궁금합니다.

**CAPITAL:** 회계 담당이라 불렀지.

**CFO:** 식품 재고의 실사는 집사님께 넘기겠습니다.

---

### MM-KO-G43 — 가문 경영: 자녀의 회사

**조건:** 성인 자녀 독립 창업 실제 발생, 가족 및 회사 정보 접근 검증.

**NEXTGEN:** 회사 설립했어요.

**CAPITAL:** 축하한다. 무슨 사업이야?

**NEXTGEN:** 부모님이 하시는 사업과 조금 겹쳐요.

**CFO:** 공개된 사업 분야를 확인했습니다.

**NEXTGEN:** 기업 경쟁은 기업끼리 하고 싶어요.

**CAPITAL:** 당연하지. 가족은 가족이고.

**HEIR:** 그러면 이번 주 저녁에는 축하 케이크를 사자.

**CFO:** 법인 비용으로 처리하지는 않겠습니다.

---

### MM-KO-G44 — 연회: 발표 금지

**조건:** 실제 사교 연회, 참석 인물 확인.

**BUTLER:** 오늘은 가벼운 친목 행사입니다.

**SCHOLAR:** 질문 하나만 하겠습니다.

**ENGINEER:** 저도 소개하고 싶은 기술이 있습니다.

**FOUNDER:** 나도 요새 새 사업 생각 중인데.

**CFO:** 제가 혹시 예산 심사를 위해 초대된 겁니까?

**SECRETARY:** 공식 발표 순서는 없습니다.

**ARTIST:** 그냥 음악 듣고 춤추면 안 돼요?

**BUTLER:** 마침내 오늘의 행사 목적에 맞는 제안이 나왔습니다.

---

### MM-KO-G45 — 여행: 휴가 중 결재

**조건:** 실제 휴가 및 정당한 권한 위임, 중대 위기 없음.

**SECRETARY:** 휴가 중 결재는 긴급 항목만 보내겠습니다.

**CAPITAL:** 내 것도 그렇게 설정했어.

**FRIEND:** 둘 다 휴대폰 좀 내려놔.

**CFO:** 정기 보고서는 귀환 후 열람 가능합니다.

**ENGINEER:** 박물관에서 새 아이디어가 떠올랐는데요.

**FRIEND:** 그것도 귀환 후 열람해.

**SECRETARY:** 개인 메모에 남기시고 신규 프로젝트는 등록하지 않겠습니다.

**CAPITAL:** 이 여행에서 가장 어려운 규칙이네.

---

### MM-KO-G46 — 비서실장 송별회

**조건:** 실제 자발적 퇴사·원만한 송별회.

**SECRETARY:** 그동안 감사했습니다.

**BUTLER:** 케이크를 준비했습니다.

**CFO:** 인수인계와 급여 정산을 확인했습니다.

**SCOUT:** 다음에는 스카우트 대상이 아니라 창업가로 만날 수도 있겠군요.

**SECRETARY:** 그러고 싶습니다.

**FRIEND:** 너도 나중에 비서한테 일 폭탄 던지면 웃기겠다.

**SECRETARY:** 그러지 않으려고 노력하겠습니다.

**BUTLER:** 그 말씀을 기념사진 뒤에 적어 두겠습니다.

---

### MM-KO-G47 — 집들이: 주차장과 집

**조건:** 실제 대형 저택 방문 및 친밀 친구들.

**FRIEND:** 나 지금 도착했어. 근데 어디 들어가?

**SECURITY:** 방문객 입구로 안내하겠습니다.

**HEIR:** 나는 차고부터 보고 싶어.

**LUXURY:** 나는 옷방.

**SCHOLAR:** 서재가 있으면 좋겠군요.

**BUTLER:** 모두 안내 가능합니다만 먼저 식사를 준비했습니다.

**FRIEND:** 이 집 견학 시간표부터 받아야겠다.

**SECURITY:** 오늘은 길을 잃지 않는 것만 목표로 하겠습니다.

---

## 6. 개발 연동 및 검수

| 우선순위 | 연결 범위 | 완료 기준 |
|---|---|---|
| P0 | V8.0 생활·상품·중고·주거 | 실제 상품, 소유권, 매물, 구매·판매 이력에 맞는 대사만 발생. 미구현 인물 관계는 비활성. |
| P1 | 공통 인물·친구·라이벌 | 기존 NPC ID 재사용, 실제 관계·만남·공개 정보에 맞는 메시지 선택. |
| P1 | 개인 비서실 | 고용·업무 상태·권한·일정·처리 결과가 일치. 과부하·휴가·이직 반영. |
| P2 | 성인 연애·결혼 | 상호 관심, 동의, 성인 연령 및 관계 단계 확인. 거절 존중, 결혼으로 자산 자동 이전 금지. |
| P2 | 성인 자녀·가족·세대 | 자녀 ID와 실제 진로·사업·재정·가족 관계 연결. 상속·혼인과 기업 지분은 독립 검증. |
| P2 | 저택·VIP·여행·사교 | 시설, 서비스, 초청, 참석 기록 확인. 미지원 기능은 비활성. |
| P2 | 장기 콜백·단체 대화 | 이전 사건 ID, 인물 동일성, 기억, 접근 권한, 현재 관계 확인. |

### 6.1 필수 테스트

1. 원본 ID 충돌 검사: 기존 VOL.01–02를 유지하고 모든 신규 상위 ID 및 하위 발화 ID를 고정한다. 하위 ID 형식은 VOL.02의 `.intro.1`, `.response.1`, `.choice.1` 등 규칙을 이어 사용한다. 연속 서사에는 `.stage.1`, 단체 대화에는 `.line.1` 등 안정적인 번호를 부여한다.
2. 관계 테스트: 성인 여부, 직접 권력관계, 연락 허용, 현재 연인·전 연인·배우자·친구의 구분. 실제로 없는 배우자와 자녀, 과거 고용 이력이 생성되지 않도록 검증한다.
3. 업무 위임: 비서 없는 플레이어에게 비서 발화가 발생하지 않고, 명령 처리와 실제 권한, 예산, 진행 상태가 일치해야 한다. 직원 퇴직 후 과거 권한을 유지하지 않는다.
4. 독립 NPC: 배우자와 성인 자녀가 독립 사업에서 실제로 경쟁할 수 있고, 순위와 경제적 변화는 결과에서 읽는다. 애정 상태가 경쟁 결과를 자동 변경하지 않는다.
5. 시간 진행: 하루·한 달·일 년·오 년 스킵을 검사한다. 일상 메시지 폭주 방지, 중요한 대화는 보관, 정기 보고와 개인 메시지를 분리. 장기 서사는 순서와 기억을 검증한다.
6. 반복 방지: VOL.01 기본 180게임일 쿨다운, 최근 20개 대사 및 전역 30일 제한을 적용한다. 고유 이벤트는 사건 인스턴스당 1회. 후보 부족 시 침묵 허용.
7. 거래·대화 분리: 농담 선택지로 자산·계약·부채·혼인 상태가 변경되지 않는다. 실제로 확인한 실행만 장부에 기록한다.
8. 오프라인 및 저장: 관계·메시지·기억·업무 권한·쿨다운을 저장 복원한다. 경제 시드와 대사 선택 난수를 분리한다. 구버전 데이터에는 없는 상태를 기본값으로 두고 사건을 억지로 생성하지 않는다.
9. 호칭과 캐스팅: 단체 장면에서 동일 NPC가 서로 다른 사람인 것처럼 말하지 않는지, 화자 수와 친족 관계, 성별 호칭, 직위, 직장/사적 말투를 확인한다. 각 인물별 취향과 평소 화법이 유지되도록 한다.
10. 로컬라이징과 접근성: 한국어 원문 및 ID를 별도 콘텐츠로 유지한다. 영어판은 후속 집필 대상. 대화창 스크롤, 선택지 터치 크기, 화면 확대, 장기 스킵 읽기 UI를 실기기에서 확인한다.

## 7. 다음 권 예고

VOL.04 — THE ACADEMY: 장학생, 천재 교수, 연구비, 기상천외한 발명, 대학 경쟁, 학술적 권위, 연구실 단체 채팅, 지식의 세대교체. 부모와 직원뿐 아니라 인재를 키우는 재미를 중심으로 확장한다.

**경제 엔진은 진지하게. 인간들은 제멋대로.**
