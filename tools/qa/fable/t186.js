// 8.5.8 창업 대출: 1,000만원으로 첫 가게를 열 수 있는가 · 거치와 상환 · 연체 · 가게를 닫아도 남는 빚 · 순자산 · 저장
const p=(process.argv[2]||require('path').join(__dirname,'../../../js'))+'/';globalThis.window=globalThis;['data','engine','ledger','analytics','game','drama','biz','world','talent','tech','deal','group','exit','life','estate','store','gov','academy','board','office-text','office'].forEach(f=>require(p+f+'.js'));
const MM=globalThis.MM, jo=v=>(Math.abs(v)>=1e8?(v/1e8).toFixed(2)+'억':Math.round(v/1e4)+'만'); let fail=0; const ok=(c,m)=>{ if(!c){fail++;console.log('  FAIL',m);} };
const aud=G=>MM.audit(G.P,G.M).concat(MM.sbAudit(G),MM.lxAudit(G)); const mon=(G,n=1)=>{ for(let i=0;i<n*21;i++){ if(G.P.pend) MM.decide(G,G.P.pend.def); MM.advance(G);} };
const loan=G=>(G.P.sb.loans||[])[0], W=G=>MM.wealth(G.P,G.M);
// [1] 시작 자금 1,000만 · 월 30만 그대로: 대출 없이는 못 열고 대출로는 연다
{ const G=MM.newGame({seed:7,camp:'free',diff:'normal'}); const c0=MM.availCash(G.P,G.M);
  const a=MM.sbFound(G,'truck','첫트럭','local'); ok(!a.ok&&/창업 대출/.test(a.msg),'대출 없이 거절 + 대출 안내'); const Q=MM.sbLoanQuote(G,'truck','local');
  const w0=W(G).total, r=MM.sbFound(G,'truck','첫트럭','local',true); ok(r.ok,'대출로 개점 '+r.msg); const l=loan(G);
  console.log('[1] 시작 현금',jo(c0),'· 골목 푸드트럭',jo(Q.cost),'= 대출',jo(l.amt),'+ 내 돈',jo(Q.self),'· 금리',Q.rate.toFixed(1)+'%','· 거치 이자/월',jo(Q.intM),'· 이후 원리금/월',jo(Q.payM));
  ok(Math.abs(l.amt-Q.cost*0.7)<2,'대출 = 개점비 70%'); ok(Math.abs(MM.availCash(G.P,G.M)-(c0-Q.self))<2,'현금은 내 돈만큼 줄어듦');
  const w1=W(G); ok(Math.abs(w1.sbDebt-l.amt)<2,'순자산에 대출 잔액이 빠짐'); console.log('    순자산',jo(w0),'→',jo(w1.total),'(가게 처분가',jo(w1.sb),'− 대출',jo(w1.sbDebt)+')');
  ok(aud(G).length===0,'개점 직후 감사');
  // [2] 60개월: 거치 6개월 이자만, 이후 원금 균등. 투자 계좌에 돈을 넣어 연체 없이
  MM.flow(G.P,G.M,5e7); const bal=[]; for(let m=1;m<=62;m++){ mon(G); const x=loan(G); if([1,12,13,14,36,59].includes(m)) bal.push(m+'개월 '+(x?jo(x.bal):'상환 끝')); if(m===12) ok(x&&Math.abs(x.bal-x.amt)<2,'거치 12개월 원금 그대로'); if(m===14) ok(x&&x.bal<x.amt-1,'거치 뒤 원금 감소'); }
  console.log('[2] 잔액',bal.join(' · ')); ok(!loan(G),'60개월에 다 갚음'); ok(!W(G).sbDebt,'다 갚은 뒤 순자산 차감 없음'); ok(aud(G).length===0,'상환 끝 감사'); }
// [3] 연체: 현금 0 → 이자가 잔액에 붙고 석 달째 가산금리, 감사 통과
{ const G=MM.newGame({seed:8,camp:'free',diff:'normal',monthly:0}); const r3=MM.sbFound(G,'kiosk','무인1','local',true); MM.sbShut(G,r3.id,1); const l=loan(G); const r0=MM.sbLoans(G)[0].rate;
  MM.flow(G.P,G.M,-(G.P.cash+1e9)); mon(G,9);   /* 현금을 크게 마이너스로 만들어 원리금을 못 내게 한다 (시험용) */ const x=MM.sbLoans(G)[0];
  console.log('[3] 가게를 닫고 낼 돈이 없는 채 9개월: 잔액',jo(l.amt),'→',jo(x.l.bal),'· 연체',x.l.late+'개월 · 금리',r0.toFixed(1),'→',x.rate.toFixed(1)+'%'); ok(x.l.late>=3&&x.rate>r0+2.5,'석 달 연체 가산금리'); ok(x.l.bal>l.amt,'못 낸 이자가 잔액에 붙음');
  MM.flow(G.P,G.M,1.2e9); mon(G,1); ok(MM.sbLoans(G)[0].l.late===0,'다시 내면 연체 풀림'); ok(aud(G).length===0,'연체 뒤 감사 '+aud(G).slice(0,2)); }
// [4] 가게를 닫아도 빚은 남고 계속 갚는다 · 미리 갚기
{ const G=MM.newGame({seed:9,camp:'free',diff:'normal',monthly:0}); MM.flow(G.P,G.M,2e7); const r=MM.sbFound(G,'deliv','배달1','std',true); mon(G,3); MM.sbShut(G,r.id,1); ok(!G.P.sb.brands.length,'마지막 점포 폐업'); ok(!!loan(G),'폐업 뒤에도 대출 남음');
  mon(G,2); const b=loan(G).bal; const p1=MM.sbLoanPay(G,loan(G).id,1e7); ok(p1.ok&&Math.abs(loan(G).bal-(b-1e7))<2,'일부 미리 갚기'); MM.flow(G.P,G.M,1e8); const p2=MM.sbLoanPay(G,loan(G).id); ok(p2.ok&&!loan(G),'전액 갚기 '+p2.msg); ok(aud(G).length===0,'폐업 · 상환 감사'); }
// [5] 한도: 잔액 합계 1억 · 개점비 70%
{ const G=MM.newGame({seed:10,camp:'free',diff:'normal',monthly:0}); MM.flow(G.P,G.M,3e8); MM.sbFound(G,'cafe','카페1','std',true); const a=loan(G).amt; ok(Math.abs(a-Math.min(1.5e8*0.7,1e8))<2,'카페 1.5억 → 대출 '+jo(a)+' (1억 한도)'); ok(MM.sbLoanRoom(G)<2,'한도 소진'); const r=MM.sbFound(G,'truck','트럭2','std',true); ok(r.ok&&G.P.sb.loans.length===1,'한도 없으면 대출 없이 연다'); }
// [6] 저장 · 복원 · 대출 없는 예전 저장
{ const G=MM.newGame({seed:11,camp:'free',diff:'normal'}); MM.sbFound(G,'truck','저장트럭','univ',true); mon(G,8); const H=MM.restore(MM.serialize(G)); ok(JSON.stringify(H.P.sb.loans)===JSON.stringify(G.P.sb.loans),'대출 저장·복원'); ok(Math.abs(W(H).total-W(G).total)<1,'복원 뒤 순자산 같음');
  mon(G,3); mon(H,3); ok(Math.abs(W(H).total-W(G).total)<1,'복원 뒤 3개월 진행도 같음'); const O=MM.newGame({seed:12,camp:'free',diff:'normal',monthly:0}); MM.flow(O.P,O.M,1e8); MM.sbFound(O,'cafe','옛카페','std'); delete O.P.sb.loans; const O2=MM.restore(MM.serialize(O)); ok(MM.sbLoans(O2).length===0&&!W(O2).sbDebt,'대출 없는 예전 저장'); mon(O2,2); ok(aud(O2).length===0,'예전 저장 감사'); }
// [7] 대출 첫 가게에서 시작해 3년: 현실적인 흐름 (월 30만 적립, 투자 안 함, 운영 「충실」)
{ for(const seed of [21,22,23]){ const G=MM.newGame({seed,camp:'free',diff:'normal'}); const r=MM.sbFound(G,'truck','트럭'+seed,'univ',true); MM.sbSet(G,r.id,{ops:2}); let late=0, min=Infinity; for(let m=0;m<36;m++){ mon(G); const x=loan(G); if(x&&x.late) late++; min=Math.min(min,MM.availCash(G.P,G.M)); }
  const b=G.P.sb.brands[0], x=loan(G); console.log(`[7] 시드 ${seed} 3년 뒤: 점포 ${b?b.own:0} · 12개월 손익 ${b?jo(b.hist.slice(-12).reduce((s,h)=>s+h.net,0)):'-'} · 대출 잔액 ${x?jo(x.bal):'0'} · 연체 달 ${late} · 가장 적던 현금 ${jo(min)} · 순자산 ${jo(W(G).total)}`); ok(aud(G).length===0,'3년 감사 '+seed); } }
console.log(fail?`FAIL ${fail}`:'ALL OK'); process.exit(fail?1:0);
