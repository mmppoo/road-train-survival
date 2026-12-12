import { weatherMaterial } from './weathering.js?v=131';
// 《这车我改定了》实时 3D 公路驾驶画面（three.js）
// 追尾视角：弯道与起伏、车灯投影、路灯光池、暴风雪、路边物资（开过去即拾取）。
// 由 vehicleCanvas.js 动态加载；加载失败或设备不支持 WebGL 时，自动退回原 2D 画面。

let THREE = null;

// ---------- 场景常量（单位：米） ----------
const ROAD_HALF = 4.6;          // 路面半宽
const LANE_LIMIT = 3.5;         // 正常行驶的横向范围
const SHOULDER_LIMIT = 5.2;     // 冲出路面后被雪堆挡住的极限
const ROAD_LEN = 460;           // 路面网格长度
const ROAD_BACK = 30;           // 车后方保留的路面
const TILE_LEN = 24;            // 路面贴图一节的长度
const BEND_CLAMP = 30.0;

// ---------- 五大战区的画面主题 ----------
const ZONE_THEMES = [
  { // 1 冰封死城高架
    skyTop: '#050a14', skyHorizon: '#1b2a40', fog: '#16202e', fogDensity: 0.020,
    hemiSky: '#5d7696', hemiGround: '#1a1f26', hemiIntensity: 0.55, moon: '#9fb6d6', moonIntensity: 0.5,
    ground: '#c9d6e2', groundRough: 0.92, groundY: -0.05, aurora: 0.55, redMoon: 0, beacon: 0,
    poles: 1, barriers: 1, buildings: 1, trees: 0, bridge: 0, lampColor: '#ffb066', skyline: 'city',
  },
  { // 2 跨江冰桥走廊
    skyTop: '#04101f', skyHorizon: '#1d3b5c', fog: '#1a2c40', fogDensity: 0.016,
    hemiSky: '#6c8fb8', hemiGround: '#1d2a38', hemiIntensity: 0.6, moon: '#b4cdf0', moonIntensity: 0.62,
    ground: '#8fb4cc', groundRough: 0.12, groundY: -9, aurora: 0.25, redMoon: 0, beacon: 0,
    poles: 1, barriers: 0, buildings: 0, trees: 0, bridge: 1, lampColor: '#cfe3ff', skyline: 'mountain',
  },
  { // 3 酸雨荒原
    skyTop: '#07130c', skyHorizon: '#2a3d22', fog: '#25331d', fogDensity: 0.026,
    hemiSky: '#7d9a62', hemiGround: '#1c2416', hemiIntensity: 0.5, moon: '#c7e08f', moonIntensity: 0.35,
    ground: '#9aa58a', groundRough: 0.95, groundY: -0.05, aurora: 0, redMoon: 0, beacon: 0,
    poles: 0, barriers: 0, buildings: 0, trees: 1, bridge: 0, lampColor: '#c6f26b', skyline: 'mountain',
  },
  { // 4 血雾怪谈区
    skyTop: '#12030a', skyHorizon: '#4a0d1c', fog: '#341019', fogDensity: 0.024,
    hemiSky: '#a2505f', hemiGround: '#1d0d12', hemiIntensity: 0.45, moon: '#ff8a8a', moonIntensity: 0.45,
    ground: '#b9a7ab', groundRough: 0.92, groundY: -0.05, aurora: 0, redMoon: 1, beacon: 0,
    poles: 0, barriers: 0, buildings: 0, trees: 1, bridge: 0, lampColor: '#ff6b6b', skyline: 'mountain',
  },
  { // 5 赤道方舟前线
    skyTop: '#03050c', skyHorizon: '#16203a', fog: '#141b2e', fogDensity: 0.014,
    hemiSky: '#7a8fc0', hemiGround: '#151a26', hemiIntensity: 0.6, moon: '#d6e2ff', moonIntensity: 0.6,
    ground: '#d3dde8', groundRough: 0.9, groundY: -0.05, aurora: 1, redMoon: 0, beacon: 1,
    poles: 1, barriers: 1, buildings: 0, trees: 0, bridge: 0, lampColor: '#ffd28a', skyline: 'mountain',
  },
];

function zoneIndexForKm(km) {
  if (km >= 820) return 4;
  if (km >= 600) return 3;
  if (km >= 380) return 2;
  if (km >= 180) return 1;
  return 0;
}

// ---------- 15 辆车的外形参数（长、宽、高、车身风格、漆色） ----------
const CAR_SHAPES = {
  bicycle:     { style: 'two',    L: 1.8, W: 0.6,  H: 1.1,  color: '#2f6fd6', rider: true },
  // 跨次元像素车：方块体素模型，来自 voxelCars.js（尺寸以那边为准）
  px_neon:     { style: 'voxel',  L: 4.4, W: 1.9,  H: 1.2,  color: '#111' },
  px_mecha:    { style: 'voxel',  L: 5.6, W: 2.6,  H: 2.8,  color: '#111' },
  px_bus:      { style: 'voxel',  L: 8.5, W: 2.5,  H: 3.0,  color: '#111' },
  px_hover:    { style: 'voxel',  L: 4.8, W: 2.2,  H: 1.6,  color: '#111' },
  ebike:       { style: 'two',    L: 1.9, W: 0.7,  H: 1.15, color: '#d9dee6', rider: true, box: true },
  tricycle:    { style: 'trike',  L: 2.9, W: 1.25, H: 1.7,  color: '#2b4a8f' },
  wuling:      { style: 'mpv',    L: 4.4, W: 1.7,  H: 1.85, color: '#cfd6de' },
  tank300:     { style: 'suv',    L: 4.7, W: 1.95, H: 1.9,  color: '#55603f' },
  rv:          { style: 'van',    L: 6.4, W: 2.2,  H: 2.9,  color: '#eef1f4', stripe: '#c2783a' },
  ambulance:   { style: 'van',    L: 5.9, W: 2.1,  H: 2.7,  color: '#f4f6f8', stripe: '#d63b3b' },
  truck:       { style: 'pickup', L: 5.6, W: 2.1,  H: 2.0,  color: '#7a1f1f' },
  cybertruck:  { style: 'wedge',  L: 5.7, W: 2.2,  H: 1.8,  color: '#a7aab0', metal: 0.85 },
  bus:         { style: 'bus',    L: 11,  W: 2.5,  H: 3.3,  color: '#1d6f6a' },
  porsche:     { style: 'sport',  L: 4.6, W: 1.95, H: 1.3,  color: '#c9ccd2', metal: 0.6 },
  supercar:    { style: 'sport',  L: 4.6, W: 2.05, H: 1.15, color: '#e0b11a', metal: 0.4 },
  armored_van: { style: 'van',    L: 6.0, W: 2.3,  H: 2.6,  color: '#3c434c', armored: true },
  crawler:     { style: 'tracked',L: 7.0, W: 2.6,  H: 3.2,  color: '#4d5527' },
  mining_rig:  { style: 'mining', L: 9.0, W: 3.6,  H: 4.2,  color: '#e2a019' },
};

// 已有精模的车型：Tripo 建模 → Blender 处理（scripts/blender/prep_vehicle.py）→ assets/models/<车型>/
// tailRedMin：贴图里多「红」才算尾灯；rearFrac：只在车尾这一段找尾灯；tailY / tailX：尾灯光晕的高度与左右间距（占车高、车宽的比例）
const VEHICLE_MODELS = {
  wuling: { tailRedMin: 0.16, rearFrac: 0.8, tailY: 0.58, tailX: 0.43 },
  bicycle: { tailRedMin: 0.2, rearFrac: 0.6, tailY: 0.42, tailX: 0 },
  ebike: { tailRedMin: 0.18, rearFrac: 0.6, tailY: 0.45, tailX: 0 },
  tricycle: { tailRedMin: 0.18, rearFrac: 0.85, tailY: 0.3, tailX: 0.4 },
  // 进化形态：编号 = 进化分支编号（T3 用 <车型>_t3），有模型就换，没有就继续用原厂模型
  trike_gunboat: { tailRedMin: 0.18, rearFrac: 0.85, tailY: 0.3, tailX: 0.4, roofFrac: 0.83 },
  trike_haven: { tailRedMin: 0.18, rearFrac: 0.85, tailY: 0.3, tailX: 0.4, roofFrac: 0.86 },
  tricycle_t3: { tailRedMin: 0.18, rearFrac: 0.85, tailY: 0.3, tailX: 0.4, roofFrac: 0.8 },
};
// 当前这辆车该用哪套模型：T3 > 进化分支 > 原厂
export function vehicleModelId(run) {
  const carId = run?.carId;
  if (!carId) return null;
  if (run.t3Unlocked && VEHICLE_MODELS[`${carId}_t3`]) return `${carId}_t3`;
  if (run.evolved && run.evolvedBranch && VEHICLE_MODELS[run.evolvedBranch]) return run.evolvedBranch;
  return VEHICLE_MODELS[carId] ? carId : null;
}
let gltfLoaderPromise = null;
const modelCache = {};
function fetchVehicleModel(carId) {
  if (!VEHICLE_MODELS[carId]) return null;
  if (!modelCache[carId]) {
    const base = new URL(`../../assets/models/${carId}/`, import.meta.url).href;
    if (!gltfLoaderPromise) {
      gltfLoaderPromise = import('../../vendor/three/addons/loaders/GLTFLoader.js').then((m) => new m.GLTFLoader());
    }
    modelCache[carId] = Promise.all([
      gltfLoaderPromise.then((loader) => new Promise((res, rej) => loader.load(base + 'model.glb', res, undefined, rej))),
      fetch(base + 'anchors.json').then((r) => r.json()),
    ]).then(([gltf, anchors]) => ({ gltf, anchors }));
    modelCache[carId].catch((err) => console.warn('精模加载失败，继续用简模：', carId, err));
  }
  return modelCache[carId];
}

const PICKUP_POOL = [
  { kind: 'fuel', label: '柴油桶', popText: '+3L 柴油', color: '#f59e0b', qty: 3 },
  { kind: 'scrap', label: '废铁箱', popText: '+5 废铁', color: '#fb923c', qty: 5 },
  { kind: 'food', label: '军粮箱', popText: '+1天口粮', color: '#4ade80', qty: 1 },
];

// 路上的障碍：w 横向宽、len 纵向长（米）；slow 撞上后车速剩多少；slide 冰面打滑
// 扣多少车甲由引擎 applyRoadHazard 统一算，这里只管画面和手感
export const HAZARD_DEFS = {
  wreck:   { label: '弃车', w: 1.9, len: 4.2, slow: 0.45, color: '#ff5a4a' },
  barrier: { label: '路障', w: 2.3, len: 0.9, slow: 0.4, color: '#ffb020' },
  drift:   { label: '雪堆', w: 2.5, len: 2.4, slow: 0.55, color: '#cfe6ff' },
  ice:     { label: '冰面', w: 2.7, len: 6.0, slow: 1, slide: true, color: '#7dd3fc' },
};
// 各战区出现哪些障碍（死城多弃车，冰桥多冰面和路障，后面几个战区什么都有）
const ZONE_HAZARDS = [
  ['wreck', 'wreck', 'barrier', 'drift'],
  ['ice', 'barrier', 'wreck', 'ice'],
  ['wreck', 'drift', 'ice', 'barrier'],
  ['drift', 'ice', 'wreck', 'drift'],
  ['wreck', 'barrier', 'ice', 'drift'],
];
const LANES = [-2.3, 0, 2.3];

// 道路走向：曲率（1/米）与坡度，随行驶距离缓慢变化
function curvatureAt(s) {
  return 0.0011 * Math.sin(s / 260) + 0.00055 * Math.sin(s / 97 + 2.1) + 0.00025 * Math.sin(s / 41 + 0.7);
}
function curvatureSlopeAt(s) {
  return 0.0011 / 260 * Math.cos(s / 260) + 0.00055 / 97 * Math.cos(s / 97 + 2.1) + 0.00025 / 41 * Math.cos(s / 41 + 0.7);
}
function hillAt(s) {
  return 0.00022 * Math.sin(s / 190 + 1.0) + 0.0001 * Math.sin(s / 73);
}

function rand(a, b) { return a + Math.random() * (b - a); }
function smooth(cur, target, rate, dt) { return cur + (target - cur) * (1 - Math.exp(-rate * dt)); }

// ---------- 让所有路边物体跟着弯道一起弯（顶点着色器里统一处理） ----------
const BEND_PROJECT = `
vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
  mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
  mvPosition = instanceMatrix * mvPosition;
#endif
vec4 bentWorld = modelMatrix * mvPosition;
float bendDz = max( -bentWorld.z, -${BEND_CLAMP.toFixed(1)} );
bentWorld.x += uBendX * bendDz * bendDz + uBendX3 * bendDz * bendDz * bendDz;
bentWorld.y += uBendY * bendDz * bendDz;
mvPosition = viewMatrix * bentWorld;
gl_Position = projectionMatrix * mvPosition;
`;
const BEND_WORLDPOS = `
#include <worldpos_vertex>
#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
{
  float wdz = max( -worldPosition.z, -${BEND_CLAMP.toFixed(1)} );
  worldPosition.x += uBendX * wdz * wdz + uBendX3 * wdz * wdz * wdz;
  worldPosition.y += uBendY * wdz * wdz;
}
#endif
`;

export async function createRoadScene3D(container, hooks = {}) {
  if (!THREE) {
    THREE = await import('../../vendor/three/three.module.min.js');
  }

  const canvas = document.createElement('canvas');
  canvas.className = 'road3d-canvas';
  const overlay = container.querySelector('#vehicleCanvas');
  container.insertBefore(canvas, overlay || null);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch (err) {
    canvas.remove();
    return null;
  }
  const isSmallScreen = Math.min(window.innerWidth, window.innerHeight) < 600;
  // 手机屏小、像素密：清晰度封顶 1.75 倍，省下约四分之一的像素填充，肉眼几乎看不出
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSmallScreen ? 1.75 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(58, 16 / 9, 0.1, 1400);
  // 暗角：贴在镜头前的一层渐变，四周压暗、中间不动，把视线收到画面中央（不影响上面的按钮）
  {
    const cv = document.createElement('canvas'); cv.width = cv.height = 256;
    const g = cv.getContext('2d');
    const gr = g.createRadialGradient(128, 138, 40, 128, 138, 182);
    gr.addColorStop(0, 'rgba(3,6,12,0)'); gr.addColorStop(0.55, 'rgba(3,6,12,0.12)'); gr.addColorStop(1, 'rgba(3,6,12,0.62)');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    const vig = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false }));
    vig.renderOrder = 9999; vig.frustumCulled = false; vig.name = 'vignette';
    vig.onBeforeRender = (r, sc, cam) => {
      // 每帧按当前视角和画幅铺满
      const d = 0.2; const hh = Math.tan((cam.fov * Math.PI) / 360) * d;
      vig.position.set(0, 0, -d); vig.scale.set(hh * cam.aspect * 1.02, hh * 1.02, 1);
    };
    camera.add(vig);
    scene.add(camera);   // 镜头挂进场景，它的子物体（暗角）才会被画出来
  }
  camera.position.set(1.5, 3, 7);
  // 路边遭遇舞台（怪物、人物、宝箱、路边摊）：停车后接管镜头
  const { createEncounterStage } = await import('./encounterStage.js?v=131');
  const voxelMod = await import('./voxelCars.js?v=131').catch((e) => { console.warn('像素车模型加载失败：', e); return null; });
  const stage = createEncounterStage(THREE, scene, camera);

  const bendUniforms = { uBendX: { value: 0 }, uBendX3: { value: 0 }, uBendY: { value: 0 } };
  const bend = { x: 0, x3: 0, y: 0 };

  function bendify(mat) {
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uBendX = bendUniforms.uBendX;
      shader.uniforms.uBendX3 = bendUniforms.uBendX3;
      shader.uniforms.uBendY = bendUniforms.uBendY;
      shader.vertexShader = 'uniform float uBendX;\nuniform float uBendX3;\nuniform float uBendY;\n' + shader.vertexShader
        .replace('#include <project_vertex>', BEND_PROJECT)
        .replace('#include <worldpos_vertex>', BEND_WORLDPOS);
    };
    mat.customProgramCacheKey = () => 'roadBend';
    return mat;
  }
  const bentDepthMat = bendify(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }));

  function bentPoint(x, y, z, out) {
    const dz = Math.max(-z, -BEND_CLAMP);
    out.set(x + bend.x * dz * dz + bend.x3 * dz * dz * dz, y + bend.y * dz * dz, z);
    return out;
  }

  // ---------- 贴图（全部在本地用画布生成，不依赖外部图片） ----------
  function canvasTexture(w, h, draw, opts = {}) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = opts.linear ? THREE.NoColorSpace : THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    if (opts.repeat) { tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping; }
    return tex;
  }

  function speckle(g, w, h, n, color, minR, maxR, alpha) {
    g.fillStyle = color;
    for (let i = 0; i < n; i++) {
      g.globalAlpha = alpha * Math.random();
      const r = rand(minR, maxR);
      g.fillRect(Math.random() * w, Math.random() * h, r, r * rand(1, 3));
    }
    g.globalAlpha = 1;
  }

  // 路面：沥青 + 压实积雪 + 湿滑车辙 + 半埋的车道线
  const ROAD_TEX_W = 512;
  const ROAD_TEX_H = 1024;
  const laneXs = [0.5]; // 中心双黄线位置（贴图横向 0~1）
  const trackXs = [0.2, 0.32, 0.68, 0.8];
  const roadMap = canvasTexture(ROAD_TEX_W, ROAD_TEX_H, (g, w, h) => {
    g.fillStyle = '#3a3f46';
    g.fillRect(0, 0, w, h);
    speckle(g, w, h, 9000, '#1f2328', 1, 3, 0.7);
    speckle(g, w, h, 5000, '#6b727c', 1, 2, 0.5);
    // 压实积雪：大片斑驳的灰白
    for (let i = 0; i < 260; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const edgeBias = Math.min(x, w - x) / (w / 2);
      g.globalAlpha = 0.10 + (1 - edgeBias) * 0.25;
      g.fillStyle = '#dfe7ef';
      g.beginPath();
      g.ellipse(x, y, rand(12, 60), rand(30, 140), 0, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
    // 两侧路肩积雪
    const edge = g.createLinearGradient(0, 0, w * 0.12, 0);
    edge.addColorStop(0, 'rgba(236,242,248,0.98)');
    edge.addColorStop(1, 'rgba(236,242,248,0)');
    g.fillStyle = edge; g.fillRect(0, 0, w * 0.12, h);
    const edgeR = g.createLinearGradient(w, 0, w * 0.88, 0);
    edgeR.addColorStop(0, 'rgba(236,242,248,0.98)');
    edgeR.addColorStop(1, 'rgba(236,242,248,0)');
    g.fillStyle = edgeR; g.fillRect(w * 0.88, 0, w * 0.12, h);
    // 车辙：深色、湿亮
    for (const tx of trackXs) {
      const grad = g.createLinearGradient(tx * w - 18, 0, tx * w + 18, 0);
      grad.addColorStop(0, 'rgba(20,24,30,0)');
      grad.addColorStop(0.5, 'rgba(20,24,30,0.72)');
      grad.addColorStop(1, 'rgba(20,24,30,0)');
      g.fillStyle = grad;
      g.fillRect(tx * w - 18, 0, 36, h);
    }
    // 中心双黄虚线（部分被雪盖住）
    for (const lx of laneXs) {
      for (let y = 0; y < h; y += 128) {
        g.fillStyle = 'rgba(232,186,72,0.85)';
        g.fillRect(lx * w - 9, y + 10, 6, 70);
        g.fillRect(lx * w + 3, y + 10, 6, 70);
      }
    }
    // 两侧白色边线
    g.fillStyle = 'rgba(240,240,236,0.75)';
    g.fillRect(w * 0.085, 0, 6, h);
    g.fillRect(w * 0.915 - 6, 0, 6, h);
    speckle(g, w, h, 2200, '#eef3f8', 2, 5, 0.55);
  }, { repeat: true });

  const roadRough = canvasTexture(ROAD_TEX_W, ROAD_TEX_H, (g, w, h) => {
    g.fillStyle = 'rgb(200,200,200)';
    g.fillRect(0, 0, w, h);
    for (const tx of trackXs) {
      const grad = g.createLinearGradient(tx * w - 20, 0, tx * w + 20, 0);
      grad.addColorStop(0, 'rgb(200,200,200)');
      grad.addColorStop(0.5, 'rgb(48,48,48)');
      grad.addColorStop(1, 'rgb(200,200,200)');
      g.fillStyle = grad;
      g.fillRect(tx * w - 20, 0, 40, h);
    }
    // 零散的薄冰：更亮的反光
    for (let i = 0; i < 70; i++) {
      g.fillStyle = `rgb(${rand(30, 80) | 0},${rand(30, 80) | 0},${rand(30, 80) | 0})`;
      g.beginPath();
      g.ellipse(Math.random() * w, Math.random() * h, rand(8, 40), rand(20, 90), 0, 0, Math.PI * 2);
      g.fill();
    }
  }, { repeat: true, linear: true });
  roadMap.repeat.set(1, ROAD_LEN / TILE_LEN);
  roadRough.repeat.set(1, ROAD_LEN / TILE_LEN);

  const snowMap = canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = '#e8eef4';
    g.fillRect(0, 0, w, h);
    speckle(g, w, h, 6000, '#b9c6d3', 1, 4, 0.5);
    speckle(g, w, h, 3000, '#ffffff', 1, 3, 0.8);
    for (let i = 0; i < 90; i++) {
      g.globalAlpha = 0.12;
      g.fillStyle = '#9fb0c2';
      g.beginPath();
      g.ellipse(Math.random() * w, Math.random() * h, rand(20, 90), rand(6, 22), rand(0, 3), 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
  }, { repeat: true });
  snowMap.repeat.set(40, ROAD_LEN / 12);

  const roundDot = canvasTexture(64, 64, (g) => {
    const rg = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    rg.addColorStop(0, 'rgba(255,255,255,1)');
    rg.addColorStop(0.35, 'rgba(255,255,255,0.75)');
    rg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = rg; g.fillRect(0, 0, 64, 64);
  });

  const glowTex = canvasTexture(128, 128, (g) => {
    const rg = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    rg.addColorStop(0, 'rgba(255,255,255,1)');
    rg.addColorStop(0.18, 'rgba(255,255,255,0.65)');
    rg.addColorStop(0.5, 'rgba(255,255,255,0.12)');
    rg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = rg; g.fillRect(0, 0, 128, 128);
  });

  // 障碍警示标：发光三角 + 感叹号（只是符号，不是文字），按障碍种类染色
  const warnTex = canvasTexture(128, 128, (g) => {
    const rg = g.createRadialGradient(64, 70, 0, 64, 70, 64);
    rg.addColorStop(0, 'rgba(255,255,255,0.55)');
    rg.addColorStop(0.6, 'rgba(255,255,255,0.12)');
    rg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = rg; g.fillRect(0, 0, 128, 128);
    g.beginPath(); g.moveTo(64, 18); g.lineTo(112, 104); g.lineTo(16, 104); g.closePath();
    g.lineJoin = 'round'; g.lineWidth = 10; g.strokeStyle = 'rgba(255,255,255,1)'; g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.22)'; g.fill();
    g.fillStyle = 'rgba(255,255,255,1)';
    g.fillRect(58, 46, 12, 32);
    g.beginPath(); g.arc(64, 90, 6.5, 0, Math.PI * 2); g.fill();
  });

  function skylineTexture(kind) {
    return canvasTexture(2048, 256, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      g.fillStyle = '#ffffff';
      if (kind === 'city') {
        let x = 0;
        while (x < w) {
          const bw = rand(18, 70);
          const bh = rand(30, 190) * (Math.random() < 0.15 ? 1.25 : 1);
          g.fillRect(x, h - bh, bw, bh);
          if (Math.random() < 0.3) g.fillRect(x + bw * 0.4, h - bh - rand(8, 30), 3, 30);
          x += bw + rand(0, 6);
        }
      } else {
        g.beginPath();
        g.moveTo(0, h);
        let y = h * 0.6;
        for (let x = 0; x <= w; x += 8) {
          y += rand(-9, 9);
          y = Math.max(h * 0.22, Math.min(h * 0.88, y));
          g.lineTo(x, y);
        }
        g.lineTo(w, h);
        g.closePath();
        g.fill();
      }
    }, { repeat: true });
  }
  const skylineTex = { city: skylineTexture('city'), mountain: skylineTexture('mountain') };

  const windowTex = canvasTexture(128, 256, (g, w, h) => {
    g.fillStyle = '#000000';
    g.fillRect(0, 0, w, h);
    for (let y = 10; y < h; y += 16) {
      for (let x = 8; x < w; x += 14) {
        if (Math.random() < 0.06) {
          g.fillStyle = Math.random() < 0.5 ? '#ffb35c' : '#ffd79a';
          g.fillRect(x, y, 7, 9);
        }
      }
    }
  });

  // ---------- 天空（渐变 + 极光 + 血月） ----------
  const skyUniforms = {
    uTop: { value: new THREE.Color() },
    uHorizon: { value: new THREE.Color() },
    uAurora: { value: 0 },
    uRedMoon: { value: 0 },
    uTime: { value: 0 },
    uHeading: { value: 0 },
  };
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(1000, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: skyUniforms,
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `
        uniform vec3 uTop; uniform vec3 uHorizon; uniform float uAurora; uniform float uRedMoon;
        uniform float uTime; uniform float uHeading;
        varying vec3 vDir;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise(vec2 p) {
          vec2 i = floor(p); vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
        }
        void main() {
          float h = clamp(vDir.y, -0.2, 1.0);
          vec3 col = mix(uHorizon, uTop, smoothstep(0.0, 0.55, h));
          float az = atan(vDir.x, -vDir.z) + uHeading;
          // 极光：随时间缓慢流动的绿色光带
          if (uAurora > 0.0) {
            float band = noise(vec2(az * 2.2 + uTime * 0.05, h * 3.0)) * noise(vec2(az * 5.0 - uTime * 0.08, 1.7));
            float mask = smoothstep(0.08, 0.3, h) * (1.0 - smoothstep(0.45, 0.8, h));
            float curtain = pow(band, 1.6) * mask;
            col += vec3(0.15, 0.85, 0.55) * curtain * 0.9 * uAurora;
            col += vec3(0.45, 0.25, 0.8) * curtain * smoothstep(0.25, 0.5, h) * 0.5 * uAurora;
          }
          // 血月
          if (uRedMoon > 0.0) {
            vec3 moonDir = normalize(vec3(sin(0.6 - uHeading) * 0.8, 0.32, -cos(0.6 - uHeading) * 0.8));
            float d = distance(vDir, moonDir);
            col += vec3(1.0, 0.25, 0.2) * smoothstep(0.075, 0.06, d) * 1.4 * uRedMoon;
            col += vec3(0.6, 0.08, 0.1) * smoothstep(0.5, 0.0, d) * 0.35 * uRedMoon;
          }
          // 星点
          float star = step(0.9965, hash(floor(vDir.xz * 420.0 + vDir.y * 300.0)));
          col += star * smoothstep(0.15, 0.5, h) * 0.5;
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }),
  );
  scene.add(sky);

  // 远景剪影（城市楼群或山脊），随弯道转向而转动
  const skylineMat = new THREE.MeshBasicMaterial({ map: skylineTex.city, transparent: true, color: '#0d1522', fog: false, side: THREE.BackSide, depthWrite: false });
  skylineTex.city.repeat.set(3, 1);
  skylineTex.mountain.repeat.set(3, 1);
  const skyline = new THREE.Mesh(new THREE.CylinderGeometry(800, 800, 220, 64, 1, true), skylineMat);
  skyline.position.y = 60;
  scene.add(skyline);
  const skylineFar = new THREE.Mesh(new THREE.CylinderGeometry(900, 900, 300, 64, 1, true),
    new THREE.MeshBasicMaterial({ map: skylineTex.mountain, transparent: true, color: '#121c2c', fog: false, side: THREE.BackSide, depthWrite: false, opacity: 0.8 }));
  skylineFar.position.y = 90;
  scene.add(skylineFar);

  // ---------- 灯光 ----------
  const hemi = new THREE.HemisphereLight('#5d7696', '#1a1f26', 0.55);
  scene.add(hemi);
  const moon = new THREE.DirectionalLight('#9fb6d6', 0.5);
  moon.position.set(-14, 26, 10);
  moon.castShadow = true;
  moon.shadow.mapSize.set(1024, 1024);
  moon.shadow.camera.left = -14; moon.shadow.camera.right = 14;
  moon.shadow.camera.top = 14; moon.shadow.camera.bottom = -14;
  moon.shadow.camera.near = 1; moon.shadow.camera.far = 70;
  moon.shadow.bias = -0.0006;
  moon.shadow.normalBias = 0.02;
  scene.add(moon);
  scene.add(moon.target);

  const headlight = new THREE.SpotLight('#fff1d6', 260, 120, 0.5, 0.55, 1.3);
  headlight.castShadow = true;
  headlight.shadow.mapSize.set(isSmallScreen ? 512 : 1024, isSmallScreen ? 512 : 1024);
  headlight.shadow.camera.near = 0.5;
  headlight.shadow.camera.far = 90;
  headlight.shadow.bias = -0.0004;
  scene.add(headlight);
  scene.add(headlight.target);

  const tailGlowLight = new THREE.PointLight('#ff2a1a', 1.2, 6, 2);
  // 跟拍补光：挂在镜头旁边，照亮主角车的车尾和骑手后背（赛车游戏夜景的常用做法）
  const chaseFill = new THREE.PointLight('#c9d8ff', 6, 14, 1.6);
  scene.add(chaseFill);
  scene.add(tailGlowLight);

  const lampLights = [];
  for (let i = 0; i < 3; i++) {
    const pl = new THREE.PointLight('#ffb066', 0, 34, 1.6);
    scene.add(pl);
    lampLights.push(pl);
  }

  scene.fog = new THREE.FogExp2('#16202e', 0.02);

  // 环境反射：夜空渐变 + 几条远处灯带，让车漆、玻璃、湿路面有真实高光
  {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new THREE.Scene();
    envScene.add(new THREE.Mesh(
      new THREE.SphereGeometry(50, 32, 16),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'varying vec3 vP; void main(){ float h = vP.y; vec3 c = mix(vec3(0.10,0.12,0.15), vec3(0.03,0.05,0.10), smoothstep(-0.1, 0.6, h)); c = mix(vec3(0.06,0.06,0.07), c, smoothstep(-0.3, 0.0, h)); gl_FragColor = vec4(c, 1.0); }',
      }),
    ));
    const stripMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd7a8').multiplyScalar(6) });
    const coolMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#bcd4ff').multiplyScalar(3) });
    for (let i = 0; i < 6; i++) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(14, 0.6, 0.6), i % 2 ? coolMat : stripMat);
      const a = (i / 6) * Math.PI * 2;
      strip.position.set(Math.cos(a) * 30, 14 + (i % 3) * 4, Math.sin(a) * 30);
      strip.lookAt(0, strip.position.y, 0);
      envScene.add(strip);
    }
    const top = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshBasicMaterial({ color: new THREE.Color('#8fa6c8').multiplyScalar(0.6), side: THREE.DoubleSide }));
    top.position.y = 40; top.rotation.x = Math.PI / 2;
    envScene.add(top);
    scene.environment = pmrem.fromScene(envScene, 0.04).texture;
    scene.environmentIntensity = 0.75;
    pmrem.dispose();
  }

  // ---------- 路面与地面 ----------
  const roadGeo = new THREE.PlaneGeometry(ROAD_HALF * 2, ROAD_LEN, 1, 230);
  roadGeo.rotateX(-Math.PI / 2);
  roadGeo.translate(0, 0, -(ROAD_LEN / 2 - ROAD_BACK));
  const roadMat = bendify(new THREE.MeshStandardMaterial({
    map: roadMap, roughnessMap: roadRough, roughness: 1.0, metalness: 0.0, color: '#ffffff',
  }));
  const road = new THREE.Mesh(roadGeo, roadMat);
  road.receiveShadow = true;
  scene.add(road);

  const groundGeo = new THREE.PlaneGeometry(520, ROAD_LEN, 1, 120);
  groundGeo.rotateX(-Math.PI / 2);
  groundGeo.translate(0, 0, -(ROAD_LEN / 2 - ROAD_BACK));
  const groundMat = bendify(new THREE.MeshStandardMaterial({ map: snowMap, roughness: 0.92, metalness: 0, color: '#c9d6e2' }));
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.position.y = -0.05;
  ground.receiveShadow = true;
  scene.add(ground);

  // 冰桥区的桥面侧板（桥面下方是冰河）
  const deckGeo = new THREE.BoxGeometry(ROAD_HALF * 2 + 3, 1.4, ROAD_LEN, 1, 1, 120);
  deckGeo.translate(0, -0.72, -(ROAD_LEN / 2 - ROAD_BACK));
  const deckMat = bendify(new THREE.MeshStandardMaterial({ color: '#4a5563', roughness: 0.85 }));
  const deck = new THREE.Mesh(deckGeo, deckMat);
  deck.visible = false;
  scene.add(deck);

  // ---------- 路边物体：循环复用的实例 ----------
  const strips = [];
  function makeStrip({ geo, mat, count, spacing, place, castShadow = true, receiveShadow = true, wear = null }) {
    const mesh = new THREE.InstancedMesh(geo, wear ? weatherMaterial(bendify(mat), wear) : bendify(mat), count);   // wear：做旧（脏污、水渍、锈斑）
    mesh.frustumCulled = false;
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    if (castShadow) mesh.customDepthMaterial = bentDepthMat;
    scene.add(mesh);
    const items = [];
    for (let i = 0; i < count; i++) {
      const it = { s: i * spacing + rand(0, spacing * 0.3) - ROAD_BACK, x: 0, y: 0, sx: 1, sy: 1, sz: 1, rot: 0, side: 1, idx: i };
      place(it, true);
      items.push(it);
    }
    const strip = { mesh, items, spacing, count, place, enabled: true, extra: [] };
    strips.push(strip);
    return strip;
  }

  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const eul = new THREE.Euler();
  const v3 = new THREE.Vector3();
  const sc = new THREE.Vector3();

  let stripClearBox = null;   // { x0, x1, z0, z1 }：这块地方的路边杂物暂时不画
  function updateStrip(strip, carS) {
    const { mesh, items } = strip;
    if (!strip.enabled) { mesh.visible = false; for (const e of strip.extra) e.visible = false; return; }
    mesh.visible = true;
    for (const e of strip.extra) e.visible = true;
    const span = strip.count * strip.spacing;
    for (const it of items) {
      while (it.s - carS < -ROAD_BACK) {
        it.s += span;
        strip.place(it, false);
      }
      const z = -(it.s - carS);
      eul.set(0, it.rot, 0);
      q.setFromEuler(eul);
      v3.set(it.x, it.y, z);
      // 路边摊停靠时，镜头和摊位之间的路肩杂物（雪堆、废车、路灯）先收起来，免得挡住摊主
      const cb = strip.noClear ? null : stripClearBox;
      if (cb && it.x > cb.x0 && it.x < cb.x1 && z > cb.z0 && z < cb.z1) sc.set(0, 0, 0);
      else sc.set(it.sx, it.sy, it.sz);
      m4.compose(v3, q, sc);
      mesh.setMatrixAt(it.idx, m4);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }

  // 路灯（城市高架 / 冰桥 / 方舟前线）
  const poleGeo = new THREE.CylinderGeometry(0.11, 0.16, 9, 6);
  poleGeo.translate(0, 4.5, 0);
  const armGeo = new THREE.BoxGeometry(2.6, 0.14, 0.14);
  armGeo.translate(-1.3, 8.9, 0);
  const headGeo = new THREE.BoxGeometry(0.8, 0.16, 0.36);
  headGeo.translate(-2.5, 8.78, 0);
  const placePole = (it) => {
    it.side = it.idx % 2 === 0 ? 1 : -1;
    it.x = it.side * (ROAD_HALF + 0.9);
    it.rot = it.side === 1 ? 0 : Math.PI; // 左侧路灯整体转半圈，让灯臂朝向路面
    it.y = 0;
    it.broken = Math.random() < 0.28;
  };
  const poles = makeStrip({ geo: poleGeo, mat: new THREE.MeshStandardMaterial({ color: '#59616b', roughness: 0.6, metalness: 0.5 }), count: 12, spacing: 38, place: placePole, wear: { grime: 0.5, rust: 0.6, scale: 3.5 } });
  const poleArms = makeStrip({ geo: armGeo, mat: new THREE.MeshStandardMaterial({ color: '#59616b', roughness: 0.6, metalness: 0.5 }), count: 12, spacing: 38, place: placePole });
  const poleHeads = makeStrip({ geo: headGeo, mat: new THREE.MeshStandardMaterial({ color: '#2a2a2a', emissive: '#ffb066', emissiveIntensity: 2.2 }), count: 12, spacing: 38, place: placePole, castShadow: false });
  poleArms.items = poles.items; poleHeads.items = poles.items;
  const lampGlows = [];
  for (let i = 0; i < 12; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#ffb066', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.9, fog: true }));
    sp.scale.set(5, 5, 1);
    scene.add(sp);
    lampGlows.push(sp);
  }
  // 灯下雪雾光锥
  const lampConeGeo = new THREE.ConeGeometry(3.2, 8.6, 18, 1, true);
  lampConeGeo.translate(0, -4.3, 0);
  const lampConeMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uColor: { value: new THREE.Color('#ffb066') }, uOpacity: { value: 0.16 } },
    vertexShader: `varying float vH; varying vec3 vN; varying vec3 vV;
      void main(){ vH = uv.y; vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform vec3 uColor; uniform float uOpacity; varying float vH; varying vec3 vN; varying vec3 vV;
      void main(){ float edge = pow(1.0-abs(dot(vN,vV)),1.5); float a = uOpacity * vH * (1.0-edge*0.85); gl_FragColor = vec4(uColor*a, a); }`,
  });
  const lampCones = [];
  for (let i = 0; i < 12; i++) {
    const cone = new THREE.Mesh(lampConeGeo, lampConeMat);
    scene.add(cone);
    lampCones.push(cone);
  }

  // 水泥隔离墩（城市高架）
  const barrierGeo = new THREE.BoxGeometry(0.55, 0.85, 5.7);
  barrierGeo.translate(0, 0.42, 0);
  const placeBarrier = (it) => {
    it.side = it.idx % 2 === 0 ? 1 : -1;
    it.x = it.side * (ROAD_HALF + 0.35);
    it.sy = rand(0.95, 1.05);
    it.rot = rand(-0.04, 0.04);
  };
  const barriers = makeStrip({ geo: barrierGeo, mat: new THREE.MeshStandardMaterial({ color: '#8a8f96', roughness: 0.9 }), count: 76, spacing: 3.0, place: placeBarrier, wear: { grime: 0.55, rust: 0.25, scale: 2.6 } });
  // 隔离墩顶上的积雪
  const barrierSnowGeo = new THREE.BoxGeometry(0.66, 0.16, 5.6);
  barrierSnowGeo.translate(0, 0.92, 0);
  const barrierSnow = makeStrip({ geo: barrierSnowGeo, mat: new THREE.MeshStandardMaterial({ color: '#eef3f8', roughness: 0.95 }), count: 76, spacing: 3.0, place: placeBarrier, castShadow: false });
  barrierSnow.items = barriers.items;

  // 桥栏杆与斜拉索塔（冰桥）
  const railGeo = new THREE.BoxGeometry(0.12, 1.1, 5.9);
  railGeo.translate(0, 0.55, 0);
  const placeRail = (it) => {
    it.side = it.idx % 2 === 0 ? 1 : -1;
    it.x = it.side * (ROAD_HALF + 1.2);
  };
  const rails = makeStrip({ geo: railGeo, mat: new THREE.MeshStandardMaterial({ color: '#3d6b8f', roughness: 0.4, metalness: 0.7 }), count: 76, spacing: 3.0, place: placeRail, wear: { grime: 0.4, rust: 0.5, scale: 3 } });
  rails.noClear = true;   // 桥边护栏不能收：收了就是个缺口
  const pylonGeo = new THREE.BoxGeometry(1.2, 46, 1.6);
  pylonGeo.translate(0, 23 - 9, 0);
  const placePylon = (it) => {
    it.side = it.idx % 2 === 0 ? 1 : -1;
    it.x = it.side * (ROAD_HALF + 2.4);
  };
  const pylons = makeStrip({ geo: pylonGeo, mat: new THREE.MeshStandardMaterial({ color: '#6b7684', roughness: 0.7, metalness: 0.3 }), count: 6, spacing: 80, place: placePylon, wear: { grime: 0.5, rust: 0.35, scale: 0.9 } });
  const cableGeo = new THREE.CylinderGeometry(0.05, 0.05, 1, 4);
  cableGeo.translate(0, 0.5, 0);
  const cables = [];
  for (let i = 0; i < 6; i++) {
    const g = new THREE.Group();
    for (let k = 0; k < 5; k++) {
      const c = new THREE.Mesh(cableGeo, new THREE.MeshStandardMaterial({ color: '#9aa6b4', metalness: 0.8, roughness: 0.3 }));
      g.add(c);
    }
    scene.add(g);
    cables.push(g);
  }

  // 路肩雪堆
  const lumpGeo = new THREE.DodecahedronGeometry(1, 1);
  const placeLump = (it) => {
    it.side = Math.random() < 0.5 ? -1 : 1;
    it.x = it.side * rand(ROAD_HALF + 1.6, ROAD_HALF + 6);
    const s = rand(0.8, 2.0);
    it.sx = s * rand(1.0, 1.8); it.sy = s * rand(0.55, 0.9); it.sz = s * rand(1.4, 3.0);
    it.y = -0.35;
    it.rot = rand(0, Math.PI);
  };
  const lumps = makeStrip({ geo: lumpGeo, mat: new THREE.MeshStandardMaterial({ color: '#e6edf4', roughness: 0.95, flatShading: false }), count: 70, spacing: 6.5, place: placeLump });

  // 枯树（荒原 / 血雾区）
  const trunkGeo = new THREE.CylinderGeometry(0.12, 0.3, 7, 5);
  trunkGeo.translate(0, 3.5, 0);
  const branchGeo = new THREE.ConeGeometry(1.9, 6.5, 7, 1);
  branchGeo.translate(0, 5.6, 0);
  const placeTree = (it) => {
    it.side = Math.random() < 0.5 ? -1 : 1;
    it.x = it.side * rand(ROAD_HALF + 5, ROAD_HALF + 40);
    const s = rand(0.7, 1.6);
    it.sx = s; it.sy = s * rand(0.8, 1.3); it.sz = s;
    it.rot = rand(0, Math.PI * 2);
  };
  const trees = makeStrip({ geo: trunkGeo, mat: new THREE.MeshStandardMaterial({ color: '#2b2622', roughness: 1 }), count: 40, spacing: 11, place: placeTree });
  const treeTops = makeStrip({ geo: branchGeo, mat: new THREE.MeshStandardMaterial({ color: '#1e2723', roughness: 1, flatShading: true }), count: 40, spacing: 11, place: placeTree, castShadow: false });
  treeTops.items = trees.items;

  // 城市废墟楼群
  const buildingGeo = new THREE.BoxGeometry(1, 1, 1);
  buildingGeo.translate(0, 0.5, 0);
  const placeBuilding = (it) => {
    it.side = Math.random() < 0.5 ? -1 : 1;
    it.x = it.side * rand(ROAD_HALF + 22, ROAD_HALF + 90);
    it.sx = rand(10, 26); it.sy = rand(14, 70); it.sz = rand(10, 26);
    it.y = -12;
    it.rot = rand(-0.3, 0.3);
  };
  const buildings = makeStrip({
    geo: buildingGeo,
    mat: new THREE.MeshStandardMaterial({ color: '#1d242d', roughness: 0.95, emissive: '#ffffff', emissiveMap: windowTex, emissiveIntensity: 0.9 }),
    count: 26, spacing: 24, place: placeBuilding, castShadow: false, wear: { grime: 0.45, rust: 0.1, scale: 0.35 },
  });

  // 抛锚的废车（路肩）
  const wreckBodyGeo = new THREE.BoxGeometry(1.8, 0.75, 4.2);
  wreckBodyGeo.translate(0, 0.55, 0);
  const wreckTopGeo = new THREE.BoxGeometry(1.6, 0.62, 2.2);
  wreckTopGeo.translate(0, 1.22, -0.2);
  const wreckSnowGeo = new THREE.BoxGeometry(1.7, 0.22, 2.3);
  wreckSnowGeo.translate(0, 1.62, -0.2);
  const placeWreck = (it) => {
    it.side = Math.random() < 0.5 ? -1 : 1;
    it.x = it.side * rand(ROAD_HALF + 0.6, ROAD_HALF + 2.6);
    it.rot = rand(-0.6, 0.6) + (Math.random() < 0.3 ? Math.PI : 0);
  };
  const wrecks = makeStrip({ geo: wreckBodyGeo, mat: new THREE.MeshStandardMaterial({ color: '#4a3f3a', roughness: 0.7, metalness: 0.4 }), count: 7, spacing: 64, place: placeWreck, wear: { grime: 0.6, rust: 0.8, scale: 2.2 } });
  const wreckTops = makeStrip({ geo: wreckTopGeo, mat: new THREE.MeshStandardMaterial({ color: '#1a1e24', roughness: 0.2, metalness: 0.6 }), count: 7, spacing: 64, place: placeWreck });
  const wreckSnow = makeStrip({ geo: wreckSnowGeo, mat: new THREE.MeshStandardMaterial({ color: '#eef3f8', roughness: 0.95 }), count: 7, spacing: 64, place: placeWreck, castShadow: false });
  wreckTops.items = wrecks.items; wreckSnow.items = wrecks.items;

  // 里程牌：「赤道方舟 xxx km」
  const signs = [];
  function makeSign() {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 256;
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const board = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.1), bendify(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.18 })));
    const postGeo = new THREE.CylinderGeometry(0.09, 0.09, 4.6, 6);
    postGeo.translate(0, 2.3, 0);
    const postMat = bendify(new THREE.MeshStandardMaterial({ color: '#6a7178', metalness: 0.6, roughness: 0.5 }));
    const postL = new THREE.Mesh(postGeo, postMat);
    const postR = new THREE.Mesh(postGeo, postMat);
    for (const m of [board, postL, postR]) { m.castShadow = true; m.customDepthMaterial = bentDepthMat; scene.add(m); }
    return { c, tex, board, postL, postR, s: 0, text: '' };
  }
  function drawSign(sign, remainKm) {
    const g = sign.c.getContext('2d');
    g.fillStyle = '#0f5a33'; g.fillRect(0, 0, 512, 256);
    g.strokeStyle = '#e8f0ea'; g.lineWidth = 8; g.strokeRect(10, 10, 492, 236);
    g.fillStyle = '#f2f6f3';
    g.font = 'bold 64px "PingFang SC", "Microsoft YaHei", sans-serif';
    g.textAlign = 'center';
    g.fillText('赤道方舟', 256, 112);
    g.font = 'bold 72px "DIN Alternate", "Helvetica Neue", sans-serif';
    g.fillText(`${Math.max(0, Math.round(remainKm))} km`, 256, 206);
    // 积雪与锈迹
    g.fillStyle = 'rgba(240,245,250,0.9)';
    for (let i = 0; i < 26; i++) g.fillRect(rand(10, 500), rand(8, 22), rand(10, 50), rand(4, 12));
    sign.tex.needsUpdate = true;
  }
  for (let i = 0; i < 2; i++) {
    const s = makeSign();
    s.s = 140 + i * 230;
    signs.push(s);
  }

  // 方舟灯塔（终点前线）
  const beacon = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 420),
    new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      uniforms: { uOpacity: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform float uOpacity; varying vec2 vUv; void main(){ float x = 1.0 - abs(vUv.x - 0.5) * 2.0; float a = pow(x, 3.0) * (1.0 - vUv.y) * uOpacity; gl_FragColor = vec4(vec3(1.0,0.85,0.55) * a, a); }',
    }),
  );
  scene.add(beacon);

  // ---------- 路上的物资（开过去即拾取） ----------
  const pickupMeshes = {
    fuel: () => {
      const g = new THREE.Group();
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.1, 14), bendify(new THREE.MeshStandardMaterial({ color: '#d6761e', roughness: 0.45, metalness: 0.6 })));
      barrel.position.y = 0.55;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.03, 6, 16), bendify(new THREE.MeshStandardMaterial({ color: '#2a2a2a', metalness: 0.7 })));
      ring.rotation.x = Math.PI / 2; ring.position.y = 0.8;
      g.add(barrel, ring);
      return g;
    },
    scrap: () => {
      const g = new THREE.Group();
      const crate = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.8, 1.1), bendify(new THREE.MeshStandardMaterial({ color: '#6d5a44', roughness: 0.8, metalness: 0.3 })));
      crate.position.y = 0.4;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.12, 0.12), bendify(new THREE.MeshStandardMaterial({ color: '#8b8f94', metalness: 0.8, roughness: 0.35 })));
      bar.position.set(0, 0.86, 0); bar.rotation.y = 0.5;
      g.add(crate, bar);
      return g;
    },
    food: () => {
      const g = new THREE.Group();
      const crate = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.7, 0.8), bendify(new THREE.MeshStandardMaterial({ color: '#3f5f34', roughness: 0.75 })));
      crate.position.y = 0.35;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.12, 0.82), bendify(new THREE.MeshStandardMaterial({ color: '#d9e4c8', roughness: 0.6 })));
      stripe.position.y = 0.4;
      g.add(crate, stripe);
      return g;
    },
  };
  function labelSprite(text, color) {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 96;
    const g = c.getContext('2d');
    g.fillStyle = 'rgba(8,12,20,0.78)';
    g.beginPath(); g.roundRect(8, 14, 240, 62, 14); g.fill();
    g.strokeStyle = color; g.lineWidth = 4; g.stroke();
    g.fillStyle = '#ffffff';
    g.font = 'bold 36px "PingFang SC", "Microsoft YaHei", sans-serif';
    g.textAlign = 'center';
    g.fillText(text, 128, 58);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true, fog: false }));
    sp.scale.set(2.4, 0.9, 1);
    sp.renderOrder = 10;
    return sp;
  }
  const pickups = [];
  function spawnPickup(carS) {
    const def = PICKUP_POOL[Math.floor(Math.random() * PICKUP_POOL.length)];
    const mesh = pickupMeshes[def.kind]();
    mesh.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.customDepthMaterial = bentDepthMat; } });
    scene.add(mesh);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: def.color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.75 }));
    glow.scale.set(3.2, 3.2, 1);
    scene.add(glow);
    const label = labelSprite(def.label, def.color);
    scene.add(label);
    // 刷在车当前不在的车道上：不打方向就捡不到
    const lanes = [-2.3, 0, 2.3].filter((lx) => Math.abs(lx - carX) > 1.6);
    const laneX = lanes[Math.floor(Math.random() * lanes.length)] + rand(-0.3, 0.3);
    pickups.push({ def, mesh, glow, label, s: carS + 150, x: laneX, spin: rand(0, 6) });
  }
  function removePickup(p) {
    scene.remove(p.mesh, p.glow, p.label);
    p.mesh.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
    p.glow.material.dispose();
    p.label.material.map.dispose();
    p.label.material.dispose();
  }
  function clearPickups() {
    for (const p of pickups) removePickup(p);
    pickups.length = 0;
  }

  // ---------- 路上的障碍（要自己打方向躲开） ----------
  const hazardMat = (color, extra = {}) => bendify(new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0.25, ...extra }));
  const hazardMeshes = {
    wreck: () => {
      const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.75, 4.0), hazardMat('#3b3f46', { metalness: 0.55, roughness: 0.55 }));
      body.position.y = 0.55; body.rotation.y = rand(-0.25, 0.25); body.rotation.z = rand(-0.08, 0.08);
      const cab = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.6, 2.0), hazardMat('#2c3036', { metalness: 0.5 }));
      cab.position.set(0, 1.15, -0.2); cab.rotation.copy(body.rotation);
      const snowCap = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.12, 2.0), hazardMat('#e8f0f8', { roughness: 0.95, metalness: 0 }));
      snowCap.position.set(0, 1.5, -0.2); snowCap.rotation.copy(body.rotation);
      g.add(body, cab, snowCap);
      return g;
    },
    barrier: () => {
      const g = new THREE.Group();
      for (const dx of [-0.75, 0.75]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.9, 0.5), hazardMat('#4a4f57', { metalness: 0.6 }));
        leg.position.set(dx, 0.45, 0);
        g.add(leg);
      }
      const bar = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.32, 0.14), hazardMat('#d88a1c', { emissive: '#3a1c00' }));
      bar.position.y = 0.82;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.21, 0.1, 0.15), hazardMat('#f2f2f2'));
      stripe.position.y = 0.82;
      g.add(bar, stripe);
      return g;
    },
    drift: () => {
      const g = new THREE.Group();
      const m = hazardMat('#e9f1f8', { roughness: 1, metalness: 0 });
      for (let i = 0; i < 4; i++) {
        const lump = new THREE.Mesh(new THREE.SphereGeometry(rand(0.55, 0.85), 10, 8), m);
        lump.scale.y = 0.45;
        lump.position.set(rand(-0.8, 0.8), 0.1, rand(-0.8, 0.8));
        g.add(lump);
      }
      return g;
    },
    ice: () => {
      const g = new THREE.Group();
      const sheet = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.03, 5.8), hazardMat('#bfe6ff', { roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.8, emissive: '#0d2a3a' }));
      sheet.position.y = 0.02;
      g.add(sheet);
      return g;
    },
  };
  const hazards = [];
  let hazardCooldown = 3;
  let slowTimer = 0;
  let slowMult = 1;
  let slideTimer = 0;
  let throttle = 0; // -1 刹车，0 巡航，1 全油门
  function spawnHazard(carS, zoneIdx) {
    const pool = ZONE_HAZARDS[Math.min(zoneIdx, ZONE_HAZARDS.length - 1)];
    // 后面的战区偶尔两条车道同时堵住，只留一条路
    const double = zoneIdx >= 2 && Math.random() < 0.3;
    const lanes = [...LANES].sort(() => Math.random() - 0.5).slice(0, double ? 2 : 1);
    for (const laneX of lanes) {
      const kind = pool[Math.floor(Math.random() * pool.length)];
      const def = HAZARD_DEFS[kind];
      const mesh = hazardMeshes[kind]();
      mesh.traverse((o) => { if (o.isMesh) { o.castShadow = kind !== 'ice'; o.receiveShadow = true; o.customDepthMaterial = bentDepthMat; } });
      scene.add(mesh);
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: warnTex, color: def.color, depthWrite: false, depthTest: false, fog: false, transparent: true, opacity: 0.35 }));
      glow.scale.set(2.6, 2.6, 1);
      scene.add(glow);
      hazards.push({ kind, def, mesh, glow, s: carS + 170, x: laneX + rand(-0.25, 0.25), done: false });
    }
  }
  function removeHazard(h) {
    scene.remove(h.mesh, h.glow);
    h.mesh.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
    h.glow.material.dispose();
  }
  function clearHazards() {
    for (const h of hazards) removeHazard(h);
    hazards.length = 0;
  }

  // ---------- 主角座驾 ----------
  let vehicle = null;
  let vehicleKey = '';

  function stdMat(color, opts = {}) {
    return new THREE.MeshStandardMaterial({ color, roughness: opts.rough ?? 0.42, metalness: opts.metal ?? 0.35, ...opts.extra });
  }
  function box(w, h, d, mat, x, y, z, parent) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = true; m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  function wheel(r, w, x, y, z, parent, wheels, tread = false) {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, z);
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 18), new THREE.MeshStandardMaterial({ color: '#16181b', roughness: 0.9 }));
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.55, r * 0.55, w * 1.02, 8), new THREE.MeshStandardMaterial({ color: tread ? '#3a3d40' : '#9aa1a8', metalness: 0.8, roughness: 0.35 }));
    rim.rotation.z = Math.PI / 2;
    const spokes = new THREE.Mesh(new THREE.BoxGeometry(w * 1.04, r * 1.1, r * 0.16), new THREE.MeshStandardMaterial({ color: '#5c636b', metalness: 0.7, roughness: 0.4 }));
    const spin = new THREE.Group();
    spin.add(tire, rim, spokes);
    pivot.add(spin);
    parent.add(pivot);
    wheels.push({ spin, r });
    return pivot;
  }
  function lamp(w, h, color, intensity, x, y, z, parent) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.06), new THREE.MeshStandardMaterial({ color: '#220000', emissive: color, emissiveIntensity: intensity }));
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }

  function buildVehicle(run) {
    const carId = run?.carId || 'ebike';
    const shape = CAR_SHAPES[carId] || CAR_SHAPES.wuling;
    const ups = run?.installedUpgrades || [];
    const g = new THREE.Group();
    const body = new THREE.Group();
    g.add(body);
    const wheels = [];
    const tails = [];
    const { L, W, H } = shape;
    const paint = stdMat(shape.color, { metal: shape.metal ?? 0.35, rough: 0.38 });
    const dark = stdMat('#15181c', { rough: 0.6, metal: 0.3 });
    const glass = new THREE.MeshStandardMaterial({ color: '#0b1118', roughness: 0.08, metalness: 0.9 });
    const snowMat = new THREE.MeshStandardMaterial({ color: '#eef3f8', roughness: 0.95 });
    const chrome = stdMat('#c9cdd2', { metal: 0.9, rough: 0.25 });
    let roofY = H;
    let rearZ = L / 2;
    let headY = 0.8;
    let riderHead = null;

    let voxelUpdate = null;
    let voxDims = null;
    if (shape.style === 'voxel' && voxelMod) {
      const vc = voxelMod.buildVoxelCar(THREE, carId);
      body.add(vc.body);
      for (const w of vc.wheels) wheels.push({ spin: w, r: w.userData?.r || w.userData?.radius || 0.42, sign: -1 });
      tails.push(...vc.tails);
      roofY = vc.roofY; headY = vc.headY;
      voxelUpdate = vc.update;
      voxDims = { L: vc.L, W: vc.W, H: vc.H };
    } else if (shape.style === 'two') {
      const r = 0.34;
      wheel(r, 0.09, 0, r, -L / 2 + r + 0.05, body, wheels);
      wheel(r, 0.11, 0, r, L / 2 - r - 0.05, body, wheels);
      box(0.12, 0.12, L * 0.7, paint, 0, 0.62, 0, body).rotation.x = -0.12;
      if (carId === 'ebike') {
        box(0.42, 0.35, 1.05, paint, 0, 0.55, 0.1, body);              // 踏板车身
        box(0.36, 0.12, 0.62, dark, 0, 0.82, 0.22, body);              // 座垫
        box(0.5, 0.5, 0.5, stdMat('#e9b12a', { rough: 0.6 }), 0, 1.2, 0.55, body); // 外卖保温箱
      } else {
        box(0.22, 0.06, 0.3, dark, 0, 0.98, 0.25, body);
      }
      box(0.62, 0.05, 0.05, chrome, 0, 1.12, -0.62, body);            // 车把
      // 骑手
      const coat = stdMat('#7a3b1c', { rough: 0.8, metal: 0 });
      const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.42, 4, 8), coat);
      torso.position.set(0, 1.28, 0.08);
      torso.rotation.x = -0.35;
      torso.castShadow = true;
      body.add(torso);
      riderHead = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), stdMat('#1a1d22', { rough: 0.25, metal: 0.4 }));
      riderHead.position.set(0, 1.72, -0.1);
      riderHead.castShadow = true;
      body.add(riderHead);
      const visor = new THREE.Mesh(new THREE.SphereGeometry(0.172, 12, 8, Math.PI * 0.75, Math.PI * 0.5, Math.PI * 0.35, Math.PI * 0.3), new THREE.MeshStandardMaterial({ color: '#0a0f14', roughness: 0.05, metalness: 0.9 }));
      riderHead.add(visor);
      box(0.46, 0.05, 0.02, new THREE.MeshStandardMaterial({ color: '#cfd5da', emissive: '#6b7480', emissiveIntensity: 0.6 }), 0, 1.38, 0.3, body); // 外套背后反光条
      for (const sx of [-1, 1]) {
        const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.45, 3, 6), coat);
        arm.position.set(sx * 0.24, 1.3, -0.3);
        arm.rotation.x = -1.0;
        body.add(arm);
        const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.45, 3, 6), coat);
        leg.position.set(sx * 0.2, 0.75, 0.05);
        leg.rotation.x = 0.7;
        body.add(leg);
      }
      tails.push(lamp(0.18, 0.08, '#ff2a1a', 3.2, 0, 0.82, L / 2 - 0.05, body));
      roofY = 1.85; headY = 1.0; rearZ = L / 2;
    } else if (shape.style === 'trike') {
      const r = 0.33;
      wheel(r, 0.12, 0, r, -L / 2 + 0.4, body, wheels);
      wheel(r, 0.14, -W / 2 + 0.1, r, L / 2 - 0.5, body, wheels);
      wheel(r, 0.14, W / 2 - 0.1, r, L / 2 - 0.5, body, wheels);
      box(0.9, 1.25, 1.0, paint, 0, 1.05, -L / 2 + 0.75, body);                 // 驾驶棚
      box(0.86, 0.6, 0.05, glass, 0, 1.3, -L / 2 + 0.24, body);
      box(W, 0.12, 1.7, dark, 0, 0.6, L / 2 - 0.85, body);                     // 货斗底
      for (const sx of [-1, 1]) box(0.05, 0.45, 1.7, paint, sx * W / 2, 0.88, L / 2 - 0.85, body);
      box(W, 0.45, 0.05, paint, 0, 0.88, L / 2, body);
      box(W * 0.85, 0.5, 1.4, stdMat('#4c5566', { rough: 0.9, metal: 0 }), 0, 1.0, L / 2 - 0.85, body); // 篷布货物
      box(W * 0.86, 0.1, 1.42, snowMat, 0, 1.3, L / 2 - 0.85, body);
      tails.push(lamp(0.14, 0.1, '#ff2a1a', 3, -W / 2 + 0.1, 0.72, L / 2 + 0.03, body));
      tails.push(lamp(0.14, 0.1, '#ff2a1a', 3, W / 2 - 0.1, 0.72, L / 2 + 0.03, body));
      roofY = 1.7; headY = 1.0;
    } else {
      // 四轮及以上的车：底盘 + 车身 + 驾驶室
      const tracked = shape.style === 'tracked';
      const mining = shape.style === 'mining';
      const r = mining ? 0.95 : tracked ? 0.55 : shape.style === 'bus' ? 0.52 : shape.style === 'sport' ? 0.36 : shape.style === 'suv' || shape.style === 'pickup' || shape.style === 'wedge' ? 0.44 : 0.38;
      const axleZ = mining ? L * 0.32 : L * 0.33;
      const bodyBottom = r * (tracked ? 1.1 : 0.85);
      if (tracked) {
        for (const sx of [-1, 1]) {
          box(0.6, r * 2, L * 0.86, dark, sx * (W / 2 - 0.3), r, 0, body);
          for (let k = -2; k <= 2; k++) wheel(r * 0.7, 0.5, sx * (W / 2 - 0.3), r, k * L * 0.17, body, wheels, true);
        }
      } else {
        const axles = shape.style === 'bus' || mining ? [-axleZ, axleZ * 0.55, axleZ] : [-axleZ, axleZ];
        for (const az of axles) {
          for (const sx of [-1, 1]) wheel(r, mining ? 0.8 : 0.3, sx * (W / 2 - (mining ? 0.45 : 0.16)), r, az, body, wheels, mining);
        }
      }
      const shellH = H - bodyBottom;
      if (shape.style === 'sport') {
        box(W, shellH * 0.5, L, paint, 0, bodyBottom + shellH * 0.25, 0, body);
        const cab = box(W * 0.78, shellH * 0.45, L * 0.42, glass, 0, bodyBottom + shellH * 0.72, 0.1, body);
        cab.scale.y = 1;
        box(W * 0.95, 0.06, 0.4, dark, 0, bodyBottom + shellH * 0.6, L / 2 - 0.15, body); // 尾翼
        roofY = H;
      } else if (shape.style === 'wedge') {
        const wedge = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 1, L, 3, 1), paint);
        wedge.rotation.x = Math.PI / 2; wedge.rotation.y = Math.PI;
        wedge.scale.set(W * 0.6, 1, shellH * 1.1);
        wedge.position.set(0, bodyBottom + shellH * 0.5, 0);
        box(W, shellH * 0.45, L, paint, 0, bodyBottom + shellH * 0.22, 0, body);
        box(W * 0.9, shellH * 0.3, L * 0.3, glass, 0, bodyBottom + shellH * 0.62, -0.2, body);
        roofY = H;
      } else if (shape.style === 'pickup') {
        box(W, shellH * 0.5, L, paint, 0, bodyBottom + shellH * 0.25, 0, body);
        box(W * 0.96, shellH * 0.5, L * 0.38, paint, 0, bodyBottom + shellH * 0.75, -L * 0.18, body);
        box(W * 0.9, shellH * 0.3, 0.05, glass, 0, bodyBottom + shellH * 0.78, L * 0.01, body);
        box(W * 0.9, 0.12, L * 0.42, snowMat, 0, bodyBottom + shellH * 0.56, L * 0.27, body); // 货斗积雪
        roofY = H;
      } else if (shape.style === 'van' || shape.style === 'bus' || shape.style === 'mpv') {
        box(W, shellH, L, paint, 0, bodyBottom + shellH / 2, 0, body);
        const winH = shellH * (shape.style === 'bus' ? 0.32 : 0.28);
        const winY = bodyBottom + shellH * 0.68;
        for (const sx of [-1, 1]) box(0.04, winH, L * 0.8, glass, sx * (W / 2 + 0.01), winY, -0.1, body);
        box(W * 0.8, winH, 0.04, glass, 0, winY, L / 2 + 0.01, body);
        if (shape.stripe) for (const sx of [-1, 1]) box(0.03, 0.22, L * 0.96, stdMat(shape.stripe, { rough: 0.5 }), sx * (W / 2 + 0.02), bodyBottom + shellH * 0.38, 0, body);
        roofY = H;
      } else if (shape.style === 'tracked') {
        box(W * 0.92, shellH * 0.55, L * 0.9, paint, 0, bodyBottom + shellH * 0.27, 0, body);
        box(W * 0.8, shellH * 0.4, L * 0.45, paint, 0, bodyBottom + shellH * 0.75, -L * 0.15, body);
        box(W * 0.6, shellH * 0.16, 0.04, glass, 0, bodyBottom + shellH * 0.8, L * 0.075, body);
        roofY = H;
      } else if (mining) {
        box(W * 0.9, shellH * 0.45, L * 0.92, paint, 0, bodyBottom + shellH * 0.25, 0, body);
        box(W * 0.95, 0.2, L * 0.6, dark, 0, bodyBottom + shellH * 0.5, L * 0.15, body);
        box(W * 0.35, shellH * 0.45, L * 0.22, paint, -W * 0.28, bodyBottom + shellH * 0.75, -L * 0.33, body);
        box(W * 0.33, shellH * 0.2, 0.04, glass, -W * 0.28, bodyBottom + shellH * 0.82, -L * 0.22, body);
        roofY = H;
      } else {
        // 越野车 SUV
        box(W, shellH * 0.55, L, paint, 0, bodyBottom + shellH * 0.27, 0, body);
        box(W * 0.94, shellH * 0.45, L * 0.62, paint, 0, bodyBottom + shellH * 0.77, -L * 0.03, body);
        box(W * 0.84, shellH * 0.28, 0.04, glass, 0, bodyBottom + shellH * 0.78, L * 0.28 + 0.01, body);
        box(0.5, 0.75, 0.3, dark, W * 0.2, bodyBottom + shellH * 0.4, L / 2 + 0.15, body); // 备胎
        roofY = H;
      }
      // 车顶积雪
      box(W * 0.82, 0.12, Math.min(L * 0.55, 3.5), snowMat, 0, roofY + 0.04, -L * 0.05, body);
      // 后保险杠与尾灯
      box(W * 1.02, 0.22, 0.2, dark, 0, bodyBottom + 0.12, L / 2 + 0.06, body);
      box(0.5, 0.14, 0.02, new THREE.MeshStandardMaterial({ color: '#d8dde3', roughness: 0.4 }), 0, bodyBottom + 0.38, L / 2 + 0.01, body);
      const tailY = bodyBottom + shellH * (shape.style === 'sport' ? 0.3 : 0.42);
      tails.push(lamp(W * 0.16, 0.16, '#ff2a1a', 3.2, -W / 2 + W * 0.1, tailY, L / 2 + 0.02, body));
      tails.push(lamp(W * 0.16, 0.16, '#ff2a1a', 3.2, W / 2 - W * 0.1, tailY, L / 2 + 0.02, body));
      if (shape.style === 'sport') tails.push(lamp(W * 0.6, 0.05, '#ff2a1a', 2.4, 0, tailY + 0.12, L / 2 + 0.02, body));
      // 排气管
      box(0.1, 0.1, 0.25, chrome, W * 0.3, bodyBottom + 0.05, L / 2 + 0.05, body);
      headY = bodyBottom + shellH * 0.35;

      // 改装件外观：统一由 attachMods 挂精模（见下），这里只保留运钞车自带的侧板
      if (shape.armored && !ups.includes('armor_plate')) {
        for (const sx of [-1, 1]) box(0.06, shellH * 0.35, L * 0.7, stdMat('#4b5058', { metal: 0.75, rough: 0.5 }), sx * (W / 2 + 0.05), bodyBottom + shellH * 0.3, 0, body);
      }
    }

    // 拖挂车厢（列车编队）
    const trailers = [];
    const trailerIds = run?.trailers || [];
    const two = shape.style === 'two' || shape.style === 'trike';
    const tL = two ? 1.6 : 6.2;
    const tW = two ? 1.0 : Math.max(2.2, W);
    const tH = two ? 1.0 : 2.6;
    let prevRear = L / 2;
    for (let i = 0; i < trailerIds.length; i++) {
      const tid = trailerIds[i]?.id || trailerIds[i];
      const color = hooks.trailerColor ? hooks.trailerColor(tid) : '#5b6573';
      const tg = new THREE.Group();
      const tw = [];
      const tbody = box(tW, tH, tL, stdMat('#3d444d', { metal: 0.55, rough: 0.55 }), 0, 0.5 + tH / 2, 0, tg);
      box(tW * 1.01, 0.3, tL * 0.98, stdMat(color, { rough: 0.5 }), 0, 0.5 + tH * 0.62, 0, tg);
      box(tW * 0.85, 0.12, tL * 0.85, snowMat, 0, 0.5 + tH + 0.05, 0, tg);
      const ribMat = stdMat('#2a3037', { metal: 0.7, rough: 0.45 });
      const ribs = two ? 2 : 6;
      for (let rI = 0; rI < ribs; rI++) {
        const rz = -tL / 2 + (rI + 0.5) * (tL / ribs);
        for (const sx of [-1, 1]) box(0.06, tH * 0.92, 0.12, ribMat, sx * (tW / 2 + 0.03), 0.5 + tH / 2, rz, tg);
      }
      for (const sx of [-1, 1]) box(0.1, 0.08, 0.1, new THREE.MeshStandardMaterial({ color: '#331100', emissive: '#ff9a2a', emissiveIntensity: 2.5 }), sx * (tW / 2 - 0.1), 0.5 + tH + 0.05, tL / 2 - 0.1, tg);
      for (const az of two ? [0] : [tL * 0.3, -tL * 0.25]) for (const sx of [-1, 1]) wheel(two ? 0.28 : 0.45, 0.28, sx * (tW / 2 - 0.15), two ? 0.28 : 0.45, az, tg, tw);
      box(0.12, 0.12, 1.0, dark, 0, 0.55, -tL / 2 - 0.5, tg);
      const tt = [lamp(0.2, 0.12, '#ff2a1a', 2.6, -tW / 2 + 0.15, 0.75, tL / 2 + 0.02, tg), lamp(0.2, 0.12, '#ff2a1a', 2.6, tW / 2 - 0.15, 0.75, tL / 2 + 0.02, tg)];
      tbody.castShadow = true;
      const gap = two ? 0.7 : 1.1;
      const zc = prevRear + gap + tL / 2;
      tg.position.set(0, 0, zc);
      prevRear = zc + tL / 2;
      g.add(tg);
      trailers.push({ group: tg, wheels: tw, tails: tt, x: 0, z: zc });
      tails.push(...tt);
      wheels.push(...tw);
    }

    g.traverse((o) => { if (o.isMesh) { o.castShadow = true; } });
    return {
      group: g, body, wheels, tails, trailers, riderHead, run, voxelUpdate,
      L: voxDims?.L ?? L, W: voxDims?.W ?? W, H: voxDims?.H ?? H, roofY, headY, two: shape.style === 'two', trike: shape.style === 'trike',
      totalLen: prevRear + L / 2,
    };
  }

  function ensureVehicle(run) {
    const modelId = vehicleModelId(run);
    const key = [run?.carId, modelId, (run?.installedUpgrades || []).join(','), (run?.trailers || []).map((t) => t?.id || t).join(','), run?.evolved ? 'e' : '', run?.t3Unlocked ? 't3' : ''].join('|');
    if (key === vehicleKey && vehicle) return;
    if (vehicle) {
      scene.remove(vehicle.group);
      if (vehicle.detail) vehicle.group.remove(vehicle.detail);
      vehicle.group.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
    }
    vehicle = buildVehicle(run);
    vehicleKey = key;
    scene.add(vehicle.group);
    attachMods(vehicle, run, { L: vehicle.L, W: vehicle.W, H: vehicle.roofY }, null);
    const pending = modelId ? fetchVehicleModel(modelId) : null;
    if (pending) {
      const forKey = key;
      const fallbackId = modelId !== run.carId && VEHICLE_MODELS[run.carId] ? run.carId : null;
      pending.then((data) => {
        if (vehicle && vehicleKey === forKey && !vehicle.detail) applyDetailedModel(vehicle, data, modelId);
      }).catch((err) => {
        // 进化形态模型缺失或坏了：退回原厂精模，不让画面变回简模
        console.warn('精模装车失败：', modelId, err);
        if (fallbackId) fetchVehicleModel(fallbackId)?.then((data) => {
          if (vehicle && vehicleKey === forKey && !vehicle.detail) applyDetailedModel(vehicle, data, fallbackId);
        }).catch(() => {});
      });
    }
  }

  // ---------- 改装件精模（Blender 脚本建：scripts/blender/build_props.py 里的 mod_*） ----------
  // 每件模型正面朝 +x、原点在底面中心；装到车上时转到车头 -Z，按车宽 / 车长缩放。
  // 进化形态精模自带的部件（比如重炮铁驴的炮塔和撞角）不再重复挂。
  const MOD_SPEC = {
    turret:         { file: 'mod_turret', at: 'roof', w: 0.62, order: 2 },
    rail_cannon:    { file: 'mod_rail', at: 'roof', w: 0.34, order: 3 },
    flamethrower:   { file: 'mod_flame', at: 'roof', w: 0.42, order: 1 },
    searchlight:    { file: 'mod_lightbar', at: 'roof', w: 0.82, order: 0 },
    solar:          { file: 'mod_solar', at: 'roof', w: 0.78, order: 4 },
    emp_shield:     { file: 'mod_emp', at: 'roof', w: 0.2, order: 5 },
    nitro:          { file: 'mod_nitro', at: 'roof', w: 0.36, order: 6 },
    heater:         { file: 'mod_exhaust', at: 'roofSide', order: 7 },
    plow:           { file: 'mod_plow', at: 'front', w: 1.05 },
    bumper:         { file: 'mod_bumper', at: 'front', w: 0.95 },
    armor_plate:    { file: 'mod_armor', at: 'sides', h: 0.22 },
    reactive_armor: { file: 'mod_reactive', at: 'sides', h: 0.24, out: 0.07 },
  };
  const MODEL_BUILTIN = {
    trike_gunboat: ['turret', 'plow', 'armor_plate', 'bumper'],
    tricycle_t3: ['turret', 'plow', 'searchlight', 'armor_plate', 'bumper'],
    trike_haven: ['heater'],
  };
  const modCache = {};
  function fetchMod(file) {
    if (!modCache[file]) {
      if (!gltfLoaderPromise) gltfLoaderPromise = import('../../vendor/three/addons/loaders/GLTFLoader.js').then((m) => new m.GLTFLoader());
      const url = new URL(`../../assets/models/mods/${file}/model.glb`, import.meta.url).href;
      modCache[file] = gltfLoaderPromise.then((loader) => new Promise((res, rej) => loader.load(url, (g) => {
        g.scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
        res(g.scene);
      }, undefined, rej)));
      modCache[file].catch((err) => console.warn('改装件模型加载失败：', file, err));
    }
    return modCache[file];
  }
  function attachMods(v, run, dims, modelId) {
    if (v.modGroup) { v.group.remove(v.modGroup); v.modGroup = null; }
    const builtin = new Set(MODEL_BUILTIN[modelId] || []);
    const ups = (run?.installedUpgrades || []).filter((u) => MOD_SPEC[u] && !builtin.has(u));
    if (ups.includes('plow') && ups.includes('bumper')) ups.splice(ups.indexOf('bumper'), 1); // 撞角和防撞梁都装了只显示撞角
    if (!ups.length || v.two) return;
    const mg = new THREE.Group();
    v.modGroup = mg;
    v.group.add(mg);
    const { L, W, H } = dims;
    const roofItems = ups.filter((u) => MOD_SPEC[u].at === 'roof').sort((a, b) => MOD_SPEC[a].order - MOD_SPEC[b].order);
    const mine = v;
    for (const u of ups) {
      const spec = MOD_SPEC[u];
      fetchMod(spec.file).then((src) => {
        if (vehicle !== mine || mine.modGroup !== mg) return;
        const place = (obj, x, y, z, rotY, sx, sy, sz) => {
          obj.position.set(x, y, z);
          obj.rotation.y = rotY;
          obj.scale.set(sx, sy, sz);
          mg.add(obj);
        };
        const fwd = Math.PI / 2; // 模型 +x（车头）转到游戏 -Z
        if (spec.at === 'roof') {
          // 车顶从车头到车尾排开：第 i 件放在 15%~85% 之间等分的位置
          const i = roofItems.indexOf(u), n = roofItems.length;
          // 精模自带炮塔时，车顶中段让给炮塔，其余件挪到车尾那一段
          const [u0, u1] = builtin.has('turret') ? [0.62, 0.9] : [0.18, 0.82];
          const zf = -L / 2 + L * (u0 + (u1 - u0) * (n === 1 ? 0.4 : i / (n - 1)));
          const k = Math.max(0.45, Math.min(1.4, (W * spec.w) / 0.84));
          place(src.clone(), 0, H - 0.02, zf, fwd, k, k, k);
        } else if (spec.at === 'roofSide') {
          place(src.clone(), W * 0.32, H - 0.02, L * 0.3, fwd, 1, 1, 1);
        } else if (spec.at === 'front') {
          // 按车宽放大，但高度不超过车高的 28%，免得像一面盾牌立在车头
          const k = (W * spec.w) / 1.1;
          const ky = Math.min(k, (H * 0.28) / 0.53);
          place(src.clone(), 0, 0.06, -L / 2 + 0.05 * k, fwd, k, ky, k);
        } else if (spec.at === 'sides') {
          for (const sgn of [-1, 1]) {
            const o = src.clone();
            // 板子沿车长拉伸，高度按车高
            // 精模锚点的车宽含后视镜，车身本体约为它的 86%；简模给的就是车身宽
            const half = modelId ? 0.43 : 0.5;
            place(o, sgn * (W * half + (spec.out || 0.03)), H * 0.12, 0, sgn > 0 ? 0 : Math.PI, 1, (H * spec.h) / 0.4, L * 0.62);
          }
        }
      }).catch(() => {});
    }
  }

  // 精模：替换简模车身，轮子独立转动、前轮转向，尾灯从贴图红色区域发光
  const detailCache = {};
  function applyDetailedModel(v, data, carId) {
    const { gltf, anchors } = data;
    let src = detailCache[carId];
    if (!src) {
      src = gltf.scene;
      const tailGlow = { value: 1 };
      const cfgM = VEHICLE_MODELS[carId] || {};
      const rearZ = { value: -(anchors.length / 2) * (cfgM.rearFrac ?? 0.8) };
      const redMin = { value: VEHICLE_MODELS[carId]?.tailRedMin ?? 0.16 };
      src.traverse((o) => {
        if (!o.isMesh) return;
        o.castShadow = true;
        o.receiveShadow = true;
        const m = o.material;
        m.envMapIntensity = 1.0;
        m.onBeforeCompile = (sh) => {
          sh.uniforms.uTailGlow = tailGlow;
          sh.uniforms.uRearZ = rearZ;
          sh.uniforms.uRedMin = redMin;
          sh.vertexShader = 'varying vec3 vCarPos;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvCarPos = position;');
          sh.fragmentShader = 'uniform float uTailGlow;\nuniform float uRearZ;\nuniform float uRedMin;\nvarying vec3 vCarPos;\n' + sh.fragmentShader.replace(
            '#include <emissivemap_fragment>',
            `#include <emissivemap_fragment>
            {
              float redness = diffuseColor.r - max(diffuseColor.g, diffuseColor.b);
              // 红得够明显、本身够亮、又在车尾那一段，才当成尾灯
              float lampMask = smoothstep(uRedMin, uRedMin + 0.18, redness) * smoothstep(0.28, 0.45, diffuseColor.r) * step(vCarPos.z, uRearZ);
              totalEmissiveRadiance += vec3(1.0, 0.12, 0.06) * lampMask * uTailGlow;
            }`,
          );
        };
        m.customProgramCacheKey = () => 'carDetail';
        m.needsUpdate = true;
      });
      src.userData.tailGlow = tailGlow;
      detailCache[carId] = src;
    }
    const wrap = new THREE.Group();
    wrap.rotation.y = Math.PI; // 模型车头朝 +Z，游戏里车头朝 -Z
    wrap.add(src);
    // 轮子挂到支点上：支点负责转向，轮子本身负责滚动
    const wheels = [];
    const steer = [];
    const wheelNodes = [];
    src.traverse((o) => { if (/^wheel_/.test(o.name)) wheelNodes.push(o); });
    for (const o of wheelNodes) {
      if (o.parent && o.parent.userData.isPivot) {
        wheels.push({ spin: o, r: anchors.wheels.find((w) => w.name === o.name)?.r || 0.3, sign: 1 });
        if (/^wheel_F/.test(o.name)) steer.push(o.parent);
        continue;
      }
      const pivot = new THREE.Group();
      pivot.userData.isPivot = true;
      pivot.position.copy(o.position);
      o.parent.add(pivot);
      pivot.add(o);
      o.position.set(0, 0, 0);
      wheels.push({ spin: o, r: anchors.wheels.find((w) => w.name === o.name)?.r || 0.3, sign: 1 });
      if (/^wheel_F/.test(o.name)) steer.push(pivot);
    }
    v.body.visible = false;
    v.group.add(wrap);
    v.detail = wrap;
    v.wheels = wheels.concat(v.trailers.flatMap((t) => t.wheels));
    v.steerPivots = steer;
    v.tailUniform = src.userData.tailGlow;
    v.L = anchors.length; v.W = anchors.width; v.H = anchors.height;
    const cfgV = VEHICLE_MODELS[carId] || {};
    v.headY = anchors.height * 0.38;
    v.tailY = anchors.height * (cfgV.tailY ?? 0.58);
    v.tailX = anchors.width * (cfgV.tailX ?? 0.43);
    v.tails = v.tails.filter((t) => !v.body.getObjectById(t.id));
    // roofFrac：车顶平面占整车高度的比例（整车最高点可能是烟囱、炮塔或灯架）
    attachMods(v, v.run, { L: anchors.length, W: anchors.width, H: anchors.height * (cfgV.roofFrac ?? 1) }, carId);
  }

  // 车灯的体积光锥
  const beamMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uColor: { value: new THREE.Color('#fff1d6') }, uOpacity: { value: 0.1 } },
    vertexShader: `varying float vH; varying vec3 vN; varying vec3 vV;
      void main(){ vH = uv.y; vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform vec3 uColor; uniform float uOpacity; varying float vH; varying vec3 vN; varying vec3 vV;
      void main(){ float edge = pow(1.0-abs(dot(vN,vV)),2.0); float a = uOpacity * pow(vH, 1.6) * (1.0-edge*0.9); gl_FragColor = vec4(uColor*a, a); }`,
  });
  const beamGeo = new THREE.ConeGeometry(5.5, 26, 24, 1, true);
  beamGeo.translate(0, -13, 0);
  beamGeo.rotateX(Math.PI / 2); // 光锥尖端在车灯处，向车头前方（-z）张开
  const beam = new THREE.Mesh(beamGeo, beamMat);
  scene.add(beam);

  // 尾灯光晕、危险报警灯、氮气尾焰
  const tailGlows = [];
  for (let i = 0; i < 2; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#ff3020', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.8 }));
    sp.scale.set(1.2, 1.2, 1);
    scene.add(sp);
    tailGlows.push(sp);
  }
  const flame = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#5ec8ff', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
  flame.scale.set(1.4, 1.4, 1);
  scene.add(flame);

  // ---------- 暴风雪：远处的雪片 + 高速时拉长的雪线 ----------
  const SNOW_N = isSmallScreen ? 900 : 1400;
  const snowPos = new Float32Array(SNOW_N * 3);
  const snowVel = new Float32Array(SNOW_N * 3);
  const box3 = { x: 26, yMin: -1, yMax: 16, zMin: -70, zMax: 10 };
  function resetFlake(i, anywhere) {
    snowPos[i * 3] = rand(-box3.x, box3.x);
    snowPos[i * 3 + 1] = anywhere ? rand(box3.yMin, box3.yMax) : box3.yMax;
    snowPos[i * 3 + 2] = anywhere ? rand(box3.zMin, box3.zMax) : rand(box3.zMin, box3.zMax);
    snowVel[i * 3] = rand(-1.2, 1.2);
    snowVel[i * 3 + 1] = -rand(1.4, 3.2);
    snowVel[i * 3 + 2] = rand(-0.4, 0.4);
  }
  for (let i = 0; i < SNOW_N; i++) resetFlake(i, true);
  // 贴地薄雾：几层半透明的雾带贴着路面，跟着车速往后飘，给远近一点层次
  const mistTex = (() => {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128;
    const g = cv.getContext('2d');
    g.clearRect(0, 0, 256, 128);
    for (let i = 0; i < 60; i++) {
      const x = Math.random() * 256, y = 30 + Math.random() * 68, r = 18 + Math.random() * 40;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'rgba(255,255,255,0.22)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
      // 横向接缝处补一份，贴图可以左右循环
      if (x < r) { g.save(); g.translate(256, 0); g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); }
      if (x > 256 - r) { g.save(); g.translate(-256, 0); g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); }
    }
    const t = new THREE.CanvasTexture(cv); t.wrapS = THREE.RepeatWrapping; return t;
  })();
  const mists = [];
  for (let i = 0; i < 4; i++) {
    const tex = mistTex.clone(); tex.needsUpdate = true; tex.wrapS = THREE.RepeatWrapping;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(40, 2.2), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, color: '#b8c8da', opacity: 0.55, fog: true }));
    m.position.set(0, 0.7 + i * 0.12, -8 - i * 9);
    m.renderOrder = 2;
    m.userData.speed = 0.012 + i * 0.004;
    scene.add(m);
    mists.push(m);
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snowPoints = new THREE.Points(snowGeo, new THREE.PointsMaterial({ map: roundDot, size: 0.16, transparent: true, depthWrite: false, opacity: 0.85, color: '#eef4fa' }));
  snowPoints.frustumCulled = false;
  scene.add(snowPoints);

  const STREAK_N = isSmallScreen ? 260 : 420;
  const streakPos = new Float32Array(STREAK_N * 6);
  const streakSeed = new Float32Array(STREAK_N * 3);
  for (let i = 0; i < STREAK_N; i++) {
    streakSeed[i * 3] = rand(-14, 14);
    streakSeed[i * 3 + 1] = rand(0.2, 9);
    streakSeed[i * 3 + 2] = rand(-60, 8);
  }
  const streakGeo = new THREE.BufferGeometry();
  streakGeo.setAttribute('position', new THREE.BufferAttribute(streakPos, 3));
  const streakMat = new THREE.LineBasicMaterial({ color: '#dfeaf5', transparent: true, opacity: 0, depthWrite: false });
  const streaks = new THREE.LineSegments(streakGeo, streakMat);
  streaks.frustumCulled = false;
  scene.add(streaks);

  // 车轮卷起的雪雾
  const SPRAY_N = 160;
  const sprayPos = new Float32Array(SPRAY_N * 3);
  const sprayAlpha = new Float32Array(SPRAY_N);
  const sprayVel = new Float32Array(SPRAY_N * 3);
  const sprayLife = new Float32Array(SPRAY_N);
  let sprayHead = 0;
  const sprayGeo = new THREE.BufferGeometry();
  sprayGeo.setAttribute('position', new THREE.BufferAttribute(sprayPos, 3));
  sprayGeo.setAttribute('aAlpha', new THREE.BufferAttribute(sprayAlpha, 1));
  const sprayMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uMap: { value: roundDot }, uScale: { value: 300 } },
    vertexShader: `attribute float aAlpha; varying float vA; uniform float uScale;
      void main(){ vA = aAlpha; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = uScale * (0.3 + (1.0 - aAlpha) * 0.9) / -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D uMap; varying float vA;
      void main(){ vec4 t = texture2D(uMap, gl_PointCoord); gl_FragColor = vec4(vec3(0.9,0.94,0.98), t.a * vA * 0.55); }`,
  });
  const spray = new THREE.Points(sprayGeo, sprayMat);
  spray.frustumCulled = false;
  scene.add(spray);
  function emitSpray(x, y, z, vx, vy, vz, life) {
    const i = sprayHead;
    sprayHead = (sprayHead + 1) % SPRAY_N;
    sprayPos[i * 3] = x; sprayPos[i * 3 + 1] = y; sprayPos[i * 3 + 2] = z;
    sprayVel[i * 3] = vx; sprayVel[i * 3 + 1] = vy; sprayVel[i * 3 + 2] = vz;
    sprayLife[i] = life;
    sprayAlpha[i] = 1;
  }

  // ---------- 运行状态 ----------
  let active = false;
  let width = 0;
  let height = 0;
  let time = 0;
  let carS = 0;               // 视觉行驶距离（米）
  let heading = 0;            // 累计转向角（用于远景转动）
  let speedMs = 0;
  let carX = 0;
  let carZ = 0;
  let carVX = 0;
  let steerTarget = 0;
  let steerFromKeys = 0;
  let offroad = 0;
  let shake = 0;
  let brakeFlash = 0;
  let ramKick = 0;
  let boostAmt = 0;
  let camX = 0;
  let camFov = 58;
  let lastRun = null;
  let lastSignKm = -1;
  let pickupCooldown = 2.5;
  let paceFactor = 1;
  let driving_prev = false;
  const themeCur = {};
  const themeTarget = {};
  const colorKeys = ['skyTop', 'skyHorizon', 'fog', 'hemiSky', 'hemiGround', 'moon', 'ground', 'lampColor'];
  const numKeys = ['fogDensity', 'hemiIntensity', 'moonIntensity', 'groundRough', 'groundY', 'aurora', 'redMoon', 'beacon'];
  function applyThemeTarget(idx, instant) {
    const th = ZONE_THEMES[idx];
    for (const k of colorKeys) {
      themeTarget[k] = themeTarget[k] || new THREE.Color();
      themeTarget[k].set(th[k]);
      if (instant || !themeCur[k]) themeCur[k] = themeTarget[k].clone();
    }
    for (const k of numKeys) {
      themeTarget[k] = th[k];
      if (instant || themeCur[k] === undefined) themeCur[k] = th[k];
    }
    themeTarget.flags = th;
  }
  let zoneIdx = 0;
  applyThemeTarget(0, true);

  function resize() {
    const r = container.getBoundingClientRect();
    const w = Math.max(1, Math.round(r.width));
    const h = Math.max(1, Math.round(r.height));
    if (w === width && h === height) return;
    width = w; height = h;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // 画面下方压着速度条和状态标签，把镜头中心往上挪，让座驾落在画面中部
    camera.setViewOffset(w, h * 1.24, 0, h * 0.24, w, h);
    camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(() => resize());
  ro.observe(container);

  // 键盘转向（电脑端）
  const keyState = { left: false, right: false, up: false, down: false };
  let drivingNow = false;
  function onKey(e, down) {
    if (!down) {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keyState.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keyState.right = false;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keyState.up = false;
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keyState.down = false;
    }
    if (!active || !drivingNow) return;
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target && e.target.isContentEditable)) return;
    const k = e.key;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') { keyState.left = down; e.preventDefault?.(); }
    if (k === 'ArrowRight' || k === 'd' || k === 'D') { keyState.right = down; e.preventDefault?.(); }
    if (k === 'ArrowUp' || k === 'w' || k === 'W') { keyState.up = down; e.preventDefault?.(); }
    if (k === 'ArrowDown' || k === 's' || k === 'S') { keyState.down = down; e.preventDefault?.(); }
  }
  window.addEventListener('keydown', (e) => onKey(e, true));
  window.addEventListener('keyup', (e) => onKey(e, false));

  const tmpA = new THREE.Vector3();
  const tmpB = new THREE.Vector3();

  function project(x, y, z) {
    tmpA.set(x, y, z).project(camera);
    return { x: (tmpA.x * 0.5 + 0.5), y: (-tmpA.y * 0.5 + 0.5) };
  }

  // ---------- 每帧更新 ----------
  const perf = { avgMs: 0, maxMs: 0, frames: 0 };
  if (typeof window !== 'undefined') window.__road3dPerf = perf;
  // 调试用：截图时直接从 3D 画布取当前画面（面板隐藏时浏览器截图拿不到新帧）
  if (typeof window !== 'undefined') window.__road3dDebug = { vehicle: () => vehicle, modelCache, key: () => vehicleKey, capture: (q = 0.85) => { renderer.render(scene, camera); const c = document.createElement('canvas'); c.width = renderer.domElement.width; c.height = renderer.domElement.height; c.getContext('2d').drawImage(renderer.domElement, 0, 0); return c.toDataURL('image/jpeg', q); } };

  function frame(dt, info) {
    if (!active) return;
    const tStart = performance.now();
    resize();
    if (width < 4 || height < 4) return;
    const { run, drive, stats } = info;
    if (run !== lastRun || info.vehicleDirty) {
      ensureVehicle(run);
      lastRun = run;
    }
    if (!vehicle) return;
    time += dt;

    // 战区与天气
    const km = drive.displayKm || run?.km || 0;
    const zi = zoneIndexForKm(km);
    if (zi !== zoneIdx) { zoneIdx = zi; applyThemeTarget(zi, false); }
    for (const k of colorKeys) themeCur[k].lerp(themeTarget[k], 1 - Math.exp(-1.5 * dt));
    for (const k of numKeys) themeCur[k] = smooth(themeCur[k], themeTarget[k], 1.5, dt);
    const flags = themeTarget.flags;
    const weather = run?.weatherId || '';
    const weatherFog = weather === 'blizzard_spike' ? 1.5 : weather === 'clear_ice' ? 0.55 : 1.0;
    const snowAmount = weather === 'blizzard_spike' ? 1.0 : weather === 'clear_ice' ? 0.35 : 0.7;

    // 车速
    const kmh = drive.speedKmh || 0;
    // 油门：键盘 ↑↓ 或屏幕按钮；都不按就是巡航
    const thr = keyState.down ? -1 : keyState.up ? 1 : throttle;
    const throttleMult = thr < 0 ? 0.42 : thr > 0 ? 1.22 : 1;
    slowTimer = Math.max(0, slowTimer - dt);
    slideTimer = Math.max(0, slideTimer - dt);
    const hitMult = slowTimer > 0 ? slowMult : 1;
    const visualTarget = kmh <= 0.5 ? 0 : (4 + kmh / 3.6 * 1.55) * (offroad > 0.5 ? 0.75 : 1) * throttleMult * hitMult;
    speedMs = smooth(speedMs, visualTarget, brakeFlash > 0 || thr < 0 ? 5 : 2.2, dt);
    if (thr < 0 && driving_prev) brakeFlash = Math.max(brakeFlash, 0.15);
    if (speedMs < 0.05 && visualTarget === 0) speedMs = 0;
    const ds = speedMs * dt;
    carS += ds;
    boostAmt = smooth(boostAmt, drive.boosting ? 1 : 0, 3, dt);

    // 道路走向
    const k = curvatureAt(carS);
    const kp = curvatureSlopeAt(carS);
    heading += k * ds;
    bend.x = 0.5 * k;
    bend.x3 = kp / 6;
    bend.y = 0.5 * hillAt(carS) * 0.6;
    bendUniforms.uBendX.value = bend.x;
    bendUniforms.uBendX3.value = bend.x3;
    bendUniforms.uBendY.value = bend.y;

    // 操控：手指或键盘给目标横向位置，车身有惯性；弯道把车往外甩
    const driving = !!drive.driving;
    drivingNow = driving;
    if (!driving) { keyState.left = false; keyState.right = false; }
    if (keyState.left || keyState.right) {
      steerFromKeys = Math.max(-1, Math.min(1, steerFromKeys + ((keyState.right ? 1 : 0) - (keyState.left ? 1 : 0)) * dt * 2.2));
      steerTarget = steerFromKeys * SHOULDER_LIMIT;
    } else {
      steerFromKeys = steerTarget / SHOULDER_LIMIT;
    }
    // 停车、或路边打怪时怠速前进：都靠右贴着路肩走，把左边路面让给人和怪
    const target = driving ? steerTarget : (speedMs < 0.5 || drive.rollKmh ? ROAD_HALF - 1.2 : carX);
    const stiffness = (vehicle.two ? 9 : 6.5) * (slideTimer > 0 ? 0.18 : 1);
    carVX += (target - carX) * stiffness * dt;
    if (slideTimer > 0) carVX += Math.sin(time * 7.3) * 6 * dt;
    carVX -= carVX * (vehicle.two ? 4.2 : 3.6) * dt;
    const fling = Math.max(-2.6, Math.min(2.6, -k * speedMs * speedMs * 1.1));
    carVX += fling * dt * (driving ? 1 : 0);
    carX += carVX * dt;
    // 横向极限：有隔离墩/桥栏的战区贴着护栏停住，荒原可以冲进路肩雪地；都按车宽算
    const halfW = vehicle.two ? 0.35 : vehicle.W / 2;
    const walled = flags.barriers === 1 || flags.bridge === 1;
    const sideLimit = (walled ? ROAD_HALF + 0.1 : ROAD_HALF + 1.3) - halfW;
    if (Math.abs(carX) > sideLimit) { carX = Math.sign(carX) * sideLimit; if (Math.abs(carVX) > 1.5) shake = Math.max(shake, 0.4); carVX *= -0.25; }
    steerTarget = Math.max(-sideLimit, Math.min(sideLimit, steerTarget));
    offroad = smooth(offroad, Math.abs(carX) + halfW > ROAD_HALF - 0.35 ? 1 : 0, 6, dt);
    paceFactor = (offroad > 0.5 ? 0.78 : 1) * throttleMult * hitMult;
    driving_prev = driving;
    if (offroad > 0.5 && speedMs > 3) shake = Math.max(shake, 0.18);

    // 座驾姿态
    const vg = vehicle.group;
    const bob = speedMs > 0.5 ? Math.sin(carS * 1.7) * 0.018 + Math.sin(carS * 0.53) * 0.025 + (offroad > 0.5 ? (Math.random() - 0.5) * 0.06 : 0) : 0;
    // 打架时车往前挪到人物旁边（stage 给目标），平时在 z=0
    carZ = smooth(carZ, stage.carZTarget ? stage.carZTarget() : 0, 0.9, dt);
    vg.position.set(carX, bob, carZ);
    const yaw = -carVX * 0.045 + Math.atan(-2 * bend.x * 10) * 0.25;
    vg.rotation.y = yaw;
    if (vehicle.two) {
      vg.rotation.z = smooth(vg.rotation.z, -carVX * 0.16 - k * speedMs * speedMs * 0.6, 8, dt);
    } else {
      vg.rotation.z = smooth(vg.rotation.z, carVX * 0.012 + k * speedMs * speedMs * 0.08, 6, dt);
    }
    vg.rotation.x = smooth(vg.rotation.x, (brakeFlash > 0 ? 0.03 : 0) - boostAmt * 0.02, 6, dt);
    for (const w of vehicle.wheels) w.spin.rotation.x += (w.sign || -1) * (speedMs / w.r) * dt;
    if (vehicle.voxelUpdate) vehicle.voxelUpdate(dt, time, speedMs);
    if (vehicle.steerPivots) {
      const steerAngle = Math.max(-0.45, Math.min(0.45, -carVX * 0.09 - k * 12));
      for (const sp of vehicle.steerPivots) sp.rotation.y = smooth(sp.rotation.y, steerAngle, 10, dt);
    }
    // 挂车跟随（有滞后）
    let prevX = carX;
    for (const tr of vehicle.trailers) {
      tr.x = smooth(tr.x, prevX, 3.2, dt);
      tr.group.position.x = tr.x - carX;
      tr.group.rotation.y = (prevX - tr.x) * 0.08;
      prevX = tr.x;
    }
    if (vehicle.riderHead) vehicle.riderHead.rotation.y = smooth(vehicle.riderHead.rotation.y, -carVX * 0.15, 5, dt);

    // 车灯
    const stance = run?.stance || 'cruise';
    const hasSearch = (run?.installedUpgrades || []).includes('searchlight');
    const beamPower = stance === 'stealth' ? 0.28 : (stance === 'dominant' || hasSearch) ? 1.6 : 1.0;
    const frontZ = -vehicle.L / 2 - 0.1 + carZ;
    headlight.position.set(carX, vehicle.headY + 0.15, frontZ);
    headlight.target.position.set(carX + Math.sin(yaw) * -30, 0, frontZ - 30);
    headlight.intensity = 240 * beamPower;
    headlight.color.set(hasSearch ? '#d8f0ff' : '#fff0d2');
    beam.position.set(carX, vehicle.headY + 0.15, frontZ);
    beam.rotation.set(-0.06, yaw, 0);
    beamMat.uniforms.uOpacity.value = 0.05 * beamPower * (0.6 + snowAmount * 0.6);
    beamMat.uniforms.uColor.value.set(hasSearch ? '#cfeaff' : '#fff1d6');

    // 尾灯 / 刹车 / 驻车双闪
    const parked = !driving && speedMs < 0.5;
    const hazardOn = parked && Math.floor(time * 1.6) % 2 === 0;
    const brakeBoost = brakeFlash > 0 ? 2.2 : 1;
    const tailIntensity = (parked ? (hazardOn ? 1.6 : 0.35) : 1) * brakeBoost;
    for (const t of vehicle.tails) {
      t.material.emissive.set(parked ? '#ff8a1a' : '#ff2a1a');
      t.material.emissiveIntensity = 3 * tailIntensity;
    }
    if (vehicle.tailUniform) vehicle.tailUniform.value = 2.2 * tailIntensity;
    const rearZ = vehicle.L / 2 + 0.15 + carZ;
    tailGlowLight.position.set(carX, 0.6, rearZ + 0.6);
    tailGlowLight.color.set(parked ? '#ff8a1a' : '#ff2a1a');
    tailGlowLight.intensity = (vehicle.two || vehicle.detail ? 0.35 : 1.1) * tailIntensity;
    if (vehicle.two || vehicle.detail) tailGlowLight.position.set(carX, 0.4, rearZ + 1.4);
    const tailSpread = vehicle.two ? 0 : vehicle.W * 0.4;
    tailGlows.forEach((sp, i) => {
      sp.position.set(carX + (i === 0 ? -1 : 1) * (vehicle.tailX ?? tailSpread), vehicle.tailY ?? (vehicle.two ? 0.85 : vehicle.headY + 0.05), rearZ);
      sp.material.color.set(parked ? '#ff9a2a' : '#ff3020');
      sp.material.opacity = 0.55 * tailIntensity;
      sp.scale.setScalar((vehicle.two ? 0.45 : 1.1) + (brakeFlash > 0 ? 0.5 : 0));
      sp.visible = !(vehicle.two && i === 1);
    });
    // 氮气尾焰
    flame.position.set(carX + (vehicle.two ? 0 : vehicle.W * 0.3), 0.45, rearZ + 0.4);
    flame.material.opacity = boostAmt * (0.7 + Math.random() * 0.3);
    flame.scale.setScalar(1.0 + boostAmt * (1.2 + Math.random() * 0.8));

    // 灯光与雾
    hemi.color.copy(themeCur.hemiSky);
    hemi.groundColor.copy(themeCur.hemiGround);
    hemi.intensity = themeCur.hemiIntensity;
    moon.color.copy(themeCur.moon);
    moon.intensity = themeCur.moonIntensity;
    moon.position.set(carX - 14, 26, 12);
    moon.target.position.set(carX, 0, -4);
    scene.fog.color.copy(themeCur.fog);
    scene.fog.density = themeCur.fogDensity * weatherFog;
    renderer.setClearColor(themeCur.fog);
    groundMat.color.copy(themeCur.ground);
    groundMat.roughness = themeCur.groundRough;
    ground.position.y = themeCur.groundY;
    skyUniforms.uTop.value.copy(themeCur.skyTop);
    skyUniforms.uHorizon.value.copy(themeCur.skyHorizon);
    skyUniforms.uAurora.value = themeCur.aurora * (weather === 'blizzard_spike' ? 0.4 : 1);
    skyUniforms.uRedMoon.value = themeCur.redMoon;
    skyUniforms.uTime.value = time;
    skyUniforms.uHeading.value = heading;
    skylineMat.map = flags.skyline === 'city' ? skylineTex.city : skylineTex.mountain;
    skylineMat.color.copy(themeCur.fog).multiplyScalar(0.55);
    skyline.rotation.y = -heading;
    skylineFar.rotation.y = -heading * 0.7;
    skylineFar.material.color.copy(themeCur.skyHorizon).multiplyScalar(0.7);

    // 路面贴图滚动
    roadMap.offset.y = carS / TILE_LEN;
    roadRough.offset.y = carS / TILE_LEN;
    snowMap.offset.y = carS / 12;
    deck.visible = flags.bridge === 1;

    // 路边物体
    poles.enabled = poleArms.enabled = poleHeads.enabled = flags.poles === 1;
    barriers.enabled = barrierSnow.enabled = flags.barriers === 1;
    rails.enabled = pylons.enabled = flags.bridge === 1;
    lumps.enabled = flags.bridge !== 1;
    trees.enabled = treeTops.enabled = flags.trees === 1;
    buildings.enabled = flags.buildings === 1;
    wrecks.enabled = wreckTops.enabled = wreckSnow.enabled = true;
    stripClearBox = stage.clearBox?.() || null;
    for (const st of strips) updateStrip(st, carS);
    poleHeads.mesh.material.emissive.copy(themeCur.lampColor);
    buildings.mesh.material.emissiveIntensity = 0.6 + Math.sin(time * 0.3) * 0.05;

    // 路灯：光晕、光锥与离车最近的三盏真实灯光
    const lampItems = poles.items;
    const nearLamps = [];
    lampItems.forEach((it, i) => {
      const z = -(it.s - carS);
      const lit = flags.poles === 1 && !it.broken;
      bentPoint(it.x - it.side * 2.5, 8.6, z, tmpB);
      const sp = lampGlows[i];
      sp.visible = lit && z < 10;
      sp.position.copy(tmpB);
      sp.material.color.copy(themeCur.lampColor);
      const cone = lampCones[i];
      cone.visible = lit && z < 10;
      cone.position.copy(tmpB);
      if (lit && z < 6 && z > -140) nearLamps.push({ z, pos: tmpB.clone() });
    });
    lampConeMat.uniforms.uColor.value.copy(themeCur.lampColor);
    lampConeMat.uniforms.uOpacity.value = 0.1 + snowAmount * 0.1;
    nearLamps.sort((a, b) => b.z - a.z);
    lampLights.forEach((pl, i) => {
      const nl = nearLamps[i];
      if (nl) {
        pl.position.copy(nl.pos);
        pl.color.copy(themeCur.lampColor);
        pl.intensity = 60;
      } else {
        pl.intensity = 0;
      }
    });

    // 斜拉索
    pylons.items.forEach((it, i) => {
      const g = cables[i];
      g.visible = flags.bridge === 1;
      if (!g.visible) return;
      const z = -(it.s - carS);
      g.children.forEach((c, kk) => {
        const topY = 30 - kk * 3.5;
        const dzc = (kk + 1) * 9;
        bentPoint(it.x, topY, z, tmpA);
        bentPoint(it.side * (ROAD_HALF + 1.2), 1.0, z - dzc, tmpB);
        const dir = tmpB.clone().sub(tmpA);
        const len = dir.length();
        c.position.copy(tmpA);
        c.scale.set(1, len, 1);
        c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      });
    });

    // 里程牌
    const remainKm = Math.max(0, 1000 - km);
    for (const sign of signs) {
      if (sign.s - carS < -ROAD_BACK) {
        sign.s += 460;
        sign.text = '';
      }
      const shownKm = Math.round(remainKm - (sign.s - carS) / 1000 * 2);
      if (sign.text !== String(shownKm)) { drawSign(sign, shownKm); sign.text = String(shownKm); }
      const z = -(sign.s - carS);
      const x = ROAD_HALF + 2.2;
      sign.board.position.set(x, 4.6, z);
      sign.board.rotation.y = -0.12;
      sign.postL.position.set(x - 1.6, 0, z);
      sign.postR.position.set(x + 1.6, 0, z);
    }
    if (Math.abs(km - lastSignKm) > 50) lastSignKm = km;

    // 方舟灯塔
    beacon.material.uniforms.uOpacity.value = themeCur.beacon * 0.9;
    bentPoint(30, 160, -560, tmpA);
    beacon.position.copy(tmpA);
    beacon.lookAt(camera.position.x, tmpA.y, camera.position.z);

    // 物资：行驶中刷出，开过去即拾取
    const canSpawn = driving && (drive.pickupsCollected || 0) < 2 && (drive.legRemainKm || 0) > 1.5;
    if (canSpawn) {
      pickupCooldown -= dt;
      if (pickupCooldown <= 0 && pickups.length < 1) {
        spawnPickup(carS);
        pickupCooldown = rand(3.5, 5.5);
      }
    }
    for (let i = pickups.length - 1; i >= 0; i--) {
      const p = pickups[i];
      const z = -(p.s - carS);
      p.spin += dt * 1.5;
      p.mesh.position.set(p.x, 0, z);
      p.mesh.rotation.y = p.spin;
      bentPoint(p.x, 1.2, z, tmpA);
      p.glow.position.copy(tmpA);
      p.glow.material.opacity = 0.55 + Math.sin(time * 6) * 0.2;
      bentPoint(p.x, 2.6 + Math.sin(time * 3) * 0.12, z, tmpB);
      p.label.position.copy(tmpB);
      p.label.visible = z > -110 && z < -4;
      const grabHalf = (vehicle.two ? 0.35 : Math.min(vehicle.W / 2, 1.1)) + 0.4;
      // 自动拾取卡生效时：物资经过车旁就被吸过来，不用对准车道
      const near = Math.abs(z) < (vehicle.L / 2 + 0.6) && (drive.autoLoot || Math.abs(p.x - carX) < grabHalf);
      if (near && driving) {
        const scr = project(tmpA.x, tmpA.y, tmpA.z);
        removePickup(p);
        pickups.splice(i, 1);
        for (let n = 0; n < 18; n++) emitSpray(p.x, 0.6, z, rand(-3, 3), rand(1, 4), rand(-2, 4), rand(0.4, 0.9));
        if (hooks.onPickup) hooks.onPickup(p.def, scr);
        continue;
      }
      if (z > 14 || !driving) {
        removePickup(p);
        pickups.splice(i, 1);
      }
    }

    // 障碍：行驶中刷在前方车道上，撞上扣车甲减速，冰面打滑，擦身躲过算一次闪避
    if (driving && (drive.legRemainKm || 0) > 0.6 && drive.hazards !== false) {
      hazardCooldown -= dt * Math.max(0.5, speedMs / 30);
      if (hazardCooldown <= 0) {
        spawnHazard(carS, zoneIdx);
        hazardCooldown = rand(2.1, 3.3) * (zoneIdx >= 3 ? 0.85 : 1);
      }
    }
    const carHalfW = vehicle.two ? 0.35 : Math.min(vehicle.W / 2, 1.2);
    for (let i = hazards.length - 1; i >= 0; i--) {
      const h = hazards[i];
      const z = -(h.s - carS);
      h.mesh.position.set(h.x, 0, z);
      // 警示灯挂在障碍上方：车身挡住正前方时，从车顶上面也能看到哪条车道有东西
      bentPoint(h.x, 3.2, z, tmpA);
      h.glow.position.copy(tmpA);
      // 越近越亮、闪得越快，提醒该打方向了
      const nearK = Math.max(0, Math.min(1, (-z - 7) / 30));
      h.glow.material.opacity = (z < -7 && z > -165) ? Math.min(1, 0.75 + Math.sin(time * (7 + 6 * (1 - nearK))) * 0.25) : 0;
      bentPoint(h.x, 0.5, z, tmpA);
      const gapX = Math.abs(h.x - carX) - (carHalfW + h.def.w / 2);
      const overlapZ = Math.abs(z) < (vehicle.L / 2 + h.def.len / 2);
      if (!h.done && driving && overlapZ && gapX < -0.15) {
        h.done = true;
        const scr = project(tmpA.x, tmpA.y + 0.8, tmpA.z);
        if (h.def.slide) {
          slideTimer = 1.4;
          carVX += (Math.random() < 0.5 ? -1 : 1) * rand(2.5, 4);
          shake = Math.max(shake, 0.25);
        } else {
          slowTimer = 1.1;
          slowMult = h.def.slow;
          shake = Math.max(shake, h.kind === 'drift' ? 0.45 : 0.95);
          carVX += Math.sign(carX - h.x || 1) * 3.5;
          for (let n = 0; n < 26; n++) emitSpray(h.x, 0.7, z, rand(-4, 4), rand(1.5, 5), rand(-1, 5), rand(0.4, 1.0));
        }
        if (hooks.onHazard) hooks.onHazard({ kind: h.kind, label: h.def.label, hit: true }, scr);
      } else if (!h.done && z > vehicle.L / 2 + h.def.len / 2) {
        h.done = true;
        if (driving && hooks.onHazard) hooks.onHazard({ kind: h.kind, label: h.def.label, hit: false, near: gapX < 0.6 }, null);
      }
      if (z > 16 || !driving) {
        removeHazard(h);
        hazards.splice(i, 1);
      }
    }

    // 雪
    const wind = 1.5 + speedMs * 0.05;
    for (let i = 0; i < SNOW_N; i++) {
      const ix = i * 3;
      snowPos[ix] += (snowVel[ix] - wind * 0.4) * dt;
      snowPos[ix + 1] += snowVel[ix + 1] * dt;
      snowPos[ix + 2] += (snowVel[ix + 2] + speedMs) * dt;
      if (snowPos[ix + 1] < box3.yMin || snowPos[ix + 2] > box3.zMax) {
        resetFlake(i, false);
        if (snowPos[ix + 2] > box3.zMax - 1) snowPos[ix + 2] = box3.zMin;
        snowPos[ix + 1] = rand(box3.yMin + 2, box3.yMax);
      }
      if (snowPos[ix] < -box3.x) snowPos[ix] += box3.x * 2;
    }
    snowGeo.attributes.position.needsUpdate = true;
    // 薄雾：贴图横向慢慢漂，车开得越快雾带往后退得越快（用纹理纵向不好表现，就让雾片本身前后循环）
    for (const m of mists) {
      m.material.map.offset.x += dt * m.userData.speed;
      m.position.z += speedMs * dt * 0.9;
      if (m.position.z > -3) m.position.z -= 36;
      m.position.x = camera.position.x * 0.6;
      m.material.opacity = 0.24 * (0.6 + snowAmount * 0.6);
      m.lookAt(camera.position.x, m.position.y, camera.position.z);  // 始终正对镜头，不会看到侧面变成一条线
    }
    snowPoints.position.set(carX * 0.6, 0, 0);
    snowPoints.material.opacity = 0.45 + snowAmount * 0.45;
    snowPoints.material.size = 0.12 + snowAmount * 0.06;

    const streakLen = Math.min(3.5, speedMs * 0.06) * (1 + boostAmt * 0.8);
    for (let i = 0; i < STREAK_N; i++) {
      const sx = i * 3;
      streakSeed[sx + 2] += speedMs * 1.15 * dt;
      streakSeed[sx + 1] -= 1.8 * dt;
      if (streakSeed[sx + 2] > 8 || streakSeed[sx + 1] < 0) {
        streakSeed[sx] = rand(-14, 14);
        streakSeed[sx + 1] = rand(0.5, 9);
        streakSeed[sx + 2] = rand(-60, -20);
      }
      const o = i * 6;
      const x = streakSeed[sx] + carX * 0.5;
      const y = streakSeed[sx + 1];
      const z = streakSeed[sx + 2];
      streakPos[o] = x; streakPos[o + 1] = y; streakPos[o + 2] = z;
      streakPos[o + 3] = x - wind * 0.02; streakPos[o + 4] = y + 0.04; streakPos[o + 5] = z - streakLen;
    }
    streakGeo.attributes.position.needsUpdate = true;
    streakMat.opacity = Math.min(0.55, Math.max(0, (speedMs - 8) / 40)) * (0.6 + snowAmount * 0.6);

    // 车轮扬雪
    if (speedMs > 2) {
      const rate = (offroad > 0.5 ? 3 : 1) * Math.min(1.5, speedMs / 20);
      const nEmit = Math.random() < rate ? (offroad > 0.5 ? 3 : 1) : 0;
      for (let n = 0; n < nEmit; n++) {
        const side = vehicle.two ? 0 : (Math.random() < 0.5 ? -1 : 1) * vehicle.W * 0.4;
        emitSpray(carX + side, 0.2, rearZ - 0.3, rand(-0.6, 0.6) + side * 0.3, rand(0.6, 1.8), speedMs * 0.35 + rand(0, 2), rand(0.5, 1.1));
      }
    }
    if (brakeFlash > 0 && speedMs > 2) {
      for (let n = 0; n < 3; n++) emitSpray(carX + rand(-1, 1), 0.2, rearZ - vehicle.L * 0.4, rand(-2, 2), rand(0.5, 2), rand(1, 4), rand(0.5, 1));
    }
    for (let i = 0; i < SPRAY_N; i++) {
      if (sprayLife[i] <= 0) { sprayAlpha[i] = 0; continue; }
      sprayLife[i] -= dt;
      const ix = i * 3;
      sprayVel[ix + 1] -= 2.5 * dt;
      sprayPos[ix] += sprayVel[ix] * dt;
      sprayPos[ix + 1] = Math.max(0.05, sprayPos[ix + 1] + sprayVel[ix + 1] * dt);
      sprayPos[ix + 2] += sprayVel[ix + 2] * dt;
      sprayAlpha[i] = Math.max(0, Math.min(1, sprayLife[i] * 1.6));
    }
    sprayGeo.attributes.position.needsUpdate = true;
    sprayGeo.attributes.aAlpha.needsUpdate = true;
    sprayMat.uniforms.uScale.value = height * 0.9;

    // 追尾镜头：跟随、看向弯道、速度越快视野越宽
    const trainLen = vehicle.totalLen;
    const nTr = vehicle.trailers.length;
    const camDist = nTr > 0
      ? trainLen - vehicle.L / 2 + 5
      : (vehicle.two ? 3.3 : 2.4 + vehicle.L * 0.62); // 赛车游戏式追尾近景：车宽约占画面四分之一
    const camH = nTr > 0
      ? 3.2 + vehicle.H * 0.9 + nTr * 1.25
      : (vehicle.two ? 1.85 : 1.05 + vehicle.H * 0.6);
    camX = smooth(camX, carX * 0.72, 3.2, dt);
    shake = Math.max(0, shake - dt * 1.4);
    brakeFlash = Math.max(0, brakeFlash - dt);
    ramKick = Math.max(0, ramKick - dt * 2);
    const rumble = speedMs > 1 ? Math.min(0.03, speedMs * 0.0008) : 0;
    const jx = (Math.random() - 0.5) * (rumble + shake * 0.25);
    const jy = (Math.random() - 0.5) * (rumble + shake * 0.2);
    const sideOffset = vehicle.two && nTr === 0 ? 0.55 : nTr > 0 ? 1.4 : 0.35;
    camera.position.set(camX + sideOffset + jx, camH + jy, (nTr > 0 ? 0 : rearZ) + camDist - boostAmt * 0.8 + ramKick * 1.2);
    const lookAhead = (nTr > 0 ? 10 : 16) + speedMs * 0.25;
    bentPoint(carX * 0.85, (vehicle.two ? 1.0 : vehicle.H * 0.45), -lookAhead, tmpA);
    tmpA.x = carX * 0.85 + (tmpA.x - carX * 0.85) * 0.6;
    camera.lookAt(tmpA);
    camera.rotateZ((carVX * -0.006) + (vehicle.two ? vg.rotation.z * 0.15 : 0));
    const fovTarget = 56 + Math.min(1, speedMs / 45) * 9 + boostAmt * 9;
    camFov = smooth(camFov, fovTarget, 2.5, dt);
    camera.fov = camFov;
    camera.updateProjectionMatrix();

    stage.update(dt, time, { carX, speed: speedMs });
    stage.applyCamera(dt);

    chaseFill.position.set(camera.position.x - 0.6, camera.position.y + 0.8, camera.position.z - 0.5);
    chaseFill.intensity = vehicle.detail ? 7 : 3;
    sky.position.copy(camera.position);
    skyline.position.x = camera.position.x; skyline.position.z = camera.position.z;
    skylineFar.position.x = camera.position.x; skylineFar.position.z = camera.position.z;

    renderer.render(scene, camera);
    const cost = performance.now() - tStart;
    perf.frames += 1;
    perf.avgMs = perf.avgMs * 0.95 + cost * 0.05;
    perf.maxMs = Math.max(perf.maxMs * 0.995, cost);
  }

  return {
    canvas,
    setActive(on) {
      active = !!on;
      canvas.style.visibility = active ? 'visible' : 'hidden';
      container.classList.toggle('live-3d', active);
      if (!active) { keyState.left = keyState.right = false; }
    },
    isActive: () => active,
    frame,
    // 手指横向位置（0~1）→ 目标车道位置
    steerToScreenX(nx) {
      steerTarget = Math.max(-SHOULDER_LIMIT, Math.min(SHOULDER_LIMIT, (nx - 0.5) * 2 * (SHOULDER_LIMIT + 0.6)));
    },
    nudge(dir) {
      steerTarget = Math.max(-SHOULDER_LIMIT, Math.min(SHOULDER_LIMIT, steerTarget + dir * 2.3));
    },
    brake() { brakeFlash = 0.9; shake = Math.max(shake, 0.25); },
    ram() { ramKick = 1; shake = Math.max(shake, 0.8); },
    hit() { shake = Math.max(shake, 0.6); },
    clearPickups,
    clearHazards,
    // 屏幕上的油门、刹车按钮：-1 刹车，0 巡航，1 全油门
    setThrottle(v) { throttle = Math.max(-1, Math.min(1, v || 0)); },
    // 读到存档就预加载精模，避免开场先闪一下简模
    preload(runOrId) { const id = typeof runOrId === 'string' ? runOrId : vehicleModelId(runOrId); const p = id ? fetchVehicleModel(id) : null; if (p) p.catch(() => {}); },
    resetForLeg() { pickupCooldown = rand(1.2, 2.2); hazardCooldown = rand(2.2, 3); slowTimer = 0; slideTimer = 0; throttle = 0; steerTarget = 1.7; }, // 发车后先回到右侧车道
    getPaceFactor: () => paceFactor,
    isOffroad: () => offroad > 0.5,
    // 检查页用：拿到场景、镜头和当前车辆，从别的角度看车
    debug: () => ({ scene, camera, renderer, vehicle, hazards, stage }),
    setEncounter(enc) { stage.set(enc); },
    burstEncounter(which, kind) { stage.burst?.(which, kind); },
    projectEncounter(which) { return stage.project(which); },
    preloadEncounter(kinds) { return stage.preload(kinds); },
  };
}
