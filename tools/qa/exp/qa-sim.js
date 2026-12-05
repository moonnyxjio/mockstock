// QA 유형별 경로 시뮬 — 게임 코드 수정 없음. 엔진은 tests/load-engine.js(대사·대화 엔진 포함)로 불러온다.
const fs=require('fs');const MM=require(require('path').resolve(__dirname,'../../../tests/load-engine.js'))();
const type=process.argv[2],months=+process.argv[3]||36,seed=+process.argv[4]||5;
const log=[],fail=[];const W=G=>MM.wealth(G.P,G.M).total;
const dlg=G=>{const D=G.P.dlg||{};return{inbox:(D.inbox||[]).length,conv:D.x&&D.x.hist?D.x.hist.length:0,pend:(D.pend||[]).length}};
const step=(G,n)=>{for(let i=0;i<n;i++){if(G.P.pend)MM.decide(G,G.P.pend.def);MM.advance(G);}};
const tryDo=(G,name,fn)=>{try{const r=fn();if(r&&r.ok===false){fail.push(`[m${Math.round(G.M.day/21)}] ${name}: ${r.msg||r.why||JSON.stringify(r).slice(0,120)}`);}return r}catch(e){fail.push(`[m${Math.round(G.M.day/21)}] ${name} 예외: ${e.message}`);}};
const syms=G=>Object.values(G.M.assets).filter(a=>a.cls==='stock'&&a.active!==false).map(a=>a.sym);
const price=(G,s)=>{const a=G.M.assets[s];return a?a.last:0};
const cfg={A:{camp:'free',diff:'normal',monthly:300000},B:{camp:'free',diff:'normal',monthly:0},C:{camp:'free',diff:'hard',monthly:0},D:{camp:'free',diff:'normal',monthly:0,cap:4e8},E:{camp:'free',diff:'tycoon',monthly:0},F:{camp:'free',diff:'sandbox',cap:300e8,monthly:0},G:{camp:'free',diff:'sandbox',cap:300e8,monthly:0},H:{camp:'free',diff:'sandbox',cap:1000e8,monthly:0},I:{camp:'free',diff:'normal',monthly:300000}}[type];
const G=MM.newGame(Object.assign({seed,allOpen:process.env.OPEN!=='0'},cfg));if(cfg.cap)MM.flow(G.P,G.M,cfg.cap-G.P.cash);
let brand=null,co=null,uni=false,fo=false;
const buy=(s,frac)=>{const c=MM.availCash(G.P,G.M),p=price(G,s);if(!p)return;const q=Math.floor(c*frac/p);if(q>0)tryDo(G,'매수 '+s,()=>MM.placeOrder(G.P,G.M,{sym:s,side:'buy',type:'market',qty:q}));};
const sellAll=s=>{const pos=G.P.pos&&G.P.pos[s];const q=pos&&(pos.q||pos.qty||pos.units||pos.n);if(q>0)tryDo(G,'매도 '+s,()=>MM.placeOrder(G.P,G.M,{sym:s,side:'sell',type:'market',qty:q}));};
for(let m=1;m<=months;m++){
  if(type==='A'&&m===1)buy(syms(G)[0],0.5);
  if(type==='B'){ const S=syms(G);const mv=S.map(s=>{const a=G.M.assets[s];const h=a.c||[];return [s,h.length>21?h[h.length-1]/h[h.length-22]-1:0]}).sort((a,b)=>b[1]-a[1]);for(const s of Object.keys(G.P.pos||{}))sellAll(s);buy(mv[0][0],0.45);buy(mv[1][0],0.45);}
  if(type==='C'&&m===1)brand=tryDo(G,'1인 사업 창업 tutor',()=>MM.sbFound(G,'tutor','에블린과외','local'));
  if(type==='C'&&m===12&&G.P.cash>3e6)tryDo(G,'두 번째 사업 stall',()=>MM.sbFound(G,'stall','길거리','local'));
  if(type==='D'){ if(m===1){brand=tryDo(G,'카페 창업',()=>MM.sbFound(G,'cafe','한잔','univ'));} const b=G.P.sb&&G.P.sb.brands[0]; if(b){const id=b.id; if(m%4===0&&b.own<6)tryDo(G,'직영 추가',()=>MM.sbOpen(G,id,1,'local')); if(m===24)tryDo(G,'가맹 시작',()=>MM.sbFranchise(G,id,{})); if(!b.corp&&MM.sbIncorpCheck(G,b).ok)tryDo(G,'법인 전환',()=>MM.sbIncorp(G,id));}}
  if(type==='E'){ if(m===1){co=tryDo(G,'회사 설립',()=>MM.bizFound(G,{mk:'soft',name:'에블린소프트',tick:'EVSW',cap:3e8}));} if(m===6){const L=tryDo(G,'인수 후보',()=>MM.maList(G));if(L&&L.length){fail.push('인수 후보 '+L.length+'개');}} if(m===12)tryDo(G,'지주회사',()=>MM.bizFound(G,{hold:1,mk:'hold',name:'에블린홀딩스',tick:'EVH',cap:2e8}));}
  if(type==='F'){ const it=MM.LX_ITEMS.filter(x=>MM.lxAfford(G,x.p||x.price)!==false).slice(-1)[0]; if(m%2===0){const sku=MM.LX_ITEMS[(m*7)%MM.LX_ITEMS.length].sku||MM.LX_ITEMS[(m*7)%MM.LX_ITEMS.length].id;tryDo(G,'쇼핑 '+sku,()=>MM.lxBuy(G,sku));} if(m===3)tryDo(G,'이사',()=>MM.lxMove(G,MM.LX_HOMES[8].k||8,'buy'));}
  if(type==='G'&&m===2){uni=tryDo(G,'대학 설립',()=>MM.acFound(G,'에블린대학교',50e8));}
  if(type==='G'&&m===4)tryDo(G,'학과',()=>MM.acDept(G,'cs'));
  if(type==='H'&&m===2){const c=tryDo(G,'FO 개설 가능',()=>MM.foCanOpen(G));fo=tryDo(G,'FO 개설',()=>MM.foOpen(G));tryDo(G,'FO 출자',()=>MM.foFund(G,300e8));}
  step(G,21);
  const d=dlg(G);log.push({m,nw:Math.round(W(G)),cash:Math.round(G.P.cash),...d,lv:G.P.lv,feed:(G.P.feed||[]).length,pend:!!G.P.pend});
}
const save=MM.serialize(G);fs.writeFileSync(`${process.env.OUT||require('os').tmpdir()}/${type}.save`,save);
const pick=[1,3,6,12,24,36,60].filter(x=>x<=months).map(x=>log[x-1]);
console.log(JSON.stringify({type,months,seed,size:save.length,pick,fails:fail.slice(0,12),failN:fail.length,audit:(MM.audit(G.P,G.M)||[]).length}));
