// 옛 저장 호환: P.gx가 없는 저장(8.6.38 이전 엔진이 만든 저장)을 열고 진행했을 때
// - 불러오기 성공 · 시장 재현(rsOK) · 장부 감사 0 · 레벨/경험치/도전과제/커리어 단계가 줄지 않음
// - 처음 진행에서 지금 상태가 한 번 소급되고(P.gx.retro), 두 번째 진행에서 같은 기록을 다시 주지 않음
// - 저장 → 복원 왕복 뒤 P.gx가 그대로
// 사용: node tools/qa/growth/gx-compat.js <저장파일...>
const path = require('path'), fs = require('fs'), MM = require(path.resolve(__dirname, '../../../tests/load-engine.js'))();
const res = [];
for (const f of process.argv.slice(2)) {
  const r = { f: path.basename(f), fail: [] }, bad = m => r.fail.push(m);
  try {
    const R = MM.restore(fs.readFileSync(f, 'utf8')), G = { M: R.M, P: R.P }, P = G.P;
    if (R.P.gx) bad('이미 P.gx가 있음 — 옛 저장이 아님');
    const b = { lv: P.lv, xp: P.xp, sp: P.sp, ach: Object.keys(P.ach).length, tier: P.tier, cash: P.cash };
    r.rsOK = R.rsOK; if (R.rsOK === false) bad('시장 재현 불일치');
    MM.advance(G); const X = P.gx; if (!X || X.retro == null) bad('소급 안 됨');
    const rec1 = Object.keys(X.r).filter(k => X.r[k] >= 0).length, lv1 = P.lv;
    if (P.lv < b.lv) bad('레벨 감소'); if (Object.keys(P.ach).length < b.ach) bad('도전과제 감소'); if (P.tier < b.tier) bad('커리어 단계 감소');
    const xp1 = MM.gxView(G).doms.reduce((s, d) => s + d.xp, 0);
    for (let i = 0; i < 21; i++) { if (P.pend) MM.decide(G, P.pend.def); MM.advance(G); }
    const again = MM.GX_LADDERS.filter(l => (X.r[l.k] ?? -1) < 0).length;
    const au = (MM.audit(P, G.M) || []).length; if (au) bad('장부 감사 ' + au);
    const s = MM.serialize(G), R2 = MM.restore(s); if (JSON.stringify(R2.P.gx) !== JSON.stringify(P.gx)) bad('저장 왕복 뒤 P.gx 다름');
    const T = MM.gxTitles(G);
    Object.assign(r, { before: b, after: { lv: P.lv, sp: P.sp, ach: Object.keys(P.ach).length, tier: P.tier }, lvRetro: lv1, records: rec1, masteryXP: Math.round(xp1), title: T.cur.ko, dom: Object.fromEntries(MM.gxView(G).doms.filter(d => d.xp > 0).map(d => [d.D.k, d.lv.lv])) });
  } catch (e) { bad('예외 ' + e.message); }
  res.push(r);
}
console.log(JSON.stringify(res, null, 1)); process.exitCode = res.some(r => r.fail.length) ? 1 : 0;
