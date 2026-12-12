// 公路上的另外两种怪事（和红绿灯一样，都按「规矩」来）
// 1. 路边招手的人：暴风雪里，一辆打着双闪的弃车旁边，有人裹着斗篷慢慢招手。
//    规矩说「别停」。可它有时真的是个快冻死的人。停不停，由你。
// 2. 镜像车：前面相邻车道多出一辆和你一模一样的车，不开灯，看不见司机。
//    规矩说「别减速」。保持车速它会开进雾里；一踩刹车，它就并到你前面停下。
// 3. 大厅里求救的人：你这段路正好开过他报的公里数，他就真的站在路边（真人，看得见脸）。
//    钓鱼帖例外——车对得上，站在车旁边的却是那个披斗篷的东西。
// 4. 隧道：开到一半，前面的灯一盏一盏灭掉，车道正中站着一个很高的东西。
//    规矩说「别停」。直接开过去它就散了；一停车，它就走到你挡风玻璃前面。

export function createRoadHorror(THREE, opts) {
  const { scene, bendify, ROAD_HALF, hooks = {}, cloneVehicle } = opts;
  const sedanGeo = () => { try { return opts.getSedan?.() || null; } catch (e) { return null; } };
  const rand = (a, b) => a + Math.random() * (b - a);
  const mat = (o) => bendify(new THREE.MeshStandardMaterial(o));
  const M = {
    cloak: mat({ color: '#4a4b52', roughness: 0.95, side: THREE.DoubleSide }),
    hand: mat({ color: '#b9b2a8', roughness: 0.7 }),
    car: mat({ color: '#6a6f78', roughness: 0.5, metalness: 0.5 }),
    glass: mat({ color: '#0d1014', roughness: 0.2, metalness: 0.6 }),
    snow: mat({ color: '#e6edf4', roughness: 0.95 }),
    blink: mat({ color: '#5a3000', emissive: '#ff9a1a', emissiveIntensity: 0 }),
  };
  // 弃车双闪：一盏真正会闪的橙光，照亮那个人和周围的雪
  const flash = new THREE.PointLight('#ff9a2a', 0, 0, 2);
  scene.add(flash);
  let HG = null;           // 精细人物（大厅里求救的真人用）
  import('./heroGlb.js?v=134').then((m) => { HG = m; if (realInfo && !realInfo.scam) m.preloadHero?.(); }).catch(() => {});
  let realInfo = null;     // 下一个招手的人是大厅里的谁 { postId, who, scam }
  let realWait = 0;
  let cur = null;          // 当前的怪事
  let legTimer = -1;
  let forceKind = null;

  // ---------- 招手的人 ----------
  function buildHitch() {
    const g = new THREE.Group();
    // 弃车：车身、车窗、车顶的雪、两盏双闪
    const sedan = sedanGeo();
    if (sedan) {
      // 和路肩废车同一套轿车造型
      g.add(new THREE.Mesh(sedan.body, M.car), new THREE.Mesh(sedan.top, M.glass), new THREE.Mesh(sedan.snow, M.snow));
    } else {
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.8, 4.2), M.car); body.position.set(0, 0.6, 0); g.add(body);
    }
    for (const x of [-0.62, 0.62]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.14, 0.08), M.blink); l.position.set(x, 0.72, 2.2); g.add(l); const f = l.clone(); f.position.z = -2.2; g.add(f); }
    // 人：斗篷、兜帽、一只举起来慢慢摆的手
    const fig = new THREE.Group(); fig.position.set(-1.9, 0, 1.6); fig.scale.setScalar(1.12); g.add(fig);
    const cl = new THREE.Mesh(new THREE.ConeGeometry(0.44, 1.85, 12, 3, true), M.cloak); cl.position.y = 0.92; fig.add(cl);
    const head = new THREE.Group(); head.position.y = 1.94; fig.add(head);
    const hood = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.65), M.cloak); hood.scale.set(1, 1.25, 1.1); head.add(hood);
    const voidF = new THREE.Mesh(new THREE.CircleGeometry(0.12, 12), bendify(new THREE.MeshBasicMaterial({ color: '#000000' }))); voidF.position.set(0, -0.02, 0.19); head.add(voidF);
    const arm = new THREE.Group(); arm.position.set(-0.3, 1.6, 0.05); fig.add(arm);
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.62, 8), M.cloak); sleeve.position.y = 0.31; arm.add(sleeve);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), M.hand); hand.position.y = 0.66; arm.add(hand);
    g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    return { g, fig, head, arm };
  }

  // ---------- 隧道 ----------
  const TUN_LEN = 170, TUN_R = ROAD_HALF + 1.7, LAMP_GAP = 8;
  const TM = {
    wall: mat({ color: '#5f5c57', roughness: 0.92, side: THREE.DoubleSide }),
    band: mat({ color: '#8a7a3a', roughness: 0.6 }),
    portal: mat({ color: '#77736c', roughness: 0.95 }),
    hill: mat({ color: '#dfe7ee', roughness: 0.97 }),
    lamp: mat({ color: '#3a2a10', emissive: '#ffb04a', emissiveIntensity: 3.2 }),
    off: mat({ color: '#141414', roughness: 0.6 }),
    tall: mat({ color: '#0c0c0f', roughness: 1 }),
    face: mat({ color: '#d9d3cb', emissive: '#e8e2da', emissiveIntensity: 1.1, roughness: 0.8 }),   // 黑暗里唯一看得见的是那张白脸
    eye: bendify(new THREE.MeshBasicMaterial({ color: '#000000' })),
  };
  // 隧道里三盏真灯：挪到车前方最近的三盏亮着的灯下面，照出一团一团的黄光
  const tunLights = [0, 1, 2].map(() => { const l = new THREE.PointLight('#ffb050', 0, 16, 2); scene.add(l); return l; });
  function buildTunnel() {
    const g = new THREE.Group();
    // 拱顶：半个圆柱压扁一点，轴线顺着路（z 从 0 到 -长度）
    const vault = new THREE.Mesh(new THREE.CylinderGeometry(TUN_R, TUN_R, TUN_LEN, 28, 40, true, -Math.PI / 2, Math.PI), TM.wall);
    vault.rotation.x = -Math.PI / 2; vault.scale.set(1, 1, 0.74); vault.position.z = -TUN_LEN / 2;
    g.add(vault);
    // 两侧墙上一道黄色反光带
    for (const sx of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.32, TUN_LEN, 1, 1, 40), TM.band); b.position.set(sx * (TUN_R - 0.12), 0.9, -TUN_LEN / 2); g.add(b); }
    // 洞口：门框 + 顶上的雪坡（远看是一座压着雪的山）
    for (const z of [0, -TUN_LEN]) {
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(TUN_R * 2 + 3, 2.2, 1.2), TM.portal); lintel.position.set(0, TUN_R * 0.74 + 0.6, z); g.add(lintel);
      for (const sx of [-1, 1]) { const pl = new THREE.Mesh(new THREE.BoxGeometry(1.6, TUN_R * 0.74 + 1.6, 1.2), TM.portal); pl.position.set(sx * (TUN_R + 0.7), (TUN_R * 0.74 + 1.6) / 2, z); g.add(pl); }
    }
    const hill = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), TM.hill);
    hill.scale.set(TUN_R * 3.4, TUN_R * 1.45, TUN_LEN * 0.56); hill.position.set(0, -0.2, -TUN_LEN / 2); g.add(hill);
    // 顶灯：一排，每 8 米一盏
    const lamps = [];
    for (let i = 1; i * LAMP_GAP < TUN_LEN; i++) {
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 1.4), TM.lamp);
      l.position.set(0, TUN_R * 0.74 - 0.12, -i * LAMP_GAP); g.add(l); lamps.push({ m: l, z: -i * LAMP_GAP, on: true });
    }
    // 站在车道正中间的东西：很高、很瘦、手垂到膝盖，脸是白的，没有五官，只有两个黑洞
    const fig = new THREE.Group(); fig.visible = false; fig.scale.setScalar(1.22);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 2.1, 10), TM.tall); body.position.y = 1.25; fig.add(body);
    const head = new THREE.Group(); head.position.y = 2.55; fig.add(head);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 12), TM.face); skull.scale.set(0.9, 1.35, 0.95); head.add(skull);
    for (const ex of [-0.07, 0.07]) { const e = new THREE.Mesh(new THREE.CircleGeometry(0.04, 10), TM.eye); e.position.set(ex, 0.05, 0.19); e.scale.y = 1.8; head.add(e); }
    for (const sx of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.7, 6), TM.tall); arm.position.set(sx * 0.27, 1.45, 0); arm.rotation.z = sx * 0.08; fig.add(arm);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), TM.face); hand.position.set(sx * 0.34, 0.6, 0); hand.scale.y = 2.2; fig.add(hand);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.6, 6), TM.tall); leg.position.set(sx * 0.09, 0.3, 0); fig.add(leg);
    }
    g.add(fig);
    g.traverse((o) => { if (o.isMesh) { o.castShadow = o !== hill; o.receiveShadow = true; } });
    return { g, lamps, fig, head };
  }
  function endTunnel() {
    if (!cur) return;
    scene.remove(cur.g);
    cur.g.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
    for (const l of tunLights) l.intensity = 0;
  }
  function updTunnel(ctx, out) {
    const { dt, carS, carX, speedMs, thr, carHalfL } = ctx;
    const z0 = -(cur.s0 - carS);                 // 入口在车前方多远（负数 = 还没进）
    cur.g.position.z = z0;
    const inside = z0 > 0 && z0 - TUN_LEN < 0;
    out.indoor = z0 > 4 && z0 - TUN_LEN < -4;      // 车在隧道里：外面的雪不该落进来
    const depth = z0;                             // 进去了多少米
    // 进去 55 米：前面的灯开始一盏一盏灭
    if (cur.state === 'approach' && depth > 55) {
      cur.state = 'dark'; cur.darkT = 0;
      cur.figS = carS + 52; cur.figX = Math.max(-ROAD_HALF + 1, Math.min(ROAD_HALF - 1, carX - (carX > 0 ? 0.9 : -0.9)));   // 偏半个车道站，不被自己的车身挡住
      if (hooks.onSignal) hooks.onSignal({ type: 'tunnel_dark' });
    }
    if (cur.state === 'dark' || cur.state === 'stopped') cur.darkT += dt;
    for (const L of cur.lamps) {
      const ahead = -(z0 + L.z);                  // 这盏灯在车前方多远
      let on = true;
      // 天黑：从车头开始往前一路灭过去（身后的灯还亮着）；开过去以后闪几下重新亮起来
      if (cur.state === 'dark') on = ahead < -3 || ahead > 6 + cur.darkT * 110;
      else if (cur.state === 'stopped') on = false;                 // 一停车，整条隧道全黑
      else if (cur.state === 'after') on = cur.afterT > 0.9 || Math.random() < 0.45;
      if (on !== L.on) { L.on = on; L.m.material = on ? TM.lamp : TM.off; }
    }
    // 三盏真灯跟着车走
    // 只用车头前方的灯（头顶正上方那盏会把镜头晃白）
    const lit = cur.lamps.filter((L) => L.on && -(z0 + L.z) > 4).slice(0, 3);
    tunLights.forEach((l, i) => {
      const L = lit[i];
      if (inside && L) { l.position.set(0, TUN_R * 0.74 - 0.8, z0 + L.z); l.intensity = 20; } else l.intensity = 0;
    });
    // 那个东西
    if (cur.figS != null && !cur.gone) {
      const fz = -(cur.figS - carS);
      const dist = -fz - carHalfL;
      cur.fig.visible = true;
      cur.fig.position.set(cur.figX, 0, fz - z0);
      // 头慢慢歪向一边，盯着你
      cur.head.rotation.z = Math.sin(ctx.t * 0.6) * 0.25 + 0.2;
      if (cur.state === 'dark') {
        if (dist < 40 && thr < 0) { out.hold = true; out.limit = dist > 6 ? Math.max(2.4, (dist - 5) * 0.9) : 0; }
        if (speedMs < 0.5 && dist < 18) { cur.state = 'stopped'; cur.stopT = 0; }
        else if (dist < 0.6 && Math.abs(cur.figX - carX) < 2.2) {
          // 直接开了过去：它像一团黑烟一样散了
          cur.gone = true; cur.fig.visible = false; out.shake = 0.35; out.blackout = 0.5;
          cur.state = 'after'; cur.afterT = 0;
          if (hooks.onSignal) hooks.onSignal({ type: 'tunnel_through' });
        } else if (dist < -2) {
          cur.gone = true; cur.fig.visible = false; cur.state = 'after'; cur.afterT = 0;
          if (hooks.onSignal) hooks.onSignal({ type: 'tunnel_through' });
        }
      }
      if (cur.state === 'stopped') {
        out.hold = true; out.limit = 0;
        cur.stopT += dt;
        // 你停了，它就走过来；走到挡风玻璃前面，弯下腰看你
        if (cur.stopT > 1.2) cur.figS -= dt * 3.2;
        if (dist < 1.4) { cur.fig.rotation.x = Math.min(0.5, cur.fig.rotation.x + dt * 0.8); }
        if (dist < 1.0 && !cur.hit) {
          cur.hit = true; cur.scare = 1.1;
          const res = hooks.onSignal ? hooks.onSignal({ type: 'tunnel_stop' }) : null;
          out.blackout = 1; out.shake = 0.8;
          void res;
        }
        if (cur.hit && cur.scare <= 0) { cur.gone = true; cur.fig.visible = false; cur.state = 'after'; cur.afterT = 0; }
      }
    }
    if (cur.state === 'after') cur.afterT += dt;
    if (cur.scare > 0) { cur.scare -= dt; out.blackout = Math.max(out.blackout, Math.random() < 0.55 ? 1 : 0.4); out.shake = Math.max(out.shake, 0.3); }
    if (z0 - TUN_LEN > 30) end();
    return out;
  }

  function start(kind, carS, carX) {
    if (kind === 'tunnel') {
      const T = buildTunnel();
      scene.add(T.g);
      cur = { kind, ...T, s0: carS + 130, t: 0, state: 'approach', figS: null, darkT: 0, afterT: 0, stopT: 0, scare: 0, done: false };
      return;
    }
    if (kind === 'hitch') {
      const h = buildHitch();
      const info = realInfo; realInfo = null;
      const side = info ? 1 : (Math.random() < 0.75 ? 1 : -1);
      h.g.position.x = side * (ROAD_HALF - 0.9);
      h.g.rotation.y = side > 0 ? 0 : Math.PI;
      // 大厅里真在求救的人：换成真人（有脸、穿羽绒服），打开引擎盖，拿手电朝你晃
      let person = null;
      if (info && !info.scam && HG && HG.hasHumanoid?.('hero')) {
        try {
          person = HG.buildHumanoid(THREE, 'hero', { coat: 'down' }, { noWeapon: true });
          person.group.position.copy(h.fig.position);
          person.group.rotation.y = Math.PI * 0.5;   // 面朝路中间
          h.g.add(person.group);
          h.fig.visible = false;
          const hood = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.05, 1.1), M.car); hood.position.set(0, 1.15, -1.55); hood.rotation.x = -1.0; h.g.add(hood);
          const torch = new THREE.PointLight('#fff1d0', 6, 7, 2); torch.position.set(-1.6, 1.5, 1.6); h.g.add(torch); h.torch = torch;
        } catch (e) { person = null; h.fig.visible = true; }
      }
      scene.add(h.g);
      cur = { kind, s: carS + 150, side, ...h, person, info, t: 0, stopped: false, stopT: 0, done: false };
    } else if (kind === 'mirror' && cloneVehicle) {
      const g = cloneVehicle();
      if (!g) return;
      g.traverse((o) => { if (o.isLight) o.visible = false; });
      scene.add(g);
      const lane = carX > 0.5 ? carX - 2.6 : carX + 2.6;
      cur = { kind, g, x: Math.max(-3.2, Math.min(3.2, lane)), relZ: 24, t: 0, state: 'approach', done: false };
    }
  }
  function end() {
    if (!cur) return;
    flash.intensity = 0;
    if (cur.person) { try { cur.person.dispose?.(); } catch (e) { /* 忽略 */ } }
    if (cur.kind === 'tunnel') { endTunnel(); cur = null; return; }
    if (cur.g) { scene.remove(cur.g); if (cur.kind === 'hitch') cur.g.traverse((o) => { if (o.isMesh && !(sedanGeo() && Object.values(sedanGeo()).includes(o.geometry))) o.geometry.dispose(); }); }
    cur = null;
  }

  return {
    active: () => !!cur,
    state: () => cur && { kind: cur.kind, state: cur.state, stopped: cur.stopped, z: cur.kind === 'hitch' ? cur.g.position.z : cur.relZ },
    resetForLeg() { end(); realInfo = null; const r = Math.random(); legTimer = r < 0.37 ? rand(8, 20) : -1; this._kind = r < 0.14 ? 'hitch' : r < 0.25 ? 'mirror' : 'tunnel'; },
    // 这一段路会开过大厅里某个求救的人
    planReal(info) { end(); realInfo = info || null; forceKind = 'hitch'; legTimer = rand(5, 9); realWait = 0; if (info && !info.scam) HG?.preloadHero?.(); },
    clear() { end(); legTimer = -1; },
    forceNext(kind, sec = 0.5) { forceKind = kind; legTimer = sec; },
    /** ctx: { dt, t, carS, carX, speedMs, thr, driving, carHalfL, legRemainKm, busy } → { hold, limit, blackout, shake } */
    update(ctx) {
      const { dt, carS, carX, speedMs, thr, driving, carHalfL } = ctx;
      const out = { hold: false, limit: undefined, blackout: 0, shake: 0 };
      // 灯只在用得上的时候打开（亮度为 0 的灯每个像素照样要算）
      flash.visible = !!cur && cur.kind === 'hitch';
      for (const l of tunLights) l.visible = !!cur && cur.kind === 'tunnel';
      if (!driving) { end(); return out; }
      if (!cur && legTimer > 0 && !ctx.busy && (ctx.legRemainKm || 0) > 1.2) {
        // 真人模型还没下载好：最多再等 8 秒，别让真人变成披斗篷的那个
        if (legTimer <= dt && realInfo && !realInfo.scam && !(HG && HG.hasHumanoid?.('hero')) && (realWait += dt) < 8) return out;
        legTimer -= dt;
        if (legTimer <= 0) { legTimer = -1; start(forceKind || this._kind || 'hitch', carS, carX); forceKind = null; }
      }
      if (!cur) return out;
      cur.t += dt;
      if (cur.kind === 'tunnel') return updTunnel(ctx, out);
      if (cur.kind === 'hitch') {
        const z = -(cur.s - carS);
        cur.g.position.z = z;
        // 双闪
        const on = Math.floor(ctx.t * 1.6) % 2;
        M.blink.emissiveIntensity = on ? 4 : 0.05;
        flash.position.set(cur.g.position.x - cur.side * 0.8, 1.4, z + 2.4 * cur.side);
        flash.intensity = on && z > -140 ? 70 : 0;
        const figZ = z + 1.6 * (cur.side > 0 ? 1 : -1);   // 人站在弃车靠近你的那一头
        const dist = -figZ - carHalfL;              // 车头离那个人还有多远
        const info = cur.info;
        if (!cur.seen && dist < 85) { cur.seen = true; if (hooks.onSignal) hooks.onSignal({ type: 'hitch_seen', real: !!info, who: info?.who, km: info?.km }); }
        // 慢慢招手；你越近，它招得越慢（真人一直使劲挥手，手电晃个不停）
        if (!cur.done) cur.arm.rotation.z = (cur.side > 0 ? -1 : 1) * (0.5 + Math.sin(cur.t * (dist > 30 ? 2.2 : 1.2)) * 0.45);
        if (cur.person) {
          const thanking = cur.done && cur.stopped;
          cur.person.update(dt, ctx.t, (thanking || !cur.done) ? 'victory' : 'idle', cur.t % 1.6);
          if (cur.torch) cur.torch.intensity = cur.done ? 2 : 5 + Math.sin(ctx.t * 9) * 3;
        }
        // 兜帽跟着车转
        const want = Math.atan2(carX - cur.g.position.x, -figZ) - cur.g.rotation.y;
        cur.head.rotation.y += (Math.max(-1.3, Math.min(1.3, want)) - cur.head.rotation.y) * Math.min(1, dt * 2);
        if (!cur.done) {
          if (dist > -1 && dist < 45 && (thr < 0 || cur.stopped)) { out.hold = true; out.limit = dist > 4.5 ? Math.max(2.4, (dist - 3.5) * 0.9) : 0; }
          if (speedMs < 0.5 && dist > -1 && dist < 14) cur.stopped = true;
          if (cur.stopped) {
            out.hold = true; out.limit = 0;
            cur.stopT += dt;
            // 它走过来，到车边就不见了（真人走到车边站住，冲你挥手道谢）
            if (!cur.person) { cur.fig.position.x -= dt * 0.9; cur.arm.rotation.z *= 0.95; }
            if (cur.stopT > 2.4) {
              cur.done = true;
              if (!cur.person) cur.fig.visible = false;
              const res = hooks.onSignal ? hooks.onSignal({ type: 'hitch_stop', postId: info?.postId, who: info?.who }) : null;
              if (res && res.it) { out.blackout = 1; out.shake = 0.5; cur.scare = 0.8; }
            }
          } else if (dist < -2) {
            cur.done = true;
            if (hooks.onSignal) hooks.onSignal({ type: 'hitch_pass', postId: info?.postId, who: info?.who });
          }
        }
        if (cur.scare > 0) { cur.scare -= dt; out.blackout = Math.random() < 0.5 ? 1 : 0.3; out.shake = 0.3; }
        if (z > 25) end();
        return out;
      }
      // 镜像车
      const g = cur.g;
      // 从后面的雾里追上来，和你并排开
      if (cur.state === 'approach') { cur.relZ += (-1.2 - cur.relZ) * Math.min(1, dt * 0.9); if (cur.t > 3) { cur.state = 'pace'; if (hooks.onSignal) hooks.onSignal({ type: 'mirror_seen' }); } }
      else if (cur.state === 'pace') {
        cur.relZ += Math.sin(cur.t * 0.7) * dt * 0.6;
        if (thr < 0) { cur.state = 'block'; if (hooks.onSignal) hooks.onSignal({ type: 'mirror_block' }); }
        else if (cur.t > 11) cur.state = 'fade';
      } else if (cur.state === 'block') {
        // 先窜到你前面，再并线
        cur.relZ -= dt * 9;
        if (cur.relZ < -(carHalfL * 2 + 5)) { cur.x += (carX - cur.x) * Math.min(1, dt * 3); }
        if (cur.relZ < -(carHalfL * 2 + 9)) cur.state = 'stop';
      } else if (cur.state === 'stop') {
        // 停在你车头前面：你在往前开，它在原地
        cur.x += (carX - cur.x) * Math.min(1, dt * 3);
        cur.relZ += Math.max(4, speedMs) * dt;
        if (cur.relZ > -(carHalfL * 2 + 0.2)) {
          cur.state = 'gone';
          if (hooks.onSignal) hooks.onSignal({ type: 'mirror_hit' });
          out.blackout = 1; out.shake = 0.9;
          end();
          return out;
        }
      } else if (cur.state === 'fade') {
        cur.relZ -= dt * 14;
        g.position.y -= dt * 0.25;
        if (cur.relZ < -70) { if (hooks.onSignal) hooks.onSignal({ type: 'mirror_pass' }); end(); return out; }
      }
      g.position.x = cur.x; g.position.z = cur.relZ; g.rotation.set(0, 0, 0);
      return out;
    },
  };
}
