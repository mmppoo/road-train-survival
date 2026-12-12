// 玄门摊位的仙气：地上缓缓转动的法阵、直插夜空的光柱、绕着摊子飘的宝物、往上飘的灵光。
// 全部是加色叠加的发光件，交给后期辉光去晕开；每家摊子一种主色。
// 用法：const fx = buildXuanFx(THREE, 'shop_fog'); group.add(fx.group); 每帧 fx.update(dt, t, appear01)

export const XUAN_COLORS = {
  shop_yeti:  { main: '#6fe3ff', second: '#d8f6ff' },   // 冰渊：冰蓝
  shop_rat:   { main: '#5dffb0', second: '#c8ffd8' },   // 丹房：玉绿
  shop_scrap: { main: '#ffb347', second: '#ffe2a8' },   // 机巧：琥珀
  shop_fog:   { main: '#b07cff', second: '#e9d8ff' },   // 雾隐：紫
  shop_cook:  { main: '#ff7a3a', second: '#ffd2a0' },   // 灶神：炉火
  shop_army:  { main: '#ffc85a', second: '#fff0c2' },   // 玄甲：金
};

const ARRAY_FRAG = /* glsl */`
  uniform vec3 uColor; uniform vec3 uColor2; uniform float uTime; uniform float uAppear;
  varying vec2 vUv;
  #define PI 3.14159265
  float ring(float r, float c, float w) { return smoothstep(w, 0.0, abs(r - c)); }
  float hash(float n) { return fract(sin(n) * 43758.5453); }
  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    if (r > 1.0) discard;
    float a = atan(p.y, p.x);
    float a1 = a + uTime * 0.25, a2 = a - uTime * 0.4;
    float v = 0.0;
    // 三道同心圆环
    v += ring(r, 0.97, 0.012) + ring(r, 0.90, 0.006) * 0.8 + ring(r, 0.62, 0.008) + ring(r, 0.56, 0.004) * 0.7 + ring(r, 0.28, 0.006);
    // 外圈：一圈抽象符纹（刻痕式短划，不是文字）
    float seg = floor((a1 + PI) / (2.0 * PI) * 48.0);
    float local = fract((a1 + PI) / (2.0 * PI) * 48.0);
    float h = hash(seg);
    float glyph = step(0.25, local) * step(local, 0.75) * smoothstep(0.012, 0.0, abs(r - (0.935 + (h - 0.5) * 0.03)));
    glyph += step(0.4, local) * step(local, 0.6) * step(0.92, r) * step(r, 0.95) * step(0.5, h);
    v += glyph * 0.9;
    // 中圈：反向转的八卦式扇形刻线
    float spokes = smoothstep(0.03, 0.0, abs(sin(a2 * 4.0))) * step(0.28, r) * step(r, 0.56);
    v += spokes * 0.55;
    // 内圈：八卦——八个方位各三道短横（实线或中间断开），由卦象决定，不是文字
    float sector = floor((a1 + PI) / (2.0 * PI) * 8.0);
    float sa = fract((a1 + PI) / (2.0 * PI) * 8.0) - 0.5;          // 在本方位内的角度位置，-0.5~0.5
    float trig = mod(sector * 5.0 + 3.0, 8.0);                        // 打乱一下卦序
    for (int k = 0; k < 3; k++) {
      float rr = 0.36 + float(k) * 0.055;
      float yin = mod(floor(trig / pow(2.0, float(k))), 2.0);         // 1 = 阴爻（中间断开）
      float bar = smoothstep(0.012, 0.0, abs(r - rr)) * step(abs(sa), 0.3);
      bar *= 1.0 - yin * step(abs(sa), 0.06);
      v += bar * 0.9;
    }
    // 中心：太极式的一圈双色
    float yy = step(0.0, sin(a1 + r * 6.0));
    v += smoothstep(0.012, 0.0, abs(r - 0.18)) * 0.8 + (1.0 - smoothstep(0.16, 0.18, r)) * (0.15 + 0.3 * yy);
    // 底下一层淡淡的光
    float glow = (1.0 - smoothstep(0.0, 1.0, r)) * 0.18;
    float pulse = 0.75 + 0.25 * sin(uTime * 2.0 - r * 6.0);
    vec3 col = mix(uColor, uColor2, smoothstep(0.4, 1.0, v)) * (v * pulse * 1.6) + uColor * glow;
    float edgeFade = smoothstep(1.0, 0.94, r);
    gl_FragColor = vec4(col * uAppear * edgeFade, 1.0);
  }`;

const PILLAR_FRAG = /* glsl */`
  uniform vec3 uColor; uniform float uTime; uniform float uAppear;
  varying vec2 vUv;
  void main() {
    // 竖直方向越往上越淡；横向中间亮两边暗；表面有往上流的光纹
    float side = 1.0 - abs(vUv.x * 2.0 - 1.0);
    side = pow(side, 1.6);
    float up = pow(1.0 - vUv.y, 1.4);
    float flow = 0.65 + 0.35 * sin(vUv.y * 40.0 - uTime * 3.0 + vUv.x * 6.0);
    float a = side * up * flow * uAppear;
    gl_FragColor = vec4(uColor * a * 1.4, 1.0);
  }`;

const BASIC_VERT = /* glsl */`
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

export function buildXuanFx(THREE, kind, opts = {}) {
  const C = XUAN_COLORS[kind] || XUAN_COLORS.shop_fog;
  const main = new THREE.Color(C.main), second = new THREE.Color(C.second);
  const radius = opts.radius || 3.4;
  const group = new THREE.Group();
  group.name = 'xuanFx_' + kind;
  const add = { blending: THREE.AdditiveBlending, transparent: true, depthWrite: false };

  // 法阵：贴地一张圆片
  const arrU = { uColor: { value: main }, uColor2: { value: second }, uTime: { value: 0 }, uAppear: { value: 0 } };
  const arr = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), new THREE.ShaderMaterial({ ...add, uniforms: arrU, vertexShader: BASIC_VERT, fragmentShader: ARRAY_FRAG, side: THREE.DoubleSide, fog: false }));
  arr.rotation.x = -Math.PI / 2; arr.position.y = 0.04; arr.renderOrder = 3;
  group.add(arr);

  // 光柱：两张十字交叉的竖片，从法阵中心直插夜空（远处就能看见）
  const pilU = { uColor: { value: main }, uTime: { value: 0 }, uAppear: { value: 0 } };
  const pilMat = new THREE.ShaderMaterial({ ...add, uniforms: pilU, vertexShader: BASIC_VERT, fragmentShader: PILLAR_FRAG, side: THREE.DoubleSide, fog: false });
  // 精细摊位（opts.pillarBase = 屋脊高度）：光柱从屋脊后面升起，不穿过摊子里面，免得把货架冲成一片白
  const pilBase = opts.pillarBase || 0, pilBack = opts.pillarBack || 0;
  const pilGeo = new THREE.PlaneGeometry(1.1, 60); pilGeo.translate(0, 30, 0);
  for (let i = 0; i < 2; i++) { const m = new THREE.Mesh(pilGeo, pilMat); m.rotation.y = i * Math.PI / 2; m.position.set(pilBack, pilBase, 0); m.renderOrder = 3; group.add(m); }
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.14, 60, 10, 1, true), new THREE.MeshBasicMaterial({ ...add, color: second, opacity: 0.5, fog: false }));
  core.position.set(pilBack, 30 + pilBase, 0); group.add(core);

  // 绕摊子飘的宝物：发光的晶石、玉环、小铜鼎（简化成几何体，靠辉光出效果）
  const relics = [];
  const relicGeos = [new THREE.OctahedronGeometry(0.13, 0), new THREE.TorusGeometry(0.12, 0.03, 8, 20), new THREE.IcosahedronGeometry(0.1, 0), new THREE.OctahedronGeometry(0.09, 0)];
  const relicMats = [
    new THREE.MeshStandardMaterial({ color: main, emissive: main, emissiveIntensity: 2.0, roughness: 0.2, metalness: 0.1 }),
    new THREE.MeshStandardMaterial({ color: second, emissive: second, emissiveIntensity: 1.4, roughness: 0.25, metalness: 0.3 }),
  ];
  const N_REL = 7;
  for (let i = 0; i < N_REL; i++) {
    const m = new THREE.Mesh(relicGeos[i % relicGeos.length], relicMats[i % 2]);
    m.userData = { a0: (i / N_REL) * Math.PI * 2, r: radius * (0.72 + (i % 3) * 0.1), h: 2.2 + (i % 4) * 0.45, sp: 0.35 + (i % 3) * 0.08, ph: i * 1.7 };
    group.add(m); relics.push(m);
  }

  // 灵光：从法阵往上飘的光点
  const N = 90;
  const pos = new Float32Array(N * 3), life = new Float32Array(N), vel = new Float32Array(N);
  const reset = (i, init) => {
    const a = Math.random() * Math.PI * 2, rr = Math.sqrt(Math.random()) * radius * 0.95;
    pos[i * 3] = Math.cos(a) * rr; pos[i * 3 + 1] = init ? Math.random() * 6 : 0.05; pos[i * 3 + 2] = Math.sin(a) * rr;
    vel[i] = 0.5 + Math.random() * 1.1; life[i] = 0;
  };
  for (let i = 0; i < N; i++) reset(i, true);
  const mgeo = new THREE.BufferGeometry(); mgeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const dot = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'); const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); })();
  const motes = new THREE.Points(mgeo, new THREE.PointsMaterial({ ...add, map: dot, color: second, size: 0.09, opacity: 0, fog: false }));
  group.add(motes);

  // 一盏有色点光源，把摊子和摊主染上这一家的颜色
  const light = new THREE.PointLight(main, 0, 14, 2);
  light.position.set(0, 2.4, 0); group.add(light);

  let appear = 0;
  function update(dt = 0.016, t = 0, target = 1) {
    appear += (target - appear) * (1 - Math.exp(-1.6 * dt));
    arrU.uTime.value = t; arrU.uAppear.value = appear;
    pilU.uTime.value = t; pilU.uAppear.value = appear * 0.32;
    core.material.opacity = 0.18 * appear;
    for (const m of relics) {
      const d = m.userData; const a = d.a0 + t * d.sp;
      m.position.set(Math.cos(a) * d.r, d.h + Math.sin(t * 1.3 + d.ph) * 0.18, Math.sin(a) * d.r);
      m.rotation.set(t * 0.7 + d.ph, t * 1.1, 0);
      m.scale.setScalar(Math.max(0.001, appear));
    }
    for (let i = 0; i < N; i++) {
      life[i] += dt; pos[i * 3 + 1] += vel[i] * dt;
      pos[i * 3] += Math.sin(t * 1.5 + i) * 0.1 * dt;
      if (pos[i * 3 + 1] > 6 + (i % 5)) reset(i, false);
    }
    mgeo.attributes.position.needsUpdate = true;
    motes.material.opacity = 0.85 * appear;
    light.intensity = 9 * appear * (0.9 + 0.1 * Math.sin(t * 3.1));
  }
  update(0, 0, 0);
  return {
    group, update,
    dispose() { group.traverse((o) => { o.geometry?.dispose?.(); if (o.material) o.material.dispose?.(); }); dot.dispose(); },
  };
}
