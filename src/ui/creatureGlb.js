// 精细怪物：Tripo 生成并自动绑骨骼的四足怪（assets/models/creatures/<种类>.glb）。
// 骨骼命名不统一，这里按位置自动认：着地的骨链是腿（按前后左右分），最前端是头，最后端是尾巴，中间是脊柱。
// 动作用代码驱动：小跑、待机呼吸、蓄力压低、扑咬、受击、倒地。
// 对外接口与 creatureModels.buildCreature 相同：buildCreature(THREE, kind) → { group, height, radius, update, kind }。
// 没有精细模型（或没加载好）的种类自动退回程序化模型。

import * as Proc from './creatureModels.js?v=136';
import { preloadHumanoid, hasHumanoid, buildHumanoid } from './heroGlb.js?v=136';

export const CREATURE_KINDS = Proc.CREATURE_KINDS;
export const CREATURE_INFO = Proc.CREATURE_INFO;
export const buildSupplyCrate = Proc.buildSupplyCrate;
export const SUPPLY_CRATE_SIZE = Proc.SUPPLY_CRATE_SIZE;

// 有精细模型的种类；height 是待机总高（米）
//   四足：自动认腿、头、尾，用代码驱动步态
//   humanoid：人形骨骼，借主角那套动作（蓄力=大招起手、出招=过顶重劈、倒地=倒下）
//   rigid：机械 / 幽灵 / 商人，不绑骨骼，整体做动作；yaw 是模型自身朝向的修正（弧度）
const HD = {
  wolf: { url: '../../assets/models/creatures/wolf.glb?v=136', height: 1.15, gait: 2.3 },
  bear: { url: '../../assets/models/creatures/bear.glb?v=136', height: 2.0, gait: 1.5 },
  raider: { humanoid: true, height: 1.84, weapon: 'crowbar' },
  zombie: { humanoid: true, height: 1.8, noWeapon: true },
  snowbot: { url: '../../assets/models/creatures/snowbot.glb?v=136', height: 2.2, rigid: 'mech' },
  spider: { url: '../../assets/models/creatures/spider.glb?v=136', height: 1.3, rigid: 'mech' },
  worm: { url: '../../assets/models/creatures/worm.glb?v=136', height: 2.5, rigid: 'worm', yaw: -Math.PI * 0.3 },
  wraith: { url: '../../assets/models/creatures/wraith.glb?v=136', height: 2.25, rigid: 'ghost' },
  yeti_merchant: { url: '../../assets/models/creatures/yeti_merchant.glb?v=136', height: 2.35, rigid: 'merchant' },
  rat_doctor: { url: '../../assets/models/creatures/rat_doctor.glb?v=136', height: 1.75, rigid: 'merchant' },
  scrap_bot: { url: '../../assets/models/creatures/scrap_bot.glb?v=136', height: 1.9, rigid: 'merchant' },
  fog_pawn: { url: '../../assets/models/creatures/fog_pawn.glb?v=136', height: 2.05, rigid: 'merchant' },
};
// 只启用磁盘上已经有模型的种类（下面 preload 时按实际加载结果决定）

const templates = {};
let libs = null;
const kindLoads = {};
/**
 * 按种类加载精细模型。手机上不能一次把十几个模型（每个 1.5～3MB、带 2K 贴图）全塞进显存，
 * 所以只加载这一段路真会碰到的怪物和摊主；不传 kinds 时（检查页）才全部加载。
 */
export function preloadCreatures(kinds = Object.keys(HD)) {
  if (!libs) {
    libs = Promise.all([
      import('../../vendor/three/addons/loaders/GLTFLoader.js'),
      import('../../vendor/three/addons/utils/SkeletonUtils.js?v=136'),
    ]);
  }
  return Promise.all(kinds.filter((k) => HD[k]).map((kind) => {
    if (!kindLoads[kind]) {
      const d = HD[kind];
      kindLoads[kind] = libs.then(([{ GLTFLoader }, SU]) => (d.humanoid ? preloadHumanoid(kind) : new Promise((res) => {
        new GLTFLoader().load(new URL(d.url, import.meta.url).href,
          (g) => { templates[kind] = { scene: g.scene, SU }; res(true); },
          undefined, () => res(false));   // 没有这个文件：用程序化模型
      }))).catch((e) => { console.warn('精细怪物加载失败：', kind, e); return false; });
    }
    return kindLoads[kind];
  }));
}
/** 这个种类的精细模型已经能用了吗（还没加载好时先用程序化模型顶上） */
export function hasCreature(kind) {
  const d = HD[kind];
  if (!d) return false;
  return d.humanoid ? hasHumanoid(kind) : !!templates[kind];
}

const ease = (u) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };

export function buildCreature(THREE, kind) {
  const def = HD[kind];
  if (def && def.humanoid && hasHumanoid(kind)) return buildHumanoidCreature(THREE, kind, def);
  const tpl = templates[kind];
  if (!tpl) return Proc.buildCreature(THREE, kind);
  if (def.rigid) return buildRigidCreature(THREE, kind, def, tpl);
  const info = CREATURE_INFO[kind] || {};

  const group = new THREE.Group();
  group.name = 'creatureHD_' + kind;
  const holder = new THREE.Group();     // 转向 + 缩放
  const model = tpl.SU.clone(tpl.scene);
  holder.add(model);
  group.add(holder);

  // 材质各自一份（受击闪白互不影响）；毛发不反光
  const mats = [];
  model.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false;
    o.material = o.material.clone();
    if ('roughness' in o.material) o.material.roughness = 1;
    if ('metalness' in o.material) o.material.metalness = 0;
    o.material.emissive = new THREE.Color(0, 0, 0);
    mats.push(o.material);
  });

  const bones = [];
  model.traverse((o) => { if (o.isBone) bones.push(o); });
  const v = new THREE.Vector3(), v2 = new THREE.Vector3();
  const gpos = (o, out) => { o.getWorldPosition(out); group.worldToLocal(out); return out; };

  // —— 朝向：从尾端指向头端的方向转到 +Z ——
  group.updateMatrixWorld(true);
  const leaves = bones.filter((b) => !b.children.some((c) => c.isBone));
  // 骨头末端位置：叶子骨用「父→自己」方向外推一点
  const endPos = (b) => gpos(b, new THREE.Vector3());
  let minY = Infinity, maxY = -Infinity;
  for (const b of bones) { const p = endPos(b); minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y); }
  const tallOf = maxY - minY;
  const groundLeaves = leaves.filter((b) => endPos(b).y < minY + tallOf * 0.35);
  const highLeaves = leaves.filter((b) => !groundLeaves.includes(b));
  // 头 / 尾：离地高的叶子里，相距最远的一对；脊柱那头更粗壮的算头——用「到最近腿根」判断：头离前腿近
  let head = null, tail = null, best = -1;
  for (const a of highLeaves) for (const c of highLeaves) {
    const d = endPos(a).distanceTo(endPos(c));
    if (d > best) { best = d; head = a; tail = c; }
  }
  // 骨链从根到某骨
  const chainTo = (b) => { const out = []; let p = b; while (p && p.isBone) { out.unshift(p); p = p.parent; } return out; };
  // 链长：头链比尾链长（脖子 + 头 + 吻部）；Tripo 骨骼名里带 Head / Tail 的直接认
  const named = (re) => bones.find((b) => re.test(b.name));
  const headNamed = named(/head/i), tailNamed = named(/tail/i);
  if (headNamed && tailNamed && head && tail) {
    const hc = chainTo(head), tc = chainTo(tail);
    if (tc.includes(headNamed) || hc.includes(tailNamed)) { const t = head; head = tail; tail = t; }
  }
  if (head && tail) {
    const f = endPos(head).sub(endPos(tail)); f.y = 0;
    holder.rotation.y = -Math.atan2(f.x, f.z);
  }
  // 缩放、落地、居中（按蒙皮后的真实顶点）
  group.updateMatrixWorld(true);
  let box = new THREE.Box3().setFromObject(model, true);
  const sc = def.height / Math.max(0.01, box.max.y - box.min.y);
  holder.scale.setScalar(sc);
  group.updateMatrixWorld(true);
  box = new THREE.Box3().setFromObject(model, true);
  holder.position.set(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);
  group.updateMatrixWorld(true);

  // —— 认骨骼 ——
  const headChain = head ? chainTo(head) : [];
  const tailChain = tail ? chainTo(tail) : [];
  // 脊柱：头链和尾链的公共前缀之后、到头链里第一节「离地明显比肩高」之前
  let common = 0;
  while (common < headChain.length && headChain[common] === tailChain[common]) common++;
  const spine = headChain.slice(0, Math.max(1, common));
  const neckHead = headChain.slice(common);
  const tailBones = tailChain.slice(common);
  // 腿：每个着地叶子往上走，直到碰到脊柱 / 头链 / 尾链上的骨头
  const onAxis = new Set([...headChain, ...tailChain]);
  const legs = [];
  let zSum = 0;
  for (const leaf of groundLeaves) {
    const chain = [];
    let p = leaf;
    while (p && p.isBone && !onAxis.has(p)) { chain.unshift(p); p = p.parent; }
    if (chain.length < 2) continue;
    const root = gpos(chain[0], new THREE.Vector3());
    legs.push({ chain, root });
    zSum += root.z;
  }
  const zMid = legs.length ? zSum / legs.length : 0;
  for (const L of legs) {
    L.front = L.root.z > zMid;
    L.side = L.root.x >= 0 ? 1 : -1;
    // 小跑：对角两条腿同相
    L.phase = (L.front === (L.side > 0)) ? 0 : Math.PI;
  }

  // 记静止姿势 + 每根骨头本地坐标里的三条「group 轴」
  const rest = new Map();
  const qInvW = new THREE.Quaternion(), qW = new THREE.Quaternion();
  for (const b of bones) {
    b.getWorldQuaternion(qW);
    group.getWorldQuaternion(qInvW).invert();
    qW.premultiply(qInvW);
    const inv = qW.clone().invert();
    rest.set(b, {
      q: b.quaternion.clone(), p: b.position.clone(),
      ax: new THREE.Vector3(1, 0, 0).applyQuaternion(inv),
      ay: new THREE.Vector3(0, 1, 0).applyQuaternion(inv),
      az: new THREE.Vector3(0, 0, 1).applyQuaternion(inv),
    });
  }
  const rootBone = bones.find((b) => !b.parent || !b.parent.isBone);
  const rootScale = new THREE.Vector3();
  rootBone.parent.getWorldScale(rootScale);
  group.getWorldScale(v2);
  const unit = v2.y / rootScale.y;    // group 里 1 米 = 根骨骼父级坐标里多少单位
  const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qc = new THREE.Quaternion();
  // 绕 group 的 X（俯仰）/ Y（左右转）/ Z（侧翻）轴转
  function rot(b, pitch = 0, yaw = 0, roll = 0) {
    const r = rest.get(b);
    b.quaternion.copy(r.q);
    if (pitch) b.quaternion.multiply(qa.setFromAxisAngle(r.ax, pitch));
    if (yaw) b.quaternion.multiply(qb.setFromAxisAngle(r.ay, yaw));
    if (roll) b.quaternion.multiply(qc.setFromAxisAngle(r.az, roll));
  }

  // 平滑的姿态参数
  const P = { drop: 0, lift: 0, fwd: 0, pitch: 0, headP: 0, headY: 0, gait: 0, reach: 0, crouch: 0, tail: 0, roll: 0, flinch: 0 };
  const T = { ...P };
  let first = true, gaitPh = 0;
  const white = new THREE.Color(1, 1, 1), black = new THREE.Color(0, 0, 0);

  function update(dt, t, state, stateTime) {
    dt = Math.max(0, Math.min(0.1, dt || 0));
    t = t || 0;
    const st = Math.max(0, stateTime || 0);
    for (const k in T) T[k] = 0;
    const br = Math.sin(t * 1.9);
    T.headY = 0.12 * Math.sin(t * 0.7);
    T.tail = 0.18 * Math.sin(t * 2.2);
    T.headP = 0.04 * br;
    switch (state) {
      case 'walk': T.gait = 1; T.headP = 0.08; T.tail = 0.25 * Math.sin(t * 4.4); break;
      case 'windup': {
        const w = ease(st / 0.75);
        T.crouch = w; T.drop = -0.1 * w; T.pitch = 0.12 * w; T.headP = 0.28 * w; T.headY = 0;
        T.fwd = -0.18 * w; T.tail = 0;
        T.lift = 0.006 * Math.sin(t * 47) * ease((st - 0.35) / 0.4); // 发力前的颤抖
        break;
      }
      case 'strike': { const s = ease(st / 0.12); T.reach = s; T.pitch = -0.1 * s; T.headP = -0.25 * s; T.fwd = 0.25 * s; T.lift = 0.06 * s; T.headY = 0; break; }
      case 'recover': { const r = 1 - ease((st - 0.35) / 0.5); T.reach = 0.35 * r; T.headP = -0.05 * r; T.crouch = 0.2 * r; break; }
      case 'hit': { const h = st < 0.05 ? st / 0.05 : Math.max(0, 1 - (st - 0.05) / 0.2); T.flinch = h; T.fwd = -0.12 * h; T.headP = -0.3 * h; break; }
      case 'die': { const d = ease(st / 1.1); T.roll = d; T.drop = -0.05 * d; T.headP = 0.35 * d; T.tail = 0; T.headY = 0; break; }
      default: break;
    }
    const rate = state === 'strike' ? 34 : state === 'hit' ? 30 : state === 'die' ? 10 : 9;
    const a = first ? 1 : 1 - Math.exp(-dt * rate);
    for (const k in T) P[k] += (T[k] - P[k]) * a;
    first = false;
    gaitPh += dt * def.gait * Math.PI * 2 * (state === 'walk' ? 1 : 0.0);

    // 全身：根骨骼位移 + 倒地侧翻
    const r0 = rest.get(rootBone);
    rootBone.position.copy(r0.p);
    const bob = P.gait * 0.025 * Math.abs(Math.sin(gaitPh)) + 0.006 * br * (1 - P.gait);
    rootBone.position.y += (P.drop + P.lift + bob) * unit;
    rootBone.position.z += P.fwd * unit;
    rot(rootBone, P.pitch * 0.4, 0, P.roll * 1.35);

    // 脊柱：蓄力时前低后高、扑出去时伸展
    spine.forEach((b, i) => { if (b !== rootBone) rot(b, P.pitch * 0.25 - P.flinch * 0.06, P.gait * 0.03 * Math.sin(gaitPh + i), 0); });
    // 脖子和头：低头蓄力、扑咬时前伸、受击仰头
    neckHead.forEach((b, i) => {
      const k = i / Math.max(1, neckHead.length - 1);
      rot(b, (P.headP + P.gait * 0.05 * Math.sin(gaitPh * 2)) * (0.55 - 0.3 * k), P.headY * 0.5, 0);
    });
    // 尾巴：左右甩，倒地后垂下
    tailBones.forEach((b, i) => rot(b, 0.1 * P.roll, P.tail * (0.5 + i * 0.2), 0));
    // 腿
    for (const L of legs) {
      const sw = Math.sin(gaitPh + L.phase);
      const swing = P.gait * 0.42 * sw;
      const lift = P.gait * Math.max(0, Math.cos(gaitPh + L.phase)) * 0.55;
      let upper = -swing;
      let bend = lift;
      if (L.front) {
        upper += -0.55 * P.reach + 0.25 * P.crouch;     // 扑：前腿前伸；蓄力：前腿收
        bend += 0.6 * P.crouch + 0.3 * P.reach;
      } else {
        upper += 0.35 * P.reach - 0.3 * P.crouch;       // 扑：后腿蹬直往后
        bend += 0.5 * P.crouch;
      }
      upper += P.roll * 0.4 * L.side;
      L.chain.forEach((b, i) => {
        if (i === 0) rot(b, upper, 0, 0);
        else {
          // 关节交替弯：前腿膝往后弯，后腿跗关节往前弯
          const dir = (i % 2 === 1 ? 1 : -1) * (L.front ? 1 : -1);
          rot(b, dir * bend * (i === 1 ? 1 : 0.6), 0, 0);
        }
      });
    }

    // 受击闪白
    const f = state === 'hit' ? Math.max(0, 1 - st / 0.16) : 0;
    for (const m of mats) m.emissive.copy(black).lerp(white, f * 0.6);
  }
  update(0, 0, 'idle', 0);

  return {
    group, height: def.height, radius: info.radius || 0.75, update, kind, hd: true,
    dispose() { for (const m of mats) m.dispose(); },
  };
}


// —— 人形怪：借主角动作 ——
function buildHumanoidCreature(THREE, kind, def) {
  const info = CREATURE_INFO[kind] || {};
  const h = buildHumanoid(THREE, kind, { coat: 'cotton', weapon: def.weapon || 'crowbar' }, { height: def.height, noWeapon: !!def.noWeapon, noTint: true });
  const group = new THREE.Group();
  group.name = 'creatureHD_' + kind;
  h.group.rotation.y = Math.PI;      // 人物模型面朝 -Z，怪物约定面朝 +Z
  group.add(h.group);
  const mats = [];
  h.group.traverse((o) => { if (o.isSkinnedMesh) mats.push(...(Array.isArray(o.material) ? o.material : [o.material])); });
  function update(dt, t, state, st) {
    st = Math.max(0, st || 0);
    let s = 'idle', ts = st;
    switch (state) {
      case 'walk': s = 'run'; break;
      case 'windup': s = 'skill'; ts = Math.min(0.42, st * 0.5); break;     // 大招起手：蓄力举起，停在出手前
      case 'strike': s = 'attack3'; ts = Math.min(0.35, 0.1 + st); break;   // 过顶重劈
      case 'recover': s = 'idle'; break;
      case 'hit': s = 'hit'; ts = Math.min(0.3, st); break;
      case 'die': s = 'down'; ts = Math.min(0.6, st * 0.6); break;
      case 'greet': s = 'victory'; break;
      default: s = 'idle';
    }
    h.update(dt, t, s, ts);
    const f = state === 'hit' ? Math.max(0, 1 - st / 0.16) : 0;
    for (const m of mats) if (m.emissive) m.emissive.setScalar(f * 0.5);
  }
  update(0, 0, 'idle', 0);
  return { group, height: def.height, radius: info.radius || 0.45, update, kind, hd: true, dispose() { h.dispose(); } };
}

// —— 不绑骨骼的精细怪：整体做动作 ——
function buildRigidCreature(THREE, kind, def, tpl) {
  const info = CREATURE_INFO[kind] || {};
  const group = new THREE.Group();
  group.name = 'creatureHD_' + kind;
  const pivot = new THREE.Group();     // 动作都做在这里（绕脚底中心）
  const holder = new THREE.Group();
  const model = tpl.scene.clone(true);
  holder.add(model); pivot.add(holder); group.add(pivot);
  holder.rotation.y = def.yaw || 0;
  const mats = [];
  model.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true; o.receiveShadow = true;
    o.material = o.material.clone();
    if (def.rigid !== 'mech' && 'roughness' in o.material) { o.material.roughness = 1; o.material.metalness = 0; }
    if (def.rigid === 'ghost') { o.material.transparent = true; o.material.opacity = 0.92; o.material.depthWrite = true; }
    o.material.emissive = o.material.emissive || new THREE.Color(0, 0, 0);
    mats.push(o.material);
  });
  group.updateMatrixWorld(true);
  let box = new THREE.Box3().setFromObject(model);
  const sc = def.height / Math.max(0.01, box.max.y - box.min.y);
  holder.scale.setScalar(sc);
  group.updateMatrixWorld(true);
  box = new THREE.Box3().setFromObject(model);
  holder.position.set(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);
  const P = { pitch: 0, roll: 0, z: 0, y: 0, sq: 0, yaw: 0, fade: 0 };
  const T = { ...P };
  let first = true;
  const ghost = def.rigid === 'ghost', worm = def.rigid === 'worm', merchant = def.rigid === 'merchant';
  function update(dt, t, state, st) {
    dt = Math.max(0, Math.min(0.1, dt || 0)); t = t || 0; st = Math.max(0, st || 0);
    for (const k in T) T[k] = 0;
    const br = Math.sin(t * 1.8);
    T.sq = 0.012 * br;
    if (ghost) { T.y = 0.25 + 0.08 * Math.sin(t * 1.3); T.roll = 0.04 * Math.sin(t * 0.9); }
    if (worm) { T.pitch = 0.05 * Math.sin(t * 1.1); T.roll = 0.06 * Math.sin(t * 0.8); }
    if (merchant) { T.yaw = 0.08 * Math.sin(t * 0.5); }
    switch (state) {
      case 'walk': T.y += 0.03 * Math.abs(Math.sin(t * 7)); T.roll += 0.04 * Math.sin(t * 7); break;
      case 'windup': { const w = ease(st / 0.75); T.pitch = -0.16 * w; T.sq = -0.04 * w; T.z = -0.2 * w; T.roll += 0.015 * Math.sin(t * 45) * w; break; }
      case 'strike': { const k = ease(st / 0.12); T.pitch = 0.28 * k; T.z = 0.45 * k; break; }
      case 'recover': { const r = 1 - ease((st - 0.35) / 0.5); T.pitch = 0.12 * r; break; }
      case 'hit': { const h = st < 0.05 ? st / 0.05 : Math.max(0, 1 - (st - 0.05) / 0.2); T.pitch = -0.14 * h; T.z = -0.12 * h; break; }
      case 'die': {
        const d = ease(st / 1.1);
        if (ghost) { T.fade = d; T.y = 0.25 - 0.2 * d; }
        else if (worm) { T.y = -def.height * 0.85 * d; }          // 缩回冰里
        else { T.roll = (Math.PI / 2) * d; T.y = -0.05 * d; }      // 侧翻倒地
        break;
      }
      case 'greet': { const g = ease(st / 0.35) * (1 - ease((st - 2.2) / 0.5)); T.pitch = 0.3 * g; break; }
      default: break;
    }
    const rate = state === 'strike' ? 34 : state === 'hit' ? 30 : state === 'die' ? 8 : 9;
    const a = first ? 1 : 1 - Math.exp(-dt * rate);
    for (const k in T) P[k] += (T[k] - P[k]) * a;
    first = false;
    pivot.position.set(0, P.y, P.z);
    pivot.rotation.set(P.pitch, P.yaw, P.roll);
    pivot.scale.set(1 - P.sq * 0.5, 1 + P.sq, 1 - P.sq * 0.5);
    const f = state === 'hit' ? Math.max(0, 1 - st / 0.16) : 0;
    for (const m of mats) {
      m.emissive.setScalar(f * 0.55);
      if (ghost) m.opacity = 0.92 * (1 - P.fade);
    }
  }
  update(0, 0, 'idle', 0);
  return { group, height: def.height, radius: info.radius || 0.8, update, kind, hd: true, dispose() { for (const m of mats) m.dispose(); } };
}
