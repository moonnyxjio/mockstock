/* Compile only the official VOL.01 content pack. No game-engine edits. */
'use strict';
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict'), vm=require('node:vm');
const ROOT=path.resolve(__dirname,'../..'), DOC=path.join(ROOT,'docs/content');
const raw=fs.readFileSync(path.join(DOC,'conv-vol01.md'),'utf8');
const m=JSON.parse(fs.readFileSync(path.join(DOC,'conv-vol01-manifest.json'),'utf8'));
const convs=[...raw.matchAll(/```json\s*\n([\s\S]*?)\n```/g)].map(x=>JSON.parse(x[1]));
const full=JSON.parse(fs.readFileSync(path.join(DOC,'conv-vol01.json'),'utf8'));
assert.deepEqual(convs,full.convs,'MD/JSON mismatch');assert.deepEqual(m.tags,full.tags);assert.deepEqual(m.nudge,full.nudge);
const allowed=new Set(['value','growth','momo','income','macro','cmdty','risk','contra','chief','grp']);
const onAllowed=new Set(['rank_lost','rank_won','duel_end','rv_bigwin','my_drop','crash','crash_grp','group_g05','idle','group_idle','callback','after_event','manual','rally_grp']);
const dims=new Set(['aff','trust','resp','riv','grudge']);
const seen=new Set(), titles=new Set(), tagsUsed=new Map(), callbacks=new Set(), events=new Set();
let nodes=0,choices=0,go=0,primary=0,alt=0,paths=0;
function checkFx(f,grp){if(!f)return;for(const [k,v] of Object.entries(f)){if(grp){assert(allowed.has(k)&&k!=='grp');checkFx(v,false);}else{assert(dims.has(k));assert(Number.isInteger(v)&&Math.abs(v)<=3);}}}
function checkLines(lines,c){assert(Array.isArray(lines)&&lines.length>0);for(const l of lines){let t;if(Array.isArray(l)){assert(l.length===2&&allowed.has(l[0])&&l[0]!=='grp');t=l[1];}else{assert(c.who!=='grp');t=l;}assert(typeof t==='string'&&t.trim());for(const match of t.matchAll(/\{(\w+)\}/g)){const vs={duel_end:['w','l'],callback:['ago'],rv_bigwin:['sym','ret'],my_drop:['drop']};assert((vs[c.on]||[]).includes(match[1]),`${c.id}: unresolved ${match[1]}`);}}}
function checkCondition(o){if(!o)return;if(o.tag)assert(m.tags[o.tag],`undefined tag ${o.tag}`);if(o.notag)assert(m.tags[o.notag]);if(o.rel)for(const [k,v] of Object.entries(o.rel)){assert(dims.has(k)&&/^(>=|<=|>|<|=)?-?\d+$/.test(v));}}
assert.equal(convs.length,78);
for(let index=0;index<convs.length;index++){
 const c=convs[index];assert.equal(c.id,`MM-KO-C${String(index+1).padStart(4,'0')}`);assert(!seen.has(c.id));seen.add(c.id);assert(!titles.has(c.title));titles.add(c.title);
 assert(allowed.has(c.who));assert(onAllowed.has(c.on));assert(c.src==='official');assert(c.n[c.start]);assert(Number.isInteger(c.cool)&&c.cool>=0);assert([0,1,2].includes(c.imp));checkCondition(c.need);
 if(c.on==='after_event'){const k=`${c.ev}:${c.ch}`;assert(!events.has(k));events.add(k);assert([1,2,3].includes(c.ch));}
 if(c.on==='callback'){assert(c.need.tag&&c.need.ago>0);callbacks.add(c.need.tag);}
 for(const [id,n] of Object.entries(c.n)){
  nodes++;checkLines(n.s,c);primary+=n.s.length;assert.equal(Number(!!n.q)+Number(!!n.go)+Number(!!n.end),1,`${c.id}/${id} routing`);
  for(const a of n.alt||[]){checkCondition(a.if);checkLines(a.s,c);alt+=a.s.length;}
  if(n.go){go++;assert(c.n[n.go]);}if(n.q){assert(n.q.length>=2&&n.q.length<=4);const qtexts=new Set();for(const q of n.q){choices++;assert(q.t&&q.to&&c.n[q.to]);assert(!qtexts.has(q.t));qtexts.add(q.t);checkFx(q.fx,c.who==='grp');checkCondition(q.need);if(q.tag){assert(m.tags[q.tag]);if(tagsUsed.has(q.tag))assert.equal(tagsUsed.get(q.tag),c.who);tagsUsed.set(q.tag,c.who);}}}
 }
 const reached=new Set();function walk(id,depth,stack){assert(!stack.includes(id),`${c.id}: cycle`);reached.add(id);const n=c.n[id];if(n.end){assert.equal(depth,3,`${c.id}: replies`);paths++;return;}if(n.go)walk(n.go,depth,[...stack,id]);else for(const q of n.q)walk(q.to,depth+1,[...stack,id]);}
 walk(c.start,0,[]);assert.equal(reached.size,Object.keys(c.n).length);if(c.x_bind)assert(m.blocked[c.id]);if(c.on==='rally_grp')assert(m.blocked[c.id]);if(['growth','income','macro','cmdty'].includes(c.who)&&c.on==='idle')assert(m.blocked[c.id]);
}
for(const c of convs.filter(c=>c.on==='callback'))assert.equal(tagsUsed.get(c.need.tag),c.who,`${c.id}: memory owner`);
assert.equal(callbacks.size,10);assert.equal(tagsUsed.size,10);assert.equal(events.size,15);for(const id of ['E038','E041','E051','E061','E075'])for(const ch of [1,2,3])assert(events.has(`MM-KO-${id}:${ch}`));
assert.equal(Object.keys(m.blocked).length,14);for(const id of Object.keys(m.blocked))assert(seen.has(id));
const active=convs.filter(c=>!m.blocked[c.id]);assert.equal(active.length,64);
assert.equal(Object.values(m.nudge).flat().length,15);for(const k of ['momo','value','risk','contra','chief'])assert.equal(m.nudge[k].length,3);
const pack={id:'official-vol01',src:'official',convs:active,nudge:m.nudge};
const js=`/* Generated from docs/content/conv-vol01.md. Load AFTER js/talk.js.\n   Official content only; 14 unsupported graphs preserved in source, not registered. */\n(function(root){\n  const MM=root.MM||(root.MM={});\n  (MM.TALK_PACKS=MM.TALK_PACKS||[]).push(${JSON.stringify(pack,null,2)});\n  Object.assign(MM.CX_TAG_TXT||(MM.CX_TAG_TXT={}),${JSON.stringify(m.tags,null,2)});\n})(typeof window!=='undefined'?window:globalThis);\n`;
const dest=path.join(ROOT,'js/talk-vol01.js');fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,js);
const sandbox={MM:{TALK_PACKS:[{id:'temp',convs:[]}],CX_TAG_TXT:{ramen:'legacy'}}};vm.runInNewContext(js,sandbox);assert.equal(sandbox.MM.TALK_PACKS[1].convs.length,64);assert.equal(sandbox.MM.CX_TAG_TXT.ramen,'legacy');assert(sandbox.MM.CX_TAG_TXT.momo_name);
const stats={graphs:convs.length,activeCandidates:active.length,blocked:Object.keys(m.blocked).length,nodes,choices,automaticEdges:go,terminalPaths:paths,primaryNPCUtterances:primary,alternateNPCUtterances:alt,nudges:15,tags:tagsUsed.size,callbackGraphs:callbacks.size,afterEventGraphs:events.size};
console.log(JSON.stringify(stats,null,2));console.log('PASS: MD/JSON parity, 78 IDs, speaker/condition/placeholder validation, every route 3 player replies, all references reachable, memory ownership, blocked filtering, JS load.');console.log('NOT RUN: full MARKET MASTERS engine, browser, save migration, deployment.');
