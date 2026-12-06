/* 알림 전달 계층(js/notify.js) · 결정 미루기(js/dec-later.js) · 금액 단위(js/money.js) — 8.7.1 알림·결정 세션 */
const test = require('node:test'), assert = require('node:assert');
const loadEngine = require('./load-engine');
const MM = loadEngine();

test('금액 단위: 크기에 따라 원 · 만 · 억 · 조, 작은 손실이 0으로 보이지 않는다 (K-04)', () => {
  const m = v => MM.money(v);
  assert.strictEqual(m(-30000), '-3만 원'); assert.strictEqual(m(-3000), '-3,000원'); assert.strictEqual(m(0), '0원'); assert.strictEqual(m(0.4), '0원'); assert.strictEqual(m(-0.4), '0원');
  assert.strictEqual(m(35000), '3.5만 원'); assert.strictEqual(m(12345678), '1,235만 원'); assert.strictEqual(m(99996000), '1억 원');
  assert.strictEqual(m(150000000), '1.5억 원'); assert.strictEqual(m(-1.25e9), '-12.5억 원'); assert.strictEqual(m(3.2e10), '320억 원'); assert.strictEqual(m(9.9999e11), '1조 원');
  assert.strictEqual(m(1.234e13), '12.3조 원'); assert.strictEqual(m(2.5e15), '2,500조 원');
  assert.strictEqual(MM.money(30000, { sign: true }), '+3만 원'); assert.strictEqual(MM.pnl(0), '±0원'); assert.strictEqual(MM.money(-30000, { unit: false }), '-3만');
  for (const v of [-49999, -5001, -1, 1, 4999, 5e7, -5e7, 1e8 - 1, 1e12 - 1]) { const s = MM.money(v); assert.ok(!/^-?0[.,]?0*\s*(만|억|조)/.test(s), v + ' → ' + s); assert.ok(v < 0 ? s.startsWith('-') : !s.startsWith('-'), '부호 ' + v); }
});

test('등급 분류: 위기는 긴급, 일상 대화는 사람, 체결 · 시세는 요약 — 사건은 지우지 않는다', () => {
  const G = MM.newGame({ seed: 11, camp: 'free', diff: 'normal' });
  const c = e => MM.ntfClass(e, G).lv;
  assert.strictEqual(c({ t: 'bad', m: '[알파] 현금이 부족해 부도 위기', bid: 1, pause: true }), 'CRITICAL');
  assert.strictEqual(c({ t: 'bad', k: 'risk', m: '협박 편지가 도착했습니다', go: 'tax' }), 'CRITICAL');
  assert.strictEqual(c({ t: 'gold', k: 'dec', m: '결정 대기 — …' }), 'IMPORTANT');
  assert.strictEqual(c({ t: 'ok', k: 'fill', m: '체결: 노바 10주' }), 'DIGEST');
  assert.strictEqual(c({ t: 'ok', k: 'mkt', m: '종합지수 +2.1%' }), 'DIGEST');
  assert.strictEqual(c({ t: '', m: '새 컬렉션 출시', k: 'life' }), 'DIGEST');
  assert.strictEqual(c({ t: 'gold', k: 'lv', m: '레벨 2 달성' }), 'NORMAL');
  assert.strictEqual(c({ t: 'bad', k: 'rival', m: '윤가람에게 추월당했습니다' }), 'NORMAL');
  assert.strictEqual(c({ t: '', m: '라이벌 잡담', lv: 'SOCIAL' }), 'SOCIAL');
});

test('같은 원인의 반복은 한 줄로 묶이고, 30일 안에 3번이면 띄우지 않는다(긴급은 예외)', () => {
  const G = MM.newGame({ seed: 12, camp: 'free', diff: 'normal' });
  const e = n => ({ t: 'ok', k: 'store', bid: 7, m: `[카페 A] 이번 달 매출 ${n}만 원` });
  let r = MM.ntfIngest(G, [e(100)]); assert.strictEqual(r.length >= 1, true); const id = r[0].it.id; assert.ok(r[0].toast);
  MM.advance(G); r = MM.ntfIngest(G, [e(120)]); assert.strictEqual(r[0].it.id, id); assert.strictEqual(r[0].it.n, 2); assert.ok(r[0].toast);
  MM.advance(G); r = MM.ntfIngest(G, [e(130)]); assert.strictEqual(r[0].it.n, 3); assert.ok(r[0].it.mute); assert.ok(!r[0].toast, '세 번째 반복은 띄우지 않음');
  const crit = { t: 'bad', bid: 7, pause: true, m: '[카페 A] 자금 부족 — 부도 위기' }; for (let i = 0; i < 4; i++) { MM.advance(G); r = MM.ntfIngest(G, [crit]); } assert.ok(r[0].toast, '긴급은 반복돼도 띄움'); assert.ok(!r[0].it.mute);
  assert.strictEqual(MM.ntfList(G, { lv: 'CRITICAL' }).length, 1);
});

test('읽음 · 전체 읽음 · 중요만 보기 · 설정 · 요약', () => {
  const G = MM.newGame({ seed: 13, camp: 'free', diff: 'normal' });
  MM.ntfIngest(G, [{ t: 'bad', k: 'risk', m: '협박 편지', go: 'tax' }, { t: 'ok', k: 'fill', m: '체결 1' }, { t: 'gold', k: 'dec', m: '결정 대기' }, { t: '', k: 'deal', m: '새 스타트업 투자 제안' }]);
  let u = MM.ntfUnread(G); assert.strictEqual(u.all, 4); assert.strictEqual(u.CRITICAL, 1); assert.strictEqual(u.IMPORTANT, 1);
  assert.strictEqual(MM.ntfList(G, { imp: 1 }).length, 2);
  const it = MM.ntfList(G, { lv: 'CRITICAL' })[0]; assert.strictEqual(JSON.stringify(it.go), JSON.stringify({ act: 'nav', v: 'tax', tab: null }));
  MM.ntfRead(G, it.id); assert.strictEqual(MM.ntfUnread(G).all, 3); MM.ntfRead(G, 'all'); assert.strictEqual(MM.ntfUnread(G).all, 0);
  MM.ntfCfg(G, { toast: { NORMAL: 0, CRITICAL: 0 }, cat: { biz: 0 } }); const c = MM.ntfState(G.P).cfg; assert.strictEqual(c.toast.NORMAL, 0); assert.strictEqual(c.toast.CRITICAL, 1, '긴급은 끌 수 없음');
  let r = MM.ntfIngest(G, [{ t: '', k: 'deal', m: '다른 제안 하나' }, { t: 'bad', bid: 3, pause: true, m: '[B] 파산 위기' }]); assert.ok(!r[0].toast); assert.ok(r[1].toast, '분야를 꺼도 긴급은 띄움');
  const D = MM.ntfDigest(G, 21); assert.strictEqual(D.total, 6); assert.strictEqual(D.by.CRITICAL, 2); assert.ok(D.top.length >= 2);
  assert.strictEqual(MM.ntfAudit(G).length, 0);
});

test('비서실이 있으면 일상 · 요약 알림을 대신 분류하고 한 달마다 브리핑을 올린다', () => {
  const G = MM.newGame({ seed: 7, camp: 'free', diff: 'normal' }), { P, M } = G; for (let i = 0; i < 25; i++) MM.advance(G);
  MM.flow(P, M, 1e10); const O = MM.ofState(G), m = Math.floor((M.day - O.d0) / 21); assert.ok(MM.ofHire(G, `${m}-sec-0`).ok, '비서 고용');
  assert.ok(MM.ntfSecretary(G)); let r = MM.ntfIngest(G, [{ t: 'ok', k: 'fill', m: '체결 2' }]); assert.ok(r[0].it.read && r[0].it.sec);
  for (let i = 0; i < 25; i++) { MM.advance(G); MM.ntfIngest(G, []); } assert.ok(MM.ntfList(G, {}).some(x => /브리핑/.test(x.m)), '월간 브리핑');
});

test('NPC 대사함에서 새 것만 가져오고 사람 등급으로 둔다 — NPC 엔진은 고치지 않는다', () => {
  const G = MM.newGame({ seed: 11, camp: 'free', diff: 'normal' }); for (let i = 0; i < 400; i++) { const r = MM.advance(G); MM.ntfIngest(G, r.out); }
  const ppl = MM.ntfList(G, { cat: 'people' }); assert.ok(ppl.length > 0); assert.ok(ppl.every(x => x.lv === 'SOCIAL' || x.lv === 'NORMAL' || x.lv === 'IMPORTANT'));
  const n0 = MM.ntfState(G.P).items.length; MM.ntfIngest(G, []); assert.strictEqual(MM.ntfState(G.P).items.length, n0, '같은 대사를 두 번 넣지 않음');
  const un = MM.ntfUnread(G); assert.ok(un.SOCIAL + un.DIGEST > un.CRITICAL + un.IMPORTANT, '중요 표시는 일부만');
});

/* 결정 카드를 하나 만든다: 3년을 돌려 처음 생긴 카드를 쓴다 */
function firstCard(seed, want) {
  const G = MM.newGame({ seed, camp: 'free', diff: 'normal' }); G.P.ntf = null; MM.ntfCfg(G, { dec: 'all' });   // 모두 멈춤: 카드가 P.pend에 남는다
  for (let i = 0; i < 252 * 4; i++) { const r = MM.advance(G); if (r.dec && G.P.pend && (!want || want(G.P.pend))) return G; }
  return null;
}
test('결정의 순간: 나중에 → 시간이 흐른다 → 다시 열어 결정 / 기한이 지나면 기본 대응 (K-07)', () => {
  const G = firstCard(11); assert.ok(G, '카드 없음'); const P = G.P, D = P.pend, m = MM.decMeta(G, D);
  assert.ok(m.exp > G.M.day && m.defKo); const id = D.id, decs0 = P.decs.length;
  const r = MM.decLater(G); assert.ok(r.ok, r.msg); assert.strictEqual(P.pend, null); assert.strictEqual(MM.decQueue(G).length, 1);
  MM.advance(G); assert.strictEqual(MM.decQueue(G).length, 1, '하루 지나도 남아 있음(예전엔 바로 기본 선택)');
  assert.ok(MM.decOpen(G, id).ok); assert.strictEqual(P.pend.id, id); const d = MM.decide(G, 0); assert.ok(d.ok); assert.ok(P.decs.some(x => x.id === id)); assert.strictEqual(MM.decQueue(G).filter(x => x.id === id).length, 0); assert.ok(P.decs.length > decs0);
  // 기한 경과
  const G2 = firstCard(11), D2 = G2.P.pend, exp = MM.decMeta(G2, D2).exp; MM.decLater(G2); let out = [];
  while (G2.M.day < exp) { const rr = MM.advance(G2); out = out.concat(rr.out); if (G2.P.pend) G2.P.pend = null; }
  assert.strictEqual(MM.decQueue(G2).filter(x => x.id === D2.id).length, 0); const rec = G2.P.decs.find(x => x.id === D2.id); assert.ok(rec && rec.exp === 1 && rec.pick === D2.def, '기본 대응 적용 기록');
  assert.ok(out.some(e => e.k === 'dec' && /기한 경과/.test(e.m)), '기한 경과 알림');
  assert.strictEqual(MM.decAudit(G2).length, 0);
});
test('결정의 순간: 무시 = 기본 대응, 위임 = 담당자 선택, 긴급이 아닌 카드는 시간을 멈추지 않는다', () => {
  const G = firstCard(11); const D = G.P.pend, r = MM.decIgnore(G); assert.ok(r.ok); const rec = G.P.decs[G.P.decs.length - 1]; assert.strictEqual(rec.pick, D.def); assert.strictEqual(rec.ign, 1);
  assert.ok(!MM.decDelegate(G).ok);
  // 비서실 자산관리 담당에게 위임
  const G2 = firstCard(11), { P, M } = G2; MM.flow(P, M, 1e10); const O = MM.ofState(G2), mm = Math.floor((M.day - O.d0) / 21); const h = MM.ofHire(G2, `${mm}-wm-0`); assert.ok(h.ok, h.msg);
  const w = MM.decWho(G2, P.pend); assert.ok(w && w.name); const r2 = MM.decDelegate(G2); assert.ok(r2.ok, r2.msg); assert.strictEqual(P.decs[P.decs.length - 1].by, w.name);
  // 기본 설정(긴급만 멈춤): 3년 동안 멈춘 카드는 모두 긴급 등급
  const G3 = MM.newGame({ seed: 23, camp: 'free', diff: 'normal' }); let stops = 0, queued = 0;
  for (let i = 0; i < 252 * 3; i++) { const rr = MM.advance(G3); if (rr.dec) { stops++; const lv = MM.decMeta(G3, rr.dec).lv; assert.strictEqual(lv, 'CRITICAL'); } if (rr.out.some(e => e.k === 'dec' && e.dq)) queued++; }
  assert.ok(queued > 0, '미룬 결정으로 들어간 카드가 있어야 함'); assert.strictEqual(MM.decAudit(G3).length, 0);
});
test('저장 · 복원: 알림함과 미룬 결정이 그대로 돌아오고, 옛 저장(필드 없음)도 열린다', () => {
  const G = firstCard(11); MM.decLater(G); MM.ntfIngest(G, [{ t: 'bad', k: 'risk', m: '협박', go: 'tax' }]); const raw = MM.serialize(G), G2 = MM.restore(raw);
  assert.strictEqual(MM.decQueue(G2).length, 1); assert.strictEqual(MM.ntfList(G2, { lv: 'CRITICAL' }).length, 1); assert.strictEqual(JSON.stringify(G2.P.ntf), JSON.stringify(G.P.ntf));
  const old = JSON.parse(raw); delete old.player.ntf; delete old.player.dq; const G3 = MM.restore(JSON.stringify(old)); for (let i = 0; i < 30; i++) MM.advance(G3);
  assert.deepStrictEqual(MM.ntfIngest(G3, []).length >= 0, true); assert.ok(Array.isArray(G3.P.dq)); assert.strictEqual(MM.decAudit(G3).length, 0);
});

test('회사 결정 카드는 등급과 상관없이 선택 창을 연다 — 미룬 결정으로 숨기지 않는다 (8.7.6, Jane 플레이 버그)', () => {
  const G = MM.newGame({ seed: 21, camp: 'free', diff: 'normal', monthly: 0 }); MM.flow(G.P, G.M, 8000e8 - G.P.cash);
  for (let i = 0; i < 21; i++) { MM.advance(G); if (G.P.pend) MM.decide(G, G.P.pend.def); }
  assert.ok(MM.bizFound(G, { mk: 'soft', name: '결정시험', tick: 'DECT', cap: 300e8 }).ok);
  const seen = {};
  for (let i = 0; i < 1500 && Object.keys(seen).length < 2; i++) {
    const r = MM.advance(G), P = G.P;
    for (const D of P.dq || []) assert.ok(!D.biz, '회사 결정이 미룬 결정으로 빠짐: ' + D.title);
    if (r.dec && r.dec.biz) { assert.strictEqual(P.pend, r.dec, '회사 결정은 열린 카드로 남는다'); assert.ok(MM.decMeta(G, r.dec).stop); seen[r.dec.urg] = 1; }
    if (P.pend) MM.decide(G, P.pend.def);
  }
  assert.ok(Object.keys(seen).some(u => u !== '긴급'), '긴급이 아닌 회사 결정도 창으로 열린 경우를 확인 — 본 등급: ' + Object.keys(seen).join(','));
});
