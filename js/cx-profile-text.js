/* MARKET MASTERS — CHARACTER PROFILE & DISCOVERY · 글(콘텐츠) — 엔진은 js/cx-profile.js
   정본 명세: docs/content/CHARACTER_PROFILES.md. 여기 문장은 그 명세 중 「대화에서 실제로 드러난 것」만 — 플레이어가 그 대화의 그 노드를 지나야 열린다.
   열림 조건 u: [['대화 id', '노드 id'], …] 중 하나라도 지나면 / tag: 그 사람에게 남은 기억 태그 / 없으면 처음부터 공개.
   src: 근거 대화 id(명세와 연결). by: 다른 사람이 알려 준 정보(제보)면 그 화자 코드. */
(function (root) {
  const MM = root.MM || (root.MM = {});
  MM.CXP_TXT = {
    f: { pub: '겉으로 보이는 성격', hid: '숨겨진 성격', like: '좋아하는 것', dis: '싫어하는 것', hob: '취미', hab: '습관', cpx: '콤플렉스', flaw: '결점', want: '바라는 것', jeal: '질 때·질투할 때', val: '자기 기준' },
    ui: { title: '알게 된 것', sub: '대화하면서 드러난 이 사람', hidden: n => `아직 모르는 것 ${n}가지`, none: '아직 이 사람에 대해 아는 게 거의 없다.', fresh: '새로', by: w => `${w} 제보` }
  };
  MM.CXP = {
    momo: [
      { id: 'pub', f: 'pub', t: '짧고 성급하다. 지면 삐치고, 이기면 시끄럽다.' },
      { id: 'sky', f: 'hab', t: '하늘을 봐도 차트의 기울기부터 보인다.', u: [['MM-KO-C0016', 'a']], tag: 'momo_sky', src: 'MM-KO-C0016' },
      { id: 'cook', f: 'flaw', t: '라면 물 양을 물어볼 만큼 요리를 못 한다. 계란은 꼭 터뜨린다.', u: [['MM-KO-C0018', 'b']], src: 'MM-KO-C0018' },
      { id: 'you', f: 'hid', t: '딴 사람을 이길 때보다 너를 이길 때 훨씬 신난다. 그 말을 해 놓고 바로 취소한다.', u: [['MM-KO-C0019', 'b']], src: 'MM-KO-C0019' },
      { id: 'praise', f: 'jeal', t: '지면 순위를 몇 번이고 새로고침한다. 칭찬은 한 번만, 하기 싫은 티를 내며 한다.', u: [['MM-KO-C0020', 'c']], src: 'MM-KO-C0020' },
      { id: 'excuse', f: 'want', t: '승부가 끝나면 연락할 핑계가 없어질까 봐 은근히 신경 쓴다.', u: [['MM-KO-C0021', 'b']], src: 'MM-KO-C0021' },
      { id: 'duck', f: 'like', t: '오리처럼 생긴 구름 같은 쓸데없는 걸 좋아한다. 그 얘기를 할 사람이 너밖에 없다.', u: [['MM-KO-C0022', 'b']], src: 'MM-KO-C0022' },
      { id: 'spoil', f: 'flaw', t: '영화 결말부터 말해 버려서 다은이 같이 영화 얘기를 안 한다.', u: [['MM-KO-C0035', 'c1']], src: 'MM-KO-C0035', by: 'risk' },
      { id: 'sleep', f: 'flaw', t: '잠을 거의 못 잔다. 눈을 감으면 순위가 보인다고 한다.', u: [['MM-KO-C0083', 'a1'], ['MM-KO-C0083', 'a2']], src: 'MM-KO-C0083' },
    ],
    value: [
      { id: 'pub', f: 'pub', t: '정중하고 건조하다. 은행 심사역 출신이라 뭐든 한 번은 의심한다.' },
      { id: 'note', f: 'hab', t: '마음이 급해지면 수첩에 날짜부터 적는다. 전적도 수첩에 적는다.', u: [['MM-KO-C0002', 'b'], ['MM-KO-C0001', 'c1']], src: 'MM-KO-C0002' },
      { id: 'glasses', f: 'flaw', t: '안경을 쓴 채로 안경을 찾는다.', u: [['MM-KO-C0025', 'a']], tag: 'value_glasses', src: 'MM-KO-C0025' },
      { id: 'numbers', f: 'cpx', t: '수첩에 숫자밖에 없다는 게 은근히 민망하다.', u: [['MM-KO-C0026', 'a']], src: 'MM-KO-C0026' },
      { id: 'dots', f: 'cpx', t: '직원들이 그의 문자를 결재 반려 통지처럼 무서워하는 걸 신경 쓴다.', u: [['MM-KO-C0027', 'b']], src: 'MM-KO-C0027' },
      { id: 'sore', f: 'hid', t: '축하는 진심이지만 속은 쓰리다. 승부욕을 숨기는 데 서툴다.', u: [['MM-KO-C0029', 'c']], src: 'MM-KO-C0029' },
      { id: 'antique', f: 'hob', t: '골동품 구경. 값은 묻지 않는다 — 물으면 사게 되니까.', u: [['MM-KO-C0033', 'b']], src: 'MM-KO-C0033' },
      { id: 'home', f: 'hab', t: '집 버릇이 회사까지 따라간다. 그 수첩 말이다.', u: [['MM-KO-C0036', 'b']], src: 'MM-KO-C0036', by: 'risk' }
    ],
    risk: [
      { id: 'pub', f: 'pub', t: '차분하고 건조하다. 뭐든 확률로 말한다.' },
      { id: 'worst', f: 'hab', t: '자기 전엔 최악부터 떠올린다(정전, 배터리, 지진). 알람을 다섯 개 맞춘다.', u: [['MM-KO-C0034', 'b']], tag: 'risk_alarm', src: 'MM-KO-C0034' },
      { id: 'gossip', f: 'hid', t: '사실 남 얘기를 좋아한다. 다른 라이벌들 버릇을 꽤 안다.', u: [['MM-KO-C0035', 'c1'], ['MM-KO-C0036', 'b'], ['MM-KO-C0039', 'c1'], ['MM-KO-C0005', 'b']], src: 'MM-KO-C0036' },
      { id: 'novel', f: 'hob', t: '소설을 읽는다. 추리 소설은 범인을 너무 빨리 맞혀서 안 읽는다.', u: [['MM-KO-C0036', 'b1']], src: 'MM-KO-C0036' },
      { id: 'poker', f: 'cpx', t: '포커페이스는 0점. 억울하면 퍼센트로 털어놓는다.', u: [['MM-KO-C0038', 'b']], src: 'MM-KO-C0038' },
      { id: 'romance', f: 'dis', t: '오해 하나로 두 시간 끄는 로맨스 영화를 못 견딘다.', u: [['MM-KO-C0041', 'a2']], src: 'MM-KO-C0041' },
      { id: 'face', f: 'flaw', t: '누가 누굴 싫어하는지 궁금해하지만, 들으면 표정 관리를 못 한다.', u: [['MM-KO-C0042', 'b1']], src: 'MM-KO-C0042' }
    ],
    contra: [
      { id: 'pub', f: 'pub', t: '남들이 좋다는 건 일단 싫어한다.' },
      { id: 'katsu', f: 'hid', t: '사실 돈가스를 좋아한다. 만장일치가 싫을 뿐이다.', u: [['MM-KO-C0043', 'a']], src: 'MM-KO-C0043' },
      { id: 'umbrella', f: 'hab', t: '우산 챙기라는 말을 들으면 안 챙기고 나가 편의점 우산을 산다.', u: [['MM-KO-C0044', 'c'], ['MM-KO-C0050', 'a2']], tag: 'contra_umbrella', src: 'MM-KO-C0044' },
      { id: 'song', f: 'like', t: '아무도 모르는 노래 찾기. 제목은 절대 안 알려 준다.', u: [['MM-KO-C0045', 'b1']], src: 'MM-KO-C0045' },
      { id: 'cheer', f: 'cpx', t: '응원받으면 반대할 말이 안 떠올라 당황한다.', u: [['MM-KO-C0047', 'b1']], src: 'MM-KO-C0047' },
      { id: 'soft', f: 'hid', t: '너한테는 굳이 반대할 말을 찾기 싫을 때가 있다. 말해 놓고 취소한다.', u: [['MM-KO-C0049', 'c']], src: 'MM-KO-C0049' }
    ],
    growth: [
      { id: 'pub', f: 'pub', t: '빠르고 시끄럽다. 느낌표가 많다.' },
      { id: 'memo', f: 'hab', t: '아이디어 메모가 쉰 개 가까이 된다. 하나만 끝까지 해 보고 싶어 한다.', u: [['MM-KO-C0061', 'c']], src: 'MM-KO-C0061' },
      { id: 'praise', f: 'want', t: '축하받는 걸 아주 좋아한다. 그 말을 들으려고 먼저 연락한다.', u: [['MM-KO-C0062', 'b']], src: 'MM-KO-C0062' },
      { id: 'zoom', f: 'jeal', t: '지면 자기가 올라간 구간만 확대해서 본다.', u: [['MM-KO-C0063', 'a1']], src: 'MM-KO-C0063' },
      { id: 'fridge', f: 'hab', t: '배고파서 냉장고를 열었다가 밥 대신 앱을 만들기로 한다. 냉장고엔 케첩과 맥주뿐.', u: [['MM-KO-C0079', 'b2'], ['MM-KO-C0079', 'b3']], src: 'MM-KO-C0079' },
    ],
    income: [
      { id: 'pub', f: 'pub', t: '느긋하고 다정하다.' },
      { id: 'song', f: 'hob', t: '한 곡에 꽂히면 질릴 때까지 듣는다. 가사는 자기 버전으로 부른다.', u: [['MM-KO-C0064', 'a']], src: 'MM-KO-C0064' },
      { id: 'step', f: 'hab', t: '좋은 날에도 딱 한 단계만 사치한다. 디저트까지 가면 버릇 된다고 안 간다.', u: [['MM-KO-C0065', 'c']], src: 'MM-KO-C0065' },
      { id: 'fair', f: 'val', t: '속이 쓰려도 축하는 한다 — 그게 자기 기준이다. 대신 똑같이 돌려받길 원한다.', u: [['MM-KO-C0066', 'c']], src: 'MM-KO-C0066' },
      { id: 'stew', f: 'like', t: '된장찌개에 자신 있다. 먹어 보면 순위 같은 건 잊는다고 장담한다.', u: [['MM-KO-C0066', 'b1']], src: 'MM-KO-C0066' },
      { id: 'cat', f: 'like', t: '아파트 화단에 오는 고양이 밥을 챙긴다. 자기 고양이는 아니라고 선을 긋는다.', u: [['MM-KO-C0080', 'b']], tag: 'income_cat', src: 'MM-KO-C0080' },
    ],
    macro: [
      { id: 'pub', f: 'pub', t: '신중하다. 거의 모든 문장에 단서를 단다.' },
      { id: 'apps', f: 'hab', t: '날씨 앱을 세 개 비교하고도 우산 없이 나간다.', u: [['MM-KO-C0067', 'a']], src: 'MM-KO-C0067' },
      { id: 'draft', f: 'hid', t: '자랑 문자를 보내기 전에 세 번 고친다. 고칠수록 겸손해진다.', u: [['MM-KO-C0068', 'b']], src: 'MM-KO-C0068' },
      { id: 'sorry', f: 'cpx', t: '아쉽다는 말을 먼저 꺼내는 게 서툴다.', u: [['MM-KO-C0069', 'b']], src: 'MM-KO-C0069' },
      { id: 'hide', f: 'jeal', t: '지면 한 달쯤 연락이 끊긴다고 한다.', u: [['MM-KO-C0039', 'c1']], src: 'MM-KO-C0039', by: 'risk' },
      { id: 'bike', f: 'flaw', t: '자전거를 사 놓고 헬멧 후보 열한 개를 표로 비교하느라 3주째 못 탔다.', u: [['MM-KO-C0081', 'b']], tag: 'macro_bike', src: 'MM-KO-C0081' },
      { id: 'toast', f: 'hab', t: '아침은 토스트 정확히 반 쪽. 3년 동안 시험한 결과라고 한다.', u: [['MM-KO-C0084', 'a2']], src: 'MM-KO-C0084' },
    ],
    cmdty: [
      { id: 'pub', f: 'pub', t: '소탈하다. 물건과 날씨와 산지를 본다.' },
      { id: 'origin', f: 'hab', t: '사과 하나를 사도 그 동네 올해 날씨부터 따진다.', u: [['MM-KO-C0070', 'a1']], src: 'MM-KO-C0070' },
      { id: 'waste', f: 'val', t: '버리는 걸 제일 아까워한다. 맛없어도 깎아서 참고 먹는다.', u: [['MM-KO-C0070', 'c2']], src: 'MM-KO-C0070' },
      { id: 'box', f: 'like', t: '창고에 박스가 많다. 뭐든 골판지로 만들 생각부터 한다.', u: [['MM-KO-C0071', 'b1']], src: 'MM-KO-C0071' },
      { id: 'drawer', f: 'hab', t: '서랍에 고무줄 이백 개와 짝 잃은 고무장갑이 있다. 세어 봤다.', u: [['MM-KO-C0082', 'c1']], src: 'MM-KO-C0082' },
      { id: 'fried', f: 'like', t: '남은 밥과 반찬을 다 넣은 볶음밥. 버릴 게 없는 아침.', u: [['MM-KO-C0084', 'b1']], src: 'MM-KO-C0084' },
    ],
    chief: [
      { id: 'pub', f: 'pub', t: '정확한 존댓말에 표정이 없다. 회장님 일정의 수호자.' },
      { id: 'wait', f: 'hab', t: '회장님이 \'잠깐\'이라고 하면 심박수가 오른다. 실제로 재 봤다.', u: [['MM-KO-C0054', 'a']], src: 'MM-KO-C0054' },
      { id: 'duck', f: 'hid', t: '모니터 옆에 이름 없는 오리 장식품을 둔다. 직원들은 모른다.', u: [['MM-KO-C0053', 'b']], src: 'MM-KO-C0053' },
      { id: 'name', f: 'want', t: '가끔은 \'실장님\' 말고 다른 이름으로 불리고 싶어 한다.', u: [['MM-KO-C0055', 'b']], src: 'MM-KO-C0055' },
      { id: 'night', f: 'dis', t: '새벽 두 시 메시지. 예약 전송이라는 기능이 있다는 걸 꼭 알려 주고 싶어 한다.', u: [['MM-KO-C0057', 'b1']], src: 'MM-KO-C0057' },
      { id: 'no', f: 'val', t: '회장님을 잘 안다고 늘 맞장구치지는 않는다. 반항이 아니라 의견이라고 한다.', u: [['MM-KO-C0060', 'b']], src: 'MM-KO-C0060' }
    ]
  };
})(typeof window !== 'undefined' ? window : globalThis);
