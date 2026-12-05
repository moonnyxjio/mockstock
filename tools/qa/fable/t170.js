// P0: PRIVATE OFFICE(다른 세션 구현) 기능별 검증 — 명령 8종이 실제 기능과 연결되는지, 회계가 맞는지
const p=require('path').join(__dirname,'../../../js')+'/';globalThis.window=globalThis;['data','engine','ledger','analytics','game','drama','biz','world','talent','tech','deal','group','exit','life','estate','store','gov','academy','board','office-text','office'].forEach(f=>require(p+f+'.js'));
const MM=globalThis.MM, jo=v=>(Math.abs(v)>=1e8?(v/1e8).toFixed(1)+'억':Math.round(v/1e4)+'만'); let fail=0; const ok=(c,m)=>{ if(!c){fail++;console.log('  FAIL',m);} };
const aud=G=>MM.audit(G.P,G.M).concat(MM.bizAudit(G.P),MM.talAudit(G),MM.lxAudit(G),MM.reAudit(G),MM.sbAudit(G),MM.ofAudit(G)); let KEEP=true; const step=(G,n)=>{ for(let i=0;i<n;i++){ if(G.P.pend) MM.decide(G,G.P.pend.def); MM.advance(G); if(KEEP&&G.P.office) for(const x of G.P.office.staff) if(x.offer) MM.ofMatch(G,x.id); } }; /* 명령 시험 중에는 이직 제안을 맞춰 줘서 사람을 붙잡는다 */ const nw=G=>MM.wealth(G.P,G.M).total;
const G=MM.newGame({seed:61,camp:'free',diff:'normal',monthly:0}); MM.flow(G.P,G.M,3000e8); step(G,21); if(!G.P.lx) MM.lxStart(G); MM.bizFound(G,{mk:'soft',name:'가온',tick:'GAON',cap:50e8}); step(G,42);
// 채용: 역할마다 능력이 가장 높은 후보
const n0=nw(G), c0=G.P.cash; for(const role of Object.keys(MM.OF_ROLES)){ const c=MM.ofCandidates(G).filter(x=>x.role===role).sort((a,b)=>b.sk-a.sk)[0], r=MM.ofHire(G,c.key); ok(r.ok,'채용 '+role+' '+(r.msg||'')); }
const O=G.P.office; console.log('[채용]',O.staff.length,'명 · 연 인건비',jo(O.staff.reduce((t,s)=>t+s.pay,0)),'· 첫 달 급여로 나간 현금',jo(c0-G.P.cash),'· 장부',jo(O.paid)); ok(Math.abs((c0-G.P.cash)-O.paid)<2,'첫 달 급여 = 현금 감소 = 장부');
ok(MM.ofHire(G,MM.ofCandidates(G).find(x=>x.role==='chief'&&!x.taken).key).ok===false,'비서실장은 한 명');
// 명령 8종
const run=(k,o)=>{ const r=MM.ofOrder(G,k,o||{}); if(!r.ok) return {st:'reject',res:r.msg}; const c=O.cmds[O.cmds.length-1]; for(let i=0;i<60&&!['done','fail','cancel','wait'].includes(c.st);i++) step(G,1); return c; };
const show=(k,c)=>console.log('['+k+']',c.st,'|',String(c.res||(c.plan?JSON.stringify(c.plan).slice(0,150):'')).slice(0,170));
let c=run('FIN_REPORT'); show('FIN_REPORT',c); ok(c.st==='done'&&c.plan.rep&&Math.abs(c.plan.rep.rows.reduce((s,r)=>s+r[1],0)-c.plan.rep.tot)/c.plan.rep.tot<0.35,'재무 보고');
if(c.plan&&c.plan.rep){ const w=MM.wealth(G.P,G.M), sum=c.plan.rep.rows.reduce((s,r)=>s+r[1],0); console.log('   보고서 구성 합계',jo(sum),'vs 순자산',jo(c.plan.rep.tot),'(wealth 항목:',Object.keys(w).filter(k=>typeof w[k]==='number'&&w[k]).map(k=>k+' '+jo(w[k])).join(', ')+')'); }
c=run('INVEST_SCAN'); show('INVEST_SCAN',c); const rt=MM.ratios(G.M,G.M.stocks[0]); console.log('   MM.ratios에 growth 필드:',('growth' in rt), 'roe:',('roe' in rt));
c=run('BIZ_SCAN',{budget:10e8}); show('BIZ_SCAN',c); ok(c.st==='done'||c.st==='fail','신규 사업 조사');
c=run('MA_SCAN'); show('MA_SCAN',c);
const t0=MM.talents(G.P).filter(t=>t.known>=2).length; c=run('TALENT'); show('TALENT',c); console.log('   정밀 조사된 인재',t0,'→',MM.talents(G.P).filter(t=>t.known>=2).length,'| emp.who 필드 존재:',MM.talents(G.P).some(t=>t.emp&&'who' in t.emp),'| 내 회사 직원이 후보에 섞일 수 있음:',MM.talents(G.P).some(t=>t.emp&&MM.ensureBiz(G.P).cos.some(x=>x.id===t.emp.cid&&x.owner==='me')&&t.known<2));
let i0=G.P.lx.items.length, ca=G.P.cash; c=run('LUX_BUY',{budget:3e8,ask:true}); show('LUX_BUY',c); if(c.st==='wait'){ const r=MM.ofApprove(G,c.id,true); console.log('   승인 →',r.ok,(r.msg||'').slice(0,80),'| 소장품',i0,'→',G.P.lx.items.length,'| 현금',jo(G.P.cash-ca)); ok(r.ok&&G.P.lx.items.length===i0+1,'구매가 실제 소장품으로'); }
{ const rr=MM.ofRules(G,50e8), ch=O.staff.find(s=>s.role==='chief'); console.log('   규칙',rr.ok,(rr.msg||'').slice(0,50),'| 비서실장',ch?ch.name+' leave='+ch.leave:'없음'); } i0=G.P.lx.items.length; c=run('LUX_BUY',{budget:2e8}); show('LUX_BUY(자동 결재)',c); ok(c.st!=='wait','한도 안이면 자동 결재'); if(c.st==='done') ok(G.P.lx.items.length===i0+1,'자동 결재 구매');
for(const x of O.cmds) if(x.st==='wait') MM.ofApprove(G,x.id,false); i0=G.P.lx.items.length; c=run('AUCTION',{budget:30e8,ask:true}); if(c.st==='wait'){ const r=MM.ofApprove(G,c.id,true); console.log('   경매 승인 →',r.ok,(r.msg||'').slice(0,90)); } show('AUCTION',c); console.log('   경매 물건',(G.P.lx.auc&&G.P.lx.auc.lots||[]).length,'| 소장품',i0,'→',G.P.lx.items.length);
const p0=(G.P.re?G.P.re.props.length:0); c=run('RE_SCOUT',{budget:300e8,ltv:0.4,ask:true}); show('RE_SCOUT',c); if(c.st==='wait'){ const r=MM.ofApprove(G,c.id,true); console.log('   승인 →',r.ok,(r.msg||'').slice(0,90),'| 보유 건물',p0,'→',G.P.re.props.length); ok(!r.ok||G.P.re.props.length===p0+1,'매입이 실제 부동산으로'); }
console.log('[감사] 명령 뒤',aud(G).length,aud(G).slice(0,3).join(' / ')); ok(aud(G).length===0,'감사');
// 3년 운영: 급여 · 이직 · 저장
KEEP=false; const pa=O.paid, ca2=G.P.cash; step(G,756); console.log('[3년] 직원',O.staff.length,'명 · 월간 보고',O.reps.length,'건 · 연대기',O.chron.length,'건 · 3년 인건비',jo(O.paid-pa),'· 등급 LV',MM.ofLevel(G).lv,'| 감사',aud(G).length,aud(G).slice(0,2).join(' / ')); ok(aud(G).length===0,'3년 감사'); ok(O.reps.length>=30,'월간 보고');
const H=MM.restore(MM.serialize(G)); ok(H.P.office&&H.P.office.staff.length===O.staff.length&&Math.abs(nw(H)-nw(G))<1,'저장·복원'); step(G,42); step(H,42); ok(Math.abs(nw(H)-nw(G))<1&&H.P.office.paid===G.P.office.paid,'이어하기 일치');
// 급여 체불
const X=MM.restore(MM.serialize(G)); MM.flow(X.P,X.M,-(MM.availCash(X.P,X.M)-1e6)); const s0=X.P.office.staff.length; step(X,90); console.log('[체불] 현금 고갈 석 달 뒤 직원',s0,'→',X.P.office.staff.length,'| 현금',jo(X.P.cash),'| 감사',aud(X).length,aud(X).slice(0,2).join(' / ')); ok(X.P.cash>=-1&&aud(X).length===0,'체불 시 현금이 음수가 되지 않는다');
// 옛 저장
const fs=require('fs'); for(const f of ['/tmp/old77.json']) if(fs.existsSync(f)){ const Y=MM.restore(fs.readFileSync(f,'utf8')); step(Y,60); ok(!Y.P.office&&aud(Y).length===0,'옛 저장: 비서실을 열기 전에는 상태가 생기지 않는다'); console.log('[옛 저장] 비서실 상태',!!Y.P.office,'감사',aud(Y).length); }
console.log(fail?'FAIL '+fail:'ALL OK');
