// 《这车我改定了》车内视角（three.js 实时渲染）
// 按车辆当前形态（与 3D 公路画面同一套 vehicleModelId）挑一套内饰：
//   墙、地、顶用贴图平面（铆钉钢板 / 花纹钢板），家具是 Tripo 精模（assets/models/props/<物件>/），
//   灯具、炮塔座圈、观察缝等结构件用几何体搭。
// 光：笼式工作灯（暖光，带投影，随车身轻晃）+ 煤炉火光（闪烁）+ 观察缝外透进来的冷月光（带投影）。
// 以后别的车型或等级只需在 LAYOUTS 里加一套数据。

import { vehicleModelId } from './roadScene3d.js?v=120';

let THREE = null;
let loaderPromise = null;

// ---------- 各形态的车厢布局（单位：米） ----------
// 车厢坐标：x 从车尾门（-L/2）指向车头（+L/2），z 从左墙（-W/2）到右墙（+W/2），y 朝上。
const LAYOUTS = {
  trike_gunboat: {
    title: '重炮铁驴 · 装甲厢',
    room: { L: 2.6, W: 1.7, H: 1.75 },
    facilities: ['折叠行军床', '铸铁煤炉', '弹药与物资箱', '笼式工作灯', '炮塔座圈'],
    // 家具精模正面朝 +x；rot 为绕竖直轴转角
    props: [
      { id: 'cot', x: 0.08, z: -0.5, rot: 0 },
      { id: 'stove', x: 0.98, z: 0.5, rot: Math.PI, chimney: true, fire: true },
      { id: 'crates', x: -0.42, z: 0.56, rot: Math.PI / 2 },
    ],
    rug: { x: 0.15, z: 0.1, w: 1.3, d: 0.8 },
    lamp: { x: 0.05, z: -0.2, drop: 0.38 },
    turret: { x: 0.35, z: 0.15, r: 0.3 },
    slits: [{ x: -0.2, y: 1.2 }, { x: 0.55, y: 1.2 }], // 右墙观察缝
    moon: { x: 0.75, y: 2.55, dz: 2.5, tx: 0.0, ty: 0.55, tz: -0.45 },
    camera: { x: -1.15, y: 1.15, z: 0.1, lookX: 1.3, lookY: 0.62, lookZ: -0.1 },
  },
  // Blender 自建家具的样品车厢（只在检查页用 ?layout=sample_blender 打开，用来验家具质量）
  sample_blender: {
    title: '家具样品 · 自建模型',
    room: { L: 3.6, W: 2.2, H: 1.95 },
    facilities: ['上下铺', '双门储物柜', '皮面长沙发', '折叠小桌', '角钢货架', '铸铁煤炉'],
    props: [
      { id: 'bunk', x: 0.2, z: -0.675, rot: -Math.PI / 2 },
      { id: 'locker', x: -1.3, z: -0.85, rot: -Math.PI / 2 },
      { id: 'sofa_bench', x: 0.2, z: 0.78, rot: Math.PI / 2 },
      { id: 'fold_table', x: 0.2, z: 0.05, rot: Math.PI / 2 },
      { id: 'shelf', x: 1.6, z: 0.62, rot: Math.PI },
      { id: 'stove', x: 1.5, z: -0.15, rot: Math.PI, chimney: true, fire: true },
    ],
    rug: { x: 0.2, z: 0.1, w: 1.6, d: 1.0 },
    lamp: { x: 0.25, z: 0.0, drop: 0.42, power: 3.8 },
    slits: [{ x: -0.4, y: 1.4 }, { x: 0.8, y: 1.4 }],
    moon: { x: 0.8, y: 2.9, dz: 2.5, tx: 0.1, ty: 0.5, tz: -0.5 },
    camera: { x: -1.62, y: 1.3, z: 0.15, lookX: 1.8, lookY: 0.6, lookZ: -0.1 },
  },
};

export function hasInterior(run) {
  const id = run ? vehicleModelId(run) : null;
  return !!(id && LAYOUTS[id]);
}

function propUrl(id, file) {
  return new URL(`../../assets/models/props/${id}/${file}`, import.meta.url).href;
}
function texUrl(name) {
  return new URL(`../../assets/textures/interior/${name}.jpg`, import.meta.url).href;
}

function loadProp(id) {
  if (!loaderPromise) {
    loaderPromise = import('../../vendor/three/addons/loaders/GLTFLoader.js').then((m) => new m.GLTFLoader());
  }
  return Promise.all([
    loaderPromise.then((loader) => new Promise((res, rej) => loader.load(propUrl(id, 'model.glb'), res, undefined, rej))),
    fetch(propUrl(id, 'size.json')).then((r) => r.json()),
  ]).then(([gltf, size]) => ({ scene: gltf.scene, size }));
}

function loadImage(url) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = rej;
    img.src = url;
  });
}

// 由颜色贴图的明暗估出法线贴图，让铆钉、花纹在灯光下有真实起伏
function normalFromImage(img, strength, size = 512) {
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  const g = c.getContext('2d');
  g.drawImage(img, 0, 0, size, size);
  const src = g.getImageData(0, 0, size, size).data;
  const h = new Float32Array(size * size);
  for (let i = 0; i < size * size; i++) h[i] = (src[i * 4] * 0.3 + src[i * 4 + 1] * 0.59 + src[i * 4 + 2] * 0.11) / 255;
  const out = g.createImageData(size, size);
  const at = (x, y) => h[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1)) - (at(x - 1, y - 1) + 2 * at(x - 1, y) + at(x - 1, y + 1));
      const dy = (at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1)) - (at(x - 1, y - 1) + 2 * at(x, y - 1) + at(x + 1, y - 1));
      let nx = -dx * strength, ny = dy * strength, nz = 1;
      const l = Math.hypot(nx, ny, nz);
      nx /= l; ny /= l; nz /= l;
      const o = (y * size + x) * 4;
      out.data[o] = (nx * 0.5 + 0.5) * 255;
      out.data[o + 1] = (ny * 0.5 + 0.5) * 255;
      out.data[o + 2] = (nz * 0.5 + 0.5) * 255;
      out.data[o + 3] = 255;
    }
  }
  g.putImageData(out, 0, 0);
  return c;
}

/**
 * 打开车内视角（全屏）。返回 { close }；关闭时释放全部显存。
 * opts: { stats, onClose }
 */
export async function openInterior(run, opts = {}) {
  const modelId = opts.layoutId || vehicleModelId(run);
  const layout = LAYOUTS[modelId];
  if (!layout) return null;
  if (!THREE) THREE = await import('../../vendor/three/three.module.min.js');

  // ---------- 外层界面 ----------
  const root = document.createElement('div');
  root.className = 'interior-view';
  const stats = opts.stats || {};
  const inside = Number.isFinite(stats.insideTemp) ? `${stats.insideTemp}℃` : '—';
  const outside = Number.isFinite(stats.outsideTemp) ? `${stats.outsideTemp}℃` : '—';
  root.innerHTML = `
    <canvas class="interior-canvas"></canvas>
    <div class="interior-head">
      <div class="interior-title">${layout.title}</div>
      <div class="interior-temp">车外 <b class="cold">${outside}</b><span>｜</span>车内 <b class="warm">${inside}</b></div>
    </div>
    <button type="button" class="interior-close">回到车外</button>
    <div class="interior-foot">
      <div class="interior-items">${layout.facilities.map((f) => `<span>${f}</span>`).join('')}</div>
      <div class="interior-hint">拖动画面可环顾车厢</div>
    </div>
    <div class="interior-loading">正在进入车厢…</div>`;
  document.body.appendChild(root);
  const canvas = root.querySelector('canvas');

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch (err) {
    root.remove();
    return null;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#05070b');
  const cam = layout.camera;
  const camera = new THREE.PerspectiveCamera(66, 16 / 9, 0.03, 60);
  camera.position.set(cam.x, cam.y, cam.z);
  const lookBase = new THREE.Vector3(cam.lookX, cam.lookY, cam.lookZ);

  const { L, W, H } = layout.room;
  const disposables = [];
  const track = (o) => { disposables.push(o); return o; };

  // ---------- 贴图 ----------
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  async function surfaceTex(name, normalStrength) {
    const img = await loadImage(texUrl(name));
    const map = track(new THREE.Texture(img));
    map.colorSpace = THREE.SRGBColorSpace;
    const normal = track(new THREE.CanvasTexture(normalFromImage(img, normalStrength)));
    for (const t of [map, normal]) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = Math.min(8, maxAniso);
      t.needsUpdate = true;
    }
    return { map, normal };
  }

  const [wallTex, floorTex, rugTex] = await Promise.all([
    surfaceTex('wall_steel', 2.2), surfaceTex('floor_plate', 3.0), surfaceTex('rug', 1.2),
  ]);

  // 贴图按米平铺：ShapeGeometry 的 UV 就是米，repeat = 1 / 每张贴图覆盖的米数
  function tiled(tex, metersPerTile) {
    const m = tex.map.clone(); const n = tex.normal.clone();
    for (const t of [m, n]) { t.repeat.set(1 / metersPerTile, 1 / metersPerTile); t.needsUpdate = true; track(t); }
    return { map: m, normal: n };
  }
  const wT = tiled(wallTex, 1.1);
  const wallMat = track(new THREE.MeshStandardMaterial({
    map: wT.map, normalMap: wT.normal, normalScale: new THREE.Vector2(0.9, 0.9),
    roughness: 0.62, metalness: 0.55, color: '#c9ccd2',
  }));
  const fT = tiled(floorTex, 0.7);
  const floorMat = track(new THREE.MeshStandardMaterial({
    map: fT.map, normalMap: fT.normal, normalScale: new THREE.Vector2(1.2, 1.2),
    roughness: 0.55, metalness: 0.65, color: '#b9b4ad',
  }));
  const steelMat = track(new THREE.MeshStandardMaterial({ color: '#3a3f46', roughness: 0.48, metalness: 0.8 }));
  const darkIron = track(new THREE.MeshStandardMaterial({ color: '#1f1c1a', roughness: 0.7, metalness: 0.6 }));

  // 环境反射：昏暗的车厢里只给金属一点点高光
  {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color('#0d0f13');
    const warm = new THREE.Mesh(new THREE.SphereGeometry(0.6, 16, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffb36b').multiplyScalar(4) }));
    warm.position.set(0, 2, 0);
    envScene.add(warm);
    const cool = new THREE.Mesh(new THREE.BoxGeometry(3, 0.3, 0.3), new THREE.MeshBasicMaterial({ color: new THREE.Color('#9cc4ff').multiplyScalar(1.5) }));
    cool.position.set(0, 1, 4);
    envScene.add(cool);
    const envRT = pmrem.fromScene(envScene, 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.35;
    track(envRT); pmrem.dispose();
    warm.geometry.dispose(); warm.material.dispose(); cool.geometry.dispose(); cool.material.dispose();
  }

  // ---------- 车厢壳体 ----------
  const room = new THREE.Group();
  scene.add(room);

  function rectShape(w, h) {
    const s = new THREE.Shape();
    s.moveTo(0, 0); s.lineTo(w, 0); s.lineTo(w, h); s.lineTo(0, h); s.closePath();
    return s;
  }
  function holeRect(x, y, w, h) {
    const p = new THREE.Path();
    p.moveTo(x, y); p.lineTo(x, y + h); p.lineTo(x + w, y + h); p.lineTo(x + w, y); p.closePath();
    return p;
  }
  function wall(shape, mat, place) {
    const geo = track(new THREE.ShapeGeometry(shape, 24));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    place(mesh);
    room.add(mesh);
    return mesh;
  }

  // 地板
  wall(rectShape(L, W), floorMat, (m) => { m.rotation.x = -Math.PI / 2; m.position.set(-L / 2, 0, W / 2); });
  // 左墙（z = -W/2，朝 +z）
  wall(rectShape(L, H), wallMat, (m) => { m.position.set(-L / 2, 0, -W / 2); });
  // 右墙（z = +W/2，朝 -z），开观察缝
  const SLIT_W = 0.44, SLIT_H = 0.075;
  {
    const s = rectShape(L, H);
    for (const sl of layout.slits) s.holes.push(holeRect(L / 2 - sl.x - SLIT_W / 2, sl.y - SLIT_H / 2, SLIT_W, SLIT_H));
    wall(s, wallMat, (m) => { m.rotation.y = Math.PI; m.position.set(L / 2, 0, W / 2); });
    // 外侧再加一层只投影、不显示的钢板（同样开缝）：单层薄板挡冷光时，紧贴墙面的角钢会漏光
    const ghost = track(new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
    const outer = wall(s, ghost, (m) => { m.rotation.y = Math.PI; m.position.set(L / 2, 0, W / 2 + 0.05); });
    outer.receiveShadow = false;
  }
  // 前墙（x = +L/2，朝 -x，后面是驾驶室）
  wall(rectShape(W, H), wallMat, (m) => { m.rotation.y = -Math.PI / 2; m.position.set(L / 2, 0, -W / 2); });
  // 后墙（车尾门，镜头背后）
  wall(rectShape(W, H), wallMat, (m) => { m.rotation.y = Math.PI / 2; m.position.set(-L / 2, 0, W / 2); });
  // 车顶（朝下），开炮塔圆口
  const tur = layout.turret;
  {
    const s = rectShape(L, W);
    if (tur) {
      const hole = new THREE.Path();
      hole.absarc(tur.x + L / 2, tur.z + W / 2, tur.r, 0, Math.PI * 2, true);
      s.holes.push(hole);
    }
    wall(s, wallMat, (m) => { m.rotation.x = Math.PI / 2; m.position.set(-L / 2, H, -W / 2); });
  }

  // 角钢：四条竖边、顶边，焊缝处的加强筋
  const angleMat = steelMat;
  function bar(w, h, d, x, y, z) {
    const m = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, d)), angleMat);
    m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
    room.add(m);
    return m;
  }
  const A = 0.045;
  for (const [x, z] of [[-L / 2, -W / 2], [L / 2, -W / 2], [L / 2, W / 2], [-L / 2, W / 2]]) {
    bar(A, H, A, x - Math.sign(x) * A / 2, H / 2, z - Math.sign(z) * A / 2);
  }
  for (const z of [-W / 2 + A / 2, W / 2 - A / 2]) bar(L, A, A, 0, H - A / 2, z);
  for (const x of [-L / 2 + A / 2, L / 2 - A / 2]) bar(A, A, W, x, H - A / 2, 0);
  // 墙上两道横向加强筋（左墙、右墙）
  for (const z of [-W / 2 + 0.015, W / 2 - 0.015]) bar(L - 2 * A, 0.035, 0.03, 0, 0.82, z);
  // 顶上两道横梁
  for (const x of [-0.45, 0.85]) bar(0.05, 0.06, W - 2 * A, x, H - 0.03, 0);

  // 观察缝：钢制护框 + 外面的夜色与风雪
  for (const sl of layout.slits) {
    const fx = sl.x, fy = sl.y, fz = W / 2 - 0.02;
    bar(SLIT_W + 0.08, 0.03, 0.05, fx, fy + SLIT_H / 2 + 0.015, fz);
    bar(SLIT_W + 0.08, 0.03, 0.05, fx, fy - SLIT_H / 2 - 0.015, fz);
    bar(0.03, SLIT_H, 0.05, fx - SLIT_W / 2 - 0.015, fy, fz);
    bar(0.03, SLIT_H, 0.05, fx + SLIT_W / 2 + 0.015, fy, fz);
  }
  // 车外：远处的夜空渐变（只从观察缝看得到）
  {
    const c = document.createElement('canvas'); c.width = 4; c.height = 128;
    const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, 128);
    gr.addColorStop(0, '#0a1424'); gr.addColorStop(0.55, '#33506f'); gr.addColorStop(0.62, '#a9bfd4'); gr.addColorStop(1, '#5f7286');
    g.fillStyle = gr; g.fillRect(0, 0, 4, 128);
    const t = track(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace;
    const sky = new THREE.Mesh(track(new THREE.PlaneGeometry(14, 6)), track(new THREE.MeshBasicMaterial({ map: t })));
    sky.position.set(0, 1.4, W / 2 + 3.2); sky.rotation.y = Math.PI;
    scene.add(sky);
  }
  // 车外飞雪：从车头往车尾横着刮
  const SNOW_N = 900;
  const snowPos = new Float32Array(SNOW_N * 3);
  const snowVel = new Float32Array(SNOW_N);
  for (let i = 0; i < SNOW_N; i++) {
    snowPos[i * 3] = (Math.random() - 0.5) * 8;
    snowPos[i * 3 + 1] = Math.random() * 3;
    snowPos[i * 3 + 2] = W / 2 + 0.15 + Math.random() * 2.8;
    snowVel[i] = 3 + Math.random() * 4;
  }
  const snowGeo = track(new THREE.BufferGeometry());
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snow = new THREE.Points(snowGeo, track(new THREE.PointsMaterial({ color: '#dfe9f5', size: 0.018, transparent: true, opacity: 0.85, depthWrite: false })));
  scene.add(snow);

  // 地毯
  if (layout.rug) {
    const rT = tiled(rugTex, 1);
    rT.map.repeat.set(1 / layout.rug.w, 1 / layout.rug.d); rT.normal.repeat.copy(rT.map.repeat);
    const rug = new THREE.Mesh(track(new THREE.ShapeGeometry(rectShape(layout.rug.w, layout.rug.d))),
      track(new THREE.MeshStandardMaterial({ map: rT.map, normalMap: rT.normal, roughness: 0.95, metalness: 0 })));
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(layout.rug.x - layout.rug.w / 2, 0.006, layout.rug.z + layout.rug.d / 2);
    rug.receiveShadow = true;
    room.add(rug);
  }

  // 炮塔座圈：顶上圆口的钢圈 + 关着的舱盖 + 手摇转盘
  if (tur) {
    const g = new THREE.Group();
    g.position.set(tur.x, H, tur.z);
    const ring = new THREE.Mesh(track(new THREE.TorusGeometry(tur.r, 0.035, 12, 48)), steelMat);
    ring.rotation.x = Math.PI / 2; ring.position.y = -0.02;
    const collarMat = track(wallMat.clone()); collarMat.side = THREE.DoubleSide;
    const collar = new THREE.Mesh(track(new THREE.CylinderGeometry(tur.r, tur.r, 0.12, 48, 1, true)), collarMat);
    collar.position.y = 0.06;
    const hatch = new THREE.Mesh(track(new THREE.CircleGeometry(tur.r, 48)), wallMat);
    hatch.rotation.x = Math.PI / 2; hatch.position.y = 0.12;
    const wheel = new THREE.Mesh(track(new THREE.TorusGeometry(0.09, 0.012, 8, 32)), darkIron);
    wheel.position.set(tur.r - 0.02, -0.12, 0); wheel.rotation.y = Math.PI / 2;
    const axle = new THREE.Mesh(track(new THREE.CylinderGeometry(0.012, 0.012, 0.12, 8)), darkIron);
    axle.position.set(tur.r - 0.02, -0.06, 0);
    for (const m of [ring, collar, hatch, wheel, axle]) { m.castShadow = true; m.receiveShadow = true; g.add(m); }
    room.add(g);
  }

  // ---------- 笼式工作灯（几何体搭：电线、铜灯座、灯泡、钢丝笼） ----------
  const lampCfg = layout.lamp;
  const lampPivot = new THREE.Group();
  lampPivot.position.set(lampCfg.x, H, lampCfg.z);
  room.add(lampPivot);
  const brass = track(new THREE.MeshStandardMaterial({ color: '#8a6a32', roughness: 0.35, metalness: 0.9 }));
  const cable = new THREE.Mesh(track(new THREE.CylinderGeometry(0.006, 0.006, lampCfg.drop, 6)), track(new THREE.MeshStandardMaterial({ color: '#111', roughness: 0.8 })));
  cable.position.y = -lampCfg.drop / 2;
  lampPivot.add(cable);
  const lampHead = new THREE.Group();
  lampHead.position.y = -lampCfg.drop;
  lampPivot.add(lampHead);
  const socket = new THREE.Mesh(track(new THREE.CylinderGeometry(0.025, 0.028, 0.06, 16)), brass);
  socket.position.y = -0.03;
  const bulbMat = track(new THREE.MeshStandardMaterial({ color: '#fff3dc', emissive: '#ffb45e', emissiveIntensity: 6, roughness: 0.2 }));
  const bulb = new THREE.Mesh(track(new THREE.SphereGeometry(0.035, 20, 14)), bulbMat);
  bulb.position.y = -0.1; bulb.scale.set(1, 1.25, 1);
  lampHead.add(socket, bulb);
  const wire = darkIron;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const rod = new THREE.Mesh(track(new THREE.CylinderGeometry(0.0018, 0.0018, 0.15, 5)), wire);
    rod.position.set(Math.cos(a) * 0.058, -0.125, Math.sin(a) * 0.058);
    rod.castShadow = true;
    lampHead.add(rod);
  }
  for (const [y, r] of [[-0.055, 0.05], [-0.12, 0.06], [-0.195, 0.058]]) {
    const ringM = new THREE.Mesh(track(new THREE.TorusGeometry(r, 0.002, 5, 28)), wire);
    ringM.rotation.x = Math.PI / 2; ringM.position.y = y; ringM.castShadow = true;
    lampHead.add(ringM);
  }
  const lampLight = new THREE.PointLight('#ffb466', lampCfg.power || 2.6, 7, 2);
  lampLight.position.y = -0.1;
  lampLight.castShadow = true;
  lampLight.shadow.mapSize.set(1024, 1024);
  lampLight.shadow.bias = -0.002;
  lampLight.shadow.radius = 6;
  lampLight.shadow.camera.near = 0.04;
  lampHead.add(lampLight);
  // 墙面反弹回来的暖光（不投影），让灯笼影子不至于死黑
  const bounce = new THREE.PointLight('#ff9a52', 0.9, 6, 2);
  bounce.position.set(lampCfg.x, H * 0.55, lampCfg.z + 0.2);
  room.add(bounce);

  // 冷月光：从右墙观察缝外打进来
  // 位置取在观察缝外、沿“缝 → 床面”的连线上，冷光才能穿过缝落到床和地板上
  const mc = layout.moon;
  const moon = new THREE.SpotLight('#8fb6ff', 60, 12, 0.42, 0.5, 1.2);
  moon.position.set(mc.x, mc.y, W / 2 + mc.dz);
  moon.target.position.set(mc.tx, mc.ty, mc.tz);
  moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  moon.shadow.bias = -0.0008;
  scene.add(moon, moon.target);
  // 极弱的环境光，让暗角不至于死黑
  scene.add(new THREE.HemisphereLight('#3c4a60', '#2a1d14', 0.3));

  // ---------- 家具精模 ----------
  const normalCache = new Map();
  function propNormal(map) {
    if (!normalCache.has(map.image)) {
      const n = track(new THREE.CanvasTexture(normalFromImage(map.image, 1.6)));
      n.flipY = map.flipY;
      n.wrapS = n.wrapT = THREE.RepeatWrapping;
      n.anisotropy = Math.min(8, maxAniso);
      normalCache.set(map.image, n);
    }
    return normalCache.get(map.image);
  }
  let fireLight = null;
  const fireBase = new THREE.Vector3();
  const loaded = await Promise.allSettled(layout.props.map((p) => loadProp(p.id)));
  loaded.forEach((res, i) => {
    const p = layout.props[i];
    if (res.status !== 'fulfilled') { console.warn('车内家具加载失败：', p.id, res.reason); return; }
    const { scene: obj, size } = res.value;
    obj.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true; o.receiveShadow = true;
        if (o.material) {
          o.material.envMapIntensity = 0.6;
          // 自建家具只带颜色贴图：现场算一张法线贴图，让木纹、帆布纹、漆面磕碰在灯下有起伏
          if (size.made === 'blender' && o.material.map?.image && !o.material.normalMap) {
            o.material.normalMap = propNormal(o.material.map);
            o.material.normalScale = new THREE.Vector2(0.8, 0.8);
            o.material.needsUpdate = true;
          }
        }
      }
    });
    obj.rotation.y = p.rot || 0;
    obj.position.set(p.x, 0, p.z);
    room.add(obj);
    if (p.chimney && size.top) {
      // 烟囱接到车顶
      const top = new THREE.Vector3(size.top[0], size.top[1], size.top[2]).applyAxisAngle(new THREE.Vector3(0, 1, 0), p.rot || 0).add(obj.position);
      const len = H - top.y;
      if (len > 0.02) {
        const pipe = new THREE.Mesh(track(new THREE.CylinderGeometry(0.052, 0.052, len, 20)), darkIron);
        pipe.position.set(top.x, top.y + len / 2, top.z);
        pipe.castShadow = true; pipe.receiveShadow = true;
        room.add(pipe);
        const flange = new THREE.Mesh(track(new THREE.CylinderGeometry(0.09, 0.09, 0.015, 24)), steelMat);
        flange.position.set(top.x, H - 0.008, top.z);
        room.add(flange);
      }
    }
    if (p.fire) {
      // 炉门朝向（模型正面朝 +x，转过 rot 之后）前方一点放火光
      const front = new THREE.Vector3(1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), p.rot || 0);
      fireBase.set(p.x, size.y * 0.3, p.z).addScaledVector(front, size.x / 2 + 0.08);
      fireLight = new THREE.PointLight('#ff6a1e', 1.4, 3.2, 2);
      fireLight.position.copy(fireBase);
      room.add(fireLight);
    }
  });

  // ---------- 交互：拖动环顾 ----------
  const look = { yaw: 0, pitch: 0, tYaw: 0, tPitch: 0 };
  let dragging = null;
  const onDown = (e) => { dragging = { x: e.clientX, y: e.clientY, yaw: look.tYaw, pitch: look.tPitch }; canvas.setPointerCapture?.(e.pointerId); };
  const onMove = (e) => {
    if (!dragging) return;
    const k = 2.2 / Math.max(320, canvas.clientWidth);
    look.tYaw = Math.max(-0.75, Math.min(0.75, dragging.yaw + (e.clientX - dragging.x) * k));
    look.tPitch = Math.max(-0.35, Math.min(0.4, dragging.pitch - (e.clientY - dragging.y) * k));
  };
  const onUp = () => { dragging = null; };
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);

  function resize() {
    const w = root.clientWidth, h = root.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h);
    // 竖屏时把视角放宽一点，保证床和炉子都在画面里
    camera.fov = camera.aspect < 1 ? 82 : 66;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize);

  // ---------- 渲染循环 ----------
  let raf = 0;
  let last = performance.now();
  let t = 0;
  const dir = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    t += dt;
    // 车在雪路上开：车厢轻微颠簸、横晃
    const bump = Math.sin(t * 7.3) * 0.0025 + Math.sin(t * 3.1 + 1) * 0.004;
    const sway = Math.sin(t * 0.9) * 0.012;
    camera.position.set(cam.x, cam.y + bump, cam.z + sway * 0.4);
    look.yaw += (look.tYaw - look.yaw) * Math.min(1, dt * 8);
    look.pitch += (look.tPitch - look.pitch) * Math.min(1, dt * 8);
    dir.copy(lookBase).sub(camera.position);
    dir.applyAxisAngle(up, look.yaw);
    const side = new THREE.Vector3().crossVectors(dir, up).normalize();
    dir.applyAxisAngle(side, look.pitch);
    camera.lookAt(camera.position.clone().add(dir));
    camera.rotateZ(sway * 0.35);
    // 吊灯跟着车身晃，投影随之摆动
    lampPivot.rotation.z = Math.sin(t * 1.7) * 0.06 + Math.sin(t * 4.1) * 0.012;
    lampPivot.rotation.x = Math.sin(t * 1.3 + 0.7) * 0.04;
    // 炉火闪烁
    if (fireLight) {
      fireLight.intensity = 1.25 + Math.sin(t * 11) * 0.12 + Math.sin(t * 23.7) * 0.08 + (Math.random() - 0.5) * 0.12;
    }
    // 风雪
    const pos = snowGeo.attributes.position.array;
    for (let i = 0; i < SNOW_N; i++) {
      pos[i * 3] -= snowVel[i] * dt;
      pos[i * 3 + 1] -= 0.6 * dt;
      if (pos[i * 3] < -4 || pos[i * 3 + 1] < 0) { pos[i * 3] = 4; pos[i * 3 + 1] = Math.random() * 3; }
    }
    snowGeo.attributes.position.needsUpdate = true;
    renderer.render(scene, camera);
  }
  raf = requestAnimationFrame(frame);
  // 首帧着色器编译完再撤掉“正在进入”
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('ready')));

  let closed = false;
  function close() {
    if (closed) return;
    closed = true;
    cancelAnimationFrame(raf);
    window.removeEventListener('resize', resize);
    window.removeEventListener('pointerup', onUp);
    scene.traverse((o) => {
      if (o.isMesh || o.isPoints) {
        o.geometry?.dispose();
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of mats) {
          if (!m) continue;
          for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'aoMap']) m[k]?.dispose?.();
          m.dispose();
        }
      }
      if (o.isLight && o.shadow?.map) o.shadow.map.dispose();
    });
    for (const d of disposables) d.dispose?.();
    renderer.dispose();
    renderer.forceContextLoss?.();
    window.removeEventListener('keydown', onKey);
    root.remove();
    opts.onClose?.();
  }
  root.querySelector('.interior-close').addEventListener('click', close);
  function onKey(e) { if (e.key === 'Escape') close(); }
  window.addEventListener('keydown', onKey);
  return { close };
}
