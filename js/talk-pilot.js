/* 생성 파일 — tools/content/pilot-g05.cjs 가 docs/content/pilot-g05-source.json(GPT INTERACTION V2 프로토타입 G05)에서 만든다. 손으로 고치지 않는다.
   GPT 프로토타입 문장(시험 단계). 공식 VOL.01보다 우선순위가 낮고 Claude 임시 대사보다 높다. js/talk.js 다음에 불러온다. */
(function (root) { const MM = root.MM || (root.MM = {});
  (MM.TALK_PACKS = MM.TALK_PACKS || []).push({
 "id": "pilot-g05",
 "src": "pilot",
 "convs": [
  {
   "id": "MM-KO-G05.v2",
   "who": "grp",
   "title": "라이벌 채팅방: 시장 급락",
   "on": "group_g05",
   "imp": 2,
   "cool": 1,
   "start": "start",
   "src": "pilot",
   "n": {
    "start": {
     "s": [
      [
       "momo",
       "장 닫자."
      ],
      [
       "value",
       "시장이 개인 일정을 따르지는 않습니다."
      ],
      [
       "growth",
       "장기적으로 보면 기회일 수 있어요."
      ],
      [
       "momo",
       "나는 단기적으로 보고 있잖아."
      ],
      [
       "income",
       "다들 밥은 먹었어요?"
      ]
     ],
     "q": [
      {
       "t": "밥부터 먹자.",
       "to": "a"
      },
      {
       "t": "태오야, 장은 안 닫혀.",
       "to": "b",
       "tag": "momo:g05_tease"
      }
     ]
    },
    "a": {
     "s": [
      [
       "income",
       "좋아요. 밥 먹고 다시 보죠."
      ],
      [
       "momo",
       "내 계좌도 밥 좀 줘야 되는데."
      ]
     ],
     "q": [
      {
       "t": "다들 나머지 의견도 말해 봐.",
       "to": "rest"
      }
     ]
    },
    "b": {
     "s": [
      [
       "momo",
       "알아! 소원이라고!"
      ],
      [
       "value",
       "소원은 주문 유형에 없습니다."
      ]
     ],
     "q": [
      {
       "t": "알았어. 다들 계속해.",
       "to": "rest"
      }
     ]
    },
    "rest": {
     "s": [
      [
       "macro",
       "금리 경로부터 다시 확인하겠습니다."
      ],
      [
       "cmdty",
       "저는 점심 먹으면서 원유 재고 보고 있습니다."
      ],
      [
       "risk",
       "일단 각자 위험 한도 확인합시다."
      ],
      [
       "contra",
       "오늘은 다들 의견이 너무 비슷하군요."
      ],
      [
       "momo",
       "넌 좀 조용히 해."
      ]
     ],
     "q": [
      {
       "t": "오늘은 여기까지!",
       "to": "end"
      }
     ]
    },
    "end": {
     "s": [
      [
       "income",
       "다들 다음에 봐요. 식사는 꼭 챙기고요."
      ]
     ],
     "end": 1
    }
   }
  },
  {
   "id": "MM-KO-G05.v2-c1",
   "who": "momo",
   "title": "지난번 단체방",
   "on": "callback",
   "imp": 0,
   "cool": 1000000000,
   "need": {
    "tag": "g05_tease",
    "ago": 30
   },
   "start": "a",
   "src": "pilot",
   "n": {
    "a": {
     "s": [
      "오늘은 장 닫으라고 안 할 거야. 지난번에 네가 뭐라고 했잖아."
     ],
     "end": 1
    }
   }
  }
 ]
});
  Object.assign(MM.CX_TAG_TXT || (MM.CX_TAG_TXT = {}), {"g05_tease":"시장 급락 날 단체방에서 강태오의 「장 닫자」를 놀림"});
})(typeof window !== 'undefined' ? window : globalThis);
