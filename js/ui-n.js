/* MARKET MASTERS — 화면 N: 개인 생활 머리말(거주지 · 주거 사다리) · 구매 영수증 · 컬렉션 완성 알림 */
(function () {
  const MM = window.MM, UI = MM.UI, S = UI.S, esc = UI.esc, KO = 'ko-KR';
  const pr = v => { const a = Math.abs(v), s = v < 0 ? '-' : ''; return a >= 1e12 ? s + +(a / 1e12).toFixed(2) + '조' : a >= 1e8 ? s + (+(a / 1e8).toFixed(a >= 1e10 ? 0 : 1)).toLocaleString(KO) + '억' : s + Math.round(a / 1e4).toLocaleString(KO) + '만'; };
  const done = r => { if (r && r.ok === false) { UI.toast(r.msg, 'bad'); return false; } if (r && r.msg) UI.toast(r.msg, r.fx ? 'gold' : 'ok'); UI.save(); UI.render(); return true; };
  const CARS = { car: 1, super: 1, ev: 1 }, MODE = { own: '자가', rent: '월세', js: '전세', start: '월세' };
  /* 거주지 머리말: 지금 사는 집 그림 + 주거 사다리(어디까지 올라왔는지) + 차고 · 소장품 · 컬렉션. 숫자는 모두 LIFE 엔진 값 */
  UI.lxHero = function () { const G = S.G, L = S.P.lx; if (!L || !L.home) return ''; const HS = MM.LX_HOMES, cur = HS.findIndex(h => h.k === L.home.k), H = HS[cur]; if (!H) return ''; const t = MM.lxTotals(G), cars = L.items.filter(i => CARS[MM.lxItem(i.sku).cat]), nset = Object.keys(L.sets || {}).filter(k => L.sets[k]).length;
    const k = (l, v, s) => `<div class="lh-k"><small>${l}</small><b class="num">${v}</b>${s ? `<i>${s}</i>` : ''}</div>`;
    return `<section class="lh"><div class="lh-art">${MM.lxHomeArt(H.k)}</div><div class="lh-main"><em>PRIVATE RESIDENCE</em><h2>${H.ko}</h2><p>${esc(H.loc)} · ${H.area}㎡ · ${MODE[L.home.mode] || ''}<br>${esc(H.d)}</p>
      <div class="lh-ks">${k('보유 차량', cars.length + '대', cars.length ? esc(cars.slice(-2).map(i => MM.lxItem(i.sku).name).join(' · ')) : '아직 없음')}${k('소장품', L.items.length + '점', '지금 평가 ' + pr(t.items) + '원')}${k('완성한 컬렉션', nset + ' / ' + Object.keys(MM.LX_SETS).length, '')}</div></div>
      <div class="lh-lad"><small>주거 사다리 — ${cur + 1} / ${HS.length}단계</small><div>${HS.map((h, i) => `<span class="${i === cur ? 'on' : i < cur ? 'past' : ''}" title="${esc(h.d)}">${h.ko}</span>`).join('')}</div></div></section>`; };

  /* 구매 영수증: 방금 산 물건을 구매 기록에서 그대로 읽어 보여 준다 */
  function receipt(G, mark, sets0, title) { const { M, P } = G, L = P.lx, i0 = mark ? L.hist.indexOf(mark) : -1, rows = L.hist.slice(i0 + 1).filter(h => h.k === 'buy'); if (!rows.length) return; const sum = rows.reduce((s, h) => s + h.amt, 0), fresh = Object.keys(L.sets || {}).filter(k => L.sets[k] && !sets0[k]);
    const line = h => { const x = MM.lxItem(h.sku), it = L.items.slice().reverse().find(i => i.sku === h.sku), set = x.set && MM.LX_SETS[x.set], need = set ? MM.LX_ITEMS.filter(y => y.set === x.set) : [], has = need.filter(y => y.kind === 'use' ? L.hist.some(q => q.k === 'buy' && q.sku === y.sku) : L.items.some(q => q.sku === y.sku)).length;
      return `<div class="rc-i"><div class="rc-a">${MM.lxArt(x)}</div><div class="rc-t"><small>${esc(x.brand)}</small><b>${esc(x.name)}</b>${set ? `<span class="chip ${has === need.length ? 'gold' : ''}">${set.ko} ${has}/${need.length}</span>` : ''}${it && x.kind !== 'use' ? `<i>지금 되팔면 ${pr(MM.lxItemVal(G, it))}원</i>` : x.kind === 'use' ? '<i>쓰고 나면 남지 않습니다</i>' : ''}</div><b class="num rc-p">${pr(h.amt)}원</b></div>`; };
    UI.modal(`<h3>${title || '구매 완료'}</h3><div class="b rc">${fresh.length ? `<div class="rc-set">컬렉션 완성 — ${fresh.map(k => `<b>${MM.LX_SETS[k].ko}</b>`).join(' · ')}</div>` : ''}
      <div class="rc-h"><span>THE GRAND GALLERIA</span><span class="num">${MM.dateOf(M.day)} · No. ${M.day}-${L.seq}</span></div>${rows.map(line).join('')}
      <div class="rc-s"><span>합계 ${rows.length}점</span><b class="num gold">${pr(sum)}원</b></div><div class="rc-n">투자 계좌에서 나갔습니다. 남은 주문 가능 현금 ${pr(MM.availCash(P, M))}원 · 개인 만족도 ${L.sat}</div></div>
      <div class="f"><button class="btn" data-act="close">계속 둘러보기</button><button class="btn pri" data-act="rcAssets">MY ASSETS에서 보기</button></div>`); }
  const snap = L => ({ mark: L.hist[L.hist.length - 1] || null, sets: Object.assign({}, L.sets) });
  UI.lxReceipt = receipt; UI.lxSnap = snap;   /* 경매 낙찰 영수증에도 같은 영수증을 쓴다 (8.6.13) */
  Object.assign(UI.act, {
    rcAssets: () => { UI.closeModal(); if (S.v.lx) S.v.lx.tab = 'assets'; UI.nav('life'); },
    lxBuy: e => { const G = S.G, L = S.P.lx, s = snap(L), r = MM.lxBuy(G, e.dataset.k); if (!r || r.ok === false) return done(r); UI.closeModal(); UI.save(); UI.render(); receipt(G, s.mark, s.sets); },
    lxCheckout: () => { const G = S.G, L = S.P.lx, all = MM.lxShop(G), xs = L.cart.map(k => all.find(q => q.x.sku === k)).filter(Boolean), sum = xs.reduce((a, q) => a + q.price, 0); if (!xs.length) return UI.toast('장바구니가 비어 있습니다.', 'bad');
      UI.confirm('장바구니 구매', `<div style="line-height:1.65">${xs.length}점을 합계 <b>${pr(sum)}원</b>에 삽니다.</div>`, '구매한다', () => { const s = snap(L), r = MM.lxCheckout(G); if (!r || r.ok === false) return done(r); UI.save(); UI.render(); receipt(G, s.mark, s.sets); }); }
  });
})();
