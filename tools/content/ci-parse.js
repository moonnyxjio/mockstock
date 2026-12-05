/* CAPITALISM & IDIOTS 원고 파서 — 원고 markdown을 콘텐츠 팩 데이터로 바꾼다. 문장은 한 글자도 고치지 않는다.
   사용: node tools/content/ci-parse.js <원고.md> [<원고.md> ...] --out js/content --report docs/content/CI_INDEX.json
   원고 형식(VOL.01~07 공통):
     2장 독립 대사   ### 2.xx 제목 / `trigger: x` · N개 / | ID | 화자 | 조건 | 대사 |
     3장 선택형 사건 ### MM-KO-Exxx — 제목 / **트리거:** `x` / **조건:** … / > 화자: 대사 / | 선택 | 화자: 응답 | `intent` |
     4장 장기 서사   ### MM-KO-Axx — 제목 / **연결 조건:** … / | 단계 | 실제 발생 조건 | 화자: 대사 |
     5장 단체 대화   ### MM-KO-Gxx — 제목 / **조건:** … / **화자:** 대사
   형식에 맞지 않는 줄이 2~5장 표 안에 있으면 경고로 남긴다(조용히 버리지 않는다). */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');

const ARCH = ['VALUE', 'GROWTH', 'MOMENTUM', 'DIVIDEND', 'MACRO', 'COMMODITY', 'RISK', 'CONTRARIAN', 'CAPITAL', 'ENGINEER', 'SCHOLAR', 'HEIR', 'FOUNDER', 'ELEGANT', 'FRUGAL', 'MATH', 'TURNAROUND', 'LUXURY', 'SECRETARY', 'BUTLER', 'CFO', 'LEGAL', 'SCOUT', 'SECURITY', 'ARTIST', 'STUDENT', 'NEXTGEN', 'REPORTER', 'REGULATOR', 'FRIEND'];
const cells = row => { const s = row.trim().replace(/^\|/, '').replace(/\|$/, ''); return s.split('|').map(x => x.trim()); };
const unq = s => s.replace(/^`|`$/g, '').trim();
/* "SPK: 대사" → 화자 분리. 콜론 앞이 짧은 이름일 때만 화자로 본다 */
const splitSpk = s => { const m = /^([A-Z]+|[가-힣A-Za-z ]{1,12}?)\s*:\s*(.+)$/.exec(s.trim()); return m ? { spk: m[1].trim(), text: m[2].trim() } : { spk: null, text: s.trim() }; };
/* 조건 칸: "staff;state:first_profit" / "any;state:x" / "state:candidate" */
function cond(s) { const out = { rel: null, state: [], raw: s }; for (const p of s.split(';').map(x => x.trim()).filter(Boolean)) { if (p.startsWith('state:')) out.state.push(p.slice(6).trim()); else if (!out.rel) out.rel = p; else out.state.push(p); } if (!out.rel) out.rel = 'any'; return out; }

function parse(file) {
  const raw = fs.readFileSync(file, 'utf8'), lines = raw.split(/\r?\n/), vol = +(/VOL\.?0?(\d+)/.exec(lines.slice(0, 4).join(' ')) || [])[1];
  const title = (lines[1] || '').replace(/^#+\s*/, '').trim();
  const pack = { vol, title, file: path.basename(file), sha256: crypto.createHash('sha256').update(raw).digest('hex'), bytes: Buffer.byteLength(raw), inventory: {}, lines: [], events: [], arcs: [], groups: [], warn: [] };
  let sec = 0, cat = null, cur = null;
  const W = (i, m) => pack.warn.push(`L${i + 1}: ${m}`);
  for (let i = 0; i < lines.length; i++) {
    const L = lines[i], t = L.trim();
    const h2 = /^## (\d)\./.exec(t); if (h2) { sec = +h2[1]; cat = null; cur = null; continue; }
    if (/^## /.test(t)) { if (/인벤토리/.test(t)) sec = -1; else sec = 0; continue; }
    if (sec === -1 && t.startsWith('|')) { const c = cells(t); if (c.length >= 2 && /\d/.test(c[1]) && !/^-+:?$/.test(c[1])) pack.inventory[c[0]] = +(c[1].replace(/[^\d]/g, '')); continue; }
    if (sec === 2) {
      const h3 = /^### (2\.\d+)\s+(.+)$/.exec(t); if (h3) { cat = { no: h3[1], name: h3[2].trim(), trigger: null, declared: null, note: '' }; continue; }
      const tr = /^`trigger:\s*([^`]+)`\s*(?:·\s*(\d+)개)?\s*(?:·\s*(.+))?$/.exec(t); if (tr && cat) { cat.trigger = tr[1].trim(); cat.declared = tr[2] ? +tr[2] : null; cat.note = (tr[3] || '').trim(); continue; }
      if (t.startsWith('| MM-KO-D')) { const c = cells(t); if (c.length < 4) { W(i, '독립 대사 칸 부족'); continue; } const text = c.slice(3).join(' | ');
        pack.lines.push({ id: c[0], spk: c[1], ...cond(c[2]), text, trigger: cat ? cat.trigger : null, cat: cat ? cat.no : null, catName: cat ? cat.name : null, catNote: cat ? cat.note : '', vol, src: i + 1 }); continue; }
      if (t.startsWith('| ') && !/^\| (ID|---)/.test(t) && !/^\|-/.test(t) && cat) W(i, '2장 표에서 형식이 다른 줄: ' + t.slice(0, 60));
    } else if (sec === 3 || sec === 4 || sec === 5) {
      const h = /^### (MM-KO-[EAG]\d+)\s*[—-]\s*(.+)$/.exec(t);
      if (h) { cur = { id: h[1], title: h[2].trim(), vol, src: i + 1 };
        if (sec === 3) { Object.assign(cur, { trigger: null, cond: '', intro: [], choices: [] }); pack.events.push(cur); }
        else if (sec === 4) { Object.assign(cur, { cond: '', stages: [] }); pack.arcs.push(cur); }
        else { Object.assign(cur, { cond: '', lines: [] }); pack.groups.push(cur); } continue; }
      if (!cur) continue;
      let m;
      if ((m = /^\*\*트리거:\*\*\s*(.+?)\s*$/.exec(t))) { cur.trigger = unq(m[1]); continue; }
      if ((m = /^\*\*(?:조건|연결 조건):\*\*\s*(.+?)\s*$/.exec(t))) { cur.cond = m[1].trim(); continue; }
      if (sec === 3 && t.startsWith('>')) { const s = splitSpk(t.replace(/^>\s*/, '')); if (!s.spk) W(i, '도입 발화 화자 없음'); cur.intro.push(s); continue; }
      if (sec === 3 && /^\| \d+\./.test(t)) { const c = cells(t); const r = splitSpk(c[1] || ''); if (!r.spk) W(i, '응답 화자 없음'); cur.choices.push({ n: +(/^(\d+)/.exec(c[0]) || [])[1], choice: c[0].replace(/^\d+\.\s*/, ''), spk: r.spk, text: r.text, intent: unq(c[2] || '') || 'none' }); continue; }
      if (sec === 4 && /^\| \d+ \|/.test(t)) { const c = cells(t); const r = splitSpk(c.slice(2).join(' | ')); if (!r.spk) W(i, '서사 화자 없음'); cur.stages.push({ n: +c[0], when: c[1], spk: r.spk, text: r.text }); continue; }
      /* VOL.05~ 형식: | 1. 단계 이름 | `trigger` | 화자: 대사 | */
      if (sec === 4 && /^\| \d+\. /.test(t)) { const c = cells(t); const r = splitSpk(c.slice(2).join(' | ')); if (!r.spk) W(i, '서사 화자 없음'); cur.stages.push({ n: +(/^(\d+)/.exec(c[0]) || [])[1], when: c[0].replace(/^\d+\.\s*/, ''), trigger: unq(c[1] || ''), spk: r.spk, text: r.text }); continue; }
      if (sec === 5 && (m = /^\*\*([^*]+?):\*\*\s*(.+)$/.exec(t))) { cur.lines.push({ spk: m[1].trim(), text: m[2].trim() }); continue; }
      if (t.startsWith('| ') && !/^\| (선택|단계|---)/.test(t) && !/^\|-/.test(t)) W(i, `${sec}장에서 형식이 다른 표 줄: ` + t.slice(0, 60));
    }
  }
  return pack;
}

function stats(p) {
  const intro = p.events.reduce((t, e) => t + e.intro.length, 0), resp = p.events.reduce((t, e) => t + e.choices.length, 0), stg = p.arcs.reduce((t, a) => t + a.stages.length, 0), gl = p.groups.reduce((t, g) => t + g.lines.length, 0);
  return { lines: p.lines.length, triggers: new Set(p.lines.map(l => l.trigger)).size, events: p.events.length, intro, responses: resp, arcs: p.arcs.length, arcLines: stg, groups: p.groups.length, groupLines: gl, npcUtterances: p.lines.length + intro + resp + stg + gl };
}
/* 원고 인벤토리 표와 실제 파싱 수 비교 */
function invCheck(p, s) {
  const I = p.inventory, find = re => { for (const k in I) if (re.test(k)) return I[k]; return null; }, out = [];
  const pairs = [[/^독립 대사$/, s.lines], [/트리거/, s.triggers], [/^선택형 사건$/, s.events], [/(선택형 사건|사건) 도입|장면 도입/, s.intro], [/응답/, s.responses], [/^(장기 )?연속 서사$/, s.arcs], [/연속 서사 단계/, s.arcLines], [/^단체 대화$/, s.groups], [/단체 대화 발화/, s.groupLines], [/총 NPC 발화/, s.npcUtterances]];
  for (const [re, got] of pairs) { const want = find(re); if (want != null) out.push({ key: re.source, want, got, ok: want === got }); }
  return out;
}

if (require.main === module) {
  const args = process.argv.slice(2), files = args.filter(a => a.endsWith('.md')), oi = args.indexOf('--out'), ri = args.indexOf('--report');
  const packs = files.map(parse);
  const all = { lines: new Map(), ev: new Map(), arc: new Map(), grp: new Map(), text: new Map() }, dup = [], dupText = [];
  for (const p of packs) {
    for (const l of p.lines) { if (all.lines.has(l.id)) dup.push(l.id); all.lines.set(l.id, l); const k = l.text.replace(/\s+/g, ' '); if (all.text.has(k)) dupText.push([all.text.get(k), l.id]); else all.text.set(k, l.id); }
    for (const [arr, mp] of [[p.events, all.ev], [p.arcs, all.arc], [p.groups, all.grp]]) for (const x of arr) { if (mp.has(x.id)) dup.push(x.id); mp.set(x.id, x); }
  }
  const report = { generated: new Date().toISOString().slice(0, 10), volumes: packs.map(p => { const s = stats(p); return { vol: p.vol, title: p.title, file: p.file, sha256: p.sha256, bytes: p.bytes, stats: s, inventory: p.inventory, check: invCheck(p, s), idRange: { D: [p.lines[0] && p.lines[0].id, p.lines.length && p.lines[p.lines.length - 1].id], E: [p.events[0] && p.events[0].id, p.events.length && p.events[p.events.length - 1].id], A: [p.arcs[0] && p.arcs[0].id, p.arcs.length && p.arcs[p.arcs.length - 1].id], G: [p.groups[0] && p.groups[0].id, p.groups.length && p.groups[p.groups.length - 1].id] }, warn: p.warn }; }),
    duplicateIds: dup, duplicateTexts: dupText, unknownSpeakers: [...new Set(packs.flatMap(p => p.lines.map(l => l.spk)).filter(s => !ARCH.includes(s)))] };
  if (oi > 0) { const dir = args[oi + 1]; fs.mkdirSync(dir, { recursive: true });
    /* 독립 대사는 배열로 줄여 싣는다: [id, 화자, 관계, [state...], 대사, trigger, 분류 번호] */
    for (const p of packs) { const cats = {}; p.lines.forEach(l => { if (l.cat && !cats[l.cat]) cats[l.cat] = { name: l.catName, trigger: l.trigger, note: l.catNote }; });
      const body = { vol: p.vol, title: p.title, sha256: p.sha256, cats, lines: p.lines.map(l => [l.id, l.spk, l.rel, l.state, l.text, l.trigger, l.cat]), events: p.events.map(({ src, ...e }) => e), arcs: p.arcs.map(({ src, ...a }) => a), groups: p.groups.map(({ src, ...g }) => g) };
      const name = `ci-vol${String(p.vol).padStart(2, '0')}.js`, src = `docs/content/dialogue-vol${String(p.vol).padStart(2, '0')}.md`;
      fs.writeFileSync(path.join(dir, name), `/* 자동 생성 — node tools/content/ci-parse.js docs/content/dialogue-vol0*.md --out js. 직접 고치지 않는다.\n   원고: ${src} (sha256 ${p.sha256.slice(0, 16)}) — 원고 문장은 바꾸지 않고 그대로 싣는다 */\n(function (root) { const MM = (root.MM = root.MM || {}); (MM.CI_PACKS = MM.CI_PACKS || []).push(${JSON.stringify(body)}); })(typeof window !== 'undefined' ? window : globalThis);\n`); } }
  if (ri > 0) fs.writeFileSync(args[ri + 1], JSON.stringify(report, null, 1));
  for (const v of report.volumes) console.log(`VOL.${String(v.vol).padStart(2, '0')} ${JSON.stringify(v.stats)}\n  inventory: ${v.check.map(c => (c.ok ? 'ok ' : 'XX ') + c.key + ' ' + c.got + '/' + c.want).join(' · ')}\n  warn ${v.warn.length}${v.warn.length ? ': ' + v.warn.slice(0, 5).join(' | ') : ''}`);
  console.log('dupIds', dup.length, dup.slice(0, 20), 'dupTexts', dupText.length, JSON.stringify(dupText.slice(0, 10)), 'unknownSpk', report.unknownSpeakers);
}
module.exports = { parse, stats, ARCH };
