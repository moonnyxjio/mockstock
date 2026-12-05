// 헤드리스 로더: index.html 순서대로 DOM 비의존 엔진 파일만 불러온다
const fs=require('fs'),vm=require('vm'),path=require('path');
module.exports=function(root){
  const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
  const files=[...html.matchAll(/<script src="(js\/[^"]+)"/g)].map(m=>m[1]).filter(f=>!/\/ui-|icons|notices|daily|onboard|share/.test(f));
  const ctx={console,Math,Date,JSON,Intl,setTimeout,clearTimeout};ctx.window=ctx;ctx.globalThis=ctx;vm.createContext(ctx);
  for(const f of files) vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),ctx,{filename:f});
  return ctx.MM;
};
