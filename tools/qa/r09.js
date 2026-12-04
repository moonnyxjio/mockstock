const ROOT = process.env.ROOT || require('path').resolve(__dirname, '../..'), OUT = process.env.OUT || require('os').tmpdir();
const MM=require('./load.js')(ROOT); const rows=[];
for (const seed of [3,5,9,12]) { const G=MM.newGame({seed,camp:'free',diff:'sandbox',cap:5e11,allOpen:true,path:'founder'}); MM.lxStart(G);
  const flows=[]; const D0=MM.bizDividend; MM.bizDividend=function(G2,id,amt){ const c0=G2.P.cash, r=D0.apply(this,arguments); const dc=G2.P.cash-c0; if(dc>0) flows.push({d:G2.M.day, net:dc}); return r; };
  const cs=[]; for (let i=0;i<3;i++){ const mk=MM.BIZ_MARKETS[(seed+i)%MM.BIZ_MARKETS.length]; const c=MM.bizFound(G,{mk:mk.k,name:'배당'+i,tick:'DV'+seed+i,cap:Math.max(mk.minCap,2e10)}).c; MM.bizHire(G,c.id,c.cands.find(x=>x.role==='CEO').id); MM.autoSet(G,c.id,{on:true,goal:'profit',perm:{div:1}}); cs.push(c);}
  for(let d=1;d<=252*10;d++){ MM.advance(G); if(d%63===0){ for(const c of cs){ if(!c.dead && c.retained>1e9) MM.bizDividend(G,c.id,Math.round(Math.min(c.retained*0.3,c.cash*0.3))); } } }
  const B=MM.lxBudget(G), D=G.M.day, real12=flows.filter(f=>D-f.d<252).reduce((s,f)=>s+f.net,0);
  rows.push({seed, shown12: B.biz*12, real12, diff:+((B.biz*12-real12)/Math.max(1,real12)).toFixed(4), nDiv: flows.length, audit: MM.audit(G.P,G.M).length});
  MM.bizDividend=D0;
}
console.log(JSON.stringify(rows));
