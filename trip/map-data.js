// Approximate building / precinct centres in longitude, latitude.
// Sydney locations checked against © OpenStreetMap contributors (ODbL),
// https://www.openstreetmap.org/copyright. Dining notes stay in the shared trip data.
const points = {
  adina: [151.20253, -33.86864, '아디나', 'Adina Apartment Hotel Sydney Darling Harbour'],
  retreat: [151.2439, -33.8434, '와일드라이프 리트리트', 'Wildlife Retreat at Taronga'],
  w: [151.20168, -33.8735, 'W 시드니', 'W Sydney Darling Harbour'],
  airport: [151.16626, -33.9364, '시드니 공항 T1', 'Sydney Airport International Terminal 1'],
  wild: [151.20285, -33.86511, '와일드 세이지'],
  harbour: [151.20016, -33.8642, '바랑가루 수변', 'Barangaroo Wharf Sydney'],
  fish: [151.19067, -33.87438, '시드니 수산시장'],
  bridge: [151.20034, -33.87035, '피어몬트 다리', 'Pyrmont Bridge Sydney'],
  museum: [151.199, -33.8692, '국립해양박물관', 'Australian National Maritime Museum'],
  square: [151.20318, -33.87862, '도파 달링스퀘어'],
  bondi: [151.27457, -33.89506, '본다이 아이스버그', 'Bondi Icebergs Pool'],
  pool: [151.22198, -33.86334, '찰턴 수영장', 'Andrew (Boy) Charlton Pool Sydney'],
  yoko: [151.20601, -33.87466, '야키니쿠 요코초'],
  bay: [151.20196, -33.872, '코클 베이', 'Cockle Bay Wharf Sydney'],
  central: [151.20676, -33.8824, '센트럴역', 'Central Station Sydney'],
  katoomba: [150.31197, -33.7123, '카툼바역', 'Katoomba Station NSW'],
  echo: [150.3116, -33.7321, '에코 포인트', 'Echo Point Lookout Three Sisters Katoomba'],
  scenic: [150.3006, -33.7285, '시닉 월드', 'Scenic World Katoomba'],
  zoo: [151.24135, -33.84355, '타롱가 동물원', 'Taronga Zoo Sydney'],
  quay: [151.21065, -33.86135, '서큘러 키', 'Circular Quay Station Sydney'],
  opera: [151.2153, -33.85678, '오페라하우스', 'Sydney Opera House'],
  rocks: [151.20846, -33.85923, '더 록스', 'The Rocks Centre Sydney'],
  view: [151.20946, -33.85593, '하버브리지 전망', 'Dawes Point Reserve Sydney'],
  brew: [151.20716, -33.86233, '브루 카페'],
  markets: [151.20861, -33.85788, '더 록스 마켓'],
  milk: [150.3118, -33.7309, '밀크바'],
  tajima: [151.20566, -33.87438, '타지마'],
  meat: [151.2015, -33.86655, '미트 디스트릭트'],
  nick: [151.20204, -33.87223, '닉스 시푸드'],
  bakery: [151.20144, -33.86456, '버크 스트리트 베이커리'],
  bungalow: [151.20142, -33.8661, '방갈로 8'],
  cargo: [151.20171, -33.86869, '카고 바'],
  zooFood: [151.24064, -33.84407, '타롱가 푸드 마켓'],
  graze: [151.24329, -33.84248, '포리지 앤 그레이즈'],
  edition: [151.2022, -33.87795, '에디션 로스터스'],
  frogs: [151.20976, -33.86174, '포 프로그스'],
  ho: [151.20368, -33.8793, '호 지악'],
  charles: [151.2063, -33.86852, '더 찰스'],
  quarter: [151.20228, -33.8748, '도파 달링쿼터']
};

const dining = {
  'Wild Sage': 'wild', 'Shoreline': 'adina', 'Sydney Fish': 'fish',
  'DOPA · Darling Square': 'square', Milkbar: 'milk', Yakiniku: 'yoko',
  Tajima: 'tajima', 'Meat District': 'meat', Nick: 'nick', Bourke: 'bakery',
  Bungalow: 'bungalow', Cargo: 'cargo', 'Me-Gal': 'retreat', 'Taronga Food': 'zooFood',
  Forage: 'graze', 'N’Gurra': 'retreat', Edition: 'edition', Brew: 'brew', BTWN: 'w',
  'The Rocks Markets': 'markets', 'Four Frogs': 'frogs', 'Ho Jiak': 'ho',
  'The Charles': 'charles', 'DOPA · Darling Quarter': 'quarter', 'WET Deck': 'w'
};

// Each stop is [place, local time or sequence, itinerary note]. Lines show order only.
export const routes = [
  { title: '시드니 도착', stops: [
    ['airport','20:05','입국심사 후 달링하버로 이동'], ['adina','밤','체크인 · 4박']
  ]},
  { title: '바랑가루와 달링하버', options: ['A 수산시장','B 해양박물관'], stops: [
    ['adina','출발'], ['wild','09:00','아디나에서 도보 약 5–7분'], ['harbour','10:00','바랑가루 수변 산책'],
    { a: [['fish','11:30','1 Bridge Rd, Glebe · 점심과 해산물 장보기']],
      b: [['bridge','11:30'], ['museum','오전','상설전 관람 예정'], ['square','점심','달링스퀘어에서 덮밥']] },
    ['adina','오후','숙소 복귀 후 휴식']
  ]},
  { title: '수영과 불꽃놀이', options: ['A 본다이','B 시내 수영장'], stops: [
    ['adina','아침'], { a: [['bondi','오전','수영 또는 해변 산책']], b: [['pool','오전','야외 수영장 후보']] },
    ['yoko','17:30','저녁 후보 · 리젠트 플레이스'], ['bay','21:00','달링하버 불꽃놀이 · 기상에 따라 변경 가능']
  ]},
  { title: '블루마운틴 기차 여행', stops: [
    ['adina','출발'], ['central','아침','카툼바행 기차 탑승 예정'], ['katoomba','오전'],
    ['echo','낮','세 자매봉 전망대 후보'], ['scenic','오후','관광 후보'], ['katoomba','복귀','시드니행 기차'],
    ['central','저녁'], ['adina','도착','숙소에서 스테이크 또는 미트 디스트릭트']
  ]},
  { title: '타롱가 동물원과 저녁 산책', stops: [
    ['adina','아침','체크아웃'], ['zoo','오전','동물원 관람'], ['retreat','오후','체크인 · 저녁에 Walk in the Wild 예약']
  ]},
  { title: 'W 시드니와 오페라하우스', stops: [
    ['retreat','오전','조식 후 체크아웃'], ['w','오후','체크인 · 2박'], ['quay','오후'], ['opera','오후'],
    ['rocks','저녁','더 록스 산책 후보'], ['view','저녁','다우스 포인트에서 바라보는 하버브리지 · 추천 지점']
  ]},
  { title: '더 록스와 서큘러 키', stops: [
    ['w','출발'], ['quay','아침'], ['brew','아침','조식 후보 · 연말 영업시간 확인 필요'],
    ['markets','10:00','마켓 방문 후보 · 운영 여부 확인 필요'], ['opera','낮','자유 일정 · 재방문 후보'], ['w','저녁','야경 감상과 귀국 준비']
  ]},
  { title: '시드니 출발', stops: [
    ['w','아침','체크아웃 후 공항 이동'], ['airport','10:20','인천행 출발']
  ]}
];

export function journey(data) {
  const place = id => {
    const [lon, lat, label, query] = points[id];
    return {id, coords: [lon, lat], label, name: query, query};
  };
  const stays = data.lodgingPlan.map((hotel,i) => ({
    ...place(['adina','retreat','w'][i]), note: hotel.period + ' · ' + hotel.area
  }));
  const food = [];
  for (const item of data.restaurantGroups.flatMap(group => group.items)) {
    const match = Object.keys(dining).find(key => item.name.startsWith(key));
    if (!match || food.some(f => f.name === item.name)) continue;
    const p = place(dining[match]);
    const inside = stays.some(h => h.id === p.id);
    food.push({...p, ...item, label: inside ? item.name.split(' · ')[0] : p.label,
      query: item.mapQuery || p.query, inside});
  }
  function itinerary(day, option) {
    return routes[day].stops.flatMap(s => Array.isArray(s) ? [s] : s[option])
      .map(([id, time, note]) => ({
        ...(food.find(f => f.id === id && !f.inside) || place(id)), time, routeNote: note
      }));
  }
  return {stays, food, itinerary};
}
