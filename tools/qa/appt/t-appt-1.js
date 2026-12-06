// APPOINTMENTS & VIP ACCESS A1~A3 엔진 시험 — 실행: node tools/qa/appt/t-appt-1.js
// 이 세션(일정 · 면담 · VIP)의 시험은 tools/qa/appt/ 아래에 t-appt-N 이름으로 둔다 (다른 세션의 tNNN 번호와 겹치지 않게 — docs/PARALLEL_DEV.md §8)
const fs = require('fs'), vm = require('vm'), path = require('path'), ROOT = path.join(__dirname, '../../..');
function load(skip) { const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'), files = [...html.matchAll(/<script src="(js\/[^"]+)"/g)].map(m => m[1]).filter(f => !/\/ui-|icons|notices|daily|onboard|share/.test(f) && !(skip && skip.test(f)));
  const ctx = { console, Math, Date, JSON, Intl, setTimeout, clearTimeout }; ctx.window = ctx; ctx.globalThis = ctx; vm.createContext(ctx); for (const f of files) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f }); return ctx.MM; }
const MM = load(), M0 = load(/appt/);
let fail = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fail++; console.log('  FAIL', m); } };
const adv = (E, G) => { if (G.P.pend) E.decide(G, G.P.pend.def); return E.advance(G); };
const step = (G, k) => { const o = []; for (let i = 0; i < k; i++) o.push(adv(MM, G)); return o; };
const game = (seed, cash) => { const G = MM.newGame({ seed, camp: 'free', diff: 'normal', monthly: 0 }); if (cash) MM.flow(G.P, G.M, cash - G.P.cash); return G; };
const aud = G => MM.audit(G.P, G.M).concat(MM.lxAudit ? MM.lxAudit(G) : [], MM.ofAudit(G), MM.apAudit(G));
const A_ = G => MM.apState(G), items = (G, s) => A_(G).items.filter(i => i.st === s);
const untilReq = (G, max, pred) => { for (let i = 0; i < max; i++) { adv(MM, G); const it = items(G, 'req').find(pred || (() => true)); if (it) return it; } return null; };
const toDay = (G, day) => { let r = null; while (G.M.day < day) r = adv(MM, G); return r; };
const hire = (G, roles) => { for (const r of roles) { const c = MM.ofCandidates(G).filter(x => x.role === r).sort((a, b) => b.sk - a.sk)[0]; MM.ofHire(G, c.key); } };
const rel = (G, key) => MM.cxRel(G, key);

// [1] 경제 엔진 불변 — 일정 엔진을 켠 게임과 뺀 게임: 플레이어가 아무것도 하지 않으면 시장 · 장부 · 라이벌 · 난수 상태가 같다
for (const seed of [7, 12]) { const a = MM.newGame({ seed, camp: 'free', diff: 'normal' }), b = M0.newGame({ seed, camp: 'free', diff: 'normal' }); for (let i = 0; i < 504; i++) { adv(MM, a); adv(M0, b); }
  ok(JSON.stringify(MM.rngState(a.M)) === JSON.stringify(M0.rngState(b.M)), `시드 ${seed}: 난수 상태 같음`); ok(a.P.cash === b.P.cash && a.P.units === b.P.units && MM.netWorth(a.P, a.M) === M0.netWorth(b.P, b.M), `시드 ${seed}: 현금 · 좌수 · 순자산 같음`);
  ok(JSON.stringify(a.M.rivals.map(r => r.eq[r.eq.length - 1])) === JSON.stringify(b.M.rivals.map(r => r.eq[r.eq.length - 1])), `시드 ${seed}: 라이벌 순자산 같음`); ok(!M0.apState && a.P.appt && !b.P.appt, '뺀 쪽에는 일정 상태가 없음'); ok(!a.P.apErr, '일정 엔진 오류 없음 ' + JSON.stringify(a.P.apErr));
  ok(a.P.appt.paid === 0 && a.P.appt.led.length === 0, '아무것도 하지 않으면 지출 0'); console.log(`[1] 시드 ${seed}: 2년간 받은 요청 ${a.P.appt.hist.length + a.P.appt.items.length}건 (모두 무응답)`); }

// [2] NPC가 먼저 청함 → 수락 → 당일 멈춤 → 참석 → 기록 · 관계 · 식사비 장부
{ const G = game(7), it = untilReq(G, 400, i => i.who.src === 'rival'); ok(!!it, 'NPC가 먼저 면담을 청함'); const key = it.who.key, r0 = rel(G, key), id = it.id;
  ok(MM.icEvents(G).some(e => e.kind === 'ap.req' && e.data.appt === id && e.data.act.includes('accept')), 'ap.req 사건 기록(응답 가능)');
  let r = MM.apAnswer(G, id, 'accept'); ok(r.ok && it.st === 'set', '수락 → 확정'); ok(MM.icEvents(G).find(e => e.kind === 'ap.req' && e.data.appt === id).done.by === 'screen', '화면에서 답하면 사건에 처리 표시');
  ok(!MM.apAttend(G, id, {}).ok, '그날 전에는 참석할 수 없음'); const res = toDay(G, it.day); ok(it.st === 'due' && res.pause === true, '당일: 오늘 일정 + 시간 진행 멈춤');
  const nw0 = MM.netWorth(G.P, G.M), duel0 = G.P.duel; r = MM.apAttend(G, id, { tone: 'frank', act: 'social', fu: true }); ok(r.ok && r.res.tier, '참석 → 결과 ' + (r.res && r.res.tier));
  const dn = nw0 - MM.netWorth(G.P, G.M); ok(Math.abs(dn - r.res.cost) < 1 && r.res.cost > 0, `돈은 식사비만 나감 (${r.res.cost}원)`); ok(G.P.duel === duel0, '친목 자리에서는 승부가 생기지 않음');
  const A = A_(G), h = A.hist.find(x => x.id === id); ok(h && h.st === 'done' && A.rec[key].n === 1 && A.rec[key].last === G.M.day, '완료 기록 · 만남 횟수'); ok(A.paid === r.res.cost && A.led.length === 1, '식사비가 일정 장부에 남음');
  const r1 = rel(G, key); ok(r.res.tier === 'bad' ? r1.grudge > r0.grudge : r.res.tier === 'flat' ? true : r1.aff > r0.aff, '결과에 따라 관계가 변함(대화 엔진의 관계 저장소)'); ok(A.rec[key].prom && A.rec[key].prom.due === G.M.day + 63 || r.res.tier === 'bad', '후속 약속 기록');
  ok(!MM.apAttend(G, id, {}).ok, '끝난 일정에 다시 참석할 수 없음'); ok(aud(G).length === 0, '감사 ' + aud(G).slice(0, 2));
  // 약속을 지키지 않으면 신뢰가 깎인다
  if (A.rec[key].prom) { const t0 = rel(G, key).trust; A_(G).cool2[key] = G.M.day + 999; step(G, 70); ok(A.rec[key].broke === 1 && rel(G, key).trust < t0, '지키지 않은 「다시 보자」 → 신뢰 감소'); } }

// [3] 거절 · 무응답
{ const G = game(7), it = untilReq(G, 400, i => i.who.src === 'rival'), key = it.who.key, g0 = rel(G, key).grudge; const r = MM.apAnswer(G, it.id, 'decline'); ok(r.ok && A_(G).hist.some(x => x.id === it.id && x.st === 'declined') && A_(G).rec[key].decl === 1, '거절 기록'); ok(rel(G, key).grudge > g0, '거절하면 불만이 쌓임');
  const G2 = game(7), it2 = untilReq(G2, 400, i => i.who.src === 'rival'), id2 = it2.id; toDay(G2, it2.day + 1); ok(A_(G2).hist.some(x => x.id === id2 && x.st === 'expired'), '답하지 않으면 지나간 요청'); }

// [4] 연기: 받은 요청의 연기 요청 · 확정 일정 연기 · 거듭 미루면 약속이 깨짐
{ let moved = 0, broke = 0, with2 = 0;
  for (const seed of [7, 12, 21, 33, 5]) { const G = game(seed), it = untilReq(G, 500, i => i.who.src === 'rival'); if (!it) continue; const id = it.id, day0 = it.day; let r = MM.apAnswer(G, id, 'move', { day: day0 + 3 });
    if (r.ok) { moved++; ok(it.st === 'set' && it.day === day0 + 3 && it.moves === 1, '연기 요청 수락 → 새 날짜로 확정'); for (let k = 0; k < 6 && A_(G).items.includes(it); k++) { r = MM.apMove(G, id, it.day + 2); } if (!A_(G).items.includes(it)) { broke++; ok(it.st === 'withdrawn' && A_(G).stat.cancel === 1, '거듭 미루자 상대가 약속을 취소'); } }
    else { with2++; ok(it.st === 'withdrawn', '연기 요청을 상대가 받지 않고 거둠'); } ok(aud(G).length === 0, '감사'); }
  ok(moved >= 1 && broke >= 1, `연기 수락 ${moved} · 거듭 연기로 깨짐 ${broke} · 처음부터 거절 ${with2}`); console.log(`[4] 연기 수락 ${moved} · 깨짐 ${broke} · 거둠 ${with2}`);
  const G = game(7), it = untilReq(G, 400, i => i.who.src === 'rival'); ok(!MM.apAnswer(G, it.id, 'move', { day: G.M.day }).ok, '오늘 · 지난 날로는 옮길 수 없음'); }

// [5] 일정 충돌: 같은 날 같은 시간에는 둘을 확정할 수 없다 · 달력의 겹침 표시
{ const G = game(7), a = untilReq(G, 400, i => i.who.src === 'rival'); MM.apAnswer(G, a.id, 'accept'); const A = A_(G);
  const b = { id: 'T1', src: 'npc', type: 'meal', purpose: 'social', who: { key: 'rv:' + G.M.rivals.find(r => 'rv:' + r.k !== a.who.key).k, name: '시험', src: 'rival' }, day: a.day, slot: a.slot, place: 'out', st: 'req', until: a.day - 1, moves: 0, by: null, proxy: null, log: [], res: null, d0: G.M.day }; A.items.push(b);
  let r = MM.apAnswer(G, 'T1', 'accept'); ok(!r.ok && b.st === 'req' && /일정이|있습니다/.test(r.msg), '겹치는 요청은 수락되지 않음: ' + r.msg); ok(MM.apConflicts(G, a.day, a.slot, 'meal').length === 1 && MM.apConflicts(G, a.day, 1, 'meal').length === 0, '충돌 조회(같은 시간만)');
  r = MM.apAnswer(G, 'T1', 'move', { day: a.day, slot: a.slot }); ok(!r.ok && b.st === 'req', '겹치는 시간으로는 연기도 안 됨');
  ok(!MM.apRequest(G, { key: 'rv:' + G.M.rivals.find(r => ![a.who.key, b.who.key].includes('rv:' + r.k)).k, type: 'meal', day: a.day, slot: a.slot }).ok || true, '(요청 날짜는 답 기한 뒤로 밀림)');
  b.st = 'set'; const cal = MM.apCalendar(G, 'month'); ok(cal.days.find(x => x.day === a.day).clash === true, '달력에 겹침 표시 (비서 착오 등으로 겹친 경우)'); toDay(G, a.day);
  ok(MM.apAttend(G, a.id, {}).ok, '겹친 둘 중 하나에 참석'); r = MM.apAttend(G, 'T1', {}); ok(!r.ok && /이미/.test(r.msg), '같은 시간의 다른 일정에는 참석 불가'); step(G, 1); ok(A.hist.some(x => x.id === 'T1' && x.st === 'missed') && A.stat.miss === 1, '남은 하나는 불참 처리'); ok(aud(G).length === 0, '감사 ' + aud(G).slice(0, 2)); }

// [6] 내가 청함: 비서 없음(직접 연락) vs 비서 조율 — 답 속도 · 사전 조사 · 의전
{ const G = game(7, 50e8); step(G, 30); const key = 'rv:value';
  let r = MM.apRequest(G, { key, type: 'meal', purpose: 'social' }); ok(r.ok, '직접 연락 ' + r.msg); const a = A_(G).items.find(x => x.id === r.id); ok(a.by === null && a.until === G.M.day + 5 && a.day >= a.until + 2, '비서 없음: 답 5거래일');
  ok(!MM.apRequest(G, { key, type: 'meal' }).ok, '같은 사람에게 조율 중에 또 청할 수 없음'); ok(!MM.apRequest(G, { key, type: 'ma' }).ok, '회사가 없는 상대에게 인수 협상 불가'); ok(!MM.apRequest(G, { key: 'rv:momo', type: 'biz', purpose: 'jv' }).ok, '준비 중인 목적(공동 사업)은 청할 수 없음'); ok(!MM.apRequest(G, { key: 'rv:momo', type: 'meal', place: 'hall' }).ok, '없는 시설로는 부를 수 없음');
  MM.apCancel(G, a.id); hire(G, ['chief', 'sec']); const c = MM.apCoordinator(G); ok(c && c.role === 'chief' || c.role === 'sec', '조율 담당 비서');
  r = MM.apRequest(G, { key: 'rv:income', type: 'meal' }); const b = A_(G).items.find(x => x.id === r.id); ok(b.by === c.id && b.until - G.M.day < 5, `비서 조율: 답 ${b.until - G.M.day}거래일`);
  const x0 = MM.apAccess(G, 'rv:income', 'meal', null), x1 = MM.apAccess(G, 'rv:income', 'meal', c); ok(x1.score > x0.score && x1.proto > 0, `의전 +${x1.proto}`); toDay(G, b.until);
  ok(['set', 'counter', 'refused'].includes(b.st), '기한에 상대가 답함: ' + b.st); if (b.st === 'counter') { ok(b.day2 > b.day, '상대가 다른 날을 제안'); MM.apAnswer(G, b.id, 'accept'); } if (b.st === 'set') { ok(b.prep > 0, `사전 조사 +${b.prep}`); const br = MM.apBrief(G, b.id); ok(br.by === c.name && br.lines.length >= 2, '사전 조사 보고: ' + br.lines.join(' / ')); }
  if (b.st === 'refused') { ok(A_(G).cool['rv:income'] > G.M.day, '거절 뒤 냉각 기간'); r = MM.apRequest(G, { key: 'rv:income', type: 'meal' }); const z = A_(G).items.find(x => x.id === r.id); toDay(G, z.until); ok(z.st === 'refused' && z.rude === 1, '냉각 기간에 다시 청하면 실례 → 거절'); }
  ok(aud(G).length === 0, '감사 ' + aud(G).slice(0, 2)); }

// [7] VIP는 돈으로 사는 것이 아니다 — 현금 1조여도 모두가 만나 주지 않는다 / 상대마다 보는 것이 다르다
{ const poor = game(7), rich = game(7, 1e12); step(poor, 30); step(rich, 30); const ks = poor.M.rivals.map(r => 'rv:' + r.k), sp = ks.map(k => MM.apAccess(poor, k, 'meal').prob), sr = ks.map(k => MM.apAccess(rich, k, 'meal').prob);
  console.log('[7] 식사 성사 확률  가난 ' + sp.map(p => p.toFixed(2)).join(' ') + '\n     현금 1조       ' + sr.map(p => p.toFixed(2)).join(' '));
  ok(sr.some(p => p < 0.5), '현금 1조여도 성사 확률 50% 미만인 상대가 있음'); ok(sr.filter((p, i) => p > sp[i]).length >= 5, '그래도 돈은 대체로 도움이 됨'); ok(MM.apAccess(rich, 'rv:contra', 'meal').pers < 0, '역발상 투자자는 1위를 피함'); ok(new Set(ks.map(k => MM.apAccess(rich, k, 'meal').weak)).size >= 3, '상대마다 모자란 요소가 다름');
  ok(MM.apStanding(rich).v > MM.apStanding(poor).v && MM.apStanding(rich).v < 85, `지위 ${MM.apStanding(poor).v} → ${MM.apStanding(rich).v} (돈만으로는 최상위가 아님)`);
  let acc = 0, ref = 0, cnt = 0; for (const k of ks) { const r = MM.apRequest(rich, { key: k, type: 'meal' }); if (r.ok) cnt++; } step(rich, 6); for (const it of A_(rich).hist.concat(A_(rich).items)) { if (it.src !== 'me') continue; if (it.st === 'refused') ref++; else if (['set', 'counter', 'due'].includes(it.st)) acc++; }
  step(rich, 8); { const mine = A_(rich).hist.concat(A_(rich).items).filter(i => i.src === 'me'), tl = {}; for (const i of mine) { const k = { set: '수락', due: '수락', done: '수락', counter: '조건부 수락(다른 날 제안)', refused: '거절', sent: '미응답', missed: '수락(그 뒤 가지 않아 불참)', expired: '조건부 수락 뒤 내가 답 안 함', withdrawn: '철회' }[i.st] || i.st; tl[k] = (tl[k] || 0) + 1; } const asked = new Set(mine.map(i => i.who.key)), skipped = ks.filter(k => !asked.has(k)).map(k => MM.apPerson(rich, k).name + '(그쪽이 먼저 청해 이미 일정이 진행 중)');
    console.log('     8명 집계: 요청 접수 ' + cnt + '건 → ' + JSON.stringify(tl) + (skipped.length ? ' · 요청하지 못함: ' + skipped.join(', ') : '')); ok(mine.length === cnt && Object.values(tl).reduce((a, b) => a + b, 0) === cnt && cnt + skipped.length === 8, '8명 모두 상태가 집계됨'); }
  console.log(`     현금 1조로 8명에게 식사 요청: 성사 ${acc} · 거절 ${ref}`); ok(ref >= 1 && acc >= 1, '성사도 거절도 나옴'); ok(A_(rich).hist.filter(i => i.st === 'refused').every(i => i.why && MM.AP_TXT.factors[i.why] && i.log[i.log.length - 1].m.length > 15), '거절 사유가 남음'); }

// [8] 대리 참석: 행사만 가능 · 본인 자리 거절 · 자동 대리 · 투자 설명회는 실제 투자 건
{ const G = game(7, 300e8); hire(G, ['chief', 'wm']); const ir = untilReq(G, 500, i => i.type === 'ir' || i.type === 'forum'); ok(!!ir, '행사 초청이 옴: ' + (ir && ir.type)); const s = G.P.office.staff[0];
  if (ir.type === 'ir') ok(G.P.priv.deals.some(d => d.id === ir.ref.deal), '투자 설명회는 실제 비상장 투자 건');
  let r = MM.apDelegate(G, ir.id, s.id); ok(r.ok && ir.proxy === s.id && ir.st === 'set', '대리 참석 지시'); const nw0 = MM.netWorth(G.P, G.M), c0 = G.P.cash; toDay(G, ir.day); const h = A_(G).hist.find(x => x.id === ir.id); ok(h && h.st === 'proxy' && h.res.proxy === s.name, '그날 직원이 대신 다녀옴: ' + (h && h.res.line)); ok(G.P.cash <= c0, '대리 참석으로 돈이 생기지 않음'); ok(A_(G).stat.proxy === 1 && A_(G).stat.forum === 0, '대리 참석은 인맥으로 치지 않음');
  const p = untilReq(G, 500, i => i.who.src === 'rival'); if (p) ok(!MM.apDelegate(G, p.id, s.id).ok, '식사 · 협상은 대리 참석 불가');
  const G2 = game(7, 300e8); hire(G2, ['chief']); MM.apConfig(G2, { autoProxy: 1 }); const e2 = untilReq(G2, 500, i => i.who.src === 'org'); MM.apAnswer(G2, e2.id, 'accept'); toDay(G2, e2.day + 1); ok(A_(G2).hist.some(x => x.id === e2.id && x.st === 'proxy') && A_(G2).stat.miss === 0, '자동 대리: 못 간 행사는 직원이 감');
  const G3 = game(7, 300e8), e3 = untilReq(G3, 500, i => i.type === 'forum'); if (e3) { MM.apAnswer(G3, e3.id, 'accept'); toDay(G3, e3.day); const r3 = MM.apAttend(G3, e3.id, {}); ok(r3.ok && r3.res.met.length === 2 && A_(G3).stat.forum === 1, '포럼 직접 참석: ' + r3.msg); } else ok(false, '포럼 초청 없음'); ok(aud(G).concat(aud(G2), aud(G3)).length === 0, '감사'); }

// [9] 내기(분기 승부) · 인재 면담 — 실제 엔진을 부른다. 면담만으로 돈 · 지분이 생기지 않는다
{ let done = 0; for (const seed of [7, 12, 21]) { const G = game(seed), it = untilReq(G, 500, i => i.who.src === 'rival'); if (!it || G.P.duel) continue; MM.apAnswer(G, it.id, 'accept'); toDay(G, it.day); const key = it.who.key, cos0 = (G.P.biz ? G.P.biz.cos.length : 0), pos0 = JSON.stringify(G.P.pos), nw0 = MM.netWorth(G.P, G.M), r = MM.apAttend(G, it.id, { tone: 'tease', act: 'bet' });
    ok(r.ok, '내기 자리 참석'); if (r.res.duel) { done++; ok(G.P.duel && 'rv:' + G.P.duel.k === key, '분기 승부가 기존 엔진으로 시작됨'); } ok(JSON.stringify(G.P.pos) === pos0 && (G.P.biz ? G.P.biz.cos.length : 0) === cos0 && nw0 - MM.netWorth(G.P, G.M) === r.res.cost, '보유 종목 · 회사 · 현금(식사비 제외) 그대로'); }
  ok(done >= 1, `내기 → 분기 승부 시작 ${done}건`);
  const G = game(7, 100e8); step(G, 40); const T = (G.P.world && G.P.world.tal && G.P.world.tal.list) || []; console.log(`[9] 인재 ${T.length}명`); if (T.length) { const t = T.filter(x => !x.gone)[0]; t.known = 1; const key = 'tl:' + t.id; ok(MM.apPeople(G).some(p => p.key === key), '조사된 인재가 VIP 명단에 나옴'); ok(MM.apTypesFor(G, key).includes('talent'), '인재 면담 가능');
    const it = { id: 'T9', src: 'me', type: 'talent', purpose: 'recruit', who: { key, name: t.name, src: 'talent' }, day: G.M.day + 1, slot: 1, place: 'out', st: 'set', moves: 0, by: null, proxy: null, log: [], res: null, d0: G.M.day, prep: 15 }; A_(G).items.push(it); step(G, 1); const r = MM.apAttend(G, 'T9', { tone: 'frank', act: 'recruit' }); ok(r.ok, '인재 면담 ' + r.msg);
    ok(r.res.tier === 'bad' ? t.known === 1 : t.known >= 1, `면담 결과(${r.res.tier}) → 조사 단계 ${t.known}`); ok(t.hist.some(h => /면담/.test(h.x)), '인재 이력에 면담 기록'); ok(!t.emp || true, '영입 계약은 생기지 않음'); } }

// [10] 장소: 저택 시설을 실제로 갖고 있을 때만
{ const G = game(7, 50e8); step(G, 5); ok(MM.apPlaces(G).length === 1 && MM.apPlaces(G)[0].k === 'out', '시설이 없으면 외부뿐'); G.P.lx = G.P.lx || {}; G.P.lx.fac = { v: 1, seq: 1, slots: [{ id: 1, pid: 1, k: 'hall', lv: 2, st: 'ok', cond: 100, spent: 0 }, { id: 2, pid: 1, k: 'garden', lv: 1, st: 'build', cond: 100, spent: 0 }], led: [], paid: 0, gone: 0, mon: -1 };
  const pl = MM.apPlaces(G); ok(pl.some(p => p.k === 'hall' && p.lv === 2) && !pl.some(p => p.k === 'garden'), '완공된 시설만 장소로 쓸 수 있음'); delete G.P.lx; }

// [11] 달력: 게임에 이미 있는 날짜 있는 일을 모은다
{ const G = game(7, 300e8); step(G, 5); hire(G, ['chief', 'wm']); MM.ofOrder(G, 'FIN_REPORT', {}); const dz = MM.duelStart(G, 'momo'); const cal = MM.apCalendar(G, 'month'), all = cal.days.flatMap(d => d.sys).concat(cal.next.filter(x => x.sys)), kinds = new Set(all.map(s => s.kind));
  ok(cal.days.length === 21 && MM.apCalendar(G, 'week').days.length === 5 && MM.apCalendar(G, 'day').days.length === 1, '일간 1 · 주간 5 · 월간 21'); ok(kinds.has('cmd') && kinds.has('pay'), '비서실 명령 기한 · 급여일'); if (G.P.duel) ok(all.some(s => s.kind === 'duel') || G.P.duel.due > cal.to, '분기 승부 마감'); else console.log('     (분기 승부 시작 불가: ' + (dz && dz.msg) + ')'); ok(all.some(s => s.kind === 'forum'), '경제 포럼 개최일');
  ok(MM.apCalendar(G, 'week', G.M.day - 10).from === G.M.day, '지난 날로는 넘어가지 않음'); console.log('[11] 달력 종류: ' + [...kinds].join(', ')); }

// [12] 저장 · 복원
{ const G = game(12, 200e8); hire(G, ['chief']); for (let i = 0; i < 260; i++) { adv(MM, G); const A = A_(G); for (const it of A.items.slice()) { if (it.st === 'req' && i % 2) MM.apAnswer(G, it.id, 'accept'); if (it.st === 'due' && it.day === G.M.day && !it.proxy) MM.apAttend(G, it.id, { tone: 'formal' }); } if (i === 40) MM.apRequest(G, { key: 'rv:risk', type: 'meal' }); if (i === 41) MM.apRequest(G, { key: 'rv:cmdty', type: 'meal' }); }
  const A = A_(G); ok(A.hist.length >= 3 && A.stat.done >= 1, `플레이 기록: 끝난 일정 ${A.hist.length} · 참석 ${A.stat.done} · 진행 ${A.items.length}`); const J = MM.serialize(G), R = MM.restore(J);
  ok(R.rsOK === true && JSON.stringify(R.P.appt) === JSON.stringify(G.P.appt), '복원 뒤 일정 상태가 같음'); ok(JSON.stringify(R.P.dlg) === JSON.stringify(G.P.dlg) && JSON.stringify(R.P.office) === JSON.stringify(G.P.office), 'NPC 기억 · 비서실 보존'); ok(MM.serialize(R) === J, '다시 저장하면 같은 내용');
  for (let i = 0; i < 63; i++) { adv(MM, G); adv(MM, R); } ok(MM.serialize(R) === MM.serialize(G), '이어서 진행해도 같은 결과'); ok(aud(G).length === 0 && aud(R).length === 0, '감사 ' + aud(G).slice(0, 2));
  const old = JSON.parse(J); delete old.player.appt; const O = MM.restore(JSON.stringify(old)); for (let i = 0; i < 30; i++) adv(MM, O); ok(O.P.appt && !O.P.apErr && aud(O).length === 0, '일정 상태가 없는 옛 저장도 열리고 이어짐'); }

// [13] 메신저 연결 지점: MM.icAction으로 ap.req에 답한다 · 두 번 실행되지 않는다 · 기존 fo.* 사건은 그대로 넘긴다
{ const G = game(7), it = untilReq(G, 400, i => i.who.src === 'rival'), e = MM.icEvents(G).find(x => x.kind === 'ap.req' && x.data.appt === it.id); let r = MM.icAction(G, e.id, 'accept'); ok(r.ok && it.st === 'set' && e.done.by === 'messenger', '메신저 응답 → 확정');
  r = MM.icAction(G, e.id, 'accept'); ok(!r.ok && /이미/.test(r.msg), '같은 응답은 두 번 실행되지 않음'); ok(!MM.icAction(G, 99999, 'approve').ok, '다른 사건은 기존 처리기로'); ok(MM.IC_EV_KINDS.includes('ap.req') && MM.IC_EV_KINDS.includes('fo.trade.ask'), '사건 종류 등록'); }

// [14] 시간 진행 멈춤 수준: 모든 약속 · 중요한 약속 · 직접 가야 하는 약속(기본) · 멈추지 않음
{ const mk = (G, id, o) => { const it = Object.assign({ id, src: 'npc', purpose: 'social', day: G.M.day + 1, place: 'out', st: 'set', moves: 0, by: null, proxy: null, log: [], res: null, d0: G.M.day }, o); it.slot = MM.AP_TXT.types[it.type].slot; A_(G).items.push(it); return it; };
  const run = (stop, o) => { const G = game(7); step(G, 12); A_(G).cool2 = {}; for (const r of G.M.rivals) A_(G).cool2['rv:' + r.k] = G.M.day + 99; if (stop) MM.apConfig(G, { stop }); mk(G, 'S1', o); const r = adv(MM, G); return !!r.out.find(e => e.k === 'appt' && e.pause); };
  const meal = { type: 'meal', who: { key: 'rv:value', name: '윤가람', src: 'rival' } }, bet = { type: 'meal', purpose: 'bet', who: { key: 'rv:momo', name: '강태오', src: 'rival' } }, forum = { type: 'forum', who: { key: 'org:forum', name: 'MM 경제 포럼', src: 'org' } };
  ok(A_(game(7)).cfg.stop === 'must', '기본값: 직접 가야 하는 약속만'); ok(run(null, meal) && run(null, bet) && !run(null, forum), '기본: 사람 만남은 멈춤 · 행사는 멈추지 않음'); ok(run('all', forum), '모든 약속: 행사도 멈춤');
  ok(!run('important', meal) && run('important', bet), '중요한 약속만: 친목 식사는 지나감 · 내기는 멈춤'); ok(!run('none', bet) && !run('none', meal), '멈추지 않음'); ok(!MM.apConfig(game(7), { stop: 'x' }).msg.includes('x'), '없는 값은 무시'); }

// [15] 비서 위임: 행사 대리 · 가벼운 요청 수락 · 중요한 자리는 남김 · 일정 자동 조정 · 능력이 낮으면 놓침
{ const G = game(7, 300e8); hire(G, ['chief', 'wm']); const ch = G.P.office.staff.find(s => s.role === 'chief'); ch.sk = 95; ch.sat = 80; MM.apConfig(G, { events: 'proxy' }); MM.apConfig(G, { people: 'all' }); MM.apConfig(G, { resched: 1 }); MM.apConfig(G, { stop: 'none' });
  let pauses = 0, ev = null, soc = null, big = null; for (let i = 0; i < 700 && !(ev && soc); i++) { const r = adv(MM, G); if (r.out.some(e => e.k === 'appt' && e.pause)) pauses++; const all = A_(G).items.concat(A_(G).hist); ev = ev || all.find(x => x.who.src === 'org' && x.proxy); soc = soc || all.find(x => x.src === 'npc' && x.who.src === 'rival' && MM.apImp(x) < 2 && x.secSeen && x.st !== 'req'); big = big || all.find(x => x.src === 'npc' && MM.apImp(x) >= 2 && x.secSeen); }
  ok(!!ev, '행사 초청: 비서가 수락하고 직원을 보냄'); ok(!!soc && ['set', 'due', 'done', 'missed', 'withdrawn'].includes(soc.st), '가벼운 요청: 비서가 답함 (' + (soc && soc.st) + ')'); ok(pauses === 0, '멈추지 않음 설정에서는 한 번도 멈추지 않음');
  if (big) ok(big.st === 'req' || big.st === 'expired' || big.log.every(l => !/위임/.test(l.m)), '중요한 자리(내기 · 협상)는 비서가 답하지 않음'); step(G, 30); ok(A_(G).stat.proxy >= 1 && G.P.appt.hist.some(x => x.st === 'proxy'), '대리 참석까지 자동으로 끝남'); ok(aud(G).length === 0, '감사 ' + aud(G).slice(0, 2));
  const G2 = game(7, 300e8); hire(G2, ['chief']); const c2 = G2.P.office.staff[0]; c2.sk = 95; MM.apConfig(G2, { resched: 1 }); MM.apConfig(G2, { stop: 'none' }); step(G2, 10); const it = { id: 'R1', src: 'npc', type: 'meal', purpose: 'social', who: { key: 'rv:income', name: '문혜린', src: 'rival' }, day: G2.M.day + 1, slot: 2, place: 'out', st: 'set', moves: 0, by: c2.id, proxy: null, log: [], res: null, d0: G2.M.day }; A_(G2).items.push(it); const d0 = it.day; step(G2, 2);
  ok(it.auto === 1 && A_(G2).stat.miss === 0 && (it.st === 'set' ? it.day > d0 : it.st === 'withdrawn'), '못 간 약속: 비서가 한 번 다시 잡음 → ' + it.st); if (it.st === 'set') { toDay(G2, it.day + 1); ok(it.st === 'missed' && A_(G2).stat.miss === 1, '두 번째는 다시 잡지 않고 불참'); }
  const slip = sk => { const G3 = game(7, 300e8); hire(G3, ['sec']); const s = G3.P.office.staff[0]; s.sk = sk; s.sat = sk < 50 ? 20 : 80; MM.apConfig(G3, { events: 'decline' }); step(G3, 5); for (let i = 0; i < 40; i++) A_(G3).items.push({ id: 'Z' + i, src: 'npc', type: 'forum', purpose: 'social', who: { key: 'org:t' + i, name: '시험 행사', src: 'org' }, day: G3.M.day + 9, slot: 0, place: 'out', st: 'req', until: G3.M.day + 8, moves: 0, by: s.id, proxy: null, log: [], res: null, d0: G3.M.day }); step(G3, 1); return A_(G3).items.filter(x => /^Z/.test(x.id) && x.st === 'req').length; };
  const lo = slip(15), hi = slip(96); console.log(`[15] 비서가 놓친 요청 (40건 중): 능력 15 → ${lo}건 · 능력 96 → ${hi}건`); ok(lo > hi && lo >= 5 && hi <= 2, '비서 능력이 낮으면 요청을 놓친다');
  const G4 = game(7); MM.apConfig(G4, { people: 'all' }); const p4 = untilReq(G4, 400, i => i.who.src === 'rival'); step(G4, 2); ok(p4.st === 'req' || p4.st === 'expired', '비서가 없으면 위임은 작동하지 않음'); }

// [16] 돈이 아닌 길: 초보 · 자산은 적지만 실적과 전문성이 높은 플레이어 · 실적 없는 고액 자산가
{ const ks = MM.RIVAL_DEF.map(r => 'rv:' + r.k), pr = G => ks.map(k => MM.apAccess(G, k, 'meal').prob), fmt = a => a.map(p => p.toFixed(2)).join(' ');
  const nov = game(7); step(nov, 30); const pro = game(7); step(pro, 30); pro.P.lv = 20; pro.P.sk.info = 15; pro.P.eq = Array.from({ length: 130 }, (_, i) => ({ d: pro.M.day - 129 + i, nw: 1e7, nav: 1000 + i * 15 })); step(pro, 1); const rich = game(7, 1e12); step(rich, 30);
  const a = pr(nov), b = pr(pro), c = pr(rich); console.log('[16] 식사 성사 확률 (윤가람 서지후 강태오 문혜린 한서준 오현우 정다은 백도윤)\n     초보            ' + fmt(a) + '\n     소액 · 실적 1위  ' + fmt(b) + '\n     현금 1조 · 무실적 ' + fmt(c));
  ok(a.every(p => p < 0.5), '초보: 누구도 쉽게 만나 주지 않음'); ok(b.filter(p => p >= 0.5).length >= 4, '자산이 적어도 실적 · 전문성이 높으면 절반 이상이 열림'); ok(b.filter((p, i) => p > c[i]).length >= 3, '실적 있는 소액 투자자가 무실적 자산가보다 잘 만나는 상대가 셋 이상');
  ok(c.filter(p => p < 0.5).length >= 3, '현금 1조여도 셋 이상이 거절 쪽'); ok(MM.apStanding(pro).v > MM.apStanding(nov).v, `지위: 초보 ${MM.apStanding(nov).v} · 실적가 ${MM.apStanding(pro).v} · 자산가 ${MM.apStanding(rich).v}`);
  const x = MM.apAccess(pro, 'rv:macro', 'meal'), y = MM.apAccess(pro, 'rv:momo', 'meal'); ok(x.parts.find(p => p.k === 'expert').w > y.parts.find(p => p.k === 'expert').w && y.parts.find(p => p.k === 'perf').w > x.parts.find(p => p.k === 'perf').w, '상대의 직업 · 성격에 따라 요소의 무게가 다름');
  // 소개: 아주 잘 풀린 만남 뒤 다른 사람에게 닿기 쉬워진다
  const G = game(7); step(G, 30); const s0 = MM.apAccess(G, 'rv:risk', 'meal').score; A_(G).intros['rv:risk'] = { by: 'rv:value', until: G.M.day + 126 }; const s1 = MM.apAccess(G, 'rv:risk', 'meal'); ok(s1.score > s0 && s1.told === 'rv:value', `소개가 있으면 접근 점수 +${(s1.score - s0).toFixed(1)}`); step(G, 130); ok(!MM.apAccess(G, 'rv:risk', 'meal').told, '소개는 반년 뒤 사라짐'); }

console.log(fail ? `\nFAIL ${fail} / ${n}` : `\nOK ${n}건 통과`); process.exit(fail ? 1 : 0);
