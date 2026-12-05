// INNER CIRCLE 5차: PRIVATE WEALTH — 비상장 위임(승인 · 반려 · 폐업 · 후속 · IPO·매각 회수 · 직접 운용 충돌) · 부동산 위임(매입 · 월 수익 귀속 · 매각 · 직접 매각) · 중복 집계 없음 · 위임 해제 · 저장 · 책임자 심화 · 사건 기록
// 번호: t170~t179는 INNER CIRCLE 세션 몫 (docs/PARALLEL_DEV.md §8)
const p=(process.argv[2]||require('path').join(__dirname,'../../../js'))+'/';globalThis.window=globalThis;['build','data','engine','ledger','analytics','game','drama','biz','world','talent','tech','deal','group','exit','life','estate','store','gov','academy','art','board','office-text','office','mansion','family','wealth','dialogue'].forEach(f=>{ try{ require(p+f+'.js'); }catch(e){ if(!/Cannot find module/.test(e.message)) throw e; } });
const MM=globalThis.MM, jo=v=>(v/1e8).toFixed(2)+'억'; let fail=0; const ok=(c,m)=>{ if(!c){fail++;console.log('  FAIL',m);} };
const step=(G,n)=>{ for(let i=0;i<n;i++){ if(G.P.pend) MM.decide(G,G.P.pend.def); MM.advance(G);} };
const aud=G=>MM.audit(G.P,G.M).concat(MM.lxAudit(G),MM.ofAudit(G),MM.foAudit(G),MM.pwAudit(G),MM.reAudit?MM.reAudit(G):[],MM.bizAudit?MM.bizAudit(G.P):[]);
function lv4(G){ for(const r of ['chief','wm','buyer','estate','scout','sec']){ const c=MM.ofCandidates(G).filter(x=>x.role===r)[0]; MM.ofHire(G,c.key); } MM.ofRules(G,1e9); for(let i=0;i<20;i++) G.P.office.cmds.push({id:'T'+i,k:'FIN_REPORT',st:'done',by:'x',d0:0,log:[]}); }   // 시험 준비: 완료 명령 20건을 기록으로 채움
function setup(seed,o){ o=o||{}; const G=MM.newGame({seed,camp:'free',diff:'normal',monthly:0}); MM.flow(G.P,G.M,(o.cash||1500e8)-G.P.cash); step(G,5); lv4(G); MM.foOpen(G); MM.foHire(G,MM.foCands(G).sort((a,b)=>b.sk-a.sk)[0].key); MM.foMandate(G,{strat:'balanced'}); MM.pwMandate(G,o.pw||{priv:{on:1,minScore:35}}); MM.foFund(G,o.fund||1000e8); return G; }
const approveAll=(G,f)=>{ for(const x of G.P.fo.pend.slice()) if(x.type&&(!f||f(x))) MM.foApprove(G,x.id,true); };

// [1] 비상장: 제안 → 승인(실제 privInvest) · 반려(다시 제안 안 함)
{ const G=setup(7); let seen=0, rej=null, acc=null; for(let i=0;i<300&&(!rej||!acc);i++){ step(G,1); for(const x of G.P.fo.pend.slice()) if(x.type==='priv'){ seen++; if(!rej){ rej=x; MM.foApprove(G,x.id,false); } else if(!acc){ acc=x; const n0=G.P.priv.inv.length, c0=G.P.cash; const r=MM.foApprove(G,x.id,true); ok(r.ok,'승인 실행 '+r.msg); ok(G.P.priv.inv.length===n0+1&&Math.abs(c0-G.P.cash-x.amt)<2,'실제 투자 · 현금 감소'); } } }
  ok(seen>=2,'비상장 제안 '+seen); ok(G.P.fo.pv.length>=1&&G.P.priv.inv.find(v=>v.id===acc.id2).foBy===1,'위탁 기록'); step(G,63); ok(!G.P.fo.pend.some(x=>x.type==='priv'&&x.id2===rej.id2),'반려한 거래는 다시 제안 안 함'); ok(aud(G).length===0,'감사 '+aud(G).slice(0,2)); }

// [2] 6년: 폐업 · 회수(IPO·매각) · 후속 투자 — 회수액 귀속이 엔진 기록과 일치
{ const G=setup(7,{pw:{priv:{on:1,minScore:35,auto:30e8}}}); let attr=0, eng=0; const seenDone=new Set(); for(let d=0;d<252*6;d++){ const pv0=G.P.fo.pv.map(e=>({id:e.id,name:e.name,frac:e.frac})); const c0=G.P.fo.cash; step(G,1); approveAll(G);
    for(const e of pv0) if(!G.P.priv.inv.find(v=>v.id===e.id)){ const dn=G.P.priv.done.slice().reverse().find(x=>x.name===e.name); if(dn&&!seenDone.has(e.id)){ seenDone.add(e.id); eng+=Math.round(dn.got*e.frac); } } }
  const F=G.P.fo, D=F.pvDone||[]; attr=D.reduce((s,x)=>s+x.got,0); ok(D.some(x=>x.how==='폐업'),'폐업 발생'); ok(D.some(x=>x.how==='IPO'||x.how==='매각'),'IPO·매각 회수'); ok(Math.abs(attr-eng)<=D.length*2,`회수 귀속 = 엔진 회수 × 위탁 비율 (${jo(attr)} vs ${jo(eng)})`);
  ok(F.log.some(x=>/후속 투자: /.test(x.m)),'후속 투자 실행'); ok(aud(G).length===0,'6년 감사 '+aud(G).slice(0,2));
  console.log(`[2] 6년 비상장: 투자 ${D.length+F.pv.length}건, 회수 ${D.filter(x=>x.how!=='폐업').length} · 폐업 ${D.filter(x=>x.how==='폐업').length}, 원가 ${jo(D.reduce((s,x)=>s+x.cost,0))} → 회수 ${jo(attr)}`); }

// [3] 직접 운용 충돌: 위탁 투자에 플레이어가 직접 후속 투자 → 위탁 비율이 줄고, 회수 때 나머지는 직접 몫
{ const G=setup(12,{pw:{priv:{on:1,minScore:30,auto:30e8,follow:0}}}); let hit=null; for(let d=0;d<252*4&&!hit;d++){ step(G,1); const e=G.P.fo.pv.find(e=>{ const iv=G.P.priv.inv.find(v=>v.id===e.id); return iv&&iv.fo&&G.M.day<=iv.fo.until; }); if(e){ const iv=G.P.priv.inv.find(v=>v.id===e.id); const r=MM.privFollow(G,iv.id,Math.min(iv.fo.max,1e8)); if(r.ok) hit=e; } }
  ok(!!hit,'직접 후속 투자 실행'); if(hit){ step(G,1); ok(hit.frac<1&&hit.frac>0,`위탁 비율 ${hit.frac.toFixed(3)}`); const iv=G.P.priv.inv.find(v=>v.id===hit.id); ok(Math.abs(MM.pwPrivVal(G)-G.P.fo.pv.reduce((s,e)=>{const v=G.P.priv.inv.find(x=>x.id===e.id);return s+(v?v.stake*v.val*e.frac:0);},0))<1,'위탁 몫 계산'); }
  /* 중복 집계 없음: 순자산의 비상장 값 = 엔진 값 그대로, 위탁 몫은 그 일부 */
  const w=MM.wealth(G.P,G.M), privAll=G.P.priv.inv.reduce((s,i)=>s+i.stake*i.val,0); ok(MM.pwPrivVal(G)<=privAll+1,'위탁 비상장 ≤ 전체 비상장'); ok(Math.abs((w.priv||privAll)-privAll)<1,'순자산의 비상장 = 엔진 합계 (위탁 표시로 늘지 않음)'); ok(aud(G).length===0,'감사'); }

// [4] 부동산: 매입 제안 → 승인(실제 reBuy) → 월 순수익 귀속 = 엔진 공식 → 직접 매각 감지 · 주거와 분리
{ const G=setup(9,{pw:{re:{on:1,minYld:3,ltv:0.3}}}); MM.lxBuyHome(G,'mansion',true); const homes=G.P.lx.props.length; let bought=null; for(let d=0;d<200&&!bought;d++){ step(G,1); for(const x of G.P.fo.pend.slice()) if(x.type==='reBuy'){ const r=MM.foApprove(G,x.id,true); ok(r.ok,'매입 '+r.msg); bought=G.P.fo.re[0]; } }
  ok(!!bought,'부동산 매입'); const pr=G.P.re.props.find(p=>p.id===bought.id); ok(!!pr&&pr.debt>0,'대출 30% 실행');
  const S=G.P.re; let eng=0; const e0=bought.inc||0; MM.pwMandate(G,{re:{on:0}}); for(let d=0;d<252;d++){ const l0=S.led.length; step(G,1); if(S.led.length>l0) eng+=S.led[S.led.length-1].net; } const attr=(G.P.fo.re[0].inc||0)-e0; ok(S.props.length===1&&Math.abs(attr-eng)<=12,`월 순수익 귀속 = 엔진 결산 (${jo(attr)} vs ${jo(eng)})`);
  ok(G.P.lx.props.length===homes,'주거용 집은 그대로'); console.log(`[4] 1년 부동산 순수익: 엔진 결산 ${jo(eng)} · 위탁 귀속 ${jo(attr)} `);
  const rid=G.P.fo.re[0]&&G.P.fo.re[0].id; if(rid){ const c0=G.P.fo.cash; MM.reSell(G,rid); step(G,1); ok(!G.P.fo.re.some(e=>e.id===rid),'직접 매각 → 위탁에서 빠짐'); ok(G.P.fo.cash>c0,'매각 대금 귀속'); }
  ok(aud(G).length===0,'감사 '+aud(G).slice(0,2)); }

// [5] 위임 해제 (비상장·건물 포함) · [6] 저장 복원
{ const G=setup(7,{pw:{priv:{on:1,minScore:30,auto:30e8},re:{on:1,minYld:3,auto:100e8}}}); step(G,252); const nP=G.P.fo.pv.length, nR=G.P.fo.re.length; ok(nP>0&&nR>0,`비상장 ${nP} · 건물 ${nR}`);
  const G2=MM.restore(MM.serialize(G)); step(G,120); step(G2,120); ok(JSON.stringify(G.P.fo)===JSON.stringify(G2.P.fo)&&G.P.cash===G2.P.cash&&JSON.stringify(G.P.icev)===JSON.stringify(G2.P.icev),'저장 → 복원 후 120일 일치');
  const invN=G.P.priv.inv.length, reN=G.P.re.props.length, r=MM.foRevoke(G,'keep'); ok(r.ok&&/직접 보유/.test(r.msg),'해제 '+r.msg); ok(G.P.priv.inv.length===invN&&G.P.re.props.length===reN&&!G.P.fo.pv.length&&!G.P.fo.re.length,'보유는 그대로 직접 보유');
  if(!G.P.fo.mgr) MM.foHire(G,MM.foCands(G).filter(c=>!c.taken)[0].key);   // 책임자가 이직 제안에 답이 없어 떠났을 수 있다
  const rf=MM.foFund(G,200e8); step(G,63); const r2=MM.foRevoke(G,'sell'); ok(r2.ok,'해제(매도) '+r2.msg+' / '+rf.msg); ok(aud(G).length===0,'감사 '+aud(G).slice(0,2)); }

// [7] 책임자 심화: 성과 보수 공식 · 연봉 협상 · 이직 제안 · 사직 · 은퇴
{ const G=setup(5); const b=MM.pwBonusCalc(G,{ret:0.2,bench:0.1,mdd:0.25,fees:1e8,sal:9e8,nav:1000e8}); ok(Math.abs(b.score-(0.1-0.05-0.01))<1e-9&&b.amt===Math.min(Math.round(0.04*1000e8*0.1),G.P.fo.mgr.pay*2),'성과 보수 = (초과수익 − 낙폭 벌점 − 비용) × 위탁 10%, 상한 연봉 2배');
  const b2=MM.pwBonusCalc(G,{ret:-0.1,bench:-0.2,mdd:0.1,fees:0,sal:5e8,nav:1000e8}); ok(b2.amt>0,'손실이어도 시장을 이기면 보수');
  step(G,252*2+30); const m=G.P.fo.mgr; ok(m&&m.yr.length>=2,'연간 평가 2회'); ok(G.P.icev.list.some(e=>e.kind==='fo.bonus')||m.yr.some(y=>y.bonus===0),'보수 지급 또는 없음 기록');
  G.P.fo.ask={d:G.M.day,until:G.M.day+21,pay:m.pay*1.1,pct:10}; const s0=m.sat; MM.pwRaise(G,false); ok(m.sat<s0,'인상 거절 → 만족도 하락');
  m.offer={who:'시험 운용사',pay:m.pay*1.4,until:G.M.day+21}; const p0=m.pay; MM.pwOffer(G,true); ok(m.pay>p0&&!m.offer,'이직 제안 맞춤');
  m.sat=10; step(G,25); ok(!G.P.fo.mgr&&G.P.fo.past.some(x=>/사직/.test(x.why)),'만족도 낮으면 사직');
  MM.foHire(G,MM.foCands(G).filter(c=>!c.taken)[0].key); G.P.fo.mgr.age=80; step(G,25); ok(!G.P.fo.mgr&&G.P.fo.past.some(x=>x.why==='은퇴'),'은퇴'); ok(aud(G).length===0,'감사'); }

// [8] 사건 기록: 경제 엔진이 쓴 사건만 (문장 없음) · 비서실 사건 포함
{ const G=setup(7,{pw:{priv:{on:1,minScore:30}}}); step(G,63); const L=G.P.icev.list; ok(L.length>0&&L.every(e=>MM.IC_EV_KINDS.includes(e.kind)),'정의된 종류만'); ok(L.every(e=>!('text' in e)&&!('line' in e)),'문장 필드 없음'); ok(L.some(e=>e.kind.startsWith('of.')),'비서실 사건'); ok(L.some(e=>e.kind.startsWith('fo.')),'패밀리오피스 사건'); ok(MM.icEvents(G,L[0].id).length===L.length-1,'이후 사건 조회'); }

console.log(fail?`FAIL ${fail}`:'ALL PASS'); process.exit(fail?1:0);
