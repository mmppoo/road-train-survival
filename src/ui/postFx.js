// 画面后期：辉光 + 电影感调色 + 暗角 + 细颗粒，酷暑时加一点热浪扭曲。
// 流程：场景 → 辉光（只让灯、发光件、火光溢出来）→ 色调映射转 sRGB → 调色。
// 调色参数随季节和战区缓慢过渡（setGrade 给目标值，update 里插值）。

const GRADE_SHADER = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uContrast: { value: 1.08 },
    uSaturation: { value: 1.0 },
    uShadowTint: { value: null },   // 暗部偏色
    uHighTint: { value: null },     // 亮部偏色
    uVignette: { value: 0.42 },
    uGrain: { value: 0.035 },
    uHeat: { value: 0 },            // 热浪扭曲强度（酷暑）
    uFrost: { value: 0 },           // 画面四周的霜（极寒）
    uAspect: { value: 1 },
    uBlur: { value: 0 },            // 速度模糊（骑手周围保持清晰）
    uRider: { value: null },
    uTaps: { value: 8 },            // 模糊采样次数（手机上 5 次）
  },
  vertexShader: /* glsl */`
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;
    uniform float uTime, uContrast, uSaturation, uVignette, uGrain, uHeat, uFrost, uAspect;
    uniform vec3 uShadowTint, uHighTint;
    uniform float uBlur, uTaps; uniform vec2 uRider;
    varying vec2 vUv;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
    void main() {
      vec2 uv = vUv;
      // 热浪：画面中下部（路面远处）的空气在抖
      if (uHeat > 0.0) {
        float band = smoothstep(0.25, 0.55, uv.y) * (1.0 - smoothstep(0.55, 0.8, uv.y));
        float w = noise(vec2(uv.x * 18.0, uv.y * 40.0 - uTime * 2.2)) - 0.5;
        uv.x += w * 0.006 * uHeat * band;
        uv.y += (noise(vec2(uv.x * 9.0 + 3.0, uv.y * 30.0 - uTime * 1.7)) - 0.5) * 0.004 * uHeat * band;
      }
      vec3 c;
      // 速度模糊：从画面中心往外拉的放射状拖影；骑手那一团保持清晰，越靠画面边缘拖得越长
      vec2 dir = uv - vec2(0.5, 0.56);
      float rd = length((uv - uRider) * vec2(uAspect, 1.0));
      // 只糊近处的地面和两侧，远景（天、远方大地）保持清楚
      float near = max(smoothstep(0.62, 0.22, uv.y), smoothstep(0.3, 0.5, abs(uv.x - 0.5)) * smoothstep(0.85, 0.45, uv.y));
      float amt = uBlur * near * smoothstep(0.1, 0.32, rd) * smoothstep(0.05, 0.6, length(dir * vec2(uAspect, 1.0)));
      if (amt > 0.0008) {
        float j = hash(uv * 911.0 + fract(uTime) * 61.0);
        c = vec3(0.0);
        for (int i = 0; i < 8; i++) { if (float(i) >= uTaps) break; float t = (float(i) + j) / uTaps; c += texture2D(tDiffuse, uv - dir * amt * t).rgb; }
        c /= uTaps;
      } else {
        c = texture2D(tDiffuse, uv).rgb;
      }
      // 对比度（围绕中灰）
      c = (c - 0.5) * uContrast + 0.5;
      // 饱和度
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(vec3(l), c, uSaturation);
      // 分离色调：暗部和亮部各染一点颜色（冷暗暖亮更有电影感）
      float sh = 1.0 - smoothstep(0.0, 0.55, l);
      float hi = smoothstep(0.45, 1.0, l);
      c += (uShadowTint - 0.5) * 0.22 * sh + (uHighTint - 0.5) * 0.18 * hi;
      // 暗角
      vec2 d = (vUv - vec2(0.5, 0.54)) * vec2(uAspect, 1.0);
      float v = smoothstep(0.35, 1.05, length(d) * 1.35);
      c *= 1.0 - uVignette * v;
      // 极寒：四角泛起一层冷白（平滑过渡，不做颗粒花纹）
      if (uFrost > 0.0) {
        vec2 q = (vUv - 0.5) * vec2(uAspect, 1.0);
        float fr = smoothstep(0.5, 1.05, length(q) * 1.3);
        c = mix(c, vec3(0.74, 0.83, 0.93), fr * uFrost * 0.38);
      }
      // 细颗粒（胶片感，防止大片暗部出现色带）
      c += (hash(vUv * 937.0 + fract(uTime) * 61.0) - 0.5) * uGrain;
      gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
    }`,
};

export async function createPostFx(THREE, renderer, scene, camera, { small = false } = {}) {
  const [{ EffectComposer }, { RenderPass }, { UnrealBloomPass }, { OutputPass }, { ShaderPass }] = await Promise.all([
    import('../../vendor/three/addons/postprocessing/EffectComposer.js'),
    import('../../vendor/three/addons/postprocessing/RenderPass.js'),
    import('../../vendor/three/addons/postprocessing/UnrealBloomPass.js'),
    import('../../vendor/three/addons/postprocessing/OutputPass.js'),
    import('../../vendor/three/addons/postprocessing/ShaderPass.js'),
  ]);
  const size = new THREE.Vector2();
  renderer.getSize(size);
  const rt = new THREE.WebGLRenderTarget(Math.max(1, size.x), Math.max(1, size.y), { type: THREE.HalfFloatType, samples: small ? 0 : 4 });
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  // 清理：极亮高光（半精度溢出）和无效值会被辉光的模糊扩散成整屏黑，先夹住
  composer.addPass(new ShaderPass({
    uniforms: { tDiffuse: { value: null } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv;
      void main(){ vec4 c = texture2D(tDiffuse, vUv);
        if (any(isnan(c.rgb)) || any(isinf(c.rgb))) c.rgb = vec3(0.0);
        gl_FragColor = vec4(clamp(c.rgb, 0.0, 40.0), 1.0); }`,
  }));
  // 辉光分辨率减半：手机上省一大截，辉光本来就是糊的，看不出差别
  const bloom = new UnrealBloomPass(new THREE.Vector2(Math.max(1, size.x / 2), Math.max(1, size.y / 2)), 0.55, 0.55, 0.82);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const shader = { ...GRADE_SHADER, uniforms: THREE.UniformsUtils.clone(GRADE_SHADER.uniforms) };
  shader.uniforms.uRider.value = new THREE.Vector2(0.5, 0.35);
  shader.uniforms.uTaps.value = small ? 5 : 8;
  shader.uniforms.uShadowTint.value = new THREE.Color(0.46, 0.5, 0.58);
  shader.uniforms.uHighTint.value = new THREE.Color(0.56, 0.52, 0.46);
  const grade = new ShaderPass(shader);
  composer.addPass(grade);

  // 当前值和目标值（季节、战区切换时慢慢过渡）
  const keys = ['contrast', 'saturation', 'vignette', 'grain', 'heat', 'frost', 'bloom', 'bloomThreshold', 'exposure'];
  const cur = { contrast: 1.08, saturation: 1.0, vignette: 0.42, grain: 0.035, heat: 0, frost: 0, bloom: 0.55, bloomThreshold: 0.82, exposure: 1.08 };
  const tgt = { ...cur };
  const curShadow = new THREE.Color(0.46, 0.5, 0.58), tgtShadow = curShadow.clone();
  const curHigh = new THREE.Color(0.56, 0.52, 0.46), tgtHigh = curHigh.clone();

  function setGrade(g = {}, instant = false) {
    for (const k of keys) if (g[k] !== undefined) tgt[k] = g[k];
    if (g.shadowTint) tgtShadow.setRGB(...g.shadowTint);   // [r, g, b]，0.5 = 不偏色
    if (g.highTint) tgtHigh.setRGB(...g.highTint);
    if (instant) { Object.assign(cur, tgt); curShadow.copy(tgtShadow); curHigh.copy(tgtHigh); }
  }
  let w0 = 0, h0 = 0, pr0 = 0;
  function setSize(w, h) {
    const pr = renderer.getPixelRatio();
    if (w === w0 && h === h0 && pr === pr0) return;
    w0 = w; h0 = h; pr0 = pr;
    composer.setPixelRatio(pr);
    composer.setSize(w, h);
    bloom.resolution.set(Math.max(1, (w * pr) / 2), Math.max(1, (h * pr) / 2));
    shader.uniforms.uAspect.value = w / Math.max(1, h);
    grade.uniforms.uAspect.value = w / Math.max(1, h);
  }
  function render(dt = 0.016, time = 0) {
    const k = 1 - Math.exp(-1.2 * dt);
    for (const key of keys) cur[key] += (tgt[key] - cur[key]) * k;
    curShadow.lerp(tgtShadow, k); curHigh.lerp(tgtHigh, k);
    const u = grade.uniforms;
    u.uTime.value = time;
    u.uContrast.value = cur.contrast; u.uSaturation.value = cur.saturation;
    u.uVignette.value = cur.vignette; u.uGrain.value = cur.grain;
    u.uHeat.value = cur.heat; u.uFrost.value = cur.frost;
    u.uShadowTint.value.copy(curShadow); u.uHighTint.value.copy(curHigh);
    bloom.strength = cur.bloom; bloom.threshold = cur.bloomThreshold;
    renderer.toneMappingExposure = cur.exposure;
    composer.render(dt);
  }
  // 手机吃不消时：关掉辉光（调色和暗角保留）
  function setLite(on) { bloom.enabled = !on; }
  // 速度模糊：amount 0～0.1，rider 是骑手在画面上的位置（0～1，左下为原点）
  function setBlur(amount, rx, ry) { grade.uniforms.uBlur.value = amount; grade.uniforms.uRider.value.set(rx, ry); }
  return { render, setSize, setGrade, setLite, setBlur, composer, dispose() { composer.dispose?.(); rt.dispose(); } };
}
