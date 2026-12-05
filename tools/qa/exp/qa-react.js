const MM=require(require('path').resolve(__dirname,'../../../tests/load-engine.js'))();
const step=(G,n)=>{for(let i=0;i<n;i++){if(G.P.pend)MM.decide(G,G.P.pend.def);MM.advance(G);}};
const G0=MM.newGame({seed:21,camp:'free',diff:'sandbox',cap:3000e8,allOpen:true});MM.flow(G0.P,G0.M,3000e8-G0.P.cash);
for(const role of ['chief','sec','wm','buyer']){const c=MM.ofCandidates(G0).filter(x=>x.role===role).sort((a,b)=>b.sk-a.sk)[0];MM.ofHire(G0,c.key);}
step(G0,42);const base=MM.serialize(G0);
const R=()=>MM.restore(base);
const msgs=G=>{const D=G.P.dlg;return [...(D.inbox||[]).map(x=>`L:${x.n}:${x.id}:${x.trig||x.kind}:${x.who&&x.who.name}`),...((D.x&&D.x.hist)||[]).map(h=>`C:${h.iid}:${h.id}:${h.name}`)]};
const ctl=R();const before=new Set(msgs(ctl));step(ctl,30);const ctlNew=msgs(ctl).filter(x=>!before.has(x));
const yacht=MM.LX_ITEMS.filter(x=>x.cat==='yacht').sort((a,b)=>b.p-a.p)[0]||MM.LX_ITEMS.filter(x=>x.cat==='yacht')[0];
const acts={
 '연봉 인상(비서실장 ×3회)':G=>{const s=G.P.office.staff.find(x=>x.role==='chief');let r;for(let i=0;i<3;i++)r=MM.ofRaise(G,s.id);return r},
 '해고(개인 비서)':G=>{const s=G.P.office.staff.find(x=>x.role==='sec');return MM.ofFire(G,s.id)},
 '요트 구매':G=>MM.lxBuy(G,yacht.sku),
 '저택 매입·입주':G=>{const h=MM.LX_HOMES[MM.LX_HOMES.length-3];return MM.lxBuyHome(G,h.k,true)},
 '회사 창업':G=>MM.bizFound(G,{mk:'soft',name:'에블린랩',tick:'EVLB',cap:50e8}),
 '대학 설립':G=>MM.acFound(G,'에블린대학교',500e8),
 '장학금':G=>{MM.acFound(G,'에블린대학교',500e8);return MM.acSchol(G,2)},
 '패밀리오피스 설립(조건 미달이면 실패)':G=>MM.foOpen(G),
 '점포 창업':G=>MM.sbFound(G,'cafe','한잔','univ'),
};
const out=[];
for(const [k,f] of Object.entries(acts)){const G=R();const b=new Set(msgs(G));let r;try{r=f(G)}catch(e){r={ok:false,msg:'예외 '+e.message}}step(G,30);const nw=msgs(G).filter(x=>!b.has(x));const diff=nw.filter(x=>!ctlNew.includes(x));
 out.push({act:k,ok:r&&r.ok!==false,msg:r&&r.ok===false?(r.msg||r.why):'',new30:nw.length,ctl30:ctlNew.length,onlyHere:diff.length,sample:diff.slice(0,3)});}
console.log(JSON.stringify(out,null,1));
{const G=R();const s=G.P.office.staff.find(x=>x.role==='chief');console.log('chief',s.name,s.pay);for(let i=0;i<3;i++)MM.ofRaise(G,s.id);console.log('pay after',s.pay);step(G,30);console.log(JSON.stringify(G.P.dlg.inbox.filter(x=>/office/.test(x.trig||'')).map(x=>[x.who.name,x.trig,x.text])));}
