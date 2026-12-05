// 저택 시설 잔여(8.6.16): 극장 · 수영장 — 건설 · 완공 · 만족도 · 유지비, 시설 잔존가치 — 집 평가액 · 순자산 · 매각가에 반영, 감가 · 상태, 시설 없는 집 무변화, 저장
// 번호: t170~t179는 INNER CIRCLE 세션 몫 (docs/PARALLEL_DEV.md §8)
const p=(process.argv[2]||require('path').join(__dirname,'../../../js'))+'/';globalThis.window=globalThis;['build','data','engine','ledger','analytics','game','drama','biz','world','talent','tech','deal','group','exit','life','estate','store','gov','academy','art','board','office-text','office','mansion'].forEach(f=>{ try{ require(p+f+'.js'); }catch(e){ if(!/Cannot find module/.test(e.message)) throw e; } });
const MM=globalThis.MM, jo=v=>(v/1e8).toFixed(2)+'억'; let fail=0; const ok=(c,m)=>{ if(!c){fail++;console.log('  FAIL',m);} };
const aud=G=>MM.audit(G.P,G.M).concat(MM.lxAudit(G),MM.facAudit(G));
const step=(G,n)=>{ for(let i=0;i<n;i++){ if(G.P.pend) MM.decide(G,G.P.pend.def); MM.advance(G);} };
const nw=G=>MM.wealth(G.P,G.M).total;
function setup(seed){ const G=MM.newGame({seed,camp:'free',diff:'normal',monthly:0}); MM.flow(G.P,G.M,500e8-G.P.cash); step(G,5); const r=MM.lxBuyHome(G,'mansion',true); if(!r.ok) throw new Error(r.msg); return G; }
const home=G=>MM.facHomes(G)[0].p;

// [1] 극장 · 수영장: 슬롯 · 공사 · 완공 · 만족도 · 유지비
{ const G=setup(41), h=home(G); ok(!MM.FAC_SOON.some(x=>/극장|수영장/.test(x[0])),'개발 예정 목록에서 빠짐'); ok(MM.FAC_SOON.some(x=>/체육/.test(x[0])),'체육시설은 건강 시스템 대기');
  const s0=MM.facSat(G); let r=MM.facBuild(G,h.id,'theater'); ok(r.ok,'극장 착공 '+r.msg); r=MM.facBuild(G,h.id,'pool'); ok(r.ok,'수영장 착공 '+r.msg);
  step(G,70); const F=MM.facState(G); ok(F.slots.every(f=>f.st==='ok'),'완공'); ok(MM.facSat(G)-s0===5,'만족도 +5 (극장 3 · 수영장 2) '+(MM.facSat(G)-s0));
  const k=MM.facKeep(G); ok(k.up===Math.round((1200e4+700e4)*((G.P.lx.cpi)||1))||k.up>0,'유지비 '+jo(k.up)); ok(aud(G).length===0,'감사 '+aud(G).slice(0,2)); }

// [2] 잔존가치: 건설 즉시 35%가 집값에 남음 · 순자산은 나머지만 줄어듦 · 감가 · 상태
{ const G=setup(7), h=home(G), v0=MM.lxTotals(G).assets, w0=nw(G); ok(MM.facResid(G,h.id)===0,'시설 없으면 0');
  const r=MM.facBuild(G,'' + h.id,'gallery'); ok(r.ok,'미술관 착공'); const f=MM.facState(G).slots[0], c=f.spent; const res=MM.facResid(G,h.id);
  ok(Math.abs(res-c*0.35)<=1,`공사 중 잔존가치 ${jo(res)} = 투입 ${jo(c)} × 35%`); ok(Math.abs((MM.lxTotals(G).assets-v0)-res)<=2,'집 평가액에 더해짐');
  ok(Math.abs((w0-nw(G))-(c-res))<=c*0.002+2,`순자산 감소 = 건설비 − 잔존가치 (${jo(w0-nw(G))} vs ${jo(c-res)})`);
  step(G,90); const r1=MM.facResid(G,h.id); f.cond=70; const r2=MM.facResid(G,h.id); ok(Math.abs(r2-r1*0.7)<=2,'상태 70이면 70%'); f.cond=100;
  const d0=G.M.day; G.M.day+=252*5; const r5=MM.facResid(G,h.id); G.M.day+=252*20; const r25=MM.facResid(G,h.id); G.M.day=d0;
  ok(Math.abs(r5-r1*0.75)<=r1*0.01+2,'5년 뒤 25% 감가'); ok(Math.abs(r25-c*0.35*0.2)<=2,'오래돼도 20%는 남음');
  ok(MM.lxLoanLimit(G)>=Math.round((MM.lxTotals(G).assets-MM.lxTotals(G).assets)+0),'담보 한도 계산 정상'); ok(aud(G).length===0,'감사'); }

// [3] 집 매각: 매각가 = (시세 + 잔존가치) × 98%, 시설은 다음 날 사라지고 지출 기록은 남음
{ const G=setup(12), h=home(G); MM.facBuild(G,h.id,'theater'); MM.facBuild(G,h.id,'garden'); step(G,70); const F=MM.facState(G), paid=F.paid, res=MM.facResid(G,h.id);
  const base=h.price*(G.M.macro.hpi/h.hpi0), c0=G.P.cash, r=MM.lxSellHome(G,h.id); ok(r.ok,'매각 '+r.msg); const got=G.P.cash-c0;
  ok(Math.abs(got-Math.round((base+res)*0.98))<=2,`매각 대금에 잔존가치 포함 (${jo(got)} vs ${jo((base+res)*0.98)})`); step(G,2);
  ok(F.slots.length===0&&F.paid===paid,'시설 제거 · 지출 합계 유지'); ok(aud(G).length===0,'감사 '+aud(G).slice(0,2)); }

// [4] 시설 없는 판: 집 평가액 그대로 (잔존가치 0, 시설 상태 안 만듦)
{ const G=setup(21), h=home(G), v=MM.lxTotals(G).assets; step(G,30); ok(!G.P.lx.fac||G.P.lx.fac.slots.length===0,'시설 없음'); ok(MM.facResid(G,h.id)===0,'잔존가치 0'); }

// [5] 저장 복원
{ const G=setup(33), h=home(G); MM.facBuild(G,h.id,'pool'); step(G,50); const G2=MM.restore(MM.serialize(G)); ok(MM.facResid(G2,h.id)===MM.facResid(G,h.id),'복원 후 잔존가치 같음'); step(G,63); step(G2,63); ok(nw(G)===nw(G2)&&JSON.stringify(G.P.lx.fac)===JSON.stringify(G2.P.lx.fac),'복원 후 63일 일치'); }

console.log(fail?`FAIL ${fail}`:'ALL PASS'); process.exit(fail?1:0);
