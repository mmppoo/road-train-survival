// 《这车我改定了》车内视角（three.js 实时渲染）
// 布局由 interiorLayouts.js 按车型 × 等级 × 进化路线 × 改装件 × 挂车厢自动生成（个别形态手调）。
//   墙、地、顶：贴图平面（钢板 / 软包 / 木板 / 白搪瓷 / 原厂内饰 / 篷布），按米平铺，现场算法线贴图；
//   家具：assets/models/props/<编号>/model.glb（多数为 Blender 脚本自建，煤炉、物资箱、行军床为 Tripo 精模）；
//   结构件（角钢、窗框、炮塔座圈、吊灯）用几何体搭。
// 光：笼式吊灯（暖光，第一盏带投影，随车身轻晃）+ 炉火 / 熔炉火光（闪烁）+ 窗外冷月光（带投影）。

import { buildLayout, hasInteriorFor, SURFACES } from './interiorLayouts.js?v=130';

let THREE = null;
let loaderPromise = null;

// Blender 自建家具的样品车厢（只在检查页用 ?layout=sample_blender 打开，用来验家具质量）
const SAMPLE = {
  title: '家具样品 · 自建模型', tierLabel: '检查用', room: { L: 3.6, W: 2.2, H: 1.95 },
  wall: 'steel', floor: 'floor_plate', window: 'slit',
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
  lamps: [{ x: 0.25, z: 0.0, drop: 0.42, power: 3.8 }],
  windows: [{ x: -0.4, y: 1.4 }, { x: 0.8, y: 1.4 }],
  moon: { x: 0.8, y: 2.9, z: 1.1 + 2.5, tx: 0.1, ty: 0.5, tz: -0.5 },
  camera: { x: -1.62, y: 1.3, z: 0.15, lookX: 1.8, lookY: 0.6, lookZ: -0.1 },
  rooms: [],
};

export function hasInterior(run) {
  return hasInteriorFor(run);
}

function propUrl(id, file) {
  return new URL(`../../assets/models/props/${id}/${file}`, import.meta.url).href;
}
function texUrl(name) {
  return new URL(`../../assets/textures/interior/${name}.jpg?v=130`, import.meta.url).href;
}

const propCache = new Map();
function loadProp(id) {
  if (!loaderPromise) {
    loaderPromise = import('../../vendor/three/addons/loaders/GLTFLoader.js').then((m) => new m.GLTFLoader());
  }
  // 只缓存下载好的原始文件（不缓存 three 对象，因为关闭车内时会释放显存）
  if (!propCache.has(id)) {
    propCache.set(id, Promise.all([
      fetch(propUrl(id, 'model.glb')).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }),
      fetch(propUrl(id, 'size.json')).then((r) => r.json()),
    ]));
    propCache.get(id).catch(() => propCache.delete(id));
  }
  return propCache.get(id).then(([buf, size]) => loaderPromise.then((loader) => new Promise((res, rej) => {
    loader.parse(buf.slice(0), propUrl(id, ''), (gltf) => res({ scene: gltf.scene, size }), rej);
  })));
}

function loadImage(url) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = rej;
    img.src = url;
  });
}

// 由颜色贴图的明暗估出法线贴图，让铆钉、花纹、木纹在灯光下有真实起伏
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
 * opts: { stats, onClose, room: 'main' | 't0' | 't1'…, layoutId: 'sample_blender'（检查页用） }
 */
export async function openInterior(run, opts = {}) {
  const roomKey = opts.room || 'main';
  const layout = opts.layoutId === 'sample_blender' ? SAMPLE : buildLayout(run, roomKey);
  if (!layout) return null;
  if (!THREE) THREE = await import('../../vendor/three/three.module.min.js');

  // ---------- 外层界面 ----------
  const root = document.createElement('div');
  root.className = 'interior-view';
  const stats = opts.stats || {};
  const inside = Number.isFinite(stats.insideTemp) ? `${stats.insideTemp}℃` : '—';
  const outside = Number.isFinite(stats.outsideTemp) ? `${stats.outsideTemp}℃` : '—';
  const tabs = (layout.rooms || []).length > 1
    ? `<div class="interior-tabs">${layout.rooms.map((r) => `<button type="button" data-room="${r.key}" class="${r.key === roomKey ? 'on' : ''}">${r.label}</button>`).join('')}</div>`
    : '';
  root.innerHTML = `
    <canvas class="interior-canvas"></canvas>
    <div class="interior-head">
      <div class="interior-title">${layout.title}<em>${layout.tierLabel || ''}</em></div>
      <div class="interior-temp">车外 <b class="cold">${outside}</b><span>｜</span>车内 <b class="warm">${inside}</b></div>
      ${tabs}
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
  const camera = new THREE.PerspectiveCamera(66, 16 / 9, 0.03, 80);
  camera.position.set(cam.x, cam.y, cam.z);
  const lookBase = new THREE.Vector3(cam.lookX, cam.lookY, cam.lookZ);

  const { L, W, H } = layout.room;
  const disposables = [];
  const track = (o) => { disposables.push(o); return o; };

  // ---------- 贴图与材质 ----------
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  async function surfaceMat(key, side) {
    const sf = SURFACES[key] || SURFACES.steel;
    const img = await loadImage(texUrl(sf.tex));
    const map = track(new THREE.Texture(img));
    map.colorSpace = THREE.SRGBColorSpace;
    const normal = track(new THREE.CanvasTexture(normalFromImage(img, sf.normal)));
    for (const t of [map, normal]) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = Math.min(8, maxAniso);
      t.repeat.set(1 / sf.tile, 1 / sf.tile);
      t.needsUpdate = true;
    }
    return track(new THREE.MeshStandardMaterial({
      map, normalMap: normal, normalScale: new THREE.Vector2(0.9, 0.9),
      roughness: sf.rough, metalness: sf.metal, color: sf.color, side: side || THREE.FrontSide,
    }));
  }
  const [wallMat, floorMat, rugMat] = await Promise.all([
    surfaceMat(layout.wall), surfaceMat(layout.floor),
    (async () => {
      const img = await loadImage(texUrl('rug'));
      const map = track(new THREE.Texture(img)); map.colorSpace = THREE.SRGBColorSpace; map.needsUpdate = true;
      const normal = track(new THREE.CanvasTexture(normalFromImage(img, 1.2)));
      return track(new THREE.MeshStandardMaterial({ map, normalMap: normal, roughness: 0.95, metalness: 0 }));
    })(),
  ]);
  const steelMat = track(new THREE.MeshStandardMaterial({ color: '#3a3f46', roughness: 0.48, metalness: 0.8 }));
  const darkIron = track(new THREE.MeshStandardMaterial({ color: '#1f1c1a', roughness: 0.7, metalness: 0.6 }));
  const isSteel = layout.wall === 'steel' || layout.wall === 'white';

  // 环境反射：昏暗车厢里只给金属一点点高光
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
    const mesh = new THREE.Mesh(track(new THREE.ShapeGeometry(shape, 24)), mat);
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    place(mesh);
    room.add(mesh);
    return mesh;
  }
  function bar(w, h, d, x, y, z, mat = steelMat) {
    const m = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, d)), mat);
    m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
    room.add(m);
    return m;
  }

  wall(rectShape(L, W), floorMat, (m) => { m.rotation.x = -Math.PI / 2; m.position.set(-L / 2, 0, W / 2); });
  wall(rectShape(L, H), wallMat, (m) => { m.position.set(-L / 2, 0, -W / 2); });
  // 右墙开窗：观察缝（窄）或车窗（宽，带玻璃）
  const slit = layout.window === 'slit';
  const WIN_W = slit ? 0.44 : 0.62, WIN_H = slit ? 0.075 : 0.34;
  {
    const s = rectShape(L, H);
    for (const wd of layout.windows) s.holes.push(holeRect(L / 2 - wd.x - WIN_W / 2, wd.y - WIN_H / 2, WIN_W, WIN_H));
    wall(s, wallMat, (m) => { m.rotation.y = Math.PI; m.position.set(L / 2, 0, W / 2); });
    // 外侧再加一层只投影、不显示的板（同样开窗）：单层薄板挡冷光时，紧贴墙面的东西会漏光
    const ghost = track(new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
    const outer = wall(s, ghost, (m) => { m.rotation.y = Math.PI; m.position.set(L / 2, 0, W / 2 + 0.05); });
    outer.receiveShadow = false;
  }
  wall(rectShape(W, H), wallMat, (m) => { m.rotation.y = -Math.PI / 2; m.position.set(L / 2, 0, -W / 2); });
  wall(rectShape(W, H), wallMat, (m) => { m.rotation.y = Math.PI / 2; m.position.set(-L / 2, 0, W / 2); });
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

  // 结构：四角立柱、顶边、顶梁；钢板墙再加腰线加强筋
  const A = 0.045;
  for (const [x, z] of [[-L / 2, -W / 2], [L / 2, -W / 2], [L / 2, W / 2], [-L / 2, W / 2]]) {
    bar(A, H, A, x - Math.sign(x) * A / 2, H / 2, z - Math.sign(z) * A / 2);
  }
  for (const z of [-W / 2 + A / 2, W / 2 - A / 2]) bar(L, A, A, 0, H - A / 2, z);
  for (const x of [-L / 2 + A / 2, L / 2 - A / 2]) bar(A, A, W, x, H - A / 2, 0);
  if (isSteel) for (const z of [-W / 2 + 0.015, W / 2 - 0.015]) bar(L - 2 * A, 0.035, 0.03, 0, Math.min(0.82, H * 0.47), z);
  {
    const n = Math.max(1, Math.floor(L / 1.3));
    for (let i = 1; i <= n; i++) {
      const x = -L / 2 + (L * i) / (n + 1);
      if (tur && Math.abs(x - tur.x) < tur.r + 0.08) continue;
      bar(0.05, 0.06, W - 2 * A, x, H - 0.03, 0);
    }
  }

  // 窗框（观察缝是钢护框；车窗是黑胶条框 + 结霜玻璃）
  const frameMat = slit ? steelMat : track(new THREE.MeshStandardMaterial({ color: '#141414', roughness: 0.8 }));
  const glassMat = slit ? null : track(new THREE.MeshStandardMaterial({ color: '#cfe0ee', roughness: 0.15, metalness: 0, transparent: true, opacity: 0.16, depthWrite: false }));
  for (const wd of layout.windows) {
    const fz = W / 2 - 0.02;
    const t = slit ? 0.03 : 0.035;
    bar(WIN_W + 2 * t, t, 0.05, wd.x, wd.y + WIN_H / 2 + t / 2, fz, frameMat);
    bar(WIN_W + 2 * t, t, 0.05, wd.x, wd.y - WIN_H / 2 - t / 2, fz, frameMat);
    bar(t, WIN_H, 0.05, wd.x - WIN_W / 2 - t / 2, wd.y, fz, frameMat);
    bar(t, WIN_H, 0.05, wd.x + WIN_W / 2 + t / 2, wd.y, fz, frameMat);
    if (glassMat) {
      const g = new THREE.Mesh(track(new THREE.PlaneGeometry(WIN_W, WIN_H)), glassMat);
      g.position.set(wd.x, wd.y, W / 2 - 0.005); g.rotation.y = Math.PI;
      room.add(g);
    }
  }
  // 车外：夜空渐变（只从窗口看得到）+ 横着刮的风雪
  {
    const c = document.createElement('canvas'); c.width = 4; c.height = 128;
    const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, 128);
    gr.addColorStop(0, '#0a1424'); gr.addColorStop(0.55, '#33506f'); gr.addColorStop(0.62, '#a9bfd4'); gr.addColorStop(1, '#5f7286');
    g.fillStyle = gr; g.fillRect(0, 0, 4, 128);
    const t = track(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace;
    const sky = new THREE.Mesh(track(new THREE.PlaneGeometry(L + 16, 7)), track(new THREE.MeshBasicMaterial({ map: t })));
    sky.position.set(0, 1.5, W / 2 + 3.2); sky.rotation.y = Math.PI;
    scene.add(sky);
  }
  const SNOW_N = Math.min(2400, 600 + Math.round(L * 180));
  const snowSpan = L + 8;
  const snowPos = new Float32Array(SNOW_N * 3);
  const snowVel = new Float32Array(SNOW_N);
  for (let i = 0; i < SNOW_N; i++) {
    snowPos[i * 3] = (Math.random() - 0.5) * snowSpan;
    snowPos[i * 3 + 1] = Math.random() * 3;
    snowPos[i * 3 + 2] = W / 2 + 0.15 + Math.random() * 2.8;
    snowVel[i] = 3 + Math.random() * 4;
  }
  const snowGeo = track(new THREE.BufferGeometry());
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  scene.add(new THREE.Points(snowGeo, track(new THREE.PointsMaterial({ color: '#dfe9f5', size: 0.018, transparent: true, opacity: 0.85, depthWrite: false }))));

  if (layout.rug) {
    const r = layout.rug;
    const rug = new THREE.Mesh(track(new THREE.ShapeGeometry(rectShape(r.w, r.d))), rugMat);
    rugMat.map.repeat.set(1 / r.w, 1 / r.d); rugMat.normalMap.repeat.copy(rugMat.map.repeat);
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(r.x - r.w / 2, 0.006, r.z + r.d / 2);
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

  // ---------- 笼式吊灯（第一盏投影） ----------
  const brass = track(new THREE.MeshStandardMaterial({ color: '#8a6a32', roughness: 0.35, metalness: 0.9 }));
  const cableMat = track(new THREE.MeshStandardMaterial({ color: '#111', roughness: 0.8 }));
  const bulbMat = track(new THREE.MeshStandardMaterial({ color: '#fff3dc', emissive: '#ffb45e', emissiveIntensity: 6, roughness: 0.2 }));
  const lampPivots = [];
  layout.lamps.forEach((lc, li) => {
    const pivot = new THREE.Group();
    pivot.position.set(lc.x, H, lc.z);
    room.add(pivot);
    lampPivots.push(pivot);
    const cable = new THREE.Mesh(track(new THREE.CylinderGeometry(0.006, 0.006, lc.drop, 6)), cableMat);
    cable.position.y = -lc.drop / 2;
    pivot.add(cable);
    const head = new THREE.Group();
    head.position.y = -lc.drop;
    pivot.add(head);
    const socket = new THREE.Mesh(track(new THREE.CylinderGeometry(0.025, 0.028, 0.06, 16)), brass);
    socket.position.y = -0.03;
    const bulb = new THREE.Mesh(track(new THREE.SphereGeometry(0.035, 20, 14)), bulbMat);
    bulb.position.y = -0.1; bulb.scale.set(1, 1.25, 1);
    head.add(socket, bulb);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const rod = new THREE.Mesh(track(new THREE.CylinderGeometry(0.0018, 0.0018, 0.15, 5)), darkIron);
      rod.position.set(Math.cos(a) * 0.058, -0.125, Math.sin(a) * 0.058);
      rod.castShadow = li === 0;
      head.add(rod);
    }
    for (const [y, r] of [[-0.055, 0.05], [-0.12, 0.06], [-0.195, 0.058]]) {
      const ringM = new THREE.Mesh(track(new THREE.TorusGeometry(r, 0.002, 5, 28)), darkIron);
      ringM.rotation.x = Math.PI / 2; ringM.position.y = y; ringM.castShadow = li === 0;
      head.add(ringM);
    }
    const light = new THREE.PointLight('#ffb466', lc.power || 2.6, 7, 2);
    light.position.y = -0.1;
    if (li === 0) {
      light.castShadow = true;
      light.shadow.mapSize.set(1024, 1024);
      light.shadow.bias = -0.002;
      light.shadow.radius = 6;
      light.shadow.camera.near = 0.04;
    }
    head.add(light);
  });
  // 墙面反弹回来的暖光（不投影），让影子不至于死黑
  const bounce = new THREE.PointLight('#ff9a52', 0.9 + L * 0.08, Math.max(6, L * 1.2), 2);
  bounce.position.set(layout.lamps[0].x, H * 0.55, 0.2);
  room.add(bounce);

  // 冷月光：从右墙窗外打进来
  const mc = layout.moon;
  const moon = new THREE.SpotLight('#8fb6ff', slit ? 60 : 45, 14, slit ? 0.42 : 0.5, 0.5, 1.2);
  moon.position.set(mc.x, mc.y, mc.z);
  moon.target.position.set(mc.tx, mc.ty, mc.tz);
  moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  moon.shadow.bias = -0.0008;
  scene.add(moon, moon.target);
  scene.add(new THREE.HemisphereLight('#3c4a60', '#2a1d14', 0.3));

  // ---------- 家具 ----------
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
  const flickers = [];
  const ids = [...new Set(layout.props.map((p) => p.id))];
  const loadedById = new Map();
  (await Promise.allSettled(ids.map((id) => loadProp(id)))).forEach((res, i) => {
    if (res.status === 'fulfilled') loadedById.set(ids[i], res.value);
    else console.warn('车内家具加载失败：', ids[i], res.reason);
  });
  const usedOnce = new Set();
  for (const p of layout.props) {
    const got = loadedById.get(p.id);
    if (!got) continue;
    const obj = usedOnce.has(p.id) ? got.scene.clone(true) : got.scene;
    usedOnce.add(p.id);
    const size = got.size;
    obj.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = true; o.receiveShadow = true;
      const m = o.material;
      if (!m) return;
      m.envMapIntensity = 0.6;
      // 自建家具只带颜色贴图：现场算一张法线贴图，让木纹、帆布纹、漆面磕碰在灯下有起伏
      if (size.made === 'blender' && m.map?.image && !m.normalMap) {
        m.normalMap = propNormal(m.map);
        m.normalScale = new THREE.Vector2(0.8, 0.8);
        m.needsUpdate = true;
      }
    });
    obj.rotation.y = p.rot || 0;
    obj.position.set(p.x, 0, p.z);
    room.add(obj);
    const yAxis = new THREE.Vector3(0, 1, 0);
    if (p.chimney && size.top) {
      const top = new THREE.Vector3(size.top[0], size.top[1], size.top[2]).applyAxisAngle(yAxis, p.rot || 0).add(obj.position);
      const len = H - top.y;
      if (len > 0.02) {
        const r = p.id === 'furnace' ? 0.1 : 0.052;
        const pipe = new THREE.Mesh(track(new THREE.CylinderGeometry(r, r, len, 20)), darkIron);
        pipe.position.set(top.x, top.y + len / 2, top.z);
        pipe.castShadow = true; pipe.receiveShadow = true;
        room.add(pipe);
        const flange = new THREE.Mesh(track(new THREE.CylinderGeometry(r + 0.04, r + 0.04, 0.015, 24)), steelMat);
        flange.position.set(top.x, H - 0.008, top.z);
        room.add(flange);
      }
    }
    if (p.fire || p.glow) {
      // 炉门朝向（模型正面朝 +x，转过 rot 之后）前方一点放火光
      const front = new THREE.Vector3(1, 0, 0).applyAxisAngle(yAxis, p.rot || 0);
      const pos = new THREE.Vector3(p.x, size.y * (p.glow ? 0.45 : 0.3), p.z).addScaledVector(front, size.x / 2 + 0.08);
      const fl = new THREE.PointLight('#ff6a1e', p.glow ? 2.2 : 1.4, p.glow ? 4.5 : 3.2, 2);
      fl.position.copy(pos);
      room.add(fl);
      flickers.push({ light: fl, base: fl.intensity, seed: Math.random() * 10 });
    }
  }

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
    lampPivots.forEach((pv, i) => {
      pv.rotation.z = Math.sin(t * 1.7 + i * 0.8) * 0.06 + Math.sin(t * 4.1) * 0.012;
      pv.rotation.x = Math.sin(t * 1.3 + 0.7 + i) * 0.04;
    });
    for (const f of flickers) {
      f.light.intensity = f.base * (0.9 + Math.sin(t * 11 + f.seed) * 0.08 + Math.sin(t * 23.7 + f.seed) * 0.05 + (Math.random() - 0.5) * 0.08);
    }
    const pos = snowGeo.attributes.position.array;
    for (let i = 0; i < SNOW_N; i++) {
      pos[i * 3] -= snowVel[i] * dt;
      pos[i * 3 + 1] -= 0.6 * dt;
      if (pos[i * 3] < -snowSpan / 2 || pos[i * 3 + 1] < 0) { pos[i * 3] = snowSpan / 2; pos[i * 3 + 1] = Math.random() * 3; }
    }
    snowGeo.attributes.position.needsUpdate = true;
    renderer.render(scene, camera);
  }
  raf = requestAnimationFrame(frame);
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('ready')));

  let closed = false;
  let switching = false;
  function close() {
    if (closed) return;
    closed = true;
    cancelAnimationFrame(raf);
    window.removeEventListener('resize', resize);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('keydown', onKey);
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
    root.remove();
    if (!switching) opts.onClose?.();
  }
  root.querySelector('.interior-close').addEventListener('click', close);
  function onKey(e) { if (e.key === 'Escape') close(); }
  window.addEventListener('keydown', onKey);
  // 切换房间（主车厢 / 各节挂车厢）：关掉当前这间，原样打开另一间
  // snapshot：立即画一帧并返回画布（检查页截图用；页面在后台时浏览器会暂停逐帧刷新）
  const handle = { close, snapshot: () => { frame(performance.now()); cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); return canvas; } };
  root.querySelectorAll('.interior-tabs button').forEach((b) => {
    b.addEventListener('click', async () => {
      if (b.dataset.room === roomKey) return;
      switching = true;
      close();
      const next = await openInterior(run, { ...opts, room: b.dataset.room });
      if (next) handle.close = next.close;
      else opts.onClose?.();
    });
  });
  return handle;
}
