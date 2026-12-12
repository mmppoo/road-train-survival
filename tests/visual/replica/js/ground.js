// 地面：一块跟着镜头走的放射状网格（近处密、远处疏，一直铺到几公里外），高度和颜色都在着色器里按世界坐标算，
// 所以镜头怎么动，地上的起伏和色块都钉在原地。远处的地面画出草的纹理，和近处真草接上。
import * as THREE from '/vendor/three/three.module.min.js';
import { GLSL_NOISE, WALL_X } from './world.js';

export function createGround(scene) {
  // 极坐标网格：半径从 0.5 米按指数一路铺到 4 公里
  const rings = 150, segs = 220;
  const pos = [], idx = [];
  pos.push(0, 0, 0);
  for (let r = 1; r <= rings; r++) {
    const rad = 0.6 * Math.pow(4000 / 0.6, r / rings);
    for (let s = 0; s < segs; s++) { const a = (s / segs) * Math.PI * 2; pos.push(Math.cos(a) * rad, 0, Math.sin(a) * rad); }
  }
  for (let s = 0; s < segs; s++) idx.push(0, 1 + ((s + 1) % segs), 1 + s);
  for (let r = 1; r < rings; r++) {
    const a0 = 1 + (r - 1) * segs, a1 = 1 + r * segs;
    for (let s = 0; s < segs; s++) {
      const s1 = (s + 1) % segs;
      idx.push(a0 + s, a0 + s1, a1 + s, a0 + s1, a1 + s1, a1 + s);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  geo.setIndex(idx);
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);

  const U = { uCenter: { value: new THREE.Vector2() } };
  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = `uniform vec2 uCenter; varying vec3 vGW;\n${GLSL_NOISE}\n` + sh.vertexShader
      .replace('#include <beginnormal_vertex>', `
        vec2 gp = position.xz + uCenter;
        float gh = heightAt(gp);
        float ge = 0.8;
        vec3 objectNormal = normalize(vec3(gh - heightAt(gp + vec2(ge, 0.0)), ge, gh - heightAt(gp + vec2(0.0, ge))));`)
      .replace('#include <begin_vertex>', `vec3 transformed = vec3(gp.x, gh - 0.02, gp.y); vGW = transformed;`);
    sh.fragmentShader = `varying vec3 vGW;\n${GLSL_NOISE}\n` + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 mc = meadowColor(vGW.xz);
        // 地面是草根的颜色（暗一些），远处慢慢变成草尖的颜色，和真草接上
        float dist = length(vGW.xz - uCenterF);
        float farK = smoothstep(14.0, 32.0, dist);
        // 远处画出一簇簇草的明暗（顺着行进方向拉长）
        float tuft = vnoise(vGW.xz * vec2(1.6, 0.5)) * 0.6 + vnoise(vGW.xz * vec2(5.0, 1.4)) * 0.4;
        vec3 far = mc * (0.78 + 0.42 * tuft);
        // 散落的白花点
        float fl = step(0.93, vnoise(vGW.xz * 2.3)) * smoothstep(0.55, 0.7, fbm4(vGW.xz * 0.05 + 4.0));
        far = mix(far, vec3(0.95, 0.96, 0.9), fl * 0.6 * (1.0 - smoothstep(150.0, 400.0, dist)));
        diffuseColor.rgb = mix(mc * 0.62, far, farK);
        // 城墙后面的坡是更深的绿
        diffuseColor.rgb *= mix(1.0, 0.8, smoothstep(${(WALL_X + 2).toFixed(1)}, ${(WALL_X + 30).toFixed(1)}, vGW.x));`)
      .replace('#include <common>', '#include <common>\nuniform vec2 uCenterF;');
    sh.uniforms.uCenterF = U.uCenter;
  };
  mat.customProgramCacheKey = () => 'replicaGround';
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  scene.add(mesh);
  return {
    mesh,
    update(camPos) {
      // 对齐到 2 米格子，免得网格跟着镜头滑动时地面闪
      U.uCenter.value.set(Math.round(camPos.x / 2) * 2, Math.round(camPos.z / 2) * 2);
    },
  };
}
