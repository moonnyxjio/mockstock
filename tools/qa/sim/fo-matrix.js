// 패밀리오피스 운용 방식 비교 (ENGINE 3) — 위탁 규모 × 운용 방식 × 시드, 10년
// 사용: node tools/qa/sim/fo-matrix.js <위탁억> <방식> <시드,시드,…>  → 한 줄 JSON씩 출력
// 방식: index(시장 추종 — 위탁 대신 개인 계좌로 종합지수 ETF를 사서 보유) · cheap(C · 균형) · growth(A · 성장) · stable(A · 안정 현금흐름) · elite(SS · 성장) · sss(SSS · 성장) · swap(C로 5년 → S로 교체)
// 기준(시장): 종합지수 가격 수익률(배당 제외), 같은 시드 · 같은 기간(위탁한 날부터). 수익률 = 누적 · 연환산 모두. 입출금은 처음 한 번뿐.
// 비용 전 수익 = (평가액 + 인건비·성과 보수·위약금 + 거래 수수료) / 원금 − 1 (비용의 재투자 효과는 넣지 않은 근사). 호가 밀림은 비용 전·후 모두에 이미 들어 있다(가격으로 체결) — 따로 F.slip으로 보여 준다.
const p=require('path').join(__dirname,'../../../js')+'/';globalThis.window=globalThis;['build','data','engine','ledger','analytics','game','drama','biz','world','talent','tech','deal','group','exit','life','estate','store','gov','academy','art','board','office-text','office','mansion','family','wealth'].forEach(f=>{ try{ require(p+f+'.js'); }catch(e){ if(!/Cannot find module/.test(e.message)) throw e; } });
const MM=globalThis.MM; const aum=(+process.argv[2])*1e8, mode=process.argv[3], seeds=(process.argv[4]||'7').split(',').map(Number), YRS=+(process.argv[5]||10);
const MODES={ cheap:{g:'C',strat:'balanced'}, growth:{g:'A',strat:'growth'}, stable:{g:'A',strat:'income'}, elite:{g:'SS',strat:'growth'}, sss:{g:'SSS',strat:'growth'}, swap:{g:'C',strat:'growth',to:'S'} };
const step=(G,n,hook)=>{ for(let i=0;i<n;i++){ if(G.P.pend) MM.decide(G,G.P.pend.def); MM.advance(G); const F=G.P.fo; if(F&&F.mgr){ if(F.ask) MM.pwRaise(G,false); if(F.mgr.offer) F.mgr.offer=null; if(F.sugg&&!F.sugg.done) MM.pwStrat(G,false); F.mgr.sat=Math.max(F.mgr.sat,60); for(const x of F.pend.slice()) MM.foApprove(G,x.id,true); } if(hook) hook(G); } };
function lv4(G){ for(const r of ['chief','wm','buyer','estate','scout','sec']){ const c=MM.ofCandidates(G).filter(x=>x.role===r)[0]; MM.ofHire(G,c.key); } MM.ofRules(G,1e9); for(let i=0;i<20;i++) G.P.office.cmds.push({id:'T'+i,k:'FIN_REPORT',st:'done',by:'x',d0:0,log:[]}); }
function setMgr(G,gk){ const g=MM.FO_GRADES.find(x=>x[0]===gk), m=G.P.fo.mgr; m.sk=Math.round((g[1]+g[2]-1)/2); m.grade=g[0]; m.trait=null; m.style='quality'; m.temper='neutral'; m.persona='cautious'; m.age=40; m.base=Math.round(Math.sqrt(g[3]*g[4])/1e6)*1e6; m.pay=Math.round(m.base*MM.foAumMul(aum)/1e6)*1e6; }
for(const seed of seeds){
  const G=MM.newGame({seed,camp:'free',diff:'normal',monthly:0}); MM.flow(G.P,G.M,aum*1.25+2e9-G.P.cash); for(let i=0;i<5;i++) MM.advance(G);
  const ix0=G.M.idx.ALL.last, d0=G.M.day; let nav=()=>0, cost=()=>0, fees=()=>0, slip=()=>0, peak=0, mdd=0, low=0; const M=MODES[mode];
  if(mode==='index'){ const P=G.P, c0=P.cash, fee0=P.fees, a=G.M.assets.MKT; let q=Math.floor(aum/(a.last*1.002)); for(let i=0;i<200&&q>0;i++){ const w=MM.walk(G.M,'MKT','buy',q); if(w.avg*q*1.002<=aum) break; q=Math.floor(q*0.97); } const px0=a.last, r=MM.placeOrder(P,G.M,{sym:'MKT',side:'buy',type:'market',qty:q}); const spent=c0-P.cash, sl=Math.max(0,spent-(P.fees-fee0)-q*px0), left=aum-spent;
    nav=()=>(P.pos.MKT?P.pos.MKT.qty:0)*G.M.assets.MKT.last+left+(P.divRecv||0); fees=()=>P.fees-fee0; slip=()=>sl; cost=()=>P.fees-fee0;
    const dv0=(P.incomeLog||[]).length; let div=0; nav=()=>(P.pos.MKT?P.pos.MKT.qty:0)*G.M.assets.MKT.last+left+div; var hook=G=>{ for(const x of (G.P.incomeLog||[])) if(x.d===G.M.day&&x.sym==='MKT') div+=x.amt||0; };
  } else { lv4(G); MM.foOpen(G); const c=MM.foCands(G).find(c=>!c.refuse); MM.foHire(G,c.key,1e12); setMgr(G,M.g); MM.foMandate(G,{strat:M.strat}); MM.foFund(G,aum); const F=G.P.fo; nav=()=>MM.foNav(G); cost=()=>F.fees+F.sal; fees=()=>F.fees; slip=()=>F.slip||0; }
  const out={aum:aum/1e8,mode,seed}; const H=G=>{ if(hook) hook(G); const v=nav(); if(v>peak) peak=v; if(peak>0) mdd=Math.max(mdd,1-v/peak); if(G.P.cash<0) low++; };
  for(const y of [5,YRS]){ const n=252*(y===5?5:YRS-5); for(let i=0;i<n;i++){ step(G,1); H(G); if(mode==='swap'&&y===YRS&&i===0){ MM.foFire(G,'교체'); MM.foHire(G,MM.foCands(G).find(c=>!c.refuse).key,1e12); setMgr(G,M.to); } }
    const v=nav(), ix=G.M.idx.ALL.last/ix0-1; out['y'+y]={net:v/aum-1, gross:(v+cost())/aum-1, cost:cost(), fees:fees(), slip:slip(), mdd, ix, ann:Math.pow(Math.max(0.0001,v/aum),1/y)-1, ixAnn:Math.pow(1+ix,1/y)-1}; }
  out.cashNeg=low; out.sal=mode==='index'?0:G.P.fo.salT||0; out.audit=MM.audit(G.P,G.M).length+(G.P.fo&&MM.foAudit?MM.foAudit(G).length:0);
  console.log(JSON.stringify(out)); }
