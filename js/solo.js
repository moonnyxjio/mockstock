/* MARKET MASTERS — 1인 사업 업종별 플레이: 개인 과외 (PERSONAL BUSINESS OVERHAUL P1·P2)
   점포 엔진(js/store.js)의 장부 · 사장 업무량(MM.sbLabor · MM.sbOwnerCap) · 법인 전환 · 평가를 그대로 쓰고,
   과외만의 상태(학생 · 문의 · 대기자 · 강사 · 교재 · 정책)를 브랜드의 b.tu에 둔다.
   - 매출: 등록 학생의 수강료 합계(+특강). 비용: 강사 기본급 · 수수료 · 교실 · 교육비. 회계는 점포 장부 하나로 간다 (unit 훅).
   - 사장 업무량: 사장이 맡은 수업 · 준비 · 강사 관리 · 교재 제작 시간 ÷ 100시간 (MM.sbOwnerLoad 훅). 다른 사업과 합산된다.
   - 매달: 점포 결산 → 그 뒤 학생 성적 · 만족 · 재등록 · 이탈 · 문의 · 대기자 · 강사 · 사건을 처리한다. 다음 달 수강료는 이 명단으로 받는다.
   - 사람 체계(공통 인물 ID)와는 아직 잇지 않는다 — 학생은 b.tu 안의 가벼운 기록이다 (pid 자리만 둔다).
   - 프리랜서 · 디지털 · 중고 · 소매 · 노점 · 자판기는 다음 단계 (docs/specs/personal-business.md). */
(function (root) {
  const MM = root.MM, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), rnd = Math.round;
  const ok = (msg, x) => Object.assign({ ok: true, msg }, x || {}), no = msg => ({ ok: false, msg });
  const h32 = (...xs) => { let h = 2166136261; for (const x of xs) { const s = String(x); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h = Math.imul(h ^ 0x9e3779b9, 2246822519); } return h >>> 0; };
  const man = v => (Math.abs(v) >= 1e8 ? (v / 1e8).toFixed(1) + '억' : Math.round(v / 1e4).toLocaleString('ko-KR') + '만');

  /* ═════════ 과외 데이터 ═════════ */
  MM.TU_PX = [{ ko: '입문', f: 30e4, d: '대학생 과외 수준' }, { ko: '일반', f: 40e4, d: '동네 시세' }, { ko: '숙련', f: 55e4, d: '경력 과외' }, { ko: '고액', f: 80e4, d: '입소문 난 선생님' }, { ko: '최상위', f: 120e4, d: '대기자가 줄 서는 전문가' }];   /* 1:1 한 달(주 2회) 수강료, 시작 시점 물가 */
  MM.TU_MODE = { one: { ko: '1:1', h: 8, prep: 2, fm: 1, gm: 1 }, grp: { ko: '그룹', h: 8, prep: 1, fm: 0.55, gm: 0.78, g: 4 }, onl: { ko: '온라인', h: 6, prep: 1.4, fm: 0.72, gm: 0.86 } };   /* h: 월 수업 시간(그룹은 반 하나당 · 최대 g명) · prep: 학생 한 명 준비 시간 · fm: 수강료 배수 · gm: 성적 효과 */
  MM.TU_PLACE = { visit: { ko: '방문 과외', trav: 2.5, rent: 0, inK: 1, d: '학생 집으로 간다 · 학생 한 명당 월 2.5시간 이동' }, online: { ko: '온라인 (화상)', trav: 0, rent: 5e4, inK: 1.2, gK: 0.93, d: '지역 제한 없이 모집 · 장비 월 5만 · 집중도 조금 낮음' }, home: { ko: '재택 (내 공간)', trav: 0, rent: 0, inK: 0.85, d: '학생이 우리 집으로 · 비용 0, 꺼리는 학부모가 있다' }, room: { ko: '교습 공간 임대', trav: 0, rent: 40e4, inK: 1.12, gK: 1.03, d: '월 40만 · 그룹 수업 교실 포함 · 신뢰 ↑' } };   /* 수업 장소 (BUSINESS MODEL REFACTOR §6) */
  MM.TU_EX = ['특강 안 함', '시험 전 특강'];
  MM.TU_AA = ['직접 고름', '조건 맞으면 수락'];
  MM.TU_MK = [0, 10, 20];   /* 교재 제작에 쓰는 월 시간 */
  MM.TU_MAT = [0, 40, 110, 220];   /* 교재 단계별 누적 시간 */
  const SUBJ = ['영어', '수학', '국어', '과학', '영어', '수학'], GRADE = ['초5', '초6', '중1', '중2', '중3', '고1', '고2', '고3', '성인'];
  const SN = '김이박최정강조윤장임한오서신권황안송류홍', GN = ['민준', '서연', '도윤', '하은', '지호', '수아', '예준', '지유', '시우', '채원', '주원', '다은', '하준', '윤서', '현우', '소율', '지민', '나연', '태윤', '가온'];
  const HOURS_FT = 100;   /* 사장 업무량 1.0 = 한 달 100시간 (주 25시간 남짓) */
  const T_ = k => MM.SB_TYPES.find(t => t.k === k), cpiOf = G => (G.P.sb ? G.P.sb.cpi : 1);
  const isTu = b => b && b.k === 'tutor' && !b.cid;
  const RR = (G, ...k) => MM.rng(h32(G.M.seed, 'tu', ...k));

  function mkStu(G, b, R, o) { const tu = b.tu, gi = R.u() < 0.12 ? 8 : Math.floor(R.u() * 8), sc = rnd(clamp(35 + R.n() * 14 + gi, 10, 88)), px = MM.TU_PX[tu.px].f, seg = R.u();
    const s = { id: ++tu.seq, nm: SN[Math.floor(R.u() * SN.length)] + GN[Math.floor(R.u() * GN.length)], sub: R.pick(SUBJ), gr: GRADE[gi], sc, tg: rnd(clamp(sc + 10 + R.u() * 22, sc + 6, 98)), mot: +clamp(0.55 + R.n() * 0.2, 0.15, 0.95).toFixed(2),
      tm: R.pick([8, 8, 8, 12, 6]), bud: rnd(px * cpiOf(G) * (seg < 0.25 ? 0.7 + R.u() * 0.25 : seg < 0.85 ? 0.9 + R.u() * 0.45 : 1.4 + R.u() * 0.9) / 1e4) * 1e4, dur: R.pick([3, 4, 6, 6, 9, 12]), dif: +clamp(0.35 + R.n() * 0.2, 0.05, 0.95).toFixed(2), pid: null };
    return Object.assign(s, o || {}); }
  function feeOf(G, b, s, mode) { return rnd(MM.TU_PX[b.tu.px].f * cpiOf(G) * MM.TU_MODE[mode || s.mode].fm / 1e3) * 1e3; }

  /* 상태 만들기 · 옛 저장 이어받기: 과외 브랜드에 b.tu가 없으면 지난달 매출과 직원 수로 학생 · 강사를 만들어 이어 간다 */
  function ensure(G, b) { if (!isTu(b)) return null; if (b.tu) return b.tu;
    const tu = (b.tu = { v: 1, seq: 0, place: 'visit', px: 1, cap: 6, mode: 'one', ex: 1, aa: 1, lc: 0, mk: 0, mp: 0, trn: 0, rep: 0.2, st: [], off: [], wl: [], ins: [], cand: [], log: [], rp: null, rival: 0, sp: 0, iseq: 0 });
    const R = RR(G, 'init', b.id), h = b.hist[b.hist.length - 1];
    if (h && h.rev > 0) {   /* 옛 저장: 지난 매출만큼 학생이 있었다고 보고 이어 간다 */
      tu.px = 1; tu.rep = clamp(b.b || 0.2, 0.05, 0.9);
      for (let i = 1; i < b.own; i++) tu.ins.push(mkIns(G, b, R, 0.5));
      let n = clamp(Math.round(h.rev / feeOf(G, b, null, 'one')), 1, 6 + 8 * tu.ins.length);
      while (n-- > 0) { const s = mkStu(G, b, R); s.mode = 'one'; s.fee = Math.min(feeOf(G, b, s), s.bud); s.m = 1 + Math.floor(R.u() * 4); s.sat = 0.6; s.tch = 0; tu.st.push(s); }
      assign(b); tu.log.push({ d: G.M.day, t: '', m: '지난 장부를 이어받아 학생 명단을 만들었습니다' });
    } else for (let i = 0; i < 3; i++) tu.off.push(offer(G, b, R));
    MM.sbSetOwn(b, 1 + tu.ins.length); return tu; }
  MM.tuEnsure = ensure;

  function offer(G, b, R, o) { const s = mkStu(G, b, R, o); s.mode = b.tu.mode; s.ex = G.M.day + 42; return s; }
  function mkIns(G, b, R, sk) { const tu = b.tu, k = sk != null ? sk : clamp(0.35 + R.u() * 0.5, 0.2, 0.9); return { id: ++tu.iseq, nm: SN[Math.floor(R.u() * SN.length)] + GN[Math.floor(R.u() * GN.length)], sk: +k.toFixed(2), base: rnd(20 + 40 * k) * 1e4, cap: 8, m: 0 }; }
  /* 배정: 사장이 정원까지 맡고, 넘치는 학생은 빈자리가 있는 강사에게 (그룹은 사장 반으로) */
  function assign(b) { const tu = b.tu, own = tu.st.filter(s => s.tch === 0).length, ids = new Set(tu.ins.map(i => i.id)); let free = tu.cap - own;
    for (const s of tu.st) { if (s.tch && !ids.has(s.tch)) s.tch = null; if (s.tch != null) continue; if (free > 0) { s.tch = 0; free--; continue; } const i = tu.ins.find(x => tu.st.filter(y => y.tch === x.id).length < x.cap); s.tch = i ? i.id : 0; } }
  const freeSlots = b => { const tu = b.tu; return Math.max(0, tu.cap - tu.st.filter(s => s.tch === 0).length) + tu.ins.reduce((a, i) => a + Math.max(0, i.cap - tu.st.filter(s => s.tch === i.id).length), 0); };

  /* 사장 시간: 맡은 수업 + 준비 + 강사 관리 · 교육 + 교재 제작 + 이번 달 특강 */
  function hours(b) { const tu = b.tu, mine = tu.st.filter(s => s.tch === 0), ml = Math.min(3, matLv(tu)), pf = 1 - 0.15 * ml, r = { teach: 0, prep: 0, mgmt: 0, mat: MM.TU_MK[tu.mk] || 0, sp: 0 };
    const g = mine.filter(s => s.mode === 'grp').length; r.teach += Math.ceil(g / MM.TU_MODE.grp.g) * MM.TU_MODE.grp.h;
    for (const s of mine) { const m = MM.TU_MODE[s.mode]; if (s.mode !== 'grp') r.teach += m.h * (s.tm >= 12 ? 1.5 : 1); r.prep += m.prep * pf; }
    r.mgmt = tu.ins.length * (3 + 2 * tu.trn); r.trav = mine.filter(s => s.mode !== 'onl').length * (MM.TU_PLACE[tu.place || 'visit'].trav || 0); if (tu.sp) r.sp = 6 + 1.5 * mine.length; r.lec = tu.lec && !tu.lec.live ? 15 : tu.lec && tu.lec.live && tu.lec.upd ? 6 : 0; r.tot = r.teach + r.prep + r.mgmt + r.mat + r.sp + r.trav + r.lec; return r; }
  const matLv = tu => MM.TU_MAT.filter(x => tu.mp >= x).length - 1;
  MM.tuHours = b => (b && b.tu ? hours(b) : null);
  MM.tuLoad = (G, b) => { const tu = ensure(G, b); return tu ? hours(b).tot / HOURS_FT : 0; };

  /* 한 달 손익 (점포 장부로 간다) */
  function money(G, b) { const tu = b.tu, c = cpiOf(G), lost = tu.bo ? 1 : 1 - (tu.eff == null ? 1 : tu.eff), rev = tu.st.reduce((a, s) => a + s.fee * (s.tch === 0 ? 1 - lost : 1), 0), spRev = tu.sp ? tu.st.reduce((a, s) => a + rnd(s.fee * 0.35), 0) : 0;
    const com = tu.st.filter(s => s.tch).reduce((a, s) => a + s.fee * 0.5, 0), base = tu.ins.reduce((a, i) => a + i.base, 0) * c, PL = MM.TU_PLACE[tu.place || 'visit'], room = (PL.rent && tu.place === 'room' ? PL.rent : tu.st.some(s => s.mode === 'grp') ? 30e4 : 0) * c, tool = (tu.place === 'online' ? PL.rent : tu.st.some(s => s.mode === 'onl') ? 5e4 : 0) * c, trn = tu.trn * 10e4 * c * tu.ins.length, rent = T_('tutor').rent * c;
    const sd = tu.side || {}, wb = sd.wb || 0, lec = sd.lec || 0, sideCost = rnd(wb * 0.3 + lec * 0.3);   /* 교재 판매(인쇄비 30%) · 온라인 강의(플랫폼 수수료 30%) — 지난 결산 뒤 팔린 몫 */
    return { rev: rev + spRev + wb + lec, spRev, wb, lec, sideCost, lost: rnd(tu.st.filter(s => s.tch === 0).reduce((a, s) => a + s.fee * lost, 0)), com: rnd(com), base: rnd(base), room: rnd(room + tool), trn: rnd(trn), rent: rnd(rent), cg: 0.03, fixed: rnd(com + base + room + tool + trn + rent + sideCost) }; }
  MM.tuMoney = (G, b) => (ensure(G, b) ? money(G, b) : null);
  MM.tuUnit = function (G, b) { ensure(G, b); const m = money(G, b), n = Math.max(1, b.own), rev = m.rev / n, fixed = m.fixed / n, profit = rev * (1 - m.cg) - fixed; return { rev, cg: m.cg, fixed, profit, margin: profit / Math.max(1, rev), roy: 0 }; };

  /* ═════════ 매달 ═════════ */
  const EXM = [3, 5, 9, 11];   /* 학기 중간 · 기말 (게임 달 기준) */
  function month(G, b, out) { const tu = ensure(G, b), M = G.M, R = RR(G, 'm', b.id, M.day), nm = `「${b.name}」`, LB = MM.sbLabor(G), strain = LB.strain, eff = LB.eff, mi = Math.floor(M.day / 21) % 12, c = cpiOf(G);
    const rp = { d: M.day, inS: 0, outS: 0, ren: 0, gain: 0, n: tu.st.length, ev: [], h: rnd(hours(b).tot), load: Math.round(LB.r * 100), sp: tu.sp, money: money(G, b) }, ev = (t, m, pause) => { rp.ev.push({ t, m }); if (pause || t === 'ok' && /목표|대기/.test(m)) out.push({ t, k: 'life', pause, m: `${nm}: ${m}` }); };
    const ml = matLv(tu), sk = b.sk || 0;
    /* 1. 수업 → 성적 · 만족 · 동기 */
    for (const s of tu.st.slice()) { const ins = s.tch ? tu.ins.find(i => i.id === s.tch) : null, md = MM.TU_MODE[s.mode];
      const tq = ins ? ins.sk * (0.75 + 0.12 * tu.trn) : (0.55 + 0.45 * sk) * (1 - 0.45 * strain) * Math.min(1, 0.4 + 0.6 * eff);
      let g = 5.2 * tq * (0.4 + s.mot) * md.gm * (1 + 0.08 * ml + (tu.lc && ml >= 1 ? 0.08 : 0)) * clamp((100 - s.sc) / 55, 0.15, 1.2) * (s.tm >= 12 ? 1.25 : 1) * (s.mode === 'onl' ? 1 : MM.TU_PLACE[tu.place || 'visit'].gK || 1);
      const abs = R.chance(0.1 * (1.2 - s.mot)); if (abs) g *= 0.55;
      const flat = R.chance(0.1 + 0.18 * (1 - s.mot) + 0.1 * strain); if (flat) g *= 0.15; g += R.n() * 0.8;
      if (tu.sp) g += 2.2 * tq;
      s.sc = +clamp(s.sc + g, 0, 100).toFixed(1); s.m = (s.m || 0) + 1; rp.gain += g; s.fl = flat ? (s.fl || 0) + 1 : 0;
      const over = Math.max(0, s.fee / Math.max(1, s.bud) - 1), exp = 2.2 * (s.dif < 0.5 ? 1 : 0.8);
      const st = clamp(0.5 + (g - exp) * 0.07 + (s.sc >= s.tg ? 0.15 : 0) - over * 0.8 - strain * (s.tch ? 0 : 0.35) - (s.dif - 0.4) * 0.3 + (tu.lc ? 0.04 : 0) - (abs ? 0.03 : 0), 0, 1);
      s.sat = +clamp((s.sat == null ? 0.6 : s.sat) + (st - (s.sat == null ? 0.6 : s.sat)) * 0.35, 0, 1).toFixed(2);
      s.mot = +clamp(s.mot + (g > 3 ? 0.02 : g < 0.8 ? -0.03 : 0) + R.n() * 0.015, 0.1, 0.98).toFixed(2);
      if (s.fl === 2) ev('', `${s.nm}(${s.sub}) 성적이 두 달째 제자리입니다 — 동기 ${Math.round(s.mot * 100)}. ${s.tch ? '담당 강사 교육을 늘리거나 ' : ''}교재 · 특강 · 수업 방식을 바꿔 볼 만합니다`);
      if (s.sat < 0.35 && s.fl >= 2 && R.chance(0.5)) { ev('bad', `${s.nm} 학부모 상담 — "돈 내는 만큼 오르는 게 없다"는 항의가 들어왔습니다`); s.cmp = (s.cmp || 0) + 1; }
      if (!s.hit && s.sc >= s.tg) { const tired = s.tch === 0 && strain > 0.2; s.hit = 1; tu.rep = clamp(tu.rep + 0.02, 0, 1); ev('ok', `${s.nm} 목표 점수 ${s.tg}점 달성 — 입소문이 납니다`); if (!tired && R.chance(0.55)) { tu.off.push(offer(G, b, R, { ref: s.nm })); ev('ok', `${s.nm} 학부모가 친구를 소개했습니다 — 새 문의 1건`); } }
      /* 2. 이탈 · 재등록 */
      let leave = R.chance(clamp(0.01 + (s.tch === 0 ? 0.12 * strain : 0) + Math.max(0, 0.5 - s.sat) * 0.8 + (tu.rival && over > 0 ? 0.05 : 0), 0, 0.6)), why = '만족도가 낮아';
      if (!leave && s.m >= s.dur) { const rn = clamp(s.sat * 0.85 + (s.sc < s.tg ? 0.18 : -0.1) + (tu.lc ? 0.12 : 0) - Math.max(0, feeOf(G, b, s) / s.bud - 1) * 0.8, 0.02, 0.96);
        if (R.chance(rn)) { s.dur += R.pick([3, 6, 6, 12]); rp.ren++; const nf = feeOf(G, b, s); if (nf !== s.fee) { ev('', `${s.nm} 재등록 — 수강료 ${man(s.fee)} → ${man(nf)}원`); s.fee = nf; } if (s.hit) { s.hit = 0; s.tg = rnd(Math.min(99, s.sc + 6 + R.u() * 10)); } }
        else { leave = true; why = s.hit ? '목표를 이루고' : '계약 기간이 끝나'; } }
      if (leave) { tu.st = tu.st.filter(x => x !== s); rp.outS++; ev(why === '만족도가 낮아' ? 'bad' : '', `${s.nm}(${s.gr} ${s.sub}) 수업 종료 — ${why} 그만둡니다`); } }
    rp.gain = tu.st.length ? +(rp.gain / Math.max(1, rp.n)).toFixed(1) : 0;
    /* 과로: 못 한 수업은 환불(다음 달 수강료에서 뺀다). 석 달 넘게 무리하면 탈진 — 한 달 동안 사장 수업이 멈춘다 */
    tu.eff = +eff.toFixed(3); if (tu.bo) tu.bo = 0; tu.ov = strain > 0.2 ? (tu.ov || 0) + 1 : 0;
    if (tu.ov >= 3 && R.chance(0.3)) { tu.bo = 1; tu.ov = 0; tu.bos = (tu.bos || 0) + 1; tu.rep = Math.max(0.02, tu.rep - 0.08); let q = 0; for (const s of tu.st.slice()) if (s.tch === 0) { s.sat = +Math.max(0, s.sat - 0.2).toFixed(2); if (R.chance(0.45)) { tu.st = tu.st.filter(x => x !== s); q++; rp.outS++; } } ev('bad', `몸이 버티지 못했습니다 — 다음 달 사장 수업을 모두 쉬고 수강료를 돌려줍니다. 학생 ${q}명이 다른 선생님에게 갔습니다 (석 달 넘게 업무량 ${Math.round(LB.r * 100)}%)`, 1); }
    else if (strain > 0.2 && tu.ov === 2) ev('bad', `업무량 ${Math.round(LB.r * 100)}% — 수업을 미루고 환불하는 일이 생깁니다. 이대로면 탈진합니다 (정원을 줄이거나 강사 · 그룹 수업으로 나누세요)`, 1);
    /* 3. 강사: 교육 · 독립 */
    for (const i of tu.ins.slice()) { i.m++; i.sk = +clamp(i.sk + (tu.trn ? 0.012 * tu.trn * (0.9 - i.sk) : -0.004), 0.15, 0.92).toFixed(3);
      if (i.sk > 0.6 && R.chance(0.012 + 0.02 * (i.sk - 0.6) * (1 - tu.trn / 2))) { const mine = tu.st.filter(s => s.tch === i.id), go = mine.filter(() => R.chance(0.35)); tu.st = tu.st.filter(s => !go.includes(s)); tu.ins = tu.ins.filter(x => x !== i); rp.outS += go.length; ev('bad', `강사 ${i.nm}이(가) 독립해 자기 과외를 차렸습니다 — 학생 ${go.length}명이 따라갔습니다`, 1); } }
    assign(b);
    /* 4. 경쟁 과외 · 평판 */
    if (tu.rival > 0) { tu.rival--; if (!tu.rival) ev('', '근처 경쟁 과외의 공세가 끝났습니다'); } else if (tu.rep > 0.3 && R.chance(0.025)) { tu.rival = 6; ev('bad', '근처에 경쟁 과외 선생님이 싸게 학생을 모읍니다 — 여섯 달 동안 문의가 줄고 가격에 민감한 학생이 흔들립니다', 1); }
    const avgSat = tu.st.length ? tu.st.reduce((a, s) => a + s.sat, 0) / tu.st.length : 0.5; tu.rep = clamp(tu.rep - 0.03 * strain + (avgSat - 0.55) * 0.03 + 0.0015 * Math.sqrt(tu.st.length) + (b.mkt || 0) * 0.002 - 0.004 - 0.01 * Math.max(0, tu.rep - 0.7), 0.02, 1);   /* 입소문은 만족 · 성과로 쌓이고 저절로 식는다. 높을수록 유지가 어렵다 */
    /* 5. 대기자 → 빈자리 */
    tu.wl = tu.wl.filter(s => s.ex > M.day - 63 && !R.chance(0.12)); while (tu.wl.length && freeSlots(b) > 0) { const s = tu.wl.shift(); join(G, b, s); rp.inS++; ev('ok', `대기자 ${s.nm}(${s.gr} ${s.sub})이(가) 자리가 나서 등록했습니다`); }
    /* 6. 새 문의: 평판 · 마케팅 · 소개 · 온라인 · 가격대 */
    tu.off = tu.off.filter(s => s.ex > M.day);
    const pxK = [1.25, 1, 0.78, 0.55, 0.36][tu.px] * (1 + 0.9 * Math.max(0, tu.rep - 0.4) * tu.px / 4), lam = (0.7 + 3.2 * tu.rep + 0.7 * (b.mkt || 0)) * pxK * (tu.rival ? 0.55 : 1) * (tu.mode === 'onl' ? 1.25 : 1) * (MM.TU_PLACE[tu.place || 'visit'].inK || 1) * (EXM.includes((mi + 1) % 12) ? 1.3 : 1) / (1 + tu.st.length / 45);   /* 한 동네 · 한 이름으로 모을 수 있는 학생에는 한계가 있다 */
    let nOff = 0; for (let k = 0; k < 6; k++) if (R.chance(clamp(lam - k, 0, 1))) nOff++;
    for (let k = 0; k < nOff; k++) { const s = offer(G, b, R); if (tu.aa && fits(G, b, s) && freeSlots(b) > 0) { join(G, b, s); rp.inS++; } else if (freeSlots(b) <= 0 && tu.rep >= 0.35 && s.bud >= feeOf(G, b, s) * 0.95 && tu.wl.length < 12) { tu.wl.push(s); } else tu.off.push(s); }
    if (tu.off.length > 8) tu.off.splice(0, tu.off.length - 8);
    if (tu.wl.length >= 3 && !tu.wlw) { tu.wlw = 1; ev('ok', `대기자 ${tu.wl.length}명 — 자리가 모자랄 만큼 찾는 사람이 많습니다. 수강료를 올리거나 강사를 쓸 때입니다`); } else if (tu.wl.length < 2) tu.wlw = 0;
    /* 피로 누적 (창업자 결정 2026-12-06): 70% 이하 여유(실력이 는다) · 70~100% 안정 · 100~135% 수익↑ 피로 누적 · 135~170% 품질 저하 · 170%↑ 해지 · 평판 하락 · 탈진. 피로는 사람 한 명의 것이라 모든 사업이 같이 쓴다(MM.sbFatigue, HEALTH · CAREER가 이어받을 자리) */
    const fat = MM.sbFatigue ? MM.sbFatigue(G) : 0; if (LB.r <= 0.7) b.sk = Math.min(1, (b.sk || 0) + 0.004);
    if (fat > 0.55) { for (const s of tu.st) if (s.tch === 0) s.sat = +Math.max(0, s.sat - 0.04 * (fat - 0.4)).toFixed(2); if (!tu.fatW) { tu.fatW = 1; ev('bad', `피로가 쌓였습니다 (${Math.round(fat * 100)}) — 수업 집중력이 떨어져 학생 만족이 매달 조금씩 내려갑니다. 업무량을 100% 밑으로 낮추면 회복합니다`, 1); } } else if (fat < 0.3) tu.fatW = 0;
    if (LB.r > 1.7 && R.chance(0.25)) { const vic = tu.st.filter(s => s.tch === 0).sort((x, y) => x.sat - y.sat)[0]; if (vic) { tu.st = tu.st.filter(x => x !== vic); rp.outS++; tu.rep = clamp(tu.rep - 0.02, 0.02, 1); ev('bad', `업무량 ${Math.round(LB.r * 100)}% — ${vic.nm} 학부모가 수업이 자꾸 밀린다며 계약을 해지했습니다`); } }
    /* 노동시간 대비 생산성: 교재 판매 · 온라인 강의 (만들어 두면 수업 시간 없이 팔린다) */
    const lv = matLv(tu); tu.side = { wb: 0, lec: 0 };
    if (tu.ms && lv >= 1) { const ext = Math.max(0, rnd((2 + 25 * tu.rep) * lv * (0.7 + R.u() * 0.6))), own = tu.st.length; tu.side.wb = rnd((ext * 18e3 + own * 12e3) * c / 1e3) * 1e3; rp.wb = ext + own; }
    if (tu.lec) { const L = tu.lec; if (!L.live) { L.h += 15 * Math.min(1, LB.eff); if (L.h >= L.need) { L.live = 1; L.fresh = 1; L.q = +clamp(0.45 + 0.4 * sk + 0.05 * lv, 0.2, 0.98).toFixed(2); ev('ok', `온라인 강의 「${L.nm}」 공개 — 품질 ${Math.round(L.q * 100)}. 이제 수업하지 않아도 수강생이 들어옵니다`, 1); } }
      else { if (L.upd) { L.fresh = Math.min(1, L.fresh + 0.5); L.upd = 0; ev('', `「${L.nm}」 강의를 업데이트했습니다 — 다시 노출됩니다`); } L.fresh = Math.max(0.25, L.fresh * 0.975); const n = Math.max(0, rnd((2 + 30 * tu.rep) * L.q * L.fresh * (0.7 + R.u() * 0.6))); L.n = (L.n || 0) + n; L.last = n; tu.side.lec = rnd(n * 90e3 * c / 1e3) * 1e3; rp.lec = n; } }
    /* 7. 시험 기간 · 특강 · 교재 */
    if (tu.sp) tu.sp = 0;
    if (EXM.includes((mi + 1) % 12) && tu.st.length) { if (tu.ex) { tu.sp = 1; ev('', '다음 달은 시험 기간 — 특강을 엽니다 (수강료 35% 추가 · 사장 시간 증가 · 성적 효과)'); } else { for (const s of tu.st) if (s.mot > 0.6) s.sat = +Math.max(0, s.sat - 0.05).toFixed(2); ev('', '시험 기간 보강 요청이 들어왔지만 특강을 열지 않았습니다 — 의욕 있는 학생들의 만족이 조금 떨어집니다'); } }
    const lv0 = matLv(tu); tu.mp += MM.TU_MK[tu.mk] || 0; const lv1 = matLv(tu); if (lv1 > lv0) ev('ok', `자체 교재 ${lv1}단계 완성 — 준비 시간이 줄고 수업 효과가 오릅니다${lv1 >= 1 ? '. 장기 커리큘럼을 운영할 수 있습니다' : ''}`);
    /* 8. 강사 후보 (매 분기 새로) */
    if (!tu.cand.length || Math.floor(M.day / 21) % 3 === 0) tu.cand = [0, 1, 2].map(() => mkIns(G, b, R));
    MM.sbSetOwn(b, 1 + tu.ins.length); tu.rp = rp; tu.log = tu.log.concat(rp.ev.map(e => ({ d: M.day, t: e.t, m: e.m }))).slice(-40); }
  function fits(G, b, s) { return s.bud >= feeOf(G, b, s) && s.dif <= 0.65; }
  function join(G, b, s, fee) { const tu = b.tu; s.fee = fee || feeOf(G, b, s); s.m = 0; s.sat = 0.6; s.tch = null; delete s.ex; tu.st.push(s); assign(b); MM.sbSetOwn(b, 1 + tu.ins.length); }

  /* 프랜차이즈 과잉 모집 자동 중단 (창업자 결정 §10): 가맹점 이익률이 7% 밑으로 내려가면 경고하고 모집을 멈춘다. 12% 넘게 회복하면 다시 연다. 끌 수 있다 (b.fz.na) */
  function fzGuard(G, b, out) { const f = b.fz; if (!f || f.na || b.cid) return; const m = MM.sbUnit(G, b, true).margin;
    if (!f.stop && m < 0.07 && b.fr > 0) { f.stop = 1; f.as = 1; f.asN = (f.asN || 0) + 1; out.push({ t: 'bad', k: 'life', pause: 1, m: `「${b.name}」: 가맹점 한 곳 이익률이 ${Math.round(m * 100)}%까지 내려왔습니다 — 점포가 너무 많아 서로 손님을 나누고 있어 신규 가맹 모집을 자동으로 멈췄습니다. 이익률이 12%를 넘으면 다시 엽니다 (가맹사업 칸에서 끌 수 있음)` }); }
    else if (f.stop && f.as && m > 0.12) { f.stop = 0; f.as = 0; out.push({ t: 'ok', k: 'life', m: `「${b.name}」: 가맹점 이익률이 ${Math.round(m * 100)}%로 회복해 신규 모집을 다시 엽니다` }); } }

  /* ═════════ 점포 엔진 연결 ═════════ */
  const adv0 = MM.advance; MM.advance = function (G) { const res = adv0(G), S = G.P.sb; if (!S || !S.lab || S.lab.d !== G.M.day || S.tuD === G.M.day) return res; S.tuD = G.M.day; const out = []; { const r = MM.sbLabor(G).r; S.fat = +clamp((S.fat || 0) + (r > 1 ? (r - 1) * 0.15 : r <= 0.7 ? -0.1 : -0.04), 0, 1).toFixed(3); }   /* 사장 한 사람의 피로 — 모든 1인 사업 공통 */
    for (const b of S.brands) { if (isTu(b)) month(G, b, out); fzGuard(G, b, out); }
    if (out.length) { res.out.push(...out); G.P.alerts = G.P.alerts.concat(out.map(e => ({ d: G.M.day, t: e.t, m: e.m }))).slice(-40); if (out.some(e => e.pause)) res.pause = true; } return res; };
  const found0 = MM.sbFound; MM.sbFound = function (G, k, ...a) { const r = found0(G, k, ...a); if (r.ok && k === 'tutor') { const b = G.P.sb.brands[G.P.sb.brands.length - 1]; ensure(G, b); const o = a[3]; if (o && MM.TU_PLACE[o.place]) b.tu.place = o.place; r.msg = `개인 과외 「${b.name}」 시작 — ${MM.TU_PLACE[b.tu.place].ko}. 교재 · 준비물에 ${Math.round(MM.SB_TYPES.find(t => t.k === 'tutor').capex * (G.P.sb.cpi || 1) / 1e4)}만원을 썼고, 첫 문의 3건이 들어와 있습니다`; } return r; };
  /* 과외에서 '직영점 +1/−1'은 강사 고용 · 해고다 (옛 화면 · 시험 호환) */
  const open0 = MM.sbOpen; MM.sbOpen = function (G, id, n, reg) { const b = G.P.sb && G.P.sb.brands.find(x => x.id === +id); if (!isTu(b)) return open0(G, id, n, reg); ensure(G, b); let r = no('강사 후보가 없습니다.'), k = 0; for (let i = 0; i < (n | 0 || 1); i++) { if (!b.tu.cand.length) b.tu.cand = [mkIns(G, b, RR(G, 'c', b.id, G.M.day, i))]; r = MM.tuHire(G, id, b.tu.cand[0].id); if (!r.ok) break; k++; } return k ? ok(`강사 ${k}명을 고용했습니다`) : r; };
  const shut0 = MM.sbShut; MM.sbShut = function (G, id, n, reg) { const b = G.P.sb && G.P.sb.brands.find(x => x.id === +id); if (!isTu(b)) return shut0(G, id, n, reg); ensure(G, b); const i = b.tu.ins[b.tu.ins.length - 1]; return i ? MM.tuFire(G, id, i.id) : no('강사가 없습니다.'); };
  const fr0 = MM.sbFranchise; MM.sbFranchise = function (G, id, plan) { const b = G.P.sb && G.P.sb.brands.find(x => x.id === +id); if (isTu(b)) return no('과외는 가맹사업 대신 강사를 늘려 학원 · 교육 법인으로 키웁니다.'); return fr0(G, id, plan); };
  const set0 = MM.sbSet; MM.sbSet = function (G, id, o) { const b = G.P.sb && G.P.sb.brands.find(x => x.id === +id); if (o && o.na != null) { if (!b || !b.fz) return no('가맹사업을 하지 않는 브랜드입니다.'); if (MM.sbCanRun && !MM.sbCanRun(G, b)) return no('경영권이 없는 브랜드입니다.'); b.fz.na = +o.na ? 1 : 0; if (b.fz.na) b.fz.as = 0; return ok(b.fz.na ? '과잉 모집 자동 중단을 껐습니다 — 모집은 직접 관리합니다' : '가맹점 이익률이 7% 밑으로 내려가면 모집을 자동으로 멈춥니다'); }
    const r = set0(G, id, o); if (r.ok && o && o.stop != null && b && b.fz) b.fz.as = 0; return r; };
  const aud0 = MM.sbAudit; MM.sbAudit = function (G) { const e = aud0(G); for (const b of (G.P.sb ? G.P.sb.brands : [])) { const tu = b.tu; if (!tu) continue;
      if (b.own !== 1 + tu.ins.length) e.push(`과외 「${b.name}」: 인원 ${b.own} ≠ 1 + 강사 ${tu.ins.length}`);
      for (const s of tu.st) { if (!isFinite(s.fee) || s.fee <= 0 || !isFinite(s.sc) || s.sc < 0 || s.sc > 100) e.push(`과외 「${b.name}」: 학생 ${s.nm} 값 이상`); if (s.tch && !tu.ins.some(i => i.id === s.tch)) e.push(`과외 「${b.name}」: 없는 강사에게 배정된 학생 ${s.nm}`); }
      if (tu.st.filter(s => s.tch === 0).length > Math.max(tu.cap, 0) + 0) e.push(`과외 「${b.name}」: 사장 정원 초과`);
      for (const i of tu.ins) if (tu.st.filter(s => s.tch === i.id).length > i.cap) e.push(`과외 「${b.name}」: 강사 ${i.nm} 정원 초과`); } return e; };

  /* ═════════ 플레이어 행동 ═════════ */
  const getB = (G, id) => { const b = G.P.sb && G.P.sb.brands.find(x => x.id === +id); if (!isTu(b)) return null; if (MM.sbCanRun && !MM.sbCanRun(G, b)) return null; ensure(G, b); return b; };
  MM.tuOffer = function (G, id, sid, act) { const b = getB(G, id); if (!b) return no('과외 브랜드가 아닙니다.'); const tu = b.tu, s = tu.off.find(x => x.id === +sid) || tu.wl.find(x => x.id === +sid); if (!s) return no('이미 지나간 문의입니다.');
    const drop = () => { tu.off = tu.off.filter(x => x !== s); tu.wl = tu.wl.filter(x => x !== s); };
    if (act === 'no') { drop(); return ok(`${s.nm} 문의를 거절했습니다`); }
    if (act === 'wait') { if (tu.wl.length >= 12) return no('대기자 명단이 가득 찼습니다.'); drop(); s.ex = G.M.day; tu.wl.push(s); return ok(`${s.nm}을(를) 대기자 명단에 올렸습니다 — 자리가 나면 자동으로 등록합니다`); }
    if (freeSlots(b) <= 0) return no('자리가 없습니다 — 정원을 늘리거나 강사를 쓰거나 대기자로 올리세요.');
    const full = feeOf(G, b, s), fee = act === 'disc' ? Math.min(full, s.bud) : full; if (act !== 'disc' && s.bud < full * 0.9) return no(`예산이 ${man(s.bud)}원이라 정가 ${man(full)}원으로는 오지 않습니다 — 할인해 받거나 거절하세요.`);
    drop(); join(G, b, s, fee); return ok(`${s.nm}(${s.gr} ${s.sub}) 등록 — 월 ${man(fee)}원${fee < full ? ' (할인)' : ''}`); };
  MM.tuSet = function (G, id, o) { const b = getB(G, id); if (!b) return no('과외 브랜드가 아닙니다.'); const tu = b.tu;
    if (o.px != null) { const p = clamp(+o.px | 0, 0, 4); if (p > 2 && tu.rep < [0, 0, 0, 0.35, 0.6][p]) return no(`「${MM.TU_PX[p].ko}」 수강료는 평판 ${Math.round([0, 0, 0, 0.35, 0.6][p] * 100)} 이상부터 받을 수 있습니다 (지금 ${Math.round(tu.rep * 100)}).`); tu.px = p; }
    if (o.cap != null) { tu.cap = clamp(+o.cap | 0, 0, 16); const mine = tu.st.filter(s => s.tch === 0); for (const s of mine.slice(tu.cap)) s.tch = null; assign(b); const over = tu.st.filter(s => s.tch === 0).length - tu.cap; if (over > 0) { tu.cap += over; return no('맡길 강사가 없어 정원을 그만큼 줄일 수 없습니다.'); } }
    for (const k of ['ex', 'aa', 'trn', 'mk']) if (o[k] != null) tu[k] = clamp(+o[k] | 0, 0, k === 'trn' || k === 'mk' ? 2 : 1);
    if (o.lc != null) { if (+o.lc && matLv(tu) < 1) return no('장기 커리큘럼은 자체 교재 1단계부터 운영할 수 있습니다.'); tu.lc = +o.lc ? 1 : 0; }
    if (o.ms != null) { if (+o.ms && matLv(tu) < 1) return no('교재 판매는 자체 교재 1단계부터 할 수 있습니다.'); tu.ms = +o.ms ? 1 : 0; return ok(tu.ms ? '교재 판매 시작 — 내 학생에게 팔고 서점 · 온라인에서도 팔립니다 (인쇄비 30%)' : '교재 판매 중단'); }
    if (o.lec != null) { if (tu.lec && tu.lec.live) { tu.lec.upd = 1; return ok('다음 달 강의를 업데이트합니다 (6시간)'); } if (tu.lec) return no('강의를 찍고 있습니다.'); if (matLv(tu) < 1) return no('온라인 강의는 자체 교재 1단계부터 만들 수 있습니다.'); tu.lec = { nm: `${b.name} 핵심 강의`, h: 0, need: 60, live: 0 }; return ok('온라인 강의 촬영 시작 — 월 15시간씩 60시간을 찍으면 공개합니다. 공개 뒤엔 수업 시간 없이 팔립니다 (수수료 30%)'); }
    if (o.mode && MM.TU_MODE[o.mode]) tu.mode = o.mode;
    if (o.place != null) { if (!MM.TU_PLACE[o.place]) return no('알 수 없는 수업 장소'); tu.place = o.place; return ok(`수업 장소: ${MM.TU_PLACE[o.place].ko} — ${MM.TU_PLACE[o.place].d}`); }
    if (o.sp != null) { if (+o.sp && !tu.st.length) return no('학생이 없습니다.'); tu.sp = +o.sp ? 1 : 0; }
    return ok('설정을 바꿨습니다'); };
  MM.tuStu = function (G, id, sid, act, v) { const b = getB(G, id); if (!b) return no('과외 브랜드가 아닙니다.'); const tu = b.tu, s = tu.st.find(x => x.id === +sid); if (!s) return no('학생을 찾을 수 없습니다.');
    if (act === 'mode') { if (!MM.TU_MODE[v] || v === s.mode) return no('같은 방식입니다.'); const nf = feeOf(G, b, s, v); s.mode = v; s.fee = nf; s.sat = +Math.max(0, s.sat - 0.04).toFixed(2); return ok(`${s.nm}: ${MM.TU_MODE[v].ko} 수업으로 바꿨습니다 — 월 ${man(nf)}원`); }
    if (act === 'drop') { tu.st = tu.st.filter(x => x !== s); assign(b); return ok(`${s.nm} 수업을 정리했습니다`); }
    if (act === 'tch') { const t = +v; if (t && !tu.ins.some(i => i.id === t)) return no('강사를 찾을 수 없습니다.'); const cnt = tu.st.filter(x => x.tch === t && x !== s).length; if (cnt >= (t ? tu.ins.find(i => i.id === t).cap : tu.cap)) return no('그 선생님은 정원이 찼습니다.'); s.tch = t; return ok(`${s.nm} 담당을 바꿨습니다`); }
    return no('알 수 없는 행동'); };
  MM.tuHire = function (G, id, cid) { const b = getB(G, id); if (!b) return no('과외 브랜드가 아닙니다.'); const tu = b.tu, c = tu.cand.find(x => x.id === +cid); if (!c) return no('후보를 찾을 수 없습니다.'); if (tu.ins.length >= 39) return no('강사는 39명까지입니다.');
    tu.cand = tu.cand.filter(x => x !== c); tu.ins.push(c); assign(b); MM.sbSetOwn(b, 1 + tu.ins.length); return ok(`강사 ${c.nm}(실력 ${Math.round(c.sk * 100)}) 고용 — 기본급 월 ${man(c.base * cpiOf(G))}원 + 맡은 학생 수강료의 50%`); };
  MM.tuFire = function (G, id, iid) { const b = getB(G, id); if (!b) return no('과외 브랜드가 아닙니다.'); const tu = b.tu, i = tu.ins.find(x => x.id === +iid); if (!i) return no('강사를 찾을 수 없습니다.');
    tu.ins = tu.ins.filter(x => x !== i); for (const s of tu.st) if (s.tch === i.id) s.tch = null; assign(b); let lost = 0; for (const s of tu.st.slice()) { const mine = tu.st.filter(x => x.tch === 0).length; if (s.tch === 0 && mine > tu.cap) { tu.st = tu.st.filter(x => x !== s); lost++; } } MM.sbSetOwn(b, 1 + tu.ins.length);
    return ok(`강사 ${i.nm}을(를) 내보냈습니다${lost ? ` — 맡을 사람이 없어 학생 ${lost}명이 그만뒀습니다` : ''}`); };
  MM.tuStage = function (b) { const tu = b.tu; if (!tu) return { i: 0, ko: '개인 과외' }; const n = tu.st.length, g = tu.st.filter(s => s.mode === 'grp').length;
    if (b.corp) return { i: 5, ko: '교육 법인' }; if (tu.ins.length >= 3 && n >= 30) return { i: 4, ko: '학원급' }; if (tu.ins.length) return { i: 3, ko: '강사 고용' }; if (g >= 4) return { i: 2, ko: '그룹 수업' }; if (tu.px >= 3 && tu.rep >= 0.5) return { i: 1, ko: '고액 전문 과외' }; return { i: 0, ko: '개인 과외' }; };
  MM.TU_STAGES = ['개인 과외', '고액 전문 과외', '그룹 수업', '강사 고용', '학원급', '교육 법인'];
  MM.sbFatigue = G => (G.P.sb && G.P.sb.fat) || 0;   /* 0~1. HEALTH · CAREER 세션이 체력 · 스트레스로 이어받을 공용 값 */
  MM.sbFatigueBand = r => (r <= 0.7 ? { k: 0, ko: '여유 — 실력이 는다' } : r <= 1 ? { k: 1, ko: '안정' } : r <= 1.35 ? { k: 2, ko: '수익↑ · 피로 누적' } : r <= 1.7 ? { k: 3, ko: '품질 저하' } : { k: 4, ko: '해지 · 평판 하락 · 탈진 위험' });
  (MM.SOLO_U = MM.SOLO_U || {}).tutor = MM.tuUnit; (MM.SOLO_L = MM.SOLO_L || {}).tutor = MM.tuLoad;
  MM.tuFee = (G, b, s, mode) => feeOf(G, b, s, mode); MM.tuFree = freeSlots; MM.tuMatLv = matLv;
})(typeof window !== 'undefined' ? window : globalThis);
