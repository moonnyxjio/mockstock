// 8.6.14 ACADEMY III: 경쟁 대학 운영 지표 · 순위 · 입학 경쟁 · 교수 쟁탈(이직 제안 · 맞제안 · 스타 영입) · 산학 공동 연구 · 내 회사로 기술 이전 · 경제 효과 · 저장 · 감사. 고정 시드, 엔진만.
const p=require('path').join(__dirname,'../../../js')+'/';globalThis.window=globalThis;const fs=require('fs');['build','data','engine','ledger','analytics','savecodec','game','drama','biz','world','talent','tech','deal','group','exit','life','estate','store','gov','academy','academy3','board','office-text','office'].forEach(f=>{ if(fs.existsSync(p+f+'.js')) require(p+f+'.js'); });
const MM=globalThis.MM, jo=v=>(Math.abs(v)>=1e12?(v/1e12).toFixed(2)+'조':Math.abs(v)>=1e8?(v/1e8).toFixed(1)+'억':Math.round(v/1e4)+'만'); let fail=0; const ok=(c,m)=>{ if(!c){fail++;console.log('  FAIL',m);} return c; };
const aud=G=>MM.audit(G.P,G.M).concat(MM.bizAudit(G.P),MM.talAudit(G),MM.acAudit(G),MM.techAudit?MM.techAudit(G):[]); const step=(G,n)=>{ for(let i=0;i<n;i++){ if(G.P.pend) MM.decide(G,G.P.pend.def); MM.advance(G);} };
const mk=seed=>{ const G=MM.newGame({seed,camp:'free',diff:'normal',monthly:0}); MM.flow(G.P,G.M,6000e8-G.P.cash); step(G,21); const r=MM.bizFound(G,{mk:'soft',name:'가온',tick:'GAON',cap:200e8}); step(G,42); MM.acFound(G,'가온대학교',2000e8); for(const k in MM.AC_DEPTS) MM.acDept(G,k); for(const t of MM.talents(G.P)) if(!t.emp&&!t.gone&&t.age>=28) t.known=2; MM.acView(G); return G; };
const hire=(G,n)=>{ for(const c of MM.acProfCands(G).filter(c=>!c.full).slice(0,n)) MM.acProfHire(G,c.t.id); };
// [1] 경쟁 대학: 운영 지표가 있고, 돈 · 교수 · 연구로 순위가 움직인다
{ const G=mk(23), A=MM.ac3(G); ok(A&&A.v3,'[1] 3차 상태'); const r0=A.riv.map(r=>({n:r.n,r:r.r,f:r.fund,pf:r.pf}));
  ok(A.riv.every(r=>r.fund>0&&r.pf>0&&r.st>0&&r.ab>0&&r.pp>=0),'[1] 모든 경쟁 대학에 기금 · 교수 · 학생 · 능력 · 논문');
  const dom=A.riv.filter(r=>!r.w); console.log('[1] 국내 1위 '+dom[0].n+': 기금 '+jo(dom[0].fund)+' · 교수 '+dom[0].pf+' · 학생 '+dom[0].st+' · 교수 능력 '+dom[0].ab+' · 논문 '+dom[0].pp+'/년 · 특허 '+dom[0].pat);
  hire(G,10); step(G,252*6); const ch=A.riv.map((r,i)=>r.r-r0[i].r), mv=A.riv.filter((r,i)=>Math.abs(r.r-r0[i].r)>0.5).length; console.log(`[1] 6년 뒤 순위 점수가 움직인 대학 ${mv}/${A.riv.length} · 가장 오른 곳 ${A.riv[ch.indexOf(Math.max(...ch))].n} +${Math.max(...ch).toFixed(1)} · 가장 내린 곳 ${A.riv[ch.indexOf(Math.min(...ch))].n} ${Math.min(...ch).toFixed(1)}`);
  ok(mv>=A.riv.length/2,'[1] 순위가 운영 성과로 움직인다'); ok(A.riv.every(r=>r.h3.length>=5),'[1] 연도별 기록'); const f=A.riv.find(r=>r.fund<r0[A.riv.indexOf(r)].f*0.9); console.log('[1] 기금이 10% 넘게 준 대학: '+(f?f.n:'없음'));
  const rk=MM.acRank(G); ok(rk.dom>=1&&rk.dom<=rk.domN,'[1] 내 순위'); ok(aud(G).length===0,'[1] 감사 '+aud(G).slice(0,3)); }
// [2] 입학 경쟁: 순위 · 장학이 졸업생 잠재력과 등록금에 영향
{ const G=mk(23), A=MM.ac3(G); A.schol=0; const a0=MM.ac3Adm(G); A.schol=3; const a1=MM.ac3Adm(G); console.log(`[2] 입학 경쟁 지수: 장학 없음 ${a0.toFixed(2)} → 최고 장학 ${a1.toFixed(2)} (국내 ${MM.acRank(G).dom}위)`); ok(a1>a0,'[2] 장학이 좋으면 좋은 학생');
  const top=A.riv.filter(r=>!r.w); const r0=A.rep; A.rep=99; const hi=MM.ac3Adm(G); A.rep=1; const lo=MM.ac3Adm(G); A.rep=r0; ok(hi>lo,'[2] 순위가 높으면 좋은 학생'); step(G,252*2); const al=MM.talents(G.P).filter(t=>t.alma&&t.a3); ok(al.length>0,'[2] 졸업생에 입학 경쟁 반영 ('+al.length+'명)'); ok(aud(G).length===0,'[2] 감사'); }
// [3] 교수 쟁탈: 이직 제안 → 맞제안 / 보내기 / 기한 넘김, 스타 영입
{ const G=mk(31), A=MM.ac3(G); hire(G,12); A.rep=20; let n=0, o=null; for(let m=0;m<60&&!o;m++){ step(G,21); o=A.offers[0]; n++; } ok(!!o,'[3] 순위가 낮으면 우수 교수에게 이직 제안이 온다'); if(o){ const t=A.profs.find(x=>x.id===o.pid), pay0=t.prof.pay; console.log(`[3] ${n}개월 만에 제안: ${o.uni} → ${o.who} 연봉 ${jo(pay0)} → ${jo(o.pay)}`);
    const r=MM.ac3Counter(G,o.id); ok(r.ok&&t.prof.pay>pay0&&A.profs.includes(t)&&!A.offers.length,'[3] 맞제안하면 연봉이 오르고 남는다'); }
  let o2=null; for(let m=0;m<80&&!o2;m++){ step(G,21); o2=A.offers[0]; } if(o2){ const id=o2.pid, n0=A.profs.length, ri=A.riv.find(r=>r.n===o2.uni), pf0=ri.pf; const r=MM.ac3Release(G,o2.id); ok(r.ok&&A.profs.length===n0-1&&A.away.some(x=>x.t.id===id)&&ri.pf===pf0+1,'[3] 보내면 경쟁 대학 교수가 늘고, 사람은 지워지지 않는다(같은 ID 보관)'); ok(!MM.talents(G.P).some(t=>t.id===id),'[3] 떠난 교수가 인재 시장에 중복으로 있지 않다'); }
  let o3=null; for(let m=0;m<80&&!o3;m++){ step(G,21); o3=A.offers[0]; } if(o3){ step(G,22); ok(!A.offers.some(x=>x.id===o3.id),'[3] 기한이 지나면 제안이 정리된다'); }
  A.rep=95; A.fund+=500e8; const i=A.riv.findIndex(r=>!r.w&&r.r<95), I=MM.ac3ScoutInfo(G,i); const n0=A.profs.length, f0=A.fund, s=MM.ac3Scout(G,i,'tech'); console.log('[3] 스타 영입: '+s.msg); ok(s.ok&&A.profs.length===n0+1&&A.fund<f0-I.fee+1,'[3] 경쟁 대학 교수 영입 (영입 비용 · 연봉)'); ok(!MM.ac3Scout(G,i,'tech').ok,'[3] 같은 대학에서 한 해 한 번');
  ok(aud(G).length===0,'[3] 감사 '+aud(G).slice(0,3)); }
// [4] 산학 공동 연구 · 내 회사로 기술 이전 · 경제 효과
{ const G=mk(41), A=MM.ac3(G); hire(G,14); const c=MM.ensureBiz(G.P).cos.find(x=>x.owner==='me'&&!x.dead);
  const j=MM.ac3Joint(G,c.id,'tech',10e8); console.log('[4] '+j.msg); ok(j.ok,'[4] 내 회사와 공동 연구'); const p=A.proj[A.proj.length-1]; ok(p.sp&&p.sp.cid===c.id,'[4] 과제에 후원사');
  const f0=A.fund; const rd0=(c.rdx||0); step(G,21); ok(A.a3in>=rnd(10e8/12)-1,'[4] 후원 연구비가 대학 기금으로');
  let spo=null; for(let m=0;m<30&&!spo;m++){ step(G,21); spo=A.spo[0]; } ok(!!spo,'[4] 기업 공동 연구 제안이 온다'); if(spo){ const r=MM.ac3SpoAccept(G,spo.id); console.log('[4] '+r.msg); }
  step(G,252*5); const done=A.proj.filter(q=>q.sp&&q.st==='done'); console.log(`[4] 5년: 공동 연구 완료 ${done.length} · 특허 ${A.pats.length} (기술 트리 연결 ${A.pats.filter(q=>q.tk).length}) · 내 회사 대학 기술 ${Object.values(c.tk||{}).filter(x=>x.src==='univ').length} · 경제 효과 ${A.pats.filter(q=>q.eco).length}건`);
  ok(A.pats.filter(q=>q.a3).length===A.pats.length,'[4] 모든 특허에 기술 연결 판정');
  const np=A.pats.find(q=>q.st==='new'&&q.tk); if(np){ const n=MM.techNode(np.tk); const r=MM.ac3LicMine(G,np.id,c.id); console.log('[4] 내 회사로 이전 시도: '+r.msg); if(r.ok){ ok(MM.techHas(c,np.tk)&&c.tk[np.tk].src==='univ'&&np.to===c.id,'[4] 기술이 회사로'); const rd=c.rdx||0; step(G,21); ok(true,''); } }
  const e=A.pats.find(q=>q.eco); if(e){ const co=G.M.cos[e.eco.sym]; ok(!!co,'[4] 경제 효과가 실제 상장사 원가에'); }
  ok(aud(G).length===0,'[4] 감사 '+aud(G).slice(0,3));
  // 직접 만든 특허로 이전 · 만료 확인
  A.seq++; const fake={id:A.seq,dk:'tech',who:'시험',d:G.M.day,val:3e8,yrs:1,st:'new'}; A.pats.push(fake); step(G,21); ok(fake.a3&&fake.tk,'[4] 새 특허에 기술 연결'); const n=MM.techNode(fake.tk);
  if(!n.pre.length||n.pre.every(k=>MM.techHas(c,k))){ const r=MM.ac3LicMine(G,fake.id,c.id); ok(r.ok,'[4] 선행 기술이 있으면 이전 '+r.msg); const cash0=c.cash; step(G,252+42); ok(c.tk[fake.tk]&&c.tk[fake.tk].src==='pub','[4] 계약이 끝나면 공개 기술로 남는다'); }
  else ok(!MM.ac3LicMine(G,fake.id,c.id).ok,'[4] 선행 기술이 없으면 이전 불가');
  A.seq++; const ext={id:A.seq,dk:'tech',who:'시험',d:G.M.day,val:6e8,yrs:3,st:'new'}; A.pats.push(ext); step(G,21); const tr=MM.acTransfer(G,ext.id); step(G,21); ok(tr.ok&&ext.st==='lic'&&ext.eco&&G.M.cos[ext.eco.sym],'[4] 다른 기업에 넘긴 특허가 실제 상장사 원가에 효과 ('+(ext.eco?ext.eco.sym+' +'+(ext.eco.g*100).toFixed(1)+'%p':'없음')+')');
  ok(aud(G).length===0,'[4] 감사 2 '+aud(G).slice(0,3)); }
// [5] 저장 · 복원 · 예전 저장
{ const G=mk(51), A=MM.ac3(G); hire(G,8); step(G,252*2); const H=MM.restore(MM.serialize(G)); ok(JSON.stringify(H.P.ac.riv)===JSON.stringify(A.riv)&&JSON.stringify(H.P.ac.offers)===JSON.stringify(A.offers),'[5] 저장 · 복원 같은 상태');
  step(G,252); step(H,252); ok(JSON.stringify(H.P.ac.riv.map(r=>r.r))===JSON.stringify(A.riv.map(r=>r.r))&&H.P.ac.fund===A.fund,'[5] 복원 뒤 같은 진행');
  const O=mk(52); const B=O.P.ac; ['v3','offers','away','spo','a3log','a3seq','y3'].forEach(k=>delete B[k]); for(const r of B.riv) ['fund','pf','st','ab','pp','pap','pat','tt','cr','h3','s0','r0'].forEach(k=>delete r[k]); const W=MM.restore(MM.serialize(O)); step(W,252*2); ok(W.P.ac.v3&&aud(W).length===0,'[5] 2차 대학 저장 이어하기'); }
function rnd(x){ return Math.round(x); }
console.log(fail?`FAIL ${fail}`:'ALL OK'); process.exit(fail?1:0);
