const MM=require(require('path').resolve(__dirname,'../../../tests/load-engine.js'))();
const res=[];
for(const seed of (process.env.S?[+process.env.S]:[3,5,7,11,13])){const G=MM.newGame({seed,camp:'free',diff:'sandbox',cap:300e8,allOpen:true});MM.flow(G.P,G.M,300e8-G.P.cash);
 const hit={};let cmdFail={};
 for(let m=1;m<=60;m++){
  const C=MM.ofCandidates(G);const O=G.P.office||{staff:[]};const have=new Set((O.staff||[]).map(s=>s.role));
  for(const role of ['chief','wm','sec','buyer','estate','scout']){if(!have.has(role)){const c=C.filter(x=>x.role===role&&!x.taken).sort((a,b)=>b.sk-a.sk)[0];if(c){const r=MM.ofHire(G,c.key);if(r&&r.ok)have.add(role)}}}
  if(m===2)MM.ofRules&&MM.ofRules(G,5e8);
  for(const k of Object.keys(MM.OF_CMDS)){const can=MM.ofCanRun(G,k);if(can.ok){const r=MM.ofOrder(G,k,{budget:1e9});if(!r||!r.ok)cmdFail[k]=(r&&(r.msg||r.why))||'?'}}
  for(let d=0;d<21;d++){if(G.P.pend)MM.decide(G,G.P.pend.def);const ap=(G.P.office&&G.P.office.cmds||[]).filter(c=>c.st==='wait'||c.st==='approve');ap.forEach(c=>{try{MM.ofApprove(G,c.id,true)}catch(e){}});MM.advance(G);}
  const L=MM.ofLevel(G);if(!hit[L.lv])hit[L.lv]=m;if(process.env.TR&&m%6===0)console.log(seed,m,L.n,Math.round(G.P.cash/1e8),JSON.stringify((G.P.office.log||[]).slice(-2)).slice(0,200));
  if(L.lv>=4&&!hit.fo){const r=MM.foOpen(G);if(r&&r.ok)hit.fo=m;}
 }
 const L=MM.ofLevel(G);res.push({seed,hit,final:L,cmdFail:Object.keys(cmdFail).length});}
console.log(JSON.stringify(res,null,0));
