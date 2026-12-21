/**
 * 나도 있어냥 - 고양이 품종, 성격, 성장 단계 및 데이터 정의
 * 기능0: 고양이 품종은 랜덤으로 항상 바뀜
 */

window.CAT_BREEDS = [
  {
    id: 'cheese_tabby',
    name: '코리안 숏헤어 (치즈태비)',
    shortName: '치즈태비',
    bodyColor: '#f4a950',
    secondaryColor: '#fff5e4',
    stripeColor: '#d97828',
    earInner: '#f7b7b7',
    eyeColor: '#5c8a3c',
    pattern: 'tabby',
    earType: 'normal',
    legScale: 1.0,
    fluff: 1.0,
    defaultNames: ['치즈', '망고', '호박', '누룽지'],
    desc: '길에서 만나도 다정하게 다가오는 한국인의 소울 고양이!'
  },
  {
    id: 'tuxedo',
    name: '코리안 숏헤어 (턱시도)',
    shortName: '턱시도',
    bodyColor: '#2d3138',
    secondaryColor: '#fafaf8',
    stripeColor: '#1d2026',
    earInner: '#e8a0a8',
    eyeColor: '#e8b931',
    pattern: 'tuxedo',
    earType: 'normal',
    legScale: 1.0,
    fluff: 1.0,
    defaultNames: ['까망이', '오레오', '턱시', '밤이'],
    desc: '멋진 정장을 입은 듯한 젠틀하고 엉뚱한 매력의 고양이.'
  },
  {
    id: 'calico',
    name: '삼색 고양이 (코숏)',
    shortName: '삼색이',
    bodyColor: '#fffaf2',
    secondaryColor: '#ee9446',
    stripeColor: '#3a3430',
    earInner: '#f5b0b6',
    eyeColor: '#75a347',
    pattern: 'calico',
    earType: 'normal',
    legScale: 1.0,
    fluff: 1.0,
    defaultNames: ['삼색이', '모찌', '콩떡', '단풍'],
    desc: '하양·주황·검정 세 가지 색이 어우러진 행운의 삼색이.'
  },
  {
    id: 'russian_blue',
    name: '러시안 블루',
    shortName: '러시안 블루',
    bodyColor: '#7b8794',
    secondaryColor: '#9aa5b1',
    stripeColor: '#616c78',
    earInner: '#d8a6b0',
    eyeColor: '#48c774',
    pattern: 'solid',
    earType: 'normal',
    legScale: 1.05,
    fluff: 1.0,
    defaultNames: ['블루', '미스티', '은비', '하늘'],
    desc: '에메랄드빛 눈동자와 은빛 털을 지닌 조용한 미소 천사.'
  },
  {
    id: 'siamese',
    name: '샴 고양이',
    shortName: '샴',
    bodyColor: '#f3e7d3',
    secondaryColor: '#594236',
    stripeColor: '#4a352b',
    earInner: '#8a6b5c',
    eyeColor: '#4fa3e3',
    pattern: 'point',
    earType: 'pointed',
    legScale: 1.05,
    fluff: 0.95,
    defaultNames: ['모카', '라떼', '코코', '카푸'],
    desc: '사파이어 눈동자와 포인트 털이 매력적인 수다쟁이.'
  },
  {
    id: 'scottish_fold',
    name: '스코티쉬 폴드',
    shortName: '스코티쉬 폴드',
    bodyColor: '#cfd5dc',
    secondaryColor: '#f7f8fa',
    stripeColor: '#9aa3ad',
    earInner: '#ebb3bc',
    eyeColor: '#e39a3b',
    pattern: 'bicolor',
    earType: 'folded',
    legScale: 0.95,
    fluff: 1.15,
    defaultNames: ['만두', '호빵', '구름', '포근'],
    desc: '동그란 얼굴과 접힌 귀로 집사의 심장을 녹이는 애교쟁이.'
  },
  {
    id: 'munchkin',
    name: '먼치킨 숏레그',
    shortName: '먼치킨',
    bodyColor: '#f2c185',
    secondaryColor: '#fff9ef',
    stripeColor: '#d99952',
    earInner: '#f7b7b7',
    eyeColor: '#5ca365',
    pattern: 'bicolor',
    earType: 'normal',
    legScale: 0.58,
    fluff: 1.08,
    defaultNames: ['짧뚱', '콩이', '푸딩', '두부'],
    desc: '아장아장 짧은 다리로 호기심 가득 뛰어다니는 귀염둥이.'
  },
  {
    id: 'ragdoll',
    name: '랙돌',
    shortName: '랙돌',
    bodyColor: '#faf6f0',
    secondaryColor: '#9b8373',
    stripeColor: '#7a6355',
    earInner: '#d8b2b6',
    eyeColor: '#58b4eb',
    pattern: 'point',
    earType: 'normal',
    legScale: 1.0,
    fluff: 1.32,
    defaultNames: ['솜이', '루나', '벨라', '마시멜로'],
    desc: '안아주면 인형처럼 푹 늘어지는 온순한 순둥이.'
  },
  {
    id: 'mackerel',
    name: '고등어태비 (코숏)',
    shortName: '고등어태비',
    bodyColor: '#989ca0',
    secondaryColor: '#eceef0',
    stripeColor: '#41464d',
    earInner: '#e7a8b0',
    eyeColor: '#8cb84b',
    pattern: 'tabby',
    earType: 'normal',
    legScale: 1.0,
    fluff: 1.0,
    defaultNames: ['고등어', '초밥', '보리', '멸치'],
    desc: '선명한 줄무늬가 영리하고 씩씩한 인상을 주는 탐험가.'
  },
  {
    id: 'persian',
    name: '페르시안 친칠라',
    shortName: '페르시안',
    bodyColor: '#ffffff',
    secondaryColor: '#eef2f5',
    stripeColor: '#d8dfe6',
    earInner: '#f5bcc4',
    eyeColor: '#59b59e',
    pattern: 'solid',
    earType: 'small',
    legScale: 0.92,
    fluff: 1.4,
    defaultNames: ['백설', '크림', '슈가', '눈송이'],
    desc: '구름처럼 풍성한 털을 자랑하는 우아한 공주/왕자님.'
  }
];

window.CAT_PERSONALITIES = [
  {
    id: 'affectionate',
    label: '애교쟁이',
    emoji: '💕',
    desc: '집사 손길을 좋아해 애정도가 빠르게 올라요',
    moodDecay: 1.0,
    affectionGain: 1.35,
    bathPenalty: 8,
    speechSuffix: '냥~♥'
  },
  {
    id: 'tsundere',
    label: '새침떼기',
    emoji: '😼',
    desc: '겉으론 툴툴대도 친해지면 은근히 챙겨줘요',
    moodDecay: 1.15,
    affectionGain: 0.95,
    bathPenalty: 14,
    speechSuffix: '흥, 냥.'
  },
  {
    id: 'foodie',
    label: '먹보 대장',
    emoji: '🍗',
    desc: '금방 배고파지지만 밥·간식 만족도가 최고예요',
    moodDecay: 1.0,
    hungerDecay: 1.3,
    affectionGain: 1.15,
    bathPenalty: 10,
    speechSuffix: '냠냥!'
  },
  {
    id: 'curious',
    label: '호기심 대장',
    emoji: '✨',
    desc: '창밖 구경과 장난감 사냥에 눈이 반짝여요',
    moodDecay: 1.05,
    energyDecay: 1.2,
    affectionGain: 1.1,
    bathPenalty: 9,
    speechSuffix: '냥?!'
  },
  {
    id: 'neat',
    label: '깔끔쟁이',
    emoji: '🫧',
    desc: '그루밍을 자주 하고 목욕도 얌전히 잘 참아요',
    moodDecay: 1.05,
    hygieneDecay: 1.25,
    affectionGain: 1.05,
    bathPenalty: 2,
    speechSuffix: '냥.'
  },
  {
    id: 'sleepyhead',
    label: '잠꾸러기',
    emoji: '😴',
    desc: '침대와 방석에서 느긋하게 자는 걸 제일 좋아해요',
    moodDecay: 0.9,
    energyDecay: 1.15,
    affectionGain: 1.1,
    bathPenalty: 7,
    speechSuffix: '후암...냥'
  },
  {
    id: 'coward',
    label: '소심한 겁쟁이',
    emoji: '🐾',
    desc: '조심스럽지만 마음을 열면 깊은 신뢰를 보여줘요',
    moodDecay: 1.12,
    affectionGain: 1.25,
    bathPenalty: 13,
    speechSuffix: '쪼끔...냥'
  },
  {
    id: 'bossy',
    label: '대장냥',
    emoji: '👑',
    desc: '집 안을 당당히 순찰하며 가구를 적극 활용해요',
    moodDecay: 1.05,
    affectionGain: 1.0,
    bathPenalty: 12,
    speechSuffix: '다냥!'
  },
  {
    id: 'playful',
    label: '에너자이저',
    emoji: '⚡',
    desc: '뛰어노는 걸 좋아해 놀이 시 성장 보너스가 높아요',
    moodDecay: 1.0,
    energyDecay: 1.25,
    affectionGain: 1.2,
    playGrowthBonus: 1.35,
    bathPenalty: 9,
    speechSuffix: '야호냥!'
  },
  {
    id: 'gentle',
    label: '온순한 힐링냥',
    emoji: '🌿',
    desc: '차분하고 평화로워 기분이 쉽게 나빠지지 않아요',
    moodDecay: 0.78,
    affectionGain: 1.2,
    bathPenalty: 4,
    speechSuffix: '포근냥~'
  }
];

window.GROWTH_STAGES = [
  { id: 'newborn', label: '갓 태어난 아깽이', minGrowth: 0, scale: 0.54, pitch: 1.38 },
  { id: 'kitten', label: '아기냥', minGrowth: 15, scale: 0.65, pitch: 1.28 },
  { id: 'junior', label: '캣초딩', minGrowth: 35, scale: 0.78, pitch: 1.16 },
  { id: 'teen', label: '청소년냥', minGrowth: 58, scale: 0.90, pitch: 1.06 },
  { id: 'young_adult', label: '늠름한 청년냥', minGrowth: 80, scale: 0.98, pitch: 1.00 },
  { id: 'adult', label: '완벽한 성묘', minGrowth: 100, scale: 1.06, pitch: 0.94 }
];

window.MEOW_SOUNDS = [
  { id: 'happy', name: '기분 좋은 야옹~', icon: '😺', desc: '반가울 때 내는 다정한 울음소리' },
  { id: 'kitten', name: '아기냥 삐약냐앙', icon: '🍼', desc: '작고 여린 아깽이의 울음소리' },
  { id: 'needy', name: '배고파 냐아앙~', icon: '🍚', desc: '밥이나 간식을 조르는 울음소리' },
  { id: 'purr', name: '행복한 골골송', icon: '💕', desc: '기분이 최고일 때 내는 그르릉 진동음' },
  { id: 'hiss', name: '카아악! 하악질', icon: '😾', desc: '화나거나 경계할 때 내는 하악소리' },
  { id: 'dislike', name: '우웅~ 싫어!', icon: '😿', desc: '목욕이나 싫은 행동에 불만을 표현하는 울음소리' },
  { id: 'chatter', name: '깍깍 채터링', icon: '🐦', desc: '창밖 새를 볼 때 내는 귀여운 깍깍 소리' }
];

window.FOOD_ITEMS = [
  { id: 'kibble', name: '바삭 건사료', icon: '🥣', cost: 0, hunger: 26, mood: 5, growth: 1.1, desc: '기본 사료 (무료)' },
  { id: 'salmon_meal', name: '연어 프리미엄 밥', icon: '🍲', cost: 18, hunger: 45, mood: 14, growth: 2.2, desc: '영양 만점 연어 화식' },
  { id: 'kitten_milk', name: '따뜻한 캣밀크', icon: '🥛', cost: 12, hunger: 22, mood: 12, energy: 10, growth: 1.5, desc: '부드럽고 고소한 우유' }
];

window.TREAT_ITEMS = [
  { id: 'churu', name: '마법의 츄르', icon: '🍡', cost: 15, hunger: 10, mood: 22, affection: 10, growth: 1.2, desc: '고양이가 눈을 감고 빠져드는 간식!' },
  { id: 'tuna_can', name: '황금 참치캔', icon: '🥫', cost: 25, hunger: 20, mood: 28, affection: 13, growth: 1.8, desc: '기분 저하도 단번에 해결!' },
  { id: 'catnip_treat', name: '개다래 트릿', icon: '🌿', cost: 20, hunger: 8, mood: 25, affection: 9, energy: 15, growth: 1.4, desc: '행복 호르몬 폭발!' }
];

window.TOY_ITEMS = [
  { id: 'feather', name: '깃털 낚싯대', icon: '🪶', mood: 14, energyCost: 7, affection: 5, desc: '마우스를 흔들며 놀아주세요' },
  { id: 'laser', name: '레이저 포인터', icon: '🔴', mood: 16, energyCost: 9, affection: 4, desc: '반짝이는 빨간 점을 쫓아와요' },
  { id: 'yarn', name: '털실 뭉치', icon: '🧶', mood: 12, energyCost: 6, affection: 6, desc: '통통 튕기는 귀여운 털실' }
];

window.pickRandomBreed = function (excludeIds = []) {
  const pool = window.CAT_BREEDS.filter((b) => !excludeIds.includes(b.id));
  const list = pool.length > 0 ? pool : window.CAT_BREEDS;
  return list[Math.floor(Math.random() * list.length)];
};

window.pickRandomPersonality = function (excludeIds = []) {
  const pool = window.CAT_PERSONALITIES.filter((p) => !excludeIds.includes(p.id));
  const list = pool.length > 0 ? pool : window.CAT_PERSONALITIES;
  return list[Math.floor(Math.random() * list.length)];
};

window.createRandomCat = function (options = {}) {
  const breed = options.breed || window.pickRandomBreed(options.excludeBreedIds || []);
  const p1 = options.personality || window.pickRandomPersonality(options.excludePersonalityIds || []);
  const namePool = breed.defaultNames;
  const baseName = options.name || namePool[Math.floor(Math.random() * namePool.length)];

  return {
    id: 'cat_' + Date.now() + '_' + Math.floor(Math.random() * 10000),
    name: baseName,
    breedId: breed.id,
    personalityId: p1.id,
    favoriteSnack: window.TREAT_ITEMS[Math.floor(Math.random() * window.TREAT_ITEMS.length)].id,

    // 성장 및 상태
    growth: 0, // 0 ~ 100 (100 도달 시 성묘 승리 조건 달성!)
    stage: 'newborn',
    adultCelebrated: false,
    isBornFromBreeding: !!options.isBornFromBreeding,
    bedId: options.bedId || null,

    // 5대 욕구 (0 ~ 100)
    hunger: 78,
    mood: 82,
    hygiene: 88,
    energy: 90,
    affection: 45,

    // 가출 위기 카운터 (기분/애정 극도로 낮을 때 증가)
    runawayRisk: 0,

    // 스테이지 내 물리/애니메이션 상태
    x: options.x || 380 + (Math.random() * 120 - 60),
    y: options.y || 395 + (Math.random() * 26 - 13),
    vx: 0,
    vy: 0,
    facing: 1, // 1: 오른쪽, -1: 왼쪽
    targetX: null,
    targetY: null,

    // AI 상태 머신
    aiState: 'idle', // idle, walking, sleeping, eating, playing, grooming, kneading, window_gazing, scratching, sulking, hiding, bath
    aiTimer: 2.5,
    aiTargetFurnitureId: null,
    thought: `여기가 새 집인가냥? 반갑다${p1.speechSuffix}`,
    thoughtTimer: 6,
    bubbleEmoji: '🐾',
    bubbleTimer: 3,

    // 애니메이션 세부 파라미터
    animTime: Math.random() * 10,
    blinkTimer: 2 + Math.random() * 3,
    isBlinking: false,
    purrTimer: 0,
    jumpOffset: 0,
    jumpVy: 0,
    soapLevel: 0,
    wetTimer: 0,
    angryShake: 0,
    pupilScale: 1.0
  };
};

window.getCatBreed = function (cat) {
  return window.CAT_BREEDS.find((b) => b.id === cat.breedId) || window.CAT_BREEDS[0];
};

window.getCatPersonality = function (cat) {
  return window.CAT_PERSONALITIES.find((p) => p.id === cat.personalityId) || window.CAT_PERSONALITIES[0];
};

window.getCatStageInfo = function (cat) {
  let stage = window.GROWTH_STAGES[0];
  for (const s of window.GROWTH_STAGES) {
    if (cat.growth >= s.minGrowth) stage = s;
  }
  return stage;
};
