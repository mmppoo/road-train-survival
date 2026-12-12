// 玄甲军需营：退役军需官守着一座刻满符纹的军帐，倒卖库存（大衣、睡袋、行军床、兵器）。
// 代码建模，不加载外部图片；贴图全部用 canvas 现画。
// 坐标：地面 y=0，帐口朝局部 +X，进深沿 X，宽沿 Z。x > 1.6 留空给镜头和走位。
// 积雪全部放在名为 seasonSnow 的子组里，夏秋由加载器隐藏。

export function build(THREE, kit) {
  const V3 = THREE.Vector3;
  const group = new THREE.Group();
  group.name = 'stall_shop_army';
  const snow = new THREE.Group();
  snow.name = 'seasonSnow';
  group.add(snow);
  const textures = [];
  const weather = (m, o) => (kit && typeof kit.weatherMaterial === 'function' ? kit.weatherMaterial(m, o) : m);

  // ───────────── 小工具 ─────────────
  // 可复现的随机数
  let seed = 20261212;
  const rnd = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const sstep = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const hash2 = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
  const vnoise = (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = hash2(i, j), b = hash2(i + 1, j), c = hash2(i, j + 1), d = hash2(i + 1, j + 1);
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  };
  const fbm = (x, y) => 0.5 * vnoise(x, y) + 0.3 * vnoise(x * 2.1 + 5.2, y * 2.1 + 1.3) + 0.2 * vnoise(x * 4.3 + 9.1, y * 4.3 + 7.7);

  // 按函数生成细分曲面（帆布、门帘、积雪都靠它）
  function grid(nu, nv, fn, uvFn, colFn) {
    const n = (nu + 1) * (nv + 1);
    const pos = new Float32Array(n * 3), uv = new Float32Array(n * 2);
    const col = colFn ? new Float32Array(n * 3) : null;
    const p = new V3();
    let k = 0;
    for (let j = 0; j <= nv; j++) {
      for (let i = 0; i <= nu; i++) {
        const u = i / nu, v = j / nv;
        fn(u, v, p);
        pos[k * 3] = p.x; pos[k * 3 + 1] = p.y; pos[k * 3 + 2] = p.z;
        if (uvFn) { const q = uvFn(u, v, p); uv[k * 2] = q[0]; uv[k * 2 + 1] = q[1]; } else { uv[k * 2] = u; uv[k * 2 + 1] = v; }
        if (col) { const c = colFn(u, v, p); col[k * 3] = c; col[k * 3 + 1] = c; col[k * 3 + 2] = c; }
        k++;
      }
    }
    const idx = [];
    for (let j = 0; j < nv; j++) {
      for (let i = 0; i < nu; i++) {
        const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1;
        idx.push(a, b, d, a, d, c);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    if (col) g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }
  // 让曲面正面朝向指定方向（只对单面材质要紧，比如积雪）
  function faceToward(g, dir) {
    const nr = g.attributes.normal;
    let s = 0;
    for (let i = 0; i < nr.count; i++) s += nr.getX(i) * dir.x + nr.getY(i) * dir.y + nr.getZ(i) * dir.z;
    if (s < 0) {
      const ix = g.index.array;
      for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; }
      g.index.needsUpdate = true;
      g.computeVertexNormals();
    }
    return g;
  }
  // 沿曲线扫出的管子，半径可随位置变化（翘角、绳子、袖子）
  function tube(points, rFn, radial = 6, segs = 0) {
    const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
    const n = segs || Math.max(6, points.length * 5);
    const frames = curve.computeFrenetFrames(n, false);
    const pos = [], uv = [], idx = [];
    const P = new V3();
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      curve.getPointAt(t, P);
      const N = frames.normals[i], B = frames.binormals[i];
      const r = typeof rFn === 'function' ? rFn(t) : rFn;
      for (let j = 0; j <= radial; j++) {
        const a = (j / radial) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
        pos.push(P.x + r * (c * N.x + s * B.x), P.y + r * (c * N.y + s * B.y), P.z + r * (c * N.z + s * B.z));
        uv.push(j / radial, t * 4);
      }
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < radial; j++) {
      const a = i * (radial + 1) + j, b = a + radial + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }
  // 给几何刷顶点色（合并后靠它区分皮带、挂钩等）
  function paint(g, r, gg = r, b = r) {
    const n = g.attributes.position.count, c = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { c[i * 3] = r; c[i * 3 + 1] = gg; c[i * 3 + 2] = b; }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    return g;
  }
  // 合并同材质的静态件，省网格数
  function merge(list) {
    const hasColor = list.some((g) => g.attributes.color);
    let nv = 0, ni = 0;
    for (const g of list) {
      if (!g.attributes.normal) g.computeVertexNormals();
      nv += g.attributes.position.count;
      ni += g.index ? g.index.count : g.attributes.position.count;
    }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2);
    const col = hasColor ? new Float32Array(nv * 3).fill(1) : null;
    const idx = new Uint32Array(ni);
    let ov = 0, oi = 0;
    for (const g of list) {
      const c = g.attributes.position.count;
      pos.set(g.attributes.position.array, ov * 3);
      nor.set(g.attributes.normal.array, ov * 3);
      if (g.attributes.uv) uv.set(g.attributes.uv.array, ov * 2);
      if (col && g.attributes.color) col.set(g.attributes.color.array, ov * 3);
      if (g.index) { const a = g.index.array; for (let i = 0; i < a.length; i++) idx[oi + i] = a[i] + ov; oi += a.length; }
      else { for (let i = 0; i < c; i++) idx[oi + i] = i + ov; oi += c; }
      ov += c;
      g.dispose();
    }
    const m = new THREE.BufferGeometry();
    m.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    m.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    m.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    if (col) m.setAttribute('color', new THREE.BufferAttribute(col, 3));
    m.setIndex(new THREE.BufferAttribute(idx, 1));
    return m;
  }
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S3 = new V3(), P3 = new V3();
  const mat4 = (p, r = [0, 0, 0], s = [1, 1, 1]) => {
    E.set(r[0], r[1], r[2]);
    Q.setFromEuler(E);
    if (typeof s === 'number') S3.set(s, s, s); else S3.set(s[0], s[1], s[2]);
    return new THREE.Matrix4().compose(P3.set(p[0], p[1], p[2]), Q, S3);
  };
  const xf = (g, p, r, s) => g.applyMatrix4(mat4(p, r, s));
  // 两点之间的杆件矩阵（单位圆柱/方块沿 Y 轴）
  const UP = new V3(0, 1, 0);
  function between(a, b, r) {
    const d = new V3().subVectors(b, a), len = d.length();
    const q = new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize());
    return new THREE.Matrix4().compose(new V3().addVectors(a, b).multiplyScalar(0.5), q, new V3(r, len, r));
  }
  function instanced(geo, mat, mats, colors) {
    const im = new THREE.InstancedMesh(geo, mat, mats.length);
    mats.forEach((m, i) => im.setMatrixAt(i, m));
    if (colors) colors.forEach((c, i) => im.setColorAt(i, new THREE.Color(c)));
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
    im.computeBoundingBox?.();
    return im;
  }
  function mesh(geo, mat, parent = group) { const m = new THREE.Mesh(geo, mat); parent.add(m); return m; }

  // ───────────── canvas 贴图 ─────────────
  function cvs(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
  function tex(c, { color = true, repeat = false } = {}) {
    const t = new THREE.CanvasTexture(c);
    if (color) t.colorSpace = THREE.SRGBColorSpace;
    if (repeat) { t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping; }
    t.anisotropy = 4;
    textures.push(t);
    return t;
  }
  function grain(ctx, w, h, amt) {
    const d = ctx.getImageData(0, 0, w, h), a = d.data;
    for (let i = 0; i < a.length; i += 4) { const n = (rnd() - 0.5) * amt; a[i] += n; a[i + 1] += n; a[i + 2] += n; }
    ctx.putImageData(d, 0, 0);
  }
  function blotches(ctx, w, h, n, rgb, aMax, rMin, rMax) {
    for (let i = 0; i < n; i++) {
      const x = rnd() * w, y = rnd() * h, r = lerp(rMin, rMax, rnd());
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(${rgb},${(aMax * (0.4 + 0.6 * rnd())).toFixed(3)})`);
      g.addColorStop(1, `rgba(${rgb},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }
  function stitches(ctx, x0, y0, x1, y1, step = 7) {
    const len = Math.hypot(x1 - x0, y1 - y0), n = Math.floor(len / step);
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const t0 = i / n, t1 = (i + 0.55) / n;
      ctx.moveTo(lerp(x0, x1, t0), lerp(y0, y1, t0));
      ctx.lineTo(lerp(x0, x1, t1), lerp(y0, y1, t1));
    }
    ctx.stroke();
  }

  // 帆布：橄榄绿厚帆布，经纬纹、补丁、缝线、水渍
  const canvasTex = (() => {
    const W = 512;
    const [c, x] = cvs(W, W);
    x.fillStyle = '#868d60'; x.fillRect(0, 0, W, W);
    blotches(x, W, W, 40, '38,42,26', 0.22, 30, 110);
    blotches(x, W, W, 26, '128,132,96', 0.14, 20, 90);
    // 经纬
    for (let y = 0; y < W; y += 2) { x.fillStyle = `rgba(0,0,0,${0.05 + 0.04 * rnd()})`; x.fillRect(0, y, W, 1); }
    for (let xx = 0; xx < W; xx += 3) { x.fillStyle = `rgba(255,255,230,${0.025 + 0.02 * rnd()})`; x.fillRect(xx, 0, 1, W); }
    // 横向接缝（双线）
    for (const y of [128, 384]) {
      x.fillStyle = 'rgba(20,22,12,0.45)'; x.fillRect(0, y - 2, W, 5);
      x.fillStyle = 'rgba(160,160,120,0.18)'; x.fillRect(0, y + 3, W, 2);
      x.strokeStyle = 'rgba(190,180,140,0.35)'; x.lineWidth = 1.2;
      stitches(x, 0, y - 6, W, y - 6, 6); stitches(x, 0, y + 8, W, y + 8, 6);
    }
    // 补丁
    const patch = (px, py, pw, ph, col) => {
      x.fillStyle = col; x.fillRect(px, py, pw, ph);
      x.strokeStyle = 'rgba(15,16,10,0.55)'; x.lineWidth = 2; x.strokeRect(px, py, pw, ph);
      x.strokeStyle = 'rgba(200,190,150,0.4)'; x.lineWidth = 1.2;
      stitches(x, px + 4, py + 4, px + pw - 4, py + 4); stitches(x, px + 4, py + ph - 4, px + pw - 4, py + ph - 4);
      stitches(x, px + 4, py + 4, px + 4, py + ph - 4); stitches(x, px + pw - 4, py + 4, px + pw - 4, py + ph - 4);
    };
    patch(300, 170, 110, 80, '#7d845a');
    patch(60, 420, 90, 64, '#8e9466');
    blotches(x, W, W, 10, '22,20,14', 0.25, 10, 40); // 油污
    grain(x, W, W, 22);
    return tex(c, { repeat: true });
  })();
  const canvasBump = (() => {
    const W = 256;
    const [c, x] = cvs(W, W);
    x.fillStyle = '#808080'; x.fillRect(0, 0, W, W);
    for (let y = 0; y < W; y += 2) for (let xx = 0; xx < W; xx += 2) {
      const on = ((xx >> 1) + (y >> 1)) & 1;
      x.fillStyle = on ? '#9a9a9a' : '#6a6a6a'; x.fillRect(xx, y, 2, 2);
    }
    x.fillStyle = '#3a3a3a'; x.fillRect(0, 62, W, 3); x.fillRect(0, 190, W, 3);
    return tex(c, { color: false, repeat: true });
  })();

  // 深色木料
  const woodTex = (() => {
    const [c, x] = cvs(128, 512);
    x.fillStyle = '#4a3222'; x.fillRect(0, 0, 128, 512);
    for (let i = 0; i < 70; i++) {
      const xx = rnd() * 128;
      x.strokeStyle = rnd() < 0.5 ? `rgba(20,12,6,${0.2 + 0.3 * rnd()})` : `rgba(120,86,56,${0.1 + 0.15 * rnd()})`;
      x.lineWidth = 0.6 + rnd() * 1.8;
      x.beginPath(); x.moveTo(xx, 0);
      for (let y = 0; y <= 512; y += 32) x.lineTo(xx + Math.sin(y * 0.02 + i) * 3, y);
      x.stroke();
    }
    blotches(x, 128, 512, 8, '15,8,4', 0.35, 6, 18); // 节疤
    grain(x, 128, 512, 18);
    return tex(c, { repeat: true });
  })();

  // 铁甲板底色 + 刻槽；符纹另画一张发光图
  function ironBase(x, w, h) {
    x.fillStyle = '#34363a'; x.fillRect(0, 0, w, h);
    blotches(x, w, h, 18, '18,18,20', 0.35, 10, 50);
    blotches(x, w, h, 10, '96,58,30', 0.25, 6, 26); // 锈
    for (let i = 0; i < 60; i++) { // 划痕
      x.strokeStyle = `rgba(170,170,175,${0.08 + 0.12 * rnd()})`; x.lineWidth = 0.7;
      const a = rnd() * w, b = rnd() * h, l = 6 + rnd() * 20, ang = rnd() * Math.PI;
      x.beginPath(); x.moveTo(a, b); x.lineTo(a + Math.cos(ang) * l, b + Math.sin(ang) * l); x.stroke();
    }
    grain(x, w, h, 16);
  }
  // 符纹：只用环、弧、放射刻线、菱格、卦爻式短横这类抽象图形，不出现任何字
  function runeRect(x, w, h, glow) {
    x.save();
    x.lineCap = 'round'; x.lineJoin = 'round';
    const L = (pts, close) => { x.beginPath(); x.moveTo(pts[0][0] * w, pts[0][1] * h); for (let i = 1; i < pts.length; i++) x.lineTo(pts[i][0] * w, pts[i][1] * h); if (close) x.closePath(); x.stroke(); };
    // 内框：沿甲板外形缩一圈
    x.lineWidth = w * 0.03;
    L([[0.2, 0.06], [0.8, 0.06], [0.92, 0.17], [0.92, 0.72], [0.5, 0.95], [0.08, 0.72], [0.08, 0.17]], true);
    // 上部圆阵
    const cx = 0.5 * w, cy = 0.36 * h, R = 0.28 * w;
    x.lineWidth = w * 0.028;
    x.beginPath(); x.arc(cx, cy, R, 0, Math.PI * 2); x.stroke();
    x.lineWidth = w * 0.018;
    x.beginPath(); x.arc(cx, cy, R * 0.62, 0, Math.PI * 2); x.stroke();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2, r0 = R * (i % 3 === 0 ? 1.08 : 1.0), r1 = R * (i % 3 === 0 ? 1.32 : 1.17);
      x.lineWidth = w * (i % 3 === 0 ? 0.026 : 0.016);
      x.beginPath(); x.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); x.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); x.stroke();
    }
    // 圆心：菱形套圆点（不用横线，免得像字）
    x.lineWidth = w * 0.03;
    L([[0.5, 0.29], [0.56, 0.36], [0.5, 0.43], [0.44, 0.36]], true);
    x.beginPath(); x.arc(cx, cy, w * 0.022, 0, Math.PI * 2); x.stroke();
    // 下部：一串向下收的弧形 V 纹，尾端一个小菱
    x.lineWidth = w * 0.026;
    for (let k = 0; k < 3; k++) {
      const yy = 0.6 + k * 0.075, hw = 0.15 - k * 0.035;
      x.beginPath(); x.moveTo((0.5 - hw) * w, yy * h); x.quadraticCurveTo(0.5 * w, (yy + 0.09) * h, (0.5 + hw) * w, yy * h); x.stroke();
    }
    L([[0.5, 0.83], [0.535, 0.865], [0.5, 0.9], [0.465, 0.865]], true);
    // 两侧卷云
    x.lineWidth = w * 0.02;
    for (const sgn of [-1, 1]) {
      const sx = 0.5 + sgn * 0.3;
      x.beginPath();
      for (let k = 0; k <= 40; k++) { const a = k / 40 * Math.PI * 2.6, r = 0.07 * w * (1 - k / 52); const px = sx * w + sgn * Math.cos(a) * r, py = 0.66 * h + Math.sin(a) * r; k ? x.lineTo(px, py) : x.moveTo(px, py); }
      x.stroke();
    }
    x.restore();
  }
  function runeDisc(x, w) {
    x.save();
    x.lineCap = 'round';
    const c = w / 2;
    x.lineWidth = w * 0.03;
    x.beginPath(); x.arc(c, c, w * 0.43, 0, Math.PI * 2); x.stroke();
    x.lineWidth = w * 0.02;
    x.beginPath(); x.arc(c, c, w * 0.2, 0, Math.PI * 2); x.stroke();
    // 八组爻纹绕一圈
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      for (let k = 0; k < 3; k++) {
        const r = w * (0.27 + k * 0.045), half = 0.17 - k * 0.012, broken = ((i >> k) & 1) === 1;
        x.lineWidth = w * 0.022;
        if (broken) {
          x.beginPath(); x.arc(c, c, r, a - half, a - 0.03); x.stroke();
          x.beginPath(); x.arc(c, c, r, a + 0.03, a + half); x.stroke();
        } else { x.beginPath(); x.arc(c, c, r, a - half, a + half); x.stroke(); }
      }
    }
    // 中心旋纹
    x.lineWidth = w * 0.025;
    x.beginPath();
    for (let k = 0; k <= 60; k++) { const a = k / 60 * Math.PI * 3, r = w * 0.15 * (k / 60); const px = c + Math.cos(a) * r, py = c + Math.sin(a) * r; k ? x.lineTo(px, py) : x.moveTo(px, py); }
    x.stroke();
    x.restore();
  }
  function plateMaps(kind) {
    const w = 256, h = kind === 'rect' ? 352 : 256;
    const [c1, a] = cvs(w, h);
    ironBase(a, w, h);
    // 刻槽：深色粗线 + 浅色细边
    a.strokeStyle = 'rgba(8,8,10,0.9)';
    if (kind === 'rect') runeRect(a, w, h); else runeDisc(a, w);
    const [c2, b] = cvs(w, h);
    b.fillStyle = '#000'; b.fillRect(0, 0, w, h);
    b.strokeStyle = '#fff';
    b.shadowColor = 'rgba(255,220,150,0.9)'; b.shadowBlur = 6;
    if (kind === 'rect') runeRect(b, w, h); else runeDisc(b, w);
    return { map: tex(c1), emissiveMap: tex(c2) };
  }

  // 帐檐垂幔：深红底、金边、垂花波浪下缘（透明度裁出形状）
  const valanceTex = (() => {
    const [c, x] = cvs(128, 96);
    x.clearRect(0, 0, 128, 96);
    x.fillStyle = '#6a1c16';
    x.beginPath(); x.moveTo(0, 0); x.lineTo(128, 0); x.lineTo(128, 40);
    x.bezierCurveTo(118, 92, 10, 92, 0, 40); x.closePath(); x.fill();
    blotches(x, 128, 96, 6, '20,6,4', 0.4, 10, 30);
    x.fillStyle = '#d6a54a'; x.fillRect(0, 6, 128, 7); x.fillRect(0, 17, 128, 2);
    x.strokeStyle = '#d6a54a'; x.lineWidth = 3.5;
    x.beginPath(); x.moveTo(4, 42); x.bezierCurveTo(16, 80, 112, 80, 124, 42); x.stroke();
    x.fillStyle = '#e3b65a';
    x.beginPath(); x.arc(64, 44, 6, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#6a1c16'; x.beginPath(); x.arc(64, 44, 2.5, 0, Math.PI * 2); x.fill();
    grain(x, 128, 96, 14);
    const t = tex(c); t.wrapS = THREE.RepeatWrapping;
    return t;
  })();

  // 弹药箱：军绿漆木板、掉漆、金漆抽象记号
  const crateTex = (() => {
    const [c, x] = cvs(256, 160);
    x.fillStyle = '#4e5836'; x.fillRect(0, 0, 256, 160);
    for (let i = 1; i < 4; i++) { x.fillStyle = 'rgba(14,16,8,0.7)'; x.fillRect(0, i * 40 - 1, 256, 3); }
    blotches(x, 256, 160, 14, '120,96,60', 0.35, 4, 16); // 掉漆露木
    x.strokeStyle = 'rgba(20,22,10,0.8)'; x.lineWidth = 6; x.strokeRect(3, 3, 250, 154);
    x.strokeStyle = 'rgba(214,168,72,0.75)'; x.lineWidth = 5;
    x.beginPath(); x.arc(128, 80, 26, 0, Math.PI * 2); x.stroke();
    x.beginPath(); x.moveTo(92, 80); x.lineTo(164, 80); x.stroke();
    x.fillStyle = 'rgba(214,168,72,0.7)';
    for (let i = 0; i < 3; i++) x.fillRect(190 + i * 12, 64, 7, 32);
    grain(x, 256, 160, 20);
    return tex(c);
  })();
  // 睡袋卷的端面：螺旋卷纹
  const rollTex = (() => {
    const [c, x] = cvs(128, 128);
    x.fillStyle = '#5b5f45'; x.fillRect(0, 0, 128, 128);
    x.strokeStyle = 'rgba(15,16,10,0.75)'; x.lineWidth = 3;
    x.beginPath();
    for (let k = 0; k <= 200; k++) { const a = k / 200 * Math.PI * 9, r = 60 * (k / 200); const px = 64 + Math.cos(a) * r, py = 64 + Math.sin(a) * r; k ? x.lineTo(px, py) : x.moveTo(px, py); }
    x.stroke();
    grain(x, 128, 128, 16);
    return tex(c);
  })();
  // 地毯：暗红毡毯、金色回纹边（抽象几何）
  const rugTex = (() => {
    const [c, x] = cvs(256, 320);
    x.fillStyle = '#4a1a16'; x.fillRect(0, 0, 256, 320);
    x.strokeStyle = '#b8873c'; x.lineWidth = 5; x.strokeRect(14, 14, 228, 292);
    x.lineWidth = 2.5; x.strokeRect(28, 28, 200, 264);
    x.beginPath();
    for (let i = 0; i < 10; i++) { const y = 40 + i * 24; x.moveTo(20, y); x.lineTo(24, y); x.moveTo(232, y); x.lineTo(236, y); }
    x.stroke();
    x.lineWidth = 3;
    x.beginPath(); x.moveTo(128, 80); x.lineTo(188, 160); x.lineTo(128, 240); x.lineTo(68, 160); x.closePath(); x.stroke();
    x.beginPath(); x.arc(128, 160, 22, 0, Math.PI * 2); x.stroke();
    blotches(x, 256, 320, 16, '10,4,3', 0.4, 12, 46);
    blotches(x, 256, 320, 8, '150,140,130', 0.12, 10, 30);
    grain(x, 256, 320, 20);
    return tex(c);
  })();
  // 札甲甲片：一排排竖长铁片、片缝、金铆点、红色编绳
  const lamTex = (() => {
    const [c, x] = cvs(256, 256);
    x.fillStyle = '#1c1d20'; x.fillRect(0, 0, 256, 256);
    const rows = 6, cols = 12, rh = 256 / rows, cw = 256 / cols;
    for (let r = 0; r < rows; r++) {
      for (let k = 0; k < cols; k++) {
        const x0 = k * cw + (r % 2) * cw * 0.5 + 1.5, y0 = r * rh + 2;
        const g = x.createLinearGradient(x0, 0, x0 + cw, 0);
        const base = 70 + rnd() * 30;
        g.addColorStop(0, `rgb(${base * 0.7},${base * 0.7},${base * 0.75})`);
        g.addColorStop(0.45, `rgb(${base * 1.5},${base * 1.5},${base * 1.55})`);
        g.addColorStop(1, `rgb(${base * 0.6},${base * 0.6},${base * 0.65})`);
        x.fillStyle = g;
        x.beginPath(); x.moveTo(x0, y0); x.lineTo(x0 + cw - 3, y0); x.lineTo(x0 + cw - 3, y0 + rh - 9); x.quadraticCurveTo(x0 + cw / 2 - 1.5, y0 + rh - 2, x0, y0 + rh - 9); x.closePath(); x.fill();
        x.fillStyle = '#d8a84c'; x.beginPath(); x.arc(x0 + cw / 2 - 1.5, y0 + 6, 1.8, 0, Math.PI * 2); x.fill();
      }
      x.fillStyle = '#7d1c15'; x.fillRect(0, r * rh + rh - 6, 256, 4);
    }
    blotches(x, 256, 256, 12, '90,50,24', 0.25, 6, 20);
    grain(x, 256, 256, 14);
    return tex(c, { repeat: true });
  })();
  // 小三角旗：深红底、金边、抽象纹
  const pennantTex = (() => {
    const [c, x] = cvs(128, 64);
    x.fillStyle = '#7c1f17'; x.fillRect(0, 0, 128, 64);
    x.strokeStyle = '#e0b055'; x.lineWidth = 4; x.strokeRect(2, 2, 124, 60);
    x.lineWidth = 3; x.beginPath(); x.arc(34, 32, 13, 0, Math.PI * 2); x.stroke();
    x.beginPath(); x.moveTo(26, 32); x.lineTo(42, 32); x.stroke();
    grain(x, 128, 64, 14);
    return tex(c);
  })();
  // 毛毯：灰蓝粗呢、两道深色条
  const blanketTex = (() => {
    const [c, x] = cvs(128, 128);
    x.fillStyle = '#5d6670'; x.fillRect(0, 0, 128, 128);
    x.fillStyle = '#2d3238'; x.fillRect(0, 18, 128, 10); x.fillRect(0, 100, 128, 10);
    grain(x, 128, 128, 26);
    return tex(c);
  })();

  // ───────────── 材质 ─────────────
  const matCanvas = new THREE.MeshStandardMaterial({ color: '#ffffff', map: canvasTex, bumpMap: canvasBump, bumpScale: 1.2, roughness: 0.96, metalness: 0, side: THREE.DoubleSide, vertexColors: true });
  const matCurtain = new THREE.MeshStandardMaterial({ color: '#f2f0dc', map: canvasTex, bumpMap: canvasBump, bumpScale: 1.2, roughness: 0.95, side: THREE.DoubleSide });
  const matValance = new THREE.MeshStandardMaterial({ map: valanceTex, alphaTest: 0.5, roughness: 0.85, side: THREE.DoubleSide });
  const matWood = weather(new THREE.MeshStandardMaterial({ color: '#c4a488', map: woodTex, roughness: 0.78, metalness: 0.02 }), { grime: 0.35, rust: 0.0, scale: 3 });
  const matWoodLight = weather(new THREE.MeshStandardMaterial({ color: '#c8a27a', map: woodTex, roughness: 0.72 }), { grime: 0.3, rust: 0.0, scale: 6, seed: 2 });
  const matIron = weather(new THREE.MeshStandardMaterial({ color: '#4a4c50', roughness: 0.55, metalness: 0.75 }), { grime: 0.4, rust: 0.45, scale: 14 });
  const matGold = new THREE.MeshStandardMaterial({ color: '#c9973e', roughness: 0.38, metalness: 0.85 });
  const matCord = new THREE.MeshStandardMaterial({ color: '#b98a3e', roughness: 0.7, metalness: 0.2 });
  const matRope = new THREE.MeshStandardMaterial({ color: '#8f8162', roughness: 0.95 });
  const matRed = new THREE.MeshStandardMaterial({ color: '#8e1d16', roughness: 0.9 });
  const rectMaps = plateMaps('rect'), discMaps = plateMaps('disc');
  const matPlate = weather(new THREE.MeshStandardMaterial({ map: rectMaps.map, emissiveMap: rectMaps.emissiveMap, emissive: '#ffc85a', emissiveIntensity: 2.2, roughness: 0.5, metalness: 0.7 }), { grime: 0.25, rust: 0.3, scale: 9 });
  const matDisc = weather(new THREE.MeshStandardMaterial({ map: discMaps.map, emissiveMap: discMaps.emissiveMap, emissive: '#ffc85a', emissiveIntensity: 2.2, roughness: 0.5, metalness: 0.7 }), { grime: 0.25, rust: 0.3, scale: 9, seed: 4 });
  const matSnow = new THREE.MeshStandardMaterial({ color: '#c4cdd8', roughness: 0.93, metalness: 0 }); // 压暗一档：游戏里车灯直照，太白会整片晕开
  const matCoat = new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.92, map: canvasTex });
  const matDown = new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.55, metalness: 0.02 });
  const matBlade = new THREE.MeshStandardMaterial({ color: '#c9ced4', roughness: 0.25, metalness: 0.95 });
  const matCrate = weather(new THREE.MeshStandardMaterial({ map: crateTex, roughness: 0.85 }), { grime: 0.35, rust: 0.0, scale: 5, seed: 3 });
  const matBag = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.8, map: canvasTex });
  const matBagEnd = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.85, map: rollTex });
  const matCotCloth = new THREE.MeshStandardMaterial({ color: '#a39a74', roughness: 0.95, map: canvasTex, side: THREE.DoubleSide });
  const matBlanket = new THREE.MeshStandardMaterial({ map: blanketTex, roughness: 1 });
  const matRug = new THREE.MeshStandardMaterial({ map: rugTex, roughness: 1 });
  const matPennant = new THREE.MeshStandardMaterial({ map: pennantTex, roughness: 0.85, side: THREE.DoubleSide });
  const matLam = new THREE.MeshStandardMaterial({ map: lamTex, roughness: 0.42, metalness: 0.75, side: THREE.DoubleSide });
  const matIce = new THREE.MeshStandardMaterial({ color: '#d6e6f4', roughness: 0.12, metalness: 0.05, transparent: true, opacity: 0.88 });
  const matHelmet = weather(new THREE.MeshStandardMaterial({ color: '#4d5a3a', roughness: 0.6, metalness: 0.5 }), { grime: 0.4, rust: 0.3, scale: 20 });
  const matLampMetal = weather(new THREE.MeshStandardMaterial({ color: '#2f3d30', roughness: 0.5, metalness: 0.6 }), { grime: 0.4, rust: 0.35, scale: 30 });
  const matGlass = new THREE.MeshStandardMaterial({ color: '#ffe0a8', emissive: '#ffae4a', emissiveIntensity: 0.3, roughness: 0.1, metalness: 0, transparent: true, opacity: 0.4, depthWrite: false });
  const matFlame = new THREE.MeshStandardMaterial({ color: '#ffd890', emissive: '#ffc85a', emissiveIntensity: 2.6 }); // 只让火苗越过辉光阈值，灯架轮廓留得住

  // ───────────── 尺寸 ─────────────
  const WX = 1.15, WZ = 1.75;       // 帆布墙半进深、半宽
  const RX = 1.42, RZ = 2.0;        // 屋面外沿
  const EDGE_Y = 2.15, RIDGE_Y = 3.3;
  const DOOR = 0.92;                // 帐口半宽
  const NR = 6, RSP = (2 * RZ) / (NR - 1); // 椽距（帆布在椽子之间下垂）

  // 屋面形状：中式凹曲面 + 四角翘起 + 椽间下垂 + 细褶
  function roofP(u, v, side, out, withSag = true) {
    const s = u * 2 - 1;
    const c = Math.pow(v, 1.6);
    let x = RX * (1 - v);
    let y = EDGE_Y + (RIDGE_Y - EDGE_Y) * c;
    let z = s * RZ;
    const k = Math.pow(Math.max(0, (Math.abs(s) - 0.5) / 0.5), 2.2) * Math.pow(1 - v, 2);
    y += 0.34 * k; z += Math.sign(s) * 0.1 * k; x += 0.06 * k;
    if (withSag) {
      const f = (((z + RZ) / RSP) % 1 + 1) % 1;
      const env = Math.pow(Math.sin(Math.PI * Math.min(1, v * 1.05)), 0.6);
      y -= 0.06 * Math.pow(Math.sin(Math.PI * f), 1.5) * env;
      y += 0.008 * Math.sin(s * 37 + v * 11) * env + 0.006 * Math.sin(s * 71 - v * 23) * env * Math.abs(s);
    }
    out.set(x * side, y, z);
    return out;
  }
  const tmp = new V3();
  const wallTop = (x, z) => roofP(clamp01((z / RZ + 1) / 2), clamp01(1 - Math.abs(x) / RX), 1, tmp).y - 0.05;

  // ───────────── 帆布：屋面 + 四面墙（合成一个网格） ─────────────
  const canvasParts = [];
  for (const side of [1, -1]) {
    canvasParts.push(grid(64, 34, (u, v, p) => roofP(u, v, side, p),
      (u, v) => [u * RZ * 2 / 1.6, v * 1.95 / 1.6], () => 1));
  }
  // 墙面的鼓胀与竖褶；底边外翻压在雪里
  const wallBulge = (u, v, ph) => 0.045 * Math.sin(Math.PI * u) * Math.sin(Math.PI * Math.min(1, v * 1.08))
    + 0.018 * Math.sin(u * 23 + ph) * (1 - 0.6 * v) * Math.sin(Math.PI * u)
    + 0.07 * (1 - sstep(0, 0.1, v));
  const wallShade = (y) => 0.72 + 0.28 * sstep(0.0, 0.5, y);
  // 后墙
  canvasParts.push(grid(40, 16, (u, v, p) => {
    const z = lerp(-WZ, WZ, u), top = wallTop(-WX, z);
    p.set(-WX - wallBulge(u, v, 1.3), v * top - 0.02, z);
  }, (u, v, p) => [p.z / 1.6, p.y / 1.6], (u, v, p) => wallShade(p.y)));
  // 两侧山墙（五边形，顶边贴着屋面）
  for (const sz of [1, -1]) {
    canvasParts.push(grid(32, 22, (u, v, p) => {
      const x = lerp(-WX, WX, u), top = wallTop(x, WZ * sz);
      p.set(x, v * top - 0.02, sz * (WZ + wallBulge(u, v, 2.1 + sz)));
    }, (u, v, p) => [p.x / 1.6, p.y / 1.6], (u, v, p) => wallShade(p.y)));
  }
  // 前墙（帐口两侧）
  for (const sz of [1, -1]) {
    canvasParts.push(grid(14, 16, (u, v, p) => {
      const z = sz * lerp(DOOR, WZ, u), top = wallTop(WX, z);
      p.set(WX + wallBulge(u, v, 0.7 + sz) * 0.8, v * top - 0.02, z);
    }, (u, v, p) => [p.z / 1.6, p.y / 1.6], (u, v, p) => wallShade(p.y)));
  }
  mesh(merge(canvasParts), matCanvas);

  // ───────────── 门帘：向两侧收拢，用金绳系住 ─────────────
  const TIE_V = 0.5, TOP_Y = 2.08;
  function curtainP(u, v, sz, out) {
    let w;
    if (v < TIE_V) { const a = v / TIE_V; w = 0.07 + 0.5 * Math.pow(1 - a, 1.25); }
    else { const a = (v - TIE_V) / (1 - TIE_V); w = 0.07 + 0.17 * Math.pow(a, 0.75); }
    const amp = 0.075 * Math.sqrt(Math.max(0, 1 - Math.pow(w / 0.62, 2))) + 0.008;
    const nF = 5;
    const y = Math.max(0.01, TOP_Y - v * TOP_Y);
    const ph = u * Math.PI * nF;
    const bundle = Math.exp(-Math.pow((v - TIE_V) / 0.12, 2));
    let x = WX + 0.16 + amp * Math.sin(ph) + 0.05 * bundle + 0.1 * sstep(0.8, 1, v);
    let z = sz * (DOOR + 0.02 - u * w + amp * 0.35 * Math.cos(ph));
    out.set(x, y, z);
    return out;
  }
  const curtainParts = [];
  const trimParts = [];
  for (const sz of [1, -1]) {
    curtainParts.push(grid(26, 40, (u, v, p) => curtainP(u, v, sz, p), (u, v) => [u * 0.6, (1 - v) * 1.3]));
    const pts = []; for (let i = 0; i <= 24; i++) pts.push(curtainP(1, i / 24, sz, new V3()));
    trimParts.push(tube(pts, 0.014, 5, 60));
    const ptsTop = []; for (let i = 0; i <= 8; i++) ptsTop.push(curtainP(i / 8, 0, sz, new V3()).add(new V3(0, -0.01, 0)));
    trimParts.push(tube(ptsTop, 0.016, 5, 16));
    // 系绳：绕收拢处一圈，再连到门柱
    const tieC = curtainP(0.5, TIE_V, sz, new V3());
    trimParts.push(xf(new THREE.TorusGeometry(0.085, 0.017, 6, 16), [tieC.x - 0.01, tieC.y, tieC.z], [Math.PI / 2, 0, 0], [0.75, 1, 1]));
    trimParts.push(xf(new THREE.TorusGeometry(0.085, 0.014, 6, 16), [tieC.x - 0.01, tieC.y - 0.05, tieC.z], [Math.PI / 2, 0, 0], [0.8, 1.05, 1]));
    trimParts.push(tube([new V3(tieC.x + 0.06, tieC.y - 0.02, tieC.z), new V3(tieC.x + 0.1, tieC.y - 0.12, tieC.z + sz * 0.02), new V3(tieC.x + 0.1, tieC.y - 0.24, tieC.z + sz * 0.03)], 0.009, 4, 10));
  }
  mesh(merge(curtainParts), matCurtain);
  mesh(merge(trimParts), matCord);
  // 系绳流苏（红）
  {
    const tg = merge([
      xf(new THREE.ConeGeometry(0.045, 0.16, 10, 1, true), [0, -0.08, 0], [Math.PI, 0, 0]),
      xf(new THREE.SphereGeometry(0.025, 8, 6), [0, 0, 0]),
    ]);
    const ms = [1, -1].map((sz) => { const c = curtainP(0.5, TIE_V, sz, new V3()); return mat4([c.x + 0.1, c.y - 0.27, c.z + sz * 0.03]); });
    group.add(instanced(tg, matRed, ms));
  }

  // ───────────── 帐檐垂幔 ─────────────
  {
    const g = grid(80, 4, (u, v, p) => {
      roofP(lerp(0.015, 0.985, u), 0, 1, p, false);
      p.x += 0.012 + 0.012 * Math.sin(u * 140) * v;
      p.y -= 0.02 + v * 0.22;
    }, (u, v) => [u * 15, 1 - v]);
    mesh(g, matValance);
  }

  // ───────────── 木骨架（合成一个网格） ─────────────
  const wood = [];
  const box = (sx, sy, sz, p, r) => xf(new THREE.BoxGeometry(sx, sy, sz), p, r);
  const beam = (a, b, t) => { const m = between(a, b, 1); const g = new THREE.BoxGeometry(t, 1, t); g.applyMatrix4(m); return g; };
  // 立柱：门柱、前后角柱
  const postX = WX + 0.07;
  for (const [x, z, h] of [[postX, DOOR + 0.04, 2.05], [postX, -DOOR - 0.04, 2.05], [postX, 1.8, 2.05], [postX, -1.8, 2.05], [-postX, 1.8, 2.05], [-postX, -1.8, 2.05]]) {
    wood.push(box(0.12, h, 0.12, [x, h / 2, z]));
  }
  // 檐枋（前后）、山面横梁、脊檩
  wood.push(box(0.13, 0.14, 3.95, [WX + 0.09, 2.1, 0]));
  wood.push(box(0.13, 0.14, 3.95, [-WX - 0.09, 2.1, 0]));
  for (const sz of [1, -1]) {
    wood.push(box(2.62, 0.12, 0.11, [0, 2.1, sz * 1.84]));
    wood.push(box(0.11, 1.2, 0.1, [0, 2.75, sz * 1.84]));          // 山面瓜柱
    for (const sx of [1, -1]) wood.push(beam(new V3(sx * 0.72, 2.14, sz * 1.84), new V3(0, 2.82, sz * 1.84), 0.075)); // 斜撑
  }
  wood.push(box(0.13, 0.14, 3.9, [0, RIDGE_Y + 0.05, 0]));
  // 脊檩两头卷起的鸱尾
  for (const sz of [1, -1]) {
    const P = (x, y, z) => new V3(x, y, z * sz);
    wood.push(tube([P(0, RIDGE_Y + 0.05, 1.86), P(0, RIDGE_Y + 0.07, 2.04), P(0, RIDGE_Y + 0.15, 2.18), P(0, RIDGE_Y + 0.29, 2.23), P(0, RIDGE_Y + 0.38, 2.16), P(0, RIDGE_Y + 0.35, 2.08)],
      (t) => lerp(0.075, 0.03, t), 8, 30));
  }
  // 屋面封边：前后檐口压条、两侧博风（沿屋面曲线）
  for (const side of [1, -1]) {
    const pts = []; for (let i = 0; i <= 30; i++) pts.push(roofP(i / 30, 0, side, new V3(), false).add(new V3(0, -0.01, 0)));
    wood.push(tube(pts, 0.04, 6, 90));
  }
  for (const u of [0, 1]) {
    const pts = [];
    for (let i = 0; i <= 14; i++) pts.push(roofP(u, i / 14, 1, new V3(), false));
    for (let i = 13; i >= 0; i--) pts.push(roofP(u, i / 14, -1, new V3(), false));
    wood.push(tube(pts, 0.042, 6, 90));
  }
  // 四角翘角（向外向上卷）
  const hornTips = [];
  for (const side of [1, -1]) for (const u of [0, 1]) {
    const sz = u ? 1 : -1;
    const a = roofP(u, 0.12, side, new V3(), false), b = roofP(u, 0, side, new V3(), false);
    const o = new V3(side * 0.55, 0, sz * 0.85).normalize();
    const p2 = b.clone().addScaledVector(o, 0.13).add(new V3(0, 0.06, 0));
    const p3 = b.clone().addScaledVector(o, 0.22).add(new V3(0, 0.2, 0));
    const p4 = b.clone().addScaledVector(o, 0.18).add(new V3(0, 0.3, 0));
    wood.push(tube([a, b, p2, p3, p4], (t) => lerp(0.055, 0.02, t), 7, 26));
    hornTips.push(p2.clone().addScaledVector(o, 0.04));
  }
  // 雀替（门柱、角柱顶部的弧形托木）
  const bracketShape = new THREE.Shape();
  bracketShape.moveTo(0, 0); bracketShape.lineTo(0.34, 0); bracketShape.lineTo(0.34, -0.035);
  bracketShape.bezierCurveTo(0.2, -0.04, 0.12, -0.08, 0.07, -0.2);
  bracketShape.quadraticCurveTo(0.03, -0.26, 0, -0.26); bracketShape.closePath();
  const bracketGeo = new THREE.ExtrudeGeometry(bracketShape, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 1, curveSegments: 6 });
  bracketGeo.translate(0, 0, -0.03);
  const addBracket = (x, y, z, dirZ) => { const g = bracketGeo.clone(); g.rotateY(dirZ > 0 ? -Math.PI / 2 : Math.PI / 2); g.translate(x, y, z); wood.push(g); };
  for (const sz of [1, -1]) {
    addBracket(postX, 2.03, sz * (DOOR + 0.1), -sz);  // 门柱朝门洞一侧
    addBracket(postX, 2.03, sz * (1.8 - 0.06), -sz);  // 角柱
  }
  bracketGeo.dispose();
  // 地板：木板平台
  mesh(merge(wood), matWood);
  {
    const ms = [], cs = [];
    const n = 16, pw = (2 * WZ - 0.04) / n;
    for (let i = 0; i < n; i++) {
      const z = -WZ + 0.02 + pw * (i + 0.5);
      ms.push(mat4([0.02, 0.03 + rnd() * 0.006, z], [0, (rnd() - 0.5) * 0.01, 0], [2.3, 0.05, pw - 0.012]));
      const l = 0.75 + rnd() * 0.3; cs.push(new THREE.Color(l, l * 0.95, l * 0.9));
    }
    const im = instanced(new THREE.BoxGeometry(1, 1, 1), matWoodLight, ms);
    cs.forEach((c, i) => im.setColorAt(i, c));
    group.add(im);
  }
  // 柱础（铁箍石墩）
  {
    const ms = [];
    for (const [x, z] of [[postX, DOOR + 0.04], [postX, -DOOR - 0.04], [postX, 1.8], [postX, -1.8], [-postX, 1.8], [-postX, -1.8]]) ms.push(mat4([x, 0.06, z]));
    group.add(instanced(new THREE.CylinderGeometry(0.1, 0.12, 0.12, 10), matIron, ms));
  }

  // ───────────── 刻符铁甲板 ─────────────
  const plateShape = new THREE.Shape();
  {
    const w = 0.3, h = 0.43;
    plateShape.moveTo(-w + 0.07, h); plateShape.lineTo(w - 0.07, h); plateShape.lineTo(w, h - 0.08);
    plateShape.lineTo(w, -h + 0.2); plateShape.lineTo(0, -h); plateShape.lineTo(-w, -h + 0.2); plateShape.lineTo(-w, h - 0.08); plateShape.closePath();
  }
  const plateGeo = new THREE.ExtrudeGeometry(plateShape, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.014, bevelSegments: 2, curveSegments: 1 });
  {
    const p = plateGeo.attributes.position, uv = plateGeo.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + 0.3) / 0.6, (p.getY(i) + 0.43) / 0.86);
    plateGeo.rotateY(Math.PI / 2); // 正面朝 +X
  }
  const plateSpots = [[1.31, 0.84, 1.37], [1.31, 0.84, -1.37]];
  const PLATE_Y = 1.3;
  const plates = instanced(plateGeo, matPlate, plateSpots.map(([x, , z]) => mat4([x - 0.03, PLATE_Y, z])));
  group.add(plates);
  // 山墙上的圆护心镜
  const discGeo = (() => {
    const pts = [[0, 0.045], [0.12, 0.04], [0.23, 0.026], [0.26, 0.03], [0.29, 0.036], [0.305, 0.012], [0.3, -0.01], [0.0, -0.01]].map(([r, y]) => new THREE.Vector2(r, y));
    const g = new THREE.LatheGeometry(pts, 32);
    g.rotateX(Math.PI / 2); // 轴朝 +Z
    const p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 0.62 + 0.5, p.getY(i) / 0.62 + 0.5);
    return g;
  })();
  const DISC_Y = 1.5;
  group.add(instanced(discGeo, matDisc, [mat4([0.0, DISC_Y, WZ + 0.12]), mat4([0.0, DISC_Y, -WZ - 0.12], [0, Math.PI, 0])]));
  // 铆钉
  {
    const g = new THREE.SphereGeometry(0.016, 6, 4, 0, Math.PI * 2, 0, Math.PI / 2);
    g.rotateZ(-Math.PI / 2);
    const ms = [];
    const local = [[-0.22, 0.36], [0.22, 0.36], [-0.25, 0.1], [0.25, 0.1], [-0.25, -0.15], [0.25, -0.15], [-0.12, -0.33], [0.12, -0.33]];
    for (const [x, , z] of plateSpots) for (const [a, b] of local) ms.push(mat4([x + 0.012, PLATE_Y + b, z - a]));
    for (const sz of [1, -1]) for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.39;
      const m = mat4([Math.cos(a) * 0.255, DISC_Y + Math.sin(a) * 0.255, sz * (WZ + 0.12 + 0.03)], [0, sz > 0 ? -Math.PI / 2 : Math.PI / 2, 0]);
      ms.push(m);
    }
    group.add(instanced(g, matGold, ms));
  }
  // 挂甲板的铁链
  {
    const link = new THREE.TorusGeometry(0.02, 0.0055, 4, 8);
    const ms = [];
    const chain = (x, y0, y1, z, plane) => {
      const n = Math.round((y0 - y1) / 0.032);
      for (let i = 0; i < n; i++) {
        const y = y0 - i * 0.032 - 0.016;
        ms.push(mat4([x, y, z], plane === 'x' ? [0, (i % 2) * Math.PI / 2, Math.PI / 2] : [0, (i % 2) * Math.PI / 2 + Math.PI / 2, Math.PI / 2]));
      }
    };
    for (const [x, , z] of plateSpots) { chain(x - 0.01, 2.04, PLATE_Y + 0.43, z - 0.18, 'x'); chain(x - 0.01, 2.04, PLATE_Y + 0.43, z + 0.18, 'x'); }
    for (const sz of [1, -1]) chain(0, 2.04, DISC_Y + 0.3, sz * (WZ + 0.13), 'z');
    group.add(instanced(link, matIron, ms));
  }

  // ───────────── 马灯（门口一盏、帐内一盏） ─────────────
  const lampParts = (() => {
    const metal = merge([
      xf(new THREE.TorusGeometry(0.075, 0.005, 4, 14, Math.PI), [0, -0.075, 0], [0, 0, 0]),
      xf(new THREE.CylinderGeometry(0.03, 0.075, 0.05, 12), [0, -0.165, 0]),
      xf(new THREE.CylinderGeometry(0.02, 0.025, 0.04, 8), [0, -0.13, 0]),
      xf(new THREE.TorusGeometry(0.07, 0.005, 4, 16), [0, -0.255, 0], [Math.PI / 2, 0, 0]),
      ...[0, 1, 2, 3].map((i) => { const a = i * Math.PI / 2 + Math.PI / 4; return xf(new THREE.CylinderGeometry(0.004, 0.004, 0.18, 4), [Math.cos(a) * 0.072, -0.275, Math.sin(a) * 0.072]); }),
      xf(new THREE.CylinderGeometry(0.08, 0.085, 0.065, 14), [0, -0.395, 0]),
      xf(new THREE.TorusGeometry(0.083, 0.008, 4, 16), [0, -0.365, 0], [Math.PI / 2, 0, 0]),
    ]);
    const glass = new THREE.LatheGeometry([[0.03, 0], [0.058, 0.03], [0.066, 0.08], [0.058, 0.13], [0.03, 0.17]].map(([r, y]) => new THREE.Vector2(r, y)), 14);
    glass.translate(0, -0.36, 0);
    const flame = new THREE.SphereGeometry(0.02, 8, 6); flame.scale(1, 1.9, 1); flame.translate(0, -0.29, 0);
    return { metal, glass, flame };
  })();
  function makeLamp(pos, intensity, dist) {
    const g = new THREE.Group();
    g.position.copy(pos);
    g.add(new THREE.Mesh(lampParts.metal, matLampMetal));
    g.add(new THREE.Mesh(lampParts.glass, matGlass));
    const fl = new THREE.Mesh(lampParts.flame, matFlame); g.add(fl);
    const light = new THREE.PointLight('#ffb05a', intensity, dist, 2);
    light.position.set(0, -0.28, 0);
    light.castShadow = false;
    g.add(light);
    group.add(g);
    return { g, fl, light, base: intensity };
  }
  // 门口马灯挂在檐枋外侧的铁钩上
  const lampA = makeLamp(new V3(WX + 0.2, 2.02, DOOR + 0.05), 3, 6);
  {
    const hook = merge([
      xf(new THREE.CylinderGeometry(0.008, 0.008, 0.1, 5), [WX + 0.2, 2.07, DOOR + 0.05]),
      xf(new THREE.CylinderGeometry(0.008, 0.008, 0.07, 5), [WX + 0.17, 2.11, DOOR + 0.05], [0, 0, Math.PI / 2]),
      // 帐内马灯的吊绳（拴在屋面椽子上）
      xf(new THREE.CylinderGeometry(0.006, 0.006, 0.5, 4), [0.72, 2.18, 0.22]),
    ]);
    mesh(hook, matIron);
  }
  const lampB = makeLamp(new V3(0.72, 1.94, 0.22), 2.6, 5);

  // ───────────── 衣架与大衣、羽绒服 ─────────────
  // 衣物：截面椭圆沿身长扫出，带肩、腰、下摆外扩与竖褶；袖子用管子；挂钩上色区分
  function garment({ len, prof, fold, puff, belt, hood }) {
    const at = (h) => {
      for (let i = 0; i < prof.length - 1; i++) {
        const [h0, a0, b0] = prof[i], [h1, a1, b1] = prof[i + 1];
        if (h <= h1) { const t = (h - h0) / (h1 - h0); return [lerp(a0, a1, t), lerp(b0, b1, t)]; }
      }
      const l = prof[prof.length - 1]; return [l[1], l[2]];
    };
    const body = grid(18, 26, (u, v, p) => {
      const th = u * Math.PI * 2, h = v * len;
      let [a, b] = at(h);
      let m = 1 + fold * Math.sin(th * 7 + h * 3) * sstep(0.35 * len, len, h);
      if (puff) m *= 1 + 0.085 * Math.abs(Math.sin(h * Math.PI / 0.11)) * sstep(0.06, 0.12, h);
      if (belt && Math.abs(h - belt) < 0.035) m *= 0.985;
      p.set(b * Math.cos(th) * m, -h, a * Math.sin(th) * m);
    }, null, (u, v) => {
      const h = v * len;
      if (belt && Math.abs(h - belt) < 0.03) return 0.28;
      return 1 - 0.18 * sstep(0.6 * len, len, h);
    });
    const parts = [body];
    const [as] = at(0.12);
    for (const sz of [1, -1]) {
      const sl = puff ? 0.58 : 0.66;
      const pts = [new V3(0, -0.09, sz * (as - 0.03)), new V3(0.015, -0.3, sz * (as + 0.035)), new V3(0.04, -sl, sz * (as + 0.025))];
      const sleeve = tube(pts, (t) => (puff ? 0.06 + 0.012 * Math.abs(Math.sin(t * 14)) : 0.052 + 0.012 * t), 8, 18);
      parts.push(paint(sleeve, 0.95));
    }
    if (hood) parts.push(paint(xf(new THREE.SphereGeometry(0.12, 10, 7, 0, Math.PI), [-0.07, -0.1, 0], [0, -Math.PI / 2, 0], [1, 1.05, 1.1]), 0.95));
    else parts.push(paint(xf(new THREE.TorusGeometry(0.075, 0.03, 6, 14), [0.005, -0.045, 0], [Math.PI / 2, 0, 0], [1, 1.5, 0.7]), 0.9)); // 翻领
    // 挂钩（深色）
    parts.push(paint(xf(new THREE.TorusGeometry(0.03, 0.005, 4, 10, Math.PI * 1.3), [0, 0.035, 0], [0, Math.PI / 2, 0]), 0.12, 0.12, 0.13));
    parts.push(paint(xf(new THREE.CylinderGeometry(0.005, 0.005, 0.05, 4), [0, 0.0, 0]), 0.12, 0.12, 0.13));
    return merge(parts);
  }
  const RAIL_X = -0.82, RAIL_Y = 1.66, RAIL_Z0 = -1.2, RAIL_Z1 = 0.12;
  {
    const rail = [];
    rail.push(xf(new THREE.CylinderGeometry(0.018, 0.018, RAIL_Z1 - RAIL_Z0 + 0.1, 8), [RAIL_X, RAIL_Y, (RAIL_Z0 + RAIL_Z1) / 2], [Math.PI / 2, 0, 0]));
    for (const z of [RAIL_Z0, RAIL_Z1]) {
      rail.push(xf(new THREE.CylinderGeometry(0.02, 0.022, RAIL_Y + 0.02, 8), [RAIL_X, RAIL_Y / 2 + 0.05, z]));
      rail.push(xf(new THREE.BoxGeometry(0.5, 0.035, 0.05), [RAIL_X, 0.07, z]));
      rail.push(xf(new THREE.SphereGeometry(0.03, 8, 6), [RAIL_X, RAIL_Y + 0.04, z]));
    }
    mesh(merge(rail), matIron);
  }
  const greatGeo = garment({ len: 1.04, prof: [[0, 0.05, 0.04], [0.04, 0.15, 0.08], [0.1, 0.22, 0.11], [0.45, 0.19, 0.1], [0.75, 0.24, 0.12], [1.04, 0.29, 0.135]], fold: 0.07, puff: false, belt: 0.46, hood: false });
  const downGeo = garment({ len: 0.74, prof: [[0, 0.06, 0.05], [0.05, 0.17, 0.1], [0.11, 0.25, 0.14], [0.5, 0.24, 0.14], [0.74, 0.23, 0.13]], fold: 0.02, puff: true, belt: 0, hood: true });
  const coatSpots = [
    { z: -0.98, type: 'g', yaw: 0.3, c: '#7a8262' },
    { z: -0.62, type: 'd', yaw: -0.2, c: '#c9ccc4' },
    { z: -0.26, type: 'g', yaw: 0.15, c: '#69757a' },
    { z: 0.02, type: 'd', yaw: -0.3, c: '#3f4a36' },
  ];
  const coatM = (s) => mat4([RAIL_X + 0.01, RAIL_Y - 0.035, s.z], [0, s.yaw, (rnd() - 0.5) * 0.04]);
  const gs = coatSpots.filter((s) => s.type === 'g'), ds = coatSpots.filter((s) => s.type === 'd');
  const gms = gs.map(coatM), dms = ds.map(coatM);
  group.add(instanced(greatGeo, matCoat, gms, gs.map((s) => s.c)));
  group.add(instanced(downGeo, matDown, dms, ds.map((s) => s.c)));
  // 大衣铜扣
  {
    const ms = [];
    gms.forEach((m) => {
      for (const h of [0.2, 0.32, 0.56, 0.68]) for (const zz of [-0.055, 0.055]) {
        ms.push(m.clone().multiply(mat4([0.112 + (h > 0.5 ? -0.006 : 0), -h, zz])));
      }
    });
    group.add(instanced(new THREE.SphereGeometry(0.012, 6, 4), matGold, ms));
  }

  // ───────────── 兵器架：长枪、短棍 ─────────────
  const RACK_X = -0.95, RACK_Z0 = 0.3, RACK_Z1 = 1.22;
  {
    const r = [];
    for (const z of [RACK_Z0, RACK_Z1]) {
      r.push(xf(new THREE.BoxGeometry(0.07, 1.34, 0.07), [RACK_X, 0.72, z]));
      r.push(xf(new THREE.BoxGeometry(0.5, 0.06, 0.08), [RACK_X + 0.12, 0.08, z]));
      r.push(beam(new V3(RACK_X + 0.36, 0.1, z), new V3(RACK_X + 0.03, 0.62, z), 0.05));
    }
    r.push(xf(new THREE.BoxGeometry(0.08, 0.07, RACK_Z1 - RACK_Z0 + 0.12), [RACK_X - 0.02, 1.26, (RACK_Z0 + RACK_Z1) / 2]));
    r.push(xf(new THREE.BoxGeometry(0.16, 0.05, RACK_Z1 - RACK_Z0 + 0.12), [RACK_X + 0.24, 0.36, (RACK_Z0 + RACK_Z1) / 2]));
    r.push(xf(new THREE.BoxGeometry(0.03, 0.07, RACK_Z1 - RACK_Z0 + 0.12), [RACK_X + 0.32, 0.4, (RACK_Z0 + RACK_Z1) / 2]));
    // 顶上一排铁环卡口
    for (let i = 0; i < 6; i++) r.push(xf(new THREE.TorusGeometry(0.03, 0.006, 4, 8), [RACK_X + 0.04, 1.3, RACK_Z0 + 0.08 + i * 0.152], [Math.PI / 2, 0, 0]));
    mesh(merge(r), matWood);
  }
  {
    const shafts = [], heads = [], tassels = [], caps = [];
    const UPV = new V3(0, 1, 0);
    for (let i = 0; i < 6; i++) {
      const z = RACK_Z0 + 0.08 + i * 0.152;
      const spear = i % 2 === 0;
      // 枪斜靠、略呈扇形，枪头落在帐檐下能看见的高度
      const top = spear ? 1.74 + (i === 2 ? 0.06 : 0) : 1.36 + (i === 5 ? 0.05 : 0);
      const fan = (i - 2.5) * 0.035;
      const a = new V3(RACK_X + 0.28, 0.08, z - fan * 2), b = new V3(RACK_X + 0.0, top, z + fan + (rnd() - 0.5) * 0.03);
      shafts.push(between(a, b, spear ? 0.016 : 0.021));
      const dir = new V3().subVectors(b, a).normalize();
      const q = new THREE.Quaternion().setFromUnitVectors(UPV, dir);
      caps.push(new THREE.Matrix4().compose(a.clone().addScaledVector(dir, 0.03), q, new V3(1, 1, 1)));
      if (spear) {
        heads.push(new THREE.Matrix4().compose(b.clone(), q, new V3(1, 1, 1)));
        tassels.push(new THREE.Matrix4().compose(b.clone().addScaledVector(dir, -0.02), q, new V3(1, 1, 1)));
      } else caps.push(new THREE.Matrix4().compose(b.clone().addScaledVector(dir, -0.03), q, new V3(1, 1, 1)));
    }
    group.add(instanced(new THREE.CylinderGeometry(1, 1, 1, 6), matWoodLight, shafts));
    // 枪头：菱形截面的叶形刃 + 枪口套
    const headGeo = merge([
      (() => { const g = new THREE.LatheGeometry([[0.0, 0.0], [0.022, 0.03], [0.03, 0.1], [0.018, 0.2], [0, 0.27]].map(([r, y]) => new THREE.Vector2(r, y)), 4); g.scale(1, 1, 0.3); g.translate(0, 0.04, 0); return g; })(),
      xf(new THREE.CylinderGeometry(0.02, 0.016, 0.07, 6), [0, 0.02, 0]),
    ]);
    group.add(instanced(headGeo, matBlade, heads));
    // 红缨
    const tg = new THREE.ConeGeometry(0.06, 0.17, 10, 1, true); tg.rotateX(Math.PI); tg.translate(0, -0.06, 0);
    group.add(instanced(tg, matRed, tassels));
    group.add(instanced(new THREE.CylinderGeometry(0.022, 0.022, 0.05, 6), matIron, caps));
  }

  // ───────────── 弹药箱 ─────────────
  const CL = 0.62, CH = 0.3, CD = 0.38;
  const crateSpots = [
    { p: [0.72, 0.05 + CH / 2, 1.44], ry: Math.PI / 2 + 0.05 },        // 帐内右前角，压在地板上
    { p: [0.7, 0.05 + CH * 1.5 + 0.005, 1.42], ry: Math.PI / 2 - 0.12 },
    { p: [0.82, 0.05 + CH / 2, 0.93], ry: 0.04 },                       // 门边一只
    { p: [1.36, CH / 2, -1.42], ry: Math.PI / 2 + 0.06 },                // 帐外左前
    { p: [1.35, CH * 1.5 + 0.005, -1.4], ry: Math.PI / 2 - 0.1 },
  ];
  {
    const ms = crateSpots.map((s) => mat4(s.p, [0, s.ry, 0], [CL, CH, CD]));
    group.add(instanced(new THREE.BoxGeometry(1, 1, 1), matCrate, ms));
    // 铁包角箍（每箱两道）+ 提手
    const band = [], handles = [];
    crateSpots.forEach((s) => {
      const m = mat4(s.p, [0, s.ry, 0]);
      for (const bx of [-0.21, 0.21]) band.push(m.clone().multiply(mat4([bx, 0, 0], [0, 0, 0], [0.035, CH + 0.012, CD + 0.012])));
      for (const sx of [-1, 1]) handles.push(m.clone().multiply(mat4([sx * (CL / 2 + 0.01), 0.04, 0], [0, Math.PI / 2, 0])));
    });
    group.add(instanced(new THREE.BoxGeometry(1, 1, 1), matIron, band));
    group.add(instanced(new THREE.TorusGeometry(0.045, 0.008, 4, 10, Math.PI), matIron, handles));
  }
  // 头盔（帐外箱顶上）
  {
    const helm = merge([
      new THREE.SphereGeometry(0.13, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2),
      xf(new THREE.TorusGeometry(0.15, 0.018, 5, 18), [0, 0.005, 0], [Math.PI / 2, 0, 0], [1, 1.15, 0.4]),
    ]);
    const m = mesh(helm, matHelmet);
    m.position.set(1.34, CH * 2 + 0.01, -1.28); m.rotation.set(0.1, 0.4, -0.12);
  }

  // ───────────── 睡袋卷与行军床 ─────────────
  {
    const bagGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.55, 16, 1);
    const bags = [
      { p: [0.7, 0.05 + CH * 2 + 0.13, 1.38], r: [Math.PI / 2, 0, 0.1], c: '#6d7550' },           // 箱顶横放
      { p: [0.73, 0.05 + CH * 2 + 0.13 + 0.22, 1.42], r: [Math.PI / 2, 0, -0.15], c: '#b0662e' }, // 叠一只橘色
      { p: [0.42, 0.05 + 0.29, 1.58], r: [0, 0, 0.04], c: '#3e4a5a' },                            // 靠墙立着
      { p: [-0.38, 0.53, 0.5], r: [Math.PI / 2, 0, 0], c: '#59633f' },                           // 行军床床头
      { p: [1.37, 0.12, 1.42], r: [Math.PI / 2, 0, 0.2], c: '#7f8566' },                          // 帐外地上
      { p: [1.37, 0.12 + 0.235, 1.4], r: [Math.PI / 2, 0, -0.15], c: '#4a5463' },
    ];
    const ms = bags.map((b) => mat4(b.p, b.r));
    group.add(instanced(bagGeo, [matBag, matBagEnd, matBagEnd], ms, bags.map((b) => b.c)));
    const straps = [];
    ms.forEach((m) => { for (const y of [-0.15, 0.15]) straps.push(m.clone().multiply(mat4([0, y, 0], [Math.PI / 2, 0, 0]))); });
    group.add(instanced(new THREE.TorusGeometry(0.123, 0.01, 4, 16), matCord, straps));
  }
  {
    // 行军床：两根边杆、交叉腿、下垂的帆布床面
    const CX0 = -0.56, CX1 = 0.46, CZ = 0.5, CW = 0.29, CY = 0.42; // 摆在门内左侧，当货展示
    const f = [];
    for (const sz of [-1, 1]) f.push(xf(new THREE.CylinderGeometry(0.016, 0.016, CX1 - CX0 + 0.08, 6), [(CX0 + CX1) / 2, CY, CZ + sz * CW], [0, 0, Math.PI / 2]));
    for (const x of [CX0 + 0.06, (CX0 + CX1) / 2, CX1 - 0.06]) {
      f.push(beam(new V3(x, 0.05, CZ - CW), new V3(x, CY, CZ + CW), 0.024));
      f.push(beam(new V3(x, 0.05, CZ + CW), new V3(x, CY, CZ - CW), 0.024));
    }
    mesh(merge(f), matIron);
    mesh(grid(16, 6, (u, v, p) => p.set(lerp(CX0, CX1, u), CY + 0.005 - 0.05 * Math.sin(Math.PI * v) * Math.pow(Math.sin(Math.PI * u), 0.3), lerp(CZ - CW, CZ + CW, v)), (u, v) => [u * 0.8, v * 0.4]), matCotCloth);
    // 叠好的毛毯
    const bl = mesh(new THREE.BoxGeometry(0.42, 0.1, 0.5), matBlanket);
    bl.position.set(0.2, CY + 0.03, CZ); bl.rotation.y = 0.08;
  }
  // 地毯
  {
    const rg = mesh(new THREE.PlaneGeometry(1.2, 1.5), matRug);
    rg.rotation.x = -Math.PI / 2; rg.position.set(0.05, 0.062, 0.1);
  }

  // ───────────── 拉绳与地钉 ─────────────
  {
    const ropes = [], stakes = [];
    const pairs = [];
    for (const sz of [1, -1]) {
      pairs.push([new V3(WX + 0.09, 2.08, sz * 1.97), new V3(1.56, 0.1, sz * 2.2)]);
      pairs.push([new V3(-WX - 0.09, 2.08, sz * 1.97), new V3(-1.5, 0.1, sz * 2.2)]);
      pairs.push([new V3(0, RIDGE_Y - 0.06, sz * 1.86), new V3(-0.15, 0.1, sz * 2.3)]);
    }
    for (const [a, b] of pairs) {
      ropes.push(between(a, b, 0.011));
      const d = new V3().subVectors(a, b).normalize();
      const q = new THREE.Quaternion().setFromUnitVectors(UP, new V3(-d.x * 0.5, 1, -d.z * 0.5).normalize());
      stakes.push(new THREE.Matrix4().compose(new V3(b.x, 0.08, b.z), q, new V3(1, 1, 1)));
    }
    group.add(instanced(new THREE.CylinderGeometry(1, 1, 1, 4), matRope, ropes));
    const sg = merge([new THREE.CylinderGeometry(0.022, 0.012, 0.3, 6), xf(new THREE.CylinderGeometry(0.035, 0.03, 0.03, 6), [0, 0.15, 0])]);
    group.add(instanced(sg, matWood, stakes));
  }

  // ───────────── 脊上小三角旗 ─────────────
  const pennantGeo = grid(10, 3, (u, v, p) => p.set(0, 0, 0), (u, v) => [u, v]);
  const pennant = mesh(pennantGeo, matPennant);
  pennant.position.set(0, RIDGE_Y + 0.3, 0.0);
  mesh(xf(new THREE.CylinderGeometry(0.012, 0.016, 0.34, 6), [0, RIDGE_Y + 0.27, 0]), matIron);
  mesh(xf(new THREE.SphereGeometry(0.026, 8, 6), [0, RIDGE_Y + 0.45, 0]), matGold);
  const flap = (t) => {
    const p = pennantGeo.attributes.position;
    let k = 0;
    for (let j = 0; j <= 3; j++) for (let i = 0; i <= 10; i++) {
      const u = i / 10, v = j / 3;
      const L = 0.5, H = 0.2 * (1 - u * 0.75);
      const fork = u > 0.75 ? Math.abs(v - 0.5) < 0.2 ? (u - 0.75) * 0.6 : 0 : 0; // 燕尾缺口
      p.setXYZ(k++, Math.sin(u * 5 - t * 4.5) * 0.045 * u + 0.01, 0.12 - (v - 0.5) * H - 0.06, -(u * L - fork * L * 0.4));
    }
    p.needsUpdate = true;
    pennantGeo.computeVertexNormals();
  };
  flap(0);

  // ───────────── 积雪（全部进 seasonSnow） ─────────────
  // 屋面积雪：沿屋面法线外推，椽间凹处更厚，靠脊和两侧变薄，边缘压回帆布下面藏起来
  for (const side of [1, -1]) {
    const N = new V3(), A = new V3(), B = new V3(), C = new V3();
    const g = grid(56, 24, (u, v, p) => {
      const uu = lerp(0.03, 0.97, u), vv = lerp(0.0, 0.985, v);
      roofP(uu, vv, side, p);
      roofP(uu + 0.01, vv, side, A); roofP(uu, Math.min(1, vv + 0.01), side, B);
      A.sub(p); B.sub(p); N.crossVectors(A, B).normalize(); if (N.y < 0) N.negate();
      const z = p.z, f = (((z + RZ) / RSP) % 1 + 1) % 1;
      const hollow = Math.pow(Math.sin(Math.PI * f), 2);
      let th = 0.045 + 0.05 * fbm(uu * 9 + side * 3, vv * 5) + 0.035 * hollow;
      th *= sstep(0.0, 0.07, uu) * sstep(1.0, 0.93, uu) * sstep(0.985, 0.82, vv) * (0.65 + 0.35 * sstep(0.0, 0.05, vv));
      th *= sstep(0.1, 0.32, 0.55 * hollow + 0.6 * fbm(uu * 6 + 11, vv * 3.5 + side)); // 压在椽子上的地方雪滑掉，露出帆布
      th += 0.02 * fbm(uu * 30, vv * 14) * th / 0.08;
      p.addScaledVector(N, th - 0.018);
      C.copy(p);
    }, (u, v) => [u, v]);
    faceToward(g, new V3(0, 1, 0));
    mesh(g, matSnow, snow);
  }
  // 软边雪条（脊上、梁头、箱顶、地面雪堆都用它）
  const loafGeo = (() => {
    const g = grid(14, 8, (u, v, p) => {
      const th = v * Math.PI;
      const end = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u * 2 - 1), 5)), 0.5);
      const n = 1 + 0.18 * (vnoise(u * 7, v * 4) - 0.5);
      p.set(u - 0.5, Math.sin(th) * end * n, Math.cos(th) * end * (0.9 + 0.1 * n));
    }, (u, v) => [u, v]);
    return faceToward(g, new V3(0, 1, 0));
  })();
  {
    const ms = [];
    const L = (p, ry, s, rz = 0) => ms.push(mat4(p, [0, ry, rz], s));
    // 脊檩、山面横梁顶上
    L([0, RIDGE_Y + 0.115, 0], Math.PI / 2, [3.7, 0.05, 0.075]);
    for (const sz of [1, -1]) L([0, 2.16, sz * 1.84], 0, [2.5, 0.035, 0.06]);
    // 甲板、护心镜顶边
    for (const [x, , z] of plateSpots) L([x - 0.02, PLATE_Y + 0.44, z], Math.PI / 2, [0.46, 0.035, 0.03]);
    // 箱顶（帐外那摞）
    L([1.35, CH * 2 + 0.01, -1.55], Math.PI / 2 - 0.1, [0.32, 0.05, 0.17]);
    L([1.36, 0.235 * 2 + 0.12, 1.4], -0.2, [0.4, 0.035, 0.08]);
    // 墙根雪堆：几团高低不一的雪包叠在一起，避免一整条香肠
    const drift = (cx, cz, ry, len, h, w, n) => {
      const ca = Math.cos(ry), sa = Math.sin(ry);
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n - 0.5 + (rnd() - 0.5) * 0.12 / n;
        const l = len / n * (1.5 + rnd() * 0.7), hh = h * (0.55 + rnd() * 0.6), ww = w * (0.7 + rnd() * 0.5);
        const along = t * len, off = (rnd() - 0.3) * w * 0.35;
        L([cx + ca * along + sa * off, -0.01, cz - sa * along + ca * off], ry + (rnd() - 0.5) * 0.2, [l, hh, ww]);
      }
    };
    drift(-WX - 0.08, 0, Math.PI / 2, 3.8, 0.17, 0.3, 5);
    for (const sz of [1, -1]) {
      drift(0.0, sz * (WZ + 0.1), 0, 2.6, 0.17, 0.42, 4);
      drift(WX + 0.1, sz * 1.36, Math.PI / 2, 0.9, 0.12, 0.24, 2);
      L([WX + 0.28, -0.01, sz * (DOOR + 0.1)], Math.PI / 2 + sz * 0.4, [0.42, 0.08, 0.22]); // 门帘底下
    }
    // 地钉周围的小雪包
    for (const sz of [1, -1]) {
      L([1.5, 0, sz * 2.17], 0.3, [0.2, 0.06, 0.11]);
      L([-1.47, 0, sz * 2.17], -0.5, [0.2, 0.06, 0.11]);
      L([-0.15, 0, sz * 2.29], 1.2, [0.26, 0.06, 0.13]);
    }
    // 翘角上的雪
    for (const tip of hornTips) L([tip.x * 0.97, tip.y - 0.01, tip.z * 0.97], Math.atan2(tip.x, tip.z), [0.18, 0.035, 0.05]);
    // 门帘收拢处窝着的一撮雪
    for (const sz of [1, -1]) { const c = curtainP(0.5, TIE_V - 0.04, sz, new V3()); L([c.x + 0.02, c.y + 0.03, c.z], Math.PI / 2, [0.14, 0.04, 0.06]); }
    snow.add(instanced(loafGeo, matSnow, ms));
    // 檐口冰凌
    const ig = new THREE.ConeGeometry(0.016, 1, 5, 1); ig.rotateX(Math.PI); ig.translate(0, -0.5, 0);
    const ims = [];
    for (let i = 0; i < 34; i++) {
      const u = 0.06 + 0.88 * (i + rnd() * 0.6) / 34;
      if (rnd() < 0.2) continue;
      const p = roofP(u, 0, 1, new V3(), false);
      const len = 0.05 + Math.pow(rnd(), 2) * 0.24;
      ims.push(mat4([p.x + 0.03, p.y - 0.035, p.z], [0, 0, (rnd() - 0.5) * 0.08], [0.6 + rnd() * 0.8, len, 0.6 + rnd() * 0.8]));
    }
    snow.add(instanced(ig, matIce, ims));
  }

  // ───────────── 玄甲展示架（帐内正对门口） ─────────────
  {
    const AX = 0.52, AZ = -0.6, AY = 0.05;
    const root = new THREE.Group();
    root.position.set(AX, AY, AZ); root.rotation.y = 0.2;
    group.add(root);
    // 木架：立杆、肩横木、十字底座
    root.add(new THREE.Mesh(merge([
      xf(new THREE.CylinderGeometry(0.025, 0.03, 1.5, 8), [0, 0.75, 0]),
      xf(new THREE.BoxGeometry(0.06, 0.05, 0.5), [0, 1.42, 0]),
      xf(new THREE.BoxGeometry(0.5, 0.05, 0.07), [0, 0.03, 0]),
      xf(new THREE.BoxGeometry(0.07, 0.05, 0.5), [0, 0.03, 0]),
    ]), matWood));
    // 甲身：椭圆截面扫出，胸、腰收、甲裙外扩；腰部一圈束带
    const prof = [[0, 0.07, 0.06], [0.05, 0.2, 0.12], [0.12, 0.23, 0.14], [0.35, 0.2, 0.13], [0.45, 0.18, 0.12], [0.5, 0.21, 0.135], [0.78, 0.27, 0.16]];
    const at = (h) => { for (let i = 0; i < prof.length - 1; i++) { const [h0, a0, b0] = prof[i], [h1, a1, b1] = prof[i + 1]; if (h <= h1) { const t = (h - h0) / (h1 - h0); return [lerp(a0, a1, t), lerp(b0, b1, t)]; } } return [0.27, 0.16]; };
    const body = grid(22, 24, (u, v, p) => {
      const th = u * Math.PI * 2, h = v * 0.78;
      const [a, b] = at(h);
      // 甲裙分成前后左右四片，片缝处略收
      const split = h > 0.5 ? 1 - 0.06 * Math.pow(Math.abs(Math.cos(th * 2)), 12) : 1;
      p.set(b * Math.cos(th) * split, 1.42 - h, a * Math.sin(th) * split);
    }, (u, v) => [u * 4, (1 - v) * 3.2]);
    root.add(new THREE.Mesh(body, matLam));
    // 披膊（护肩）：两片弧形甲壳
    const shoulder = new THREE.SphereGeometry(0.13, 12, 6, 0, Math.PI * 2, 0, Math.PI * 0.42);
    for (const sz of [1, -1]) {
      const m = new THREE.Mesh(shoulder, matLam);
      m.position.set(0, 1.33, sz * 0.21); m.rotation.set(sz * 0.55, 0, 0); m.scale.set(1, 1.2, 1.1);
      root.add(m);
    }
    // 腰带（金扣）与护心镜（发光，跟外面甲板同一套符纹）
    root.add(new THREE.Mesh(xf(new THREE.TorusGeometry(1, 0.018, 4, 24), [0, 1.42 - 0.47, 0], [Math.PI / 2, 0, 0], [0.135, 0.19, 1]), matCord));
    const mirror = new THREE.Mesh(discGeo, matDisc);
    mirror.position.set(0.145, 1.2, 0); mirror.rotation.y = Math.PI / 2; mirror.scale.setScalar(0.3);
    root.add(mirror);
    // 兜鍪：半球盔、帽檐、顶上金缨管、红缨
    root.add(new THREE.Mesh(merge([
      xf(new THREE.SphereGeometry(0.11, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), [0, 1.5, 0], [0, 0, 0], [1, 1.12, 1]),
      xf(new THREE.CylinderGeometry(0.135, 0.12, 0.05, 16, 1, true), [0, 1.49, 0]),
    ]), matLam));
    root.add(new THREE.Mesh(merge([
      xf(new THREE.CylinderGeometry(0.008, 0.016, 0.1, 6), [0, 1.66, 0]),
      xf(new THREE.SphereGeometry(0.02, 8, 6), [0, 1.62, 0]),
    ]), matGold));
    root.add(new THREE.Mesh(xf(new THREE.ConeGeometry(0.05, 0.16, 10, 1, true), [0, 1.66, 0], [Math.PI, 0, 0]), matRed));
  }

  // ───────────── 檐角风铃 ─────────────
  const bellGeo = merge([
    new THREE.LatheGeometry([[0.0, 0.0], [0.016, -0.005], [0.024, -0.03], [0.034, -0.07], [0.03, -0.072]].map(([r, y]) => new THREE.Vector2(r, y)), 10),
    xf(new THREE.CylinderGeometry(0.003, 0.003, 0.1, 4), [0, 0.05, 0]),
  ]);
  const bells = instanced(bellGeo, matGold, hornTips.map((p) => mat4([p.x, p.y - 0.1, p.z])));
  group.add(bells);

  // 全部网格：不让小件投影
  group.traverse((o) => { if (o.isMesh) o.frustumCulled = true; });

  const bellM = new THREE.Matrix4();
  return {
    group,
    tick(t, dt) {
      // 符纹呼吸
      const breath = 0.5 + 0.5 * Math.sin(t * 1.6);
      matPlate.emissiveIntensity = 1.7 + 0.8 * breath;
      matDisc.emissiveIntensity = 1.7 + 0.8 * (0.5 + 0.5 * Math.sin(t * 1.6 + 1.3));
      // 马灯摆动、火苗跳动
      lampA.g.rotation.z = 0.05 * Math.sin(t * 1.3);
      lampA.g.rotation.x = 0.04 * Math.sin(t * 0.9 + 1.2);
      lampB.g.rotation.z = 0.02 * Math.sin(t * 0.8 + 2);
      for (const L of [lampA, lampB]) {
        const fl = 0.9 + 0.1 * Math.sin(t * 17 + L.base) + 0.06 * Math.sin(t * 29.7);
        L.fl.scale.set(1, fl, 1);
        L.light.intensity = L.base * (0.92 + 0.08 * fl);
      }
      // 风铃轻晃
      hornTips.forEach((p, i) => {
        bellM.compose(P3.set(p.x, p.y - 0.1 + 0.1, p.z), Q.setFromEuler(E.set(0.15 * Math.sin(t * 2.1 + i), 0, 0.15 * Math.sin(t * 1.7 + i * 2))), S3.set(1, 1, 1));
        bellM.multiply(M4.makeTranslation(0, -0.1, 0));
        bells.setMatrixAt(i, bellM);
      });
      bells.instanceMatrix.needsUpdate = true;
      // 小旗飘
      flap(t);
    },
    dispose() {
      for (const t of textures) t.dispose();
      lampParts.metal.dispose(); lampParts.glass.dispose(); lampParts.flame.dispose();
    },
  };
}
