// INNER CIRCLE 8차 · QA-13 · QA-14: 연봉 직접 조정에 대한 실제 반응(당사자 행동 · 다른 직원 · 비서실장 경고 · 형평성 요구 · 삭감) · 성향별 차이 · 메신저 연락 · 비서실 등급 보상 · 진행도 · 저장 복원
// 번호: tic01~ (t170~t179 소진, docs/PARALLEL_DEV.md §8). 엔진은 index.html 순서대로(대화 엔진 · 임시 팩 포함)
const fs=require('fs'),vm=require('vm'),path=require('path');const ROOT=process.argv[2]||path.join(__dirname,'../../..');globalThis.window=globalThis;
const html=fs.readFileSync(ROOT+'/index.html','utf8');for(const f of [...html.matchAll(/<script src="js\/([^"]+)\.js"/g)].map(m=>m[1]).filter(f=>!/^ui-|icons|notices|share|daily|onboard/.test(f))) vm.runInThisContext(fs.readFileSync(ROOT+'/js/'+f+'.js','utf8'),{filename:f});
const MM=globalThis.MM; let fail=0; const ok=(c,m)=>{ if(!c){fail++;console.log('  FAIL',m);} };
const step=(G,n)=>{ for(let i=0;i<n;i++){ if(G.P.pend) MM.decide(G,G.P.pend.def); MM.advance(G);} };
function office(seed,roles){ const G=MM.newGame({seed,camp:'free',diff:'normal',monthly:0}); MM.flow(G.P,G.M,300e8-G.P.cash); step(G,5); for(const r of roles){ const c=MM.ofCandidates(G).filter(x=>x.role===r&&!G.P.office.staff.some(s=>s.name===x.name))[0]; ok(MM.ofHire(G,c.key).ok,'고용 '+r); } return G; }
const S=(G,role)=>G.P.office.staff.find(s=>s.role===role);
// [1] 연봉 ×10 → 60거래일 안에 당사자 행동 변화(엔진 값) · 다른 직원 반응 · 비서실장 경고 · 메신저
{ const G=office(7,['chief','sec','wm','buyer']); const s=S(G,'sec'), w=S(G,'wm'), b=S(G,'buyer'), ch=S(G,'chief'); const mkt=MM.ofMarketPay(G,s), sat0={w:w.sat,b:b.sat};
  const r=MM.ofSetPay(G,s.id,s.pay*10); ok(r.ok,'×10 '+r.msg); ok(s.eff&&['zeal','doubt','slack'].includes(s.eff.k),'당사자 반응 '+(s.eff&&s.eff.k)); ok(w.sat<sat0.w||b.sat<sat0.b,'다른 직원 만족도 하락'); ok(G.P.office.staff.some(o=>o.ask),'형평성 인상 요구'); ok(s.pay/mkt>=5?MM.icEvents(G).some(e=>e.kind==='of.pay.warn'):true,'비서실장 경고(시장 5배 이상)');
  /* 실제 결과: 열의/해이는 명령 기간, 의심은 신뢰 */ const before={days:null}; const k='FIN_REPORT'; if(MM.ofCanRun(G,k).ok){ const o=MM.ofOrder(G,k,{by:s.id}); ok(o.ok,'명령 '+o.msg); const c=G.P.office.cmds.slice(-1)[0]; console.log(`[1] ${s.name} 반응 ${s.eff.k} · 명령 기간 ${c.due-c.d0}일`); }
  step(G,60); ok(MM.cxState(G.P).hist.concat(MM.cxOpenList(G)).some(c=>/TMP-OF-PAY/.test(c.id)),'메신저로 반응 연락'); ok(MM.icEvents(G).filter(e=>/^of\.pay/.test(e.kind)).length>=2,'사건 기록'); }
// [2] 같은 인상, 성향이 다른 두 직원 → 결과가 다르다 (명령 기간 비교)
{ const G=office(12,['sec','wm']); const a=S(G,'sec'), b=S(G,'wm'); a.tone=1; b.tone=2; a.trait=null; b.trait=null; MM.ofSetPay(G,a.id,a.pay*10); MM.ofSetPay(G,b.id,b.pay*10); ok(a.eff.k==='zeal'&&b.eff.k==='slack','정서형 열의 · 실리형 해이 '+a.eff.k+'/'+b.eff.k);
  const c0=G.P.office.staff.find(x=>x.role==='wm'); const sk=b.sk; b.sk=a.sk; const o1=MM.ofOrder(G,'FIN_REPORT',{by:a.id}), o2=MM.ofOrder(G,'FIN_REPORT',{by:b.id}); const cs=G.P.office.cmds.slice(-2); if(o1.ok&&o2.ok) ok((cs[0].due-cs[0].d0)<(cs[1].due-cs[1].d0),`같은 능력에서 열의 ${cs[0].due-cs[0].d0}일 < 해이 ${cs[1].due-cs[1].d0}일`); b.sk=sk;
  const c=MM.ofSetPay(G,b.id,1e6); ok(c.ok&&!b.eff&&b.sat<60,'삭감 → 효과 사라지고 만족도 하락 '+Math.round(b.sat)); }
// [3] 형평성 요구: 기한 안에 올리면 해소, 안 올리면 만족도 · 신뢰 하락
{ const G=office(21,['sec','wm','buyer','estate']); const s=S(G,'sec'); s.tone=1; MM.ofSetPay(G,s.id,s.pay*8); const askers=G.P.office.staff.filter(o=>o.ask); ok(askers.length>=1,'요구한 직원 '+askers.length); if(askers.length){ const x=askers[0]; const y=askers[1]; MM.ofSetPay(G,x.id,x.ask.pay); ok(!x.ask,'요구액 지급 → 해소'); if(y){ const sat=y.sat, tr=y.trust; step(G,63); ok(!y.ask&&(y.sat<sat||y.leave)&&y.trust<tr,'무시 → 만족도 · 신뢰 하락'); } } }
// [4] 비서실 등급 보상(QA-14): LV2 동시 명령 +1 · LV3 후보 3명 · 명령 기간 · 진행도
{ const G=office(33,['sec']); const s=S(G,'sec'), cap1=MM.ofView(G).cap(s); const p1=MM.ofProgress(G); ok(p1.lv===1&&p1.next&&p1.conds.length,'LV1 진행도 · 다음 보상 '+p1.next);
  const c=MM.ofCandidates(G).filter(x=>x.role==='wm')[0]; MM.ofHire(G,c.key); ok(MM.ofLevel(G).lv===2&&MM.ofView(G).cap(s)===cap1+1,'LV2: 동시 명령 +1 ('+cap1+'→'+MM.ofView(G).cap(s)+')');
  for(const r of ['chief','buyer']){ const k=MM.ofCandidates(G).filter(x=>x.role===r)[0]; MM.ofHire(G,k.key); } ok(MM.ofLevel(G).lv===3,'LV3'); G.P.office.cand=null; const per=MM.ofCandidates(G).filter(x=>x.role==='scout').length; ok(per===3,'LV3: 역할별 후보 3명 '+per);
  const p3=MM.ofProgress(G); ok(p3.conds.some(x=>x.k==='완료 명령'&&x.need===20),'LV4 조건 진행도'); ok(p3.now.length===3,'받는 보상 3개'); }
// [5] 저장 복원: 반응 효과 · 요구 유지
{ const G=office(41,['sec','wm','buyer']); const s=S(G,'sec'); MM.ofSetPay(G,s.id,s.pay*10); const G2=MM.restore(MM.serialize(G)); ok(JSON.stringify(G2.P.office.staff)===JSON.stringify(G.P.office.staff),'복원 후 직원 상태 같음'); step(G,40); step(G2,40); ok(JSON.stringify(G.P.office)===JSON.stringify(G2.P.office),'복원 후 40일 일치'); ok(MM.ofAudit(G).length===0&&MM.audit(G.P,G.M).length===0,'감사'); }
console.log(fail?`FAIL ${fail}`:'ALL PASS'); process.exit(fail?1:0);
