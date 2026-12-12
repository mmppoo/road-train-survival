// 公路两边的草地：几万根草叶，跟着车循环铺开、跟着弯道弯、被风吹成一片片的浪，车经过时往两边倒。
// 四季各一套：春天嫩绿带白花；夏天金绿长草带红罂粟；秋天琥珀色；冬天雪原上冒出结霜的芒草和枯草，阳光下闪着冰晶。
// 两层：远一点是成丛的长草；车身周围几十米是从复刻页面搬来的细草——几十万根五段细叶钉在地上，
// 一阵阵草浪压过去时叶子倒伏、露出亮的一面，车开过往两边倒；近处的细节配上拖影，才有贴地飞过去的感觉。

// 每一季的草：根部色、叶尖色、斑块色、点缀（花 / 冰晶）、草高
export const MEADOW_LOOK = {
  spring: { a: '#3a8419', b: '#80cc34', c: '#c6de4e', tipLift: '#0a1400', h: 1.0, accent: 0, accentA: '#ffffff', accentB: '#ffd659', accentN: 1.0, ground: '#4f8a2a' },
  summer: { a: '#5b8a1c', b: '#b6c63c', c: '#e2d35a', tipLift: '#140c00', h: 1.35, accent: 1, accentA: '#e8341c', accentB: '#ffcf3a', accentN: 0.8, ground: '#8a9a3a' },
  autumn: { a: '#8a5a1c', b: '#d29a3a', c: '#e8c25a', tipLift: '#140800', h: 1.15, accent: 2, accentA: '#e2581c', accentB: '#f2c33a', accentN: 0.55, ground: '#a07a3a' },
  // 冬天：草根埋在雪里（蓝紫），叶尖结霜（白），夹着几丛没被雪盖住的枯黄芒草；点缀是冰晶反光
  winter: { a: '#7d8cc8', b: '#dfe6fb', c: '#d9c08a', tipLift: '#0a0a14', h: 0.72, accent: 3, accentA: '#ffffff', accentB: '#bfe0ff', accentN: 1.0, ground: '#eef3fb' },
};

export function createMeadow(THREE, { scene, bendify, groundGLSL, groundUniforms, ROAD_HALF, small }) {
  const R = 46;                    // 草地半宽（米）
  const LEN = 150;                 // 沿路长度：车前 120 米、车后 30 米
  const AHEAD = 60;                // 草地中心在车前多远
  const COUNT = small ? 32000 : 80000;
  const ACC = small ? 6000 : 12000;

  const U = {
    uTime: { value: 0 }, uCarS: { value: 0 }, uFieldC: { value: 0 }, uWMod: { value: 0 },
    uCarX: { value: 0 }, uWind: { value: 0.6 }, uWindDir: { value: new THREE.Vector2(0.55, 0.83).normalize() },
    uLen: { value: LEN }, uR: { value: R }, uAhead: { value: AHEAD }, uRoadHalf: { value: ROAD_HALF }, uH: { value: 1 }, uShow: { value: 1 },
    uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() }, uC: { value: new THREE.Color() }, uTipLift: { value: new THREE.Color() },
    uAccent: { value: 0 }, uAccA: { value: new THREE.Color() }, uAccB: { value: new THREE.Color() }, uAccN: { value: 1 },
    uDay: { value: 1 },
  };

  const FIELD_GLSL = `
attribute vec2 aOffset;
attribute vec4 aRand;
uniform float uTime, uCarS, uFieldC, uWMod, uCarX, uWind, uLen, uR, uAhead, uRoadHalf, uH, uShow;
uniform vec2 uWindDir;
uniform vec3 uA, uB, uC;
float mHash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
float mNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mHash(i), mHash(i + vec2(1, 0)), f.x), mix(mHash(i + vec2(0, 1)), mHash(i + vec2(1, 1)), f.x), f.y); }
float mHashR(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float mNoiseR(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mHashR(i), mHashR(i + vec2(1, 0)), f.x), mix(mHashR(i + vec2(0, 1)), mHashR(i + vec2(1, 1)), f.x), f.y); }
float mFbm(vec2 p) { return mNoise(p) * 0.55 + mNoise(p * 2.07 + 3.1) * 0.3 + mNoise(p * 4.3 + 7.7) * 0.15; }
// 斑块颜色：大片、中片两层噪声叠出来，草和花共用
vec3 meadowCol(vec2 f) {
  float big = mFbm(f * 0.021);
  float mid = mFbm(f * 0.09 + 5.0);
  vec3 c = mix(uA, uB, smoothstep(0.32, 0.68, big * 0.65 + mid * 0.35));
  return mix(c, uC, smoothstep(0.58, 0.84, mid) * 0.55);
}
// 这根草在路上的位置：沿路方向按 uLen 循环，横向固定
void fieldPlace(out float x, out float z, out vec2 fld) {
  float rel = mod(aOffset.y - uFieldC + 0.5 * uLen, uLen) - 0.5 * uLen;
  z = -(uAhead + rel);                       // 车前为负
  x = aOffset.x;
  fld = vec2(aOffset.x, aOffset.y);          // 斑块、随机都用这个（世界里固定不动）
}
`;

  // ---------- 草叶 ----------
  function bladeGeo() {
    const segs = 4, pos = [], idx = [];
    for (let s = 0; s < segs; s++) { const t = s / segs; pos.push(-0.5, t, 0, 0.5, t, 0); }
    pos.push(0, 1, 0);
    for (let s = 0; s < segs - 1; s++) { const a = s * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const a = (segs - 1) * 2; idx.push(a, a + 1, a + 2);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    g.setIndex(idx);
    return g;
  }
  function fieldGeo(base, count, seed) {
    const g = new THREE.InstancedBufferGeometry();
    g.index = base.index;
    for (const k of Object.keys(base.attributes)) g.setAttribute(k, base.getAttribute(k));
    let s = seed >>> 0;
    const r = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const off = new Float32Array(count * 2), rnd = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      // 横向：一成长在路面上（路肩被草吞掉、裂缝里冒出一丛丛草），其余铺满两边
      const side = r() < 0.5 ? -1 : 1;
      const onRoad = r() < 0.12;   // 一成多长在被草吞掉的路边上
      const d = onRoad ? 2.75 + r() * (ROAD_HALF - 2.75) : ROAD_HALF + Math.pow(r(), 0.8) * (R - ROAD_HALF);
      off[i * 2] = side * d; off[i * 2 + 1] = r() * LEN;
      rnd[i * 4] = r(); rnd[i * 4 + 1] = r(); rnd[i * 4 + 2] = r(); rnd[i * 4 + 3] = r();
    }
    g.setAttribute('aOffset', new THREE.InstancedBufferAttribute(off, 2));
    g.setAttribute('aRand', new THREE.InstancedBufferAttribute(rnd, 4));
    g.instanceCount = count;
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    return g;
  }

  const grassMat = bendify(new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide }));
  {
    const prev = grassMat.onBeforeCompile;
    grassMat.onBeforeCompile = (sh, r) => {
      prev(sh, r);
      Object.assign(sh.uniforms, U, groundUniforms);
      sh.vertexShader = groundGLSL + FIELD_GLSL + `
varying float vT; varying vec3 vGCol; varying float vGust;
` + sh.vertexShader
        .replace('#include <beginnormal_vertex>', `
float fx, fz; vec2 fld;
fieldPlace(fx, fz, fld);
float W = uCarS - fz;                                     // 沿路的世界坐标（风、地面都按它算）
float dRoad = abs(fx) - uRoadHalf;
// 路边的草最茂；路面上只有成丛的矮草（按噪声成簇，大部分路面还是空的）
float crack = smoothstep(0.62, 0.78, mNoise(fld * 0.35 + 11.0));
// 和路面着色里「被吞掉的边」用同一个噪声，草正好长在那片绿上
vec2 rp = vec2(fx, W);
float vn = mNoiseR(rp * vec2(0.9, 0.35)) * 0.9 + mNoiseR(rp * vec2(3.0, 1.4)) * 0.35;
float shoulder = smoothstep(2.8, 3.35, abs(fx) + (vn - 0.6) * 0.8);
float edge = dRoad > 0.0 ? smoothstep(0.0, 1.2, dRoad) * 0.3 + 0.7 : shoulder * (0.55 + 0.35 * crack);
float fade = 1.0 - smoothstep(uAhead + uLen * 0.5 - 28.0, uAhead + uLen * 0.5 - 2.0, -fz);   // 远处慢慢没入地面
fade *= smoothstep(-28.0, -18.0, fz) * 0.6 + 0.4;
float ground = gdH(fx, fz) - 0.05;
float patchN = mNoise(fld * 0.05);
float hgt = (0.26 + 0.55 * aRand.x) * (0.65 + 0.7 * patchN) * uH * edge * fade * uShow;
float ang = aRand.y * 6.28318;
float wdt = 0.045 + 0.05 * aRand.z;
float t = position.y;
float ph = dot(vec2(fx, uWMod - fz), uWindDir);
float gust = 0.5 + 0.5 * sin(ph * 0.21 - uTime * 2.6 + mNoise(vec2(fx, uWMod - fz) * 0.03 + uTime * 0.08) * 6.0);
float flutter = sin(uTime * 6.5 + aRand.w * 30.0 + ph * 0.7) * 0.07;
float bend = uWind * (0.12 + 0.6 * gust) + flutter + 0.18 * aRand.w;
vec2 bdir = uWindDir;
// 车开过：草往两边倒
vec2 toP = vec2(fx - uCarX, fz);
float dp = length(toP);
float push = 1.0 - smoothstep(0.8, 3.2, dp);
bdir = normalize(bdir * (1.0 - push) + toP / max(dp, 0.001) * push * 2.5 + vec2(1e-4));
bend = mix(bend, 1.35, push);
vec2 sideV = vec2(cos(ang), sin(ang));
float lean = bend * t * t;
float wv = position.x * wdt * (1.0 - 0.75 * t);
vec3 gp = vec3(sideV.x * wv, t * hgt * (1.0 - 0.28 * lean * lean), sideV.y * wv);
gp.xz += bdir * lean * hgt * 0.85;
vec3 grassPos = vec3(fx, ground, fz) + gp;
vec3 fnrm = normalize(vec3(-sideV.y, 0.0, sideV.x));
vec3 objectNormal = normalize(mix(fnrm, vec3(0.0, 1.0, 0.0), 0.7) + vec3(bdir.x, 0.0, bdir.y) * 0.2 * t);
vT = t; vGust = gust;
vGCol = meadowCol(fld) * (0.85 + 0.3 * aRand.z);
`)
        .replace('#include <begin_vertex>', 'vec3 transformed = grassPos;');
      sh.fragmentShader = `varying float vT; varying vec3 vGCol; varying float vGust; uniform vec3 uTipLift; uniform float uDay;
` + sh.fragmentShader
        .replace('#include <color_fragment>', `#include <color_fragment>
vec3 gBase = vGCol * 0.42;
vec3 gTip = vGCol * (1.02 + 0.32 * vGust) + uTipLift;   // 草浪压过去：倒伏的叶子露出亮面
diffuseColor.rgb *= mix(gBase, gTip, smoothstep(0.0, 1.0, vT));`)
        .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n#ifdef DOUBLE_SIDED\nnormal *= faceDirection;\n#endif')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vGCol * vec3(1.0, 0.95, 0.7) * 0.12 * vT * vT * uDay;');
    };
    grassMat.customProgramCacheKey = () => 'meadowBlades';
  }
  const grass = new THREE.Mesh(fieldGeo(bladeGeo(), COUNT, 7), grassMat);
  grass.frustumCulled = false; grass.receiveShadow = true;
  scene.add(grass);

  // ---------- 近处细草（从复刻搬来）：车身周围一块，按世界坐标钉在地上、跟着车循环 ----------
  const FINE_N = small ? 90000 : 220000;
  const FINE_LEN = 54, FINE_AHEAD = 17, FINE_R = 22;   // 从镜头身后十米铺到车前四十来米
  const UF = { ...U, uLen: { value: FINE_LEN }, uAhead: { value: FINE_AHEAD }, uR: { value: FINE_R }, uFieldC: { value: 0 } };
  function fineGeo(count, seed) {
    const segs = 5, pos = [], idx = [];
    for (let k = 0; k < segs; k++) { const t = k / segs; pos.push(-0.5, t, 0, 0.5, t, 0); }
    pos.push(0, 1, 0);
    for (let k = 0; k < segs - 1; k++) { const a = k * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    idx.push((segs - 1) * 2, (segs - 1) * 2 + 1, segs * 2);
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    g.setIndex(idx);
    let sd = seed >>> 0;
    const r = () => { sd = (sd + 0x6d2b79f5) | 0; let t = Math.imul(sd ^ (sd >>> 15), 1 | sd); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const off = new Float32Array(count * 2), rnd = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      const side = r() < 0.5 ? -1 : 1;
      off[i * 2] = side * (2.6 + r() * (FINE_R - 2.6)); off[i * 2 + 1] = r() * FINE_LEN;
      for (let k = 0; k < 4; k++) rnd[i * 4 + k] = r();
    }
    g.setAttribute('aOffset', new THREE.InstancedBufferAttribute(off, 2));
    g.setAttribute('aRand', new THREE.InstancedBufferAttribute(rnd, 4));
    g.instanceCount = count;
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    return g;
  }
  const fineMat = bendify(new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide }));
  {
    const prev = fineMat.onBeforeCompile;
    fineMat.onBeforeCompile = (sh, r) => {
      prev(sh, r);
      Object.assign(sh.uniforms, UF, groundUniforms);
      sh.vertexShader = groundGLSL + FIELD_GLSL + `
varying float vT; varying vec3 vGCol; varying float vGust;
` + sh.vertexShader
        .replace('#include <beginnormal_vertex>', `
float fx, fz; vec2 fld;
fieldPlace(fx, fz, fld);
vec2 rp = vec2(fx, uCarS - fz);
// 路面中间两条车道空着；路边被草吞掉的那一圈和外面全铺满
float vn = mNoiseR(rp * vec2(0.9, 0.35)) * 0.9 + mNoiseR(rp * vec2(3.0, 1.4)) * 0.35;
float shoulder = smoothstep(2.8, 3.35, abs(fx) + (vn - 0.6) * 0.8);
float dRoad = abs(fx) - uRoadHalf;
float edge = dRoad > 0.0 ? 1.0 : shoulder * (0.5 + 0.5 * smoothstep(0.55, 0.75, mNoise(fld * 0.35 + 11.0)));
// 草地两头、两边慢慢收掉，看不出这一块的边
float rel = -fz - uAhead;
float fade = (1.0 - smoothstep(uLen * 0.5 - 12.0, uLen * 0.5 - 1.0, rel)) * (1.0 - smoothstep(uR - 6.0, uR - 0.5, abs(fx)));   // 只在远的那头收掉（近的那头在镜头身后）
vec2 fw = vec2(fx, uWMod - fz);   // 世界里固定的坐标：颜色斑块、高矮跟着地走
float patchH = mNoise(fw * 0.05 + 3.0);
float hgt = (0.13 + 0.22 * aRand.x) * (0.72 + 0.6 * patchH) * mix(1.0, uH, 0.6) * fade * edge * uShow;
float ang = aRand.y * 6.2831;
float wdt = 0.02 + 0.024 * aRand.z;
float t = position.y;
// 风：一阵阵草浪从一个方向压过去（和长草同一组浪）
vec2 wq = vec2(fx, uWMod - fz);
float ph = dot(wq, uWindDir);
float gust = 0.5 + 0.5 * sin(ph * 0.21 - uTime * 2.6 + mNoise(wq * 0.03 + uTime * 0.08) * 6.0);
float flutter = sin(uTime * 7.0 + aRand.w * 40.0 + ph * 1.3) * 0.08;
float bend = (0.2 + 0.85 * gust * uWind) + flutter + 0.2 * aRand.w;
vec2 bdir = uWindDir;
// 车开过：往两边倒
vec2 toP = vec2(fx - uCarX, fz);
float dp = length(toP);
float push = 1.0 - smoothstep(0.5, 2.2, dp);
bdir = normalize(mix(bdir, toP / max(dp, 1e-3), push) + 1e-4);
bend = mix(bend, 1.4, push);
vec2 sideV = vec2(cos(ang), sin(ang));
float lean = bend * t * t;
float wv = position.x * wdt * (1.0 - 0.8 * t);
vec3 gp = vec3(sideV.x * wv, t * hgt * (1.0 - 0.25 * lean * lean), sideV.y * wv);
gp.xz += bdir * lean * hgt * 0.8;
vec3 grassPos = vec3(fx, gdH(fx, fz) - 0.05, fz) + gp;
vec3 fnrm = normalize(vec3(-sideV.y, 0.0, sideV.x));
vec3 objectNormal = normalize(mix(fnrm, vec3(0.0, 1.0, 0.0), 0.55) + vec3(bdir.x, 0.0, bdir.y) * 0.25 * t);
vT = t; vGust = gust;
vGCol = meadowCol(fw) * (0.8 + 0.4 * aRand.z);
`)
        .replace('#include <begin_vertex>', 'vec3 transformed = grassPos;');
      sh.fragmentShader = `varying float vT; varying vec3 vGCol; varying float vGust; uniform vec3 uTipLift; uniform float uDay;
` + sh.fragmentShader
        .replace('#include <color_fragment>', `#include <color_fragment>
vec3 gBase = vGCol * 0.55;
vec3 gTip = vGCol * (1.08 + 0.28 * vGust) + vec3(0.06, 0.05, -0.01) + uTipLift;
diffuseColor.rgb *= mix(gBase, gTip, smoothstep(0.0, 1.0, vT));`)
        .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n#ifdef DOUBLE_SIDED\nnormal *= faceDirection;\n#endif')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n// 叶尖被太阳照透的那一点黄绿\ntotalEmissiveRadiance += vGCol * vec3(0.9, 0.85, 0.3) * 0.16 * vT * vT * uDay;');
    };
    fineMat.customProgramCacheKey = () => 'meadowFine';
  }
  const fine = new THREE.Mesh(fineGeo(FINE_N, 13), fineMat);
  fine.frustumCulled = false; fine.receiveShadow = true;
  scene.add(fine);

  // ---------- 点缀：花（春夏秋）或冰晶（冬） ----------
  const accMat = bendify(new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide }));
  {
    const prev = accMat.onBeforeCompile;
    accMat.onBeforeCompile = (sh, r) => {
      prev(sh, r);
      Object.assign(sh.uniforms, U, groundUniforms);
      sh.vertexShader = groundGLSL + FIELD_GLSL + `
varying vec2 vFUv; varying float vKind; varying float vTw; uniform float uAccent, uAccN;
` + sh.vertexShader
        .replace('#include <beginnormal_vertex>', `
float fx, fz; vec2 fld;
fieldPlace(fx, fz, fld);
float fade = (1.0 - smoothstep(uAhead + uLen * 0.5 - 30.0, uAhead + uLen * 0.5 - 4.0, -fz)) * smoothstep(0.6, 2.0, abs(fx) - uRoadHalf) * uShow;
float patchN = smoothstep(0.35, 0.75, mFbm(fld * 0.04 + 31.0));
float keep = step(aRand.z, (0.1 + patchN * 0.9) * uAccN);
float ground = gdH(fx, fz) - 0.05;
float ice = step(2.5, uAccent);
float size = mix((0.05 + 0.04 * aRand.x), (0.035 + 0.03 * aRand.x), ice) * fade * keep;
float stem = mix((0.2 + 0.32 * aRand.y) * uH, 0.04 + 0.12 * aRand.y, ice) * fade;
float ph = dot(vec2(fx, uWMod - fz), uWindDir);
float sway = (uWind * (0.15 + 0.25 * sin(ph * 0.09 - uTime * 1.7)) + 0.05 * sin(uTime * 3.0 + aRand.w * 20.0)) * (1.0 - ice);
vec2 toP = vec2(fx - uCarX, fz); float dp = length(toP);
float push = 1.0 - smoothstep(0.8, 3.2, dp);
vec3 head = vec3(fx, ground + stem * (1.0 - 0.3 * push), fz);
head.xz += uWindDir * sway * stem + toP / max(dp, 0.001) * push * 0.4;
vec3 camR = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
vec3 camU = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
vec3 grassPos = head + (camR * position.x + camU * position.y) * size;
vec3 objectNormal = vec3(0.0, 1.0, 0.0);
vFUv = uv; vKind = aRand.w;
vTw = ice * pow(max(0.0, sin(uTime * (2.0 + aRand.x * 3.0) + aRand.y * 40.0 + fz * 0.4)), 12.0);   // 冰晶一闪一闪
`)
        .replace('#include <begin_vertex>', 'vec3 transformed = grassPos;');
      sh.fragmentShader = `varying vec2 vFUv; varying float vKind; varying float vTw; uniform float uAccent; uniform vec3 uAccA, uAccB; uniform float uDay;
` + sh.fragmentShader
        .replace('#include <color_fragment>', `#include <color_fragment>
vec2 q = vFUv - 0.5;
float r = length(q) * 2.0;
float a = atan(q.y, q.x);
if (uAccent > 2.5) {
  // 冰晶：十字星芒
  float star = max(1.0 - smoothstep(0.0, 0.12, abs(q.x)) , 1.0 - smoothstep(0.0, 0.12, abs(q.y))) * (1.0 - smoothstep(0.2, 1.0, r));
  star = max(star, 1.0 - smoothstep(0.0, 0.35, r));
  if (star < 0.15) discard;
  diffuseColor.rgb = mix(uAccB, uAccA, star);
} else {
  float petals = 0.62 + 0.38 * cos(a * (vKind > 0.8 ? 6.0 : 5.0));
  if (uAccent > 0.5 && uAccent < 1.5) petals = 0.78 + 0.22 * cos(a * 4.0);     // 罂粟：四瓣圆
  if (r > petals) discard;
  vec3 petal = vKind > 0.86 ? uAccB : uAccA;
  vec3 heart = uAccent > 0.5 && uAccent < 1.5 ? vec3(0.08, 0.05, 0.06) : vec3(1.0, 0.72, 0.12);
  diffuseColor.rgb = mix(heart, petal, smoothstep(0.22, 0.34, r));
}`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * (0.1 * uDay + vTw * 3.0 * uDay);');
    };
    accMat.customProgramCacheKey = () => 'meadowAccents';
  }
  const accents = new THREE.Mesh(fieldGeo(new THREE.PlaneGeometry(1, 1), ACC, 21), accMat);
  accents.frustumCulled = false;
  scene.add(accents);

  let seasonKey = '';
  const LEN_D = LEN;
  return {
    /** ctx: { time, carS, carX, season, weatherWind, show, dayAmt } */
    update(ctx) {
      const look = MEADOW_LOOK[ctx.season] || MEADOW_LOOK.winter;
      if (ctx.season !== seasonKey) {
        seasonKey = ctx.season;
        U.uA.value.set(look.a); U.uB.value.set(look.b); U.uC.value.set(look.c); U.uTipLift.value.set(look.tipLift);
        U.uAccent.value = look.accent; U.uAccA.value.set(look.accentA); U.uAccB.value.set(look.accentB); U.uAccN.value = look.accentN;
        U.uH.value = look.h;
      }
      U.uTime.value = ctx.time;
      U.uCarS.value = ctx.carS;
      // 草地中心在车前 AHEAD 米；沿路坐标按 LEN 取余（在 CPU 上算，避免着色器里大数精度不够）
      const W = ctx.carS + AHEAD;
      U.uFieldC.value = ((W % LEN_D) + LEN_D) % LEN_D;
      const WF = ctx.carS + FINE_AHEAD;
      UF.uFieldC.value = ((WF % FINE_LEN) + FINE_LEN) % FINE_LEN;
      // 注意：草的世界坐标 = W 附近，aOffset.y 是它对 LEN 的余数；z = -(AHEAD + rel)
      U.uWMod.value = ctx.carS % 4096;
      U.uCarX.value = ctx.carX;
      U.uWind.value = ctx.wind ?? 0.6;
      U.uShow.value = ctx.show ?? 1;
      U.uDay.value = ctx.dayAmt ?? 1;
      accents.visible = fine.visible = (ctx.show ?? 1) > 0.01;
      grass.visible = false;   // 旧的长草不再用，近处全是复刻搬来的细草
      if (ctx.windDir) U.uWindDir.value.copy(ctx.windDir);
    },
    look: (season) => MEADOW_LOOK[season] || MEADOW_LOOK.winter,
  };
}
