// 做旧材质：给程序化建的小物件（武器、道具）加上脏污、斑驳、磨损，不再是一块纯色。
// 用法：weatherMaterial(material, { grime: 0.5, rust: 0.3, scale: 18 })
// 原理：在片元着色器里按物体本地坐标算三维噪声，压暗、去饱和、局部泛锈；粗糙度跟着起伏。
// 不需要贴图，手机上开销很小。

const NOISE = `
float wh_hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float wh_noise(vec3 x) {
  vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(wh_hash(i + vec3(0,0,0)), wh_hash(i + vec3(1,0,0)), f.x),
                 mix(wh_hash(i + vec3(0,1,0)), wh_hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(wh_hash(i + vec3(0,0,1)), wh_hash(i + vec3(1,0,1)), f.x),
                 mix(wh_hash(i + vec3(0,1,1)), wh_hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float wh_fbm(vec3 p) { float a = 0.5, s = 0.0; for (int k = 0; k < 4; k++) { s += a * wh_noise(p); p *= 2.07; a *= 0.5; } return s; }
`;

export function weatherMaterial(mat, { grime = 0.45, rust = 0.25, scale = 16, seed = 0 } = {}) {
  if (!mat || mat.userData.weathered) return mat;
  mat.userData.weathered = true;
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => {
    prev?.call(mat, sh, r);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWhPos;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWhPos = position;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vWhPos;\n${NOISE}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
      float whN = wh_fbm(vWhPos * ${scale.toFixed(2)} + ${seed.toFixed(2)});
      float whFine = wh_noise(vWhPos * ${(scale * 4.0).toFixed(2)} + 3.1);
      float whSpot = smoothstep(0.48, 0.7, wh_fbm(vWhPos * ${(scale * 0.5).toFixed(2)} + 7.3 + ${seed.toFixed(2)}));
      float whLum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(whLum), ${(grime * 0.55).toFixed(3)});                    // 褪色
      diffuseColor.rgb *= 1.0 - ${grime.toFixed(3)} * (0.85 * smoothstep(0.3, 0.75, whN) + 0.25 * whFine);    // 脏污明暗
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.30, 0.16, 0.07) * (0.55 + 0.6 * whN), whSpot * ${rust.toFixed(3)}); // 锈斑
      `)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      roughnessFactor = clamp(roughnessFactor + 0.25 * whN + 0.3 * whSpot * ${rust.toFixed(3)}, 0.05, 1.0);`);
  };
  const prevKey = mat.customProgramCacheKey?.bind(mat);
  mat.customProgramCacheKey = () => `${prevKey ? prevKey() : ''}|wh${grime}|${rust}|${scale}|${seed}`;
  mat.needsUpdate = true;
  return mat;
}
