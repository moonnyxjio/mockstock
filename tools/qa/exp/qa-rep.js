const MM=require(require('path').resolve(__dirname,'../../../tests/load-engine.js'))();const Y=+process.argv[2]||30;
const G=MM.newGame({seed:9,camp:'free',diff:'normal',monthly:300000});const syms=Object.values(G.M.assets).filter(a=>a.cls==='stock').map(a=>a.sym).slice(0,5);
const seen=new Map(),cv=new Map();
for(let y=1;y<=Y;y++){for(let m=0;m<12;m++){for(const s of syms){const a=G.M.assets[s];if(!a||a.active===false)continue;const q=Math.floor(MM.availCash(G.P,G.M)/5/a.last);if(q>0)MM.placeOrder(G.P,G.M,{sym:s,side:'buy',type:'market',qty:q});}
 for(let d=0;d<21;d++){if(G.P.pend)MM.decide(G,G.P.pend.def);MM.advance(G);}
 const D=G.P.dlg;(D.inbox||[]).forEach(x=>{if(!seen.has(x.n))seen.set(x.n,{d:x.d,id:x.id,who:x.who&&x.who.name,trig:x.trig||x.kind,text:x.text||x.title})});((D.x&&D.x.hist)||[]).forEach(h=>{if(!cv.has(h.iid))cv.set(h.iid,{d:h.d0,id:h.id,who:h.name})});}}
const L=[...seen.values()].sort((a,b)=>a.d-b.d),C=[...cv.values()].sort((a,b)=>a.d-b.d);
const rep=arr=>{const u=new Set(arr.map(x=>x.id)).size;return {n:arr.length,uniq:u,rate:+(1-u/arr.length).toFixed(2)}};
const by=(arr,k)=>{const g={};arr.forEach(x=>{(g[x[k]]=g[x[k]]||[]).push(x)});return Object.entries(g).map(([kk,v])=>[kk,rep(v)]).sort((a,b)=>b[1].n-a[1].n)};
// 연속 노출: 같은 대사가 60거래일(약 3개월) 안에 다시
let near=0,last=new Map();L.forEach(x=>{if(last.has(x.id)&&x.d-last.get(x.id)<=63)near++;last.set(x.id,x.d)});
let backToBack=0;for(let i=1;i<L.length;i++)if(L[i].who===L[i-1].who&&L[i].d-L[i-1].d<=5)backToBack++;
let cvNear=0;const lc=new Map();C.forEach(x=>{if(lc.has(x.id)&&x.d-lc.get(x.id)<=252)cvNear++;lc.set(x.id,x.d)});
const top=Object.entries(L.reduce((a,x)=>(a[x.id+' '+x.text]=(a[x.id+' '+x.text]||0)+1,a),{})).sort((a,b)=>b[1]-a[1]).slice(0,5);
console.log(JSON.stringify({years:Y,lines:rep(L),convs:rep(C),byPerson:by(L,'who').slice(0,10),byTrig:by(L,'trig').slice(0,10),sameLineWithin3mo:near,sameSpeakerBackToBack5d:backToBack,sameConvWithin1yr:cvNear,mostRepeated:top},null,0));
