// 事件场景道具：底部弹出选择题事件时，上方停车画面里摆出的东西（路障、翻倒的车、篝火、信号塔、加油机、
// 脱轨车厢、防空洞门、坠落卫星、温泉蒸汽、冰面、物资堆）。程序化低多边形，真实受光，不做文字。
// 坐标：底部 y=0，正面朝 +Z（朝镜头），左右居中。

function mat(THREE, color, o = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? 0.75, metalness: o.metal ?? 0.2, emissive: o.emissive || '#000000', emissiveIntensity: o.ei ?? 1, transparent: !!o.opacity, opacity: o.opacity ?? 1, depthWrite: o.opacity ? false : true });
}
function box(THREE, g, w, h, d, m, x, y, z, rx = 0, ry = 0, rz = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  mesh.position.set(x, y, z); mesh.rotation.set(rx, ry, rz);
  mesh.castShadow = true; mesh.receiveShadow = true;
  g.add(mesh);
  return mesh;
}
function cyl(THREE, g, r1, r2, h, m, x, y, z, seg = 12, rx = 0, rz = 0) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), m);
  mesh.position.set(x, y, z); mesh.rotation.set(rx, 0, rz);
  mesh.castShadow = true; mesh.receiveShadow = true;
  g.add(mesh);
  return mesh;
}

export const EVENT_PROP_KINDS = ['barricade', 'wreck', 'wreck_tipped', 'campfire', 'tower', 'fuelpump', 'train', 'bunker', 'pod', 'steam', 'ice', 'crates', 'airdrop'];

export function buildEventProp(THREE, kind) {
  const g = new THREE.Group();
  const snow = mat(THREE, '#e9f0f7', { rough: 0.95, metal: 0 });
  const steel = mat(THREE, '#3a3f46', { metal: 0.6, rough: 0.5 });
  const rust = mat(THREE, '#5b3a26', { metal: 0.4, rough: 0.8 });
  let update = () => {};
  let light = null;

  if (kind === 'barricade') {
    // 轮胎、木板、尖刺和一条铁丝网拦住整条车道
    const tire = mat(THREE, '#17191c', { rough: 0.9 });
    for (let i = 0; i < 5; i++) {
      const t = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.18, 8, 16), tire);
      t.rotation.x = Math.PI / 2; t.position.set(-2.4 + i * 1.2, 0.18 + (i % 2) * 0.36, (i % 2) * 0.2);
      t.castShadow = true; g.add(t);
    }
    const plank = mat(THREE, '#6b4a2e', { rough: 0.85, metal: 0 });
    for (let i = 0; i < 4; i++) box(THREE, g, 1.8, 0.16, 0.08, plank, -2.1 + i * 1.4, 0.75, 0.05, 0, 0, (i % 2 ? 0.25 : -0.2));
    const spike = mat(THREE, '#2b2f33', { metal: 0.7, rough: 0.4 });
    for (let i = 0; i < 6; i++) {
      const s = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.9, 6), spike);
      s.position.set(-2.6 + i * 1.05, 0.55, 0.45); s.rotation.x = 0.7; s.castShadow = true; g.add(s);
    }
    box(THREE, g, 6.2, 0.1, 0.5, snow, 0, 0.05, 0);
    const lamp = box(THREE, g, 0.18, 0.18, 0.18, mat(THREE, '#331100', { emissive: '#ff6a1a', ei: 3 }), 2.7, 1.1, 0);
    update = (dt, t) => { lamp.material.emissiveIntensity = Math.floor(t * 2.2) % 2 ? 3.5 : 0.4; };
  } else if (kind === 'wreck' || kind === 'wreck_tipped') {
    // 被弃的小汽车（侧翻版斜躺在路边）
    const paint = mat(THREE, ['#4b5563', '#7f1d1d', '#1e3a5f', '#3f3f46'][Math.floor(Math.random() * 4)], { metal: 0.5, rough: 0.55 });
    const car = new THREE.Group();
    box(THREE, car, 1.8, 0.7, 4.1, paint, 0, 0.6, 0);
    box(THREE, car, 1.6, 0.6, 2.0, paint, 0, 1.2, 0.2);
    box(THREE, car, 1.62, 0.42, 1.0, mat(THREE, '#0b1118', { metal: 0.9, rough: 0.1 }), 0, 1.22, -0.75);
    box(THREE, car, 1.66, 0.14, 2.0, snow, 0, 1.56, 0.2);
    for (const [x, z] of [[-0.85, -1.3], [0.85, -1.3], [-0.85, 1.3], [0.85, 1.3]]) cyl(THREE, car, 0.34, 0.34, 0.24, mat(THREE, '#16181b', { rough: 0.9 }), x, 0.34, z, 14, 0, Math.PI / 2);
    box(THREE, car, 1.7, 0.08, 0.1, rust, 0, 0.45, -2.05);
    if (kind === 'wreck_tipped') { car.rotation.z = 1.35; car.position.y = 0.9; }
    else car.rotation.y = 0.35;
    g.add(car);
    box(THREE, g, 3.2, 0.25, 4.6, snow, 0.3, 0.12, 0, 0, 0.2, 0);
  } else if (kind === 'campfire') {
    const log = mat(THREE, '#4a2f1c', { rough: 0.9, metal: 0 });
    for (let i = 0; i < 4; i++) cyl(THREE, g, 0.08, 0.08, 1.0, log, 0, 0.12, 0, 8, Math.PI / 2, 0).rotation.y = i * Math.PI / 4;
    const flame = mat(THREE, '#ff8a1a', { emissive: '#ff6a00', ei: 3, opacity: 0.9 });
    const flames = [];
    for (let i = 0; i < 3; i++) {
      const f = new THREE.Mesh(new THREE.ConeGeometry(0.22 - i * 0.05, 0.7 - i * 0.12, 7), flame);
      f.position.set((i - 1) * 0.12, 0.45, (i % 2) * 0.1); g.add(f); flames.push(f);
    }
    for (let i = 0; i < 8; i++) { const st = box(THREE, g, 0.22, 0.14, 0.2, mat(THREE, '#5c6168', { rough: 0.95 }), Math.cos(i / 8 * Math.PI * 2) * 0.62, 0.07, Math.sin(i / 8 * Math.PI * 2) * 0.62); st.rotation.y = i; }
    light = new THREE.PointLight('#ff8a3a', 6, 9, 1.6);
    light.position.set(0, 0.9, 0); g.add(light);
    update = (dt, t) => {
      flames.forEach((f, i) => { f.scale.y = 1 + Math.sin(t * 11 + i * 2) * 0.18; f.scale.x = 1 + Math.sin(t * 7 + i) * 0.1; });
      light.intensity = 5.5 + Math.sin(t * 13) * 0.8 + Math.sin(t * 5.3) * 0.5;
    };
  } else if (kind === 'tower') {
    // 旧气象站 / 信号塔：钢架塔 + 天线 + 顶上闪红灯
    const leg = mat(THREE, '#5a6068', { metal: 0.7, rough: 0.45 });
    for (const [x, z] of [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]]) {
      const l = cyl(THREE, g, 0.07, 0.09, 12, leg, x * 0.55, 6, z * 0.55, 6);
      l.rotation.set(-z * 0.045, 0, x * 0.045);
    }
    for (let h = 1; h < 12; h += 1.6) box(THREE, g, 1.4 - h * 0.05, 0.06, 0.06, leg, 0, h, 0, 0, 0, 0.6), box(THREE, g, 0.06, 0.06, 1.4 - h * 0.05, leg, 0, h + 0.4, 0, 0.6, 0, 0);
    cyl(THREE, g, 0.04, 0.04, 3, leg, 0, 13.4, 0, 6);
    const dish = new THREE.Mesh(new THREE.SphereGeometry(0.7, 14, 8, 0, Math.PI * 2, 0, Math.PI / 3), mat(THREE, '#c9ced4', { metal: 0.6, rough: 0.35 }));
    dish.position.set(0.3, 10.5, 0.4); dish.rotation.x = -1.2; dish.castShadow = true; g.add(dish);
    const red = box(THREE, g, 0.22, 0.22, 0.22, mat(THREE, '#330000', { emissive: '#ff1a1a', ei: 4 }), 0, 14.9, 0);
    box(THREE, g, 2.4, 2.2, 2.0, mat(THREE, '#4b5058', { metal: 0.4, rough: 0.7 }), 2.2, 1.1, 0.6);
    box(THREE, g, 2.5, 0.2, 2.1, snow, 2.2, 2.3, 0.6);
    box(THREE, g, 0.5, 0.4, 0.05, mat(THREE, '#111', { emissive: '#4dd0ff', ei: 1.6 }), 2.0, 1.4, 1.63);
    update = (dt, t) => { red.material.emissiveIntensity = Math.floor(t * 1.4) % 2 ? 5 : 0.3; };
  } else if (kind === 'fuelpump') {
    // 加油站：顶棚 + 两台加油机
    const canopy = mat(THREE, '#d8dde3', { metal: 0.3, rough: 0.5 });
    for (const x of [-2.2, 2.2]) cyl(THREE, g, 0.15, 0.15, 4, steel, x, 2, 0, 8);
    box(THREE, g, 6.2, 0.35, 3.4, canopy, 0, 4.1, 0);
    box(THREE, g, 6.3, 0.2, 3.5, snow, 0, 4.38, 0);
    box(THREE, g, 6.25, 0.12, 0.05, mat(THREE, '#300', { emissive: '#ff3b2f', ei: 1.4 }), 0, 4.0, 1.72);
    for (const x of [-1.1, 1.1]) {
      box(THREE, g, 0.7, 1.6, 0.5, mat(THREE, '#b91c1c', { rough: 0.5, metal: 0.2 }), x, 0.8, 0);
      box(THREE, g, 0.5, 0.35, 0.04, mat(THREE, '#111', { emissive: '#ffd27a', ei: 1.2 }), x, 1.25, 0.27);
      cyl(THREE, g, 0.03, 0.03, 0.9, mat(THREE, '#111'), x + 0.38, 0.9, 0.1, 6);
    }
    light = new THREE.PointLight('#fff1d6', 4, 10, 1.6);
    light.position.set(0, 3.7, 0); g.add(light);
  } else if (kind === 'train') {
    // 脱轨的军用货车车厢，斜倒在路边
    const body = mat(THREE, '#62724f', { metal: 0.35, rough: 0.6 });
    const car = new THREE.Group();
    box(THREE, car, 2.8, 2.8, 11, body, 0, 1.9, 0);
    for (let i = -5; i <= 5; i += 1.1) box(THREE, car, 2.86, 2.6, 0.08, steel, 0, 1.9, i);
    box(THREE, car, 2.9, 0.16, 11.1, snow, 0, 3.38, 0);
    box(THREE, car, 0.06, 1.6, 2.2, mat(THREE, '#20261d', { metal: 0.4 }), 1.43, 1.7, 1);
    for (const z of [-3.8, 3.8]) for (const x of [-0.9, 0.9]) cyl(THREE, car, 0.45, 0.45, 0.2, steel, x, 0.45, z, 14, 0, Math.PI / 2);
    car.rotation.set(0, 1.25, 0.28); // 侧面朝镜头，斜倒在路边
    car.position.y = 0.2;
    g.add(car);
    for (let i = 0; i < 5; i++) box(THREE, g, 0.6, 0.4, 0.6, mat(THREE, '#4b5a3a', { rough: 0.8 }), -2.6 + i * 0.5, 0.2, 3.8 + (i % 2) * 0.6, 0, i, 0);
  } else if (kind === 'bunker') {
    // 山体里的防空洞门：混凝土门框 + 厚钢门 + 门口黄色警示灯
    const concrete = mat(THREE, '#6b6f73', { rough: 0.95, metal: 0 });
    box(THREE, g, 7, 4.6, 2.5, concrete, 0, 2.3, -0.6);
    box(THREE, g, 7.4, 1.4, 3, snow, 0, 5.1, -0.6);
    box(THREE, g, 3.4, 3.2, 0.3, mat(THREE, '#3b4148', { metal: 0.8, rough: 0.4 }), 0, 1.6, 0.72);
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.06, 6, 18), mat(THREE, '#9aa1a8', { metal: 0.9, rough: 0.3 }));
    wheel.position.set(0, 1.6, 0.92); g.add(wheel);
    for (let i = -1; i <= 1; i += 2) box(THREE, g, 0.12, 3.2, 0.12, mat(THREE, '#111', { emissive: '#f59e0b', ei: 0.2 }), i * 1.85, 1.6, 0.8);
    const warn = box(THREE, g, 0.3, 0.3, 0.3, mat(THREE, '#331a00', { emissive: '#ffb020', ei: 3 }), 0, 3.55, 0.85);
    update = (dt, t) => { warn.material.emissiveIntensity = 1.5 + Math.abs(Math.sin(t * 3)) * 3; wheel.rotation.z = Math.sin(t * 0.4) * 0.2; };
  } else if (kind === 'pod') {
    // 坠落的卫星残骸：烧红的金属球 + 太阳能板碎片 + 冒烟
    // 烧焦的深色金属外壳，只有裂缝和隔热板缝里透红光
    const hot = mat(THREE, '#1f2023', { metal: 0.75, rough: 0.55, emissive: '#ff3a00', ei: 0.06 });
    const sphere = new THREE.Mesh(new THREE.IcosahedronGeometry(1.4, 1), hot);
    sphere.position.y = 0.9; sphere.castShadow = true; g.add(sphere);
    const seam = mat(THREE, '#200800', { emissive: '#ff5a10', ei: 2.2 });
    for (let i = 0; i < 4; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(1.41, 0.03, 4, 28), seam); r.position.y = 0.9; r.rotation.set(Math.PI / 2 + i * 0.5, i * 0.8, 0); g.add(r); }
    for (let i = 0; i < 3; i++) box(THREE, g, 2.4, 0.06, 1.1, mat(THREE, '#1e3a8a', { metal: 0.8, rough: 0.2 }), Math.cos(i * 2.1) * 2.4, 0.3 + i * 0.15, Math.sin(i * 2.1) * 2.0, 0.3, i, 0.4);
    const crater = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.4, 0.4, 18), mat(THREE, '#3b3b3b', { rough: 1 }));
    crater.position.y = 0.05; crater.receiveShadow = true; g.add(crater);
    light = new THREE.PointLight('#ff6a2a', 2.2, 7, 1.8);
    light.position.set(0, 0.4, 2.0); g.add(light);
    const smoke = [];
    const sm = mat(THREE, '#555b63', { opacity: 0.35, rough: 1 });
    for (let i = 0; i < 6; i++) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.6, 8, 6), sm); g.add(p); smoke.push(p); }
    update = (dt, t) => {
      sphere.material.emissiveIntensity = 0.06 + Math.sin(t * 2) * 0.03;
      smoke.forEach((p, i) => { const k = ((t * 0.25 + i / 6) % 1); p.position.set(Math.sin(i) * 0.4 + k * 0.6, 1.8 + k * 5, Math.cos(i) * 0.3); p.scale.setScalar(0.6 + k * 1.6); p.material.opacity = 0.35 * (1 - k); });
    };
  } else if (kind === 'steam') {
    // 温泉地裂：冒白雾的水面
    const water = new THREE.Mesh(new THREE.CircleGeometry(2.6, 24), mat(THREE, '#3b6f86', { metal: 0.2, rough: 0.15, emissive: '#0d3a4a', ei: 0.6 }));
    water.rotation.x = -Math.PI / 2; water.position.y = 0.04; g.add(water);
    for (let i = 0; i < 10; i++) { const r = box(THREE, g, 0.8, 0.45, 0.7, mat(THREE, '#5a5f66', { rough: 0.95 }), Math.cos(i / 10 * 6.28) * 2.8, 0.2, Math.sin(i / 10 * 6.28) * 2.8); r.rotation.y = i; }
    const puffs = [];
    const sm = mat(THREE, '#f1f5f9', { opacity: 0.3, rough: 1 });
    for (let i = 0; i < 9; i++) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.7, 8, 6), sm); g.add(p); puffs.push(p); }
    update = (dt, t) => {
      puffs.forEach((p, i) => { const k = ((t * 0.18 + i / 9) % 1); p.position.set(Math.cos(i * 1.7) * 1.6 + k * 0.5, 0.4 + k * 3.2, Math.sin(i * 1.7) * 1.4); p.scale.setScalar(0.5 + k * 1.8); p.material.opacity = 0.32 * (1 - k); });
    };
  } else if (kind === 'ice') {
    // 冰封湖面：大片发青的冰和裂纹
    const ice = new THREE.Mesh(new THREE.BoxGeometry(9, 0.06, 7), mat(THREE, '#a9d8ef', { metal: 0.3, rough: 0.08, emissive: '#0c2a3a', ei: 0.5 }));
    ice.position.y = 0.03; ice.receiveShadow = true; g.add(ice);
    const crack = mat(THREE, '#e0f2fe', { emissive: '#7dd3fc', ei: 0.6 });
    for (let i = 0; i < 7; i++) box(THREE, g, 2 + Math.random() * 2, 0.02, 0.04, crack, -3 + i, 0.07, -2 + (i % 3) * 1.6, 0, i * 0.7, 0);
  } else if (kind === 'crates' || kind === 'airdrop') {
    // 散落的物资箱堆（空投、物资专列）
    const olive = mat(THREE, '#4b5a3a', { rough: 0.8 });
    const band = mat(THREE, '#2b2f33', { metal: 0.6, rough: 0.5 });
    const spots = [[0, 0, 0], [1.1, 0, 0.2], [0.5, 0.62, 0.1], [-1.2, 0, -0.3], [-0.6, 0, 0.9]];
    spots.forEach(([x, y, z], i) => {
      box(THREE, g, 0.95, 0.62, 0.6, olive, x, y + 0.31, z, 0, i * 0.4, 0);
      box(THREE, g, 0.97, 0.64, 0.08, band, x, y + 0.31, z + 0.22, 0, i * 0.4, 0);
    });
    if (kind === 'airdrop') {
    const chute = new THREE.Mesh(new THREE.SphereGeometry(1.6, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2.4), mat(THREE, '#c2410c', { rough: 0.9, opacity: 0.92 }));
    chute.position.set(-2.4, -0.4, -1.2); chute.rotation.set(1.2, 0, 0.4); g.add(chute);
    }
  }
  g.traverse((o) => { if (o.isMesh) o.castShadow = o.castShadow !== false; });
  return { group: g, update, light };
}
