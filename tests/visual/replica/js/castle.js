// 白城：一座几百米高的哥特式主堡，正中开一个透天的大拱门（拱门套着几圈拱券），立面上是一排排细长的尖拱窗和竖向的肋；
// 两侧方塔顶上八角亭和长尖顶，左前方一座巨大的圆鼓楼带垛口圈和穹顶；十几根高低不一的尖塔簇拥着；
// 主堡下面是一座由几千栋白房子、圆顶、小塔层层堆起来的山城，一直铺到城下的草地。
// 受光面近白，背光面是浓的蓝紫（天光），底部被空气冲淡。
import * as THREE from '/vendor/three/three.module.min.js';
import { mergeGeometries } from '/vendor/three/addons/utils/BufferGeometryUtils.js';
import { GLSL_NOISE, CASTLE_X, CASTLE_Z, heightAt } from './world.js';

function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// 立面细节：kind 0 = 主堡立面（尖拱窗 + 竖肋 + 横向线脚），1 = 有竖肋的墙 / 塔身，2 = 屋顶、穹顶、尖顶，3 = 小房子（小方窗）
const FACADE = /* glsl */`
  float facade(vec3 wp, vec3 n, float kind, float baseY, out float dark) {
    dark = 0.0;
    vec2 uv = abs(n.x) > abs(n.z) ? vec2(wp.z, wp.y) : vec2(wp.x, wp.y);
    float up = abs(n.y);
    float shade = 1.0;
    if (kind < 0.5) {
      // 竖肋：每 4.5 米一条凸出的亮条、旁边一道暗槽
      float f = fract(uv.x / 8.0);
      float rib = smoothstep(0.0, 0.06, f) * (1.0 - smoothstep(0.1, 0.16, f));
      float groove = smoothstep(0.16, 0.2, f) * (1.0 - smoothstep(0.24, 0.3, f));
      shade *= 1.0 - 0.28 * groove + 0.1 * rib;
      // 尖拱窗：成排，每排 22 米高
      float rowH = 22.0;
      float ry = mod(uv.y - baseY, rowH);
      float wx = abs(fract(uv.x / 8.0) - 0.58) * 8.0;
      float archTop = 15.0 + sqrt(max(0.0, 2.56 - wx * wx)) * 2.4;
      float win = step(wx, 1.6) * step(3.0, ry) * step(ry, archTop);
      float band = step(0.4, fract((uv.y - baseY) / 66.0 + 0.1));
      dark = win * band * (1.0 - up);
      // 横向线脚
      float sc = fract((uv.y - baseY) / 66.0);
      shade *= 1.0 - 0.22 * (smoothstep(0.0, 0.01, sc) * (1.0 - smoothstep(0.02, 0.035, sc)));
    } else if (kind < 1.5) {
      float f = fract(uv.x / 3.2);
      shade *= 1.0 - 0.18 * smoothstep(0.75, 0.82, f) * (1.0 - smoothstep(0.88, 0.95, f));
      float ry = mod(uv.y - baseY, 16.0);
      float wx = abs(fract(uv.x / 6.4) - 0.5) * 6.4;
      dark = step(wx, 0.6) * step(4.0, ry) * step(ry, 9.5 + sqrt(max(0.0, 0.36 - wx * wx)) * 1.4) * (1.0 - up) * 0.9;
    } else if (kind < 2.5) {
      shade *= 0.92 + 0.08 * vnoise(uv * vec2(1.2, 0.2));
    } else {
      // 小房子：一格格小方窗
      vec2 c = fract(uv / vec2(2.6, 3.4));
      float w = step(0.3, c.x) * step(c.x, 0.62) * step(0.35, c.y) * step(c.y, 0.72);
      dark = w * (1.0 - up) * step(0.35, hash2(floor(uv / vec2(2.6, 3.4)) + 1.7)) * 0.85;
    }
    // 越靠下越暗（缝隙里的环境光少），最底下被空气冲淡由雾处理
    shade *= mix(0.78, 1.0, smoothstep(0.0, 120.0, wp.y - baseY));
    return shade;
  }
`;

function castleMaterial(color, emissive, kindDefault) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.9, emissive, emissiveIntensity: 0.14 });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = `attribute float kind; varying float vKind; varying vec3 vCW; varying vec3 vCN; varying float vLY;\n` + sh.vertexShader
      .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
        vec4 cwp = vec4(transformed, 1.0);
        vec3 cwn = objectNormal;
        #ifdef USE_INSTANCING
          cwp = instanceMatrix * cwp; cwn = mat3(instanceMatrix) * cwn;
        #endif
        vCW = (modelMatrix * cwp).xyz; vCN = normalize(mat3(modelMatrix) * cwn);
        vKind = ${kindDefault < 0 ? 'kind' : kindDefault.toFixed(1)};
        vLY = position.y;`);
    sh.fragmentShader = `varying float vKind; varying vec3 vCW; varying vec3 vCN; varying float vLY; uniform float uBaseY;\n` + GLSL_NOISE + FACADE + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        float dk;
        float shd = facade(vCW, vCN, vKind, uBaseY, dk);
        diffuseColor.rgb *= shd;
        ${kindDefault >= 0 ? 'diffuseColor.rgb *= mix(0.55, 1.0, smoothstep(-0.5, 0.35, vLY));' : ''}
        // 窗洞里是深蓝紫（不是黑）
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.08, 0.1, 0.42), dk);`)
      .replace('#include <fog_fragment>', `#include <fog_fragment>
        // 山城脚下被一层亮的空气冲淡（和天边一个颜色）
        float lowH = 1.0 - smoothstep(uBaseY, uBaseY + 110.0, vCW.y);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.62, 0.70, 0.98), lowH * 0.22);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        // 白城专用的主光：从右前方照过来（原片里白城朝镜头的面都是亮白，朝左的面是蓝紫）
        float cl = max(dot(normalize(vCN), normalize(vec3(0.72, 0.42, 0.55))), 0.0);
        totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.96, 0.9) * cl * 1.35;`);
    sh.uniforms.uBaseY = { value: heightAt(CASTLE_X, CASTLE_Z) };
  };
  m.customProgramCacheKey = () => 'replicaCastle' + kindDefault;
  return m;
}

function archShape(W, H, AW, AB, AR) {
  const s = new THREE.Shape();
  s.moveTo(-W / 2, 0); s.lineTo(W / 2, 0); s.lineTo(W / 2, H); s.lineTo(-W / 2, H); s.lineTo(-W / 2, 0);
  // 尖拱：左右两段半径大于半跨的圆弧，在正中交成尖顶
  const Rr = AW * 0.62, y0 = AB + AR, cx = -AW / 2 + Rr;
  const ta = Math.acos(Math.min(1, -cx / Rr));
  const hole = new THREE.Path();
  hole.moveTo(-AW / 2, AB);
  hole.lineTo(-AW / 2, y0);
  const N = 28;
  for (let i = 1; i <= N; i++) { const th = Math.PI + (ta - Math.PI) * (i / N); hole.lineTo(cx + Rr * Math.cos(th), y0 + Rr * Math.sin(th)); }
  for (let i = N - 1; i >= 0; i--) { const th = Math.PI + (ta - Math.PI) * (i / N); hole.lineTo(-(cx + Rr * Math.cos(th)), y0 + Rr * Math.sin(th)); }
  hole.lineTo(AW / 2, AB);
  hole.lineTo(-AW / 2, AB);
  s.holes.push(hole);
  return s;
}

export function createCastle(scene, { houses = 8500 } = {}) {
  const group = new THREE.Group();
  scene.add(group);
  const rnd = rng(7);
  const K = { x: CASTLE_X, z: CASTLE_Z };
  const R0 = 470;   // 山城半径
  const moundH = (x, z) => {
    const d = Math.hypot(x - K.x, (z - K.z) * 1.15);
    // 山城是一座陡的金字塔形小山：从草地上直接拔起来
    return heightAt(K.x, K.z) + 400 * Math.pow(Math.max(0, 1 - d / R0), 0.9);
  };
  const W = [], R = [];   // 墙体（带立面细节）、屋顶类
  const put = (list, geo, x, y, z, kind, rotY = 0, sc = null) => {
    if (geo.index) geo = geo.toNonIndexed();
    geo.deleteAttribute('uv');
    if (sc) geo.scale(sc[0], sc[1], sc[2]);
    if (rotY) geo.rotateY(rotY);
    geo.translate(x, y, z);
    geo.setAttribute('kind', new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count).fill(kind), 1));
    list.push(geo);
  };

  // ---------- 主堡 ----------
  const kb = moundH(K.x, K.z) - 30;
  const KW = 380, KH = 620, AW = 215, AB = 150, AR = 210, KD = 130;
  {
    const geo = new THREE.ExtrudeGeometry(archShape(KW, KH, AW, AB, AR), { depth: KD, bevelEnabled: false, curveSegments: 40 });
    geo.translate(0, 0, -KD / 2);
    put(W, geo, K.x, kb, K.z, 0);
    const front = K.z + KD / 2;
    // 拱券：几圈同心的尖拱线
    for (let k = 0; k < 5; k++) {
      const rr = AW / 2 + 4 + k * 7;
      const tor = new THREE.TorusGeometry(rr, 2.8 - k * 0.35, 8, 64, Math.PI);
      put(R, tor, K.x, kb + AB + AR, front + 1.5 + k * 1.4, 1, 0, [1, 1.18, 1]);
      for (const sg of [-1, 1]) put(W, new THREE.BoxGeometry(5 - k * 0.6, AR, 4), K.x + sg * rr, kb + AB + AR / 2, front + 1.5 + k * 1.4, 1);
    }
    // 拱门上方的玫瑰窗
    put(R, new THREE.TorusGeometry(30, 3.2, 8, 48), K.x, kb + AB + AR + 150, front + 2, 1);
    put(R, new THREE.TorusGeometry(17, 2.2, 8, 40), K.x, kb + AB + AR + 150, front + 2.5, 1);
    for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; put(R, new THREE.BoxGeometry(1.6, 28, 1.6), K.x + Math.cos(a) * 15, kb + AB + AR + 150 + Math.sin(a) * 15, front + 2.2, 1, 0); }
    // 立面上的壁柱（跳过拱门）
    for (let x = -KW / 2 + 8; x <= KW / 2 - 8; x += 18) {
      if (Math.abs(x) < AW / 2 + 32) {
        put(W, new THREE.BoxGeometry(6, AB, 6), K.x + x, kb + AB / 2, front + 3, 1);
        const top = KH - (AB + AR + AW * 0.62 + 120);
        if (top > 10) put(W, new THREE.BoxGeometry(6, top, 6), K.x + x, kb + KH - top / 2, front + 3, 1);
        continue;
      }
      put(W, new THREE.BoxGeometry(6, KH, 6), K.x + x, kb + KH / 2, front + 3, 1);
    }
    // 拱门上方一整排管风琴似的竖柱廊：柱子凸出来，柱间是深的竖窗
    {
      const y1 = AB + AR + AW * 0.62 + 36, y2 = KH - 74;
      for (let x = -KW / 2 + 10; x <= KW / 2 - 10; x += 11) {
        put(W, new THREE.BoxGeometry(5.5, y2 - y1, 9), K.x + x, kb + (y1 + y2) / 2, front + 4.5, 1);
        put(R, new THREE.ConeGeometry(3.2, 12, 4), K.x + x, kb + y2 + 6, front + 4.5, 2, Math.PI / 4);
      }
      put(W, new THREE.BoxGeometry(KW, 6, 12), K.x, kb + y1 - 3, front + 5, 1);
    }
    // 拱门两侧下半截也有竖柱
    for (const sg of [-1, 1]) for (let x = AW / 2 + 14; x <= KW / 2 - 8; x += 11) put(W, new THREE.BoxGeometry(5, AB + AR - 20, 7), K.x + sg * x, kb + (AB + AR - 20) / 2, front + 4, 1);
    // 线脚
    for (const y of [AB - 4, AB + AR + AW * 0.62 + 30, KH - 70, KH - 4]) put(W, new THREE.BoxGeometry(KW + 8, 5, 8), K.x, kb + y, front + 4, 1);
    // 顶上一排管风琴似的肋和小尖
    for (let x = -KW / 2 + 5; x <= KW / 2 - 5; x += 9) {
      const h = 50 + 40 * Math.pow(Math.cos((x / KW) * Math.PI), 2) + rnd() * 10;
      put(W, new THREE.BoxGeometry(5, h, 5), K.x + x, kb + KH + h / 2, front - 6, 1);
      put(R, new THREE.ConeGeometry(3.4, 14, 6), K.x + x, kb + KH + h + 7, front - 6, 2);
    }
    put(W, new THREE.BoxGeometry(KW + 12, 14, KD + 12), K.x, kb + KH + 7, K.z, 1);
    // 两侧方塔 + 八角亭 + 长尖顶
    for (const sg of [-1, 1]) {
      const tw = 72, th = KH + 110, tx = K.x + sg * (KW / 2 + tw / 2 - 10);
      put(W, new THREE.BoxGeometry(tw, th, tw), tx, kb + th / 2, K.z + 8, 0);
      for (const cx of [-1, 1]) put(W, new THREE.BoxGeometry(9, th, 9), tx + cx * tw * 0.5, kb + th / 2, K.z + 8 + tw * 0.5, 1);
      put(W, new THREE.CylinderGeometry(tw * 0.42, tw * 0.46, 64, 8), tx, kb + th + 32, K.z + 8, 1);
      put(R, new THREE.ConeGeometry(tw * 0.42, 230, 8), tx, kb + th + 64 + 115, K.z + 8, 2);
      for (const cx of [-1, 1]) for (const cz of [-1, 1]) put(R, new THREE.ConeGeometry(5, 54, 6), tx + cx * tw * 0.45, kb + th + 26, K.z + 8 + cz * tw * 0.45, 2);
    }
  }

  // ---------- 前面一道低一些的拱桥 ----------
  {
    const lz = K.z + 230, base = moundH(K.x, lz) - 60;
    const geo = new THREE.ExtrudeGeometry(archShape(260, 210, 96, 36, 86), { depth: 56, bevelEnabled: false, curveSegments: 30 });
    geo.translate(0, 0, -28);
    put(W, geo, K.x + 12, base, lz, 0);
    for (let x = -120; x <= 120; x += 12) put(R, new THREE.ConeGeometry(3, 16, 6), K.x + 12 + x, base + 218, lz + 24, 2);
  }

  // ---------- 圆鼓楼 ----------
  const drum = (x, z, r, h, opts = {}) => {
    const base = moundH(x, z) - 12;
    put(W, new THREE.CylinderGeometry(r, r * 1.06, h, 44), x, base + h / 2, z, 1);
    const ribs = Math.round((Math.PI * 2 * r) / 8);
    for (let k = 0; k < ribs; k++) { const a = (k / ribs) * Math.PI * 2; put(W, new THREE.BoxGeometry(2.4, h, 2.4), x + Math.cos(a) * (r + 0.7), base + h / 2, z + Math.sin(a) * (r + 0.7), 1, -a); }
    put(R, new THREE.CylinderGeometry(r * 1.15, r, r * 0.22, 44), x, base + h + r * 0.11, z, 1);
    put(W, new THREE.CylinderGeometry(r * 1.15, r * 1.15, r * 0.26, 44, 1, true), x, base + h + r * 0.35, z, 1);
    const nm = Math.round((Math.PI * 2 * r * 1.15) / 5);
    for (let k = 0; k < nm; k++) { const a = (k / nm) * Math.PI * 2; put(R, new THREE.BoxGeometry(2.6, r * 0.16, 2), x + Math.cos(a) * r * 1.13, base + h + r * 0.56, z + Math.sin(a) * r * 1.13, 1, -a); }
    let top = base + h + r * 0.46;
    if (opts.inner !== false) { const ih = r * 0.75; put(W, new THREE.CylinderGeometry(r * 0.8, r * 0.8, ih, 40), x, top + ih / 2, z, 1); top += ih; }
    const dh = opts.domeH ?? 0.95;
    put(R, new THREE.SphereGeometry(r * 0.82, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2), x, top, z, 2, 0, [1, dh, 1]);
    if (opts.lantern) {
      put(R, new THREE.CylinderGeometry(r * 0.12, r * 0.12, r * 0.3, 10), x, top + r * 0.82 * dh + r * 0.15, z, 2);
      put(R, new THREE.ConeGeometry(r * 0.13, r * 0.7, 10), x, top + r * 0.82 * dh + r * 0.65, z, 2);
    }
  };
  drum(K.x - 250, K.z + 90, 64, 400, { lantern: true });
  drum(K.x + 240, K.z + 150, 26, 200, { lantern: true, domeH: 1.2 });
  drum(K.x - 360, K.z + 190, 22, 150, { lantern: true, domeH: 1.25 });
  drum(K.x + 85, K.z + 310, 22, 115, { lantern: true, domeH: 1.1 });
  drum(K.x - 135, K.z + 300, 19, 130, { lantern: true, domeH: 1.2 });
  drum(K.x - 265, K.z + 340, 15, 75, { lantern: true, domeH: 1.3 });
  drum(K.x + 175, K.z + 350, 13, 62, { lantern: true, domeH: 1.3 });
  drum(K.x - 40, K.z + 420, 12, 50, { domeH: 1.2 });

  // ---------- 尖塔 ----------
  const spire = (x, z, H, w) => {
    let y = moundH(x, z) - 8;
    const h1 = H * 0.42;
    put(W, new THREE.BoxGeometry(w, h1, w), x, y + h1 / 2, z, 1);
    for (const cx of [-1, 1]) for (const cz of [-1, 1]) put(W, new THREE.BoxGeometry(w * 0.2, h1, w * 0.2), x + cx * w * 0.5, y + h1 / 2, z + cz * w * 0.5, 1);
    y += h1;
    put(W, new THREE.BoxGeometry(w * 1.18, w * 0.1, w * 1.18), x, y + w * 0.05, z, 1); y += w * 0.1;
    for (const cx of [-1, 1]) for (const cz of [-1, 1]) put(R, new THREE.ConeGeometry(w * 0.09, H * 0.11, 6), x + cx * w * 0.48, y + H * 0.055, z + cz * w * 0.48, 2);
    const h2 = H * 0.13;
    put(W, new THREE.CylinderGeometry(w * 0.4, w * 0.42, h2, 8), x, y + h2 / 2, z, 1); y += h2;
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; put(R, new THREE.ConeGeometry(w * 0.05, H * 0.065, 5), x + Math.cos(a) * w * 0.42, y + H * 0.032, z + Math.sin(a) * w * 0.42, 2); }
    const h3 = H * 0.07;
    put(W, new THREE.CylinderGeometry(w * 0.3, w * 0.32, h3, 8), x, y + h3 / 2, z, 1); y += h3;
    put(R, new THREE.ConeGeometry(w * 0.3, H * 0.38, 8), x, y + H * 0.19, z, 2);
    // 尖顶上的小凸起（卷叶饰）
    for (let k = 1; k < 7; k++) { const yy = y + H * 0.38 * (k / 8); const rr = w * 0.3 * (1 - k / 8); for (let q = 0; q < 4; q++) { const a = q * Math.PI / 2 + k; put(R, new THREE.BoxGeometry(w * 0.06, w * 0.08, w * 0.06), x + Math.cos(a) * rr, yy, z + Math.sin(a) * rr, 2); } }
  };
  spire(K.x - 345, K.z + 40, 820, 48);
  spire(K.x - 205, K.z + 20, 760, 40);
  spire(K.x - 280, K.z + 210, 480, 30);
  spire(K.x + 215, K.z + 50, 520, 32);
  spire(K.x + 25, K.z - 300, 640, 38);
  spire(K.x - 420, K.z + 265, 320, 22);
  spire(K.x + 150, K.z + 265, 300, 20);
  spire(K.x - 70, K.z + 380, 200, 15);
  spire(K.x - 180, K.z - 150, 440, 28);
  spire(K.x - 450, K.z + 60, 280, 20);
  spire(K.x + 300, K.z + 230, 240, 17);
  spire(K.x - 150, K.z + 160, 380, 24);
  spire(K.x + 95, K.z + 180, 260, 18);
  spire(K.x - 390, K.z + 380, 180, 14);
  spire(K.x + 40, K.z + 470, 140, 11);

  // ---------- 层层的内城墙 ----------
  for (const [rr, hh] of [[470, 18], [370, 22], [270, 24], [180, 26]]) {
    let prev = null;
    for (let a = -Math.PI; a <= Math.PI + 1e-6; a += 5 / rr) {
      const x = K.x + Math.sin(a) * rr, z = K.z + Math.cos(a) * rr * 0.87;
      if (Math.cos(a) < -0.3) { prev = null; continue; }
      const top = moundH(K.x + Math.sin(a) * (rr - 6), K.z + Math.cos(a) * (rr - 6) * 0.87) + 8;
      const base = moundH(K.x + Math.sin(a) * (rr + 8), K.z + Math.cos(a) * (rr + 8) * 0.87) - 6;
      if (prev) {
        const len = Math.hypot(x - prev.x, z - prev.z) + 0.3;
        const H = Math.max(hh, top - base);
        const yaw = Math.atan2(x - prev.x, z - prev.z) - Math.PI / 2;
        put(W, new THREE.BoxGeometry(len, H, 5), (x + prev.x) / 2, base + H / 2, (z + prev.z) / 2, 1, yaw);
        put(R, new THREE.BoxGeometry(1.8, 2.4, 1.2), (x + prev.x) / 2 + Math.sin(a) * 2, base + H + 1.2, (z + prev.z) / 2 + Math.cos(a) * 2, 1, yaw);
      }
      prev = { x, z };
      if (rnd() < 0.035) {
        const tr = 6 + rnd() * 4, th = top - base + 16;
        put(W, new THREE.CylinderGeometry(tr, tr * 1.05, th, 20), x, base + th / 2, z, 1);
        put(R, new THREE.SphereGeometry(tr, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2), x, base + th, z, 2, 0, [1, 1.3, 1]);
      }
    }
  }

  const whiteMat = castleMaterial('#dcdcea', '#4a58e0', -1);
  const roofMat = castleMaterial('#e4e4f0', '#4a58e0', -1);
  const wGeo = mergeGeometries(W); wGeo.computeVertexNormals();
  const rGeo = mergeGeometries(R); rGeo.computeVertexNormals();
  for (const m of [new THREE.Mesh(wGeo, whiteMat), new THREE.Mesh(rGeo, roofMat)]) { m.castShadow = m.receiveShadow = true; group.add(m); }

  // ---------- 山城：几千栋小房子、圆顶、小塔 ----------
  const boxes = [], domes = [], cones = [], towers = [];
  for (let i = 0; i < houses; i++) {
    const a = rnd() * Math.PI * 2;
    const d = R0 * Math.sqrt(rnd()) * 0.98;
    const x = K.x + Math.sin(a) * d, z = K.z + Math.cos(a) * d * 0.87;
    if (Math.cos(a) < -0.45 && d > 140) continue;   // 主堡后面（看不见）少放
    if (Math.abs(x - K.x) < 190 && Math.abs(z - K.z) < 70) continue;
    const base = moundH(x, z);
    const c = 1 - d / R0;
    const w = 7 + rnd() * 14 + c * 10, dp = 7 + rnd() * 14 + c * 10;
    const h = 10 + rnd() * 20 + c * 40 * rnd();
    const yaw = rnd() < 0.6 ? Math.atan2(x - K.x, z - K.z) + (rnd() - 0.5) * 0.4 : rnd() * Math.PI;
    boxes.push({ x, y: base + h / 2 - 6, z, sx: w, sy: h + 12, sz: dp, yaw });
    let top = base + h;
    if (rnd() < 0.45) {
      // 叠一层收进去的楼（层层叠叠的宫殿感）
      const h2 = 6 + rnd() * 14;
      boxes.push({ x: x + (rnd() - 0.5) * w * 0.2, y: top + h2 / 2, z: z + (rnd() - 0.5) * dp * 0.2, sx: w * (0.5 + rnd() * 0.25), sy: h2, sz: dp * (0.5 + rnd() * 0.25), yaw });
      top += h2;
    }
    const roll = rnd();
    if (roll < 0.42) { const rr = Math.min(w, dp) * 0.44; domes.push({ x, y: top, z, sx: rr, sy: rr * (0.9 + rnd() * 0.6), sz: rr }); }
    else if (roll < 0.62) { const rr = Math.max(w, dp) * 0.62; cones.push({ x, y: top + rr * 0.35, z, sx: rr, sy: rr * 0.75, sz: rr, yaw: yaw + Math.PI / 4 }); }
    if (rnd() < 0.16) {
      const tr = 2.2 + rnd() * 3.4, th = 20 + rnd() * 50 + c * 60;
      towers.push({ x: x + (rnd() - 0.5) * w * 0.5, y: base + th / 2, z: z + (rnd() - 0.5) * dp * 0.5, sx: tr, sy: th, sz: tr });
      cones.push({ x: towers[towers.length - 1].x, y: base + th + tr * 2, z: towers[towers.length - 1].z, sx: tr * 1.1, sy: tr * 4, sz: tr * 1.1, yaw: 0 });
    }
  }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
  const fill = (geo, kind, list) => {
    const m = castleMaterial('#e0e0ec', '#4a58e0', kind);
    const im = new THREE.InstancedMesh(geo, m, list.length);
    list.forEach((b, i) => {
      q.setFromAxisAngle(UP, b.yaw || 0);
      m4.compose(p.set(b.x, b.y, b.z), q, s.set(b.sx, b.sy, b.sz));
      im.setMatrixAt(i, m4);
      const v = 0.8 + rnd() * 0.2;
      col.setRGB(v * 0.97, v * 0.97, v);
      im.setColorAt(i, col);
    });
    im.frustumCulled = false;
    im.castShadow = im.receiveShadow = true;
    group.add(im);
  };
  fill(new THREE.BoxGeometry(1, 1, 1), 3, boxes);
  fill(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), 2, domes);
  fill(new THREE.ConeGeometry(1, 1, 4), 2, cones);
  fill(new THREE.CylinderGeometry(1, 1.05, 1, 12), 1, towers);
  // 山城下面的台地（填住房子之间的空隙）
  const mound = new THREE.Mesh(new THREE.ConeGeometry(R0 * 1.0, 392, 64, 8, true), castleMaterial('#a9abc6', '#5866e0', 2));
  mound.geometry.setAttribute('kind', new THREE.Float32BufferAttribute(new Float32Array(mound.geometry.attributes.position.count).fill(2), 1));
  mound.scale.set(1, 1, 0.87);
  mound.receiveShadow = true;
  mound.position.set(K.x, heightAt(K.x, K.z) + 196 - 14, K.z);
  group.add(mound);
  // 整座城按比例缩小（以城下地面为中心）：设计时按原尺寸摆，放到画面里是这个大小
  const S = 0.55, gy = heightAt(K.x, K.z);
  group.scale.setScalar(S);
  group.position.set(K.x * (1 - S), gy * (1 - S), K.z * (1 - S));
  return group;
}
