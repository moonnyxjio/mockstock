// I 장기 자동 이용자: NORMAL, 월 30만, 지수 상위 종목 분산 매수 후 방치. 1·5·10·30·50·100년 지표.
const MM=require(require('path').resolve(__dirname,'../../../tests/load-engine.js'))();
const seed=+process.argv[2]||9, Y=+process.argv[3]||100;
const G=MM.newGame({seed,camp:'free',diff:'normal',monthly:300000});
const syms=Object.values(G.M.assets).filter(a=>a.cls==='stock').map(a=>a.sym).slice(0,5);
const W=()=>MM.wealth(G.P,G.M).total, out=[]; let t0=Date.now(), seenIds=new Map(), feedK=new Map();
const buyAll=()=>{for(const s of syms){const a=G.M.assets[s];if(!a||a.active===false)continue;const q=Math.floor(MM.availCash(G.P,G.M)/syms.length/a.last);if(q>0)MM.placeOrder(G.P,G.M,{sym:s,side:'buy',type:'market',qty:q});}};
for(let y=1;y<=Y;y++){const ty=Date.now();
  for(let m=0;m<12;m++){buyAll();for(let d=0;d<21;d++){if(G.P.pend)MM.decide(G,G.P.pend.def);MM.advance(G);}}
  const D=G.P.dlg||{};(D.inbox||[]).forEach(x=>{const k=x.id+'|'+x.n;if(!seenIds.has(k))seenIds.set(k,x.id)});
  if([1,5,10,30,50,100].includes(y)){let s='';try{s=MM.serialize(G)}catch(e){s='ERR '+e.message}
    const ids=[...seenIds.values()],uniq=new Set(ids).size, au=(MM.audit(G.P,G.M)||[]).length;
    const news=(G.M.news||[]).length, evs=(G.M.evs||[]).length;
    out.push({y,nw:Math.round(W()/1e6)+'백만',lv:G.P.lv,tier:G.P.tier,msgs:ids.length,uniqMsg:uniq,repeatRate:ids.length?+(1-uniq/ids.length).toFixed(2):0,inboxNow:(D.inbox||[]).length,convHist:D.x&&D.x.hist?D.x.hist.length:0,saveKB:Math.round(s.length/1024),secPerYear:+((Date.now()-ty)/1000).toFixed(2),audit:au,active:Object.values(G.M.assets).filter(a=>a.cls==='stock'&&a.active!==false).length});
    console.log(JSON.stringify(out[out.length-1]));}
}
