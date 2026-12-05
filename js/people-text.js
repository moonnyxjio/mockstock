/* MARKET MASTERS — HUMAN FACTOR H1 문자열 (한국어). 엔진(js/people.js)과 화면(js/ui-hf.js)은 여기 키만 쓴다 — 영어판은 이 파일만 바꾼다.
   대사가 아니다. 인물 등록소의 분류 이름 · 연대기 문장 틀만 있다. 공식 대화 원고는 docs/content/conv-volNN.md(GPT)로 들어온다. */
(function (root) {
  const MM = (root.MM = root.MM || {});
  /* 조사: 받침에 따라 (으)로 · 을/를 */
  const last = w => { const c = String(w).charCodeAt(String(w).length - 1); return c >= 0xac00 && c <= 0xd7a3 ? (c - 0xac00) % 28 : -1; };
  const ro = w => w + (last(w) > 0 && last(w) !== 8 ? '으로' : '로'), jo = (w, a, b) => w + (last(w) > 0 ? a : b);
  MM.HF_TXT = {
    me: '나',
    role: { player: '창립자', rival: '투자자', exec: '임원', prof: '교수', staff: '비서실 직원', cio: '운용 책임자', founder: '창업자', free: '구직 중', none: '소속 없음' },
    st: { active: '활동 중', left: '업계를 떠남', retired: '은퇴', lost: '소식 끊김', dead: '사망' },
    org: { office: '개인 비서실', fo: '패밀리오피스', market: '인재 시장', league: '투자 리그' },
    /* 성격 축 — 0~1 */
    pers: { amb: '야망', indep: '독립심', comp: '경쟁심', risk: '위험 선호', loyal: '의리', money: '돈 욕심', social: '사교성' },
    goal: { wealth: '큰돈을 버는 것', mastery: '자기 분야의 정점', founder: '언젠가 내 회사', stability: '오래 다닐 자리', fame: '이름을 남기는 것' },
    val: { achieve: '성취', wealth: '부', freedom: '자유', family: '가족', honor: '명예', knowledge: '배움', stability: '안정', fun: '재미', duty: '책임', craft: '장인 정신' },
    likes: { golf: '골프', hiking: '등산', wine: '와인', ramen: '라면', coffee: '커피', baseball: '야구', fishing: '낚시', art: '미술 전시', classic: '클래식 음악', game: '게임', cook: '요리', travel: '여행', camp: '캠핑', book: '독서', run: '달리기', cat: '고양이', dog: '강아지', car: '자동차', watch: '시계', tea: '차', movie: '영화', chess: '바둑 · 체스', garden: '텃밭', karaoke: '노래방' },
    habit: { early: '새벽에 일어난다', night: '밤에 일한다', memo: '뭐든 적어 둔다', late: '약속에 늦는다', phone: '답장이 빠르다', walk: '생각할 때 걷는다', clean: '책상이 늘 깨끗하다', snack: '서랍에 간식이 있다', list: '할 일 목록을 만든다', silence: '말수가 적다', humor: '농담으로 말을 꺼낸다', brag: '자기 자랑을 숨기지 못한다' },
    /* 의사결정 성향 — 성격에서 계산 */
    dec: { bold: '빠르게 정하고 크게 건다', steady: '확인하고 움직인다', solo: '혼자 정한다', team: '의견을 모아 정한다' },
    /* 관계 종류 */
    tie: { boss: '고용 관계', col: '동료', mentor: '스승 · 제자', rival: '경쟁자', alma: '모교 · 후원', acq: '지인' },
    tieEnd: { boss: '예전 고용 관계', col: '예전 동료' },
    /* 관계 지표 — 명세 2장의 열 가지 */
    dim: { like: '호감', close: '친밀', trust: '신뢰', resp: '존경', love: '애정', riv: '경쟁심', envy: '질투', stake: '이해관계', val: '가치관 일치', conf: '갈등' },
    /* 연대기 문장 틀 */
    car: {
      first: (n, t) => (n ? `${n} ${t || ''}`.trim() : '기록 시작'), join: (n, t) => `${n}${t ? ' ' + ro(t) : '에'} 합류`, leave: (n, t, x) => `${jo(n, '을', '를')} 떠남${x ? ' — ' + x : ''}`, title: (n, t) => `${n} 직책 변경 — ${t}`,
      owner: (n, t, x) => `${n} — ${x}`, found: n => `${n} 창업`, retire: (n, t, x) => `${n ? n + ' ' : ''}은퇴${x && !/^(정년 )?은퇴$/.test(x) ? ' — ' + x : ''}`, lost: () => '소식이 끊김', out: (n, t, x) => `업계를 떠남${x ? ' — ' + x : ''}`
    },
    mem: {
      met: () => '처음 알게 됨', join_me: (n, t) => `${n}에 ${t ? ro(t) + ' ' : ''}합류`, left_me: (n, t, x, y) => `${n ? jo(n, '을', '를') + ' ' : ''}떠남${y != null ? ` (함께한 ${y}년)` : ''}${x ? ' — ' + x : ''}`,
      alma: n => `${n} 졸업 — 내가 세운 대학`, mentor: n => `${n} 교수의 지도를 받음`, found: n => `${n} 창업`, retire: () => '은퇴', rival_co: (n, t, x) => `${x}의 ${ro(n)} 옮김`, optx: n => `${n} 스톡옵션 행사`, rejoin_me: (n, t) => `${n}에 ${t ? ro(t) + ' ' : ''}복귀`
    },
    owner: { mine: '내 회사가 됨', other: '주인이 바뀜' },
    wealth: { untracked: '개인 저축은 아직 추적하지 않습니다 (H2)', fin: '금융자산', biz: '회사 지분', eq: '임직원 주식', income: '연 소득' },
    ui: {
      title: 'PEOPLE', sub: '공통 인물 등록소 — 한 사람은 직업이 바뀌어도 같은 사람입니다',
      tabs: { mine: '내 사람', ex: '거쳐 간 사람', rival: '라이벌', world: '업계 인물', all: '전체' },
      empty: '아직 기록된 사람이 없습니다.', none: '없음', hidden: '조사하지 않아 알 수 없음', canon: '공식 원고 기준',
      sec: { life: '인생 기록', pers: '성격 · 가치관', money: '재산 · 소득', ties: '관계', mem: '나와의 기억', talk: '대화 기억' },
      age: a => `${a}세`, born: y => `${y}년생`, since: y => `${y}년째`, cnt: n => `${n}명`
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
