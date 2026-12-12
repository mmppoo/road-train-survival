// 冰渊雪妖坊：极北冰渊的雪妖背着一座冰窖出来摆摊（纯代码建模）
// 结构：石台基 → 铁箍风化木柱 → 额枋、雀替、斗拱 → 庑殿式飞檐屋顶（曲面瓦垄、冰川檐口与冰脊、翘角冰尖）
// 檐下：冰溜子、磨砂冰灯笼、腊肠腊肉；柜台：冰砖封面（冻鱼封在冰里）、陶罐、兽皮卷、玄冰灵核
// 后墙：半透明冰砖砌成的冰窖墙，背后两条背带；屋角悬浮冰晶；积雪全部放在 seasonSnow 里
// 坐标：地面 y=0，开口朝 +X；进深沿 X 约 2.7 米，宽沿 Z 约 4.3 米，高约 4 米

export function build(THREE, kit) {
  const V3 = THREE.Vector3;
  const group = new THREE.Group();
  group.name = 'stall_shop_yeti';
  const snowG = new THREE.Group();
  snowG.name = 'seasonSnow';
  group.add(snowG);

  const texes = [];      // 画布贴图，dispose 时自己释放
  const templates = [];  // 模板几何（只用来复制），最后释放
  const anim = { lanterns: [], crystals: [], lights: [] };

  // ───────────── 小工具 ─────────────
  let seed = 913;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const rr = (a, b) => a + (b - a) * rnd();
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const hash2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const noise2 = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  const fbm2 = (x, y) => { let s = 0, a = 0.5; for (let k = 0; k < 4; k++) { s += a * noise2(x, y); x *= 2.03; y *= 2.03; a *= 0.5; } return s; };
  const tpl = (g) => { templates.push(g); return g; };

  // 画布贴图
  function canvasTex(w, h, draw, srgb = true) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    draw(g, w, h);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    texes.push(t);
    return t;
  }
  function pixels(g, w, h, fn) {
    const im = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const c = fn(x, y), i = (y * w + x) * 4;
      im.data[i] = c[0]; im.data[i + 1] = c[1]; im.data[i + 2] = c[2]; im.data[i + 3] = c[3] === undefined ? 255 : c[3];
    }
    g.putImageData(im, 0, 0);
  }

  // 按材质收集零件，最后合并成一个网格（减少网格数）
  const P = {};
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new V3(), _s = new V3();
  function put(key, geo, px = 0, py = 0, pz = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
    _e.set(rx, ry, rz); _q.setFromEuler(_e); _p.set(px, py, pz); _s.set(sx, sy, sz);
    _m.compose(_p, _q, _s);
    const g = geo.clone();
    g.applyMatrix4(_m);
    (P[key] || (P[key] = [])).push(g);
    return g;
  }
  function putRaw(key, geo) { (P[key] || (P[key] = [])).push(geo); return geo; }
  function merge(geos) {
    let nv = 0, ni = 0;
    for (const g of geos) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = new Uint32Array(ni);
    let ov = 0, oi = 0;
    for (const g of geos) {
      if (!g.attributes.normal) g.computeVertexNormals();
      const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, c = p.count;
      for (let i = 0; i < c; i++) {
        const o = (ov + i) * 3;
        pos[o] = p.getX(i); pos[o + 1] = p.getY(i); pos[o + 2] = p.getZ(i);
        nor[o] = n.getX(i); nor[o + 1] = n.getY(i); nor[o + 2] = n.getZ(i);
        uv[(ov + i) * 2] = u ? u.getX(i) : 0; uv[(ov + i) * 2 + 1] = u ? u.getY(i) : 0;
      }
      if (g.index) { for (let i = 0; i < g.index.count; i++) idx[oi + i] = g.index.getX(i) + ov; oi += g.index.count; }
      else { for (let i = 0; i < c; i++) idx[oi + i] = ov + i; oi += c; }
      ov += c;
      g.dispose();
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    out.setIndex(new THREE.BufferAttribute(idx, 1));
    out.computeBoundingSphere();
    return out;
  }

  // 沿路径扫掠一个二维截面（冰檐、冰脊、角尖、兽角、背带都用它）
  function sweep(pts, profIn, { scale = null, jit = 0, caps = true } = {}) {
    let area = 0;
    for (let k = 0; k < profIn.length; k++) { const a = profIn[k], b = profIn[(k + 1) % profIn.length]; area += a[0] * b[1] - b[0] * a[1]; }
    const prof = area < 0 ? profIn.slice().reverse() : profIn;   // 统一成逆时针，法线朝外
    const n = pts.length, m = prof.length, pos = [], uv = [], idx = [];
    const T = new V3(), S = new V3(), U = new V3(), up = new V3(0, 1, 0), alt = new V3(1, 0, 0);
    for (let i = 0; i < n; i++) {
      T.subVectors(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)]).normalize();
      S.crossVectors(T, Math.abs(T.y) > 0.92 ? alt : up).normalize();
      U.crossVectors(S, T).normalize();
      const sc = scale ? scale(i / (n - 1)) : 1;
      for (let k = 0; k < m; k++) {
        const j = 1 + jit * (rnd() * 2 - 1);
        const px = prof[k][0] * sc * j, py = prof[k][1] * sc * j;
        pos.push(pts[i].x + S.x * px + U.x * py, pts[i].y + S.y * px + U.y * py, pts[i].z + S.z * px + U.z * py);
        uv.push(k / m, i / (n - 1));
      }
    }
    for (let i = 0; i < n - 1; i++) for (let k = 0; k < m; k++) {
      const a = i * m + k, b = i * m + (k + 1) % m, c = a + m, d = b + m;
      idx.push(a, c, b, b, c, d);
    }
    if (caps) {
      const c0 = pos.length / 3; pos.push(pts[0].x, pts[0].y, pts[0].z); uv.push(0.5, 0);
      const c1 = c0 + 1; pos.push(pts[n - 1].x, pts[n - 1].y, pts[n - 1].z); uv.push(0.5, 1);
      for (let k = 0; k < m; k++) {
        idx.push(c0, k, (k + 1) % m);
        idx.push(c1, (n - 1) * m + (k + 1) % m, (n - 1) * m + k);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }
  const bez = (p0, p1, p2, p3, n) => {
    const out = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, a = (1 - t) ** 3, b = 3 * (1 - t) ** 2 * t, c = 3 * (1 - t) * t * t, d = t ** 3;
      out.push(new V3(a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1], a * p0[2] + b * p1[2] + c * p2[2] + d * p3[2]));
    }
    return out;
  };
  const lathe = (pts, seg) => tpl(new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), seg));

  // ───────────── 贴图 ─────────────
  // 风化深色木纹（纹理竖向）
  const woodTex = canvasTex(256, 256, (g, W, H) => pixels(g, W, H, (x, y) => {
    const n = fbm2(x * 0.035, y * 0.006);
    const ring = 0.5 + 0.5 * Math.sin(x * 0.23 + n * 10);
    const fine = noise2(x * 0.9, y * 0.04);
    const crack = smooth(0.9, 0.99, noise2(x * 0.3, y * 0.01 + 3));
    const k = clamp(0.5 + 0.28 * ring + 0.18 * fine - 0.5 * crack, 0.1, 1.2);
    return [124 * k, 104 * k, 86 * k];
  }));
  // 通用噪声：R 起伏（凹凸）、G 冰裂纹（粗糙度）、B 另一层噪声
  const noiseTex = canvasTex(256, 256, (g, W, H) => {
    const seeds = []; for (let i = 0; i < 26; i++) seeds.push([rnd() * W, rnd() * H]);
    pixels(g, W, H, (x, y) => {
      let d1 = 1e9, d2 = 1e9;
      for (const s of seeds) { const d = Math.hypot(x - s[0], y - s[1]); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
      const crack = 1 - smooth(0, 3.5, d2 - d1);
      return [255 * fbm2(x * 0.03, y * 0.03), 255 * clamp(0.3 + 0.2 * noise2(x * 0.05, y * 0.05) + 0.6 * crack, 0, 1), 255 * fbm2(x * 0.08 + 9, y * 0.08)];
    });
  }, false);
  // 灯笼：竖向灯骨、上下箍、磨砂
  const lanternTex = canvasTex(128, 128, (g, W, H) => pixels(g, W, H, (x, y) => {
    const u = x / W, v = y / H;
    const rib = Math.pow(Math.abs(Math.cos(u * Math.PI * 8)), 40);
    let k = (1 - 0.6 * rib) * (0.72 + 0.28 * Math.sin(v * Math.PI)) * (0.9 + 0.1 * noise2(x * 0.3, y * 0.3));
    if (v < 0.07 || v > 0.93) k *= 0.3;
    return [235 * k, 250 * k, 255 * k];
  }));
  // 冰裂纹窗格（透明底）
  const latticeTex = canvasTex(256, 160, (g, W, H) => {
    const seeds = []; for (let i = 0; i < 20; i++) seeds.push([rr(8, W - 8), rr(8, H - 8)]);
    pixels(g, W, H, (x, y) => {
      let d1 = 1e9, d2 = 1e9;
      for (const s of seeds) { const d = Math.hypot(x - s[0], y - s[1]); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
      const edge = d2 - d1 < 4.2 || x < 9 || x > W - 10 || y < 9 || y > H - 10;
      const k = 0.6 + 0.4 * noise2(x * 0.5, y * 0.08);
      return edge ? [96 * k, 80 * k, 66 * k, 255] : [0, 0, 0, 0];
    });
  });
  // 腊肉切面：肉皮、肥瘦相间
  const meatTex = canvasTex(64, 64, (g, W, H) => pixels(g, W, H, (x, y) => {
    const n = 0.85 + 0.15 * noise2(x * 0.5, y * 0.5);
    const edge = 6 + 2 * noise2(x * 0.2, 1);
    if (y < edge) return [70 * n, 34 * n, 14 * n];                      // 烟熏肉皮
    const yy = y + 5 * (noise2(x * 0.08, 3) - 0.5);
    const fat = (yy > 14 && yy < 21) || (yy > 38 && yy < 43);           // 两道肥膘
    return fat ? [214 * n, 186 * n, 150 * n] : [112 * n, 44 * n, 30 * n];
  }));
  // 兽毛
  const furTex = canvasTex(128, 128, (g, W, H) => pixels(g, W, H, (x, y) => {
    const n = noise2(x * 0.12, y * 0.9) * 0.6 + noise2(x * 0.5, y * 2.1) * 0.4;
    const k = 0.55 + 0.55 * n;
    return [236 * k, 230 * k, 218 * k];
  }));
  // 兽皮卷端面：卷起来的螺旋
  const spiralTex = canvasTex(64, 64, (g, W, H) => pixels(g, W, H, (x, y) => {
    const dx = x - 32, dy = y - 32, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
    const s = 0.5 + 0.5 * Math.sin(r * 1.1 - a);
    const fur = s > 0.75;
    return fur ? [190, 176, 156] : [120, 86, 58];
  }));
  // 寒气：柔和圆斑
  const mistTex = canvasTex(64, 64, (g, W) => {
    const gr = g.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, W / 2);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, W, W);
  });

  // ───────────── 材质 ─────────────
  const wm = (m, o) => { if (kit && typeof kit.weatherMaterial === 'function') { try { kit.weatherMaterial(m, o); } catch (e) { /* 做旧失败就用原材质 */ } } return m; };
  const M = {
    wood: wm(new THREE.MeshStandardMaterial({ color: '#cfc4ba', map: woodTex, bumpMap: woodTex, bumpScale: 2, roughness: 0.9 }), { grime: 0.45, rust: 0, scale: 5 }),
    woodB: new THREE.MeshStandardMaterial({ color: '#8e8178', map: woodTex, bumpMap: woodTex, bumpScale: 1.5, roughness: 0.92 }),
    iron: wm(new THREE.MeshStandardMaterial({ color: '#4a4e55', metalness: 0.85, roughness: 0.48 }), { grime: 0.35, rust: 0.55, scale: 9 }),
    stone: new THREE.MeshStandardMaterial({ color: '#7b8590', map: noiseTex, bumpMap: noiseTex, bumpScale: 3, roughness: 0.95 }),
    tile: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.58, metalness: 0.08, bumpMap: noiseTex, bumpScale: 1 }),
    under: new THREE.MeshStandardMaterial({ vertexColors: true, map: woodTex, roughness: 0.92 }),
    ice: new THREE.MeshPhysicalMaterial({ color: '#a8ecff', roughness: 0.3, roughnessMap: noiseTex, metalness: 0, transparent: true, opacity: 0.88, emissive: '#1a7aa3', emissiveIntensity: 0.55, clearcoat: 1, clearcoatRoughness: 0.06, flatShading: true, bumpMap: noiseTex, bumpScale: 0.6, ior: 1.31 }),
    iceClear: new THREE.MeshPhysicalMaterial({ color: '#9fe2ff', roughness: 0.25, roughnessMap: noiseTex, metalness: 0, transparent: true, opacity: 0.6, emissive: '#125f80', emissiveIntensity: 0.55, clearcoat: 1, clearcoatRoughness: 0.05, flatShading: true, ior: 1.31, depthWrite: false }),
    iceBrick: new THREE.MeshPhysicalMaterial({ color: '#5fb8dc', roughness: 0.3, roughnessMap: noiseTex, transparent: true, opacity: 0.9, emissive: '#145f82', emissiveIntensity: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.1, bumpMap: noiseTex, bumpScale: 0.8 }),
    frost: new THREE.MeshStandardMaterial({ color: '#9fb8cc', roughness: 1, bumpMap: noiseTex, bumpScale: 2 }),
    glow: new THREE.MeshStandardMaterial({ color: '#d6f8ff', emissive: '#6fe3ff', emissiveIntensity: 2.4, roughness: 0.2, flatShading: true }),
    lantern: new THREE.MeshStandardMaterial({ color: '#e8fbff', map: lanternTex, emissive: '#9becff', emissiveMap: lanternTex, emissiveIntensity: 2.1, roughness: 0.6 }),
    cloth: new THREE.MeshStandardMaterial({ color: '#2a4f66', roughness: 0.9 }),
    snow: new THREE.MeshStandardMaterial({ color: '#e4ecf4', roughness: 0.9, bumpMap: noiseTex, bumpScale: 1.2, emissive: '#2c3d52', emissiveIntensity: 0.3 }),   // 雪会散射天光，背光面也不该死黑
    glazeTeal: new THREE.MeshPhysicalMaterial({ color: '#2f5f69', roughness: 0.32, clearcoat: 0.9, clearcoatRoughness: 0.15 }),
    glazeBrown: new THREE.MeshPhysicalMaterial({ color: '#5c3b27', roughness: 0.45, clearcoat: 0.6, clearcoatRoughness: 0.25 }),
    meat: new THREE.MeshPhysicalMaterial({ color: '#ffffff', map: meatTex, roughness: 0.5, clearcoat: 0.35 }),
    sausage: new THREE.MeshPhysicalMaterial({ color: '#7a2f1e', roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.3 }),
    cord: new THREE.MeshStandardMaterial({ color: '#6b5843', roughness: 1 }),
    fur: new THREE.MeshStandardMaterial({ color: '#ffffff', map: furTex, roughness: 1, side: THREE.DoubleSide }),
    rollEnd: new THREE.MeshStandardMaterial({ color: '#ffffff', map: spiralTex, roughness: 0.95 }),
    leather: wm(new THREE.MeshStandardMaterial({ color: '#5a4030', roughness: 0.75 }), { grime: 0.4, rust: 0, scale: 7 }),
    fish: new THREE.MeshStandardMaterial({ color: '#8fa7b4', metalness: 0.5, roughness: 0.3 }),
    lattice: new THREE.MeshStandardMaterial({ map: latticeTex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9 }),
  };

  // ───────────── 屋顶：庑殿式曲面 + 四角起翘 ─────────────
  const RX = 1.22, RZ = 2.08, RR = RZ - RX, RY = 3.3, DROP = 1.0, LIFT = 0.34, TH = 0.11, PITCH = 0.2;
  const gS = (s) => 0.62 * (1 - (1 - s) * (1 - s)) + 0.38 * s;   // 上陡下缓的凹曲面
  const sOf = (x, z) => clamp(Math.max(Math.abs(x) / RX, (Math.abs(z) - RR) / RX), 0, 1);
  const liftOf = (x, z) => LIFT * Math.pow(Math.min(1, Math.abs(x) / RX), 2.2) * Math.pow(Math.min(1, Math.abs(z) / RZ), 2.4);
  const roofY = (x, z) => RY - DROP * gS(sOf(x, z)) + liftOf(x, z);
  const underY = (x, z) => roofY(x, z) - TH;
  // 瓦垄截面：半圆筒瓦 + 中间微凹的板瓦
  const tileH = (c) => {
    const f = c / PITCH - Math.floor(c / PITCH) - 0.5, w = 0.21;
    if (Math.abs(f) < w) { const q = f / w; return 0.042 * Math.sqrt(1 - q * q); }
    return -0.012 * Math.sin(Math.PI * 0.5 * (Math.abs(f) - w) / (0.5 - w));
  };
  // 四个坡面：0 前(+X) 1 后(-X) 2 右(+Z) 3 左(-Z)；返回 [x, z, 瓦垄坐标]
  function facePt(f, s, u) {
    if (f < 2) { const sg = f === 0 ? 1 : -1; const z = u * (RR + s * RX); return [sg * s * RX, z, z]; }
    const sg = f === 2 ? 1 : -1; const x = u * s * RX; return [x, sg * (RR + s * RX), x];
  }
  function roofSurface({ NS, NU, sMax, yFn, colFn, under = false }) {
    const pos = [], col = [], uv = [], idx = [];
    for (let f = 0; f < 4; f++) {
      const nu = f < 2 ? NU : Math.round(NU * 0.6);
      const base = pos.length / 3;
      for (let i = 0; i <= NS; i++) for (let j = 0; j <= nu; j++) {
        const u = -1 + 2 * j / nu, sm = sMax ? sMax(f, u) : 1, s = sm * i / NS;
        const [x, z, c] = facePt(f, s, u);
        pos.push(x, yFn(x, z, c, s, i / NS), z);
        uv.push(c, s * RX);
        const k = colFn(x, z, c, s);
        col.push(k[0], k[1], k[2]);
      }
      const flip = (f === 1 || f === 2) !== under;
      for (let i = 0; i < NS; i++) for (let j = 0; j < nu; j++) {
        const a = base + i * (nu + 1) + j, b = a + 1, c = a + nu + 1, d = c + 1;
        if (!flip) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }
  // 瓦面：深青灰，筒瓦亮、沟里暗，一行行瓦色略有出入，檐口一圈泛冰霜
  const roofTop = roofSurface({
    NS: 26, NU: 140,
    yFn: (x, z, c, s) => roofY(x, z) + tileH(c) * smooth(0, 0.06, s),
    colFn: (x, z, c, s) => {
      const h = tileH(c), cover = h > 0.004;
      const row = Math.floor(s * RX / 0.24), tileId = Math.floor(c / PITCH);
      let k = (cover ? 0.55 + 0.45 * (h / 0.042) : 0.42) * (0.82 + 0.36 * hash2(tileId, row)) * (0.85 + 0.3 * fbm2(x * 1.4 + 5, z * 1.4));
      const fr = smooth(0.78, 1, s) * 0.75;
      return [(0.085 * k) * (1 - fr) + 0.32 * fr, (0.1 * k) * (1 - fr) + 0.5 * fr, (0.135 * k) * (1 - fr) + 0.62 * fr];
    },
  });
  const roofMesh = new THREE.Mesh(roofTop, M.tile);
  roofMesh.name = 'roof';
  group.add(roofMesh);
  // 屋檐底面：椽子一根根
  const roofUnder = roofSurface({
    NS: 6, NU: 100, under: true,
    yFn: (x, z) => underY(x, z),
    colFn: (x, z, c) => { const f = c / 0.16 - Math.floor(c / 0.16); const k = f < 0.55 ? 0.62 : 0.22; return [k, k * 0.92, k * 0.86]; },
  });
  group.add(new THREE.Mesh(roofUnder, M.under));

  // 冰川檐口：四条有棱有角的冰带
  const eaveProf = [[0, 0.075], [0.07, 0.035], [0.085, -0.035], [0.03, -0.095], [-0.045, -0.07], [-0.065, 0.02]];
  for (let f = 0; f < 4; f++) {
    const pts = [];
    for (let j = 0; j <= 44; j++) {
      const u = -1.025 + 2.05 * j / 44, [x, z] = facePt(f, 1, u);
      const ux = f < 2 ? 0.012 * Math.sign(x) : 0, uz = f >= 2 ? 0.012 * Math.sign(z) : 0;
      pts.push(new V3(x + ux, roofY(x, z) - TH * 0.4, z + uz));
    }
    putRaw('ice', sweep(pts, eaveProf, { jit: 0.22, scale: (t) => 1 + 0.25 * Math.pow(Math.abs(t - 0.5) * 2, 3) }));
  }
  // 冰檐上沿一排斜挑的冰棱尖，让檐口像凿出来的冰川
  {
    const sp = tpl(new THREE.ConeGeometry(1, 1, 4, 1)); sp.translate(0, 0.5, 0);
    const o = new THREE.Object3D(), list = [];
    for (let f = 0; f < 4; f++) {
      const len = f < 2 ? 2 * RZ : 2 * RX, n = Math.round(len / 0.11);
      for (let j = 0; j <= n; j++) {
        if (rnd() < 0.3) continue;
        const u = -0.99 + 1.98 * j / n + rr(-0.01, 0.01), [x, z] = facePt(f, 1, u);
        const nx = f < 2 ? Math.sign(x) : 0, nz = f >= 2 ? Math.sign(z) : 0;
        const L = rr(0.05, 0.12) * (1 + 0.3 * Math.pow(Math.abs(u), 5));
        o.position.set(x, roofY(x, z) - TH * 0.4 + 0.03, z);
        // 向外上方斜挑
        const tilt = rr(0.3, 0.7);
        o.rotation.set(nz * tilt, rr(0, 1.5), -nx * tilt);
        o.scale.set(rr(0.022, 0.035), L, rr(0.022, 0.035));
        o.updateMatrix(); list.push(o.matrix.clone());
      }
    }
    const im = new THREE.InstancedMesh(sp.clone(), M.ice, list.length);
    list.forEach((m, i) => im.setMatrixAt(i, m));
    im.computeBoundingBox(); im.computeBoundingSphere();
    im.name = 'eaveSpikes';
    group.add(im);
  }
  // 垂脊：从正脊两端斜下到四角，出角后向上挑成冰尖
  const hipProf = [[0, 0.08], [0.055, 0.035], [0.06, -0.03], [0, -0.055], [-0.06, -0.03], [-0.055, 0.035]];
  for (const sx of [1, -1]) for (const sz of [1, -1]) {
    const pts = [];
    for (let i = 0; i <= 18; i++) { const s = i / 18, x = sx * s * RX, z = sz * (RR + s * RX); pts.push(new V3(x, roofY(x, z) + 0.075, z)); }
    const c = pts[pts.length - 1];
    for (let k = 1; k <= 9; k++) { const t = k / 9; pts.push(new V3(c.x + sx * 0.068 * t, c.y + 0.32 * t * t + 0.03 * t, c.z + sz * 0.068 * t)); }
    const nHip = 19;
    putRaw('ice', sweep(pts, hipProf, { jit: 0.15, scale: (t) => { const i = t * (pts.length - 1); return i < nHip ? 1 + 0.15 * (i / nHip) : 1.15 - 1.0 * ((i - nHip) / (pts.length - 1 - nHip)); } }));
  }
  // 正脊 + 两端上卷的冰吻
  const ridgeProf = [[0, 0.13], [0.07, 0.075], [0.085, -0.04], [0.045, -0.1], [-0.045, -0.1], [-0.085, -0.04], [-0.07, 0.075]];
  {
    const pts = []; for (let i = 0; i <= 16; i++) pts.push(new V3(0, RY + 0.085, -RR - 0.04 + (2 * RR + 0.08) * i / 16));
    putRaw('ice', sweep(pts, ridgeProf, { jit: 0.12 }));
    for (const sz of [1, -1]) {
      const curl = bez([0, RY + 0.08, sz * (RR - 0.05)], [0, RY + 0.12, sz * (RR + 0.3)], [0, RY + 0.55, sz * (RR + 0.22)], [0, RY + 0.48, sz * (RR - 0.02)], 14);
      putRaw('ice', sweep(curl, ridgeProf, { jit: 0.12, scale: (t) => 1.05 - 0.9 * t * t }));
      // 冰吻背上一排小冰刺
      for (let k = 0; k < 3; k++) {
        const p = curl[4 + k * 3];
        put('ice', tpl(new THREE.ConeGeometry(0.03, 0.14, 4)), p.x, p.y + 0.05, p.z + sz * 0.04, 0, 0, 0);
      }
    }
  }
  // 正脊中央：抽象冰雕兽首（面朝开口）
  {
    const by = RY + 0.16;
    put('ice', tpl(new THREE.CylinderGeometry(0.11, 0.16, 0.16, 6)), 0, by, 0);
    put('ice', tpl(new THREE.IcosahedronGeometry(0.15, 0)), 0.03, by + 0.2, 0, 0.3, 0.2, 0, 1.3, 0.95, 1.0);
    put('ice', tpl(new THREE.ConeGeometry(0.095, 0.3, 5)), 0.24, by + 0.17, 0, 0, 0, -Math.PI / 2 + 0.15);    // 吻部
    put('ice', tpl(new THREE.ConeGeometry(0.06, 0.22, 4)), 0.2, by + 0.07, 0, 0, 0, -Math.PI / 2 - 0.35);     // 下颌
    for (const sz of [1, -1]) {
      put('ice', tpl(new THREE.ConeGeometry(0.035, 0.12, 4)), 0.14, by + 0.3, sz * 0.07, 0, 0, -0.9);         // 眉棱
      const horn = bez([-0.02, by + 0.28, sz * 0.07], [-0.12, by + 0.42, sz * 0.16], [-0.28, by + 0.48, sz * 0.2], [-0.33, by + 0.66, sz * 0.15], 10);
      putRaw('ice', sweep(horn, [[0, 0.04], [0.035, 0], [0, -0.04], [-0.035, 0]], { jit: 0.1, scale: (t) => 1.1 - t }));
      put('glow', tpl(new THREE.OctahedronGeometry(0.026)), 0.15, by + 0.24, sz * 0.075, 0, 0, 0, 1, 0.7, 1.3);
    }
    // 脑后冰鬃
    for (let k = 0; k < 5; k++) {
      const a = -0.9 + k * 0.45;
      put('ice', tpl(new THREE.ConeGeometry(0.045, 0.3, 4)), -0.12, by + 0.22, Math.sin(a) * 0.08, Math.sin(a) * 0.7, 0, 0.9 + 0.15 * Math.cos(a));
    }
  }
  // 冰溜子（实例化）
  {
    const geo = tpl(new THREE.ConeGeometry(1, 1, 6, 1));
    geo.rotateX(Math.PI); geo.translate(0, -0.5, 0);
    const mats = [];
    const o = new THREE.Object3D();
    for (let f = 0; f < 4; f++) {
      const len = f < 2 ? 2 * RZ : 2 * RX, n = Math.round(len / 0.065);
      for (let j = 0; j <= n; j++) {
        if (rnd() < 0.22) continue;
        const u = -0.985 + 1.97 * j / n + rr(-0.006, 0.006), [x, z] = facePt(f, 1, u);
        const corner = Math.pow(Math.abs(u), 6);
        const L = (rnd() < 0.15 ? rr(0.28, 0.5) : rr(0.06, 0.24)) * (1 + 0.6 * corner);
        const r = 0.018 + 0.022 * L + rr(0, 0.008);
        const ix = f < 2 ? x - Math.sign(x) * 0.01 : x, iz = f >= 2 ? z - Math.sign(z) * 0.01 : z;
        o.position.set(ix, roofY(x, z) - TH * 0.4 - 0.06, iz);
        o.rotation.set(rr(-0.06, 0.06), rr(0, 6), rr(-0.06, 0.06));
        o.scale.set(r, L, r);
        o.updateMatrix(); mats.push(o.matrix.clone());
      }
    }
    const im = new THREE.InstancedMesh(geo.clone(), M.iceClear, mats.length);
    mats.forEach((m, i) => im.setMatrixAt(i, m));
    im.computeBoundingBox(); im.computeBoundingSphere();
    im.name = 'icicles';
    group.add(im);
  }

  // ───────────── 台基、地板 ─────────────
  put('stone', tpl(new THREE.BoxGeometry(2.0, 0.16, 3.8)), 0, 0.08, 0);
  {
    // 阶条石：一圈略不齐的条石
    const slab = tpl(new THREE.BoxGeometry(1, 1, 1));
    const edge = (x0, z0, x1, z1) => {
      const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 0.5)), along = Math.abs(x1 - x0) > Math.abs(z1 - z0);
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, l = L / n - 0.015;
        put('stone', slab, x, 0.17 + rr(-0.006, 0.006), z, 0, rr(-0.015, 0.015), 0, along ? l : 0.26, 0.07 + rr(0, 0.012), along ? 0.26 : l);
      }
    };
    edge(-0.9, 1.81, 0.9, 1.81); edge(-0.9, -1.81, 0.9, -1.81);
    edge(0.9, -1.94, 0.9, 1.94); edge(-0.9, -1.94, -0.9, 1.94);
    // 室内木地板
    const pl = tpl(new THREE.BoxGeometry(1, 1, 1));
    for (let i = 0; i < 10; i++) put('woodB', pl, -0.02, 0.2, -1.55 + i * 0.345, 0, 0, 0, 1.54, 0.03, 0.33);
  }

  // ───────────── 柱、铁箍、柱础 ─────────────
  const POST_X = 0.8, POST_Z = 1.72, POST_TOP = 2.24, BEAM_Y = 2.15;
  {
    const post = tpl(new THREE.CylinderGeometry(0.082, 0.094, POST_TOP - 0.3, 12, 1));
    const band = tpl(new THREE.CylinderGeometry(0.102, 0.102, 0.04, 12, 1));
    const rivet = tpl(new THREE.IcosahedronGeometry(0.012, 0));
    const base = lathe([[0, 0], [0.15, 0], [0.165, 0.025], [0.155, 0.065], [0.12, 0.1], [0.095, 0.105], [0, 0.105]], 12);
    for (const sx of [1, -1]) for (const sz of [1, -1]) {
      const x = sx * POST_X, z = sz * POST_Z;
      put('wood', post, x, 0.3 + (POST_TOP - 0.3) / 2, z, 0, rr(0, 6), 0);
      put('stone', base, x, 0.2, z);
      for (const y of [0.5, 1.38, 1.96]) {
        put('iron', band, x, y, z);
        for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.4; put('iron', rivet, x + Math.cos(a) * 0.104, y, z + Math.sin(a) * 0.104); }
      }
    }
  }
  // 额枋（倒角截面挤出）
  const beamShape = new THREE.Shape();
  [[-0.06, -0.07], [-0.04, -0.09], [0.04, -0.09], [0.06, -0.07], [0.06, 0.07], [0.04, 0.09], [-0.04, 0.09], [-0.06, 0.07]].forEach((p, i) => (i ? beamShape.lineTo(p[0], p[1]) : beamShape.moveTo(p[0], p[1])));
  const beamGeo = (L) => { const g = tpl(new THREE.ExtrudeGeometry(beamShape, { depth: L, bevelEnabled: false })); g.translate(0, 0, -L / 2); return g; };
  {
    const bz = beamGeo(2 * POST_Z + 0.3), bx = beamGeo(2 * POST_X + 0.3);
    for (const sx of [1, -1]) put('wood', bz, sx * POST_X, BEAM_Y, 0);
    for (const sz of [1, -1]) put('wood', bx, 0, BEAM_Y, sz * POST_Z, 0, Math.PI / 2, 0);
    // 前檐下吊杆（挂腊货）
    put('iron', tpl(new THREE.CylinderGeometry(0.012, 0.012, 2 * POST_Z - 0.2, 6)), 0.9, 1.99, 0, Math.PI / 2, 0, 0);
    for (const z of [-1.4, -0.7, 0.7, 1.4]) put('iron', tpl(new THREE.CylinderGeometry(0.008, 0.008, 0.08, 4)), 0.87, 2.03, z, 0, 0, 0.5);
  }
  // 雀替：柱头两侧的卷云托
  {
    const sh = new THREE.Shape();
    sh.moveTo(0, 0); sh.lineTo(0.44, 0);
    sh.quadraticCurveTo(0.4, -0.05, 0.32, -0.055);
    sh.bezierCurveTo(0.22, -0.06, 0.2, -0.13, 0.13, -0.15);
    sh.quadraticCurveTo(0.07, -0.17, 0.06, -0.22);
    sh.quadraticCurveTo(0.04, -0.28, 0, -0.3); sh.lineTo(0, 0);
    const q = tpl(new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 1, curveSegments: 6 }));
    q.translate(0, 0, -0.025);
    const y = BEAM_Y - 0.09;
    for (const sx of [1, -1]) for (const sz of [1, -1]) {
      put('wood', q, sx * POST_X, y, sz * (POST_Z - 0.08), 0, sz > 0 ? Math.PI / 2 : -Math.PI / 2, 0);
      put('wood', q, sx * (POST_X - 0.08), y, sz * POST_Z, 0, sx > 0 ? Math.PI : 0, 0);
    }
  }
  // 斗拱：坐斗 + 十字拱 + 三升，顶到檐底
  {
    const dou = tpl(new THREE.CylinderGeometry(0.075, 0.055, 1, 4)); dou.rotateY(Math.PI / 4);
    const sdou = tpl(new THREE.CylinderGeometry(0.05, 0.037, 1, 4)); sdou.rotateY(Math.PI / 4);
    const arm = new THREE.Shape();
    arm.moveTo(-0.22, 1); arm.lineTo(0.22, 1); arm.lineTo(0.22, 0.5);
    arm.quadraticCurveTo(0.2, 0.04, 0.11, 0); arm.lineTo(-0.11, 0);
    arm.quadraticCurveTo(-0.2, 0.04, -0.22, 0.5); arm.lineTo(-0.22, 1);
    const armG = tpl(new THREE.ExtrudeGeometry(arm, { depth: 0.065, bevelEnabled: false, curveSegments: 4 })); armG.translate(0, 0, -0.0325);
    const cluster = (x, z, alongZ) => {
      const y0 = POST_TOP, h = Math.max(0.12, underY(x, z) - y0 + 0.01);
      const h1 = h * 0.36, h2 = h * 0.34, h3 = h * 0.3;
      put('wood', dou, x, y0 + h1 / 2, z, 0, 0, 0, 1, h1, 1);
      put('wood', armG, x, y0 + h1, z, 0, alongZ ? -Math.PI / 2 : 0, 0, 1, h2, 1);
      put('wood', armG, x, y0 + h1, z, 0, alongZ ? 0 : -Math.PI / 2, 0, 0.75, h2, 1);
      for (const d of [-0.18, 0, 0.18]) put('wood', sdou, x + (alongZ ? 0 : d), y0 + h1 + h2 + h3 / 2, z + (alongZ ? d : 0), 0, 0, 0, 1, h3, 1);
    };
    for (const sx of [1, -1]) for (const z of [-POST_Z, -0.86, 0, 0.86, POST_Z]) cluster(sx * POST_X, z, true);
    for (const sz of [1, -1]) cluster(0, sz * POST_Z, false);
  }

  // ───────────── 冰窖后墙：冰砖 ─────────────
  {
    const sh = new THREE.Shape(), w = 0.33, h = 0.17, r = 0.03;
    sh.moveTo(-w / 2 + r, -h / 2); sh.lineTo(w / 2 - r, -h / 2); sh.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
    sh.lineTo(w / 2, h / 2 - r); sh.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); sh.lineTo(-w / 2 + r, h / 2);
    sh.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); sh.lineTo(-w / 2, -h / 2 + r); sh.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
    const bg = tpl(new THREE.ExtrudeGeometry(sh, { depth: 0.13, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.012, bevelSegments: 1, curveSegments: 2 }));
    bg.translate(0, 0, -0.065); bg.rotateY(Math.PI / 2);   // 砖长沿 Z，厚沿 X
    const list = [], cols = [];
    const o = new THREE.Object3D(), c = new THREE.Color();
    const Z0 = -1.63, Z1 = 1.63;
    for (let row = 0; row < 9; row++) {
      const y = 0.31 + row * 0.2, off = row % 2 ? 0.18 : 0;
      for (let z = Z0 - off; z < Z1; z += 0.36) {
        const za = Math.max(Z0, z), zb = Math.min(Z1, z + 0.355);
        if (zb - za < 0.08) continue;
        o.position.set(-0.84 + rr(-0.012, 0.012), y + rr(-0.006, 0.006), (za + zb) / 2);
        o.rotation.set(rr(-0.03, 0.03), rr(-0.04, 0.04), rr(-0.02, 0.02));
        o.scale.set(1, 1, (zb - za - 0.02) / 0.33);
        o.updateMatrix(); list.push(o.matrix.clone());
        const k = rr(0.78, 1.15); c.setRGB(k * rr(0.9, 1.0), k, k * rr(0.95, 1.08)); cols.push(c.clone());
      }
    }
    const im = new THREE.InstancedMesh(bg.clone(), M.iceBrick, list.length);
    list.forEach((m, i) => { im.setMatrixAt(i, m); im.setColorAt(i, cols[i]); });
    im.computeBoundingBox(); im.computeBoundingSphere();
    im.name = 'iceBricks';
    group.add(im);
    // 砖缝里的霜层（夹在冰砖中间，前后都只从缝里露出来）
    put('frost', tpl(new THREE.BoxGeometry(0.03, 1.84, 3.28)), -0.84, 1.13, 0);
    // 背后的两条背带 + 铁扣（雪妖就是这样把冰窖背来的）
    for (const z of [-0.72, 0.72]) {
      const pts = bez([-0.93, 2.06, z], [-1.12, 1.6, z], [-1.12, 0.8, z], [-0.95, 0.32, z], 16);
      putRaw('leather', sweep(pts, [[-0.06, -0.012], [0.06, -0.012], [0.06, 0.012], [-0.06, 0.012]], { caps: true }));
      put('iron', tpl(new THREE.TorusGeometry(0.06, 0.01, 4, 4)), -1.1, 1.25, z, 0, Math.PI / 2, Math.PI / 4);
    }
  }
  // 室内搁板与货
  {
    const board = tpl(new THREE.BoxGeometry(0.24, 0.035, 3.1));
    const brk = tpl(new THREE.BoxGeometry(0.2, 0.02, 0.03));
    for (const y of [1.22, 1.66]) {
      put('woodB', board, -0.63, y, 0);
      for (const z of [-1.3, 0, 1.3]) { put('iron', brk, -0.67, y - 0.03, z); put('iron', brk, -0.74, y - 0.1, z, 0, 0, Math.PI / 2, 0.6, 1, 1); }
    }
  }

  // ───────────── 两侧：下半木板墙，上半冰裂纹窗 ─────────────
  {
    const plank = tpl(new THREE.BoxGeometry(0.165, 1, 0.035));
    const rail = tpl(new THREE.BoxGeometry(1.6, 0.06, 0.07));
    const stile = tpl(new THREE.BoxGeometry(0.05, 1.04, 0.06));
    for (const sz of [1, -1]) {
      const z = sz * POST_Z;
      for (let i = 0; i < 9; i++) {
        const h = 0.8 + rr(-0.03, 0.01);
        put('woodB', plank, -0.68 + i * 0.17, 0.22 + h / 2, z + rr(-0.004, 0.004), 0, 0, rr(-0.012, 0.012), 1, h, 1);
      }
      put('wood', rail, 0, 1.04, z);
      put('wood', rail, 0, 2.03, z, 0, 0, 0, 1, 0.8, 1);
      for (const x of [-0.72, 0.72]) put('wood', stile, x, 1.55, z);
      const lat = new THREE.Mesh(tpl(new THREE.PlaneGeometry(1.42, 0.95)).clone(), M.lattice);
      lat.position.set(0, 1.55, z); lat.name = 'lattice';
      group.add(lat);
    }
  }

  // ───────────── 柜台：木框 + 冰砖封面（冻鱼封在冰里） ─────────────
  {
    const CT = 1.0;
    put('woodB', tpl(new THREE.BoxGeometry(0.42, 0.1, 3.24)), 0.8, 0.25, 0);
    put('woodB', tpl(new THREE.BoxGeometry(0.05, 0.62, 3.2)), 0.62, 0.61, 0);   // 柜台内侧背板
    // 台面：前沿圆润的厚木板
    const top = new THREE.Shape();
    top.moveTo(0.55, CT - 0.075); top.lineTo(1.0, CT - 0.075);
    top.quadraticCurveTo(1.05, CT - 0.075, 1.05, CT - 0.035);
    top.quadraticCurveTo(1.05, CT, 1.0, CT); top.lineTo(0.55, CT); top.lineTo(0.55, CT - 0.075);
    const tg = tpl(new THREE.ExtrudeGeometry(top, { depth: 3.34, bevelEnabled: false, curveSegments: 5 })); tg.translate(0, 0, -1.67);
    put('wood', tg);
    // 立梃与铁包角
    const st = tpl(new THREE.BoxGeometry(0.1, 0.63, 0.1)), cap = tpl(new THREE.BoxGeometry(0.11, 0.07, 0.11)), rv = tpl(new THREE.IcosahedronGeometry(0.011, 0));
    for (const z of [-1.6, -0.54, 0.54, 1.6]) {
      put('wood', st, 0.93, 0.615, z);
      for (const y of [0.34, 0.86]) { put('iron', cap, 0.93, y, z); put('iron', rv, 0.988, y, z - 0.03); put('iron', rv, 0.988, y, z + 0.03); }
    }
    // 冰砖面板：顶点按位置轻微扰动，像凿出来的
    for (const zc of [-1.07, 0, 1.07]) {
      const g = new THREE.BoxGeometry(0.12, 0.56, 0.98, 2, 5, 8);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        const n = hash2(Math.round(y * 50) + zc * 13, Math.round(z * 50)) - 0.5;
        if (x > 0) p.setX(i, x + n * 0.03);
        p.setY(i, y + n * 0.008); p.setZ(i, z + n * 0.01);
      }
      g.computeVertexNormals();
      put('iceClear', g, 0.9, 0.6, zc);
      g.dispose();
    }
    // 冻在冰里的鱼
    const fs = new THREE.Shape();
    fs.moveTo(-0.16, 0); fs.quadraticCurveTo(-0.08, 0.07, 0.06, 0.04); fs.lineTo(0.12, 0.0);
    fs.lineTo(0.17, 0.05); fs.lineTo(0.155, 0); fs.lineTo(0.17, -0.05); fs.lineTo(0.12, 0);
    fs.lineTo(0.06, -0.04); fs.quadraticCurveTo(-0.08, -0.06, -0.16, 0);
    const fg = tpl(new THREE.ExtrudeGeometry(fs, { depth: 0.025, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2, curveSegments: 5 }));
    fg.translate(0, 0, -0.0125);
    for (const [y, z, a, s] of [[0.72, -1.2, 0.3, 1.1], [0.47, -0.88, -0.2, 0.9], [0.62, -0.12, 2.9, 1.2], [0.45, 0.25, 0.15, 0.8], [0.7, 0.95, -0.35, 1.0], [0.48, 1.3, 3.3, 1.15]]) {
      put('fish', fg, 0.875, y, z, a, Math.PI / 2, 0, s);
    }
  }
  // 柜台上的货：陶罐、兽皮卷、玄冰灵核
  const CT = 1.0;
  {
    const jarA = lathe([[0, 0], [0.075, 0], [0.105, 0.05], [0.118, 0.14], [0.1, 0.22], [0.065, 0.26], [0.058, 0.275], [0.07, 0.3], [0, 0.3]], 16);
    const jarB = lathe([[0, 0], [0.09, 0], [0.145, 0.06], [0.15, 0.11], [0.11, 0.17], [0.075, 0.185], [0.08, 0.205], [0, 0.205]], 16);
    const jarC = lathe([[0, 0], [0.05, 0], [0.07, 0.05], [0.065, 0.12], [0.03, 0.17], [0.025, 0.22], [0.035, 0.235], [0, 0.235]], 12);
    const cover = tpl(new THREE.SphereGeometry(0.085, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2));
    const tie = tpl(new THREE.TorusGeometry(0.066, 0.009, 4, 14)); tie.rotateX(Math.PI / 2);
    const lid = tpl(new THREE.CylinderGeometry(0.085, 0.09, 0.03, 14));
    // 台面
    put('glazeTeal', jarA, 0.8, CT, 0.98, 0, 0.5, 0);
    put('cloth', cover, 0.8, CT + 0.29, 0.98, 0, 0, 0, 1, 0.55, 1);
    put('cord', tie, 0.8, CT + 0.275, 0.98);
    put('glazeBrown', jarB, 0.72, CT, 1.27, 0, 1, 0);
    put('woodB', lid, 0.72, CT + 0.215, 1.27);
    put('glazeTeal', jarC, 0.92, CT, 1.22);
    put('woodB', tpl(new THREE.CylinderGeometry(0.02, 0.022, 0.04, 8)), 0.92, CT + 0.25, 1.22);
    // 搁板
    for (const [z, k, s] of [[-1.25, 'A', 0.8], [-0.95, 'B', 0.85], [-0.2, 'C', 1], [0.15, 'A', 0.75], [0.95, 'B', 0.8], [1.3, 'C', 1.1]]) {
      put(k === 'B' ? 'glazeBrown' : 'glazeTeal', k === 'A' ? jarA : k === 'B' ? jarB : jarC, -0.63, 1.24, z, 0, z * 3, 0, s);
    }
    for (const [z, k, s] of [[-1.2, 'C', 0.9], [-0.55, 'B', 0.7], [0.5, 'A', 0.7], [1.1, 'C', 1]]) {
      put(k === 'B' ? 'glazeBrown' : 'glazeTeal', k === 'A' ? jarA : k === 'B' ? jarB : jarC, -0.63, 1.68, z, 0, z * 2, 0, s);
    }
    // 兽皮卷：两卷并排一卷压上
    const roll = tpl(new THREE.CylinderGeometry(0.075, 0.075, 0.44, 14, 1, true)); roll.rotateX(Math.PI / 2);
    const endc = tpl(new THREE.CircleGeometry(0.075, 14));
    const band = tpl(new THREE.TorusGeometry(0.078, 0.008, 4, 16));
    for (const [x, y, rz] of [[0.72, CT + 0.075, 0.1], [0.88, CT + 0.075, -0.2], [0.8, CT + 0.2, 0.4]]) {
      const zc = -1.18;
      put('fur', roll, x, y, zc, 0, 0, rz);
      put('rollEnd', endc, x, y, zc + 0.22, 0, 0, rz);
      put('rollEnd', endc, x, y, zc - 0.22, 0, Math.PI, rz);
      for (const dz of [-0.12, 0.12]) put('cord', band, x, y, zc + dz);
    }
    // 玄冰灵核：铁爪托着一颗发光冰核
    const st = lathe([[0, 0], [0.11, 0], [0.12, 0.02], [0.09, 0.04], [0.05, 0.05], [0.045, 0.1], [0.07, 0.115], [0, 0.115]], 12);
    put('woodB', st, 0.8, CT, -0.25);
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 2 + 0.3;
      const claw = bez([0.8 + Math.cos(a) * 0.05, CT + 0.11, -0.25 + Math.sin(a) * 0.05], [0.8 + Math.cos(a) * 0.12, CT + 0.15, -0.25 + Math.sin(a) * 0.12], [0.8 + Math.cos(a) * 0.11, CT + 0.27, -0.25 + Math.sin(a) * 0.11], [0.8 + Math.cos(a) * 0.05, CT + 0.32, -0.25 + Math.sin(a) * 0.05], 6);
      putRaw('iron', sweep(claw, [[0, 0.012], [0.012, 0], [0, -0.012], [-0.012, 0]], { scale: (t) => 1 - 0.6 * t }));
    }
  }
  const orb = new THREE.Mesh(tpl(new THREE.IcosahedronGeometry(0.095, 1)).clone(), M.glow);
  orb.position.set(0.8, CT + 0.215, -0.25);
  orb.name = 'xuanbingCore';
  group.add(orb);

  // ───────────── 檐下挂的腊货 ─────────────
  {
    const cap = tpl(new THREE.CapsuleGeometry(0.032, 0.14, 3, 8));
    const links = [], o = new THREE.Object3D();
    const string = tpl(new THREE.CylinderGeometry(0.004, 0.004, 1, 3));
    for (const z of [-1.42, -1.27, -1.12, 1.08, 1.23, 1.38]) {
      const n = rnd() < 0.5 ? 3 : 4;
      let y = 1.98, x = 0.9;
      put('cord', string, x, y - 0.03, z, 0, 0, 0, 1, 0.06, 1);
      y -= 0.06;
      for (let k = 0; k < n; k++) {
        const tilt = (k % 2 ? 1 : -1) * rr(0.05, 0.14);
        o.position.set(x + rr(-0.01, 0.01), y - 0.105, z + Math.sin(tilt) * 0.05);
        o.rotation.set(tilt, rr(0, 3), rr(-0.08, 0.08));
        o.scale.set(1, rr(0.92, 1.08), 1);
        o.updateMatrix(); links.push(o.matrix.clone());
        y -= 0.215;
      }
    }
    const im = new THREE.InstancedMesh(cap.clone(), M.sausage, links.length);
    links.forEach((m, i) => im.setMatrixAt(i, m));
    im.computeBoundingBox(); im.computeBoundingSphere();
    im.name = 'sausages';
    group.add(im);
    // 腊肉条
    const sh = new THREE.Shape(), w = 0.17, h = 0.3, r = 0.03;
    sh.moveTo(-w / 2 + r, -h / 2); sh.lineTo(w / 2 - r, -h / 2); sh.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
    sh.lineTo(w / 2 + 0.01, h / 2 - r); sh.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); sh.lineTo(-w / 2 + r, h / 2);
    sh.quadraticCurveTo(-w / 2, h / 2, -w / 2 - 0.01, h / 2 - r); sh.lineTo(-w / 2, -h / 2 + r); sh.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
    const slab = tpl(new THREE.ExtrudeGeometry(sh, { depth: 0.035, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 1, curveSegments: 3 }));
    slab.translate(0, 0, -0.0175);
    { const p = slab.attributes.position, uv = slab.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + w / 2) / w, 1 - (p.getY(i) + h / 2) / h); }
    for (const [z, a] of [[-0.72, 0.25], [-0.5, -0.15], [0.72, -0.3]]) {
      put('meat', slab, 0.9, 1.78, z, 0, Math.PI / 2 + a, rr(-0.05, 0.05));
      put('cord', string, 0.9, 1.95, z, 0, 0, 0, 1, 0.06, 1);
    }
    // 火腿
    const ham = lathe([[0, 0], [0.05, 0.012], [0.095, 0.07], [0.11, 0.16], [0.09, 0.24], [0.045, 0.3], [0.018, 0.34], [0.014, 0.37], [0, 0.37]], 12);
    for (const [z, s] of [[-0.95, 1], [0.92, 0.85]]) {
      put('sausage', ham, 0.9, 1.97 - 0.37 * s - 0.04, z, Math.PI, 0, 0.12, s, s, s * 0.85);
      put('cord', string, 0.9, 1.955, z, 0, 0, 0, 1, 0.05, 1);
    }
  }

  // ───────────── 冰灯笼（会轻轻摆） ─────────────
  const lanternBody = (R, H) => { const pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push([R * (0.6 + 0.4 * Math.sin(Math.PI * t)), -H / 2 + H * t]); } return lathe(pts, 18); };
  function addLantern(x, z, R, H, chain) {
    const pivot = new THREE.Group();
    const y0 = underY(x, z);
    pivot.position.set(x, y0, z);
    group.add(pivot);
    const body = new THREE.Mesh(lanternBody(R, H).clone(), M.lantern);
    body.position.y = -chain - H / 2;
    pivot.add(body);
    const parts = [];
    const add = (g, y, sx = 1, sy = 1) => { const c = g.clone(); c.scale(sx, sy, sx); c.translate(0, y, 0); parts.push(c); };
    add(tpl(new THREE.CylinderGeometry(0.006, 0.006, chain, 4)), -chain / 2);
    add(tpl(new THREE.TorusGeometry(0.02, 0.005, 4, 8)), -0.01);
    const capG = lathe([[0, 0], [R * 0.62, 0], [R * 0.66, 0.02], [R * 0.42, 0.05], [R * 0.2, 0.07], [0, 0.075]], 12);
    add(capG, -chain - 0.06);                         // 上盖
    const capB = capG.clone(); capB.rotateX(Math.PI);
    add(capB, -chain - H + 0.06);                     // 下盖
    const ironMesh = new THREE.Mesh(merge(parts), M.iron);
    pivot.add(ironMesh);
    const tassel = new THREE.Mesh(tpl(new THREE.ConeGeometry(R * 0.22, R * 1.2, 6)).clone(), M.cloth);
    tassel.position.y = -chain - H - R * 0.6 - 0.01;
    pivot.add(tassel);
    anim.lanterns.push({ g: pivot, a: 0.05 + rr(0, 0.03), w: 1.1 + rr(0, 0.4), p: rr(0, 6) });
  }
  addLantern(1.02, 1.6, 0.16, 0.34, 0.12);
  addLantern(1.02, -1.6, 0.16, 0.34, 0.12);
  addLantern(0.15, 1.92, 0.1, 0.22, 0.06);
  addLantern(-0.15, -1.92, 0.1, 0.22, 0.06);

  // ───────────── 门外：冰块木桶、撑开晾着的兽皮 ─────────────
  {
    const bp = []; for (let i = 0; i <= 10; i++) { const t = i / 10; bp.push([0.19 + 0.035 * Math.sin(Math.PI * t), 0.62 * t]); }
    bp.unshift([0, 0]); bp.push([0.17, 0.62], [0, 0.6]);
    const barrel = lathe(bp, 16);
    const hoop = tpl(new THREE.CylinderGeometry(1, 1, 0.035, 16, 1, true));
    for (const [x, z, s, a] of [[1.08, -1.72, 1, 0], [1.17, -1.26, 0.78, 1]]) {
      put('wood', barrel, x, 0, z, 0, a, 0, s);
      for (const y of [0.12, 0.5]) { const t = y / 0.62; put('iron', hoop, x, y * s, z, 0, 0, 0, (0.192 + 0.035 * Math.sin(Math.PI * t)) * s, s, (0.192 + 0.035 * Math.sin(Math.PI * t)) * s); }
    }
    // 桶口冒出来的冰块
    const chunk = tpl(new THREE.IcosahedronGeometry(0.07, 0));
    for (let k = 0; k < 5; k++) put('ice', chunk, 1.08 + rr(-0.09, 0.09), 0.6 + rr(0, 0.07), -1.72 + rr(-0.09, 0.09), rr(0, 3), rr(0, 3), 0, rr(0.8, 1.3), rr(0.7, 1.2), rr(0.8, 1.2));
    // 撑皮的木框 + 兽皮（右侧墙外，从游戏镜头能看到）
    const pole = tpl(new THREE.CylinderGeometry(0.018, 0.02, 1, 6));
    const fx = -0.25, fy = 0.66, fz = 1.81;
    put('woodB', pole, fx - 0.42, fy, fz, 0, 0, 0.0, 1, 0.82, 1);
    put('woodB', pole, fx + 0.42, fy, fz, 0, 0, 0.0, 1, 0.82, 1);
    put('woodB', pole, fx, fy + 0.36, fz, 0, 0, Math.PI / 2, 1, 0.95, 1);
    put('woodB', pole, fx, fy - 0.33, fz, 0, 0, Math.PI / 2, 1, 0.95, 1);
    const pts = [];
    for (let i = 0; i < 40; i++) {
      const a = i / 40 * Math.PI * 2;
      const leg = Math.pow(Math.max(0, Math.cos(2 * a - Math.PI / 2 * 0)), 10) * 0;
      const lobes = Math.pow(Math.abs(Math.sin(2 * a)), 8) * 0.32;
      const r = 1 + lobes + 0.06 * (noise2(i * 0.7, 3) - 0.5) + 0.12 * Math.pow(Math.max(0, Math.cos(a)), 12) + leg;
      pts.push(new THREE.Vector2(Math.cos(a) * r * 0.27, Math.sin(a) * r * 0.21));
    }
    const pelt = tpl(new THREE.ShapeGeometry(new THREE.Shape(pts), 1));
    { const p = pelt.attributes.position, uv = pelt.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) * 1.6, p.getY(i) * 1.6); }
    put('fur', pelt, fx, fy + 0.01, fz + 0.025);
    // 绑绳
    const lace = tpl(new THREE.CylinderGeometry(0.004, 0.004, 1, 3));
    for (const [x0, y0, x1, y1] of [[-0.42, 0.36, -0.3, 0.22], [0.42, 0.36, 0.3, 0.22], [-0.42, -0.33, -0.3, -0.2], [0.42, -0.33, 0.3, -0.2], [0, 0.36, 0, 0.23], [0, -0.33, 0, -0.22]]) {
      const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy);
      put('cord', lace, fx + (x0 + x1) / 2, fy + (y0 + y1) / 2, fz + 0.02, 0, 0, Math.atan2(-dx, dy), 1, L, 1);
    }
  }

  // ───────────── 屋角悬浮冰晶 ─────────────
  {
    const cg = [];
    const main = lathe([[0, -0.2], [0.065, -0.07], [0.058, 0.08], [0, 0.23]], 6);
    cg.push(main.clone());
    for (let k = 0; k < 2; k++) {
      const s = tpl(new THREE.OctahedronGeometry(0.03)).clone();
      s.scale(1, 2.2, 1); s.rotateZ(0.4); s.translate(Math.cos(k * Math.PI) * 0.15, k ? 0.06 : -0.05, Math.sin(k * Math.PI + 1) * 0.12);
      cg.push(s);
    }
    const geo = merge(cg);
    let first = true;
    for (const sx of [1, -1]) for (const sz of [1, -1]) {
      const m = new THREE.Mesh(first ? geo : geo, M.glow);
      first = false;
      m.position.set(sx * 1.02, 3.08, sz * 1.86);
      m.rotation.z = sx * 0.12;
      m.userData = { y0: 3.08, w: 0.5 + rr(0, 0.3), p: rr(0, 6) };
      m.name = 'floatCrystal';
      group.add(m);
      anim.crystals.push(m);
    }
  }

  // ───────────── 积雪（夏天隐藏） ─────────────
  {
    const roofSnow = roofSurface({
      NS: 12, NU: 70,
      sMax: (f, u) => 0.8 + 0.09 * (noise2(u * 4.5 + f * 7.3, 2.1) - 0.5) * 2,
      yFn: (x, z, c, s, t) => roofY(x, z) + 0.012 + (0.05 + 0.045 * fbm2(x * 2.2, z * 2.2)) * smooth(1, 0.72, t) * smooth(0, 0.12, s),
      colFn: () => [1, 1, 1],
    });
    roofSnow.deleteAttribute('color');
    putRaw('snow', roofSnow);
    const lump = (rx, ry, rz, x, y, z, rot = 0) => {
      const g = new THREE.SphereGeometry(1, 16, 8);
      const p = g.attributes.position;
      const sd = rnd() * 100;
      for (let i = 0; i < p.count; i++) {
        let X = p.getX(i), Y = p.getY(i), Z = p.getZ(i);
        const n = 1 + 0.22 * (noise2(X * 2.2 + sd, Z * 2.2 + Y) - 0.5);
        Y = Math.max(Y, 0) * n; X *= n; Z *= n;
        p.setXYZ(i, X, Y, Z);
      }
      g.computeVertexNormals();
      put('snow', g, x, y, z, 0, rot, 0, rx, ry, rz);
      g.dispose();
    };
    // 柜台两端、桶口、地面雪堆
    lump(0.2, 0.06, 0.16, 0.82, CT, 1.5);
    lump(0.17, 0.05, 0.2, 0.8, CT, -1.52);
    lump(0.17, 0.045, 0.17, 1.08, 0.6, -1.72);
    lump(0.3, 0.2, 0.7, -1.05, 0, 1.2, 0.2);
    lump(0.28, 0.16, 0.65, -1.06, 0, -1.25, -0.1);
    lump(0.55, 0.13, 0.15, 0.25, 0, 2.0);
    lump(0.42, 0.11, 0.14, -0.4, 0, -2.0);
    lump(0.16, 0.09, 0.3, 1.18, 0, 1.75);
    // 额枋上积的一溜雪
    for (const sx of [1, -1]) lump(0.06, 0.035, 1.8, sx * POST_X, BEAM_Y + 0.088, 0);
    for (const sz of [1, -1]) lump(0.8, 0.03, 0.06, 0, BEAM_Y + 0.088, sz * POST_Z);
  }

  // ───────────── 寒气：从冰柜台往下淌 ─────────────
  const MIST_N = 26;
  const mistBase = [];
  const mistPos = new Float32Array(MIST_N * 3), mistCol = new Float32Array(MIST_N * 3);
  for (let i = 0; i < MIST_N; i++) {
    mistBase.push({ z: rr(-1.5, 1.5), off: rnd(), sp: rr(0.08, 0.14), dz: rr(-0.25, 0.25) });
    mistPos[i * 3] = 1.0; mistPos[i * 3 + 1] = 0.6; mistPos[i * 3 + 2] = mistBase[i].z;
  }
  const mistGeo = new THREE.BufferGeometry();
  mistGeo.setAttribute('position', new THREE.BufferAttribute(mistPos, 3));
  mistGeo.setAttribute('color', new THREE.BufferAttribute(mistCol, 3));
  mistGeo.boundingBox = new THREE.Box3(new V3(0.9, 0.05, -1.8), new V3(1.36, 1.05, 1.8));
  mistGeo.boundingSphere = new THREE.Sphere(new V3(1.1, 0.55, 0), 2.0);
  const mist = new THREE.Points(mistGeo, new THREE.PointsMaterial({ map: mistTex, size: 0.95, transparent: true, depthWrite: false, vertexColors: true, blending: THREE.AdditiveBlending }));
  mist.name = 'coldMist';
  mist.frustumCulled = false;
  group.add(mist);

  // ───────────── 合并静态零件 ─────────────
  for (const key of Object.keys(P)) {
    const mesh = new THREE.Mesh(merge(P[key]), M[key]);
    mesh.name = 'yeti_' + key;
    if (key === 'snow') snowG.add(mesh); else group.add(mesh);
  }
  for (const g of templates) g.dispose();

  // ───────────── 灯光（两盏，不投影） ─────────────
  // 光源收在檐下、照射距离短，免得把站在摊前的摊主照爆
  const lampA = new THREE.PointLight('#bdf2ff', 1.7, 1.9, 2);
  lampA.position.set(1.12, 1.62, -0.2);
  group.add(lampA);
  const lampB = new THREE.PointLight('#5fd0ff', 0.7, 2.2, 2);
  lampB.position.set(-0.3, 1.4, 0);
  group.add(lampB);
  anim.lights.push([lampA, 1.7], [lampB, 0.7]);

  function tick(t) {
    for (const L of anim.lanterns) {
      L.g.rotation.x = L.a * Math.sin(t * L.w + L.p);
      L.g.rotation.z = L.a * 0.6 * Math.sin(t * L.w * 0.83 + L.p * 1.7);
    }
    for (const c of anim.crystals) {
      c.rotation.y = t * c.userData.w + c.userData.p;
      c.position.y = c.userData.y0 + 0.05 * Math.sin(t * 1.1 + c.userData.p);
    }
    M.glow.emissiveIntensity = 1.7 + 0.3 * Math.sin(t * 1.7);
    orb.rotation.y = t * 0.45; orb.rotation.x = t * 0.2;
    anim.lights[0][0].intensity = anim.lights[0][1] * (1 + 0.04 * Math.sin(t * 5.3) + 0.03 * Math.sin(t * 8.9));
    for (let i = 0; i < MIST_N; i++) {
      const b = mistBase[i], ph = (t * b.sp + b.off) % 1;
      mistPos[i * 3] = 1.0 + 0.33 * ph;
      mistPos[i * 3 + 1] = 0.98 - 0.9 * Math.pow(ph, 0.8);
      mistPos[i * 3 + 2] = b.z + b.dz * ph;
      const k = Math.sin(Math.PI * ph) * 0.07;
      mistCol[i * 3] = 0.55 * k; mistCol[i * 3 + 1] = 0.8 * k; mistCol[i * 3 + 2] = k;
    }
    mistGeo.attributes.position.needsUpdate = true;
    mistGeo.attributes.color.needsUpdate = true;
  }
  tick(0);

  return {
    group,
    tick(t) { tick(t || 0); },
    dispose() { for (const t of texes) t.dispose(); mist.material.dispose(); },
  };
}
