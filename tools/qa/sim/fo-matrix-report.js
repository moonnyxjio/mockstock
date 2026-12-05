// fo-matrix.js 결과(JSON 줄들)를 표로: node tools/qa/sim/fo-matrix-report.js 결과파일...
const fs=require('fs'); const rows=process.argv.slice(2).flatMap(f=>fs.readFileSync(f,'utf8').trim().split('\n').filter(Boolean).map(l=>JSON.parse(l)));
const MO=['index','cheap','growth','stable','elite','sss','swap'], KO={index:'시장 추종(직접 ETF)',cheap:'저비용 C·균형',growth:'성장형 A',stable:'안정형 A(현금흐름)',elite:'고급 SS·성장',sss:'최고급 SSS·성장',swap:'C 5년 → S 교체'};
const avg=a=>a.reduce((s,x)=>s+x,0)/a.length, sd=a=>{const m=avg(a);return Math.sqrt(avg(a.map(x=>(x-m)**2)));}, P=x=>(x*100).toFixed(1)+'%', E=x=>{const a=Math.abs(x);return a>=1e12?(x/1e12).toFixed(2)+'조':(x/1e8).toFixed(1)+'억';};
const aums=[...new Set(rows.map(r=>r.aum))].sort((a,b)=>a-b);
console.log('| 위탁 | 방식 | 10년 비용 전 | 10년 비용 후 (편차) | 연환산 | 최대 낙폭 | 누적 운용 비용 | 호가 밀림 | 시장(가격) 10년 |\n|---|---|---|---|---|---|---|---|---|');
for(const a of aums) for(const m of MO){ const R=rows.filter(r=>r.aum===a&&r.mode===m); if(!R.length) continue; const y=R.map(r=>r.y10);
  console.log(`| ${a>=10000?(a/10000)+'조':a+'억'} | ${KO[m]} | ${P(avg(y.map(x=>x.gross)))} | ${P(avg(y.map(x=>x.net)))} (±${P(sd(y.map(x=>x.net)))}) | ${P(avg(y.map(x=>x.ann)))} | ${P(avg(y.map(x=>x.mdd)))} | ${E(avg(y.map(x=>x.cost)))} | ${E(avg(y.map(x=>x.slip)))} | ${P(avg(y.map(x=>x.ix)))} |`); }
console.log(`\n시드 ${[...new Set(rows.map(r=>r.seed))].join(', ')} · 표본 ${rows.length} · 감사 오류 ${rows.reduce((t,r)=>t+r.audit,0)} · 개인 현금 음수 일수 합 ${rows.reduce((t,r)=>t+r.cashNeg,0)}`);
