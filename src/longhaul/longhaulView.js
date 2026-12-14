// 游戏上方窗口里的「远途」公路画面。
// 世界、地形、房子、树、天空、骑手全部直接用 GPT 做的「全景纵深版」原件（src/longhaul/gpt/ 原样复制，
// 只在 stream-engine.js 里加了按游戏窗口大小、按设备原生像素出图的入口）。这里只负责：
// 按游戏的车速往前推、按手指或方向键转向、按游戏的里程在首尾相连的五段路上找位置。
const BASE = './gpt/末日公路-Astra-远途/';

// 全部 15 个 GPT 精细 3D 建模场景按末日远途地貌自然串联：
// 前 12 境覆盖 0–1000km 主线远途，后 3 境（赛博霓雨 / 外星裂谷 / 云境王道）为深渊远征奇观，且支持随时在实景切换器中漫游！
const ENTER_AT = 2000;
const CHAIN = [
  'city', 'snow', 'forest', 'rain', 'wetland', 'mines',
  'wasteland', 'salt', 'volcanic', 'upland', 'night', 'coast',
  'cyberpunk', 'alien', 'otherworld',
];
const MAIN_SCENE_COUNT = 12;
const EDGE = 1200;
const LEAD_IN = 700;

export function warZoneIndex(km) {
  if (km >= 1000) {
    const extra = Math.floor((km - 1000) / 180) % (CHAIN.length - MAIN_SCENE_COUNT);
    return MAIN_SCENE_COUNT + extra;
  }
  return Math.max(0, Math.min(MAIN_SCENE_COUNT - 1, Math.floor((Math.max(0, km) / 1000) * MAIN_SCENE_COUNT)));
}

export async function createLonghaulView(container, overlay) {
  const [{ loadOrbitalPod }, { loadShorelineCraft }, { loadPhotoField }, { THREE }, { loadWorld }, { makeStream }, { clamp }] = await Promise.all([
    import(BASE + 'future-transit.js'),
    import(BASE + 'tactile-shoreline.js'),
    import(BASE + 'zones/highland-field-material.js'),
    import(BASE + 'world-geometry.js'),
    import(BASE + 'zone-registry.js'),
    import(BASE + 'stream-engine.js'),
    import(BASE + 'world-route.js'),
  ]);
  // 和原版同样的设备判断：手机上原版就是这套几何密度，这里只把清晰度拉满
  const low = matchMedia('(pointer:coarse)').matches || navigator.hardwareConcurrency <= 4;
  const [world, photoField, craft, pod] = await Promise.all([loadWorld(), loadPhotoField(THREE), loadShorelineCraft(THREE), loadOrbitalPod(THREE)]);

  const host = document.createElement('div');
  host.className = 'longhaul-host';
  host.style.cssText = 'position:absolute;inset:0;overflow:hidden;display:none;z-index:0;';
  container.insertBefore(host, overlay || null);
  let beforeRender = null;
  // 竖屏全屏时镜头往下压：操作区收着时车在画面中部；事件、车战把操作区展开到一半多时再压一些，车和敌人都留在上半屏
  let pitchBias = 0;
  const pitchTarget = () => (coverSpot?.pitch != null ? coverSpot.pitch : document.body.classList.contains('on-cover') ? -0.15 : container.clientHeight > container.clientWidth * 1.4
    ? (document.body.classList.contains('wm-event') || document.body.classList.contains('wm-open') ? -0.36 : -0.19) : 0);
  const engine = makeStream(host, world, low, false, true, true, true, true, photoField, true, true, true, true, craft, pod,
    { sizeHost: container, fullRes: true, pitchBias: () => pitchBias,
      beforeRender: (cam, dt) => beforeRender?.(cam, dt) });
  const canvas = engine.renderer.domElement;
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;';
  // 换车：把游戏里正在用的那台车（精模、改装件、车上的人）复制一份，挂到 GPT 骑手的位置上，
  // 跟着它的位置和坡度走；GPT 自己的摩托和骑手藏起来。
  const SKU = await import('../../vendor/three/addons/utils/SkeletonUtils.js').catch(() => null);
  const riderParts = [...engine.rider.children];
  let car = null, carKey = null, carWheels = [], carTwoWheel = true;
  // 车漆、玻璃要有环境反光：借游戏原画面那张环境图，只给这台车用（复制一份材质，不碰 GPT 的场景灯光）
  function ownMaterials(root, env) {
    const seen = new Map();
    root.traverse((o) => {
      if (!o.material) return;
      const one = (m) => {
        if (seen.has(m)) return seen.get(m);
        const c = m.clone();
        if (m.onBeforeCompile) { c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; }
        if (env && 'envMap' in c) { c.envMap = env; c.envMapIntensity = 1.35; }
        c.needsUpdate = true;
        seen.set(m, c);
        return c;
      };
      o.material = Array.isArray(o.material) ? o.material.map(one) : one(o.material);
    });
  }
  // 环境图要在 GPT 这边的渲染器里生成（另一个渲染器生成的贴图在这里用不了）：
  // 上蓝下灰、地平线偏暖的天空球，只拿来给车漆和玻璃做反光
  let carEnv = null;
  function makeCarEnv() {
    const pm = new THREE.PMREMGenerator(engine.renderer);
    const sc = new THREE.Scene();
    sc.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide,
      vertexShader: 'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec3 vP;void main(){float h=vP.y;vec3 sky=mix(vec3(.95,.86,.74),vec3(.42,.58,.86),smoothstep(0.,.55,h));vec3 c=mix(vec3(.36,.36,.38),sky,smoothstep(-.18,.02,h));gl_FragColor=vec4(c,1.);}',
    })));
    const tex = pm.fromScene(sc, 0.04).texture;
    pm.dispose();
    return tex;
  }
  function useVehicle(src, key, twoWheel) {
    if (key === carKey) return;
    carKey = key;
    if (car) { engine.rider.remove(car); car = null; carWheels = []; }
    for (const p of riderParts) p.visible = !src;
    if (!src) return;
    car = SKU ? SKU.clone(src) : src.clone(true);
    car.position.set(0, 0, 0);
    car.rotation.set(0, 0, 0);
    car.visible = true;
    car.traverse((o) => {
      if (o.isMesh || o.isSkinnedMesh) o.frustumCulled = false;
      if (/^wheel_/.test(o.name)) carWheels.push({ spin: o, r: 0.3 });
    });
    carEnv ??= makeCarEnv();
    ownMaterials(car, carEnv);
    carTwoWheel = !!twoWheel;
    engine.rider.add(car);
  }
  // 远景层次：GPT 的远山只铺在道路两侧，2.6 公里外就淡掉，正前方远处只剩天。
  // 这几段在 3 公里、3.4 公里各围一圈远山轮廓（近的一圈清楚些，远的一圈更淡），跟着镜头走。
  // 只给远景偏空的几段加；颜色按段定，和天色、雾色混合，不加任何模糊。
  const FAR = {
    city:     { tone: 0x55657a, lo: 95,  hi: 300, air: [0.45, 0.66], kind: 'hill',  seed: 3 },
    rain:     { tone: 0x34424e, lo: 60,  hi: 260, air: [0.42, 0.62], kind: 'hill',  seed: 7 },
    mines:    { tone: 0x7c6249, lo: 160, hi: 430, air: [0.40, 0.60], kind: 'mesa',  seed: 11 },
    volcanic: { tone: 0x4e3640, lo: 150, hi: 620, air: [0.38, 0.58], kind: 'cone',  seed: 13 },
  };
  const hazeU = { value: new THREE.Color(0.7, 0.75, 0.8) };
  function ridgeMaterial(cfg, layer) {
    const m = new THREE.ShaderMaterial({
      uniforms: { tone: { value: new THREE.Color(cfg.tone) }, haze: hazeU,
        air: { value: layer ? new THREE.Vector2(Math.min(0.92, cfg.air[0] + 0.06), Math.min(0.95, cfg.air[1] + 0.12)) : new THREE.Vector2(Math.max(0.2, cfg.air[0] - 0.08), cfg.air[1]) },
        fade: { value: 0 } },
      transparent: true, depthWrite: true, side: THREE.DoubleSide, fog: false,
      vertexShader: 'attribute float lift;varying float vLift;varying float vShade;attribute float shade;void main(){vLift=lift;vShade=shade;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform vec3 tone,haze;uniform vec2 air;uniform float fade;varying float vLift;varying float vShade;void main(){if(fade<.004)discard;float a=mix(air.y,air.x,smoothstep(0.,.9,vLift));vec3 rock=tone*(.6+.8*vShade);gl_FragColor=vec4(mix(rock,haze,a),fade);}',
    });
    m.userData.keepAcrossChunks = true;
    return m;
  }
  function ridgeProfile(cfg, layer, th) {
    const k = cfg.seed * 1.37 + layer * 4.1;
    const n = 0.5 * Math.sin(th * 3 + k) + 0.27 * Math.sin(th * 7.3 + k * 2.1) + 0.15 * Math.sin(th * 17.9 + k * 0.7) + 0.08 * Math.sin(th * 41 + k * 3.3);
    let h = cfg.lo + (cfg.hi - cfg.lo) * (0.5 + 0.5 * n);
    if (cfg.kind === 'mesa') h = cfg.lo + (cfg.hi - cfg.lo) * Math.min(1, Math.max(0, (0.5 + 0.5 * n) * 1.8 - 0.35));   // 平顶台地
    if (cfg.kind === 'cone') for (let i = 0; i < 5; i++) {
      const c = (i / 5) * Math.PI * 2 + k, d = Math.atan2(Math.sin(th - c), Math.cos(th - c));
      h = Math.max(h, cfg.lo * 0.8 + (cfg.hi * (1.12 - 0.1 * i) - cfg.lo * 0.8) * Math.pow(Math.max(0, 1 - Math.abs(d) / 0.24), 1.8));   // 几座火山锥：山坡往下渐宽、略凹
    }
    // 山脊线上的碎齿：岩脊、垭口，远看才不像剪纸
    h += (cfg.hi - cfg.lo) * (0.05 * Math.sin(th * 97 + k) + 0.03 * Math.sin(th * 233 + k * 1.7) + 0.018 * Math.sin(th * 541 + k * 0.3));
    return h * (layer ? 1.25 : 1);
  }
  function makeRidges(cfg) {
    const g = new THREE.Group();
    g.userData.mats = [];
    for (const [layer, radius] of [[0, 2950], [1, 3420]]) {
      const N = 1440, pos = [], lift = [], shade = [], idx = [];
      for (let i = 0; i <= N; i++) {
        const th = (i / N) * Math.PI * 2, h = ridgeProfile(cfg, layer, th);
        const hPrev = ridgeProfile(cfg, layer, th - 0.03), hNext = ridgeProfile(cfg, layer, th + 0.03), lean = Math.max(-1, Math.min(1, (hNext - hPrev) / 90));
        const x = Math.sin(th) * radius, z = -Math.cos(th) * radius;
        // 明暗只按山坡朝向：朝左的坡亮、朝右的坡暗，平缓处居中
        const s = Math.max(0, Math.min(1, 0.5 + 0.45 * lean));
        pos.push(x, -160, z, x, h, z); lift.push(0, 1, 0, 1); shade.push(0.5 + 0.3 * (s - 0.5), s);
        if (i) { const a = i * 2; idx.push(a - 2, a - 1, a, a - 1, a + 1, a); }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('lift', new THREE.Float32BufferAttribute(lift, 1));
      geo.setAttribute('shade', new THREE.Float32BufferAttribute(shade, 1));
      geo.setIndex(idx);
      const mat = ridgeMaterial(cfg, layer);
      const m = new THREE.Mesh(geo, mat);
      m.renderOrder = -50 + layer; m.frustumCulled = false; m.name = '远景山脊层' + layer;
      g.add(m); g.userData.mats.push(mat);
    }
    return g;
  }
  // 每段一组远山，按 GPT 自己的段间过渡比例交叉淡入淡出：开过交界时旧的慢慢淡掉、新的慢慢出来
  const ridgeSets = new Map();
  let hazeSrc = null;
  // 2026-12-14 用户看了说「背景差了这么多，GPT 的很清楚」：自己加的远山环像纸板剪影、还挡住地平线的晨光和城市天际线，
  // 默认关掉，远景一律用 GPT 原样（地址带 ?ridges=1 才打开，留作对照）
  const OWN_RIDGES = new URLSearchParams(location.search).get('ridges') === '1';
  function ridgesFor(id) {
    if (!OWN_RIDGES || !FAR[id]) return null;
    if (!ridgeSets.has(id)) { const g = makeRidges(FAR[id]); g.visible = false; engine.scene.add(g); ridgeSets.set(id, g); }
    return ridgeSets.get(id);
  }
  function updateRidges() {
    if (!hazeSrc) engine.scene.traverse((o) => { if (!hazeSrc && o.material?.uniforms?.haze?.value?.isColor && o.material !== undefined && !o.name.startsWith('远景')) hazeSrc = o.material.uniforms.haze; });
    if (hazeSrc) hazeU.value.copy(hazeSrc.value);
    const [a, b, t] = world.blends(distance);
    const weight = new Map([[a.id, a === b ? 1 : 1 - t]]);
    if (a !== b) weight.set(b.id, (weight.get(b.id) || 0) + t);
    const c = engine.camera.position, road = world.pose(distance);
    for (const id of new Set([...weight.keys(), ...ridgeSets.keys()])) {
      const w = weight.get(id) || 0, g = w > 0.001 ? ridgesFor(id) : ridgeSets.get(id);
      if (!g) continue;
      g.visible = w > 0.001;
      for (const m of g.userData.mats) m.uniforms.fade.value = w;
      if (g.visible) g.position.set(c.x, road.y - engine.origin.y, c.z);
    }
  }
  // ---------------------------------------------------------------- 路边遭遇与车战
  // 原来那套舞台（怪物、人物、宝箱、路边摊、事件里的人和物、追车的敌人）原样搬过来，
  // 摆在一个跟着车走的「舞台」里：原点在车所在处的路中心，-Z 朝前方路面，随路的走向和坡度转。
  // 遭遇时舞台接管镜头，世界还是这条路，不再切到另一个场景。
  const stageFrame = new THREE.Group();
  stageFrame.name = '路边遭遇舞台';
  stageFrame.rotation.order = 'YXZ';
  engine.scene.add(stageFrame);
  const stageCam = new THREE.PerspectiveCamera(58, 1, 0.12, 3600);
  const [{ createEncounterStage }, { createCombatChase }] = await Promise.all([
    import('../ui/encounterStage.js?v=136'), import('../ui/combatChase.js?v=136'),
  ]);
  const stage = createEncounterStage(THREE, stageFrame, stageCam, { shopOnRoad: true });
  const chase = createCombatChase(THREE, { scene: stageFrame, ROAD_HALF: 4.2 });
  let chaseOut = null, season = 'winter', carZ = 0;
  // 舞台上的模型用的是带反光的材质：复制一份挂上这边生成的环境图（不改动原画面共用的材质）
  let envSweep = 0;
  function lightStage() {
    carEnv ??= makeCarEnv();
    stageFrame.traverse((o) => {
      if (!o.material || o.userData.lhLit) return;
      o.userData.lhLit = true;
      // 只给带光照计算的标准材质挂环境图；不带法线的发光件、线条挂上会算出无效像素，被后期处理扩散成整屏发黑
      const hasNormal = !!o.geometry?.attributes?.normal;
      const one = (m) => {
        if (!m || !m.isMeshStandardMaterial || !hasNormal || m.envMap) return m;
        const c = m.clone();
        if (m.onBeforeCompile) { c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; }
        c.envMap = carEnv; c.envMapIntensity = 1.1; c.needsUpdate = true;
        return c;
      };
      o.material = Array.isArray(o.material) ? o.material.map(one) : one(o.material);
    });
  }
  // ---- 贴地影子：舞台上的人、怪、箱子、摊子、敌车，和自己的车（四轮车）----
  // 舞台上的模型不进原画面的阴影图，原来看着像悬在路面上。这里照原画面骑手影子的做法：
  // 脚下一圈很实的接触暗部 + 按太阳方向拉出去、越远越淡的身体影子；浓淡直接跟原画面骑手影子的浓淡走（阴天自动变淡）。
  const contactMat = () => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, fog: false,
    uniforms: { sun: { value: new THREE.Vector2() }, size: { value: new THREE.Vector2(1, 1) }, rad: { value: new THREE.Vector2(0.4, 0.4) }, hgt: { value: 1 }, opacity: { value: 0.5 } },
    vertexShader: 'varying vec2 vP;uniform vec2 size;void main(){vP=(uv-.5)*size;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 vP;uniform vec2 sun,rad;uniform float hgt,opacity;
      void main(){
        vec2 c=vP+sun*hgt*.42;               // 网格中心往太阳反方向挪过，这里挪回脚下
        vec2 q=c/(rad*1.45);
        float foot=exp(-1.8*dot(q,q));            // 脚下接触暗部：比物体底面略大一圈，边缘慢慢淡开
        float body=0.;
        for(int i=0;i<5;i++){
          float j=float(i)/4.;
          vec2 v=(c-sun*hgt*(.12+.78*j))/(rad*(1.2+.45*j));
          body=max(body,(1.-j*.55)*exp(-2.2*dot(v,v)));
        }
        float a=clamp(foot*.8+body*.6,0.,1.)*opacity*1.25;
        if(a<.006)discard;
        gl_FragColor=vec4(.023,.029,.048,a);
      }`,
  });
  const contacts = new Map();          // 舞台子物体 → 影子
  const flatGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const sunLocal = new THREE.Vector3(), boxTmp = new THREE.Box3(), sizeTmp = new THREE.Vector3();
  let sunLight = null, riderShade = null, sizeSweep = 0;
  const invFrame = new THREE.Matrix4(), meshM = new THREE.Matrix4();
  function casterSize(o) {
    // 量一次体型（模型换成精模后体型会变：每秒重新量一次）。在舞台自己的坐标里量，不受路的走向影响
    const pos = o.position.clone(), rot = o.rotation.clone();
    o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.updateMatrixWorld(true);
    invFrame.copy(o.parent.matrixWorld).invert();
    boxTmp.makeEmpty();
    o.traverse((m) => {
      if (!(m.isMesh || m.isSkinnedMesh) || !m.visible || m.material?.transparent || m.userData.noBounds) return;
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      boxTmp.union(m.geometry.boundingBox.clone().applyMatrix4(meshM.multiplyMatrices(invFrame, m.matrixWorld)));
    });
    o.position.copy(pos); o.rotation.copy(rot); o.updateMatrixWorld(true);
    if (boxTmp.isEmpty()) return null;
    boxTmp.getSize(sizeTmp);
    return { h: Math.min(4, sizeTmp.y), rx: Math.min(2.6, sizeTmp.x * 0.42), rz: Math.min(3.2, sizeTmp.z * 0.42) };
  }
  // 舞台是车所在处路面的切平面；离车远一点、路有弧度时真实路面会高出几厘米：按原画面的路面高度（含路拱）算回舞台里
  const gTmp = new THREE.Vector3();
  function groundY(x, z) {
    gTmp.set(x, 0, z);
    stageFrame.localToWorld(gTmp);
    const d = -(gTmp.z + engine.origin.z), q = world.pose(d);
    const lat = x;                                   // 舞台的 x 就是离路中心的横向距离
    // 路面上：路面高度加路拱；路面外（路边摊、箱子在路肩外）：取原画面地形的真实高度
    gTmp.y = (Math.abs(lat) <= q.w ? q.y + world.crown(lat, d, q.w) : world.groundHeight(d, lat, q)) - engine.origin.y;
    stageFrame.worldToLocal(gTmp);
    return gTmp.y;
  }
  function updateContacts(dt, carLocal) {
    sunLight ??= engine.scene.children.find((o) => o.isDirectionalLight);
    riderShade ??= engine.scene.getObjectByName('riderShadow');
    if (!sunLight) return;
    // 太阳方向换到舞台里：影子朝太阳的反方向拉，太阳越低拉得越长（最长按高度的 1.8 倍）
    sunLocal.copy(sunLight.position).normalize().transformDirection(tmpM.copy(stageFrame.matrixWorld).invert());
    const k = Math.min(1.8, 0.74 / Math.max(0.25, sunLocal.y));
    const sx = -sunLocal.x * k, sz = -sunLocal.z * k;
    const op = riderShade ? riderShade.material.uniforms.opacity.value * 1.05 : 0.5;
    sizeSweep -= dt;
    const remeasure = sizeSweep <= 0;
    if (remeasure) sizeSweep = 1;
    const seen = new Set();
    const cast = (key, x, y, z, s, rot = 0) => {
      let c = contacts.get(key);
      if (!c) { c = new THREE.Mesh(flatGeo, contactMat()); c.userData.noContact = true; c.frustumCulled = false; c.renderOrder = 2; c.name = '贴地影子'; stageFrame.add(c); contacts.set(key, c); }
      seen.add(key);
      c.visible = true;
      // 影子网格按太阳方向伸长，把身体影子整个罩住
      const ex = Math.abs(sx) * s.h, ez = Math.abs(sz) * s.h;
      const r = Math.max(s.rx, s.rz);
      const w = 2 * r * 2.6 + ex, d = 2 * r * 2.6 + ez;
      c.position.set(x + sx * s.h * 0.42, groundY(x, z) + 0.04, z + sz * s.h * 0.42);
      c.scale.set(w, 1, d);
      const u = c.material.uniforms;
      // 物体自己转了方向：椭圆跟着转（这里只按长短轴近似，转 90 度时长短对调）
      const turned = Math.abs(Math.sin(rot)) > 0.7;
      u.rad.value.set(Math.max(0.18, turned ? s.rz : s.rx), Math.max(0.18, turned ? s.rx : s.rz));
      u.size.value.set(w, d); u.sun.value.set(sx, sz); u.hgt.value = s.h; u.opacity.value = op;
    };
    for (const o of stageFrame.children) {
      if (o.userData.noContact || o.isPoints || o.isLight || !o.visible || o.position.y > 0.9) continue;
      const gy = groundY(o.position.x, o.position.z);
      if (Math.abs(gy) < 3) { o.position.y += gy; o.userData.gyA = gy; }
      if (remeasure || !o.userData.cSize) o.userData.cSize = casterSize(o);
      const s = o.userData.cSize;
      if (!s || s.h < 0.3 || Math.max(s.rx, s.rz) < 0.12) continue;
      cast(o, o.position.x, 0, o.position.z, s, o.rotation.y);
    }
    // 自己的车：两轮车原画面已经有骑手影子；四个轮子的车再补一块车身大小的影子
    if (car && !carTwoWheel && carLocal) {
      if (remeasure || !car.userData.cSize) { car.userData.cSize = casterSize(car); }
      if (car.userData.cSize) cast('__car', carLocal.x, 0, carLocal.z, car.userData.cSize, 0);
    }
    for (const [key, c] of contacts) {
      if (seen.has(key)) continue;
      if (typeof key === 'string' || key.parent === stageFrame) { c.visible = false; continue; }
      stageFrame.remove(c); c.material.dispose(); contacts.delete(key);   // 物体已经被舞台清掉
    }
  }
  const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpV = new THREE.Vector3(), tmpS = new THREE.Vector3();
  let combatBlend = 0, cbHave = false;
  const cbPos = new THREE.Vector3(), cbLook = new THREE.Vector3(), cbCam = new THREE.PerspectiveCamera();
  function placeStage() {
    // 打架时车怠速开到打架的地方旁边：舞台原点往后挪 carZ，车在舞台里就站在 z = carZ 处
    const d0 = distance + carZ;
    const p = world.pose(d0), a = world.pose(d0 - 2), b = world.pose(d0 + 2);
    const dx = (b.x - a.x) / 4, dy = (b.y - a.y) / 4;
    stageFrame.position.set(p.x - engine.origin.x, p.y + 0.03 - engine.origin.y, -d0 - engine.origin.z);
    stageFrame.rotation.set(Math.atan(dy), Math.atan2(-dx, 1), 0);
    stageFrame.updateMatrixWorld(true);
  }
  // 游戏镜头 → 舞台里的本地镜头 → 舞台改完 → 再放回游戏镜头
  beforeRender = (cam, dt) => {
    placeStage();
    tmpM.copy(stageFrame.matrixWorld).invert().multiply(cam.matrixWorld);
    tmpM.decompose(stageCam.position, stageCam.quaternion, tmpS);
    stageCam.fov = cam.fov; stageCam.aspect = cam.aspect; stageCam.near = cam.near; stageCam.far = cam.far;
    stageCam.updateProjectionMatrix(); stageCam.updateMatrixWorld(true);
    if (stage.applyCamera(Math.min(0.05, dt || 0.016))) {
      // 竖屏全屏时下面有操作区：遭遇镜头再往下压一点，人和怪落在画面中上部
      if (container.clientHeight > container.clientWidth * 1.4) stageCam.rotateX(document.body.classList.contains('foot-fighting') ? -0.05 : -0.16);
      stageCam.updateMatrixWorld(true);
      tmpM.multiplyMatrices(stageFrame.matrixWorld, stageCam.matrixWorld);
      tmpM.decompose(cam.position, cam.quaternion, tmpS);
      cam.fov = stageCam.fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
    }
    // 车战（竖屏）：原来的跟车镜头太窄，旁边车道的敌车跑出画面。退后、抬高，把自己的车和敌车一起框进来
    const eg = chase.mainGroup?.();
    const portrait = container.clientHeight > container.clientWidth * 1.4;
    const wantCb = chaseOut?.active && eg && portrait && !stage.isActive() ? 1 : 0;
    combatBlend += (wantCb - combatBlend) * (1 - Math.exp(-2.2 * Math.min(0.05, dt || 0.016)));
    if (combatBlend > 0.005 && (eg || cbHave)) {
      if (eg) {
        const ex = eg.position.x, ez = eg.position.z;
        const midX = (offset + ex) / 2, midZ = (carZ + ez) / 2, span = Math.abs(ex - offset);
        const back = 8.5 + span * 1.1;
        cbPos.set(midX * 0.7 - Math.sign(ex - offset) * 0.8, 4.4 + span * 0.25, Math.max(carZ, ez) + back);
        cbLook.set(midX, 0.7, midZ - 1.2);
        cbHave = true;
      }
      // 从游戏镜头（换算到舞台里）往车战镜头混
      tmpM.copy(stageFrame.matrixWorld).invert().multiply(cam.matrixWorld);
      tmpM.decompose(stageCam.position, stageCam.quaternion, tmpS);
      cbCam.position.copy(cbPos); cbCam.up.set(0, 1, 0); cbCam.lookAt(cbLook);
      stageCam.position.lerp(cbPos, combatBlend);
      stageCam.quaternion.slerp(cbCam.quaternion, combatBlend);
      stageCam.updateMatrixWorld(true);
      tmpM.multiplyMatrices(stageFrame.matrixWorld, stageCam.matrixWorld);
      tmpM.decompose(cam.position, cam.quaternion, tmpS);
      cam.fov += (60 - cam.fov) * combatBlend; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
    }
    // 车战里车被敌人撞、开炮时镜头抖一下
    const shake = chaseOut?.shake || 0;
    if (shake > 0.01) { cam.position.x += (Math.random() - 0.5) * shake * 0.25; cam.position.y += (Math.random() - 0.5) * shake * 0.18; cam.updateMatrixWorld(true); }
    stageCam.updateMatrixWorld(true);
  };
  const ro = new ResizeObserver(() => engine.resize());
  ro.observe(container);

  let throttle = 0, pinned = null, visible = false, zoneId = null, zone = null, entryLook = null;
  let distance = 0, time = 0, speed = 0, offset = 0, steer = 0, offsetTarget = null;
  const keys = new Set();
  const onKey = (down) => (e) => {
    if (!visible) return;
    if (/^(ArrowLeft|ArrowRight|KeyA|KeyD)$/.test(e.code)) { if (down) keys.add(e.code); else keys.delete(e.code); offsetTarget = null; }
  };
  window.addEventListener('keydown', onKey(true));
  window.addEventListener('keyup', onKey(false));

  const chain = CHAIN.map((id) => world.zones.find((z) => z.id === id)).filter(Boolean);
  let sceneOverrideId = null;
  // 游戏里程 → 15 个 3D 场景自然衔接映射
  function targetFor(km) {
    if (sceneOverrideId) {
      const oz = world.zones.find((z) => z.id === sceneOverrideId);
      if (oz) {
        const k = Math.max(0, chain.findIndex((z) => z.id === oz.id));
        return { k, d: oz.t0 + ENTER_AT };
      }
    }
    const k = warZoneIndex(km), z = chain[k] || chain[0];
    const f = km >= 1000
      ? ((km - 1000) % 180) / 180
      : Math.max(0, Math.min(1, ((km / 1000) * MAIN_SCENE_COUNT) - k));
    return { k, d: z.t0 + EDGE + f * (z.length - 2 * EDGE) };
  }
  let chainK = -1, needSync = true;
  let coverSpot = null, coverStart = 0;   // 封面：停在 GPT 世界里挑好的一处，车慢慢开，开出一小段就回到起点
  // 只在画面藏着的时候（停车、遭遇、车战）对位置，所以玩家看不到跳；开车时一直连续往前走
  function sync(km) {
    const { k, d } = targetFor(km);
    let next = d;
    if (chainK >= 0 && k === chainK + 1) next = chain[k].t0 - LEAD_IN;            // 刚进下一个战区：从过渡带前面开过去
    else if (chainK === k && distance > d) next = distance;                          // 同一战区里不往回退
    const jumped = Math.abs(next - distance) > 30;
    chainK = k;
    distance = next;
    zone = world.locate(distance);
    zoneId = chain[k].id;
    entryLook = null;
    if (jumped) {
      // 换位置时从暗处淡入，不让人看到瞬移
      host.style.transition = 'none'; host.style.opacity = '0';
      requestAnimationFrame(() => { host.style.transition = 'opacity .6s ease'; host.style.opacity = '1'; });
      offset = 0; steer = 0; engine.draw({ distance, time, dt: 0, speed: Math.max(speed, 1), offset, steer, scenic: false, full: true, entryLook }); }
  }
  function enter(id) {   // 本机对照截图用
    zone = world.zones.find((z) => z.id === id) || world.zones[1];
    zoneId = id;
    distance = zone.t0 + ENTER_AT;
    entryLook = zone.id;
    offset = 0; steer = 0;
    engine.draw({ distance, time, dt: 0, speed: Math.max(speed, 1), offset, steer, scenic: false, full: true, entryLook });
  }

  return {
    canvas,
    world,
    isVisible: () => visible,
    show(on) {
      if (visible === !!on) return;
      visible = !!on;
      host.style.display = visible ? 'block' : 'none';
      if (visible) { engine.resize(); needSync = true; }
      else keys.clear();
    },
    resync() { needSync = true; },
    // 封面用：spot = { id: 段名, km: 段内公里, len: 来回开的米数 }；传 null 回到按游戏里程对位
    cover(spot) {
      if (spot) { if (!coverSpot || coverSpot.id !== spot.id || coverSpot.km !== spot.km) { coverSpot = spot; zoneId = null; } }
      else if (coverSpot) { coverSpot = null; pinned = null; zoneId = null; needSync = true; }
    },
    getSceneList() {
      return chain.map((z, idx) => ({
        id: z.id,
        label: z.spec?.label || z.label || z.id,
        subtitle: z.spec?.subtitle || z.subtitle || '',
        index: idx + 1,
      }));
    },
    getCurrentScene() {
      const cur = zone || world.locate(distance) || chain[0];
      const idx = Math.max(0, chain.findIndex((z) => z.id === cur?.id));
      return {
        id: cur?.id || 'city',
        label: cur?.spec?.label || cur?.label || '远途公路',
        subtitle: cur?.spec?.subtitle || cur?.subtitle || '',
        index: idx + 1,
        total: chain.length,
        overridden: !!sceneOverrideId,
      };
    },
    setSceneOverride(id) {
      sceneOverrideId = id || null;
      if (sceneOverrideId) {
        const target = world.zones.find((z) => z.id === sceneOverrideId);
        if (target) {
          pinned = null;
          zone = target;
          zoneId = target.id;
          distance = target.t0 + ENTER_AT;
          entryLook = target.id;
          offset = 0; steer = 0;
          host.style.transition = 'none'; host.style.opacity = '0';
          requestAnimationFrame(() => { host.style.transition = 'opacity .45s ease'; host.style.opacity = '1'; });
          engine.draw({ distance, time, dt: 0, speed: Math.max(speed, 1), offset, steer, scenic: false, full: true, entryLook });
        }
      } else {
        needSync = true;
      }
    },
    // 路边遭遇、事件、车战：和原画面同样的接口
    setEncounter(enc) { stage.set(enc); },
    projectEncounter(which, atY) { return stage.project(which, atY); },
    burstEncounter(which, kind) { stage.burst?.(which, kind); },
    preloadEncounter(kinds) { return stage.preload(kinds); },
    setCombat(c) { chase.set(c); },
    combatBeat(b) { chase.beat(b); },
    combatAnchor() { const p = chase.anchor?.(); if (!p) return null; p.project(stageCam); return p.z < 1 ? { x: (p.x + 1) / 2, y: (1 - p.y) / 2 } : null; },
    setSeason(id) { season = id; },
    // 敌人（车战里的敌车 / 怪）在屏幕上的范围（0～1），给「点敌车开火」用
    combatBox() {
      const g = chase.mainGroup?.();
      if (!g || !g.visible) return null;
      const b = new THREE.Box3().setFromObject(g);
      if (b.isEmpty()) return null;
      let x0 = 1, y0 = 1, x1 = 0, y1 = 0, n = 0;
      for (let i = 0; i < 8; i++) {
        const v = new THREE.Vector3(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).project(engine.camera);
        if (v.z > 1) continue;
        n++;
        const x = (v.x + 1) / 2, y = (1 - v.y) / 2;
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      }
      return n ? { x0, y0, x1, y1 } : null;
    },
    // 屏幕上一点（0～1）→ 舞台里的路面位置（米）：给「点路面走过去」用
    screenToGround(nx, ny) {
      const rc = new THREE.Raycaster();
      rc.setFromCamera(new THREE.Vector2(nx * 2 - 1, 1 - ny * 2), engine.camera);
      rc.ray.applyMatrix4(new THREE.Matrix4().copy(stageFrame.matrixWorld).invert());
      const hit = rc.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Vector3());
      return hit ? { x: hit.x, z: hit.z } : null;
    },
    // 自己的车在舞台里的位置（米）和路面半宽
    carLocal: () => ({ x: offset, z: carZ, half: world.pose(distance).w }),
    // 自己的车在屏幕上的位置（0～1），给「点车回车」用；不在画面里时返回 null
    projectCar() {
      const v = new THREE.Vector3(offset, 0.9, carZ).applyMatrix4(stageFrame.matrixWorld).project(engine.camera);
      return v.z < 1 && v.x > -1 && v.x < 1 && v.y > -1 && v.y < 1 ? { x: (v.x + 1) / 2, y: (1 - v.y) / 2 } : null;
    },
    // 屏幕上的油门、刹车：-1 刹车，0 巡航，1 全油门（和原画面同样的倍数，这段路的推进快慢也跟着变）
    setThrottle(v) { throttle = Math.max(-1, Math.min(1, v || 0)); },
    getPaceFactor: () => (throttle < 0 ? 0.42 : throttle > 0 ? 1.22 : 1),
    // 手指横向位置（0～1）→ 车在路面上的横向位置
    steerToScreenX(nx) { offsetTarget = (Math.max(0, Math.min(1, nx)) - 0.5) * 2; },
    releaseSteer() { offsetTarget = null; },
    frame(dt, { speedKmh = 0, km = 0 } = {}) {
      if (!visible) return;
      if (coverSpot) {
        if (zoneId !== coverSpot.id) { pinned = coverSpot.id; enter(coverSpot.id); coverStart = zone.t0 + coverSpot.km * 1000; distance = coverStart; }
        else if (distance > coverStart + (coverSpot.len || 500)) distance = coverStart;
      } else if (pinned) { if (pinned !== zoneId) enter(pinned); }
      else if (needSync) { needSync = false; sync(km); }
      time += dt;
      pitchBias += (pitchTarget() - pitchBias) * (1 - Math.exp(-2.5 * dt));
      const pedal = throttle < 0 ? 0.42 : throttle > 0 ? 1.22 : 1;
      speed += (Math.max(0, speedKmh) / 3.6 * pedal - speed) * (1 - Math.exp(-(throttle < 0 ? 3.2 : 2.05) * dt));
      const here = world.pose(distance), safe = here.w - 0.51;
      // 转向：按住方向键就一直往那边打；手指拖动就把车开到手指对应的位置
      let input = Number(keys.has('ArrowRight') || keys.has('KeyD')) - Number(keys.has('ArrowLeft') || keys.has('KeyA'));
      if (offsetTarget !== null) input = clamp((offsetTarget * safe - offset) * 0.9, -1, 1);
      steer += (input - steer) * (1 - Math.exp(-7 * dt));
      const ds = world.nominalStep(distance, speed, dt);
      distance += ds;
      offset = clamp(offset + steer * dt * (1.27 + 0.044 * speed), -safe, safe);
      zone = world.locate(distance);   // 开过段与段的交界就自然进入下一段，不再回到段首
      // 停车、遭遇时车靠到右侧路边（舞台的站位就是按车停在右侧设计的）；车战时贴着远离敌人的那一边
      if (offsetTarget === null) {
        const park = stage.isActive() || speed < 0.5 ? safe * 0.82 : null;
        const home = chaseOut?.active && chaseOut.homeX != null ? Math.max(-safe, Math.min(safe, chaseOut.homeX)) : null;
        const goal = home ?? park;
        if (goal !== null) offset += (goal - offset) * (1 - Math.exp(-1.6 * dt));
      }
      carZ += ((stage.carZTarget?.() || 0) - carZ) * (1 - Math.exp(-0.9 * dt));
      // 上一帧把舞台上的东西抬到真实路面高度，先放回去，再让舞台按它自己的站位更新
      for (const o of stageFrame.children) if (o.userData.gyA) { o.position.y -= o.userData.gyA; o.userData.gyA = 0; }
      stage.update(dt, time, { carX: offset, speed, season });
      chaseOut = chase.update({ dt, t: time, carX: offset, speedMs: speed, carHalfL: 1.1 });
      placeStage();
      updateContacts(dt, { x: offset, z: carZ });
      envSweep -= dt;
      if (envSweep <= 0) { envSweep = 0.4; lightStage(); }
      if (car) {
        for (const w of carWheels) w.spin.rotation.x -= (speed / w.r) * dt;
        // GPT 的骑手过弯会压车；四个轮子的车只留一点点
        if (!carTwoWheel) car.rotation.z = -engine.rider.rotation.z * 0.85;
      }
      updateRidges();
      engine.draw({ distance, time, dt, speed, offset, steer, scenic: !!coverSpot?.scenic, full: false, entryLook });   // 封面可用 GPT 的风景镜头（不拍车）
    },
    // 游戏里的车换了（换车型、装改装件、精模加载好）就重新复制一份
    setVehicle(src, key, twoWheel) { useVehicle(src, key, twoWheel); },
    // 本机检查用：停在路线上任意一米处（整块建好再画）
    at(d) { pinned = '__at'; zoneId = '__at'; distance = d; zone = world.locate(d); entryLook = null; offset = 0; engine.draw({ distance, time, dt: 0, speed: 1, offset, steer, scenic: false, full: true, entryLook }); updateRidges(); engine.draw({ distance, time, dt: 0.016, speed: 1, offset, steer, scenic: false, full: false, entryLook }); },
    // 本机对照截图用：跳到某一段的某一公里
    seek(id, km) { pinned = id; enter(id); distance = zone.t0 + km * 1000; updateRidges(); engine.draw({ distance, time, dt: 0, speed: 1, offset, steer, scenic: false, full: true, entryLook }); },
    stageDebug: () => ({ heroState: stage.current?.()?.fight?.heroState || null, chase: chase.state(), enc: stage.isActive(), kids: stageFrame.children.length, pos: stageFrame.position.toArray().map((v) => +v.toFixed(1)) }),
    debug: () => ({ engine, distance, zoneId, chainK, here: world.locate(distance).id, offset, speed, pixel: [canvas.width, canvas.height], dpr: devicePixelRatio }),
  };
}
