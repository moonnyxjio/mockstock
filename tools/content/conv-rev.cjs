#!/usr/bin/env node
/* 대화 원고 개정 도구 — 기존 대화의 「말투」만 바뀌고 구조는 그대로인지 확인하고, GPT 개정 패치를 원고에 적용한다.

   node tools/content/conv-rev.cjs check [--base <git ref>] [--json out.json]
     작업 트리의 docs/content/conv-volNN.md를 base(기본 origin/main)의 같은 파일과 대조.
     바뀌어도 되는 것: 대사 줄(s, alt[].s)의 글 · 줄 수, 선택지 글(q[].t), 제목(title).
     그대로여야 하는 것: 대화 id · 화자 · 발동 · 조건 · 쿨다운 · 시작 노드 · 노드 id 집합 · 선택지 수와 순서 · 각 선택지의 to · fx · tag · need · act ·
       go · end · then · alt 조건 · 그 밖의 모든 키. 단체 대사 줄 [화자, 글]의 화자는 원래 그 대화에 나온 화자만.
     배포된 대화가 사라지면 오류(manifest retired로만). 새 id는 「신규」로 따로 센다(개정과 섞지 않는다).
     종료 코드: 0 = 위반 없음, 1 = 위반.

   node tools/content/conv-rev.cjs apply <개정 패치.json …>
     GPT 개정 패치(schema ci-voice-revision-*: basePath · baseBlob · revisions[{id, graph}])를 원고 md의 해당 json 블록에 적용하고
     conv-volNN.json(md 사본)이 있으면 같이 맞춘다. 패치를 만든 기준 원고(baseBlob)와 지금 원고의 그 대화 블록이 같아야 적용한다
     (그 사이 원고가 바뀌었으면 적용하지 않는다). 원고의 다른 글(머리말 · 표시 줄)은 그대로. */
'use strict';
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const ROOT = execSync('git rev-parse --show-toplevel').toString().trim(), DOC = path.join(ROOT, 'docs/content');
const A = process.argv.slice(2), cmd = A[0], opt = k => { const i = A.indexOf(k); return i >= 0 ? A[i + 1] : null; };
const nn = v => String(v).padStart(2, '0');
const BLOCK = /```json\s*\n([\s\S]*?)\n```/g;
const parse = md => [...md.matchAll(BLOCK)].map(m => { try { return JSON.parse(m[1]); } catch (e) { return null; } }).filter(Boolean);
const git = c => { try { return execSync(c, { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 << 20 }).toString(); } catch (e) { return null; } };
const canon = o => Array.isArray(o) ? o.map(canon) : o && typeof o === 'object' ? Object.fromEntries(Object.keys(o).sort().map(k => [k, canon(o[k])])) : o;
const eq = (a, b) => JSON.stringify(canon(a)) === JSON.stringify(canon(b));

/* 말투를 뺀 뼈대 — 글을 지우고 구조만 남긴다 */
function speakers(c) { const s = new Set([c.who]); for (const n of Object.values(c.n || {})) for (const l of [].concat(n.s || [], ...(n.alt || []).map(a => a.s || []))) if (Array.isArray(l)) s.add(l[0]); return s; }
function skeleton(c) {
  const { n, title, ...top } = c, nodes = {};
  for (const [id, node] of Object.entries(n || {})) {
    const { s, alt, q, ...rest } = node;
    nodes[id] = { ...rest, alt: alt ? alt.map(({ s, ...a }) => a) : undefined, q: q ? q.map(({ t, ...x }) => x) : undefined };
  }
  return { ...top, n: nodes };
}
function textOf(c) { return JSON.stringify([c.title, Object.entries(c.n || {}).map(([k, n]) => [k, n.s, (n.alt || []).map(a => a.s), (n.q || []).map(q => q.t)])]); }

function check(base) {
  const vols = fs.readdirSync(DOC).map(f => /^conv-vol(\d+)\.md$/.exec(f)).filter(Boolean).map(m => +m[1]).sort((a, b) => a - b);
  const R = { base, vols: [] };
  for (const v of vols) {
    const p = `docs/content/conv-vol${nn(v)}.md`, cur = fs.readFileSync(path.join(ROOT, p), 'utf8'), old = git(`git show ${base}:${p}`);
    const mf = (() => { try { return JSON.parse(fs.readFileSync(path.join(DOC, `conv-vol${nn(v)}-manifest.json`), 'utf8')); } catch (e) { return {}; } })();
    const V = { vol: v, file: p, new_vol: !old, revised: [], unchanged: 0, added: [], removed: [], retired: Object.keys(mf.retired || {}), violations: [] };
    R.vols.push(V);
    const now = parse(cur), by = Object.fromEntries(now.map(c => [c.id, c]));
    if (!old) { V.added = now.map(c => c.id); continue; }
    const prev = parse(old), pby = Object.fromEntries(prev.map(c => [c.id, c]));
    for (const c of now) if (!pby[c.id]) V.added.push(c.id);
    for (const o of prev) {
      const c = by[o.id];
      if (!c) { V.removed.push(o.id); if (!(mf.retired || {})[o.id]) V.violations.push(`${o.id}: 배포된 대화가 사라짐(manifest retired 없음)`); continue; }
      if (textOf(o) === textOf(c) && eq(o, c)) { V.unchanged++; continue; }
      const so = skeleton(o), sc = skeleton(c);
      if (!eq(so, sc)) {
        const ko = Object.keys(o.n || {}).sort().join(), kc = Object.keys(c.n || {}).sort().join();
        if (ko !== kc) V.violations.push(`${o.id}: 노드 id가 바뀜 (${ko} → ${kc})`);
        else { for (const k of Object.keys(so.n)) if (!eq(so.n[k], sc.n[k])) V.violations.push(`${o.id}.${k}: 선택지 연결 · 효과 · 태그 · 조건 등 구조가 바뀜`);
          const { n: _a, ...to } = so, { n: _b, ...tc } = sc; if (!eq(to, tc)) V.violations.push(`${o.id}: 대화 속성(화자 · 발동 · 조건 · 쿨다운 등)이 바뀜`); }
      }
      const sp = speakers(o), bad = [...speakers(c)].filter(x => !sp.has(x));
      if (bad.length) V.violations.push(`${o.id}: 원래 대화에 없던 화자 ${bad.join(', ')}`);
      V.revised.push(o.id);
    }
  }
  R.violations = R.vols.reduce((t, V) => t + V.violations.length, 0);
  return R;
}

function apply(files) {
  const touched = new Set(), log = [];
  for (const f of files) {
    const P = JSON.parse(fs.readFileSync(f, 'utf8'));
    const bp = P.basePath, m = /^docs\/content\/conv-vol(\d+)\.md$/.exec(bp || '');
    if (!m) throw new Error(`${f}: basePath가 docs/content/conv-volNN.md가 아님 (${bp})`);
    const mdPath = path.join(ROOT, bp); let md = fs.readFileSync(mdPath, 'utf8');
    const baseMd = P.baseBlob ? git(`git cat-file -p ${P.baseBlob}`) : null;
    if (P.baseBlob && baseMd == null) throw new Error(`${f}: 기준 원고 blob ${P.baseBlob}을 이 저장소에서 찾을 수 없음`);
    const baseBy = baseMd ? Object.fromEntries(parse(baseMd).map(c => [c.id, c])) : null;
    for (const r of P.revisions || []) {
      const g = r.graph || r; if (!g || !g.id) throw new Error(`${f}: 개정 항목에 graph.id 없음`);
      let hit = 0;
      md = md.replace(BLOCK, (all, body) => {
        let c; try { c = JSON.parse(body); } catch (e) { return all; }
        if (c.id !== g.id) return all; hit++;
        if (baseBy && !eq(baseBy[g.id], c)) throw new Error(`${g.id}: 지금 원고의 블록이 패치 기준(${P.baseBlob.slice(0, 7)})과 다름 — 그 사이 원고가 바뀜`);
        return '```json\n' + JSON.stringify(g, null, 2) + '\n```';
      });
      if (hit !== 1) throw new Error(`${g.id}: 원고에서 블록을 ${hit}개 찾음(1개여야 함)`);
      md = md.replace(new RegExp(`^(### ${g.id} — ).*$`, 'm'), `$1${g.title}`);
      log.push(g.id);
    }
    fs.writeFileSync(mdPath, md); touched.add(+m[1]);
  }
  for (const v of touched) { // md 사본 json 맞추기
    const jf = path.join(DOC, `conv-vol${nn(v)}.json`); if (!fs.existsSync(jf)) continue;
    const J = JSON.parse(fs.readFileSync(jf, 'utf8')); J.convs = parse(fs.readFileSync(path.join(DOC, `conv-vol${nn(v)}.md`), 'utf8'));
    fs.writeFileSync(jf, JSON.stringify(J, null, 2) + '\n');
  }
  return log;
}

if (cmd === 'check') {
  const R = check(opt('--base') || 'origin/main');
  if (opt('--json')) fs.writeFileSync(opt('--json'), JSON.stringify(R, null, 1) + '\n');
  for (const V of R.vols) console.log(`VOL.${nn(V.vol)} ${V.new_vol ? '새 권' : '개정 대조'} · 개정 ${V.revised.length} · 그대로 ${V.unchanged} · 신규 ${V.added.length} · 은퇴 ${V.removed.length} · 구조 위반 ${V.violations.length}`);
  for (const V of R.vols) for (const x of V.violations.slice(0, 40)) console.log('  위반 ' + x);
  process.exit(R.violations ? 1 : 0);
} else if (cmd === 'apply') {
  try { const l = apply(A.slice(1)); console.log(`개정 적용 ${l.length}개: ${l.join(' ')}`); } catch (e) { console.error('개정 적용 실패: ' + e.message); process.exit(1); }
} else { console.error('사용: conv-rev.cjs check [--base ref] [--json f] | apply <패치.json…>'); process.exit(2); }
