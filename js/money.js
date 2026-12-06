/* MARKET MASTERS — 금액 표시 공통 함수 (K-04 · QA-02, 8.6.39 알림·결정 세션)
   금액 크기에 따라 원 · 만 원 · 억 원 · 조 원을 고른다. 3만 원 손실을 「0.0억」이나 「-0만」으로 보이지 않게 한다.
   MM.money(v, { sign, unit, digits })
     sign  : true면 양수에 「+」를 붙인다(손익 표시용). 0은 부호 없이 「0원」.
     unit  : false면 끝의 「원」을 붙이지 않는다(그래프 축처럼 좁은 곳).
   엔진 · 화면 어디서나 쓴다 — 화면 파일의 UI.F.money / UI.F.ax / UI.F.axE가 이 함수를 부른다. */
(function (root) {
  'use strict';
  const MM = (root.MM = root.MM || {}), KO = 'ko-KR';
  const trim = s => (s.indexOf('.') >= 0 ? s.replace(/0+$/, '').replace(/\.$/, '') : s);
  const fx = (x, d) => trim(x.toFixed(d));
  const grp = s => { const [i, f] = s.split('.'); return (+i).toLocaleString(KO) + (f ? '.' + f : ''); };
  /* 양수 크기만 받아 단위 문자열을 만든다. 반올림한 뒤 단위가 넘어가면(9,999.6만 → 1억) 위 단위로 다시 쓴다 */
  function body(a) {
    if (!isFinite(a)) return '–';
    if (a < 1e4) return Math.round(a).toLocaleString(KO);
    if (a < 1e8) { const m = a / 1e4, d = m < 10 ? 1 : 0, s = fx(m, d); if (+s < 1e4) return grp(s) + '만'; a = 1e8; }
    if (a < 1e12) { const e = a / 1e8, d = e < 10 ? 2 : e < 100 ? 1 : 0, s = fx(e, d); if (+s < 1e4) return grp(s) + '억'; a = 1e12; }
    const j = a / 1e12, d = j < 10 ? 2 : j < 100 ? 1 : 0; return grp(fx(j, d)) + '조';
  }
  MM.money = function (v, o) {
    o = o || {}; if (v == null || !isFinite(v)) return '–';
    const a = Math.abs(v), b = body(a), zero = b === '0', s = zero ? '' : v < 0 ? '-' : o.sign ? '+' : '';
    return s + b + (o.unit === false ? '' : (/[만억조]$/.test(b) ? ' 원' : '원'));
  };
  /* 손익: 부호를 항상 붙이고 0이면 「±0원」 */
  MM.pnl = (v, o) => { const s = MM.money(v, Object.assign({ sign: true }, o)); return /^[0]/.test(s) ? '±' + s : s; };
})(typeof window !== 'undefined' ? window : globalThis);
