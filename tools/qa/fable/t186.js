// 8.5.8 창업 대출: 1,000만원으로 첫 가게를 열 수 있는가 · 거치와 상환 · 연체 · 가게를 닫아도 남는 빚 · 순자산 · 저장
const p=(process.argv[2]||require('path').join(__dirname,'../../../js'))+'/';globalThis.window=globalThis;['build','data','engine','ledger','analytics','savecodec','game','drama','biz','world','talent','tech','deal','group','exit','life','estate','store','gov','academy','board','office-text','office'].forEach(f=>require(p+f+'.js'));
const MM=globalThis.MM, jo=v=>(Math.abs(v)>=1e8?(v/1e8).toFixed(2)+'억':Math.round(v/1e4)+'만'); let fail=0; const ok=(c,m)=>{ if(!c){fail++;console.log('  FAIL',m);} };
const aud=G=>MM.audit(G.P,G.M).concat(MM.sbAudit(G),MM.lxAudit(G)); const mon=(G,n=1)=>{ for(let i=0;i<n*21;i++){ if(G.P.pend) MM.decide(G,G.P.pend.def); MM.advance(G);} };
const loan=G=>(G.P.sb.loans||[])[0], W=G=>MM.wealth(G.P,G.M), debtOf=G=>(G.P.sb.loans||[]).reduce((s,l)=>s+l.bal,0);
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

// [8] 대출로 연 가게가 법인 → 상장 → 경영권 매각까지 가도 대출은 개인 빚으로 남고, 회사 장부(c.debt)와 겹치지 않는다
{ const step=(G,n)=>{ for(let i=0;i<n;i++){ if(G.P.pend) MM.decide(G,G.P.pend.def); MM.advance(G);} };
  const G=MM.newGame({seed:31,camp:'free',diff:'normal',monthly:0}); MM.flow(G.P,G.M,6e7); const r=MM.sbFound(G,'cafe','대출카페','univ',true); ok(r.ok,'대출 카페'); const L=loan(G), amt=L.amt; let seen=0; MM.flow(G.P,G.M,300e8-G.P.cash); G.P.tier=MM.TIERS.length-1;
  const id=r.id, b=G.P.sb.brands[0]; MM.sbSet(G,id,{ops:3,mkt:2,mgr:1}); const R=['new','local','univ','std','new','local','cbd','univ','new','std','local','new'];
  const chk=tag=>{ const {P,M}=G, w=MM.wealth(P,M), sbMine=MM.sbView(G).reduce((s,x)=>s+x.value,0), coMine=(P.biz?P.biz.cos:[]).reduce((s,x)=>s+(x.owner==='me'&&!x.dead&&!MM.bizParent(G,x)?MM.bizMyValue(P,M,x):0),0), other=w.total-w.fin-sbMine-coMine, d=debtOf(G), c=(P.biz?P.biz.cos:[]).find(x=>x.kind==='store');
    if(d>0) seen++; ok(Math.abs(other+d)<2,`[8 ${tag}] 순자산 = 금융 + 점포 층 + 회사 층 − 대출 (그 밖 ${jo(other)}, 대출 ${jo(d)})`); ok(!c||!(c.debt>0)||c.debt!==d,`[8 ${tag}] 회사 차입에 개인 대출이 들어가지 않음`); ok(aud(G).length===0,`[8 ${tag}] 감사 `+aud(G).slice(0,2)); console.log(`[8 ${tag}] 대출 잔액 ${jo(d)} · 회사 차입 ${c?jo(c.debt):'-'} · 순자산 ${jo(w.total)}`); };
  for(let m=0;m<36;m++){ step(G,21); if(b.own<10&&m%3===0) MM.sbOpen(G,id,1,R[b.own]); } let fz=MM.sbFranchise(G,id,{}); for(let m=0;m<24&&!fz.ok;m++){ step(G,21); fz=MM.sbFranchise(G,id,{}); } for(let m=0;m<18;m++) step(G,21);
  let ic=MM.sbIncorpCheck(G,b); for(let m=0;m<36&&!ic.ok;m++){ step(G,21); ic=MM.sbIncorpCheck(G,b); } ok(MM.sbIncorp(G,id).ok,'[8] 법인 전환'); chk('법인 전환');
  ok(MM.sbStake(G,id,0.2).ok,'[8] 지분 20% 매각(투자 유치)'); chk('지분 매각');
  let ck=MM.sbIpoCheck(G,b); for(let m=0;m<60&&!ck.ok;m++){ step(G,21); if(b.own<14&&m%2===0) MM.sbOpen(G,id,2,R[b.own%R.length]); ck=MM.sbIpoCheck(G,b); } ok(ck.ok,'[8] 상장 요건');
  ok(MM.sbIpoStart(G,id,{tick:'LOAN',cap:2e8,newPct:0.2,oldPct:0.1}).ok,'[8] 상장 준비'); chk('회사 장부로 옮김'); const c=G.P.biz.cos.find(x=>x.kind==='store'); for(let m=0;m<4&&!c.ipo.st.includes('book');m++) step(G,21);
  let ip=MM.bizIpoPrice(G,c.id,1.0); for(let i=0;i<8&&ip.ok&&ip.fail;i++){ step(G,21); ip=MM.bizIpoPrice(G,c.id,0.9); } ok(c.listed,'[8] 상장 '+(ip.msg||'')); chk('상장');
  for(let m=0;m<7;m++) step(G,21); const B=MM.exBids(G,c.id), i=B.no?-1:B.bids.findIndex(x=>!x.no); if(i>=0){ const s=MM.exSell(G,c.id,i); ok(s.ok&&c.owner!=='me','[8] 경영권 매각 '+s.msg); chk('경영권 매각'); } else console.log('   [8] 인수 후보 없음:',B.no);
  ok(loan(G)===L||(L.bal===0&&Math.abs(L.pri-amt)<2),`[8] 법인 · 지분 매각 · 상장 · 경영권 매각 내내 같은 개인 대출이 일정대로 상환됨 (원금 ${jo(L.pri)}/${jo(amt)}, ${L.m}개월)`); }

// [9] 개점 계획 세 갈래(MM.sbPlan, 8.6.8 BAL-3)가 실제와 얼마나 맞나 — 시드 6개, 기본 설정 운영
{ const step=(G,n)=>{ for(let i=0;i<n;i++){ if(G.P.pend) MM.decide(G,G.P.pend.def); MM.advance(G);} }; let inR=0, tot=0;
  for(const [k,reg] of [['truck','local'],['kiosk','local'],['truck','coast'],['deliv','new'],['cafe','univ']]){ let est=null; const act=[], mo=[];
    for(const seed of [41,42,43,44,45,46]){ const G=MM.newGame({seed,camp:'free',diff:'normal',monthly:0}); MM.flow(G.P,G.M,3e8); const P=MM.sbPlan(G,k,reg,0); if(!est) est=P; const r=MM.sbFound(G,k,'계획'+seed,reg);
      step(G,12*21); const b=G.P.sb.brands[0]; act.push(-b.hist.slice(0,12).reduce((s,h)=>s+Math.min(0,h.net),0)); step(G,24*21); mo.push(b.hist.slice(-12).reduce((s,h)=>s+h.net,0)/12); }
    const a=act.reduce((s,x)=>s+x,0)/act.length, m=mo.reduce((s,x)=>s+x,0)/mo.length, C=est.sc.cons, B=est.sc.base, O=est.sc.opt;
    console.log(`[9] ${k}@${reg} 첫해 적자: 보수 ${jo(C.ramp)} · 기준 ${jo(B.ramp)} · 낙관 ${jo(O.ramp)} | 실제 평균 ${jo(a)} (${a? ((B.ramp-a)/a*100).toFixed(0):0}%) || 3년차 월 순이익: 보수 ${jo(C.monthly)} · 기준 ${jo(B.monthly)} · 낙관 ${jo(O.monthly)} | 실제 ${jo(m)}`);
    tot+=2; if(a<=C.ramp*1.1+50e4&&a>=O.ramp*0.9-50e4) inR++; if(m>=C.monthly-30e4&&m<=O.monthly+30e4) inR++;
    ok(C.ramp>=B.ramp&&B.ramp>=O.ramp&&C.monthly<=B.monthly&&B.monthly<=O.monthly,`[9] ${k}@${reg} 보수 ≤ 기준 ≤ 낙관 순서`); }
  console.log(`[9] 실제가 보수~낙관 범위 안: ${inR}/${tot}`); ok(inR>=tot-2,'[9] 실제 결과가 대부분 세 갈래 범위 안'); }
console.log(fail?`FAIL ${fail}`:'ALL OK'); process.exit(fail?1:0);
