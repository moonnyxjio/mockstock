/* MARKET MASTERS — 업종별 사업 모델: 프리랜서 개발 (BUSINESS MODEL REFACTOR §3 · §4)
   상권 · 직영점 · 메뉴 · 점장 · 가맹 대신: 업무 환경(재택 · 디지털 노마드 · 공유 오피스 · 개인 사무실), 기술 스택, 의뢰 시장 · 견적 · 계약 · 납기 ·
   수정 요청 · 유지보수 · 외주 · 팀 · 자체 제품(SaaS). 매출은 받은 돈(착수금 · 잔금 · 유지보수 · 구독)만 — 직원 수나 사무실이 매출을 만들지 않는다.
   회계(점포 장부) · 평가 · 법인 전환 · 상장은 점포 엔진을 그대로 쓴다 (MM.SOLO_U · MM.SOLO_L 훅). 업무 시간은 MM.sbLabor(CAREER 공유)에 들어간다. */
(function (root) {
  const MM = root.MM, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), rnd = Math.round;
  const ok = (msg, x) => Object.assign({ ok: true, msg }, x || {}), no = msg => ({ ok: false, msg });
  const h32 = (...xs) => { let h = 2166136261; for (const x of xs) { const s = String(x); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h = Math.imul(h ^ 0x9e3779b9, 2246822519); } return h >>> 0; };
  const man = v => (Math.abs(v) >= 1e8 ? (v / 1e8).toFixed(1) + '억' : Math.round(v / 1e4).toLocaleString('ko-KR') + '만');
  const isFl = b => b && b.k === 'freel' && !b.cid, cpiOf = G => (G.P.sb ? G.P.sb.cpi : 1), RR = (G, ...k) => MM.rng(h32(G.M.seed, 'fl', ...k));

  /* ═════════ 데이터 ═════════ */
  MM.FL_PLACE = { home: { ko: '재택근무', rent: 0, team: 0.85, trust: 0, d: '집에서 일한다. 임대료 0, 팀이 커지면 손발 맞추기 어렵다' }, nomad: { ko: '디지털 노마드', rent: 0, team: 0.8, trust: -0.03, hrs: -10, d: '노트북 하나로 어디서든(국가 간 이동은 이후 MOBILITY 연결). 이동 · 시차로 월 10시간 손실' },
    cowork: { ko: '공유 오피스', rent: 35e4, seat: 15e4, team: 0.92, trust: 0.03, d: '월 35만 + 좌석당 15만. 미팅 장소가 생겨 신뢰가 조금 오른다' }, office: { ko: '개인 사무실', rent: 150e4, seat: 10e4, team: 1, trust: 0.07, d: '월 150만 + 1인당 10만. 팀 협업 손실 없음 · 큰 고객 신뢰↑' } };
  MM.FL_STACK = { web: { ko: '웹', d: '홈페이지 · 쇼핑몰 · 관리 도구' }, app: { ko: '모바일 앱', d: '앱 · 앱 서버' }, data: { ko: '데이터 · 자동화', d: '크롤링 · 업무 자동화 · 분석' }, game: { ko: '게임', d: '게임 프로토타입 · 클라이언트' } };
  const PT = [{ k: 'site', s: 'web', ko: '회사 홈페이지', h: [30, 80] }, { k: 'shop', s: 'web', ko: '쇼핑몰 구축', h: [80, 220] }, { k: 'tool', s: 'web', ko: '사내 관리 도구', h: [60, 200] }, { k: 'app', s: 'app', ko: '모바일 앱', h: [150, 480] }, { k: 'appfix', s: 'app', ko: '앱 기능 추가', h: [30, 90] },
    { k: 'auto', s: 'data', ko: '업무 자동화', h: [20, 70] }, { k: 'dash', s: 'data', ko: '데이터 대시보드', h: [40, 140] }, { k: 'game', s: 'game', ko: '게임 프로토타입', h: [100, 320] }, { k: 'port', s: 'game', ko: '게임 이식 · 최적화', h: [60, 200] }];
  MM.FL_TIER = [{ ko: '개인', bm: 0.75, risk: 0.12, pay: 0, rep: 0 }, { ko: '스타트업', bm: 0.95, risk: 0.1, pay: 1, rep: 0 }, { ko: '중소기업', bm: 1.1, risk: 0.05, pay: 1, rep: 0.25 }, { ko: '대기업', bm: 1.5, risk: 0.01, pay: 2, rep: 0.5 }];
  MM.FL_QUOTE = [{ ko: '싸게', m: 0.8 }, { ko: '시세', m: 1 }, { ko: '비싸게', m: 1.3 }];
  MM.FL_WH = [{ ko: '주 15시간 (부업)', h: 60 }, { ko: '주 25시간', h: 100 }, { ko: '주 35시간', h: 140 }, { ko: '주 45시간', h: 180 }];
  MM.FL_OUT = [{ ko: '저가 외주', c: 0.45, q: 0.45 }, { ko: '보통 외주', c: 0.6, q: 0.65 }, { ko: '검증된 외주', c: 0.75, q: 0.8 }];
  MM.FL_SAAS = { build: 320, px: [1e4, 3e4, 9e4] };   /* 자체 제품: 320시간 개발하면 출시. 고객 한 곳 월 구독료 */
  const CO = ['한빛', '누리', '다온', '새봄', '가람', '하늘', '바른', '온새', '미르', '라온', '도담', '세움', '아라', '별빛', '푸른'], CS = ['상사', '테크', '랩스', '스튜디오', '컴퍼니', '푸드', '물산', '헬스', '에듀', '게임즈'];
  const SN = '김이박최정강조윤장임한오서신권황', GN = ['민준', '서연', '도윤', '하은', '지호', '수아', '현우', '지민', '태윤', '가온', '유진', '승현'];
  const rate = (G, b) => rnd(4.5e4 * cpiOf(G) * (0.7 + 0.9 * (b.sk || 0)) * (1 + 0.4 * b.fl.rep) / 1e3) * 1e3;   /* 내 시간당 시세 */
  MM.flRate = (G, b) => (ensure(G, b) ? rate(G, b) : 0);

  function mkProj(G, b, R, o) { const fl = b.fl, maxT = fl.rep >= 0.5 ? 3 : fl.rep >= 0.25 ? 2 : 1, tier = Math.min(maxT, Math.floor(R.u() * (maxT + 1.4))), ok2 = PT.filter(p => R.u() < 0.65 ? p.s === fl.stack : true), t = R.pick(ok2.length ? ok2 : PT);
    const h = rnd((t.h[0] + R.u() * (t.h[1] - t.h[0])) * (tier === 3 ? 1.4 : 1)), T = MM.FL_TIER[tier], mk = 4.5e4 * cpiOf(G) * (0.7 + 0.9 * 0.5);
    return Object.assign({ id: ++fl.seq, cl: R.pick(CO) + R.pick(CS), tier, ty: t.k, ko: t.ko, st: t.s, h, bud: rnd(h * mk * T.bm * (0.8 + R.u() * 0.5) / 1e4) * 1e4, dl: Math.max(1, Math.ceil(h / 60 + 0.5 + R.u() * 1.5)), ex: G.M.day + 42, bad: R.chance(T.risk) ? 1 : 0, cs: R.chance(0.35) ? 1 : 0 }, o || {}); }
  function mkDev(G, b, R) { const fl = b.fl, sk = clamp(0.3 + R.u() * 0.55, 0.25, 0.9); return { id: ++fl.iseq, nm: SN[Math.floor(R.u() * SN.length)] + R.pick(GN), sk: +sk.toFixed(2), pay: rnd(220 + 330 * sk) * 1e4, st: R.pick(Object.keys(MM.FL_STACK)), m: 0 }; }

  function ensure(G, b) { if (!isFl(b)) return null; if (b.fl) return b.fl;
    const fl = (b.fl = { v: 1, seq: 0, iseq: 0, place: 'home', stack: 'web', wh: 1, aq: 0, sc: 1, mt: 1, pw: 0, rep: 0.12, off: [], pj: [], mtc: [], team: [], cand: [], due: [], prod: null, rcv: 0, cost: 0, log: [], rp: null, done: 0, late: 0 });
    const R = RR(G, 'init', b.id), h = b.hist[b.hist.length - 1];
    if (h && h.rev > 0) {   /* 옛 저장: 예전 매출만큼 유지보수 · 진행 중 계약이 있었다고 보고 이어 간다. 예전 직원은 개발자로 */
      fl.rep = clamp(b.b || 0.2, 0.05, 0.8); for (let i = 1; i < b.own; i++) fl.team.push(mkDev(G, b, R));
      const p = mkProj(G, b, R, { tier: 1 }); p.price = rnd(Math.max(p.bud, h.rev * 0.6) / 1e4) * 1e4; p.dn = rnd(p.h * 0.3); p.mo = 0; p.who = 0; p.qs = 0.6; fl.pj.push(p);
      fl.mtc.push({ id: ++fl.seq, cl: p.cl, fee: rnd(h.rev * 0.25 / 1e4) * 1e4, h: 6, m: 0 }); fl.rcv = rnd(h.rev); fl.log.push({ d: G.M.day, t: '', m: '지난 장부를 이어받아 진행 중 계약 · 유지보수 고객을 만들었습니다. 사업장은 재택으로 시작합니다 (운영 탭에서 바꿀 수 있음)' });
    } else for (let i = 0; i < 3; i++) fl.off.push(mkProj(G, b, R, { tier: i < 2 ? 0 : 1 }));
    fl.cand = [0, 1, 2].map(() => mkDev(G, b, R)); b.mat = b.own = 1 + fl.team.length; return fl; }
  MM.flEnsure = ensure;

  /* 사장 시간: 직접 맡은 프로젝트 · 유지보수 · 팀 관리 · 외주 관리 · 제품 개발 · 영업(견적) */
  function plan(b) { const fl = b.fl, P = MM.FL_PLACE[fl.place], cap = MM.FL_WH[fl.wh].h + (P.hrs || 0), r = { cap, proj: 0, mt: 0, mgmt: fl.team.length * 8, out: 0, prod: fl.pw, sales: 4 + fl.off.length * 0.5 };
    for (const p of fl.pj) if (p.who === 'out') r.out += p.h * 0.08 / Math.max(1, p.dl);
    const tq = fl.team.length > 2 ? P.team : 1, teamH = fl.team.reduce((a, d) => a + 120 * tq, 0); let teamFree = teamH;
    const mtH = fl.mtc.reduce((a, c) => a + c.h, 0), mtTeam = Math.min(teamFree, mtH); teamFree -= mtTeam; r.mt = mtH - mtTeam;
    const ownFree = Math.max(0, cap - r.mt - r.mgmt - r.out - r.prod - r.sales); r.projCap = ownFree; r.teamH = teamH; r.teamFree = teamFree; r.tq = tq;
    let tf = teamFree; for (const p of fl.pj.slice().sort((x, y) => (x.dl - x.mo) - (y.dl - y.mo))) { if (p.who === 'out') continue; const need = Math.min(p.h - p.dn, (p.h - p.dn) / Math.max(1, p.dl - p.mo)); let x = need; if (p.who !== 0) { const t = Math.min(tf, x); tf -= t; x -= t; } r.proj += x; }
    r.tot = r.mt + r.mgmt + r.out + r.prod + r.sales + Math.min(r.proj, Math.max(ownFree, r.proj)); return r; }
  MM.flPlan = b => (b && b.fl ? plan(b) : null);
  MM.flLoad = (G, b) => { if (!ensure(G, b)) return 0; return plan(b).tot / 100; };

  /* 한 달 손익: 들어온 돈(지난 결산 뒤 받은 착수금 · 잔금 · 유지보수 · 구독)과 고정비(인건비 · 외주비 · 자리 · 장비 · 소프트웨어) */
  function money(G, b) { const fl = b.fl, c = cpiOf(G), P = MM.FL_PLACE[fl.place], sal = fl.team.reduce((a, d) => a + d.pay, 0) * c, rent = (P.rent + (P.seat || 0) * (1 + fl.team.length)) * c, tools = (8e4 + 5e4 * fl.team.length + (fl.prod && fl.prod.live ? 10e4 + 300 * fl.prod.users : 0)) * c;
    return { rev: fl.rcv, sal: rnd(sal), out: rnd(fl.cost), rent: rnd(rent), tools: rnd(tools), cg: 0.02, fixed: rnd(sal + fl.cost + rent + tools) }; }
  MM.flMoney = (G, b) => (ensure(G, b) ? money(G, b) : null);
  MM.flUnit = function (G, b) { ensure(G, b); const m = money(G, b), n = Math.max(1, b.own), rev = m.rev / n, fixed = m.fixed / n, profit = rev * (1 - m.cg) - fixed; return { rev, cg: m.cg, fixed, profit, margin: profit / Math.max(1, rev), roy: 0 }; };

  /* ═════════ 매달 ═════════ */
  function month(G, b, out) { const fl = ensure(G, b), M = G.M, R = RR(G, 'm', b.id, M.day), nm = `「${b.name}」`, LB = MM.sbLabor(G), strain = LB.strain, c = cpiOf(G), P = MM.FL_PLACE[fl.place];
    const rp = { d: M.day, rcv: 0, won: 0, deliv: 0, late: 0, bad: 0, ev: [], h: 0, load: Math.round(LB.r * 100) }, ev = (t, m, pause) => { rp.ev.push({ t, m }); if (pause) out.push({ t, k: 'life', pause, m: `${nm}: ${m}` }); };
    fl.rcv = 0; fl.cost = 0; const pl = plan(b); rp.h = rnd(pl.tot);
    /* 1. 작업: 사장 · 팀 · 외주가 납기 순으로 시간을 쓴다 */
    let own = pl.projCap * Math.min(1, LB.eff), team = pl.teamFree; const sk = b.sk || 0;
    const ownQ = (0.5 + 0.45 * sk) * (1 - 0.4 * strain), devQ = fl.team.length ? fl.team.reduce((a, d) => a + d.sk, 0) / fl.team.length : 0;
    for (const p of fl.pj.slice().sort((x, y) => (x.dl - x.mo) - (y.dl - y.mo))) { p.mo++; const need = p.h - p.dn; let w = 0, q = 0;
      if (p.who === 'out') { const o = MM.FL_OUT[p.oq]; w = Math.min(need, p.h / Math.max(1, p.dl) * (0.85 + R.u() * 0.3)); q = o.q; fl.cost += rnd(p.price * o.c * w / p.h); }
      else if (p.who === 0) { w = Math.min(need, own); own -= w; q = ownQ * (MM.FL_STACK[p.st] && p.st === fl.stack ? 1 : 0.85); }
      else { if (p.tv == null) p.tv = +(R.n() * 0.08).toFixed(3); w = Math.min(need, team); team -= w;   /* 팀 · 자동 배정: 팀 시간을 먼저 쓰고 모자라면 내가 메운다. 팀 품질은 프로젝트마다 들쭉날쭉하고 사람이 많을수록 관리가 어렵다 */ q = (devQ + p.tv - 0.02 * Math.max(0, fl.team.length - 4)) * pl.tq * (p.st === fl.stack ? 1 : 0.9); if (w < need && own > 0) { const x = Math.min(need - w, own); own -= x; q = (q * w + ownQ * x) / Math.max(1, w + x); w += x; } }
      if (p.mo > p.dl - 1 && p.dn + w < p.h) q -= 0.08;   /* 급하게 하면 품질이 떨어진다 */
      p.qs = (p.qs * p.dn + clamp(q, 0.05, 1) * w) / Math.max(1, p.dn + w); p.dn += w;
      if (p.cs && R.chance(0.14) && p.dn < p.h * 0.9) { const add = rnd(p.h * (0.15 + R.u() * 0.15)); p.h += add; if (fl.sc) { const ex = rnd(p.price * add / (p.h - add) / 1e4) * 1e4; if (p.bad || R.chance(0.3)) { p.sat = (p.sat || 0) - 0.15; ev('bad', `${p.cl}: 수정 요청 ${add}시간 — 추가 비용 ${man(ex)}원을 청구하자 고객이 불쾌해합니다`); } else ev('', `${p.cl}: 수정 요청 ${add}시간 — 추가 비용 ${man(ex)}원으로 합의했습니다`); p.price += ex; } else { p.sat = (p.sat || 0) + 0.05; ev('', `${p.cl}: 수정 요청 ${add}시간을 무상으로 받아 줬습니다 — 고객은 만족하지만 작업량이 늘었습니다`); } }
      if (p.dn >= p.h - 0.5) deliver(G, b, p, R, ev, rp);
      else if (p.mo > p.dl) { rp.late++; fl.rep = clamp(fl.rep - 0.015, 0.01, 1); if (p.mo === p.dl + 1) ev('bad', `${p.cl} 「${p.ko}」 납기를 넘겼습니다 — ${Math.round(p.dn / p.h * 100)}% 진행. 늦을수록 잔금이 깎입니다`, 1);
        if (p.mo > p.dl + 2) { fl.pj = fl.pj.filter(x => x !== p); fl.rep = clamp(fl.rep - 0.08, 0.01, 1); rp.bad++; ev('bad', `${p.cl}이(가) 계약을 해지했습니다 — 잔금을 받지 못하고 평판이 크게 깎였습니다`, 1); } } }
    /* 2. 유지보수 고객: 시간을 못 쓰면 떠난다 */
    const mtShort = Math.max(0, pl.mt - Math.max(0, pl.cap - pl.mgmt - pl.out - pl.prod - pl.sales)) > 0 || strain > 0.3;
    for (const k of fl.mtc.slice()) { k.m++; fl.due.push({ amt: k.fee, m: 0, cl: k.cl, r: 0 }); if (R.chance(0.025 + (mtShort ? 0.08 : 0))) { fl.mtc = fl.mtc.filter(x => x !== k); ev(mtShort ? 'bad' : '', `${k.cl} 유지보수 계약이 끝났습니다${mtShort ? ' — 요청 처리가 늦어서' : ''}`); } }
    /* 3. 자체 제품 (SaaS) */
    const pr = fl.prod; if (pr) { if (!pr.live) { pr.h += fl.pw * Math.min(1, LB.eff); if (pr.h >= MM.FL_SAAS.build) { pr.live = 1; pr.lv = 1; ev('ok', `자체 제품 「${pr.nm}」 출시 — 이제 구독 고객이 쌓이면 일하지 않아도 매달 돈이 들어옵니다`, 1); } }
      else { pr.xh = (pr.xh || 0) + fl.pw; if (pr.xh >= 200) { pr.xh -= 200; pr.lv++; ev('ok', `「${pr.nm}」 업데이트 ${pr.lv}판 — 이탈이 줄고 입소문이 늘어납니다`); }
        const pxK = [1.4, 1, 0.55][pr.px], gain = (1.5 + 10 * fl.rep + 5 * (b.mkt || 0) + 0.02 * pr.users) * pxK * (0.7 + 0.15 * pr.lv) * (1 + 0.05 * M.macro.y) * Math.max(0, 1 - pr.users / 1500)   /* 시장 크기: 고객이 늘수록 새 고객 찾기가 어렵다 */, chn = clamp(0.06 - 0.008 * pr.lv + (fl.pw ? 0 : 0.02) + (strain > 0.3 ? 0.02 : 0), 0.01, 0.12);
        const lost = rnd(pr.users * chn), add = rnd(gain * (0.7 + R.u() * 0.6)); pr.users = Math.max(0, pr.users + add - lost); const mrr = rnd(pr.users * MM.FL_SAAS.px[pr.px] * c); fl.due.push({ amt: mrr, m: 0, cl: pr.nm, r: 0 }); pr.mrr = mrr; } }
    /* 4. 받을 돈: 지급일이 되면 들어온다 (나쁜 고객은 떼먹을 수 있다) */
    for (const d of fl.due.slice()) { if (d.m-- > 0) continue; fl.due = fl.due.filter(x => x !== d); if (d.r && R.chance(0.35)) { rp.bad++; ev('bad', `${d.cl}이(가) ${man(d.amt)}원을 끝내 주지 않았습니다 — 떼였습니다`, 1); continue; } fl.rcv += d.amt; } rp.rcv = fl.rcv;
    /* 5. 팀 */
    for (const d of fl.team.slice()) { d.m++; d.sk = +clamp(d.sk + 0.004 * (0.9 - d.sk), 0.2, 0.92).toFixed(3); if (d.sk > 0.7 && R.chance(0.015)) { fl.team = fl.team.filter(x => x !== d); const k = fl.mtc.length && R.chance(0.5) ? fl.mtc.pop() : null; ev('bad', `개발자 ${d.nm}이(가) 독립했습니다${k ? ` — 유지보수 고객 ${k.cl}을(를) 데려갔습니다` : ''}`, 1); for (const p of fl.pj) if (p.who === d.id) p.who = 0; } }
    if (!fl.team.length) for (const p of fl.pj) if (p.who === 'team') p.who = 0;
    /* 6. 의뢰 시장: 평판 · 포트폴리오 · 마케팅 · 경기 */
    fl.off = fl.off.filter(p => p.ex > M.day); const lam = (0.8 + 3.2 * fl.rep + 0.6 * (b.mkt || 0) + 0.15 * Math.min(10, fl.done)) * clamp(1 + 0.08 * M.macro.y, 0.5, 1.4);
    for (let k = 0; k < 6; k++) if (R.chance(clamp(lam - k, 0, 1))) { const p = mkProj(G, b, R); if (fl.aq && fits(b, p)) { const r = quote(G, b, p, 1, R); if (r.won) rp.won++; } else fl.off.push(p); }
    for (const [cl, v] of Object.entries(fl.cli || {})) if (v >= 0.6 && R.chance(0.04 * v)) { const p = mkProj(G, b, R, { cl, rep: 1 }); fl.off.push(p); ev('ok', `${cl}이(가) 다시 일을 맡기고 싶어 합니다 — 단골 재계약 의뢰`); }
    if (fl.off.length > 8) fl.off.splice(0, fl.off.length - 8);
    if (Math.floor(M.day / 21) % 3 === 0) fl.cand = [0, 1, 2].map(() => mkDev(G, b, R));
    /* 7. 과로 · 탈진 */
    fl.ov = strain > 0.2 ? (fl.ov || 0) + 1 : 0; if (fl.ov >= 3 && R.chance(0.3)) { fl.ov = 0; fl.bos = (fl.bos || 0) + 1; for (const p of fl.pj) if (p.who === 0) p.mo++; fl.rep = clamp(fl.rep - 0.05, 0.01, 1); ev('bad', '몸이 버티지 못했습니다 — 한 달 동안 직접 맡은 작업이 멈춰 모든 납기가 한 달씩 밀립니다', 1); }
    else if (fl.ov === 2) ev('bad', `업무량 ${Math.round(LB.r * 100)}% — 이대로면 탈진합니다. 작업 시간을 줄이거나, 외주 · 개발자에게 맡기세요`, 1);
    fl.rep = clamp(fl.rep - 0.002 - 0.01 * Math.max(0, fl.rep - 0.75), 0.05, 1);   /* 평판은 납품으로 쌓이고 쉬면 천천히 식는다 */ b.mat = b.own = 1 + fl.team.length; fl.rp = rp; fl.log = fl.log.concat(rp.ev.map(e => ({ d: M.day, t: e.t, m: e.m }))).slice(-40); }
  function deliver(G, b, p, R, ev, rp) { const fl = b.fl, T = MM.FL_TIER[p.tier], late = Math.max(0, p.mo - p.dl), cut = Math.min(0.6, 0.15 * late), q = p.qs + (p.sat || 0), rest = rnd(p.price * 0.7 * (1 - cut));
    fl.pj = fl.pj.filter(x => x !== p); fl.done++; rp.deliv++; fl.due.push({ amt: rest, m: T.pay, cl: p.cl, r: p.bad });
    const need = [0.45, 0.5, 0.6, 0.7][p.tier], cs = clamp(0.5 + (q - need) * 1.5 - (late ? 0.15 * late : 0), 0, 1); fl.cli = fl.cli || {}; const prev = fl.cli[p.cl]; fl.cli[p.cl] = +(prev == null ? cs : prev * 0.5 + cs * 0.5).toFixed(2); if (Object.keys(fl.cli).length > 40) delete fl.cli[Object.keys(fl.cli)[0]];
    /* 평판: 큰 계약일수록 요구 품질이 높다. 새 고객이 만족해야 많이 오르고(단골 재계약은 조금), 높을수록 더 쌓기 어렵다 */
    fl.rep = clamp(fl.rep + (cs >= 0.5 ? (cs - 0.5) * 0.1 * (prev == null ? 1 : 0.35) * (1 + 0.5 * p.tier) * Math.pow(1 - fl.rep, 2) : (cs - 0.5) * 0.1) - (late ? 0.02 : 0), 0.01, 1);
    ev(q < 0.45 ? 'bad' : 'ok', `${p.cl} 「${p.ko}」 납품 — 품질 ${Math.round(p.qs * 100)}${late ? ` · ${late}개월 지연으로 잔금 ${Math.round(cut * 100)}% 감액` : ''}. 잔금 ${man(rest)}원은 ${T.pay ? T.pay + '달 뒤' : '다음 결산에'} 들어옵니다`);
    if (cs < 0.35) ev('bad', `${p.cl}: ${q < need ? `${MM.FL_TIER[p.tier].ko} 계약 기준(품질 ${Math.round(need * 100)})에 못 미쳐 ` : ''}불만이 큽니다 — 평판이 깎였습니다`);
    if (fl.mt && cs >= 0.5 && R.chance(0.35 + 0.4 * cs)) { const fee = rnd(p.price * 0.04 / 1e4) * 1e4; fl.mtc.push({ id: ++fl.seq, cl: p.cl, fee, h: rnd(3 + p.h * 0.02), m: 0 }); ev('ok', `${p.cl}이(가) 월 ${man(fee)}원 유지보수 계약을 맺었습니다 — 매달 들어오는 돈`); }
    if (cs >= 0.65 && R.chance(0.45)) { fl.off.push(mkProj(G, b, R, { ref: p.cl, tier: Math.min(3, p.tier + (R.chance(0.3) ? 1 : 0)) })); ev('ok', `${p.cl}이(가) 다른 회사를 소개했습니다 — 새 의뢰 1건`); } }

  /* 자동 견적은 일정에 들어갈 때만: 남은 작업 + 새 의뢰가 앞으로 석 달 동안 쓸 수 있는 시간의 80% 안이어야 */
  function fits(b, p) { const pl = plan(b), free = (pl.projCap + pl.teamFree) * 3 * 0.8, left = b.fl.pj.filter(x => x.who !== 'out').reduce((a, x) => a + x.h - x.dn, 0); return left + p.h <= free && p.st === b.fl.stack; }
  MM.flFits = (b, p) => fits(b, p);
  /* 견적: 가격이 예산 안이고 평판 · 포트폴리오가 받쳐 주면 따낸다 (같은 의뢰는 결과가 정해져 있다 — 다시 넣어도 바뀌지 않는다) */
  function quote(G, b, p, qi, R) { const fl = b.fl, price = rnd(p.h * rate(G, b) * MM.FL_QUOTE[qi].m / 1e4) * 1e4, P = MM.FL_PLACE[fl.place], T = MM.FL_TIER[p.tier];
    const pw = clamp(0.25 + 0.55 * fl.rep + 0.04 * Math.min(8, fl.done) + (p.bud / price - 1) * 1.1 + P.trust * (p.tier >= 2 ? 1.5 : 1) + (p.st === fl.stack ? 0.08 : -0.12) + (p.ref ? 0.25 : 0) + (p.rep ? 0.3 : 0) - (p.tier > 0 && fl.rep < T.rep ? 0.3 : 0), 0.03, 0.95);
    const won = (R || RR(G, 'q', b.id, p.id)).u() < pw; fl.off = fl.off.filter(x => x !== p);
    if (won) { p.price = price; p.dn = 0; p.mo = 0; p.qs = 0.6; p.who = 'auto'; p.sat = 0; delete p.ex; fl.pj.push(p); fl.due.push({ amt: rnd(price * 0.3), m: 0, cl: p.cl, r: 0 }); }
    return { won, price, pw }; }

  /* ═════════ 점포 엔진 연결 ═════════ */
  (MM.SOLO_U = MM.SOLO_U || {}).freel = MM.flUnit; (MM.SOLO_L = MM.SOLO_L || {}).freel = MM.flLoad;
  const adv0 = MM.advance; MM.advance = function (G) { const res = adv0(G), S = G.P.sb; if (!S || !S.lab || S.lab.d !== G.M.day || S.flD === G.M.day) return res; S.flD = G.M.day; const out = [];
    for (const b of S.brands) if (isFl(b)) month(G, b, out);
    if (out.length) { res.out.push(...out); G.P.alerts = G.P.alerts.concat(out.map(e => ({ d: G.M.day, t: e.t, m: e.m }))).slice(-40); if (out.some(e => e.pause)) res.pause = true; } return res; };
  const found0 = MM.sbFound; MM.sbFound = function (G, k, name, reg, loan, o) { const r = found0(G, k, name, reg, loan, o); if (r.ok && k === 'freel') { const b = G.P.sb.brands[G.P.sb.brands.length - 1]; ensure(G, b); if (o && MM.FL_PLACE[o.place]) b.fl.place = o.place; if (o && MM.FL_STACK[o.stack]) b.fl.stack = o.stack; r.msg = `프리랜서 개발 「${b.name}」 시작 — ${MM.FL_PLACE[b.fl.place].ko} · ${MM.FL_STACK[b.fl.stack].ko}. 노트북 · 소프트웨어에 ${man(T_('freel').capex * cpiOf(G))}원을 썼고, 의뢰 3건이 들어와 있습니다`; } return r; };
  const T_ = k => MM.SB_TYPES.find(t => t.k === k);
  const open0 = MM.sbOpen; MM.sbOpen = function (G, id, n, reg) { const b = G.P.sb && G.P.sb.brands.find(x => x.id === +id); if (!isFl(b)) return open0(G, id, n, reg); ensure(G, b); let r = no('지원자가 없습니다.'), k = 0; for (let i = 0; i < (n | 0 || 1); i++) { if (!b.fl.cand.length) b.fl.cand = [mkDev(G, b, RR(G, 'c', b.id, G.M.day, i))]; r = MM.flHire(G, id, b.fl.cand[0].id); if (!r.ok) break; k++; } return k ? ok(`개발자 ${k}명을 고용했습니다`) : r; };
  const shut0 = MM.sbShut; MM.sbShut = function (G, id, n, reg) { const b = G.P.sb && G.P.sb.brands.find(x => x.id === +id); if (!isFl(b)) return shut0(G, id, n, reg); ensure(G, b); const d = b.fl.team[b.fl.team.length - 1]; return d ? MM.flFire(G, id, d.id) : no('직원이 없습니다.'); };
  const fr0 = MM.sbFranchise; MM.sbFranchise = function (G, id, plan) { const b = G.P.sb && G.P.sb.brands.find(x => x.id === +id); if (isFl(b)) return no('프리랜서 개발에는 가맹사업이 없습니다 — 팀 · 자체 제품 · 법인으로 키웁니다.'); return fr0(G, id, plan); };
  const aud0 = MM.sbAudit; MM.sbAudit = function (G) { const e = aud0(G); for (const b of (G.P.sb ? G.P.sb.brands : [])) { const fl = b.fl; if (!fl) continue;
      if (b.own !== 1 + fl.team.length) e.push(`프리랜서 「${b.name}」: 인원 ${b.own} ≠ 1 + 직원 ${fl.team.length}`);
      for (const p of fl.pj) if (!isFinite(p.price) || p.price <= 0 || !isFinite(p.dn) || p.dn < 0 || p.dn > p.h + 1) e.push(`프리랜서 「${b.name}」: 계약 ${p.cl} 값 이상`);
      for (const d of fl.due) if (!isFinite(d.amt) || d.amt < 0) e.push(`프리랜서 「${b.name}」: 받을 돈 값 이상`);
      if (!isFinite(fl.rcv) || !isFinite(fl.cost) || fl.cost < 0) e.push(`프리랜서 「${b.name}」: 정산 값 이상`); } return e; };

  /* ═════════ 플레이어 행동 ═════════ */
  const getB = (G, id) => { const b = G.P.sb && G.P.sb.brands.find(x => x.id === +id); if (!isFl(b)) return null; if (MM.sbCanRun && !MM.sbCanRun(G, b)) return null; ensure(G, b); return b; };
  MM.flQuote = function (G, id, pid, qi) { const b = getB(G, id); if (!b) return no('프리랜서 사업이 아닙니다.'); const p = b.fl.off.find(x => x.id === +pid); if (!p) return no('이미 지나간 의뢰입니다.'); qi = clamp(qi | 0, 0, 2);
    if (b.fl.pj.length >= 3 + b.fl.team.length * 2) return no('진행 중인 계약이 너무 많습니다 — 하나를 끝내거나 사람을 쓰세요.');
    const r = quote(G, b, p, qi); return r.won ? ok(`수주! ${p.cl} 「${p.ko}」 ${man(r.price)}원 · ${p.h}시간 · 납기 ${p.dl}개월 — 착수금 30%는 다음 결산에 들어옵니다`, { won: 1 }) : ok(`${p.cl}이(가) 다른 개발자를 골랐습니다 (가격 ${man(r.price)}원 · 수주 확률 ${Math.round(r.pw * 100)}%)`, { won: 0 }); };
  MM.flQuoteOdds = function (G, b, p, qi) { const fl = b.fl, price = rnd(p.h * rate(G, b) * MM.FL_QUOTE[qi].m / 1e4) * 1e4, P = MM.FL_PLACE[fl.place], T = MM.FL_TIER[p.tier];
    return { price, pw: clamp(0.25 + 0.55 * fl.rep + 0.04 * Math.min(8, fl.done) + (p.bud / price - 1) * 1.1 + P.trust * (p.tier >= 2 ? 1.5 : 1) + (p.st === fl.stack ? 0.08 : -0.12) + (p.ref ? 0.25 : 0) + (p.rep ? 0.3 : 0) - (p.tier > 0 && fl.rep < T.rep ? 0.3 : 0), 0.03, 0.95) }; };
  MM.flPass = function (G, id, pid) { const b = getB(G, id); if (!b) return no('프리랜서 사업이 아닙니다.'); b.fl.off = b.fl.off.filter(x => x.id !== +pid); return ok('의뢰를 넘겼습니다'); };
  MM.flAssign = function (G, id, pid, who, oq) { const b = getB(G, id); if (!b) return no('프리랜서 사업이 아닙니다.'); const p = b.fl.pj.find(x => x.id === +pid); if (!p) return no('계약을 찾을 수 없습니다.');
    if (who === 'out') { p.who = 'out'; p.oq = clamp(oq | 0, 0, 2); return ok(`${p.cl} 「${p.ko}」를 ${MM.FL_OUT[p.oq].ko}에 맡겼습니다 — 계약금의 ${Math.round(MM.FL_OUT[p.oq].c * 100)}%를 진행분만큼 냅니다`); }
    if (who === 'team') { if (!b.fl.team.length) return no('개발자가 없습니다.'); p.who = 'team'; return ok(`${p.cl} 작업을 팀에 맡겼습니다`); }
    if (who === 'auto') { p.who = 'auto'; return ok(`${p.cl} 작업을 자동 배정합니다 (팀 먼저, 모자라면 나)`); }
    p.who = 0; return ok(`${p.cl} 작업을 직접 합니다`); };
  MM.flSet = function (G, id, o) { const b = getB(G, id); if (!b) return no('프리랜서 사업이 아닙니다.'); const fl = b.fl;
    if (o.place != null) { if (!MM.FL_PLACE[o.place]) return no('알 수 없는 업무 환경'); fl.place = o.place; }
    if (o.stack != null) { if (!MM.FL_STACK[o.stack]) return no('알 수 없는 기술'); if (o.stack !== fl.stack) { fl.stack = o.stack; b.sk = Math.max(0, (b.sk || 0) * 0.75); } }
    for (const k of ['wh', 'aq', 'sc', 'mt']) if (o[k] != null) fl[k] = clamp(+o[k] | 0, 0, k === 'wh' ? 3 : 1);
    if (o.pw != null) fl.pw = [0, 20, 40, 60][clamp(+o.pw | 0, 0, 3)];
    if (o.px != null && fl.prod) fl.prod.px = clamp(+o.px | 0, 0, 2);
    return ok(o.stack != null ? '주력 기술을 바꿨습니다 — 새 기술이라 숙련이 4분의 1 줄었습니다' : '설정을 바꿨습니다'); };
  MM.flProduct = function (G, id, name) { const b = getB(G, id); if (!b) return no('프리랜서 사업이 아닙니다.'); if (b.fl.prod) return no('이미 자체 제품이 있습니다.'); name = String(name || '').trim().slice(0, 14) || b.name + ' 클라우드';
    b.fl.prod = { nm: name, h: 0, live: 0, lv: 0, users: 0, px: 1, mrr: 0 }; if (!b.fl.pw) b.fl.pw = 20; return ok(`자체 제품 「${name}」 개발을 시작합니다 — ${MM.FL_SAAS.build}시간을 쌓으면 출시합니다 (지금 월 ${b.fl.pw}시간)`); };
  MM.flHire = function (G, id, cid) { const b = getB(G, id); if (!b) return no('프리랜서 사업이 아닙니다.'); const d = b.fl.cand.find(x => x.id === +cid); if (!d) return no('지원자를 찾을 수 없습니다.'); if (b.fl.team.length >= 39) return no('직원은 39명까지입니다.');
    b.fl.cand = b.fl.cand.filter(x => x !== d); b.fl.team.push(d); b.mat = b.own = 1 + b.fl.team.length; return ok(`개발자 ${d.nm}(${MM.FL_STACK[d.st].ko} · 실력 ${Math.round(d.sk * 100)}) 고용 — 월급 ${man(d.pay * cpiOf(G))}원. 일감이 없어도 월급은 나갑니다`); };
  MM.flFire = function (G, id, did) { const b = getB(G, id); if (!b) return no('프리랜서 사업이 아닙니다.'); const d = b.fl.team.find(x => x.id === +did); if (!d) return no('직원을 찾을 수 없습니다.');
    b.fl.team = b.fl.team.filter(x => x !== d); if (!b.fl.team.length) for (const p of b.fl.pj) if (p.who === 'team') p.who = 0; b.mat = b.own = 1 + b.fl.team.length; return ok(`${d.nm}을(를) 내보냈습니다`); };
  MM.flStage = function (b) { const fl = b.fl; if (!fl) return { i: 0 }; if (b.corp) return { i: 6, ko: '기술 법인' }; if (fl.prod && fl.prod.live && fl.prod.mrr > 0) return { i: 5, ko: 'SaaS · 자체 제품' }; if (fl.team.length >= 4) return { i: 4, ko: '개발 스튜디오' }; if (fl.team.length) return { i: 3, ko: '개발팀' }; if (fl.pj.some(p => p.who === 'out')) return { i: 2, ko: '외주 활용' }; if (fl.rep >= 0.45) return { i: 1, ko: '전문 개발자' }; return { i: 0, ko: '프리랜서' }; };
  MM.FL_STAGES = ['프리랜서', '전문 개발자', '외주 활용', '개발팀', '개발 스튜디오', 'SaaS · 자체 제품', '기술 법인'];
})(typeof window !== 'undefined' ? window : globalThis);
