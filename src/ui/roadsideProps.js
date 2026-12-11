// 路边道具：军用物资箱 + 6 种路边摊（程序化低多边形）
// 用法：buildRoadsideProp(THREE, kind) → { group, width, depth, height, update(dt, t, open01) }
// 约定：底部 y=0，正面（开口、摊位朝向公路的一面）朝 +X；width 沿 z，depth 沿 x。
// 模块本身不 import three，THREE 由调用方传入。
// 摊位结构大致居中在原点（实际范围见 group.userData.bounds）；摊前 +X 方向再留约 1 米空地给店主站，
// 这块空地不计入 depth：范围见 group.userData.clearZone（局部 x 区间），店主站位见 group.userData.keeperSpot。
// 摊位暖灯的点光源引用在 group.userData.light（不投影、distance 有限），主程序可关掉省性能。

export const PROP_KINDS = ['chest', 'shop_yeti', 'shop_rat', 'shop_scrap', 'shop_fog', 'shop_cook', 'shop_army'];

const PI = Math.PI;

// ---------- 软光贴图（径向渐变，无文字） ----------
const texCache = new WeakMap();
function softTexture(THREE) {
  let tex = texCache.get(THREE);
  if (tex) return tex;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.3, 'rgba(255,255,255,0.5)');
  grd.addColorStop(0.65, 'rgba(255,255,255,0.12)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 64);
  tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  texCache.set(THREE, tex);
  return tex;
}

function makeKit(THREE) {
  const matCache = new Map();
  const std = (color, rough = 0.85, metal = 0, extra = {}) => {
    const key = color + '|' + rough + '|' + metal + '|' + JSON.stringify(extra);
    if (matCache.has(key)) return matCache.get(key);
    const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra });
    matCache.set(key, m);
    return m;
  };
  const geoCache = new Map();
  const geo = (key, make) => { if (!geoCache.has(key)) geoCache.set(key, make()); return geoCache.get(key); };
  const box = (w, h, d) => geo(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d));
  const cyl = (rt, rb, h, s = 10, open = false, ts = 0, tl = PI * 2) => geo(`c${rt},${rb},${h},${s},${open},${ts},${tl}`, () => new THREE.CylinderGeometry(rt, rb, h, s, 1, open, ts, tl));
  const sph = (r, ws = 12, hs = 9) => geo(`s${r},${ws},${hs}`, () => new THREE.SphereGeometry(r, ws, hs));
  const tor = (r, t, rs = 6, ts = 14, arc = PI * 2) => geo(`t${r},${t},${rs},${ts},${arc}`, () => new THREE.TorusGeometry(r, t, rs, ts, arc));
  const cone = (r, h, s = 8) => geo(`k${r},${h},${s}`, () => new THREE.ConeGeometry(r, h, s));
  const cap = (r, l, cs = 3, rs = 8) => geo(`p${r},${l},${cs},${rs}`, () => new THREE.CapsuleGeometry(r, l, cs, rs));
  const hemi = () => geo('hemi', () => new THREE.SphereGeometry(1, 16, 6, 0, PI * 2, 0, PI / 2));
  const mesh = (g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
    const o = new THREE.Mesh(g, m);
    o.position.set(x, y, z);
    o.rotation.set(rx, ry, rz);
    o.scale.set(sx, sy, sz);
    o.castShadow = true;
    o.receiveShadow = true;
    return o;
  };
  const sprite = (color, size, opacity = 1, additive = true) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({
      map: softTexture(THREE), color, transparent: true, depthWrite: false, opacity,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    }));
    s.scale.setScalar(size);
    s.userData.noBounds = true;
    return s;
  };
  return { std, box, cyl, sph, tor, cone, cap, hemi, mesh, sprite, matCache, geoCache };
}

// 暖色灯：自发光灯泡 + 光晕 + 有限范围的点光源（不投影）
function addLamp(THREE, K, parent, x, y, z, opts = {}) {
  const color = opts.color || '#ffb066';
  const bulbMat = K.std('#fff0d0', 0.4, 0, { emissive: color, emissiveIntensity: 4 });
  const bulb = K.mesh(K.sph(opts.bulb || 0.055, 10, 8), bulbMat, x, y, z);
  bulb.castShadow = false;
  parent.add(bulb);
  const halo = K.sprite(color, opts.halo || 0.7, 0.55);
  halo.position.set(x, y, z);
  parent.add(halo);
  let light = null;
  if (opts.light !== false) {
    light = new THREE.PointLight(color, opts.intensity ?? 7, opts.distance ?? 7, 1.6);
    light.position.set(x + (opts.lx || 0), y + (opts.ly || -0.08), z);
    light.castShadow = false;
    parent.add(light);
  }
  return { bulb, bulbMat, halo, light, baseI: opts.intensity ?? 7 };
}

// 屋顶积雪：一块厚雪 + 前沿圆鼓的雪檐 + 冰溜子
function snowSlab(K, parent, w, d, thick, x, y, z, tiltZ, opts = {}) {
  const snow = K.std('#e4ebf2', 0.97);
  const g = K.mesh(K.box(d, thick, w), snow, x, y, z, 0, 0, tiltZ);
  parent.add(g);
  const lip = K.mesh(K.cyl(thick * 0.62, thick * 0.62, w * 0.98, 10), snow, x + Math.cos(tiltZ) * d / 2, y + Math.sin(tiltZ) * d / 2 - thick * 0.1, z, PI / 2, 0, 0);
  parent.add(lip);
  if (opts.icicles) {
    const ice = K.std('#cfe2f0', 0.2, 0, { transparent: true, opacity: 0.85 });
    const n = Math.floor(w / 0.22);
    for (let i = 0; i < n; i++) {
      const len = 0.08 + ((i * 37) % 7) * 0.025;
      const ic = K.mesh(K.cone(0.025, len, 5), ice, opts.icicles.x, opts.icicles.y - len / 2, z - w / 2 + 0.15 + i * (w - 0.3) / (n - 1), PI, 0, 0);
      ic.castShadow = false;
      parent.add(ic);
    }
  }
  return g;
}

// 雪堆：半球压扁，不往地下伸
function snowMound(K, parent, x, z, rx, ry, rz) {
  const snow = K.std('#e4ebf2', 0.97);
  parent.add(K.mesh(K.hemi(), snow, x, 0, z, 0, 0, 0, rx, ry * 0.8, rz));
}

// =====================================================================
// 军用物资箱（宝箱怪要伪装成它，尺寸外观固定）
// 长边 0.95 沿 z，深 0.6 沿 x，总高 0.62（箱体 0.44 + 箱盖 0.18）
// =====================================================================
const CHEST_W = 0.95, CHEST_D = 0.6, CHEST_H = 0.62, CHEST_BODY_H = 0.44, CHEST_LID_H = CHEST_H - CHEST_BODY_H;

function buildChest(THREE, K, group) {
  const green = K.std('#4b5a3a', 0.82, 0.15);
  const greenDark = K.std('#3d4a2f', 0.85, 0.15);
  const steel = K.std('#2b2f33', 0.45, 0.75);
  const inside = K.std('#1b1f18', 0.95);
  const gold = K.std('#d9a640', 0.3, 0.9, { emissive: '#7a4a08', emissiveIntensity: 0.6 });
  const lockMat = K.std('#ffb540', 0.35, 0.3, { emissive: '#ff9a1a', emissiveIntensity: 2.4 });
  const glowMat = new THREE.MeshStandardMaterial({ color: '#2a1d08', emissive: '#ffc35a', emissiveIntensity: 0, roughness: 1 });
  const lidUnder = new THREE.MeshStandardMaterial({ color: '#33402a', emissive: '#ffb84a', emissiveIntensity: 0, roughness: 0.9 });
  K.matCache.set('chestGlow', glowMat);
  K.matCache.set('chestLidUnder', lidUnder);

  const hx = CHEST_D / 2, hz = CHEST_W / 2, cap = 0.06, wall = 0.03;
  const inX = hx - 0.02;          // 箱身比包边内缩 2 厘米
  const inZ = hz - cap;
  // 箱身：底 + 四壁（中空，开盖能看到里面）
  group.add(K.mesh(K.box(inX * 2, 0.04, inZ * 2), green, 0, 0.02, 0));
  group.add(K.mesh(K.box(wall, CHEST_BODY_H, inZ * 2), green, inX - wall / 2, CHEST_BODY_H / 2, 0));
  group.add(K.mesh(K.box(wall, CHEST_BODY_H, inZ * 2), green, -inX + wall / 2, CHEST_BODY_H / 2, 0));
  // 两端深钢色包边（满深 0.6）
  for (const s of [1, -1]) {
    group.add(K.mesh(K.box(CHEST_D, CHEST_BODY_H, cap), steel, 0, CHEST_BODY_H / 2, s * (hz - cap / 2)));
  }
  // 正反面加强筋 + 底部横条
  for (const z of [-0.2, 0.2]) {
    group.add(K.mesh(K.box(0.012, CHEST_BODY_H - 0.04, 0.06), greenDark, inX + 0.006, CHEST_BODY_H / 2, z));
    group.add(K.mesh(K.box(0.012, CHEST_BODY_H - 0.04, 0.06), greenDark, -inX - 0.006, CHEST_BODY_H / 2, z));
  }
  group.add(K.mesh(K.box(0.012, 0.035, inZ * 2), greenDark, inX + 0.006, 0.05, 0));
  // 内部：暗色内衬 + 暖金光面 + 几块金条
  group.add(K.mesh(K.box(inX * 2 - 0.07, 0.01, inZ * 2 - 0.01), inside, 0, 0.045, 0));
  const glowPlane = K.mesh(K.box(inX * 2 - 0.08, 0.01, inZ * 2 - 0.02), glowMat, 0, 0.3, 0);
  glowPlane.castShadow = false;
  group.add(glowPlane);
  for (let i = 0; i < 5; i++) {
    group.add(K.mesh(K.box(0.09, 0.04, 0.2), gold, -0.12 + (i % 3) * 0.12, 0.33 + Math.floor(i / 3) * 0.04, -0.2 + (i % 2) * 0.35, 0, i * 0.3, 0));
  }
  const innerGlow = K.sprite('#ffc35a', 1.1, 0);
  innerGlow.position.set(0, 0.55, 0);
  group.add(innerGlow);

  // 箱盖：绕后边（-X 上沿）铰链转动
  const lid = new THREE.Group();
  lid.position.set(-hx, CHEST_BODY_H, 0);
  group.add(lid);
  lid.add(K.mesh(K.box(inX * 2, CHEST_LID_H - 0.02, inZ * 2), green, hx, (CHEST_LID_H - 0.02) / 2 + 0.005, 0));
  lid.add(K.mesh(K.box(inX * 2 - 0.08, 0.015, inZ * 2 - 0.1), greenDark, hx, CHEST_LID_H - 0.01, 0)); // 顶面压纹
  for (const s of [1, -1]) {
    lid.add(K.mesh(K.box(CHEST_D, CHEST_LID_H, cap), steel, hx, CHEST_LID_H / 2, s * (hz - cap / 2)));
  }
  for (const z of [-0.2, 0.2]) lid.add(K.mesh(K.box(0.012, CHEST_LID_H - 0.04, 0.06), greenDark, hx + inX + 0.006, CHEST_LID_H / 2, z));
  const under = K.mesh(K.box(inX * 2 - 0.04, 0.006, inZ * 2 - 0.02), lidUnder, hx, 0.002, 0);
  under.castShadow = false;
  lid.add(under);
  // 铰链（后沿两只）
  for (const z of [-0.25, 0.25]) group.add(K.mesh(K.cyl(0.015, 0.015, 0.1, 8), steel, -hx + 0.016, CHEST_BODY_H, z, PI / 2, 0, 0));
  // 正面琥珀色锁扣：锁体在箱身，搭扣在箱盖，外表面齐平 x=+0.3
  group.add(K.mesh(K.box(0.016, 0.07, 0.1), steel, hx - 0.012, CHEST_BODY_H - 0.04, 0));   // 锁座前表面 0.296，略缩进避免与锁体重面
  const lock = K.mesh(K.box(0.012, 0.045, 0.06), lockMat, hx - 0.006, CHEST_BODY_H - 0.04, 0);
  lock.castShadow = false;
  group.add(lock);
  lid.add(K.mesh(K.box(0.02, 0.06, 0.05), steel, hx + inX + 0.01, 0.02, 0));
  const lockHalo = K.sprite('#ffa630', 0.22, 0.6);
  lockHalo.position.set(hx + 0.02, CHEST_BODY_H - 0.04, 0);
  group.add(lockHalo);

  group.userData.lid = lid;
  return (dt, t, open01 = 0) => {
    const o = Math.max(0, Math.min(1, open01 || 0));
    const e = o * o * (3 - 2 * o);
    lid.rotation.z = e * 1.95;              // 最大约 112°
    glowMat.emissiveIntensity = 3.2 * e;
    lidUnder.emissiveIntensity = 1.4 * e;
    innerGlow.material.opacity = 0.75 * e;
    innerGlow.scale.setScalar(0.7 + 0.5 * e + 0.05 * Math.sin(t * 3));
    const pulse = 0.8 + 0.2 * Math.sin(t * 2.6);
    lockMat.emissiveIntensity = 2.4 * pulse;
    lockHalo.material.opacity = 0.5 * pulse;
  };
}

// =====================================================================
// 雪人杂货铺：木棚 + 厚积雪屋顶，挂腊肠，棉被卷，罐头堆，门口一个雪人
// =====================================================================
function buildYeti(THREE, K, g) {
  const wood = K.std('#5d4532', 0.9);
  const woodDk = K.std('#3f2f22', 0.92);
  const woodLt = K.std('#7a5b3d', 0.88);
  const W = 3.6, D = 2.2, hx = D / 2;
  // 地台
  g.add(K.mesh(K.box(D, 0.14, W), woodDk, 0, 0.07, 0));
  for (let i = 0; i < 9; i++) g.add(K.mesh(K.box(D - 0.04, 0.02, 0.38), i % 2 ? wood : woodLt, 0, 0.15, -W / 2 + 0.2 + i * 0.4));
  // 立柱：前高后低，屋顶向后斜
  const fh = 2.55, bh = 2.1;
  for (const z of [-W / 2 + 0.08, W / 2 - 0.08]) {
    g.add(K.mesh(K.box(0.13, fh, 0.13), wood, hx - 0.12, fh / 2, z));
    g.add(K.mesh(K.box(0.13, bh, 0.13), wood, -hx + 0.1, bh / 2, z));
  }
  g.add(K.mesh(K.box(0.14, 0.14, W), wood, hx - 0.12, fh - 0.05, 0));   // 前横梁
  g.add(K.mesh(K.box(0.14, 0.14, W), wood, -hx + 0.1, bh - 0.05, 0));
  // 后墙竖板 + 两侧半墙
  for (let i = 0; i < 16; i++) {
    const z = -W / 2 + 0.15 + i * (W - 0.3) / 15;
    g.add(K.mesh(K.box(0.05, bh - 0.15, 0.22), i % 3 === 0 ? woodLt : wood, -hx + 0.08, 0.15 + (bh - 0.15) / 2, z, 0, 0, (i % 4 - 1.5) * 0.004));
  }
  for (const s of [1, -1]) {
    for (let j = 0; j < 4; j++) g.add(K.mesh(K.box(D - 0.3, 0.2, 0.05), j % 2 ? wood : woodLt, 0, 0.3 + j * 0.24, s * (W / 2 - 0.08)));
  }
  // 屋顶板 + 厚积雪 + 冰溜子
  const tilt = Math.atan2(fh - bh, D - 0.22);
  g.add(K.mesh(K.box(D + 0.25, 0.08, W + 0.2), woodDk, 0.05, (fh + bh) / 2 + 0.06, 0, 0, 0, tilt));
  snowSlab(K, g, W + 0.15, D + 0.15, 0.26, 0.05, (fh + bh) / 2 + 0.23, 0, tilt, { icicles: { x: hx + 0.12, y: fh + 0.05 } });
  // 柜台
  const cx = hx - 0.42;
  g.add(K.mesh(K.box(0.5, 0.95, 2.3), wood, cx, 0.15 + 0.475, -0.45));
  for (let i = 0; i < 4; i++) g.add(K.mesh(K.box(0.02, 0.2, 2.3), woodDk, cx + 0.255, 0.3 + i * 0.22, -0.45));
  g.add(K.mesh(K.box(0.62, 0.06, 2.45), woodLt, cx, 1.13, -0.45));
  // 罐头堆：金字塔，颜色色带（无文字）
  const canMats = ['#8a2b22', '#2f5a7a', '#7a6a2a', '#3b6a3a'].map((c) => K.std(c, 0.45, 0.6));
  const tin = K.std('#a7adb2', 0.35, 0.9);
  let n = 0;
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 3 - row; i++) {
      const z = -1.35 + i * 0.16 + row * 0.08, y = 1.16 + 0.065 + row * 0.13;
      g.add(K.mesh(K.cyl(0.06, 0.06, 0.13, 10), tin, cx, y, z));
      g.add(K.mesh(K.cyl(0.062, 0.062, 0.08, 10), canMats[n++ % 4], cx, y, z));
    }
  }
  // 玻璃罐（腌菜）
  const glass = K.std('#9fb8a0', 0.15, 0, { transparent: true, opacity: 0.55 });
  const pickle = K.std('#5a6a2a', 0.8);
  for (const z of [-0.25, 0.0]) {
    g.add(K.mesh(K.cyl(0.08, 0.08, 0.2, 10), glass, cx + 0.05, 1.26, z));
    g.add(K.mesh(K.cyl(0.065, 0.065, 0.14, 10), pickle, cx + 0.05, 1.23, z));
    g.add(K.mesh(K.cyl(0.085, 0.085, 0.03, 10), K.std('#7a2a1a', 0.5, 0.4), cx + 0.05, 1.375, z));
  }
  // 后架：棉被卷
  g.add(K.mesh(K.box(0.42, 0.05, W - 0.4), woodLt, -hx + 0.32, 1.0, 0));
  g.add(K.mesh(K.box(0.42, 0.05, W - 0.4), woodLt, -hx + 0.32, 1.55, 0));
  const quilts = ['#7b3333', '#34557a', '#8a7a4a', '#5a3a5a', '#3f6a5a'].map((c) => K.std(c, 0.98));
  const tie = K.std('#2a2420', 0.9);
  for (let i = 0; i < 5; i++) {
    const z = -1.3 + i * 0.62;
    g.add(K.mesh(K.cyl(0.17, 0.17, 0.5, 12), quilts[i], -hx + 0.32, 1.2, z, 0, 0, PI / 2));
    g.add(K.mesh(K.cyl(0.175, 0.175, 0.03, 12), tie, -hx + 0.32 - 0.13, 1.2, z, 0, 0, PI / 2));
    g.add(K.mesh(K.cyl(0.175, 0.175, 0.03, 12), tie, -hx + 0.32 + 0.13, 1.2, z, 0, 0, PI / 2));
  }
  for (let i = 0; i < 4; i++) {
    const z = -1.0 + i * 0.66;
    g.add(K.mesh(K.cyl(0.15, 0.15, 0.48, 12), quilts[(i + 2) % 5], -hx + 0.32, 1.73, z, 0, 0, PI / 2));
  }
  // 前梁下挂腊肠
  const sausage = K.std('#6a2c1e', 0.55);
  const string = K.std('#c8b88a', 0.9);
  for (let i = 0; i < 7; i++) {
    const z = -1.4 + i * 0.32;
    const len = 3 + (i % 2);
    g.add(K.mesh(K.box(0.008, 0.12, 0.008), string, hx - 0.12, fh - 0.18, z));
    for (let j = 0; j < len; j++) {
      g.add(K.mesh(K.cap(0.035, 0.12, 3, 8), sausage, hx - 0.12, fh - 0.3 - j * 0.17, z, 0, 0, (j % 2 ? 0.08 : -0.08)));
    }
  }
  // 雪人（店招）
  const snow = K.std('#eef3f8', 0.95);
  const coal = K.std('#141414', 0.7);
  const sx = hx - 0.45, sz = W / 2 - 0.5;
  g.add(K.mesh(K.sph(0.34, 14, 10), snow, sx, 0.47, sz));
  g.add(K.mesh(K.sph(0.25, 14, 10), snow, sx, 0.95, sz));
  g.add(K.mesh(K.sph(0.18, 14, 10), snow, sx, 1.32, sz));
  g.add(K.mesh(K.cone(0.03, 0.18, 8), K.std('#d0661a', 0.6), sx + 0.24, 1.32, sz, 0, 0, -PI / 2));
  for (const dz of [-0.06, 0.06]) g.add(K.mesh(K.sph(0.022, 6, 5), coal, sx + 0.16, 1.38, sz + dz));
  for (const y of [0.88, 1.0]) g.add(K.mesh(K.sph(0.022, 6, 5), coal, sx + 0.245, y, sz));
  g.add(K.mesh(K.tor(0.16, 0.04, 6, 14), K.std('#8a2420', 0.95), sx, 1.17, sz, PI / 2, 0, 0));
  g.add(K.mesh(K.box(0.06, 0.25, 0.1), K.std('#8a2420', 0.95), sx + 0.12, 1.05, sz + 0.12, 0, 0, 0.2));
  g.add(K.mesh(K.cyl(0.13, 0.15, 0.18, 12), K.std('#3a3f44', 0.6, 0.5), sx, 1.53, sz, 0.12, 0, 0));
  for (const s of [1, -1]) g.add(K.mesh(K.cyl(0.012, 0.016, 0.5, 5), woodDk, sx, 1.05, sz + s * 0.38, s * 0.9, 0, 0));
  // 雪堆
  snowMound(K, g, 0.3, -W / 2 + 0.12, 0.8, 0.35, 0.25);
  snowMound(K, g, -0.6, W / 2 - 0.12, 0.5, 0.3, 0.22);
  // 灯：前梁下锥形灯罩
  const shade = K.std('#2c3034', 0.5, 0.7);
  g.add(K.mesh(K.box(0.01, 0.3, 0.01), shade, hx - 0.4, fh - 0.25, -0.1));
  g.add(K.mesh(K.cone(0.14, 0.12, 12), shade, hx - 0.4, fh - 0.42, -0.1));
  const lamp = addLamp(THREE, K, g, hx - 0.4, fh - 0.5, -0.1, { intensity: 7, distance: 7.5 });
  return { lamp, keeperX: hx + 0.5 };
}

// =====================================================================
// 鼠王地下药铺：半埋雪里的铁皮井口改的药摊，绿十字灯箱，药瓶架
// =====================================================================
function buildRat(THREE, K, g) {
  const W = 3.4, D = 2.4, hx = D / 2;
  const rust = K.std('#6e4630', 0.85, 0.35);
  const rustDk = K.std('#4a3022', 0.88, 0.3);
  const tinMat = K.std('#7d8288', 0.55, 0.6);
  const pipeMat = K.std('#4a4f55', 0.5, 0.7);
  const dark = K.std('#0b0c0d', 1);
  // 后方竖井口：铁皮圈 + 黑洞 + 伸出的梯子
  const wx = -hx + 0.75, wz = -W / 2 + 0.85;
  g.add(K.mesh(K.cyl(0.72, 0.74, 0.7, 20, true), rust, wx, 0.35, wz));
  g.add(K.mesh(K.tor(0.72, 0.05, 6, 24), rustDk, wx, 0.7, wz, PI / 2, 0, 0));
  g.add(K.mesh(K.cyl(0.7, 0.7, 0.02, 20), dark, wx, 0.6, wz));
  for (const s of [-0.18, 0.18]) g.add(K.mesh(K.cyl(0.02, 0.02, 1.6, 6), pipeMat, wx + 0.35, 0.9, wz + s, 0, 0, -0.12));
  for (let i = 0; i < 5; i++) g.add(K.mesh(K.cyl(0.013, 0.013, 0.36, 6), pipeMat, wx + 0.3 + i * 0.03 + 0.04, 0.55 + i * 0.25, wz, PI / 2, 0, 0));
  // 井口上趴着的小老鼠（店招）
  const fur = K.std('#5d5a56', 0.95);
  const rx = wx + 0.55, rz = wz - 0.35;
  g.add(K.mesh(K.sph(0.08, 10, 8), fur, rx, 0.78, rz, 0, 0, 0, 1.3, 0.8, 0.9));
  g.add(K.mesh(K.cone(0.05, 0.12, 8), fur, rx + 0.13, 0.79, rz, 0, 0, -PI / 2));
  for (const s of [-0.035, 0.035]) g.add(K.mesh(K.sph(0.025, 6, 5), K.std('#8a6a66', 0.8), rx + 0.08, 0.84, rz + s, 0, 0, 0, 0.4, 1, 1));
  g.add(K.mesh(K.tor(0.12, 0.01, 4, 10, PI), K.std('#8a6a66', 0.8), rx - 0.16, 0.74, rz, PI / 2, 0, 0));
  // 铁皮棚：两根水管立柱 + 波纹铁皮顶 + 后墙
  const ph = 2.45;
  for (const z of [-W / 2 + 0.15, W / 2 - 0.15]) {
    g.add(K.mesh(K.cyl(0.04, 0.04, ph, 8), pipeMat, hx - 0.2, ph / 2, z));
    g.add(K.mesh(K.cyl(0.04, 0.04, ph - 0.35, 8), pipeMat, -hx + 0.15, (ph - 0.35) / 2, z));
  }
  const tilt = Math.atan2(0.35, D - 0.35);
  const sheets = [tinMat, rust, tinMat];
  for (let k = 0; k < 3; k++) {
    const sw = (W - 0.1) / 3, z0 = -W / 2 + 0.05 + k * sw + sw / 2;
    g.add(K.mesh(K.box(D + 0.02, 0.025, sw + 0.03), sheets[k], 0.0, ph - 0.1, z0, 0, 0, tilt + (k - 1) * 0.004));
    for (let i = 0; i < 9; i++) g.add(K.mesh(K.cyl(0.022, 0.022, D + 0.02, 5, false, 0, PI), sheets[k], 0.0, ph - 0.09, z0 - sw / 2 + 0.06 + i * (sw - 0.12) / 8, 0, 0, PI / 2 + tilt));
  }
  snowSlab(K, g, W - 0.1, D - 0.12, 0.18, -0.02, ph + 0.04, 0, tilt, { icicles: { x: hx - 0.12, y: ph - 0.12 } });
  // 后墙铁皮
  for (let i = 0; i < 7; i++) {
    const z = 0.2 + i * 0.22 - 0.3;
    g.add(K.mesh(K.box(0.03, 1.9, 0.24), i % 2 ? tinMat : rust, -hx + 0.14, 0.95, z + 0.0, 0, 0, (i % 3 - 1) * 0.015));
  }
  // 药瓶架（后墙前）
  const shelfX = -hx + 0.42;
  for (const z of [-0.35, 1.45]) g.add(K.mesh(K.box(0.04, 1.8, 0.04), pipeMat, shelfX, 0.9, z));
  const bottles = [
    K.std('#7a3c0e', 0.15, 0, { transparent: true, opacity: 0.85 }),
    K.std('#d8d6cc', 0.4),
    K.std('#2f6a4a', 0.15, 0, { transparent: true, opacity: 0.85 }),
    K.std('#2a4a7a', 0.2, 0, { transparent: true, opacity: 0.85 }),
  ];
  const capMat = K.std('#e8e8e8', 0.5);
  for (let r = 0; r < 4; r++) {
    const y = 0.45 + r * 0.42;
    g.add(K.mesh(K.box(0.36, 0.03, 1.86), pipeMat, shelfX, y, 0.55));
    for (let i = 0; i < 9; i++) {
      const z = -0.25 + i * 0.2;
      const h = 0.12 + ((i * 7 + r * 3) % 4) * 0.03;
      const bm = bottles[(i + r) % 4];
      g.add(K.mesh(K.cyl(0.04, 0.045, h, 8), bm, shelfX, y + 0.015 + h / 2, z));
      g.add(K.mesh(K.cyl(0.02, 0.02, 0.03, 6), capMat, shelfX, y + 0.03 + h, z));
    }
  }
  // 柜台：横放的半截铁桶 + 木板台面
  const cx = hx - 0.45;
  g.add(K.mesh(K.cyl(0.36, 0.36, 2.0, 14), rust, cx, 0.45, 0.3, PI / 2, 0, 0, 1, 1, 0.9));
  g.add(K.mesh(K.box(0.62, 0.06, 2.3), K.std('#5a4330', 0.9), cx, 0.84, 0.3));
  // 台面药瓶、纱布卷、药箱
  for (let i = 0; i < 6; i++) {
    const h = 0.14 + (i % 3) * 0.03;
    g.add(K.mesh(K.cyl(0.04, 0.045, h, 8), bottles[i % 4], cx + (i % 2) * 0.12 - 0.06, 0.87 + h / 2, -0.5 + i * 0.12));
  }
  g.add(K.mesh(K.cyl(0.05, 0.05, 0.08, 10), K.std('#eeeeea', 0.95), cx, 0.91, 0.45, 0, 0, PI / 2));
  g.add(K.mesh(K.box(0.3, 0.18, 0.4), K.std('#c9c6bc', 0.7), cx - 0.05, 0.96, 0.95));
  g.add(K.mesh(K.box(0.02, 0.12, 0.04), K.std('#2a8a4a', 0.6), cx + 0.105, 0.96, 0.95));
  g.add(K.mesh(K.box(0.02, 0.04, 0.12), K.std('#2a8a4a', 0.6), cx + 0.105, 0.96, 0.95));
  // 绿十字灯箱：立在右侧水管上，十字发绿光（不含文字）
  const boxZ = W / 2 - 0.15, boxY = ph + 0.42;
  g.add(K.mesh(K.cyl(0.035, 0.035, 0.5, 8), pipeMat, hx - 0.2, ph + 0.05, boxZ));
  g.add(K.mesh(K.box(0.14, 0.62, 0.62), K.std('#1d2124', 0.6, 0.5), hx - 0.2, boxY, boxZ));
  g.add(K.mesh(K.box(0.02, 0.56, 0.56), K.std('#0f1a14', 0.6, 0, { emissive: '#0a3a1c', emissiveIntensity: 0.6 }), hx - 0.12, boxY, boxZ));
  const crossMat = K.std('#3aff7a', 0.4, 0, { emissive: '#1aff5a', emissiveIntensity: 3.2 });
  const c1 = K.mesh(K.box(0.03, 0.42, 0.13), crossMat, hx - 0.105, boxY, boxZ);
  const c2 = K.mesh(K.box(0.03, 0.13, 0.42), crossMat, hx - 0.105, boxY, boxZ);
  c1.castShadow = c2.castShadow = false;
  g.add(c1, c2);
  const crossHalo = K.sprite('#2aff6a', 1.2, 0.35);
  crossHalo.position.set(hx - 0.02, boxY, boxZ);
  g.add(crossHalo);
  // 雪里伸出的蒸汽管与阀门
  g.add(K.mesh(K.cyl(0.07, 0.07, 0.9, 10), pipeMat, hx - 0.2, 0.3, -W / 2 + 0.2, 0, 0, 0.25));
  g.add(K.mesh(K.tor(0.09, 0.015, 5, 12), K.std('#8a2a1a', 0.6, 0.5), hx - 0.1, 0.72, -W / 2 + 0.2, 0, 0, 0.25 + PI / 2));
  // 半埋：大雪堆压住后墙和两侧
  snowMound(K, g, -hx + 0.45, 0.35, 0.45, 0.9, 1.35);
  snowMound(K, g, wx, wz, 0.8, 0.45, 0.85);
  snowMound(K, g, 0.1, W / 2 - 0.25, 0.9, 0.5, 0.25);
  snowMound(K, g, 0.3, -W / 2 + 0.25, 0.7, 0.35, 0.25);
  snowMound(K, g, cx + 0.1, 0.3, 0.33, 0.3, 1.1);
  // 灯：屋檐下的铁笼灯
  const cage = K.std('#2a2d30', 0.5, 0.7);
  const lx = hx - 0.45, ly = ph - 0.5, lz = -0.55;
  g.add(K.mesh(K.box(0.01, 0.35, 0.01), cage, lx, ly + 0.26, lz));
  g.add(K.mesh(K.cyl(0.08, 0.08, 0.16, 8, true), K.std('#2a2d30', 0.5, 0.7, { wireframe: true }), lx, ly, lz));
  g.add(K.mesh(K.cone(0.1, 0.06, 8), cage, lx, ly + 0.1, lz));
  const lamp = addLamp(THREE, K, g, lx, ly, lz, { intensity: 6.5, distance: 7 });
  return {
    lamp, keeperX: hx + 0.5,
    tick: (t) => {
      const f = 0.85 + 0.15 * Math.sin(t * 1.7) + (Math.sin(t * 23) > 0.97 ? -0.4 : 0);
      crossMat.emissiveIntensity = 2.6 * f;
      crossHalo.material.opacity = 0.35 * f;
    },
  };
}

// =====================================================================
// 废件摊：切开的集装箱，堆轮胎、齿轮、车门，电焊蓝白小灯
// =====================================================================
function buildScrap(THREE, K, g) {
  const W = 3.8, D = 2.4, hx = D / 2;
  const shell = K.std('#3d5d74', 0.75, 0.45);
  const shellRust = K.std('#7a4a2a', 0.85, 0.3);
  const frame = K.std('#25292d', 0.5, 0.7);
  const floor = K.std('#3a3430', 0.9, 0.2);
  const cut = K.std('#b8bcc0', 0.3, 0.9);
  // 集装箱本体：x∈[-1.2, 0.85]
  const bx0 = -hx, bx1 = 0.68, H = 2.5;
  const cx = (bx0 + bx1) / 2, cd = bx1 - bx0;
  g.add(K.mesh(K.box(cd, 0.1, W), floor, cx, 0.05, 0));
  g.add(K.mesh(K.box(cd, 0.08, W), shell, cx, H - 0.04, 0));          // 顶
  g.add(K.mesh(K.box(0.05, H, W), shell, bx0 + 0.025, H / 2, 0));       // 后墙
  for (const s of [1, -1]) g.add(K.mesh(K.box(cd, H, 0.05), shell, cx, H / 2, s * (W / 2 - 0.025)));
  // 波纹竖筋（后墙外侧、两端）
  for (let i = 0; i < 19; i++) {
    const z = -W / 2 + 0.1 + i * 0.2;
    g.add(K.mesh(K.box(0.04, H - 0.12, 0.08), (i * 7) % 5 === 1 ? shellRust : shell, bx0 - 0.005, H / 2, z));
  }
  for (const s of [1, -1]) for (let i = 0; i < 9; i++) {
    g.add(K.mesh(K.box(0.08, H - 0.12, 0.04), (i * 3) % 4 === 1 ? shellRust : shell, bx0 + 0.15 + i * 0.22, H / 2, s * (W / 2 + 0.005)));
  }
  // 角件与框梁
  for (const z of [-W / 2 + 0.06, W / 2 - 0.06]) for (const x of [bx0 + 0.06, bx1 - 0.06]) {
    g.add(K.mesh(K.box(0.12, H, 0.12), frame, x, H / 2, z));
  }
  g.add(K.mesh(K.box(0.12, 0.14, W), frame, bx1 - 0.06, H - 0.07, 0));
  // 切口亮边
  g.add(K.mesh(K.box(0.02, 0.02, W - 0.2), cut, bx1 + 0.005, 0.12, 0));
  // 切下的侧板向外撑起当雨棚
  const flap = new THREE.Group();
  flap.position.set(bx1, H, 0);
  flap.rotation.z = 1.2;
  g.add(flap);
  flap.add(K.mesh(K.box(0.04, 0.55, W - 0.1), shell, 0.02, -0.275, 0));
  for (let i = 0; i < 18; i++) flap.add(K.mesh(K.box(0.03, 0.5, 0.06), (i * 5) % 7 === 2 ? shellRust : shell, -0.01, -0.27, -W / 2 + 0.2 + i * 0.2));
  for (const z of [-W / 2 + 0.15, W / 2 - 0.15]) g.add(K.mesh(K.cyl(0.025, 0.025, 0.55, 6), frame, bx1 + 0.25, H - 0.15, z, 0, 0, 0.6));
  snowSlab(K, g, W + 0.05, cd + 0.1, 0.22, cx, H + 0.1, 0, 0, {});
  const snowFlap = K.mesh(K.box(0.12, 0.5, W - 0.2), K.std('#e4ebf2', 0.97), 0.06, -0.27, 0);
  flap.add(snowFlap);
  // 工作台 + 台钳
  const bench = K.std('#4a4036', 0.85, 0.2);
  g.add(K.mesh(K.box(0.6, 0.06, 1.5), bench, bx0 + 0.45, 0.9, -0.8));
  for (const z of [-1.5, -0.1]) for (const x of [bx0 + 0.2, bx0 + 0.7]) g.add(K.mesh(K.box(0.05, 0.85, 0.05), frame, x, 0.47, z));
  g.add(K.mesh(K.box(0.14, 0.12, 0.1), K.std('#2a4a6a', 0.5, 0.6), bx0 + 0.6, 0.99, -0.4));
  // 车门：靠在左墙
  const doorPaint = K.std('#7a2a22', 0.55, 0.4);
  const door = new THREE.Group();
  door.position.set(bx0 + 0.9, 0.1, W / 2 - 0.2);
  door.rotation.set(0, 0.25, 0.0);
  door.rotation.x = -0.15;
  g.add(door);
  door.add(K.mesh(K.box(1.05, 0.6, 0.07), doorPaint, 0, 0.3, 0));
  door.add(K.mesh(K.box(1.0, 0.04, 0.08), frame, 0, 0.6, 0));
  door.add(K.mesh(K.box(0.05, 0.42, 0.06), doorPaint, -0.48, 0.82, 0, 0, 0, -0.15));
  door.add(K.mesh(K.box(0.05, 0.42, 0.06), doorPaint, 0.47, 0.82, 0));
  door.add(K.mesh(K.box(0.9, 0.05, 0.06), doorPaint, 0.0, 1.02, 0));
  door.add(K.mesh(K.box(0.9, 0.38, 0.01), K.std('#6b8090', 0.1, 0.3, { transparent: true, opacity: 0.45 }), 0, 0.82, 0));
  door.add(K.mesh(K.box(0.14, 0.03, 0.04), cut, 0.3, 0.45, -0.05));
  // 轮胎堆（右前）
  const rubber = K.std('#1b1b1c', 0.9);
  const rim = K.std('#7d8388', 0.4, 0.8);
  for (let i = 0; i < 4; i++) {
    g.add(K.mesh(K.tor(0.27, 0.11, 8, 16), rubber, 0.42 + (i % 2) * 0.03, 0.12 + i * 0.21, -1.25, PI / 2, 0, i * 0.4));
  }
  g.add(K.mesh(K.tor(0.27, 0.11, 8, 16), rubber, 0.55, 0.38, -0.35, 0.1, 0.2, 0));   // 立着的一只
  g.add(K.mesh(K.cyl(0.18, 0.18, 0.12, 12), rim, 0.55, 0.38, -0.35, PI / 2 + 0.1, 0.2, 0));
  // 齿轮：靠墙和散落
  const gearMat = K.std('#6e6158', 0.6, 0.7);
  const gear = (x, y, z, r, rx, ry) => {
    const gg = new THREE.Group();
    gg.position.set(x, y, z);
    gg.rotation.set(rx, ry, 0);
    gg.add(K.mesh(K.cyl(r, r, 0.06, 16), gearMat, 0, 0, 0, PI / 2, 0, 0));
    gg.add(K.mesh(K.cyl(r * 0.3, r * 0.3, 0.09, 10), frame, 0, 0, 0, PI / 2, 0, 0));
    const n = Math.round(r * 40);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * PI * 2;
      gg.add(K.mesh(K.box(0.05, 0.06, 0.06), gearMat, Math.cos(a) * (r + 0.02), Math.sin(a) * (r + 0.02), 0, 0, 0, a));
    }
    g.add(gg);
  };
  gear(bx0 + 0.15, 0.42, 0.6, 0.32, 0.0, PI / 2 + 0.15);
  gear(bx0 + 0.45, 0.99, -1.15, 0.12, -PI / 2, 0);
  gear(0.4, 0.06, 0.55, 0.18, -PI / 2 + 0.1, 0);
  // 挂在墙上的链条和扳手
  for (let i = 0; i < 8; i++) g.add(K.mesh(K.tor(0.03, 0.008, 4, 8), frame, bx0 + 0.07, 2.0 - i * 0.055, 0.2, 0, i % 2 ? PI / 2 : 0, 0));
  // 电焊蓝白小灯（冷光，闪烁）
  const weldMat = K.std('#dff0ff', 0.3, 0, { emissive: '#9fd0ff', emissiveIntensity: 3 });
  const weld = K.mesh(K.sph(0.03, 8, 6), weldMat, bx0 + 0.6, 1.08, -0.4);
  weld.castShadow = false;
  g.add(weld);
  const weldHalo = K.sprite('#9fd0ff', 0.5, 0.6);
  weldHalo.position.copy(weld.position);
  g.add(weldHalo);
  const sparks = [];
  for (let i = 0; i < 7; i++) {
    const s = K.sprite('#cfe8ff', 0.06, 0);
    g.add(s);
    sparks.push(s);
  }
  // 一串冷光小灯沿顶梁
  const smallMat = K.std('#e8f4ff', 0.3, 0, { emissive: '#bfe0ff', emissiveIntensity: 2.2 });
  for (let i = 0; i < 6; i++) {
    const z = -1.5 + i * 0.6;
    const m = K.mesh(K.sph(0.025, 6, 5), smallMat, bx1 - 0.05, H - 0.2 - Math.sin((i / 5) * PI) * 0.12, z);
    m.castShadow = false;
    g.add(m);
  }
  // 雪堆
  snowMound(K, g, 0.6, W / 2 - 0.2, 0.55, 0.3, 0.2);
  snowMound(K, g, 0.95, -W / 2 + 0.3, 0.3, 0.3, 0.3);
  // 暖灯：顶下工作灯
  const lx = 0.0, ly = H - 0.45, lz = 0.2;
  g.add(K.mesh(K.box(0.01, 0.35, 0.01), frame, lx, ly + 0.27, lz));
  g.add(K.mesh(K.cone(0.15, 0.14, 12), K.std('#3a5a3a', 0.5, 0.6), lx, ly + 0.08, lz));
  const lamp = addLamp(THREE, K, g, lx, ly, lz, { intensity: 7, distance: 7.5 });
  return {
    lamp, keeperX: hx + 0.5,
    tick: (t) => {
      // 电焊：间歇爆闪，火星四溅
      const burst = Math.sin(t * 3.1) > 0.2 ? 1 : 0;
      const flick = burst * (0.6 + 0.4 * Math.abs(Math.sin(t * 41) * Math.sin(t * 17)));
      weldMat.emissiveIntensity = 0.6 + 4 * flick;
      weldHalo.material.opacity = 0.15 + 0.7 * flick;
      weldHalo.scale.setScalar(0.25 + 0.4 * flick);
      sparks.forEach((s, i) => {
        const ph = (t * 2.3 + i * 0.37) % 1;
        const a = i * 2.4;
        s.position.set(weld.position.x + Math.cos(a) * ph * 0.25, weld.position.y + ph * 0.18 - ph * ph * 0.45, weld.position.z + Math.sin(a) * ph * 0.25);
        s.material.opacity = burst * (1 - ph) * 0.9;
      });
    },
  };
}

// =====================================================================
// 雾中当铺：黑色帐篷，一串冷光灯笼，桌上盒子与怀表，地面薄雾
// =====================================================================
function buildFog(THREE, K, g) {
  const W = 3.4, D = 2.3, hx = D / 2;
  const cloth = K.std('#16171a', 0.75, 0.05);
  const clothHi = K.std('#22232a', 0.7, 0.05);
  const pole = K.std('#1a1a1a', 0.5, 0.6);
  const brass = K.std('#b0893e', 0.3, 0.85);
  const ph = 2.2;
  const px = hx - 0.1, pz = W / 2 - 0.1;
  for (const x of [px, -px]) for (const z of [pz, -pz]) g.add(K.mesh(K.cyl(0.03, 0.03, ph, 8), pole, x, ph / 2, z));
  // 四坡顶：四棱锥压扁成长方形
  const rr = Math.hypot(px + 0.15, pz + 0.15);
  const roof = K.mesh(K.cone(rr, 1.0, 4), cloth, 0, ph + 0.5, 0, 0, PI / 4, 0);
  roof.scale.set(1, 1, 1);
  const roofWrap = new THREE.Group();
  roofWrap.scale.set((px + 0.15) / (pz + 0.15), 1, 1);
  roofWrap.add(roof);
  g.add(roofWrap);
  g.add(K.mesh(K.sph(0.05, 8, 6), brass, 0, ph + 1.02, 0));
  // 檐下垂边（锯齿流苏）
  for (let i = 0; i < 14; i++) {
    const z = -pz + i * (2 * pz) / 13;
    g.add(K.mesh(K.cone(0.1, 0.18, 3), clothHi, px + 0.13, ph - 0.07, z, PI, 0, 0));
  }
  // 后墙、两侧墙（略带垂坠）
  g.add(K.mesh(K.box(0.03, ph, 2 * pz), cloth, -px - 0.02, ph / 2, 0));
  for (const s of [1, -1]) {
    g.add(K.mesh(K.box(2 * px, ph, 0.03), cloth, 0, ph / 2, s * (pz + 0.02)));
    // 前面收起的门帘
    g.add(K.mesh(K.cap(0.09, ph - 0.5, 3, 8), clothHi, px - 0.02, ph / 2 + 0.1, s * (pz - 0.14), 0, 0, 0.0));
    g.add(K.mesh(K.tor(0.1, 0.012, 4, 10), brass, px - 0.02, 1.1, s * (pz - 0.14), PI / 2, 0, 0));
  }
  // 桌：黑布盖到地
  const tx = hx - 0.55;
  g.add(K.mesh(K.box(0.7, 0.85, 2.0), K.std('#1e1420', 0.85), tx, 0.425, 0));
  g.add(K.mesh(K.box(0.74, 0.03, 2.04), K.std('#2a1a2c', 0.7), tx, 0.86, 0));
  // 盒子：木匣（铜包角）、打开的首饰盒（红丝绒）
  const woodBox = K.std('#4a2e1c', 0.6);
  g.add(K.mesh(K.box(0.3, 0.16, 0.42), woodBox, tx - 0.1, 0.955, -0.6));
  for (const dx of [-0.15, 0.15]) for (const dz of [-0.21, 0.21]) g.add(K.mesh(K.box(0.03, 0.17, 0.03), brass, tx - 0.1 + dx, 0.955, -0.6 + dz));
  g.add(K.mesh(K.box(0.22, 0.08, 0.28), woodBox, tx + 0.05, 0.915, 0.55));
  g.add(K.mesh(K.box(0.2, 0.02, 0.26), K.std('#7a1020', 0.9), tx + 0.05, 0.955, 0.55));
  g.add(K.mesh(K.box(0.02, 0.2, 0.28), woodBox, tx - 0.06, 1.05, 0.55, 0, 0, 0.35));
  g.add(K.mesh(K.tor(0.035, 0.008, 5, 10), brass, tx + 0.05, 0.97, 0.5, PI / 2, 0, 0));
  // 怀表：表壳 + 表盘 + 翻开的表盖 + 表链
  const face = K.std('#e8e2d0', 0.5);
  const watch = (x, z, ry) => {
    const w = new THREE.Group();
    w.position.set(x, 0.88, z);
    w.rotation.y = ry;
    w.add(K.mesh(K.cyl(0.06, 0.06, 0.02, 16), brass, 0, 0.01, 0));
    w.add(K.mesh(K.cyl(0.05, 0.05, 0.005, 16), face, 0, 0.022, 0));
    w.add(K.mesh(K.box(0.003, 0.003, 0.035), K.std('#111', 0.5), 0.0, 0.026, -0.015));
    w.add(K.mesh(K.cyl(0.06, 0.06, 0.008, 16), brass, -0.075, 0.05, 0, 0, 0, 1.2));
    w.add(K.mesh(K.tor(0.012, 0.004, 4, 8), brass, 0.072, 0.015, 0, PI / 2, 0, 0));
    for (let i = 0; i < 6; i++) w.add(K.mesh(K.tor(0.01, 0.003, 4, 6), brass, 0.09 + i * 0.016, 0.005, Math.sin(i) * 0.02, PI / 2, i * 0.6, 0));
    g.add(w);
  };
  watch(tx + 0.15, -0.1, 0.3);
  watch(tx - 0.05, 0.15, -0.6);
  watch(tx + 0.12, 0.3, 1.8);
  // 后面：古董柜（暗木 + 几件物件）
  const cab = K.std('#2a1d14', 0.7);
  g.add(K.mesh(K.box(0.4, 1.7, 1.2), cab, -px + 0.25, 0.85, -0.6));
  for (let r = 0; r < 3; r++) g.add(K.mesh(K.box(0.42, 0.03, 1.22), brass, -px + 0.26, 0.5 + r * 0.45, -0.6));
  g.add(K.mesh(K.cyl(0.07, 0.1, 0.28, 10), K.std('#3a5a6a', 0.3, 0.4), -px + 0.3, 0.66, -0.9));
  g.add(K.mesh(K.cyl(0.14, 0.14, 0.04, 18), brass, -px + 0.47, 1.25, -0.45, 0, 0, PI / 2));    // 挂钟
  g.add(K.mesh(K.cyl(0.12, 0.12, 0.01, 18), face, -px + 0.495, 1.25, -0.45, 0, 0, PI / 2));
  g.add(K.mesh(K.box(0.2, 0.14, 0.18), woodBox, -px + 0.3, 1.04, -0.25));
  // 冷光灯笼一串（沿前檐垂弧）
  const lanternMat = K.std('#dff4ff', 0.3, 0, { emissive: '#9fdcff', emissiveIntensity: 2.6 });
  const capMat = K.std('#111214', 0.5, 0.6);
  const lanterns = [];
  const n = 7;
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1);
    const z = -pz + 0.2 + u * (2 * pz - 0.4);
    const y = ph - 0.25 - Math.sin(u * PI) * 0.22;
    const L = new THREE.Group();
    L.position.set(px + 0.12, y, z);
    L.add(K.mesh(K.box(0.004, 0.12, 0.004), capMat, 0, 0.06, 0));
    const body = K.mesh(K.cyl(0.055, 0.055, 0.14, 8), lanternMat, 0, -0.07, 0);
    body.castShadow = false;
    L.add(body);
    L.add(K.mesh(K.cyl(0.065, 0.04, 0.03, 8), capMat, 0, 0.005, 0));
    L.add(K.mesh(K.cyl(0.04, 0.065, 0.03, 8), capMat, 0, -0.15, 0));
    const halo = K.sprite('#9fdcff', 0.42, 0.45);
    halo.position.set(0, -0.07, 0);
    L.add(halo);
    g.add(L);
    lanterns.push(L);
  }
  // 灯绳
  for (let i = 0; i < n - 1; i++) {
    const a = lanterns[i].position, b = lanterns[i + 1].position;
    const len = a.distanceTo(b);
    const m = K.mesh(K.box(0.006, 0.006, len), capMat, a.x, (a.y + b.y) / 2 + 0.12, (a.z + b.z) / 2, Math.atan2(a.y - b.y, b.z - a.z) * -1, 0, 0);
    m.castShadow = false;
    g.add(m);
  }
  // 暖灯：桌上的煤油灯
  const lampX = tx - 0.05, lampZ = -0.15;
  g.add(K.mesh(K.cyl(0.07, 0.08, 0.08, 10), brass, lampX, 0.91, lampZ));
  g.add(K.mesh(K.cyl(0.045, 0.06, 0.16, 10), K.std('#f0e8d8', 0.05, 0, { transparent: true, opacity: 0.35 }), lampX, 1.03, lampZ));
  const lamp = addLamp(THREE, K, g, lampX, 1.01, lampZ, { intensity: 6, distance: 6.5, bulb: 0.025, halo: 0.6, ly: 0.12 });
  // 地面薄雾：几团低矮的灰蓝软片，缓缓漂移
  const fogs = [];
  for (let i = 0; i < 6; i++) {
    const s = K.sprite('#8fa0b8', 1.6, 0.16, false);
    s.position.set(-0.6 + (i % 3) * 0.9, 0.3, -1.2 + Math.floor(i / 3) * 2.2);
    s.renderOrder = 5;
    g.add(s);
    fogs.push(s);
  }
  return {
    lamp, keeperX: hx + 0.5,
    tick: (t) => {
      lanterns.forEach((L, i) => {
        L.rotation.z = 0.05 * Math.sin(t * 1.3 + i);
        L.rotation.x = 0.04 * Math.sin(t * 1.1 + i * 1.7);
      });
      lanternMat.emissiveIntensity = 2.4 + 0.3 * Math.sin(t * 2.3);
      fogs.forEach((s, i) => {
        s.position.x = -0.6 + (i % 3) * 0.9 + 0.25 * Math.sin(t * 0.21 + i * 1.3);
        s.position.z = -1.2 + Math.floor(i / 3) * 2.2 + 0.2 * Math.sin(t * 0.17 + i);
        s.material.opacity = 0.12 + 0.05 * Math.sin(t * 0.4 + i * 2);
      });
      lamp.bulbMat.emissiveIntensity = 4 + 0.6 * Math.sin(t * 13) * Math.sin(t * 7);
    },
  };
}

// =====================================================================
// 流浪炊车：小推车改的炉灶，冒热气的大锅，雨棚
// =====================================================================
function buildCook(THREE, K, g) {
  const W = 3.2, D = 2.2, hx = D / 2;
  const wood = K.std('#6a4a30', 0.88);
  const woodDk = K.std('#4a3322', 0.9);
  const iron = K.std('#2c2e30', 0.55, 0.7);
  const steel = K.std('#9aa0a6', 0.3, 0.85);
  // 推车：车斗沿 z 摆放，两只大轮在 -z 端，推把朝 +z
  const cx = 0.15, deckY = 0.78;
  g.add(K.mesh(K.box(0.95, 0.1, 1.9), wood, cx, deckY, -0.2));
  for (const s of [1, -1]) g.add(K.mesh(K.box(0.04, 0.22, 1.9), woodDk, cx + s * 0.475, deckY + 0.13, -0.2));
  g.add(K.mesh(K.box(0.95, 0.22, 0.04), woodDk, cx, deckY + 0.13, -1.13));
  const wheel = (x, z) => {
    g.add(K.mesh(K.tor(0.36, 0.04, 6, 18), K.std('#3a2a1c', 0.8), x, 0.4, z, 0, PI / 2, 0));
    for (let i = 0; i < 8; i++) g.add(K.mesh(K.box(0.02, 0.7, 0.03), woodDk, x, 0.4, z, i * PI / 8, 0, 0));
    g.add(K.mesh(K.cyl(0.07, 0.07, 0.1, 10), iron, x, 0.4, z, 0, 0, PI / 2));
  };
  wheel(cx + 0.55, -0.7);
  wheel(cx - 0.55, -0.7);
  g.add(K.mesh(K.cyl(0.025, 0.025, 1.2, 6), iron, cx, 0.4, -0.7, 0, 0, PI / 2));
  for (const s of [1, -1]) {
    g.add(K.mesh(K.cyl(0.025, 0.025, 1.0, 6), woodDk, cx + s * 0.4, deckY - 0.05, 1.1, PI / 2 - 0.25, 0, 0));
    g.add(K.mesh(K.box(0.05, 0.75, 0.05), woodDk, cx + s * 0.4, 0.38, 0.55));
  }
  // 桶炉 + 烟囱 + 炉口火光
  const sx = cx, sz = -0.55;
  g.add(K.mesh(K.cyl(0.3, 0.3, 0.55, 14), iron, sx, deckY + 0.33, sz));
  g.add(K.mesh(K.tor(0.3, 0.02, 5, 16), K.std('#1a1b1c', 0.6, 0.6), sx, deckY + 0.6, sz, PI / 2, 0, 0));
  const fireMat = K.std('#ff9a3a', 0.6, 0, { emissive: '#ff5a10', emissiveIntensity: 3 });
  const fire = K.mesh(K.box(0.04, 0.14, 0.2), fireMat, sx + 0.29, deckY + 0.24, sz);
  fire.castShadow = false;
  g.add(fire);
  const fireHalo = K.sprite('#ff7a2a', 0.6, 0.5);
  fireHalo.position.set(sx + 0.36, deckY + 0.24, sz);
  g.add(fireHalo);
  g.add(K.mesh(K.cyl(0.05, 0.05, 1.6, 8), iron, sx - 0.2, deckY + 1.3, sz - 0.2));
  g.add(K.mesh(K.cone(0.1, 0.1, 8), iron, sx - 0.2, deckY + 2.15, sz - 0.2));
  // 大锅 + 锅盖斜搭
  g.add(K.mesh(K.cyl(0.27, 0.24, 0.25, 16, true), steel, sx, deckY + 0.73, sz));
  g.add(K.mesh(K.cyl(0.24, 0.24, 0.01, 16), K.std('#c9a26a', 0.3), sx, deckY + 0.78, sz));   // 汤面
  for (const s of [1, -1]) g.add(K.mesh(K.tor(0.04, 0.01, 4, 8), steel, sx, deckY + 0.8, sz + s * 0.28, 0, PI / 2, 0));
  g.add(K.mesh(K.cyl(0.27, 0.27, 0.02, 16), steel, sx + 0.3, deckY + 0.7, sz + 0.2, 0, 0, 1.2));
  // 车斗上：砧板、碗摞、菜筐
  g.add(K.mesh(K.box(0.4, 0.04, 0.5), K.std('#b08a5a', 0.8), cx, deckY + 0.07, 0.35));
  const bowl = K.std('#d8d2c4', 0.5);
  for (let i = 0; i < 5; i++) g.add(K.mesh(K.cyl(0.08, 0.05, 0.045, 12), bowl, cx + 0.25, deckY + 0.08 + i * 0.03, 0.55));
  g.add(K.mesh(K.box(0.35, 0.2, 0.35), K.std('#7a5a34', 0.9), cx - 0.22, deckY + 0.15, 0.6));
  const veg = [K.std('#b89a58', 0.8), K.std('#6a8a3a', 0.85)];
  for (let i = 0; i < 6; i++) g.add(K.mesh(K.sph(0.055, 8, 6), veg[i % 2], cx - 0.3 + (i % 3) * 0.08, deckY + 0.27, 0.53 + Math.floor(i / 3) * 0.12));
  // 雨棚：四根竹竿 + 红白条纹篷布
  const pole = K.std('#8a7650', 0.8);
  const th = 2.45;
  for (const x of [hx - 0.1, -hx + 0.15]) for (const z of [-W / 2 + 0.1, W / 2 - 0.1]) {
    g.add(K.mesh(K.cyl(0.03, 0.03, th + (x > 0 ? 0 : -0.25), 6), pole, x, (th + (x > 0 ? 0 : -0.25)) / 2, z));
  }
  const tilt = Math.atan2(0.25, D - 0.25);
  const stripeA = K.std('#7a2e24', 0.95), stripeB = K.std('#cfc4a8', 0.95);
  for (let i = 0; i < 8; i++) {
    const z = -W / 2 + 0.2 + i * (W - 0.1) / 8;
    g.add(K.mesh(K.box(D + 0.1, 0.03, (W - 0.1) / 8), i % 2 ? stripeA : stripeB, 0.0, th - 0.12 + 0.02, z - 0.0, 0, 0, tilt));
  }
  snowSlab(K, g, W - 0.3, D - 0.2, 0.1, 0.0, th - 0.02, 0, tilt, {});
  // 雨棚前沿挂着的勺子
  for (let i = 0; i < 3; i++) {
    const z = 0.2 + i * 0.2;
    g.add(K.mesh(K.box(0.012, 0.35, 0.012), steel, hx - 0.15, th - 0.38, z));
    g.add(K.mesh(K.sph(0.045, 8, 6), steel, hx - 0.15, th - 0.58, z, 0, 0, 0, 1, 0.5, 1));
  }
  // 小板凳、柴火堆
  const stool = (x, z) => {
    g.add(K.mesh(K.cyl(0.17, 0.17, 0.04, 10), wood, x, 0.42, z));
    for (let i = 0; i < 3; i++) {
      const a = i * PI * 2 / 3;
      g.add(K.mesh(K.cyl(0.018, 0.018, 0.42, 5), woodDk, x + Math.cos(a) * 0.11, 0.2, z + Math.sin(a) * 0.11));
    }
  };
  stool(hx - 0.35, W / 2 - 0.45);
  stool(hx - 0.3, 1.0);
  for (let i = 0; i < 9; i++) g.add(K.mesh(K.cyl(0.05, 0.05, 0.5, 6), K.std('#5a4028', 0.9), -hx + 0.3 + (i % 3) * 0.1, 0.06 + Math.floor(i / 3) * 0.09, -W / 2 + 0.4, 0, 0, PI / 2));
  g.add(K.mesh(K.box(0.25, 0.35, 0.16), K.std('#7a2a1a', 0.5, 0.4), -hx + 0.4, 0.18, 0.9));   // 油桶
  snowMound(K, g, -0.2, W / 2 - 0.22, 0.6, 0.25, 0.2);
  snowMound(K, g, -hx + 0.25, 0.2, 0.25, 0.3, 0.9);
  // 暖灯：棚前沿吊灯
  const lx = hx - 0.35, ly = th - 0.5, lz = -0.3;
  g.add(K.mesh(K.box(0.01, 0.3, 0.01), iron, lx, ly + 0.2, lz));
  const lamp = addLamp(THREE, K, g, lx, ly, lz, { intensity: 6.5, distance: 7 });
  // 蒸汽：半透明白色软片，从锅里升起、变大、变淡
  const steam = [];
  const smoke = [];
  for (let i = 0; i < 4; i++) {
    const s = K.sprite('#4e5257', 0.5, 0.3, false);
    s.renderOrder = 6;
    g.add(s);
    smoke.push(s);
  }
  for (let i = 0; i < 8; i++) {
    // 偏灰的暖白：衬在雪地上是一团灰白雾气，衬在夜空上是亮的蒸汽
    const s = K.sprite('#c2c6cb', 0.6, 0.3, false);
    s.renderOrder = 6;
    g.add(s);
    steam.push(s);
  }
  return {
    lamp, keeperX: hx + 0.5,
    tick: (t) => {
      steam.forEach((s, i) => {
        const ph = (t * 0.32 + i / steam.length) % 1;
        // 热气从锅里升起，被风带向摊前（+X），飘出雨棚前沿后在夜空下看得见
        s.position.set(sx + 0.08 * Math.sin(t * 0.9 + i * 2) + ph * ph * 1.1, deckY + 0.85 + ph * 1.5, sz + 0.06 * Math.cos(t * 0.7 + i) + ph * 0.2);
        s.scale.setScalar(0.4 + ph * 0.9);
        s.material.opacity = 0.75 * Math.sin(ph * PI) * (1 - ph * 0.3);
        s.material.rotation = i + t * 0.2;
      });
      // 烟囱冒的煤烟
      smoke.forEach((s, i) => {
        const ph = (t * 0.22 + i / smoke.length) % 1;
        s.position.set(sx - 0.2 + ph * 0.35, deckY + 2.2 + ph * 1.0, sz - 0.2 + 0.05 * Math.sin(t + i));
        s.scale.setScalar(0.25 + ph * 0.8);
        s.material.opacity = 0.55 * Math.sin(ph * PI);
        s.material.rotation = i * 1.7 + t * 0.15;
      });
      const f = 0.85 + 0.15 * Math.sin(t * 9) * Math.sin(t * 4.3);
      fireMat.emissiveIntensity = 3 * f;
      fireHalo.material.opacity = 0.45 * f;
    },
  };
}

// =====================================================================
// 军需倒爷帐篷：军绿人字帐篷，衣架挂大衣、羽绒服，地上床垫睡袋
// =====================================================================
function buildArmy(THREE, K, g) {
  const W = 3.8, D = 2.4, hx = D / 2;
  const olive = K.std('#4b5537', 0.92);
  const oliveDk = K.std('#3a4229', 0.93);
  const pole = K.std('#2e3326', 0.6, 0.4);
  const ridgeY = 2.75, eaveY = 1.55, ridgeX = -0.15;
  // 两坡顶
  const back = { x0: -hx + 0.05, x1: ridgeX };
  const front = { x0: ridgeX, x1: hx - 0.15 };
  for (const p of [back, front]) {
    const dx = p.x1 - p.x0, dy = p === back ? ridgeY - eaveY : eaveY + 0.25 - ridgeY;
    const len = Math.hypot(dx, dy);
    const ang = Math.atan2(dy, dx);
    const y0 = p === back ? eaveY : ridgeY;
    g.add(K.mesh(K.box(len, 0.04, W), olive, (p.x0 + p.x1) / 2, y0 + dy / 2, 0, 0, 0, ang));
    snowSlab(K, g, W - 0.15, len - 0.1, 0.12, (p.x0 + p.x1) / 2, y0 + dy / 2 + 0.07, 0, ang, {});
  }
  g.add(K.mesh(K.cyl(0.035, 0.035, W + 0.1, 8), pole, ridgeX, ridgeY, 0, PI / 2, 0, 0));
  for (const z of [-W / 2 + 0.05, W / 2 - 0.05]) {
    g.add(K.mesh(K.cyl(0.03, 0.03, ridgeY, 8), pole, ridgeX, ridgeY / 2, z));
    g.add(K.mesh(K.cyl(0.025, 0.025, eaveY + 0.25, 8), pole, hx - 0.15, (eaveY + 0.25) / 2, z));
  }
  // 后墙
  g.add(K.mesh(K.box(0.04, eaveY, W), oliveDk, -hx + 0.07, eaveY / 2, 0));
  // 两端山墙（三角形）
  const shape = new THREE.Shape();
  shape.moveTo(-hx + 0.05, 0);
  shape.lineTo(-hx + 0.05, eaveY);
  shape.lineTo(ridgeX, ridgeY);
  shape.lineTo(hx - 0.15, eaveY + 0.25);
  shape.lineTo(hx - 0.15, 0.0);
  shape.lineTo(hx - 0.6, 0.0);
  shape.lineTo(hx - 0.6, 1.2);
  shape.lineTo(-0.7, 1.4);
  shape.lineTo(-0.7, 0);
  shape.closePath();
  const gable = new THREE.ShapeGeometry(shape);
  K.geoCache.set('gable', gable);
  const gableMat = K.std('#454e33', 0.93, 0, { side: THREE.DoubleSide });
  for (const z of [-W / 2, W / 2]) g.add(K.mesh(gable, gableMat, 0, 0, z));
  // 前沿卷起的门帘
  g.add(K.mesh(K.cyl(0.08, 0.08, W - 0.1, 10), oliveDk, hx - 0.15, eaveY + 0.2, 0, PI / 2, 0, 0));
  for (const z of [-1.2, 0, 1.2]) g.add(K.mesh(K.box(0.02, 0.2, 0.03), K.std('#2a2a22', 0.8), hx - 0.08, eaveY + 0.15, z));
  // 拉绳 + 地钉（两端）
  const rope = K.std('#8a8060', 0.9);
  // 门帘系绳
  for (const z of [-0.6, 0.6]) g.add(K.mesh(K.box(0.012, 0.32, 0.012), rope, hx - 0.07, eaveY + 0.05, z));
  // 衣架：钢管架 + 挂着的大衣
  const rack = K.std('#5a5f63', 0.4, 0.8);
  const rx = 0.25, rh = 1.8;
  for (const z of [-1.55, 0.25]) g.add(K.mesh(K.cyl(0.02, 0.02, rh, 6), rack, rx, rh / 2, z));
  g.add(K.mesh(K.cyl(0.02, 0.02, 1.85, 6), rack, rx, rh, -0.65, PI / 2, 0, 0));
  for (const z of [-1.55, 0.25]) g.add(K.mesh(K.box(0.5, 0.03, 0.04), rack, rx, 0.02, z));
  const hanger = K.std('#2a2a2a', 0.5, 0.6);
  const coat = (z, kind) => {
    const c = new THREE.Group();
    c.position.set(rx, rh, z);
    c.add(K.mesh(K.tor(0.03, 0.005, 4, 8, PI * 1.4), hanger, 0, 0.02, 0, 0, PI / 2, 0));
    c.add(K.mesh(K.box(0.02, 0.02, 0.4), hanger, 0, -0.07, 0, 0, 0, 0));
    if (kind === 'army') {
      const m = K.std('#4a5236', 0.93);
      c.add(K.mesh(K.cyl(0.19, 0.25, 1.05, 10), m, 0, -0.62, 0, 0, 0, 0, 0.45, 1, 1));
      c.add(K.mesh(K.tor(0.1, 0.05, 6, 12), K.std('#6f6352', 1, 0, { flatShading: true }), 0, -0.13, 0, PI / 2, 0, 0, 0.6, 1, 1));
      for (const s of [1, -1]) c.add(K.mesh(K.cyl(0.06, 0.055, 0.6, 8), m, 0, -0.42, s * 0.22, s * 0.12, 0, 0, 0.8, 1, 1));
      for (const y of [-0.35, -0.5, -0.65]) c.add(K.mesh(K.sph(0.015, 5, 4), K.std('#9a8146', 0.35, 0.75), -0.09, y, 0.04));
    } else if (kind === 'down') {
      const m = K.std('#c8461f', 0.55);
      for (let i = 0; i < 5; i++) c.add(K.mesh(K.sph(0.24, 12, 8), m, 0, -0.2 - i * 0.13, 0, 0, 0, 0, 0.5, 0.3, 0.9 - i * 0.03));
      for (const s of [1, -1]) c.add(K.mesh(K.cap(0.075, 0.42, 3, 8), m, 0, -0.38, s * 0.24, s * 0.1, 0, 0));
    } else {
      const m = K.std(kind === 'grey' ? '#6a6e72' : '#2e3a4a', 0.9);
      c.add(K.mesh(K.cyl(0.18, 0.21, 0.75, 10), m, 0, -0.47, 0, 0, 0, 0, 0.42, 1, 1));
      for (const s of [1, -1]) c.add(K.mesh(K.cyl(0.055, 0.05, 0.55, 8), m, 0, -0.4, s * 0.2, s * 0.1, 0, 0, 0.8, 1, 1));
    }
    c.rotation.y = 0.0;
    g.add(c);
  };
  coat(-1.35, 'army');
  coat(-0.9, 'down');
  coat(-0.45, 'army');
  coat(0.02, 'grey');
  // 床垫（条纹）两张叠放 + 睡袋
  const tick = K.std('#d6d2c2', 0.9), stripe = K.std('#3a5a7a', 0.9);
  for (let k = 0; k < 2; k++) {
    const y = 0.08 + k * 0.16;
    g.add(K.mesh(K.box(0.85, 0.15, 1.6), tick, -0.45 + k * 0.04, y, 0.95, 0, k * 0.05, 0));
    for (let i = 0; i < 4; i++) g.add(K.mesh(K.box(0.86, 0.152, 0.04), stripe, -0.45 + k * 0.04, y, 0.3 + i * 0.4, 0, k * 0.05, 0));
  }
  const bagA = K.std('#3d4a2c', 0.75), bagB = K.std('#24334a', 0.75), strap = K.std('#1a1a1a', 0.8);
  g.add(K.mesh(K.cap(0.17, 1.2, 4, 10), bagA, -0.4, 0.42, 1.05, PI / 2, 0, 0, 1, 1, 0.55));
  for (let i = 0; i < 3; i++) {
    const z = 0.45 + i * 0.45;
    g.add(K.mesh(K.cyl(0.18, 0.18, 0.38, 12), i % 2 ? bagB : bagA, 0.55, 0.18, z, 0, 0, PI / 2));
    for (const dx of [-0.1, 0.1]) g.add(K.mesh(K.cyl(0.185, 0.185, 0.03, 12), strap, 0.55 + dx, 0.18, z, 0, 0, PI / 2));
  }
  // 弹药箱、油桶
  const crate = K.std('#4a5236', 0.85, 0.2);
  g.add(K.mesh(K.box(0.5, 0.3, 0.32), crate, -hx + 0.4, 0.15, -1.45));
  g.add(K.mesh(K.box(0.5, 0.3, 0.32), crate, -hx + 0.42, 0.45, -1.43, 0, 0.1, 0));
  g.add(K.mesh(K.box(0.3, 0.42, 0.18), K.std('#3a4a2a', 0.6, 0.4), hx - 0.45, 0.21, -1.6));
  snowMound(K, g, -hx + 0.22, 0.0, 0.2, 0.4, 1.6);
  snowMound(K, g, 0.4, -W / 2 + 0.22, 0.8, 0.3, 0.22);
  // 暖灯：门口挂马灯
  const lx = hx - 0.3, ly = eaveY + 0.0, lz = 0.55;
  g.add(K.mesh(K.box(0.008, 0.18, 0.008), pole, lx, ly + 0.22, lz));
  g.add(K.mesh(K.cyl(0.07, 0.07, 0.05, 10), K.std('#2a2d26', 0.5, 0.6), lx, ly + 0.12, lz));
  g.add(K.mesh(K.cyl(0.06, 0.06, 0.15, 10), K.std('#f0e8d8', 0.05, 0, { transparent: true, opacity: 0.3 }), lx, ly, lz));
  g.add(K.mesh(K.cyl(0.075, 0.075, 0.03, 10), K.std('#2a2d26', 0.5, 0.6), lx, ly - 0.09, lz));
  const lamp = addLamp(THREE, K, g, lx, ly, lz, { intensity: 6.5, distance: 7.5, bulb: 0.035 });
  return { lamp, keeperX: hx + 0.5 };
}

const BUILDERS = { shop_yeti: buildYeti, shop_rat: buildRat, shop_scrap: buildScrap, shop_fog: buildFog, shop_cook: buildCook, shop_army: buildArmy };

// =====================================================================
// 主入口
// =====================================================================
export function buildRoadsideProp(THREE, kind) {
  const K = makeKit(THREE);
  const group = new THREE.Group();
  group.name = 'prop_' + kind;
  let tick = null;
  let lamp = null;
  if (kind === 'chest') {
    tick = buildChest(THREE, K, group);
  } else {
    const b = BUILDERS[kind] || BUILDERS.shop_yeti;
    const r = b(THREE, K, group);
    lamp = r.lamp;
    group.userData.light = r.lamp.light;
    tick = r.tick || null;
  }
  // 尺寸：只算实体网格（不含光晕贴片、点光源）
  const bb = new THREE.Box3();
  const tmp = new THREE.Box3();
  group.updateMatrixWorld(true);
  group.traverse((o) => {
    if (!o.isMesh || o.userData.noBounds) return;
    tmp.makeEmpty();
    const pos = o.geometry.attributes.position;
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) tmp.expandByPoint(v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld));
    bb.union(tmp);
  });
  bb.min.y = Math.max(bb.min.y, 0);
  const size = new THREE.Vector3();
  bb.getSize(size);
  group.userData.bounds = { min: bb.min.clone(), max: bb.max.clone() };
  if (kind !== 'chest') {
    // 店主站位：结构最前沿再往 +X 走 0.5 米；clearZone 是摊前约 1 米的空地（局部 x 范围）
    group.userData.keeperSpot = { x: +(bb.max.x + 0.5).toFixed(3), y: 0, z: 0 };
    group.userData.clearZone = { x0: +bb.max.x.toFixed(3), x1: +(bb.max.x + 1).toFixed(3) };
  }

  function update(dt = 0, t = 0, open01 = 0) {
    if (kind === 'chest') { tick(dt, t, open01); return; }
    if (lamp) {
      // 灯泡轻微呼吸闪动
      const f = 0.94 + 0.06 * Math.sin(t * 5.3) * Math.sin(t * 2.1);
      lamp.bulbMat.emissiveIntensity = 4 * f;
      lamp.halo.material.opacity = 0.55 * f;
      if (lamp.light) lamp.light.intensity = lamp.baseI * f;
    }
    if (tick) tick(t, dt);
  }
  update(0, 0, 0);

  return {
    group,
    width: +size.z.toFixed(3),
    depth: +size.x.toFixed(3),
    height: +size.y.toFixed(3),
    update,
    dispose() {
      K.matCache.forEach((m) => m.dispose());
      K.geoCache.forEach((g) => g.dispose());
      group.traverse((o) => { if (o.isSprite) o.material.dispose(); });
    },
  };
}
