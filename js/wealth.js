/* MARKET MASTERS — THE INNER CIRCLE 5차: PRIVATE WEALTH MANAGEMENT (패밀리오피스 확장)
   1) 비상장 투자 위임 — 기존 비상장 엔진(P.priv: privQuarter 발굴 · privDay 라운드·폐업·IPO/매각, MM.privInvest · MM.privFollow)을 그대로 쓴다.
      패밀리오피스는 발굴 · 자체 실사(플레이어 분석 포인트를 쓰지 않음) · 가치평가 · 조건 · 위험 보고 · 결재 · 후속 투자 · 성과 추적만 한다.
      조기 매각(세컨더리)은 엔진에 없어서 하지 않는다. 회수는 엔진의 IPO·매각·폐업 때만 일어난다.
   2) 부동산 운용 위임 — 기존 투자 부동산 엔진(P.re: MM.reList · MM.reBuy · MM.reSell · 월 결산)을 쓴다. 개인 주거(LIFE의 L.props)는 건드리지 않는다.
   3) 운용 책임자 심화 — 연간 성과 보수(시장 대비 · 낙폭 · 비용 반영), 연봉 협상, 경쟁사 이직 제안, 만족도·신뢰, 사직·은퇴.
   4) 사건 데이터 — P.icev: INNER CIRCLE 사건 기록(경제 엔진이 쓴다). 대사·메신저 엔진은 이것을 읽기만 한다. 문장은 여기 넣지 않는다.
   중복 집계 금지: 비상장 지분 · 건물의 가치는 원래 순자산(MM.wealth)에 한 번만 들어간다. 위탁 몫은 "누가 관리하는가"의 표시(F.pv · F.re)일 뿐 더하지 않는다. */
(function (root) {
  'use strict';
  const MM = root.MM, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), rnd = Math.round, MON = 21;
  const ok = (msg, x) => Object.assign({ ok: true, msg }, x || {}), no = msg => ({ ok: false, msg });
  const big = v => { const a = Math.abs(v), s = v < 0 ? '-' : ''; return a >= 1e12 ? s + (a / 1e12).toFixed(2) + '조' : a >= 1e8 ? s + (a / 1e8).toFixed(a >= 1e10 ? 0 : 1) + '억' : s + rnd(a / 1e4).toLocaleString('ko-KR') + '만'; };
  const h32 = (...xs) => { let h = 2166136261; for (const x of xs) { const s = String(x); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h = Math.imul(h ^ 0x9e3779b9, 2246822519); } return h >>> 0; };

  /* ═════════ 사건 기록 (메신저·대사 엔진이 읽는 곳) ═════════ */
  MM.IC_EV_KINDS = ['of.cmd.done', 'of.cmd.fail', 'of.cmd.wait', 'of.offer', 'of.depart', 'of.report', 'fo.priv.propose', 'fo.priv.invest', 'fo.priv.follow', 'fo.priv.exit', 'fo.priv.fail', 'fo.re.propose', 'fo.re.buy', 'fo.re.sell', 'fo.report', 'fo.bonus', 'fo.raise.ask', 'fo.offer', 'fo.quit', 'fo.retire', 'fo.alert', 'fo.trade.ask', 'fo.perf', 'fo.quit.intent', 'fo.strat.suggest', 'fo.contract'];
  MM.icEvent = function (G, kind, who, data) { const P = G.P; P.icev = P.icev || { seq: 0, list: [] }; const e = { id: ++P.icev.seq, d: G.M.day, kind, who: who || null, data: data || {} }; P.icev.list.push(e); if (P.icev.list.length > 300) P.icev.list.shift(); return e; };
  MM.icEvents = (G, since) => ((G.P.icev && G.P.icev.list) || []).filter(e => e.id > (since || 0));
  const mgrWho = F => F.mgr ? { src: 'fo', key: F.mgr.key, name: F.mgr.name, role: 'cio', persona: F.mgr.persona || null, style: F.mgr.style, temper: F.mgr.temper, grade: F.mgr.grade || null } : null;
  MM.foWho = mgrWho;

  /* 업종 묶음 (비상장 투자 산업 제한) */
  MM.PW_FIELDS = { ai: 'AI·소프트웨어', bio: '바이오·헬스케어', energy: '에너지·소재', fin: '핀테크', mobility: '로봇·모빌리티', edu: '교육', food: '식품·농수산' };
  const FIELD_OF = { '루프AI': 'ai', '뉴런칩': 'ai', '시큐넷': 'ai', '메디링크': 'bio', '바이오루트': 'bio', '그린셀': 'energy', '카본제로': 'energy', '큐브페이': 'fin', '스카이드론': 'mobility', '홈로보': 'mobility', '에듀버스': 'edu', '오션팜': 'food' };
  MM.pwField = name => FIELD_OF[name] || 'ai';

  const defPW = () => ({ priv: { on: 0, maxDeal: 20e8, maxPct: 15, maxStake: 10, fields: Object.keys(MM.PW_FIELDS), minScore: 55, auto: 0, follow: 1 }, re: { on: 0, maxPct: 30, maxProp: 300e8, ltv: 0, minYld: 4.5, sell: 1, auto: 0 } });
  const st = G => { const F = MM.foState(G); if (!F.man.pw) F.man.pw = defPW(); if (!F.pv) F.pv = []; if (!F.re) F.re = []; if (!F.pwLog) F.pwLog = []; return F; };
  MM.pwState = st;
  const plog = (G, m, t) => { const F = st(G); F.log.push({ d: G.M.day, m, t: t || '' }); if (F.log.length > 120) F.log.shift(); F.pwLog.push({ d: G.M.day, m, t: t || '' }); if (F.pwLog.length > 80) F.pwLog.shift(); };
  const ivOf = (G, id) => G.P.priv.inv.find(x => x.id === id);
  const reS = G => MM.reState ? MM.reState(G) : null;
  const propOf = (G, id) => { const S = G.P.re; return S ? S.props.find(p => p.id === id) : null; };

  /* 위탁 몫 가치 — 비상장(지분 × 기업가치 × 위탁 비율) · 부동산(평가액 − 대출) */
  MM.pwPrivVal = G => { const F = G.P.fo; if (!F || !F.pv) return 0; return F.pv.reduce((s, e) => { const iv = ivOf(G, e.id); return s + (iv ? iv.stake * iv.val * e.frac : 0); }, 0); };
  MM.pwReVal = G => { const F = G.P.fo; if (!F || !F.re) return 0; return F.re.reduce((s, e) => { const p = propOf(G, e.id); return s + (p ? MM.reValue(G, p) - p.debt : 0); }, 0); };
  const nav0 = MM.foNav; MM.foLiquid = nav0; MM.foNav = function (G) { return nav0(G) + (G.P.fo && G.P.fo.act ? MM.pwPrivVal(G) + MM.pwReVal(G) : 0); };
  /* 대체투자(비상장·부동산)에 쓸 현금을 증권 리밸런싱에서 남겨 둔다: 켠 위임마다 (위탁 대비 최대 % − 이미 투자한 몫) */
  MM.pwReserve = function (G) { const F = G.P.fo; if (!F || !F.man.pw) return 0; const pw = F.man.pw, nav = MM.foNav(G); let r = 0; if (pw.priv.on) r += Math.max(0, nav * pw.priv.maxPct / 100 - MM.pwPrivVal(G)); if (pw.re.on) r += Math.max(0, nav * pw.re.maxPct / 100 * (1 - pw.re.ltv) - MM.pwReVal(G)); return Math.min(r, Math.max(0, F.cash)); };
  MM.foSnapX = function (G, cls) { const p = MM.pwPrivVal(G), r = MM.pwReVal(G); if (p) cls.priv = p; if (r) cls.re = r; };

  /* ═════════ 위임 조건 ═════════ */
  MM.pwMandate = function (G, o) { const F = st(G), pw = F.man.pw; o = o || {};
    if (o.priv) { const a = o.priv, b = pw.priv; if (a.on != null) b.on = a.on ? 1 : 0; if (a.maxDeal != null) b.maxDeal = Math.max(0, rnd(+a.maxDeal || 0)); if (a.maxPct != null) b.maxPct = clamp(+a.maxPct || 0, 0, 50); if (a.maxStake != null) b.maxStake = clamp(+a.maxStake || 0, 0.1, 49); if (a.minScore != null) b.minScore = clamp(+a.minScore || 0, 0, 95); if (a.auto != null) b.auto = Math.max(0, rnd(+a.auto || 0)); if (a.follow != null) b.follow = a.follow ? 1 : 0; if (a.fields) b.fields = a.fields.filter(k => MM.PW_FIELDS[k]); }
    if (o.re) { const a = o.re, b = pw.re; if (a.on != null) b.on = a.on ? 1 : 0; if (a.maxPct != null) b.maxPct = clamp(+a.maxPct || 0, 0, 80); if (a.maxProp != null) b.maxProp = Math.max(0, rnd(+a.maxProp || 0)); if (a.ltv != null) b.ltv = clamp(+a.ltv || 0, 0, 0.6); if (a.minYld != null) b.minYld = clamp(+a.minYld || 0, 0, 20); if (a.sell != null) b.sell = a.sell ? 1 : 0; if (a.auto != null) b.auto = Math.max(0, rnd(+a.auto || 0)); }
    plog(G, `비상장 위임 ${pw.priv.on ? '켬' : '끔'} · 부동산 위임 ${pw.re.on ? '켬' : '끔'}`); return ok('비상장 · 부동산 위임 조건을 저장했습니다'); };

  /* ═════════ 비상장: 실사 · 평가 · 제안 ═════════ */
  /* 책임자 실사: 숨은 품질 q를 능력에 따른 오차로 추정. 같은 거래는 한 번만 (기록은 F.dd) */
  function dd(G, d) { const F = st(G), m = F.mgr; F.pdd = F.pdd || {}; if (F.pdd[d.id]) return F.pdd[d.id]; const R = MM.rng(h32(G.M.seed, 'pwdd', d.id, m.key)), err = Math.max(0.06, (1 - (MM.foAb ? MM.foAb(m, 'verify') : m.sk) / 100) * 0.35) * (m.trait === 'QUANT_EDGE' ? 0.7 : 1)   /* 실사 오차: 최고 운용역도 최소 ±6%p는 틀린다 (7차) */, est = clamp(d.q + err * (2 * R.u() - 1), 0, 1);
    const fail3 = 1 - Math.pow(1 - (1 - est) * 0.3, 3), mult = (1 - fail3) * (1 + 0.3 + 1.2 * est) ** 3 * 0.8 * 1.15 / 1.25;   // 세 라운드 생존 확률 × 라운드당 평균 가치 상승 × 희석 — 엔진 공식으로 만든 추정
    const r = { est, score: rnd(est * 100), fail: fail3, mult, note: est > 0.7 ? '팀과 기술 모두 검증됨' : est > 0.45 ? '성장 가능성과 위험 공존' : '핵심 가정이 검증되지 않음', by: m.name, at: G.M.day }; F.pdd[d.id] = r; return r; }
  MM.pwPrivScan = function (G) { const F = st(G); if (!F.mgr) return []; return (G.P.priv.deals || []).filter(d => d.exp > G.M.day).map(d => Object.assign({ d, fld: MM.pwField(d.name) }, dd(G, d))).sort((a, b) => b.est - a.est); };
  const privTot = G => MM.pwPrivVal(G) + st(G).pend.filter(p => p.type === 'priv' || p.type === 'follow').reduce((s, p) => s + p.amt, 0);
  function privPlan(G, out) { const F = st(G), b = F.man.pw.priv, nav = MM.foNav(G); if (!b.on) return;
    for (const x of MM.pwPrivScan(G)) { const d = x.d; if (F.pend.some(p => p.type === 'priv' && p.id2 === d.id) || (F.pvSkip || []).includes(d.id)) continue;
      if (!b.fields.includes(x.fld) || x.score < b.minScore) { (F.pvSkip = F.pvSkip || []).push(d.id); plog(G, `비상장 검토 제외: ${d.name} (${!b.fields.includes(x.fld) ? '산업 제한' : `평가 ${x.score}점 < 기준 ${b.minScore}점`})`); continue; }
      /* 조건: 협상 한 번(기존 엔진의 협상과 같은 효과: 기업가치 12% 인하). 분석 포인트 대신 책임자 능력으로 */
      if (!d.nego) { d.nego = 1; const R = MM.rng(h32(G.M.seed, 'pwnego', d.id)); if (R.chance(0.3 + 0.4 * F.mgr.sk / 100)) { d.val = Math.round(d.val * 0.88 / 1e7) * 1e7; plog(G, `${d.name} 협상 — 기업가치 ${big(d.val)}원으로 낮춤`); } }
      const post = d.val * 1.25, room = Math.max(0, nav * b.maxPct / 100 - privTot(G)), amt = Math.floor(Math.min(b.maxDeal, post * b.maxStake / 100, room, F.cash - F.man.minCash) / 1e6) * 1e6;
      if (amt < d.min) { plog(G, `${d.name}: 투자 한도·위탁 현금이 최소 투자금(${big(d.min)}원)에 못 미침`); (F.pvSkip = F.pvSkip || []).push(d.id); continue; }
      const prop = { id: ++F.seq, type: 'priv', id2: d.id, d: G.M.day, sym: null, side: 'buy', amt, name: d.name, terms: { val: d.val, post, stake: amt / post, pref: d.pref }, risk: { score: x.score, fail: x.fail, mult: x.mult, note: x.note } };
      if (b.auto > 0 && amt <= b.auto) { execPriv(G, prop, out); continue; } F.pend.push(prop); MM.icEvent(G, 'fo.priv.propose', mgrWho(F), { pid: prop.id, deal: d.id, name: d.name, amt, score: x.score, act: ['approve', 'reject'] });
      out.push({ t: 'warn', k: 'fo', pause: 1, m: `패밀리오피스 · 비상장 투자 제안 — ${d.name} ${big(amt)}원 (평가 ${x.score}점, 결재 필요)` }); } }
  function execPriv(G, p, out) { const F = st(G); if (F.cash < p.amt) return no('위탁 현금이 부족합니다.'); const r = MM.privInvest(G, p.id2, p.amt); if (!r.ok) { plog(G, `${p.name} 투자 실패 — ${r.msg}`, 'bad'); return r; }
    F.cash -= p.amt; const iv = ivOf(G, p.id2); iv.foBy = 1; F.pv.push({ id: iv.id, name: iv.name, cost: p.amt, frac: 1, lastStake: iv.stake, lastCost: iv.cost, d: G.M.day, score: p.risk.score }); plog(G, `비상장 투자: ${iv.name} ${big(p.amt)}원 — 지분 ${(iv.stake * 100).toFixed(2)}%`);
    MM.icEvent(G, 'fo.priv.invest', mgrWho(F), { inv: iv.id, name: iv.name, amt: p.amt }); if (out) out.push({ t: 'ok', k: 'fo', m: `패밀리오피스 · ${iv.name}에 ${big(p.amt)}원 투자` }); return ok(`${iv.name}에 ${big(p.amt)}원 투자했습니다`); }
  function followPlan(G, out) { const F = st(G), b = F.man.pw.priv; if (!b.on || !b.follow) return; const nav = MM.foNav(G);
    for (const e of F.pv) { const iv = ivOf(G, e.id); if (!iv || !iv.fo || G.M.day > iv.fo.until || F.pend.some(p => p.type === 'follow' && p.id2 === iv.id) || e.fwd === iv.stage) continue; e.fwd = iv.stage;
      const x = (F.pdd || {})[iv.id] || { est: iv.q, score: 50 }, R = MM.rng(h32(G.M.seed, 'pwfo', iv.id, iv.stage)), est2 = clamp(x.est + Math.max(0.04, (1 - (MM.foAb ? MM.foAb(F.mgr, 'verify') : F.mgr.sk) / 100) * 0.2) * (2 * R.u() - 1), 0, 1);
      if (est2 < b.minScore / 100) { plog(G, `${iv.name} 후속 투자 건너뜀 (재평가 ${rnd(est2 * 100)}점)`); continue; }
      const amt = Math.floor(Math.min(iv.fo.max, b.maxDeal, Math.max(0, nav * b.maxPct / 100 - privTot(G)), F.cash - F.man.minCash) / 1e6) * 1e6; if (amt < 1e6) continue;
      const p = { id: ++F.seq, type: 'follow', id2: iv.id, d: G.M.day, side: 'buy', amt, name: iv.name, risk: { score: rnd(est2 * 100) } };
      if (b.auto > 0 && amt <= b.auto) { execFollow(G, p, out); continue; } F.pend.push(p); MM.icEvent(G, 'fo.priv.propose', mgrWho(F), { pid: p.id, inv: iv.id, name: iv.name, amt, follow: 1, act: ['approve', 'reject'] }); out.push({ t: 'warn', k: 'fo', pause: 1, m: `패밀리오피스 · ${iv.name} 후속 투자 제안 ${big(amt)}원 (결재 필요, ${MM.dateOf(iv.fo.until)}까지)` }); } }
  function execFollow(G, p, out) { const F = st(G), e = F.pv.find(x => x.id === p.id2), iv = ivOf(G, p.id2); if (!e || !iv) return no('투자 기록이 없습니다.'); if (F.cash < p.amt) return no('위탁 현금이 부족합니다.');
    const s0 = iv.stake, r = MM.privFollow(G, iv.id, p.amt); if (!r.ok) { plog(G, `${iv.name} 후속 투자 실패 — ${r.msg}`, 'bad'); return r; } F.cash -= p.amt; e.frac = (e.frac * s0 + (iv.stake - s0)) / iv.stake; e.cost += p.amt; e.lastStake = iv.stake; e.lastCost = iv.cost;
    plog(G, `후속 투자: ${iv.name} ${big(p.amt)}원`); MM.icEvent(G, 'fo.priv.follow', mgrWho(F), { inv: iv.id, name: iv.name, amt: p.amt }); if (out) out.push({ t: 'ok', k: 'fo', m: `패밀리오피스 · ${iv.name} 후속 투자 ${big(p.amt)}원` }); return ok(`${iv.name} 후속 투자 ${big(p.amt)}원`); }

  /* 매일: 직접 후속 투자 감지(위탁 비율 조정) · 회수·폐업 귀속 */
  function privSync(G, out) { const F = st(G), pv = G.P.priv;
    for (const e of F.pv.slice()) { const iv = ivOf(G, e.id);
      if (iv) { if (iv.cost !== e.lastCost) { e.frac = e.frac * e.lastStake / iv.stake; plog(G, `${iv.name}: 직접 후속 투자로 위탁 몫 ${(e.frac * 100).toFixed(0)}%`, 'warn'); } e.lastStake = iv.stake; e.lastCost = iv.cost; continue; }
      const dn = pv.done.slice().reverse().find(x => x.name === e.name && x.d >= e.d), got = dn ? rnd(dn.got * e.frac) : 0; F.cash += got; F.pv = F.pv.filter(x => x !== e); F.real += got - e.cost; F.pvDone = F.pvDone || []; F.pvDone.push({ name: e.name, cost: e.cost, got, how: dn ? dn.how : '?', d: G.M.day, d0: e.d, score: e.score }); if (F.pvDone.length > 40) F.pvDone.shift();
      const how = dn ? dn.how : '종료'; plog(G, `비상장 ${how}: ${e.name} — 투자 ${big(e.cost)}원 → 회수 ${big(got)}원 (${(got / e.cost).toFixed(2)}배)`, how === '폐업' ? 'bad' : '');
      MM.icEvent(G, how === '폐업' ? 'fo.priv.fail' : 'fo.priv.exit', mgrWho(F), { name: e.name, how, cost: e.cost, got }); } }
  /* IPO·엑시트 검토: 엔진의 다음 라운드 시점 · 단계로 본 예상 (조기 매각은 엔진에 없어서 제안하지 않는다) */
  MM.pwPrivBook = function (G) { const F = st(G); return F.pv.map(e => { const iv = ivOf(G, e.id); if (!iv) return null; const val = iv.stake * iv.val * e.frac, x = (F.pdd || {})[iv.id]; return { e, iv, val, mult: val / e.cost, stage: iv.stage, next: iv.next, toExit: 3 - iv.stage, fo: iv.fo, score: x ? x.score : null, risk: x ? (1 - x.est) * 0.3 : null }; }).filter(Boolean); };

  /* ═════════ 부동산 ═════════ */
  MM.pwReScan = function (G) { const F = st(G), m = F.mgr; if (!m || !MM.reList) return []; const R = MM.rng(h32(G.M.seed, 'pwre', Math.floor(G.M.day / 63))), err = (1 - m.sk / 100) * 0.25;
    return MM.reList(G).filter(r => !r.l.st).map(r => { const e = 1 + err * (2 * R.u() - 1); return { r, yEst: r.yld * e, vacRisk: r.l.vac, keep: r.t.opx, ltvCost: (MM.reRate(G) / 100) * F.man.pw.re.ltv }; }).sort((a, b) => b.yEst - a.yEst); };
  const reTot = G => MM.pwReVal(G) + st(G).pend.filter(p => p.type === 'reBuy').reduce((s, p) => s + p.amt, 0);
  function rePlan(G, out) { const F = st(G), b = F.man.pw.re; if (!b.on) return; const nav = MM.foNav(G);
    if (!F.pend.some(p => p.type === 'reBuy')) for (const x of MM.pwReScan(G)) { const L = x.r; if ((F.reSkip || []).includes(L.l.ask + ':' + L.i)) continue; if (x.yEst * 100 < b.minYld) break;
      const need = L.l.ask * (1 - b.ltv) + L.fee, room = nav * b.maxPct / 100 - reTot(G); if (L.l.ask > b.maxProp || need > room || need > F.cash - F.man.minCash) continue;
      const p = { id: ++F.seq, type: 'reBuy', i: L.i, ask: L.l.ask, d: G.M.day, side: 'buy', amt: rnd(need), name: `${L.rg.ko} ${L.t.ko}`, terms: { ltv: b.ltv, fee: L.fee }, risk: { yld: x.yEst, vac: x.vacRisk, opx: x.keep, int: x.ltvCost } };
      if (b.auto > 0 && need <= b.auto) { execReBuy(G, p, out); } else { F.pend.push(p); MM.icEvent(G, 'fo.re.propose', mgrWho(F), { pid: p.id, name: p.name, amt: p.amt, side: 'buy', act: ['approve', 'reject'] }); out.push({ t: 'warn', k: 'fo', pause: 1, m: `패밀리오피스 · 부동산 매입 제안 — ${p.name} ${big(need)}원 (예상 수익률 ${(x.yEst * 100).toFixed(1)}%, 결재 필요)` }); } break; }
    /* 보유 관리: 수익률이 기준보다 크게 낮거나 공실이 길면 매각 제안 */
    if (b.sell && MM.reView) for (const v of MM.reView(G)) { const e = F.re.find(x => x.id === v.p.id); if (!e || F.pend.some(p => p.type === 'reSell' && p.id2 === e.id)) continue; if (!(v.yld * 100 < b.minYld * 0.6 || v.p.vac > 0.6)) continue;
      const p = { id: ++F.seq, type: 'reSell', id2: e.id, d: G.M.day, side: 'sell', amt: rnd(v.value * 0.97 - v.p.debt), name: `${v.rg.ko} ${v.t.ko}`, risk: { yld: v.yld, vac: v.p.vac } }; F.pend.push(p); MM.icEvent(G, 'fo.re.propose', mgrWho(F), { pid: p.id, name: p.name, amt: p.amt, side: 'sell', act: ['approve', 'reject'] }); out.push({ t: 'warn', k: 'fo', pause: 1, m: `패밀리오피스 · 부동산 매각 제안 — ${p.name} (수익률 ${(v.yld * 100).toFixed(1)}% · 공실 ${(v.p.vac * 100).toFixed(0)}%)` }); } }
  function execReBuy(G, p, out) { const F = st(G), { M, P } = G; if (F.cash < p.amt) return no('위탁 현금이 부족합니다.'); const c0 = P.cash, r = MM.reBuy(G, p.i, p.terms.ltv); if (!r.ok) { plog(G, `${p.name} 매입 실패 — ${r.msg}`, 'bad'); return r; }
    const spent = c0 - P.cash; F.cash -= spent; const pr = propOf(G, r.id); F.re.push({ id: r.id, name: p.name, cost: spent, d: M.day, lastDebt: pr.debt, lastFix: pr.fix }); plog(G, `부동산 매입: ${p.name} ${big(spent)}원 (대출 ${big(pr.debt)}원)`); MM.icEvent(G, 'fo.re.buy', mgrWho(F), { name: p.name, amt: spent }); if (out) out.push({ t: 'ok', k: 'fo', m: `패밀리오피스 · ${p.name} 매입` }); return ok(`${p.name}을(를) 매입했습니다`); }
  function execReSell(G, p, out) { const F = st(G), { P } = G, e = F.re.find(x => x.id === p.id2); if (!e) return no('위탁 건물이 아닙니다.'); const c0 = P.cash, r = MM.reSell(G, e.id); if (!r.ok) { plog(G, `${e.name} 매각 실패 — ${r.msg}`, 'bad'); return r; }
    const got = P.cash - c0; F.cash += got; F.re = F.re.filter(x => x !== e); F.real += got - e.cost; plog(G, `부동산 매각: ${e.name} → ${big(got)}원 (원가 ${big(e.cost)}원)`); MM.icEvent(G, 'fo.re.sell', mgrWho(F), { name: e.name, got }); if (out) out.push({ t: 'ok', k: 'fo', m: `패밀리오피스 · ${e.name} 매각 ${big(got)}원` }); return ok(`${e.name}을(를) 팔았습니다 — ${big(got)}원`); }
  /* 부동산 월 결산 귀속: estate.js와 같은 공식으로 위탁 건물 몫만 위탁 현금에 (같은 날 estate가 먼저 처리) */
  function reSync(G) { const F = st(G), S = G.P.re; if (!S) return; const monthDay = G.M.day > S.d0 && (G.M.day - S.d0) % 21 === 0;
    for (const e of F.re.slice()) { const p = propOf(G, e.id); if (!p) { const sd = S.sold.slice().reverse().find(x => x.d === G.M.day || x.d >= e.d), got = sd ? sd.got - e.lastDebt : 0; F.cash += Math.max(0, got); F.real += got - e.cost; F.re = F.re.filter(x => x !== e); plog(G, `${e.name}: 직접 매각으로 위탁에서 빠짐 (${big(got)}원 귀속)`, 'warn'); continue; }
      if (monthDay) { const v = MM.reView(G).find(x => x.p.id === p.id), fix = p.fix !== e.lastFix ? rnd(MM.reValue(G, p) * 0.025) : 0, net = rnd(v.noi / 12 - v.int / 12 - fix); F.cash += net; if (net > 0) F.inc += net; e.inc = (e.inc || 0) + net; e.lastFix = p.fix; }
      if (p.debt !== e.lastDebt) e.lastDebt = p.debt; } if (F.cash < 0) { F.inflow += -F.cash; F.cash = 0; } }   /* 적자는 개인 현금이 메운 것 → 위탁으로 들어온 돈 */

  /* ═════════ 메신저 연결점 (6차) ═════════
     메신저(NPC EXPERIENCE 2.0)는 사건(P.icev)의 act 중 하나를 골라 MM.icAction을 부른다. 대사 출력만으로는 아무 거래도 일어나지 않는다.
     매번 다시 검증한다: 이미 처리됨 · 만료 · 대기 목록에 없음(화면에서 먼저 처리) · 위임이 꺼짐 · 잔액 부족(실행 함수가 거절). 처리 결과는 사건에 done으로 남는다 */
  const evById = (G, id) => ((G.P.icev && G.P.icev.list) || []).find(e => e.id === +id);
  const markDone = (G, pred, act, by) => { for (const e of ((G.P.icev && G.P.icev.list) || [])) if (!e.done && pred(e)) e.done = { d: G.M.day, act, by }; };
  MM.icAction = function (G, evId, act, by) { const e = evById(G, evId), F = G.P.fo; by = by || 'messenger'; if (!e) return no('사건을 찾을 수 없습니다.'); if (e.done) return no(`이미 처리된 일입니다 (${e.done.act}, ${MM.dateOf(e.done.d)})`); if (!(e.data.act || []).includes(act)) return no('이 사건에 할 수 없는 응답입니다.');
    let r; const k = e.kind;
    if (k === 'fo.priv.propose' || k === 'fo.re.propose' || k === 'fo.trade.ask') { const p = F && F.pend.find(x => x.id === e.data.pid); if (!p) { e.done = { d: G.M.day, act: 'expired', by }; return no('이미 처리되었거나 기한(한 달)이 지난 결재입니다.'); }
      const pw = F.man.pw; if (act === 'approve' && ((p.type === 'priv' || p.type === 'follow') && !pw.priv.on || (p.type === 'reBuy' || p.type === 'reSell') && !pw.re.on)) { return no('위임 조건이 바뀌어(위임 꺼짐) 승인할 수 없습니다 — FAMILY OFFICE에서 확인하세요'); }
      r = MM.foApprove(G, p.id, act === 'approve'); }
    else if (k === 'fo.raise.ask') { if (!F.ask || F.ask.ev !== e.id) { e.done = { d: G.M.day, act: 'expired', by }; return no('지난 연봉 협상입니다.'); } r = MM.pwRaise(G, act === 'accept'); }
    else if (k === 'fo.offer') { if (!F.mgr || !F.mgr.offer || F.mgr.offer.ev !== e.id) { e.done = { d: G.M.day, act: 'expired', by }; return no('지난 이직 제안입니다.'); } r = MM.pwOffer(G, act === 'match'); }
    else if (k === 'fo.strat.suggest') { if (!F.sugg || F.sugg.ev !== e.id) { e.done = { d: G.M.day, act: 'expired', by }; return no('지난 전략 제안입니다.'); } r = MM.pwStrat(G, act === 'accept'); }
    else return no('응답이 필요 없는 사건입니다.');
    if (r && r.ok) e.done = { d: G.M.day, act, by }; return r; };

  /* ═════════ 결재 확장 ═════════ */
  const appr00 = MM.foApprove; MM.foApprove = function (G, id, yes) { const r = appr1(G, id, yes); if (r && r.ok) markDone(G, e => e.data && e.data.pid === +id && (e.kind === 'fo.priv.propose' || e.kind === 'fo.re.propose' || e.kind === 'fo.trade.ask'), yes ? 'approve' : 'reject', 'screen'); return r; };
  const appr0 = appr00; function appr1(G, id, yes) { const F = st(G), p = F.pend.find(x => x.id === +id); if (!p || !p.type) return appr0(G, id, yes); F.pend = F.pend.filter(x => x !== p);
    if (!yes) { plog(G, `반려: ${p.name} ${{ priv: '비상장 투자', follow: '후속 투자', reBuy: '부동산 매입', reSell: '부동산 매각' }[p.type]}`); if (p.type === 'priv') (F.pvSkip = F.pvSkip || []).push(p.id2); if (p.type === 'reSell') { const e = F.re.find(x => x.id === p.id2); if (e) e.keep = G.M.day; } return ok('반려했습니다'); }
    return p.type === 'priv' ? execPriv(G, p) : p.type === 'follow' ? execFollow(G, p) : p.type === 'reBuy' ? execReBuy(G, p) : execReSell(G, p); }

  /* 위임 해제: 비상장 지분 · 건물은 팔 수 없으면 직접 보유로 넘긴다 (비상장 조기 매각은 엔진에 없음) */
  const rev0 = MM.foRevoke; MM.foRevoke = function (G, mode) { const F = st(G); if (!F.act) return rev0(G, mode); const out = [], nP = F.pv.length;
    if (mode === 'sell') for (const e of F.re.slice()) execReSell(G, { id2: e.id }, out); const nR = F.re.length;
    const extra = MM.pwPrivVal(G) + MM.pwReVal(G); for (const e of F.pv) { const iv = ivOf(G, e.id); if (iv) delete iv.foBy; } F.pv = []; F.re = []; F.outflow += extra; F.pend = F.pend.filter(p => !p.type);
    const r = rev0(G, mode); if (r.ok && (nP || nR)) r.msg += ` · 비상장 ${nP}건${nR ? `, 건물 ${nR}채` : ''}는 직접 보유로 넘김${nP ? ' (비상장 지분은 조기 매각할 수 없음)' : ''}`; return r; };

  /* ═════════ 운용 책임자 심화 ═════════ 만족도(sat) · 신뢰(trust) · 연간 성과 보수 · 연봉 협상 · 이직 제안 · 사직 · 은퇴 */
  const mgrInit = m => { if (m.sat == null) { m.sat = 65; m.trust = 50; m.bonus = 0; m.yr = []; m.mem = []; } return m; };
  const remember = (m, d, k, x) => { m.mem.push({ d, k, x }); if (m.mem.length > 30) m.mem.shift(); };
  /* 성과 보수: (시장 대비 초과수익 − 낙폭 벌점 − 비용 비율) × 위탁 자산 × 10%, 연봉의 1배 상한. 손실이 나도 시장을 이겼으면 받을 수 있다 */
  MM.pwBonusCalc = function (G, y) { const F = st(G), m = F.mgr; if (!m || !y) return null; const ddPen = Math.max(0, y.mdd - 0.15) * 0.5, cost = y.nav > 0 ? (y.fees + y.sal) / y.nav : 0, score = y.ret - y.bench - ddPen - cost, amt = rnd(clamp(score, 0, 1) * Math.max(0, y.nav) * 0.1); return { score, ddPen, cost, amt: Math.min(amt, m.pay) }; };   /* 상한: 연봉 1배 (ENGINE 3 이후 시장 수익이 낮아져 2배 상한은 비용이 과했다 — t173) */
  function yearEnd(G, out) { const F = st(G), m = mgrInit(F.mgr), Y = F.reps.y[F.reps.y.length - 1]; if (!Y || Y.to !== G.M.day || m.lastYr === Y.to) return; m.lastYr = Y.to;
    const mdd = F.yMdd || 0, b = MM.pwBonusCalc(G, Object.assign({ mdd }, Y)); F.yMdd = 0; m.yr.push({ d: G.M.day, ret: Y.ret, bench: Y.bench, mdd, bonus: b.amt, score: b.score }); if (m.yr.length > 10) m.yr.shift();
    if (b.amt > 0) { const pay = Math.min(b.amt, F.cash); F.cash -= pay; MM.flow(G.P, G.M, -b.amt); F.sal += b.amt; F.bonusT = (F.bonusT || 0) + b.amt; m.bonus += b.amt; m.sat = clamp(m.sat + 12, 0, 100); plog(G, `성과 보수 ${big(b.amt)}원 — 시장 대비 ${(100 * (Y.ret - Y.bench)).toFixed(1)}%p, 낙폭 벌점 ${(b.ddPen * 100).toFixed(1)}%p, 비용 ${(b.cost * 100).toFixed(2)}%`); MM.icEvent(G, 'fo.bonus', mgrWho(F), { amt: b.amt, alpha: Y.ret - Y.bench }); remember(m, G.M.day, 'bonus', b.amt); }
    else { m.sat = clamp(m.sat - 6, 0, 100); plog(G, `성과 보수 없음 — 시장 대비 ${(100 * (Y.ret - Y.bench)).toFixed(1)}%p`); remember(m, G.M.day, 'nobonus', Y.ret - Y.bench); }
    m.trust = clamp(m.trust + (Y.ret - Y.bench) * 100, 0, 100);
    if (Y.ret - Y.bench > (m.persona === 'showoff' ? 0.02 : 0.05)) MM.icEvent(G, 'fo.perf', mgrWho(F), { ret: Y.ret, bench: Y.bench, retG: Y.retG });   /* 높은 성과: 허세 강한 전문가는 작은 성과에도 알린다 */
    /* 연봉 협상: 시장을 2%p 넘게 이기고 수익도 난 해에 3~15% 인상을 요구한다 */
    if (Y.ret - Y.bench > 0.02 && Y.ret > 0 && !F.ask) { const pct = rnd(clamp((Y.ret - Y.bench) * 50, 3, 15)); F.ask = { d: G.M.day, until: G.M.day + MON, pay: rnd(m.pay * (1 + pct / 100) / 1e6) * 1e6, pct }; F.ask.ev = MM.icEvent(G, 'fo.raise.ask', mgrWho(F), { pct, pay: F.ask.pay, act: ['accept', 'decline'] }).id; out.push({ t: 'warn', k: 'fo', pause: 1, m: `패밀리오피스 · ${m.name}이(가) 연봉 ${pct}% 인상(${big(F.ask.pay)}원)을 요청했습니다 — 한 달 안에 답하세요` }); }
    if (m.age != null) m.age += 1; }
  MM.pwRaise = function (G, yes) { const F = st(G), m = F.mgr; if (!m || !F.ask) return no('연봉 협상이 없습니다.'); mgrInit(m); const a = F.ask; F.ask = null; if (a.ev) markDone(G, e => e.id === a.ev, yes ? 'accept' : 'decline', 'any');
    if (yes) { m.pay = a.pay; m.sat = clamp(m.sat + 15, 0, 100); remember(m, G.M.day, 'raise', a.pct); plog(G, `${m.name} 연봉 ${a.pct}% 인상 → ${big(a.pay)}원`); return ok(`연봉을 ${big(a.pay)}원으로 올렸습니다`); }
    m.sat = clamp(m.sat - 20, 0, 100); remember(m, G.M.day, 'raiseNo', a.pct); plog(G, `${m.name} 연봉 인상 거절`, 'warn'); return ok('연봉 인상을 거절했습니다 — 만족도가 떨어졌습니다'); };
  MM.pwOffer = function (G, match) { const F = st(G), m = F.mgr; if (!m || !m.offer) return no('이직 제안이 없습니다.'); const o = m.offer; delete m.offer; if (o.ev) markDone(G, e => e.id === o.ev, match ? 'match' : 'letgo', 'any');
    if (match) { m.pay = o.pay; m.sat = clamp(m.sat + 10, 0, 100); m.trust = clamp(m.trust + 10, 0, 100); remember(m, G.M.day, 'matched', o.who); plog(G, `${m.name}, ${o.who} 제안에 맞춰 연봉 ${big(o.pay)}원으로 남음`); return ok(`${m.name}이(가) 남습니다 — 연봉 ${big(o.pay)}원`); }
    leave(G, `${o.who}(으)로 이직`, 'fo.offer'); return ok('보냈습니다 — 새 책임자를 뽑을 때까지 운용이 멈춥니다'); };
  function leave(G, why, kind) { const F = st(G), m = F.mgr; MM.icEvent(G, kind === 'fo.offer' ? 'fo.quit' : kind, mgrWho(F), { why }); MM.foFire(G, why); }
  function mgrMonth(G, out) { const F = st(G); if (!F.mgr) return; const m = mgrInit(F.mgr), R = MM.rng(h32(G.M.seed, 'pwm', m.key, G.M.day)); F.yMdd = Math.max(F.yMdd || 0, F.dd || 0);
    if (F.ask && G.M.day > F.ask.until) { const ev = F.ask.ev; markDone(G, e => e.id === ev, 'expired', 'engine'); F.ask = null; m.sat = clamp(m.sat - 15, 0, 100); remember(m, G.M.day, 'ignored', 1); plog(G, `${m.name} 연봉 협상에 답이 없어 만족도 하락`, 'warn'); }
    if (m.offer && G.M.day > m.offer.until) { const o = m.offer; delete m.offer; markDone(G, e => e.id === o.ev, 'expired', 'engine'); leave(G, `${o.who}(으)로 이직 (답 없음)`, 'fo.offer'); out.push({ t: 'bad', k: 'fo', pause: 1, m: `패밀리오피스 · 책임자가 ${o.who}(으)로 떠났습니다` }); return; }
    if (m.sat < 25) { leave(G, '처우 불만으로 사직', 'fo.quit'); out.push({ t: 'bad', k: 'fo', pause: 1, m: `패밀리오피스 · 책임자 ${m.name}이(가) 사직했습니다 (만족도 ${rnd(m.sat)})` }); return; }
    if (m.age >= 65 + (m.sk % 5)) { leave(G, '은퇴', 'fo.retire'); out.push({ t: 'warn', k: 'fo', pause: 1, m: `패밀리오피스 · 책임자 ${m.name}이(가) 은퇴했습니다` }); return; }
    const ev = MM.foEval(G); if (!m.offer && ev && ev.days > 126 && (ev.alpha > 0.03 || m.sk >= 80) && R.chance(m.sat > 70 ? 0.01 : 0.03)) { const who = ['경쟁 패밀리오피스', '대형 자산운용사', '라이벌 회장 측 자산관리', '해외 국부펀드'][Math.floor(R.u() * 4)]; m.offer = { who, pay: rnd(m.pay * (1.3 + 0.3 * R.u()) / 1e6) * 1e6, until: G.M.day + MON }; m.offer.ev = MM.icEvent(G, 'fo.offer', mgrWho(F), { who, pay: m.offer.pay, act: ['match', 'letgo'] }).id; out.push({ t: 'warn', k: 'fo', pause: 1, m: `패밀리오피스 · ${m.name}에게 ${who}의 이직 제안 — 연봉 ${big(m.offer.pay)}원. 한 달 안에 답하세요` }); }
    if (m.sat < 40 && !m.warned) { m.warned = G.M.day; MM.icEvent(G, 'fo.quit.intent', mgrWho(F), { sat: rnd(m.sat) }); out.push({ t: 'warn', k: 'fo', m: `패밀리오피스 · ${m.name}의 만족도가 낮습니다(${rnd(m.sat)}) — 이대로면 사직할 수 있습니다` }); } if (m.sat >= 50) m.warned = 0;
    /* 계약 만료: 만족도가 40 이상이면 같은 기간으로 갱신, 아니면 떠난다 */
    if (m.contract && G.M.day >= m.contract.end) { if (m.sat >= 40) { m.contract = { start: G.M.day, end: G.M.day + 252 * (m.term || 2), sevM: m.contract.sevM }; MM.icEvent(G, 'fo.contract', mgrWho(F), { renew: 1, until: m.contract.end }); plog(G, `${m.name} 계약 갱신 (${m.term || 2}년)`);
        if (m.base && !F.ask) { const want = rnd(m.base * MM.foAumMul(MM.foNav(G)) / 1e6) * 1e6; if (want > m.pay * 1.03) { const pct = rnd((want / m.pay - 1) * 100); F.ask = { d: G.M.day, until: G.M.day + MON, pay: want, pct, renew: 1 }; F.ask.ev = MM.icEvent(G, 'fo.raise.ask', mgrWho(F), { pct, pay: want, renew: 1, act: ['accept', 'decline'] }).id; out.push({ t: 'warn', k: 'fo', pause: 1, m: `패밀리오피스 · 재계약 — ${m.name}이(가) 커진 운용 규모에 맞춰 연봉 ${pct}% 인상을 요청합니다` }); } } } else { leave(G, '계약 만료 — 재계약 거절', 'fo.quit'); out.push({ t: 'bad', k: 'fo', pause: 1, m: `패밀리오피스 · ${m.name}이(가) 재계약을 거절하고 떠났습니다` }); return; } }
    stratSuggest(G, out);
    m.sat = clamp(m.sat + (65 - m.sat) * 0.03, 0, 100); }
  /* 운용 전략 변경 제안: 성향이 판단을 바꾼다. 신중한 사람은 낙폭이 커지면 방어로, 대담한 사람은 반등장에서 공격으로. 고집 센 성격(천재·허세)은 거절당해도 석 달 뒤 다시 말한다 */
  const DEF = ['preserve', 'income'], OFF = ['growth', 'aggressive'];
  function stratSuggest(G, out) { const F = st(G), m = F.mgr, man = F.man, c = G.M.idx.ALL.c, n = c.length, mac = MM.foAb ? MM.foAb(m, 'macro') : m.sk, r63 = (n > 63 ? c[n - 1] / c[n - 64] - 1 : 0) + (1 - mac / 100) * 0.08 * (2 * MM.rng(h32(G.M.seed, 'fomac', G.M.day >> 4)).u() - 1);   /* 8차: 거시 분석이 약하면 시장을 잘못 읽고 제안한다 */ if (F.sugg && G.M.day <= F.sugg.until) return;
    if (F.sugg && !F.sugg.done) { const ev = F.sugg.ev; markDone(G, e => e.id === ev, 'expired', 'engine'); F.sugg = null; }
    const last = (F.suggLog || []).slice(-1)[0], stubborn = m.persona === 'genius' || m.persona === 'showoff'; if (last && G.M.day - last.d < (last.no && stubborn ? 63 : 126)) return;
    let to = null, why = ''; if ((m.temper === 'cautious' || m.persona === 'cautious') && F.dd > man.lossRep / 200 && !DEF.includes(man.strat)) { to = 'income'; why = 'dd'; } else if ((m.temper === 'bold' || m.persona === 'aggressive') && r63 > 0.08 && !OFF.includes(man.strat) && man.strat !== 'custom') { to = 'growth'; why = 'rally'; }
    if (!to) return; const insist = !!(last && last.no && last.to === to); F.sugg = { d: G.M.day, until: G.M.day + MON, to, why, insist }; F.sugg.ev = MM.icEvent(G, 'fo.strat.suggest', mgrWho(F), { from: man.strat, to, why, dd: F.dd, r63, insist, act: ['accept', 'decline'] }).id;
    (F.suggLog = F.suggLog || []).push({ d: G.M.day, to }); if (F.suggLog.length > 20) F.suggLog.shift(); out.push({ t: 'warn', k: 'fo', m: `패밀리오피스 · ${m.name}이(가) 전략을 「${MM.FO_STRATS[to].ko}」(으)로 바꾸자고 합니다${insist ? ' (다시 제안)' : ''}` }); }
  MM.pwStrat = function (G, yes) { const F = st(G), s = F.sugg, m = F.mgr; if (!s || s.done || G.M.day > s.until) return no('지금 처리할 전략 제안이 없습니다.'); s.done = 1; if (s.ev) markDone(G, e => e.id === s.ev, yes ? 'accept' : 'decline', 'any'); const L = (F.suggLog || []).slice(-1)[0];
    if (yes) { MM.foMandate(G, { strat: s.to }); if (m) { m.trust = clamp(m.trust + 5, 0, 100); remember(m, G.M.day, 'stratYes', s.to); } return ok(`전략을 「${MM.FO_STRATS[s.to].ko}」(으)로 바꿨습니다`); }
    if (L) L.no = 1; if (m) { m.sat = clamp(m.sat - (m.persona === 'genius' || m.persona === 'showoff' ? 6 : 2), 0, 100); remember(m, G.M.day, 'stratNo', s.to); } return ok('전략을 그대로 둡니다'); };

  MM.pwView = function (G) { const F = st(G); return { F, pw: F.man.pw, priv: MM.pwPrivBook(G), deals: MM.pwPrivScan(G), re: (MM.reView ? MM.reView(G) : []).filter(v => F.re.some(e => e.id === v.p.id)), lots: MM.pwReScan(G).slice(0, 4), privVal: MM.pwPrivVal(G), reVal: MM.pwReVal(G), m: F.mgr ? mgrInit(F.mgr) : null }; };
  MM.pwAudit = function (G) { const F = G.P.fo, e = []; if (!F || !F.pv) return e; const ids = new Set(); for (const x of F.pv) { if (ids.has(x.id)) e.push('비상장 위탁 중복 ' + x.id); ids.add(x.id); if (!ivOf(G, x.id)) e.push('없는 비상장 투자 ' + x.id); if (!(x.frac > 0 && x.frac <= 1 + 1e-9)) e.push('위탁 비율 범위 ' + x.id); }
    for (const x of F.re || []) if (!propOf(G, x.id)) e.push('없는 위탁 건물 ' + x.id); return e; };

  /* 매일: 동기화 / 매달(패밀리오피스 월 운용 직후): 비상장 · 부동산 · 책임자 */
  const adv0 = MM.advance; MM.advance = function (G) { const res = adv0(G), F = G.P.fo; if (!F || !F.on) return res; const out = []; if (G.P.icev && G.P.icev.list.length) { const live = new Set(F.pend.map(x => x.id)); markDone(G, e => e.data && e.data.pid && e.data.act && !live.has(e.data.pid), 'expired', 'engine'); }   /* 6차: 결재가 기한 · 해제로 사라지면 사건도 만료 표시 (메신저가 응답 단추를 그리지 않게) */
    if (F.act) { st(G); privSync(G, out); reSync(G); if (F.mgr && F.mon !== F.pwMon && F.nav.length && F.nav[F.nav.length - 1].d === G.M.day) { F.pwMon = F.mon; privPlan(G, out); followPlan(G, out); rePlan(G, out); mgrMonth(G, out); if (F.mgr) yearEnd(G, out); } }
    if (out.length) { res.out.push(...out); if (out.some(e => e.pause)) res.pause = true; } return res; };
})(typeof window !== 'undefined' ? window : globalThis);
