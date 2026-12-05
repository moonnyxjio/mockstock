# CAPITALISM & IDIOTS — 통합 원고 인덱스

자동 생성: `node tools/content/ci-index.js` (2026-12-05). 직접 고치지 않는다.

완료 기준은 넷이다. 앞 단계가 끝났다고 뒤 단계가 끝난 것이 아니다.

| 기준 | 뜻 | 확인 방법 |
|---|---|---|
| ① 원고 보존 | 받은 원고 파일을 한 글자도 바꾸지 않고 저장 | 업로드 원본과 바이트 비교, sha256을 팩에 기록 |
| ② 정적 검증 | 원고 인벤토리 표와 실제 파싱 수 일치, ID·문장 중복 없음, ID 연속 | `tools/content/ci-parse.js`, `tests/dialogue.test.js` |
| ③ 엔진 연동 | 화자와 발동 조건이 실제 게임 상태에 연결됨 | `js/dialogue.js`의 활성화 표, 자동 시험 |
| ④ 플레이테스트 | 사람이 실제로 플레이해 대사가 상황에 맞는지 확인 | 창립자 플레이 기록 — 자동 시험으로 대신하지 않는다 |

## 권별 상태

| 권 | 제목 | 파일 | sha256 | 독립 대사 | 사건 | 서사 | 단체 | NPC 발화 | ① 보존 | ② 정적 | ③ 연동 대사 | ④ 플레이 |
|---|---|---|---|---:|---:|---:|---:|---:|---|---|---:|---|
| VOL.01 | 기본 원고 | [dialogue-vol01.md](dialogue-vol01.md) | `4bc278eefef9` | 507 | 50 | 10 | 20 | 1027 | ○ | ○ | 56 | 미실시 |
| VOL.02 | WALL STREET | [dialogue-vol02.md](dialogue-vol02.md) | `7e41d31a5dd0` | 360 | 30 | 8 | 12 | 684 | ○ | ○ | 33 | 미실시 |
| VOL.03 | PRIVATE LIFE | [dialogue-vol03.md](dialogue-vol03.md) | `9e6c849a68c8` | 380 | 31 | 8 | 15 | 734 | ○ | ○ | 0 | 미실시 |
| VOL.04 | THE ACADEMY | [dialogue-vol04.md](dialogue-vol04.md) | `c0c8194b9aaa` | 296 | 30 | 8 | 14 | 636 | ○ | ○ | 0 | 미실시 |
| VOL.05 | POWER & LEGACY | [dialogue-vol05.md](dialogue-vol05.md) | `9d69b64ebf0b` | 296 | 30 | 8 | 12 | 620 | ○ | ○ | 0 | 미실시 |
| VOL.06 | THE MAD BILLIONAIRES | [dialogue-vol06.md](dialogue-vol06.md) | `ec5619509455` | 200 | 23 | 6 | 10 | 454 | ○ | ○ | 0 | 미실시 |
| VOL.07 | LOVE & CAPITAL | [dialogue-vol07.md](dialogue-vol07.md) | `8db9b9a04eb8` | 216 | 24 | 6 | 10 | 476 | ○ | ○ | 0 | 미실시 |
| VOL.08 | THE PERFECT SECRETARY | [dialogue-vol08.md](dialogue-vol08.md) | `34b2ca681c70` | 208 | 24 | 6 | 10 | 468 | ○ | ○ | 0 | 미실시 |
| 합계 | | | | **2463** | **242** | **60** | **103** | **5099** | | | **89** | |

ID 범위: 독립 대사 MM-KO-D0001–D2463, 사건 E001–E242, 서사 A01–A60, 단체 G01–G103 — 빈 번호·중복 없음. **다음 권은 D2464 · E243 · A61 · G104부터.**

## ③ 엔진 연동 — 연결된 트리거

연결되지 않은 트리거의 대사는 원고로 보존되고 비활성이다. 「연동」 대사도 실제로 나오려면 그 사건이 일어나고 화자가 존재해야 한다.

| 트리거 | 연동 / 원고 | 실제 게임 상태 | 공개 |
|---|---:|---|---|
| `market.crash` | 11 / 15 | 종합지수 하루 -3% 이하 또는 10거래일 -8% 이하 | 공개 — 라이벌도 말함 |
| `market.rally` | 7 / 12 | 종합지수 21거래일 +8% 이상 | 공개 — 라이벌도 말함 |
| `macro.rate_change` | 7 / 12 | 중앙은행 기준금리 변경 (M.macro.r) | 공개 — 라이벌도 말함 |
| `trade.loss` | 9 / 12 | 라이벌의 실제 손실 매도(P.feed) · 내 손실 매도(P.trades) | 공개 — 라이벌도 말함 |
| `trade.profit` | 8 / 12 | 라이벌의 실제 이익 매도(P.feed) | 공개 — 라이벌도 말함 |
| `information.due_diligence` | 6 / 12 | 새 제보·루머 도착 (P.rum) | 공개 — 라이벌도 말함 |
| `wealth.milestone` | 5 / 12 | 라이벌 순자산 추월(P.feed) · 개인 순자산 자릿수 돌파 | 공개 — 라이벌도 말함 |
| `trade.slippage` | 5 / 10 | 내 시장가 매수가 호가를 밀어냄 (MM.walk 가격 충격 2% 이상, 1억 원 이상) | 공개 — 라이벌도 말함 |
| `market.liquidity_shock` | 6 / 10 | 내 시장가 매도가 호가를 밀어냄 (가격 충격 2% 이상, 1억 원 이상) | 공개 — 라이벌도 말함 |
| `trade.concentration` | 1 / 10 | 금융 계좌 한 종목 비중 70% 이상 (비공개 — 직원만) | 비공개 — 직원만 |
| `trade.cash_drag` | 2 / 10 | 금융 계좌 현금 비중 60% 이상이 반년 넘게 (비공개 — 직원만) | 비공개 — 직원만 |
| `business.exit` | 3 / 12 | V7.9 블록딜·경영권 매각 완료 (P.ex.log) | 공개 — 라이벌도 말함 |
| `exit.block_bid` | 2 / 10 | V7.9 블록딜 완료 — 종결 전 대사는 끔 | 공개 — 라이벌도 말함 |
| `exit.control_loss` | 6 / 10 | V7.9 경영권 매각·상실 (P.ex.log) | 공개 — 라이벌도 말함 |
| `exit.buyer_capacity` | 4 / 10 | V7.9 블록딜이 인수 자금 한도에 걸려 일부만 팔림 | 공개 — 라이벌도 말함 |
| `property.tenant_exit` | 3 / 10 | V8.0 단일 임차인 건물 퇴거 (P.re.props[].out) | 비공개 — 직원만 |
| `property.vacancy_cluster` | 2 / 10 | V8.0 보유 임대 부동산 가중 공실률 20% 이상 | 비공개 — 직원만 |
| `property.leverage_stress` | 2 / 10 | V8.0 부동산 월 정산 적자 (P.re.led) | 비공개 — 직원만 |

| 종류 | ID | 연결 조건 |
|---|---|---|
| 선택형 사건 | MM-KO-E038 현금의 왕과 종이의 왕 | 라이벌 윤가람보다 순자산은 높고 즉시 쓸 현금은 적음 (분기마다 확인) |
| 선택형 사건 | MM-KO-E041 주문이 시장을 밀어 버렸다 | 내 대량 시장가 매수의 가격 충격 |
| 선택형 사건 | MM-KO-E051 큰손의 작은 출구 | 내 대량 시장가 매도의 가격 충격 · 자산관리인 고용 |
| 선택형 사건 | MM-KO-E061 상장 이후의 휴가 | 내 상장사 보호예수 해제 · 비서실장/비서와 그 회사 CFO 재직 |
| 선택형 사건 | MM-KO-E075 내 건물의 유일한 임차인 | V8.0 단일 임차인 퇴거 · 자산관리인과 법률고문 고용 |
| 장기 서사 | MM-KO-A06 라이벌과 한 세대 | 윤가람과의 분기 승부 기록 (P.duel · P.duelLog) · 6단계 「재회」는 만남 기능이 없어 끔 |
| 단체 대화 | MM-KO-G05 라이벌 채팅방: 시장 급락 | 시장 급락일, 라이벌 8명 전원 (다섯 해에 한 번 — 같은 대화가 해마다 반복되지 않게) |

### 화자 연결

| 원고 화자 유형 | 게임 속 인물 |
|---|---|
| VALUE | 라이벌 윤가람 (`value`) |
| GROWTH | 라이벌 서지후 (`growth`) |
| MOMENTUM | 라이벌 강태오 (`momo`) |
| DIVIDEND | 라이벌 문혜린 (`income`) |
| MACRO | 라이벌 한서준 (`macro`) |
| COMMODITY | 라이벌 오현우 (`cmdty`) |
| RISK | 라이벌 정다은 (`risk`) |
| CONTRARIAN | 라이벌 백도윤 (`contra`) |
| SECRETARY | 비서실 chief · sec (고용 중일 때만) |
| BUTLER | 비서실 butler (고용 중일 때만) |
| LEGAL | 비서실 legal (고용 중일 때만) |
| SCOUT | 비서실 scout (고용 중일 때만) |
| CFO | 공개·개인 사건: 비서실 자산관리인(wm) · 회사 사건: 그 회사 CFO 자리에 앉은 인재 |
| TURNAROUND | 내 회사 CEO·COO 자리의 부실기업 회생 전문가(고유 특성 turn) |
| 그 밖의 22개 유형 (CAPITAL, ELEGANT, ENGINEER, HEIR, FRIEND …) | 아직 게임에 해당 인물이 없음 — 비활성 |

### 줄 단위로 끈 대사 (연결된 트리거 안)

| ID | 이유 |
|---|---|
| MM-KO-D0023 | 「이 종목」이 가리킬 종목이 없음 |
| MM-KO-D0059 | 금리 결정이 예상과 같았는지 대사 쪽에서 확인 못 함 |
| MM-KO-D0060 | 법인 차입 일정 연결 전 |
| MM-KO-D0065 | 피치덱 실사용 — 루머와 다름 |
| MM-KO-D0070 | 기사 인용 상황 아님 |
| MM-KO-D0073 | 세 줄 보고서가 실제로 없음 |
| MM-KO-D0508 | 매수자 관점 문장 — 매도 체결 사건과 다름 |
| MM-KO-D0517 | 미체결 상황 아님 (시장가 매도는 체결됨) |
| MM-KO-D0525 | 화자 자신의 주문 이야기 |
| MM-KO-D0711 | 종결 전 문장 |
| MM-KO-D0713 | 종결 전 문장 |
| MM-KO-D0716 | 종결 전 문장 |
| MM-KO-D0717 | 협상 중 문장 |
| MM-KO-D0729 | 미종결 문장 — 블록딜은 즉시 종결 |
| MM-KO-D0736 | 미종결 문장 |
| MM-KO-D0242 | 순위 변동 알림 — 추월 사건은 그 라이벌만 말하는 구조라 비서가 끼어들 자리가 아직 없음 |

### 사실 확인이 필요한 대사

| ID | 확인하는 사실 |
|---|---|
| MM-KO-D0006 | `oilDown` |
| MM-KO-D0011 | `unrealLoss` |
| MM-KO-D0017 | `growthBeat` |
| MM-KO-D0021 | `copperUp` |
| MM-KO-D0054 | `rateUp` |
| MM-KO-D0056 | `rateUp` |
| MM-KO-D0038 | `playerTrade` |
| MM-KO-D0068 | `rumorEarn` |
| MM-KO-D0235 | `playerAboveSpk` |
| MM-KO-D0237 | `playerAboveSpk` |
| MM-KO-D0238 | `nwMilestone` |
| MM-KO-D0242 | `rankEvent` |
| MM-KO-D0138 | `directOwn` |
| MM-KO-D0140 | `transfer` |
| MM-KO-D0143 | `transfer` |
| MM-KO-D0719 | `sold` |
| MM-KO-D0571 | `singleStock` |
| MM-KO-D0848 | `singleTenant` |

## 비활성 트리거 (원고 보존만)

| 권 | 트리거 수 | 트리거 |
|---|---:|---|
| VOL.01 | 34 | `business.milestone` `product.lifecycle` `business.competition` `supply.disruption` `business.ipo` `business.acquisition` `governance.dispute` `business.distress` `venture.lifecycle` `technology.breakthrough` `property.operation` `luxury.collection` `talent.recruitment` `talent.career` `office.command` `estate.daily` `social.vip` `social.friendship` `romance.date` `romance.competition` `family.marriage` `family.daily` `romance.change` `family.nextgen` `family.succession` `academy.operation` `academy.mentorship` `academy.research` `legacy.philanthropy` `power.policy` `media.reputation` `legacy.reflection` `life.small_talk` `office.staff_change` |
| VOL.02 | 26 | `trade.partial_fill` `trade.short_open` `trade.short_squeeze` `trade.margin_call` `bond.duration_loss` `bond.credit_downgrade` `fx.exposure` `market.correlation_break` `macro.recession` `macro.inflation` `macro.trade_barrier` `bank.credit_freeze` `venture.term_sheet` `venture.down_round` `venture.runway` `ipo.lockup_expiry` `acquisition.goodwill` `group.cash_separation` `group.dividend_conflict` `governance.board_vote` `governance.minority_objection` `business.price_war` `business.market_saturation` `production.inventory_glut` `production.supplier_dependency` `production.quality_recall` |
| VOL.03 | 38 | `office.first_hire` `office.daily_brief` `office.command_received` `office.queue_overflow` `office.task_completed` `office.task_failed` `office.salary_review` `office.staff_departure` `social.vip_access` `office.protocol_event` `life.residence_move` `life.estate_facility` `life.luxury_purchase` `life.collection_market` `life.auction` `social.trip` `social.hobby` `social.friend_reunion` `social.adult_first_interest` `social.date_plan` `social.date_active` `social.gift` `social.affection` `social.partner_rivalry` `social.partner_conflict` `social.reconciliation` `social.commitment` `social.married_daily` `social.household_finance` `social.former_partner` `family.chat` `family.education` `family.career_independence` `family.child_business` `family.succession_review` `office.family_boundary` `social.formal_gathering` `social.quiet_day` |
| VOL.04 | 37 | `academy.founded` `academy.faculty_offer` `academy.faculty_negotiation` `academy.talent_discovered` `academy.scholarship_offer` `academy.first_class` `academy.exam_results` `academy.library_open` `research.proposal` `research.grant_awarded` `research.equipment_order` `research.experiment_failed` `research.replication` `research.manuscript` `research.peer_review` `research.authorship` `academy.conference` `research.patent_filed` `research.license_negotiation` `research.prototype` `research.commercialization` `academy.spinoff` `academy.alumni_competition` `academy.ranking_update` `academy.interuniversity_rivalry` `academy.award_nomination` `academy.award_won` `academy.award_not_selected` `research.integrity_review` `academy.critical_research` `academy.student_life` `academy.graduation` `academy.alumni_giving` `academy.faculty_retirement` `research.generation_shift` `research.team_conflict` `academy.budget_shortfall` |
| VOL.05 | 37 | `power.rank_entry` `power.rank_overtaken` `power.protocol_order` `power.forum_invite` `office.vip_queue` `office.protocol_excess` `office.staff_rivalry` `office.elite_delivery` `office.authority_limit` `power.advisory_appointment` `policy.adverse_sector` `power.competition_review` `power.conflict_review` `media.press_conference` `media.correction` `power.public_attention` `power.honor_awarded` `power.honor_declined` `legacy.foundation_created` `legacy.anonymous_gift` `legacy.impact_review` `legacy.project_failure` `family.charter_review` `family.successor_review` `family.successor_first_report` `family.estate_review` `family.business_separation` `legacy.retirement_announced` `legacy.retirement_new_idea` `legacy.sold_company_success` `legacy.sold_company_decline` `legacy.museum_open` `legacy.history_entry` `legacy.staff_retirement` `legacy.generational_reunion` `power.influence_decline` `legacy.gratitude` |
| VOL.06 | 25 | `luxury.island_rivalry` `luxury.yacht_idle` `luxury.jet_rivalry` `luxury.car_collection` `luxury.garage_full` `luxury.watch_collection` `luxury.color_completion` `luxury.odd_auction` `luxury.art_debate` `life.pet_luxury` `life.robot_butler` `life.private_cinema` `life.book_hoard` `life.theme_park` `social.convenience_store` `social.cooking_contest` `social.boardgame_rivalry` `social.karaoke` `social.sports_fandom` `social.vacation_photo` `social.souvenir_overload` `office.no_assistant_day` `social.old_friend_titles` `social.tiny_bet` `social.frugal_challenge` |
| VOL.07 | 27 | `romance.rival_interest` `romance.capital_flirt` `romance.elegant_flirt` `romance.engineer_flirt` `romance.heir_flirt` `romance.math_flirt` `romance.scholar_flirt` `romance.frugal_flirt` `romance.first_date` `romance.message_wait` `romance.work_habit` `romance.simple_date` `romance.couple_game` `romance.public_appearance` `romance.partner_win` `romance.partner_setback` `romance.jealousy_talk` `romance.personal_space` `romance.proposal_preparation` `romance.wedding_details` `romance.shared_home` `romance.spouse_afterwork` `romance.domestic_nonsense` `romance.joint_purchase` `romance.breakup_aftercare` `romance.ex_business` `romance.long_marriage` |
| VOL.08 | 26 | `office.onboarding` `office.secretary_exceptional` `office.command_ambiguous` `office.priority_triage` `office.executive_brief` `office.report_overload` `office.purchase_delegated` `office.asset_review` `office.travel_arrangement` `office.negotiation_delegate` `office.scout_assignment` `office.candidate_counteroffer` `office.household_operations` `office.guest_arrangement` `office.security_daily` `office.calendar_conflict` `office.error_detected` `office.approval_pending` `office.rest_boundary` `office.role_design` `office.staff_recognition` `office.retention_review` `office.chief_absence` `office.handover` `office.former_staff_success` `office.protected_free_time` |
