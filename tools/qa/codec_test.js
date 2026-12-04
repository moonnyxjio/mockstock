const ROOT = process.env.ROOT || require('path').resolve(__dirname, '../..'), OUT = process.env.OUT || require('os').tmpdir();
const MM=require('./load.js')(ROOT);
const cases=['','a','aaaaaaaaaaaaaaaaaaaaaaaaaaaa','{"k":"한글 테스트 \\" ✓","n":[1,2,3]}', 'x'.repeat(200000), JSON.stringify({s:'가'.repeat(1000)})];
let rnd=1; const r=()=>{rnd=(rnd*1103515245+12345)&0x7fffffff;return rnd;}; let big=''; for(let i=0;i<300000;i++) big+=String.fromCharCode(32+r()%95); cases.push(big);
for(const c of cases){ const p=MM.pack(c), u=MM.unpack(p); const same = c.includes('가')||/[^\x00-\x7f]/.test(c) ? JSON.stringify(JSON.parse(u))===JSON.stringify(JSON.parse(c)) : u===c; if(!same) {console.log('FAIL',c.slice(0,40)); process.exit(1);} if(/[\ud800-\udfff]/.test(p)) {console.log('SURROGATE'); process.exit(1);} }
console.log('edge ok');
const G=MM.newGame({seed:6,camp:'free',diff:'sandbox',cap:3e10,allOpen:true,path:'founder'});
for(let d=0;d<252*20;d++)MM.advance(G);
const s=MM.serialize(G); let t=Date.now(); const p=MM.pack(s); const tp=Date.now()-t; t=Date.now(); const u=MM.unpack(p); const tu=Date.now()-t;
const G2=MM.restore(u); console.log('raw',s.length,'packed',p.length,'ratio',(s.length/p.length).toFixed(1),'pack ms',tp,'unpack ms',tu,'restore same', Math.abs(MM.wealth(G2.P,G2.M).total-MM.wealth(G.P,G.M).total)<1, 'rsOK',G2.rsOK, 'eq JSON', JSON.stringify(JSON.parse(u))===JSON.stringify(JSON.parse(s)));
