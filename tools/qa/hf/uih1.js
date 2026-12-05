// HUMAN FACTOR H1 화면 확인(브라우저): PEOPLE — 목록 · 탭 · 프로필 · 관계에서 다른 사람으로 이동 · 옛 저장(등록소 없음) 열기. 폭 1280 · 390.
// 화면을 그려도 경제 상태가 바뀌지 않는지, 화면의 사람 수가 엔진 값과 같은지 함께 본다. 화면 폭 시험이지 실제 휴대폰 시험이 아니다.
// 사용: PLAYWRIGHT=/opt/npm-tools/node_modules/playwright CHROME=/usr/bin/google-chrome SHOTS=/tmp/shots node tools/qa/hf/uih1.js
const http = require('http'), fs = require('fs'), path = require('path'), vm = require('vm'), ROOT = path.join(__dirname, '../../..'), { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
globalThis.window = globalThis; const html = fs.readFileSync(ROOT + '/index.html', 'utf8');
for (const f of [...html.matchAll(/<script src="js\/([^"]+)\.js"/g)].map(m => m[1]).filter(f => !/^ui-|icons|notices|share|daily|onboard/.test(f))) vm.runInThisContext(fs.readFileSync(ROOT + '/js/' + f + '.js', 'utf8'), { filename: f });
const MM = globalThis.MM, step = (G, n) => { for (let i = 0; i < n; i++) { if (G.P.pend) MM.decide(G, G.P.pend.def); MM.advance(G); } };
let failed = 0; const ok = (c, m) => { if (!c) { failed++; console.log('FAIL  ' + m); } else if (process.env.V) console.log('ok    ' + m); };
function world(seed) {
  const G = MM.newGame({ seed, camp: 'free', diff: 'normal', monthly: 0 }); MM.flow(G.P, G.M, 8000e8 - G.P.cash); step(G, 21); MM.bizFound(G, { mk: 'soft', name: '가온', tick: 'GAON', cap: 300e8 }); step(G, 42);
  const c = MM.ensureBiz(G.P).cos.find(x => x.owner === 'me'); for (const role of ['CTO', 'CMO', 'COO', 'CFO']) { const t = MM.talents(G.P).filter(t => !t.emp && !t.gone && !t.self && MM.TAL_FIELDS[t.field].roles.includes(role)).sort((a, b) => MM.talRole(b, role) - MM.talRole(a, role))[0]; if (t) MM.talOffer(G, c.id, t.id, { role, sal: MM.talWant(t) * 1.6, opt: 0.02, term: 3 }); }
  MM.acFound(G, '가온대학교', 2000e8); for (const k in MM.AC_DEPTS) MM.acDept(G, k); for (const t of MM.talents(G.P)) if (!t.emp && !t.gone && t.age >= 28) t.known = 2; MM.acView(G); for (const x of MM.acProfCands(G).filter(x => !x.full).slice(0, 6)) MM.acProfHire(G, x.t.id);
  for (const r of ['chief', 'wm', 'buyer', 'estate', 'scout', 'sec']) MM.ofHire(G, MM.ofCandidates(G).filter(x => x.role === r)[0].key); MM.ofRules(G, 1e9); for (let i = 0; i < 20; i++) G.P.office.cmds.push({ id: 'T' + i, k: 'FIN_REPORT', st: 'done', by: 'x', d0: 0, log: [] });
  MM.foOpen(G); MM.foHire(G, MM.foCands(G).filter(x => !x.small).sort((a, b) => b.sk - a.sk)[0].key); MM.foMandate(G, { strat: 'balanced', autoLim: 5e8 }); MM.foFund(G, 1000e8); step(G, 252);
  MM.ofFire(G, G.P.office.staff.find(s => s.role === 'buyer').id); MM.foFire(G, '해임'); const role = Object.keys(c.execs).find(r => c.execs[r] && c.execs[r].tid && !c.execs[r].self); if (role) MM.talFire(G, c.id, role); step(G, 300); return G;
}
const G = world(23); ok(MM.hfAudit(G).length === 0, '준비: 감사 ' + MM.hfAudit(G).join(' / ')); const C0 = MM.hfCount(G); ok(C0.mine >= 10 && C0.ex >= 3, '준비: 내 사람 ' + C0.mine + ' · 거쳐 간 사람 ' + C0.ex);
const SAVE = MM.serialize(G), OLD = (() => { const o = JSON.parse(SAVE); delete o.player.hf; return JSON.stringify(o); })(), NEW = MM.serialize((() => { const g = MM.newGame({ seed: 7, camp: 'free', diff: 'normal' }); step(g, 3); return g; })());
if (process.env.SHOTS) fs.mkdirSync(process.env.SHOTS, { recursive: true });
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => { const rel = path.normalize(decodeURIComponent(req.url.split('?')[0])).replace(/^[/\\]+/, '') || 'index.html', f = path.join(ROOT, rel); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
(async () => { await new Promise(r => server.listen(0, '127.0.0.1', r)); const BASE = `http://127.0.0.1:${server.address().port}/`, SH = process.env.SHOTS, browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  for (const [W, H] of [[1280, 860], [390, 844]]) for (const [name, save] of [['사람 많은 판', SAVE], ['옛 저장', OLD], ['새 게임', NEW]]) {
    const ctx = await browser.newContext({ viewport: { width: W, height: H } }), page = await ctx.newPage(), errors = [], T = `${W} ${name}`; await ctx.route('**/*', r => (r.request().url().startsWith(BASE) ? r.continue() : r.abort()));
    page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_FAILED/.test(m.text())) errors.push(m.text().slice(0, 200)); }); page.on('pageerror', e => errors.push('PE ' + String(e).slice(0, 240)));
    const bad = async () => { const t = await page.evaluate(() => (document.querySelector('#view') || { innerText: '' }).innerText); return (t.match(/.{0,30}(undefined|NaN|\[object|null).{0,30}/) || [''])[0].replace(/\s+/g, ' '); }, over = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), shot = async n => { if (SH) await page.screenshot({ path: `${SH}/hf_${W}_${name.replace(/\s+/g, '_')}_${n}.png`, fullPage: true }); };
    await page.goto(BASE); await page.waitForTimeout(400); await page.evaluate(v => { localStorage.clear(); localStorage.setItem(MM.UI.KEY, v); }, save); await page.reload(); await page.waitForTimeout(900); for (let i = 0; i < 8 && await page.$('#modal.on'); i++) { await page.evaluate(() => MM.UI.closeModal()); await page.waitForTimeout(80); }
    ok(await page.evaluate(() => !!MM.UI.S.G), `${T}: 저장이 열림`); if (name === '옛 저장') ok(await page.evaluate(() => !MM.UI.S.P.hf || MM.UI.S.P.hf.d0 < 0 || !!MM.UI.S.P.hf.mig), `${T}: 등록소 없이 시작`);
    const econ = () => page.evaluate(() => { const G = MM.UI.S.G, P = G.P; return JSON.stringify([P.cash, P.pos, MM.wealth(P, G.M).total, P.biz && P.biz.cos.map(c => [c.cash, c.shares, c.execs]), P.office && P.office.staff.map(s => [s.id, s.pay, s.sat]), P.fo && P.fo.mgr && P.fo.mgr.key, P.ac && P.ac.fund, P.world.tal.list.length, P.dlg && P.dlg.x && P.dlg.x.cv.length]); });
    const e0 = await econ();
    ok(await page.$('[data-act="nav"][data-v="people"]'), `${T}: 메뉴에 PEOPLE`); await page.evaluate(() => MM.UI.nav('people')); await page.waitForTimeout(300);
    ok(await page.evaluate(() => MM.UI.S.view === 'people' && !!document.querySelector('.hf-wrap')), `${T}: PEOPLE 화면`);
    for (const tab of ['mine', 'ex', 'rival', 'world', 'all']) { await page.evaluate(t => { MM.UI.S.v.hf.tab = t; MM.UI.S.v.hf.sel = null; MM.UI.render(); }, tab); await page.waitForTimeout(120);
      const r = await page.evaluate(t => { const G = MM.UI.S.G, v = MM.UI.S.v.hf, L = MM.hfPeople(G, v.tab === 'all' ? null : v.tab); return { tab: v.tab, rows: document.querySelectorAll('.hf-list .hf-row').length - 1, n: Math.min(200, L.length), sel: v.sel, name: (document.querySelector('.hf-head h2') || {}).textContent, want: v.sel === 'me' ? MM.HF_TXT.me : (MM.hfPerson(G, v.sel) || {}).name, panels: document.querySelectorAll('.hf-wrap .pn').length }; }, tab);
      ok(r.rows === r.n, `${T} ${tab}: 목록 ${r.rows}줄 = 엔진 ${r.n}명 (탭 ${r.tab})`); ok(r.name === r.want && r.panels >= 4, `${T} ${tab}: 프로필 ${r.name} = ${r.want} · 패널 ${r.panels}`);
      ok(!(await bad()), `${T} ${tab}: undefined · NaN · null (${await bad()})`); ok(await over() <= 1, `${T} ${tab}: 가로 넘침 ${await over()}px`); if (tab === 'mine' || tab === 'ex') await shot(tab); }
    /* 사람마다 프로필을 열어 본다(탭 전체) — 어느 사람에서도 깨진 글자 · 넘침 · 오류가 없어야 한다 */
    const ids = await page.evaluate(() => ['me'].concat(MM.hfPeople(MM.UI.S.G).map(p => p.id))); let broken = '';
    for (const id of ids) { await page.evaluate(i => { MM.UI.S.v.hf.tab = 'all'; MM.UI.S.v.hf.sel = i; MM.UI.render(); }, id); const b = await bad(), o = await over(); if (b || o > 1) { broken = `${id}: ${b} 넘침 ${o}`; break; } }
    ok(!broken, `${T}: 프로필 ${ids.length}명 전부 정상 (${broken})`);
    /* 목록 단추 · 관계에서 다른 사람으로 */
    await page.evaluate(() => { MM.UI.S.v.hf.tab = 'rival'; MM.UI.S.v.hf.sel = 'h1'; MM.UI.render(); }); await page.waitForTimeout(100); await page.click('.hf-list .hf-row[data-id="h3"]'); await page.waitForTimeout(150);
    ok(await page.evaluate(() => MM.UI.S.v.hf.sel === 'h3' && document.querySelector('.hf-head h2').textContent === '강태오'), `${T}: 목록에서 강태오 선택`);
    const tie = await page.$('.hf-tie'); ok(tie, `${T}: 관계 목록`); if (tie) { const to = await tie.getAttribute('data-id'); await tie.click(); await page.waitForTimeout(150); ok(await page.evaluate(t => MM.UI.S.v.hf.sel === t, to), `${T}: 관계를 눌러 그 사람으로 이동`); }
    await shot('profile');
    if (name !== '새 게임') { const m = await page.evaluate(() => { const G = MM.UI.S.G, H = G.P.hf, ex = MM.hfPeople(G, 'ex'), p = ex.find(z => z.keys.some(k => /^of:/.test(k))); return { past: H.mig ? H.mig.past : -1, ex: ex.length, key: p ? MM.hfKeyOf(G, p.id) : '', pid: p ? p.id : '', audit: MM.hfAudit(G), err: G.P.hfErr || null }; });
      ok(m.ex >= 3 && m.key === 'person:' + m.pid, `${T}: 거쳐 간 사람 ${m.ex}명 · 떠난 직원 키 ${m.key}`); if (name === '옛 저장') ok(m.past >= 2, `${T}: 옛 저장에서 되살린 사람 ${m.past}`); ok(m.audit.length === 0 && !m.err, `${T}: 감사 ${m.audit.join(' / ')} ${m.err || ''}`); }
    ok(await econ() === e0, `${T}: 화면을 그려도 경제 상태가 그대로`);
    /* 하루 진행 뒤에도 정상 · 저장 */
    await page.evaluate(() => MM.UI.advance(5)); await page.waitForTimeout(500); for (let i = 0; i < 8 && await page.$('#modal.on'); i++) { await page.evaluate(() => MM.UI.closeModal()); await page.waitForTimeout(80); }
    ok(await page.evaluate(() => { MM.UI.nav('people'); return MM.hfAudit(MM.UI.S.G).length === 0 && !MM.UI.S.P.hfErr; }), `${T}: 5일 진행 뒤 감사`); ok(!(await bad()), `${T}: 진행 뒤 화면 (${await bad()})`);
    ok(await page.evaluate(() => { MM.UI.save(); const raw = localStorage.getItem(MM.UI.KEY), s = MM.restore(raw); return !!s.P.hf && Object.keys(s.P.hf.p).length === Object.keys(MM.UI.S.P.hf.p).length; }), `${T}: 저장 → 다시 읽기에 등록소가 그대로`);
    ok(/build \d/.test(await page.evaluate(() => document.querySelector('.foot').innerText)), `${T}: 푸터 빌드 표시`);
    ok(errors.length === 0, `${T}: 콘솔 오류 ${errors.length} — ${errors.slice(0, 2).join(' | ')}`); await ctx.close(); }
  await browser.close(); server.close(); console.log(failed ? `FAIL ${failed}` : 'ALL OK (PEOPLE 화면 1280 · 390 × 사람 많은 판 · 옛 저장 · 새 게임)'); process.exit(failed ? 1 : 0); })().catch(e => { console.error(e); process.exit(1); });
