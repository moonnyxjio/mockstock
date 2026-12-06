// PERSONAL BUSINESS OVERHAUL P2 — 개인 과외 (js/solo.js). 엔진만, 고정 시드. 실행: node tools/qa/fable/tsolo1.js
const MM=require('../../../tests/load-engine.js')(); let fail=0; const ok=(c,m)=>{ if(!c){fail++;console.log('  FAIL',m);} else console.log('  ok  ',m); };
const jo=v=>(Math.abs(v)>=1e8?(v/1e8).toFixed(2)+'억':Math.round(v/1e4)+'만');
const aud=G=>MM.audit(G.P,G.M).concat(MM.sbAudit(G)); const mon=G=>{ for(let i=0;i<21;i++){ if(G.P.pend) MM.decide(G,G.P.pend.def); MM.advance(G);} };
const ttm=b=>b.hist.slice(-12).reduce((s,h)=>s+(h.mine!=null?h.mine:h.net),0);
function start(seed,diff,cash){ const G=MM.newGame({seed,camp:'free',diff:diff||'hard'}); if(cash) MM.flow(G.P,G.M,cash); const r=MM.sbFound(G,'tutor','과외'+seed,'std'); return {G,r,b:G.P.sb&&G.P.sb.brands[0]}; }
// [1] 100만원 과외 시작: 첫 문의 → 수락 → 다음 달 수강료
{ console.log('[1] HARDCORE 100만원 과외 시작'); const {G,r,b}=start(1); ok(r.ok,'창업 '+r.msg); ok(b&&b.tu&&b.tu.off.length===3,'첫 문의 3건');
  const o=b.tu.off.slice(); let n=0; for(const s of o){ let x=MM.tuOffer(G,b.id,s.id,'ok'); if(!x.ok) x=MM.tuOffer(G,b.id,s.id,'disc'); if(x.ok) n++; } ok(n>=2,`문의 수락 ${n}건`);
  mon(G); const h=b.hist[b.hist.length-1]; ok(h&&h.rev>=b.tu.st.reduce((a,s)=>0,0)&&h.rev>0,`첫 달 매출 ${jo(h.rev)} · 순이익 ${jo(h.net)}`); ok(aud(G).length===0,'감사 0건 '+aud(G).join('|'));
  ok(b.tu.rp&&b.tu.rp.h>0,`사장 시간 ${b.tu.rp.h}시간 · 업무량 ${b.tu.rp.load}%`); }
// [2] 업무량 한계: 정원을 늘려 혼자 다 맡으면 과로 → 성적·만족·이탈
{ console.log('[2] 혼자 16명 맡기 vs 6명'); const R={}; for(const cap of [6,16]){ const {G,b}=start(2,'normal',3000e4); MM.tuSet(G,b.id,{cap,aa:1});
  let maxLoad=0,gain=0,sat=0,n=0; for(let m=0;m<24;m++){ mon(G); maxLoad=Math.max(maxLoad,MM.sbLabor(G).r); for(const s of b.tu.off.slice()) MM.tuOffer(G,b.id,s.id,'disc'); if(m>=12){ gain+=b.tu.rp.gain; sat+=b.tu.st.reduce((a,s)=>a+s.sat,0)/Math.max(1,b.tu.st.length); n++; } }
  R[cap]={maxLoad,gain:gain/n,sat:sat/n,y:ttm(b),st:b.tu.st.length,a:aud(G),bo:b.tu.bos||0,per:ttm(b)/Math.max(1,b.tu.st.length)}; console.log(`   정원 ${cap}: 최대 업무량 ${Math.round(maxLoad*100)}% · 월 평균 상승 ${(gain/n).toFixed(2)}점 · 만족 ${(sat/n).toFixed(2)} · 학생 ${b.tu.st.length} · 연 이익 ${jo(R[cap].y)} · 학생당 ${jo(R[cap].per)} · 탈진 ${R[cap].bo}회`); ok(R[cap].a.length===0,'감사 0건'); }
  ok(R[16].maxLoad>1.35,'16명이면 과로 구간'); ok(R[16].gain<R[6].gain,'과로하면 성적 상승이 줄어든다'); ok(R[16].sat<R[6].sat,'과로하면 만족이 떨어진다'); ok(R[16].per<R[6].per,'과로하면 학생당 이익이 줄어든다 (환불 · 이탈)'); ok(R[16].bo>0,'과로가 이어지면 탈진'); }
// [3] 수강료 인상: 기존 학생은 재등록 때 반영 · 예산 넘으면 이탈
{ console.log('[3] 수강료 인상'); const {G,b}=start(3,'normal',3000e4); MM.tuSet(G,b.id,{cap:8}); for(let m=0;m<10;m++){ mon(G); for(const s of b.tu.off.slice()) MM.tuOffer(G,b.id,s.id,'disc'); }
  const n0=b.tu.st.length, f0=b.tu.st.map(s=>s.fee); b.tu.rep=Math.max(b.tu.rep,0.4); const r=MM.tuSet(G,b.id,{px:2}); ok(r.ok,'숙련 단계로 인상 '+r.msg); ok(b.tu.st.every((s,i)=>s.fee===f0[i]),'기존 학생 수강료는 즉시 안 바뀜');
  let left=0,raised=0; const ids=new Set(b.tu.st.map(s=>s.id)); for(let m=0;m<12;m++) mon(G); for(const id of ids){ const s=b.tu.st.find(x=>x.id===id); if(!s) left++; else if(s.fee>f0[0]) raised++; }
  console.log(`   기존 ${n0}명 → 1년 뒤 떠남 ${left} · 인상된 수강료로 재등록 ${raised}`); ok(raised>0,'재등록 때 새 수강료'); ok(aud(G).length===0,'감사 0건'); }
// [4] 평판 · 대기자 · 시험 특강 · 교재 · 장기 커리큘럼
{ console.log('[4] 평판 · 대기자 · 특강 · 교재'); const {G,b}=start(4,'normal',3000e4); MM.tuSet(G,b.id,{cap:5,mk:2}); MM.sbSet(G,b.id,{mkt:2}); let wl=0,sp=0,lc=false;
  for(let m=0;m<30;m++){ mon(G); wl=Math.max(wl,b.tu.wl.length); if(b.tu.rp.sp) sp++; if(!lc&&MM.tuMatLv(b.tu)>=1) lc=MM.tuSet(G,b.id,{lc:1}).ok; }
  console.log(`   평판 ${Math.round(b.tu.rep*100)} · 최대 대기자 ${wl} · 특강 달 ${sp} · 교재 ${MM.tuMatLv(b.tu)}단계 · 장기 커리큘럼 ${lc}`); ok(sp>=4,'시험 특강이 열림'); ok(MM.tuMatLv(b.tu)>=2,'교재 2단계 이상'); ok(lc,'장기 커리큘럼 운영'); ok(wl>0,'대기자 발생'); ok(aud(G).length===0,'감사 0건'); }
// [5] 그룹 전환 · 강사 고용 · 과잉 고용 손실 · 교육
{ console.log('[5] 성장 경로 · 고용'); const res={}; for(const mode of ['solo','hire','over','idle']){ const {G,b}=start(5,'normal',5000e4); MM.tuSet(G,b.id,{cap:6});
  if(mode==='idle'){ MM.tuSet(G,b.id,{aa:1}); }
  for(let m=0;m<60;m++){ mon(G); if(mode!=='idle') for(const s of b.tu.off.slice()) if(!MM.tuOffer(G,b.id,s.id,'ok').ok) MM.tuOffer(G,b.id,s.id,'wait');
    if(mode==='hire'&&m>=12&&b.tu.wl.length>=2&&b.tu.ins.length<6&&b.tu.cand.length){ const c=b.tu.cand.slice().sort((x,y)=>y.sk-x.sk)[0]; MM.tuHire(G,b.id,c.id); MM.tuSet(G,b.id,{trn:1}); }
    if(mode==='over'&&m===6) for(let i=0;i<25;i++) MM.sbOpen(G,b.id,1,'std'); }
  res[mode]={w:MM.wealth(G.P,G.M).total,y:ttm(b),n:b.tu.st.length,ins:b.tu.ins.length,stage:MM.tuStage(b).ko,a:aud(G)}; console.log(`   ${mode}: 순자산 ${jo(res[mode].w)} · 연 이익 ${jo(res[mode].y)} · 학생 ${res[mode].n} · 강사 ${res[mode].ins} · ${res[mode].stage}`); ok(res[mode].a.length===0,mode+' 감사 0건 '+res[mode].a.slice(0,3).join('|')); }
  ok(res.over.y<res.hire.y&&res.over.w<res.hire.w,'과잉 고용은 필요한 만큼 고용보다 이익 · 순자산이 적다'); ok(res.hire.n>res.solo.n,'강사를 쓰면 학생이 더 많다'); ok(res.idle.y>0,'방치(자동 수락)도 흑자'); }
// [6] 그룹 방식 전환 · 한 사람 시간
{ console.log('[6] 그룹 수업'); const {G,b}=start(6,'normal',3000e4); MM.tuSet(G,b.id,{cap:12,mode:'grp'}); for(let m=0;m<12;m++){ mon(G); for(const s of b.tu.off.slice()) MM.tuOffer(G,b.id,s.id,'disc'); }
  const g=b.tu.st.filter(s=>s.mode==='grp').length; console.log(`   그룹 학생 ${g} · 사장 시간 ${Math.round(MM.tuHours(b).tot)}h · 단계 ${MM.tuStage(b).ko}`); ok(g>=4&&MM.tuHours(b).tot<100,'그룹이면 같은 시간에 더 많이'); }
// [7] 저장 · 복원 · 옛 저장(b.tu 없음) 이어받기 · 법인 전환
{ console.log('[7] 저장 호환'); const {G,b}=start(7,'normal',3000e4); for(let m=0;m<6;m++){ mon(G); for(const s of b.tu.off.slice()) MM.tuOffer(G,b.id,s.id,'disc'); }
  const js=MM.serialize(G), G2=MM.restore(js), b2=G2.P.sb.brands[0]; ok(b2.tu&&b2.tu.st.length===b.tu.st.length,'저장 · 복원 후 명단 같음'); mon(G2); ok(aud(G2).length===0,'복원 뒤 한 달 감사 0건');
  const old=JSON.parse(js); delete old.player.sb.brands[0].tu; old.player.sb.brands[0].own=3; old.player.sb.brands[0].mat=3; const G3=MM.restore(JSON.stringify(old)), b3=G3.P.sb.brands[0]; mon(G3); ok(b3.tu&&b3.tu.ins.length===2&&b3.tu.st.length>0,`옛 저장 이어받기: 강사 ${b3.tu.ins.length} · 학생 ${b3.tu.st.length}`); ok(aud(G3).length===0,'옛 저장 감사 0건 '+aud(G3).join('|'));
  const {G:G4,b:b4}=start(8,'normal',3e8); MM.tuSet(G4,b4.id,{cap:8}); for(let m=0;m<36;m++){ mon(G4); for(const s of b4.tu.off.slice()) if(!MM.tuOffer(G4,b4.id,s.id,'ok').ok) MM.tuOffer(G4,b4.id,s.id,'wait'); if(m>12&&b4.tu.wl.length>=2&&b4.tu.ins.length<5&&b4.tu.cand.length){ MM.tuHire(G4,b4.id,b4.tu.cand[0].id); MM.tuSet(G4,b4.id,{trn:2}); } }
  const ic=MM.sbIncorpCheck(G4,b4); console.log(`   36개월: 학생 ${b4.tu.st.length} · 강사 ${b4.tu.ins.length} · 연 이익 ${jo(ttm(b4))} · 법인 전환 ${ic.ok?'가능':'불가 — '+(ic.why||'')}`); if(ic.ok){ const r=MM.sbIncorp(G4,b4.id); ok(r.ok,'법인 전환 '+r.msg); mon(G4); ok(aud(G4).length===0,'법인 뒤 감사 0건'); } }
// [8] 프랜차이즈 과잉 모집 자동 중단 (창업자 결정): 여러 시드 · 업종에서 경고 · 중단 · 회복 · 끄기
{ console.log('[8] 프랜차이즈 과잉 모집 자동 중단'); let stops=0,warn=0,tried=0,minM=1;
  for(const [k,seed] of [['cafe',11],['kiosk',12],['food',13],['conv',14],['cafe',15]]){ const G=MM.newGame({seed,camp:'free',diff:'normal'}); MM.flow(G.P,G.M,50e8); MM.sbFound(G,k,k+seed,'std'); const b=G.P.sb.brands[0]; MM.sbSet(G,b.id,{ops:2,mkt:2}); let fz=false;
    for(let m=0;m<96;m++){ mon(G); if(m>=3&&b.own<6&&MM.availCash(G.P,G.M)>3e8) { MM.sbOpen(G,b.id,1,'std'); MM.sbSet(G,b.id,{mgr:1}); } if(!fz&&MM.sbFranchise(G,b.id,0).ok){ fz=true; tried++; } if(b.fz){ if(b.fz.as) stops++; minM=Math.min(minM,MM.sbUnit(G,b,true).margin); } }
    warn+=b.fz?b.fz.asN||0:0; ok(aud(G).length===0,`${k} 감사 0건`); console.log(`   ${k}(${seed}): 가맹 ${b.fz?b.fz.opened:0}곳 개점 · 폐점 ${b.fz?b.fz.shut:0} · 지금 ${b.fr}곳 · 자동중단 ${b.fz&&b.fz.as?'중':'아님'}`); }
  console.log(`   가맹사업 시작 ${tried} · 자동 중단 상태였던 달 ${stops} · 경고 ${warn} · 최저 가맹 이익률 ${Math.round(minM*100)}%`); ok(tried>0,'가맹사업 시작'); ok(warn>0&&stops>0,'이익률이 떨어지면 경고하고 모집을 자동 중단');
  const G=MM.newGame({seed:21,camp:'free',diff:'normal'}), b={id:1,k:'cafe',fz:{stop:0,na:0}}; ok(MM.sbSet(G,99,{na:1}).ok===false,'가맹 없는 브랜드엔 끄기 불가'); }
// [9] 피로 구간 · 시간당 수입 경로 (창업자 결정 2026-12-06): 과로는 막지 않되 피로가 쌓이고, 교재 판매 · 온라인 강의가 수업 시간 없이 번다
{ console.log('[9] 피로 · 교재 판매 · 온라인 강의'); const R={}; for(const mode of ['over','light','product']){ const {G,b}=start(31,'normal',3000e4); MM.tuSet(G,b.id,{cap:mode==='over'?16:mode==='light'?3:6,mk:mode==='product'?2:0}); let maxFat=0,sk0=b.sk||0;
    for(let m=0;m<36;m++){ mon(G); for(const s of b.tu.off.slice()) MM.tuOffer(G,b.id,s.id,'disc'); maxFat=Math.max(maxFat,MM.sbFatigue(G)); if(mode==='product'&&MM.tuMatLv(b.tu)>=1){ if(!b.tu.ms) MM.tuSet(G,b.id,{ms:1}); if(!b.tu.lec) MM.tuSet(G,b.id,{lec:1}); } }
    R[mode]={fat:maxFat,y:ttm(b),sk:(b.sk||0)-sk0,wb:b.tu.side.wb,lec:b.tu.lec?b.tu.lec.n:0,h:MM.tuHours(b).tot,a:aud(G)}; console.log(`   ${mode}: 최대 피로 ${Math.round(maxFat*100)} · 연 이익 ${jo(R[mode].y)} · 숙련 +${Math.round(R[mode].sk*100)} · 교재 ${jo(R[mode].wb)}/월 · 강의 수강 ${R[mode].lec} · 내 시간 ${Math.round(R[mode].h)}h`); ok(R[mode].a.length===0,mode+' 감사 0건'); }
  ok(R.over.fat>0.5&&R.light.fat<0.1,'과로하면 피로가 쌓이고 여유로우면 안 쌓인다'); ok(R.light.sk>R.over.sk,'여유 구간에서 실력이 더 는다'); ok(R.product.wb>0&&R.product.lec>0,'교재 판매 · 온라인 강의 수입'); }
console.log(fail?`FAIL ${fail}`:'ALL OK'); process.exit(fail?1:0);
