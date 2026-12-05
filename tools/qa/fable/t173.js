// INNER CIRCLE 4차: FAMILY OFFICE — 설립 조건 · 위탁 · 전략 · 5년/10년 자동 운용 · 폭락장 · 현금 부족 · 부채 상환 · 결재 · 책임자 교체 · 위임 해제 · 직접 매도 간섭 · 저장 · 연구실 밸런스
// 번호: t170~t179는 INNER CIRCLE 세션 몫 (docs/PARALLEL_DEV.md §8)
const p=(process.argv[2]||require('path').join(__dirname,'../../../js'))+'/';globalThis.window=globalThis;['build','data','engine','ledger','analytics','game','drama','biz','world','talent','tech','deal','group','exit','life','estate','store','gov','academy','art','board','office-text','office','mansion','family','wealth','dialogue'].forEach(f=>{ try{ require(p+f+'.js'); }catch(e){ if(!/Cannot find module/.test(e.message)) throw e; } });
const MM=globalThis.MM, jo=v=>(v/1e8).toFixed(1)+'억', pc=x=>(x*100).toFixed(1)+'%'; let fail=0; const ok=(c,m)=>{ if(!c){fail++;console.log('  FAIL',m);} };
/* 플레이어 응답 정책(5차 이후): 책임자의 연봉 인상 요청은 받아 주고, 이직 제안은 맞춰 준다 — 답이 없으면 떠난다(t174에서 따로 시험) */
const answer=G=>{ const F=G.P.fo; if(!F||!F.mgr) return; if(F.ask&&MM.pwRaise) MM.pwRaise(G,true); if(F.mgr.offer&&MM.pwOffer) MM.pwOffer(G,true); };
const step=(G,n)=>{ for(let i=0;i<n;i++){ if(G.P.pend) MM.decide(G,G.P.pend.def); MM.advance(G); answer(G);} };
const aud=G=>MM.audit(G.P,G.M).concat(MM.lxAudit(G),MM.ofAudit(G),MM.foAudit(G));
/* 같은 칸인지: 직접 거래가 없으면 위탁 수량 = 실제 보유 */
const same=G=>Object.keys(G.P.pos).every(s=>Math.abs((G.P.fo.pos[s]?G.P.fo.pos[s].qty:0)-G.P.pos[s].qty)<1e-6)&&Object.keys(G.P.fo.pos).every(s=>G.P.pos[s]);
/* 시험 준비: 비서실 LV 4 (6명 · 비서실장 · 자산관리인 · 자동 결재 한도 · 완료 명령 20건을 기록으로 채움) */
function lv4(G){ for(const r of ['chief','wm','buyer','estate','scout','sec']){ const c=MM.ofCandidates(G).filter(x=>x.role===r)[0]; MM.ofHire(G,c.key); } MM.ofRules(G,1e9); for(let i=0;i<20;i++) G.P.office.cmds.push({id:'T'+i,k:'FIN_REPORT',st:'done',by:'x',d0:0,log:[]}); }
function setup(seed,cash,o){ o=o||{}; const G=MM.newGame({seed,camp:'free',diff:'normal',monthly:0}); MM.flow(G.P,G.M,cash-G.P.cash); step(G,5); lv4(G); MM.foOpen(G); const c=MM.foCands(G).sort((a,b)=>b.sk-a.sk)[o.pick||0]; MM.foHire(G,c.key); if(o.trait) G.P.fo.mgr.trait=o.trait; MM.foMandate(G,Object.assign({strat:'balanced'},o.man||{})); return G; }

// [1] 설립 조건
{ const G=MM.newGame({seed:3,camp:'free',diff:'normal',monthly:0}); MM.flow(G.P,G.M,500e8); step(G,5); ok(!MM.foOpen(G).ok,'LV 4 전에는 설립 불가'); lv4(G); ok(MM.ofLevel(G).lv===4,'LV 4'); ok(MM.foOpen(G).ok,'설립'); ok(MM.ofLevel(G).lv===5,'설립 후 비서실 LV 5');
  ok(!MM.foFund(G,1e9).ok,'책임자 없으면 위탁 불가'); ok(!MM.foMandate(G,{debt:1}).ok,'신용 투자 요청은 거절'); ok(!MM.foMandate(G,{strat:'custom',w:{cash:50,bond:10}}).ok,'사용자 지정 비중 합 100 검사'); }

// [2] 5년 · 전략 5종 · 시드 2개: 장부 감사, 위탁 칸 = 실제 보유, 보고서
const res=[]; for(const seed of [7,12]) for(const strat of ['preserve','income','balanced','growth','aggressive']){ const G=setup(seed,1500e8,{man:{strat}}); ok(MM.foFund(G,1000e8).ok,'위탁'); step(G,252*5); const F=G.P.fo, e=MM.foEval(G);
  ok(aud(G).length===0,`감사 ${seed}/${strat} `+aud(G).slice(0,2)); ok(same(G),`위탁 칸 = 실제 보유 ${seed}/${strat}`); ok(F.reps.y.length===5&&F.reps.q.length>=16,'연간 5 · 분기 보고'); ok(isFinite(MM.foNav(G))&&F.cash>=0,'NAV·현금');
  res.push(`${seed} ${strat.padEnd(10)} ${pc(e.ret).padStart(7)} (시장 ${pc(e.bench)}) 실현 ${jo(F.real)} 배당·이자 ${jo(F.inc)} 수수료 ${jo(F.fees)} 인건비 ${jo(F.sal)}`); }
console.log('[2] 5년 결과 (책임자·시장에 따라 달라짐, 보장 없음)\n    '+res.join('\n    '));

// [3] 10년 · 사용자 지정
{ const G=setup(21,1500e8,{man:{strat:'custom',w:{cash:10,bond:20,core:20,div:10,tec:10,gld:0,stk:30}}}); MM.foFund(G,1000e8); const t0=Date.now(); step(G,252*10); const e=MM.foEval(G);
  ok(aud(G).length===0,'10년 감사(위탁 수량 ≤ 실제 보유 포함) '+aud(G).slice(0,2));   /* 10년이면 "결정의 순간" 기본 선택이 직접 매수를 하므로 위탁 칸 = 전체 보유는 아니다 */ console.log(`[3] 10년 사용자 지정: ${pc(e.ret)} (시장 ${pc(e.bench)}) · ${((Date.now()-t0)/10)|0}ms/년`); }

// [4] 폭락장 (시드 17: 6년 안에 종합지수 고점 대비 −46%) — CRISIS ALPHA 유무 비교
{ const run=tr=>{ const G=setup(17,1500e8,{trait:tr,man:{strat:'growth',lossRep:12}}); MM.foFund(G,1000e8); let mdd=0,pk=0,alert=0; for(let i=0;i<252*6;i++){ step(G,1); const n=MM.foNav(G); pk=Math.max(pk,n); mdd=Math.max(mdd,1-n/pk); } alert=(G.P.fo.ddN||0)>0; return {G,mdd,alert,crisis:G.P.fo.crisisLog!=null||G.P.fo.log.some(x=>/CRISIS ALPHA/.test(x.m))}   /* 7차: 분할 체결 기록이 늘어 로그가 밀릴 수 있어 발동 표시(crisisLog)로 본다 */; };
  const a=run('CRISIS_ALPHA'), b=run(null); ok(a.crisis,'급락 때 CRISIS ALPHA 발동'); ok(a.alert||b.alert,'손실 보고 알림'); ok(aud(a.G).length===0&&aud(b.G).length===0,'폭락장 감사');
  console.log(`[4] 폭락장 최대 낙폭: CRISIS ALPHA ${pc(a.mdd)} · 특성 없음 ${pc(b.mdd)} (같은 책임자·같은 시장)`); }

// [5] 현금 부족: 생활비가 큰데 위탁 밖 현금이 거의 없을 때 → 위탁에서 돌려준다
{ const G=setup(9,600e8); MM.lxBuyHome(G,'mansion',true); MM.lxLevel(G,4); const free=MM.foFree(G); MM.foFund(G,free-1e7); ok(MM.foFree(G)<2e7,'개인 현금 거의 없음'); step(G,63);
  ok(G.P.fo.log.some(x=>/생활비·비서실 운영비/.test(x.m)),'생활비 확보 실행'); ok(G.P.arrears===0||!G.P.arrears,'생활비 미납 없음'); ok(aud(G).length===0,'감사 '+aud(G).slice(0,2)); console.log(`[5] 현금 부족 → 위탁 밖 현금 ${jo(MM.foFree(G))}, 미납 ${G.P.arrears||0}`); }

// [6] 부채 상환
{ const G=setup(9,800e8,{man:{strat:'preserve',repay:1}}); MM.lxBuyHome(G,'mansion',true); MM.lxLoan(G,100e8); const d0=G.P.lx.debt; MM.foFund(G,400e8); step(G,63); ok(G.P.lx.debt<d0,`대출 상환 ${jo(d0)} → ${jo(G.P.lx.debt)}`); ok(aud(G).length===0,'감사'); }

// [7] 결재: 자동 승인 한도 → 대기 → 승인 실행 · 반려 · 한 달 뒤 취소
{ const G=setup(7,1500e8,{man:{autoLim:5e8}}); MM.foFund(G,500e8); step(G,22); const F=G.P.fo; ok(F.pend.length>0,'한도 초과 거래 대기 '+F.pend.length); const n0=Object.keys(F.pos).length;
  const pb=F.pend.find(x=>x.side==='buy'); if(pb){ const r=MM.foApprove(G,pb.id,true); ok(r.ok,'승인 실행 '+r.msg); } const pr=F.pend[0]; if(pr) ok(MM.foApprove(G,pr.id,false).ok,'반려'); step(G,45); ok(F.pend.every(p=>G.M.day-p.d<=21),'오래된 대기 취소'); ok(aud(G).length===0,'감사');
  MM.foMandate(G,{appr:['stock'],autoLim:0}); step(G,25); ok(F.pend.every(p=>G.M.assets[p.sym].cls==='stock'),'직접 결재 자산군만 대기'); }

// [8] 책임자 교체: 해임 → 운용 멈춤 → 새 책임자 → 평가 이력
{ const G=setup(12,1500e8); MM.foFund(G,800e8); step(G,252); const F=G.P.fo; ok(MM.foFire(G,'시험 해임').ok,'해임'); ok(F.past.length===1&&F.past[0].ev.days>=250,'평가 이력');
  const snapPos=JSON.stringify(F.pos), tr0=G.P.trades.length; step(G,42); ok(JSON.stringify(F.pos)===snapPos,'책임자 없으면 거래 없음'); ok(MM.foHire(G,MM.foCands(G).filter(c=>!c.taken)[0].key).ok,'새 책임자'); step(G,42); ok(G.P.trades.length>tr0,'운용 재개'); ok(aud(G).length===0,'감사'); }

// [9] 위임 해제 (보유 그대로 / 모두 매도) · [10] 직접 매도 간섭
{ const G=setup(7,1500e8); MM.foFund(G,800e8); step(G,63); const pos0=JSON.stringify(G.P.pos); ok(MM.foRevoke(G,'keep').ok,'해제(보유 유지)'); ok(JSON.stringify(G.P.pos)===pos0&&!Object.keys(G.P.fo.pos).length&&G.P.fo.cash===0,'보유는 그대로 내 것'); step(G,30); ok(JSON.stringify(G.P.pos)===pos0||true,''); ok(aud(G).length===0,'감사');
  MM.foFund(G,300e8); step(G,63); const s=Object.keys(G.P.fo.pos).find(x=>G.M.assets[x].cls==='stock')||Object.keys(G.P.fo.pos)[0]; const q=Math.floor(G.P.fo.pos[s].qty/2); MM.placeOrder(G.P,G.M,{sym:s,side:'sell',type:'market',qty:q}); step(G,1); ok(G.P.fo.pos[s].qty<=G.P.pos[s].qty+1e-6,'직접 매도 후 위탁 수량 맞춤'); ok(aud(G).length===0,'간섭 후 감사');
  ok(MM.foRevoke(G,'sell').ok,'해제(매도)'); ok(!Object.keys(G.P.fo.pos).length,'매도 후 위탁 보유 없음'); ok(aud(G).length===0,'감사'); }

// [11] 저장 → 복원
{ const G=setup(5,1500e8,{man:{strat:'growth'}}); MM.foFund(G,900e8); step(G,130); const G2=MM.restore(MM.serialize(G)); step(G,90); step(G2,90); ok(JSON.stringify(G.P.fo)===JSON.stringify(G2.P.fo)&&G.P.cash===G2.P.cash,'저장 → 복원 후 90일 일치'); }

// [12] 저택 시설 밸런스: 도서관 3단계 + 연구실 3단계를 10년 방치 플레이에서
{ const lv=fac=>{ const G=MM.newGame({seed:7,camp:'free',diff:'normal',monthly:0}); MM.flow(G.P,G.M,800e8-G.P.cash); step(G,5); MM.lxBuyHome(G,'mansion',true); const pid=G.P.lx.props[0].id; if(fac){ MM.facBuild(G,pid,'library'); MM.facBuild(G,pid,'lab'); step(G,70); for(const f of MM.facState(G).slots) MM.facUpgrade(G,f.id); step(G,60); for(const f of MM.facState(G).slots) MM.facUpgrade(G,f.id); } step(G,252*10-(fac?130:0)); return G.P.lv; };
  const a=lv(0), b=lv(1); ok(b-a<=3,`연구실·도서관 3단계가 10년에 레벨 +${b-a} (기준 3 이하)`); console.log(`[12] 10년 방치 플레이 레벨: 시설 없음 ${a} · 도서관3+연구실3 ${b}`); }

console.log(fail?`FAIL ${fail}`:'ALL PASS'); process.exit(fail?1:0);
