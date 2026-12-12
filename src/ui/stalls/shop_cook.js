// 灶神炊车（shop_cook）：两轮厚木板大车，后半截搭一座小瓦顶（翘角、瓦垄、二龙戏珠的屋脊），
// 前半截露天的火塘上坐着一尊三足青铜鼎，炭火常年不灭，鼎口一直往上冒白汽。
// 坐标：地面 y=0，开口朝局部 +X；车长沿 Z。只用 THREE（参数传入），贴图全部用 canvas 现画。

export function build(THREE, kit) {
  const PI = Math.PI, TAU = PI * 2;
  const wm = (m, o) => (kit && typeof kit.weatherMaterial === 'function' ? kit.weatherMaterial(m, o) : m);
  const textures = [];
  const group = new THREE.Group();
  group.name = 'stall_shop_cook';
  const root = new THREE.Group();            // 摆完后整体沿 Z 居中
  group.add(root);
  const snow = new THREE.Group();
  snow.name = 'seasonSnow';
  root.add(snow);

  // ───────── 小工具 ─────────
  let seed = 20251212;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const rr = (a, b) => a + (b - a) * rnd();
  const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const noise1 = (x) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return hash(i) * (1 - u) + hash(i + 1) * u; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

  function canvasTex(w, h, draw, { srgb = true, repeat = true } = {}) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    draw(g, w, h);
    const t = new THREE.CanvasTexture(c);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    textures.push(t);
    return t;
  }

  // 把若干几何体合成一个（统一转成非索引，保留 position/normal/uv）
  function mergeGeos(list) {
    const geos = list.map((g) => (g.index ? g.toNonIndexed() : g));
    let n = 0;
    for (const g of geos) { if (!g.attributes.normal) g.computeVertexNormals(); n += g.attributes.position.count; }
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
    let o = 0;
    for (const g of geos) {
      const c = g.attributes.position.count;
      pos.set(g.attributes.position.array.subarray(0, c * 3), o * 3);
      nor.set(g.attributes.normal.array.subarray(0, c * 3), o * 3);
      if (g.attributes.uv) uv.set(g.attributes.uv.array.subarray(0, c * 2), o * 2);
      o += c;
    }
    for (const g of list) g.dispose();
    for (const g of geos) g.dispose();
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    out.computeBoundingSphere();
    return out;
  }

  // 同材质的静态零件先攒着，最后合成一个网格（省网格数）
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
  function batcher() {
    const map = new Map();
    return {
      put(mat, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
        _e.set(rx, ry, rz, 'XYZ'); _q.setFromEuler(_e);
        _m.compose(_p.set(x, y, z), _q, _s.set(sx, sy, sz));
        let g = geo.clone().applyMatrix4(_m);
        if (_m.determinant() < 0) {   // 镜像过的要把三角形绕序翻回来
          if (g.index) { const ng = g.toNonIndexed(); g.dispose(); g = ng; }
          const a = g.attributes.position.array;
          for (let i = 0; i < a.length; i += 9) for (let k = 0; k < 3; k++) { const t = a[i + 3 + k]; a[i + 3 + k] = a[i + 6 + k]; a[i + 6 + k] = t; }
          g.computeVertexNormals();
        }
        if (!map.has(mat)) map.set(mat, []);
        map.get(mat).push(g);
      },
      putM(mat, geo, matrix) {
        const g = geo.clone().applyMatrix4(matrix);
        if (!map.has(mat)) map.set(mat, []);
        map.get(mat).push(g);
      },
      flush(parent, cast = true) {
        for (const [mat, list] of map) {
          const mesh = new THREE.Mesh(mergeGeos(list), mat);
          mesh.castShadow = cast && !mat.userData.noCast;
          mesh.receiveShadow = true;
          parent.add(mesh);
        }
        map.clear();
      },
    };
  }

  // 重复件用 InstancedMesh
  function inst(geo, mat, items, parent, cast = true) {
    const im = new THREE.InstancedMesh(geo, mat, items.length);
    const col = new THREE.Color();
    items.forEach((it, i) => {
      _e.set(it.r ? it.r[0] : 0, it.r ? it.r[1] : 0, it.r ? it.r[2] : 0, (it.r && it.r[3]) || 'XYZ');
      _q.setFromEuler(_e);
      if (it.q) _q.copy(it.q);
      const s = it.s ?? 1;
      _m.compose(_p.set(it.p[0], it.p[1], it.p[2]), _q, Array.isArray(s) ? _s.set(s[0], s[1], s[2]) : _s.set(s, s, s));
      im.setMatrixAt(i, _m);
      if (it.c !== undefined) im.setColorAt(i, typeof it.c === 'number' ? col.setScalar(it.c) : col.set(it.c));
    });
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.castShadow = cast;
    im.receiveShadow = true;
    im.computeBoundingSphere();
    im.computeBoundingBox();
    parent.add(im);
    return im;
  }

  // 自己算顶点的网格面：fn(i, j) → [x, y, z, u, v]
  function gridGeo(ni, nj, fn) {
    const pos = [], uv = [], idx = [];
    for (let i = 0; i <= ni; i++) for (let j = 0; j <= nj; j++) { const r = fn(i, j); pos.push(r[0], r[1], r[2]); uv.push(r[3] ?? j / nj, r[4] ?? i / ni); }
    const w = nj + 1;
    for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) {
      const a = i * w + j, b = a + 1, c = a + w, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }

  // ───────── 贴图（canvas 现画） ─────────
  const woodTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#b9b2a8'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 140; i++) {           // 竖向木纹
      const x = rnd() * w, a = rr(0.04, 0.22);
      g.strokeStyle = rnd() < 0.7 ? `rgba(40,28,18,${a})` : `rgba(255,245,230,${a * 0.6})`;
      g.lineWidth = rr(0.6, 2.4);
      g.beginPath(); g.moveTo(x, 0);
      for (let y = 0; y <= h; y += 16) g.lineTo(x + Math.sin(y * 0.03 + i) * rr(0.5, 3), y);
      g.stroke();
    }
    for (let k = 0; k < 5; k++) {             // 木节
      const x = rnd() * w, y = rnd() * h;
      for (let r = 9; r > 1; r -= 2) { g.strokeStyle = `rgba(50,30,16,${0.25 + (9 - r) * 0.06})`; g.lineWidth = 1.2; g.beginPath(); g.ellipse(x, y, r * 0.7, r * 1.8, 0, 0, TAU); g.stroke(); }
    }
    for (let k = 0; k < 30; k++) { g.fillStyle = `rgba(30,22,16,${rr(0.05, 0.15)})`; g.fillRect(rnd() * w, rnd() * h, rr(1, 3), rr(10, 60)); }   // 裂缝、污渍
  });
  const bambooTex = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#c9b47e'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 8) { g.fillStyle = `rgba(90,70,30,${rr(0.15, 0.35)})`; g.fillRect(x, 0, 1.5, h); g.fillStyle = 'rgba(255,240,200,0.18)'; g.fillRect(x + 3, 0, 1, h); }
    for (let y = 20; y < h; y += 48) { g.fillStyle = 'rgba(80,60,25,0.35)'; g.fillRect(0, y, w, 2); }
  });

  // 青铜鼎身：铜胎 + 铜绿斑 + 颈部一圈云雷纹/兽面带 + 鼎底烟熏
  const DING_PTS = [
    [0.001, 0.0], [0.17, 0.02], [0.31, 0.08], [0.39, 0.17], [0.42, 0.27], [0.41, 0.35], [0.385, 0.42],
    [0.372, 0.445], [0.366, 0.485], [0.37, 0.525], [0.40, 0.552], [0.432, 0.575], [0.44, 0.6],
    [0.41, 0.612], [0.36, 0.585], [0.355, 0.5], [0.375, 0.35], [0.33, 0.14], [0.17, 0.06], [0.001, 0.05],
  ];
  const vOf = (i) => i / (DING_PTS.length - 1);
  const bronzeDraw = (mode) => (g, w, h) => {
    const Y = (v) => (1 - v) * h;
    // 底色
    g.fillStyle = mode === 'color' ? '#7a5e38' : (mode === 'rm' ? 'rgb(0,120,130)' : '#000');
    g.fillRect(0, 0, w, h);
    // 铜绿斑（下腹多、上面少）
    for (let k = 0; k < 620; k++) {
      const v = Math.pow(rnd(), 1.25) * vOf(12);
      const x = rnd() * w, y = Y(v), r = rr(3, 16) * (1.2 - v);
      const a = rr(0.25, 0.7);
      g.fillStyle = mode === 'color' ? `rgba(${(60 + rnd() * 30) | 0},${(120 + rnd() * 40) | 0},${(95 + rnd() * 30) | 0},${a})` : `rgba(0,230,40,${a})`;
      g.beginPath(); g.ellipse(x, y, r * 1.6, r, rnd() * PI, 0, TAU); g.fill();
    }
    // 磨亮的高点（肚子最鼓处、口沿）
    if (mode !== 'rm') {
      const grd = g.createLinearGradient(0, Y(vOf(3)), 0, Y(vOf(6)));
      grd.addColorStop(0, 'rgba(200,160,100,0)'); grd.addColorStop(0.5, 'rgba(200,160,100,0.18)'); grd.addColorStop(1, 'rgba(200,160,100,0)');
      g.fillStyle = grd; g.fillRect(0, Y(vOf(6)), w, Y(vOf(3)) - Y(vOf(6)));
    }
    // 颈部纹带
    const y0 = Y(vOf(9)), y1 = Y(vOf(7)), bh = y1 - y0;
    g.fillStyle = mode === 'color' ? 'rgba(40,52,40,0.85)' : (mode === 'rm' ? 'rgb(0,200,60)' : '#000');
    g.fillRect(0, y0, w, bh);
    g.strokeStyle = mode === 'color' ? 'rgba(190,160,100,0.9)' : (mode === 'rm' ? 'rgb(0,90,200)' : '#fff');
    g.lineWidth = 2;
    const cell = bh * 0.9;
    for (let x = 0; x < w; x += cell) {      // 云雷纹：方形回纹
      for (let s = 0; s < 3; s++) {
        const m = 2 + s * cell * 0.15;
        g.strokeRect(x + m, y0 + bh * 0.05 + m, cell - m * 2, bh * 0.9 - m * 2);
      }
    }
    for (let k = 0; k < 3; k++) {             // 兽面：一对大眼（抽象纹样，不是字）
      const cx = (k + 0.5) * w / 3, cy = y0 + bh / 2;
      g.fillStyle = mode === 'color' ? '#4a5a44' : (mode === 'rm' ? 'rgb(0,190,70)' : '#000');
      g.fillRect(cx - cell * 1.6, y0 + 2, cell * 3.2, bh - 4);
      for (const sx of [-1, 1]) {
        g.fillStyle = mode === 'color' ? '#c8a468' : (mode === 'rm' ? 'rgb(0,70,230)' : '#fff');
        g.beginPath(); g.ellipse(cx + sx * cell * 0.75, cy, cell * 0.42, bh * 0.28, 0, 0, TAU); g.fill();
        g.fillStyle = mode === 'color' ? '#2a2a20' : (mode === 'rm' ? 'rgb(0,200,40)' : '#000');
        g.beginPath(); g.arc(cx + sx * cell * 0.75, cy, bh * 0.13, 0, TAU); g.fill();
      }
      g.strokeStyle = mode === 'color' ? '#c8a468' : (mode === 'rm' ? 'rgb(0,70,230)' : '#fff');
      g.beginPath(); g.moveTo(cx, y0 + 3); g.lineTo(cx, y0 + bh - 3); g.stroke();
    }
    // 鼎底：火燎的烟熏黑
    const gb = g.createLinearGradient(0, Y(0), 0, Y(vOf(4)));
    gb.addColorStop(0, mode === 'color' ? 'rgba(18,14,10,0.95)' : (mode === 'rm' ? 'rgba(0,240,20,0.95)' : 'rgba(0,0,0,0.9)'));
    gb.addColorStop(1, 'rgba(18,14,10,0)');
    g.fillStyle = gb; g.fillRect(0, Y(vOf(4)), w, Y(0) - Y(vOf(4)));
    // 内壁：熏黑、油亮
    g.fillStyle = mode === 'color' ? '#1e1610' : (mode === 'rm' ? 'rgb(0,120,60)' : '#000');
    g.fillRect(0, 0, w, Y(vOf(13)));
  };
  const bronzeMap = canvasTex(512, 512, bronzeDraw('color'));
  const bronzeRM = canvasTex(256, 256, bronzeDraw('rm'), { srgb: false });

  const clothTex = canvasTex(128, 256, (g, w, h) => {   // 褪色的靛蓝布帘
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, '#2c3a58'); grd.addColorStop(0.6, '#43506e'); grd.addColorStop(1, '#5d5a58');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 2) { g.fillStyle = `rgba(255,255,255,${rr(0, 0.06)})`; g.fillRect(x, 0, 1, h); }
    for (let k = 0; k < 18; k++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '200,190,170' : '30,24,20'},${rr(0.05, 0.16)})`; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, rr(6, 20), rr(10, 40), 0, 0, TAU); g.fill(); }
    g.fillStyle = '#4a4038'; g.fillRect(70, 120, 34, 40);       // 补丁
    g.strokeStyle = 'rgba(180,170,150,0.35)'; g.setLineDash([3, 3]); g.strokeRect(70, 120, 34, 40);
    g.setLineDash([]);
    g.fillStyle = 'rgba(210,200,180,0.35)'; g.fillRect(0, 14, w, 4); g.fillRect(0, h - 30, w, 3);
  });
  const valanceTex = canvasTex(256, 64, (g, w, h) => {   // 檐下红布幔，带一道旧金边
    g.fillStyle = '#7a2420'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 3) { g.fillStyle = `rgba(0,0,0,${rr(0, 0.12)})`; g.fillRect(x, 0, 2, h); }
    g.fillStyle = '#a8823c'; g.fillRect(0, h * 0.62, w, 5); g.fillRect(0, h * 0.12, w, 3);
    for (let x = 0; x < w; x += 16) { g.fillStyle = '#a8823c'; g.beginPath(); g.arc(x + 8, h * 0.38, 3.5, 0, TAU); g.fill(); }
    for (let k = 0; k < 12; k++) { g.fillStyle = `rgba(230,200,160,${rr(0.05, 0.15)})`; g.fillRect(rnd() * w, 0, rr(8, 30), h); }
  });
  const bowlTex = canvasTex(8, 128, (g, w, h) => {   // 白瓷碗：口沿一道青花边
    g.fillStyle = '#ece6d8'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#2f4f86'; g.fillRect(0, h * 0.465, w, h * 0.035); g.fillRect(0, h * 0.56, w, h * 0.012);
    g.fillStyle = '#b8ac94'; g.fillRect(0, h * 0.76, w, h * 0.24);
  }, { repeat: false });
  const lanternTex = canvasTex(128, 64, (g, w, h) => {   // 灯笼纸：竹骨的暗线 + 上下渐暗
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, '#5a1a10'); grd.addColorStop(0.25, '#ffffff'); grd.addColorStop(0.75, '#ffffff'); grd.addColorStop(1, '#5a1a10');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 12; i++) { g.fillStyle = 'rgba(70,20,10,0.55)'; g.fillRect(i * w / 12, 0, 2, h); }
    for (let y = 8; y < h; y += 9) { g.fillStyle = 'rgba(120,40,20,0.18)'; g.fillRect(0, y, w, 1); }
  });
  const steamTex = canvasTex(64, 64, (g, w, h) => {
    const id = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const dx = (x - 31.5) / 32, dy = (y - 31.5) / 32, d = Math.sqrt(dx * dx + dy * dy);
      const n = 0.55 + 0.45 * Math.sin(x * 0.35 + Math.sin(y * 0.21) * 3) * Math.cos(y * 0.28 + Math.sin(x * 0.17) * 2);
      const a = Math.max(0, 1 - d) ** 2.0 * (0.78 + 0.22 * n);
      const o = (y * w + x) * 4;
      id.data[o] = id.data[o + 1] = id.data[o + 2] = 255; id.data[o + 3] = Math.round(a * 255);
    }
    g.putImageData(id, 0, 0);
  }, { srgb: false, repeat: false });

  // ───────── 材质 ─────────
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const M = {
    plank: wm(std({ color: '#9a7a5a', map: woodTex, roughness: 0.9 }), { grime: 0.5, rust: 0.05, scale: 3 }),
    woodDk: wm(std({ color: '#6a5040', map: woodTex, roughness: 0.92, side: THREE.DoubleSide }), { grime: 0.45, rust: 0.0, scale: 4 }),
    lacquer: wm(std({ color: '#8a2e24', map: woodTex, roughness: 0.62, side: THREE.DoubleSide }), { grime: 0.55, rust: 0.12, scale: 5 }),
    iron: wm(std({ color: '#3a3836', roughness: 0.55, metalness: 0.75 }), { grime: 0.35, rust: 0.75, scale: 9 }),
    tile: wm(std({ color: '#4a525c', roughness: 0.72, side: THREE.DoubleSide }), { grime: 0.4, rust: 0.0, scale: 6 }),
    tileDk: wm(std({ color: '#353b42', roughness: 0.6, side: THREE.DoubleSide }), { grime: 0.35, rust: 0.0, scale: 7 }),
    under: std({ color: '#6e5442', map: woodTex, roughness: 0.92, side: THREE.DoubleSide }),
    glaze: new THREE.MeshPhysicalMaterial({ color: '#3e5a4e', roughness: 0.35, metalness: 0.1, clearcoat: 0.6, clearcoatRoughness: 0.4, side: THREE.DoubleSide }),
    bronze: std({ color: '#ffffff', map: bronzeMap, roughnessMap: bronzeRM, metalnessMap: bronzeRM, roughness: 1, metalness: 1, side: THREE.DoubleSide }),
    stone: wm(std({ color: '#7a746c', roughness: 0.95 }), { grime: 0.6, rust: 0.1, scale: 10 }),
    ash: std({ color: '#2e2a27', roughness: 1 }),
    burnt: std({ color: '#1c1714', roughness: 0.95 }),
    clay: wm(std({ color: '#7a5844', roughness: 0.9 }), { grime: 0.5, rust: 0.2, scale: 8 }),
    jar: new THREE.MeshPhysicalMaterial({ color: '#3a2418', roughness: 0.38, clearcoat: 0.5, clearcoatRoughness: 0.35 }),
    porcelain: std({ color: '#ffffff', map: bowlTex, roughness: 0.32 }),
    soup: std({ color: '#5a2c12', roughness: 0.18, emissive: '#3a1204', emissiveIntensity: 0.8 }),
    rope: std({ color: '#8c7552', roughness: 0.95 }),
    redCloth: std({ color: '#8a2a22', roughness: 0.9, side: THREE.DoubleSide }),
    curtain: std({ color: '#ffffff', map: clothTex, roughness: 0.95, side: THREE.DoubleSide }),
    valance: std({ color: '#ffffff', map: valanceTex, roughness: 0.9, side: THREE.DoubleSide }),
    bamboo: std({ color: '#ffffff', map: bambooTex, roughness: 0.75 }),
    bark: wm(std({ color: '#5a4434', map: woodTex, roughness: 0.95 }), { grime: 0.5, rust: 0.0, scale: 12 }),
    cut: std({ color: '#c8a678', roughness: 0.85 }),
    lacquerBk: std({ color: '#1e1512', roughness: 0.45 }),
    gold: std({ color: '#b08a42', roughness: 0.4, metalness: 0.8 }),
    snow: std({ color: '#eef3f8', roughness: 0.82, side: THREE.DoubleSide }),
    snowGround: std({ color: '#d6e0ea', roughness: 0.9 }),
    ice: new THREE.MeshPhysicalMaterial({ color: '#cfe6f6', roughness: 0.12, transmission: 0, transparent: true, opacity: 0.82 }),
    coal: std({ color: '#1a1410', roughness: 0.9, emissive: '#ff3a06', emissiveIntensity: 1.8 }),
    flame: std({ color: '#000000', emissive: '#ff480a', emissiveIntensity: 1.1, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }),
    lantern: std({ color: '#8a140c', roughness: 0.8, emissive: '#ff2410', emissiveMap: lanternTex, emissiveIntensity: 1.6 }),
    pearl: std({ color: '#ffb070', roughness: 0.3, emissive: '#ff7a3a', emissiveIntensity: 1.8 }),
  };
  M.snow.userData.noCast = true;
  M.snowGround.userData.noCast = true;
  M.ice.userData.noCast = true;
  // 炭块：发光强度跟着每块的实例颜色走（明灭不一）
  M.coal.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n#ifdef USE_COLOR\n totalEmissiveRadiance *= vColor.rgb;\n#endif');
  };
  M.coal.customProgramCacheKey = () => 'cook_coal_emissive';

  const B = batcher();          // 车身、屋顶等静态件
  const SB = batcher();         // 积雪

  // ───────── 尺寸 ─────────
  const DY = 0.8;               // 车板面高度
  const DECK = { x0: -0.95, x1: 0.95, z0: -1.6, z1: 1.68 };
  const AX = { y: 0.64, z: -0.95, R: 0.645 };  // 车轴
  const WX = 1.08;              // 轮子所在 x
  const HC = { x: 0.32, z: 1.1 };              // 火塘 / 鼎中心
  const RF = { XS: 1.15, Z0: -1.8, Z1: 0.72, RY: 2.96, DROP: 0.58, RR: 0.034, TH: 0.085 };
  const NPER = 13, P = (RF.Z1 - RF.Z0) / NPER;   // 瓦垄间距

  // ───────── 车板 ─────────
  {
    const n = 9, pw = (DECK.x1 - DECK.x0) / n;
    const items = [];
    for (let i = 0; i < n; i++) {
      const len = DECK.z1 - DECK.z0 - rr(0, 0.08);
      items.push({ p: [DECK.x0 + pw * (i + 0.5), DY - 0.03 + rr(-0.006, 0.006), (DECK.z0 + DECK.z1) / 2 + rr(-0.03, 0.03)], s: [pw - 0.008, 0.06, len], r: [0, 0, rr(-0.01, 0.01)], c: rr(0.75, 1.1) });
    }
    inst(new THREE.BoxGeometry(1, 1, 1), M.plank, items, root);
    // 板上一排铁钉
    const nail = new THREE.CylinderGeometry(0.012, 0.012, 0.01, 6);
    for (let i = 0; i < n; i++) for (const z of [-1.52, -0.95, 0.1, 1.0, 1.6]) B.put(M.iron, nail, DECK.x0 + pw * (i + 0.5), DY + 0.002, z);
    // 车板下的横梁
    const beam = new THREE.BoxGeometry(1.9, 0.09, 0.09);
    for (const z of [-1.55, -0.95, 0.1, 1.0, 1.62]) B.put(M.woodDk, beam, 0, DY - 0.105, z);
    // 正面裙板 + 铁包角 + 铆钉
    B.put(M.woodDk, new THREE.BoxGeometry(0.045, 0.13, DECK.z1 - DECK.z0 + 0.04), DECK.x1 + 0.025, DY - 0.07, (DECK.z0 + DECK.z1) / 2);
    const stud = new THREE.SphereGeometry(0.014, 6, 4);
    for (let z = DECK.z0 + 0.1; z < DECK.z1; z += 0.28) B.put(M.iron, stud, DECK.x1 + 0.05, DY - 0.07, z);
    const strap = new THREE.BoxGeometry(0.05, 0.14, 0.05);
    for (const z of [DECK.z0 + 0.02, DECK.z1 - 0.02]) for (const x of [DECK.x1 + 0.028, DECK.x0 - 0.02]) B.put(M.iron, strap, x, DY - 0.07, z);
    // 车辕（兼车架）：两根长木杆，往 +Z 收拢上翘，搭在木架上
    for (const s of [-1, 1]) {
      const curve = new THREE.CatmullRomCurve3([V3(s * 0.9, 0.68, -1.64), V3(s * 0.9, 0.68, 0.2), V3(s * 0.9, 0.68, 1.45), V3(s * 0.8, 0.69, 1.95), V3(s * 0.6, 0.74, 2.24), V3(s * 0.5, 0.84, 2.36)]);
      B.put(M.woodDk, new THREE.TubeGeometry(curve, 36, 0.055, 7, false));
      B.put(M.iron, new THREE.CylinderGeometry(0.06, 0.06, 0.07, 8), s * 0.5, 0.845, 2.36, 0.75, 0, 0);
    }
    // 后栏杆（-X 侧）和 -Z 端栏杆
    const rail = new THREE.CylinderGeometry(0.024, 0.024, 1, 6);
    B.put(M.woodDk, rail, DECK.x0 + 0.03, DY + 0.3, (DECK.z0 + DECK.z1) / 2 - 0.4, PI / 2, 0, 0, 1, 2.45, 1);
    B.put(M.woodDk, rail, 0, DY + 0.3, DECK.z0 + 0.03, 0, 0, PI / 2, 1, 1.86, 1);
    const bal = new THREE.BoxGeometry(0.035, 0.3, 0.035);
    for (let z = DECK.z0 + 0.03; z < 0.85; z += 0.26) B.put(M.woodDk, bal, DECK.x0 + 0.03, DY + 0.15, z);
    for (let x = -0.7; x < 0.9; x += 0.3) B.put(M.woodDk, bal, x, DY + 0.15, DECK.z0 + 0.03);
  }

  // ───────── 大木轮 ×2 ─────────
  {
    const ring = (ro, ri, seg) => {
      const s = new THREE.Shape(); s.absarc(0, 0, ro, 0, TAU, false);
      const h = new THREE.Path(); h.absarc(0, 0, ri, 0, TAU, true); s.holes.push(h);
      return s;
    };
    const felloe = new THREE.ExtrudeGeometry(ring(0.6, 0.52), { depth: 0.08, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 1, curveSegments: 30 });
    felloe.translate(0, 0, -0.04);
    const tire = new THREE.ExtrudeGeometry(ring(AX.R, 0.598), { depth: 0.095, bevelEnabled: false, curveSegments: 34 });
    tire.translate(0, 0, -0.0475);
    const spoke = new THREE.CylinderGeometry(0.019, 0.028, 0.44, 6);
    const hub = new THREE.LatheGeometry([[0.03, -0.16], [0.07, -0.155], [0.105, -0.1], [0.125, -0.03], [0.128, 0.03], [0.11, 0.1], [0.075, 0.15], [0.03, 0.16]].map((p) => new THREE.Vector2(p[0], p[1])), 12);
    const band = new THREE.TorusGeometry(0.118, 0.012, 5, 14);
    const cap = new THREE.CylinderGeometry(0.05, 0.06, 0.06, 8);
    const rivet = new THREE.SphereGeometry(0.013, 5, 4);
    for (const s of [-1, 1]) {
      const x = s * WX;
      B.put(M.woodDk, felloe, x, AX.y, AX.z, 0, PI / 2, 0);
      B.put(M.iron, tire, x, AX.y, AX.z, 0, PI / 2, 0);
      const off = s > 0 ? 0.13 : 0;
      for (let k = 0; k < 12; k++) {
        const a = k / 12 * TAU + off;
        B.put(M.woodDk, spoke, x, AX.y + Math.cos(a) * 0.31, AX.z + Math.sin(a) * 0.31, a, 0, 0);
        B.put(M.iron, rivet, x + s * 0.05, AX.y + Math.cos(a + 0.13) * AX.R * 0.96, AX.z + Math.sin(a + 0.13) * AX.R * 0.96);
      }
      B.put(M.woodDk, hub, x, AX.y, AX.z, 0, 0, -PI / 2);
      for (const d of [-0.07, 0.07]) B.put(M.iron, band, x + d, AX.y, AX.z, 0, PI / 2, 0);
      B.put(M.iron, cap, x + s * 0.17, AX.y, AX.z, 0, 0, PI / 2);
    }
    B.put(M.iron, new THREE.CylinderGeometry(0.04, 0.04, WX * 2 + 0.3, 8), 0, AX.y, AX.z, 0, 0, PI / 2);
    // 轴下的托木
    for (const s of [-1, 1]) B.put(M.woodDk, new THREE.BoxGeometry(0.12, 0.08, 0.3), s * 0.7, AX.y + 0.03, AX.z);
  }

  // ───────── 车辕下的木架 ─────────
  {
    const TZ = 2.05;
    B.put(M.woodDk, new THREE.BoxGeometry(1.75, 0.08, 0.1), 0, 0.6, TZ);
    const leg = new THREE.CylinderGeometry(0.03, 0.036, 0.68, 6);
    for (const s of [-1, 1]) for (const d of [-1, 1]) B.put(M.woodDk, leg, s * 0.78, 0.3, TZ + d * 0.14, -d * 0.42, 0, 0);
    B.put(M.woodDk, new THREE.BoxGeometry(1.6, 0.05, 0.05), 0, 0.22, TZ + 0.12);
    // 绑车辕的麻绳
    const tie = new THREE.TorusGeometry(0.07, 0.014, 5, 10);
    for (const s of [-1, 1]) B.put(M.rope, tie, s * 0.71, 0.67, TZ, 0, 0, 0);
  }

  // ───────── 瓦顶 ─────────
  // 坡面：上陡下缓的凹曲线，四角起翘外撇；顶面带一垄垄筒瓦 + 板瓦沟
  const roofBase = (u, z, side) => {
    const dz = Math.min(z - RF.Z0, RF.Z1 - z);
    const e = clamp(1 - dz / 0.8, 0, 1), e2 = e * e;
    const f = 0.3 * u + 0.7 * (1 - (1 - u) * (1 - u));
    const x = side * u * (RF.XS + 0.06 * e2);
    const y = RF.RY - RF.DROP * f + 0.24 * e2 * u * u * u;
    const zz = z + Math.sign(z - (RF.Z0 + RF.Z1) / 2) * 0.07 * e * u * u;
    return [x, y, zz];
  };
  const rw = RF.RR / P;            // 筒瓦占一个周期的比例（半宽）
  const tileH = (s) => {
    const fr = s - Math.floor(s);
    const d = (fr - 0.5) / rw;
    if (Math.abs(d) < 1) return RF.RR * Math.sqrt(1 - d * d);
    const tt = fr < 0.5 ? (fr + 0.5 - rw) / (1 - 2 * rw) : (fr - 0.5 - rw) / (1 - 2 * rw);
    return -0.016 * Math.sin(PI * clamp(tt, 0, 1));
  };
  const sList = (() => {
    const out = [0];
    const roll = [-1, -0.9, -0.66, -0.34, 0, 0.34, 0.66, 0.9, 1];
    const tr = [0.2, 0.4, 0.6, 0.8];
    for (let k = 0; k < NPER; k++) {
      for (const t of tr) out.push(k - 0.5 + rw + t * (1 - 2 * rw));
      for (const d of roll) out.push(k + 0.5 + d * rw);
    }
    for (const t of tr) out.push(NPER - 0.5 + rw + t * (1 - 2 * rw));
    out.push(NPER);
    return out.filter((s) => s >= 0 && s <= NPER).sort((a, b) => a - b).filter((s, i, a) => i === 0 || s - a[i - 1] > 1e-4);
  })();
  const NU = 12;
  const uOf = (i) => i / NU;
  {
    const parts = [];   // [geo, matIndex]
    for (const side of [-1, 1]) {
      const nj = sList.length - 1;
      // 顶面
      parts.push([gridGeo(NU, nj, (i, j) => {
        const u = uOf(i), s = sList[j], z = RF.Z0 + s * P;
        const b = roofBase(u, z, side);
        return [b[0], b[1] + tileH(s) * (0.6 + 0.4 * sstep(0, 0.15, u)), b[2], s * 0.5, u * 3];
      }), 0]);
      // 底面（望板）
      parts.push([gridGeo(5, nj, (i, j) => {
        const u = i / 5, s = sList[j], z = RF.Z0 + s * P;
        const b = roofBase(u, z, side);
        return [b[0], b[1] - RF.TH, b[2], z, u * 1.4];
      }), 1]);
      // 檐口封檐
      parts.push([gridGeo(1, nj, (i, j) => {
        const s = sList[j], z = RF.Z0 + s * P;
        const b = roofBase(1, z, side);
        return [b[0], i === 0 ? b[1] + tileH(s) : b[1] - RF.TH, b[2], z, i * 0.1];
      }), 0]);
    }
    // 合成一个带两组材质的几何
    const pos = [], nor = [], uv = [], idx = [], groups = [];
    let vOff = 0;
    for (const [g, mi] of parts) {
      const start = idx.length;
      pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); uv.push(...g.attributes.uv.array);
      for (const k of g.index.array) idx.push(k + vOff);
      vOff += g.attributes.position.count;
      groups.push([start, idx.length - start, mi]);
      g.dispose();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    for (const [st, ct, mi] of groups) geo.addGroup(st, ct, mi);
    const roof = new THREE.Mesh(geo, [M.tile, M.under]);
    roof.castShadow = true; roof.receiveShadow = true;
    root.add(roof);
  }
  const slopeTan = (u, z, side) => {
    const a = roofBase(Math.max(0, u - 0.01), z, side), b = roofBase(Math.min(1, u + 0.01), z, side);
    return V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
  };
  // 瓦当（筒瓦端头的圆盘）+ 滴水（板瓦沟口的尖瓦）
  {
    const disc = new THREE.CylinderGeometry(RF.RR * 1.08, RF.RR * 1.08, 0.022, 12);
    const tri = new THREE.Shape(); tri.moveTo(-P * 0.3, 0); tri.lineTo(P * 0.3, 0); tri.quadraticCurveTo(P * 0.12, -0.03, 0, -0.065); tri.quadraticCurveTo(-P * 0.12, -0.03, -P * 0.3, 0);
    const drip = new THREE.ExtrudeGeometry(tri, { depth: 0.014, bevelEnabled: false, curveSegments: 4 });
    const dItems = [], tItems = [];
    for (const side of [-1, 1]) for (let k = 0; k < NPER; k++) {
      const z = RF.Z0 + (k + 0.5) * P;
      const b = roofBase(1, z, side), t = slopeTan(1, z, side);
      dItems.push({ p: [b[0] + t.x * 0.008, b[1] + t.y * 0.008, b[2]], q: new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), t) });
      if (k < NPER - 0) {
        const z2 = RF.Z0 + (k + 1) * P;
        if (k < NPER - 1) {
          const b2 = roofBase(1, z2, side);
          tItems.push({ p: [b2[0], b2[1] - 0.012, b2[2]], r: [0, side > 0 ? PI / 2 : -PI / 2, 0] });
        }
      }
    }
    inst(disc, M.tileDk, dItems, root, false);
    inst(drip, M.tileDk, tItems, root, false);
  }
  // 正脊 + 两端鸱吻 + 中间二龙戏珠
  const RIDGE_TOP = RF.RY + 0.2;
  {
    const sh = new THREE.Shape();
    sh.moveTo(-0.12, -0.06); sh.lineTo(0.12, -0.06); sh.lineTo(0.12, 0.03); sh.lineTo(0.09, 0.045); sh.lineTo(0.09, 0.12); sh.lineTo(0.105, 0.13);
    sh.quadraticCurveTo(0.105, 0.195, 0, 0.2); sh.quadraticCurveTo(-0.105, 0.195, -0.105, 0.13); sh.lineTo(-0.09, 0.12); sh.lineTo(-0.09, 0.045); sh.lineTo(-0.12, 0.03); sh.closePath();
    const len = RF.Z1 - RF.Z0 + 0.06;
    const ridge = new THREE.ExtrudeGeometry(sh, { depth: len, bevelEnabled: false, curveSegments: 4 });
    B.put(M.tileDk, ridge, 0, RF.RY, RF.Z0 - 0.03);
    // 脊身两道线脚
    const strip = new THREE.BoxGeometry(0.2, 0.014, len - 0.1);
    B.put(M.tileDk, strip, 0, RF.RY + 0.085, (RF.Z0 + RF.Z1) / 2);

    // 鸱吻：往里卷的鱼尾形
    const cw = new THREE.Shape();
    cw.moveTo(0, 0); cw.lineTo(0.22, 0);
    cw.quadraticCurveTo(0.12, 0.08, 0.13, 0.19);
    cw.quadraticCurveTo(0.14, 0.27, 0.22, 0.29);
    cw.lineTo(0.2, 0.33);
    cw.quadraticCurveTo(0.05, 0.37, -0.02, 0.25);
    cw.lineTo(-0.07, 0.24); cw.lineTo(-0.02, 0.19); cw.lineTo(-0.065, 0.15); cw.lineTo(-0.015, 0.11); cw.lineTo(-0.05, 0.07);
    cw.quadraticCurveTo(-0.02, 0.03, 0, 0);
    const hole = new THREE.Path(); hole.absarc(0.1, 0.14, 0.022, 0, TAU, true); cw.holes.push(hole);
    const cwGeo = new THREE.ExtrudeGeometry(cw, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.01, bevelSegments: 2, curveSegments: 8 });
    cwGeo.translate(0, 0, -0.035);
    B.put(M.glaze, cwGeo, 0, RIDGE_TOP - 0.01, RF.Z0 + 0.02, 0, -PI / 2, 0);
    B.put(M.glaze, cwGeo, 0, RIDGE_TOP - 0.01, RF.Z1 - 0.02, 0, PI / 2, 0);

    // 龙：抽象剪影（S 形身子、张口、后掠的角、背鳍），两条相对衔珠
    const dr = new THREE.Shape();
    dr.moveTo(-0.5, 0); dr.lineTo(-0.12, 0);
    dr.quadraticCurveTo(-0.03, 0.05, -0.05, 0.125);
    dr.lineTo(0.03, 0.14); dr.lineTo(-0.02, 0.172);
    dr.lineTo(0.05, 0.205); dr.lineTo(0.04, 0.238);
    dr.quadraticCurveTo(-0.01, 0.255, -0.05, 0.265);
    dr.lineTo(-0.17, 0.35); dr.lineTo(-0.105, 0.262);
    dr.lineTo(-0.165, 0.245); dr.lineTo(-0.125, 0.208); dr.lineTo(-0.2, 0.195); dr.lineTo(-0.155, 0.158);
    dr.quadraticCurveTo(-0.23, 0.07, -0.3, 0.115);
    dr.lineTo(-0.325, 0.165); dr.lineTo(-0.355, 0.125); dr.lineTo(-0.385, 0.168); dr.lineTo(-0.41, 0.118);
    dr.quadraticCurveTo(-0.48, 0.13, -0.52, 0.2);
    dr.lineTo(-0.555, 0.18);
    dr.quadraticCurveTo(-0.535, 0.075, -0.5, 0);
    const eye = new THREE.Path(); eye.absarc(-0.035, 0.222, 0.01, 0, TAU, true); dr.holes.push(eye);
    const drGeo = new THREE.ExtrudeGeometry(dr, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.008, bevelSegments: 2, curveSegments: 6 });
    drGeo.translate(0, 0, -0.025);
    const zc = (RF.Z0 + RF.Z1) / 2;
    B.put(M.glaze, drGeo, 0, RIDGE_TOP - 0.01, zc - 0.1, 0, -PI / 2, 0, 0.92, 0.92, 0.92);
    B.put(M.glaze, drGeo, 0, RIDGE_TOP - 0.01, zc + 0.1, 0, PI / 2, 0, 0.92, 0.92, 0.92);
    // 火珠 + 莲座
    const seat = new THREE.LatheGeometry([[0.0, 0], [0.07, 0], [0.075, 0.02], [0.05, 0.04], [0.065, 0.06], [0.03, 0.075], [0, 0.075]].map((p) => new THREE.Vector2(p[0], p[1])), 12);
    B.put(M.glaze, seat, 0, RIDGE_TOP - 0.01, zc);
    const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 10), M.pearl);
    pearl.position.set(0, RIDGE_TOP + 0.13, zc);
    root.add(pearl);
    // 火焰纹圈
    const fl = new THREE.Shape();
    const nT = 7;
    for (let k = 0; k <= nT * 2; k++) {
      const a = PI * 0.95 - k / (nT * 2) * PI * 1.9 - PI / 2 + PI;
      const r = k % 2 ? 0.105 : 0.14 + (k === nT ? 0.05 : 0);
      const x = Math.sin(a) * r, y = -Math.cos(a) * r;
      if (k === 0) fl.moveTo(x, y); else fl.lineTo(x, y);
    }
    fl.lineTo(0, -0.09);
    const flH = new THREE.Path(); flH.absarc(0, 0, 0.075, 0, TAU, true); fl.holes.push(flH);
    const flGeo = new THREE.ExtrudeGeometry(fl, { depth: 0.025, bevelEnabled: false, curveSegments: 10 });
    flGeo.translate(0, 0, -0.0125);
    B.put(M.gold, flGeo, 0, RIDGE_TOP + 0.13, zc, 0, PI / 2, 0);
  }
  // 博风板（两头山墙沿着屋面弯下来的红漆板）+ 垂脊 + 悬鱼
  {
    for (const zEnd of [RF.Z0, RF.Z1]) {
      const pts = [];
      for (let k = 0; k <= 24; k++) {
        const t = k / 24, side = t < 0.5 ? -1 : 1, u = Math.abs(t - 0.5) * 2;
        const b = roofBase(u, zEnd, side);
        pts.push(V3(b[0], b[1] + 0.02, b[2] + (zEnd < 0 ? -0.025 : 0.025)));
      }
      const posA = [];
      const T = 0.045, H = 0.16;
      for (let k = 0; k < pts.length - 1; k++) {
        const a = pts[k], b = pts[k + 1];
        const quad = (p1, p2, p3, p4) => posA.push(...p1, ...p2, ...p3, ...p1, ...p3, ...p4);
        const c = (p, dy, dz) => [p.x, p.y + dy, p.z + dz];
        quad(c(a, 0, -T / 2), c(b, 0, -T / 2), c(b, -H, -T / 2), c(a, -H, -T / 2));
        quad(c(a, 0, T / 2), c(a, -H, T / 2), c(b, -H, T / 2), c(b, 0, T / 2));
        quad(c(a, -H, -T / 2), c(b, -H, -T / 2), c(b, -H, T / 2), c(a, -H, T / 2));
        quad(c(a, 0, -T / 2), c(a, 0, T / 2), c(b, 0, T / 2), c(b, 0, -T / 2));
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(posA, 3));
      const uvA = []; for (let i = 0; i < posA.length / 3; i++) uvA.push(posA[i * 3] * 0.6, posA[i * 3 + 1] * 0.6);
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uvA, 2));
      g.computeVertexNormals();
      B.put(M.lacquer, g);
      g.dispose();
      // 垂脊：沿博风板顶上一条圆脊
      const top = pts.map((p) => V3(p.x, p.y + 0.035, p.z - (zEnd < 0 ? -0.03 : 0.03)));
      B.put(M.tileDk, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(top), 40, 0.042, 6, false));
      for (const k of [0, pts.length - 1]) {   // 垂脊下端翘起的小卷
        const p = top[k];
        B.put(M.glaze, new THREE.TorusGeometry(0.05, 0.022, 6, 10, PI * 1.3), p.x * 1.0, p.y + 0.04, p.z, 0, PI / 2, k ? -0.6 : 0.6 + PI);
      }
      // 悬鱼
      const fish = new THREE.Shape();
      fish.moveTo(0, 0); fish.quadraticCurveTo(0.09, -0.06, 0.05, -0.17); fish.lineTo(0.08, -0.24); fish.lineTo(0, -0.2); fish.lineTo(-0.08, -0.24); fish.lineTo(-0.05, -0.17); fish.quadraticCurveTo(-0.09, -0.06, 0, 0);
      const fg = new THREE.ExtrudeGeometry(fish, { depth: 0.025, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 1, curveSegments: 6 });
      const tp = roofBase(0, zEnd, 1);
      B.put(M.lacquer, fg, 0, tp[1] - 0.13, tp[2] + (zEnd < 0 ? -0.06 : 0.035));
      B.put(M.gold, new THREE.SphereGeometry(0.022, 8, 6), 0, tp[1] - 0.2, tp[2] + (zEnd < 0 ? -0.07 : 0.07));
    }
  }
  // 屋架：四根红柱 + 柱础 + 檐枋 + 雀替 + 檩条 + 椽子
  const POST = { x: 0.85, zs: [-1.45, 0.35], top: roofBase(0.85 / RF.XS, -0.5, 1)[1] - RF.TH };
  {
    const post = new THREE.CylinderGeometry(0.055, 0.062, POST.top - DY, 10);
    const base = new THREE.LatheGeometry([[0, 0], [0.1, 0], [0.105, 0.025], [0.09, 0.06], [0.07, 0.075], [0, 0.075]].map((p) => new THREE.Vector2(p[0], p[1])), 10);
    for (const sx of [-1, 1]) for (const z of POST.zs) {
      B.put(M.lacquer, post, sx * POST.x, (POST.top + DY) / 2, z);
      B.put(M.stone, base, sx * POST.x, DY, z);
      B.put(M.woodDk, new THREE.BoxGeometry(0.15, 0.07, 0.15), sx * POST.x, POST.top - 0.02, z);   // 坐斗
    }
    const zA = POST.zs[0] - 0.2, zB = POST.zs[1] + 0.22;
    const fang = new THREE.BoxGeometry(0.1, 0.15, zB - zA);
    for (const sx of [-1, 1]) {
      B.put(M.lacquer, fang, sx * POST.x, POST.top - 0.1, (zA + zB) / 2);
      B.put(M.woodDk, new THREE.BoxGeometry(0.08, 0.05, zB - zA - 0.1), sx * POST.x, POST.top - 0.22, (zA + zB) / 2);
    }
    const tieB = new THREE.BoxGeometry(POST.x * 2 + 0.1, 0.13, 0.1);
    for (const z of POST.zs) B.put(M.lacquer, tieB, 0, POST.top - 0.09, z);
    // 雀替：柱头两侧的卷云托木
    const qt = new THREE.Shape();
    qt.moveTo(0, 0); qt.lineTo(0.34, 0); qt.quadraticCurveTo(0.3, -0.05, 0.22, -0.05); qt.quadraticCurveTo(0.16, -0.05, 0.15, -0.09);
    qt.quadraticCurveTo(0.1, -0.13, 0.05, -0.12); qt.quadraticCurveTo(0.02, -0.2, 0, -0.22); qt.lineTo(0, 0);
    const qg = new THREE.ExtrudeGeometry(qt, { depth: 0.05, bevelEnabled: false, curveSegments: 6 });
    qg.translate(0, 0, -0.025);
    for (const sx of [-1, 1]) for (const z of POST.zs) for (const d of [-1, 1]) {
      if (z > 0 && d > 0) continue;
      B.put(M.gold, qg, sx * POST.x, POST.top - 0.175, z + d * 0.05, 0, d > 0 ? -PI / 2 : PI / 2, 0);
    }
    // 瓜柱 + 脊檩 + 金檩
    const ridgeY = RF.RY - RF.TH - 0.06;
    const purY = roofBase(0.4, 0, 1)[1] - RF.TH - 0.05;
    for (const z of POST.zs) {
      B.put(M.woodDk, new THREE.BoxGeometry(0.08, ridgeY - POST.top + 0.05, 0.08), 0, (ridgeY + POST.top) / 2, z);
      for (const sx of [-1, 1]) B.put(M.woodDk, new THREE.BoxGeometry(0.07, purY - POST.top + 0.05, 0.07), sx * 0.47, (purY + POST.top) / 2, z);
      for (const sx of [-1, 1]) B.put(M.woodDk, new THREE.BoxGeometry(0.05, 0.05, 0.62), sx * 0.24, (ridgeY + purY) / 2 + 0.02, z, Math.atan2(ridgeY - purY, 0.47) * 0, 0, 0, 1, 1, 1);
    }
    const cyl = new THREE.CylinderGeometry(0.06, 0.06, RF.Z1 - RF.Z0 - 0.1, 8);
    B.put(M.woodDk, cyl, 0, ridgeY, (RF.Z0 + RF.Z1) / 2, PI / 2, 0, 0);
    const cyl2 = new THREE.CylinderGeometry(0.05, 0.05, RF.Z1 - RF.Z0 - 0.1, 8);
    for (const sx of [-1, 1]) B.put(M.woodDk, cyl2, sx * 0.47, purY, (RF.Z0 + RF.Z1) / 2, PI / 2, 0, 0);
    // 椽子：两段，贴着望板底，檐口露出圆头
    const raf = new THREE.CylinderGeometry(0.026, 0.026, 1, 6);
    const items = [];
    for (const side of [-1, 1]) for (let k = 0; k < NPER; k++) {
      const z = RF.Z0 + (k + 0.5) * P;
      for (const [u0, u1] of [[0.02, 0.5], [0.5, 1.02]]) {
        const a = roofBase(u0, z, side), b = roofBase(Math.min(u1, 1), z, side);
        if (u1 > 1) { const t = slopeTan(1, z, side); b[0] += t.x * 0.04; b[1] += t.y * 0.04; }
        const va = V3(a[0], a[1] - RF.TH - 0.03, a[2]), vb = V3(b[0], b[1] - RF.TH - 0.03, b[2]);
        const dir = vb.clone().sub(va);
        const L = dir.length();
        items.push({ p: [(va.x + vb.x) / 2, (va.y + vb.y) / 2, (va.z + vb.z) / 2], q: new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), dir.normalize()), s: [1, L, 1] });
      }
    }
    inst(raf, M.woodDk, items, root, false);
  }

  // ───────── 火塘 + 炭火 + 火苗 ─────────
  const HY = DY + 0.09;    // 火塘底板面
  {
    const plate = new THREE.LatheGeometry([[0, 0], [0.52, 0], [0.57, 0.02], [0.58, 0.065], [0.55, 0.09], [0, 0.09]].map((p) => new THREE.Vector2(p[0], p[1])), 24);
    B.put(M.clay, plate, HC.x, DY, HC.z);
    const ash = new THREE.LatheGeometry([[0, 0.05], [0.25, 0.045], [0.42, 0.02], [0.45, 0]].map((p) => new THREE.Vector2(p[0], p[1])).reverse(), 20);
    B.put(M.ash, ash, HC.x, HY, HC.z);
    // 一圈压火的石头
    const stone = new THREE.IcosahedronGeometry(1, 0);
    const st = [];
    for (let k = 0; k < 15; k++) {
      const a = k / 15 * TAU + rr(-0.1, 0.1), r = 0.5;
      st.push({ p: [HC.x + Math.cos(a) * r, HY + 0.04, HC.z + Math.sin(a) * r], r: [rnd() * 3, rnd() * 3, rnd() * 3], s: [rr(0.08, 0.11), rr(0.06, 0.09), rr(0.07, 0.1)], c: rr(0.55, 1.0) });
    }
    inst(stone, M.stone, st, root);
    // 炭块：越靠中间堆得越高；有的通红有的暗
    const coalGeo = new THREE.IcosahedronGeometry(1, 0);
    const cs = [];
    for (let k = 0; k < 46; k++) {
      const r = Math.sqrt(rnd()) * 0.4, a = rnd() * TAU;
      const hot = rnd();
      cs.push({ p: [HC.x + Math.cos(a) * r, HY + 0.05 + (0.4 - r) * 0.12 + rr(0, 0.02), HC.z + Math.sin(a) * r], r: [rnd() * 3, rnd() * 3, rnd() * 3], s: [rr(0.03, 0.055), rr(0.025, 0.045), rr(0.03, 0.055)], c: hot < 0.25 ? 0.04 : hot < 0.65 ? 0.4 : 1.0 });
    }
    // 柴头：几根烧了一半的木柴交叉伸进火里
    const logGeo = new THREE.CylinderGeometry(0.04, 0.045, 0.6, 7);
    for (const [a, l] of [[0.4, 0.62], [2.3, 0.55], [4.1, 0.6]]) {
      B.put(M.burnt, logGeo, HC.x + Math.cos(a) * 0.3, HY + 0.07, HC.z + Math.sin(a) * 0.3, 0, -a, PI / 2 - 0.12, 1, l / 0.6, 1);
    }
    var coalMesh = inst(coalGeo, M.coal, cs, root, false);
    var coalBase = cs.map((c) => c.c);
    // 火苗：几簇往上舔鼎底的焰舌
    const flameGeo = new THREE.LatheGeometry([[0, 0], [0.06, 0.02], [0.075, 0.05], [0.06, 0.1], [0.032, 0.16], [0.01, 0.21], [0, 0.23]].map((p) => new THREE.Vector2(p[0], p[1])), 8);
    var flames = [];
    for (let k = 0; k < 11; k++) {
      const a = k / 11 * TAU + rr(0, 0.5), r = rr(0.04, 0.3);
      flames.push({ x: HC.x + Math.cos(a) * r, z: HC.z + Math.sin(a) * r, s: rr(0.55, 0.95), ph: rnd() * 10 });
    }
    var flameMesh = new THREE.InstancedMesh(flameGeo, M.flame, flames.length);
    flameMesh.castShadow = false;
    flameMesh.frustumCulled = false;
    root.add(flameMesh);
  }

  // ───────── 三足青铜鼎 ─────────
  const DING = { y: HY + 0.36, rot: -0.35 };
  {
    const dg = new THREE.Group();
    dg.position.set(HC.x, DING.y, HC.z);
    dg.rotation.y = DING.rot;
    root.add(dg);
    const DB = batcher();
    DB.put(M.bronze, new THREE.LatheGeometry(DING_PTS.map((p) => new THREE.Vector2(p[0], p[1])), 44));
    // 颈部两道凸弦
    for (const y of [0.445, 0.525]) DB.put(M.bronze, new THREE.TorusGeometry(0.372, 0.009, 5, 44), 0, y, 0, PI / 2, 0, 0);
    // 扉棱：纹带上的六道竖棱
    const fin = new THREE.BoxGeometry(0.03, 0.1, 0.02);
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + PI / 6; DB.put(M.bronze, fin, Math.cos(a) * 0.375, 0.485, Math.sin(a) * 0.375, 0, -a, 0); }
    // 立耳
    const ear = new THREE.Shape();
    ear.moveTo(-0.1, 0); ear.lineTo(-0.1, 0.13); ear.quadraticCurveTo(-0.1, 0.21, -0.03, 0.21); ear.lineTo(0.03, 0.21); ear.quadraticCurveTo(0.1, 0.21, 0.1, 0.13); ear.lineTo(0.1, 0); ear.lineTo(-0.1, 0);
    const eh = new THREE.Path();
    eh.moveTo(-0.055, 0.04); eh.lineTo(0.055, 0.04); eh.lineTo(0.055, 0.125); eh.quadraticCurveTo(0.055, 0.165, 0.02, 0.165); eh.lineTo(-0.02, 0.165); eh.quadraticCurveTo(-0.055, 0.165, -0.055, 0.125); eh.lineTo(-0.055, 0.04);
    ear.holes.push(eh);
    const earGeo = new THREE.ExtrudeGeometry(ear, { depth: 0.035, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 1, curveSegments: 6 });
    earGeo.translate(0, 0, -0.0175);
    earGeo.scale(1.25, 1.25, 1);
    for (const s of [-1, 1]) DB.put(M.bronze, earGeo, 0, 0.598, s * 0.415, s * 0.12, 0, 0);
    // 蹄足：上粗（兽面鼓包）中细下撇
    const leg = new THREE.LatheGeometry([[0, 0], [0.078, 0], [0.084, 0.03], [0.062, 0.07], [0.046, 0.15], [0.05, 0.24], [0.072, 0.33], [0.08, 0.38], [0.06, 0.43], [0, 0.44]].map((p) => new THREE.Vector2(p[0], p[1])), 10);
    for (let k = 0; k < 3; k++) {
      const a = k / 3 * TAU + PI / 3;
      DB.put(M.bronze, leg, Math.cos(a) * 0.27, -0.36, Math.sin(a) * 0.27, -Math.sin(a) * 0.08, 0, Math.cos(a) * 0.08);
    }
    // 汤面
    DB.put(M.soup, new THREE.CircleGeometry(0.352, 32), 0, 0.52, 0, -PI / 2, 0, 0);
    // 汤里浮着的几片料（姜片、骨块）
    const bit = new THREE.SphereGeometry(1, 6, 4);
    for (let k = 0; k < 7; k++) { const a = rnd() * TAU, r = rr(0.05, 0.28); DB.put(k % 2 ? M.cut : M.clay, bit, Math.cos(a) * r, 0.525, Math.sin(a) * r, 0, rnd() * 3, 0, rr(0.03, 0.05), 0.012, rr(0.02, 0.035)); }
    DB.flush(dg, true);
  }
  // 长柄勺：勺头泡在汤里，柄搭在鼎沿上斜伸出来
  {
    const A = V3(HC.x + 0.06, DING.y + 0.52, HC.z - 0.1), Bp = V3(HC.x + 0.62, DING.y + 1.02, HC.z + 0.42);
    const dir = Bp.clone().sub(A); const L = dir.length(); dir.normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), dir);
    _m.compose(A.clone().add(Bp).multiplyScalar(0.5), q, _s.set(1, 1, 1));
    B.putM(M.woodDk, new THREE.CylinderGeometry(0.014, 0.017, L, 6), _m);
    B.put(M.iron, new THREE.SphereGeometry(0.075, 10, 6, 0, TAU, PI / 2, PI / 2), A.x, A.y + 0.04, A.z);
  }

  // ───────── 前柜台：碗、蒸笼、汤碗 ─────────
  {
    const CT = { x: 0.79, z0: -0.3, z1: 0.42, y: 1.2 };
    B.put(M.plank, new THREE.BoxGeometry(0.4, 0.055, CT.z1 - CT.z0), CT.x, CT.y - 0.028, (CT.z0 + CT.z1) / 2);
    B.put(M.woodDk, new THREE.BoxGeometry(0.03, 0.05, CT.z1 - CT.z0), CT.x + 0.2, CT.y + 0.01, (CT.z0 + CT.z1) / 2);
    for (const z of [CT.z0 + 0.04, CT.z1 - 0.04]) B.put(M.woodDk, new THREE.BoxGeometry(0.32, CT.y - DY - 0.05, 0.04), CT.x - 0.02, (CT.y + DY) / 2 - 0.025, z);
    // 碗（车斗下空着的那层板上也摞一摞）
    const bowlGeo = new THREE.LatheGeometry([[0.001, 0.022], [0.05, 0.03], [0.078, 0.06], [0.086, 0.074], [0.093, 0.076], [0.098, 0.074], [0.088, 0.055], [0.062, 0.028], [0.04, 0.012], [0.042, 0.0], [0.03, 0.0], [0.001, 0.0]].map((p) => new THREE.Vector2(p[0], p[1])).reverse(), 16);
    const items = [];
    const stack = (x, z, n, up) => { for (let i = 0; i < n; i++) items.push({ p: [x + rr(-0.004, 0.004), CT.y + (up ? i * 0.024 : 0.076 + i * 0.024), z + rr(-0.004, 0.004)], r: up ? [0, rnd() * 3, 0] : [PI, rnd() * 3, 0] }); };
    stack(CT.x + 0.06, CT.z0 + 0.1, 6, false);
    stack(CT.x - 0.08, CT.z0 + 0.14, 4, false);
    stack(CT.x + 0.08, CT.z0 + 0.3, 5, true);
    items.push({ p: [CT.x - 0.07, CT.y, CT.z0 + 0.34] });
    items.push({ p: [CT.x + 0.05, CT.y, CT.z0 + 0.48], r: [0, 1, 0] });
    for (let i = 0; i < 4; i++) items.push({ p: [-0.3 + i * 0.005, DY + i * 0.024, -1.32], r: [0, i, 0] });
    inst(bowlGeo, M.porcelain, items, root);
    for (const [x, z] of [[CT.x - 0.07, CT.z0 + 0.34], [CT.x + 0.05, CT.z0 + 0.48]]) B.put(M.soup, new THREE.CircleGeometry(0.078, 14), x, CT.y + 0.062, z, -PI / 2, 0, 0);
    // 筷子筒
    B.put(M.bamboo, new THREE.CylinderGeometry(0.04, 0.04, 0.14, 10), CT.x - 0.1, CT.y + 0.07, CT.z1 - 0.08);
    for (let i = 0; i < 9; i++) B.put(M.cut, new THREE.CylinderGeometry(0.004, 0.005, 0.24, 4), CT.x - 0.1 + rr(-0.02, 0.02), CT.y + 0.17, CT.z1 - 0.08 + rr(-0.02, 0.02), rr(-0.15, 0.15), 0, rr(-0.15, 0.15));
    // 蒸笼三层 + 笼盖（放在车板上、柜台旁）
    const sx = 0.22, sz = 0.2, sy = DY;
    const tier = new THREE.CylinderGeometry(0.2, 0.2, 0.1, 22, 1, true);
    const rim = new THREE.TorusGeometry(0.2, 0.012, 4, 22);
    for (let i = 0; i < 3; i++) {
      B.put(M.bamboo, tier, sx, sy + 0.05 + i * 0.105, sz);
      B.put(M.bamboo, rim, sx, sy + 0.1 + i * 0.105, sz, PI / 2, 0, 0);
      B.put(M.bamboo, rim, sx, sy + 0.005 + i * 0.105, sz, PI / 2, 0, 0);
    }
    const lid = new THREE.LatheGeometry([[0.205, 0], [0.205, 0.03], [0.17, 0.07], [0.08, 0.1], [0.02, 0.105], [0.0, 0.105]].map((p) => new THREE.Vector2(p[0], p[1])), 22);
    B.put(M.bamboo, lid, sx, sy + 0.315, sz);
    B.put(M.bamboo, new THREE.TorusGeometry(0.03, 0.008, 4, 8), sx, sy + 0.42, sz);
  }

  // ───────── 坛子、柴火 ─────────
  {
    const jar = new THREE.LatheGeometry([[0.001, 0], [0.12, 0], [0.17, 0.06], [0.2, 0.16], [0.19, 0.26], [0.13, 0.33], [0.09, 0.35], [0.097, 0.38], [0.085, 0.392], [0.001, 0.392]].map((p) => new THREE.Vector2(p[0], p[1])), 16);
    const cover = new THREE.LatheGeometry([[0.001, 0.43], [0.07, 0.425], [0.11, 0.4], [0.125, 0.37], [0.12, 0.33]].map((p) => new THREE.Vector2(p[0], p[1])).reverse(), 14);
    const string = new THREE.TorusGeometry(0.1, 0.01, 4, 14);
    const J = [[-0.62, -1.2, 1.0], [-0.64, -0.74, 0.85], [-0.36, -1.36, 0.75]];
    inst(jar, M.jar, J.map(([x, z, s]) => ({ p: [x, DY, z], s, r: [0, rnd() * 3, 0] })), root);
    for (const [x, z, s] of J) { B.put(M.redCloth, cover, x, DY, z, 0, 0, 0, s, s, s); B.put(M.rope, string, x, DY + 0.362 * s, z, PI / 2, 0, 0, s, s, s); }
    // 柴火：截面露出浅色木茬
    const logGeo = new THREE.CylinderGeometry(0.045, 0.05, 0.62, 7, 1);
    const logs = [];
    const bundle = (cx, cy, cz, ry, n) => {
      const ring = [[0, 0]];
      for (let k = 0; k < 6; k++) ring.push([Math.cos(k / 6 * TAU) * 0.092, Math.sin(k / 6 * TAU) * 0.092]);
      for (let i = 0; i < n; i++) {
        const [a, b] = ring[i % 7];
        const off = V3(a, b, 0).applyAxisAngle(V3(0, 1, 0), ry);
        const along = V3(0, 0, rr(-0.04, 0.04)).applyAxisAngle(V3(0, 1, 0), ry);
        logs.push({ p: [cx + off.x + along.x, cy + b + 0.095, cz + off.z + along.z], r: [PI / 2, ry, 0, 'YXZ'], s: [1, rr(0.9, 1.08), 1] });
      }
    };
    bundle(-0.25, DY, -1.12, PI / 2, 7);              // 车板后角一捆
    bundle(-0.95, 0, 1.68, 0.1, 7);                  // 车尾地上一捆
    // 车尾地上散摞的劈柴（三层井字）
    for (let l = 0; l < 3; l++) for (let i = 0; i < 3; i++) {
      const ry = l % 2 ? 0 : PI / 2;
      const o = (i - 1) * 0.16;
      logs.push({ p: [l % 2 ? -0.35 + o : -0.35, 0.05 + l * 0.095, l % 2 ? 1.95 : 1.95 + o], r: [PI / 2, ry, 0, 'YXZ'], s: [1, 0.75, 1] });
    }
    const logMesh = new THREE.InstancedMesh(logGeo, [M.bark, M.cut, M.cut], logs.length);
    logs.forEach((it, i) => { _e.set(...it.r); _q.setFromEuler(_e); _m.compose(_p.set(...it.p), _q, _s.set(...it.s)); logMesh.setMatrixAt(i, _m); });
    logMesh.castShadow = true; logMesh.receiveShadow = true;
    logMesh.computeBoundingBox(); logMesh.computeBoundingSphere();
    root.add(logMesh);
    const band = new THREE.TorusGeometry(0.15, 0.013, 4, 14);
    for (const d of [-0.18, 0.18]) {
      B.put(M.rope, band, -0.25 + d, DY + 0.095, -1.12, 0, PI / 2, 0);
      B.put(M.rope, band, -0.95 + Math.sin(0.1) * d, 0.095, 1.68 + Math.cos(0.1) * d, 0, 0.1, 0);
    }
  }

  // ───────── 小板凳 + 蒲扇（老头不在，凳子还在火边） ─────────
  {
    const x = 1.05, z = 1.78;
    B.put(M.plank, new THREE.CylinderGeometry(0.17, 0.165, 0.045, 14), x, 0.42, z);
    for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + 0.3; B.put(M.woodDk, new THREE.CylinderGeometry(0.018, 0.022, 0.42, 5), x + Math.cos(a) * 0.11, 0.2, z + Math.sin(a) * 0.11, Math.sin(a) * 0.12, 0, -Math.cos(a) * 0.12); }
    const fan = new THREE.Shape(); fan.absellipse(0, 0, 0.13, 0.15, 0, TAU, false, 0);
    const fg = new THREE.ExtrudeGeometry(fan, { depth: 0.008, bevelEnabled: false, curveSegments: 16 });
    B.put(M.bamboo, fg, x - 0.02, 0.447, z + 0.02, -PI / 2, 0, 0.6);
    B.put(M.woodDk, new THREE.CylinderGeometry(0.008, 0.008, 0.2, 5), x + 0.09, 0.452, z + 0.16, PI / 2, 0, -0.95);
  }

  // ───────── 挂件：葫芦、漏勺、卷起的竹帘 ─────────
  {
    const gourd = new THREE.LatheGeometry([[0.001, 0], [0.06, 0.01], [0.085, 0.05], [0.08, 0.1], [0.04, 0.14], [0.035, 0.16], [0.055, 0.19], [0.05, 0.23], [0.02, 0.255], [0.012, 0.28], [0.001, 0.29]].map((p) => new THREE.Vector2(p[0], p[1])), 12);
    const gx = POST.x + 0.07, gz = POST.zs[0] + 0.02;
    B.put(new THREE.MeshPhysicalMaterial({ color: '#b08440', roughness: 0.45, clearcoat: 0.4 }), gourd, gx, 1.62, gz);
    B.put(M.redCloth, new THREE.CylinderGeometry(0.004, 0.004, 0.5, 4), gx, 2.1, gz);
    B.put(M.redCloth, new THREE.TorusGeometry(0.04, 0.008, 4, 8), gx, 1.78, gz, PI / 2, 0, 0);
    // 柱子上一缕红布条
    B.put(M.redCloth, new THREE.PlaneGeometry(0.05, 0.35, 1, 3), POST.x + 0.06, 1.95, POST.zs[1], 0, PI / 2, 0.08);
    // 前檐下挂的漏勺、铁勺
    const hookZ = [-1.05, -0.92];
    for (let i = 0; i < 2; i++) {
      const z = hookZ[i];
      B.put(M.woodDk, new THREE.CylinderGeometry(0.01, 0.012, 0.42, 5), POST.x + 0.1, 2.02, z);
      B.put(M.iron, new THREE.SphereGeometry(i ? 0.06 : 0.075, 10, 5, 0, TAU, PI / 2, PI / 2), POST.x + 0.1, 1.83, z, 0, 0, PI / 2 * 0);
    }
    // 竹帘卷：-Z 端山面上卷起来的帘子
    B.put(M.bamboo, new THREE.CylinderGeometry(0.055, 0.055, POST.x * 2 - 0.1, 12), 0, POST.top - 0.27, POST.zs[0] - 0.07, 0, 0, PI / 2);
    for (const sx of [-0.5, 0.5]) B.put(M.rope, new THREE.TorusGeometry(0.06, 0.008, 4, 10), sx, POST.top - 0.27, POST.zs[0] - 0.07, 0, PI / 2, 0);
  }

  // ───────── 檐下红布幔 ─────────
  {
    const zA = POST.zs[0] - 0.2, zB = POST.zs[1] + 0.22, H = 0.2, nS = 6;
    const g = gridGeo(4, 60, (i, j) => {
      const t = j / 60, z = zA + (zB - zA) * t;
      const ph = (t * nS) % 1;
      const sag = Math.sin(PI * ph);
      const v = i / 4;
      const y = POST.top - 0.02 - v * (H * 0.7 + H * 0.4 * sag);
      const x = POST.x + 0.06 + v * v * 0.025 * sag + Math.sin(t * 90) * 0.004;
      return [x, y, z, t * 3, 1 - v];
    });
    B.put(M.valance, g);
    g.dispose();
  }

  // ───────── 后面的褪色布帘（会轻轻摆） ─────────
  const curtain = (() => {
    const zA = POST.zs[0] + 0.05, zB = POST.zs[1] - 0.05, top = POST.top - 0.18, H = 1.15;
    const NI = 10, NJ = 22;
    const g = gridGeo(NI, NJ, (i, j) => {
      const t = j / NJ, v = i / NI;
      let y = top - v * H;
      if (i === NI) y += -0.06 * noise1(j * 0.9) + 0.03 * Math.sin(j * 1.7);
      return [POST.x * -1 - 0.06, y, zA + (zB - zA) * t, t, 1 - v];
    });
    const base = g.attributes.position.array.slice();
    const mesh = new THREE.Mesh(g, M.curtain);
    mesh.castShadow = true; mesh.receiveShadow = true;
    root.add(mesh);
    // 布帘杆
    B.put(M.woodDk, new THREE.CylinderGeometry(0.02, 0.02, zB - zA + 0.1, 6), -POST.x - 0.06, top + 0.01, (zA + zB) / 2, PI / 2, 0, 0);
    return { mesh, base, NI, NJ };
  })();

  // ───────── 红灯笼 ×3 ─────────
  const lanterns = [];
  {
    const prof = [];
    for (let k = 0; k <= 10; k++) { const a = -PI / 2 + k / 10 * PI; prof.push(new THREE.Vector2(Math.max(0.001, Math.cos(a) * 0.15), Math.sin(a) * 0.135)); }
    const body = new THREE.LatheGeometry(prof, 24);
    { // 竹骨：沿经线往里收出一道道棱
      const p = body.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x);
        const k = 1 - 0.07 * Math.pow(0.5 + 0.5 * Math.cos(a * 12), 6);
        p.setX(i, x * k); p.setZ(i, z * k);
      }
      body.computeVertexNormals();
    }
    const capT = new THREE.CylinderGeometry(0.06, 0.075, 0.035, 12);
    const tassel = new THREE.CylinderGeometry(0.008, 0.04, 0.17, 8);
    const string = new THREE.CylinderGeometry(0.005, 0.005, 1, 4);
    const hangY = roofBase(1.0 / RF.XS, 0, 1)[1] - RF.TH - 0.04;
    const spots = [[1.03, -1.52, 0.32], [1.03, -0.6, 0.42], [1.03, 0.42, 0.3]];
    spots.forEach(([x, z, drop], i) => {
      const pivot = new THREE.Group();
      pivot.position.set(x, hangY, z);
      root.add(pivot);
      const LB = batcher();
      const cy = -drop - 0.135;
      LB.put(M.lacquerBk, string, 0, -drop / 2, 0, 0, 0, 0, 1, drop, 1);
      LB.put(M.lacquerBk, capT, 0, cy + 0.14, 0);
      LB.put(M.lacquerBk, capT, 0, cy - 0.14, 0, PI, 0, 0);
      LB.put(M.gold, new THREE.TorusGeometry(0.068, 0.006, 4, 16), 0, cy + 0.125, 0, PI / 2, 0, 0);
      LB.put(M.gold, new THREE.SphereGeometry(0.018, 8, 6), 0, cy - 0.17, 0);
      LB.put(M.redCloth, tassel, 0, cy - 0.27, 0);
      LB.flush(pivot, false);
      const lm = new THREE.Mesh(body, M.lantern);
      lm.position.y = cy;
      pivot.add(lm);
      lanterns.push({ pivot, ph: i * 1.7 });
    });
  }

  // ───────── 积雪（全部进 seasonSnow） ─────────
  {
    // 屋面雪：贴着瓦垄顶，往下渐薄，檐口露出一截瓦；挨着火塘那一头化得厉害
    for (const side of [-1, 1]) {
      const NI = 10, nj = sList.length - 1;
      const g = gridGeo(NI, nj, (i, j) => {
        const sv = sList[j], z = RF.Z0 + sv * P;
        const uEnd = 0.82 + 0.1 * noise1(z * 4 + side * 7) - 0.14 * sstep(0.0, 0.6, z - 0.1);
        const u = (i / NI) * uEnd;
        const b = roofBase(u, z, side);
        const edge = 1 - sstep(uEnd - 0.2, uEnd, u);
        const endFade = sstep(0.02, 0.14, Math.min(z - RF.Z0, RF.Z1 - z));
        const melt = 1 - 0.55 * sstep(-0.2, 0.6, z);
        const k = edge * endFade * melt;
        // 雪顺着瓦垄起伏：越厚越平，边缘贴回瓦面
        const th = tileH(sv) * (0.6 + 0.4 * sstep(0, 0.15, u));
        const y = th * (1 - 0.55 * k) + (0.012 + 0.03 * k + 0.018 * noise1(z * 7 + u * 11 + side * 3) * k) - 0.012 * (1 - k);
        return [b[0], b[1] + y, b[2], z, u];
      });
      SB.put(M.snow, g);
      g.dispose();
    }
    // 屋脊上的一条雪
    for (const [za, zb] of [[RF.Z0 + 0.2, -1.12], [0.04, RF.Z1 - 0.22]]) {
      const ridgeSnow = new THREE.CapsuleGeometry(0.075, zb - za, 3, 8);
      SB.put(M.snow, ridgeSnow, 0, RIDGE_TOP - 0.012, (za + zb) / 2, PI / 2, 0, 0, 1.0, 1, 0.5);
    }
    // 雪堆的通用形状：扁平、边缘不规则的半球
    const mound = new THREE.SphereGeometry(1, 14, 5, 0, TAU, 0, PI / 2);
    {
      const p = mound.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x);
        const k = 0.8 + 0.3 * noise1(a * 2.5 + 3) + 0.08 * Math.sin(a * 7);
        p.setXYZ(i, x * k, y * (0.85 + 0.3 * noise1(a * 3 + 9)), z * k);
      }
      mound.computeVertexNormals();
    }
    const heap = (x, y, z, sx, sy, sz, ry = 0) => SB.put(M.snow, mound, x, y - 0.005, z, 0, ry, 0, sx, sy, sz);
    // 车板上离火远的角落、栏杆脚下
    heap(-0.74, DY, 1.52, 0.2, 0.035, 0.14);
    heap(-0.82, DY, -1.48, 0.12, 0.07, 0.3, 0.2);
    heap(0.75, DY, -1.5, 0.2, 0.05, 0.1);
    // 车辕梢、木架横梁、轮顶
    for (const s of [-1, 1]) {
      heap(s * 0.4, 0.638, 2.05, 0.3, 0.014, 0.05);
    }
    for (const s of [-1, 1]) {
      const pts = [];
      for (let k = 0; k <= 8; k++) { const a = -0.75 + k / 8 * 1.5; pts.push(V3(s * WX, AX.y + Math.cos(a) * (AX.R + 0.01), AX.z + Math.sin(a) * (AX.R + 0.01))); }
      SB.put(M.snow, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, 0.03, 5, false), 0, 0, 0, 0, 0, 0, 1, 1, 1);
    }
    // 柴堆顶、坛子盖上一点
    heap(-0.35, 0.33, 1.95, 0.22, 0.04, 0.22);
    heap(-0.95, 0.27, 1.68, 0.12, 0.03, 0.3);
    // 地上：贴着轮子、木架腿积起来的薄雪窝（颜色压暗一点，和地面接得上）
    const gheap = (x, z, sx, sy, sz) => SB.put(M.snowGround, mound, x, -0.01, z, 0, 0, 0, sx, sy, sz);
    gheap(WX - 0.01, AX.z + 0.3, 0.1, 0.05, 0.22);
    gheap(-WX + 0.01, AX.z + 0.15, 0.11, 0.06, 0.3);
    gheap(-0.78, 2.1, 0.12, 0.05, 0.1);
    // 冰凌：两边檐口挂一排，靠火那头没有
    const cone = new THREE.ConeGeometry(1, 1, 5);
    cone.translate(0, -0.5, 0);
    const ic = [];
    for (const side of [-1, 1]) for (let k = 0; k < NPER - 1; k++) {
      const z = RF.Z0 + (k + 1) * P + rr(-0.03, 0.03);
      if (z > 0.15) continue;
      if (rnd() < 0.25) continue;
      const b = roofBase(1, z, side);
      const L = rr(0.06, 0.24) * (1 - sstep(-0.6, 0.15, z) * 0.7);
      ic.push({ p: [b[0], b[1] - 0.06, b[2]], s: [rr(0.012, 0.022), L, rr(0.012, 0.022)] });
    }
    inst(cone, M.ice, ic, snow, false);
  }

  // ───────── 蒸汽、火星（Points + 着色器，全部在 GPU 上算） ─────────
  const _v2 = new THREE.Vector2();
  function particles(n, emit, { tex, colA, colB, opacity, additive, size, rise, speed, drift }) {
    const pos = new Float32Array(n * 3), sd = new Float32Array(n * 4), ex = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      const e = emit(i);
      pos.set(e.p, i * 3);
      sd.set([rnd(), rnd() * TAU, e.r * Math.sqrt(rnd()), speed * rr(0.75, 1.25)], i * 4);
      ex.set([rise * rr(0.7, 1.2) * (e.k ?? 1), size * rr(0.7, 1.3) * (e.k ?? 1)], i * 2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aSeed', new THREE.BufferAttribute(sd, 4));
    g.setAttribute('aExtra', new THREE.BufferAttribute(ex, 2));
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 }, uScale: { value: 300 }, uMap: { value: tex },
        uColA: { value: new THREE.Color(colA) }, uColB: { value: new THREE.Color(colB) }, uOpacity: { value: opacity },
        uDrift: { value: new THREE.Vector3(...drift) }, uEmber: { value: additive ? 1 : 0 },
      },
      vertexShader: /* glsl */`
        uniform float uTime, uScale, uEmber; uniform vec3 uDrift;
        attribute vec4 aSeed; attribute vec2 aExtra;
        varying float vAlpha; varying float vLife; varying float vRot;
        void main() {
          float life = fract(uTime * aSeed.w + aSeed.x);
          vec3 p = position;
          float r = aSeed.z * (0.6 + 0.8 * life);
          p.x += cos(aSeed.y) * r; p.z += sin(aSeed.y) * r;
          p.y += aExtra.x * (1.0 - pow(1.0 - life, 1.6));
          float ph = aSeed.x * 37.0;
          p.x += sin(uTime * 0.8 + ph + life * 4.0) * 0.13 * life + uDrift.x * life * life;
          p.z += cos(uTime * 0.6 + ph * 1.3 + life * 3.0) * 0.13 * life + uDrift.z * life * life;
          if (uEmber > 0.5) { p.x += sin(uTime * 7.0 + ph) * 0.04 * life; p.z += cos(uTime * 6.0 + ph) * 0.04 * life; }
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          float sz = uEmber > 0.5 ? aExtra.y * (1.0 - 0.6 * life) : aExtra.y * (0.35 + 1.5 * life);
          gl_PointSize = max(1.0, sz * uScale * projectionMatrix[1][1] / -mv.z);
          vAlpha = uEmber > 0.5
            ? smoothstep(0.0, 0.05, life) * (1.0 - smoothstep(0.55, 1.0, life)) * (0.6 + 0.4 * sin(uTime * 23.0 + ph))
            : smoothstep(0.0, 0.1, life) * (1.0 - smoothstep(0.4, 1.0, life)) * (1.0 + 0.7 * (1.0 - smoothstep(0.12, 0.4, life)));
          vLife = life; vRot = aSeed.y * 2.0 + uTime * 0.25 * (aSeed.x - 0.5);
        }`,
      fragmentShader: /* glsl */`
        uniform sampler2D uMap; uniform vec3 uColA, uColB; uniform float uOpacity, uEmber;
        varying float vAlpha; varying float vLife; varying float vRot;
        void main() {
          vec2 c = gl_PointCoord - 0.5;
          float a;
          if (uEmber > 0.5) { a = smoothstep(0.5, 0.1, length(c)); }
          else { float s = sin(vRot), k = cos(vRot); c = mat2(k, -s, s, k) * c; a = texture2D(uMap, c + 0.5).a; }
          a *= vAlpha * uOpacity;
          if (a < 0.004) discard;
          gl_FragColor = vec4(mix(uColA, uColB, smoothstep(0.0, 0.75, vLife)), a);
        }`,
      transparent: true, depthWrite: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    const pts = new THREE.Points(g, mat);
    pts.frustumCulled = false;
    pts.renderOrder = 2;
    pts.onBeforeRender = (renderer) => {
      const rt = renderer.getRenderTarget();
      const h = rt ? rt.height : renderer.getDrawingBufferSize(_v2).y;
      mat.uniforms.uScale.value = h * 0.5;
    };
    root.add(pts);
    return mat;
  }
  const mouthY = DING.y + 0.56;
  const steamMat = particles(130, (i) => (i < 110
    ? { p: [HC.x, mouthY, HC.z], r: 0.3, k: 1 }
    : { p: [0.22, DY + 0.44, 0.2], r: 0.14, k: 0.5 }), {
    tex: steamTex, colA: new THREE.Color('#f2d6bc').multiplyScalar(0.92), colB: new THREE.Color('#eef2f6'),
    opacity: 0.36, additive: false, size: 0.55, rise: 1.9, speed: 0.16, drift: [0.35, 0, 0.25],
  });
  const emberMat = particles(26, () => ({ p: [HC.x, HY + 0.08, HC.z], r: 0.36, k: 1 }), {
    tex: steamTex, colA: new THREE.Color(3.2, 1.3, 0.35), colB: new THREE.Color(2.0, 0.5, 0.12),
    opacity: 1, additive: true, size: 0.028, rise: 1.6, speed: 0.45, drift: [0.2, 0, 0.1],
  });

  // ───────── 灯光（最多两盏，不投影） ─────────
  const fireLight = new THREE.PointLight('#ff6a2a', 5, 6.5, 1.6);
  fireLight.position.set(HC.x + 0.7, HY + 0.32, HC.z + 0.15);
  fireLight.castShadow = false;
  root.add(fireLight);
  const lampLight = new THREE.PointLight('#ff5a32', 3.2, 4.5, 1.6);
  lampLight.position.set(1.05, 1.95, -0.6);
  lampLight.castShadow = false;
  root.add(lampLight);

  B.flush(root, true);
  SB.flush(snow, false);

  // 整体沿 Z 居中（X 不动：开口一侧要贴着 +X）
  {
    const box = new THREE.Box3();
    root.updateMatrixWorld(true);
    root.traverse((o) => { if (o.isMesh) { o.geometry.computeBoundingBox?.(); box.expandByObject(o); } });
    root.position.z = -(box.min.z + box.max.z) / 2;
  }

  // ───────── 动画 ─────────
  let clock = 0;
  const col = new THREE.Color();
  const cBase = curtain.base, cPos = curtain.mesh.geometry.attributes.position;
  const api = {
    group,
    tick(t, dt) {
      const d = Number.isFinite(dt) ? Math.min(0.1, Math.max(0, dt)) : 0.016;
      clock += d;
      const T = Number.isFinite(t) && t > 0 ? t : clock;
      steamMat.uniforms.uTime.value = T;
      emberMat.uniforms.uTime.value = T;
      // 火苗跳动
      flames.forEach((f, i) => {
        const k = 0.7 + 0.45 * noise1(T * 5.5 + f.ph) + 0.15 * Math.sin(T * 17 + i);
        _e.set(Math.sin(T * 3.1 + f.ph) * 0.15, 0, Math.cos(T * 2.7 + f.ph) * 0.15, 'XYZ');
        _q.setFromEuler(_e);
        _m.compose(_p.set(f.x, HY + 0.04, f.z), _q, _s.set(f.s * (0.9 + 0.2 * k), f.s * k, f.s * (0.9 + 0.2 * k)));
        flameMesh.setMatrixAt(i, _m);
      });
      flameMesh.instanceMatrix.needsUpdate = true;
      // 炭火明灭
      for (let i = 0; i < coalBase.length; i++) {
        const b = coalBase[i];
        col.setScalar(b * (0.65 + 0.55 * noise1(T * 1.3 + i * 3.7)));
        coalMesh.setColorAt(i, col);
      }
      coalMesh.instanceColor.needsUpdate = true;
      fireLight.intensity = 5 * (0.82 + 0.18 * noise1(T * 7) + 0.08 * Math.sin(T * 23));
      lampLight.intensity = 3.2 * (0.95 + 0.05 * Math.sin(T * 2.1));
      // 灯笼轻摆
      for (const L of lanterns) {
        L.pivot.rotation.z = Math.sin(T * 1.15 + L.ph) * 0.06;
        L.pivot.rotation.x = Math.sin(T * 0.8 + L.ph * 1.3) * 0.045;
      }
      // 布帘：越往下摆得越多
      const NJ1 = curtain.NJ + 1;
      for (let i = 0; i <= curtain.NI; i++) {
        const v = i / curtain.NI;
        for (let j = 0; j <= curtain.NJ; j++) {
          const o = (i * NJ1 + j) * 3;
          const fold = Math.sin(j * 1.35) * 0.035 * (0.4 + v);
          const sway = (Math.sin(T * 0.9 + j * 0.3) * 0.025 + Math.sin(T * 1.7 + j * 0.7) * 0.01) * v * v;
          cPos.array[o] = cBase[o] + fold + sway;
        }
      }
      cPos.needsUpdate = true;
      curtain.mesh.geometry.computeVertexNormals();
    },
    dispose() {
      for (const t of textures) t.dispose();
    },
  };
  api.tick(0.5, 0);
  return api;
}
