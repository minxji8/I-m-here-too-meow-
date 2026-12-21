/**
 * 나도 있어냥 - 메인 게임 엔진 및 UI 컨트롤러
 */
(function () {
  const SAVE_KEY = 'nado_isseo_nyang_save_v1';

  const state = {
    day: 1,
    clockMinutes: 540, // 09:00 시작
    timeOfDay: 'morning',
    score: 0,
    coins: 150,
    reincarnationCount: 0,
    breedingUsed: false,
    discoveredBreeds: [],
    diaryLogs: [],

    house: {
      wallpaper: 'cream',
      floor: 'oak',
      ownedWallpapers: ['cream'],
      ownedFloors: ['oak'],
      ownedFurniture: ['cushion'],
      placedFurniture: ['cushion']
    },

    cats: [],
    activeCatId: null,

    activeTool: 'hand', // hand, groom, bath, play
    activeToy: 'feather',
    bathStep: 'soap', // soap -> rinse -> dry
    bathProgress: 0,
    isSleepingNight: false,
    sleepTimer: 0,
    bowlFoodTimer: 0,
    litterMess: 0,
    ended: false,

    mouse: {
      x: 420,
      y: 300,
      canvasX: 420,
      canvasY: 300,
      clientX: 0,
      clientY: 0,
      down: false,
      rightDown: false,
      inside: false,
      lastX: 420,
      lastY: 300,
      petCooldown: 0,
      playCooldown: 0
    }
  };

  const canvas = document.getElementById('game-canvas');
  const renderer = new window.GameRenderer(canvas);
  let adoptCandidates = [];
  let activeDecTab = 'furniture';
  let activeDiaryTab = 'logs';

  // ===== 유틸리티 =====
  function showToast(msg) {
    const container = document.getElementById('toast-container');
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(() => {
      el.remove();
    }, 3100);
  }

  function addDiaryLog(catName, text) {
    const entry = {
      day: state.day,
      time: formatClock(state.clockMinutes),
      catName,
      text
    };
    state.diaryLogs.unshift(entry);
    if (state.diaryLogs.length > 40) state.diaryLogs.pop();
  }

  function formatClock(totalMin) {
    const m = Math.floor(totalMin) % 1440;
    const hh = String(Math.floor(m / 60)).padStart(2, '0');
    const mm = String(m % 60).padStart(2, '0');
    return `${hh}:${mm}`;
  }

  function getActiveCat() {
    return state.cats.find((c) => c.id === state.activeCatId) || state.cats[0] || null;
  }

  function discoverBreed(breedId) {
    if (!state.discoveredBreeds.includes(breedId)) {
      state.discoveredBreeds.push(breedId);
    }
  }

  function addScoreAndCoins(cat, scoreGain, coinGain) {
    state.score += scoreGain;
    state.coins += coinGain;
  }

  function addGrowth(cat, amount) {
    if (!cat || state.ended) return;
    const prevStage = window.getCatStageInfo(cat);
    cat.growth = Math.min(100, cat.growth + amount);
    const nextStage = window.getCatStageInfo(cat);
    cat.stage = nextStage.id;
    if (nextStage.id !== prevStage.id && nextStage.id !== 'adult') {
      window.CatAudio.playChime([523.25, 659.25, 783.99]);
      renderer.addParticle(cat.x, cat.y - 45, '🌟');
      addDiaryLog(cat.name, `축하해요! ${cat.name}(이)가 '${nextStage.label}' 단계로 성장했어요!`);
      showToast(`🌱 ${cat.name}(이)가 '${nextStage.label}' 단계로 자랐어요!`);
    }
  }

  // ===== 저장 & 불러오기 =====
  function saveGame() {
    try {
      const payload = {
        day: state.day,
        clockMinutes: state.clockMinutes,
        score: state.score,
        coins: state.coins,
        reincarnationCount: state.reincarnationCount,
        breedingUsed: state.breedingUsed,
        discoveredBreeds: state.discoveredBreeds,
        diaryLogs: state.diaryLogs,
        house: state.house,
        cats: state.cats,
        activeCatId: state.activeCatId,
        litterMess: state.litterMess
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
    } catch (e) {}
  }

  function loadGame() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      const data = JSON.parse(raw);
      if (!data || !Array.isArray(data.cats) || data.cats.length === 0) return false;
      state.day = data.day || 1;
      state.clockMinutes = data.clockMinutes || 540;
      state.score = data.score || 0;
      state.coins = data.coins ?? 150;
      state.reincarnationCount = data.reincarnationCount || 0;
      state.breedingUsed = !!data.breedingUsed;
      state.litterMess = data.litterMess || 0;
      state.discoveredBreeds = data.discoveredBreeds || [];
      state.diaryLogs = data.diaryLogs || [];
      if (data.house) state.house = data.house;
      state.cats = data.cats;
      // 다묘 성격 중복 방지: 기존 저장된 고양이 중 성격이 겹치면 개성 있게 자동 분배
      const seenPersonalities = [];
      state.cats.forEach((c) => {
        if (!c.personalityId || seenPersonalities.includes(c.personalityId)) {
          c.personalityId = window.pickRandomPersonality(seenPersonalities).id;
        }
        seenPersonalities.push(c.personalityId);
      });
      state.activeCatId = data.activeCatId || state.cats[0].id;
      return true;
    } catch (e) {
      return false;
    }
  }

  function initNewCatSession(keepHouseAndStats = false) {
    const existingBreeds = keepHouseAndStats ? [] : [];
    const firstCat = window.createRandomCat({ excludeBreedIds: existingBreeds });
    discoverBreed(firstCat.breedId);

    if (!keepHouseAndStats) {
      state.day = 1;
      state.clockMinutes = 540;
      state.score = 0;
      state.coins = 150;
      state.reincarnationCount = 0;
      state.breedingUsed = false;
      state.litterMess = 0;
      state.discoveredBreeds = [firstCat.breedId];
      state.diaryLogs = [];
      state.house = {
        wallpaper: 'cream',
        floor: 'oak',
        ownedWallpapers: ['cream'],
        ownedFloors: ['oak'],
        ownedFurniture: ['cushion'],
        placedFurniture: ['cushion']
      };
    } else {
      state.reincarnationCount += 1;
      state.breedingUsed = false;
    }

    state.cats = [firstCat];
    state.activeCatId = firstCat.id;
    state.ended = false;
    state.litterMess = 0;
    state.isSleepingNight = false;
    state.activeTool = 'hand';
    setActiveTool('hand');

    const breed = window.getCatBreed(firstCat);
    addDiaryLog(firstCat.name, `새로운 인연 '${breed.name}' 품종의 아기냥 ${firstCat.name}(이)가 집에 찾아왔다!`);
    showToast(`🐾 새로운 ${breed.shortName} 아기냥 '${firstCat.name}'이(가) 찾아왔어요!`);
    saveGame();
    updateUI();
  }

  // ===== UI 업데이트 =====
  function updateUI() {
    const cat = getActiveCat();
    if (!cat) return;

    // 시간대 표시
    const hour = Math.floor((state.clockMinutes % 1440) / 60);
    let period = '따스한 아침';
    if (hour >= 12 && hour < 17) {
      period = '포근한 오후';
      state.timeOfDay = 'day';
    } else if (hour >= 17 && hour < 20) {
      period = '노을 지는 저녁';
      state.timeOfDay = 'sunset';
    } else if (hour >= 20 || hour < 6) {
      period = '고요한 밤';
      state.timeOfDay = 'night';
    } else {
      state.timeOfDay = 'morning';
    }
    document.getElementById('day-time-label').textContent = `${state.day}일차 · ${period} (${formatClock(state.clockMinutes)})`;

    document.getElementById('butler-score').textContent = Math.floor(state.score).toLocaleString();
    document.getElementById('nyang-coins').textContent = Math.floor(state.coins).toLocaleString();

    // 고양이 스위처 (다묘)
    const switcher = document.getElementById('cat-switcher');
    switcher.innerHTML = '';
    state.cats.forEach((c) => {
      const br = window.getCatBreed(c);
      const cp = window.getCatPersonality(c);
      const btn = document.createElement('button');
      btn.className = 'cat-tab' + (c.id === state.activeCatId ? ' active' : '');
      btn.title = `${cp.label}: ${cp.desc || ''}`;
      btn.innerHTML = `<span class="cat-tab-dot" style="background:${br.bodyColor}"></span><span>${c.name} ${cp.emoji}</span>`;
      btn.onclick = () => {
        state.activeCatId = c.id;
        updateUI();
      };
      switcher.appendChild(btn);
    });

    const adoptBtn = document.createElement('button');
    adoptBtn.className = 'adopt-btn';
    adoptBtn.textContent = `+ 새 고양이 입양 (현재 ${state.cats.length}마리)`;
    adoptBtn.onclick = openAdoptModal;
    switcher.appendChild(adoptBtn);

    // 프로필 카드
    const breed = window.getCatBreed(cat);
    const personality = window.getCatPersonality(cat);
    const stage = window.getCatStageInfo(cat);
    const favTreat = window.TREAT_ITEMS.find((t) => t.id === cat.favoriteSnack) || window.TREAT_ITEMS[0];

    document.getElementById('cat-stage-badge').textContent = stage.label;
    document.getElementById('cat-name').textContent = cat.name;
    document.getElementById('cat-breed').textContent = breed.name;

    const personalBed = cat.bedId ? window.CAT_BED_CATALOG.find((b) => b.id === cat.bedId) : null;
    const tagsEl = document.getElementById('cat-personality-tags');
    tagsEl.innerHTML = `
      <span class="p-tag" title="${personality.desc || ''}">${personality.emoji} ${personality.label}</span>
      <span class="p-tag">${favTreat.icon} 최애: ${favTreat.name}</span>
      ${personalBed ? `<span class="p-tag">${personalBed.icon} ${personalBed.name}</span>` : ''}
      ${cat.isBornFromBreeding ? `<span class="p-tag">🍼 교배로 태어난 아기냥</span>` : ''}
      ${state.reincarnationCount > 0 ? `<span class="p-tag">✨ ${state.reincarnationCount}회 환생</span>` : ''}
      ${personality.desc ? `<div style="width:100%;font-size:11.5px;color:#7a6a5c;margin-top:2px;">💬 ${personality.desc}</div>` : ''}
    `;

    const breedBtn = document.getElementById('tool-breed');
    if (breedBtn) {
      breedBtn.classList.toggle('disabled-btn', state.breedingUsed);
      breedBtn.querySelector('.action-label').textContent = state.breedingUsed ? '교배 완료(1회)' : '교배하기';
    }

    const litterBtn = document.getElementById('tool-litter');
    if (litterBtn) {
      litterBtn.querySelector('.action-label').textContent =
        state.litterMess > 0 ? `화장실 치우기 (${state.litterMess})` : '화장실 가기';
    }

    const growthPct = Math.min(100, Math.round(cat.growth));
    document.getElementById('growth-percent').textContent = `${growthPct}%`;
    document.getElementById('growth-bar').style.width = `${growthPct}%`;

    // 욕구 게이지
    const setBar = (id, val) => {
      const clamped = Math.max(0, Math.min(100, Math.round(val)));
      document.getElementById('bar-' + id).style.width = clamped + '%';
      document.getElementById('val-' + id).textContent = clamped;
    };
    setBar('hunger', cat.hunger);
    setBar('mood', cat.mood);
    setBar('hygiene', cat.hygiene);
    setBar('energy', cat.energy);
    setBar('affection', cat.affection);

    // AI 속마음
    document.getElementById('ai-state-label').textContent = window.CatAI.getStateLabel(cat.aiState);
    document.getElementById('ai-thought-text').textContent = `"${cat.thought}"`;

    // 가출 경고 배너
    const warnEl = document.getElementById('runaway-warning');
    if (cat.runawayRisk > 35 && !state.ended) {
      warnEl.classList.remove('hidden');
      document.getElementById('warning-cat-name').textContent = cat.name;
    } else {
      warnEl.classList.add('hidden');
    }
  }

  // ===== 액션 도구 & 팝오버 =====
  function setActiveTool(tool) {
    state.activeTool = tool;
    document.querySelectorAll('.action-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.tool === tool);
    });

    const banner = document.getElementById('mode-banner');
    const bannerText = document.getElementById('mode-banner-text');

    if (tool === 'bath') {
      const cat = getActiveCat();
      const p = window.getCatPersonality(cat);
      const stage = window.getCatStageInfo(cat);
      state.bathStep = 'soap';
      state.bathProgress = 0;
      if (cat.bathReturnX == null) { cat.bathReturnX = cat.x; cat.bathReturnY = cat.y; }
      cat.x = 165; cat.y = 345; cat.facing = -1;
      cat.aiState = 'bath';
      cat.soapLevel = 0;
      window.CatAI.express(cat, 'bath_start', addDiaryLog);
      if (p.id !== 'neat') {
        window.CatAudio.playMeow('dislike', stage.pitch);
      }
      banner.classList.remove('hidden');
      bannerText.textContent = '🫧 1단계: 마우스 스펀지로 고양이를 문질러 거품을 내주세요!';
    } else if (tool === 'play') {
      const toy = window.TOY_ITEMS.find((t) => t.id === state.activeToy);
      banner.classList.remove('hidden');
      bannerText.textContent = `${toy.icon} ${toy.name} 놀이 중! 마우스를 움직여 놀아주세요!`;
    } else {
      banner.classList.add('hidden');
      const cat = getActiveCat();
      if (cat && cat.aiState === 'bath') {
        cat.aiState = 'idle';
        cat.soapLevel = 0;
        if (cat.bathReturnX != null) { cat.x = cat.bathReturnX; cat.y = cat.bathReturnY; delete cat.bathReturnX; delete cat.bathReturnY; }
      }
    }
  }

  function showSubMenu(anchorBtn, items, onSelect) {
    const pop = document.getElementById('sub-menu-popover');
    pop.innerHTML = '';
    items.forEach((item) => {
      const btn = document.createElement('button');
      btn.className = 'sub-option-btn';
      btn.innerHTML = `
        <span style="font-size:22px">${item.icon}</span>
        <strong>${item.name}</strong>
        <small>${item.cost > 0 ? `🪙 ${item.cost}` : '무료'}</small>
      `;
      btn.title = item.desc;
      btn.onclick = () => {
        pop.classList.add('hidden');
        onSelect(item);
      };
      pop.appendChild(btn);
    });

    const rect = anchorBtn.getBoundingClientRect();
    pop.classList.remove('hidden');
    const popW = pop.offsetWidth || 320;
    const left = Math.max(12, Math.min(window.innerWidth - popW - 12, rect.left + rect.width / 2 - popW / 2));
    pop.style.left = `${left}px`;
    pop.style.top = `${rect.top - pop.offsetHeight - 10}px`;
  }

  function hideSubMenu() {
    document.getElementById('sub-menu-popover').classList.add('hidden');
  }

  // ===== 기능 1: 밥 주기 =====
  function giveFood(food) {
    const cat = getActiveCat();
    if (!cat || state.ended) return;
    if (food.cost > state.coins) {
      showToast('냥코인이 부족해요! 고양이를 쓰다듬거나 놀아주며 코인을 모아보세요.');
      return;
    }
    state.coins -= food.cost;
    state.bowlFoodTimer = 5;

    cat.aiState = 'eating';
    cat.aiTimer = 3.2;
    cat.targetX = 620;
    cat.targetY = 435;
    cat.facing = 1;

    const p = window.getCatPersonality(cat);
    const foodieBonus = p.id === 'foodie' ? 1.3 : 1.0;
    const wasHungry = cat.hunger < 85;
    cat.hunger = Math.min(100, cat.hunger + food.hunger);
    cat.litterNeed = Math.min(100, (cat.litterNeed || 0) + 22);
    cat.mood = Math.min(100, cat.mood + food.mood * foodieBonus);
    if (food.energy) cat.energy = Math.min(100, cat.energy + food.energy);
    addGrowth(cat, wasHungry ? food.growth : 0.25);
    cat.runawayRisk = Math.max(0, cat.runawayRisk - 25);

    addScoreAndCoins(cat, 18, 12);
    window.CatAudio.playEat();
    renderer.addParticle(cat.x, cat.y - 35, food.icon);
    cat.thought = `${food.name} 너무 맛있다냥! 냠냠냠~`;
    cat.bubbleEmoji = '😋';
    cat.bubbleTimer = 3;

    checkGrowthAndEndings(cat);
    saveGame();
    updateUI();
  }

  // ===== 기능 2: 간식 주기 =====
  function giveTreat(treat) {
    const cat = getActiveCat();
    if (!cat || state.ended) return;
    if (treat.cost > state.coins) {
      showToast('냥코인이 부족해요!');
      return;
    }
    state.coins -= treat.cost;

    const p = window.getCatPersonality(cat);
    const isFav = cat.favoriteSnack === treat.id;
    const bonusMul = (isFav ? 1.4 : 1.0) * (p.id === 'foodie' ? 1.2 : 1.0);

    const wasNotFullMood = cat.mood < 94;
    cat.hunger = Math.min(100, cat.hunger + treat.hunger);
    cat.mood = Math.min(100, cat.mood + treat.mood * bonusMul);
    cat.affection = Math.min(100, cat.affection + treat.affection * bonusMul);
    if (treat.energy) cat.energy = Math.min(100, cat.energy + treat.energy);
    addGrowth(cat, wasNotFullMood ? treat.growth * bonusMul : 0.2);
    cat.runawayRisk = Math.max(0, cat.runawayRisk - 40);
    cat.purrTimer = 3.5;

    addScoreAndCoins(cat, isFav ? 32 : 22, 16);
    window.CatAudio.playMeow('purr');
    renderer.addParticle(cat.x, cat.y - 40, '💖');
    renderer.addParticle(cat.x + 15, cat.y - 30, treat.icon);
    window.CatAI.express(cat, 'treat', addDiaryLog);
    if (isFav) {
      showToast(`🌟 ${cat.name}의 최애 간식이라 효과가 1.4배예요!`);
    }

    checkGrowthAndEndings(cat);
    saveGame();
    updateUI();
  }

  // ===== 기능 5: 같이 자기 =====
  function sleepTogether() {
    if (state.isSleepingNight || state.ended) return;
    state.isSleepingNight = true;
    state.sleepTimer = 4.5;
    setActiveTool('hand');

    state.cats.forEach((cat) => {
      cat.aiState = 'sleeping';
      window.CatAI.express(cat, 'night_sleep', addDiaryLog);
    });

    const stage = window.getCatStageInfo(getActiveCat());
    window.CatAudio.playMeow('sleepy', stage.pitch);
    showToast('🌙 불을 끄고 고양이와 포근하게 함께 잠듭니다...');
    updateUI();
  }

  // ===== 기능 6: 고양이 울음소리 듣기 (다양한 울음 / 하악소리 / 싫어하는 소리) =====
  function playSpecificCatSound(soundItem) {
    const cat = getActiveCat();
    if (!cat) return;
    const stage = window.getCatStageInfo(cat);
    window.CatAudio.playMeow(soundItem.id, stage.pitch);

    const emojiMap = {
      happy: '🎵',
      kitten: '🍼',
      needy: '🍚',
      purr: '💖',
      hiss: '💢',
      dislike: '😿',
      chatter: '🐦'
    };
    const thoughtMap = {
      happy: '야옹~ 기분 좋아서 집사 불렀다냥!',
      kitten: '삐약 냐앙~ 아기냥 시절 생각난다냥!',
      needy: '냐아아앙~ 집사야 맛있는 거 달라냥!',
      purr: '골골골골... 기분이 너무 평화롭다냥~',
      hiss: '카아악!! 깜짝 놀랐거나 화났다냥!!',
      dislike: '우우웅... 냐앙... 그건 진짜 싫다냥!!',
      chatter: '깍깍깍! 창밖에 새 날아가는 것 같다냥!'
    };
    renderer.addParticle(cat.x, cat.y - 45, emojiMap[soundItem.id] || '🎵');
    cat.bubbleEmoji = emojiMap[soundItem.id] || '🎶';
    cat.bubbleTimer = 2.6;
    cat.thought = thoughtMap[soundItem.id] || '야옹~';
    if (soundItem.id === 'hiss' || soundItem.id === 'dislike') {
      cat.angryShake = 0.4;
    }
    updateUI();
  }

  // ===== 마우스 인터랙션 (내 손 쓰다듬기 / 목욕 / 장난감 놀이) =====
  function getCanvasPos(e) {
    return renderer.screenToLogical2D(e.clientX, e.clientY);
  }

  function findCatUnderCursor(mx, my) {
    if (state.mouse.clientX && state.mouse.clientY) {
      const hit = renderer.raycastClick(state.mouse.clientX, state.mouse.clientY, state);
      if (hit && hit.kind === 'cat') {
        const found = state.cats.find((c) => c.id === hit.catId);
        if (found) return found;
      }
    }
    for (let i = state.cats.length - 1; i >= 0; i--) {
      const c = state.cats[i];
      const scale = window.getCatStageInfo(c).scale;
      const dist = Math.hypot(mx - c.x, my - (c.y - 10 * scale));
      if (dist < 62 * scale) return c;
    }
    return null;
  }

  function handleCanvasInteraction(dt) {
    const { x, y, down, lastX, lastY } = state.mouse;
    const moveDist = Math.hypot(x - lastX, y - lastY);
    state.mouse.lastX = x;
    state.mouse.lastY = y;

    if (state.mouse.petCooldown > 0) state.mouse.petCooldown -= dt;
    if (state.mouse.playCooldown > 0) state.mouse.playCooldown -= dt;

    if (!state.mouse.inside || state.isSleepingNight || state.ended) return;

    const targetCat = findCatUnderCursor(x, y);

    // 1. 내 손으로 쓰다듬기
    if (state.activeTool === 'hand' && down && targetCat && moveDist > 2 && state.mouse.petCooldown <= 0) {
      state.mouse.petCooldown = 0.55;
      const p = window.getCatPersonality(targetCat);
      const stage = window.getCatStageInfo(targetCat);
      if (targetCat.mood < 18 && Math.random() < 0.45) {
        // 기분이 너무 안 좋으면 반항(하악질/싫어하는 울음)!
        targetCat.angryShake = 0.45;
        window.CatAudio.playMeow(targetCat.mood < 10 ? 'hiss' : 'dislike', stage.pitch);
        renderer.addParticle(targetCat.x, targetCat.y - 40, '💢');
        targetCat.thought = '카아악! 만지지 마라냥! 지금 기분 완전 안 좋다냥!';
      } else {
        targetCat.purrTimer = 1.6;
        targetCat.mood = Math.min(100, targetCat.mood + 3.4);
        targetCat.affection = Math.min(100, targetCat.affection + 2.2 * p.affectionGain);
        targetCat.runawayRisk = Math.max(0, targetCat.runawayRisk - 6);
        addScoreAndCoins(targetCat, 6, 4);
        addGrowth(targetCat, 0.14);
        renderer.addParticle(targetCat.x, targetCat.y - 42, '💕');
        if (targetCat.affection > 65 && targetCat.mood > 75 && Math.random() < 0.16) {
          targetCat.aiState = 'kneading';
          targetCat.aiTimer = 5.0;
          targetCat.thought = '기분 좋아서 꾹꾹이 시작한다냥~ 🐾';
        }
        if (Math.random() < 0.35) window.CatAudio.playMeow('purr');
        if (Math.random() < 0.3) window.CatAI.express(targetCat, 'petting');
        checkGrowthAndEndings(targetCat);
      }
      updateUI();
    }

    // 2. 빗질/그루밍: 고양이를 직접 문질러 청결을 회복합니다.
    if (state.activeTool === 'groom' && down && targetCat && moveDist > 1) {
      targetCat.manualGroomCooldown = Math.max(0, (targetCat.manualGroomCooldown || 0) - dt);
      if (targetCat.manualGroomCooldown <= 0 && targetCat.hygiene < 100) {
        targetCat.manualGroomCooldown = 0.18;
        const before = targetCat.hygiene;
        targetCat.hygiene = Math.min(100, targetCat.hygiene + 1.8);
        targetCat.mood = Math.min(100, targetCat.mood + 0.15);
        targetCat.aiState = 'grooming';
        targetCat.aiTimer = 0.8;
        targetCat.thought = '집사가 빗질해줘서 털이 보송보송해지고 있다냥! 🪮';
        if (Math.random() < 0.35) renderer.addParticle(targetCat.x + (Math.random() * 18 - 9), targetCat.y - 28, '✨');
        if (before < 100 && targetCat.hygiene >= 100) {
          renderer.addParticle(targetCat.x, targetCat.y - 42, '🫧');
          showToast(`✨ ${targetCat.name}의 청결도가 가득 찼어요!`);
        }
        updateUI();
      }
    }

    // 3. 샤워시키기 (문질러 거품 -> 헹구기 -> 말리기)
    if (state.activeTool === 'bath' && down && targetCat && moveDist > 2) {
      const bannerText = document.getElementById('mode-banner-text');
      const p = window.getCatPersonality(targetCat);

      if (state.bathStep === 'soap') {
        targetCat.soapLevel = Math.min(100, targetCat.soapLevel + moveDist * 0.28);
        if (Math.random() < 0.45) {
          renderer.addSoapBubble(targetCat.x, targetCat.y - 18);
          window.CatAudio.playBubble();
        }
        if (targetCat.soapLevel >= 100) {
          state.bathStep = 'rinse';
          bannerText.textContent = '🚿 2단계: 샤워기로 거품을 깨끗이 헹궈주세요!';
          showToast('🫧 거품 가득! 이제 물로 헹궈주세요.');
        }
      } else if (state.bathStep === 'rinse') {
        targetCat.soapLevel = Math.max(0, targetCat.soapLevel - moveDist * 0.32);
        if (Math.random() < 0.5) {
          renderer.addParticle(targetCat.x, targetCat.y - 25, '💧', 40);
          window.CatAudio.playBubble();
        }
        if (targetCat.soapLevel <= 0) {
          state.bathStep = 'dry';
          state.bathProgress = 0;
          bannerText.textContent = '🧻 3단계: 수건으로 톡톡 닦아 말려주세요!';
          showToast('🚿 헹구기 완료! 수건으로 물기를 닦아주세요.');
        }
      } else if (state.bathStep === 'dry') {
        state.bathProgress += moveDist * 0.35;
        if (Math.random() < 0.25) renderer.addParticle(targetCat.x, targetCat.y - 30, '✨');
        if (state.bathProgress >= 100) {
          const wasDirty = targetCat.hygiene < 85;
          targetCat.hygiene = 100;
          targetCat.mood = Math.max(15, targetCat.mood - (p.bathPenalty || 8) + 12);
          targetCat.affection = Math.min(100, targetCat.affection + 5);
          addGrowth(targetCat, wasDirty ? 2.0 : 0.3);
          targetCat.aiState = 'grooming';
          if (targetCat.bathReturnX != null) { targetCat.x = targetCat.bathReturnX; targetCat.y = targetCat.bathReturnY; delete targetCat.bathReturnX; delete targetCat.bathReturnY; }
          addScoreAndCoins(targetCat, 35, 25);
          window.CatAudio.playChime();
          window.CatAI.express(targetCat, 'bath_done', addDiaryLog);
          showToast(`✨ ${targetCat.name} 목욕 완료! 뽀송해졌어요! (+25 냥코인)`);
          setActiveTool('hand');
          checkGrowthAndEndings(targetCat);
          saveGame();
          updateUI();
        }
      }
    }

    // 4. 장난감 놀아주기
    if (state.activeTool === 'play' && moveDist > 4 && state.mouse.playCooldown <= 0) {
      const cat = getActiveCat();
      if (!cat) return;
      const dist = Math.hypot(x - cat.x, y - cat.y);
      if (dist < 115 && cat.energy > 10) {
        state.mouse.playCooldown = 0.65;
        const p = window.getCatPersonality(cat);
        const toy = window.TOY_ITEMS.find((t) => t.id === state.activeToy) || window.TOY_ITEMS[0];
        const toyMoodMul = p.id === 'curious' || p.id === 'playful' ? 1.25 : 1.0;
        cat.jumpVy = 210;
        cat.mood = Math.min(100, cat.mood + toy.mood * 0.42 * toyMoodMul);
        cat.affection = Math.min(100, cat.affection + toy.affection * 0.42);
        cat.energy = Math.max(0, cat.energy - toy.energyCost * 0.45);
        addGrowth(cat, 0.65 * (p.playGrowthBonus || 1.0));
        cat.runawayRisk = Math.max(0, cat.runawayRisk - 12);
        addScoreAndCoins(cat, 14, 9);
        renderer.addParticle(cat.x, cat.y - 45, '⚡');
        if (Math.random() < 0.35) {
          window.CatAudio.playMeow('happy', window.getCatStageInfo(cat).pitch);
        }
        cat.thought = `${toy.name} 잡았다냥!! 역시 난 최고의 사냥꾼이다냥!`;
        cat.bubbleEmoji = toy.icon;
        cat.bubbleTimer = 2;
        checkGrowthAndEndings(cat);
        updateUI();
      }
    }
  }

  // ===== 승리 / 패배 체크 =====
  function checkGrowthAndEndings(cat) {
    if (state.ended) return;

    // 승리 조건: 새끼고양이를 성묘(growth >= 100)로 잘 키웠을 때!
    if (cat.growth >= 100 && !cat.adultCelebrated) {
      cat.adultCelebrated = true;
      cat.stage = 'adult';
      window.CatAudio.playChime([523.25, 659.25, 783.99, 1046.5, 1318.5]);
      showEndingModal('victory', cat);
      return;
    }
  }

  function showEndingModal(type, cat) {
    state.ended = true;
    const modal = document.getElementById('modal-ending');
    const breed = window.getCatBreed(cat);

    if (type === 'victory') {
      document.getElementById('ending-emoji').textContent = '🏆';
      document.getElementById('ending-title').textContent = `축하합니다! ${cat.name}(이)가 어엿한 성묘가 되었어요!`;
      document.getElementById('ending-subtitle').textContent = `${breed.name} · 최고의 집사 달성 (승리 조건 달성)`;
      document.getElementById('ending-letter').textContent =
        `집사에게 🐾\n\n` +
        `내가 손바닥만 한 아기냥이었을 때부터 매일 밥 챙겨주고, 쓰다듬어주고, 같이 잠들어줘서 고마워냥.\n` +
        `이 집은 세상에서 제일 따뜻하고 행복한 내 집이야!\n` +
        `앞으로도 나랑 오래오래 같이 살자냥! 꾹꾹~ 💖`;
      document.getElementById('ending-stats').innerHTML = `
        <span>📅 함께한 날: ${state.day}일</span>
        <span>💖 집사 점수: ${Math.floor(state.score)}점</span>
        <span>❤️ 애정도: ${Math.round(cat.affection)}</span>
      `;
      document.getElementById('ending-actions').innerHTML = `
        <button class="secondary-btn" id="btn-continue-after-win">계속 함께 살기</button>
        <button class="primary-btn" id="btn-win-reincarnate">새 인연으로 환생하기</button>
      `;
      document.getElementById('btn-continue-after-win').onclick = () => {
        state.ended = false;
        modal.classList.add('hidden');
      };
      document.getElementById('btn-win-reincarnate').onclick = () => {
        modal.classList.add('hidden');
        document.getElementById('modal-reincarnate').classList.remove('hidden');
      };
    } else {
      // 패배 조건: 가출
      window.CatAudio.playMeow('angry', 0.9);
      document.getElementById('ending-emoji').textContent = '🧳';
      document.getElementById('ending-title').textContent = `${cat.name}(이)가 집을 나갔어요...`;
      document.getElementById('ending-subtitle').textContent = '기분이 너무 오랫동안 좋지 않아 가출해 버렸습니다 (패배)';
      document.getElementById('ending-letter').textContent =
        `집사 보아라 😿\n\n` +
        `배도 고프고 심심하고 기분이 너무 안 좋았는데 집사가 잘 안 봐줘서 속상했다냥...\n` +
        `더 맛있는 츄르와 따뜻한 손길을 찾아 여행을 떠날게.\n` +
        `다음에 다시 만나면 그때는 내 마음도 꼭 알아줘냥...`;
      document.getElementById('ending-stats').innerHTML = `
        <span>📅 버틴 날: ${state.day}일</span>
        <span>💖 집사 점수: ${Math.floor(state.score)}점</span>
      `;
      document.getElementById('ending-actions').innerHTML = `
        <button class="secondary-btn" id="btn-lose-cat-re">고양이 환생 (집 유지)</button>
        <button class="primary-btn" id="btn-lose-owner-re">주인 환생 (처음부터)</button>
      `;
      document.getElementById('btn-lose-cat-re').onclick = () => {
        modal.classList.add('hidden');
        initNewCatSession(true);
      };
      document.getElementById('btn-lose-owner-re').onclick = () => {
        modal.classList.add('hidden');
        initNewCatSession(false);
      };
    }

    modal.classList.remove('hidden');
  }

  // ===== 집 꾸미기 모달 =====
  function renderDecorateModal() {
    const grid = document.getElementById('decorate-grid');
    const bedSelector = document.getElementById('bed-cat-selector');
    grid.innerHTML = '';

    if (activeDecTab === 'beds') {
      bedSelector.classList.remove('hidden');
      bedSelector.innerHTML = '';
      const targetCat = getActiveCat();
      state.cats.forEach((c) => {
        const br = window.getCatBreed(c);
        const btn = document.createElement('button');
        btn.className = 'cat-tab' + (c.id === targetCat.id ? ' active' : '');
        btn.innerHTML = `<span class="cat-tab-dot" style="background:${br.bodyColor}"></span><span>${c.name}의 침대</span>`;
        btn.onclick = () => {
          state.activeCatId = c.id;
          updateUI();
          renderDecorateModal();
        };
        bedSelector.appendChild(btn);
      });

      targetCat.ownedBedIds = targetCat.ownedBedIds || (targetCat.bedId ? [targetCat.bedId] : []);

      window.CAT_BED_CATALOG.forEach((bed) => {
        const owned = targetCat.ownedBedIds.includes(bed.id);
        const equipped = targetCat.bedId === bed.id;
        const card = document.createElement('div');
        card.className = 'shop-item' + (equipped ? ' equipped' : owned ? ' owned' : '');
        card.innerHTML = `
          <div class="shop-item-top">
            <span class="shop-item-icon">${bed.icon}</span>
            <div>
              <div class="shop-item-title">${bed.name}</div>
              <div class="shop-item-bonus">${bed.bonus}</div>
            </div>
          </div>
          <button class="shop-action-btn ${equipped ? 'placed' : owned ? 'owned-btn' : ''}">
            ${equipped ? `${targetCat.name} 침대 배치됨 (치우기)` : owned ? `${targetCat.name} 침대로 놓기` : `구매 & 배치 (🪙 ${bed.cost})`}
          </button>
        `;
        card.querySelector('button').onclick = () => {
          if (!owned) {
            if (state.coins < bed.cost) return showToast('냥코인이 부족해요!');
            state.coins -= bed.cost;
            targetCat.ownedBedIds.push(bed.id);
            targetCat.bedId = bed.id;
            window.CatAudio.playChime();
            showToast(`${bed.icon} ${targetCat.name} 전용 '${bed.name}'을(를) 놓아주었어요!`);
            addDiaryLog(targetCat.name, `집사가 내 이름이 적힌 '${bed.name}'을(를) 선물해 주었다냥!`);
          } else if (equipped) {
            targetCat.bedId = null;
          } else {
            targetCat.bedId = bed.id;
          }
          saveGame();
          updateUI();
          renderDecorateModal();
        };
        grid.appendChild(card);
      });
      return;
    }

    bedSelector.classList.add('hidden');

    if (activeDecTab === 'furniture') {
      window.FURNITURE_CATALOG.forEach((item) => {
        const owned = state.house.ownedFurniture.includes(item.id);
        const placed = state.house.placedFurniture.includes(item.id);
        const card = document.createElement('div');
        card.className = 'shop-item' + (placed ? ' equipped' : owned ? ' owned' : '');
        card.innerHTML = `
          <div class="shop-item-top">
            <span class="shop-item-icon">${item.icon}</span>
            <div>
              <div class="shop-item-title">${item.name}</div>
              <div class="shop-item-bonus">${item.bonus}</div>
            </div>
          </div>
          <button class="shop-action-btn ${placed ? 'placed' : owned ? 'owned-btn' : ''}">
            ${placed ? '배치됨 (클릭해 치우기)' : owned ? '집에 배치하기' : `구매하기 (🪙 ${item.cost})`}
          </button>
        `;
        card.querySelector('button').onclick = () => {
          if (!owned) {
            if (state.coins < item.cost) {
              showToast('냥코인이 부족해요!');
              return;
            }
            state.coins -= item.cost;
            state.house.ownedFurniture.push(item.id);
            state.house.placedFurniture.push(item.id);
            window.CatAudio.playChime();
            showToast(`${item.icon} ${item.name}을(를) 집에 배치했어요!`);
          } else if (placed) {
            state.house.placedFurniture = state.house.placedFurniture.filter((id) => id !== item.id);
          } else {
            state.house.placedFurniture.push(item.id);
          }
          saveGame();
          updateUI();
          renderDecorateModal();
        };
        grid.appendChild(card);
      });
    } else if (activeDecTab === 'wallpaper') {
      window.WALLPAPERS.forEach((wp) => {
        const owned = state.house.ownedWallpapers.includes(wp.id);
        const equipped = state.house.wallpaper === wp.id;
        const card = document.createElement('div');
        card.className = 'shop-item' + (equipped ? ' equipped' : owned ? ' owned' : '');
        card.innerHTML = `
          <div class="shop-item-top">
            <span class="shop-item-icon">${wp.icon}</span>
            <div>
              <div class="shop-item-title">${wp.name}</div>
              <div class="shop-item-bonus">${wp.bonus}</div>
            </div>
          </div>
          <button class="shop-action-btn ${equipped ? 'placed' : owned ? 'owned-btn' : ''}">
            ${equipped ? '적용 중' : owned ? '벽지 바르기' : `구매 (🪙 ${wp.cost})`}
          </button>
        `;
        card.querySelector('button').onclick = () => {
          if (!owned) {
            if (state.coins < wp.cost) return showToast('냥코인이 부족해요!');
            state.coins -= wp.cost;
            state.house.ownedWallpapers.push(wp.id);
          }
          state.house.wallpaper = wp.id;
          window.CatAudio.playChime();
          saveGame();
          updateUI();
          renderDecorateModal();
        };
        grid.appendChild(card);
      });
    } else {
      window.FLOORS.forEach((fl) => {
        const owned = state.house.ownedFloors.includes(fl.id);
        const equipped = state.house.floor === fl.id;
        const card = document.createElement('div');
        card.className = 'shop-item' + (equipped ? ' equipped' : owned ? ' owned' : '');
        card.innerHTML = `
          <div class="shop-item-top">
            <span class="shop-item-icon">${fl.icon}</span>
            <div>
              <div class="shop-item-title">${fl.name}</div>
              <div class="shop-item-bonus">${fl.bonus}</div>
            </div>
          </div>
          <button class="shop-action-btn ${equipped ? 'placed' : owned ? 'owned-btn' : ''}">
            ${equipped ? '적용 중' : owned ? '바닥 바꾸기' : `구매 (🪙 ${fl.cost})`}
          </button>
        `;
        card.querySelector('button').onclick = () => {
          if (!owned) {
            if (state.coins < fl.cost) return showToast('냥코인이 부족해요!');
            state.coins -= fl.cost;
            state.house.ownedFloors.push(fl.id);
          }
          state.house.floor = fl.id;
          window.CatAudio.playChime();
          saveGame();
          updateUI();
          renderDecorateModal();
        };
        grid.appendChild(card);
      });
    }
  }

  // ===== 일기 & 도감 & AI 설정 모달 =====
  function renderDiaryModal() {
    const box = document.getElementById('diary-content');
    box.innerHTML = '';

    if (activeDiaryTab === 'logs') {
      if (state.diaryLogs.length === 0) {
        box.innerHTML = '<div class="diary-entry">아직 기록된 고양이 일기가 없어요. 고양이와 놀아주고 돌봐주세요!</div>';
        return;
      }
      state.diaryLogs.forEach((log) => {
        const div = document.createElement('div');
        div.className = 'diary-entry';
        div.innerHTML = `
          <div class="diary-entry-meta">${log.day}일차 ${log.time} · ${log.catName}</div>
          <div>${log.text}</div>
        `;
        box.appendChild(div);
      });
    } else if (activeDiaryTab === 'pokedex') {
      const grid = document.createElement('div');
      grid.className = 'pokedex-grid';
      window.CAT_BREEDS.forEach((b) => {
        const found = state.discoveredBreeds.includes(b.id);
        const card = document.createElement('div');
        card.className = 'pokedex-card' + (found ? '' : ' locked');
        card.innerHTML = `
          <div style="width:36px;height:36px;border-radius:50%;margin:0 auto 8px;background:${b.bodyColor};border:2px solid #d7c4ae;"></div>
          <strong style="font-size:13px;">${found ? b.shortName : '???'}</strong>
          <p style="font-size:11px;color:#7a6a5c;margin-top:4px;">${found ? b.desc : '환생이나 입양을 통해 만날 수 있어요.'}</p>
        `;
        grid.appendChild(card);
      });
      box.appendChild(grid);
    } else {
      box.innerHTML = `
        <div class="diary-entry">
          <div class="diary-entry-meta">🧠 AI 고양이 두뇌 설정</div>
          <p style="margin-bottom:10px;">기본적으로 오프라인 자체 AI 엔진이 고양이의 성격과 욕구, 행동에 맞춰 자연스럽게 표현합니다.<br>원하신다면 Gemini API 키를 입력해 실시간 생성형 LLM 대화로 확장할 수도 있습니다 (브라우저 로컬에만 저장됩니다).</p>
          <div style="display:flex;gap:8px;">
            <input type="password" id="gemini-key-input" value="${window.CatAI.geminiApiKey}" placeholder="선택사항: Gemini API Key 입력" style="flex:1;padding:8px 10px;border-radius:10px;border:1.5px solid #e6d7c3;" />
            <button id="btn-save-api-key" class="primary-small-btn">저장</button>
          </div>
        </div>
      `;
      document.getElementById('btn-save-api-key').onclick = () => {
        const val = document.getElementById('gemini-key-input').value;
        window.CatAI.setApiKey(val);
        showToast(val.trim() ? '✨ Gemini AI 연결이 저장되었습니다!' : '기본 내장 AI 모드로 설정되었습니다.');
      };
    }
  }

  // ===== 교배 기능 (평생 1회 한정 -> 아기 고양이 탄생) =====
  function openBreedingModal() {
    if (state.breedingUsed) {
      showToast('💞 교배는 1회만 가능하며 이미 진행하여 더 이상 교배할 수 없어요!');
      return;
    }
    const parentCat = getActiveCat();
    if (!parentCat) return;

    const partnersGrid = document.getElementById('breeding-partners');
    partnersGrid.innerHTML = '';
    document.getElementById('baby-name-input').value = '';

    // 랜덤 3마리 짝꿍 후보 생성
    const shuffled = [...window.CAT_BREEDS].sort(() => Math.random() - 0.5).slice(0, 3);
    shuffled.forEach((partnerBreed) => {
      const card = document.createElement('div');
      card.className = 'shop-item';
      card.innerHTML = `
        <div class="shop-item-top">
          <div style="width:34px;height:34px;border-radius:50%;background:${partnerBreed.bodyColor};border:2px solid #d7c4ae;flex-shrink:0;"></div>
          <div>
            <div class="shop-item-title">${partnerBreed.shortName}</div>
            <div class="shop-item-bonus">${partnerBreed.desc}</div>
          </div>
        </div>
        <button class="shop-action-btn">이 고양이와 교배하기 (1회 한정)</button>
      `;
      card.querySelector('button').onclick = () => performBreeding(parentCat, partnerBreed);
      partnersGrid.appendChild(card);
    });

    document.getElementById('modal-breeding').classList.remove('hidden');
  }

  function performBreeding(parentCat, partnerBreed) {
    if (state.breedingUsed) return;
    state.breedingUsed = true;

    const parentBreed = window.getCatBreed(parentCat);
    const babyBreed = Math.random() < 0.5 ? parentBreed : partnerBreed;
    const customName = document.getElementById('baby-name-input').value.trim();

    const baby = window.createRandomCat({
      breed: babyBreed,
      excludePersonalityIds: state.cats.map((c) => c.personalityId),
      name: customName || undefined,
      isBornFromBreeding: true,
      x: Math.min(680, parentCat.x + 55),
      y: parentCat.y + 8
    });
    baby.thought = `응애냥! 엄마아빠(${parentCat.name} & ${partnerBreed.shortName}) 사이에서 태어났다냥!`;
    baby.bubbleEmoji = '🍼';
    baby.bubbleTimer = 4.5;

    discoverBreed(baby.breedId);
    state.cats.push(baby);
    state.activeCatId = baby.id;

    document.getElementById('modal-breeding').classList.add('hidden');
    window.CatAudio.playChime([523.25, 659.25, 783.99, 1046.5]);
    setTimeout(() => window.CatAudio.playMeow('kitten', 1.4), 260);
    renderer.addParticle(baby.x, baby.y - 45, '🍼');
    renderer.addParticle(baby.x - 16, baby.y - 35, '💖');
    renderer.addParticle(baby.x + 16, baby.y - 35, '💖');

    addDiaryLog(
      baby.name,
      `💞 기쁜 소식! ${parentCat.name}(${parentBreed.shortName})와 ${partnerBreed.shortName}의 교배로 아기냥 '${baby.name}'(${babyBreed.shortName})가 태어났어요!`
    );
    showToast(`🍼 축하해요! 아기 고양이 '${baby.name}'가 태어났습니다! (교배 완료)`);
    saveGame();
    updateUI();
  }

  // ===== 화장실 사용 & 치우기 =====
  function useLitterBox(cat) {
    if (!cat || state.ended) return;
    cat.litterNeed = 0;
    cat.aiState = 'using_litter';
    cat.aiTimer = 2.8;
    cat.mood = Math.min(100, cat.mood + 6);
    state.litterMess = Math.min(4, (state.litterMess || 0) + 1);
    renderer.addParticle(70, 324, '💩', -30);
    cat.thought = '시원하게 볼일 보고 모래 슥슥 덮었다냥! 🚽';
    cat.bubbleEmoji = '✨';
    cat.bubbleTimer = 2.8;
    window.CatAudio.playEat();
    updateUI();
  }

  function scoopLitterBox() {
    if (state.litterMess <= 0) {
      // 깨끗하면 활성 고양이를 화장실로 보내 볼일 보게 안내
      const cat = getActiveCat();
      if (!cat || state.ended) return;
      cat.aiState = 'walking';
      cat.targetX = 70;
      cat.targetY = 350;
      cat.pendingPerch = { type: 'litter' };
      cat.aiTimer = 5;
      showToast(`🚽 ${cat.name}에게 화장실을 안내했어요!`);
      updateUI();
      return;
    }
    const cleaned = state.litterMess;
    state.litterMess = 0;
    addScoreAndCoins(getActiveCat(), cleaned * 15, cleaned * 10);
    window.CatAudio.playChime();
    renderer.addParticle(70, 320, '✨');
    renderer.addParticle(86, 315, '🫧');
    state.cats.forEach((c) => {
      c.mood = Math.min(100, c.mood + 4);
    });
    showToast(`🧹 화장실을 깨끗하게 치웠어요! (+${cleaned * 10} 냥코인)`);
    saveGame();
    updateUI();
  }

  // ===== 다묘 입양 모달 (4칸 입양소 + 새로고침) =====
  function generateAdoptCandidates() {
    const ownedBreedIds = state.cats.map((c) => c.breedId);
    const usedPersonalities = state.cats.map((c) => c.personalityId);
    adoptCandidates = [];
    const batchBreeds = [...ownedBreedIds];
    const batchPersonalities = [...usedPersonalities];

    for (let i = 0; i < 4; i++) {
      const breed = window.pickRandomBreed(batchBreeds);
      const personality = window.pickRandomPersonality(batchPersonalities);
      batchBreeds.push(breed.id);
      batchPersonalities.push(personality.id);
      adoptCandidates.push({ breed, personality });
    }
  }

  function renderAdoptSlots() {
    const grid = document.getElementById('adopt-preview');
    if (!grid) return;
    grid.innerHTML = '';

    adoptCandidates.forEach((cand) => {
      const { breed, personality } = cand;
      const card = document.createElement('div');
      card.className = 'shop-item';
      card.innerHTML = `
        <div class="shop-item-top">
          <div style="width:40px;height:40px;border-radius:50%;background:${breed.bodyColor};border:2.5px solid #d7c4ae;flex-shrink:0;"></div>
          <div>
            <div class="shop-item-title">${breed.shortName}</div>
            <div class="shop-item-bonus">${personality.emoji} ${personality.label}</div>
          </div>
        </div>
        <p style="font-size:11.5px;color:#7a6a5c;line-height:1.4;">${breed.desc}<br>💬 ${personality.desc}</p>
        <button class="shop-action-btn">입양하기 (🪙 150)</button>
      `;
      card.querySelector('button').onclick = () => adoptSpecificCandidate(cand);
      grid.appendChild(card);
    });
  }

  function adoptSpecificCandidate(cand) {
    if (state.coins < 150) {
      showToast('새 고양이 입양에는 150 냥코인이 필요해요!');
      return;
    }
    state.coins -= 150;
    const newCat = window.createRandomCat({
      breed: cand.breed,
      personality: cand.personality,
      excludePersonalityIds: state.cats.map((c) => c.personalityId)
    });
    discoverBreed(newCat.breedId);
    state.cats.push(newCat);
    state.activeCatId = newCat.id;
    window.CatAudio.playChime();
    addDiaryLog(newCat.name, `새 식구 ${cand.breed.shortName} '${newCat.name}'(${cand.personality.label})이(가) 합류했어요!`);
    document.getElementById('modal-adopt').classList.add('hidden');
    showToast(`🎉 새 아기냥 '${newCat.name}'과(와) 함께하게 되었어요! (총 ${state.cats.length}마리)`);
    saveGame();
    updateUI();
  }

  function openAdoptModal() {
    generateAdoptCandidates();
    renderAdoptSlots();
    document.getElementById('modal-adopt').classList.remove('hidden');
  }

  // ===== 메인 게임 루프 (60FPS) =====
  let lastTime = performance.now();
  let saveAccumulator = 0;
  let uiAccumulator = 0;

  function gameLoop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    // 시간 경과 (약 2.5초마다 게임 내 10분 경과 -> 평화로운 리듬)
    if (!state.ended) {
      state.clockMinutes += dt * (state.isSleepingNight ? 38 : 3.5);
      if (state.clockMinutes >= 1440) {
        state.clockMinutes -= 1440;
        state.day += 1;
        state.coins += 20;
        showToast(`☀️ ${state.day}일차 아침이 밝았어요! (+20 냥코인)`);
      }

      if (state.bowlFoodTimer > 0) state.bowlFoodTimer -= dt;

      // 함께 자기 타이머
      if (state.isSleepingNight) {
        state.sleepTimer -= dt;
        state.cats.forEach((cat) => {
          const bedBonus = cat.bedId ? 1.35 : 1.0;
          cat.energy = Math.min(100, cat.energy + dt * 13 * bedBonus);
          cat.mood = Math.min(100, cat.mood + dt * 5 * bedBonus);
          addGrowth(cat, dt * 0.78 * bedBonus);
          cat.runawayRisk = Math.max(0, cat.runawayRisk - dt * 12);
        });
        if (state.sleepTimer <= 0) {
          state.isSleepingNight = false;
          state.clockMinutes = 480; // 아침 8시
          state.day += 1;
          addScoreAndCoins(getActiveCat(), 25, 25);
          window.CatAudio.playChime();
          showToast('☀️ 개운하게 자고 일어났어요! 고양이들이 쑥 자랐습니다.');
          state.cats.forEach((c) => {
            c.aiState = 'idle';
            checkGrowthAndEndings(c);
          });
        }
      }

      const placedFurniture = window.FURNITURE_CATALOG.filter((f) => state.house.placedFurniture.includes(f.id));
      const furnitureMoodBonus = placedFurniture.reduce((sum, f) => sum + (f.moodBonus || 0), 0);

      for (let catIdx = 0; catIdx < state.cats.length; catIdx++) {
        const cat = state.cats[catIdx];
        const p = window.getCatPersonality(cat);

        // 눈 깜빡임 & 물리
        cat.blinkTimer -= dt;
        if (cat.blinkTimer <= 0) {
          cat.isBlinking = !cat.isBlinking;
          cat.blinkTimer = cat.isBlinking ? 0.14 : 2.2 + Math.random() * 3.5;
        }
        if (cat.purrTimer > 0) cat.purrTimer -= dt;
        if (cat.bubbleTimer > 0) cat.bubbleTimer -= dt;
        if (cat.angryShake > 0) cat.angryShake -= dt;

        if (cat.jumpOffset > 0 || cat.jumpVy !== 0) {
          cat.jumpOffset += cat.jumpVy * dt;
          cat.jumpVy -= 760 * dt;
          if (cat.jumpOffset <= 0) {
            cat.jumpOffset = 0;
            cat.jumpVy = 0;
          }
        }

        // 욕구 자연 감소 (잔잔하고 여유로운 템포)
        if (!state.isSleepingNight) {
          cat.hunger = Math.max(0, cat.hunger - dt * 0.42 * (p.hungerDecay || 1));
          cat.litterNeed = Math.min(100, (cat.litterNeed || 0) + dt * 1.15);
          cat.hygiene = Math.max(0, cat.hygiene - dt * 0.24 * (p.hygieneDecay || 1));
          const bedSleepBonus = cat.aiState === 'sleeping' && cat.bedId ? -6.5 : -4.5;
          cat.energy = Math.max(0, cat.energy - dt * (cat.aiState === 'sleeping' ? bedSleepBonus : 0.28 * (p.energyDecay || 1)));
          cat.energy = Math.min(100, cat.energy);

          const hungerPenalty = cat.hunger < 22 ? 0.85 : 0;
          const hygienePenalty = cat.hygiene < 25 ? 0.5 : 0;
          const litterPenalty = state.litterMess >= 2 ? 0.22 * state.litterMess : 0;
          const netMoodDelta = furnitureMoodBonus * 0.12 - (0.32 * p.moodDecay + hungerPenalty + hygienePenalty + litterPenalty);
          cat.mood = Math.max(0, Math.min(100, cat.mood + dt * netMoodDelta));

          // 가출 위기 판정 (기분 12 이하 & 애정 25 이하일 때 서서히 위험 누적)
          if (cat.mood < 12) {
            cat.runawayRisk += dt * 3.2;
            if (cat.runawayRisk >= 100) {
              showEndingModal('runaway', cat);
              break;
            }
          } else if (cat.mood > 30) {
            cat.runawayRisk = Math.max(0, cat.runawayRisk - dt * 4);
          }

          // 기분이 좋으면 아주 천천히 성장
          if (cat.mood > 75 && cat.hunger > 50) {
            addGrowth(cat, dt * 0.032);
          }

          // 꾹꾹이 중일 때 귀여운 발자국/식빵 이펙트
          if (cat.aiState === 'kneading' && Math.random() < dt * 1.4) {
            renderer.addParticle(cat.x + 12 * cat.facing, cat.y - 10, Math.random() < 0.5 ? '🐾' : '🍞', -28);
          }
        }

        // AI 자율 행동
        window.CatAI.updateCatAI(cat, dt, {
          house: state.house,
          mouse: state.mouse,
          activeTool: state.activeTool,
          activeToy: state.activeToy,
          isSleepingNight: state.isSleepingNight,
          placedFurniture,
          onDiaryLog: addDiaryLog,
          catIndex: catIdx,
          litterMess: state.litterMess,
          onUseLitter: useLitterBox
        });
      }

      // 실제 게임 좌표에서 고양이끼리 밀어내어 몸통이 겹치지 않게 합니다.
      for (let i = 0; i < state.cats.length; i++) {
        for (let j = i + 1; j < state.cats.length; j++) {
          const a = state.cats[i];
          const b = state.cats[j];
          if (a.jumpAnim || b.jumpAnim || a.perchId || b.perchId || a.aiState === 'bath' || b.aiState === 'bath') continue;
          let dx = b.x - a.x;
          let dy = b.y - a.y;
          let dist = Math.hypot(dx, dy);
          const scaleA = window.getCatStageInfo(a).scale;
          const scaleB = window.getCatStageInfo(b).scale;
          const minDist = 70 * (scaleA + scaleB) * 0.5;
          if (dist >= minDist) continue;
          if (dist < 0.001) {
            const angle = (i + 1) * 1.73 + (j + 1) * 0.91;
            dx = Math.cos(angle); dy = Math.sin(angle); dist = 1;
          }
          const push = (minDist - dist) * 0.52;
          const nx = dx / dist;
          const ny = dy / dist;
          a.x = Math.max(72, Math.min(768, a.x - nx * push));
          a.y = Math.max(342, Math.min(482, a.y - ny * push));
          b.x = Math.max(72, Math.min(768, b.x + nx * push));
          b.y = Math.max(342, Math.min(482, b.y + ny * push));
          a.vx = (a.vx || 0) - nx * 10; b.vx = (b.vx || 0) + nx * 10;
          a.vy = (a.vy || 0) - ny * 6; b.vy = (b.vy || 0) + ny * 6;
        }
      }

      window.CatAI.updateSocialInteractions(state.cats, dt);
      handleCanvasInteraction(dt);
    }

    renderer.render(state, dt);

    uiAccumulator += dt;
    if (uiAccumulator >= 0.35) {
      uiAccumulator = 0;
      updateUI();
    }

    saveAccumulator += dt;
    if (saveAccumulator >= 5) {
      saveAccumulator = 0;
      saveGame();
    }

    requestAnimationFrame(gameLoop);
  }

  // ===== 이벤트 바인딩 =====
  function onEl(id, handler) {
    const el = document.getElementById(id);
    if (el) el.onclick = handler;
  }

  function bindEvents() {
    canvas.addEventListener('mouseenter', (e) => {
      state.mouse.inside = true;
      state.mouse.clientX = e.clientX;
      state.mouse.clientY = e.clientY;
      const pos = getCanvasPos(e);
      state.mouse.x = pos.x;
      state.mouse.y = pos.y;
      state.mouse.canvasX = pos.canvasX;
      state.mouse.canvasY = pos.canvasY;
      state.mouse.lastX = pos.x;
      state.mouse.lastY = pos.y;
    });
    canvas.addEventListener('mouseleave', () => {
      state.mouse.inside = false;
      state.mouse.down = false;
      state.mouse.rightDown = false;
    });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      renderer.camZoom = Math.max(0.65, Math.min(1.45, renderer.camZoom + (e.deltaY > 0 ? 0.08 : -0.08)));
    }, { passive: false });
    canvas.addEventListener('mousemove', (e) => {
      if (state.mouse.rightDown) {
        renderer.camYawOffset = Math.max(-1.1, Math.min(1.1, renderer.camYawOffset + (e.clientX - state.mouse.clientX) * 0.008));
        renderer.camPitchOffset = Math.max(-0.8, Math.min(1.0, renderer.camPitchOffset + (e.clientY - state.mouse.clientY) * 0.006));
      }
      state.mouse.clientX = e.clientX;
      state.mouse.clientY = e.clientY;
      const pos = getCanvasPos(e);
      state.mouse.x = pos.x;
      state.mouse.y = pos.y;
      state.mouse.canvasX = pos.canvasX;
      state.mouse.canvasY = pos.canvasY;
    });
    canvas.addEventListener('mousedown', (e) => {
      window.CatAudio.ensureContext();
      if (e.button === 2) {
        state.mouse.rightDown = true;
        return;
      }
      state.mouse.down = true;
      state.mouse.clientX = e.clientX;
      state.mouse.clientY = e.clientY;
      const pos = getCanvasPos(e);
      const hit3D = renderer.raycastClick(e.clientX, e.clientY, state);
      const clickedCat =
        hit3D && hit3D.kind === 'cat'
          ? state.cats.find((c) => c.id === hit3D.catId)
          : findCatUnderCursor(pos.x, pos.y);
      if (clickedCat && clickedCat.id !== state.activeCatId) {
        state.activeCatId = clickedCat.id;
        updateUI();
      }
      if (clickedCat && state.activeTool === 'hand') {
        const stage = window.getCatStageInfo(clickedCat);
        window.CatAudio.playMeow(clickedCat.mood < 20 ? 'angry' : 'happy', stage.pitch);
        renderer.addParticle(clickedCat.x, clickedCat.y - 40, '❤️');
        return;
      }

      // 3D 가구/화장실 직접 클릭 상호작용
      if (!clickedCat && state.activeTool === 'hand' && !state.isSleepingNight && !state.ended) {
        const activeCat = getActiveCat();
        // 1) 화장실 클릭
        if ((hit3D && hit3D.kind === 'litter') || (pos.x >= 35 && pos.x <= 115 && pos.y >= 290 && pos.y <= 370)) {
          scoopLitterBox();
          return;
        }
        // 2) 창문 위 해먹 클릭
        if (
          activeCat &&
          state.house.placedFurniture.includes('hammock') &&
          ((hit3D && hit3D.kind === 'hammock') || (pos.x >= 355 && pos.x <= 505 && pos.y >= 160 && pos.y <= 228))
        ) {
          activeCat.aiState = 'walking';
          activeCat.targetX = 430;
          activeCat.targetY = 352;
          activeCat.pendingPerch = { type: 'hammock' };
          activeCat.aiTimer = 6.5;
          showToast(`🪟 ${activeCat.name}(이)가 창문 위 해먹으로 점프하러 갑니다!`);
          return;
        }
        // 3) 3단 캣타워 클릭
        if (
          activeCat &&
          state.house.placedFurniture.includes('cat_tower') &&
          ((hit3D && hit3D.kind === 'cat_tower') || (pos.x >= 645 && pos.x <= 790 && pos.y >= 200 && pos.y <= 415))
        ) {
          activeCat.aiState = 'walking';
          activeCat.targetX = 684;
          activeCat.targetY = 392;
          activeCat.pendingPerch = { type: 'cat_tower', toTop: true };
          activeCat.aiTimer = 7.0;
          showToast(`🗼 ${activeCat.name}(이)가 캣타워 꼭대기로 올라갑니다!`);
        }
      }
    });
    window.addEventListener('mouseup', (e) => {
      if (e.button === 2) state.mouse.rightDown = false;
      state.mouse.down = false;
    });

    // 3D 카메라 프리셋 버튼
    document.querySelectorAll('.cam-btn').forEach((btn) => {
      btn.onclick = () => {
        document.querySelectorAll('.cam-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        renderer.setCameraPreset(btn.dataset.cam);
      };
    });

    // 하단 액션 버튼
    onEl('tool-hand', () => {
      hideSubMenu();
      setActiveTool('hand');
    });
    onEl('tool-feed', (e) => {
      showSubMenu(e.currentTarget, window.FOOD_ITEMS, giveFood);
    });
    onEl('tool-treat', (e) => {
      showSubMenu(e.currentTarget, window.TREAT_ITEMS, giveTreat);
    });
    onEl('tool-bath', () => {
      hideSubMenu();
      setActiveTool('bath');
    });
    onEl('tool-groom', () => {
      hideSubMenu();
      setActiveTool('groom');
      const banner = document.getElementById('mode-banner');
      const bannerText = document.getElementById('mode-banner-text');
      banner.classList.remove('hidden');
      bannerText.textContent = '🪮 청결을 올릴 고양이를 마우스로 부드럽게 문질러 빗질해주세요!';
    });
    onEl('tool-play', (e) => {
      showSubMenu(e.currentTarget, window.TOY_ITEMS, (toy) => {
        state.activeToy = toy.id;
        setActiveTool('play');
      });
    });
    onEl('tool-sleep', () => {
      hideSubMenu();
      sleepTogether();
    });
    onEl('tool-meow', (e) => {
      showSubMenu(e.currentTarget, window.MEOW_SOUNDS, playSpecificCatSound);
    });
    onEl('tool-breed', () => {
      hideSubMenu();
      openBreedingModal();
    });
    onEl('tool-litter', () => {
      hideSubMenu();
      scoopLitterBox();
    });
    onEl('tool-decorate', () => {
      hideSubMenu();
      renderDecorateModal();
      document.getElementById('modal-decorate').classList.remove('hidden');
    });

    onEl('btn-cancel-mode', () => setActiveTool('hand'));

    // 상단 아이콘 버튼
    document.getElementById('btn-sound').onclick = (e) => {
      const on = window.CatAudio.toggleSound();
      e.currentTarget.textContent = on ? '🔊' : '🔇';
      e.currentTarget.classList.toggle('muted', !on);
    };
    document.getElementById('btn-bgm').onclick = (e) => {
      const on = window.CatAudio.toggleBgm();
      e.currentTarget.classList.toggle('muted', !on);
      showToast(on ? '🎵 잔잔한 오르골 배경음악이 시작됩니다.' : '배경음악을 껐어요.');
    };
    document.getElementById('btn-diary').onclick = () => {
      renderDiaryModal();
      document.getElementById('modal-diary').classList.remove('hidden');
    };
    document.getElementById('btn-reincarnate').onclick = () => {
      document.getElementById('modal-reincarnate').classList.remove('hidden');
    };

    // 개인 침대 바로가기 & 이름 바꾸기
    document.getElementById('btn-cat-bed').onclick = () => {
      activeDecTab = 'beds';
      document.querySelectorAll('[data-dec-tab]').forEach((t) => {
        t.classList.toggle('active', t.dataset.decTab === 'beds');
      });
      renderDecorateModal();
      document.getElementById('modal-decorate').classList.remove('hidden');
    };
    document.getElementById('btn-rename-cat').onclick = () => {
      const cat = getActiveCat();
      if (!cat) return;
      const next = prompt('고양이의 새 이름을 지어주세요:', cat.name);
      if (next && next.trim()) {
        cat.name = next.trim().slice(0, 12);
        saveGame();
        updateUI();
      }
    };

    // AI 고양이에게 말 걸기
    const sendChat = async () => {
      const input = document.getElementById('user-chat-input');
      const text = input.value.trim();
      if (!text) return;
      const cat = getActiveCat();
      if (!cat) return;
      input.value = '';
      window.CatAudio.playMeow('happy', window.getCatStageInfo(cat).pitch);
      await window.CatAI.replyToUser(cat, text);
      addDiaryLog(cat.name, `집사: "${text}" → ${cat.thought}`);
      updateUI();
    };
    document.getElementById('btn-send-chat').onclick = sendChat;
    document.getElementById('user-chat-input').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') sendChat();
    });

    // 모달 닫기
    document.querySelectorAll('.close-modal-btn').forEach((btn) => {
      btn.onclick = () => document.getElementById(btn.dataset.close).classList.add('hidden');
    });

    // 꾸미기 탭
    document.querySelectorAll('[data-dec-tab]').forEach((tab) => {
      tab.onclick = () => {
        document.querySelectorAll('[data-dec-tab]').forEach((t) => t.classList.remove('active'));
        tab.classList.add('active');
        activeDecTab = tab.dataset.decTab;
        renderDecorateModal();
      };
    });

    // 일기 탭
    document.querySelectorAll('[data-diary-tab]').forEach((tab) => {
      tab.onclick = () => {
        document.querySelectorAll('[data-diary-tab]').forEach((t) => t.classList.remove('active'));
        tab.classList.add('active');
        activeDiaryTab = tab.dataset.diaryTab;
        renderDiaryModal();
      };
    });

    // 입양소 4칸 새로고침
    onEl('btn-refresh-adopt', () => {
      generateAdoptCandidates();
      renderAdoptSlots();
    });

    // 환생 (기능 7)
    onEl('btn-reincarnate-cat', () => {
      document.getElementById('modal-reincarnate').classList.add('hidden');
      initNewCatSession(true);
    });
    onEl('btn-reincarnate-owner', () => {
      document.getElementById('modal-reincarnate').classList.add('hidden');
      initNewCatSession(false);
    });

    // 바깥 클릭 시 서브메뉴 닫기
    document.addEventListener('click', (e) => {
      const pop = document.getElementById('sub-menu-popover');
      if (!pop.contains(e.target) && !e.target.closest('.action-btn')) {
        hideSubMenu();
      }
    });
  }


  // ===== 멀티플레이 브리지 (기존 싱글플레이 로직은 그대로 유지) =====
  window.NyangGameBridge = {
    exportState() {
      return JSON.parse(JSON.stringify({
        day: state.day, clockMinutes: state.clockMinutes, timeOfDay: state.timeOfDay,
        score: state.score, coins: state.coins, reincarnationCount: state.reincarnationCount,
        breedingUsed: state.breedingUsed, discoveredBreeds: state.discoveredBreeds,
        diaryLogs: state.diaryLogs, house: state.house, cats: state.cats,
        activeCatId: state.activeCatId, activeTool: state.activeTool,
        activeToy: state.activeToy, bathStep: state.bathStep, bathProgress: state.bathProgress,
        isSleepingNight: state.isSleepingNight, sleepTimer: state.sleepTimer,
        bowlFoodTimer: state.bowlFoodTimer, litterMess: state.litterMess, ended: state.ended
      }));
    },
    importState(data) {
      if (!data || !Array.isArray(data.cats) || !data.cats.length) return;
      const keys = ['day','clockMinutes','timeOfDay','score','coins','reincarnationCount',
        'breedingUsed','discoveredBreeds','diaryLogs','house','cats','activeCatId',
        'activeTool','activeToy','bathStep','bathProgress','isSleepingNight','sleepTimer',
        'bowlFoodTimer','litterMess','ended'];
      keys.forEach(k => { if (data[k] !== undefined) state[k] = data[k]; });
      updateUI();
      renderer.render(state, 0);
    }
  };

  // ===== 초기화 =====
  if (!loadGame()) {
    initNewCatSession(false);
  } else {
    updateUI();
  }
  bindEvents();
  requestAnimationFrame(gameLoop);
})();
