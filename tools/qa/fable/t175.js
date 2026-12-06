// INNER CIRCLE 6차: 운용 책임자 연봉 등급 · 최소 희망 연봉 · 최소 운용 규모 · 계약·위약금 · 비용 전/후 수익 · 교체 후 비용 보존 · 메신저 연동(MM.icAction) 재검증 · 저장 복원
// 번호: t170~t179는 INNER CIRCLE 세션 몫 (docs/PARALLEL_DEV.md §8)
const p=(process.argv[2]||require('path').join(__dirname,'../../../js'))+'/';globalThis.window=globalThis;['build','data','engine','ledger','analytics','game','drama','biz','world','talent','tech','deal','group','exit','life','estate','store','gov','academy','art','board','office-text','office','mansion','family','wealth','dialogue'].forEach(f=>{ try{ require(p+f+'.js'); }catch(e){ if(!/Cannot find module/.test(e.message)) throw e; } });
const MM=globalThis.MM; let fail=0; const ok=(c,m)=>{ if(!c){fail++;console.log('  FAIL',m);} };
const step=(G,n)=>{ for(let i=0;i<n;i++){ if(G.P.pend) MM.decide(G,G.P.pend.def); MM.advance(G);} };
const aud=G=>MM.audit(G.P,G.M).concat(MM.lxAudit(G),MM.ofAudit(G),MM.foAudit(G),MM.pwAudit(G),MM.reAudit?MM.reAudit(G):[]);
function lv4(G){ for(const r of ['chief','wm','buyer','estate','scout','sec']){ const c=MM.ofCandidates(G).filter(x=>x.role===r)[0]; MM.ofHire(G,c.key); } MM.ofRules(G,1e9); for(let i=0;i<20;i++) G.P.office.cmds.push({id:'T'+i,k:'FIN_REPORT',st:'done',by:'x',d0:0,log:[]}); }
function base(seed,cash){ const G=MM.newGame({seed,camp:'free',diff:'normal',monthly:0}); MM.flow(G.P,G.M,cash-G.P.cash); step(G,5); lv4(G); MM.foOpen(G); return G; }
const hireBest=G=>{ const c=MM.foCands(G).filter(c=>!c.small).sort((a,b)=>b.sk-a.sk)[0]; return MM.foHire(G,c.key); };
const ev=(G,k)=>MM.icEvents(G).filter(e=>e.kind===k);

// [1] 등급 · 연봉 범위 · AUM 할증 · 최소 희망
{ const G=base(7,3000e8), cnt={}; let bad=0, n=0;
  for(let q=0;q<40;q++){ G.P.fo.cand=null; G.P.fo.d0=G.M.day-63*q; for(const c of MM.foCands(G)){ n++; const g=MM.FO_GRADES.find(x=>x[0]===c.grade); cnt[c.grade]=(cnt[c.grade]||0)+1;
    if(!(c.sk>=g[1]&&c.sk<=g[2])) bad++; if(!(c.base>=g[3]*0.999&&c.base<=g[4]*1.001)) bad++; if(Math.abs(c.ask-Math.round(c.base*MM.foAumMul(c.aum)/1e6)*1e6)>1) bad++; if(Math.abs(c.floor-Math.round(c.ask*0.85/1e6)*1e6)>1) bad++; if(!(c.term>=2&&c.sevM>=3)) bad++; } }
  G.P.fo.d0=G.M.day; G.P.fo.cand=null;
  ok(bad===0,'후보 필드 범위 위반 '+bad); ok(cnt.C>cnt.S&&(cnt.SSS||0)<cnt.A,'희귀 등급일수록 드묾 '+JSON.stringify(cnt));
  ok(MM.foAumMul(1e10)===1&&MM.foAumMul(1e12)>1.25&&MM.foAumMul(1e15)<=1.6,'AUM 할증 1 ~ 1.6배');
  console.log(`[1] 후보 ${n}명 등급 분포 ${JSON.stringify(cnt)}`); }

// [2] 최소 희망 미달 거절 · 제시액 선임 · 최소 운용 규모
{ const G=base(12,3000e8), c=MM.foCands(G)[0];
  let r=MM.foHire(G,c.key,c.floor-1e6); ok(!r.ok&&!G.P.fo.mgr,'최소 희망 미달 → 결렬');
  r=MM.foHire(G,c.key,c.floor); ok(r.ok&&G.P.fo.mgr.pay===c.floor&&G.P.fo.mgr.sat===50,'최소 희망으로 선임(만족도 낮음)');
  ok(G.P.fo.mgr.contract&&G.P.fo.mgr.contract.end===G.M.day+252*c.term,'계약 기간');
  const S=base(5,50e8), x={key:'x',sk:95,base:20e8}, a=MM.foAsk(S,x); ok(a.small&&a.minAum===1e11,'SSS는 1,000억 미만을 맡지 않음');
  const sg=base(5,50e8); let hit=null; for(let q=0;q<80&&!hit;q++){ sg.P.fo.cand=null; sg.P.fo.d0=sg.M.day-63*q; hit=MM.foCands(sg).find(c=>c.small); } if(hit){ /* 7차: 규모 미달은 금지가 아니라 인재의 판단 — 허세형은 거절, 나머지는 깎아 주지 않음 */
    ok(hit.floor===hit.ask,'규모가 작으면 최소 희망 = 희망 연봉'); const showoff=hit.persona==='showoff'; const r1=MM.foHire(sg,hit.key,hit.ask-1e6); ok(!r1.ok,'깎으면 결렬');
    const r2=MM.foHire(sg,hit.key); if(showoff) ok(!r2.ok&&/규모/.test(r2.msg),'허세형은 거절 '+r2.msg); else ok(r2.ok&&sg.P.fo.mgr.pay===hit.ask,'희망 연봉 전액이면 합류 '+r2.msg); ok(hit.warn==='heavy','연봉/위탁 5% 넘으면 경고 '+hit.warn); } else ok(false,'SS·SSS 후보 없음');
  { const x={key:'y',sk:95,base:20e8,persona:'showoff',name:'허세'}, a2=MM.foAsk(S,x); ok(a2.refuse,'허세형 SSS는 작은 규모 거절'); } }

// [3] 계약 중 해임 위약금 · 만료 후 해임은 위약금 없음 · 교체 후 누적 비용 보존
{ const G=base(9,1500e8); hireBest(G); MM.foMandate(G,{strat:'balanced'}); MM.foFund(G,1000e8); step(G,63); const F=G.P.fo, m=F.mgr, sal0=F.sal, c0=G.P.cash, exp=Math.round(m.pay/12*m.contract.sevM);
  MM.foFire(G,'교체'); ok(F.sevT===exp&&F.sal-sal0===exp,`위약금 ${exp/1e8}억 = 연봉/12 × ${m.contract.sevM}`); ok(F.past.slice(-1)[0].sev===exp&&F.past.slice(-1)[0].paid>0,'전임 지급 기록 보존');
  const salT=F.salT, fees=F.fees; hireBest(G); step(G,42); ok(F.salT>=salT&&F.fees>=fees&&F.sevT===exp,'교체 후 누적 인건비·수수료·위약금 유지');
  const m2=F.mgr; m2.contract.end=G.M.day-1; const s1=F.sevT; MM.foFire(G,'해임'); ok(F.sevT===s1,'계약 만료 후 해임은 위약금 없음'); ok(aud(G).length===0,'감사 '+aud(G).slice(0,2)); }

// [4] 보고서: 비용 전/후 수익 분리
{ const G=base(21,1500e8); hireBest(G); MM.foMandate(G,{strat:'growth'}); MM.foFund(G,800e8); step(G,252); const R=G.P.fo.reps.m.slice(-1)[0];
  ok(R&&R.retG!=null&&R.cost>0,'월간 보고서 총수익·비용'); ok(R.retG>=R.ret-1e-9,`비용 전 ≥ 비용 후 (${(R.retG*100).toFixed(2)}% / ${(R.ret*100).toFixed(2)}%)`); }

// [5] 메신저 연동: 결재 요청 사건 → icAction 승인 1회만 실행 · 화면 승인 시 사건 처리 표시 · 권한 변경 · 해제 · 잔액 부족
{ const G=base(7,1500e8); hireBest(G); MM.foMandate(G,{strat:'balanced',autoLim:5e8}); MM.foFund(G,1000e8); for(let i=0;i<30&&ev(G,'fo.trade.ask').length<3;i++) step(G,1);
  const asks=ev(G,'fo.trade.ask'), F=G.P.fo; ok(asks.length>=3,'결재 요청 사건 '+asks.length); ok(asks.every(e=>e.data.pid&&e.data.act.includes('approve')&&e.who&&e.who.persona),'사건에 pid·응답·인물 성향');
  const e1=asks[0], c0=Object.keys(F.pos).length, cash0=F.cash; let r=MM.icAction(G,e1.id,'approve'); ok(r.ok,'메신저 승인 '+r.msg); ok(e1.done&&e1.done.by==='messenger','처리 표시');
  const cash1=F.cash; r=MM.icAction(G,e1.id,'approve'); ok(!r.ok&&F.cash===cash1,'중복 승인 차단');
  ok(!MM.foApprove(G,e1.data.pid,true).ok&&F.cash===cash1,'화면에서 같은 결재 재실행 불가');
  const e2=asks[1]; r=MM.foApprove(G,e2.data.pid,false); ok(r.ok&&e2.done&&e2.done.by==='screen','화면 반려 → 사건 처리 표시'); r=MM.icAction(G,e2.id,'approve'); ok(!r.ok,'화면 처리 후 메신저 실행 불가');
  const e3=asks[2], cl=G.M.assets[e3.data.sym].cls; MM.foMandate(G,{allow:{stock:0,etf:0,bond:0}}); F.man.allow={stock:0,etf:0,bond:0}; const c3=F.cash; r=MM.icAction(G,e3.id,'approve'); ok(!r.ok&&F.cash===c3,`권한 변경 후 승인 차단(${cl}) `+r.msg);
  r=MM.icAction(G,e3.id,'approve'); ok(!r.ok,'사라진 결재는 만료 처리'); ok(e3.done&&e3.done.act==='expired','만료 표시');
  r=MM.icAction(G,e1.id,'reject'); ok(!r.ok,'처리 끝난 사건'); r=MM.icAction(G,999999,'approve'); ok(!r.ok,'없는 사건');
  F.man.allow={stock:1,etf:1,bond:1}; MM.foMandate(G,{autoLim:1e8}); for(let i=0;i<40&&!F.pend.some(x=>x.side==='buy');i++) step(G,1); const pb=F.pend.find(x=>x.side==='buy');
  if(pb){ const e4=ev(G,'fo.trade.ask').find(e=>e.data.pid===pb.id); const save=F.cash; F.cash=F.man.minCash; r=MM.icAction(G,e4.id,'approve'); ok(!r.ok,'잔액 부족 승인 실패 '+r.msg); F.cash=save; ok(!e4.done||e4.done.act!=='approve','실패한 승인은 처리 완료로 표시 안 함'); } else ok(false,'매수 결재 없음');
  ok(aud(G).length===0,'감사 '+aud(G).slice(0,2)); }

// [6] 인상 요청 · 이직 제안 · 전략 제안 → icAction
{ const G=base(7,1500e8); hireBest(G); MM.foMandate(G,{strat:'balanced'}); MM.foFund(G,1000e8); const F=G.P.fo, m=F.mgr; let got={raise:0,offer:0,strat:0}; m.pay=Math.round(m.pay*0.5/1e6)*1e6; m.contract.end=G.M.day+30;   /* 8차: 판의 우연에 기대지 않게 — 계약 만료(엔진의 재계약 경로)로 인상 요청을 반드시 만든다 */
  for(let d=0;d<252*6&&F.mgr&&!(got.raise&&got.offer&&got.strat);d++){ step(G,1); if(!F.mgr) break;
    if(F.ask&&F.ask.ev&&!got.raise){ const p0=F.mgr.pay, want=F.ask.pay; const r=MM.icAction(G,F.ask.ev,'accept'); ok(r.ok&&F.mgr.pay===want&&want>p0,'인상 수락 '+r.msg); got.raise=1; }
    else if(F.ask&&F.ask.ev) MM.icAction(G,F.ask.ev,'decline');
    if(F.mgr&&F.mgr.offer&&F.mgr.offer.ev&&!got.offer){ const o=F.mgr.offer; const r=MM.icAction(G,o.ev,'match'); ok(r.ok&&F.mgr.pay===o.pay,'이직 제안 맞춤 '+r.msg); got.offer=1; }
    if(F.sugg&&!F.sugg.done&&F.sugg.ev&&!got.strat){ const to=F.sugg.to; const r=MM.icAction(G,F.sugg.ev,'accept'); ok(r.ok&&F.man.strat===to,'전략 제안 수락 '+r.msg); got.strat=1; }
    if(F.mgr) F.mgr.sat=Math.max(F.mgr.sat,55); }
  ok(got.raise,'인상 요청 발생'); ok(got.strat,'전략 제안 발생'); console.log(`[6] 6년: 인상 ${got.raise} · 이직 제안 ${got.offer} · 전략 제안 ${got.strat} · 성향 ${m.persona}`);
  const kinds=new Set(MM.icEvents(G).map(e=>e.kind)); ok([...kinds].every(k=>MM.IC_EV_KINDS.includes(k)),'등록된 사건 종류만 '+[...kinds].filter(k=>!MM.IC_EV_KINDS.includes(k)));
  ok(MM.icEvents(G).every(e=>!e.text&&!e.msg),'사건에 문장 없음 (대사는 대사 엔진 몫)');
  ok(aud(G).length===0,'감사 '+aud(G).slice(0,2)); }

// [7] 저장 · 복원: 계약 · 비용 · 사건 상태 유지 후 같은 결과
{ const G=base(33,1500e8); hireBest(G); MM.foFund(G,600e8); step(G,130); const G2=MM.restore(MM.serialize(G)); { ok(JSON.stringify(G2.P.fo.mgr.contract)===JSON.stringify(G.P.fo.mgr.contract)&&G2.P.fo.salT===G.P.fo.salT,'계약·누적 인건비 복원'); step(G,63); step(G2,63); ok(JSON.stringify(G.P.fo)===JSON.stringify(G2.P.fo)&&JSON.stringify(G.P.icev)===JSON.stringify(G2.P.icev),'복원 후 63일 일치'); } }

console.log(fail?`FAIL ${fail}`:'ALL PASS'); process.exit(fail?1:0);
