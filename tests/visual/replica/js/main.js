// 复刻第一段原片的主程序：场景、光、镜头路线、每帧更新。
// 网址参数：?t=秒（定格在某一时刻，用来和原片逐帧对比）&w=宽&h=高&q=low（降低草量）
import * as THREE from '/vendor/three/three.module.min.js';
import { SUN_DIR, heightAt, WALL_X } from './world.js';
import { createSky } from './sky.js';
import { createGround } from './ground.js';
import { createGrass } from './grass.js';
import { createWall, createCliff } from './landmarks.js';
import { createCastle } from './castle.js';
import { createRider } from './rider.js';
import { createPost } from './post.js';

const P = new URLSearchParams(location.search);
const W = +(P.get('w') || innerWidth), H = +(P.get('h') || innerHeight);
const LOW = P.get('q') === 'low';
const RIDER_LAYER = 3;

const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, P.get('pr') ? +P.get('pr') : 1.5));
renderer.setSize(W, H);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2('#b9c9f2', 0.00034);
const camera = new THREE.PerspectiveCamera(74, W / H, 0.1, 20000);
camera.layers.enable(RIDER_LAYER);

// 光：右后方偏高的暖白太阳；半球光的天空色很蓝，所以背光面都是蓝紫的
const sunDir = new THREE.Vector3(...SUN_DIR).normalize();
const sun = new THREE.DirectionalLight('#fff3e2', 3.6);
sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096);
// 一张阴影图盖住整段路和白城（白城的楼互相投影、塔影拖到山城上，这是它立体的关键）
const SC = 720;
Object.assign(sun.shadow.camera, { left: -SC, right: SC, top: SC, bottom: -SC, near: 1, far: 3000 });
sun.shadow.camera.updateProjectionMatrix();   // 改了范围必须刷新，否则还是默认的 ±5 米
sun.shadow.bias = -0.0002;
sun.shadow.normalBias = 0.9;
scene.add(sun, sun.target);
const hemi = new THREE.HemisphereLight('#8292ff', '#6a8a40', 1.6);
scene.add(hemi);
// 从开阔草地一侧（-x）打来的天光补光：背光面随朝向有明暗，砖缝、岩纹、楼的侧面才显得出来
const fill = new THREE.DirectionalLight('#9aa8ff', 0.35);
fill.position.set(-1, 0.45, 0.25);
scene.add(fill);

const sky = createSky(scene);
const ground = createGround(scene);
const grass = createGrass(scene, LOW ? { count: 120000, radius: 34, flowers: 10000 } : {});
createWall(scene);
createCliff(scene);
createCastle(scene, { houses: LOW ? 4000 : 8500 });
const rider = createRider(scene, RIDER_LAYER);
const post = createPost(renderer, scene, camera, RIDER_LAYER);

// ---------- 骑手路线：沿 -z 前进，在坡脚附近左右摆一点 ----------
const SPEED = 10;
const smoothJS = (a, b, x) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
function riderAt(t, out) {
  const z = 160 - SPEED * t;
  // 开头在草甸上，慢慢斜着骑上城墙脚下的坡，最后又拐回草甸中间
  const k = t - 4;
  const x = 8 + 18 * smoothJS(0.6, 2.6, k) - 16 * smoothJS(4.2, 6.6, k) + 1.2 * Math.sin(t * 1.3);
  out.set(x, heightAt(x, z), z);
  return out;
}

// ---------- 镜头路线（相对骑手：右、上、后；看向：右、上、前；滚转） ----------
// 照原片：0 秒在骑手右后方远处、低机位 → 1.3 秒冲到身边贴着 → 歪着镜头跟在右后 → 4 秒绕到正后方 → 7 秒拉远
const KEYS = [
  { t: 0.0, off: [3, 2.0, 58], look: [-34, 150, -560], roll: 0.03 },
  { t: 0.9, off: [3, 1.6, 22], look: [-22, 60, -300], roll: 0.0 },
  { t: 1.6, off: [1.6, 1.15, 3.2], look: [-1.5, 2.6, -26], roll: -0.2 },
  { t: 3.2, off: [1.3, 1.05, 2.7], look: [-1.0, 2.4, -22], roll: -0.3 },
  { t: 4.2, off: [0.6, 1.15, 3.4], look: [-1.2, 3.4, -30], roll: -0.14 },
  { t: 5.4, off: [-0.3, 1.4, 6.5], look: [1, 12, -90], roll: 0.03 },
  { t: 7.0, off: [0.0, 1.6, 12], look: [4, 40, -260], roll: 0.0 },
];
const ease = (x) => x * x * (3 - 2 * x);
function camKey(t) {
  t = Math.min(KEYS[KEYS.length - 1].t, Math.max(0, t));
  let i = 0;
  while (i < KEYS.length - 2 && t > KEYS[i + 1].t) i++;
  const a = KEYS[i], b = KEYS[i + 1];
  const k = ease(Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t))));
  const L = (u, v) => u.map((x, j) => x + (v[j] - x) * k);
  return { off: L(a.off, b.off), look: L(a.look, b.look), roll: a.roll + (b.roll - a.roll) * k };
}

const rp = new THREE.Vector3(), rp2 = new THREE.Vector3(), fwd = new THREE.Vector3(), right = new THREE.Vector3(), tmp = new THREE.Vector3(), look = new THREE.Vector3();
const wind = new THREE.Vector3();
const LOOP = 7.0;
let fixedT = P.has('t') ? +P.get('t') : null;
let blurOn = fixedT === null;
let tAll = 0, last = performance.now();
let camOverride = null;   // 调试：自由机位 [x, y, z, 看向 x, y, z]
window.__cam = (v) => { camOverride = v; };

function frame(dt) {
  tAll += dt;
  const t = fixedT !== null ? fixedT : tAll % LOOP;
  const rideT = t + 4;   // 路线从第 4 秒开始（避开起点）
  riderAt(rideT, rp); riderAt(rideT + 0.05, rp2);
  fwd.copy(rp2).sub(rp).setY(0).normalize();
  right.set(-fwd.z, 0, fwd.x);
  const heading = Math.atan2(-fwd.x, -fwd.z);
  const slopeX = (heightAt(rp.x + 0.6, rp.z) - heightAt(rp.x - 0.6, rp.z)) / 1.2;
  rider.update(dt, tAll, rp, heading, -slopeX * 0.5 + Math.sin(tAll * 2.2) * 0.04, SPEED, wind.copy(fwd).multiplyScalar(-SPEED * 0.9).add(tmp.set(0, 2.2, 0)).add(right.clone().multiplyScalar(4 + Math.sin(tAll * 0.8) * 2)));

  const ck = camKey(t);
  camera.position.copy(rp).addScaledVector(right, ck.off[0]).addScaledVector(fwd, -ck.off[2]);
  camera.position.y = Math.max(heightAt(camera.position.x, camera.position.z) + 1.25, rp.y + ck.off[1]);
  look.copy(rp).addScaledVector(right, ck.look[0]).addScaledVector(fwd, -ck.look[2]);
  look.y = rp.y + ck.look[1];
  camera.up.set(0, 1, 0);
  camera.lookAt(look);
  camera.rotateZ(ck.roll);
  if (camOverride) { camera.position.set(...camOverride.slice(0, 3)); camera.up.set(0, 1, 0); camera.lookAt(...camOverride.slice(3, 6)); }
  camera.updateMatrixWorld();

  // 阴影相机跟着骑手
  sun.target.position.set(-120, 0, -330);
  sun.position.copy(sun.target.position).addScaledVector(sunDir, 1400);
  sun.target.updateMatrixWorld();

  sky.update(tAll, camera.position);
  ground.update(camera.position);
  grass.update(tAll, camera.position, rp);
  post.render(tAll, blurOn ? 2.6 : 0);
}

window.__frame = (n = 1, dt = 1 / 60) => { for (let i = 0; i < n; i++) frame(dt); };
// 定格到某一时刻（先从前一秒一路走过来，让披风、草浪进入状态；最后一帧带动态模糊）
window.__shoot = (t) => { blurOn = true; for (let i = 60; i >= 0; i--) { fixedT = Math.max(0, t - i / 60); frame(1 / 60); } return renderer.domElement.toDataURL('image/jpeg', 0.9); };
window.__ready = true;
window.__scene = scene; window.__camera = camera; window.__post = post; window.__lights = { sun, hemi, fill };
if (!P.has('manual')) {
  const loop = () => { const now = performance.now(); const dt = Math.min(0.05, (now - last) / 1000); last = now; frame(dt); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}
addEventListener('resize', () => {
  if (P.get('w')) return;
  renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); post.setSize(innerWidth, innerHeight);
});
void WALL_X;
