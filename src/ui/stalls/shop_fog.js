// 雾隐当铺（shop_fog）：乌木描金的重檐小铺，柜台后一道月洞门，门里是缓慢旋转的紫色雾涡。
// 坐标：地面 y=0，开口（柜台）朝局部 +X，进深沿 X，宽沿 Z。
// 主色紫 #b07cff；乌木近黑带木纹光泽、金边、深紫丝绸帷幔、玻璃陈列柜、琉璃瓦、屋顶积雪。
// 只用 THREE（参数传入），贴图全部用 canvas 现画；不放任何文字。

// ---------------- 共用贴图（只画一次，所有雾隐当铺实例共用） ----------------
let SHARED = null;
function sharedTextures(THREE) {
  if (SHARED) return SHARED;
  const PI = Math.PI;
  function canvasTex(w, h, draw, { repeat = [1, 1], srgb = true } = {}) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    draw(g, w, h);
    const t = new THREE.CanvasTexture(c);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
    t.anisotropy = 4;
    return t;
  }

  // ---------------- 环境反射（夜空 + 紫色光门 + 暖灯），让金和漆面有高光 ----------------
  const envCube = (() => {
    const face = (top, mid, bot, blobs = []) => {
      const c = document.createElement('canvas');
      c.width = c.height = 64;
      const g = c.getContext('2d');
      const gr = g.createLinearGradient(0, 0, 0, 64);
      gr.addColorStop(0, top); gr.addColorStop(0.55, mid); gr.addColorStop(1, bot);
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
      for (const [x, y, r, col] of blobs) {
        const rg = g.createRadialGradient(x, y, 0, x, y, r);
        rg.addColorStop(0, col); rg.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = rg; g.fillRect(0, 0, 64, 64);
      }
      return c;
    };
    const side = (bl) => face('#4c5670', '#2a2238', '#0c0a10', bl);
    const tex = new THREE.CubeTexture([
      side([[32, 26, 26, 'rgba(255,214,160,0.95)']]),            // +X：前方暖灯
      side([[32, 34, 30, 'rgba(176,124,255,1)']]),               // -X：光门紫光
      face('#8a9ab8', '#6a7a98', '#4a5670'),                     // +Y：天光
      face('#0a080c', '#0a080c', '#0a080c'),                     // -Y：地面
      side([[20, 22, 18, 'rgba(200,220,255,0.7)']]),             // +Z
      side([[44, 30, 22, 'rgba(176,124,255,0.6)']]),             // -Z
    ]);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  })();

  // ---------------- 贴图 ----------------
  // 乌木：近黑带紫褐，细长木纹
  const ebonyTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#231a1f'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 140; i++) {
      const y0 = Math.random() * h, a = 1 + Math.random() * 3, f = 0.01 + Math.random() * 0.03, ph = Math.random() * 6;
      g.strokeStyle = Math.random() < 0.5 ? `rgba(70,50,58,${0.15 + Math.random() * 0.3})` : `rgba(8,5,7,${0.3 + Math.random() * 0.4})`;
      g.lineWidth = 0.5 + Math.random() * 1.5;
      g.beginPath();
      for (let x = 0; x <= w; x += 8) { const y = y0 + Math.sin(x * f + ph) * a; x ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.stroke();
    }
  }, { repeat: [2, 2] });
  // 梁上彩画：深紫底、金线、抽象旋花
  const beamTex = canvasTex(1024, 64, (g, w, h) => {
    g.fillStyle = '#1a1226'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#c99a48'; g.lineWidth = 3;
    g.strokeRect(4, 6, w - 8, h - 12);
    g.lineWidth = 1.5; g.strokeRect(10, 12, w - 20, h - 24);
    // 中段一个长圆开光，两头旋花
    g.fillStyle = '#2b1a46';
    g.beginPath(); g.ellipse(w / 2, h / 2, 170, 18, 0, 0, PI * 2); g.fill();
    g.strokeStyle = '#d9ad5a'; g.lineWidth = 2; g.stroke();
    g.strokeStyle = 'rgba(176,124,255,0.85)'; g.lineWidth = 1.5;
    for (let k = -2; k <= 2; k++) { g.beginPath(); g.ellipse(w / 2 + k * 60, h / 2, 26, 9, 0, 0, PI * 2); g.stroke(); }
    const rosette = (cx) => {
      for (let r = 20; r > 4; r -= 6) {
        g.strokeStyle = r % 12 ? '#d9ad5a' : '#7f5cc4'; g.lineWidth = 2;
        g.beginPath(); g.arc(cx, h / 2, r * 0.9, 0, PI * 2); g.stroke();
      }
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * PI * 2;
        g.fillStyle = i % 2 ? '#3d6f74' : '#7f5cc4';
        g.beginPath(); g.ellipse(cx + Math.cos(a) * 15, h / 2 + Math.sin(a) * 15, 6, 3, a, 0, PI * 2); g.fill();
      }
    };
    for (const cx of [90, 200, w - 200, w - 90]) rosette(cx);
  });
  // 灯笼：竖骨 + 中间亮两头暗
  const lanternTex = canvasTex(128, 64, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#3a2a55'); gr.addColorStop(0.5, '#ffffff'); gr.addColorStop(1, '#3a2a55');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(20,10,30,0.75)';
    for (let i = 0; i < 12; i++) g.fillRect((i / 12) * w, 0, 2, h);
  });
  // 窗纸：中间亮、四周暗、带一点纤维感
  const paperTex = canvasTex(128, 128, (g, w, h) => {
    const rg = g.createRadialGradient(w / 2, h * 0.55, 4, w / 2, h * 0.55, w * 0.7);
    rg.addColorStop(0, '#ffffff'); rg.addColorStop(1, '#3a2a50');
    g.fillStyle = rg; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.08})`; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 6, 1); }
  });
  // 台基石面：大块石板
  const slabTex = canvasTex(256, 448, (g, w, h) => {
    g.fillStyle = '#6d727c'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { const v = 90 + Math.random() * 40; g.fillStyle = `rgba(${v},${v + 4},${v + 12},0.25)`; g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 5, 2 + Math.random() * 5); }
    g.strokeStyle = 'rgba(25,25,32,0.9)'; g.lineWidth = 3;
    for (let r = 0; r <= 7; r++) { g.beginPath(); g.moveTo(0, (r / 7) * h); g.lineTo(w, (r / 7) * h); g.stroke(); }
    for (let r = 0; r < 7; r++) for (let c = 0; c <= 4; c++) {
      const x = ((c + (r % 2) * 0.5) / 4) * w;
      g.beginPath(); g.moveTo(x, (r / 7) * h); g.lineTo(x, ((r + 1) / 7) * h); g.stroke();
    }
  });
  SHARED = { envCube, ebonyTex, beamTex, lanternTex, paperTex, slabTex };
  return SHARED;
}

export function build(THREE, kit) {
  const PI = Math.PI;
  const group = new THREE.Group();
  group.name = 'stall_shop_fog';
  const snowG = new THREE.Group();
  snowG.name = 'seasonSnow';
  group.add(snowG);

  const U = { time: { value: 0 } };   // 帷幔、光门、地雾共用的时间
  const weather = (m, o) => (kit && typeof kit.weatherMaterial === 'function' ? kit.weatherMaterial(m, o) : m);

  // ---------------- 小工具 ----------------
  const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3();
  // 把几何体就地变换（位置、旋转、缩放）
  function T(g, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) {
    _m4.compose(_v.set(p[0], p[1], p[2]), _q.setFromEuler(_e.set(r[0], r[1], r[2])), _s.set(s[0], s[1], s[2]));
    g.applyMatrix4(_m4);
    // 镜像（负缩放）会把三角形绕序翻反，翻回来，否则面朝里被剔掉
    if (s[0] * s[1] * s[2] < 0) flipWinding(g);
    return g;
  }
  function flipWinding(g) {
    if (g.index) { const a = g.index.array; for (let i = 0; i < a.length; i += 3) { const t = a[i + 1]; a[i + 1] = a[i + 2]; a[i + 2] = t; } return g; }
    for (const name in g.attributes) {
      const at = g.attributes[name], n = at.itemSize, arr = at.array;
      for (let i = 0; i + 2 < at.count; i += 3) for (let k = 0; k < n; k++) { const t = arr[(i + 1) * n + k]; arr[(i + 1) * n + k] = arr[(i + 2) * n + k]; arr[(i + 2) * n + k] = t; }
    }
    return g;
  }
  // 合并几何体（全部转成非索引），缺的属性补零
  function merge(list) {
    const gs = list.map((g) => {
      let n = g.index ? g.toNonIndexed() : g;
      if (!n.attributes.normal) n.computeVertexNormals();
      return n;
    });
    const names = Object.keys(gs[0].attributes);
    let count = 0;
    for (const g of gs) count += g.attributes.position.count;
    const out = new THREE.BufferGeometry();
    for (const name of names) {
      const size = gs[0].attributes[name].itemSize;
      const arr = new Float32Array(count * size);
      let off = 0;
      for (const g of gs) {
        const a = g.attributes[name];
        const c = g.attributes.position.count;
        if (a && a.itemSize === size) {
          for (let i = 0; i < c; i++) for (let k = 0; k < size; k++) arr[(off + i) * size + k] = a.getComponent(i, k);
        }
        off += c;
      }
      out.setAttribute(name, new THREE.BufferAttribute(arr, size));
    }
    for (const g of list) g.dispose();
    for (const g of gs) if (!list.includes(g)) g.dispose();
    out.computeBoundingSphere();
    return out;
  }
  // 按材质分桶，最后每个材质合成一个网格
  const buckets = new Map();
  const put = (mat, g) => { if (!buckets.has(mat)) buckets.set(mat, []); buckets.get(mat).push(g); return g; };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const cyl = (rt, rb, h, seg = 16, open = false) => new THREE.CylinderGeometry(rt, rb, h, seg, 1, open);
  const lathe = (pts, seg = 20) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);
  const tor = (R, r, rs = 8, ts = 24, arc = PI * 2) => new THREE.TorusGeometry(R, r, rs, ts, arc);
  const sph = (r, w = 10, h = 8) => new THREE.SphereGeometry(r, w, h);

  // 简单值噪声（积雪起伏用）
  const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const vnoise = (x, y) => {
    const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1);
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  };
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  // 贴图全模块共用一份（游戏清理摊子时只释放几何和材质，不调 dispose，每次新建会漏贴图）
  const { envCube, ebonyTex, beamTex, lanternTex, paperTex, slabTex } = sharedTextures(THREE);

  // ---------------- 材质 ----------------
  const env = { envMap: envCube };
  const ebony = weather(new THREE.MeshPhysicalMaterial({ color: '#ffffff', map: ebonyTex, roughness: 0.45, metalness: 0.05, clearcoat: 0.55, clearcoatRoughness: 0.3, envMapIntensity: 0.9, ...env }), { grime: 0.12, rust: 0, scale: 6 });
  const beamPaint = new THREE.MeshPhysicalMaterial({ color: '#ffffff', map: beamTex, roughness: 0.5, clearcoat: 0.4, clearcoatRoughness: 0.3, envMapIntensity: 0.6, ...env });
  // 金：小件亮金；大面积朝外的（封檐板、挂落、瓦当、金线）用哑光金——游戏里有一盏很强的射灯照摊主，亮金会反光爆成一片白
  const gold = new THREE.MeshStandardMaterial({ color: '#cf9e4a', metalness: 0.68, roughness: 0.42, emissive: '#3c2508', emissiveIntensity: 0.5, envMapIntensity: 1.3, ...env });
  const goldMatte = new THREE.MeshStandardMaterial({ color: '#b08a48', metalness: 0.5, roughness: 0.62, emissive: '#2e1c06', emissiveIntensity: 0.5, envMapIntensity: 1.1, ...env });
  const bronze = weather(new THREE.MeshStandardMaterial({ color: '#9a7440', metalness: 0.75, roughness: 0.38, emissive: '#1e1206', emissiveIntensity: 0.4, envMapIntensity: 1.1, ...env }), { grime: 0.3, rust: 0.08, scale: 30 });
  const tileMat = weather(new THREE.MeshStandardMaterial({ color: '#2e1a44', roughness: 0.32, metalness: 0.2, envMapIntensity: 0.7, ...env }), { grime: 0.22, rust: 0, scale: 3 });
  const roofUnder = new THREE.MeshStandardMaterial({ color: '#1b1424', roughness: 0.7, metalness: 0.0 });
  const painted = new THREE.MeshStandardMaterial({ color: '#2d2148', roughness: 0.55, metalness: 0.1, envMapIntensity: 0.6, ...env });
  const stone = weather(new THREE.MeshStandardMaterial({ color: '#ffffff', map: slabTex, roughness: 0.82 }), { grime: 0.4, rust: 0, scale: 2.5 });
  const stoneDark = weather(new THREE.MeshStandardMaterial({ color: '#4a4f5a', roughness: 0.85 }), { grime: 0.45, rust: 0, scale: 5 });
  const paper = new THREE.MeshStandardMaterial({ color: '#2a1d3a', emissive: '#8a5ad6', emissiveMap: paperTex, emissiveIntensity: 0.75, roughness: 0.9 });
  const velvet = new THREE.MeshPhysicalMaterial({ color: '#3a0f30', roughness: 1, sheen: 1, sheenColor: '#b0608a', sheenRoughness: 0.5 });
  const jade = new THREE.MeshPhysicalMaterial({ color: '#6fbf98', roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.1, emissive: '#123a28', emissiveIntensity: 0.6, envMapIntensity: 1.2, ...env });
  const porcelain = new THREE.MeshPhysicalMaterial({ color: '#cfe0da', roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.2, ...env });
  const crystal = new THREE.MeshStandardMaterial({ color: '#5a2fa8', emissive: '#b07cff', emissiveIntensity: 2.2, roughness: 0.1, metalness: 0.1, flatShading: true, envMapIntensity: 1.5, ...env });
  const flame = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffc070').multiplyScalar(3.2) });
  const pearlMat = new THREE.MeshStandardMaterial({ color: '#6a40b8', emissive: '#c89cff', emissiveIntensity: 2.4, roughness: 0.2 });
  const glass = new THREE.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: 0.16, roughness: 0.04, metalness: 0, clearcoat: 1, envMapIntensity: 2.2, depthWrite: false, side: THREE.DoubleSide, ...env });
  const snowMat = new THREE.MeshStandardMaterial({ color: '#c4cdd9', roughness: 0.95, metalness: 0, emissive: '#1a2230', emissiveIntensity: 0.25 });
  const lanternMat = new THREE.MeshStandardMaterial({ color: '#2a1440', emissive: '#b07cff', emissiveMap: lanternTex, emissiveIntensity: 2.0, roughness: 0.7, side: THREE.DoubleSide });
  // 丝绸：深紫，柔和高光（sheen），顶点色带金边；顶点着色器里轻轻飘
  const silk = new THREE.MeshPhysicalMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.42, sheen: 1, sheenColor: '#d2aaff', sheenRoughness: 0.32, clearcoat: 0.15, side: THREE.DoubleSide, envMapIntensity: 0.6, ...env });
  silk.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = U.time;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nattribute float aSway;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      // 越往下越飘：两道频率叠加，像夜风从光门里吹出来
      float sw = aSway;
      transformed.x += sw * (sin(uTime * 1.15 + position.z * 2.3 + position.y * 1.6) * 0.03 + sin(uTime * 2.6 + position.y * 4.1 + position.z) * 0.01);
      transformed.z += sw * sin(uTime * 0.85 + position.y * 2.2) * 0.018;`);
  };
  silk.customProgramCacheKey = () => 'fogSilk';

  // 不投影：透明件、发光件在测试页也不要投影
  const noCast = new THREE.MeshDepthMaterial({ alphaTest: 0.5, opacity: 0 });
  const noShadow = (m) => { m.customDepthMaterial = noCast; m.castShadow = false; return m; };

  // ---------------- 尺寸 ----------------
  const PLY = 0.18;             // 台基顶面
  const PX = 0.88, PZ = 1.62;    // 柱子位置
  const BEAM = 2.42;            // 柱顶/梁顶
  const WALLX = -0.88;          // 后墙（月洞门）中心
  const GATE_R = 0.84, GATE_Y = 1.22;

  // ================= 台基 =================
  put(stone, T(box(2.3, PLY, 4.0), [0, PLY / 2, 0]));
  // 台基压边石（略深色，一圈）
  for (const s of [1, -1]) {
    put(stoneDark, T(box(2.38, 0.05, 0.1), [0, PLY - 0.02, s * 2.0]));
    put(stoneDark, T(box(0.1, 0.05, 4.08), [s * 1.17, PLY - 0.02, 0]));
  }
  // 前踏步
  put(stoneDark, T(box(0.14, 0.09, 1.6), [1.22, 0.045, 0]));
  // 柱础：鼓形石墩
  const plinthBase = lathe([[0, 0], [0.15, 0], [0.16, 0.03], [0.15, 0.08], [0.12, 0.1], [0, 0.1]], 16);
  for (const x of [PX, -PX]) for (const z of [PZ, -PZ]) put(stoneDark, T(plinthBase.clone(), [x, PLY, z]));
  plinthBase.dispose();

  // ================= 柱子 =================
  const colH = BEAM - PLY - 0.1;
  const colGeo = lathe([[0, 0], [0.1, 0], [0.1, 0.04], [0.088, 0.07], [0.085, colH * 0.5], [0.08, colH - 0.06], [0.092, colH - 0.03], [0.092, colH], [0, colH]], 18);
  for (const x of [PX, -PX]) for (const z of [PZ, -PZ]) {
    put(ebony, T(colGeo.clone(), [x, PLY + 0.1, z]));
    // 金箍：柱脚、柱头
    put(gold, T(tor(0.09, 0.012, 5, 14), [x, PLY + 0.2, z], [PI / 2, 0, 0]));
    put(gold, T(tor(0.084, 0.01, 5, 14), [x, BEAM - 0.24, z], [PI / 2, 0, 0]));
    put(gold, T(tor(0.084, 0.01, 5, 14), [x, BEAM - 0.28, z], [PI / 2, 0, 0]));
  }
  colGeo.dispose();

  // ================= 梁（彩画）与金线 =================
  const beamH = 0.2;
  for (const s of [1, -1]) {
    put(beamPaint, T(box(0.13, beamH, 2 * PZ + 0.1), [s * PX, BEAM - beamH / 2, 0]));
    put(beamPaint, T(box(2 * PX + 0.1, beamH, 0.13), [0, BEAM - beamH / 2, s * PZ]));
    // 平板枋（梁上一层略宽的乌木）
    put(ebony, T(box(0.18, 0.05, 2 * PZ + 0.24), [s * PX, BEAM + 0.025, 0]));
    put(ebony, T(box(2 * PX + 0.24, 0.05, 0.18), [0, BEAM + 0.025, s * PZ]));
  }
  // 前梁上下两道金线
  for (const y of [BEAM - 0.003, BEAM - beamH + 0.003]) put(goldMatte, T(box(0.015, 0.012, 2 * PZ + 0.1), [PX + 0.07, y, 0]));

  // 斗拱：平板枋上一排小斗，撑住屋檐（实例化）
  const dougongGeo = merge([T(box(0.09, 0.045, 0.09), [0, 0.0225, 0]), T(box(0.2, 0.035, 0.08), [0, 0.0625, 0]), T(box(0.08, 0.035, 0.2), [0, 0.0625, 0])]);
  const dgPos = [];
  for (let i = 0; i <= 10; i++) { const z = -PZ + (i / 10) * 2 * PZ; dgPos.push([PX, z], [-PX, z]); }
  for (let i = 1; i < 6; i++) { const x = -PX + (i / 6) * 2 * PX; dgPos.push([x, PZ], [x, -PZ]); }
  const dougong = new THREE.InstancedMesh(dougongGeo, painted, dgPos.length);
  dgPos.forEach(([x, z], i) => { _m4.makeTranslation(x, BEAM + 0.05, z); dougong.setMatrixAt(i, _m4); });
  dougong.castShadow = true;
  group.add(dougong);

  // ================= 挂落（前梁下的镂空金花边）与雀替 =================
  {
    const L = PZ - 0.1, top = 0, bot = -0.2;
    const sh = new THREE.Shape();
    sh.moveTo(-L, top); sh.lineTo(L, top); sh.lineTo(L, bot - 0.05);
    const n = 9, step = (2 * L) / n;
    for (let i = n - 1; i >= 0; i--) {
      const x0 = -L + (i + 1) * step, x1 = -L + i * step;
      sh.quadraticCurveTo((x0 + x1) / 2, bot + 0.07, x1, bot - 0.05 + (i === 0 ? 0 : 0.0));
    }
    sh.lineTo(-L, top);
    for (let i = 0; i < n; i++) {
      const cx = -L + (i + 0.5) * step;
      const hole = new THREE.Path();
      hole.absellipse(cx, -0.085, step * 0.3, 0.045, 0, PI * 2, true);
      sh.holes.push(hole);
      const h2 = new THREE.Path(); h2.absarc(cx, -0.16, 0.018, 0, PI * 2, true); sh.holes.push(h2);
      if (i < n - 1) {
        const x = cx + step / 2, d = new THREE.Path();
        d.moveTo(x, -0.04); d.lineTo(x + 0.03, -0.09); d.lineTo(x, -0.14); d.lineTo(x - 0.03, -0.09); d.closePath();
        sh.holes.push(d);
      }
    }
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.025, bevelEnabled: false, curveSegments: 4 });
    // 形状在 XY 平面（x→Z 方向），挤出方向转到 X
    put(goldMatte, T(g, [PX + 0.02, BEAM - beamH, 0], [0, PI / 2, 0]));
    // 雀替：柱头内侧的卷云托
    const q = new THREE.Shape();
    q.moveTo(0, 0); q.lineTo(0.46, 0); q.quadraticCurveTo(0.42, -0.06, 0.3, -0.07);
    q.bezierCurveTo(0.2, -0.08, 0.16, -0.14, 0.2, -0.18);
    q.bezierCurveTo(0.12, -0.2, 0.06, -0.16, 0.06, -0.1);
    q.quadraticCurveTo(0.04, -0.26, 0, -0.32); q.lineTo(0, 0);
    const qh = new THREE.Path(); qh.absarc(0.14, -0.06, 0.028, 0, PI * 2, true); q.holes.push(qh);
    const qg = new THREE.ExtrudeGeometry(q, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 1, curveSegments: 6 });
    for (const s of [1, -1]) {
      const g2 = qg.clone();
      // 形状 x 转到 -Z（朝 +Z 柱子的内侧）；-Z 那根柱子先镜像
      if (s < 0) T(g2, [0, 0, 0], [0, 0, 0], [-1, 1, 1]);
      put(goldMatte, T(g2, [PX - 0.02, BEAM - beamH, s * (PZ - 0.08)], [0, PI / 2, 0]));
    }
    qg.dispose();
  }

  // ================= 后墙 + 月洞门 =================
  {
    const W = PZ - 0.06, y0 = PLY, y1 = BEAM - beamH;
    const sh = new THREE.Shape();
    sh.moveTo(-W, y0); sh.lineTo(W, y0); sh.lineTo(W, y1); sh.lineTo(-W, y1); sh.lineTo(-W, y0);
    const hole = new THREE.Path(); hole.absarc(0, GATE_Y, GATE_R, 0, PI * 2, true); sh.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.1, bevelEnabled: false, curveSegments: 48 });
    put(ebony, T(g, [WALLX - 0.05, 0, 0], [0, PI / 2, 0]));
    // 门圈：内外两道金环 + 一圈乌木厚边
    const ring = lathe([[GATE_R - 0.005, -0.07], [GATE_R + 0.06, -0.07], [GATE_R + 0.075, -0.05], [GATE_R + 0.075, 0.05], [GATE_R + 0.06, 0.07], [GATE_R - 0.005, 0.07]], 48);
    put(ebony, T(ring, [WALLX, GATE_Y, 0], [0, 0, PI / 2]));
    put(gold, T(tor(GATE_R + 0.075, 0.016, 6, 56), [WALLX + 0.07, GATE_Y, 0], [0, PI / 2, 0]));
    put(gold, T(tor(GATE_R + 0.005, 0.012, 5, 56), [WALLX + 0.075, GATE_Y, 0], [0, PI / 2, 0]));
    put(gold, T(tor(GATE_R + 0.13, 0.008, 4, 56), [WALLX + 0.055, GATE_Y, 0], [0, PI / 2, 0]));
    // 外圈上的八颗金钉
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * PI * 2 + PI / 8;
      put(gold, T(sph(0.025, 8, 6), [WALLX + 0.06, GATE_Y + Math.sin(a) * (GATE_R + 0.13), Math.cos(a) * (GATE_R + 0.13)]));
    }
    // 墙面线脚：金色细框
    for (const y of [y0 + 0.08, y1 - 0.06]) put(gold, T(box(0.012, 0.012, 2 * W - 0.1), [WALLX + 0.056, y, 0]));
  }
  // 光门：雾涡着色器（亮度 1.5～3，让辉光晕开）
  const NOISE = `
    float hh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float nn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
      return mix(mix(hh(i), hh(i+vec2(1,0)), f.x), mix(hh(i+vec2(0,1)), hh(i+vec2(1,1)), f.x), f.y); }
    float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ s += a * nn(p); p = p * 2.03 + 1.7; a *= 0.5; } return s; }`;
  const portalMat = new THREE.ShaderMaterial({
    uniforms: { uTime: U.time },
    side: THREE.DoubleSide,   // 从背后看也是一道光门，看不穿
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uTime; varying vec2 vUv; ${NOISE}
      mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
      void main(){
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        // 越往里转得越快：漩涡
        float tw = uTime * 0.35 + 3.2 * pow(1.0 - min(r, 1.0), 2.0);
        vec2 q = rot(tw) * p;
        float n1 = fbm(q * 2.4 + vec2(0.0, uTime * 0.05));
        float n2 = fbm(rot(-tw * 0.6) * p * 4.0 - n1 * 1.6);
        // 旋臂
        float ang = atan(q.y, q.x);
        float arms = 0.5 + 0.5 * sin(ang * 3.0 + log(r + 0.02) * 5.0 - uTime * 0.8);
        // 往里退的环：像隧道深处
        float rings = 0.5 + 0.5 * sin(log(r + 0.02) * 14.0 + uTime * 1.6);
        float cloud = smoothstep(0.42, 0.82, n2 * 0.7 + arms * 0.42);
        vec3 deep = vec3(0.08, 0.02, 0.16);
        vec3 vio = vec3(0.62, 0.36, 1.0);
        vec3 pale = vec3(0.95, 0.85, 1.0);
        vec3 c = mix(deep, vio * 1.5, cloud);
        c += vio * rings * 0.18 * smoothstep(0.95, 0.2, r);
        c = mix(c, pale * 2.2, smoothstep(0.26, 0.0, r) * (0.6 + 0.4 * n1));   // 中心亮（小一点，别盖住漩涡）
        c += pale * 0.9 * smoothstep(0.88, 0.99, r) * (0.5 + 0.5 * n2);           // 门边一圈亮边
        c *= 0.75 + 0.6 * smoothstep(1.0, 0.6, r);
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const portal = noShadow(new THREE.Mesh(new THREE.CircleGeometry(GATE_R + 0.01, 64), portalMat));
  portal.position.set(WALLX - 0.01, GATE_Y, 0);
  portal.rotation.y = PI / 2;
  group.add(portal);

  // ================= 两侧墙：下段乌木裙板，上段冰裂纹窗格 + 发光窗纸 =================
  {
    const L = PX - 0.08, ya = 0.72, yb = BEAM - beamH - 0.04;
    const sh = new THREE.Shape();
    sh.moveTo(-L, ya); sh.lineTo(L, ya); sh.lineTo(L, yb); sh.lineTo(-L, yb); sh.lineTo(-L, ya);
    // 冰裂纹：抖动网格，相邻格共享角点，再往里缩出窗棂宽度
    const nc = 6, nr = 7, bar = 0.022;
    const pts = [];
    for (let r = 0; r <= nr; r++) {
      pts.push([]);
      for (let c = 0; c <= nc; c++) {
        const edge = r === 0 || r === nr || c === 0 || c === nc;
        const jx = edge && (c === 0 || c === nc) ? 0 : (hash(c, r) - 0.5) * 0.14;
        const jy = edge && (r === 0 || r === nr) ? 0 : (hash(c + 9, r + 3) - 0.5) * 0.14;
        pts[r].push([-L + 0.04 + (c / nc) * (2 * L - 0.08) + jx, ya + 0.04 + (r / nr) * (yb - ya - 0.08) + jy]);
      }
    }
    const inset = (poly) => {
      const cx = poly.reduce((s, p) => s + p[0], 0) / poly.length, cy = poly.reduce((s, p) => s + p[1], 0) / poly.length;
      return poly.map(([x, y]) => { const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy); const k = Math.max(0.1, (d - bar * 1.3) / d); return [cx + dx * k, cy + dy * k]; });
    };
    const addHole = (poly) => { const hp = new THREE.Path(); const q = inset(poly).reverse(); hp.moveTo(q[0][0], q[0][1]); for (let i = 1; i < q.length; i++) hp.lineTo(q[i][0], q[i][1]); hp.closePath(); sh.holes.push(hp); };
    for (let r = 0; r < nr; r++) for (let c = 0; c < nc; c++) {
      const a = pts[r][c], b = pts[r][c + 1], cc = pts[r + 1][c + 1], d = pts[r + 1][c];
      const k = hash(c * 3 + 1, r * 7 + 2);
      if (k < 0.3) { addHole([a, b, cc]); addHole([a, cc, d]); }
      else if (k < 0.55) { addHole([a, b, d]); addHole([b, cc, d]); }
      else addHole([a, b, cc, d]);
    }
    const lat = new THREE.ExtrudeGeometry(sh, { depth: 0.035, bevelEnabled: false, curveSegments: 2 });
    for (const s of [1, -1]) {
      put(ebony, T(lat.clone(), [0, 0, s * PZ - 0.0175]));
      // 窗纸在格子里侧
      put(paper, T(new THREE.PlaneGeometry(2 * L, yb - ya), [0, (ya + yb) / 2, s * (PZ - 0.04)], [0, s > 0 ? 0 : PI, 0]));
      // 裙板 + 金线
      put(ebony, T(box(2 * L, ya - PLY, 0.06), [0, (ya + PLY) / 2, s * PZ]));
      put(goldMatte, T(box(2 * L, 0.014, 0.012), [0, ya - 0.01, s * (PZ + 0.034)]));
      put(gold, T(box(2 * L - 0.12, 0.01, 0.01), [0, PLY + 0.08, s * (PZ + 0.034)]));
      for (const x of [-L * 0.5, L * 0.5]) {
        put(gold, T(tor(0.07, 0.008, 6, 24), [x, (ya + PLY) / 2 + 0.03, s * (PZ + 0.035)]));
        put(gold, T(sph(0.022, 8, 6), [x, (ya + PLY) / 2 + 0.03, s * (PZ + 0.035)]));
      }
      // 窗框
      put(ebony, T(box(2 * L, 0.05, 0.06), [0, yb + 0.02, s * PZ]));
    }
    lat.dispose();
  }

  // ================= 重檐屋顶 =================
  // 屋面参数化：每一坡是一片曲面，下缓上陡（凹曲），四角起翘外撇；瓦垄直接做进顶点起伏
  function roofSurface({ bx, bz, tx, tz, y0, h, lift, flare, pitch = 0.15, amp = 0.028 }) {
    const corners = [[1, -1], [1, 1], [-1, 1], [-1, -1]];
    const ax = (v) => bx + (tx - bx) * v, az = (v) => bz + (tz - bz) * v;
    const lenEave = [2 * bz, 2 * bx, 2 * bz, 2 * bx];
    const CR = 0.75;   // 起翘影响的范围（米）
    // 曲面上一点：face 第几坡，u 沿檐 0→1，v 檐口→屋脊 0→1，ripple 是否带瓦垄，dy 额外抬高
    function P(face, u, v, ripple = 1, dy = 0) {
      const [sa, ta] = corners[face], [sb, tb] = corners[(face + 1) % 4];
      const xa = sa * ax(v), za = ta * az(v), xb = sb * ax(v), zb = tb * az(v);
      let x = xa + (xb - xa) * u, z = za + (zb - za) * u;
      const L = lenEave[face];
      const dA = u * L, dB = (1 - u) * L;
      const near = dA < dB ? corners[face] : corners[(face + 1) % 4];
      const c = Math.pow(Math.max(0, 1 - Math.min(dA, dB) / CR), 2);
      const fall = Math.pow(1 - v, 2.2);
      const k = c * fall;
      x += near[0] * flare * k * 0.7071;
      z += near[1] * flare * k * 0.7071;
      let y = y0 + h * (0.28 * v + 0.72 * v * v) + lift * k + dy;
      if (ripple) {
        const nT = Math.max(2, Math.round(L / pitch));
        const ph = u * nT;
        const cr = Math.max(0, Math.cos(ph * PI * 2));
        const endFade = smooth(0, 0.08, Math.min(dA, dB));
        y += amp * ripple * Math.sqrt(cr) * endFade;
      }
      return [x, y, z];
    }
    return { P, corners, lenEave, pitch };
  }
  // 由参数面生成网格
  function surfGeo(R, face, { u0 = 0, u1 = 1, v0 = 0, v1 = 1, segU, segV = 14, ripple = 1, dy = 0, flip = false, thick = null }) {
    const pos = [], uv = [], idx = [];
    for (let j = 0; j <= segV; j++) {
      const v = v0 + (v1 - v0) * (j / segV);
      for (let i = 0; i <= segU; i++) {
        const u = u0 + (u1 - u0) * (i / segU);
        const t = thick ? thick(u, v) : 0;
        const p = R.P(face, u, v, ripple, dy + t);
        pos.push(p[0], p[1], p[2]);
        uv.push(u * 4, v);
      }
    }
    const row = segU + 1;
    for (let j = 0; j < segV; j++) for (let i = 0; i < segU; i++) {
      const a = j * row + i, b = a + 1, c = a + row, d = c + 1;
      if (!flip) idx.push(a, b, d, a, d, c); else idx.push(a, d, b, a, c, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }
  const tileEnds = [];     // 瓦当位置与朝向
  const tips = [];         // 翼角（挂铃铛）
  function buildRoof(cfg, { full }) {
    const R = roofSurface(cfg);
    const th = 0.075;
    for (let f = 0; f < 4; f++) {
      const L = R.lenEave[f];
      const nT = Math.max(2, Math.round(L / R.pitch));
      // 上表面（带瓦垄）：本来正对外的绕序要看坡向，做完法线检查一下朝上
      let top = surfGeo(R, f, { segU: nT * 4, segV: 10 });
      const nrm = top.attributes.normal;
      if (nrm.getY(Math.floor(nrm.count / 2)) < 0) { top.dispose(); top = surfGeo(R, f, { segU: nT * 4, segV: 10, flip: true }); }
      put(tileMat, top);
      const flipTop = top.userData.flip;
      // 下表面（椽望，深色）
      let bot = surfGeo(R, f, { segU: Math.max(8, nT), segV: 6, ripple: 0, dy: -th });
      if (bot.attributes.normal.getY(0) > 0) { bot.dispose(); bot = surfGeo(R, f, { segU: Math.max(8, nT), segV: 6, ripple: 0, dy: -th, flip: true }); }
      put(roofUnder, bot);
      // 檐口封檐板：上下两条边连成竖带（金色）
      const segE = Math.max(16, nT * 2);
      const pos = [], idx = [];
      for (let i = 0; i <= segE; i++) {
        const u = i / segE;
        const a = R.P(f, u, 0, 0, 0.0), b = R.P(f, u, 0, 0, -th);
        pos.push(...a, ...b);
      }
      for (let i = 0; i < segE; i++) { const a = i * 2; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); }
      const eg = new THREE.BufferGeometry();
      eg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      eg.setAttribute('uv', new THREE.Float32BufferAttribute(new Array((pos.length / 3) * 2).fill(0), 2));
      eg.setIndex(idx);
      eg.computeVertexNormals();
      // 让法线朝外
      const en = eg.attributes.normal, ep = eg.attributes.position;
      if (en.getX(segE) * ep.getX(segE) + en.getZ(segE) * ep.getZ(segE) < 0) { eg.setIndex(idx.map((_, k) => idx[k - (k % 3) + [0, 2, 1][k % 3]])); eg.computeVertexNormals(); }
      put(goldMatte, eg);
      // 瓦当
      for (let i = 0; i < nT; i++) {
        const u = (i + 0.0) / nT;
        if (u * L < 0.1 || (1 - u) * L < 0.1) continue;
        const p = R.P(f, u, 0, 1, -0.005);
        const p2 = R.P(f, u, 0.04, 1, -0.005);
        tileEnds.push({ p, dir: [p[0] - p2[0], p[1] - p2[1], p[2] - p2[2]] });
      }
      void flipTop;
    }
    // 垂脊（戗脊）：沿四个角线，檐角处往外往上卷
    for (let k = 0; k < 4; k++) {
      const f = k;   // 第 k 坡的 u=0 端就是第 k 个角
      const pts = [];
      const vEnd = full ? 1 : 0.96;
      for (let i = 0; i <= 10; i++) { const v = vEnd * (i / 10); pts.push(new THREE.Vector3(...R.P(f, 0, v, 0, cfg.amp * 1.6 + 0.02))); }
      const c0 = R.corners[k];
      const p0 = pts[0];
      // 翼角：贴着角线往外伸一小段再向上翘起
      const tip = new THREE.Vector3(p0.x + c0[0] * 0.06, p0.y + 0.035, p0.z + c0[1] * 0.06);
      const tip2 = new THREE.Vector3(p0.x + c0[0] * 0.1, p0.y + 0.11, p0.z + c0[1] * 0.1);
      pts.unshift(tip);
      pts.unshift(tip2);
      const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
      put(tileMat, new THREE.TubeGeometry(curve, 24, 0.04, 7, false));
      // 翘尖金套：一个往上收尖的小卷
      put(gold, T(lathe([[0, -0.02], [0.046, -0.01], [0.05, 0.02], [0.03, 0.06], [0.012, 0.085], [0, 0.09]], 10), [tip2.x, tip2.y - 0.02, tip2.z], [c0[1] * 0.35, 0, c0[0] * -0.35]));
      // 铃铛挂点：翼角下沿
      const under = R.P(f, 0, 0, 0, -0.075);
      tips.push([under[0] + c0[0] * 0.02, under[1] - 0.01, under[2] + c0[1] * 0.02]);
      // 上檐垂脊上蹲一排小走兽（抽象：底座 + 弓背 + 圆头）
      if (full) for (const v of [0.1, 0.19, 0.28]) {
        const q = R.P(f, 0, v, 0, cfg.amp * 1.6 + 0.06);
        put(goldMatte, T(lathe([[0, 0], [0.026, 0], [0.03, 0.02], [0.022, 0.05], [0.012, 0.06], [0, 0.062]], 8), [q[0], q[1], q[2]]));
        put(goldMatte, T(sph(0.018, 8, 6), [q[0] + c0[0] * 0.012, q[1] + 0.07, q[2] + c0[1] * 0.012]));
      }
    }
    return R;
  }

  // 下檐：从檐口收到上层鼓座
  const LOW = { bx: 1.16, bz: 1.96, tx: 0.74, tz: 1.34, y0: 2.6, h: 0.46, lift: 0.22, flare: 0.1, pitch: 0.15, amp: 0.028 };
  const RL = buildRoof(LOW, { full: false });
  // 上层鼓座：乌木矮墙 + 发光小窗带
  const DRX = 0.7, DRZ = 1.3, DY0 = 2.95, DY1 = 3.44;
  put(ebony, T(box(2 * DRX, DY1 - DY0, 2 * DRZ), [0, (DY0 + DY1) / 2, 0]));
  for (const s of [1, -1]) {
    // 前后发光窗带（窗纸）+ 窗棂
    put(paper, T(new THREE.PlaneGeometry(2 * DRZ - 0.3, 0.2), [s * (DRX + 0.004), 3.24, 0], [0, s > 0 ? PI / 2 : -PI / 2, 0]));
    put(paper, T(new THREE.PlaneGeometry(2 * DRX - 0.3, 0.2), [0, 3.24, s * (DRZ + 0.004)], [0, s > 0 ? 0 : PI, 0]));
    for (let i = 0; i <= 12; i++) put(ebony, T(box(0.03, 0.2, 0.025), [s * (DRX + 0.012), 3.24, -DRZ + 0.15 + (i / 12) * (2 * DRZ - 0.3)]));
    for (let i = 0; i <= 6; i++) put(ebony, T(box(0.025, 0.2, 0.03), [-DRX + 0.15 + (i / 6) * (2 * DRX - 0.3), 3.24, s * (DRZ + 0.012)]));
    put(gold, T(box(0.014, 0.012, 2 * DRZ), [s * (DRX + 0.02), 3.13, 0]));
    put(gold, T(box(0.014, 0.012, 2 * DRZ), [s * (DRX + 0.02), 3.35, 0]));
    put(gold, T(box(2 * DRX, 0.012, 0.014), [0, 3.13, s * (DRZ + 0.02)]));
    put(gold, T(box(2 * DRX, 0.012, 0.014), [0, 3.35, s * (DRZ + 0.02)]));
  }
  // 上檐
  const UPB = { bx: 0.94, bz: 1.54, tx: 0.03, y0: 3.46, h: 0.56, lift: 0.18, flare: 0.09, pitch: 0.14, amp: 0.026 };
  UPB.tz = UPB.bz - (UPB.bx - UPB.tx);
  const RU = buildRoof(UPB, { full: true });
  // 正脊 + 两头卷云吻兽 + 中间宝珠
  const ridgeY = UPB.y0 + UPB.h + UPB.amp + 0.03;
  put(tileMat, T(new THREE.CylinderGeometry(0.06, 0.06, 2 * UPB.tz + 0.08, 10), [0, ridgeY, 0], [PI / 2, 0, 0]));
  put(gold, T(new THREE.CylinderGeometry(0.012, 0.012, 2 * UPB.tz + 0.08, 6), [0, ridgeY + 0.058, 0], [PI / 2, 0, 0]));
  {
    const c = new THREE.Shape();
    c.moveTo(0, 0); c.lineTo(0.14, 0);
    c.bezierCurveTo(0.2, 0.06, 0.2, 0.2, 0.12, 0.26);
    c.bezierCurveTo(0.04, 0.3, -0.04, 0.22, 0.02, 0.16);
    c.bezierCurveTo(0.06, 0.12, 0.11, 0.16, 0.08, 0.2);
    c.bezierCurveTo(0.12, 0.14, 0.08, 0.06, 0.0, 0.06); c.lineTo(0, 0);
    const cg = new THREE.ExtrudeGeometry(c, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 1, curveSegments: 7 });
    for (const s of [1, -1]) {
      const g = cg.clone();
      // 形状 x 转到 +Z（屋脊外侧），y 向上，挤出沿 -X；-Z 那头先镜像
      if (s < 0) T(g, [0, 0, 0], [0, 0, 0], [-1, 1, 1]);
      put(gold, T(g, [0.025, ridgeY + 0.02, s * (UPB.tz - 0.02)], [0, -PI / 2, 0]));
    }
    cg.dispose();
    put(gold, T(lathe([[0, 0], [0.07, 0.0], [0.05, 0.04], [0.03, 0.06], [0.0, 0.07]], 16), [0, ridgeY + 0.04, 0]));
  }
  const pearl = noShadow(new THREE.Mesh(sph(0.075, 16, 12), pearlMat));
  pearl.position.set(0, ridgeY + 0.17, 0);
  group.add(pearl);

  // 瓦当：实例化金色小圆片
  {
    const g = new THREE.CylinderGeometry(0.036, 0.036, 0.02, 8);
    const im = new THREE.InstancedMesh(g, goldMatte, tileEnds.length);
    const up = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3();
    tileEnds.forEach(({ p, dir }, i) => {
      d.set(dir[0], dir[1], dir[2]).normalize();
      _q.setFromUnitVectors(up, d);
      _m4.compose(_v.set(p[0] + d.x * 0.008, p[1] - 0.01, p[2] + d.z * 0.008), _q, _s.set(1, 1, 1));
      im.setMatrixAt(i, _m4);
    });
    group.add(im);
  }

  // ================= 柜台 =================
  const CX0 = 0.26, CX1 = 0.76, CH = 1.0, CZ = 1.34;
  // 踢脚
  put(ebony, T(box(CX1 - CX0 + 0.04, 0.1, 2 * CZ + 0.04), [(CX0 + CX1) / 2, PLY + 0.05, 0]));
  // 柜身
  put(ebony, T(box(CX1 - CX0 - 0.04, CH - PLY - 0.16, 2 * CZ - 0.04), [(CX0 + CX1) / 2 - 0.02, (PLY + 0.1 + CH - 0.06) / 2, 0]));
  // 柜面：圆角厚板（挤出带倒角）
  {
    const s = new THREE.Shape(), w = CX1 - CX0 + 0.08, l = 2 * CZ + 0.12, r = 0.04;
    s.moveTo(-w / 2 + r, -l / 2); s.lineTo(w / 2 - r, -l / 2); s.quadraticCurveTo(w / 2, -l / 2, w / 2, -l / 2 + r);
    s.lineTo(w / 2, l / 2 - r); s.quadraticCurveTo(w / 2, l / 2, w / 2 - r, l / 2); s.lineTo(-w / 2 + r, l / 2);
    s.quadraticCurveTo(-w / 2, l / 2, -w / 2, l / 2 - r); s.lineTo(-w / 2, -l / 2 + r); s.quadraticCurveTo(-w / 2, -l / 2, -w / 2 + r, -l / 2);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 3, curveSegments: 4 });
    put(ebony, T(g, [(CX0 + CX1) / 2 + 0.02, CH - 0.052, 0], [-PI / 2, 0, 0]));
    // 柜面前沿金边
    put(goldMatte, T(box(0.012, 0.012, l - 0.04), [(CX0 + CX1) / 2 + 0.02 + w / 2 + 0.012, CH - 0.03, 0]));
  }
  // 柜前四块凸起面板：乌木线脚框 + 金色内框 + 中心金环
  {
    const fx = CX1 - 0.02, nP = 4, pw = (2 * CZ - 0.16) / nP, py0 = PLY + 0.16, py1 = CH - 0.12;
    for (let i = 0; i < nP; i++) {
      const zc = -CZ + 0.08 + (i + 0.5) * pw;
      const hw = pw / 2 - 0.05, hh = (py1 - py0) / 2, yc = (py0 + py1) / 2;
      // 外框线脚
      put(ebony, T(box(0.03, 0.035, 2 * hw + 0.035), [fx + 0.015, yc + hh, zc]));
      put(ebony, T(box(0.03, 0.035, 2 * hw + 0.035), [fx + 0.015, yc - hh, zc]));
      put(ebony, T(box(0.03, 2 * hh, 0.035), [fx + 0.015, yc, zc - hw]));
      put(ebony, T(box(0.03, 2 * hh, 0.035), [fx + 0.015, yc, zc + hw]));
      // 金内框
      const ih = hh - 0.05, iw = hw - 0.05;
      put(gold, T(box(0.01, 0.01, 2 * iw), [fx + 0.01, yc + ih, zc]));
      put(gold, T(box(0.01, 0.01, 2 * iw), [fx + 0.01, yc - ih, zc]));
      put(gold, T(box(0.01, 2 * ih, 0.01), [fx + 0.01, yc, zc - iw]));
      put(gold, T(box(0.01, 2 * ih, 0.01), [fx + 0.01, yc, zc + iw]));
      // 中心：金环 + 四瓣
      put(gold, T(tor(0.075, 0.01, 6, 28), [fx + 0.012, yc, zc], [0, PI / 2, 0]));
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * PI * 2 + PI / 4;
        put(gold, T(sph(0.03, 8, 5), [fx + 0.01, yc + Math.sin(a) * 0.04, zc + Math.cos(a) * 0.04], [0, 0, 0], [0.3, 1, 0.55]));
      }
      put(gold, T(sph(0.022, 8, 6), [fx + 0.012, yc, zc]));
    }
    // 竖向金线分隔
    for (let i = 0; i <= nP; i++) put(goldMatte, T(box(0.012, py1 - py0 + 0.04, 0.012), [fx + 0.03, (py0 + py1) / 2, -CZ + 0.08 + i * pw]));
  }

  // ================= 玻璃陈列柜（柜面偏 -Z 一侧：摊主站在 +Z 半边前面，别挡住） =================
  const TOP = CH + 0.0;
  {
    const x0 = 0.3, x1 = 0.74, z0 = -1.22, z1 = -0.26, y0 = TOP, hb = 0.07, hg = 0.36;
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, l = z1 - z0;
    put(ebony, T(box(w + 0.04, hb, l + 0.04), [cx, y0 + hb / 2, cz]));
    put(gold, T(box(w + 0.05, 0.012, l + 0.05), [cx, y0 + hb, cz]));
    put(velvet, T(box(w - 0.02, 0.02, l - 0.02), [cx, y0 + hb + 0.01, cz]));
    // 玻璃五面
    const gy = y0 + hb + hg / 2;
    put(glass, T(new THREE.PlaneGeometry(l, hg), [x1, gy, cz], [0, PI / 2, 0]));
    put(glass, T(new THREE.PlaneGeometry(l, hg), [x0, gy, cz], [0, -PI / 2, 0]));
    put(glass, T(new THREE.PlaneGeometry(w, hg), [cx, gy, z1]));
    put(glass, T(new THREE.PlaneGeometry(w, hg), [cx, gy, z0], [0, PI, 0]));
    put(glass, T(new THREE.PlaneGeometry(w, l), [cx, y0 + hb + hg, cz], [-PI / 2, 0, 0]));
    // 金框：竖边、顶边
    const e = 0.014;
    for (const x of [x0, x1]) for (const z of [z0, z1]) put(gold, T(box(e, hg, e), [x, gy, z]));
    for (const x of [x0, x1]) put(gold, T(box(e, e, l), [x, y0 + hb + hg, cz]));
    for (const z of [z0, z1]) put(gold, T(box(w, e, e), [cx, y0 + hb + hg, z]));
    // 顶盖：薄乌木 + 四角金钮
    put(ebony, T(box(w + 0.03, 0.025, l + 0.03), [cx, y0 + hb + hg + 0.012, cz]));
    for (const x of [x0, x1]) for (const z of [z0, z1]) put(gold, T(sph(0.018, 8, 6), [x, y0 + hb + hg + 0.035, z]));
    const fy = y0 + hb + 0.02;
    // 玉璧：立在小金座上
    const bi = lathe([[0.03, -0.006], [0.085, -0.006], [0.088, 0], [0.085, 0.006], [0.03, 0.006], [0.027, 0], [0.03, -0.006]], 36);
    put(jade, T(bi, [cx - 0.02, fy + 0.1, z0 + 0.22], [0, 0, PI / 2]));
    put(gold, T(box(0.06, 0.02, 0.1), [cx - 0.02, fy + 0.01, z0 + 0.22]));
    // 金锭三只
    const ingot = lathe([[0, 0], [0.024, 0], [0.034, 0.012], [0.046, 0.03], [0.05, 0.04], [0.044, 0.042], [0.03, 0.034], [0.022, 0.044], [0.012, 0.054], [0, 0.056]], 16);
    for (const [dx, dz, ry] of [[0.07, 0.5, 0.3], [-0.06, 0.58, -0.4], [0.02, 0.72, 1.2]]) put(gold, T(ingot.clone(), [cx + dx, fy, z0 + dz], [0, ry, 0], [1.5, 1, 1]));
    ingot.dispose();
    // 晶核两颗（发光）
    for (const [dx, dz, s] of [[0.08, 0.86, 1], [-0.07, 0.9, 0.75]]) {
      put(crystal, T(new THREE.OctahedronGeometry(0.05 * s, 0), [cx + dx, fy + 0.07 * s, z0 + dz], [0.2, 0.5, 0.1], [1, 1.5, 1]));
    }
    // 小鼎
    put(bronze, T(lathe([[0, 0.03], [0.05, 0.03], [0.06, 0.06], [0.058, 0.1], [0.064, 0.105], [0.05, 0.1], [0, 0.09]], 16), [cx - 0.08, fy, z0 + 0.84]));
    for (let k = 0; k < 3; k++) { const a = (k / 3) * PI * 2; put(bronze, T(cyl(0.008, 0.006, 0.04, 5), [cx - 0.08 + Math.cos(a) * 0.035, fy + 0.02, z0 + 0.84 + Math.sin(a) * 0.035])); }
    for (const s of [1, -1]) put(bronze, T(tor(0.018, 0.005, 4, 10), [cx - 0.08, fy + 0.12, z0 + 0.84 + s * 0.05], [0, PI / 2, 0]));
  }

  // ================= 柜面另一侧：天平、算盘、油灯 =================
  {
    // 天平
    const bx = 0.5, bz = 0.75;
    put(bronze, T(lathe([[0, 0], [0.08, 0], [0.08, 0.02], [0.03, 0.04], [0.016, 0.06], [0.014, 0.36], [0.024, 0.38], [0, 0.4]], 16), [bx, TOP, bz]));
    put(bronze, T(cyl(0.008, 0.008, 0.46, 6), [bx, TOP + 0.37, bz], [PI / 2, 0, 0]));
    put(gold, T(sph(0.022, 8, 6), [bx, TOP + 0.37, bz]));
    for (const s of [1, -1]) {
      const pz = bz + s * 0.22, py = TOP + 0.12;
      put(bronze, T(lathe([[0, 0], [0.07, 0.01], [0.085, 0.03], [0.08, 0.032], [0, 0.014]], 18), [bx, py, pz]));
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * PI * 2, ex = Math.cos(a) * 0.07, ez = Math.sin(a) * 0.07;
        const len = Math.hypot(ex, 0.24, ez);
        const g = cyl(0.0025, 0.0025, len, 3);
        _q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-ex, 0.24, -ez).normalize());
        _m4.compose(_v.set(bx + ex / 2, py + 0.03 + 0.12, pz + ez / 2), _q, _s.set(1, 1, 1));
        g.applyMatrix4(_m4);
        put(bronze, g);
      }
      put(gold, T(ingot2(), [bx, py + 0.03, pz], [0, 0.5, 0], [1.3, 0.8, 0.9]));
    }
    // 算盘
    const ax = 0.54, az = 0.15;
    put(ebony, T(box(0.2, 0.025, 0.42), [ax, TOP + 0.0125, az]));
    for (const s of [1, -1]) put(ebony, T(box(0.2, 0.03, 0.02), [ax, TOP + 0.035, az + s * 0.2]));
    for (const s of [1, -1]) put(ebony, T(box(0.02, 0.03, 0.42), [ax + s * 0.09, TOP + 0.035, az]));
    put(ebony, T(box(0.012, 0.03, 0.42), [ax - 0.035, TOP + 0.035, az]));
    const beadG = sph(0.012, 6, 4);
    for (let r = 0; r < 7; r++) {
      const z = az - 0.165 + r * 0.055;
      put(gold, T(cyl(0.002, 0.002, 0.18, 4), [ax, TOP + 0.04, z], [0, 0, PI / 2]));
      for (let b = 0; b < 5; b++) put(painted, T(beadG.clone(), [ax + 0.075 - b * 0.022 - (b === 4 ? 0.02 : 0), TOP + 0.04, z], [0, 0, PI / 2], [1, 0.7, 1]));
      put(painted, T(beadG.clone(), [ax - 0.06, TOP + 0.04, z], [0, 0, PI / 2], [1, 0.7, 1]));
    }
    beadG.dispose();
    // 油灯：铜座、玻璃罩、暖色火苗
    const lx = 0.48, lz = 1.15;
    put(bronze, T(lathe([[0, 0], [0.07, 0], [0.07, 0.015], [0.025, 0.03], [0.02, 0.12], [0.05, 0.14], [0.055, 0.16], [0.02, 0.17], [0, 0.17]], 16), [lx, TOP, lz]));
    put(glass, T(lathe([[0.04, 0], [0.06, 0.05], [0.055, 0.12], [0.03, 0.18], [0.03, 0.22]], 16), [lx, TOP + 0.16, lz]));
    put(flame, T(lathe([[0, 0], [0.014, 0.012], [0.01, 0.035], [0, 0.06]], 8), [lx, TOP + 0.17, lz]));
  }
  function ingot2() { return lathe([[0, 0], [0.024, 0], [0.034, 0.012], [0.046, 0.03], [0.05, 0.04], [0.044, 0.042], [0.03, 0.034], [0.022, 0.044], [0.012, 0.054], [0, 0.056]], 12); }

  // ================= 多宝格：月洞门两侧的古董架 =================
  {
    const x0 = -0.83, x1 = -0.6, cxm = (x0 + x1) / 2, d = x1 - x0;
    for (const s of [1, -1]) {
      const zc = s * 1.3, w = 0.5, z0 = zc - w / 2, y0 = PLY, y1 = 2.0, t = 0.025;
      put(ebony, T(box(d, t, w), [cxm, y0 + 0.08, zc]));
      put(ebony, T(box(d, t, w), [cxm, y1, zc]));
      put(ebony, T(box(d, y1 - y0, t), [cxm, (y0 + y1) / 2, z0]));
      put(ebony, T(box(d, y1 - y0, t), [cxm, (y0 + y1) / 2, z0 + w]));
      put(ebony, T(box(0.02, y1 - y0, w), [x0 + 0.01, (y0 + y1) / 2, zc]));
      // 错落的格子
      const shelves = [[0.62, 0, 1], [1.05, 0, 0.55], [1.12, 0.55, 1], [1.5, 0, 1], [1.72, 0.4, 1]];
      for (const [y, a, b] of shelves) put(ebony, T(box(d, t, (b - a) * w), [cxm, y, z0 + ((a + b) / 2) * w]));
      for (const [za, ya, yb] of [[0.55, 0.62, 1.12], [0.4, 1.5, 2.0], [0.7, 0.08, 0.62]]) put(ebony, T(box(d, yb - ya, t), [cxm, (ya + yb) / 2, z0 + za * w]));
      // 金线收边
      put(gold, T(box(0.012, 0.012, w), [x1 + 0.006, y1 + 0.012, zc]));
      put(gold, T(box(0.012, y1 - y0, 0.012), [x1 + 0.006, (y0 + y1) / 2, z0]));
      put(gold, T(box(0.012, y1 - y0, 0.012), [x1 + 0.006, (y0 + y1) / 2, z0 + w]));
      // 摆件
      const mz = (f) => z0 + f * w, mx = cxm + 0.02;
      // 梅瓶（青瓷）
      put(porcelain, T(lathe([[0, 0], [0.04, 0], [0.06, 0.06], [0.065, 0.14], [0.045, 0.22], [0.022, 0.25], [0.026, 0.28], [0, 0.28]], 18), [mx, 0.64, mz(0.25)]));
      // 晶核摆在小金托上
      put(gold, T(cyl(0.05, 0.04, 0.03, 12), [mx, 1.135, mz(0.78)]));
      put(crystal, T(new THREE.OctahedronGeometry(0.06, 0), [mx, 1.22, mz(0.78)], [0, 0.4, 0], [1, 1.5, 1]));
      // 玉璧立架
      put(jade, T(lathe([[0.025, -0.005], [0.07, -0.005], [0.072, 0], [0.07, 0.005], [0.025, 0.005], [0.022, 0], [0.025, -0.005]], 28), [mx, 1.15, mz(0.27)], [0, 0, PI / 2]));
      put(gold, T(box(0.05, 0.025, 0.08), [mx, 1.08 + 0.0125, mz(0.27)]));
      // 葫芦瓶（白瓷）
      put(porcelain, T(lathe([[0, 0], [0.035, 0], [0.055, 0.04], [0.05, 0.08], [0.028, 0.1], [0.038, 0.13], [0.032, 0.17], [0.012, 0.19], [0, 0.2]], 16), [mx, 1.52, mz(0.2)]));
      // 青铜小鼎
      put(bronze, T(lathe([[0, 0.02], [0.06, 0.02], [0.07, 0.05], [0.066, 0.1], [0.075, 0.11], [0, 0.1]], 14), [mx, 1.73, mz(0.68)]));
      // 金锭摞
      put(gold, T(ingot2(), [mx, 0.2, mz(0.3)], [0, 0.2, 0], [1.5, 1, 1]));
      put(gold, T(ingot2(), [mx + 0.01, 0.2, mz(0.5)], [0, -0.3, 0], [1.5, 1, 1]));
      put(gold, T(ingot2(), [mx, 0.25, mz(0.4)], [0, 0.6, 0], [1.5, 1, 1]));
      // 底格小匣子
      put(bronze, T(box(0.12, 0.1, 0.14), [mx, 0.2 + 0.05, mz(0.85)]));
    }
  }

  // ================= 帷幔：两侧束起的深紫丝绸 + 前檐垂幔 =================
  const PURPLE = new THREE.Color('#3d1b6e'), HEM = new THREE.Color('#b98a34');
  function clothGeo(nu, nv, fn) {
    const pos = [], col = [], sway = [], uv = [], idx = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = i / nu, v = j / nv;
      const r = fn(u, v);
      pos.push(r.p[0], r.p[1], r.p[2]);
      const c = r.hem ? HEM : PURPLE;
      const sh = r.shade ?? 1;
      col.push(c.r * sh, c.g * sh, c.b * sh);
      sway.push(r.sway);
      uv.push(u, v);
    }
    const row = nu + 1;
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * row + i; idx.push(a, a + 1, a + row + 1, a, a + row + 1, a + row); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('aSway', new THREE.Float32BufferAttribute(sway, 1));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }
  const silkGeos = [];
  const yTopD = BEAM - beamH - 0.02, yTie = 1.15, yBot = PLY + 0.01;
  for (const s of [1, -1]) {
    const zOut = s * (PZ - 0.1), zIn = s * (PZ - 0.68), xD = PX + 0.1;
    const vTie = (yTopD - yTie) / (yTopD - yBot);
    silkGeos.push(clothGeo(30, 40, (u, v) => {
      // 宽度：顶上铺开 → 束带处收紧 → 下摆再散开
      const w = v < vTie ? 1 - 0.86 * Math.pow(v / vTie, 1.25) : 0.14 + 0.32 * smooth(vTie, 1, v);
      const z = zOut + (zIn - zOut) * u * w;
      const pleats = 6;
      const A = 0.03 / Math.max(0.3, w) * (0.5 + 0.5 * smooth(0, 0.25, v));
      let x = xD + Math.sin(u * pleats * PI * 2 + v * 1.5) * Math.min(0.06, A);
      // 内侧边缘在束带上方鼓出一点
      x += Math.sin(Math.min(1, v / vTie) * PI) * 0.05 * u;
      let y = yTopD - v * (yTopD - yBot);
      if (v > vTie) y -= 0;
      const hem = v > 0.965;
      const shade = 0.75 + 0.25 * Math.cos(u * pleats * PI * 2 + v * 1.5);
      const sway = v < vTie ? 0.15 * v / vTie : 0.25 + 0.75 * smooth(vTie, 1, v);
      return { p: [x, y, z], hem, shade, sway };
    }));
    // 束带：金绳环 + 流苏
    const zt = zOut + (zIn - zOut) * 0.07;
    put(gold, T(tor(0.06, 0.012, 6, 18), [xD, yTie, zt], [PI / 2, 0, 0], [0.9, 1.6, 1]));
    put(gold, T(lathe([[0, 0], [0.025, -0.01], [0.03, -0.05], [0.035, -0.16], [0, -0.16]], 10), [xD + 0.05, yTie - 0.04, zt - s * 0.02]));
    put(gold, T(sph(0.026, 10, 8), [xD + 0.05, yTie - 0.03, zt - s * 0.02]));
  }
  // 前檐垂幔：三段弧形垂下，底边金边
  {
    const zL = -(PZ - 0.05), zR = PZ - 0.05, x0 = PX + 0.08, yT = BEAM - 0.01, swags = 3;
    silkGeos.push(clothGeo(120, 10, (u, v) => {
      const z = zL + (zR - zL) * u;
      const f = (u * swags) % 1;
      const drop = 0.12 + 0.2 * Math.sin(PI * f);
      const y = yT - v * drop;
      const x = x0 + 0.04 * Math.sin(PI * f) * Math.sin(v * PI * 0.9) + 0.012 * Math.sin(v * PI * 4 + f * 2);
      const shade = 0.72 + 0.28 * Math.cos(v * PI * 4 + f * 2);
      return { p: [x, y, z], hem: v > 0.82, shade, sway: 0.25 * v };
    }));
    // 垂幔交接处的金流苏
    for (let k = 0; k <= swags; k++) {
      const z = zL + (zR - zL) * (k / swags);
      put(gold, T(sph(0.03, 10, 8), [x0 + 0.03, yT - 0.12, z]));
      put(gold, T(lathe([[0, 0], [0.02, -0.01], [0.028, -0.05], [0.032, -0.18], [0, -0.18]], 10), [x0 + 0.03, yT - 0.13, z]));
    }
  }
  const silkMesh = new THREE.Mesh(merge(silkGeos), silk);
  silkMesh.castShadow = true;
  group.add(silkMesh);

  // ================= 钱串：两根前柱外侧各挂一串无字方孔钱，底下坠紫穗 =================
  {
    const coin = new THREE.Shape();
    coin.absarc(0, 0, 0.048, 0, PI * 2, false);
    const sq = new THREE.Path(); sq.moveTo(-0.014, -0.014); sq.lineTo(-0.014, 0.014); sq.lineTo(0.014, 0.014); sq.lineTo(0.014, -0.014); sq.closePath();
    coin.holes.push(sq);
    const cg = new THREE.ExtrudeGeometry(coin, { depth: 0.008, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.004, bevelSegments: 1, curveSegments: 8 });
    for (const s of [1, -1]) {
      const z = s * (PZ + 0.1), x = PX;
      put(velvet, T(cyl(0.005, 0.005, 0.72, 4), [x, BEAM - beamH - 0.36, z]));
      for (let i = 0; i < 6; i++) {
        const y = BEAM - beamH - 0.1 - i * 0.1;
        // 钱面朝外（±Z），每枚略微错开转角
        put(gold, T(cg.clone(), [x + Math.sin(i * 1.7) * 0.01, y, z - 0.004], [0, s > 0 ? 0 : PI, Math.sin(i * 2.3) * 0.25]));
      }
      put(velvet, T(sph(0.02, 8, 6), [x, BEAM - beamH - 0.74, z]));
      put(velvet, T(lathe([[0, 0], [0.016, -0.01], [0.03, -0.06], [0.034, -0.2], [0, -0.2]], 8), [x, BEAM - beamH - 0.75, z]));
    }
    cg.dispose();
  }

  // ================= 灯笼两盏 =================
  const lanterns = [];
  for (const s of [1, -1]) {
    const lg = new THREE.Group();
    lg.position.set(PX + 0.15, BEAM - 0.02, s * 0.95);
    const body = noShadow(new THREE.Mesh(lathe([[0.04, 0], [0.12, -0.03], [0.155, -0.12], [0.155, -0.22], [0.12, -0.31], [0.04, -0.34]], 20), lanternMat));
    body.position.y = -0.3;
    lg.add(body);
    const caps = [
      T(cyl(0.006, 0.006, 0.3, 4), [0, -0.15, 0]),
      T(lathe([[0, 0], [0.06, 0], [0.07, -0.025], [0.05, -0.04], [0, -0.04]], 14), [0, -0.27, 0]),
      T(lathe([[0, 0], [0.05, 0], [0.07, -0.025], [0.06, -0.04], [0, -0.04]], 14), [0, -0.63, 0]),
      T(sph(0.02, 8, 6), [0, -0.69, 0]),
      T(lathe([[0, 0], [0.018, -0.01], [0.03, -0.05], [0.032, -0.2], [0, -0.2]], 10), [0, -0.7, 0]),
    ];
    const cm = new THREE.Mesh(merge(caps), gold);
    lg.add(cm);
    group.add(lg);
    lanterns.push(lg);
  }

  // ================= 铃铛与风铎：挂在八个翼角下（实例化，tick 里摆） =================
  const bellGeo = (() => {
    const parts = [
      T(tor(0.012, 0.004, 4, 10), [0, -0.012, 0]),
      T(lathe([[0, 0], [0.014, -0.002], [0.026, -0.012], [0.032, -0.04], [0.036, -0.07], [0.044, -0.085], [0.04, -0.086], [0.03, -0.07], [0.0, -0.065]], 14), [0, -0.022, 0]),
      T(cyl(0.003, 0.003, 0.09, 4), [0, -0.12, 0]),
      T(sph(0.012, 6, 5), [0, -0.1, 0]),
    ];
    // 风铎片：抽象卷云形薄片
    const sh = new THREE.Shape();
    sh.moveTo(0, 0); sh.quadraticCurveTo(0.04, -0.02, 0.035, -0.06); sh.quadraticCurveTo(0.02, -0.1, 0, -0.12);
    sh.quadraticCurveTo(-0.02, -0.1, -0.035, -0.06); sh.quadraticCurveTo(-0.04, -0.02, 0, 0);
    parts.push(T(new THREE.ExtrudeGeometry(sh, { depth: 0.005, bevelEnabled: false, curveSegments: 6 }), [0, -0.16, -0.0025]));
    return merge(parts);
  })();
  const bells = new THREE.InstancedMesh(bellGeo, bronze, tips.length);
  bells.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  group.add(bells);
  const bellScale = 1.35;

  // ================= 地雾：贴地流动的淡紫雾，光门那头更浓更亮 =================
  const fogMat = new THREE.ShaderMaterial({
    uniforms: { uTime: U.time, uA: { value: 0.55 } },
    transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uTime, uA; varying vec2 vUv; ${NOISE}
      void main(){
        vec2 p = vUv * vec2(2.6, 4.2);
        float n = fbm(p * 1.2 + vec2(-uTime * 0.16, uTime * 0.03));
        n = fbm(p * 0.9 + n * 1.6 + vec2(-uTime * 0.07, -uTime * 0.02));
        // 四边柔和收掉；越往前（柜台外、踏步）越浓——镜头主要看得见前面这一条
        float edge = smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.9, vUv.x) * smoothstep(0.0, 0.1, vUv.y) * smoothstep(1.0, 0.9, vUv.y);
        float gate = exp(-pow((vUv.x - 0.08) * 3.2, 2.0)) * exp(-pow((vUv.y - 0.5) * 3.0, 2.0));
        float a = smoothstep(0.3, 0.75, n) * edge * uA * (0.55 + 0.6 * vUv.x + 0.6 * gate);
        vec3 c = mix(vec3(0.5, 0.38, 0.76), vec3(0.75, 0.55, 1.1), gate);
        gl_FragColor = vec4(c, a);
      }`,
  });
  const fogPlanes = [];
  // [高度, 中心 x, 进深, 宽, 浓度]：台面上一层、台基外地面一层（漫出台沿）、半空一层薄的
  for (const [y, cx, dx, dz, a] of [[PLY + 0.03, 0.13, 2.46, 3.9, 0.8], [0.04, 0.04, 2.68, 4.3, 0.75], [PLY + 0.24, 0.2, 2.3, 3.6, 0.4]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(dx, dz), fogPlanes.length ? fogMat.clone() : fogMat);
    m.material.uniforms.uTime = U.time;
    m.material.uniforms.uA.value = a;
    m.rotation.x = -PI / 2;
    m.position.set(cx, y, 0);
    m.renderOrder = 2;
    noShadow(m);
    group.add(m);
    fogPlanes.push(m);
  }

  // 光门前涌出的一层薄雾（竖着的面，叠加发光，往上往外飘）
  const mist = noShadow(new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.9), new THREE.ShaderMaterial({
    uniforms: { uTime: U.time },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uTime; varying vec2 vUv; ${NOISE}
      void main(){
        vec2 p = vUv * vec2(2.4, 1.9);
        float n = fbm(p * 1.5 + vec2(0.0, -uTime * 0.16));
        n = fbm(p * 1.1 + n * 1.5 + vec2(uTime * 0.04, -uTime * 0.09));
        vec2 d = (vUv - vec2(0.5, 0.45)) * vec2(1.3, 1.0);
        float shape = smoothstep(0.55, 0.1, length(d));
        float a = smoothstep(0.38, 0.85, n) * shape;
        gl_FragColor = vec4(vec3(0.62, 0.42, 1.0) * 0.6, a);
      }`,
  })));
  mist.position.set(WALLX + 0.35, GATE_Y + 0.05, 0);
  mist.rotation.y = PI / 2;
  mist.renderOrder = 4;
  group.add(mist);

  // ================= 积雪 =================
  {
    const snowGeos = [];
    const addRoofSnow = (R, cfg, vMax) => {
      for (let f = 0; f < 4; f++) {
        const L = R.lenEave[f];
        const nT = Math.max(2, Math.round(L / R.pitch));
        const thick = (u, v) => {
          const e = smooth(0, 0.06, u * L) * smooth(0, 0.06, (1 - u) * L);
          const n = vnoise(u * L * 1.3 + f * 7, v * 3.5) * 0.75 + vnoise(u * L * 5 + 3, v * 11) * 0.25;
          // 檐口一圈滑落露出琉璃瓦，坡面上一片片积着
          const cover = smooth(0.08, 0.3, v) * smooth(0.22, 0.45, n + 0.3 * v);
          const body = 0.012 + 0.05 * n * (1 - 0.35 * v);
          return e * cover * (body + cfg.amp * 0.6) - 0.022 * (1 - cover * e);
        };
        let g = surfGeo(R, f, { u0: 0.0, u1: 1, v0: 0.02, v1: vMax, segU: nT * 2, segV: 9, ripple: 0.55, thick });
        if (g.attributes.normal.getY(Math.floor(g.attributes.normal.count / 2)) < 0) { g.dispose(); g = surfGeo(R, f, { u0: 0, u1: 1, v0: 0.02, v1: vMax, segU: nT * 2, segV: 9, ripple: 0.55, thick, flip: true }); }
        snowGeos.push(g);
      }
    };
    addRoofSnow(RL, LOW, 0.97);
    addRoofSnow(RU, UPB, 0.98);
    // 正脊上的雪
    snowGeos.push(T(new THREE.CapsuleGeometry(0.05, 2 * UPB.tz - 0.1, 3, 8), [0, ridgeY + 0.06, 0], [PI / 2, 0, 0], [1.1, 0.7, 1]));
    // 台基、踏步、柜面边上的薄雪
    for (const s of [1, -1]) {
      snowGeos.push(T(new THREE.CapsuleGeometry(0.05, 2.2, 3, 8), [0, PLY + 0.005, s * 2.05], [0, 0, PI / 2], [1, 0.35, 1.2]));
      snowGeos.push(T(new THREE.CapsuleGeometry(0.05, 1.5, 3, 8), [-1.2, PLY + 0.005, s * 1.15], [PI / 2, 0, 0], [1.2, 1, 0.35]));
    }
    // 台基四周的雪堆
    const lump = (x, z, r, sy) => {
      const g = new THREE.SphereGeometry(r, 12, 8);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i);
        const k = 1 + 0.25 * (vnoise(vx * 9 + x * 3, vz * 9 + vy * 4) - 0.5);
        p.setXYZ(i, vx * k, Math.max(-0.02, vy) * k * sy, vz * k);
      }
      g.computeVertexNormals();
      snowGeos.push(T(g, [x, 0, z]));
    };
    lump(1.08, 1.82, 0.26, 0.5); lump(0.8, 1.9, 0.2, 0.55); lump(-1.1, 1.7, 0.28, 0.55); lump(-1.05, -1.82, 0.3, 0.5);
    lump(1.08, -1.84, 0.24, 0.45); lump(-1.15, -0.5, 0.22, 0.6); lump(0.2, 1.9, 0.2, 0.4); lump(-0.4, -1.88, 0.22, 0.45);
    const sm = new THREE.Mesh(merge(snowGeos), snowMat);
    sm.castShadow = true;
    snowG.add(sm);
  }

  // ================= 合并分桶，生成网格 =================
  for (const [mat, list] of buckets) {
    const mesh = new THREE.Mesh(merge(list), mat);
    const transparent = mat === glass;
    if (transparent) { noShadow(mesh); mesh.renderOrder = 3; }
    else mesh.castShadow = !(mat === paper || mat === crystal || mat === flame);
    if (mat === paper || mat === crystal || mat === flame) noShadow(mesh);
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  // ================= 灯光：光门紫光 + 前檐暖光（最多两盏，不投影） =================
  const gateLight = new THREE.PointLight('#b07cff', 3.2, 6, 2);
  gateLight.position.set(WALLX + 0.55, GATE_Y + 0.25, 0);
  gateLight.castShadow = false;
  group.add(gateLight);
  const warmLight = new THREE.PointLight('#ffcf9a', 2.2, 3.2, 2);
  warmLight.position.set(1.15, 1.55, -0.7);
  warmLight.castShadow = false;
  group.add(warmLight);

  // ================= 动画 =================
  const bellPhase = tips.map((_, i) => [hash(i, 1) * 6.28, 0.9 + hash(i, 2) * 0.8]);
  const tmpE = new THREE.Euler(), tmpQ = new THREE.Quaternion(), one = new THREE.Vector3(bellScale, bellScale, bellScale);
  function tick(t = 0) {
    U.time.value = t;
    // 铃铛：被风轻推，各自不同步
    for (let i = 0; i < tips.length; i++) {
      const [ph, f] = bellPhase[i];
      const a = Math.sin(t * f * 1.7 + ph) * 0.12 + Math.sin(t * 3.1 + ph * 2) * 0.03;
      tmpE.set(a * 0.6, 0, a);
      tmpQ.setFromEuler(tmpE);
      _m4.compose(_v.set(tips[i][0], tips[i][1], tips[i][2]), tmpQ, one);
      bells.setMatrixAt(i, _m4);
    }
    bells.instanceMatrix.needsUpdate = true;
    // 灯笼慢慢晃
    lanterns.forEach((lg, i) => { lg.rotation.x = Math.sin(t * 0.9 + i * 2) * 0.05; lg.rotation.z = Math.sin(t * 0.7 + i) * 0.04; });
    // 宝珠、晶核呼吸
    pearlMat.emissiveIntensity = 2.2 + Math.sin(t * 1.3) * 0.5;
    crystal.emissiveIntensity = 2.0 + Math.sin(t * 2.1) * 0.35;
    gateLight.intensity = 3.2 + Math.sin(t * 0.8) * 0.5;
  }
  tick(0);

  return {
    group,
    tick: (t, dt) => tick(t, dt),
    dispose() {
      noCast.dispose();
      bellGeo.dispose();
      dougongGeo.dispose();
    },
  };
}
