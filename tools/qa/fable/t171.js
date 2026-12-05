// INNER CIRCLE 2차 (t170은 1차 검증 — 다른 세션 작성, 보존): 비서실 명령 11종 · 위임 결재 · 집사 절감 · 교수 영입 · 특허 기술 이전 · 지배구조 점검 · 인수 대상 조사 성공 경로 · 감사 · 저장
const p=(process.argv[2]||require('path').join(__dirname,'../../../js'))+'/';globalThis.window=globalThis;['build','data','engine','ledger','analytics','game','drama','biz','world','talent','tech','deal','group','exit','life','estate','store','gov','academy','art','board','office-text','office'].forEach(f=>{ try{ require(p+f+'.js'); }catch(e){ if(!/Cannot find module/.test(e.message)) throw e; } });
const MM=globalThis.MM, jo=v=>Math.abs(v)>=1e12?(v/1e12).toFixed(2)+'조':(v/1e8).toFixed(1)+'억'; let fail=0; const ok=(c,m)=>{ if(!c){fail++;console.log('  FAIL',m);} };
const ceo=ab=>({name:'대표',age:45,ab,sal:2e8,trait:'loyal',q:0,ask:0});
const aud=G=>MM.audit(G.P,G.M).concat(MM.bizAudit(G.P),MM.talAudit(G),MM.lxAudit(G),MM.acAudit?MM.acAudit(G):[],MM.ofAudit(G),MM.govAudit?MM.govAudit(G):[]);
const step=(G,n)=>{ for(let i=0;i<n;i++){ if(G.P.pend) MM.decide(G,G.P.pend.def); MM.advance(G);} };
const hire=(G,role)=>{ const c=MM.ofCandidates(G).filter(x=>x.role===role&&!x.taken).sort((a,b)=>b.sk-a.sk)[0]; return MM.ofHire(G,c.key); };
const run=(G,k,o,n)=>{ const r=MM.ofOrder(G,k,o||{}); if(!r.ok) return {r}; const c=G.P.office.cmds[G.P.office.cmds.length-1]; for(let i=0;i<(n||40)&&!['done','fail','cancel','wait'].includes(c.st);i++) step(G,1); return {r,c}; };
const runOk=(G,k,o,tries)=>{ let x; for(let t=0;t<(tries||6);t++){ x=run(G,k,o); if(x.c&&x.c.st!=='fail') return x; } return x; };

// [1] 집사: 대저택 관리비를 줄이고, 줄인 만큼 개인 현금으로 돌아온다
{ const G=MM.newGame({seed:31,camp:'free',diff:'normal',monthly:0}); MM.flow(G.P,G.M,800e8-G.P.cash); step(G,5);
  const h=MM.lxBuyHome(G,'mansion',true); ok(h.ok,'대저택 매입 '+(h.msg||'')); const b=MM.lxBudget(G); ok(b.fee>0||b.keep>0,'관리비 존재');
  ok(hire(G,'butler').ok,'집사 고용'); const s=G.P.office.staff[0]; step(G,21*6); ok(s.saved>0,'집사 절감 > 0'); ok(MM.ofAudit(G).length===0,'비서실 장부 '+MM.ofAudit(G));
  const exp=(b.keep+b.fee)*(0.04+0.08*s.sk/100)*(s.trait==='MASTER_BUTLER'?2:1)*6; ok(Math.abs(s.saved-exp)/exp<0.35,`절감액이 공식과 맞음 ${jo(s.saved)} ≈ ${jo(exp)}`);
  console.log(`[1] 집사 ${s.name}(능력 ${Math.round(s.sk)}) · 6개월 절감 ${jo(s.saved)} · 월 관리비 ${jo(b.keep+b.fee)}`); }

// [2] 교수 영입 · 특허 기술 이전 (학술 고문) — 대학 기금에서 나간다
{ const G=MM.newGame({seed:23,camp:'free',diff:'normal',monthly:0}); MM.flow(G.P,G.M,6000e8-G.P.cash); step(G,21);
  MM.ofState(G); ok(MM.ofCanRun(G,'PROF_SCOUT').ok===false,'직원 없으면 불가'); ok(hire(G,'acad').ok&&hire(G,'chief').ok&&hire(G,'scout').ok,'고용');
  ok(/대학/.test(MM.ofCanRun(G,'PROF_SCOUT').why),'대학 없으면 불가: '+MM.ofCanRun(G,'PROF_SCOUT').why);
  MM.acFound(G,'가온대학교',1500e8); for(const k in MM.AC_DEPTS) MM.acDept(G,k); for(const t of MM.talents(G.P).filter(t=>!t.emp&&!t.gone&&t.age>=28).slice(0,10)) t.known=2;
  const f0=G.P.ac.fund, x=runOk(G,'PROF_SCOUT',{budget:20e8,ask:true}); ok(x.c&&x.c.st==='wait','교수 영입 결재 대기 '+(x.c&&x.c.res));
  if(x.c&&x.c.st==='wait'){ const id=x.c.plan.prof.id, a=MM.ofApprove(G,x.c.id,true); ok(a.ok,'승인 → 임용 '+a.msg); ok(G.P.ac.profs.some(t=>t.id===id)&&!MM.talById(G.P,id),'시장에서 대학으로 같은 ID로 이동'); console.log('[2] '+a.msg); }
  for(const c of MM.acProfCands(G).slice(0,8)) MM.acProfHire(G,c.t.id); for(const dk in MM.AC_DEPTS){ const r=MM.acProjStart(G,dk,30e8); if(!r.ok) console.log('    연구 시작 안 됨',dk,r.msg); }
  step(G,252*2); const pats=G.P.ac.pats.filter(p=>p.st==='new'); console.log(`    2년 뒤 새 특허 ${pats.length}건 · 그중 가치 있음 ${pats.filter(p=>p.val>0).length}건`);
  if(pats.some(p=>p.val>0)){ const y=runOk(G,'PATENT_SCAN',{ask:true}); ok(y.c&&(y.c.st==='wait'||y.c.st==='fail'),'특허 조사 결과'); if(y.c&&y.c.st==='wait'){ const f1=G.P.ac.fund, a=MM.ofApprove(G,y.c.id,true); ok(G.P.ac.fund<=f1-2e8+1,'추진비 2억 대학 기금'); console.log('    특허: '+(a.msg||'')); } }
  else console.log('    (가치 있는 새 특허가 없어 기술 이전 경로는 이 시드에서 시험 안 됨)');
  ok(aud(G).length===0,'감사 '+aud(G).slice(0,3)); }

// [3] 지배구조 점검 (법률고문) — 상장한 내 회사
{ const G=MM.newGame({seed:13,camp:'free',diff:'normal',monthly:0}); MM.flow(G.P,G.M,900e8-G.P.cash); step(G,21);
  const c=MM.bizFound(G,{mk:'soft',name:'상장사13',tick:'L13',cap:300e8}).c; c.execs.CEO=ceo(85); MM.autoSet(G,c.id,{on:true,goal:'growth',perm:{price:1,mktg:1,dev:1,capex:1,hire:1,cut:1,debt:0,raise:0,div:0,res:0,repay:1},minCash:3e8,maxSpend:30e8,maxRD:30e8,maxLev:0});
  for(let m=0;m<140&&!c.listed;m++){ step(G,21); if(!c.ipo&&!c.listed&&MM.bizIpoCheck(c).ok) MM.bizIpoStart(G,c.id,0.2,0); if(c.ipo&&c.ipo.st==='book') MM.bizIpoPrice(G,c.id,0.9); }
  ok(!!c.listed,'상장'); if(c.listed){ step(G,40); ok(hire(G,'legal').ok,'법률고문 고용'); const x=runOk(G,'GOV_CHECK'); ok(x.c&&x.c.st==='done'&&x.c.plan.gov.rows.length===1,'지배구조 보고서');
    if(x.c&&x.c.plan&&x.c.plan.gov){ const g=x.c.plan.gov.rows[0], v=MM.govView(G,c.id); console.log(`[3] ${g.name}: 내 의결권 ${(g.mine*100).toFixed(1)}% · 찬성 전망 ${(g.sup*100).toFixed(1)}% (실제 ${(v.sup*100).toFixed(1)}%) · 다음 주총 ${g.left}거래일`); ok(Math.abs(g.sup-v.sup)<=0.16,'전망 오차 범위'); }
    // [4] 인수 대상 조사 성공 경로: 같은 회사를 인수 주체로
    ok(hire(G,'chief').ok,'비서실장'); const L=MM.maList(G).filter(x=>(x.t==='co'||x.t==='npc')&&x.val>0&&!x.sick); const y=runOk(G,'MA_SCAN');
    if(L.length){ ok(y.c&&y.c.st==='done'&&y.c.plan.ma.length>0,'인수 대상 보고서'); console.log(`[4] 인수 대상 ${L.length}곳 중 보고 ${y.c&&y.c.plan&&y.c.plan.ma?y.c.plan.ma.length:0}곳: `+(y.c&&y.c.plan&&y.c.plan.ma?y.c.plan.ma.slice(0,3).map(m=>m.name+' '+jo(m.val)).join(' / '):'')); }
    else console.log('[4] 이 시점 인수 대상 0곳 — 성공 경로 미확인');
    ok(aud(G).length===0,'감사 '+aud(G).slice(0,3)); } }

// [5] 1차 명령 회귀 + 위임 결재 + 저장 복원
{ const G=MM.newGame({seed:7,camp:'free',diff:'normal',monthly:0}); MM.flow(G.P,G.M,5e11-G.P.cash); for(const r of ['chief','wm','buyer','estate','scout','sec']) hire(G,r); MM.ofRules(G,3e9);
  for(const [k,o] of [['FIN_REPORT',{}],['LUX_BUY',{budget:2e9}],['RE_SCOUT',{budget:2e11}],['INVEST_SCAN',{}],['BIZ_SCAN',{budget:1e9}],['TALENT',{}]]) MM.ofOrder(G,k,o);
  step(G,30); for(const c of G.P.office.cmds) if(c.st==='wait') MM.ofApprove(G,c.id,true); const st={}; for(const c of G.P.office.cmds) st[c.st]=(st[c.st]||0)+1; console.log('[5] 1차 명령 6건:',JSON.stringify(st));
  ok(G.P.office.cmds.every(c=>['done','fail'].includes(c.st)),'모두 끝남'); const S=MM.serialize(G), G2=MM.restore(S); step(G,40); step(G2,40); ok(JSON.stringify(G.P.office)===JSON.stringify(G2.P.office)&&G.P.cash===G2.P.cash,'저장 → 복원 후 40일 결과 일치'); ok(aud(G).length===0,'감사 '+aud(G).slice(0,3)); }

console.log(fail?`FAIL ${fail}`:'ALL PASS'); process.exit(fail?1:0);
