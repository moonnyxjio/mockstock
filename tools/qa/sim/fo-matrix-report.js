// fo-matrix.js 결과(JSON 줄들)를 표로: node tools/qa/sim/fo-matrix-report.js 결과파일...
// 8차: 평균 · 중앙값 · 하위 10% · 상위 10% · 변동성 · 위험 조정(연환산 ÷ 변동성) · 같은 시드의 「분할 매수 지수 보유」를 이긴 비율 · 운용 중단 비율
const fs=require('fs'); const rows=process.argv.slice(2).flatMap(f=>fs.readFileSync(f,'utf8').trim().split('\n').filter(Boolean).map(l=>JSON.parse(l)));
const MO=['index','index_split','cheap','growth','stable','elite','sss','swap'], KO={index:'지수 한 번에 매수',index_split:'지수 분할 매수(직접)',cheap:'저비용 C·균형',growth:'성장형 A',stable:'안정형 A',elite:'고급 SS·성장',sss:'최고급 SSS·성장',swap:'C 5년 → S'};
const avg=a=>a.reduce((s,x)=>s+x,0)/a.length, q=(a,p)=>{const b=a.slice().sort((x,y)=>x-y);return b[Math.min(b.length-1,Math.max(0,Math.round((b.length-1)*p)))];}, P=x=>(x*100).toFixed(0)+'%', E=x=>{const a=Math.abs(x);return a>=1e12?(x/1e12).toFixed(1)+'조':(x/1e8).toFixed(0)+'억';};
const aums=[...new Set(rows.map(r=>r.aum))].sort((a,b)=>a-b);
console.log('| 위탁 | 방식 | 10년 순수익 평균 · 중앙값 | 하위10% ~ 상위10% | 연환산 | 최대 낙폭 | 변동성 | 위험 조정 | 지수(분할) 이긴 비율 | 운용 비용 | 호가 밀림 | 중단 |\n|---|---|---|---|---|---|---|---|---|---|---|---|');
for(const a of aums){ const base={}; for(const r of rows.filter(r=>r.aum===a&&r.mode==='index_split')) base[r.seed]=r.y10.net;
  for(const m of MO){ const R=rows.filter(r=>r.aum===a&&r.mode===m); if(!R.length) continue; const n=R.map(r=>r.y10.net), ann=R.map(r=>r.y10.ann), vol=R.map(r=>r.vol||0);
    const beat=R.filter(r=>base[r.seed]!=null).map(r=>r.y10.net>base[r.seed]); const ra=R.map(r=>r.vol>0?r.y10.ann/r.vol:0);
    console.log(`| ${a>=10000?(a/10000)+'조':a+'억'} | ${KO[m]} | ${P(avg(n))} · ${P(q(n,0.5))} | ${P(q(n,0.1))} ~ ${P(q(n,0.9))} | ${P(avg(ann))} | ${P(avg(R.map(r=>r.y10.mdd)))} | ${P(avg(vol))} | ${avg(ra).toFixed(2)} | ${m==='index_split'?'—':beat.length?P(beat.filter(Boolean).length/beat.length):'—'} | ${E(avg(R.map(r=>r.y10.cost)))} | ${E(avg(R.map(r=>r.y10.slip)))} | ${P(avg(R.map(r=>r.stop||0)))} |`); } }
console.log(`\n시드 ${[...new Set(rows.map(r=>r.seed))].join(', ')} · 표본 ${rows.length} · 감사 오류 ${rows.reduce((t,r)=>t+r.audit,0)} · 개인 현금 음수 일수 합 ${rows.reduce((t,r)=>t+(r.cashNeg||0),0)}`);
console.log('지수(분할) = 개인 계좌로 종합지수 ETF를 하루 거래량 10%씩 사서 배당과 함께 보유(js/split-order.js). 위험 조정 = 연환산 순수익 ÷ 연 변동성. 중단 = 10년 끝에 책임자가 없음(급여 체불 · 이직 등).');
