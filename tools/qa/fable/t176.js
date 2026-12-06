// INNER CIRCLE 6차: 메신저 연동 — 운용 책임자의 먼저 연락(P.icev → NPC EXPERIENCE 2.0 대화), 답장 = MM.icAction(화면과 같은 함수), 화면 처리 후 대화 닫힘, 성향별 말투, 연락 끄기, 책임자 교체, 저장 복원, 사건 없는 판 무변화
// 번호: t170~t179는 INNER CIRCLE 세션 몫 (docs/PARALLEL_DEV.md §8). 엔진 파일은 index.html 순서대로 불러온다(talk · 임시 팩 포함).
const fs=require('fs'),vm=require('vm'),path=require('path');const ROOT=process.argv[2]||path.join(__dirname,'../../..');globalThis.window=globalThis;
const html=fs.readFileSync(ROOT+'/index.html','utf8');for(const f of [...html.matchAll(/<script src="js\/([^"]+)\.js"/g)].map(m=>m[1]).filter(f=>!/^ui-|icons|notices|share|daily|onboard/.test(f))) vm.runInThisContext(fs.readFileSync(ROOT+'/js/'+f+'.js','utf8'),{filename:f});
const MM=globalThis.MM; let fail=0; const ok=(c,m)=>{ if(!c){fail++;console.log('  FAIL',m);} };
const step=(G,n)=>{ for(let i=0;i<n;i++){ if(G.P.pend) MM.decide(G,G.P.pend.def); MM.advance(G);} };
function lv4(G){ for(const r of ['chief','wm','buyer','estate','scout','sec']){ const c=MM.ofCandidates(G).filter(x=>x.role===r)[0]; MM.ofHire(G,c.key); } MM.ofRules(G,1e9); for(let i=0;i<20;i++) G.P.office.cmds.push({id:'T'+i,k:'FIN_REPORT',st:'done',by:'x',d0:0,log:[]}); }
function setup(seed,persona,o){ o=o||{}; const G=MM.newGame({seed,camp:'free',diff:'normal',monthly:0}); MM.flow(G.P,G.M,1500e8-G.P.cash); step(G,5); lv4(G); MM.foOpen(G); const c=MM.foCands(G).filter(c=>!c.small).sort((a,b)=>b.sk-a.sk)[0]; MM.foHire(G,c.key); if(persona) G.P.fo.mgr.persona=persona; MM.foMandate(G,{strat:'balanced',autoLim:o.lim||5e8}); MM.foFund(G,1000e8); if(o.lv) MM.cxSetLevel(G,o.lv); return G; }
const foConvs=G=>MM.cxOpenList(G).filter(c=>c.key.startsWith('fo:'));
const waitConv=(G,id,n)=>{ for(let i=0;i<(n||60);i++){ const c=foConvs(G).find(c=>!id||c.id===id); if(c) return c; step(G,1); } return null; };

// [1] 결재 요청 → 메신저 대화 → 승인 답장 = 실제 실행 1회
{ const G=setup(7,'cautious'); const c=waitConv(G,'TMP-FO-TRADE'); ok(!!c,'매매 결재 대화 열림');
  if(c){ ok(c.name===G.P.fo.mgr.name&&c.src==='fo','화자 = 운용 책임자'); const e=MM.icEvents(G).find(e=>e.id===c.vars.ev); ok(e&&!e.done,'열린 사건과 연결');
    ok(c.log.some(l=>/혼자 정하지 않았습니다/.test(l.t)),'신중한 관리자 말투'); ok(c.log.every(l=>!/\{\w+\}/.test(l.t)),'빈 값 없음');
    const opts=MM.cxOptions(G,c.iid); ok(opts.some(o=>o.act==='ic:approve')&&opts.some(o=>o.act==='ic:reject'),'승인·반려 답장');
    const F=G.P.fo, pos0=JSON.stringify(F.pos), cash0=F.cash, pend0=F.pend.length; const r=MM.cxReply(G,c.iid,opts.find(o=>o.act==='ic:approve').i);
    ok(r.ok&&r.act&&r.act.ok,'승인 실행 '+(r.act&&r.act.msg)); ok(JSON.stringify(F.pos)!==pos0||F.cash!==cash0,'위탁 장부가 실제로 바뀜'); ok(F.pend.length===pend0-1,'결재 1건 처리');
    ok(e.done&&e.done.by==='messenger','사건 처리 표시 = 메신저'); ok(!MM.icAction(G,e.id,'approve').ok,'같은 사건 재실행 불가');
    ok(!foConvs(G).some(x=>x.iid===c.iid),'대화 끝'); ok(MM.cxGet(G,c.iid).log.some(l=>l.sys&&/승인/.test(l.t)),'결과 줄 기록'); }
  ok(MM.foAudit(G).length===0&&MM.audit(G.P,G.M).length===0,'감사'); }

// [2] 화면에서 먼저 처리 → 메신저 답장 단추 사라지고 다음 날 대화 닫힘
{ const G=setup(12,'showoff'); const c=waitConv(G,'TMP-FO-TRADE'); ok(!!c,'대화 열림');
  if(c){ ok(c.log.some(l=>/회장님/.test(l.t)),'허세 강한 전문가 말투'); const e=MM.icEvents(G).find(e=>e.id===c.vars.ev);
    const r=MM.foApprove(G,e.data.pid,false); ok(r.ok&&e.done&&e.done.by==='screen','화면 반려'); ok(MM.cxOptions(G,c.iid).length===0,'응답 단추 사라짐');
    const cash=G.P.fo.cash; step(G,1); ok(!foConvs(G).some(x=>x.iid===c.iid),'대화 닫힘'); ok(MM.cxGet(G,c.iid).log.some(l=>/화면에서 처리됨/.test(l.t)),'화면 처리 안내'); } }

// [3] 권한 변경 후 메신저 승인 → 실행 안 됨, 실패 안내
{ const G=setup(21,'aggressive'); const c=waitConv(G,'TMP-FO-TRADE'); ok(!!c,'대화 열림');
  if(c){ const F=G.P.fo; F.man.allow={stock:0,etf:0,bond:0}; const cash=F.cash, pos=JSON.stringify(F.pos); const o=MM.cxOptions(G,c.iid).find(o=>o.act==='ic:approve'); const r=MM.cxReply(G,c.iid,o.i);
    ok(r.ok&&r.act&&!r.act.ok,'실행 거부 '+(r.act&&r.act.msg)); ok(F.cash===cash&&JSON.stringify(F.pos)===pos,'장부 그대로'); ok(MM.cxGet(G,c.iid).log.some(l=>/화면에서 상황을 확인/.test(l.t)),'실패 대사'); } }

// [4] 연봉 · 전략 · 이직: 메신저 답장이 협상 함수를 부름
{ const G=setup(7,'genius',{lim:1e12}); const F=G.P.fo; let got={raise:0,strat:0,offer:0}; F.mgr.pay=Math.round(F.mgr.pay*0.5/1e6)*1e6; F.mgr.contract.end=G.M.day+30;   /* 8차: 재계약 경로로 인상 요청을 반드시 만든다 */
  for(let d=0;d<252*6&&F.mgr&&!(got.raise&&got.strat);d++){ step(G,1); if(!F.mgr) break; F.mgr.sat=Math.max(F.mgr.sat,55);
    for(const c of foConvs(G)){ const opts=MM.cxOptions(G,c.iid);
      if(c.id==='TMP-FO-RAISE'&&!got.raise){ const want=F.ask&&F.ask.pay; const r=MM.cxReply(G,c.iid,opts.find(o=>o.act==='ic:accept').i); ok(r.act&&r.act.ok&&F.mgr.pay===want,'인상 수락 → 연봉 '+(r.act&&r.act.msg)); got.raise=1; }
      else if(c.id==='TMP-FO-STRAT'&&!got.strat){ const to=F.sugg&&F.sugg.to; const r=MM.cxReply(G,c.iid,opts.find(o=>o.act==='ic:accept').i); ok(r.act&&r.act.ok&&F.man.strat===to,'전략 수락 → '+to); got.strat=1; }
      else if(c.id==='TMP-FO-OFFER'&&!got.offer){ const pay=F.mgr.offer&&F.mgr.offer.pay; const r=MM.cxReply(G,c.iid,opts.find(o=>o.act==='ic:match').i); ok(r.act&&r.act.ok&&F.mgr.pay===pay,'이직 제안 맞춤'); got.offer=1; }
      else if(opts.length&&!opts.some(o=>o.act)) MM.cxReply(G,c.iid,opts[0].i); } }
  ok(got.raise,'연봉 협상 연락'); ok(got.strat,'전략 제안 연락'); console.log(`[4] 냉철한 천재 6년: 인상 ${got.raise} · 전략 ${got.strat} · 이직 ${got.offer} · 연락 ${MM.cxState(G.P).hist.filter(c=>c.key.startsWith('fo:')).length}건`); }

// [5] 연락 끔 → 대화 없음, 다시 켜도 밀린 연락이 쏟아지지 않음
{ const G=setup(7,'cautious',{lv:'off'}); step(G,60); ok(foConvs(G).length===0,'음소거 중 연락 없음'); const n=MM.icEvents(G).filter(e=>e.kind==='fo.trade.ask').length; ok(n>0,'사건은 계속 쌓임 '+n);
  MM.cxSetLevel(G,'norm'); step(G,1); ok(foConvs(G).length<=1,'다시 켰을 때 밀린 연락 없음 '+foConvs(G).length); }

// [6] 책임자 교체 → 열린 대화 닫힘 · 새 책임자로 연락
{ const G=setup(12,'awkward'); const c=waitConv(G); ok(!!c,'대화 열림'); if(c){ MM.foFire(G,'교체'); step(G,1); ok(!foConvs(G).some(x=>x.iid===c.iid),'전임자 대화 닫힘'); ok(MM.cxGet(G,c.iid).log.some(l=>/책임자가 바뀌어/.test(l.t)),'안내 줄'); } }

// [7] 저장 복원: 열린 대화 · 커서 유지 후 같은 진행
{ const G=setup(33,'showoff'); waitConv(G); const G2=MM.restore(MM.serialize(G)); step(G,40); step(G2,40); ok(JSON.stringify(G.P.dlg.x)===JSON.stringify(G2.P.dlg.x)&&JSON.stringify(G.P.fo)===JSON.stringify(G2.P.fo),'복원 후 40일 일치'); }

// [8] 사건 없는 판: 대화 상태에 새 필드 없음
{ const G=MM.newGame({seed:5,camp:'free',diff:'normal'}); step(G,120); ok(!G.P.icev&&!('icSeen' in MM.cxState(G.P)),'패밀리오피스 없는 판은 그대로'); }

// [9] 임시 팩: 모든 대화의 모든 노드가 이어지고, 결정 답장은 ic: 응답만, 응답 답장에는 need.ic
{ const P=MM.TALK_PACKS.find(p=>p.id==='temp-fo'); ok(P&&P.src==='temp','임시 팩 분리'); let bad=[];
  for(const c of P.convs){ for(const [id,nd] of Object.entries(c.n)){ for(const q of nd.q||[]){ if(!c.n[q.to]) bad.push(c.id+':'+id+'→'+q.to); if(q.act&&(!q.act.startsWith('ic:')||!(q.need&&q.need.ic==='open'))) bad.push(c.id+' act '+q.act); } if(!nd.end&&!nd.q&&!nd.go) bad.push(c.id+':'+id+' 막힘'); } if(c.who!=='cio') bad.push(c.id+' who'); }
  ok(bad.length===0,'그래프 '+bad.slice(0,4)); }

// [10] 사람 목록에 운용 책임자 · 기억 (8.6.17)
{ const G=setup(7,'genius',{lim:1e12}); const F=G.P.fo; for(let d=0;d<600&&!(F.mgr&&(F.mgr.mem||[]).length);d++){ step(G,1); if(F.mgr){ F.mgr.sat=Math.max(F.mgr.sat,55); if(F.ask) MM.pwRaise(G,false); } }
  const p=MM.cxPeople(G).find(p=>p.code==='cio'); ok(p&&p.src==='fo'&&p.name===F.mgr.name,'사람 목록에 책임자'); ok(MM.FO_PERSONA_D&&Object.keys(MM.FO_PERSONAS).every(k=>MM.FO_PERSONA_D[k]),'성향 설명 5종');
  const rc=MM.cxRecall(G,p.key); ok(rc.some(r=>/거절|보수|인상|전략/.test(r.t)),'책임자 기억 '+rc.map(r=>r.t).join(' / ')); }

console.log(fail?`FAIL ${fail}`:'ALL PASS'); process.exit(fail?1:0);
