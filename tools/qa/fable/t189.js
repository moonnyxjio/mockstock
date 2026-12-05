// V8.6 점포 법인 — 곁가지 경로와 실패 경로. 한 판을 법인 단계까지 키운 뒤 저장해, 갈래마다 그 저장에서 다시 시작한다.
// A 8.6 이전 저장(직영 매출 기록 없음) · B 수요예측 실패 → 청산 · C 현금 고갈 → 부도 · D 공개매수(자진 상장폐지) · E 블록딜로 의결권 상실 · F 회사 수 한도 · G 상장 전 지주회사 편입 → 상장
// 사용: node tools/qa/fable/t189.js [seed]
const p = require('path').join(__dirname, '../../../js') + '/'; globalThis.window = globalThis;
['build', 'data', 'engine', 'ledger', 'analytics', 'savecodec', 'game', 'drama', 'biz', 'world', 'talent', 'tech', 'deal', 'group', 'exit', 'life', 'estate', 'store', 'gov', 'academy', 'board', 'office-text', 'office', 'mansion', 'family', 'wealth', 'dialogue'].forEach(f => require(p + f + '.js'));
const MM = globalThis.MM, SEED = +process.argv[2] || 31, jo = v => (Math.abs(v) >= 1e8 ? (v / 1e8).toFixed(1) + '억' : Math.round(v / 1e4) + '만');
let fail = 0, tag = ''; const ok = (c, m) => { if (!c) { fail++; console.log('  FAIL [' + tag + ']', m); } return c; };
const aud = G => [].concat(MM.audit(G.P, G.M), MM.sbAudit(G), MM.lxAudit(G), MM.bizAudit(G.P), MM.govAudit(G), MM.exAudit(G), MM.grpAudit(G), MM.maAudit(G), MM.talAudit(G), MM.techAudit(G), MM.worldAudit(G));
const step = (G, n) => { for (let i = 0; i < n; i++) { if (G.P.pend) MM.decide(G, G.P.pend.def); MM.advance(G); } };
const coOf = G => G.P.biz.cos.find(c => c.kind === 'store'), br = G => G.P.sb.brands.find(x => x.name === '한잔');
// 순자산이 한 층에서만 세어지는지 + 모든 감사
const chk = (G, t) => { const { P, M } = G, w = MM.wealth(P, M), sbMine = MM.sbView(G).reduce((s, x) => s + x.value, 0), coMine = P.biz.cos.reduce((s, x) => s + (x.owner === 'me' && !x.dead && !MM.bizParent(G, x) ? MM.bizMyValue(P, M, x) : 0) + (x.dead ? 0 : x.inv.reduce((a, i) => a + (i.by === 'me' ? (x.listed ? i.sh * x.listed.last : (i.sh / x.shares) * MM.bizValue(P, M, x)) : 0), 0)), 0), other = w.total - w.fin - sbMine - coMine, a = aud(G);
  if (a.length) console.log('   감사:', a.slice(0, 4).join(' / ')); ok(a.length === 0, '감사 (' + t + ')'); ok(Math.abs(other) < Math.abs(w.total) * 1e-9 + 2, `겹쳐 세지 않음 (${t}) 차이 ${Math.round(other)}`); return w.total; };
const toBook = G => { const c = coOf(G); for (let m = 0; m < 8 && !(c.ipo && c.ipo.st === 'book'); m++) step(G, 21); return c; };
const list = (G, mult) => { const c = toBook(G); let r = MM.bizIpoPrice(G, c.id, mult || 0.9); for (let i = 0; i < 10 && r.ok && r.fail; i++) { step(G, 21); r = MM.bizIpoPrice(G, c.id, 0.85); } return c; };

// ── 법인 단계까지 키운 판
const G0 = MM.newGame({ seed: SEED, camp: 'free', diff: 'normal', monthly: 0 }); MM.flow(G0.P, G0.M, 300e8 - G0.P.cash); G0.P.tier = MM.TIERS.length - 1; step(G0, 21);
{ const id = MM.sbFound(G0, 'cafe', '한잔', 'univ').id, b = br(G0), R = ['new', 'local', 'univ', 'std', 'new', 'local', 'cbd', 'univ', 'new', 'std']; MM.sbSet(G0, id, { ops: 3, mkt: 2, mgr: 1 });
  for (let m = 0; m < 200 && !(b.corp && b.corp.inv.length && b.fr >= 5 && MM.sbIpoCheck(G0, b).ok); m++) { step(G0, 21); if (b.own < 12 && m % 3 === 0) MM.sbOpen(G0, id, 1, R[b.own % R.length]); if (!b.fz && m > 36) MM.sbFranchise(G0, id, {}); if (!b.corp && MM.sbIncorpCheck(G0, b).ok) MM.sbIncorp(G0, id); if (b.corp && !b.corp.inv.length) MM.sbStake(G0, id, 0.2); }
  tag = '준비'; ok(b.corp && b.corp.inv.length === 1 && b.fr >= 5 && MM.sbIpoCheck(G0, b).ok, '법인 · 투자자 1 · 가맹점 · 상장 요건'); chk(G0, '준비'); console.log(`[준비] ${Math.round(G0.M.day / 252)}년차 · 직영 ${b.own} 가맹 ${b.fr} · 점포 평가 ${jo(MM.sbView(G0)[0].full)}`); }
const SAVE = MM.serialize(G0), fresh = () => MM.restore(SAVE);

// ── A. 8.6 이전 저장: 손익 기록에 직영 매출(ro) · 본부 수입(hr) · 원가(cg)가 없다
{ tag = 'A 옛 저장'; const J = JSON.parse(SAVE); for (const b of J.player.sb.brands) for (const h of b.hist) { delete h.ro; delete h.hr; delete h.cg; } const G = MM.restore(JSON.stringify(J)), b = br(G), w0 = chk(G, '불러오기'); ok(Math.abs(w0 - MM.wealth(G0.P, G0.M).total) < 1, '옛 기록이어도 순자산은 같다');
  const ck = MM.sbIpoCheck(G, b); ok(ck.ok, '옛 기록으로 상장 요건을 잰다: ' + ck.L.map(x => x[2]).join(' · ')); const r = MM.sbIpoStart(G, b.id, { tick: 'HANJ', cap: 1e8 }), c = coOf(G); ok(r.ok && c, '옮김'); const w1 = chk(G, '옮긴 직후'); ok(Math.abs(w1 - w0) < MM.bizValue(G.P, G.M, c) * 2e-6 + 2, '옮겨도 순자산 그대로');
  ok(c.fin.every(f => f.pre === 2 || f.pre === 1) && c.fin.some(f => f.pre === 2) && c.fin.every(f => f.rev >= 0 && Math.abs(f.rev - f.cogs - f.sga - f.mktg - f.over - f.ni) <= 2), '어림한 과거 행도 항목 합이 맞고, 어림 표시(pre: 2)가 붙는다'); list(G); ok(c.listed, '상장'); step(G, 126); chk(G, '상장 반년 뒤');
  ok(c.fin.slice(-3).every(f => !f.pre), '옮긴 뒤 행은 실제 기록'); console.log(`[A] 과거 매출(어림) ${jo(c.fin.filter(f => f.pre).slice(-12).reduce((s, f) => s + f.rev, 0))} · 옮긴 뒤 월 매출 ${jo(c.fin[c.fin.length - 1].rev)} · 주가 ${c.listed.last}`); }

// ── B. 수요예측 실패가 이어진 뒤 청산
{ tag = 'B 실패·청산'; const G = fresh(), b = br(G); MM.sbIpoStart(G, b.id, { tick: 'HANJ', cap: 1e8 }); const c = toBook(G), fair0 = MM.bizIpoFair(G, c); let nf = 0; for (let i = 0; i < 3; i++) { const r = MM.bizIpoPrice(G, c.id, 1.3); if (r.fail) nf++; ok(!MM.bizIpoPrice(G, c.id, 0.8).ok || c.listed, '수요예측은 한 달에 한 번'); if (c.listed) break; step(G, 21); }
  console.log(`[B] 30% 비싸게 불러 실패 ${nf}번 · 기준 공모가 ${fair0} → ${c.listed ? '(상장됨)' : MM.bizIpoFair(G, c)}`); chk(G, '실패 뒤');
  if (!c.listed) { const w0 = MM.wealth(G.P, G.M).total, cash0 = G.P.cash, st = c.own / c.shares, r = MM.bizClose(G, c.id); ok(r.ok && c.dead && !br(G), '청산: 회사와 브랜드가 함께 닫힌다 — ' + r.msg); const w1 = chk(G, '청산 뒤'); ok(G.P.cash > cash0, '잔여 재산이 내 계좌로'); ok(G.P.sb.closed.some(x => x.name === '한잔' && x.how === '청산'), '폐업 기록'); console.log(`   청산 전 순자산 ${jo(w0)} → 뒤 ${jo(w1)} · 회수 ${jo(G.P.cash - cash0)} (내 지분 ${(st * 100).toFixed(1)}%)`); ok(w1 < w0, '청산하면 영업 가치는 사라진다'); step(G, 63); chk(G, '청산 석 달 뒤'); } }

// ── C. 현금 고갈 → 부도
{ tag = 'C 부도'; const G = fresh(), b = br(G); MM.sbIpoStart(G, b.id, { tick: 'HANJ', cap: 1e8 }); const c = list(G); ok(c.listed, '상장'); step(G, 21); c.cash -= 500e8; c.retained -= 500e8;   /* 장부를 맞춘 채 큰 손실을 넣는다 */ chk(G, '손실 직후'); ok(MM.bizValue(G.P, G.M, c) === 0, '빚이 가치를 넘으면 회사 값은 0 (음수가 되지 않는다)');
  let n = 0; while (!c.dead && n++ < 12) step(G, 21); ok(c.dead && c.deadWhy === '현금 고갈', `현금 마이너스가 이어지면 부도 (${n}개월)`); ok(!br(G) && G.P.sb.closed.some(x => x.name === '한잔' && x.how === '부도'), '브랜드도 문을 닫는다'); step(G, 5); ok(!G.M.assets.HANJ.active, '상장폐지'); chk(G, '부도 뒤'); step(G, 63); chk(G, '부도 석 달 뒤'); console.log(`[C] ${n}개월 만에 부도 · 종목 거래 정지`); }

// ── D. 공개매수 → 자진 상장폐지 → 비상장 법인으로 계속
{ tag = 'D 상폐'; const G = fresh(), b = br(G); MM.sbIpoStart(G, b.id, { tick: 'HANJ', cap: 1e8 }); const c = list(G); for (let m = 0; m < 7; m++) step(G, 21); const o = MM.exTenderOffer(G, c.id); ok(!o.no, '공개매수 조건: ' + (o.no || `${(o.pct * 100).toFixed(1)}% · ${jo(o.cost)}`)); const w0 = chk(G, '공개매수 전'), r = MM.exTender(G, c.id); ok(r.ok && !c.listed && c.pub === 0, '상장폐지: ' + r.msg); const w1 = chk(G, '공개매수 뒤'); console.log(`[D] 순자산 ${jo(w0)} → ${jo(w1)} (웃돈 ${(o.prem * 100).toFixed(0)}%)`);
  ok(!MM.bizIpoStart(G, c.id, 0.2, 0).ok, '자진 상장폐지한 회사는 다시 상장할 수 없다'); ok(MM.bizInject(G, c.id, 1e8).ok, '비상장으로 돌아오면 추가 출자 가능'); const n0 = b.own; ok(MM.sbOpen(G, b.id, 1, 'std').ok && b.own === n0 + 1, '점포 운영은 그대로'); for (let m = 0; m < 6; m++) step(G, 21); chk(G, '상폐 반년 뒤'); ok(c.m > 0 && !c.dead, '계속 결산'); }

// ── E. 블록딜을 거듭해 의결권을 잃는다
{ tag = 'E 경영권 상실'; const G = fresh(), b = br(G); MM.sbIpoStart(G, b.id, { tick: 'HANJ', cap: 1e8 }); const c = list(G); for (let m = 0; m < 7; m++) step(G, 21); let n = 0; while (c.owner === 'me' && n++ < 40) { const r = MM.exBlock(G, c.id, 0.3); if (!r.ok) step(G, 63); chk(G, '블록딜 ' + n); }
  ok(c.owner !== 'me', `경영권 상실 (${n}번째)`); ok(!MM.sbCanRun(G, b) && !MM.sbSet(G, b.id, { ops: 1 }).ok, '브랜드에 손댈 수 없다'); const v = MM.sbView(G).find(x => x.b === b); ok(v.value === 0 && v.coValue === 0 && v.my === 0, '점포 화면 자료: 내 몫 0'); const pos = G.P.pos.HANJ; console.log(`[E] ${n}번 만에 상실 · 남은 계좌 보유 ${pos ? pos.qty : 0}주`); for (let m = 0; m < 14; m++) step(G, 21); chk(G, '상실 1년 뒤'); ok(!c.dead && (c.divAll || 0) > 0, '새 주인은 해마다 배당한다'); }

// ── F. 회사 수 한도
{ tag = 'F 한도'; const G = fresh(), b = br(G); ok(MM.bizFound(G, { mk: 'soft', name: '자리채움', tick: 'FILL', cap: 5e8 }).ok, '회사 하나'); G.P.cfg.maxCo = 1; const r = MM.sbIpoStart(G, b.id, { tick: 'HANJ', cap: 1e8 }); ok(!r.ok && !b.cid && !coOf(G), '한도가 차면 옮기지 않는다: ' + r.msg); ok(!MM.sbIpoStart(fresh(), b.id, { tick: 'HANJ', cap: 1e7 }).ok, '운영자금 5,000만 원 미만은 거절'); chk(G, '거절 뒤'); }

// ── G. 상장 전에 지주회사 밑으로 넣고, 그 상태로 상장한다 (구주 매출 대금은 지주회사로)
{ tag = 'G 지주 → 상장'; const G = fresh(), b = br(G), hd = MM.bizFound(G, { hold: 1, mk: 'hold', name: '한잔홀딩스', tick: 'HJH', cap: 5e8 }); MM.sbIpoStart(G, b.id, { tick: 'HANJ', cap: 1e8, newPct: 0.2, oldPct: 0.2 }); const c = coOf(G), w0 = chk(G, '편입 전'), r = MM.grpMove(G, c.id, hd.c.id); ok(r.ok && c.par === hd.c.id, '비상장 점포 법인 편입: ' + r.msg); const w1 = chk(G, '편입 뒤'); ok(Math.abs(w1 / w0 - 1) < 1e-4, '편입 전후 순자산');
  ok(!MM.grpMove(G, hd.c.id, c.id).ok && !MM.bizFound(G, { mk: 'soft', name: '자식', tick: 'KID', cap: 1e8, par: c.id }).ok, '점포 법인은 자회사를 두지 않는다'); const hc = hd.c.cash; list(G); ok(c.listed && hd.c.cash > hc, `상장: 구주 매출 대금 ${jo(hd.c.cash - hc)}이 지주회사 현금으로`); for (let m = 0; m < 8; m++) step(G, 21); chk(G, '상장 8개월 뒤'); ok(MM.exVotes(G, c) === c.own, '자회사의 의결권은 모회사 지분'); }
console.log(fail ? 'FAIL ' + fail : 'ALL OK', '(seed ' + SEED + ')');
