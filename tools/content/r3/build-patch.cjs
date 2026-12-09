#!/usr/bin/env node
/* VOL.01 R3 — Claude 말투 개정 데이터(vol01-r3-*.cjs)를 conv-rev.cjs가 받는 개정 패치(JSON)로 바꾼다.
   node tools/content/r3/build-patch.cjs [--base <git ref>] [--out <패치 경로>]
   - 기준: <ref>:docs/content/conv-vol01.md (기본 HEAD). 패치의 baseBlob = 그 blob.
   - 글(s · alt[].s · q[].t)만 바꾼다. 노드 · 선택지 수 · alt 수가 하나라도 다르면 멈춘다(구조 보존 1차 검사).
   - 모든 대화 · 모든 노드 · 모든 선택지를 다 다시 써야 한다(빠진 곳이 있으면 멈춤) — 「안 읽고 넘어간 대사」를 막는다.
   - 자리표시자({w} {l} {ago} {sym} {ret} {drop})는 원래 노드에 있던 것만, 원래 있던 노드에 그대로 있어야 한다.
   - 단체 대사 "화자:글"의 화자는 그 대화에 원래 나온 사람만. */
'use strict';
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const ROOT = execSync('git rev-parse --show-toplevel').toString().trim();
const A = process.argv.slice(2), opt = k => { const i = A.indexOf(k); return i >= 0 ? A[i + 1] : null; };
const ref = opt('--base') || 'HEAD', out = opt('--out') || path.join(ROOT, 'docs/content/factory/revisions/vol01-r3-claude.json');
const P = 'docs/content/conv-vol01.md';
const md = execSync(`git show ${ref}:${P}`, { cwd: ROOT, maxBuffer: 64 << 20 }).toString();
const blob = execSync(`git rev-parse ${ref}:${P}`, { cwd: ROOT }).toString().trim();
const convs = [...md.matchAll(/```json\s*\n([\s\S]*?)\n```/g)].map(m => JSON.parse(m[1]));
const D = Object.assign({}, ...['a', 'b', 'c'].map(k => require(`./vol01-r3-${k}.cjs`)));
const errs = [], E = m => errs.push(m);
const VARS = /\{(w|l|ago|sym|ret|drop)\}/g, vs = a => [].concat(a || []).map(l => Array.isArray(l) ? l[1] : l).join('\n').match(VARS) || [];
const sameVars = (a, b) => JSON.stringify(vs(a).sort()) === JSON.stringify(vs(b).sort());
const spk = c => { const s = new Set([c.who]); for (const n of Object.values(c.n)) for (const l of [].concat(n.s || [], ...(n.alt || []).map(x => x.s || []))) if (Array.isArray(l)) s.add(l[0]); return s; };
const revisions = [];
for (const c of convs) {
  const R = D[c.id]; if (!R) { E(`${c.id}: 개정 데이터 없음`); continue; }
  const g = JSON.parse(JSON.stringify(c)), who = spk(c), grp = c.who === 'grp';
  const line = (id, t) => {
    if (typeof t !== 'string' || !t.trim()) { E(`${c.id}.${id}: 빈 대사`); return t; }
    if (!grp) return t;
    const m = /^([a-z]+):(.+)$/s.exec(t); if (!m) { E(`${c.id}.${id}: 단체 대사에 화자 없음 — ${t}`); return t; }
    if (!who.has(m[1])) E(`${c.id}.${id}: 원래 대화에 없던 화자 ${m[1]}`);
    return [m[1], m[2]];
  };
  for (const k of Object.keys(R)) if (k !== 'title' && !g.n[k]) E(`${c.id}: 원고에 없는 노드 ${k}`);
  for (const [id, n] of Object.entries(g.n)) {
    const r = R[id]; if (!r) { E(`${c.id}.${id}: 노드 개정 없음`); continue; }
    if (!Array.isArray(r.s) || !r.s.length) { E(`${c.id}.${id}: s 없음`); continue; }
    const ns = r.s.map(t => line(id, t)); if (!sameVars(n.s, ns)) E(`${c.id}.${id}: 자리표시자가 바뀜`); n.s = ns;
    const alt = n.alt || [], ra = r.alt || [];
    if (alt.length !== ra.length) E(`${c.id}.${id}: alt ${alt.length}개 ↔ 개정 ${ra.length}개`);
    alt.forEach((a, i) => { if (!ra[i]) return; const s2 = ra[i].map(t => line(id, t)); if (!sameVars(a.s, s2)) E(`${c.id}.${id}.alt${i}: 자리표시자가 바뀜`); a.s = s2; });
    const q = n.q || [], rq = r.q || [];
    if (q.length !== rq.length) E(`${c.id}.${id}: 선택지 ${q.length}개 ↔ 개정 ${rq.length}개`);
    q.forEach((x, i) => { if (typeof rq[i] !== 'string' || !rq[i].trim()) E(`${c.id}.${id}.q${i}: 빈 선택지`); else x.t = rq[i]; });
  }
  if (R.title) g.title = R.title;
  revisions.push({ id: c.id, graph: g });
}
for (const id of Object.keys(D)) if (!convs.find(c => c.id === id)) E(`${id}: 원고에 없는 대화`);
if (errs.length) { console.error(`개정 패치 생성 실패 (${errs.length})\n  ` + errs.slice(0, 60).join('\n  ')); process.exit(1); }
const patch = { schema: 'ci-voice-revision-r3-v1', status: 'CLAUDE_REVISION', author: 'Claude (NPC 대화 세션)', date: new Date().toISOString().slice(0, 10),
  basePath: P, baseBlob: blob, scope: 'VOL.01 78개 전체 R3 말투 개정 — 글(s · alt[].s · q[].t)만. 구조 · 효과 · 태그 · 조건 · 노드 id · 선택지 순서 그대로. 기준: docs/content/CHARACTER_PROFILES.md',
  revisions };
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify(patch, null, 1) + '\n');
console.log(`개정 패치 ${revisions.length}개 → ${path.relative(ROOT, out)} (기준 ${ref}:${P} ${blob.slice(0, 7)})`);
