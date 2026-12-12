// 真草：几十万根五段的细叶，按世界坐标钉在地上、绕着镜头循环铺开（走到哪铺到哪），
// 根部暗、叶尖亮黄，背光的叶子透一点光；风一阵阵压过去形成草浪；骑手经过时往两边倒。
// 另有一层成簇的小白花（雏菊），永远朝着镜头。
import * as THREE from '/vendor/three/three.module.min.js';
import { GLSL_NOISE, WALL_X } from './world.js';

function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export function createGrass(scene, { count = 300000, radius = 28, flowers = 18000 } = {}) {
  const U = {
    uTime: { value: 0 }, uCam: { value: new THREE.Vector2() }, uR: { value: radius },
    uRider: { value: new THREE.Vector3() }, uWindDir: { value: new THREE.Vector2(0.8, -0.6).normalize() },
  };
  const COMMON = `
    attribute vec4 aSeed;   // 循环格里的位置 (0~1)，随机数
    uniform float uTime, uR; uniform vec2 uCam; uniform vec3 uRider; uniform vec2 uWindDir;
    ${GLSL_NOISE}
    vec2 wrapPos() {
      // 在以镜头为中心、边长 2R 的方格里循环：镜头走开，远处那条边的草就挪到前面来
      vec2 o = aSeed.xy * 2.0 * uR;
      return uCam + mod(o - uCam + uR, 2.0 * uR) - uR;
    }
  `;

  // ---------- 草叶 ----------
  const SEG = 5;
  const bp = [];
  for (let s = 0; s < SEG; s++) { const t = s / SEG; bp.push(-0.5, t, 0, 0.5, t, 0); }
  bp.push(0, 1, 0);
  const bi = [];
  for (let s = 0; s < SEG - 1; s++) { const a = s * 2; bi.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  bi.push((SEG - 1) * 2, (SEG - 1) * 2 + 1, SEG * 2);
  const blade = new THREE.InstancedBufferGeometry();
  blade.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3));
  blade.setAttribute('normal', new THREE.Float32BufferAttribute(bp.map((_, i) => (i % 3 === 2 ? 1 : 0)), 3));
  blade.setIndex(bi);
  const r = rng(11);
  const seeds = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) { seeds[i * 4] = r(); seeds[i * 4 + 1] = r(); seeds[i * 4 + 2] = r(); seeds[i * 4 + 3] = r(); }
  blade.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 4));
  // 每根草另一组随机数（高度、宽度、朝向）
  const s2 = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) { s2[i * 4] = r(); s2[i * 4 + 1] = r(); s2[i * 4 + 2] = r(); s2[i * 4 + 3] = r(); }
  blade.setAttribute('aRand', new THREE.InstancedBufferAttribute(s2, 4));
  blade.instanceCount = count;
  blade.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);

  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = COMMON + `attribute vec4 aRand; varying float vT; varying vec3 vCol; varying float vBack;\n` + sh.vertexShader
      .replace('#include <beginnormal_vertex>', `
        vec2 wp = wrapPos();
        float dCam = length(wp - uCam);
        float fade = 1.0 - smoothstep(uR * 0.72, uR * 0.98, dCam);
        float wallCut = 1.0 - smoothstep(${(WALL_X - 4.5).toFixed(1)}, ${(WALL_X - 3.0).toFixed(1)}, wp.x);
        float patchH = vnoise(wp * 0.05 + 3.0);
        float hgt = (0.12 + 0.2 * aRand.x) * (0.75 + 0.6 * patchH) * fade * wallCut;
        float ang = aRand.y * 6.2831;
        float wdt = 0.018 + 0.022 * aRand.z;
        float t = position.y;
        // 风：一阵阵草浪从一个方向压过去
        float ph = dot(wp, uWindDir);
        float gust = 0.5 + 0.5 * sin(ph * 0.21 - uTime * 2.6 + vnoise(wp * 0.03 + uTime * 0.08) * 6.0);
        float flutter = sin(uTime * 7.0 + aRand.w * 40.0 + ph * 1.3) * 0.08;
        float bend = 0.25 + 0.75 * gust * 0.8 + flutter + 0.2 * aRand.w;
        vec2 bdir = uWindDir;
        // 骑手经过：往两边倒
        vec2 toP = wp - uRider.xz;
        float dp = length(toP);
        float push = 1.0 - smoothstep(0.4, 1.8, dp);
        bdir = normalize(mix(bdir, toP / max(dp, 1e-3), push) + 1e-4);
        bend = mix(bend, 1.4, push);
        vec2 side = vec2(cos(ang), sin(ang));
        float lean = bend * t * t;
        float wv = position.x * wdt * (1.0 - 0.8 * t);
        vec3 gp = vec3(side.x * wv, t * hgt * (1.0 - 0.25 * lean * lean), side.y * wv);
        gp.xz += bdir * lean * hgt * 0.8;
        float ground = heightAt(wp);
        vec3 grassPos = vec3(wp.x, ground, wp.y) + gp;
        vec3 fn = normalize(vec3(-side.y, 0.0, side.x));
        vec3 objectNormal = normalize(mix(fn, vec3(0.0, 1.0, 0.0), 0.55) + vec3(bdir.x, 0.0, bdir.y) * 0.25 * t);
        vT = t;
        vCol = meadowColorFast(wp) * (0.8 + 0.4 * aRand.z);
      `)
      .replace('#include <begin_vertex>', 'vec3 transformed = grassPos;');
    sh.fragmentShader = `varying float vT; varying vec3 vCol;\n` + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 base = vCol * 0.55;
        vec3 tip = vCol * 1.18 + vec3(0.06, 0.05, -0.01);
        diffuseColor.rgb *= mix(base, tip, smoothstep(0.0, 1.0, vT));`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        // 叶尖被太阳照透的那一点黄绿
        totalEmissiveRadiance += vCol * vec3(0.9, 0.85, 0.3) * 0.16 * vT * vT;`);
  };
  mat.customProgramCacheKey = () => 'replicaBlades';
  const grass = new THREE.Mesh(blade, mat);
  grass.frustumCulled = false;
  grass.receiveShadow = true;
  scene.add(grass);

  // ---------- 小白花 ----------
  const fg = new THREE.InstancedBufferGeometry();
  const pl = new THREE.PlaneGeometry(1, 1);
  fg.setAttribute('position', pl.getAttribute('position'));
  fg.setAttribute('normal', pl.getAttribute('normal'));
  fg.setAttribute('uv', pl.getAttribute('uv'));
  fg.setIndex(pl.getIndex());
  const fs = new Float32Array(flowers * 4), fr = new Float32Array(flowers * 4);
  for (let i = 0; i < flowers; i++) { for (let k = 0; k < 4; k++) { fs[i * 4 + k] = r(); fr[i * 4 + k] = r(); } }
  fg.setAttribute('aSeed', new THREE.InstancedBufferAttribute(fs, 4));
  fg.setAttribute('aRand', new THREE.InstancedBufferAttribute(fr, 4));
  fg.instanceCount = flowers;
  fg.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
  const fmat = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide });
  fmat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = COMMON + `attribute vec4 aRand; varying vec2 vFUv;\n` + sh.vertexShader
      .replace('#include <beginnormal_vertex>', `
        vec2 wp = wrapPos();
        float dCam = length(wp - uCam);
        float fade = 1.0 - smoothstep(uR * 0.7, uR * 0.95, dCam);
        // 花成簇长：只在一些斑块里
        float cl = smoothstep(0.52, 0.72, fbm4(wp * 0.08 + 21.0));
        float keep = step(aRand.z, cl) * (1.0 - smoothstep(${(WALL_X - 5).toFixed(1)}, ${(WALL_X - 3.5).toFixed(1)}, wp.x));
        float sz = (0.03 + 0.025 * aRand.x) * fade * keep;
        float stem = (0.08 + 0.14 * aRand.y) * fade;
        vec2 toP = wp - uRider.xz; float dp = length(toP);
        float push = 1.0 - smoothstep(0.4, 1.8, dp);
        vec3 head = vec3(wp.x, heightAt(wp) + stem * (1.0 - 0.4 * push), wp.y);
        head.xz += uWindDir * 0.05 * sin(uTime * 3.0 + aRand.w * 20.0) + toP / max(dp, 1e-3) * push * 0.3;
        vec3 camR = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
        vec3 camU = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
        vec3 grassPos = head + (camR * position.x + camU * position.y) * sz;
        vec3 objectNormal = vec3(0.0, 1.0, 0.0);
        vFUv = uv;`)
      .replace('#include <begin_vertex>', 'vec3 transformed = grassPos;');
    sh.fragmentShader = `varying vec2 vFUv;\n` + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 q = vFUv - 0.5; float rr = length(q) * 2.0; float a = atan(q.y, q.x);
        if (rr > 0.62 + 0.38 * cos(a * 8.0) * 0.5 + 0.2) discard;
        diffuseColor.rgb = mix(vec3(1.0, 0.82, 0.2), vec3(1.0, 1.0, 0.96), smoothstep(0.18, 0.3, rr));`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * 0.12;');
  };
  fmat.customProgramCacheKey = () => 'replicaFlowers';
  const fl = new THREE.Mesh(fg, fmat);
  fl.frustumCulled = false;
  scene.add(fl);

  return {
    update(t, camPos, riderPos) {
      U.uTime.value = t;
      U.uCam.value.set(camPos.x, camPos.z);
      U.uRider.value.copy(riderPos);
    },
  };
}
