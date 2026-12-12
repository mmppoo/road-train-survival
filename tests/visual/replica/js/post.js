// 后期：
// 1. 动态模糊：用深度图把每个像素还原成世界坐标，再用上一帧的相机投回屏幕，得到它在屏幕上的位移，沿位移方向多次采样。
//    近处的草跑得快、拖得长；远处的城堡、天几乎不动，保持清楚。骑手（跟着镜头走）用一张遮罩排除。
// 2. 辉光（亮的白城、云边泛一点光）
// 3. ACES 色调映射 + 转 sRGB
// 4. 调色与镜头：饱和度、亮部偏暖暗部偏蓝紫、广角桶形畸变、边缘一点色散、暗角、颗粒
import * as THREE from '/vendor/three/three.module.min.js';
import { EffectComposer } from '/vendor/three/addons/postprocessing/EffectComposer.js';
import { Pass, FullScreenQuad } from '/vendor/three/addons/postprocessing/Pass.js';
import { ShaderPass } from '/vendor/three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from '/vendor/three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from '/vendor/three/addons/postprocessing/OutputPass.js';

const FULL_VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';

export function createPost(renderer, scene, camera, riderLayer) {
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  // 场景单独画进一张带深度贴图的画布（不用 EffectComposer 自带的读写缓冲，那两张会每帧轮换，深度对不上）
  const sceneRT = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: 4 });
  sceneRT.depthTexture = new THREE.DepthTexture(size.x, size.y);
  sceneRT.depthTexture.type = THREE.UnsignedIntType;
  const composer = new EffectComposer(renderer);

  // 骑手遮罩
  const maskRT = new THREE.WebGLRenderTarget(Math.max(1, size.x >> 1), Math.max(1, size.y >> 1));
  const maskMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  const blurMat = new THREE.ShaderMaterial({
    uniforms: {
      tDiffuse: { value: null }, tDepth: { value: null }, tMask: { value: maskRT.texture },
      uInvVP: { value: new THREE.Matrix4() }, uPrevVP: { value: new THREE.Matrix4() }, uStrength: { value: 1 }, uTime: { value: 0 }, uShowDepth: { value: 0 },
    },
    vertexShader: FULL_VS,
    fragmentShader: `
      uniform sampler2D tDiffuse, tDepth, tMask; uniform mat4 uInvVP, uPrevVP; uniform float uStrength, uTime, uShowDepth; varying vec2 vUv;
      float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main() {
        float d = texture2D(tDepth, vUv).x;
        vec4 ndc = vec4(vUv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0);
        vec4 wp = uInvVP * ndc; wp /= wp.w;
        vec4 pp = uPrevVP * wp; pp /= pp.w;
        vec2 prevUv = pp.xy * 0.5 + 0.5;
        vec2 vel = (vUv - prevUv) * uStrength;
        // 天空（深度 = 1）只跟着镜头转，也给一点点
        float len = length(vel);
        float maxL = 0.12;
        if (len > maxL) vel *= maxL / len;
        float m = texture2D(tMask, vUv).r;
        vel *= 1.0 - m;
        vec3 c = vec3(0.0);
        float j = h(vUv * 1931.0 + uTime) - 0.5;
        const int N = 14;
        for (int i = 0; i < N; i++) {
          float t = (float(i) + j) / float(N - 1) - 0.5;
          c += texture2D(tDiffuse, vUv - vel * t).rgb;
        }
        c /= float(N);
        if (!(c.r >= 0.0 && c.g >= 0.0 && c.b >= 0.0)) c = vec3(0.0);   // 防止个别坏像素经辉光放大成亮方块
        c = min(c, vec3(12.0));
        gl_FragColor = vec4(c, 1.0);
        if (uShowDepth > 0.5) gl_FragColor = vec4(vec3(pow(d, 40.0)), 1.0);
      }`,
  });
  blurMat.uniforms.tDiffuse.value = sceneRT.texture;
  blurMat.uniforms.tDepth.value = sceneRT.depthTexture;
  class SceneBlurPass extends Pass {
    constructor() { super(); this.quad = new FullScreenQuad(blurMat); this.needsSwap = true; }
    render(r, writeBuffer) {
      r.setRenderTarget(sceneRT); r.clear(); r.render(scene, camera);
      r.setRenderTarget(this.renderToScreen ? null : writeBuffer);
      this.quad.render(r);
    }
    setSize(w, h) { sceneRT.setSize(w, h); }
  }
  const blur = new SceneBlurPass();
  blur.uniforms = blurMat.uniforms;
  composer.addPass(blur);

  const bloom = new UnrealBloomPass(new THREE.Vector2(size.x / 2, size.y / 2), 0.3, 0.6, 1.15);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  const grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uAspect: { value: size.x / size.y }, uTime: { value: 0 }, uBarrel: { value: 0.16 } },
    vertexShader: FULL_VS,
    fragmentShader: `
      uniform sampler2D tDiffuse; uniform float uAspect, uTime, uBarrel; varying vec2 vUv;
      float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      vec3 samp(vec2 uv) { return texture2D(tDiffuse, clamp(uv, 0.001, 0.999)).rgb; }
      void main() {
        // 广角镜头的桶形畸变：画面中心放大、四边往外弯（地平线会弯成弧）
        vec2 q = (vUv - 0.5) * vec2(uAspect, 1.0);
        float r2 = dot(q, q);
        float k = uBarrel;
        // 角上正好对到角上（不会采到画面外面去）
        float r2max = 0.25 * uAspect * uAspect + 0.25;
        vec2 qd = q * (1.0 + k * r2) / (1.0 + k * r2max);
        vec2 uv = qd / vec2(uAspect, 1.0) + 0.5;
        // 边缘一点点色散
        vec2 ca = (uv - 0.5) * 0.0035 * r2 * 4.0;
        vec3 c = vec3(samp(uv + ca).r, samp(uv).g, samp(uv - ca).b);
        // 饱和度、对比
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        c = mix(vec3(l), c, 1.16);
        c = (c - 0.5) * 1.1 + 0.5;
        // 暗部偏蓝紫、亮部偏暖
        float sh = 1.0 - smoothstep(0.0, 0.5, l);
        float hi = smoothstep(0.55, 1.0, l);
        c += vec3(-0.02, -0.01, 0.07) * sh + vec3(0.03, 0.015, -0.02) * hi;
        // 暗角
        c *= 1.0 - 0.32 * smoothstep(0.45, 1.15, length(q) * 1.25);
        c += (h(vUv * 911.0 + fract(uTime) * 37.0) - 0.5) * 0.02;
        gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
      }`,
  });
  composer.addPass(grade);

  // 只算镜头「平移」带来的位移（镜头转动不算）：远处的城堡、天空保持清楚，近处的草拖出长影
  const vp = new THREE.Matrix4(), prevVP = new THREE.Matrix4(), prevPos = new THREE.Vector3(), mw = new THREE.Matrix4();
  let first = true;
  return {
    composer, blur, grade, bloom,
    setSize(w, h) {
      composer.setSize(w, h);
      const s = renderer.getDrawingBufferSize(new THREE.Vector2());
      maskRT.setSize(Math.max(1, s.x >> 1), Math.max(1, s.y >> 1));
      grade.uniforms.uAspect.value = w / h;
    },
    render(t, strength = 1) {
      camera.updateMatrixWorld();
      vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      if (first) { prevPos.copy(camera.position); first = false; }
      mw.copy(camera.matrixWorld).setPosition(prevPos);
      prevVP.multiplyMatrices(camera.projectionMatrix, mw.invert());
      blur.uniforms.uInvVP.value.copy(vp).invert();
      blur.uniforms.uPrevVP.value.copy(prevVP);
      blur.uniforms.uStrength.value = strength;
      blur.uniforms.uTime.value = t;
      grade.uniforms.uTime.value = t;
      // 骑手遮罩
      const oldMask = camera.layers.mask, oldOv = scene.overrideMaterial, oldBg = scene.background;
      camera.layers.set(riderLayer);
      scene.overrideMaterial = maskMat; scene.background = null;
      renderer.setRenderTarget(maskRT); renderer.setClearColor(0x000000, 1); renderer.clear();
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      camera.layers.mask = oldMask; scene.overrideMaterial = oldOv; scene.background = oldBg;
      composer.render();
      prevPos.copy(camera.position);
    },
    resetHistory() { first = true; },
  };
}
