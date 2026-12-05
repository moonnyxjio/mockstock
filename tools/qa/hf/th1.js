// HUMAN FACTOR H1 장기 시험: 사람이 많은 판을 시드 3개로 20년. 해마다 감사, 등록소 크기 · 사람 수 · 요약본 · 사건 수 · 걸린 시간을 적는다.
// 엔진만(화면 없음). 특정 시드 결과는 전체 밸런스의 증거가 아니다 — 등록소가 오래 돌아도 깨지지 않고 저장이 얼마나 느는지 보는 용도.
// 사용: node tools/qa/hf/th1.js [년수=20]
const fs = require('fs'), vm = require('vm'), path = require('path'), ROOT = path.join(__dirname, '../../..'), YEARS = +process.argv[2] || 20;
function load(skip) { const ctx = { console, Math, Date, JSON, Intl }; ctx.window = ctx; ctx.globalThis = ctx; vm.createContext(ctx); const html = fs.readFileSync(ROOT + '/index.html', 'utf8');
  for (const f of [...html.matchAll(/<script src="js\/([^"]+)\.js"/g)].map(m => m[1]).filter(f => !/^ui-|icons|notices|share|daily|onboard/.test(f) && !(skip && skip.test(f)))) vm.runInContext(fs.readFileSync(ROOT + '/js/' + f + '.js', 'utf8'), ctx, { filename: f }); return ctx.MM; }
const MM = load(), B = load(/^people/); let fail = 0; const ok = (c, m) => { if (!c) { fail++; console.log('  FAIL', m); } };
const stepOf = E => (G, n) => { for (let i = 0; i < n; i++) { if (G.P.pend) E.decide(G, G.P.pend.def); E.advance(G); } };
function world(E, seed) { const step = stepOf(E), G = E.newGame({ seed, camp: 'free', diff: 'normal', monthly: 0 }); E.flow(G.P, G.M, 8000e8 - G.P.cash); step(G, 21); E.bizFound(G, { mk: 'soft', name: '가온', tick: 'GAON', cap: 300e8 }); step(G, 42);
  const c = E.ensureBiz(G.P).cos.find(x => x.owner === 'me'); for (const role of ['CTO', 'CMO', 'COO', 'CFO']) { const t = E.talents(G.P).filter(t => !t.emp && !t.gone && !t.self && E.TAL_FIELDS[t.field].roles.includes(role)).sort((a, b) => E.talRole(b, role) - E.talRole(a, role))[0]; if (t) E.talOffer(G, c.id, t.id, { role, sal: E.talWant(t) * 1.6, opt: 0.02, term: 3 }); }
  E.acFound(G, '가온대학교', 2000e8); for (const k in E.AC_DEPTS) E.acDept(G, k); for (const t of E.talents(G.P)) if (!t.emp && !t.gone && t.age >= 28) t.known = 2; E.acView(G); for (const x of E.acProfCands(G).filter(x => !x.full).slice(0, 6)) E.acProfHire(G, x.t.id);
  for (const r of ['chief', 'wm', 'buyer', 'estate', 'scout', 'sec']) E.ofHire(G, E.ofCandidates(G).filter(x => x.role === r)[0].key); E.ofRules(G, 1e9); for (let i = 0; i < 20; i++) G.P.office.cmds.push({ id: 'T' + i, k: 'FIN_REPORT', st: 'done', by: 'x', d0: 0, log: [] });
  E.foOpen(G); E.foHire(G, E.foCands(G).filter(x => !x.small).sort((a, b) => b.sk - a.sk)[0].key); E.foMandate(G, { strat: 'balanced', autoLim: 5e8 }); E.foFund(G, 1000e8); return G; }
/* 걸린 시간: 등록소 있는 엔진과 없는 엔진으로 같은 판 2년 */
{ const g1 = world(MM, 23), g2 = world(B, 23); let t = Date.now(); stepOf(B)(g2, 504); const tb = Date.now() - t; t = Date.now(); stepOf(MM)(g1, 504); const tm = Date.now() - t;
  console.log(`[시간] 2년(504일) — 등록소 없이 ${tb}ms · 있으면 ${tm}ms (하루 ${((tm - tb) / 504).toFixed(2)}ms 차이)`); ok(tm < tb * 1.5 + 500, '등록소가 진행을 50% 넘게 늦춤'); }
for (const seed of [23, 31, 4242]) { const G = world(MM, seed), step = stepOf(MM); let worst = 0;
  for (let y = 1; y <= YEARS; y++) { step(G, 252); const e = MM.hfAudit(G); ok(e.length === 0, `시드 ${seed} ${y}년: ${e.slice(0, 3).join(' / ')}`); ok(!G.P.hfErr, `시드 ${seed} ${y}년 오류: ${G.P.hfErr}`); worst = Math.max(worst, e.length);
    if (y === 1 || y === 5 || y === 10 || y === YEARS) { const H = G.P.hf, c = MM.hfCount(G), sz = JSON.stringify(H).length, all = MM.serialize(G).length, ev = {}; for (const x of H.ev) ev[x.k.slice(3)] = (ev[x.k.slice(3)] || 0) + 1;
      console.log(`[시드 ${seed}] ${y}년: 인물 ${c.all} (내 사람 ${c.mine} · 거쳐 간 ${c.ex} · 업계 ${c.world} · 요약본 ${c.stub}) · 관계 ${c.ties} · 등록소 ${(sz / 1024).toFixed(0)}KB / 저장 ${(all / 1024).toFixed(0)}KB (${(sz / all * 100).toFixed(1)}%) · 키 이전 ${H.rk || 0} · 최근 사건 ${JSON.stringify(ev)}`); } }
  const H = G.P.hf, ids = Object.keys(H.p); ok(new Set(ids).size === ids.length && ids.every(id => H.p[id].id === id), `시드 ${seed}: ID 중복`);
  const live = {}; for (const id of ids) for (const k in H.p[id].ref) { const key = k + ':' + H.p[id].ref[k]; ok(!live[key], `시드 ${seed}: ${key}를 두 사람이 가리킴`); live[key] = 1; }
  ok(JSON.stringify(H).length < 600 * 1024, `시드 ${seed}: 등록소가 600KB를 넘음`);
  const r = MM.restore(MM.serialize(G)); ok(JSON.stringify(r.P.hf) === JSON.stringify(G.P.hf), `시드 ${seed}: 저장 복원 뒤 등록소가 다름`);
  const ex = Object.values(H.p).filter(p => p.me.ex && !p.me.mine); ok(ex.every(p => p.mem.some(m => m.k === 'left_me' || m.k === 'join_me')), `시드 ${seed}: 거쳐 간 사람의 기억 유실`); }
console.log(fail ? `FAIL ${fail}` : `ALL OK (시드 3 × ${YEARS}년)`); process.exit(fail ? 1 : 0);
