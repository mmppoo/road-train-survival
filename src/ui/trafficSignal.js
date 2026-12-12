// 公路上的红绿灯路口 + 过马路的异界之物
// 规矩：红灯必须停在停止线后面。停下来以后，它们会一个接一个慢慢走过斑马线——不碰人，但会回头看你。
// 闯红灯：最近的那个会出现在挡风玻璃前面，车灯熄灭一下，然后它们全都不见了（引擎那边结算惩罚）。
// 模型全部用代码现建：长人、鹿首、提灯者、多足。材质走公路弯曲着色器，跟着路面弯。

export function createTrafficSignal(THREE, { scene, bendify, bentPoint, ROAD_HALF, hooks = {} }) {
  const rand = (a, b) => a + Math.random() * (b - a);
  const mat = (o) => bendify(new THREE.MeshStandardMaterial(o));
  const M = {
    pole: mat({ color: '#2a2e33', roughness: 0.55, metalness: 0.7 }),
    housing: mat({ color: '#121416', roughness: 0.6, metalness: 0.4 }),
    paint: mat({ color: '#d9dde2', roughness: 0.8, emissive: '#30343a', emissiveIntensity: 0.4 }),
    asphalt: mat({ color: '#1d2024', roughness: 0.95 }),
    flesh: mat({ color: '#16181d', roughness: 0.85 }),               // 它们的身体：几乎不反光的黑
    skin: mat({ color: '#d8d3ca', roughness: 0.55, emissive: '#cfd6dc', emissiveIntensity: 0.32 }),   // 脸：平的、苍白的，暗处也看得见
    bone: mat({ color: '#bdb5a6', roughness: 0.7 }),
    robe: mat({ color: '#15161a', roughness: 1.0, side: THREE.DoubleSide }),
    lantern: mat({ color: '#a8ffd8', emissive: '#7dffc4', emissiveIntensity: 3.0, roughness: 0.4 }),
    eye: mat({ color: '#ff3a2a', emissive: '#ff2a18', emissiveIntensity: 4.0 }),
  };
  const LAMP = {
    red: mat({ color: '#3a0705', emissive: '#ff2414', emissiveIntensity: 0 }),
    yellow: mat({ color: '#3a2405', emissive: '#ffae1a', emissiveIntensity: 0 }),
    green: mat({ color: '#05301a', emissive: '#1dff86', emissiveIntensity: 0 }),
  };
  // 斑马线和停止线：画在一张图上，带磨损
  const zebraTex = (() => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 128;
    const g = c.getContext('2d');
    g.clearRect(0, 0, 512, 128);
    for (let i = 0; i < 9; i++) { g.fillStyle = 'rgba(235,238,242,0.92)'; g.fillRect(14 + i * 56, 6, 34, 116); }
    // 磨损：随机擦掉一些
    g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.8})`; g.fillRect(Math.random() * 512, Math.random() * 128, 2 + Math.random() * 7, 1 + Math.random() * 4); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const zebraMat = bendify(new THREE.MeshStandardMaterial({ map: zebraTex, transparent: true, roughness: 0.7, emissive: '#ffffff', emissiveMap: zebraTex, emissiveIntensity: 0.08, depthWrite: false }));

  // 红灯照在路面上的那一片红：一盏点光
  const glow = new THREE.PointLight('#ff2a18', 0, 0, 2);
  scene.add(glow);

  let sig = null;           // 当前路口
  let legTimer = -1;        // 这段路还有几秒出路口（-1 = 这段没有）
  let forceRed = null, forceStr;

  // ---------- 异界之物 ----------
  function limb(len, r0, r1, m) {
    const g = new THREE.CylinderGeometry(r1, r0, len, 7); g.translate(0, -len / 2, 0);
    return new THREE.Mesh(g, m);
  }
  function pivot(parent, x, y, z, child) { const p = new THREE.Group(); p.position.set(x, y, z); p.add(child); parent.add(p); return p; }
  function faceDisc(r, m) { const g = new THREE.SphereGeometry(r, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2); g.rotateX(Math.PI / 2); g.scale(1, 1.25, 0.35); return new THREE.Mesh(g, m); }

  // 长人：四米多高，细得像晾衣杆，手垂到膝盖，脸是平的
  function buildTall() {
    const root = new THREE.Group(); const body = new THREE.Group(); root.add(body);
    const H = rand(4.0, 4.6), hip = H * 0.5;
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.2, H * 0.34, 8), M.flesh); torso.position.y = hip + H * 0.17; body.add(torso);
    const shoulder = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.62, 6), M.flesh); shoulder.rotation.z = Math.PI / 2; shoulder.position.y = hip + H * 0.34; body.add(shoulder);
    const legs = [-0.09, 0.09].map((x) => pivot(body, x, hip, 0, limb(hip, 0.06, 0.035, M.flesh)));
    const arms = [-0.3, 0.3].map((x) => pivot(body, x, hip + H * 0.34, 0, limb(H * 0.5, 0.045, 0.025, M.flesh)));
    // 手指：几根细长的
    arms.forEach((a) => { for (let i = 0; i < 3; i++) { const f = limb(0.32, 0.012, 0.006, M.flesh); f.position.set((i - 1) * 0.03, -H * 0.5, 0); f.rotation.x = (i - 1) * 0.15; a.add(f); } });
    const neck = new THREE.Group(); neck.position.y = hip + H * 0.34; body.add(neck);
    const nk = limb(0.4, 0.04, 0.035, M.flesh); nk.rotation.x = Math.PI; nk.position.y = 0; neck.add(nk);
    const head = new THREE.Group(); head.position.set(0, 0.42, 0.06); neck.add(head);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), M.flesh); skull.scale.set(1, 1.35, 1); head.add(skull);
    const face = faceDisc(0.13, M.skin); face.position.set(0, 0, 0.1); head.add(face);
    neck.rotation.x = 0.35;   // 低着头
    return { root, body, legs, arms, head, speed: rand(1.7, 2.0), stride: 0.34, kind: 'tall', h: H };
  }
  // 鹿首：骨白的长颅，两侧分叉的角
  function buildAntler() {
    const f = buildTall();
    f.head.clear();
    const sk = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.5, 8), M.bone); sk.rotation.x = Math.PI / 2 + 0.3; sk.position.z = 0.15; f.head.add(sk);
    const cr = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), M.bone); f.head.add(cr);
    for (const s of [-1, 1]) {
      const pts = [new THREE.Vector3(s * 0.08, 0.08, 0), new THREE.Vector3(s * 0.3, 0.35, -0.05), new THREE.Vector3(s * 0.38, 0.7, 0.05), new THREE.Vector3(s * 0.55, 0.95, -0.02)];
      f.head.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.025, 5), M.bone));
      for (const [a, b] of [[1, 0.25], [2, 0.2]]) {
        const p0 = pts[a]; const tip = p0.clone().add(new THREE.Vector3(s * b, 0.25, 0.08));
        f.head.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([p0, p0.clone().lerp(tip, 0.5).add(new THREE.Vector3(0, 0.05, 0)), tip]), 6, 0.016, 4), M.bone));
      }
    }
    // 眼窝里两点红
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 4), M.eye); e.position.set(s * 0.06, 0.02, 0.12); f.head.add(e); }
    f.kind = 'antler'; f.speed = rand(1.5, 1.7);
    return f;
  }
  // 提灯者：兜帽长袍，没有脚，像是滑过去的；手里一盏冷绿的灯
  function buildLantern() {
    const root = new THREE.Group(); const body = new THREE.Group(); root.add(body);
    const H = rand(2.4, 2.9);
    const robeG = new THREE.ConeGeometry(0.5, H * 0.82, 14, 4, true);
    const pos = robeG.attributes.position;
    for (let i = 0; i < pos.count; i++) { const y = pos.getY(i); if (y < -H * 0.3) { const a = Math.atan2(pos.getZ(i), pos.getX(i)); const k = 1 + 0.08 * Math.sin(a * 7); pos.setX(i, pos.getX(i) * k); pos.setZ(i, pos.getZ(i) * k); } }
    robeG.computeVertexNormals();
    const robe = new THREE.Mesh(robeG, M.robe); robe.position.y = H * 0.41; body.add(robe);
    const head = new THREE.Group(); head.position.y = H * 0.86; body.add(head);
    const hood = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), M.robe); hood.scale.set(1, 1.3, 1.1); head.add(hood);
    const voidF = new THREE.Mesh(new THREE.CircleGeometry(0.13, 12), bendify(new THREE.MeshBasicMaterial({ color: '#000000' }))); voidF.position.set(0, -0.03, 0.2); head.add(voidF);
    const arm = new THREE.Group(); arm.position.set(0.28, H * 0.62, 0.12); body.add(arm);
    const stick = limb(0.55, 0.012, 0.012, M.pole); stick.rotation.x = -0.9; arm.add(stick);
    const lamp = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), M.lantern); lamp.position.set(0, -0.15, 0.5); arm.add(lamp);
    return { root, body, legs: [], arms: [arm], head, speed: rand(1.4, 1.6), stride: 0, kind: 'lantern', h: H, glide: true };
  }
  // 多足：一条压低的长身子，八条细腿一节一节地挪
  function buildCrawler() {
    const root = new THREE.Group(); const body = new THREE.Group(); root.add(body);
    const L = rand(2.2, 2.8);
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, L, 6, 10), M.flesh); torso.rotation.x = Math.PI / 2; torso.position.y = 0.9; body.add(torso);
    const head = new THREE.Group(); head.position.set(0, 1.0, L / 2 + 0.25); body.add(head);
    const face = faceDisc(0.18, M.skin); face.position.z = 0.05; head.add(face);
    const legs = [];
    for (let i = 0; i < 8; i++) {
      const side = i % 2 ? 1 : -1, zz = -L / 2 + (Math.floor(i / 2) + 0.5) * (L / 4);
      const hip = new THREE.Group(); hip.position.set(side * 0.18, 0.95, zz); body.add(hip);
      const up = limb(0.9, 0.035, 0.025, M.flesh); up.rotation.z = side * -2.2; hip.add(up);
      const knee = new THREE.Group(); knee.position.set(side * 0.72, 0.53, 0); hip.add(knee);
      const lo = limb(1.45, 0.025, 0.012, M.flesh); lo.rotation.z = side * 0.15; knee.add(lo);
      legs.push(hip);
    }
    return { root, body, legs, arms: [], head, speed: rand(1.9, 2.2), stride: 0.35, kind: 'crawler', h: 1.4, many: true };
  }
  const BUILDERS = { tall: buildTall, antler: buildAntler, lantern: buildLantern, crawler: buildCrawler };
  const LINEUPS = [
    ['tall', 'lantern', 'lantern', 'lantern', 'tall'], ['antler', 'tall', 'tall'], ['lantern', 'lantern', 'lantern', 'lantern', 'antler'],
    ['crawler', 'tall', 'crawler'], ['tall', 'antler', 'lantern', 'lantern', 'tall', 'crawler'], ['tall'],
  ];

  function animate(f, dt, t, walking) {
    f.phase = (f.phase || Math.random() * 6) + dt * (walking ? f.speed * 2.6 : 0.4);
    const p = f.phase;
    if (f.glide) { f.body.position.y = Math.sin(p * 0.8) * 0.04; f.arms[0].rotation.z = Math.sin(p * 0.5) * 0.08; return; }
    if (f.many) { f.legs.forEach((l, i) => { l.rotation.x = Math.sin(p + i * 0.8) * (walking ? 0.35 : 0.05); l.rotation.y = Math.cos(p + i * 0.8) * 0.12; }); f.body.position.y = Math.sin(p * 2) * 0.03; return; }
    const sw = walking ? f.stride : 0.02;
    f.legs[0].rotation.x = Math.sin(p) * sw; f.legs[1].rotation.x = -Math.sin(p) * sw;
    f.arms[0].rotation.x = -Math.sin(p) * sw * 0.4; f.arms[1].rotation.x = Math.sin(p) * sw * 0.4;
    f.body.position.y = Math.abs(Math.cos(p)) * 0.05;
    f.body.rotation.z = Math.sin(p) * 0.03;
  }

  // ---------- 路口本身 ----------
  function buildSignal(lineS, red) {
    const g = new THREE.Group();
    // 横穿公路的那条路（两边延伸到雪原里）
    const cross = new THREE.Mesh(new THREE.PlaneGeometry(90, 8.5, 60, 1), M.asphalt); cross.rotation.x = -Math.PI / 2; cross.position.set(0, 0.045, -3.4); cross.receiveShadow = true; g.add(cross);
    const zebra = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_HALF * 2 - 0.4, 3.6, 8, 1), zebraMat); zebra.rotation.x = -Math.PI / 2; zebra.position.set(0, 0.075, -3.3); zebra.renderOrder = 2; g.add(zebra);
    const stop = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_HALF * 2 - 0.4, 0.42, 6, 1), M.paint); stop.rotation.x = -Math.PI / 2; stop.position.set(0, 0.075, 0); g.add(stop);
    // 灯头：三盏灯竖排，带遮光檐
    const heads = [];
    const makeHead = () => {
      const h = new THREE.Group();
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.44, 1.32, 0.34), M.housing); h.add(box);
      [['red', 0.4], ['yellow', 0], ['green', -0.4]].forEach(([k, y]) => {
        const lamp = new THREE.Mesh(new THREE.CircleGeometry(0.15, 18), LAMP[k]); lamp.position.set(0, y, 0.175); h.add(lamp);
        const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.22, 14, 1, true, Math.PI * 0.15, Math.PI * 0.7), M.housing); visor.rotation.x = Math.PI / 2; visor.position.set(0, y + 0.02, 0.28); h.add(visor);
      });
      heads.push(h); return h;
    };
    // 右侧悬臂杆：灯头挂在右车道正上方
    const px = ROAD_HALF + 0.9, pz = -7.2;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 6.4, 10), M.pole); pole.position.set(px, 3.2, pz); g.add(pole);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, px + 0.6, 8), M.pole); arm.rotation.z = Math.PI / 2; arm.position.set(px / 2 - 0.3, 6.1, pz); g.add(arm);
    const h1 = makeHead(); h1.position.set(1.2, 5.25, pz + 0.1); h1.scale.setScalar(1.25); g.add(h1);
    const h2 = makeHead(); h2.position.set(-1.6, 5.25, pz + 0.1); h2.scale.setScalar(1.25); g.add(h2);
    // 左侧路口近端一根矮杆
    const pole2 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.3, 8), M.pole); pole2.position.set(-ROAD_HALF - 0.6, 1.65, -0.6); g.add(pole2);
    const h3 = makeHead(); h3.position.set(-ROAD_HALF - 0.6, 3.6, -0.45); h3.scale.setScalar(0.8); g.add(h3);
    // 杆上的积雪
    g.traverse((o) => { if (o.isMesh) { o.castShadow = o.material !== zebraMat && o !== cross; o.receiveShadow = true; } });
    scene.add(g);
    return { g, s: lineS, red, phase: 'green', t: 0, crossers: [], queue: [], stopped: false, ran: false, done: false, scareT: 0, dead: false, count: 0, warned: false };
  }
  function setLamp(k) {
    for (const key of ['red', 'yellow', 'green']) LAMP[key].emissiveIntensity = key === k ? 5.5 : 0.03;
  }
  function removeSignal() {
    if (!sig) return;
    scene.remove(sig.g);
    sig.g.traverse((o) => { if (o.isMesh && o.geometry) o.geometry.dispose(); });
    sig = null;
    glow.intensity = 0;
  }
  function spawnCrossers() {
    const lineup = LINEUPS[Math.floor(Math.random() * LINEUPS.length)];
    let delay = 0.4;
    lineup.forEach((k) => { sig.queue.push({ k, at: delay }); delay += k === 'lantern' ? rand(0.9, 1.2) : rand(1.3, 2.2); });
    sig.lingerIdx = Math.floor(Math.random() * lineup.length);
  }
  const X0 = -(ROAD_HALF + 2.2), X1 = ROAD_HALF + 2.2;

  return {
    active: () => !!sig,
    legPlanned: () => legTimer > 0,
    state: () => sig && { phase: sig.phase, s: sig.s, z: sig.g.position.z, crossers: sig.crossers.length, queue: sig.queue.length, stopped: sig.stopped, ran: sig.ran, dead: sig.dead },
    resetForLeg() { removeSignal(); legTimer = Math.random() < 0.5 ? rand(6, 16) : -1; },
    clear() { removeSignal(); legTimer = -1; },
    forceNext(sec = 1, red = true, straggler) { legTimer = sec; forceRed = red; forceStr = straggler; },     // 检查页用
    /**
     * 每帧调用。返回 { hold: 车速要被压到 0, blackout: 车灯熄灭的程度, shake }。
     * ctx: { dt, t, carS, carX, speedMs, thr, driving, carHalfL, legRemainKm, busy }
     */
    update(ctx) {
      const { dt, carS, carX, speedMs, thr, driving, carHalfL } = ctx;
      const out = { hold: false, blackout: 0, shake: 0 };
      if (!driving) { if (sig) removeSignal(); return out; }
      if (!sig && legTimer > 0 && !ctx.busy && (ctx.legRemainKm || 0) > 1.2) {
        legTimer -= dt;
        if (legTimer <= 0) { legTimer = -1; sig = buildSignal(carS + 175, forceRed ?? Math.random() < 0.85); forceRed = null; if (forceStr !== undefined) { sig.forceStraggler = forceStr; forceStr = undefined; } setLamp('green'); }
      }
      if (!sig) return out;
      sig.t += dt;
      const front = carS + carHalfL;
      const dist = sig.s - front;          // 车头离停止线还有多远
      const z = -(sig.s - carS);
      sig.g.position.set(0, 0, z);
      // 变灯
      if (sig.phase === 'green' && sig.red && dist < 88 && !sig.done) { sig.phase = 'yellow'; sig.t = 0; setLamp('yellow'); }
      if (sig.phase === 'yellow' && sig.t > 1.8) {
        sig.phase = 'red'; sig.t = 0; setLamp('red'); spawnCrossers();
        if (hooks.onSignal) hooks.onSignal({ type: 'red', dist: Math.round(dist) });
      }
      // 过马路的：按队列一个个出来
      if (sig.phase === 'red' && !sig.dead) {
        for (let i = sig.queue.length - 1; i >= 0; i--) {
          if (sig.t >= sig.queue[i].at) {
            const f = BUILDERS[sig.queue[i].k]();
            f.idx = sig.count++;
            f.x = X0; f.z = -3.3 + rand(-0.7, 0.7);
            f.root.position.set(f.x, 0, f.z); f.root.rotation.y = Math.PI / 2;
            f.root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
            sig.g.add(f.root); sig.crossers.push(f);
            sig.queue.splice(i, 1);
          }
        }
      }
      // 停车判定
      if ((sig.phase === 'red' || sig.phase === 'yellow') && !sig.ran) {
        if (dist > -0.3 && dist < 80) {
          // 踩着刹车：车会减速、慢慢滑到线前三米停住；停稳后松开刹车也不会往前溜
          const creep = dist > 7.5 ? Math.max(2.6, (dist - 7) * 0.9) : 0;   // 停在线前七米：留出视线看它们过马路
          if (thr < 0 || sig.stopped) { out.hold = true; out.limit = creep; }
          if (speedMs < 0.4 && dist < 13) sig.stopped = true;
          if (sig.stopped && thr > 0) { sig.stopped = false; out.hold = false; }   // 踩油门 = 要闯
        }
        if (sig.phase === 'red' && dist < -0.6) {
          // 闯了
          sig.ran = true; sig.scareT = 1.3; sig.stopped = false;
          if (hooks.onSignal) hooks.onSignal({ type: 'ran' });
          let f = sig.crossers.reduce((best, c) => (!best || Math.abs(c.x - carX) < Math.abs(best.x - carX) ? c : best), null);
          if (!f) { f = buildTall(); sig.g.add(f.root); sig.crossers.push(f); }
          sig.scarer = f;
        }
      }
      // 走路、回头看车、有一个会在车前停一下
      const camDz = -z;   // 路口到车的距离（沿路）
      for (let i = sig.crossers.length - 1; i >= 0; i--) {
        const f = sig.crossers[i];
        if (sig.scarer === f && sig.scareT > 0) {
          // 挡风玻璃前面：跟着车走，正对着你
          f.x = carX; f.z = (sig.s - carS) - carHalfL - 2.4;
          f.root.position.set(f.x, 0, f.z); f.root.rotation.y = 0;
          f.head.rotation.set(0, 0, 0);
          animate(f, dt, ctx.t, false);
          continue;
        }
        let walking = true;
        if (f.idx === sig.lingerIdx && sig.stopped && Math.abs(f.x - carX) < 0.5 && (f.lingered || 0) < 2.6) {
          f.lingered = (f.lingered || 0) + dt; walking = false;
          f.root.rotation.y += (0 - f.root.rotation.y) * Math.min(1, dt * 2);    // 慢慢转过来正对着车
        } else {
          f.root.rotation.y += (Math.PI / 2 - f.root.rotation.y) * Math.min(1, dt * 2);
          f.x += f.speed * dt;
        }
        f.root.position.x = f.x;
        // 头跟着车转
        const want = Math.atan2(carX - f.x, camDz - f.z) - f.root.rotation.y;
        const near = Math.abs(f.x - carX) < 5 ? 1 : 0.15;
        f.head.rotation.y += (Math.max(-1.4, Math.min(1.4, want)) * near - f.head.rotation.y) * Math.min(1, dt * 1.5);
        animate(f, dt, ctx.t, walking);
        if (f.x > X1) { sig.g.remove(f.root); sig.crossers.splice(i, 1); }
      }
      // 全部走完：绿灯
      if (sig.phase === 'red' && !sig.ran && sig.queue.length === 0 && sig.crossers.length === 0 && sig.t > 5) {
        sig.phase = 'green'; sig.t = 0; sig.done = true; setLamp('green');
        if (hooks.onSignal) hooks.onSignal({ type: sig.stopped ? 'waited' : 'passed', count: sig.count });
        sig.stopped = false;
        // 三成多的时候，绿灯亮了还有最后一个慢吞吞地从雾里出来
        if (Math.random() < (sig.forceStraggler ?? 0.35)) {
          const f = (Math.random() < 0.6 ? buildTall : buildCrawler)();
          f.speed = 1.2; f.x = carX - 2.4; f.z = -3.3; f.idx = -1; f.straggler = true;   // 一直站在斑马线上，你没注意到它
          f.root.position.set(f.x, 0, f.z); f.root.rotation.y = Math.PI / 2;
          f.root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
          sig.g.add(f.root); sig.crossers.push(f); sig.straggler = f;
        }
      }
      // 绿灯后：踩着刹车就继续停着（数三秒）；车头压过斑马线时最后一个正好在车前 = 撞上
      if (sig.phase === 'green' && !sig.dead && dist > -0.5 && dist < 14 && thr < 0 && sig.t < 8) { out.hold = true; out.limit = 0; }
      if (sig.straggler && !sig.straggler.hitDone) {
        const f = sig.straggler;
        if (dist < -1.2 && dist > -6 && Math.abs(f.x - carX) < 1.5) {
          f.hitDone = true; sig.scarer = f; sig.scareT = 1.1;
          if (hooks.onSignal) hooks.onSignal({ type: 'straggler_hit' });
        } else if (f.x > carX + 1.6 && dist > -1.2) {
          f.hitDone = true;
          if (hooks.onSignal) hooks.onSignal({ type: 'straggler_waited' });
        }
      }
      // 闯红灯的那一下：车灯闪灭，然后路口整个黑掉
      if (sig.scareT > 0) {
        sig.scareT -= dt;
        out.blackout = sig.scareT > 0.35 ? (Math.random() < 0.5 ? 1 : 0.2) : 1;
        out.shake = 0.35;
        if (sig.scareT <= 0) {
          for (const f of sig.crossers) sig.g.remove(f.root);
          sig.crossers.length = 0; sig.queue.length = 0; sig.dead = true; sig.scarer = null;
          setLamp('none');
        }
      }
      // 红光照路
      const redOn = sig.phase === 'red' && !sig.dead ? 1 : sig.phase === 'yellow' ? 0.5 : 0;
      bentPoint(0, 5.0, z - 7.0, glow.position);
      glow.color.set(sig.phase === 'yellow' ? '#ffae1a' : sig.phase === 'green' ? '#1dff86' : '#ff2a18');
      glow.intensity = (sig.dead ? 0 : redOn ? 60 * redOn : 12) * (z > -150 ? 1 : 0);
      if (z > 40) removeSignal();
      return out;
    },
  };
}
