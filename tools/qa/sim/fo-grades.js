// 패밀리오피스 책임자 등급별 시뮬레이션 (ENGINE 3): 등급(능력) × 전략 × 시드, 5년·10년 비용 전·후 수익률
// 사용: node tools/qa/sim/fo-grades.js [AUM억=1000] [시드들=7,12,21] [전략들=balanced,growth]
const p=require('path').join(__dirname,'../../../js')+'/';globalThis.window=globalThis;['build','data','engine','ledger','analytics','game','drama','biz','world','talent','tech','deal','group','exit','life','estate','store','gov','academy','art','board','office-text','office','mansion','family','wealth','dialogue'].forEach(f=>{ try{ require(p+f+'.js'); }catch(e){ if(!/Cannot find module/.test(e.message)) throw e; } });
const MM=globalThis.MM; const aum=(+process.argv[2]||1000)*1e8, seeds=(process.argv[3]||'7,12,21').split(',').map(Number), strats=(process.argv[4]||'balanced,growth').split(',');
const step=(G,n)=>{ for(let i=0;i<n;i++){ if(G.P.pend) MM.decide(G,G.P.pend.def); MM.advance(G); const F=G.P.fo; if(F&&F.mgr){ if(F.ask) MM.pwRaise(G,false); if(F.mgr.offer) F.mgr.offer=null; if(F.sugg&&!F.sugg.done) MM.pwStrat(G,false); F.mgr.sat=Math.max(F.mgr.sat,60); } } };   // 책임자 고정: 인상 거절·이직 제안 무효화·전략 유지, 연봉 고정, 이탈 없이 같은 사람으로 비교
function lv4(G){ for(const r of ['chief','wm','buyer','estate','scout','sec']){ const c=MM.ofCandidates(G).filter(x=>x.role===r)[0]; MM.ofHire(G,c.key); } MM.ofRules(G,1e9); for(let i=0;i<20;i++) G.P.office.cmds.push({id:'T'+i,k:'FIN_REPORT',st:'done',by:'x',d0:0,log:[]}); }
const rows=[];
for(const g of MM.FO_GRADES) for(const strat of strats) for(const seed of seeds){
  const G=MM.newGame({seed,camp:'free',diff:'normal',monthly:0}); MM.flow(G.P,G.M,aum*1.6-G.P.cash); for(let i=0;i<5;i++) MM.advance(G); lv4(G); MM.foOpen(G);
  const c=MM.foCands(G)[0]; MM.foHire(G,c.key); const m=G.P.fo.mgr; m.sk=Math.round((g[1]+g[2]-1)/2); m.grade=g[0]; m.trait=null; m.style='quality'; m.temper='neutral'; m.age=40; m.pay=Math.round(Math.sqrt(g[3]*g[4])*MM.foAumMul(aum)/1e6)*1e6; m.base=Math.round(Math.sqrt(g[3]*g[4])/1e6)*1e6;
  MM.foMandate(G,{strat}); MM.foFund(G,aum); const F=G.P.fo, out={};
  for(const y of [5,10]){ step(G,252*(y-(y===10?5:0))); const nav=MM.foNav(G), base=F.inflow-F.outflow, cost=F.fees+F.sal, ix=G.M.idx.ALL.last/m.ix0-1; out[y]={net:nav/base-1, gross:(nav+cost)/base-1, cost, ix}; }
  rows.push({g:g[0],sk:m.sk,pay:m.pay,strat,seed,...['net','gross','cost','ix'].reduce((o,k)=>(o['y5'+k]=out[5][k],o['y10'+k]=out[10][k],o),{})}); process.stderr.write('.'); }
const avg=(a,k)=>a.reduce((s,r)=>s+r[k],0)/a.length, P=x=>(x*100).toFixed(1).padStart(6)+'%';
console.log(`\n위탁 ${aum/1e8}억 · 시드 ${seeds} · 책임자 스타일 우량·성향 보통·특성 없음으로 고정\n등급 능력 연봉(억)  전략       5년 총수익 5년 순수익 10년 총수익 10년 순수익 10년 비용(억) 시장10년`);
for(const g of MM.FO_GRADES) for(const strat of strats){ const a=rows.filter(r=>r.g===g[0]&&r.strat===strat); console.log(`${g[0].padEnd(4)} ${String(a[0].sk).padStart(3)} ${(a[0].pay/1e8).toFixed(1).padStart(6)}  ${strat.padEnd(10)} ${P(avg(a,'y5gross'))} ${P(avg(a,'y5net'))} ${P(avg(a,'y10gross'))} ${P(avg(a,'y10net'))} ${(avg(a,'y10cost')/1e8).toFixed(1).padStart(8)} ${P(avg(a,'y10ix'))}`); }
