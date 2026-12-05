// 8.6.8 BAL-1 · BAL-2 시험: 경영 선택이 성과를 가르는가(푸드트럭), HARDCORE 100만원에서 극소자본 사업 → 사람 쓰기 → 법인까지, 사장 시간 나누기, 저장 · 감사
// 사용: node tools/qa/fable/tbal.js
const p=require('path').join(__dirname,'../../../js')+'/';globalThis.window=globalThis;['build','data','engine','ledger','analytics','savecodec','game','drama','biz','world','talent','tech','deal','group','exit','life','estate','store','gov','academy','board','office-text','office','mansion'].forEach(f=>{ try{ require(p+f+'.js'); }catch(e){ if(!/Cannot find module/.test(e.message)) throw e; } });
const MM=globalThis.MM, jo=v=>(Math.abs(v)>=1e8?(v/1e8).toFixed(2)+'억':Math.round(v/1e4)+'만'); let fail=0; const ok=(c,m)=>{ if(!c){fail++;console.log('  FAIL',m);} };
const aud=G=>MM.audit(G.P,G.M).concat(MM.sbAudit(G),MM.lxAudit(G)); const mon=G=>{ for(let i=0;i<21;i++){ if(G.P.pend) MM.decide(G,G.P.pend.def); MM.advance(G);} };
const SEEDS=[11,12,13,14,15,16], ttm=b=>b.hist.slice(-12).reduce((s,h)=>s+h.net,0);
// [1] BAL-1 골목 푸드트럭: 같은 자리 · 같은 돈(5,000만, 대출 없음)에서 경영 선택만 바꿔 5년
{ const ST={'무계획(기본)':{}, '운영 충실':{ops:2}, '계획형(충실 · 영업 길게 · 메뉴 집중 · 광고)':{ops:2,hr:1,mn:-1,mkt:1}, '저가 + 집중':{ops:2,hr:1,mn:-1,pz:-1,mkt:1}, '프리미엄(충실 · 광고 강하게)':{ops:2,hr:1,mn:-1,pz:1,mkt:2}, '과욕(운영 기본 · 메뉴 다양 · 프리미엄 · 광고 없음)':{ops:1,hr:1,mn:1,pz:1,mkt:0}}, res={};
  console.log('[1] 골목 푸드트럭 · 5년 · 시드 6개: 마지막 12개월 손익 평균 · 흑자 판 · 단골 · 품질');
  for(const [nm,o] of Object.entries(ST)){ const R=SEEDS.map(seed=>{ const G=MM.newGame({seed,camp:'free',diff:'normal',monthly:0}); MM.flow(G.P,G.M,5e7); const r=MM.sbFound(G,'truck','t','local'); MM.sbSet(G,r.id,o); for(let m=0;m<60;m++) mon(G); const b=G.P.sb.brands[0]; ok(aud(G).length===0,'[1] 감사 '+nm); return {y:ttm(b),loy:b.loy,q:b.q}; });
    const y=R.reduce((s,r)=>s+r.y,0)/R.length; res[nm]=y; console.log(`   ${nm}: ${jo(y)} · ${R.filter(r=>r.y>0).length}/6 · 단골 ${(R.reduce((s,r)=>s+r.loy,0)/6).toFixed(2)} · 품질 ${(R.reduce((s,r)=>s+r.q,0)/6).toFixed(2)}`); }
  const K=Object.keys(ST); ok(res[K[2]]>res[K[0]]*1.5+500e4,'[1] 계획형이 무계획보다 확실히 낫다'); ok(res[K[5]]<res[K[0]],'[1] 과욕은 무계획보다도 나쁘다'); ok(res[K[0]]>0,'[1] 무계획도 돈이 넉넉하면 함정은 아니다'); }
// [2] BAL-2 HARDCORE 100만원 → 극소자본 사업 → 사람 쓰기 → 법인 (10년, 투자 안 함, 월 적립금 그대로)
{ console.log('[2] HARDCORE 100만원 · 10년 · 첫 사업 하나만 키운다 (사람을 쓰면 이익이 늘 때만 · 3명부터 점장 · 운영 충실)');
  for(const [k,seed] of [['tutor',1],['tutor',2],['freel',1],['freel',3],['used',1],['digital',1]]){ const G=MM.newGame({seed,camp:'free',diff:'hard'}); ok(G.P.cash===1e6,'[2] 시작 100만'); const reg=MM.SB_NOLOC[k]?'std':'new', r=MM.sbFound(G,k,'첫사업',reg); ok(r.ok,'[2] 100만원으로 '+k+' 시작 '+(r.msg||'')); let inc=0, hire=0, w5=0;
    for(let m=1;m<=120;m++){ mon(G); const b=G.P.sb.brands[0]; if(!b) break; const t=MM.SB_TYPES.find(x=>x.k===b.k), cash=MM.availCash(G.P,G.M), cur=MM.sbUnit(G,b,false).profit*b.own, nx=MM.sbUnit(G,Object.assign({},b,{own:b.own+1,mgr:b.own+1>=3?1:b.mgr,ops:b.own+1>=2?2:b.ops}),false).profit*(b.own+1);
      if(b.own<40&&cash>t.capex*G.P.sb.cpi*1.6+100e4&&nx>cur+10e4&&b.hist.length>=4&&MM.sbOpen(G,b.id,1,reg).ok){ if(!hire) hire=m; MM.sbSet(G,b.id,{ops:2,mgr:b.own>=3?1:0}); }
      if(!b.corp&&!inc&&MM.sbIncorpCheck(G,b).ok&&MM.sbIncorp(G,b.id).ok) inc=m; if(m===60) w5=MM.wealth(G.P,G.M).total; }
    const b=G.P.sb.brands[0]; console.log(`   ${MM.SB_TYPES.find(x=>x.k===k).ko} (시드 ${seed}): 첫 고용 ${hire||'-'}개월 · 법인 ${inc||'-'}개월 · 사람 ${b?b.own:0} · 5년 ${jo(w5)} → 10년 순자산 ${jo(MM.wealth(G.P,G.M).total)} · 최근 12개월 ${b?jo(ttm(b)):'-'} · 숙련 ${b?(b.sk||0).toFixed(2):'-'}`);
    ok(aud(G).length===0,'[2] 10년 감사 '+k+' '+aud(G).slice(0,2)); ok(MM.wealth(G.P,G.M).total>1e6+120*G.P.monthly*0.5,'[2] '+k+' 10년 뒤 적립만 한 것의 절반 이상'); }
  const G0=MM.newGame({seed:9,camp:'free',diff:'hard'}); for(let m=0;m<120;m++) mon(G0); console.log(`   (비교) 사업 없이 적립만: 10년 순자산 ${jo(MM.wealth(G0.P,G0.M).total)}`); }
// [3] 사장 시간 나누기: 1인 사업을 둘 하면 각자의 첫 단위 매출이 줄어든다
{ const G=MM.newGame({seed:5,camp:'free',diff:'normal',monthly:0}); MM.flow(G.P,G.M,1e8); const a=MM.sbFound(G,'tutor','과외','new').id; const u1=MM.sbUnit(G,G.P.sb.brands[0],false).rev; MM.sbFound(G,'freel','개발','std'); const u2=MM.sbUnit(G,G.P.sb.brands[0],false).rev; MM.sbFound(G,'cafe','카페','std'); const u3=MM.sbUnit(G,G.P.sb.brands[0],false).rev;
  console.log(`[3] 과외 첫 단위 매출: 혼자 ${jo(u1)} → 1인 사업 둘 ${jo(u2)} (${(u2/u1*100).toFixed(0)}%) → 카페 추가(1인 아님) ${jo(u3)}`); ok(Math.abs(u2/u1-Math.pow(1.35/2,0.7))<0.01,"[3] 업무량 200%면 사장 몫 76%"); ok(Math.abs(u3-u2)<1,'[3] 1인 아닌 업종은 영향 없음'); }
// [4] 저장 · 복원: 새 필드(pz · hr · mn · loy · sk)
{ const G=MM.newGame({seed:6,camp:'free',diff:'normal',monthly:0}); MM.flow(G.P,G.M,1e8); const r=MM.sbFound(G,'truck','저장','univ'); MM.sbSet(G,r.id,{pz:-1,hr:1,mn:-1}); MM.sbFound(G,'tutor','저장과외','new'); for(let m=0;m<6;m++) mon(G); const H=MM.restore(MM.serialize(G));
  ok(JSON.stringify(H.P.sb.brands)===JSON.stringify(G.P.sb.brands),'[4] 브랜드 저장 · 복원'); for(let m=0;m<3;m++){ mon(G); mon(H); } ok(Math.abs(MM.wealth(H.P,H.M).total-MM.wealth(G.P,G.M).total)<1,'[4] 복원 뒤 진행 같음'); ok(!MM.sbSet(G,r.id,{pz:5}).ok||G.P.sb.brands[0].pz===1,'[4] 범위 밖 값은 잘라낸다'); ok(aud(H).length===0,'[4] 감사'); }
console.log(fail?`FAIL ${fail}`:'ALL OK'); process.exit(fail?1:0);
