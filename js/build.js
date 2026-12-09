/* MARKET MASTERS — 빌드 식별자. 배포할 때마다 id를 바꾼다.
   main · Pages · 아티팩트가 같은 빌드인지 이 값으로 확인한다 (화면 아래 푸터와 진단 보고에 나온다).
   id = 버전 + 날짜 + 그날의 순번. has = 이 빌드에 들어 있는 기능 묶음 — 같은 id면 같은 기능이어야 한다. */
(function (root) {
  const MM = (root.MM = root.MM || {});
  MM.BUILD = { ver: '8.7.8', id: '8.7.8+20261209a', name: 'VOL.01 R3 · CHARACTER DISCOVERY', date: '2026-12-09',
    has: ['conv-vol01-r3', 'cxprof1', 'pffix1', 'bizdec1', 'growth', 'growth1', 'supply0', 'tycoon2', 'ecom', 'supply', 'digital2', 'freel2', 'bizmodel', 'solo1', 'fzguard', 'market', 'business', 'group', 'exit', 'gov', 'life', 'shop', 'estate', 'store', 'academy', 'academy2', 'office', 'office2', 'mansion', 'family', 'wealth', 'savecodec', 'savefmt', 'offline', 'onboard', 'daily', 'bizpath', 'smallstore', 'storeco', 'storeipo', 'sbloan', 'ci', 'sbplan', 'start2', 'sbval', 'redetail', 'bal1', 'micro', 'plan3', 'mxplan', 'showroom', 'aucfx', 'fopay', 'talk2', 'fomsg', 'facresid', 'academy3', 'labor', 'cafestrat', 'aucbud', 'talk-auto', 'aucdeal', 'persona', 'conv-ops', 'fo7', 'appt', 'appt2', 'sbval2', 'sbhealth', 'campus', 'acprize', 'msgcard', 'conv-vol01-r2', 'perf1', 'ptax', 'threat', 'appt3', 'acad4', 'acpower', 'acnews', 'ic8', 'savestore', 'hf1', 'hf2a', 'ptax2', 'threat2', 'tradelink', 'learn1', 'supply1', 'notify1', 'declater1', 'money1', 'npcreact', 'mshell', 'identity'] };
})(typeof window !== 'undefined' ? window : globalThis);
