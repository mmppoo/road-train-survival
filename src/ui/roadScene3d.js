import { weatherMaterial } from './weathering.js?v=136';
import { createDaylight, DAY_ZONE, DAY_SEASON } from './daylight.js?v=136';
import { createMeadow } from './meadow.js?v=136';
import { createFarLand } from './farLand.js?v=136';
import { createVista, VISTA_GLSL } from './vista.js?v=136';
import { createTreeKit } from './trees.js?v=136';
import { createCityKit } from './cityKit.js?v=136';
import { seasonOfDay, seasonBaseTemp } from '../engine/seasons.js?v=136';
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
const BEND_FAR = 220.0;          // 转弯的弯曲按曲线算到车前这么远，再往远沿切线直着走

// ---------- 四季的画面：叠在战区主题上（weight 越大越接近这一季的颜色） ----------
const SEASON_LOOK = {
  spring: { weight: 0.6, skyTop: '#06121a', skyHorizon: '#2a4a46', fog: '#24352f', fogDensity: 0.024, hemiSky: '#86a89c', hemiGround: '#1e2822', moon: '#c2dacb', ground: '#8e9a8c', aurora: 0.05 },
  summer: { weight: 1, skyTop: '#1d0b16', skyHorizon: '#c8561f', fog: '#61331c', fogDensity: 0.011, hemiSky: '#ffb27a', hemiGround: '#3c2416', hemiIntensity: 0.95, moon: '#ffb070', moonIntensity: 1.4, ground: '#9a7550', groundRough: 0.97, aurora: 0, redMoon: 0, lampColor: '#ffd08a' },
  autumn: { weight: 0.8, skyTop: '#120c10', skyHorizon: '#5e3c2a', fog: '#3a2c26', fogDensity: 0.023, hemiSky: '#c49a78', hemiGround: '#241a14', moon: '#e8c39a', ground: '#8a8178', aurora: 0.05 },
};
// 后期调色：每一季的对比、饱和、冷暖、暗角、辉光
const SEASON_GRADE = {
  prep:   { contrast: 1.08, saturation: 0.95, shadowTint: [0.45, 0.49, 0.57], highTint: [0.55, 0.52, 0.48], vignette: 0.42, bloom: 0.55, heat: 0, frost: 0, exposure: 1.08 },
  winter: { contrast: 1.1,  saturation: 0.88, shadowTint: [0.42, 0.48, 0.6],  highTint: [0.52, 0.54, 0.58], vignette: 0.45, bloom: 0.6,  heat: 0, frost: 0, exposure: 1.08 },
  spring: { contrast: 1.06, saturation: 1.0,  shadowTint: [0.44, 0.52, 0.5],  highTint: [0.53, 0.54, 0.5],  vignette: 0.4,  bloom: 0.55, heat: 0, frost: 0, exposure: 1.1 },
  summer: { contrast: 1.12, saturation: 1.18, shadowTint: [0.52, 0.42, 0.42], highTint: [0.64, 0.52, 0.38], vignette: 0.48, bloom: 0.85, heat: 0, frost: 0, exposure: 1.12 },
  autumn: { contrast: 1.08, saturation: 0.95, shadowTint: [0.5, 0.45, 0.43],  highTint: [0.6, 0.52, 0.42],  vignette: 0.45, bloom: 0.6,  heat: 0, frost: 0, exposure: 1.06 },
};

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

// 路的起伏（米）：按沿路的世界坐标算，只有几百米一个的缓坡（上坡、下坡都有），没有短的小坡，车不会颠
function hillY(w) {
  return 9.0 * Math.sin(w / 480 + 1.0) + 3.5 * Math.sin(w / 210 + 2.0);
}
const HILL_GLSL = `float hillY(float w) { return 9.0 * sin(w / 480.0 + 1.0) + 3.5 * sin(w / 210.0 + 2.0); }`;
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
float bendRaw = -bentWorld.z;
float bendDz = clamp( bendRaw, -${BEND_CLAMP.toFixed(1)}, ${BEND_FAR.toFixed(1)} );
float bendEx = max( bendRaw - ${BEND_FAR.toFixed(1)}, 0.0 );   // 再往远：沿切线直着延伸，不再按平方往外甩
bentWorld.x += uBendX * bendDz * bendDz + uBendX3 * bendDz * bendDz * bendDz + ( 2.0 * uBendX * bendDz + 3.0 * uBendX3 * bendDz * bendDz ) * bendEx;
float bendDy = clamp( bendRaw, -${BEND_CLAMP.toFixed(1)}, 60.0 );
bentWorld.y += uBendY * bendDy * bendDy;
bentWorld.y += hillY(uHillS - bentWorld.z) - uHill0;
mvPosition = viewMatrix * bentWorld;
gl_Position = projectionMatrix * mvPosition;
`;
const BEND_WORLDPOS = `
#include <worldpos_vertex>
#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
{
  float wRaw = -worldPosition.z;
  float wdz = clamp( wRaw, -${BEND_CLAMP.toFixed(1)}, ${BEND_FAR.toFixed(1)} );
  float wEx = max( wRaw - ${BEND_FAR.toFixed(1)}, 0.0 );
  worldPosition.x += uBendX * wdz * wdz + uBendX3 * wdz * wdz * wdz + ( 2.0 * uBendX * wdz + 3.0 * uBendX3 * wdz * wdz ) * wEx;
  float wdy = clamp( wRaw, -${BEND_CLAMP.toFixed(1)}, 60.0 );
  worldPosition.y += uBendY * wdy * wdy;
  worldPosition.y += hillY(uHillS - worldPosition.z) - uHill0;
}
#endif
`;

export async function createRoadScene3D(container, hooks = {}) {
  if (!THREE) {
    THREE = await import('../../vendor/three/three.module.min.js');
  }

  const BGU = await import('../../vendor/three/addons/utils/BufferGeometryUtils.js');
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
  // hooks.fullRes：远途画面接入后，原画面也按设备原生像素出图，不再封顶
  renderer.setPixelRatio(hooks.fullRes ? Math.min(window.devicePixelRatio || 1, 3) : Math.min(window.devicePixelRatio || 1, isSmallScreen ? 1.75 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(58, 16 / 9, 0.2, 6000);   // 看得到四公里外的大地和远山
  scene.add(camera);   // 镜头挂进场景，它的子物体才会被画出来
  // 后期：辉光 + 电影感调色 + 暗角（取代原来贴在镜头前的暗角片）；加载失败就直接画
  const postFx = await import('./postFx.js?v=136').then((m) => m.createPostFx(THREE, renderer, scene, camera, { small: isSmallScreen })).catch((e) => { console.warn('画面后期加载失败：', e); return null; });
  camera.position.set(1.5, 3, 7);
  // 路边遭遇舞台（怪物、人物、宝箱、路边摊）：停车后接管镜头
  const { createEncounterStage } = await import('./encounterStage.js?v=136');
  const voxelMod = await import('./voxelCars.js?v=136').catch((e) => { console.warn('像素车模型加载失败：', e); return null; });
  const stage = createEncounterStage(THREE, scene, camera);

  const bendUniforms = { uBendX: { value: 0 }, uBendX3: { value: 0 }, uBendY: { value: 0 }, uHillS: { value: 0 }, uHill0: { value: 0 } };
  const bend = { x: 0, x3: 0, y: 0 };

  function bendify(mat) {
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uBendX = bendUniforms.uBendX;
      shader.uniforms.uBendX3 = bendUniforms.uBendX3;
      shader.uniforms.uBendY = bendUniforms.uBendY;
      shader.uniforms.uHillS = bendUniforms.uHillS;
      shader.uniforms.uHill0 = bendUniforms.uHill0;
      shader.vertexShader = 'uniform float uBendX;\nuniform float uBendX3;\nuniform float uBendY;\nuniform float uHillS;\nuniform float uHill0;\n' + HILL_GLSL + '\n' + shader.vertexShader
        .replace('#include <project_vertex>', BEND_PROJECT)
        .replace('#include <worldpos_vertex>', BEND_WORLDPOS);
    };
    mat.customProgramCacheKey = () => 'roadBend';
    return mat;
  }
  const bentDepthMat = bendify(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }));

  // 某个公路坐标 z 处，路面比车所在处高多少（上坡为正）
  function hillRel(z) { return hillY(bendUniforms.uHillS.value - z) - bendUniforms.uHill0.value; }
  function bentPoint(x, y, z, out) {
    const dz = Math.max(-z, -BEND_CLAMP);
    const raw = -z, dc = Math.min(dz, BEND_FAR), ex = Math.max(raw - BEND_FAR, 0), dy = Math.min(dz, 60);
    out.set(x + bend.x * dc * dc + bend.x3 * dc * dc * dc + (2 * bend.x * dc + 3 * bend.x3 * dc * dc) * ex, y + bend.y * dy * dy + hillRel(z), z);
    return out;
  }
  // 红绿灯路口和过马路的异界之物
  const signal = await import('./trafficSignal.js?v=136')
    .then((m) => m.createTrafficSignal(THREE, { scene, bendify, bentPoint, ROAD_HALF, hooks }))
    .catch((e) => { console.warn('红绿灯模块加载失败：', e); return null; });
  // 招手的人、镜像车（镜像车要连骨骼一起复制，不然会画回原车的位置）
  const SKU = await import('../../vendor/three/addons/utils/SkeletonUtils.js').catch(() => null);
  const horror = await import('./roadHorror.js?v=136')
    .then((m) => m.createRoadHorror(THREE, { scene, bendify, ROAD_HALF, hooks, cloneVehicle: () => (vehicle?.group ? (SKU ? SKU.clone(vehicle.group) : vehicle.group.clone(true)) : null), getSedan: () => ({ body: wreckBodyGeo, top: wreckTopGeo, snow: wreckSnowGeo }) }))
    .catch((e) => { console.warn('公路怪事模块加载失败：', e); return null; });
  // 回合车战：敌人在旁边车道追着车跑，每回合在画面里一来一回
  const chase = await import('./combatChase.js?v=136')
    .then((m) => m.createCombatChase(THREE, { scene, ROAD_HALF }))
    .catch((e) => { console.warn('车战演出模块加载失败：', e); return null; });
  // 白天：蓝天积云、地平线上的方舟城、骑手的红围巾
  const daylight = createDaylight(THREE, { scene, BGU });
  // 路尽头往上卷起来的大地（田野、树林、河湖、小镇）
  const farLand = createFarLand(THREE, { scene, small: isSmallScreen });
  let sigOut = { hold: false, blackout: 0, shake: 0 };
  let sigCam = 0;
  let evPrev = false;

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

  // 平滑噪声（多层叠加），用来画沥青、积雪、冰面的起伏；不用小方块，放大也不会出现马赛克
  function makeFbm(seed = 1) {
    const N = 256;
    const perm = new Float32Array(N * N);
    let st = seed * 9301 + 49297;
    for (let i = 0; i < perm.length; i++) { st = (st * 9301 + 49297) % 233280; perm[i] = st / 233280; }
    const at = (x, y) => perm[((y & (N - 1)) * N) + (x & (N - 1))];
    const vn = (x, y) => {
      const xi = Math.floor(x), yi = Math.floor(y); let xf = x - xi, yf = y - yi;
      xf = xf * xf * (3 - 2 * xf); yf = yf * yf * (3 - 2 * yf);
      const a = at(xi, yi), b = at(xi + 1, yi), c = at(xi, yi + 1), d = at(xi + 1, yi + 1);
      return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
    };
    return (x, y, oct = 4) => { let s = 0, amp = 0.5, f = 1, n = 0; for (let o = 0; o < oct; o++) { s += amp * vn(x * f, y * f); n += amp; amp *= 0.5; f *= 2.03; } return s / n; };
  }
  // 按像素填色：fn(u, v) 返回 [r, g, b]（0~255）
  function paintPixels(g, w, h, fn) {
    const img = g.createImageData(w, h); const d = img.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const c = fn(x / w, y / h, x, y); const i = (y * w + x) * 4;
      d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  }
  const fbmA = makeFbm(7), fbmB = makeFbm(23), fbmC = makeFbm(51);
  const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  // 贴图要能无缝平铺：四角各取一次噪声再按位置混合（横竖都接得上）
  const tileX = (fbm, u, v, sx, sy, oct) => {
    const a = fbm(u * sx, v * sy, oct), b = fbm((u - 1) * sx, v * sy, oct);
    const c = fbm(u * sx, (v - 1) * sy, oct), d = fbm((u - 1) * sx, (v - 1) * sy, oct);
    const top = a + (b - a) * u, bot = c + (d - c) * u;
    return top + (bot - top) * v;
  };

  // 路面：沥青 + 压实积雪 + 湿亮车辙 + 细裂缝 + 被雪半埋的车道线
  const ROAD_TEX_W = 512;
  const ROAD_TEX_H = 1024;
  const laneXs = [0.5]; // 中心双黄线位置（贴图横向 0~1）
  const trackXs = [0.2, 0.32, 0.68, 0.8];
  const roadSnowFieldRaw = (u, v) => {
    const edge = Math.min(u, 1 - u) / 0.5;            // 0 在路边，1 在中间
    const n = tileX(fbmA, u, v, 6, 24, 5);
    const track = trackXs.reduce((m, tx) => Math.max(m, 1 - sstep(0.0, 0.045, Math.abs(u - tx))), 0);
    // 路边积雪厚，中间被车压得薄；车辙处露出沥青
    let snow = sstep(0.55, 0.85, n + (1 - edge) * 0.55) * (1 - track * 0.9);
    snow = Math.max(snow, 1 - sstep(0.04, 0.13, Math.min(u, 1 - u)));
    return { snow, track, n };
  };
  // 积雪分布算一次，路面颜色和粗糙度两张图共用
  const FIELD = { snow: new Float32Array(ROAD_TEX_W * ROAD_TEX_H), track: new Float32Array(ROAD_TEX_W * ROAD_TEX_H), n: new Float32Array(ROAD_TEX_W * ROAD_TEX_H) };
  for (let y = 0; y < ROAD_TEX_H; y++) for (let x = 0; x < ROAD_TEX_W; x++) {
    const f = roadSnowFieldRaw(x / ROAD_TEX_W, y / ROAD_TEX_H); const i = y * ROAD_TEX_W + x;
    FIELD.snow[i] = f.snow; FIELD.track[i] = f.track; FIELD.n[i] = f.n;
  }
  const roadSnowField = (u, v, x, y) => { const i = y * ROAD_TEX_W + x; return { snow: FIELD.snow[i], track: FIELD.track[i], n: FIELD.n[i] }; };
  const roadMap = canvasTexture(ROAD_TEX_W, ROAD_TEX_H, (g, w, h) => {
    const asphaltDark = [38, 41, 46], asphaltLight = [70, 74, 80], snowC = [214, 224, 234], wetC = [22, 25, 30];
    paintPixels(g, w, h, (u, v, x, y) => {
      const { snow, track, n } = roadSnowField(u, v, x, y);
      const grit = tileX(fbmB, u, v, 90, 180, 3);                 // 沥青颗粒
      let c = mixc(asphaltDark, asphaltLight, sstep(0.3, 0.75, grit * 0.7 + n * 0.3));
      c = mixc(c, wetC, track * 0.75);                               // 车辙压出的湿痕
      const snowShade = 0.82 + 0.18 * tileX(fbmC, u, v, 40, 90, 3);
      c = mixc(c, [snowC[0] * snowShade, snowC[1] * snowShade, snowC[2] * snowShade], snow);
      return c;
    });
    // 细裂缝：沥青上的深色折线
    g.strokeStyle = 'rgba(14,16,20,0.26)'; g.lineWidth = 1;
    for (let i = 0; i < 46; i++) {
      let x = Math.random() * w, y = Math.random() * h; g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 7; k++) { x += rand(-14, 14); y += rand(6, 26); g.lineTo(x, y); }
      g.stroke();
    }
    // 中心双黄线：一段段，被雪盖住的地方断开、褪色
    for (const lx of laneXs) {
      for (let y = 0; y < h; y += 128) {
        const fade = 0.45 + 0.4 * fbmA(lx * 6, (y / h) * 24, 3);
        g.fillStyle = `rgba(226,178,64,${fade.toFixed(2)})`;
        g.fillRect(lx * w - 9, y + 10, 6, 70);
        g.fillRect(lx * w + 3, y + 10, 6, 70);
      }
    }
    // 两侧白色边线
    g.fillStyle = 'rgba(236,238,232,0.55)';
    g.fillRect(w * 0.085, 0, 5, h);
    g.fillRect(w * 0.915 - 5, 0, 5, h);
  }, { repeat: true });

  const roadRough = canvasTexture(ROAD_TEX_W, ROAD_TEX_H, (g, w, h) => {
    // 粗糙度：积雪粗（亮），车辙和薄冰光滑（暗），有反光
    paintPixels(g, w, h, (u, v, x, y) => {
      const { snow, track } = roadSnowField(u, v, x, y);
      const ice = sstep(0.62, 0.78, tileX(fbmC, u, v, 5, 14, 4));
      let r = 0.72 + 0.12 * snow;
      r = r * (1 - track * 0.7) * (1 - ice * 0.75);
      const gv = Math.round(Math.max(0.06, Math.min(1, r)) * 255);
      return [gv, gv, gv];
    });
  }, { repeat: true, linear: true });
  roadMap.repeat.set(1, ROAD_LEN / TILE_LEN);
  roadRough.repeat.set(1, ROAD_LEN / TILE_LEN);
  // 干路面（酷暑、秋）：第一次用到时才画，省开局时间
  let roadMapDry = null, roadRoughDry = null;
  function ensureDryRoad() {
    if (roadMapDry) return;
    roadMapDry = canvasTexture(ROAD_TEX_W, ROAD_TEX_H, (g, w, h) => {
      const aDark = [52, 50, 48], aLight = [96, 90, 82], dust = [168, 140, 104];
      paintPixels(g, w, h, (u, v, x, y) => {
        const { snow, track, n } = roadSnowField(u, v, x, y);
        const grit = tileX(fbmB, u, v, 90, 180, 3);
        let c = mixc(aDark, aLight, sstep(0.3, 0.75, grit * 0.7 + n * 0.3));
        c = mixc(c, [30, 28, 26], track * 0.35);                    // 轮胎蹭黑的车辙
        return mixc(c, dust, snow * 0.7);                           // 路边和中间的浮土
      });
      g.strokeStyle = 'rgba(18,14,10,0.5)'; g.lineWidth = 1.4;      // 晒裂的口子
      for (let i = 0; i < 90; i++) {
        let cx = Math.random() * w, cy = Math.random() * h; g.beginPath(); g.moveTo(cx, cy);
        for (let k = 0; k < 8; k++) { cx += rand(-16, 16); cy += rand(4, 22); g.lineTo(cx, cy); }
        g.stroke();
      }
      for (const lx of laneXs) for (let yy = 0; yy < h; yy += 128) {
        g.fillStyle = 'rgba(214,170,70,0.7)'; g.fillRect(lx * w - 9, yy + 10, 6, 70); g.fillRect(lx * w + 3, yy + 10, 6, 70);
      }
      g.fillStyle = 'rgba(226,222,210,0.5)'; g.fillRect(w * 0.085, 0, 5, h); g.fillRect(w * 0.915 - 5, 0, 5, h);
    }, { repeat: true });
    roadRoughDry = canvasTexture(64, 64, (g) => { g.fillStyle = 'rgb(225,225,225)'; g.fillRect(0, 0, 64, 64); }, { repeat: true, linear: true });
    roadMapDry.repeat.copy(roadMap.repeat);
  }
  const vehicleSnowMats = new Set();
  let seasonDry = false;
  // 雪花粒子在不同季节换成：春雨（快、细、蓝）、酷暑浮尘火星（慢、暖）、秋天落灰（灰、慢）
  let particleFall = 1, particleAlpha = 1, particleSize = 1;
  const PARTICLE_LOOK = {
    winter: { color: '#eef4fa', fall: 1, alpha: 1, size: 1 },
    spring: { color: '#a9c6e8', fall: 3.2, alpha: 0.7, size: 0.7 },
    summer: { color: '#ffb070', fall: 0.25, alpha: 0.55, size: 0.55 },
    autumn: { color: '#a39c92', fall: 0.55, alpha: 0.8, size: 0.85 },
  };
  const LUMP_COLOR = { winter: '#e6edf4', spring: '#c3cbc6', summer: '#7d6448', autumn: '#8d857b' };
  const SPRAY_LOOK = { winter: [0.9, 0.94, 0.98, 0.5], spring: [0.62, 0.68, 0.72, 0.45], summer: [0.62, 0.5, 0.38, 0.4], autumn: [0.52, 0.5, 0.47, 0.42] };
  let sandMap = null;
  function ensureSand() {
    if (sandMap) return;
    // 荒原地面：干裂的土和沙，酷暑、秋天替换雪地
    sandMap = canvasTexture(512, 512, (g, w, h) => {
      paintPixels(g, w, h, (u, v) => {
        const big = tileX(fbmA, u, v, 4, 4, 5), ripple = tileX(fbmB, u, v, 16, 40, 3), stone = tileX(fbmC, u, v, 30, 30, 3);
        const k = 0.72 + 0.2 * big + 0.1 * ripple - 0.15 * sstep(0.62, 0.75, stone);
        return [176 * k, 146 * k, 110 * k];
      });
      g.strokeStyle = 'rgba(60,44,30,0.35)'; g.lineWidth = 1.2;
      for (let i = 0; i < 140; i++) { let cx = Math.random() * w, cy = Math.random() * h; g.beginPath(); g.moveTo(cx, cy); for (let k = 0; k < 4; k++) { cx += rand(-18, 18); cy += rand(-18, 18); g.lineTo(cx, cy); } g.stroke(); }
    }, { repeat: true });
    sandMap.repeat.copy(snowMap.repeat);
  }
  let thawMap = null;
  function ensureThaw() {
    if (thawMap) return;
    thawMap = canvasTexture(512, 512, (g, w, h) => {
      const snow = [226, 232, 238], mud = [92, 80, 66], grass = [104, 112, 80];
      paintPixels(g, w, h, (u, v) => {
        const n = tileX(fbmA, u, v, 5, 5, 5), gr = tileX(fbmB, u, v, 18, 18, 3), fine = tileX(fbmC, u, v, 40, 60, 2);
        const melt = sstep(0.46, 0.56, n);                           // 化开的地方
        let c = mixc(mud, grass, sstep(0.4, 0.7, gr));
        c = mixc(c, [c[0] * 0.7, c[1] * 0.72, c[2] * 0.75], sstep(0.55, 0.7, fine)); // 湿泥更深
        return mixc(snow, c, melt);
      });
    }, { repeat: true });
    thawMap.repeat.copy(snowMap.repeat);
  }
  function applySeasonDry() {
    seasonDry = seasonId === 'summer' || seasonId === 'autumn';
    if (seasonDry) { ensureDryRoad(); ensureSand(); }
    if (seasonId === 'spring') ensureThaw();
    groundMat.map = seasonDry ? sandMap : seasonId === 'spring' ? thawMap : snowMap;
    groundMat.needsUpdate = true;
    const sp = SPRAY_LOOK[seasonId] || SPRAY_LOOK.winter;
    sprayMat.uniforms.uColor.value.setRGB(sp[0], sp[1], sp[2]); sprayMat.uniforms.uAlpha.value = sp[3];
    roadMat.map = seasonDry ? roadMapDry : roadMap;
    roadMat.roughnessMap = seasonDry ? roadRoughDry : roadRough;
    roadMat.color.set(seasonId === 'spring' ? '#c9ced4' : '#ffffff');   // 春天路面湿，偏暗
    roadBaseColor.copy(roadMat.color);
    roadMat.needsUpdate = true;
    for (const m of vehicleSnowMats) m.visible = !seasonDry;
    lumps.mesh.material.color.set(LUMP_COLOR[seasonId] || LUMP_COLOR.winter);
    { const lf = LEAF[seasonId] || LEAF.winter; leafU.uLeafDark.value.set(lf[0]); leafU.uLeafLit.value.set(lf[1]); leafU.uSnowOn.value = lf[2]; }
    // 冬天是压雪的冷杉，其他季节是阔叶树（代码建的精细树）
    {
      const k = seasonId === 'winter' ? treeKit.kinds.spruce : treeKit.kinds.broad;
      trees.mesh.geometry = k.wood; treeTops.mesh.geometry = k.leaf;
      treeTops.mesh.material = seasonId === 'winter' ? leafMatSpruce : leafMatBroad;
      treeTops.mesh.customDepthMaterial = seasonId === 'winter' ? leafDepthSpruce : leafDepthBroad;
      treeKit.setSeason(seasonId);
    }
    const MIST = { winter: ['#b8c8da', 1], spring: ['#a7b7b0', 0.9], summer: ['#c4875a', 0.45], autumn: ['#8f8378', 0.8] };
    const mc = MIST[seasonId] || MIST.winter;
    for (const m of mists) { m.material.color.set(mc[0]); m.userData.season = mc[1]; }
    const pl = PARTICLE_LOOK[seasonId] || PARTICLE_LOOK.winter;
    flakeMat.uniforms.uColor.value.set(pl.color);
    particleFall = pl.fall; particleAlpha = pl.alpha; particleSize = pl.size;
  }

  const snowMap = canvasTexture(512, 512, (g, w, h) => {
    // 雪原：大块起伏 + 风吹出的纹理，柔和无颗粒
    paintPixels(g, w, h, (u, v) => {
      const big = tileX(fbmA, u, v, 4, 4, 5);
      const ripple = tileX(fbmB, u, v, 14, 40, 3);
      const k = 0.80 + 0.12 * big + 0.08 * ripple;
      return [228 * k, 236 * k, 244 * k];
    });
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

  // ---------- 天空（渐变 + 极光 + 血月） ----------
  const skyUniforms = {
    uTop: { value: new THREE.Color() },
    uHorizon: { value: new THREE.Color() },
    uFogCol: { value: new THREE.Color() },
    uAurora: { value: 0 },
    uRedMoon: { value: 0 },
    uMoon: { value: 1 },
    uSun: { value: 0 },
    uSunColor: { value: new THREE.Color(1.0, 0.55, 0.25) },
    uTime: { value: 0 },
    uHeading: { value: 0 },
    uDay: { value: 0 },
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
        uniform vec3 uTop; uniform vec3 uHorizon; uniform vec3 uFogCol; uniform float uAurora; uniform float uRedMoon; uniform float uMoon; uniform float uSun; uniform vec3 uSunColor;
        uniform float uTime; uniform float uHeading; uniform float uDay;
        varying vec3 vDir;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise(vec2 p) {
          vec2 i = floor(p); vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
        }
        void main() {
          float h = clamp(vDir.y, -0.2, 1.0);
          vec3 col = mix(uHorizon, uTop, smoothstep(0.0, mix(0.55, 0.3, uDay), h));
          col = mix(col, uFogCol, 1.0 - smoothstep(-0.02, mix(0.16, 0.05, uDay), h));   // 地平线附近融进雾里（白天只融一窄条）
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
          // 月亮：冷白的圆盘 + 环晕，表面有淡淡的斑
          if (uMoon > 0.0) {
            vec3 mDir = normalize(vec3(sin(-0.5 - uHeading) * 0.82, 0.36, -cos(-0.5 - uHeading) * 0.82));
            float md = distance(vDir, mDir);
            float disk = smoothstep(0.052, 0.046, md);
            float spots = noise(vDir.xy * 90.0) * 0.25;
            col += vec3(0.92, 0.96, 1.0) * disk * (1.6 - spots) * uMoon;
            col += vec3(0.45, 0.58, 0.8) * smoothstep(0.45, 0.0, md) * 0.22 * uMoon;
          }
          // 太阳（酷暑）：贴着地平线的一团白热，周围大片橙色
          if (uSun > 0.0) {
            vec3 sDir = normalize(vec3(sin(0.35 - uHeading) * 0.95, 0.14, -cos(0.35 - uHeading) * 0.95));
            float sd = distance(vDir, sDir);
            col += vec3(1.0, 0.95, 0.85) * smoothstep(0.07, 0.055, sd) * 4.0 * uSun;
            col += uSunColor * smoothstep(0.9, 0.0, sd) * 0.9 * uSun;
            col += uSunColor * smoothstep(0.25, 0.0, sd) * 1.2 * uSun;
          }
          // 星点（白天看不见）
          float star = step(0.9965, hash(floor(vDir.xz * 420.0 + vDir.y * 300.0)));
          col += star * smoothstep(0.15, 0.5, h) * 0.5 * (1.0 - uDay);
          // 白天：太阳在身后偏左高处，那一侧的天更亮更暖；地平线一圈发白的光
          if (uDay > 0.0) {
            col = mix(col, vec3(0.08, 0.17, 0.78), smoothstep(0.18, 0.75, h) * uDay * 0.75);   // 天顶的浓群青
            vec3 sunD = normalize(vec3(-0.45, 0.62, 0.64));
            float g = max(0.0, dot(vDir, sunD));
            col += vec3(1.0, 0.93, 0.8) * (pow(g, 6.0) * 0.32 + pow(g, 40.0) * 0.5) * uDay;
            col += vec3(1.0, 0.98, 0.94) * (1.0 - smoothstep(0.0, 0.22, abs(h))) * 0.12 * uDay;
          }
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
  // 一张阴影图盖住车前车后几十米：路灯、护栏、楼、草、骑手的影子都落在地上
  moon.shadow.mapSize.set(2048, 2048);
  moon.shadow.camera.left = -30; moon.shadow.camera.right = 30;
  moon.shadow.camera.top = 30; moon.shadow.camera.bottom = -30;
  moon.shadow.camera.near = 1; moon.shadow.camera.far = 140;
  moon.shadow.camera.updateProjectionMatrix();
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
    const pl = new THREE.PointLight('#ffb066', 0, 0, 2);   // 不设截止距离：光池边缘自然变暗，不会出现一圈硬边的「光盘」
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
  const roadBaseColor = new THREE.Color('#ffffff');
  // 白天的路面：晒褪色的浅色旧路（冬天是压实的雪路），保留裂缝和标线的明暗，不再是一大片黑沥青
  const roadBleach = { uBleach: { value: 0 }, uBleachCol: { value: new THREE.Color('#d8cdb4') }, uVerge: { value: new THREE.Color('#4f8a2a') }, uVergeOn: { value: 1 }, uRoadScroll: null };
  {
    const prev = roadMat.onBeforeCompile;
    roadMat.onBeforeCompile = (sh, r) => {
      prev(sh, r);
      Object.assign(sh.uniforms, roadBleach, { uRoadScroll: groundScroll });
      sh.vertexShader = 'varying vec2 vRoadP; uniform float uRoadScroll;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRoadP = vec2(position.x, -position.z - uRoadScroll);');
      sh.fragmentShader = 'uniform float uBleach, uVergeOn; uniform vec3 uBleachCol, uVerge; varying vec2 vRoadP;\n'
        + 'float rvH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }\n'
        + 'float rvN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(rvH(i), rvH(i + vec2(1, 0)), f.x), mix(rvH(i + vec2(0, 1)), rvH(i + vec2(1, 1)), f.x), f.y); }\n'
        + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        float rl = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
        vec3 bleached = uBleachCol * (0.62 + 0.9 * rl);
        bleached = mix(bleached, diffuseColor.rgb * 1.6, smoothstep(0.45, 0.7, max(diffuseColor.r, diffuseColor.g) - diffuseColor.b + rl * 0.3) * 0.6);   // 黄色标线留着
        diffuseColor.rgb = mix(diffuseColor.rgb, bleached, uBleach);
        // 路两边被草 / 雪吞掉：边沿参差不齐；左右两条车道（±2.3 米，障碍和补给都放在那）保持干净
        float vn = rvN(vRoadP * vec2(0.9, 0.35)) * 0.9 + rvN(vRoadP * vec2(3.0, 1.4)) * 0.35;
        float verge = smoothstep(2.75, 3.3, abs(vRoadP.x) + (vn - 0.6) * 0.8) * uVergeOn;
        vec3 vc = uVerge * (0.82 + 0.3 * rvN(vRoadP * 1.7));
        diffuseColor.rgb = mix(diffuseColor.rgb, vc, verge);`);
    };
    const pk = roadMat.customProgramCacheKey?.bind(roadMat);
    roadMat.customProgramCacheKey = () => (pk ? pk() : '') + '|bleach';
  }
  let horrorIndoor = false;   // 正在隧道里
  const ROAD_BLEACH = { winter: '#cfd0e6', spring: '#a29e98', summer: '#b8ab92', autumn: '#ab9a80' };
  road.receiveShadow = true;
  scene.add(road);

  // 地面起伏（草地也用同一个函数，让草根正好长在地面上）
  const GROUND_GLSL = `uniform float uScroll; uniform float uDrift;
        float gdHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float gdNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(gdHash(i), gdHash(i + vec2(1, 0)), f.x), mix(gdHash(i + vec2(0, 1)), gdHash(i + vec2(1, 1)), f.x), f.y); }
        ${VISTA_GLSL}
        float gdH(float x, float z) {
          // 沿路的世界坐标（uScroll = -carS）：起伏钉在地上，车开过去它往后退
          return vistaH(vec2(x, -z - uScroll)) * uDrift;
        }
`;
  const groundGeo = new THREE.PlaneGeometry(520, ROAD_LEN, 96, 120);
  groundGeo.rotateX(-Math.PI / 2);
  groundGeo.translate(0, 0, -(ROAD_LEN / 2 - ROAD_BACK));
  const groundMat = bendify(new THREE.MeshStandardMaterial({ map: snowMap, roughness: 0.92, metalness: 0, color: '#c9d6e2' }));
  const groundScroll = { value: 0 }, groundDrift = { value: 1 };
  {
    const prev = groundMat.onBeforeCompile;
    groundMat.onBeforeCompile = (sh, r) => {
      prev(sh, r);
      sh.uniforms.uScroll = groundScroll; sh.uniforms.uDrift = groundDrift;
      sh.vertexShader = GROUND_GLSL + `
      ` + sh.vertexShader
        .replace('#include <beginnormal_vertex>', `
          float gdE = 0.6;
          float gdC = gdH(position.x, position.z);
          vec3 objectNormal = normalize(vec3(gdC - gdH(position.x + gdE, position.z), gdE, gdC - gdH(position.x, position.z + gdE)));
        `)
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed.y += gdC;');
    };
    groundMat.customProgramCacheKey = () => 'roadBendGround';
  }
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.position.y = -0.05;
  ground.receiveShadow = true;
  scene.add(ground);
  // 天地：天空、远山、铺到天边的大地（照复刻页面的做法）；旧的地面、远方大地、天空球、天际线都不再画
  const vista = createVista(THREE, { scene, bendify, groundUniforms: { uScroll: groundScroll, uDrift: groundDrift }, small: isSmallScreen });
  ground.visible = false;
  // 公路两边的草地（冬天是结霜的芒草和冰晶）
  const meadow = createMeadow(THREE, { scene, bendify, groundGLSL: GROUND_GLSL, groundUniforms: { uScroll: groundScroll, uDrift: groundDrift }, ROAD_HALF, small: isSmallScreen });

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
  // 路灯：底座 + 锥形圆杆（中间一道接缝箍）+ 顺滑弯过去的灯臂 + 圆润的灯头
  const poleGeo = (() => {
    const base = new THREE.CylinderGeometry(0.24, 0.28, 0.5, 16); base.translate(0, 0.25, 0);
    const shaft = new THREE.CylinderGeometry(0.075, 0.13, 8.2, 16); shaft.translate(0, 4.5, 0);
    const ring = new THREE.CylinderGeometry(0.14, 0.14, 0.12, 16); ring.translate(0, 3.2, 0);
    const parts = [base, shaft, ring].map((g) => { g.deleteAttribute('uv'); return g.toNonIndexed(); });
    return BGU.mergeGeometries(parts);
  })();
  const armGeo = (() => {
    const curve = new THREE.CubicBezierCurve3(new THREE.Vector3(0, 8.5, 0), new THREE.Vector3(0, 9.4, 0), new THREE.Vector3(-1.0, 9.35, 0), new THREE.Vector3(-2.4, 9.05, 0));
    const g = new THREE.TubeGeometry(curve, 20, 0.06, 10, false);
    g.deleteAttribute('uv');
    return g;
  })();
  const headGeo = (() => {
    const g = new THREE.SphereGeometry(0.34, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2);
    g.scale(1.25, 0.42, 0.7); g.rotateX(Math.PI); g.translate(-2.5, 9.12, 0);
    const shell = new THREE.SphereGeometry(0.35, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2);
    shell.scale(1.27, 0.45, 0.72); shell.translate(-2.5, 9.1, 0);
    return BGU.mergeGeometries([g, shell].map((x) => { x.deleteAttribute('uv'); return x.toNonIndexed(); }));
  })();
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
  // 新泽西型水泥隔离墩：底宽顶窄的断面，不再是方盒子
  const barrierGeo = (() => {
    const sh = new THREE.Shape();
    sh.moveTo(-0.3, 0); sh.lineTo(0.3, 0); sh.lineTo(0.3, 0.08); sh.lineTo(0.15, 0.3);
    sh.lineTo(0.11, 0.84); sh.quadraticCurveTo(0, 0.9, -0.11, 0.84); sh.lineTo(-0.15, 0.3); sh.lineTo(-0.3, 0.08); sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: 5.62, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.02, bevelSegments: 2, steps: 1, curveSegments: 4 });
    g.translate(0, 0, -2.81);
    g.computeVertexNormals();
    return g;
  })();
  const placeBarrier = (it) => {
    it.side = it.idx % 2 === 0 ? 1 : -1;
    it.x = it.side * (ROAD_HALF + 0.35);
    it.sy = rand(0.95, 1.05);
    it.rot = rand(-0.04, 0.04);
  };
  const barriers = makeStrip({ geo: barrierGeo, mat: new THREE.MeshStandardMaterial({ color: '#8a8f96', roughness: 0.9 }), count: 76, spacing: 3.0, place: placeBarrier, wear: { grime: 0.55, rust: 0.25, scale: 2.6 } });
  // 隔离墩顶上的积雪
  // 墩顶积雪：圆鼓鼓的一条，两头收口
  const barrierSnowGeo = new THREE.CapsuleGeometry(0.13, 5.3, 4, 10);
  barrierSnowGeo.rotateX(Math.PI / 2);
  barrierSnowGeo.scale(1.15, 0.6, 1);
  barrierSnowGeo.translate(0, 0.9, 0);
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
  // 雪堆：不规则的球面（顶点按噪声起伏），迎风面陡、背风面缓，有明暗不再是一块白饼
  const lumpGeo = (() => {
    const g = new THREE.IcosahedronGeometry(1, 3);
    const pos = g.attributes.position; const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const n = fbmA(v.x * 1.3 + 3, v.z * 1.3 + v.y * 0.7, 3) - 0.5;
      const lean = v.x > 0 ? 1.0 : 0.82;                       // 一侧被风削得陡一些
      v.multiplyScalar(1 + n * 0.45);
      v.x *= lean;
      if (v.y < 0) v.y *= 0.25;                                // 底部压平贴地
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals();
    return g;
  })();
  const placeLump = (it) => {
    it.side = Math.random() < 0.5 ? -1 : 1;
    it.x = it.side * rand(ROAD_HALF + 1.6, ROAD_HALF + 6);
    const s = rand(0.8, 2.0);
    it.sx = s * rand(1.0, 1.8); it.sy = s * rand(0.55, 0.9); it.sz = s * rand(1.4, 3.0);
    it.y = -0.35;
    it.rot = rand(0, Math.PI);
  };
  const lumps = makeStrip({ geo: lumpGeo, mat: new THREE.MeshStandardMaterial({ color: '#dfe7ef', roughness: 0.82 }), count: 70, spacing: 6.5, place: placeLump });

  // 枯树（荒原 / 血雾区）
  const trunkGeo = new THREE.CylinderGeometry(0.12, 0.3, 7, 5);
  trunkGeo.translate(0, 3.5, 0);
  // 冷杉：三层错开的锥形枝叶，每层上沿压着一圈雪（顶点色：深绿 / 雪白）
  const branchGeo = (() => {
    const parts = [];
    const tiers = [[2.2, 3.0, 2.6], [1.7, 2.6, 4.4], [1.1, 2.3, 6.1], [0.55, 1.6, 7.5]];
    tiers.forEach(([r, h, y], i) => {
      const cone = new THREE.ConeGeometry(r, h, 9, 2);
      const pos = cone.attributes.position;
      // 枝叶下沿不齐：径向抖一抖
      for (let k = 0; k < pos.count; k++) {
        const px = pos.getX(k), pz = pos.getZ(k), py = pos.getY(k);
        const a = Math.atan2(pz, px), j = 1 + 0.12 * Math.sin(a * 5 + i * 1.7) + 0.06 * Math.sin(a * 11 + i);
        if (py < h / 2 - 0.01) { pos.setX(k, px * j); pos.setZ(k, pz * j); pos.setY(k, py - (j - 1) * 0.6); }
      }
      cone.rotateY(i * 0.7);
      cone.translate(0, y, 0);
      const col = new Float32Array(pos.count * 3);
      for (let k = 0; k < pos.count; k++) {
        const yy = pos.getY(k) - y;               // 本层内的高度
        const snow = yy > h * 0.05 ? 0.85 : yy > -h * 0.2 ? 0.35 : 0;
        const g = [0.11, 0.17, 0.14], w = [0.88, 0.92, 0.96];
        col[k * 3] = g[0] + (w[0] - g[0]) * snow; col[k * 3 + 1] = g[1] + (w[1] - g[1]) * snow; col[k * 3 + 2] = g[2] + (w[2] - g[2]) * snow;
      }
      cone.setAttribute('color', new THREE.BufferAttribute(col, 3));
      parts.push(cone.toNonIndexed());
    });
    const merged = BGU.mergeGeometries(parts.map((g) => { g.deleteAttribute('uv'); return g; }));
    merged.computeVertexNormals();
    return merged;
  })();
  // 阔叶树冠（春夏秋用）：七八团不规则的叶簇堆成一棵圆蓬蓬的树，朝上的面亮、底下暗
  const leafyGeo = (() => {
    const parts = [];
    const blobs = [[0, 5.6, 0, 2.3], [1.5, 5.0, 0.4, 1.6], [-1.4, 5.2, -0.3, 1.7], [0.3, 4.6, 1.5, 1.5], [-0.4, 4.8, -1.5, 1.5], [0.6, 7.0, -0.2, 1.6], [-0.7, 6.8, 0.6, 1.4], [0, 3.9, 0, 1.4]];
    blobs.forEach(([x, y, z, r], i) => {
      const g = new THREE.IcosahedronGeometry(r, 1);
      const pos = g.attributes.position;
      for (let k = 0; k < pos.count; k++) {
        const px = pos.getX(k), py = pos.getY(k), pz = pos.getZ(k);
        const j = 1 + 0.16 * Math.sin(px * 3.1 + i) * Math.cos(pz * 2.7 - i) + 0.08 * Math.sin(py * 5.3 + i * 2);
        pos.setXYZ(k, px * j, py * j * 0.92, pz * j);
      }
      g.translate(x, y, z);
      g.computeVertexNormals();
      const n = g.attributes.normal, col = new Float32Array(pos.count * 3);
      for (let k = 0; k < pos.count; k++) {
        const up = Math.max(0, n.getY(k)) * 0.75 + Math.max(0, -n.getX(k) * 0.4 + n.getZ(k) * 0.3);
        const v = 0.14 + 0.8 * Math.min(1, up);
        col[k * 3] = v; col[k * 3 + 1] = v; col[k * 3 + 2] = v;
      }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      g.deleteAttribute('uv');
      parts.push(g.index ? g.toNonIndexed() : g);
    });
    const merged = BGU.mergeGeometries(parts);
    merged.computeVertexNormals();
    return merged;
  })();
  const placeTree = (it) => {
    it.side = Math.random() < 0.5 ? -1 : 1;
    // 近处稀、远处密：大多数树在路肩外 6～30 米，形成一道林带
    it.x = it.side * (ROAD_HALF + 6 + Math.pow(Math.random(), 0.7) * 34);
    const s = rand(0.8, 1.7);
    it.sx = s; it.sy = s * rand(0.92, 1.1); it.sz = s;
    it.rot = rand(0, Math.PI * 2);
  };
  const trees = makeStrip({ geo: trunkGeo, mat: new THREE.MeshStandardMaterial({ color: '#2b2622', roughness: 1 }), count: 90, spacing: 5, place: placeTree });
  const treeTops = makeStrip({ geo: branchGeo, mat: new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.95 }), count: 90, spacing: 5, place: placeTree, castShadow: false });
  treeTops.items = trees.items;
  // 树冠颜色跟季节走：冬天压雪，其他季节雪的部分换成向阳的亮绿 / 金黄（不然春夏也顶着雪）
  const leafU = { uSnowOn: { value: 1 }, uLeafDark: { value: new THREE.Color('#1f4a2a') }, uLeafLit: { value: new THREE.Color('#5a9a38') } };
  {
    const m = treeTops.mesh.material, prev = m.onBeforeCompile;
    m.onBeforeCompile = (sh, r) => {
      prev?.(sh, r);
      Object.assign(sh.uniforms, leafU);
      sh.fragmentShader = 'uniform float uSnowOn; uniform vec3 uLeafDark, uLeafLit;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        float snowK = smoothstep(0.35, 0.8, dot(diffuseColor.rgb, vec3(0.333)));
        vec3 leaf = mix(uLeafDark, uLeafLit, snowK);
        diffuseColor.rgb = mix(leaf, mix(uLeafDark, vec3(0.93, 0.95, 1.0), snowK), uSnowOn);`);
    };
    const pk = m.customProgramCacheKey?.bind(m);
    m.customProgramCacheKey = () => (pk ? pk() : '') + '|leaf';
  }
  // 换成精细的树：弯曲的主干、分叉的枝、一团团叶簇（冬天是冷杉），随风摆，影子按叶片的形状落地
  const treeKit = createTreeKit(THREE, { BGU, bendify, small: isSmallScreen, groundGLSL: GROUND_GLSL, groundUniforms: { uScroll: groundScroll, uDrift: groundDrift } });
  const leafMatBroad = treeKit.leafMat(treeKit.kinds.broad.tex), leafMatSpruce = treeKit.leafMat(treeKit.kinds.spruce.tex);
  const leafDepthBroad = treeKit.leafDepth(treeKit.kinds.broad.tex), leafDepthSpruce = treeKit.leafDepth(treeKit.kinds.spruce.tex);
  trees.mesh.geometry = treeKit.kinds.broad.wood; trees.mesh.material = treeKit.woodMat(); trees.mesh.customDepthMaterial = treeKit.woodDepth();
  treeTops.mesh.geometry = treeKit.kinds.broad.leaf; treeTops.mesh.material = leafMatBroad; treeTops.mesh.customDepthMaterial = leafDepthBroad;
  treeTops.mesh.castShadow = true;
  const LEAF = { winter: ['#1d4a3e', '#1d4a3e', 1], spring: ['#1f5a22', '#6cb03a', 0], summer: ['#245a1c', '#8ab83a', 0], autumn: ['#7a3a1a', '#e0902e', 0] };

  // 城市废墟楼群
  // 板楼：一个方体；塔楼：下部方体 + 收进去的顶部（都按 1×1×1 建，实例里再拉伸）
  const buildingGeo = new THREE.BoxGeometry(1, 1, 1);
  buildingGeo.translate(0, 0.5, 0);
  const towerGeo = (() => {
    const lo = new THREE.BoxGeometry(1, 0.78, 1); lo.translate(0, 0.39, 0);
    const hi = new THREE.BoxGeometry(0.7, 0.22, 0.62); hi.translate(0.08, 0.89, -0.05);
    const cap = new THREE.BoxGeometry(0.24, 0.05, 0.24); cap.translate(-0.2, 1.025, 0.15);   // 屋顶水箱间
    return BGU.mergeGeometries([lo, hi, cap]);
  })();
  const placeBuilding = (it) => {
    it.side = Math.random() < 0.5 ? -1 : 1;
    it.x = it.side * rand(ROAD_HALF + 22, ROAD_HALF + 90);
    it.sx = rand(12, 28); it.sy = rand(18, 78); it.sz = rand(12, 28);
    it.y = -12;
    it.rot = rand(-0.25, 0.25);
  };
  // 立面着色器：窗格按米算（层高 3.3、开间 2.7），不随楼的拉伸变形；少数窗还亮着；屋顶面盖雪
  function facadeShader(mat) {
    const prev = mat.onBeforeCompile;
    mat.onBeforeCompile = (sh, r) => {
      prev?.call(mat, sh, r);
      sh.uniforms.uWinLit = winLitU;
      sh.uniforms.uSnowRoof = snowRoofU;
      sh.uniforms.uFacKey = facKeyU;
      sh.uniforms.uSkyRef = skyRefU;
      sh.vertexShader = 'varying vec3 vFac; varying vec3 vFacN; varying float vSeed; varying vec3 vFacV;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vec3 iS = vec3(1.0);
        vFacV = vec3(0.0, 0.0, 1.0);
        #ifdef USE_INSTANCING
          iS = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
          vSeed = floor(instanceMatrix[3].x * 1.7) + floor(iS.y);
          mat3 iR = mat3(instanceMatrix[0].xyz / iS.x, instanceMatrix[1].xyz / iS.y, instanceMatrix[2].xyz / iS.z);
          vec4 iW = modelMatrix * instanceMatrix * vec4(position, 1.0);
          vFacV = transpose(iR) * (cameraPosition - iW.xyz);     // 楼自己坐标里，从这一点指向镜头（米）
        #else
          vSeed = 0.0;
        #endif
        vFac = position * iS; vFacN = normal;`);
      sh.fragmentShader = `varying vec3 vFac; varying vec3 vFacN; varying float vSeed; varying vec3 vFacV; uniform float uWinLit; uniform float uSnowRoof; uniform float uFacKey; uniform vec3 uSkyRef;
        float fHash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
        float fNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(fHash(vec3(i, 1.0)), fHash(vec3(i + vec2(1, 0), 1.0)), f.x), mix(fHash(vec3(i + vec2(0, 1), 1.0)), fHash(vec3(i + vec2(1, 1), 1.0)), f.x), f.y); }
      ` + sh.fragmentShader
        .replace('#include <map_fragment>', `#include <map_fragment>
          bool roof = vFacN.y > 0.5;
          bool sideX = abs(vFacN.x) > 0.5;
          float hz = sideX ? vFac.z * sign(vFacN.x) : -vFac.x * sign(vFacN.z);
          float kind = fHash(vec3(vSeed, 3.0, 1.0));            // 0~0.45 浅色板楼，0.45~0.78 砖楼，0.78~1 玻璃幕墙
          bool glassT = kind > 0.78;
          vec2 cs = glassT ? vec2(1.6, 3.6) : vec2(2.9, 3.2);
          vec2 cell = vec2(hz / cs.x, vFac.y / cs.y);
          vec2 cf = fract(cell); vec2 cid = floor(cell);
          vec2 wl = glassT ? vec2(0.04, 0.96) : vec2(0.22, 0.78);
          vec2 wv = glassT ? vec2(0.1, 0.94) : vec2(0.28, 0.8);
          float win = step(wl.x, cf.x) * step(cf.x, wl.y) * step(wv.x, cf.y) * step(cf.y, wv.y) * (roof ? 0.0 : 1.0) * step(3.5, vFac.y + 12.0);
          // 外墙
          float grime = fNoise(vec2(hz * 0.15, vFac.y * 0.08) + vSeed) * 0.5 + fNoise(vec2(hz * 0.9, vFac.y * 0.3)) * 0.25;
          vec3 panel = mix(vec3(0.70, 0.67, 0.62), vec3(0.84, 0.82, 0.78), fHash(vec3(vSeed, 5.0, 2.0)));
          vec2 bk = vec2(hz / 0.25 + floor(vFac.y / 0.085) * 0.5, vFac.y / 0.085);
          float brickL = step(0.08, fract(bk.x)) * step(0.14, fract(bk.y));
          vec3 brick = mix(vec3(0.42, 0.22, 0.16), vec3(0.58, 0.33, 0.24), fHash(vec3(floor(bk), vSeed))) * mix(0.72, 1.0, brickL);
          vec3 curtain = vec3(0.30, 0.34, 0.40);
          vec3 wallCol = glassT ? curtain : kind > 0.45 ? brick : panel;
          wallCol *= 0.8 + 0.3 * grime;
          wallCol *= 1.0 - 0.16 * smoothstep(0.6, 0.9, fNoise(vec2(hz * 1.3, vFac.y * 0.02 + vSeed)));   // 雪水顺墙淌下的竖条
          // 楼板线和窗框
          float slab = (1.0 - step(0.07, cf.y)) * (roof ? 0.0 : 1.0) * (glassT ? 0.6 : 1.0);
          wallCol = mix(wallCol, wallCol * 0.72, slab);
          float frameW = (step(wl.x - 0.035, cf.x) * step(cf.x, wl.y + 0.035) * step(wv.x - 0.035, cf.y) * step(cf.y, wv.y + 0.035)) * (1.0 - win) * (roof ? 0.0 : 1.0);
          wallCol = mix(wallCol, vec3(0.86, 0.85, 0.82), frameW * (glassT ? 0.0 : 0.7));
          // 窗里：一间间屋子（按视线射进一个 3 米深的盒子，看得到墙、地板、天花板）
          vec3 Vd = normalize(vFacV);
          vec3 uAx = sideX ? vec3(0.0, 0.0, sign(vFacN.x)) : vec3(-sign(vFacN.z), 0.0, 0.0);
          vec3 nO = normalize(vFacN);
          vec3 rd = vec3(dot(-Vd, uAx), -Vd.y, dot(Vd, nO));
          rd.z = max(rd.z, 0.05);
          vec2 wsz = vec2((wl.y - wl.x) * cs.x, (wv.y - wv.x) * cs.y);
          vec3 ro = vec3((cf.x - wl.x) * cs.x, (cf.y - wv.x) * cs.y, 0.0);
          float D = 3.2;
          vec3 bmax = vec3(wsz.x + 0.6, wsz.y + 0.5, D), bmin = vec3(-0.6, -0.4, 0.0);
          vec3 tA = (bmin - ro) / rd, tB = (bmax - ro) / rd;
          vec3 tF = max(tA, tB);
          float tHit = min(min(tF.x, tF.y), tF.z);
          vec3 hp = ro + rd * tHit;
          float rs = fHash(vec3(cid, vSeed + 4.0));
          vec3 wallIn = mix(vec3(0.62, 0.55, 0.46), vec3(0.72, 0.70, 0.66), rs);
          vec3 room = tHit == tF.z ? wallIn * 0.75 : tHit == tF.x ? wallIn * 0.9 : (rd.y < 0.0 ? vec3(0.32, 0.26, 0.2) : wallIn * 1.05);
          room *= mix(1.0, 0.45, hp.z / D);                                 // 越往屋里越暗
          room *= step(0.12, fHash(vec3(cid, vSeed + 8.0))) * 0.9 + 0.1;    // 有的窗是黑的（没人、窗帘拉着）
          float broken = step(0.93, fHash(vec3(cid, vSeed + 13.0)));          // 碎掉的窗：看得见屋里更深的黑
          // 玻璃：屋里的样子 + 斜着看时反射天色
          float fres = pow(1.0 - clamp(rd.z, 0.0, 1.0), 3.0) * (1.0 - broken);
          vec3 glassCol = mix(room * 0.55, uSkyRef * 0.9, clamp(fres * 0.85 + (glassT ? 0.35 : 0.12), 0.0, 1.0));
          vec3 col = mix(wallCol, glassCol, win);
          // 积雪：窗台、楼板外沿、屋顶
          float sill = step(wv.y, cf.y) * step(cf.y, wv.y + 0.06) * step(wl.x - 0.03, cf.x) * step(cf.x, wl.y + 0.03) * (roof ? 0.0 : 1.0);
          float ledge = (1.0 - step(0.035, cf.y)) * (roof ? 0.0 : 1.0) * (glassT ? 0.3 : 0.6);
          col = mix(col, vec3(0.9, 0.93, 0.98), (sill * 0.85 + ledge) * uSnowRoof);
          if (roof) col = mix(vec3(0.34, 0.34, 0.36), vec3(0.9, 0.93, 0.98), uSnowRoof);
          diffuseColor.rgb = col;
          float lit = step(fHash(vec3(cid, vSeed)), uWinLit * (0.5 + fHash(vec3(cid.y, vSeed, 7.0))));
          vec3 litCol = mix(vec3(1.0, 0.62, 0.3), vec3(1.0, 0.86, 0.62), fHash(vec3(cid, 9.0)));
          litCol = mix(litCol, vec3(0.55, 0.75, 1.0), step(0.93, fHash(vec3(cid, 5.0))));
          vec3 winGlow = litCol * lit * win * (1.0 - broken) * mix(0.5, 1.0, room.r);`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          totalEmissiveRadiance = winGlow * 1.3;
          // 白天窗玻璃的反光和屋里的颜色不靠太阳照，自己带一点
          totalEmissiveRadiance += (glassCol - room * 0.3) * win * 0.35 * uFacKey;
          // 楼专用的主光（照复刻白城）：朝太阳的面亮，背光面靠天光染成蓝紫
          vec3 fWN = normalize(inverseTransformDirection(normal, viewMatrix));
          totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.95, 0.88) * max(dot(fWN, normalize(vec3(0.5, 0.62, 0.6))), 0.0) * 0.45 * uFacKey * (1.0 - win);`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
          roughnessFactor = mix(roughnessFactor, 0.12, win);`)
        .replace('#include <fog_fragment>', `#include <fog_fragment>
          #ifdef USE_FOG
            gl_FragColor.rgb += winGlow * 0.6 * (1.0 - fogFactor * 0.5);   // 灯光能穿透风雪：远处的窗也隐约亮着
          #endif`);
    };
    const prevKey = mat.customProgramCacheKey?.bind(mat);
    mat.customProgramCacheKey = () => (prevKey ? prevKey() : '') + '|facade2';
    mat.needsUpdate = true;
  }
  const winLitU = { value: 0.22 }, snowRoofU = { value: 1 }, facKeyU = { value: 1 }, skyRefU = { value: new THREE.Color('#9fb6f2') };
  const bldMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, emissive: '#ffffff' });
  const buildings = makeStrip({ geo: buildingGeo, mat: bldMat, count: 14, spacing: 44, place: placeBuilding, castShadow: false });
  facadeShader(buildings.mesh.material);
  const towers = makeStrip({ geo: towerGeo, mat: bldMat.clone(), count: 12, spacing: 52, place: placeBuilding, castShadow: false });
  facadeShader(towers.mesh.material);
  // 新的楼（照复刻白城的做法用几何体搭细节）：板楼、点式高层、办公楼、老砖楼，各一组循环复用
  const cityKit = createCityKit(THREE, { BGU, bendify });
  const placeCity = (it) => {
    it.side = Math.random() < 0.5 ? -1 : 1;
    it.x = it.side * rand(ROAD_HALF + 26, ROAD_HALF + 95);
    const k = rand(0.85, 1.12);
    it.sx = it.sy = it.sz = k;
    it.y = -3;                                   // 楼脚埋进地里一点（路两边的地有起伏）
    it.rot = (Math.random() < 0.7 ? it.side * Math.PI / 2 : 0) + rand(-0.12, 0.12);   // 多数长边朝着路
  };
  const cityStrips = [];
  for (const [kind, count, spacing] of [['slab', 6, 70], ['tower', 5, 95], ['office', 4, 120], ['brick', 6, 62]]) {
    const st = makeStrip({ geo: cityKit.geos[kind], mat: new THREE.MeshStandardMaterial(), count, spacing, place: placeCity, castShadow: true });
    st.mesh.material = cityKit.material(kind);
    const pal = cityKit.PALETTE[kind];
    for (let i = 0; i < count; i++) st.mesh.setColorAt(i, new THREE.Color(pal[i % pal.length]));
    st.mesh.instanceColor.needsUpdate = true;
    cityStrips.push(st);
  }

  // 抛锚的废车（路肩）
  // 废弃轿车：按侧面轮廓挤出（车头低、挡风玻璃斜、车尾短），四个轮子半陷在雪里；车窗是一圈深色玻璃带
  const sedanProfile = () => {
    const sh = new THREE.Shape();
    // 沿车长（z）画侧面轮廓，单位米：车头在 +z
    const pts = [[-2.15, 0.32], [-2.2, 0.72], [-1.95, 0.86], [-1.15, 0.9], [-0.75, 1.36], [0.55, 1.38], [1.15, 0.94], [2.05, 0.82], [2.2, 0.52], [2.1, 0.3]];
    sh.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]);
    sh.closePath();
    return sh;
  };
  const extrudeSide = (shape, width, bevel) => {
    const g = new THREE.ExtrudeGeometry(shape, { depth: width, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 4 });
    g.translate(0, 0, -width / 2);
    g.rotateY(Math.PI / 2);          // 轮廓的 x（车长）转到 z 上
    g.computeVertexNormals();
    return g;
  };
  const wreckBodyGeo = extrudeSide(sedanProfile(), 1.62, 0.08);
  // 车窗玻璃带 + 四个轮子，合成一个深色件
  const wreckTopGeo = (() => {
    const win = new THREE.Shape();
    win.moveTo(-1.05, 0.95); win.lineTo(-0.7, 1.3); win.lineTo(0.5, 1.32); win.lineTo(1.05, 0.97); win.closePath();
    const wg = extrudeSide(win, 1.66, 0.02);
    const wheels = [];
    for (const [z, x] of [[-1.35, -0.78], [-1.35, 0.78], [1.3, -0.78], [1.3, 0.78]]) {
      const w = new THREE.CylinderGeometry(0.34, 0.34, 0.24, 14); w.rotateZ(Math.PI / 2); w.translate(x, 0.26, z); wheels.push(w);
    }
    return BGU.mergeGeometries([wg.toNonIndexed(), ...wheels.map((w) => w.toNonIndexed())]);
  })();
  // 车顶和引擎盖上的积雪：顺着轮廓的一层薄壳
  const wreckSnowGeo = (() => {
    const sh = new THREE.Shape();
    const top = [[-2.0, 0.84], [-1.15, 0.92], [-0.72, 1.39], [0.52, 1.41], [1.12, 0.97], [1.95, 0.86]];
    sh.moveTo(top[0][0], top[0][1]);
    for (let i = 1; i < top.length; i++) sh.lineTo(top[i][0], top[i][1]);
    for (let i = top.length - 1; i >= 0; i--) sh.lineTo(top[i][0], top[i][1] + 0.1 + (i === 2 || i === 3 ? 0.06 : 0));
    sh.closePath();
    return extrudeSide(sh, 1.5, 0.05);
  })();
  const placeWreck = (it) => {
    it.side = Math.random() < 0.5 ? -1 : 1;
    it.x = it.side * rand(ROAD_HALF + 0.6, ROAD_HALF + 2.6);
    it.rot = rand(-0.6, 0.6) + (Math.random() < 0.3 ? Math.PI : 0);
  };
  const wrecks = makeStrip({ geo: wreckBodyGeo, mat: new THREE.MeshStandardMaterial({ color: '#5a524c', roughness: 0.55, metalness: 0.55 }), count: 7, spacing: 64, place: placeWreck, wear: { grime: 0.55, rust: 0.75, scale: 2.2 } });
  const wreckTops = makeStrip({ geo: wreckTopGeo, mat: new THREE.MeshStandardMaterial({ color: '#12161b', roughness: 0.25, metalness: 0.5 }), count: 7, spacing: 64, place: placeWreck });
  const wreckSnow = makeStrip({ geo: wreckSnowGeo, mat: new THREE.MeshStandardMaterial({ color: '#eef3f8', roughness: 0.95 }), count: 7, spacing: 64, place: placeWreck, castShadow: false });
  wreckTops.items = wrecks.items; wreckSnow.items = wrecks.items;
  // 路肩上被丢下的车：用精细建模的车（五菱、三轮、电动车、自行车），歪着、翻着，做旧，冬天车顶积雪。
  // 原来那套方块废车只留着管位置（循环复用），不再画。
  const WRECK_KINDS = ['wuling', 'tricycle', 'wuling', 'wuling', 'tricycle', 'wuling', 'tricycle'];   // 电动车、自行车的精模带着骑手，不拿来当废车
  const WRECK_LEN = { wuling: 4.4, tricycle: 2.9, ebike: 1.9, bicycle: 1.8 };
  const wreckSnowU = { value: 1 };
  const wreckModels = [];
  function wreckMaterial(src) {
    const m = bendify(src.clone());
    const prev = m.onBeforeCompile;
    m.onBeforeCompile = (sh, r) => {
      prev(sh, r);
      sh.uniforms.uWSnow = wreckSnowU;
      sh.fragmentShader = 'uniform float uWSnow;\n' + sh.fragmentShader
        .replace('#include <color_fragment>', `#include <color_fragment>
          // 做旧：褪色、蒙一层灰
          float wl = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(wl) * vec3(0.95, 0.9, 0.84), 0.35) * 0.82;`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          // 朝上的面压着雪
          vec3 wN = inverseTransformDirection(normal, viewMatrix);
          float wSnowK = smoothstep(0.45, 0.8, wN.y) * uWSnow;
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.92, 0.94, 0.99), wSnowK);
          roughnessFactor = mix(roughnessFactor, 0.85, wSnowK);
          metalnessFactor = mix(metalnessFactor, 0.0, wSnowK);`);
    };
    const pk = m.customProgramCacheKey?.bind(m);
    m.customProgramCacheKey = () => (pk ? pk() : '') + '|wreckGlb';
    return m;
  }
  const wreckTemplates = {};   // 车型 -> 处理好材质和大小的精模（克隆用）
  function wreckTemplate(id) {
    if (!wreckTemplates[id]) {
      const p = fetchVehicleModel(id);
      wreckTemplates[id] = p ? p.then(({ gltf }) => {
        const g = SKU ? SKU.clone(gltf.scene) : gltf.scene.clone(true);
        g.traverse((o) => { if (o.isMesh) { o.material = Array.isArray(o.material) ? o.material.map(wreckMaterial) : wreckMaterial(o.material); o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; o.customDepthMaterial = bentDepthMat; } });
        const box = new THREE.Box3().setFromObject(g), size = box.getSize(new THREE.Vector3());
        g.scale.setScalar(WRECK_LEN[id] / Math.max(size.x, size.z, 0.01));
        const b2 = new THREE.Box3().setFromObject(g), c2 = b2.getCenter(new THREE.Vector3());
        g.position.set(-c2.x, -b2.min.y, -c2.z);
        wreckTemplates[id + ':ready'] = g;
        return g;
      }) : Promise.reject(new Error('无精模'));
      wreckTemplates[id].catch(() => {});
    }
    return wreckTemplates[id];
  }
  const cloneWreck = (id) => { const t = wreckTemplates[id + ':ready']; return t ? (SKU ? SKU.clone(t) : t.clone(true)) : null; };
  WRECK_KINDS.forEach((id, i) => {
    wreckTemplate(id).then(() => {
      const g = cloneWreck(id);
      const b2 = new THREE.Box3().setFromObject(g);
      const tilt = new THREE.Group(); tilt.add(g);
      const holder = new THREE.Group(); holder.add(tilt); holder.visible = false;
      scene.add(holder);
      const two = id === 'ebike' || id === 'bicycle';
      // 两轮的横倒在地上；四轮、三轮的歪在路肩沟里
      if (two) { tilt.rotation.z = 1.45; tilt.position.y = (b2.max.x - b2.min.x) * 0.0 + 0.18; }
      else { tilt.rotation.z = (i % 2 ? 1 : -1) * 0.12; tilt.rotation.x = 0.05; tilt.position.y = -0.12; }
      wreckModels[i] = holder;
    }).catch(() => {});
  });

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
      // 路中间横着的废车：用建好的五菱精模（还没加载好时先用简模），歪斜着
      const g = new THREE.Group();
      const tilt = new THREE.Group(); tilt.rotation.set(0, rand(-0.5, 0.5) + (Math.random() < 0.5 ? Math.PI : 0), rand(-0.06, 0.06)); g.add(tilt);
      const glb = cloneWreck('wuling');
      if (glb) { tilt.add(glb); return g; }
      tilt.add(new THREE.Mesh(wreckBodyGeo.clone(), hazardMat(['#3b3f46', '#5a3a30', '#2f4a5a', '#5e5a50'][Math.floor(Math.random() * 4)], { metalness: 0.55, roughness: 0.5 })));
      tilt.add(new THREE.Mesh(wreckTopGeo.clone(), hazardMat('#101418', { metalness: 0.5, roughness: 0.25 })));
      tilt.add(new THREE.Mesh(wreckSnowGeo.clone(), hazardMat('#e8f0f8', { roughness: 0.95, metalness: 0 })));
      const hood = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.05, 0.9), hazardMat('#3b3f46', { metalness: 0.55, roughness: 0.5 }));
      hood.position.set(0, 1.0, 1.75); hood.rotation.x = -0.5; tilt.add(hood);
      return g;
    },
    barrier: () => {
      // 施工路障：两个 A 字铁架 + 一根圆横杆，橙白反光条，顶上一盏闪烁的警示灯
      const g = new THREE.Group();
      const steel = hazardMat('#4a4f57', { metalness: 0.7, roughness: 0.45 });
      for (const dx of [-0.85, 0.85]) {
        for (const s2 of [-1, 1]) {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.0, 8), steel);
          leg.position.set(dx, 0.48, s2 * 0.16); leg.rotation.x = s2 * 0.32; g.add(leg);
        }
      }
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.3, 14), hazardMat('#e0861a', { emissive: '#3a1c00', roughness: 0.4 }));
      bar.rotation.z = Math.PI / 2; bar.position.y = 0.86; g.add(bar);
      for (let i = -2; i <= 2; i++) {
        const st = new THREE.Mesh(new THREE.CylinderGeometry(0.093, 0.093, 0.2, 14), hazardMat('#f4f4f0', { emissive: '#222222', roughness: 0.3 }));
        st.rotation.z = Math.PI / 2; st.position.set(i * 0.45, 0.86, 0); g.add(st);
      }
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), hazardMat('#ff8a2a', { emissive: '#ff6a10', emissiveIntensity: 3 }));
      lamp.position.set(0.85, 1.05, 0); g.add(lamp);
      lamp.onBeforeRender = () => { lamp.material.emissiveIntensity = Math.floor(performance.now() / 420) % 2 ? 3.5 : 0.25; };   // 一闪一闪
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
      // 冰面（春夏秋是积水）：边缘不规则的一摊，贴着路面，颜色比路面深、带一点天光反射，不是一块浮着的玻璃板
      const g = new THREE.Group();
      const sh = new THREE.Shape(), n = 28, ph = Math.random() * 10;
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * Math.PI * 2;
        const r = 1 + 0.16 * Math.sin(a * 3 + ph) + 0.09 * Math.sin(a * 7 + ph * 2) + 0.05 * Math.sin(a * 13 + ph);
        const x = Math.cos(a) * 1.3 * r, z = Math.sin(a) * 2.9 * r;
        if (i === 0) sh.moveTo(x, z); else sh.lineTo(x, z);
      }
      const geo = new THREE.ShapeGeometry(sh, 2);
      geo.rotateX(Math.PI / 2);
      const wet = seasonId !== 'winter';
      const sheet = new THREE.Mesh(geo, hazardMat(wet ? '#3c4a5c' : '#9fc4e2', { roughness: 0.04, metalness: 0.0, transparent: true, opacity: wet ? 0.62 : 0.55, emissive: wet ? '#1b2a40' : '#24405a', depthWrite: false }));
      sheet.material.side = THREE.DoubleSide;
      sheet.position.y = 0.015;
      sheet.renderOrder = 1;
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
    vehicleSnowMats.add(snowMat);
    snowMat.visible = !seasonDry;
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
      torso.userData.procRider = true;
      body.add(torso);
      riderHead = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), stdMat('#1a1d22', { rough: 0.25, metal: 0.4 }));
      riderHead.position.set(0, 1.72, -0.1);
      riderHead.castShadow = true;
      riderHead.userData.procRider = true;
      body.add(riderHead);
      const visor = new THREE.Mesh(new THREE.SphereGeometry(0.172, 12, 8, Math.PI * 0.75, Math.PI * 0.5, Math.PI * 0.35, Math.PI * 0.3), new THREE.MeshStandardMaterial({ color: '#0a0f14', roughness: 0.05, metalness: 0.9 }));
      riderHead.add(visor);
      box(0.46, 0.05, 0.02, new THREE.MeshStandardMaterial({ color: '#cfd5da', emissive: '#6b7480', emissiveIntensity: 0.6 }), 0, 1.38, 0.3, body).userData.procRider = true; // 外套背后反光条
      for (const sx of [-1, 1]) {
        const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.45, 3, 6), coat);
        arm.position.set(sx * 0.24, 1.3, -0.3);
        arm.rotation.x = -1.0;
        arm.userData.procRider = true;
        body.add(arm);
        const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.45, 3, 6), coat);
        leg.position.set(sx * 0.2, 0.75, 0.05);
        leg.rotation.x = 0.7;
        leg.userData.procRider = true;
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
    if (!ups.length) return;
    // 两轮车：只装车载武器（买了才能在车战里开火），缩小了架在后货架上；其余改装件两轮车上不显示
    if (v.two) {
      const guns = ups.filter((u) => ['turret', 'flamethrower', 'rail_cannon'].includes(u));
      if (!guns.length) return;
      const mg2 = new THREE.Group();
      v.modGroup = mg2; v.group.add(mg2);
      const mine2 = v;
      guns.slice(0, 1).forEach((u) => fetchMod(MOD_SPEC[u].file).then((src) => {
        if (vehicle !== mine2 || mine2.modGroup !== mg2) return;
        const o = src.clone();
        o.position.set(0, 0.8, dims.L * 0.36);
        o.rotation.y = Math.PI / 2;
        o.scale.setScalar(u === 'turret' ? 0.6 : 0.7);
        mg2.add(o);
      }).catch(() => {}));
      return;
    }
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
          const o = src.clone();
          place(o, 0, H - 0.02, zf, fwd, k, k, k);
          // 只修位置、不改模型和大小：炮塔模型的原点在炮尾、炮身往前伸，原来整件悬在前挡风前面的半空里。
          // 量出它的前后范围，往后挪到不超出车顶前沿（精模车顶前沿约在车长 40% 处）
          const probe = src.clone(); probe.rotation.y = fwd; probe.scale.set(k, k, k); probe.updateMatrixWorld(true);
          const bb = new THREE.Box3().setFromObject(probe);
          const roofFront = -L / 2 + L * (modelId ? 0.4 : 0.2);
          if (zf + bb.min.z < roofFront) o.position.z += roofFront - (zf + bb.min.z);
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
  // 雪花（也用来画春雨、酷暑浮尘、秋天落灰）：贴着镜头的几片淡出，不会糊成大白圆斑
  const flakeMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uMap: { value: roundDot }, uColor: { value: new THREE.Color('#eef4fa') }, uOpacity: { value: 0.85 }, uSize: { value: 0.16 }, uScale: { value: 400 } },
    vertexShader: `uniform float uSize; uniform float uScale; varying float vFade;
      void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); float dz = -mv.z;
        vFade = smoothstep(1.2, 4.5, dz);
        gl_PointSize = clamp(uSize * uScale / dz, 1.0, 9.0); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D uMap; uniform vec3 uColor; uniform float uOpacity; varying float vFade;
      void main(){ vec4 t = texture2D(uMap, gl_PointCoord); gl_FragColor = vec4(uColor, t.a * uOpacity * vFade); }`,
  });
  const snowPoints = new THREE.Points(snowGeo, flakeMat);
  snowPoints.frustumCulled = false;
  snowPoints.visible = false;
  scene.add(snowPoints);
  // 雪和雨（取代上面的圆点）：每片雪、每滴雨按自己相对镜头的运动拉出一道拖影——
  // 近处的大而虚、远处的细而密；雨是又细又长的斜线。和画面的拖影是同一个快门时间。
  const precipVel = new Float32Array(SNOW_N * 3), precipRnd = new Float32Array(SNOW_N);
  for (let i = 0; i < SNOW_N; i++) precipRnd[i] = Math.random();
  const precipGeo = new THREE.InstancedBufferGeometry();
  precipGeo.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0], 3));
  precipGeo.setIndex([0, 1, 2, 1, 3, 2]);
  const precipPosAttr = new THREE.InstancedBufferAttribute(snowPos, 3); precipPosAttr.setUsage(THREE.DynamicDrawUsage);
  const precipVelAttr = new THREE.InstancedBufferAttribute(precipVel, 3); precipVelAttr.setUsage(THREE.DynamicDrawUsage);
  precipGeo.setAttribute('aPos', precipPosAttr);
  precipGeo.setAttribute('aVel', precipVelAttr);
  precipGeo.setAttribute('aRnd', new THREE.InstancedBufferAttribute(precipRnd, 1));
  precipGeo.instanceCount = SNOW_N;
  const precipMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,   // 屏幕上拼出来的条，正反面都要画
    uniforms: { uColor: { value: new THREE.Color('#f4f8ff') }, uOpacity: { value: 0.9 }, uSize: { value: 0.022 }, uShutter: { value: 0.034 }, uRes: { value: new THREE.Vector2(500, 500) }, uThin: { value: 1 }, uStreakK: { value: 0.18 } },
    vertexShader: `
      attribute vec3 aPos; attribute vec3 aVel; attribute float aRnd;
      uniform float uSize, uShutter, uThin; uniform vec2 uRes;
      varying vec2 vQ; varying float vL; varying float vR; varying float vFade; varying float vSoft;
      void main() {
        vec4 c0 = projectionMatrix * modelViewMatrix * vec4(aPos, 1.0);
        vec4 c1 = projectionMatrix * modelViewMatrix * vec4(aPos - aVel * uShutter, 1.0);
        float w0 = max(c0.w, 0.05), w1 = max(c1.w, 0.05);
        vec2 h = uRes * 0.5;
        vec2 s0 = c0.xy / w0 * h, s1 = c1.xy / w1 * h;
        // 半径（像素）：近大远小；近处的再放大一点、变虚（像镜头前飘过的雪）
        float rad = uSize * (0.55 + 0.9 * aRnd) * h.y * projectionMatrix[1][1] / w0;
        vSoft = smoothstep(4.0, 14.0, rad);
        rad = clamp(rad, 0.7, 22.0) * uThin;   // 雨滴细
        vec2 d = s0 - s1; float L = min(length(d), 260.0);
        vec2 dir = L > 1e-3 ? d / max(length(d), 1e-3) : vec2(0.0, 1.0);
        vec2 nrm = vec2(-dir.y, dir.x);
        float along = position.y * (L + 2.0 * rad) - rad;
        vec2 sp = s1 + dir * along + nrm * position.x * rad;
        vQ = vec2(position.x * rad, along); vL = L; vR = rad;
        vFade = smoothstep(0.6, 2.6, c0.w) * (1.0 - smoothstep(28.0, 55.0, c0.w));
        gl_Position = vec4(sp / h * w0, c0.z, w0);
      }`,
    fragmentShader: `
      uniform vec3 uColor; uniform float uOpacity, uStreakK;
      varying vec2 vQ; varying float vL; varying float vR; varying float vFade; varying float vSoft;
      void main() {
        float a = clamp(vQ.y, 0.0, vL);
        float dist = length(vec2(vQ.x, vQ.y - a)) / max(vR, 1e-3);
        float edge = mix(0.55, 0.05, vSoft);
        float alpha = 1.0 - smoothstep(edge, 1.0, dist);
        // 拖得越长越淡（同样多的光摊开了）；近处虚的雪也淡一些
        alpha *= clamp(vR * 2.2 / (vR + vL * uStreakK), 0.0, 1.0) * mix(1.0, 0.5, vSoft) * vFade * uOpacity;
        alpha *= mix(0.3, 1.0, vL > 1.0 ? a / vL : 1.0);   // 拖影尾巴淡、头上实
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(uColor, alpha);
        #include <colorspace_fragment>
      }`,
  });
  const precip = new THREE.Mesh(precipGeo, precipMat);
  precip.frustumCulled = false;
  precip.renderOrder = 5;
  scene.add(precip);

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
    uniforms: { uMap: { value: roundDot }, uScale: { value: 300 }, uColor: { value: new THREE.Color(0.9, 0.94, 0.98) }, uAlpha: { value: 0.5 } },
    vertexShader: `attribute float aAlpha; varying float vA; uniform float uScale;
      void main(){ vA = aAlpha; vec4 mv = modelViewMatrix * vec4(position,1.0);
        // 贴着镜头的颗粒不放大成一团（以前会糊成一个个大白圆斑）
        gl_PointSize = min(uScale * (0.3 + (1.0 - aAlpha) * 0.9) / -mv.z, 16.0); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D uMap; uniform vec3 uColor; uniform float uAlpha; varying float vA;
      void main(){ vec4 t = texture2D(uMap, gl_PointCoord); gl_FragColor = vec4(uColor, t.a * vA * uAlpha); }`,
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
  const dayCur = {}, dayTarget = {};   // 白天的配色
  const tv = {};                        // 这一帧实际用的颜色：夜间色和白天色按 dayAmt 混合
  let windNow = 0.8;
  const WIND_DIR = new THREE.Vector2(-0.62, 0.78).normalize();   // 风从右边吹过来，往左、往镜头这边压
  let dayAmt = 0.9, eerie = 0, revealT = 0, riderTopRel = 0, riderXRel = 0, riderBoxT = -9;
  const riderBox = new THREE.Box3();
  const colorKeys = ['skyTop', 'skyHorizon', 'fog', 'hemiSky', 'hemiGround', 'moon', 'ground', 'lampColor'];
  const numKeys = ['fogDensity', 'hemiIntensity', 'moonIntensity', 'groundRough', 'groundY', 'aurora', 'redMoon', 'beacon'];
  let seasonId = 'winter';
  function applyThemeTarget(idx, instant) {
    const base = ZONE_THEMES[idx];
    const look = SEASON_LOOK[seasonId];
    const th = { ...base };
    if (look) {
      const w = look.weight;
      for (const k of colorKeys) if (look[k]) th[k] = '#' + new THREE.Color(base[k]).lerp(new THREE.Color(look[k]), w).getHexString();
      for (const k of numKeys) if (look[k] !== undefined) th[k] = base[k] + (look[k] - base[k]) * w;
    }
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
    // 白天的配色：战区白天色 + 季节白天色；没写的键沿用夜间
    const dz = DAY_ZONE[idx] || DAY_ZONE[0];
    const ds = DAY_SEASON[seasonId];
    const dth = { ...th, ...dz, aurora: 0, redMoon: 0 };
    if (ds) {
      for (const k of colorKeys) if (ds[k]) dth[k] = '#' + new THREE.Color(dth[k]).lerp(new THREE.Color(ds[k]), ds.weight).getHexString();
      for (const k of numKeys) if (ds[k] !== undefined) dth[k] = dth[k] + (ds[k] - dth[k]) * ds.weight;
    }
    for (const k of colorKeys) {
      dayTarget[k] = dayTarget[k] || new THREE.Color();
      dayTarget[k].set(dth[k]);
      if (instant || !dayCur[k]) dayCur[k] = dayTarget[k].clone();
    }
    for (const k of numKeys) {
      dayTarget[k] = dth[k];
      if (instant || dayCur[k] === undefined) dayCur[k] = dth[k];
    }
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
    postFx?.setSize(w, h);
    camera.aspect = w / h;
    // 画面下方压着速度条和状态标签，把镜头中心往上挪，让座驾落在画面中部
    camera.setViewOffset(w, h * 1.24, 0, h * 0.24, w, h);
    camera.updateProjectionMatrix();
  }
  // 画质自动档：连续几秒掉到二十几帧，就一级级往下降（清晰度 → 关辉光 → 关后期），不往回升，免得来回抖
  const basePR = hooks.fullRes ? Math.min(window.devicePixelRatio || 1, 3) : Math.min(window.devicePixelRatio || 1, isSmallScreen ? 1.75 : 2);
  const qual = { level: 0, avg: 1 / 60, t: 0 };
  function applyQuality() {
    const pr = [basePR, Math.min(basePR, 1.35), Math.min(basePR, 1.1), Math.min(basePR, 0.9)][qual.level];
    renderer.setPixelRatio(pr);
    width = 0; resize();
    if (postFx) postFx.setLite(qual.level >= 2);
    if (typeof window !== 'undefined') window.__road3dQuality = qual.level;
  }
  function watchQuality(dt) {
    if (dt <= 0 || dt > 0.2) return;            // 切后台回来的大间隔不算
    if (typeof window !== 'undefined' && window.__noAutoQuality) return;   // 检查页截图时固定最高画质
    if (hooks.fullRes) return;   // 清晰度拉满：卡了也不降分辨率
    qual.avg = qual.avg * 0.96 + dt * 0.04;
    qual.t += dt;
    if (qual.t > 4 && qual.avg > 0.038 && qual.level < 3) { qual.level += 1; qual.t = 0; qual.avg = 1 / 40; applyQuality(); }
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
  if (typeof window !== 'undefined') window.__road3dDebug = { vehicle: () => vehicle, modelCache, key: () => vehicleKey, capture: (q = 0.85) => { if (postFx) postFx.render(0, time); else renderer.render(scene, camera); const c = document.createElement('canvas'); c.width = renderer.domElement.width; c.height = renderer.domElement.height; c.getContext('2d').drawImage(renderer.domElement, 0, 0); return c.toDataURL('image/jpeg', q); } };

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
    // 季节（筹备期按寒冬配色）
    const seaNow = seasonOfDay(run?.day || 13, run?.phase || 'highway');
    const sLook = seaNow.id === 'prep' ? 'winter' : seaNow.id;
    if (sLook !== seasonId) { seasonId = sLook; applyThemeTarget(zi, false); applySeasonDry(); }
    if (zi !== zoneIdx) { zoneIdx = zi; applyThemeTarget(zi, false); }
    const outT = Number.isFinite(stats?.outsideTemp) ? stats.outsideTemp : seasonBaseTemp(run?.day || 13);
    for (const k of colorKeys) themeCur[k].lerp(themeTarget[k], 1 - Math.exp(-1.5 * dt));
    for (const k of numKeys) themeCur[k] = smooth(themeCur[k], themeTarget[k], 1.5, dt);
    for (const k of colorKeys) dayCur[k].lerp(dayTarget[k], 1 - Math.exp(-1.5 * dt));
    for (const k of numKeys) dayCur[k] = smooth(dayCur[k], dayTarget[k], 1.5, dt);
    const flags = themeTarget.flags;
    const weather = run?.weatherId || '';
    // 一天的时间：发车是上午，开到一半正午，快到站时是傍晚；停车时是午后。暴风雪、雷雨天发暗
    {
      const legTot = drive.legTotalKm || 0;
      const prog = drive.driving && legTot > 0 ? Math.max(0, Math.min(1, 1 - (drive.legRemainKm || 0) / legTot)) : -1;
      let goal = prog < 0 ? 0.9 : prog < 0.12 ? 0.78 + (prog / 0.12) * 0.22 : prog > 0.8 ? 1 - ((prog - 0.8) / 0.2) * 0.55 : 1;
      goal *= weather === 'blizzard_spike' ? 0.7 : weather === 'thunder_rain' ? 0.62 : weather === 'dust_wind' ? 0.8 : 1;
      // 红绿灯、招手的人、镜像车、隧道出现时：天会忽然暗下来
      eerie = smooth(eerie, (signal?.active() || horror?.active()) ? 1 : 0, 0.7, dt);
      goal *= 1 - 0.82 * eerie;
      if (typeof window !== 'undefined' && typeof window.__forceDay === 'number') goal = window.__forceDay;
      dayAmt = smooth(dayAmt, goal, 0.9, dt);
    }
    // 风：天气定底风，再叠一阵一阵的阵风（草浪、雪、围巾都按它动）
    {
      const base = weather === 'blizzard_spike' ? 1.35 : weather === 'dust_wind' ? 1.25 : weather === 'thunder_rain' ? 1.1 : weather === 'clear_ice' ? 0.6 : 0.8;
      const g = 0.5 + 0.5 * Math.sin(time * 0.53) * Math.sin(time * 0.21 + 1.3);
      windNow = base * (0.75 + 0.5 * g);
    }
    for (const k of colorKeys) { tv[k] = tv[k] || new THREE.Color(); tv[k].copy(themeCur[k]).lerp(dayCur[k], dayAmt); }
    for (const k of numKeys) tv[k] = themeCur[k] + (dayCur[k] - themeCur[k]) * dayAmt;
    const weatherFog = weather === 'blizzard_spike' ? 1.5 : weather === 'clear_ice' ? 0.55 : weather === 'dust_wind' ? 1.7 : weather === 'scorch_sun' ? 0.8 : weather === 'thunder_rain' ? 1.3 : 1.0;
    let snowAmount = weather === 'blizzard_spike' ? 1.0 : weather === 'clear_ice' ? 0.35 : 0.7;
    if (seasonId === 'summer') snowAmount = weather === 'thunder_rain' ? 0.9 : weather === 'dust_wind' ? 0.8 : 0.3;
    else if (seasonId === 'spring') snowAmount = weather === 'thaw_flood' ? 0.85 : 0.55;
    // 调色：酷暑越热热浪越抖，极寒越冷画面四周结霜越重
    if (postFx) {
      const gb = SEASON_GRADE[seaNow.id] || SEASON_GRADE.winter;
      const dg = dayAmt;
      const L = (a, b2) => a + (b2 - a) * dg;
      postFx.setGrade({ ...gb,
        // 白天照复刻页面的调色：饱和 1.16、对比 1.1、暗部偏蓝紫、亮部偏暖、淡暗角、辉光只给最亮的地方
        saturation: L(1.05, 1.16), contrast: L(1.08, 1.1),
        vignette: L(0.42, 0.32), bloom: L(0.65, 0.3), bloomThreshold: L(0.8, 1.15),
        grain: L(0.03, 0.02), exposure: L(1.12, 1.0), barrel: 0.16,
        shadowTint: [0.44, 0.47, 0.66].map((v, i) => L(v, [0.41, 0.455, 0.82][i])), highTint: [0.56, 0.54, 0.5].map((v, i) => L(v, [0.667, 0.583, 0.389][i])),
        heat: seasonId === 'summer' ? Math.max(0, Math.min(1, (outT - 40) / 55)) : 0,
        frost: seasonId === 'winter' ? Math.max(0, Math.min(0.9, (-outT - 65) / 35)) : 0 });
    }
    skyUniforms.uSun.value += ((seasonId === 'summer' ? 1 : 0) - skyUniforms.uSun.value) * (1 - Math.exp(-1.2 * dt));

    // 车速
    const kmh = drive.speedKmh || 0;
    // 油门：键盘 ↑↓ 或屏幕按钮；都不按就是巡航
    const thr = keyState.down ? -1 : keyState.up ? 1 : throttle;
    // 路口：红灯踩刹车会一路刹停，停稳后在线后等着
    const sigCtx = { dt, t: time, carS, carX, speedMs, thr, driving: !!drive.driving, carHalfL: vehicle.L / 2, legRemainKm: drive.legRemainKm };
    const inCombat = !!chase?.active();
    const o1 = signal ? signal.update({ ...sigCtx, busy: stage.isActive() || !!horror?.active() || inCombat }) : { hold: false, blackout: 0, shake: 0 };
    const o2 = horror ? horror.update({ ...sigCtx, busy: stage.isActive() || !!signal?.active() || inCombat }) : { hold: false, blackout: 0, shake: 0 };
    const co = chase ? chase.update({ dt, t: time, carX, speedMs, carHalfL: vehicle.L / 2 }) : null;
    if (co) { if (co.shake) shake = Math.max(shake, co.shake); if (co.nudge) carVX += co.nudge * 6; }
    // 路口或怪事刚出现：前方的路障清掉，别和它们挤在一起
    const evNow = !!(signal?.active() || horror?.active());
    if (evNow && !evPrev) clearHazards();
    evPrev = evNow;
    // 隧道里不下雪
    { const indoor = !!o2.indoor; horrorIndoor = indoor; snowPoints.visible = !indoor; streaks.visible = !indoor; }
    sigOut = {
      hold: o1.hold || o2.hold,
      limit: Math.min(o1.hold ? (o1.limit ?? 0) : Infinity, o2.hold ? (o2.limit ?? 0) : Infinity),
      blackout: Math.max(o1.blackout || 0, o2.blackout || 0), shake: Math.max(o1.shake || 0, o2.shake || 0),
    };
    const throttleMult = thr < 0 ? 0.42 : thr > 0 ? 1.22 : 1;
    slowTimer = Math.max(0, slowTimer - dt);
    slideTimer = Math.max(0, slideTimer - dt);
    const hitMult = slowTimer > 0 ? slowMult : 1;
    const visualTarget = kmh <= 0.5 ? 0 : Math.min(sigOut.hold ? (sigOut.limit ?? 0) : Infinity, (4 + kmh / 3.6 * 1.55) * (offroad > 0.5 ? 0.75 : 1) * throttleMult * hitMult);
    speedMs = smooth(speedMs, visualTarget, brakeFlash > 0 || thr < 0 || sigOut.hold ? 3.2 : 2.2, dt);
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
    bendUniforms.uHillS.value = carS;
    bendUniforms.uHill0.value = hillY(carS);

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
    const target = driving ? steerTarget : (co?.active && co.homeX != null ? co.homeX : (speedMs < 0.5 || drive.rollKmh ? ROAD_HALF - 1.2 : carX));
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
    paceFactor = (offroad > 0.5 ? 0.78 : 1) * throttleMult * hitMult * (sigOut.hold ? Math.min(1, speedMs / 25) : 1);   // 停着等灯时这段路不往前走
    if (sigOut.shake) shake = Math.max(shake, sigOut.shake);
    if (driving && !driving_prev) revealT = 3.4;   // 发车：镜头从高处落下来
    driving_prev = driving;
    if (offroad > 0.5 && speedMs > 3) shake = Math.max(shake, 0.18);

    // 座驾姿态
    const vg = vehicle.group;
    const bob = speedMs > 0.5 && offroad > 0.5 ? (Math.random() - 0.5) * 0.04 : 0;   // 在路上平平稳稳，只有冲出路面才颠
    // 打架时车往前挪到人物旁边（stage 给目标），平时在 z=0
    carZ = smooth(carZ, stage.carZTarget ? stage.carZTarget() : 0, 0.9, dt);
    vg.position.set(carX, bob, carZ);
    const yaw = -carVX * 0.045 + Math.atan(-2 * bend.x * 10) * 0.25;
    vg.rotation.y = yaw;
    if (vehicle.two) {
      vg.rotation.z = smooth(vg.rotation.z, Math.max(-0.1, Math.min(0.1, -carVX * 0.06 - k * speedMs * speedMs * 0.25)), 3, dt);   // 只在转弯时微微压弯，不来回晃
    } else {
      vg.rotation.z = smooth(vg.rotation.z, carVX * 0.012 + k * speedMs * speedMs * 0.08, 6, dt);
    }
    // 车身跟着坡度前后倾（上坡车头抬起）
    const slopeNow = (hillRel(-1.5) - hillRel(1.5)) / 3;
    vg.rotation.x = smooth(vg.rotation.x, (brakeFlash > 0 ? 0.02 : 0) - boostAmt * 0.015 + Math.atan(slopeNow), 2, dt);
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
    // 停在路边摊前：车灯调成近光，不把摊主照成一团白
    const parkedShop = !!stage.clearBox?.();
    headlight.intensity = 240 * beamPower * (parkedShop ? 0.2 : 1) * (1 - sigOut.blackout) * (1 - 0.7 * dayAmt);
    headlight.color.set(hasSearch ? '#d8f0ff' : '#fff0d2');
    beam.position.set(carX, vehicle.headY + 0.15, frontZ);
    beam.rotation.set(-0.06, yaw, 0);
    beamMat.uniforms.uOpacity.value = 0.05 * beamPower * (0.6 + snowAmount * 0.6) * (1 - dayAmt);   // 白天看不见光柱
    beam.visible = dayAmt < 0.92;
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
    hemi.color.copy(tv.hemiSky);
    hemi.groundColor.copy(tv.hemiGround);
    hemi.intensity = tv.hemiIntensity;
    moon.color.copy(tv.moon);
    moon.intensity = tv.moonIntensity;
    // 白天太阳在镜头身后偏右（车和人朝镜头的一面被照亮，影子往前方左边拖）；夜里月亮在左前方高处
    {
      const sx = -0.35 + 0.85 * dayAmt, sy = 0.86 - 0.24 * dayAmt, sz = -0.36 + 0.96 * dayAmt;
      const sl = Math.hypot(sx, sy, sz);
      moon.target.position.set(carX, 0, -16);
      moon.position.set(carX + (sx / sl) * 60, (sy / sl) * 60, -16 + (sz / sl) * 60);
    }
    {
      const sd = tmpB.copy(moon.position).sub(moon.target.position).normalize();
      const air = vista.update({ camera, carS, carX, time, dayAmt, season: seasonId, zone: zoneIdx, weather, snowy: seasonId === 'winter' && weather !== 'clear_ice' ? snowAmount : 0, groundY: tv.groundY, bridge: flags.bridge === 1, heading, sunDir: sd });
      hemi.color.copy(air.hemiSky); hemi.groundColor.copy(air.hemiGround); hemi.intensity = air.hemiI;
      moon.color.copy(air.sun); moon.intensity = air.sunI;
      tv.fog.copy(air.fog); tv.skyHorizon.copy(air.skyHorizon); tv.skyTop.copy(air.skyTop);
      scene.fog.color.copy(air.fog);
      scene.fog.density = air.fogD;
      renderer.setClearColor(air.fog);
      sky.visible = false; skyline.visible = false; skylineFar.visible = false;
      for (const m of mists) m.visible = false;
    }
    groundMat.color.copy(tv.ground);
    groundMat.roughness = tv.groundRough;
    ground.position.y = tv.groundY;
    skyUniforms.uTop.value.copy(tv.skyTop);
    skyUniforms.uHorizon.value.copy(tv.skyHorizon);
    skyUniforms.uFogCol.value.copy(tv.fog);
    skyUniforms.uAurora.value = tv.aurora * (weather === 'blizzard_spike' ? 0.4 : 1) * (1 - dayAmt);
    skyUniforms.uRedMoon.value = tv.redMoon;
    skyUniforms.uMoon.value = (1 - tv.redMoon) * (1 - skyUniforms.uSun.value) * (1 - dayAmt);
    skyUniforms.uDay.value = dayAmt;
    groundDrift.value = tv.groundY < -1 ? 0 : 1;   // 冰桥下面是平的冰河，不起伏
    skyUniforms.uTime.value = time;
    skyUniforms.uHeading.value = heading;
    skylineMat.map = flags.skyline === 'city' ? skylineTex.city : skylineTex.mountain;
    skylineMat.color.copy(tv.fog).multiplyScalar(0.55);
    skyline.rotation.y = -heading;
    skylineFar.rotation.y = -heading * 0.7;
    skylineFar.material.color.copy(tv.skyHorizon).multiplyScalar(0.7);

    // 路面贴图滚动
    roadMap.offset.y = carS / TILE_LEN;
    if (roadMapDry) roadMapDry.offset.y = roadMap.offset.y;
    roadRough.offset.y = carS / TILE_LEN;
    snowMap.offset.y = carS / 12;
    groundScroll.value = -carS;
    roadMat.color.copy(roadBaseColor);
    roadBleach.uBleach.value = 0.6 * dayAmt * (flags.bridge === 1 ? 0.4 : 1);
    roadBleach.uBleachCol.value.set(ROAD_BLEACH[seasonId] || ROAD_BLEACH.winter);
    roadBleach.uVerge.value.set(meadow.look(seasonId).ground);
    roadBleach.uVergeOn.value = flags.bridge === 1 || horrorIndoor ? 0 : 1;
    moon.shadow.intensity = 1 - 0.42 * dayAmt;   // 白天的影子是透着天光的蓝紫色，不是死黑
    treeKit.update(time, windNow, WIND_DIR);
    meadow.update({ time, carS, carX, season: seasonId, wind: windNow, windDir: WIND_DIR, show: flags.bridge === 1 || tv.groundY < -1 || horrorIndoor ? 0 : 1, dayAmt });
    if (sandMap) sandMap.offset.y = snowMap.offset.y;
    if (thawMap) thawMap.offset.y = snowMap.offset.y;
    deck.visible = flags.bridge === 1;

    // 路边物体
    poles.enabled = poleArms.enabled = poleHeads.enabled = flags.poles === 1;
    barriers.enabled = flags.barriers === 1;
    barrierSnow.enabled = flags.barriers === 1 && !seasonDry;
    rails.enabled = pylons.enabled = flags.bridge === 1;
    lumps.enabled = flags.bridge !== 1 && seasonId === 'winter';   // 只有冬天路边才有雪堆
    trees.enabled = treeTops.enabled = flags.trees === 1;
    buildings.enabled = towers.enabled = false;   // 旧的方盒子楼不再用
    for (const st of cityStrips) st.enabled = flags.buildings === 1;
    cityKit.U.uDay.value = dayAmt; cityKit.U.uSnow.value = seasonDry ? 0 : (seasonId === 'spring' ? 0.3 : 1);
    cityKit.U.uWinLit.value = 0.14 * Math.max(0, 1 - dayAmt * 1.6);
    cityKit.U.uSkyRef.value.copy(tv.skyHorizon);
    cityKit.U.uSun.value.copy(moon.position).sub(moon.target.position).normalize();
    wrecks.enabled = wreckTops.enabled = true;
    wreckSnow.enabled = !seasonDry;
    stripClearBox = stage.clearBox?.() || null;
    for (const st of strips) updateStrip(st, carS);
    // 精模废车跟着原来的位置走；方块废车不画
    wrecks.mesh.visible = wreckTops.mesh.visible = wreckSnow.mesh.visible = false;
    wreckSnowU.value = seasonDry ? 0 : (seasonId === 'spring' ? 0.4 : 1);
    for (const it of wrecks.items) {
      const h = wreckModels[it.idx];
      if (!h) continue;
      const z = -(it.s - carS);
      const cb = stripClearBox;
      h.visible = !(cb && it.x > cb.x0 && it.x < cb.x1 && z > cb.z0 && z < cb.z1);
      h.position.set(it.x, 0, z);
      h.rotation.y = it.rot;
    }
    poleHeads.mesh.material.emissive.copy(tv.lampColor).multiplyScalar(Math.max(0, 1 - dayAmt * 1.5));
    winLitU.value = 0.15 * Math.max(0, 1 - dayAmt * 1.6);   // 白天窗户不亮灯，天黑下来才一扇扇亮起来
    facKeyU.value = dayAmt;
    skyRefU.value.copy(tv.skyHorizon);
    snowRoofU.value = seasonDry ? 0 : 1;

    // 路灯：光晕、光锥与离车最近的三盏真实灯光
    const lampItems = poles.items;
    const nearLamps = [];
    lampItems.forEach((it, i) => {
      const z = -(it.s - carS);
      const lit = flags.poles === 1 && !it.broken;
      bentPoint(it.x - it.side * 2.5, 9.0, z, tmpB);
      const sp = lampGlows[i];
      sp.visible = lit && z < 10 && dayAmt < 0.6;   // 白天路灯不亮
      sp.position.copy(tmpB);
      sp.material.color.copy(tv.lampColor);
      const cone = lampCones[i];
      cone.visible = lit && z < 10 && dayAmt < 0.6;
      cone.position.copy(tmpB);
      if (lit && z < 6 && z > -140) nearLamps.push({ z, pos: tmpB.clone() });
    });
    lampConeMat.uniforms.uColor.value.copy(tv.lampColor);
    lampConeMat.uniforms.uOpacity.value = 0.1 + snowAmount * 0.1;
    nearLamps.sort((a, b) => b.z - a.z);
    lampLights.forEach((pl, i) => {
      const nl = nearLamps[i];
      if (nl) {
        pl.position.copy(nl.pos);
        pl.color.copy(tv.lampColor);
        pl.intensity = 140 * (1 - 0.9 * dayAmt);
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
    if (driving && (drive.legRemainKm || 0) > 0.6 && drive.hazards !== false && !signal?.active() && !horror?.active()) {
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

    // 雪：跟着同一股风横着飘，一阵大风过来斜得更厉害
    const wind = (1.5 + speedMs * 0.05) * (0.6 + windNow * 0.7);
    for (let i = 0; i < SNOW_N; i++) {
      const ix = i * 3;
      snowPos[ix] += (snowVel[ix] - wind * 0.4) * dt;
      snowPos[ix + 1] += snowVel[ix + 1] * dt * particleFall;
      snowPos[ix + 2] += (snowVel[ix + 2] + speedMs) * dt;
      if (snowPos[ix + 1] < box3.yMin || snowPos[ix + 2] > box3.zMax) {
        resetFlake(i, false);
        if (snowPos[ix + 2] > box3.zMax - 1) snowPos[ix + 2] = box3.zMin;
        snowPos[ix + 1] = rand(box3.yMin + 2, box3.yMax);
      }
      if (snowPos[ix] < -box3.x) snowPos[ix] += box3.x * 2;
    }
    snowGeo.attributes.position.needsUpdate = true;
    {
      const rainy = seasonId !== 'winter' && (weather === 'thunder_rain' || weather === 'thaw_flood' || seasonId === 'spring');
      for (let i = 0; i < SNOW_N; i++) {
        const ix = i * 3;
        // 雪：随阵风打着旋；雨：直直地斜着砸下来
        const swirl = rainy ? 0 : Math.sin(time * 1.7 + precipRnd[i] * 40) * 0.8 * windNow;
        precipVel[ix] = snowVel[ix] - wind * 0.4 + swirl;
        precipVel[ix + 1] = rainy ? -10 - precipRnd[i] * 4 : snowVel[ix + 1] * particleFall;   // 雨直直地砸下来
        precipVel[ix + 2] = snowVel[ix + 2] + speedMs;
      }
      precipPosAttr.needsUpdate = true; precipVelAttr.needsUpdate = true;
      if (rainy) precipMat.uniforms.uColor.value.set('#cfdcee'); else precipMat.uniforms.uColor.value.copy(flakeMat.uniforms.uColor.value);
      precipMat.uniforms.uOpacity.value = rainy ? 0.8 * (flakeMat.uniforms.uOpacity.value > 0 ? 1 : 0) : flakeMat.uniforms.uOpacity.value * (weather === 'clear_ice' ? 0.25 : 0.85);   // 晴冷天只有风卷起的零星雪粒
      precipMat.uniforms.uThin.value = rainy ? 0.5 : 1;
      precipMat.uniforms.uStreakK.value = rainy ? 0.03 : 0.18;   // 雨丝本来就是一条线，拉长了也不该淡没
      precipMat.uniforms.uSize.value = rainy ? 0.045 : 0.045 * (0.8 + snowAmount * 0.5);
      precipMat.uniforms.uShutter.value = rainy ? 0.06 : 0.034;
      precipMat.uniforms.uRes.value.set(width * renderer.getPixelRatio(), height * renderer.getPixelRatio());
      precip.visible = snowPoints.visible !== undefined && !horrorIndoor;
      snowPoints.visible = false;
    }
    // 薄雾：贴图横向慢慢漂，车开得越快雾带往后退得越快（用纹理纵向不好表现，就让雾片本身前后循环）
    for (const m of mists) {
      m.material.map.offset.x += dt * m.userData.speed;
      m.position.z += speedMs * dt * 0.9;
      if (m.position.z > -3) m.position.z -= 36;
      m.position.x = camera.position.x * 0.6;
      m.material.opacity = 0.24 * (0.6 + snowAmount * 0.6) * (m.userData.season ?? 1);
      m.lookAt(camera.position.x, m.position.y, camera.position.z);  // 始终正对镜头，不会看到侧面变成一条线
    }
    snowPoints.position.set(carX * 0.6, 0, 0);
    flakeMat.uniforms.uOpacity.value = (0.45 + snowAmount * 0.45) * particleAlpha;
    // 晴天的春夏秋，空中不飘东西（白天看着像星星）；下雪、下雨、起沙时才有
    if (seasonId !== 'winter' && !['thunder_rain', 'dust_wind', 'thaw_flood', 'blizzard_spike'].includes(weather)) flakeMat.uniforms.uOpacity.value = 0;
    flakeMat.uniforms.uSize.value = (0.12 + snowAmount * 0.06) * particleSize;
    flakeMat.uniforms.uScale.value = height * renderer.getPixelRatio() * 0.9;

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
    streakMat.opacity = Math.min(0.28, Math.max(0, (speedMs - 12) / 60)) * (0.6 + snowAmount * 0.6);
    if (weather !== 'blizzard_spike') streakMat.opacity = 0;   // 速度感交给按深度的拖影，只有暴风雪时留着横飞的雪线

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
    const rumble = 0;   // 不再按车速随机抖镜头（看着颠）
    const jx = (Math.random() - 0.5) * (rumble + shake * 0.25);
    const jy = (Math.random() - 0.5) * (rumble + shake * 0.2);
    const sideOffset = vehicle.two && nTr === 0 ? 0.55 : nTr > 0 ? 1.4 : 0.35;
    // 停在红灯前：镜头慢慢抬高，越过车顶看斑马线
    sigCam = smooth(sigCam, sigOut.hold && speedMs < 3 ? 1 : 0, 1.2, dt);
    camera.position.set(camX + sideOffset + jx, camH + jy + sigCam * 1.9, (nTr > 0 ? 0 : rearZ) + camDist - boostAmt * 0.8 + ramKick * 1.2 + sigCam * 1.2);
    const lookAhead = (nTr > 0 ? 10 : 16) + speedMs * 0.25;
    bentPoint(carX * 0.85, (vehicle.two ? 1.0 : vehicle.H * 0.45) + sigCam * 1.4, -lookAhead, tmpA);
    tmpA.x = carX * 0.85 + (tmpA.x - carX * 0.85) * 0.6;
    // 白天镜头抬一点：多留天空和远处的方舟城（视频里那种「人很小、天地很大」）
    // 贴地广角：镜头压低、退后一点，人在画面里小，天地大（参考视频的机位）
    // 跟拍（照复刻页面的镜头）：贴着车侧后方、压低、镜头歪一点，几个机位之间慢慢换——
    // 右侧近拍 → 正后方 → 左侧近拍 → 拉远看天地 → ……；草从镜头边上擦过去，地平线是斜的
    let cineRoll = 0, cineW = 0;
    if (!stage.isActive() && nTr === 0) {
      const w = (1 - sigCam) * (revealT > 0 ? 0 : 1);
      const ks = vehicle.two ? 1 : Math.max(1.2, vehicle.H / 1.25);           // 车越大，机位按比例拉开
      const kz = vehicle.two ? 1 : Math.max(1.3, vehicle.L / 2.6);
      const CINE = [
        { off: [1.2, 1.15, 3.4], look: [-0.6, 1.5, -18], roll: -0.16 },     // 右侧近拍，地平线斜着
        { off: [0.3, 1.25, 4.0], look: [-0.2, 1.8, -24], roll: -0.04 },     // 正后方
        { off: [-1.1, 1.2, 3.6], look: [0.1, 1.5, -18], roll: -0.06 },      // 左侧近拍
        { off: [0.1, 1.9, 8.0], look: [0.3, 2.2, -50], roll: 0.02 },        // 拉远：人小、天地大
      ];
      const PER = 7.5, HOLD = 0.62;                                           // 每个机位 7.5 秒，其中六成时间停着
      const ph = (((time / PER) % CINE.length) + CINE.length) % CINE.length, i0 = Math.floor(ph) % CINE.length, fr = ph - Math.floor(ph);
      let k = Math.max(0, (fr - HOLD) / (1 - HOLD)); k = k * k * (3 - 2 * k);
      const A = CINE[i0], B = CINE[(i0 + 1) % CINE.length];
      const L = (a, b) => a + (b - a) * k;
      const ox = L(A.off[0], B.off[0]) * ks, oy = L(A.off[1], B.off[1]) * ks, oz = L(A.off[2], B.off[2]) * kz;
      const tx = carX + ox, ty = oy, tz = rearZ - vehicle.L / 2 + oz + (vehicle.two ? 0 : vehicle.L * 0.5);
      camera.position.x += (tx + jx - camera.position.x) * w;
      camera.position.y += (Math.max(ty, 0.75) + jy - camera.position.y) * w;
      camera.position.z += (tz - camera.position.z) * w;
      tmpA.x += (carX + L(A.look[0], B.look[0]) - tmpA.x) * w;
      tmpA.y += (L(A.look[1], B.look[1]) * (vehicle.two ? 1 : 1.2) - tmpA.y) * w;
      tmpA.z += (L(A.look[2], B.look[2]) - tmpA.z) * w;
      cineRoll = L(A.roll, B.roll) * w; cineW = w;
    }
    // 发车的头几秒：从高处俯瞰远处的方舟城，慢慢落到车后
    if (revealT > 0 && !stage.isActive()) {
      revealT = Math.max(0, revealT - dt);
      const k = revealT / 3.4, e = k * k * (3 - 2 * k);
      camera.position.y += 11 * e; camera.position.z += 9 * e; camera.position.x -= 3 * e;
      tmpA.y += 7 * e; tmpA.z -= 50 * e; tmpA.x -= 8 * e;
    }
    // 上下坡：镜头贴着自己脚下的路面，看的点跟着前面的路抬起或沉下去
    camera.position.y += hillRel(camera.position.z);
    tmpA.y += hillRel(tmpA.z) * cineW;
    camera.lookAt(tmpA);
    camera.rotateZ(cineRoll);
    const fovTarget = 56 + Math.min(1, speedMs / 45) * 10 + boostAmt * 9 + (stage.isActive() ? 0 : 12);   // 广角：天地都进画面
    camFov = smooth(camFov, fovTarget, 2.5, dt);
    camera.fov = camFov;
    camera.updateProjectionMatrix();

    stage.update(dt, time, { carX, speed: speedMs, season: seasonId });
    stage.applyCamera(dt);

    chaseFill.position.set(camera.position.x - 0.6, camera.position.y + 0.8, camera.position.z - 0.5);
    chaseFill.intensity = (vehicle.detail ? 7 : 3) * (1 - 0.75 * dayAmt);
    sky.position.copy(camera.position);
    // 云、方舟城、围巾
    {
      let rider = null;
      if (vehicle.two && !vehicle.trailers.length) {
        // 骑手头顶的位置（精细模型异步加载，隔两秒重新量一次）
        if (time - riderBoxT > 2) {
          riderBox.setFromObject(vehicle.group);
          const vp0 = vehicle.group.position;
          riderTopRel = riderBox.max.y - vp0.y; riderXRel = (riderBox.min.x + riderBox.max.x) / 2 - vp0.x; riderBoxT = time;
        }
        const vp = vehicle.group.position;
        rider = null;   // 不要围巾
      }
      daylight.update({ camera, heading, time, dayAmt, tv, km: drive.displayKm ?? run?.km ?? 0, speedMs, rider, overcast: weather === 'blizzard_spike' || weather === 'thunder_rain' ? 1 : 0, visibleArk: false, noClouds: true });
      farLand.update({ camera, heading, carS, season: seasonId, dayAmt, tv, show: 0 });   // 远方大地改由天地模块画
      skylineMat.opacity = 1 - 0.9 * dayAmt; skylineFar.material.opacity = 0.8 * (1 - 0.9 * dayAmt);
    }
    skyline.position.x = camera.position.x; skyline.position.z = camera.position.z;
    skylineFar.position.x = camera.position.x; skylineFar.position.z = camera.position.z;

    if (postFx && qual.level < 3) {
      // 速度模糊跟车速走；停车、看摊、打架时关掉
      vg.getWorldPosition(tmpB); tmpB.y += vehicle.two ? 1.0 : vehicle.H * 0.5; tmpB.project(camera);
      // 按深度算的拖影：世界往镜头流的速度 = 车速；座驾、挂车、围巾不拖影；停车、看摊、打架时关掉
      const roots = [vg, daylight.scarf];
      for (const t of vehicle.trailers) roots.push(t.group);
      postFx.setMotion?.(stage.isActive() ? 0 : speedMs * (1 + boostAmt * 0.4), roots, qual.level < 2 && !hooks.fullRes);   // 清晰度拉满时不加拖影
      postFx.render(dt, time);
    } else renderer.render(scene, camera);
    watchQuality(dt);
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
    resetForLeg() { signal?.resetForLeg(); if (!signal?.legPlanned?.()) horror?.resetForLeg(); else horror?.clear(); pickupCooldown = rand(1.2, 2.2); hazardCooldown = rand(2.2, 3); slowTimer = 0; slideTimer = 0; throttle = 0; steerTarget = 1.7; }, // 发车后先回到右侧车道
    getPaceFactor: () => paceFactor,
    // 远途画面接管时原画面不画，车也要先造好（精模、改装件），给远途画面复制用
    ensureVehicle(run) { if (run) ensureVehicle(run); return vehicle; },
    isOffroad: () => offroad > 0.5,
    // 检查页用：拿到场景、镜头和当前车辆，从别的角度看车
    // 出错后的保底：关后期、关投影、最低清晰度
    safeMode() { qual.level = 3; applyQuality(); renderer.shadowMap.enabled = false; scene.traverse((o) => { if (o.material) { const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach((m) => { m.needsUpdate = true; }); } }); },
    debug: () => ({ scene, camera, renderer, vehicle, hazards, stage, postFx, signal, horror, chase, daylight, getDay: () => ({ dayAmt, eerie }), skipReveal: () => { revealT = 0; }, renderNow: () => (postFx ? postFx.render(0, time) : renderer.render(scene, camera)) }),
    setEncounter(enc) { stage.set(enc); },
    // 回合车战：c = { key, faction, name, isBoss, intent, hpPct } 或 null；beat = 一回合的结果
    setCombat(c) { chase?.set(c); },
    combatBeat(b) { chase?.beat(b); },
    // 这段路会开过大厅里求救的人：路口让路，招手的人换成他
    planRoadside(info) { signal?.clear?.(); horror?.planReal?.(info); },
    // 敌人头顶在画面上的位置（0～1），没有敌人时为 null
    combatAnchor() { const p = chase?.anchor?.(); if (!p) return null; p.project(camera); return p.z < 1 ? { x: (p.x + 1) / 2, y: (1 - p.y) / 2 } : null; },
    burstEncounter(which, kind) { stage.burst?.(which, kind); },
    projectEncounter(which) { return stage.project(which); },
    preloadEncounter(kinds) { return stage.preload(kinds); },
  };
}
