// 公路的天地（照复刻页面的做法整套搬过来）：
// 天空：浓群青的天顶 → 亮天蓝 → 贴着地平线一条发白的雾带，几丝被风拉长的卷云，夜里是深蓝和星星；
// 远山：地平线上一圈，带雪顶、被大气冲淡成蓝色；
// 大地：一块跟着车走的放射状网格，从车边一直铺到四公里外，高度和颜色按世界坐标算（车开过去地钉在原地），
//       近处是草根色、远处画出一簇簇草的明暗和散落的小白花，和近处的真草接上；冬天换成雪原。
// 光和空气：暖白的太阳、蓝紫的天光、很淡的空气（看得很远）。夜里是月光。
// 都在「公路坐标」里：车在原点附近，世界沿 +z 流过来；世界里沿路的坐标 = carS - z。

// 噪声：和复刻页面完全一致
export const VISTA_GLSL = /* glsl */`
float vHash(vec2 p) { return fract(sin(p.x * 127.1 + p.y * 311.7) * 43758.5453); }
float vNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  float a = vHash(i), b = vHash(i + vec2(1, 0)), c = vHash(i + vec2(0, 1)), d = vHash(i + vec2(1, 1));
  return a + (b - a) * f.x + (c - a) * f.y + (a - b - c + d) * f.x * f.y;
}
float vFbm4(vec2 p) { float s = 0.0, a = 0.5, n = 0.0; for (int i = 0; i < 4; i++) { s += a * vNoise(p); n += a; p = p * 2.03 + vec2(17.1, 9.3); a *= 0.5; } return s / n; }
float vFbm6(vec2 p) { float s = 0.0, a = 0.5, n = 0.0; for (int i = 0; i < 6; i++) { s += a * vNoise(p); n += a; p = p * 2.03 + vec2(17.1, 9.3); a *= 0.5; } return s / n; }
// 地面高度（p.x = 横向，p.y = 沿路的世界坐标）：路两边十来米是平的，再往外是缓缓起伏的草甸，远处有大的坡
// 湖：离路远的低洼处（只在 uLakes > 0 的路段）
uniform float uLakes;
float lakeMask(vec2 p) { return smoothstep(0.66, 0.69, vFbm4(p * 0.0035 + 50.0)) * smoothstep(70.0, 130.0, abs(p.x)) * uLakes; }
float vistaH(vec2 p) {
  float ax = abs(p.x);
  float meadow = (vNoise(p * 0.012) * 0.62 + vNoise(p * 0.0244 + 17.0) * 0.38 - 0.5) * 5.0 + (vNoise(p * 0.06) - 0.5) * 0.8;
  float swell = (vNoise(p * 0.0035 + 3.0) - 0.4) * 12.0 * smoothstep(250.0, 900.0, ax);
  float side = smoothstep(8.0, 30.0, ax);
  float h = (meadow * 0.8 - 0.6) * side + max(swell, 0.0) - 0.12 * (1.0 - smoothstep(4.8, 6.0, ax));
  return mix(h, -0.6, lakeMask(p));
}
`;

// 每一季的大地颜色（线性值，和复刻页面一样的写法）：深、茂、亮三档
const LAND = {
  summer: [[0.22, 0.50, 0.05], [0.45, 0.72, 0.09], [0.72, 0.86, 0.18]],
  spring: [[0.14, 0.44, 0.07], [0.34, 0.68, 0.13], [0.60, 0.86, 0.30]],
  autumn: [[0.40, 0.26, 0.05], [0.68, 0.48, 0.10], [0.86, 0.68, 0.22]],
  winter: [[0.66, 0.70, 0.88], [0.86, 0.89, 0.98], [0.98, 0.97, 0.95]],
};
export const VISTA_LAND = LAND;

export function createVista(THREE, { scene, bendify, groundUniforms, small }) {
  const tmp = new THREE.Color();
  const tmpV4 = new THREE.Vector4();
  // ---------- 天空 ----------
  const SU = {
    uTime: { value: 0 }, uSun: { value: new THREE.Vector3(0.62, 0.68, -0.4).normalize() },
    uZenith: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uLow: { value: new THREE.Color() }, uHaze: { value: new THREE.Color() },
    uCloud: { value: new THREE.Color() }, uNight: { value: 0 }, uOvercast: { value: 0 }, uHeading: { value: 0 },
  };
  const skyMat = new THREE.ShaderMaterial({
    uniforms: SU, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 vDir; void main() { vDir = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`,
    fragmentShader: `
      uniform float uTime, uNight, uOvercast, uHeading; uniform vec3 uSun, uZenith, uMid, uLow, uHaze, uCloud; varying vec3 vDir;
      ${VISTA_GLSL}
      void main() {
        vec3 d = normalize(vDir);
        float h = d.y;
        vec3 c = mix(uLow, uMid, smoothstep(0.02, 0.22, h));
        c = mix(c, uZenith, smoothstep(0.22, 0.85, h));
        c = mix(uHaze, c, smoothstep(-0.01, 0.075 + uOvercast * 0.25, h));
        // 卷云：沿一个方向拉得很长的细丝，只在中低空，随风慢慢挪
        vec2 q = d.xz / max(0.08, h + 0.12);
        float w = vFbm6(vec2(q.x * 0.9 + q.y * 0.35, q.y * 4.2 - q.x * 0.6) + vec2(uTime * 0.012 + uHeading, 0.0));
        float streak = smoothstep(0.64 - uOvercast * 0.3, 0.86, w) * smoothstep(0.01, 0.06, h) * (1.0 - smoothstep(0.1, 0.22 + uOvercast * 0.5, h));
        c = mix(c, uCloud, streak * (0.45 + uOvercast * 0.4));
        // 太阳 / 月亮那一侧天色稍亮
        float sd = max(dot(d, normalize(uSun)), 0.0);
        c += mix(vec3(0.25, 0.22, 0.15) * 0.35, vec3(0.12, 0.16, 0.3) * 0.5, uNight) * pow(sd, 6.0) * (1.0 - uOvercast * 0.7);
        // 夜里：星星和月亮
        if (uNight > 0.01) {
          vec2 sp = vec2(atan(d.z, d.x) * 180.0, h * 260.0);
          vec2 cell = floor(sp); vec2 fp = fract(sp) - 0.5;
          float st = step(0.985, vHash(cell)) * (1.0 - smoothstep(0.05, 0.22, length(fp)));
          st *= 0.6 + 0.4 * sin(uTime * (1.0 + vHash(cell + 3.0) * 3.0) + vHash(cell) * 40.0);
          c += vec3(0.85, 0.9, 1.0) * st * smoothstep(0.04, 0.3, h) * uNight * (1.0 - uOvercast);
          c += vec3(0.9, 0.93, 1.0) * smoothstep(0.9993, 0.9997, sd) * uNight * 3.0 * (1.0 - uOvercast * 0.8);
          c += vec3(0.25, 0.3, 0.5) * pow(sd, 120.0) * uNight;
        }
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(9000, 48, 24), skyMat);
  sky.frustumCulled = false;
  sky.renderOrder = -10;
  scene.add(sky);

  // ---------- 远山：地平线上一圈，两边高、正前方低（路通向开阔处） ----------
  const MU = { uLowC: { value: new THREE.Color('#5a78c8') }, uHiC: { value: new THREE.Color('#c9d6f2') }, uSnowC: { value: new THREE.Color('#eef2fb') } };
  {
    const segs = 360, R = 5200, pos = [], top = [], idx = [];
    const vn = (x, y) => { const h = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }; const ix = Math.floor(x), iy = Math.floor(y); let fx = x - ix, fy = y - iy; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); const a = h(ix, iy), b = h(ix + 1, iy), c = h(ix, iy + 1), d = h(ix + 1, iy + 1); return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy; };
    const fbm = (x, y, o) => { let s = 0, a = 0.5, n = 0; for (let i = 0; i < o; i++) { s += a * vn(x, y); n += a; x = x * 2.03 + 17.1; y = y * 2.03 + 9.3; a *= 0.5; } return s / n; };
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const x = Math.cos(a) * R, z = Math.sin(a) * R;
      // 正前方（-z）留一个大豁口：路一直通到天边
      const front = Math.max(0, -Math.sin(a));
      const mask = 0.25 + 0.75 * (1 - Math.pow(front, 6) * 0.85);
      const hgt = (fbm(a * 9.0, 1.3, 5) + fbm(a * 31.0, 7.7, 3) * 0.35) * 480 * mask + 10;
      pos.push(x, -30, z, x, hgt, z);
      const sn = Math.min(1, Math.max(0, (hgt - 260) / 200));
      top.push(0, 1 + sn);
      if (i < segs) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
    }
    const mg = new THREE.BufferGeometry();
    mg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    mg.setAttribute('aTop', new THREE.Float32BufferAttribute(top, 1));
    mg.setIndex(idx);
    var mountains = new THREE.Mesh(mg, new THREE.ShaderMaterial({
      uniforms: MU, side: THREE.DoubleSide, fog: false, depthWrite: true,
      vertexShader: 'attribute float aTop; varying float vT; void main(){ vT = aTop; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform vec3 uLowC, uHiC, uSnowC; varying float vT;
        void main(){ vec3 c = mix(uLowC, uHiC, clamp(vT, 0.0, 1.0)); c = mix(c, uSnowC, clamp(vT - 1.0, 0.0, 1.0)); gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        }`,
    }));
    mountains.renderOrder = -9;
    mountains.frustumCulled = false;
    scene.add(mountains);
  }

  // ---------- 大地 ----------
  const rings = small ? 110 : 150, segs = small ? 160 : 220;
  const pos = [0, 0, 0], idx = [];
  for (let r = 1; r <= rings; r++) {
    const rad = 0.6 * Math.pow(4000 / 0.6, r / rings);
    for (let s = 0; s < segs; s++) { const a = (s / segs) * Math.PI * 2; pos.push(Math.cos(a) * rad, 0, Math.sin(a) * rad); }
  }
  for (let s = 0; s < segs; s++) idx.push(0, 1 + ((s + 1) % segs), 1 + s);
  for (let r = 1; r < rings; r++) {
    const a0 = 1 + (r - 1) * segs, a1 = 1 + r * segs;
    for (let s = 0; s < segs; s++) { const s1 = (s + 1) % segs; idx.push(a0 + s, a0 + s1, a1 + s, a0 + s1, a1 + s1, a1 + s); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  geo.setIndex(idx);
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
  const GU = {
    uCenter: { value: new THREE.Vector2() }, uDeep: { value: new THREE.Color() }, uLush: { value: new THREE.Color() }, uLime: { value: new THREE.Color() },
    uNearMul: { value: 0.62 }, uFlowers: { value: 1 }, uGY: { value: 0 }, uIce: { value: 0 }, uWinter: { value: 0 },
    uBiome: { value: new THREE.Vector4(0.5, 0.3, 0.2, 0.3) }, uSunK: { value: 1 }, uLakes: { value: 0.3 }, uWater: { value: new THREE.Color() }, uWaterDeep: { value: new THREE.Color() },
  };
  const mat = bendify(new THREE.MeshLambertMaterial({ color: 0xffffff }));
  {
    const prev = mat.onBeforeCompile;
    mat.onBeforeCompile = (sh, r) => {
      prev(sh, r);
      Object.assign(sh.uniforms, GU, groundUniforms);
      sh.vertexShader = `uniform vec2 uCenter; uniform float uScroll, uDrift, uGY; varying vec3 vGW; varying float vRD;\n${VISTA_GLSL}\n` + sh.vertexShader
        .replace('#include <beginnormal_vertex>', `
          vec2 rp = position.xz + uCenter;                 // 公路坐标
          vec2 wp = vec2(rp.x, -rp.y - uScroll);           // 世界坐标（钉在地上）
          float gh = vistaH(wp) * uDrift;
          float ge = 0.8;
          vec3 objectNormal = normalize(vec3(gh - vistaH(wp + vec2(ge, 0.0)) * uDrift, ge, gh - vistaH(wp + vec2(0.0, -ge)) * uDrift));`)
        .replace('#include <begin_vertex>', `vec3 transformed = vec3(rp.x, gh - 0.05 + uGY, rp.y); vGW = vec3(wp.x, gh, wp.y); vRD = length(position.xz);`);
      sh.fragmentShader = `varying vec3 vGW; varying float vRD; uniform vec3 uDeep, uLush, uLime, uWater, uWaterDeep; uniform float uNearMul, uFlowers, uIce, uWinter, uSunK; uniform vec4 uBiome;\n${VISTA_GLSL}
        vec3 landColor(vec2 p) {
          float big = vFbm4(p * 0.018);
          float mid = vFbm4(p * 0.07 + 13.0);
          float fine = vNoise(p * 0.45);
          vec3 c = mix(uDeep, uLush, smoothstep(0.28, 0.62, big));
          c = mix(c, uLime, smoothstep(0.5, 0.78, mid) * 0.75);
          return c * (0.88 + 0.24 * fine);
        }\n` + sh.fragmentShader
        .replace('#include <color_fragment>', `#include <color_fragment>
          vec3 mc = landColor(vGW.xz);
          // 近处是草根的颜色（暗一些），远处慢慢变成草尖的颜色，和真草接上
          float farK = smoothstep(14.0, 32.0, vRD);
          // 远处一簇簇草的明暗（顺着路的方向拉长）；冬天是被风吹出来的雪纹
          float tuft = vNoise(vGW.xz * vec2(1.6, 0.5)) * 0.6 + vNoise(vGW.xz * vec2(5.0, 1.4)) * 0.4;
          vec3 far = mc * (0.78 + 0.42 * tuft * (1.0 - 0.6 * uWinter));
          float fl = step(0.93, vNoise(vGW.xz * 2.3)) * smoothstep(0.55, 0.7, vFbm4(vGW.xz * 0.05 + 4.0)) * uFlowers;
          far = mix(far, vec3(0.95, 0.96, 0.9), fl * 0.6 * (1.0 - smoothstep(150.0, 400.0, vRD)));
          diffuseColor.rgb = mix(mc * uNearMul, far, farK);
          // ---- 地貌不只是草：离路远一点按地块分成田、干草地、石头地、湖 ----
          vec2 p = vGW.xz;
          float away = smoothstep(16.0, 38.0, abs(p.x));
          vec2 wq = p + vec2(vNoise(p * 0.01) * 34.0, vNoise(p * 0.01 + 7.0) * 34.0);
          vec2 cs = vec2(64.0, 104.0);
          vec2 cid = floor(wq / cs), cf = fract(wq / cs);
          float r1 = vHash(cid), r2 = vHash(cid + 3.1);
          float inner = smoothstep(0.0, 0.035, cf.x) * smoothstep(0.0, 0.035, 1.0 - cf.x) * smoothstep(0.0, 0.022, cf.y) * smoothstep(0.0, 0.022, 1.0 - cf.y);
          float isField = step(1.0 - uBiome.x, r1) * away;
          float rowsC = (r2 > 0.5 ? cf.x * cs.x : cf.y * cs.y) / 1.7;
          float rows = 0.5 + 0.5 * sin(rowsC * 6.2832);
          float fine2 = vNoise(p * 0.9);
          vec3 plough = mix(vec3(0.17, 0.10, 0.05), vec3(0.30, 0.19, 0.10), rows) * (0.85 + 0.3 * fine2);
          vec3 crop = mix(uDeep * 0.75, uLime * 1.05, rows * 0.55 + 0.25);
          vec3 hay = mix(vec3(0.60, 0.47, 0.20), vec3(0.80, 0.68, 0.33), rows * 0.7 + fine2 * 0.3);
          vec3 fcol = r2 < 0.33 ? plough : r2 < 0.7 ? crop : hay;
          // 冬天：田被雪盖住，只露出一行行茬子
          fcol = mix(fcol, mix(uLush, mix(vec3(0.42, 0.36, 0.30), uLush, 0.55), rows * step(0.33, r2) + 0.25 * rows), uWinter);
          // 田埂：田和田之间一道窄的草边（离得近时看得出一块块的）
          diffuseColor.rgb = mix(diffuseColor.rgb, fcol, isField * inner);
          // 干草地：成片的黄褐色
          float dry = smoothstep(0.52, 0.66, vFbm4(p * 0.007 + 9.0)) * uBiome.w * away;
          vec3 dryC = mix(vec3(0.50, 0.40, 0.20), vec3(0.72, 0.60, 0.34), tuft);
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(dryC, uLush * 0.92, uWinter * 0.75), dry * 0.85);
          // 石头地：灰色的碎石和露出来的岩块
          float rock = smoothstep(0.6, 0.7, vFbm4(p * 0.018 + 31.0)) * uBiome.z * smoothstep(10.0, 24.0, abs(p.x));
          vec3 rockC = vec3(0.36, 0.35, 0.37) * (0.65 + 0.6 * vNoise(p * 0.35)) * (0.85 + 0.3 * vNoise(p * 3.0));
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(rockC, mix(rockC, uLush, 0.6), uWinter), rock * 0.9);
          // 湖：映着天色；冬天是冰面
          float lk = lakeMask(p);
          float shore = lk * (1.0 - smoothstep(0.6, 1.0, lk));
          vec3 water = mix(uWaterDeep, uWater, 0.55 + 0.45 * vNoise(p * vec2(0.02, 0.2)));
          water = mix(water, vec3(0.70, 0.80, 0.92) * (0.9 + 0.15 * vNoise(p * vec2(0.03, 0.006))), uWinter);
          diffuseColor.rgb = mix(diffuseColor.rgb, water * 0.35, lk);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.55, 0.50, 0.40), shore * 0.5 * (1.0 - uWinter));
          float vWaterGlow = lk;
          // 冰桥区：河面是冰
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.78, 0.92) * (0.9 + 0.2 * vNoise(vGW.xz * vec2(0.08, 0.02))), uIce * (1.0 - smoothstep(60.0, 140.0, abs(vGW.x))));`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          // 冬天：风在雪面上吹出一道道垂直于风向的雪纹（只改法线，光影里看得出起伏）
          if (uWinter > 0.5) {
            vec2 q = vGW.xz;
            float ph = dot(q, vec2(0.78, 0.62)) * 1.3 + vNoise(q * 0.15) * 4.0;
            float rip = cos(ph) * (0.5 + 0.5 * vNoise(q * 0.08 + 3.0));
            vec2 g = vec2(0.78, 0.62) * rip * 0.22 + (vec2(vNoise(q * 0.9), vNoise(q * 0.9 + 9.0)) - 0.5) * 0.12;
            vec3 wn = normalize(vec3(-g.x, 1.0, -g.y));
            normal = normalize(normal + (viewMatrix * vec4(wn - vec3(0.0, 1.0, 0.0), 0.0)).xyz * (1.0 - smoothstep(60.0, 200.0, vRD)));
          }`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          // 冬天：近处雪面上的冰晶，镜头一动就一闪一闪
          if (uWinter > 0.5) {
            vec2 cell = floor(vGW.xz * 9.0);
            vec3 vd = normalize(vViewPosition);
            float tw = vHash(cell + floor(vd.xz * 30.0));
            float sp = step(0.994, vHash(cell * 1.37)) * step(0.5, tw) * (1.0 - smoothstep(6.0, 30.0, vRD));
            totalEmissiveRadiance += vec3(1.0, 0.98, 0.92) * sp * 4.0 * uSunK;
          }
          // 水面把天反射回来（不受太阳方向影响）
          totalEmissiveRadiance += mix(uWater, vec3(0.75, 0.84, 0.95), uWinter * 0.6) * vWaterGlow * 0.55;`);
    };
    mat.customProgramCacheKey = () => 'vistaGround';
  }
  const ground = new THREE.Mesh(geo, mat);
  ground.receiveShadow = true;
  ground.frustumCulled = false;
  scene.add(ground);

  // ---------- 配色：白天照复刻页面，夜里是月光；季节、战区、天气在上面改 ----------
  const P = {
    day: { zenith: [0.012, 0.045, 0.52], mid: [0.03, 0.12, 0.78], low: [0.16, 0.36, 0.90], haze: [0.72, 0.80, 0.94], cloud: [0.86, 0.9, 1.0],
      sun: '#fff3e2', sunI: 3.6, hemiSky: '#8292ff', hemiI: 1.6, fog: '#b9c9f2', fogD: 0.00034 },
    night: { zenith: [0.002, 0.004, 0.03], mid: [0.006, 0.014, 0.07], low: [0.02, 0.04, 0.14], haze: [0.06, 0.08, 0.18], cloud: [0.12, 0.14, 0.22],
      sun: '#9fb2ff', sunI: 0.75, hemiSky: '#3a4c9a', hemiI: 0.55, fog: '#141c3a', fogD: 0.0007 },
  };
  // 战区给天地加一点自己的气质（只动空气和地平线，不改整体）
  const ZONE_AIR = [
    { haze: [0.78, 0.82, 0.92], fogMul: 1.2 },   // 冰封死城：城里空气偏灰白
    { haze: [0.76, 0.86, 0.98], fogMul: 1.0 },   // 冰桥：清透
    { haze: [0.80, 0.82, 0.86], fogMul: 0.9 },   // 荒原：带点尘
    { haze: [0.92, 0.66, 0.74], fogMul: 3.2 },   // 血雾区：地平线泛粉，雾厚
    { haze: [0.72, 0.82, 0.98], fogMul: 0.8 },   // 方舟前线：最透
  ];
  // 各路段的地貌比例：田、湖、石头、干草
  const ZONE_BIOME = [
    [0.55, 0.25, 0.15, 0.2],   // 冰封死城外围：城郊的田和水塘
    [0.25, 0.7, 0.45, 0.1],    // 冰桥：河谷，湖多、石头多
    [0.3, 0.1, 0.6, 0.75],     // 荒原：干草和碎石
    [0.45, 0.2, 0.3, 0.45],    // 血雾区：荒掉的田
    [0.75, 0.4, 0.1, 0.15],    // 方舟前线：成片的农田
  ];
  const WEATHER_AIR = {
    blizzard_spike: { fogMul: 9, gray: 0.6, haze: [0.86, 0.88, 0.94] },
    thunder_rain: { fogMul: 5, gray: 0.55, haze: [0.6, 0.64, 0.72] },
    dust_wind: { fogMul: 7, gray: 0.3, haze: [0.86, 0.74, 0.56] },
    thaw_flood: { fogMul: 2.5, gray: 0.25, haze: [0.76, 0.82, 0.88] },
    scorch_sun: { fogMul: 1.6, gray: 0, haze: [0.94, 0.86, 0.72] },
  };
  const A = new THREE.Color(), B = new THREE.Color(), out = {
    sun: new THREE.Color(), sunI: 1, hemiSky: new THREE.Color(), hemiGround: new THREE.Color(), hemiI: 1, fog: new THREE.Color(), fogD: 0.0004,
    skyHorizon: new THREE.Color(), skyTop: new THREE.Color(),
  };
  const lerpArr = (a, b, k, c) => c.setRGB(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k);
  const grayish = (c, g) => { const l = c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722; c.r += (l - c.r) * g; c.g += (l - c.g) * g; c.b += (l - c.b) * g; return c; };

  let seasonKey = '';
  return {
    sky, ground, mountains,
    /** ctx: { camera, carS, carX, time, dayAmt, season, zone, weather, groundY, bridge, heading, sunDir } —— 返回这一帧该用的灯光和空气 */
    update(ctx) {
      const n = 1 - ctx.dayAmt;
      const za = ZONE_AIR[ctx.zone] || ZONE_AIR[0];
      const wa0 = WEATHER_AIR[ctx.weather] || { fogMul: 1, gray: 0, haze: null };
      // 下雪的时候天是阴的、空气是灰白的（不会蓝天下飘大雪）
      const sn = ctx.snowy || 0;
      const wa = { fogMul: wa0.fogMul * (1 + sn * 4), gray: Math.max(wa0.gray, sn * 0.5), haze: wa0.haze || (sn > 0 ? [0.84, 0.87, 0.93] : null) };
      if (ctx.season !== seasonKey) {
        seasonKey = ctx.season;
        const L = LAND[seasonKey] || LAND.winter;
        GU.uDeep.value.setRGB(...L[0]); GU.uLush.value.setRGB(...L[1]); GU.uLime.value.setRGB(...L[2]);
        const w = seasonKey === 'winter' ? 1 : 0;
        GU.uWinter.value = w; GU.uNearMul.value = w ? 0.9 : 0.62; GU.uFlowers.value = w ? 0 : seasonKey === 'autumn' ? 0.3 : 1;
        MU.uSnowC.value.set('#eef2fb');
      }
      // 天空
      const D = P.day, N = P.night;
      lerpArr(D.zenith, N.zenith, n, SU.uZenith.value);
      lerpArr(D.mid, N.mid, n, SU.uMid.value);
      lerpArr(D.low, N.low, n, SU.uLow.value);
      A.setRGB(...za.haze); if (wa.haze) A.lerp(B.setRGB(...wa.haze), 0.7);
      SU.uHaze.value.copy(A).lerp(B.setRGB(...N.haze), n);
      lerpArr(D.cloud, N.cloud, n, SU.uCloud.value);
      if (wa.gray) for (const c of [SU.uZenith.value, SU.uMid.value, SU.uLow.value]) { grayish(c, wa.gray); c.lerp(SU.uHaze.value, wa.gray * 0.5); }
      SU.uNight.value = n; SU.uOvercast.value = wa.gray;
      SU.uTime.value = ctx.time; SU.uHeading.value = ctx.heading * 0.3;
      if (ctx.sunDir) SU.uSun.value.copy(ctx.sunDir);
      sky.position.copy(ctx.camera.position);
      // 远山：融进地平线的雾色
      MU.uLowC.value.set('#5a78c8').lerp(SU.uHaze.value, 0.35 + wa.gray * 0.5).multiplyScalar(1 - 0.85 * n);
      MU.uHiC.value.set('#c9d6f2').lerp(SU.uHaze.value, 0.3 + wa.gray * 0.5).multiplyScalar(1 - 0.85 * n);
      MU.uSnowC.value.set('#eef2fb').lerp(SU.uHaze.value, wa.gray * 0.5).multiplyScalar(1 - 0.8 * n);
      mountains.position.set(ctx.camera.position.x, ctx.groundY < -1 ? -10 : 0, ctx.camera.position.z);
      mountains.rotation.y = -ctx.heading * 0.5;
      // 大地跟着车走（对齐 2 米格子，免得地面闪）
      const fz = ((ctx.carS % 2) + 2) % 2;
      GU.uCenter.value.set(Math.round(ctx.camera.position.x / 2) * 2, Math.round(ctx.camera.position.z / 2) * 2 - fz);
      GU.uGY.value = ctx.groundY < -1 ? ctx.groundY : 0;
      GU.uIce.value = ctx.bridge ? 1 : 0;
      GU.uSunK.value = Math.max(0, ctx.dayAmt - 0.3) / 0.7 * (1 - wa.gray);
      const zb = ZONE_BIOME[ctx.zone] || ZONE_BIOME[0];
      GU.uBiome.value.lerp(tmpV4.set(...zb), 0.02);
      GU.uLakes.value += (zb[1] - GU.uLakes.value) * 0.02;
      GU.uWater.value.copy(SU.uLow.value).lerp(SU.uHaze.value, 0.35);
      GU.uWaterDeep.value.copy(SU.uMid.value).multiplyScalar(0.6);
      // 灯光和空气
      out.sun.set(D.sun).lerp(B.set(N.sun), n);
      if (ctx.season === 'winter') out.sun.lerp(B.set('#ffd9ae'), 0.35 * (1 - n));
      if (ctx.season === 'autumn') out.sun.lerp(B.set('#ffdcae'), 0.25 * (1 - n));
      out.sunI = (D.sunI + (N.sunI - D.sunI) * n) * (1 - wa.gray * 0.55);
      out.hemiSky.set(D.hemiSky).lerp(B.set(N.hemiSky), n);
      const L = LAND[seasonKey] || LAND.winter;
      out.hemiGround.setRGB(L[1][0] * 0.7, L[1][1] * 0.7, L[1][2] * 0.7).multiplyScalar(1 - 0.8 * n);
      out.hemiI = (D.hemiI + (N.hemiI - D.hemiI) * n) * (1 + wa.gray * 0.2);
      out.fog.copy(SU.uHaze.value);
      out.fogD = (D.fogD + (N.fogD - D.fogD) * n) * za.fogMul * wa.fogMul;
      out.skyHorizon.copy(SU.uHaze.value); out.skyTop.copy(SU.uMid.value);
      return out;
    },
    setVisible(on) { sky.visible = ground.visible = mountains.visible = on; },
  };
}
