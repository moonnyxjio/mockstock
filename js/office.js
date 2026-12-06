/* MARKET MASTERS — THE INNER CIRCLE 1차: PRIVATE OFFICE (개인 비서실)
   회사 조직과 별개인 개인 수행 조직. 사람을 고용해 급여를 개인 현금에서 주고, 구조화된 명령을 맡긴다.
   명령은 기존 경제 기능(쇼핑 lxBuy · 경매 lxBid · 부동산 reBuy · 인재 · 분석)을 실제로 호출한다 — 대사만 나오는 가짜 명령은 없다.
   아직 경제 기능이 없는 명령은 화면에 개발 예정으로만 보인다 (MM.OF_TXT.soon).
   상태: P.office (옛 저장에는 없고, 처음 열 때 만든다). 개인 지출은 MM.flow로 투자 계좌 현금에서 나간다. */
(function (root) {
  'use strict';
  const MM = root.MM, T = () => MM.OF_TXT, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), rnd = Math.round, KO = 'ko-KR';
  const ok = (msg, x) => Object.assign({ ok: true, msg }, x || {}), no = msg => ({ ok: false, msg });
  const big = v => { const a = Math.abs(v), s = v < 0 ? '-' : ''; return a >= 1e12 ? s + (a / 1e12).toFixed(2) + '조' : a >= 1e8 ? s + (a / 1e8).toFixed(a >= 1e10 ? 0 : 1) + '억' : s + rnd(a / 1e4).toLocaleString(KO) + '만'; };
  const h32 = (...xs) => { let h = 2166136261; for (const x of xs) { const s = String(x); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h = Math.imul(h ^ 0x9e3779b9, 2246822519); } return h >>> 0; };
  const MON = 21;   // 게임의 한 달 = 21거래일 (life.js와 같다)

  /* 역할별 기본 연봉(C등급) · 동시에 맡는 명령 수 */
  MM.OF_ROLES = { chief: { pay: 1.2e8, cap: 2 }, sec: { pay: 0.45e8, cap: 1 }, wm: { pay: 1.5e8, cap: 1 }, buyer: { pay: 0.8e8, cap: 1 }, estate: { pay: 0.9e8, cap: 1 }, scout: { pay: 1.0e8, cap: 1 },
    /* 2차 */ acad: { pay: 1.6e8, cap: 1 }, legal: { pay: 1.8e8, cap: 1 }, butler: { pay: 0.6e8, cap: 1 },
    /* 8차: 경호 (THREAT 엔진 main 병합 8.6.31 뒤) — 명령 없이 상시 근무, 보호 수준을 MM.riskGuard로 알린다 */ guard: { pay: 0.7e8, cap: 1 }, gchief: { pay: 1.6e8, cap: 1 } };
  /* 명령: 맡을 수 있는 역할(앞이 전문) · 기본 소요 거래일 · 예산 필요 여부 · 돈을 쓰는 명령인지 */
  MM.OF_CMDS = {
    FIN_REPORT: { roles: ['wm', 'sec', 'chief'], days: 5 },
    LUX_BUY: { roles: ['buyer', 'sec'], days: 8, budget: 1, spend: 1 },
    AUCTION: { roles: ['buyer'], days: 6, budget: 1, spend: 1 },
    RE_SCOUT: { roles: ['estate'], days: 15, budget: 1, spend: 1 },
    INVEST_SCAN: { roles: ['wm'], days: 8 },
    BIZ_SCAN: { roles: ['chief', 'wm'], days: 10, budget: 1 },
    TALENT: { roles: ['scout'], days: 20 },
    MA_SCAN: { roles: ['chief'], days: 12 },
    /* 2차 */ PROF_SCOUT: { roles: ['acad'], days: 15, budget: 1, spend: 1 },
    PATENT_SCAN: { roles: ['acad', 'chief'], days: 10, spend: 1 },
    GOV_CHECK: { roles: ['legal', 'chief'], days: 8 }
  };
  const SUR = ['한', '서', '윤', '차', '백', '남궁', '하', '진', '모', '설', '우', '반', '연', '도', '석', '변'], GIV = ['지후', '세린', '도윤', '이안', '하람', '재희', '수현', '예준', '로아', '태오', '은채', '시온', '가람', '나은', '준혁', '단비', '무진', '여름'];
  /* 8.6.3: 라이벌 이름(서지후 · 윤가람 · 백도윤 등)과 같은 후보 이름을 만들지 않는다. 난수를 더 쓰지 않고 이름(GIV)만 다음 것으로 바꾸므로 다른 후보는 그대로다 */
  const uniqName = (G, si, gi) => { const taken = new Set((G.M.rivals || []).map(r => r.ko)); for (let k = 0; k < GIV.length; k++) { const n = SUR[si] + GIV[(gi + k) % GIV.length]; if (!taken.has(n)) return n; } return SUR[si] + GIV[gi]; };
  const gradeOf = sk => { const g = T().grades; let r = g[0]; for (const x of g) if (sk >= x[2]) r = x; return r; };
  const payOf = (role, sk) => rnd(MM.OF_ROLES[role].pay * (sk >= 88 ? 5 : sk >= 78 ? 3 : sk >= 67 ? 2 : sk >= 56 ? 1.4 : 1) * (0.9 + (sk % 7) / 30) / 1e5) * 1e5;

  const st = G => { const P = G.P; if (!P.office) P.office = { v: 1, d0: G.M.day, seq: 0, staff: [], cand: null, cmds: [], rules: { auto: 0 }, led: [], reps: [], chron: [], paid: 0, mon: 0 }; return P.office; };
  MM.ofState = st;
  const has = (O, s, tr) => s && s.trait === tr && O.staff.includes(s);
  const chief = O => O.staff.find(s => s.role === 'chief' && !s.leave);
  const anyTrait = (O, tr) => O.staff.some(s => s.trait === tr && !s.leave);
  /* 8차(QA-14): 비서실 등급 자체(패밀리오피스 제외)와 등급 보상 — LV1 명령 기간 −5% · LV2 직원마다 동시 명령 +1 · LV3 명령 기간 −10%와 역할별 후보 3명 */
  const lvRaw = O => { const n = O.staff.length, ch = !!chief(O), wm = O.staff.some(s => s.role === 'wm'), done = O.cmds.filter(c => c.st === 'done').length; return n >= 6 && ch && wm && done >= 20 && O.rules.auto > 0 ? 4 : n >= 4 && ch && wm ? 3 : n >= 2 ? 2 : n >= 1 ? 1 : 0; };
  const capOf = (O, s) => MM.OF_ROLES[s.role].cap + (anyTrait(O, 'ORGANIZATION_GENIUS') ? 1 : 0) + (lvRaw(O) >= 2 ? 1 : 0);
  /* 8차(QA-13): 보수에 대한 반응 — s.eff = { k: zeal 열의 | doubt 의심 | slack 해이, until }. 명령 기간 · 실패율 · 이직 제안에 실제로 반영 */
  const effK = s => s.eff && s.eff.k;
  const active = c => !['done', 'fail', 'cancel'].includes(c.st);
  const loadOf = (O, s) => O.cmds.filter(c => active(c) && c.by === s.id).length;
  const chron = (G, m) => { const O = st(G); O.chron.push({ d: G.M.day, m }); if (O.chron.length > 120) O.chron.shift(); };
  /* 대사: 공식 원고(대사 엔진이 MM.ciOfficeLine을 제공할 때)를 먼저, 없으면 임시 대사(MM.OF_TXT.tmpLines). 두 저장 영역은 섞지 않는다 */
  const line = (G, s, k) => { const ci = MM.ciOfficeLine ? MM.ciOfficeLine(G, s, k) : null; if (ci) return ci; const L = (T().tmpLines[s.role] || {})[k] || []; return L.length ? L[h32(G.M.seed, s.id, k, G.M.day) % L.length] : ''; };
  const spend = (G, amt, kind) => { const O = st(G); MM.flow(G.P, G.M, -amt); O.paid += amt; O.led.push({ d: G.M.day, kind, amt: rnd(amt) }); if (O.led.length > 200) { const x = O.led.shift(); O.ledOld = (O.ledOld || 0) + x.amt; } };

  /* ═════════ 채용 ═════════ 달마다 역할마다 후보 2명. 등급이 높을수록 희귀 특성이 붙을 확률이 높다 */
  function candidates(G) { const O = st(G), m = Math.floor((G.M.day - O.d0) / MON); if (O.cand && O.cand.m === m) return O.cand.list; const R = MM.rng(h32(G.M.seed, 'ofc', m)), list = [];
    const per = lvRaw(O) >= 3 ? 3 : 2; for (const role of Object.keys(MM.OF_ROLES)) for (let i = 0; i < per; i++) { const sk = rnd(clamp(42 + 22 * R.u() + (R.chance(0.25) ? 18 * R.u() : 0) + (R.chance(0.05) ? 14 : 0), 38, 96)), trs = Object.keys(T().traits).filter(k => T().traits[k].roles.includes(role));
      const tr = trs.length && R.chance(sk >= 78 ? 0.6 : sk >= 67 ? 0.3 : 0.1) ? trs[Math.floor(R.u() * trs.length)] : null;
      list.push({ key: `${m}-${role}-${i}`, name: uniqName(G, Math.floor(R.u() * SUR.length), Math.floor(R.u() * GIV.length)), role, age: 26 + Math.floor(R.u() * 30), sk, pot: Math.min(99, sk + rnd(R.u() * 15)), trait: tr, pay: payOf(role, sk), tone: Math.floor(R.u() * 3) }); }
    O.cand = { m, list }; return list; }
  MM.ofCandidates = G => candidates(G).map(c => Object.assign({}, c, { grade: gradeOf(c.sk), taken: st(G).staff.some(s => s.key === c.key) }));
  MM.ofHire = function (G, key) { const O = st(G), c = candidates(G).find(x => x.key === key); if (!c) return no('이미 지난 후보입니다 — 후보는 달마다 바뀝니다.'); if (O.staff.some(s => s.key === key)) return no('이미 고용했습니다.');
    if (c.role === 'chief' && chief(O)) return no('수석 비서실장은 한 명만 둘 수 있습니다.'); const first = rnd(c.pay / 12); if (MM.availCash(G.P, G.M) < first) return no(`첫 달 급여 ${big(first)}원을 낼 현금이 없습니다.`);
    spend(G, first, `채용 · ${c.name} 첫 달 급여`); O.seq++; const s = Object.assign({ id: 'OF' + O.seq, d: G.M.day, trust: 50, sat: 70, done: 0, fail: 0, raise: 0 }, c); O.staff.push(s); if (c.role === 'guard' || c.role === 'gchief') MM.ofGuardSync(G);
    chron(G, `${T().roles[c.role].ko} ${c.name} 채용 (연봉 ${big(c.pay)}원)`); return ok(`${c.name}을(를) ${T().roles[c.role].ko}(으)로 고용했습니다 — 연봉 ${big(c.pay)}원, 달마다 개인 현금에서 나갑니다`); };
  MM.ofFire = function (G, id) { const O = st(G), s = O.staff.find(x => x.id === id); if (!s) return no('찾을 수 없는 직원입니다.'); const sev = rnd(s.pay / 12); if (MM.availCash(G.P, G.M) < sev) return no(`퇴직 위로금 ${big(sev)}원(한 달 급여)이 필요합니다.`);
    spend(G, sev, `해고 · ${s.name} 위로금`); for (const c of O.cmds) if (active(c) && c.by === s.id) { c.st = 'cancel'; c.log.push({ d: G.M.day, m: '담당자 해고로 취소' }); } O.staff = O.staff.filter(x => x !== s); if (s.role === 'guard' || s.role === 'gchief') MM.ofGuardSync(G); chron(G, `${s.name} 해고 (근속 ${((G.M.day - s.d) / 252).toFixed(1)}년)`); return ok(`${s.name}을(를) 내보냈습니다 — 위로금 ${big(sev)}원`); };
  MM.ofRaise = function (G, id) { const O = st(G), s = O.staff.find(x => x.id === id); if (!s) return no('찾을 수 없는 직원입니다.'); const np = rnd(s.pay * 1.15 / 1e5) * 1e5; s.pay = np; s.sat = clamp(s.sat + 15, 0, 100); s.trust = clamp(s.trust + 5, 0, 100); s.raise++; if (s.ask && np >= s.ask.pay) { delete s.ask; s.sat = clamp(s.sat + 5, 0, 100); }
    if (s.offer) { if (np >= s.offer.pay) { chron(G, `${s.name}, 이직 제안을 거절하고 남기로 함`); delete s.offer; return ok(`${s.name}의 연봉을 ${big(np)}원으로 올렸습니다 — 이직 제안을 거절하고 남습니다`); } }
    return ok(`${s.name}의 연봉을 ${big(np)}원으로 올렸습니다 (+15%)`); };
  /* ═════════ 8차(QA-13) 연봉 직접 조정 ═════════ 금액은 자유(내 돈). 결과는 성향(tone) · 특성 · 시장 연봉 대비 배수 · 다른 직원과의 차이로 갈린다 */
  MM.OF_PAY_X = { big: 3, warn: 5 };   // 시장 연봉의 3배 이상 = 파격, 5배 이상 = 비서실장 경고
  MM.ofMarketPay = (G, s) => payOf(s.role, s.sk);
  const cx = (G, on, s, vars, inst) => { if (!MM.cxEmit || !MM.cxDeclare) return; if (!MM.__ofcx) { MM.__ofcx = 1; for (const [k, v, d] of [['of_pay_up', ['name', 'pay', 'mult'], '비서실 직원 파격 인상 반응 (zeal · doubt · slack 중 하나가 1)'], ['of_pay_cut', ['name', 'pay', 'cut'], '연봉 삭감 반응'], ['of_pay_peer', ['name', 'peer', 'gap'], '다른 직원의 파격 인상을 본 직원'], ['of_pay_ask', ['name', 'peer', 'pay'], '형평성을 이유로 인상 요구'], ['of_pay_warn', ['name', 'peer', 'mult'], '비서실장의 보수 경고']]) MM.cxDeclare(k, { bound: 'event', vars: v.concat(['zeal', 'doubt', 'slack']), desc: d }); }
    MM.cxEmit(G, on, { bind: { key: 'of:' + s.id, name: s.name, src: 'office' }, code: 'chief', vars, imp: 2, inst }); };
  MM.ofSetPay = function (G, id, pay) { const O = st(G), s = O.staff.find(x => x.id === id); if (!s) return no('찾을 수 없는 직원입니다.'); pay = rnd((+pay || 0) / 1e5) * 1e5; if (!(pay >= 1e6)) return no('연봉은 100만원 이상으로 정하세요.'); if (pay === s.pay) return no('지금 연봉과 같습니다.');
    const from = s.pay, mkt = payOf(s.role, s.sk), mult = pay / mkt, up = pay > from, ch = chief(O), d = G.M.day, msg = []; s.pay = pay;
    if (s.ask && pay >= s.ask.pay) delete s.ask;
    if (up) { s.raise++; const jump = pay / from;
      if (mult >= MM.OF_PAY_X.big || jump >= 2) {   /* 파격: 성향별로 갈린다 — 원칙형 의심 · 정서형 열의 · 실리형 해이. 완벽한 비서는 늘 열의 */
        const k = s.trait === 'PERFECT_SECRETARY' ? 'zeal' : ['doubt', 'zeal', 'slack'][s.tone || 0]; s.eff = { k, until: d + 126, mult: +mult.toFixed(1) };
        if (k === 'zeal') { s.sat = clamp(s.sat + 25, 0, 100); s.trust = clamp(s.trust + 20, 0, 100); msg.push('감격해서 더 열심히 일합니다 (반년간 명령 기간 −20% · 실패 −40% · 이직 제안 무시)'); }
        else if (k === 'doubt') { s.sat = clamp(s.sat + 10, 0, 100); s.trust = clamp(s.trust - 10, 0, 100); msg.push('이유를 의심합니다 (신뢰 −10, 석 달 뒤 의심이 풀리면 신뢰 회복)'); s.eff.until = d + 63; }
        else { s.sat = clamp(s.sat + 30, 0, 100); msg.push('만족했지만 느슨해졌습니다 (반년간 명령 기간 +30% · 실패 +50%)'); }
        ev(G, 'of.pay', s, { from, to: pay, mult: +mult.toFixed(2), react: k }); cx(G, 'of_pay_up', s, { name: s.name, pay: big(pay) + '원', mult: mult.toFixed(1) + '배', [k]: 1 }, 'pay:' + s.id + ':' + d);
        /* 다른 직원: 차이만큼 질투 · 능력 55 이상은 형평성 인상 요구(6주) */
        for (const o of O.staff) { if (o === s || o.leave) continue; const om = o.pay / payOf(o.role, o.sk); if (om >= mult * 0.7) continue; const gap = mult / Math.max(0.3, om);
          o.sat = clamp(o.sat - Math.min(15, 4 * Math.log2(gap)), 0, 100); ev(G, 'of.pay.peer', o, { peer: s.name, gap: +gap.toFixed(1) });
          if (o.sk >= 55 && !o.ask) { o.ask = { pay: rnd(o.pay * 1.25 / 1e5) * 1e5, until: d + 42, peer: s.name }; ev(G, 'of.pay.ask', o, { peer: s.name, pay: o.ask.pay }); cx(G, 'of_pay_ask', o, { name: o.name, peer: s.name, pay: big(o.ask.pay) + '원' }, 'ask:' + o.id + ':' + d); msg.push(`${o.name}이(가) 형평성을 이유로 ${big(o.ask.pay)}원을 요구합니다`); }
          else cx(G, 'of_pay_peer', o, { name: o.name, peer: s.name, gap: gap.toFixed(1) + '배' }, 'peer:' + o.id + ':' + d); }
        if (ch && ch !== s && mult >= MM.OF_PAY_X.warn) { ev(G, 'of.pay.warn', ch, { peer: s.name, mult: +mult.toFixed(1), cost: O.staff.reduce((t, x) => t + x.pay, 0) }); cx(G, 'of_pay_warn', ch, { name: ch.name, peer: s.name, mult: mult.toFixed(1) + '배' }, 'warn:' + s.id + ':' + d); msg.push(`비서실장 ${ch.name}: 시장 연봉의 ${mult.toFixed(1)}배라 내부 형평성이 무너질 수 있다고 경고합니다`); }
      } else { s.sat = clamp(s.sat + Math.min(15, (jump - 1) * 100), 0, 100); s.trust = clamp(s.trust + 3, 0, 100); ev(G, 'of.pay', s, { from, to: pay, mult: +mult.toFixed(2), react: 'ok' }); }
      if (s.offer && pay >= s.offer.pay) { delete s.offer; msg.push('이직 제안을 거절하고 남습니다'); }
    } else { const cut = 1 - pay / from; s.sat = clamp(s.sat - cut * 80, 0, 100); s.trust = clamp(s.trust - 15, 0, 100); if (s.eff) delete s.eff; ev(G, 'of.pay', s, { from, to: pay, mult: +mult.toFixed(2), react: 'cut' }); cx(G, 'of_pay_cut', s, { name: s.name, pay: big(pay) + '원', cut: Math.round(cut * 100) + '%' }, 'cut:' + s.id + ':' + d);
      msg.push(s.sat < 30 ? '크게 실망했습니다 — 사직할 수 있습니다' : '불만이 생겼습니다'); }
    const ann = O.staff.reduce((t, x) => t + x.pay, 0), liq = MM.availCash ? MM.availCash(G.P, G.M) : G.P.cash; if (ann / 12 * 3 > liq) msg.push(`비서실 급여가 연 ${big(ann)}원 — 지금 현금으로 석 달을 못 버팁니다`);
    chron(G, `${s.name} 연봉 ${big(from)}원 → ${big(pay)}원 (시장의 ${mult.toFixed(1)}배)`); return ok(`${s.name}의 연봉을 ${big(pay)}원으로 정했습니다${msg.length ? ' — ' + msg.join(' · ') : ''}`); };
  /* 달마다: 반응 효과 만료 · 형평성 요구 기한 */
  function payMonth(G, O, s, out) { const d = G.M.day;
    if (s.eff && d >= s.eff.until) { if (s.eff.k === 'doubt') s.trust = clamp(s.trust + 12, 0, 100); delete s.eff; }
    if (s.ask && d >= s.ask.until) { if (s.pay < s.ask.pay) { s.sat = clamp(s.sat - 15, 0, 100); s.trust = clamp(s.trust - 10, 0, 100); ev(G, 'of.pay.ask.miss', s, { peer: s.ask.peer }); out.push({ t: 'warn', k: 'office', m: `${s.name}의 형평성 인상 요구를 들어주지 않았습니다 — 만족도가 떨어졌습니다` }); } delete s.ask; } }
  MM.ofMatch = function (G, id) { const O = st(G), s = O.staff.find(x => x.id === id); if (!s || !s.offer) return no('이직 제안이 없습니다.'); s.pay = s.offer.pay; s.sat = clamp(s.sat + 10, 0, 100); s.trust = clamp(s.trust + 8, 0, 100); chron(G, `${s.name}, 이직 제안을 받았지만 연봉을 맞춰 줘서 남음 (연봉 ${big(s.pay)}원)`); delete s.offer; return ok(`${s.name}의 연봉을 ${big(s.pay)}원으로 맞췄습니다 — 남습니다`); };
  MM.ofLetGo = function (G, id) { const O = st(G), s = O.staff.find(x => x.id === id); if (!s || !s.offer) return no('이직 제안이 없습니다.'); const nm = s.name; depart(G, s, `${s.offer.who}(으)로 이직`); return ok(`${nm}을(를) 보냈습니다`); };
  function depart(G, s, why, out) { const O = st(G); if (s.role === 'guard' || s.role === 'gchief') O.gsync = 1; ev(G, 'of.depart', s, { why }); for (const c of O.cmds) if (active(c) && c.by === s.id) { c.st = 'cancel'; c.log.push({ d: G.M.day, m: '담당자 퇴사로 취소' }); } O.staff = O.staff.filter(x => x !== s); const m = `${T().roles[s.role].ko} ${s.name} 퇴사 — ${why}`; chron(G, m); if (out) out.push({ t: 'bad', k: 'office', m }); }

  /* ═════════ 명령 ═════════ 접수 → 배정 → 조사 → (협상) → (승인 대기) → 실행 → 완료/실패 */
  const pickStaff = (O, k, want) => { const C = MM.OF_CMDS[k], free = O.staff.filter(s => !s.leave && C.roles.includes(s.role) && loadOf(O, s) < capOf(O, s)); if (want) return free.find(s => s.id === want) || null;
    return free.sort((a, b) => (C.roles.indexOf(a.role) - C.roles.indexOf(b.role)) || (b.sk - a.sk))[0] || null; };
  MM.ofCanRun = function (G, k) { const O = st(G), C = MM.OF_CMDS[k]; if (!C) return { ok: false, why: '없는 명령' }; const who = O.staff.filter(s => C.roles.includes(s.role)); if (!who.length) return { ok: false, why: `${C.roles.map(r => T().roles[r].ko).join(' 또는 ')} 필요` };
    if (!pickStaff(O, k)) return { ok: false, why: '맡을 사람이 모두 바쁨' }; if ((k === 'LUX_BUY' || k === 'AUCTION') && !G.P.lx) return { ok: false, why: 'LIFE를 먼저 시작해야 함' }; if (k === 'MA_SCAN' && !MM.ensureBiz(G.P).cos.some(c => c.owner === 'me' && !c.dead)) return { ok: false, why: '인수 주체가 될 내 회사가 있어야 함' };
    if ((k === 'PROF_SCOUT' || k === 'PATENT_SCAN') && !G.P.ac) return { ok: false, why: '대학(ACADEMY)을 먼저 세워야 함' }; if (k === 'GOV_CHECK' && !MM.ensureBiz(G.P).cos.some(c => c.owner === 'me' && !c.dead && c.listed)) return { ok: false, why: '상장한 내 회사가 있어야 함' }; return { ok: true, who }; };
  MM.ofOrder = function (G, k, o) { o = o || {}; const O = st(G), C = MM.OF_CMDS[k]; if (!C) return no('없는 명령입니다.'); const can = MM.ofCanRun(G, k); if (!can.ok) return no(`지금은 맡길 수 없습니다 — ${can.why}.`);
    const budget = C.budget ? rnd(+o.budget || 0) : 0; if (C.budget && !(budget > 0)) return no('예산을 정하세요.'); const ch = chief(O), s = pickStaff(O, k, ch ? null : o.by); if (!s) return no('맡을 사람이 없습니다.');
    let days = C.days * (1.5 - s.sk / 100); if (has(O, s, 'PERFECT_SECRETARY') || (ch && ch.trait === 'PERFECT_SECRETARY')) days *= 0.7; if (ch) days *= 0.9; const lr = lvRaw(O); days *= lr >= 3 ? 0.9 : lr >= 1 ? 0.95 : 1; days *= effK(s) === 'zeal' ? 0.8 : effK(s) === 'slack' ? 1.3 : 1; days = Math.max(2, rnd(days));
    O.seq++; const c = { id: 'C' + O.seq, k, st: 'recv', by: s.id, who: s.name, d0: G.M.day, due: G.M.day + days, budget, opt: { cat: o.cat || '', ask: !!o.ask, lot: o.lot == null ? null : +o.lot, ltv: clamp(+o.ltv || 0, 0, 0.6) }, log: [{ d: G.M.day, m: `${T().cmds[k].ko} 접수${budget ? ` · 예산 ${big(budget)}원` : ''}` }], res: null };
    c.log.push({ d: G.M.day, m: `${ch && ch !== s ? `비서실장 ${ch.name}이(가) ` : ''}${s.name}에게 배정 · 예상 ${days}거래일` }); c.st = 'assign'; O.cmds.push(c); while (O.cmds.filter(x => !active(x)).length > 30) O.cmds.splice(O.cmds.findIndex(x => !active(x)), 1);
    return ok(`${T().cmds[k].ko} — ${s.name}에게 맡겼습니다 (약 ${days}거래일)`); };
  MM.ofCancel = function (G, id) { const c = st(G).cmds.find(x => x.id === id); if (!c || !active(c)) return no('취소할 수 없는 명령입니다.'); c.st = 'cancel'; c.log.push({ d: G.M.day, m: '회장 지시로 취소' }); return ok('명령을 취소했습니다'); };
  MM.ofRules = function (G, auto) { const O = st(G); if (!chief(O) && +auto > 0) return no('자동 결재는 수석 비서실장이 있어야 쓸 수 있습니다.'); O.rules.auto = Math.max(0, rnd(+auto || 0)); return ok(O.rules.auto ? `${big(O.rules.auto)}원 이하 구매는 비서실장이 바로 결재합니다` : '모든 구매를 직접 결재합니다'); };

  /* 실패 확률: 능력이 낮을수록 높다. CRISIS MANAGER 비서실장이 있으면 절반 */
  const failP = (O, s) => clamp((1 - s.sk / 100) * 0.3, 0.01, 0.3) * (anyTrait(O, 'CRISIS_MANAGER') ? 0.5 : 1) * (effK(s) === 'zeal' ? 0.6 : effK(s) === 'slack' ? 1.5 : 1);
  const R_ = (G, c, tag) => MM.rng(h32(G.M.seed, 'ofx', c.id, tag || ''));

  /* 조사 결과를 만든다 — 실제 게임 상태에서 읽는다 */
  function plan(G, c, s) { const O = st(G), { M, P } = G, R = R_(G, c), k = c.k;
    R.u(); if (R.chance(failP(O, s)) && k !== 'FIN_REPORT') return { fail: `조사가 성과 없이 끝났습니다 — 담당자 능력 ${rnd(s.sk)} (능력이 낮을수록 자주 실패)` };
    if (k === 'FIN_REPORT') { const w = MM.wealth(P, M), b = P.lx && MM.lxBudget ? MM.lxBudget(G) : null, cost = O.staff.reduce((t, x) => t + x.pay, 0) / 12, parts = [['금융 자산', w.fin], ['개인 자산', (w.life || 0) + (w.lx || 0)], ['사업 지분', (w.biz || 0) + (w.hold || 0) + (w.priv || 0)]], tot = w.total || 1;
      const rows = parts.map(([n, v]) => [n, v, v / tot]), warn = has(O, s, 'CAPITAL_STEWARD') ? rows.filter(r => r[2] > 0.7).map(r => `${r[0]}에 ${(r[2] * 100).toFixed(0)}%가 몰려 있습니다`) : [];
      return { rep: { tot: w.total, rows, life: b ? b.out : 0, office: cost, warn } }; }
    if (k === 'LUX_BUY') { const L = P.lx, ownd = new Set(L.items.map(i => i.sku)), list = MM.lxShop(G).filter(r => r.price <= c.budget && r.left !== 0 && !ownd.has(r.x.sku) && r.x.kind !== 'use' && (!c.opt.cat || r.x.cat === c.opt.cat)).sort((a, b) => (b.x.grade - a.x.grade) || (b.price - a.price));
      if (!list.length) return { fail: '예산 안에서 아직 안 가진 상품이 없습니다' }; const r = list[0]; return { buy: { sku: r.x.sku, name: `${r.x.brand} ${r.x.name}`, price: r.price, grade: r.x.grade } }; }
    if (k === 'AUCTION') { const L = P.lx, A = L.auc && L.auc.lots || []; const idx = c.opt.lot != null ? [c.opt.lot] : A.map((l, i) => i); const cands = idx.map(i => ({ i, l: A[i] })).filter(o => o.l && !o.l.st && o.l.n < 2 && o.l.est * 0.8 <= c.budget).sort((a, b) => b.l.est - a.l.est);
      if (!cands.length) return { fail: '이번 분기 경매에 예산으로 응찰할 만한 물건이 없습니다' }; const o = cands[0], x = (MM.LX_ITEMS || []).find(i => i.sku === o.l.sku) || {}, err = 0.35 * (1 - s.sk / 100) * (has(O, s, 'ART_CONNOISSEUR') ? 0.5 : 1), guess = o.l.res * (1 + err * (2 * R.u() - 1));
      return { bid: { i: o.i, sku: o.l.sku, name: `${x.brand || ''} ${x.name || o.l.sku}`.trim(), est: o.l.est, guess: rnd(guess), b1: Math.min(c.budget, rnd(guess * 0.97 / 1e5) * 1e5), b2: Math.min(c.budget, rnd(guess * (has(O, s, 'ELITE_NEGOTIATOR') ? 1.06 : 1.12) / 1e5) * 1e5) }, price: Math.min(c.budget, rnd(guess * 1.12)) }; }
    if (k === 'RE_SCOUT') { const all = MM.reList(G).filter(r => !r.l.st), seen = Math.min(all.length, rnd(all.length * (0.4 + 0.5 * s.sk / 100) * (has(O, s, 'DISCREET_ADVISOR') ? 2 : 1))) || 1, look = all.slice().sort((a, b) => h32(c.id, a.i) - h32(c.id, b.i)).slice(0, seen);
      const fit = look.filter(r => r.l.ask * (1 - c.opt.ltv) + r.fee <= c.budget).sort((a, b) => b.yld - a.yld); if (!fit.length) return { fail: `매물 ${seen}건을 봤지만 예산 안에서 살 수 있는 건물이 없습니다` }; const r = fit[0];
      return { re: { i: r.i, name: `${r.rg.ko} ${r.t.ko}`, ask: r.l.ask, yld: r.yld, fee: r.fee, seen }, price: r.l.ask * (1 - c.opt.ltv) + r.fee }; }
    if (k === 'INVEST_SCAN') { const rs = Object.keys(M.assets).filter(sym => M.assets[sym].cls === 'stock' && M.assets[sym].active !== false).map(sym => ({ sym, r: MM.ratios(M, sym) })).filter(o => o.r && o.r.per > 0 && isFinite(o.r.per)); if (!rs.length) return { fail: '분석할 상장 주식이 없습니다' };
      const pers = rs.map(o => o.r.per).sort((a, b) => a - b), med = pers[Math.floor(pers.length / 2)], noise = (1 - s.sk / 100) * 0.6, n = 3 + (has(O, s, 'CAPITAL_STEWARD') ? 2 : 0);
      const picks = rs.filter(o => o.r.per < med * 0.85 && o.r.growth > 0 && o.r.ni > 0).map(o => ({ o, sc: (med / o.r.per) * (1 + o.r.roe) * (1 + noise * (2 * R.u() - 1)) })).sort((a, b) => b.sc - a.sc).slice(0, n).map(({ o }) => ({ sym: o.sym, ko: M.assets[o.sym].ko, per: o.r.per, roe: o.r.roe, growth: o.r.growth }));
      return picks.length ? { scan: { med, picks } } : { fail: '조건에 맞는 주식이 없습니다 (시장 평균보다 싸면서 흑자·성장)' }; }
    if (k === 'BIZ_SCAN') { const list = (MM.SB_TYPES || []).filter(t => t.capex <= c.budget).map(t => { const m = t.rev * (1 - t.cogs) - t.labor - t.rent; return { k: t.k, ko: t.ko, capex: t.capex, mon: rnd(m), pay: m > 0 ? t.capex / m : Infinity, risk: t.risk }; }).sort((a, b) => a.pay - b.pay);
      return list.length ? { biz: list.slice(0, 5) } : { fail: '예산으로 열 수 있는 업종이 없습니다' }; }
    if (k === 'TALENT') { const mineCo = new Set(MM.ensureBiz(P).cos.filter(x => x.owner === 'me').map(x => x.id)), pool = MM.talents(P).filter(t => !t.gone && t.known < 2 && !(t.emp && mineCo.has(t.emp.cid)));   /* 통합 검토(8.5.1): emp.who는 없는 필드라 내 회사 직원이 걸러지지 않았다 — 소속 회사 id로 거른다 */ if (!pool.length) return { fail: '조사할 인재가 없습니다' }; const gs = has(O, s, 'GENIUS_SCOUT'), noise = (1 - s.sk / 100) * 30 * (gs ? 0.5 : 1);
      const pick = pool.map(t => ({ t, sc: t.pot + noise * (2 * R.u() - 1) })).sort((a, b) => b.sc - a.sc).slice(0, (gs ? 3 : 2) + (MM.facFx ? MM.facFx(G, 'scout') : 0))   /* 3차: 연회장 */.map(o => o.t); return { tal: pick.map(t => t.id) }; }
    if (k === 'MA_SCAN') { const list = MM.maList ? MM.maList(G) : []; const top = list.filter(x => (x.t === 'co' || x.t === 'npc') && x.val > 0 && !x.sick)   /* 2차: 1차는 'co'만 보아 시장의 기존 경쟁사(npc)를 빠뜨렸다 */.sort((a, b) => (b.rev || 0) / (b.val || 1) - (a.rev || 0) / (a.val || 1)).slice(0, 5).map(x => ({ name: x.name, mk: x.mk, who: x.who, val: x.val, rev: x.rev, exact: x.exact }));
      return top.length ? { ma: top } : { fail: list.length ? '건강한 인수 대상이 없습니다' : '인수 주체가 될 내 회사가 없거나 대상이 없습니다' }; }
    if (k === 'PROF_SCOUT') { const A = P.ac, net = has(O, s, 'ACADEMIC_NETWORK'), noise = net ? 0 : (1 - s.sk / 100) * 25, cs = (MM.acProfCands(G) || []).filter(o => !o.full && o.pay <= c.budget && o.pay <= A.fund);
      if (!cs.length) return { fail: (MM.acProfCands(G) || []).length ? '연봉 예산(또는 대학 기금) 안에서 모실 교수 후보가 없습니다' : '교수 후보가 없습니다 — 조사된 인재만 후보가 됩니다 (인재 스카우터에게 먼저 맡기세요)' };
      const pick = cs.map(o => ({ o, sc: MM.acAb(o.t) + noise * (2 * R.u() - 1) })).sort((a, b) => b.sc - a.sc), o = pick[0].o; return { prof: { id: o.t.id, name: o.t.name, field: o.t.field, ab: rnd(MM.acAb(o.t)), pay: o.pay, grant: o.grant, more: pick.slice(1, net ? 4 : 2).map(x => x.o.t.name) }, price: o.pay }; }
    if (k === 'PATENT_SCAN') { const A = P.ac, err = (1 - s.sk / 100) * 0.4 * (has(O, s, 'ACADEMIC_NETWORK') ? 0.5 : 1), pats = (A.pats || []).filter(p => p.st === 'new'); if (!pats.length) return { fail: '기술 이전을 추진할 새 특허가 대학에 없습니다' };
      const list = pats.map(p => ({ id: p.id, name: `${((MM.AC_DEPTS || {})[p.dk] || {}).ko || ''} 특허 #${p.id}`.trim(), est: p.val > 0 ? rnd(p.val * (1 + err * (2 * R.u() - 1))) : R.chance(err) ? rnd(R.u() * 5e8) : 0 })).sort((a, b) => b.est - a.est).slice(0, 4); if (!(list[0].est > 0)) return { fail: `새 특허 ${pats.length}건을 봤지만 사 갈 기업이 없어 보입니다` };
      return { tt: { list, id: list[0].id, name: list[0].name }, price: 2e8 }; }
    if (k === 'GOV_CHECK') { const sharp = has(O, s, 'BOARDROOM_SHADOW'), err = sharp ? 0 : (1 - s.sk / 100) * 0.15, rows = MM.ensureBiz(P).cos.filter(x => x.owner === 'me' && !x.dead && x.listed).map(x => MM.govView(G, x.id)).filter(Boolean).map(v => v.ctr ? { name: v.c.name, ctr: 1, left: v.left } : { name: v.c.name, mine: v.s.f, sup: clamp(v.sup + err * (2 * R.u() - 1), 0, 1), left: v.left, lock: v.lock });
      return rows.length ? { gov: { rows, exact: sharp, warn: rows.filter(r => !r.ctr && r.sup < 0.55).map(r => r.name) } } : { fail: '점검할 상장 회사가 없습니다' }; }
    return { fail: '처리할 수 없는 명령' }; }

  /* 실행: 돈이 나가는 명령은 실제 함수를 부른다. 실패하면 그 이유가 결과가 된다 */
  function execute(G, c, s) { const r = c.plan; if (r.buy) { const x = MM.lxBuy(G, r.buy.sku); return x.ok ? { ok: 1, m: `${r.buy.name} 구매 — ${big(r.buy.price)}원` } : { ok: 0, m: x.msg }; }
    if (r.bid) { const b = r.bid; let x = MM.lxBid(G, b.i, b.b1); if (x.ok && x.st !== 'reject') return { ok: 1, m: `${b.name} 낙찰 — ${big(b.b1)}원 (추정가 ${big(b.est)}원)` }; if (!x.ok) return { ok: 0, m: x.msg };
      if (b.b2 <= b.b1) return { ok: 0, m: `${b.name}: ${big(b.b1)}원에 떨어졌고 예산이 남지 않아 다시 응찰하지 않았습니다` }; x = MM.lxBid(G, b.i, b.b2); if (x.ok && x.st !== 'reject') return { ok: 1, m: `${b.name} 낙찰 — 두 번째 응찰 ${big(b.b2)}원 (추정가 ${big(b.est)}원)` }; return { ok: 0, m: `${b.name}: ${big(b.b1)}원, ${big(b.b2)}원 모두 낙찰가에 못 미쳤습니다` }; }
    if (r.re) { const x = MM.reBuy(G, r.re.i, c.opt.ltv); return x.ok ? { ok: 1, m: `${r.re.name} 매입 — 호가 ${big(r.re.ask)}원, 예상 수익률 ${(r.re.yld * 100).toFixed(1)}%` } : { ok: 0, m: x.msg }; }
    if (r.prof) { const x = MM.acProfHire(G, r.prof.id); return x.ok ? { ok: 1, m: `${r.prof.name} 교수 임용 — 연봉 ${big(r.prof.pay)}원 (대학 기금)` } : { ok: 0, m: x.msg }; }
    if (r.tt) { const x = MM.acTransfer(G, r.tt.id); return x.ok ? { ok: 1, m: `${r.tt.name}: ${x.msg}` } : { ok: 0, m: x.msg }; }
    if (r.tal) { const n = []; for (const id of r.tal) { const t = MM.talById(G.P, id); if (!t || t.gone) continue; t.known = Math.max(t.known, s.sk >= 70 || has(st(G), s, 'GENIUS_SCOUT') ? 2 : 1); (t.hist = t.hist || []).push({ d: G.M.day, x: `${s.name}(개인 스카우터)이 조사` }); n.push(`${t.name}(잠재력 ${t.known >= 2 ? t.pot : '?'})`); } return n.length ? { ok: 1, m: `정밀 조사: ${n.join(', ')}` } : { ok: 0, m: '조사 사이에 인재가 사라졌습니다' }; }
    return { ok: 1, m: '보고서 제출' }; }
  const spends = c => !!(c.plan && (c.plan.buy || c.plan.bid || c.plan.re || c.plan.prof || c.plan.tt));
  const costOf = c => c.plan.buy ? c.plan.buy.price : c.plan.price || 0;
  const ev = (G, kind, s, data) => { if (MM.icEvent) MM.icEvent(G, kind, s ? { src: 'office', key: s.id, name: s.name, role: s.role } : null, data); };   /* 5차: 사건 기록(메신저·대사 엔진이 읽음) — 문장은 넣지 않는다 */
  function finish(G, c, s, res, out) { ev(G, res.ok ? 'of.cmd.done' : 'of.cmd.fail', s, { cmd: c.id, k: c.k, res: res.m }); const O = st(G); c.st = res.ok ? 'done' : 'fail'; c.res = res.m; c.end = G.M.day; c.log.push({ d: G.M.day, m: res.m }); if (s) { if (res.ok) { s.done++; s.trust = clamp(s.trust + 2, 0, 100); s.sk = Math.min(s.pot, s.sk + 0.3); } else s.fail++; c.say = line(G, s, res.ok ? 'done' : 'fail'); }
    out.push({ t: res.ok ? 'ok' : 'bad', k: 'office', m: `비서실 · ${T().cmds[c.k].ko}: ${res.m}` }); }
  MM.ofApprove = function (G, id, yes) { const O = st(G), c = O.cmds.find(x => x.id === id); if (!c || c.st !== 'wait') return no('승인 대기 중인 명령이 아닙니다.'); const s = O.staff.find(x => x.id === c.by), out = [];
    if (!yes) { c.st = 'done'; c.res = '회장이 반려 — 구매하지 않음'; c.end = G.M.day; c.log.push({ d: G.M.day, m: c.res }); return ok('반려했습니다'); }
    c.st = 'exec'; c.log.push({ d: G.M.day, m: '회장 승인' }); finish(G, c, s, execute(G, c, s || { sk: 50, name: '비서실' }), out); return c.st === 'done' ? ok(out[0].m) : no(out[0].m); };

  function step(G, out) { const O = st(G), d = G.M.day, ch = chief(O);
    for (const c of O.cmds) { if (!active(c)) continue; const s = O.staff.find(x => x.id === c.by); if (!s) { c.st = 'cancel'; continue; }
      const span = Math.max(1, c.due - c.d0), p = (d - c.d0) / span;
      if (c.st === 'assign' && p > 0) { c.st = 'research'; c.log.push({ d, m: '조사 시작' }); }
      if (c.st === 'research' && p >= 0.7 && MM.OF_CMDS[c.k].spend) { c.st = 'nego'; c.log.push({ d, m: '후보 확정 · 조건 확인' }); }
      if ((c.st === 'research' || c.st === 'nego') && d >= c.due) { c.plan = plan(G, c, s); if (c.plan.fail) { finish(G, c, s, { ok: 0, m: c.plan.fail }, out); continue; }
        if (!spends(c)) { finish(G, c, s, execute(G, c, s), out); continue; }
        const cost = costOf(c), auto = ch && !c.opt.ask && cost <= O.rules.auto; if (auto) { c.log.push({ d, m: `비서실장 ${ch.name} 결재 (위임 한도 ${big(O.rules.auto)}원 이내)` }); c.st = 'exec'; finish(G, c, s, execute(G, c, s), out); }
        else { c.st = 'wait'; c.wait = d; ev(G, 'of.cmd.wait', s, { cmd: c.id, k: c.k, cost }); c.say = line(G, s, 'wait'); c.log.push({ d, m: `승인 대기 — ${big(cost)}원` }); out.push({ t: 'warn', k: 'office', pause: 1, m: `비서실 · ${T().cmds[c.k].ko}: 결재가 필요합니다 (${big(cost)}원)` }); } }
      if (c.st === 'wait' && d - c.wait > MON) { c.st = 'fail'; c.res = '결재가 한 달 넘게 없어 기회가 지나갔습니다'; c.end = d; c.say = ''; c.log.push({ d, m: c.res }); } } }

  /* ═════════ 월말: 급여 · 만족도 · 이직 제안 · 퇴사 · 정기 보고 ═════════ */
  /* 8차: 경호 인력의 보호 수준 → 위협 엔진(js/threat.js MM.riskGuard). 경호원 1명당 신변 보호 +(능력/80)×15%(최대 4명), 경호실장은 신변 +20%×능력/80 · 직원 검증(내부자) +30%×능력/80. 사람이 없으면 지운다 */
  MM.ofGuardSync = function (G) { if (!MM.riskGuard) return null; const O = G.P.office, L = O ? O.staff.filter(s => !s.leave && (s.role === 'guard' || s.role === 'gchief')) : []; if (!L.length) { MM.riskGuard(G, 'guard', null); return null; }
    const gs = L.filter(s => s.role === 'guard').sort((a, b) => b.sk - a.sk).slice(0, 4), gc = L.find(s => s.role === 'gchief'), lv = { person: clamp(gs.reduce((t, s) => t + 0.15 * s.sk / 80, 0) + (gc ? 0.2 * gc.sk / 80 : 0), 0, 0.85), staff: gc ? clamp(0.3 * gc.sk / 80, 0, 0.5) : 0 };
    MM.riskGuard(G, 'guard', lv); return lv; };
  function month(G, out) { const O = st(G), { M, P } = G, m = Math.floor((M.day - O.d0) / MON), R = MM.rng(h32(M.seed, 'ofm', m)); if (!O.staff.length) return; if (O.staff.some(s => s.role === 'guard' || s.role === 'gchief') || (G.P.risk && G.P.risk.ext && G.P.risk.ext.guard)) MM.ofGuardSync(G);
    const total = O.staff.reduce((t, s) => t + rnd(s.pay / 12), 0), paid = MM.availCash(P, M) >= total; if (paid) spend(G, total, `${m}월차 급여 ${O.staff.length}명`);
    else { out.push({ t: 'bad', k: 'office', pause: 1, m: `비서실 급여 ${big(total)}원을 내지 못했습니다 — 직원 만족도가 크게 떨어집니다` }); chron(G, `급여 체불 (${big(total)}원)`); }
    const done = O.cmds.filter(c => c.end > M.day - MON), mine = s => O.cmds.filter(c => c.by === s.id && c.d0 > M.day - MON).length;
    const housed = new Set(O.staff.slice(0, MM.facFx ? MM.facFx(G, 'staff') : 0).map(s => s.id));   /* 3차: 게스트하우스에 묵는 직원 */
    for (const s of O.staff.slice()) { if (!paid) { s.sat -= 25; s.trust -= 10; } if (housed.has(s.id)) s.sat += 2; const n = mine(s), cap = capOf(O, s); s.sat += n > cap * 3 ? -8 : n === 0 ? -1 : 1; s.sat += (70 - s.sat) * 0.05; s.sat = clamp(s.sat, 0, 100); s.trust = clamp(s.trust, 0, 100); s.age += 1 / 12;
      if (s.leave && M.day >= s.leave) { depart(G, s, s.why || '사직'); out.push({ t: 'bad', k: 'office', m: `${T().roles[s.role].ko} ${s.name}이(가) 떠났습니다 — ${s.why || '사직'}` }); continue; }
      if (s.offer && M.day >= s.offer.until) { depart(G, s, `${s.offer.who}(으)로 이직`, out); continue; }
      if (!s.leave && s.sat < 30) { s.leave = M.day + MON; s.why = '처우 불만으로 사직'; out.push({ t: 'bad', k: 'office', pause: 1, m: `${s.name}이(가) 사직서를 냈습니다 (만족도 ${rnd(s.sat)}) — 한 달 안에 연봉을 올리면 붙잡을 수 있습니다` }); }
      else if (!s.leave && !s.offer && s.sk >= 67 && R.chance((housed.has(s.id) ? 0.02 : 0.04) * (effK(s) === 'zeal' ? 0 : effK(s) === 'slack' ? 1.5 : 1))) { const who = ['다른 재벌가 비서실', '외국계 패밀리오피스', '라이벌 회장 측근', '대형 자산운용사'][Math.floor(R.u() * 4)]; s.offer = { who, pay: rnd(s.pay * (1.25 + 0.2 * R.u()) / 1e5) * 1e5, until: M.day + MON }; ev(G, 'of.offer', s, { who, pay: s.offer.pay }); out.push({ t: 'warn', k: 'office', pause: 1, m: `${s.name}에게 ${who}의 이직 제안 — 연봉 ${big(s.offer.pay)}원. 한 달 안에 맞춰 주지 않으면 떠납니다` }); chron(G, `${s.name}, ${who}에서 이직 제안 받음`); }
      payMonth(G, O, s, out);
      if (s.age >= 65 && !s.leave) { s.leave = M.day + MON; s.why = '정년 은퇴'; chron(G, `${s.name} 은퇴 예정 (근속 ${((M.day - s.d) / 252).toFixed(1)}년)`); }
      if (s.leave && s.sat >= 45 && s.why === '처우 불만으로 사직') { delete s.leave; delete s.why; chron(G, `${s.name}, 사직을 철회함`); } }
    /* 집사: 개인 주거의 관리비·유지비(LIFE 가계부의 keep · fee)를 줄인다 — 줄인 만큼 개인 현금으로 돌려받는다 */
    let saved = 0; const bud = P.lx && MM.lxBudget ? MM.lxBudget(G) : null; if (bud) for (const s of O.staff.filter(x => x.role === 'butler' && !x.leave)) { const base = Math.max(0, (bud.keep || 0) - (bud.fac || 0) + (bud.facSave || 0) + (bud.fee || 0))   /* 3차: 시설 유지비는 js/mansion.js가 시설별로 깎는다 — 여기서 빼서 두 번 깎지 않는다 */, sv = rnd(base * (0.04 + 0.08 * s.sk / 100) * (s.trait === 'MASTER_BUTLER' ? 2 : 1)); if (sv > 0) { spend(G, -sv, `집사 ${s.name} 관리비 절감`); s.saved = (s.saved || 0) + sv; saved += sv; } }
    const rep = chief(O) || O.staff.find(s => s.role === 'sec' && !s.leave); if (rep) { const w = MM.wealth(P, M); O.reps.push({ d: M.day, by: rep.name, role: rep.role, say: line(G, rep, 'report'), nw: w.total, cost: total, paid, saved, n: O.staff.length, done: done.filter(c => c.st === 'done').length, fail: done.filter(c => c.st === 'fail').length, wait: O.cmds.filter(c => c.st === 'wait').length, low: O.staff.filter(s => s.sat < 45).map(s => s.name) }); if (O.reps.length > 36) O.reps.shift(); ev(G, 'of.report', rep, { d: M.day, n: O.staff.length, paid }); } }

  /* 비서실 등급 — 자산이 아니라 실제 인력 · 위임 · 업무 규모로 정한다. 5단계부터는 패밀리오피스(개발 예정) */
  MM.ofLevel = function (G) { const O = st(G), n = O.staff.length, ch = !!chief(O), wm = O.staff.some(s => s.role === 'wm'), cost = O.staff.reduce((t, s) => t + s.pay, 0), done = O.cmds.filter(c => c.st === 'done').length;
    const lv0 = n >= 6 && ch && wm && done >= 20 && O.rules.auto > 0 ? 4 : n >= 4 && ch && wm ? 3 : n >= 2 ? 2 : n >= 1 ? 1 : 0, lv = G.P.fo && G.P.fo.on ? 5 : lv0;   /* 4차: 패밀리오피스를 세우면 LV 5 (js/family.js) */
    const L = ['비서실 없음', '개인 비서', '소규모 수행팀', '비서실 · 자산관리팀', '전속 수행 조직', '패밀리오피스'], NX = ['직원 1명 고용', '직원 2명 이상', '비서실장 + 자산관리인 + 4명 이상', '6명 이상 · 완료 명령 20건 · 자동 결재 한도 설정', '패밀리오피스 설립 (PRIVATE OFFICE › FAMILY OFFICE)', '— 최고 단계'];
    return { lv, ko: L[lv], next: NX[lv], cost, done, n }; };
  /* 8차(QA-14): 다음 등급까지 조건별 진행도 · 예상 기간 · 보상 */
  MM.OF_LV_REWARD = ['', '명령 기간 −5% · 월간 보고', '직원마다 동시 명령 +1', '명령 기간 −10% · 역할별 채용 후보 3명', '자동 결재 · 패밀리오피스 설립 자격', '개인 자산운용 위임'];
  MM.ofProgress = function (G) { const O = st(G), L = MM.ofLevel(G), lv = lvRaw(O), n = O.staff.length, ch = !!chief(O), wm = O.staff.some(s => s.role === 'wm'), done = O.cmds.filter(c => c.st === 'done').length;
    const C = [[{ k: '직원', cur: n, need: 1 }], [{ k: '직원', cur: n, need: 2 }], [{ k: '직원', cur: n, need: 4 }, { k: '비서실장', cur: ch ? 1 : 0, need: 1 }, { k: '자산관리인', cur: wm ? 1 : 0, need: 1 }], [{ k: '직원', cur: n, need: 6 }, { k: '완료 명령', cur: done, need: 20 }, { k: '자동 결재 한도', cur: O.rules.auto > 0 ? 1 : 0, need: 1 }], [{ k: '패밀리오피스 설립', cur: G.P.fo && G.P.fo.on ? 1 : 0, need: 1 }], []][L.lv] || [];
    const recent = O.cmds.filter(c => c.st === 'done' && c.end > G.M.day - 63).length, left = C.reduce((t, c) => c.k === '완료 명령' ? t + Math.max(0, c.need - c.cur) : t, 0), eta = left ? (recent ? Math.ceil(left / recent * 63 / 21) : null) : 0;
    return { lv: L.lv, ko: L.ko, raw: lv, conds: C.map(c => Object.assign(c, { ok: c.cur >= c.need })), etaMonths: eta, now: MM.OF_LV_REWARD.slice(1, L.lv + 1).filter(Boolean), next: MM.OF_LV_REWARD[L.lv + 1] || null }; };
  MM.ofView = function (G) { const O = st(G); return { O, lv: MM.ofLevel(G), ch: chief(O), load: s => loadOf(O, s), cap: s => capOf(O, s), cost: O.staff.reduce((t, s) => t + s.pay, 0) / 12 }; };

  MM.ofAudit = function (G) { const O = G.P.office, e = []; if (!O) return e; const ids = new Set(); for (const s of O.staff) { if (ids.has(s.id)) e.push('직원 ID 중복 ' + s.id); ids.add(s.id); if (!(s.pay > 0)) e.push('급여 오류 ' + s.name); if (!(s.sat >= 0 && s.sat <= 100)) e.push('만족도 범위 ' + s.name); if (loadOf(O, s) > capOf(O, s)) e.push('업무 초과 배정 ' + s.name); }
    for (const c of O.cmds) if (active(c) && !ids.has(c.by)) e.push('담당자 없는 진행 명령 ' + c.id); const sum = O.led.reduce((t, x) => t + x.amt, 0) + (O.ledOld || 0); if (Math.abs(sum - O.paid) > O.led.length + 1) e.push(`비서실 장부 합계 불일치 ${sum} ≠ ${O.paid}`); if (O.staff.filter(s => s.role === 'chief').length > 1) e.push('비서실장 2명'); return e; };

  /* 개인 가계부(LIFE)에 비서실 급여를 보여 준다 — 실제 지급은 위 month()가 한다 */
  if (MM.lxBudget) { const b0 = MM.lxBudget; MM.lxBudget = function (G) { const r = b0.apply(this, arguments); if (r && G.P.office) r.office = rnd(G.P.office.staff.reduce((t, s) => t + s.pay, 0) / 12); return r; }; }

  const adv0 = MM.advance; MM.advance = function (G) { const res = adv0(G), { M, P } = G, O = P.office; if (O && O.gsync) { delete O.gsync; MM.ofGuardSync(G); } if (!O || (!O.staff.length && !O.cmds.some(active))) return res; const out = [];
    step(G, out); if (M.day > O.d0 && (M.day - O.d0) % MON === 0) month(G, out);
    if (out.length) { res.out.push(...out); if (out.some(e => e.pause)) res.pause = true; P.alerts = P.alerts.concat(out.filter(e => e.t !== 'ok').map(e => ({ d: M.day, t: e.t, m: e.m }))).slice(-40); } return res; };
})(typeof window !== 'undefined' ? window : globalThis);
