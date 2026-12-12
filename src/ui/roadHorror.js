// 公路上的另外两种怪事（和红绿灯一样，都按「规矩」来）
// 1. 路边招手的人：暴风雪里，一辆打着双闪的弃车旁边，有人裹着斗篷慢慢招手。
//    规矩说「别停」。可它有时真的是个快冻死的人。停不停，由你。
// 2. 镜像车：前面相邻车道多出一辆和你一模一样的车，不开灯，看不见司机。
//    规矩说「别减速」。保持车速它会开进雾里；一踩刹车，它就并到你前面停下。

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

  function start(kind, carS, carX) {
    if (kind === 'hitch') {
      const h = buildHitch();
      const side = Math.random() < 0.75 ? 1 : -1;
      h.g.position.x = side * (ROAD_HALF - 0.9);
      h.g.rotation.y = side > 0 ? 0 : Math.PI;
      scene.add(h.g);
      cur = { kind, s: carS + 150, side, ...h, t: 0, stopped: false, stopT: 0, done: false };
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
    if (cur.g) { scene.remove(cur.g); if (cur.kind === 'hitch') cur.g.traverse((o) => { if (o.isMesh && !(sedanGeo() && Object.values(sedanGeo()).includes(o.geometry))) o.geometry.dispose(); }); }
    cur = null;
  }

  return {
    active: () => !!cur,
    state: () => cur && { kind: cur.kind, state: cur.state, stopped: cur.stopped, z: cur.kind === 'hitch' ? cur.g.position.z : cur.relZ },
    resetForLeg() { end(); const r = Math.random(); legTimer = r < 0.16 ? rand(8, 20) : r < 0.28 ? rand(8, 20) : -1; this._kind = r < 0.16 ? 'hitch' : 'mirror'; },
    clear() { end(); legTimer = -1; },
    forceNext(kind, sec = 0.5) { forceKind = kind; legTimer = sec; },
    /** ctx: { dt, t, carS, carX, speedMs, thr, driving, carHalfL, legRemainKm, busy } → { hold, limit, blackout, shake } */
    update(ctx) {
      const { dt, carS, carX, speedMs, thr, driving, carHalfL } = ctx;
      const out = { hold: false, limit: undefined, blackout: 0, shake: 0 };
      if (!driving) { end(); return out; }
      if (!cur && legTimer > 0 && !ctx.busy && (ctx.legRemainKm || 0) > 1.2) {
        legTimer -= dt;
        if (legTimer <= 0) { legTimer = -1; start(forceKind || this._kind || 'hitch', carS, carX); forceKind = null; }
      }
      if (!cur) return out;
      cur.t += dt;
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
        if (!cur.seen && dist < 85) { cur.seen = true; if (hooks.onSignal) hooks.onSignal({ type: 'hitch_seen' }); }
        // 慢慢招手；你越近，它招得越慢
        if (!cur.done) cur.arm.rotation.z = (cur.side > 0 ? -1 : 1) * (0.5 + Math.sin(cur.t * (dist > 30 ? 2.2 : 1.2)) * 0.45);
        // 兜帽跟着车转
        const want = Math.atan2(carX - cur.g.position.x, -figZ) - cur.g.rotation.y;
        cur.head.rotation.y += (Math.max(-1.3, Math.min(1.3, want)) - cur.head.rotation.y) * Math.min(1, dt * 2);
        if (!cur.done) {
          if (dist > -1 && dist < 45 && (thr < 0 || cur.stopped)) { out.hold = true; out.limit = dist > 4.5 ? Math.max(2.4, (dist - 3.5) * 0.9) : 0; }
          if (speedMs < 0.5 && dist > -1 && dist < 14) cur.stopped = true;
          if (cur.stopped) {
            out.hold = true; out.limit = 0;
            cur.stopT += dt;
            // 它走过来，到车边就不见了
            cur.fig.position.x -= dt * 0.9;
            cur.arm.rotation.z *= 0.95;
            if (cur.stopT > 2.4) {
              cur.done = true; cur.fig.visible = false;
              const res = hooks.onSignal ? hooks.onSignal({ type: 'hitch_stop' }) : null;
              if (res && res.it) { out.blackout = 1; out.shake = 0.5; cur.scare = 0.8; }
            }
          } else if (dist < -2) {
            cur.done = true;
            if (hooks.onSignal) hooks.onSignal({ type: 'hitch_pass' });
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
