// 天空：浓群青的天顶 → 亮天蓝 → 贴着地平线一条发白的雾带；几丝被风拉长的卷云；左边地平线上远山和树线。
import * as THREE from '/vendor/three/three.module.min.js';
import { GLSL_NOISE, SUN_DIR, fbm } from './world.js';

export function createSky(scene) {
  const U = { uTime: { value: 0 }, uSun: { value: new THREE.Vector3(...SUN_DIR).normalize() } };
  const mat = new THREE.ShaderMaterial({
    uniforms: U, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 vDir; void main() { vDir = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`,
    fragmentShader: `
      uniform float uTime; uniform vec3 uSun; varying vec3 vDir;
      ${GLSL_NOISE}
      void main() {
        vec3 d = normalize(vDir);
        float h = d.y;
        vec3 zenith = vec3(0.012, 0.045, 0.52);
        vec3 mid = vec3(0.03, 0.12, 0.78);
        vec3 low = vec3(0.16, 0.36, 0.90);
        vec3 haze = vec3(0.72, 0.80, 0.94);
        vec3 c = mix(low, mid, smoothstep(0.02, 0.22, h));
        c = mix(c, zenith, smoothstep(0.22, 0.85, h));
        c = mix(haze, c, smoothstep(-0.01, 0.075, h));
        // 卷云：沿一个方向拉得很长的细丝，只在中低空
        vec2 q = d.xz / max(0.08, h + 0.12);
        float w = fbm6(vec2(q.x * 0.9 + q.y * 0.35, q.y * 4.2 - q.x * 0.6) + vec2(uTime * 0.004, 0.0));
        float streak = smoothstep(0.64, 0.86, w) * smoothstep(0.01, 0.06, h) * (1.0 - smoothstep(0.1, 0.22, h));
        c = mix(c, vec3(0.86, 0.9, 1.0), streak * 0.45);
        // 太阳那一侧天色稍亮
        float sd = max(dot(d, normalize(uSun)), 0.0);
        c += vec3(0.25, 0.22, 0.15) * pow(sd, 6.0) * 0.35;
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(9000, 48, 24), mat);
  sky.frustumCulled = false;
  sky.renderOrder = -10;
  scene.add(sky);

  // 远山：地平线上一圈，带雪顶、被大气冲淡成蓝色；只在左边和正前方有
  const segs = 360, R = 5200;
  const pos = [], col = [], idx = [];
  const cLow = new THREE.Color('#5a78c8'), cHi = new THREE.Color('#c9d6f2'), cSnow = new THREE.Color('#eef2fb');
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const x = Math.cos(a) * R, z = Math.sin(a) * R;
    // 只在左前方（-x 一侧）抬起山
    const mask = Math.max(0, -Math.cos(a) * 0.9 + 0.1) * Math.max(0, -Math.sin(a) * 0.5 + 0.6);
    const hgt = (fbm(a * 9.0, 1.3, 5) * 1.0 + fbm(a * 31.0, 7.7, 3) * 0.35) * 520 * mask + 10;
    pos.push(x, -30, z, x, hgt, z);
    const top = cHi.clone().lerp(cSnow, Math.min(1, Math.max(0, (hgt - 250) / 200)));
    col.push(cLow.r, cLow.g, cLow.b, top.r, top.g, top.b);
    if (i < segs) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  }
  const mg = new THREE.BufferGeometry();
  mg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  mg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  mg.setIndex(idx);
  const mm = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide });
  const mountains = new THREE.Mesh(mg, mm);
  mountains.renderOrder = -9;
  scene.add(mountains);

  return {
    update(t, camPos) { U.uTime.value = t; sky.position.copy(camPos); mountains.position.set(camPos.x, 0, camPos.z); },
  };
}
