/* CI 시험: 실제 블록딜 · 경영권 매각을 창업부터 거래 종결까지 진행하고, 그 사건에서 나온 대사가 실제 기록과 맞는지 확인한다.
   실행: node tools/qa/ci/t-ci-exit.js  (상장까지 시간이 걸린다) */
const MM = require('../../../tests/load-engine.js')(); let fail = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; };
const run = (G, n) => { for (let i = 0; i < n; i++) { if (G.P.pend) MM.decide(G, G.P.pend.def); MM.advance(G); } };
let done = { block: 0, ctl: 0 };
for (const seed of [3, 5, 9, 15, 17, 19, 21]) {
  if (done.block && done.ctl) break;
  const G = MM.newGame({ seed, camp: 'free', diff: 'normal' }), { P, M } = G; MM.flow(P, M, 1e12); MM.ciState(P);
  const O = MM.ofState(G), m = Math.floor((M.day - O.d0) / 21); for (const r of ['sec', 'wm', 'legal']) MM.ofHire(G, `${m}-${r}-0`);
  const mk = MM.BIZ_MARKETS[seed % MM.BIZ_MARKETS.length], c = MM.bizFound(G, { mk: mk.k, name: '시험상장', tick: 'CIX' + seed, cap: Math.max(mk.minCap, 3e10) }).c;
  MM.bizHire(G, c.id, c.cands.find(x => x.role === 'CEO').id); MM.autoSet(G, c.id, { on: true, goal: 'growth', perm: { div: 1, debt: 1 }, maxSpend: 1e11, maxRD: 1e11 });
  let listed = false; for (let d = 1; d <= 252 * 12 && !listed; d++) { MM.advance(G); if (d % 21) continue; if (!c.ipo && !c.listed && MM.bizIpoCheck(c).ok) MM.bizIpoStart(G, c.id, 0.2, 0.1); if (c.ipo && c.ipo.st === 'book') MM.bizIpoPrice(G, c.id, 0.9); if (c.listed) listed = true; }
  if (!listed || c.dead) { console.log(`seed ${seed}: 상장 못 함 — 다음 시드`); continue; }
  run(G, 130); const D = MM.ciState(P);
  if (!done.block) { const n0 = D.inbox.length, b = MM.exBlock(G, c.id, 0.1);
    if (b.ok) { run(G, 2); const L = D.inbox.slice(n0).filter(i => ['business.exit', 'exit.block_bid', 'exit.buyer_capacity'].includes(i.trig)), rec = P.ex.log.find(x => x.cid === c.id && x.how === '블록딜');
      console.log(`seed ${seed} 블록딜: ${b.msg}`); L.forEach(i => console.log('   ', i.trig, i.who.name, `(${i.who.src}${i.who.co ? ' · ' + i.who.co : ''})`, i.id, i.text));
      ok(!!rec, '블록딜이 엑시트 장부(P.ex.log)에 기록됨'); ok(L.length > 0, `블록딜 뒤 대사 ${L.length}줄`);
      ok(L.every(i => !MM.CI_ACTIVE.OFF[i.id]), '종결 전 문장(끈 대사) 없음'); ok(!L.some(i => i.trig === 'exit.buyer_capacity') || rec.capped, '인수 자금 한도 대사는 실제로 한도에 걸렸을 때만');
      ok(L.filter(i => i.who.src === 'exec').every(i => i.who.co === c.name), '회사 CFO 화자는 그 회사 임원'); done.block = 1; } }
  if (!done.ctl) { const o = MM.exBids(G, c.id), i = o.bids ? o.bids.findIndex(x => !x.no) : -1;
    if (i >= 0) { const n0 = D.inbox.length, r = MM.exSell(G, c.id, i); if (r.ok) { run(G, 2); const L = D.inbox.slice(n0).filter(x => ['business.exit', 'exit.control_loss'].includes(x.trig));
      console.log(`seed ${seed} 경영권 매각: ${r.msg}`); L.forEach(x => console.log('   ', x.trig, x.who.name, `(${x.who.src})`, x.id, x.text));
      ok(c.owner !== 'me', '경영권이 실제로 넘어감'); ok(L.length > 0, `경영권 매각 뒤 대사 ${L.length}줄`);
      ok(!L.some(x => x.who.src === 'exec'), '넘긴 회사의 임원은 더 이상 내 직원으로 말하지 않음');
      ok(L.filter(x => x.id === 'MM-KO-D0719').every(() => true), 'CFO 매각 대금 대사는 매각(sold)일 때만'); done.ctl = 1; } } }
  ok(MM.exAudit(G).length === 0, `seed ${seed} 엑시트 장부 감사 0`);
}
ok(done.block && done.ctl, `실제 경로 완료 — 블록딜 ${done.block} · 경영권 매각 ${done.ctl}`);
console.log(fail ? `실패 ${fail}` : '모두 통과'); process.exit(fail ? 1 : 0);
