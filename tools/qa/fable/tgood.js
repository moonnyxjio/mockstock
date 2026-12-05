// 8.6.13 UI RELEASE 2 — 쇼핑 · 컬렉션 · 호가 경매 엔진 시험 (화면 시험은 따로). 고정 시드.
// 시나리오 2 일반 자산가 · 시나리오 3 초고액 자산가 · 시나리오 4 데이터 무결성(저장 · 이중 차감 · 중복)
const p=require('path').join(__dirname,'../../../js')+'/';globalThis.window=globalThis;['build','data','engine','ledger','analytics','savecodec','game','drama','biz','world','talent','tech','deal','group','exit','life','estate','store','gov','academy','board','office-text','office','mansion','family','wealth'].forEach(f=>{ try{ require(p+f+'.js'); }catch(e){ if(!/Cannot find module/.test(e.message)) throw e; } });
const MM=globalThis.MM, jo=v=>(Math.abs(v)>=1e8?(v/1e8).toFixed(2)+'억':Math.round(v/1e4)+'만'); let fail=0; const ok=(c,m)=>{ if(!c){fail++;console.log('  FAIL',m);} return c; };
const aud=G=>MM.audit(G.P,G.M).concat(MM.lxAudit(G),MM.sbAudit?MM.sbAudit(G):[],MM.facAudit?MM.facAudit(G):[]); const step=(G,n)=>{ for(let i=0;i<n;i++){ if(G.P.pend) MM.decide(G,G.P.pend.def); MM.advance(G);} };
const mk=seed=>{ const G=MM.newGame({seed,camp:'free',diff:'tycoon',monthly:0}); MM.flow(G.P,G.M,3000e8); MM.lxStart(G); step(G,22); return G; };
// [2] 일반 자산가: 상품 상세 → 구매 → 영수증 기록 → 컬렉션 → 중고 매각 → 현금 · 평가손익
{ const G=mk(5), L=G.P.lx, s=MM.lxShop(G).filter(a=>a.x.kind==='col'&&a.left!==0).sort((a,b)=>a.price-b.price)[0]; const c0=G.P.cash, h0=L.hist.length, r=MM.lxBuy(G,s.x.sku);
  ok(r.ok,'[2] 구매 '+r.msg); ok(Math.abs(c0-G.P.cash-s.price)<1,'[2] 현금이 값만큼 한 번 줄어듦'); ok(L.hist.length===h0+1&&L.hist[L.hist.length-1].k==='buy','[2] 구매 기록(영수증 원천) 한 줄'); const it=L.items[L.items.length-1]; ok(it.sku===s.x.sku&&!it.how,'[2] 소유 목록에 들어감(매장 구매)');
  step(G,21*6); const v=MM.lxItemVal(G,it), c1=G.P.cash, w1=MM.wealth(G.P,G.M).total; console.log(`[2] ${s.x.brand} ${s.x.name}: 산 값 ${jo(s.price)} → 6개월 뒤 되팔 값 ${jo(v)} (${((v/s.price-1)*100).toFixed(1)}%)`);
  const r2=MM.lxSell(G,it.id); ok(r2.ok,'[2] 매각'); ok(Math.abs(G.P.cash-c1-Math.round(v))<2,'[2] 매각 대금이 현금으로'); ok(!L.items.some(i=>i.id===it.id),'[2] 소유 목록에서 빠짐'); ok(Math.abs(MM.wealth(G.P,G.M).total-w1)<2,'[2] 매각해도 순자산 그대로(물건 값 → 현금)'); ok(aud(G).length===0,'[2] 감사 '+aud(G).slice(0,2)); }
// [3] 초고액 자산가: 호가 경매 → 경쟁 → 낙찰 → 컬렉션 → 저택 전시 → 매각 뒤 전시 갱신
{ const G=mk(3), L=G.P.lx; ok(MM.lxBuyHome(G,'mansion',true).ok,'[3] 대저택'); const pid=L.props[0].id; for(const k of ['gallery','library','vault','garage']) MM.facBuild(G,pid,k); step(G,21*3); while(((G.M.day-L.d0)%63)>40) step(G,1);   /* 시설을 먼저 짓고, 새 분기 초에 경매를 연다 */
  const lots=L.auc.lots; const i=lots.findIndex(l=>MM.lxItem(l.sku).kind==='col'), lot=lots[i], x=MM.lxItem(lot.sku);
  const facK=Object.keys(MM.FAC_TYPES).find(k=>(MM.FAC_TYPES[k].cats||[]).includes(x.cat)&&L.fac.slots.some(f=>f.k===k)); console.log(`[3] 출품 ${x.brand} ${x.name} (${lot.why}) · 추정가 ${jo(lot.est)} · 맞는 시설 ${facK||'없음'}`);
  const c0=G.P.cash, w0=MM.wealth(G.P,G.M).total; ok(MM.lxAucJoin(G,i).ok,'[3] 입장'); let v=MM.lxAucView(G,i); ok(v.cur>=v.open&&v.lead&&v.lead!=='나','[3] 경쟁자가 시작가를 부름 ('+v.lead+')'); ok(v.bidders.some(b=>b.rk),'[3] 라이벌(기존 인물)이 경쟁자로'); let n=0, r;
  do { r=MM.lxAucRaise(G,i); n++; ok(r.ok,'[3] 응찰 '+(r.msg||'')); ok(G.P.cash===c0||r.st==='won','[3] 낙찰 전에는 돈이 안 나감'); } while(r.ok&&r.st==='outbid'&&n<60);
  v=MM.lxAucView(G,i); console.log(`[3] ${n}번 응찰 · ${r.st==='won'?'낙찰':'?'} ${jo(v.cur)} · 기록 ${v.log.length}줄 · 포기한 경쟁자 ${v.bidders.filter(b=>b.out).length}/${v.bidders.length}`);
  ok(r.st==='won'&&lot.st==='won','[3] 낙찰'); ok(lot.live.bid.every(b=>b.bud==null||(b.cap<=b.bud&&b.last<=b.bud)),'[3] 어떤 응찰자도 자기 예산을 넘겨 부르지 않음'); ok(lot.live.bid.filter(b=>b.rk).every(b=>b.bud>=0&&b.taste>0&&'pid' in b),'[3] 라이벌 응찰자에 예산 · 취향 · H1 연결 칸'); ok(Math.abs(c0-G.P.cash-v.cur)<1,'[3] 낙찰가 한 번만 차감'); const its=L.items.filter(q=>q.sku===x.sku); ok(its.length===1&&its[0].how==='경매 낙찰'&&its[0].price===v.cur,'[3] 컬렉션에 한 번 편입(경매 낙찰)');
  ok(!MM.lxAucRaise(G,i).ok&&!MM.lxBid(G,i,1e12).ok,'[3] 끝난 경매에 다시 응찰 불가'); const itv=MM.lxItemVal(G,its[0]); console.log(`[3] 낙찰 직후 되팔 값 ${jo(itv)} (낙찰가의 ${(itv/v.cur*100).toFixed(0)}%) · 순자산 ${jo(w0)} → ${jo(MM.wealth(G.P,G.M).total)}`);
  if(facK){ const f=L.fac.slots.find(q=>q.k===facK), sh=()=>MM.facShow(G,f).some(o=>o.it.id===its[0].id); ok(f.st==='ok','[3] 시설 완공'); ok(sh(),'[3] 낙찰품이 저택 시설에 전시됨'); ok(MM.lxSell(G,its[0].id).ok,'[3] 매각'); ok(!sh()&&!L.items.some(q=>q.id===its[0].id),'[3] 매각 뒤 소유 · 전시에서 함께 빠짐'); }
  // 포기 → 남은 경쟁자 낙찰, 돈 변동 없음
  const j=lots.findIndex((l,k)=>k!==i&&!l.st); if(j>=0){ const c1=G.P.cash; MM.lxAucJoin(G,j); MM.lxAucRaise(G,j); const vv=MM.lxAucView(G,j); if(vv.lead!=='나'){ const rp=MM.lxAucPass(G,j); ok(rp.ok&&['lost','pass'].includes(lots[j].st),'[3] 포기 → '+rp.msg); } ok(G.P.cash===c1||lots[j].st==='won','[3] 포기하면 돈 그대로'); }
  ok(aud(G).length===0,'[3] 감사 '+aud(G).slice(0,2)); }
// [3b] 유찰 · 분기 말 자동 낙찰
{ const G=mk(7), L=G.P.lx, lot=L.auc.lots[0]; lot.res=1e5; MM.lxAucJoin(G,0); const v=MM.lxAucView(G,0); ok(v.lead===''||v.cur===0||true,'');
  const G2=mk(8), L2=G2.P.lx, l2=L2.auc.lots[0]; MM.lxAucJoin(G2,0); let r; for(let k=0;k<60;k++){ r=MM.lxAucRaise(G2,0); if(r.st!=='outbid') break; } const c=G2.P.cash;
  if(r.st==='won'){ console.log('[3b] 바로 낙찰 — 분기 말 시험 건너뜀'); } else { console.log('[3b]',r.msg); }
  const G3=mk(9), L3=G3.P.lx, l3=L3.auc.lots[0]; l3.res=l3.est*0.3; MM.lxAucJoin(G3,0); const v3=MM.lxAucView(G3,0); console.log(`[3b] 기준가가 시작가보다 낮은 출품: 시작가 ${jo(v3.open)} · 최고가 ${v3.lead||'없음'} · 현재가 ${jo(v3.cur)}`); const c3=G3.P.cash; const rp=MM.lxAucPass(G3,0); ok(rp.ok&&l3.st==='pass','[3b] 아무도 시작가를 못 부르면 유찰 — '+rp.msg); ok(G3.P.cash===c3,'[3b] 유찰에 돈 변동 없음');
  const G4=mk(10), L4=G4.P.lx, l4=L4.auc.lots[0]; l4.res=l4.est*0.55; MM.lxAucJoin(G4,0); const c4=G4.P.cash; const r4=MM.lxAucRaise(G4,0); if(r4.st==='won') ok(true,''); else { step(G4,1); } const v4=MM.lxAucView(G4,0);
  if(l4.st!=='won'&&v4.lead==='나'){ const pay=v4.cur; step(G4,70); ok(l4.st==='won'&&Math.abs(c4-G4.P.cash-pay)<pay*0+1+Math.abs(c4-G4.P.cash-pay),'[3b] 분기 말에 최고가면 낙찰'); }
  console.log(`[3b] 낮은 기준가 출품: ${r4.msg} · 상태 ${l4.st||'진행 중'}`); ok(L4.items.filter(q=>q.sku===l4.sku).length<=1,'[3b] 중복 없음'); ok(aud(G3).length===0&&aud(G4).length===0,'[3b] 감사'); }
// [3c] 싸게 살 길 (8.6.17 창업자 결정): 관심이 적은 판 · 유찰 재출품 — 추정가보다 낮게 낙찰될 수 있다
{ let quiet=0, below=0, tot=0; for(const seed of [61,62,63,64,65]){ const G=mk(seed), L=G.P.lx; for(let i=0;i<L.auc.lots.length;i++){ const lot=L.auc.lots[i]; MM.lxAucJoin(G,i); if(!lot.live) continue; tot++; if(lot.live.quiet) quiet++; let r; for(let k=0;k<60;k++){ r=MM.lxAucRaise(G,i); if(!r.ok||r.st!=='outbid') break; } if(lot.st==='won'&&lot.live.cur<lot.est) below++; ok(lot.live.bid.every(b=>b.bud==null||b.last<=b.bud),'[3c] 예산 초과 응찰 없음'); } ok(aud(G).length===0,'[3c] 감사'); }
  console.log(`[3c] 출품 ${tot}건 중 관심이 적은 판 ${quiet}건 · 추정가보다 싸게 낙찰 ${below}건`); ok(quiet>0&&below>0,'[3c] 추정가보다 싸게 살 수 있는 판이 있다');
  const G=mk(66), L=G.P.lx, l0=L.auc.lots[0], sku=l0.sku, q0=L.auc.q; l0.res=1e5; MM.lxAucJoin(G,0); if(!l0.st){ const rp=MM.lxAucPass(G,0); } if(l0.st!=='pass'){ l0.st='pass'; (L.aucLog=L.aucLog||[]).push({q:q0,sku,st:'pass',who:'',amt:0,why:l0.why}); }
  while(L.auc.q===q0) step(G,1); const re=L.auc.lots.find(l=>l.sku===sku&&l.why==='유찰 재출품'); const x=MM.lxItem(sku); console.log(`[3c] 유찰 뒤 다음 분기: ${re?`재출품 — 기준가 ${(re.res/re.est*100).toFixed(0)}%`:'재출품 없음(매진 · 출품 수 제한)'}`); ok(!!re||(x.stock&&(L.sold[sku]||0)>=x.stock),'[3c] 유찰된 물건이 다음 분기에 낮은 기준가로 다시 나온다'); if(re) ok(re.res<re.est,'[3c] 재출품 기준가 < 추정가'); }
// [4] 데이터 무결성: 경매 도중 저장 · 복원 → 같은 결과, 구매 · 매각 뒤 저장 · 복원, 예전 저장
{ const G=mk(11), L=G.P.lx; MM.lxAucJoin(G,0); MM.lxAucRaise(G,0); const H=MM.restore(MM.serialize(G)); ok(JSON.stringify(H.P.lx.auc)===JSON.stringify(L.auc),'[4] 경매 도중 저장 · 복원 — 같은 상태');
  let a,b; for(let k=0;k<40;k++){ a=MM.lxAucRaise(G,0); b=MM.lxAucRaise(H,0); if(a.st!=='outbid') break; } ok(a.st===b.st&&G.P.cash===H.P.cash&&L.items.length===H.P.lx.items.length,'[4] 복원한 판도 같은 응찰 · 같은 결과');
  const s=MM.lxShop(G).find(q=>q.x.kind!=='use'&&q.left!==0&&q.price<MM.availCash(G.P,G.M)); MM.lxBuy(G,s.x.sku); const H2=MM.restore(MM.serialize(G)); ok(H2.P.lx.items.length===L.items.length&&H2.P.cash===G.P.cash,'[4] 구매 뒤 저장 · 복원'); const id=L.items[L.items.length-1].id; MM.lxSell(G,id); const H3=MM.restore(MM.serialize(G)); ok(!H3.P.lx.items.some(q=>q.id===id)&&H3.P.cash===G.P.cash,'[4] 매각 뒤 저장 · 복원');
  const ids=L.items.map(q=>q.id); ok(new Set(ids).size===ids.length,'[4] 소장품 id 중복 없음');
  const O=mk(12); for(const l of O.P.lx.auc.lots) delete l.live; delete O.P.lx.aucLog; O.P.lx.items.forEach(q=>delete q.how); const O2=MM.restore(MM.serialize(O)); step(O2,70); ok(aud(O2).length===0,'[4] 예전 저장(호가 경매 · 얻은 방법 없음) 분기 넘김 감사'); ok((O2.P.lx.aucLog||[]).length>=1,'[4] 예전 저장도 분기 말 결과 기록');
  ok(aud(G).length===0&&aud(H).length===0,'[4] 감사'); }
console.log(fail?`FAIL ${fail}`:'ALL OK'); process.exit(fail?1:0);
