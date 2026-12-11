// 像素 / 跨次元特色车：四台体素（小方块拼成）风格的 3D 车模
// 说明：
//  - 本模块不自己引入 three，所有函数第一个参数传入 THREE 命名空间。
//  - 每台车由约 0.12～0.2 米的倒角小方块拼成，每种材质一个 InstancedMesh，只保留外壳方块。
//  - 局部坐标：车头朝 -Z（车头在 z = -L/2），车尾 +Z，地面 y = 0，左右居中 x = 0。
//  - 不在模块里加任何灯光对象，发光全部用材质自发光完成，避免改变主场景的灯光数量。

export const VOXEL_CAR_IDS = ['px_neon', 'px_mecha', 'px_bus', 'px_hover'];

export const VOXEL_CAR_INFO = {
  px_neon: { name: '霓虹像素跑车「残影」', short: '残影' },
  px_mecha: { name: '方块机甲战车「像素巨像」', short: '像素巨像' },
  px_bus: { name: '八比特校车「存档点」', short: '存档点' },
  px_hover: { name: '跨次元穿梭车「裂隙」', short: '裂隙' },
};

// ---------- 公共工具 ----------

// 固定种子的随机数，保证每次生成的色差完全一样
function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 单位倒角立方体（边长 1）：6 个面 + 12 条倒角边 + 8 个角，共 44 个三角形。
// 倒角让每一块方块的边缘都能接住高光，拼在一起时有清晰的像素缝。
const GEO_CACHE = new WeakMap();
function voxelGeo(THREE) {
  const hit = GEO_CACHE.get(THREE);
  if (hit) return hit;
  const h = 0.5;
  const a = 0.5 - 0.06;
  const pos = [];
  const P = (g, k) => {
    const v = [g[0] * a, g[1] * a, g[2] * a];
    v[k] = g[k] * h;
    return v;
  };
  const tri = (A, B, C, out) => {
    const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2];
    const vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    if (nx * out[0] + ny * out[1] + nz * out[2] < 0) { const T = B; B = C; C = T; }
    pos.push(...A, ...B, ...C);
  };
  const S = [-1, 1];
  // 六个面
  for (let k = 0; k < 3; k++) {
    for (const s of S) {
      const u = (k + 1) % 3, v = (k + 2) % 3;
      const cs = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([su, sv]) => {
        const g = [0, 0, 0];
        g[k] = s; g[u] = su; g[v] = sv;
        return P(g, k);
      });
      const out = [0, 0, 0]; out[k] = s;
      tri(cs[0], cs[1], cs[2], out);
      tri(cs[0], cs[2], cs[3], out);
    }
  }
  // 十二条倒角边
  for (const [k, l] of [[0, 1], [0, 2], [1, 2]]) {
    const m = 3 - k - l;
    for (const sk of S) {
      for (const sl of S) {
        const g = (sm) => { const r = [0, 0, 0]; r[k] = sk; r[l] = sl; r[m] = sm; return r; };
        const A = P(g(-1), k), B = P(g(1), k), C = P(g(1), l), D = P(g(-1), l);
        const out = [0, 0, 0]; out[k] = sk; out[l] = sl;
        tri(A, B, C, out);
        tri(A, C, D, out);
      }
    }
  }
  // 八个角
  for (const x of S) for (const y of S) for (const z of S) {
    const g = [x, y, z];
    tri(P(g, 0), P(g, 1), P(g, 2), g);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals(); // 非索引几何：得到每个面的平直法线
  geo.computeBoundingSphere();
  GEO_CACHE.set(THREE, geo);
  return geo;
}

// 材质表 → 每台车每次都新建材质（尾灯材质被主程序改写时不会串到别的车上）
// 字段：c 颜色，m 金属度，r 粗糙度，j 方块间明暗随机差，e 自发光颜色，ei 自发光强度，op 不透明度，add 叠加混合
function makeMats(THREE, defs) {
  const out = {};
  for (const [key, d] of Object.entries(defs)) {
    const trans = d.op != null && d.op < 1;
    const mat = new THREE.MeshStandardMaterial({
      color: 0xffffff, // 真正的颜色放在每个方块的实例颜色里
      metalness: d.m ?? 0.2,
      roughness: d.r ?? 0.6,
      emissive: new THREE.Color(d.e || '#000000'),
      emissiveIntensity: d.e ? (d.ei ?? 2) : 0,
      transparent: trans,
      opacity: d.op ?? 1,
      depthWrite: !trans,
      blending: d.add ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    mat.name = 'vox_' + key;
    const entry = { mat, def: d, base: d.ei ?? (d.e ? 2 : 0), halo: null };
    // 光晕：游戏没有泛光后期，用一层放大的叠加半透明方块模拟发光外溢
    if (d.halo) {
      entry.halo = new THREE.MeshBasicMaterial({
        color: new THREE.Color(d.e), transparent: true, opacity: d.haloOp ?? 0.12,
        blending: THREE.AdditiveBlending, depthWrite: false,
      });
      entry.halo.name = 'vox_halo_' + key;
      entry.haloBase = d.haloOp ?? 0.12;
    }
    out[key] = entry;
  }
  return out;
}

// 手动摆放的实例网格（履带、碎片、残影等每帧改位置的东西）：同样把颜色写进实例颜色
function instMesh(THREE, M, n, name) {
  const m = new THREE.InstancedMesh(voxelGeo(THREE), M.mat, n);
  const c = new THREE.Color(M.def.c);
  for (let i = 0; i < n; i++) m.setColorAt(i, c);
  if (m.instanceColor) m.instanceColor.needsUpdate = true;
  m.frustumCulled = false; // 每帧改矩阵，包围球会过期，干脆不剔除
  m.name = 'vox_' + name;
  return m;
}

// 方块收集器：按材质分组记录位置和尺寸
function voxSet() {
  const by = {};
  return {
    by,
    put(key, x, y, z, sx, sy = sx, sz = sx) {
      (by[key] || (by[key] = [])).push(x, y, z, sx, sy, sz);
    },
  };
}

// 把收集到的方块生成 InstancedMesh（每种材质一个）挂到 parent 上
function emitVox(THREE, vs, mats, parent, rand) {
  const meshes = {};
  const geo = voxelGeo(THREE);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const p = new THREE.Vector3();
  const sc = new THREE.Vector3();
  const col = new THREE.Color();
  for (const key of Object.keys(vs.by)) {
    const arr = vs.by[key];
    const n = arr.length / 6;
    const M = mats[key];
    if (!M) throw new Error('体素车缺少材质：' + key);
    const mesh = new THREE.InstancedMesh(geo, M.mat, n);
    const base = new THREE.Color(M.def.c);
    for (let i = 0; i < n; i++) {
      p.set(arr[i * 6], arr[i * 6 + 1], arr[i * 6 + 2]);
      sc.set(arr[i * 6 + 3], arr[i * 6 + 4], arr[i * 6 + 5]);
      m4.compose(p, q, sc);
      mesh.setMatrixAt(i, m4);
      col.copy(base);
      // 每块方块亮度按比例上下浮动一点，做出像素画里的手工色差，但不会变成噪点
      if (M.def.j) col.multiplyScalar(1 + (rand() - 0.5) * 2 * M.def.j);
      mesh.setColorAt(i, col);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    const trans = M.def.op != null && M.def.op < 1;
    mesh.castShadow = !trans && M.def.shadow !== false;
    mesh.receiveShadow = !trans;
    mesh.name = 'vox_' + key;
    mesh.computeBoundingSphere();
    mesh.computeBoundingBox();
    parent.add(mesh);
    meshes[key] = mesh;
    if (M.halo) {
      const hm = new THREE.InstancedMesh(geo, M.halo, n);
      const f = M.def.halo;
      for (let i = 0; i < n; i++) {
        p.set(arr[i * 6], arr[i * 6 + 1], arr[i * 6 + 2]);
        sc.set(arr[i * 6 + 3] * f, arr[i * 6 + 4] * f, arr[i * 6 + 5] * f);
        m4.compose(p, q, sc);
        hm.setMatrixAt(i, m4);
      }
      hm.instanceMatrix.needsUpdate = true;
      hm.castShadow = false;
      hm.receiveShadow = false;
      hm.renderOrder = 2;
      hm.name = 'vox_halo_' + key;
      hm.computeBoundingSphere();
      hm.computeBoundingBox();
      parent.add(hm);
    }
  }
  return meshes;
}

// 三维格子：先在格子里“填像素”，再只把露在外面的方块生成出来
function makeGrid(nx, ny, nz) {
  const a = new Array(nx * ny * nz).fill(null);
  const inb = (i, j, k) => i >= 0 && j >= 0 && k >= 0 && i < nx && j < ny && k < nz;
  const idx = (i, j, k) => (k * ny + j) * nx + i;
  return {
    nx, ny, nz,
    get: (i, j, k) => (inb(i, j, k) ? a[idx(i, j, k)] : null),
    set: (i, j, k, v) => { if (inb(i, j, k)) a[idx(i, j, k)] = v; },
    each(fn) {
      for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const v = a[idx(i, j, k)];
        if (v) fn(i, j, k, v);
      }
    },
  };
}

const NB = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
// 只输出至少有一面露在外面的方块；slabOf 用于把车身切成几段（段与段之间的接缝也算露在外面）
function gridToVox(g, s, pos, pick, slabOf = null) {
  g.each((i, j, k, v) => {
    let vis = false;
    const my = slabOf ? slabOf(i, j, k) : 0;
    for (const [di, dj, dk] of NB) {
      const w = g.get(i + di, j + dj, k + dk);
      if (!w || (slabOf && slabOf(i + di, j + dj, k + dk) !== my)) { vis = true; break; }
    }
    if (!vis) return;
    const [x, y, z] = pos(i, j, k);
    pick(i, j, k).put(v, x, y, z, s, s, s);
  });
}

// 像素圆盘车轮：在 YZ 平面里画一个像素圆，沿 X 方向叠 width 层。
// 返回的 Group 轴心在轮心，只设 position，不带旋转，主程序直接绕自身 X 轴转它。
function voxelWheel(THREE, mats, rand, { R, s, width, side, ring, rollR }) {
  const g = new THREE.Group();
  const vs = voxSet();
  const n = Math.floor(R);
  for (let a = -n; a <= n; a++) {
    for (let b = -n; b <= n; b++) {
      const d2 = a * a + b * b;
      if (d2 > R * R) continue;
      for (let w = 0; w < width; w++) {
        const outer = side < 0 ? w === 0 : w === width - 1;
        const key = ring(a, b, d2, outer);
        if (!key) continue;
        vs.put(key, (w - (width - 1) / 2) * s, b * s, a * s, s);
      }
    }
  }
  emitVox(THREE, vs, mats, g, rand);
  g.userData.r = rollR; // 滚动半径（米）：主程序可用 speedMs / r 算每帧转角
  return g;
}

const clamp01 = (v) => Math.max(0, Math.min(1, v));
// 同时调自发光强度和光晕透明度（k = 相对基准的倍数）
function glow(M, k) {
  M.mat.emissiveIntensity = M.base * k;
  if (M.halo) M.halo.opacity = M.haloBase * Math.min(1.6, k);
}
const frac = (v) => v - Math.floor(v);

// ======================================================================
// 1. 霓虹像素跑车「残影」
// ======================================================================
function buildNeon(THREE) {
  const rand = mulberry(101);
  const s = 0.125;
  const nx = 15, ny = 10, nz = 35;
  const L = nz * s, W = nx * s;
  const mats = makeMats(THREE, {
    paint: { c: '#22262f', m: 0.5, r: 0.26, j: 0.06 },
    paintT: { c: '#2e3340', m: 0.5, r: 0.22, j: 0.05 },
    carbon: { c: '#2b2f39', m: 0.45, r: 0.4, j: 0.06 },
    glass: { c: '#0c1a28', m: 0.95, r: 0.05, j: 0.03 },
    grille: { c: '#08090b', m: 0.4, r: 0.7 },
    mag: { c: '#5a0638', e: '#ff1493', ei: 1.35, halo: 1.55, haloOp: 0.1 },
    cyan: { c: '#033a46', e: '#00d8ff', ei: 1.3, halo: 1.55, haloOp: 0.09 },
    head: { c: '#d8ecff', e: '#e4f6ff', ei: 2.6, halo: 1.5, haloOp: 0.12 },
    tail: { c: '#2a0006', e: '#ff1f3a', ei: 3.0 },
    tire: { c: '#111216', m: 0.1, r: 0.86, j: 0.05 },
    hub: { c: '#555d69', m: 0.85, r: 0.3, j: 0.04 },
    rim: { c: '#033a46', e: '#00d8ff', ei: 1.5 },
    spoke: { c: '#5a0638', e: '#ff1493', ei: 1.4 },
    ghostM: { c: '#ff1493', e: '#ff1493', ei: 1.0, op: 0.35, add: true },
    ghostC: { c: '#00d8ff', e: '#00d8ff', ei: 1.0, op: 0.3, add: true },
  });

  const g = makeGrid(nx, ny, nz);
  const wheelK = [6, 28];
  const wR = 0.3125; // 轮半径（5 格像素圆）
  // 座舱顶高（按车长方向）：前挡斜、车顶平、后窗溜背
  const cabinTop = { 11: 6, 12: 6, 13: 7, 14: 7, 15: 8, 16: 8, 17: 8, 18: 8, 19: 8, 20: 8, 21: 8, 22: 7, 23: 7, 24: 7, 25: 6, 26: 6, 27: 6 };
  // 车身上沿高度：车头低、往后逐级抬高（像素楔形）
  const hbOf = (k) => (k <= 1 ? 3 : k <= 4 ? 4 : 5);
  // 车身半宽：前后翼子板最宽，车门处收一格（可乐瓶腰线）
  const hwOf = (k) => (k === 0 ? 5 : k === 1 ? 6 : k === nz - 1 ? 6 : (k >= 11 && k <= 20) ? 6 : 7);

  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const ax = Math.abs(i - 7);
    const hb = hbOf(k), hw = hwOf(k);
    let key = null;
    if (j >= 1 && j <= hb && ax <= hw) key = 'paint';
    // 座舱
    if (!key && cabinTop[k] !== undefined && j >= 6 && j <= cabinTop[k]) {
      const cw = j >= 8 ? 4 : 5;
      if (ax <= cw) {
        if (j === 8) key = ax === 4 ? 'cyan' : 'paintT';
        else if (ax === 5) key = ((k >= 14 && k <= 17) || (k >= 19 && k <= 22)) ? 'glass' : 'paint';
        else key = 'glass';
      }
    }
    // 轮拱
    if (key && ax >= 5 && j <= 4) {
      for (const wk of wheelK) {
        const dz = (k - wk) * s, dy = (j + 0.5) * s - wR;
        if (dz * dz + dy * dy < 0.47 * 0.47) key = null;
      }
    }
    if (!key) continue;
    if (key === 'paint') {
      // 顶面（机盖、尾盖）用略亮的漆，追尾视角能看出车身轮廓
      if (j === hb && ax < hw) key = 'paintT';
      // 肩线品红像素边线：沿车身上沿外圈一路走，随腰线台阶起伏
      if (ax === hw && j === hb && k >= 2) key = 'mag';
      // 侧裙青色像素线
      if (ax === hw && j === 1 && k >= 10 && k <= 22) key = 'cyan';
      // 机盖两条散热格栅
      if (j === hb && k >= 5 && k <= 9 && ax >= 2 && ax <= 3 && k % 2 === 1) key = 'grille';
      // 车头
      if (k === 0) {
        if (j === 1) key = 'cyan';
        else if (j === 2 && ax <= 3) key = 'grille';
        else if (j === 3 && ax >= 3) key = 'head';
      }
      if (k === 1 && ax === 6 && j === 3) key = 'head';
      // 车尾
      if (k === nz - 1) {
        if (j === 4) key = 'tail';
        else if (j === 1) key = ax % 2 === 0 ? 'cyan' : 'grille';
        else if (j === 2 && (ax === 2 || ax === 3)) key = 'mag';
        else if (j === 2 || j === 3) key = 'carbon';
      }
      if (k === nz - 2 && ax === 7 && j === 4) key = 'tail';
    }
    g.set(i, j, k, key);
  }
  // 尾翼：两根立柱 + 整幅翼板 + 端板；后缘一条青色像素线，端板外缘品红
  for (let k = 31; k <= 34; k++) {
    for (let i = 0; i < nx; i++) {
      const ax = Math.abs(i - 7);
      g.set(i, 7, k, k === 34 ? 'cyan' : 'carbon');
      if (ax === 7) g.set(i, 6, k, k === 34 ? 'mag' : 'carbon');
    }
  }
  for (const i of [4, 10]) g.set(i, 6, 32, 'carbon');
  // 后视镜
  for (const i of [1, 13]) g.set(i, 6, 13, 'paint');

  const body = new THREE.Group();
  body.name = 'px_neon';
  const vs = voxSet();
  gridToVox(g, s, (i, j, k) => [(i - 7) * s, (j + 0.5) * s, (k - 17) * s], () => vs);
  const meshes = emitVox(THREE, vs, mats, body, rand);

  // 车轮：5×5 像素圆，外侧一个发光十字，转起来能看清
  const wheels = [];
  for (const wk of wheelK) {
    for (const side of [-1, 1]) {
      const w = voxelWheel(THREE, mats, rand, {
        R: 2.6, s, width: 2, side, rollR: wR,
        ring: (a, b, d2, outer) => {
          if (d2 >= 4) return 'tire';
          if (!outer) return 'hub';
          if (d2 === 0) return 'hub';
          if (d2 === 1) return 'rim';
          return 'spoke';
        },
      });
      w.position.set(side * (0.9375 - s), wR, (wk - 17) * s);
      body.add(w);
      wheels.push(w);
    }
  }

  // 残影：车速越快，肩线和尾翼两端拖出的像素残影越明显
  const ghostRows = [
    { key: 'ghostM', x: -0.875, y: 0.69 }, { key: 'ghostM', x: 0.875, y: 0.69 },
    { key: 'ghostC', x: -0.875, y: 0.94 }, { key: 'ghostC', x: 0.875, y: 0.94 },
  ];
  const PER = 5;
  const ghostMesh = {};
  for (const key of ['ghostM', 'ghostC']) {
    const n = ghostRows.filter((r) => r.key === key).length * PER;
    const m = instMesh(THREE, mats[key], n, key);
    m.castShadow = false;
    m.receiveShadow = false;
    m.name = 'vox_' + key;
    body.add(m);
    ghostMesh[key] = m;
  }
  const tm = new THREE.Matrix4(), tq = new THREE.Quaternion(), tp = new THREE.Vector3(), ts = new THREE.Vector3();
  let ghostPhase = 0;
  function placeGhost() {
    const cnt = { ghostM: 0, ghostC: 0 };
    ghostRows.forEach((r, ri) => {
      for (let n = 0; n < PER; n++) {
        const u = frac(n / PER + ghostPhase + (ri % 2) * 0.1);
        const sz = s * (1 - u * 0.8);
        tp.set(r.x, r.y, L / 2 + 0.1 + u * 1.5);
        ts.set(sz, sz, s * 2.2 * (1 - u * 0.5));
        tm.compose(tp, tq, ts);
        ghostMesh[r.key].setMatrixAt(cnt[r.key]++, tm);
      }
    });
    ghostMesh.ghostM.instanceMatrix.needsUpdate = true;
    ghostMesh.ghostC.instanceMatrix.needsUpdate = true;
  }
  placeGhost();

  function update(dt, t, speedMs) {
    const sp = Math.abs(speedMs || 0);
    const br = 0.5 + 0.5 * Math.sin(t * 2.2);
    glow(mats.mag, 0.85 + 0.25 * br);
    glow(mats.cyan, 0.85 + 0.25 * (1 - br));
    const boost = 1 + clamp01(sp / 30) * 0.3;
    glow(mats.rim, boost);
    glow(mats.spoke, boost);
    const k = clamp01((sp - 1) / 18);
    const vis = k > 0.01;
    ghostMesh.ghostM.visible = vis;
    ghostMesh.ghostC.visible = vis;
    if (vis) {
      ghostPhase = frac(ghostPhase + (dt || 0) * (0.5 + sp * 0.04));
      mats.ghostM.mat.opacity = 0.35 * k;
      mats.ghostC.mat.opacity = 0.3 * k;
      placeGhost();
    }
  }
  update(0, 0, 0);

  return {
    body, wheels, tails: [meshes.tail],
    L, W, H: 9 * s, roofY: 9 * s, headY: 3.5 * s, hover: false, update,
  };
}

// ======================================================================
// 2. 方块机甲战车「像素巨像」
// ======================================================================
function buildMecha(THREE) {
  const rand = mulberry(202);
  const s = 0.2;
  const nx = 13, ny = 10, nz = 28;
  const L = nz * s, W = nx * s;
  const mats = makeMats(THREE, {
    armor: { c: '#6a7b45', m: 0.22, r: 0.58, j: 0.1 },
    armorD: { c: '#3f4c2c', m: 0.25, r: 0.62, j: 0.06 },
    armorT: { c: '#84975a', m: 0.2, r: 0.55, j: 0.1 },
    marker: { c: '#3a2000', e: '#ffa020', ei: 1.3, halo: 1.5, haloOp: 0.12 },
    orange: { c: '#ff6a10', m: 0.15, r: 0.45, j: 0.04 },
    black: { c: '#17181b', m: 0.3, r: 0.66, j: 0.04 },
    steel: { c: '#5a6068', m: 0.7, r: 0.42, j: 0.06 },
    vent: { c: '#0f1011', m: 0.4, r: 0.6 },
    heat: { c: '#3a0c02', e: '#ff5a14', ei: 0.9, halo: 1.35, haloOp: 0.06 },
    tread: { c: '#26282b', m: 0.3, r: 0.78, j: 0.06 },
    cleat: { c: '#4a4f56', m: 0.55, r: 0.5, j: 0.05 },
    visor: { c: '#3a0603', e: '#ff2a14', ei: 1.5, halo: 1.5, haloOp: 0.12 },
    scan: { c: '#ff8a60', e: '#ff7a50', ei: 3.2, halo: 1.8, haloOp: 0.2 },
    head: { c: '#e8f2ff', e: '#f2f6ff', ei: 2.6, halo: 1.5, haloOp: 0.1 },
    tail: { c: '#2a0006', e: '#ff1f2a', ei: 3.0 },
    beacon: { c: '#300400', e: '#ff2a10', ei: 3.0, halo: 1.9, haloOp: 0.2 },
  });
  const zOf = (k) => (k - 13.5) * s;

  // ---- 车体格子 ----
  const g = makeGrid(nx, ny, nz);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const ax = Math.abs(i - 6);
    let key = null;
    // 中间下车体（夹在两条履带之间）
    if (ax <= 3 && j >= 2 && j <= 4 && k >= 1 && k <= 26) key = 'armor';
    if (k === 0 && ax <= 3 && j >= 3 && j <= 4) key = 'armor';
    // 上车体：盖住履带的宽平台
    if (j >= 5 && j <= 6) key = 'armor';
    // 履带侧裙
    if (ax === 6 && j === 4 && k >= 2 && k <= 25) key = 'armorD';
    // 发动机舱
    if (j === 7 && ax <= 4 && k >= 17) key = 'armor';
    // 上沿四角削角
    if (j === 6 && ax === 6 && (k === 0 || k === nz - 1)) key = null;
    if (!key) continue;
    // ---- 上色 ----
    if (ax === 6 && j === 4 && k % 3 === 0) key = 'steel'; // 侧裙铆钉
    if (ax === 6 && j === 5 && k > 1 && k < nz - 2) key = 'armorD'; // 翼子板下沿深色带
    // 前后翼子板端头：橙色警示块
    if (ax >= 5 && j >= 5 && (k <= 1 || k >= nz - 2)) key = 'orange';
    // 车头
    if (k === 0) {
      if (j === 5 && ax <= 4) key = 'visor';
      else if (j === 6 && ax === 5) key = 'head';
      else if (j === 6 && ax <= 4) key = 'armorD';
      else if (j <= 4) key = 'black';
    }
    // 车尾：橙黑斜纹板 + 两角尾灯
    if (k === nz - 1 && j >= 5) {
      if (ax <= 4) key = j === 6 ? (Math.floor((i + 1) / 2) % 2 ? 'orange' : 'black') : j === 7 ? 'armorD' : 'armorD';
      if (ax >= 5) key = j === 5 ? 'tail' : 'orange';
    }
    if (k === nz - 2 && j <= 4 && ax <= 3) key = (ax === 2 && j === 3) ? 'steel' : 'armorD';
    // 发动机散热格栅
    if (j === 7 && ax <= 3 && k >= 18 && k <= 26) key = k % 2 === 0 ? 'heat' : 'vent';
    if (j === 7 && ax === 4) key = 'armorD';
    // 顶面用亮一档的军绿，追尾视角能看清车体轮廓
    if (key === 'armor' && (j === 7 || (j === 6 && !(ax <= 4 && k >= 17)))) key = 'armorT';
    g.set(i, j, k, key);
  }
  // 后翼子板上的储物箱
  for (const i of [0, 1, 11, 12]) for (let k = 21; k <= 24; k++) g.set(i, 7, k, k === 23 && (i === 0 || i === 12) ? 'orange' : 'armorD');
  // 排气管
  for (const i of [2, 10]) { g.set(i, 8, 25, 'steel'); g.set(i, 9, 25, 'vent'); }

  const body = new THREE.Group();
  body.name = 'px_mecha';
  const vs = voxSet();
  gridToVox(g, s, (i, j, k) => [(i - 6) * s, (j + 0.5) * s, zOf(k)], () => vs);
  const meshes = emitVox(THREE, vs, mats, body, rand);

  // ---- 炮塔：方块主塔 + 两侧导弹舱 ----
  const turret = new THREE.Group();
  turret.position.set(0, 1.4, 0.5);
  body.add(turret);
  const tg = makeGrid(13, 5, 10);
  for (let tk = 0; tk < 10; tk++) for (let tj = 0; tj < 5; tj++) for (let ti = 0; ti < 13; ti++) {
    const ax = Math.abs(ti - 6);
    let key = null;
    if (ax <= 4 && tj <= 3) {
      key = 'armor';
      if (tk === 0 && (tj === 3 || ax === 4)) key = null; // 正面削角
      if (tj === 3 && ax === 4) key = null; // 顶边削角
    }
    // 导弹舱
    if (ax >= 5 && tj >= 1 && tj <= 3 && tk >= 1 && tk <= 6) key = 'armorD';
    if (!key) continue;
    if (ax <= 4) {
      if (tk === 0 && tj === 2 && ax >= 1 && ax <= 2) key = 'visor'; // 炮塔观察缝（跟眼罩一起闪）
      if (tk === 9) key = tj === 1 ? 'orange' : (tj === 2 && ax >= 2 && ax <= 3) ? 'marker' : 'armorD'; // 尾舱储物箱 + 两颗琥珀色标灯
      if (key === 'armor' && tj === 3) key = 'armorT';
      if (tj === 3 && tk >= 2 && tk <= 7 && ax <= 1 && tk % 2 === 0) key = 'armorD';
    } else {
      if (tk === 1) key = 'black'; // 发射管口
      else if (ax === 6 && tj === 2) key = 'orange'; // 导弹舱侧面警示带
      else if (tj === 3) key = 'armorT';
    }
    tg.set(ti, tj, tk, key);
  }
  for (let ti = 7; ti <= 8; ti++) for (let tk = 5; tk <= 6; tk++) tg.set(ti, 4, tk, 'armorD'); // 指挥塔
  const tvs = voxSet();
  const tz = (tk) => (tk - 4.5) * s;
  gridToVox(tg, s, (ti, tj, tk) => [(ti - 6) * s, (tj + 0.5) * s, tz(tk)], () => tvs);
  // 导弹头：每个发射管口前面一颗小橙色方块
  for (const sx of [-1, 1]) for (const ax of [5, 6]) for (let tj = 1; tj <= 3; tj++) {
    tvs.put('orange', sx * ax * s, (tj + 0.5) * s, tz(1) - s * 0.5 - 0.03, 0.1, 0.1, 0.06);
  }
  // 炮盾 + 像素主炮 + 炮口制退器
  tvs.put('armorD', 0, 0.42, -1.0, 0.64, 0.5, 0.22);
  for (let n = 0; n < 10; n++) tvs.put(n === 7 ? 'orange' : 'steel', 0, 0.42, -1.2 - n * 0.2, s * 0.98);
  tvs.put('armorD', 0, 0.42, -3.15, 0.38, 0.38, 0.3);
  tvs.put('black', 0, 0.42, -3.3, 0.16, 0.16, 0.04);
  // 天线
  tvs.put('steel', -0.6, 1.08, 0.75, 0.05, 0.56, 0.05);
  const beaconVs = voxSet();
  beaconVs.put('beacon', -0.6, 1.4, 0.75, 0.1);
  emitVox(THREE, tvs, mats, turret, rand);
  emitVox(THREE, beaconVs, mats, turret, rand);

  // ---- 眼罩扫描光点 ----
  const scan = instMesh(THREE, mats.scan, 2, 'scan');
  const scanHalo = new THREE.InstancedMesh(voxelGeo(THREE), mats.scan.halo, 2);
  for (const m of [scan, scanHalo]) { m.frustumCulled = false; m.castShadow = false; body.add(m); }
  scan.name = 'vox_scan'; scanHalo.name = 'vox_halo_scan';

  // ---- 履带：两条闭合环，每节履带板 + 防滑齿，按车速沿轨迹滚动 ----
  const yc = 0.51, rho = 0.42, zc = 2.3; // 履带环中心高、半径、前后端圆心
  const D = zc * 2;
  const PERIM = 2 * D + 2 * Math.PI * rho;
  const NL = 60;
  const pitch = PERIM / NL;
  const sides = [-1.0, 1.0];
  const links = instMesh(THREE, mats.tread, NL * 2, 'tread');
  const cleats = instMesh(THREE, mats.cleat, NL * 2, 'cleat');
  for (const m of [links, cleats]) { m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; body.add(m); }
  links.name = 'vox_tread'; cleats.name = 'vox_cleat';
  const X = new THREE.Vector3(1, 0, 0);
  const tm = new THREE.Matrix4(), tq = new THREE.Quaternion(), tp = new THREE.Vector3(), ts = new THREE.Vector3();
  // 沿履带环的位置 u（米）→ [y, z, 绕 X 轴转角]；u 增大时下沿向车尾走
  function linkAt(u) {
    u = ((u % PERIM) + PERIM) % PERIM;
    if (u < D) return [yc - rho, -zc + u, 0];
    u -= D;
    if (u < Math.PI * rho) { const th = u / rho; return [yc - rho * Math.cos(th), zc + rho * Math.sin(th), -th]; }
    u -= Math.PI * rho;
    if (u < D) return [yc + rho, zc - u, -Math.PI];
    u -= D;
    const th = u / rho;
    return [yc + rho * Math.cos(th), -zc - rho * Math.sin(th), -(Math.PI + th)];
  }
  let trackOff = 0;
  function placeTracks() {
    let n = 0;
    for (const x of sides) {
      for (let l = 0; l < NL; l++) {
        const [y, z, phi] = linkAt(l * pitch + trackOff);
        tq.setFromAxisAngle(X, phi);
        tp.set(x, y, z);
        ts.set(0.58, 0.1, pitch * 0.86);
        tm.compose(tp, tq, ts);
        links.setMatrixAt(n, tm);
        // 防滑齿：沿外法线方向凸出
        const d = 0.06;
        tp.set(x, y - d * Math.cos(phi), z - d * Math.sin(phi));
        ts.set(0.6, 0.05, pitch * 0.32);
        tm.compose(tp, tq, ts);
        cleats.setMatrixAt(n, tm);
        n++;
      }
    }
    links.instanceMatrix.needsUpdate = true;
    cleats.instanceMatrix.needsUpdate = true;
  }
  placeTracks();

  // ---- 负重轮 / 主动轮：放进 wheels，由主程序转动 ----
  const wheels = [];
  for (const x of sides) {
    for (let n = 0; n < 6; n++) {
      const w = voxelWheel(THREE, mats, rand, {
        R: 2.6, s: 0.14, width: 3, side: Math.sign(x), rollR: rho - 0.05,
        ring: (a, b, d2, outer) => {
          // 只用三种材质，12 个轮子共 36 次绘制
          if (d2 === 0) return outer ? 'orange' : 'tread';
          if (d2 <= 2 || d2 === 4) return 'steel';
          return 'tread';
        },
      });
      w.position.set(x, yc, -zc + n * (D / 5));
      body.add(w);
      wheels.push(w);
    }
  }

  function update(dt, t, speedMs) {
    const sp = speedMs || 0;
    // 履带滚动：下沿向后、上沿向前，和车速同步
    trackOff = (trackOff + sp * (dt || 0)) % PERIM;
    placeTracks();
    // 眼罩：缓慢呼吸 + 每 4.6 秒眨两下
    const cyc = t % 4.6;
    const blink = (cyc > 4.0 && cyc < 4.09) || (cyc > 4.22 && cyc < 4.31);
    glow(mats.visor, blink ? 0.03 : 0.85 + 0.15 * Math.sin(t * 3.1));
    // 扫描光点在眼罩上左右来回，按像素格跳动
    scan.visible = scanHalo.visible = !blink;
    const pp = Math.sin(t * 1.9) * 4;
    const dir = Math.sign(Math.cos(t * 1.9)) || 1;
    for (let n = 0; n < 2; n++) {
      const c = Math.max(-4, Math.min(4, Math.round(pp - n * dir)));
      tp.set(c * s, 5.5 * s, zOf(0));
      tq.identity();
      ts.setScalar(s * 1.04);
      tm.compose(tp, tq, ts);
      scan.setMatrixAt(n, tm);
      ts.setScalar(s * 1.6);
      tm.compose(tp, tq, ts);
      scanHalo.setMatrixAt(n, tm);
    }
    scan.instanceMatrix.needsUpdate = true;
    scanHalo.instanceMatrix.needsUpdate = true;
    // 天线信标
    glow(mats.beacon, (t % 1.3) < 0.16 ? 1.2 : 0.05);
    // 炮塔轻微巡视
    turret.rotation.y = 0.07 * Math.sin(t * 0.31);
  }
  update(0, 0, 0);

  return {
    body, wheels, tails: [meshes.tail],
    L, W, H: 2.8, roofY: 2.2, headY: 6.5 * s, hover: false, update,
  };
}

// ======================================================================
// 3. 八比特校车「存档点」
// ======================================================================
function buildBus(THREE) {
  const rand = mulberry(303);
  const s = 0.2;
  const nx = 13, ny = 13, nz = 42;
  const L = nz * s, W = nx * s;
  const mats = makeMats(THREE, {
    yellow: { c: '#ffc21a', m: 0.12, r: 0.42, j: 0.06 },
    roof: { c: '#ece7d6', m: 0.15, r: 0.48, j: 0.05 },
    roof2: { c: '#9aa0a6', m: 0.6, r: 0.45, j: 0.04 },
    black: { c: '#141518', m: 0.35, r: 0.6, j: 0.04 },
    chrome: { c: '#b9c0c8', m: 0.95, r: 0.22, j: 0.04 },
    glass: { c: '#0e1a26', m: 0.95, r: 0.06, j: 0.03 },
    winA: { c: '#5a3a10', e: '#ffb347', ei: 1.05, halo: 1.2, haloOp: 0.05 },
    winB: { c: '#4a2c0c', e: '#ff9a3a', ei: 0.7 },
    seat: { c: '#2a1608', m: 0.1, r: 0.8, e: '#ff9a3a', ei: 0.12 },
    winC: { c: '#5a3a10', e: '#ffc060', ei: 1.1 },
    head: { c: '#fff4dc', e: '#fff0d0', ei: 2.6, halo: 1.5, haloOp: 0.12 },
    amber: { c: '#3a2000', e: '#ff9a10', ei: 1.2 },
    flA: { c: '#3a2000', e: '#ff9a10', ei: 1.6, halo: 1.6, haloOp: 0.16 },
    flL: { c: '#300400', e: '#ff2a10', ei: 1.6, halo: 1.6, haloOp: 0.16 },
    flR: { c: '#300400', e: '#ff2a10', ei: 1.6, halo: 1.6, haloOp: 0.16 },
    stop: { c: '#c8141a', m: 0.3, r: 0.45, e: '#ff1a10', ei: 0.4 },
    tail: { c: '#2a0006', e: '#ff1f2a', ei: 3.0 },
    tire: { c: '#111214', m: 0.1, r: 0.88, j: 0.05 },
    hub: { c: '#c9cfd6', m: 0.9, r: 0.28, j: 0.04 },
    hubD: { c: '#3b3f45', m: 0.8, r: 0.4 },
    cryE: { c: '#bafff4', e: '#2affd5', ei: 1.5, halo: 1.55, haloOp: 0.12 },
    cryF: { c: '#0a5aa0', m: 0.4, r: 0.15, e: '#0a7cff', ei: 1.1, halo: 1.4, haloOp: 0.08 },
    cryT: { c: '#ffffff', e: '#e8fffb', ei: 2.4, halo: 1.6, haloOp: 0.15 },
    pad: { c: '#04303a', e: '#2affd5', ei: 1.0, halo: 1.4, haloOp: 0.08 },
  });
  const zOf = (k) => (k - 20.5) * s;
  const wheelK = [6, 33];
  const wR = 0.5;

  // 每扇窗一个亮度（暖光为主，少量偏暗，一扇会闪）
  const winKey = (idx) => (idx === 5 ? 'winC' : [1, 4, 7].includes(idx) ? 'winB' : 'winA');

  const g = makeGrid(nx, ny, nz);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const ax = Math.abs(i - 6);
    let key = null;
    // 车头机盖
    if (k <= 5) {
      if (j >= 1 && j <= 4 && ax <= 6) key = 'yellow';
      if (j >= 5 && j <= 6 && ax <= 5 && (k >= 1 || j === 5)) key = 'yellow';
    }
    // 主车厢
    if (k >= 6 && j >= 1 && j <= 11 && ax <= 6) key = 'yellow';
    // 车顶倒角
    if (j === 11 && ax === 6) key = null;
    if (j === 11 && (k === 6 || k === nz - 1) && ax <= 3) key = null;
    // 轮拱
    if (key && ax >= 5 && j <= 4) {
      for (const wk of wheelK) {
        const dz = (k - wk) * s, dy = (j + 0.5) * s - wR;
        if (dz * dz + dy * dy < 0.68 * 0.68) key = null;
      }
    }
    if (!key) continue;

    // ---- 上色 ----
    // 车顶：奶白色顶棚 + 两个检修天窗
    if (j === 11 && ax <= 5) key = 'roof';
    if (j === 11 && ax <= 1 && ((k >= 14 && k <= 16) || (k >= 27 && k <= 29))) key = 'roof2';
    if (j === 11 && ax === 5 && (k === 8 || k === nz - 2)) key = 'amber';
    // 前后顶部警示灯
    if (j === 11 && (k === 6 || k === nz - 1) && ax >= 4 && ax <= 5) {
      key = ax === 4 ? 'flA' : (i < 6 ? 'flL' : 'flR');
    }
    // 侧面
    if (ax === 6 && k >= 6) {
      if (j === 3 || j === 5) key = 'black'; // 两条黑色防撞条
      if (j >= 8 && j <= 10 && k >= 10 && k <= 39) {
        const col = (k - 10) % 4;
        if (col < 3) key = (j === 8 && col === 1) ? 'seat' : winKey(Math.floor((k - 10) / 4) + (i < 6 ? 0 : 3));
      }
      if (j === 7 && k >= 10 && k <= 39) key = 'black'; // 窗台
      // 车门（右侧）和司机窗（左侧）
      if (k >= 7 && k <= 8) {
        if (i === 12 && j >= 2 && j <= 10) key = j === 6 ? 'black' : 'glass';
        if (i === 0 && j >= 8 && j <= 10) key = 'glass';
      }
    }
    // 前挡风玻璃
    if (k === 6 && j >= 7 && j <= 10 && ax <= 5) key = ax === 0 ? 'black' : 'glass';
    // 车头脸
    if (k === 0) {
      if (j === 1) key = 'black';
      else if (j >= 2 && j <= 4 && ax <= 3) key = i % 2 === 0 ? 'chrome' : 'black';
      else if (j === 3 && ax >= 4 && ax <= 5) key = 'head';
      else if (j === 4 && ax === 6) key = 'amber';
    }
    if (k <= 5 && j === 1) key = 'black';
    // 车尾
    if (k === nz - 1) {
      if (j === 1) key = 'black';
      else if (ax <= 1) key = j >= 7 && j <= 10 ? 'winA' : 'yellow';
      else if (ax === 2) key = j <= 10 ? 'black' : 'yellow';
      else if (ax <= 5 && j >= 2 && j <= 10) {
        if ((j === 4 || j === 5) && ax >= 4) key = 'tail';
        else if (j === 3 && ax >= 4) key = 'amber';
        else if (j === 3 || j === 6) key = 'black';
        else if (j >= 8 && ax >= 4) key = 'winB';
        else key = 'yellow';
      }
    }
    g.set(i, j, k, key);
  }

  const body = new THREE.Group();
  body.name = 'px_bus';
  const vs = voxSet();
  gridToVox(g, s, (i, j, k) => [(i - 6) * s, (j + 0.5) * s, zOf(k)], () => vs);
  // 前后保险杠凸出一点
  for (let i = 0; i < nx; i++) {
    vs.put('black', (i - 6) * s, 0.3, zOf(0) - 0.12, s, s, 0.06);
    vs.put('black', (i - 6) * s, 0.3, zOf(nz - 1) + 0.12, s, s, 0.06);
  }
  // 左侧停车示意牌：小一号的像素八角形
  for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) {
    if ((a === 0 || a === 3) && (b === 0 || b === 3)) continue;
    vs.put('stop', -1.33, 1.42 + (b - 1.5) * 0.1, zOf(9) + (a - 1.5) * 0.1, 0.05, 0.1, 0.1);
  }
  // 车顶存档光台：一圈像素光框
  for (let a = -3; a <= 3; a++) for (let c = -3; c <= 3; c++) {
    if (Math.max(Math.abs(a), Math.abs(c)) !== 3) continue;
    vs.put('pad', a * s, 12 * s + 0.03, 0.3 + c * s, s * 0.9, 0.06, s * 0.9);
  }
  const meshes = emitVox(THREE, vs, mats, body, rand);

  // 车轮：大号像素圆轮，银色轮毂
  const wheels = [];
  for (const wk of wheelK) {
    for (const side of [-1, 1]) {
      const w = voxelWheel(THREE, mats, rand, {
        R: 2.6, s, width: 2, side, rollR: wR,
        ring: (a, b, d2, outer) => {
          if (d2 >= 4) return 'tire';
          if (!outer) return 'hubD';
          if (d2 === 0) return 'hubD';
          return (a === 0 || b === 0) ? 'hub' : 'hubD';
        },
      });
      w.position.set(side * (1.3 - s), wR, zOf(wk));
      body.add(w);
      wheels.push(w);
    }
  }

  // 存档水晶：像素菱形，棱线亮、面偏深，顶尖白
  const crystal = new THREE.Group();
  crystal.position.set(0, 2.95, 0.3);
  body.add(crystal);
  const cvs = voxSet();
  const cs = 0.09;
  for (let a = -3; a <= 3; a++) for (let b = -4; b <= 4; b++) for (let c = -3; c <= 3; c++) {
    const v = Math.abs(a) + Math.abs(c) + Math.abs(b) * 0.72;
    if (v > 3.0) continue;
    // 只保留外壳
    const inner = Math.abs(a) + Math.abs(c) + 1 + (Math.abs(b) + 1) * 0.72 <= 3.0;
    if (inner) continue;
    let key = (a === 0 || c === 0) ? 'cryE' : 'cryF';
    if (Math.abs(b) >= 4) key = 'cryT';
    cvs.put(key, a * cs, b * cs, c * cs, cs);
  }
  emitVox(THREE, cvs, mats, crystal, rand);

  function update(dt, t) {
    crystal.rotation.y = t * 0.55;
    crystal.position.y = 2.95 + 0.06 * Math.sin(t * 1.3);
    const pulse = 0.5 + 0.5 * Math.sin(t * 1.3);
    glow(mats.cryE, 0.85 + 0.25 * pulse);
    glow(mats.pad, 0.6 + 0.6 * pulse);
    // 顶部警示灯：黄灯慢闪，红灯左右交替
    glow(mats.flA, (t % 1.6) < 0.8 ? 1 : 0.1);
    const ph = (t % 1.0) < 0.5;
    glow(mats.flL, ph ? 1 : 0.08);
    glow(mats.flR, ph ? 0.08 : 1);
    // 一扇窗的灯接触不良，偶尔闪一下
    const c = t % 5.3;
    glow(mats.winC, (c > 4.6 && c < 4.68) || (c > 4.8 && c < 4.86) ? 0.2 : 1);
  }
  update(0, 0, 0);

  return {
    body, wheels, tails: [meshes.tail],
    L, W, H: 3.4, roofY: 12 * s, headY: 3.5 * s, hover: false, update,
  };
}

// ======================================================================
// 4. 跨次元穿梭车「裂隙」
// ======================================================================
function buildHover(THREE) {
  const rand = mulberry(404);
  const s = 0.15;
  const nx = 15, ny = 7, nz = 32;
  const L = nz * s, W = nx * s;
  const BASE = 0.5; // 悬浮离地高度
  const mats = makeMats(THREE, {
    body: { c: '#b9cbf2', m: 0.55, r: 0.22, j: 0.05 },
    dark: { c: '#1e1a36', m: 0.45, r: 0.38, j: 0.06 },
    nozzle: { c: '#2a2d35', m: 0.8, r: 0.35, j: 0.04 },
    glass: { c: '#2a1650', m: 0.9, r: 0.08, j: 0.04, e: '#5a2ab0', ei: 0.35 },
    ring: { c: '#033a46', e: '#00d8ff', ei: 1.3, halo: 1.5, haloOp: 0.1 },
    vio: { c: '#3a0d66', e: '#8a3cff', ei: 1.4, halo: 1.55, haloOp: 0.1 },
    chan: { c: '#033a46', e: '#00d8ff', ei: 1.1, halo: 1.45, haloOp: 0.08 },
    rift: { c: '#ffd6ff', e: '#ff3df0', ei: 1.8, halo: 1.6, haloOp: 0.16 },
    core: { c: '#b8fbff', e: '#40f0ff', ei: 2.4, halo: 1.6, haloOp: 0.18 },
    head: { c: '#e0fbff', e: '#bff6ff', ei: 2.6, halo: 1.5, haloOp: 0.12 },
    pad: { c: '#04303a', e: '#2af0ff', ei: 2.0, halo: 1.4, haloOp: 0.12 },
    tail: { c: '#2a0006', e: '#ff1f3a', ei: 3.0 },
    thr: { c: '#000000', e: '#14d8ff', ei: 1.0, op: 0.55, add: true },
    frag: { c: '#b9cbf2', m: 0.55, r: 0.22, j: 0.05 },
    fragG: { c: '#8a3cff', e: '#8a3cff', ei: 1.3, op: 0.8 },
  });
  const zOf = (k) => (k - 15.5) * s;
  // 机身半宽：尖头逐级放宽
  const fwOf = (k) => (k <= 2 ? 1 : k <= 6 ? 2 : 3);
  // 机身顶部那道锯齿裂缝（追尾视角正好能看到），按车长方向给出横向偏移
  const riftAx = { 18: 0, 19: 1, 20: 1, 21: 0, 22: -1, 23: -1, 24: 0, 25: 1, 26: 2, 27: 1, 28: 0, 29: -1, 30: -1 };

  const g = makeGrid(nx, ny, nz);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const dx = i - 7, ax = Math.abs(dx);
    let key = null;
    // 中央机身
    if (ax <= fwOf(k) && j >= 1 && j <= (k <= 2 ? 2 : 3)) key = 'body';
    // 两侧推进舱（和机身之间隔一道发光槽）
    if (ax >= 5 && ax <= 7 && k >= 6) {
      if (k <= 7) { if (ax <= 6 && j >= 1 && j <= 2) key = 'body'; }
      else if (j <= (k >= 25 ? 3 : 2)) key = 'body'; // 尾段推进舱加高一格，装大喷口
    }
    // 机身和推进舱之间的连接板（槽底）
    if (ax === 4 && j === 1 && k >= 8) key = 'chan';
    // 座舱
    if (j === 4 && k >= 8 && k <= 17 && ax <= (k === 8 ? 1 : 2)) key = 'glass';
    if (j === 5 && k >= 10 && k <= 15 && ax <= 1) key = 'glass';
    // 尾鳍
    if (ax === 6 && ((j === 4 && k >= 25 && k <= 30) || (j === 5 && k >= 27 && k <= 30))) key = 'body';
    if (!key) continue;
    // ---- 上色 ----
    if (key === 'body') {
      if (ax >= 5 && j === 0) key = 'dark';
      if (ax <= 3 && j === 1) key = 'dark';
      if (ax === 7 && j === 1 && k >= 10 && k <= 29) key = 'vio'; // 推进舱侧面紫色光带
      if (j === 3 && ax <= 3 && riftAx[k] !== undefined && dx === riftAx[k]) key = 'rift';
      if (ax === 6 && j === 5 && k >= 29) key = 'vio';
      // 推进舱前端灯 + 机头
      if (k === 6 && j === 1 && ax >= 5) key = 'head';
      if (k === 0 && j === 1) key = 'dark';
      // 底部四块推进垫
      if (ax >= 5 && j === 0 && ((k >= 9 && k <= 11) || (k >= 25 && k <= 27))) key = 'pad';
      // 车尾：两个发动机喷口 + 中间尾灯条
      if (k === nz - 1) {
        if (ax >= 5 && j >= 1) {
          // 3×3 喷口：中心最亮，上下左右一圈青光，四角金属
          const e = Math.abs(ax - 6) + Math.abs(j - 2);
          key = e === 0 ? 'core' : e === 1 ? 'ring' : 'nozzle';
        } else if (ax >= 5) key = 'dark';
        else if (ax <= 3) key = j === 2 ? 'tail' : j === 1 ? 'vio' : 'dark';
      }
    }
    g.set(i, j, k, key);
  }

  const body = new THREE.Group();
  body.name = 'px_hover';
  // 悬浮层：上下起伏和错位抖动都只动这一层，不动 body 本身
  const float = new THREE.Group();
  float.position.y = BASE;
  body.add(float);
  // 车身切成三段，“空间错位”时各段可以单独横移一格
  const slabOf = (i, j, k) => (k <= 10 ? 0 : k <= 21 ? 1 : 2);
  const slabs = [new THREE.Group(), new THREE.Group(), new THREE.Group()];
  const slabVs = [voxSet(), voxSet(), voxSet()];
  slabs.forEach((sg) => float.add(sg));
  gridToVox(g, s, (i, j, k) => [(i - 7) * s, (j + 0.5) * s, zOf(k)], (i, j, k) => slabVs[slabOf(i, j, k)], slabOf);
  let tailMesh = null;
  slabVs.forEach((v, n) => {
    const m = emitVox(THREE, v, mats, slabs[n], rand);
    if (m.tail) tailMesh = m.tail;
  });

  // 推进光柱：每个推进垫下面三层越来越小的半透明方块
  const padCenters = [[-6, 10], [6, 10], [-6, 26], [6, 26]].map(([a, k]) => [a * s, zOf(k)]);
  const thr = instMesh(THREE, mats.thr, padCenters.length * 3, 'thr');
  thr.frustumCulled = false; thr.castShadow = false; thr.receiveShadow = false; thr.name = 'vox_thr';
  thr.renderOrder = 2;
  float.add(thr);

  // 绕飞碎片：几块车身碎块和半透明紫色像素块，沿椭圆轨道慢慢绕车
  const FR = [];
  const fshapes = [
    [[0, 0, 0], [1, 0, 0]], [[0, 0, 0]], [[0, 0, 0], [0, 1, 0], [1, 0, 0]], [[0, 0, 0]],
    [[0, 0, 0], [0, 0, 1]], [[0, 0, 0], [1, 0, 0]], [[0, 0, 0], [1, 1, 0]], [[0, 0, 0]],
  ];
  let nSolid = 0, nGlow = 0;
  fshapes.forEach((sh, f) => {
    const glowing = f % 2 === 1;
    FR.push({ sh, glowing, ph: f * (Math.PI * 2 / fshapes.length) + rand() * 0.3, hy: 0.35 + rand() * 0.9, spin: 0.5 + rand() * 0.7, ax: new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize() });
    if (glowing) nGlow += sh.length; else nSolid += sh.length;
  });
  const fragS = new THREE.InstancedMesh(voxelGeo(THREE), mats.frag.mat, nSolid);
  const fragG = new THREE.InstancedMesh(voxelGeo(THREE), mats.fragG.mat, nGlow);
  fragS.castShadow = true; fragS.receiveShadow = true; fragG.castShadow = false;
  for (const m of [fragS, fragG]) { m.frustumCulled = false; body.add(m); }
  fragS.name = 'vox_frag'; fragG.name = 'vox_fragGlow';
  const fragCol = new THREE.Color();
  for (let n = 0; n < nSolid; n++) { fragCol.set('#b9cbf2').offsetHSL(0, 0, (rand() - 0.5) * 0.05); fragS.setColorAt(n, fragCol); }
  for (let n = 0; n < nGlow; n++) { fragCol.set('#8a3cff'); fragG.setColorAt(n, fragCol); }

  const tm = new THREE.Matrix4(), tq = new THREE.Quaternion(), tp = new THREE.Vector3(), ts = new THREE.Vector3(), tv = new THREE.Vector3();
  const FS = 0.13;
  function place(t) {
    // 推进光柱
    let n = 0;
    for (let p = 0; p < padCenters.length; p++) {
      const [x, z] = padCenters[p];
      for (let l = 0; l < 3; l++) {
        const flick = 0.9 + 0.1 * Math.sin(t * 23 + p * 1.7 + l * 2.3);
        const w = 0.42 * (1 - l * 0.28) * flick;
        tp.set(x, -0.07 - l * 0.13, z);
        tq.identity();
        ts.set(w, 0.1, w);
        tm.compose(tp, tq, ts);
        thr.setMatrixAt(n++, tm);
      }
    }
    thr.instanceMatrix.needsUpdate = true;
    // 碎片
    let a = 0, b = 0;
    for (const fr of FR) {
      const th = fr.ph + t * 0.3;
      const cx = Math.cos(th) * 1.55, cz = Math.sin(th) * 2.45;
      const cy = BASE + fr.hy + 0.1 * Math.sin(t * 0.9 + fr.ph * 2);
      tq.setFromAxisAngle(fr.ax, t * fr.spin + fr.ph);
      for (const o of fr.sh) {
        tv.set(o[0] * FS, o[1] * FS, o[2] * FS).applyQuaternion(tq);
        tp.set(cx + tv.x, cy + tv.y, cz + tv.z);
        ts.setScalar(FS * 0.96);
        tm.compose(tp, tq, ts);
        if (fr.glowing) fragG.setMatrixAt(b++, tm); else fragS.setMatrixAt(a++, tm);
      }
    }
    fragS.instanceMatrix.needsUpdate = true;
    fragG.instanceMatrix.needsUpdate = true;
  }

  function update(dt, t, speedMs) {
    const sp = Math.abs(speedMs || 0);
    // 悬浮起伏 + 轻微侧倾；有速度时车头略压低
    float.position.y = BASE + 0.035 * Math.sin(t * 1.7) + 0.01 * Math.sin(t * 4.3);
    float.rotation.z = 0.012 * Math.sin(t * 1.1);
    float.rotation.x = -0.018 * clamp01(sp / 25) + 0.006 * Math.sin(t * 1.3);
    // 空间错位：每 3.4 秒有一段车身横移一格，持续一瞬
    const cyc = t % 3.4;
    const which = Math.floor(t / 3.4) % 3;
    slabs.forEach((sg, n) => {
      let off = 0;
      if (n === which && cyc < 0.12) off = (which === 1 ? -1 : 1) * s;
      if (n === (which + 1) % 3 && cyc > 0.2 && cyc < 0.26) off = (which === 1 ? 1 : -1) * s;
      sg.position.x = off;
    });
    const glitch = cyc < 0.12 || (cyc > 0.2 && cyc < 0.26);
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.6);
    glow(mats.pad, 0.8 + 0.3 * pulse);
    mats.thr.mat.opacity = 0.45 + 0.15 * pulse;
    glow(mats.rift, glitch ? 2.0 : 0.85 + 0.2 * Math.sin(t * 4.7));
    glow(mats.vio, 0.85 + 0.2 * (1 - pulse));
    glow(mats.core, 0.9 + 0.15 * Math.sin(t * 9) + clamp01(sp / 30) * 0.3);
    place(t);
  }
  update(0, 0, 0);

  return {
    body, wheels: [], tails: tailMesh ? [tailMesh] : [],
    L, W, H: BASE + 6 * s, roofY: BASE + 6 * s, headY: BASE + 1.5 * s, hover: true, update,
  };
}

// ---------- 对外入口 ----------
const BUILDERS = { px_neon: buildNeon, px_mecha: buildMecha, px_bus: buildBus, px_hover: buildHover };

export function buildVoxelCar(THREE, id) {
  const fn = BUILDERS[id];
  if (!fn) throw new Error('未知的像素车编号：' + id);
  return fn(THREE);
}
