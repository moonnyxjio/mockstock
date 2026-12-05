# INNER CIRCLE 사건 기록 `P.icev` — 메신저·대사 엔진 연결용

빌드 8.6.8부터. **경제 엔진(비서실 `js/office.js`, 패밀리오피스 `js/family.js` · `js/wealth.js`)이 쓰고, 대사·메신저 엔진은 읽기만 한다.** 사건에는 문장을 넣지 않는다. 문장은 대사 원고(CAPITALISM & IDIOTS)와 메신저 쪽이 고른다. 외부 AI API는 쓰지 않는다.

```js
P.icev = { seq: 42, list: [   // 최근 300건
  { id: 41, d: 1530, kind: 'fo.priv.propose',
    who: { src: 'fo', key: '5-1', name: '편하율', role: 'cio' },   // 비서실이면 { src: 'office', key: 'OF3', name, role: 'chief' | 'sec' | … }
    data: { deal: 7, name: '루프AI', amt: 900000000, score: 72 } } ] }
```

읽기: `MM.icEvents(G, sinceId)` — `sinceId` 다음 사건들. 종류 목록: `MM.IC_EV_KINDS`.

| 종류 | 언제 | data |
|---|---|---|
| `of.cmd.done` · `of.cmd.fail` | 비서실 명령 완료·실패 | cmd, k(명령 키), res |
| `of.cmd.wait` | 결재가 필요한 명령 | cmd, k, cost |
| `of.offer` | 비서실 직원 이직 제안 | who, pay |
| `of.depart` | 비서실 직원 퇴사(이직·사직·은퇴·해고) | why |
| `of.report` | 비서실 월간 보고 | d, n, paid |
| `fo.priv.propose` | 비상장 투자·후속 투자 제안 | deal/inv, name, amt, score, follow |
| `fo.priv.invest` · `fo.priv.follow` | 투자 실행 | inv, name, amt |
| `fo.priv.exit` · `fo.priv.fail` | IPO·매각 회수 / 폐업 | name, how, cost, got |
| `fo.re.propose` | 부동산 매입·매각 제안 | name, amt, side |
| `fo.re.buy` · `fo.re.sell` | 부동산 실행 | name, amt / got |
| `fo.bonus` | 연간 성과 보수 | amt, alpha |
| `fo.raise.ask` | 연봉 인상 요청 | pct, pay |
| `fo.offer` | 책임자 이직 제안 | who, pay |
| `fo.quit` · `fo.retire` | 책임자 사직·이직 / 은퇴 | why |

종류에는 있지만 아직 쓰지 않는 것: `fo.report`, `fo.alert` (월간 보고 · 손실 경보는 지금 화면 알림과 보고서로만 나간다).
기존 대사 엔진(`js/dialogue.js`)은 지금 비서실 상태(`P.office`)를 직접 읽는다. 이 기록을 쓰도록 옮길지는 메신저 담당 세션이 정한다.

**세금 · 위험 사건(8.6.12)** 은 같은 모양의 다른 기록 `P.prev`에 쌓인다 (`MM.prEvents(G, sinceId)`, 종류 `tax.*` · `risk.*`) — [TAX_RISK_API](TAX_RISK_API.md) 3절. 두 기록은 `d`(날짜)로 합쳐 읽으면 된다. `id`는 기록마다 따로 센다.
