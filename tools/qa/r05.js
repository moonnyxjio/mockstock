const ROOT = process.env.ROOT || require('path').resolve(__dirname, '../..'), OUT = process.env.OUT || require('os').tmpdir();
const MM=require('./load.js')(ROOT); const out=[];
const newG=s=>MM.newGame({seed:s,camp:'free',diff:'sandbox',cap:1e13,allOpen:true});
for(const seed of [31,47,58]){ for(const si of [2,9]){ const rows=[];
  for(const x of [0.5,5,50,500]){ const G=newG(seed); for(let i=0;i<40;i++)MM.advance(G); const sym=G.M.stocks[si], a=G.M.assets[sym]; let av=0; for(let j=a.v.length-20;j<a.v.length;j++)av+=a.v[j]; av/=20; const px=a.last, q=Math.floor(av*x);
    for(const side of ['buy']){ MM.placeOrder(G.P,G.M,{sym,side,type:'market',qty:q}); MM.advance(G); const t=G.P.trades.filter(t=>t.sym===sym); const fq=t.reduce((s,t)=>s+t.qty,0), avg=fq?t.reduce((s,t)=>s+t.qty*t.px,0)/fq:0; rows.push({x, fill:+(fq/q).toFixed(2), slip:+(avg/px-1).toFixed(3), err:MM.audit(G.P,G.M).length});
      if(fq>0){ MM.placeOrder(G.P,G.M,{sym,side:'sell',type:'market',qty:fq}); MM.advance(G); const s=G.P.trades.filter(t=>t.sym===sym&&t.side==='sell'); const sq=s.reduce((a,t)=>a+t.qty,0), savg=sq?s.reduce((a,t)=>a+t.qty*t.px,0)/sq:0; rows[rows.length-1].roundTrip=+(savg/avg-1).toFixed(3); rows[rows.length-1].err+=MM.audit(G.P,G.M).length; } } }
  out.push({seed,si,rows}); } }
const flat=out.flatMap(o=>o.rows); console.log(JSON.stringify(out.slice(0,2))); console.log('err',flat.reduce((s,r)=>s+r.err,0),'maxSlip',Math.max(...flat.map(r=>r.slip)),'roundTrip>0', flat.filter(r=>r.roundTrip>0.001).length, 'monotone', out.every(o=>o.rows.every((r,i)=>i===0||r.slip>=o.rows[i-1].slip-1e-9)));
