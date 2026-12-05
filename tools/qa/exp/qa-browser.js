const http=require('http'),fs=require('fs'),path=require('path'),ROOT=require('path').resolve(__dirname,'../../..'),{chromium,devices}=require(process.env.PLAYWRIGHT||'playwright');
const OUT=''+(process.env.OUT||require('os').tmpdir())+'';fs.mkdirSync(OUT,{recursive:true});
const T={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.woff2':'font/woff2'};
const srv=http.createServer((q,r)=>{const rel=path.normalize(decodeURIComponent(q.url.split('?')[0])).replace(/^[/\\]+/,'')||'index.html',f=path.join(ROOT,rel);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return}r.writeHead(200,{'content-type':T[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
const R={};
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const B=`http://127.0.0.1:${srv.address().port}/`;const br=await chromium.launch();
 const open=async(W,H,touch)=>{const ctx=await br.newContext({viewport:{width:W,height:H},hasTouch:!!touch,isMobile:!!touch,deviceScaleFactor:touch?3:1});const pg=await ctx.newPage();pg._err=[];pg.on('pageerror',e=>pg._err.push(String(e).slice(0,160)));pg.on('console',m=>{if(m.type()==='error'&&!/Failed to load/.test(m.text()))pg._err.push(m.text().slice(0,160))});return {ctx,pg}};
 const metrics=async pg=>pg.evaluate(()=>{const top=document.querySelector('#top'),nav=document.querySelector('nav, .nav, .side'),mg=document.querySelector('.mg-fab, .mgfab, [class*="mg-btn"], .mg-launch');
   const small=[...document.querySelectorAll('button, [data-act], a')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&r.top<innerHeight&&(r.height<32||r.width<32)}).length;
   const allBtn=[...document.querySelectorAll('button, [data-act], a')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&r.top<innerHeight}).length;
   return {topH:top?Math.round(top.getBoundingClientRect().height):null,vh:innerHeight,overflow:document.documentElement.scrollWidth-innerWidth,small,allBtn,minFont:Math.min(...[...document.querySelectorAll('body *')].filter(e=>e.childNodes.length&&[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())&&e.getBoundingClientRect().width>0).slice(0,800).map(e=>parseFloat(getComputedStyle(e).fontSize)))}});
 // 1) 신규 시작 경로 (실제 클릭) — 폭별
 for(const [W,H,touch] of [[360,780,1],[390,844,1],[430,932,1],[768,1024,1],[1280,860,0]]){const {ctx,pg}=await open(W,H,touch);await pg.goto(B);await pg.waitForTimeout(700);
   const m0=await metrics(pg);await pg.screenshot({path:`${OUT}/A_${W}_0start.png`});
   const btn=await pg.$('text=시작하기');if(btn){await btn.click();await pg.waitForTimeout(900);}
   const m1=await metrics(pg);await pg.screenshot({path:`${OUT}/A_${W}_1first.png`});
   const guide=await pg.evaluate(()=>{const g=document.querySelector('.guide, .gq, [class*="guide"]');return g?g.innerText.slice(0,300):''});
   R['start_'+W]={m0,m1,guide,err:pg._err.slice(0,3)};await ctx.close();}
 // 2) 유형별 저장 — 1280 · 390
 const views=['home','market','business','life','shop','office','academy','talk','wealth','league','career'];
 for(const t of 'ABCDEFGH'){const save=fs.readFileSync(`${process.env.OUT||require('os').tmpdir()}/${t}.save`,'utf8');
  for(const [W,H,touch] of [[1280,860,0],[390,844,1]]){const {ctx,pg}=await open(W,H,touch);await pg.goto(B);await pg.waitForTimeout(500);
   await pg.evaluate(v=>{localStorage.clear();localStorage.setItem(MM.UI.KEY,v)},save);await pg.reload();await pg.waitForTimeout(1100);
   for(let i=0;i<8;i++){if(!await pg.$('#modal.on'))break;await pg.evaluate(()=>MM.UI.closeModal());await pg.waitForTimeout(80)}
   const rec={};for(const v of (W>600?views:['home','business','talk','market'])){await pg.evaluate(k=>MM.UI.nav(k),v);await pg.waitForTimeout(350);
     const txt=await pg.evaluate(()=>document.querySelector('main, .main, #app').innerText);const m=await metrics(pg);
     rec[v]={len:txt.length,undef:/undefined|NaN|\[object/.test(txt),neg0:(txt.match(/-0\.0[억만]?/g)||[]).length,ov:m.overflow,topH:m.topH,small:m.small};
     if(['home','business','talk','life','office','academy','wealth'].includes(v)||W<600)await pg.screenshot({path:`${OUT}/${t}_${W}_${v}.png`});}
   // 다음 목표·할 일 패널
   await pg.evaluate(()=>MM.UI.nav('home'));await pg.waitForTimeout(300);
   rec.next=await pg.evaluate(()=>{const s=[...document.querySelectorAll('section, .card, .panel')].find(e=>/다음 목표|지금 할 일/.test(e.innerText));return s?s.innerText.slice(0,240):'(없음)'});
   rec.unread=await pg.evaluate(()=>{const b=document.querySelector('.mg-badge, .badge, [class*="unread"]');return b?b.innerText:''});
   rec.err=pg._err.slice(0,4);R[t+'_'+W]=rec;await ctx.close();}}
 // 3) 1개월 버튼 체감: A 저장에서 '1개월' 12번 클릭 — 토스트·메신저 알림 수
 {const save=fs.readFileSync(''+(process.env.OUT||require('os').tmpdir())+'/A.save','utf8');const {ctx,pg}=await open(1280,860);await pg.goto(B);await pg.waitForTimeout(400);await pg.evaluate(v=>{localStorage.clear();localStorage.setItem(MM.UI.KEY,v)},save);await pg.reload();await pg.waitForTimeout(1000);
  let toasts=0,modals=0;const t0=Date.now();const per=[];for(let i=0;i<12;i++){const b=await pg.$('button:has-text("1개월")');const s=Date.now();await b.click();await pg.waitForTimeout(300);per.push(Date.now()-s);toasts+=await pg.evaluate(()=>document.querySelectorAll('#toasts > *').length);while(await pg.$('#modal.on')){modals++;await pg.evaluate(()=>MM.UI.closeModal());await pg.waitForTimeout(60)}}
  await pg.screenshot({path:`${OUT}/A_1280_after12months.png`});R.month12={toastsSeen:toasts,modals,clickMs:per,err:pg._err.slice(0,3),dlg:await pg.evaluate(()=>{const D=MM.UI.S.G.P.dlg;return{inbox:D.inbox.length,unread:(MM.ciUnread?MM.ciUnread(MM.UI.S.G):null)}})};await ctx.close();}
 fs.writeFileSync(''+(process.env.OUT||require('os').tmpdir())+'/browser.json',JSON.stringify(R,null,1));console.log('ok');await br.close();srv.close();})().catch(e=>{console.error(e);process.exit(1)});
