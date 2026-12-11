// 《这车我改定了 · 极寒前七天》下车打怪用的怪物与路边怪物商人模型（程序化低多边形 + 实时动画）
//
// 用法：
//   import { buildCreature, CREATURE_KINDS, CREATURE_INFO } from './creatureModels.js';
//   const c = buildCreature(THREE, 'bear');
//   scene.add(c.group);
//   每帧：c.update(dt, t, state, stateTime);
//
// 约定：
// - 本模块不自己 import three，所有函数第一个参数传入 THREE。
// - group 局部坐标：脚底 / 底部在 y=0，正面朝 +Z，左右居中。group 的位置、朝向、缩放归主程序；
//   扑、跳、倒地等动作全部做在内部子节点上。
// - 每个实例的材质独立（受击闪白只影响自己），模型里不放任何灯光（避免改变主场景灯数、触发着色器重编译），
//   发光一律用自发光材质 + 叠加光晕片。
// - state：idle / walk / windup / strike / recover / hit / die；商人另有 greet。未知状态按 idle 处理。
// - 姿态由「状态 + 进入状态后的秒数」算出目标值，再平滑过渡，所以状态可以任意跳转，die 之后回 idle 会完全复原。

export const CREATURE_KINDS = [
  'wolf', 'bear', 'raider', 'snowbot', 'spider', 'zombie', 'wraith', 'worm', 'mimic',
  'yeti_merchant', 'rat_doctor', 'scrap_bot', 'fog_pawn',
];

// height：总高（米，待机姿态），radius：碰撞半径（米），merchant：是否路边商人
export const CREATURE_INFO = {
  wolf:          { name: '霜皮冰狼',       height: 1.3,  radius: 0.75, merchant: false },
  bear:          { name: '白骨霜甲雪熊',   height: 2.6,  radius: 0.95, merchant: false },
  raider:        { name: '铁钩劫匪',       height: 1.86, radius: 0.45, merchant: false },
  snowbot:       { name: '暴走铲雪机甲',   height: 2.2,  radius: 0.95, merchant: false },
  spider:        { name: '旧世六足炮蛛',   height: 1.7,  radius: 1.15, merchant: false },
  zombie:        { name: '高架冻僵尸',     height: 1.82, radius: 0.42, merchant: false },
  wraith:        { name: '寒雾怨灵',       height: 2.3,  radius: 0.55, merchant: false },
  worm:          { name: '酸沼钻地冰蠕虫', height: 2.5,  radius: 0.9,  merchant: false },
  mimic:         { name: '宝箱怪',         height: 0.62, radius: 0.55, merchant: false },
  yeti_merchant: { name: '雪人杂货铺老板', height: 2.35, radius: 0.8,  merchant: true },
  rat_doctor:    { name: '鼠王药铺郎中',   height: 1.75, radius: 0.5,  merchant: true },
  scrap_bot:     { name: '废件摊机器人',   height: 1.9,  radius: 0.6,  merchant: true },
  fog_pawn:      { name: '雾中当铺掌柜',   height: 2.05, radius: 0.5,  merchant: true },
};

// 普通军用物资箱尺寸（宝箱怪闭合时与之完全一致）
export const SUPPLY_CRATE_SIZE = { w: 0.95, h: 0.62, d: 0.6 };

const PI = Math.PI;
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const ease = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const lerp = (a, b, k) => a + (b - a) * k;

// 可复现的伪随机（同一种怪每次长得一样）
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- 光晕贴图（所有实例共用一张） ----------
let glowTexCache = null;
function glowTexture(THREE) {
  if (glowTexCache) return glowTexCache;
  if (typeof document === 'undefined') return null;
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
  glowTexCache = new THREE.CanvasTexture(c);
  glowTexCache.colorSpace = THREE.SRGBColorSpace;
  return glowTexCache;
}

// 黄黑警示条贴图
let hazardTexCache = null;
function hazardTexture(THREE) {
  if (hazardTexCache) return hazardTexCache;
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 128; c.height = 32;
  const g = c.getContext('2d');
  g.fillStyle = '#d9a21b';
  g.fillRect(0, 0, 128, 32);
  g.fillStyle = '#16171a';
  for (let x = -32; x < 160; x += 32) {
    g.beginPath();
    g.moveTo(x, 32); g.lineTo(x + 16, 32); g.lineTo(x + 32, 0); g.lineTo(x + 16, 0);
    g.closePath(); g.fill();
  }
  hazardTexCache = new THREE.CanvasTexture(c);
  hazardTexCache.colorSpace = THREE.SRGBColorSpace;
  hazardTexCache.wrapS = THREE.RepeatWrapping;
  return hazardTexCache;
}

// ---------- 建模工具包（每个实例一份，材质登记在 mats 里供闪白使用） ----------
function makeKit(THREE) {
  const mats = [];
  const K = { THREE, mats };

  // 材质：o.r 粗糙度、o.m 金属度、o.e 自发光色、o.ei 自发光强度、o.glow 标记发光件
  K.mat = (color, o = {}) => {
    const m = new THREE.MeshStandardMaterial({
      color,
      roughness: o.r ?? 0.85,
      metalness: o.m ?? 0,
      flatShading: o.flat ?? true,
      emissive: o.e || '#000000',
      emissiveIntensity: o.ei ?? 1,
      transparent: !!o.transparent,
      opacity: o.opacity ?? 1,
      depthWrite: o.depthWrite ?? true,
      side: o.side ?? THREE.FrontSide,
      map: o.map || null,
      vertexColors: !!o.vc,
    });
    m.userData.noFlash = !!o.noFlash;
    m.userData.baseE = m.emissive.clone();
    m.userData.baseI = m.emissiveIntensity;
    m.userData.glow = !!o.glow;
    mats.push(m);
    return m;
  };

  K.node = (parent, x = 0, y = 0, z = 0) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    if (parent) parent.add(g);
    return g;
  };

  // 放一个网格：位置、旋转、缩放（缩放可给一个数或三个数）
  K.add = (parent, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    m.scale.set(sx, sy, sz);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  K.box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  K.sph = (r, ws = 10, hs = 8) => new THREE.SphereGeometry(r, ws, hs);
  K.cap = (r, len, cs = 3, rs = 8) => new THREE.CapsuleGeometry(r, len, cs, rs);
  K.cyl = (rt, rb, h, seg = 10, open = false) => new THREE.CylinderGeometry(rt, rb, h, seg, 1, open);
  K.cone = (r, h, seg = 6) => new THREE.ConeGeometry(r, h, seg);
  K.lathe = (pts, seg = 14) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);
  K.torus = (r, t, rs = 6, ts = 14, arc = PI * 2) => new THREE.TorusGeometry(r, t, rs, ts, arc);

  // 不规则肉块 / 毛团：二十面体按顶点位置做稳定扰动（同一顶点扰动一致，不会裂缝）
  K.lump = (detail = 1, jitter = 0.18, seed = 1) => {
    const geo = new THREE.IcosahedronGeometry(1, detail);
    const pos = geo.attributes.position;
    const r = rng(seed);
    const cache = new Map();
    for (let i = 0; i < pos.count; i++) {
      const key = `${pos.getX(i).toFixed(3)},${pos.getY(i).toFixed(3)},${pos.getZ(i).toFixed(3)}`;
      let f = cache.get(key);
      if (f === undefined) { f = 1 + (r() - 0.5) * jitter * 2; cache.set(key, f); }
      pos.setXYZ(i, pos.getX(i) * f, pos.getY(i) * f, pos.getZ(i) * f);
    }
    geo.computeVertexNormals();
    return geo;
  };

  // 发光点（眼睛、要害）：自发光小球 + 叠加光晕片；set(red, k) 控制变红程度与亮度
  K.glow = (parent, x, y, z, r, color, o = {}) => {
    const base = new THREE.Color(color);
    const red = new THREE.Color(o.red || '#ff2412');
    const m = K.mat(color, { e: color, ei: o.ei ?? 2.2, r: 0.3, glow: true, flat: false });
    const mesh = K.add(parent, o.geo || K.sph(r, 10, 8), m, x, y, z);
    mesh.castShadow = false;
    if (o.geo) mesh.scale.setScalar(r); // 自带几何体按单位半径建，这里缩到 r
    if (o.scale) mesh.scale.set(...o.scale);
    let sprite = null;
    const tex = glowTexture(THREE);
    if (tex && o.halo !== 0) {
      const sm = new THREE.SpriteMaterial({ map: tex, color, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.7 });
      sprite = new THREE.Sprite(sm);
      sprite.position.set(x, y, z + (o.haloZ ?? r * 0.6));
      const hs = (o.halo ?? 6) * r;
      sprite.scale.set(hs, hs, hs);
      sprite.userData.noBounds = true;
      sprite.userData.baseScale = hs;
      parent.add(sprite);
    }
    const tmp = new THREE.Color();
    const g = {
      mesh, mat: m, sprite,
      // red：0 本色 → 1 警示红；k：亮度倍数；vis：是否可见
      set(redK = 0, k = 1, vis = true) {
        tmp.copy(base).lerp(red, clamp01(redK));
        m.color.copy(tmp).multiplyScalar(0.35); // 底色压暗，亮度全靠自发光，避免被车灯照成一片白
        m.emissive.copy(tmp);
        m.userData.baseE.copy(tmp);
        m.emissiveIntensity = (o.ei ?? 2.2) * k;
        m.userData.baseI = m.emissiveIntensity;
        mesh.visible = vis;
        if (sprite) {
          sprite.visible = vis && k > 0.02;
          sprite.material.color.copy(tmp);
          sprite.material.opacity = Math.min(1, 0.55 * k);
          const s = sprite.userData.baseScale * (0.75 + 0.35 * Math.min(k, 3));
          sprite.scale.set(s, s, s);
        }
      },
    };
    return g;
  };

  return K;
}

// ---------- 通用状态机：目标姿态 → 平滑 → 应用；受击闪白；自动定高 ----------
const MONSTER_STATES = new Set(['idle', 'walk', 'windup', 'strike', 'recover', 'hit', 'die']);
const MERCHANT_STATES = new Set(['idle', 'greet']);

function phases(state, st, t) {
  const ph = { state, st, t, W: 0, S: 0, R: 0, H: 0, D: 0, G: 0, walk: 0, br: Math.sin(t * 1.7), trem: 0 };
  switch (state) {
    case 'walk': ph.walk = 1; break;
    case 'windup': ph.W = ease(st / 0.75); ph.trem = Math.sin(t * 47) * ease((st - 0.35) / 0.4); break;
    case 'strike': ph.S = ease(st / 0.12); break;
    case 'recover': ph.R = 1; ph.Rb = ease((st - 0.35) / 0.5); break; // Rb：硬直后半段慢慢缓回
    case 'hit': ph.H = st < 0.05 ? st / 0.05 : Math.max(0, 1 - (st - 0.05) / 0.2); break;
    case 'die': ph.D = ease(st / 1.1); ph.t = 0; ph.br = 0; break; // 冻结时间：倒地后不再呼吸、摆动
    case 'greet': ph.G = ease(st / 0.35) * (1 - ease((st - 2.2) / 0.5)); break;
    default: break;
  }
  ph.Rb = ph.Rb || 0;
  return ph;
}

function finish(THREE, K, o) {
  const { group, fitNode, defaults } = o;
  const P = { ...defaults };
  const T = { ...defaults };
  const allowed = o.merchant ? MERCHANT_STATES : MONSTER_STATES;
  const white = new THREE.Color(1, 1, 1);
  let first = true;
  let flashed = false;

  function update(dt, t, state, stateTime) {
    if (!allowed.has(state)) state = 'idle';
    dt = Math.max(0, Math.min(0.1, dt || 0));
    const st = Math.max(0, stateTime || 0);
    for (const k in defaults) T[k] = defaults[k];
    const ph = phases(state, st, t || 0);
    o.pose(T, ph);
    const rate = state === 'strike' ? 34 : state === 'hit' ? 30 : state === 'die' ? 10 : state === 'windup' ? 11 : 9;
    const a = first ? 1 : 1 - Math.exp(-dt * rate);
    for (const k in T) P[k] += (T[k] - P[k]) * a;
    o.apply(P, ph);
    // 受击闪白：进入 hit 的前 0.16 秒
    const f = state === 'hit' ? Math.max(0, 1 - st / 0.16) : 0;
    if (f > 0 || flashed) {
      for (const m of K.mats) {
        if (m.userData.noFlash) continue;
        m.emissive.copy(m.userData.baseE).lerp(white, f * 0.85);
        m.emissiveIntensity = m.userData.glow ? m.userData.baseI : Math.max(m.userData.baseI, f * 0.9);
      }
      flashed = f > 0;
    }
    first = false;
  }

  // 自动定高：按待机姿态量包围盒，缩放到声明高度，并让最低点落在 y=0
  update(0, 0, 'idle', 0);
  if (o.fit !== false && fitNode) {
    const box = measure(THREE, fitNode);
    const h = o.groundAt0 ? box.max.y : box.max.y - box.min.y;
    const s = h > 0 ? o.height / h : 1;
    fitNode.scale.setScalar(s);
    fitNode.position.y = o.groundAt0 ? 0 : -box.min.y * s;
    if (o.centerX) fitNode.position.x = -((box.min.x + box.max.x) / 2) * s;
    if (o.centerZ) fitNode.position.z = -((box.min.z + box.max.z) / 2) * s;
  }
  group.traverse((ob) => { if (ob.isMesh && ob.castShadow === undefined) ob.castShadow = true; });
  group.userData.creatureKind = o.kind;
  return { group, height: o.height, radius: o.radius, update, kind: o.kind };
}

// 只量网格（光晕片、雾团等标了 noBounds 的不算）
function measure(THREE, root) {
  root.updateWorldMatrix(true, true);
  const box = new THREE.Box3();
  const tmp = new THREE.Box3();
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const m = new THREE.Matrix4();
  root.traverse((ob) => {
    if (!ob.isMesh || !ob.visible || ob.userData.noBounds) return;
    let p = ob; let hidden = false;
    while (p && p !== root) { if (!p.visible || p.userData.noBounds) { hidden = true; break; } p = p.parent; }
    if (hidden) return;
    if (!ob.geometry.boundingBox) ob.geometry.computeBoundingBox();
    m.multiplyMatrices(inv, ob.matrixWorld);
    tmp.copy(ob.geometry.boundingBox).applyMatrix4(m);
    box.union(tmp);
  });
  // 换算回 root 父级坐标（root 当前是单位缩放、零位移）
  return box;
}

// =====================================================================
// 普通军用物资箱（宝箱怪的外壳，也可单独给主程序当路边物资箱用，保证两者一模一样）
// =====================================================================
const CRATE = { W: 0.95, H: 0.62, D: 0.6, END: 0.08, BODY_H: 0.47, T: 0.035 };

function buildCrateShell(K, parent) {
  const { W, H, D, END, BODY_H, T } = CRATE;
  const green = K.mat('#4b5a3a', { r: 0.78, m: 0.05 });
  const steel = K.mat('#2b2f33', { r: 0.45, m: 0.75 });
  const midW = W - END * 2;
  const LID_H = H - BODY_H;

  // 箱身：底板 + 前后壁（中段军绿）+ 两端深钢包边（整块端头），内部是空的
  const body = K.node(parent, 0, 0, 0);
  K.add(body, K.box(midW, T, D), green, 0, T / 2, 0);
  K.add(body, K.box(midW, BODY_H, T), green, 0, BODY_H / 2, D / 2 - T / 2);
  K.add(body, K.box(midW, BODY_H, T), green, 0, BODY_H / 2, -D / 2 + T / 2);
  K.add(body, K.box(END, BODY_H, D), steel, -W / 2 + END / 2, BODY_H / 2, 0);
  K.add(body, K.box(END, BODY_H, D), steel, W / 2 - END / 2, BODY_H / 2, 0);
  // 锁扣灯座与琥珀色小灯（正面中间，紧贴箱盖缝下方）
  K.add(body, K.box(0.1, 0.07, 0.018), steel, 0, BODY_H - 0.05, D / 2 + 0.009);
  const lampMat = K.mat('#ffb347', { e: '#ff9a1f', ei: 1.8, r: 0.25, glow: true, flat: false });
  const lamp = K.add(body, K.box(0.05, 0.032, 0.012), lampMat, 0, BODY_H - 0.05, D / 2 + 0.024);
  lamp.castShadow = false;

  // 箱盖：铰链在后上沿；顶板 + 前后裙边 + 两端钢包边，下面是空腔（张嘴时露出上颚）
  const lid = K.node(parent, 0, BODY_H, -D / 2);
  const lz = D / 2; // 盖内坐标以铰链为原点，盖中心在 z=+D/2
  K.add(lid, K.box(midW, T, D), green, 0, LID_H - T / 2, lz);
  K.add(lid, K.box(midW, LID_H, T), green, 0, LID_H / 2, lz + D / 2 - T / 2);
  K.add(lid, K.box(midW, LID_H, T), green, 0, LID_H / 2, lz - D / 2 + T / 2);
  K.add(lid, K.box(END, LID_H, D), steel, -W / 2 + END / 2, LID_H / 2, lz);
  K.add(lid, K.box(END, LID_H, D), steel, W / 2 - END / 2, LID_H / 2, lz);
  // 锁扣搭片（挂在盖前沿，向下压住灯座上沿）
  K.add(lid, K.box(0.045, 0.075, 0.008), steel, 0, 0.02, lz + D / 2 + 0.004);

  return { body, lid, lampMat, green, steel };
}

export function buildSupplyCrate(THREE) {
  const K = makeKit(THREE);
  const group = new THREE.Group();
  buildCrateShell(K, group);
  return group;
}

// =====================================================================
// 9. 宝箱怪
// =====================================================================
function buildMimic(THREE, K, kind) {
  const { W, D, BODY_H, T, END } = CRATE;
  const group = new THREE.Group();
  const mover = K.node(group);                 // 跳动、前扑位移
  const roll = K.node(mover, W / 2, 0, 0);     // 死亡时向右侧翻倒的支点（右下棱）
  const tilt = K.node(roll, -W / 2, 0, -D / 2); // 后仰支点（后下棱）
  const tiltF = K.node(tilt, 0, 0, D);           // 前倾支点（前下棱）：蓄力时后部抬起，张开的嘴正对玩家
  const crate = K.node(tiltF, 0, 0, -D / 2);
  const shell = buildCrateShell(K, crate);

  // —— 嘴里的东西：闭合时全部隐藏 ——
  const flesh = K.mat('#5c1518', { r: 0.45, e: '#2a0304', ei: 1 });
  const gum = K.mat('#7a2226', { r: 0.4 });
  const toothM = K.mat('#e3d6b8', { r: 0.5 });
  const inner = K.node(crate);
  const innerW = W - END * 2 - 0.01;
  const innerD = D - T * 2 - 0.01;
  // 口腔内衬与喉咙
  K.add(inner, K.box(innerW, 0.02, innerD), flesh, 0, BODY_H - 0.1, 0);
  K.add(inner, K.lump(1, 0.15, 91), flesh, 0, BODY_H - 0.16, -0.02, 0, 0, 0, innerW * 0.42, 0.12, innerD * 0.4);
  const throat = K.mat('#120203', { r: 1 });
  K.add(inner, K.sph(0.1, 10, 6), throat, 0, BODY_H - 0.085, -0.04, 0, 0, 0, 1.6, 0.25, 1.2);
  // 牙龈 + 下排牙（沿箱口一圈，朝上）
  const r = rng(9);
  const rimY = BODY_H - 0.035;
  const addRow = (parentN, y, dir, zFront, zBack, xHalf, toothLen) => {
    const pts = [];
    for (let i = 0; i < 9; i++) pts.push([-xHalf + (i + 0.5) * (xHalf * 2 / 9), zFront]);
    for (let i = 0; i < 8; i++) pts.push([-xHalf + (i + 0.5) * (xHalf * 2 / 8), zBack]);
    for (let i = 0; i < 4; i++) { const z = zBack + (i + 0.5) * ((zFront - zBack) / 4); pts.push([-xHalf, z]); pts.push([xHalf, z]); }
    for (const [x, z] of pts) {
      const len = toothLen * (0.65 + r() * 0.7);
      const tooth = K.add(parentN, K.cone(0.018 + r() * 0.01, len, 5), toothM, x, y + dir * len / 2, z, dir > 0 ? 0 : PI, 0, 0);
      tooth.rotation.z += (r() - 0.5) * 0.35;
      tooth.rotation.x += (r() - 0.5) * 0.35 + (z > 0 ? dir * 0.25 : -dir * 0.2);
    }
  };
  K.add(inner, K.box(innerW, 0.03, 0.04), gum, 0, rimY, D / 2 - T - 0.02);
  K.add(inner, K.box(innerW, 0.03, 0.04), gum, 0, rimY, -D / 2 + T + 0.02);
  addRow(inner, rimY + 0.01, 1, D / 2 - T - 0.025, -D / 2 + T + 0.025, innerW / 2 - 0.02, 0.085);
  // 上颚：贴在箱盖内侧，牙朝下
  const upper = K.node(shell.lid, 0, 0, D / 2);
  K.add(upper, K.box(innerW, 0.015, innerD), flesh, 0, CRATE.H - BODY_H - T - 0.008, 0);
  K.add(upper, K.box(innerW, 0.03, 0.04), gum, 0, 0.03, D / 2 - T - 0.02);
  addRow(upper, 0.02, -1, D / 2 - T - 0.025, -D / 2 + T + 0.03, innerW / 2 - 0.02, 0.08);
  // 眼睛：长在口腔后壁上，一大两小
  const eyeN = K.node(inner, 0, BODY_H - 0.06, -D / 2 + T + 0.05);
  const eyes = [
    K.glow(eyeN, -0.12, 0.02, 0, 0.032, '#ffc14a', { ei: 2.6, halo: 7 }),
    K.glow(eyeN, 0.12, 0.02, 0, 0.032, '#ffc14a', { ei: 2.6, halo: 7 }),
    K.glow(eyeN, -0.24, -0.01, 0.03, 0.018, '#ffc14a', { ei: 2.2, halo: 6 }),
    K.glow(eyeN, 0.22, 0.0, 0.03, 0.02, '#ffc14a', { ei: 2.2, halo: 6 }),
  ];
  for (const e of eyes) { e.mesh.scale.set(1, 0.7, 1); }
  // 舌头：6 节，从口腔前部伸出
  const tongueM = K.mat('#8c2a36', { r: 0.35, flat: false });
  const tongueRoot = K.node(inner, 0, BODY_H - 0.1, -0.05);
  const segs = [];
  let parentSeg = tongueRoot;
  for (let i = 0; i < 6; i++) {
    const n = K.node(parentSeg, 0, 0, i === 0 ? 0 : 0.11);
    const w = 0.1 - i * 0.011;
    K.add(n, K.cap(0.03, 0.08, 2, 8), tongueM, 0, 0, 0.055, PI / 2, 0, 0, w / 0.03 * 0.5, 1, 0.55);
    segs.push(n);
    parentSeg = n;
  }
  // 口腔里的冷光（叠加光晕，张嘴时从缝里透出）
  const mawGlow = K.glow(inner, 0, BODY_H - 0.08, 0, 0.02, '#ff7a2a', { ei: 0.5, halo: 18, haloZ: 0 });
  mawGlow.mesh.visible = false;

  const lampBase = new THREE.Color('#ff9a1f');
  const lampRed = new THREE.Color('#ff2010');
  const lampColor = new THREE.Color('#ffb347'); // 与普通物资箱的灯底色一致

  const defaults = { lid: 0, x: 0, hopY: 0, z: 0, tiltX: 0, lean: 0, rollZ: 0, tongue: 0, curl: 0, eye: 0, red: 0, lamp: 0, yaw: 0 };
  function pose(P, ph) {
    const { st, t } = ph;
    if (ph.walk) {
      const c = Math.abs(Math.sin(t * 5.5));
      P.hopY = c * 0.11;
      P.lid = 0.12 + c * 0.18;
      P.tiltX = -0.06 * c;
      P.eye = 0.7; P.tongue = 0.1;
      P.yaw = Math.sin(t * 2.75) * 0.06;
    }
    if (ph.W) {
      const W = ph.W;
      P.lid = 1.5 * W + ph.trem * 0.05;
      P.lean = 0.34 * W + ph.trem * 0.015;
      P.z = -0.12 * W;
      P.tongue = 0.85 * W;
      P.curl = 0.35 + Math.sin(t * 7) * 0.25;
      P.eye = 1 + W * 1.4;
      P.red = W;
      P.lamp = W;
    }
    if (ph.S) {
      const S = ph.S;
      P.z = 0.75 * S;
      P.hopY = 0.18 * Math.sin(Math.min(1, st / 0.3) * PI);
      P.lean = 0.3 * (1 - S) + 0.12;
      P.lid = 1.5 * (1 - ease(st / 0.2)) + 0.05;
      P.tongue = 0.6;
      P.curl = -0.2;
      P.eye = 2.4; P.red = 1; P.lamp = 1;
    }
    if (ph.R) {
      const back = ph.Rb;
      P.z = 0.75 * (1 - back);
      P.lean = 0.1 * (1 - back);
      P.lid = 0.75 + Math.sin(t * 3) * 0.06;
      P.tongue = 1.0 * (1 - back * 0.5);
      P.curl = 0.9; // 舌头耷拉到地上
      P.eye = 0.55; P.red = 0.2; P.lamp = 0.3;
    }
    if (ph.H) {
      P.lid = 0.45 * ph.H + 0.1;
      P.tiltX = -0.18 * ph.H;
      P.z = -0.06 * ph.H;
      P.yaw = Math.sin(st * 60) * 0.06 * ph.H;
      P.eye = 1.2; P.red = 0.5; P.tongue = 0.25;
    }
    if (ph.state === 'die') {
      const a = ease(st / 0.35);
      const b = ease((st - 0.25) / 0.75);
      P.lid = 1.2 * a + 0.75 * b; // 盖子松垮地掀开
      P.rollZ = -PI / 2 * b;
      P.x = -(CRATE.W / 2 + CRATE.H / 2) * b; // 侧翻后箱体中心回到原点
      P.tongue = 1.0;
      P.curl = 1.1;
      P.eye = Math.max(0, 1.2 * (1 - ease(st / 1.0)));
      P.red = 0.3;
      P.lamp = 0;
      P.hopY = 0.06 * Math.sin(a * PI);
    }
  }
  function apply(P, ph) {
    mover.position.set(P.x, P.hopY, P.z);
    mover.rotation.y = P.yaw;
    roll.rotation.z = P.rollZ;
    tilt.rotation.x = P.tiltX;
    tiltF.rotation.x = P.lean;
    shell.lid.rotation.x = -Math.max(0, P.lid);
    const open = P.lid > 0.03;
    inner.visible = open;
    upper.visible = open;
    for (const e of eyes) e.set(P.red, P.eye, open && P.eye > 0.02);
    mawGlow.set(P.red, 0.3 + P.lid * 0.5, false);
    if (mawGlow.sprite) mawGlow.sprite.visible = open;
    // 舌头：伸出长度 + 卷曲；死亡时（eye≈0）耷拉
    const ext = clamp01(P.tongue);
    for (let i = 0; i < segs.length; i++) {
      const s = segs[i];
      const on = i / (segs.length - 1) <= ext + 0.01;
      s.visible = on || i === 0;
      const wav = Math.sin(ph.t * 6 - i * 0.9) * 0.18 * (1 - Math.abs(P.curl) * 0.5);
      s.rotation.x = (i === 0 ? -0.6 * ext : 0) + P.curl * (0.32 + i * 0.03) + wav * ext;
      s.rotation.y = Math.sin(ph.t * 3.1 - i) * 0.12 * ext;
    }
    tongueRoot.position.z = -0.05 + ext * 0.12;
    tongueRoot.position.y = BODY_H - 0.1 + ext * 0.04;
    // 锁扣灯：待机琥珀色常亮；蓄力时变红并闪
    const lk = clamp01(P.lamp);
    shell.lampMat.emissive.copy(lampBase).lerp(lampRed, lk);
    shell.lampMat.color.copy(lampColor).lerp(lampRed, lk);
    shell.lampMat.userData.baseE.copy(shell.lampMat.emissive);
    shell.lampMat.emissiveIntensity = 1.8 + lk * (2 + Math.sin(ph.t * 30) * 1.5);
    shell.lampMat.userData.baseI = shell.lampMat.emissiveIntensity;
  }
  return finish(THREE, K, { kind, group, fitNode: null, fit: false, height: 0.62, radius: 0.55, defaults, pose, apply });
}

// =====================================================================
// 2. 白骨霜甲雪熊（直立，约 2.6 米）
// =====================================================================
function buildBear(THREE, K, kind) {
  const group = new THREE.Group();
  const fit = K.node(group);
  const fall = K.node(fit, 0, 0, -0.35);     // 倒地支点（脚后跟一线）
  const root = K.node(fall, 0, 0, 0.35);
  const fur = K.mat('#b3bcc2', { r: 0.95 });
  const furDark = K.mat('#7c8890', { r: 0.95 });
  const bone = K.mat('#c4b48e', { r: 0.6 });
  const boneDark = K.mat('#7d6f55', { r: 0.7 });
  const ice = K.mat('#9fd3ee', { r: 0.12, m: 0.1, e: '#1c5a7c', ei: 0.6, transparent: true, opacity: 0.82 });
  const skin = K.mat('#1b1d20', { r: 0.6 });
  const mouthM = K.mat('#3d0f12', { r: 0.6 });

  const hips = K.node(root, 0, 1.0, 0);
  K.add(hips, K.lump(1, 0.16, 11), fur, 0, 0, -0.05, 0, 0, 0, 0.55, 0.42, 0.46);

  // 腿
  const legs = [];
  for (const sx of [-1, 1]) {
    const leg = K.node(hips, sx * 0.34, -0.05, 0);
    K.add(leg, K.lump(1, 0.15, 12 + sx), fur, 0, -0.24, 0, 0, 0, 0, 0.27, 0.42, 0.31);
    const shin = K.node(leg, 0, -0.5, 0.04);
    K.add(shin, K.lump(1, 0.14, 14 + sx), furDark, 0, -0.16, 0, 0, 0, 0, 0.2, 0.3, 0.22);
    K.add(shin, K.lump(0, 0.1, 15 + sx), furDark, 0, -0.36, 0.08, 0, 0, 0, 0.21, 0.09, 0.3);
    for (let i = -1; i <= 1; i++) K.add(shin, K.cone(0.025, 0.13, 5), bone, i * 0.08, -0.4, 0.38, PI / 2 + 0.3, 0, 0);
    legs.push({ leg, shin });
  }

  // 躯干（前倾驼背）：桶状胸、窄腰、肩后隆起的肉峰
  const spine = K.node(hips, 0, 0.1, 0);
  K.add(spine, K.lump(1, 0.12, 22), furDark, 0, 0.24, 0.04, 0, 0, 0, 0.5, 0.42, 0.43);
  K.add(spine, K.lump(1, 0.14, 21), fur, 0, 0.72, 0.02, 0, 0, 0, 0.66, 0.6, 0.55);
  K.add(spine, K.lump(1, 0.16, 23), fur, 0, 1.06, -0.14, 0.2, 0, 0, 0.78, 0.5, 0.6);
  // 胸口裂开的霜核（要害，蓄力时变红）
  const chest = K.node(spine, 0, 0.8, 0.5);
  K.add(chest, K.torus(0.12, 0.045, 5, 9), boneDark, 0, 0, 0, 0, 0, 0.3, 1, 1.3, 1);
  const heart = K.glow(chest, 0, 0, 0.0, 0.09, '#7fe3ff', { geo: K.lump(0, 0.3, 31), ei: 1.4, halo: 5, haloZ: 0.1 });
  const heartShards = [];
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * PI * 2 + 0.4;
    heartShards.push(K.add(chest, K.cone(0.03, 0.16, 4), ice, Math.cos(a) * 0.12, Math.sin(a) * 0.15, 0.02, 0.5, 0, a - PI / 2));
  }
  // 白骨甲：大块肩甲 + 骨刺、两肋外露的骨板、脊背骨板
  for (const sx of [-1, 1]) {
    K.add(spine, K.lump(1, 0.2, 41 + sx), bone, sx * 0.52, 1.26, -0.04, 0.1, 0, sx * -0.5, 0.4, 0.13, 0.42);
    K.add(spine, K.lump(0, 0.2, 43 + sx), boneDark, sx * 0.7, 1.08, 0.02, 0, 0, sx * -1.0, 0.26, 0.08, 0.32);
    K.add(spine, K.cone(0.06, 0.5, 5), bone, sx * 0.6, 1.5, -0.1, -0.55, 0, sx * -0.7);
    K.add(spine, K.cone(0.045, 0.32, 5), bone, sx * 0.78, 1.32, 0.02, -0.2, 0, sx * -1.2);
    for (let i = 0; i < 3; i++) {
      K.add(spine, K.lump(0, 0.15, 47 + i + sx * 3), bone, sx * (0.6 - i * 0.03), 0.92 - i * 0.18, 0.08 - i * 0.02, 0, 0, sx * (0.35 + i * 0.1), 0.07, 0.2, 0.08);
    }
  }
  const plateY = [1.42, 1.18, 0.92, 0.66, 0.4];
  plateY.forEach((y, i) => {
    const z = -0.5 - Math.sin((y - 0.2) * 2.2) * 0.1;
    K.add(spine, K.lump(0, 0.2, 51 + i), bone, 0, y, z, -0.25, 0, 0, 0.3 - i * 0.03, 0.1, 0.2);
    K.add(spine, K.cone(0.05, 0.3 - i * 0.03, 5), boneDark, 0, y + 0.06, z - 0.14, -1.05, 0, 0);
  });
  // 冰甲：背上和肩上一簇长冰棱
  const ir = rng(61);
  for (let i = 0; i < 14; i++) {
    const sx = (ir() - 0.5) * 1.1;
    const y = 0.85 + ir() * 0.7;
    const len = 0.35 + ir() * 0.5;
    K.add(spine, K.cone(0.05 + ir() * 0.05, len, 5), ice, sx, y, -0.38 - ir() * 0.15, -0.7 - ir() * 0.55, 0, sx * -0.8);
  }
  // 毛簇：肩、肘、颈的乱毛，打破圆润轮廓
  const tuft = (parent, x, y, z, rx, rz, len = 0.2, m = fur) => K.add(parent, K.cone(0.07, len, 4), m, x, y, z, rx, 0, rz);
  for (const sx of [-1, 1]) {
    tuft(spine, sx * 0.62, 0.7, 0.05, 0.2, sx * -1.9, 0.24);
    tuft(spine, sx * 0.58, 0.5, -0.05, 0.4, sx * -2.1, 0.2, furDark);
    tuft(spine, sx * 0.4, 0.98, 0.42, 1.3, sx * -0.6, 0.2);
  }

  // 头：低垂在肉峰前方，长吻，戴一副兽骨面罩
  const neck = K.node(spine, 0, 1.12, 0.4);
  K.add(neck, K.lump(1, 0.14, 70), fur, 0, 0.0, 0.04, 0, 0, 0, 0.3, 0.28, 0.3);
  const head = K.node(neck, 0, -0.02, 0.26);
  K.add(head, K.lump(1, 0.12, 71), fur, 0, 0, 0, 0, 0, 0, 0.24, 0.21, 0.26);
  for (const sx of [-1, 1]) K.add(head, K.lump(0, 0.2, 77 + sx), fur, sx * 0.17, -0.06, -0.04, 0, 0, 0, 0.12, 0.15, 0.14);
  K.add(head, K.lump(1, 0.1, 72), furDark, 0, -0.07, 0.27, 0.08, 0, 0, 0.13, 0.11, 0.23);
  K.add(head, K.sph(0.045, 8, 6), skin, 0, -0.04, 0.48, 0, 0, 0, 1.3, 0.8, 0.8);
  // 骨面罩：额骨 + 鼻梁骨 + 向后掠的角
  K.add(head, K.lump(1, 0.1, 73), bone, 0, 0.1, 0.12, -0.12, 0, 0, 0.2, 0.08, 0.28);
  K.add(head, K.box(0.08, 0.05, 0.24), bone, 0, 0.03, 0.34, 0.2, 0, 0);
  K.add(head, K.cone(0.045, 0.3, 5), bone, -0.14, 0.16, -0.08, -1.1, 0, 0.45);
  K.add(head, K.cone(0.045, 0.3, 5), bone, 0.14, 0.16, -0.08, -1.1, 0, -0.45);
  const socket = K.mat('#0b0c0e', { r: 1 });
  for (const sx of [-1, 1]) {
    K.add(head, K.sph(0.045, 8, 6), socket, sx * 0.1, 0.045, 0.2, 0, 0, 0, 1.1, 0.7, 0.6);
    K.add(head, K.lump(0, 0.1, 75 + sx), furDark, sx * 0.16, 0.17, -0.12, 0, 0, 0, 0.06, 0.07, 0.04);
  }
  const eyes = [
    K.glow(head, -0.1, 0.045, 0.235, 0.024, '#8fe6ff', { ei: 3.2, halo: 7 }),
    K.glow(head, 0.1, 0.045, 0.235, 0.024, '#8fe6ff', { ei: 3.2, halo: 7 }),
  ];
  K.add(head, K.box(0.16, 0.05, 0.2), mouthM, 0, -0.14, 0.26);
  K.add(head, K.cone(0.022, 0.11, 4), bone, -0.065, -0.17, 0.4, PI, 0, 0);
  K.add(head, K.cone(0.022, 0.11, 4), bone, 0.065, -0.17, 0.4, PI, 0, 0);
  const jaw = K.node(head, 0, -0.13, 0.1);
  K.add(jaw, K.lump(1, 0.1, 76), furDark, 0, -0.04, 0.17, 0, 0, 0, 0.12, 0.055, 0.22);
  K.add(jaw, K.cone(0.02, 0.1, 4), bone, -0.06, 0.03, 0.32, 0, 0, 0);
  K.add(jaw, K.cone(0.02, 0.1, 4), bone, 0.06, 0.03, 0.32, 0, 0, 0);

  // 手臂（长、垂到膝盖）
  const arms = [];
  for (const sx of [-1, 1]) {
    const sh = K.node(spine, sx * 0.62, 1.12, 0.12);
    K.add(sh, K.lump(1, 0.15, 81 + sx), fur, 0, -0.32, 0, 0, 0, 0, 0.23, 0.42, 0.25);
    const el = K.node(sh, 0, -0.7, 0);
    K.add(el, K.lump(1, 0.14, 83 + sx), furDark, 0, -0.28, 0.02, 0, 0, 0, 0.19, 0.35, 0.21);
    K.add(el, K.lump(0, 0.2, 85 + sx), bone, sx * 0.08, -0.24, 0.06, 0, 0, sx * 0.3, 0.1, 0.24, 0.17); // 骨护臂
    const paw = K.node(el, 0, -0.62, 0.04);
    K.add(paw, K.lump(1, 0.12, 87 + sx), furDark, 0, -0.05, 0.04, 0, 0, 0, 0.19, 0.12, 0.21);
    for (let i = 0; i < 4; i++) {
      K.add(paw, K.cone(0.022, 0.2, 4), bone, (i - 1.5) * 0.075, -0.14, 0.2, PI * 0.78, 0, 0);
    }
    arms.push({ sh, el, paw, sx });
  }

  const defaults = { fallX: 0, fallZ: 0, rootY: 0, rootZ: 0, spineX: 0.22, spineZ: 0, spineY: 0, neckX: -0.05, jaw: 0.05,
    armX: 0.1, armZ: 0.12, armX2: 0.1, elbow: -0.2, elbow2: -0.2, legL: 0, legR: 0, kneeL: 0, kneeR: 0, heart: 0, heartK: 0.8, eyeR: 0, eyeK: 1 };
  function pose(P, ph) {
    const { st, t } = ph;
    P.spineX += ph.br * 0.025;
    P.neckX += Math.sin(t * 0.9) * 0.05;
    P.jaw += Math.max(0, ph.br) * 0.05;
    P.heartK = 0.8 + Math.sin(t * 2.2) * 0.2;
    if (ph.walk) {
      const w = t * 4.2;
      P.legL = Math.sin(w) * 0.42; P.legR = -Math.sin(w) * 0.42;
      P.kneeL = Math.max(0, Math.cos(w)) * 0.6; P.kneeR = Math.max(0, -Math.cos(w)) * 0.6;
      P.spineZ = Math.sin(w) * 0.07; P.spineY = Math.sin(w) * 0.1;
      P.armX = -Math.sin(w) * 0.35 + 0.1; P.armX2 = Math.sin(w) * 0.35 + 0.1;
      P.rootY = Math.abs(Math.cos(w)) * 0.05 - 0.03;
      P.spineX = 0.3;
    }
    if (ph.W) {
      const W = ph.W;
      P.spineX = lerp(0.22, -0.28, W);
      P.rootY = 0.06 * W;
      P.armX = P.armX2 = lerp(0.1, -2.55, W);
      P.armZ = lerp(0.12, 0.42, W);
      P.elbow = P.elbow2 = lerp(-0.2, -0.55, W);
      P.neckX = lerp(-0.05, -0.2, W);
      P.jaw = 0.8 * W;
      P.heart = W; P.heartK = 1 + 2.2 * W + Math.sin(t * 18) * 0.5 * W;
      P.eyeR = W; P.eyeK = 1 + 1.3 * W;
      P.kneeL = P.kneeR = 0.15 * W;
      P.spineZ = ph.trem * 0.025;
    }
    if (ph.S) {
      const S = ph.S;
      P.spineX = lerp(-0.28, 0.9, S);
      P.rootZ = 0.6 * S; P.rootY = -0.1 * S;
      P.armX = P.armX2 = lerp(-2.55, -0.75, S);
      P.armZ = 0.05;
      P.elbow = P.elbow2 = -0.15;
      P.neckX = -0.75; P.jaw = 0.85;
      P.legL = -0.35 * S; P.legR = 0.2 * S; P.kneeL = 0.6 * S; P.kneeR = 0.3 * S;
      P.heart = 1; P.heartK = 3; P.eyeR = 1; P.eyeK = 2.2;
    }
    if (ph.R) {
      const b = ph.Rb;
      P.spineX = lerp(0.78, 0.4, b);
      P.rootZ = 0.6 * (1 - b); P.rootY = -0.12 * (1 - b);
      P.armX = P.armX2 = lerp(-0.45, -0.1, b);
      P.armZ = 0.18;
      P.elbow = P.elbow2 = -0.35;
      P.neckX = lerp(-0.5, -0.2, b);
      P.jaw = 0.35 + Math.sin(t * 7) * 0.12; // 喘粗气
      P.legL = -0.3; P.kneeL = 0.55; P.legR = 0.1; P.kneeR = 0.3;
      P.heart = 0.15; P.heartK = 2.2 + Math.sin(t * 9) * 0.8; // 霜核暴露、狂闪：破绽
      P.eyeR = 0.1; P.eyeK = 0.6;
    }
    if (ph.H) {
      const H = ph.H;
      P.spineX = 0.22 - 0.3 * H;
      P.spineZ = Math.sin(st * 55) * 0.06 * H;
      P.neckX = -0.05 - 0.4 * H;
      P.jaw = 0.4 * H;
      P.rootZ = -0.08 * H;
      P.armZ = 0.12 + 0.25 * H;
    }
    if (ph.state === 'die') {
      const a = ease(st / 0.45);
      const b = ease((st - 0.25) / 0.85);
      P.rootY = -0.22 * a + 0.12 * b;
      P.kneeL = 0.9 * a * (1 - b * 0.7); P.kneeR = 0.7 * a * (1 - b * 0.7);
      P.legL = -0.4 * a * (1 - b); P.legR = -0.3 * a * (1 - b);
      P.spineX = lerp(0.5 * a, -0.1, b);
      P.fallX = -1.42 * b; P.fallZ = 0.22 * b;
      P.armX = lerp(0, -1.7, b); P.armX2 = lerp(0, -1.2, b);
      P.armZ = 0.5 * b; P.elbow = P.elbow2 = -0.1;
      P.neckX = -0.5 * b; P.jaw = 0.5;
      P.heart = 0; P.heartK = Math.max(0, 1 - ease(st / 0.9)) * 1.5;
      P.eyeK = Math.max(0, 1 - ease(st / 0.8));
    }
  }
  function apply(P, ph) {
    fall.rotation.set(P.fallX, 0, P.fallZ);
    root.position.set(0, P.rootY, 0.35 + P.rootZ);
    spine.rotation.set(P.spineX, P.spineY, P.spineZ);
    hips.rotation.y = -P.spineY * 0.4;
    neck.rotation.x = P.neckX;
    jaw.rotation.x = P.jaw;
    arms[0].sh.rotation.set(P.armX, 0, -P.armZ);
    arms[1].sh.rotation.set(P.armX2, 0, P.armZ);
    arms[0].el.rotation.x = P.elbow; arms[1].el.rotation.x = P.elbow2;
    arms[0].paw.rotation.x = arms[1].paw.rotation.x = -0.25;
    legs[0].leg.rotation.x = -P.legL; legs[1].leg.rotation.x = -P.legR;
    legs[0].shin.rotation.x = P.kneeL; legs[1].shin.rotation.x = P.kneeR;
    heart.set(P.heart, P.heartK, true);
    for (const e of eyes) e.set(P.eyeR, P.eyeK, P.eyeK > 0.02);
    for (const s of heartShards) s.scale.setScalar(1 + P.heart * 0.25);
  }
  return finish(THREE, K, { kind, group, fitNode: fit, height: 2.6, radius: 0.95, defaults, pose, apply });
}

// =====================================================================
// 人形骨架（劫匪、冻僵尸、商人共用）：只建关节节点和基础肢体，衣服装备由各模型往节点上挂
// =====================================================================
function humanRig(K, parent, o) {
  const thigh = o.thigh ?? 0.44, shin = o.shin ?? 0.44, torso = o.torso ?? 0.56;
  const upperLen = o.upper ?? 0.3, foreLen = o.fore ?? 0.28;
  const hipY = thigh + shin + 0.09;
  const r = { hipY };
  r.hips = K.node(parent, 0, hipY, 0);
  r.spine = K.node(r.hips, 0, 0.06, 0);
  r.chest = K.node(r.spine, 0, torso * 0.5, 0);
  r.neck = K.node(r.chest, 0, torso * 0.5, 0.0);
  r.head = K.node(r.neck, 0, 0.1, 0.02);
  const lr = o.limbR ?? 0.065;
  r.arms = [-1, 1].map((sx) => {
    const sh = K.node(r.chest, sx * (o.shoulderW ?? 0.22), torso * 0.4, 0);
    if (o.m.upper) K.add(sh, K.cap(lr, upperLen - lr, 2, 7), o.m.upper, 0, -upperLen / 2, 0);
    const el = K.node(sh, 0, -upperLen, 0);
    if (o.m.fore) K.add(el, K.cap(lr * 0.88, foreLen - lr, 2, 7), o.m.fore, 0, -foreLen / 2, 0);
    const hand = K.node(el, 0, -foreLen, 0);
    if (o.m.hand) K.add(hand, K.lump(0, 0.15, 5 + sx), o.m.hand, 0, -0.05, 0.01, 0, 0, 0, 0.05, 0.075, 0.04);
    return { sh, el, hand, sx };
  });
  r.legs = [-1, 1].map((sx) => {
    const hip = K.node(r.hips, sx * (o.hipW ?? 0.11), -0.02, 0);
    if (o.m.thigh) K.add(hip, K.cap(lr * 1.35, thigh - lr * 1.6, 2, 7), o.m.thigh, 0, -thigh / 2, 0);
    const knee = K.node(hip, 0, -thigh, 0);
    if (o.m.shin) K.add(knee, K.cap(lr * 1.1, shin - lr * 1.6, 2, 7), o.m.shin, 0, -shin / 2, 0);
    const foot = K.node(knee, 0, -shin, 0);
    if (o.m.boot) K.add(foot, K.box(0.12, 0.11, 0.27), o.m.boot, 0, -0.035, 0.05);
    return { hip, knee, foot, sx };
  });
  return r;
}

const HUMAN_DEFAULTS = {
  fallX: 0, fallZ: 0, rootY: 0, rootZ: 0, rootX: 0,
  spineX: 0, spineY: 0, spineZ: 0, neckX: 0, neckY: 0, neckZ: 0,
  shLX: 0.05, shLZ: 0.1, elL: -0.15, shRX: 0.05, shRZ: 0.1, elR: -0.15, wristL: 0, wristR: 0,
  legL: 0, kneeL: 0, legR: 0, kneeR: 0, legLZ: 0, legRZ: 0,
};

function applyHuman(r, P) {
  r.hips.position.set(P.rootX, r.hipY + P.rootY, P.rootZ);
  r.spine.rotation.set(P.spineX, P.spineY, P.spineZ);
  r.hips.rotation.y = -P.spineY * 0.3;
  r.neck.rotation.set(P.neckX, P.neckY, P.neckZ);
  const [aL, aR] = r.arms;
  aL.sh.rotation.set(P.shLX, 0, -P.shLZ);
  aR.sh.rotation.set(P.shRX, 0, P.shRZ);
  aL.el.rotation.x = P.elL; aR.el.rotation.x = P.elR;
  aL.hand.rotation.x = P.wristL; aR.hand.rotation.x = P.wristR;
  const [lL, lR] = r.legs;
  lL.hip.rotation.set(-P.legL, 0, -P.legLZ); lR.hip.rotation.set(-P.legR, 0, P.legRZ);
  lL.knee.rotation.x = P.kneeL; lR.knee.rotation.x = P.kneeR;
  lL.foot.rotation.x = P.legL - P.kneeL; lR.foot.rotation.x = P.legR - P.kneeR; // 脚掌尽量保持水平
}

// 通用走路：w 为相位，amp 为幅度
function humanWalk(P, w, amp = 1, stiff = 0) {
  P.legL = Math.sin(w) * 0.45 * amp; P.legR = -Math.sin(w) * 0.45 * amp;
  P.kneeL = Math.max(0, Math.cos(w)) * 0.7 * amp * (1 - stiff); P.kneeR = Math.max(0, -Math.cos(w)) * 0.7 * amp * (1 - stiff);
  P.shLX = -Math.sin(w) * 0.35 * amp; P.shRX = Math.sin(w) * 0.35 * amp;
  P.rootY = Math.abs(Math.cos(w)) * 0.035 - 0.02;
  P.spineY = Math.sin(w) * 0.08;
}

// =====================================================================
// 1. 霜皮冰狼（四足，体长约 2 米，抬头约 1.3 米）
// =====================================================================
function buildWolf(THREE, K, kind) {
  const group = new THREE.Group();
  const fit = K.node(group);
  const fall = K.node(fit, -0.3, 0, 0);
  const root = K.node(fall, 0.3, 0, 0);
  const fur = K.mat('#98a3aa', { r: 0.95 });
  const furLight = K.mat('#c2cbd1', { r: 0.95 });
  const furDark = K.mat('#56616a', { r: 0.95 });
  const ice = K.mat('#a6dcf3', { r: 0.12, m: 0.1, e: '#1c5a7c', ei: 0.7, transparent: true, opacity: 0.85 });
  const skin = K.mat('#141619', { r: 0.6 });
  const tooth = K.mat('#e6dccb', { r: 0.5 });
  const gum = K.mat('#4a1418', { r: 0.6 });

  const body = K.node(root, 0, 0.86, 0);
  K.add(body, K.lump(1, 0.18, 101), furLight, 0, -0.02, 0.32, 0, 0, 0, 0.34, 0.39, 0.46);
  K.add(body, K.lump(1, 0.16, 102), fur, 0, 0.0, -0.32, 0.1, 0, 0, 0.27, 0.3, 0.46);
  K.add(body, K.lump(1, 0.28, 103), fur, 0, 0.1, 0.5, -0.45, 0, 0, 0.3, 0.33, 0.3); // 颈部鬃毛
  for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) K.add(body, K.cone(0.07, 0.24, 4), fur, sx * 0.24, 0.12 - i * 0.12, 0.62, 0.9, 0, sx * -1.6);
  K.add(body, K.lump(1, 0.16, 104), furDark, 0, 0.2, 0.05, 0, 0, 0, 0.24, 0.16, 0.62); // 深色背脊
  // 背上竖起的毛刺与霜晶（蓄力时竖起）
  const hackles = K.node(body, 0, 0.26, 0);
  const hr = rng(105);
  for (let i = 0; i < 13; i++) {
    const z = 0.62 - i * 0.1;
    const sx = (hr() - 0.5) * 0.18;
    const m = i % 3 === 1 ? ice : furDark;
    K.add(hackles, K.cone(0.05, 0.2 + hr() * 0.16 + (i < 5 ? 0.08 : 0), 4), m, sx, 0.02 + (i < 6 ? 0.05 : 0), z, -0.55 - hr() * 0.3, 0, sx * 2);
  }
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 4; i++) K.add(body, K.cone(0.06, 0.22, 4), fur, sx * 0.3, -0.08 - i * 0.04, 0.45 - i * 0.18, 0.4, 0, sx * -2.2);
  }
  // 头
  const neck = K.node(body, 0, 0.2, 0.72);
  const head = K.node(neck, 0, 0.04, 0.16);
  head.scale.setScalar(1.22);
  K.add(head, K.lump(1, 0.12, 111), furLight, 0, 0, 0, 0, 0, 0, 0.17, 0.16, 0.2);
  K.add(head, K.lump(1, 0.08, 112), fur, 0, -0.05, 0.22, 0.1, 0, 0, 0.09, 0.08, 0.2);
  K.add(head, K.sph(0.035, 8, 6), skin, 0, -0.02, 0.41, 0, 0, 0, 1.2, 0.8, 1);
  for (const sx of [-1, 1]) {
    K.add(head, K.cone(0.055, 0.17, 4), furDark, sx * 0.09, 0.17, -0.06, -0.25, 0, sx * -0.25);
    K.add(head, K.lump(0, 0.2, 113 + sx), fur, sx * 0.14, -0.04, -0.04, 0, 0, 0, 0.08, 0.1, 0.12); // 腮毛
  }
  const eyes = [
    K.glow(head, -0.075, 0.045, 0.15, 0.022, '#7fe9ff', { ei: 3.5, halo: 8, scale: [1.3, 0.7, 1] }),
    K.glow(head, 0.075, 0.045, 0.15, 0.022, '#7fe9ff', { ei: 3.5, halo: 8, scale: [1.3, 0.7, 1] }),
  ];
  K.add(head, K.box(0.12, 0.03, 0.2), gum, 0, -0.1, 0.24);
  for (const sx of [-1, 1]) K.add(head, K.cone(0.016, 0.07, 4), tooth, sx * 0.05, -0.12, 0.33, PI, 0, 0);
  const jaw = K.node(head, 0, -0.1, 0.08);
  K.add(jaw, K.lump(0, 0.08, 115), fur, 0, -0.03, 0.15, 0, 0, 0, 0.07, 0.035, 0.17);
  for (const sx of [-1, 1]) K.add(jaw, K.cone(0.014, 0.06, 4), tooth, sx * 0.045, 0.015, 0.27);
  // 腿
  const legs = [];
  for (const [sx, fz, front] of [[-1, 0.42, 1], [1, 0.42, 1], [-1, -0.48, 0], [1, -0.48, 0]]) {
    const hip = K.node(body, sx * 0.19, -0.06, fz);
    K.add(hip, K.lump(1, 0.12, 121 + legs.length), front ? furLight : fur, 0, -0.17, 0, 0, 0, 0, 0.12, 0.26, 0.15);
    const knee = K.node(hip, 0, -0.38, front ? 0.0 : -0.06);
    K.add(knee, K.cap(0.06, 0.26, 2, 6), front ? furLight : fur, 0, -0.18, 0);
    const paw = K.node(knee, 0, -0.38, 0);
    K.add(paw, K.lump(0, 0.1, 125 + legs.length), furDark, 0, -0.02, 0.05, 0, 0, 0, 0.07, 0.045, 0.1);
    for (let i = -1; i <= 1; i++) K.add(paw, K.cone(0.01, 0.05, 3), tooth, i * 0.035, -0.04, 0.15, PI / 2, 0, 0);
    legs.push({ hip, knee, paw, front, sx });
  }
  // 尾巴
  const tail = K.node(body, 0, 0.12, -0.74);
  K.add(tail, K.lump(1, 0.25, 131), fur, 0, -0.1, -0.2, 0.9, 0, 0, 0.1, 0.32, 0.1);
  K.add(tail, K.cone(0.08, 0.22, 4), furLight, 0, -0.35, -0.38, -2.2, 0, 0);

  const defaults = { fallZ: 0, dieX: 0, rootY: 0, rootZ: 0, bodyX: 0, bodyZ: 0, neckX: 0.0, neckY: 0, jaw: 0.04, hack: 0,
    fl: 0, fr: 0, bl: 0, br: 0, fk: 0, bk: 0, flk: 0, frk: 0, blk: 0, brk: 0, tail: 0.3, eyeR: 0, eyeK: 1, legOut: 0 };
  function pose(P, ph) {
    const { st, t } = ph;
    P.bodyX += ph.br * 0.015;
    P.neckX += Math.sin(t * 0.8) * 0.05;
    P.tail += Math.sin(t * 1.3) * 0.08;
    P.neckY = Math.sin(t * 0.37) * 0.12;
    if (ph.walk) {
      const w = t * 7.5;
      P.fl = Math.sin(w) * 0.45; P.br = Math.sin(w) * 0.4;
      P.fr = -Math.sin(w) * 0.45; P.bl = -Math.sin(w) * 0.4;
      P.flk = Math.max(0, Math.cos(w)) * 0.7; P.brk = Math.max(0, Math.cos(w)) * 0.6;
      P.frk = Math.max(0, -Math.cos(w)) * 0.7; P.blk = Math.max(0, -Math.cos(w)) * 0.6;
      P.rootY = Math.abs(Math.sin(w)) * 0.05; P.neckX = 0.3; P.neckY = 0;
    }
    if (ph.W) {
      const W = ph.W;
      P.rootY = -0.2 * W; P.rootZ = -0.18 * W;
      P.bodyX = 0.12 * W + ph.trem * 0.02;
      P.fl = P.fr = 0.35 * W; P.flk = P.frk = 0.5 * W;
      P.bl = P.br = -0.2 * W; P.blk = P.brk = 0.8 * W;
      P.neckX = lerp(0.15, 0.35, W); P.neckY = 0;
      P.jaw = 0.5 * W; P.hack = W; P.tail = -0.2;
      P.eyeR = W; P.eyeK = 1 + 1.6 * W; P.legOut = 0.12 * W;
    }
    if (ph.S) {
      const S = ph.S;
      const arc = Math.sin(Math.min(1, st / 0.3) * PI);
      P.rootZ = 1.0 * S; P.rootY = 0.28 * arc;
      P.bodyX = -0.3 * S;
      P.fl = P.fr = -1.0 * S; P.flk = P.frk = 0.1;
      P.bl = P.br = 0.7 * S; P.blk = P.brk = 0.2;
      P.neckX = -0.1; P.jaw = 0.95; P.hack = 1; P.tail = 0.6;
      P.eyeR = 1; P.eyeK = 2.6;
    }
    if (ph.R) {
      const b = ph.Rb;
      P.rootZ = 1.0 * (1 - b); P.rootY = -0.1;
      P.bodyX = 0.18;
      P.fl = 0.3; P.fr = -0.1; P.flk = 0.3; P.frk = 0.2;
      P.bl = 0.15; P.br = -0.15; P.blk = 0.6; P.brk = 0.4;
      P.neckX = 0.6; P.jaw = 0.25 + Math.sin(t * 9) * 0.1; P.neckY = -0.3;
      P.eyeR = 0.1; P.eyeK = 0.6; P.tail = 0.9;
    }
    if (ph.H) {
      P.rootZ = -0.15 * ph.H; P.bodyZ = Math.sin(st * 60) * 0.08 * ph.H;
      P.neckX = -0.25 * ph.H; P.jaw = 0.4 * ph.H; P.neckY = 0.3 * ph.H;
    }
    if (ph.state === 'die') {
      const a = ease(st / 0.4), b = ease((st - 0.2) / 0.8);
      P.rootY = -0.12 * a;
      P.fallZ = 1.42 * b; P.dieX = 0.95 * b;
      P.fl = 0.4 * b; P.fr = 0.6 * b; P.bl = -0.3 * b; P.br = -0.5 * b;
      P.flk = P.frk = 0.4 * b; P.blk = P.brk = 0.3;
      P.neckX = lerp(0.3, -0.1, b); P.neckY = 0; P.jaw = 0.3; P.tail = 1.2;
      P.eyeK = Math.max(0, 1 - ease(st / 0.9));
    }
  }
  function apply(P) {
    fall.rotation.z = P.fallZ;
    fall.position.x = -0.3 + P.dieX;
    root.position.set(0.3, P.rootY, P.rootZ);
    body.rotation.set(P.bodyX, 0, P.bodyZ);
    neck.rotation.set(P.neckX, P.neckY, 0);
    jaw.rotation.x = P.jaw;
    hackles.scale.set(1, 1 + P.hack * 0.8, 1);
    tail.rotation.x = P.tail;
    const L = { fl: [P.fl, P.flk], fr: [P.fr, P.frk], bl: [P.bl, P.blk], br: [P.br, P.brk] };
    const keys = ['fl', 'fr', 'bl', 'br'];
    legs.forEach((l, i) => {
      const [sw, kn] = L[keys[i]];
      l.hip.rotation.set(-sw, 0, l.sx * P.legOut);
      l.knee.rotation.x = l.front ? -kn * 0.6 : kn;
      l.paw.rotation.x = sw - (l.front ? -kn * 0.6 : kn);
    });
    for (const e of eyes) e.set(P.eyeR, P.eyeK, P.eyeK > 0.02);
  }
  return finish(THREE, K, { kind, group, fitNode: fit, height: 1.3, radius: 0.75, defaults, pose, apply });
}

// =====================================================================
// 3. 铁钩劫匪（人形，破军大衣、防毒面具、钢管铁钩）
// =====================================================================
function buildRaider(THREE, K, kind) {
  const group = new THREE.Group();
  const fit = K.node(group);
  const fall = K.node(fit, 0, 0, -0.22); // 倒地支点在脚后跟后方：向后仰倒
  const root = K.node(fall, 0, 0, 0.22);
  const coat = K.mat('#46412f', { r: 0.92 });
  const coatDark = K.mat('#2f2c22', { r: 0.92 });
  const pants = K.mat('#2a2d31', { r: 0.9 });
  const boot = K.mat('#17181a', { r: 0.7 });
  const rubber = K.mat('#1d1f21', { r: 0.55 });
  const strap = K.mat('#3a2a1d', { r: 0.8 });
  const steel = K.mat('#5d6268', { r: 0.4, m: 0.85 });
  const rust = K.mat('#6a4a32', { r: 0.7, m: 0.5 });
  const furHat = K.mat('#4a3e32', { r: 1 });
  const glove = K.mat('#222', { r: 0.8 });
  const rig = humanRig(K, root, { m: { upper: coat, fore: coat, hand: glove, thigh: pants, shin: pants, boot }, shoulderW: 0.24, limbR: 0.07 });
  // 大衣躯干：宽肩、厚领子
  K.add(rig.spine, K.lump(1, 0.08, 201), coat, 0, 0.16, 0, 0, 0, 0, 0.22, 0.24, 0.15);
  K.add(rig.chest, K.lump(1, 0.08, 202), coat, 0, 0.12, 0, 0, 0, 0, 0.27, 0.24, 0.17);
  K.add(rig.chest, K.torus(0.14, 0.06, 6, 10), furHat, 0, 0.29, -0.01, PI / 2, 0, 0, 1, 1, 0.8); // 毛领
  // 大衣下摆：从腰垂到膝下，前襟开口
  const skirt = K.node(rig.hips, 0, 0.02, 0);
  K.add(skirt, K.cyl(0.21, 0.3, 0.62, 9, true), coat, 0, -0.31, 0, 0, 0, 0, 1, 1, 0.78).material.side = THREE.DoubleSide;
  K.add(rig.hips, K.box(0.46, 0.06, 0.3), strap, 0, 0.02, 0); // 腰带
  K.add(rig.hips, K.box(0.1, 0.12, 0.06), strap, 0.16, -0.04, 0.15);
  K.add(rig.chest, K.box(0.07, 0.62, 0.03), strap, 0, 0.0, 0.17, 0, 0, 0.75); // 斜挎子弹带
  K.add(rig.chest, K.box(0.07, 0.62, 0.03), strap, 0, 0.0, -0.17, 0, 0, -0.75);
  // 补丁、破口
  K.add(rig.chest, K.box(0.12, 0.1, 0.02), coatDark, -0.13, 0.02, 0.165, 0, 0, 0.2);
  // 肩甲：一侧焊了块铁皮
  K.add(rig.arms[0].sh, K.lump(0, 0.1, 205), rust, -0.02, -0.02, 0, 0, 0, 0.3, 0.12, 0.06, 0.13);
  // 头：毛皮护耳帽 + 防毒面具 + 两个滤罐
  const head = rig.head;
  K.add(head, K.lump(1, 0.06, 211), coatDark, 0, 0.06, 0, 0, 0, 0, 0.11, 0.13, 0.12);
  K.add(head, K.lump(1, 0.12, 212), furHat, 0, 0.14, -0.01, 0, 0, 0, 0.135, 0.08, 0.135);
  for (const sx of [-1, 1]) K.add(head, K.box(0.04, 0.13, 0.1), furHat, sx * 0.12, 0.05, -0.01, 0, 0, sx * 0.12);
  K.add(head, K.lump(1, 0.05, 213), rubber, 0, 0.04, 0.07, 0, 0, 0, 0.1, 0.1, 0.08);
  const lensRim = K.cyl(0.036, 0.036, 0.025, 10);
  const eyes = [];
  for (const sx of [-1, 1]) {
    K.add(head, lensRim, steel, sx * 0.048, 0.08, 0.135, PI / 2, 0, 0);
    eyes.push(K.glow(head, sx * 0.048, 0.08, 0.148, 0.028, '#ffb347', { ei: 1.6, halo: 6, scale: [1, 1, 0.3] }));
  }
  K.add(head, K.cyl(0.035, 0.03, 0.07, 8), rubber, 0, -0.01, 0.16, PI / 2 - 0.4, 0, 0);
  K.add(head, K.cyl(0.05, 0.05, 0.09, 10), steel, -0.08, -0.03, 0.13, PI / 2 - 0.3, 0.6, 0);
  K.add(head, K.cyl(0.05, 0.05, 0.09, 10), steel, 0.08, -0.03, 0.13, PI / 2 - 0.3, -0.6, 0);
  // 武器：右手钢管，末端焊铁钩
  const weapon = K.node(rig.arms[1].hand, 0, -0.05, 0.02);
  K.add(weapon, K.cyl(0.026, 0.026, 1.15, 8), steel, 0, 0.2, 0, 0, 0, 0);
  K.add(weapon, K.cyl(0.034, 0.034, 0.22, 8), strap, 0, -0.02, 0);
  const hook = K.node(weapon, 0, 0.76, 0);
  K.add(hook, K.torus(0.1, 0.022, 5, 10, PI * 1.25), rust, 0.1, 0.02, 0, 0, 0, -0.3);
  K.add(hook, K.cone(0.024, 0.09, 4), rust, 0.19, -0.06, 0, 0, 0, PI * 0.9);
  K.add(hook, K.box(0.06, 0.05, 0.06), steel, 0, 0, 0);

  const defaults = { ...HUMAN_DEFAULTS, eyeR: 0, eyeK: 1, weaponX: 0.3, weaponZ: 0 };
  function pose(P, ph) {
    const { st, t } = ph;
    // 待机：驼背、钢管斜垂在身侧
    P.spineX = 0.18 + ph.br * 0.02; P.neckX = -0.05 + Math.sin(t * 0.6) * 0.06;
    P.shRX = -0.15; P.shRZ = 0.14; P.elR = -0.35; P.weaponX = 2.25;
    P.shLX = 0.1; P.shLZ = 0.15; P.elL = -0.35;
    P.legL = 0.1; P.legR = -0.08; P.kneeL = 0.15; P.kneeR = 0.12; P.rootY = -0.03;
    P.neckY = Math.sin(t * 0.3) * 0.25;
    if (ph.walk) {
      humanWalk(P, t * 6.5, 1);
      P.shRX = -0.2 + Math.sin(t * 6.5) * 0.15; P.spineX = 0.22; P.neckY = 0; P.weaponX = 2.0;
    }
    if (ph.W) {
      const W = ph.W;
      P.spineX = lerp(0.18, -0.3, W); P.spineY = 0.45 * W; P.neckY = -0.35 * W; P.neckX = lerp(-0.05, 0.1, W);
      P.shRX = lerp(-0.25, -2.85, W); P.shRZ = lerp(0.18, 0.25, W); P.elR = lerp(-0.35, -1.0, W); P.weaponX = lerp(2.25, 1.25, W);
      P.shLX = lerp(0.1, -1.0, W); P.shLZ = 0.4 * W; P.elL = -0.8 * W;
      P.legL = 0.35 * W; P.kneeL = 0.35; P.legR = -0.3 * W; P.kneeR = 0.4 * W; P.rootY = -0.08 * W;
      P.eyeR = W; P.eyeK = 1 + 1.8 * W;
      P.spineZ = ph.trem * 0.02;
    }
    if (ph.S) {
      const S = ph.S;
      P.spineX = lerp(-0.3, 0.6, S); P.spineY = lerp(0.45, -0.2, S); P.neckX = -0.3; P.neckY = 0.15;
      P.shRX = lerp(-2.85, -0.55, S); P.shRZ = 0.1; P.elR = -0.15; P.weaponX = 1.45;
      P.shLX = 0.3; P.shLZ = 0.3; P.elL = -0.5;
      P.rootZ = 0.5 * S; P.legL = 0.7 * S; P.kneeL = 0.6 * S; P.legR = -0.4 * S; P.kneeR = 0.3; P.rootY = -0.15 * S;
      P.eyeR = 1; P.eyeK = 2.6;
    }
    if (ph.R) {
      const b = ph.Rb;
      P.spineX = lerp(0.65, 0.35, b); P.spineY = -0.15; P.neckX = 0.2; P.neckY = 0;
      P.shRX = -0.4; P.shRZ = 0.1; P.elR = -0.1; P.weaponX = 1.75;
      P.shLX = -0.3; P.shLZ = 0.2; P.elL = -1.2; // 左手撑着膝盖喘气
      P.rootZ = 0.5 * (1 - b); P.legL = 0.6; P.kneeL = 0.7; P.legR = -0.3; P.kneeR = 0.3; P.rootY = -0.13;
      P.eyeR = 0.1; P.eyeK = 0.5 + Math.sin(t * 8) * 0.2;
    }
    if (ph.H) {
      const H = ph.H;
      P.spineX = 0.18 - 0.4 * H; P.spineZ = Math.sin(st * 55) * 0.06 * H; P.neckX = -0.4 * H;
      P.rootZ = -0.1 * H; P.shLZ = 0.15 + 0.5 * H; P.shRZ = 0.18 + 0.3 * H;
    }
    if (ph.state === 'die') {
      const a = ease(st / 0.4), b = ease((st - 0.2) / 0.85);
      P.kneeL = 0.15 + 1.2 * a * (1 - b); P.kneeR = 0.12 + 1.0 * a * (1 - b);
      P.legL = 0.1 + 0.9 * a * (1 - b); P.legR = 0.8 * a * (1 - b);
      P.rootY = -0.35 * a * (1 - b) + 0.1 * b;
      P.fallX = -1.48 * b; P.spineX = lerp(0.3, -0.05, b);
      P.shLX = -2.3 * b; P.shRX = lerp(-0.15, -2.0, b); P.elR = -0.3; P.elL = -0.2;
      P.shLZ = 0.5 * b; P.shRZ = 0.4 * b; P.neckX = -0.3 * b; P.neckY = 0.6 * b; P.weaponX = 2.25 - 0.8 * b;
      P.eyeK = Math.max(0, 1 - ease(st / 0.8));
    }
  }
  function apply(P) {
    fall.rotation.set(P.fallX, 0, P.fallZ);
    applyHuman(rig, P);
    skirt.rotation.x = (P.legL + P.legR) * -0.25;
    weapon.rotation.set(P.weaponX, 0, P.weaponZ);
    for (const e of eyes) e.set(P.eyeR, P.eyeK, true);
  }
  return finish(THREE, K, { kind, group, fitNode: fit, height: 1.86, radius: 0.45, defaults, pose, apply });
}

// =====================================================================
// 6. 高架冻僵尸（冻僵的人形，结冰、动作僵硬）
// =====================================================================
function buildZombie(THREE, K, kind) {
  const group = new THREE.Group();
  const fit = K.node(group);
  const fall = K.node(fit, 0, 0, -0.2); // 倒地支点在脚后跟后方：向后拍倒
  const root = K.node(fall, 0, 0, 0.2);
  const skin = K.mat('#7a8a94', { r: 0.7 });
  const skinDark = K.mat('#4c5a64', { r: 0.8 });
  const jacket = K.mat('#3c4a58', { r: 0.9 });
  const vest = K.mat('#8a6a1e', { r: 0.85 }); // 褪色的施工反光背心
  const pants = K.mat('#2e3338', { r: 0.9 });
  const boot = K.mat('#1b1c1e', { r: 0.7 });
  const ice = K.mat('#bfe6f5', { r: 0.1, m: 0.1, e: '#2a6c8c', ei: 0.55, transparent: true, opacity: 0.8 });
  const rig = humanRig(K, root, { m: { upper: jacket, fore: skin, hand: skin, thigh: pants, shin: pants, boot }, shoulderW: 0.2, limbR: 0.068, torso: 0.54 });
  K.add(rig.spine, K.lump(1, 0.1, 301), jacket, 0, 0.15, 0, 0, 0, 0, 0.19, 0.22, 0.13);
  K.add(rig.chest, K.lump(1, 0.1, 302), jacket, 0, 0.1, 0, 0, 0, 0, 0.23, 0.22, 0.14);
  K.add(rig.chest, K.lump(1, 0.08, 303), vest, 0, 0.06, 0.005, 0, 0, 0, 0.235, 0.19, 0.15);
  K.add(rig.chest, K.torus(0.2, 0.018, 4, 12), K.mat('#8e9aa3', { r: 0.4, m: 0.3 }), 0, 0.0, 0.005, PI / 2, 0, 0, 1.12, 0.72, 1); // 反光条
  K.add(rig.chest, K.lump(0, 0.15, 304), skinDark, 0.09, -0.02, 0.14, 0, 0, 0, 0.07, 0.08, 0.03); // 撕破处露出的皮肉
  const rr = rng(305);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * PI * 2 + rr();
    K.add(rig.spine, K.cone(0.05, 0.18 + rr() * 0.14, 3), jacket, Math.sin(a) * 0.16, -0.08, Math.cos(a) * 0.11, PI, a, 0, 1, 1, 0.35);
  }
  // 头：歪着，下巴脱臼，结了冰壳
  const head = rig.head;
  K.add(head, K.lump(1, 0.12, 311), skin, 0, 0.06, 0, 0, 0, 0, 0.115, 0.135, 0.12);
  K.add(head, K.lump(0, 0.2, 312), skinDark, 0, 0.13, -0.02, 0, 0, 0, 0.1, 0.06, 0.1);
  K.add(head, K.sph(0.028, 6, 5), skinDark, -0.04, 0.07, 0.085);
  K.add(head, K.sph(0.028, 6, 5), skinDark, 0.04, 0.07, 0.085);
  const eyes = [
    K.glow(head, -0.04, 0.07, 0.1, 0.014, '#d6f4ff', { ei: 3, halo: 9 }),
    K.glow(head, 0.04, 0.07, 0.1, 0.014, '#d6f4ff', { ei: 3, halo: 9 }),
  ];
  const jaw = K.node(head, 0, 0.0, 0.03);
  K.add(jaw, K.lump(0, 0.15, 313), skinDark, 0, -0.03, 0.04, 0, 0, 0, 0.07, 0.04, 0.07);
  K.add(jaw, K.cone(0.012, 0.12, 4), ice, 0.02, -0.11, 0.07, PI, 0, 0); // 下巴挂的冰溜子
  // 冰壳与冰刺：右臂整条冻住、肩背冰棱
  const ir = rng(321);
  K.add(rig.arms[1].el, K.lump(1, 0.25, 322), ice, 0, -0.16, 0.01, 0, 0, 0, 0.1, 0.22, 0.1);
  K.add(rig.arms[1].sh, K.lump(0, 0.25, 323), ice, 0.02, -0.12, 0, 0, 0, 0, 0.1, 0.16, 0.1);
  for (let i = 0; i < 9; i++) {
    const sx = (ir() - 0.5) * 0.42;
    K.add(rig.chest, K.cone(0.03 + ir() * 0.025, 0.14 + ir() * 0.18, 4), ice, sx, 0.1 + ir() * 0.18, -0.12 - ir() * 0.05, -0.9 - ir() * 0.4, 0, sx * -2);
  }
  K.add(rig.chest, K.cone(0.05, 0.28, 4), ice, 0.22, 0.24, 0, 0, 0, -0.9);
  K.add(rig.chest, K.cone(0.04, 0.2, 4), ice, -0.2, 0.26, 0.02, 0.2, 0, 0.8);
  for (const a of rig.arms) for (let i = 0; i < 2; i++) K.add(a.el, K.cone(0.012, 0.1 + i * 0.04, 4), ice, (i - 0.5) * 0.04, -0.2 - i * 0.04, -0.04, PI, 0, 0);
  K.add(rig.legs[0].knee, K.lump(0, 0.25, 324), ice, 0, -0.08, 0.04, 0, 0, 0, 0.09, 0.14, 0.08);
  // 乱发、肩头积雪、宽松破裤腿：打破人台感
  const hair = K.mat('#1c2024', { r: 1 });
  const frost = K.mat('#dfe8ee', { r: 0.95 });
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * PI * 1.6 - PI * 0.3;
    K.add(head, K.cone(0.035, 0.12, 3), hair, Math.cos(a) * 0.09, 0.15, -Math.abs(Math.sin(a)) * 0.07 - 0.02, -0.9 - (i % 2) * 0.3, 0, Math.cos(a) * 0.8);
  }
  for (const sx of [-1, 1]) K.add(rig.chest, K.lump(0, 0.3, 330 + sx), frost, sx * 0.16, 0.27, -0.01, 0, 0, sx * -0.3, 0.1, 0.035, 0.1);
  K.add(head, K.lump(0, 0.3, 333), frost, 0.02, 0.18, -0.02, 0, 0, 0.2, 0.08, 0.025, 0.08);
  for (const l of rig.legs) {
    K.add(l.hip, K.lump(1, 0.12, 334 + l.sx), pants, 0, -0.18, 0, 0, 0, 0, 0.1, 0.22, 0.1);
    K.add(l.knee, K.lump(0, 0.2, 336 + l.sx), pants, 0, -0.32, 0.0, 0, 0, 0, 0.085, 0.1, 0.085);
  }
  K.add(rig.hips, K.lump(0, 0.25, 325), ice, -0.12, -0.06, 0.08, 0, 0, 0, 0.1, 0.08, 0.08);

  const defaults = { ...HUMAN_DEFAULTS, eyeR: 0, eyeK: 1, jaw: 0.25 };
  function pose(P, ph) {
    const { st, t } = ph;
    // 待机：一条胳膊冻成前伸的姿势，头歪，偶尔抽搐
    const twitch = Math.pow(Math.max(0, Math.sin(t * 0.9)), 30);
    P.spineX = 0.12; P.spineZ = 0.06; P.neckZ = 0.38 + twitch * 0.25; P.neckX = 0.1;
    P.shRX = -1.15; P.shRZ = 0.05; P.elR = -0.2; P.wristR = 0.3;
    P.shLX = 0.15; P.shLZ = 0.08; P.elL = -0.1;
    P.legL = 0.05; P.legR = -0.05;
    P.jaw = 0.3 + twitch * 0.2;
    if (ph.walk) {
      // 僵硬地拖着腿走：膝盖不弯，身体左右晃
      const w = t * 4.2;
      humanWalk(P, w, 0.6, 0.85);
      P.shRX = -1.15; P.shLX = 0.15 + Math.sin(w) * 0.1;
      P.spineZ = Math.sin(w) * 0.12; P.neckZ = 0.38 - Math.sin(w) * 0.1;
    }
    if (ph.W) {
      const W = ph.W;
      P.spineX = lerp(0.12, -0.22, W);
      P.shLX = P.shRX = lerp(-1.1, -2.6, W); P.shLZ = P.shRZ = 0.3 * W; P.elL = P.elR = -0.2; P.wristR = 0.6;
      P.neckX = lerp(0.1, -0.5, W); P.neckZ = 0.38 * (1 - W) + ph.trem * 0.08; P.jaw = 0.25 + 0.45 * W;
      P.spineZ = ph.trem * 0.05; P.spineY = ph.trem * 0.04;
      P.legL = 0.25 * W; P.legR = -0.2 * W;
      P.eyeR = W; P.eyeK = 1 + 2.2 * W;
    }
    if (ph.S) {
      const S = ph.S;
      P.spineX = lerp(-0.22, 0.65, S);
      P.shLX = P.shRX = lerp(-2.6, -1.0, S); P.shLZ = P.shRZ = 0.05; P.elL = P.elR = -0.1;
      P.neckX = -0.4; P.jaw = 0.8; P.rootZ = 0.55 * S; P.legL = 0.5 * S; P.legR = -0.3 * S; P.kneeL = 0.2;
      P.eyeR = 1; P.eyeK = 3;
    }
    if (ph.R) {
      const b = ph.Rb;
      P.spineX = lerp(0.85, 0.55, b); P.spineZ = 0.15;
      P.shLX = -0.4; P.shRX = -0.6; P.shLZ = 0.1; P.shRZ = 0.1; P.elL = P.elR = -0.05;
      P.neckX = 0.35; P.neckZ = 0.5; P.jaw = 0.5;
      P.rootZ = 0.55 * (1 - b); P.legL = 0.5; P.legR = -0.3; P.kneeL = 0.25; P.rootY = -0.03;
      P.eyeR = 0.2; P.eyeK = 0.5;
    }
    if (ph.H) {
      const H = ph.H;
      P.spineX = 0.12 - 0.35 * H; P.spineY = Math.sin(st * 70) * 0.08 * H; P.neckZ = 0.38 - 0.6 * H; P.rootZ = -0.08 * H;
    }
    if (ph.state === 'die') {
      // 整个人像一块冻硬的木板一样向后直挺挺拍倒
      const a = ease(st / 0.3), b = clamp01((st - 0.15) / 0.75);
      const fallK = b * b; // 越倒越快
      P.fallX = -1.5 * fallK;
      P.shLX = P.shRX = lerp(-1.1, -2.8, a); P.elL = P.elR = 0;
      P.neckX = -0.3; P.neckZ = 0.2; P.jaw = 0.5;
      P.spineX = 0.05; P.spineZ = 0;
      P.eyeK = Math.max(0, 1 - ease(st / 1.0));
    }
  }
  function apply(P) {
    fall.rotation.set(P.fallX, 0, P.fallZ);
    applyHuman(rig, P);
    jaw.rotation.x = P.jaw;
    for (const e of eyes) e.set(P.eyeR, P.eyeK, P.eyeK > 0.02);
  }
  return finish(THREE, K, { kind, group, fitNode: fit, height: 1.82, radius: 0.42, defaults, pose, apply });
}

// =====================================================================
// 7. 寒雾怨灵（漂浮、半透明长袍，下半身散成雾）
// =====================================================================
function buildWraith(THREE, K, kind) {
  const group = new THREE.Group();
  const fit = K.node(group);
  const root = K.node(fit, 0, 0.45, 0);
  const robeMats = [];
  const robeM = (op, col = '#8fa9be') => {
    const m = K.mat(col, { r: 0.6, e: '#2d5f80', ei: 0.9, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide, flat: true });
    m.userData.baseOp = op;
    robeMats.push(m);
    return m;
  };
  const robe = robeM(0.62);
  const robeFade = K.mat('#8fa9be', { r: 0.6, e: '#2d5f80', ei: 0.9, transparent: true, opacity: 0.75, depthWrite: false, side: THREE.DoubleSide, vc: true });
  robeFade.userData.baseOp = 0.75; robeMats.push(robeFade);
  const robeInner = robeM(0.85, '#1a2633');
  const boneM = K.mat('#7f8f9a', { r: 0.5, e: '#16303f', ei: 0.4, transparent: true, opacity: 0.9 });
  boneM.userData.baseOp = 0.9; robeMats.push(boneM);

  const body = K.node(root, 0, 0, 0);
  // 长袍：上身贴身，往下张开，再接两层越来越淡的雾裙
  const robePts = [[0.0, 1.62], [0.16, 1.58], [0.27, 1.45], [0.25, 1.2], [0.22, 0.95], [0.27, 0.7], [0.33, 0.45], [0.38, 0.2], [0.43, -0.05], [0.47, -0.25], [0.5, -0.45]];
  const robeGeo = K.lathe(robePts, 14);
  {
    // 顶点透明度：腰部以上不透明，往下逐渐散成雾；下摆再加一点不规则起伏
    const pos = robeGeo.attributes.position;
    const col = new Float32Array(pos.count * 4);
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const a = Math.pow(clamp01((y + 0.45) / 1.0), 1.6);
      col[i * 4] = col[i * 4 + 1] = col[i * 4 + 2] = 1; col[i * 4 + 3] = a;
      if (y < 0) { const ang = Math.atan2(pos.getZ(i), pos.getX(i)); pos.setY(i, y + Math.sin(ang * 5) * 0.05 * (-y)); }
    }
    robeGeo.setAttribute('color', new THREE.BufferAttribute(col, 4));
    robeGeo.computeVertexNormals();
  }
  K.add(body, robeGeo, robeFade, 0, 0, 0).castShadow = false; // 半透明长袍不投实心影子
  const tatters = [];
  // 兜帽与空洞的脸
  const neck = K.node(body, 0, 1.5, 0.04);
  const hood = K.node(neck, 0, 0, 0);
  K.add(hood, K.lathe([[0.02, 0.42], [0.15, 0.36], [0.2, 0.2], [0.19, 0.02], [0.15, -0.08]], 10), robe, 0, 0, -0.03, -0.25, 0, 0);
  K.add(hood, K.sph(0.13, 10, 8), robeInner, 0, 0.13, 0.02, 0, 0, 0, 1, 1.15, 0.9);
  K.add(hood, K.lump(0, 0.15, 402), boneM, 0, 0.1, 0.06, 0, 0, 0, 0.07, 0.085, 0.045); // 隐约的颅骨（缩在兜帽深处）
  const eyes = [
    K.glow(hood, -0.04, 0.13, 0.13, 0.018, '#b8f0ff', { ei: 4, halo: 12 }),
    K.glow(hood, 0.04, 0.13, 0.13, 0.018, '#b8f0ff', { ei: 4, halo: 12 }),
  ];
  // 胸口冷光（要害）
  const core = K.glow(body, 0, 1.12, 0.17, 0.05, '#9fe8ff', { ei: 2.5, halo: 14, geo: K.lump(0, 0.3, 403) });
  // 手臂：宽袖 + 骨爪
  const arms = [];
  for (const sx of [-1, 1]) {
    const sh = K.node(body, sx * 0.25, 1.42, 0);
    K.add(sh, K.cyl(0.07, 0.14, 0.55, 8, true), robe, 0, -0.28, 0);
    const el = K.node(sh, 0, -0.52, 0);
    K.add(el, K.cyl(0.1, 0.16, 0.38, 8, true), robe, 0, -0.17, 0);
    const hand = K.node(el, 0, -0.38, 0);
    K.add(hand, K.lump(0, 0.15, 405 + sx), boneM, 0, -0.03, 0, 0, 0, 0, 0.04, 0.05, 0.03);
    for (let i = 0; i < 4; i++) K.add(hand, K.cone(0.009, 0.16, 3), boneM, (i - 1.5) * 0.022, -0.13, 0.02, 0.15, 0, (i - 1.5) * 0.08);
    arms.push({ sh, el, hand, sx });
  }
  // 冷光晕：整个身体外面一层淡淡的叠加光
  const tex = glowTexture(THREE);
  let aura = null;
  if (tex) {
    aura = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: '#6fb6e0', blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.22 }));
    aura.scale.set(2.2, 2.8, 1);
    aura.position.set(0, 0.9, 0);
    aura.userData.noBounds = true;
    body.add(aura);
  }
  // 下方飘散的雾团
  const puffs = [];
  const pr = rng(411);
  for (let i = 0; tex && i < 12; i++) {
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: '#9db8cc', transparent: true, depthWrite: false, opacity: 0.3 }));
    m.userData.noBounds = true;
    body.add(m);
    puffs.push({ m, a: pr() * PI * 2, r: 0.1 + pr() * 0.3, sp: 0.18 + pr() * 0.22, off: pr(), s: 0.45 + pr() * 0.4 });
  }

  const defaults = { rise: 0, z: 0, lean: 0, fade: 1, flare: 1, armX: -0.35, armZ: 0.25, elbow: -0.6, hoodX: 0.15, eyeR: 0, eyeK: 1, coreK: 1 };
  function pose(P, ph) {
    const { st, t } = ph;
    P.rise = Math.sin(t * 1.4) * 0.08;
    P.armX += Math.sin(t * 1.1) * 0.08;
    P.lean = 0.08;
    P.coreK = 1 + Math.sin(t * 2.3) * 0.25;
    if (ph.walk) { P.lean = 0.3; P.armX = 0.2; P.armZ = 0.3; P.elbow = -0.2; P.flare = 1.1; }
    if (ph.W) {
      const W = ph.W;
      P.rise = 0.35 * W + Math.sin(t * 1.4) * 0.04; P.lean = lerp(0.08, -0.25, W); P.z = -0.15 * W;
      P.armX = lerp(-0.35, -2.2, W); P.armZ = lerp(0.25, 1.05, W); P.elbow = lerp(-0.6, -0.3, W);
      P.hoodX = lerp(0.15, -0.08, W); P.flare = 1 + 0.18 * W;
      P.eyeR = W; P.eyeK = 1 + 2 * W; P.coreK = 1 + 2.5 * W + ph.trem * 0.5;
    }
    if (ph.S) {
      const S = ph.S;
      P.z = 1.1 * S; P.rise = 0.1; P.lean = 0.55 * S;
      P.armX = lerp(-2.2, -1.5, S); P.armZ = 0.1; P.elbow = -0.05; P.hoodX = 0.1; P.flare = 1.3;
      P.eyeR = 1; P.eyeK = 3; P.coreK = 3;
    }
    if (ph.R) {
      const b = ph.Rb;
      P.z = 1.1 * (1 - b); P.rise = -0.12; P.lean = 0.35;
      P.armX = 0.15; P.armZ = 0.15; P.elbow = -0.1; P.hoodX = 0.5; P.flare = 0.85;
      P.fade = 0.55; P.eyeK = 0.4; P.coreK = 2.5 + Math.sin(t * 10) * 0.8; // 核心外露闪烁：破绽
    }
    if (ph.H) {
      P.fade = 1 - 0.6 * ph.H * (0.5 + 0.5 * Math.sin(st * 90)); P.lean = -0.3 * ph.H; P.z = -0.15 * ph.H;
    }
    if (ph.state === 'die') {
      const d = ease(st / 1.15);
      P.rise = 0.6 * d; P.fade = 1 - d; P.flare = 1 + 1.2 * d; P.armX = -1.2 * d; P.armZ = 0.8 * d; P.hoodX = -0.5 * d;
      P.eyeK = 1 - d; P.coreK = (1 - d) * 3;
    }
  }
  function apply(P, ph) {
    const t = ph.t;
    root.position.set(0, 0.45 + P.rise, P.z);
    body.rotation.x = P.lean;
    body.scale.set(P.flare, 1, P.flare);
    neck.rotation.x = P.hoodX;
    for (const a of arms) {
      a.sh.rotation.set(P.armX, 0, a.sx * P.armZ);
      a.el.rotation.x = P.elbow;
    }
    const f = clamp01(P.fade);
    for (const m of robeMats) m.opacity = m.userData.baseOp * f;
    body.visible = f > 0.01;
    for (const e of eyes) e.set(P.eyeR, P.eyeK * f, f > 0.01);
    core.set(P.eyeR, P.coreK * f, f > 0.01);
    if (aura) { aura.material.opacity = 0.22 * f * (0.8 + 0.2 * Math.sin(t * 2)); aura.visible = f > 0.01; }
    // 布条随风飘
    tatters.forEach((m, i) => { m.rotation.z = Math.sin(t * 2.2 + i) * 0.25; });
    // 雾团：从下摆往下、往外飘散并变淡，循环
    for (const p of puffs) {
      const k = (t * p.sp + p.off) % 1;
      const r = p.r + k * 0.35 * P.flare;
      p.m.position.set(Math.cos(p.a + t * 0.3) * r, 0.1 - k * 0.5, Math.sin(p.a + t * 0.3) * r);
      const s = p.s * (0.6 + k * 1.2) * P.flare;
      p.m.scale.set(s, s * 0.7, s);
      p.m.material.opacity = 0.32 * Math.sin(k * PI) * f;
      p.m.visible = f > 0.01;
    }
  }
  return finish(THREE, K, { kind, group, fitNode: fit, height: 2.3, radius: 0.55, defaults, pose, apply });
}

// =====================================================================
// 4. 暴走铲雪机甲（双足小机甲，前面一块铲刀，黄黑警示条，红色独眼）
// =====================================================================
function buildSnowbot(THREE, K, kind) {
  const group = new THREE.Group();
  const fit = K.node(group);
  const fall = K.node(fit, 0, 0, 0.6);
  const root = K.node(fall, 0, 0, -0.6);
  const paint = K.mat('#b88a1c', { r: 0.62, m: 0.35 });
  const paintDirty = K.mat('#7d6224', { r: 0.8, m: 0.3 });
  const dark = K.mat('#2a2d31', { r: 0.5, m: 0.7 });
  const steel = K.mat('#5c6267', { r: 0.35, m: 0.85 });
  const rubber = K.mat('#151618', { r: 0.8 });
  const htex = hazardTexture(THREE);
  const hazard = K.mat('#ffffff', { r: 0.6, m: 0.2, map: htex });
  const hazardLong = K.mat('#ffffff', { r: 0.6, m: 0.2, map: htex ? htex.clone() : null });
  if (hazardLong.map) { hazardLong.map.repeat.set(6, 1); hazardLong.map.wrapS = THREE.RepeatWrapping; hazardLong.map.needsUpdate = true; }
  if (hazard.map) { hazard.map = htex.clone(); hazard.map.repeat.set(3, 1); hazard.map.wrapS = THREE.RepeatWrapping; hazard.map.needsUpdate = true; }

  const hips = K.node(root, 0, 1.08, -0.05);
  // 腿：反关节机械腿
  const legs = [];
  for (const sx of [-1, 1]) {
    const hip = K.node(hips, sx * 0.5, 0, 0);
    K.add(hip, K.cyl(0.13, 0.13, 0.16, 10), dark, 0, 0, 0, 0, 0, PI / 2);
    K.add(hip, K.box(0.17, 0.56, 0.22), paint, 0, -0.28, 0);
    K.add(hip, K.box(0.19, 0.2, 0.24), paintDirty, 0, -0.12, 0.01);
    K.add(hip, K.cyl(0.035, 0.035, 0.5, 6), steel, sx * -0.11, -0.28, -0.1); // 液压杆
    const knee = K.node(hip, 0, -0.56, 0);
    K.add(knee, K.cyl(0.11, 0.11, 0.2, 10), dark, 0, 0, 0, 0, 0, PI / 2);
    K.add(knee, K.box(0.15, 0.6, 0.18), dark, 0, -0.3, 0);
    K.add(knee, K.box(0.16, 0.26, 0.2), paint, 0, -0.18, 0.02);
    const foot = K.node(knee, 0, -0.6, 0);
    K.add(foot, K.cyl(0.08, 0.08, 0.18, 8), dark, 0, 0, 0, 0, 0, PI / 2);
    K.add(foot, K.box(0.34, 0.08, 0.52), rubber, 0, -0.06, 0.08);
    K.add(foot, K.box(0.3, 0.1, 0.14), steel, 0, -0.04, 0.34, 0.3, 0, 0);
    legs.push({ hip, knee, foot, sx });
  }
  // 机身
  const body = K.node(hips, 0, 0.18, 0);
  K.add(body, K.box(1.0, 0.62, 0.86), paint, 0, 0.32, 0);
  K.add(body, K.box(1.03, 0.12, 0.89), hazardLong, 0, 0.08, 0);
  K.add(body, K.box(0.9, 0.08, 0.76), dark, 0, 0.67, 0);
  K.add(body, K.box(0.78, 0.3, 0.6), paintDirty, 0, 0.82, -0.1);
  for (const sx of [-1, 1]) {
    K.add(body, K.box(0.06, 0.4, 0.7), dark, sx * 0.53, 0.34, 0); // 侧装甲
    K.add(body, K.cyl(0.07, 0.07, 0.6, 8), dark, sx * 0.3, 1.15, -0.4); // 排气管
    K.add(body, K.cyl(0.1, 0.08, 0.06, 8), rubber, sx * 0.3, 1.46, -0.4);
  }
  const heat = [
    K.glow(body, -0.3, 1.5, -0.4, 0.05, '#ff7a2a', { ei: 0.6, halo: 8, haloZ: 0 }),
    K.glow(body, 0.3, 1.5, -0.4, 0.05, '#ff7a2a', { ei: 0.6, halo: 8, haloZ: 0 }),
  ];
  // 顶上的琥珀色警示灯
  const beacon = K.glow(body, -0.24, 1.02, 0.05, 0.07, '#ffae2a', { ei: 2.2, halo: 7, haloZ: 0, geo: K.sph(1, 10, 6), red: '#ffae2a' });
  K.add(body, K.cyl(0.08, 0.09, 0.05, 10), dark, -0.24, 0.97, 0.05);
  // 头：传感器舱 + 红色独眼
  const head = K.node(body, 0, 0.72, 0.36);
  K.add(head, K.box(0.42, 0.26, 0.3), dark, 0, 0.0, 0);
  K.add(head, K.box(0.46, 0.05, 0.34), paint, 0, 0.15, 0);
  K.add(head, K.cyl(0.095, 0.095, 0.08, 14), rubber, 0, 0, 0.16, PI / 2, 0, 0);
  const eye = K.glow(head, 0, 0, 0.2, 0.07, '#ff2a14', { ei: 2.2, halo: 9, scale: [1, 1, 0.35], red: '#ff5a3a' });
  // 铲刀：两根推臂 + 弧形刀板，推臂支点在机身前下方
  const arm = K.node(body, 0, 0.12, 0.42);
  for (const sx of [-1, 1]) {
    K.add(arm, K.box(0.1, 0.1, 0.5), dark, sx * 0.34, -0.25, 0.14, 0.75, 0, 0);
    K.add(arm, K.cyl(0.04, 0.04, 0.42, 6), steel, sx * 0.22, -0.2, 0.14, 0.95, 0, 0);
  }
  const blade = K.node(arm, 0, -0.58, 0.42);
  const bladeGeo = new THREE.CylinderGeometry(0.55, 0.55, 1.7, 14, 1, true, PI - 0.78, 1.56);
  const bm = K.add(blade, bladeGeo, paint, 0, 0, 0.55, 0, 0, PI / 2);
  bm.material = K.mat('#b88a1c', { r: 0.62, m: 0.35, side: THREE.DoubleSide });
  K.add(blade, K.box(1.72, 0.09, 0.05), hazard, 0, 0.38, 0.14, -0.25, 0, 0);
  K.add(blade, K.box(1.74, 0.06, 0.08), steel, 0, -0.39, 0.16, 0.3, 0, 0); // 刃口
  for (const x of [-0.6, -0.2, 0.2, 0.6]) K.add(blade, K.box(0.05, 0.62, 0.08), dark, x, 0, -0.08);
  for (const sx of [-1, 1]) K.add(blade, K.box(0.05, 0.78, 0.3), dark, sx * 0.86, 0, 0.05);

  const defaults = { fallX: 0, fallZ: 0, rootY: 0, rootZ: 0, bodyX: 0, bodyZ: 0, bodyY: 0, headX: 0, headY: 0, armX: 0, legL: 0, legR: 0,
    hipL: 0.45, hipR: 0.45, kneeL: -0.95, kneeR: -0.95, eyeK: 1, eyeR: 0, heat: 0.3, beacon: 1 };
  function pose(P, ph) {
    const { st, t } = ph;
    P.rootY = Math.sin(t * 31) * 0.004; // 发动机怠速抖动
    P.headY = Math.sin(t * 0.7) * 0.35 * Math.pow(Math.abs(Math.sin(t * 0.35)), 0.5);
    P.eyeK = 1 + Math.sin(t * 3) * 0.15;
    if (ph.walk) {
      const w = t * 5;
      P.hipL = 0.45 + Math.sin(w) * 0.35; P.hipR = 0.45 - Math.sin(w) * 0.35;
      P.kneeL = -0.95 - Math.max(0, Math.cos(w)) * 0.5; P.kneeR = -0.95 - Math.max(0, -Math.cos(w)) * 0.5;
      P.bodyZ = Math.sin(w) * 0.05; P.rootY = Math.abs(Math.sin(w)) * -0.05; P.headY = 0;
    }
    if (ph.W) {
      const W = ph.W;
      P.armX = -1.15 * W; P.bodyX = -0.16 * W; P.headX = 0.1 * W; P.headY = 0;
      P.hipL = P.hipR = 0.45 + 0.3 * W; P.kneeL = P.kneeR = -0.95 - 0.5 * W; P.rootY = -0.12 * W;
      P.eyeR = W; P.eyeK = 1 + 2.4 * W; P.heat = 0.3 + 2.2 * W; P.bodyZ = ph.trem * 0.015;
    }
    if (ph.S) {
      const S = ph.S;
      P.armX = lerp(-1.15, 0.28, S); P.bodyX = 0.3 * S; P.rootZ = 0.55 * S; P.rootY = -0.1;
      P.hipL = 0.9; P.kneeL = -1.2; P.hipR = 0.1; P.kneeR = -0.7;
      P.eyeR = 1; P.eyeK = 3.4; P.heat = 2.5;
    }
    if (ph.R) {
      const b = ph.Rb;
      P.armX = lerp(0.3, 0.05, b); P.bodyX = lerp(0.32, 0.1, b); P.rootZ = 0.55 * (1 - b); P.rootY = -0.14;
      P.headX = 0.35; P.hipL = 0.8; P.kneeL = -1.3; P.hipR = 0.6; P.kneeR = -1.2;
      P.eyeK = 0.3 + (Math.sin(t * 40) > 0.3 ? 0.8 : 0); P.heat = 1.4; // 独眼接触不良地闪：破绽
    }
    if (ph.H) {
      P.bodyX = -0.12 * ph.H; P.bodyZ = Math.sin(st * 70) * 0.06 * ph.H; P.rootZ = -0.08 * ph.H; P.headX = -0.3 * ph.H;
    }
    if (ph.state === 'die') {
      const a = ease(st / 0.5), b = ease((st - 0.3) / 0.8);
      P.hipL = 0.45 + 0.6 * a; P.kneeL = -0.95 - 0.9 * a; P.hipR = 0.45 + 0.9 * a; P.kneeR = -0.95 - 1.2 * a;
      P.rootY = -0.42 * a; P.armX = 0.35 * a; P.fallX = 0.38 * b; P.fallZ = -0.12 * b; P.headX = 0.5 * b; P.headY = 0.4 * b;
      P.eyeK = Math.max(0, 1 - ease(st / 0.6)) * (st < 0.6 && Math.sin(st * 60) > 0 ? 1.5 : 0.5); P.heat = 0.4 * (1 - b); P.beacon = 1 - a;
    }
  }
  function apply(P, ph) {
    fall.rotation.set(P.fallX, 0, P.fallZ);
    root.position.set(0, P.rootY, -0.6 + P.rootZ);
    body.rotation.set(P.bodyX, 0, P.bodyZ);
    head.rotation.set(P.headX, P.headY, 0);
    arm.rotation.x = P.armX;
    legs[0].hip.rotation.x = -P.hipL; legs[1].hip.rotation.x = -P.hipR;
    legs[0].knee.rotation.x = -P.kneeL; legs[1].knee.rotation.x = -P.kneeR;
    legs[0].foot.rotation.x = P.hipL + P.kneeL; legs[1].foot.rotation.x = P.hipR + P.kneeR;
    eye.set(P.eyeR, P.eyeK, true);
    for (const h of heat) h.set(0, P.heat, P.heat > 0.05);
    const blink = (Math.sin(ph.t * 6) > 0 ? 1 : 0.25) * P.beacon;
    beacon.set(0, 0.3 + blink * 1.4, true);
  }
  return finish(THREE, K, { kind, group, fitNode: fit, height: 2.2, radius: 0.95, defaults, pose, apply });
}

// =====================================================================
// 5. 旧世六足炮蛛（六条机械腿，背上一门小炮）
// =====================================================================
function buildSpider(THREE, K, kind) {
  const group = new THREE.Group();
  const fit = K.node(group);
  const root = K.node(fit, 0, 0, 0);
  const armor = K.mat('#4a5245', { r: 0.6, m: 0.55 });
  const armorDark = K.mat('#2d322c', { r: 0.6, m: 0.6 });
  const rust = K.mat('#6e4a30', { r: 0.8, m: 0.4 });
  const steel = K.mat('#6a7077', { r: 0.35, m: 0.85 });
  const black = K.mat('#121314', { r: 0.6, m: 0.4 });

  const body = K.node(root, 0, 0.95, 0);
  K.add(body, K.cyl(0.58, 0.5, 0.3, 6), armor, 0, 0, 0, 0, PI / 6, 0);
  K.add(body, K.cyl(0.5, 0.58, 0.08, 6), armorDark, 0, 0.18, 0, 0, PI / 6, 0);
  K.add(body, K.cone(0.5, 0.35, 6), armorDark, 0, -0.32, 0, PI, PI / 6, 0);
  K.add(body, K.box(0.5, 0.05, 0.3), rust, 0.1, 0.22, -0.25, 0, 0.3, 0);
  K.add(body, K.box(0.44, 0.24, 0.56), armor, 0, 0.0, -0.55); // 尾部动力舱
  K.add(body, K.box(0.36, 0.06, 0.46), rust, 0, 0.14, -0.58);
  for (let i = 0; i < 3; i++) K.add(body, K.box(0.4, 0.03, 0.05), black, 0, 0.05 - i * 0.06, -0.84); // 散热格栅
  // 头：传感器簇，三只红眼
  const head = K.node(body, 0, 0.02, 0.55);
  K.add(head, K.box(0.38, 0.2, 0.26), armorDark, 0, 0, 0);
  K.add(head, K.box(0.42, 0.06, 0.2), armor, 0, 0.12, -0.02);
  const eyes = [
    K.glow(head, 0, 0.02, 0.14, 0.05, '#ff3b1f', { ei: 2.2, halo: 8, scale: [1, 1, 0.4] }),
    K.glow(head, -0.12, -0.04, 0.135, 0.025, '#ff3b1f', { ei: 2.2, halo: 7, scale: [1, 1, 0.4] }),
    K.glow(head, 0.12, -0.04, 0.135, 0.025, '#ff3b1f', { ei: 2.2, halo: 7, scale: [1, 1, 0.4] }),
  ];
  for (const sx of [-1, 1]) K.add(head, K.box(0.04, 0.12, 0.14), steel, sx * 0.1, -0.15, 0.08, 0.4, 0, 0); // 口钳
  // 背炮
  const turret = K.node(body, 0, 0.22, -0.05);
  K.add(turret, K.cyl(0.24, 0.28, 0.16, 10), armorDark, 0, 0.08, 0);
  K.add(turret, K.box(0.36, 0.22, 0.42), armor, 0, 0.26, 0.02);
  K.add(turret, K.box(0.14, 0.2, 0.26), rust, 0.25, 0.24, -0.05); // 弹鼓
  const pitch = K.node(turret, 0, 0.28, 0.14);
  const slide = K.node(pitch, 0, 0, 0);
  K.add(slide, K.cyl(0.085, 0.085, 0.32, 10), armorDark, 0, 0, 0.12, PI / 2, 0, 0);
  K.add(slide, K.cyl(0.05, 0.05, 0.9, 10), steel, 0, 0, 0.6, PI / 2, 0, 0);
  K.add(slide, K.box(0.13, 0.1, 0.14), black, 0, 0, 1.05);
  const muzzle = K.glow(slide, 0, 0, 1.13, 0.04, '#ff8a2a', { ei: 0.4, halo: 9, red: '#ff2a10' });
  let flash = null;
  const tex = glowTexture(THREE);
  if (tex) {
    flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: '#ffc07a', blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 }));
    flash.position.set(0, 0, 1.3); flash.userData.noBounds = true;
    slide.add(flash);
  }
  // 六条腿：髋 → 大腿向外上翘 → 膝 → 小腿尖脚扎地
  const legs = [];
  const angles = [0.75, 1.57, 2.4, -0.75, -1.57, -2.4];
  angles.forEach((a, i) => {
    const yaw = K.node(body, Math.sin(a) * 0.46, 0, Math.cos(a) * 0.46);
    yaw.rotation.y = a;
    const femur = K.node(yaw, 0, 0, 0);
    K.add(femur, K.cyl(0.08, 0.08, 0.14, 8), armorDark, 0, 0, 0, 0, 0, PI / 2);
    K.add(femur, K.box(0.15, 0.16, 0.6), armor, 0, 0, 0.3);
    K.add(femur, K.box(0.17, 0.05, 0.3), rust, 0, 0.09, 0.32);
    K.add(femur, K.cyl(0.025, 0.025, 0.5, 6), steel, 0.07, 0.06, 0.28, PI / 2, 0, 0);
    const knee = K.node(femur, 0, 0, 0.6);
    K.add(knee, K.cyl(0.07, 0.07, 0.15, 8), armorDark, 0, 0, 0, 0, 0, PI / 2);
    K.add(knee, K.box(0.12, 0.13, 0.8), armorDark, 0, 0, 0.4);
    K.add(knee, K.cyl(0.03, 0.03, 0.6, 6), steel, 0, -0.08, 0.35, PI / 2, 0, 0);
    K.add(knee, K.cone(0.05, 0.6, 5), steel, 0, 0, 1.08, PI / 2, 0, 0);
    legs.push({ yaw, femur, knee, a, group: i % 2 === 0 ? (i < 3 ? 0 : 1) : (i < 3 ? 1 : 0) });
  });

  const defaults = { rootY: 0, rootZ: 0, bodyX: 0, bodyZ: 0, femur: -0.7, knee: 1.95, spread: 0, aim: 0.32, turretY: 0, recoil: 0, charge: 0.4, eyeR: 0, eyeK: 1, flash: 0, die: 0 };
  function pose(P, ph) {
    const { st, t } = ph;
    P.rootY = Math.sin(t * 1.6) * 0.02;
    P.turretY = Math.sin(t * 0.5) * 0.45;
    P.aim = 0.3 + Math.sin(t * 0.8) * 0.05;
    if (ph.walk) { P.turretY = 0; P.bodyZ = Math.sin(t * 7) * 0.03; }
    if (ph.W) {
      const W = ph.W;
      P.rootY = -0.2 * W; P.femur = -0.7 + 0.25 * W; P.knee = 1.95 + 0.15 * W; P.spread = 0.1 * W; P.bodyX = 0.06 * W;
      P.turretY = 0; P.aim = lerp(0.3, 0.06, W); P.charge = 0.4 + 3.2 * W + ph.trem * 0.6;
      P.eyeR = W; P.eyeK = 1 + 1.8 * W; P.bodyZ = ph.trem * 0.012;
    }
    if (ph.S) {
      const S = ph.S;
      P.rootY = -0.2; P.femur = -0.45; P.knee = 2.1; P.spread = 0.1; P.turretY = 0; P.aim = 0.18;
      P.recoil = 0.28 * S; P.rootZ = -0.18 * S; P.bodyX = -0.14 * S;
      P.flash = Math.max(0, 1 - st / 0.14); P.charge = 3.5 * Math.max(0, 1 - st / 0.25);
      P.eyeR = 1; P.eyeK = 2.6;
    }
    if (ph.R) {
      const b = ph.Rb;
      P.rootY = -0.12; P.femur = -0.55; P.knee = 2.05; P.turretY = 0; P.aim = lerp(0.18, 0.4, b);
      P.recoil = 0.2 * (1 - b); P.rootZ = -0.18 * (1 - b); P.bodyX = -0.05;
      P.charge = 1.2 + Math.sin(t * 12) * 0.3; P.eyeK = 0.5; // 炮管通红散热：破绽
    }
    if (ph.H) {
      P.bodyZ = Math.sin(st * 60) * 0.07 * ph.H; P.rootZ = -0.1 * ph.H; P.bodyX = -0.1 * ph.H;
    }
    if (ph.state === 'die') {
      const a = ease(st / 0.6), b = ease((st - 0.3) / 0.8);
      P.die = a; P.rootY = -0.55 * a; P.femur = -0.7 + 0.8 * a; P.knee = 1.95 - 0.9 * a; P.spread = 0.15 * a;
      P.bodyX = 0.12 * b; P.bodyZ = -0.15 * b; P.aim = lerp(0.3, -0.25, b); P.turretY = 0.4 * b;
      P.eyeK = Math.max(0, 1 - ease(st / 0.7)); P.charge = 0;
    }
  }
  function apply(P, ph) {
    const t = ph.t;
    root.position.set(0, P.rootY, P.rootZ);
    body.rotation.set(P.bodyX, 0, P.bodyZ);
    turret.rotation.y = P.turretY;
    pitch.rotation.x = -P.aim;
    slide.position.z = -P.recoil;
    muzzle.set(clamp01(P.charge / 3), P.charge, P.charge > 0.05);
    if (flash) { flash.material.opacity = P.flash; flash.visible = P.flash > 0.01; const s = 0.8 + P.flash * 1.4; flash.scale.set(s, s, s); }
    for (let i = 0; i < eyes.length; i++) eyes[i].set(P.eyeR, P.eyeK, P.eyeK > 0.02);
    const walking = ph.walk;
    for (const l of legs) {
      let lift = 0, swing = 0;
      if (walking) {
        const w = t * 7 + (l.group ? PI : 0);
        lift = Math.max(0, Math.sin(w)) * 0.3;
        swing = Math.cos(w) * 0.22;
      } else if (P.die < 0.01) {
        lift = Math.max(0, Math.sin(t * 0.9 + l.a * 3)) ** 8 * 0.12; // 偶尔挪一下脚
      }
      l.yaw.rotation.y = l.a + swing + Math.sign(l.a) * P.spread;
      l.femur.rotation.x = P.femur - lift;
      l.knee.rotation.x = P.knee + lift * 0.4;
    }
  }
  return finish(THREE, K, { kind, group, fitNode: fit, height: 1.7, radius: 1.15, defaults, pose, apply });
}

// =====================================================================
// 8. 酸沼钻地冰蠕虫（从地面钻出的大蠕虫，口器一圈牙）
// =====================================================================
function buildWorm(THREE, K, kind) {
  const group = new THREE.Group();
  const fit = K.node(group);
  const flesh = K.mat('#7a6762', { r: 0.5 });
  const fleshDark = K.mat('#3b2f30', { r: 0.6 });
  const ice = K.mat('#a9d6ea', { r: 0.15, m: 0.1, e: '#1d4d66', ei: 0.5, transparent: true, opacity: 0.85 });
  const acid = K.mat('#9bd13a', { r: 0.3, e: '#7fc21a', ei: 1.3, glow: true, flat: false });
  const tooth = K.mat('#e2dcc4', { r: 0.45 });
  const mud = K.mat('#34372f', { r: 0.95, noFlash: true });
  const snowM = K.mat('#cfd8e0', { r: 0.95, noFlash: true });
  const hole = K.mat('#050606', { r: 1, noFlash: true });
  const acidPool = K.mat('#9bd13a', { r: 0.3, e: '#7fc21a', ei: 1.0, flat: false, noFlash: true });

  // 地洞：一圈翻起的冰泥块，中间黑洞，边上一摊发光酸液
  const mound = K.node(fit, 0, 0, 0);
  const mr = rng(801);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * PI * 2 + mr() * 0.3;
    const rr = 0.62 + mr() * 0.12;
    K.add(mound, K.lump(0, 0.3, 802 + i), i % 3 === 0 ? snowM : mud, Math.cos(a) * rr, 0.06, Math.sin(a) * rr, mr(), mr(), mr(), 0.18 + mr() * 0.1, 0.1 + mr() * 0.1, 0.16 + mr() * 0.1);
  }
  K.add(mound, K.cyl(0.56, 0.6, 0.04, 16), hole, 0, 0.0, 0);
  const pud = K.add(mound, K.cyl(0.3, 0.3, 0.01, 12), acidPool, 0.55, 0.005, 0.55, 0, 0, 0, 1.3, 1, 0.7);
  pud.castShadow = false;

  // 身体：8 节，从地下往上，再朝前弯
  const root = K.node(fit, 0, -0.25, 0);
  const N = 8, L = 0.36;
  const segs = [];
  let parent = root;
  for (let i = 0; i < N; i++) {
    const n = K.node(parent, 0, i === 0 ? 0 : L, 0);
    const r0 = 0.44 - i * 0.012, r1 = 0.44 - (i + 1) * 0.012;
    // 每节中间鼓起，像一圈圈肉环
    K.add(n, K.lathe([[r0 * 0.92, 0], [r0 * 1.06, L * 0.3], [r0 * 1.08, L * 0.55], [r1 * 0.95, L]], 11), flesh, 0, 0, 0, 0, i * 0.4, 0);
    K.add(n, K.torus(r0 * 0.98, 0.045, 5, 12), fleshDark, 0, 0.01, 0, PI / 2, 0, 0);
    const band = K.add(n, K.torus(r0 * 0.93, 0.018, 4, 12), acid, 0, 0.055, 0, PI / 2, 0, 0);
    band.castShadow = false;
    // 背侧冰甲（背面朝 -z）
    if (i > 0) {
      K.add(n, K.lump(0, 0.2, 820 + i), ice, 0, L * 0.5, -r0 * 0.85, 0.3, 0, 0, r0 * 0.6, L * 0.42, 0.1);
      if (i % 2 === 0) K.add(n, K.cone(0.05, 0.28, 4), ice, 0, L * 0.6, -r0 * 1.05, -1.2, 0, 0);
    }
    segs.push(n);
    parent = n;
  }
  // 头：喇叭口，四瓣口器，内圈一圈牙，喉咙深处发光
  const head = K.node(parent, 0, L, 0);
  K.add(head, K.lathe([[0.32, 0.0], [0.36, 0.08], [0.42, 0.18], [0.44, 0.22]], 14), fleshDark, 0, 0, 0).material.side = THREE.DoubleSide;
  const throat = K.add(head, K.cyl(0.3, 0.3, 0.02, 14), hole, 0, 0.05, 0);
  throat.castShadow = false;
  const throatGlow = K.glow(head, 0, 0.08, 0, 0.12, '#8fe02a', { ei: 0.7, halo: 4, haloZ: 0, red: '#ff5a1a', scale: [1, 0.15, 1] });
  if (throatGlow.sprite) throatGlow.sprite.position.set(0, 0.22, 0);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * PI * 2;
    const tm = K.add(head, K.cone(0.03, 0.16, 4), tooth, Math.cos(a) * 0.3, 0.12, Math.sin(a) * 0.3);
    // 牙尖朝口内斜上
    tm.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-Math.cos(a), 0.9, -Math.sin(a)).normalize());
  }
  const petals = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * PI * 2 + PI / 4;
    const hinge = K.node(head, Math.cos(a) * 0.42, 0.2, Math.sin(a) * 0.42);
    hinge.rotation.y = -a + PI / 2;
    const flap = K.node(hinge, 0, 0, 0);
    // 尖瓣口器：底宽顶尖的厚甲片，内侧一排倒钩牙
    K.add(flap, K.cone(0.22, 0.5, 4), flesh, 0, 0.25, 0, 0, PI / 4, 0, 1, 1, 0.3);
    K.add(flap, K.cone(0.17, 0.4, 4), fleshDark, 0, 0.2, -0.035, 0, PI / 4, 0, 1, 1, 0.2);
    for (let j = 0; j < 3; j++) K.add(flap, K.cone(0.022, 0.11, 4), tooth, (j - 1) * 0.07, 0.12 + j % 2 * 0.1, -0.07, -PI / 2 - 0.3, 0, 0);
    petals.push(flap);
  }

  const REST = [-0.08, -0.06, 0.04, 0.14, 0.24, 0.32, 0.36, 0.3];
  const defaults = { rootY: 0, bend: 0, sway: 0, open: 0.25, glowK: 1, glowR: 0, sink: 0 };
  for (let i = 0; i < N; i++) defaults['b' + i] = REST[i];
  function pose(P, ph) {
    const { st, t } = ph;
    for (let i = 0; i < N; i++) P['b' + i] = REST[i] + Math.sin(t * 1.3 - i * 0.6) * 0.035;
    P.glowK = 0.8 + Math.sin(t * 2.1) * 0.2;
    P.sway = 1;
    P.open = 0.25 + Math.max(0, ph.br) * 0.12;
    if (ph.walk) { for (let i = 0; i < N; i++) P['b' + i] += Math.sin(t * 4 - i * 0.9) * 0.08; P.sway = 2; }
    if (ph.W) {
      const W = ph.W;
      for (let i = 0; i < N; i++) P['b' + i] = REST[i] - (i < 5 ? 0.1 : 0.02) * W + ph.trem * 0.01;
      P.rootY = 0.22 * W; P.open = lerp(0.25, 1.25, W); P.glowK = 1 + 3 * W; P.glowR = W; P.sway = 0.3;
    }
    if (ph.S) {
      const S = ph.S;
      for (let i = 0; i < N; i++) P['b' + i] = REST[i] + (i < 2 ? 0.05 : 0.2) * S;
      P.rootY = 0.15; P.open = st < 0.12 ? 1.3 : 0.1; P.glowK = 3.5; P.glowR = 1; P.sway = 0;
    }
    if (ph.R) {
      const b = ph.Rb;
      for (let i = 0; i < N; i++) P['b' + i] = REST[i] + (i < 2 ? 0.08 : 0.2) * (1 - b * 0.6);
      P.rootY = 0.05 * (1 - b); P.open = 0.6 + Math.sin(t * 6) * 0.1; P.glowK = 2 + Math.sin(t * 10) * 0.8; P.glowR = 0.2; P.sway = 0.2;
    }
    if (ph.H) {
      for (let i = 0; i < N; i++) P['b' + i] -= 0.06 * ph.H;
      P.open = 0.8 * ph.H + 0.2;
    }
    if (ph.state === 'die') {
      const a = ease(st / 0.6), b = ease((st - 0.3) / 0.8);
      for (let i = 0; i < N; i++) P['b' + i] = lerp(REST[i], i < 2 ? 0.25 : 0.24, a);
      P.sink = 0.95 * b; P.open = 0.9; P.glowK = Math.max(0, 1 - ease(st / 0.9)); P.sway = 0;
    }
  }
  function apply(P, ph) {
    const t = ph.t;
    root.position.y = -0.25 + P.rootY - P.sink;
    for (let i = 0; i < N; i++) {
      segs[i].rotation.x = P['b' + i];
      segs[i].rotation.z = Math.sin(t * 0.9 - i * 0.5) * 0.04 * P.sway;
    }
    for (const p of petals) p.rotation.x = P.open - 0.35; // 0 = 四瓣向内合拢，越大张得越开
    throatGlow.set(P.glowR, P.glowK, P.glowK > 0.02);
  }
  return finish(THREE, K, { kind, group, fitNode: fit, height: 2.5, radius: 0.9, defaults, pose, apply, groundAt0: true });
}

// =====================================================================
// 商人公用：打招呼时的通用身体动作（微微欠身、歪头）
// =====================================================================
function merchantBase(P, ph) {
  P.spineX += ph.br * 0.015;
  P.neckY = Math.sin(ph.t * 0.4) * 0.25 * (1 - ph.G);
  P.neckX += Math.sin(ph.t * 0.7) * 0.03;
  if (ph.G) { P.spineX += 0.12 * ph.G; P.neckZ = 0.15 * ph.G; P.neckX += 0.05 * ph.G; }
}

// =====================================================================
// 10. 雪人杂货铺老板（毛茸茸大雪人，围着皮围裙）
// =====================================================================
function buildYetiMerchant(THREE, K, kind) {
  const group = new THREE.Group();
  const fit = K.node(group);
  const fur = K.mat('#c3cbd2', { r: 1 });
  const furShade = K.mat('#8f9ba5', { r: 1 });
  const face = K.mat('#4a5562', { r: 0.7 });
  const apron = K.mat('#6b4a30', { r: 0.75 });
  const apronDark = K.mat('#47301f', { r: 0.8 });
  const brass = K.mat('#b08a3e', { r: 0.35, m: 0.85 });
  const rig = humanRig(K, fit, { m: { upper: fur, fore: fur, thigh: fur, shin: furShade }, thigh: 0.4, shin: 0.34, torso: 0.72, shoulderW: 0.44, limbR: 0.13, upper: 0.42, fore: 0.4 });
  K.add(rig.spine, K.lump(1, 0.16, 901), fur, 0, 0.22, 0.04, 0, 0, 0, 0.46, 0.46, 0.4);
  K.add(rig.chest, K.lump(1, 0.18, 902), fur, 0, 0.18, -0.03, 0, 0, 0, 0.56, 0.42, 0.42);
  K.add(rig.chest, K.lump(1, 0.2, 903), furShade, 0, 0.36, -0.15, 0, 0, 0, 0.42, 0.25, 0.3);
  for (const sx of [-1, 1]) {
    K.add(rig.legs[sx < 0 ? 0 : 1].foot, K.lump(1, 0.15, 904 + sx), furShade, 0, -0.02, 0.07, 0, 0, 0, 0.17, 0.09, 0.24);
    const hand = rig.arms[sx < 0 ? 0 : 1].hand;
    K.add(hand, K.lump(1, 0.12, 906 + sx), face, 0, -0.08, 0.02, 0, 0, 0, 0.1, 0.13, 0.08);
  }
  // 满身乱毛
  const fr = rng(911);
  const tuftOn = (node, n, rx, ry, rz, y0, y1, m = fur) => {
    for (let i = 0; i < n; i++) {
      const a = fr() * PI * 2;
      const y = y0 + fr() * (y1 - y0);
      const c = K.add(node, K.cone(0.07 + fr() * 0.04, 0.2 + fr() * 0.15, 4), m, Math.cos(a) * rx, y, Math.sin(a) * rz + ry, 0, 0, 0);
      c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(Math.cos(a), -0.35 - fr() * 0.4, Math.sin(a)).normalize());
    }
  };
  tuftOn(rig.spine, 12, 0.42, 0, 0.36, -0.05, 0.4);
  tuftOn(rig.chest, 10, 0.5, -0.03, 0.38, 0.05, 0.4);
  for (const a of rig.arms) { tuftOn(a.sh, 5, 0.12, 0, 0.12, -0.4, -0.05); tuftOn(a.el, 5, 0.11, 0, 0.11, -0.36, -0.05); }
  for (const l of rig.legs) tuftOn(l.knee, 5, 0.13, 0, 0.13, -0.3, 0.0, furShade);
  // 头：大毛脑袋、深色面孔、浓眉
  const head = rig.head;
  K.add(head, K.lump(1, 0.18, 921), fur, 0, 0.12, -0.02, 0, 0, 0, 0.25, 0.27, 0.24);
  tuftOn(head, 9, 0.2, -0.02, 0.2, 0.1, 0.32);
  K.add(head, K.lump(1, 0.08, 922), face, 0, 0.08, 0.17, 0, 0, 0, 0.15, 0.14, 0.08);
  K.add(head, K.lump(0, 0.15, 923), face, 0, 0.03, 0.24, 0, 0, 0, 0.07, 0.05, 0.05);
  K.add(head, K.box(0.26, 0.06, 0.08), furShade, 0, 0.17, 0.21, 0.25, 0, 0); // 眉毛
  const eyes = [K.glow(head, -0.065, 0.12, 0.235, 0.018, '#ffcf8a', { ei: 0.9, halo: 4 }), K.glow(head, 0.065, 0.12, 0.235, 0.018, '#ffcf8a', { ei: 0.9, halo: 4 })];
  const mouth = K.add(head, K.box(0.1, 0.018, 0.02), K.mat('#1b1e22', { r: 1 }), 0, -0.01, 0.245);
  // 围巾 + 皮围裙（带口袋、黄铜搭扣、颈绳）
  const ap = K.node(rig.spine, 0, 0, 0.02);
  const apGeo = new THREE.CylinderGeometry(0.47, 0.56, 1.0, 12, 1, true, -0.75, 1.5);
  const apM = K.mat('#6b4a30', { r: 0.75, side: THREE.DoubleSide });
  K.add(ap, apGeo, apM, 0, 0.02, 0.02);
  K.add(ap, new THREE.CylinderGeometry(0.535, 0.545, 0.18, 8, 1, true, -0.45, 0.9), K.mat('#47301f', { r: 0.8, side: THREE.DoubleSide }), 0, -0.2, 0.025);
  for (const sx of [-1, 1]) K.add(ap, K.box(0.05, 0.05, 0.03), brass, sx * 0.3, 0.46, 0.38, 0, sx * 0.6, 0);
  K.add(rig.spine, K.torus(0.44, 0.022, 4, 16), apronDark, 0, 0.05, 0, PI / 2, 0, 0, 1, 0.85, 1);
  K.add(ap, K.cyl(0.012, 0.012, 0.2, 5), K.mat('#8c7a5c', { r: 0.6 }), 0.15, -0.1, 0.56, 0.1, 0, 0.2); // 口袋里插着的铅笔

  const defaults = { ...HUMAN_DEFAULTS, shLZ: 0.32, shRZ: 0.32, shLX: 0.08, shRX: 0.08, elL: -0.35, elR: -0.35, spineX: 0.14, kneeL: 0.1, kneeR: 0.1, legL: 0.05, legR: 0.05, rootY: -0.02, mouth: 1 };
  function pose(P, ph) {
    merchantBase(P, ph);
    P.shLZ += Math.sin(ph.t * 1.7) * 0.02;
    if (ph.G) {
      const G = ph.G, wave = Math.sin(ph.st * 7);
      P.shRX = lerp(0.08, -2.3, G); P.shRZ = lerp(0.32, 0.55, G); P.elR = lerp(-0.35, -0.6 + wave * 0.35, G);
      P.wristR = 0.2 * G; P.mouth = 1 + 1.5 * G;
    }
  }
  function apply(P) {
    applyHuman(rig, P);
    ap.rotation.x = -P.spineX * 0.2;
    mouth.scale.set(1, P.mouth, 1);
    for (const e of eyes) e.set(0, 1, true);
  }
  return finish(THREE, K, { kind, group, fitNode: fit, height: 2.35, radius: 0.8, defaults, pose, apply, merchant: true });
}

// =====================================================================
// 11. 鼠王药铺郎中（直立的大变异鼠，单片眼镜、白大褂）
// =====================================================================
function buildRatDoctor(THREE, K, kind) {
  const group = new THREE.Group();
  const fit = K.node(group);
  const fur = K.mat('#57504a', { r: 0.95 });
  const furDark = K.mat('#36302c', { r: 0.95 });
  const pink = K.mat('#9a6b66', { r: 0.6 });
  const coat = K.mat('#b9b4a3', { r: 0.85 });
  const coatShade = K.mat('#8a8474', { r: 0.85 });
  const stain = K.mat('#5e4a33', { r: 0.9 });
  const earIn = K.mat('#5e3d3b', { r: 0.7 });
  const gold = K.mat('#c9a14a', { r: 0.3, m: 0.9 });
  const black = K.mat('#0d0d0e', { r: 0.3 });
  const rig = humanRig(K, fit, { m: { upper: coat, fore: coat, hand: pink, thigh: fur, shin: fur }, thigh: 0.36, shin: 0.36, torso: 0.5, shoulderW: 0.17, limbR: 0.058, upper: 0.27, fore: 0.25 });
  // 长脚掌
  for (const l of rig.legs) K.add(l.foot, K.box(0.09, 0.05, 0.26), pink, 0, -0.04, 0.08);
  // 大褂：躯干 + 下摆 + 翻领
  K.add(rig.spine, K.lump(1, 0.08, 1001), coat, 0, 0.15, 0, 0, 0, 0, 0.19, 0.24, 0.16);
  K.add(rig.chest, K.lump(1, 0.08, 1002), coat, 0, 0.1, 0, 0, 0, 0, 0.21, 0.2, 0.15);
  const skirt = K.add(rig.hips, K.cyl(0.19, 0.27, 0.6, 10, true), coat, 0, -0.27, 0, 0, 0, 0, 1, 1, 0.85);
  skirt.material = K.mat('#b9b4a3', { r: 0.85, side: THREE.DoubleSide });
  K.add(rig.chest, K.lump(0, 0.3, 1003), stain, -0.1, -0.08, 0.13, 0, 0, 0, 0.05, 0.04, 0.03); // 污渍
  K.add(rig.hips, K.lump(0, 0.3, 1004), stain, 0.12, -0.3, 0.2, 0, 0, 0, 0.06, 0.05, 0.03);
  // 驼背上的一撮乱毛
  for (let i = 0; i < 4; i++) K.add(rig.chest, K.cone(0.035, 0.12, 4), fur, (i - 1.5) * 0.05, 0.26, -0.1, -0.6, 0, 0);
  K.add(rig.chest, K.box(0.08, 0.06, 0.02), coatShade, 0.12, -0.02, 0.15); // 胸袋
  K.add(rig.chest, K.torus(0.13, 0.012, 4, 12, PI), black, 0, 0.26, 0.04, PI / 2 + 0.5, 0, PI); // 挂在脖子上的听诊器
  K.add(rig.chest, K.cyl(0.02, 0.02, 0.02, 8), gold, 0.08, 0.02, 0.16, PI / 2, 0, 0);
  // 头：长吻、粉鼻、大耳朵、胡须、单片眼镜
  const head = rig.head;
  K.add(head, K.lump(1, 0.1, 1011), fur, 0, 0.06, 0, 0, 0, 0, 0.11, 0.105, 0.12);
  const snout = K.add(head, K.cone(0.075, 0.24, 8), fur, 0, 0.02, 0.18, PI / 2, 0, 0, 1, 1, 0.85);
  K.add(head, K.sph(0.025, 8, 6), pink, 0, 0.02, 0.305);
  for (const sx of [-1, 1]) {
    const ear = K.node(head, sx * 0.085, 0.15, -0.03);
    ear.rotation.set(-0.3, 0, sx * -0.5);
    K.add(ear, K.cyl(0.05, 0.05, 0.016, 7), furDark, 0, 0.035, 0, PI / 2, 0, 0, 0.62, 1, 1.25);
    K.add(ear, K.cyl(0.036, 0.036, 0.017, 7), earIn, 0, 0.035, 0.005, PI / 2, 0, 0, 0.62, 1, 1.25);
    if (sx > 0) K.add(ear, K.box(0.03, 0.03, 0.03), furDark, 0.03, 0.09, 0, 0, 0, 0.6); // 右耳缺了一块
    for (let i = 0; i < 3; i++) K.add(head, K.cyl(0.002, 0.002, 0.2, 3), K.mat('#d9d4cc', { r: 0.5 }), sx * 0.1, 0.0 + i * 0.015, 0.25, 0, 0, sx * (1.35 + (i - 1) * 0.15));
  }
  K.add(head, K.box(0.03, 0.045, 0.012), K.mat('#c9a95a', { r: 0.4 }), 0, -0.035, 0.265); // 发黄的长门牙
  const eyes = [
    K.glow(head, -0.065, 0.09, 0.09, 0.018, '#ff3a2a', { ei: 1.6, halo: 4 }),
    K.glow(head, 0.065, 0.09, 0.09, 0.018, '#ff3a2a', { ei: 1.6, halo: 4 }),
  ];
  // 单片眼镜（右眼）+ 金链
  K.add(head, K.torus(0.032, 0.006, 5, 14), gold, 0.065, 0.09, 0.105, 0, 0.25, 0);
  const glass = K.add(head, K.cyl(0.03, 0.03, 0.003, 14), K.mat('#cfe8ff', { r: 0.05, m: 0.2, transparent: true, opacity: 0.35, e: '#6a8aa0', ei: 0.3 }), 0.065, 0.09, 0.106, PI / 2, 0, -0.25);
  glass.castShadow = false;
  K.add(head, K.cyl(0.003, 0.003, 0.26, 3), gold, 0.1, -0.03, 0.08, 0.2, 0, 0.25);
  // 尾巴：长、粉、拖在身后的地上
  const tail = K.node(rig.hips, 0, -0.15, -0.15);
  const tailSegs = [];
  let tp = tail;
  for (let i = 0; i < 7; i++) {
    const n = K.node(tp, 0, 0, i === 0 ? 0 : -0.15);
    K.add(n, K.cyl(0.03 - i * 0.003, 0.034 - i * 0.003, 0.16, 6), pink, 0, 0, -0.075, PI / 2, 0, 0);
    tailSegs.push(n);
    tp = n;
  }
  // 左手：一小瓶发光药剂
  const vial = K.node(rig.arms[0].hand, 0, -0.09, 0.04);
  K.add(vial, K.cyl(0.025, 0.025, 0.1, 8), K.mat('#d8f2ff', { r: 0.05, transparent: true, opacity: 0.45 }), 0, 0, 0);
  K.glow(vial, 0, -0.01, 0, 0.019, '#5affc4', { ei: 2, halo: 6, haloZ: 0, geo: K.cyl(1, 1, 3.6, 8) });
  K.add(vial, K.cyl(0.015, 0.015, 0.03, 6), K.mat('#6a4a30', { r: 0.8 }), 0, 0.065, 0);

  const defaults = { ...HUMAN_DEFAULTS, spineX: 0.38, neckX: -0.4, shLX: -0.75, shLZ: 0.12, elL: -1.1, wristL: 0.4, shRX: -0.35, shRZ: 0.1, elR: -1.25, kneeL: 0.25, kneeR: 0.25, legL: 0.12, legR: 0.12, rootY: -0.03, tail: 0 };
  function pose(P, ph) {
    merchantBase(P, ph);
    P.tail = Math.sin(ph.t * 1.1) * 0.25;
    P.elR += Math.sin(ph.t * 2.3) * 0.08; // 搓手
    if (ph.G) {
      const G = ph.G;
      P.spineX += 0.18 * G; // 鞠躬
      P.shRX = lerp(-0.35, -2.2, G); P.shRZ = lerp(0.1, 0.4, G); P.elR = lerp(-1.25, -0.7 + Math.sin(ph.st * 6) * 0.25, G);
      P.shLX = lerp(-0.75, -1.2, G); // 把药瓶举高给人看
      P.tail = Math.sin(ph.st * 5) * 0.5 * G;
    }
  }
  function apply(P) {
    applyHuman(rig, P);
    skirt.rotation.x = -(P.legL + P.legR) * 0.2;
    tailSegs.forEach((n, i) => { n.rotation.y = P.tail * (0.3 + i * 0.05); n.rotation.x = i === 0 ? 0.75 : -0.12; });
    for (const e of eyes) e.set(0, 1, true);
  }
  return finish(THREE, K, { kind, group, fitNode: fit, height: 1.75, radius: 0.5, defaults, pose, apply, merchant: true });
}

// =====================================================================
// 12. 废件摊机器人（拼装机器人，一只机械臂，头是旧显像管电视）
// =====================================================================
function buildScrapBot(THREE, K, kind) {
  const group = new THREE.Group();
  const fit = K.node(group);
  const drum = K.mat('#3f5a6b', { r: 0.6, m: 0.5 });
  const rust = K.mat('#7a4a2c', { r: 0.85, m: 0.4 });
  const red = K.mat('#7a3a2e', { r: 0.7, m: 0.4 });
  const dark = K.mat('#26282b', { r: 0.6, m: 0.6 });
  const steel = K.mat('#6d7378', { r: 0.35, m: 0.85 });
  const rubber = K.mat('#141516', { r: 0.85 });
  const plastic = K.mat('#a29d8c', { r: 0.55 });
  const cable = K.mat('#1c1d1f', { r: 0.6 });
  const root = K.node(fit, 0, 0, 0);
  // 履带底盘
  for (const sx of [-1, 1]) {
    K.add(root, K.box(0.2, 0.26, 0.78), rubber, sx * 0.3, 0.13, 0);
    for (const z of [-0.28, 0, 0.28]) K.add(root, K.cyl(0.1, 0.1, 0.22, 10), steel, sx * 0.3, 0.13, z, 0, 0, PI / 2);
  }
  K.add(root, K.box(0.5, 0.12, 0.6), dark, 0, 0.3, 0);
  const body = K.node(root, 0, 0.36, 0);
  // 躯干：旧油桶
  K.add(body, K.cyl(0.3, 0.3, 0.72, 14), drum, 0, 0.36, 0);
  for (const y of [0.12, 0.6]) K.add(body, K.torus(0.305, 0.02, 4, 16), dark, 0, y, 0, PI / 2, 0, 0);
  K.add(body, K.box(0.26, 0.22, 0.04), rust, -0.08, 0.36, 0.29, 0, 0, 0.08); // 补焊的锈铁板
  K.add(body, K.box(0.12, 0.14, 0.04), red, 0.14, 0.2, 0.285, 0, 0, -0.1);
  K.add(body, K.box(0.18, 0.1, 0.05), dark, 0.0, 0.58, 0.28);
  const pilot = K.glow(body, 0.05, 0.58, 0.31, 0.012, '#5aff7a', { ei: 2, halo: 6 });
  K.add(body, K.cyl(0.32, 0.3, 0.06, 14), dark, 0, 0.74, 0);
  // 脖子：一截弯管
  const neck = K.node(body, 0, 0.78, 0);
  K.add(neck, K.cyl(0.06, 0.07, 0.16, 8), steel, 0, 0.08, 0);
  // 头：显像管电视
  const head = K.node(neck, 0, 0.16, 0);
  K.add(head, K.box(0.5, 0.4, 0.36), plastic, 0, 0.2, 0.04);
  K.add(head, K.box(0.34, 0.28, 0.2), plastic, 0, 0.2, -0.2);
  K.add(head, K.box(0.42, 0.32, 0.02), dark, 0, 0.21, 0.225);
  const screenM = K.mat('#123a2a', { e: '#3cffaa', ei: 0.35, r: 0.2, glow: true, flat: false });
  const screen = K.add(head, K.box(0.36, 0.26, 0.01), screenM, 0, 0.21, 0.235);
  screen.castShadow = false;
  for (let i = 0; i < 6; i++) K.add(head, K.box(0.36, 0.006, 0.004), K.mat('#0a1a12', { r: 1 }), 0, 0.1 + i * 0.044, 0.241).castShadow = false;
  const eyeL = K.glow(head, -0.08, 0.22, 0.243, 0.03, '#9dffb0', { ei: 2.2, halo: 5, geo: K.box(2.0, 0.5, 0.2) });
  const eyeR = K.glow(head, 0.08, 0.22, 0.243, 0.03, '#9dffb0', { ei: 2.2, halo: 5, geo: K.box(2.0, 0.5, 0.2) });
  for (const x of [-0.16, -0.1]) K.add(head, K.cyl(0.018, 0.018, 0.02, 8), dark, x + 0.32, 0.08, 0.23, PI / 2, 0, 0); // 旋钮
  K.add(head, K.cyl(0.006, 0.006, 0.4, 4), steel, -0.12, 0.55, -0.02, 0, 0, 0.5);
  K.add(head, K.cyl(0.006, 0.006, 0.4, 4), steel, 0.12, 0.55, -0.02, 0, 0, -0.5);
  // 右侧：机械臂
  const sh = K.node(body, 0.34, 0.56, 0.02);
  K.add(sh, K.sph(0.08, 10, 8), steel, 0, 0, 0);
  K.add(sh, K.box(0.1, 0.36, 0.1), red, 0, -0.18, 0);
  K.add(sh, K.cyl(0.02, 0.02, 0.32, 6), steel, 0.06, -0.18, -0.04);
  const el = K.node(sh, 0, -0.36, 0);
  K.add(el, K.sph(0.06, 8, 6), dark, 0, 0, 0);
  K.add(el, K.box(0.08, 0.34, 0.08), steel, 0, -0.17, 0);
  const claw = K.node(el, 0, -0.36, 0);
  K.add(claw, K.cyl(0.06, 0.05, 0.06, 8), dark, 0, 0, 0);
  const fingers = [];
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * PI * 2;
    const fn = K.node(claw, Math.cos(a) * 0.04, -0.03, Math.sin(a) * 0.04);
    fn.rotation.y = -a;
    K.add(fn, K.box(0.02, 0.12, 0.025), steel, 0, -0.06, 0);
    K.add(fn, K.cone(0.015, 0.05, 4), steel, 0, -0.14, 0);
    fingers.push(fn);
  }
  // 左侧：断臂残桩，垂着几根电线
  K.add(body, K.cyl(0.07, 0.08, 0.1, 8), rust, -0.34, 0.56, 0, 0, 0, PI / 2);
  for (let i = 0; i < 3; i++) K.add(body, K.torus(0.1 + i * 0.03, 0.01, 4, 8, PI * 0.8), cable, -0.4, 0.46 - i * 0.04, 0.02 * i, 0, PI / 2, PI * 0.6);

  const defaults = { bodyY: 0, bodyZ: 0, headX: 0, headZ: 0, headY: 0, shX: -0.3, shZ: 0.25, elX: -0.9, grip: 0.3, screen: 1, blink: 1, ant: 0 };
  function pose(P, ph) {
    const { t } = ph;
    P.bodyY = Math.sin(t * 0.5) * 0.2;
    P.headZ = Math.sin(t * 0.8) * 0.05;
    P.headX = Math.sin(t * 0.6) * 0.06;
    P.screen = 1 + Math.sin(t * 50) * 0.05 + (Math.sin(t * 1.3) > 0.97 ? -0.5 : 0); // 显像管轻微闪烁
    P.blink = Math.sin(t * 0.9) > 0.985 ? 0.1 : 1;
    P.grip = 0.3 + Math.sin(t * 1.7) * 0.1;
    if (ph.G) {
      const G = ph.G, wave = Math.sin(ph.st * 8);
      P.shX = lerp(-0.3, -2.4, G); P.shZ = lerp(0.25, 0.6, G); P.elX = lerp(-0.9, -0.4 + wave * 0.35, G);
      P.headZ = -0.22 * G; P.headX = -0.1 * G; P.bodyY = 0; P.screen = 1 + 0.9 * G; P.grip = 0.6 * G; P.blink = 1;
    }
  }
  function apply(P) {
    body.rotation.set(0, P.bodyY, P.bodyZ);
    head.rotation.set(P.headX, -P.bodyY * 0.5, P.headZ);
    sh.rotation.set(P.shX, 0, P.shZ);
    el.rotation.x = P.elX;
    for (const fn of fingers) fn.rotation.x = 0; // 指根绕 y 摆开，下面单独张合
    fingers.forEach((fn, i) => { fn.rotation.set(0, -(i / 3) * PI * 2, 0); fn.rotateX(P.grip); });
    screenM.emissiveIntensity = 0.35 * P.screen; screenM.userData.baseI = screenM.emissiveIntensity;
    eyeL.set(0, P.screen, true); eyeR.set(0, P.screen, true);
    eyeL.mesh.scale.y = 0.03 * P.blink; eyeR.mesh.scale.y = 0.03 * P.blink;
    pilot.set(0, 1, true);
  }
  return finish(THREE, K, { kind, group, fitNode: fit, height: 1.9, radius: 0.6, defaults, pose, apply, merchant: true });
}

// =====================================================================
// 13. 雾中当铺掌柜（兜帽长袍，提一盏冷光灯笼，看不清脸）
// =====================================================================
function buildFogPawn(THREE, K, kind) {
  const group = new THREE.Group();
  const fit = K.node(group);
  const robe = K.mat('#25272d', { r: 0.9, side: THREE.DoubleSide });
  const robeEdge = K.mat('#3a3d45', { r: 0.9 });
  const voidM = K.mat('#020203', { r: 1 });
  const iron = K.mat('#2f3134', { r: 0.5, m: 0.8 });
  const glove = K.mat('#16171a', { r: 0.7 });
  const brass = K.mat('#8f7742', { r: 0.4, m: 0.85 });
  const mist = K.mat('#8ea4b5', { r: 1, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide });
  const rig = humanRig(K, fit, { m: {}, thigh: 0.45, shin: 0.45, torso: 0.6, shoulderW: 0.2, upper: 0.3, fore: 0.3 });
  // 长袍：一整件垂到地面，下摆略散开
  const robeGeo = K.lathe([[0.0, 0.64], [0.2, 0.6], [0.24, 0.42], [0.22, 0.15], [0.26, -0.3], [0.33, -0.7], [0.4, -0.97]], 14);
  K.add(rig.spine, robeGeo, robe, 0, 0, 0);
  K.add(rig.spine, K.lathe([[0.4, -0.97], [0.42, -1.0]], 14), robeEdge, 0, 0, 0);
  const hem = K.add(rig.spine, K.lathe([[0.41, -0.85], [0.52, -1.02]], 14), mist, 0, 0, 0);
  hem.castShadow = false;
  // 披肩（两层）
  K.add(rig.chest, K.cone(0.36, 0.32, 10, 1), robeEdge, 0, 0.2, -0.01, 0, 0, 0, 1, 1, 0.85);
  K.add(rig.chest, K.cone(0.3, 0.22, 10, 1), robe, 0, 0.3, -0.01, 0, 0, 0, 1, 1, 0.85);
  // 腰间一串当票木牌和钥匙
  for (let i = 0; i < 4; i++) K.add(rig.hips, K.box(0.04, 0.07, 0.01), brass, -0.12 + i * 0.05, -0.08 - (i % 2) * 0.03, 0.24, 0.1, 0, (i - 1.5) * 0.15);
  K.add(rig.hips, K.torus(0.25, 0.012, 4, 14), brass, 0, 0.02, 0, PI / 2, 0, 0);
  // 兜帽：深，脸是一团黑，只有一层薄雾
  const hood = rig.head;
  K.add(hood, K.lathe([[0.02, 0.36], [0.14, 0.31], [0.18, 0.16], [0.17, 0.0], [0.14, -0.06]], 12), robe, 0, 0, -0.02, -0.3, 0, 0);
  K.add(hood, K.sph(0.13, 12, 8), voidM, 0, 0.13, 0.0, 0, 0, 0, 1, 1.15, 0.8);
  K.add(hood, K.cyl(0.125, 0.125, 0.02, 12), voidM, 0, 0.14, 0.07, PI / 2 - 0.3, 0, 0, 1, 1, 1.25);
  const tex = glowTexture(THREE);
  let faceFog = null;
  if (tex) {
    faceFog = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: '#6f8aa0', transparent: true, depthWrite: false, opacity: 0.25 }));
    faceFog.position.set(0, 0.12, 0.14); faceFog.scale.set(0.3, 0.3, 0.3); faceFog.userData.noBounds = true;
    hood.add(faceFog);
  }
  // 宽袖
  for (const a of rig.arms) {
    K.add(a.sh, K.cyl(0.08, 0.13, 0.32, 8, true), robe, 0, -0.16, 0);
    K.add(a.el, K.cyl(0.1, 0.17, 0.3, 8, true), robe, 0, -0.14, 0);
    K.add(a.hand, K.lump(0, 0.15, 1301 + a.sx), glove, 0, -0.04, 0, 0, 0, 0, 0.04, 0.06, 0.035);
  }
  // 左手提灯笼：提手 → 灯笼摆动支点
  const lanternPivot = K.node(rig.arms[0].hand, 0, -0.08, 0.02);
  const lantern = K.node(lanternPivot, 0, 0, 0);
  K.add(lantern, K.torus(0.05, 0.006, 4, 10, PI), iron, 0, -0.02, 0, 0, 0, PI);
  K.add(lantern, K.cyl(0.04, 0.08, 0.05, 6), iron, 0, -0.09, 0);
  for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; K.add(lantern, K.box(0.008, 0.2, 0.008), iron, Math.cos(a) * 0.075, -0.21, Math.sin(a) * 0.075); }
  K.add(lantern, K.cyl(0.085, 0.07, 0.03, 6), iron, 0, -0.32, 0);
  const glassM = K.mat('#cfe9ff', { r: 0.1, transparent: true, opacity: 0.25, depthWrite: false, e: '#7fb8e0', ei: 0.6 });
  K.add(lantern, K.cyl(0.068, 0.068, 0.19, 6), glassM, 0, -0.21, 0).castShadow = false;
  const flame = K.glow(lantern, 0, -0.21, 0, 0.035, '#cdeeff', { ei: 5, halo: 30, haloZ: 0, geo: K.lump(0, 0.2, 1311), red: '#cdeeff' });
  flame.mesh.scale.set(0.035, 0.06, 0.035);
  // 右手：拿一本当铺账簿
  const book = K.node(rig.arms[1].hand, 0, -0.08, 0.05);
  K.add(book, K.box(0.16, 0.22, 0.04), K.mat('#3b2a22', { r: 0.8 }), 0, 0, 0, 0.2, 0, 0);
  K.add(book, K.box(0.15, 0.2, 0.03), K.mat('#c7bda4', { r: 0.9 }), 0.006, 0, 0.004, 0.2, 0, 0);

  const defaults = { ...HUMAN_DEFAULTS, spineX: 0.1, neckX: 0.18, shLX: -0.5, shLZ: 0.12, elL: -0.75, shRX: -0.35, shRZ: 0.08, elR: -1.3, swing: 0, lamp: 1 };
  function pose(P, ph) {
    merchantBase(P, ph);
    P.swing = Math.sin(ph.t * 1.6) * 0.12;
    P.lamp = 1 + Math.sin(ph.t * 7) * 0.06 + Math.sin(ph.t * 13) * 0.04;
    if (ph.G) {
      const G = ph.G;
      P.shLX = lerp(-0.5, -1.45, G); P.elL = lerp(-0.75, -0.55, G); P.shLZ = lerp(0.12, 0.05, G); // 把灯笼举到脸前
      P.spineX += 0.1 * G; P.neckX += 0.1 * G;
      P.swing = Math.sin(ph.st * 3) * 0.2 * G; P.lamp = 1.25 + 0.15 * Math.sin(ph.st * 9);
    }
  }
  function apply(P) {
    applyHuman(rig, P);
    // 灯笼始终保持竖直下垂，再叠加摆动
    rig.arms[0].hand.updateWorldMatrix(true, false);
    const q = new THREE.Quaternion();
    rig.arms[0].hand.getWorldQuaternion(q);
    const qp = new THREE.Quaternion();
    fit.getWorldQuaternion(qp);
    lanternPivot.quaternion.copy(q.invert().multiply(qp));
    lantern.rotation.set(P.swing, 0, P.swing * 0.6);
    flame.set(0, P.lamp, true);
    if (faceFog) faceFog.material.opacity = 0.2 + 0.05 * Math.sin(P.lamp * 10);
  }
  return finish(THREE, K, { kind, group, fitNode: fit, height: 2.05, radius: 0.5, defaults, pose, apply, merchant: true });
}

// ---------- 入口 ----------
const BUILDERS = {
  wolf: buildWolf,
  bear: buildBear,
  raider: buildRaider,
  zombie: buildZombie,
  wraith: buildWraith,
  snowbot: buildSnowbot,
  spider: buildSpider,
  worm: buildWorm,
  mimic: buildMimic,
  yeti_merchant: buildYetiMerchant,
  rat_doctor: buildRatDoctor,
  scrap_bot: buildScrapBot,
  fog_pawn: buildFogPawn,
};

export function buildCreature(THREE, kind) {
  const fn = BUILDERS[kind];
  if (!fn) throw new Error(`未知的怪物种类：${kind}`);
  const K = makeKit(THREE);
  const c = fn(THREE, K, kind);
  const info = CREATURE_INFO[kind];
  c.name = info ? info.name : kind;
  c.merchant = !!(info && info.merchant);
  return c;
}
