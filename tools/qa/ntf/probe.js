const MM=require('../load.js')(require('path').join(__dirname,'../../..'));
const G=MM.newGame({seed:+process.argv[2]||11,camp:'free',diff:'normal'});
const lv={},cat={},samples={};let dec=0,dqmax=0;
for(let i=0;i<252*3;i++){const r=MM.advance(G);if(r.dec)dec++;dqmax=Math.max(dqmax,(G.P.dq||[]).length);const o=MM.ntfIngest(G,r.out);for(const x of o){if(x.merged)continue;lv[x.it.lv]=(lv[x.it.lv]||0)+1;cat[x.it.cat]=(cat[x.it.cat]||0)+1;(samples[x.it.lv]=samples[x.it.lv]||[]).push(x.it.m)}}
console.log(lv,cat,'stops',dec,'dqmax',dqmax,'items',G.P.ntf.items.length,'decs',G.P.decs.length,G.P.decs.filter(d=>d.exp).length);
for(const k in samples)console.log(k,samples[k].slice(0,6));
console.log(MM.ntfAudit(G),MM.decAudit(G));
