// 통합 회귀: (1) 세제 · 위험이 꺼진 게임은 도입 전 엔진(js/ptax.js · js/threat.js 없이 불러온 엔진)과 저장 내용이 한 글자도 다르지 않다
//            (2) 켜도 시장은 같다 — 시장 난수 흐름 · 지수 · 종목 종가가 같다 (위험 사건 난수는 시장 난수와 분리)
//            (3) 켠 게임의 장기 진행에서 모든 엔진 감사 통과, 저장 · 복원 동일
// 사용: node tools/qa/tax/t203.js [years=6]
const load = require('./load.js'), A = load(), B = load(['ptax', 'ptax2', 'threat', 'threat2', 'pr-talk']), YEARS = +process.argv[2] || 6;
let fail = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fail++; console.log('  FAIL', m); } return c; };
const AUD = ['bizAudit', 'reAudit', 'grpAudit', 'ofAudit', 'talAudit', 'worldAudit', 'maAudit', 'exAudit', 'govAudit', 'sbAudit', 'lxAudit', 'acAudit', 'facAudit', 'foAudit', 'pwAudit', 'techAudit', 'taxAudit', 'riskAudit'];
const aud = (MM, G) => { const e = MM.audit(G.P, G.M).slice(); for (const k of AUD) if (MM[k]) for (const x of (k === 'bizAudit' ? MM[k](G.P) : MM[k](G)) || []) e.push(k + ': ' + x); return e; };
ok(typeof B.taxState === 'undefined' && typeof A.taxState === 'function', '비교용 엔진에는 세제 · 위험 파일이 없다');
console.log('· (1) 꺼진 게임 = 도입 전 엔진');
for (const [policy, cap, diff] of [['invest', 0, 'normal'], ['trade', 3e9, 'hard'], ['store', 5e9, 'normal'], ['mix', 3e11, 'tycoon']]) { const mk = (MM, cfg) => { const G = MM.newGame(Object.assign({ seed: 23, camp: 'free', diff }, cfg)); if (cap) MM.flow(G.P, G.M, cap - G.P.cash); G.P.tier = MM.TIERS.length - 1; return require('./play.js')(MM).run(G, policy, 12 * Math.min(YEARS, 4), 23); };
  const a = mk(A, { tax: false, risk: false }), b = mk(B, {}); delete a.P.cfg.tax; delete a.P.cfg.risk; const sa = A.serialize(a), sb = B.serialize(b);
  ok(sa === sb, `${policy}/${diff}: 저장 내용 동일 (${(sa.length / 1e6).toFixed(2)}MB)${sa === sb ? '' : ' — 첫 차이 ' + [...sa].findIndex((ch, i) => ch !== sb[i])}`); ok(!a.P.tax && !a.P.risk && !a.P.prev, `${policy}: 세제 · 위험 상태가 생기지 않음`); }
console.log('· (2) 켠 게임의 시장 = 끈 게임의 시장');
{ const run = cfg => { const G = A.newGame(Object.assign({ seed: 41, camp: 'free', diff: 'normal' }, cfg)); A.flow(G.P, G.M, 5e11 - G.P.cash); G.P.tier = A.TIERS.length - 1; return require('./play.js')(A).run(G, 'invest', 12 * 3, 41); };
  const off = run({ tax: false, risk: false }), on = run({}); ok(A.taxOn(on) && A.riskOn(on), '켠 게임'); ok(JSON.stringify(A.rngState(on.M)) === JSON.stringify(A.rngState(off.M)), '시장 난수 흐름 위치 동일'); ok(JSON.stringify(on.M.idx.ALL.c) === JSON.stringify(off.M.idx.ALL.c), '종합지수 전 기간 동일');
  ok(Object.keys(on.M.assets).every(s => on.M.assets[s].last === off.M.assets[s].last), '모든 종목 현재가 동일'); ok(on.P.tax.paid > 0 || on.P.tax.hist.length === 3, `세금은 냈다 (${Math.round(on.P.tax.paid / 1e4)}만)`); }
console.log('· (3) 켠 게임 장기 진행: 감사 · 저장 복원');
for (const [policy, cap, diff, seed] of [['mix', 3e11, 'normal', 5], ['store', 5e9, 'realism', 9], ['founder', 2e10, 'casual', 13]]) { const G = A.newGame({ seed, camp: 'free', diff }); A.flow(G.P, G.M, cap - G.P.cash); G.P.tier = A.TIERS.length - 1; if (!G.P.lx && A.lxStart) A.lxStart(G); let bad = 0, first = '';
  require('./play.js')(A).run(G, policy, 12 * YEARS, seed, m => { if (m % 6 === 0) { const e = aud(A, G); if (e.length) { bad++; first = first || `${m}개월: ${e[0]}`; } const v = A.riskView(G); for (const w of v.warn) if (w.k !== 'scam' && m % 12 === 0) A.riskRespond(G, w.id, 'harden'); for (const w of v.open) if (!w.resp) { const o = A.riskOptions(G, w.id); A.riskRespond(G, w.id, o[m % o.length].k); } } });
  ok(bad === 0, `${policy}/${diff}: ${YEARS}년 감사 통과${bad ? ' — ' + first : ''}`); const T = G.P.tax, R = G.P.risk, H = A.restore(A.serialize(G)); ok(H.rsOK !== false && Math.abs(A.wealth(H.P, H.M).total - A.wealth(G.P, G.M).total) < 1 && aud(A, H).length === 0, `${policy}: 저장 · 복원`);
  require('./play.js')(A).step(G, 30); require('./play.js')(A).step(H, 30); ok(JSON.stringify(H.P.tax) === JSON.stringify(G.P.tax) && JSON.stringify(H.P.risk) === JSON.stringify(G.P.risk), `${policy}: 복원 뒤에도 같은 결과`);
  console.log(`    ${policy}/${diff}: 순자산 ${(A.wealth(G.P, G.M).total / 1e8).toFixed(0)}억 · 낸 세금 ${(T.paid / 1e8).toFixed(1)}억(정산 ${T.hist.length}회, 가산금 ${(T.pen / 1e4).toFixed(0)}만) · 사건 ${R.seq}건 · 위험 누계 ${JSON.stringify(R.tot)} · 지분 추적 ${Object.keys(T.eq).length} · 맞춤 ${T.resync || 0}`); }
console.log(`${n}개 확인 · ` + (fail ? 'FAIL ' + fail : 'ALL OK')); process.exit(fail ? 1 : 0);
