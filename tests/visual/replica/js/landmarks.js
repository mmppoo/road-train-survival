// 城墙和崖壁。
// 城墙：顺着坡脚一路通到白城，一块块颜色深浅不一的蓝紫石砖、灰缝、垛口；每隔一段有一座带挑檐、带垛口圈的圆塔，塔身开箭孔。
// 崖壁：几百米高、近乎垂直的靛蓝巨壁，竖向的岩柱和裂缝，亮面泛蓝。
import * as THREE from '/vendor/three/three.module.min.js';
import { mergeGeometries } from '/vendor/three/addons/utils/BufferGeometryUtils.js';
import { GLSL_NOISE, WALL_X, WALL_H, CLIFF_X, CASTLE_Z, heightAt, fbm, vnoise } from './world.js';

// 石砖着色：按世界坐标画砖缝，每块砖颜色不同，砖面有一点起伏
const STONE_FRAG = /* glsl */`
  vec3 stoneColor(vec3 wp, vec3 n, out float mortar) {
    vec2 uv = abs(n.x) > abs(n.z) ? vec2(wp.z, wp.y) : vec2(wp.x, wp.y);
    if (abs(n.y) > 0.8) uv = wp.xz;
    vec2 b = uv / vec2(0.95, 0.5);
    float row = floor(b.y);
    b.x += mod(row, 2.0) * 0.5 + hash2(vec2(row, 7.0)) * 0.3;
    // 每块石头长短不一
    float cell = floor(b.x * 0.5);
    b.x += (hash2(vec2(cell, row)) - 0.5) * 0.35;
    vec2 id = floor(b), f = fract(b);
    float e = min(min(f.x, 1.0 - f.x) * 0.95, min(f.y, 1.0 - f.y) * 0.5);
    mortar = 1.0 - smoothstep(0.035, 0.075, e);
    float hv = hash2(id + 3.1);
    vec3 c1 = vec3(0.38, 0.38, 0.64), c2 = vec3(0.70, 0.70, 0.92), c3 = vec3(0.52, 0.48, 0.74);
    vec3 c = mix(c1, c2, hv);
    c = mix(c, c3, step(0.8, hash2(id + 9.7)) * 0.7);
    c *= 0.86 + 0.28 * vnoise(uv * 3.0);
    return mix(c, vec3(0.08, 0.08, 0.26), mortar);
  }
`;

function stoneMaterial() {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92 });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = 'varying vec3 vSW; varying vec3 vSN;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvSW = (modelMatrix * vec4(transformed, 1.0)).xyz; vSN = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = 'varying vec3 vSW; varying vec3 vSN;\n' + GLSL_NOISE + STONE_FRAG + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float mortar;
      diffuseColor.rgb = stoneColor(vSW, vSN, mortar);`);
  };
  m.customProgramCacheKey = () => 'replicaStone';
  return m;
}

export function createWall(scene) {
  const parts = [];
  const Z0 = 260, Z1 = CASTLE_Z + 330;
  const yaw = 0;
  // 城墙沿 z 走；每 2 米一段，底座埋进坡里
  for (let z = Z0; z > Z1; z -= 2) {
    const zc = z - 1;
    const g0 = Math.min(heightAt(WALL_X - 2, zc), heightAt(WALL_X + 2, zc));
    const base = g0 - 3;
    const h = WALL_H + (heightAt(WALL_X, zc) - g0) + 3;
    const seg = new THREE.BoxGeometry(3.2, h, 2.04);
    seg.translate(WALL_X, base + h / 2, zc);
    parts.push(seg);
    // 朝路一侧（-x）的垛口，外加一道挑出的檐
    const top = base + h;
    const merlon = new THREE.BoxGeometry(0.7, 1.5, 1.05);
    merlon.translate(WALL_X - 1.35, top + 0.75, zc);
    parts.push(merlon);
    const back = new THREE.BoxGeometry(0.5, 1.0, 2.04);
    back.translate(WALL_X + 1.4, top + 0.5, zc);
    parts.push(back);
    const corbel = new THREE.BoxGeometry(0.5, 0.45, 2.04);
    corbel.translate(WALL_X - 1.75, top - 0.3, zc);
    parts.push(corbel);
  }
  // 圆塔
  for (let z = Z0 - 30; z > Z1; z -= 58 + (Math.abs(Math.sin(z)) * 14)) {
    const g = heightAt(WALL_X - 3, z);
    const r = 6.4 + Math.abs(Math.sin(z * 0.37)) * 1.8;
    const th = WALL_H + 7 + Math.abs(Math.sin(z * 0.11)) * 5;
    const body = new THREE.CylinderGeometry(r, r * 1.08, th + 4, 28);
    body.translate(WALL_X - 1.5, g - 4 + (th + 4) / 2, z);
    parts.push(body);
    const corb = new THREE.CylinderGeometry(r * 1.16, r, 1.6, 28);
    corb.translate(WALL_X - 1.5, g + th + 0.8, z);
    parts.push(corb);
    const ring = new THREE.CylinderGeometry(r * 1.16, r * 1.16, 1.4, 28, 1, true);
    ring.translate(WALL_X - 1.5, g + th + 2.3, z);
    parts.push(ring);
    const nm = 14;
    for (let k = 0; k < nm; k++) {
      const a = (k / nm) * Math.PI * 2;
      const mm = new THREE.BoxGeometry(0.9, 1.3, 0.6);
      mm.rotateY(-a);
      mm.translate(WALL_X - 1.5 + Math.cos(a) * r * 1.12, g + th + 3.6, z + Math.sin(a) * r * 1.12);
      parts.push(mm);
    }
    const floor = new THREE.CylinderGeometry(r * 1.1, r * 1.1, 0.4, 28);
    floor.translate(WALL_X - 1.5, g + th + 1.7, z);
    parts.push(floor);
  }
  const geo = mergeGeometries(parts.map((g) => { g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; }));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, stoneMaterial());
  mesh.castShadow = true; mesh.receiveShadow = true;
  scene.add(mesh);
  // 箭孔（塔身上的小黑缝）
  return mesh;
}

export function createCliff(scene) {
  const zs = [];
  for (let z = 400; z >= -2600; z -= 5) zs.push(z);
  const rows = 140;
  const ys = [];
  for (let i = 0; i <= rows; i++) ys.push(-30 + 1100 * Math.pow(i / rows, 1.6));
  const nz = zs.length, ny = ys.length;
  const pos = new Float32Array(nz * ny * 3), col = new Float32Array(nz * ny * 3);
  const dark = new THREE.Color('#3a3658'), mid = new THREE.Color('#77739a'), hi = new THREE.Color('#b9bbe0'), moss = new THREE.Color('#4d6a60');
  const c = new THREE.Color();
  for (let j = 0; j < nz; j++) {
    const z = zs[j];
    const baseY = heightAt(CLIFF_X - 6, z) - 6;
    for (let i = 0; i < ny; i++) {
      const y = ys[i] + baseY;
      const yy = y - baseY;
      const big = fbm(z * 0.006, yy * 0.0014, 4);
      const col_ = fbm(z * 0.035, yy * 0.003, 3);
      const fine = vnoise(z * 0.16, yy * 0.012);
      // 竖向的岩柱：沿 z 方向起伏很大，侧面会被太阳照到
      const p = 40 * big + 34 * col_ + 6 * fine;
      // 往后仰一点点，越高越往后
      const x = CLIFF_X + yy * 0.08 + 0.00004 * yy * yy - p + 30;
      const k = (j * ny + i) * 3;
      pos[k] = x; pos[k + 1] = y; pos[k + 2] = z;
      const v = Math.min(1, Math.max(0, 0.3 + big * 1.1 + col_ * 0.5 - 0.6));
      c.copy(dark).lerp(mid, v);
      c.lerp(hi, Math.max(0, (col_ - 0.55) * 2.2) * 0.6);
      c.lerp(moss, Math.max(0, 1 - yy / 50) * 0.4);
      col[k] = c.r; col[k + 1] = c.g; col[k + 2] = c.b;
    }
  }
  const idx = [];
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < ny - 1; i++) {
    const a = j * ny + i, b = a + 1, cc = a + ny, d = cc + 1;
    idx.push(a, cc, b, b, cc, d);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide, emissive: '#2c2c6a', emissiveIntensity: 0.25 });
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = 'varying vec3 vCW;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvCW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = 'varying vec3 vCW;\n' + GLSL_NOISE + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        // 竖向的岩纹：沿高度方向拉得很长的噪声，一条条亮暗相间
        float s1 = fbm4(vec2(vCW.z * 0.03, vCW.y * 0.003));
        float s2 = vnoise(vec2(vCW.z * 0.14, vCW.y * 0.012));
        float s3 = vnoise(vec2(vCW.z * 0.6, vCW.y * 0.05));
        float str = s1 * 0.5 + s2 * 0.32 + s3 * 0.18;
        // 横向的岩层断口和碎块（打破一条条帘子似的竖纹）
        float ledge = smoothstep(0.62, 0.7, vnoise(vec2(vCW.z * 0.04, vCW.y * 0.06 + 5.0)));
        float blocks = vnoise(vec2(vCW.z * 0.08, vCW.y * 0.05)) * 0.5 + vnoise(vec2(vCW.z * 0.3, vCW.y * 0.25)) * 0.5;
        str = mix(str, blocks, 0.45);
        diffuseColor.rgb *= (0.4 + 1.15 * str) * (1.0 - 0.45 * ledge);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.66, 0.95), smoothstep(0.62, 0.8, str) * 0.4);`);
  };
  mat.customProgramCacheKey = () => 'replicaCliff';
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true; mesh.castShadow = false;
  mesh.frustumCulled = false;
  scene.add(mesh);
  return mesh;
}
