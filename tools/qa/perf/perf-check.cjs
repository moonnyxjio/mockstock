/* 성능 회귀 점검(브라우저) — node tools/qa/perf/perf-check.cjs   (Playwright 필요. 실패하면 종료 코드 1)
   시간이 아니라 구조를 본다(환경에 따라 흔들리지 않게). 시간은 참고로만 찍고, 기준 파일(--base f.json)이 있으면 2배 넘게 느려진 항목을 경고한다.
   ① 자동 진행 중 본문이 바뀌지 않은 날에는 화면(#view)을 다시 만들지 않는다
   ② 메신저도 바뀐 게 없으면 다시 만들지 않는다
   ③ 자동 진행 중 같은 화면의 차트는 1초에 한 번 넘게 새로 그리지 않는다
   ④ 같은 화면을 다시 그려도 스크롤 · 입력 중인 칸(포커스 · 값)이 그대로다
   ⑤ 콘솔 오류 0 */
const http = require('http'), fs = require('fs'), path = require('path');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
const ROOT = path.join(__dirname, '..', '..', '..'), A = process.argv.slice(2), opt = k => { const i = A.indexOf(k); return i >= 0 ? A[i + 1] : null; };
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html; charset=utf-8', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png' };
const srv = http.createServer((q, s) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html'); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(s); });
let fail = 0; const ok = (c, m) => { console.log((c ? 'ok    ' : 'FAIL  ') + m); if (!c) fail++; };
(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const br = await chromium.launch(), pg = await br.newPage({ viewport: { width: 1280, height: 860 } }), errs = [];
  pg.on('pageerror', e => errs.push(String(e))); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await pg.addInitScript(() => { try { localStorage.clear(); } catch (e) { } });
  await pg.goto(`http://127.0.0.1:${srv.address().port}/index.html`); await pg.waitForFunction(() => window.MM && MM.UI && document.querySelector('[data-act="onbStart"], [data-act="startGame"]'));
  await pg.click('[data-act="onbStart"], [data-act="startGame"]'); await pg.waitForTimeout(400);
  const R = await pg.evaluate(async () => {
    const UI = MM.UI, S = UI.S, out = {}; UI.setGame(MM.newGame({ seed: 20261206, camp: 'free', diff: 'normal' })); for (let i = 0; i < 252 * 2; i++) MM.advance(S.G);
    const shut = () => document.querySelectorAll('#modal.on').forEach(m => m.classList.remove('on')); shut(); S.view = 'home'; UI.render();
    const wait = ms => new Promise(r => setTimeout(r, ms)), view = document.getElementById('view');
    /* ① 본문 다시 만들기 = 본문 HTML이 바뀐 날 수 이하 */
    for (const v of ['career', 'office', 'academy', 'talk', 'business']) {
      UI.nav(v); S.auto = true; const htmls = new Set(), mo = new MutationObserver(() => { }); mo.observe(view, { childList: true }); let changed = 0, prev = view.innerHTML;
      for (let i = 0; i < 12; i++) { UI.advance(1); shut(); const h = UI.views[v].render(); if (h !== prev) changed++; prev = h; htmls.add(h); }
      const rebuilt = mo.takeRecords().filter(r => r.target === view).length; mo.disconnect(); S.auto = false; out['rebuild.' + v] = { rebuilt, distinct: htmls.size };
    }
    /* ② 메신저 */
    const mg = document.getElementById('mg-root'); if (mg) { const mo = new MutationObserver(() => { }); mo.observe(mg, { childList: true }); UI.nav('career'); for (let i = 0; i < 20; i++) { UI.advance(1); shut(); } out.mgRebuilds = mo.takeRecords().filter(r => r.target === mg).length; mo.disconnect(); }
    /* ③ 차트: 자동 진행 중 1초에 한 번 */
    UI.nav('market'); S.auto = true; let mounts = 0; const m0 = UI.views.market.mount; UI.views.market.mount = function () { mounts++; return m0.apply(this, arguments); };
    const t0 = performance.now(); for (let i = 0; i < 12; i++) { UI.advance(1); shut(); await wait(40); } const el = performance.now() - t0; UI.views.market.mount = m0; S.auto = false;
    out.chart = { mounts, seconds: +(el / 1000).toFixed(2), canvas: !!document.querySelector('#mk-chart canvas') };
    /* ④ 스크롤 · 입력 */
    UI.nav('academy'); view.scrollTop = 300; const s0 = view.scrollTop; S.auto = true; for (let i = 0; i < 4; i++) { UI.advance(1); shut(); } out.scroll = [s0, view.scrollTop]; S.auto = false;
    UI.nav('market'); const inp = document.querySelector('#view input.in'); if (inp) { inp.focus(); inp.value = '7'; inp.dispatchEvent(new Event('input', { bubbles: true })); for (let i = 0; i < 3; i++) { UI.advance(1); shut(); } const f = document.getElementById(inp.id); out.input = { focused: document.activeElement === f, value: f && f.value }; }
    /* 참고 시간(중앙값) */
    const med = a => a.sort((x, y) => x - y)[a.length >> 1]; out.ms = {};
    for (const v of ['home', 'market', 'career']) { UI.nav(v); const t = []; for (let i = 0; i < 9; i++) { const a = performance.now(); UI.render(); t.push(performance.now() - a); } out.ms['render.' + v] = +med(t).toFixed(1); }
    const t = []; for (let i = 0; i < 60; i++) { const a = performance.now(); MM.advance(S.G); t.push(performance.now() - a); } out.ms.engineDay = +med(t).toFixed(2);
    const a = performance.now(); const raw = MM.serialize(S.G); out.ms.serialize = +(performance.now() - a).toFixed(1); out.saveKB = Math.round(raw.length / 1024);
    return out;
  });
  for (const k in R) if (k.startsWith('rebuild.')) ok(R[k].rebuilt <= R[k].distinct, `${k.slice(8)}: 본문 다시 만들기 ${R[k].rebuilt}번 ≤ 바뀐 본문 ${R[k].distinct}가지 (12일)`);
  if (R.mgRebuilds != null) ok(R.mgRebuilds <= 8, `메신저 다시 만들기 20일에 ${R.mgRebuilds}번 (바뀐 날만)`);
  ok(R.chart.canvas && R.chart.mounts <= Math.ceil(R.chart.seconds) + 1, `시장 차트: 자동 진행 ${R.chart.seconds}초 동안 새로 그리기 ${R.chart.mounts}번 (초당 1번 이하), 차트 있음`);
  ok(Math.abs(R.scroll[0] - R.scroll[1]) < 2, `스크롤 유지 ${R.scroll[0]} → ${R.scroll[1]}`);
  if (R.input) ok(R.input.focused && R.input.value === '7', `입력 중인 칸 유지 (포커스 ${R.input.focused}, 값 ${R.input.value})`);
  ok(errs.length === 0, `콘솔 오류 ${errs.length}` + (errs.length ? ': ' + errs.slice(0, 2).join(' | ') : ''));
  console.log('참고 시간(ms, 이 기기):', JSON.stringify(R.ms), '· 2년 저장', R.saveKB + 'KB');
  const base = opt('--base'); if (base && fs.existsSync(base)) { const B = JSON.parse(fs.readFileSync(base, 'utf8')); for (const k in R.ms) if (B.ms && B.ms[k] && R.ms[k] > B.ms[k] * 2 + 2) console.log(`경고  ${k} ${R.ms[k]}ms — 기준 ${B.ms[k]}ms의 2배 넘음`); }
  if (opt('--write-base')) fs.writeFileSync(opt('--write-base'), JSON.stringify({ ms: R.ms, saveKB: R.saveKB, at: new Date().toISOString() }, null, 1));
  console.log(fail ? `실패 ${fail}건` : '모두 통과'); await br.close(); srv.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
