/* data.js — 보드 기본값 · 확인된 실제 자료
 *
 * 확인 출처
 *  · Wellness Tokyo 2026 공식: 2026.12.09(수)~12.11(금), 도쿄빅사이트 아리아케 GYM-EX
 *  · 노션 「Wellness Tokyo 2026 참관」: 10:00~17:00, 참관일 12/9·10, 준비물 체크리스트
 *  · Gmail 2026-11-24 등록 확인 메일: 등록번호 WTKN6J83033516, 로그인 ID 83033516
 *  · Gmail 2026-11-24 민영 부대표 배지 메일: 등록 ID 59989668
 *  · 구글 캘린더: 학점은행제 기말고사 12/10~12/13, 13주차 마감 12/6, 14주차 마감 12/13
 *  · 환율: exchangerate-api (2026-11-28 00:02 UTC) 1JPY = 8.37487 KRW
 *  · 날씨: Apple Weather, 도쿄 아리아케 2026-11-28 23:35 JST / 작년 12/10~12 실측
 *  · 출장 일정: 2026.12.10(목)~12.12(토) 2박 3일 — 사용자 정정 (종전 12/9~13안 폐기)
 */

const BOARD_META = {
  title: 'Wellness Tokyo',
  start: '2026-12-10',
  end: '2026-12-12',
  venue: '도쿄빅사이트 아리아케 GYM-EX',
  venueAddress: '도쿄도 고토구 아리아케 3-11-1 (135-0063)',
  venueAccess: '유리카모메 도쿄빅사이트역 도보 3분 · 린카이선 국제전시장역 도보 7분',
  official: 'https://wellnesstokyo.com/en/',
  contact: 'overseas@tso-int.co.jp · +81-3-5363-1701'
};

const WEATHER = {
  place: '도쿄 아리아케',
  observed: '2026-11-28 23:35 JST',
  temp: 14,
  feels: 9,
  cond: '대체로 맑음',
  humidity: 69,
  wind: '서풍 19km/h',
  /* 작년 같은 날 실제 날씨 (Apple Weather 실측) — 출장 3일 */
  lastYear: [
    { date: '12/10', wd: '수', cond: '맑음', hi: 13, lo: 5, pop: 0 },
    { date: '12/11', wd: '목', cond: '구름 조금', hi: 16, lo: 6, pop: 0 },
    { date: '12/12', wd: '금', cond: '바람', hi: 11, lo: 4, pop: 0 }
  ],
  attribution: '&#xF8FF; Weather'
};

const FX = {
  ratePer100: 837.49,     // 100엔당 원
  updated: '2026-11-28',
  source: 'exchangerate-api 기준값 · 오프라인에서도 이 값으로 계산'
};

const DAYS = [
  { key: 'pre', label: '출국 전', sub: '~12/9' },
  { key: '2026-12-10', label: '12/10', sub: '목 · 출국/전시' },
  { key: '2026-12-11', label: '12/11', sub: '금 · 전시/미팅' },
  { key: '2026-12-12', label: '12/12', sub: '토 · 귀국' }
];

const SEED = {
  version: 2,
  fx: { ratePer100: FX.ratePer100, updated: FX.updated },
  schedule: [
    { day: 'pre', time: '', title: '학점은행제 기말고사 — 출국 전에 응시 가능한 과목 먼저 보기 (12/10~13과 겹침)', done: false },
    { day: 'pre', time: '', title: '레노버 노트북에 범용공동인증서 설치·시험 환경 점검 (등록 PC 2대, 남은 슬롯 1대)', done: false },
    { day: 'pre', time: '', title: '12/6(일) 13주차 강의 출석 마감', done: false },
    { day: 'pre', time: '', title: '항공권(12/10 출국)·숙소(12/10~12/12 2박) 예약 → 예약·패스 탭에 입력', done: false },
    { day: 'pre', time: '', title: '배지 참관일 확인 — 12/11 마지막 날 입장 가능한지 주최 측에 문의', done: false },
    { day: 'pre', time: '', title: 'eSIM 준비 · 돼지코(A타입 100V) · 배지 PDF A4 컬러 인쇄', done: false },
    { day: 'pre', time: '', title: '엔화 환전 · 스이카/교통권 결제 수단 확인', done: false },

    { day: '2026-12-10', time: '', title: '출국 — 인천 → 도쿄 (오전 출발 · 항공편·시간 미정)', done: false },
    { day: '2026-12-10', time: '', title: '입국 심사 · 숙소 체크인 (짐 맡기고 바로 전시장으로)', done: false },
    { day: '2026-12-10', time: '10:00', title: 'Wellness Tokyo 2026 Day 2 참관 — 아리아케 GYM-EX (10:00~17:00, 배지 지참)', done: false },
    { day: '2026-12-10', time: '13:00', title: '관심 부스 상담 · 명함 교환 (스킨케어·이너뷰티·안티에이징)', done: false },
    { day: '2026-12-10', time: '17:00', title: '전시 마감 · 자료 정리', done: false },
    { day: '2026-12-10', time: '21:00', title: '기말고사 응시 시간 확보 (과목당 60분)', done: false },

    { day: '2026-12-11', time: '10:00', title: 'Wellness Tokyo 2026 마지막 날 — 참관 · 바이어/부스 미팅 (10:00~17:00)', done: false },
    { day: '2026-12-11', time: '14:00', title: '관심 기업 후속 미팅 · 회사 소개서 전달', done: false },
    { day: '2026-12-11', time: '20:00', title: '기말고사 응시 (과목당 60분)', done: false },

    { day: '2026-12-12', time: '', title: '체크아웃 · 공항 이동 (짐은 프런트 보관)', done: false },
    { day: '2026-12-12', time: '', title: '귀국 — 도쿄 → 인천 (항공편·시간 미정)', done: false },
    { day: '2026-12-12', time: '', title: '배지·자료·영수증 정리', done: false },
    { day: '2026-12-12', time: '', title: '⚠️ 귀국 후 12/13(일) 학점은행제 14주차 마감 · 기말고사 남은 과목 최종 마감 — 오늘 안에 정리', done: false }
  ],
  bookings: [
    {
      id: 'flight-out',
      title: '✈️ 항공권 · 출국',
      resNo: '',
      fields: [
        { label: '구간', value: '인천 → 도쿄 (나리타/하네다 미정)' },
        { label: '항공사 · 편명', value: '' },
        { label: '출발', value: '2026-12-10 · 시간 미정 (오전)' },
        { label: '도착', value: '' }
      ],
      note: ''
    },
    {
      id: 'flight-in',
      title: '✈️ 항공권 · 귀국',
      resNo: '',
      fields: [
        { label: '구간', value: '도쿄 → 인천' },
        { label: '항공사 · 편명', value: '' },
        { label: '출발', value: '2026-12-12 · 시간 미정' },
        { label: '도착', value: '' }
      ],
      note: ''
    },
    {
      id: 'hotel',
      title: '🏨 숙소',
      resNo: '',
      fields: [
        { label: '숙소명', value: '' },
        { label: '주소', value: '' },
        { label: '체크인', value: '2026-12-10' },
        { label: '체크아웃', value: '2026-12-12' }
      ],
      note: '예약하면 여기에 예약번호·조식 여부·전시장까지 이동 시간을 적어 두세요.'
    },
    {
      id: 'badge-me',
      title: '🎫 Wellness Tokyo 입장 배지 (본인)',
      resNo: 'WTKN6J83033516',
      fields: [
        { label: '등록자', value: 'Sunggun Lee / SSEOUL Co., Ltd.' },
        { label: '참관', value: '등록 12/09(수)~12/10(목) → 12/10(목) 참관' },
        { label: '장소', value: '도쿄빅사이트 아리아케 GYM-EX' },
        { label: '로그인 ID', value: '83033516' }
      ],
      note: '사전등록·배지 발급 완료. A4 컬러 인쇄해 배지홀더에 넣고 입장. 인쇄가 어려우면 마이페이지에서 QR을 열어 현장 배지 데스크에 보여주기. 마이페이지 비밀번호는 11/24 등록 안내 메일(regist@tsoint.jp)에 있습니다. ⚠️ 등록 참관기간이 12/9~12/10이라 12/11(마지막 날) 입장은 주최 측(overseas@tso-int.co.jp)에 확인이 필요합니다.'
    },
    {
      id: 'badge-min',
      title: '🎫 민영 부대표 배지',
      resNo: '59989668',
      fields: [
        { label: '참관', value: '등록 12/09(수) — 12/10 참관 가능 여부 확인' },
        { label: '장소', value: '도쿄빅사이트 아리아케 GYM-EX' },
        { label: '배지 PDF', value: 'Wellness_Tokyo_2026_Visitor_Badge_Young_Min.pdf (11/24 메일 첨부)' }
      ],
      note: '무료 동반 참관 등록 완료. 전용 배지 PDF를 A4 컬러로 인쇄해 지참. ⚠️ 등록 참관일이 12/9(수)라서 12/10(목) 입장 가능 여부는 본인 배지 데스크에서 함께 확인하세요.'
    },
    {
      id: 'transit',
      title: '🚄 교통 (공항 ↔ 시내 ↔ 전시장)',
      resNo: '',
      fields: [
        { label: '스이카 / 파스모', value: '' },
        { label: '나리타익스프레스 · 스카이라이너', value: '' },
        { label: '전시장 가는 길', value: '유리카모메 도쿄빅사이트역 3분 · 린카이선 국제전시장역 7분' }
      ],
      note: '공항→숙소, 숙소→빅사이트 소요 시간을 적어 두면 아침 이동이 편합니다.'
    },
    {
      id: 'esim',
      title: '📱 eSIM · 통신',
      resNo: '',
      fields: [
        { label: '상품', value: '' },
        { label: '개통일', value: '2026-12-10' },
        { label: '데이터', value: '' }
      ],
      note: '출국 전에 설치·QR 저장. 현지 도착 후 데이터 로밍 끄고 eSIM 켜기.'
    }
  ],
  packing: [
    { group: '서류·필수', text: '여권 (유효기간 6개월 이상 확인)', done: false },
    { group: '서류·필수', text: '항공권 e-티켓 · 탑승권', done: false },
    { group: '서류·필수', text: '숙소 예약 확인서', done: false },
    { group: '서류·필수', text: 'Wellness Tokyo 배지 PDF (A4 컬러 인쇄)' , done: false },
    { group: '서류·필수', text: '여행자보험 증서', done: false },
    { group: '서류·필수', text: '명함 (넉넉히)', done: false },

    { group: '시험(학점은행제)', text: '레노버 노트북 (등록 PC — 시험 응시용)', done: false },
    { group: '시험(학점은행제)', text: '노트북 충전기 65W', done: false },
    { group: '시험(학점은행제)', text: '범용공동인증서 (노트북 저장 + USB 백업)', done: false },
    { group: '시험(학점은행제)', text: '출국 전 시험 환경 점검·테스트 응시 완료', done: false },

    { group: '전원·통신', text: '일본 변환 플러그 (100V · A타입 돼지코)', done: false },
    { group: '전원·통신', text: '보조배터리 (기내 100Wh 이하)', done: false },
    { group: '전원·통신', text: 'USB-C 케이블 · 멀티 충전기', done: false },
    { group: '전원·통신', text: 'eSIM 설치 · QR 저장', done: false },

    { group: '겨울 도쿄', text: '패딩·코트 (12월 초 최고 11~13℃)', done: false },
    { group: '겨울 도쿄', text: '히트텍 · 보온 양말', done: false },
    { group: '겨울 도쿄', text: '목도리 · 장갑', done: false },
    { group: '겨울 도쿄', text: '접이식 우산', done: false },
    { group: '겨울 도쿄', text: '립밤 · 핸드크림', done: false },

    { group: '출장', text: '전시회 명찰 · 배지홀더', done: false },
    { group: '출장', text: '카탈로그·자료 담을 에코백', done: false },
    { group: '출장', text: '회사 소개서 · 제품 자료 (PDF/인쇄)', done: false },
    { group: '출장', text: '영수증·경비 정리용 봉투', done: false },

    { group: '상비약', text: '감기약 · 소화제 · 진통제', done: false },
    { group: '상비약', text: '밴드 · 마스크', done: false },

    { group: '금전', text: '엔화 현금 (환전)', done: false },
    { group: '금전', text: '트래블월렛·해외결제 카드', done: false },
    { group: '금전', text: '스이카 (모바일 또는 실물)', done: false }
  ]
};

const PHRASE_CATS = [
  { key: 'airport', label: '공항', icon: '🛫' },
  { key: 'hotel', label: '호텔', icon: '🏨' },
  { key: 'taxi', label: '택시', icon: '🚕' },
  { key: 'food', label: '식당', icon: '🍜' },
  { key: 'expo', label: '전시장', icon: '🎪' },
  { key: 'common', label: '공통', icon: '💬' }
];

const PHRASES = [
  { cat: 'airport', jp: 'すみません、東京駅へはどう行けばいいですか？', pron: '스미마센, 도쿄에키에와 도- 이케바 이이데스카?', ko: '실례합니다, 도쿄역에는 어떻게 가나요?' },
  { cat: 'airport', jp: '成田空港行きの電車はどこですか？', pron: '나리타쿠-코- 유키노 덴샤와 도코데스카?', ko: '나리타 공항행 전철은 어디입니까?' },
  { cat: 'airport', jp: 'この切符はどこで買えますか？', pron: '코노 킷푸와 도코데 카에마스카?', ko: '이 표는 어디서 살 수 있나요?' },
  { cat: 'airport', jp: '荷物を預けたいです。', pron: '니모츠오 아즈케타이데스', ko: '짐을 맡기고 싶습니다.' },
  { cat: 'airport', jp: 'タクシー乗り場はどこですか？', pron: '타쿠시- 노리바와 도코데스카?', ko: '택시 타는 곳은 어디입니까?' },

  { cat: 'hotel', jp: 'チェックインをお願いします。', pron: '체쿠인오 오네가이시마스', ko: '체크인 부탁합니다.' },
  { cat: 'hotel', jp: '予約している者です。', pron: '요야쿠시테이루 모노데스', ko: '예약한 사람입니다.' },
  { cat: 'hotel', jp: 'チェックアウト後も荷物を預かってもらえますか？', pron: '체쿠아우토 고모 니모츠오 아즈캇테 모라에마스카?', ko: '체크아웃 후에도 짐을 맡아 주실 수 있나요?' },
  { cat: 'hotel', jp: 'Wi-Fiのパスワードは何ですか？', pron: '와이파이노 파스와-도와 난데스카?', ko: '와이파이 비밀번호는 무엇입니까?' },
  { cat: 'hotel', jp: '部屋の鍵が開きません。', pron: '헤야노 카기가 아키마센', ko: '방 열쇠가 열리지 않습니다.' },
  { cat: 'hotel', jp: 'タオルをもう一枚お願いします。', pron: '타오루오 모- 이치마이 오네가이시마스', ko: '수건 한 장 더 부탁합니다.' },

  { cat: 'taxi', jp: '東京ビッグサイトまでお願いします。', pron: '도쿄 빅구사이토 마데 오네가이시마스', ko: '도쿄 빅사이트까지 부탁합니다.' },
  { cat: 'taxi', jp: '有明GYM-EXまで、この住所でお願いします。', pron: '아리아케 짐엑스 마데, 코노 주-쇼데 오네가이시마스', ko: '아리아케 GYM-EX까지, 이 주소로 부탁합니다.' },
  { cat: 'taxi', jp: 'ここで止めてください。', pron: '코코데 토메테 쿠다사이', ko: '여기서 세워 주세요.' },
  { cat: 'taxi', jp: 'カードで払えますか？', pron: '카-도데 하라에마스카?', ko: '카드로 낼 수 있나요?' },
  { cat: 'taxi', jp: '領収書をお願いします。', pron: '료-슈-쇼오 오네가이시마스', ko: '영수증 부탁합니다.' },

  { cat: 'food', jp: '二人です。', pron: '후타리데스', ko: '두 명입니다.' },
  { cat: 'food', jp: 'メニューをください。', pron: '메뉴-오 쿠다사이', ko: '메뉴 주세요.' },
  { cat: 'food', jp: 'これをお願いします。', pron: '코레오 오네가이시마스', ko: '이걸로 부탁합니다.' },
  { cat: 'food', jp: 'おすすめは何ですか？', pron: '오스스메와 난데스카?', ko: '추천 메뉴는 무엇인가요?' },
  { cat: 'food', jp: 'お会計をお願いします。', pron: '오카이케-오 오네가이시마스', ko: '계산 부탁합니다.' },
  { cat: 'food', jp: '別々に払えますか？', pron: '베츠베츠니 하라에마스카?', ko: '각자 따로 계산할 수 있나요?' },

  { cat: 'expo', jp: '名刺を交換してもいいですか？', pron: '메이시오 코-칸시테모 이이데스카?', ko: '명함을 교환해도 될까요?' },
  { cat: 'expo', jp: '韓国から来ました。会社はソウルにあります。', pron: '칸코쿠카라 키마시타. 카이샤와 소우루니 아리마스', ko: '한국에서 왔습니다. 회사는 서울에 있습니다.' },
  { cat: 'expo', jp: '御社の製品に興味があります。', pron: '온샤노 세이힌니 쿄-미가 아리마스', ko: '귀사의 제품에 관심이 있습니다.' },
  { cat: 'expo', jp: 'これは日本で販売できますか？', pron: '코레와 니혼데 한바이데키마스카?', ko: '이것은 일본에서 판매할 수 있나요?' },
  { cat: 'expo', jp: '会社案内をいただけますか？', pron: '카이샤 안나이오 이타다케마스카?', ko: '회사 소개 자료를 받을 수 있을까요?' },
  { cat: 'expo', jp: '担当者の方をご紹介いただけますか？', pron: '탄토-샤노 카타오 고쇼-카이 이타다케마스카?', ko: '담당자분을 소개해 주실 수 있나요?' },
  { cat: 'expo', jp: 'メールで資料を送っていただけますか？', pron: '메-루데 시료-오 오쿠웃테 이타다케마스카?', ko: '이메일로 자료를 보내 주실 수 있나요?' },

  { cat: 'common', jp: 'ありがとうございます。', pron: '아리가토- 고자이마스', ko: '감사합니다.' },
  { cat: 'common', jp: 'すみません、もう一度お願いします。', pron: '스미마센, 모- 이치도 오네가이시마스', ko: '죄송합니다, 한 번 더 말씀해 주세요.' },
  { cat: 'common', jp: '少しゆっくり話してください。', pron: '스코시 윳쿠리 하나시테 쿠다사이', ko: '조금 천천히 말해 주세요.' },
  { cat: 'common', jp: '英語は話せますか？', pron: '에-고와 하나세마스카?', ko: '영어를 하실 수 있나요?' },
  { cat: 'common', jp: '写真を撮ってもいいですか？', pron: '샤신오 톳테모 이이데스카?', ko: '사진을 찍어도 될까요?' },
  { cat: 'common', jp: 'トイレはどこですか？', pron: '토이레와 도코데스카?', ko: '화장실은 어디입니까?' }
];
