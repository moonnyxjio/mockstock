// PR #1 통합 검증: 저장 형식 버전(fmt) + 저장 압축(MMZ1)이 함께 동작하는지
const p=require('path').join(__dirname,'../../../js')+'/';globalThis.window=globalThis;['build','data','engine','ledger','analytics','savecodec','game','drama','biz','world','talent','tech','deal','group','exit','life','estate','store','gov','academy','board','office-text','office'].forEach(f=>require(p+f+'.js'));
const MM=globalThis.MM; let fail=0; const ok=(c,m)=>{ if(!c){fail++;console.log('  FAIL',m);} }; const step=(G,n)=>{ for(let i=0;i<n;i++){ if(G.P.pend) MM.decide(G,G.P.pend.def); MM.advance(G);} }; const nw=G=>MM.wealth(G.P,G.M).total;
const G=MM.newGame({seed:9,camp:'free',diff:'normal',monthly:0}); MM.flow(G.P,G.M,500e8); step(G,21); MM.bizFound(G,{mk:'soft',name:'가온',tick:'GAON',cap:50e8}); MM.acFound(G,'가온대',300e8); step(G,300);
const raw=MM.serialize(G), o=JSON.parse(raw); ok(o.fmt===MM.SAVE_VER,'저장에 fmt 기록'); console.log('저장 형식 fmt',o.fmt,'· 엔진',o.ver,'· 크기',Math.round(raw.length/1024)+'KB');
const z=MM.pack(raw); ok(z.startsWith('MMZ1')&&MM.unpack(z)===raw.replace(/[\u0080-￿]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0')),'압축 왕복'); console.log('압축',Math.round(z.length/1024)+'KB (',(raw.length/z.length).toFixed(1)+'배 )');
const A=MM.restore(raw), B=MM.restore(z), C=MM.restore('  \n'+z); ok(Math.abs(nw(A)-nw(G))<1&&Math.abs(nw(B)-nw(G))<1&&Math.abs(nw(C)-nw(G))<1,'평문·압축·앞 공백 모두 복원'); step(A,42); step(B,42); ok(Math.abs(nw(A)-nw(B))<1,'평문 복원 = 압축 복원 (42일 뒤)');
const old=Object.assign({},o); delete old.fmt; const D=MM.restore(JSON.stringify(old)); ok(Math.abs(nw(D)-nw(G))<1,'fmt 없는 옛 저장'); ok(JSON.parse(MM.serialize(D)).fmt===MM.SAVE_VER,'다시 저장하면 fmt가 붙는다');
const E=MM.restore(MM.pack(JSON.stringify(old))); ok(Math.abs(nw(E)-nw(G))<1,'fmt 없는 옛 저장을 압축한 것');
let e1=''; try{ MM.restore(JSON.stringify(Object.assign({},o,{fmt:99}))); }catch(e){ e1=e.message; } ok(/더 새 버전/.test(e1),'더 새 형식은 거절'); console.log('더 새 형식:',e1.slice(0,60));
let e2=''; try{ MM.restore(z.slice(0,z.length>>1)); }catch(e){ e2=e.message; } ok(!!e2,'잘린 압축 저장은 오류'); console.log('잘린 저장:',e2.slice(0,40));
const fs=require('fs'); for(const f of ['/tmp/old77.json','/tmp/old76.json']) if(fs.existsSync(f)){ const H=MM.restore(fs.readFileSync(f,'utf8')); step(H,30); ok(MM.audit(H.P,H.M).length===0,'실제 옛 저장 '+f); console.log('실제 옛 저장',f,'복원·30일 진행 감사',MM.audit(H.P,H.M).length); }
console.log(fail?'FAIL '+fail:'ALL OK');
