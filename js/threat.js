/* MARKET MASTERS — THREAT & INCIDENT ENGINE (개인 위험 · 사건) · 설계 문서: docs/threat-design.md · 인터페이스: docs/TAX_RISK_API.md
   원칙
   - 부자라는 이유만으로 자산을 빼앗지 않는다. 사건마다 원인(실제 게임 상태에서 계산한 노출도), 발생 가능성, 사전 징후(경고 기간), 대응 방법이 있다.
     순서: 징후(sign) → 기한에 막으면 무산(averted) / 못 막으면 발생(open) → 대응 선택 → 해결(done). 경고 없이 일어나는 사건은 없다.
   - 난수는 시장과 분리한다: 시드 · 'risk' · 달 · 종류로 따로 만든 난수만 쓴다(시장 난수 흐름 MM.rngState를 쓰지도 바꾸지도 않는다).
   - 예방 · 대응 비용과 피해는 실제 장부에 적는다: 개인은 MM.flow(투자 계좌), 회사는 회사 현금 · 이익잉여금.
   - 경호 인력 · 경호 시설은 여기서 만들지 않는다. INNER CIRCLE이 MM.riskGuard로 보호 수준만 알려 준다. 여기 있는 예방 수단은 외부 계약(보안 · 보험 · 감사 …)이다.
   - 사건 기록은 문장 없는 데이터(P.prev, js/ptax.js의 MM.prEvent)로 남긴다. 사람(who)에는 공통 인물 ID 자리(pid)를 둔다. 외부 AI API는 쓰지 않는다.
   - P.risk가 없으면 아무 일도 하지 않는다(기존 저장은 그대로). */
(function (root) {
  'use strict';
  const MM = root.MM, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), rnd = Math.round, lg = (v, lo, span) => clamp(Math.log10(Math.max(v, 1) / lo) / span, 0, 1);
  const ok = (msg, x) => Object.assign({ ok: true, msg }, x || {}), no = msg => ({ ok: false, msg });
  const big = v => { const a = Math.abs(v), s = v < 0 ? '-' : ''; return a >= 1e12 ? s + (a / 1e12).toFixed(2) + '조' : a >= 1e8 ? s + (a / 1e8).toFixed(a >= 1e10 ? 0 : 1) + '억' : s + rnd(a / 1e4).toLocaleString('ko-KR') + '만'; };
  const h32 = (...xs) => { let h = 2166136261; for (const x of xs) { const s = String(x); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h = Math.imul(h ^ 0x9e3779b9, 2246822519); } return h >>> 0; };
  const rng = (G, ...salt) => MM.rng(h32(G.M.seed, 'risk', ...salt));

  MM.RISK = { on: true, MON: 21, OPEN: 42, COOL: 126, minNW: 5e8, k: { casual: 0.6, tycoon: 0.7, normal: 1, genius: 1, wall: 1, hard: 1.2, realism: 1.3, sandbox: 1 } };
  const K = MM.RISK;
  /* 사건 종류. base 노출도 1 · 예방 0일 때 한 달 발생 확률 · lead 징후에서 발생까지(거래일) · ins 보험이 되는 피해 · resp 대응 [키, 이름, 설명] */
  MM.RISK_TYPES = {
    theft: { ko: '고가 소장품 도난', base: 0.075, lead: [21, 63], ins: 1, sign: '집 주변을 살피는 사람이 있고, 소장품 목록이 밖에 알려졌다는 말이 들립니다', resp: [['report', '경찰 신고', '돈이 들지 않는다. 되찾을 가능성은 낮다'], ['investigate', '전문 조사 의뢰', '피해액의 5%를 낸다. 되찾을 가능성이 높아진다']] },
    scam: { ko: '사기성 투자 제안', base: 0.1, lead: [21, 42], sign: '확인되지 않은 곳에서 높은 수익을 약속하는 투자 제안이 들어왔습니다', resp: [['sue', '소송', '피해액의 5%를 낸다. 일부를 돌려받을 수 있다'], ['report', '신고', '돈이 들지 않는다. 돌려받을 가능성은 낮다']] },
    privacy: { ko: '개인정보 유출', base: 0.06, lead: [21, 42], sign: '내 이름으로 된 가입 · 조회 시도가 늘었습니다', resp: [['monitor', '명의 보호 서비스', '비용을 내고 유출의 뒤탈(사칭 · 사기 제안)을 석 달로 줄인다']] },
    secret: { ko: '기업 기밀 유출', base: 0.045, lead: [21, 63], co: 1, sign: '퇴사한 직원이 경쟁사로 갔고, 내부 자료 접근 기록이 평소와 다릅니다', resp: [['forensic', '조사 · 손해배상 청구', '회사가 비용을 낸다. 피해의 일부를 배상받을 수 있다']] },
    trespass: { ko: '저택 무단 접근', base: 0.075, lead: [21, 42], ins: 1, sign: '담장 근처에서 낯선 차량과 드론이 여러 번 보였습니다', resp: [['report', '신고 · 접근 금지 신청', '돈이 들지 않는다']] },
    imperson: { ko: '사칭', base: 0.045, lead: [21, 42], sign: '내 이름과 사진을 쓰는 계정이 투자자를 모으고 있다는 제보가 들어왔습니다', resp: [['notice', '공개 해명 · 신고', '적은 비용으로 배상 요구를 30%로 줄인다'], ['legal', '법적 대응', '비용을 더 내고 배상 요구를 없앤다. 평판이 오른다']] },
    insider: { ko: '내부자 비리', base: 0.045, lead: [21, 63], sign: '비서실 지출 가운데 증빙이 맞지 않는 건이 보입니다', resp: [['audit', '외부 감사', '피해액의 10%를 낸다. 많이 되찾는다'], ['report', '신고', '돈이 들지 않는다. 일부만 되찾는다']] },
    dispute: { ko: '재산 분쟁', base: 0.06, lead: [42, 63], sign: '상대방 대리인이 내용증명을 보냈습니다', resp: [['settle', '합의', '요구액의 절반을 지금 내고 끝낸다'], ['litigate', '소송', '요구액의 15%를 비용으로 낸다. 이기면 내지 않고, 지면 요구액의 110%를 낸다']] },
    accident: { ko: '시설 사고', base: 0.06, lead: [21, 42], ins: 1, sign: '시설 점검에서 낡은 설비와 미뤄 둔 보수가 지적됐습니다', resp: [['repair', '전면 보수', '시설 보수비를 내고 상태를 100으로 되돌린다']] },
    repute: { ko: '평판 위기', base: 0.045, lead: [21, 42], sign: '나에 대한 부정적인 글이 퍼지고 기자의 문의가 들어왔습니다', resp: [['pr', '위기 대응 홍보', '비용을 내고 평판을 많이 되돌린다'], ['apologize', '직접 해명', '돈이 들지 않는다. 평판을 조금 되돌린다']] }
  };
  const TY = MM.RISK_TYPES;
  /* 예방 수단(외부 계약) 0~3단계. cost 월 비용(규모 배수 적용 전) · fx 단계마다 줄이는 사건별 예방 효과. ins는 보험: rate 보험 대상 자산 대비 연 보험료율 · cover 보상 비율 */
  MM.RISK_PROT = {
    sec: { ko: '시설 보안', cost: [0, 2.5e4, 6e4, 18e4], fx: { theft: 0.12, trespass: 0.2, accident: 0.06 }, d: '주거지 경보 · 순찰 계약' },
    ins: { ko: '종합 재산보험', rate: [0, 0.0004, 0.0008, 0.0012], cover: [0, 0.5, 0.75, 0.9], fx: {}, d: '도난 · 시설 사고 · 침입 피해를 보상' },
    acc: { ko: '접근 권한 관리', cost: [0, 2e4, 5e4, 12e4], fx: { privacy: 0.15, secret: 0.15, imperson: 0.1, insider: 0.08, trespass: 0.05 }, d: '계정 · 문서 · 출입 권한을 나누고 기록' },
    vault: { ko: '자산 보관', cost: [0, 2e4, 5e4, 15e4], fx: { theft: 0.2 }, d: '외부 금고 · 보세 창고' },
    audit: { ko: '내부 감사', cost: [0, 2.5e4, 7e4, 20e4], fx: { insider: 0.2, secret: 0.1, dispute: 0.08 }, d: '지출 · 계약을 정기 점검' },
    vet: { ko: '직원 검증', cost: [0, 1.2e4, 3e4, 9e4], fx: { insider: 0.15, secret: 0.08, scam: 0.1 }, d: '채용 · 거래 상대 배경 확인. 2단계부터 투자 제안을 대신 검증' },
    er: { ko: '비상 대응', cost: [0, 2e4, 5e4, 14e4], fx: {}, d: '사고가 났을 때 피해를 줄이고 회수를 돕는 대기 계약' }
  };
  const PR = MM.RISK_PROT;
  /* INNER CIRCLE이 알려 주는 보호 수준(0~1)이 줄이는 사건 */
  const EXT = { person: { imperson: 0.3, trespass: 0.3 }, asset: { theft: 0.6 }, fac: { trespass: 0.5, accident: 0.4, theft: 0.2 }, cyber: { privacy: 0.6, secret: 0.5, imperson: 0.3 }, staff: { insider: 0.6, secret: 0.2 }, legal: { dispute: 0.4, scam: 0.4, repute: 0.3 } };

  /* 8.6.32 확장 자리(js/threat2.js가 쓴다): 실제 상태 읽기 · 노출도 · 징후 · 발생 · 종료 · 하루 · 달 · 조회에 끼어드는 함수 */
  K.where = ' → 메뉴 TAX & SECURITY › 위험 · 보안';
  K.hooks = { facts: [], expo: [], sign: [], hit: [], close: [], day: [], month: [], view: [], block: [] }; const hk = (k, ...a) => { for (const f of K.hooks[k]) f(...a); };
  const st = G => (G && G.P && G.P.risk) || null, on = G => { const R = st(G); return !!(R && R.on); };
  MM.riskState = st; MM.riskOn = on;
  const led = (R, d, kind, k, amt) => { R.led.push({ d, kind, k, amt: rnd(amt) }); if (R.led.length > 120) R.led.shift(); R.tot[kind] = (R.tot[kind] || 0) + rnd(amt); };
  const NW = G => MM.wealth(G.P, G.M).total, cash = G => Math.max(0, rnd(MM.availCash(G.P, G.M)));
  const scale = G => clamp(Math.sqrt(Math.max(NW(G), 1) / 10e8), 0.5, 200) * ((G.P.lx && G.P.lx.cpi) || 1);
  const pay = (G, R, kind, k, amt) => { amt = Math.min(rnd(amt), cash(G)); if (amt > 0) { MM.flow(G.P, G.M, -amt); led(R, G.M.day, kind, k, amt); } return amt; };
  const cosMine = P => ((P.biz && P.biz.cos) || []).filter(c => c.owner === 'me' && !c.dead), ttm = (c, k) => c.fin.slice(-12).reduce((s, f) => s + (f[k] || 0), 0);
  const SKU = sku => (MM.lxItem ? MM.lxItem(sku) : null);

  /* ═════════ 실제 게임 상태에서 읽는 값 ═════════ */
  function facts(G) { const { M, P } = G, R = st(G), L = P.lx, w = MM.wealth(P, M), cs = cosMine(P), O = P.office, F = L && L.fac, d = M.day;
    const shown = new Set(); if (F && MM.facShow) for (const f of F.slots) if (f.st === 'ok') for (const s of MM.facShow(G, f)) shown.add(s.it.id);
    const items = L ? L.items.map(it => ({ it, x: SKU(it.sku), v: MM.lxItemVal ? MM.lxItemVal(G, it) : it.price })).filter(o => o.x && o.v >= 3000e4) : [], open = items.filter(o => !shown.has(o.it.id));
    const homes = L ? L.props.filter(p => (MM.FAC_SLOTS && MM.FAC_SLOTS[p.k]) || 0) : [], facs = F ? F.slots.filter(f => f.st === 'ok') : [], staff = O ? O.staff.filter(s => !s.leave) : [];
    const listed = cs.filter(c => c.listed).length, pub = clamp(0.25 * listed + (P.fund ? 0.15 : 0) + 0.1 * Math.min(3, cs.length) / 3 + 0.08 * ((L && L.lvl) || 0) + 0.25 * lg(w.total, K.minNW, 3.5), 0, 1);
    const buys = L ? L.hist.filter(h => h.k === 'buy' && d - h.d < 252).length : 0, rev = cs.reduce((s, c) => s + Math.max(0, ttm(c, 'rev')), 0), re = (P.re && P.re.props) || [];
    const sold = ((P.biz && P.biz.closed) || []).filter(x => x.owner === 'me' && d - x.d < 756 && /매각/.test(x.how)).length, late = !!(P.tax && P.tax.late), fz = P.sb ? P.sb.brands.filter(b => b.fr > 0).length : 0;
    const f0 = { w, nw: w.total, cash: cash(G), items, open, openV: open.reduce((s, o) => s + o.v, 0), homes, facs, staff, cs, listed, pub, buys, rev, re, sold, late, fz, leak: R && R.leak > d, rep: R ? R.rep : 60, unres: R ? R.inc.filter(i => i.st === 'open').length : 0, legal: staff.some(s => s.role === 'legal'), butler: staff.some(s => s.role === 'butler'), lowSat: staff.length ? staff.filter(s => (s.sat || 70) < 50).length / staff.length : 0, cpi: (L && L.cpi) || 1 }; hk('facts', G, f0); return f0; }
  /* 사건별 노출도(0~1)와 원인. 순자산이 minNW(5억) 아래면 모든 노출도가 0이다 */
  function exposure(G, f) { const pub = f.pub, why = (x, ...ws) => ({ x: f.nw < K.minNW ? 0 : clamp(x, 0, 1), why: ws.filter(w => w[1]) });
    const ex = {
      theft: why(f.open.length ? lg(f.openV, 1e8, 3) * (0.5 + 0.5 * pub) : 0, ['보관 시설 밖의 고가 소장품', f.open.length + '점 · ' + big(f.openV) + '원'], ['사회적 노출', rnd(pub * 100)]),
      scam: why(lg(f.cash, 5e8, 3) * (0.6 + 0.4 * pub) * (f.leak ? 1.3 : 1) * (f.rep < 50 ? 1.2 : 1), ['쉬고 있는 현금', big(f.cash) + '원'], ['개인정보 유출 상태', f.leak ? '유출됨' : ''], ['사회적 노출', rnd(pub * 100)]),
      privacy: why(0.3 * pub + 0.3 * Math.min(1, f.buys / 20) + 0.2 * Math.min(1, f.staff.length / 6) + 0.2 * lg(f.nw, K.minNW, 3.5), ['최근 1년 구매', f.buys ? f.buys + '건' : ''], ['내 정보를 다루는 직원', f.staff.length ? f.staff.length + '명' : ''], ['사회적 노출', rnd(pub * 100)]),
      secret: why(f.cs.length ? lg(f.rev, 1e10, 3) * (0.6 + 0.4 * Math.min(1, f.cs.length / 5)) : 0, ['경영하는 회사', f.cs.length ? f.cs.length + '곳' : ''], ['연 매출 합계', f.rev ? big(f.rev) + '원' : '']),
      trespass: why(f.homes.length ? (0.2 * f.homes.length + 0.025 * f.facs.length) * (0.4 + 0.6 * pub) : 0, ['시설을 지을 수 있는 큰 집', f.homes.length ? f.homes.length + '채' : ''], ['저택 시설', f.facs.length ? f.facs.length + '곳' : ''], ['사회적 노출', rnd(pub * 100)]),
      imperson: why(pub * (f.leak ? 1 : 0.5) * (f.rep < 50 ? 1.2 : 1), ['사회적 노출', rnd(pub * 100)], ['개인정보 유출 상태', f.leak ? '유출됨' : '']),
      insider: why(f.staff.length ? clamp(f.staff.length / 8, 0, 1) * (0.5 + 0.5 * f.lowSat) : 0, ['비서실 직원', f.staff.length ? f.staff.length + '명' : ''], ['만족도가 낮은 직원 비율', f.lowSat ? rnd(f.lowSat * 100) + '%' : '']),
      dispute: why(0.12 * f.re.length + 0.15 * f.sold + (f.late ? 0.3 : 0) + 0.1 * f.fz, ['투자 부동산', f.re.length ? f.re.length + '채' : ''], ['최근 3년 회사 매각', f.sold ? f.sold + '건' : ''], ['밀린 세금', f.late ? '있음' : ''], ['가맹 사업 브랜드', f.fz ? f.fz + '개' : '']),
      accident: why(f.facs.reduce((s, x) => s + 0.05 + 0.5 * (100 - x.cond) / 100, 0) + f.re.filter(p => p.age > 20).length * 0.05, ['저택 시설', f.facs.length ? f.facs.length + '곳 · 평균 상태 ' + rnd(f.facs.reduce((s, x) => s + x.cond, 0) / f.facs.length) : ''], ['20년 넘은 투자 부동산', f.re.filter(p => p.age > 20).length ? f.re.filter(p => p.age > 20).length + '채' : '']),
      repute: why(pub * clamp(0.25 + 0.25 * f.unres + (f.late ? 0.5 : 0) + (f.rep < 40 ? 0.2 : 0), 0, 1), ['사회적 노출', rnd(pub * 100)], ['해결하지 않은 사건', f.unres ? f.unres + '건' : ''], ['밀린 세금', f.late ? '있음' : ''])
    }; hk('expo', G, f, ex, why); return ex; }
  /* 사건별 예방 효과(0~0.92): 외부 계약 + 보안 점검 + INNER CIRCLE 보호 수준 + 이미 있는 것(법률고문 · 집사). 여러 수단은 곱으로 합친다 */
  function prevention(G, f) { const R = st(G), out = {}; for (const k in TY) { let miss = 1; for (const p in PR) { const e = PR[p].fx[k]; if (e && R.prot[p]) miss *= 1 - e * R.prot[p]; } if (R.chk > G.M.day) miss *= 0.9;
      for (const src in R.ext) for (const a in EXT) { const e = EXT[a][k], v = R.ext[src][a]; if (e && v > 0) miss *= 1 - e * clamp(v, 0, 1); }
      if (f.legal && (k === 'dispute' || k === 'scam')) miss *= 0.85; if (f.butler && k === 'accident') miss *= 0.85; out[k] = clamp(1 - miss, 0, 0.92); } return out; }
  const diffK = G => { const v = K.k[(G.P.cfg && G.P.cfg.diff) || 'normal']; return v != null ? v : 1; };
  function hazards(G) { const f = facts(G), ex = exposure(G, f), pv = prevention(G, f), k0 = diffK(G), R = st(G), d = G.M.day, out = {}; for (const k in TY) { const cool = (R.cool[k] || 0) > d || R.inc.some(i => i.k === k && i.st !== 'done'); out[k] = { k, ko: TY[k].ko, x: ex[k].x, why: ex[k].why, pv: pv[k], p: clamp(TY[k].base * ex[k].x * (1 - pv[k]) * k0, 0, 0.5), busy: cool }; } return { f, hz: out }; }

  /* ═════════ 예방 수단 ═════════ */
  const insBase = f => f.items.reduce((s, o) => s + o.v, 0) + f.homes.reduce((s, p) => s + p.price, 0) * 0.1;   // 보험 대상: 고가 소장품 전부 + 큰 집 값의 10%(건물 · 시설 피해)
  const protCost = (G, k, lv, f) => (k === 'ins' ? rnd(insBase(f || facts(G)) * PR.ins.rate[lv] / 12 * ((st(G).insUp || 0) > G.M.day ? 1.25 : 1)) : rnd(PR[k].cost[lv] * scale(G)));
  MM.riskProt = function (G, k, lv) { const R = st(G); if (!R || !R.on) return no('위험 관리가 꺼져 있습니다.'); if (!PR[k]) return no('없는 예방 수단입니다.'); lv = clamp(Math.round(+lv || 0), 0, 3); const c = protCost(G, k, lv); if (lv > R.prot[k] && cash(G) < c) return no(`첫 달 비용 ${big(c)}원이 필요합니다.`);
    if (lv > R.prot[k]) pay(G, R, 'prot', k, c); R.prot[k] = lv; MM.prEvent(G, 'risk.prot', null, { k, lv, cost: c }); return ok(lv ? `${PR[k].ko} ${lv}단계 — 월 ${big(c)}원` : `${PR[k].ko} 계약을 끝냈습니다`); };
  /* 보안 점검(1회): 1년 동안 모든 사건의 예방 효과를 조금 올리고, 진행 중인 징후의 대응 기한을 알려 준다 */
  MM.riskCheck = function (G) { const R = st(G); if (!R || !R.on) return no('위험 관리가 꺼져 있습니다.'); const c = rnd(60e4 * scale(G)); if (cash(G) < c) return no(`보안 점검 비용 ${big(c)}원이 필요합니다.`); pay(G, R, 'prot', 'check', c); R.chk = G.M.day + 252; const h = hazards(G).hz, top = Object.values(h).sort((a, b) => b.p - a.p).slice(0, 3);
    return ok(`보안 점검을 마쳤습니다 — ${big(c)}원. 1년 동안 예방 효과가 오릅니다`, { top }); };
  /* INNER CIRCLE(경호 인력 · 경호 시설)이 보호 수준을 알린다. src 출처 이름, lv { person, asset, fac, cyber, staff, legal } 각 0~1. 다시 부르면 덮어쓴다. 비용은 부르는 쪽 장부에서 낸다 */
  MM.riskGuard = function (G, src, lv) { const R = st(G); if (!R) return false; if (!lv) { delete R.ext[src]; return true; } const o = {}; for (const a in EXT) if (lv[a] > 0) o[a] = clamp(+lv[a], 0, 1); R.ext[src] = o; return true; };

  /* ═════════ 사건 ═════════ */
  const find = (G, id) => { const R = st(G); return R ? R.inc.find(i => i.id === +id) : null; };
  const ev = (G, kind, I, data) => MM.prEvent(G, kind, I.who || null, Object.assign({ inc: I.id, k: I.k }, data || {}));
  function target(G, k, f, R0) { const pick = a => a[Math.floor(R0.u() * a.length)];
    if (k === 'theft') { const tot = f.openV; let u = R0.u() * tot; for (const o of f.open) { u -= o.v; if (u <= 0) return { item: o.it.id, name: o.x.brand + ' ' + o.x.name }; } const o = f.open[0]; return o ? { item: o.it.id, name: o.x.brand + ' ' + o.x.name } : null; }
    if (k === 'secret') { const c = f.cs.slice().sort((a, b) => ttm(b, 'rev') - ttm(a, 'rev'))[0]; return c ? { cid: c.id, name: c.name } : null; }
    if (k === 'insider') { const s = pick(f.staff.slice().sort((a, b) => (a.sat || 70) - (b.sat || 70)).slice(0, 3)); return s ? { staff: s.id, name: s.name, role: s.role } : null; }
    if (k === 'accident') { const x = f.facs.slice().sort((a, b) => a.cond - b.cond)[0]; if (x) return { fac: x.id, name: MM.FAC_TYPES[x.k].ko }; const p = f.re.filter(q => q.age > 20)[0]; return p ? { re: p.id, name: '투자 부동산' } : null; }
    if (k === 'trespass') { const p = f.homes[0]; return p ? { home: p.id, name: (MM.LX_HOMES.find(h => h.k === p.k) || {}).ko || '저택' } : null; }
    if (k === 'dispute') { const c = []; if (f.re.length) c.push({ re: pick(f.re).id, name: '투자 부동산 임차인 · 이웃', base: 're' }); if (f.sold) c.push({ name: '매각한 회사의 인수자', base: 'sale', amt: rnd((f.soldAmt || 20e8) * 0.03) }); if (f.late) c.push({ name: '세금 체납 관련 압류 예고', base: 'tax', amt: rnd((f.taxDue || 1e8) * 0.2) }); if (f.fz) c.push({ name: '가맹점주 단체', base: 'fz', amt: rnd(1.5e8 * f.cpi * f.fz) }); return c.length ? pick(c) : null; }
    return {}; }
  function sign(G, k, hz, f, m) { const R = st(G), T = TY[k], R0 = rng(G, 'sign', k, m), tg = target(G, k, f, R0); if (!tg) return null; const d = G.M.day, lead = T.lead[0] + Math.floor(R0.u() * (T.lead[1] - T.lead[0] + 1));
    const I = { id: ++R.seq, k, st: 'sign', d0: d, due: d + lead, x: hz.x, pv0: hz.pv, why: hz.why, tg, sev: +(0.4 + 0.6 * R0.u()).toFixed(2), loss: 0, ins: 0, rec: 0, cost: 0 };
    if (k === 'insider') I.who = { src: 'office', key: tg.staff, name: tg.name, role: tg.role, pid: null };
    if (k === 'scam') { const ask = Math.max(1e7, rnd(f.cash * (0.02 + 0.06 * R0.u()) / 1e7) * 1e7); I.tg = { ask, mult: +(1.8 + 1.4 * R0.u()).toFixed(1), real: R0.u() < 0.35 ? 1 : 0, ret: +(1.1 + 0.5 * R0.u()).toFixed(2), days: 126 + Math.floor(R0.u() * 127), name: pick(R0, ['해외 자원 개발 조합', '상장 전 지분 공동 매입', '부실 채권 회수 펀드', '신기술 독점 판매권', '도심 재개발 지분']) }; if (R.prot.vet >= 2 || Object.values(R.ext).some(e => e.legal >= 0.5)) I.tg.known = I.tg.real ? 'real' : 'fraud'; }
    hk('sign', G, I, f, R0); R.inc.push(I); ev(G, k === 'scam' ? 'risk.offer' : 'risk.sign', I, { due: I.due, x: I.x, pv: I.pv0, tg: k === 'scam' ? { ask: I.tg.ask, mult: I.tg.mult, name: I.tg.name, known: I.tg.known || null } : tg }); return I; }
  const pick = (R0, a) => a[Math.floor(R0.u() * a.length)];
  /* 발생: 피해를 실제 장부에 적는다. 보험이 되는 피해는 보상 비율만큼 바로 돌려받는다 */
  function strike(G, I, out) { const R = st(G), { M, P } = G, T = TY[I.k], f = facts(G), sc = scale(G), er = 1 - 0.12 * R.prot.er, cov = PR.ins.cover[R.prot.ins], d = M.day; let loss = 0, m = '';
    if (I.k === 'theft') { const L = P.lx, it = L && L.items.find(i => i.id === I.tg.item); if (!it) return void close(G, I, 'averted', out, '노린 물건이 이미 집에 없어 미수에 그쳤습니다'); loss = rnd(MM.lxItemVal(G, it)); L.items = L.items.filter(i => i !== it); I.tg.it = it; R.gone.push({ inc: I.id, it, v: loss, d }); led(R, d, 'loss', I.k, loss); m = `${MM.jo(I.tg.name, '을', '를')} 도난당했습니다 — 평가액 ${big(loss)}원`; }
    else if (I.k === 'trespass') { const hp = f.homes.find(p => p.id === I.tg.home); loss = pay(G, R, 'loss', I.k, clamp((hp ? hp.price : 30e8) * 0.01 * I.sev * er, 100e4, 20e8)); R.heat = d + 126;   /* 피해 = 그 집 값의 1% 안쪽(순자산과 무관) */ m = `${I.tg.name}에 누군가 침입했습니다 — 수리 · 정리에 ${big(loss)}원. 한동안 도난 위험이 커집니다`; }
    else if (I.k === 'privacy') { R.leak = d + 252; m = '개인정보가 유출됐습니다 — 1년 동안 사칭과 사기 제안이 늘어납니다'; }
    else if (I.k === 'secret') { const c = cosMine(P).find(x => x.id === I.tg.cid); if (!c) return void close(G, I, 'averted', out, '대상 회사가 더는 내 회사가 아닙니다'); loss = rnd(Math.min(Math.max(0, c.cash) * 0.2, Math.max(1e7, ttm(c, 'rev') * 0.015 * I.sev * er))); if (loss > 0) { c.cash -= loss; c.retained -= loss; led(R, d, 'coLoss', I.k, loss); } m = `${c.name}의 영업 자료가 밖으로 나갔습니다 — 회사가 수습에 ${big(loss)}원을 썼습니다`; }
    else if (I.k === 'imperson') { I.claim = rnd(clamp(1e8 * f.cpi * (0.3 + 2.7 * f.pub) * (f.leak ? 1.5 : 1) * I.sev, 300e4, 50e8));   /* 요구액 = 얼마나 알려진 사람인가 · 정보가 새어 있는가 (순자산과 무관) */ R.rep = clamp(R.rep - 8, 0, 100); m = `누군가 내 이름으로 돈을 모았습니다 — 피해자들이 ${big(I.claim)}원 배상을 요구합니다. 평판이 떨어졌습니다`; }
    else if (I.k === 'insider') { const O = P.office, s = O && O.staff.find(x => x.id === I.tg.staff); loss = pay(G, R, 'loss', I.k, Math.min(f.cash * 0.05, ((s && s.pay) || 6000e4) * (1 + 3 * I.sev) * er * (I.tg.acc || 1) * (1 - 0.2 * R.prot.acc)));   /* 피해 = 그 직원의 보수 · 맡은 권한 · 접근 권한 관리 수준 */ R.flag[I.tg.staff] = d; m = `비서실 ${MM.jo(I.tg.name, '이', '가')} 지출을 부풀려 ${big(loss)}원을 빼돌린 정황이 드러났습니다`; }
    else if (I.k === 'dispute') { const base = I.tg.base === 're' ? (f.re.find(p => p.id === I.tg.re) || { price: 5e8 }).price * 0.03 : I.tg.amt > 0 ? I.tg.amt : 2e8 * f.cpi;   /* 요구액 = 다툼이 생긴 거래의 크기(target이 정한다). 순자산과 무관 */ I.claim = rnd(clamp(base * (0.5 + I.sev), 500e4, 500e8)); m = `${MM.jo(I.tg.name, '이', '가')} 소송을 냈습니다 — 요구액 ${big(I.claim)}원`; }
    else if (I.k === 'accident') { const L = P.lx, x = L && L.fac && L.fac.slots.find(s => s.id === I.tg.fac); if (x) { x.cond = Math.max(40, rnd(x.cond - 25 * I.sev)); loss = pay(G, R, 'loss', I.k, MM.facCost(G, x.k, 1) * 0.15 * I.sev * er); m = `${I.tg.name}에서 사고가 났습니다 — 시설 상태 ${x.cond}, 배상 · 응급 수리 ${big(loss)}원`; } else { const rp = f.re.find(p => p.id === I.tg.re); loss = pay(G, R, 'loss', I.k, clamp((rp ? rp.price : 10e8) * 0.012 * I.sev * er, 100e4, 10e8)); m = `${I.tg.name}에서 사고가 났습니다 — 배상 · 수리 ${big(loss)}원`; } }
    else if (I.k === 'repute') { const drop = rnd(8 + 10 * I.sev); R.rep = clamp(R.rep - drop, 0, 100); m = `나를 둘러싼 논란이 커졌습니다 — 평판 −${drop} (지금 ${R.rep})`; }
    I.loss = loss; I.st = 'open'; I.hit = d; I.until = d + K.OPEN;
    if (T.ins && cov > 0 && loss > 0) { I.ins = rnd(loss * cov); MM.flow(P, M, I.ins); led(R, d, 'ins', I.k, I.ins); m += ` · 보험 보상 ${big(I.ins)}원`; }
    ev(G, 'risk.hit', I, { loss, ins: I.ins, claim: I.claim || 0, until: I.until }); hk('hit', G, I, out); out.push({ t: 'bad', k: 'risk', pause: 1, m: `${T.ko}: ${m}. ${K.OPEN}거래일 안에 대응을 고르세요` }); }
  function close(G, I, res, out, m) { const R = st(G); I.st = 'done'; I.res = res; I.end = G.M.day; R.cool[I.k] = G.M.day + K.COOL; ev(G, res === 'averted' ? 'risk.averted' : 'risk.resolved', I, { res, loss: I.loss, ins: I.ins, rec: I.rec, cost: I.cost, paid: I.paid || 0 }); if (out && m) out.push({ t: res === 'averted' || I.rec > 0 ? 'ok' : '', k: 'risk', m: `${TY[I.k].ko}: ${m}` }); hk('close', G, I, res, out || []); R.inc = R.inc.filter(i => i.st !== 'done').concat(R.inc.filter(i => i.st === 'done').slice(-30)); }
  /* 해결: 고른 대응(I.resp)에 따라 회수 · 지급을 장부에 적는다 */
  function resolve(G, I, out) { const R = st(G), { M, P } = G, R0 = rng(G, 'res', I.id), k = I.k, a = I.resp || 'none', er = 0.1 * R.prot.er, f = facts(G); let m = '';
    if (k === 'theft') { const p = I.ins > 0 ? 0 : a === 'investigate' ? 0.55 + er : a === 'report' ? 0.25 + er : 0, g = R.gone.find(x => x.inc === I.id); if (g && R0.u() < p) { P.lx.items.push(g.it); I.rec = g.v; led(R, M.day, 'rec', k, g.v); m = `${MM.jo(I.tg.name, '을', '를')} 되찾았습니다`; } else m = I.ins > 0 ? '보험 보상으로 끝났습니다 — 물건의 권리는 보험사로 넘어갔습니다' : '물건을 되찾지 못했습니다'; R.gone = R.gone.filter(x => x.inc !== I.id); }
    else if (k === 'scam') { const p = a === 'sue' ? 0.5 + er : a === 'report' ? 0.3 : 0, share = a === 'sue' ? 0.2 + 0.3 * R0.u() : 0.1; if (R0.u() < p) { I.rec = rnd(I.loss * share); MM.flow(P, M, I.rec); led(R, M.day, 'rec', k, I.rec); m = `투자금 ${big(I.loss)}원 중 ${big(I.rec)}원을 돌려받았습니다`; } else m = '투자금을 돌려받지 못했습니다'; const T = MM.taxState && MM.taxState(G); if (T && T.on) T.y.eq -= I.loss - I.rec; }   // 사기 피해는 양도손실로 인정한다
    else if (k === 'privacy') { if (a === 'monitor') { R.leak = Math.min(R.leak, M.day + 63); m = '명의 보호 서비스를 붙였습니다 — 뒤탈이 석 달 안에 끝납니다'; } else m = '따로 대응하지 않았습니다'; }
    else if (k === 'secret') { if (a === 'forensic' && R0.u() < 0.5 + er) { const c = cosMine(P).find(x => x.id === I.tg.cid); I.rec = rnd(I.loss * 0.3); if (c && I.rec > 0) { c.cash += I.rec; c.retained += I.rec; led(R, M.day, 'coRec', k, I.rec); } m = `유출 경로를 확인하고 ${big(I.rec)}원을 배상받았습니다`; } else m = a === 'forensic' ? '유출 경로를 끝내 확인하지 못했습니다' : '따로 대응하지 않았습니다'; }
    else if (k === 'trespass') m = a === 'report' ? '접근 금지 명령이 나왔습니다' : '따로 대응하지 않았습니다';
    else if (k === 'imperson') { const due = a === 'legal' ? 0 : a === 'notice' ? rnd(I.claim * 0.3) : I.claim; I.paid = pay(G, R, 'loss', k, due); if (a === 'legal') R.rep = clamp(R.rep + 6, 0, 100); m = due ? `배상 ${big(I.paid)}원을 냈습니다` : '사칭범이 잡혔고 배상 책임이 없다는 결정을 받았습니다 — 평판이 올랐습니다'; }
    else if (k === 'insider') { const p = a === 'audit' ? 0.7 + er : a === 'report' ? 0.4 : 0, share = a === 'audit' ? 0.6 : 0.3; if (R0.u() < p) { I.rec = rnd(I.loss * share); MM.flow(P, M, I.rec); led(R, M.day, 'rec', k, I.rec); m = `빼돌린 돈 ${big(I.loss)}원 중 ${big(I.rec)}원을 되찾았습니다`; } else m = '빼돌린 돈을 되찾지 못했습니다'; }
    else if (k === 'dispute') { if (a === 'litigate') { const win = R0.u() < clamp(0.45 + (f.legal ? 0.15 : 0) + 0.25 * Object.values(R.ext).reduce((s, e) => Math.max(s, e.legal || 0), 0) + er, 0, 0.9); I.paid = win ? 0 : pay(G, R, 'loss', k, I.claim * 1.1); m = win ? '소송에서 이겼습니다 — 낼 돈이 없습니다' : `소송에서 졌습니다 — ${big(I.paid)}원을 냈습니다`; } else if (a !== 'settle') { I.paid = pay(G, R, 'loss', k, I.claim); R.rep = clamp(R.rep - 3, 0, 100); m = `대응하지 않아 요구액 ${big(I.paid)}원을 그대로 냈습니다`; } else m = '합의로 끝났습니다'; }
    else if (k === 'accident') m = a === 'repair' ? '전면 보수를 마쳤습니다' : '응급 수리만 한 상태입니다 — 시설 상태가 낮으면 다시 일어날 수 있습니다';
    else if (k === 'repute') { const up = a === 'pr' ? 12 : a === 'apologize' ? 5 : 0; R.rep = clamp(R.rep + up, 0, 100); m = up ? `평판을 되돌렸습니다 (+${up}, 지금 ${R.rep})` : '시간이 지나기를 기다립니다'; }
    if (a === 'none' && k !== 'dispute') R.rep = clamp(R.rep - 2, 0, 100);
    close(G, I, 'resolved', out, m); }

  /* 대응 선택지와 비용 */
  function respCost(G, I, a) { const sc = scale(G); return a === 'investigate' || a === 'sue' ? I.loss * 0.05 : a === 'audit' ? I.loss * 0.1 : a === 'monitor' ? 40e4 * sc : a === 'forensic' ? Math.max(500e4, I.loss * 0.1) : a === 'notice' ? Math.max(100e4, I.claim * 0.05) : a === 'legal' ? Math.max(500e4, I.claim * 0.2) : a === 'settle' ? I.claim * 0.5 : a === 'litigate' ? I.claim * 0.15 : a === 'pr' ? 150e4 * sc : a === 'harden' ? 50e4 * sc : a === 'verify' ? Math.max(100e4, I.tg.ask * 0.005) : 0; }
  MM.riskOptions = function (G, id) { const I = find(G, id); if (!I || I.st === 'done') return []; const o = (k, ko, d) => ({ k, ko, d, cost: rnd(respCost(G, I, k)) });
    if (I.st === 'sign' && I.k === 'scam') return I.inv ? [] : [o('verify', '검증 의뢰', I.tg.known ? '이미 검증했습니다' : '제안한 곳의 실체를 확인한다'), o('invest', `${big(I.tg.ask)}원 투자`, '확인되지 않은 제안에 돈을 넣는다'), o('reject', '거절', '아무 일도 일어나지 않는다')].filter(x => !(x.k === 'verify' && I.tg.known));
    if (I.st === 'sign') return I.hard ? [] : [o('harden', '선제 대응', '이 징후에 맞춘 단기 조치. 발생을 막을 가능성이 크게 오른다')];
    if (I.resp) return []; const L = TY[I.k].resp.map(r => o(r[0], r[1], r[2])); if (I.k === 'theft' && I.ins > 0) return [o('none', '보험 처리로 끝낸다', '보험 보상을 받았으므로 따로 할 일이 없다')]; if (I.k === 'accident' && !I.tg.fac) return [o('none', '그대로 둔다', '')]; return L.concat([o('none', '대응하지 않는다', '돈은 들지 않지만 평판이 조금 떨어진다')]); };
  MM.riskRespond = function (G, id, a) { const R = st(G), I = find(G, id); if (!R || !I || I.st === 'done') return no('사건을 찾을 수 없습니다.'); const { M, P } = G, opt = MM.riskOptions(G, id).find(x => x.k === a); if (!opt) return no('지금은 고를 수 없는 대응입니다.'); const c = opt.cost;
    if (a === 'repair') { const r = MM.facRepair(G, I.tg.fac); if (!r.ok && !/이미 100/.test(r.msg)) return r; I.resp = a; I.end0 = M.day + 5; ev(G, 'risk.respond', I, { a }); return ok('전면 보수를 맡겼습니다'); }
    if (a === 'invest') { if (cash(G) < I.tg.ask) return no(`주문 가능 현금이 부족합니다 (${big(I.tg.ask)}원).`); MM.flow(P, M, -I.tg.ask); led(R, M.day, 'inv', I.k, I.tg.ask); I.inv = M.day; I.pay = M.day + I.tg.days; ev(G, 'risk.respond', I, { a, amt: I.tg.ask }); return ok(`${I.tg.name}에 ${big(I.tg.ask)}원을 넣었습니다 — 약속한 회수일은 ${I.tg.days}거래일 뒤`); }
    if (a === 'reject') { ev(G, 'risk.offer.end', I, { res: 'reject' }); close(G, I, 'rejected'); return ok('제안을 거절했습니다'); }
    if (I.k === 'secret' && a === 'forensic') { const co = cosMine(P).find(x => x.id === I.tg.cid); if (!co || co.cash < c) return no(`회사 현금이 부족합니다 (${big(c)}원).`); co.cash -= c; co.retained -= c; led(R, M.day, 'coResp', I.k, c); }
    else if (c > 0) { if (cash(G) < c) return no(`주문 가능 현금이 부족합니다 (${big(c)}원).`); pay(G, R, 'resp', I.k, c); }
    I.cost += c;
    if (a === 'verify') { I.tg.known = I.tg.real ? 'real' : 'fraud'; ev(G, 'risk.respond', I, { a, known: I.tg.known }); return ok(I.tg.real ? '검증 결과: 실체가 있는 사업입니다. 다만 약속한 수익은 부풀려져 있습니다' : '검증 결과: 실체가 없습니다 — 사기입니다', { known: I.tg.known }); }
    if (a === 'harden') { I.hard = 1; ev(G, 'risk.respond', I, { a }); return ok(`선제 대응을 했습니다 — ${big(c)}원`); }
    if (a === 'settle') I.paid = (I.paid || 0) + c;
    I.resp = a; I.end0 = M.day + (a === 'none' || a === 'settle' ? 1 : 21 + Math.floor(rng(G, 'wait', I.id).u() * 43)); ev(G, 'risk.respond', I, { a, cost: c, end: I.end0 }); return ok(a === 'none' ? '대응하지 않기로 했습니다' : `${opt.ko} — ${c ? big(c) + '원. ' : ''}결과는 ${I.end0 - M.day}거래일 뒤에 나옵니다`); };

  /* ═════════ 하루 · 한 달 ═════════ */
  function daily(G, out) { const R = st(G), { M, P } = G, d = M.day;
    for (const I of R.inc.slice()) { if (I.st === 'sign' && I.k === 'scam') { if (I.inv) { if (d >= I.pay) { if (I.tg.real) { const got = rnd(I.tg.ask * I.tg.ret); MM.flow(P, M, got); led(R, d, 'rec', I.k, got); I.rec = got; I.loss = 0; const T = MM.taxState && MM.taxState(G); if (T && T.on) T.y.eq += got - I.tg.ask; ev(G, 'risk.offer.end', I, { res: 'paid', got }); close(G, I, 'paid', out, `${I.tg.name} 투자금 ${big(I.tg.ask)}원이 ${big(got)}원으로 돌아왔습니다 (약속은 ${I.tg.mult}배였습니다)`); } else { I.loss = I.tg.ask; I.st = 'open'; I.hit = d; I.until = d + K.OPEN; led(R, d, 'loss', I.k, I.loss); ev(G, 'risk.hit', I, { loss: I.loss, until: I.until }); hk('hit', G, I, out); out.push({ t: 'bad', k: 'risk', pause: 1, m: `${TY.scam.ko}: ${I.tg.name} 쪽과 연락이 끊겼습니다 — 넣은 ${big(I.loss)}원을 잃었습니다. ${K.OPEN}거래일 안에 대응을 고르세요` }); } } }
        else if (d >= I.due) { ev(G, 'risk.offer.end', I, { res: 'expired' }); close(G, I, 'expired'); } continue; }
      if (I.st === 'sign' && d >= I.due) { const f = facts(G), pv = prevention(G, f)[I.k], bx = { add: 0 }; hk('block', G, I, bx); const block = clamp(0.5 * pv + 2 * Math.max(0, pv - I.pv0) + (I.hard ? 0.7 : 0) + bx.add, 0, 0.95); if (rng(G, 'strike', I.id).u() < block) close(G, I, 'averted', out, '징후가 있었지만 대비 덕분에 일어나지 않았습니다'); else strike(G, I, out); continue; }
      if (I.st === 'open') { if (I.resp && d >= I.end0) resolve(G, I, out); else if (!I.resp && d >= I.until) { I.resp = 'none'; resolve(G, I, out); } else if (!I.resp && d === I.until - 10) out.push({ t: 'warn', k: 'risk', m: `${TY[I.k].ko}: 대응 기한이 10거래일 남았습니다` }); } } }
  function monthly(G, out) { const R = st(G), { M, P } = G, d = M.day, m = ++R.mon, { f, hz } = hazards(G);
    /* 예방 계약 월 비용. 현금이 모자라면 그 계약은 끊긴다 */
    for (const k in PR) { const lv = R.prot[k]; if (!lv) continue; const c = protCost(G, k, lv, f); if (cash(G) < c) { R.prot[k] = 0; MM.prEvent(G, 'risk.prot', null, { k, lv: 0, lapse: 1 }); out.push({ t: 'bad', k: 'risk', m: `${PR[k].ko} 비용 ${big(c)}원을 내지 못해 계약이 끊겼습니다` }); } else pay(G, R, 'prot', k, c); }
    R.rep = clamp(R.rep + (R.rep < 70 ? 1 : 0), 0, 100);
    /* 새 징후: 종류마다 따로 굴린다. 도난은 침입 뒤 여섯 달 동안 1.5배 */
    for (const k in TY) { const h = hz[k]; if (h.busy || !(h.p > 0)) continue; const p = k === 'theft' && R.heat > d ? Math.min(0.5, h.p * 1.5) : h.p; if (rng(G, 'roll', k, m).u() >= p) continue; const I = sign(G, k, h, f, m); if (!I) continue;
      out.push(k === 'scam' ? { t: 'warn', k: 'risk', pause: 1, m: `투자 제안: ${I.tg.name} — ${big(I.tg.ask)}원을 넣으면 ${I.tg.mult}배로 돌려준다고 합니다. 확인되지 않은 곳입니다${I.tg.known ? (I.tg.known === 'fraud' ? ' · 검증 결과: 사기' : ' · 검증 결과: 실체 있음') : ''} (${I.due - d}거래일 안에 답)` } : { t: 'warn', k: 'risk', pause: 1, m: `위험 징후 — ${TY[k].ko}: ${TY[k].sign}. 원인: ${I.why.map(w => w[0]).join(' · ') || '규모'}. ${I.due - d}거래일 안에 대비하면 막을 수 있습니다` }); } }
  const adv0 = MM.advance; MM.advance = function (G) { const res = adv0(G), R = st(G); if (!R || !R.on) return res; const { M, P } = G, out = [], k = M.day - R.d0; daily(G, out); hk('day', G, R, out); if (k > 0 && k % K.MON === 0) { monthly(G, out); hk('month', G, R, out); }
    for (const e of out) if (e.pause || e.t === 'bad' || e.t === 'warn') { e.m += K.where; e.go = 'tax'; e.tab = 'risk'; }   /* 어디서 처리하는지 알림에 적는다 (창립자 피드백 2026-12-06) */
    if (out.length) { res.out.push(...out); P.alerts = P.alerts.concat(out.map(e => ({ d: M.day, t: e.t, m: e.m, go: e.go, tab: e.tab }))).slice(-40); if (out.some(e => e.pause)) res.pause = true; } return res; };

  /* ═════════ 켜기 · 끄기 ═════════ 기본 적용: 자유 플레이 새 게임(SANDBOX 제외). cfg.risk로 강제(true · false). 기존 저장은 MM.riskEnable로만 켠다 */
  function init(G, optIn) { const P = G.P; P.risk = { v: 1, on: 1, opt: optIn ? 1 : 0, d0: G.M.day, seq: 0, mon: 0, rep: 60, prot: { sec: 0, ins: 0, acc: 0, vault: 0, audit: 0, vet: 0, er: 0 }, ext: {}, chk: 0, leak: 0, heat: 0, inc: [], cool: {}, gone: [], flag: {}, led: [], tot: {} }; MM.prEvent(G, 'risk.on', null, { opt: optIn ? 1 : 0 }); return P.risk; }
  const wants = cfg => (cfg && cfg.risk != null ? !!cfg.risk : K.on && (!cfg || !cfg.camp || cfg.camp === 'free') && !(cfg && cfg.diff === 'sandbox'));
  MM.riskEnable = function (G, v) { const R = st(G); if (v) { if (R && R.on) return no('이미 위험 관리가 켜져 있습니다.'); if (R) R.on = 1; else init(G, true); return ok('개인 위험 · 사건을 켰습니다 — 사건은 징후가 먼저 나타나고, 대비하면 막을 수 있습니다'); }
    if (!R || !R.on) return no('이미 꺼져 있습니다.'); if (!R.opt && G.P.cfg.diff !== 'sandbox') return no('이 게임은 개인 위험이 규칙입니다 — SANDBOX와 도입 전에 시작한 게임만 끌 수 있습니다.'); if (R.inc.some(i => i.st === 'open')) return no('진행 중인 사건을 먼저 끝내야 끌 수 있습니다.'); R.on = 0; return ok('개인 위험 · 사건을 껐습니다 — 예방 계약 비용도 나가지 않습니다'); };
  const ng0 = MM.newGame; MM.newGame = function (cfg) { const G = ng0.apply(this, arguments); if (G && G.P && wants(G.P.cfg)) init(G, false); return G; };

  /* ═════════ 조회 · 경호 인터페이스 ═════════ */
  MM.riskView = function (G) { const R = st(G); if (!R) return { on: false, has: false }; const d = G.M.day, { f, hz } = hazards(G), H = Object.values(hz), pAny = 1 - H.reduce((s, h) => s * (1 - (h.busy || h.k === 'scam' ? 0 : h.p)), 1), p12 = 1 - Math.pow(1 - pAny, 12);
    const asset = ['theft', 'trespass', 'accident'], aSec = rnd(100 * asset.reduce((s, k) => s + hz[k].pv, 0) / asset.length), need = hz.trespass.x >= 0.6 || hz.theft.x >= 0.6 ? 3 : hz.trespass.x >= 0.3 || hz.theft.x >= 0.3 ? 2 : hz.trespass.x > 0 || hz.theft.x > 0 ? 1 : 0;
    const prot = Object.keys(PR).map(k => ({ k, ko: PR[k].ko, d: PR[k].d, lv: R.prot[k], cost: protCost(G, k, R.prot[k], f), up: R.prot[k] < 3 ? protCost(G, k, R.prot[k] + 1, f) : null })), month = prot.reduce((s, p) => s + p.cost, 0);
    const row = I => ({ id: I.id, k: I.k, ko: TY[I.k].ko, st: I.st, d0: I.d0, due: I.due, in: I.st === 'sign' ? I.due - d : I.st === 'open' ? (I.resp ? I.end0 - d : I.until - d) : 0, why: I.why, tg: I.tg, sign: TY[I.k].sign, loss: I.loss, ins: I.ins, rec: I.rec, cost: I.cost, claim: I.claim || 0, paid: I.paid || 0, resp: I.resp || null, res: I.res || null, hard: !!I.hard, inv: !!I.inv, who: I.who || null, end: I.end || null, pb: I.pb || null, log: I.log || [], from: I.from || null, x: I.x });
    const v = { on: !!R.on, has: true, opt: !!R.opt, canOff: !!R.on && (!!R.opt || G.P.cfg.diff === 'sandbox'), level: { p: pAny, p12, score: rnd(100 * p12), grade: f.nw < K.minNW ? 0 : p12 >= 0.6 ? 4 : p12 >= 0.35 ? 3 : p12 >= 0.15 ? 2 : 1 }, assetSec: aSec, facNeed: { need, have: R.prot.sec, ext: Object.values(R.ext).reduce((s, e) => Math.max(s, e.fac || 0), 0) }, rep: R.rep, pub: f.pub, leak: R.leak > d ? R.leak - d : 0, heat: R.heat > d ? R.heat - d : 0, check: R.chk > d ? R.chk - d : 0,
      hazards: H, warn: R.inc.filter(i => i.st === 'sign').map(row), open: R.inc.filter(i => i.st === 'open').map(row), done: R.inc.filter(i => i.st === 'done').slice(-12).reverse().map(row), prot, cost: { month, year: month * 12, check: rnd(60e4 * scale(G)) }, ext: R.ext, tot: R.tot, led: R.led, flag: R.flag }; hk('view', G, v, f, hz); return v; };
  MM.riskAudit = function (G) { const R = st(G), e = []; if (!R) return e; if (!(R.rep >= 0 && R.rep <= 100)) e.push('평판 범위 오류'); const ids = new Set(); for (const I of R.inc) { if (ids.has(I.id)) e.push('사건 ID 중복 ' + I.id); ids.add(I.id); if (!TY[I.k]) e.push('없는 사건 종류 ' + I.k); if (!(I.loss >= 0) || !(I.rec >= 0) || !(I.ins >= 0) || !(I.cost >= 0)) e.push('사건 금액 오류 ' + I.id); if (I.k !== 'scam' && I.ins + I.rec > I.loss + 1) e.push('회수가 피해보다 큼 ' + I.id); }
    for (const k in PR) if (!(R.prot[k] >= 0 && R.prot[k] <= 3)) e.push('예방 단계 범위 ' + k); for (const g of R.gone) { if (!R.inc.some(i => i.id === g.inc && i.st === 'open')) e.push('사건 없이 남은 도난 물건 ' + g.inc); if (G.P.lx && G.P.lx.items.includes(g.it)) e.push('도난 물건이 자산 목록에도 있음'); }
    for (const k in R.tot) if (!Number.isFinite(R.tot[k]) || R.tot[k] < 0) e.push('누계 오류 ' + k); return e; };
  MM._risk = { st, facts, exposure, prevention, hazards, rng, led, pay, cash, scale, find, ev, close, sign, protCost, cosMine, ttm, lg, big, TY, PR, EXT };
})(typeof window !== 'undefined' ? window : globalThis);
