// 8.6.2 창업 대출 난이도 비교 (보고용 · 통과/실패 없음, 감사만 본다)
// 플레이어 모형: 투자는 하지 않고 월 적립금만 받는다. 운영 「충실」. 세 가지:
//  · 계획형(대출): 개점 창의 계획(MM.sbPlan)을 보고 소자본 3업종 × 상권 6곳 중 지금 열 수 있고 운전자금 부족이 없는 곳 가운데 월 손익이 가장 큰 곳, 없으면 부족이 가장 작은 곳을 최대 대출로 연다
//  · 골목 트럭 무계획: 가장 싼 곳(주거지 골목 푸드트럭)을 최대 대출로 바로 열고 설정을 건드리지 않는다
//  · 골목 트럭 경영 계획: 같은 곳 · 같은 대출, 운영 「충실」 · 영업 길게 · 메뉴 집중 · 지역 광고 (8.6.8 BAL-1)
//  · 대출 없음: 계획형과 같은 기준으로, 대출 없이 열 수 있을 때까지 기다린다
//  · 폐업 규칙: 미납금이 6개월 연속 남으면 문을 닫는다(사람이라면 그쯤 포기한다고 봄)
// 지표: 개점 시점, 5년 뒤 살아 있고 최근 12개월 흑자인 비율(성공), 대출이 있는 달 중 연체한 달 비율, 폐업 비율, 5년 뒤 순자산 중앙값, 가게 없이 적립만 한 경우의 순자산
// 사용: node tools/qa/fable/t186diff.js [시드 수=4]
const p=require('path').join(__dirname,'../../../js')+'/';globalThis.window=globalThis;['build','data','engine','ledger','analytics','savecodec','game','drama','biz','world','talent','tech','deal','group','exit','life','estate','store','gov','academy','board','office-text','office'].forEach(f=>require(p+f+'.js'));
const MM=globalThis.MM, N=+process.argv[2]||4, jo=v=>(Math.abs(v)>=1e8?(v/1e8).toFixed(2)+'억':Math.round(v/1e4)+'만'), med=a=>{ const s=a.slice().sort((x,y)=>x-y); return s.length?s[Math.floor(s.length/2)]:NaN; };
const mon=G=>{ for(let i=0;i<21;i++){ if(G.P.pend) MM.decide(G,G.P.pend.def); MM.advance(G);} };
const aud=G=>MM.audit(G.P,G.M).concat(MM.sbAudit(G),MM.lxAudit(G));
function pick(G,mode){ const L=[]; for(const k of ['truck','kiosk','deliv']) for(const r of MM.SB_REGIONS){ const Q=MM.sbLoanQuote(G,k,r.k), ln=mode==='none'?0:Q.max, P=MM.sbPlan(G,k,r.k,ln); if(P.after>=0) L.push({k,r:r.k,P}); }
  if(!L.length) return null; L.sort((a,b)=>(a.P.short>0)-(b.P.short>0)||(a.P.short?a.P.short-b.P.short:b.P.monthly-a.P.monthly)); return L[0]; }
function run(diff,seed,mode){ const G=MM.newGame({seed,camp:'free',diff}); let opened=-1, lateM=0, loanM=0, arr=0, closed=0, what='';
  for(let m=0;m<60;m++){
    if(opened<0&&!closed){ const c=mode==='rush'||mode==='rushplan'?{k:'truck',r:'local'}:pick(G,mode); if(c){ const r=MM.sbFound(G,c.k,'가게',c.r,mode==='none'?0:true); if(r.ok){ opened=m; what=c.k+'@'+c.r; MM.sbSet(G,r.id,mode==='rush'?{}:mode==='rushplan'?{ops:2,hr:1,mn:-1,mkt:1}:{ops:2}); } } }
    mon(G); const L=(G.P.sb&&G.P.sb.loans)||[]; if(L.length){ loanM++; if(L.some(l=>l.late)) lateM++; }
    const b=G.P.sb&&G.P.sb.brands[0]; if(b){ arr=(G.P.arrears||0)>0?arr+1:0; if(arr>=6){ MM.sbShut(G,b.id,b.own); closed=1; } } }
  const b=G.P.sb&&G.P.sb.brands[0], ttm=b?b.hist.slice(-12).reduce((s,h)=>s+h.net,0):0;
  return { opened, what, ok: !!b&&ttm>0, closed, lateR: loanM?lateM/loanM:0, w: MM.wealth(G.P,G.M).total, aud: aud(G).length }; }
function base(diff,seed){ const G=MM.newGame({seed,camp:'free',diff}); for(let m=0;m<60;m++) mon(G); return MM.wealth(G.P,G.M).total; }
const t0=Date.now(); console.log(`난이도 | 시작 자금 | 방식 | 개점(개월, 중앙값 · 못 연 판) | 성공 | 폐업 | 연체 달 비율 | 5년 뒤 순자산 중앙값 | 가게 없이 적립만 | 고른 곳 | 감사`);
for(const d of (process.env.DIFFS?process.env.DIFFS.split(','):Object.keys(MM.DIFF))){ const seeds=[...Array(N)].map((_,i)=>101+i), bw=med(seeds.map(s=>base(d,s)));
  for(const mode of (process.env.MODES||'plan,rush,rushplan,none').split(',')){ const R=seeds.map(s=>run(d,s,mode)), op=R.filter(r=>r.opened>=0);
    console.log(`${MM.DIFF[d].ko} | ${jo(MM.newGame({seed:1,camp:'free',diff:d}).P.cash)} | ${{plan:'계획형 · 대출',rush:'골목 트럭 · 대출 · 무계획(기본 설정)',rushplan:'골목 트럭 · 대출 · 경영 계획(충실 · 영업 길게 · 메뉴 집중 · 마케팅)',none:'계획형 · 대출 없음'}[mode]} | ${op.length?med(op.map(r=>r.opened)):'-'} · ${R.length-op.length}/${R.length} | ${R.filter(r=>r.ok).length}/${R.length} | ${R.filter(r=>r.closed).length}/${R.length} | ${(op.length?op.reduce((s,r)=>s+r.lateR,0)/op.length*100:0).toFixed(0)}% | ${jo(med(R.map(r=>r.w)))} | ${jo(bw)} | ${[...new Set(R.map(r=>r.what).filter(Boolean))].join(' ')} | ${R.reduce((s,r)=>s+r.aud,0)}`); } }
console.log(`(${((Date.now()-t0)/1000).toFixed(0)}초, 시드 ${N}개 · 한 시드 결과로 밸런스를 단정하지 않는다)`);
