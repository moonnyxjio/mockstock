/* MARKET MASTERS — 결과 공유 카드 (바이럴 루프 1차)
   게임 화면을 캡처하지 않고 canvas에 직접 그린다. 외부 라이브러리 없음.
   MM.SHARE.draw(d) → 1080×1350 canvas, MM.SHARE.send(d) → 공유창 · 다운로드 · 텍스트 복사 */
(function () {
  'use strict';
  const MM = window.MM, W = 1080, H = 1350;
  const C = { bg: '#0a0b10', p1: '#10121a', p2: '#151824', line: '#222739', t1: '#e8eaf2', t2: '#9aa1b8', t3: '#5f6781', acc: '#8f7bff', gold: '#f2b84b', em: '#2fd3a0', up: '#f04f5f', dn: '#4d8dff' };
  const FB = "'Noto Sans KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif", FM = "'IBM Plex Mono',ui-monospace,Menlo,monospace", FD = "'Saira Semi Condensed','Noto Sans KR',sans-serif";
  const pct = (v, d = 1) => (v == null || !isFinite(v) ? '–' : (v > 0 ? '+' : '') + (v * 100).toFixed(d) + '%');
  const pp = v => (v == null || !isFinite(v) ? '–' : (v > 0 ? '+' : '') + (v * 100).toFixed(1) + '%p');
  const col = v => (v > 0 ? C.up : v < 0 ? C.dn : C.t2);

  // 웹폰트가 늦게 뜨면 시스템 글꼴로 그려지므로 먼저 기다린다(최대 1.5초)
  function fonts() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    const all = Promise.all(['700 40px "Noto Sans KR"', '500 40px "Noto Sans KR"', '600 40px "IBM Plex Mono"', '700 40px "Saira Semi Condensed"'].map(f => document.fonts.load(f).catch(() => null)));
    return Promise.race([all, new Promise(r => setTimeout(r, 1500))]);
  }

  function rr(x, X, Y, w, h, r) { x.beginPath(); if (x.roundRect) x.roundRect(X, Y, w, h, r); else x.rect(X, Y, w, h); }

  // d: { daily, official, date, dow, no, seed, days, ret, excess, mdd, rank, of, title, me[], idx[], mon[], streak, url }
  function draw(d) {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d');
    const T = (s, px, y, sz, cl, w, al, fam) => { x.font = `${w || 600} ${sz}px ${fam || FB}`; x.fillStyle = cl; x.textAlign = al || 'left'; x.fillText(s, px, y); return x.measureText(s).width; };
    x.fillStyle = C.bg; x.fillRect(0, 0, W, H);
    const g = x.createRadialGradient(W * 0.85, 0, 50, W * 0.85, 0, 900); g.addColorStop(0, 'rgba(143,123,255,.28)'); g.addColorStop(1, 'rgba(143,123,255,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H);

    // 머리
    T('MARKET MASTERS', 72, 110, 36, C.t1, 700, 'left', FD);
    T(d.daily ? `오늘의 시드 · ${d.date}${d.dow ? ' (' + d.dow + ')' : ''}` : `시드 ${d.seed}`, 72, 160, 30, C.acc, 600);
    if (d.daily) T(`#${d.no}`, W - 72, 110, 36, C.t3, 600, 'right', FM);
    if (d.daily && !d.official) { x.font = `600 24px ${FB}`; const tw = x.measureText('연습').width; rr(x, W - 72 - tw - 32, 132, tw + 32, 40, 20); x.fillStyle = 'rgba(242,167,59,.16)'; x.fill(); T('연습', W - 72 - 16, 161, 24, '#f2a73b', 600, 'right'); }

    // 큰 수익률
    T(d.daily ? `${Math.round(d.days / 21)}개월 챌린지 결과` : `${d.days}거래일 투자 결과`, 72, 290, 34, C.t2, 500);
    const big = pct(d.ret); let sz = 190; x.font = `700 ${sz}px ${FD}`; while (x.measureText(big).width > W - 144 && sz > 90) { sz -= 10; x.font = `700 ${sz}px ${FD}`; }
    T(big, 66, 470, sz, col(d.ret), 700, 'left', FD);
    T(d.title, 72, 560, 46, C.gold, 700);

    // 지표 3칸
    const st = [['지수 대비', pp(d.excess), col(d.excess)], ['최대 낙폭', d.mdd == null ? '–' : pct(d.mdd), C.t1], ['AI 라이벌', d.rank ? `${d.rank}위 / ${d.of}` : '–', C.gold]];
    st.forEach((s, i) => { const bx = 72 + i * 316, by = 620; x.fillStyle = C.p2; x.strokeStyle = C.line; x.lineWidth = 2; rr(x, bx, by, 296, 150, 18); x.fill(); x.stroke(); T(s[0], bx + 28, by + 52, 28, C.t2, 500); let fs = 50; x.font = `600 ${fs}px ${FM}`; while (x.measureText(s[1]).width > 250 && fs > 28) { fs -= 2; x.font = `600 ${fs}px ${FM}`; } T(s[1], bx + 28, by + 116, fs, s[2], 600, 'left', FM); });

    // 곡선: 나 vs 지수 (둘 다 시작 = 1)
    const cx = 72, cy = 820, cw = W - 144, ch = 250; x.fillStyle = C.p1; rr(x, cx, cy, cw, ch, 18); x.fill();
    const me = d.me || [], ix = d.idx || [];
    if (me.length > 1) {
      const all = me.concat(ix), lo = Math.min(...all), hi = Math.max(...all);
      const px = (i, n) => cx + 24 + (cw - 48) * i / (n - 1), py = v => cy + ch - 30 - (ch - 80) * (v - lo) / (hi - lo || 1);
      const line = (a, cl, wd) => { if (a.length < 2) return; x.strokeStyle = cl; x.lineWidth = wd; x.lineJoin = 'round'; x.beginPath(); a.forEach((v, i) => (i ? x.lineTo(px(i, a.length), py(v)) : x.moveTo(px(i, a.length), py(v)))); x.stroke(); };
      x.setLineDash([8, 8]); line(ix, C.t3, 3); x.setLineDash([]); line(me, C.acc, 6);
    }
    T('— 나', cx + 28, cy + 46, 26, C.acc, 600); T('- - 지수', cx + 130, cy + 46, 26, C.t3, 600);

    // 월별 블록
    const mon = (d.mon || []).slice(-12), bw = mon.length > 6 ? 52 : 56, gap = mon.length > 6 ? 10 : 14;
    T('월별', 72, 1140, 28, C.t2, 500);
    mon.forEach((r, i) => { x.fillStyle = r > 0.001 ? C.up : r < -0.001 ? C.dn : C.t3; rr(x, 170 + i * (bw + gap), 1108, bw, 44, 8); x.fill(); });
    if (d.streak > 1) T(`${d.streak}일 연속`, W - 72, 1140, 30, C.gold, 700, 'right');

    // 바닥
    x.fillStyle = C.line; x.fillRect(72, 1196, W - 144, 2);
    T(d.daily ? '같은 시장에서 나를 이겨 보세요' : '같은 시드로 나를 이겨 보세요', 72, 1256, 34, C.t1, 600);
    T(String(d.url || '').replace(/^https?:\/\//, ''), 72, 1300, 24, C.t3, 500, 'left', FM);
    T('가상 시장 · 투자 조언 아님', W - 72, 1300, 22, C.t3, 400, 'right');
    return c;
  }

  // 단톡방에 붙여 넣는 텍스트 (월별 🟥 상승 · 🟦 하락 — 게임의 등락 색과 같다)
  function text(d) {
    const blocks = (d.mon || []).slice(-12).map(r => (r > 0.001 ? '🟥' : r < -0.001 ? '🟦' : '⬜')).join('');
    const head = d.daily ? `마켓마스터 오늘의 시드 #${d.no} (${d.date.slice(5).replace('-', '/')})${d.official ? '' : ' [연습]'}` : `마켓마스터 시드 ${d.seed} · ${d.days}거래일`;
    const line2 = `${pct(d.ret)} · 지수 ${pp(d.excess)}${d.rank ? ` · 라이벌 ${d.rank}위/${d.of}` : ''}`;
    return [head, line2, `${blocks}${d.streak > 1 ? ` 🔥${d.streak}` : ''}`, d.url].join('\n');
  }

  const fname = d => `marketmasters-${d.daily ? d.date : 'seed-' + d.seed}.png`;
  const blobOf = c => new Promise(r => c.toBlob(b => r(b), 'image/png'));
  function download(blob, name) { const u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); }
  function copy(t) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(t).then(() => true, () => false);
    try { const ta = document.createElement('textarea'); ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); return Promise.resolve(ok); } catch (e) { return Promise.resolve(false); }
  }

  // 모바일: 시스템 공유창(이미지 + 텍스트). 그 밖: 이미지 저장 + 텍스트 복사. 결과: 'shared' | 'saved' | 'cancel'
  async function send(d) {
    await fonts(); const c = draw(d), blob = await blobOf(c), t = text(d);
    try {
      const file = new File([blob], fname(d), { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], text: t }); return 'shared'; }
    } catch (e) { if (e && e.name === 'AbortError') return 'cancel'; }
    download(blob, fname(d)); await copy(t); return 'saved';
  }
  async function save(d) { await fonts(); download(await blobOf(draw(d)), fname(d)); }
  async function preview(d) { await fonts(); return draw(d).toDataURL('image/png'); }

  MM.SHARE = { draw, text, send, save, copy, preview, fonts };
})();
