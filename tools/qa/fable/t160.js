// 두 작업(ACADEMY · PRIVATE OFFICE)을 합친 뒤 전체 계층이 함께 도는지 확인
const p=require('path').join(__dirname,'../../../js')+'/';globalThis.window=globalThis;['data','engine','ledger','analytics','game','drama','biz','world','talent','tech','deal','group','exit','life','estate','store','gov','academy','board','office-text','office'].forEach(f=>require(p+f+'.js'));
const MM=globalThis.MM; const step=(G,n)=>{ for(let i=0;i<n;i++){ if(G.P.pend) MM.decide(G,G.P.pend.def); MM.advance(G);} };
const aud=G=>MM.audit(G.P,G.M).concat(MM.bizAudit(G.P),MM.talAudit(G),MM.lxAudit(G),MM.sbAudit(G),MM.govAudit(G),MM.acAudit(G),MM.exAudit(G),MM.ofAudit?MM.ofAudit(G):[]);
const G=MM.newGame({seed:23,camp:'free',diff:'normal',monthly:0}); MM.flow(G.P,G.M,3000e8); step(G,21); MM.bizFound(G,{mk:'soft',name:'가온',tick:'GAON',cap:50e8}); MM.lxStart&&!G.P.lx&&MM.lxStart(G); MM.acFound(G,'가온대학교',400e8); MM.sbFound(G,'cafe','한잔','univ'); step(G,600);
const H=MM.restore(MM.serialize(G)); step(G,42); step(H,42); const a=MM.wealth(G.P,G.M).total, b=MM.wealth(H.P,H.M).total;
console.log('비서실 함수',Object.keys(MM).filter(k=>/^of[A-Z]/.test(k)).length,'개 | 2.5년 감사',aud(G).length,aud(G).slice(0,2).join(' / '),'| 저장·이어하기 일치',Math.abs(a-b)<1,'| 대학 졸업생',G.P.ac.alumni,'| 점포',G.P.sb.brands.length);
