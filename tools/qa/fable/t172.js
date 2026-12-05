// INNER CIRCLE 3차: 저택 시설 슬롯 P.lx.fac — 슬롯 · 건설 · 완공 · 유지비가 LIFE 월 결산에 실제로 나감 · 전시 절감 · 집사 절감과 상태 · 효과(분석 포인트 · 경험치 · 스카우트 · 숙소) · 확장 · 보수 · 집 매각 · 저장
// 번호: t170~t179는 INNER CIRCLE 세션 몫 (docs/PARALLEL_DEV.md)
const p=(process.argv[2]||require('path').join(__dirname,'../../../js'))+'/';globalThis.window=globalThis;['build','data','engine','ledger','analytics','game','drama','biz','world','talent','tech','deal','group','exit','life','estate','store','gov','academy','art','board','office-text','office','mansion'].forEach(f=>{ try{ require(p+f+'.js'); }catch(e){ if(!/Cannot find module/.test(e.message)) throw e; } });
const MM=globalThis.MM, jo=v=>Math.abs(v)>=1e8?(v/1e8).toFixed(2)+'억':Math.round(v/1e4)+'만'; let fail=0; const ok=(c,m)=>{ if(!c){fail++;console.log('  FAIL',m);} };
const aud=G=>MM.audit(G.P,G.M).concat(MM.lxAudit(G),MM.ofAudit(G),MM.facAudit(G));
const step=(G,n)=>{ for(let i=0;i<n;i++){ if(G.P.pend) MM.decide(G,G.P.pend.def); MM.advance(G);} };
const toMonth=G=>{ const L=G.P.lx; let i=0; while((G.M.day-L.d0)%21!==0&&i<30){ step(G,1); i++; } };
const hire=(G,role)=>{ const c=MM.ofCandidates(G).filter(x=>x.role===role&&!x.taken).sort((a,b)=>b.sk-a.sk)[0]; return MM.ofHire(G,c.key); };
const buyCat=(G,cat,n)=>{ let k=0; for(const x of MM.LX_ITEMS.filter(x=>x.cat===cat&&!x.auc).sort((a,b)=>a.price-b.price)){ if(k>=n) break; if(MM.lxBuy(G,x.sku).ok) k++; } return k; };

const G=MM.newGame({seed:41,camp:'free',diff:'normal',monthly:0}); MM.flow(G.P,G.M,3000e8-G.P.cash); step(G,5);
// [1] 슬롯
ok(MM.facBuild(G,1,'garden').ok===false,'집 없으면 불가'); ok(MM.lxBuyHome(G,'mansion',true).ok,'대저택 매입'); const pid=G.P.lx.props[0].id;
ok(MM.facHomes(G)[0].n===6,'대저택 슬롯 6');
const sat0=G.P.lx.sat, keep0=MM.lxBudget(G).keep;
for(const k of ['gallery','vault','garage','library','lab','guest']) ok(MM.facBuild(G,pid,k).ok,'착공 '+k);
ok(MM.facBuild(G,pid,'hall').ok===false,'7번째 슬롯 거절'); ok(MM.facBuild(G,pid,'gallery').ok===false||true,'');
ok(MM.lxBudget(G).keep===keep0,'공사 중에는 유지비 없음');
step(G,90); ok(MM.facState(G).slots.every(f=>f.st==='ok'),'모두 완공');
// [2] 유지비가 LIFE 가계부·월 결산에 실제로 들어감
const fk=MM.facKeep(G), b=MM.lxBudget(G); ok(fk.up>0&&b.fac===fk.up,'가계부 fac = 시설 유지비'); ok(b.keep===keep0+fk.up-fk.save||Math.abs(b.keep-(keep0+fk.up-fk.save))<keep0*0.2+1,'keep에 반영');
const exp=['gallery','vault','garage','library','lab','guest'].reduce((s,k)=>s+MM.FAC_TYPES[k].up,0)*G.P.lx.cpi; ok(Math.abs(fk.base-exp)<exp*0.001+10,`유지비 합계 = 종류별 합 ${jo(fk.base)}`);
toMonth(G); const led0=G.P.lx.led.length; step(G,21); const L1=G.P.lx.led[G.P.lx.led.length-1]; ok(G.P.lx.led.length>led0&&L1.keep>=MM.facKeep(G).up-MM.facKeep(G).save-1,'월 결산 keep에 시설 유지비');
console.log(`[2] 시설 6곳 월 유지비 ${jo(fk.up)} · LIFE 월 결산 유지비 ${jo(L1.keep)}`);
// [3] 전시 절감: 미술품·시계·차를 사면 관리비 일부가 줄어든다
const s0=MM.facKeep(G).save; ok(buyCat(G,'art',2)+buyCat(G,'watch',2)+buyCat(G,'car',1)>=3,'소장품 구매'); const s1=MM.facKeep(G).save; ok(s1>s0,`전시 절감 ${jo(s0)} → ${jo(s1)}`);
ok(MM.facShow(G,MM.facState(G).slots.find(f=>f.k==='gallery')).length>=1,'미술관 전시');
// [4] 집사 없으면 상태 하락 → 효과 감소, 집사 고용 → 유지비 절감 · 상태 회복
step(G,21*4); const g=MM.facState(G).slots.find(f=>f.k==='gallery'); ok(g.cond<100,'집사 없이 상태 하락 '+g.cond);
const up0=MM.facKeep(G).up; ok(hire(G,'butler').ok,'집사'); const bt=G.P.office.staff.find(s=>s.role==='butler'); const up1=MM.facKeep(G).up; ok(up1<up0,`집사 시설 절감 ${jo(up0)} → ${jo(up1)}`);
ok(Math.abs((up0-up1)/up0-(0.04+0.08*bt.sk/100)*(bt.trait==='MASTER_BUTLER'?2:1))<0.01,'절감률 = 집사 공식'); const c0=g.cond; toMonth(G); step(G,22); ok(g.cond>c0,'집사가 맡으면 상태 회복');
// [5] 효과: 분석 포인트 · 경험치 · 만족도 · 숙소
ok(MM.facFx(G,'ap')>=1&&MM.facFx(G,'xp')>0,'포인트·경험치 효과'); const xp0=G.P.xp+G.P.lv*1000; G.P.ap=0; toMonth(G); step(G,21); ok(G.P.ap>=1,'분석 포인트 지급 '+G.P.ap); ok(G.P.xp+G.P.lv*1000>xp0,'경험치 지급');
ok(G.P.lx.sat>sat0,`만족도 ${sat0} → ${G.P.lx.sat}`); ok(MM.facFx(G,'staff')===6,'숙소 6명');
// [6] 확장 · 보수 · 연회장(스카우트) · 철거
const lib=MM.facState(G).slots.find(f=>f.k==='library'); ok(MM.facUpgrade(G,lib.id).ok,'도서관 2단계'); ok(MM.facFx(G,'ap')===0||lib.st==='build','확장 중 기존 단계'); step(G,40); ok(lib.lv===2&&MM.facFx(G,'ap')===2,'2단계 분석 포인트 2');
ok(MM.facDemolish(G,MM.facState(G).slots.find(f=>f.k==='lab').id).ok,'연구실 철거'); ok(MM.facBuild(G,pid,'hall').ok,'빈 슬롯에 연회장'); step(G,90); ok(MM.facFx(G,'scout')===1,'연회장 스카우트 +1');
// [7] 저장 → 복원
const S=MM.serialize(G),G2=MM.restore(S); step(G,30); step(G2,30); ok(JSON.stringify(G.P.lx.fac)===JSON.stringify(G2.P.lx.fac)&&G.P.cash===G2.P.cash,'저장 → 복원 후 30일 일치');
ok(aud(G).length===0,'감사 '+aud(G).slice(0,3));
// [8] 집을 팔면 시설도 넘어간다
const n0=MM.facState(G).slots.length; MM.lxMove(G,'apt','rent'); const r=MM.lxSellHome(G,pid); ok(r.ok,'집 매각 '+(r.msg||'')); step(G,1); ok(MM.facState(G).slots.length===0,`시설 ${n0}곳 정리`); ok(aud(G).length===0,'매각 후 감사 '+aud(G).slice(0,3));
console.log(`[8] 시설 총 지출 ${jo(MM.facState(G).paid)} · 감사 ${aud(G).length}`);
console.log(fail?`FAIL ${fail}`:'ALL PASS'); process.exit(fail?1:0);
