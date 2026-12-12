// 主角人物模型：下车打怪用的幸存者（程序化低多边形，分关节，可换装）
// 用法：buildHero(THREE, { coat, weapon }) → { group, setGear, update, dispose }
// 约定：脚底 y=0，面朝 -Z（右手在 +X 一侧），左右居中。
// 模块本身不 import three，THREE 由调用方传入。
// 主程序只动 group 的位置和朝向；本模块只改 group 内部节点，绝不写 group.position / rotation。

export const HERO_COATS = ['cotton', 'army', 'down', 'polar', 'heated'];
export const HERO_WEAPONS = ['crowbar', 'axe', 'spear', 'chainsaw', 'baton', 'icepick', 'shotgun'];

// 各状态时长（秒）。idle / run 是循环；down / victory 播完停在末帧。
export const HERO_STATE_DURATIONS = {
  idle: 0, run: 0,
  attack1: 0.35, attack2: 0.35, attack3: 0.35,
  dodgeL: 0.4, dodgeR: 0.4,
  hit: 0.3, skill: 0.8,
  down: 0.6, victory: 0.6, exit: 0.5,
};

// 武器的握法分类：one 单手挥砸；two 双手斧；saw 链锯；spear 长矛突刺；gun 霰弹枪
const WEAPON_MODE = {
  crowbar: 'one', baton: 'one', icepick: 'one',
  axe: 'two', chainsaw: 'saw', spear: 'spear', shotgun: 'gun',
};

// ---------- 身体尺寸（米） ----------
const HIP_Y = 0.95;      // 髋关节高度
const ROLL_Y = 0.55;     // 翻滚、倒地时的旋转中心高度
const SPINE_Y = 0.08;    // 腰部关节在髋上方
const NECK_Y = 0.46;     // 颈部在腰上方
const SHOULDER_X = 0.215, SHOULDER_Y = 0.4;
const UPPER_ARM = 0.29, FOREARM = 0.265, HAND_C = 0.05;
const THIGH_X = 0.095, THIGH = 0.43, SHIN = 0.42, ANKLE_H = 0.085;

const PI = Math.PI;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smooth = (u) => u * u * (3 - 2 * u);

// ---------- 发光贴图（径向渐变，无文字），每个 THREE 实例缓存一份 ----------
const glowTexCache = new WeakMap();
function glowTexture(THREE) {
  let tex = glowTexCache.get(THREE);
  if (tex) return tex;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.25, 'rgba(255,255,255,0.55)');
  grd.addColorStop(0.6, 'rgba(255,255,255,0.12)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 64);
  tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  glowTexCache.set(THREE, tex);
  return tex;
}

function makeGlowSprite(THREE, color, size) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture(THREE), color, blending: THREE.AdditiveBlending,
    transparent: true, depthWrite: false, opacity: 0,
  }));
  sp.scale.setScalar(size);
  sp.renderOrder = 10;
  sp.castShadow = false;
  return sp;
}

// ---------- 小工具 ----------
function makeKit(THREE) {
  const mats = [];
  const geos = [];
  const std = (color, rough = 0.85, metal = 0, extra = {}) => {
    const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra });
    mats.push(m);
    return m;
  };
  const glowMat = (color, emissive, intensity = 2) => std(color, 0.5, 0, { emissive, emissiveIntensity: intensity });
  const track = (g) => { geos.push(g); return g; };
  // 网格：位置、旋转、缩放一次给全
  const mesh = (geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    m.scale.set(sx, sy, sz);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  };
  const box = (w, h, d) => track(new THREE.BoxGeometry(w, h, d));
  const cyl = (rt, rb, h, seg = 10, open = false, ts = 0, tl = PI * 2) => track(new THREE.CylinderGeometry(rt, rb, h, seg, 1, open, ts, tl));
  const sph = (r, ws = 12, hs = 9, ps = 0, pl = PI * 2, ts = 0, tl = PI) => track(new THREE.SphereGeometry(r, ws, hs, ps, pl, ts, tl));
  const tor = (r, t, rs = 6, ts = 14, arc = PI * 2) => track(new THREE.TorusGeometry(r, t, rs, ts, arc));
  const cone = (r, h, seg = 8) => track(new THREE.ConeGeometry(r, h, seg));
  const cap = (r, len, cs = 3, rs = 8) => track(new THREE.CapsuleGeometry(r, len, cs, rs));
  const dispose = () => { mats.forEach((m) => m.dispose()); geos.forEach((g) => g.dispose()); };
  return { std, glowMat, mesh, box, cyl, sph, tor, cone, cap, dispose, mats, geos };
}

// =====================================================================
// 骨架
// =====================================================================
function buildSkeleton(THREE) {
  const group = new THREE.Group();
  group.name = 'hero';
  const move = new THREE.Group();     // 内部整体位移（跳下、翻滚弧线、倒地下沉）
  const roll = new THREE.Group();     // 翻滚 / 倒地旋转中心
  roll.position.y = ROLL_Y;
  const body = new THREE.Group();
  body.position.y = -ROLL_Y;
  group.add(move); move.add(roll); roll.add(body);

  const hips = new THREE.Group(); hips.position.y = HIP_Y; body.add(hips);
  const spine = new THREE.Group(); spine.position.y = SPINE_Y; hips.add(spine);
  const head = new THREE.Group(); head.position.y = NECK_Y; spine.add(head);
  head.rotation.order = 'YXZ';
  spine.rotation.order = 'YXZ';
  hips.rotation.order = 'YXZ';
  roll.rotation.order = 'ZXY';

  const arm = (side) => {
    const sh = new THREE.Group(); sh.position.set(SHOULDER_X * side, SHOULDER_Y, 0); spine.add(sh);
    const el = new THREE.Group(); el.position.y = -UPPER_ARM; sh.add(el);
    const wr = new THREE.Group(); wr.position.y = -FOREARM; el.add(wr);
    const hand = new THREE.Group(); hand.position.y = -HAND_C; wr.add(hand);   // 手心中点，武器挂这里
    return { sh, el, wr, hand };
  };
  const leg = (side) => {
    const th = new THREE.Group(); th.position.set(THIGH_X * side, -0.03, 0); hips.add(th);
    th.rotation.order = 'ZXY';
    const kn = new THREE.Group(); kn.position.y = -THIGH; th.add(kn);
    const an = new THREE.Group(); an.position.y = -SHIN; kn.add(an);
    return { th, kn, an };
  };
  return { group, move, roll, body, hips, spine, head, R: arm(1), L: arm(-1), RL: leg(1), LL: leg(-1) };
}

// 不随换装变化的身体部件：裤子、靴子、手套、头部
function buildBaseBody(THREE, K, J) {
  const pants = K.std('#26292d', 0.92);
  const pantsDark = K.std('#1c1e21', 0.95);
  const boot = K.std('#231d17', 0.8);
  const sole = K.std('#141414', 0.9);
  const lace = K.std('#4a3c2c', 0.9);
  const glove = K.std('#2c241d', 0.75);
  const skin = K.std('#9a6e55', 0.7);
  const eye = K.std('#141210', 0.4);
  const belt = K.std('#3a2a1c', 0.6, 0.1);
  const brass = K.std('#8a7240', 0.4, 0.7);
  const pouch = K.std('#3d4230', 0.9);

  // 骨盆与腰带
  J.hips.add(K.mesh(K.cyl(0.165, 0.17, 0.2, 12), pants, 0, 0.0, 0, 0, 0, 0, 1, 1, 0.72));
  J.hips.add(K.mesh(K.cyl(0.172, 0.172, 0.045, 12), belt, 0, 0.09, 0, 0, 0, 0, 1, 1, 0.74));
  J.hips.add(K.mesh(K.box(0.05, 0.04, 0.02), brass, 0, 0.09, -0.128));
  // 右胯小挎包
  J.hips.add(K.mesh(K.box(0.07, 0.11, 0.1), pouch, 0.18, 0.0, 0.03));

  for (const [L, side] of [[J.RL, 1], [J.LL, -1]]) {
    // 大腿（工装裤，侧袋）
    L.th.add(K.mesh(K.cyl(0.1, 0.078, THIGH, 10), pants, 0, -THIGH / 2, 0));
    L.th.add(K.mesh(K.sph(0.1, 10, 8), pants, 0, 0, 0));
    L.th.add(K.mesh(K.box(0.035, 0.13, 0.11), pantsDark, side * 0.09, -0.24, 0));
    L.th.add(K.mesh(K.sph(0.078, 10, 8), pants, 0, -THIGH, 0));
    // 小腿
    L.kn.add(K.mesh(K.cyl(0.077, 0.062, SHIN, 10), pants, 0, -SHIN / 2, 0));
    L.kn.add(K.mesh(K.box(0.11, 0.12, 0.04), pantsDark, 0, -0.04, -0.07, 0.1, 0, 0)); // 护膝
    // 靴子：靴筒 + 鞋身 + 鞋底 + 鞋带
    L.an.add(K.mesh(K.cyl(0.08, 0.084, 0.19, 10), boot, 0, 0.03, 0));
    L.an.add(K.mesh(K.cyl(0.085, 0.085, 0.03, 10), sole, 0, 0.115, 0));
    L.an.add(K.mesh(K.box(0.13, 0.09, 0.27), boot, 0, -0.04, -0.06));
    L.an.add(K.mesh(K.sph(0.066, 10, 6, 0, PI * 2, 0, PI / 2), boot, 0, -0.06, -0.19, 0, 0, 0, 1, 0.9, 1));
    L.an.add(K.mesh(K.box(0.142, 0.03, 0.31), sole, 0, -0.07, -0.065));
    L.an.add(K.mesh(K.box(0.07, 0.02, 0.12), lace, 0, 0.0, -0.1, -0.35, 0, 0));
  }
  // 手套：拳形
  for (const A of [J.R, J.L]) {
    A.wr.add(K.mesh(K.box(0.08, 0.11, 0.1), glove, 0, -HAND_C, 0));
    A.wr.add(K.mesh(K.box(0.085, 0.04, 0.07), glove, 0, -0.095, -0.02));
    A.wr.add(K.mesh(K.box(0.03, 0.06, 0.035), glove, 0, -0.04, -0.06));
    A.wr.add(K.mesh(K.cyl(0.058, 0.055, 0.05, 8), glove, 0, -0.005, 0));
  }
  // 头：颈、头颅、耳、鼻、眼
  const H = J.head;
  H.add(K.mesh(K.cyl(0.05, 0.055, 0.09, 8), skin, 0, 0.035, 0));
  H.add(K.mesh(K.sph(0.105, 14, 11), skin, 0, 0.135, 0.005, 0, 0, 0, 0.92, 1.08, 1));
  const hair = K.std('#1f1914', 0.95);
  H.add(K.mesh(K.sph(0.109, 14, 11, 0, PI * 2, 0, PI * 0.62), hair, 0, 0.14, 0.012, 0.55, 0, 0, 0.94, 1.08, 1.0));
  H.add(K.mesh(K.sph(0.025, 6, 5), skin, 0.098, 0.13, 0.01, 0, 0, 0, 0.5, 1, 0.8));
  H.add(K.mesh(K.sph(0.025, 6, 5), skin, -0.098, 0.13, 0.01, 0, 0, 0, 0.5, 1, 0.8));
  H.add(K.mesh(K.box(0.03, 0.05, 0.04), skin, 0, 0.12, -0.1, -0.2, 0, 0));
  H.add(K.mesh(K.box(0.15, 0.022, 0.03), skin, 0, 0.165, -0.092));
  H.add(K.mesh(K.sph(0.012, 6, 5), eye, 0.036, 0.148, -0.094));
  H.add(K.mesh(K.sph(0.012, 6, 5), eye, -0.036, 0.148, -0.094));
}

// =====================================================================
// 外衣（每种外衣返回挂到各关节上的部件 + 可选动态效果）
// =====================================================================
function buildCoat(THREE, kind) {
  const K = makeKit(THREE);
  const P = { spine: [], hips: [], head: [], shR: [], shL: [], elR: [], elL: [], thR: [], thL: [], knR: [], knL: [] };
  let tick = null;

  // 通用：躯干外壳（椭圆柱 + 圆肩），袖子
  const TS = { rt: 0.235, rb: 0.2, sz: 0.62, bottom: -0.12 };
  // 躯干在高度 y 处的半宽；ring 贴着躯干做一圈（绗缝线、腰带、反光条）
  const rAt = (y) => TS.rb + (TS.rt - TS.rb) * clamp((y - TS.bottom) / (0.44 - TS.bottom), 0, 1);
  const backZ = (y, pad = 0.01) => rAt(y) * TS.sz + pad;
  const ring = (mat, y, h, pad = 0.006) => {
    const r = rAt(y);
    P.spine.push(K.mesh(K.cyl(r + pad, r + pad, h, 16), mat, 0, y, 0, 0, 0, 0, 1, 1, (r * TS.sz + pad) / (r + pad)));
  };
  const torsoShell = (mat, rt = 0.235, rb = 0.2, scaleZ = 0.62, bottom = -0.12) => {
    Object.assign(TS, { rt, rb, sz: scaleZ, bottom });
    const h = 0.44 - bottom;
    P.spine.push(K.mesh(K.cyl(rt, rb, h, 14), mat, 0, bottom + h / 2, 0, 0, 0, 0, 1, 1, scaleZ));
    P.spine.push(K.mesh(K.sph(rt, 14, 8, 0, PI * 2, 0, PI / 2), mat, 0, 0.44, 0, 0, 0, 0, 1, 0.38, scaleZ));
  };
  const sleeves = (mat, cuffMat, upR = 0.086, foR = 0.075, puff = 1) => {
    for (const s of ['R', 'L']) {
      P['sh' + s].push(K.mesh(K.sph(upR + 0.008, 12, 9), mat, 0, -0.01, 0, 0, 0, 0, puff, 1, puff));
      P['sh' + s].push(K.mesh(K.cyl(upR, upR - 0.008, UPPER_ARM + 0.02, 10), mat, 0, -UPPER_ARM / 2, 0, 0, 0, 0, puff, 1, puff));
      P['el' + s].push(K.mesh(K.sph(foR + 0.002, 10, 8), mat, 0, 0, 0, 0, 0, 0, puff, 1, puff));
      P['el' + s].push(K.mesh(K.cyl(foR, foR - 0.006, FOREARM - 0.02, 10), mat, 0, -FOREARM / 2 + 0.01, 0, 0, 0, 0, puff, 1, puff));
      P['el' + s].push(K.mesh(K.cyl(foR - 0.002, foR - 0.004, 0.045, 10), cuffMat, 0, -FOREARM + 0.03, 0));
    }
  };
  const hem = (mat, len = 0.24, r = 0.205) => {
    P.hips.push(K.mesh(K.cyl(0.2, r, len, 14), mat, 0, 0.1 - len / 2, 0, 0, 0, 0, 1, 1, 0.68));
  };
  const beanie = (mat, rimMat) => {
    P.head.push(K.mesh(K.sph(0.114, 14, 9, 0, PI * 2, 0, PI * 0.5), mat, 0, 0.165, 0.01, -0.12, 0, 0, 0.96, 1.08, 1.04));
    P.head.push(K.mesh(K.cyl(0.115, 0.117, 0.055, 14), rimMat, 0, 0.18, 0.012, -0.12, 0, 0, 0.96, 1, 1.04));
    P.head.push(K.mesh(K.sph(0.03, 8, 6), mat, 0, 0.29, 0.03));
  };
  const scarfMask = (mat) => {
    // 围巾绕颈并蒙住口鼻，背后垂一截
    P.head.push(K.mesh(K.cyl(0.085, 0.095, 0.09, 12), mat, 0, 0.04, 0.0));
    P.head.push(K.mesh(K.sph(0.1, 12, 8, PI, PI, PI * 0.35, PI * 0.4), mat, 0, 0.12, -0.004, 0, 0, 0, 0.98, 1, 1.05));
    P.spine.push(K.mesh(K.box(0.07, 0.2, 0.025), mat, 0.05, 0.36, backZ(0.36, 0.008), 0.12, 0, -0.08));
  };

  if (kind === 'cotton') {
    // 旧棉袄：褪色蓝，绗缝横线，补丁，灯芯绒领子，针织帽，旧围巾
    const coat = K.std('#223f63', 0.95);
    const seam = K.std('#152740', 0.95);
    const patch = K.std('#3e3226', 0.95);
    const collar = K.std('#3b2f24', 0.95);
    const knit = K.std('#4a1f1b', 0.98);
    const knitRim = K.std('#3a1815', 0.98);
    const scarf = K.std('#4a443b', 0.98);
    torsoShell(coat);
    for (const y of [-0.02, 0.1, 0.22, 0.34]) ring(seam, y, 0.01, 0.0015);
    P.spine.push(K.mesh(K.box(0.014, 0.52, 0.02), seam, 0, 0.16, -backZ(0.16, 0)));   // 前襟
    P.spine.push(K.mesh(K.box(0.1, 0.09, 0.02), patch, -0.08, 0.3, backZ(0.3, -0.004), 0.05, 0, 0.15)); // 背上补丁
    P.spine.push(K.mesh(K.tor(0.1, 0.035, 6, 14), collar, 0, 0.46, 0.0, PI / 2, 0, 0, 1, 0.75, 1));
    hem(coat, 0.28, 0.225);
    P.hips.push(K.mesh(K.cyl(0.222, 0.222, 0.014, 14), seam, 0, -0.06, 0, 0, 0, 0, 1, 1, 0.7));
    sleeves(coat, seam, 0.078, 0.067);
    P.elL.push(K.mesh(K.box(0.06, 0.08, 0.02), patch, 0, -0.04, 0.076, 0, 0, 0)); // 左肘补丁
    beanie(knit, knitRim);
    scarfMask(scarf);
    // 旧帆布背包 + 顶上横绑的铺盖卷 + 肩带
    const canvas = K.std('#3a3a1c', 0.95);
    const canvasDk = K.std('#2a2a12', 0.95);
    const leather = K.std('#24190f', 0.7);
    const roll = K.std('#34402f', 0.98);
    const bz = backZ(0.2, 0.075);
    P.spine.push(K.mesh(K.box(0.3, 0.36, 0.15), canvas, 0, 0.18, bz));
    P.spine.push(K.mesh(K.box(0.31, 0.13, 0.16), canvasDk, 0, 0.31, bz + 0.004, 0.06, 0, 0));       // 盖布
    P.spine.push(K.mesh(K.box(0.2, 0.12, 0.05), canvasDk, 0, 0.08, bz + 0.09));                       // 前兜
    for (const x of [-0.07, 0.07]) P.spine.push(K.mesh(K.box(0.025, 0.16, 0.012), leather, x, 0.27, bz + 0.085));
    P.spine.push(K.mesh(K.cyl(0.075, 0.075, 0.42, 12), roll, 0, 0.43, bz - 0.01, 0, 0, PI / 2));
    for (const x of [-0.13, 0.13]) P.spine.push(K.mesh(K.cyl(0.079, 0.079, 0.025, 12), leather, x, 0.43, bz - 0.01, 0, 0, PI / 2));
    for (const x of [-0.11, 0.11]) {
      P.spine.push(K.mesh(K.box(0.045, 0.02, 0.32), leather, x, 0.445, 0.0, 0, 0, 0));                 // 肩带越过肩头
      P.spine.push(K.mesh(K.box(0.045, 0.3, 0.02), leather, x, 0.28, -backZ(0.28, 0.004), 0.08, 0, 0)); // 胸前段
    }
  } else if (kind === 'army') {
    // 军大衣：军绿长款，毛领，双排扣，皮带，肩章，护耳棉帽
    const coat = K.std('#283a0e', 0.93);
    const coatDark = K.std('#1b2808', 0.93);
    const fur = K.std('#3f3122', 1.0, 0, { flatShading: true });
    const brass = K.std('#9a8146', 0.35, 0.75);
    const belt = K.std('#2c2218', 0.6);
    torsoShell(coat, 0.245, 0.215, 0.62);
    // 毛领：粗大的环 + 背后翻领
    P.spine.push(K.mesh(K.tor(0.12, 0.06, 7, 16), fur, 0, 0.45, 0.005, PI / 2, 0, 0, 1.05, 0.85, 1));
    P.spine.push(K.mesh(K.box(0.26, 0.1, 0.04), fur, 0, 0.42, backZ(0.42, 0.0), 0.45, 0, 0));
    for (const y of [0.04, 0.14, 0.24]) for (const x of [-0.06, 0.06]) P.spine.push(K.mesh(K.sph(0.015, 6, 5), brass, x, y, -backZ(y, 0.0)));
    ring(belt, -0.06, 0.055, 0.01);
    P.spine.push(K.mesh(K.box(0.055, 0.05, 0.02), brass, 0, -0.06, -backZ(-0.06, 0.012)));
    P.spine.push(K.mesh(K.box(0.11, 0.015, 0.06), coatDark, 0.16, 0.455, 0, 0, 0, -0.2));  // 肩章
    P.spine.push(K.mesh(K.box(0.11, 0.015, 0.06), coatDark, -0.16, 0.455, 0, 0, 0, 0.2));
    P.spine.push(K.mesh(K.box(0.016, 0.36, 0.02), coatDark, 0, 0.1, backZ(0.1, 0)));  // 后背中缝
    // 斜挎包带（右肩到左胯）+ 左胯帆布挎包
    const strapM = K.std('#2a2418', 0.85);
    P.spine.push(K.mesh(K.box(0.05, 0.62, 0.015), strapM, 0.0, 0.16, backZ(0.16, 0.008), 0, 0, -0.62));
    P.spine.push(K.mesh(K.box(0.05, 0.62, 0.015), strapM, 0.0, 0.16, -backZ(0.16, 0.008), 0, 0, 0.62));
    P.hips.push(K.mesh(K.box(0.07, 0.2, 0.24), K.std('#3a3a26', 0.95), -0.245, 0.0, 0.03, 0, 0, 0.05));
    P.hips.push(K.mesh(K.box(0.075, 0.08, 0.25), K.std('#2e2e1e', 0.95), -0.247, 0.07, 0.03, 0, 0, 0.05));
    // 长下摆：髋部后片 + 两腿各包一片，从背后看是开衩长大衣
    hem(coat, 0.2, 0.23);
    P.hips.push(K.mesh(K.cyl(0.228, 0.27, 0.52, 14, true, -1.25, 2.5), coat, 0, -0.28, 0.0, 0, 0, 0, 1, 1, 0.74));
    for (const [k, side] of [['thR', 1], ['thL', -1]]) {
      P[k].push(K.mesh(K.cyl(0.125, 0.15, 0.48, 10, true, side > 0 ? 3.6 : 0.6, 2.9), coat, 0, -0.2, 0.0, 0, 0, 0, 1, 1, 1));
    }
    sleeves(coat, fur, 0.08, 0.07);
    // 护耳棉帽：毛皮帽身 + 两侧护耳 + 前翻檐
    P.head.push(K.mesh(K.sph(0.122, 14, 9, 0, PI * 2, 0, PI * 0.55), coat, 0, 0.15, 0.006, 0, 0, 0, 1, 1.0, 1.04));
    P.head.push(K.mesh(K.cyl(0.128, 0.13, 0.06, 14), fur, 0, 0.165, 0.006, 0, 0, 0, 1, 1, 1.04));
    P.head.push(K.mesh(K.box(0.04, 0.11, 0.1), fur, 0.11, 0.1, 0.01));
    P.head.push(K.mesh(K.box(0.04, 0.11, 0.1), fur, -0.11, 0.1, 0.01));
    P.head.push(K.mesh(K.box(0.2, 0.06, 0.04), fur, 0, 0.2, -0.115, -0.3, 0, 0));
    P.head.push(K.mesh(K.box(0.17, 0.05, 0.04), fur, 0, 0.13, 0.11, 0.25, 0, 0));
  } else if (kind === 'down') {
    // 羽绒服：橙红鼓胀的横向分格，兜帽戴起
    const shell = K.std('#942004', 0.5);
    const shellDark = K.std('#6a1e08', 0.6);
    const trim = K.std('#26292d', 0.8);
    torsoShell(shellDark, 0.245, 0.225, 0.64);
    // 横向分格：每格一条鼓起的绒带，格缝压深色
    const ys = [-0.06, 0.07, 0.2, 0.32];
    ys.forEach((y) => {
      const r = rAt(y) + 0.022;
      P.spine.push(K.mesh(K.sph(r, 18, 10), shell, 0, y, 0, 0, 0, 0, 1, 0.3 / (r * 4), (rAt(y) * TS.sz + 0.024) / r));
    });
    P.spine.push(K.mesh(K.sph(rAt(0.44) + 0.012, 16, 10, 0, PI * 2, 0, PI / 2), shell, 0, 0.4, 0, 0, 0, 0, 1, 0.45, 0.66));
    P.spine.push(K.mesh(K.box(0.02, 0.56, 0.02), trim, 0, 0.16, -backZ(0.16, 0.022)));     // 拉链
    P.hips.push(K.mesh(K.sph(0.25, 18, 10), shell, 0, 0.03, 0, 0, 0, 0, 1, 0.36, 0.68));
    P.hips.push(K.mesh(K.cyl(0.228, 0.228, 0.04, 16), trim, 0, -0.05, 0, 0, 0, 0, 1, 1, 0.68));
    // 袖子：粗袖筒 + 两道深色格缝 + 鼓起的肘段
    sleeves(shell, trim, 0.1, 0.088);
    for (const s of ['R', 'L']) {
      for (const y of [-0.1, -0.2]) P['sh' + s].push(K.mesh(K.tor(0.096, 0.012, 5, 16), shellDark, 0, y, 0, PI / 2, 0, 0));
      P['el' + s].push(K.mesh(K.tor(0.085, 0.011, 5, 16), shellDark, 0, -0.11, 0, PI / 2, 0, 0));
    }
    // 兜帽放下：颈后一圈鼓起的帽兜 + 黑色针织帽
    P.spine.push(K.mesh(K.tor(0.12, 0.06, 8, 16, PI * 1.25), shell, 0, 0.46, 0.04, PI / 2, 0, -PI * 0.125));
    P.spine.push(K.mesh(K.sph(0.1, 12, 8), shell, 0, 0.47, backZ(0.44, 0.02), 0, 0, 0, 1.2, 0.7, 0.6));
    P.head.push(K.mesh(K.cyl(0.095, 0.105, 0.1, 14), shell, 0, 0.035, 0.0));
    const knitD = K.std('#17181a', 0.98);
    beanie(knitD, K.std('#202226', 0.98));
    P.head.push(K.mesh(K.sph(0.1, 12, 8, PI, PI, PI * 0.38, PI * 0.38), trim, 0, 0.12, -0.004, 0, 0, 0, 0.98, 1, 1.05));
  } else if (kind === 'polar') {
    // 极地防寒服：白灰分区，反光条，毛边兜帽，护目镜（背后能看到绑带）
    const white = K.std('#8f969d', 0.8);
    const grey = K.std('#3c4147', 0.85);
    const refl = K.std('#cfd3d0', 0.25, 0.3, { emissive: '#8f9a96', emissiveIntensity: 0.55 });
    const fur = K.std('#8a8174', 1.0, 0, { flatShading: true });
    const strap = K.std('#202224', 0.7);
    const lens = K.std('#e08a2a', 0.1, 0.5, { emissive: '#5a2a00', emissiveIntensity: 0.8 });
    const mask = K.std('#2c2f33', 0.9);
    torsoShell(white, 0.24, 0.21, 0.62);
    P.spine.push(K.mesh(K.cyl(0.244, 0.236, 0.16, 16), grey, 0, 0.36, 0, 0, 0, 0, 1, 1, 0.63));   // 肩部深灰分区
    ring(refl, 0.12, 0.04, 0.006);   // 胸背一圈反光条
    ring(refl, -0.02, 0.04, 0.006);
    P.spine.push(K.mesh(K.box(0.035, 0.3, 0.02), refl, 0.07, 0.14, backZ(0.14, 0.002)));  // 背后竖向反光条
    P.spine.push(K.mesh(K.box(0.035, 0.3, 0.02), refl, -0.07, 0.14, backZ(0.14, 0.002)));
    P.spine.push(K.mesh(K.box(0.018, 0.56, 0.02), grey, 0, 0.16, -backZ(0.16, 0)));
    hem(white, 0.3, 0.22);
    P.hips.push(K.mesh(K.cyl(0.222, 0.222, 0.035, 14), refl, 0, -0.1, 0, 0, 0, 0, 1, 1, 0.74));
    sleeves(white, grey, 0.08, 0.07);
    for (const s of ['R', 'L']) {
      P['sh' + s].push(K.mesh(K.cyl(0.082, 0.082, 0.03, 10), refl, 0, -0.2, 0));
      P['el' + s].push(K.mesh(K.cyl(0.07, 0.07, 0.03, 10), refl, 0, -0.14, 0));
    }
    // 防寒裤：小腿反光条 + 大腿灰色护套
    for (const k of ['knR', 'knL']) P[k].push(K.mesh(K.cyl(0.076, 0.075, 0.035, 10), refl, 0, -0.2, 0));
    for (const k of ['thR', 'thL']) P[k].push(K.mesh(K.cyl(0.108, 0.09, 0.3, 10), white, 0, -0.17, 0));
    // 兜帽 + 毛边 + 面罩 + 护目镜
    P.head.push(K.mesh(K.sph(0.145, 16, 11, -0.35, PI + 0.7, 0, PI * 0.72), white, 0, 0.13, 0.012, 0, 0, 0, 1, 1.06, 1.05));
    P.head.push(K.mesh(K.tor(0.12, 0.034, 6, 16), fur, 0, 0.125, -0.07, 0, 0, 0, 0.92, 1.12, 1));
    P.head.push(K.mesh(K.cyl(0.1, 0.11, 0.1, 14), white, 0, 0.04, 0.0));
    P.head.push(K.mesh(K.sph(0.1, 12, 8, PI, PI, PI * 0.38, PI * 0.38), mask, 0, 0.12, -0.004, 0, 0, 0, 0.98, 1, 1.05));
    P.head.push(K.mesh(K.box(0.17, 0.05, 0.03), lens, 0, 0.16, -0.103, 0.05, 0, 0));
    P.head.push(K.mesh(K.box(0.19, 0.065, 0.02), strap, 0, 0.16, -0.09, 0.05, 0, 0));
    P.head.push(K.mesh(K.tor(0.135, 0.012, 4, 20, PI * 1.1), strap, 0, 0.165, 0.005, PI / 2, 0, -0.05 * PI, 1.0, 1.08, 1));
  } else {
    // 电热背心：深色软壳外套 + 黑色绗缝背心，背上三条发橙光的加热条
    const jacket = K.std('#22272c', 0.85);
    const vest = K.std('#16181b', 0.7, 0.05);
    const vestSeam = K.std('#0e0f11', 0.8);
    const knit = K.std('#1c1e21', 0.98);
    const knitRim = K.std('#25282c', 0.98);
    const neck = K.std('#3a3f45', 0.95);
    const heat = K.std('#ff8a3a', 0.4, 0, { emissive: '#ff5a10', emissiveIntensity: 2.6 });
    const led = K.std('#4dff88', 0.4, 0, { emissive: '#1aff60', emissiveIntensity: 2 });
    const batt = K.std('#232628', 0.5, 0.3);
    torsoShell(jacket);
    hem(jacket, 0.24, 0.215);
    sleeves(jacket, vestSeam, 0.074, 0.064);
    // 背心外层：略大一圈，无袖
    P.spine.push(K.mesh(K.cyl(rAt(0.42) + 0.014, rAt(-0.08) + 0.014, 0.5, 16), vest, 0, 0.17, 0, 0, 0, 0, 1, 1, 0.66));
    P.spine.push(K.mesh(K.sph(rAt(0.42) + 0.014, 14, 8, 0, PI * 2, 0, PI / 2), vest, 0, 0.42, 0, 0, 0, 0, 0.88, 0.3, 0.66));
    for (const y of [0.0, 0.12, 0.24, 0.36]) ring(vestSeam, y, 0.012, 0.02);
    // 背上加热条（+Z 是背面）
    const heatBars = [];
    for (const y of [0.06, 0.18, 0.3]) {
      const b = K.mesh(K.box(0.24, 0.034, 0.02), heat, 0, y, backZ(y, 0.022));
      b.castShadow = false;
      heatBars.push(b);
      P.spine.push(b);
    }
    const halo = makeGlowSprite(THREE, '#ff7a24', 0.75);
    halo.position.set(0, 0.18, 0.26);
    P.spine.push(halo);
    P.hips.push(K.mesh(K.box(0.09, 0.07, 0.04), batt, -0.16, 0.02, 0.1));
    P.hips.push(K.mesh(K.box(0.012, 0.012, 0.012), led, -0.14, 0.045, 0.122));
    P.head.push(K.mesh(K.cyl(0.085, 0.095, 0.09, 12), neck, 0, 0.04, 0));
    P.head.push(K.mesh(K.sph(0.1, 12, 8, PI, PI, PI * 0.38, PI * 0.38), neck, 0, 0.12, -0.004, 0, 0, 0, 0.98, 1, 1.05));
    beanie(knit, knitRim);
    tick = (t, boost) => {
      const k = 0.82 + 0.18 * Math.sin(t * 2.2) + boost * 0.6;
      heat.emissiveIntensity = 2.6 * k;
      halo.material.opacity = 0.35 * k;
    };
  }
  return { parts: P, tick, dispose: K.dispose };
}

// =====================================================================
// 武器（握点在原点，主轴默认沿 -Z；userData.grip2 为左手握点）
// =====================================================================
function buildWeapon(THREE, kind) {
  const K = makeKit(THREE);
  const g = new THREE.Group();
  g.name = 'weapon_' + kind;
  const glowMats = [];          // 技能时加亮的材质
  const fx = { spin: null, flash: null, tip: null, halo: null, haloBase: 0 };
  const grip2 = new THREE.Object3D();
  const add = (m) => { g.add(m); return m; };
  const glowable = (m, color) => { m.userData.glowColor = color; glowMats.push(m); return m; };
  const steel = K.std('#8d949b', 0.35, 0.85);
  const darkSteel = K.std('#3c4147', 0.45, 0.8);
  const tape = K.std('#151515', 0.9);
  let mount = [0, 0, 0];       // 武器相对手的旋转
  let mountPos = [0, 0, 0];
  let haloAt = [0, 0, -0.6];
  let glowColor = '#ffb347';

  if (kind === 'crowbar') {
    const paint = glowable(K.std('#6a140f', 0.45, 0.55), '#ff8a3a');
    add(K.mesh(K.cyl(0.02, 0.02, 0.78, 6), paint, 0, 0, -0.31, PI / 2, 0, 0));
    // 远端弯钩 + 羊角
    add(K.mesh(K.tor(0.065, 0.02, 6, 10, PI * 0.95), paint, 0, -0.065, -0.7, 0, PI / 2, 0));
    add(K.mesh(K.box(0.03, 0.018, 0.06), paint, 0, -0.13, -0.665, 0.5, 0, 0));
    // 尾端扁铲
    add(K.mesh(K.box(0.038, 0.012, 0.08), darkSteel, 0, 0.01, 0.1, -0.15, 0, 0));
    add(K.mesh(K.cyl(0.026, 0.026, 0.12, 8), tape, 0, 0, 0.0, PI / 2, 0, 0));
    haloAt = [0, -0.05, -0.68];
  } else if (kind === 'axe') {
    const wood = K.std('#5a3d24', 0.8);
    const red = glowable(K.std('#9c160f', 0.45, 0.35), '#ff7a2a');
    const edge = glowable(K.std('#b9c0c6', 0.25, 0.9), '#ffd08a');
    add(K.mesh(K.cyl(0.024, 0.021, 0.92, 8), wood, 0, 0, -0.38, PI / 2, 0, 0));
    add(K.mesh(K.cyl(0.03, 0.03, 0.1, 8), tape, 0, 0, 0.03, PI / 2, 0, 0));
    // 斧头：刃朝手的 -Y 方向（挥砍方向），背后带尖镐
    add(K.mesh(K.box(0.06, 0.12, 0.12), red, 0, 0, -0.8));
    add(K.mesh(K.box(0.045, 0.17, 0.15), red, 0, -0.13, -0.8, 0, 0, 0));
    add(K.mesh(K.box(0.03, 0.05, 0.24), edge, 0, -0.235, -0.8));
    add(K.mesh(K.cone(0.035, 0.22, 4), red, 0, 0.16, -0.8, 0, 0, 0));
    grip2.position.set(0, 0, -0.42);
    haloAt = [0, -0.1, -0.8];
    glowColor = '#ff8a3a';
  } else if (kind === 'spear') {
    const pipe = K.std('#7b8288', 0.4, 0.8);
    const blade = glowable(K.std('#c4cad0', 0.2, 0.95), '#bfe6ff');
    add(K.mesh(K.cyl(0.022, 0.022, 1.8, 8), pipe, 0, 0, -0.35, PI / 2, 0, 0));
    for (const z of [0.05, -0.5]) add(K.mesh(K.cyl(0.027, 0.027, 0.16, 8), tape, 0, 0, z, PI / 2, 0, 0));
    add(K.mesh(K.cyl(0.03, 0.026, 0.08, 8), tape, 0, 0, -1.22, PI / 2, 0, 0));   // 绑刀处缠线
    add(K.mesh(K.cone(0.045, 0.34, 4), blade, 0, 0, -1.42, -PI / 2, 0, 0, 1, 1, 0.35));
    add(K.mesh(K.box(0.12, 0.02, 0.02), darkSteel, 0, 0, -1.26));
    grip2.position.set(0, 0, -0.5);
    mount = [-1.35, 0, 0];
    haloAt = [0, 0, -1.45];
    glowColor = '#9fd8ff';
  } else if (kind === 'chainsaw') {
    const body = glowable(K.std('#d06a14', 0.5, 0.1), '#ffb060');
    const black = K.std('#1d1f21', 0.6, 0.2);
    // 后把手在原点，机身在上方，导板向 -Z 伸出
    add(K.mesh(K.box(0.04, 0.03, 0.16), black, 0, 0, 0.0));
    add(K.mesh(K.box(0.04, 0.09, 0.03), black, 0, 0.045, 0.07));
    add(K.mesh(K.box(0.13, 0.15, 0.3), body, 0, 0.1, -0.2));
    add(K.mesh(K.box(0.135, 0.05, 0.18), black, 0, 0.19, -0.22));
    add(K.mesh(K.cyl(0.045, 0.045, 0.14, 10), black, 0, 0.1, -0.2, 0, 0, PI / 2));   // 侧盖
    // 上把手（左手握）
    add(K.mesh(K.tor(0.08, 0.014, 6, 12, PI), black, 0.0, 0.2, -0.32, 0, PI / 2, 0));
    grip2.position.set(0, 0.28, -0.32);
    // 导板 + 锯链齿（沿椭圆环跑动）
    const barMat = K.std('#a8afb5', 0.3, 0.9);
    add(K.mesh(K.box(0.012, 0.075, 0.55), barMat, 0, 0.08, -0.6));
    const teethMat = glowable(K.std('#cfd4d8', 0.3, 0.9), '#ffcf8a');
    const chain = new THREE.Group();
    chain.position.set(0, 0.08, -0.6);
    g.add(chain);
    const tooth = K.box(0.022, 0.02, 0.026);
    const teeth = [];
    const toothDk = K.std('#5a6066', 0.5, 0.8);
    for (let i = 0; i < 26; i++) {
      const m = K.mesh(tooth, i % 2 ? toothDk : teethMat);
      if (i % 2) m.scale.set(1, 0.6, 0.8);
      m.castShadow = false;
      chain.add(m);
      teeth.push(m);
    }
    // 椭圆赛道：两条直边 + 两个半圆
    const L = 0.5, Rr = 0.042, per = 2 * L + 2 * PI * Rr;
    const place = (offset) => {
      teeth.forEach((m, i) => {
        let s = ((i / teeth.length) * per + offset) % per;
        if (s < 0) s += per;
        let y, z, a;
        if (s < L) { y = Rr; z = L / 2 - s; a = 0; }
        else if (s < L + PI * Rr) { const q = (s - L) / Rr; y = Rr * Math.cos(q); z = -L / 2 - Rr * Math.sin(q); a = q; }
        else if (s < 2 * L + PI * Rr) { y = -Rr; z = -L / 2 + (s - L - PI * Rr); a = PI; }
        else { const q = (s - 2 * L - PI * Rr) / Rr; y = -Rr * Math.cos(q); z = L / 2 + Rr * Math.sin(q); a = PI + q; }
        m.position.set(0, y, z);
        m.rotation.x = -a;
      });
    };
    let off = 0;
    fx.spin = (dt, speed) => { off += dt * speed; place(off); };
    place(0);
    mount = [-1.45, 0, 0];
    mountPos = [0, 0, 0];
    haloAt = [0, 0.08, -0.65];
    glowColor = '#ffb050';
  } else if (kind === 'baton') {
    const rubber = K.std('#191a1c', 0.8);
    const rod = K.std('#2e3236', 0.4, 0.6);
    const tipMat = K.std('#9fd6ff', 0.2, 0, { emissive: '#3aa8ff', emissiveIntensity: 2.2 });
    add(K.mesh(K.cyl(0.03, 0.03, 0.2, 8), rubber, 0, 0, 0.0, PI / 2, 0, 0));
    add(K.mesh(K.cyl(0.034, 0.034, 0.03, 8), rod, 0, 0, -0.11, PI / 2, 0, 0));
    add(K.mesh(K.cyl(0.022, 0.024, 0.42, 8), rod, 0, 0, -0.32, PI / 2, 0, 0));
    add(K.mesh(K.cyl(0.028, 0.028, 0.04, 8), darkSteel, 0, 0, -0.54, PI / 2, 0, 0));
    for (const x of [-0.014, 0.014]) add(K.mesh(K.box(0.006, 0.006, 0.05), steel, x, 0, -0.58));
    const tip = add(K.mesh(K.sph(0.018, 8, 6), tipMat, 0, 0, -0.585));
    tip.castShadow = false;
    fx.tip = tipMat;
    haloAt = [0, 0, -0.59];
    fx.haloBase = 0.35;
    glowColor = '#5ab8ff';
  } else if (kind === 'icepick') {
    const shaft = K.std('#3d5a73', 0.35, 0.7);
    const grip = K.std('#1c1d1f', 0.85);
    const head = glowable(K.std('#a9b0b6', 0.3, 0.9), '#cfeaff');
    add(K.mesh(K.cyl(0.02, 0.018, 0.66, 8), shaft, 0, 0, -0.27, PI / 2, 0, 0));
    add(K.mesh(K.cyl(0.026, 0.024, 0.18, 8), grip, 0, 0, 0.0, PI / 2, 0, 0));
    add(K.mesh(K.cone(0.016, 0.08, 6), steel, 0, 0, 0.11, PI / 2, 0, 0));          // 尾钉
    // 镐头：向挥砍方向（手的 -Y）弯下的长尖 + 反向的扁锛
    add(K.mesh(K.box(0.03, 0.05, 0.05), head, 0, 0, -0.62));
    const pick = add(K.mesh(K.cone(0.022, 0.24, 4), head, 0, -0.13, -0.59, 0.25, 0, PI, 1, 1, 0.6));
    pick.rotation.order = 'XYZ';
    add(K.mesh(K.box(0.045, 0.1, 0.012), head, 0, 0.07, -0.62, 0, 0, 0));
    haloAt = [0, -0.1, -0.6];
    glowColor = '#bfe6ff';
  } else {
    // 霰弹枪（泵动式）：握把在原点，枪托向 +Z 抵肩，枪管向 -Z
    const wood = K.std('#5a3b24', 0.6);
    const metal = glowable(K.std('#2a2d31', 0.35, 0.85), '#ffb060');
    add(K.mesh(K.box(0.04, 0.1, 0.05), wood, 0, -0.02, 0.0, 0.3, 0, 0));       // 握把
    add(K.mesh(K.box(0.045, 0.085, 0.34), wood, 0, 0.02, 0.2, -0.06, 0, 0));    // 枪托
    add(K.mesh(K.box(0.05, 0.11, 0.03), K.std('#1a1a1a', 0.8), 0, 0.0, 0.37, -0.06, 0, 0)); // 托底板
    add(K.mesh(K.box(0.05, 0.075, 0.2), metal, 0, 0.05, -0.1));                 // 机匣
    add(K.mesh(K.cyl(0.015, 0.015, 0.62, 8), metal, 0, 0.07, -0.5, PI / 2, 0, 0));    // 枪管
    add(K.mesh(K.cyl(0.013, 0.013, 0.5, 8), metal, 0, 0.035, -0.44, PI / 2, 0, 0));   // 弹仓管
    const pump = add(K.mesh(K.cyl(0.026, 0.026, 0.16, 8), wood, 0, 0.04, -0.36, PI / 2, 0, 0));
    add(K.mesh(K.box(0.008, 0.012, 0.012), steel, 0, 0.09, -0.8));             // 准星
    grip2.position.set(0, 0.01, -0.36);
    fx.pump = (k) => { pump.position.z = -0.36 + k * 0.08; grip2.position.z = -0.36 + k * 0.08; };
    // 枪口火光：锥形 + 光晕，平时不可见
    const flashMat = new THREE.MeshBasicMaterial({ color: '#ffd28a', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    K.mats.push(flashMat);
    const flash = new THREE.Mesh(K.cone(0.07, 0.26, 7), flashMat);
    flash.rotation.x = -PI / 2;
    flash.position.set(0, 0.07, -0.94);
    flash.castShadow = false;
    g.add(flash);
    const flashHalo = makeGlowSprite(THREE, '#ffb45a', 0.9);
    flashHalo.position.set(0, 0.07, -0.85);
    g.add(flashHalo);
    fx.flash = (k) => {
      flashMat.opacity = k;
      flash.scale.set(0.6 + k * 0.6, 0.5 + k * 0.9, 0.6 + k * 0.6);
      flashHalo.material.opacity = k;
      flashHalo.scale.setScalar(0.4 + k * 1.1);
    };
    fx.flash(0);
    mount = [-1.5, 0, 0];
    mountPos = [0, 0.02, 0.0];
    haloAt = [0, 0.07, -0.8];
    glowColor = '#ffb060';
  }
  g.add(grip2);
  g.userData.grip2 = grip2;
  g.rotation.set(mount[0], mount[1], mount[2]);
  g.position.set(mountPos[0], mountPos[1], mountPos[2]);
  // 技能光晕
  const halo = makeGlowSprite(THREE, glowColor, 0.7);
  halo.position.set(haloAt[0], haloAt[1], haloAt[2]);
  g.add(halo);
  fx.halo = halo;
  // 发光材质的原始自发光
  const glowList = glowMats.map((m) => ({
    mat: m, base: m.emissive.clone(), baseI: m.emissiveIntensity,
    col: new THREE.Color(m.userData.glowColor),
  }));
  const uniqueGlow = [];
  for (const e of glowList) if (!uniqueGlow.find((u) => u.mat === e.mat)) uniqueGlow.push(e);
  const setGlow = (k) => {
    for (const e of uniqueGlow) {
      e.mat.emissive.copy(e.base).lerp(e.col, clamp(k, 0, 1));
      e.mat.emissiveIntensity = e.baseI + k * 1.6;
    }
    halo.material.opacity = clamp(k * 0.9 + fx.haloBase, 0, 1);
    halo.scale.setScalar(0.35 + k * 0.6);
  };
  return { group: g, mode: WEAPON_MODE[kind], fx, setGlow, dispose: K.dispose };
}

// =====================================================================
// 姿态：每帧从零算一遍（纯函数，不累加），关键帧之间插值
// =====================================================================
const POSE_KEYS = [
  'mx', 'my', 'mz', 'rx', 'ry', 'rz',
  'hpx', 'hpy', 'hpz', 'hx', 'hy', 'hz', 'sx', 'sy', 'sz', 'nx', 'ny',
  'rax', 'ray', 'raz', 're', 'rwx', 'rwy', 'rwz',
  'lax', 'lay', 'laz', 'le', 'lwx', 'lwy', 'lwz',
  'ik', 'rfx', 'rfy', 'rfz', 'lfx', 'lfy', 'lfz', 'rfp', 'lfp',
  'rlx', 'rlz', 'rk', 'rf', 'llx', 'llz', 'lk', 'lf',
  'glow', 'flash', 'spin', 'pump', 'lik',
  'aim', 'wdx', 'wdy', 'wdz', 'wpl', 'rpy',
];
const ZERO = Object.fromEntries(POSE_KEYS.map((k) => [k, 0]));
// 站立基准：双脚微开，左脚在前，膝微屈
const STAND = {
  ...ZERO, ik: 1, lik: 0,
  rfx: 0.14, rfy: ANKLE_H, rfz: 0.08, lfx: -0.13, lfy: ANKLE_H, lfz: -0.1,
  hpy: -0.045, sx: -0.08, nx: 0.05,
};

// 武器指向（躯干空间）：yaw 0 = 正前，正值偏右，π = 正后；pitch 正值朝上
const D = (yaw, pitch) => ({ wdx: Math.sin(yaw) * Math.cos(pitch), wdy: Math.sin(pitch), wdz: -Math.cos(yaw) * Math.cos(pitch) });
// 挥砍平面（决定刃口朝向）：0 = 竖劈向下，π/2 = 右往左横扫，-π/2 = 左往右横扫，π = 向上撩
const CHOP = 0, SWEEP_L = PI / 2, SWEEP_R = -PI / 2, DIAG_DL = 0.6, UP_R = -2.36;

// 各握法的戒备姿势
const GUARD = {
  one: { sy: -0.12, ny: 0.12, rax: 0.3, raz: 0.22, re: 1.35, lax: 0.55, laz: 0.2, le: 1.65, lwx: 0.2, aim: 1, ...D(0.3, 1.05), wpl: 0 },
  two: { sy: -0.3, ny: 0.3, hy: 0.05, rax: 0.3, raz: 0.15, re: 1.1, lik: 1, aim: 1, ...D(-0.55, 0.75), wpl: 0.5 },
  saw: { sy: -0.25, ny: 0.25, rax: 0.45, raz: 0.18, re: 0.75, lik: 1, aim: 1, ...D(-0.05, -0.12), wpl: 0 },
  spear: { sy: -0.4, ny: 0.4, hy: 0.05, rax: 0.15, raz: 0.2, re: 1.15, lik: 1, aim: 1, ...D(0.12, -0.08), wpl: 0 },
  gun: { sy: -0.25, ny: 0.25, sx: -0.12, rax: 1.05, raz: 0.35, re: 0.5, lik: 1, aim: 1, ...D(0.0, 0.02), wpl: 0 },
};

const pose = (mode, o = {}) => ({ ...STAND, ...GUARD[mode], ...o });
// 关键帧：[时间, 姿态, 缓动]，缓动指进入该帧的方式
function K_(t, p, e = 'io') { return { t, p, e }; }
// 两个姿态按比例混合（做中间帧）
function mix(a, b, u, o = {}) {
  const r = {};
  for (const k of POSE_KEYS) r[k] = a[k] + (b[k] - a[k]) * u;
  return Object.assign(r, o);
}

// 三段连击，按握法区分。从背后看要读得出：武器扫过身体两侧和头顶，不只是前后戳
function attackKeys(mode, n) {
  const G = (o) => pose(mode, o);
  const idle = G();
  if (mode === 'one' || mode === 'two') {
    const two = mode === 'two';
    const L1 = two ? {} : { lax: 0.9, laz: 0.1, le: 1.1 };
    const L2 = two ? {} : { lax: 0.25, laz: 0.45, le: 0.9 };
    if (n === 1) { // 右上到左下斜劈
      const a = G({ ...L1, sy: -0.65, ny: 0.55, sx: -0.02, rax: 2.45, raz: 0.6, re: 1.35, hpy: -0.06, ...D(1.95, 0.55), wpl: DIAG_DL });
      const b = G({ ...L2, sy: 0.55, ny: -0.4, sx: -0.3, rax: 0.7, raz: -0.45, re: 0.25, hpy: -0.12, lfz: -0.24, ...D(-0.85, -0.35), wpl: DIAG_DL });
      return [K_(0, idle), K_(0.08, a, 'out'), K_(0.125, mix(a, b, 0.5, D(0.2, 1.2)), 'in'), K_(0.17, b, 'out'), K_(0.35, idle, 'io')];
    }
    if (n === 2) { // 反手：左下往右上撩
      const a = G({ ...L2, sy: 0.65, ny: -0.5, sx: -0.18, rax: 0.6, raz: -0.85, re: 0.9, hpy: -0.12, ...D(-1.7, -0.45), wpl: UP_R });
      const b = G({ ...(two ? {} : { lax: 0.8, laz: 0.3, le: 1.6 }), sy: -0.7, ny: 0.6, sx: 0.02, rax: 2.0, raz: 0.85, re: 0.3, hpy: -0.04, rfz: 0.18, ...D(1.45, 0.75), wpl: UP_R });
      return [K_(0, idle), K_(0.08, a, 'out'), K_(0.125, mix(a, b, 0.5, D(-0.05, 0.12)), 'in'), K_(0.17, b, 'out'), K_(0.35, idle, 'io')];
    }
    // 第三下：跃起过顶重劈，弓步落地
    const a = G({ ...(two ? {} : { lax: 2.6, laz: 0.4, le: 0.5 }), hpy: 0.03, sx: 0.25, nx: 0.25, sy: -0.1, ny: 0.1, rax: 3.05, raz: 0.15, re: 1.5, rfz: 0.15, lfz: -0.05, ...D(PI, 0.85), wpl: CHOP });
    const b = G({ ...(two ? {} : { lax: 0.2, laz: 0.55, le: 0.6 }), hpy: -0.34, hpz: -0.12, sx: -0.65, nx: 0.45, sy: 0.04, ny: 0, rax: 0.55, raz: 0.0, re: 0.1, lfz: -0.5, rfz: 0.3, ...D(0.3, -0.25), wpl: CHOP });
    return [
      K_(0, idle), K_(0.13, a, 'out'),
      K_(0.17, mix(a, b, 0.45, D(0.02, 1.45)), 'in'),
      K_(0.21, b, 'out'),
      K_(0.27, mix(b, b, 0, { sx: -0.6 })),
      K_(0.35, idle, 'io'),
    ];
  }
  if (mode === 'saw') {
    const run = { spin: 1 };
    if (n === 1 || n === 2) { // 横扫：1 右到左，2 左到右
      const s = n === 1 ? 1 : -1;
      const a = G({ ...run, sy: -0.8 * s, ny: 0.7 * s, rax: 1.0, raz: s > 0 ? 0.75 : -0.35, re: 0.5, hpy: -0.08, ...D(1.15 * s, 0.0), wpl: 0 });
      const b = G({ ...run, sy: 0.65 * s, ny: -0.5 * s, sx: -0.22, rax: 1.05, raz: s > 0 ? -0.4 : 0.8, re: 0.45, hpy: -0.12, lfz: s > 0 ? -0.24 : -0.1, rfz: s > 0 ? 0.08 : 0.2, ...D(-1.05 * s, -0.08), wpl: 0 });
      return [K_(0, { ...idle, spin: 0.5 }), K_(0.08, a, 'out'), K_(0.14, mix(a, b, 0.5, D(0, -0.02)), 'in'), K_(0.2, b, 'out'), K_(0.35, { ...idle, spin: 0.5 }, 'io')];
    }
    const a = G({ ...run, hpy: 0.03, sx: 0.25, nx: 0.25, sy: -0.15, rax: 2.6, raz: 0.15, re: 0.9, rfz: 0.15, ...D(0.1, 1.2), wpl: 0 });
    const b = G({ ...run, hpy: -0.34, hpz: -0.12, sx: -0.6, nx: 0.45, sy: 0.0, rax: 0.75, raz: 0.05, re: 0.25, lfz: -0.48, rfz: 0.3, ...D(0.0, -0.1), wpl: 0 });
    return [
      K_(0, { ...idle, spin: 0.5 }), K_(0.13, a, 'out'), K_(0.22, b, 'in'),
      K_(0.28, mix(b, b, 0)),
      K_(0.35, { ...idle, spin: 0.5 }, 'io'),
    ];
  }
  if (mode === 'spear') {
    if (n === 1) return [ // 快刺
      K_(0, idle),
      K_(0.08, G({ sy: -0.6, ny: 0.6, rax: -0.15, re: 1.3, hpz: 0.06, hpy: -0.06, ...D(0.2, 0.0) }), 'out'),
      K_(0.16, G({ sy: 0.2, ny: -0.15, sx: -0.25, rax: 1.1, raz: 0.1, re: 0.25, hpz: -0.12, hpy: -0.1, lfz: -0.3, ...D(0.0, 0.02) }), 'in'),
      K_(0.35, idle, 'io'),
    ];
    if (n === 2) return [ // 上挑刺
      K_(0, idle),
      K_(0.08, G({ sy: -0.55, ny: 0.5, rax: -0.1, re: 0.95, hpy: -0.14, ...D(0.25, -0.3) }), 'out'),
      K_(0.17, G({ sy: 0.15, ny: 0.0, sx: -0.15, nx: 0.2, rax: 1.5, raz: 0.1, re: 0.2, hpz: -0.1, hpy: -0.02, rfz: 0.2, ...D(0.0, 0.35) }), 'in'),
      K_(0.35, idle, 'io'),
    ];
    return [ // 弓步长刺
      K_(0, idle),
      K_(0.12, G({ sy: -0.85, ny: 0.8, sx: 0.05, rax: -0.35, raz: 0.3, re: 1.35, hpz: 0.1, hpy: -0.14, rfz: 0.2, ...D(0.3, 0.05) }), 'out'),
      K_(0.2, G({ sy: 0.35, ny: -0.3, sx: -0.45, nx: 0.35, rax: 1.35, raz: 0.05, re: 0.05, hpz: -0.32, hpy: -0.3, lfz: -0.62, rfz: 0.38, ...D(0.0, -0.05) }), 'in'),
      K_(0.28, G({ sy: 0.35, ny: -0.3, sx: -0.43, nx: 0.35, rax: 1.32, raz: 0.05, re: 0.05, hpz: -0.32, hpy: -0.29, lfz: -0.62, rfz: 0.38, ...D(0.0, -0.05) })),
      K_(0.35, idle, 'io'),
    ];
  }
  // gun：抵肩瞄准 → 开火后坐（枪口上跳）
  const aim = G({ rax: 1.05, raz: 0.35, re: 0.5, sy: -0.25, ny: 0.25, sx: -0.12, ...D(0.0, 0.02) });
  const kick = (k) => ({ ...aim, rax: aim.rax + 0.3 * k, re: 0.4, sx: -0.12 + 0.22 * k, nx: 0.05 + 0.12 * k, hpz: 0.05 * k, ...D(0.0, 0.02 + 0.4 * k) });
  if (n === 1) return [
    K_(0, idle), K_(0.04, aim, 'out'), K_(0.05, { ...aim, flash: 1 }),
    K_(0.1, kick(1), 'out'), K_(0.35, aim, 'io'),
  ];
  if (n === 2) return [ // 第二枪 + 拉动泵管上膛
    K_(0, aim), K_(0.03, { ...aim, flash: 1 }), K_(0.09, kick(1), 'out'),
    K_(0.17, { ...aim, pump: 0 }), K_(0.24, { ...aim, pump: 1 }), K_(0.31, { ...aim, pump: 0 }), K_(0.35, aim),
  ];
  return [ // 第三下：重击弹，后坐把人顶退半步
    K_(0, aim),
    K_(0.06, { ...aim, hpy: -0.1, sx: -0.25, lfz: -0.25 }, 'out'),
    K_(0.07, { ...aim, hpy: -0.1, sx: -0.25, lfz: -0.25, flash: 1 }),
    K_(0.16, { ...kick(1.25), hpz: 0.18, hpy: -0.12, rfz: 0.32, lfz: -0.15, sy: -0.45, sx: 0.12, rax: 1.4 }, 'out'),
    K_(0.35, aim, 'io'),
  ];
}

// 技能大招（约 0.8 秒）：蓄力（下蹲、武器后拉、发光渐强）→ 重击 → 定格收势
function skillKeys(mode) {
  const G = (o) => pose(mode, o);
  const idle = G();
  if (mode === 'gun') {
    const aim = G({ rax: 1.05, raz: 0.35, re: 0.5, sy: -0.25, ny: 0.25, sx: -0.12, ...D(0.0, 0.02) });
    return [
      K_(0, idle),
      K_(0.45, { ...aim, hpy: -0.18, sx: -0.32, lfz: -0.38, rfz: 0.2, glow: 1 }, 'io'),
      K_(0.5, { ...aim, hpy: -0.18, sx: -0.32, lfz: -0.38, rfz: 0.2, glow: 1, flash: 1 }),
      K_(0.62, { ...aim, glow: 0.7, rax: 1.9, re: 0.3, sx: 0.35, nx: 0.35, hpz: 0.24, hpy: -0.15, rfz: 0.42, lfz: -0.2, sy: -0.45, ...D(0, 0.85) }, 'out'),
      K_(0.8, { ...aim, glow: 0 }, 'io'),
    ];
  }
  if (mode === 'spear') {
    return [
      K_(0, idle),
      K_(0.45, G({ glow: 1, sy: -1.0, ny: 0.9, sx: 0.05, rax: -0.4, raz: 0.35, re: 1.35, hpz: 0.14, hpy: -0.24, rfz: 0.3, lfz: -0.12, ...D(0.35, 0.12) }), 'io'),
      K_(0.56, G({ glow: 1, sy: 0.38, ny: -0.32, sx: -0.5, nx: 0.4, rax: 1.38, re: 0.0, hpz: -0.42, hpy: -0.35, lfz: -0.72, rfz: 0.44, ...D(0, -0.05) }), 'in'),
      K_(0.68, G({ glow: 0.8, sy: 0.38, ny: -0.32, sx: -0.48, nx: 0.4, rax: 1.35, re: 0.0, hpz: -0.42, hpy: -0.34, lfz: -0.72, rfz: 0.44, ...D(0, -0.05) })),
      K_(0.8, idle, 'io'),
    ];
  }
  const one = mode === 'one';
  const saw = mode === 'saw' ? { spin: 1 } : {};
  const charge = G({ ...saw, ...(one ? { lax: 1.1, laz: 0.6, le: 1.2 } : {}), glow: 0.55, hpy: -0.26, sx: -0.2, sy: -0.75, ny: 0.65, nx: 0.2, rax: 1.6, raz: 0.75, re: 1.2, lfz: -0.32, rfz: 0.22, ...D(2.4, 0.2), wpl: CHOP });
  const raise = G({ ...saw, ...(one ? { lax: 2.5, laz: 0.5, le: 0.5 } : {}), glow: 1, hpy: 0.03, sx: 0.3, sy: -0.1, ny: 0.1, nx: 0.3, rax: 3.1, raz: 0.2, re: 1.45, lfz: -0.15, rfz: 0.18, ...D(PI, 0.9), wpl: CHOP });
  const slam = G({ ...saw, ...(one ? { lax: 0.2, laz: 0.6, le: 0.5 } : {}), glow: 1, hpy: -0.42, hpz: -0.14, sx: -0.75, nx: 0.5, sy: 0.04, ny: 0, rax: 0.55, raz: 0.0, re: 0.08, lfz: -0.56, rfz: 0.32, ...D(0.03, mode === 'saw' ? -0.1 : -0.35), wpl: CHOP });
  return [
    K_(0, idle),
    K_(0.24, charge, 'io'),
    K_(0.44, raise, 'io'),
    K_(0.5, mix(raise, slam, 0.45, { ...D(0.02, 1.45), glow: 1 }), 'in'),
    K_(0.55, slam, 'out'),
    K_(0.68, mix(slam, slam, 0, { glow: 0.7 })),
    K_(0.8, idle, 'io'),
  ];
}

// 胜利：举起武器
function victoryKeys(mode) {
  const G = (o) => pose(mode, o);
  let up;
  if (mode === 'one') up = { rax: 2.95, raz: 0.3, re: 0.2, lax: 0.15, laz: 0.25, le: 1.9, lwx: 0.3, ...D(0.15, 1.35) };
  else if (mode === 'gun' || mode === 'spear') up = { rax: 2.85, raz: 0.35, re: 0.3, lik: 0, lax: 0.15, laz: 0.2, le: 1.8, ...D(0.1, 1.3) };
  else up = { rax: 2.75, raz: 0.15, re: 0.75, ...D(-0.9, 0.95), wpl: 0.5 };
  return [
    K_(0, G()),
    K_(0.32, G({ ...up, sy: -0.05, ny: 0.05, sx: 0.08, nx: 0.25, hpy: -0.02, rfz: 0.1, lfz: -0.08 }), 'out'),
    K_(0.6, G({ ...up, sy: -0.05, ny: 0.05, sx: 0.06, nx: 0.22, hpy: -0.03, rfz: 0.1, lfz: -0.08 })),
  ];
}

// 闪避翻滚（向左/右侧滚一整圈，原地；位移由主程序做）
function dodgeKeys(mode, dir) {
  const G = (o) => pose(mode, o);
  const tuck = {
    ik: 0, rlx: 1.35, rlz: 0.15, rk: 2.1, rf: -0.4, llx: 1.35, llz: 0.15, lk: 2.1, lf: -0.4,
    sx: -0.65, nx: -0.5, sy: 0, ny: 0, rax: 0.9, raz: 0.15, re: 1.6, lax: 1.0, laz: 0.2, le: 1.9,
    hpy: -0.22,
  };
  // 先转身朝向翻滚方向（ry），再绕世界前后轴（rz）前滚一整圈，落地转回正面
  // 团身时球心约在 body 空间 0.82 米高，球半径约 0.45 米：旋转中心抬到球心，再整体下沉让球贴地
  const yaw = dir * PI / 2;
  const ball = { rpy: 0.27, my: -0.37 };
  return [
    K_(0, G()),
    K_(0.06, G({ hpy: -0.24, sx: -0.4, ry: yaw * 0.8, rz: dir * 0.25, rpy: 0.27, my: -0.12 }), 'in'),
    K_(0.12, G({ ...tuck, ...ball, ry: yaw, rz: dir * 1.5 }), 'io'),
    K_(0.24, G({ ...tuck, ...ball, ry: yaw, rz: dir * 3.7 }), 'io'),
    K_(0.32, G({ ...tuck, ...ball, ry: yaw * 0.8, rz: dir * 5.5, my: -0.3, rlx: 0.9, llx: 0.9, rk: 1.5, lk: 1.5 }), 'io'),
    K_(0.4, G({ rz: dir * PI * 2, rpy: 0.27 }), 'out'),
  ];
}

function hitKeys(mode) {
  const G = (o) => pose(mode, o);
  const g = GUARD[mode];
  const lean = { sx: 0.32, nx: 0.45, hpz: 0.08, hpy: -0.08, rfz: 0.26, rax: (g.rax || 0) - 0.35, lax: (g.lax || 0) - 0.4, ...D(0.4, 1.2) };
  return [K_(0, G()), K_(0.07, G(lean), 'out'), K_(0.3, G(), 'io')];
}

// 倒地：膝盖一软向后倒，仰面躺下，武器脱手垂在身侧
function downKeys(mode) {
  const G = (o) => pose(mode, o);
  const lie = {
    ik: 0, rx: PI / 2 - 0.06, my: -0.42, mz: 0.15,
    rlx: 0.25, rlz: 0.18, rk: 0.4, rf: 0.2, llx: 0.5, llz: 0.12, lk: 0.9, lf: 0.2,
    sx: -0.08, sy: 0.1, nx: -0.15, ny: 0.4,
    rax: 0.5, raz: 1.2, re: 0.6, lax: 0.4, laz: 1.3, le: 0.5, lik: 0, aim: 1, ...D(1.8, 0.4), wpl: 0,
  };
  return [
    K_(0, G()),
    K_(0.18, G({ hpy: -0.32, sx: 0.25, nx: 0.3, hpz: 0.08, rfz: 0.22, rax: 0.2, lax: 0.0 }), 'out'),
    K_(0.45, G({ ...lie, rx: PI / 2 + 0.1, my: -0.36 }), 'in'),
    K_(0.6, G(lie), 'out'),
  ];
}

// 从车上跳下：空中收腿 → 落地深蹲缓冲 → 起身戒备
function exitKeys(mode) {
  const G = (o) => pose(mode, o);
  const air = { my: 0.55, hpy: -0.12, rfy: 0.22, lfy: 0.16, rfz: 0.12, lfz: -0.15, sx: -0.15, rax: 0.9, raz: 0.5 };
  const armsOut = mode === 'one' ? { lax: 0.9, laz: 0.6, le: 0.6 } : {};
  return [
    K_(0, G({ ...air, ...armsOut })),
    K_(0.1, G({ ...air, ...armsOut, my: 0.42 }), 'in'),
    K_(0.22, G({ ...armsOut, my: 0, hpy: -0.03, sx: -0.15, rax: 0.7, raz: 0.45 }), 'in'),
    K_(0.3, G({ ...(mode === 'one' ? { lax: 0.4, laz: 0.7, le: 0.6 } : {}), hpy: -0.38, sx: -0.5, nx: 0.35, rax: 0.5, raz: 0.5 }), 'out'),
    K_(0.5, G(), 'io'),
  ];
}
const EASE = {
  io: smooth,
  in: (u) => u * u,
  out: (u) => 1 - (1 - u) * (1 - u),
  lin: (u) => u,
};

function sampleKeys(keys, time, out) {
  const last = keys[keys.length - 1];
  if (time >= last.t) { Object.assign(out, last.p); return out; }
  if (time <= keys[0].t) { Object.assign(out, keys[0].p); return out; }
  let i = 1;
  while (i < keys.length && keys[i].t < time) i++;
  const a = keys[i - 1], b = keys[i];
  const u = EASE[b.e]((time - a.t) / Math.max(1e-6, b.t - a.t));
  for (const k of POSE_KEYS) out[k] = a.p[k] + (b.p[k] - a.p[k]) * u;
  // 枪口火光不插值：只在关键帧本身亮
  out.flash = (a.p.flash > 0 && time - a.t < 0.035) ? a.p.flash : (b.p.flash > 0 && b.t - time < 0.01 ? b.p.flash : 0);
  return out;
}

// 预先把每种握法的关键帧都展开好
const KEY_CACHE = {};
function keysFor(mode, state) {
  const id = mode + ':' + state;
  if (KEY_CACHE[id]) return KEY_CACHE[id];
  let k;
  switch (state) {
    case 'attack1': k = attackKeys(mode, 1); break;
    case 'attack2': k = attackKeys(mode, 2); break;
    case 'attack3': k = attackKeys(mode, 3); break;
    case 'skill': k = skillKeys(mode); break;
    case 'victory': k = victoryKeys(mode); break;
    case 'dodgeL': k = dodgeKeys(mode, 1); break;
    case 'dodgeR': k = dodgeKeys(mode, -1); break;
    case 'hit': k = hitKeys(mode); break;
    case 'down': k = downKeys(mode); break;
    case 'exit': k = exitKeys(mode); break;
    default: k = null;
  }
  KEY_CACHE[id] = k;
  return k;
}

// 循环动作：待机呼吸、跑动
function loopPose(mode, state, t, out) {
  Object.assign(out, pose(mode));
  if (state === 'run') {
    const f = 1.45;                     // 每秒步频周期
    const p = t * PI * 2 * f;
    const s = Math.sin(p), c = Math.cos(p);
    out.ik = 0;
    out.hpy = -0.06 + 0.045 * Math.abs(Math.cos(p));
    out.my = 0.025 * Math.abs(Math.cos(p));
    out.sx = -0.42;
    out.hx = -0.12;
    out.nx = 0.4;
    out.sy = (GUARD[mode].sy || 0) * 0.6 + 0.12 * s;
    out.ny = -out.sy;
    out.hy = -0.1 * s;
    out.rlx = 0.75 * s + 0.1; out.llx = -0.75 * s + 0.1;
    out.rk = 0.35 + 0.9 * Math.max(0, -Math.sin(p - 0.6)) + 0.25 * Math.max(0, s);
    out.lk = 0.35 + 0.9 * Math.max(0, Math.sin(p - 0.6)) + 0.25 * Math.max(0, -s);
    out.rf = -0.1 - 0.3 * Math.max(0, -s);
    out.lf = -0.1 - 0.3 * Math.max(0, s);
    out.rlz = 0.04; out.llz = 0.04;
    // 手臂摆动：单手武器右手抱在胸前，左手大幅摆
    if (mode === 'one') {
      out.rax = 0.5 - 0.45 * s; out.re = 1.45 + 0.15 * s; out.raz = 0.2;
      out.lax = 0.3 + 0.85 * s; out.le = 1.4 - 0.25 * s; out.laz = 0.15;
      Object.assign(out, D(0.35 - 0.1 * s, 0.85));
    } else {
      out.rax += -0.15 * s; out.re = GUARD[mode].re + 0.1;
    }
  } else {
    // 待机：呼吸起伏 + 轻微晃动重心
    const b = Math.sin(t * 2.1);
    out.sx += 0.018 * b;
    out.nx -= 0.012 * b;
    out.hpy += 0.008 * Math.sin(t * 2.1 + 0.6);
    out.rax += 0.02 * b;
    out.lax += 0.02 * b;
    out.sy += 0.03 * Math.sin(t * 0.7);
    out.hy += 0.02 * Math.sin(t * 0.5);
    if (mode === 'saw') out.spin = 0.15;
  }
  return out;
}

// =====================================================================
// 主入口
// =====================================================================
export function buildHero(THREE, { coat = 'cotton', weapon = 'crowbar' } = {}) {
  const J = buildSkeleton(THREE);
  const baseKit = makeKit(THREE);
  buildBaseBody(THREE, baseKit, J);

  const slots = {
    spine: J.spine, hips: J.hips, head: J.head,
    shR: J.R.sh, shL: J.L.sh, elR: J.R.el, elL: J.L.el,
    thR: J.RL.th, thL: J.LL.th, knR: J.RL.kn, knL: J.LL.kn,
  };
  const coatCache = {};
  const weaponCache = {};
  let curCoat = null, curWeapon = null, curCoatId = '', curWeaponId = '';
  let mode = 'one';

  function setGear(opts = {}) {
    const c = HERO_COATS.includes(opts.coat) ? opts.coat : (curCoatId || 'cotton');
    const w = HERO_WEAPONS.includes(opts.weapon) ? opts.weapon : (curWeaponId || 'crowbar');
    if (c !== curCoatId) {
      if (curCoat) for (const k in curCoat.parts) curCoat.parts[k].forEach((m) => m.removeFromParent());
      curCoat = coatCache[c] || (coatCache[c] = buildCoat(THREE, c));
      for (const k in curCoat.parts) curCoat.parts[k].forEach((m) => slots[k].add(m));
      curCoatId = c;
    }
    if (w !== curWeaponId) {
      if (curWeapon) curWeapon.group.removeFromParent();
      curWeapon = weaponCache[w] || (weaponCache[w] = buildWeapon(THREE, w));
      J.R.hand.add(curWeapon.group);
      curWeaponId = w;
      mode = curWeapon.mode;
    }
  }
  setGear({ coat, weapon });

  const P = { ...ZERO };
  const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), v4 = new THREE.Vector3();
  const vx = new THREE.Vector3(), vy = new THREE.Vector3(), vz = new THREE.Vector3();
  const m4 = new THREE.Matrix4();
  const inv = new THREE.Matrix4();

  // 腿部两段 IK：目标是脚踝在 body 空间的位置
  function legIK(L, side, fx, fy, fz, fp) {
    J.hips.updateMatrix();
    inv.copy(J.hips.matrix).invert();
    v1.set(fx, fy, fz).applyMatrix4(inv);                     // 髋空间
    v1.sub(L.th.position);
    const lat = Math.atan2(v1.x, -v1.y);                       // 侧摆
    const dy = -Math.sqrt(v1.x * v1.x + v1.y * v1.y), dz = v1.z;
    let d = Math.sqrt(dy * dy + dz * dz);
    d = clamp(d, 0.2, THIGH + SHIN - 0.002);
    const fwd = Math.atan2(-dz, -dy);                          // 朝前为正
    const a = Math.acos(clamp((THIGH * THIGH + d * d - SHIN * SHIN) / (2 * THIGH * d), -1, 1));
    const knee = PI - Math.acos(clamp((THIGH * THIGH + SHIN * SHIN - d * d) / (2 * THIGH * SHIN), -1, 1));
    const thighX = fwd + a;
    L.th.rotation.set(thighX, 0, lat);
    L.kn.rotation.x = -knee;
    L.an.rotation.x = -(thighX - knee) - J.hips.rotation.x - J.roll.rotation.x + fp;
    void side;
  }

  // 左臂两段 IK：手心抓到武器的第二握点
  function armIK(A, target) {
    J.spine.updateMatrixWorld(false);
    v1.copy(target);
    J.spine.worldToLocal(v1);                                  // 躯干空间
    const S = A.sh.position;
    v2.copy(v1).sub(S);
    const a = UPPER_ARM, b = FOREARM + HAND_C;
    let d = v2.length();
    d = clamp(d, 0.08, a + b - 0.002);
    v2.normalize();
    // 肘尖方向：向下、向外、略向后
    v3.set(-0.55, -1, 0.35).normalize();
    v3.addScaledVector(v2, -v3.dot(v2)).normalize();
    const cosA = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1);
    const A_ = Math.acos(cosA);
    const E = v4.copy(S).addScaledVector(v2, a * Math.cos(A_)).addScaledVector(v3, a * Math.sin(A_));
    const up = vy.copy(E).sub(S).normalize();                  // 上臂方向
    const H = v3.copy(S).addScaledVector(v2, d);
    const fo = vz.copy(H).sub(E).normalize();                  // 前臂方向
    const ang = Math.acos(clamp(up.dot(fo), -1, 1));
    // 构造上臂坐标系：-Y 沿上臂，-Z 指向前臂弯曲方向
    const yA = up.clone().negate();
    const perp = fo.clone().addScaledVector(up, -fo.dot(up));
    if (perp.lengthSq() < 1e-8) perp.set(0, 0, -1);
    const zA = perp.normalize().negate();
    vx.crossVectors(yA, zA).normalize();
    m4.makeBasis(vx, yA, zA);
    A.sh.quaternion.setFromRotationMatrix(m4);
    A.el.rotation.set(ang, 0, 0);
  }

  const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qc = new THREE.Quaternion();
  const mA = new THREE.Matrix4(), mB = new THREE.Matrix4();
  const wd = new THREE.Vector3(), wax = new THREE.Vector3(), we = new THREE.Vector3(), wc = new THREE.Vector3();
  const sA = new THREE.Vector3(), sE = new THREE.Vector3(), sC = new THREE.Vector3();
  function aimWeapon(W) {
    J.group.updateWorldMatrix(true, true);
    J.spine.getWorldQuaternion(qa);
    J.R.el.getWorldQuaternion(qb).invert();
    wd.set(P.wdx, P.wdy, P.wdz);
    if (wd.lengthSq() < 1e-6) return;
    wd.normalize().applyQuaternion(qa).applyQuaternion(qb);           // 目标方向（肘空间）
    wax.set(-Math.cos(P.wpl), Math.sin(P.wpl), 0).applyQuaternion(qa).applyQuaternion(qb);
    we.crossVectors(wax, wd);                                          // 刃口朝向 = 挥动方向
    we.addScaledVector(wd, -we.dot(wd));
    if (we.lengthSq() < 1e-6) we.set(0, -1, 0).applyQuaternion(qa).applyQuaternion(qb).addScaledVector(wd, -wd.y);
    we.normalize();
    wc.crossVectors(wd, we);
    // 武器自身的主轴（-Z）和刃口（-Y），经安装角换算到手腕空间
    qc.copy(W.group.quaternion);
    sA.set(0, 0, -1).applyQuaternion(qc);
    sE.set(0, -1, 0).applyQuaternion(qc);
    sC.crossVectors(sA, sE);
    mA.makeBasis(wd, we, wc);
    mB.makeBasis(sA, sE, sC).transpose();
    mA.multiply(mB);
    qc.setFromRotationMatrix(mA);
    if (P.aim < 0.999) J.R.wr.quaternion.slerp(qc, P.aim);
    else J.R.wr.quaternion.copy(qc);
  }

  function applyPose() {
    J.move.position.set(P.mx, P.my, P.mz);
    // 旋转中心高度可调：翻滚时抬到团身的球心，倒地时用默认高度
    J.roll.position.y = ROLL_Y + P.rpy;
    J.body.position.y = -(ROLL_Y + P.rpy);
    J.roll.rotation.set(P.rx, P.ry, P.rz);
    J.hips.position.set(P.hpx, HIP_Y + P.hpy, P.hpz);
    J.hips.rotation.set(P.hx, P.hy, P.hz);
    J.spine.rotation.set(P.sx, P.sy, P.sz);
    J.head.rotation.set(P.nx, P.ny, 0);
    J.R.sh.rotation.set(P.rax, P.ray, P.raz);
    J.R.el.rotation.set(P.re, 0, 0);
    J.R.wr.rotation.set(P.rwx, P.rwy, P.rwz);
    J.L.sh.rotation.set(P.lax, -P.lay, -P.laz);
    J.L.el.rotation.set(P.le, 0, 0);
    J.L.wr.rotation.set(P.lwx, -P.lwy, -P.lwz);
    // 腿：FK 值
    J.RL.th.rotation.set(P.rlx, 0, P.rlz); J.RL.kn.rotation.x = -P.rk; J.RL.an.rotation.x = P.rf;
    J.LL.th.rotation.set(P.llx, 0, -P.llz); J.LL.kn.rotation.x = -P.lk; J.LL.an.rotation.x = P.lf;
    if (P.ik > 0.001) {
      const fk = [J.RL.th.rotation.x, J.RL.th.rotation.z, J.RL.kn.rotation.x, J.RL.an.rotation.x,
        J.LL.th.rotation.x, J.LL.th.rotation.z, J.LL.kn.rotation.x, J.LL.an.rotation.x];
      legIK(J.RL, 1, P.rfx, P.rfy, P.rfz, P.rfp);
      legIK(J.LL, -1, P.lfx, P.lfy, P.lfz, P.lfp);
      if (P.ik < 0.999) {
        const w = P.ik;
        const mix = (o, k, f) => { o[k] = f + (o[k] - f) * w; };
        mix(J.RL.th.rotation, 'x', fk[0]); mix(J.RL.th.rotation, 'z', fk[1]); mix(J.RL.kn.rotation, 'x', fk[2]); mix(J.RL.an.rotation, 'x', fk[3]);
        mix(J.LL.th.rotation, 'x', fk[4]); mix(J.LL.th.rotation, 'z', fk[5]); mix(J.LL.kn.rotation, 'x', fk[6]); mix(J.LL.an.rotation, 'x', fk[7]);
      }
    }
  }

  const qFkSh = new THREE.Quaternion(), qFkEl = new THREE.Quaternion();
  function update(dt = 0, t = 0, state = 'idle', stateTime = 0) {
    const keys = keysFor(mode, state);
    if (keys) sampleKeys(keys, stateTime, P);
    else loopPose(mode, state, t, P);
    // 攻击、技能等状态叠加一点呼吸，避免定格时完全僵住
    if (keys && (state === 'down' || state === 'victory')) {
      const b = Math.sin(t * 2.1);
      P.sx += 0.012 * b;
      if (state === 'victory') P.rax += 0.03 * Math.sin(t * 3);
    }
    applyPose();
    const W = curWeapon;
    // 武器指向：按躯干空间里的目标方向反算手腕旋转，挥砍轨迹从背后也读得清
    if (W && P.aim > 0.001) aimWeapon(W);
    // 双手武器：左手 IK 抓第二握点
    if (W && W.fx.pump) W.fx.pump(P.pump);
    if (P.lik > 0.001 && W && W.group.userData.grip2) {
      // 按权重在 FK 左臂和 IK 左臂之间混合，松手/握回时不跳帧
      qFkSh.copy(J.L.sh.quaternion); qFkEl.copy(J.L.el.quaternion);
      J.group.updateWorldMatrix(true, true);
      W.group.userData.grip2.getWorldPosition(v1);
      armIK(J.L, v1.clone());
      if (P.lik < 0.999) {
        J.L.sh.quaternion.copy(qFkSh.slerp(J.L.sh.quaternion, P.lik));
        J.L.el.quaternion.copy(qFkEl.slerp(J.L.el.quaternion, P.lik));
      }
    }
    // 武器效果
    if (W) {
      let glow = P.glow;
      if (W.fx.spin) {
        // 链速（米/秒）：60 帧下每帧约走 0.3 个齿距，肉眼能看出在转
        const speed = state === 'idle' || state === 'run' ? 0 : Math.max(P.spin, state.startsWith('attack') ? 1 : 0) * 0.9;
        W.fx.spin(dt, speed);
        // 链锯攻击时机身震动
        if (speed > 0.5) W.group.position.y = 0.004 * Math.sin(t * 90);
        else W.group.position.y = 0;
      }
      if (W.fx.flash) W.fx.flash(P.flash);
      if (W.fx.tip) {
        // 电击棍：平时微闪，攻击命中段强闪
        const strike = state.startsWith('attack') ? Math.max(0, 1 - Math.abs(stateTime - 0.18) / 0.08) : 0;
        const flick = 0.75 + 0.25 * Math.sin(t * 37) * Math.sin(t * 13);
        W.fx.tip.emissiveIntensity = 2.2 * flick + strike * 5 + glow * 3;
        W.fx.haloBase = 0.25 * flick + strike * 0.75;
      }
      W.setGlow(glow);
    }
    if (curCoat && curCoat.tick) curCoat.tick(t, P.glow);
  }

  update(0, 0, 'idle', 0);

  return {
    group: J.group,
    setGear,
    update,
    joints: J,                                   // 给精细模型借用动作（heroGlb.js 把这些关节的朝向复制到真骨骼上）
    get weaponGroup() { return curWeapon ? curWeapon.group : null; },
    get coatParts() { return curCoat ? curCoat.parts : null; },
    get coat() { return curCoatId; },
    get weapon() { return curWeaponId; },
    dispose() {
      baseKit.dispose();
      Object.values(coatCache).forEach((c) => c.dispose());
      Object.values(weaponCache).forEach((w) => w.dispose());
    },
  };
}
