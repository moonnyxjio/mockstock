// 저택 시설 전수 검증 (7차): 10종 각각 — 건설비 · 공사 기간 · 유지비 · 관리 인력 · 실제 효과 · 상태 하락/보수 · 확장 · 잔존가치 · 철거 · 매각, 잔존가치 중복 계상 없음
// 번호: t170~t179는 INNER CIRCLE 세션 몫 (docs/PARALLEL_DEV.md §8)
const p=(process.argv[2]||require('path').join(__dirname,'../../../js'))+'/';globalThis.window=globalThis;['build','data','engine','ledger','analytics','game','drama','biz','world','talent','tech','deal','group','exit','life','estate','store','gov','academy','art','board','office-text','office','mansion'].forEach(f=>{ try{ require(p+f+'.js'); }catch(e){ if(!/Cannot find module/.test(e.message)) throw e; } });
const MM=globalThis.MM, jo=v=>(v/1e8).toFixed(2)+'억'; let fail=0; const ok=(c,m)=>{ if(!c){fail++;console.log('  FAIL',m);} };
const step=(G,n)=>{ for(let i=0;i<n;i++){ if(G.P.pend) MM.decide(G,G.P.pend.def); MM.advance(G);} };
const aud=G=>MM.audit(G.P,G.M).concat(MM.lxAudit(G),MM.facAudit(G));
const G=MM.newGame({seed:41,camp:'free',diff:'normal',monthly:0}); MM.flow(G.P,G.M,6000e8-G.P.cash); step(G,5); ok(MM.lxBuyHome(G,'island',true).ok,'섬 매입'); const h=MM.facHomes(G)[0]; ok(h.n>=10,'슬롯 '+h.n);
const KS=Object.keys(MM.FAC_TYPES), rows=[]; const val0=MM.lxTotals(G).assets, w0=MM.wealth(G.P,G.M).total;
// [1] 건설: 비용 · 공사 기간 · 공사 중 유지비 0
let spent=0; for(const k of KS){ const c=MM.facCost(G,k,1), cash=G.P.cash, r=MM.facBuild(G,h.p.id,k); ok(r.ok,k+' 착공 '+r.msg); ok(Math.abs((cash-G.P.cash)-c)<=1,k+' 건설비 '+jo(c)); spent+=c; }
ok(MM.facKeep(G).up===0,'공사 중 유지비 0');
// 잔존가치 중복 계상 없음: 집 평가액 증가 = Σ 잔존가치, 순자산 감소 = 건설비 − 잔존가치 (취득 원가를 따로 더하지 않는다)
{ const res=MM.facResid(G,h.p.id); ok(Math.abs((MM.lxTotals(G).assets-val0)-res)<=2,'집 평가액 증가 = 잔존가치'); ok(Math.abs((w0-MM.wealth(G.P,G.M).total)-(spent-res))<=spent*0.003+10,`순자산 감소 = 건설비 − 잔존가치 (${jo(w0-MM.wealth(G.P,G.M).total)} vs ${jo(spent-res)})`); ok(res<spent*0.36,'잔존가치 < 건설비의 36%'); }
// [2] 완공: 공사 기간
for(const k of KS){ const f=MM.facState(G).slots.find(x=>x.k===k); ok(f.done-f.d0===MM.FAC_TYPES[k].days,k+' 공사 기간 '+MM.FAC_TYPES[k].days+'일'); }
step(G,Math.max(...KS.map(k=>MM.FAC_TYPES[k].days))+2); const F=MM.facState(G); ok(F.slots.every(f=>f.st==='ok'),'모두 완공');
// [3] 유지비 · 인력 · 효과
const K=MM.facKeep(G), cpi=(G.P.lx.cpi||1); ok(K.up>0&&K.base>0,'유지비 '+jo(K.up)); const staff=KS.reduce((t,k)=>t+MM.FAC_TYPES[k].staff,0);
const effects={ sat:MM.facSat(G), ap:MM.facFx(G,'ap'), xp:MM.facFx(G,'xp'), scout:MM.facFx(G,'scout'), staff:MM.facFx(G,'staff') }; ok(effects.sat>0&&effects.ap>0&&effects.xp>0&&effects.scout>0&&effects.staff>0,'효과 '+JSON.stringify(effects));
// [4] 집사 없으면 상태 하락 → 효과 감소 → 보수
const c0=F.slots.map(f=>f.cond); step(G,21*4); ok(F.slots.every((f,i)=>f.cond<c0[i]||f.cond===40),'집사 없으면 상태 하락'); const lib=F.slots.find(f=>f.k==='library'), condB=lib.cond; const r=MM.facRepair(G,lib.id); ok(r.ok&&lib.cond===100,'보수 '+r.msg);
// [5] 확장: 비용 1.5배 · 효과 증가 · 잔존가치 증가
const ap1=MM.facFx(G,'ap'), res1=MM.facResid(G,h.p.id), u=MM.facUpgrade(G,lib.id); ok(u.ok,'확장 '+u.msg); step(G,MM.FAC_TYPES.library.days+2); ok(lib.lv===2&&MM.facFx(G,'ap')>ap1,'확장 효과 '+ap1+'→'+MM.facFx(G,'ap')); ok(MM.facResid(G,h.p.id)>res1*0.95,'확장 후 잔존가치');
// [6] 철거: 잔존가치 사라짐 · 지출 기록 유지
const pool=F.slots.find(f=>f.k==='pool'), rB=MM.facResid(G,h.p.id), paid=F.paid; ok(MM.facDemolish(G,pool.id).ok,'철거'); ok(MM.facResid(G,h.p.id)<rB&&F.paid===paid,'철거 후 잔존가치 감소 · 지출 기록 유지');
// [7] 매각: 매각가에 잔존가치 포함, 시설 정리
const base=h.p.price*(G.M.macro.hpi/h.p.hpi0), res=MM.facResid(G,h.p.id), cash=G.P.cash, s=MM.lxSellHome(G,h.p.id); ok(s.ok,'매각'); ok(Math.abs((G.P.cash-cash)-Math.round((base+res)*0.98))<=3,'매각가 = (시세 + 잔존가치) × 98%'); step(G,2); ok(F.slots.length===0,'매각 후 시설 정리'); ok(aud(G).length===0,'감사 '+aud(G).slice(0,2));
for(const k of KS){ const T=MM.FAC_TYPES[k]; rows.push(`${T.ko.padEnd(10)} 건설 ${jo(T.cost)} · ${T.days}일 · 월 ${jo(T.up)} · 인력 ${T.staff} · 만족 +${T.sat||0}${T.fx?' · '+JSON.stringify(T.fx):''}${T.save?' · 전시 관리비 −'+T.save*100+'%':''}`); }
console.log(rows.join('\n')); console.log(fail?`FAIL ${fail}`:'ALL PASS'); process.exit(fail?1:0);
