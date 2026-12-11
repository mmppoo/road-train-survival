// 路边遭遇舞台：停车后在车前的路面上摆出怪物、人物、宝箱（或宝箱怪）、路边摊和店主，
// 按引擎给的状态播动作，并在打架、开箱、逛摊时接管镜头。
// 由 roadScene3d.js 创建；模型来自 creatureModels.js / heroModel.js / roadsideProps.js（按需加载）。
// 坐标：车停在右侧路肩（x≈3.4，z=0），车头朝 -Z；打架在车前方的路面上进行。

const FIGHT_HERO = { x: 0.9, z: -5.4 };
const FIGHT_MON = { x: 0.5, z: -9.2 };
const CHEST_POS = { x: 0.5, z: -9.2 }; // 和打架时怪物站的位置一样：宝箱怪就从箱子原地扑出来
const SHOP_POS = { x: 7.6, z: -13 };

export function createEncounterStage(THREE, scene, camera) {
  let mods = null;
  let loading = null;
  const load = () => {
    if (!loading) {
      loading = Promise.all([
        import('./creatureModels.js?v=128'),
        import('./heroModel.js?v=128'),
        import('./roadsideProps.js?v=128'),
      ]).then(([c, h, p]) => { mods = { c, h, p }; }).catch((e) => { console.warn('遭遇模型加载失败：', e); });
    }
    return loading;
  };

  let enc = null;          // 主程序给的遭遇描述
  let hero = null;         // { api, gearKey }
  let creature = null;     // { api, kind }
  let prop = null;         // { api, kind }
  let merchant = null;     // { api, kind }
  let heroPos = { x: 3.4, z: -0.4 };
  let heroFacing = 0;
  let camOverride = null;
  const camPos = new THREE.Vector3();
  const camLook = new THREE.Vector3();
  let camBlend = 0;
  let localT = 0;
  const tmp = new THREE.Vector3();

  function clearObj(o) {
    if (!o) return;
    scene.remove(o.api.group);
    o.api.group.traverse((m) => {
      if (m.isMesh) {
        m.geometry?.dispose?.();
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        for (const mat of mats) { mat?.map?.dispose?.(); mat?.dispose?.(); }
      }
    });
  }
  function ensureHero(gear) {
    if (!mods) return null;
    const key = `${gear.coat}|${gear.weapon}`;
    if (!hero) {
      const api = mods.h.buildHero(THREE, gear);
      api.group.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
      scene.add(api.group);
      hero = { api, gearKey: key };
    } else if (hero.gearKey !== key) {
      hero.api.setGear(gear);
      hero.gearKey = key;
    }
    return hero;
  }
  function ensureCreature(kind) {
    if (!mods) return null;
    if (creature && creature.kind === kind) return creature;
    clearObj(creature);
    const api = mods.c.buildCreature(THREE, kind);
    api.group.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    scene.add(api.group);
    creature = { api, kind };
    return creature;
  }
  function ensureProp(kind) {
    if (!mods) return null;
    if (prop && prop.kind === kind) return prop;
    clearObj(prop);
    const api = mods.p.buildRoadsideProp(THREE, kind);
    api.group.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    scene.add(api.group);
    prop = { api, kind };
    return prop;
  }
  function ensureMerchant(kind) {
    if (!mods || !kind) { clearObj(merchant); merchant = null; return null; }
    if (merchant && merchant.kind === kind) return merchant;
    clearObj(merchant);
    const api = mods.c.buildCreature(THREE, kind);
    api.group.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    scene.add(api.group);
    merchant = { api, kind };
    return merchant;
  }

  function set(next) {
    const kindChanged = (enc?.kind || null) !== (next?.kind || null);
    enc = next;
    if (enc) load();
    if (!enc) {
      clearObj(hero); hero = null;
      clearObj(creature); creature = null;
      clearObj(prop); prop = null;
      clearObj(merchant); merchant = null;
      camOverride = null;
      return;
    }
    if (kindChanged) localT = 0;
    if (enc.kind !== 'shop') { clearObj(merchant); merchant = null; }
    if (enc.kind === 'monster' || enc.kind === 'fight') { if (prop && prop.kind !== 'chest') { clearObj(prop); prop = null; } }
    if (enc.kind === 'shop' && creature) { clearObj(creature); creature = null; }
  }

  const smoothTo = (cur, target, rate, dt) => cur + (target - cur) * (1 - Math.exp(-rate * dt));

  /** 每帧调用。ctx: { carX, carL, dt, t } */
  function update(dt, t, ctx) {
    if (!enc) { camBlend = smoothTo(camBlend, 0, 4, dt); return; }
    localT += dt;
    if (!mods) { camOverride = null; return; }
    const carX = ctx.carX ?? 3.4;
    const doorX = carX - 1.1;

    if (enc.kind === 'monster' || enc.kind === 'fight') {
      const c = ensureCreature(enc.model);
      const f = enc.fight;
      // 怪物位置：出招时往前扑一段
      let mz = FIGHT_MON.z;
      let mx = FIGHT_MON.x;
      const mState = f ? f.monsterState : (localT < 1.6 ? 'walk' : 'idle');
      const mT = f ? f.monsterT : localT;
      if (!f) mz = FIGHT_MON.z - Math.max(0, 1.6 - localT) * 3; // 从远处走过来
      if (mState === 'strike') mz += Math.sin(Math.min(1, mT / 0.3) * Math.PI) * 1.8;
      if (mState === 'walk' && f) mz -= Math.max(0, 1.4 - mT) * 2.2;
      c.api.group.position.set(mx, 0, mz);
      c.api.group.rotation.y = Math.atan2(heroPos.x - mx, heroPos.z - mz); // 正面（+Z）朝人物
      c.api.update(dt, t, mState, mT);

      if (f) {
        const h = ensureHero({ coat: f.coat, weapon: f.weapon });
        // 人物位置：先从车门跳下，走到打架的位置；闪避时左右翻滚
        let tx = FIGHT_HERO.x;
        let tz = FIGHT_HERO.z;
        if (f.heroState === 'exit') { tx = doorX; tz = -0.4; }
        if (f.heroState === 'dodgeL' || f.heroState === 'dodgeR') {
          const k = Math.sin(Math.min(1, f.heroT / 0.42) * Math.PI);
          tx += (f.heroState === 'dodgeL' ? -1.5 : 1.5) * k;
        }
        if (f.heroState === 'hit') tz += 0.35 * Math.sin(Math.min(1, f.heroT / 0.3) * Math.PI);
        const rate = f.heroState === 'exit' ? 30 : (f.heroState.startsWith('dodge') ? 18 : 5);
        heroPos.x = smoothTo(heroPos.x, tx, rate, dt);
        heroPos.z = smoothTo(heroPos.z, tz, rate, dt);
        const moving = Math.hypot(tx - heroPos.x, tz - heroPos.z) > 0.25 && !f.heroState.startsWith('dodge');
        h.api.group.position.set(heroPos.x, 0, heroPos.z);
        heroFacing = Math.atan2(mx - heroPos.x, mz - heroPos.z) + Math.PI; // 人物正面是 -Z
        h.api.group.rotation.y = heroFacing;
        h.api.update(dt, t, moving && f.heroState === 'idle' ? 'run' : f.heroState, f.heroT);
        // 镜头：人物右后上方，看向怪物
        camPos.set(heroPos.x + 1.5, 2.25, heroPos.z + 3.9);
        camLook.set((heroPos.x + mx) / 2, 1.15, mz + 0.4);
        camOverride = { fov: 52 };
      } else {
        if (hero) { clearObj(hero); hero = null; }
        heroPos = { x: doorX, z: -0.4 };
        camOverride = null; // 怪物拦路时仍用追尾镜头，看它走过来
      }
      if (prop && enc.fight && enc.fight.fromChest) {
        prop.api.group.visible = false; // 宝箱怪就是那个箱子
      }
    } else if (enc.kind === 'chest') {
      const p = ensureProp('chest');
      p.api.group.position.set(CHEST_POS.x, 0, CHEST_POS.z);
      p.api.group.rotation.y = -Math.PI / 2; // 正面（+X）转向镜头（+Z）
      p.api.group.visible = true;
      p.api.update(dt, t, enc.open01 || 0);
      if (enc.heroOut) {
        const h = ensureHero(enc.gear || { coat: 'cotton', weapon: 'crowbar' });
        const tx = CHEST_POS.x + 0.2;
        const tz = CHEST_POS.z + 1.4;
        heroPos.x = smoothTo(heroPos.x, tx, 3.5, dt);
        heroPos.z = smoothTo(heroPos.z, tz, 3.5, dt);
        const moving = Math.hypot(tx - heroPos.x, tz - heroPos.z) > 0.2;
        h.api.group.position.set(heroPos.x, 0, heroPos.z);
        h.api.group.rotation.y = Math.atan2(CHEST_POS.x - heroPos.x, CHEST_POS.z - heroPos.z) + Math.PI;
        h.api.update(dt, t, moving ? 'run' : (enc.open01 > 0 ? 'attack1' : 'idle'), moving ? localT : Math.min(0.3, (enc.open01 || 0) * 0.3));
        camPos.set(heroPos.x + 1.6, 2.0, heroPos.z + 3.2);
        camLook.set(CHEST_POS.x, 0.5, CHEST_POS.z);
        camOverride = { fov: 50 };
      } else {
        if (hero) { clearObj(hero); hero = null; }
        heroPos = { x: doorX, z: -0.4 };
        camOverride = null;
      }
    } else if (enc.kind === 'shop') {
      const p = ensureProp(enc.prop);
      p.api.group.position.set(SHOP_POS.x, 0, SHOP_POS.z);
      p.api.group.rotation.y = Math.PI; // 摊位开口（+X）朝向公路（-X）
      p.api.update(dt, t, 0);
      const m = ensureMerchant(enc.merchant);
      if (m) {
        m.api.group.position.set(SHOP_POS.x - 1.7, 0, SHOP_POS.z + 0.2);
        m.api.group.rotation.y = -Math.PI / 2; // 正面（+Z）转向公路（-X）
        m.api.update(dt, t, localT < 1.6 && enc.browsing ? 'greet' : 'idle', localT);
      }
      if (enc.browsing) {
        camPos.set(2.6, 2.3, -5.2);
        camLook.set(SHOP_POS.x - 1.2, 1.4, SHOP_POS.z);
        camOverride = { fov: 50 };
      } else camOverride = null;
    }
  }

  /** 镜头接管：返回 true 表示已经设置好 camera */
  function applyCamera(dt) {
    const want = camOverride ? 1 : 0;
    camBlend = smoothTo(camBlend, want, 3, dt);
    if (camBlend < 0.01 || !camOverride && camBlend < 0.02) return false;
    if (!applyCamera.p) { applyCamera.p = camera.position.clone(); applyCamera.l = new THREE.Vector3(); }
    // 和追尾镜头按 camBlend 混合
    const chasePos = camera.position.clone();
    camera.getWorldDirection(tmp);
    const chaseLook = chasePos.clone().add(tmp.multiplyScalar(10));
    const pos = chasePos.lerp(camPos, camBlend);
    const look = chaseLook.lerp(camLook, camBlend);
    camera.position.copy(pos);
    camera.lookAt(look);
    if (camOverride) {
      camera.fov = camera.fov + (camOverride.fov - camera.fov) * camBlend;
      camera.updateProjectionMatrix();
    }
    return true;
  }

  /** 把舞台上某个角色头顶投到屏幕（0～1），给血条和飘字定位 */
  function project(which) {
    const o = which === 'hero' ? hero : which === 'monster' ? creature : null;
    if (!o) return null;
    const g = o.api.group;
    const h = o.api.height || 1.8;
    tmp.set(g.position.x, (which === 'hero' ? 1.9 : h + 0.25), g.position.z).project(camera);
    if (tmp.z > 1) return null;
    return { x: tmp.x * 0.5 + 0.5, y: -tmp.y * 0.5 + 0.5 };
  }

  return { set, update, applyCamera, project, isActive: () => !!enc, preload: load };
}
