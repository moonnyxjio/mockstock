/* MARKET MASTERS — 오늘의 시드 (바이럴 루프 1차)
   한국 날짜로 정해지는 시드, 같은 조건, 126거래일(6개월) 뒤 수익률로 겨룬다. 서버 없음.
   기존 파일은 고치지 않고 감싸서 연결한다: UI.save(저장 키 분리) · MM.goal(완주 판정) · UI.advance(126일에서 멈춤) · UI.render(완주 감지) · V.start / V.home(입구 패널). */
(function () {
  'use strict';
  const MM = window.MM, UI = MM.UI, S = UI.S, V = UI.views, F = UI.F;
  const D = (MM.DAILY = { LEN: 126, SAVE: 'market-masters-daily-v1', REC: 'mm-daily-v1', EPOCH: '2026-12-05', CAP: 1e7 });
  const DOW = ['일', '월', '화', '수', '목', '금', '토'];
  const $ = s => document.querySelector(s);

  /* ── 날짜·시드 */
  D.today = (t = Date.now()) => new Date(t + 9 * 3600e3).toISOString().slice(0, 10);       // 한국 시간 기준
  D.dow = date => DOW[new Date(date + 'T00:00:00Z').getUTCDay()];
  D.no = date => Math.round((Date.parse(date + 'T00:00:00Z') - Date.parse(D.EPOCH + 'T00:00:00Z')) / 864e5) + 1;
  D.seed = date => { let h = 2166136261; const s = 'MMD1|' + date; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h = Math.imul(h ^ (h >>> 15), 2246822519); h ^= h >>> 13; return (h >>> 0) || 1; };
  D.url = date => location.origin + location.pathname + '#d=' + date.replace(/-/g, '');
  D.parse = h => { const m = /^#?d=(\d{4})-?(\d{2})-?(\d{2})$/.exec(h || ''); if (!m) return null; const d = `${m[1]}-${m[2]}-${m[3]}`; return isNaN(Date.parse(d + 'T00:00:00Z')) || d < D.EPOCH || d > D.today() ? null : d; };

  /* ── 기록: { v:1, days: { 'YYYY-MM-DD': { ret, ex, mdd, rk, of, title, mon, at } }, started: { date: 1 } } */
  D.rec = () => { try { const r = JSON.parse(localStorage.getItem(D.REC) || 'null'); if (r && r.days) { r.started = r.started || {}; return r; } } catch (e) {} return { v: 1, days: {}, started: {} }; };
  D.put = r => { try { localStorage.setItem(D.REC, JSON.stringify(r)); } catch (e) {} };
  D.streak = (date, r = D.rec()) => { let n = 0, t = Date.parse(date + 'T00:00:00Z'); while (r.days[new Date(t).toISOString().slice(0, 10)]) { n++; t -= 864e5; } return n; };

  const isDaily = () => !!(S.P && S.P.cfg && S.P.cfg.daily);
  const left = P => P.startDay + D.LEN - S.M.day;

  /* ── 결과 계산 */
  D.title = s => s.trades === 0 ? '관망의 달인' : s.ret >= 0.5 ? '전설의 트레이더' : s.ex >= 0.2 ? '시장 파괴자' : s.ret > 0 && s.mdd != null && s.mdd >= -0.05 ? '철벽 수비수' : s.ex >= 0.05 ? '지수 사냥꾼' : s.ret > 0 ? '꾸준한 수익러' : s.ex > 0 ? '선방한 방패' : s.ret > -0.15 ? '수업료 납부자' : '용감한 롤러코스터';
  D.stats = function (G) {
    const { M, P } = G, pf = MM.perf(P, M), ix = M.idx.ALL.c, eq = P.eq.filter(e => e.d >= P.startDay), n = eq.length;
    const me = eq.map(e => e.nav / 1000), idx = eq.map(e => ix[e.d] / ix[P.startDay]), mon = [];
    for (let i = 21; i < n + 20; i += 21) { const a = eq[i - 21], b = eq[Math.min(i, n - 1)]; if (a && b && b !== a) mon.push(b.nav / a.nav - 1); }
    let rank = null, of = null; try { const rk = MM.rank(P, M), rows = rk.byNw.slice().sort((a, b) => b.ret - a.ret); rank = rows.findIndex(x => x.me) + 1; of = rows.length; } catch (e) {}
    const trades = (P.trades || []).filter(t => !t.auto).length;
    const s = { ret: pf.total, ex: pf.excess, mdd: pf.mdd, rk: rank, of, mon, me, idx, days: Math.max(0, M.day - P.startDay), trades };
    s.title = D.title(s); return s;
  };
  D.card = function (G) {
    const P = G.P, s = D.stats(G), date = P.cfg.daily, r = D.rec(), off = date && P.cfg.official, kept = date && r.days[date];
    return { daily: !!date, official: !!off, date, dow: date && D.dow(date), no: date && D.no(date), seed: G.M.seed, days: date ? D.LEN : s.days, ret: s.ret, excess: s.ex, mdd: s.mdd, rank: s.rk, of: s.of, title: s.title, me: s.me, idx: s.idx, mon: s.mon, streak: off && kept ? D.streak(date, r) : 0, url: date ? D.url(date) : location.origin + location.pathname };
  };

  /* ── 시작·이어하기·돌아가기 */
  D.start = function (date) {
    date = date || D.today();
    const r = D.rec(), official = date === D.today() && !r.started[date] && !r.days[date];
    const go = () => {
      if (official) { r.started[date] = 1; D.put(r); }
      UI.setAuto(false, true);
      if (S.G && !isDaily()) save0.call(UI, true);        // 통합(8.6.0): 큰 저장은 10초에 한 번만 쓰이므로, 원래 게임을 떠나기 전에 지금 상태를 바로 저장한다
      const G = MM.newGame({ seed: D.seed(date), camp: 'free', diff: 'normal', daily: date, official });
      G.P.monthly = 0;                                    // 적립 없이 순수 수익률로 겨룬다
      UI.setGame(G); S.view = 'home'; UI.save(); UI.render(); try { location.hash = 'home'; } catch (e) {}
      UI.modal(`<h3>오늘의 시드 #${D.no(date)} · ${date} (${D.dow(date)})${official ? '' : ' <span class="chip warn">연습</span>'}</h3><div class="b"><div style="line-height:1.7">모두가 같은 시장, 같은 조건으로 시작합니다. 초기 자본 <b class="gold num">${F.won(D.CAP)}원</b>, 매월 적립 없음, <b>${D.LEN}거래일(6개월)</b> 뒤 수익률로 겨룹니다.<br>${official ? '이번 판이 오늘의 <b>공식 기록</b>입니다. 다시 시작하면 연습으로 표시됩니다.' : '오늘의 공식 기록은 이미 시작했거나 지난 날짜라서 이번 판은 <b>연습</b>입니다.'}<br>진행 중이던 원래 게임은 따로 저장되어 있어, 끝나면 그대로 돌아갈 수 있습니다.</div></div><div class="f"><button class="btn pri" data-act="close">시작</button></div>`);
    };
    const raw = (() => { try { return localStorage.getItem(D.SAVE); } catch (e) { return null; } })();
    if (raw && !(isDaily() && S.P.cfg.daily === date && S.P.result)) {
      let s = null; try { s = JSON.parse(raw); } catch (e) {}
      if (s && s.cfg && s.cfg.daily === date && !(s.player && s.player.result)) { UI.confirm('오늘의 시드', `<div>${date} 시드를 진행 중입니다. 이어서 하시겠습니까?</div>`, '이어하기', () => { UI.closeModal(); D.resume(); }); return; }
    }
    if (official) go(); else UI.confirm('오늘의 시드 — 연습', `<div>${date === D.today() ? '오늘의 공식 기록은 이미 시작했습니다.' : '지난 날짜의 시드입니다.'} 연습으로 플레이합니다.</div>`, '연습 시작', () => { UI.closeModal(); go(); });
  };
  D.resume = function () {
    try { const raw = localStorage.getItem(D.SAVE); if (!raw) return; UI.setAuto(false, true); UI.load(raw); S.view = 'home'; UI.render(); try { location.hash = 'home'; } catch (e) {} } catch (e) { UI.toast('오늘의 시드 저장을 불러오지 못했습니다.', 'bad'); }
  };
  D.back = function () {
    UI.setAuto(false, true); UI.closeModal();
    /* 본 게임 저장은 대용량 저장소(IndexedDB)에 있을 수 있다 — 가장 최신의 읽을 수 있는 저장을 불러온다(PERFORMANCE II) */
    const none = () => { S.G = S.M = S.P = null; S.view = 'start'; UI.render(); try { location.hash = 'start'; } catch (e) {} };
    const ok = () => { S.view = 'home'; D.claim(); UI.render(); try { location.hash = 'home'; } catch (e) {} };
    if (UI.loadNewest) { UI.loadNewest().then(r => (r.ok ? ok() : none())).catch(none); return; }
    let raw = null; try { raw = localStorage.getItem(UI.KEY); } catch (e) {}
    if (raw) { try { UI.load(raw); ok(); return; } catch (e) {} }
    none();
  };

  /* ── 보상(통합 8.6.0): 공식 기록을 완주한 날마다 원래 게임에 경험치를 한 번만 준다. 받았다는 표시는 날짜 기록에 남는다(중복 지급 없음).
     기본 15 · 수익이면 +10 · 지수를 이기면 +10. 원래 게임의 난이도에 따라 0.8~1.2배, 샌드박스는 없다. 돈이나 자산은 주지 않는다 */
  D.XP_MULT = { casual: 0.8, tycoon: 0.8, normal: 1, genius: 1, wall: 1, hard: 1.2, realism: 1.2, sandbox: 0 };
  D.pending = (r = D.rec()) => Object.keys(r.days).filter(d => !r.days[d].paid).sort();
  D.claim = function () { if (!S.G || isDaily()) return 0; const r = D.rec(), list = D.pending(r); if (!list.length) return 0; const m = D.XP_MULT[S.P.cfg.diff] == null ? 1 : D.XP_MULT[S.P.cfg.diff]; let sum = 0;
    for (const d of list) { const x = r.days[d], xp = Math.round((x.title === '관망의 달인' ? 5 : 15 + (x.ret > 0 ? 10 : 0) + (x.ex > 0 ? 10 : 0)) * m);   /* 한 번도 거래하지 않고 끝낸 판은 5만 준다 */ x.paid = 1; x.xp = xp; sum += xp; } D.put(r);
    if (sum > 0) { MM.addXP(S.G, sum, '오늘의 시드'); save0.call(UI, true); UI.toast(`오늘의 시드 완주 보상: 경험치 +${sum}${list.length > 1 ? ` (${list.length}일치)` : ''}`, 'gold'); } return sum; };

  /* ── 완주 */
  D.finish = function () {
    const P = S.P, date = P.cfg.daily; if (P.cfg.dailyDone) return; P.cfg.dailyDone = 1;
    const s = D.stats(S.G), r = D.rec();
    if (P.cfg.official && !r.days[date]) { r.days[date] = { ret: s.ret, ex: s.ex, mdd: s.mdd, rk: s.rk, of: s.of, title: s.title, mon: s.mon, at: Date.now() }; D.put(r); }
    UI.setAuto(false, true); UI.save(); D.result();
  };
  D.result = function () {
    const d = D.card(S.G);
    UI.modal(`<h3>${d.daily ? `오늘의 시드 #${d.no} 완주` : '내 결과 카드'}${d.daily && !d.official ? ' <span class="chip warn">연습</span>' : ''}</h3><div class="b"><div style="display:flex;gap:14px;flex-wrap:wrap;align-items:flex-start"><img id="dly-img" alt="결과 카드" style="width:240px;aspect-ratio:4/5;border-radius:8px;border:1px solid var(--line);background:var(--p2)"><div style="flex:1;min-width:200px;line-height:1.8"><div style="font:700 34px var(--fd)" class="${d.ret >= 0 ? 'up' : 'dn'}">${F.pct(d.ret, 1)}</div><div class="gold" style="font-weight:700">${d.title}</div><div class="kv"><span>지수 대비</span><span class="num">${F.pct(d.excess, 1)}</span></div><div class="kv"><span>최대 낙폭</span><span class="num">${F.pct(d.mdd, 1)}</span></div><div class="kv"><span>AI 라이벌</span><span class="num">${d.rank ? d.rank + '위 / ' + d.of : '–'}</span></div>${d.streak > 1 ? `<div class="kv"><span>연속 기록</span><span class="num gold">${d.streak}일</span></div>` : ''}<div class="t3" style="font-size:11px;margin-top:6px">${d.daily ? '친구에게 카드를 보내면 링크로 같은 시장에 도전할 수 있습니다.' : '같은 시드를 입력하면 같은 시장에서 시작합니다.'}</div></div></div></div>
      <div class="f">${d.daily ? '<button class="btn" data-act="dlyBack">원래 게임으로</button>' : ''}<button class="btn" data-act="close">닫기</button><button class="btn" data-act="dlyCopy">텍스트 복사</button><button class="btn" data-act="dlySave">이미지 저장</button><button class="btn pri" data-act="dlyShare">공유하기</button></div>`);
    MM.SHARE.preview(d).then(u => { const im = $('#dly-img'); if (im) im.src = u; });
  };

  Object.assign(UI.act, {
    dlyStart: () => D.start(),
    dlyResume: () => D.resume(),
    dlyClaim: () => { D.claim(); UI.render(); },
    dlyBack: () => D.back(),
    dlyResult: () => D.result(),
    dlyShare: () => MM.SHARE.send(D.card(S.G)).then(x => { if (x === 'saved') UI.toast('이미지를 저장하고 공유 텍스트를 복사했습니다', 'ok'); }),
    dlySave: () => MM.SHARE.save(D.card(S.G)).then(() => UI.toast('결과 카드 이미지를 저장했습니다', 'ok')),
    dlyCopy: () => MM.SHARE.copy(MM.SHARE.text(D.card(S.G))).then(ok => UI.toast(ok ? '공유 텍스트를 복사했습니다' : '복사하지 못했습니다', ok ? 'ok' : 'bad'))
  });

  /* ── 기존 기능 감싸기 */
  const save0 = UI.save;
  UI.save = function () {
    if (!isDaily()) return save0.apply(this, arguments);
    try { localStorage.setItem(D.SAVE, MM.serialize(S.G)); S.saved = new Date(); S.canStore = true; } catch (e) { S.canStore = false; }
    const f = $('#savest'); if (f) f.innerHTML = `<span class="dot"></span>오늘의 시드 자동 저장됨 ${S.saved ? S.saved.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }) : ''}`;
  };

  const CAMP = { k: 'daily', ko: '오늘의 시드', en: 'DAILY SEED', d: `같은 날 같은 시장, ${D.LEN}거래일 뒤 수익률로 겨룬다.`, goal: `${D.LEN}거래일(6개월) 완주`, cap: D.CAP, years: 0.5 };
  const goal0 = MM.goal;
  MM.goal = function (G) {
    if (!G.P.cfg || !G.P.cfg.daily) return goal0.apply(this, arguments);
    const pf = MM.perf(G.P, G.M), days = G.P.startDay + D.LEN - G.M.day;
    return { camp: CAMP, prog: Math.max(0, Math.min(1, 1 - days / D.LEN)), cur: `수익률 ${F.pct(pf.total, 1)} · 지수 대비 ${F.pct(pf.excess, 1)}`, days, win: days <= 0 ? true : null };
  };

  const adv0 = UI.advance;
  UI.advance = function (n) {
    if (isDaily() && !S.P.result) { const l = left(S.P); if (l > 0 && n > l) n = l; }        // 완주일을 넘겨 달리지 않는다
    return adv0.call(this, n);
  };

  const render0 = UI.render;
  UI.render = function () {
    const x = render0.apply(this, arguments);
    if (isDaily() && S.P.result && !S.P.cfg.dailyDone) setTimeout(D.finish, 0);
    return x;
  };

  /* ── 입구: 시작 화면과 HOME */
  function entry(compact) {
    const t = D.today(), r = D.rec(), rec = r.days[t], st = D.streak(rec ? t : new Date(Date.parse(t + 'T00:00:00Z') - 864e5).toISOString().slice(0, 10), r);
    let ds = null; try { const raw = localStorage.getItem(D.SAVE); ds = raw ? JSON.parse(raw) : null; } catch (e) {}
    const going = ds && ds.cfg && ds.cfg.daily === t && !(ds.player && ds.player.result) && !isDaily();
    const btn = rec ? '<button class="btn" data-act="dlyStart">연습하기</button>' : going ? '<button class="btn pri" data-act="dlyResume">이어하기</button>' : `<button class="btn pri" data-act="dlyStart">${UI.ic('play')} 도전하기</button>`;
    const due = !isDaily() && S.G && D.pending(r).length ? '<button class="btn sm pri" data-act="dlyClaim">완주 보상 받기</button>' : '';
    const info = rec ? `오늘 기록 <b class="num ${rec.ret >= 0 ? 'up' : 'dn'}">${F.pct(rec.ret, 1)}</b> · ${rec.title}` : `${D.LEN}거래일 · 초기 자본 ${F.big(D.CAP)}원 · 모두 같은 시장`;
    return `<div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;padding:${compact ? '9px 12px' : '12px 14px'}"><span class="chip gold">오늘의 시드 #${D.no(t)}</span><b style="font:700 15px var(--fd);letter-spacing:.08em">DAILY SEED</b><span class="t2">${t} (${D.dow(t)}) · ${info}</span>${st > 1 ? `<span class="chip gold">${st}일 연속</span>` : ''}<span style="margin-left:auto;display:flex;gap:6px">${due}${btn}</span></div>`;
  }
  function inGame() {
    const P = S.P, l = Math.max(0, left(P)), pf = MM.perf(P, S.M), d = P.cfg.daily;
    return `<div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;padding:9px 12px"><span class="chip gold">오늘의 시드 #${D.no(d)}</span>${P.cfg.official ? '' : '<span class="chip warn">연습</span>'}<span class="t2">${d} · ${P.result ? '완주' : `남은 ${l}거래일`} · 수익률 <b class="num ${pf.total >= 0 ? 'up' : 'dn'}">${F.pct(pf.total, 1)}</b></span><span style="margin-left:auto;display:flex;gap:6px">${P.result ? '<button class="btn pri" data-act="dlyResult">결과 카드</button>' : ''}<button class="btn" data-act="dlyBack">원래 게임으로</button></span></div>`;
  }
  if (V.start) { const r0 = V.start.render; V.start.render = function () { const h = r0.apply(this, arguments); return `<div style="max-width:1080px;margin:0 auto;padding-top:6px"><section class="pn" style="border-color:var(--gold)">${entry(false)}</section></div>` + h; }; }
  if (V.home) {
    const r0 = V.home.render;
    V.home.render = function () {
      const h = r0.apply(this, arguments), card = isDaily() ? inGame() : entry(true) + `<div style="padding:0 12px 9px" class="t3">지금 게임의 결과도 카드로 만들 수 있습니다 <button class="btn sm" data-act="dlyResult">내 결과 카드</button></div>`;
      const sec = `<section class="pn c12" style="border-color:var(--gold)">${card}</section>`, i = h.indexOf('<div class="grid">');
      return i >= 0 ? h.slice(0, i + 18) + sec + h.slice(i + 18) : sec + h;
    };
  }

  /* ── 링크로 들어오기: #d=20261205 */
  const fromHash = () => { const d = D.parse(location.hash); if (d) D.start(d); };
  window.addEventListener('hashchange', fromHash);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(fromHash, 0)); else setTimeout(fromHash, 0);
})();
