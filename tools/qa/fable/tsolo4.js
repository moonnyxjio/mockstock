// V8.7-1 공통 공급망 — 유통기한 로트 · 매입 계약 · 납품 계약 (js/supply.js · js/solo-ec.js). 엔진만, 고정 시드. 실행: node tools/qa/fable/tsolo4.js
const MM=require('../../../tests/load-engine.js')(); let fail=0; const ok=(c,m)=>{ if(!c){fail++;console.log('  FAIL',m);} else console.log('  ok  ',m); };
const jo=v=>(Math.abs(v)>=1e8?(v/1e8).toFixed(2)+'억':Math.round(v/1e4)+'만'), W=G=>MM.wealth(G.P,G.M).total;
const aud=G=>MM.audit(G.P,G.M).concat(MM.sbAudit(G)); const mon=G=>{ for(let i=0;i<21;i++){ if(G.P.pend) MM.decide(G,G.P.pend.def); MM.advance(G);} };
const start=(k,seed,cash)=>{ const G=MM.newGame({seed,camp:'free',diff:'normal'}); if(cash) MM.flow(G.P,G.M,cash); const r=MM.sbFound(G,k,'샵'+seed,'std'); return {G,r,b:G.P.sb.brands[0]}; };
const supOf=(G,b,cat,seed)=>{ const s=MM.supMake(MM.rng(seed||7),cat,MM.sbState(G).cpi,G); s.id=900+(seed||7); s.lead=0; b.ec.sup.push(s); return s; };
const lotSum=it=>it.lots.reduce((a,l)=>a+l.q,0);

// [1] 공통 로트 함수 (단위)
{ console.log('[1] 로트 함수'); const it={q:0,lots:[]}; MM.lotAdd(it,10,6); it.q+=10; MM.lotAdd(it,5,3); it.q+=5; ok(it.lots[0].e===3&&lotSum(it)===15,'기한 가까운 순 정렬');
  const t=MM.lotTake(it,7); it.q-=t; ok(t===7&&it.lots.length===1&&it.lots[0].q===8,'FIFO: 기한 3개월 5개를 먼저, 나머지 2개는 6개월 로트에서');
  for(let i=0;i<5;i++){ const x=MM.lotAge(it); it.q-=x; } ok(it.q===8&&MM.lotNear(it,1)===8,'5달 뒤 남은 8개가 한 달 남음'); const x=MM.lotAge(it); it.q-=x; ok(x===8&&it.q===0&&MM.lotOk(it),'6달째 8개 기한 끝 → 폐기 수량');
  ok(MM.supLife('food')===6&&MM.supLife('beauty')===24&&MM.supLife('fashion')===0,'유통기한: 가공식품 6 · 화장품 24 · 패션 없음'); }

// [2] 유통기한: 식품을 너무 많이 사면 기한이 지나 폐기 · 원가만큼 손실 · 감사 0
{ console.log('[2] 유통기한 폐기'); const {G,b}=start('eshop',11,5000e4); const s=supOf(G,b,'food',3); const x=MM.ecBuy(G,b.id,s.id,s.moq*30); ok(x.ok,x.msg); const it=b.ec.items.find(i=>i.cat==='food');
  ok(it.lots&&lotSum(it)===it.q&&it.lots[0].e===6,`매입 로트 ${it.q}개 · 기한 6개월`); MM.ecItem(G,b.id,it.sku,'px',it.px*3); // 비싸게 → 거의 안 팔림
  let woSeen=0, expQ=0; for(let m=0;m<8;m++){ const q0=it.q; mon(G); const rp=b.ec.rp; expQ+=rp.exp; if(rp.exp) woSeen=1; ok(MM.lotOk(it),`${m+1}달: 재고 ${it.q} = 로트 합 ${lotSum(it)}`); if(m===4) ok(b.ec.log.some(e=>/다음 달 유통기한/.test(e.m)),'5달째: 기한 임박 알림'); }
  ok(woSeen&&expQ>0,`기한 지난 ${expQ}개 폐기`); const h=b.hist.slice(-3).find(h=>h.wo>0); ok(h&&h.wo>0,`폐기 손실이 결산 기록에 ${h?jo(h.wo):''}`); ok(aud(G).length===0,'감사 0건 '+aud(G).join('|')); }

// [3] 매입 계약: 고정 단가 · 매달 입고 · 대금 · 원자재 상승에도 그대로 · 현금 부족 두 번이면 종료 · 해지 위약금
{ console.log('[3] 매입 계약'); const {G,b}=start('eshop',12,8000e4); const s=supOf(G,b,'food',5); MM.ecBuy(G,b.id,s.id,s.moq); const it=b.ec.items[0];
  const q0=MM.ecPcQuote(G,b.id,it.sku), r=MM.ecPcSign(G,b.id,it.sku,s.moq,6); ok(r.ok,r.msg); const k=b.ec.pc[0]; ok(k.unit===q0&&k.unit<s.cost,`계약 단가 ${k.unit} < 공급 단가 ${s.cost}`);
  ok(!MM.ecPcSign(G,b.id,it.sku,s.moq,6).ok,'같은 상품 중복 계약 거절'); ok(!MM.ecPcSign(G,b.id,it.sku,1,6).ok,'최소 주문 미만 거절');
  const W0=W(G), sold0=it.sold||0; mon(G); ok(b.ec.rp.pcIn===s.moq&&k.left===5,`다음 달 ${b.ec.rp.pcIn}개 입고 · 남은 ${k.left}개월`); ok(MM.lotOk(it),'로트 합계 일치');
  const A=G.M.assets.WHEAT; A.last*=1.6; const q1=MM.ecPcQuote(G,b.id,it.sku); ok(q1>k.unit,`밀 가격 60%↑ → 지금 단가 ${q1} · 계약 단가 ${k.unit} 그대로`);
  ok(aud(G).length===0,'감사 0건 '+aud(G).join('|'));
  // 현금 부족
  k.qty=50000; const keep=MM.availCash(G.P,G.M); MM.flow(G.P,G.M,-keep); mon(G); ok(k.miss===1&&b.ec.pc.includes(k),'현금 부족 1번: 못 받음 · 계약 유지'); mon(G); ok(!b.ec.pc.includes(k),'두 번째: 공급업체가 계약 종료'); MM.flow(G.P,G.M,keep);
  // 해지 위약금
  MM.ecPcSign(G,b.id,it.sku,s.moq,12); const k2=b.ec.pc[0], fee=MM.pcFee(k2), c0=b.ec.cost; const e=MM.ecPcEnd(G,b.id,k2.id); ok(e.ok&&b.ec.cost-c0===fee&&fee===Math.round(k2.qty*k2.unit*12*0.1),`해지 위약금 ${jo(fee)} = 남은 금액 10% → 다음 결산 비용`);
  ok(aud(G).length===0,'감사 0건'); }

// [4] 매입 계약 입고 순간: 현금 → 재고 (순자산 그대로) — 같은 판을 계약 없이 돌린 대조군과 비교
{ console.log('[4] 계약 입고 회계 (대조군 비교)'); const run=withPc=>{ const {G,b}=start('eshop',13,8000e4); const s=supOf(G,b,'life',9); MM.ecBuy(G,b.id,s.id,s.moq); const it=b.ec.items[0]; MM.ecItem(G,b.id,it.sku,'off');
    if(withPc) MM.ecPcSign(G,b.id,it.sku,s.moq*2,3); mon(G); mon(G); return {G,b,W:W(G),cash:G.P.cash,inv:MM.ecInv(b),k:b.ec.pc[0]}; };
  const A=run(true), B=run(false), pay=A.k.qty*A.k.unit*2; ok(Math.abs((B.cash-A.cash)-pay)<pay*0.01,`현금 차이(예금 이자 차이 1% 이내) ${jo(B.cash-A.cash)} = 두 달 대금 ${jo(pay)}`); ok(Math.abs((A.inv-B.inv)-pay)<=A.b.ec.items[0].q,`재고 차이 ${jo(A.inv-B.inv)} ≈ 대금`);
  ok(Math.abs(A.W-B.W)<=A.b.ec.items[0].q,`순자산 차이 ${Math.round(A.W-B.W)}원 (평균 원가 반올림 이내)`); ok(aud(A.G).length===0,'감사 0건'); }

// [5] 납품 계약: 수락 → 매달 출고 · 매출 · 원가, 부족하면 배상, 두 번 연속이면 끊김 · 평판 하락
{ console.log('[5] 납품 계약'); const {G,b}=start('eshop',14,8000e4); const s=supOf(G,b,'life',4); MM.ecBuy(G,b.id,s.id,s.moq*10); const it=b.ec.items[0]; const c=MM.sbState(G).cpi;
  const o=MM.scOffer(MM.rng(3),++b.ec.seq,Object.assign({},it,{last:60}),c,G.M.day); b.ec.scOff.push(o); ok(o.unit<MM.supRef(it.cat,c)&&o.unit>0,`제안: ${o.buyer} 월 ${o.qty}개 × ${o.mo}개월 · 개당 ${o.unit}`);
  const r=MM.ecScSign(G,b.id,o.id); ok(r.ok&&b.ec.sc.length===1&&!b.ec.scOff.length,r.msg); const k=b.ec.sc[0];
  mon(G); const rp=b.ec.rp; ok(rp.b2b===k.qty&&rp.b2bS===k.qty*k.unit,`출고 ${rp.b2b}개 · 납품 매출 ${jo(rp.b2bS)}`); ok(b.ec.rcv>=rp.b2bS-rp.ret,'납품 대금이 다음 결산 매출로'); ok(rp.cogs>0&&MM.lotOk(it),'매출원가 반영');
  // 재고를 비워 부족 만들기
  MM.ecItem(G,b.id,it.sku,'dump'); const rep0=b.ec.rep; mon(G); ok(b.ec.rp.pen===Math.round(k.qty*k.unit*0.2)&&k.miss===1,`부족 1번: 배상 ${jo(b.ec.rp.pen)} (부족분 20%)`); ok(b.ec.cost>=b.ec.rp.pen,'배상금은 다음 결산 비용');
  mon(G); ok(!b.ec.sc.includes(k)&&b.ec.rep<rep0,`부족 2번 연속: 거래처가 끊음 · 평판 ${rep0.toFixed(3)} → ${b.ec.rep.toFixed(3)}`); ok(aud(G).length===0,'감사 0건 '+aud(G).join('|')); }

// [6] 자연 발생 제안 · 자동 재주문이 계약 물량을 감안 (3년, 시드 3개)
{ console.log('[6] 제안 발생 · 자동경영'); for(const seed of [21,22,23]){ const {G,b}=start('online',seed,1e8); for(const s of b.ec.sup.slice(0,4)) MM.ecBuy(G,b.id,s.id,s.moq*3); MM.ecSet(G,b.id,{re:1,ad:2}); let offers=0, signed=0, b2b=0;
    for(let m=0;m<36;m++){ mon(G); offers+=b.ec.rp.ev.filter(e=>/납품 제안/.test(e.m)).length; b2b+=b.ec.rp.b2b; for(const o of b.ec.scOff.slice()) if(MM.ecScSign(G,b.id,o.id).ok) signed++; }
    ok(aud(G).length===0&&b.ec.items.every(MM.lotOk),`시드 ${seed}: 제안 ${offers} · 수락 ${signed} · 납품 ${b2b}개 · 누적판매 ${b.ec.sold} · 감사 0`); } }

// [7] 저장 · 옛 저장(v1) 이어받기
{ console.log('[7] 저장 호환'); const {G,b}=start('eshop',15,8000e4); const s=supOf(G,b,'food',3); MM.ecBuy(G,b.id,s.id,s.moq*2); MM.ecPcSign(G,b.id,b.ec.items[0].sku,s.moq,6); mon(G);
  const G2=MM.restore(MM.serialize(G)); ok(JSON.stringify(G2.P.sb.brands[0].ec)===JSON.stringify(b.ec),'계약 · 로트 그대로 복원');
  const ec=b.ec; delete ec.pc; delete ec.sc; delete ec.scOff; for(const i of ec.items) delete i.lots; ec.v=1; const w0=W(G); MM.ecEnsure(G,b); ok(ec.v===2&&Array.isArray(ec.pc)&&ec.items.every(i=>i.cat!=='food'||(i.lots&&MM.lotOk(i)&&i.lots[0].e===6)),'v1 → v2: 계약 칸 · 식품 로트(새것으로) 생성');
  ok(Math.abs(W(G)-w0)<1,'옛 저장 이어받기 전후 순자산 같음 (지어낸 자산 · 손실 없음)'); mon(G); ok(aud(G).length===0,'감사 0건'); }

console.log(fail?`\n실패 ${fail}건`:'\n전부 통과'); process.exit(fail?1:0);
