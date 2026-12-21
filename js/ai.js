/**
 * 나도 있어냥 - AI 고양이 두뇌 & 행동/표현 엔진
 * 기능8: AI가 고양이가 되어 스스로 판단하고 행동하며 감정과 언어로 표현합니다.
 */
class CatAIBrain {
  constructor() {
    this.geminiApiKey = localStorage.getItem('nado_cat_gemini_key') || '';
  }

  setApiKey(key) {
    this.geminiApiKey = (key || '').trim();
    if (this.geminiApiKey) {
      localStorage.setItem('nado_cat_gemini_key', this.geminiApiKey);
    } else {
      localStorage.removeItem('nado_cat_gemini_key');
    }
  }

  getStateLabel(state) {
    const map = {
      idle: '느긋하게 쉬는 중',
      walking: '집 안을 어슬렁거리는 중',
      sleeping: '새근새근 잠든 중',
      eating: '냠냠 맛있게 먹는 중',
      playing: '신나게 사냥 놀이 중',
      grooming: '할짝할짝 그루밍 중',
      fighting: '친구와 장난으로 냥냥펀치 중',
      kneading: '기분 좋아서 꾹꾹이 중',
      window_gazing: '창밖 새 구경 중',
      scratching: '스크래처 벅벅 긁는 중',
      sulking: '기분 토라져서 삐진 중',
      hiding: '구석에 웅크려 숨은 중',
      approaching: '집사 손길 따라오는 중',
      bath: '뽀득뽀득 목욕 중',
      using_litter: '화장실에서 모래 덮는 중'
    };
    return map[state] || '두리번거리는 중';
  }

  startJumpTo(cat, endX, endY, perchId = null, nextState = 'idle', duration = 0.56) {
    cat.facing = endX >= cat.x ? 1 : -1;
    cat.jumpAnim = {
      startX: cat.x,
      startY: cat.y,
      endX,
      endY,
      t: 0,
      duration,
      perchId,
      nextState
    };
    cat.targetX = null;
    cat.targetY = null;
  }

  /**
   * 매 프레임 AI 고양이의 자율 행동 결정 및 이동 처리
   */
  updateCatAI(cat, dt, context) {
    const { house, mouse, activeTool, activeToy, isSleepingNight, placedFurniture, onDiaryLog, catIndex = 0 } = context;
    const personality = window.getCatPersonality(cat);
    const personalBed = cat.bedId ? window.CAT_BED_CATALOG.find((b) => b.id === cat.bedId) : null;
    const bedSpot = personalBed ? window.getCatBedSpot(catIndex) : null;

    // 고양이마다 사회적 행동의 대기시간을 따로 관리합니다.
    cat.socialCooldown = Math.max(0, (cat.socialCooldown || 0) - dt);
    if (cat.socialAction && cat.socialActionTimer > 0) {
      cat.socialActionTimer -= dt;
      cat.aiState = cat.socialAction === 'fight' ? 'fighting' : 'grooming';
      cat.targetX = null;
      cat.targetY = null;
      if (cat.socialActionTimer <= 0) {
        cat.socialAction = null;
        cat.socialPartnerId = null;
        cat.aiState = 'idle';
        cat.socialCooldown = 10 + Math.random() * 12;
      }
      return;
    }

    // 0. 점프 / 캣타워 등반 포물선 애니메이션 진행 중
    if (cat.jumpAnim) {
      const j = cat.jumpAnim;
      j.t += dt;
      const u = Math.min(1, j.t / j.duration);
      const ease = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      cat.x = j.startX + (j.endX - j.startX) * ease;
      cat.y = j.startY + (j.endY - j.startY) * ease;
      cat.jumpOffset = Math.sin(u * Math.PI) * 52;
      if (u >= 1) {
        cat.x = j.endX;
        cat.y = j.endY;
        cat.jumpOffset = 0;
        cat.perchId = j.perchId;
        cat.aiState = j.nextState;
        cat.jumpAnim = null;

        // 캣타워 다음 단으로 연속 점프
        if (cat.climbQueue && cat.climbQueue.length > 0) {
          const nextHop = cat.climbQueue.shift();
          this.startJumpTo(cat, nextHop.x, nextHop.y, nextHop.perchId, 'idle', 0.48);
        }
      }
      return;
    }

    // 대기 중인 가구 / 화장실 도착 체크
    if (cat.pendingPerch && cat.targetX === null && cat.targetY === null) {
      const pending = cat.pendingPerch;
      cat.pendingPerch = null;
      if (pending.type === 'hammock') {
        this.startJumpTo(cat, 430, 192, 'hammock', 'window_gazing', 0.58);
        cat.thought = `창문 위 해먹으로 껑충 점프! 햇살이 최고다${personality.speechSuffix}`;
        cat.bubbleEmoji = '🪟';
        cat.bubbleTimer = 3.2;
        return;
      }
      if (pending.type === 'cat_tower') {
        cat.climbQueue = pending.toTop ? [{ x: 731, y: 202, perchId: 'cat_tower' }] : [];
        this.startJumpTo(cat, 688, 294, 'cat_tower', 'idle', 0.5);
        cat.thought = `캣타워 위로 폴짝! 높은 곳이 역시 내 자리다${personality.speechSuffix}`;
        cat.bubbleEmoji = '🗼';
        cat.bubbleTimer = 3.2;
        return;
      }
      if (pending.type === 'litter' && context.onUseLitter) {
        context.onUseLitter(cat);
        return;
      }
    }

    if (isSleepingNight) {
      if (cat.perchId) {
        this.startJumpTo(cat, 430, 365, null, 'sleeping', 0.52);
        return;
      }
      cat.aiState = 'sleeping';
      if (bedSpot) {
        cat.targetX = bedSpot.x;
        cat.targetY = bedSpot.y - 6;
      } else {
        cat.targetX = 330 + catIndex * 65;
        cat.targetY = 410;
      }
      this.moveTowardsTarget(cat, dt, 75);
      return;
    }

    if (cat.aiState === 'bath' || cat.aiState === 'eating') {
      if (cat.aiState === 'eating' && cat.targetX !== null) {
        this.moveTowardsTarget(cat, dt, 130);
      }
      // 전용 상호작용 중에는 타이머 끝날 때까지 유지
      cat.aiTimer -= dt;
      if (cat.aiTimer <= 0 && cat.aiState === 'eating') {
        cat.aiState = 'grooming';
        cat.aiTimer = 3.2;
        this.express(cat, 'after_eat', onDiaryLog);
      }
      return;
    }

    // 장난감 모드일 때는 마우스(장난감)를 주시/추격! (호기심/에너자이저는 더 빠르게 달려듬)
    if (activeTool === 'play' && mouse.inside && cat.energy > 12 && cat.mood > 18) {
      cat.aiState = 'playing';
      cat.pupilScale = 1.45;
      const chaseSpeed =
        personality.id === 'playful' || personality.id === 'curious'
          ? 190
          : personality.id === 'sleepyhead'
          ? 120
          : 155;
      // 레이저는 고양이마다 다른 각도·거리의 목표점을 추적합니다.
      // 따라서 여러 마리가 한 점에 포개지지 않고 각자 다른 궤적으로 달려듭니다.
      let targetX = mouse.x;
      let targetY = Math.max(335, Math.min(475, mouse.y));
      if (activeToy === 'laser') {
        if (cat.laserOrbitAngle == null) {
          const seed = String(cat.id || cat.name).split('').reduce((v, ch) => (v * 31 + ch.charCodeAt(0)) >>> 0, 7);
          cat.laserOrbitAngle = (seed % 6283) / 1000;
          cat.laserOrbitRadius = 18 + (seed % 27);
          cat.laserSpeedFactor = 0.78 + ((seed >>> 5) % 48) / 100;
        }
        const phase = cat.laserOrbitAngle + Math.sin((cat.animTime || 0) + catIndex * 1.71) * 0.55;
        targetX += Math.cos(phase) * cat.laserOrbitRadius;
        targetY += Math.sin(phase) * cat.laserOrbitRadius * 0.62;
      }
      const dx = targetX - cat.x;
      const dy = targetY - cat.y;
      const dist = Math.hypot(dx, dy);
      const individualSpeed = chaseSpeed * (activeToy === 'laser' ? (cat.laserSpeedFactor || 1) : 1);
      if (dist > 34 + (catIndex % 3) * 5) {
        cat.targetX = targetX - Math.sign(dx || 1) * (18 + (catIndex % 3) * 5);
        cat.targetY = targetY;
        this.moveTowardsTarget(cat, dt, individualSpeed);
      } else {
        cat.facing = dx >= 0 ? 1 : -1;
        // 목표에 도착하면 짧게 몸을 낮췄다가 다시 쫓는 개별 사냥 동작
        cat.laserPounce = Math.max(0, (cat.laserPounce || 0) - dt);
        if (!cat.laserPounce && Math.random() < dt * (0.7 + (catIndex % 3) * 0.35)) {
          cat.laserPounce = 0.28 + (catIndex % 4) * 0.08;
          cat.jumpVy = Math.max(cat.jumpVy || 0, 95 + (catIndex % 3) * 22);
        }
      }
      return;
    } else {
      cat.pupilScale += (1.0 - cat.pupilScale) * Math.min(1, dt * 5);
    }

    // 기분이 매우 안 좋으면 방해/반항 행동(삐짐/숨기) — 겁쟁이는 더 일찍 숨음
    const upsetThreshold = personality.id === 'coward' ? 30 : personality.id === 'gentle' ? 18 : 25;
    if (cat.mood < upsetThreshold) {
      if (cat.aiState !== 'sulking' && cat.aiState !== 'hiding') {
        cat.aiState = cat.mood < 14 || personality.id === 'coward' ? 'hiding' : 'sulking';
        cat.aiTimer = 5;
        cat.targetX = cat.aiState === 'hiding' ? 95 : 150;
        cat.targetY = 445;
        this.express(cat, 'upset', onDiaryLog);
      }
      this.moveTowardsTarget(cat, dt, 80);
      cat.aiTimer -= dt;
      if (cat.aiTimer <= 0) {
        cat.aiTimer = 4;
        this.express(cat, 'upset', onDiaryLog);
      }
      return;
    }

    // 일반 이동 중 처리 (에너자이저는 발걸음이 경쾌하고 빠름)
    if (cat.targetX !== null && cat.targetY !== null) {
      const walkSpeed = personality.id === 'playful' ? 115 : personality.id === 'sleepyhead' ? 62 : 85;
      const arrived = this.moveTowardsTarget(cat, dt, walkSpeed);
      if (arrived) {
        cat.targetX = null;
        cat.targetY = null;
      }
    }

    cat.aiTimer -= dt;
    if (cat.aiTimer <= 0) {
      this.chooseNextAction(cat, placedFurniture, mouse, onDiaryLog, personalBed, bedSpot, context.litterMess || 0);
    }
  }

  updateSocialInteractions(cats, dt) {
    if (!Array.isArray(cats) || cats.length < 2) return;
    for (let i = 0; i < cats.length; i++) {
      const a = cats[i];
      if (!a || a.socialAction || (a.socialCooldown || 0) > 0 || a.jumpAnim || a.aiState === 'bath' || a.aiState === 'eating') continue;
      for (let j = i + 1; j < cats.length; j++) {
        const b = cats[j];
        if (!b || b.socialAction || (b.socialCooldown || 0) > 0 || b.jumpAnim || b.aiState === 'bath' || b.aiState === 'eating') continue;
        const distance = Math.hypot(a.x - b.x, a.y - b.y);
        if (distance > 122 || distance < 1) continue;

        const pa = window.getCatPersonality(a);
        const pb = window.getCatPersonality(b);
        const spirited = ['tsundere', 'bossy', 'playful'].includes(pa.id) || ['tsundere', 'bossy', 'playful'].includes(pb.id);
        const gentlePair = pa.id === 'gentle' || pb.id === 'gentle' || pa.id === 'affectionate' || pb.id === 'affectionate';
        const playfulFight = Math.random() < (spirited && !gentlePair ? 0.42 : 0.16);
        const action = playfulFight ? 'fight' : 'groom';
        const duration = playfulFight ? 2.1 + Math.random() * 1.2 : 3.0 + Math.random() * 1.8;

        [a, b].forEach((cat, index) => {
          cat.socialAction = action;
          cat.socialPartnerId = index === 0 ? b.id : a.id;
          cat.socialActionTimer = duration + index * 0.12;
          cat.aiState = action === 'fight' ? 'fighting' : 'grooming';
          cat.targetX = null;
          cat.targetY = null;
          cat.facing = (index === 0 ? b.x - a.x : a.x - b.x) >= 0 ? 1 : -1;
          cat.bubbleEmoji = action === 'fight' ? '😾' : '💞';
          cat.bubbleTimer = 2.0;
          cat.thought = action === 'fight' ? '장난으로 한판 붙자냥! 냥냥펀치!' : '친구 털을 정성껏 그루밍해준다냥~';
          cat.socialCooldown = 18 + Math.random() * 18;
        });
        if (action === 'fight') {
          a.angryShake = 0.45;
          b.angryShake = 0.45;
        }
        break;
      }
    }
  }

  moveTowardsTarget(cat, dt, speed) {
    if (cat.targetX === null || cat.targetY === null) return true;
    // 높은 곳(해먹/캣타워)에 있다가 바닥으로 갈 때는 반드시 점프로 내려옴
    if (cat.perchId && cat.targetY > 310) {
      const savedX = cat.targetX;
      const savedY = cat.targetY;
      const savedState = cat.aiState;
      this.startJumpTo(cat, cat.perchId === 'hammock' ? 430 : 655, 365, null, savedState, 0.52);
      cat.targetX = savedX;
      cat.targetY = savedY;
      return false;
    }
    const dx = cat.targetX - cat.x;
    const dy = cat.targetY - cat.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 6) {
      cat.vx = 0;
      cat.vy = 0;
      return true;
    }
    const step = Math.min(dist, speed * dt);
    cat.vx = (dx / dist) * speed;
    cat.vy = (dy / dist) * speed;
    cat.x += (dx / dist) * step;
    cat.y += (dy / dist) * step;
    if (Math.abs(dx) > 2) cat.facing = dx > 0 ? 1 : -1;
    return false;
  }

  /**
   * AI 효용(Utility) 기반 다음 행동 선택
   */
  chooseNextAction(cat, placedFurniture, mouse, onDiaryLog, personalBed = null, bedSpot = null, litterMess = 0) {
    const p = window.getCatPersonality(cat);

    // 0. 배변 욕구가 차면 화장실 모래로 걸어가 볼일 보기!
    if ((cat.litterNeed || 0) >= 75) {
      if (litterMess >= 4) {
        cat.aiState = 'sulking';
        cat.aiTimer = 4.2;
        cat.mood = Math.max(10, cat.mood - 4);
        cat.thought = `화장실이 너무 꽉 차서 못 들어가겠다냥! 빨리 치워달라냥!! 🧹`;
        cat.bubbleEmoji = '💩';
        cat.bubbleTimer = 3.5;
        return;
      }
      cat.aiState = 'walking';
      cat.targetX = 70;
      cat.targetY = 350;
      cat.pendingPerch = { type: 'litter' };
      cat.aiTimer = 5.5;
      cat.thought = `급하다냥... 모래 화장실로 총총총~ 🚽`;
      cat.bubbleEmoji = '🚽';
      cat.bubbleTimer = 2.5;
      return;
    }

    // 1. 에너지가 낮으면 자기 전용 개인 침대(우선!) 또는 방석에서 수면 (잠꾸러기는 더 자주 잠)
    const sleepThreshold = p.id === 'sleepyhead' ? 46 : 30;
    if (cat.energy < sleepThreshold) {
      cat.aiState = 'sleeping';
      cat.aiTimer = 6 + Math.random() * 4;
      if (personalBed && bedSpot) {
        cat.targetX = bedSpot.x;
        cat.targetY = bedSpot.y - 6;
        cat.thought = `내 전용 ${personalBed.name}에서 꿀잠 자야지${p.speechSuffix}`;
        cat.bubbleEmoji = '🛏️';
        cat.bubbleTimer = 3.2;
      } else {
        const cozy = placedFurniture.find((f) => f.id === 'cushion');
        if (cozy) {
          cat.targetX = cozy.spotX;
          cat.targetY = cozy.spotY;
        } else {
          cat.targetX = 280 + Math.random() * 260;
          cat.targetY = 415;
        }
        this.express(cat, 'sleepy', onDiaryLog);
      }
      return;
    }

    // 2. 배고프면 밥그릇 쪽으로 어슬렁거리며 집사에게 보채기 (먹보는 조금만 출출해도 보챔)
    const hungerThreshold = p.id === 'foodie' ? 45 : 32;
    if (cat.hunger < hungerThreshold) {
      cat.aiState = 'walking';
      cat.targetX = 635;
      cat.targetY = 430;
      cat.aiTimer = 4.5;
      this.express(cat, 'hungry', onDiaryLog);
      if (Math.random() < 0.65 && window.CatAudio) {
        const stage = window.getCatStageInfo(cat);
        window.CatAudio.playMeow('needy', stage.pitch);
      }
      return;
    }

    // 3. 청결이 낮으면 스스로 그루밍 (깔끔쟁이는 더 자주 그루밍)
    const cleanThreshold = p.id === 'neat' ? 72 : 52;
    if (cat.hygiene < cleanThreshold && Math.random() < (p.id === 'neat' ? 0.75 : 0.55)) {
      cat.aiState = 'grooming';
      cat.aiTimer = 4.5;
      cat.hygiene = Math.min(100, cat.hygiene + 3);
      this.express(cat, 'grooming', onDiaryLog);
      return;
    }

    // 4. 애정도가 높고 마우스(집사 손)가 캔버스 안에 있으면 다가오기
    const approachChance = p.id === 'affectionate' ? 0.55 : p.id === 'coward' ? 0.15 : p.id === 'tsundere' ? 0.2 : 0.32;
    if (mouse.inside && cat.affection > 50 && Math.random() < approachChance) {
      cat.aiState = 'approaching';
      cat.targetX = Math.max(120, Math.min(720, mouse.x));
      cat.targetY = Math.max(350, Math.min(460, mouse.y));
      cat.aiTimer = 3.5;
      this.express(cat, 'approaching', onDiaryLog);
      return;
    }

    // 5. 자기 개인 침대 또는 집 안 가구와 자율 상호작용 (대장냥은 가구/스크래처 선호)
    // 만약 현재 높은 곳(해먹/캣타워)에 올라가 있다면 바닥 행동 전에 먼저 안전하게 점프해 내려옴
    const roll = Math.random();
    if (cat.perchId && roll < 0.72) {
      this.startJumpTo(cat, cat.perchId === 'hammock' ? 430 : 655, 365, null, 'walking', 0.54);
      cat.aiTimer = 1.6;
      return;
    }

    const bedChance = p.id === 'sleepyhead' ? 0.36 : 0.22;
    if (personalBed && bedSpot && roll < bedChance) {
      cat.targetX = bedSpot.x;
      cat.targetY = bedSpot.y - 6;
      cat.aiState = p.id === 'sleepyhead' ? 'sleeping' : 'kneading';
      cat.aiTimer = 5.5;
      cat.thought = `내 이름 적힌 ${personalBed.name} 위에서 ${p.id === 'sleepyhead' ? '낮잠 자는' : '꾹꾹이'} 중~ 너무 포근하다${p.speechSuffix}`;
      cat.bubbleEmoji = '🛏️';
      cat.bubbleTimer = 3;
      return;
    }
    const furnChance = p.id === 'bossy' ? 0.72 : 0.56;
    if (placedFurniture.length > 0 && roll < furnChance) {
      const f = placedFurniture[Math.floor(Math.random() * placedFurniture.length)];
      if (f.id === 'hammock') {
        cat.aiState = 'walking';
        cat.targetX = 430;
        cat.targetY = 352;
        cat.pendingPerch = { type: 'hammock' };
        cat.aiTimer = 6.5;
        return;
      }
      if (f.id === 'cat_tower') {
        cat.aiState = 'walking';
        cat.targetX = 684;
        cat.targetY = 392;
        cat.pendingPerch = { type: 'cat_tower', toTop: Math.random() < 0.65 };
        cat.aiTimer = 7.0;
        return;
      }

      cat.targetX = f.spotX;
      cat.targetY = f.spotY;
      if (f.id === 'scratcher') {
        cat.aiState = 'scratching';
        cat.mood = Math.min(100, cat.mood + 3);
      } else {
        cat.aiState = 'kneading';
      }
      cat.aiTimer = 5 + Math.random() * 3;
      this.express(cat, 'furniture_' + f.id, onDiaryLog, f.name);
      return;
    }

    // 6. 창밖 구경 / 꾹꾹이 / 어슬렁거리기
    if (roll < 0.65) {
      cat.aiState = 'window_gazing';
      cat.targetX = 430 + (Math.random() * 60 - 30);
      cat.targetY = 355;
      cat.aiTimer = 5;
      this.express(cat, 'window', onDiaryLog);
      if (Math.random() < 0.55 && window.CatAudio) {
        const stage = window.getCatStageInfo(cat);
        window.CatAudio.playMeow('chatter', stage.pitch);
      }
    } else if (roll < 0.84 && cat.mood > 58) {
      cat.aiState = 'kneading';
      cat.aiTimer = 5.5;
      this.express(cat, 'kneading', onDiaryLog);
    } else {
      cat.aiState = 'walking';
      cat.targetX = 140 + Math.random() * 540;
      cat.targetY = 365 + Math.random() * 90;
      cat.aiTimer = 3.8;
      this.express(cat, 'wandering', onDiaryLog);
    }
  }

  /**
   * AI 고양이 감정/생각 표현 생성
   */
  express(cat, eventType, onDiaryLog, extra = '') {
    const p = window.getCatPersonality(cat);
    const s = p.speechSuffix;
    const name = cat.name;

    const lines = {
      hungry: [
        `집사야~ 배에서 꼬르륵 소리가 난다${s}`,
        `밥그릇 바닥이 보인다냥... 빨리 맛있는 거 달라${s}`,
        `지금 배고파서 힘이 없다냥! 밥 줘라${s}`
      ],
      sleepy: [
        `하암~ 눈꺼풀이 무거워진다냥... 조금만 자야지${s}`,
        `따뜻한 곳에서 동그랗게 말려 자고 싶다${s}`,
        `졸려... 집사 품이나 폭신한 데가 좋다${s}`
      ],
      upset: [
        `흥! 오늘 집사가 날 너무 신경 안 써준다냥!`,
        `기분이 완전 엉망이다냥... 이러면 진짜 가출할지도 모른다냥!`,
        `구석에 들어가서 말도 안 할 거다냥... 😿`
      ],
      after_eat: [
        `꺼억~ 너무 맛있었다냥! 집사 최고다${s}`,
        `배부르니까 세상이 다 평화로워 보인다${s}`,
        `입가 그루밍까지 완벽한 식사였다${s}`
      ],
      treat: [
        `으앙!! 이 맛은 천국이다냥!! 더 줘라${s}`,
        `골골골... 세상에서 집사가 제일 좋다${s}`,
        `간식 주는 집사는 역시 백점 만점 집사다${s}`
      ],
      petting: [
        `거기 턱 밑... 딱 좋다냥~ 골골골${s}`,
        `집사 손이 제일 따뜻하고 포근하다${s}`,
        `만져주는 거 계속해라냥, 멈추면 냥냥펀치다${s}`
      ],
      grooming: [
        `할짝할짝~ 털을 뽀송하게 정리해야지${s}`,
        `고양이는 언제나 단정해야 한다${s}`
      ],
      approaching: [
        `집사 손 발견! 부비부비하러 간다${s}`,
        `뭐 하냐냥? 나도 끼워달라${s}`
      ],
      window: [
        `창밖에서 참새가 지나갔다냥! 깍깍깍!`,
        `햇살이 창문으로 들어와서 기분이 몽글몽글하다${s}`,
        `구름이 둥실둥실 떠다닌다냥. 저건 츄르 모양인가?`
      ],
      kneading: [
        `기분 최고라서 식빵 굽고 꾹꾹이한다냥~ 🍞`,
        `말랑말랑 꾹꾹~ 우리 집이 세상에서 제일 편하다${s}`
      ],
      wandering: [
        `집 안 순찰 중이다냥. 이상 무!`,
        `내 영역 냄새를 다시 확인하는 중이다${s}`,
        `집사야, 심심한데 나랑 놀아줄 생각 없냥?`
      ],
      bath_start: [
        p.id === 'neat'
          ? `물 묻는 건 좀 어색하지만 깨끗해질 거라 참는다${s}`
          : `으악! 물이다냥!! 살려줘라냥! 왜 날 적시냐냥!!`
      ],
      bath_done: [
        `휴... 이제 보송보송해졌다냥! 수고비로 간식 내놔라${s}`,
        `향기 좋은 뽀송 고양이가 되었다냥 ✨`
      ],
      night_sleep: [
        `집사랑 같이 자니까 악몽도 안 꿀 것 같다냥... 잘 자라${s}`,
        `불 끄고 이불 속이 제일 따뜻하다... 골골골... 💤`
      ]
    };

    let text = '';
    if (eventType.startsWith('furniture_')) {
      text = `${extra} 위가 내 최애 자리다냥! 너무 편하다${s}`;
    } else {
      const pool = lines[eventType] || lines.wandering;
      text = pool[Math.floor(Math.random() * pool.length)];
    }

    cat.thought = text;
    cat.thoughtTimer = 5.5;

    const emojiMap = {
      hungry: '🍚',
      sleepy: '💤',
      upset: '💢',
      after_eat: '😋',
      treat: '💖',
      petting: '🥰',
      grooming: '✨',
      approaching: '🐾',
      window: '🐦',
      kneading: '🍞',
      bath_start: '💦',
      bath_done: '🫧',
      night_sleep: '🌙'
    };
    cat.bubbleEmoji = emojiMap[eventType] || '🐾';
    cat.bubbleTimer = 2.8;

    if (onDiaryLog && ['upset', 'treat', 'bath_done', 'night_sleep'].includes(eventType)) {
      onDiaryLog(name, text);
    }
  }

  /**
   * 사용자가 말풍선 입력창으로 말을 걸었을 때 AI 고양이 응답 생성
   * Gemini API 키가 설정된 경우 실제 LLM 호출, 아니면 고양이 컨디션 기반 로컬 AI 응답
   */
  async replyToUser(cat, userMessage) {
    const breed = window.getCatBreed(cat);
    const p = window.getCatPersonality(cat);
    const stage = window.getCatStageInfo(cat);

    if (this.geminiApiKey) {
      try {
        const prompt =
          `너는 웹 게임 '나도 있어냥'의 고양이 캐릭터야.\n` +
          `이름: ${cat.name}, 품종: ${breed.name}, 성장단계: ${stage.label}, 성격: ${p.label}\n` +
          `현재 상태(0~100): 배부름 ${Math.round(cat.hunger)}, 기분 ${Math.round(cat.mood)}, 청결 ${Math.round(cat.hygiene)}, 활력 ${Math.round(cat.energy)}, 애정도 ${Math.round(cat.affection)}\n` +
          `현재 행동: ${this.getStateLabel(cat.aiState)}\n` +
          `집사(플레이어)가 이렇게 말했어: "${userMessage}"\n` +
          `고양이 말투('~냥', '골골' 등)로 1~2문장으로 귀엽고 생생하게 대답해줘.`;

        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(this.geminiApiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
          }
        );
        if (res.ok) {
          const data = await res.json();
          const aiText = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
          if (aiText) {
            cat.thought = aiText;
            cat.thoughtTimer = 7;
            return aiText;
          }
        }
      } catch (e) {
        // API 실패 시 자연스럽게 로컬 AI로 폴백
      }
    }

    // 로컬 지능형 컨텍스트 응답
    const msg = userMessage.toLowerCase();
    const s = p.speechSuffix;
    let reply = '';

    if (msg.includes('사랑') || msg.includes('예쁘') || msg.includes('귀여') || msg.includes('좋아')) {
      cat.mood = Math.min(100, cat.mood + 4);
      cat.affection = Math.min(100, cat.affection + 3);
      cat.bubbleEmoji = '💗';
      reply =
        p.id === 'tsundere'
          ? `갑자기 그런 말 하면 부끄럽다냥... 나도 집사 조금은 좋아한다${s}`
          : `나도 집사 세상에서 제일 사랑한다냥!! 부비부비~ ${s}`;
    } else if (msg.includes('밥') || msg.includes('배고') || msg.includes('간식') || msg.includes('츄르')) {
      cat.bubbleEmoji = '🐟';
      reply =
        cat.hunger < 50
          ? `드디어 밥 얘기 나왔다냥!! 빨리 그릇에 채워달라${s}`
          : `지금 배는 적당한데... 혹시 츄르라면 언제든 환영이다${s}`;
    } else if (msg.includes('놀') || msg.includes('장난감')) {
      cat.bubbleEmoji = '🪶';
      reply =
        cat.energy < 25
          ? `지금은 좀 졸려서... 이따가 에너지 차면 뛰겠다${s}`
          : `사냥 본능이 깨어났다냥! 낚싯대 꺼내와라${s}`;
    } else if (msg.includes('목욕') || msg.includes('샤워') || msg.includes('씻')) {
      cat.bubbleEmoji = '💦';
      reply = `목욕 소리는 듣기만 해도 털이 쭈뼛 선다냥!! 그루밍으로 충분하다냥!`;
    } else if (msg.includes('잘자') || msg.includes('자자') || msg.includes('졸려')) {
      cat.bubbleEmoji = '🌙';
      reply = `집사 옆에 딱 붙어서 자면 기분이 최고일 거다${s}`;
    } else if (cat.mood < 30) {
      cat.bubbleEmoji = '😿';
      reply = `지금 기분이 별로라서 대답하기 싫다냥... 맛있는 거나 쓰다듬기 해줘라냥.`;
    } else {
      const generic = [
        `집사가 내 이름 불러줄 때가 제일 좋다${s}`,
        `그 말 뜻은 "오늘 간식 두 배"라는 뜻이지냥? ${s}`,
        `냐옹~ 집사 목소리 들으니까 마음이 편해진다${s}`,
        `내 꼬리 살랑거리는 거 봤냥? 너한테 보내는 신호다${s}`
      ];
      reply = generic[Math.floor(Math.random() * generic.length)];
      cat.bubbleEmoji = '💬';
    }

    cat.thought = reply;
    cat.thoughtTimer = 6.5;
    cat.bubbleTimer = 3.2;
    return reply;
  }
}

window.CatAI = new CatAIBrain();
