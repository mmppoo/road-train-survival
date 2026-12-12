// 天工机巧阁（shop_scrap）：显像管脑袋的机关傀儡开的废铁铺子。
// 整座阁子用废铁拼成中式飞檐：屋面是锈车门板、引擎盖拼的波纹"瓦"，翘角是弯折钢管；
// 梁柱是铜管和工字钢，接口打铆钉；屋脊前方悬着一圈行星齿轮法阵（日轮、行星轮、外齿圈互相咬合反向转）；
// 柜台是车头改的厚重工作台，后面一摞旧显像管显示器发琥珀光，架上一排电子管。
// 坐标：地面 y=0，开口朝局部 +X，进深沿 X，宽沿 Z。积雪全部放在 seasonSnow 子组里。

// ---------- 小工具（不依赖 three） ----------
const rngOf = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
function hash2(i, j) { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); }
function vnoise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  return lerp(lerp(hash2(i, j), hash2(i + 1, j), ux), lerp(hash2(i, j + 1), hash2(i + 1, j + 1), ux), uy);
}

export function build(THREE, kit = {}) {
  const V3 = THREE.Vector3;
  const PI = Math.PI, TAU = Math.PI * 2;
  const rnd = rngOf(20261212);
  const group = new THREE.Group();
  group.name = 'stall_shop_scrap';
  const snowG = new THREE.Group();
  snowG.name = 'seasonSnow';
  group.add(snowG);
  const textures = [];
  const ticks = [];
  const weather = (m, o) => {
    if (kit && typeof kit.weatherMaterial === 'function') { try { kit.weatherMaterial(m, o); } catch (e) { /* 做旧失败就用原材质 */ } }
    return m;
  };

  // ---------- 程序贴图 ----------
  function canvasTex(w, h, draw, { repeat = null, srgb = true } = {}) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
    textures.push(t);
    return t;
  }

  // 环境反射：冷色夜空 + 一条暖色地平线，让黄铜、铜管有高光
  const envFaces = [0, 1, 2, 3, 4, 5].map((i) => {
    const c = document.createElement('canvas');
    c.width = c.height = 32;
    const g = c.getContext('2d');
    if (i === 2) { g.fillStyle = '#2c3b52'; g.fillRect(0, 0, 32, 32); }
    else if (i === 3) { g.fillStyle = '#2a2018'; g.fillRect(0, 0, 32, 32); }
    else {
      const gr = g.createLinearGradient(0, 0, 0, 32);
      gr.addColorStop(0, '#3e5170'); gr.addColorStop(0.46, '#6f7f96');
      gr.addColorStop(0.52, i === 0 ? '#ffc070' : '#c08a50'); gr.addColorStop(0.6, '#4a3626'); gr.addColorStop(1, '#221a14');
      g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
    }
    return c;
  });
  const env = new THREE.CubeTexture(envFaces);
  env.colorSpace = THREE.SRGBColorSpace;
  env.needsUpdate = true;
  textures.push(env);

  // 拼补铁皮：旧车门、引擎盖的褪色漆面，接缝、铆钉、往下淌的锈水
  const panelTex = canvasTex(512, 512, (g, W, H) => {
    const pal = ['#7d3e2c', '#456a6c', '#b4a27a', '#50555c', '#8c6a3a', '#6a2f24', '#5b6a4a', '#8f8678', '#3d5a72'];
    g.fillStyle = '#3a2a20'; g.fillRect(0, 0, W, H);
    let y = 0;
    while (y < H) {
      const h = Math.min(H - y, 70 + rnd() * 110);
      let x = 0;
      while (x < W) {
        const w = Math.min(W - x, 90 + rnd() * 200);
        const col = pal[Math.floor(rnd() * pal.length)];
        const gr = g.createLinearGradient(x, y, x + w * 0.3, y + h);
        gr.addColorStop(0, col); gr.addColorStop(1, shade(col, -0.25));
        g.fillStyle = gr; g.fillRect(x + 2, y + 2, w - 4, h - 4);
        // 车门压筋
        if (rnd() < 0.6) { g.strokeStyle = 'rgba(255,240,220,0.13)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 8, y + h * 0.35); g.lineTo(x + w - 8, y + h * 0.35); g.stroke(); g.strokeStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.moveTo(x + 8, y + h * 0.35 + 2); g.lineTo(x + w - 8, y + h * 0.35 + 2); g.stroke(); }
        // 掉漆露底
        for (let k = 0; k < 4; k++) { g.fillStyle = `rgba(${90 + rnd() * 40},${45 + rnd() * 20},${20},${0.35 + rnd() * 0.4})`; g.beginPath(); g.ellipse(x + rnd() * w, y + rnd() * h, 4 + rnd() * 18, 3 + rnd() * 10, rnd() * 3, 0, TAU); g.fill(); }
        // 接缝
        g.strokeStyle = 'rgba(10,6,4,0.9)'; g.lineWidth = 3; g.strokeRect(x + 1, y + 1, w - 2, h - 2);
        g.strokeStyle = 'rgba(255,230,200,0.12)'; g.lineWidth = 1; g.strokeRect(x + 4, y + 4, w - 8, h - 8);
        // 铆钉
        for (let rx = x + 9; rx < x + w - 6; rx += 15) for (const ry of [y + 8, y + h - 8]) {
          g.fillStyle = 'rgba(0,0,0,0.55)'; g.beginPath(); g.arc(rx + 0.8, ry + 0.8, 2.6, 0, TAU); g.fill();
          g.fillStyle = 'rgba(220,200,170,0.55)'; g.beginPath(); g.arc(rx, ry, 1.8, 0, TAU); g.fill();
        }
        x += w;
      }
      y += h;
    }
    // 锈水往下淌
    for (let i = 0; i < 70; i++) {
      const x = rnd() * W, y0 = rnd() * H, len = 30 + rnd() * 150, w = 1.5 + rnd() * 6;
      const gr = g.createLinearGradient(0, y0, 0, y0 + len);
      gr.addColorStop(0, 'rgba(120,52,18,0.6)'); gr.addColorStop(1, 'rgba(120,52,18,0)');
      g.fillStyle = gr; g.fillRect(x, y0, w, len);
    }
    // 细碎噪点
    for (let i = 0; i < 6000; i++) { const v = rnd(); g.fillStyle = v < 0.5 ? `rgba(0,0,0,${0.15 * rnd()})` : `rgba(255,230,200,${0.08 * rnd()})`; g.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 2, 1 + rnd() * 2); }
  }, { repeat: [1, 1] });

  function shade(hex, k) {
    const c = new THREE.Color(hex);
    c.multiplyScalar(1 + k);
    return '#' + c.getHexString();
  }

  // 花纹钢板（凹凸）
  const diamondTex = canvasTex(64, 64, (g) => {
    g.fillStyle = '#404040'; g.fillRect(0, 0, 64, 64);
    g.fillStyle = '#d0d0d0';
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      g.save(); g.translate(i * 16 + 8, j * 16 + 8); g.rotate((i + j) % 2 ? 0.8 : -0.8);
      g.beginPath(); g.ellipse(0, 0, 6, 1.6, 0, 0, TAU); g.fill(); g.restore();
    }
  }, { repeat: [14, 22], srgb: false });

  // 轮胎花纹（凹凸）
  const treadTex = canvasTex(128, 32, (g) => {
    g.fillStyle = '#e0e0e0'; g.fillRect(0, 0, 128, 32);
    g.fillStyle = '#202020';
    for (let i = 0; i < 16; i++) { g.save(); g.translate(i * 8, 0); g.beginPath(); g.moveTo(0, 6); g.lineTo(3, 16); g.lineTo(0, 26); g.lineTo(2, 26); g.lineTo(5, 16); g.lineTo(2, 6); g.fill(); g.restore(); }
    g.fillRect(0, 15, 128, 2);
  }, { repeat: [4, 1], srgb: false });

  // 旧木头柜台面
  const woodTex = canvasTex(256, 128, (g, W, H) => {
    g.fillStyle = '#4f321e'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 70; i++) {
      const y = rnd() * H, a = 1 + rnd() * 3;
      g.strokeStyle = rnd() < 0.5 ? `rgba(20,10,4,${0.25 + rnd() * 0.35})` : `rgba(140,96,60,${0.15 + rnd() * 0.2})`;
      g.lineWidth = 0.6 + rnd() * 1.6; g.beginPath(); g.moveTo(0, y);
      for (let x = 0; x <= W; x += 16) g.lineTo(x, y + Math.sin(x * 0.03 + i) * a);
      g.stroke();
    }
    for (let i = 0; i < 4; i++) { g.strokeStyle = 'rgba(10,5,2,0.8)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, (i + 0.5) * H / 4); g.lineTo(W, (i + 0.5) * H / 4); g.stroke(); }
    for (let i = 0; i < 12; i++) { g.fillStyle = 'rgba(15,8,3,0.5)'; g.beginPath(); g.ellipse(rnd() * W, rnd() * H, 6 + rnd() * 14, 2 + rnd() * 4, 0, 0, TAU); g.fill(); }
  }, { repeat: [1, 1] });

  // 洞洞板
  const pegTex = canvasTex(64, 64, (g) => {
    g.fillStyle = '#5a5f60'; g.fillRect(0, 0, 64, 64);
    g.fillStyle = '#101214';
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.beginPath(); g.arc(i * 16 + 8, j * 16 + 8, 2.6, 0, TAU); g.fill(); }
  }, { repeat: [6, 5] });

  // 窗纸：暖色、有水渍
  const paperTex = canvasTex(128, 128, (g, W, H) => {
    const gr = g.createRadialGradient(64, 70, 10, 64, 64, 90);
    gr.addColorStop(0, '#fff0cc'); gr.addColorStop(1, '#c98a44');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 14; i++) { g.fillStyle = `rgba(110,60,20,${0.08 + rnd() * 0.15})`; g.beginPath(); g.ellipse(rnd() * W, rnd() * H, 6 + rnd() * 20, 4 + rnd() * 14, rnd() * 3, 0, TAU); g.fill(); }
  });

  // 灯笼条纹
  const lanternTex = canvasTex(64, 64, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 64);
    gr.addColorStop(0, '#6a3010'); gr.addColorStop(0.5, '#ffd08a'); gr.addColorStop(1, '#6a3010');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    g.fillStyle = 'rgba(40,14,4,0.85)';
    for (let i = 0; i < 8; i++) g.fillRect(i * 8, 0, 1.6, 64);
  }, { repeat: [1, 1] });

  // 山花上的抽象符纹：同心圆、刻度、齿圈，没有任何文字
  const sigilTex = canvasTex(256, 256, (g) => {
    g.clearRect(0, 0, 256, 256);
    g.translate(128, 128);
    g.strokeStyle = 'rgba(255,190,90,0.95)'; g.lineWidth = 4;
    g.beginPath(); g.arc(0, 0, 118, 0, TAU); g.stroke();
    g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 100, 0, TAU); g.stroke();
    for (let i = 0; i < 48; i++) { const a = i / 48 * TAU, r0 = i % 4 ? 104 : 96; g.beginPath(); g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); g.lineTo(Math.cos(a) * 116, Math.sin(a) * 116); g.stroke(); }
    g.lineWidth = 3; g.beginPath();
    for (let i = 0; i <= 64; i++) { const a = i / 64 * TAU, r = i % 4 < 2 ? 70 : 80; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
    g.stroke();
    g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 44, 0, TAU); g.stroke();
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; g.beginPath(); g.moveTo(Math.cos(a) * 44, Math.sin(a) * 44); g.lineTo(Math.cos(a + PI / 6) * 70, Math.sin(a + PI / 6) * 70); g.stroke(); g.fillStyle = 'rgba(255,200,110,0.95)'; g.beginPath(); g.arc(Math.cos(a) * 58, Math.sin(a) * 58, 5, 0, TAU); g.fill(); }
    g.beginPath(); g.arc(0, 0, 14, 0, TAU); g.fill();
  });

  // 显像管屏幕：只有扫描线、波形、雷达圈、柱状谱、李萨如图形，没有字
  function screenTex(kind) {
    const tex = canvasTex(128, 96, (g, W, H) => {
      g.fillStyle = '#120802'; g.fillRect(0, 0, W, H);
      const v = g.createRadialGradient(64, 48, 8, 64, 48, 80);
      v.addColorStop(0, 'rgba(255,140,40,0.2)'); v.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = v; g.fillRect(0, 0, W, H);
      g.strokeStyle = 'rgba(255,170,70,0.16)'; g.lineWidth = 1;
      for (let x = 0; x <= W; x += 16) { g.beginPath(); g.moveTo(x + 0.5, 0); g.lineTo(x + 0.5, H); g.stroke(); }
      for (let y = 0; y <= H; y += 16) { g.beginPath(); g.moveTo(0, y + 0.5); g.lineTo(W, y + 0.5); g.stroke(); }
      g.strokeStyle = '#ffc266'; g.fillStyle = '#ffc266'; g.lineWidth = 2.2;
      if (kind === 0) {
        g.beginPath();
        g.lineWidth = 1.4;
        for (let x = 0; x <= W; x++) { const y = 48 + 16 * Math.sin(x / W * TAU * 6) * (0.7 + 0.3 * Math.sin(x / W * TAU)); g[x ? 'lineTo' : 'moveTo'](x, y); }
        g.stroke();
      } else if (kind === 1) {
        for (const r of [12, 26, 40]) { g.beginPath(); g.arc(64, 48, r, 0, TAU); g.stroke(); }
        g.beginPath(); g.moveTo(64, 48); g.arc(64, 48, 42, -0.9, -0.1); g.closePath();
        g.fillStyle = 'rgba(255,190,90,0.45)'; g.fill();
        g.fillStyle = '#ffd690'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(64 + (rnd() - 0.5) * 70, 48 + (rnd() - 0.5) * 60, 2, 0, TAU); g.fill(); }
      } else if (kind === 2) {
        for (let i = 0; i < 30; i++) { const h = 8 + 50 * Math.abs(Math.sin(i * 0.37) * 0.7 + (rnd() - 0.5) * 0.5); g.fillRect(4 + i * 4, 84 - h, 2, h); }
        g.fillRect(4, 86, 120, 1);
      } else {
        g.beginPath();
        g.lineWidth = 1.4;
        for (let i = 0; i <= 300; i++) { const a = i / 300 * TAU; g[i ? 'lineTo' : 'moveTo'](64 + 44 * Math.sin(5 * a + 0.5), 48 + 32 * Math.sin(4 * a)); }
        g.stroke();
      }
      g.fillStyle = 'rgba(0,0,0,0.42)';
      for (let y = 0; y < H; y += 2) g.fillRect(0, y, W, 1);
    });
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  // ---------- 材质 ----------
  const std = (o) => new THREE.MeshStandardMaterial({ envMap: env, ...o });
  const M = {
    rust: weather(std({ color: '#6e4a35', roughness: 0.88, metalness: 0.5, envMapIntensity: 0.35 }), { grime: 0.5, rust: 0.8, scale: 3.5 }),
    steel: weather(std({ color: '#4c5157', roughness: 0.55, metalness: 0.75, envMapIntensity: 0.7 }), { grime: 0.5, rust: 0.35, scale: 5 }),
    copper: weather(std({ color: '#b5653a', roughness: 0.36, metalness: 0.9, envMapIntensity: 1.0 }), { grime: 0.3, rust: 0.1, scale: 7 }),
    brass: weather(std({ color: '#d39a45', roughness: 0.3, metalness: 1, envMapIntensity: 1.25 }), { grime: 0.2, rust: 0.04, scale: 9 }),
    bronze: weather(std({ color: '#9a6a34', roughness: 0.38, metalness: 1, envMapIntensity: 1.1 }), { grime: 0.3, rust: 0.08, scale: 9, seed: 3 }),
    chrome: weather(std({ color: '#b9bec4', roughness: 0.25, metalness: 1, envMapIntensity: 1.2 }), { grime: 0.35, rust: 0.12, scale: 8 }),
    rubber: std({ color: '#232325', roughness: 0.92, metalness: 0, bumpMap: treadTex, bumpScale: 2.5, envMapIntensity: 0.2 }),
    cable: std({ color: '#1b1b1d', roughness: 0.7, metalness: 0, envMapIntensity: 0.4 }),
    plastic: weather(std({ color: '#a89f86', roughness: 0.6, metalness: 0, envMapIntensity: 0.4 }), { grime: 0.55, rust: 0, scale: 14 }),
    plasticDark: weather(std({ color: '#2f3033', roughness: 0.55, metalness: 0.1, envMapIntensity: 0.4 }), { grime: 0.4, rust: 0, scale: 14, seed: 2 }),
    bakelite: std({ color: '#3a2414', roughness: 0.42, metalness: 0, envMapIntensity: 0.6 }),
    pcb: std({ color: '#1f4d36', roughness: 0.5, metalness: 0.1 }),
    gold: std({ color: '#e0b44a', roughness: 0.3, metalness: 1, envMapIntensity: 1.2 }),
    panel: weather(std({ map: panelTex, color: '#d6cdc0', roughness: 0.68, metalness: 0.3, envMapIntensity: 0.7, side: THREE.DoubleSide }), { grime: 0.3, rust: 0.4, scale: 2.2 }),
    deck: weather(std({ color: '#5c6066', roughness: 0.5, metalness: 0.7, bumpMap: diamondTex, bumpScale: 1.5, envMapIntensity: 0.6 }), { grime: 0.5, rust: 0.3, scale: 3 }),
    wood: weather(std({ map: woodTex, roughness: 0.75, metalness: 0, envMapIntensity: 0.3 }), { grime: 0.3, rust: 0, scale: 6 }),
    peg: std({ map: pegTex, roughness: 0.6, metalness: 0.5, envMapIntensity: 0.5 }),
    paper: std({ map: paperTex, color: '#ffffff', emissive: '#ff9a3c', emissiveMap: paperTex, emissiveIntensity: 0.55, roughness: 0.9, side: THREE.DoubleSide }),
    glow: std({ color: '#ffb347', emissive: '#ffb347', emissiveIntensity: 2.4, roughness: 0.4 }),
    bulb: std({ color: '#ff9a30', emissive: '#ff8c26', emissiveIntensity: 1.5, roughness: 0.4 }),
    lamp: std({ color: '#ffd9a0', emissive: '#ffb347', emissiveIntensity: 2.0, roughness: 0.12, metalness: 0 }),
    lantern: std({ map: lanternTex, color: '#ffd29a', emissive: '#ffa23c', emissiveMap: lanternTex, emissiveIntensity: 2.0, roughness: 0.6 }),
    rune: std({ color: '#ffb347', emissive: '#ffb347', emissiveIntensity: 1.8, roughness: 0.4 }),
    glass: std({ color: '#ffe8c0', emissive: '#ff9a3a', emissiveIntensity: 0.25, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.3, depthWrite: false, envMapIntensity: 1.4 }),
    sigil: std({ map: sigilTex, emissive: '#ffffff', emissiveMap: sigilTex, emissiveIntensity: 1.6, transparent: true, depthWrite: false, roughness: 0.5, side: THREE.DoubleSide }),
    snow: std({ color: '#dfe8f1', roughness: 0.88, metalness: 0, envMapIntensity: 0.25 }),
    ice: std({ color: '#cfe8f7', roughness: 0.12, metalness: 0, transparent: true, opacity: 0.82, envMapIntensity: 1.2 }),
  };
  M.snow.userData.snow = true;
  M.ice.userData.snow = true;

  // ---------- 几何合并：同材质的静态件合成一个网格 ----------
  const bins = new Map();
  const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new V3();
  function mtx(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
    _e.set(rx, ry, rz); _q.setFromEuler(_e); _s.set(sx, sy, sz);
    return new THREE.Matrix4().compose(new V3(x, y, z), _q, _s);
  }
  function put(mat, geo, m) {
    const g = geo.clone();
    if (m) g.applyMatrix4(m);
    if (!bins.has(mat)) bins.set(mat, []);
    bins.get(mat).push(g);
    return g;
  }
  function mergeGeos(list) {
    const parts = list.map((g0) => {
      const g = g0.index ? g0.toNonIndexed() : g0;
      if (!g.attributes.normal) g.computeVertexNormals();
      return g;
    });
    let n = 0;
    for (const g of parts) n += g.attributes.position.count;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
    let o = 0;
    for (const g of parts) {
      const c = g.attributes.position.count;
      pos.set(g.attributes.position.array, o * 3);
      nor.set(g.attributes.normal.array, o * 3);
      if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2);
      o += c;
    }
    for (const g of parts) g.dispose();
    for (const g of list) g.dispose();
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    out.computeBoundingSphere();
    return out;
  }

  // 两点之间的圆杆
  const UP = new V3(0, 1, 0);
  function rod(a, b, r, seg = 6, r2 = r) {
    const d = new V3().subVectors(b, a);
    const L = d.length();
    const g = new THREE.CylinderGeometry(r2, r, L, seg, 1, false);
    const q = new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize());
    g.applyMatrix4(new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), q, new V3(1, 1, 1)));
    return g;
  }
  const tube = (pts, r, segs = 40, radial = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.5), segs, r, radial, false);
  // 下垂的电缆
  function sagPts(a, b, sag, n = 8) {
    const out = [];
    for (let i = 0; i <= n; i++) { const t = i / n; const p = a.clone().lerp(b, t); p.y -= sag * 4 * t * (1 - t); out.push(p); }
    return out;
  }
  // 工字钢截面，长度沿 Z，居中
  function iBeam(len, h = 0.16, w = 0.1, tf = 0.018, tw = 0.012) {
    const s = new THREE.Shape();
    const p = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, -h / 2 + tf], [tw / 2, -h / 2 + tf], [tw / 2, h / 2 - tf], [w / 2, h / 2 - tf], [w / 2, h / 2], [-w / 2, h / 2], [-w / 2, h / 2 - tf], [-tw / 2, h / 2 - tf], [-tw / 2, -h / 2 + tf], [-w / 2, -h / 2 + tf]];
    p.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
    const g = new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false });
    g.translate(0, 0, -len / 2);
    return g;
  }
  function roundRect(w, h, r, path = new THREE.Shape()) {
    const x = -w / 2, y = -h / 2;
    path.moveTo(x + r, y); path.lineTo(x + w - r, y); path.quadraticCurveTo(x + w, y, x + w, y + r);
    path.lineTo(x + w, y + h - r); path.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    path.lineTo(x + r, y + h); path.quadraticCurveTo(x, y + h, x, y + h - r);
    path.lineTo(x, y + r); path.quadraticCurveTo(x, y, x + r, y);
    return path;
  }
  // 齿轮外形：齿在 [0.6p,0.85p]，齿槽中心 0.225p（用于计算啮合相位）
  function gearGeo(n, r, { add = 0.018, ded = 0.022, thick = 0.04, spokes = 0, hubR = 0.05, rimW = 0.03, spokeW = 0.03, bore = 0.02 } = {}) {
    const p = TAU / n, s = new THREE.Shape(), ro = r + add, ri = r - ded;
    for (let i = 0; i < n; i++) {
      const a = i * p;
      const pts = [[ri, a], [ri, a + 0.45 * p], [ro, a + 0.6 * p], [ro, a + 0.85 * p]];
      pts.forEach(([rr, aa], k) => ((i || k) ? s.lineTo(rr * Math.cos(aa), rr * Math.sin(aa)) : s.moveTo(rr * Math.cos(aa), rr * Math.sin(aa))));
    }
    s.closePath();
    if (bore > 0) { const h = new THREE.Path(); h.absarc(0, 0, bore, 0, TAU, true); s.holes.push(h); }
    if (spokes) {
      const rOut = ri - rimW, span = TAU / spokes, g1 = spokeW / 2 / rOut, g2 = spokeW / 2 / hubR;
      for (let k = 0; k < spokes; k++) {
        const a0 = k * span, w = new THREE.Path();
        w.absarc(0, 0, rOut, a0 + g1, a0 + span - g1, false);
        w.absarc(0, 0, hubR, a0 + span - g2, a0 + g2, true);
        w.closePath();
        s.holes.push(w);
      }
    }
    const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.004, bevelSegments: 1, curveSegments: 6 });
    g.translate(0, 0, -thick / 2);
    return g;
  }
  // 内齿圈
  function ringGearGeo(n, r, outR, { add = 0.018, ded = 0.022, thick = 0.05 } = {}) {
    const p = TAU / n, s = new THREE.Shape();
    s.absarc(0, 0, outR, 0, TAU, false);
    const h = new THREE.Path();
    for (let i = 0; i < n; i++) {
      const a = i * p;
      const pts = [[r + ded, a], [r + ded, a + 0.45 * p], [r - add, a + 0.6 * p], [r - add, a + 0.85 * p]];
      pts.forEach(([rr, aa], k) => ((i || k) ? h.lineTo(rr * Math.cos(aa), rr * Math.sin(aa)) : h.moveTo(rr * Math.cos(aa), rr * Math.sin(aa))));
    }
    h.closePath();
    s.holes.push(h);
    const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.004, bevelSegments: 1, curveSegments: 40 });
    g.translate(0, 0, -thick / 2);
    return g;
  }
  // 凹凸不平的雪堆（底部压平）
  function lumpGeo(rx, ry, rz, seed = 0) {
    const g = new THREE.SphereGeometry(1, 14, 8);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const n = 0.82 + 0.12 * Math.sin(x * 3.1 + seed) * Math.sin(z * 2.7 + seed * 1.7) + 0.1 * Math.sin(y * 4.3 + x * 2.1 + seed * 0.7);
      if (y < 0) y *= 0.15;
      p.setXYZ(i, x * rx * n, y * ry * n, z * rz * n);
    }
    g.computeVertexNormals();
    return g;
  }

  const rivets = [];
  const addRivet = (x, y, z) => rivets.push(x, y, z);

  // ======================================================================
  // 1. 底座：花纹钢板平台 + 一圈工字钢裙边
  // ======================================================================
  const DT = 0.175;
  put(M.deck, new THREE.BoxGeometry(2.34, 0.03, 3.86), mtx(-0.03, 0.16, 0));
  const beamSkirt = iBeam(3.86, 0.15, 0.1);
  put(M.steel, beamSkirt, mtx(1.09, 0.075, 0));
  put(M.steel, beamSkirt, mtx(-1.15, 0.075, 0));
  const beamSkirtS = iBeam(2.34, 0.15, 0.1);
  put(M.steel, beamSkirtS, mtx(-0.03, 0.075, 1.88, 0, PI / 2, 0));
  put(M.steel, beamSkirtS, mtx(-0.03, 0.075, -1.88, 0, PI / 2, 0));
  for (let z = -1.8; z <= 1.81; z += 0.24) { addRivet(1.12, DT + 0.002, z); addRivet(-1.18, DT + 0.002, z); }
  for (let x = -1.05; x <= 1.0; x += 0.24) { addRivet(x, DT + 0.002, 1.91); addRivet(x, DT + 0.002, -1.91); }

  // ======================================================================
  // 2. 梁柱：前柱铜管 + 法兰，后柱工字钢；顶梁工字钢；前檐额枋与挂落、雀替
  // ======================================================================
  const COLZ = 1.72, FX = 0.95, BX = -1.02, BEAMY = 2.32;
  const colGeo = new THREE.CylinderGeometry(0.07, 0.07, BEAMY - 0.08 - DT, 14);
  const flangeGeo = new THREE.CylinderGeometry(0.1, 0.1, 0.035, 14);
  const basePlate = new THREE.BoxGeometry(0.26, 0.02, 0.26);
  for (const z of [-COLZ, COLZ]) {
    put(M.copper, colGeo, mtx(FX, (BEAMY - 0.08 + DT) / 2, z));
    for (const y of [DT + 0.03, 1.12, BEAMY - 0.12]) put(M.brass, flangeGeo, mtx(FX, y, z));
    put(M.steel, basePlate, mtx(FX, DT + 0.01, z));
    for (const [dx, dz] of [[-0.1, -0.1], [0.1, -0.1], [-0.1, 0.1], [0.1, 0.1]]) addRivet(FX + dx, DT + 0.022, z + dz);
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; addRivet(FX + Math.cos(a) * 0.085, 1.14, z + Math.sin(a) * 0.085); }
    // 后柱
    put(M.steel, iBeam(BEAMY - 0.08 - DT, 0.14, 0.12), mtx(BX, (BEAMY - 0.08 + DT) / 2, z, -PI / 2, 0, 0));
    put(M.steel, basePlate, mtx(BX, DT + 0.01, z));
  }
  put(M.steel, iBeam(BEAMY - 0.08 - DT, 0.14, 0.12), mtx(BX, (BEAMY - 0.08 + DT) / 2, 0, -PI / 2, 0, 0));
  // 顶梁
  const frontBeam = iBeam(3.75, 0.16, 0.1);
  put(M.steel, frontBeam, mtx(FX, BEAMY, 0));
  put(M.steel, frontBeam, mtx(BX, BEAMY, 0));
  const sideBeam = iBeam(2.2, 0.16, 0.1);
  put(M.steel, sideBeam, mtx(-0.035, BEAMY, COLZ, 0, PI / 2, 0));
  put(M.steel, sideBeam, mtx(-0.035, BEAMY, -COLZ, 0, PI / 2, 0));
  for (let z = -1.8; z <= 1.81; z += 0.2) { addRivet(FX + 0.05, BEAMY + 0.06, z); addRivet(FX + 0.05, BEAMY - 0.06, z); addRivet(BX - 0.05, BEAMY + 0.06, z); }
  // 额枋：一根铜管横在柱间
  put(M.copper, rod(new V3(FX, 2.0, -COLZ + 0.05), new V3(FX, 2.0, COLZ - 0.05), 0.045, 10));
  for (const z of [-1.1, 0, 1.1]) put(M.brass, new THREE.CylinderGeometry(0.06, 0.06, 0.05, 12), mtx(FX, 2.0, z, PI / 2, 0, 0));
  // 挂落：钢筋焊的步步锦花格（额枋与顶梁之间）
  {
    const bar = new THREE.BoxGeometry(0.018, 0.018, 1);
    const hBar = (z0, z1, y) => put(M.rust, bar, mtx(FX, y, (z0 + z1) / 2, 0, 0, 0, 1, 1, Math.abs(z1 - z0)));
    const vBar = (z, y0, y1) => put(M.rust, bar, mtx(FX, (y0 + y1) / 2, z, PI / 2, 0, 0, 1, 1, Math.abs(y1 - y0)));
    hBar(-COLZ + 0.07, COLZ - 0.07, 2.14);
    const cells = 12, cw = (2 * COLZ - 0.14) / cells;
    for (let i = 0; i <= cells; i++) vBar(-COLZ + 0.07 + i * cw, 2.04, 2.24);
    for (let i = 0; i < cells; i++) {
      const z0 = -COLZ + 0.07 + i * cw;
      if (i % 2 === 0) { hBar(z0 + cw * 0.25, z0 + cw * 0.75, 2.075); hBar(z0 + cw * 0.25, z0 + cw * 0.75, 2.2); vBar(z0 + cw * 0.25, 2.04, 2.2); vBar(z0 + cw * 0.75, 2.075, 2.24); }
      else { hBar(z0 + cw * 0.3, z0 + cw * 0.7, 2.17); vBar(z0 + cw * 0.5, 2.17, 2.24); vBar(z0 + cw * 0.5, 2.04, 2.105); hBar(z0 + cw * 0.3, z0 + cw * 0.7, 2.105); vBar(z0 + cw * 0.3, 2.105, 2.17); vBar(z0 + cw * 0.7, 2.105, 2.17); }
    }
  }
  // 雀替：柱头两侧弯折的钢板托
  {
    const s = new THREE.Shape();
    s.moveTo(0, 0); s.lineTo(0.56, 0);
    s.quadraticCurveTo(0.54, -0.07, 0.42, -0.085);
    s.bezierCurveTo(0.26, -0.1, 0.12, -0.14, 0.08, -0.3);
    s.quadraticCurveTo(0.06, -0.4, 0, -0.44);
    s.closePath();
    const h = new THREE.Path(); h.absarc(0.13, -0.11, 0.045, 0, TAU, true); s.holes.push(h);
    const h2 = new THREE.Path(); h2.absarc(0.3, -0.045, 0.022, 0, TAU, true); s.holes.push(h2);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 1, curveSegments: 8 });
    g.translate(0, 0, -0.015);
    put(M.rust, g, mtx(FX, 1.975, COLZ - 0.07, 0, PI / 2, 0));
    put(M.rust, g, mtx(FX, 1.975, -COLZ + 0.07, 0, -PI / 2, 0));
    addRivet(FX + 0.025, 1.94, COLZ - 0.2); addRivet(FX + 0.025, 1.94, -COLZ + 0.2);
  }

  // ======================================================================
  // 3. 飞檐屋顶：前后两坡，凹曲面，四角起翘；屋面是拼补车皮压成的瓦垄
  // ======================================================================
  const RF = { xe: 1.2, yr: 3.34, ye: 2.42, zh: 1.95, lift: 0.42, flare: 0.08, zfl: 0.1 };
  function roofBase(side, u, v, out = new V3()) {
    const k = smooth(0.42, 1, Math.abs(v)), k2 = k * k;
    const prof = 0.62 * (1 - (1 - u) * (1 - u)) + 0.38 * u;
    return out.set(side * (RF.xe * u + RF.flare * k2 * u * u), RF.yr - (RF.yr - RF.ye) * prof + RF.lift * k2 * Math.pow(u, 2.2), v * (RF.zh + RF.zfl * u * k2));
  }
  const rib = (z) => 0.032 * (0.5 + 0.5 * Math.cos(z * TAU / 0.23));
  function roofY(x, z) {
    const side = x >= 0 ? 1 : -1, p = new V3();
    let u = Math.min(1, Math.abs(x) / RF.xe), v = Math.max(-1, Math.min(1, z / RF.zh));
    for (let i = 0; i < 5; i++) {
      roofBase(side, u, v, p);
      u = Math.min(1, Math.max(0, u + (Math.abs(x) - Math.abs(p.x)) / RF.xe));
      v = Math.max(-1, Math.min(1, v + (z - p.z) / RF.zh));
    }
    return roofBase(side, u, v, p).y;
  }
  function surfGeo(side, US, VS, fn) {
    const pos = [], uv = [], idx = [], p = new V3();
    for (let i = 0; i <= US; i++) for (let j = 0; j <= VS; j++) {
      const u = i / US, v = -1 + 2 * j / VS;
      fn(u, v, p);
      pos.push(p.x, p.y, p.z);
      uv.push((v + 1) * 1.1 + (side > 0 ? 0 : 0.37), 1 - u * 0.95);
    }
    for (let i = 0; i < US; i++) for (let j = 0; j < VS; j++) {
      const a = i * (VS + 1) + j, b = a + VS + 1, c = a + 1, d = b + 1;
      if (side > 0) idx.push(a, c, b, c, d, b); else idx.push(a, b, c, c, b, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }
  for (const side of [1, -1]) {
    put(M.panel, surfGeo(side, 14, 104, (u, v, p) => { roofBase(side, u, v, p); p.y += rib(p.z); }));
    // 屋面上的积雪：瓦垄的沟先填满，边缘不规则
    put(M.snow, surfGeo(side, 14, 104, (u, v, p) => {
      roofBase(side, u, v, p);
      // 雪面跟着瓦垄起伏，覆盖范围由大块噪声决定：靠屋脊厚，往檐口不规则地收掉
      const n = vnoise(u * 3.2 + side * 7, v * 4.9) * 0.72 + vnoise(u * 9, v * 14 + 3) * 0.28 + 0.22 * (1 - u) - 0.3 * smooth(0.55, 1, u);
      const edge = smooth(0.0, 0.06, u) * (1 - smooth(0.82, 0.97, Math.abs(v)));
      const cov = edge * smooth(0.42, 0.52, n);
      p.y += rib(p.z) * 0.8 + 0.012 + 0.035 * cov * smooth(0.45, 0.75, n) - 0.06 * (1 - cov);
    }));
    // 檐口封边铁皮
    {
      const pos = [], idx = [], uv = [], p = new V3(), VS = 60;
      for (let j = 0; j <= VS; j++) {
        roofBase(side, 1, -1 + 2 * j / VS, p);
        pos.push(p.x, p.y + 0.012, p.z, p.x, p.y - 0.08, p.z);
        uv.push(j / VS, 1, j / VS, 0);
        if (j < VS) { const a = j * 2; if (side > 0) idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); else idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx); g.computeVertexNormals();
      put(M.steel, g);
    }
    // 檐口压边钢管
    const ep = [];
    for (let j = 0; j <= 24; j++) ep.push(roofBase(side, 1, -1 + 2 * j / 24).add(new V3(side * 0.01, -0.02, 0)));
    put(M.steel, tube(ep, 0.032, 60, 6));
    // 椽头：檐下一排伸出来的圆管，端头黄铜封盖
    const cap = new THREE.CylinderGeometry(0.03, 0.03, 0.012, 8);
    for (let z = -1.62; z <= 1.63; z += 0.18) {
      const x0 = side * (side > 0 ? FX : -BX) * 0.98, x1 = side * 1.13;
      const a = new V3(x0, roofY(x0, z) - 0.06, z), b = new V3(x1, roofY(x1, z) - 0.05, z);
      put(M.rust, rod(a, b, 0.024, 7));
      const d = b.clone().sub(a).normalize();
      const q = new THREE.Quaternion().setFromUnitVectors(UP, d);
      put(M.brass, cap, new THREE.Matrix4().compose(b, q, new V3(1, 1, 1)));
    }
    // 梁与屋面之间的垫板
    {
      const xw = side > 0 ? FX : BX;
      const pos = [], idx = [], uv = [], VS = 30;
      for (let j = 0; j <= VS; j++) {
        const z = -1.8 + 3.6 * j / VS;
        pos.push(xw + side * 0.03, BEAMY + 0.08, z, xw + side * 0.03, roofY(xw, z) - 0.01, z);
        uv.push(j / VS * 2.5, 0, j / VS * 2.5, 0.3);
        if (j < VS) { const a = j * 2; if (side > 0) idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); else idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx); g.computeVertexNormals();
      put(M.panel, g);
    }
  }
  // 檐下冰凌
  const icicles = [];
  for (const side of [1, -1]) for (let v = -0.96; v <= 0.96; v += 0.05 + rnd() * 0.07) {
    if (rnd() < 0.25) continue;
    const p = roofBase(side, 1, v);
    icicles.push([p.x + side * 0.005, p.y - 0.075, p.z, 0.05 + rnd() * rnd() * 0.3, 0.012 + rnd() * 0.012]);
  }
  // 垂脊：两侧山面各一根弯钢管，从后檐角翻上屋脊再落到前檐角，两头卷起成翘角
  for (const zs of [1, -1]) {
    const pts = [];
    const corner = (side) => {
      const c = roofBase(side, 1, zs).add(new V3(0, 0.03, 0));
      return [c.clone().add(new V3(side * 0.05, 0.08, zs * 0.03)), c.clone().add(new V3(side * 0.07, 0.18, zs * 0.04)), c.clone().add(new V3(side * 0.03, 0.25, zs * 0.045)), c.clone().add(new V3(-side * 0.025, 0.22, zs * 0.04))];
    };
    pts.push(...corner(-1).reverse());
    for (let i = 12; i >= 1; i--) pts.push(roofBase(-1, i / 12, zs).add(new V3(0, 0.04, 0)));
    pts.push(new V3(0, RF.yr + 0.05, zs * RF.zh));
    for (let i = 1; i <= 12; i++) pts.push(roofBase(1, i / 12, zs).add(new V3(0, 0.04, 0)));
    pts.push(...corner(1));
    put(M.rust, tube(pts, 0.045, 160, 7));
    // 翘角末端的黄铜球
    put(M.brass, new THREE.SphereGeometry(0.04, 10, 8), mtx(pts[pts.length - 1].x, pts[pts.length - 1].y, pts[pts.length - 1].z));
    put(M.brass, new THREE.SphereGeometry(0.04, 10, 8), mtx(pts[0].x, pts[0].y, pts[0].z));
  }
  // 檐铃：四个翘角下各挂一只黄铜铃，铃舌是一枚小齿轮
  {
    const bell = new THREE.LatheGeometry([[0.002, 0.075], [0.02, 0.072], [0.03, 0.05], [0.034, 0.02], [0.045, 0.0], [0.04, -0.005], [0.028, 0.01], [0.002, 0.02]].map(([r, y]) => new THREE.Vector2(r, y)), 12);
    const clap = gearGeo(8, 0.022, { add: 0.006, ded: 0.006, thick: 0.006, bore: 0.006 });
    for (const sx of [1, -1]) for (const sz of [1, -1]) {
      const c = roofBase(sx, 1, sz);
      const x = c.x - sx * 0.02, z = c.z - sz * 0.02, y0 = c.y - 0.03;
      put(M.steel, new THREE.CylinderGeometry(0.004, 0.004, 0.14, 4), mtx(x, y0 - 0.07, z));
      put(M.bronze, bell, mtx(x, y0 - 0.22, z));
      put(M.brass, clap, mtx(x, y0 - 0.25, z, 0, sx * 0.6, 0));
    }
  }
  // 正脊：一根粗排气管，两头卷起（鸱吻的意思），下面垫一条脊板
  {
    const y = RF.yr + 0.07;
    const end = (s) => [new V3(0, y + 0.02, s * 1.8), new V3(0, y + 0.08, s * 1.98), new V3(0, y + 0.24, s * 2.06), new V3(0, y + 0.38, s * 2.0), new V3(0, y + 0.37, s * 1.88), new V3(0, y + 0.28, s * 1.86)];
    const pts = [...end(-1).reverse(), new V3(0, y, -1.2), new V3(0, y, 0), new V3(0, y, 1.2), ...end(1)];
    put(M.copper, tube(pts, 0.065, 140, 9));
    put(M.steel, new THREE.BoxGeometry(0.16, 0.1, 3.7), mtx(0, RF.yr + 0.0, 0));
    for (let z = -1.6; z <= 1.61; z += 0.4) put(M.brass, new THREE.TorusGeometry(0.07, 0.016, 6, 14), mtx(0, y, z));
    // 正脊上的雪
    put(M.snow, tube([new V3(0, y + 0.06, -1.75), new V3(0, y + 0.065, -0.6), new V3(0, y + 0.06, 0.6), new V3(0, y + 0.065, 1.75)], 0.05, 30, 7), mtx(0, 0, 0, 0, 0, 0, 1.5, 0.6, 1));
  }
  // 山花铁板 + 抽象符纹圆盘
  for (const zs of [1, -1]) {
    const zg = zs * 1.79;
    const s = new THREE.Shape();
    s.moveTo(-1.0, BEAMY + 0.08); s.lineTo(0.97, BEAMY + 0.08);
    for (let i = 0; i <= 26; i++) { const x = 0.97 - 1.97 * i / 26; s.lineTo(x, roofY(x, zg) - 0.025); }
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false, curveSegments: 4 });
    // 贴图坐标换成米制，避免拉花
    const uvA = g.attributes.uv; for (let i = 0; i < uvA.count; i++) uvA.setXY(i, uvA.getX(i) * 0.55 + 0.2, uvA.getY(i) * 0.55);
    put(M.panel, g, mtx(0, 0, zg - 0.015));
    for (let i = 0; i < 9; i++) { const x = -0.9 + i * 0.225; addRivet(x, BEAMY + 0.13, zg + zs * 0.018); }
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.23, 40), M.sigil);
    disc.position.set(0, 2.8, zg + zs * 0.022);
    disc.rotation.y = zs > 0 ? 0 : PI;
    disc.name = 'sigil';
    group.add(disc);
    put(M.brass, new THREE.TorusGeometry(0.245, 0.014, 6, 40), mtx(0, 2.8, zg + zs * 0.02));
  }
  // 斗拱：柱头上叠起来的钢块和十字托臂
  for (const [bx, bz] of [[FX, COLZ], [FX, -COLZ], [BX, COLZ], [BX, -COLZ]]) {
    const top = roofY(bx, bz) - 0.03;
    const y0 = BEAMY + 0.08;
    put(M.steel, new THREE.BoxGeometry(0.17, 0.07, 0.17), mtx(bx, y0 + 0.035, bz));
    put(M.rust, new THREE.BoxGeometry(0.46, 0.06, 0.08), mtx(bx, y0 + 0.1, bz));
    put(M.rust, new THREE.BoxGeometry(0.08, 0.06, 0.46), mtx(bx, y0 + 0.1, bz));
    for (const [dx, dz] of [[0.2, 0], [-0.2, 0], [0, 0.2], [0, -0.2]]) put(M.steel, new THREE.BoxGeometry(0.08, Math.max(0.05, top - y0 - 0.13), 0.08), mtx(bx + dx, (y0 + 0.13 + top) / 2, bz + dz));
    put(M.brass, new THREE.BoxGeometry(0.13, Math.max(0.05, top - y0 - 0.13), 0.13), mtx(bx, (y0 + 0.13 + top) / 2, bz));
    addRivet(bx + 0.086, y0 + 0.035, bz); addRivet(bx - 0.086, y0 + 0.035, bz);
  }
  // 后坡上一根带斗笠帽的排烟管
  {
    const x = -0.62, z = -0.95, y0 = roofY(x, z);
    put(M.rust, new THREE.CylinderGeometry(0.06, 0.07, 0.62, 10), mtx(x, y0 + 0.28, z));
    put(M.brass, new THREE.CylinderGeometry(0.085, 0.085, 0.04, 10), mtx(x, y0 + 0.12, z));
    put(M.steel, new THREE.ConeGeometry(0.15, 0.1, 10, 1, true), mtx(x, y0 + 0.68, z));
    put(M.snow, lumpGeo(0.15, 0.05, 0.15, 3), mtx(x, y0 + 0.72, z));
  }

  // ======================================================================
  // 4. 墙：后墙波纹拼补铁皮；-Z 侧实墙；+Z 侧下实上冰裂纹花窗（背后窗纸透暖光）
  // ======================================================================
  function corrugated(w, h, segs, amp = 0.018, pitch = 0.1) {
    const g = new THREE.PlaneGeometry(w, h, segs, 1);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, amp * Math.sin(p.getX(i) * TAU / pitch));
    g.computeVertexNormals();
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w * 0.55 + 0.4, uv.getY(i) * h * 0.55);
    return g;
  }
  put(M.panel, corrugated(3.44, BEAMY - 0.08 - DT, 150), mtx(BX - 0.02, (BEAMY - 0.08 + DT) / 2, 0, 0, PI / 2, 0));
  const sideW = 0.97;
  put(M.panel, corrugated(sideW, BEAMY - 0.08 - DT, 44), mtx(BX + sideW / 2, (BEAMY - 0.08 + DT) / 2, -COLZ, 0, 0, 0));
  put(M.panel, corrugated(sideW, 0.85 - DT, 44), mtx(BX + sideW / 2, (0.85 + DT) / 2, COLZ, 0, 0, 0));
  {
    // 花窗框
    const x0 = BX + 0.04, x1 = BX + sideW, y0 = 0.85, y1 = BEAMY - 0.08, zc = COLZ + 0.02;
    const bar = new THREE.BoxGeometry(1, 0.045, 0.045);
    put(M.steel, bar, mtx((x0 + x1) / 2, y0, zc, 0, 0, 0, x1 - x0, 1, 1));
    put(M.steel, bar, mtx((x0 + x1) / 2, y1 - 0.02, zc, 0, 0, 0, x1 - x0, 1, 1));
    put(M.steel, bar, mtx(x1, (y0 + y1) / 2, zc, 0, 0, PI / 2, y1 - y0, 1, 1));
    // 冰裂纹：多边形随机切分，切线就是钢筋
    const thin = new THREE.BoxGeometry(1, 0.02, 0.026);
    const chords = [];
    const split = (poly, depth) => {
      let area = 0, cx = 0, cy = 0;
      for (let i = 0; i < poly.length; i++) { const [ax, ay] = poly[i], [bx2, by] = poly[(i + 1) % poly.length]; const c = ax * by - bx2 * ay; area += c; cx += (ax + bx2) * c; cy += (ay + by) * c; }
      area /= 2; if (Math.abs(area) < 0.035 || depth > 6) return;
      cx /= 6 * area; cy /= 6 * area;
      const ang = rnd() * PI, dx = Math.cos(ang), dy = Math.sin(ang);
      const px = cx + (rnd() - 0.5) * 0.08, py = cy + (rnd() - 0.5) * 0.08;
      const A = [], B = [], hits = [];
      for (let i = 0; i < poly.length; i++) {
        const P = poly[i], Q = poly[(i + 1) % poly.length];
        const sp = dx * (P[1] - py) - dy * (P[0] - px), sq = dx * (Q[1] - py) - dy * (Q[0] - px);
        (sp >= 0 ? A : B).push(P);
        if ((sp >= 0) !== (sq >= 0)) { const t = sp / (sp - sq); const I = [P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t]; A.push(I); B.push(I); hits.push(I); }
      }
      if (hits.length === 2) chords.push(hits);
      if (A.length > 2) split(A, depth + 1);
      if (B.length > 2) split(B, depth + 1);
    };
    split([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], 0);
    for (const [[ax, ay], [bx2, by]] of chords) {
      const L = Math.hypot(bx2 - ax, by - ay);
      put(M.rust, thin, mtx((ax + bx2) / 2, (ay + by) / 2, zc + 0.008, 0, 0, Math.atan2(by - ay, bx2 - ax), L, 1, 1));
    }
    const paper = new THREE.PlaneGeometry(x1 - x0, y1 - y0);
    put(M.paper, paper, mtx((x0 + x1) / 2, (y0 + y1) / 2, COLZ - 0.005));
  }

  // ======================================================================
  // 5. 柜台：车头改的工作台——木台面、散热格栅、两只圆大灯、保险杠
  // ======================================================================
  const CT = 0.99, CX0 = 0.52, CX1 = 1.06, CZ = 1.25;
  put(M.wood, new THREE.BoxGeometry(CX1 - CX0 + 0.06, 0.07, 2 * CZ + 0.06), mtx((CX0 + CX1) / 2, CT - 0.035, 0));
  for (const z of [-CZ, CZ]) for (const x of [CX0, CX1]) put(M.steel, new THREE.BoxGeometry(0.1, 0.08, 0.1), mtx(x, CT - 0.035, z));
  put(M.brass, rod(new V3(CX1 + 0.035, CT - 0.01, -CZ), new V3(CX1 + 0.035, CT - 0.01, CZ), 0.018, 8));
  for (let z = -1.15; z <= 1.16; z += 0.23) addRivet(CX1 + 0.03, CT - 0.05, z);
  put(M.rust, new THREE.BoxGeometry(CX1 - CX0 - 0.04, CT - 0.07 - DT, 2 * CZ - 0.04), mtx((CX0 + CX1) / 2 - 0.02, (CT - 0.07 + DT) / 2, 0));
  {
    // 格栅
    const gx = CX1 - 0.02, gy0 = 0.38, gy1 = 0.86, gz = 0.72;
    const fr = new THREE.BoxGeometry(0.05, 0.05, 1);
    put(M.chrome, fr, mtx(gx, gy0, 0, 0, 0, 0, 1, 1, 2 * gz + 0.05));
    put(M.chrome, fr, mtx(gx, gy1, 0, 0, 0, 0, 1, 1, 2 * gz + 0.05));
    put(M.chrome, fr, mtx(gx, (gy0 + gy1) / 2, gz, PI / 2, 0, 0, 1, 1, gy1 - gy0));
    put(M.chrome, fr, mtx(gx, (gy0 + gy1) / 2, -gz, PI / 2, 0, 0, 1, 1, gy1 - gy0));
    put(M.plasticDark, new THREE.BoxGeometry(0.02, gy1 - gy0, 2 * gz), mtx(gx - 0.02, (gy0 + gy1) / 2, 0));
    const slat = new THREE.BoxGeometry(0.03, 0.016, 2 * gz);
    for (let i = 1; i < 9; i++) put(M.chrome, slat, mtx(gx + 0.005, gy0 + (gy1 - gy0) * i / 9, 0, 0, 0, 0.3));
    put(M.chrome, new THREE.BoxGeometry(0.04, gy1 - gy0, 0.03), mtx(gx + 0.01, (gy0 + gy1) / 2, 0));
    // 大灯
    for (const z of [-1.0, 1.0]) {
      put(M.chrome, new THREE.TorusGeometry(0.115, 0.025, 8, 24), mtx(CX1 + 0.005, 0.62, z, 0, PI / 2, 0));
      put(M.lamp, new THREE.SphereGeometry(0.11, 16, 8, 0, TAU, 0, PI / 2), mtx(CX1 - 0.02, 0.62, z, 0, 0, -PI / 2, 1, 0.35, 1));
      put(M.steel, new THREE.CylinderGeometry(0.13, 0.13, 0.03, 16), mtx(CX1 - 0.01, 0.62, z, 0, 0, PI / 2));
    }
    // 保险杠
    put(M.chrome, rod(new V3(CX1 + 0.06, 0.27, -CZ + 0.04), new V3(CX1 + 0.06, 0.27, CZ - 0.04), 0.045, 10));
    for (const z of [-CZ + 0.04, CZ - 0.04]) put(M.chrome, new THREE.SphereGeometry(0.045, 10, 8), mtx(CX1 + 0.06, 0.27, z));
    for (const z of [-0.7, 0.7]) put(M.steel, new THREE.BoxGeometry(0.08, 0.05, 0.06), mtx(CX1 + 0.02, 0.27, z));
  }
  // 台面上的东西
  let wrench;
  {
    const top = CT;
    // 发动机缸体
    const ex = 0.76, ez = -0.82;
    put(M.rust, new THREE.BoxGeometry(0.3, 0.2, 0.46), mtx(ex, top + 0.1, ez));
    put(M.steel, new THREE.BoxGeometry(0.27, 0.06, 0.44), mtx(ex, top + 0.23, ez));
    const vc = new THREE.ExtrudeGeometry(roundRect(0.2, 0.4, 0.06), { depth: 0.05, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.015, bevelSegments: 2, curveSegments: 4 });
    put(M.copper, vc, mtx(ex, top + 0.27, ez, -PI / 2, 0, 0));
    for (let i = 0; i < 4; i++) {
      const z = ez - 0.15 + i * 0.1;
      put(M.plasticDark, new THREE.CylinderGeometry(0.012, 0.012, 0.08, 6), mtx(ex + 0.12, top + 0.27, z, 0, 0, -0.5));
      put(M.rust, rod(new V3(ex - 0.15, top + 0.16, z), new V3(ex - 0.22, top + 0.08, z + 0.04), 0.022, 7));
    }
    put(M.steel, new THREE.CylinderGeometry(0.09, 0.09, 0.035, 18), mtx(ex + 0.02, top + 0.12, ez - 0.25, PI / 2, 0, 0));
    put(M.steel, new THREE.CylinderGeometry(0.05, 0.05, 0.035, 14), mtx(ex - 0.02, top + 0.29, ez - 0.25, PI / 2, 0, 0));
    put(M.rubber, new THREE.TorusGeometry(0.1, 0.008, 4, 20), mtx(ex, top + 0.2, ez - 0.25, 0, 0, 0, 0.75, 1.25, 1));
    // 轮毂：竖着靠在台面上
    {
      const prof = [[0.2, -0.07], [0.235, -0.07], [0.25, -0.062], [0.236, -0.05], [0.225, -0.02], [0.225, 0.02], [0.236, 0.05], [0.25, 0.062], [0.235, 0.07], [0.2, 0.07]].map(([r, y]) => new THREE.Vector2(r, y));
      const rim = new THREE.LatheGeometry(prof, 28);
      const disc = gearGeo(5, 0.19, { add: 0, ded: 0, thick: 0.02, spokes: 5, hubR: 0.06, rimW: 0.02, spokeW: 0.05, bore: 0.025 });
      const m0 = mtx(0.74, top + 0.255, 0.42, 0.12, 0.5, 0);
      put(M.chrome, rim, m0.clone().multiply(mtx(0, 0, 0, PI / 2, 0, 0)));
      put(M.chrome, disc, m0.clone().multiply(mtx(0, 0, 0.03)));
      put(M.brass, new THREE.CylinderGeometry(0.045, 0.05, 0.04, 12), m0.clone().multiply(mtx(0, 0, 0.05, PI / 2, 0, 0)));
    }
    // 扳手
    const ws = new THREE.Shape();
    ws.moveTo(0.26, -0.011); ws.lineTo(0.26, 0.011); ws.lineTo(0.035, 0.014);
    ws.absarc(0, 0, 0.038, 0.38, PI - 0.45, false);
    ws.lineTo(-0.012, 0.012); ws.lineTo(-0.012, -0.012);
    ws.absarc(0, 0, 0.038, PI + 0.45, TAU - 0.38, false);
    ws.closePath();
    wrench = new THREE.ExtrudeGeometry(ws, { depth: 0.008, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 1, curveSegments: 5 });
    put(M.chrome, wrench, mtx(0.93, top + 0.006, 0.12, -PI / 2, 0, 0.6));
    put(M.chrome, wrench, mtx(0.62, top + 0.006, -0.38, -PI / 2, 0, 2.4, 0.8));
    // 芯片托盘
    put(M.copper, new THREE.BoxGeometry(0.24, 0.02, 0.32), mtx(0.86, top + 0.01, -0.3));
    const chip = new THREE.BoxGeometry(0.055, 0.01, 0.055), pin = new THREE.BoxGeometry(0.06, 0.004, 0.004);
    for (let i = 0; i < 6; i++) {
      const cx = 0.81 + (i % 2) * 0.1, cz = -0.42 + Math.floor(i / 2) * 0.12, r = (rnd() - 0.5) * 0.4;
      put(M.pcb, chip, mtx(cx, top + 0.025, cz, 0, r, 0));
      for (const d of [-0.02, -0.007, 0.007, 0.02]) put(M.gold, pin, mtx(cx + Math.sin(r) * d, top + 0.021, cz + Math.cos(r) * d, 0, r, 0));
      if (i % 3 === 0) put(M.glow, new THREE.BoxGeometry(0.014, 0.004, 0.014), mtx(cx, top + 0.031, cz, 0, r, 0));
    }
    // 散落的小齿轮和螺母
    const nut = new THREE.CylinderGeometry(0.018, 0.018, 0.012, 6);
    for (const [x, z] of [[0.97, -0.1], [0.62, 0.15], [0.66, 0.2], [0.98, 0.62], [0.6, -0.6]]) put(M.steel, nut, mtx(x, CT + 0.006, z, 0, rnd() * 3, 0));
    const smallGear = gearGeo(10, 0.05, { add: 0.008, ded: 0.009, thick: 0.012, bore: 0.012 });
    put(M.brass, smallGear, mtx(0.97, CT + 0.007, 0.32, -PI / 2, 0, 0.3));
    put(M.bronze, smallGear, mtx(0.62, CT + 0.007, -0.12, -PI / 2, 0, 1.1, 0.8));
    // 黄铜油壶
    const can = new THREE.LatheGeometry([[0, 0], [0.07, 0], [0.075, 0.02], [0.075, 0.07], [0.05, 0.11], [0.02, 0.13], [0.018, 0.16], [0, 0.16]].map(([r, y]) => new THREE.Vector2(r, y)), 14);
    put(M.brass, can, mtx(0.66, top, 0.78));
    put(M.brass, tube([new V3(0.7, top + 0.06, 0.78), new V3(0.78, top + 0.13, 0.78), new V3(0.86, top + 0.22, 0.8)], 0.007, 10, 5));
    // 台钳
    const vx = 0.76, vz = 1.1;
    put(M.steel, new THREE.BoxGeometry(0.16, 0.05, 0.12), mtx(vx, top + 0.025, vz));
    put(M.steel, new THREE.BoxGeometry(0.06, 0.11, 0.14), mtx(vx - 0.05, top + 0.1, vz));
    put(M.steel, new THREE.BoxGeometry(0.06, 0.11, 0.14), mtx(vx + 0.06, top + 0.1, vz));
    put(M.chrome, rod(new V3(vx + 0.09, top + 0.08, vz), new V3(vx + 0.2, top + 0.08, vz), 0.012, 6));
    put(M.chrome, rod(new V3(vx + 0.2, top + 0.08, vz - 0.08), new V3(vx + 0.2, top + 0.08, vz + 0.08), 0.008, 6));
  }

  // ======================================================================
  // 6. 电子管：台面上一只大的，后墙架子上一排
  // ======================================================================
  const tubeProfile = [[0.001, 0], [0.035, 0], [0.04, 0.02], [0.042, 0.1], [0.04, 0.14], [0.03, 0.17], [0.012, 0.185], [0.004, 0.2]].map(([r, y]) => new THREE.Vector2(r, y));
  const glassGeo = new THREE.LatheGeometry(tubeProfile, 14);
  const filaments = [];
  function vacuumTube(x, y, z, s) {
    put(M.bakelite, new THREE.CylinderGeometry(0.048, 0.052, 0.045, 12), mtx(x, y + 0.022 * s, z, 0, 0, 0, s));
    put(M.brass, new THREE.CylinderGeometry(0.044, 0.044, 0.012, 12), mtx(x, y + 0.05 * s, z, 0, 0, 0, s));
    put(M.steel, new THREE.BoxGeometry(0.045, 0.08, 0.02), mtx(x, y + 0.11 * s, z, 0, 0.3, 0, s));
    put(M.glow, new THREE.CylinderGeometry(0.008, 0.008, 0.1, 6), mtx(x, y + 0.11 * s, z, 0, 0, 0, s));
    put(M.steel, new THREE.CylinderGeometry(0.014, 0.014, 0.012, 8), mtx(x, y + 0.19 * s, z, 0, 0, 0, s));
    const m = new THREE.Mesh(glassGeo, M.glass);
    m.position.set(x, y + 0.05 * s, z); m.scale.setScalar(s); m.renderOrder = 2;
    filaments.push(m);
  }
  vacuumTube(0.8, CT, 0.92, 2.1);
  put(M.steel, new THREE.BoxGeometry(0.2, 0.04, 0.2), mtx(0.8, CT + 0.02, 0.92));
  const SHX = BX + 0.17;
  {
    // 架子
    put(M.steel, new THREE.BoxGeometry(0.3, 0.025, 1.45), mtx(SHX, 1.28, 0.9));
    put(M.steel, new THREE.BoxGeometry(0.3, 0.025, 1.45), mtx(SHX, 0.72, 0.9));
    for (const z of [0.2, 1.6]) {
      put(M.rust, rod(new V3(BX + 0.03, 1.0, z), new V3(SHX + 0.14, 1.265, z), 0.012, 5));
      put(M.rust, rod(new V3(BX + 0.03, 0.5, z), new V3(SHX + 0.14, 0.705, z), 0.012, 5));
    }
    for (let i = 0; i < 5; i++) vacuumTube(SHX + 0.02, 1.29, 0.32 + i * 0.27, 1 + ((i * 37) % 5) * 0.1);
    // 下层：零件箱、电缆卷、齿轮
    put(M.rust, new THREE.BoxGeometry(0.26, 0.16, 0.32), mtx(SHX, 0.81, 0.45));
    put(M.steel, new THREE.BoxGeometry(0.24, 0.12, 0.26), mtx(SHX, 0.79, 0.82, 0, 0.2, 0));
    put(M.copper, new THREE.TorusGeometry(0.09, 0.028, 6, 16), mtx(SHX, 0.76, 1.2, PI / 2, 0, 0, 1, 1, 1.3));
    put(M.brass, gearGeo(12, 0.11, { thick: 0.025, spokes: 4, hubR: 0.03, rimW: 0.02, spokeW: 0.02 }), mtx(SHX + 0.02, 0.85, 1.48, 0.25, PI / 2, 0));
    // 洞洞板和挂着的扳手
    put(M.peg, new THREE.BoxGeometry(0.02, 0.7, 1.4), mtx(BX + 0.025, 1.78, 0.9));
    put(M.chrome, wrench, mtx(BX + 0.045, 1.85, 0.4, 0, PI / 2, -PI / 2, 1.2));
    put(M.chrome, wrench, mtx(BX + 0.045, 1.82, 0.55, 0, PI / 2, -PI / 2 - 0.08, 1.0));
    put(M.chrome, wrench, mtx(BX + 0.045, 1.86, 0.68, 0, PI / 2, -PI / 2 + 0.05, 0.85));
    put(M.cable, new THREE.TorusGeometry(0.13, 0.02, 6, 18), mtx(BX + 0.06, 1.78, 1.05, 0, PI / 2, 0));
    put(M.bronze, gearGeo(10, 0.12, { thick: 0.02, spokes: 0, bore: 0.03 }), mtx(BX + 0.05, 1.8, 1.4, 0, PI / 2, 0));
  }

  // ======================================================================
  // 7. 显像管显示器堆：琥珀屏，只有扫描线与波形
  // ======================================================================
  const screenTexes = [0, 1, 2, 3].map(screenTex);
  const screens = [];
  function crt(x, y, z, w, h, d, yaw = 0, tilt = 0, roll = 0, kind = 0, dark = false) {
    const m0 = mtx(x, y, z, 0, PI / 2 + yaw, 0).multiply(mtx(0, 0, 0, tilt, 0, roll));
    const caseM = dark ? M.plasticDark : M.plastic;
    const bez = roundRect(w, h, 0.04);
    bez.holes.push(roundRect(w - 0.07, h - 0.07, 0.03, new THREE.Path()));
    put(caseM, new THREE.ExtrudeGeometry(bez, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.01, bevelSegments: 1, curveSegments: 3 }), m0);
    put(caseM, new THREE.BoxGeometry(w - 0.02, h - 0.02, 0.16), m0.clone().multiply(mtx(0, 0, -0.08)));
    const neck = new THREE.CylinderGeometry(Math.min(w, h) * 0.22, Math.min(w, h) * 0.62, d - 0.2, 4, 1);
    put(caseM, neck, m0.clone().multiply(mtx(0, 0, -0.16 - (d - 0.2) / 2, -PI / 2, PI / 4, 0)));
    // 屏幕：微微鼓起
    const sg = new THREE.PlaneGeometry(w - 0.07, h - 0.07, 6, 6);
    const p = sg.attributes.position, hw = (w - 0.07) / 2, hh = (h - 0.07) / 2;
    for (let i = 0; i < p.count; i++) p.setZ(i, 0.018 * (1 - (p.getX(i) / hw) ** 2) * (1 - (p.getY(i) / hh) ** 2));
    sg.computeVertexNormals();
    const mat = std({ color: '#0d0804', emissive: '#ffffff', emissiveMap: screenTexes[kind], emissiveIntensity: 1.7, roughness: 0.15, metalness: 0, envMapIntensity: 0.8 });
    const scr = new THREE.Mesh(sg, mat);
    scr.applyMatrix4(m0.clone().multiply(mtx(0, 0, 0.045)));
    scr.name = 'crt_screen';
    group.add(scr);
    screens.push({ mesh: scr, mat, base: 1.4 + rnd() * 0.5, phase: rnd() * 10 });
    // 旋钮
    put(M.plasticDark, new THREE.CylinderGeometry(0.014, 0.014, 0.02, 8), m0.clone().multiply(mtx(w / 2 - 0.05, -h / 2 + 0.02, 0.085, PI / 2, 0, 0)));
  }
  const SX = -0.56;
  put(M.rust, new THREE.BoxGeometry(0.62, 0.32, 1.42), mtx(SX - 0.12, DT + 0.16, -0.9));
  for (const z of [-1.5, -0.3]) put(M.steel, new THREE.BoxGeometry(0.64, 0.05, 0.05), mtx(SX - 0.12, DT + 0.3, z));
  const R1 = DT + 0.32;
  crt(SX, R1 + 0.17, -1.37, 0.4, 0.34, 0.38, 0.05, 0, 0, 2);
  crt(SX + 0.02, R1 + 0.22, -0.9, 0.52, 0.44, 0.44, -0.02, 0, 0, 0);
  crt(SX, R1 + 0.19, -0.42, 0.44, 0.38, 0.4, -0.08, 0, 0, 3, true);
  put(M.steel, new THREE.BoxGeometry(0.5, 0.025, 1.42), mtx(SX - 0.12, R1 + 0.455, -0.9));
  const R2 = R1 + 0.468;
  crt(SX + 0.01, R2 + 0.19, -1.18, 0.44, 0.38, 0.4, 0.12, 0, 0, 1, true);
  crt(SX + 0.02, R2 + 0.17, -0.66, 0.4, 0.34, 0.38, -0.1, 0, 0, 0);
  put(M.steel, new THREE.BoxGeometry(0.46, 0.025, 1.0), mtx(SX - 0.12, R2 + 0.395, -0.92));
  const R3 = R2 + 0.408;
  crt(SX - 0.02, R3 + 0.2, -0.95, 0.46, 0.4, 0.4, 0.15, -0.12, 0, 3);
  // 顶上那台的兔耳天线
  put(M.chrome, rod(new V3(SX - 0.2, R3 + 0.41, -0.95), new V3(SX - 0.28, R3 + 0.78, -1.15), 0.006, 4));
  put(M.chrome, rod(new V3(SX - 0.2, R3 + 0.41, -0.95), new V3(SX - 0.1, R3 + 0.8, -0.72), 0.006, 4));
  put(M.plasticDark, new THREE.SphereGeometry(0.04, 10, 6, 0, TAU, 0, PI / 2), mtx(SX - 0.2, R3 + 0.4, -0.95));
  // 地上横躺的一台
  crt(0.05, DT + 0.18, -1.38, 0.4, 0.34, 0.36, 0.45, 0, PI / 2, 2, true);

  // ======================================================================
  // 8. 电缆、檐下一串小灯泡、两只吊灯笼
  // ======================================================================
  const cables = [
    sagPts(new V3(BX + 0.05, BEAMY - 0.06, -1.3), new V3(SX - 0.3, R3 + 0.25, -1.05), 0.12, 6),
    sagPts(new V3(BX + 0.05, BEAMY - 0.06, -0.4), new V3(SX - 0.35, R2 + 0.3, -0.55), 0.2, 6),
    sagPts(new V3(BX + 0.05, BEAMY - 0.07, 0.2), new V3(FX - 0.03, BEAMY - 0.07, 0.6), 0.45, 10),
    sagPts(new V3(BX + 0.05, BEAMY - 0.07, 1.2), new V3(FX - 0.03, BEAMY - 0.07, -1.0), 0.32, 10),
    [new V3(BX + 0.05, BEAMY - 0.08, 1.5), new V3(BX + 0.1, 1.9, 1.55), new V3(BX + 0.12, 1.5, 1.4), new V3(SHX, 1.33, 1.4)],
    sagPts(new V3(FX - 0.04, BEAMY - 0.07, 1.62), new V3(0.4, CT + 0.03, 0.95), 0.25, 8),
  ];
  for (const c of cables) put(M.cable, tube(c, 0.014, 28, 5));
  // 小灯泡串
  const bulbPts = [];
  {
    const pts = [...sagPts(new V3(FX + 0.07, 2.25, -COLZ + 0.05), new V3(FX + 0.07, 2.25, 0), 0.32, 12), ...sagPts(new V3(FX + 0.07, 2.25, 0), new V3(FX + 0.07, 2.25, COLZ - 0.05), 0.32, 12).slice(1)];
    put(M.cable, tube(pts, 0.008, 60, 4));
    for (let i = 1; i < pts.length - 1; i += 2) {
      if (i === 12) continue;
      const p = pts[i];
      put(M.plasticDark, new THREE.CylinderGeometry(0.012, 0.012, 0.03, 6), mtx(p.x, p.y - 0.02, p.z));
      bulbPts.push(new V3(p.x, p.y - 0.055, p.z));
    }
  }
  // 灯笼
  const lanterns = [];
  {
    const prof = [];
    for (let i = 0; i <= 10; i++) { const s = i / 10; prof.push(new THREE.Vector2(Math.max(0.035, 0.16 * Math.pow(Math.sin(PI * s), 0.75)), -0.14 + 0.28 * s)); }
    const body = new THREE.LatheGeometry(prof, 16);
    for (const z of [-1.86, 1.86]) {
      const lg = new THREE.Group();
      lg.position.set(FX, BEAMY - 0.08, z);
      const parts = new Map();
      const add = (mat, geo, m) => { const g = geo.clone(); if (m) g.applyMatrix4(m); if (!parts.has(mat)) parts.set(mat, []); parts.get(mat).push(g); };
      add(M.steel, new THREE.CylinderGeometry(0.005, 0.005, 0.2, 4), mtx(0, -0.1, 0));
      add(M.brass, new THREE.CylinderGeometry(0.05, 0.07, 0.04, 12), mtx(0, -0.22, 0));
      add(M.lantern, body, mtx(0, -0.38, 0));
      add(M.brass, new THREE.CylinderGeometry(0.07, 0.05, 0.035, 12), mtx(0, -0.535, 0));
      add(M.brass, new THREE.SphereGeometry(0.018, 8, 6), mtx(0, -0.57, 0));
      add(M.bronze, new THREE.ConeGeometry(0.03, 0.18, 8, 1, true), mtx(0, -0.66, 0, PI, 0, 0));
      for (const [mat, list] of parts) { const mesh = new THREE.Mesh(mergeGeos(list), mat); mesh.name = 'lantern'; lg.add(mesh); }
      group.add(lg);
      lanterns.push({ g: lg, ph: z });
    }
  }

  // ======================================================================
  // 9. 两个旧轮胎（+Z 侧）、地上的雪堆
  // ======================================================================
  {
    const tire = new THREE.TorusGeometry(0.3, 0.11, 10, 30);
    // 靠墙那只
    const lean = mtx(-0.5, DT + 0.405, 1.86, -0.13, 0.05, 0);
    put(M.rubber, tire, lean.clone().multiply(mtx(0, 0, 0, 0, 0, 0, 1, 1, 1.15)));
    put(M.steel, new THREE.CylinderGeometry(0.21, 0.21, 0.16, 18), lean.clone().multiply(mtx(0, 0, 0, PI / 2, 0, 0)));
    put(M.rust, new THREE.CylinderGeometry(0.07, 0.07, 0.2, 10), lean.clone().multiply(mtx(0, 0, 0, PI / 2, 0, 0)));
    put(M.snow, lumpGeo(0.16, 0.05, 0.08, 2), lean.clone().multiply(mtx(0, 0.4, 0, 0, 0, 0)));
    // 平放那只
    put(M.rubber, tire, mtx(0.42, DT + 0.125, 1.66, PI / 2, 0, 0, 1, 1, 1.1));
    put(M.snow, new THREE.TorusGeometry(0.3, 0.075, 6, 24), mtx(0.42, DT + 0.24, 1.66, PI / 2, 0, 0, 1, 1, 0.35));
  }
  {
    // 平台边、柜台角的雪堆
    const lumps = [[1.17, 0.04, 1.72, 0.2, 0.1, 0.38], [1.17, 0.03, -1.6, 0.2, 0.08, 0.45], [-1.2, 0.05, 1.2, 0.17, 0.12, 0.65], [-1.2, 0.04, -1.3, 0.18, 0.1, 0.55],
      [0.4, 0.04, 2.05, 0.6, 0.1, 0.14], [-0.6, 0.05, -2.05, 0.7, 0.12, 0.15], [0.98, CT, 1.2, 0.08, 0.035, 0.08], [0.95, CT, -1.18, 0.08, 0.03, 0.08], [0.6, DT, 1.95, 0.25, 0.06, 0.06]];
    lumps.forEach(([x, y, z, rx, ry, rz], i) => put(M.snow, lumpGeo(rx, ry * 0.75, rz, i * 1.7), mtx(x, y - 0.01, z)));
  }

  // ======================================================================
  // 10. 屋脊前悬着的行星齿轮法阵：日轮 + 三个行星轮 + 外齿圈，外圈符纹刻度反向慢转
  // ======================================================================
  const NS = 12, NP = 6, NR = 24, MOD = 0.03;
  const rs = MOD * NS / 2, rp = MOD * NP / 2, rr = MOD * NR / 2;
  const ps = TAU / NS, pp = TAU / NP, pr = TAU / NR;
  const rig = new THREE.Group();
  rig.position.set(1.28, 2.8, 0);
  rig.rotation.z = 0.12;
  group.add(rig);
  const face = new THREE.Group();
  face.rotation.y = PI / 2;
  rig.add(face);
  const sun = new THREE.Mesh(gearGeo(NS, rs, { thick: 0.045, spokes: 4, hubR: 0.06, rimW: 0.035, spokeW: 0.04, bore: 0 }), M.brass);
  face.add(sun);
  const planets = [];
  const A0 = PI / 2;
  const planetGeo = gearGeo(NP, rp, { thick: 0.04, bore: 0.012 });
  for (let i = 0; i < 3; i++) {
    const a = A0 + i * TAU / 3;
    const m = new THREE.Mesh(planetGeo, M.bronze);
    m.position.set(Math.cos(a) * (rs + rp), Math.sin(a) * (rs + rp), 0);
    face.add(m);
    planets.push({ m, phi0: a + PI - 0.725 * pp });
  }
  const ringG = new THREE.Mesh(ringGearGeo(NR, rr, rr + 0.06, { thick: 0.05 }), M.brass);
  face.add(ringG);
  // 行星架（静止，在后面）
  {
    const parts = [];
    for (let i = 0; i < 3; i++) {
      const a = A0 + i * TAU / 3;
      parts.push(rod(new V3(0, 0, -0.04), new V3(Math.cos(a) * (rs + rp), Math.sin(a) * (rs + rp), -0.04), 0.016, 6));
      const ax = new THREE.CylinderGeometry(0.012, 0.012, 0.09, 6); ax.applyMatrix4(mtx(Math.cos(a) * (rs + rp), Math.sin(a) * (rs + rp), 0, PI / 2, 0, 0)); parts.push(ax);
    }
    const hub = new THREE.CylinderGeometry(0.05, 0.05, 0.05, 12); hub.applyMatrix4(mtx(0, 0, -0.04, PI / 2, 0, 0)); parts.push(hub);
    face.add(new THREE.Mesh(mergeGeos(parts), M.steel));
    // 日轮中心的发光法眼
    const eye = new THREE.Mesh(new THREE.IcosahedronGeometry(0.045, 1), M.glow);
    eye.position.z = 0.03; face.add(eye);
  }
  // 外圈：黄铜细环 + 24 根发光刻度 + 6 个铜珠，反向慢转
  const halo = new THREE.Group();
  face.add(halo);
  halo.add(new THREE.Mesh(new THREE.TorusGeometry(rr + 0.09, 0.011, 6, 64), M.brass));
  {
    const tickGeo = new THREE.BoxGeometry(0.012, 0.045, 0.012);
    const ticksIM = new THREE.InstancedMesh(tickGeo, M.rune, 24);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 24; i++) {
      const a = i / 24 * TAU, r = rr + 0.09 + (i % 2 ? 0.03 : 0.038);
      dummy.position.set(Math.cos(a) * r, Math.sin(a) * r, 0); dummy.rotation.set(0, 0, a - PI / 2); dummy.scale.set(1, i % 2 ? 0.6 : 1, 1); dummy.updateMatrix();
      ticksIM.setMatrixAt(i, dummy.matrix);
    }
    halo.add(ticksIM);
    const beads = [];
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.26; const b = new THREE.SphereGeometry(0.02, 8, 6); b.applyMatrix4(mtx(Math.cos(a) * (rr + 0.09), Math.sin(a) * (rr + 0.09), 0)); beads.push(b); }
    halo.add(new THREE.Mesh(mergeGeos(beads), M.bronze));
  }

  // 屋脊宝顶：一大两小三只齿轮竖在正脊中间，咬合反向转
  const RG = { m: 0.029, n1: 16, n2: 9 };
  const r1 = RG.m * RG.n1 / 2, r2 = RG.m * RG.n2 / 2, p1 = TAU / RG.n1, p2 = TAU / RG.n2;
  const crown = new THREE.Group();
  crown.position.set(0, RF.yr + 0.41, 0);
  crown.rotation.y = PI / 2;
  group.add(crown);
  const bigG = new THREE.Mesh(gearGeo(RG.n1, r1, { thick: 0.045, spokes: 5, hubR: 0.05, rimW: 0.03, spokeW: 0.035, bore: 0.018 }), M.brass);
  crown.add(bigG);
  const smallG = [];
  const smallGeo = gearGeo(RG.n2, r2, { thick: 0.04, spokes: 3, hubR: 0.035, rimW: 0.022, spokeW: 0.025, bore: 0.012 });
  for (const a of [-PI / 16, PI + PI / 16]) {
    const m = new THREE.Mesh(smallGeo, M.bronze);
    m.position.set(Math.cos(a) * (r1 + r2), Math.sin(a) * (r1 + r2), 0.0);
    crown.add(m);
    smallG.push({ m, phi0: a + PI - 0.725 * p2 });
  }
  {
    // 支架：从正脊伸上来的铜柱和横担
    const parts = [rod(new V3(0, -0.36, -0.05), new V3(0, 0, -0.05), 0.022, 8)];
    for (const s of smallG) parts.push(rod(new V3(0, 0, -0.05), new V3(s.m.position.x, s.m.position.y, -0.05), 0.014, 6));
    const hub = new THREE.CylinderGeometry(0.03, 0.03, 0.11, 10); hub.applyMatrix4(mtx(0, 0, 0, PI / 2, 0, 0)); parts.push(hub);
    for (const s of smallG) { const h = new THREE.CylinderGeometry(0.02, 0.02, 0.1, 8); h.applyMatrix4(mtx(s.m.position.x, s.m.position.y, 0, PI / 2, 0, 0)); parts.push(h); }
    crown.add(new THREE.Mesh(mergeGeos(parts), M.copper));
  }

  // ======================================================================
  // 11. 铆钉、冰凌、小灯泡（实例化）
  // ======================================================================
  {
    const n = rivets.length / 3;
    const im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.014, 6, 3, 0, TAU, 0, PI / 2), M.brass, n);
    const d = new THREE.Object3D();
    for (let i = 0; i < n; i++) { d.position.set(rivets[i * 3], rivets[i * 3 + 1], rivets[i * 3 + 2]); d.updateMatrix(); im.setMatrixAt(i, d.matrix); }
    im.name = 'rivets';
    group.add(im);
  }
  {
    const im = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 5, 1), M.ice, icicles.length);
    const d = new THREE.Object3D();
    icicles.forEach(([x, y, z, L, r], i) => { d.position.set(x, y - L / 2, z); d.rotation.set(PI, 0, 0); d.scale.set(r, L, r); d.updateMatrix(); im.setMatrixAt(i, d.matrix); });
    im.name = 'icicles';
    snowG.add(im);
  }
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.022, 8, 6), M.bulb, bulbPts.length);
  {
    const d = new THREE.Object3D();
    bulbPts.forEach((p, i) => { d.position.copy(p); d.updateMatrix(); bulbs.setMatrixAt(i, d.matrix); });
    bulbs.name = 'bulbs';
    group.add(bulbs);
  }
  for (const f of filaments) group.add(f);

  // 电火花：显示器堆顶上的电缆接头，时不时迸一下
  const sparkMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.2, 1.2), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  const SPN = 10;
  const sparks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.008, 0.008, 0.05), sparkMat, SPN);
  const sparkOrigin = new V3(SX - 0.3, R3 + 0.25, -1.05);
  const sparkVel = [];
  for (let i = 0; i < SPN; i++) sparkVel.push(new V3());
  sparks.visible = false;
  sparks.frustumCulled = false;
  group.add(sparks);

  // ---------- 合并静态件 ----------
  for (const [mat, list] of bins) {
    const mesh = new THREE.Mesh(mergeGeos(list), mat);
    mesh.name = 'scrap_' + (mat.name || 'part');
    (mat.userData.snow ? snowG : group).add(mesh);
  }

  // ---------- 灯光：最多两盏点光，不投影 ----------
  const lampIn = new THREE.PointLight('#ffae4d', 3.2, 5.5, 2);
  lampIn.position.set(-0.2, 1.95, -0.3);
  group.add(lampIn);
  const lampRing = new THREE.PointLight('#ffb347', 1.2, 3.2, 2);
  lampRing.position.set(1.05, 1.75, 0.35);
  group.add(lampRing);

  // ---------- 动画 ----------
  const dummy = new THREE.Object3D();
  let sparkT = -1, nextSpark = 2.5;
  let ownT = 0;
  function tick(t = 0, dt = 0) {
    // 后备时钟：调用方没给时间时，自己累加 dt
    ownT += dt || 0;
    if (!(t > 0)) t = ownT;
    // 齿轮：外齿圈 & 行星轮按齿数比反向转
    const ws = 0.35;
    const phS = A0 - 0.225 * ps + ws * t;
    sun.rotation.z = phS;
    for (const p of planets) p.m.rotation.z = p.phi0 - ws * t * NS / NP;
    ringG.rotation.z = A0 - 0.225 * pr - ws * t * NS / NR;
    halo.rotation.z = 0.12 * t;
    const wc = 0.22;
    bigG.rotation.z = -PI / 16 - 0.225 * p1 + wc * t;
    for (const s of smallG) s.m.rotation.z = s.phi0 - wc * t * RG.n1 / RG.n2;
    // 显示器：亮度抖动、波形滚动、雷达转、偶尔整屏上滚
    screenTexes[0].offset.x = (t * 0.25) % 1;
    screenTexes[1].center.set(0.5, 0.5); screenTexes[1].rotation = -t * 1.3;
    screenTexes[3].offset.x = Math.sin(t * 0.7) * 0.04;
    const roll = (t % 7.3) < 0.35 ? ((t % 7.3) / 0.35) : 0;
    screenTexes[2].offset.y = roll;
    for (const s of screens) s.mat.emissiveIntensity = s.base * (0.9 + 0.08 * Math.sin(t * 31 + s.phase) + 0.06 * Math.sin(t * 7.3 + s.phase * 2));
    // 电子管灯丝、灯泡呼吸
    M.glow.emissiveIntensity = 2.2 + 0.25 * Math.sin(t * 2.1) + 0.12 * Math.sin(t * 17.3);
    M.bulb.emissiveIntensity = 1.4 + 0.15 * Math.sin(t * 1.7);
    M.rune.emissiveIntensity = 1.6 + 0.4 * Math.sin(t * 1.3);
    lampIn.intensity = 3.2 * (0.94 + 0.04 * Math.sin(t * 23) + 0.03 * Math.sin(t * 5.1));
    // 灯笼轻轻晃
    for (const l of lanterns) { l.g.rotation.x = 0.05 * Math.sin(t * 1.1 + l.ph); l.g.rotation.z = 0.04 * Math.sin(t * 0.83 + l.ph * 2); }
    // 电火花
    if (sparkT < 0 && t > nextSpark) {
      sparkT = 0; sparks.visible = true;
      for (const v of sparkVel) v.set((Math.random() - 0.3) * 1.2, Math.random() * 1.0 + 0.2, (Math.random() - 0.5) * 1.2);
      nextSpark = t + 2 + Math.random() * 4;
    }
    if (sparkT >= 0) {
      sparkT += Math.max(dt, 0.016);
      const k = sparkT;
      for (let i = 0; i < SPN; i++) {
        const v = sparkVel[i];
        dummy.position.set(sparkOrigin.x + v.x * k, sparkOrigin.y + v.y * k - 4.9 * k * k, sparkOrigin.z + v.z * k);
        dummy.lookAt(dummy.position.x + v.x, dummy.position.y + v.y - 9.8 * k, dummy.position.z + v.z);
        dummy.scale.setScalar(Math.max(0, 1 - k / 0.4));
        dummy.updateMatrix(); sparks.setMatrixAt(i, dummy.matrix);
      }
      sparks.instanceMatrix.needsUpdate = true;
      sparkMat.opacity = Math.max(0, 1 - k / 0.4);
      if (sparkT > 0.4) { sparkT = -1; sparks.visible = false; }
    }
  }
  tick(0, 0);

  return {
    group,
    tick,
    dispose() {
      for (const t of textures) t.dispose();
      sparkMat.dispose();
    },
  };
}
