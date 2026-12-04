const ROOT = process.env.ROOT || require('path').resolve(__dirname, '../..'), OUT = process.env.OUT || require('os').tmpdir();
const MM=require('./load.js')(ROOT);
const G=MM.newGame({seed:6,camp:'free',diff:'sandbox',cap:3e10,allOpen:true,path:'founder'});
// 봇 없이 세계만 20년 — 플레이어 행동과 무관한 증가분
for(let d=0;d<252*20;d++){MM.advance(G); if(d%(252*5)===0){const s=MM.serialize(G);console.log('year',d/252,'KB',Math.round(s.length/1024));}}
const P=JSON.parse(MM.serialize(G)).player; const sz=(o)=>JSON.stringify(o).length;
const top=Object.keys(P).map(k=>[k,sz(P[k])]).sort((a,b)=>b[1]-a[1]).slice(0,8); console.log(top.map(([k,v])=>k+':'+Math.round(v/1024)+'KB').join(' '));
for(const k of top.slice(0,3).map(x=>x[0])) if(P[k]&&typeof P[k]==='object') console.log(k, Object.keys(P[k]).map(j=>[j,sz(P[k][j])]).sort((a,b)=>b[1]-a[1]).slice(0,6).map(([j,v])=>j+':'+Math.round(v/1024)+'KB').join(' '));
