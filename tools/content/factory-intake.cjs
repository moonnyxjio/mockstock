#!/usr/bin/env node
/* MARKET MASTERS — GPT 콘텐츠 공장(gpt/ci-content-factory) READY 원고 인수.
   계약: 원고 브랜치 docs/content/factory/README.md · 이 저장소 docs/content/CONTENT_INTAKE.md

   흐름 (READY 한 건마다)
     1. READY ↔ main 영수증 대조. 같은 READY(blob)에 끝난 영수증(INTEGRATED · BLOCKED)이 있으면 건너뜀. PENDING_CI면 이어서.
     2. READY가 가리키는 파일의 blob SHA = 원고 브랜치의 실제 blob 확인
        - 원고 통째: docs/content/conv-volNN.md · .json · -manifest.json
        - 개정 패치: docs/content/factory/revisions/*.json (basePath · baseBlob · revisions[{id, graph}]) → tools/content/conv-rev.cjs apply
     3. 최신 main + 원고 파일만 커밋 → content/conv-volNN-<READY 이름>-<READY blob 7> 브랜치 푸시 → GitHub Actions conv-content
     4. 같은 커밋으로 로컬에서도: 개정 구조 대조(conv-rev check) · conv-build · 단위 시험 전체 · 규모 예산
     5. Actions 결과(공개 API)와 로컬 결과가 모두 통과 → 인수 브랜치(claude/factory-intake-…)에 원고 커밋 + 생성물 · 상태 기록 · 영수증 → --deploy면 배포
        Actions가 아직이면 PENDING_CI 영수증, 다음 실행이 같은 커밋으로 이어 본다. 실패면 BLOCKED(원고 · 생성물은 main에 안 들어감).
   영수증: main docs/content/factory/<READY 이름>.receipt.json — GPT가 다음 예약 실행에서 읽는다.

   사용: node tools/content/factory-intake.cjs [--list | --dry | --deploy] [--src 브랜치] [--remote 원격] [--only <READY 이름>] [--ci-wait 초]
     --list 대조표만 · --dry 로컬 검증까지 하고 되돌림(푸시 · Actions 없음) · 기본 content 브랜치 · Actions · 인수 브랜치 푸시 · --deploy + 배포
   원고 브랜치에 쓰지 않는다. 원고 브랜치 전체를 병합하지 않는다. 강제 푸시 없음. 실패를 숨기지 않는다(종료 코드 ≠ 0). */
'use strict';
const { execSync, spawnSync } = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');

const A = process.argv.slice(2), opt = k => { const i = A.indexOf(k); return i >= 0 ? A[i + 1] : null; };
const SRC = opt('--src') || 'gpt/ci-content-factory', R = opt('--remote') || 'origin', ONLY = opt('--only');
const LIST = A.includes('--list'), DRY = A.includes('--dry'), DEPLOY = A.includes('--deploy') && !DRY, CI_WAIT = +(opt('--ci-wait') || 1200);
const REPO = process.env.MM_REPO || 'moonnyxjio/mockstock', NO_CI = process.env.MM_NO_CI === '1'; // NO_CI: 로컬 모의 시험 전용
const ROOT = execSync('git rev-parse --show-toplevel').toString().trim(); process.chdir(ROOT);
const SR = `refs/remotes/${R}/${SRC}`, MR = `refs/remotes/${R}/main`;
const FD = 'docs/content/factory', MS_RE = /^docs\/content\/conv-vol(\d+)(\.md|\.json|-manifest\.json)$/, RV_RE = /^docs\/content\/factory\/revisions\/[A-Za-z0-9._-]+\.json$/, HEX = /^[0-9a-f]{40}$/;
const nn = v => String(v).padStart(2, '0');
const sh = (c, o = {}) => execSync(c, { stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 << 20, ...o }).toString().trim();
const tryv = c => { try { return sh(c); } catch (e) { return null; } };
const run = (cmd, args) => { const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 64 << 20 }); return { ok: r.status === 0, out: (r.stdout || '') + (r.stderr || '') }; };
const die = m => { console.error('FACTORY INTAKE FAILED: ' + m); process.exit(1); };
const today = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const tests = () => { const t = run('node', ['--test', ...fs.readdirSync('tests').filter(f => f.endsWith('.test.js')).map(f => 'tests/' + f)]); const n = k => +((t.out.match(new RegExp('^# ' + k + ' (\\d+)', 'm')) || [])[1] || 0);
  return { ok: t.ok && n('fail') === 0 && n('pass') > 0, pass: n('pass'), fail: n('fail'), failed: (t.out.match(/^not ok .*$/mg) || []).slice(0, 20) }; };

/* READY에서 (경로 → blob) 찾기 — 필드 이름에 기대지 않는다 */
function sources(ready) {
  const got = {}, ok = p => MS_RE.test(p) || RV_RE.test(p);
  (function walk(o) {
    if (Array.isArray(o)) return o.forEach(walk);
    if (!o || typeof o !== 'object') { if (typeof o === 'string' && ok(o) && !(o in got)) got[o] = null; return; }
    const vals = Object.values(o), ps = vals.filter(v => typeof v === 'string' && ok(v));
    if (ps.length === 1) { const k = Object.keys(o).find(k => /blob|sha/i.test(k) && !/commit|base/i.test(k) && HEX.test(o[k])); if (k) got[ps[0]] = o[k]; }
    for (const [k, v] of Object.entries(o)) if (ok(k) && typeof v === 'string' && HEX.test(v)) got[k] = v;
    vals.forEach(walk);
  })(ready);
  return got;
}
const pick = (o, re) => { let r; (function w(x) { if (r !== undefined || !x || typeof x !== 'object') return; for (const [k, v] of Object.entries(x)) if (r === undefined && re.test(k) && (typeof v === 'number' || typeof v === 'string')) { r = v; return; } Object.values(x).forEach(w); })(o); return r; };

/* GitHub Actions 결과 — 공개 API(인증 없이 읽기) */
function ciRun(sha) {
  const t = tryv(`curl -fsS --max-time 20 "https://api.github.com/repos/${REPO}/actions/runs?head_sha=${sha}&per_page=20"`);
  if (!t) return { error: 'API 조회 실패' };
  try { const r = JSON.parse(t).workflow_runs.find(x => x.name === 'conv-content'); return r ? { id: r.id, url: r.html_url, status: r.status, conclusion: r.conclusion, head_sha: r.head_sha, branch: r.head_branch, created_at: r.created_at } : { status: 'not_found' }; }
  catch (e) { return { error: 'API 응답 해석 실패' }; }
}
function waitCi(sha, secs) {
  if (NO_CI) return { status: 'completed', conclusion: 'skipped(MM_NO_CI)' };
  const t0 = Date.now(); let r;
  for (;;) { r = ciRun(sha); if (r.status === 'completed' || (Date.now() - t0) / 1000 >= secs) break; spawnSync('sleep', ['30']); }
  return r.status === 'completed' ? r : { ...r, timed_out: true };
}

/* 1. 받기 · 대조 */
if (!LIST && sh('git status --porcelain')) die('커밋하지 않은 변경이 있음');
try { sh(`git fetch -q ${R} +refs/heads/main:${MR} +refs/heads/${SRC}:${SR}`); } catch (e) { die(`원격을 받지 못함 (${R} main · ${SRC}): ${e.stderr || e.message}`); }
const srcCommit = sh(`git rev-parse ${SR}`), mainCommit = sh(`git rev-parse ${MR}`);
/* 조회 실패를 「READY 0건」·「영수증 없음」으로 바꾸지 않는다 — 실패면 멈춘다 */
const lsTree = (ref, dir) => { try { return sh(`git ls-tree --name-only ${ref} ${dir}/`).split('\n').filter(Boolean); } catch (e) { die(`${ref}의 ${dir}/ 목록 조회 실패: ${(e.stderr || e.message).toString().trim()}`); } };
const readyFiles = lsTree(SR, FD).filter(f => /\/vol\d+[A-Za-z0-9._-]*\.ready\.json$/.test(f));
const mainReceipts = new Set(lsTree(MR, FD));
const rows = readyFiles.map(f => {
  const stem = path.basename(f).replace(/\.ready\.json$/, ''), vol = +stem.match(/^vol(\d+)/)[1], blob = sh(`git rev-parse ${SR}:${f}`), rp = `${FD}/${stem}.receipt.json`;
  let rc = null;
  if (mainReceipts.has(rp)) { let t; try { t = sh(`git show ${MR}:${rp}`); } catch (e) { die(`main 영수증 ${rp} 읽기 실패: ${(e.stderr || e.message).toString().trim()}`); } try { rc = JSON.parse(t); } catch (e) { rc = { status: 'UNREADABLE' }; } }
  const same = rc && rc.ready && rc.ready.blob === blob;
  /* INTEGRATED는 배포까지 끝나야(DEPLOYED) 완료. 배포 PENDING · FAILED면 다시 인수하지 않고(원고는 이미 main) 확인 필요로 띄운다 */
  const deployOk = same && rc.status === 'INTEGRATED' && rc.deploy && rc.deploy.state === 'DEPLOYED';
  const attention = rc && rc.status === 'UNREADABLE' ? '영수증 JSON 해석 불가 — 같은 READY인지 알 수 없어 인수하지 않음' : same && rc.status === 'INTEGRATED' && !deployOk ? `INTEGRATED인데 배포 ${(rc.deploy && rc.deploy.state) || '기록 없음'}` : null;
  const done = !!attention || same && (deployOk || rc.status === 'BLOCKED');
  return { stem, vol, f, blob, rp, rc: same ? rc : null, old: rc && !same && !attention ? rc.status : null, attention, pending: !done && (!ONLY || ONLY === stem) };
}).sort((a, b) => a.vol - b.vol || a.stem.localeCompare(b.stem));
console.log(`원고 브랜치 ${SRC} @ ${srcCommit.slice(0, 7)} · main @ ${mainCommit.slice(0, 7)} · READY ${rows.length}건`);
const tag = r => r.attention ? `  ← 확인 필요: ${r.attention}` : r.pending ? `  ← 인수 대상${r.rc && r.rc.status === 'PENDING_CI' ? ` (PENDING_CI 확인 ${r.rc.pending_ci_checks || 1}회 뒤 이어서)` : ''}`
  : r.rc && r.rc.status === 'BLOCKED' ? `  ← GPT 수정 대기(같은 READY는 다시 시험 안 함, 막힌 시각 ${r.rc.checked_at}): ${r.rc.reason}` : '';
for (const r of rows) console.log(`  ${r.stem}  READY ${r.blob.slice(0, 7)}  영수증 ${r.attention && !r.rc ? '해석 불가' : r.rc ? r.rc.status + (r.rc.status === 'INTEGRATED' ? ` · 배포 ${(r.rc.deploy && r.rc.deploy.state) || '?'}` : '') : r.old ? `이전 READY의 ${r.old} — 새로 인수` : '없음'}${tag(r)}`);
const todo = rows.filter(r => r.pending), attn = rows.filter(r => r.attention);
const cnt = s => rows.filter(r => r.rc && r.rc.status === s && !r.attention).length;
console.log(rows.length ? `요약: READY 파일 ${rows.length}건 · 인수 대상 ${todo.length} · 완료(INTEGRATED+DEPLOYED) ${cnt('INTEGRATED')} · BLOCKED(GPT 수정 대기) ${cnt('BLOCKED')} · PENDING_CI ${rows.filter(r => r.rc && r.rc.status === 'PENDING_CI').length} · 확인 필요 ${attn.length}`
  : `요약: READY 파일 0건 (원고 브랜치 ${srcCommit.slice(0, 7)}, ${sh(`git log -1 --format=%cI ${SR}`)} 커밋)`);
/* 종료 코드(--list 포함): 0 정상 · 4 확인 필요(배포 미완 INTEGRATED · 해석 불가 영수증) — 사람이 봐야 함 */
if (LIST) process.exit(attn.length ? 4 : 0);
if (!todo.length) { console.log('NO PENDING: 인수할 새 READY 없음'); process.exit(attn.length ? 4 : 0); }
if (todo.filter(r => !r.rc).length >= 3) console.log(`주의: 영수증 없는 READY ${todo.length}건 — 인수 병목`);

const startBranch = tryv('git rev-parse --abbrev-ref HEAD');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'mm-intake-'));
const IB = `claude/factory-intake-${todo.map(r => r.stem).join('-')}`.slice(0, 120);
const receipts = []; let ibMade = false;

for (const r of todo) {
  const V = nn(r.vol), prev = r.rc;
  let ready; try { ready = JSON.parse(sh(`git show ${SR}:${r.f}`)); } catch (e) { ready = null; }
  const rc = { schema: 'mm-conv-receipt-v2', ready_name: r.stem, volume: r.vol, kind: null, status: 'BLOCKED', reason: null, checked_at: new Date().toISOString(),
    ready: { path: r.f, blob: r.blob, branch: SRC, branch_commit: srcCommit, declared: ready ? { status: pick(ready, /^status$/i), range: pick(ready, /range/i), convs: pick(ready, /^(count|convs|graphs|total|revised)$/i), active: pick(ready, /active/i), source_commit: pick(ready, /source.?commit/i) } : null },
    sources: [], base_main: mainCommit, manuscript: null, revision: null, production_delta: null,
    content_branch: null, ci: null, local: {}, integration_branch: null, integration_commit: null, counts: null, inactive: null, deploy: { state: DRY ? 'DRY_RUN' : 'NOT_DEPLOYED' } };
  const block = m => { rc.status = 'BLOCKED'; rc.reason = m; console.log(`  ${r.stem} BLOCKED — ${m}`); };
  receipts.push(rc);
  if (!ready) { block('READY 기록이 JSON이 아님'); continue; }
  const rs = pick(ready, /^status$/i); if (rs && !/^READY$/i.test(String(rs))) { block(`READY 기록의 status가 READY가 아님 (${rs})`); continue; }

  /* 2. 원고 경로 · blob */
  const src = sources(ready), paths = Object.keys(src), ms = paths.filter(p => MS_RE.test(p)), rv = paths.filter(p => RV_RE.test(p));
  if (!paths.length) { block('READY에 원고 · 개정 패치 경로가 없음'); continue; }
  const other = ms.filter(p => +p.match(MS_RE)[1] !== r.vol); if (other.length) { block('READY가 다른 권의 파일을 가리킴: ' + other.join(', ')); continue; }
  let bad = null;
  for (const p of paths) {
    const actual = tryv(`git rev-parse ${SR}:${p}`), onMain = MS_RE.test(p) ? tryv(`git rev-parse ${MR}:${p}`) : null;
    rc.sources.push({ path: p, declared_blob: src[p], actual_blob: actual, main_blob: onMain });
    if (!src[p]) bad = bad || `blob SHA가 기록되지 않음: ${p}`;
    else if (!actual) bad = bad || `원고 브랜치에 파일이 없음: ${p}`;
    else if (actual !== src[p]) bad = bad || `blob 불일치 ${p}: READY ${src[p].slice(0, 7)} ≠ 실제 ${actual.slice(0, 7)} (READY 뒤에 원고가 바뀜)`;
  }
  if (bad) { block(bad); continue; }
  const mdP = `docs/content/conv-vol${V}.md`, mdOnMain = tryv(`git rev-parse ${MR}:${mdP}`);
  rc.kind = mdOnMain ? 'revision' : 'new';

  /* 3. content 커밋: 최신 main + 원고 파일만 (PENDING_CI 이어보기면 그 커밋) */
  const CB = `content/conv-vol${V}-${r.stem.replace(/^vol\d+[-_.]?/, '') || 'v'}-${r.blob.slice(0, 7)}`.replace(/-+/g, '-');
  let head = null, resumed = false;
  if (prev && prev.status === 'PENDING_CI' && prev.content_branch && prev.content_branch.head_sha && tryv(`git fetch -q ${R} +refs/heads/${prev.content_branch.name}:refs/remotes/${R}/${prev.content_branch.name}`) !== null) {
    head = prev.content_branch.head_sha; resumed = true; sh(`git checkout -q --detach ${head}`); console.log(`  ${r.stem}: 이전 실행의 ${prev.content_branch.name} @ ${head.slice(0, 7)} 이어서`);
  } else {
    sh(`git checkout -q --detach ${MR}`);
    if (ms.length) sh(`git checkout ${SR} -- ${ms.join(' ')}`);
    if (rv.length) {
      const fsrc = rv.map((p, i) => { const t = path.join(TMP, `${r.stem}-${i}.json`); fs.writeFileSync(t, sh(`git show ${SR}:${p}`)); return t; });
      for (const t of fsrc) { const P = JSON.parse(fs.readFileSync(t, 'utf8')); if (P.basePath !== mdP) { bad = `개정 패치의 basePath(${P.basePath})가 이 권(${mdP})이 아님`; break; } }
      if (!bad) { const a = run('node', ['tools/content/conv-rev.cjs', 'apply', ...fsrc]); if (!a.ok) bad = a.out.trim(); else rc.local.apply = a.out.trim(); }
    }
    if (bad) { sh('git reset -q --hard'); block(bad); continue; }
    sh('git add -A'); const changed = sh('git diff --cached --name-only').split('\n').filter(Boolean);
    if (!changed.length) { block('READY 원고를 얹어도 main과 달라진 것이 없음'); continue; }
    if (changed.some(p => !MS_RE.test(p))) { sh('git reset -q --hard'); block('원고 영역 밖 변경: ' + changed.join(', ')); continue; }
    sh('git add -A'); sh(`git commit -qm "원고 ${r.stem}: GPT 콘텐츠 공장 READY ${r.blob.slice(0, 7)} (원고 브랜치 ${srcCommit.slice(0, 7)}) — 원고 파일만"`);
    head = sh('git rev-parse HEAD');
  }
  rc.manuscript = { path: mdP, main_blob_before: mdOnMain, blob_after: tryv(`git rev-parse ${head}:${mdP}`) };

  /* 4. 로컬 검증 (같은 커밋) */
  const rvchk = path.join(TMP, `${r.stem}-rev.json`), c = run('node', ['tools/content/conv-rev.cjs', 'check', '--base', MR, '--json', rvchk]);
  let RV = null; try { RV = JSON.parse(fs.readFileSync(rvchk, 'utf8')).vols.find(x => x.vol === r.vol); } catch (e) { }
  if (RV) { rc.revision = rc.kind === 'revision' ? { revised: RV.revised, revised_count: RV.revised.length, unchanged: RV.unchanged, added: RV.added, removed: RV.removed, violations: RV.violations } : null; rc.production_delta = RV.added.length; }
  rc.local.structure = { ok: c.ok, summary: c.out.trim().split('\n')[0] };
  const b = run('node', ['tools/content/conv-build.cjs']), bl = b.out.trim().split('\n');
  rc.local.conv_build = { ok: b.ok, summary: bl.find(l => /^권 \d+ · 대화/.test(l)) || bl.slice(-1)[0], errors: bl.filter(l => /^오류 /.test(l)).slice(0, 30) };
  let st = null; try { st = JSON.parse(fs.readFileSync('docs/content/CONV_STATUS.json', 'utf8')).vols.find(x => x.vol === r.vol); } catch (e) { }
  if (st) { rc.counts = { convs: st.convs, active: st.active, inactive: st.inactive, retired: st.retired, paths_tested: st.paths, manuscript_sha16: st.sha }; rc.inactive = st.reasons || null; rc.manuscript.sha16 = st.sha; }
  if (b.ok && c.ok) { rc.local.unit = tests(); const s = run('node', ['tools/qa/ci/conv-scale.cjs', '2500', '2']); rc.local.scale_2500 = { ok: s.ok, summary: s.out.trim().split('\n').slice(-3) }; }
  const localOk = c.ok && b.ok && rc.local.unit && rc.local.unit.ok && rc.local.scale_2500 && rc.local.scale_2500.ok;
  sh('git reset -q --hard'); sh('git clean -qfd -- docs/content js');
  if (!localOk) { block(!c.ok ? `개정 구조 위반 ${RV ? RV.violations.length : '?'}건: ${(RV && RV.violations[0]) || c.out.trim()}` : !b.ok ? 'conv-build 검증 실패' : !rc.local.unit.ok ? `회귀 시험 실패 ${rc.local.unit.fail}건` : '규모 예산 초과'); continue; }
  if (DRY) { rc.status = 'DRY_OK'; console.log(`  ${r.stem} DRY_OK — ${rc.local.structure.summary} · ${rc.local.conv_build.summary}`); continue; }

  /* 3-2. content 브랜치 푸시 → Actions conv-content */
  const cbName = resumed ? prev.content_branch.name : CB;
  if (!resumed) { const p = run('git', ['push', '-q', R, `${head}:refs/heads/${cbName}`]); if (!p.ok) { block('content 브랜치 푸시 실패: ' + p.out.trim().split('\n').pop()); continue; } }
  rc.content_branch = { name: cbName, head_sha: head };
  console.log(`  ${r.stem}: ${cbName} @ ${head.slice(0, 7)} — Actions conv-content 기다림(최대 ${CI_WAIT}초)`);
  rc.ci = waitCi(head, CI_WAIT);
  if (rc.ci.status !== 'completed') { /* 몇 번째 PENDING_CI인지 main 영수증에 남긴다 — 새 세션이 추측하지 않도록 */
    rc.pending_ci_checks = (resumed && prev.pending_ci_checks ? prev.pending_ci_checks : resumed ? 1 : 0) + 1; rc.pending_ci_since = resumed && prev.pending_ci_since || prev && prev.status === 'PENDING_CI' && prev.checked_at || rc.checked_at;
    rc.status = 'PENDING_CI'; rc.reason = `Actions 결과 아직 없음(${rc.ci.error || rc.ci.status || '?'}) — PENDING_CI ${rc.pending_ci_checks}회째, 다음 실행이 같은 커밋으로 이어서 확인`; console.log(`  ${r.stem} PENDING_CI ${rc.pending_ci_checks}회째`); continue; }
  if (!/^(success|skipped\(MM_NO_CI\))$/.test(rc.ci.conclusion)) { block(`Actions conv-content ${rc.ci.conclusion}: ${rc.ci.url}`); continue; }

  /* 5. 인수: 인수 브랜치에 원고 커밋 + 생성물 · 상태 기록 */
  sh(ibMade ? `git checkout -q ${IB}` : `git checkout -q -B ${IB} ${MR}`); ibMade = true;
  const cp = run('git', ['cherry-pick', '-x', head]);
  if (!cp.ok) { run('git', ['cherry-pick', '--abort']); block('main 위에 원고 커밋을 얹지 못함(충돌): ' + cp.out.trim().split('\n').pop()); continue; }
  const b3 = run('node', ['tools/content/conv-build.cjs']); if (!b3.ok) { sh('git reset -q --hard HEAD~1'); block('인수 브랜치에서 conv-build 실패'); continue; }
  try {
    const S = JSON.parse(fs.readFileSync('docs/content/CONV_STATUS.json', 'utf8')), v = S.vols.find(x => x.vol === r.vol);
    v.history = (v.history || []).concat({ ready: r.stem, ready_blob: r.blob, kind: rc.kind, md_blob: rc.manuscript.blob_after, sha16: v.sha, revised: rc.revision ? rc.revision.revised_count : 0, added: rc.production_delta, ci: rc.ci.url || rc.ci.conclusion, at: today() });
    fs.writeFileSync('docs/content/CONV_STATUS.json', JSON.stringify(S, null, 1) + '\n');
  } catch (e) { }
  sh('git add -A'); sh(`git commit -qm "원고 인수 ${r.stem}: ${rc.kind === 'revision' ? `개정 ${rc.revision.revised_count}개(구조 그대로, 신규 ${rc.production_delta})` : `신규 ${rc.production_delta}개`} · 활성 ${rc.counts.active}/${rc.counts.convs} · Actions ${rc.ci.conclusion}"`);
  rc.integration_branch = IB; rc.integration_commit = sh('git rev-parse HEAD'); rc.status = 'INTEGRATED';
  console.log(`  ${r.stem} INTEGRATED — ${rc.kind} · ${rc.local.structure.summary}`);
}

const integrated = receipts.filter(x => x.status === 'INTEGRATED');
const code = () => receipts.some(x => x.status === 'BLOCKED') ? 2 : receipts.some(x => x.status === 'PENDING_CI') ? 3 : 0;
if (DRY) { console.log(JSON.stringify(receipts.map(x => ({ ready: x.ready_name, kind: x.kind, status: x.status, reason: x.reason, revision: x.revision && { revised: x.revision.revised_count, violations: x.revision.violations }, delta: x.production_delta, counts: x.counts, local: x.local })), null, 1));
  sh('git checkout -q ' + (startBranch && startBranch !== 'HEAD' ? startBranch : MR)); process.exit(code()); }
const writeReceipts = () => { fs.mkdirSync(FD, { recursive: true }); for (const rc of receipts) fs.writeFileSync(`${FD}/${rc.ready_name}.receipt.json`, JSON.stringify(rc, null, 1) + '\n'); };

if (!ibMade) sh(`git checkout -q -B ${IB} ${MR}`);
/* 빌드 id — 원고가 들어가면 생성 팩이 바뀐다. 버전 숫자는 그대로, 날짜 · 그날 순번만 */
if (DEPLOY && integrated.length) {
  const bf = 'js/build.js'; let s = fs.readFileSync(bf, 'utf8');
  const ver = s.match(/ver: '([^']+)'/)[1], d = today().replace(/-/g, '');
  const seq = ((fs.readFileSync('docs/BUILDS.md', 'utf8') + s).match(new RegExp('\\+' + d + '([a-z]+)', 'g')) || []).map(x => x.slice(9));
  const rank = x => x.length * 100 + x.charCodeAt(x.length - 1), last = seq.sort((a, b) => rank(a) - rank(b)).pop();
  const id = `${ver}+${d}${!last ? 'a' : last.endsWith('z') ? last + 'a' : last.slice(0, -1) + String.fromCharCode(last.charCodeAt(last.length - 1) + 1)}`;
  const tags = [...new Set(integrated.map(x => x.kind === 'revision' ? `conv-${x.ready_name}` : `conv-vol${nn(x.volume)}`))];
  s = s.replace(/id: '[^']+'/, `id: '${id}'`).replace(/name: '[^']+'/, `name: 'CONTENT ${integrated.map(x => x.ready_name.toUpperCase()).join(' · ')}'`).replace(/date: '[^']+'/, `date: '${today()}'`)
    .replace(/has: \[([^\]]*)\]/, (m, l) => `has: [${l}${tags.filter(v => !l.includes(`'${v}'`)).map(v => `, '${v}'`).join('')}]`);
  fs.writeFileSync(bf, s); run('node', ['tools/content/conv-build.cjs']);
  fs.appendFileSync('docs/BUILDS.md', `| \`${id}\` | 원고 인수 커밋(+ 영수증 커밋) | ○ | ○ 오프라인 배포본 (factory-intake --deploy, main = gh-pages 재조회) | 정기 인수 작업이 바뀐 js만 게시 | 직전 빌드 + GPT 콘텐츠 공장 ${integrated.map(x => `${x.ready_name}(${x.kind === 'revision' ? `개정 ${x.revision.revised_count}` : `신규 ${x.production_delta}`}, 활성 ${x.counts.active}/${x.counts.convs}, Actions ${x.ci.conclusion})`).join(' · ')} |\n`);
  for (const x of integrated) x.build = id;
}
for (const x of integrated) x.deploy = { state: DEPLOY ? 'PENDING' : 'NOT_DEPLOYED' };
writeReceipts(); sh('git add -A'); sh(`git commit -qm "원고 인수 영수증: ${receipts.map(x => `${x.ready_name} ${x.status}`).join(' · ')}"`);
const p = run('git', ['push', '-q', R, `HEAD:refs/heads/${IB}`]); if (!p.ok) die('인수 브랜치 푸시 실패: ' + p.out);
console.log(`인수 브랜치 ${IB} @ ${sh('git rev-parse --short HEAD')}`);
if (!DEPLOY) process.exit(code());

if (!integrated.length) { // 영수증(BLOCKED · PENDING_CI)만 main에 — 문서만 바뀜
  const d0 = run('bash', ['tools/deploy.sh']); if (!d0.ok) die('영수증을 main에 올리지 못함: ' + d0.out.trim().split('\n').pop());
  console.log('FACTORY INTAKE: 통합 0 · ' + receipts.map(x => `${x.ready_name} ${x.status} — ${x.reason}`).join(' · ')); process.exit(code()); }

/* 배포 — tools/deploy.sh. main이 앞서 있으면 한 번만 다시 쌓고 재시험 */
let d = run('bash', ['tools/deploy.sh']);
if (!d.ok && /원격 main에 내 브랜치에 없는 커밋/.test(d.out)) {
  console.log('main이 앞서 있음 — 최신 main 위로 다시 쌓고 재시험');
  sh(`git fetch -q ${R} +refs/heads/main:${MR}`);
  const rb = run('git', ['rebase', '-q', MR]);
  if (!rb.ok) { run('git', ['rebase', '--abort']); d = { ok: false, out: 'main과 충돌(다른 세션이 같은 파일 수정) — 사람 확인 필요' }; }
  else { const b2 = run('node', ['tools/content/conv-build.cjs']), t2 = tests();
    if (!b2.ok || !t2.ok) d = { ok: false, out: '다시 쌓은 뒤 시험 실패 — 배포하지 않음' };
    else { if (sh('git status --porcelain')) { sh('git add -A'); sh('git commit -qm "원고 인수: 최신 main 위 생성물 재생성"'); } d = run('bash', ['tools/deploy.sh']); } }
}
const H = sh('git rev-parse HEAD');
for (const x of integrated) x.integration_commit = tryv(`git log -1 --format=%H --grep="^원고 인수 ${x.ready_name}:" HEAD`) || x.integration_commit;
let pages = null; const pg = tryv(`curl -fsS --max-time 20 "https://moonnyxjio.github.io/mockstock/js/build.js?v=${Date.now()}"`); if (pg) pages = (pg.match(/id: '([^']+)'/) || [])[1] || null;
for (const x of integrated) x.deploy = d.ok
  ? { state: 'DEPLOYED', main: H, gh_pages: H, build: x.build, at: new Date().toISOString(), pages_build_id: pages, pages_check: pages ? (pages === x.build ? 'match' : 'Pages 반영 전(1~2분) — 정기 작업이 재조회') : '이 셸에서 조회 못 함 — 정기 작업이 재조회' }
  : { state: 'FAILED', reason: d.out.trim().split('\n').slice(-3).join(' | '), at: new Date().toISOString() };
writeReceipts(); sh('git add -A'); sh(`git commit -qm "원고 인수 영수증: 배포 ${d.ok ? 'DEPLOYED ' + H.slice(0, 7) : 'FAILED'}"`);
if (d.ok) { const d2 = run('bash', ['tools/deploy.sh']); if (!d2.ok) die('영수증 기록 푸시 실패(배포 자체는 ' + H.slice(0, 7) + '): ' + d2.out); console.log(d2.out.trim().split('\n')[0]); }
else { run('git', ['push', '-q', R, `HEAD:refs/heads/${IB}`]); die('배포 실패 — ' + integrated[0].deploy.reason + ` (영수증은 ${IB})`); }
console.log('FACTORY INTAKE OK: ' + receipts.map(x => `${x.ready_name} ${x.status}${x.counts ? ` ${x.kind} 활성 ${x.counts.active}/${x.counts.convs}` : ''}`).join(' · '));
console.log('아티팩트에 올릴 파일: ' + (sh(`git diff --name-only ${mainCommit} HEAD -- js index.html`).split('\n').filter(Boolean).join(' ') || '없음'));
process.exit(code());
