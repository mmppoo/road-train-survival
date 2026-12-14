// 回合车战的上方演出：敌人在旁边车道追着你的车跑（车不停），每回合在画面里打一来一回。
//   劫匪：一辆焊满钢板的改装皮卡，车斗里站着拿撬棍的劫匪，车顶架着一挺枪。
//   变异兽：狼群贴着车跑 / 雪熊；机械：铲雪机甲、炮蛛；怪谈：寒雾怨灵飘在旁边。
// 由 roadScene3d.js 创建；怪物模型来自 creatureGlb.js（有精细模型用精细的，没有退回程序化）。
// 坐标：车头朝 -Z，物体放在相对车的位置（z 是相对车的前后距离）。

export function createCombatChase(THREE, { scene, ROAD_HALF }) {
  let C = null;                           // creatureGlb 模块
  let loading = null;
  const load = () => (loading ||= import('./creatureGlb.js?v=136').then((m) => { C = m; }).catch((e) => console.warn('车战怪物模型加载失败：', e)));

  let cfg = null;          // 当前车战 { key, faction, name, isBoss, intent, hpPct }
  let actors = [];         // { kind, g, api, offX, offZ, relZ, x, state, st, role, buggy }
  let side = -1;           // 敌人在车的哪一边（-1 左 / 1 右）
  let clock = 0;
  let events = [];         // 定时演出
  let shakeOut = 0, nudgeOut = 0;
  let dying = null;        // 被打爆后落到后面去的敌人
  let shieldT = 0, shieldPow = 0, enemyShieldT = 0;
  let pushX = 0;           // 被撞开的横向位移
  let closeAt = 0;         // 车战已结束、等最后的演出播完再收场

  // —— 弹道（一池细长发光条） ——
  const TR_N = 24;
  const trGeo = new THREE.BoxGeometry(0.11, 0.11, 1);
  const tracers = [];
  for (let i = 0; i < TR_N; i++) {
    const m = new THREE.Mesh(trGeo, new THREE.MeshBasicMaterial({ color: '#ffd27a', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    m.visible = false; m.frustumCulled = false; scene.add(m);
    tracers.push({ m, a: new THREE.Vector3(), b: new THREE.Vector3(), t: 0, dur: 0.1, live: false });
  }
  let trNext = 0;
  // 枪口火光：一团亮光贴在枪口上闪一下
  const MZ_N = 8;
  const muzzles = [];
  for (let i = 0; i < MZ_N; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: null, color: '#ffd27a', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    sp.visible = false; scene.add(sp); muzzles.push({ sp, t: 0 });
  }
  let mzNext = 0;
  function muzzle(p, color, size = 0.7) {
    const m = muzzles[mzNext]; mzNext = (mzNext + 1) % MZ_N;
    if (!m.sp.material.map) { m.sp.material.map = dot; m.sp.material.needsUpdate = true; }
    m.sp.position.copy(p); m.sp.scale.setScalar(size); m.sp.material.color.set(color); m.t = 0.07; m.sp.visible = true;
  }
  function tracer(a, b, color, dur = 0.16) {
    muzzle(a, color, 0.75);
    const tr = tracers[trNext]; trNext = (trNext + 1) % TR_N;
    tr.a.copy(a); tr.b.copy(b); tr.t = 0; tr.dur = dur; tr.live = true;
    tr.m.material.color.set(color); tr.m.visible = true;
  }

  // —— 火星、碎冰、烟火（加色粒子池） ——
  const FX_N = 320;
  const fxPos = new Float32Array(FX_N * 3), fxCol = new Float32Array(FX_N * 3);
  const fxVel = new Float32Array(FX_N * 3), fxLife = new Float32Array(FX_N), fxMax = new Float32Array(FX_N);
  const fxGeo = new THREE.BufferGeometry();
  fxGeo.setAttribute('position', new THREE.BufferAttribute(fxPos, 3));
  fxGeo.setAttribute('color', new THREE.BufferAttribute(fxCol, 3));
  const dot = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 32;
    const g = c.getContext('2d'); const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c);
  })();
  const fxPts = new THREE.Points(fxGeo, new THREE.PointsMaterial({ size: 0.22, map: dot, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  fxPts.frustumCulled = false;
  for (let i = 0; i < FX_N; i++) fxPos[i * 3 + 1] = -99;
  scene.add(fxPts);
  let fxNext = 0;
  const tmpC = new THREE.Color();
  function burst(p, color, n = 24, spd = 5, up = 2.5, life = 0.5) {
    tmpC.set(color);
    for (let k = 0; k < n; k++) {
      const i = fxNext; fxNext = (fxNext + 1) % FX_N;
      fxPos[i * 3] = p.x; fxPos[i * 3 + 1] = p.y; fxPos[i * 3 + 2] = p.z;
      const a = Math.random() * Math.PI * 2, s = spd * (0.3 + Math.random() * 0.7);
      fxVel[i * 3] = Math.cos(a) * s; fxVel[i * 3 + 1] = up * (0.4 + Math.random()); fxVel[i * 3 + 2] = Math.sin(a) * s;
      const l = life * (0.6 + Math.random() * 0.6); fxLife[i] = l; fxMax[i] = l;
      const j = 0.75 + Math.random() * 0.25;
      fxCol[i * 3] = tmpC.r * j; fxCol[i * 3 + 1] = tmpC.g * j; fxCol[i * 3 + 2] = tmpC.b * j;
    }
  }

  // —— 灯：开火 / 命中闪光，重击蓄力的红光 ——
  const flash = new THREE.PointLight('#ffb35a', 0, 14, 2); scene.add(flash);
  const warn = new THREE.PointLight('#ff2a1a', 0, 9, 2); scene.add(warn);
  let flashI = 0;
  function flashAt(p, color, power = 40) { flash.position.copy(p); flash.color.set(color); flashI = Math.max(flashI, power); }

  // —— 护盾：车身外一层菲涅耳光壳 ——
  const shieldMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uCol: { value: new THREE.Color('#7fd3ff') }, uA: { value: 0 }, uT: { value: 0 } },
    vertexShader: 'varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); vP = position; gl_Position = projectionMatrix*mv; }',
    fragmentShader: 'uniform vec3 uCol; uniform float uA; uniform float uT; varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ float f = pow(1.0-abs(dot(vN,vV)),2.2); float hex = 0.5+0.5*sin(vP.y*22.0+uT*6.0)*sin(vP.x*19.0-uT*3.0); gl_FragColor = vec4(uCol*(f*1.6+hex*0.12), (f*0.9+0.06)*uA); }',
  });
  const shield = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), shieldMat);
  shield.visible = false; shield.frustumCulled = false; scene.add(shield);
  const eShieldMat = shieldMat.clone(); eShieldMat.uniforms = THREE.UniformsUtils.clone(shieldMat.uniforms); eShieldMat.uniforms.uCol.value.set('#5fb0ff');
  const eShield = new THREE.Mesh(shield.geometry, eShieldMat);
  eShield.visible = false; eShield.frustumCulled = false; scene.add(eShield);

  // —— 劫匪改装皮卡（代码建模，精模加载失败时才用） ——
  function buildBuggyBoxy(boss) {
    const g = new THREE.Group();
    const std = (o) => new THREE.MeshStandardMaterial(o);
    const rust = std({ color: '#5a3b2b', roughness: 0.78, metalness: 0.45 });
    const plate = std({ color: '#6e6a63', roughness: 0.55, metalness: 0.7 });
    const dark = std({ color: '#1b1c1f', roughness: 0.6, metalness: 0.5 });
    const rubber = std({ color: '#151515', roughness: 0.95 });
    const glass = std({ color: '#0b0e12', roughness: 0.15, metalness: 0.8 });
    const paint = std({ color: '#9a2a1f', roughness: 0.7, metalness: 0.3 });
    const snow = std({ color: '#e7eef5', roughness: 0.95 });
    const lamp = std({ color: '#ffeec0', emissive: '#ffd98a', emissiveIntensity: 3.2 });
    const mesh = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
    const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
    // 底盘与车身
    mesh(box(1.86, 0.42, 4.3), rust, 0, 0.72, 0);
    mesh(box(1.92, 0.1, 4.36), dark, 0, 0.5, 0);
    // 发动机盖（前，-Z）与驾驶室
    mesh(box(1.78, 0.36, 1.25), paint, 0, 1.08, -1.45, -0.06);
    mesh(box(1.74, 0.78, 1.3), rust, 0, 1.33, -0.25);
    mesh(box(1.6, 0.42, 0.06), glass, 0, 1.45, -0.92, -0.32);
    // 挡风玻璃上焊的钢条
    for (let i = -3; i <= 3; i++) mesh(box(0.05, 0.5, 0.05), dark, i * 0.22, 1.45, -0.96, -0.32);
    mesh(box(0.05, 0.4, 1.0), glass, -0.88, 1.45, -0.25);
    mesh(box(0.05, 0.4, 1.0), glass, 0.88, 1.45, -0.25);
    // 侧面钢板（铆钉用小方块）
    for (const sx of [-1, 1]) {
      mesh(box(0.06, 0.52, 2.0), plate, sx * 0.97, 0.98, 1.1, 0, 0, sx * 0.05);
      for (let i = 0; i < 5; i++) mesh(box(0.04, 0.05, 0.05), dark, sx * 1.01, 1.18, 0.3 + i * 0.4);
    }
    // 车斗栏板
    mesh(box(1.8, 0.4, 0.08), rust, 0, 1.1, 2.12);
    // 防滚架
    for (const sx of [-0.8, 0.8]) {
      mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.3, 8), dark, sx, 1.55, 0.6);
      mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.3, 8), dark, sx, 1.55, 1.9);
      mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.3, 8), dark, sx, 2.2, 1.25, Math.PI / 2);
    }
    mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 8), dark, 0, 2.2, 0.6, 0, 0, Math.PI / 2);
    // 前铲：一块斜钢板 + 一排尖齿
    mesh(box(2.1, 0.62, 0.12), plate, 0, 0.72, -2.32, 0.45);
    for (let i = -4; i <= 4; i++) mesh(new THREE.ConeGeometry(0.07, 0.34, 6), plate, i * 0.23, 0.42, -2.52, -Math.PI / 2 - 0.5);
    // 车灯
    mesh(box(0.3, 0.14, 0.06), lamp, -0.6, 1.0, -2.12);
    mesh(box(0.3, 0.14, 0.06), lamp, 0.6, 1.0, -2.12);
    // 车尾：尾灯、挂着的备胎、两根排气管（镜头多半从后面看它）
    const tail = std({ color: '#3a0505', emissive: '#ff2a12', emissiveIntensity: 2.6 });
    mesh(box(0.34, 0.16, 0.05), tail, -0.72, 0.98, 2.18);
    mesh(box(0.34, 0.16, 0.05), tail, 0.72, 0.98, 2.18);
    mesh(new THREE.TorusGeometry(0.34, 0.13, 8, 16), rubber, 0, 1.12, 2.26);
    for (const sx of [-0.55, 0.55]) mesh(new THREE.CylinderGeometry(0.07, 0.08, 1.5, 8), dark, sx, 1.6, 0.5);
    // 车顶的枪（转向玩家那一侧）
    const gun = new THREE.Group(); gun.position.set(0, 2.28, 0.6); g.add(gun);
    const gb = new THREE.Mesh(box(0.26, 0.22, 0.5), dark); gb.castShadow = true; gun.add(gb);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.95, 8), dark); barrel.rotation.z = Math.PI / 2; barrel.position.x = 0.55; gun.add(barrel);
    // 车斗里烧着一只油桶取暖：一团火光把劫匪和车斗照亮
    const oilDrum = mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.62, 12), rust, 0.55, 1.22, 1.7);
    const fire = new THREE.PointLight('#ff8a3a', 9, 9, 2); fire.position.set(0.55, 1.9, 1.7); g.add(fire);
    // 车顶的雪、破旗
    mesh(box(1.5, 0.06, 1.0), snow, 0, 1.74, -0.25);
    mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.6, 6), dark, -0.85, 2.3, 2.0);
    const flag = mesh(new THREE.PlaneGeometry(0.7, 0.42, 6, 2), std({ color: '#7a1b14', roughness: 0.9, side: THREE.DoubleSide }), -0.85, 2.85, 2.38, 0, Math.PI / 2, 0);
    // 轮子：粗胎 + 轮毂尖刺
    const wheels = [];
    for (const [x, z] of [[-0.98, -1.45], [0.98, -1.45], [-0.98, 1.4], [0.98, 1.4]]) {
      const w = new THREE.Group(); w.position.set(x, 0.5, z); g.add(w);
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.42, 18), rubber); tire.rotation.z = Math.PI / 2; tire.castShadow = true; w.add(tire);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.44, 8), plate); hub.rotation.z = Math.PI / 2; w.add(hub);
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.32, 6), plate); spike.rotation.z = Math.sign(x) * -Math.PI / 2; spike.position.x = Math.sign(x) * 0.36; w.add(spike);
      wheels.push(w);
    }
    if (boss) g.scale.setScalar(1.22);
    const mats = [rust, plate, dark, rubber, glass, paint, snow, lamp, tail, flag.material];
    return { g, wheels, gun, flag, fire, barrelTop: oilDrum, mats, deck: 1.02 * (boss ? 1.22 : 1) };
  }

  // —— 劫匪改装车：用五菱精模做底子，焊上侧装甲、车头铲、车顶机枪塔（都是 Blender 建的改装件精模），整车做旧 ——
  // 和玩家自己的车同一套模型、同一种材质，放在原画面里不再是一堆方块拼起来的样子。
  let vanSrc = null, vanLoading = null, weatherFn = null;
  function loadRaiderVan() {
    if (vanLoading) return vanLoading;
    const base = new URL('../../assets/models/', import.meta.url).href;
    vanLoading = Promise.all([import('../../vendor/three/addons/loaders/GLTFLoader.js'), import('./weathering.js?v=136')]).then(([{ GLTFLoader }, W]) => {
      weatherFn = W.weatherMaterial;
      const L = new GLTFLoader();
      const get = (u) => new Promise((res, rej) => L.load(base + u, (g) => res(g.scene), undefined, rej));
      return Promise.all([get('wuling/model.glb'), get('mods/mod_armor/model.glb'), get('mods/mod_plow/model.glb'), get('mods/mod_turret/model.glb')]);
    }).then(([van, armor, plow, turret]) => { vanSrc = { van, armor, plow, turret }; }).catch((e) => { console.warn('劫匪车精模加载失败，退回简模：', e); });
    return vanLoading;
  }
  function snowTop(m) {
    const prev = m.onBeforeCompile;
    m.onBeforeCompile = (sh, r) => {
      prev?.call(m, sh, r);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSnN;varying vec3 vSnP;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSnN = normalize(mat3(modelMatrix) * objectNormal); vSnP = position;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSnN;varying vec3 vSnP;')
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        { float up = smoothstep(0.62, 0.9, vSnN.y);
          float brk = fract(sin(dot(floor(vSnP.xz * 9.0), vec2(12.9898, 78.233))) * 43758.5453);
          float sn = up * smoothstep(0.25, 0.6, brk * 0.6 + 0.5);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.9, 0.95), sn * 0.9);
          roughnessFactor = mix(roughnessFactor, 0.95, sn); }`);
    };
    m.customProgramCacheKey = () => 'raiderVanSnow';
  }
  function buildBuggy(boss) {
    if (!vanSrc) return buildBuggyBoxy(boss);
    const g = new THREE.Group();
    const mats = [];
    // 做旧：车漆压暗成锈褐、哑光；玻璃不动
    const grime = (root, tint) => root.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = true; o.receiveShadow = true;
      const src = Array.isArray(o.material) ? o.material : [o.material];
      const out = src.map((m) => {
        const c = m.clone();
        const glass = (m.name || '').toLowerCase().includes('glass') || m.transparent || (m.metalness > 0.6 && m.roughness < 0.2);
        if (!glass && c.color) {
          c.color.multiply(tint); c.roughness = Math.min(1, (c.roughness ?? 0.6) + 0.22);
          // 和路肩废车同一套做旧：脏污、褪色、锈斑；朝上的面积一层雪
          weatherFn?.(c, { grime: 0.62, rust: 0.55, scale: 2.6, seed: 4.2 });
          snowTop(c);
        }
        mats.push(c);
        return c;
      });
      o.material = Array.isArray(o.material) ? out : out[0];
    });
    const van = vanSrc.van.clone(true);
    grime(van, new THREE.Color(0.47, 0.38, 0.31));
    van.rotation.y = Math.PI;                 // 精模车头朝 +Z，转过来朝前（-Z）
    g.add(van);
    const W = 2.02 * 0.86, H = 1.98, Lc = 4.4;
    const wheels = [];
    van.traverse((o) => { if (/^wheel_/.test(o.name)) wheels.push(o); });
    // 车头铲：按车宽放大，高度压低
    const plow = vanSrc.plow.clone(true);
    grime(plow, new THREE.Color(0.75, 0.7, 0.66));
    const kp = (W * 1.08) / 1.1;
    plow.position.set(0, 0.06, -Lc / 2 + 0.02);
    plow.rotation.y = Math.PI / 2;
    plow.scale.set(kp, Math.min(kp, (H * 0.3) / 0.53), kp);
    g.add(plow);
    // 车顶机枪塔：转台朝玩家那一侧（模型 +x 是枪口）
    const gun = new THREE.Group();
    gun.position.set(0, H - 0.04, -0.35);
    const tur = vanSrc.turret.clone(true);
    grime(tur, new THREE.Color(0.8, 0.78, 0.74));
    tur.scale.setScalar(1.05);
    tur.position.x = -0.25;
    gun.add(tur);
    g.add(gun);
    // 车尾一面破旗
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.5, 6), new THREE.MeshStandardMaterial({ color: '#2a2b2e', roughness: 0.6, metalness: 0.5 }));
    pole.position.set(-W / 2 + 0.12, H + 0.7, Lc / 2 - 0.35); pole.castShadow = true; g.add(pole); mats.push(pole.material);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.42, 6, 2), new THREE.MeshStandardMaterial({ color: '#6e1a13', roughness: 0.92, side: THREE.DoubleSide }));
    flag.position.set(-W / 2 + 0.12, H + 1.22, Lc / 2 - 0.35 + 0.36); flag.rotation.y = Math.PI / 2; g.add(flag); mats.push(flag.material);
    const fire = { intensity: 0 };                       // 没有烧油桶：不再往画面里塞一盏过曝的火光
    const barrelTop = new THREE.Object3D(); barrelTop.position.set(0, H, Lc / 2 - 0.4); g.add(barrelTop);
    if (boss) g.scale.setScalar(1.22);
    return { g, wheels, gun, flag, fire, barrelTop, mats, deck: (H - 0.03) * (boss ? 1.22 : 1), van: true };
  }

  // —— 按敌人名字挑模型 ——
  function kindsFor(c) {
    const n = c.name || '';
    if (c.faction === 'human') return ['raider'];
    if (/熊/.test(n)) return ['bear'];
    if (/狼/.test(n)) return c.isBoss ? ['wolf', 'wolf', 'wolf'] : ['wolf', 'wolf'];
    if (/蛛/.test(n)) return ['spider'];
    if (/蠕虫|钻地/.test(n)) return ['worm'];
    if (/机甲|铲雪|机械|无人机/.test(n)) return ['snowbot'];
    if (/尸/.test(n)) return ['zombie', 'zombie'];
    if (/怨|灵|雾|鬼|影/.test(n)) return ['wraith'];
    return ({ mutant: c.isBoss ? ['bear'] : ['wolf', 'wolf'], mech: c.isBoss ? ['snowbot'] : ['spider'], eldritch: ['wraith'] })[c.faction] || ['raider'];
  }

  function clearActors() {
    for (const a of actors) { scene.remove(a.g); a.buggy?.mats.forEach((m) => m.dispose()); }
    actors = [];
  }
  let buildSeq = 0;
  function build(c) {
    const seq = ++buildSeq;
    const kinds = kindsFor(c);
    load().then(() => Promise.all([C?.preloadCreatures?.(kinds), c.faction === 'human' ? loadRaiderVan() : null])).then(() => {
      if (seq !== buildSeq || !cfg || !C) return;
      clearActors();
      kinds.forEach((kind, i) => {
        const g = new THREE.Group(); scene.add(g);
        const api = C.buildCreature(THREE, kind);
        const a = { kind, g, api, offX: 0, offZ: 0, relZ: 16 + i * 3, x: 0, state: 'walk', st: 0, role: i === 0 ? 'main' : 'escort', buggy: null, baseY: 0 };
        if (c.faction === 'human' && kind === 'raider') {
          a.buggy = buildBuggy(c.isBoss);
          g.add(a.buggy.g);
          // 精模面包车：劫匪从车顶天窗探出半身，站在机枪塔后面；简模皮卡：站在车斗里
          if (a.buggy.van) api.group.position.set(0, a.buggy.deck - 0.95 * (c.isBoss ? 1.22 : 1), 0.55 * (c.isBoss ? 1.22 : 1));
          else api.group.position.set(0.15, a.buggy.deck, 1.25 * (c.isBoss ? 1.22 : 1));
          api.group.rotation.y = -Math.PI / 2 * side;     // 劫匪侧身朝着你的车
          a.state = 'idle';
        } else {
          api.group.rotation.y = Math.PI;                  // 怪物约定面朝 +Z，转过来朝车头方向（-Z）跑
          if (kind === 'wraith') a.baseY = 0.35;
        }
        const sc = c.isBoss && i === 0 ? 1.3 : (i > 0 ? 0.92 : 1);
        api.group.scale.multiplyScalar(sc);
        g.add(api.group);
        if (i > 0) { a.offX = side * (i % 2 ? 1.5 : -0.2); a.offZ = 2.8 + i * 1.6; }
        actors.push(a);
      });
    });
  }

  const main = () => actors[0] || null;
  const P = (x, y, z) => new THREE.Vector3(x, y, z);
  function enemyCenter(a = main()) {
    if (!a) return P(carXNow + side * 3.3, 1.2, -4);
    return P(a.g.position.x, (a.buggy ? 1.6 : (a.api.height || 1.5) * 0.55) + a.baseY, a.g.position.z);
  }
  function setState(a, s) { if (a && a.state !== s) { a.state = s; a.st = 0; } }

  let carXNow = 0, carHalfL = 1.2;
  const carPoint = (y = 1.2, z = -0.3) => P(carXNow + side * 0.35, y, z);
  const at = (delay, fn) => events.push({ t: clock + delay, fn });

  /** 车战开始 / 结束；同一场车战重复传入只更新意图和血量 */
  function set(c) {
    if (!c) {
      // 最后一回合的演出（翻车、甩开）还在排队：等它演完再收场
      if (cfg && events.length) { if (!closeAt) closeAt = clock + 1.4; return; }
      if (cfg && actors.length && !dying) { dying = { actors, t: 0, mode: 'fall' }; actors = []; }
      cfg = null; events = []; warn.intensity = 0; closeAt = 0;
      return;
    }
    closeAt = 0;
    if (!cfg || cfg.key !== c.key) {
      if (dying) { for (const a of dying.actors) scene.remove(a.g); dying = null; }
      side = carXNow > 0.4 ? -1 : 1;
      cfg = { ...c };
      events = []; pushX = 0;
      build(cfg);
    } else Object.assign(cfg, c);
  }

  /** 一回合：先是你的动作，再是敌人的还击 */
  function beat(b) {
    if (!cfg) return;
    const a = main();
    const E = () => enemyCenter();
    const hitAll = (col, n) => {
      const p = E(); burst(p, col, n, 4.5, 2.2, 0.55); flashAt(p, col, 50);
      for (const x of actors) setState(x, 'hit');
    };
    switch (b.action) {
      case 'fire':
        for (let k = 0; k < 4; k++) at(k * 0.09, () => { const e = E(); e.x += (Math.random() - 0.5) * 0.5; e.y += (Math.random() - 0.5) * 0.4; tracer(carPoint(), e, '#ffcf6e'); flashAt(carPoint(), '#ffb35a', 26); });
        at(0.2, () => hitAll('#ffb060', 26));
        break;
      case 'ult':
        at(0, () => { flashAt(carPoint(2), '#8fdcff', 90); shakeOut = Math.max(shakeOut, 0.5); });
        for (let k = 0; k < 10; k++) at(0.05 + k * 0.045, () => { const e = E(); e.x += (Math.random() - 0.5) * 0.9; e.y += (Math.random() - 0.5) * 0.9; tracer(carPoint(1.4 + Math.random() * 0.5), e, '#9be7ff', 0.09); });
        at(0.3, () => { hitAll('#a8ecff', 60); burst(E(), '#ffffff', 30, 7, 3, 0.4); });
        break;
      case 'ram':
        at(0, () => { nudgeOut = side; });
        at(0.24, () => { const p = carPoint(0.9, -0.2); p.x += side * 1.4; burst(p, '#ffa040', 40, 6, 2.5, 0.45); flashAt(p, '#ffb060', 60); pushX = side * 1.6; for (const x of actors) setState(x, 'hit'); shakeOut = Math.max(shakeOut, 0.8); });
        break;
      case 'swipe':
        // 没有车载武器：打方向贴过去，用车身蹭撞，火花小一些、把对方挤开一点
        at(0, () => { nudgeOut = side * 0.7; });
        at(0.22, () => { const p = carPoint(0.7, -0.1); p.x += side * 1.2; burst(p, '#ffb050', 22, 4, 1.8, 0.4); flashAt(p, '#ffb060', 30); pushX = side * 0.9; for (const x of actors) setState(x, 'hit'); shakeOut = Math.max(shakeOut, 0.45); });
        break;
      case 'item': {
        // 抛一个燃烧瓶 / 冰霜雷：画一道弧线砸过去
        const from = carPoint(1.5);
        for (let k = 1; k <= 8; k++) at(k * 0.05, () => { const e = E(); const u = k / 8; const p = from.clone().lerp(e, u); p.y += Math.sin(u * Math.PI) * 1.6; burst(p, '#ffcf6e', 2, 0.3, 0.2, 0.25); });
        at(0.45, () => { const e = E(); burst(e, '#ff7a2a', 70, 6, 3.5, 0.7); burst(e, '#ffe2a0', 30, 3, 4, 0.5); flashAt(e, '#ff8a3a', 90); for (const x of actors) setState(x, 'hit'); shakeOut = Math.max(shakeOut, 0.4); });
        break;
      }
      case 'brace':
        shieldT = 1.6; shieldPow = 1;
        break;
      case 'flee':
        for (let k = 0; k < 6; k++) at(k * 0.12, () => burst(P(carXNow, 0.6, carHalfL + 0.6), '#8a8f96', 10, 1.2, 0.8, 0.9));
        break;
      default: break;
    }

    if (b.ended) {
      if (b.won) {
        at(0.45, () => {
          const e = E();
          burst(e, '#ff8a3a', 90, 7, 4, 0.9); burst(e, '#ffe6b0', 40, 4, 5, 0.6); flashAt(e, '#ff9a4a', 120); shakeOut = Math.max(shakeOut, 0.7);
          for (const x of actors) setState(x, 'die');
          dying = { actors, t: 0, mode: 'die' }; actors = []; cfg = null; warn.intensity = 0;
        });
      } else if (b.fled) {
        at(0.6, () => { dying = { actors, t: 0, mode: 'fall' }; actors = []; cfg = null; warn.intensity = 0; });
      }
      return;
    }
    if (b.stunned) { at(0.6, () => { for (const x of actors) setState(x, 'hit'); burst(E(), '#ffffff', 14, 2, 2, 0.4); }); return; }

    // 敌人还击
    const intent = b.intent || 'attack';
    at(0.7, () => {
      const m = main(); if (!m) return;
      const heavy = intent === 'heavy';
      if (m.buggy) {
        const n = heavy ? 10 : 5;
        for (let k = 0; k < n; k++) at(k * 0.06, () => { const gp = m.buggy.gun.getWorldPosition(new THREE.Vector3()); const tgt = carPoint(1 + Math.random() * 0.6, (Math.random() - 0.5) * carHalfL); tracer(gp, tgt, '#ff6a4a'); flashAt(gp, '#ff8a4a', 30); });
        at(n * 0.06, () => { burst(carPoint(1, 0), shieldT > 0 ? '#9be7ff' : '#ffb060', heavy ? 40 : 18, 4, 2, 0.45); shakeOut = Math.max(shakeOut, heavy ? 0.9 : 0.45); });
        setState(m, heavy ? 'strike' : 'idle');
        if (heavy) { pushX = -side * 1.4; at(0.3, () => { pushX = 0; }); }
      } else {
        for (const x of actors) setState(x, 'strike');
        pushX = -side * (heavy ? 2.1 : 1.3);             // 扑向你的车
        const col = cfg.faction === 'eldritch' || intent === 'frost' ? '#9fd6ff' : cfg.faction === 'mech' ? '#ff5a3a' : '#ffffff';
        if (cfg.faction === 'mech') for (let k = 0; k < 6; k++) at(k * 0.05, () => tracer(enemyCenter(), carPoint(1 + Math.random() * 0.5), '#ff4a2a'));
        if (cfg.faction === 'eldritch') for (let k = 0; k < 8; k++) at(k * 0.04, () => { const e = enemyCenter(); const c2 = carPoint(1.2); burst(e.lerp(c2, k / 8), '#a8dcff', 6, 0.6, 0.3, 0.5); });
        at(0.22, () => { burst(carPoint(1, 0), shieldT > 0 ? '#9be7ff' : col, heavy ? 46 : 22, 4.5, 2.2, 0.5); shakeOut = Math.max(shakeOut, heavy ? 1 : 0.5); if (shieldT > 0) shieldPow = 2.2; });
        at(0.55, () => { pushX = 0; for (const x of actors) setState(x, 'walk'); });
      }
      if (intent === 'shield') enemyShieldT = 1.8;
    });
  }

  function update(ctx) {
    const dt = Math.min(0.05, ctx.dt || 0.016);
    clock += dt;
    carXNow = ctx.carX || 0; carHalfL = ctx.carHalfL || 1.2;
    shakeOut = Math.max(0, shakeOut - dt * 2.5);
    const out = { shake: shakeOut, nudge: nudgeOut, active: !!cfg };
    nudgeOut = 0;
    if (closeAt && clock > closeAt) { closeAt = 0; events = []; set(null); }
    // 定时演出
    if (events.length) {
      const due = events.filter((e) => e.t <= clock);
      if (due.length) { events = events.filter((e) => e.t > clock); for (const e of due) e.fn(); }
    }
    const laneX = Math.max(-ROAD_HALF + 1.0, Math.min(ROAD_HALF - 1.0, carXNow + side * 3.1));
    const speed = Math.max(4, ctx.speedMs || 8);
    const heavyWait = cfg && cfg.intent === 'heavy';
    // 活着的敌人
    const k = Math.max(0, Math.min(1, dt * 1.6));
    actors.forEach((a, i) => {
      a.st += dt;
      if (a.state === 'hit' && a.st > 0.35) setState(a, a.buggy ? 'idle' : 'walk');
      if (a.state === 'strike' && a.st > 0.6) setState(a, a.buggy ? 'idle' : 'walk');
      if (!a.buggy && heavyWait && (a.state === 'walk' || a.state === 'windup') && i === 0) { if (a.state !== 'windup') setState(a, 'windup'); }
      else if (!heavyWait && a.state === 'windup') setState(a, 'walk');
      const wob = Math.sin(clock * 1.3 + i * 2.1);
      const tz = (cfg && cfg.isBoss ? -8.4 : -6.6) + a.offZ + wob * 0.7;   // 首领个头大，放远一点免得顶出画面   // 在车前方斜对角，镜头里车和敌人都看得全
      a.relZ += (tz - a.relZ) * Math.min(1, dt * 0.9);
      const tx = laneX + a.offX + (i === 0 ? pushX : pushX * 0.4) + Math.sin(clock * 0.9 + i) * 0.25;
      a.x += (tx - a.x) * (a.x === 0 ? 1 : Math.min(1, dt * (pushX ? 6 : 2.2)));
      a.g.position.set(a.x, a.baseY + (a.kind === 'wraith' ? Math.sin(clock * 2 + i) * 0.15 : 0), a.relZ);
      if (a.buggy) {
        const B = a.buggy;
        a.g.rotation.set(Math.sin(clock * 9) * 0.008, 0, Math.sin(clock * 1.7) * 0.02 + pushX * -0.03);   // 皮卡模型本身车头就朝 -Z
        for (const w of B.wheels) w.rotation.x -= (B.van ? -1 : 1) * speed * dt / (B.van ? 0.355 : 0.5);
        B.gun.rotation.y = side > 0 ? Math.PI : 0;     // 枪口朝玩家
        const pos = B.flag.geometry.attributes.position;
        for (let v = 0; v < pos.count; v++) { const x0 = pos.getX(v); pos.setZ(v, Math.sin(clock * 9 + x0 * 6) * 0.08 * (x0 + 0.35)); }
        pos.needsUpdate = true;
        a.api.update(dt, clock, a.state === 'walk' ? 'idle' : a.state, a.st);
        if (!B.van) B.fire.intensity = 7 + Math.sin(clock * 23) * 1.5 + Math.sin(clock * 37) * 1.2;
        if (!B.van && Math.random() < dt * 18) { const bp = B.barrelTop.getWorldPosition(new THREE.Vector3()); bp.y += 0.35; burst(bp, Math.random() < 0.6 ? '#ff7a1a' : '#ffc060', 1, 0.3, 1.6, 0.45); }
        if (cfg && cfg.hpPct < 35 && Math.random() < dt * 14) burst(P(a.x, 1.35, a.relZ - 1.4), '#ff7a2a', 2, 0.5, 2.2, 0.6);
      } else {
        // 跑动：动作速度跟着车速走，不然看着像在冰上滑
        const sp = a.state === 'walk' ? 1.9 : 1;
        a.api.update(dt * sp, clock * sp, a.state, a.st);
        a.g.rotation.y = pushX && a.state === 'strike' ? side * 0.5 : 0;
      }
    });
    // 蓄力重击：敌人身下一圈红光在跳
    if (heavyWait && main()) {
      const m = main();
      warn.position.set(m.g.position.x, 0.6, m.g.position.z);
      warn.intensity = 14 + Math.sin(clock * 10) * 9;
    } else warn.intensity *= Math.max(0, 1 - dt * 6);
    // 被打爆 / 甩开的敌人落到后面
    if (dying) {
      dying.t += dt;
      for (const a of dying.actors) {
        a.st += dt;
        a.relZ += (dying.mode === 'die' ? speed * 0.8 : speed * 0.35) * dt * Math.min(1, dying.t);
        a.g.position.z = a.relZ;
        if (a.buggy) {
          if (dying.mode === 'die') { a.g.rotation.z = Math.min(1.3, dying.t * 1.1) * side; a.g.position.y = Math.max(-0.4, -0.2 * dying.t); if (Math.random() < dt * 20) burst(P(a.g.position.x, 1.2, a.relZ), Math.random() < 0.5 ? '#ff7a2a' : '#5a5a5a', 3, 0.8, 2, 0.8); }
          for (const w of a.buggy.wheels) w.rotation.x -= speed * 0.3 * dt;
          a.api.update(dt, clock, dying.mode === 'die' ? 'die' : 'idle', a.st);
        } else a.api.update(dt, clock, dying.mode === 'die' ? 'die' : 'walk', a.st);
      }
      if (dying.t > 4 || dying.actors.every((a) => a.relZ > 40)) { for (const a of dying.actors) { scene.remove(a.g); a.buggy?.mats.forEach((m) => m.dispose()); } dying = null; }
    }
    for (const m of muzzles) { if (!m.sp.visible) continue; m.t -= dt; if (m.t <= 0) { m.sp.visible = false; continue; } m.sp.material.opacity = Math.min(1, m.t / 0.04); }
    // 弹道
    for (const tr of tracers) {
      if (!tr.live) continue;
      tr.t += dt;
      const u = tr.t / tr.dur;
      if (u >= 1) { tr.live = false; tr.m.visible = false; continue; }
      const head = tr.a.clone().lerp(tr.b, Math.min(1, u * 1.15));
      const tail = tr.a.clone().lerp(tr.b, Math.max(0, u * 1.15 - 0.35));
      tr.m.position.copy(head).add(tail).multiplyScalar(0.5);
      tr.m.lookAt(head);
      tr.m.scale.set(1, 1, Math.max(0.05, head.distanceTo(tail)));
      tr.m.material.opacity = 1 - u * 0.4;
    }
    // 粒子
    for (let i = 0; i < FX_N; i++) {
      if (fxLife[i] <= 0) continue;
      fxLife[i] -= dt;
      if (fxLife[i] <= 0) { fxPos[i * 3 + 1] = -99; continue; }
      fxVel[i * 3 + 1] -= 7 * dt;
      fxPos[i * 3] += fxVel[i * 3] * dt; fxPos[i * 3 + 1] = Math.max(0.02, fxPos[i * 3 + 1] + fxVel[i * 3 + 1] * dt); fxPos[i * 3 + 2] += (fxVel[i * 3 + 2] + speed * 0.5) * dt;
      const f = fxLife[i] / fxMax[i];
      fxCol[i * 3] *= 0.985 + f * 0.015; fxCol[i * 3 + 1] *= 0.97 + f * 0.03; fxCol[i * 3 + 2] *= 0.96 + f * 0.04;
    }
    fxGeo.attributes.position.needsUpdate = true; fxGeo.attributes.color.needsUpdate = true;
    // 闪光
    flashI *= Math.max(0, 1 - dt * 14); flash.intensity = flashI;
    // 护盾
    if (shieldT > 0) shieldT -= dt;
    shieldPow = Math.max(shieldT > 0 ? 1 : 0, shieldPow - dt * 3);
    shield.visible = shieldPow > 0.02;
    if (shield.visible) {
      shield.position.set(carXNow, 0.85, 0); shield.scale.set(1.5, 1.25, carHalfL + 0.6);
      shieldMat.uniforms.uA.value = Math.min(1, shieldPow) * (shieldT > 0 ? 1 : shieldPow); shieldMat.uniforms.uT.value = clock;
    }
    if (enemyShieldT > 0) enemyShieldT -= dt;
    eShield.visible = enemyShieldT > 0 && !!main();
    if (eShield.visible) { const e = enemyCenter(); const m = main(); eShield.position.set(e.x, e.y, e.z); const r = m.buggy ? 2.6 : (m.api.height || 1.6) * 0.9; eShield.scale.set(r * (m.buggy ? 0.6 : 1), r * 0.7, r); eShieldMat.uniforms.uA.value = Math.min(1, enemyShieldT); eShieldMat.uniforms.uT.value = clock; }
    out.shake = shakeOut;
    out.active = !!cfg || !!dying;
    // 没在车战时把这两盏灯整个关掉（亮度为 0 的灯每个像素照样要算，手机吃不消）
    flash.visible = warn.visible = out.active || flashI > 0.05;
    // 车战时车贴着远离敌人的那侧路肩走（撞过去之后会被拉回来）
    out.homeX = cfg ? -side * (ROAD_HALF - 1.2) : null;
    return out;
  }

  return {
    set, beat, update,
    mainGroup: () => main()?.g || null,
    active: () => !!cfg || !!dying,
    anchor: () => (main() ? enemyCenter().add(new THREE.Vector3(0, 1.1, 0)) : null),   // 敌人头顶（飘伤害数字用）
    state: () => ({ cfg, actors: actors.map((a) => ({ kind: a.kind, state: a.state, x: +a.x.toFixed(2), z: +a.relZ.toFixed(2) })), dying: !!dying, side }),
  };
}
