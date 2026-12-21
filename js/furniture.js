/**
 * 나도 있어냥 - 고양이의 집 꾸미기 (벽지, 바닥재, 가구 시스템)
 */

window.WALLPAPERS = [
  { id: 'cream', name: '따뜻한 크림 벽지', icon: '🧈', cost: 0, colorTop: '#f9efe1', colorBottom: '#f2e1c9', bonus: '기본 아늑함' },
  { id: 'sage', name: '포근한 세이지 그린', icon: '🌿', cost: 60, colorTop: '#e7f1e6', colorBottom: '#d6e7d4', bonus: '기분 회복 +10%' },
  { id: 'peach', name: '살구빛 파스텔', icon: '🍑', cost: 75, colorTop: '#fcece3', colorBottom: '#f8d8c8', bonus: '애정도 상승 +10%' },
  { id: 'sky', name: '맑은 하늘 구름', icon: '☁️', cost: 90, colorTop: '#e4f1fa', colorBottom: '#d1e7f5', bonus: '스트레스 완화' },
  { id: 'lavender', name: '잔잔한 라벤더 밤', icon: '🪻', cost: 110, colorTop: '#eee8f8', colorBottom: '#dfd5f0', bonus: '수면 회복 +15%' }
];

window.FLOORS = [
  { id: 'oak', name: '내추럴 오크 마루', icon: '🪵', cost: 0, color: '#dfbc94', lineColor: '#cfa57a', bonus: '기본 원목' },
  { id: 'walnut', name: '고급 월넛 마루', icon: '🌰', cost: 65, color: '#b98d66', lineColor: '#9e7450', bonus: '고양이 만족 +5' },
  { id: 'rug_pastel', name: '포근 크림 카펫', icon: '🧶', cost: 85, color: '#f0e2cf', lineColor: '#e2cfb8', bonus: '체력 회복 보너스' },
  { id: 'terrazzo', name: '모던 타일 바닥', icon: '⬜', cost: 95, color: '#e6e3de', lineColor: '#d2cec7', bonus: '청결 유지 보너스' }
];

window.FURNITURE_CATALOG = [
  {
    id: 'cushion',
    name: '폭신 도넛 방석',
    icon: '🍩',
    cost: 0, // 기본 제공!
    spotX: 270,
    spotY: 390,
    bonus: '고양이가 올라가 꿀잠을 잡니다',
    moodBonus: 0.4
  },
  {
    id: 'scratcher',
    name: '원목 스크래처',
    icon: '🪵',
    cost: 55,
    spotX: 125,
    spotY: 365,
    bonus: '기분 저하 완화 & 스트레스 해소',
    moodBonus: 0.6
  },
  {
    id: 'cat_tower',
    name: '3단 구름 캣타워',
    icon: '🗼',
    cost: 120,
    spotX: 731,
    spotY: 202,
    tiers: [
      { x: 688, y: 294 },
      { x: 731, y: 202 }
    ],
    bonus: '고양이가 2단·3단으로 점프해 올라가요!',
    moodBonus: 1.0
  },
  {
    id: 'hammock',
    name: '창가 햇살 해먹',
    icon: '🛋️',
    cost: 95,
    spotX: 430,
    spotY: 192,
    bonus: '창문 위 해먹으로 껑충 점프해 쉬어요!',
    moodBonus: 0.8
  },
  {
    id: 'catnip_pot',
    name: '싱그러운 캣닢 화분',
    icon: '🪴',
    cost: 70,
    spotX: 545,
    spotY: 380,
    bonus: '집 안 분위기 상쾌 + 기분 UP',
    moodBonus: 0.5
  },
  {
    id: 'mood_lamp',
    name: '달님 스탠드 조명',
    icon: '🌙',
    cost: 80,
    spotX: 78,
    spotY: 300,
    bonus: '밤에도 평화롭고 잔잔한 무드',
    moodBonus: 0.5
  }
];

/**
 * 고양이 개개인 전용 침대 카탈로그 (마리별 1개씩 맞춤 배치 가능)
 */
window.CAT_BED_CATALOG = [
  {
    id: 'basket_bed',
    name: '포근 라탄 바구니 침대',
    icon: '🧺',
    cost: 40,
    primary: '#d7a974',
    secondary: '#fff4e0',
    bonus: '아늑한 기본 개인 침대 (수면 회복 +20%)'
  },
  {
    id: 'toast_bed',
    name: '노릇노릇 식빵 침대',
    icon: '🍞',
    cost: 65,
    primary: '#e5a95c',
    secondary: '#fff1d0',
    bonus: '식빵 굽기 최적! 기분 & 활력 회복 +25%'
  },
  {
    id: 'strawberry_bed',
    name: '달콤 딸기 돔 침대',
    icon: '🍓',
    cost: 80,
    primary: '#ef768a',
    secondary: '#ffe6eb',
    bonus: '폭신한 지붕으로 안정감 최고! 애정/기분 +30%'
  },
  {
    id: 'cloud_bed',
    name: '몽글몽글 구름 침대',
    icon: '☁️',
    cost: 95,
    primary: '#dce9f7',
    secondary: '#ffffff',
    bonus: '구름 위 꿀잠! 수면 회복 +35%'
  },
  {
    id: 'shark_bed',
    name: '아기상어 동굴 침대',
    icon: '🦈',
    cost: 110,
    primary: '#6f9ec4',
    secondary: '#eef7fd',
    bonus: '장난꾸러기 냥이 최애 아지트! 기분/활력 +35%'
  },
  {
    id: 'star_wooden_bed',
    name: '별빛 원목 공주/왕자 침대',
    icon: '🌟',
    cost: 130,
    primary: '#b4875e',
    secondary: '#fdf0cb',
    bonus: '최고급 원목 프레임 개인 침대! 모든 회복 +40%'
  }
];

window.CAT_BED_SPOTS = [
  { x: 185, y: 468 },
  { x: 305, y: 468 },
  { x: 425, y: 468 },
  { x: 545, y: 468 },
  { x: 245, y: 416 },
  { x: 365, y: 416 },
  { x: 485, y: 416 },
  { x: 605, y: 416 }
];

window.getCatBedSpot = function (catIndex) {
  if (catIndex < window.CAT_BED_SPOTS.length) {
    return window.CAT_BED_SPOTS[catIndex];
  }
  // 8마리 초과 시에도 방 바닥 영역 안에 균등 배치
  const extraIdx = catIndex - window.CAT_BED_SPOTS.length;
  const col = extraIdx % 5;
  const row = Math.floor(extraIdx / 5) % 2;
  return {
    x: 155 + col * 118 + (row * 30),
    y: 382 + row * 48
  };
};
