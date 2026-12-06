/* MARKET MASTERS — 업종별 사업 모델: 디지털 콘텐츠 판매 (BUSINESS MODEL REFACTOR §5)
   점포 대신 콘텐츠 목록. 만드는 데는 내 시간이 들고(노동), 한 번 만든 콘텐츠는 계속 팔린다(상품 소득).
   제작 · 검수 · 가격 · 유통 채널(내 사이트 · 마켓 · 무료 공개 광고) · 방문자 · 전환율 · 구독 · 업데이트 · 제작 자동화 · 라이선스.
   회계 · 평가 · 법인은 점포 엔진 (MM.SOLO_U · MM.SOLO_L 훅). */
(function (root) {
  const MM = root.MM, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), rnd = Math.round;
  const ok = (msg, x) => Object.assign({ ok: true, msg }, x || {}), no = msg => ({ ok: false, msg });
  const h32 = (...xs) => { let h = 2166136261; for (const x of xs) { const s = String(x); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h = Math.imul(h ^ 0x9e3779b9, 2246822519); } return h >>> 0; };
  const man = v => (Math.abs(v) >= 1e8 ? (v / 1e8).toFixed(1) + '억' : Math.round(v / 1e4).toLocaleString('ko-KR') + '만');
  const isDg = b => b && b.k === 'digital' && !b.cid, cpiOf = G => (G.P.sb ? G.P.sb.cpi : 1), RR = (G, ...k) => MM.rng(h32(G.M.seed, 'dg', ...k));

  MM.DG_TYPE = { ebook: { ko: '전자책', h: 60, px: [9e3, 15e3, 25e3], vis: 1, cv: 0.02, dec: 0.985, sat: 15, upd: 0.4, d: '오래 팔린다 · 경쟁 보통' }, tpl: { ko: '템플릿 · 서식', h: 25, px: [9e3, 19e3, 39e3], vis: 0.8, cv: 0.025, dec: 0.96, sat: 10, upd: 0.5, d: '빨리 만들지만 금방 식고, 비슷한 걸 많이 내면 서로 잡아먹는다' }, course: { ko: '온라인 강의', h: 150, px: [6e4, 12e4, 25e4], vis: 0.7, cv: 0.008, dec: 0.97, sat: 10, upd: 0.7, d: '비싸게 팔리지만 오래 걸리고, 업데이트해야 산다' }, stock: { ko: '스톡 이미지 묶음', h: 12, px: [2e3, 4e3, 8e3], vis: 1.3, cv: 0.03, dec: 0.993, sat: 40, upd: 0.2, d: '싸고 많이 · 아주 오래 조금씩' } };   /* dec 월 노출 감소 · sat 같은 종류가 이만큼 넘으면 서로 수요를 나눈다 · upd 업데이트 효과 */
  MM.DG_CH = { site: { ko: '내 사이트', fee: 0.05, vk: 0.45, d: '수수료 5% · 방문자는 내가 모아야 한다' }, mkt: { ko: '콘텐츠 마켓', fee: 0.3, vk: 1, d: '수수료 30% · 마켓이 손님을 데려온다' }, both: { ko: '둘 다', fee: 0.2, vk: 1.25, d: '양쪽 판매 · 평균 수수료 20%' } };
  MM.DG_PH = [0, 20, 40, 80];   /* 월 제작 시간 */
  MM.DG_AUTO = [{ ko: '수작업', c: 0, k: 1 }, { ko: '도구 자동화', c: 300e4, k: 0.75 }, { ko: '제작 파이프라인', c: 1500e4, k: 0.5 }];   /* 제작 자동화: 한 번 투자하면 제작 시간이 줄어든다 */
  const TOP = ['엑셀 업무', '영어 회화', '주식 기초', '코딩 입문', '디자인', '여행 사진', '요리', '공부법', '마케팅', '자기계발', '노션 정리', '육아'];

  function ensure(G, b) { if (!isDg(b)) return null; if (b.dg) return b.dg;
    const dg = (b.dg = { v: 1, seq: 0, works: [], wip: null, ph: 1, qa: 1, ch: 'mkt', auto: 0, sub: null, aud: 0, rep: 0.1, rcv: 0, log: [], rp: null, writers: 0, pir: 0 });
    const R = RR(G, 'init', b.id), h = b.hist[b.hist.length - 1];
    if (h && h.rev > 0) { const n = clamp(Math.round(h.rev / (40e4 * cpiOf(G))), 1, 12); for (let i = 0; i < n; i++) dg.works.push(mkWork(G, b, R, 'ebook', 0.6, 1, 'mkt', 6)); dg.aud = rnd(h.rev / 1e4); dg.rcv = rnd(h.rev); dg.log.push({ d: G.M.day, t: '', m: `지난 장부를 이어받아 판매 중인 콘텐츠 ${n}개를 만들었습니다` }); }
    MM.sbSetOwn(b, 1 + dg.writers); return dg; }
  MM.dgEnsure = ensure;
  function mkWork(G, b, R, ty, q, pi, ch, age, topic) { const dg = b.dg; return { id: ++dg.seq, nm: `${topic || R.pick(TOP)} ${MM.DG_TYPE[ty].ko}`, ty, q: +q.toFixed(2), pi, ch, age: age || 0, fresh: 1, sold: 0, rev: 0, last: 0, hit: 1 }; }

  /* 사장 시간: 제작(자동화로 줄어듦) + 검수 + 업데이트 + 고객 문의 */
  function hours(b) { const dg = b.dg, A = MM.DG_AUTO[dg.auto], cs = Math.min(30, dg.works.reduce((a, w) => a + w.last, 0) / 120); return { make: MM.DG_PH[dg.ph] * A.k, cs: rnd(cs), upd: dg.upd || 0, mgmt: dg.writers * 4, tot: MM.DG_PH[dg.ph] * A.k + cs + (dg.upd || 0) + dg.writers * 4 }; }
  MM.dgHours = b => (b && b.dg ? hours(b) : null);
  MM.dgLoad = (G, b) => (ensure(G, b) ? hours(b).tot / 100 : 0);
  function money(G, b) { const dg = b.dg, c = cpiOf(G), wr = dg.writers * 200e4 * c, tools = (3e4 + (dg.ch !== 'mkt' ? 4e4 : 0) + (dg.auto ? 10e4 * dg.auto : 0)) * c; return { rev: dg.rcv, wr: rnd(wr), tools: rnd(tools), cg: 0.02, fixed: rnd(wr + tools) }; }
  MM.dgMoney = (G, b) => (ensure(G, b) ? money(G, b) : null);
  MM.dgUnit = function (G, b) { ensure(G, b); const m = money(G, b), n = Math.max(1, b.own), rev = m.rev / n, fixed = m.fixed / n, profit = rev * (1 - m.cg) - fixed; return { rev, cg: m.cg, fixed, profit, margin: profit / Math.max(1, rev), roy: 0 }; };

  function month(G, b, out) { const dg = ensure(G, b), M = G.M, R = RR(G, 'm', b.id, M.day), nm = `「${b.name}」`, LB = MM.sbLabor(G), c = cpiOf(G), sk = b.sk || 0;
    const rp = { d: M.day, sales: 0, made: 0, rcv: 0, ad: 0, sub: 0, lic: 0, ev: [], h: rnd(hours(b).tot), load: Math.round(LB.r * 100) }, ev = (t, m, pause) => { rp.ev.push({ t, m }); if (pause) out.push({ t, k: 'life', pause, m: `${nm}: ${m}` }); };
    dg.rcv = 0;
    /* 1. 제작: 이번 달 제작 시간만큼 진행 → 다 되면 검수 → 출시 */
    if (dg.wip) { const A = MM.DG_AUTO[dg.auto], hh = (MM.DG_PH[dg.ph] + dg.writers * 100) * Math.min(1, LB.eff); dg.wip.dn += hh; rp.made = rnd(hh);
      if (dg.wip.dn >= dg.wip.need * A.k) { const T = MM.DG_TYPE[dg.wip.ty], q = clamp(0.35 + 0.4 * sk + (dg.qa ? 0.12 : 0) + (dg.wip.care ? 0.1 : -0.05) - 0.2 * LB.strain + R.n() * 0.06, 0.1, 0.98); const w = mkWork(G, b, R, dg.wip.ty, q, dg.wip.pi, dg.wip.ch || dg.ch, 0, dg.wip.topic);
        dg.works.push(w); ev('ok', `「${w.nm}」 출시 — 품질 ${Math.round(q * 100)} · ${MM.DG_CH[w.ch].ko} · ${man(T.px[w.pi] * c)}원${dg.qa ? '' : ' (검수 없이 내서 환불이 늘 수 있습니다)'}`); dg.wip = dg.wip.loop ? { ty: dg.wip.ty, pi: dg.wip.pi, ch: dg.wip.ch, care: dg.wip.care, loop: 1, dn: 0, need: T.h * (dg.qa ? 1.2 : 1) * (dg.wip.care ? 1.3 : 1), topic: R.pick(TOP) } : null; } }
    /* 2. 판매: 방문자 × 전환율 × 가격 × (1 − 수수료). 오래된 콘텐츠는 식고, 업데이트하면 살아난다 */
    const lib = dg.works.length, aud = dg.aud, subOn = dg.sub && dg.sub.on; let gross = 0, units = 0;
    for (const w of dg.works) { const T = MM.DG_TYPE[w.ty], C = MM.DG_CH[w.ch]; w.age++; w.fresh = Math.max(0.25, w.fresh * T.dec);   /* 종류마다 식는 속도가 다르다 */
      if (R.chance(0.004 + 0.01 * w.q * (b.tr || 1))) { w.hit = 2.5 + R.u() * 3; ev('ok', `「${w.nm}」이(가) 입소문을 탔습니다 — 한동안 판매가 몇 배로 뜁니다`, 1); } w.hit = 1 + (w.hit - 1) * 0.75;
      const vis = (50 + 500 * dg.rep + 0.12 * aud / Math.sqrt(Math.max(1, lib)) + 150 * (b.mkt || 0))   /* 팔로워는 콘텐츠 여러 개에 나뉜다 */ * T.vis * C.vk * w.fresh * w.hit * (1 + 0.04 * M.macro.y) * (dg.pir > 0 ? 0.7 : 1), cv = T.cv * (0.4 + w.q) * [1.35, 1, 0.65][w.pi] * (subOn ? 0.75 : 1);
      const nT = dg.works.filter(x => x.ty === w.ty && !x.free).length, satK = nT > T.sat ? T.sat / nT : 1, n = Math.max(0, rnd(vis * cv * satK * (0.75 + R.u() * 0.5))), refund = dg.qa ? 0.02 : 0.02 + Math.max(0, 0.5 - w.q) * 0.3, g = n * T.px[w.pi] * c * (1 - C.fee) * (1 - refund);
      w.last = n; w.sold += n; w.rev += rnd(g); gross += g; units += n; }
    rp.sales = units; dg.aud = rnd(dg.aud * 0.98 + units * 0.6 + lib * 2);   /* 산 사람 일부가 팔로워(구독자 후보)로 남는다 */
    if (dg.pir > 0) dg.pir--; else if (lib >= 3 && R.chance(0.02)) { dg.pir = 3; ev('bad', '불법 복제본이 돌고 있습니다 — 석 달 동안 방문이 30% 줄어듭니다', 1); }
    /* 3. 무료 공개 · 광고, 구독 */
    const free = dg.works.filter(w => w.free); rp.ad = rnd(free.reduce((a, w) => a + (300 + 3000 * dg.rep) * w.fresh * w.q, 0) * 4 * c); gross += rp.ad; dg.rep = clamp(dg.rep + 0.002 * free.length, 0, 1);
    if (subOn) { const S = dg.sub, tgt = dg.aud * 0.04 * clamp(lib / 15, 0.2, 1.5) * [1.4, 1, 0.6][S.pi] * (0.5 + avgQ(dg)); S.n = Math.max(0, rnd(S.n + (tgt - S.n) * 0.12 - S.n * 0.03)); rp.sub = rnd(S.n * [5e3, 9900, 19900][S.pi] * c * 0.9); gross += rp.sub; }
    /* 4. 라이선스 제안 (품질 좋은 콘텐츠가 쌓이면 기업 · 학교가 통째로 사 간다) */
    const best = dg.works.slice().sort((x, y) => y.q - x.q)[0]; if (best && best.q > 0.6 && !best.lic && R.chance(0.02 + 0.02 * dg.rep)) { best.lic = 1; const v = rnd((80 + 400 * best.q) * c * MM.DG_TYPE[best.ty].h / 60) * 1e4; rp.lic = v; gross += v; ev('ok', `「${best.nm}」 라이선스 계약 — 기관이 ${man(v)}원에 사용권을 샀습니다`, 1); }
    dg.rcv = rnd(gross); rp.rcv = dg.rcv;
    /* 5. 평판: 품질 · 판매량 */
    dg.rep = clamp(dg.rep + (avgQ(dg) - 0.5) * 0.015 + Math.min(0.012, units / 8000) - 0.004 * dg.rep, 0.02, 1);
    if (dg.upd) { const w = dg.works.slice().sort((x, y) => x.fresh - y.fresh)[0]; if (w) { w.fresh = Math.min(1, w.fresh + MM.DG_TYPE[w.ty].upd); w.q = +Math.min(0.98, w.q + 0.03).toFixed(2); ev('', `「${w.nm}」을(를) 업데이트했습니다 — 다시 노출됩니다`); } dg.upd = 0; }
    MM.sbSetOwn(b, 1 + dg.writers); dg.rp = rp; dg.log = dg.log.concat(rp.ev.map(e => ({ d: M.day, t: e.t, m: e.m }))).slice(-40); }
  const avgQ = dg => (dg.works.length ? dg.works.reduce((a, w) => a + w.q, 0) / dg.works.length : 0.5);

  (MM.SOLO_U = MM.SOLO_U || {}).digital = MM.dgUnit; (MM.SOLO_L = MM.SOLO_L || {}).digital = MM.dgLoad;
  const adv0 = MM.advance; MM.advance = function (G) { const res = adv0(G), S = G.P.sb; if (!S || !S.lab || S.lab.d !== G.M.day || S.dgD === G.M.day) return res; S.dgD = G.M.day; const out = [];
    for (const b of S.brands) if (isDg(b)) month(G, b, out);
    if (out.length) { res.out.push(...out); G.P.alerts = G.P.alerts.concat(out.map(e => ({ d: G.M.day, t: e.t, m: e.m }))).slice(-40); if (out.some(e => e.pause)) res.pause = true; } return res; };
  const found0 = MM.sbFound; MM.sbFound = function (G, k, ...a) { const r = found0(G, k, ...a); if (r.ok && k === 'digital') { const b = G.P.sb.brands[G.P.sb.brands.length - 1]; ensure(G, b); r.msg = `디지털 콘텐츠 「${b.name}」 시작 — 첫 콘텐츠를 만드세요 (제작 탭)`; } return r; };
  const open0 = MM.sbOpen; MM.sbOpen = function (G, id, n, reg) { const b = G.P.sb && G.P.sb.brands.find(x => x.id === +id); if (!isDg(b)) return open0(G, id, n, reg); return MM.dgSet(G, id, { writers: (ensure(G, b).writers || 0) + (n | 0 || 1) }); };
  const shut0 = MM.sbShut; MM.sbShut = function (G, id, n, reg) { const b = G.P.sb && G.P.sb.brands.find(x => x.id === +id); if (!isDg(b)) return shut0(G, id, n, reg); return MM.dgSet(G, id, { writers: Math.max(0, (ensure(G, b).writers || 0) - 1) }); };
  const fr0 = MM.sbFranchise; MM.sbFranchise = function (G, id, plan) { const b = G.P.sb && G.P.sb.brands.find(x => x.id === +id); if (isDg(b)) return no('디지털 콘텐츠에는 가맹사업이 없습니다 — 콘텐츠 목록 · 구독 · 라이선스로 키웁니다.'); return fr0(G, id, plan); };
  const aud0 = MM.sbAudit; MM.sbAudit = function (G) { const e = aud0(G); for (const b of (G.P.sb ? G.P.sb.brands : [])) { const dg = b.dg; if (!dg) continue; if (b.own !== 1 + dg.writers) e.push(`콘텐츠 「${b.name}」: 인원 ${b.own} ≠ 1 + 제작자 ${dg.writers}`); if (!isFinite(dg.rcv) || dg.rcv < 0) e.push(`콘텐츠 「${b.name}」: 정산 값 이상`); for (const w of dg.works) if (!isFinite(w.q) || !isFinite(w.sold)) e.push(`콘텐츠 「${b.name}」: ${w.nm} 값 이상`); } return e; };

  const getB = (G, id) => { const b = G.P.sb && G.P.sb.brands.find(x => x.id === +id); if (!isDg(b)) return null; if (MM.sbCanRun && !MM.sbCanRun(G, b)) return null; ensure(G, b); return b; };
  MM.dgMake = function (G, id, ty, pi, care, loop, topic) { const b = getB(G, id); if (!b) return no('디지털 콘텐츠 사업이 아닙니다.'); const T = MM.DG_TYPE[ty]; if (!T) return no('콘텐츠 종류를 고르세요.'); if (b.dg.wip) return no('만들고 있는 콘텐츠가 있습니다.');
    if (!MM.DG_PH[b.dg.ph] && !b.dg.writers) return no('제작 시간이 0입니다 — 운영에서 월 제작 시간을 정하세요.');
    b.dg.wip = { ty, pi: clamp(pi | 0, 0, 2), ch: b.dg.ch, care: care ? 1 : 0, loop: loop ? 1 : 0, dn: 0, need: T.h * (b.dg.qa ? 1.2 : 1) * (care ? 1.3 : 1), topic: String(topic || '').trim().slice(0, 10) || null };
    return ok(`${T.ko} 제작 시작 — 약 ${Math.round(b.dg.wip.need * MM.DG_AUTO[b.dg.auto].k)}시간${loop ? ' · 다 되면 같은 종류를 계속 만듭니다' : ''}`); };
  MM.dgWork = function (G, id, wid, act, v) { const b = getB(G, id); if (!b) return no('디지털 콘텐츠 사업이 아닙니다.'); const w = b.dg.works.find(x => x.id === +wid); if (!w) return no('콘텐츠를 찾을 수 없습니다.');
    if (act === 'px') { w.pi = clamp(+v | 0, 0, 2); return ok(`「${w.nm}」 가격 ${man(MM.DG_TYPE[w.ty].px[w.pi] * cpiOf(G))}원`); }
    if (act === 'ch') { if (!MM.DG_CH[v]) return no('알 수 없는 채널'); w.ch = v; return ok(`「${w.nm}」 → ${MM.DG_CH[v].ko}`); }
    if (act === 'free') { w.free = w.free ? 0 : 1; return ok(w.free ? `「${w.nm}」 무료 공개 — 판매 대신 광고 수익 · 평판` : `「${w.nm}」 다시 유료 판매`); }
    if (act === 'upd') { if (b.dg.upd) return no('이번 달 업데이트가 이미 잡혀 있습니다.'); b.dg.upd = rnd(MM.DG_TYPE[w.ty].h * 0.25); w.fresh = Math.min(1, w.fresh + 0.0); return ok(`다음 결산 때 가장 오래된 콘텐츠부터 업데이트합니다 (${b.dg.upd}시간)`); }
    if (act === 'drop') { b.dg.works = b.dg.works.filter(x => x !== w); return ok(`「${w.nm}」 판매 중단`); }
    return no('알 수 없는 행동'); };
  MM.dgSet = function (G, id, o) { const b = getB(G, id); if (!b) return no('디지털 콘텐츠 사업이 아닙니다.'); const dg = b.dg;
    if (o.ph != null) dg.ph = clamp(+o.ph | 0, 0, 3); if (o.qa != null) dg.qa = +o.qa ? 1 : 0; if (o.ch != null && MM.DG_CH[o.ch]) dg.ch = o.ch;
    if (o.auto != null) { const a = clamp(+o.auto | 0, 0, 2); if (a > dg.auto) { const cost = rnd(MM.DG_AUTO[a].c * cpiOf(G)); if (MM.availCash(G.P, G.M) < cost) return no(`자동화 투자에 ${man(cost)}원이 필요합니다.`); MM.flow(G.P, G.M, -cost); b.put = (b.put || 0) + cost; dg.auto = a; return ok(`${MM.DG_AUTO[a].ko} 도입 — ${man(cost)}원, 제작 시간 ${Math.round((1 - MM.DG_AUTO[a].k) * 100)}% 감소`); } return no('자동화는 되돌릴 수 없습니다.'); }
    if (o.sub != null) { if (+o.sub && dg.works.length < 5) return no('구독 상품은 콘텐츠 5개부터 열 수 있습니다.'); dg.sub = dg.sub || { n: 0, pi: 1 }; dg.sub.on = +o.sub ? 1 : 0; if (o.spi != null) dg.sub.pi = clamp(+o.spi | 0, 0, 2); return ok(dg.sub.on ? '구독 상품을 열었습니다 — 낱개 판매는 조금 줄고 매달 고정 수입이 생깁니다' : '구독을 닫았습니다'); }
    if (o.spi != null && dg.sub) { dg.sub.pi = clamp(+o.spi | 0, 0, 2); return ok('구독료를 바꿨습니다'); }
    if (o.writers != null) { dg.writers = clamp(+o.writers | 0, 0, 20); MM.sbSetOwn(b, 1 + dg.writers); return ok(`제작자 ${dg.writers}명 — 한 명이 월 100시간 만들고 월 ${man(200e4 * cpiOf(G))}원을 받습니다`); }
    return ok('설정을 바꿨습니다'); };
  MM.dgStage = function (b) { const dg = b.dg; if (!dg) return { i: 0 }; if (b.corp) return { i: 5, ko: '콘텐츠 법인' }; if (dg.writers) return { i: 4, ko: '제작팀' }; if (dg.sub && dg.sub.on) return { i: 3, ko: '구독 플랫폼' }; if (dg.works.length >= 8) return { i: 2, ko: '콘텐츠 라이브러리' }; if (dg.works.length) return { i: 1, ko: '판매 중' }; return { i: 0, ko: '첫 콘텐츠 제작' }; };
  MM.DG_STAGES = ['첫 콘텐츠 제작', '판매 중', '콘텐츠 라이브러리', '구독 플랫폼', '제작팀', '콘텐츠 법인'];
})(typeof window !== 'undefined' ? window : globalThis);
