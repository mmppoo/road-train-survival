// 玄门摊位 · 鼠王丹房（shop_rat）
// 一座小巧的中式炼丹亭：朱漆木构、青绿琉璃瓦、翘角飞檐、檐角铜铃；侧前方三足青铜丹鼎，鼎口透玉绿灵火；
// 后墙整面药柜，架上瓷瓶葫芦；檐下成束草药；空白黄纸符箓随风轻摆；亭前两级石阶；屋顶积雪（seasonSnow）。
// 坐标：地面 y=0，开口朝局部 +X，宽沿 Z。全部代码建模，贴图用 canvas 现画，不加载外部资源。

export function build(THREE, kit) {
  const group = new THREE.Group();
  group.name = 'stall_shop_rat';
  const snow = new THREE.Group();
  snow.name = 'seasonSnow';
  group.add(snow);

  const textures = [];
  const JADE = new THREE.Color('#5dffb0');
  const PT = 0.3; // 台基顶面高度

  // ---------- 小工具 ----------
  let seed = 20261212;
  const rnd = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const rr = (a, b) => a + (b - a) * rnd();
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3();
  const UP = new THREE.Vector3(0, 1, 0);
  const weather = (m, o) => { try { if (kit && typeof kit.weatherMaterial === 'function') kit.weatherMaterial(m, o); } catch (e) { /* 做旧失败就用原材质 */ } return m; };

  // 矩阵：位置 p、欧拉角 r 或四元数 q、缩放 s
  function mtx(p = [0, 0, 0], r = [0, 0, 0], s = 1) {
    const m = new THREE.Matrix4();
    if (r && r.isQuaternion) _q.copy(r); else _q.setFromEuler(_e.set(r[0], r[1], r[2]));
    if (typeof s === 'number') _s.set(s, s, s); else _s.set(s[0], s[1], s[2]);
    return m.compose(_v.set(p[0], p[1], p[2]), _q, _s);
  }
  // 沿方向摆放：圆柱（沿 Y）从 a 到 b
  function along(a, b, rad = 1) {
    const d = new THREE.Vector3().subVectors(b, a); const len = d.length();
    const q = new THREE.Quaternion().setFromUnitVectors(UP, d.normalize());
    const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
    return new THREE.Matrix4().compose(mid, q, new THREE.Vector3(rad, len, rad));
  }
  function mesh(geo, mat, m, parent = group) {
    const o = new THREE.Mesh(geo, mat);
    if (m) { o.matrixAutoUpdate = true; m.decompose(o.position, o.quaternion, o.scale); }
    parent.add(o); return o;
  }
  function inst(geo, mat, mats, parent = group, colors) {
    const im = new THREE.InstancedMesh(geo, mat, mats.length);
    mats.forEach((m, i) => im.setMatrixAt(i, m));
    if (colors) colors.forEach((c, i) => im.setColorAt(i, c));
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.computeBoundingSphere?.();
    parent.add(im); return im;
  }
  // 合并几何（同材质的静态件合成一个网格，省网格数）
  function merge(list) {
    const parts = [];
    let n = 0;
    for (const [g0, m] of list) {
      const g = g0.index ? g0.toNonIndexed() : g0.clone();
      if (m) g.applyMatrix4(m);
      if (!g.attributes.normal) g.computeVertexNormals();
      parts.push(g); n += g.attributes.position.count;
    }
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
    let o = 0;
    for (const g of parts) {
      const c = g.attributes.position.count;
      pos.set(g.attributes.position.array, o * 3);
      nor.set(g.attributes.normal.array, o * 3);
      if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2);
      o += c; g.dispose();
    }
    for (const [g0] of list) g0.dispose();
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    out.computeBoundingSphere();
    return out;
  }
  // 不让发光/半透明件在地上投出硬影：阴影深度材质全部丢弃
  const noShadowDepth = new THREE.MeshDepthMaterial({ alphaTest: 1.5 });
  const noShadow = (o) => { o.customDepthMaterial = noShadowDepth; o.castShadow = false; return o; };

  function canvasTex(w, h, draw, { repeat = [1, 1], srgb = true } = {}) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); draw(g, w, h);
    const t = new THREE.CanvasTexture(c);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]);
    t.anisotropy = 4; textures.push(t); return t;
  }
  function blotches(g, w, h, n, colorFn, rMin, rMax) {
    for (let i = 0; i < n; i++) {
      const x = rnd() * w, y = rnd() * h, r = rr(rMin, rMax);
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      const c = colorFn(i);
      gr.addColorStop(0, c); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    }
  }
  function grain(g, w, h, base, dark, light, lines = 60) {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < lines; i++) {
      const y0 = rnd() * h, amp = rr(1, 5), f = rr(0.005, 0.03), ph = rnd() * 6;
      g.strokeStyle = rnd() < 0.6 ? dark : light; g.globalAlpha = rr(0.08, 0.3); g.lineWidth = rr(0.6, 2.2);
      g.beginPath();
      for (let x = 0; x <= w; x += 8) { const y = y0 + Math.sin(x * f + ph) * amp + Math.sin(x * f * 3.1) * amp * 0.3; x ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.stroke();
    }
    g.globalAlpha = 1;
  }

  // ---------- 贴图 ----------
  const texLacquer = canvasTex(256, 256, (g, w, h) => {
    grain(g, w, h, '#8a2216', '#4a0c08', '#b04a2a', 50);
    blotches(g, w, h, 30, () => 'rgba(40,6,4,0.18)', 10, 40);
    g.strokeStyle = 'rgba(30,4,2,0.35)'; g.lineWidth = 0.7; // 漆面细裂纹
    for (let i = 0; i < 40; i++) { let x = rnd() * w, y = rnd() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += rr(-14, 14); y += rr(-14, 14); g.lineTo(x, y); } g.stroke(); }
  });
  const texDark = canvasTex(256, 256, (g, w, h) => {
    grain(g, w, h, '#4b2a1a', '#22110a', '#7a4a2c', 80);
    blotches(g, w, h, 20, () => 'rgba(15,8,4,0.2)', 8, 30);
  });
  const texStone = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#7d8084'; g.fillRect(0, 0, w, h);
    blotches(g, w, h, 160, () => (rnd() < 0.5 ? `rgba(40,44,50,${rr(0.05, 0.2)})` : `rgba(190,196,204,${rr(0.04, 0.14)})`), 4, 26);
    for (let i = 0; i < 1800; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '20,22,26' : '220,224,230'},${rr(0.05, 0.25)})`; g.fillRect(rnd() * w, rnd() * h, 1.5, 1.5); }
    g.strokeStyle = 'rgba(25,27,30,0.75)'; g.lineWidth = 2.5; // 石板缝
    g.strokeRect(1, 1, w - 2, h - 2);
    g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h / 2); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.moveTo(w * 0.3, h / 2); g.lineTo(w * 0.3, h); g.stroke();
  }, { repeat: [0.85, 0.85] });
  const texTile = canvasTex(128, 128, (g, w, h) => {
    // 板瓦面：一列一垄，横向有搭接
    const gr = g.createLinearGradient(0, 0, w, 0);
    gr.addColorStop(0, '#123a2e'); gr.addColorStop(0.5, '#3f9474'); gr.addColorStop(1, '#123a2e');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += h / 2) {
      const lg = g.createLinearGradient(0, y, 0, y + h / 2);
      lg.addColorStop(0, 'rgba(0,0,0,0.45)'); lg.addColorStop(0.15, 'rgba(255,255,255,0.12)'); lg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = lg; g.fillRect(0, y, w, h / 2);
    }
    blotches(g, w, h, 12, () => 'rgba(10,20,16,0.25)', 6, 20);
  });
  const texBronze = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#9a7440'; g.fillRect(0, 0, w, h);
    blotches(g, w, h, 60, () => `rgba(60,38,16,${rr(0.15, 0.4)})`, 6, 30);
    // 铜绿：下半部分更多，并有往下淌的痕
    blotches(g, w, h, 90, (i) => `rgba(${rnd() < 0.5 ? '70,150,120' : '96,176,140'},${rr(0.25, 0.6)})`, 4, 22);
    for (let i = 0; i < 40; i++) { const x = rnd() * w, y = rnd() * h * 0.6; const lg = g.createLinearGradient(0, y, 0, y + rr(20, 70)); lg.addColorStop(0, 'rgba(80,165,130,0.5)'); lg.addColorStop(1, 'rgba(80,165,130,0)'); g.fillStyle = lg; g.fillRect(x, y, rr(2, 5), 70); }
    for (let i = 0; i < 600; i++) { g.fillStyle = `rgba(240,200,120,${rr(0.05, 0.2)})`; g.fillRect(rnd() * w, rnd() * h, 1, 1); }
  });
  const texPaint = canvasTex(512, 64, (g, w, h) => {
    // 额枋彩画：青绿底、金线、旋花圆（纯图案）
    g.fillStyle = '#1d4f5a'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#2f7a6a'; g.fillRect(0, 8, w, h - 16);
    g.strokeStyle = '#c9a24a'; g.lineWidth = 3; g.strokeRect(2, 4, w - 4, h - 8);
    for (const cx of [w * 0.12, w * 0.5, w * 0.88]) {
      for (const r of [22, 15, 8]) { g.beginPath(); g.arc(cx, h / 2, r, 0, Math.PI * 2); g.fillStyle = r === 22 ? '#183f6b' : r === 15 ? '#3b8d8a' : '#e0c070'; g.fill(); g.strokeStyle = '#d8b65a'; g.lineWidth = 1.5; g.stroke(); }
      for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; g.beginPath(); g.ellipse(cx + Math.cos(a) * 26, h / 2 + Math.sin(a) * 26 * 0.9, 6, 3, a, 0, Math.PI * 2); g.fillStyle = '#5fb7a4'; g.fill(); }
    }
    g.strokeStyle = '#d8b65a'; g.lineWidth = 2;
    for (const x of [w * 0.28, w * 0.34, w * 0.66, w * 0.72]) { g.beginPath(); g.moveTo(x, 8); g.lineTo(x + 10, h / 2); g.lineTo(x, h - 8); g.stroke(); }
  });
  const texSoffit = canvasTex(128, 128, (g, w, h) => {
    // 檐下望板 + 椽子：深红木条纹
    g.fillStyle = '#3a1a12'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 32) { const lg = g.createLinearGradient(x, 0, x + 18, 0); lg.addColorStop(0, '#4a1c12'); lg.addColorStop(0.5, '#8a3020'); lg.addColorStop(1, '#3a140c'); g.fillStyle = lg; g.fillRect(x + 4, 0, 18, h); }
  });
  const texPaper = canvasTex(64, 256, (g, w, h) => {
    // 空白符纸：黄纸纤维 + 朱红边框与一枚圆印（不写字）
    g.fillStyle = '#d8b24c'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 400; i++) { g.strokeStyle = `rgba(${rnd() < 0.5 ? '150,110,40' : '250,230,160'},${rr(0.08, 0.25)})`; g.lineWidth = 0.6; const x = rnd() * w, y = rnd() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rr(-3, 3), y + rr(4, 12)); g.stroke(); }
    g.strokeStyle = '#a8241a'; g.lineWidth = 3; g.strokeRect(5, 5, w - 10, h - 10);
    g.lineWidth = 1.2; g.strokeRect(10, 10, w - 20, h - 20);
    g.beginPath(); g.arc(w / 2, 40, 13, 0, Math.PI * 2); g.lineWidth = 3; g.stroke();
    g.beginPath(); g.arc(w / 2, 40, 5, 0, Math.PI * 2); g.fillStyle = '#a8241a'; g.fill();
    blotches(g, w, h, 10, () => 'rgba(120,80,30,0.2)', 6, 18);
  });
  const texSmoke = canvasTex(64, 64, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    gr.addColorStop(0, 'rgba(255,255,255,0.85)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  const texFlame = canvasTex(64, 128, (g, w, h) => {
    // 竖长的火苗：底部宽亮、顶部收尖变淡
    for (let y = 0; y < h; y++) {
      const t = 1 - y / h;               // 0 顶 → 1 底
      const half = w * 0.5 * Math.pow(t, 1.1) * (1 - Math.pow(t, 8) * 0.45) + 0.5;
      const gr = g.createLinearGradient(w / 2 - half, 0, w / 2 + half, 0);
      const a = Math.pow(t, 0.8) * 0.95;
      gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, `rgba(255,255,255,${a})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(w / 2 - half, y, half * 2, 1);
    }
  }, { repeat: [1, 1] });
  texFlame.wrapS = texFlame.wrapT = THREE.ClampToEdgeWrapping;
  const texSnow = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#e4ecf3'; g.fillRect(0, 0, w, h);
    blotches(g, w, h, 60, () => `rgba(150,170,195,${rr(0.06, 0.18)})`, 4, 18);
    for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(255,255,255,${rr(0.2, 0.6)})`; g.fillRect(rnd() * w, rnd() * h, 1, 1); }
  }, { repeat: [2, 2] });

  // ---------- 材质 ----------
  const matLacquer = weather(new THREE.MeshPhysicalMaterial({ color: '#ffffff', map: texLacquer, roughness: 0.38, clearcoat: 0.55, clearcoatRoughness: 0.28 }), { grime: 0.28, rust: 0.0, scale: 5 });
  const matDark = weather(new THREE.MeshStandardMaterial({ color: '#ffffff', map: texDark, roughness: 0.55 }), { grime: 0.3, rust: 0, scale: 6, seed: 2 });
  const matStone = weather(new THREE.MeshStandardMaterial({ color: '#ffffff', map: texStone, roughness: 0.88 }), { grime: 0.45, rust: 0.05, scale: 3, seed: 5 });
  const matTile = new THREE.MeshPhysicalMaterial({ color: '#ffffff', map: texTile, roughness: 0.28, clearcoat: 0.7, clearcoatRoughness: 0.18 });
  const matGlaze = new THREE.MeshPhysicalMaterial({ color: '#2f8a68', roughness: 0.22, clearcoat: 0.85, clearcoatRoughness: 0.12, metalness: 0.05 });
  const matGlazeDark = new THREE.MeshPhysicalMaterial({ color: '#1f5e4a', roughness: 0.25, clearcoat: 0.8, clearcoatRoughness: 0.15 });
  const matGold = new THREE.MeshStandardMaterial({ color: '#c9a050', metalness: 0.7, roughness: 0.35 });
  const matBronze = weather(new THREE.MeshStandardMaterial({ color: '#ffffff', map: texBronze, metalness: 0.32, roughness: 0.42 }), { grime: 0.2, rust: 0.12, scale: 9, seed: 9 });
  const matBrass = new THREE.MeshStandardMaterial({ color: '#c8a05a', metalness: 0.65, roughness: 0.32 });
  const matPaint = new THREE.MeshStandardMaterial({ color: '#ffffff', map: texPaint, roughness: 0.6 });
  const matTeal = new THREE.MeshStandardMaterial({ color: '#246a62', roughness: 0.5 });
  const matSoffit = new THREE.MeshStandardMaterial({ color: '#ffffff', map: texSoffit, roughness: 0.75, side: THREE.DoubleSide });
  const matJade = new THREE.MeshPhysicalMaterial({ color: '#3aa883', roughness: 0.2, clearcoat: 0.9, clearcoatRoughness: 0.1, emissive: '#0f3a2a', emissiveIntensity: 0.4 });
  const matPorcelain = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08 });
  const matGourd = new THREE.MeshStandardMaterial({ color: '#c08a3e', roughness: 0.45 });
  const matCloth = new THREE.MeshStandardMaterial({ color: '#9c2418', roughness: 0.85 });
  const matPaperWin = new THREE.MeshStandardMaterial({ color: '#a8946a', roughness: 0.95, emissive: '#ffb070', emissiveIntensity: 0.05, side: THREE.DoubleSide });
  const matHerb = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.85, side: THREE.DoubleSide });
  const matString = new THREE.MeshStandardMaterial({ color: '#3a2a1c', roughness: 0.9 });
  const matTalisman = new THREE.MeshStandardMaterial({ color: '#ffffff', map: texPaper, roughness: 0.9, side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: texPaper, emissiveIntensity: 0.22 });
  const matSnow = new THREE.MeshStandardMaterial({ color: '#d0dbe6', map: texSnow, roughness: 0.82 });
  const matCoal = new THREE.MeshStandardMaterial({ color: '#1a1512', roughness: 0.9, emissive: '#2aff9a', emissiveIntensity: 0.35 });
  const matGlowCore = new THREE.MeshStandardMaterial({ color: '#0a1a14', emissive: '#22d080', emissiveIntensity: 1.5, roughness: 1 });
  const matLantern = new THREE.MeshStandardMaterial({ color: '#0f3a2a', emissive: '#2fa872', emissiveIntensity: 1.7, roughness: 0.6 });
  const matPill = new THREE.MeshStandardMaterial({ color: '#1a3a2a', emissive: JADE, emissiveIntensity: 1.7, roughness: 0.3 });
  const matLampFlame = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffc070').multiplyScalar(2.2), transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending });

  // ================= 台基与石阶 =================
  function roundRectShape(x0, y0, x1, y1, r) {
    const s = new THREE.Shape();
    s.moveTo(x0 + r, y0); s.lineTo(x1 - r, y0); s.quadraticCurveTo(x1, y0, x1, y0 + r);
    s.lineTo(x1, y1 - r); s.quadraticCurveTo(x1, y1, x1 - r, y1); s.lineTo(x0 + r, y1);
    s.quadraticCurveTo(x0, y1, x0, y1 - r); s.lineTo(x0, y0 + r); s.quadraticCurveTo(x0, y0, x0 + r, y0);
    return s;
  }
  // 平放的挤出板：x 范围、z 范围、底高、厚度
  function slab(x0, x1, z0, z1, y, th, bevel = 0.02) {
    const g = new THREE.ExtrudeGeometry(roundRectShape(x0 + bevel, -z1 + bevel, x1 - bevel, -z0 - bevel, 0.02), { depth: th - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 3 });
    g.rotateX(-Math.PI / 2); g.translate(0, y + bevel, 0);
    return g;
  }
  {
    const PX0 = -1.1, PX1 = 1.2, PZ = 1.78;
    const parts = [
      [slab(PX0 - 0.05, PX1 + 0.05, -PZ - 0.05, PZ + 0.05, 0, 0.06)],          // 土衬石
      [slab(PX0, PX1, -PZ, PZ, 0.05, 0.19, 0.015)],                               // 台身
      [slab(PX0 - 0.03, PX1 + 0.03, -PZ - 0.03, PZ + 0.03, 0.23, 0.07, 0.02)],  // 阶条石
      [slab(1.15, 1.56, -0.62, 1.12, 0, 0.1, 0.015)],                              // 下级踏步
      [slab(1.15, 1.38, -0.62, 1.12, 0.09, 0.11, 0.015)],                           // 上级踏步
    ];
    // 垂带石（踏步两侧斜石）
    const sh = new THREE.Shape(); sh.moveTo(1.2, 0); sh.lineTo(1.6, 0); sh.lineTo(1.6, 0.08); sh.lineTo(1.2, PT); sh.lineTo(1.2, 0);
    for (const z of [-0.74, 1.12]) {
      const g = new THREE.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1 });
      g.translate(0, 0, z); parts.push([g]);
    }
    // 柱础（鼓形石墩）
    const baseProf = [[0, 0], [0.15, 0], [0.16, 0.02], [0.155, 0.05], [0.14, 0.08], [0.115, 0.1], [0.1, 0.105], [0, 0.105]].map(([x, y]) => new THREE.Vector2(x, y));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) parts.push([new THREE.LatheGeometry(baseProf, 16), mtx([sx * 0.78, PT, sz * 1.42])]);
    const plat = mesh(merge(parts), matStone);
    plat.name = 'platform';
  }

  // ================= 柱、梁、斗拱、挂落 =================
  const CX = 0.78, CZ = 1.42, BEAM_B = 2.32, BEAM_T = 2.52;
  {
    // 柱子（略收分）
    const colGeo = new THREE.CylinderGeometry(0.075, 0.085, BEAM_T - PT - 0.1, 18, 1);
    const cols = [];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) cols.push(mtx([sx * CX, PT + 0.1 + (BEAM_T - PT - 0.1) / 2, sz * CZ]));
    inst(colGeo, matLacquer, cols);
    // 额枋（彩画）+ 平板枋
    const beams = [];
    const bx = new THREE.BoxGeometry(1, 1, 1);
    for (const sx of [-1, 1]) beams.push([bx.clone(), mtx([sx * CX, (BEAM_B + BEAM_T) / 2, 0], [0, Math.PI / 2, 0], [CZ * 2 + 0.2, BEAM_T - BEAM_B, 0.12])]);
    for (const sz of [-1, 1]) beams.push([bx.clone(), mtx([0, (BEAM_B + BEAM_T) / 2, sz * CZ], [0, 0, 0], [CX * 2 + 0.2, BEAM_T - BEAM_B, 0.12])]);
    mesh(merge(beams), matPaint);
    const planks = [];
    for (const sx of [-1, 1]) planks.push([bx.clone(), mtx([sx * CX, BEAM_T + 0.025, 0], [0, 0, 0], [0.17, 0.05, CZ * 2 + 0.3])]);
    for (const sz of [-1, 1]) planks.push([bx.clone(), mtx([0, BEAM_T + 0.025, sz * CZ], [0, 0, 0], [CX * 2 + 0.3, 0.05, 0.17])]);
    // 柱头箍
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) planks.push([new THREE.CylinderGeometry(0.095, 0.095, 0.05, 18), mtx([sx * CX, BEAM_B - 0.04, sz * CZ])]);
    mesh(merge(planks), matTeal);

    // 斗拱：坐斗 + 十字拱 + 三个小升
    const dgBlocks = [], dgArms = [];
    const sets = [];
    for (const sx of [-1, 1]) for (const z of [-CZ, -0.47, 0.47, CZ]) sets.push([sx * CX, z, sx, 0]);
    for (const sz of [-1, 1]) sets.push([0, sz * CZ, 0, sz]);
    const y0 = BEAM_T + 0.05;
    for (const [x, z, ox, oz] of sets) {
      dgBlocks.push(mtx([x, y0 + 0.035, z], [0, 0, 0], [0.11, 0.07, 0.11]));
      // 顺身拱
      const alongZ = ox !== 0;
      dgArms.push(mtx([x, y0 + 0.095, z], [0, alongZ ? Math.PI / 2 : 0, 0], [0.34, 0.05, 0.06]));
      // 出跳拱（向外挑）
      dgArms.push(mtx([x + ox * 0.08, y0 + 0.1, z + oz * 0.08], [0, alongZ ? 0 : Math.PI / 2, 0], [0.3, 0.06, 0.06]));
      for (const k of [-1, 0, 1]) {
        const px = alongZ ? x : x + k * 0.14, pz = alongZ ? z + k * 0.14 : z;
        dgBlocks.push(mtx([px, y0 + 0.145, pz], [0, 0, 0], [0.075, 0.05, 0.075]));
      }
      dgBlocks.push(mtx([x + ox * 0.2, y0 + 0.15, z + oz * 0.2], [0, 0, 0], [0.075, 0.05, 0.075]));
    }
    inst(bx, matTeal, dgBlocks);
    inst(new THREE.BoxGeometry(1, 1, 1), matLacquer, dgArms);

    // 挂落（正面额枋下的木雕花格）
    const bars = [];
    const gx = CX + 0.02, top = BEAM_B, bot = BEAM_B - 0.24, zA = -CZ + 0.09, zB = CZ - 0.09;
    const hbar = (y, z0, z1, t = 0.025) => bars.push(mtx([gx, y, (z0 + z1) / 2], [0, 0, 0], [0.03, t, z1 - z0]));
    const vbar = (z, y0b, y1b, t = 0.025) => bars.push(mtx([gx, (y0b + y1b) / 2, z], [0, 0, 0], [0.03, y1b - y0b, t]));
    hbar(top - 0.012, zA, zB); hbar(bot, zA + 0.22, zB - 0.22);
    // 两端下垂的“牙子”
    for (const s of [-1, 1]) {
      const zc = s < 0 ? zA : zB, zi = s < 0 ? zA + 0.22 : zB - 0.22;
      vbar(zc, bot - 0.2, top); vbar(zi, bot, top);
      hbar(bot - 0.2, Math.min(zc, zc - s * 0.09), Math.max(zc, zc - s * 0.09));
      vbar(zc - s * 0.09, bot - 0.2, bot - 0.08);
      hbar(bot - 0.08, Math.min(zc - s * 0.09, zi), Math.max(zc - s * 0.09, zi));
    }
    // 步步锦花格
    const span = (zB - 0.22) - (zA + 0.22), cells = 12, cw = span / cells;
    for (let i = 0; i <= cells; i++) vbar(zA + 0.22 + i * cw, bot, top, 0.02);
    for (let i = 0; i < cells; i++) {
      const z0 = zA + 0.22 + i * cw;
      if (i % 2 === 0) { hbar(bot + 0.08, z0, z0 + cw, 0.018); vbar(z0 + cw * 0.5, bot + 0.08, top, 0.018); }
      else { hbar(top - 0.08, z0, z0 + cw, 0.018); vbar(z0 + cw * 0.5, bot, top - 0.08, 0.018); }
    }
    inst(new THREE.BoxGeometry(1, 1, 1), matLacquer, bars);
    // 正中挂一面玉盘（抽象阵纹，无字）
    const disc = merge([
      [new THREE.CylinderGeometry(0.11, 0.11, 0.025, 32), mtx([0, 0, 0], [0, 0, Math.PI / 2])],
      [new THREE.TorusGeometry(0.11, 0.012, 6, 32), mtx([0, 0, 0], [0, Math.PI / 2, 0])],
    ]);
    const discM = mesh(disc, matGold, mtx([gx + 0.03, bot - 0.06, 0.12]));
    const discJ = mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.03, 8), matJade, mtx([gx + 0.04, bot - 0.06, 0.12], [0, 0, Math.PI / 2]));
    discJ.name = 'jadeDisc'; discM.name = 'goldDisc';
    // 侧面雀替（云纹托木）
    const qs = new THREE.Shape();
    qs.moveTo(0, 0); qs.lineTo(0.42, 0); qs.bezierCurveTo(0.36, -0.03, 0.3, -0.04, 0.27, -0.07);
    qs.bezierCurveTo(0.24, -0.11, 0.18, -0.1, 0.16, -0.13); qs.bezierCurveTo(0.12, -0.18, 0.06, -0.2, 0, -0.24); qs.lineTo(0, 0);
    const qGeo = new THREE.ExtrudeGeometry(qs, { depth: 0.05, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 1, curveSegments: 8 });
    qGeo.translate(0, 0, -0.025);
    const qList = [];
    for (const sz of [-1, 1]) {
      qList.push([qGeo.clone(), mtx([-CX + 0.08, BEAM_B, sz * CZ])]);
      qList.push([qGeo.clone(), mtx([CX - 0.08, BEAM_B, sz * CZ], [0, Math.PI, 0])]);
    }
    qGeo.dispose();
    mesh(merge(qList), matGold);
  }

  // ================= 屋顶（一个函数统管曲面：举折 + 起翘 + 出翘） =================
  const A = 1.22, B = 1.86, KH = 0.85, R = B - A * KH, Y0 = 2.6, H = 0.9, LIFT = 0.28, FLARE = 0.05;
  function roofP(x, z, off = 0, out = new THREE.Vector3()) {
    const dx = clamp((A - Math.abs(x)) / A, 0, 1), dz = clamp((B - Math.abs(z)) / (B - R), 0, 1);
    const s = Math.min(dx, dz), gap = Math.max(dx, dz) - s;
    const c = Math.pow(Math.max(0, 1 - gap / 0.75), 2);
    const e = Math.pow(1 - s, 2.2);
    const fl = 1 + FLARE * c * Math.pow(1 - s, 3);
    return out.set(x * fl, Y0 + H * (0.45 * s + 0.55 * s * s) + LIFT * c * e + off, z * fl);
  }
  const SIDES = [
    { P: (u) => [A, -B + 2 * B * u], Q: (px, pz) => [0, clamp(pz, -R, R)], len: 2 * B },
    { P: (u) => [-A, B - 2 * B * u], Q: (px, pz) => [0, clamp(pz, -R, R)], len: 2 * B },
    { P: (u) => [A - 2 * A * u, B], Q: () => [0, R], len: 2 * A },
    { P: (u) => [-A + 2 * A * u, -B], Q: () => [0, -R], len: 2 * A },
  ];
  // 放样一个坡面：v 从 v0(u) 到 1；offFn(u,v) 给竖向偏移
  function loft(side, nu, nv, offFn, wantUp, v0Fn = () => 0) {
    const S = SIDES[side];
    const pos = [], uv = [], idx = [];
    const p = new THREE.Vector3();
    for (let i = 0; i <= nu; i++) {
      const u = i / nu; const [px, pz] = S.P(u); const [qx, qz] = S.Q(px, pz);
      const v0 = v0Fn(u);
      for (let j = 0; j <= nv; j++) {
        const v = v0 + (1 - v0) * (j / nv);
        roofP(px + (qx - px) * v, pz + (qz - pz) * v, offFn(u, v), p);
        pos.push(p.x, p.y, p.z);
        uv.push(u * S.len / 0.2, v * 6);
      }
    }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const a = i * (nv + 1) + j, b = a + nv + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    // 朝向检查：取中间一格的法线
    const P3 = (k) => new THREE.Vector3(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]);
    const a0 = Math.floor(nu / 2) * (nv + 1) + 1;
    const n = new THREE.Vector3().subVectors(P3(a0 + nv + 1), P3(a0)).cross(new THREE.Vector3().subVectors(P3(a0 + 1), P3(a0)));
    if ((n.y > 0) !== wantUp) { for (let k = 0; k < idx.length; k += 3) { const t = idx[k + 1]; idx[k + 1] = idx[k + 2]; idx[k + 2] = t; } g.setIndex(idx); }
    g.computeVertexNormals();
    return g;
  }
  const RES = [[30, 12], [30, 12], [20, 12], [20, 12]];
  {
    const top = [], under = [];
    for (let s = 0; s < 4; s++) {
      top.push([loft(s, RES[s][0], RES[s][1], () => 0, true)]);
      under.push([loft(s, RES[s][0], 6, () => -0.09, false)]);
    }
    mesh(merge(top), matTile).name = 'roofTiles';
    mesh(merge(under), matSoffit).name = 'roofSoffit';
    // 连檐（檐口封边板）
    const fas = [];
    for (let s = 0; s < 4; s++) {
      const S = SIDES[s]; const n = RES[s][0];
      const pos = [], idx = [];
      const p = new THREE.Vector3();
      for (let i = 0; i <= n; i++) { const [px, pz] = S.P(i / n); roofP(px, pz, 0.01, p); pos.push(p.x, p.y, p.z); roofP(px, pz, -0.1, p); pos.push(p.x, p.y, p.z); }
      for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
      fas.push([g]);
    }
    const fm = mesh(merge(fas), new THREE.MeshStandardMaterial({ color: '#1e4d47', roughness: 0.55, side: THREE.DoubleSide }));
    fm.name = 'fascia';
  }
  // 筒瓦垄 + 瓦当 + 滴水
  {
    const rolls = [], ends = [], drips = [];
    const a = new THREE.Vector3();
    const addChannel = (pts, outward) => {
      for (let i = 0; i < pts.length - 1; i++) {
        const m = along(pts[i], pts[i + 1]);
        const e = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
        m.decompose(e, q, s); s.y *= 1.1;
        rolls.push(new THREE.Matrix4().compose(e, q, s));
      }
      const d = new THREE.Vector3().subVectors(pts[1], pts[0]).normalize();
      const p0 = pts[0].clone().addScaledVector(d, -0.012);
      ends.push(new THREE.Matrix4().compose(p0, new THREE.Quaternion().setFromUnitVectors(UP, d), new THREE.Vector3(1, 1, 1)));
    };
    const STEP = 0.135;
    // 前后坡：沿 x 方向的瓦垄
    for (const sx of [-1, 1]) {
      for (let z0 = -B + 0.12; z0 <= B - 0.1; z0 += 0.2) {
        const xEnd = Math.max(0, A - A * (B - Math.abs(z0)) / (B - R)) + 0.03;
        const n = Math.max(2, Math.ceil((A - xEnd) / STEP));
        const pts = [];
        for (let i = 0; i <= n; i++) pts.push(roofP(sx * (A - (A - xEnd) * i / n), z0, 0.028));
        addChannel(pts);
        // 滴水：两垄之间
        if (z0 + 0.2 <= B - 0.05) {
          roofP(sx * A, z0 + 0.1, -0.005, a);
          drips.push(mtx([a.x + sx * 0.012, a.y + 0.005, a.z], [0, sx > 0 ? Math.PI / 2 : -Math.PI / 2, 0]));
        }
      }
    }
    // 两山：沿 z 方向
    for (const sz of [-1, 1]) {
      for (let x0 = -A + 0.12; x0 <= A - 0.1; x0 += 0.2) {
        const zEnd = B - (B - R) * (A - Math.abs(x0)) / A - 0.03;
        if (B - zEnd < 0.12) continue;
        const n = Math.max(2, Math.ceil((B - zEnd) / STEP));
        const pts = [];
        for (let i = 0; i <= n; i++) pts.push(roofP(x0, sz * (B - (B - zEnd) * i / n), 0.028));
        addChannel(pts);
        if (x0 + 0.2 <= A - 0.05) {
          roofP(x0 + 0.1, sz * B, -0.005, a);
          drips.push(mtx([a.x, a.y + 0.005, a.z + sz * 0.012], [0, sz > 0 ? 0 : Math.PI, 0]));
        }
      }
    }
    const rollGeo = new THREE.CylinderGeometry(0.04, 0.04, 1, 8, 1, true);
    inst(rollGeo, matGlaze, rolls).name = 'tileRolls';
    const endGeo = new THREE.CylinderGeometry(0.046, 0.046, 0.028, 12);
    inst(endGeo, [matGlaze, matGold, matGold], ends).name = 'tileEnds';
    // 滴水：倒尖拱形小瓦片
    const ds = new THREE.Shape();
    ds.moveTo(-0.08, 0); ds.lineTo(0.08, 0); ds.quadraticCurveTo(0.07, -0.04, 0, -0.065); ds.quadraticCurveTo(-0.07, -0.04, -0.08, 0);
    const dGeo = new THREE.ExtrudeGeometry(ds, { depth: 0.02, bevelEnabled: false, curveSegments: 4 });
    inst(dGeo, matGlazeDark, drips).name = 'tileDrips';
  }
  // 正脊、垂脊、鸱吻、宝珠
  const tipPts = [];
  {
    const ridgeTop = Y0 + H;
    // 正脊：圆顶截面挤出
    const rs = new THREE.Shape();
    rs.moveTo(-0.075, -0.06); rs.lineTo(0.075, -0.06); rs.lineTo(0.075, 0.08); rs.quadraticCurveTo(0.075, 0.13, 0, 0.14); rs.quadraticCurveTo(-0.075, 0.13, -0.075, 0.08); rs.lineTo(-0.075, -0.06);
    const rg = new THREE.ExtrudeGeometry(rs, { depth: 2 * R + 0.16, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 6 });
    rg.translate(0, ridgeTop, -R - 0.08);
    const parts = [[rg]];
    // 正脊上的一条金线
    // 垂脊（四条，带上翘的脊头）
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const pts = [];
      for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push(roofP(sx * A * t, sz * (R + (B - R) * t), 0.045)); }
      const c = pts[pts.length - 1];
      const tip1 = c.clone().add(new THREE.Vector3(sx * 0.06, 0.06, sz * 0.06));
      const tip2 = c.clone().add(new THREE.Vector3(sx * 0.085, 0.17, sz * 0.085));
      pts.push(tip1, tip2);
      tipPts.push({ c, tip1, tip2, sx, sz });
      parts.push([new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.05, 7, false)]);
      parts.push([new THREE.SphereGeometry(0.05, 8, 6), mtx([tip2.x, tip2.y, tip2.z])]);
    }
    mesh(merge(parts), matGlazeDark).name = 'ridges';
    // 鸱吻（抽象卷尾）
    const cs = new THREE.Shape();
    cs.moveTo(0, 0); cs.lineTo(0.2, 0);
    cs.bezierCurveTo(0.22, 0.1, 0.18, 0.2, 0.1, 0.26);   // 内侧往上
    cs.bezierCurveTo(0.06, 0.3, 0.1, 0.36, 0.17, 0.34);  // 卷头
    cs.bezierCurveTo(0.2, 0.33, 0.21, 0.4, 0.14, 0.42);
    cs.bezierCurveTo(0.04, 0.44, -0.04, 0.36, -0.05, 0.27); // 外背
    cs.lineTo(-0.1, 0.25); cs.lineTo(-0.05, 0.2); cs.lineTo(-0.1, 0.16); cs.lineTo(-0.04, 0.12); cs.lineTo(-0.08, 0.07); cs.lineTo(-0.02, 0.05);
    cs.lineTo(0, 0);
    const cg = new THREE.ExtrudeGeometry(cs, { depth: 0.07, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 10 });
    cg.translate(0, 0, -0.035);
    const cl = [];
    cl.push([cg.clone(), mtx([0, ridgeTop + 0.07, -R - 0.06], [0, -Math.PI / 2, 0])]);
    cl.push([cg.clone(), mtx([0, ridgeTop + 0.07, R + 0.06], [0, Math.PI / 2, 0])]);
    cg.dispose();
    mesh(merge(cl), matGlaze).name = 'chiwen';
    // 宝珠：莲座 + 玉珠 + 火焰
    const lotus = new THREE.LatheGeometry([[0, 0], [0.08, 0], [0.1, 0.03], [0.07, 0.05], [0.09, 0.07], [0.05, 0.09], [0, 0.09]].map(([x, y]) => new THREE.Vector2(x, y)), 16);
    mesh(lotus, matGold, mtx([0, ridgeTop + 0.12, 0]));
    const pearl = mesh(new THREE.SphereGeometry(0.075, 20, 14), matPill, mtx([0, ridgeTop + 0.28, 0]));
    pearl.name = 'ridgePearl';
    const fs = new THREE.Shape();
    fs.moveTo(-0.13, 0); fs.quadraticCurveTo(-0.16, 0.12, -0.06, 0.2); fs.quadraticCurveTo(-0.08, 0.12, -0.02, 0.1);
    fs.quadraticCurveTo(0, 0.2, 0.05, 0.26); fs.quadraticCurveTo(0.04, 0.16, 0.08, 0.12); fs.quadraticCurveTo(0.1, 0.18, 0.08, 0.22);
    fs.quadraticCurveTo(0.17, 0.12, 0.13, 0); fs.lineTo(-0.13, 0);
    const fg = new THREE.ExtrudeGeometry(fs, { depth: 0.015, bevelEnabled: false, curveSegments: 6 });
    fg.translate(0, 0, -0.0075);
    const fl2 = merge([[fg.clone(), mtx([0, 0, 0], [0, Math.PI / 2, 0])], [fg.clone(), mtx([0, 0, 0], [0, 0, 0])]]);
    fg.dispose();
    noShadow(mesh(fl2, new THREE.MeshStandardMaterial({ color: '#0d2a1e', emissive: JADE, emissiveIntensity: 1.2, roughness: 0.5 }), mtx([0, ridgeTop + 0.17, 0], [0, Math.PI / 4, 0], 0.95)));
  }
  // 檐角铜铃
  const bells = [];
  {
    const bellGeo = new THREE.LatheGeometry([[0, 0.09], [0.02, 0.09], [0.03, 0.075], [0.035, 0.03], [0.05, 0], [0.045, -0.005], [0, -0.005]].map(([x, y]) => new THREE.Vector2(x, y)), 12);
    bellGeo.translate(0, -0.2, 0);
    const strGeo = new THREE.CylinderGeometry(0.004, 0.004, 0.11, 4); strGeo.translate(0, -0.055, 0);
    const tongue = new THREE.SphereGeometry(0.013, 6, 4); tongue.translate(0, -0.215, 0);
    const bg = merge([[bellGeo], [strGeo], [tongue]]);
    for (const tp of tipPts) {
      const piv = new THREE.Group();
      piv.position.copy(tp.tip1).add(new THREE.Vector3(tp.sx * 0.0, -0.04, tp.sz * 0.0));
      group.add(piv);
      mesh(bg, matBronze, null, piv);
      bells.push({ piv, ph: rnd() * 6 });
    }
  }

  // ================= 后墙药柜 =================
  {
    const FX = -0.5, BX = -0.8, Z0 = -1.3, Z1 = 1.3, Y1 = 2.26;
    const box = new THREE.BoxGeometry(1, 1, 1);
    const body = [];
    body.push([box.clone(), mtx([(FX + BX) / 2, (PT + 1.62) / 2, 0], [0, 0, 0], [FX - BX, 1.62 - PT, Z1 - Z0])]); // 抽屉柜身
    body.push([box.clone(), mtx([BX + 0.02, (1.62 + Y1) / 2, 0], [0, 0, 0], [0.04, Y1 - 1.62, Z1 - Z0])]);                   // 上层背板
    for (const z of [Z0 + 0.02, -0.44, 0.44, Z1 - 0.02]) body.push([box.clone(), mtx([(FX + BX) / 2, (1.62 + Y1) / 2, z], [0, 0, 0], [FX - BX, Y1 - 1.62, 0.04])]);
    for (const y of [1.635, 1.95]) body.push([box.clone(), mtx([(FX + BX) / 2 + 0.02, y, 0], [0, 0, 0], [FX - BX + 0.04, 0.03, Z1 - Z0])]);
    body.push([box.clone(), mtx([(FX + BX) / 2 + 0.01, Y1 + 0.03, 0], [0, 0, 0], [FX - BX + 0.1, 0.06, Z1 - Z0 + 0.1])]);       // 顶檐线脚
    body.push([box.clone(), mtx([(FX + BX) / 2 + 0.01, PT + 0.04, 0], [0, 0, 0], [FX - BX + 0.04, 0.08, Z1 - Z0 + 0.04])]);   // 踢脚
    // 背墙板（亭子后面看过去不是空壳）
    box.dispose();
    mesh(merge(body), matDark).name = 'cabinet';
    mesh(new THREE.BoxGeometry(0.04, BEAM_B - PT, CZ * 2 - 0.14), matLacquer, mtx([-CX - 0.04, (PT + BEAM_B) / 2, 0])).name = 'backWall';
    // 背墙外侧框线
    const frames = [];
    for (const zc of [-0.95, 0, 0.95]) {
      const w = 0.8, y0 = PT + 0.25, y1 = BEAM_B - 0.2;
      frames.push(mtx([-CX - 0.07, y0, zc], [0, 0, 0], [0.025, 0.04, w]));
      frames.push(mtx([-CX - 0.07, y1, zc], [0, 0, 0], [0.025, 0.04, w]));
      frames.push(mtx([-CX - 0.07, (y0 + y1) / 2, zc - w / 2], [0, 0, 0], [0.025, y1 - y0, 0.04]));
      frames.push(mtx([-CX - 0.07, (y0 + y1) / 2, zc + w / 2], [0, 0, 0], [0.025, y1 - y0, 0.04]));
    }
    inst(new THREE.BoxGeometry(1, 1, 1), matGold, frames);
    // 背墙外侧三面玉璧（抽象纹样）
    const bis = [];
    for (const zc of [-0.95, 0, 0.95]) bis.push(mtx([-CX - 0.075, (PT + BEAM_B) / 2 + 0.05, zc], [0, 0, Math.PI / 2]));
    const biGeo = merge([[new THREE.CylinderGeometry(0.16, 0.16, 0.02, 32)], [new THREE.TorusGeometry(0.16, 0.014, 6, 32), mtx([0, 0, 0], [Math.PI / 2, 0, 0])], [new THREE.TorusGeometry(0.09, 0.01, 6, 32), mtx([0, 0.012, 0], [Math.PI / 2, 0, 0])], [new THREE.CylinderGeometry(0.035, 0.035, 0.03, 16)]]);
    inst(biGeo, matJade, bis);
    // 抽屉 + 铜拉环
    const drawers = [], rings = [], plates = [];
    const cols = 10, rows = 6, cw = (Z1 - Z0 - 0.06) / cols, rh = (1.6 - PT - 0.14) / rows;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const z = Z0 + 0.03 + cw * (c + 0.5), y = PT + 0.1 + rh * (r + 0.5);
      const pull = rnd() < 0.06 ? 0.04 : 0; // 少数抽屉半开
      drawers.push(mtx([FX + 0.012 + pull, y, z], [0, 0, 0], [0.03, rh - 0.022, cw - 0.022]));
      rings.push(mtx([FX + 0.034 + pull, y - 0.018, z], [0, Math.PI / 2, rr(-0.15, 0.15)]));
      plates.push(mtx([FX + 0.028 + pull, y + 0.005, z], [0, 0, Math.PI / 2]));
    }
    inst(new THREE.BoxGeometry(1, 1, 1), matLacquer, drawers).name = 'drawers';
    inst(new THREE.TorusGeometry(0.019, 0.0045, 4, 8), matBrass, rings).name = 'pullRings';
    inst(new THREE.CylinderGeometry(0.016, 0.016, 0.006, 8, 1, false), matBrass, plates);
    // 架上瓷瓶、葫芦、药罐
    const vaseGeo = new THREE.LatheGeometry([[0, 0], [0.04, 0], [0.055, 0.04], [0.06, 0.09], [0.04, 0.15], [0.018, 0.18], [0.016, 0.22], [0.028, 0.235], [0, 0.235]].map(([x, y]) => new THREE.Vector2(x, y)), 14);
    const gourdGeo = new THREE.LatheGeometry([[0, 0], [0.05, 0.005], [0.065, 0.05], [0.055, 0.1], [0.028, 0.125], [0.04, 0.15], [0.038, 0.18], [0.015, 0.205], [0.008, 0.23], [0, 0.23]].map(([x, y]) => new THREE.Vector2(x, y)), 14);
    const jarGeo = new THREE.LatheGeometry([[0, 0], [0.05, 0], [0.065, 0.04], [0.065, 0.08], [0.045, 0.11], [0.04, 0.125], [0, 0.125]].map(([x, y]) => new THREE.Vector2(x, y)), 14);
    const capGeo = new THREE.SphereGeometry(0.048, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2);
    const vases = [], vaseCol = [], gourds = [], jars = [], caps = [];
    const vaseColors = ['#cfe3dc', '#e9e4d6', '#7fb8a8', '#3d6a9a', '#a8c8bc'].map((c) => new THREE.Color(c));
    for (const y of [1.65, 1.965]) {
      for (const [z0, z1] of [[Z0 + 0.06, -0.48], [-0.4, 0.4], [0.48, Z1 - 0.06]]) {
        let z = z0 + 0.06;
        while (z < z1 - 0.06) {
          const k = rnd(); const x = (FX + BX) / 2 + rr(-0.04, 0.05);
          if (k < 0.45) { const sc = rr(0.75, 1.15); vases.push(mtx([x, y, z], [0, rnd() * 6, 0], [sc, sc * rr(0.9, 1.15), sc])); vaseCol.push(vaseColors[Math.floor(rnd() * vaseColors.length)]); z += 0.12 * sc + 0.03; }
          else if (k < 0.7) { const sc = rr(0.8, 1.1); gourds.push(mtx([x, y, z], [rr(-0.1, 0.1), rnd() * 6, rr(-0.1, 0.1)], sc)); z += 0.13 * sc + 0.03; }
          else { const sc = rr(0.8, 1.15); jars.push(mtx([x, y, z], [0, 0, 0], sc)); caps.push(mtx([x, y + 0.122 * sc, z], [0, 0, 0], [sc, sc * 0.7, sc])); z += 0.13 * sc + 0.03; }
        }
      }
    }
    inst(vaseGeo, matPorcelain, vases, group, vaseCol).name = 'vases';
    inst(gourdGeo, matGourd, gourds).name = 'gourds';
    inst(jarGeo, new THREE.MeshPhysicalMaterial({ color: '#5a3a22', roughness: 0.25, clearcoat: 0.8 }), jars);
    inst(capGeo, matCloth, caps);
  }

  // ================= 两侧：-Z 花格隔扇，+Z 栏杆 =================
  {
    const bx = new THREE.BoxGeometry(1, 1, 1);
    const bars = [];
    const zS = -CZ, xa = -CX + 0.09, xb = CX - 0.09, yMid = 1.02;
    // 裙板框
    const frame = (x0, x1, y0, y1, z, t = 0.05) => {
      bars.push(mtx([(x0 + x1) / 2, y0, z], [0, 0, 0], [x1 - x0, t, 0.05]));
      bars.push(mtx([(x0 + x1) / 2, y1, z], [0, 0, 0], [x1 - x0, t, 0.05]));
      bars.push(mtx([x0, (y0 + y1) / 2, z], [0, 0, 0], [t, y1 - y0, 0.05]));
      bars.push(mtx([x1, (y0 + y1) / 2, z], [0, 0, 0], [t, y1 - y0, 0.05]));
    };
    frame(xa, xb, PT + 0.03, BEAM_B - 0.02, zS);
    bars.push(mtx([0, yMid, zS], [0, 0, 0], [xb - xa, 0.05, 0.05]));
    // 冰裂纹花格（预先排好的折线段）
    const lat = [];
    const gy0 = yMid + 0.02, gy1 = BEAM_B - 0.05;
    for (let i = 1; i < 8; i++) { const x = xa + (xb - xa) * i / 8; lat.push(mtx([x, (gy0 + gy1) / 2, zS], [0, 0, 0], [0.018, gy1 - gy0, 0.03])); }
    for (let i = 1; i < 7; i++) { const y = gy0 + (gy1 - gy0) * i / 7; lat.push(mtx([0, y, zS], [0, 0, 0], [xb - xa, 0.018, 0.03])); }
    // 斜向小格，增加花纹层次
    for (let i = 0; i < 8; i++) for (let j = 0; j < 7; j++) {
      if ((i + j) % 2) continue;
      const x = xa + (xb - xa) * (i + 0.5) / 8, y = gy0 + (gy1 - gy0) * (j + 0.5) / 7;
      lat.push(mtx([x, y, zS], [0, 0, Math.PI / 4], [0.06, 0.06, 0.02]));
    }
    // 裙板内凸起的玉板
    const jadePanels = [mtx([-0.32, (PT + yMid) / 2 + 0.01, zS - 0.01], [0, 0, 0], [0.5, 0.48, 0.035]), mtx([0.32, (PT + yMid) / 2 + 0.01, zS - 0.01], [0, 0, 0], [0.5, 0.48, 0.035])];
    const skirt = mtx([0, (PT + yMid) / 2, zS], [0, 0, 0], [xb - xa, yMid - PT, 0.025]);
    mesh(bx.clone(), matDark, skirt);
    inst(bx, matJade, jadePanels);
    // 窗纸
    mesh(new THREE.PlaneGeometry(xb - xa, gy1 - gy0), matPaperWin, mtx([0, (gy0 + gy1) / 2, zS + 0.025]));
    // +Z 侧栏杆
    const zR = CZ, ra = -0.66, rb = CX - 0.09;
    bars.push(mtx([(ra + rb) / 2, 0.88, zR], [0, 0, 0], [rb - ra, 0.05, 0.07]));
    bars.push(mtx([(ra + rb) / 2, PT + 0.08, zR], [0, 0, 0], [rb - ra, 0.04, 0.05]));
    bars.push(mtx([(ra + rb) / 2, 0.72, zR], [0, 0, 0], [rb - ra, 0.03, 0.04]));
    for (let x = ra + 0.06; x < rb - 0.03; x += 0.125) lat.push(mtx([x, (PT + 0.1 + 0.72) / 2, zR], [0, 0, 0], [0.025, 0.72 - PT - 0.1, 0.025]));
    for (let x = ra + 0.06; x < rb - 0.1; x += 0.25) lat.push(mtx([x + 0.0625, 0.8, zR], [0, 0, 0], [0.06, 0.06, 0.025]));
    inst(bx, matLacquer, bars);
    inst(new THREE.BoxGeometry(1, 1, 1), matDark, lat);
  }

  // ================= 柜台 =================
  {
    const X0 = 0.36, X1 = 0.7, Z0 = -0.5, Z1 = 1.2, TOP = 1.16;
    const bx = new THREE.BoxGeometry(1, 1, 1);
    mesh(bx.clone(), matLacquer, mtx([(X0 + X1) / 2, (PT + TOP) / 2, (Z0 + Z1) / 2], [0, 0, 0], [X1 - X0, TOP - PT, Z1 - Z0])).name = 'counter';
    mesh(slab(X0 - 0.04, X1 + 0.07, Z0 - 0.06, Z1 + 0.06, TOP, 0.06, 0.018), matDark).name = 'counterTop';
    // 正面三块框格 + 玉板 + 铜饰圆盘
    const fr = [], jp = [], md = [];
    const pw = (Z1 - Z0 - 0.16) / 3;
    for (let i = 0; i < 3; i++) {
      const zc = Z0 + 0.08 + pw * (i + 0.5), yc = PT + (TOP - PT) * 0.55, ph = (TOP - PT) * 0.62;
      fr.push(mtx([X1 + 0.012, yc + ph / 2, zc], [0, 0, 0], [0.03, 0.03, pw - 0.04]));
      fr.push(mtx([X1 + 0.012, yc - ph / 2, zc], [0, 0, 0], [0.03, 0.03, pw - 0.04]));
      fr.push(mtx([X1 + 0.012, yc, zc - pw / 2 + 0.02], [0, 0, 0], [0.03, ph + 0.03, 0.03]));
      fr.push(mtx([X1 + 0.012, yc, zc + pw / 2 - 0.02], [0, 0, 0], [0.03, ph + 0.03, 0.03]));
      jp.push(mtx([X1 + 0.006, yc, zc], [0, 0, 0], [0.02, ph - 0.05, pw - 0.1]));
      md.push(mtx([X1 + 0.02, yc, zc], [0, 0, -Math.PI / 2]));
    }
    fr.push(mtx([X1 + 0.01, PT + 0.05, (Z0 + Z1) / 2], [0, 0, 0], [0.04, 0.1, Z1 - Z0 + 0.02])); // 底座线脚
    inst(bx, matGold, fr);
    inst(new THREE.BoxGeometry(1, 1, 1), matJade, jp);
    const medGeo = merge([[new THREE.CylinderGeometry(0.075, 0.075, 0.015, 24)], [new THREE.TorusGeometry(0.06, 0.008, 6, 24), mtx([0, 0.01, 0], [Math.PI / 2, 0, 0])], [new THREE.CylinderGeometry(0.025, 0.025, 0.02, 8), mtx([0, 0.01, 0])]]);
    inst(medGeo, matBronze, md);

    const T = TOP + 0.06;
    // 天平
    const scale = [];
    scale.push([new THREE.CylinderGeometry(0.05, 0.065, 0.03, 16), mtx([0.55, T + 0.015, 0.92])]);
    scale.push([new THREE.CylinderGeometry(0.009, 0.012, 0.34, 8), mtx([0.55, T + 0.19, 0.92])]);
    scale.push([new THREE.BoxGeometry(0.012, 0.012, 0.36), mtx([0.55, T + 0.35, 0.92])]);
    scale.push([new THREE.SphereGeometry(0.016, 8, 6), mtx([0.55, T + 0.365, 0.92])]);
    const pan = new THREE.LatheGeometry([[0, 0], [0.05, 0.004], [0.07, 0.02], [0.068, 0.022], [0.048, 0.008], [0, 0.006]].map(([x, y]) => new THREE.Vector2(x, y)), 16);
    for (const dz of [-0.17, 0.17]) {
      const py = T + 0.17;
      scale.push([pan.clone(), mtx([0.55, py, 0.92 + dz])]);
      for (let k = 0; k < 3; k++) {
        const a = k * Math.PI * 2 / 3;
        scale.push([new THREE.CylinderGeometry(0.0018, 0.0018, 1, 3), along(new THREE.Vector3(0.55, T + 0.35, 0.92 + dz), new THREE.Vector3(0.55 + Math.cos(a) * 0.06, py + 0.02, 0.92 + dz + Math.sin(a) * 0.06))]);
      }
    }
    pan.dispose();
    mesh(merge(scale), matBrass).name = 'balance';
    // 丹盘 + 玉丹
    const dish = new THREE.LatheGeometry([[0, 0], [0.1, 0], [0.13, 0.02], [0.135, 0.03], [0.12, 0.022], [0, 0.012]].map(([x, y]) => new THREE.Vector2(x, y)), 24);
    mesh(dish, new THREE.MeshPhysicalMaterial({ color: '#1a1410', roughness: 0.3, clearcoat: 0.9 }), mtx([0.53, T, 0.1]));
    // 中间一颗大的，周围六颗
    const pills = [mtx([0.53, T + 0.03, 0.1], [0, 0, 0], 1.2)];
    for (let i = 1; i < 7; i++) { const a = i / 6 * Math.PI * 2; pills.push(mtx([0.53 + Math.cos(a) * 0.065, T + 0.028, 0.1 + Math.sin(a) * 0.065])); }
    noShadow(inst(new THREE.SphereGeometry(0.022, 12, 8), matPill, pills)).name = 'pills';
    // 打开的药匣
    const boxL = [];
    boxL.push([new THREE.BoxGeometry(0.2, 0.07, 0.15), mtx([0.52, T + 0.035, 0.5])]);
    boxL.push([new THREE.BoxGeometry(0.2, 0.012, 0.15), mtx([0.44, T + 0.1, 0.5], [0, 0, 1.2])]);
    mesh(merge(boxL), matLacquer);
    mesh(new THREE.BoxGeometry(0.18, 0.01, 0.13), new THREE.MeshStandardMaterial({ color: '#c9b48a', roughness: 0.9 }), mtx([0.52, T + 0.066, 0.5]));
    // 小油灯（暖光来源）
    const lampGeo = merge([
      [new THREE.LatheGeometry([[0, 0], [0.05, 0], [0.04, 0.02], [0.012, 0.03], [0.01, 0.14], [0.02, 0.15], [0.06, 0.17], [0.065, 0.185], [0.04, 0.18], [0, 0.175]].map(([x, y]) => new THREE.Vector2(x, y)), 14)],
    ]);
    mesh(lampGeo, matBronze, mtx([0.53, T, -0.3]));
    const lampFlame = noShadow(mesh(new THREE.SphereGeometry(0.018, 10, 8), matLampFlame, mtx([0.53, T + 0.215, -0.3], [0, 0, 0], [1, 2.2, 1])));
    lampFlame.name = 'lampFlame';
    group.userData.lampFlame = lampFlame;
  }

  // ================= 三足青铜丹鼎 =================
  const DING = { x: 0.97, z: -0.98, s: 0.88 };
  const dingFx = {};
  {
    const dg = new THREE.Group();
    dg.position.set(DING.x, PT, DING.z); dg.scale.setScalar(DING.s);
    group.add(dg);
    const LEG = 0.34;
    // 鼎身：外壁曲线 + 唇口 + 内壁
    const outer = new THREE.SplineCurve([[0.0, 0.0], [0.16, 0.005], [0.27, 0.06], [0.335, 0.16], [0.35, 0.27], [0.335, 0.38], [0.3, 0.46], [0.285, 0.5], [0.31, 0.535], [0.355, 0.56]].map(([x, y]) => new THREE.Vector2(x, y))).getPoints(40);
    const prof = [...outer, new THREE.Vector2(0.365, 0.575), new THREE.Vector2(0.35, 0.59), new THREE.Vector2(0.32, 0.585), new THREE.Vector2(0.3, 0.56), new THREE.Vector2(0.275, 0.5), new THREE.Vector2(0.27, 0.45), new THREE.Vector2(0.0, 0.44)];
    const body = new THREE.LatheGeometry(prof, 64);
    // 纹饰起伏：雷纹带 + 莲瓣带 + 六道扉棱
    const pa = body.attributes.position;
    for (let i = 0; i < pa.count; i++) {
      const x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i);
      const r = Math.hypot(x, z); if (r < 0.2) continue;
      // 只处理外壁（内壁在 y>0.44 且半径小于外壁）
      const isInner = y > 0.44 && r < 0.305 && i % prof.length > outer.length + 2;
      if (isInner) continue;
      const th = Math.atan2(x, z);
      let d = 0;
      if (y > 0.3 && y < 0.43) { const yy = (y - 0.3) / 0.13; d += 0.016 * (Math.sin(th * 18) * Math.sin(yy * Math.PI * 3) > 0.15 ? 1 : 0) * Math.sin(yy * Math.PI); }
      if (y > 0.13 && y < 0.27) { const yy = (y - 0.13) / 0.14; d += 0.018 * Math.pow(Math.max(0, Math.cos(th * 9)), 2) * Math.sin(yy * Math.PI); }
      if (y > 0.12 && y < 0.46) { const m = ((th + Math.PI) % (Math.PI / 3)) - Math.PI / 6; d += 0.03 * Math.exp(-(m * m) / 0.0009) * Math.sin((y - 0.12) / 0.34 * Math.PI); }
      if (y > 0.285 && y < 0.3) d += 0.006;
      pa.setXYZ(i, x * (1 + d / r), y, z * (1 + d / r));
    }
    body.computeVertexNormals();
    body.translate(0, LEG, 0);
    mesh(body, matBronze, null, dg).name = 'dingBody';
    // 立耳
    const ear = new THREE.Shape(); const ew = 0.085, eh = 0.17;
    ear.moveTo(-ew, 0); ear.lineTo(-ew, eh - 0.04); ear.quadraticCurveTo(-ew, eh, -ew + 0.04, eh); ear.lineTo(ew - 0.04, eh); ear.quadraticCurveTo(ew, eh, ew, eh - 0.04); ear.lineTo(ew, 0); ear.lineTo(ew - 0.03, 0); ear.lineTo(ew - 0.03, eh - 0.045); ear.lineTo(-ew + 0.03, eh - 0.045); ear.lineTo(-ew + 0.03, 0); ear.lineTo(-ew, 0);
    const earGeo = new THREE.ExtrudeGeometry(ear, { depth: 0.03, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 1 });
    earGeo.translate(0, 0, -0.015);
    const legProf = [[0, 0], [0.055, 0], [0.06, 0.02], [0.045, 0.05], [0.032, 0.12], [0.03, 0.2], [0.04, 0.27], [0.06, 0.32], [0.065, 0.36], [0, 0.37]].map(([x, y]) => new THREE.Vector2(x, y));
    const legGeo = new THREE.LatheGeometry(legProf, 12);
    const parts = [];
    for (const s of [-1, 1]) parts.push([earGeo.clone(), mtx([0, LEG + 0.57, s * 0.33], [0, Math.PI / 2, 0])]);
    for (let k = 0; k < 3; k++) {
      const a = Math.PI + k * Math.PI * 2 / 3; // 一足朝后，两足朝前
      const lx = Math.cos(a) * 0.2, lz = Math.sin(a) * 0.2;
      parts.push([legGeo.clone(), mtx([lx, 0, lz], [-Math.sin(a) * 0.08, 0, Math.cos(a) * 0.08])]);
      // 足上兽面凸起
      parts.push([new THREE.SphereGeometry(0.06, 10, 8), mtx([lx * 1.12, LEG + 0.02, lz * 1.12], [0, -a, 0], [0.7, 0.9, 1.1])]);
    }
    parts.push([new THREE.TorusGeometry(0.352, 0.014, 6, 48), mtx([0, LEG + 0.585, 0], [Math.PI / 2, 0, 0])]);
    earGeo.dispose(); legGeo.dispose();
    mesh(merge(parts), matBronze, null, dg).name = 'dingParts';
    // 鼎口灵火：发光液面 + 三缕火舌 + 悬浮丹丸
    const core = noShadow(mesh(new THREE.CircleGeometry(0.27, 32), matGlowCore, mtx([0, LEG + 0.47, 0], [-Math.PI / 2, 0, 0]), dg));
    core.name = 'dingCore';
    // 火舌用柔边精灵（不投影、不显得像晶体）
    const flameMat = (c, o) => new THREE.SpriteMaterial({ map: texFlame, color: c, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending });
    dingFx.flames = [];
    const addFlame = (x, y, z, w, h, c, o) => {
      const sp = new THREE.Sprite(flameMat(c, o)); sp.center.set(0.5, 0.05);
      sp.position.set(x, y, z); sp.scale.set(w, h, 1); dg.add(sp);
      dingFx.flames.push({ f: sp, base: sp.scale.clone(), ph: rnd() * 6 });
    };
    addFlame(0, LEG + 0.44, 0, 0.24, 0.5, '#3fe8a0', 0.7);
    for (let k = 0; k < 3; k++) { const a = k * Math.PI * 2 / 3 + 0.4; addFlame(Math.cos(a) * 0.13, LEG + 0.45, Math.sin(a) * 0.13, 0.13, 0.3, '#7dffc8', 0.55); }
    // 鼎下灵火 + 炭块
    const coals = [];
    for (let k = 0; k < 9; k++) coals.push(mtx([rr(-0.13, 0.13), 0.03, rr(-0.13, 0.13)], [rnd() * 3, rnd() * 3, rnd() * 3], [rr(0.8, 1.3), rr(0.6, 1), rr(0.8, 1.3)]));
    inst(new THREE.DodecahedronGeometry(0.045, 0), matCoal, coals, dg);
    for (let k = 0; k < 3; k++) { const a = k * Math.PI * 2 / 3 + 0.5; addFlame(Math.cos(a) * 0.07, 0.02, Math.sin(a) * 0.07, 0.12, 0.26, '#3fe8a0', 0.65); }
    const pill = noShadow(mesh(new THREE.SphereGeometry(0.035, 16, 10), matPill, mtx([0, LEG + 0.82, 0]), dg));
    dingFx.pill = pill;
    dingFx.group = dg;
    // 青烟
    dingFx.smoke = [];
    const smokeMat = (o) => new THREE.SpriteMaterial({ map: texSmoke, color: '#bfe9d6', transparent: true, opacity: o, depthWrite: false });
    for (let k = 0; k < 9; k++) {
      const sp = new THREE.Sprite(smokeMat(0));
      sp.position.set(0, LEG + 0.6, 0); sp.scale.setScalar(0.2);
      dg.add(sp);
      dingFx.smoke.push({ sp, ph: k / 9, dx: rr(-0.08, 0.12), dz: rr(-0.08, 0.08), spin: rr(-0.5, 0.5) });
    }
  }

  // ================= 灯笼（玉绿纱灯） =================
  const lanterns = [];
  {
    const bodyGeo = new THREE.LatheGeometry(new THREE.SplineCurve([[0.05, 0], [0.11, 0.04], [0.135, 0.12], [0.13, 0.2], [0.1, 0.27], [0.05, 0.3]].map(([x, y]) => new THREE.Vector2(x, y))).getPoints(14), 24);
    // 竖向灯骨起伏
    const p = bodyGeo.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); const th = Math.atan2(x, z); const k = 1 - 0.035 * Math.pow(Math.abs(Math.cos(th * 4)), 8); p.setX(i, x * k); p.setZ(i, z * k); }
    bodyGeo.computeVertexNormals();
    const capGeo = new THREE.CylinderGeometry(0.06, 0.07, 0.04, 16);
    const ribs = [];
    const ribCurve = new THREE.SplineCurve([[0.05, 0], [0.11, 0.04], [0.135, 0.12], [0.13, 0.2], [0.1, 0.27], [0.05, 0.3]].map(([x, y]) => new THREE.Vector2(x, y)));
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4;
      const pts = ribCurve.getPoints(10).map((q) => new THREE.Vector3(Math.sin(a) * (q.x * 0.975 + 0.004), q.y, Math.cos(a) * (q.x * 0.975 + 0.004)));
      ribs.push([new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, 0.0055, 4, false)]);
    }
    ribs.push([new THREE.TorusGeometry(0.133, 0.006, 4, 24), mtx([0, 0.15, 0], [Math.PI / 2, 0, 0])]);
    const capTop = merge([...ribs, [capGeo.clone(), mtx([0, 0.31, 0])], [new THREE.CylinderGeometry(0.004, 0.004, 0.4, 4), mtx([0, 0.52, 0])], [capGeo.clone(), mtx([0, -0.01, 0])], [new THREE.CylinderGeometry(0.012, 0.012, 0.05, 6), mtx([0, -0.05, 0])]]);
    capGeo.dispose();
    const tasselGeo = new THREE.CylinderGeometry(0.012, 0.035, 0.18, 10, 1); tasselGeo.translate(0, -0.165, 0);
    for (const z of [-1.47, 1.47]) {
      const piv = new THREE.Group(); piv.position.set(1.05, 2.66, z); group.add(piv);
      const inner = new THREE.Group(); inner.position.y = -0.72; piv.add(inner);
      mesh(bodyGeo, matLantern, null, inner).name = 'lanternBody';
      mesh(capTop, matDark, null, inner);
      mesh(tasselGeo, matCloth, null, inner);
      lanterns.push({ piv, ph: rnd() * 6 });
    }
  }

  // ================= 檐下草药束 =================
  {
    const stems = [], stemCol = [], leaves = [], leafCol = [], ties = [], strings = [];
    const herbCols = ['#8f8a48', '#a0743a', '#6f8a46', '#b0924e', '#7a8a3c', '#9a5a3a'].map((c) => new THREE.Color(c));
    const bundles = [];
    for (const x of [-0.4, 0.05, 0.48]) bundles.push([x, BEAM_B, CZ - 0.02]);
    for (const x of [-0.35, 0.3]) bundles.push([x, BEAM_B, -CZ + 0.1]);
    for (const z of [-1.08, 1.12]) bundles.push([CX - 0.1, BEAM_B, z]);
    for (const [bx0, by, bz] of bundles) {
      const sl = rr(0.08, 0.16); const T = new THREE.Vector3(bx0, by - sl, bz);
      strings.push(along(new THREE.Vector3(bx0, by, bz), T));
      ties.push(mtx([T.x, T.y - 0.02, T.z]));
      const col = herbCols[Math.floor(rnd() * herbCols.length)];
      const n = 24;
      for (let k = 0; k < n; k++) {
        const phi = rnd() * Math.PI * 2, spr = rr(0.05, 0.42), L = rr(0.3, 0.5);
        const dir = new THREE.Vector3(Math.sin(spr) * Math.cos(phi), -Math.cos(spr), Math.sin(spr) * Math.sin(phi));
        const end = T.clone().addScaledVector(dir, L);
        stems.push(along(T.clone().add(new THREE.Vector3(0, -0.02, 0)), end));
        stemCol.push(col.clone().multiplyScalar(rr(0.8, 1.1)));
        for (let j = 0; j < 3; j++) {
          const f = rr(0.35, 0.98); const p = T.clone().addScaledVector(dir, L * f);
          leaves.push(mtx([p.x, p.y, p.z], [rr(-0.6, 0.6) + Math.PI, phi + rr(-0.5, 0.5), rr(-0.6, 0.6)], rr(1.1, 1.7)));
          leafCol.push(col.clone().multiplyScalar(rr(0.85, 1.25)));
        }
      }
    }
    inst(new THREE.CylinderGeometry(0.005, 0.004, 1, 4, 1, true), matHerb, stems, group, stemCol).name = 'herbStems';
    const ls = new THREE.Shape(); ls.moveTo(0, 0); ls.quadraticCurveTo(0.025, 0.035, 0, 0.08); ls.quadraticCurveTo(-0.025, 0.035, 0, 0);
    inst(new THREE.ShapeGeometry(ls, 3), matHerb, leaves, group, leafCol).name = 'herbLeaves';
    inst(new THREE.CylinderGeometry(0.022, 0.022, 0.04, 8), matCloth, ties);
    inst(new THREE.CylinderGeometry(1, 1, 1, 4), matString, strings.map((m) => m.multiply(new THREE.Matrix4().makeScale(0.004, 1, 0.004))));
  }

  // ================= 符箓（空白黄纸，两节可弯，随风轻摆） =================
  const talismans = [];
  {
    const top = new THREE.PlaneGeometry(0.085, 0.16, 1, 2); top.translate(0, -0.08, 0);
    const bot = new THREE.PlaneGeometry(0.085, 0.16, 1, 2); bot.translate(0, -0.08, 0);
    // 下半节 UV 接在上半节后面（贴图是一整张符纸）
    const tu = top.attributes.uv, bu = bot.attributes.uv;
    for (let i = 0; i < tu.count; i++) tu.setY(i, 0.5 + tu.getY(i) * 0.5);
    for (let i = 0; i < bu.count; i++) bu.setY(i, bu.getY(i) * 0.5);
    for (const [x, y, z, ry] of [[CX + 0.05, BEAM_B - 0.24, -0.75, 0.15], [CX + 0.05, BEAM_B - 0.24, 0.62, -0.1], [CX + 0.05, BEAM_B - 0.44, 1.21, 0.2], [CX + 0.05, BEAM_B - 0.44, -1.21, -0.2]]) {
      const p1 = new THREE.Group(); p1.position.set(x, y, z); p1.rotation.y = Math.PI / 2 + ry; group.add(p1);
      mesh(top, matTalisman, null, p1);
      const p2 = new THREE.Group(); p2.position.y = -0.16; p1.add(p2);
      mesh(bot, matTalisman, null, p2);
      talismans.push({ p1, p2, ph: rnd() * 6 });
    }
  }

  // ================= 积雪（全部放进 seasonSnow） =================
  {
    // 屋面积雪：从屋面函数取点，下沿参差，厚度往上渐增
    const hash = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
    const noise1 = (x) => { const i = Math.floor(x), f = x - i; const u = f * f * (3 - 2 * f); return hash(i) * (1 - u) + hash(i + 1) * u; };
    const parts = [];
    for (let s = 0; s < 4; s++) {
      const S = SIDES[s];
      const v0Fn = (u) => 0.34 + 0.24 * noise1(u * S.len * 3.2 + s * 9) + 0.06 * noise1(u * S.len * 11 + s * 3);
      // 雪下透出瓦垄：沿瓦垄方向起伏的雪棱
      const ch0 = s < 2 ? -B + 0.12 : -A + 0.12;
      const rib = (u) => { const [px, pz] = S.P(u); const d = (s < 2 ? pz : px) - ch0; return Math.pow(0.5 + 0.5 * Math.cos(d / 0.2 * Math.PI * 2), 3); };
      const off = (u, v) => { const v0 = v0Fn(u); const k = clamp((v - v0) / 0.12, 0, 1); return 0.015 + 0.065 * k * k * (3 - 2 * k) + 0.028 * rib(u) * (0.4 + 0.6 * k) * (1 - 0.6 * v) + 0.015 * noise1(u * 40 + v * 13) * k; };
      parts.push([loft(s, Math.round(S.len / 0.031), 8, off, true, v0Fn)]);
    }
    // 正脊、垂脊上的积雪
    const ridgeTop = Y0 + H;
    parts.push([new THREE.CapsuleGeometry(0.07, 2 * R + 0.02, 4, 10), mtx([0, ridgeTop + 0.14, 0], [Math.PI / 2, 0, 0], [1, 1, 0.55])]);
    for (const tp of tipPts) {
      const pts = [];
      for (let i = 0; i <= 8; i++) { const t = i / 8 * 0.82; pts.push(roofP(tp.sx * A * t, tp.sz * (R + (B - R) * t), 0.1)); }
      parts.push([new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.04, 6, false)]);
    }
    const roofSnow = mesh(merge(parts), matSnow, null, snow);
    roofSnow.name = 'roofSnow';
    // 地面雪堆 + 踏步边上的残雪
    const lumps = [];
    const lumpAt = (x, z, sx, sy, sz, ry = 0) => lumps.push(mtx([x, 0, z], [0, ry, 0], [sx, sy, sz]));
    // 贴着台基背风面堆起的雪檐：扁、长、一侧高
    lumpAt(-0.55, -1.8, 0.55, 0.09, 0.13); lumpAt(0.35, -1.81, 0.35, 0.07, 0.11, 0.1);
    lumpAt(-0.3, 1.8, 0.62, 0.1, 0.13); lumpAt(0.62, 1.81, 0.3, 0.06, 0.1, -0.1);
    lumpAt(-1.13, -0.9, 0.12, 0.11, 0.6); lumpAt(-1.14, 0.55, 0.12, 0.09, 0.7); lumpAt(-1.14, 1.45, 0.14, 0.13, 0.28);
    lumpAt(1.24, -1.42, 0.1, 0.07, 0.3); lumpAt(1.25, 1.5, 0.1, 0.08, 0.26);
    lumpAt(1.5, -0.74, 0.08, 0.06, 0.1); lumpAt(1.5, 1.24, 0.08, 0.06, 0.1);
    const lumpGeo = new THREE.SphereGeometry(1, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2);
    const lp = lumpGeo.attributes.position;
    for (let i = 0; i < lp.count; i++) {
      const x = lp.getX(i), y = lp.getY(i), z = lp.getZ(i);
      const k = 1 + 0.16 * Math.sin(x * 9 + z * 4) * Math.cos(z * 7 - x * 3) + 0.08 * Math.sin(x * 23 + z * 17);
      lp.setXYZ(i, x * k, y * (0.75 + 0.35 * k) * (1 - 0.25 * y), z * k);
    }
    lumpGeo.computeVertexNormals();
    inst(lumpGeo, matSnow, lumps, snow).name = 'groundSnow';
    // 台基外沿的薄雪带（阶条石上）
    const rim = [];
    rim.push([new THREE.BoxGeometry(0.12, 0.025, 3.5), mtx([-1.08, PT + 0.012, 0])]);
    rim.push([new THREE.BoxGeometry(0.4, 0.02, 0.1), mtx([1.38, 0.105, -0.66])]);
    rim.push([new THREE.BoxGeometry(0.4, 0.02, 0.1), mtx([1.38, 0.105, 1.16])]);
    const rimM = mesh(merge(rim), matSnow, null, snow);
    rimM.name = 'rimSnow';
  }

  // ================= 灯光（最多两盏，不投影） =================
  const dingLight = new THREE.PointLight(JADE, 1.4, 4.5, 1.8);
  dingLight.position.set(DING.x + 0.22, PT + 1.42, DING.z + 0.08);
  dingLight.castShadow = false;
  group.add(dingLight);
  const warmLight = new THREE.PointLight('#ffb070', 2.6, 5.0, 1.5);
  warmLight.position.set(0.15, 1.95, 0.35);
  warmLight.castShadow = false;
  group.add(warmLight);

  // ================= 动画 =================
  function tick(t = 0, dt = 0) {
    // 丹火跳动
    for (const { f, base, ph } of dingFx.flames) {
      const k = 1 + 0.18 * Math.sin(t * 9 + ph) + 0.1 * Math.sin(t * 23 + ph * 2);
      f.scale.set(base.x * (1 - 0.08 * Math.sin(t * 11 + ph)), base.y * k, 1);
      f.material.rotation = 0.06 * Math.sin(t * 3 + ph);
    }
    matGlowCore.emissiveIntensity = 1.6 + 0.25 * Math.sin(t * 5.3) + 0.1 * Math.sin(t * 17);
    dingLight.intensity = 1.4 + 0.25 * Math.sin(t * 5.3) + 0.12 * Math.sin(t * 13.7);
    warmLight.intensity = 2.6 + 0.2 * Math.sin(t * 7.1) + 0.12 * Math.sin(t * 19);
    const lf = group.userData.lampFlame; if (lf) lf.scale.set(1, 2.2 + 0.3 * Math.sin(t * 12), 1);
    // 丹丸悬浮绕转
    if (dingFx.pill) { dingFx.pill.position.set(Math.cos(t * 1.4) * 0.08, 0.34 + 0.82 + 0.04 * Math.sin(t * 2.1), Math.sin(t * 1.4) * 0.08); dingFx.pill.rotation.y = t; }
    // 青烟上升
    for (const s of dingFx.smoke) {
      const p = (t * 0.22 + s.ph) % 1;
      s.sp.position.set(s.dx * p * 3 + Math.sin(t * 0.8 + s.ph * 6) * 0.05 * p, 0.95 + p * 1.25, s.dz * p * 3);
      s.sp.scale.setScalar(0.16 + p * 0.55);
      s.sp.material.opacity = 0.3 * Math.sin(Math.PI * Math.min(1, p * 1.15)) * (1 - p * 0.5);
      s.sp.material.rotation = s.spin * t + s.ph * 6;
    }
    // 铜铃、灯笼、符箓
    for (const b of bells) { b.piv.rotation.x = 0.12 * Math.sin(t * 2.1 + b.ph) + 0.05 * Math.sin(t * 5.3 + b.ph); b.piv.rotation.z = 0.1 * Math.sin(t * 1.7 + b.ph * 2); }
    for (const l of lanterns) { l.piv.rotation.x = 0.035 * Math.sin(t * 1.2 + l.ph); l.piv.rotation.z = 0.03 * Math.sin(t * 0.9 + l.ph); }
    for (const tl of talismans) {
      const w = Math.sin(t * 1.6 + tl.ph) + 0.4 * Math.sin(t * 3.7 + tl.ph * 2);
      tl.p1.rotation.x = 0.12 * w; tl.p1.rotation.z = 0.06 * Math.sin(t * 1.1 + tl.ph);
      tl.p2.rotation.x = 0.18 * Math.sin(t * 1.6 + tl.ph - 0.7) + 0.08 * Math.sin(t * 4.1 + tl.ph);
    }
  }
  tick(0, 0);

  // 大件自己开投影（游戏里的 shadowify 只会关掉小件，不会替我们打开）；发光件保持不投影
  group.traverse((o) => { if (o.isMesh && o.customDepthMaterial !== noShadowDepth) o.castShadow = true; });

  // 整体缩到 0.92：进深落在约 2.8 米以内，游戏镜头里屋脊、宝珠留有余量。
  // 缩放放在内层组上，外层 group 保持 1:1（游戏会把法阵特效挂到外层 group 上）。
  const body = new THREE.Group();
  body.name = 'shop_rat_body';
  body.scale.setScalar(0.92);
  for (const c of [...group.children]) body.add(c);
  group.add(body);

  function dispose() {
    for (const t of textures) t.dispose();
    noShadowDepth.dispose();
    for (const s of dingFx.smoke) s.sp.material.dispose();
    for (const f of dingFx.flames) f.f.material.dispose();
  }

  return { group, tick, dispose };
}
