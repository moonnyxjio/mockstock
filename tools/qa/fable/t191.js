// V8.6 잔여 검증: 카페가 아닌 업종의 상장, 50 · 100년 장기 운영, 유상증자 · 블록딜(경영권 유지) · 배당이 섞인 긴 판.
// 사용: node tools/qa/fable/t191.js types            업종별: 법인 → 회사 장부 → 상장 → 2년
//       node tools/qa/fable/t191.js long [years=50] [seed] [norescue]   상장한 점포 법인을 years년 굴린다 (5년마다 감사 · 단일 장부). norescue: 위기에 손대지 않으면 부도나는지
const p = require('path').join(__dirname, '../../../js') + '/'; globalThis.window = globalThis;
['build', 'data', 'engine', 'ledger', 'analytics', 'savecodec', 'game', 'drama', 'biz', 'world', 'talent', 'tech', 'deal', 'group', 'exit', 'life', 'estate', 'store', 'gov', 'academy', 'board', 'office-text', 'office', 'mansion', 'family', 'wealth', 'dialogue'].forEach(f => require(p + f + '.js'));
const MM = globalThis.MM, MODE = process.argv[2] || 'types', jo = v => (Math.abs(v) >= 1e8 ? (v / 1e8).toFixed(1) + '억' : Math.round(v / 1e4) + '만');
let fail = 0; const ok = (c, m) => { if (!c) { fail++; console.log('  FAIL', m); } return c; };
const aud = G => [].concat(MM.audit(G.P, G.M), MM.sbAudit(G), MM.lxAudit(G), MM.bizAudit(G.P), MM.govAudit(G), MM.exAudit(G), MM.grpAudit(G), MM.maAudit(G), MM.talAudit(G), MM.techAudit(G), MM.worldAudit(G));
const step = (G, n) => { for (let i = 0; i < n; i++) { if (G.P.pend) MM.decide(G, G.P.pend.def); MM.advance(G); } };
const debt = G => (G.P.sb.loans || []).reduce((s, l) => s + l.bal, 0);
const one = (G, t) => { const { P, M } = G, w = MM.wealth(P, M), sb = MM.sbView(G).reduce((s, x) => s + x.value, 0), co = P.biz.cos.reduce((s, x) => s + (x.owner === 'me' && !x.dead && !MM.bizParent(G, x) ? MM.bizMyValue(P, M, x) : 0), 0), other = w.total - w.fin - sb - co + debt(G), a = aud(G);
  if (a.length) console.log('   감사:', a.slice(0, 3).join(' / ')); ok(a.length === 0, '감사 (' + t + ')'); ok(Math.abs(other) < Math.abs(w.total) * 1e-9 + 2, `겹쳐 세지 않음 (${t}) 차이 ${Math.round(other)}`); ok(isFinite(w.total), '순자산 유한 (' + t + ')'); return w.total; };
// 브랜드를 법인 · 상장 요건까지 키운다. 요건을 못 채우면 null
const grow = (G, k, name, maxM) => { const r = MM.sbFound(G, k, name, 'std'); if (!r.ok) return null; const b = G.P.sb.brands.find(x => x.id === r.id); MM.sbSet(G, b.id, { ops: 3, mkt: 2, mgr: 1 });
  for (let m = 0; m < maxM; m++) { step(G, 21); if (!G.P.sb.brands.includes(b)) return null; if (m % 3 === 0 && b.own < 30) MM.sbOpen(G, b.id, Math.min(3, MM.sbView(G).find(x => x.b === b).maxOpen), 'std'); if (!b.fz && m > 30) MM.sbFranchise(G, b.id, {}); if (!b.corp && MM.sbIncorpCheck(G, b).ok) MM.sbIncorp(G, b.id); if (b.corp && MM.sbIpoCheck(G, b).ok) return b; } return b; };
const list = (G, b, tick) => { const r = MM.sbIpoStart(G, b.id, { tick, cap: 2e8 }); if (!r.ok) return null; const c = G.P.biz.cos.find(x => x.id === r.cid); for (let m = 0; m < 8 && c.ipo.st !== 'book'; m++) step(G, 21); let ip = MM.bizIpoPrice(G, c.id, 0.9); for (let i = 0; i < 10 && ip.ok && ip.fail; i++) { step(G, 21); ip = MM.bizIpoPrice(G, c.id, 0.85); } return c; };

if (MODE === 'types') {
  const TY = (process.argv[3] || 'conv,bakery,food,acad,gym,salon,study,pharm,online,kiosk,deliv,vet').split(','); console.log('업종 | 요건까지 | 직영·가맹 | 배수 | 상장 | 2년 뒤 주가÷공모가 | 순자산 변화(옮김) | 결과');
  for (const k of TY) { const G = MM.newGame({ seed: 17, camp: 'free', diff: 'normal' }); MM.flow(G.P, G.M, 2000e8 - G.P.cash); G.P.tier = MM.TIERS.length - 1; step(G, 21); const f0 = fail, d0 = G.M.day, b = grow(G, k, 'T' + k, 180), t = MM.SB_TYPES.find(x => x.k === k);
    if (!b || !b.corp || !MM.sbIpoCheck(G, b).ok) { const ck = b && b.corp ? MM.sbIpoCheck(G, b) : null; console.log(`${t.ko} | 15년 안에 요건 미달${ck ? ' (' + ck.L.filter(x => !x[1]).map(x => x[0] + ' ' + x[2]).join(', ') + ')' : b ? ' (법인 전환 못 함)' : ' (폐업)'} | ${b ? b.own + '·' + b.fr : '-'} | - | - | - | - | 상장 안 함`); one(G, k + ' 미달'); continue; }
    const yrs = ((G.M.day - d0) / 252).toFixed(1), mult = MM.sbView(G).find(x => x.b === b).mult.m, w0 = one(G, k + ' 옮기기 전'), c = list(G, b, ('T' + k).toUpperCase().slice(0, 5)); if (!ok(c, k + ': 회사 장부로 옮김')) continue; ok(c.listed, k + ': 상장'); one(G, k + ' 상장 직후'); const px0 = c.listed ? c.listed.ipoPx : 0;
    step(G, 126); if (c.listed) MM.bizDividend(G, c.id, Math.floor(Math.max(0, Math.min(c.retained, c.cash)) * 0.2)); step(G, 378); one(G, k + ' 2년 뒤'); ok(!c.dead, k + ': 2년 뒤에도 살아 있음');
    console.log(`${t.ko} | ${yrs}년 | ${b.own}·${b.fr} | ${mult.toFixed(2)} | ${c.listed ? 'O' : 'X'} | ${c.listed ? (c.listed.last / px0).toFixed(2) : '-'} | ${w0 ? '±0' : '-'} | ${fail === f0 ? 'OK' : 'FAIL'}`); }
} else {
  const YEARS = +process.argv[3] || 50, SEED = +process.argv[4] || 31, t0 = Date.now(), G = MM.newGame({ seed: SEED, camp: 'free', diff: 'normal' }); MM.flow(G.P, G.M, 500e8 - G.P.cash); G.P.tier = MM.TIERS.length - 1; step(G, 21);
  const pc = MM.bizFound(G, { mk: 'soft', name: '대조소프트', tick: 'CTRL', cap: 20e8 }); MM.bizDevStart(G, pc.c.id, { name: '대조 1', delta: 3, budget: 3e7, risk: 'safe' });
  const b = grow(G, 'cafe', '한잔', 200); ok(b && b.corp && MM.sbIpoCheck(G, b).ok, '상장 요건'); const c = list(G, b, 'HANJ'); ok(c && c.listed, '상장'); MM.dpolSet(G, c.id, { on: 1, pay: 0.4, every: 3 }); const y0 = G.M.day / 252; console.log(`상장까지 ${y0.toFixed(1)}년 · 직영 ${b.own} 가맹 ${b.fr}`);
  let fo = 0, bl = 0, agm = 0, lost = 0, rc = 0, shut = 0, loans = 0, negM = 0, stops = 0; const RESCUE = process.argv[5] !== 'norescue';
  /* 위기 대응(사람이 경고를 보고 하는 일): 직영점이 적자면 다섯 곳 중 한 곳을 닫고, 현금이 마이너스면 대출 → 유상증자 */
  const rescue = () => { if (c.owner !== 'me' || c.dead) return; const x = MM.sbView(G).find(v => v.b === b); if (c.neg > 0) negM++; if (!RESCUE || !x) return;
    if (b.fz) { const want = x.u.profit < 300e4 * G.P.sb.cpi ? 1 : 0; if ((b.fz.stop ? 1 : 0) !== want) { MM.sbSet(G, b.id, { stop: want }); if (want) stops++; } }   /* 직영점 이익이 얇아지면 가맹 모집을 멈춘다 — 끝없이 모집하면 같은 브랜드끼리 손님을 나눠 15년쯤부터 적자가 된다 */
    if (x.u.profit < 0 && b.own > 3) { const n = Math.max(1, Math.floor(b.own * 0.2)); if (MM.sbShut(G, b.id, n).ok) { shut += n; rc++; } }
    if (c.cash < 0) { const room = MM.bizLoanLimit(c) - c.debt; if (room > 1e8 && MM.bizLoan(G, c.id, Math.min(room, -c.cash * 2 + 3e8)).ok) { loans++; rc++; } else if (c.listed && MM.bizFollowOn(G, c.id).ok) { fo++; rc++; } } };
  for (let y = 1; y <= YEARS; y++) { for (let m = 0; m < 12; m++) { step(G, 21); if (pc.c.dev && pc.c.dev.st === 'done') MM.bizLaunch(G, pc.c.id, Math.round(pc.c.mkt.pref)); rescue(); if (c.owner === 'me' && !c.dead && m % 4 === 0 && b.own < 60 && c.cash > 5e8 && MM.sbView(G).find(v => v.b === b).u.profit > 0) MM.sbOpen(G, b.id, 1, 'std'); }
    if (c.owner === 'me' && !c.dead && c.listed) { if (y % 7 === 3 && MM.bizFollowOn(G, c.id).ok) fo++; if (y % 9 === 5 && MM.exVotes(G, c) / c.shares > 0.6 && MM.exBlock(G, c.id, 0.05).ok) bl++; } if (c.owner !== 'me' && !lost) lost = y;
    if (y % 5 === 0 || y === YEARS) { const w = one(G, y + '년'), f = c.fin[c.fin.length - 1]; agm = c.gov ? c.gov.hist.length : 0; console.log(`${String(y).padStart(3)}년 | 순자산 ${jo(w)} | 회사 값 ${jo(MM.bizValue(G.P, G.M, c))} · 현금 ${jo(c.cash)} · 주가 ${c.listed ? c.listed.last : '-'} · 내 지분 ${c.owner === 'me' ? (c.own / c.shares * 100).toFixed(0) + '%' : '없음'} | 직영 ${b.own} 가맹 ${b.fr} · 배수 ${MM.sbView(G).find(x => x.b === b) ? MM.sbView(G).find(x => x.b === b).mult.m.toFixed(2) : '-'} | 손익 행 ${c.fin.length} · 배당 누계 ${jo(c.divAll || 0)} | 주총 ${agm}회 | 저장 ${(MM.serialize(G).length / 1e6).toFixed(2)}MB | ${((Date.now() - t0) / 1000).toFixed(0)}초`); if (c.dead) break; } }
  ok(c.fin.length <= 132, '손익 행은 132개에서 잘린다'); if (RESCUE) ok(!c.dead, `${YEARS}년 뒤에도 회사가 살아 있다`); else ok(c.dead && !G.P.sb.brands.includes(b), '대응하지 않으면 부도 — 브랜드도 문을 닫는다'); const H = MM.restore(MM.serialize(G)); ok(Math.abs(MM.wealth(H.P, H.M).total - MM.wealth(G.P, G.M).total) < 1 && aud(H).length === 0, '저장·복원'); console.log(`유상증자 ${fo}회 · 블록딜 ${bl}회 · 주총 ${agm}회 · 현금 마이너스였던 달 ${negM} · 가맹 모집 중단 ${stops}회 · 위기 대응 ${rc}회(폐점 ${shut}곳 · 대출 ${loans}회)${lost ? ' · ' + lost + '년차에 경영권 상실' : ''}${c.dead ? ' · 부도(' + c.deadWhy + ')' : ''}`);
}
console.log(fail ? 'FAIL ' + fail : 'ALL OK');
