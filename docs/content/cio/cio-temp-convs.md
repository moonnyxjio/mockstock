# CIO 임시 대사 전체 (자동 생성 — 손으로 고치지 않는다)

원본 js/talk-fo-temp.js · 생성 tools/content/cio-talk-export.cjs

## TMP-FO-TRADE — 매매 결재 요청 (on: ic_trade_ask, 중요도 2)
- **a**: {sym} {side}, {amt}입니다. / 자동 승인 한도를 넘어 결재 올립니다.
  - 조건 {"persona":"cautious"}: {sym} {side} 건입니다. {amt}. / 한도를 넘는 금액이라 혼자 정하지 않았습니다.
  - 조건 {"persona":"aggressive"}: {sym} {side}. {amt}. / 지금 해야 합니다. 결재만 주세요.
  - 조건 {"persona":"genius"}: {sym} {side} {amt}. / 근거는 화면에 있습니다. 승인 여부만.
  - 조건 {"persona":"showoff"}: 회장님, {sym} {side} {amt} 올립니다. / 이런 자리는 아무나 못 봅니다.
  - 조건 {"persona":"awkward"}: 저… {sym}요. / {side}. {amt}. / 결재…가 필요해서요.
  - 답장 「승인합니다」 → y · ic:approve
  - 답장 「이번 건은 반려합니다」 → n · ic:reject
- **y**: 실행했습니다.
  - 조건 {"persona":"showoff"}: 역시 보는 눈이 있으십니다.
  - 조건 {"persona":"awkward"}: 네. 했습니다.
  - (끝)
- **n**: 알겠습니다. 반려로 처리합니다.
  - 조건 {"persona":"aggressive"}: …알겠습니다. / 다음에 같은 자리가 오면 다시 올리겠습니다.
  - 조건 {"persona":"genius"}: 기록해 두겠습니다.
  - (끝)
- **fail**: …처리가 안 됐습니다. FAMILY OFFICE 화면에서 상황을 확인해 주십시오.
  - 조건 {"persona":"awkward"}: …안 됐어요. / 화면에서 봐 주세요.
  - (끝)

## TMP-FO-PRIV — 비상장 투자 제안 (on: ic_priv_propose, 중요도 2)
- **a**: {name} 투자 제안입니다. / 실사 점수 {score}점, 투자액 {amt}.
  - 조건 {"persona":"cautious"}: {name} 건입니다. 실사 점수 {score}점. / {amt}. 폐업 위험도 같이 적어 두었습니다.
  - 조건 {"persona":"aggressive"}: {name}. {score}점. / {amt} 넣읍시다.
  - 조건 {"persona":"genius"}: {name}, {score}점. {amt}. / 숫자는 거짓말 안 합니다.
  - 조건 {"persona":"showoff"}: {name} — 제가 먼저 찾은 회사입니다. / {score}점, {amt}.
  - 조건 {"persona":"awkward"}: {name}…요. / {score}점이에요. {amt}.
  - 답장 「투자합니다」 → y · ic:approve
  - 답장 「이번엔 넘어갑니다」 → n · ic:reject
- **y**: 투자 실행했습니다. 진행 상황은 보고서로 올리겠습니다.
  - (끝)
- **n**: 반려했습니다. 같은 회사는 다시 올리지 않겠습니다.
  - (끝)
- **fail**: …처리가 안 됐습니다. FAMILY OFFICE 화면에서 상황을 확인해 주십시오.
  - 조건 {"persona":"awkward"}: …안 됐어요. / 화면에서 봐 주세요.
  - (끝)

## TMP-FO-PRIV-FOLLOW — 후속 투자 제안 (on: ic_priv_propose, 중요도 2)
- **a**: {name} 후속 라운드입니다. {amt}.
  - 조건 {"persona":"cautious"}: {name} 후속 라운드입니다. {amt}. / 지분이 줄어드는 걸 막는 정도로만 잡았습니다.
  - 조건 {"persona":"aggressive"}: {name} 후속입니다. {amt}. 더 넣어도 됩니다.
  - 답장 「따라 들어갑니다」 → y · ic:approve
  - 답장 「이번 라운드는 빠집니다」 → n · ic:reject
- **y**: 참여했습니다.
  - (끝)
- **n**: 빠지겠습니다.
  - (끝)
- **fail**: …처리가 안 됐습니다. FAMILY OFFICE 화면에서 상황을 확인해 주십시오.
  - 조건 {"persona":"awkward"}: …안 됐어요. / 화면에서 봐 주세요.
  - (끝)

## TMP-FO-RE-BUY — 부동산 매입 제안 (on: ic_re_propose, 중요도 2)
- **a**: {name} 매입 제안입니다. {amt}.
  - 조건 {"persona":"cautious"}: {name}입니다. {amt}. / 공실과 운영비를 보수적으로 잡았습니다.
  - 조건 {"persona":"showoff"}: {name} — 이런 매물은 잘 안 나옵니다. {amt}.
  - 답장 「매입합니다」 → y · ic:approve
  - 답장 「보류합니다」 → n · ic:reject
- **y**: 매입했습니다.
  - (끝)
- **n**: 보류하겠습니다.
  - (끝)
- **fail**: …처리가 안 됐습니다. FAMILY OFFICE 화면에서 상황을 확인해 주십시오.
  - 조건 {"persona":"awkward"}: …안 됐어요. / 화면에서 봐 주세요.
  - (끝)

## TMP-FO-RE-SELL — 부동산 매각 제안 (on: ic_re_propose, 중요도 2)
- **a**: {name} 매각을 제안합니다. 예상 {amt}.
  - 조건 {"persona":"aggressive"}: {name}, 팔 때입니다. {amt}.
  - 답장 「매각합니다」 → y · ic:approve
  - 답장 「계속 보유합니다」 → n · ic:reject
- **y**: 매각했습니다.
  - (끝)
- **n**: 보유하겠습니다.
  - (끝)
- **fail**: …처리가 안 됐습니다. FAMILY OFFICE 화면에서 상황을 확인해 주십시오.
  - 조건 {"persona":"awkward"}: …안 됐어요. / 화면에서 봐 주세요.
  - (끝)

## TMP-FO-RAISE — 연봉 협상 (on: ic_raise_ask, 중요도 2)
- **a**: 연봉 이야기를 드려도 되겠습니까. / {pct} 인상, {pay}를 요청드립니다.
  - 조건 {"var":"renew"}: 계약 갱신 건입니다. / 운용 규모가 커졌으니 {pay}({pct} 인상)로 맞춰 주셨으면 합니다.
  - 조건 {"persona":"genius"}: {pay}. {pct} 인상입니다. / 성과는 숫자로 보셨을 겁니다.
  - 조건 {"persona":"showoff"}: 시장에서 저를 얼마에 부르는지 아십니까. / {pay}면 싸게 드리는 겁니다. {pct}.
  - 조건 {"persona":"awkward"}: 저… 연봉 얘긴데요. / {pct}… {pay}요.
  - 답장 「올려 드리죠」 → y · ic:accept
  - 답장 「지금은 어렵습니다」 → n · ic:decline
- **y**: 감사합니다. 숫자로 갚겠습니다.
  - 조건 {"persona":"awkward"}: …감사합니다.
  - (끝)
- **n**: …알겠습니다.
  - 조건 {"persona":"genius"}: 알겠습니다. 기억하겠습니다.
  - 조건 {"persona":"showoff"}: 아쉽네요. 정말로.
  - (끝)
- **fail**: …처리가 안 됐습니다. FAMILY OFFICE 화면에서 상황을 확인해 주십시오.
  - 조건 {"persona":"awkward"}: …안 됐어요. / 화면에서 봐 주세요.
  - (끝)

## TMP-FO-OFFER — 이직 제안을 받았다 (on: ic_offer, 중요도 2)
- **a**: 미리 말씀드립니다. / {who}에서 {pay}를 제안받았습니다.
  - 조건 {"persona":"showoff"}: {who}에서 연락이 왔습니다. {pay}. / 뭐, 예상은 했습니다.
  - 조건 {"persona":"cautious"}: 숨길 일이 아니라서 말씀드립니다. / {who}에서 {pay}를 제시했습니다.
  - 조건 {"persona":"awkward"}: 저… {who}에서요. / {pay}…래요.
  - 답장 「같은 조건으로 맞춰 드릴게요」 → y · ic:match
  - 답장 「좋은 기회네요. 보내 드리죠」 → n · ic:letgo
- **y**: 남겠습니다.
  - 조건 {"persona":"showoff"}: 역시 회장님이십니다.
  - (끝)
- **n**: 그동안 감사했습니다.
  - (끝)
- **fail**: …처리가 안 됐습니다. FAMILY OFFICE 화면에서 상황을 확인해 주십시오.
  - 조건 {"persona":"awkward"}: …안 됐어요. / 화면에서 봐 주세요.
  - (끝)

## TMP-FO-STRAT — 전략 변경 제안 (on: ic_strat_suggest, 중요도 2)
- **a**: 운용 전략을 {from}에서 {to}(으)로 바꾸자고 제안합니다.
  - 조건 {"var":"insist","persona":["genius","showoff"]}: 지난번에 거절하셨던 그 이야기입니다. / {from} → {to}. 생각은 그대로입니다.
  - 조건 {"persona":"cautious"}: 고점 대비 {dd} 빠졌습니다. / {from}에서 {to}(으)로 낮추는 걸 제안합니다.
  - 조건 {"persona":"aggressive"}: 석 달 시장이 {r63}입니다. / {from}은 너무 얌전합니다. {to}(으)로 갑시다.
  - 조건 {"persona":"genius"}: {from} → {to}. / 이유는 보고서에 있습니다.
  - 답장 「그렇게 바꿉시다」 → y · ic:accept
  - 답장 「지금 전략을 유지합니다」 → n · ic:decline
- **y**: 바꿨습니다. 다음 리밸런싱부터 반영됩니다.
  - (끝)
- **n**: 알겠습니다.
  - 조건 {"persona":"genius"}: 알겠습니다. 다시 말씀드릴 날이 올 겁니다.
  - 조건 {"persona":"showoff"}: …나중에 제 말이 맞았다고 하실 겁니다.
  - (끝)
- **fail**: …처리가 안 됐습니다. FAMILY OFFICE 화면에서 상황을 확인해 주십시오.
  - 조건 {"persona":"awkward"}: …안 됐어요. / 화면에서 봐 주세요.
  - (끝)

## TMP-FO-ALERT — 손실 경보 (on: ic_alert, 중요도 1)
- **a**: 보고드립니다. 위탁 자산이 고점 대비 {dd} 빠졌습니다. / 정해 주신 보고 기준은 {limit}입니다.
  - 조건 {"persona":"cautious"}: 기준 {limit}를 넘었습니다. 고점 대비 {dd}. / 현금 비중을 다시 보겠습니다.
  - 조건 {"persona":"aggressive"}: {dd} 빠졌습니다. 기준 {limit}. / 흔들릴 때가 사는 때입니다.
  - 조건 {"persona":"showoff"}: {dd}… 이 정도는 다들 빠졌습니다. / (보고 기준 {limit})
  - 조건 {"persona":"awkward"}: 저… {dd} 빠졌어요. / 기준이 {limit}라서요.
  - 답장 「확인했습니다」 → y · {"trust":1}
  - 답장 「버틸 수 있겠어요?」 → q · {"trust":-1}
- **y**: 계속 지켜보겠습니다.
  - (끝)
- **q**: 전략과 한도 안에서 움직이고 있습니다. 바꾸실 거면 FAMILY OFFICE에서 정해 주십시오.
  - 조건 {"persona":"aggressive"}: 버팁니다. 그게 일입니다.
  - (끝)

## TMP-FO-PERF — 연간 성과 (on: ic_perf, 중요도 1)
- **a**: 올해 위탁 자산 {ret}, 시장 {bench}였습니다.
  - 조건 {"persona":"showoff"}: 보셨습니까? {ret}. 시장은 {bench}. / 이게 제 값입니다.
  - 조건 {"persona":"genius"}: {ret}. 시장 {bench}.
  - 조건 {"persona":"cautious"}: 올해 {ret}입니다. 시장 {bench}. 운도 있었습니다.
  - 조건 {"persona":"awkward"}: 저… {ret}요. 시장은 {bench}.
  - 답장 「잘했어요」 → y · {"resp":2,"aff":1}
  - 답장 「운이 좋았네요」 → n · {"grudge":1}
- **y**: 내년에도 숫자로 말씀드리겠습니다.
  - 조건 {"persona":"showoff"}: 당연한 결과죠.
  - (끝)
- **n**: …운도 실력입니다.
  - 조건 {"persona":"cautious"}: 그 말씀도 맞습니다.
  - (끝)

## TMP-FO-QUIT — 책임자의 고민 (on: ic_quit_intent, 중요도 2)
- **a**: 드릴 말씀이 있습니다. / 요즘 이 자리에 계속 있어야 하나 생각하고 있습니다.
  - 조건 {"persona":"showoff"}: 솔직히 말씀드리죠. 저를 원하는 곳은 많습니다.
  - 조건 {"persona":"awkward"}: 저… 요즘 좀… / 그만둘까 생각 중이에요.
  - 조건 {"persona":"genius"}: 계속 일할지 다시 계산하고 있습니다.
  - 답장 「무엇이 문제인지 말해 줘요」 → w · {"trust":2}
  - 답장 「알겠어요」 → k · {"aff":-1}
- **w**: 대우와 권한, 둘 다입니다. / 조건은 FAMILY OFFICE에서 보시면 아실 겁니다.
  - (끝)
- **k**: …네.
  - (끝)

## TMP-FO-BONUS — 성과 보수 (on: ic_bonus, 중요도 1)
- **a**: 올해 성과 보수 {amt} 받았습니다. 시장 대비 {alpha}였습니다.
  - 조건 {"persona":"showoff"}: 성과 보수 {amt}. 제 몫을 했다는 뜻이죠.
  - 조건 {"persona":"awkward"}: 보수… {amt} 받았어요. 감사합니다.
  - (끝)

## TMP-FO-CONTRACT — 계약 갱신 (on: ic_contract, 중요도 0)
- **a**: 계약을 갱신했습니다. {until}까지입니다.
  - 조건 {"persona":"awkward"}: 계약… 갱신했어요. {until}까지요.
  - (끝)
