// 8.5.7 소자본 업종: 푸드트럭 · 무인 매장 · 배달 전문점. 첫 사업으로 쓸 만한지(회수 기간), 시간이 지나도 장부가 맞는지, 예전 저장이 열리는지
const p=(process.argv[2]||require('path').join(__dirname,'../../../js'))+'/';globalThis.window=globalThis;['data','engine','ledger','analytics','game','drama','biz','world','talent','tech','deal','group','exit','life','estate','store','gov','academy','board','office-text','office'].forEach(f=>require(p+f+'.js'));
const MM=globalThis.MM, jo=v=>(Math.abs(v)>=1e8?(v/1e8).toFixed(2)+'억':Math.round(v/1e4)+'만'); let fail=0; const ok=(c,m)=>{ if(!c){fail++;console.log('  FAIL',m);} };
const aud=G=>MM.audit(G.P,G.M).concat(MM.sbAudit(G),MM.lxAudit(G)); const step=(G,n)=>{ for(let i=0;i<n;i++){ if(G.P.pend) MM.decide(G,G.P.pend.def); MM.advance(G);} };
const mk=(seed,cap)=>{ const G=MM.newGame({seed,camp:'free',diff:'normal',monthly:0}); if(cap) MM.flow(G.P,G.M,cap); return G; };
const SMALL=['truck','kiosk','deliv'], unit=(G,k,reg)=>MM.sbUnit(G,{k,own:1,fr:0,q:0.5,b:0.3,tr:1,ops:1,mkt:1,mgr:0,inc:0,reg:{[reg]:1}},false);
// [1] 개점비와 평범한 가게 한 곳의 월 손익 · 회수 기간
{ const G=mk(5,0); MM.sbState(G); console.log('[1 개점 첫 조건 · 평범한 가게]  업종 | 개점비(골목~도심) | 일반 상권 월 손익 | 회수(개월) | 가장 좋은 상권');
  for(const t of MM.SB_TYPES){ const R=MM.SB_REGIONS.map(r=>({r,u:unit(G,t.k,r.k)})), best=R.reduce((a,b)=>b.u.profit>a.u.profit?b:a), std=R[0].u.profit, pay=std>0?t.capex/std:Infinity; if(SMALL.includes(t.k)||['cafe','conv','online'].includes(t.k)) console.log('   '+t.ko+' | '+jo(t.capex*0.8)+'~'+jo(t.capex*1.4)+' | '+jo(std)+' | '+(isFinite(pay)?pay.toFixed(0):'적자')+' | '+best.r.ko+' '+jo(best.u.profit)); }
  for(const k of SMALL){ const t=MM.SB_TYPES.find(x=>x.k===k), u=unit(G,k,'std'); ok(t.capex>=2000e4&&t.capex<=5000e4,k+' 개점비 2~5천만'); ok(u.profit>0,k+' 평범하게 해도 흑자'); ok(t.capex/u.profit>12&&t.capex/u.profit<72,k+' 회수 1~6년 (공짜 돈이 아님)'); ok(u.profit<unit(G,'cafe','std').profit*2,k+' 한 곳 이익이 카페의 2배 미만'); }
  { const first=MM.SB_TYPES.findIndex(t=>!t.solo&&t.k!=='vend'); ok(MM.SB_TYPES.slice(first,first+3).every(t=>SMALL.includes(t.k)),'소자본 업종이 (8.6.8 극소자본 1인 업종 다음) 목록 앞'); } }
// [2] 5년 운영 · 여러 시드: 살아남는지, 장부 감사
{ console.log('[2 5년 운영 · 운영 수준 「충실」, 해마다 1곳 추가, 3곳부터 점장]'); const out={};
  for(const seed of [11,22,33,44]){ const G=mk(seed,3e8); for(const k of SMALL){ const r=MM.sbFound(G,k,k+seed,'std'); ok(r.ok,'개점 '+k); MM.sbSet(G,r.id,{ops:2}); }
    for(let m=0;m<60;m++){ step(G,21); if(m%12===11) for(const b of G.P.sb.brands){ MM.sbOpen(G,b.id,1,'univ'); if(b.own>=3) MM.sbSet(G,b.id,{mgr:1}); } }
    for(const b of G.P.sb.brands){ const k=b.k, n=b.hist.slice(-12).reduce((s,h)=>s+h.net,0); (out[k]=out[k]||[]).push(jo(n)+'/'+b.own+'곳'); }
    ok(aud(G).length===0,'5년 감사 seed '+seed+' '+aud(G).slice(0,2).join(' | ')); }
  for(const k in out) console.log('   '+k+' 마지막 12개월 손익/점포 수: '+out[k].join(' · ')); }
// [3] 시작 자금 1,000만 · 월 30만 적립: 투자 없이 첫 가게까지
{ const G=MM.newGame({seed:7,camp:'free',diff:'normal'}); const cap=MM.availCash(G.P,G.M), mon=G.P.monthly, need=Math.min(...MM.SB_TYPES.map(t=>t.capex))*0.8; console.log('[3 시작 자금]',jo(cap),'월',jo(mon),'· 가장 싼 가게(골목)',jo(need),'· 적립만으로',mon>0?Math.ceil((need-cap)/mon)+'개월':'불가'); }
// [4] 예전 저장: 새 업종 시장 정보가 없던 저장을 열어도 돌아간다
{ const G=mk(9,3e8); MM.sbFound(G,'cafe','옛카페','std'); step(G,42); for(const k of SMALL) delete G.P.sb.mk[k]; const H=MM.restore(MM.serialize(G)); ok(SMALL.every(k=>!H.P.sb.mk[k]),'예전 저장 흉내 (새 업종 시장 정보 없음)'); let e=null; try{ MM.sbView(H); step(H,42); const r=MM.sbFound(H,'truck','새트럭','coast'); ok(r.ok,'예전 저장에서 푸드트럭 개점'); step(H,42); }catch(x){ e=x; } ok(!e,'예전 저장 진행 '+(e&&e.message)); ok(aud(H).length===0,'예전 저장 감사'); ok(SMALL.every(k=>H.P.sb.mk[k]&&H.P.sb.mk[k].crowd>0),'새 업종 시장 정보 채움'); }
// [5] 푸드트럭에서 가맹 · 법인까지 갈 수 있는가 (사다리)
{ const G=mk(21,1.5e8); const id=MM.sbFound(G,'truck','달려라트럭','univ').id; MM.sbSet(G,id,{ops:2,mkt:2}); let fz=0, inc=0, m;
  for(m=0;m<96;m++){ step(G,21); const b=G.P.sb.brands.find(x=>x.id===id); if(!b) break; if(b.own<6&&MM.availCash(G.P,G.M)>4e7){ MM.sbOpen(G,id,1,['univ','coast','std','new'][b.own%4]); if(b.own>=3) MM.sbSet(G,id,{mgr:1}); } if(!b.fz&&!fz){ const r=MM.sbFranchise(G,id,1); if(r&&r.ok) fz=m; } if(!b.corp&&!inc&&MM.sbIncorpCheck(G,b).ok){ const r=MM.sbIncorp(G,id); if(r&&r.ok) inc=m; } }
  const b=G.P.sb.brands.find(x=>x.id===id); ok(b&&b.hist.slice(-12).reduce((s,h)=>s+h.net,0)>0,'관리한 푸드트럭 브랜드는 8년 뒤 흑자'); console.log('[5 푸드트럭 사다리 · 충실 운영 · 지역 광고 · 3곳부터 점장] 8년 뒤',b?`직영 ${b.own} · 가맹 ${b.fr} · 가맹 시작 ${fz||'-'}개월 · 법인 ${inc||'-'}개월 · 12개월 손익 ${jo(b.hist.slice(-12).reduce((s,h)=>s+h.net,0))}`:'폐업'); ok(aud(G).length===0,'사다리 감사'); }
console.log(fail?`FAIL ${fail}`:'ALL OK'); process.exit(fail?1:0);
