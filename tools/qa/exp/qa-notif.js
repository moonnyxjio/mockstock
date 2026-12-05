const http=require('http'),fs=require('fs'),path=require('path'),ROOT=require('path').resolve(__dirname,'../../..'),{chromium}=require(process.env.PLAYWRIGHT||'playwright');
const T={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.woff2':'font/woff2'};
const srv=http.createServer((q,r)=>{const rel=path.normalize(decodeURIComponent(q.url.split('?')[0])).replace(/^[/\\]+/,'')||'index.html',f=path.join(ROOT,rel);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return}r.writeHead(200,{'content-type':T[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const B=`http://127.0.0.1:${srv.address().port}/`;const br=await chromium.launch();const OUT={};
for(const t of process.argv.slice(2)){const ctx=await br.newContext({viewport:{width:1280,height:860}});const pg=await ctx.newPage();await pg.goto(B);await pg.waitForTimeout(400);
 await pg.evaluate(v=>{localStorage.clear();localStorage.setItem(MM.UI.KEY,v)},fs.readFileSync(''+(process.env.OUT||require('os').tmpdir())+'/'+t+'.save','utf8'));await pg.reload();await pg.waitForTimeout(900);
 await pg.evaluate(()=>{window.__T=[];const o=MM.UI.toast;MM.UI.toast=function(m,c){window.__T.push([String(m).replace(/<[^>]+>/g,'').slice(0,90),c||'']);return o.apply(this,arguments)}});
 for(let i=0;i<8;i++){if(!await pg.$('#modal.on'))break;await pg.evaluate(()=>MM.UI.closeModal());await pg.waitForTimeout(60)}
 const d0=await pg.evaluate(()=>MM.UI.S.G.M.day);let clicks=0,modals=[],stops=0;const t0=Date.now();
 while((await pg.evaluate(()=>MM.UI.S.G.M.day))-d0<252&&clicks<60){const b0=await pg.evaluate(()=>MM.UI.S.G.M.day);const btn=await pg.$('button:has-text("1년")');await btn.click();clicks++;
   for(let w=0;w<120;w++){await pg.waitForTimeout(250);const busy=await pg.evaluate(()=>!!(MM.UI.S.long||MM.UI.S.busy||MM.UI.S.auto));if(!busy)break}
   const b1=await pg.evaluate(()=>MM.UI.S.G.M.day);if(b1-b0<252&&b1-d0<252)stops++;
   while(await pg.$('#modal.on')){modals.push(await pg.evaluate(()=>document.querySelector('#modal .dlg h3, #modal .h, #modal header')?.innerText||document.querySelector('#modal').innerText.slice(0,40)));await pg.evaluate(()=>MM.UI.closeModal());await pg.waitForTimeout(60)}}
 const toasts=await pg.evaluate(()=>window.__T);const D=await pg.evaluate(()=>MM.UI.S.G.P.dlg.inbox.length);
 OUT[t]={clicksFor1yr:clicks,stops,modals:modals.length,modalTitles:[...new Set(modals.map(x=>String(x).split('\n')[0]))].slice(0,12),toasts:toasts.length,toastKinds:toasts.reduce((a,[m,c])=>(a[c||'plain']=(a[c||'plain']||0)+1,a),{}),toastSample:toasts.slice(0,25).map(x=>x[1]+'|'+x[0]),sec:Math.round((Date.now()-t0)/1000)};
 await ctx.close();}
fs.writeFileSync(''+(process.env.OUT||require('os').tmpdir())+'/notif.json',JSON.stringify(OUT,null,1));console.log(JSON.stringify(OUT).slice(0,3000));await br.close();srv.close()})().catch(e=>{console.error(e);process.exit(1)});
