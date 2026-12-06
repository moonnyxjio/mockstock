// INNER CIRCLE 8차 P5: 경호원 · 경호실장 · 경호시설 → 위협 엔진(MM.riskGuard). 보호가 사건 확률을 줄이지만 없애지 않음 · 해고 · 철거 · 매각 때 보호 해제 · 비용은 INNER CIRCLE 장부 · 위협 엔진이 꺼져 있으면 아무것도 안 함 · 저장 복원
// 번호: tic01~ (docs/PARALLEL_DEV.md §8)
const fs=require('fs'),vm=require('vm'),path=require('path');const ROOT=process.argv[2]||path.join(__dirname,'../../..');globalThis.window=globalThis;
const html=fs.readFileSync(ROOT+'/index.html','utf8');for(const f of [...html.matchAll(/<script src="js\/([^"]+)\.js"/g)].map(m=>m[1]).filter(f=>!/^ui-|icons|notices|share|daily|onboard/.test(f))) vm.runInThisContext(fs.readFileSync(ROOT+'/js/'+f+'.js','utf8'),{filename:f});
const MM=globalThis.MM; let fail=0; const ok=(c,m)=>{ if(!c){fail++;console.log('  FAIL',m);} };
const step=(G,n)=>{ for(let i=0;i<n;i++){ if(G.P.pend) MM.decide(G,G.P.pend.def); MM.advance(G);} };
const hz=(G,k)=>(MM.riskView(G).hazards.find(h=>h.k===k)||{p:0}).p;
function rich(seed){ const G=MM.newGame({seed,camp:'free',diff:'normal',monthly:0}); MM.flow(G.P,G.M,800e8-G.P.cash); step(G,5); if(!MM.riskOn(G)) MM.riskEnable(G,true); return G; }
const hire=(G,role)=>{ const c=MM.ofCandidates(G).filter(x=>x.role===role&&!G.P.office.staff.some(s=>s.key===x.key))[0]; return MM.ofHire(G,c.key); };
// [1] 경호원 · 경호실장 → 신변 · 직원 검증 보호, 사건 확률 감소(0은 아님)
{ const G=rich(7); ok(MM.riskOn(G),'위험 관리 켜짐'); const p0={imp:hz(G,'imperson'),tre:hz(G,'trespass'),ins:hz(G,'insider')};
  ok(hire(G,'guard').ok&&hire(G,'guard').ok&&hire(G,'gchief').ok,'경호원 2 · 경호실장 고용'); const g=G.P.risk.ext.guard; ok(g&&g.person>0.3&&g.staff>0,'보호 수준 '+JSON.stringify(g));
  const p1={imp:hz(G,'imperson'),tre:hz(G,'trespass'),ins:hz(G,'insider')}; ok((p0.tre===0||p1.tre<p0.tre)&&(p0.ins===0||p1.ins<p0.ins),`확률 감소 침입 ${p0.tre.toFixed(4)}→${p1.tre.toFixed(4)} · 내부자 ${p0.ins.toFixed(4)}→${p1.ins.toFixed(4)}`); ok(p0.tre===0||p1.tre>0,'0이 되지는 않음');
  const pay=G.P.office.staff.filter(s=>s.role==='guard'||s.role==='gchief').reduce((t,s)=>t+s.pay,0); ok(pay>0,'급여는 비서실 장부 '+(pay/1e8).toFixed(1)+'억/년');
  const gc=G.P.office.staff.find(s=>s.role==='gchief'); MM.ofFire(G,gc.id); ok(!G.P.risk.ext.guard.staff,'경호실장 해고 → 직원 검증 사라짐'); for(const s of G.P.office.staff.filter(s=>s.role==='guard')) MM.ofFire(G,s.id); ok(!G.P.risk.ext.guard,'모두 해고 → 보호 해제');
  ok(MM.ofAudit(G).length===0&&MM.audit(G.P,G.M).length===0,'감사'); }
// [2] 경호시설 → 시설 · 자산 보호, 상태 · 단계 반영, 철거 · 매각 때 해제
{ const G=rich(12); ok(MM.lxBuyHome(G,'mansion',true).ok,'저택'); const h=MM.facHomes(G)[0].p; ok(!MM.FAC_SOON.some(x=>/경호시설/.test(x[0])),'개발 예정에서 빠짐'); const r=MM.facBuild(G,h.id,'secfac'); ok(r.ok,'경호시설 착공 '+r.msg);
  ok(!G.P.risk.ext.facility,'공사 중에는 보호 없음'); step(G,66); const f=G.P.risk.ext.facility; ok(f&&f.fac>0.25&&f.asset>0.15,'완공 → 보호 '+JSON.stringify(f));
  const sl=MM.facState(G).slots.find(x=>x.k==='secfac'); sl.cond=50; MM.facSecSync(G); ok(G.P.risk.ext.facility.fac<f.fac,'상태가 나쁘면 보호 감소'); sl.cond=100;
  ok(MM.facUpgrade(G,sl.id).ok,'확장'); step(G,66); MM.facSecSync(G); ok(G.P.risk.ext.facility.fac>f.fac,'확장 → 보호 증가'); MM.facBuild(G,h.id,'secfac'); step(G,66); const one=G.P.risk.ext.facility.fac; ok(one<=0.85,'여러 개 지어도 겹치지 않음(가장 좋은 하나)');
  MM.lxSellHome(G,h.id); step(G,25); ok(!G.P.risk.ext.facility,'집 매각 → 보호 해제'); ok(MM.facAudit(G).length===0,'감사'); }
// [3] 위협 엔진 상태가 없는 게임(세제 · 위험 도입 전 저장): 경호원을 뽑아도 위협 상태를 만들지 않음
{ const G=MM.newGame({seed:21,camp:'free',diff:'normal',monthly:0}); MM.flow(G.P,G.M,300e8-G.P.cash); step(G,5); delete G.P.risk; ok(hire(G,'guard').ok,'고용'); step(G,30); ok(!G.P.risk,'위협 상태 안 만듦'); ok(MM.ofAudit(G).length===0,'감사'); }
// [4] 저장 복원
{ const G=rich(33); hire(G,'guard'); hire(G,'gchief'); const G2=MM.restore(MM.serialize(G)); ok(JSON.stringify(G2.P.risk.ext)===JSON.stringify(G.P.risk.ext),'복원 후 보호 같음'); step(G,63); step(G2,63); ok(JSON.stringify(G.P.risk)===JSON.stringify(G2.P.risk)&&JSON.stringify(G.P.office)===JSON.stringify(G2.P.office),'복원 후 63일 일치'); }
console.log(fail?`FAIL ${fail}`:'ALL PASS'); process.exit(fail?1:0);
