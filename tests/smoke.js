/* 브라우저 스모크 테스트 — 실행: node tests/smoke.js  (Playwright 필요: npm i -D playwright && npx playwright install chromium)
   로컬 서버로 게임을 띄우고 외부 접속을 모두 막은 채로: 첫 화면 → 게임 시작 → 1개월 진행 → 차트·글꼴 확인 → 새로고침 후 이어하기
   → 옛 형식 저장 불러오기 → 깨진 저장 보관(rescue)과 자동 백업 복구까지 확인한다. 콘솔 오류가 하나라도 나면 실패. */
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' };

const server = http.createServer((req, res) => {
  const rel = path.normalize(decodeURIComponent(req.url.split('?')[0])).replace(/^[/\\]+/, '') || 'index.html', f = path.join(ROOT, rel);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});

let failed = 0; const ok = (cond, msg) => { console.log((cond ? 'ok    ' : 'FAIL  ') + msg); if (!cond) failed++; };
const BROKEN = '{"app":"MARKET MASTERS","broken":';

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const BASE = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch(), ctx = await browser.newContext({ viewport: { width: 1280, height: 860 } }), page = await ctx.newPage();
  const external = [], errors = [];
  await ctx.route('**/*', route => { const u = route.request().url(); if (u.startsWith(BASE)) route.continue(); else { external.push(u); route.abort(); } });
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push(String(e)));
  const closeModals = async () => { for (let i = 0; i < 12; i++) { if (!(await page.$('#modal.on'))) return; const b = await page.$('#modal.on .f button:last-child') || await page.$('#modal.on button'); if (!b) return; await b.click(); await page.waitForTimeout(150); } };
  /* 첫 화면의 시작 버튼: 8.5.3 온보딩 뒤로는 onbStart(가이드와 함께 시작). 예전 startGame도 받아 준다 */
  const START = '[data-act="onbStart"], [data-act="startGame"]';
  const inGame = () => page.evaluate(sel => document.querySelector(sel) === null, START);
  const settle = async () => { await page.waitForTimeout(800); await closeModals(); };

  // 1. 첫 화면
  await page.goto(BASE); await page.waitForSelector(START, { timeout: 15000 });
  ok(await page.evaluate(() => typeof LightweightCharts === 'object'), '차트 라이브러리가 로컬 사본에서 로드됨');
  ok(!!(await page.$('[data-act="import"]')), '첫 화면에 「저장 불러오기」 버튼이 있음');

  // 2. 게임 시작 → 1개월
  await page.click(START); await settle();
  const month = await page.$('button:has-text("1개월")'); ok(!!month, '「1개월」 버튼이 있음');
  if (month) { await month.click(); await settle(); }
  const KEY = await page.evaluate(() => MM.UI.KEY), save1 = await page.evaluate(k => localStorage.getItem(k), KEY);
  ok(!!save1, '자동 저장됨 (' + KEY + ')');
  const s1 = save1 ? JSON.parse(save1) : {};
  ok(s1.fmt === (await page.evaluate(() => MM.SAVE_VER)), '저장에 형식 버전 기록 (fmt=' + s1.fmt + ')');

  // 3. 차트·글꼴
  await page.evaluate(() => MM.UI.nav('market')); await settle();
  ok((await page.$$('canvas')).length > 0, '시장 화면에 차트(canvas)가 그려짐');
  await page.evaluate(() => document.fonts.ready);
  const fonts = await page.evaluate(() => ['Noto Sans KR', 'IBM Plex Mono', 'Saira Semi Condensed'].map(f => [f, [...document.fonts].some(x => x.family.replace(/["']/g, '') === f && x.status === 'loaded')]));
  for (const [f, l] of fonts) ok(l, '글꼴 로드: ' + f);
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT });

  // 4. 새로고침 → 이어하기, 자동 백업 생성
  await page.reload(); await settle();
  ok(await inGame(), '새로고침 후 게임 화면으로 이어짐');
  ok(!!(await page.evaluate(() => localStorage.getItem(MM.UI.BAK))), '불러오기 성공 시 자동 백업(UI.BAK)이 생김');   // 저장 키 이름은 게임 상수에서 읽는다 (예전 -backup → -bak)

  // 5. 옛 형식 저장(fmt 없음)
  const old = Object.assign({}, s1); delete old.fmt;
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), [KEY, JSON.stringify(old)]);
  await page.reload(); await settle();
  ok(await inGame(), '옛 형식 저장(fmt 없음)이 열림');

  // 6. 깨진 저장 → 예비 저장(UI.BAK)에서 자동 복구, 원본은 UI.RESCUE에 그대로 보관 (8.5.3 이후 설계: 첫 화면으로 보내지 않고 복구한다)
  //    새로고침할 때 pagehide가 현재 게임을 저장해 깨진 저장을 덮어쓰므로, 시험에서는 그 저장만 잠시 끈다
  await page.evaluate(([k, v]) => { MM.UI.save = () => {}; localStorage.setItem(k, v); }, [KEY, BROKEN]);
  const errN = errors.length;
  await page.reload(); await settle();
  ok(await inGame(), '깨진 저장이면 예비 저장에서 복구해 게임으로 돌아옴');
  ok((await page.evaluate(() => localStorage.getItem(MM.UI.RESCUE))) === BROKEN, '깨진 원본이 UI.RESCUE에 그대로 보관됨');
  await page.evaluate(() => MM.UI.act.import()); await page.waitForTimeout(300);
  ok(!!(await page.$('[data-act="impBak"][data-v="bak"]')), '불러오기 창에 자동 백업 버튼이 보임');
  await page.click('[data-act="impBak"][data-v="bak"]'); await page.click('[data-act="doImport"]'); await settle();
  ok(await inGame(), '자동 백업으로 게임을 되살림');
  errors.splice(errN);   // 깨진 저장을 일부러 넣은 단계의 오류는 기대한 것

  ok(external.length === 0, '외부 서버 요청 없음' + (external.length ? ': ' + external.slice(0, 5).join(', ') : ''));
  ok(errors.length === 0, '콘솔 오류 없음' + (errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''));
  await browser.close(); server.close();
  console.log(failed ? `\n${failed}개 실패` : '\n모두 통과'); process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); server.close(); process.exit(1); });
