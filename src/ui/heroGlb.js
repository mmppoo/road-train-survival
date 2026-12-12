// 精细主角：Tripo 生成、自动绑了 Mixamo 骨骼的人物模型（assets/models/hero/model.glb）。
// 动作不另做：heroModel.js 那套程序化动作照常在后台跑（身体隐藏，只留手里的武器），
// 每帧把它各关节的朝向复制到真骨骼上 —— 三连击、翻滚、大招、倒地、胜利全部沿用。
// 对外接口和 heroModel.buildHero 完全一样：buildHero(THREE, {coat, weapon}) → { group, setGear, update, dispose }。
// 精细模型没加载好（或加载失败）时自动退回程序化人物。

import * as Proc from './heroModel.js?v=135';
import { weatherMaterial } from './weathering.js?v=135';

export const HERO_COATS = Proc.HERO_COATS;
export const HERO_WEAPONS = Proc.HERO_WEAPONS;
export const HERO_STATE_DURATIONS = Proc.HERO_STATE_DURATIONS;

const HERO_HEIGHT = 1.76; // 和程序化人物一样高，武器、站位、镜头都不用改
// 人形模板：主角 + 人形怪（劫匪、冻僵尸）共用这套「借程序化动作」的做法
const TEMPLATE_URLS = {
  hero: '../../assets/models/hero/model.glb?v=135',
  raider: '../../assets/models/creatures/raider.glb?v=135',
  zombie: '../../assets/models/creatures/zombie.glb?v=135',
};
const templates = {};      // key -> { scene, SU }
const loadings = {};
let libs = null;
const loadLibs = () => libs || (libs = Promise.all([
  import('../../vendor/three/addons/loaders/GLTFLoader.js'),
  import('../../vendor/three/addons/utils/SkeletonUtils.js?v=135'),
]));

/** 预加载某个人形模板；失败不抛错，之后退回程序化模型 */
export function preloadHumanoid(key) {
  if (!loadings[key]) {
    const url = TEMPLATE_URLS[key];
    loadings[key] = !url ? Promise.resolve(false) : loadLibs().then(([{ GLTFLoader }, SU]) => new Promise((res) => {
      new GLTFLoader().load(new URL(url, import.meta.url).href, (gltf) => { templates[key] = { scene: gltf.scene, SU }; res(true); },
        undefined, (err) => { console.warn(`精细人形模型 ${key} 加载失败，改用程序化模型：`, err); res(false); });
    })).catch((e) => { console.warn('精细人形模型加载失败：', e); return false; });
  }
  return loadings[key];
}
export const hasHumanoid = (key) => !!templates[key];
/** 预加载主角（舞台 preload 时调用） */
export function preloadHero() { return preloadHumanoid('hero'); }

// 外衣换色：贴图里靛蓝色的棉袄部分换成各外衣的主色，脸、裤子、皮带、手套不动
const COAT_TINT = {
  cotton: null,
  army: { color: '#4b5a32', amount: 1 },   // 军大衣：橄榄绿
  down: { color: '#7a2a24', amount: 1 },   // 羽绒服：深酒红
  polar: { color: '#c8551c', amount: 1 },  // 极地服：救援橙
  heated: { color: '#2e3238', amount: 1, glow: '#ff7a2a' }, // 电热：炭灰 + 加热条透橙光
};

// Mixamo 骨骼名（去掉 mixamorig 前缀）→ 程序化关节
function jointFor(J, name) {
  switch (name) {
    case 'Hips': return J.hips;
    case 'Spine2': return J.spine;
    case 'Neck': return J.head;
    case 'RightArm': return J.R.sh;
    case 'RightForeArm': return J.R.el;
    case 'RightHand': return J.R.wr;
    case 'LeftArm': return J.L.sh;
    case 'LeftForeArm': return J.L.el;
    case 'LeftHand': return J.L.wr;
    case 'RightUpLeg': return J.RL.th;
    case 'RightLeg': return J.RL.kn;
    case 'RightFoot': return J.RL.an;
    case 'LeftUpLeg': return J.LL.th;
    case 'LeftLeg': return J.LL.kn;
    case 'LeftFoot': return J.LL.an;
    default: return null;
  }
}
// 需要对齐「骨头指向」的：上臂指向肘、前臂指向腕、大腿指向膝、小腿指向踝
function dirPair(J, name) {
  switch (name) {
    case 'RightArm': return [J.R.sh, J.R.el];
    case 'RightForeArm': return [J.R.el, J.R.wr];
    case 'LeftArm': return [J.L.sh, J.L.el];
    case 'LeftForeArm': return [J.L.el, J.L.wr];
    case 'RightUpLeg': return [J.RL.th, J.RL.kn];
    case 'RightLeg': return [J.RL.kn, J.RL.an];
    case 'LeftUpLeg': return [J.LL.th, J.LL.kn];
    case 'LeftLeg': return [J.LL.kn, J.LL.an];
    default: return null;
  }
}
const short = (n) => n.replace(/^mixamorig[:_]?/i, '').replace(/^.*:/, '');

export function buildHero(THREE, gear = {}) { return buildHumanoid(THREE, 'hero', gear); }

/** 人形模型：key 选模板；opts.height 身高（米）；opts.noWeapon 不拿武器；opts.noTint 不换外衣颜色 */
export function buildHumanoid(THREE, key, gear = {}, hopts = {}) {
  const template = templates[key];
  if (!template) return Proc.buildHero(THREE, gear);
  const proc = Proc.buildHero(THREE, gear);
  const J = proc.joints;

  const group = new THREE.Group();
  group.name = key === 'hero' ? 'heroHD' : 'humanoidHD_' + key;
  group.add(proc.group);

  // 程序化身体全部隐藏（只留武器）
  const hideProcBody = () => {
    const wg = proc.weaponGroup;
    proc.group.traverse((o) => {
      if (!o.isMesh && !o.isSprite && !o.isPoints) return;
      let p = o, inWeapon = false;
      while (p) { if (p === wg) { inWeapon = true; break; } p = p.parent; }
      o.visible = inWeapon && !hopts.noWeapon;
      // 武器做旧：脏污、斑驳、锈点（发光件除外）
      if (inWeapon && o.isMesh && o.material?.isMeshStandardMaterial && !(o.material.emissiveIntensity > 0.5 && o.material.emissive?.getHex())) {
        weatherMaterial(o.material, { grime: 0.6, rust: 0.55, scale: 26 });
      }
    });
  };
  hideProcBody();

  // —— 精细模型 ——
  const model = template.SU.clone(template.scene);
  const holder = new THREE.Group();   // 缩放、转向（Tripo 模型面朝 +Z，游戏里人物面朝 -Z）
  holder.rotation.y = Math.PI;
  holder.add(model);
  group.add(holder);
  model.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model, true); // 按蒙皮后的真实顶点量，不用粗包围盒
  const sc = (hopts.height || HERO_HEIGHT) / Math.max(0.01, box.max.y - box.min.y);
  holder.scale.setScalar(sc);
  model.position.y = -box.min.y;
  model.position.x = -(box.min.x + box.max.x) / 2;
  model.position.z = -(box.min.z + box.max.z) / 2;

  // 脚下的柔和接触阴影：让人「踩」在路面上
  const blob = (() => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 64;
    const g = cv.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.25)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(cv);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, fog: true }));
    m.rotation.x = -Math.PI / 2; m.position.y = 0.012; m.renderOrder = 1;
    m.scale.set(0.95, 0.7, 1);
    return m;
  })();
  group.add(blob);
  const mats = [];
  model.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true; o.receiveShadow = true;
      o.frustumCulled = false; // 蒙皮网格动起来会超出原包围盒
      const arr = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of arr) if (!mats.includes(m)) mats.push(m);
    }
  });
  // 换色：材质各自一份（多个人物同屏时互不影响）
  const ownMats = new Map();
  model.traverse((o) => {
    if (!o.isMesh) return;
    o.material = Array.isArray(o.material) ? o.material.map((m) => own(m)) : own(o.material);
  });
  function own(m) {
    if (!ownMats.has(m)) {
      const c = m.clone();
      // 车灯从背后直打时布料容易发白：底色压一点，粗糙度拉满（棉布、毛线不反光）
      if (c.color) c.color.multiplyScalar(0.82);
      if ('roughness' in c) c.roughness = 1;
      if ('metalness' in c) c.metalness = 0;
      c.userData.tint = { uTint: { value: new THREE.Color('#ffffff') }, uTintAmt: { value: 0 }, uGlow: { value: new THREE.Color('#000000') } };
      c.onBeforeCompile = (sh) => {
        Object.assign(sh.uniforms, c.userData.tint);
        sh.fragmentShader = 'uniform vec3 uTint;\nuniform float uTintAmt;\nuniform vec3 uGlow;\n' + sh.fragmentShader.replace(
          '#include <map_fragment>',
          `#include <map_fragment>
          float coatMask = 0.0;
          {
            // 只改靛蓝色的布料：色相在蓝区、饱和度够；保留明暗和纹理
            vec3 cc = diffuseColor.rgb;
            float mx = max(cc.r, max(cc.g, cc.b)), mn = min(cc.r, min(cc.g, cc.b));
            float sat = (mx - mn) / max(mx, 1e-3);
            float blueish = smoothstep(0.02, 0.08, cc.b - max(cc.r, cc.g * 0.92)) * smoothstep(0.12, 0.3, sat);
            float lum = dot(cc, vec3(0.299, 0.587, 0.114));
            vec3 tinted = uTint * (lum * 2.4);
            coatMask = blueish;
            diffuseColor.rgb = mix(cc, tinted, blueish * uTintAmt);
          }`).replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
          totalEmissiveRadiance += uGlow * coatMask;`);
      };
      c.customProgramCacheKey = () => 'heroTint';
      ownMats.set(m, c);
    }
    return ownMats.get(m);
  }
  function applyCoat(id) {
    const t = hopts.noTint ? null : (COAT_TINT[id] || null);
    for (const m of ownMats.values()) {
      const u = m.userData.tint;
      if (t) { u.uTint.value.set(t.color); u.uTintAmt.value = t.amount; } else u.uTintAmt.value = 0;
      u.uGlow.value.set('#000000');
    }
  }

  // —— 骨骼对应 ——
  const bones = [];
  model.traverse((o) => { if (o.isBone) bones.push(o); });
  const byName = {};
  for (const b of bones) byName[short(b.name)] = b;
  const rootBone = bones.find((b) => !b.parent || !b.parent.isBone);

  // 记录「静止姿势」：程序化关节全归零时的朝向，和精细骨骼导入时的朝向（都在 group 坐标里）
  const qTmp = new THREE.Quaternion(), qTmp2 = new THREE.Quaternion(), qInvG = new THREE.Quaternion();
  const vA = new THREE.Vector3(), vB = new THREE.Vector3();
  function groupQ(o, out) { o.getWorldQuaternion(out); group.getWorldQuaternion(qInvG).invert(); return out.premultiply(qInvG); }
  function groupP(o, out) { o.getWorldPosition(out); group.worldToLocal(out); return out; }

  proc.update(0, 0, 'idle', 0);
  // 静止：把程序化关节都清零取朝向
  const procRest = new Map();
  const restSave = [];
  const zeroList = [J.move, J.roll, J.hips, J.spine, J.head, J.R.sh, J.R.el, J.R.wr, J.L.sh, J.L.el, J.L.wr, J.RL.th, J.RL.kn, J.RL.an, J.LL.th, J.LL.kn, J.LL.an];
  for (const j of zeroList) { restSave.push([j, j.quaternion.clone(), j.position.clone()]); j.quaternion.identity(); }
  J.move.position.set(0, 0, 0);
  group.updateMatrixWorld(true);
  for (const j of zeroList) procRest.set(j, groupQ(j, new THREE.Quaternion()));
  const procHipsRest = groupP(J.hips, new THREE.Vector3());
  const procAnkleRestY = Math.min(groupP(J.LL.an, new THREE.Vector3()).y, groupP(J.RL.an, new THREE.Vector3()).y);
  for (const [j, q, p] of restSave) { j.quaternion.copy(q); j.position.copy(p); }

  const glbRestW = new Map();   // 骨骼静止时在 group 里的朝向
  const glbRestL = new Map();   // 骨骼静止时的本地朝向
  const childDirL = new Map();  // 骨骼本地坐标里「指向子骨骼」的方向
  group.updateMatrixWorld(true);
  for (const b of bones) {
    glbRestW.set(b, groupQ(b, new THREE.Quaternion()));
    glbRestL.set(b, b.quaternion.clone());
    const kid = b.children.find((c) => c.isBone);
    if (kid) childDirL.set(b, kid.position.clone().normalize());
  }
  const hips = byName.Hips;
  const hipsRestPos = hips ? hips.position.clone() : null;
  const hipsRestGroupPos = hips ? groupP(hips, new THREE.Vector3()) : null;
  const footL = byName.LeftFoot, footR = byName.RightFoot;
  // 站直时：精细模型脚踝骨高度 - 程序化脚踝高度（程序化关节此刻已清零归位过，又恢复了；用静止记录算）
  // 触地点：脚踝骨、脚尖骨，记下站直时的高度
  let groundBias = 0;   // 建好后量一次：站姿下鞋底最低点离地多少，之后每帧一起扣掉
  const contacts = [];
  for (const n of ['LeftFoot', 'RightFoot', 'LeftToeBase', 'RightToeBase']) {
    if (byName[n]) contacts.push([byName[n], groupP(byName[n], new THREE.Vector3()).y]);
  }

  const wQ = new Map();
  const qDelta = new THREE.Quaternion(), qW = new THREE.Quaternion(), qFix = new THREE.Quaternion(), qParentInv = new THREE.Quaternion();
  const qSp0 = new THREE.Quaternion(), qSp1 = new THREE.Quaternion();
  const dCur = new THREE.Vector3(), dTgt = new THREE.Vector3();
  const pHand = new THREE.Vector3(), pHandHD = new THREE.Vector3(), pW = new THREE.Vector3();

  function deltaOf(j, out) {
    groupQ(j, out);
    return out.multiply(qTmp2.copy(procRest.get(j)).invert());
  }

  function retarget() {
    group.updateMatrixWorld(true);
    // 躯干上的三节脊柱在髋和胸之间插值
    deltaOf(J.hips, qSp0);
    deltaOf(J.spine, qSp1);
    // 根骨骼之上的父级（模型节点、holder）在 group 里的朝向
    const parentW = rootBone.parent ? groupQ(rootBone.parent, new THREE.Quaternion()) : new THREE.Quaternion();
    const walk = (b, pW) => {
      const n = short(b.name);
      let target = null;
      const j = jointFor(J, n);
      if (j) target = deltaOf(j, qDelta).multiply(glbRestW.get(b));
      else if (n === 'Spine' || n === 'Spine1') {
        target = qDelta.copy(qSp0).slerp(qSp1, n === 'Spine' ? 0.33 : 0.66).multiply(glbRestW.get(b));
      } else if (n === 'RightShoulder' || n === 'LeftShoulder') {
        // 锁骨分担一部分抬臂：手举过头时腋下、衣服侧面不会被拉成一大片
        const arm = n === 'RightShoulder' ? J.R.sh : J.L.sh;
        deltaOf(arm, qTmp);
        qTmp.premultiply(qTmp2.copy(qSp1).invert());              // 去掉躯干本身的转动，只留手臂相对躯干的抬起
        const lift = qTmp2.identity().slerp(qTmp, 0.22);
        target = qDelta.copy(qSp1).multiply(lift).multiply(glbRestW.get(b));
      }
      let w;
      if (target) {
        w = qW.copy(target);
        const pair = dirPair(J, n);
        if (pair && childDirL.has(b)) {
          groupP(pair[0], vA); groupP(pair[1], vB);
          dTgt.copy(vB).sub(vA).normalize();
          dCur.copy(childDirL.get(b)).applyQuaternion(w).normalize();
          qFix.setFromUnitVectors(dCur, dTgt);
          w.premultiply(qFix);
        }
        b.quaternion.copy(qParentInv.copy(pW).invert().multiply(w));
        w = w.clone();
      } else {
        b.quaternion.copy(glbRestL.get(b));
        w = pW.clone().multiply(b.quaternion);
      }
      for (const c of b.children) if (c.isBone) walk(c, w);
    };
    walk(rootBone, parentW);
    // 髋部位移：跳下、翻滚、倒地时整个人的位移
    if (hips && hipsRestPos) {
      groupP(J.hips, pW).sub(procHipsRest);
      // group 空间的位移换算到髋骨父级空间
      const par = hips.parent;
      const a = groupP(par, new THREE.Vector3());
      const target = hipsRestGroupPos.clone().add(pW);
      par.updateMatrixWorld(true);
      const local = group.localToWorld(target.clone());
      par.worldToLocal(local);
      hips.position.copy(local);
      void a;
      // 落地：精细模型腿比程序化人物短一点，照搬朝向后脚会悬空。
      // 让较低那只脚的高度跟程序化人物较低那只脚踝一致（扣掉两者站直时的高度差），整个人往下沉
      if (footL && footR) {
        group.updateMatrixWorld(true);
        // 精细模型：脚踝、脚尖各自比站直时抬高了多少，取最低的那个点（脚尖踮着时脚尖着地）
        let lift = 9;
        for (const [b, r] of contacts) lift = Math.min(lift, groupP(b, vA).y - r);
        const liftP = Math.min(groupP(J.LL.an, vA).y, groupP(J.RL.an, vB).y) - procAnkleRestY;
        const dy = lift - liftP + groundBias;
        if (Math.abs(dy) > 1e-4) {
          const w = group.localToWorld(groupP(hips, pW).clone());
          w.y -= dy * group.getWorldScale(vA).y;
          par.worldToLocal(w);
          hips.position.copy(w);
        }
      }
    }
    // 武器：程序化的手和精细模型的手不一定完全重合，把隐藏的程序化人物整体平移，让武器落在真手里
    const rh = byName.RightHand;
    if (rh) {
      group.updateMatrixWorld(true);
      proc.group.position.set(0, 0, 0);
      proc.group.updateMatrixWorld(true);
      groupP(J.R.hand, pHand);
      groupP(rh, pHandHD);
      const kid = rh.children.find((c) => c.isBone);
      if (kid) { groupP(kid, vA); pHandHD.lerp(vA, 0.6); } // 手掌中部
      proc.group.position.copy(pHandHD).sub(pHand);
    }
  }

  let coatId = gear.coat || 'cotton';
  applyCoat(coatId);

  function setGear(opts = {}) {
    proc.setGear(opts);
    hideProcBody();
    if (opts.coat && opts.coat !== coatId) { coatId = opts.coat; applyCoat(coatId); }
  }

  function update(dt = 0, t = 0, state = 'idle', stateTime = 0) {
    proc.group.position.set(0, 0, 0);
    proc.update(dt, t, state, stateTime);
    retarget();
    // 接触阴影跟着髋部走，跳起、翻滚离地时变淡
    if (hips) {
      groupP(hips, pW);
      blob.position.x = pW.x; blob.position.z = pW.z;
      const lowest = Math.min(...contacts.map(([b]) => groupP(b, vA).y));
      const k = Math.max(0, 1 - lowest / 0.6);
      blob.material.opacity = k;
      blob.scale.set(0.95 * (1.25 - 0.25 * k), 0.7 * (1.25 - 0.25 * k), 1);
    }
    // 电热外衣：加热条一呼一吸地透橙光
    const tint = COAT_TINT[coatId];
    if (tint && tint.glow) {
      const k = 0.06 + 0.04 * Math.sin(t * 2.4);
      for (const m of ownMats.values()) m.userData.tint.uGlow.value.set(tint.glow).multiplyScalar(k);
    }
  }
  update(0, 0, 'idle', 0);
  // 校准：按蒙皮后的真实顶点量一次鞋底最低点（只在建模型时算一次）
  {
    group.updateMatrixWorld(true);
    let minY = Infinity;
    const v = new THREE.Vector3();
    const gInv = new THREE.Matrix4().copy(group.matrixWorld).invert();
    model.traverse((o) => {
      if (!o.isSkinnedMesh) return;
      const pos = o.geometry.attributes.position;
      for (let i = 0; i < pos.count; i += 2) {
        o.getVertexPosition(i, v);
        v.applyMatrix4(o.matrixWorld).applyMatrix4(gInv);
        if (v.y < minY) minY = v.y;
      }
    });
    if (Number.isFinite(minY)) { groundBias = minY; update(0, 0, 'idle', 0); }
  }

  return {
    group,
    setGear,
    update,
    hd: true,
    get coat() { return coatId; },
    get weapon() { return proc.weapon; },
    dispose() {
      proc.dispose();
      blob.geometry.dispose(); blob.material.map.dispose(); blob.material.dispose();
      for (const m of ownMats.values()) m.dispose(); // 贴图是模板共用的，不释放
    },
  };
}
