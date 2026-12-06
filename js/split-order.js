/* MARKET MASTERS — 분할 주문 (8차, INNER CIRCLE 세션)
   직접 투자하는 플레이어도 큰 주문을 나눠 낼 수 있게 한다: 하루에 하루 평균 거래량의 일정 몫(기본 10%)씩 시장가로 낸다.
   시장 엔진(MM.placeOrder · MM.walk)을 그대로 부른다 — 체결 · 가격 공식은 바꾸지 않는다. 책임자의 분할 체결(js/family.js work)과 같은 원리.
   저장: P.so = { seq, list: [{ id, sym, side, left, done, frac, d0, until, spent, got }] } — 만들지 않으면 상태를 건드리지 않는다. */
(function (root) {
  'use strict';
  const MM = root.MM; if (!MM) return;
  const ok = (m, x) => Object.assign({ ok: true, msg: m }, x || {}), no = m => ({ ok: false, msg: m });
  const adv = (M, s) => { const v = M.assets[s].v || [], n = v.length; let t = 0, k = 0; for (let i = Math.max(0, n - 20); i < n; i++) { t += v[i]; k++; } return k ? t / k : 0; };
  MM.SO_FRAC = [0.05, 0.1, 0.2];
  /* 분할 주문 시작 — qty: 전체 수량, frac: 하루 몫(거래량 대비), days: 최대 기간(지나면 남은 수량 취소) */
  MM.soStart = function (G, o) { const { P, M } = G, a = M.assets[o.sym]; if (!a || !a.active) return no('거래할 수 없는 종목입니다.'); const side = o.side === 'sell' ? 'sell' : 'buy', qty = MM.rq(a.cls, +o.qty || 0); if (!(qty > 0)) return no('수량을 정하세요.');
    if (side === 'sell' && !((P.pos[o.sym] || { qty: 0 }).qty >= qty)) return no('보유 수량보다 많이 팔 수 없습니다.'); const frac = Math.min(0.3, Math.max(0.02, +o.frac || 0.1));
    P.so = P.so || { seq: 0, list: [] }; if (P.so.list.some(x => x.sym === o.sym)) return no('이 종목의 분할 주문이 이미 있습니다.'); const x = { id: ++P.so.seq, sym: o.sym, side, left: qty, done: 0, frac, d0: M.day, until: M.day + Math.max(5, Math.round(+o.days || 63)), spent: 0, got: 0 };
    P.so.list.push(x); run(G, x); return ok(`${a.ko} ${qty.toLocaleString('ko-KR')} ${side === 'buy' ? '매수' : '매도'}를 하루 거래량의 ${Math.round(frac * 100)}%씩 나눠 냅니다 (오늘 ${x.done.toLocaleString('ko-KR')} 체결)`, { so: x }); };
  MM.soCancel = function (G, id) { const L = G.P.so; if (!L) return no('분할 주문이 없습니다.'); const x = L.list.find(y => y.id === +id); if (!x) return no('없는 주문입니다.'); L.list = L.list.filter(y => y !== x); return ok(`분할 주문 취소 — 남은 ${x.left.toLocaleString('ko-KR')} 취소, 체결 ${x.done.toLocaleString('ko-KR')}`); };
  function run(G, x) { const { P, M } = G, a = M.assets[x.sym]; let q = Math.min(x.left, MM.rq(a.cls, adv(M, x.sym) * x.frac));
    if (x.side === 'buy') { const cash = MM.availCash(P, M); while (q > 0 && MM.walk(M, x.sym, 'buy', q).avg * q * 1.003 > cash) q = MM.rq(a.cls, q * 0.8); } else q = Math.min(q, (P.pos[x.sym] || { qty: 0 }).qty);
    if (!(q > 0)) return; const c0 = P.cash, r = MM.placeOrder(P, M, { sym: x.sym, side: x.side, type: 'market', qty: q }); if (!r.ok) return; x.left = MM.rq(a.cls, x.left - q); x.done = MM.rq(a.cls, x.done + q); if (x.side === 'buy') x.spent += c0 - P.cash; else x.got += P.cash - c0; }
  const adv0 = MM.advance; MM.advance = function (G) { const res = adv0(G), L = G.P.so; if (L && L.list.length) { for (const x of L.list.slice()) { if (!G.M.assets[x.sym].active || G.M.day > x.until) { L.list = L.list.filter(y => y !== x); continue; } run(G, x); if (!(x.left > 0)) L.list = L.list.filter(y => y !== x); } } return res; };
  MM.soList = G => (G.P.so ? G.P.so.list.slice() : []);
})(typeof window !== 'undefined' ? window : globalThis);
