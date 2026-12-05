/* 대화 그래프 원고 자동 통합 — 실행: node tools/content/conv-build.cjs  [--no-paths] [--check]
   docs/content/conv-volNN.md (원고 원본, 대화마다 ```json 블록) + conv-volNN-manifest.json (tags · nudge · blocked)
   → 검증 → js/talk-volNN.js(생성) · docs/content/CONV_INDEX.md(색인) · index.html 스크립트 줄 갱신 → 실제 게임 엔진에서 모든 길 시험.
   원고 문장은 고치지 않는다. 엔진(js/talk.js)도 고치지 않는다 — 엔진이 아직 지원하지 않는 화자 · 발동은 자동으로 「비활성(사유)」.
   --check: 파일을 쓰지 않고 생성 결과가 저장소와 같은지만 본다(시험용). 실패하면 종료 코드 1.
   8.6.20: 원고 상태 기록(docs/content/CONV_STATUS.json) · 배포된 대화의 저장 호환 검사(없어진 대화 · 노드는 manifest retired에 적어야 함) · 용량 예산. */
'use strict';
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), crypto = require('node:crypto');
const ROOT = path.resolve(__dirname, '../..'), DOC = path.join(ROOT, 'docs/content'), ARGS = new Set(process.argv.slice(2));
const CHECK = ARGS.has('--check'), PATHS = !ARGS.has('--no-paths');
const errs = [], warns = [], E = (id, m) => errs.push(`${id}: ${m}`), W = (id, m) => warns.push(`${id}: ${m}`);

/* 1. 엔진을 실제로 불러와 지원 목록(화자 · 발동 · 자리표시자 · 조건)을 읽는다 — 원고 팩(talk-vol*)은 빼고 */
function loadEngine(extra) {
  const ctx = { console }; ctx.window = ctx; vm.createContext(ctx);
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const files = html.match(/js\/[a-z0-9-]+\.js/g).filter(f => !/^js\/(ui-|icons|notices|onboard|daily|share|talk-vol)/.test(f));
  for (const f of files) { vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f }); if (f === 'js/talk.js' && extra) for (const src of extra) vm.runInContext(src, ctx, { filename: 'generated' }); }
  return ctx.MM;
}
const MM0 = loadEngine(), CAPS = MM0.CX_CAPS(), CI = MM0.ciIndex(), COND = new Set(MM0.CX_COND_KEYS), DIMS = new Set(Object.keys(MM0.CX_DIMS));
const KNOWN_TAGS = Object.assign({}, MM0.CX_TAG_TXT);   // 임시 · 프로토타입 팩이 이미 등록한 태그

/* 2. 원고 읽기 */
const vols = fs.readdirSync(DOC).map(f => /^conv-vol(\d+)\.md$/.exec(f)).filter(Boolean).map(m => +m[1]).sort((a, b) => a - b);
const seenId = new Map(), out = [], allLines = new Map();
const nn = v => String(v).padStart(2, '0');
for (const v of vols) {
  const md = fs.readFileSync(path.join(DOC, `conv-vol${nn(v)}.md`), 'utf8');
  const convs = [...md.matchAll(/```json\s*\n([\s\S]*?)\n```/g)].map((x, i) => { try { return JSON.parse(x[1]); } catch (e) { E(`VOL${nn(v)} 블록 ${i + 1}`, 'JSON 오류 ' + e.message); return null; } }).filter(Boolean);
  const mf = path.join(DOC, `conv-vol${nn(v)}-manifest.json`), M = fs.existsSync(mf) ? JSON.parse(fs.readFileSync(mf, 'utf8')) : {};
  const jf = path.join(DOC, `conv-vol${nn(v)}.json`);
  if (fs.existsSync(jf)) { const J = JSON.parse(fs.readFileSync(jf, 'utf8')); if (JSON.stringify(J.convs) !== JSON.stringify(convs)) E(`VOL${nn(v)}`, 'md와 json의 대화가 다름 (md가 원본)'); }
  const tags = Object.assign({}, M.tags || {}), nudge = M.nudge || {}, blocked = M.blocked || {}, retired = M.retired || {};
  out.push({ v, convs, tags, nudge, blocked, retired, active: [], off: {}, sha: crypto.createHash('sha256').update(md).digest('hex').slice(0, 16), bytes: md.length });
  Object.assign(KNOWN_TAGS, tags);
}
/* 임시 · 프로토타입 팩 id와도 겹치면 안 된다 */
for (const c of MM0.cxDefs().list) seenId.set(c.id, 'pack:' + c.pack);
for (const id in MM0.cxInactive()) seenId.set(id, 'pack');

/* 3. 검증 */
function routes(c) {   // 모든 길(답장 수) · 순환 · 도달
  const reach = new Set(), lens = []; let cyc = false;
  const walk = (id, depth, stack) => { if (stack.includes(id)) { cyc = true; return; } reach.add(id); const n = c.n[id]; if (!n) return;
    if (n.end) { lens.push(depth); return; } if (n.go) walk(n.go, depth, stack.concat(id)); else for (const q of n.q || []) walk(q.to, depth + 1, stack.concat(id)); if (lens.length > 4096) return; };
  walk(c.start, 0, []); return { reach, lens, cyc };
}
for (const V of out) for (const c of V.convs) {
  const id = c.id || `VOL${nn(V.v)}?`;
  if (!/^MM-KO-C\d{4,5}$/.test(c.id || '')) E(id, 'id 형식(MM-KO-C0001)'); if (seenId.has(c.id)) E(id, '중복 id (' + seenId.get(c.id) + ')'); seenId.set(c.id, 'VOL' + nn(V.v));
  if (!c.n || !c.n[c.start]) { E(id, '시작 노드 없음'); continue; }
  const on = CAPS.on[c.on], tagOk = t => KNOWN_TAGS[t] != null;
  const varsOk = new Set(['nm'].concat(on ? on.vars : [], c.need && c.need.tag ? ['ago'] : []));
  const cond = (o, w) => { if (!o) return; for (const k in o) if (!COND.has(k)) E(id, `${w} 모르는 조건 ${k}`); if (o.tag && !tagOk(o.tag)) E(id, `${w} 등록 안 된 태그 ${o.tag}`); if (o.notag && !tagOk(o.notag)) E(id, `${w} 등록 안 된 태그 ${o.notag}`);
    if (o.rel) for (const [k, val] of Object.entries(o.rel)) { if (typeof val === 'object') { for (const d in val) if (!DIMS.has(d)) E(id, `${w} 관계 ${d}`); } else if (!DIMS.has(k)) E(id, `${w} 관계 ${k}`); } };
  const fx = (f, grp, w) => { if (!f) return; for (const [k, val] of Object.entries(f)) { if (grp && typeof val === 'object') fx(val, false, w); else if (!DIMS.has(k) || !Number.isInteger(val) || Math.abs(val) > 5) E(id, `${w} 관계 변화 ${k}=${val}`); } };
  if (!['official', 'pilot', 'temp'].includes(c.src)) E(id, 'src는 official · pilot · temp');
  if (![0, 1, 2].includes(c.imp)) E(id, 'imp 0·1·2'); if (!Number.isInteger(c.cool) || c.cool < 0) E(id, 'cool');
  cond(c.need, 'need'); if (c.need && c.need.tag && !c.need.ago && c.on === 'callback') W(id, 'callback인데 ago 없음');
  for (const [nid, n] of Object.entries(c.n)) {
    const w = nid; if (Number(!!n.q) + Number(!!n.go) + Number(!!n.end) !== 1) E(id, `${w} q · go · end 중 하나만`);
    if (n.go && !c.n[n.go]) E(id, `${w} go → 없는 노드 ${n.go}`);
    for (const l of [].concat(n.s || [], ...(n.alt || []).map(a => a.s))) { const t = typeof l === 'string' ? l : Array.isArray(l) && l.length === 2 ? l[1] : null; if (t == null) { E(id, `${w} 대사 줄 형식`); continue; }
      for (const m of t.matchAll(/\{(\w+)\}/g)) if (!varsOk.has(m[1])) E(id, `${w} 채울 수 없는 값 {${m[1]}} (${c.on})`);
      const k = t.trim(); if (k.length >= 12) { const prev = allLines.get(k); if (prev && prev !== c.id) W(id, `같은 문장이 ${prev}에도: ${k.slice(0, 30)}`); else allLines.set(k, c.id); } }
    if (!(n.s && n.s.length) && !n.grp) E(id, `${w} 발화 없음`);
    for (const a of n.alt || []) cond(a.if, w + ' alt');
    fx(n.fx, c.who === 'grp', w); if (n.tag && !tagOk(n.tag)) E(id, `${w} 등록 안 된 태그 ${n.tag}`); if (n.tagOff && !tagOk(n.tagOff)) E(id, `${w} 등록 안 된 태그 ${n.tagOff}`);
    if (n.q) { if (n.q.length < 1 || n.q.length > 4) E(id, `${w} 선택지 1~4개`); const ts = new Set();
      for (const q of n.q) { if (!q.t || !q.to) E(id, `${w} 선택지 t · to`); if (q.to && !c.n[q.to]) E(id, `${w} → 없는 노드 ${q.to}`); if (ts.has(q.t)) E(id, `${w} 같은 선택지 두 번`); ts.add(q.t);
        cond(q.need, w + ' 선택지'); fx(q.fx, c.who === 'grp', w); if (q.tag && !tagOk(q.tag.replace(/^\w+:/, ''))) E(id, `${w} 등록 안 된 태그 ${q.tag}`);
        if (q.act && q.act !== 'duel' && !(/^ic:\w+$/.test(q.act) && /^ic_/.test(c.on))) E(id, `${w} 모르는 act ${q.act} (duel · ic:<응답>은 ic_ 발동에서만)`); } } }
  const R = routes(c); if (R.cyc) E(id, '순환'); for (const nid in c.n) if (!R.reach.has(nid)) E(id, `도달 못 하는 노드 ${nid}`);
  if (c.on === 'after_event') { const ev = CI.E[c.ev]; if (!ev) E(id, '없는 사건 ' + c.ev); else { if (!ev.choices.some(x => x.n === c.ch)) E(id, `사건 ${c.ev}에 ${c.ch}번 선택 없음`);
    if (c.x_bind && !ev.intro.concat(ev.choices).some(x => x.spk === c.x_bind)) E(id, `x_bind ${c.x_bind}가 사건 ${c.ev}의 화자가 아님`); } }
  c._paths = R.lens.length; c._min = Math.min(...R.lens); c._nodes = Object.keys(c.n).length; c._ch = Object.values(c.n).reduce((t, n) => t + (n.q ? n.q.length : 0), 0);
  /* 활성 여부: 원고 목록의 blocked(사람이 정한 보류) → 엔진 지원 여부(자동) */
  if (V.blocked[c.id]) V.off[c.id] = '보류: ' + (V.blocked[c.id].reason || V.blocked[c.id]);
  else if (!on) V.off[c.id] = '엔진이 아직 지원하지 않는 발동: ' + c.on;
  else if (!CAPS.who.includes(c.who) && !(on.bound === 'event' || (on.bound === 'x_bind' && c.x_bind))) V.off[c.id] = '엔진이 아직 지원하지 않는 화자: ' + c.who;
  else { const bad = Object.values(c.n).flatMap(n => [].concat(n.s || [], ...(n.alt || []).map(a => a.s))).find(l => Array.isArray(l) && !CAPS.who.includes(l[0])); if (bad) V.off[c.id] = '엔진이 아직 지원하지 않는 화자(대사 줄): ' + bad[0]; else V.active.push(c); }
}
for (const V of out) for (const id in V.blocked) if (!V.convs.some(c => c.id === id)) W(`VOL${nn(V.v)}`, `목록의 보류 ${id}가 원고에 없음`);

/* 3-1. 저장 호환: 이미 생성 · 배포된 팩(지금 저장소의 js/talk-volNN.js)에 있던 대화 · 노드가 사라지면, 열린 대화가 있는 저장이 깨질 수 있다.
   지우려면 manifest의 retired에 { id: 사유 }로 적는다 — 엔진이 그 대화를 열지 않고, 이미 열린 것은 「원고가 바뀌어 닫힌 대화」로 닫는다 */
for (const V of out) { const f = path.join(ROOT, `js/talk-vol${nn(V.v)}.js`); if (!fs.existsSync(f)) continue;
  const ctx = { MM: {} }; ctx.window = ctx; try { vm.runInNewContext(fs.readFileSync(f, 'utf8'), ctx); } catch (e) { W(`VOL${nn(V.v)}`, '이전 생성 팩을 읽지 못함'); continue; }
  const prev = ((ctx.MM.TALK_PACKS || [])[0] || { convs: [] }).convs, now = new Map(V.convs.map(c => [c.id, c]));
  for (const pc of prev) { const c = now.get(pc.id);
    if (!c) { if (!V.retired[pc.id]) E(pc.id, '배포된 대화가 원고에서 사라짐 — manifest retired에 사유를 적어야 함(저장 호환)'); continue; }
    for (const nid in pc.n) if (!c.n[nid] && !V.retired[pc.id]) E(pc.id, `배포된 노드 ${nid}가 사라짐 — 열린 대화가 이 노드에 있을 수 있음(노드 id는 유지하거나 retired)`); } }
for (const V of out) for (const id in V.retired) { if (V.convs.some(c => c.id === id)) { const i = V.active.findIndex(c => c.id === id); if (i >= 0) V.active.splice(i, 1); V.off[id] = '은퇴: ' + V.retired[id]; } }

/* 4. 생성 */
const strip = c => { const o = {}; for (const k in c) if (k[0] !== '_') o[k] = c[k]; return o; };
const gen = V => `/* 생성 파일 — tools/content/conv-build.cjs 가 docs/content/conv-vol${nn(V.v)}.md에서 만든다. 손으로 고치지 않는다.
   활성 ${V.active.length}개 · 비활성 ${Object.keys(V.off).length}개(원고에는 보존 — CONV_INDEX.md). js/talk.js 다음에 불러온다. */
(function (root) { const MM = root.MM || (root.MM = {});
  (MM.TALK_PACKS = MM.TALK_PACKS || []).push(${JSON.stringify({ id: 'official-vol' + nn(V.v), src: 'official', convs: V.active.map(strip), nudge: V.nudge })});
  Object.assign(MM.CX_TAG_TXT || (MM.CX_TAG_TXT = {}), ${JSON.stringify(V.tags)});
})(typeof window !== 'undefined' ? window : globalThis);
`;
const files = {};
for (const V of out) files[`js/talk-vol${nn(V.v)}.js`] = gen(V);
/* index.html: talk.js 바로 다음에 talk-volNN.js를 권 순서대로 */
{ let html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'); html = html.replace(/<script src="js\/talk-vol\d+\.js"><\/script>\n/g, '');
  html = html.replace('<script src="js/talk.js"></script>\n', '<script src="js/talk.js"></script>\n' + out.map(V => `<script src="js/talk-vol${nn(V.v)}.js"></script>\n`).join(''));
  files['index.html'] = html; }

/* 5. 실제 엔진에서 모든 길 */
let pathsRun = 0, linesRun = 0;
if (PATHS && !errs.length) {
  const MM = loadEngine(out.map(gen)), V0 = { w: 2, l: 1, won: 1, sym: '시험종목', ret: '+30%', drop: '18%' };
  const G = MM.newGame({ seed: 7, camp: 'free', diff: 'normal' }); for (let i = 0; i < 30; i++) MM.advance(G); MM.flow(G.P, G.M, 8e12);
  const O = MM.ofState(G), m = Math.floor((G.M.day - O.d0) / 21); MM.ofHire(G, `${m}-chief-0`);
  const x = MM.cxState(G.P), defs = MM.cxDefs();
  for (const V of out) for (const c of V.active) {
    const d = defs.by[c.id]; if (!d) { E(c.id, '엔진에 등록되지 않음 — ' + (MM.cxInactive()[c.id] || '이유 모름')); continue; }
    const on = CAPS.on[c.on], bound = on.bound === 'event' || c.x_bind, bind = bound ? { key: 'tl:test', name: '시험 인물', src: 'test', role: null } : null;
    const vars = Object.assign({}, V0); for (const k of on.vars || []) if (vars[k] == null) vars[k] = '시험';
    const n = Math.min(c._paths, 64);
    for (let r = 0; r < n; r++) { x.cv = []; delete x.used[c.id];
      const p = bind || MM.cxPerson(G, c.who); if (!p) { E(c.id, '화자를 만들 수 없음 ' + c.who); break; }
      if (c.need && c.need.tag) (x.tags[p.key] = x.tags[p.key] || {})[c.need.tag] = { d: G.M.day - (c.need.ago || 0) - 1, n: 1 };
      const cv = MM.cxOpen(G, c.id, vars, 'build', bind ? { bind, test: true } : null); if (!cv) { E(c.id, '열리지 않음(조건 · 값)'); break; }
      let k = 0, rr = r; while (cv.st === 'wait' && k < 20) { const o = MM.cxOptions(G, cv.iid); const pick = o[rr % o.length]; rr = Math.floor(rr / o.length); if (!MM.cxReply(G, cv.iid, pick.i).ok) { E(c.id, '답장 실패'); break; } k++; }
      if (cv.st !== 'done') E(c.id, '끝나지 않음');
      for (const l of cv.log) { if (/\{\w+\}/.test(l.t)) E(c.id, '빈 값 ' + l.t); if (!l.me && !l.sys) { if (!l.nm) E(c.id, '화자 이름 없음'); linesRun++; } }
      pathsRun++; } }
}

/* 6. 색인 */
const all = out.flatMap(V => V.convs), act = out.flatMap(V => V.active);
const cnt = (L, f) => L.reduce((o, c) => (o[f(c)] = (o[f(c)] || 0) + 1, o), {});
const tbl = (o, h) => `| ${h} | 원고 | 활성 |\n|---|---|---|\n` + Object.keys(o).sort().map(k => `| \`${k}\` | ${o[k]} | ${act.filter(c => (h === '발동' ? c.on : c.who) === k).length} |`).join('\n');
const index = `# 대화 그래프 원고 색인 (자동 생성 — tools/content/conv-build.cjs)

원고 원본: \`docs/content/conv-volNN.md\` · 생성 팩: \`js/talk-volNN.js\` · 규격: [CONV_GRAPH_SPEC](CONV_GRAPH_SPEC.md). 이 파일은 손으로 고치지 않는다.

| 권 | 대화 | 활성 | 비활성 | 노드 | 선택지 | 끝까지 가는 길 | 최소 답장 |
|---|---|---|---|---|---|---|---|
${out.map(V => `| VOL.${nn(V.v)} | ${V.convs.length} | ${V.active.length} | ${Object.keys(V.off).length} | ${V.convs.reduce((t, c) => t + (c._nodes || 0), 0)} | ${V.convs.reduce((t, c) => t + (c._ch || 0), 0)} | ${V.convs.reduce((t, c) => t + (c._paths || 0), 0)} | ${Math.min(...V.convs.map(c => c._min))} |`).join('\n')}
| 합계 | ${all.length} | ${act.length} | ${all.length - act.length} | | | | |

엔진 시험(이 빌드): 모든 길 ${pathsRun}개 실제 게임 엔진에서 끝까지, NPC 발화 ${linesRun}줄 — 대화당 길 최대 64개.

## 비활성 (원고는 보존)

${out.flatMap(V => Object.entries(V.off).map(([id, why]) => `- \`${id}\` — ${why}`)).join('\n') || '없음'}

## 발동별

${tbl(cnt(all, c => c.on), '발동')}

## 화자별

${tbl(cnt(all, c => c.who), '화자')}

## 경고 (${warns.length})

${warns.slice(0, 200).map(w => '- ' + w).join('\n') || '없음'}
`;
files['docs/content/CONV_INDEX.md'] = index;

/* 6-1. 원고 상태 기록 — 원고별 수령(해시) · 검증 · 활성/비활성 · 통합 빌드. 상태: active | inactive | retired */
const BUILD = (MM0.BUILD && MM0.BUILD.id) || '?';
const status = { note: '자동 생성 — tools/content/conv-build.cjs. 「통합 빌드」는 이 원고 해시가 처음 생성 팩에 들어간 빌드(그 뒤 main 배포는 docs/BUILDS.md)', vols: out.map(V => {
  const prev = (() => { try { return JSON.parse(fs.readFileSync(path.join(DOC, 'CONV_STATUS.json'), 'utf8')).vols.find(x => x.vol === V.v); } catch (e) { return null; } })();
  const same = prev && prev.sha === V.sha;
  return { vol: V.v, file: `docs/content/conv-vol${nn(V.v)}.md`, sha: V.sha, received: same ? prev.received : BUILD, validated: errs.length ? 'fail' : 'pass', paths: V.active.reduce((t, c) => t + Math.min(c._paths, 64), 0),
    convs: V.convs.length, active: V.active.length, inactive: Object.keys(V.off).filter(k => !V.retired[k]).length, retired: Object.keys(V.retired).length,
    integrated: same && prev.integrated ? prev.integrated : BUILD,
    state: Object.fromEntries(V.convs.map(c => [c.id, V.retired[c.id] ? 'retired' : V.off[c.id] ? 'inactive' : 'active'])),
    reasons: Object.fromEntries(Object.entries(V.off)), history: prev && prev.history || [] }; }) };
files['docs/content/CONV_STATUS.json'] = JSON.stringify(status, null, 1) + '\n';
/* 6-2. 용량 예산: 생성 팩 합계(브라우저가 처음에 모두 읽는다). 4MB를 넘으면 경고 — 그때는 권별 지연 로딩을 검토 */
const packBytes = out.reduce((t, V) => t + Buffer.byteLength(files[`js/talk-vol${nn(V.v)}.js`]), 0);
if (packBytes > 4 * 1024 * 1024) W('용량', `생성 팩 합계 ${(packBytes / 1048576).toFixed(1)}MB — 지연 로딩 검토`);

/* 7. 쓰기 / 확인 */
let diff = 0;
for (const [f, s] of Object.entries(files)) { const p = path.join(ROOT, f), cur = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : null;
  if (cur === s) continue; if (CHECK) { diff++; console.log('다름: ' + f); } else fs.writeFileSync(p, s); }
console.log(`권 ${out.length} · 대화 ${all.length} · 활성 ${act.length} · 비활성 ${all.length - act.length} · 시험한 길 ${pathsRun} · 생성 팩 ${(packBytes / 1024).toFixed(0)}KB · 경고 ${warns.length} · 오류 ${errs.length}`);
if (errs.length) { console.log(errs.slice(0, 50).map(e => '오류 ' + e).join('\n')); process.exit(1); }
if (CHECK && diff) { console.log('생성 결과가 저장소와 다릅니다 — node tools/content/conv-build.cjs 를 돌려 커밋하세요'); process.exit(1); }
