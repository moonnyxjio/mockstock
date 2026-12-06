// BUSINESS MODEL REFACTOR — 프리랜서 개발(js/solo-fl.js) · 디지털 콘텐츠(js/solo-dg.js) · 업종 분류(js/biz-models.js). 엔진만, 고정 시드. 실행: node tools/qa/fable/tsolo2.js
const MM=require('../../../tests/load-engine.js')(); let fail=0; const ok=(c,m)=>{ if(!c){fail++;console.log('  FAIL',m);} else console.log('  ok  ',m); };
const jo=v=>(Math.abs(v)>=1e8?(v/1e8).toFixed(2)+'억':Math.round(v/1e4)+'만'), ttm=b=>b.hist.slice(-12).reduce((s,h)=>s+(h.mine!=null?h.mine:h.net),0);
const aud=G=>MM.audit(G.P,G.M).concat(MM.sbAudit(G)); const mon=G=>{ for(let i=0;i<21;i++){ if(G.P.pend) MM.decide(G,G.P.pend.def); MM.advance(G);} };
// [1] 분류: 모든 업종에 모델이 있다
{ console.log('[1] 업종 분류'); const miss=MM.SB_TYPES.filter(t=>!MM.SB_MODEL[t.k]); ok(miss.length===0,'모든 업종에 사업 모델 배정 '+miss.map(t=>t.k).join(','));
  const own=Object.keys(MM.SB_MODEL).filter(k=>MM.SB_MODEL[k].own); ok(own.every(k=>MM.SOLO_U[k]&&MM.SOLO_L[k]),'전용 모델 업종은 매출 · 업무 훅이 있다 ('+own.join(',')+')'); }
// [2] 프리랜서: 사무실 없이 시작 · 견적 · 수주 · 납품 · 잔금
{ console.log('[2] 프리랜서 시작'); const G=MM.newGame({seed:3,camp:'free',diff:'hard'}), r=MM.sbFound(G,'freel','데브','std',0,{place:'nomad',stack:'app'}), b=G.P.sb.brands[0];
  ok(r.ok&&b.fl.place==='nomad'&&b.fl.stack==='app','디지털 노마드 · 앱으로 시작 — '+r.msg); ok(MM.flMoney(G,b).rent===0,'임대료 0'); ok(b.fl.off.length===3,'첫 의뢰 3건');
  let won=0,tried=0; for(let m=0;m<18;m++){ for(const p of b.fl.off.slice()) if(MM.flFits(b,p)){ tried++; if(MM.flQuote(G,b.id,p.id,1).won) won++; } mon(G); }
  console.log(`   18개월: 견적 ${tried} · 수주 ${won} · 납품 ${b.fl.done} · 유지보수 ${b.fl.mtc.length} · 평판 ${Math.round(b.fl.rep*100)} · 연 이익 ${jo(ttm(b))}`); ok(won>0&&b.fl.done>0,'수주하고 납품'); ok(ttm(b)>0,'흑자'); ok(aud(G).length===0,'감사 0건 '+aud(G).join('|'));
  const p=b.fl.off[0]; if(p){ const o=MM.flQuoteOdds(G,b,p,0),o2=MM.flQuoteOdds(G,b,p,2); ok(o.pw>=o2.pw&&o.price<o2.price,'싸게 내면 수주 확률↑'); } }
// [3] 무리한 수주 vs 일정 맞춰 받기 · 팀 · 자체 제품 · 방치(자동 견적)
{ console.log('[3] 플레이 방식 5년 (HARDCORE)'); const R={}; for(const mode of ['greedy','smart','team','saas','idle']){ const G=MM.newGame({seed:3,camp:'free',diff:'hard'}); MM.sbFound(G,'freel','데브','std',0,{place:'home',stack:'web'}); const b=G.P.sb.brands[0]; if(mode==='idle') MM.flSet(G,b.id,{aq:1});
    for(let m=0;m<60;m++){ mon(G); if(mode!=='idle') for(const p of b.fl.off.slice()){ if(mode!=='greedy'&&!MM.flFits(b,p)) continue; MM.flQuote(G,b.id,p.id,1); }
      if(mode==='team'&&m>18&&b.fl.team.length<3&&b.fl.off.length>=3&&b.fl.rep>0.4&&b.fl.cand.length){ MM.flHire(G,b.id,b.fl.cand[0].id); MM.flSet(G,b.id,{place:'cowork'}); }
      if(mode==='saas'&&m===12) MM.flProduct(G,b.id,'청구서봇'); }
    R[mode]={w:MM.wealth(G.P,G.M).total,y:ttm(b),rep:b.fl.rep,a:aud(G),pr:b.fl.prod}; console.log(`   ${mode}: 순자산 ${jo(R[mode].w)} · 연 이익 ${jo(R[mode].y)} · 평판 ${Math.round(b.fl.rep*100)} · ${MM.flStage(b).ko}${b.fl.prod?` · 구독 ${b.fl.prod.users}곳`:''}`); ok(R[mode].a.length===0,mode+' 감사 0건'); }
  ok(R.greedy.rep<R.smart.rep&&R.greedy.y<R.smart.y,'무리하게 받으면 평판 · 이익이 일정 맞춰 받을 때보다 낮다'); ok(R.team.y>R.smart.y,'팀을 쓰면 더 크게'); ok(R.saas.pr&&R.saas.pr.live&&R.saas.pr.mrr>0,'자체 제품 출시 · 구독 매출'); ok(R.idle.y>0,'자동 견적 방치도 흑자'); }
// [4] 과잉 고용: 일감 없이 개발자 5명
{ console.log('[4] 과잉 고용'); const G=MM.newGame({seed:4,camp:'free',diff:'normal'}); MM.flow(G.P,G.M,2e8); MM.sbFound(G,'freel','데브','std',0,{place:'office',stack:'web'}); const b=G.P.sb.brands[0]; for(let i=0;i<5;i++) MM.sbOpen(G,b.id,1,'std');
  for(let m=0;m<12;m++) mon(G); console.log(`   직원 ${b.fl.team.length} · 연 손익 ${jo(ttm(b))}`); ok(b.fl.team.length===5&&ttm(b)<0,'사람과 사무실만으로는 매출이 생기지 않는다 (적자)'); ok(aud(G).length===0,'감사 0건'); }
// [5] 디지털 콘텐츠: 노동 → 상품 소득
{ console.log('[5] 디지털 콘텐츠'); const R={}; for(const mode of ['keep','stop','sub']){ const G=MM.newGame({seed:5,camp:'free',diff:'hard'}); MM.sbFound(G,'digital','콘텐','std'); const b=G.P.sb.brands[0]; MM.dgSet(G,b.id,{ph:2}); MM.dgMake(G,b.id,'ebook',1,0,1); let y3=0;
    for(let m=0;m<60;m++){ mon(G); if(mode==='stop'&&b.dg.works.length>=8&&b.dg.wip){ b.dg.wip=null; MM.dgSet(G,b.id,{ph:0}); } if(mode==='sub'&&b.dg.works.length>=5&&!(b.dg.sub&&b.dg.sub.on)) MM.dgSet(G,b.id,{sub:1}); if(m===35) y3=ttm(b); }
    R[mode]={y:ttm(b),y3,h:MM.dgHours(b).tot,n:b.dg.works.length,sub:b.dg.sub?b.dg.sub.n:0,a:aud(G)}; console.log(`   ${mode}: 콘텐츠 ${R[mode].n} · 3년차 ${jo(y3)} · 5년차 ${jo(R[mode].y)} · 내 시간 ${Math.round(R[mode].h)}h · 구독 ${R[mode].sub}`); ok(R[mode].a.length===0,mode+' 감사 0건'); }
  ok(R.stop.h<10&&R.stop.y>0,'만들기를 멈춰도 쌓인 콘텐츠가 계속 판다 (내 시간 거의 0)'); ok(R.keep.y>R.stop.y,'계속 만들면 더 번다'); ok(R.sub.sub>0,'구독자'); }
// [6] 과외 수업 장소
{ console.log('[6] 과외 수업 장소'); const G=MM.newGame({seed:6,camp:'free',diff:'normal'}); MM.sbFound(G,'tutor','과외','std',0,{place:'online'}); const b=G.P.sb.brands[0]; ok(b.tu.place==='online','온라인으로 시작'); ok(MM.tuSet(G,b.id,{place:'room'}).ok&&MM.tuMoney(G,b).room>0,'교습 공간 임대 — 임대료'); MM.tuSet(G,b.id,{place:'visit'}); for(const s of b.tu.off.slice()) MM.tuOffer(G,b.id,s.id,'disc'); ok(MM.tuHours(b).trav>0,'방문 과외는 이동 시간'); }
// [7] 저장 · 옛 저장 이어받기 (프리랜서 · 콘텐츠 기록이 없던 판)
{ console.log('[7] 저장 호환'); const G=MM.newGame({seed:7,camp:'free',diff:'normal'}); MM.flow(G.P,G.M,1e8); MM.sbFound(G,'freel','데브','std'); MM.sbFound(G,'digital','콘텐','std'); MM.sbOpen(G,1,1,'std'); for(let m=0;m<8;m++){ mon(G); const b=G.P.sb.brands[0]; for(const p of b.fl.off.slice()) MM.flQuote(G,b.id,p.id,0); }
  const js=MM.serialize(G), G2=MM.restore(js); ok(JSON.stringify(G2.P.sb.brands[0].fl)===JSON.stringify(G.P.sb.brands[0].fl),'계약 · 받을 돈 기록 그대로 복원'); mon(G2); ok(aud(G2).length===0,'저장 · 복원 뒤 감사 0건');
  const old=JSON.parse(js); for(const b of old.player.sb.brands){ delete b.fl; delete b.dg; } old.player.sb.brands[0].own=3; old.player.sb.brands[0].mat=3; old.player.sb.brands[1].own=1; for(const h of old.player.sb.brands[1].hist){ h.rev=150e4; h.net=100e4; } const G3=MM.restore(JSON.stringify(old)); const w0=MM.wealth(G3.P,G3.M).total; mon(G3); const [f,d]=G3.P.sb.brands;
  ok(f.fl&&f.fl.team.length===2&&f.fl.pj.length+f.fl.mtc.length>0,`옛 프리랜서: 직원 ${f.fl.team.length} · 계약 ${f.fl.pj.length} · 유지보수 ${f.fl.mtc.length} · 재택`); ok(d.dg&&d.dg.works.length>0,`옛 콘텐츠: 판매 중 ${d.dg.works.length}개`); ok(aud(G3).length===0,'옛 저장 감사 0건 '+aud(G3).join('|')); }
// [8] 법인 전환 (프리랜서 팀)
{ console.log('[8] 기술 법인'); const G=MM.newGame({seed:8,camp:'free',diff:'normal'}); MM.flow(G.P,G.M,3e8); MM.sbFound(G,'freel','데브','std'); const b=G.P.sb.brands[0]; MM.flSet(G,b.id,{aq:1});
  for(let m=0;m<48;m++){ mon(G); if(m>12&&b.fl.team.length<3&&b.fl.rep>0.35&&b.fl.cand.length) MM.flHire(G,b.id,b.fl.cand[0].id); }
  const ic=MM.sbIncorpCheck(G,b); console.log(`   4년: 직원 ${b.fl.team.length} · 연 이익 ${jo(ttm(b))} · 법인 ${ic.ok?'가능':'불가 — '+ic.why}`); if(ic.ok){ const r=MM.sbIncorp(G,b.id); ok(r.ok,'법인 전환'); mon(G); ok(aud(G).length===0,'법인 뒤 감사 0건'); } }
console.log(fail?`FAIL ${fail}`:'ALL OK'); process.exit(fail?1:0);
