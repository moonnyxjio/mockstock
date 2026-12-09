/* MARKET MASTERS — 인물 도감 「알게 된 것」 패널 (CHARACTER PROFILE & DISCOVERY, 2026-12-09 NPC 대화 세션)
   js/ui-hf.js(HUMAN FACTOR 화면, 다른 세션 파일)를 고치지 않는다: MM.hfView 결과에 붙은 V.cxp(js/cx-profile.js)를 받아
   UI.views.people.render가 만든 프로필 열 끝에 패널 하나를 덧붙인다. 마크업이 바뀌어 끝 자리를 못 찾으면 맨 끝에 붙인다.
   미발견 사실은 개수만 보인다 — 글은 엔진이 애초에 내보내지 않는다. index.html에서 ui-hf.js 뒤. */
(function () {
  const MM = window.MM, UI = MM && MM.UI; if (!UI || !UI.views || !UI.views.people || !MM.hfView) return;
  const esc = UI.esc || (s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])));
  let last = null;
  const _view = MM.hfView;
  MM.hfView = function (G, pid) { const V = _view.apply(this, arguments); last = V && V.cxp ? V.cxp : null; return V; };
  function panel(P) {
    const U = (MM.CXP_TXT || {}).ui || {};
    const rows = P.found.map(f => `<div class="cxp-row"><span class="chip${f.f === 'hid' ? ' acc' : ''}">${esc(f.label)}</span><span>${esc(f.t)}${f.by ? ` <small class="t3">· ${esc(U.by ? U.by(f.by) : f.by)}</small>` : ''}${f.fresh ? ` <span class="chip gold">${esc(U.fresh || 'NEW')}</span>` : ''}</span></div>`).join('');
    const body = (rows || `<div class="t3">${esc(U.none || '')}</div>`) + (P.hidden ? `<div class="cxp-row cxp-hid"><span class="chip">?</span><span class="t3">${esc(U.hidden ? U.hidden(P.hidden) : P.hidden)}</span></div>` : '');
    return UI.panel(esc(U.title || ''), body, { style: 'margin-top:8px', sub: ` ${P.found.length}/${P.total}` });
  }
  const R = UI.views.people.render;
  UI.views.people.render = function () {
    last = null; const html = R.apply(this, arguments); const P = last; if (!P) return html;
    const add = panel(P), i = html.lastIndexOf('</div></div>');
    return i > 0 ? html.slice(0, i) + add + html.slice(i) : html + add;
  };
  if (typeof document !== 'undefined' && !document.getElementById('cxp-css')) {
    const s = document.createElement('style'); s.id = 'cxp-css';
    s.textContent = '.cxp-row{display:flex;gap:8px;align-items:flex-start;padding:5px 0;border-bottom:1px solid var(--line,rgba(127,127,127,.15));font-size:13px;line-height:1.45}.cxp-row:last-child{border-bottom:0}.cxp-row .chip{flex:none;white-space:nowrap}.cxp-hid{opacity:.75}';
    document.head.appendChild(s);
  }
})();
