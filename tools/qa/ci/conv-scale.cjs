/* 대화 원고 대량 추가 시 성능 · 저장 용량 측정 — 실행: node tools/qa/ci/conv-scale.cjs [에피소드 수=2500] [연=5]
   공식 VOL.01을 복제해 N개의 가짜 에피소드 팩을 만들고(id만 다르게), 실제 엔진에서:
   팩 크기 · 압축 크기 · 불러오기(파싱) 시간 · 색인 시간 · 하루 처리 시간 · 몇 년 플레이 뒤 저장 크기(P.dlg)를 기존(VOL.01만)과 비교한다.
   예산(넘으면 종료 코드 1): 색인 300ms · 하루 평균 3ms 증가 이하 · 대화 상태(P.dlg) 600KB · 압축 팩 2MB */
'use strict';
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), zlib = require('node:zlib');
const ROOT = path.resolve(__dirname, '../../..'), N = +(process.argv[2] || 2500), YEARS = +(process.argv[3] || 5);
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'), FILES = html.match(/js\/[a-z0-9-]+\.js/g).filter(f => !/^js\/(ui-|icons|notices|onboard|daily|share)/.test(f));
function load(extraSrc) { const ctx = { console }; ctx.window = ctx; vm.createContext(ctx); let tParse = 0;
  for (const f of FILES) { vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f }); if (f === 'js/talk-pilot.js' && extraSrc) { const t = process.hrtime.bigint(); vm.runInContext(extraSrc, ctx); tParse = Number(process.hrtime.bigint() - t) / 1e6; } }
  return { MM: ctx.MM, tParse }; }
/* 가짜 팩: VOL.01 대화를 돌려 쓰며 id만 MM-KO-C1xxxx (사건 잇기 after_event는 같은 사건 · 선택에 겹치지 않게 빼고, 콜백 태그는 그대로) */
const base = (() => { const c = { MM: {} }; c.window = c; vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js/talk-vol01.js'), 'utf8'), c); return c.MM.TALK_PACKS[0]; })();
const pool = base.convs.filter(c => c.on !== 'after_event'), convs = [];
for (let i = 0; i < N; i++) { const c = JSON.parse(JSON.stringify(pool[i % pool.length])); c.id = 'MM-KO-C' + String(10000 + i); c.title = c.title + ' #' + i; convs.push(c); }
const src = `(function(r){const MM=r.MM;(MM.TALK_PACKS=MM.TALK_PACKS||[]).push(${JSON.stringify({ id: 'scale', src: 'official', convs })});})(typeof window!=='undefined'?window:globalThis);`;
const bytes = Buffer.byteLength(src), gz = zlib.gzipSync(src).length;

function run(MM, label) {
  const t0 = process.hrtime.bigint(); MM.cxDefs(); const tIdx = Number(process.hrtime.bigint() - t0) / 1e6;
  const G = MM.newGame({ seed: 7, camp: 'free', diff: 'normal' }); MM.cxSetLevel(G, 'vhigh'); let tDay = 0, n = 0, opened = 0, dupOpen = 0, coolBreak = 0; const lastOpen = {}, by = MM.cxDefs().by, seen = new Set();
  for (let i = 0; i < YEARS * 252; i++) { const t = process.hrtime.bigint(); MM.advance(G); tDay += Number(process.hrtime.bigint() - t) / 1e6; n++;
    const cv = MM.cxState(G.P).cv, ids = cv.map(c => c.id); if (new Set(ids).size !== ids.length) dupOpen++;          // 같은 에피소드가 동시에 두 번 열림
    for (const c of cv.slice()) { if (!seen.has(c.iid)) { seen.add(c.iid); opened++; const d = by[c.id], L = lastOpen[c.id]; if (L != null && d && d.cool && G.M.day - L < d.cool) coolBreak++; lastOpen[c.id] = G.M.day; } const o = MM.cxOptions(G, c.iid).find(z => !z.act); if (o) MM.cxReply(G, c.iid, o.i); } }
  /* 조회 비용: 열린 대화 목록 · 끝난 대화(기록) 한 건 찾기 — 1,000번 평균 */
  const X = MM.cxState(G.P); let tq = process.hrtime.bigint(); for (let i = 0; i < 1000; i++) MM.cxOpenList(G); const openMs = Number(process.hrtime.bigint() - tq) / 1e9;
  const hi = X.hist.map(c => c.iid); tq = process.hrtime.bigint(); for (let i = 0; i < 1000; i++) MM.cxGet(G, hi[i % Math.max(1, hi.length)]); const histMs = Number(process.hrtime.bigint() - tq) / 1e9;
  const dlgS = JSON.stringify(G.P.dlg), dlg = dlgS.length, all = MM.serialize(G).length, packed = MM.pack ? MM.pack(MM.serialize(G)).length : null;
  const graphInSave = /"n":\{"a":/.test(dlgS) || /"q":\[\{"t":/.test(dlgS);                                     // 원고(대화 그래프)가 저장에 섞였는지
  const vol01 = ['MM-KO-C0001', 'MM-KO-C0040', 'MM-KO-C0078'].every(id => !!MM.cxDefs().by[id]);             // 기존 에피소드 id가 그대로 찾아지는지
  return { label, defs: MM.cxDefs().list.length, tIdx, dayMs: tDay / n, opened, dlgKB: dlg / 1024, saveKB: all / 1024, packedKB: packed && packed / 1024, err: (G.P.dlgErr || []).length,
    openListMs: openMs, histGetMs: histMs, hist: X.hist.length, dupOpen, coolBreak, graphInSave, vol01 };
}
const A = run(load().MM, '지금(VOL.01)'), L = load(src), B = run(L.MM, `+${N}편`);
const f = v => (v == null ? '-' : v.toFixed(1));
console.log(`가짜 팩: ${N}편 · ${(bytes / 1048576).toFixed(2)}MB · 압축 ${(gz / 1048576).toFixed(2)}MB · 파싱 ${f(L.tParse)}ms`);
for (const r of [A, B]) console.log(`${r.label}: 대화 정의 ${r.defs} · 색인 ${f(r.tIdx)}ms · 하루 ${r.dayMs.toFixed(2)}ms · ${YEARS}년 연락 ${r.opened}건 · 대화 상태 ${f(r.dlgKB)}KB · 저장 ${f(r.saveKB)}KB${r.packedKB ? ` (압축 ${f(r.packedKB)}KB)` : ''} · 오류 ${r.err}`);
for (const r of [A, B]) console.log(`  ${r.label}: 열린 대화 목록 ${(r.openListMs * 1000).toFixed(1)}µs · 끝난 대화 찾기 ${(r.histGetMs * 1000).toFixed(1)}µs (기록 ${r.hist}건) · 동시 중복 열림 ${r.dupOpen} · 쿨다운 어김 ${r.coolBreak} · 원고가 저장에 섞임 ${r.graphInSave} · 기존 id 찾음 ${r.vol01}`);
const bad = [];
if (B.dupOpen || B.coolBreak) bad.push('같은 에피소드 중복 · 쿨다운 어김'); if (B.graphInSave) bad.push('원고가 저장에 섞임'); if (!B.vol01) bad.push('기존 에피소드 id를 못 찾음');
if (B.tIdx > 300) bad.push('색인 300ms 초과'); if (B.dayMs - A.dayMs > 3) bad.push('하루 처리 3ms 넘게 증가'); if (B.dlgKB > 600) bad.push('대화 상태 600KB 초과');
if (gz > 2 * 1048576) bad.push('압축 팩 2MB 초과'); if (B.err || A.err) bad.push('엔진 오류');
console.log(bad.length ? '예산 초과: ' + bad.join(' · ') : '예산 안');
process.exit(bad.length ? 1 : 0);
