#!/usr/bin/env node
/* R-01 출시 필수 검증: 옛 버전에서 만든 저장을 지금 main이 그대로 여는가.
   방법: 과거 main 커밋을 `git archive`로 저장소 밖 임시 폴더에 풀고(심볼릭 링크 · worktree 없음), 그 버전의 엔진으로
   판을 만들어 몇 년 진행한 뒤 저장 문자열을 만든다. 그 문자열을 지금 엔진으로 복원해 항목별로 대조한다.
   사용: node tools/qa/release/r01-compat.cjs [years=3] [커밋…]   결과 JSON: $OUT/r01-result.json · SAVEDIR=폴더 를 주면 옛 버전 저장 원문을 남긴다(r01-browser.cjs 입력)
   판정(저장 1개당):
     OPEN    복원 성공 · 난수 위치 일치(rsOK) · 현금 · 보유 수량 · 보유 종목 시세 · 금융 순자산 · 회사 · 점포 수 일치 · 63일 더 진행 후 감사 0건
     DRIFT   열리지만 시장을 다시 만든 결과가 옛 버전과 다르다(시세 · 순자산 불일치 또는 rsOK false)
     AUDIT   열리고 시장도 같지만 지금 감사에서 오류가 난다
     REFUSE  복원이 거절된다(오류 문구 기록)
     GENFAIL 옛 버전에서 판을 만들지 못했다(시험 자체의 한계 — 판정 아님) */
const fs = require('fs'), vm = require('vm'), path = require('path'), os = require('os'), cp = require('child_process');
const ROOT = path.resolve(__dirname, '../../..'), OUT = process.env.OUT || os.tmpdir();
const YEARS = +process.argv[2] || 3;
/* 과거 main(first-parent)에서 버전이 바뀐 지점 중 표본. 앞의 것일수록 옛 저장 */
const DEFAULT = [
  ['V7.6', '2777160'], ['V7.8', '77ff8d0'], ['V8.0', '5c0ac07'], ['V8.4', 'f133473'], ['V8.5', '81c18c9'],
  ['8.5.3', 'c5026c8'], ['8.5.7', '7280903'], ['8.6.0', '7ee1204'], ['8.6.10', 'e24b4fd'], ['8.6.17', '06136b2'],
  ['8.6.22', '85be400'], ['8.6.31', '9bc5fec'], ['8.6.36', 'ff042ce'], ['8.6.37', '539ed51'], ['HEAD', 'HEAD']];
const LIST = process.argv.length > 3 ? process.argv.slice(3).map(h => [h, h]) : DEFAULT;

function load(root) {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const files = [...html.matchAll(/<script[^>]*src="(js\/[^"]+\.js)"/g)].map(m => m[1]).filter(f => !/\/ui-|icons|notices|daily|onboard|share/.test(f));
  const ctx = { console: { log() {}, warn() {}, error() {}, info() {} }, Math, Date, JSON, Intl, setTimeout, clearTimeout }; ctx.window = ctx; ctx.globalThis = ctx; vm.createContext(ctx);
  for (const f of files) { const p = path.join(root, f); if (fs.existsSync(p)) vm.runInContext(fs.readFileSync(p, 'utf8'), ctx, { filename: f }); }
  return ctx.MM;
}
function extract(h) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mm-r01-'));
  cp.execSync(`git -C "${ROOT}" archive ${h} index.html js | tar -x -C "${dir}"`);
  return dir;
}
const T = (f, d) => { try { return f(); } catch (e) { return d; } };
/* 프로필: 투자 · 창업 · 점포 · 생활. 옛 버전에 없는 함수는 건너뛴다 */
const PROFILES = {
  invest(MM, G) { const syms = Object.keys(G.M.assets).filter(s => G.M.assets[s].cls === 'stock' && G.M.assets[s].active !== false).slice(0, 4); for (const s of syms) T(() => MM.placeOrder(G.P, G.M, { sym: s, side: 'buy', type: 'market', qty: Math.floor(G.P.cash * 0.15 / G.M.assets[s].last) })); },
  founder(MM, G) { if (MM.flow) MM.flow(G.P, G.M, 300e8); if (MM.bizFound) T(() => MM.bizFound(G, { mk: 'soft', name: '가온', tick: 'GAON', cap: 50e8 })); },
  store(MM, G) { if (MM.flow) MM.flow(G.P, G.M, 20e8); if (MM.sbFound && MM.SB_TYPES) { const t = MM.SB_TYPES[0], r = MM.SB_REGIONS && MM.SB_REGIONS[0]; T(() => MM.sbFound(G, t.k, '골목' + t.ko, r && r.k)); } },
  life(MM, G) { if (MM.flow) MM.flow(G.P, G.M, 50e8); if (MM.lxBuy && G.P.lx && MM.LX_ITEMS) for (const x of MM.LX_ITEMS.slice(0, 40)) { const r = T(() => MM.lxBuy(G, x.sku)); if (r && r.ok) break; } const syms = Object.keys(G.M.assets).filter(s => G.M.assets[s].cls === 'etf').slice(0, 2); for (const s of syms) T(() => MM.placeOrder(G.P, G.M, { sym: s, side: 'buy', type: 'market', qty: Math.floor(G.P.cash * 0.2 / G.M.assets[s].last) })); }
};
const DIFFS = { invest: 'normal', founder: 'normal', store: 'hard', life: 'casual' };
function step(MM, G, n) { for (let i = 0; i < n; i++) { if (G.P.pend && MM.decide) T(() => MM.decide(G, G.P.pend.def)); MM.advance(G); } }
function gen(MM, prof, seed) {
  const G = MM.newGame({ seed, camp: 'free', diff: DIFFS[prof], monthly: 0, path: prof === 'founder' ? 'founder' : undefined });
  step(MM, G, 21); PROFILES[prof](MM, G); step(MM, G, 252 * YEARS);
  const snap = { day: G.M.day, cash: G.P.cash, pos: {}, px: {}, nw: MM.netWorth(G.P, G.M), wt: T(() => MM.wealth(G.P, G.M).total, null), cos: G.P.biz ? G.P.biz.cos.filter(c => c.owner === 'me').length : 0, sb: G.P.sb ? G.P.sb.brands.length : 0, trades: (G.P.trades || []).length, lv: G.P.lv, xp: G.P.xp };
  for (const s in G.P.pos) { snap.pos[s] = G.P.pos[s].qty; snap.px[s] = G.M.assets[s].last; }
  return { raw: MM.serialize(G), snap };
}
const AUD = ['audit', 'bizAudit', 'reAudit', 'grpAudit', 'ofAudit', 'talAudit', 'worldAudit', 'maAudit', 'exAudit', 'govAudit', 'sbAudit', 'lxAudit', 'acAudit', 'taxAudit', 'riskAudit'];
function audits(MM, G) { const e = []; for (const k of AUD) if (MM[k]) { try { const r = k === 'audit' ? MM.audit(G.P, G.M) : k === 'bizAudit' ? MM[k](G.P) : MM[k](G); (r || []).forEach(x => e.push(k + ': ' + (typeof x === 'string' ? x : JSON.stringify(x)).slice(0, 140))); } catch (er) { e.push(k + ' 예외: ' + er.message.slice(0, 140)); } } return e; }
const rel = (a, b) => Math.abs(a - b) / Math.max(1, Math.abs(a), Math.abs(b));
function check(CUR, raw, snap) {
  const r = { size: raw.length };
  let R; try { R = CUR.restore(raw); } catch (e) { r.verdict = 'REFUSE'; r.err = e.message; return r; }
  const G = { M: R.M, P: R.P }; r.rsOK = R.rsOK;
  const diff = [];
  if (G.M.day !== snap.day) diff.push('day');
  if (rel(G.P.cash, snap.cash) > 1e-9) diff.push('cash');
  for (const s in snap.pos) { if (!G.P.pos[s] || G.P.pos[s].qty !== snap.pos[s]) diff.push('qty:' + s); if (!G.M.assets[s] || rel(G.M.assets[s].last, snap.px[s]) > 1e-9) diff.push('px:' + s + ' ' + (G.M.assets[s] ? (G.M.assets[s].last / snap.px[s] - 1) * 100 : NaN).toFixed(2) + '%'); }
  const nw = CUR.netWorth(G.P, G.M); r.nwDiffPct = (nw / snap.nw - 1) * 100; if (rel(nw, snap.nw) > 1e-6) diff.push('netWorth ' + r.nwDiffPct.toFixed(3) + '%');
  const wt = T(() => CUR.wealth(G.P, G.M).total, null); if (snap.wt != null && wt != null) { r.wtDiffPct = (wt / snap.wt - 1) * 100; }
  const cos = G.P.biz ? G.P.biz.cos.filter(c => c.owner === 'me').length : 0, sb = G.P.sb ? G.P.sb.brands.length : 0;
  if (cos !== snap.cos) diff.push('companies ' + snap.cos + '→' + cos); if (sb !== snap.sb) diff.push('stores ' + snap.sb + '→' + sb);
  if ((G.P.trades || []).length !== snap.trades) diff.push('trades ' + snap.trades + '→' + (G.P.trades || []).length);
  r.diff = diff; r.audit0 = audits(CUR, G);
  try { step(CUR, G, 63); r.audit63 = audits(CUR, G); const raw2 = CUR.serialize(G); const R2 = CUR.restore(raw2); r.roundTrip = R2.rsOK === true && CUR.serialize({ M: R2.M, P: R2.P }) === raw2; }
  catch (e) { r.runErr = e.message.slice(0, 200); }
  r.verdict = r.runErr ? 'AUDIT' : (diff.length || R.rsOK === false) ? 'DRIFT' : (r.audit0.length || (r.audit63 || []).length || r.roundTrip === false) ? 'AUDIT' : 'OPEN';
  return r;
}

const CUR = load(ROOT), rows = [];
console.log(`R-01 저장 호환 — 지금 엔진 ${CUR.BUILD ? CUR.BUILD.id : '?'} · ENGINE_VER ${CUR.ENGINE_VER} · SAVE_VER ${CUR.SAVE_VER} · 판마다 ${YEARS}년`);
for (const [tag, h] of LIST) {
  const dir = extract(h); let OLD;
  try { OLD = load(dir); } catch (e) { rows.push({ tag, h, prof: '*', verdict: 'GENFAIL', err: 'load ' + e.message.slice(0, 120) }); console.log(tag, 'GENFAIL load', e.message.slice(0, 80)); continue; }
  for (const prof of Object.keys(PROFILES)) {
    const seed = 1000 + rows.length * 7; let g;
    const t0 = Date.now();
    try { g = gen(OLD, prof, seed); } catch (e) { rows.push({ tag, h, prof, seed, verdict: 'GENFAIL', err: e.message.slice(0, 160) }); console.log(tag.padEnd(7), prof.padEnd(8), 'GENFAIL', e.message.slice(0, 90)); continue; }
    const r = Object.assign({ tag, h, prof, seed, held: Object.keys(g.snap.pos).length, cos: g.snap.cos, sb: g.snap.sb, trades: g.snap.trades, oldVer: g.raw && JSON.parse(g.raw).ver, oldFmt: JSON.parse(g.raw).fmt, genMs: Date.now() - t0 }, check(CUR, g.raw, g.snap));
    rows.push(r); if (process.env.SAVEDIR) fs.writeFileSync(path.join(process.env.SAVEDIR, `${tag}-${prof}.save`), g.raw);
    console.log(tag.padEnd(7), prof.padEnd(8), r.verdict.padEnd(7), `[보유${r.held} 회사${r.cos} 점포${r.sb} 거래${r.trades} ${Math.round(r.size/1024)}KB]`, 'fmt', r.oldFmt, 'rsOK', r.rsOK, 'nwΔ', r.nwDiffPct != null ? r.nwDiffPct.toFixed(3) + '%' : '-', (r.diff || []).slice(0, 3).join(' | '), r.err ? 'ERR ' + r.err.slice(0, 80) : '', r.runErr ? 'RUN ' + r.runErr.slice(0, 80) : '', (r.audit0 || []).length + (r.audit63 || []).length ? 'audit ' + (r.audit0.length + '/' + (r.audit63 || []).length) + ' ' + ((r.audit0[0] || (r.audit63 || [])[0]) || '').slice(0, 80) : '');
  }
  fs.rmSync(dir, { recursive: true, force: true });
}
const sum = {}; for (const r of rows) sum[r.verdict] = (sum[r.verdict] || 0) + 1;
console.log('요약', JSON.stringify(sum));
fs.writeFileSync(path.join(OUT, 'r01-result.json'), JSON.stringify({ at: new Date().toISOString(), build: CUR.BUILD && CUR.BUILD.id, years: YEARS, sum, rows }, null, 1));
