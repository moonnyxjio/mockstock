// 개인 세제가 장기 플레이에 미치는 영향: 같은 시드 · 같은 정책으로 세제를 끈 게임과 켠 게임을 5 · 10 · 30년 비교한다 (위험 사건은 둘 다 끔).
// 사용: node tools/qa/tax/t201.js <policy> <diff> [cap=난이도 기본] [seeds=1,2] [years=30]
//   policy: invest | trade | store | founder | mix   (tools/qa/tax/play.js)
// 출력: 시드 | 년 | 순자산(끔) | 순자산(켬) | 켬÷끔 | 낸 세금 누계 | 세금÷순자산(켬) | 사업 수 | 가산금 | 낼 세금 | 미납 유지비(P.arrears) 끔/켬
const MM = require('./load.js')(), play = require('./play.js')(MM), [policy = 'invest', diff = 'normal', capArg, seedArg, yrArg] = process.argv.slice(2);
const cap = +capArg || 0, seeds = (seedArg || '1,2').split(',').map(Number), YEARS = +yrArg || 30, MARK = [5, 10, 30].filter(y => y <= YEARS), jo = v => (Math.abs(v) >= 1e12 ? (v / 1e12).toFixed(2) + '조' : Math.abs(v) >= 1e8 ? (v / 1e8).toFixed(1) + '억' : Math.round(v / 1e4) + '만');
const AUD = ['bizAudit', 'reAudit', 'grpAudit', 'exAudit', 'govAudit', 'sbAudit', 'lxAudit', 'taxAudit']; let fail = 0;
const aud = G => { const e = MM.audit(G.P, G.M).slice(); for (const k of AUD) for (const x of (k === 'bizAudit' ? MM[k](G.P) : MM[k](G)) || []) e.push(k + ': ' + x); return e; };
function run(seed, tax) { const G = MM.newGame({ seed, camp: 'free', diff, tax, risk: false }); if (cap) MM.flow(G.P, G.M, cap - G.P.cash); if (policy !== 'invest' && policy !== 'trade') G.P.tier = MM.TIERS.length - 1; const rows = {};
  play.run(G, policy, 12 * YEARS, seed, m => { if (m % 12 === 0 && MARK.includes(m / 12)) { const w = MM.wealth(G.P, G.M), T = G.P.tax, a = aud(G); if (a.length) { fail++; console.log('  감사 실패', m / 12 + '년', a[0]); } rows[m / 12] = { nw: w.total, cash: G.P.cash, paid: T ? T.paid - T.back : 0, pen: T ? T.pen : 0, due: w.taxDue || 0, late: T ? T.late : 0, lv: G.P.lv, tier: G.P.tier, n: (G.P.biz ? G.P.biz.cos.filter(c => c.owner === 'me' && !c.dead).length : 0) + (G.P.sb ? G.P.sb.brands.length : 0), arrears: G.P.arrears || 0 }; } });
  return rows; }
console.log(`# ${policy} / ${diff} / 시작 자금 ${cap ? jo(cap) : '난이도 기본 ' + jo(MM.DIFF[diff].cap)} / 세율 배수 ${MM.PTAX.k[diff]}`);
console.log('시드 | 년 | 순자산(끔) | 순자산(켬) | 켬÷끔 | 낸 세금 누계 | 세금÷순자산(켬) | 사업 수 끔/켬 | 가산금 | 낼 세금 | 미납 유지비 끔/켬');
const agg = {}; for (const seed of seeds) { const t0 = Date.now(), a = run(seed, false), b = run(seed, true); for (const y of MARK) { const x = a[y], z = b[y]; (agg[y] = agg[y] || []).push(z.nw / x.nw);
    console.log(`${seed} | ${y} | ${jo(x.nw)} | ${jo(z.nw)} | ${(z.nw / x.nw).toFixed(3)} | ${jo(z.paid)} | ${(100 * z.paid / Math.max(1, z.nw)).toFixed(1)}% | ${x.n}/${z.n} | ${jo(z.pen)} | ${jo(z.due)} | ${jo(x.arrears)}/${jo(z.arrears)}`); } console.log(`  (시드 ${seed}: ${((Date.now() - t0) / 1000).toFixed(0)}초)`); }
console.log('평균 켬÷끔: ' + MARK.map(y => `${y}년 ${(agg[y].reduce((s, v) => s + v, 0) / agg[y].length).toFixed(3)}`).join(' · ')); console.log(fail ? 'FAIL ' + fail : 'ALL OK');
