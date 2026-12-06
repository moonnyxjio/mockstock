/* MARKET MASTERS — HUMAN FACTOR H1 문자열 (한국어). 엔진(js/people.js)과 화면(js/ui-hf.js)은 여기 키만 쓴다 — 영어판은 이 파일만 바꾼다.
   대사가 아니다. 인물 등록소의 분류 이름 · 연대기 문장 틀만 있다. 공식 대화 원고는 docs/content/conv-volNN.md(GPT)로 들어온다. */
(function (root) {
  const MM = (root.MM = root.MM || {});
  /* 조사: 받침에 따라 (으)로 · 을/를 */
  const last = w => { const c = String(w).charCodeAt(String(w).length - 1); return c >= 0xac00 && c <= 0xd7a3 ? (c - 0xac00) % 28 : -1; };
  const ro = w => w + (last(w) > 0 && last(w) !== 8 ? '으로' : '로'), jo = (w, a, b) => w + (last(w) > 0 ? a : b);
  const won = v => { const a = Math.abs(v), sg = v < 0 ? '-' : ''; return sg + (a >= 1e12 ? +(a / 1e12).toFixed(a >= 1e13 ? 0 : 1) + '조' : a >= 1e8 ? (+(a / 1e8).toFixed(a >= 1e10 ? 0 : 1)).toLocaleString('ko-KR') + '억' : Math.round(a / 1e4).toLocaleString('ko-KR') + '만') + ' 원'; };
  const HOBBY = { golf: '골프를 치고 왔다', hiking: '산에 다녀왔다', wine: '좋은 와인을 한 병 땄다', ramen: '새 라면집을 찾아냈다', coffee: '단골 카페에 한참 앉아 있었다', baseball: '야구장에 다녀왔다', fishing: '주말에 낚시를 다녀왔다', art: '전시를 보고 왔다', classic: '연주회에 다녀왔다', game: '밤새 게임을 했다', cook: '새 요리에 도전했다', travel: '짧은 여행을 다녀왔다', camp: '캠핑을 다녀왔다', book: '책 한 권을 다 읽었다', run: '아침마다 달리고 있다', cat: '고양이와 주말을 보냈다', dog: '강아지와 오래 산책했다', car: '차를 손봤다', watch: '시계 매장을 구경했다', tea: '새 차를 우려 마셨다', movie: '영화를 보고 왔다', chess: '바둑 한 판을 길게 뒀다', garden: '텃밭을 가꿨다', karaoke: '노래방에서 목이 쉬었다' };
  MM.HF_TXT = {
    me: '나', won,
    role: { player: '창립자', rival: '투자자', exec: '임원', prof: '교수', staff: '비서실 직원', cio: '운용 책임자', founder: '창업자', free: '구직 중', none: '소속 없음' },
    st: { active: '활동 중', left: '업계를 떠남', retired: '은퇴', lost: '소식 끊김', dead: '사망' },
    org: { office: '개인 비서실', fo: '패밀리오피스', market: '인재 시장', league: '투자 리그' },
    /* 성격 축 — 0~1 */
    pers: { amb: '야망', indep: '독립심', comp: '경쟁심', risk: '위험 선호', loyal: '의리', money: '돈 욕심', social: '사교성' },
    goal: { wealth: '큰돈을 버는 것', mastery: '자기 분야의 정점', founder: '언젠가 내 회사', stability: '오래 다닐 자리', fame: '이름을 남기는 것' },
    val: { achieve: '성취', wealth: '부', freedom: '자유', family: '가족', honor: '명예', knowledge: '배움', stability: '안정', fun: '재미', duty: '책임', craft: '장인 정신' },
    likes: { golf: '골프', hiking: '등산', wine: '와인', ramen: '라면', coffee: '커피', baseball: '야구', fishing: '낚시', art: '미술 전시', classic: '클래식 음악', game: '게임', cook: '요리', travel: '여행', camp: '캠핑', book: '독서', run: '달리기', cat: '고양이', dog: '강아지', car: '자동차', watch: '시계', tea: '차', movie: '영화', chess: '바둑 · 체스', garden: '텃밭', karaoke: '노래방' },
    habit: { early: '새벽에 일어난다', night: '밤에 일한다', memo: '뭐든 적어 둔다', late: '약속에 늦는다', phone: '답장이 빠르다', walk: '생각할 때 걷는다', clean: '책상이 늘 깨끗하다', snack: '서랍에 간식이 있다', list: '할 일 목록을 만든다', silence: '말수가 적다', humor: '농담으로 말을 꺼낸다', brag: '자기 자랑을 숨기지 못한다' },
    /* 확장 성격 — [높을 때, 낮을 때] 한마디. 0.72 이상 · 0.28 이하일 때만 보인다 */
    trait: { amb: ['야망이 크다', '욕심이 없다'], indep: ['제 길을 간다', '남과 맞춰 간다'], comp: ['지는 걸 못 참는다', '승부에 무심하다'], risk: ['크게 건다', '돌다리도 두드린다'], loyal: ['의리가 있다', '떠날 때를 잰다'], money: ['돈 욕심이 많다', '돈에 무심하다'], social: ['사람을 좋아한다', '혼자가 편하다'],
      pride: ['자존심이 세다', '자존심을 내세우지 않는다'], recog: ['인정받고 싶어 한다', '남의 평가에 무심하다'], envy: ['질투가 많다', '남 잘되는 걸 배 아파하지 않는다'], impulse: ['충동적이다', '신중하다'], patience: ['참을성이 있다', '참을성이 없다'], thrift: ['아껴 쓴다', '씀씀이가 크다'],
      humor: ['농담을 잘한다', '진지하다'], duty: ['책임감이 강하다', '책임을 가볍게 여긴다'], gener: ['잘 베푼다', '인색하다'], show: ['과시를 좋아한다', '티 내지 않는다'], resil: ['넘어져도 다시 일어난다', '실패를 오래 끌어안는다'] },
    px: { pride: '자존심', recog: '인정 욕구', envy: '질투 성향', impulse: '충동성', patience: '인내심', thrift: '절제력', humor: '유머', duty: '책임감', gener: '관대함', show: '과시욕', resil: '회복력' },
    cope: { work: '힘들면 일에 파묻힌다', hide: '힘들면 연락을 끊는다', talk: '힘들면 주변에 털어놓는다', joke: '힘들어도 농담으로 넘긴다', blame: '힘들면 남 탓을 한다', plan: '힘들면 계획부터 다시 짠다', hobby: '힘들면 취미로 도망간다' },
    /* 근황 한 줄 */
    now: { hobby: x => HOBBY[x] || '쉬었다', splurge: x => `${({ golf: '골프 장비', hiking: '등산 장비', wine: '와인', fishing: '낚시 장비', art: '미술품', classic: '오디오', game: '게임기', cook: '주방', travel: '여행', camp: '캠핑 장비', book: '책', car: '자동차', watch: '시계', garden: '정원', cat: '고양이', dog: '강아지' })[x] || '취미'}에 큰돈을 썼다`, raise: x => `연봉이 ${x}% 올랐다`, job: x => `${x}에서 일을 시작했다`, found: x => `${x}을(를) 차렸다`.replace(/([가-힣])을\(를\)/, (m, c) => c + ((c.charCodeAt(0) - 0xac00) % 28 ? '을' : '를')),
      unemp: () => '일자리를 잃었다', newjob: () => '다른 곳에 새 자리를 잡았다', retire: () => '은퇴했다', invest: () => '투자를 시작했다', panic: () => '폭락장에 주식을 던졌다', dip: () => '폭락장에 주식을 더 샀다', debt: () => '빚을 지기 시작했다', paid: () => '빚을 다 갚았다', tight: () => '살림이 빠듯해졌다',
      distress: () => '빚에 쫓기고 있다', bankrupt: () => '개인 파산을 했다', recover: () => '다시 일어섰다', ms: x => `재산이 ${won(x)}을 넘었다`, qret: x => `지난 분기 수익률 ${x > 0 ? '+' : ''}${x}%`, peak: x => `순자산이 ${won(x)}으로 늘었다` },
    econ: { band: { rich: '넉넉하다', ok: '안정적이다', tight: '빠듯하다', debt: '빚이 있다', hard: '빚에 쫓긴다', bk: '파산 상태' }, ext: '게임 밖 회사에 다닌다', nojob: '지금은 수입이 없다', frozen: '소식이 끊겨 알 수 없다', founder: '가진 것을 회사에 걸었다 — 창업 뒤의 살림은 아직 따라가지 못합니다', private: '자세한 살림은 속을 터놓는 사이가 되어야 압니다',
      cash: '예금', inv: '주식(시장 지수)', debt: '빚', nw: '개인 재산', income: '연봉', tax: '세금(연)', spend: '생활비(연)', save: '저축률', peak: '역대 최고', bk: n => `파산 ${n}번` },
    level: ['모르는 사람', '아는 사이', '가까운 사이', '속을 터놓는 사이'],
    /* 관계를 한두 문장으로 — 그 사람이 나를 어떻게 여기는가 */
    relSay: (d, c) => { const o = []; if (c && c.mine && c.yrs >= 3) o.push(`${c.yrs}년을 함께 일했습니다.`); else if (c && c.known >= 10) o.push(`알고 지낸 지 ${c.known}년입니다.`);
      if (d.resp >= 60 && d.riv >= 60) o.push('당신의 실력을 높이 사지만, 뒤처지는 건 못 견딥니다.'); else if (d.riv >= 60) o.push('당신을 꼭 이겨야 할 상대로 봅니다.'); else if (d.resp >= 60) o.push('당신의 실력을 높이 평가합니다.');
      if (d.trust >= 60 && d.close >= 50) o.push('믿고 가까이 지내는 사이입니다.'); else if (d.trust >= 60) o.push('믿을 만한 사람이라 여기지만 가깝지는 않습니다.'); else if (d.close >= 50) o.push('편하게 지내는 사이입니다.'); else if (d.close <= -20) o.push('당신을 불편해합니다.');
      if (d.conf >= 40) o.push('쌓인 불만이 있습니다.'); if (d.envy != null && d.envy >= 50) o.push('당신이 앞서가는 것을 속으로 못마땅해합니다.'); if (d.love != null && d.love >= 50) o.push('세월이 쌓여 쉽게 끊어지지 않을 인연입니다.');
      return o.length ? o.join(' ') : '아직 서로를 잘 모릅니다.'; },
    relHidden: '질투 · 애착 같은 속마음은 더 가까워져야 보입니다.',
    /* 의사결정 성향 — 성격에서 계산 */
    dec: { bold: '빠르게 정하고 크게 건다', steady: '확인하고 움직인다', solo: '혼자 정한다', team: '의견을 모아 정한다' },
    /* 관계 종류 */
    tie: { boss: '고용 관계', col: '동료', mentor: '스승 · 제자', rival: '경쟁자', alma: '모교 · 후원', acq: '지인' },
    tieEnd: { boss: '예전 고용 관계', col: '예전 동료' },
    /* 관계 지표 — 명세 2장의 열 가지 */
    dim: { like: '호감', close: '친밀', trust: '신뢰', resp: '존경', love: '애착', riv: '경쟁심', envy: '질투', stake: '이해관계', val: '가치관 일치', conf: '불만' },
    /* 연대기 문장 틀 */
    car: {
      first: (n, t) => (n ? `${n} ${t || ''}`.trim() : '기록 시작'), join: (n, t) => `${n}${t ? ' ' + ro(t) : '에'} 합류`, leave: (n, t, x) => `${jo(n, '을', '를')} 떠남${x ? ' — ' + x : ''}`, title: (n, t) => `${n} 직책 변경 — ${t}`,
      owner: (n, t, x) => `${n} — ${x}`, found: n => `${n} 창업`, retire: (n, t, x) => `${n ? n + ' ' : ''}은퇴${x && !/^(정년 )?은퇴$/.test(x) ? ' — ' + x : ''}`, lost: () => '소식이 끊김', ext: () => '다른 곳에 새 자리를 잡음', out: (n, t, x) => `업계를 떠남${x ? ' — ' + x : ''}`
    },
    mem: {
      met: () => '처음 알게 됨', join_me: (n, t) => `${n}에 ${t ? ro(t) + ' ' : ''}합류`, left_me: (n, t, x, y) => `${n ? jo(n, '을', '를') + ' ' : ''}떠남${y != null ? ` (함께한 ${y}년)` : ''}${x ? ' — ' + x : ''}`,
      alma: n => `${n} 졸업 — 내가 세운 대학`, mentor: n => `${n} 교수의 지도를 받음`, found: n => `${n} 창업`, retire: () => '은퇴', rival_co: (n, t, x) => `${x}의 ${ro(n)} 옮김`, optx: n => `${n} 스톡옵션 행사`, bankrupt: () => '개인 파산', rejoin_me: (n, t) => `${n}에 ${t ? ro(t) + ' ' : ''}복귀`
    },
    owner: { mine: '내 회사가 됨', other: '주인이 바뀜' },
    wealth: { untracked: '개인 저축은 아직 추적하지 않습니다 (H2)', fin: '금융자산', biz: '회사 지분', eq: '임직원 주식', income: '연 소득' },
    ui: {
      title: 'PEOPLE', sub: '공통 인물 등록소 — 한 사람은 직업이 바뀌어도 같은 사람입니다',
      tabs: { mine: '내 사람', ex: '거쳐 간 사람', rival: '라이벌', world: '업계 인물', all: '전체' },
      empty: '아직 기록된 사람이 없습니다.', none: '없음', hidden: '조사하지 않아 알 수 없음', canon: '공식 원고 기준',
      sec: { life: '인생 기록', pers: '성격 · 가치관', money: '재산 · 소득', ties: '관계', mem: '나와의 역사', talk: '대화 기억', now: '요즘', rel: '나를 어떻게 여기나' },
      age: a => `${a}세`, born: y => `${y}년생`, since: y => `${y}년째`, cnt: n => `${n}명`
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
