/* MARKET MASTERS — 업종별 사업 모델: 온라인 커머스 (BUSINESS MODEL REFACTOR II)
   중고 판매(used) · 온라인 소매점(eshop) · 온라인 쇼핑몰(online)을 점포 모델에서 떼어 낸다. 셋은 같은 재고 기록을 쓰지만 돈 버는 식이 다르다.
   - 중고: 물건 하나하나를 발굴(흥정) → 수리 → 시세 대비 가격 → 팔리는 데 걸리는 시간. 희귀품.
   - 소매: 공급업체 · 매입 단가 · 최소 주문 · 재고 · 오픈마켓 순위(가격 경쟁 · 리뷰) · 플랫폼 광고 · 반품.
   - 쇼핑몰: 브랜드 · 사이트 · 방문자 × 전환율 · 광고비 · 재구매 고객 · 직접 판매(수수료 낮음).
   회계 (재고는 실제 자산):
   - 매입: 그 자리에서 현금이 나가고 같은 금액이 재고 자산이 된다 → 순자산 그대로. 재고 원가는 점포 평가(liq)에 들어간다(MM.SOLO_V).
   - 판매: 매출은 다음 결산에 현금으로 들어오고(수수료 · 배송 · 반품은 차감), 결산 기록(hist)의 순이익에서 매출원가를 뺀다.
     재고가 줄어든 만큼 자산도 줄어든다 → 순자산 변화 = 매출 − 비용 − 매출원가 (이익).
   - 폐기 · 반품 손상: 재고 자산에서 빠지고 같은 금액을 결산 순이익에서 뺀다. 할인 처분은 가격을 낮춰 파는 것(매출원가는 그대로).
   재고 기록 형식은 js/supply.js와 같다 — V8.7이 이 기록을 그대로 쓴다. */
(function (root) {
  const MM = root.MM, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), rnd = Math.round;
  const ok = (msg, x) => Object.assign({ ok: true, msg }, x || {}), no = msg => ({ ok: false, msg });
  const h32 = (...xs) => { let h = 2166136261; for (const x of xs) { const s = String(x); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h = Math.imul(h ^ 0x9e3779b9, 2246822519); } return h >>> 0; };
  const man = v => (Math.abs(v) >= 1e8 ? (v / 1e8).toFixed(1) + '억' : Math.round(v / 1e4).toLocaleString('ko-KR') + '만');
  const wn = v => (Math.abs(v) < 1e5 ? Math.round(v).toLocaleString('ko-KR') : man(v));   /* 개당 단가처럼 작은 금액은 원 단위 그대로 */
  const KIND = { used: 'used', eshop: 'retail', online: 'mall' }, isEc = b => b && KIND[b.k] && !b.cid, cpiOf = G => (G.P.sb ? G.P.sb.cpi : 1), RR = (G, ...k) => MM.rng(h32(G.M.seed, 'ec', ...k));
  MM.EC_KIND = { used: { ko: '중고 판매', d: '물건을 찾아 싸게 사서, 손보고, 제값에 판다' }, retail: { ko: '온라인 소매', d: '공급업체에서 떼어 와 오픈마켓에서 판다' }, mall: { ko: '자체 쇼핑몰', d: '내 사이트 · 내 브랜드로 손님을 모아 직접 판다' } };
  MM.EC_AD = [0, 30e4, 100e4, 300e4, 800e4];   /* 월 광고 예산 (시작 물가) */
  MM.EC_CH = { local: { ko: '직거래 · 동네 장터', fee: 0, tr: 0.7, ship: 0 }, plat: { ko: '중고 거래 플랫폼', fee: 0.05, tr: 1.3, ship: 1 }, mkt: { ko: '오픈마켓', fee: 0.11, tr: 1, ship: 1 }, own: { ko: '자사몰', fee: 0.03, tr: 0, ship: 1 }, both: { ko: '오픈마켓 + 자사몰', fee: 0.08, tr: 1, ship: 1 } };
  const USED_CAT = [{ ko: '빈티지 카메라', mv: 25e4 }, { ko: '중고 노트북', mv: 45e4 }, { ko: '명품 가방', mv: 120e4 }, { ko: '레트로 게임기', mv: 15e4 }, { ko: '원목 의자', mv: 8e4 }, { ko: '한정판 운동화', mv: 30e4 }, { ko: 'LP 레코드', mv: 4e4 }, { ko: '자전거', mv: 20e4 }];
  const CONDK = c => (c >= 0.75 ? '상' : c >= 0.45 ? '중' : '하');

  function ensure(G, b) { if (!isEc(b)) return null; if (b.ec) return b.ec.v >= 2 ? b.ec : up(b.ec); const kind = KIND[b.k];
    const ec = (b.ec = { v: 2, kind, seq: 0, items: [], sup: [], finds: [], inb: [], pc: [], sc: [], scOff: [], ch: kind === 'used' ? 'plat' : kind === 'retail' ? 'mkt' : 'own', site: kind === 'mall' ? 1 : 0, ad: kind === 'mall' ? 1 : 0, auto: { re: 0, wk: 1, cap: 0, md: 1 }, staff: 0, lg: 0, brand: kind === 'mall' ? 0.08 : 0, crm: 0, rep: 0.1, rcv: 0, cost: 0, cogsBill: 0, woBill: 0, woPend: 0, log: [], rp: null, pl: null, hunt: 0, sold: 0 });
    const R = RR(G, 'init', b.id); refresh(G, b, R);
    if (b.hist.length && b.hist[b.hist.length - 1].rev > 0) { ec.auto.re = 1; ec.log.push({ d: G.M.day, t: '', m: '예전 장부를 이어받았습니다 — 재고 기록이 없어 빈 진열대로 시작합니다. 매입 탭에서 물건을 채우거나 자동 재주문을 켜 두세요 (켜 둠)' }); }
    MM.sbSetOwn(b, 1 + ec.staff); return ec; }
  MM.ecEnsure = ensure;
  /* V8.7-1 옛 저장(v1): 계약 칸을 만들고, 유통기한 상품은 지금 재고를 새것으로 본다(손실을 지어내지 않는다) */
  function up(ec) { ec.pc = ec.pc || []; ec.sc = ec.sc || []; ec.scOff = ec.scOff || []; for (const i of ec.items.concat(ec.inb)) if (i.cat) MM.lotInit(i, MM.supLife(i.cat)); ec.v = 2; return ec; }
  const addLots = (it, o) => { if (!it.lots) return; if (o.lots) for (const l of o.lots) MM.lotAdd(it, l.q, l.e); else MM.lotAdd(it, o.q, MM.supLife(it.cat)); };
  const scQ = (ec, sku) => ec.sc.filter(k => k.sku === sku).reduce((a, k) => a + k.qty, 0), pcQ = (ec, sku) => ec.pc.filter(k => k.sku === sku).reduce((a, k) => a + k.qty, 0);
  function refresh(G, b, R) { const ec = b.ec, c = cpiOf(G); if (ec.kind === 'used') { ec.finds = [0, 1, 2].map(() => mkFind(G, b, R)); return; } const cats = Object.keys(MM.SUP_CAT); ec.sup = [0, 1, 2, 3].map(() => Object.assign(MM.supMake(R, R.pick(cats), c, G), { id: ++ec.seq })); if (ec.pl && ec.pl.st === 'done') ec.sup.unshift(Object.assign({}, ec.pl.sup, { id: ++ec.seq })); }
  function mkFind(G, b, R) { const ec = b.ec, T = R.pick(USED_CAT), rare = R.chance(0.06), cond = +clamp(0.25 + R.u() * 0.7, 0.1, 0.98).toFixed(2), mv = rnd(T.mv * cpiOf(G) * (0.5 + cond) * (rare ? 2.5 + R.u() * 3 : 0.8 + R.u() * 0.4) / 1e3) * 1e3; return { id: ++ec.seq, nm: (rare ? '희귀 ' : '') + T.ko, cond, rare: rare ? 1 : 0, mv, ask: rnd(mv * (0.45 + R.u() * 0.35) / 1e3) * 1e3 }; }

  /* 재고 원가 (실제 자산) */
  const invVal = ec => ec.items.reduce((a, i) => a + i.q * i.cost, 0) + ec.inb.reduce((a, o) => a + o.q * o.cost, 0);
  MM.ecInv = b => (b && b.ec ? invVal(b.ec) : 0);
  /* 사장 시간: 포장 · 고객 응대 · 상품 등록 · 발굴 · 수리 · 직원 관리 (직원 · 물류 위탁이 먼저 맡는다) */
  function hours(b) { const ec = b.ec, o = ec.rp ? ec.rp.orders + 0.2 * (ec.rp.b2b || 0) : 0, pack = ec.lg ? 0 : o * (ec.kind === 'used' ? 0.5 : 0.12), cs = o * (ec.kind === 'used' ? 0.3 : 0.05), list = (ec.rp ? ec.rp.newList : 0) * (ec.kind === 'used' ? 1 : 0.5), hunt = ec.hunt * 8 + (ec.rp ? ec.rp.fix : 0) * 4, mgmt = ec.staff * 6 + (ec.kind === 'mall' ? 12 : 0);
    const staffH = ec.staff * 160, cover = Math.min(staffH, pack + cs + list * 0.5); return { pack, cs, list, hunt, mgmt, cover, tot: Math.max(0, pack + cs + list + hunt + mgmt - cover) }; }
  MM.ecHours = b => (b && b.ec ? hours(b) : null);
  MM.ecLoad = (G, b) => (ensure(G, b) ? hours(b).tot / 100 : 0);
  function money(G, b) { const ec = b.ec, c = cpiOf(G), staff = ec.staff * 250e4 * c, ad = MM.EC_AD[ec.ad] * c, site = (ec.site ? (ec.kind === 'mall' ? 50e4 : 20e4) : 0) * c, lg = ec.lg ? 30e4 * c : 0, tools = 3e4 * c;
    return { rev: ec.rcv, var: rnd(ec.cost), staff: rnd(staff), ad: rnd(ad), site: rnd(site + tools), lg: rnd(lg), cg: 0, fixed: rnd(ec.cost + staff + ad + site + tools + lg) }; }
  MM.ecMoney = (G, b) => (ensure(G, b) ? money(G, b) : null);
  MM.ecUnit = function (G, b) { ensure(G, b); const m = money(G, b), n = Math.max(1, b.own), rev = m.rev / n, fixed = m.fixed / n, profit = rev - fixed; return { rev, cg: 0, fixed, profit, margin: profit / Math.max(1, rev), roy: 0 }; };

  /* ═════════ 매달 ═════════ */
  function month(G, b, out) { const ec = ensure(G, b), M = G.M, R = RR(G, 'm', b.id, M.day), nm = `「${b.name}」`, LB = MM.sbLabor(G), c = cpiOf(G), share = b.corp ? b.corp.own : 1;
    /* 0. 방금 결산 기록에 매출원가 · 폐기 손실을 반영 (현금은 매입 때 이미 나갔다) */
    const h = b.hist[b.hist.length - 1]; if (h && h.d === M.day && !h.ecx) { const wo = ec.woBill + ec.woPend, x = ec.cogsBill + wo; h.net = rnd(h.net - x); h.own = rnd(h.own - x); if (h.mine != null) h.mine = rnd(h.mine - x * share); h.cogs = rnd(ec.cogsBill); h.wo = rnd(wo); h.ecx = 1; ec.woBill = 0; ec.woPend = 0; }
    ec.cogsBill = 0; ec.rcv = 0; ec.cost = 0;
    const rp = { d: M.day, orders: 0, sales: 0, cogs: 0, fee: 0, ship: 0, ret: 0, wo: 0, out: 0, b2b: 0, b2bS: 0, pen: 0, exp: 0, pcIn: 0, newList: ec.rp ? 0 : ec.items.length, fix: 0, vis: 0, ev: [], load: Math.round(LB.r * 100) }, ev = (t, m, pause) => { rp.ev.push({ t, m }); if (pause) out.push({ t, k: 'life', pause, m: `${nm}: ${m}` }); };
    /* 1. 입고 */
    for (const o of ec.inb.splice(0)) { const it = ec.items.find(i => i.sku === o.sku); if (it) { it.cost = rnd((it.cost * it.q + o.cost * o.q) / (it.q + o.q)); it.q += o.q; it.age = 0; addLots(it, o); } else ec.items.push(Object.assign(o, { age: 0 })); ev('', `${o.nm} ${o.q}개 입고`); }
    /* 1-1. 매입 계약 입고 (V8.7-1): 고정 단가로 매달 받고 그 자리에서 대금을 낸다 — 현금 → 재고, 순자산 그대로 */
    for (const k of ec.pc.slice()) { const pay = rnd(k.qty * k.unit * share); if (MM.availCash(G.P, M) < pay) { k.miss++; const gone = k.miss >= 2; if (gone) ec.pc = ec.pc.filter(x => x !== k); ev('bad', `매입 계약 ${k.nm}: 현금이 모자라 이번 달 ${k.qty}개(${man(pay)}원)를 못 받았습니다${gone ? ` — 두 번째라 ${k.sup}가 계약을 끝냈습니다` : ' — 다음 달에도 못 받으면 계약이 끝납니다'}`, 1); continue; }
      MM.flow(G.P, M, -pay); k.miss = 0; let it = ec.items.find(i => i.sku === k.sku);
      if (it) { it.cost = rnd((it.cost * it.q + k.unit * k.qty) / (it.q + k.qty)); it.q += k.qty; it.age = 0; it.oldW = 0; MM.lotAdd(it, k.qty, MM.supLife(it.cat)); }
      else { it = MM.lotInit({ sku: k.sku, pid: k.pid, nm: k.nm, cat: k.cat, q: k.qty, cost: k.unit, qual: k.s.qual, sup: k.s, px: MM.supRef(k.cat, c), sold: 0, rv: 0, rn: 0, age: 0 }, MM.supLife(k.cat)); ec.items.push(it); }
      rp.pcIn += k.qty; k.left--; if (k.left <= 0) { ec.pc = ec.pc.filter(x => x !== k); ev('', `매입 계약 만료 — ${k.sup} ${k.nm} (${k.mo}개월)`); } }
    /* 1-2. 납품 계약 (V8.7-1): 일반 판매보다 먼저 내보낸다. 대금은 다음 결산, 모자라면 배상 */
    for (const k of ec.sc.slice()) { const it = ec.items.find(i => i.sku === k.sku), n = it ? Math.min(it.q, k.qty) : 0;
      if (n) { it.q -= n; MM.lotTake(it, n); it.sold = (it.sold || 0) + n; ec.sold += n; rp.b2b += n; rp.b2bS += n * k.unit; rp.sales += n * k.unit; rp.cogs += n * it.cost; }
      const short = k.qty - n; k.left--;
      if (short > 0) { const pen = rnd(short * k.unit * MM.SC_PEN); rp.pen += pen; k.miss++; const gone = k.miss >= 2; if (gone) { ec.sc = ec.sc.filter(x => x !== k); ec.rep = clamp(ec.rep - 0.03, 0.02, 1); }
        ev('bad', `납품 계약 ${k.buyer}: ${k.nm} ${short}개 부족 — 배상금 ${man(pen)}원${gone ? ' · 두 달 연속이라 거래처가 계약을 끊었습니다 (평판 하락)' : ''}`, gone ? 1 : 0); }
      else k.miss = 0;
      if (k.left <= 0 && ec.sc.includes(k)) { ec.sc = ec.sc.filter(x => x !== k); ec.rep = clamp(ec.rep + 0.01, 0.02, 1); ev('ok', `납품 계약 완료 — ${k.buyer} ${k.nm} ${k.mo}개월. 거래처 평판이 올랐습니다`); } }
    /* 2. 판매 */
    const late = !ec.lg && LB.eff < 1 ? 1 - LB.eff : 0, CH = MM.EC_CH[ec.ch], adK = 1 + (ec.kind === 'mall' ? 0 : 0.35 * Math.sqrt(MM.EC_AD[ec.ad] / 30e4)), macro = clamp(1 + 0.06 * M.macro.y, 0.6, 1.3);
    let visitors = 0; if (ec.kind === 'mall' || ec.site) { visitors = rnd((150 + 9000 * ec.brand + ec.crm * 0.6) * (ec.kind === 'mall' ? 1 : 0.5) + MM.EC_AD[ec.ad] / 400 * (ec.kind === 'mall' ? 1 : 0.6))   /* 광고 클릭당 400원(시작 물가) */; rp.vis = visitors; }
    const live = ec.items.filter(i => i.q > 0 && !i.off), basket = 1.3 + 0.13 * Math.min(12, live.length)   /* 자사몰 장바구니: 상품이 다양할수록 한 번에 여러 개 산다 */, wsum = live.reduce((a, i) => a + weight(G, ec, i), 0) || 1;
    for (const it of ec.items) { it.age++; if (it.off) continue; let n = 0;
      if (ec.kind === 'used') { if (it.q <= 0) continue; const p = clamp(0.5 * CH.tr * Math.pow(it.mv / Math.max(1, it.px), 3) * (0.6 + 0.6 * it.cond) * (it.rare ? 1.3 : 1) * macro, 0.02, 0.95); if (R.chance(p)) n = 1; }
      else { const C = MM.SUP_CAT[it.cat], ref = MM.supRef(it.cat, c), pk = Math.exp(-3 * (it.px / ref - 1)), rv = 0.55 + 0.45 * ((it.rv || 3.5) - 1) / 4 * Math.min(1, (it.rn || 0) / 15 + 0.4), fresh = it.age > C.shelf ? Math.exp(-(it.age - C.shelf) / C.shelf) : 1;
        let d = 0; if (ec.ch !== 'own') d += C.base * CH.tr * pk * rv * adK * (0.6 + 0.8 * ec.rep) * fresh;   /* 오픈마켓: 순위(가격 · 리뷰 · 광고 · 판매 실적) */
        if (visitors) d += visitors * 0.02 * Math.min(1, 0.4 + 0.1 * live.length) * basket *   /* 상품이 한두 개뿐인 사이트는 둘러보다 나간다 */ Math.exp(-3 * (it.px / (ref * (1 + 0.4 * ec.brand)) - 1)) * rv * (0.7 + 0.6 * ec.brand) * weight(G, ec, it) / wsum;   /* 자사몰: 방문자 × 전환율 */
        d *= macro * (0.75 + R.u() * 0.5) * (1 - 0.5 * late); const want = rnd(d); if (want > it.q) { rp.out += want - it.q; if (it.q === 0 && want > 0 && !it.soW) { it.soW = 1; ev('bad', `${it.nm} 품절 — 이번 달 ${want}개를 놓쳤습니다. 품절이 길어지면 순위가 내려갑니다`); } } else it.soW = 0; n = Math.min(it.q, want); }
      if (!n) { it.last = 0; continue; } const C = it.cat ? MM.SUP_CAT[it.cat] : null, retR = ec.kind === 'used' ? 0.03 : C.ret * (1.5 - (it.qual || 0.5)) * (1 + late), ret = ec.kind === 'used' ? (R.chance(retR) ? 1 : 0) : rnd(n * retR * (0.7 + R.u() * 0.6));
      it.q -= n; MM.lotTake(it, n); it.sold = (it.sold || 0) + n; it.last = n; ec.sold += n; rp.orders += n; const gross = n * it.px, cogs = n * it.cost; rp.sales += gross; rp.cogs += cogs;
      const ship = CH.ship ? n * 0.45 * (ec.lg ? 2500 : (C ? C.ship : 4000)) * c : 0   /* 한 주문에 여러 개 · 일정 금액 이상 무료배송 등을 감안해 개당 배송비의 45%를 판매자가 낸다 */, fee = gross * CH.fee; rp.fee += fee; rp.ship += ship;
      if (ret) { const back = Math.ceil(ret * 0.75), dam = ret - back; rp.ret += ret * it.px; it.q += back; if (it.lots) MM.lotAdd(it, back, it.lots.length ? it.lots[it.lots.length - 1].e : MM.supLife(it.cat)); rp.cogs -= back * it.cost; rp.wo += dam * it.cost; rp.cogs -= dam * it.cost; }
      if (ec.kind !== 'used') { const nr = Math.max(0, rnd(n * 0.08 * (0.5 + R.u()))); if (nr) { const star = clamp(2.2 + 2.6 * (it.qual || 0.5) - 1.2 * late + R.n() * 0.4, 1, 5); it.rv = +(((it.rv || 0) * (it.rn || 0) + star * nr) / ((it.rn || 0) + nr)).toFixed(2); it.rn = (it.rn || 0) + nr; } }
      if (ec.kind === 'used' && n) ev('ok', `${it.nm}(${CONDK(it.cond)}) ${man(it.px)}원에 팔렸습니다 — 산 값 ${man(it.cost)}원`); }
    ec.items = ec.items.filter(i => i.q > 0 || (ec.kind !== 'used' && i.sup));
    /* 3. 재구매 고객 · 브랜드 · 평판 */
    if (ec.kind !== 'used') { const avgRv = avg(ec.items.filter(i => i.rn), i => i.rv) || 3.5; if (ec.kind === 'mall' || ec.site) { const rep = rnd(ec.crm * (0.04 + 0.05 * (avgRv - 3))), newC = rnd(rp.orders * 0.5); ec.crm = Math.max(0, rnd(ec.crm * 0.97 + newC)); rp.repeat = Math.max(0, rep); }
      ec.brand = clamp(ec.brand + (ec.kind === 'mall' || ec.site ? (0.0005 * Math.sqrt(rp.orders) + 0.0012 * ec.ad + 0.006 * (avgRv - 3.8)) * (1 - ec.brand) : 0) - 0.002, 0, 1);   /* 브랜드는 판매 · 광고 · 리뷰로 천천히 쌓이고, 높을수록 더 쌓기 어렵다 */
      ec.rep = clamp(ec.rep + 0.0015 * Math.sqrt(rp.orders) + 0.01 * (avgRv - 3.8) - 0.004 - 0.02 * Math.min(1, rp.out / Math.max(10, rp.orders)), 0.02, 1); }
    else ec.rep = clamp(ec.rep + 0.002 * rp.orders - 0.003, 0.02, 1);
    /* 3-1. 유통기한 (V8.7-1): 한 달이 지나 기한이 끝난 수량은 폐기 — 원가만큼 결산 순이익에서 뺀다. 한 달 남은 것은 미리 알린다 */
    for (const it of ec.items) { if (!it.lots) continue; const x = MM.lotAge(it); if (x > 0) { it.q -= x; rp.wo += x * it.cost; rp.exp += x; ev('bad', `${it.nm} ${x}개 유통기한이 지나 폐기 — 손실 ${man(x * it.cost)}원`); }
      const near = MM.lotNear(it, 1); if (near > 0 && !it.nearW) { it.nearW = 1; ev('bad', `${it.nm} ${near}개가 다음 달 유통기한이 끝납니다 — 정리 할인으로 먼저 파세요`); } else if (!near) it.nearW = 0; }
    /* 4. 정산: 매출(반품 환불 차감)은 다음 결산에, 수수료 · 배송은 비용으로, 매출원가 · 손상 폐기는 결산 기록에서 뺀다 */
    ec.rcv = rnd(rp.sales - rp.ret); ec.cost = rnd(rp.fee + rp.ship + rp.pen); ec.cogsBill = rnd(rp.cogs); ec.woBill += rnd(rp.wo); rp.cogs = rnd(rp.cogs);
    /* 5. 장기 미판매 · 자동 할인 · 자동 재주문 */
    for (const it of ec.items) { if (it.q > 0 && it.age >= 6 && (it.last || 0) === 0) { if (!it.oldW) { it.oldW = 1; ev('bad', `${it.nm} ${it.q}개가 ${it.age}개월째 안 팔립니다 — 재고 ${man(it.q * it.cost)}원이 묶여 있습니다. 할인하거나 처분하세요`); } if (ec.auto.md && !it.md) { it.md = 1; it.px = rnd(it.px * 0.75 / 100) * 100; ev('', `${it.nm} 자동 할인 25% — ${man(it.px)}원`); } } }
    if (ec.kind !== 'used' && ec.auto.re) for (const it of ec.items) { if (!it.sup || it.off) continue; const need = (Math.max(it.last || 0, 5) + scQ(ec, it.sku) - pcQ(ec, it.sku)) * (ec.auto.wk + 0.5) - it.q - ec.inb.filter(o => o.sku === it.sku).reduce((a, o) => a + o.q, 0); if (need <= 0) continue; if (R.chance(0.03)) { ev('bad', `공급 부족 — ${it.sup.nm}에 ${it.nm} 재고가 없어 이번 달 재주문을 못 했습니다`); continue; } const q = Math.max(it.sup.moq, rnd(need)), r = buy(G, b, it.sup, q, it, true); if (!r.ok) { ev('bad', `자동 재주문 실패 — ${it.nm}: ${r.msg}`); break; } }
    /* 6. 사건 */
    if (ec.kind === 'used') { if (R.chance(0.08)) { const f = mkFind(G, b, R); f.rare = 1; f.mv = rnd(f.mv * 2.5 / 1e3) * 1e3; f.nm = '희귀 ' + f.nm.replace('희귀 ', ''); ec.finds.unshift(f); ev('ok', `제보: ${f.nm} 매물 — 시세 ${man(f.mv)}원짜리를 ${man(f.ask)}원에 판다고 합니다`, 1); } if (R.chance(0.03 * ec.items.length)) { const it = R.pick(ec.items); if (it) { ev('bad', `${it.nm} 거래 사기 시도 — 입금 확인 전에 물건을 보내지 않아 피했습니다. 그달 문의가 줄었습니다`); } } }
    else { if (R.chance(0.025) && ec.items.length) { const it = R.pick(ec.items.filter(i => i.q > 0)); if (it) { it.rv = Math.min(5, (it.rv || 4) + 0.3); ev('ok', `${it.nm} 리뷰가 커뮤니티에 퍼졌습니다 — 한동안 잘 팔립니다`); it.age = Math.max(0, it.age - 3); } } if (R.chance(0.02)) { ev('bad', '경쟁 판매자가 같은 상품을 원가에 풀었습니다 — 이번 달 순위가 밀립니다'); ec.rep = Math.max(0.02, ec.rep - 0.04); }
      /* 납품 제안 (V8.7-1, 따로 뽑는 난수 — 기존 판의 결과를 바꾸지 않는다): 판매 실적이 쌓이면 거래처가 고정 물량을 원한다 */
      ec.scOff = ec.scOff.filter(o => o.exp > M.day); const Rc = RR(G, 'sc', b.id, M.day), cand = ec.items.filter(i => i.sup && i.cat && (i.sold || 0) >= 20 && !ec.sc.some(k => k.sku === i.sku) && !ec.scOff.some(o => o.sku === i.sku));
      if (ec.sold >= 100 && cand.length && ec.sc.length < MM.SC_MAX && ec.scOff.length < 2 && Rc.chance(0.12 + 0.1 * ec.rep)) { const o = MM.scOffer(Rc, ++ec.seq, Rc.pick(cand), c, M.day); ec.scOff.push(o); ev('ok', `납품 제안 — ${o.buyer}: ${o.nm} 월 ${o.qty}개 × ${o.mo}개월, 개당 ${wn(o.unit)}원 (시장가의 ${Math.round(o.unit / MM.supRef(o.cat, c) * 100)}%). 계약 탭에서 두 달 안에 답하세요`, 1); } }
    if (Math.floor(M.day / 21) % 2 === 0) refresh(G, b, R); ec.hunt = 0;
    MM.sbSetOwn(b, 1 + ec.staff); ec.rp = rp; ec.log = ec.log.concat(rp.ev.map(e => ({ d: M.day, t: e.t, m: e.m }))).slice(-40); }
  const avg = (L, f) => (L.length ? L.reduce((a, x) => a + f(x), 0) / L.length : 0);
  function weight(G, ec, it) { if (!it.cat) return 1; const ref = MM.supRef(it.cat, cpiOf(G)); return MM.SUP_CAT[it.cat].base * Math.exp(-3 * (it.px / ref - 1)) * (0.5 + (it.rv || 3.5) / 7); }

  /* 재주문 단가: 거래가 쌓이면 최대 12% 싸지고, 그사이 원자재 가격 변동을 따른다 */
  function unitOf(G, s, it) { const rel = it ? Math.min(0.12, (it.sold || 0) / 5000) : 0, drift = it && s.k0 ? MM.supCostK(G, s.cat) / s.k0 : 1; return rnd(s.cost * (1 - rel) * drift); }
  /* 매입: 현금 → 재고 자산 (순자산 그대로). 지분이 있으면 내 몫만큼 낸다 */
  function buy(G, b, s, q, it, auto) { const ec = b.ec, c = cpiOf(G); q = Math.floor(q); if (!(q >= s.moq)) return no(`최소 주문 수량은 ${s.moq}개입니다.`);
    const unit = unitOf(G, s, it), cost = unit * q, pay = rnd(cost * (b.corp ? b.corp.own : 1));
    const capV = [Infinity, 500e4, 2000e4, 1e8][ec.auto.cap] * c; if (invVal(ec) + cost > capV) return no(`재고 한도 ${man(capV)}원을 넘습니다 (자동경영 탭).`);
    if (MM.availCash(G.P, G.M) < pay) return no(`현금이 모자랍니다 (${man(pay)}원 필요).`);
    MM.flow(G.P, G.M, -pay); const sku = it ? it.sku : `${s.cat}:${s.item}:${s.nm}`; const ord = { sku, pid: s.pid || MM.supId(s.cat, s.item), nm: s.item, cat: s.cat, q, cost: unit, qual: s.qual, sup: { nm: s.nm, cost: s.cost, moq: s.moq, lead: s.lead, qual: s.qual, cat: s.cat, item: s.item, k0: s.k0 || 1, pid: s.pid }, px: it ? it.px : MM.supRef(s.cat, c), sold: it ? it.sold : 0, rv: it ? it.rv : 0, rn: it ? it.rn : 0, age: 0 }; MM.lotInit(ord, MM.supLife(s.cat));
    if (s.lead > 0) ec.inb.push(ord); else { const ex = ec.items.find(i => i.sku === sku); if (ex) { ex.cost = rnd((ex.cost * ex.q + unit * q) / (ex.q + q)); ex.q += q; ex.age = 0; ex.oldW = 0; addLots(ex, ord); } else { ec.items.push(ord); if (ec.rp) ec.rp.newList = (ec.rp.newList || 0) + 1; } }
    return ok(`${s.item} ${q}개 매입 — ${man(cost)}원 (개당 ${wn(unit)}원)${s.lead ? ' · 다음 결산에 입고' : ''}${auto ? ' · 자동 재주문' : ''}`); }

  /* ═════════ 점포 엔진 연결 ═════════ */
  for (const k of Object.keys(KIND)) { (MM.SOLO_U = MM.SOLO_U || {})[k] = MM.ecUnit; (MM.SOLO_L = MM.SOLO_L || {})[k] = MM.ecLoad; (MM.SOLO_V = MM.SOLO_V || {})[k] = (G, b) => (b.ec && !b.cid ? invVal(b.ec) : 0); }
  const adv0 = MM.advance; MM.advance = function (G) { const res = adv0(G), S = G.P.sb; if (!S || !S.lab || S.lab.d !== G.M.day || S.ecD === G.M.day) return res; S.ecD = G.M.day; const out = [];
    for (const b of S.brands) if (isEc(b)) month(G, b, out);
    if (out.length) { res.out.push(...out); G.P.alerts = G.P.alerts.concat(out.map(e => ({ d: G.M.day, t: e.t, m: e.m }))).slice(-40); if (out.some(e => e.pause)) res.pause = true; } return res; };
  const found0 = MM.sbFound; MM.sbFound = function (G, k, ...a) { const r = found0(G, k, ...a); if (r.ok && KIND[k]) { const b = G.P.sb.brands[G.P.sb.brands.length - 1]; ensure(G, b); r.msg = `${MM.EC_KIND[b.ec.kind].ko} 「${b.name}」 시작 — 점포 없이 ${b.ec.kind === 'used' ? '물건 찾기부터' : '공급업체에서 첫 상품을 매입하는 것부터'} 합니다`; } return r; };
  const open0 = MM.sbOpen; MM.sbOpen = function (G, id, n, reg) { const b = G.P.sb && G.P.sb.brands.find(x => x.id === +id); if (!isEc(b)) return open0(G, id, n, reg); return MM.ecSet(G, id, { staff: ensure(G, b).staff + (n | 0 || 1) }); };
  const shut0 = MM.sbShut; MM.sbShut = function (G, id, n, reg) { const b = G.P.sb && G.P.sb.brands.find(x => x.id === +id); if (!isEc(b)) return shut0(G, id, n, reg); return MM.ecSet(G, id, { staff: Math.max(0, ensure(G, b).staff - 1) }); };
  const fr0 = MM.sbFranchise; MM.sbFranchise = function (G, id, plan) { const b = G.P.sb && G.P.sb.brands.find(x => x.id === +id); if (isEc(b)) return no('온라인 커머스에는 가맹사업이 없습니다 — 자체 브랜드 · 유통으로 키웁니다.'); return fr0(G, id, plan); };
  const aud0 = MM.sbAudit; MM.sbAudit = function (G) { const e = aud0(G); for (const b of (G.P.sb ? G.P.sb.brands : [])) { const ec = b.ec; if (!ec) continue;
      if (b.own !== 1 + ec.staff) e.push(`커머스 「${b.name}」: 인원 ${b.own} ≠ 1 + 직원 ${ec.staff}`);
      for (const i of ec.items.concat(ec.inb)) if (!isFinite(i.q) || i.q < 0 || !isFinite(i.cost) || i.cost < 0) e.push(`커머스 「${b.name}」: 재고 ${i.nm} 값 이상`);
      if (!isFinite(ec.rcv) || ec.rcv < 0 || !isFinite(ec.cogsBill) || ec.cogsBill < 0) e.push(`커머스 「${b.name}」: 정산 값 이상`);
      for (const i of ec.items.concat(ec.inb)) if (!MM.lotOk(i)) e.push(`커머스 「${b.name}」: ${i.nm} 유통기한 로트 합계 ≠ 재고`);
      for (const k of (ec.pc || []).concat(ec.sc || [])) if (!(k.qty > 0) || !(k.unit > 0) || !(k.left > 0) || k.left > k.mo) e.push(`커머스 「${b.name}」: 계약 ${k.nm} 값 이상`); } return e; };

  /* ═════════ 플레이어 행동 ═════════ */
  const getB = (G, id) => { const b = G.P.sb && G.P.sb.brands.find(x => x.id === +id); if (!isEc(b)) return null; if (MM.sbCanRun && !MM.sbCanRun(G, b)) return null; ensure(G, b); return b; };
  MM.ecBuy = function (G, id, sid, q) { const b = getB(G, id); if (!b) return no('온라인 커머스가 아닙니다.'); const s = b.ec.sup.find(x => x.id === +sid); if (!s) return no('지난 공급 제안입니다.'); return buy(G, b, s, q, b.ec.items.find(i => i.sku === `${s.cat}:${s.item}:${s.nm}`)); };
  MM.ecReorder = function (G, id, sku, q) { const b = getB(G, id); if (!b) return no('온라인 커머스가 아닙니다.'); const it = b.ec.items.find(i => i.sku === sku); if (!it || !it.sup) return no('재주문할 수 없는 상품입니다.'); return buy(G, b, it.sup, q || it.sup.moq, it); };
  MM.ecHunt = function (G, id) { const b = getB(G, id); if (!b || b.ec.kind !== 'used') return no('중고 판매만 물건 찾기를 합니다.'); if (b.ec.hunt >= 4) return no('이번 달은 더 돌아다닐 시간이 없습니다 (4번).'); b.ec.hunt++; const R = RR(G, 'h', b.id, G.M.day, b.ec.hunt); const f = [mkFind(G, b, R), mkFind(G, b, R)]; b.ec.finds.unshift(...f); b.ec.finds = b.ec.finds.slice(0, 8); return ok(`발품을 팔았습니다 (8시간) — 매물 2개를 찾았습니다: ${f.map(x => x.nm).join(' · ')}`); };
  MM.ecDeal = function (G, id, fid, mode) { const b = getB(G, id); if (!b) return no('온라인 커머스가 아닙니다.'); const ec = b.ec, f = ec.finds.find(x => x.id === +fid); if (!f) return no('이미 팔린 매물입니다.');
    let price = f.ask; if (mode === 'nego') { const R = RR(G, 'n', b.id, f.id); if (R.chance(0.55)) { price = rnd(f.ask * 0.82 / 1e3) * 1e3; } else { ec.finds = ec.finds.filter(x => x !== f); return ok(`흥정하다 판매자가 기분이 상해 다른 사람에게 팔았습니다 — ${f.nm}`, { lost: 1 }); } }
    const pay = rnd(price * (b.corp ? b.corp.own : 1)); if (MM.availCash(G.P, G.M) < pay) return no(`현금이 모자랍니다 (${man(price)}원).`); MM.flow(G.P, G.M, -pay); ec.finds = ec.finds.filter(x => x !== f);
    ec.items.push({ sku: 'u' + f.id, nm: f.nm, cond: f.cond, rare: f.rare, mv: f.mv, cost: price, px: rnd(f.mv * 1.0 / 1e3) * 1e3, q: 1, age: 0, sold: 0 }); if (ec.rp) ec.rp.newList = (ec.rp.newList || 0) + 1;
    return ok(`${f.nm}(${CONDK(f.cond)}) ${man(price)}원에 샀습니다${mode === 'nego' ? ' — 흥정 성공' : ''}. 시세 ${man(f.mv)}원`); };
  MM.ecFix = function (G, id, sku) { const b = getB(G, id); if (!b || b.ec.kind !== 'used') return no('중고 판매만 수리합니다.'); const it = b.ec.items.find(i => i.sku === sku); if (!it) return no('물건을 찾을 수 없습니다.'); if (it.cond >= 0.9) return no('이미 상태가 좋습니다.');
    const cost = rnd(it.mv * 0.08 / 1e3) * 1e3, pay = rnd(cost * (b.corp ? b.corp.own : 1)); if (MM.availCash(G.P, G.M) < pay) return no('현금이 모자랍니다.'); MM.flow(G.P, G.M, -pay); it.cost += cost; const old = it.cond; it.cond = +Math.min(0.95, it.cond + 0.25).toFixed(2); it.mv = rnd(it.mv * (0.5 + it.cond) / (0.5 + old) / 1e3) * 1e3; if (b.ec.rp) b.ec.rp.fix = (b.ec.rp.fix || 0) + 1;
    return ok(`${it.nm} 수리 — 부품 ${man(cost)}원 · 4시간, 상태 ${CONDK(old)} → ${CONDK(it.cond)}, 시세 ${man(it.mv)}원`); };
  MM.ecItem = function (G, id, sku, act, v) { const b = getB(G, id); if (!b) return no('온라인 커머스가 아닙니다.'); const ec = b.ec, it = ec.items.find(i => i.sku === sku); if (!it) return no('상품을 찾을 수 없습니다.');
    if (act === 'px') { const p = rnd(+v / 100) * 100; if (!(p > 0)) return no('가격을 확인하세요.'); it.px = p; it.md = 0; return ok(`${it.nm} ${man(p)}원`); }
    if (act === 'off') { it.off = it.off ? 0 : 1; return ok(it.off ? `${it.nm} 판매 중지` : `${it.nm} 다시 판매`); }
    if (act === 'clear') { it.px = rnd(Math.max(it.cost * 0.6, (it.mv || MM.supRef(it.cat, cpiOf(G))) * 0.5) / 100) * 100; it.md = 1; return ok(`${it.nm} 재고 정리 할인 — ${man(it.px)}원 (원가 ${man(it.cost)}원)`); }
    if (act === 'dump') { const v0 = it.q * it.cost; ec.woPend += v0; ec.items = ec.items.filter(i => i !== it); return ok(`${it.nm} ${it.q}개 폐기 — 재고 ${man(v0)}원을 손실로 처리합니다 (다음 결산 기록에 반영)`); }
    return no('알 수 없는 행동'); };
  MM.ecSet = function (G, id, o) { const b = getB(G, id); if (!b) return no('온라인 커머스가 아닙니다.'); const ec = b.ec, c = cpiOf(G);
    if (o.ch != null) { const ok2 = ec.kind === 'used' ? ['local', 'plat'] : ec.kind === 'retail' ? ['mkt', 'own', 'both'] : ['own', 'both']; if (!ok2.includes(o.ch)) return no('이 업종에서 쓸 수 없는 채널입니다.'); if ((o.ch === 'own' || o.ch === 'both') && !ec.site) return no('자사몰을 먼저 만들어야 합니다.'); ec.ch = o.ch; }
    if (o.site != null && +o.site && !ec.site) { const cost = rnd(300e4 * c); if (MM.availCash(G.P, G.M) < cost) return no(`자사몰 제작에 ${man(cost)}원이 필요합니다.`); MM.flow(G.P, G.M, -cost); b.put = (b.put || 0) + cost; ec.site = 1; return ok(`자사몰 오픈 — ${man(cost)}원. 이제 오픈마켓 수수료 없이 직접 팔 수 있지만, 손님은 광고 · 브랜드로 모아야 합니다`); }
    if (o.ad != null) ec.ad = clamp(+o.ad | 0, 0, 4); if (o.lg != null) ec.lg = +o.lg ? 1 : 0;
    if (o.staff != null) { ec.staff = clamp(+o.staff | 0, 0, 30); MM.sbSetOwn(b, 1 + ec.staff); return ok(`운영 직원 ${ec.staff}명 — 한 명이 월 160시간 포장 · 응대 · 등록을 맡고 월 ${man(250e4 * c)}원을 받습니다`); }
    for (const k of ['re', 'wk', 'cap', 'md']) if (o[k] != null) ec.auto[k] = clamp(+o[k] | 0, 0, k === 'wk' || k === 'cap' ? 3 : 1);
    return ok('설정을 바꿨습니다'); };
  MM.ecBrand = function (G, id) { const b = getB(G, id); if (!b || b.ec.kind === 'used') return no('소매 · 쇼핑몰만 자체 브랜드를 만듭니다.'); const ec = b.ec, c = cpiOf(G); if (ec.pl) return no('이미 자체 브랜드가 있습니다.'); if (ec.sold < 300) return no(`판매 실적 300개부터 (지금 ${ec.sold}개) — 무엇이 팔리는지 알아야 합니다.`);
    const best = ec.items.filter(i => i.cat).sort((x, y) => (y.sold || 0) - (x.sold || 0))[0]; if (!best) return no('팔아 본 상품이 없습니다.'); const cost = rnd(500e4 * c); if (MM.availCash(G.P, G.M) < cost) return no(`개발비 ${man(cost)}원이 필요합니다.`); MM.flow(G.P, G.M, -cost); b.put = (b.put || 0) + cost;
    ec.pl = { st: 'done', sup: { nm: `${b.name} 위탁 생산`, cat: best.cat, item: `${b.name} ${best.nm}`, cost: rnd(MM.SUP_CAT[best.cat].cost * 0.6 * c / 10) * 10, moq: 300, lead: 1, qual: 0.78, costK: 0.6 } }; refresh(G, b, RR(G, 'pl', b.id));
    return ok(`자체 브랜드 「${b.name} ${best.nm}」 개발 — ${man(cost)}원. 매입 단가 40% 낮고 품질이 좋지만 한 번에 300개씩 주문해야 합니다 (공장 생산 · V8.7 공급망에서 확장)`); };
  /* ═════════ V8.7-1 계약 ═════════ */
  MM.ecPcQuote = function (G, id, sku) { const b = getB(G, id); if (!b) return null; const it = b.ec.items.find(i => i.sku === sku); return it && it.sup ? rnd(unitOf(G, it.sup, it) * (1 - MM.PC_DISC)) : null; };
  MM.ecPcSign = function (G, id, sku, qty, mo) { const b = getB(G, id); if (!b || b.ec.kind === 'used') return no('소매 · 쇼핑몰만 매입 계약을 맺습니다.'); const ec = b.ec, it = ec.items.find(i => i.sku === sku); if (!it || !it.sup) return no('공급업체가 있는 상품만 계약할 수 있습니다.');
    qty = Math.floor(+qty); mo = Math.floor(+mo); if (!(qty >= it.sup.moq)) return no(`한 달 물량은 최소 주문 ${it.sup.moq}개 이상이어야 합니다.`); if (![3, 6, 12].includes(mo)) return no('기간은 3 · 6 · 12개월입니다.');
    if (ec.pc.length >= MM.PC_MAX) return no(`매입 계약은 ${MM.PC_MAX}건까지입니다.`); if (ec.pc.some(k => k.sku === sku)) return no('이 상품은 이미 매입 계약이 있습니다.');
    const unit = MM.ecPcQuote(G, id, sku), k = MM.pcMake(++ec.seq, it, qty, mo, unit, G.M.day); k.s = Object.assign({}, it.sup); ec.pc.push(k);
    return ok(`매입 계약 — ${it.sup.nm} ${it.nm} 월 ${qty}개 × ${mo}개월, 개당 ${wn(unit)}원 고정 (지금 단가보다 ${Math.round(MM.PC_DISC * 100)}% 낮음). 다음 결산부터 매달 입고 · 대금 ${man(qty * unit)}원`); };
  MM.ecPcEnd = function (G, id, cid) { const b = getB(G, id); if (!b) return no('온라인 커머스가 아닙니다.'); const ec = b.ec, k = ec.pc.find(x => x.id === +cid); if (!k) return no('없는 계약입니다.'); const fee = MM.pcFee(k); ec.pc = ec.pc.filter(x => x !== k); ec.cost += fee;
    return ok(`매입 계약 해지 — ${k.sup} ${k.nm}. 위약금 ${man(fee)}원(남은 금액의 ${Math.round(MM.PC_FEE * 100)}%)은 다음 결산 비용으로`); };
  MM.ecScSign = function (G, id, oid) { const b = getB(G, id); if (!b) return no('온라인 커머스가 아닙니다.'); const ec = b.ec, o = ec.scOff.find(x => x.id === +oid); if (!o || o.exp <= G.M.day) return no('지난 제안입니다.'); if (ec.sc.length >= MM.SC_MAX) return no(`납품 계약은 ${MM.SC_MAX}건까지입니다.`);
    ec.scOff = ec.scOff.filter(x => x !== o); const k = Object.assign({}, o, { d: G.M.day }); delete k.exp; ec.sc.push(k);
    return ok(`납품 계약 — ${k.buyer}에 ${k.nm} 월 ${k.qty}개 × ${k.mo}개월, 개당 ${wn(k.unit)}원. 다음 결산부터 재고에서 먼저 내보냅니다 (모자라면 부족분의 ${Math.round(MM.SC_PEN * 100)}% 배상)`); };
  MM.ecScNo = function (G, id, oid) { const b = getB(G, id); if (!b) return no('온라인 커머스가 아닙니다.'); const ec = b.ec, o = ec.scOff.find(x => x.id === +oid); if (!o) return no('지난 제안입니다.'); ec.scOff = ec.scOff.filter(x => x !== o); return ok(`${o.buyer} 제안을 거절했습니다`); };
  MM.ecScEnd = function (G, id, cid) { const b = getB(G, id); if (!b) return no('온라인 커머스가 아닙니다.'); const ec = b.ec, k = ec.sc.find(x => x.id === +cid); if (!k) return no('없는 계약입니다.'); const fee = rnd(k.qty * k.unit * k.left * MM.PC_FEE); ec.sc = ec.sc.filter(x => x !== k); ec.cost += fee; ec.rep = clamp(ec.rep - 0.02, 0.02, 1);
    return ok(`납품 계약 해지 — ${k.buyer}. 위약금 ${man(fee)}원은 다음 결산 비용으로, 평판이 조금 내려갑니다`); };
  MM.ecStage = function (b) { const ec = b.ec; if (!ec) return { i: 0 }; if (b.corp) return { i: 6, ko: '유통 법인' }; if (ec.staff >= 3 && ec.lg) return { i: 5, ko: '유통기업' }; if (ec.pl) return { i: 4, ko: '자체 브랜드' }; if (ec.site && ec.kind !== 'used') return { i: 3, ko: '전문 쇼핑몰' }; if (ec.sold >= 100 || ec.items.length >= 6) return { i: 2, ko: '온라인 판매자' }; if (ec.sold >= 10) return { i: 1, ko: '판매 시작' }; return { i: 0, ko: '개인 판매자' }; };
  MM.EC_STAGES = ['개인 판매자', '판매 시작', '온라인 판매자', '전문 쇼핑몰', '자체 브랜드', '유통기업', '유통 법인'];
})(typeof window !== 'undefined' ? window : globalThis);
