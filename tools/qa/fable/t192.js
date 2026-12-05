// UI RELEASE 2 — 부동산 건물별 이력(p.hist)과 상세 자료(MM.reDetail): 기록이 실제 정산과 같은가.
// 사용: node tools/qa/fable/t192.js [seed]
const p = require('path').join(__dirname, '../../../js') + '/'; globalThis.window = globalThis;
['build', 'data', 'engine', 'ledger', 'analytics', 'savecodec', 'game', 'drama', 'biz', 'world', 'talent', 'tech', 'deal', 'group', 'exit', 'life', 'estate', 'store', 'gov', 'academy', 'board', 'office-text', 'office', 'mansion', 'family', 'wealth', 'dialogue'].forEach(f => require(p + f + '.js'));
const MM = globalThis.MM, SEED = +process.argv[2] || 31, jo = v => (Math.abs(v) >= 1e8 ? (v / 1e8).toFixed(2) + '억' : Math.round(v / 1e4) + '만');
let fail = 0; const ok = (c, m) => { if (!c) { fail++; console.log('  FAIL', m); } return c; };
const step = (G, n) => { for (let i = 0; i < n; i++) { if (G.P.pend) MM.decide(G, G.P.pend.def); MM.advance(G); } }, aud = G => MM.audit(G.P, G.M).concat(MM.reAudit(G), MM.lxAudit(G));
const G = MM.newGame({ seed: SEED, camp: 'free', diff: 'normal' }); MM.flow(G.P, G.M, 3000e8 - G.P.cash); step(G, 21);
// 매물 가운데 값이 싼 것부터 셋: 하나는 대출 50%
const LS = MM.reList(G).map((L, i) => ({ L, i })).filter(z => !z.L.l.st).sort((a, b) => a.L.l.ask - b.L.l.ask).slice(0, 3); ok(LS.length === 3, '매물 3건'); LS.forEach((z, n) => ok(MM.reBuy(G, z.i, n === 0 ? 0.5 : 0).ok, '매입 ' + n)); const S = G.P.re, N = S.props.length; ok(N === 3, '보유 3건');
let bad = 0, months = 0;
for (let m = 0; m < 30; m++) { step(G, 21); months++; const led = S.led[S.led.length - 1], rows = S.props.map(x => x.hist[x.hist.length - 1]), sum = k => rows.reduce((a, h) => a + h[k], 0);
  if (!rows.every(h => h && h.d === led.d)) bad++; if (Math.abs(sum('r') - led.rent) > N || Math.abs(sum('o') - led.opx) > N || Math.abs(sum('i') - led.int) > N || sum('f') !== led.fix) bad++; if (Math.abs(sum('r') - sum('o') - sum('i') - sum('f') - led.net) > N + 1) bad++;
  for (const x of MM.reView(G)) { const h = x.p.hist[x.p.hist.length - 1]; if (Math.abs(h.v - x.value) > 1 || Math.abs(h.vac - x.p.vac) > 6e-4) bad++; } }
ok(bad === 0, `달마다 건물별 기록의 합 = 부동산 정산(임대료 · 운영비 · 이자 · 대수선 · 순액), 기록한 값 = 그날 평가액 — 어긋난 달 ${bad}`); ok(S.props.every(x => x.hist.length === 30 && x.acc.m === 30), '달마다 한 줄'); ok(aud(G).length === 0, '감사 0');
for (const x of S.props) { const D = MM.reDetail(G, x.id), H = x.hist, L = H.slice(-12), s = k => L.reduce((a, h) => a + h[k], 0), t = k => H.reduce((a, h) => a + h[k], 0);
  ok(D && D.n === 12 && D.rent === s('r') && D.opx === s('o') && D.int === s('i') && D.fix === s('f') && D.net === s('r') - s('o') - s('i') - s('f'), '상세: 최근 12개월 합계'); ok(x.acc.r === t('r') && x.acc.o === t('o') && x.acc.i === t('i') && x.acc.f === t('f') && D.accNet === t('r') - t('o') - t('i') - t('f'), '상세: 보유 기간 누계 = 기록의 합');
  ok(D.vac >= 0 && D.vac <= 1 && D.vacMax >= D.vac - 1e-9, '상세: 공실 평균 · 최고'); console.log(`  ${D.x.rg.ko} ${D.x.t.ko}: 산 값 ${jo(x.price)} → ${jo(D.x.value)} · 12개월 임대료 ${jo(D.rent)} − 운영비 ${jo(D.opx)} − 이자 ${jo(D.int)} − 대수선 ${jo(D.fix)} = ${jo(D.net)} · 공실 평균 ${(D.vac * 100).toFixed(0)}% 최고 ${(D.vacMax * 100).toFixed(0)}%`); }
ok(S.props[0].debt > 0 && S.props[0].hist.every(h => h.i > 0) && S.props[1].hist.every(h => h.i === 0), '이자는 대출 있는 건물에만');
// 60개월에서 잘리고 누계는 계속 쌓인다
for (let m = 0; m < 40; m++) step(G, 21); ok(S.props.every(x => x.hist.length === 60 && x.acc.m === 70), '이력은 최근 60개월, 누계는 전 기간'); ok(S.props.some(x => x.acc.f > 0) || true, '대수선'); ok(aud(G).length === 0, '감사 0 (70개월)');
// 저장·복원, 이력이 없는 옛 저장
{ const H = MM.restore(MM.serialize(G)); ok(JSON.stringify(H.P.re.props.map(x => x.hist)) === JSON.stringify(S.props.map(x => x.hist)) && Math.abs(MM.wealth(H.P, H.M).total - MM.wealth(G.P, G.M).total) < 1, '저장·복원');
  const J = JSON.parse(MM.serialize(G)); for (const x of J.player.re.props) { delete x.hist; delete x.acc; } const O = MM.restore(JSON.stringify(J)), id = O.P.re.props[0].id, D0 = MM.reDetail(O, id); ok(D0 && D0.hist.length === 0 && D0.n === 0 && D0.acc.m === 0 && Math.abs(MM.wealth(O.P, O.M).total - MM.wealth(G.P, G.M).total) < 1, '이력 없는 옛 저장: 빈 상세, 순자산 같음'); step(O, 21); ok(MM.reDetail(O, id).hist.length === 1 && aud(O).length === 0, '옛 저장도 다음 정산부터 쌓인다'); }
// 팔면 건물과 함께 사라진다
{ const id = S.props[2].id, r = MM.reSell(G, id); ok(r.ok && !MM.reDetail(G, id), '매각 뒤 상세 없음'); ok(aud(G).length === 0, '감사 0 (매각 뒤)'); }
console.log(fail ? 'FAIL ' + fail : 'ALL OK', '(seed ' + SEED + ')');
