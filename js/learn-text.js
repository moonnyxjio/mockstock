/* MARKET MASTERS — 배움터 문장(한국어 · 영어). 엔진 코드와 분리한다. {이름}은 화면이 실제 값으로 채운다.
   영어는 튜토리얼 · 판단 도우미 · 도움말에만 있다. 게임의 나머지 화면과 기업 설명 원문은 아직 한국어뿐이다(영어판 전체 현지화는 별도 업무). */
(function (root) {
  const MM = (root.MM = root.MM || {});
  MM.LEARN_TXT = {
    ko: {
      ui: {
        title: '첫 투자 튜토리얼', quickTitle: '핵심 조작 안내', step: '{i} / {n}', ok: '알겠어요', back: '이전', skip: '이 단계 건너뛰기', later: '나중에', quit: '튜토리얼 끝내기',
        again: '설명 다시 보기', hide: '설명 접기', resume: '튜토리얼 이어하기', paused: '튜토리얼 잠시 멈춤 · {i}/{n}', doIt: '해 볼 것', go: '바로가기', lang: 'EN',
        doneT: '튜토리얼 완료', doneB: '{min}분 만에 {done}단계를 직접 해 봤습니다{skip}. 손익과 상관없이 한 바퀴를 돈 것이 목표였습니다.', doneSkip: ' (건너뛴 단계 {n}개)',
        doneNext: '언제든 위쪽 「?」 도움말에서 다시 볼 수 있습니다. 다음 학습 모듈은 준비되는 대로 그곳에 열립니다.', close: '닫기', reward: '완료 보상: 경험치 +50 · 분석 포인트 +2 · 능력치 포인트 +1 (이 게임에서 한 번)',
        quitT: '튜토리얼을 끝냈습니다 — 도움말(?)에서 언제든 다시 시작할 수 있습니다.', resumeT: '튜토리얼을 이어서 진행합니다.', pauseT: '튜토리얼을 접어 두었습니다. 왼쪽 아래 버튼으로 이어서 할 수 있습니다.',
        noHold: '지금 보유 종목이 없어 이 단계는 건너뛰어도 됩니다.', openOrder: '지정가 주문은 가격이 맞을 때 체결됩니다. 바로 사려면 「시장가」를 고르세요.', toMarket: 'MARKET 열기', toPortfolio: 'PORTFOLIO 열기', toOrder: '이 종목 주문창으로', toResearch: '이 종목 분석 열기',
        timeN: '지난 거래일 {n} / {need}'
      },
      start: {
        h: '어떻게 시작할까요?', sub: '언제든 위쪽 「?」 도움말에서 튜토리얼을 다시 열 수 있습니다.',
        newT: '처음이에요', newD: '주식을 사 본 적이 없어도 됩니다. 실제 화면을 직접 눌러 보며 첫 매수부터 매도까지 12단계로 배웁니다. 메뉴는 필요한 만큼 하나씩 열립니다.', newI: '체험형 튜토리얼 · 약 5분 · 첫 투자 시나리오(1,000만 원)',
        proT: '주식은 알아요', proD: '이 게임의 화면만 빠르게 — 종목 찾기, 분석 열기, 주문, 시간 진행, 매도 6단계. 모든 메뉴가 열린 자유 플레이로 시작합니다.', proI: '핵심 조작 6단계 · 약 2분 · 자유 플레이(보통)',
        skipT: '바로 시작', skipD: '안내 없이 자유 플레이(보통)로 바로 들어갑니다. 튜토리얼과 환영 창을 모두 건너뜁니다.', skipI: '튜토리얼 없음'
      },
      steps: {
        cash: { t: '현금과 순자산', b: '지금 현금은 {cash}, 주식 평가액은 {stock}, 순자산은 {nw}입니다. 현금은 바로 쓸 수 있는 돈이고, 순자산은 가진 모든 것의 지금 가치에서 빚을 뺀 값입니다. 주식을 사면 현금은 줄지만 순자산은 거의 그대로예요 — 돈이 주식으로 모양만 바뀌기 때문입니다.', d: '위쪽 오른쪽의 순자산 숫자를 확인하고 「알겠어요」를 누르세요.' },
        find: { t: '주식시장에서 기업 찾기', b: 'MARKET은 주식을 사고파는 곳입니다. 목록에 상장 기업 30곳이 있어요. 이름 옆 숫자는 지금 주가, 그 아래 색 숫자는 오늘 등락률입니다(빨강 상승 · 파랑 하락).', d: 'MARKET을 열고, 목록에서 마음에 드는 기업을 하나 눌러 보세요. 이름이 끌리는 곳이어도 괜찮습니다.' },
        price: { t: '주가와 등락률', b: '{name}의 주가는 {px}, 어제보다 {chg}원({pct}) 움직였습니다. 주가는 사람들이 이 회사 주식 1주에 매기는 값이고, 등락률은 어제 종가와 비교한 변화입니다. 하루 움직임보다 긴 흐름을 보는 것이 중요합니다. 최근 1개월 {r21}, 1년 {r252}.', d: '차트 위의 기간 버튼(1개월 · 1년 · 전체)을 하나 눌러 과거 흐름을 보세요.' },
        research: { t: '기업 리서치 열기', b: '사기 전에 이 회사가 무엇으로 돈을 버는지, 형편이 어떤지 봐야 합니다. 주가 옆의 「분석」 버튼이 그 회사의 리서치로 바로 연결됩니다.', d: '종목 이름 오른쪽의 「분석」 버튼을 눌러 보세요.' },
        fund: { t: '매출 · 이익 · 부채 · 성장성 · 위험도', b: '맨 위 「처음 보는 사람을 위한 요약」에 여섯 가지 질문의 답이 게임 안 실제 자료로 정리돼 있습니다. 매출은 판 돈, 이익은 남긴 돈, 부채는 빌린 돈입니다. 실적이 좋아도 이미 기대만큼 올랐으면 주가가 안 오를 수 있어요. 추천이 아니라 판단 재료입니다.', d: '요약에서 궁금한 질문을 하나 눌러 펼치거나, 「재무제표」 탭을 눌러 보세요.' },
        qty: { t: '매수 수량과 주문 금액', b: '1주가 {px}이면 10주는 약 {px10}입니다. 주문 금액 = 가격 × 수량이고, 작은 수수료가 붙습니다. 지금 주문 가능 금액은 {cash}. 처음에는 순자산의 10~20%처럼 작게 시작하는 사람이 많습니다 — 정답은 아니고 선택입니다.', d: 'MARKET 주문창에서 「매수」를 고르고 수량을 입력하거나 10% · 25% 버튼을 눌러 보세요.' },
        buy: { t: '첫 주식 매수', b: '주문창 아래에 예상 체결가, 주문 금액, 거래 후 현금, 거래 후 비중이 나옵니다. 확인했으면 매수 버튼을 누르세요. 「시장가」는 지금 가격에 바로 체결됩니다.', d: '빨간 매수 버튼을 눌러 주문을 넣으세요.' },
        hold: { t: '보유 종목과 평가손익', b: '{name} {qty}주를 평균 {avg}에 샀습니다. 지금 가격으로 따진 손익(평가손익)은 {pnl}입니다. 팔기 전까지는 확정된 돈이 아니에요 — 그래서 「평가」손익입니다. 수수료 때문에 산 직후에는 보통 조금 마이너스입니다.', d: 'PORTFOLIO를 열어 보유 종목과 손익을 확인하세요.' },
        time: { t: '시간 보내기와 주가 변동', b: '주가는 시간이 지나야 움직입니다. 위쪽 「1주」를 누르면 5거래일이 흐르고, 큰 뉴스가 나오면 자동으로 멈춥니다. 오를지 내릴지는 아무도 모릅니다 — 튜토리얼도 결과를 정해 두지 않았습니다. 손실이 나도 정상적인 배움입니다.', d: '「1일」이나 「1주」를 눌러 5거래일 이상 보내 보세요.' },
        sell: { t: '매도와 실현손익', b: '{name}의 지금 평가손익은 {pnl}({ret})입니다. 팔면 이 손익이 「실현」되어 현금으로 확정됩니다. 일부만 팔아도 되고, 매도할 때는 수수료와 0.18% 거래세가 붙습니다.', d: 'MARKET 주문창에서 「매도」를 고르고 수량을 넣은 뒤 매도 버튼을 누르세요.' },
        spread: { t: '분산투자와 몰빵의 위험', b: '한 종목에 전부(몰빵) 넣었는데 그 회사가 30% 떨어지면 계좌도 30% 줄어듭니다. 다섯 종목에 똑같이 나눴다면 한 종목이 30% 떨어져도 계좌는 6%만 줄어요. 대신 한 종목이 크게 올라도 효과가 나눠집니다. {top}', d: '내용을 읽고 「알겠어요」를 누르세요. PORTFOLIO의 자산 구성에서 내 비중을 볼 수 있습니다.' },
        risk: { t: '파산과 상장폐지', b: '회사도 망할 수 있습니다. 이 게임에서도 적자가 이어지고 빚이 많아 자본이 바닥나면 회생절차 → 상장폐지가 되고, 그 주식은 전액 손실입니다. 그 전에 보통 유상증자(주식 수가 늘어 내 몫이 줄어듦), 배당 축소 같은 신호가 먼저 나옵니다. 지금 2분기 이상 연속 적자인 상장사 {weak}곳, 이미 상장폐지된 회사 {gone}곳. 리서치의 부채비율 · 연속 적자 · 현금 소진 기간을 확인하는 습관이 방어입니다. (인수합병으로 상장폐지되는 경우는 주주가 현금을 받습니다.)', d: '읽고 「알겠어요」를 누르면 튜토리얼이 끝납니다.' }
      },
      topNone: '지금은 보유 종목이 없습니다.', topW: '지금 내 가장 큰 종목은 {name}, 순자산의 {w}입니다({n}종목 보유).',
      brief: {
        h: '처음 보는 사람을 위한 요약', sub: '게임 안 실제 자료로만 정리했습니다 · 매수 추천이 아닙니다', foot: '판단은 직접 하세요. 이 요약은 근거를 모아 줄 뿐 오를지 내릴지 알려 주지 않습니다.',
        q1: '이 회사는 무엇으로 돈을 버나요?', q2: '최근 주가는 왜 움직였나요?', q3: '실적은 좋아지고 있나요?', q4: '지금 가격은 비싼가요, 싼가요?', q5: '주요 위험은 무엇인가요?', q6: '언제 판단을 다시 해야 하나요?',
        prod: '주요 제품: {v}', sec: '업종: {v}',
        mv: '이 종목 1개월 {r21} · 같은 업종 {sec21} · 시장 전체 {mkt21}.', mvSame: '업종 · 시장과 비슷하게 움직였습니다 — 개별 사건보다 시장 분위기 영향일 수 있습니다.', mvMore: '업종보다 크게 움직였습니다 — 이 회사만의 사건(실적 · 뉴스)이 있었는지 보세요.',
        mvNews: '최근 관련 뉴스:', mvNoNews: '최근 3개월 동안 이 회사 관련 뉴스가 없습니다.',
        e1: '최근 4분기 매출이 1년 전보다 {g}.', eUp: '늘었습니다', eDn: '줄었습니다', e2: '최근 4분기 순이익 {ni}억 원, 그 전 4분기 {nip}억 원 — {dir}.', eBetter: '이익이 늘었습니다', eWorse: '이익이 줄었습니다', eLoss: '{n}분기 연속 적자입니다.', eNA: '비교할 실적 기록이 아직 부족합니다.',
        v1: 'PER {per} — 이익 대비 주가 수준입니다. 같은 업종 중간값은 {sper}.', vHigh: '업종보다 비싸게 거래됩니다. 성장 기대가 이미 가격에 들어 있을 수 있어요.', vLow: '업종보다 싸게 거래됩니다. 이유(실적 부진 · 위험)가 있는지 함께 보세요.', vMid: '업종과 비슷한 수준입니다.', vNA: '적자이거나 자료가 부족해 PER로 비교할 수 없습니다. PBR {pbr} (업종 {spbr}).', v2: '시장이 기대하는 장기 성장률 {g}.',
        rk: { biz: '사업 위험: {v}', debt: '부채비율 {v} — 빚이 많아 금리가 오르면 부담이 커집니다.', loss: '{v}분기 연속 적자 — 유상증자 · 배당 축소 신호가 나올 수 있습니다.', vol: '연 변동성 {v} — 주가가 크게 출렁이는 편입니다.', cash: '지금 현금으로 버틸 수 있는 기간 약 {v}분기 — 자금 조달이 필요할 수 있습니다.', deal: '인수 절차가 진행 중입니다 — 주가가 인수 가격에 묶일 수 있습니다.', halt: '거래 정지 상태입니다.' },
        rv: { earn: '다음 실적 발표: {v}', earnNA: '다음 실적 발표: 분기가 끝나고 3~15일 뒤', weight: '이 종목이 순자산의 {v} — 한 종목 비중이 커졌습니다.', drop: '내 매입가보다 {v} — 산 이유가 아직 유효한지 다시 보세요.', lossq: '적자가 한 분기 더 이어지면 위험 신호가 커집니다.', rate: '부채가 많은 편이라 기준금리 결정 때 영향을 받을 수 있습니다.', thesis: '내가 산 이유(성장 · 저평가 · 배당 등)가 뉴스나 실적으로 깨졌을 때.' },
        held: '보유 {qty}주 · 평균 {avg} · 평가손익 {pnl} ({ret})', nd: '자료 부족', open: '펼치기', toFin: '재무제표 보기', toVal: '가치평가 보기', toNews: 'NEWS', toTrade: '이 종목 주문하기', bizKo: ''
      },
      help: {
        h: '도움말 · 배움터', resume: '진행 중인 튜토리얼 이어하기 ({i}/{n})', first: '첫 투자 튜토리얼 (12단계)', firstD: '현금 · 순자산부터 매수 · 매도 · 분산 · 상장폐지까지 직접 해 보며 배웁니다. 지금 게임에서 바로 진행합니다 — 시장은 그대로 움직입니다.',
        quick: '핵심 조작 안내 (6단계)', quickD: '종목 찾기 → 분석 → 주문 → 시간 진행 → 매도만 빠르게.', start: '시작', restart: '처음부터', modules: '학습 모듈', planned: '준비 중', ready: '열림',
        mods: { first: '첫 주식 투자', quick: '핵심 조작', fin: '재무제표 읽기', etf: 'ETF와 인버스 ETF', bond: '채권과 금리', cmdfx: '원자재 및 외환', port: '포트폴리오 관리', value: '기업 가치평가', biz: '개인사업 및 창업', ipo: '법인 설립 및 IPO' },
        modNote: '「준비 중」 모듈은 아직 만들지 않았습니다. 만들어지면 이 목록에서 열립니다.', lang: '튜토리얼 언어', terms: '자주 나오는 말',
        gl: [['현금', '바로 쓸 수 있는 돈'], ['순자산', '가진 모든 것의 지금 가치 − 빚'], ['평가손익', '지금 팔면 생길 손익(아직 확정 아님)'], ['실현손익', '팔아서 확정된 손익'], ['PER', '주가 ÷ 1주당 순이익. 높을수록 이익 대비 비싸다'], ['부채비율', '빚 ÷ 자기자본'], ['상장폐지', '주식시장에서 거래가 끝나는 것. 파산이면 전액 손실']]
      }
    },
    en: {
      ui: {
        title: 'First Investment Tutorial', quickTitle: 'Quick Controls Guide', step: '{i} / {n}', ok: 'Got it', back: 'Back', skip: 'Skip this step', later: 'Later', quit: 'End tutorial',
        again: 'Show explanation', hide: 'Hide explanation', resume: 'Resume tutorial', paused: 'Tutorial paused · {i}/{n}', doIt: 'Try this', go: 'Go', lang: '한국어',
        doneT: 'Tutorial complete', doneB: 'You did {done} steps yourself in {min} min{skip}. The goal was one full loop, whatever the profit or loss.', doneSkip: ' ({n} skipped)',
        doneNext: 'You can reopen it any time from the "?" help button at the top. New learning modules will appear there when ready.', close: 'Close', reward: 'Reward: XP +50 · Analysis points +2 · Skill point +1 (once per game)',
        quitT: 'Tutorial ended — restart it any time from help (?).', resumeT: 'Resuming the tutorial.', pauseT: 'Tutorial minimized. Use the button at the bottom left to continue.',
        noHold: 'You hold no stock right now, so you can skip this step.', openOrder: 'A limit order fills only at your price. Choose "Market" to buy now.', toMarket: 'Open MARKET', toPortfolio: 'Open PORTFOLIO', toOrder: 'Order this stock', toResearch: 'Research this stock',
        timeN: 'Trading days passed {n} / {need}'
      },
      start: {
        h: 'How do you want to start?', sub: 'You can reopen the tutorial any time from the "?" help button.',
        newT: "I'm new", newD: 'No experience needed. Learn by tapping the real screens — 12 steps from your first buy to your first sale. Menus open as you need them.', newI: 'Hands-on tutorial · about 5 min · First Trade scenario (₩10M)',
        proT: 'I know stocks', proD: "Just this game's controls — find, research, order, advance time, sell. 6 steps. Starts free play with all menus open.", proI: '6 quick steps · about 2 min · Free play (Normal)',
        skipT: 'Start now', skipD: 'Jump straight into free play (Normal). Skips all tutorials and the welcome window.', skipI: 'No tutorial'
      },
      steps: {
        cash: { t: 'Cash vs. net worth', b: 'You have {cash} in cash, {stock} in stocks, and a net worth of {nw}. Cash is money you can spend now; net worth is the current value of everything you own minus debt. Buying stock lowers cash but barely changes net worth — the money just changes form.', d: 'Check the net worth number at the top right, then press "Got it".' },
        find: { t: 'Find a company', b: 'MARKET is where you buy and sell. The list shows 30 listed companies. The number is the current price; the colored number below is today\'s change (red up · blue down).', d: 'Open MARKET and tap any company in the list.' },
        price: { t: 'Price and daily change', b: '{name} trades at {px}, {chg} ({pct}) from yesterday. The price is what people pay for one share; the change compares with yesterday\'s close. The longer trend matters more than one day: 1 month {r21}, 1 year {r252}.', d: 'Tap a range button above the chart (1M · 1Y · All) to see the history.' },
        research: { t: 'Open company research', b: 'Before buying, see how the company makes money and how healthy it is. The "분석 (Research)" button next to the price links straight to it.', d: 'Tap the "분석" button to the right of the company name.' },
        fund: { t: 'Sales · profit · debt · growth · risk', b: 'The "Summary for beginners" at the top answers six questions using the game\'s real data. Revenue is what it sold, profit what it kept, debt what it borrowed. Good results may already be priced in. This is material for your decision, not a recommendation.', d: 'Open one question in the summary, or tap the "재무제표 (Financials)" tab.' },
        qty: { t: 'Quantity and order amount', b: 'At {px} per share, 10 shares cost about {px10}. Order amount = price × quantity, plus a small fee. You can spend up to {cash}. Many people start small, like 10–20% of net worth — a choice, not a rule.', d: 'In the MARKET order panel choose "매수 (Buy)" and enter a quantity, or tap 10% / 25%.' },
        buy: { t: 'Your first buy', b: 'The panel shows the expected price, order amount, cash after the trade, and the new weight. When ready, press buy. A "시장가 (Market)" order fills right away.', d: 'Press the red buy button.' },
        hold: { t: 'Holdings and unrealized P&L', b: 'You bought {qty} shares of {name} at an average {avg}. At today\'s price your unrealized profit/loss is {pnl}. It is not real money until you sell. Right after buying it is usually slightly negative because of fees.', d: 'Open PORTFOLIO and check your holdings.' },
        time: { t: 'Advance time', b: 'Prices move only as time passes. "1주 (1 week)" advances 5 trading days and stops on big news. Nobody knows whether the price will rise — the tutorial does not fix the outcome either. A loss is a normal lesson.', d: 'Press "1일" or "1주" until at least 5 trading days pass.' },
        sell: { t: 'Sell and realized P&L', b: '{name} is now at {pnl} ({ret}). Selling "realizes" it into cash. You may sell part. Selling costs a fee plus 0.18% transaction tax.', d: 'In MARKET choose "매도 (Sell)", enter a quantity and press sell.' },
        spread: { t: 'Diversification vs. all-in', b: 'If everything is in one stock and it falls 30%, your account falls 30%. Split evenly across five stocks, one 30% drop costs only 6%. The flip side: a big winner helps less too. {top}', d: 'Read, then press "Got it". PORTFOLIO shows your allocation.' },
        risk: { t: 'Bankruptcy and delisting', b: 'Companies can fail. In this game, too, repeated losses and heavy debt can wipe out equity → court rehabilitation → delisting, and the shares become worthless. Warning signs usually come first: new share issues (your slice shrinks) and dividend cuts. Right now {weak} listed companies have 2+ loss quarters in a row; {gone} have already been delisted. Checking debt ratio, loss streaks and cash runway in Research is your defense. (Delisting through a takeover pays shareholders in cash.)', d: 'Press "Got it" to finish the tutorial.' }
      },
      topNone: 'You hold no stocks right now.', topW: 'Your largest position is {name} at {w} of net worth ({n} holdings).',
      brief: {
        h: 'Summary for beginners', sub: 'Built only from in-game data · not a buy recommendation', foot: 'The decision is yours. This summary gathers evidence; it does not say whether the price will go up.',
        q1: 'How does this company make money?', q2: 'Why did the price move recently?', q3: 'Are results improving?', q4: 'Is the price expensive or cheap?', q5: 'What are the main risks?', q6: 'When should I re-check my decision?',
        prod: 'Main products: {v}', sec: 'Sector: {v}',
        mv: 'This stock 1M {r21} · sector {sec21} · whole market {mkt21}.', mvSame: 'It moved like its sector and the market — possibly market mood rather than its own news.', mvMore: 'It moved more than its sector — look for company news or earnings.',
        mvNews: 'Recent related news:', mvNoNews: 'No company news in the last 3 months.',
        e1: 'Revenue over the last 4 quarters {g} versus a year earlier.', eUp: 'grew', eDn: 'fell', e2: 'Net profit over the last 4 quarters ₩{ni}00M vs ₩{nip}00M before — {dir}.', eBetter: 'profit improved', eWorse: 'profit declined', eLoss: '{n} loss-making quarters in a row.', eNA: 'Not enough reported results to compare yet.',
        v1: 'P/E {per} — price relative to earnings. Sector median {sper}.', vHigh: 'More expensive than its sector. Growth hopes may already be in the price.', vLow: 'Cheaper than its sector. Check whether there is a reason (weak results, risks).', vMid: 'About the same as its sector.', vNA: 'Loss-making or not enough data to compare by P/E. P/B {pbr} (sector {spbr}).', v2: 'Long-term growth the market expects: {g}.',
        rk: { biz: 'Business risk (Korean text): {v}', debt: 'Debt ratio {v} — heavy debt hurts more when rates rise.', loss: '{v} loss quarters in a row — share issues or dividend cuts may follow.', vol: 'Annual volatility {v} — the price swings a lot.', cash: 'Cash runway about {v} quarters — it may need to raise money.', deal: 'A takeover is in progress — the price may stick to the offer.', halt: 'Trading is halted.' },
        rv: { earn: 'Next earnings release: {v}', earnNA: 'Next earnings: 3–15 days after the quarter ends', weight: 'This stock is {v} of your net worth — one position is getting large.', drop: 'Down {v} from your purchase price — is your reason for buying still valid?', lossq: 'One more loss quarter would raise the warning level.', rate: 'High debt makes it sensitive to rate decisions.', thesis: 'When news or results break the reason you bought (growth, value, dividend …).' },
        held: 'Holding {qty} sh · avg {avg} · unrealized {pnl} ({ret})', nd: 'not enough data', open: 'Open', toFin: 'Financials', toVal: 'Valuation', toNews: 'NEWS', toTrade: 'Order this stock', bizKo: '(Company descriptions are in Korean only for now.)'
      },
      help: {
        h: 'Help · Learning', resume: 'Resume tutorial ({i}/{n})', first: 'First investment tutorial (12 steps)', firstD: 'From cash and net worth to buying, selling, diversification and delisting — learn by doing, in this game. The market keeps moving normally.',
        quick: 'Quick controls guide (6 steps)', quickD: 'Find → research → order → advance time → sell.', start: 'Start', restart: 'Restart', modules: 'Learning modules', planned: 'Coming later', ready: 'Available',
        mods: { first: 'First stock investment', quick: 'Core controls', fin: 'Reading financial statements', etf: 'ETFs and inverse ETFs', bond: 'Bonds and interest rates', cmdfx: 'Commodities and FX', port: 'Portfolio management', value: 'Company valuation', biz: 'Small business and startups', ipo: 'Incorporation and IPO' },
        modNote: '"Coming later" modules are not built yet. They will open here when ready.', lang: 'Tutorial language', terms: 'Common terms',
        gl: [['Cash', 'Money you can spend now'], ['Net worth', 'Current value of everything you own − debt'], ['Unrealized P&L', 'Profit/loss if you sold now (not final)'], ['Realized P&L', 'Profit/loss locked in by selling'], ['P/E', 'Price ÷ earnings per share. Higher = pricier vs. profit'], ['Debt ratio', 'Liabilities ÷ equity'], ['Delisting', 'Shares stop trading. After bankruptcy they are worth nothing']]
      }
    }
  };
  /* {키}를 값으로 바꾼다. 값이 없으면 그대로 둔다 */
  MM.learnFill = (s, o) => String(s == null ? '' : s).replace(/\{(\w+)\}/g, (m, k) => (o && o[k] != null ? o[k] : m));
})(typeof window !== 'undefined' ? window : globalThis);
