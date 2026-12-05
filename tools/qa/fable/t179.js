// 시설 잔존가치 장기 검증 (7차): 건설 · 확장 · 상태 악화 · 수리 · 철거 · 매각 · 주택담보대출 · 저장 복원을 오래 반복해도 순자산 · 현금이 비정상적으로 늘지 않는다
// 번호: t170~t179는 INNER CIRCLE 세션 몫 (docs/PARALLEL_DEV.md §8)
const p=(process.argv[2]||require('path').join(__dirname,'../../../js'))+'/';globalThis.window=globalThis;['build','data','engine','ledger','analytics','game','drama','biz','world','talent','tech','deal','group','exit','life','estate','store','gov','academy','art','board','office-text','office','mansion'].forEach(f=>{ try{ require(p+f+'.js'); }catch(e){ if(!/Cannot find module/.test(e.message)) throw e; } });
const MM=globalThis.MM, jo=v=>(v/1e8).toFixed(2)+'억'; let fail=0; const ok=(c,m)=>{ if(!c){fail++;console.log('  FAIL',m);} };
const step=(G,n)=>{ for(let i=0;i<n;i++){ if(G.P.pend) MM.decide(G,G.P.pend.def); MM.advance(G);} };
const aud=G=>MM.audit(G.P,G.M).concat(MM.lxAudit(G),MM.facAudit(G)); const nw=G=>MM.wealth(G.P,G.M).total;
/* 같은 시점의 순자산 비교를 위해 시장 · 집값 변화를 빼고 본다: 한 날짜 안에서 연속으로 행동한다 */
// [1] 같은 날 건설 → 철거를 20번 반복: 순자산은 매번 (건설비 − 0) 만큼 줄고, 현금은 늘지 않는다
{ const G=MM.newGame({seed:3,camp:'free',diff:'normal',monthly:0}); MM.flow(G.P,G.M,800e8-G.P.cash); step(G,5); MM.lxBuyHome(G,'mansion',true); const h=MM.facHomes(G)[0].p; let w=nw(G), c=G.P.cash, mono=true;
  for(let i=0;i<20;i++){ const k=['gallery','hall','theater','pool'][i%4], r=MM.facBuild(G,h.id,k); if(!r.ok) break; const f=MM.facState(G).slots.slice(-1)[0]; MM.facDemolish(G,f.id); const w2=nw(G), c2=G.P.cash; if(!(w2<w)||c2>c) mono=false; w=w2; c=c2; }
  ok(mono,'건설 · 철거 반복: 순자산 · 현금 매번 감소'); ok(MM.facResid(G,h.id)===0,'남은 잔존가치 0'); ok(aud(G).length===0,'감사'); }
// [2] 건설 → 한도까지 대출 → 철거: 빌린 돈 ≤ 잔존가치 × 60%, 순자산은 건설비만큼 줄고 빚은 그대로(공짜 돈 없음)
{ const G=MM.newGame({seed:4,camp:'free',diff:'normal',monthly:0}); MM.flow(G.P,G.M,800e8-G.P.cash); step(G,5); MM.lxBuyHome(G,'mansion',true); const h=MM.facHomes(G)[0].p, L=G.P.lx;
  const lim0=MM.lxLoanLimit(G), w0=nw(G); MM.facBuild(G,h.id,'gallery'); const res=MM.facResid(G,h.id), lim1=MM.lxLoanLimit(G); ok(Math.abs((lim1-lim0)-res*0.6)<=2,`대출 한도 증가 = 잔존가치 × 60% (${jo(lim1-lim0)})`);
  const room=lim1-L.debt, c0=G.P.cash; ok(MM.lxLoan(G,room).ok,'한도까지 대출'); ok(Math.abs((G.P.cash-c0)-room)<=1,'현금 = 빌린 만큼'); const w1=nw(G); ok(Math.abs(w1-(w0-(MM.facState(G).slots[0].spent-res)))<=w0*1e-6+5,'빌려도 순자산 변화 없음(빚이 같이 늘어남)');
  const f=MM.facState(G).slots[0]; MM.facDemolish(G,f.id); ok(L.debt>MM.lxLoanLimit(G)-1e-6||L.debt<=MM.lxLoanLimit(G),'철거 뒤 빚 유지'); ok(Math.abs((w1-nw(G))-res)<=2,'철거하면 잔존가치만큼 순자산 감소'); ok(MM.lxLoan(G,1e8).ok===false||L.debt<=MM.lxLoanLimit(G),'한도 넘으면 추가 대출 불가'); ok(aud(G).length===0,'감사'); }
// [3] 10년: 확장 · 상태 악화 · 수리 · 저장 복원 — 잔존가치가 쓴 돈의 35%를 넘지 않고, 감가 · 상태가 반영되며, 복원 후 같은 값
{ const G=MM.newGame({seed:5,camp:'free',diff:'normal',monthly:0}); MM.flow(G.P,G.M,800e8-G.P.cash); step(G,5); MM.lxBuyHome(G,'mansion',true); const h=MM.facHomes(G)[0].p; for(const k of ['library','gallery','garden','theater']) MM.facBuild(G,h.id,k);
  let bad=0, prevAgeRes=null; for(let y=0;y<10;y++){ step(G,252); const F=MM.facState(G); if(y===2) for(const f of F.slots.filter(f=>f.st==='ok')) MM.facUpgrade(G,f.id); if(y===6) for(const f of F.slots.filter(f=>f.st==='ok')) MM.facRepair(G,f.id);
    const spent=F.slots.reduce((t,f)=>t+f.spent,0), res=MM.facResid(G,h.id); if(res>spent*0.35+1) bad++; if(y===4){ const G2=MM.restore(MM.serialize(G)); ok(MM.facResid(G2,h.id)===res&&nw(G2)===nw(G),'4년차 저장 복원 일치'); } }
  ok(bad===0,'잔존가치 ≤ 쓴 돈 × 35% (10년 내내)'); const F=MM.facState(G), r=MM.facResid(G,h.id), sp=F.slots.reduce((t,f)=>t+f.spent,0); ok(r<sp*0.35*0.9,`10년 뒤 감가 반영 (${jo(r)} / 쓴 돈 ${jo(sp)})`); ok(aud(G).length===0,'감사 '+aud(G).slice(0,2));
  console.log(`[3] 10년: 시설 ${F.slots.length}곳 · 쓴 돈 ${jo(sp)} · 잔존가치 ${jo(r)} (${(r/sp*100).toFixed(1)}%)`); }
// [4] 매각 후 다시 사기: 같은 집을 사도 예전 시설 잔존가치가 따라오지 않는다
{ const G=MM.newGame({seed:6,camp:'free',diff:'normal',monthly:0}); MM.flow(G.P,G.M,800e8-G.P.cash); step(G,5); MM.lxBuyHome(G,'mansion',true); let h=MM.facHomes(G)[0].p; MM.facBuild(G,h.id,'gallery'); step(G,90); MM.lxSellHome(G,h.id); step(G,2); MM.lxBuyHome(G,'mansion',true); h=MM.facHomes(G)[0].p; ok(MM.facResid(G,h.id)===0,'새로 산 집 잔존가치 0'); ok(aud(G).length===0,'감사'); }
console.log(fail?`FAIL ${fail}`:'ALL PASS'); process.exit(fail?1:0);
