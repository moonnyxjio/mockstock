const http=require('http'),fs=require('fs'),path=require('path');
/* 메신저 결재 · 일정 카드 시험(브라우저): 카드 글(일정 요청은 종류 · 날짜 · 사유), 하루가 지나도 바뀐 게 없으면 메신저를 다시 만들지 않는지(40일 동안 다시 만든 횟수), 단추 처리.
   실행: node tools/qa/ci/p-mg-redraw.cjs [진행할 년수]  (W=390 으로 좁은 화면) */
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
const ROOT=process.env.ROOT||path.join(__dirname,'..','..','..');
const srv=http.createServer((q,s)=>{const f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/,'')||'index.html');if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){s.writeHead(404);s.end();return;}s.writeHead(200,{'content-type':f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':f.endsWith('.woff2')?'font/woff2':'text/html'});fs.createReadStream(f).pipe(s);});
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const B=`http://127.0.0.1:${srv.address().port}/index.html`;
const br=await chromium.launch(),pg=await br.newPage({viewport:{width:+(process.env.W||1280),height:860}});const errs=[];pg.on('pageerror',e=>errs.push(String(e)));pg.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await pg.goto(B);await pg.waitForTimeout(800);
await pg.click('[data-act="onbStart"], [data-act="startGame"]');await pg.waitForTimeout(800);
const close=async()=>{for(let i=0;i<12;i++){const b=await pg.$('#modal.on .f button:last-child')||await pg.$('#modal.on button');if(!b)break;await b.click();await pg.waitForTimeout(100);}};await close();
const Y=+(process.argv[2]||0);
const r=await pg.evaluate(Y=>{const UI=MM.UI,S=UI.S,G=S.G;const t0=performance.now();for(let i=0;i<Y*252;i++){MM.advance(G);}
 const tAdv=performance.now()-t0;
 // inject an ap.req exactly as appt.js does
 const A=MM.apState(G);A.seq++;const it={id:'A'+A.seq,d0:G.M.day,moves:0,by:null,proxy:null,log:[],res:null,src:'npc',st:'req',type:'ir',who:{key:'org:deal:x',name:'에듀버스',src:'org'},day:G.M.day+5,slot:1,place:'out',until:G.M.day+4,purpose:'social',why:'에듀테크 · 기업가치 120억 원',whyK:'ir'};A.items.push(it);
 MM.icEvent(G,'ap.req',{src:'appt',key:it.who.key,name:it.who.name,role:'org'},{appt:it.id,type:it.type,day:it.day,why:'ir',act:['accept','decline']});
 UI.render();const sz=JSON.stringify(S.P).length;return {tAdv,sz,ic:UI.mgIcPending().length,date:MM.dateOf(G.M.day)}},Y);
console.log('state',r);
await close();
await pg.click('.mg-fab');await pg.waitForTimeout(300);
const prof=await pg.evaluate(()=>{const UI=MM.UI;const m=k=>{const a=performance.now();k();return performance.now()-a};
 const dr=[];for(let i=0;i<5;i++)dr.push(m(()=>UI.mgDraw()));const rr=[];for(let i=0;i<3;i++)rr.push(m(()=>UI.render()));const sv=[];for(let i=0;i<3;i++)sv.push(m(()=>UI.save()));
 return {draw:dr.map(x=>x.toFixed(1)),render:rr.map(x=>x.toFixed(1)),save:sv.map(x=>x.toFixed(1)),card:(document.querySelector('[data-act="mgIc"]')||{}).outerHTML?document.querySelector('.mg-row.new').innerText.slice(0,200):null}});
await pg.screenshot({path:require('os').tmpdir()+'/mg-card-'+(process.env.W||1280)+'.png'});console.log('prof',JSON.stringify(prof,null,0));
const dif=await pg.evaluate(()=>{const UI=MM.UI;const out=[];for(let i=0;i<4;i++){const a=document.getElementById('mg-root').innerHTML;const b0=document.querySelector('[data-act="mgIc"]')||document.querySelector('.mg-fab');UI.advance(1);const b=document.getElementById('mg-root').innerHTML;let k=0;while(k<a.length&&a[k]===b[k])k++;out.push({same:a===b,btnKept:b0&&b0.isConnected,at:k,a:a.slice(Math.max(0,k-80),k+80),b:b.slice(Math.max(0,k-80),k+80)});}return out;});
console.log(JSON.stringify(dif,null,1));
const reb=await pg.evaluate(()=>{const UI=MM.UI,root=document.getElementById('mg-root');let n=0;const mo=new MutationObserver(m=>{if(m.some(x=>x.target===root&&x.type==='childList'))n++;});mo.observe(root,{childList:true});for(let i=0;i<40;i++)UI.advance(1);n+=mo.takeRecords().filter(x=>x.target===root).length;mo.disconnect();return n;});
console.log('rebuilds in 40 days',reb);
const stab=await pg.evaluate(()=>{const UI=MM.UI;const b=document.querySelector('.mg-fab');const body=document.querySelector('.mg-body');let replaced=0;const t0=performance.now();for(let i=0;i<10;i++){UI.advance(1);if(!b.isConnected)replaced++;}return {sameButtonAfter10Days:b.isConnected,ms:((performance.now()-t0)/10).toFixed(1)};});
console.log('stability',stab);
// click accept and time to next frame
const t=await pg.evaluate(()=>new Promise(res=>{const b=document.querySelector('[data-act="mgIc"]');if(!b)return res(-1);const a=performance.now();b.click();requestAnimationFrame(()=>requestAnimationFrame(()=>res(performance.now()-a)));}));
console.log('click->paint ms',t.toFixed(1),'remaining cards',await pg.evaluate(()=>MM.UI.mgIcPending().length));
await pg.screenshot({path:require('os').tmpdir()+'/mg-'+Y+'.png'});
console.log('errors',errs.slice(0,5));await br.close();srv.close();})();
