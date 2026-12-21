/**
 * 나도 있어냥 - Three.js 3D WebGL 집 & 고양이 렌더러 + 2D 스크린 투영 오버레이
 */
class GameRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.overlay = document.getElementById('overlay-canvas');
    this.octx = this.overlay ? this.overlay.getContext('2d') : null;
    this.particles = [];
    this.bubbles = [];
    this.time = 0;

    // 카메라 프리셋 & 오빗 상태
    this.camPreset = 'default';
    this.camYawOffset = 0;
    this.camPitchOffset = 0;
    this.camZoom = 1.0;

    this.init3D();
  }

  // 2D 논리 좌표(840x540) -> 3D 월드 좌표 변환
  toWorldPos(x2d, y2d, cat = null) {
    const wx = (x2d - 420) / 56;
    let wy = 0;
    let wz = (y2d - 420) / 52;

    if (cat && cat.jumpAnim) {
      const j = cat.jumpAnim;
      const u = Math.min(1, j.t / j.duration);
      const ease = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      const startH = this.getHeightForY(j.startY);
      const endH = this.getHeightForY(j.endY);
      wy = startH + (endH - startH) * ease;
      const startZ = this.getZForPos(j.startX, j.startY);
      const endZ = this.getZForPos(j.endX, j.endY);
      wz = startZ + (endZ - startZ) * ease;
    } else if (y2d < 325) {
      wy = this.getHeightForY(y2d);
      wz = this.getZForPos(x2d, y2d);
    }

    if (cat && cat.jumpOffset > 0) {
      wy += cat.jumpOffset / 44;
    }
    return new THREE.Vector3(wx, wy, wz);
  }

  getHeightForY(y2d) {
    if (y2d < 200) return 2.55; // 창문 해먹 / 3단 캣타워 꼭대기
    if (y2d < 260) return 2.45;
    if (y2d < 325) return 1.42; // 2단 캣타워
    return 0;
  }

  getZForPos(x2d, y2d) {
    if (y2d < 325) {
      if (x2d < 560) return -2.25; // 창문 위 해먹 Z
      return -1.35; // 캣타워 Z
    }
    return (y2d - 420) / 52;
  }

  init3D() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xf6ede0);

    this.camera = new THREE.PerspectiveCamera(42, this.canvas.width / this.canvas.height, 0.1, 80);
    this.cameraTarget = new THREE.Vector3(0, 1.15, -0.45);
    this.camera.position.set(0, 6.3, 9.7);
    this.camera.lookAt(this.cameraTarget);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      preserveDrawingBuffer: true
    });
    this.renderer.setSize(this.canvas.width, this.canvas.height, false);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // 조명
    this.hemiLight = new THREE.HemisphereLight(0xfff5e8, 0xcab092, 0.76);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff0d6, 0.82);
    this.sunLight.position.set(4.5, 9.5, 6.0);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.width = 1024;
    this.sunLight.shadow.mapSize.height = 1024;
    this.sunLight.shadow.camera.near = 1;
    this.sunLight.shadow.camera.far = 25;
    this.sunLight.shadow.camera.left = -9;
    this.sunLight.shadow.camera.right = 9;
    this.sunLight.shadow.camera.top = 7;
    this.sunLight.shadow.camera.bottom = -5;
    this.scene.add(this.sunLight);

    this.lampLight = new THREE.PointLight(0xffdf8e, 0, 7.5);
    this.lampLight.position.set(-5.7, 2.5, -1.0);
    this.scene.add(this.lampLight);

    // 레이캐스터 & 동적 그룹
    this.raycaster = new THREE.Raycaster();
    this.floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

    this.catMeshes = new Map();
    this.bedMeshes = new Map();
    this.furnitureMeshes = {};
    this.litterPoopMeshes = [];

    this.buildRoom();
    this.buildFurnitureCatalog();
    this.buildBowls();
    this.buildLitterBox();
    this.buildShowerBooth();
  }

  buildRoom() {
    this.roomGroup = new THREE.Group();

    // 바닥 (14 x 6.8)
    const floorGeo = new THREE.BoxGeometry(14.4, 0.25, 6.8);
    this.floorMat = new THREE.MeshStandardMaterial({ color: 0xdfbc94, roughness: 0.78 });
    const floor = new THREE.Mesh(floorGeo, this.floorMat);
    floor.position.set(0, -0.125, 0.3);
    floor.receiveShadow = true;
    this.roomGroup.add(floor);

    // 마루 결 라인
    this.plankLines = [];
    for (let z = -2.4; z <= 3.0; z += 0.65) {
      const lineGeo = new THREE.BoxGeometry(14.2, 0.01, 0.03);
      const lineMat = new THREE.MeshBasicMaterial({ color: 0xc99f72, transparent: true, opacity: 0.45 });
      const line = new THREE.Mesh(lineGeo, lineMat);
      line.position.set(0, 0.005, z);
      this.roomGroup.add(line);
      this.plankLines.push(lineMat);
    }

    // 뒷벽
    const backWallGeo = new THREE.BoxGeometry(14.4, 5.2, 0.25);
    this.wallMat = new THREE.MeshStandardMaterial({ color: 0xf6e6d2, roughness: 0.9 });
    const backWall = new THREE.Mesh(backWallGeo, this.wallMat);
    backWall.position.set(0, 2.5, -2.95);
    backWall.receiveShadow = true;
    this.roomGroup.add(backWall);

    // 좌우 입체 벽
    const sideGeo = new THREE.BoxGeometry(0.25, 5.2, 6.8);
    const leftWall = new THREE.Mesh(sideGeo, this.wallMat);
    leftWall.position.set(-7.1, 2.5, 0.3);
    leftWall.receiveShadow = true;
    this.roomGroup.add(leftWall);

    const rightWall = new THREE.Mesh(sideGeo, this.wallMat);
    rightWall.position.set(7.1, 2.5, 0.3);
    rightWall.receiveShadow = true;
    this.roomGroup.add(rightWall);

    // 흰색 걸레받이 몰딩
    const moldMat = new THREE.MeshStandardMaterial({ color: 0xfff8ee, roughness: 0.6 });
    const backMold = new THREE.Mesh(new THREE.BoxGeometry(14.2, 0.28, 0.08), moldMat);
    backMold.position.set(0, 0.14, -2.8);
    this.roomGroup.add(backMold);

    // 3D 창문 (뒷벽 중앙)
    this.buildWindow3D();

    this.scene.add(this.roomGroup);
  }

  buildWindow3D() {
    const winGroup = new THREE.Group();
    winGroup.position.set(0.18, 3.15, -2.78);

    // 하늘 판
    this.skyMat = new THREE.MeshBasicMaterial({ color: 0xbfe7ff });
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.5), this.skyMat);
    winGroup.add(sky);

    // 해 / 달
    this.celestialMat = new THREE.MeshBasicMaterial({ color: 0xffe484 });
    this.celestialMesh = new THREE.Mesh(new THREE.CircleGeometry(0.32, 24), this.celestialMat);
    this.celestialMesh.position.set(1.0, 0.65, 0.02);
    winGroup.add(this.celestialMesh);

    // 구름
    this.cloudGroup = new THREE.Group();
    const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    [[-0.95, 0.45, 0.26], [-0.7, 0.52, 0.31], [-0.45, 0.44, 0.23]].forEach(([cx, cy, cr]) => {
      const c = new THREE.Mesh(new THREE.CircleGeometry(cr, 18), cloudMat);
      c.position.set(cx, cy, 0.02);
      this.cloudGroup.add(c);
    });
    winGroup.add(this.cloudGroup);

    // 3D 창틀
    const frameMat = new THREE.MeshStandardMaterial({ color: 0xfffaf2, roughness: 0.5 });
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.16, 0.16), frameMat);
    topBar.position.set(0, 1.3, 0.05);
    const botSill = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.18, 0.34), new THREE.MeshStandardMaterial({ color: 0xe6cfb3 }));
    botSill.position.set(0, -1.32, 0.12);
    botSill.castShadow = true;
    const leftBar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.6, 0.16), frameMat);
    leftBar.position.set(-1.77, 0, 0.05);
    const rightBar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.6, 0.16), frameMat);
    rightBar.position.set(1.77, 0, 0.05);
    const midV = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.55, 0.1), frameMat);
    midV.position.set(0, 0, 0.05);
    const midH = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.08, 0.1), frameMat);
    midH.position.set(0, 0, 0.05);

    winGroup.add(topBar, botSill, leftBar, rightBar, midV, midH);
    this.scene.add(winGroup);
  }

  buildFurnitureCatalog() {
    // 1. 도넛 방석
    const cushion = new THREE.Group();
    const outer = new THREE.Mesh(
      new THREE.TorusGeometry(0.62, 0.23, 14, 28),
      new THREE.MeshStandardMaterial({ color: 0xf4b5a4, roughness: 0.85 })
    );
    outer.rotation.x = Math.PI / 2;
    outer.position.y = 0.2;
    outer.castShadow = true;
    const inner = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.45, 0.18, 24),
      new THREE.MeshStandardMaterial({ color: 0xfbe3dc, roughness: 0.9 })
    );
    inner.position.y = 0.12;
    cushion.add(outer, inner);
    const cPos = this.toWorldPos(270, 390);
    cushion.position.set(cPos.x, 0, cPos.z);
    this.scene.add(cushion);
    this.furnitureMeshes.cushion = cushion;

    // 2. 원목 스크래처
    const scratcher = new THREE.Group();
    const sBase = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.14, 0.95),
      new THREE.MeshStandardMaterial({ color: 0xc89b6d, roughness: 0.7 })
    );
    sBase.position.y = 0.07;
    sBase.castShadow = true;
    const sPost = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, 1.45, 16),
      new THREE.MeshStandardMaterial({ color: 0xe3c39b, roughness: 0.95 })
    );
    sPost.position.y = 0.8;
    sPost.castShadow = true;
    const sTop = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 16, 12),
      new THREE.MeshStandardMaterial({ color: 0xc89b6d })
    );
    sTop.position.y = 1.54;
    scratcher.add(sBase, sPost, sTop);
    const sPos = this.toWorldPos(420, 365);
    scratcher.position.set(sPos.x, 0, sPos.z);
    this.scene.add(scratcher);
    this.furnitureMeshes.scratcher = scratcher;

    // 3. 3단 구름 캣타워 (고양이가 2단/3단으로 점프해 올라감)
    const tower = new THREE.Group();
    const woodMat = new THREE.MeshStandardMaterial({ color: 0xd8b998, roughness: 0.8 });
    const plushMat = new THREE.MeshStandardMaterial({ color: 0xf7efe4, roughness: 0.85 });

    const base = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.18, 1.35), plushMat);
    base.position.set(5.05, 0.09, -1.35);
    base.castShadow = true;
    base.receiveShadow = true;

    const p2 = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.38, 14), woodMat);
    p2.position.set(4.46, 0.72, -1.35);
    p2.castShadow = true;

    const plat2 = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.16, 0.95), plushMat);
    plat2.position.set(4.46, 1.36, -1.35);
    plat2.castShadow = true;
    plat2.receiveShadow = true;

    const p3 = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 2.68, 14), woodMat);
    p3.position.set(5.18, 1.38, -1.35);
    p3.castShadow = true;

    const plat3 = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.18, 1.05), plushMat);
    plat3.position.set(5.18, 2.68, -1.35);
    plat3.castShadow = true;
    plat3.receiveShadow = true;

    // 동굴 하우스
    const cave = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 0.82, 0.92),
      new THREE.MeshStandardMaterial({ color: 0xe7d5c0, roughness: 0.85 })
    );
    cave.position.set(5.65, 0.56, -1.35);
    cave.castShadow = true;
    const caveHole = new THREE.Mesh(
      new THREE.CircleGeometry(0.26, 18),
      new THREE.MeshBasicMaterial({ color: 0x3b2c20 })
    );
    caveHole.position.set(5.65, 0.48, -0.88);

    tower.add(base, p2, plat2, p3, plat3, cave, caveHole);
    this.scene.add(tower);
    this.furnitureMeshes.cat_tower = tower;

    // 4. 창문 위 햇살 해먹 (3D 창문 유리/프레임에 매달린 공중 해먹)
    const hammock = new THREE.Group();
    hammock.position.set(0.18, 2.52, -2.25);

    const hookMat = new THREE.MeshStandardMaterial({ color: 0xfff5e6, roughness: 0.4 });
    const ropeMat = new THREE.MeshStandardMaterial({ color: 0x9c7858 });
    [-0.95, 0.95].forEach((hx) => {
      const cup = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 12), hookMat);
      cup.position.set(hx, 0.48, -0.45);
      hammock.add(cup);

      const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.65, 8), ropeMat);
      rope.position.set(hx * 0.92, 0.22, -0.22);
      rope.rotation.x = 0.65;
      hammock.add(rope);
    });

    const clothGeo = new THREE.CylinderGeometry(0.88, 0.88, 1.85, 18, 1, false, 0, Math.PI);
    clothGeo.rotateZ(Math.PI / 2);
    clothGeo.scale(1, 0.38, 0.65);
    const cloth = new THREE.Mesh(
      clothGeo,
      new THREE.MeshStandardMaterial({ color: 0xcbe2c7, side: THREE.DoubleSide, roughness: 0.85 })
    );
    cloth.position.set(0, 0.02, 0);
    cloth.castShadow = true;
    cloth.receiveShadow = true;

    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.55, 0.1, 18),
      new THREE.MeshStandardMaterial({ color: 0xf8f5ec, roughness: 0.9 })
    );
    pad.scale.set(1.3, 1, 0.72);
    pad.position.set(0, 0.0, 0);
    hammock.add(cloth, pad);
    this.scene.add(hammock);
    this.furnitureMeshes.hammock = hammock;

    // 5. 캣닢 화분
    const potGroup = new THREE.Group();
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.22, 0.52, 16),
      new THREE.MeshStandardMaterial({ color: 0xd9845b, roughness: 0.7 })
    );
    pot.position.y = 0.26;
    pot.castShadow = true;
    potGroup.add(pot);
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x6da669, roughness: 0.75 });
    for (let i = 0; i < 6; i++) {
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.45, 8), leafMat);
      const a = (i / 6) * Math.PI * 2;
      leaf.position.set(Math.cos(a) * 0.14, 0.62, Math.sin(a) * 0.14);
      leaf.rotation.z = -Math.cos(a) * 0.35;
      leaf.rotation.x = Math.sin(a) * 0.35;
      leaf.castShadow = true;
      potGroup.add(leaf);
    }
    const potPos = this.toWorldPos(545, 380);
    potGroup.position.set(potPos.x, 0, potPos.z);
    this.scene.add(potGroup);
    this.furnitureMeshes.catnip_pot = potGroup;

    // 6. 달님 스탠드 조명
    const lamp = new THREE.Group();
    const standMat = new THREE.MeshStandardMaterial({ color: 0x9e7f64, roughness: 0.6 });
    const lBase = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.08, 16), standMat);
    lBase.position.y = 0.04;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.2, 10), standMat);
    pole.position.y = 1.1;
    this.lampBulbMat = new THREE.MeshStandardMaterial({
      color: 0xffe58a,
      emissive: 0xffcf56,
      emissiveIntensity: 0.35
    });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.3, 18, 18), this.lampBulbMat);
    bulb.position.y = 2.28;
    lamp.add(lBase, pole, bulb);
    const lPos = this.toWorldPos(270, 300);
    lamp.position.set(lPos.x, 0, lPos.z);
    this.scene.add(lamp);
    this.furnitureMeshes.mood_lamp = lamp;
  }

  buildBowls() {
    // 물그릇
    const waterGroup = new THREE.Group();
    const wBowl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.42, 0.16, 20),
      new THREE.MeshStandardMaterial({ color: 0x99c9eb, roughness: 0.4 })
    );
    wBowl.position.y = 0.08;
    wBowl.castShadow = true;
    const water = new THREE.Mesh(
      new THREE.CircleGeometry(0.31, 20),
      new THREE.MeshStandardMaterial({ color: 0xcce8fa, roughness: 0.15 })
    );
    water.rotation.x = -Math.PI / 2;
    water.position.y = 0.165;
    waterGroup.add(wBowl, water);
    const wPos = this.toWorldPos(600, 446);
    waterGroup.position.set(wPos.x, 0, wPos.z);
    this.scene.add(waterGroup);

    // 밥그릇
    const foodGroup = new THREE.Group();
    const fBowl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.38, 0.45, 0.17, 20),
      new THREE.MeshStandardMaterial({ color: 0xef9a75, roughness: 0.45 })
    );
    fBowl.position.y = 0.085;
    fBowl.castShadow = true;
    const fInner = new THREE.Mesh(
      new THREE.CircleGeometry(0.33, 20),
      new THREE.MeshStandardMaterial({ color: 0xfff5ea })
    );
    fInner.rotation.x = -Math.PI / 2;
    fInner.position.y = 0.172;
    foodGroup.add(fBowl, fInner);

    this.kibbleGroup = new THREE.Group();
    const kibbleMat = new THREE.MeshStandardMaterial({ color: 0xa86b3a });
    for (let i = 0; i < 6; i++) {
      const k = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), kibbleMat);
      const a = (i / 6) * Math.PI * 2;
      k.position.set(Math.cos(a) * 0.14, 0.19, Math.sin(a) * 0.14);
      this.kibbleGroup.add(k);
    }
    foodGroup.add(this.kibbleGroup);
    const fPos = this.toWorldPos(655, 448);
    foodGroup.position.set(fPos.x, 0, fPos.z);
    this.scene.add(foodGroup);
  }

  buildLitterBox() {
    this.litterGroup = new THREE.Group();
    const trayMat = new THREE.MeshStandardMaterial({ color: 0xa7d7ca, roughness: 0.5 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xbce6da, roughness: 0.45 });
    const sandMat = new THREE.MeshStandardMaterial({ color: 0xefe0c2, roughness: 0.95 });

    const base = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.24, 1.02), rimMat);
    base.position.y = 0.12;
    base.castShadow = true;
    base.receiveShadow = true;

    const backGuard = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.46, 0.14), trayMat);
    backGuard.position.set(0, 0.34, -0.44);
    backGuard.castShadow = true;

    const sand = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.08, 0.84), sandMat);
    sand.position.set(0, 0.22, 0.02);
    sand.receiveShadow = true;

    const scoop = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.34, 0.08),
      new THREE.MeshStandardMaterial({ color: 0xf5a87f })
    );
    scoop.position.set(0.72, 0.28, 0.15);

    this.litterGroup.add(base, backGuard, sand, scoop);

    // 3D 응가/감자 덩어리
    const poopMat = new THREE.MeshStandardMaterial({ color: 0x7c5032, roughness: 0.85 });
    const spots = [[-0.28, -0.1], [0.22, 0.08], [-0.04, 0.18], [0.34, -0.14]];
    spots.forEach(([px, pz]) => {
      const clump = new THREE.Group();
      const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 10), poopMat);
      const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 10), poopMat);
      b2.position.y = 0.09;
      clump.add(b1, b2);
      clump.position.set(px, 0.28, pz);
      clump.visible = false;
      this.litterGroup.add(clump);
      this.litterPoopMeshes.push(clump);
    });

    const lPos = this.toWorldPos(70, 330);
    this.litterGroup.position.set(lPos.x, 0, lPos.z);
    this.scene.add(this.litterGroup);
  }

  // 유리 파티션과 샤워기, 배수 바닥을 갖춘 고양이 전용 샤워부스
  buildShowerBooth() {
    this.showerBooth = new THREE.Group();
    const tile = new THREE.MeshStandardMaterial({ color: 0xd7e9eb, roughness: 0.35 });
    const frame = new THREE.MeshStandardMaterial({ color: 0xfafafa, metalness: 0.25, roughness: 0.3 });
    const glass = new THREE.MeshStandardMaterial({ color: 0x9edce8, transparent: true, opacity: 0.24, roughness: 0.12, side: THREE.DoubleSide });
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.16, 1.75), tile);
    base.position.y = 0.08; base.receiveShadow = true; this.showerBooth.add(base);
    // 낮은 턱과 세라믹 바닥 타일
    const lip = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.12, 0.10), frame);
    lip.position.set(0, 0.16, 0.82); this.showerBooth.add(lip);
    // 뒤쪽과 양옆 유리벽(앞쪽은 출입구)
    const back = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.65, 0.045), glass);
    back.position.set(0, 0.98, -0.84); this.showerBooth.add(back);
    [-1,1].forEach(side => {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(0.045, 1.65, 1.65), glass);
      panel.position.set(side * 0.99, 0.98, -0.02); this.showerBooth.add(panel);
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.72, 0.07), frame);
      post.position.set(side * 0.99, 0.96, 0.78); this.showerBooth.add(post);
    });
    const rail = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.07, 0.07), frame);
    rail.position.set(0, 1.82, -0.82); this.showerBooth.add(rail);
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.035,0.035,0.82,10), frame);
    pipe.position.set(0.72,1.38,-0.58); this.showerBooth.add(pipe);
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.16,0.12,0.10,16), frame);
    head.rotation.z = Math.PI/2; head.position.set(0.52,1.0,-0.58); this.showerBooth.add(head);
    const drain = new THREE.Mesh(new THREE.CircleGeometry(0.13,20), new THREE.MeshStandardMaterial({color:0x71868a, metalness:0.6, roughness:0.35}));
    drain.rotation.x=-Math.PI/2; drain.position.set(-0.55,0.166,0.35); this.showerBooth.add(drain);
    // 작은 물방울 장식
    this.showerDrops = new THREE.Group();
    const dropMat = new THREE.MeshBasicMaterial({color:0x8bdcf2, transparent:true, opacity:0.85});
    for(let i=0;i<9;i++){ const d=new THREE.Mesh(new THREE.SphereGeometry(0.035,8,8),dropMat); d.position.set(0.48+(i%3)*0.10,0.82-Math.floor(i/3)*0.17,-0.58); this.showerDrops.add(d); }
    this.showerDrops.visible=false; this.showerBooth.add(this.showerDrops);
    const showerPos = this.toWorldPos(165, 330);
    this.showerBooth.position.set(showerPos.x, 0, showerPos.z);
    this.scene.add(this.showerBooth);
  }

  /**
   * 6종 고양이 개개인 전용 3D 침대 생성
   */
  createBedMesh3D(bed) {
    const group = new THREE.Group();
    const darkMat = (hex) => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.78 });

    if (bed.id === 'strawberry_bed') {
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.75, 22, 18, 0, Math.PI * 2, 0, Math.PI * 0.62),
        darkMat(0xe85d75)
      );
      dome.position.y = 0.05;
      dome.castShadow = true;
      const leaves = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.18, 6), darkMat(0x5fa35c));
      leaves.position.y = 0.82;
      leaves.rotation.x = Math.PI;
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.62, 0.16, 20), darkMat(0xffd9e1));
      pad.position.y = 0.08;
      group.add(dome, leaves, pad);
    } else if (bed.id === 'shark_bed') {
      const body = new THREE.Mesh(
        new THREE.SphereGeometry(0.76, 22, 18, 0, Math.PI * 2, 0, Math.PI * 0.6),
        darkMat(0x6f9ec4)
      );
      body.position.y = 0.05;
      body.castShadow = true;
      const fin = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.48, 4), darkMat(0x5889b0));
      fin.position.set(0, 0.88, -0.05);
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.62, 0.16, 20), darkMat(0xe8f5fc));
      pad.position.y = 0.08;
      group.add(body, fin, pad);
    } else if (bed.id === 'cloud_bed') {
      const cloudMat = darkMat(0xdce9f7);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const puff = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 14), cloudMat);
        puff.position.set(Math.cos(a) * 0.58, 0.22, Math.sin(a) * 0.44);
        puff.castShadow = true;
        group.add(puff);
      }
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.58, 0.16, 20), darkMat(0xffffff));
      pad.scale.set(1.15, 1, 0.88);
      pad.position.y = 0.12;
      group.add(pad);
    } else if (bed.id === 'toast_bed') {
      const crust = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.26, 1.05), darkMat(0xd98e45));
      crust.position.y = 0.13;
      crust.castShadow = true;
      const crumb = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.14, 0.82), darkMat(0xfff3d6));
      crumb.position.y = 0.24;
      const butter = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.22), darkMat(0xffe169));
      butter.position.set(-0.34, 0.34, -0.18);
      group.add(crust, crumb, butter);
    } else if (bed.id === 'star_wooden_bed') {
      const wood = darkMat(0xa37146);
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.24, 1.08), wood);
      frame.position.y = 0.2;
      frame.castShadow = true;
      const head = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.55, 0.12), darkMat(0xb48256));
      head.position.set(0, 0.45, -0.5);
      head.castShadow = true;
      const mat = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.16, 0.94), darkMat(0xfff9eb));
      mat.position.y = 0.32;
      const blanket = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.18, 0.96), darkMat(0xf6c86e));
      blanket.position.set(0.3, 0.34, 0);
      const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 0.44), darkMat(0xfde6f0));
      pillow.position.set(-0.42, 0.42, 0);
      group.add(frame, head, mat, blanket, pillow);
    } else {
      const basket = new THREE.Mesh(
        new THREE.TorusGeometry(0.66, 0.2, 12, 24),
        darkMat(0xc48f5a)
      );
      basket.rotation.x = Math.PI / 2;
      basket.position.y = 0.22;
      basket.castShadow = true;
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.6, 0.16, 20), darkMat(0xfff3df));
      pad.position.y = 0.12;
      const pillow = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), darkMat(0xf4b5a4));
      pillow.scale.set(1.2, 0.65, 0.9);
      pillow.position.set(-0.28, 0.24, -0.15);
      group.add(basket, pad, pillow);
    }
    return group;
  }

  /**
   * 3D 아티큘레이티드 고양이 모델 생성 (품종·무늬·귀·다리길이 반영)
   */
  createCatMesh3D(cat) {
    const breed = window.getCatBreed(cat);
    const root = new THREE.Group();
    const rig = new THREE.Group();
    root.add(rig);

    const fluff = breed.fluff || 1.0;
    const bodyMat = new THREE.MeshStandardMaterial({ color: breed.bodyColor, roughness: 0.85 });
    const secMat = new THREE.MeshStandardMaterial({ color: breed.secondaryColor, roughness: 0.85 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: breed.stripeColor, roughness: 0.85 });
    const earInnerMat = new THREE.MeshStandardMaterial({ color: breed.earInner, roughness: 0.8 });
    const eyeMat = new THREE.MeshStandardMaterial({ color: breed.eyeColor, roughness: 0.35 });
    const pupilMat = new THREE.MeshBasicMaterial({ color: 0x1a1715 });
    const noseMat = new THREE.MeshStandardMaterial({ color: 0xf28b9c, roughness: 0.5 });

    // 1. 몸통
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.42, 22, 18), bodyMat);
    torso.scale.set(1.32 * fluff, 0.88 * fluff, 0.92 * fluff);
    torso.position.set(0, 0.54, 0);
    torso.castShadow = true;
    rig.add(torso);

    // 품종별 몸통 무늬
    if (breed.pattern === 'tuxedo' || breed.pattern === 'bicolor') {
      const bib = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 14), secMat);
      bib.scale.set(0.9, 0.85, 0.82);
      bib.position.set(0.22, 0.48, 0);
      rig.add(bib);
    } else if (breed.pattern === 'tabby') {
      [-0.18, 0, 0.18].forEach((sx) => {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.36 * fluff, 0.035, 8, 20), stripeMat);
        ring.rotation.y = Math.PI / 2;
        ring.scale.set(0.9, 0.85, 1);
        ring.position.set(sx, 0.55, 0);
        rig.add(ring);
      });
    } else if (breed.pattern === 'calico') {
      const p1 = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), secMat);
      p1.position.set(-0.1, 0.65, 0.25);
      const p2 = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 12), stripeMat);
      p2.position.set(0.12, 0.62, -0.24);
      rig.add(p1, p2);
    }

    // 2. 다리 4개
    const legH = 0.34 * breed.legScale;
    const pawMat =
      breed.pattern === 'tuxedo' || breed.pattern === 'bicolor' || breed.pattern === 'point' ? secMat : bodyMat;

    const makeLeg = (lx, lz) => {
      const pivot = new THREE.Group();
      pivot.position.set(lx, 0.36, lz);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, legH, 12), pawMat);
      leg.position.y = -legH / 2;
      leg.castShadow = true;
      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), pawMat);
      paw.scale.set(1.2, 0.65, 1);
      paw.position.set(0.03, -legH, 0);
      pivot.add(leg, paw);
      rig.add(pivot);
      return pivot;
    };

    const legs = {
      fl: makeLeg(0.28, 0.2),
      fr: makeLeg(0.28, -0.2),
      bl: makeLeg(-0.28, 0.2),
      br: makeLeg(-0.28, -0.2)
    };

    // 3. 꼬리
    const tailPivot = new THREE.Group();
    tailPivot.position.set(-0.48, 0.58, 0);
    const tailMat = breed.pattern === 'point' ? secMat : bodyMat;
    const tailMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.065 * fluff, 0.085 * fluff, 0.72, 12), tailMat);
    tailMesh.position.set(-0.18, 0.28, 0);
    tailMesh.rotation.z = 0.62;
    tailMesh.castShadow = true;
    tailPivot.add(tailMesh);
    rig.add(tailPivot);

    // 4. 머리 그룹
    const headGroup = new THREE.Group();
    headGroup.position.set(0.45, 0.86, 0);
    const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.36 * fluff, 22, 18), bodyMat);
    headMesh.scale.set(1.0, 0.94, 1.06);
    headMesh.castShadow = true;
    headGroup.add(headMesh);

    if (breed.pattern === 'point') {
      const mask = new THREE.Mesh(new THREE.SphereGeometry(0.23, 16, 14), secMat);
      mask.position.set(0.18, -0.02, 0);
      headGroup.add(mask);
    }

    // 귀 (품종별)
    const earColorMat = breed.pattern === 'point' ? secMat : bodyMat;
    [-0.2, 0.2].forEach((ez) => {
      const ear = new THREE.Group();
      ear.position.set(0.02, 0.28, ez);
      if (breed.earType === 'folded') {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.22, 12), earColorMat);
        cone.rotation.z = -1.15;
        cone.rotation.x = ez > 0 ? 0.35 : -0.35;
        ear.add(cone);
      } else {
        const h = breed.earType === 'pointed' ? 0.34 : breed.earType === 'small' ? 0.2 : 0.27;
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.13, h, 12), earColorMat);
        cone.position.y = h / 2 - 0.03;
        cone.rotation.x = ez > 0 ? 0.2 : -0.2;
        const innerCone = new THREE.Mesh(new THREE.ConeGeometry(0.07, h * 0.65, 10), earInnerMat);
        innerCone.position.set(0.04, h / 2 - 0.04, 0);
        innerCone.rotation.x = ez > 0 ? 0.2 : -0.2;
        ear.add(cone, innerCone);
      }
      headGroup.add(ear);
    });

    // 눈 & 동공 & 코
    const pupils = [];
    const eyes = [];
    [-0.14, 0.14].forEach((ez) => {
      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 12), eyeMat);
      iris.position.set(0.31, 0.03, ez);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 10), pupilMat);
      pupil.scale.set(0.7, 1.15, 0.7);
      pupil.position.set(0.355, 0.03, ez);
      headGroup.add(iris, pupil);
      eyes.push(iris);
      pupils.push(pupil);
    });

    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), noseMat);
    nose.position.set(0.365, -0.05, 0);
    headGroup.add(nose);

    // 둥근 볼터치, 입매와 수염으로 표정을 더 또렷하고 사랑스럽게
    const cheekMat = new THREE.MeshStandardMaterial({ color: 0xf5a6a8, transparent: true, opacity: 0.72, roughness: 0.8 });
    [-1,1].forEach(side => {
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), cheekMat);
      cheek.scale.set(0.45,0.65,1.0); cheek.position.set(0.30,-0.105,side*0.205); headGroup.add(cheek);
      for(let w=0;w<2;w++){
        const whisker = new THREE.Mesh(new THREE.CylinderGeometry(0.006,0.006,0.24,5), new THREE.MeshStandardMaterial({color:0xf4eee6}));
        whisker.position.set(0.31,-0.09-w*0.045,side*(0.27+w*0.025));
        whisker.rotation.x=side*(0.42+w*0.18); whisker.rotation.z=0.9; headGroup.add(whisker);
      }
    });
    const mouthMat = new THREE.MeshStandardMaterial({color:0x8c5960, roughness:0.8});
    const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.045,0.009,6,12,Math.PI), mouthMat);
    mouth.position.set(0.39,-0.105,0); mouth.rotation.y=Math.PI/2; mouth.rotation.z=Math.PI; headGroup.add(mouth);

    rig.add(headGroup);

    // 목욕 거품 구체
    const foamGroup = new THREE.Group();
    const foamMat = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 });
    for (let i = 0; i < 6; i++) {
      const f = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), foamMat);
      f.position.set(-0.25 + i * 0.14, 0.8 + (i % 2) * 0.15, ((i % 3) - 1) * 0.18);
      foamGroup.add(f);
    }
    foamGroup.visible = false;
    rig.add(foamGroup);

    // 선택 링
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.55, 0.66, 28),
      new THREE.MeshBasicMaterial({ color: 0xef8a5b, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.02;
    ring.visible = false;
    root.add(ring);

    // 3D 레이캐스팅용 투명 히트박스
    const hitBox = new THREE.Mesh(
      new THREE.SphereGeometry(0.75, 10, 10),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitBox.position.y = 0.62;
    hitBox.userData = { type: 'cat', catId: cat.id };
    root.add(hitBox);

    this.scene.add(root);
    return {
      breedId: cat.breedId,
      root,
      rig,
      torso,
      legs,
      tailPivot,
      headGroup,
      eyes,
      pupils,
      foamGroup,
      ring,
      hitBox
    };
  }

  syncAndAnimateCats(state) {
    const activeIds = new Set(state.cats.map((c) => c.id));
    for (const [id, entry] of this.catMeshes.entries()) {
      if (!activeIds.has(id)) {
        this.scene.remove(entry.root);
        this.catMeshes.delete(id);
      }
    }

    state.cats.forEach((cat) => {
      let entry = this.catMeshes.get(cat.id);
      if (!entry || entry.breedId !== cat.breedId) {
        if (entry) this.scene.remove(entry.root);
        entry = this.createCatMesh3D(cat);
        this.catMeshes.set(cat.id, entry);
      }

      const stage = window.getCatStageInfo(cat);
      const scale = stage.scale;
      const worldPos = this.toWorldPos(cat.x, cat.y, cat);

      const shakeX = cat.angryShake > 0 ? Math.sin(this.time * 45) * 0.08 : 0;
      entry.root.position.set(worldPos.x + shakeX, worldPos.y, worldPos.z);
      entry.root.scale.setScalar(scale * 1.12);
      entry.ring.visible = cat.id === state.activeCatId && state.cats.length > 1;

      // 방향 (오른쪽 +X, 왼쪽 -X)
      const targetRotY = cat.facing >= 0 ? 0 : Math.PI;
      entry.rig.rotation.y += (targetRotY - entry.rig.rotation.y) * 0.22;

      // 머리 비율 (아기냥일수록 동글동글 큰 머리)
      const headScale = stage.id === 'newborn' ? 1.18 : stage.id === 'kitten' ? 1.09 : 1.0;
      entry.headGroup.scale.setScalar(headScale);

      // 상태별 3D 포즈 & 애니메이션
      const isWalking = cat.aiState === 'walking' || cat.aiState === 'approaching';
      const isSleeping = cat.aiState === 'sleeping';
      const isKneading = cat.aiState === 'kneading';
      const isGrooming = cat.aiState === 'grooming';
      const isFighting = cat.aiState === 'fighting';
      const isEating = cat.aiState === 'eating';
      const phase = this.time + (cat.animTime || 0);
      const isJumping = !!cat.jumpAnim || cat.jumpOffset > 8;

      // 이전 행동의 회전/다리 포즈가 다음 행동에 남지 않도록 매 프레임 기본 자세로 초기화
      entry.rig.position.y = 0;
      entry.rig.rotation.z = 0;
      entry.headGroup.rotation.z = 0;
      Object.values(entry.legs).forEach((leg) => { leg.rotation.z = 0; leg.position.y = 0.36; });

      if (isJumping) {
        const goingUp = cat.jumpAnim ? cat.jumpAnim.endY < cat.jumpAnim.startY : cat.jumpVy > 0;
        entry.rig.rotation.z = goingUp ? 0.28 : -0.22;
        entry.legs.fl.rotation.z = 0.55;
        entry.legs.fr.rotation.z = 0.55;
        entry.legs.bl.rotation.z = -0.5;
        entry.legs.br.rotation.z = -0.5;
      } else if (isFighting) {
        const punch = Math.sin(phase * 13) > 0 ? 1 : -1;
        entry.rig.rotation.z = Math.sin(phase * 9) * 0.12;
        entry.rig.position.y = Math.abs(Math.sin(phase * 10)) * 0.07;
        entry.legs.fl.rotation.z = punch > 0 ? -0.95 : 0.18;
        entry.legs.fr.rotation.z = punch < 0 ? -0.95 : 0.18;
        entry.legs.bl.rotation.z = Math.sin(phase * 9) * 0.12;
        entry.legs.br.rotation.z = -Math.sin(phase * 9) * 0.12;
        entry.headGroup.position.y = 0.82 + Math.abs(Math.sin(phase * 13)) * 0.06;
        entry.headGroup.rotation.z = Math.sin(phase * 13) * 0.13;
      } else if (isGrooming) {
        const lick = Math.sin(phase * 7.5);
        entry.rig.rotation.z = Math.sin(phase * 3.5) * 0.035;
        entry.rig.position.y = Math.abs(lick) * 0.018;
        entry.legs.fl.rotation.z = 0.18 + Math.max(0, lick) * 0.28;
        entry.legs.fr.rotation.z = 0.18 + Math.max(0, -lick) * 0.28;
        entry.headGroup.position.y = 0.78 + Math.max(0, lick) * 0.035;
        entry.headGroup.rotation.z = -0.16 - Math.max(0, lick) * 0.12;
      } else if (isKneading) {
        // 3D 꾹꾹이 모션: 앞발 두 개 번갈아 꾹꾹 누르기!
        const kc = Math.sin(this.time * 6.5);
        entry.rig.rotation.z = -kc * 0.08;
        entry.legs.fl.rotation.z = Math.max(0, kc) * 0.55;
        entry.legs.fr.rotation.z = Math.max(0, -kc) * 0.55;
        entry.legs.fl.position.y = 0.36 - Math.max(0, kc) * 0.07;
        entry.legs.fr.position.y = 0.36 - Math.max(0, -kc) * 0.07;
        entry.legs.bl.rotation.z = -0.9;
        entry.legs.br.rotation.z = -0.9;
        entry.headGroup.position.y = 0.82 - Math.abs(kc) * 0.05;
      } else if (isSleeping || cat.aiState === 'hiding') {
        entry.rig.rotation.z = 0;
        entry.rig.position.y = -0.18;
        Object.values(entry.legs).forEach((l) => {
          l.rotation.z = 1.25;
        });
        entry.headGroup.position.y = 0.66;
      } else if (isWalking) {
        entry.rig.rotation.z = 0;
        const gait = phase * (9.0 + (cat.laserSpeedFactor || 0) * 2.2);
        entry.rig.position.y = Math.abs(Math.sin(gait)) * 0.06;
        const swing = Math.sin(gait) * 0.55;
        entry.legs.fl.rotation.z = swing;
        entry.legs.fr.rotation.z = -swing;
        entry.legs.bl.rotation.z = -swing;
        entry.legs.br.rotation.z = swing;
        entry.headGroup.position.y = 0.86;
      } else {
        entry.rig.rotation.z = 0;
        entry.rig.position.y = Math.sin(phase * (2.1 + ((cat.id || '').length % 5) * 0.16)) * 0.018;
        Object.values(entry.legs).forEach((l) => {
          l.rotation.z = 0;
          l.position.y = 0.36;
        });
        entry.headGroup.position.y = isEating ? 0.64 + Math.sin(this.time * 12) * 0.08 : 0.86;
        entry.headGroup.rotation.z = isEating ? -0.45 : 0;
      }

      // 꼬리 흔들기
      const tailSpeed = cat.aiState === 'sulking' || isFighting ? 7 : cat.mood > 70 ? 3.2 : 1.5;
      entry.tailPivot.rotation.x = Math.sin(phase * tailSpeed) * (isFighting ? 0.58 : 0.35);

      // 눈 깜빡임 / 동공 확대
      const closed = isSleeping || cat.isBlinking || cat.purrTimer > 0 || isKneading;
      entry.eyes.forEach((eye) => (eye.scale.y = closed ? 0.15 : 1));
      entry.pupils.forEach((p) => {
        p.visible = !closed;
        p.scale.set(0.7 * cat.pupilScale, 1.15 * Math.min(1.25, cat.pupilScale), 0.7);
      });

      // 거품 표시
      entry.foamGroup.visible = cat.soapLevel > 0;
    });
  }

  syncEnvironment(state) {
    const wp = window.WALLPAPERS.find((w) => w.id === state.house.wallpaper) || window.WALLPAPERS[0];
    const fl = window.FLOORS.find((f) => f.id === state.house.floor) || window.FLOORS[0];
    this.wallMat.color.set(wp.colorBottom);
    this.floorMat.color.set(fl.color);
    this.plankLines.forEach((m) => m.color.set(fl.lineColor));

    // 시간대 하늘 & 조명
    const isNight = state.isSleepingNight || state.timeOfDay === 'night';
    if (isNight) {
      this.skyMat.color.setHex(0x28345c);
      this.celestialMat.color.setHex(0xfff3b0);
      this.cloudGroup.visible = false;
      this.sunLight.intensity = state.isSleepingNight ? 0.25 : 0.42;
      this.hemiLight.intensity = state.isSleepingNight ? 0.38 : 0.55;
      this.scene.background.setHex(state.isSleepingNight ? 0x1e2238 : 0xe5dfd6);
    } else if (state.timeOfDay === 'sunset') {
      this.skyMat.color.setHex(0xf7aa8e);
      this.celestialMat.color.setHex(0xffd27d);
      this.cloudGroup.visible = true;
      this.sunLight.intensity = 0.85;
      this.hemiLight.intensity = 0.82;
      this.scene.background.setHex(0xf7e7d4);
    } else {
      this.skyMat.color.setHex(0xbfe7ff);
      this.celestialMat.color.setHex(0xffe484);
      this.cloudGroup.visible = true;
      this.sunLight.intensity = 0.94;
      this.hemiLight.intensity = 0.9;
      this.scene.background.setHex(0xf6ede0);
    }

    // 배치 가구 on/off
    const placed = state.house.placedFurniture;
    Object.entries(this.furnitureMeshes).forEach(([id, mesh]) => {
      mesh.visible = placed.includes(id);
      if (id === 'cushion' && state.cats.some(c => !!c.bedId)) mesh.visible = false;
    });

    // 해먹 흔들림
    if (this.furnitureMeshes.hammock && placed.includes('hammock')) {
      const occupied = state.cats.some((c) => c.perchId === 'hammock');
      this.furnitureMeshes.hammock.rotation.z = occupied ? Math.sin(this.time * 3) * 0.04 : 0;
    }

    // 무드등 빛
    this.lampLight.intensity = placed.includes('mood_lamp') ? (isNight ? 1.5 : 0.45) : 0;

    // 밥그릇 사료 & 화장실 응가
    this.kibbleGroup.visible = state.bowlFoodTimer > 0;
    const mess = state.litterMess || 0;
    this.litterPoopMeshes.forEach((m, idx) => {
      m.visible = idx < mess;
    });

    if (this.showerDrops) this.showerDrops.visible = state.cats.some(c => c.aiState === 'bath');

    // 고양이 개개인 전용 침대 동기화
    const wantedBedKeys = new Set();
    state.cats.forEach((cat, idx) => {
      if (!cat.bedId) return;
      const bed = window.CAT_BED_CATALOG.find((b) => b.id === cat.bedId);
      if (!bed) return;
      const key = `${cat.id}:${bed.id}`;
      wantedBedKeys.add(key);

      let mesh = this.bedMeshes.get(key);
      if (!mesh) {
        mesh = this.createBedMesh3D(bed);
        this.scene.add(mesh);
        this.bedMeshes.set(key, mesh);
      }
      const spot = window.getCatBedSpot(idx);
      const pos = this.toWorldPos(spot.x, spot.y);
      mesh.position.set(pos.x, 0, pos.z);
    });

    for (const [key, mesh] of this.bedMeshes.entries()) {
      if (!wantedBedKeys.has(key)) {
        this.scene.remove(mesh);
        this.bedMeshes.delete(key);
      }
    }
  }

  updateCamera() {
    const presets = {
      default: { pos: [0, 6.3, 9.7], target: [0, 1.15, -0.45] },
      closeup: { pos: [0, 3.7, 5.6], target: [0, 0.85, -0.15] },
      angle: { pos: [5.4, 5.8, 8.2], target: [0.2, 1.1, -0.5] },
      top: { pos: [0, 10.2, 5.0], target: [0, 0.4, 0.1] }
    };
    const p = presets[this.camPreset] || presets.default;
    const tx = p.pos[0] + Math.sin(this.camYawOffset) * 3.5;
    const ty = Math.max(2.2, p.pos[1] + this.camPitchOffset * 2.5);
    const tz = p.pos[2] * this.camZoom;

    this.camera.position.lerp(new THREE.Vector3(tx, ty, tz), 0.1);
    this.cameraTarget.lerp(new THREE.Vector3(...p.target), 0.1);
    this.camera.lookAt(this.cameraTarget);
  }

  setCameraPreset(preset) {
    this.camPreset = preset;
    this.camYawOffset = 0;
    this.camPitchOffset = 0;
    this.camZoom = 1.0;
  }

  // 마우스 클라이언트 좌표 -> 2D 논리 좌표(840x540) 역투영 (3D 레이캐스팅!)
  screenToLogical2D(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ndcY = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), this.camera);

    const hitPoint = new THREE.Vector3();
    if (this.raycaster.ray.intersectPlane(this.floorPlane, hitPoint)) {
      const lx = Math.max(40, Math.min(800, hitPoint.x * 56 + 420));
      const ly = Math.max(140, Math.min(520, hitPoint.z * 52 + 420));
      return {
        x: lx,
        y: ly,
        canvasX: ((clientX - rect.left) / rect.width) * this.canvas.width,
        canvasY: ((clientY - rect.top) / rect.height) * this.canvas.height
      };
    }
    return {
      x: ((clientX - rect.left) / rect.width) * this.canvas.width,
      y: ((clientY - rect.top) / rect.height) * this.canvas.height,
      canvasX: ((clientX - rect.left) / rect.width) * this.canvas.width,
      canvasY: ((clientY - rect.top) / rect.height) * this.canvas.height
    };
  }

  // 3D 고양이/가구 클릭 판정
  raycastClick(clientX, clientY, state) {
    const rect = this.canvas.getBoundingClientRect();
    const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ndcY = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), this.camera);

    // 1. 고양이 히트박스 검사
    const catHits = Array.from(this.catMeshes.values()).map((e) => e.hitBox);
    const hits = this.raycaster.intersectObjects(catHits, false);
    if (hits.length > 0) {
      return { kind: 'cat', catId: hits[0].object.userData.catId };
    }

    // 2. 화장실 / 해먹 / 캣타워 검사
    const targets = [];
    if (this.litterGroup) targets.push({ kind: 'litter', obj: this.litterGroup });
    if (state.house.placedFurniture.includes('hammock')) targets.push({ kind: 'hammock', obj: this.furnitureMeshes.hammock });
    if (state.house.placedFurniture.includes('cat_tower')) targets.push({ kind: 'cat_tower', obj: this.furnitureMeshes.cat_tower });

    for (const t of targets) {
      if (this.raycaster.intersectObject(t.obj, true).length > 0) {
        return { kind: t.kind };
      }
    }
    return null;
  }

  projectToOverlay(worldVec) {
    const v = worldVec.clone().project(this.camera);
    return {
      x: (v.x * 0.5 + 0.5) * this.canvas.width,
      y: (-v.y * 0.5 + 0.5) * this.canvas.height
    };
  }

  addParticle(x, y, emoji, vy = -45) {
    this.particles.push({
      x: x + (Math.random() * 24 - 12),
      y,
      emoji,
      vy,
      vx: Math.random() * 20 - 10,
      life: 1.3,
      maxLife: 1.3,
      scale: 0.9 + Math.random() * 0.4
    });
  }

  addSoapBubble(x, y) {
    this.bubbles.push({
      x: x + (Math.random() * 44 - 22),
      y: y + (Math.random() * 32 - 16),
      r: 5 + Math.random() * 9,
      vy: -18 - Math.random() * 18,
      life: 1.6,
      maxLife: 1.6
    });
  }

  updateEffects(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const b = this.bubbles[i];
      b.y += b.vy * dt;
      b.x += Math.sin(this.time * 4 + i) * 12 * dt;
      b.life -= dt;
      if (b.life <= 0) this.bubbles.splice(i, 1);
    }
  }

  render(state, dt) {
    this.time += dt;
    this.updateEffects(dt);
    this.syncEnvironment(state);
    this.syncAndAnimateCats(state);
    this.updateCamera();
    this.renderer.render(this.scene, this.camera);

    this.render2DOverlay(state);
  }

  render2DOverlay(state) {
    if (!this.octx) return;
    const ctx = this.octx;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    // 1. 화장실 라벨 & 치워줘 말풍선
    const lBase = this.toWorldPos(70, 330);
    const lScreen = this.projectToOverlay(new THREE.Vector3(lBase.x, 0.05, lBase.z + 0.58));
    this.drawPill(ctx, lScreen.x, lScreen.y + 8, '🚽 화장실', '#fffdf8', '#4f6d65', '#2f4b44');

    // 화장실 바로 오른쪽에 붙어 있는 샤워부스 안내 라벨
    const showerWorld = this.toWorldPos(165, 330);
    const showerLabelPos = this.projectToOverlay(new THREE.Vector3(showerWorld.x, 0.08, showerWorld.z + 0.98));
    this.drawPill(ctx, showerLabelPos.x, showerLabelPos.y + 8, '🚿 샤워부스', '#f1fbff', '#4b7b88', '#315e6a');

    if ((state.litterMess || 0) > 0) {
      const bob = Math.sin(this.time * 4) * 3;
      const alertPos = this.projectToOverlay(new THREE.Vector3(lBase.x, 0.95, lBase.z));
      this.drawPill(ctx, alertPos.x, alertPos.y + bob, '🧹 치워줘!', '#fff5f2', '#e06d53', '#c84b31');
    }

    // 2. 고양이 개인 침대 이름표
    state.cats.forEach((cat, idx) => {
      if (!cat.bedId) return;
      const spot = window.getCatBedSpot(idx);
      const bPos = this.toWorldPos(spot.x, spot.y);
      const scr = this.projectToOverlay(new THREE.Vector3(bPos.x, 0.05, bPos.z + 0.62));
      this.drawPill(ctx, scr.x, scr.y + 8, `🛏️ ${cat.name}`, '#fffdf8', '#5c402c', '#3b2615');
    });

    // 3. 고양이 이름표 & 생각 말풍선
    state.cats.forEach((cat) => {
      const stage = window.getCatStageInfo(cat);
      const wPos = this.toWorldPos(cat.x, cat.y, cat);

      // 이름/상태표시는 바닥 아래로 파고들지 않도록 항상 바닥면 위에 투영합니다.
      const labelY = Math.max(0.22, wPos.y + 0.24);
      const nameScr = this.projectToOverlay(new THREE.Vector3(wPos.x, labelY, wPos.z + 0.56));
      const stateScr = this.projectToOverlay(new THREE.Vector3(wPos.x, Math.max(0.08, wPos.y + 0.04), wPos.z + 0.56));
      ctx.save();
      ctx.font = '700 12px sans-serif';
      ctx.textAlign = 'center';
      const labelWidth = Math.max(42, ctx.measureText(cat.name).width + 16);
      ctx.fillStyle = 'rgba(255,250,242,0.96)';
      ctx.strokeStyle = 'rgba(130,94,67,0.55)'; ctx.lineWidth=1;
      this.roundRect(ctx,nameScr.x-labelWidth/2,nameScr.y-2,labelWidth,20,9); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#543b2d';
      ctx.textBaseline = 'middle';
      ctx.fillText(cat.name, nameScr.x, nameScr.y + 8);
      const stateText = window.CatAI.getStateLabel(cat.aiState);
      ctx.font = '600 9px sans-serif';
      const stateWidth = Math.min(116, Math.max(48, ctx.measureText(stateText).width + 12));
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.strokeStyle = 'rgba(130,94,67,0.32)';
      this.roundRect(ctx,stateScr.x-stateWidth/2,stateScr.y-1,stateWidth,15,7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#6b625b';
      ctx.fillText(stateText, stateScr.x, stateScr.y + 6, stateWidth - 8);
      ctx.restore();

      if (cat.bubbleTimer > 0 && cat.bubbleEmoji) {
        const bScr = this.projectToOverlay(new THREE.Vector3(wPos.x, wPos.y + 1.9 * Math.max(0.72, stage.scale), wPos.z));
        ctx.save();
        ctx.fillStyle = 'rgba(255, 253, 249, 0.95)';
        ctx.strokeStyle = '#e5d4be';
        ctx.lineWidth = 1.5;
        this.roundRect(ctx, bScr.x - 18, bScr.y - 16, 36, 28, 12);
        ctx.fill();
        ctx.stroke();
        ctx.font = '16px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(cat.bubbleEmoji, bScr.x, bScr.y - 2);
        ctx.restore();
      }
    });

    // 4. 비눗방울 & 파티클 (2D 논리 좌표 -> 3D 위치 투영)
    for (const b of this.bubbles) {
      const w = this.toWorldPos(b.x, b.y);
      const s = this.projectToOverlay(new THREE.Vector3(w.x, 0.6, w.z));
      ctx.save();
      ctx.globalAlpha = Math.max(0, b.life / b.maxLife);
      ctx.strokeStyle = 'rgba(130, 200, 245, 0.95)';
      ctx.fillStyle = 'rgba(225, 246, 255, 0.6)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(s.x, s.y, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    for (const p of this.particles) {
      const w = this.toWorldPos(p.x, p.y);
      const rise = (p.maxLife - p.life) * 0.9;
      const s = this.projectToOverlay(new THREE.Vector3(w.x, 0.8 + rise, w.z));
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.font = `${Math.round(20 * p.scale)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(p.emoji, s.x, s.y);
      ctx.restore();
    }

    // 5. 커스텀 손 / 장난감 / 샤워 커서
    if (state.mouse.inside) {
      this.drawCursorTool(ctx, state);
    }
  }

  drawPill(ctx, x, y, text, bg, border, fg) {
    ctx.save();
    ctx.font = '700 11px sans-serif';
    const w = Math.max(58, ctx.measureText(text).width + 16);
    ctx.fillStyle = bg;
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.6;
    this.roundRect(ctx, x - w / 2, y - 9, w, 18, 9);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = fg;
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  drawCursorTool(ctx, state) {
    const x = state.mouse.canvasX ?? state.mouse.x;
    const y = state.mouse.canvasY ?? state.mouse.y;
    const down = state.mouse.down;
    ctx.save();

    if (state.activeTool === 'play') {
      if (state.activeToy === 'laser') {
        ctx.fillStyle = 'rgba(255, 50, 50, 0.9)';
        ctx.beginPath();
        ctx.arc(x, y, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 100, 100, 0.35)';
        ctx.beginPath();
        ctx.arc(x, y, 16, 0, Math.PI * 2);
        ctx.fill();
      } else if (state.activeToy === 'yarn') {
        ctx.font = '30px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('🧶', x, y);
      } else {
        ctx.strokeStyle = '#8b6a4f';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x + 34, y - 36);
        ctx.quadraticCurveTo(x + 12, y - 22, x, y);
        ctx.stroke();
        ctx.font = '26px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('🪶', x - 4, y + 6);
      }
      ctx.restore();
      return;
    }

    if (state.activeTool === 'bath') {
      ctx.font = down ? '34px sans-serif' : '30px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(state.bathStep === 'rinse' ? '🚿' : state.bathStep === 'dry' ? '🧻' : '🧽', x, y);
      ctx.restore();
      return;
    }

    ctx.translate(x, y);
    if (down) ctx.rotate(-0.18);
    ctx.font = down ? '32px sans-serif' : '29px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(down ? '🫳' : '🖐️', 0, 0);
    ctx.restore();
  }

  roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
}

window.GameRenderer = GameRenderer;
