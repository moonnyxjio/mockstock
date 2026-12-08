/* MARKET MASTERS — UI 코어: 상태, 셸, 공통 컴포넌트, 차트 헬퍼, 시간 진행, 이벤트 위임 */
(function () {
  const MM = window.MM, UI = (MM.UI = { views: {}, act: {}, hook: {}, charts: [] });
  const S = (UI.S = { G: null, M: null, P: null, view: 'home', sym: 'NOVA', auto: false, timer: null, dirty: false, saved: null, canStore: true,
    v: {
      mk: { tab: 'trade', cls: 'stock', q: '', side: 'buy', type: 'market', qty: '', limit: '', stop: '', days: '1', th: '', int: 'D', range: '6M', ma: true, bb: false, vol: true, rsi: false, macd: false, btab: 'open', mkey: 'cpi' },
      rs: { tab: 'overview', period: 'q', sec: 'ALL', dg: '', dwacc: '9', dgt: '2.5', isec: 'TECH' },
      nw: { f: 'all', sel: null, csym: '', tab: 'news', rsel: null },
      pf: { tab: 'hold', rv: null, dsel: null, scen: 'recession', rbp: '100', dsym: 'MKT', damt: '300000', rsym: 'MKT', rpct: '50' },
      lg: { sel: 'value', tab: 'rank' }, wl: { tab: 'fi', amt: '', bm: 'idx', fee: '0.01', ma: '', mb: '' },
      ng: { camp: 'free', diff: 'normal', seed: '', cap: '10000000', monthly: '300000', startOff: '0', crisis: '1', cond: '', allOpen: false, path: 'investor' }
    } });
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = (UI.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
  const KO = 'ko-KR';

  const F = (UI.F = {
    won: v => Math.round(v).toLocaleString(KO),
    big: v => MM.money(v, { unit: false }),   // 8.7.1 K-04: 1.5억을 「2억」, 3천 원을 「0만」으로 반올림하지 않는다
    eok: v => (v == null ? '–' : Math.round(v / 1e8).toLocaleString(KO)),
    pct: (v, d = 2) => (v == null || !isFinite(v) ? '–' : (v > 0 ? '+' : '') + (v * 100).toFixed(d) + '%'),
    p0: (v, d = 1) => (v == null || !isFinite(v) ? '–' : (v * 100).toFixed(d) + '%'),
    x: (v, d = 1) => (v == null || !isFinite(v) ? '–' : v.toFixed(d) + '배'),
    n: (v, d = 2) => (v == null || !isFinite(v) ? '–' : v.toFixed(d)),
    px: (a, v) => v.toLocaleString(KO, a.cls === 'fx' || v < 1000 ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : { maximumFractionDigits: 0 }),
    qty: v => v.toLocaleString(KO, { maximumFractionDigits: 4 }),
    cls: v => (v > 0 ? 'up' : v < 0 ? 'dn' : 'flat'),
    sgn: v => (v > 0 ? '+' : '') + Math.round(v).toLocaleString(KO),
    ax: v => MM.money(v, { unit: false }),   // 8.7.1 K-04: 그래프 축 — 크기에 맞는 단위(3만 원 손실이 「0만」 · 「-0.0억」으로 보이지 않게)
    axE: v => MM.money(v * 1e8, { unit: false }),   // 값을 억 단위로 넘기는 옛 그래프용
    money: (v, o) => MM.money(v, o), pnl: (v, o) => MM.pnl(v, o),
    num: s => { const v = parseFloat(String(s).replace(/,/g, '')); return isFinite(v) ? v : NaN; }
  });
  const ic = (UI.ic = (n, st) => `<svg class="ic" viewBox="0 0 24 24"${st ? ` style="${st}"` : ''} aria-hidden="true">${MM.ICONS[n] || ''}</svg>`);
  UI.T = (k, label) => `<span class="term" data-term="${k}">${label || k}</span>`;
  UI.chg = (v, d) => `<span class="num ${F.cls(v)}">${F.pct(v, d)}</span>`;
  UI.dchg = a => { const n = a.c.length; return n > 1 ? a.c[n - 1] / a.c[n - 2] - 1 : 0; };
  UI.symCell = s => { const a = S.M.assets[s]; return `<span class="sym">${UI.logo(s, 16)} <b>${a.ko}</b><small>${s}</small></span>`; };
  UI.mix = (r, scale) => { const k = Math.min(1, Math.abs(r) / (scale || 0.03)); return `background:color-mix(in srgb, var(--${r >= 0 ? 'up' : 'dn'}) ${Math.round(8 + k * 42)}%, var(--p2))`; };
  UI.PAL = ['#1fb6ff', '#d6b25e', '#19c692', '#a78bfa', '#f2a73b', '#f472b6', '#7dd3fc', '#94a3b8', '#fb923c', '#34d399', '#c084fc', '#facc15'];
  UI.panel = (title, body, o = {}) => `<section class="pn ${o.cls || ''}"${o.id ? ` id="${o.id}"` : ''}${o.style ? ` style="${o.style}"` : ''}><div class="pn-h"><h3>${title}${o.sub ? `<small>${o.sub}</small>` : ''}</h3>${o.right ? `<div class="r">${o.right}</div>` : ''}</div><div class="pn-b ${o.np ? 'np' : ''} ${o.scroll ? 'scroll' : ''}"${o.bstyle ? ` style="${o.bstyle}"` : ''}>${body}</div></section>`;
  UI.seg = (k, opts, cur, extra) => `<div class="seg">${opts.map(([v, l]) => `<button data-act="set" data-k="${k}" data-v="${v}" class="${String(cur) === String(v) ? 'on' : ''}"${extra || ''}>${l}</button>`).join('')}</div>`;
  UI.star = s => `<button class="star ${S.P.watch.includes(s) ? 'on' : ''}" data-act="watch" data-sym="${s}" title="관심 종목">${ic('star')}</button>`;
  UI.need = (v, n, need, fmt) => (v == null ? `<span class="t3" title="통계적으로 의미 있는 값을 내기에 관측일이 부족합니다">데이터 부족 <small>${Math.min(n, need)}/${need}일</small></span>` : fmt(v));

  /* ── SVG 소형 차트 */
  UI.spark = (v, w = 64, h = 18, col) => {
    if (!v || v.length < 2) return ''; const mn = Math.min(...v), mx = Math.max(...v), r = mx - mn || 1, c = col || (v[v.length - 1] >= v[0] ? 'var(--up)' : 'var(--dn)');
    const pt = v.map((y, i) => `${((i / (v.length - 1)) * (w - 3) + 1).toFixed(1)},${(h - 2 - ((y - mn) / r) * (h - 4)).toFixed(1)}`);
    return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><polyline points="${pt.join(' ')}" fill="none" stroke="${c}" stroke-width="1.2"/><circle cx="${pt[pt.length - 1].split(',')[0]}" cy="${pt[pt.length - 1].split(',')[1]}" r="1.6" fill="${c}"/></svg>`;
  };
  const ticks = (mn, mx, n) => { const span = mx - mn || 1, raw = span / n, mag = Math.pow(10, Math.floor(Math.log10(raw))), st = [1, 2, 2.5, 5, 10].map(k => k * mag).find(k => k >= raw), out = []; for (let t = Math.ceil(mn / st) * st; t <= mx + 1e-9; t += st) out.push(t); return out; };
  /* 선/밴드 차트. series: [{name,color,ys:[],dash,w}], bands: [{lo:[],hi:[],color}], xl: i=>라벨 */
  UI.svgLine = function (o) {
    const W = o.w || 640, H = o.h || 220, L = 52, Rm = 10, Tm = 8, B = 20, all = [];
    o.series.forEach(s => s.ys.forEach(y => y != null && all.push(y))); (o.bands || []).forEach(b => { b.lo.forEach(y => all.push(y)); b.hi.forEach(y => all.push(y)); });
    if (!all.length) return '<div class="empty">데이터 없음</div>';
    let mn = Math.min(...all), mx = Math.max(...all); if (o.zero) { mn = Math.min(mn, 0); mx = Math.max(mx, 0); } const padY = (mx - mn) * 0.06 || 1; mn -= padY; mx += padY;
    const n = Math.max(...o.series.map(s => s.ys.length), ...(o.bands || []).map(b => b.lo.length)), X = i => L + (i / Math.max(n - 1, 1)) * (W - L - Rm), Y = y => Tm + (1 - (y - mn) / (mx - mn)) * (H - Tm - B), yf = o.yf || (v => v.toFixed(1));
    let g = ticks(mn, mx, 4).map(t => `<line x1="${L}" x2="${W - Rm}" y1="${Y(t)}" y2="${Y(t)}" stroke="var(--grid)"/><text x="${L - 6}" y="${Y(t) + 3}" text-anchor="end">${yf(t)}</text>`).join('');
    if (o.zero && mn < 0) g += `<line x1="${L}" x2="${W - Rm}" y1="${Y(0)}" y2="${Y(0)}" stroke="var(--line2)"/>`;
    const xn = Math.min(n, o.xn || 6); for (let k = 0; k < xn; k++) { const i = Math.round((k / Math.max(xn - 1, 1)) * (n - 1)); g += `<text x="${X(i)}" y="${H - 5}" text-anchor="${k === 0 ? 'start' : k === xn - 1 ? 'end' : 'middle'}">${o.xl ? o.xl(i) : i}</text>`; }
    (o.bands || []).forEach(b => { g += `<path d="M${b.hi.map((y, i) => X(i) + ',' + Y(y)).join('L')}L${b.lo.map((y, i) => X(i) + ',' + Y(y)).reverse().join('L')}Z" fill="${b.color}" opacity="${b.op || 0.14}"/>`; });
    o.series.forEach(s => { let d = '', pen = false; s.ys.forEach((y, i) => { if (y == null) { pen = false; return; } d += (pen ? 'L' : 'M') + X(i).toFixed(1) + ',' + Y(y).toFixed(1); pen = true; }); g += `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="${s.w || 1.5}"${s.dash ? ' stroke-dasharray="4 3"' : ''}/>`; if (s.dots) s.ys.forEach((y, i) => { if (y != null) g += `<circle cx="${X(i)}" cy="${Y(y)}" r="2.5" fill="${s.color}"/>`; }); });
    const lg = o.series.filter(s => s.name).map(s => `<span><i style="background:${s.color}"></i>${s.name}</span>`).join('');
    return `${lg ? `<div class="legend" style="margin-bottom:4px">${lg}</div>` : ''}<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block">${g}</svg>`;
  };
  /* 묶음 막대. cats: 라벨[], series: [{name,color,vals[]}] */
  UI.svgBars = function (o) {
    const W = o.w || 640, H = o.h || 200, L = 52, Rm = 8, Tm = 8, B = 20, all = [0]; o.series.forEach(s => s.vals.forEach(v => v != null && all.push(v)));
    let mn = Math.min(...all), mx = Math.max(...all); const p = (mx - mn) * 0.06 || 1; mx += mx > 0 ? p : 0; mn -= mn < 0 ? p : 0;
    const n = o.cats.length, gw = (W - L - Rm) / n, bw = Math.min(22, (gw * 0.76) / o.series.length), Y = y => Tm + (1 - (y - mn) / (mx - mn)) * (H - Tm - B), yf = o.yf || (v => v.toFixed(0));
    let g = ticks(mn, mx, 4).map(t => `<line x1="${L}" x2="${W - Rm}" y1="${Y(t)}" y2="${Y(t)}" stroke="${Math.abs(t) < 1e-9 ? 'var(--line2)' : 'var(--grid)'}"/><text x="${L - 6}" y="${Y(t) + 3}" text-anchor="end">${yf(t)}</text>`).join('');
    o.cats.forEach((c, i) => { const x0 = L + i * gw + (gw - bw * o.series.length) / 2; g += `<text x="${L + i * gw + gw / 2}" y="${H - 5}" text-anchor="middle">${c}</text>`; o.series.forEach((s, k) => { const v = s.vals[i]; if (v == null) return; const y = Y(Math.max(v, 0)), hh = Math.max(1, Math.abs(Y(v) - Y(0))); g += `<rect x="${(x0 + k * bw).toFixed(1)}" y="${y.toFixed(1)}" width="${(bw - 1.5).toFixed(1)}" height="${hh.toFixed(1)}" fill="${typeof s.color === 'function' ? s.color(v, i) : s.color}" rx="1"><title>${c} ${s.name}: ${yf(v)}</title></rect>`; }); });
    const lg = o.series.filter(s => s.name && typeof s.color === 'string').map(s => `<span><i style="background:${s.color};height:8px"></i>${s.name}</span>`).join('');
    return `${lg ? `<div class="legend" style="margin-bottom:4px">${lg}</div>` : ''}<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block">${g}</svg>`;
  };
  UI.donut = function (items, size = 132, center) {
    const tot = items.reduce((s, x) => s + x.v, 0); if (!(tot > 0)) return '<div class="empty">보유 자산 없음</div>';
    const r = size / 2 - 11, C = 2 * Math.PI * r; let off = 0, g = '';
    items.forEach((x, i) => { const len = (x.v / tot) * C; g += `<circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${x.color || UI.PAL[i % UI.PAL.length]}" stroke-width="16" stroke-dasharray="${Math.max(len - 1, 0.5)} ${C - Math.max(len - 1, 0.5)}" stroke-dashoffset="${-off}" transform="rotate(-90 ${size / 2} ${size / 2})"><title>${x.k} ${F.p0(x.v / tot)}</title></circle>`; off += len; });
    return `<div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap"><svg width="${size}" height="${size}" style="flex:none">${g}<text x="${size / 2}" y="${size / 2 + 4}" text-anchor="middle" style="font-size:12px;fill:var(--t1)">${center || ''}</text></svg><div style="flex:1;min-width:120px">${items.map((x, i) => `<div class="kv"><span><i style="display:inline-block;width:8px;height:8px;background:${x.color || UI.PAL[i % UI.PAL.length]};margin-right:6px;border-radius:1px"></i>${x.k}</span><span>${F.p0(x.v / tot)}</span></div>`).join('')}</div></div>`;
  };
  UI.hbars = (rows, fmt) => { const mx = Math.max(...rows.map(r => Math.abs(r.v)), 1e-9); return rows.map(r => `<div style="display:grid;grid-template-columns:96px 1fr 76px;gap:8px;align-items:center;padding:2px 0"${r.sym ? ` data-act="go" data-sym="${r.sym}" class="li" ` : ''}><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap${r.hl ? ';color:var(--gold)' : ''}">${r.k}</span><span style="position:relative;height:10px;background:var(--p2)"><i style="position:absolute;top:0;bottom:0;${r.v >= 0 ? 'left:50%' : 'right:50%'};width:${((Math.abs(r.v) / mx) * 50).toFixed(1)}%;background:var(--${r.v >= 0 ? 'up' : 'dn'})"></i></span><span class="num ${F.cls(r.v)}" style="text-align:right">${fmt(r.v)}</span></div>`).join(''); };
  UI.hbarsPos = (rows, fmt, col) => { const mx = Math.max(...rows.map(r => Math.abs(r.v || 0)), 1e-9); return rows.map(r => `<div style="display:grid;grid-template-columns:96px 1fr 70px;gap:8px;align-items:center;padding:2px 0"><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap${r.hl ? ';color:var(--gold);font-weight:600' : ''}">${r.k}</span><span style="height:10px;background:var(--p2)"><i style="display:block;height:100%;width:${r.v == null ? 0 : ((Math.abs(r.v) / mx) * 100).toFixed(1)}%;background:${r.hl ? 'var(--gold)' : r.v < 0 ? 'var(--dn)' : col || 'var(--acc)'}"></i></span><span class="num" style="text-align:right">${r.v == null ? '–' : fmt(r.v)}</span></div>`).join(''); };

  /* ── Lightweight Charts */
  const css = k => getComputedStyle(document.documentElement).getPropertyValue(k).trim();
  UI.css = css; UI.tm = d => MM.dateOf(d);
  UI.lwc = function (el, opt) {
    const LW = window.LightweightCharts; if (!el) return null; if (!LW) { el.innerHTML = '<div class="empty">차트 라이브러리를 불러오는 중입니다…</div>'; return null; }
    const ch = LW.createChart(el, Object.assign({ autoSize: true, layout: { background: { color: 'transparent' }, textColor: css('--t2'), fontFamily: css('--fm'), fontSize: 10, attributionLogo: false, panes: { separatorColor: css('--line2'), separatorHoverColor: css('--line2'), enableResize: false } },
      grid: { vertLines: { color: css('--grid') }, horzLines: { color: css('--grid') } }, rightPriceScale: { borderColor: css('--line') }, timeScale: { borderColor: css('--line'), rightOffset: 2, fixLeftEdge: true },
      crosshair: { mode: 0, vertLine: { color: css('--t3'), labelBackgroundColor: '#262b40' }, horzLine: { color: css('--t3'), labelBackgroundColor: '#262b40' } }, localization: { locale: KO, dateFormat: 'yyyy-MM-dd', priceFormatter: p => (Math.abs(p) >= 1000 ? Math.round(p).toLocaleString(KO) : p.toFixed(2)) }, handleScale: { axisPressedMouseMove: false } }, opt || {}));
    UI.charts.push(ch); UI.chartEls.push(el); return ch;
  };
  UI.chartEls = [];
  UI.killCharts = () => { UI.charts.forEach(c => { try { c.remove(); } catch (e) {} }); UI.charts = []; UI.chartEls = []; };

  /* ── 토스트·모달·툴팁 */
  UI.toast = (m, t) => { const b = $('#toasts'), e = document.createElement('div'); e.className = 'toast ' + (t || ''); e.textContent = m; b.appendChild(e); while (b.children.length > 4) b.firstChild.remove(); setTimeout(() => e.remove(), t === 'gold' ? 6500 : 4200); return e; };
  UI.modal = html => { const m = $('#modal'); m.innerHTML = `<div class="dlg" role="dialog" aria-modal="true">${html}</div>`; m.classList.add('on'); const f = m.querySelector('input,textarea,button'); if (f) f.focus(); };
  UI.closeModal = () => { const m = $('#modal'); m.classList.remove('on'); m.innerHTML = ''; };
  UI.confirm = (title, body, okLabel, fn) => { UI._ok = fn; UI.modal(`<h3>${title}</h3><div class="b">${body}</div><div class="f"><button class="btn" data-act="close">취소</button><button class="btn pri" data-act="ok">${okLabel}</button></div>`); };

  /* ── 로고: 기업마다 고유 색과 도형 */
  const SHP = ['<rect x="2" y="2" width="20" height="20" rx="5"/>', '<circle cx="12" cy="12" r="10.5"/>', '<path d="M12 1.5l9.2 5.3v10.4L12 22.5l-9.2-5.3V6.8z"/>', '<path d="M12 1l11 11-11 11L1 12z"/>', '<path d="M12 1.5l9 3v7c0 5.5-3.8 9.4-9 11-5.2-1.6-9-5.5-9-11v-7z"/>', '<path d="M6 2.5h17l-5 19H1z"/>'];
  const LG = {}, CG = { etf: 'layers', bond: 'landmark', cmd: 'mountain', fx: 'banknote', crypto: 'circle-dot', ipo: 'factory' };
  UI.logo = function (sym, z) {
    z = z || 18; const key = sym + z; if (LG[key]) return LG[key]; const i = MM.COMPANIES.findIndex(c => c.sym === sym), a = S.M.assets[sym];
    if (a && a.cls === 'ipo') return (LG[key] = `<span class="logo" style="width:${z}px;height:${z}px;border-radius:3px;background:${UI.PAL[(a.cid || 0) % UI.PAL.length]};display:inline-flex;align-items:center;justify-content:center;color:#0a0b10;font:700 ${Math.max(8, Math.round(z * 0.42))}px var(--fb)">${esc(sym.slice(0, 2))}</span>`);
    if (i < 0) return (LG[key] = `<span class="logo" style="width:${z}px;height:${z}px;border-radius:3px;background:var(--p3);display:inline-flex;align-items:center;justify-content:center;color:var(--t2)">${ic(CG[a ? a.cls : 'etf'], `width:${Math.round(z * 0.64)}px;height:${Math.round(z * 0.64)}px`)}</span>`);
    const d = MM.COMPANIES[i]; return (LG[key] = `<svg class="logo" width="${z}" height="${z}" viewBox="0 0 24 24"><g fill="${d.col}">${SHP[i % 6]}</g><text x="${i % 6 === 5 ? 12.4 : 12}" y="16.2" text-anchor="middle" style="font:700 ${i % 6 === 3 ? 9.5 : 11}px var(--fd);fill:#0a0b10">${sym[0]}${i % 6 === 3 ? '' : sym[1].toLowerCase()}</text></svg>`);
  };
  /* 능력치로 해금되는 도구: 열렸으면 내용을, 아니면 조건을 보여 준다 */
  UI.gate = function (k, lv, body) { if (MM.has(S.P, k, lv)) return typeof body === 'function' ? body() : body; const sk = MM.SKILLS.find(s => s.k === k); return `<div class="lock" data-act="nav" data-v="career" style="cursor:pointer">${ic('lock')}<span><b>${sk.un[lv]}</b> — ${sk.ko} LV.${lv}에서 해금 (현재 LV.${S.P.sk[k] || 0})</span></div>`; };
  UI.tierGate = function (t, body, ok) { if (true) return typeof body === 'function' ? body() : body; const T = MM.TIERS[t]; return `<div class="lock">${ic('lock')}<span><b>${T.ko}</b> 단계에서 열립니다 — 레벨 ${T.lv} 이상, 순자산 ${F.big(T.nw)}원 이상 (현재 레벨 ${S.P.lv}, 순자산 ${F.big(MM.wealth(S.P, S.M).total)}원)</span></div>`; };
  UI.fillFx = (txt, sub, side) => { const e = document.createElement('div'); e.className = 'fillfx ' + (side === 'sell' ? 's' : side === 'gold' ? 'g' : ''); e.innerHTML = `${txt}<small>${esc(sub)}</small>`; document.body.appendChild(e); setTimeout(() => e.remove(), 1050); };
  UI.breaking = (head, nid) => { const b = $('#brk'); b.innerHTML = `<b>속보</b><span>${esc(head)}</span><small>눌러서 기사 보기</small>`; b.dataset.id = nid; b.classList.remove('on'); void b.offsetWidth; b.classList.add('on'); clearTimeout(UI._bt); UI._bt = setTimeout(() => b.classList.remove('on'), 7000); };

  /* ── 저장·불러오기 */
  const KEY = (UI.KEY = 'market-masters-save-v' + MM.ENGINE_VER);
  /* ── 저장 상태(PERFORMANCE II · SAVE SYSTEM 5단계): 실제로 확인된 저장만 「저장됨」으로 보인다
     S.sv.st: idle · saving(쓰는 중) · ok · fail(실패 — 직전 정상본은 그대로) · readonly(다른 탭이 저장 중) / at: 마지막 정상 저장 시각 · day: 그때의 게임 날짜 · where: ls | idb */
  S.sv = { st: 'idle', at: null, day: null, why: null, where: null, lockKnown: !(typeof navigator !== 'undefined' && navigator.locks), want: false };
  const WHY = { quota: '브라우저 저장 공간이 부족합니다', denied: '이 브라우저에서 저장소를 쓸 수 없습니다(사생활 보호 모드 등)', unavailable: '이 브라우저에서 대용량 저장소를 쓸 수 없습니다', abort: '저장 중 오류가 났습니다', error: '저장 중 오류가 났습니다', ls: '저장 공간이 부족합니다' };
  const saveText = () => { const v = S.sv, t = d => new Date(d).toLocaleTimeString(KO, { hour: '2-digit', minute: '2-digit' }), gd = v.day != null ? ' · 게임 ' + MM.dateOf(v.day) : '', last = v.at ? ` · 마지막 정상 저장 ${t(v.at)}${gd}` : '', a = (act, l) => `<a data-act="${act}" style="cursor:pointer;text-decoration:underline">${l}</a>`;
    if (v.st === 'readonly') return `<span class="dot" style="background:var(--warn)"></span>다른 탭에서 이 게임이 열려 있어 이 탭은 저장하지 않습니다 ${a('saveTakeover', '이 탭에서 이어하기')}`;
    if (v.st === 'fail') return `<span class="dot" style="background:var(--down,#e5484d)"></span>자동 저장 실패 — ${WHY[v.why] || v.why}${v.quota ? ` (${v.quota})` : ''}${last} ${a('saveRetry', '다시 시도')} · ${a('saveDl', '파일로 내보내기')}`;
    if (v.st === 'saving') return `<span class="dot" style="background:var(--t3)"></span>저장 중…${last}`;
    return v.at ? `<span class="dot"></span>자동 저장됨 ${t(v.at)}${gd}${v.where === 'idb' ? ' · 대용량 저장소' : ''}` : ''; };
  const showSave = () => { S.canStore = S.sv.st !== 'fail'; const f = $('#savest'); if (f) f.innerHTML = saveText(); };
  UI.saveText = saveText; UI.showSave = showSave;
  /* 저장 경로
     - 작은 판(250만 자 미만): localStorage에 바로(동기 — 창을 닫는 순간에도 남는다) + IndexedDB에 한 벌
     - 큰 판: IndexedDB에 압축 없이(1.2초 압축 멈춤 없음). 확인되기 전에는 「저장 중」. IndexedDB를 쓸 수 없을 때만 예전처럼 압축해 localStorage
     - 같은 탭에서 쓰기는 한 번에 하나: 쓰는 중에 들어온 요청은 가장 최신 것 하나만 남겨 이어서 쓴다(오래된 요청이 최신을 덮지 않음 — 저장소 쪽 seq 검사도 있음)
     - 큰 판은 10초에 한 번 · 자동 진행 중에는 2초에 한 번으로 모은다. 일시정지 · 화면 숨김 · 수동 저장은 즉시.
     - 10분마다 main을 bak으로 복사(IndexedDB) · 작은 판은 localStorage 예비 칸(-bak)도 예전대로 */
  const BIG = 2.5e6; let lastBig = 0, bigT = null, lastBak = 0, lastIdbBak = 0;
  let autoT = null, lastAutoSave = 0, inflight = false, pending = null, idbOk = null;
  const SS = MM.SaveStore;
  if (SS) SS.available().then(v => { idbOk = v; });
  const lsMeta = (day, len, sl) => { try { localStorage.setItem(KEY + '-meta', JSON.stringify({ at: Date.now(), day, len, sl })); } catch (e) { } };   // sl: localStorage에 실제로 쓴 글자 수(압축이면 압축본) — 이 저장이 메타와 짝인지 확인
  async function flushIdb() {
    inflight = true;
    while (pending) {
      const p = pending; pending = null; const r = await SS.commit(KEY, p.raw, { day: p.day, ver: MM.ENGINE_VER, fmt: MM.SAVE_VER });
      if (r.ok) { try { localStorage.setItem(KEY + '-idb', JSON.stringify({ at: r.rec.at, day: p.day })); } catch (e) { }   // 부팅 때 「대용량 저장소에 더 새 저장이 있었는데 읽지 못함」을 알아채기 위한 작은 표시
        if (!p.lsOk || !S.sv.at || r.rec.at >= S.sv.at) { S.sv.at = r.rec.at; S.sv.day = p.day; S.sv.where = p.lsOk ? 'ls' : 'idb'; } S.sv.st = 'ok'; S.sv.why = null; S.saved = new Date(r.rec.at);
        if (Date.now() - lastIdbBak > 600000) { lastIdbBak = Date.now(); SS.backup(KEY); } }
      else if (!r.stale) {
        if (p.lsOk) { S.sv.idbErr = r.reason; }                                   // 작은 판은 localStorage에 이미 저장됨 — 상태는 정상
        else { let fb = false; if (r.reason !== 'quota' || p.raw.length < 1.4e7) { try { const pk = MM.pack(p.raw); localStorage.setItem(KEY, pk); lsMeta(p.day, p.raw.length, pk.length); fb = true; } catch (e) { } }   // 예비 경로: 압축해서 localStorage(들어갈 때만)
          if (fb) { S.sv.st = 'ok'; S.sv.at = Date.now(); S.sv.day = p.day; S.sv.where = 'ls'; S.packed = true; } else { S.sv.st = 'fail'; S.sv.why = r.reason; S.sv.quota = null;
            if (r.reason === 'quota') SS.estimate().then(e => { if (e && e.quota) { S.sv.quota = `사용 ${Math.round(e.usage / 1048576)}MB / 한도 약 ${Math.round(e.quota / 1048576)}MB`; showSave(); } }); } }
      }
      showSave();
    }
    inflight = false;
  }
  UI.saveIdle = () => !inflight && !pending;
  UI.save = function (force) {
    if (!S.G) return;
    if (S.sv.st === 'readonly') { showSave(); return; }
    if (!S.sv.lockKnown) { S.sv.want = true; return; }                         // 다른 탭이 저장 중인지 확인되기 전에는 쓰지 않는다
    if (!force && S.auto && Date.now() - lastAutoSave < 2000) { if (!autoT) autoT = setTimeout(() => { autoT = null; UI.save(); }, 2000 - (Date.now() - lastAutoSave)); return; }
    if (autoT) { clearTimeout(autoT); autoT = null; } lastAutoSave = Date.now();
    if (!force && S.bigSave && Date.now() - lastBig < 10000) { if (!bigT) bigT = setTimeout(() => { bigT = null; UI.save(true); }, 10000 - (Date.now() - lastBig)); return; }
    const raw = MM.serialize(S.G), day = S.G.M.day; S.bigSave = raw.length >= BIG; if (S.bigSave) lastBig = Date.now();
    let lsOk = false;
    if (!S.bigSave) { try { localStorage.setItem(KEY, raw); lsMeta(day, raw.length, raw.length); lsOk = true; S.packed = false; } catch (e) { lsOk = false; } }
    if (lsOk) { S.sv.st = 'ok'; S.sv.at = Date.now(); S.sv.day = day; S.sv.where = 'ls'; S.saved = new Date(); S.sv.why = null;
      if (Date.now() - lastBak > 600000) { lastBak = Date.now(); try { localStorage.setItem(KEY + '-bak', raw); } catch (e) { try { localStorage.removeItem(KEY + '-bak'); } catch (e2) { } } } }
    if (SS && idbOk !== false) { pending = { raw, day, lsOk }; if (!lsOk) S.sv.st = 'saving'; if (!inflight) flushIdb(); }
    else if (!lsOk) { let ok = false; try { const pk = MM.pack(raw); localStorage.setItem(KEY, pk); lsMeta(day, raw.length, pk.length); ok = true; S.packed = true; } catch (e) { }   // IndexedDB가 없는 브라우저: 예전 방식
      if (ok) { S.sv.st = 'ok'; S.sv.at = Date.now(); S.sv.day = day; S.sv.where = 'ls'; S.saved = new Date(); } else { S.sv.st = 'fail'; S.sv.why = 'ls'; } }
    showSave();
  };
  try { addEventListener('pagehide', () => UI.save(true)); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') UI.save(true); }); } catch (e) {}
  /* 탭 하나만 저장한다(Web Locks). 다른 탭이 이미 쓰고 있으면 이 탭은 읽기 전용 — 「이 탭에서 이어하기」는 저장소의 최신 판을 다시 불러온 뒤 넘겨받는다 */
  const LOCK = 'mm-save-writer:' + KEY;
  UI.claimWriter = function (steal) {
    if (typeof navigator === 'undefined' || !navigator.locks) { S.sv.lockKnown = true; return Promise.resolve(true); }
    return new Promise(res => { navigator.locks.request(LOCK, steal ? { steal: true } : { ifAvailable: true }, lock => {
      S.sv.lockKnown = true; if (!lock) { S.sv.st = 'readonly'; showSave(); res(false); return; }
      if (S.sv.st === 'readonly') S.sv.st = 'idle'; showSave(); res(true); if (S.sv.want) { S.sv.want = false; setTimeout(() => UI.save(true), 0); }
      return new Promise(() => { });                                             // 탭이 살아 있는 동안 쥐고 있는다
    }).catch(() => { S.sv.st = 'readonly'; S.sv.lockKnown = true; showSave(); res(false); }); });   // 다른 탭이 넘겨받음
  };
  /* 저장 후보를 최신부터: IndexedDB main · localStorage · IndexedDB prev · bak · localStorage 예비. 길이 · 검사값이 맞지 않는 것은 손상으로 따로 보관 */
  UI.saveCandidates = async function () {
    const out = [], meta = (() => { try { return JSON.parse(localStorage.getItem(KEY + '-meta') || 'null'); } catch (e) { return null; } })();
    let ls = null; try { ls = localStorage.getItem(KEY); } catch (e) { }
    if (ls) out.push({ raw: ls, at: meta && meta.sl === ls.length ? meta.at : 0, day: meta && meta.day, src: 'ls' });   // 메타가 없으면(옛 빌드 저장) 시각 0 — IndexedDB 쪽이 있으면 그쪽이 앞선다
    if (SS) for (const slot of ['main', 'prev', 'bak']) { const r = await SS.read(KEY, slot); if (!r) continue; if (!r.ok) { await SS.put(KEY, 'rescue', r.data, { day: r.day, from: slot }); continue; } out.push({ raw: r.data, at: r.at, day: r.day, src: 'idb-' + slot }); }
    let bk = null; try { bk = localStorage.getItem(KEY + '-bak'); } catch (e) { } if (bk) out.push({ raw: bk, at: -1, src: 'ls-bak' });
    const rank = c => (c.src === 'idb-main' || c.src === 'ls' ? 0 : 1);           // 본 저장(최신 두 곳) 먼저, 그 안에서는 늦게 저장된 것
    return out.sort((x, y) => rank(x) - rank(y) || (y.at || 0) - (x.at || 0));
  };
  /* 가장 최신의 읽을 수 있는 저장을 불러온다. 돌려줌 { ok, src, skipped:[…] } */
  UI.loadNewest = async function () {
    const cs = await UI.saveCandidates(), skipped = [];
    const lsCheck = chosen => { const c = cs.find(x => x.src === 'ls'); if (!c || c === chosen || skipped.includes('ls')) return;   // 고르지 않은 localStorage 본이 깨졌으면(옛 빌드 · 직접 손댄 경우) 지우지 않고 따로 보관
      try { JSON.parse(MM.unpack ? MM.unpack(c.raw.trimStart()) : c.raw); } catch (e) { try { localStorage.setItem(KEY + '-unreadable', c.raw); } catch (e2) { } } };
    for (const c of cs) { try { UI.load(c.raw); lsCheck(c); if (S.sv.st !== 'readonly') S.sv.st = 'ok'; S.sv.at = c.at > 0 ? c.at : null; S.sv.day = S.G.M.day; S.sv.where = c.src.startsWith('idb') ? 'idb' : 'ls'; S.bigSave = c.raw.length >= BIG; return { ok: true, src: c.src, skipped }; }
      catch (e) { skipped.push(c.src); if (c.src === 'ls') { try { localStorage.setItem(KEY + '-unreadable', c.raw); } catch (e2) { } } else if (SS && c.src.startsWith('idb')) await SS.put(KEY, 'rescue', c.raw, { from: c.src }); } }
    return { ok: false, skipped };
  };
  /* 대용량 저장소에 마지막으로 성공한 저장이 지금 불러온 것보다 새것이면 알린다(그 저장소를 이번에 읽지 못한 경우) */
  UI.newerLost = function (loadedAt) { try { const m = JSON.parse(localStorage.getItem(KEY + '-idb') || 'null'); return m && m.at > (loadedAt || 0) + 1000 ? m : null; } catch (e) { return null; } };
  /* 복구 화면: 저장소에 남은 칸을 골라 바로 불러온다(지금 상태는 undo 칸에 먼저 보관) */
  UI.restoreSlot = async function (slot) {
    if (!SS) return false; const r = await SS.read(KEY, slot); if (!r || !r.ok) { UI.toast('그 저장본을 읽지 못했습니다(손상).', 'bad'); return false; }
    if (S.G) await SS.put(KEY, 'undo', MM.serialize(S.G), { day: S.G.M.day });
    try { UI.setAuto(false, true); UI.load(r.data); UI.closeModal(); S.view = 'home'; UI.save(true); UI.render(); UI.toast(`${MM.dateOf(S.M.day)} 저장본으로 복원했습니다 — 복원 전 상태는 「복원 취소」 칸에 남겼습니다.`, 'ok'); return true; }
    catch (e) { UI.toast('불러오기 실패: ' + e.message, 'bad'); return false; }
  };
  UI.downloadSave = function () { if (!S.G) return; try { const raw = MM.serialize(S.G), a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([raw], { type: 'application/json' })); a.download = `market-masters-${MM.dateOf(S.M.day)}.json`; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); UI.toast('게임 파일을 내려받았습니다 — 불러오기에서 이 파일을 고르면 그대로 복원됩니다.', 'ok'); } catch (e) { UI.toast('내보내기 실패: ' + e.message, 'bad'); } };
  UI.setGame = function (G) { S.G = G; S.M = G.M; S.P = G.P; for (const k in LG) delete LG[k]; if (!S.M.assets[S.sym] || !S.M.assets[S.sym].active) S.sym = S.M.stocks.find(s => S.M.assets[s].active); S.v.nw.sel = null; S.v.nw.rsel = null; S.v.pf.rv = null; S.v.pf.dsel = null; warmLook(G); };
  /* 성능(PERF 1): 제보(루머)용 미리 본 시장을 쉬는 틈에 조금씩 만든다 — 불러온 뒤 며칠 안에 한 번 수 초 멈추던 것(MM.lookWarm, drama.js) */
  function warmLook(G) { if (!MM.lookWarm || typeof window === 'undefined') return; const ric = window.requestIdleCallback ? (f => window.requestIdleCallback(f, { timeout: 1000 })) : (f => setTimeout(() => f(null), 60));
    const go = dl => { if (S.G !== G) return; let done = true; try { done = MM.lookWarm(G, Math.max(4, Math.min(12, dl && dl.timeRemaining ? dl.timeRemaining() : 8))); } catch (e) { done = true; } if (!done) ric(go); }; ric(go); }
  UI.load = json => UI.setGame(MM.restore(json));
  /* 자동 백업: 불러오기에 성공한 저장을 BAK에 한 벌 남긴다. 열 수 없는 저장은 새 게임이 덮어쓰기 전에 RESCUE로 옮겨 둔다 */
  /* 보관본은 저장 안전 장치(UI.save · 시작 때 복구)가 쓰는 두 칸 그대로다 — 예비 저장(-bak, 10분마다)과 읽지 못한 원본(-unreadable).
     같은 일을 하는 칸을 따로 더 만들지 않는다: 큰 저장은 사본 하나가 수 MB라 칸이 늘면 브라우저 저장 한도를 넘는다. */
  UI.BAK = KEY + '-bak'; UI.RESCUE = KEY + '-unreadable';
  UI.backupRow = () => { let b = null, r = null; try { b = localStorage.getItem(UI.BAK); r = localStorage.getItem(UI.RESCUE); } catch (e) { } if (!b && !r) return ''; const day = raw => { try { return MM.dateOf(JSON.parse(MM.unpack ? MM.unpack(raw) : raw).day); } catch (e) { return '날짜 모름'; } }; return `<div class="t2" style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">기기에 남은 보관본:${b ? `<button class="btn" data-act="impBak" data-v="bak">예비 저장 (${day(b)})</button>` : ''}${r ? `<button class="btn" data-act="impBak" data-v="rescue">열지 못한 저장 (${day(r)})</button>` : ''}</div>`; };
  /* 대용량 저장소(IndexedDB)의 복구용 칸 — 설정 화면이 열린 뒤 비동기로 채운다 */
  const SLOT_KO = { main: '최신 저장', prev: '직전 저장', bak: '예비 저장(10분)', undo: '복원 취소(복원 직전 상태)', rescue: '읽지 못한 저장(보관만)' };
  UI.idbSlotsFill = async function () { const el = $('#idb-slots'); if (!el || !MM.SaveStore) return; const L = await MM.SaveStore.list(KEY), ks = Object.keys(L); if (!ks.length) { el.innerHTML = ''; return; }
    const est = await MM.SaveStore.estimate();
    el.innerHTML = `<div class="t2" style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">대용량 저장소:${ks.map(k => { const x = L[k]; return `<button class="btn" data-act="restoreSlot" data-v="${k}" ${!x.ok || k === 'rescue' ? 'disabled' : ''} title="${new Date(x.at).toLocaleString(KO)} · ${Math.round(x.len / 1024)}KB">${SLOT_KO[k]}${x.day != null ? ' (' + MM.dateOf(x.day) + ')' : ''}${x.ok ? '' : ' — 손상'}</button>`; }).join('')}${est && est.quota ? `<span class="t3" style="font-size:11px">사용 ${Math.round(est.usage / 1048576)}MB / 한도 약 ${Math.round(est.quota / 1048576)}MB</span>` : ''}</div>`; };

  /* ── 시간 진행: 하루씩 순서대로 처리하고, 주요 사건이 나오면 멈춘다 */
  UI.advance = function (n) {
    const G = S.G, P = S.P, M = S.M, evs = [], peak0 = P.peak, cfg = P.cfg.pause; let rep = null, repM = false, done = 0, stopped = false;
    if (P.pend) { UI.setAuto(false, true); UI.decision(); return; }
    for (let i = 0; i < n; i++) {
      const r = MM.advance(G); done++; r.out.forEach(e => evs.push(e));
      if (r.report && ((n < 200 && !S.long) || r.report.year)) { rep = r.report; repM = MM.reportModal(rep, r, P); }
      const hard = r.dec || r.out.some(e => e.pause && (e.k !== 'news' || (cfg.brk && S.long !== 1)) && (e.k !== 'move' || (cfg.hold && S.long !== 1))) || (rep && repM && cfg.report && !S.long);
      if (hard && i < n - 1) { stopped = true; break; }
    }
    const brk = evs.filter(e => e.t === 'brk').pop(), fills = evs.filter(e => e.k === 'fill' && e.t === 'ok'), divs = evs.filter(e => e.k === 'div'), rest = evs.filter(e => e.k !== 'div' && e.k !== 'auto' && e.t !== 'brk' && !(e.k === 'fill' && e.t === 'ok') && e.k !== 'news');
    if (brk) UI.breaking(brk.m, brk.nid);
    if (fills.length) UI.fillFx('체결', fills.length > 1 ? `대기 주문 ${fills.length}건` : fills[0].m, fills[0].side);
    const fx = evs.filter(e => e.fx).pop(); if (fx && !fills.length) UI.fillFx(fx.k === 'duel' ? '승리' : '추월', fx.m, 'gold');
    if (divs.length) UI.toast(divs.length > 1 ? `배당·이자 ${divs.length}건, 합계 ${F.won(divs.reduce((s, e) => s + e.net, 0))}원 입금` : divs[0].m, 'ok');
    if (UI.deliver) UI.deliver(evs); else { rest.slice(-4).forEach(e => UI.toast(e.m, e.t === 'gold' ? 'gold' : e.t)); if (rest.length > 4) UI.toast(`그 외 알림 ${rest.length - 4}건 — HOME에서 확인`, ''); }   // 8.7.1: 알림 등급 · 묶음 · 알림함은 js/ui-notify.js
    if (stopped) { UI.setAuto(false, true); if (n > 1 && !S.long) UI.toast(`${done}거래일 진행 후 주요 사건으로 일시정지`, ''); } else if (rep && repM && cfg.report && S.auto) UI.setAuto(false, true);
    if (!M.assets[S.sym].active) S.sym = M.stocks.find(s => M.assets[s].active);
    UI.save(); UI.render(); if (P.peak > peak0 * 1.0005) { const e = $('#nwv'); if (e) { e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); } }
    const show = rep && ((cfg.report && repM) || rep.year) && !S.long ? rep : null; if (rep && !show && !S.long) UI.toast(`${rep.mi}개월차 결산 ${F.pct(rep.ret)} · 지수 ${F.pct(rep.ix)} · 경험치 +${rep.xp}`, rep.ret >= rep.ix ? 'ok' : ''); if (P.pend) { UI.setAuto(false, true); UI._rep = show; UI.decision(); } else if (show) UI.showReport(show);
  };
  /* 결정의 순간: 선택해야 시간이 다시 흐른다 */
  UI.decision = function () {
    const D = S.P.pend, M = S.M; if (!D) return; const a = D.sym ? M.assets[D.sym] : null;
    const bz = !!D.biz; UI.modal(`<h3><span class="chip gold">${bz ? '경영 결정' : '결정의 순간'}</span>${bz ? ` <span class="chip ${D.urg === '긴급' ? 'up' : D.urg === '전략' ? 'acc' : ''}">${D.urg}</span>${D.stg ? ` <span class="chip">${D.stg}</span>` : ''}` : ''} ${esc(D.title)}</h3><div class="b"><div style="line-height:1.7">${esc(D.body)}</div>${a ? `<div style="display:flex;gap:8px;align-items:center">${UI.logo(D.sym, 20)}<b>${a.ko}</b><span class="num">${F.px(a, a.last)}</span>${UI.chg(UI.dchg(a))}${UI.spark(a.c.slice(-60), 90, 20)}</div>` : ''}
      <div class="decs">${D.opts.map((o, i) => `<button class="dec" data-act="decide" data-i="${i}" ${o.dis ? 'disabled' : ''}><b>${esc(o.ko)}</b><small>${esc(o.dis || o.d)}</small></button>`).join('')}</div>
      <div class="t3" style="font-size:11px;line-height:1.55">${bz ? '선택은 곧바로 회사의 가격·품질·현금·지분에 반영됩니다. 1·3·6개월 뒤 회사에 실제로 일어난 일을 결정 기록에 남깁니다. 정답이 정해진 선택지는 없습니다 — 같은 선택도 회사의 현금과 시장 상황에 따라 결과가 달라집니다. 선택하기 전에는 시간이 흐르지 않습니다.' : `어느 쪽이 옳았는지는 지금 알 수 없습니다. ${MM.dateOf(D.due)}에 세 선택의 결과를 실제 가격으로 나란히 보여 드립니다. 선택하기 전에는 시간이 흐르지 않습니다.`}</div></div>`);
  };

  UI.setAuto = function (on, noRender) { const was = S.auto; S.auto = on; clearInterval(S.timer); if (was && !on && S.G) UI.save(); if (on) S.timer = setInterval(() => { if ($('#modal').classList.contains('on')) return; UI.advance(1); }, [1500, 800, 360][S.P.cfg.speed - 1]); if (!noRender) UI.header(); };
  UI.showReport = function (r) {
    const P = S.P, M = S.M, row = (l, v, c) => `<div class="kv"><span>${l}</span><span class="${c || ''}">${v}</span></div>`;
    UI.modal(`<h3>${r.year ? `${r.year}년차 연간 결산` : `${r.mi}개월차 월간 결산`} <small class="t3 num" style="letter-spacing:0;font:400 11px var(--fm)">${MM.dateOf(r.d)}</small></h3><div class="b">
      <div class="row2"><div>${r.year ? row('연간 수익률', F.pct(r.yRet), F.cls(r.yRet)) + row('종합지수', F.pct(r.yIx), F.cls(r.yIx)) : ''}${row('이번 달 수익률', F.pct(r.ret), F.cls(r.ret))}${row('종합지수', F.pct(r.ix), F.cls(r.ix))}${row('지수 대비', F.pct(r.ret - r.ix) + 'p', F.cls(r.ret - r.ix))}</div>
      <div>${row('금융자산', F.won(r.nw) + '원')}${row('총 순자산', F.won(r.total) + '원')}${row('이달 적립금', '+' + F.won(r.dep) + '원')}${row('배당·이자', '+' + F.won(r.inc) + '원', 'em')}${row('리그 순위', r.rank + '위 / 9명', r.rank <= 3 ? 'gold' : '')}</div></div>
      ${r.best ? `<div class="row2">${row('가장 오른 보유 종목', `${r.best.ko} ${F.pct(r.best.r, 1)}`, F.cls(r.best.r))}${r.worst ? row('가장 내린 보유 종목', `${r.worst.ko} ${F.pct(r.worst.r, 1)}`, F.cls(r.worst.r)) : ''}</div>` : '<div class="t3">보유 종목이 없었습니다.</div>'}
      ${r.rows ? `<table class="tb"><thead><tr><th>순위</th><th>투자자</th><th class="n">순자산</th><th class="n">누적 수익률</th></tr></thead><tbody>${r.rows.map((x, i) => `<tr class="${x.me ? 'sel' : ''}"><td class="n" style="text-align:left">${i + 1}</td><td>${x.ko}</td><td class="n">${F.big(x.nw)}</td><td class="n">${UI.chg(x.ret, 1)}</td></tr>`).join('')}</tbody></table>` : ''}
      ${r.why ? `<div class="edu"><b>손실 원인</b> ${r.why}</div>` : ''}<div class="edu"><b>결산 경험치 +${r.xp}</b> ${r.xpSk == null ? '' : r.xpSk > 0 ? `지수 대비 누적 성과가 최고치를 ${F.pct(r.xpSk)}p 경신했습니다. 경험치는 지수를 이긴 만큼 쌓입니다.` : `기본 경험치${r.div ? '(분산 보유)' : ''}만 받았습니다. 지수 대비 누적 성과가 지금까지의 최고치를 넘으면 그만큼 더 받습니다. 운 좋은 달 뒤에는 손실을 메워야 다시 쌓입니다.`}</div></div>
      <div class="f"><button class="btn pri" data-act="close">계속</button></div>`);
  };

  /* ── 셸 */
  const NAV = [['home', 'house', 'Home', '종합 대시보드'], ['market', 'chart-candlestick', 'Market', '금융시장·거래'], ['research', 'microscope', 'Research', '기업·산업 분석'], ['news', 'newspaper', 'News', '경제 뉴스'], ['portfolio', 'briefcase-business', 'Portfolio', '자산·거래 장부'], ['business', 'factory', 'Business', '창업·제품·경영·상장'], ['career', 'graduation-cap', 'Career', '레벨·능력치·해금'], ['league', 'trophy', 'League', '라이벌·도전과제'], ['wealth', 'gem', 'Wealth', '비상장·운용사·개인 자산'], ['life', 'wallet', 'Life', '가계부·주거·내 자산'], ['shop', 'crown', 'Shopping', '그랜드 갤러리아'], ['office', 'bell', 'Private Office', '개인 비서실·명령'], ['academy', 'library', 'Academy', '인재 도감·대학'], ['talk', 'megaphone', 'Messages', 'NPC 대화·사건'], ['tax', 'landmark', 'Tax & Security', '세금·위험 관리'], ['people', 'users', 'People', '인물·관계·인생 기록']];
  UI.shell = function () {
    $('#app').innerHTML = `<header class="top" id="top"></header><div class="tape" title="가상 시세"><div class="tape-track" id="tape"></div><div id="brk" role="status" aria-live="assertive"></div></div><nav class="side" id="side"></nav><main id="view"></main>
      <footer class="foot"><span id="savest"></span><span>시드 <span class="num" id="seedv"></span></span><span>가상 시장입니다 — 기업·가격·뉴스는 모두 생성된 데이터이며 실제 금융 정보가 아닙니다</span><span class="r"><span class="num" title="빌드 식별자 — 같은 값이면 같은 기능입니다">build ${MM.BUILD ? MM.BUILD.id : '?'}</span> · © 2026 Evelyn · Charts by <a href="https://www.tradingview.com/" target="_blank" rel="noopener">TradingView</a> Lightweight Charts™ · Icons by <a href="https://lucide.dev/" target="_blank" rel="noopener">Lucide</a> · <a data-act="credits" style="cursor:pointer">Credits</a> · <a data-act="licOpen" style="cursor:pointer">Third-Party Licenses</a></span></footer>`;
  };
  UI.header = function () {
    $('#app').classList.toggle('nog', !S.G); if (!S.G) { $('#top').innerHTML = '<div class="brand">MARKET <b>MASTERS</b></div>'; $('#side').innerHTML = ''; $('#tape').innerHTML = ''; return; }
    const { M, P } = S, pf = MM.perf(P, M), w = MM.wealth(P, M), ph = MM.PHASES.find(p => p.key === M.macro.phase), need = MM.needXP(P.lv), unread = M.news.filter(n => n.d > M.day - 3 && n.sev >= 2 && !(P.seen || {})[n.id]).length;
    $('#top').innerHTML = `<div class="brand" data-act="nav" data-v="home" style="cursor:pointer">MARKET <b>MASTERS</b></div><span class="sep"></span>
      <div class="clock"><span class="num">${MM.dateOf(M.day)}</span><span>${Math.floor((M.day - P.startDay) / 252) + 1}년차 · D+${M.day - P.startDay}</span></div>
      <span class="chip" title="현재 경기 국면">${ic('activity')} 경기 ${ph.ko}</span><span class="sep"></span>
      <div class="tc"><button class="btn sm" data-act="adv" data-n="1" title="하루 진행 (.)">${ic('step-forward')} 1일</button><button class="btn sm" data-act="adv" data-n="5">1주</button><button class="btn sm" data-act="adv" data-n="21">1개월</button><button class="btn sm" data-act="adv" data-n="252">1년</button><button class="btn sm" data-act="longOpen" title="여러 달·여러 해를 한 번에">장기</button>
        <button class="btn sm ${S.auto ? 'gold-on' : ''}" data-act="auto" title="자동 진행 / 일시정지 (Space)">${ic(S.auto ? 'pause' : 'play')} ${S.auto ? '일시정지' : '자동'}</button></div>
      <div class="top-r"><span class="apchip" data-act="nav" data-v="research" title="분석 포인트 — 심층 리서치에 사용, 매주 ${MM.apWeekly(P)} 지급">${ic('microscope')} AP ${P.ap}</span>
        <div class="xpbar" data-act="nav" data-v="career" title="경험치 ${P.xp} / ${need}"><div class="row"><span>LV.${P.lv} ${MM.TIERS[P.tier].ko}</span><span>${P.sp > 0 ? `+${P.sp} 포인트` : ''}</span></div><div class="bar"><i style="width:${Math.min(100, (P.xp / need) * 100).toFixed(0)}%"></i></div></div>
        <div class="nwm"><div class="num" id="nwv">${F.won(w.total)}<small class="t3"> 원</small></div><small class="num ${F.cls(pf.day)}">${F.sgn(pf.dayAmt)} (${F.pct(pf.day)})</small></div>
        <button class="btn sm ghost" data-act="system" title="설정·저장">${ic('settings', 'width:16px;height:16px')}</button></div>`;
    $('#side').innerHTML = NAV.map((n, i) => `<button class="nav ${S.view === n[0] ? 'on' : ''}" data-act="nav" data-v="${n[0]}">${ic(n[1], 'width:16px;height:16px')}<span><em>${n[2].toUpperCase()}${n[0] === 'news' && unread ? ` <b class="up" style="font:600 10px var(--fm)">${unread}</b>` : ''}${n[0] === 'career' && P.sp > 0 ? ' <b class="gold" style="font:600 10px var(--fm)">+' + P.sp + '</b>' : ''}</em><i>${n[3]}</i></span><kbd>${i < 9 ? i + 1 : ''}</kbd></button>`).join('') +
      `<div class="side-foot">${(() => { const g = MM.goal(S.G); return g.camp.k === 'free' ? `${MM.DIFF[P.cfg.diff].ko} · 자유 플레이` : `<span class="gold">${g.camp.en}</span><div class="goalbar" style="margin:5px 0 3px"><i style="width:${(g.prog * 100).toFixed(0)}%"></i></div>${P.result ? (P.result.win ? '목표 달성' : '실패 — 자유 플레이 계속') : g.days != null ? `남은 기간 ${Math.max(0, g.days)}거래일` : '기한 없음'}`; })()}</div>`;
    const A = M.assets, ixs = Object.keys(M.idx).map(k => { const x = M.idx[k], n = x.c.length; return `<span class="tk"><b>${x.ko}</b><span class="num">${x.last.toFixed(2)}</span>${UI.chg(x.c[n - 1] / x.c[n - 2] - 1)}</span>`; });
    const list = M.stocks.filter(s => A[s].active).sort((a, b) => A[b].last * M.cos[b].shares - A[a].last * M.cos[a].shares).slice(0, 16).concat(['USD', 'OIL', 'GOLD', 'COPR', 'KTB10', 'BTX']);
    const items = ixs.concat(list.map(s => `<span class="tk" data-act="go" data-sym="${s}"><b>${A[s].ko}</b><span class="num">${F.px(A[s], A[s].last)}</span>${UI.chg(UI.dchg(A[s]))}</span>`)).join('');
    $('#tape').innerHTML = items + items; $('#savest').innerHTML = saveText(); $('#seedv').textContent = M.seed;
  };
  /* 성능(PERF 1): 화면 본문 HTML이 지난번과 같으면 DOM을 그대로 둔다 — 시간이 흐르는 동안(하루마다 그리기) 바뀐 게 없는 화면의 단추 · 입력 · 펼친 상태 · 스크롤이
     계속 새로 만들어지며 누르기가 씹히고 레이아웃을 다시 하던 비용. 차트가 있는 화면(mount)은 본문이 같아도 차트는 새 데이터로 다시 그린다.
     본문을 다시 만들 때는 입력 중이던 칸(같은 id)의 포커스 · 커서 위치를 되돌린다 */
  let lastBody = null, lastMount = 0;
  /* 성능(PERF 1): 자동 진행 중 같은 화면이면 차트는 1초에 한 번만 새로 그린다(그 사이에는 그려 둔 차트 요소를 새 본문에 그대로 옮겨 붙인다) — 30년치 가격을 날마다 차트에 다시 넣던 비용.
     숫자 · 표는 날마다 새로 그린다. 일시정지 · 화면 바꾸기 · 조작 뒤에는 바로 새로 그린다 */
  const keepCharts = (main, same, v) => {
    if (!same || !v.mount || !S.auto || Date.now() - lastMount >= 1000 || !UI.charts.length) return null;
    const els = UI.chartEls; if (!els.length || els.some(e => !e.id || !main.contains(e))) return null; return els.slice();
  };
  /* 8.7.7 안전망: 한 화면(또는 탭)이 그리다 오류를 내면 앱 전체가 멈추지 않게 안내 패널을 대신 그린다. 오류는 콘솔에 그대로 남긴다(시험이 잡도록).
     탭 상태(S.v.*.tab)는 저장되지 않는 화면 상태라, 「처음 탭으로」는 시작 때 값으로 되돌리기만 한다 — 게임 저장은 건드리지 않는다. */
  const TAB0 = {}; for (const k in S.v) if (S.v[k] && typeof S.v[k] === 'object' && 'tab' in S.v[k]) TAB0[k] = S.v[k].tab;
  UI.safeRender = function (v) {
    try { return v.render(); } catch (e) {
      console.error('render 오류', S.view, e);
      return `<div class="grid"><section class="pn c12"><div class="empty" style="line-height:1.7">이 화면을 그리는 중 오류가 났습니다 (${esc(String(S.view).toUpperCase())}). 게임 저장에는 영향이 없습니다.<br><small class="t3">${esc(e && e.message)}</small><br>
        <button class="btn pri" data-act="renderReset" style="margin-top:10px">처음 탭으로 다시 열기</button> <button class="btn" data-act="nav" data-v="home" style="margin-top:10px">HOME</button></div></section></div>`;
    }
  };
  UI.render = function () {
    const main = $('#view'), same = main.dataset.v === S.view, v = UI.views[S.view];
    UI.header(); const body = UI.safeRender(v), html = same ? `<div>${body}</div>` : `<div class="vw">${body}</div>`;
    if (same && html === lastBody && main.firstChild) { if (v.mount && !keepCharts(main, same, v)) { UI.killCharts(); v.mount(); lastMount = Date.now(); } }
    else {
      const keep = {}, ae = document.activeElement, fid = ae && ae.id && main.contains(ae) && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.tagName === 'SELECT') ? ae.id : null;
      let sel = null; if (fid) { try { sel = [ae.selectionStart, ae.selectionEnd]; } catch (e) { } }
      main.querySelectorAll('[data-keep]').forEach(e => { if (e.scrollTop) keep[e.dataset.keep] = e.scrollTop; });
      const hosts = keepCharts(main, same, v);
      if (hosts) hosts.forEach(e => e.remove()); else UI.killCharts();
      main.innerHTML = html; main.dataset.v = S.view; lastBody = html;
      let kept = !!hosts; if (hosts) for (const e of hosts) { const ph = document.getElementById(e.id); if (ph && ph !== e) ph.replaceWith(e); else kept = false; }
      /* 같은 화면을 다시 그릴 때는 본문 스크롤을 건드리지 않는다(브라우저가 그대로 둔다 — 읽고 쓰면 강제 레이아웃). 다른 화면이면 맨 위로 */
      for (const k in keep) { const e = main.querySelector(`[data-keep="${k}"]`); if (e) e.scrollTop = keep[k]; } if (!same) main.scrollTop = 0;
      if (fid && same) { const f = document.getElementById(fid); if (f && f !== document.activeElement) { try { f.focus({ preventScroll: true }); if (sel && sel[0] != null) f.setSelectionRange(sel[0], sel[1]); } catch (e) { } } }
      if (v.mount && !kept) { if (hosts) UI.killCharts(); v.mount(); lastMount = Date.now(); }
    }
    if (S.dirty) { S.dirty = false; UI.save(); }
  };
  UI.nav = function (view, sym) { if (!S.G && view !== 'start') return; if (sym && S.M.assets[sym]) S.sym = sym; S.view = view; UI.render(); try { location.hash = view; } catch (e) {} };
  UI.setPath = (k, v) => { const p = k.split('.'); let o = S.v; for (let i = 0; i < p.length - 1; i++) o = o[p[i]] || (o[p[i]] = {}); o[p[p.length - 1]] = v; };
  UI.getPath = k => k.split('.').reduce((o, p) => (o == null ? o : o[p]), S.v);
  UI.inp = (label, key, o = {}) => `<label class="f">${label}<input class="in ${o.txt ? '' : 'num'}" id="in-${key.replace(/\./g, '-')}" ${o.txt ? '' : 'inputmode="decimal"'} value="${esc(UI.getPath(key) == null ? '' : UI.getPath(key))}" data-in="${key}" ${o.rr === false ? '' : 'data-rr'} ${o.hook ? `data-hook="${o.hook}"` : ''} ${o.ph ? `placeholder="${esc(o.ph)}"` : ''}></label>`;
  UI.sel = (label, key, opts, o = {}) => `<label class="f">${label}<select class="in" id="in-${key.replace(/\./g, '-')}" data-in="${key}" ${o.rr === false ? '' : 'data-rr'}>${opts.map(([v, l]) => `<option value="${esc(v)}" ${String(UI.getPath(key)) === String(v) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`;
  UI.stat = (l, v, sub) => `<div class="stat"><label>${l}</label><div class="v">${v}</div>${sub ? `<small>${sub}</small>` : ''}</div>`;
  UI.say = r => { if (r && r.msg) UI.toast(r.msg, r.ok ? 'ok' : 'bad'); (r && r.out ? r.out : []).forEach(e => UI.toast(e.m, 'gold')); return r && r.ok; };

  Object.assign(UI.act, {
    nav: e => UI.nav(e.dataset.v, e.dataset.sym),
    go: e => { S.v.mk.tab = 'trade'; UI.nav('market', e.dataset.sym); },
    research: e => { if (S.M.assets[e.dataset.sym] && (S.M.assets[e.dataset.sym].cls === 'stock' || S.M.assets[e.dataset.sym].cls === 'ipo')) { if (e.dataset.tab) S.v.rs.tab = e.dataset.tab; UI.nav('research', e.dataset.sym); } else UI.act.go(e); },
    set: e => { let v = e.dataset.v; if (v === 'true') v = true; else if (v === 'false') v = false; else if (e.dataset.num) v = +v; UI.setPath(e.dataset.k, v); if (e.dataset.nav) UI.nav(e.dataset.nav); else UI.render(); },
    tog: e => { UI.setPath(e.dataset.k, !UI.getPath(e.dataset.k)); UI.render(); },
    watch: e => { const w = S.P.watch, s = e.dataset.sym, i = w.indexOf(s); if (i >= 0) w.splice(i, 1); else w.push(s); UI.save(); UI.render(); },
    renderReset: () => { for (const k in TAB0) S.v[k].tab = TAB0[k]; UI.render(); },
    adv: e => UI.advance(+e.dataset.n), auto: () => UI.setAuto(!S.auto),
    close: () => UI.closeModal(), ok: () => { const f = UI._ok; UI.closeModal(); if (f) f(); },
    brk: e => { $('#brk').classList.remove('on'); S.v.nw.sel = +e.dataset.id; S.v.nw.f = 'all'; UI.nav('news'); },
    openNews: e => { S.v.nw.sel = +e.dataset.id; S.v.nw.f = 'all'; S.v.nw.tab = 'news'; UI.closeModal(); UI.nav('news'); },
    openRumor: e => { S.v.nw.tab = 'rumor'; S.v.nw.rsel = +e.dataset.id; UI.nav('news'); }, openDec: e => { S.v.pf.tab = 'dec'; S.v.pf.dsel = +e.dataset.id; MM.decSeen(S.G, S.v.pf.dsel); UI.nav('portfolio'); }, pend: () => UI.decision(),
    decide: e => { const r = MM.decide(S.G, +e.dataset.i); if (!r.ok) { UI.toast(r.msg, 'bad'); return; } UI.closeModal(); UI.toast(r.msg, 'gold'); r.msgs.forEach(m => UI.toast(m, '')); r.out.forEach(x => UI.toast(x.m, 'gold')); UI.save(); UI.render(); const rep = UI._rep; UI._rep = null; if (rep) UI.showReport(rep); }
  });
  UI.bind = function () {
    document.addEventListener('click', ev => { const b = ev.target.closest('#brk'); if (b) { UI.act.brk(b); return; } const el = ev.target.closest('[data-act]'); if (el) { ev.stopPropagation(); const f = UI.act[el.dataset.act]; if (f) f(el, ev); return; } if (ev.target.id === 'modal') UI.closeModal(); });
    const onIn = ev => { const el = ev.target; if (!el.dataset || !el.dataset.in) return; UI.setPath(el.dataset.in, el.type === 'checkbox' ? el.checked : el.value); if (el.dataset.hook && UI.hook[el.dataset.hook]) UI.hook[el.dataset.hook](el); if (ev.type === 'change' && el.dataset.rr != null) UI.render(); };
    document.addEventListener('input', onIn); document.addEventListener('change', onIn);
    document.addEventListener('keydown', ev => {
      if (ev.key === 'Escape') { UI.closeModal(); return; }
      if (ev.target.matches('input,textarea,select') || ev.metaKey || ev.ctrlKey || ev.altKey || $('#modal').classList.contains('on')) { if (ev.key === 'Enter' && ev.target.dataset && ev.target.dataset.enter) { const f = UI.act[ev.target.dataset.enter]; if (f) f(ev.target); } return; }
      if (!S.G || S.view === 'start') return;
      if (/^[1-9]$/.test(ev.key)) UI.nav(NAV[+ev.key - 1][0]); else if (ev.key === ' ') { ev.preventDefault(); UI.setAuto(!S.auto); } else if (ev.key === '.') UI.advance(1);
    });
    window.addEventListener('hashchange', () => { const h = location.hash.slice(1); if (S.G && UI.views[h] && h !== S.view) { S.view = h; UI.render(); } });
  };
})();
