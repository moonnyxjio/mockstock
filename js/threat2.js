/* MARKET MASTERS — 위험 · 사건 II (THREAT & INCIDENT II, 8.6.38). js/threat.js 뒤에 읽는다.
   threat.js의 확장 자리(MM.RISK.hooks)와 내부 함수(MM._risk)만 쓴다. 난수는 위험 엔진의 것(MM._risk.rng)만 — 시장 난수를 건드리지 않는다. 위험이 꺼진 게임에서는 아무 일도 하지 않는다.
   1. 발생 조건: 유동자산 · 직원이 가진 권한 · 회사의 제품과 기술 · 사이가 나쁜 경쟁자 · 직원 신뢰 · 지난 사건의 뒤탈을 실제 상태에서 읽어 노출도에 곱한다
   2. 인물 연결: 사건의 당사자는 실제 인물 키(of:<비서실 직원> · rv:<라이벌> · tl:<인재>)와 공통 인물 ID(pid, HUMAN FACTOR)다. 사람을 만들어 내지 않는다. 당사자가 없으면 who는 비어 있다
   3. 연쇄: 징후 → 조사(MM.riskProbe) → 대응 → 결과 → 후속 영향(R.fx). 후속 영향은 표(MM.RISK_AFTER)와 처리기(MM.RISK_FX)로 늘릴 수 있다. 모든 단계는 사건의 log에 남는다
   4. 비용 대비 효과: MM.riskCostBenefit — 예방 수단을 한 단계 올릴 때의 연 비용과 줄어드는 기대 피해. 예방은 사건을 없애지 못한다(예방 효과 상한 92%, 차단 확률 상한 95%) */
(function (root) {
  'use strict';
  const MM = root.MM, K = MM.RISK, I0 = MM._risk; if (!K || !I0) return;
  const { st, rng, led, pay, cash, scale, find, ev, close, TY, PR, big, cosMine, ttm } = I0, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), rnd = Math.round;
  const ok = (msg, x) => Object.assign({ ok: true, msg }, x || {}), no = msg => ({ ok: false, msg });
  MM.PR_EV_KINDS.push('risk.probe', 'risk.fx');
  const up = R => { if (R && !(R.v >= 2)) { R.v = 2; R.fx = R.fx || []; R.fseq = R.fseq || 0; R.trust = R.trust == null ? 60 : R.trust; R.vuln = R.vuln || {}; R.insUp = R.insUp || 0; } return R; };
  const lg = (I, e) => { (I.log = I.log || []).push(Object.assign({ d: e.d }, e)); if (I.log.length > 16) I.log.shift(); };
  /* 권한이 큰 직무일수록 내부자 사건의 가능성과 피해가 크다 */
  K.ACCESS = { chief: 1.5, wm: 1.5, gchief: 1.2, sec: 1, butler: 1, buyer: 1, estate: 1, guard: 0.8, legal: 0.7, scout: 0.5, acad: 0.4, scholar: 0.4 };
  const accOf = s => K.ACCESS[s.role] || 0.5;
  /* HUMAN FACTOR(js/people.js, 8.6.37) 연결 — 읽기만 한다. 등록소가 없거나 바뀌어도 위험 엔진은 그대로 돈다
     pid = 공통 인물 ID(직업이 바뀌어도 같은 사람). 그 사람의 성격(돈 · 충성 · 시기)과 개인 장부(빚이 재산보다 많은가 · 파산 이력)가 내부자 사건의 가능성을 바꾼다 */
  const hfPid = (G, key) => { try { return MM.hfId ? MM.hfId(G, key) || null : null; } catch (e) { return null; } };
  const hfLean = (G, key) => { try { if (!MM.hfTraits || !MM.hfId) return { m: 1, stress: 0 }; const t = MM.hfTraits(G, key), pid = MM.hfId(G, key), w = pid && MM.hfWealth ? MM.hfWealth(G, pid) : null; if (!t) return { m: 1, stress: 0 };
      const stress = w && w.debt > 0 && w.debt > (w.cash || 0) + (w.inv || 0) ? 1 : 0, c = v => (Number.isFinite(v) ? v : 0.5) - 0.5; return { m: clamp(1 + 0.5 * c(t.money) - 0.6 * c(t.loyal) + 0.3 * c(t.envy) - 0.2 * c(t.duty) + 0.4 * stress, 0.5, 2), stress }; } catch (e) { return { m: 1, stress: 0 }; } };
  const person = (G, src, key, name, role) => ({ src, key, name, role, pid: hfPid(G, key) });
  const keeper = G => { const O = G.P.office, ss = O ? O.staff.filter(s => !s.leave) : []; for (const r of ['gchief', 'chief', 'sec', 'legal', 'butler', 'guard']) { const s = ss.find(x => x.role === r); if (s) return person(G, 'office', 'of:' + s.id, s.name, s.role); } return null; };
  const talk = (G, on, I, vars, imp) => { const w = MM.prTalk && ((I.who && I.who.key && (I.st !== 'sign' || I.k === 'scam' || (I.pb && I.pb.found)) ? I.who : null) || keeper(G)); if (w) MM.prTalk(G, on, on + ':' + I.id + ':' + (I.log ? I.log.length : 0), vars, w, imp); };

  /* ═════════ 1. 실제 상태에서 더 읽는 값 ═════════ */
  K.hooks.facts.push((G, f) => { const { M, P } = G, R = st(G), d = M.day; let liq = f.cash; for (const s in P.pos) { const a = M.assets[s]; if (a && a.active) liq += P.pos[s].qty * a.last; } f.liquid = rnd(liq);
    f.acc = f.staff.reduce((s, x) => s + accOf(x), 0); f.accAvg = f.staff.length ? f.acc / f.staff.length : 0;
    f.lean = {}; let lm = 0, ls = 0; for (const x of f.staff) { const l = hfLean(G, 'of:' + x.id); f.lean[x.id] = l; lm += l.m; ls += l.stress; } f.leanAvg = f.staff.length ? lm / f.staff.length : 1; f.stressN = ls;
    f.tech = clamp(f.cs.reduce((s, c) => s + (c.prods ? c.prods.filter(p => !p.dead).length : 0) + (c.dev ? 1 : 0), 0) / 6, 0, 1);   // 살아 있는 제품 · 개발 중인 제품 = 지킬 기술
    const rel = MM.cxState ? MM.cxState(P).rel || {} : {}; f.foes = (M.rivals || []).map(r => { const x = rel['rv:' + r.k] || {}; return { k: r.k, name: r.ko, key: 'rv:' + r.k, hot: clamp(((x.grudge || 0) * 2 + (x.riv || 0) - (x.aff || 0) * 0.5) / 100, 0, 1), trust: x.trust || 0, aff: x.aff || 0 }; });
    f.foe = f.foes.slice().sort((a, b) => b.hot - a.hot)[0] || null; if (f.foe && !(f.foe.hot > 0.1)) f.foe = null;
    f.soldAmt = ((P.biz && P.biz.closed) || []).reduce((s, x) => (x.owner === 'me' && d - x.d < 756 && /매각/.test(x.how || '') ? Math.max(s, x.got || 0) : s), 0);
    f.taxDue = P.tax ? P.tax.bills.reduce((s, b) => s + Math.max(0, b.amt + b.pen - b.paid), 0) : 0;
    f.trust = R && R.trust != null ? R.trust : 60; f.vuln = (R && R.vuln) || {}; });
  K.hooks.expo.push((G, f, ex) => { if (f.nw < K.minNW) return; const d = G.M.day, mul = (k, m, w) => { const e = ex[k]; if (!e || !(e.x > 0)) return; e.x = clamp(e.x * m, 0, 1); if (w && w[1] !== '' && w[1] != null) e.why.push(w); };
    mul('secret', 0.8 + 0.5 * f.tech, ['제품 · 기술 자산', f.tech > 0 ? rnd(f.tech * 100) : '']);
    if (f.foe) for (const k of ['secret', 'repute', 'imperson', 'dispute']) mul(k, 1 + 0.4 * f.foe.hot, ['사이가 나쁜 경쟁자', f.foe.name]);
    mul('insider', clamp(0.6 + 0.4 * f.accAvg, 0.6, 1.2) * (1.3 - f.trust / 200), ['직원이 가진 권한(평균)', f.staff.length ? f.accAvg.toFixed(1) : '']); if (f.trust < 50) mul('insider', 1, ['직원 신뢰', rnd(f.trust)]); mul('insider', clamp(f.leanAvg, 0.7, 1.4), ['빚에 쫓기는 직원', f.stressN ? f.stressN + '명' : '']);
    mul('scam', 0.85 + 0.15 * clamp(Math.log10(Math.max(f.liquid, 1) / 1e10) / 3, 0, 1), ['곧 현금이 되는 자산', big(f.liquid) + '원']);
    for (const k in f.vuln) if (f.vuln[k] > d) mul(k, 1.3, ['지난 사건의 뒤탈', (f.vuln[k] - d) + '거래일 남음']); });

  /* ═════════ 2. 징후가 생길 때: 당사자 · 거래 상대방 신뢰 ═════════ */
  K.hooks.sign.push((G, I, f, R0) => { up(st(G)); const P = G.P, d = G.M.day; lg(I, { d, st: 'sign' });
    if (I.k === 'insider') { const c = f.staff.map(s => ({ s, w: accOf(s) * (130 - (s.sat || 70)) * ((f.lean[s.id] || { m: 1 }).m) })).sort((a, b) => b.w - a.w).slice(0, 3), tot = c.reduce((s, x) => s + x.w, 0); let u = R0.u() * tot, s = c[0].s; for (const x of c) { u -= x.w; if (u <= 0) { s = x.s; break; } }
      I.tg = { staff: s.id, name: s.name, role: s.role, acc: accOf(s) }; I.who = person(G, 'office', 'of:' + s.id, s.name, s.role); if ((f.lean[s.id] || {}).stress) I.tg.stress = 1; }
    else if (I.k === 'secret') { const c = cosMine(P).find(x => x.id === I.tg.cid), e = c && Object.values(c.execs || {}).find(x => x && x.tid && x.trait === 'merc' && MM.talById && MM.talById(P, x.tid)); if (e) I.who = person(G, 'talent', 'tl:' + e.tid, e.name, 'exec'); else if (f.foe) I.who = person(G, 'rival', f.foe.key, f.foe.name, 'beneficiary'); }
    else if ((I.k === 'repute' || I.k === 'imperson' || I.k === 'dispute') && f.foe && f.foe.hot >= 0.3) I.who = person(G, 'rival', f.foe.key, f.foe.name, 'instigator');
    else if (I.k === 'scam') { I.tg.trust = null; if (f.foes.length && R0.u() < 0.5) { const p = f.foes[Math.floor(R0.u() * f.foes.length)], t = clamp((p.trust + p.aff) / 100, -0.5, 1); I.who = person(G, 'rival', p.key, p.name, 'introducer'); I.tg.trust = rnd(t * 100); I.tg.by = p.name;
        I.tg.real = R0.u() < clamp(0.35 + 0.3 * t - 0.2 * p.hot, 0.08, 0.75) ? 1 : 0; if (I.tg.known) I.tg.known = I.tg.real ? 'real' : 'fraud'; } }   // 믿는 사람이 가져온 제안일수록 실체가 있을 가능성이 높다 — 보장은 아니다
    if (I.k === 'scam') talk(G, 'risk_offer', I, { name: I.tg.name, ask: big(I.tg.ask), mult: String(I.tg.mult) }, 1); else talk(G, 'risk_sign', I, { type: TY[I.k].ko, target: (I.tg && I.tg.name) || '', days: String(I.due - d) }, 1); });

  /* ═════════ 3. 조사 ═════════ 징후 단계에서 한 번. 원인과 당사자가 드러나면 발생을 막을 가능성이 오른다. 못 찾아도 조금은 오른다 */
  const probeCost = G => rnd(Math.max(50e4, 30e4 * scale(G)));
  MM.riskProbe = function (G, id) { const R = st(G), I = find(G, id); if (!R || !R.on || !I || I.st !== 'sign') return no('조사할 징후가 없습니다.'); if (I.k === 'scam') return no('투자 제안은 「검증 의뢰」로 확인합니다.'); if (I.pb) return no('이미 조사한 징후입니다.'); up(R);
    const c = probeCost(G), d = G.M.day, O = G.P.office; if (cash(G) < c) return no(`주문 가능 현금이 부족합니다 (${big(c)}원).`); pay(G, R, 'resp', I.k, c); I.cost += c;
    const p = clamp(0.45 + 0.08 * R.prot.er + 0.08 * R.prot.vet + 0.08 * R.prot.audit + (O && O.staff.some(s => !s.leave && s.role === 'legal') ? 0.1 : 0), 0, 0.9), found = rng(G, 'probe', I.id).u() < p ? 1 : 0; I.pb = { d, found, cost: c, p: +p.toFixed(2) }; lg(I, { d, st: 'probe', found });
    ev(G, 'risk.probe', I, { found, cost: c }); talk(G, 'risk_probe', I, { type: TY[I.k].ko, found: found ? '1' : '0' }, 1);
    return ok(found ? `조사 결과: ${I.why.map(w => w[0]).join(' · ') || '원인'}${I.who ? ` — 관련 인물 ${I.who.name}` : ''}. 발생을 막을 가능성이 올랐습니다` : '조사했지만 뚜렷한 것을 찾지 못했습니다 — 경계를 높인 만큼 막을 가능성은 조금 올랐습니다', { found, cost: c }); };
  K.hooks.block.push((G, I, bx) => { if (I.pb) bx.add += I.pb.found ? 0.25 : 0.05; });
  K.hooks.hit.push((G, I) => { lg(I, { d: G.M.day, st: 'hit', loss: I.loss || 0, claim: I.claim || 0 }); talk(G, 'risk_hit', I, { type: TY[I.k].ko, loss: big(I.loss || I.claim || 0), days: String(K.OPEN) }, 2); });
  const r0 = MM.riskRespond; MM.riskRespond = function (G, id, a) { const r = r0.apply(this, arguments), I = r && r.ok ? find(G, id) : null; if (I) lg(I, { d: G.M.day, st: 'respond', a }); return r; };

  /* ═════════ 4. 후속 영향 ═════════ 사건이 끝난 뒤에 남는 것. 표는 「어떤 결말이 어떤 영향을 남기는가」, 처리기는 「그 영향이 장부 · 상태에 무엇을 하는가」.
     다른 엔진은 MM.RISK_AFTER[종류]를 감싸 영향을 더하고, MM.RISK_FX에 새 종류를 등록할 수 있다. in = 며칠 뒤, p = 일어날 확률(없으면 반드시) */
  MM.RISK_AFTER = {
    theft: I => (!(I.rec > 0) && !(I.ins > 0) && (I.resp === 'report' || I.resp === 'investigate') && I.tg.it ? [{ k: 'recover', in: 126, p: I.resp === 'investigate' ? 0.3 : 0.15 }] : []),
    scam: I => (I.loss > I.rec && I.resp === 'sue' ? [{ k: 'recover', in: 189, p: 0.4, share: 0.15 }] : []),
    insider: I => (I.resp === 'audit' ? [{ k: 'trust', in: 21, amt: 6 }] : I.resp === 'report' ? [{ k: 'trust', in: 21, amt: 2 }, { k: 'suit', in: 84, p: 0.2, name: '신고당한 직원 측', share: 0.5 }] : [{ k: 'trust', in: 21, amt: -10 }, { k: 'vuln', in: 1, days: 252 }]),
    secret: I => (I.rec > 0 ? [{ k: 'trust', in: 21, amt: 3 }] : [{ k: 'vuln', in: 1, days: 252 }, { k: 'rep', in: 42, amt: -3 }]),
    imperson: I => (I.resp === 'legal' ? [] : [{ k: 'suit', in: 63, p: I.resp === 'notice' ? 0.15 : 0.35, name: '사칭 피해자 모임', share: 0.5 }]),
    dispute: I => (I.paid > 0 && I.resp !== 'settle' ? [{ k: 'rep', in: 21, amt: -3 }] : []),
    accident: I => (I.resp !== 'repair' && I.tg.fac ? [{ k: 'vuln', in: 1, days: 189 }] : []),
    repute: I => (!I.resp || I.resp === 'none' ? [{ k: 'rep', in: 21, amt: -2 }, { k: 'rep', in: 42, amt: -2 }, { k: 'trust', in: 21, amt: -3 }] : []),
    trespass: I => (I.resp !== 'report' ? [{ k: 'vuln', in: 1, days: 126 }] : []),
    privacy: () => []
  };
  MM.RISK_FX_KO = { recover: '뒤늦은 회수', rep: '평판', trust: '직원 신뢰', vuln: '같은 사건에 다시 취약', suit: '후속 소송', ins: '보험료 할증' };
  MM.RISK_FX = {
    /* 뒤늦은 회수: 도난품이 돌아오거나, 사기 피해금 일부를 돌려받는다. 장부에 실제로 적는다 */
    recover(G, R, x) { const { M, P } = G; if (x.ik === 'theft') { if (!x.it || !P.lx || P.lx.items.some(i => i.id === x.it.id)) return null; P.lx.items.push(x.it); led(R, M.day, 'rec', 'theft', x.v); return { amt: x.v, m: `${MM.jo(x.name, '이', '가')} 뒤늦게 돌아왔습니다 — 평가액 ${big(x.v)}원` }; }
      const amt = rnd(x.left * (x.share || 0.15)); if (!(amt > 0)) return null; MM.flow(P, M, amt); led(R, M.day, 'rec', x.ik, amt); const T = MM.taxState && MM.taxState(G); if (T && T.on) T.y.eq += amt; return { amt, m: `소송 끝에 ${big(amt)}원을 더 돌려받았습니다` }; },
    rep(G, R, x) { R.rep = clamp(R.rep + x.amt, 0, 100); return { amt: x.amt, m: `평판 ${x.amt > 0 ? '+' : ''}${x.amt} (지금 ${R.rep})` }; },
    trust(G, R, x) { R.trust = clamp(R.trust + x.amt, 0, 100); return { amt: x.amt, m: `직원 신뢰 ${x.amt > 0 ? '+' : ''}${x.amt} (지금 ${R.trust})` }; },
    vuln(G, R, x) { R.vuln[x.ik] = G.M.day + x.days; return { amt: x.days, m: `${x.days}거래일 동안 같은 사건이 일어나기 쉬워집니다` }; },
    ins(G, R, x) { R.insUp = G.M.day + x.days; return { amt: x.days, m: `보험금을 받아 ${x.days}거래일 동안 보험료가 25% 오릅니다` }; },
    /* 후속 소송: 앞 사건에서 이어지는 분쟁 징후. 요구액은 앞 사건의 금액에서 나온다 */
    suit(G, R, x) { if (R.inc.some(i => i.k === 'dispute' && i.st !== 'done')) return null; const d = G.M.day, R0 = rng(G, 'suit', x.id), amt = rnd(Math.max(300e4, x.base * (x.share || 0.5)));
      const I = { id: ++R.seq, k: 'dispute', st: 'sign', d0: d, due: d + 21 + Math.floor(R0.u() * 22), x: 0.5, pv0: I0.prevention(G, I0.facts(G)).dispute, why: [['앞선 사건의 뒤탈', TY[x.ik].ko]], tg: { name: x.name || '상대방', base: 'chain', amt }, sev: +(0.4 + 0.6 * R0.u()).toFixed(2), loss: 0, ins: 0, rec: 0, cost: 0, from: x.inc }; if (x.who) I.who = x.who; lg(I, { d, st: 'sign', from: x.inc }); R.inc.push(I); ev(G, 'risk.sign', I, { due: I.due, x: I.x, pv: I.pv0, tg: I.tg, from: x.inc });
      return { amt, sign: I.id, m: `${MM.jo(I.tg.name, '이', '가')} 소송을 준비하고 있습니다 — ${I.due - d}거래일 안에 대비하면 막을 수 있습니다`, pause: 1 }; }
  };
  K.hooks.close.push((G, I, res) => { const R = up(st(G)), d = G.M.day; lg(I, { d, st: 'done', res }); talk(G, 'risk_resolved', I, { type: TY[I.k].ko, result: res, rec: big(I.rec || 0) }, 1); if (res !== 'resolved') return;
    const list = (MM.RISK_AFTER[I.k] ? MM.RISK_AFTER[I.k](I) : []).concat(I.ins > 0 ? [{ k: 'ins', in: 1, days: 252 }] : []);
    for (const a of list) { if (!MM.RISK_FX[a.k]) continue; const x = Object.assign({ id: ++R.fseq, inc: I.id, ik: I.k, due: d + (a.in || 1) }, a, { name: a.name || (I.tg && I.tg.name) || '', who: I.who || null, left: Math.max(0, (I.loss || 0) - (I.rec || 0)), base: I.claim || I.loss || 0 }); delete x.in; if (a.k === 'recover' && I.k === 'theft') { x.it = I.tg.it; x.v = I.loss; } R.fx.push(x); } if (I.tg && I.tg.it && !R.fx.some(x => x.inc === I.id && x.k === 'recover')) delete I.tg.it; });
  K.hooks.day.push((G, R, out) => { if (!R.fx || !R.fx.length) return; const d = G.M.day, due = R.fx.filter(x => d >= x.due); if (!due.length) return; R.fx = R.fx.filter(x => d < x.due);
    for (const x of due) { const hit = x.p == null || rng(G, 'fx', x.id).u() < x.p, r = hit ? MM.RISK_FX[x.k](G, R, x) : null, I = R.inc.find(i => i.id === x.inc); if (I) { lg(I, { d, st: 'fx', k: x.k, res: r ? 1 : 0 }); if (x.k === 'recover' && I.tg) delete I.tg.it; }
      MM.prEvent(G, 'risk.fx', x.who || null, { inc: x.inc, k: x.ik, fx: x.k, hit: r ? 1 : 0, amt: r ? r.amt : 0, sign: r && r.sign ? r.sign : null }); if (!r) continue;
      if (I) talk(G, 'risk_after', I, { type: TY[x.ik].ko, effect: MM.RISK_FX_KO[x.k] || x.k }, 1); out.push({ t: x.k === 'recover' || r.amt > 0 && (x.k === 'rep' || x.k === 'trust') ? 'ok' : 'warn', k: 'risk', pause: r.pause ? 1 : 0, m: `${TY[x.ik].ko}의 뒤 — ${r.m}` }); } });
  K.hooks.month.push((G, R) => { up(R); if (R.trust < 60) R.trust++; else if (R.trust > 60) R.trust--; });

  /* ═════════ 5. 조회 ═════════ */
  K.hooks.view.push((G, v, f) => { const R = st(G), d = G.M.day; v.trust = R.trust == null ? 60 : R.trust; v.liquid = f.liquid; v.foe = f.foe ? { name: f.foe.name, key: f.foe.key, hot: f.foe.hot } : null; v.tech = f.tech; v.access = f.accAvg; v.probeCost = probeCost(G); v.insUp = (R.insUp || 0) > d ? R.insUp - d : 0;
    v.vuln = Object.keys(R.vuln || {}).filter(k => R.vuln[k] > d).map(k => ({ k, ko: TY[k].ko, in: R.vuln[k] - d })); v.fx = (R.fx || []).map(x => ({ id: x.id, inc: x.inc, k: x.k, ko: MM.RISK_FX_KO[x.k] || x.k, type: TY[x.ik].ko, in: x.due - d, p: x.p == null ? 1 : x.p }));
    for (const r of v.warn) { r.canProbe = r.k !== 'scam' && !r.pb; r.whoKnown = r.k === 'scam' || !!(r.pb && r.pb.found); if (!r.whoKnown) r.who = null; }
    v.residual = { cap: 0.92, block: 0.95 }; });
  /* 발생했을 때의 직접 피해 추정(평균 강도 0.7). 실제 계산식(threat.js strike)과 같은 재료를 쓴다 */
  function estLoss(G, k, f) { const s = 0.7, avg = (a, g) => (a.length ? a.reduce((x, y) => x + g(y), 0) / a.length : 0);
    return k === 'theft' ? avg(f.open, o => o.v) : k === 'trespass' ? clamp(avg(f.homes, p => p.price) * 0.01 * s, 0, 20e8) : k === 'secret' ? avg(f.cs, c => Math.min(Math.max(0, c.cash) * 0.2, Math.max(1e7, ttm(c, 'rev') * 0.015 * s)))
      : k === 'imperson' ? clamp(1e8 * f.cpi * (0.3 + 2.7 * f.pub) * s, 300e4, 50e8) * 0.6 : k === 'insider' ? Math.min(f.cash * 0.05, avg(f.staff, x => (x.pay || 6000e4) * (1 + 3 * s) * accOf(x))) : k === 'dispute' ? (f.re.length ? avg(f.re, p => p.price) * 0.03 : 2e8 * f.cpi) * (0.5 + s) * 0.6 : k === 'accident' ? avg(f.facs, x => MM.facCost(G, x.k, 1) * 0.15 * s) || avg(f.re, p => p.price) * 0.012 * s : 0; }
  /* 예방 수단마다: 지금 단계의 연 비용, 한 단계 올릴 때 더 드는 연 비용(add), 그만큼 줄어드는 연 기대 피해(save). 숫자만 준다 — 판단은 플레이어가 한다 */
  MM.riskCostBenefit = function (G) { const R = st(G); if (!R || !R.on) return []; const h0 = I0.hazards(G), f = h0.f, yr = hz => { let s = 0, ins = 0; for (const k in TY) { const e = hz[k].p * 12 * estLoss(G, k, f); s += e; if (TY[k].ins) ins += e; } return { s, ins }; }, cov = lv => PR.ins.cover[lv], base = yr(h0.hz), out = [];
    for (const k in PR) { const lv = R.prot[k], cost = I0.protCost(G, k, lv, f) * 12; if (lv >= 3) { out.push({ k, ko: PR[k].ko, lv, cost, max: true, add: 0, save: 0 }); continue; } R.prot[k] = lv + 1; let nx, add; try { nx = yr(I0.hazards(G).hz); add = I0.protCost(G, k, lv + 1, f) * 12 - cost; } finally { R.prot[k] = lv; }
      const save = k === 'ins' ? base.ins * (cov(lv + 1) - cov(lv)) : (base.s - base.ins * cov(R.prot.ins)) - (nx.s - nx.ins * cov(R.prot.ins)); out.push({ k, ko: PR[k].ko, lv, cost: rnd(cost), add: rnd(add), save: rnd(Math.max(0, save)), worth: save > add }); }
    return out; };
  MM.riskEstLoss = (G, k) => rnd(estLoss(G, k, I0.facts(G)));

  const a0 = MM.riskAudit; MM.riskAudit = function (G) { const e = a0(G), R = st(G); if (!R || !(R.v >= 2)) return e; if (!(R.trust >= 0 && R.trust <= 100)) e.push('직원 신뢰 범위 오류'); for (const x of R.fx) { if (!MM.RISK_FX[x.k] || !(x.due > 0)) e.push('후속 영향 값 오류 ' + x.id); if (x.k === 'recover' && x.ik === 'theft' && G.P.lx && x.it && G.P.lx.items.some(i => i.id === x.it.id)) e.push('회수 대기 물건이 자산 목록에도 있음'); } return e; };
})(typeof window !== 'undefined' ? window : globalThis);
