/* MARKET MASTERS 성능 측정(브라우저) — node tools/qa/perf/perf-probe.cjs <년수> [--views a,b] [--profile view] [--cpu 4] [--out f.json]
   같은 시드(기본 20261206)로 새 게임 → <년수>만큼 엔진을 진행 → 화면 · 시간 진행 · 저장 · 불러오기 · 메모리를 잰다.
   잴 때 시간 진행 한 번(UI.advance(1))을 엔진(MM.advance) · 저장(UI.save) · 머리줄(UI.header) · 화면 본문(view.render) · DOM 교체 · 차트(mount) · 메신저 로 나눈다. */
const http = require('http'), fs = require('fs'), path = require('path');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
const ROOT = path.join(__dirname, '..', '..', '..'), A = process.argv.slice(2), opt = k => { const i = A.indexOf(k); return i >= 0 ? A[i + 1] : null; };
const YEARS = +(A[0] || 0), SEED = +(opt('--seed') || 20261206), CPU = +(opt('--cpu') || 1), PROF = opt('--profile'), OUT = opt('--out');
const VIEWS = (opt('--views') || 'home,market,research,news,portfolio,business,career,league,wealth,life,shop,office,academy,talk').split(',');
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html; charset=utf-8', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json' };
const srv = http.createServer((q, s) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html'); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(s); });
(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const B = `http://127.0.0.1:${srv.address().port}/index.html`;
  const br = await chromium.launch({ args: ['--js-flags=--expose-gc'] }), ctx = await br.newContext({ viewport: { width: +(opt('--w') || 1280), height: 860 } }), pg = await ctx.newPage(), cdp = await ctx.newCDPSession(pg);
  const errs = []; pg.on('pageerror', e => errs.push(String(e))); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await pg.addInitScript(() => { try { localStorage.clear(); } catch (e) { } });
  const tLoad0 = Date.now(); await pg.goto(B); await pg.waitForFunction(() => window.MM && MM.UI && document.querySelector('[data-act="onbStart"], [data-act="startGame"]')); const tLoad = Date.now() - tLoad0;
  const close = async () => { for (let i = 0; i < 12; i++) { const b = await pg.$('#modal.on .f button:last-child') || await pg.$('#modal.on button'); if (!b) break; await b.click(); await pg.waitForTimeout(80); } };
  await pg.click('[data-act="onbStart"], [data-act="startGame"]'); await pg.waitForTimeout(600); await close();
  /* 같은 시드로 새 게임(또는 --save 파일을 불러오기) */
  const SAVE = opt('--save'), raw0 = SAVE ? fs.readFileSync(SAVE, 'utf8') : null;
  const tRestore = await pg.evaluate(([seed, raw]) => { const UI = MM.UI, a = performance.now(); UI.setGame(raw ? MM.restore(raw) : MM.newGame({ seed, camp: 'first', diff: 'normal' })); const t = performance.now() - a; UI.S.view = 'home'; UI.render(); return t; }, [SEED, raw0]);
  await close();
  /* 1. 엔진 진행 — 하루마다 걸린 시간(월말 · 연말 정산 따로) */
  const eng = await pg.evaluate(Y => { const G = MM.UI.S.G, day = [], mon = [], yr = []; for (let i = 0; i < Y * 252; i++) { const a = performance.now(), r = MM.advance(G), t = performance.now() - a; (r.report && r.report.year ? yr : r.report ? mon : day).push(t); } MM.UI.render();
    const st = a => a.length ? { n: a.length, avg: +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(2), p95: +a.slice().sort((x, y) => x - y)[Math.floor(a.length * 0.95)].toFixed(2), max: +Math.max(...a).toFixed(1) } : null;
    const last = day.slice(-200); return { seed: G.M.seed, date: MM.dateOf(G.M.day), day: st(day), dayLast200: st(last), month: st(mon), year: st(yr) }; }, YEARS);
  await close();
  if (CPU > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
  /* 2. 화면별: 처음 그리기 · 시간 1일 진행(UI.advance) 분해 */
  await pg.evaluate(() => { const UI = MM.UI, S = UI.S, T = (window.__T = {}); const wrap = (o, k, lab) => { const f = o[k]; o[k] = function () { const a = performance.now(); try { return f.apply(this, arguments); } finally { T[lab] = (T[lab] || 0) + performance.now() - a; } }; };
    wrap(MM, 'advance', 'engine'); wrap(UI, 'save', 'save'); wrap(UI, 'header', 'header'); wrap(UI, 'killCharts', 'killCharts'); if (UI.mgDraw) { /* 메신저는 UI.render 감싸기 안에서 불린다 */ }
    for (const k in UI.views) { const v = UI.views[k]; wrap(v, 'render', 'view.render'); if (v.mount) wrap(v, 'mount', 'mount'); }
    wrap(UI, 'render', 'render.total'); wrap(UI, 'advance', 'advance.total'); });
  if (A.includes('--auto')) await pg.evaluate(() => { window.__AUTO = 1; });   /* 자동 진행 중과 같은 상태(S.auto, 타이머 없이) */
  const views = {};
  for (const v of VIEWS) {
    const r = await pg.evaluate(async v => { const UI = MM.UI, T = window.__T; if (!UI.views[v]) return null; const reset = () => { for (const k in T) delete T[k]; };
      if (window.__AUTO) UI.S.auto = false; reset(); let a = performance.now(); UI.nav(v); if (window.__AUTO) UI.S.auto = true; const navMs = performance.now() - a, nav = Object.assign({}, T); const nodes = document.querySelectorAll('#view *').length, htmlKB = Math.round(document.getElementById('view').innerHTML.length / 1024);
      await new Promise(r => setTimeout(r, 30)); const ticks = []; const parts = {};
      const NT = window.__NT || 16; for (let i = 0; i < NT; i++) { reset(); a = performance.now(); UI.advance(1); const t = performance.now() - a; ticks.push(t); for (const k in T) parts[k] = (parts[k] || 0) + T[k] / NT; if (document.querySelector('#modal.on')) { const b = document.querySelector('#modal.on .f button:last-child') || document.querySelector('#modal.on button'); if (b) b.click(); } await new Promise(r => setTimeout(r, 10)); }
      if (window.__AUTO) UI.S.auto = false; const s = ticks.slice().sort((x, y) => x - y), NT2 = s.length; for (const k in parts) parts[k] = +parts[k].toFixed(1);
      const dom = parts['render.total'] - (parts['view.render'] || 0) - (parts.header || 0) - (parts.mount || 0) - (parts.killCharts || 0);
      return { navMs: +navMs.toFixed(1), nodes, htmlKB, tick: { avg: +(ticks.reduce((x, y) => x + y, 0) / NT2).toFixed(1), med: +s[NT2 >> 1].toFixed(1), max: +s[NT2 - 1].toFixed(1) }, parts, domEtc: +dom.toFixed(1) }; }, v);
    views[v] = r; await close();
    console.log(v.padEnd(9), JSON.stringify(r));
  }
  /* 3. CPU 프로파일 — 한 화면에서 시간 진행 20번 */
  let prof = null;
  if (PROF) { await pg.evaluate(v => MM.UI.nav(v), PROF); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 200 }); await cdp.send('Profiler.start');
    await pg.evaluate(async () => { for (let i = 0; i < 20; i++) { MM.UI.advance(1); const b = document.querySelector('#modal.on .f button:last-child'); if (b) b.click(); } });
    const { profile } = await cdp.send('Profiler.stop'); const self = {}, byId = {}; for (const n of profile.nodes) byId[n.id] = n; const dt = {}; for (let i = 0; i < profile.samples.length; i++) dt[profile.samples[i]] = (dt[profile.samples[i]] || 0) + (profile.timeDeltas[i] || 0);
    for (const n of profile.nodes) { const f = n.callFrame, k = `${f.functionName || '(anon)'} ${path.basename(f.url || '')}:${f.lineNumber + 1}`; self[k] = (self[k] || 0) + (dt[n.id] || 0) / 1000; }
    prof = Object.entries(self).sort((a, b) => b[1] - a[1]).slice(0, 30).map(([k, v]) => [k, +v.toFixed(1)]); console.log('PROFILE self ms (20 ticks on ' + PROF + '):'); for (const [k, v] of prof) console.log('  ' + String(v).padStart(7) + '  ' + k); }
  /* 3-2. 타임라인 추적 — 시간 진행 10번에서 강제 레이아웃(Layout) · 스타일 계산 횟수와 그걸 부른 자리 */
  const TRACE = opt('--trace'); let trace = null;
  if (TRACE) { await pg.evaluate(v => MM.UI.nav(v), TRACE); const evs = []; cdp.on('Tracing.dataCollected', d => evs.push(...d.value));
    await cdp.send('Tracing.start', { categories: 'devtools.timeline,disabled-by-default-devtools.timeline.stack', transferMode: 'ReportEvents' });
    await pg.evaluate(async () => { for (let i = 0; i < 10; i++) { MM.UI.advance(1); const b = document.querySelector('#modal.on .f button:last-child'); if (b) b.click(); } });
    await new Promise(r => { cdp.once('Tracing.tracingComplete', r); cdp.send('Tracing.end'); });
    const agg = {}; let lay = 0, layMs = 0, sty = 0, styMs = 0;
    for (const e of evs) { if (e.ph !== 'X') continue; if (e.name === 'Layout' || e.name === 'UpdateLayoutTree') { const ms = (e.dur || 0) / 1000; if (e.name === 'Layout') { lay++; layMs += ms; } else { sty++; styMs += ms; }
      const st = (e.args && e.args.beginData && e.args.beginData.stackTrace) || []; const f = st[0]; const k = e.name + ' ← ' + (f ? `${f.functionName || '(anon)'} ${path.basename(f.url)}:${f.lineNumber + 1}` : '(프레임 그리기 — 강제 아님)'); agg[k] = agg[k] || [0, 0]; agg[k][0]++; agg[k][1] += ms; } }
    trace = { layouts: lay, layoutMs: +layMs.toFixed(1), styleRecalcs: sty, styleMs: +styMs.toFixed(1), by: Object.entries(agg).sort((a, b) => b[1][1] - a[1][1]).slice(0, 14).map(([k, v]) => [k, v[0], +v[1].toFixed(1)]) };
    console.log(`TRACE 10 ticks on ${TRACE}: Layout ${lay}회 ${layMs.toFixed(1)}ms · 스타일 ${sty}회 ${styMs.toFixed(1)}ms`); for (const [k, n, ms] of trace.by) console.log('  ' + String(ms).padStart(7) + 'ms ' + String(n).padStart(3) + '회  ' + k); }
  if (CPU > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  /* 4. 저장 · 불러오기 · 메모리 */
  const sv = await pg.evaluate(() => { const UI = MM.UI, G = UI.S.G; let a = performance.now(); const raw = MM.serialize(G); const ser = performance.now() - a; a = performance.now(); const pk = MM.pack ? MM.pack(raw) : raw; const pack = performance.now() - a;
    a = performance.now(); let lsOk = true; try { localStorage.setItem('perf-probe', raw.length < 2.5e6 ? raw : pk); } catch (e) { lsOk = false; } const ls = performance.now() - a; try { localStorage.removeItem('perf-probe'); } catch (e) { }
    a = performance.now(); let rest = null, rerr = null; try { rest = MM.restore(raw); } catch (e) { rerr = String(e.message || e); } const rs = performance.now() - a;
    const same = rest ? MM.serialize(rest) === raw : false;
    const top = Object.entries(G.P).map(([k, v]) => [k, JSON.stringify(v === undefined ? null : v).length]).sort((x, y) => y[1] - x[1]).slice(0, 14).map(([k, n]) => [k, Math.round(n / 1024)]);
    return { rawKB: Math.round(raw.length / 1024), packedKB: Math.round(pk.length / 1024), serializeMs: +ser.toFixed(1), packMs: +pack.toFixed(1), localStorageMs: +ls.toFixed(1), localStorageOk: lsOk, restoreMs: +rs.toFixed(1), restoreSame: same, restoreErr: rerr, topKB: top }; });
  await cdp.send('HeapProfiler.collectGarbage'); const mem = await pg.evaluate(() => performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null);
  const res = { years: YEARS, saveFile: SAVE || null, loadSaveMs: +tRestore.toFixed(0), cpuThrottle: CPU, initialLoadMs: tLoad, engine: eng, views, save: sv, heapMB: mem, errors: errs.slice(0, 10), profile: prof, trace };
  console.log('ENGINE', JSON.stringify(eng)); console.log('SAVE', JSON.stringify(sv)); console.log('LOAD save→game ms', tRestore.toFixed(0)); console.log('HEAP MB', mem, '· initial load ms', tLoad, '· errors', errs.length);
  if (OUT) fs.writeFileSync(OUT, JSON.stringify(res, null, 1));
  await br.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
