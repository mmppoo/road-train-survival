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
    uBarrel: { value: 0.12 },       // 广角桶形畸变（四边往外弯）
    uCA: { value: 1 },              // 边缘色散
  },
  vertexShader: /* glsl */`
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;
    uniform float uTime, uContrast, uSaturation, uVignette, uGrain, uHeat, uFrost, uAspect;
    uniform vec3 uShadowTint, uHighTint;
    uniform float uBarrel, uCA;
    vec3 samp(vec2 p) { return texture2D(tDiffuse, clamp(p, 0.001, 0.999)).rgb; }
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
      // 广角镜头：画面中心放大、四边往外弯，角正好对到角（不采到画面外）
      vec2 q0 = (uv - 0.5) * vec2(uAspect, 1.0);
      float r2 = dot(q0, q0);
      float r2max = 0.25 * uAspect * uAspect + 0.25;
      vec2 qd = q0 * (1.0 + uBarrel * r2) / (1.0 + uBarrel * r2max);
      uv = qd / vec2(uAspect, 1.0) + 0.5;
      // 边缘一点色散（红蓝分开一丝）
      vec2 ca = (uv - 0.5) * 0.014 * r2 * uCA;
      vec3 c = vec3(samp(uv + ca).r, samp(uv).g, samp(uv - ca).b);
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
  const [{ EffectComposer }, { Pass, FullScreenQuad }, { UnrealBloomPass }, { OutputPass }, { ShaderPass }] = await Promise.all([
    import('../../vendor/three/addons/postprocessing/EffectComposer.js'),
    import('../../vendor/three/addons/postprocessing/Pass.js'),
    import('../../vendor/three/addons/postprocessing/UnrealBloomPass.js'),
    import('../../vendor/three/addons/postprocessing/OutputPass.js'),
    import('../../vendor/three/addons/postprocessing/ShaderPass.js'),
  ]);
  const FULL_VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  // 场景单独画进一张带深度贴图的画布：后面的拖影要靠深度知道每个像素离镜头多远
  const sceneRT = new THREE.WebGLRenderTarget(Math.max(1, size.x), Math.max(1, size.y), { type: THREE.HalfFloatType, samples: 4 });
  sceneRT.depthTexture = new THREE.DepthTexture(Math.max(1, size.x), Math.max(1, size.y));
  sceneRT.depthTexture.type = THREE.UnsignedIntType;
  const composer = new EffectComposer(renderer);

  // 座驾遮罩：车和人跟着镜头走，不该拖影（半分辨率，只画座驾）
  const MASK_LAYER = 7;
  const maskRT = new THREE.WebGLRenderTarget(Math.max(1, size.x >> 1), Math.max(1, size.y >> 1));
  const maskMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  // 动态拖影：深度 → 世界坐标 → 用「世界往镜头这边挪了一小段之前」的位置投回屏幕，得到每个像素在屏幕上的位移。
  // 近处的路面、草、护栏跑得快、拖得长；远处的城、山、天几乎不动，保持清楚。
  const blurMat = new THREE.ShaderMaterial({
    uniforms: {
      tDiffuse: { value: sceneRT.texture }, tDepth: { value: sceneRT.depthTexture }, tMask: { value: maskRT.texture },
      uInvVP: { value: new THREE.Matrix4() }, uPrevVP: { value: new THREE.Matrix4() }, uOn: { value: 0 }, uTime: { value: 0 }, uTaps: { value: small ? 8 : 12 },
    },
    vertexShader: FULL_VS,
    fragmentShader: `
      uniform sampler2D tDiffuse, tDepth, tMask; uniform mat4 uInvVP, uPrevVP; uniform float uOn, uTime, uTaps; varying vec2 vUv;
      float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      vec3 clean(vec3 c) { if (!(c.r >= 0.0 && c.g >= 0.0 && c.b >= 0.0)) return vec3(0.0); return min(c, vec3(40.0)); }
      void main() {
        if (uOn < 0.5) { gl_FragColor = vec4(clean(texture2D(tDiffuse, vUv).rgb), 1.0); return; }
        float d = texture2D(tDepth, vUv).x;
        vec4 wp = uInvVP * vec4(vUv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0); wp /= wp.w;
        vec4 pp = uPrevVP * wp; pp /= pp.w;
        vec2 vel = vUv - (pp.xy * 0.5 + 0.5);
        float len = length(vel);
        if (len > 0.07) vel *= 0.07 / len;
        if (d > 0.99999) vel = vec2(0.0);
        vel *= 1.0 - texture2D(tMask, vUv).r;
        if (dot(vel, vel) < 1e-7) { gl_FragColor = vec4(clean(texture2D(tDiffuse, vUv).rgb), 1.0); return; }
        vec3 c = vec3(0.0);
        float j = h(vUv * 1931.0 + fract(uTime) * 17.0) - 0.5;
        for (int i = 0; i < 12; i++) {
          if (float(i) >= uTaps) break;
          float t = (float(i) + j) / (uTaps - 1.0) - 0.5;
          c += texture2D(tDiffuse, vUv - vel * t).rgb;
        }
        gl_FragColor = vec4(clean(c / uTaps), 1.0);
      }`,
    depthTest: false, depthWrite: false,
  });
  class SceneBlurPass extends Pass {
    constructor() { super(); this.quad = new FullScreenQuad(blurMat); this.needsSwap = true; }
    render(r, writeBuffer) {
      r.setRenderTarget(sceneRT); r.clear(); r.render(scene, camera);
      r.setRenderTarget(this.renderToScreen ? null : writeBuffer);
      this.quad.render(r);
    }
    setSize(w, h) { sceneRT.setSize(w, h); }
  }
  composer.addPass(new SceneBlurPass());
  // 辉光分辨率减半：手机上省一大截，辉光本来就是糊的
  const bloom = new UnrealBloomPass(new THREE.Vector2(Math.max(1, size.x / 2), Math.max(1, size.y / 2)), 0.55, 0.55, 0.82);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const shader = { ...GRADE_SHADER, uniforms: THREE.UniformsUtils.clone(GRADE_SHADER.uniforms) };
  shader.uniforms.uShadowTint.value = new THREE.Color(0.46, 0.5, 0.58);
  shader.uniforms.uHighTint.value = new THREE.Color(0.56, 0.52, 0.46);
  const grade = new ShaderPass(shader);
  composer.addPass(grade);

  // 当前值和目标值（季节、战区切换时慢慢过渡）
  const keys = ['contrast', 'saturation', 'vignette', 'grain', 'heat', 'frost', 'bloom', 'bloomThreshold', 'exposure', 'barrel'];
  const cur = { contrast: 1.08, saturation: 1.0, vignette: 0.42, grain: 0.035, heat: 0, frost: 0, bloom: 0.55, bloomThreshold: 0.82, exposure: 1.08, barrel: 0.12 };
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
    const bw = Math.max(1, Math.round(w * pr)), bh = Math.max(1, Math.round(h * pr));
    sceneRT.setSize(bw, bh);
    maskRT.setSize(Math.max(1, bw >> 1), Math.max(1, bh >> 1));
    bloom.resolution.set(Math.max(1, bw / 2), Math.max(1, bh / 2));
    grade.uniforms.uAspect.value = w / Math.max(1, h);
  }
  // 拖影参数：每帧由公路场景给（世界往镜头这边走的速度、要排除的座驾）
  const motion = { speed: 0, roots: [], on: true };
  const vp = new THREE.Matrix4(), shift = new THREE.Matrix4();
  function drawMask() {
    for (const r of motion.roots) r?.traverse?.((o) => o.layers.enable(MASK_LAYER));
    const oldMask = camera.layers.mask, oldOv = scene.overrideMaterial, oldBg = scene.background, oldFog = scene.fog;
    camera.layers.set(MASK_LAYER);
    scene.overrideMaterial = maskMat; scene.background = null; scene.fog = null;
    const oldClear = renderer.getClearColor(new THREE.Color()), oldAlpha = renderer.getClearAlpha();
    renderer.setRenderTarget(maskRT); renderer.setClearColor(0x000000, 1); renderer.clear();
    renderer.render(scene, camera);
    renderer.setRenderTarget(null); renderer.setClearColor(oldClear, oldAlpha);
    camera.layers.mask = oldMask; scene.overrideMaterial = oldOv; scene.background = oldBg; scene.fog = oldFog;
  }
  function render(dt = 0.016, time = 0) {
    const k = 1 - Math.exp(-1.2 * dt);
    for (const key of keys) cur[key] += (tgt[key] - cur[key]) * k;
    curShadow.lerp(tgtShadow, k); curHigh.lerp(tgtHigh, k);
    const u = grade.uniforms;
    u.uTime.value = time;
    u.uContrast.value = cur.contrast; u.uSaturation.value = cur.saturation;
    u.uVignette.value = cur.vignette; u.uGrain.value = cur.grain;
    u.uHeat.value = cur.heat; u.uFrost.value = cur.frost; u.uBarrel.value = cur.barrel;
    u.uShadowTint.value.copy(curShadow); u.uHighTint.value.copy(curHigh);
    bloom.strength = cur.bloom; bloom.threshold = cur.bloomThreshold;
    renderer.toneMappingExposure = cur.exposure;
    // 世界是朝 +z 方向（镜头这边）流过来的：上一瞬间同一个点在 z - 位移 处。快门时间固定，截图（dt = 0）也有拖影
    const dz = motion.speed * 0.022;
    const on = motion.on && dz > 0.02;
    blurMat.uniforms.uOn.value = on ? 1 : 0;
    if (on) {
      camera.updateMatrixWorld();
      vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      blurMat.uniforms.uInvVP.value.copy(vp).invert();
      shift.makeTranslation(0, 0, -dz);
      blurMat.uniforms.uPrevVP.value.multiplyMatrices(vp, shift);
      blurMat.uniforms.uTime.value = time;
      drawMask();
    }
    composer.render(dt);
  }
  // 手机吃不消时：关掉辉光（调色、拖影保留）
  function setLite(on) { bloom.enabled = !on; }
  // speed：世界流过的速度（米/秒），roots：不拖影的物体（座驾、挂车、围巾）
  function setMotion(speed, roots = [], on = true) { motion.speed = speed; motion.roots = roots; motion.on = on; }
  return { render, setSize, setGrade, setLite, setMotion, setBlur() {}, composer, dispose() { composer.dispose?.(); sceneRT.dispose(); maskRT.dispose(); } };
}
