// 공격적 플레이 봇(tools/qa/bot.js)을 세제 · 위험을 켜거나 끈 채로 돌린다. bot.js는 고치지 않는다 — 불러오는 엔진의 기본값만 바꾼다.
// 사용: TAX=0|1 RISK=0|1 node tools/qa/tax/botx.js <seed> <years> [policy]     (봇 기본: SANDBOX 300억. TAX · RISK를 안 주면 엔진 기본값 — SANDBOX는 꺼짐)
const id = require.resolve('../load.js'), L = require('../load.js');
require.cache[id].exports = root => { const MM = L(root), ng = MM.newGame; MM.newGame = cfg => ng(Object.assign({}, cfg, process.env.TAX != null ? { tax: process.env.TAX === '1' } : {}, process.env.RISK != null ? { risk: process.env.RISK === '1' } : {}));
  const adv = MM.advance; let G0 = null; MM.advance = function (G) { G0 = G; return adv.apply(this, arguments); }; process.on('exit', () => { if (!G0) return; const T = G0.P.tax, R = G0.P.risk; console.log(JSON.stringify({ tax: T ? { on: T.on, paid: Math.round(T.paid - T.back), pen: Math.round(T.pen), unpaid: Math.round(MM.wealth(G0.P, G0.M).taxDue || 0), years: T.hist.length, audit: MM.taxAudit(G0), resync: T.resync || 0 } : null, risk: R ? { n: R.seq, tot: R.tot, audit: MM.riskAudit(G0) } : null })); }); return MM; };
require('../bot.js');
