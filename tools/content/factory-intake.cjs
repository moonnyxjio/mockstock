#!/usr/bin/env node
/* MARKET MASTERS — GPT 콘텐츠 공장(gpt/ci-content-factory) READY 원고 인수.
   계약: 원고 브랜치 docs/content/factory/README.md · 이 저장소 docs/content/CONTENT_INTAKE.md

   사용:
     node tools/content/factory-intake.cjs --list              READY · 영수증 대조표만 출력
     node tools/content/factory-intake.cjs --dry               인수 · 시험까지 하고 되돌린다(커밋 · 푸시 없음 — Actions용)
     node tools/content/factory-intake.cjs                     인수 브랜치에 커밋 · 푸시(배포 없음)
     node tools/content/factory-intake.cjs --deploy            위 + 빌드 id 갱신 · tools/deploy.sh · 영수증 배포 상태 기록
   옵션: --src <브랜치>(기본 gpt/ci-content-factory) · --remote <원격>(기본 origin) · --vol NN(그 권만)

   규칙
   - 원고 브랜치 전체를 병합하지 않는다. READY 기록이 가리키는 docs/content/conv-volNN(.md|.json|-manifest.json)만,
     기록된 blob SHA와 원고 브랜치의 실제 blob이 같을 때만 최신 main 위로 가져온다.
   - 원고를 고치지 않는다. 시험이 실패하면 원고 파일을 되돌리고 BLOCKED 영수증만 main에 남긴다.
   - 영수증: docs/content/factory/volNN.receipt.json. 같은 READY(blob)에 영수증이 이미 있으면 다시 하지 않는다.
     GPT가 같은 권의 READY를 새로 쓰면(blob이 바뀌면) 다시 인수한다.
   - 강제 푸시 없음. 배포 실패를 숨기지 않는다(영수증 deploy.state = FAILED, 종료 코드 ≠ 0). */
'use strict';
const { execSync, spawnSync } = require('child_process');
const fs = require('fs'), path = require('path');

const A = process.argv.slice(2), opt = k => { const i = A.indexOf(k); return i >= 0 ? A[i + 1] : null; };
const SRC = opt('--src') || 'gpt/ci-content-factory', R = opt('--remote') || 'origin', ONLY = opt('--vol');
const LIST = A.includes('--list'), DRY = A.includes('--dry'), DEPLOY = A.includes('--deploy') && !DRY;
const ROOT = execSync('git rev-parse --show-toplevel').toString().trim(); process.chdir(ROOT);
const SR = `refs/remotes/${R}/${SRC}`, MR = `refs/remotes/${R}/main`;
const FD = 'docs/content/factory', SRC_RE = /^docs\/content\/conv-vol(\d+)(\.md|\.json|-manifest\.json)$/, HEX = /^[0-9a-f]{40}$/;
const nn = v => String(v).padStart(2, '0');

const sh = (c, o = {}) => execSync(c, { stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 << 20, ...o }).toString().trim();
const tryv = c => { try { return sh(c); } catch (e) { return null; } };
const run = (cmd, args) => { const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 64 << 20 }); return { ok: r.status === 0, out: (r.stdout || '') + (r.stderr || '') }; };
const die = m => { console.error('FACTORY INTAKE FAILED: ' + m); process.exit(1); };
const today = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10); // KST

/* READY 기록에서 원고 경로 · blob SHA 쌍을 찾는다 — 필드 이름에 기대지 않고, 한 객체 안의 경로 + 40자리 해시, 또는 {경로: 해시} 맵 */
function sources(ready) {
  const got = {};
  (function walk(o) {
    if (Array.isArray(o)) return o.forEach(walk);
    if (!o || typeof o !== 'object') { if (typeof o === 'string' && SRC_RE.test(o) && !(o in got)) got[o] = null; return; }
    const vals = Object.values(o), ps = vals.filter(v => typeof v === 'string' && SRC_RE.test(v)), hs = vals.filter(v => typeof v === 'string' && HEX.test(v));
    if (ps.length === 1 && hs.length >= 1) {
      const k = Object.keys(o).find(k => /blob/i.test(k) && HEX.test(o[k])) || Object.keys(o).find(k => HEX.test(o[k]) && !/commit/i.test(k));
      if (k) got[ps[0]] = o[k];
    }
    for (const [k, v] of Object.entries(o)) if (SRC_RE.test(k) && typeof v === 'string' && HEX.test(v)) got[k] = v;
    vals.forEach(walk);
  })(ready);
  return got;
}
const pick = (o, re) => { let r; (function w(x) { if (r !== undefined || !x || typeof x !== 'object') return; for (const [k, v] of Object.entries(x)) { if (r === undefined && re.test(k) && (typeof v === 'number' || typeof v === 'string')) { r = v; return; } } Object.values(x).forEach(w); })(o); return r; };

/* 1. 받기 */
if (!LIST && !DRY && sh('git status --porcelain')) die('커밋하지 않은 변경이 있음');
try { sh(`git fetch -q ${R} +refs/heads/main:${MR} +refs/heads/${SRC}:${SR}`); } catch (e) { die(`원격을 받지 못함 (${R} main · ${SRC}): ${e.stderr || e.message}`); }
const srcCommit = sh(`git rev-parse ${SR}`), mainCommit = sh(`git rev-parse ${MR}`);

/* 2. READY ↔ 영수증 대조 */
const readyFiles = (tryv(`git ls-tree --name-only ${SR} ${FD}/`) || '').split('\n').filter(f => /\/vol\d+\.ready\.json$/.test(f));
const rows = readyFiles.map(f => {
  const vol = +f.match(/vol(\d+)\.ready/)[1], blob = sh(`git rev-parse ${SR}:${f}`), rp = `${FD}/vol${nn(vol)}.receipt.json`;
  let rc = null; const t = tryv(`git show ${MR}:${rp}`); if (t) try { rc = JSON.parse(t); } catch (e) { rc = { status: 'UNREADABLE' }; }
  const done = rc && rc.ready && rc.ready.blob === blob;
  return { vol, f, blob, rp, rc, pending: !done && (!ONLY || +ONLY === vol) };
}).sort((a, b) => a.vol - b.vol);
console.log(`원고 브랜치 ${SRC} @ ${srcCommit.slice(0, 7)} · main @ ${mainCommit.slice(0, 7)} · READY ${rows.length}건`);
for (const r of rows) console.log(`  VOL.${nn(r.vol)}  READY ${r.blob.slice(0, 7)}  영수증 ${r.rc ? `${r.rc.status}${r.rc.ready && r.rc.ready.blob !== r.blob ? ' (이전 READY — 새로 인수 필요)' : ''}` : '없음'}${r.pending ? '  ← 인수 대상' : ''}`);
const todo = rows.filter(r => r.pending);
if (LIST) process.exit(0);
if (!todo.length) { console.log('NO PENDING: 인수할 새 READY 없음'); process.exit(0); }
if (todo.filter(r => !r.rc).length >= 3) console.log(`주의: 영수증 없는 READY ${todo.length}건 — 인수 병목 (원고 계약: 3건 이상이면 GPT가 대량 생산을 멈추고 대조)`);

/* 3. 최신 main 위 인수 브랜치 */
const startBranch = tryv('git rev-parse --abbrev-ref HEAD');
const IB = `claude/factory-intake-${todo.map(r => 'vol' + nn(r.vol)).join('-')}`;
if (!DRY) sh(`git checkout -q -B ${IB} ${MR}`);
else { if (sh('git status --porcelain')) die('--dry도 깨끗한 작업 트리가 필요'); sh(`git checkout -q --detach ${MR}`); }

const receipts = [];
for (const r of todo) {
  const V = nn(r.vol), log = [];
  let ready; try { ready = JSON.parse(sh(`git show ${SR}:${r.f}`)); } catch (e) { ready = null; }
  const rc = { schema: 'mm-conv-receipt-v1', volume: r.vol, status: 'BLOCKED', reason: null, checked_at: new Date().toISOString(),
    ready: { path: r.f, blob: r.blob, branch: SRC, branch_commit: srcCommit, declared: ready ? { range: pick(ready, /range|ids?$/i), convs: pick(ready, /^(count|convs|graphs|total)$/i), active: pick(ready, /active/i), inactive: pick(ready, /^inactive(count)?$/i), source_commit: pick(ready, /source.?commit/i) } : null },
    sources: [], base_main: mainCommit, integration_branch: DRY ? null : IB, integration_commit: null,
    counts: null, inactive: null, tests: {}, deploy: { state: DRY ? 'DRY_RUN' : 'NOT_DEPLOYED' } };
  const block = m => { rc.reason = m; console.log(`  VOL.${V} BLOCKED — ${m}`); };
  if (!ready) { block('READY 기록이 JSON이 아님'); receipts.push(rc); continue; }
  /* 3-1. 원고 경로 · blob 확인 */
  const src = sources(ready), paths = Object.keys(src);
  const bad = paths.filter(p => +p.match(SRC_RE)[1] !== r.vol);
  if (!paths.some(p => p === `docs/content/conv-vol${V}.md`)) { block(`READY에 원고 docs/content/conv-vol${V}.md가 없음`); receipts.push(rc); continue; }
  if (bad.length) { block('READY가 다른 권의 파일을 가리킴: ' + bad.join(', ')); receipts.push(rc); continue; }
  let ok = true;
  for (const p of paths) {
    const actual = tryv(`git rev-parse ${SR}:${p}`), onMain = tryv(`git rev-parse ${MR}:${p}`);
    rc.sources.push({ path: p, declared_blob: src[p], actual_blob: actual, replaces_main_blob: onMain && onMain !== actual ? onMain : null });
    if (!src[p]) { ok = false; block(`blob SHA가 기록되지 않음: ${p}`); }
    else if (!actual) { ok = false; block(`원고 브랜치에 파일이 없음: ${p}`); }
    else if (actual !== src[p]) { ok = false; block(`blob 불일치 ${p}: READY ${src[p].slice(0, 7)} ≠ 실제 ${actual.slice(0, 7)} (READY 뒤에 원고가 바뀜)`); }
  }
  if (!ok) { receipts.push(rc); continue; }
  /* 3-2. 원고만 가져와 통합 · 시험 */
  sh(`git checkout ${SR} -- ${paths.join(' ')}`);
  const b = run('node', ['tools/content/conv-build.cjs']); const bl = b.out.trim().split('\n'); const sum = bl.find(l => /^권 \d+ · 대화/.test(l)) || bl.slice(-1)[0];
  rc.tests.conv_build = { ok: b.ok, summary: sum, errors: bl.filter(l => /^오류 /.test(l)).slice(0, 30) };
  let st = null; try { st = JSON.parse(fs.readFileSync('docs/content/CONV_STATUS.json', 'utf8')).vols.find(x => x.vol === r.vol); } catch (e) { }
  if (st) { rc.counts = { convs: st.convs, active: st.active, inactive: st.inactive, retired: st.retired, paths_tested: st.paths, manuscript_sha16: st.sha }; rc.inactive = st.reasons || Object.fromEntries(Object.entries(st.state || {}).filter(([, s]) => s !== 'active')); }
  if (st) { const ids = Object.keys(st.state || {}), ix = (() => { try { return fs.readFileSync('docs/content/CONV_INDEX.md', 'utf8').split('## 경고')[1] || ''; } catch (e) { return ''; } })().split('\n').filter(l => l.startsWith('- ') && ids.some(i => l.includes(i)));
    rc.tests.conv_build.warnings = { count: ix.length, sample: ix.slice(0, 25).map(l => l.slice(2)) }; }
  if (b.ok) {
    const t = run('node', ['--test', ...fs.readdirSync('tests').filter(f => f.endsWith('.test.js')).map(f => 'tests/' + f)]);
    const n = k => +((t.out.match(new RegExp('^# ' + k + ' (\\d+)', 'm')) || [])[1] || 0);
    rc.tests.unit = { ok: t.ok && n('fail') === 0, pass: n('pass'), fail: n('fail'), failed: (t.out.match(/^not ok .*$/mg) || []).slice(0, 20),
      covers: '대화 그래프 · 모든 길 · 경제 불변(시장·장부 2년×시드 2) · 저장/불러오기 · 원고 개정 저장 호환 · 결정성 · 대사 · 잔액 · 오프라인' };
    const s = run('node', ['tools/qa/ci/conv-scale.cjs', '2500', '2']); rc.tests.scale_2500 = { ok: s.ok, summary: s.out.trim().split('\n').slice(-4) };
  }
  const pass = b.ok && rc.tests.unit && rc.tests.unit.ok && rc.tests.scale_2500 && rc.tests.scale_2500.ok;
  if (!pass) {
    block(!b.ok ? 'conv-build 검증 실패' : !rc.tests.unit.ok ? `회귀 시험 실패 ${rc.tests.unit.fail}건` : '규모 예산 초과');
    sh('git reset -q --hard HEAD'); sh('git clean -qfd -- docs/content js'); receipts.push(rc); continue; // 원고 · 생성물 되돌림
  }
  rc.status = 'INTEGRATED';
  console.log(`  VOL.${V} INTEGRATED — ${sum}`);
  if (!DRY) { sh('git add -A'); sh(`git commit -qm "원고 인수 VOL.${V}: GPT 콘텐츠 공장 READY ${r.blob.slice(0, 7)} (원고 브랜치 ${srcCommit.slice(0, 7)}) — 활성 ${st.active}/${st.convs} · 길 ${st.paths}"`); rc.integration_commit = sh('git rev-parse HEAD'); }
  else { sh('git reset -q --hard HEAD'); sh('git clean -qfd -- docs/content js'); }
  receipts.push(rc);
}

const writeReceipts = () => { fs.mkdirSync(FD, { recursive: true }); for (const rc of receipts) fs.writeFileSync(`${FD}/vol${nn(rc.volume)}.receipt.json`, JSON.stringify(rc, null, 1) + '\n'); };
const integrated = receipts.filter(r => r.status === 'INTEGRATED');
if (DRY) {
  console.log(JSON.stringify(receipts, null, 1));
  if (startBranch && startBranch !== 'HEAD') sh(`git checkout -q ${startBranch}`);
  process.exit(receipts.some(r => r.status !== 'INTEGRATED') ? 2 : 0);
}

/* 4. 빌드 id — 원고가 들어가면 생성 팩이 바뀌므로 id를 바꾼다(버전 숫자는 그대로, 날짜 · 순번만) */
if (DEPLOY && integrated.length) {
  const bf = 'js/build.js'; let s = fs.readFileSync(bf, 'utf8');
  const ver = s.match(/ver: '([^']+)'/)[1], d = today().replace(/-/g, '');
  // 그날의 순번(a, b, …)은 버전과 관계없이 하루 전체에서 이어진다 — 오늘 쓴 가장 큰 순번 다음
  const seq = ((fs.readFileSync('docs/BUILDS.md', 'utf8') + s).match(new RegExp('\\+' + d + '([a-z]+)', 'g')) || []).map(x => x.slice(9));
  const rank = x => x.length * 100 + x.charCodeAt(x.length - 1), last = seq.sort((a, b) => rank(a) - rank(b)).pop();
  const nx = !last ? 'a' : last.endsWith('z') ? last + 'a' : last.slice(0, -1) + String.fromCharCode(last.charCodeAt(last.length - 1) + 1);
  const id = `${ver}+${d}${nx}`;
  const vols = integrated.map(r => 'conv-vol' + nn(r.volume));
  s = s.replace(/id: '[^']+'/, `id: '${id}'`).replace(/name: '[^']+'/, `name: 'CONTENT ${integrated.map(r => 'VOL.' + nn(r.volume)).join(' · ')}'`).replace(/date: '[^']+'/, `date: '${today()}'`)
    .replace(/has: \[([^\]]*)\]/, (m, l) => `has: [${l}${vols.filter(v => !l.includes(`'${v}'`)).map(v => `, '${v}'`).join('')}]`);
  fs.writeFileSync(bf, s);
  run('node', ['tools/content/conv-build.cjs']); // 상태 기록의 통합 빌드 = 새 id
  fs.appendFileSync('docs/BUILDS.md', `| \`${id}\` | 원고 인수 커밋(+ 영수증 커밋) | ○ | ○ 오프라인 배포본 (factory-intake --deploy, main = gh-pages 재조회) | — (아티팩트는 정기 인수 작업이 따로 동기화) | 직전 빌드 + GPT 콘텐츠 공장 ${integrated.map(r => `VOL.${nn(r.volume)}(활성 ${r.counts.active}/${r.counts.convs})`).join(' · ')} |\n`);
  for (const rc of integrated) rc.build = id;
}
for (const rc of integrated) rc.deploy = { state: DEPLOY ? 'PENDING' : 'NOT_DEPLOYED', note: DEPLOY ? null : '인수 브랜치만 푸시 — main · Pages 배포 전' };
writeReceipts();
sh('git add -A');
sh(`git commit -qm "원고 인수 영수증: ${receipts.map(r => `VOL.${nn(r.volume)} ${r.status}`).join(' · ')}"`);
const p = run('git', ['push', '-q', R, `HEAD:refs/heads/${IB}`]);
if (!p.ok) die('인수 브랜치 푸시 실패: ' + p.out);
console.log(`인수 브랜치 ${IB} 푸시 @ ${sh('git rev-parse --short HEAD')}`);
if (!DEPLOY) { console.log('배포하지 않음(--deploy 없음). 영수증은 인수 브랜치에만 있다 — main 기록은 배포 때.'); process.exit(receipts.some(r => r.status !== 'INTEGRATED') ? 2 : 0); }

if (!integrated.length) { // 통합된 권 없음 — BLOCKED 영수증만 main에 남긴다(문서만 바뀜)
  const d0 = run('bash', ['tools/deploy.sh']); if (!d0.ok) die('BLOCKED 영수증을 main에 올리지 못함: ' + d0.out.trim().split('\n').pop());
  console.log('FACTORY INTAKE: 통합 0 · ' + receipts.map(r => `VOL.${nn(r.volume)} BLOCKED — ${r.reason}`).join(' · ')); process.exit(2); }

/* 5. 배포 — tools/deploy.sh(빨리감기 · 강제 없음 · 재조회). main이 앞서 있으면 한 번만 다시 쌓고 재시험 */
let d = run('bash', ['tools/deploy.sh']);
if (!d.ok && /원격 main에 내 브랜치에 없는 커밋/.test(d.out)) {
  console.log('main이 앞서 있음 — 최신 main 위로 다시 쌓고 재시험');
  sh(`git fetch -q ${R} +refs/heads/main:${MR}`);
  const rb = run('git', ['rebase', '-q', MR]);
  if (!rb.ok) { run('git', ['rebase', '--abort']); d = { ok: false, out: 'main과 충돌(다른 세션이 같은 파일 수정) — 사람 확인 필요: ' + rb.out.slice(0, 400) }; }
  else {
    const b2 = run('node', ['tools/content/conv-build.cjs']), t2 = run('node', ['--test', ...fs.readdirSync('tests').filter(f => f.endsWith('.test.js')).map(f => 'tests/' + f)]);
    if (!b2.ok || !/^# fail 0/m.test(t2.out)) d = { ok: false, out: '다시 쌓은 뒤 시험 실패 — 배포하지 않음' };
    else { if (sh('git status --porcelain')) { sh('git add -A'); sh('git commit -qm "원고 인수: 최신 main 위 생성물 재생성"'); } d = run('bash', ['tools/deploy.sh']); }
  }
}
const H = sh('git rev-parse HEAD');
for (const rc of integrated) rc.integration_commit = tryv(`git log -1 --format=%H --grep="^원고 인수 VOL.${nn(rc.volume)}:" HEAD`) || rc.integration_commit; // 다시 쌓았으면 새 SHA
let pages = null; const pg = tryv(`curl -fsS --max-time 20 "https://moonnyxjio.github.io/mockstock/js/build.js?v=${Date.now()}"`); if (pg) pages = (pg.match(/id: '([^']+)'/) || [])[1] || null;
for (const rc of integrated) rc.deploy = d.ok
  ? { state: 'DEPLOYED', main: H, gh_pages: H, build: rc.build, at: new Date().toISOString(), pages_build_id: pages, pages_check: pages ? (pages === rc.build ? 'match' : 'not yet updated (Pages 반영 1~2분)') : 'not checked from this shell — 정기 작업이 재조회' }
  : { state: 'FAILED', reason: d.out.trim().split('\n').slice(-3).join(' | '), at: new Date().toISOString() };
writeReceipts(); sh('git add -A'); sh(`git commit -qm "원고 인수 영수증: 배포 ${d.ok ? 'DEPLOYED ' + H.slice(0, 7) : 'FAILED'}"`);
if (d.ok) { const d2 = run('bash', ['tools/deploy.sh']); if (!d2.ok) die('영수증 기록 푸시 실패(배포 자체는 ' + H.slice(0, 7) + '): ' + d2.out); console.log(d2.out.trim().split('\n')[0]); }
else { run('git', ['push', '-q', R, `HEAD:refs/heads/${IB}`]); die('배포 실패 — ' + integrated.map(r => r.deploy.reason)[0] + ` (영수증은 ${IB}에 기록)`); }
const changed = sh(`git diff --name-only ${mainCommit} HEAD -- js index.html`);
console.log('FACTORY INTAKE OK: ' + receipts.map(r => `VOL.${nn(r.volume)} ${r.status}${r.counts ? ` 활성 ${r.counts.active}/${r.counts.convs}` : ''}`).join(' · '));
console.log('아티팩트에 올릴 파일: ' + (changed.split('\n').filter(Boolean).join(' ') || '없음'));
process.exit(receipts.some(r => r.status !== 'INTEGRATED') ? 2 : 0);
