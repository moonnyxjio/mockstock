#!/usr/bin/env node
/* R-04 출시 필수 검증: 100년차 장기 플레이 성능 · 저장 안정성 (엔진 · Node 쪽). 브라우저 쪽(IndexedDB 저장 · 새로고침 복원 · 화면)은
   이 도구가 만든 저장 파일을 tools/qa/perf/save-scale.cjs · perf-probe.cjs에 넣어 잰다.
   사용: node tools/qa/release/r04-long.cjs <정책 normal|active> [년=100] [시드=9]   결과: $OUT/r04-<정책>.json, 저장: $OUT/r04-<정책>-<년>y.save
   정책 normal: NORMAL · 월 30만 · 지수 상위 5종목 분산 매수 후 방치(QA-08과 같은 플레이어)
        active: SANDBOX 300억 · 점포 체인 · 회사 2곳(CEO · 자동경영 · 상장) · 명품 · ETF — 기록이 많이 쌓이는 판(공격적 봇보다는 완만)
   기록(체크포인트마다): 그해 1년 진행 시간 · 하루 최대 진행 시간 · 저장 크기(평문 · MMZ1 압축) · 직렬화 · 압축 · 복원(시장 재생) 시간 ·
     복원 일치(rsOK · 다시 저장한 글자 일치) · 힙 · 저장 항목별 크기 상위 · 장부 감사 오류 수 */
const fs = require('fs'), path = require('path'), os = require('os');
const ROOT = path.resolve(__dirname, '../../..'), OUT = process.env.OUT || os.tmpdir();
const MM = require(path.join(ROOT, 'tools/qa/load.js'))(ROOT); const say = console.log; console.log = () => {};
const pol = process.argv[2] || 'normal', Y = +process.argv[3] || 100, seed = +process.argv[4] || 9;
const CK = [1, 5, 10, 20, 30, 50, 75, 100, 150, 200].filter(y => y <= Y);
const T = f => { try { return f(); } catch (e) { return { ok: false, ex: e.message }; } };
const G = pol === 'active' ? MM.newGame({ seed, camp: 'free', diff: 'sandbox', cap: 300e8, monthly: 0 }) : MM.newGame({ seed, camp: 'free', diff: 'normal', monthly: 300000 });
const syms = Object.values(G.M.assets).filter(a => a.cls === 'stock').map(a => a.sym).slice(0, 5), cash = () => MM.availCash(G.P, G.M);
const buy = (s, amt) => { const a = G.M.assets[s]; if (!a || a.active === false) return; const q = Math.floor(amt / a.last / 1.01); if (q > 0) T(() => MM.placeOrder(G.P, G.M, { sym: s, side: 'buy', type: 'market', qty: q })); };
let n = 0;
function monthly(m) {
  if (pol === 'normal') { for (const s of syms) buy(s, cash() / syms.length); return; }
  if (m === 1) { buy('MKT', cash() * 0.3); for (const [mk, nm] of [['soft', '장수소프트'], ['game', '장수게임']]) T(() => MM.bizFound(G, { mk, name: nm, tick: 'L' + mk.slice(0, 3).toUpperCase(), cap: 30e8 })); T(() => MM.sbFound(G, 'cafe', '백년카페', 'cbd')); }
  for (const c of (G.P.biz ? G.P.biz.cos : []).filter(c => c.owner === 'me' && !c.dead && !c.hold)) {
    if (!c.execs.CEO && c.cands.length) { const k = c.cands.filter(x => x.role === 'CEO').sort((a, b) => b.ab - a.ab)[0]; if (k) T(() => MM.bizHire(G, c.id, k.id)); }
    if (c.execs.CEO && !(c.auto && c.auto.on)) T(() => MM.autoSet(G, c.id, { on: true, goal: 'bal', perm: { hire: 1, debt: 1, raise: 0, div: 1 }, maxSpend: 5e10, maxRD: 5e10, maxDebt: 1e10 }));
    if (!c.listed && !c.ipo && T(() => MM.bizIpoCheck(c)).ok) T(() => MM.bizIpoStart(G, c.id, 0.2, 0.1));
    if (c.ipo && c.ipo.st === 'book') T(() => MM.bizIpoPrice(G, c.id, 0.95));
  }
  const b = G.P.sb && G.P.sb.brands[0]; if (b && m % 6 === 0 && b.own < 40) T(() => MM.sbOpen(G, b.id, 1, 'std'));
  if (m % 3 === 0 && G.P.lx && MM.lxShop) { const L = MM.lxShop(G).filter(x => x.price <= cash() * 0.01 && (x.left == null || x.left > 0)); if (L.length) T(() => MM.lxBuy(G, L[(m * 7) % L.length].x.sku)); }
  if (m % 12 === 0) buy('MKT', cash() * 0.3);
}
function sizes(o) { const r = []; const walk = (x, p, d) => { if (d > 2 || !x || typeof x !== 'object') return; for (const k in x) { const s = JSON.stringify(x[k]); if (s && s.length > 20000) { r.push([p + k, s.length]); walk(x[k], p + k + '.', d + 1); } } }; walk(o, '', 0); return r.sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => k + ' ' + Math.round(v / 1024) + 'KB'); }
const rows = []; let m = 0;
say(`R-04 ${pol} ${Y}년 시드 ${seed} · 빌드 ${MM.BUILD && MM.BUILD.id}`);
for (let y = 1; y <= Y; y++) {
  const ty = Date.now(); let dayMax = 0;
  for (let k = 0; k < 12; k++) { monthly(++m); for (let d = 0; d < 21; d++) { if (G.P.pend) T(() => MM.decide(G, G.P.pend.def)); const t = Date.now(); MM.advance(G); dayMax = Math.max(dayMax, Date.now() - t); } }
  const secYear = (Date.now() - ty) / 1000;
  if (!CK.includes(y)) continue;
  let t = Date.now(); const raw = MM.serialize(G); const serMs = Date.now() - t;
  t = Date.now(); const z = MM.pack ? MM.pack(raw) : null; const packMs = Date.now() - t;
  t = Date.now(); const R = MM.restore(raw); const restoreMs = Date.now() - t;
  const same = MM.serialize({ M: R.M, P: R.P }) === raw;
  t = Date.now(); const Rz = z ? MM.restore(z) : null; const restoreZMs = Date.now() - t;
  if (global.gc) global.gc(); const heap = Math.round(process.memoryUsage().heapUsed / 1048576);
  const w = MM.wealth(G.P, G.M), cos = G.P.biz ? G.P.biz.cos.length : 0, dyn = G.P.world && G.P.world.dyn ? Object.keys(G.P.world.dyn).length : 0;
  const row = { y, day: G.M.day, secYear: +secYear.toFixed(2), dayMaxMs: dayMax, rawMB: +(raw.length / 1048576).toFixed(2), packMB: z ? +(z.length / 1048576).toFixed(2) : null, serMs, packMs, restoreMs, restoreZMs, rsOK: R.rsOK, resaveSame: same, packSame: Rz ? Rz.rsOK === true : null, heapMB: heap,
    nwEok: Math.round(w.total / 1e8), lv: G.P.lv, cos, dyn, stores: G.P.sb ? G.P.sb.brands.reduce((s, b) => s + (b.own || 0) + (b.fr || 0), 0) : 0, lx: G.P.lx ? (G.P.lx.items || []).length : 0, eqLen: G.P.eq.length, trades: (G.P.trades || []).length, news: (G.M.news || []).length,
    audit: MM.audit(G.P, G.M).length, top: sizes(JSON.parse(raw).player) };
  rows.push(row); say(JSON.stringify(row));
  fs.writeFileSync(path.join(OUT, `r04-${pol}.json`), JSON.stringify({ pol, seed, build: MM.BUILD && MM.BUILD.id, rows }, null, 1));
  if (y === Y || y === 30 || y === 50) fs.writeFileSync(path.join(OUT, `r04-${pol}-${y}y.save`), raw);
}
