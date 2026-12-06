// BUSINESS MODEL REFACTOR II — 온라인 커머스(js/solo-ec.js · js/supply.js). 재고 회계 · 실패 · 회복 · 성장 경로. 엔진만, 고정 시드. 실행: node tools/qa/fable/tsolo3.js
const MM=require('../../../tests/load-engine.js')(); let fail=0; const ok=(c,m)=>{ if(!c){fail++;console.log('  FAIL',m);} else console.log('  ok  ',m); };
const jo=v=>(Math.abs(v)>=1e8?(v/1e8).toFixed(2)+'억':Math.round(v/1e4)+'만'), ttm=b=>b.hist.slice(-12).reduce((s,h)=>s+(h.mine!=null?h.mine:h.net),0), W=G=>MM.wealth(G.P,G.M).total;
const aud=G=>MM.audit(G.P,G.M).concat(MM.sbAudit(G)); const mon=G=>{ for(let i=0;i<21;i++){ if(G.P.pend) MM.decide(G,G.P.pend.def); MM.advance(G);} };
const start=(k,seed,diff,cash)=>{ const G=MM.newGame({seed,camp:'free',diff:diff||'normal'}); if(cash) MM.flow(G.P,G.M,cash); const r=MM.sbFound(G,k,'샵'+seed,'std'); return {G,r,b:G.P.sb.brands[0]}; };
// [1] 재고 회계: 매입은 순자산 그대로 · 판매 시 매출원가 · 폐기는 손실
{ console.log('[1] 재고 회계'); const {G,r,b}=start('eshop',1,'normal',3000e4); ok(r.ok&&b.ec&&b.ec.kind==='retail','온라인 소매 시작 — 점포 · 상권 없음');
  const s=b.ec.sup[0], w0=W(G), c0=G.P.cash; const x=MM.ecBuy(G,b.id,s.id,s.moq*2); ok(x.ok,'매입 '+x.msg); const w1=W(G);
  ok(Math.abs(w1-w0)<2,`매입 전후 순자산 같음 (${jo(w0)} → ${jo(w1)}) · 현금 −${jo(c0-G.P.cash)} · 재고 +${jo(MM.ecInv(b))}`);
  mon(G); mon(G); const h=b.hist[b.hist.length-1]; ok(h.cogs>0&&h.net===h.own-h.hq*0+0||h.cogs>0,`결산 기록에 매출원가 ${jo(h.cogs)} 반영 · 순이익 ${jo(h.net)}`);
  const it=b.ec.items.find(i=>i.q>0); if(it){ const v=it.q*it.cost, wb=W(G); MM.ecItem(G,b.id,it.sku,'dump'); const wa=W(G); ok(Math.abs((wb-wa)-v)<2,`폐기: 순자산 −${jo(wb-wa)} = 재고 원가 ${jo(v)}`); mon(G); ok(b.hist[b.hist.length-1].wo>=Math.round(v)-1,'폐기 손실이 다음 결산 기록에'); }
  ok(aud(G).length===0,'감사 0건 '+aud(G).join('|')); }
// [2] 순자산 변화 = 손익: 12개월 동안 사업 바깥 흐름 없이 굴렸을 때
{ console.log('[2] 순자산 = 현금 + 재고'); const {G,b}=start('eshop',2,'normal',3000e4); for(const s of b.ec.sup.slice(0,3)) MM.ecBuy(G,b.id,s.id,s.moq); MM.ecSet(G,b.id,{re:1});
  for(let m=0;m<12;m++) mon(G); const inv=MM.ecInv(b); ok(inv>=0&&isFinite(inv),`재고 ${jo(inv)}`); const v=MM.sbValue(G,b), lq=b.own*MM.SB_TYPES.find(t=>t.k==='eshop').capex*MM.sbState(G).cpi*0.3; ok(v>=lq+inv-1,`평가액에 재고 원가 포함 (평가 ${jo(v)} ≥ 집기 ${jo(lq)} + 재고 ${jo(inv)})`); ok(aud(G).length===0,'감사 0건'); }
// [3] 실패 경로: 과잉 매입(유행 상품) · 광고 손실 · 품절 · 반품 · 회복
{ console.log('[3] 실패와 회복'); const {G,b}=start('eshop',3,'normal',1e8); const ec=b.ec; const fashion=MM.supMake(MM.rng(7),'fashion',MM.sbState(G).cpi); fashion.id=999; ec.sup.push(fashion);
  MM.ecBuy(G,b.id,999,fashion.moq*20); MM.ecSet(G,b.id,{ad:4}); const inv0=MM.ecInv(b); let out=0,ret=0,old=0; for(let m=0;m<10;m++){ mon(G); out+=ec.rp.out; ret+=ec.rp.ret; if(ec.items.some(i=>i.oldW)) old++; }
  console.log(`   10개월: 재고 ${jo(inv0)} → ${jo(MM.ecInv(b))} · 반품 ${jo(ret)} · 장기 미판매 경고 달 ${old} · 연 손익 ${jo(ttm(b))}`); ok(ttm(b)<0,'유행 상품 과잉 매입 + 큰 광고비 = 적자'); ok(ret>0,'반품'); ok(MM.ecInv(b)>inv0*0.3,`열 달 뒤에도 재고가 묶여 있다 (${jo(MM.ecInv(b))})`);
  MM.ecSet(G,b.id,{ad:0}); for(const it of ec.items.slice()) MM.ecItem(G,b.id,it.sku,'clear'); for(const s of ec.sup.filter(s=>s.cat!=='fashion').slice(0,2)) MM.ecBuy(G,b.id,s.id,s.moq); MM.ecSet(G,b.id,{re:1});
  for(let m=0;m<12;m++) mon(G); console.log(`   회복 12개월: 연 손익 ${jo(ttm(b))} · 평판 ${Math.round(ec.rep*100)}`); ok(b.hist.slice(-3).reduce((a,h)=>a+h.net,0)>0,'광고 끄고 재고 정리 → 흑자 회복'); ok(aud(G).length===0,'감사 0건');
  const G2=start('eshop',4,'normal',3000e4); const s=G2.b.ec.sup[0]; MM.ecBuy(G2.G,G2.b.id,s.id,s.moq); let so=0; for(let m=0;m<3;m++){ mon(G2.G); so+=G2.b.ec.rp.out; } ok(so>0,`재주문 안 하면 품절 — 놓친 판매 ${so}개`); }
// [4] 중고: 100만원 HARDCORE → 발굴 · 흥정 · 수리 · 희귀품
{ console.log('[4] 중고 판매 (HARDCORE 100만)'); const {G,r,b}=start('used',5,'hard'); ok(r.ok,'시작 '+r.msg); const ec=b.ec; let bought=0,nego=0,lost=0,fixed=0;
  for(let m=0;m<24;m++){ MM.ecHunt(G,b.id); MM.ecHunt(G,b.id); for(const f of ec.finds.slice()) if(f.ask<f.mv*0.7){ const x=MM.ecDeal(G,b.id,f.id,f.ask>3e5?'nego':'buy'); if(x.ok&&!x.lost) bought++; if(x.lost) lost++; if(f.ask>3e5) nego++; } for(const it of ec.items) if(it.cond<0.5&&MM.ecFix(G,b.id,it.sku).ok) fixed++; mon(G); }
  console.log(`   2년: 매입 ${bought} · 흥정 ${nego}(결렬 ${lost}) · 수리 ${fixed} · 판매 ${ec.sold} · 연 이익 ${jo(ttm(b))} · ${MM.ecStage(b).ko}`); ok(ec.sold>10&&ttm(b)>0,'흑자'); ok(aud(G).length===0,'감사 0건');
  const {G:G3,b:b3}=start('used',6,'hard'); const f=b3.ec.finds[0]; f.ask=Math.round(f.mv*1.1); MM.ecDeal(G3,b3.id,f.id,'buy'); for(let m=0;m<4;m++) mon(G3); ok(b3.ec.sold===0?b3.ec.items[0].cost>b3.ec.items[0].px:b3.hist.some(h=>h.cogs>0&&h.net<0),'시세보다 비싸게 산 물건은 시세에 팔면 손해'); }
// [5] 자체 쇼핑몰: 광고만으론 적자, 상품 구색 · 자체 브랜드 · 재구매로 흑자
{ console.log('[5] 자체 쇼핑몰'); const R={}; for(const mode of ['adonly','grow']){ const {G,b}=start('online',7,'normal',2e8); const ec=b.ec; MM.ecSet(G,b.id,{ad:mode==='adonly'?3:3,re:1}); for(const s of ec.sup.slice(0,mode==='adonly'?1:4)) MM.ecBuy(G,b.id,s.id,s.moq*2);
    for(let m=0;m<48;m++){ mon(G); if(mode==='grow'&&m>=10&&!ec.pl&&MM.ecBrand(G,b.id).ok) MM.ecBuy(G,b.id,ec.sup[0].id,ec.sup[0].moq); if(mode==='grow'&&m===24) MM.ecSet(G,b.id,{staff:1,lg:1}); }
    R[mode]={y:ttm(b),crm:ec.crm,br:ec.brand,pl:!!ec.pl}; console.log(`   ${mode}: 연 손익 ${jo(R[mode].y)} · 브랜드 ${Math.round(ec.brand*100)} · 재구매 고객 ${ec.crm} · 자체 브랜드 ${R[mode].pl} · ${MM.ecStage(b).ko}`); ok(aud(G).length===0,mode+' 감사 0건'); }
  ok(R.grow.y>R.adonly.y&&R.grow.y>0,'상품 1개 + 광고만 < 구색 + 자체 브랜드 + 재구매 (흑자)'); }
// [6] 성장 경로: 직원 · 물류 위탁 · 자동 재주문 · 법인
{ console.log('[6] 성장 · 자동경영 · 법인'); const {G,b}=start('eshop',8,'normal',2e8); const ec=b.ec; for(const s of ec.sup.slice()) MM.ecBuy(G,b.id,s.id,s.moq*2); MM.ecSet(G,b.id,{re:1,wk:2,cap:2,ad:1}); MM.ecSet(G,b.id,{ch:'mkt'});
  for(let m=0;m<48;m++){ mon(G); if(m===6) MM.ecSet(G,b.id,{site:1}); if(m===7) MM.ecSet(G,b.id,{ch:'both'}); if(m===12){ MM.ecSet(G,b.id,{staff:1}); MM.ecSet(G,b.id,{lg:1}); } if(m>=12&&!ec.pl) MM.ecBrand(G,b.id); if(ec.items.length<6) for(const s of ec.sup.slice(0,2)) MM.ecBuy(G,b.id,s.id,s.moq); }
  const H=MM.ecHours(b), ic=MM.sbIncorpCheck(G,b); console.log(`   4년: ${MM.ecStage(b).ko} · 연 이익 ${jo(ttm(b))} · 내 시간 ${Math.round(H.tot)}h (직원이 ${Math.round(H.cover)}h) · 법인 ${ic.ok?'가능':'불가 — '+ic.why}`); ok(H.cover>0&&H.tot<60,'직원 · 물류 위탁으로 내 시간이 줄었다'); ok(MM.ecStage(b).i>=4,'자체 브랜드 · 유통 단계'); ok(ttm(b)>0,'흑자');
  if(ic.ok){ const r=MM.sbIncorp(G,b.id); ok(r.ok,'유통 법인 전환'); const w0=W(G); mon(G); ok(aud(G).length===0,'법인 뒤 감사 0건'); } }
// [7] 저장 · 옛 저장 (재고 기록 없던 판: 순자산이 갑자기 늘지 않는다)
{ console.log('[7] 저장 호환'); const {G,b}=start('eshop',9,'normal',3000e4); for(const s of b.ec.sup.slice(0,2)) MM.ecBuy(G,b.id,s.id,s.moq); for(let m=0;m<4;m++) mon(G);
  const js=MM.serialize(G), G2=MM.restore(js); ok(JSON.stringify(G2.P.sb.brands[0].ec)===JSON.stringify(b.ec),'재고 · 입고 · 정산 기록 그대로 복원'); ok(Math.abs(W(G2)-W(G))<2,'복원 전후 순자산 같음'); mon(G2); ok(aud(G2).length===0,'복원 뒤 감사 0건');
  const old=JSON.parse(js); delete old.player.sb.brands[0].ec; old.player.sb.brands[0].hist.forEach(h=>{h.rev=300e4;}); const G3=MM.restore(JSON.stringify(old)), w3=W(G3); mon(G3); const b3=G3.P.sb.brands[0]; ok(b3.ec&&b3.ec.auto.re===1&&MM.ecInv(b3)>=0,'옛 저장: 커머스 기록 생성 · 자동 재주문 켬'); ok(aud(G3).length===0,'옛 저장 감사 0건'); }
// [8] 공통 공급망: 상품 ID · 원자재 가격 연동 · 재주문 단가 변동
{ console.log('[8] 공급망 연동'); const {G,b}=start('eshop',10,'normal',3000e4); const k0=MM.supCostK(G,'food'); const a=G.M.assets.WHEAT, last=a.last; a.last=last*2; const k1=MM.supCostK(G,'food'); ok(k1>k0*1.15,`밀 가격 2배 → 가공식품 매입 원가 배수 ${k0.toFixed(2)} → ${k1.toFixed(2)}`); ok(MM.supCostK(G,'fashion')===1,'원자재와 무관한 카테고리는 그대로');
  const s1=MM.supMake(MM.rng(3),'food',1,G); a.last=last; const s0=MM.supMake(MM.rng(3),'food',1,G); ok(s1.cost>s0.cost&&s1.pid===s0.pid&&/^food\//.test(s1.pid),`같은 상품 ID ${s1.pid} · 원자재 비쌀 때 공급 단가 ${s1.cost} > ${s0.cost}`); }
console.log(fail?`FAIL ${fail}`:'ALL OK'); process.exit(fail?1:0);
