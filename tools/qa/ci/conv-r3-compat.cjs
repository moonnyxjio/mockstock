#!/usr/bin/env node
/* VOL.01 R3 저장 호환 시험 — 배포된 이전 판(기본 origin/main의 js/talk-vol01.js)으로 대화를 열고 한 번 답한 뒤 저장 →
   지금 작업 트리의 팩(R3)으로 불러와 끝까지 → 이전 판만으로 끝까지 간 결과와 관계 수치 · 기억 태그 · 끝난 노드가 같은지.
   78개 × 8길 = 624길. 실행: node tools/qa/ci/conv-r3-compat.cjs [--base origin/main] */
'use strict';
const vm = require('vm'), fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const ROOT = path.resolve(__dirname, '../../..'), A = process.argv.slice(2), base = A.includes('--base') ? A[A.indexOf('--base') + 1] : 'origin/main';
const oldPack = execSync(`git show ${base}:js/talk-vol01.js`, { cwd: ROOT, maxBuffer: 64 << 20 }).toString();
function load(packSrc) {
  const ctx = { console }; ctx.window = ctx; vm.createContext(ctx);
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  for (const f of html.match(/js\/[a-z0-9-]+\.js/g).filter(f => !/^js\/(ui-|icons|notices|onboard|daily|share)/.test(f)))
    vm.runInContext(f === 'js/talk-vol01.js' && packSrc ? packSrc : fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f });
  return ctx.MM;
}
const OLD = load(oldPack), NEW = load(null);
const setup = MM => { const G = MM.newGame({ seed: 7, camp: 'free', diff: 'normal', eng: 4 }); for (let i = 0; i < 30; i++) MM.advance(G); MM.flow(G.P, G.M, 8e12); const O = MM.ofState(G), m = Math.floor((G.M.day - O.d0) / 21); MM.ofHire(G, `${m}-chief-0`); return G; };
const V = { w: 2, l: 1, won: 1 };
function open(MM, G, d) {
  const x = MM.cxState(G.P), p = MM.cxPerson(G, d.who); x.cv = []; delete x.used[d.id];
  if (d.need && d.need.tag) (x.tags[p.key] = x.tags[p.key] || {})[d.need.tag] = { d: G.M.day - (d.need.ago || 0) - 1, n: 1 };
  return MM.cxOpen(G, d.id, V, 't', d.x_bind ? { bind: { key: p.key, name: p.name, src: p.src } } : null);
}
const finish = (MM, G, c, route, k0) => { let k = k0; while (c.st === 'wait') { const o = MM.cxOptions(G, c.iid); const pick = o[(route >> k) & 1] || o[0]; const r = MM.cxReply(G, c.iid, pick.i); if (!r.ok) throw new Error(r.msg); k++; if (k > 8) throw new Error('끝나지 않음'); } return k; };
const snap = (MM, G, c) => { const x = MM.cxState(G.P); return JSON.stringify({ st: c.st, at: c.at || c.node || null, rel: x.rel || null, tags: x.tags }); };
const defs = OLD.cxDefs().list.filter(z => z.pack === 'official-vol01');
let ok = 0, bad = [], textChanged = 0;
const GO = setup(OLD), GN = setup(NEW), base0 = OLD.serialize(GO);
for (const d of defs) for (let route = 0; route < 8; route++) {
  // A: 이전 판만으로 끝까지
  const A1 = OLD.restore(base0), ca = open(OLD, A1, d); finish(OLD, A1, ca, route, 0); const want = snap(OLD, A1, ca);
  // B: 이전 판으로 열고 한 번 답장 → 저장 → R3로 불러와 이어서
  const B1 = OLD.restore(base0), cb = open(OLD, B1, d); const o = OLD.cxOptions(B1, cb.iid); OLD.cxReply(B1, cb.iid, (o[route & 1] || o[0]).i);
  const before = cb.log.map(l => l.t).join('|'), s = OLD.serialize(B1);
  const B2 = NEW.restore(s), cb2 = NEW.cxState(B2.P).cv.find(z => z.iid === cb.iid);
  if (!cb2) { bad.push(`${d.id} r${route}: 불러온 저장에 열린 대화가 없음`); continue; }
  try { finish(NEW, B2, cb2, route, 1); } catch (e) { bad.push(`${d.id} r${route}: ${e.message}`); continue; }
  const got = snap(NEW, B2, cb2);
  if (got !== want) { bad.push(`${d.id} r${route}: 관계 · 태그 · 끝 상태가 다름`); continue; }
  if (cb2.log.slice(before.split('|').length).some(l => !l.me && !l.sys && /\{\w+\}/.test(l.t))) { bad.push(`${d.id} r${route}: 빈 값`); continue; }
  if (cb2.log.map(l => l.t).join('|') !== ca.log.map(l => l.t).join('|')) textChanged++;
  ok++;
}
console.log(`R3 저장 호환: ${defs.length}개 대화 · 길 ${ok + bad.length} · 통과 ${ok} · 실패 ${bad.length} · (이전 판과 글이 달라진 길 ${textChanged})`);
for (const b of bad.slice(0, 30)) console.log('  실패 ' + b);
process.exit(bad.length ? 1 : 0);
