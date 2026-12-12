// 卷起来的远方：路的尽头，大地像地毯一样往上卷起来，铺满田野、树林、河湖、橙色屋顶的小镇，一眼看不完。
// 远方是一张在画布上「画」出来的大地图（拼布田、树林、小镇、河、湖），贴在一块往上弯的大曲面上，
// 跟着行驶滚动（和地面一起往后退），越远越融进天色。四季各画一张：冬天是雪原、冰湖、白屋顶的小镇。

const TILE = 1400;        // 一张大地图代表的米数

function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// 各季节的画板
const PALETTES = {
  spring: { fields: ['#5aa52a', '#7cc03a', '#a6d148', '#4c8f24', '#c9d65a', '#8fbf3c'], forest: ['#2f6a22', '#3d7d2a', '#245a1e'], hedge: '#3a6e24', road: '#e8dcb0', water: ['#2f6fd6', '#5a94ea'], roof: ['#d2602a', '#e0773a', '#b84e22', '#ef8a44'], wall: '#f2ead8', snow: 0 },
  summer: { fields: ['#9cbf3a', '#c9c44a', '#e0c85a', '#7fae32', '#d8b04a', '#b4c63e'], forest: ['#2e6420', '#3f7426', '#25561c'], hedge: '#4a7024', road: '#f0e0b0', water: ['#2a66d8', '#4f8ef0'], roof: ['#d8582a', '#e8703a', '#c04a22', '#f08844'], wall: '#f6ecd8', snow: 0 },
  autumn: { fields: ['#c99a3a', '#d8b04a', '#b07a2a', '#e0c070', '#9a8a3a', '#c4683a'], forest: ['#a04a22', '#c46a2a', '#6a5a22'], hedge: '#7a5a28', road: '#f0e0b8', water: ['#2a5ec8', '#4a82e0'], roof: ['#c0502a', '#d8683a', '#a84422', '#e07a44'], wall: '#f0e4d0', snow: 0 },
  winter: { fields: ['#f4f6fc', '#e8eefa', '#dfe7f8', '#f8f8fc', '#e2e8f6', '#ecf0fa'], forest: ['#2c4a5a', '#36586a', '#22404e'], hedge: '#b8c4e2', road: '#c8d0ea', water: ['#a8c8f0', '#c8dcf6'], roof: ['#f6f8fc', '#eef2fa', '#f2f4fa', '#e8eef8'], wall: '#d2683a', snow: 1 },
};

function paintLand(seasonKey, seed = 11) {
  const P = PALETTES[seasonKey] || PALETTES.winter;
  const houses = [], treesOut = [];
  const S = 2048, px = S / TILE;                     // 每米多少像素
  const c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d');
  const r = rng(seed);
  const pick = (a) => a[Math.floor(r() * a.length)];
  // 1. 拼布田：歪斜的格子，每块一个颜色，带犁沟条纹
  g.fillStyle = P.fields[0]; g.fillRect(0, 0, S, S);
  const cell = 70 * px;
  const n = Math.ceil(S / cell) + 1;
  const jx = [], jy = [];
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { jx.push(i * cell + (r() - 0.5) * cell * 0.7); jy.push(j * cell + (r() - 0.5) * cell * 0.7); }
  const P_ = (i, j) => [jx[j * (n + 1) + i], jy[j * (n + 1) + i]];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const q = [P_(i, j), P_(i + 1, j), P_(i + 1, j + 1), P_(i, j + 1)];
    const col = pick(P.fields);
    g.fillStyle = col;
    g.beginPath(); q.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill();
    // 犁沟 / 垄：同色深一点的平行线
    g.save(); g.clip();
    const ang = r() * Math.PI;
    g.strokeStyle = P.snow ? 'rgba(150,170,220,0.22)' : 'rgba(40,60,10,0.16)'; g.lineWidth = 1.6;
    const cx = (q[0][0] + q[2][0]) / 2, cy = (q[0][1] + q[2][1]) / 2;
    for (let k = -14; k <= 14; k++) { const o = k * 7; g.beginPath(); g.moveTo(cx + Math.cos(ang) * -200 - Math.sin(ang) * o, cy + Math.sin(ang) * -200 + Math.cos(ang) * o); g.lineTo(cx + Math.cos(ang) * 200 - Math.sin(ang) * o, cy + Math.sin(ang) * 200 + Math.cos(ang) * o); g.stroke(); }
    g.restore();
    // 田埂
    g.strokeStyle = P.hedge; g.lineWidth = 2.2;
    g.beginPath(); q.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.stroke();
  }
  // 2. 河：一条蜿蜒的宽带，外沿亮一圈
  const river = [];
  { let x = r() * S, y = 0, a = Math.PI / 2; while (y < S + 40) { river.push([x, y]); a += (r() - 0.5) * 0.5; a = Math.max(0.6, Math.min(2.5, a)); x += Math.cos(a) * 30; y += Math.sin(a) * 30; } }
  for (const [w, col] of [[30, P.water[1]], [22, P.water[0]]]) { g.strokeStyle = col; g.lineWidth = w; g.lineJoin = 'round'; g.beginPath(); river.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); }
  // 湖
  for (let k = 0; k < 3; k++) {
    const x = r() * S, y = r() * S, R = 40 + r() * 70;
    g.fillStyle = P.water[1]; g.beginPath(); g.ellipse(x, y, R * 1.4 + 6, R + 6, r() * 3, 0, Math.PI * 2); g.fill();
    g.fillStyle = P.water[0]; g.beginPath(); g.ellipse(x, y, R * 1.4, R, r() * 3, 0, Math.PI * 2); g.fill();
  }
  // 3. 树林：一团团深色圆点，亮面朝上
  for (let k = 0; k < 34; k++) {
    const x = r() * S, y = r() * S, R = 30 + r() * 90, m = 40 + Math.floor(r() * 120);
    for (let t = 0; t < m; t++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * R, tx = x + Math.cos(a) * d, ty = y + Math.sin(a) * d * 0.8, tr = 4 + r() * 5;
      const tc = pick(P.forest);
      treesOut.push([tx, ty, tr, tc]);
      g.fillStyle = tc; g.beginPath(); g.arc(tx, ty, tr, 0, Math.PI * 2); g.fill();
      g.fillStyle = P.snow ? 'rgba(240,245,255,0.75)' : 'rgba(255,255,200,0.18)'; g.beginPath(); g.arc(tx - tr * 0.25, ty - tr * 0.3, tr * 0.5, 0, Math.PI * 2); g.fill();
    }
  }
  // 4. 乡道：浅色细线连起小镇
  const towns = [];
  for (let k = 0; k < 9; k++) towns.push([r() * S, r() * S, 40 + r() * 80]);
  g.strokeStyle = P.road; g.lineWidth = 3;
  for (let k = 0; k < towns.length - 1; k++) { const [x0, y0] = towns[k], [x1, y1] = towns[k + 1]; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2 + (r() - 0.5) * 200, (y0 + y1) / 2 + (r() - 0.5) * 200, x1, y1); g.stroke(); }
  // 5. 小镇：几百个小屋顶挤在一起，每个都有亮面和阴影面
  for (const [x, y, R] of towns) {
    const m = Math.floor(R * 2.6);
    for (let t = 0; t < m; t++) {
      const a = r() * Math.PI * 2, d = Math.pow(r(), 0.7) * R;
      const hx = x + Math.cos(a) * d, hy = y + Math.sin(a) * d;
      const w = 5 + r() * 6, h = 4 + r() * 5, rot = Math.floor(r() * 4) * Math.PI / 2 + (r() - 0.5) * 0.3;
      const roofC = pick(P.roof);
      houses.push([hx, hy, w, h, rot, roofC]);
      g.save(); g.translate(hx, hy); g.rotate(rot);
      g.fillStyle = 'rgba(30,40,110,0.35)'; g.fillRect(-w / 2 + 2, -h / 2 + 2, w, h);   // 影子
      if (P.snow) { g.fillStyle = P.wall; g.fillRect(-w / 2, h / 2 - 1.6, w, 1.6); }        // 冬天：屋顶白，露出一截橙色墙
      g.fillStyle = roofC; g.fillRect(-w / 2, -h / 2, w, h);
      g.fillStyle = 'rgba(255,255,255,0.28)'; g.fillRect(-w / 2, -h / 2, w, h / 2);        // 向阳的半边屋顶
      g.restore();
    }
    // 镇中心一座钟楼
    g.fillStyle = P.wall; g.beginPath(); g.arc(x, y, 5, 0, Math.PI * 2); g.fill();
  }
  // 6. 冬天：田里的雪有起伏的蓝影
  if (P.snow) {
    for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(120,140,220,${0.05 + r() * 0.08})`; g.beginPath(); g.ellipse(r() * S, r() * S, 20 + r() * 60, 6 + r() * 14, r() * 3, 0, Math.PI * 2); g.fill(); }
  }
  return { canvas: c, houses, trees: treesOut, wall: P.wall, snow: P.snow, S, px };
}

export function createFarLand(THREE, { scene, small }) {
  let land = paintLand('winter');
  const tex = new THREE.CanvasTexture(land.canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  let seasonKey = 'winter';
  const U = {
    uMap: { value: tex }, uScroll: { value: 0 }, uTile: { value: TILE }, uLight: { value: 1 }, uNight: { value: 0 },
    uHaze: { value: new THREE.Color('#8fb2f0') }, uSky: { value: new THREE.Color('#2348d8') }, uCurl: { value: 1 }, uSun: { value: new THREE.Color('#fff0d8') },
    uSunDir: { value: new THREE.Vector3(-0.42, 0.77, 0.48).normalize() },
  };
  const D0 = 150, D1 = 1250, HALFW = 1300;
  const geo = new THREE.PlaneGeometry(HALFW * 2, D1 - D0, small ? 70 : 120, small ? 60 : 100);
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, 0, -(D0 + D1) / 2);
  const mat = new THREE.ShaderMaterial({
    uniforms: U, fog: false, depthWrite: true,
    vertexShader: `
      uniform float uScroll, uTile, uCurl; uniform vec3 uSunDir;
      varying vec2 vUv; varying float vD; varying float vT; varying float vRise; varying float vLit;
      float rz(float x, float d) { float t = clamp((d - ${D0.toFixed(1)}) / ${(D1 - D0).toFixed(1)}, 0.0, 1.0); return (700.0 * pow(t, 3.0) + 120.0 * pow(abs(x) / ${HALFW.toFixed(1)}, 2.0) * t) * uCurl; }
      vec3 lp(float x, float d) { float r = rz(x, d); return vec3(x, r, -d + r * 0.18); }
      void main() {
        vec3 p = position;
        float d = -p.z;
        float t = clamp((d - ${D0.toFixed(1)}) / ${(D1 - D0).toFixed(1)}, 0.0, 1.0);
        // 往上卷：越远抬得越高，两边也往上兜，像一只碗把天地兜住
        float rise = (700.0 * pow(t, 3.0) + 120.0 * pow(abs(p.x) / ${HALFW.toFixed(1)}, 2.0) * t) * uCurl;
        p.y += rise - 2.0;
        // 卷起来以后往回收一点，免得画面上方一片地面
        p.z += rise * 0.18;
        vUv = vec2(position.x, -position.z + uScroll) / uTile;
        vD = d; vT = t; vRise = rise;
        // 卷起来的坡面有受光面、背光面（不然只是一块平的颜色）
        vec3 b0 = lp(p.x, d), nrm = normalize(cross(lp(position.x + 4.0, d) - b0, lp(position.x, d + 4.0) - b0));
        vLit = max(dot(nrm, uSunDir), 0.0);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: `
      uniform sampler2D uMap; uniform float uLight, uNight; uniform vec3 uHaze, uSky, uSun;
      varying vec2 vUv; varying float vD; varying float vT; varying float vRise; varying float vLit;
      float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main() {
        vec3 c = texture2D(uMap, vUv).rgb;
        // 光照：越往上卷的地方越正对太阳，亮一些；整体随白天黑夜明暗
        c *= (0.72 + 0.5 * vLit) * uLight;
        c = mix(c, c * uSun, 0.25);
        // 夜里：小镇的屋顶亮起点点灯火（只在橙色屋顶上）
        float roofy = step(0.45, c.r - c.b) * uNight;
        c += vec3(1.0, 0.62, 0.25) * roofy * step(0.82, h(floor(vUv * 4096.0))) * 1.6;
        // 空气透视：越远越融进天色；卷到最高处完全变成天
        float haze = smoothstep(120.0, 1300.0, vD) * 0.42;
        c = mix(c, uHaze, haze);
        c = mix(c, mix(uHaze, uSky, 0.35), smoothstep(0.72, 1.0, vT));
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -4;
  scene.add(mesh);

  // ---------- 立体的小镇和树林：就长在画好的屋顶、树点上，跟着大地一起卷起来 ----------
  const PU = Object.assign({}, U, {
    uAmb: { value: new THREE.Color('#6d7fd8') }, uSnowOn: { value: 1 }, uWall: { value: new THREE.Color('#f2ead8') },
  });
  const CURL = `
    uniform float uScroll, uTile, uCurl;
    float riseAt(float x, float d) {
      float t = clamp((d - ${D0.toFixed(1)}) / ${(D1 - D0).toFixed(1)}, 0.0, 1.0);
      return (700.0 * pow(t, 3.0) + 120.0 * pow(abs(x) / ${HALFW.toFixed(1)}, 2.0) * t) * uCurl;
    }
    vec3 landAt(float x, float d) { float r = riseAt(x, d); return vec3(x, r - 2.0, -d + r * 0.18); }
  `;
  const propVS = `
    attribute vec4 aP;     // 世界位置 x、沿路位置 s0、朝向、是否在画面范围
    attribute vec3 aS;     // 尺寸
    attribute vec3 aC;     // 颜色
    attribute float part;  // 0 墙 1 屋顶（树全是 1）
    ${CURL}
    varying vec3 vN; varying vec3 vCol; varying float vD; varying float vT; varying float vPart; varying float vUp;
    void main() {
      float d = ${D0.toFixed(1)} + mod(aP.y - uScroll - ${D0.toFixed(1)}, uTile);
      float vis = aP.w * step(d, ${(D1 - 6).toFixed(1)}) * step(d, ${(D0 + (D1 - D0) * 0.68).toFixed(1)});   // 卷得太陡的地方不放（会戳出边沿）
      vec3 base = landAt(aP.x, d);
      vec3 tx = normalize(landAt(aP.x + 2.0, d) - base);
      vec3 td = normalize(landAt(aP.x, d + 2.0) - base);
      vec3 up = normalize(cross(tx, td));
      float cr = cos(aP.z), sr = sin(aP.z);
      vec3 lp = position * aS * vis;
      lp.xz = vec2(cr * lp.x - sr * lp.z, sr * lp.x + cr * lp.z);
      vec3 ln = normal; ln.xz = vec2(cr * ln.x - sr * ln.z, sr * ln.x + cr * ln.z);
      vec3 p = base + tx * lp.x + up * lp.y - td * lp.z;
      vN = normalize(tx * ln.x + up * ln.y - td * ln.z);
      vUp = ln.y;
      vCol = aC; vD = d; vT = clamp((d - ${D0.toFixed(1)}) / ${(D1 - D0).toFixed(1)}, 0.0, 1.0); vPart = part;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    }`;
  const propFS = `
    uniform float uLight, uNight, uSnowOn; uniform vec3 uHaze, uSky, uSun, uSunDir, uAmb, uWall;
    varying vec3 vN; varying vec3 vCol; varying float vD; varying float vT; varying float vPart; varying float vUp;
    void main() {
      vec3 base = mix(uWall, vCol, vPart);
      // 树：冬天树冠顶上压雪
      base = mix(base, vec3(0.95, 0.97, 1.0), uSnowOn * step(0.5, vPart) * smoothstep(0.55, 0.9, vUp) * 0.7);
      float sun = max(dot(normalize(vN), uSunDir), 0.0);
      vec3 c = base * (uAmb * 0.75 + uSun * sun * 1.15) * uLight;
      float haze = smoothstep(120.0, 1300.0, vD) * 0.42;
      c = mix(c, uHaze, haze);
      c = mix(c, mix(uHaze, uSky, 0.35), smoothstep(0.72, 1.0, vT));
      gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`;
  const propMat = new THREE.ShaderMaterial({ uniforms: PU, vertexShader: propVS, fragmentShader: propFS, fog: false });
  const withPart = (g, v) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); g.setAttribute('part', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(v), 1)); return g; };
  const houseGeo = (() => {
    const wall = new THREE.BoxGeometry(1, 1, 1); wall.translate(0, 0.5 - 0.15, 0);
    const roof = new THREE.ConeGeometry(0.74, 0.55, 4, 1); roof.rotateY(Math.PI / 4); roof.translate(0, 0.85 + 0.275, 0);
    const a = withPart(wall, 0), b = withPart(roof, 1);
    const g = new THREE.BufferGeometry();
    for (const k of ['position', 'normal', 'part']) {
      const A = a.getAttribute(k), B = b.getAttribute(k);
      const arr = new Float32Array(A.array.length + B.array.length); arr.set(A.array); arr.set(B.array, A.array.length);
      g.setAttribute(k, new THREE.BufferAttribute(arr, A.itemSize));
    }
    return g;
  })();
  const treeGeo = withPart(new THREE.IcosahedronGeometry(1, 1).translate(0, 0.85, 0), 1);
  function instField(base, list, maxN) {
    const n = Math.min(list.length, maxN);
    const g = new THREE.InstancedBufferGeometry();
    for (const k of Object.keys(base.attributes)) g.setAttribute(k, base.getAttribute(k));
    const P = new Float32Array(maxN * 4), Sz = new Float32Array(maxN * 3), C = new Float32Array(maxN * 3);
    g.setAttribute('aP', new THREE.InstancedBufferAttribute(P, 4));
    g.setAttribute('aS', new THREE.InstancedBufferAttribute(Sz, 3));
    g.setAttribute('aC', new THREE.InstancedBufferAttribute(C, 3));
    g.instanceCount = n;
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    const m = new THREE.Mesh(g, propMat);
    m.frustumCulled = false;
    mesh.add(m);
    return { g, P, Sz, C, maxN, m };
  }
  const MAXH = small ? 2600 : 4400, MAXT = small ? 3600 : 7600;
  const housesI = instField(houseGeo, [], MAXH);
  const treesI = instField(treeGeo, [], MAXT);
  const col = new THREE.Color();
  function fill(F, list, make) {
    let n = 0;
    for (const it of list) {
      for (const k of [-1, 0]) {
        if (n >= F.maxN) break;
        const o = make(it, k);
        if (!o || Math.abs(o.x) > HALFW - 30) continue;
        F.P.set([o.x, o.s, o.rot, 1], n * 4); F.Sz.set(o.size, n * 3);
        col.set(o.color); F.C.set([col.r, col.g, col.b], n * 3);
        n++;
      }
    }
    F.g.instanceCount = n;
    for (const k of ['aP', 'aS', 'aC']) F.g.getAttribute(k).needsUpdate = true;
  }
  function rebuildProps() {
    const { S, px } = land;
    PU.uWall.value.set(land.wall); PU.uSnowOn.value = land.snow;
    fill(housesI, land.houses, ([hx, hy, w, h, rot, c], k) => ({ x: hx / px + k * TILE, s: (S - hy) / px, rot: rot, size: [w / px * 1.05, 4.5 + ((hx * 7.3 + hy) % 1) * 3.5 + w / px * 0.4, h / px * 1.05], color: c }));
    const step = small ? 2 : 1;
    fill(treesI, land.trees.filter((_, i) => i % step === 0), ([tx, ty, tr, c], k) => ({ x: tx / px + k * TILE, s: (S - ty) / px, rot: 0, size: land.snow ? [tr / px * 0.8, tr / px * 2.8, tr / px * 0.8] : [tr / px * 1.25, tr / px * 1.9, tr / px * 1.25], color: c }));
  }
  rebuildProps();

  return {
    /** ctx: { camera, heading, carS, season, dayAmt, tv, show } */
    update(ctx) {
      if (ctx.season !== seasonKey) {
        seasonKey = ctx.season;
        land = paintLand(seasonKey);
        tex.image = land.canvas;
        tex.needsUpdate = true;
        rebuildProps();
      }
      mesh.position.set(ctx.camera.position.x, 0, ctx.camera.position.z);
      mesh.rotation.y = -ctx.heading * 0.5;
      U.uScroll.value = ctx.carS % (TILE * 64);
      U.uLight.value = 0.12 + 0.88 * ctx.dayAmt;
      U.uNight.value = 1 - ctx.dayAmt;
      U.uHaze.value.copy(ctx.tv.fog);
      U.uSky.value.copy(ctx.tv.skyTop);
      U.uSun.value.copy(ctx.tv.moon);
      PU.uAmb.value.copy(ctx.tv.hemiSky);
      if (ctx.sunDir) PU.uSunDir.value.copy(ctx.sunDir);
      mesh.visible = (ctx.show ?? 1) > 0;
    },
  };
}
