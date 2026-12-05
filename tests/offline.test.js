/* 오프라인 동작 전제: 게임이 외부 서버에서 받아 오는 파일이 없다 — 실행: node --test tests/ */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const { ROOT } = require('./load-engine');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

/* 통합(8.6.0) 때 바뀐 점: 글꼴 CSS와 차트 스크립트는 로컬 파일을 먼저 부르고, 그 파일이 없을 때만(vendor 묶음이 빠진 미리보기 환경) onerror에서 CDN을 부른다.
   그래서 onerror="…" 안의 주소는 검사에서 빼고, 평소에 실제로 요청되는 src · href가 모두 로컬인지만 본다. */
test('index.html·styles.css·글꼴 CSS가 평소에 부르는 주소에 외부 주소(http/https, //)가 없다', () => {
  for (const f of ['index.html', 'styles.css', 'vendor/fonts/fonts.css']) {
    const t = read(f).replace(/\/\*[\s\S]*?\*\//g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/\sonerror="[^"]*"/g, '');
    const hits = t.match(/(src|href)\s*=\s*["']?(https?:)?\/\/[^"'\s>]+|url\(\s*["']?(https?:)?\/\/[^)]+\)|@import[^;]+/g);
    assert.deepStrictEqual(hits, null, f + ': ' + (hits || []).join(', '));
  }
});

test('외부 주소는 onerror 대체 경로 두 곳에만 있다', () => {
  const html = read('index.html'), on = [...html.matchAll(/\sonerror="([^"]*)"/g)].map(m => m[1]);
  assert.strictEqual(on.length, 2);
  assert.strictEqual((html.replace(/\sonerror="[^"]*"/g, '').match(/https?:\/\//g) || []).length, 0);
});

test('index.html이 부르는 로컬 파일과 글꼴 CSS가 부르는 글꼴 파일이 모두 있다', () => {
  const html = read('index.html');
  for (const m of html.matchAll(/(?:src|href)="([^"#?]+)"/g)) if (!m[1].startsWith('data:')) assert.ok(fs.existsSync(path.join(ROOT, m[1])), '없음: ' + m[1]);
  const css = read('vendor/fonts/fonts.css'), urls = [...css.matchAll(/url\(([^)]+)\)/g)].map(m => m[1]);
  assert.ok(urls.length > 100);
  for (const u of urls) assert.ok(fs.existsSync(path.join(ROOT, 'vendor/fonts', u)), '없음: ' + u);
});

test('styles.css가 쓰는 세 글꼴 이름이 글꼴 CSS에 정의돼 있다', () => {
  const css = read('vendor/fonts/fonts.css');
  for (const fam of ['Noto Sans KR', 'IBM Plex Mono', 'Saira Semi Condensed']) assert.ok(css.includes(`font-family: '${fam}'`), fam);
});

test('차트 라이브러리 사본이 라이선스 문서의 버전과 같다', () => {
  const js = read('vendor/lightweight-charts/lightweight-charts.standalone.production.js');
  assert.match(js, /Lightweight Charts™ v5\.0\.8/);
  assert.ok(fs.existsSync(path.join(ROOT, 'licenses/lightweight-charts-5.0.8-LICENSE.txt')));
});
