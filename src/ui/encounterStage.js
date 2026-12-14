// 路边遭遇舞台：停车后在车前的路面上摆出怪物、人物、宝箱（或宝箱怪）、路边摊和店主，
// 按引擎给的状态播动作，并在打架、开箱、逛摊时接管镜头。
// 由 roadScene3d.js 创建；模型来自 creatureModels.js / heroModel.js / roadsideProps.js（按需加载）。
// 坐标：车停在右侧路肩（x≈3.4，z=0），车头朝 -Z；打架在车前方的路面上进行。

// 人物和怪物斜对角站位，镜头在人物右后上方，两个都看得全
const FIGHT_HERO = { x: 1.5, z: -5.7 };
const FIGHT_MON = { x: 0.0, z: -9.0 };
const CHEST_POS = { x: 0.0, z: -9.0 }; // 和打架时怪物站的位置一样：宝箱怪就从箱子原地扑出来
const SHOP_POS = { x: 7.6, z: -13 };
const SHOP_FACE = Math.atan2(-0.96, -0.26);   // 摊位朝向：开口朝迎面来车、朝看摊镜头

export function createEncounterStage(THREE, scene, camera, opts = {}) {
  // 远途画面里路肩外是原画面的山石和护栏：路边摊摆到路面上（对面车道），开口朝停在右侧的车
  const onRoad = !!opts.shopOnRoad;
  const SP = onRoad ? { x: -2.3, z: -13 } : SHOP_POS;
  const SF = onRoad ? Math.atan2(-0.89, 0.45) : SHOP_FACE;
  const SHOP_CAM = onRoad ? { x: 2.2, y: 4.6, z: -2.6 } : { x: 5.45, y: 4.3, z: -3.4 };
  let mods = null;
  let loading = null;
  const load = () => {
    if (!loading) {
      loading = Promise.all([
        import('./creatureGlb.js?v=136'),   // 精细怪物（有 Tripo 模型的种类），其余自动退回程序化模型
        import('./heroGlb.js?v=136'),       // 精细人物（Tripo 模型 + 借用程序化动作），没加载好时自动退回程序化人物
        import('./roadsideProps.js?v=136'),
        import('./eventProps.js?v=136'),
        import('./xuanFx.js?v=136'),          // 玄门摊位的法阵、光柱、飘浮宝物
        import('./stallLoader.js?v=136'),     // 玄门摊位（代码建模，没有就用原来的简单摊子）
      ]).then(async ([c, h, p, e, x, sg]) => { await h.preloadHero?.(THREE); mods = { c, h, p, e, x, sg }; }).catch((e) => { console.warn('遭遇模型加载失败：', e); });
    }
    return loading;
  };
  // 预加载：kinds 是这一段路会碰到的怪物 / 摊主种类（不传 = 全部，只给检查页用）
  const preload = (kinds) => load().then(() => Promise.all([
    mods?.c.preloadCreatures?.(kinds),
    mods?.sg.preloadStalls?.(kinds ? kinds.filter((k) => k.startsWith('shop_')) : undefined),
  ]));
  // 路边摊：镜头（x≈5.7）到摊位（x≈7.6）之间那片路肩不能有东西挡着
  const SHOP_CLEAR = onRoad ? { x0: -5.5, x1: 0.5, z0: SP.z - 4.5, z1: -1.5 } : { x0: 5.2, x1: 11, z0: SHOP_POS.z - 4.5, z1: -1.5 };
  const clearBox = () => (enc && enc.kind === 'shop' ? SHOP_CLEAR : null);
  // 精细模型还没下载好时先用程序化模型；下载好之后下一次换上
  const stale = (o, kind) => o && o.kind === kind && !o.api.hd && mods.c.hasCreature?.(kind);

  // —— 命中特效：雪屑、冰碴、火星从命中点崩出来（一个粒子池，加色混合） ——
  const FX_N = 260;
  const fxPos = new Float32Array(FX_N * 3), fxCol = new Float32Array(FX_N * 3);
  const fxVel = new Float32Array(FX_N * 3), fxLife = new Float32Array(FX_N), fxMax = new Float32Array(FX_N);
  const fxGeo = new THREE.BufferGeometry();
  fxGeo.setAttribute('position', new THREE.BufferAttribute(fxPos, 3));
  fxGeo.setAttribute('color', new THREE.BufferAttribute(fxCol, 3));
  const fxTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 32;
    const g = c.getContext('2d'); const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c);
  })();
  const fxMat = new THREE.PointsMaterial({ size: 0.2, map: fxTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
  const fxPts = new THREE.Points(fxGeo, fxMat);
  fxPts.frustumCulled = false;
  for (let i = 0; i < FX_N; i++) fxPos[i * 3 + 1] = -99;
  scene.add(fxPts);
  let fxNext = 0;
  const fxC = new THREE.Color();
  /** which: 'monster' | 'hero'；kind: 'hit' | 'crit' | 'guard' */
  function burst(which, kind = 'hit') {
    const o = which === 'hero' ? hero : creature;
    if (!o) return;
    const g = o.api.group;
    const h = which === 'hero' ? 1.2 : (o.api.height || 1.4) * 0.6;
    const n = kind === 'crit' ? 64 : 38;
    for (let k = 0; k < n; k++) {
      const i = fxNext; fxNext = (fxNext + 1) % FX_N;
      fxPos[i * 3] = g.position.x + (Math.random() - 0.5) * 0.3;
      fxPos[i * 3 + 1] = h + (Math.random() - 0.5) * 0.4;
      fxPos[i * 3 + 2] = g.position.z + (Math.random() - 0.5) * 0.3;
      const a = Math.random() * Math.PI * 2, sp = 1.5 + Math.random() * (kind === 'crit' ? 4.5 : 3);
      fxVel[i * 3] = Math.cos(a) * sp; fxVel[i * 3 + 1] = 1.2 + Math.random() * 2.8; fxVel[i * 3 + 2] = Math.sin(a) * sp;
      fxMax[i] = fxLife[i] = 0.35 + Math.random() * 0.4;
      // 打怪物：冰碴白蓝；暴击夹着火星；人物挨打：暗红
      if (which === 'hero') fxC.set(Math.random() < 0.5 ? '#ff5a4a' : '#ffd0c0');
      else if (kind === 'crit' && Math.random() < 0.45) fxC.set('#ffb040');
      else fxC.set(Math.random() < 0.6 ? '#e8f4ff' : '#8fd0ff');
      fxCol[i * 3] = fxC.r; fxCol[i * 3 + 1] = fxC.g; fxCol[i * 3 + 2] = fxC.b;
    }
  }
  function stepFx(dt) {
    let any = false;
    for (let i = 0; i < FX_N; i++) {
      if (fxLife[i] <= 0) continue;
      any = true;
      fxLife[i] -= dt;
      if (fxLife[i] <= 0) { fxPos[i * 3 + 1] = -99; continue; }
      fxVel[i * 3 + 1] -= 9 * dt;
      fxPos[i * 3] += fxVel[i * 3] * dt; fxPos[i * 3 + 1] += fxVel[i * 3 + 1] * dt; fxPos[i * 3 + 2] += fxVel[i * 3 + 2] * dt;
      if (fxPos[i * 3 + 1] < 0.02) { fxPos[i * 3 + 1] = 0.02; fxVel[i * 3 + 1] *= -0.25; fxVel[i * 3] *= 0.5; fxVel[i * 3 + 2] *= 0.5; }
      const k = fxLife[i] / fxMax[i];
      fxCol[i * 3] *= 0.985; fxCol[i * 3 + 1] *= 0.985; fxCol[i * 3 + 2] *= 0.985;
      void k;
    }
    if (any) { fxGeo.attributes.position.needsUpdate = true; fxGeo.attributes.color.needsUpdate = true; }
  }

  let enc = null;          // 主程序给的遭遇描述
  let hero = null;         // { api, gearKey }
  let creature = null;     // { api, kind }
  let prop = null;         // { api, kind }
  let merchant = null;     // { api, kind }
  let heroPos = { x: 3.4, z: -0.4 };
  let wantCarZ = 0;        // 打架时车（同伴开着）慢慢往前挪到人物旁边，镜头里看得到车还在走
  // 事件场景：一组演员（怪物 / 幸存者 / 路边摊 / 场景道具），按 key 只建一次
  let sceneKey = null;
  let sceneObjs = [];
  function clearScene() {
    for (const o of sceneObjs) {
      if (o.api.light) o.api.light.dispose?.();
      clearObj(o);
    }
    sceneObjs = [];
    sceneKey = null;
  }
  function buildScene(desc) {
    clearScene();
    sceneKey = desc.key;
    for (const a of desc.actors || []) {
      let api = null;
      try {
        if (a.t === 'creature') api = mods.c.buildCreature(THREE, a.kind);
        else if (a.t === 'npc') api = mods.h.buildHero(THREE, { coat: a.coat, weapon: a.weapon });
        else if (a.t === 'prop') api = mods.p.buildRoadsideProp(THREE, a.kind);
        else if (a.t === 'eprop') api = mods.e.buildEventProp(THREE, a.kind);
      } catch (err) { console.warn('事件场景演员搭建失败：', a, err); }
      if (!api) continue;
      shadowify(api.group);
      api.group.position.set(a.x, 0, a.z);
      // 怪物、道具正面朝 +Z；人物模型正面朝 -Z，要转过来面向车；路边摊开口朝 +X，由 ry 转向公路
      api.group.rotation.y = a.ry ?? (a.t === 'npc' ? Math.PI : 0);
      if (a.s && a.s !== 1) api.group.scale.setScalar(a.s);
      scene.add(api.group);
      sceneObjs.push({ api, actor: a, z: a.z });
    }
  }
  let heroFacing = 0;
  let camOverride = null;
  const camPos = new THREE.Vector3();
  const camLook = new THREE.Vector3();
  let camBlend = 0;
  let localT = 0;
  const tmp = new THREE.Vector3();

  // 投影只留给够大的零件：纽扣、铆钉、灯泡这类小件在手机上白白多画一遍阴影
  // 模块自己标了不投影的（发光片、灯泡、半透明）保持不投影
  const _sph = new THREE.Sphere();
  function shadowify(group) {
    group.updateMatrixWorld(true);
    group.traverse((m) => {
      if (!m.isMesh) return;
      m.receiveShadow = true;
      if (!m.castShadow) return;
      const g = m.geometry;
      if (!g.boundingSphere) g.computeBoundingSphere();
      _sph.copy(g.boundingSphere);
      const r = _sph.radius * m.matrixWorld.getMaxScaleOnAxis() * (m.isInstancedMesh ? 4 : 1);
      if (r < 0.1) m.castShadow = false;
    });
  }
  function clearObj(o) {
    if (!o) return;
    scene.remove(o.api.group);
    o.api.group.traverse((m) => {
      if (m.isMesh) {
        m.geometry?.dispose?.();
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        for (const mat of mats) mat?.dispose?.(); // 贴图不释放：怪物模块的光晕、警示条贴图是共用的
      }
    });
  }
  function ensureHero(gear) {
    if (!mods) return null;
    const key = `${gear.coat}|${gear.weapon}`;
    if (!hero) {
      const api = mods.h.buildHero(THREE, gear);
      shadowify(api.group);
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
    if (creature && creature.kind === kind && !stale(creature, kind)) return creature;
    clearObj(creature);
    if (!mods.c.hasCreature?.(kind)) mods.c.preloadCreatures?.([kind]);
    const api = mods.c.buildCreature(THREE, kind);
    shadowify(api.group);
    // 量一下体型（此时还在原点、没转向）：出招前扑时按半身长留出空隙，免得大块头扑进人物身体里
    const box = new THREE.Box3().setFromObject(api.group);
    const half = Math.max(box.max.x - box.min.x, box.max.z - box.min.z) / 2;
    scene.add(api.group);
    creature = { api, kind, half: Number.isFinite(half) ? Math.min(1.6, half) : 0.8 };
    return creature;
  }
  function ensureProp(kind) {
    if (!mods) return null;
    if (prop && prop.kind === kind && !(kind.startsWith('shop_') && !prop.api.hd && mods.sg?.hasStall(kind))) return prop;
    clearObj(prop);
    if (kind.startsWith('shop_') && !mods.sg?.hasStall(kind)) mods.sg?.preloadStalls([kind]);
    const api = (kind.startsWith('shop_') && mods.sg?.buildStall(THREE, kind)) || mods.p.buildRoadsideProp(THREE, kind);
    shadowify(api.group);
    scene.add(api.group);
    prop = { api, kind };
    if (kind.startsWith('shop_') && mods.x) {
      prop.fx = mods.x.buildXuanFx(THREE, kind, api.hd ? { pillarBase: Math.max(2.5, (api.height || 3.6) - 0.6), pillarBack: -1.6 } : {});
      api.group.add(prop.fx.group);   // 跟着摊子走，清理摊子时一起释放
    }
    return prop;
  }
  function ensureMerchant(kind) {
    if (!mods || !kind) { clearObj(merchant); merchant = null; return null; }
    if (merchant && merchant.kind === kind && !stale(merchant, kind)) return merchant;
    clearObj(merchant);
    if (!mods.c.hasCreature?.(kind)) mods.c.preloadCreatures?.([kind]);
    const api = mods.c.buildCreature(THREE, kind);
    shadowify(api.group);
    scene.add(api.group);
    merchant = { api, kind };
    return merchant;
  }

  function set(next) {
    const kindChanged = (enc?.kind || null) !== (next?.kind || null);
    enc = next;
    if (enc) load();
    if (!enc || enc.kind !== 'scene') { if (sceneObjs.length) clearScene(); }
    if (!enc) {
      clearObj(hero); hero = null;
      clearObj(creature); creature = null;
      clearObj(prop); prop = null;
      clearObj(merchant); merchant = null;
      camOverride = null;
      return;
    }
    if (kindChanged) localT = 0;
    if (enc.kind === 'scene') {
      clearObj(hero); hero = null; clearObj(creature); creature = null;
      clearObj(prop); prop = null; clearObj(merchant); merchant = null;
      return;
    }
    if (enc.kind !== 'shop') { clearObj(merchant); merchant = null; }
    if (enc.kind === 'monster' || enc.kind === 'fight') { if (prop && prop.kind !== 'chest') { clearObj(prop); prop = null; } }
    if (enc.kind === 'shop' && creature) { clearObj(creature); creature = null; }
    // 开箱：上一场打架留下的怪物和人物都收走（宝箱怪是从箱子里扑出来的，走的是 fight）
    if (enc.kind === 'chest' && creature) { clearObj(creature); creature = null; }
  }

  const smoothTo = (cur, target, rate, dt) => cur + (target - cur) * (1 - Math.exp(-rate * dt));

  /** 每帧调用。ctx: { carX, carL, dt, t } */
  function update(dt, t, ctx) {
    wantCarZ = 0;
    stepFx(dt);
    if (!enc) { camBlend = smoothTo(camBlend, 0, 4, dt); return; }
    localT += dt;
    if (!mods) { camOverride = null; return; }
    const carX = ctx.carX ?? 3.4;
    const doorX = carX - 1.1;
    // 车在怠速往前走时，人和怪也得跟着跑：站着不动的姿势换成跑步 / 行走，脚下路面在往后退
    const rolling = (ctx.speed || 0) > 0.8;

    if (enc.kind === 'scene') {
      if (sceneKey !== enc.key) buildScene(enc);
      for (const o of sceneObjs) {
        const a = o.actor;
        if (a.t === 'creature' && a.state === 'walk') {
          // 慢慢朝车走过来，走到一定距离停下
          if (o.z < -10.5) o.z += dt * 0.8;
          o.api.group.position.z = o.z;
          o.api.update(dt, t, o.z < -10.5 ? 'walk' : 'idle', localT);
        } else if (a.t === 'creature' || a.t === 'npc') {
          o.api.update(dt, t, a.state || 'idle', localT % 2.4);
        } else {
          o.api.update?.(dt, t, 0);
        }
      }
      // 停车看事件：车在右前景，镜头拉高看向前方路面上的整场戏
      camPos.set(1.3, 3.0, 1.2);
      camLook.set(-0.7, 1.2, -13.5);
      camOverride = { fov: 56 };
      return;
    }
    if (enc.kind === 'roam') {
      // 停车时下车走动：人物、路边的箱子、附近游荡的怪，位置都由外面（footRoam）每帧给
      const R = enc.roam;
      const h = ensureHero(R.gear || { coat: 'cotton', weapon: 'crowbar' });
      heroPos = { x: R.hx, z: R.hz };
      h.api.group.visible = R.onFoot !== false;
      h.api.group.position.set(R.hx, 0, R.hz);
      heroFacing = R.face;
      h.api.group.rotation.y = R.face;
      h.api.update(dt, t, R.state || 'idle', R.t || 0);
      if (R.spot) {
        const p = ensureProp('chest');
        p.api.group.visible = true;
        p.api.group.position.set(R.spot.x, 0, R.spot.z);
        p.api.group.rotation.y = R.spot.rot ?? -Math.PI / 2;
        p.api.update(dt, t, R.spot.open01 || 0);
      } else if (prop) { clearObj(prop); prop = null; }
      if (R.prowler) {
        const c = ensureCreature(R.prowler.model);
        c.api.group.position.set(R.prowler.x, 0, R.prowler.z);
        c.api.group.rotation.y = R.prowler.face;
        c.api.update(dt, t, R.prowler.state || 'idle', R.prowler.t || localT);
      } else if (creature) { clearObj(creature); creature = null; }
      // 指定了机位（新的一局里正面看人、看车）就照指定的拍
      if (R.cam) {
        camPos.set(R.cam.pos[0], R.cam.pos[1], R.cam.pos[2]);
        camLook.set(R.cam.look[0], R.cam.look[1], R.cam.look[2]);
        camOverride = { fov: R.cam.fov || 40 };
        return;
      }
      // 镜头：人物身后偏右、稍高，看向人物前方的路面；人走到哪跟到哪
      const yaw = R.camYaw || 0, bx = Math.sin(yaw), bz = Math.cos(yaw);
      camPos.set(R.hx + bx * 7.4 + bz * 1.6, 4.1, R.hz + bz * 7.4 - bx * 1.6);
      camLook.set(R.hx - bx * 8, 0.8, R.hz - bz * 8);   // 稍微抬头：前方路肩的箱子、远处的怪落在状态栏下面
      camOverride = { fov: 56 };
      return;
    }
    if (enc.kind === 'monster' || enc.kind === 'fight') {
      // 停车下车走动时开打：就地打，站位整体挪到人所在的地方
      const O = enc.fight?.origin || enc.origin || null;
      const FHx = FIGHT_HERO.x + (O?.x || 0), FHz = FIGHT_HERO.z + (O?.z || 0);
      const FMx = FIGHT_MON.x + (O?.x || 0), FMz = FIGHT_MON.z + (O?.z || 0);
      const c = ensureCreature(enc.model);
      const f = enc.fight;
      // 怪物位置：出招时往前扑一段
      let mz = FMz;
      let mx = FMx;
      const mState = f ? f.monsterState : (localT < 1.6 ? 'walk' : 'idle');
      const mT = f ? f.monsterT : localT;
      if (!f) mz = FMz - Math.max(0, 1.6 - localT) * 3; // 从远处走过来
      if (mState === 'strike' && f) {
        // 朝人物扑过去，最多 1.8 米，但离人物至少留「半身长 + 0.9 米」（模型自己还会再往前冲一点）
        const ddx = FHx - mx, ddz = FHz - mz; // 扑向人物站位：人物闪开时能看出扑空
        const dist = Math.hypot(ddx, ddz) || 1;
        const room = Math.max(0, dist - (c.half + 0.9));
        const lunge = Math.sin(Math.min(1, mT / 0.3) * Math.PI) * Math.min(1.8, room);
        mx += (ddx / dist) * lunge;
        mz += (ddz / dist) * lunge;
      } else if (mState === 'strike') {
        mz += Math.sin(Math.min(1, mT / 0.3) * Math.PI) * 1.8;
      }
      if (mState === 'walk' && f) mz -= Math.max(0, 1.4 - mT) * 2.2;
      c.api.group.position.set(mx, 0, mz);
      c.api.group.rotation.y = Math.atan2(heroPos.x - mx, heroPos.z - mz); // 正面（+Z）朝人物
      c.api.update(dt, t, rolling && mState === 'idle' ? 'walk' : mState, mT);

      if (f) {
        const h = ensureHero({ coat: f.coat, weapon: f.weapon });
        // 人物位置：先从车门跳下，走到打架的位置；闪避时左右翻滚
        let tx = FHx;
        let tz = FHz;
        if (f.heroState === 'exit' && !O) { tx = doorX; tz = -0.4; }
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
        h.api.update(dt, t, (moving || rolling) && f.heroState === 'idle' ? 'run' : f.heroState, f.heroT);
        if (rolling && f.heroState !== 'exit') wantCarZ = -7.2;   // 车怠速开到打架的地方旁边（右侧车道），镜头里看得到车还在走
        // 镜头：人物右后上方，看向怪物
        // 镜头沿「人物→怪物」的方向退到人物身后，再往右侧偏开，从侧后方斜着看两个人
        const dx = FMx - FHx;
        const dz = FMz - FHz;
        const len = Math.hypot(dx, dz) || 1;
        const ux = dx / len, uz = dz / len;
        const rx = -uz, rz = ux; // 朝怪物看时的右手方向
        // 车在走时镜头换到人物左后方，右前方能看到同伴开着车并排慢行；停车时仍在右后方
        const side = rolling ? -1.7 : 1.9;
        camPos.set(FHx - ux * 3.6 + rx * side, rolling ? 2.7 : 2.5, FHz - uz * 3.6 + rz * side);
        camLook.set(FHx + dx * 0.55, 0.95, FHz + dz * 0.55);
        camOverride = { fov: 52 };
      } else {
        if (hero) { clearObj(hero); hero = null; }
        heroPos = { x: doorX, z: -0.4 };
        // 怪物拦路：镜头从车旁压低往前看，看它从远处走过来停在车前
        camPos.set(1.6, 2.2, 0.8);
        camLook.set(FMx, 1.1, FMz);
        camOverride = { fov: 50 };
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
        const tx = CHEST_POS.x + 1.0;
        const tz = CHEST_POS.z + 1.0;
        heroPos.x = smoothTo(heroPos.x, tx, 3.5, dt);
        heroPos.z = smoothTo(heroPos.z, tz, 3.5, dt);
        const moving = Math.hypot(tx - heroPos.x, tz - heroPos.z) > 0.2;
        h.api.group.position.set(heroPos.x, 0, heroPos.z);
        h.api.group.rotation.y = Math.atan2(CHEST_POS.x - heroPos.x, CHEST_POS.z - heroPos.z) + Math.PI;
        h.api.update(dt, t, moving ? 'run' : (enc.open01 > 0 ? 'attack1' : 'idle'), moving ? localT : Math.min(0.3, (enc.open01 || 0) * 0.3));
        camPos.set(CHEST_POS.x + 3.4, 2.6, CHEST_POS.z + 4.4);
        camLook.set(CHEST_POS.x + 0.3, 0.6, CHEST_POS.z);
        camOverride = { fov: 50 };
      } else {
        if (hero) { clearObj(hero); hero = null; }
        heroPos = { x: doorX, z: -0.4 };
        // 路边有箱子：和怪物拦路一样，镜头从车旁压低往前看着箱子
        camPos.set(1.6, 2.0, 0.6);
        camLook.set(CHEST_POS.x, 0.5, CHEST_POS.z);
        camOverride = { fov: 48 };
      }
    } else if (enc.kind === 'shop') {
      const p = ensureProp(enc.prop);
      p.api.group.position.set(SP.x, 0, SP.z);
      // 摊位开口（局部 +X）转向迎面开来的车和看摊的镜头（世界方向约 (-0.26, 0.96)）
      p.api.group.rotation.y = SF;
      p.api.update(dt, t, 0);
      p.api.setSeason?.(ctx?.season);   // 酷暑、秋天收起摊子上的积雪
      p.fx?.update(dt, t, 1);
      const m = ensureMerchant(enc.merchant);
      if (m) {
        // 摊主站在摊子正前方偏路边一侧，不挡柜台，正面对着镜头
        const fx = Math.cos(SF), fz = -Math.sin(SF);       // 摊子朝向
        const mx = SP.x + fx * 2.0 - fz * 1.3, mz = SP.z + fz * 2.0 + fx * 1.3;
        m.api.group.position.set(mx, 0, mz);
        m.api.group.rotation.y = Math.atan2(SHOP_CAM.x - mx, SHOP_CAM.z - mz);   // 面朝看摊的镜头
        m.api.update(dt, t, localT < 1.6 && enc.browsing ? 'greet' : 'idle', localT);
      }
      if (enc.browsing) {
        // 镜头站到隔离墩（x≈4.95）外侧、摊位这一边：视线不再穿过水泥墩，摊主不会被挡住
        // 再退远、抬高一点：整座摊子（含屋脊、兽首）和摊主都在画面里
        camPos.set(SHOP_CAM.x, SHOP_CAM.y, SHOP_CAM.z);
        camLook.set(SP.x - 0.35, 1.9, SP.z + 0.4);
        camOverride = { fov: 50 };
      } else {
        // 刚看到路边摊：镜头从车旁往右前方看过去，摊子和摊主都在画面里
        camPos.set(1.2, 2.6, 1.4);
        camLook.set(SP.x + (onRoad ? 0.3 : -1.2), 1.6, SP.z + 0.5);
        camOverride = { fov: 52 };
      }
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
  // which: hero / monster / prop（箱子、摊位）/ merchant；atY 给定时投那个高度（比如 0 = 脚底），用来拼出整个身体在屏幕上的范围
  function project(which, atY) {
    const o = which === 'hero' ? hero : which === 'monster' ? creature : which === 'prop' ? prop : which === 'merchant' ? merchant : null;
    if (!o || !o.api.group.visible) return null;
    const g = o.api.group;
    const h = which === 'prop' ? (o.api.height || 1.2) : Math.max(o.api.height || 0, 1.9);
    const y = atY ?? (which === 'hero' ? 1.9 : h + 0.25);
    tmp.set(g.position.x, y, g.position.z);
    if (which === 'prop' && enc && enc.kind === 'shop') tmp.y = atY ?? 3.2;
    tmp.project(camera);
    if (tmp.z > 1) return null;
    return { x: tmp.x * 0.5 + 0.5, y: -tmp.y * 0.5 + 0.5 };
  }

  return { set, update, applyCamera, project, isActive: () => !!enc, current: () => enc, preload, carZTarget: () => wantCarZ, clearBox, burst };
}
