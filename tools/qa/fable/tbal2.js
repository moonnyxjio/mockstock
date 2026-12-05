// 8.6.13 BAL 검증 2 (창업자 지시: 1→40명 확장 · 방치 vs 적극 경영 · 과잉 고용 · 40명 사업 회계 · 가격 · 단골 · 광고). 고정 시드, 엔진만.
const p=require('path').join(__dirname,'../../../js')+'/';globalThis.window=globalThis;['build','data','engine','ledger','analytics','savecodec','game','drama','biz','world','talent','tech','deal','group','exit','life','estate','store','gov','academy','board','office-text','office','mansion'].forEach(f=>{ try{ require(p+f+'.js'); }catch(e){ if(!/Cannot find module/.test(e.message)) throw e; } });
const MM=globalThis.MM, jo=v=>(Math.abs(v)>=1e8?(v/1e8).toFixed(2)+'억':Math.round(v/1e4)+'만'); let fail=0; const ok=(c,m)=>{ if(!c){fail++;console.log('  FAIL',m);} };
const aud=G=>MM.audit(G.P,G.M).concat(MM.sbAudit(G)); const mon=G=>{ for(let i=0;i<21;i++){ if(G.P.pend) MM.decide(G,G.P.pend.def); MM.advance(G);} }; const ttm=b=>b.hist.slice(-12).reduce((s,h)=>s+(h.mine!=null?h.mine:h.net),0);
const T=k=>MM.SB_TYPES.find(x=>x.k===k);
// 경영 방식: active = 이익이 늘 때만 한 명씩 · 2명부터 운영 충실 · 3명부터 점장 / over = 돈 되는 대로 40명까지 (관리 없음) / idle = 열어 두고 손대지 않음
function run(seed,k,mode,diff,cash0,months){ const G=MM.newGame({seed,camp:'free',diff,monthly:diff==='hard'?undefined:0}); if(cash0) MM.flow(G.P,G.M,cash0); const reg=MM.SB_NOLOC[k]?'std':'std'; const r=MM.sbFound(G,k,'시험',reg); if(!r.ok) return {err:r.msg}; let minC=Infinity, neg=0, inc=0, maxN=1;
  for(let m=1;m<=months;m++){ mon(G); const b=G.P.sb.brands[0]; if(!b) break; const cash=MM.availCash(G.P,G.M); minC=Math.min(minC,cash); const last=b.hist[b.hist.length-1]; if(last&&last.net<0) neg++;
    if(mode==='active'){ const cur=MM.sbUnit(G,b,false).profit*b.own, nx=MM.sbUnit(G,Object.assign({},b,{own:b.own+1,mgr:b.own+1>=3?1:b.mgr,ops:b.own+1>=2?2:b.ops}),false).profit*(b.own+1);
      if(b.own<40&&cash>T(b.k).capex*G.P.sb.cpi*1.6+100e4&&nx>cur+10e4&&b.hist.length>=4&&MM.sbOpen(G,b.id,1,reg).ok) MM.sbSet(G,b.id,{ops:2,mgr:b.own>=3?1:0}); if(!b.corp&&!inc&&MM.sbIncorpCheck(G,b).ok&&MM.sbIncorp(G,b.id).ok) inc=m; }
    else if(mode==='over'){ while(b.own<40&&MM.availCash(G.P,G.M)>T(b.k).capex*G.P.sb.cpi&&MM.sbOpen(G,b.id,1,reg).ok); }
    maxN=Math.max(maxN,b.own); }
  const b=G.P.sb.brands[0]; return {G,b,w:MM.wealth(G.P,G.M).total,minC,neg,inc,n:b?b.own:0,maxN,y:b?ttm(b):0,a:aud(G)}; }
// 체인 확장: 최근 3달 점포당 이익이 흑자이고 품질 0.55 이상일 때만 한 달에 한 번 (4분의 1까지) 늘린다 · 3점부터 점장
function grow(seed,k,cash0,months,mode){ const G=MM.newGame({seed,camp:'free',diff:'normal',monthly:0}); MM.flow(G.P,G.M,cash0); MM.sbFound(G,k,k,'std'); const b=G.P.sb.brands[0]; MM.sbSet(G,b.id,{ops:2,mkt:1}); let minC=Infinity, neg=0, y40=0;
  for(let m=1;m<=months;m++){ mon(G); const h=b.hist.slice(-3), avg=h.reduce((s,x)=>s+x.net,0)/Math.max(1,h.length)/b.own; minC=Math.min(minC,MM.availCash(G.P,G.M)); if(b.hist[b.hist.length-1].net<0) neg++;
    if(b.own<40&&m>=6&&(mode==='over'||(avg>0&&b.q>=0.55))){ const n=Math.min(40-b.own,Math.floor(b.own*0.25)+1); if(MM.sbOpen(G,b.id,n,'std').ok) MM.sbSet(G,b.id,mode==='over'?{ops:1,mkt:0,mgr:0}:{ops:2,mkt:1,mgr:b.own>=3?1:0}); }
    if(b.own>=40&&!y40) y40=m; }
  return {G,b,minC,neg,y40,n:b.own,y:ttm(b),w:MM.wealth(G.P,G.M).total,a:aud(G)}; }
// [A] HARDCORE 100만원 10년: 같은 시드 · 같은 업종에서 경영 방식만 다르게
{ console.log('[A] HARDCORE 100만원 · 10년 · 경영 방식 비교 (순자산 / 마지막 12개월 내 몫 / 최대 인원 / 적자 달 / 최저 현금)');
  const G0=MM.newGame({seed:1,camp:'free',diff:'hard'}); for(let m=0;m<120;m++) mon(G0); const base=MM.wealth(G0.P,G0.M).total; console.log(`   사업 없이 월 적립만: ${jo(base)}`);
  for(const [k,seed] of [['tutor',1],['tutor',2],['freel',3],['used',1]]){ const R={}; for(const mode of ['active','idle','over']){ const r=run(seed,k,mode,'hard',0,120); R[mode]=r; ok(r.a.length===0,`[A] 감사 ${k} ${mode} ${r.a.slice(0,2)}`); }
    console.log(`   ${T(k).ko} (시드 ${seed}) ` + ['active','idle','over'].map(m=>`${({active:'적극',idle:'방치',over:'과잉 고용'})[m]} ${jo(R[m].w)} / ${jo(R[m].y)} / ${R[m].maxN}명 / ${R[m].neg}달 / ${jo(R[m].minC)}`).join(' · ') + ` — 사업이 보탠 몫: 적극 ${jo(R.active.w-base)} · 방치 ${jo(R.idle.w-base)}`);
    ok(R.active.w>=R.idle.w,`[A] ${k}: 적극 ≥ 방치`); ok(R.over.w<R.idle.w*0.2&&R.over.minC<1e5&&R.over.neg>90,`[A] ${k}: 과잉 고용은 적자 · 현금 고갈`);
    if(R.active.maxN>1){ ok(R.active.y>R.idle.y*1.5,`[A] ${k}: 적극 경영의 연 이익이 방치의 1.5배 이상`); ok(R.active.w>R.idle.w,`[A] ${k}: 시간만 넘기면 같은 결과가 아니다`); } else console.log(`     · ${T(k).ko}: 이 시드에서는 사람을 써도 이익이 늘지 않아 혼자 운영 — 적극 = 방치`); } }
// [B] 1명 → 40점: 돈 · 수요 · 관리 (보통 난이도, 8년)
{ console.log('[B] 체인 확장 · 보통 · 8년: 40점 도달 시점 / 마지막 12개월 / 적자 달 / 최저 현금');
  const R={}; for(const [k,cash,mode] of [['kiosk',50e8,'grow'],['kiosk',3e8,'grow'],['kiosk',50e8,'over'],['deliv',50e8,'grow'],['truck',50e8,'grow'],['cafe',50e8,'grow']]){ const nm=`${T(k).ko} · ${jo(cash)} · ${mode==='over'?'관리 없이 마구 확장':'흑자 · 품질 확인하며 확장'}`; const r=grow(21,k,cash,96,mode); R[nm]=r; console.log(`   ${nm}: ${r.n}점 · 40점 ${r.y40?r.y40+'개월':'못 감'} · ${jo(r.y)} · 적자 ${r.neg}달 · 최저 현금 ${jo(r.minC)}`); ok(r.a.length===0,'[B] 감사 '+nm); }
  const K=Object.keys(R); ok(R[K[0]].y40>24&&R[K[0]].y>1e8,'[B] 충분한 돈 + 관리: 2년 넘게 걸려 40점, 그 뒤 큰 이익'); ok(R[K[1]].n<R[K[0]].n||R[K[1]].y40>R[K[0]].y40,'[B] 돈이 적으면 더 늦거나 못 간다'); ok(R[K[2]].y<R[K[0]].y&&R[K[2]].neg>R[K[0]].neg,'[B] 관리 없는 확장은 손해'); }
// [C] 가격 · 광고 · 단골이 결과를 바꾸는가 (푸드트럭 1대, 3년, 시드 3개 평균)
{ console.log('[C] 푸드트럭 1대 · 3년 · 마지막 12개월 손익 / 단골');
  const res={}; for(const [nm,o] of [['기본(운영 충실)',{ops:2}],['싸게',{ops:2,pz:-1}],['비싸게',{ops:2,pz:1}],['광고 강하게',{ops:2,mkt:2}],['운영 소홀',{ops:0}]]){ const R=[31,32,33].map(seed=>{ const G=MM.newGame({seed,camp:'free',diff:'normal',monthly:0}); MM.flow(G.P,G.M,3e8); const r=MM.sbFound(G,'truck','t','std'); MM.sbSet(G,r.id,o); for(let m=0;m<36;m++) mon(G); const b=G.P.sb.brands[0]; return {y:ttm(b),loy:b.loy||0}; });
    res[nm]={y:R.reduce((s,r)=>s+r.y,0)/3,l:R.reduce((s,r)=>s+r.loy,0)/3}; console.log(`   ${nm}: ${jo(res[nm].y)} · 단골 ${res[nm].l.toFixed(2)}`); }
  ok(res['운영 소홀'].y<res['기본(운영 충실)'].y&&res['운영 소홀'].l<res['기본(운영 충실)'].l,'[C] 운영 소홀 → 단골 · 이익 모두 줄어든다'); ok(res['싸게'].l>res['기본(운영 충실)'].l,'[C] 싸게 팔면 단골이 더 붙는다'); const v=Object.values(res).map(r=>r.y); ok(Math.max(...v)-Math.min(...v)>500e4,'[C] 레버가 결과를 의미 있게 바꾼다'); }
// [D] 40점 사업 회계: 개인 현금 · 가게 가치 · 법인 지분 · 순자산을 섞지 않는다
{ const r=grow(21,'kiosk',50e8,60,'grow'), G=r.G, b=r.b; ok(b.own===40,'[D] 40점'); const c0=G.P.cash-G.P.income; mon(G); const h=b.hist[b.hist.length-1], dc=G.P.cash-G.P.income-c0, wv=MM.wealth(G.P,G.M);
  console.log(`[D] 무인 매장 ${b.own}점 (개인 사업): 이번 달 매출 ${jo(h.rev)} · 영업이익 ${jo(h.net)} · 내 현금 변화(현금 이자 제외) ${jo(dc)} · 가게 가치 ${jo(wv.sb)} · 순자산 ${jo(wv.total)}`);
  ok(Math.abs(dc-h.net)<Math.abs(h.net)*0.02+2,'[D] 개인 사업: 영업이익이 그대로 내 현금'); ok(Math.abs(wv.sb-MM.sbValue(G,b))<2,'[D] 순자산의 가게 몫 = 가게 가치');
  const wi=MM.wealth(G.P,G.M).total, cI=G.P.cash, ri=MM.sbIncorp(G,b.id); ok(ri.ok,'[D] 법인 전환 '+(ri.msg||'')); const wa=MM.wealth(G.P,G.M).total; console.log(`   법인 전환: 순자산 ${jo(wi)} → ${jo(wa)} (설립 비용 ${jo(cI-G.P.cash)})`); ok(Math.abs(wi-(cI-G.P.cash)-wa)<Math.max(2,wi*1e-6),'[D] 법인 전환 = 설립 비용만큼만 순자산 변화 (중복 계상 없음)');
  for(let m=0;m<12;m++) mon(G); const sO=MM.sbStakeOffer(G,b.id,0.2); if(!sO.no){ const w1=MM.wealth(G.P,G.M).total, c1=G.P.cash; MM.sbStake(G,b.id,0.2); const w2=MM.wealth(G.P,G.M).total; console.log(`   지분 ${(sO.pct*100).toFixed(0)}% 매각: ${jo(sO.price)} 받음 · 순자산 ${jo(w1)} → ${jo(w2)}`); ok(Math.abs(G.P.cash-c1-sO.price)<2&&Math.abs(w2-w1)<sO.price*0.12+2,'[D] 지분 매각은 가치 → 현금 이동'); } else console.log('   지분 매각 불가: '+sO.no);
  const c2=G.P.cash-G.P.income; mon(G); const h2=b.hist[b.hist.length-1]; console.log(`   법인 뒤 한 달: 회사 이익 ${jo(h2.net)} · 내 몫 ${jo(h2.mine)} (${(b.corp.own*100).toFixed(0)}%) · 내 현금 변화(현금 이자 제외) ${jo(G.P.cash-G.P.income-c2)}`); ok(Math.abs(h2.mine-Math.round(h2.net*b.corp.own))<2,'[D] 법인: 내 몫 = 이익 × 내 지분'); ok(Math.abs(G.P.cash-G.P.income-c2-h2.mine)<Math.abs(h2.mine)*0.02+2,'[D] 법인: 내 현금에는 내 몫만'); ok(aud(G).length===0,'[D] 감사 '+aud(G).slice(0,2)); }
// [E] 사장의 노동 (8.6.14): 노동 기반 1인 사업 — 업무량 · 과로 · 방치 · 위임 (보통, 3년, 시드 3개 평균)
{ console.log('[E] 1인 사업 3년: 연 이익 / 사장 업무량 / 품질(고객 만족) / 단골(재계약) / 인지도(평판)');
  const CASES={'과외 하나':[['tutor',{}]],'과외 하나 · 운영 최소(방치)':[['tutor',{ops:0}]],'과외+프리랜서 둘 다 표준(과로)':[['tutor',{}],['freel',{}]],'과외+프리랜서 둘 다 짧게':[['tutor',{hr:-1}],['freel',{hr:-1}]],'셋을 표준으로(심한 과로)':[['tutor',{}],['freel',{}],['used',{}]]}, res={};
  for(const [nm,L] of Object.entries(CASES)){ const R=[31,32,33].map(seed=>{ const G=MM.newGame({seed,camp:'free',diff:'normal',monthly:0}); MM.flow(G.P,G.M,3000e4); for(const [k,o] of L){ const r=MM.sbFound(G,k,k,'new'); MM.sbSet(G,r.id,o); } for(let m=0;m<36;m++) mon(G); const B=G.P.sb.brands; ok(aud(G).length===0,'[E] 감사 '+nm);
      return {y:B.reduce((s,b)=>s+ttm(b),0),r:MM.sbLabor(G).r,q:B.reduce((s,b)=>s+b.q,0)/B.length,l:B.reduce((s,b)=>s+(b.loy||0),0)/B.length,bb:B.reduce((s,b)=>s+b.b,0)/B.length}; });
    const a=k=>R.reduce((s,x)=>s+x[k],0)/R.length; res[nm]={y:a('y'),r:a('r'),q:a('q'),l:a('l'),bb:a('bb')}; console.log(`   ${nm}: ${jo(a('y'))} / ${Math.round(a('r')*100)}% / ${a('q').toFixed(2)} / ${a('l').toFixed(2)} / ${a('bb').toFixed(2)}`); }
  const K=Object.keys(CASES); ok(res[K[0]].y>0,'[E] 정상 업무면 손대지 않아도 소득'); ok(res[K[1]].l<res[K[0]].l&&res[K[1]].y<res[K[0]].y,'[E] 운영 최소(방치)는 단골 · 이익 감소'); ok(res[K[2]].q<res[K[0]].q&&res[K[2]].l<res[K[0]].l&&res[K[2]].bb<res[K[0]].bb,'[E] 과로는 품질 · 재계약 · 평판 하락'); ok(res[K[3]].y>res[K[2]].y,'[E] 업무량을 감당 안으로 줄이면 낫다'); ok(res[K[4]].y<res[K[0]].y,'[E] 셋을 혼자 돌리면 하나보다 못하다');
  const G=MM.newGame({seed:5,camp:'free',diff:'normal',monthly:0}); MM.flow(G.P,G.M,1e8); const a=MM.sbFound(G,'tutor','a','new').id; MM.sbFound(G,'freel','b','std'); const r0=MM.sbLabor(G).r; const bA=G.P.sb.brands.find(b=>b.id===a); MM.sbOpen(G,a,1,'new'); for(let m=0;m<2;m++) mon(G); MM.sbOpen(G,a,1,'new'); MM.sbSet(G,a,{mgr:1}); const r1=MM.sbLabor(G).r;
  console.log(`   위임: 과외+프리랜서 업무량 ${Math.round(r0*100)}% → 과외에 사람 · 점장 ${Math.round(r1*100)}%`); ok(r1<r0&&r1<=1.35,'[E] 고용 · 점장으로 사장 노동 의존이 준다');
  const MMcap=MM.sbOwnerCap; MM.sbOwnerCap=()=>2; ok(MM.sbLabor(G).cap===2,'[E] CAREER 인터페이스: 감당량을 바꿀 수 있다'); MM.sbOwnerCap=MMcap; }
// [F] 카페 직영 체인 (8.6.14): 저마진 · 고경쟁 업종이지만 상권 · 품질 · 전략이 맞으면 직영으로도 된다 (보통 8년, 50억)
{ console.log('[F] 카페 직영 8년: 점포 / 마지막 12개월 / 적자 달');
  const run2=(seed,regs,strat,o)=>{ const G=MM.newGame({seed,camp:'free',diff:'normal',monthly:0}); MM.flow(G.P,G.M,50e8); MM.sbFound(G,'cafe','c',regs[0]); const b=G.P.sb.brands[0]; if(strat) MM.sbStrat(G,b.id,strat); else MM.sbSet(G,b.id,o); let k=0, neg=0;
    for(let m=1;m<=96;m++){ mon(G); if(b.hist[b.hist.length-1].net<0) neg++; const h=b.hist.slice(-3), avg=h.reduce((x,y)=>x+y.net,0)/Math.max(1,h.length)/b.own; if(b.own<40&&m>=6&&avg>0&&b.q>=0.55){ const n=Math.min(40-b.own,Math.floor(b.own*0.25)+1); if(MM.sbOpen(G,b.id,n,regs[(k++)%regs.length]).ok){ if(strat) MM.sbStrat(G,b.id,strat); else MM.sbSet(G,b.id,Object.assign({},o,{mgr:b.own>=3?1:0})); } } }
    ok(aud(G).length===0,'[F] 감사'); return {n:b.own,y:ttm(b),neg}; };
  const R={}; for(const [nm,regs,strat,o] of [['일반 상권 · 평범하게',['std'],null,{ops:2,mkt:1}],['대학가+관광지 · 효율 직영',['univ','coast'],'eff'],['대학가 · 저가형',['univ','local'],'low'],['도심+대학가 · 스페셜티',['cbd','univ'],'spec'],['도심+관광지 · 프리미엄',['cbd','coast'],'prem']]){ const r=[21,22].map(sd=>run2(sd,regs,strat,o)); R[nm]=r; console.log(`   ${nm}: ${r.map(x=>`${x.n}점 · ${jo(x.y)} · 적자 ${x.neg}달`).join(' | ')}`); }
  const K=Object.keys(R); ok(R[K[0]].every(x=>x.y<R[K[1]][0].y),'[F] 아무 데나 평범하게 연 체인은 맞는 상권 · 전략보다 못하다'); ok(R[K[1]].every(x=>x.y>0)&&R[K[4]].every(x=>x.y>0),'[F] 맞는 상권 · 전략이면 직영 체인도 흑자'); ok(R[K[1]].concat(R[K[4]]).every(x=>x.neg>=6),'[F] 성공한 체인도 확장기에는 적자 달이 있다'); }
console.log(fail?`FAIL ${fail}`:'ALL OK'); process.exit(fail?1:0);
