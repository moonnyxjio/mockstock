// RELEASE A 2차: 주주총회 · 이사회 승인 · 경영 계약 · 플레이 성향 프리셋
const p=(process.argv[2]||require('path').join(__dirname,'../../../js'))+'/';globalThis.window=globalThis;['data','engine','ledger','analytics','game','drama','biz','world','talent','tech','deal','group','exit','life','estate','store','gov','academy','board','office-text','office'].forEach(f=>require(p+f+'.js'));
const MM=globalThis.MM, jo=v=>Math.abs(v)>=1e12?(v/1e12).toFixed(2)+'조':(v/1e8).toFixed(1)+'억'; let fail=0; const ok=(c,m)=>{ if(!c){fail++;console.log('  FAIL',m);} };
const ceo=ab=>({name:'대표',age:45,ab,sal:2e8,trait:'loyal',q:0,ask:0});
const aud=G=>MM.audit(G.P,G.M).concat(MM.bizAudit(G.P),MM.worldAudit(G),MM.talAudit(G),MM.techAudit(G),MM.maAudit(G),MM.grpAudit(G),MM.exAudit(G),MM.lxAudit(G),MM.sbAudit(G),MM.govAudit(G));
const step=(G,n)=>{ for(let i=0;i<n;i++){ if(G.P.pend) MM.decide(G,G.P.pend.def); MM.advance(G);} };
const nw=G=>MM.wealth(G.P,G.M).total;
function listed(seed,mk,cap){ const G=MM.newGame({seed,camp:'free',diff:'normal',monthly:0}); MM.flow(G.P,G.M,cap*3-G.P.cash); step(G,21);
  const r=MM.bizFound(G,{mk,name:'상장사'+seed,tick:'L'+seed,cap}); const c=r.c; c.execs.CEO=ceo(85); MM.autoSet(G,c.id,{on:true,goal:'growth',perm:{price:1,mktg:1,dev:1,capex:1,hire:1,cut:1,debt:0,raise:0,div:0,res:0,repay:1},minCash:3e8,maxSpend:30e8,maxRD:30e8,maxLev:0});
  for(let m=0;m<140&&!c.listed;m++){ step(G,21); if(!c.ipo&&!c.listed&&MM.bizIpoCheck(c).ok) MM.bizIpoStart(G,c.id,0.2,0); if(c.ipo&&c.ipo.st==='book') MM.bizIpoPrice(G,c.id,0.9); } if(!c.listed) return null; step(G,130); return {G,c}; }
const base=JSON.stringify; let SNAP=null; const ONLY=process.env.SNAP;
// [1] 주주총회 · 이사회
{ const X=listed(13,'soft',300e8); if(!X){console.log('[1] 상장 실패');fail++;} else { const {G,c}=X; SNAP=MM.serialize(G); if(ONLY){ require('fs').writeFileSync(ONLY,SNAP); process.exit(0); } let v=MM.govView(G,c.id);
  console.log('[1 지배구조] 의결권',(v.s.f*100).toFixed(1)+'% 이사',v.s.mine+'/7 만족도',Math.round(v.q.sat*100),'(주가',(v.q.ret*100).toFixed(0)+'% 시장',(v.q.mkt*100).toFixed(0)+'%) 예상 찬성',(v.sup*100).toFixed(1)+'% 다음 총회 D-'+v.left);
  ok(v.s.mine===5&&v.sup>=0.5,'과반 주주는 5석'); step(G,v.left+1); v=MM.govView(G,c.id); ok(v.hist.length===1&&v.hist[0].ok&&c.owner==='me','첫 총회 통과'); console.log('   첫 총회: 찬성',(v.hist[0].sup*100).toFixed(1)+'% 통과',v.hist[0].ok,'| 다음 D-'+v.left);
  // 지분을 25% 안팎으로 줄인다
  for(let q=0;q<8&&MM.exVotes(G,c)/c.shares>0.3;q++){ const f=MM.exVotes(G,c)/c.shares; MM.exBlock(G,c.id,Math.min(0.2,f-0.25)); step(G,64); if(c.owner!=='me') break; }
  v=MM.govView(G,c.id); if(!v){ console.log('   지분 축소 중 경영권 상실 — 총회 기록:',base((c.gov||{}).hist||[]).slice(0,200)); }
  else { console.log('   지분 축소 뒤: 의결권',(v.s.f*100).toFixed(1)+'% 이사',v.s.mine+'/7 예상 찬성',(v.sup*100).toFixed(1)+'%'); ok(v.s.mine===3,'20~35%는 3석');
    const ni=Math.max(0,c.fin.slice(-12).reduce((s,f)=>s+f.ni,0)), r1=MM.bizDividend(G,c.id,ni+50e8), r2=MM.grpLend?MM.govBoard(G,c,'lend',c.cash*0.5):{ok:false}; console.log('   초과 배당 →',r1.ok,(r1.msg||'').slice(0,70),'| 과다 대여 승인',r2.ok); ok(r1.ok===false&&/이사회/.test(r1.msg),'초과 배당은 이사회가 막는다'); ok(r2.ok===false,'과다 대여는 막는다');
    if(ni>1e8){ const c0=c.cash, r3=MM.bizDividend(G,c.id,Math.min(ni*0.5,c.cash*0.3)); console.log('   이익 안 배당 →',r3.ok,(r3.msg||'').slice(0,50)); ok(r3.ok!==false,'이익 안의 배당은 통과'); }
    // 주가가 시장보다 크게 뒤진 상황을 만들어 재신임 부결을 확인한다 (시험용으로 1년 전 주가만 높인다)
    const dy=MM.world(G.P).dyn[c.tick]; v=MM.govView(G,c.id); step(G,Math.max(0,v.left-2)); for(let i=0;i<dy.c.length-200;i++) dy.c[i]*=3; const q=MM.govSat(G,c), f=MM.exVotes(G,c)/c.shares, sup=f+(1-f)*q.sat; step(G,4);
    console.log('   주가 부진 시: 만족도',Math.round(q.sat*100),'찬성',(sup*100).toFixed(1)+'% → 경영권',c.owner==='me'?'유지':'상실','| 감사',aud(G).length); ok((sup<0.5)===(c.owner!=='me'),'찬성 과반 미달이면 경영권 상실'); ok(sup<0.5,'시험 조건: 부결 상황'); ok(aud(G).length===0,'감사'); } } }
// [2] 경영 계약
{ const G=MM.restore(SNAP), c=MM.ensureBiz(G.P).cos.find(x=>x.listed&&x.owner==='me'), B=MM.exBids(G,c.id), i=B.bids.findIndex(b=>b.kind==='pe'), j=B.bids.findIndex(b=>b.kind==='strat'), o=MM.govCtrOffer(G,c.id,i), o2=j>=0?MM.govCtrOffer(G,c.id,j):{ok:false}, n0=nw(G), sh0=c.own;
  console.log('[2 경영 계약] 사모펀드 제안',o.ok,o.ok?'연 보수 '+jo(o.pay):o.why,'| 경쟁사 제안',o2.ok,'| 인수가',jo(B.bids[i].amt),'지분',(B.bids[i].pct*100).toFixed(1)+'%'); ok(o.ok&&!o2.ok,'사모펀드만 계약 제안');
  const r=MM.exSell(G,c.id,i,{stay:true}); console.log('   →',r.ok,(r.msg||'').slice(-60)); ok(r.ok!==false&&c.owner==='me'&&c.own===0&&c.ctr,'계약 시작: 경영은 나, 지분 0'); const n1=nw(G); console.log('   순자산',jo(n0),'→',jo(n1),'| 회사 가치 반영(내 몫)',jo(MM.wealth(G.P,G.M).biz||0));
  const blocked=['bizDividend','bizSell','exBlock','bizInject','exTender'].map(k=>[k,MM[k](G,c.id,1e8).ok===false]); console.log('   범위 밖 행동 차단',base(blocked)); ok(blocked.every(x=>x[1]),'지분·배당·매각 차단'); const s2=MM.exSell(G,c.id,0); ok(s2.ok===false,'다시 팔 수 없음');
  const pr=c.prods&&c.prods[0], m1=MM.bizMktg(G,c.id,1e8); console.log('   범위 안 행동(마케팅) →',m1.ok!==false,(m1.msg||'').slice(0,40)); ok(m1.ok!==false,'마케팅은 가능');
  const cash0=G.P.cash; step(G,253); const t=c.ctr; console.log('   1년 뒤: 받은 보수',t?jo(t.got):'-','(연 보수',jo(o.pay)+') 가계부 월 보수',jo(MM.lxBudget(G).ctr||0),'| 감사',aud(G).length,aud(G).slice(0,2).join(' / ')); ok(t&&Math.abs(t.got-o.pay)<o.pay*0.1,'1년 보수 ≈ 연 보수'); ok(aud(G).length===0,'감사');
  const S=MM.serialize(G), H=MM.restore(S), hc=MM.ensureBiz(H.P).cos.find(x=>x.id===c.id); ok(hc.ctr&&Math.abs(nw(H)-nw(G))<1,'저장·복원'); step(H,21); step(G,21); ok(Math.abs(nw(H)-nw(G))<1,'이어하기 일치');
  const R=MM.restore(S), rc=MM.ensureBiz(R.P).cos.find(x=>x.id===c.id), rr=MM.govResign(R,rc.id); console.log('   사임 →',rr.ok,'주인',rc.owner,'지분',rc.own,'| 감사',aud(R).length); ok(rr.ok&&rc.owner!=='me'&&!rc.ctr&&rc.own>0&&aud(R).length===0,'사임'); ok(!MM.exCan(R,rc.id),'사임 뒤 경영 불가');
  step(G,252*2+10); console.log('   3년 뒤: 계약',c.ctr?'진행 중':'종료','주인',c.owner,'지분',c.own,'| 회사는',c.dead?'없어짐':'계속 운영','| 마지막 기록',(c.log[c.log.length-1]||{}).m.slice(0,90),'| 감사',aud(G).length,aud(G).slice(0,2).join(' / ')); ok(!c.ctr&&c.owner!=='me'&&aud(G).length===0,'계약 종료'); ok(!MM.exCan(G,c.id),'종료 뒤 경영 불가'); }
// [3] 프리셋
{ for(const d of ['tycoon','realism','genius','wall']){ const G=MM.newGame({seed:7,camp:'free',diff:d,monthly:0}), R=MM.bizRules(G.P), c0=G.P.cash; step(G,252); console.log('[3 '+MM.DIFF[d].ko+'] 시작 자본',jo(c0),'조직',R.org,'자본조달',R.fund,'경쟁',R.comp,'연구',R.rd,'주간 AP',MM.apWeekly(G.P),'| 1년 감사',aud(G).length); ok(Math.abs(c0-MM.DIFF[d].cap)<1&&aud(G).length===0,d); const H=MM.restore(MM.serialize(G)); ok(Math.abs(nw(H)-nw(G))<1,d+' 저장'); } }
// [4] 옛 저장
{ const fs=require('fs'); for(const f of ['/tmp/old77.json','/tmp/old76.json']) if(fs.existsSync(f)){ const G=MM.restore(fs.readFileSync(f,'utf8')); const a0=aud(G).length; step(G,300); console.log('[4 옛 저장]',f,'감사',a0,'→',aud(G).length,'계약 상태',MM.ensureBiz(G.P).cos.filter(c=>c.ctr).length); ok(aud(G).length===0,'옛 저장'); } }
console.log(fail?'FAIL '+fail:'ALL OK');
