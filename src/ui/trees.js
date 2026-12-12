// 路边的树：全部用代码认真建，不用方块和球拼。
// 阔叶树（春夏秋）：有弯的主干和根部隆起，五六根主枝分叉出小枝，枝头挂着十来团叶簇；
//   每团叶簇是几十张画着一簇小叶子的透明叶片，法线按叶团的球面朝外（整棵树明暗像一团体积），背光的叶子透一点光。
// 冷杉（冬天）：笔直的主干，一圈圈往下垂的针叶枝片，顶上压着雪。
// 风：整棵树随阵风慢慢摆，叶片自己再抖；和草、雪用同一股风。
// 由 roadScene3d.js 调用；THREE、BGU、bendify 从外面传进来。

function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// 叶片贴图：一簇小叶子（白色带明暗，颜色由材质给），透明底
function paintLeaves(kind) {
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d');
  const r = rng(kind === 'needle' ? 5 : 3);
  if (kind === 'needle') {
    // 针叶枝片：一根中脉，两边斜着排满细针
    g.translate(S / 2, S * 0.95);
    for (let k = 0; k < 3; k++) {
      g.save(); g.rotate((k - 1) * 0.38);
      g.strokeStyle = 'rgba(120,120,120,1)'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -S * 0.85); g.stroke();
      for (let t = 0.08; t < 0.95; t += 0.022) {
        const y = -S * 0.85 * t, len = S * (0.2 * (1 - t) + 0.05);
        for (const sd of [-1, 1]) {
          const v = 150 + r() * 105;
          g.strokeStyle = `rgba(${v},${v},${v},1)`; g.lineWidth = 2.2;
          g.beginPath(); g.moveTo(0, y); g.lineTo(sd * len, y + len * 0.55); g.stroke();
        }
      }
      g.restore();
    }
  } else {
    // 一簇阔叶：几十片椭圆叶子，朝外散开，叶面有明暗
    for (let i = 0; i < 46; i++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * S * 0.36;
      const x = S / 2 + Math.cos(a) * d, y = S / 2 + Math.sin(a) * d;
      const L = S * (0.07 + r() * 0.05);
      g.save(); g.translate(x, y); g.rotate(a + (r() - 0.5) * 1.2);
      const v = 120 + r() * 135;
      const gr = g.createLinearGradient(-L, 0, L, 0);
      gr.addColorStop(0, `rgb(${v * 0.75},${v * 0.75},${v * 0.75})`); gr.addColorStop(1, `rgb(${v},${v},${v})`);
      g.fillStyle = gr;
      g.beginPath(); g.ellipse(0, 0, L, L * 0.42, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = `rgba(${v * 0.6},${v * 0.6},${v * 0.6},0.8)`; g.lineWidth = 1;
      g.beginPath(); g.moveTo(-L * 0.9, 0); g.lineTo(L * 0.9, 0); g.stroke();
      g.restore();
    }
  }
  return c;
}

export function createTreeKit(THREE, { BGU, bendify, small, groundGLSL, groundUniforms }) {
  const r = rng(17);
  // ---------- 树干和枝：一节节锥管，沿一条弯曲的路径 ----------
  function limb(parts, p0, dir, len, r0, r1, segs = 5, sides = 7, droop = 0) {
    const pts = [];
    const p = p0.clone(), d = dir.clone().normalize();
    for (let i = 0; i <= segs; i++) {
      pts.push(p.clone());
      d.y -= droop / segs; d.x += (r() - 0.5) * 0.18; d.z += (r() - 0.5) * 0.18; d.normalize();
      p.addScaledVector(d, len / segs);
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const tube = new THREE.TubeGeometry(curve, segs * 2, 1, sides, false);
    // 半径从粗到细
    const pos = tube.attributes.position, nrm = tube.attributes.normal;
    const ring = sides + 1;
    for (let i = 0; i <= segs * 2; i++) {
      const t = i / (segs * 2), rad = r0 + (r1 - r0) * t;
      const c = curve.getPointAt(t);
      for (let k = 0; k < ring; k++) {
        const vi = i * ring + k;
        pos.setXYZ(vi, c.x + nrm.getX(vi) * rad, c.y + nrm.getY(vi) * rad, c.z + nrm.getZ(vi) * rad);
      }
    }
    tube.deleteAttribute('uv');
    parts.push(tube.toNonIndexed());
    return { end: pts[pts.length - 1], dir: d, curve };
  }

  // ---------- 叶簇：一团几十张叶片，法线按球面朝外 ----------
  function cluster(parts, c, rad, n, card) {
    for (let i = 0; i < n; i++) {
      const u = r() * 2 - 1, th = r() * Math.PI * 2, rr = Math.cbrt(r()) * rad;
      const s = Math.sqrt(1 - u * u);
      const off = new THREE.Vector3(s * Math.cos(th), u * 0.8, s * Math.sin(th));
      const pos = c.clone().addScaledVector(off, rr);
      const q = new THREE.PlaneGeometry(card, card);
      q.rotateX(r() * Math.PI); q.rotateY(r() * Math.PI * 2); q.rotateZ((r() - 0.5) * 1.2);
      q.translate(pos.x, pos.y, pos.z);
      // 法线：从叶团中心指出去（整团像一个有体积的球）
      const nn = new Float32Array(12), outward = off.lengthSq() > 1e-6 ? off.clone().normalize() : new THREE.Vector3(0, 1, 0);
      for (let k = 0; k < 4; k++) { nn[k * 3] = outward.x; nn[k * 3 + 1] = outward.y; nn[k * 3 + 2] = outward.z; }
      q.setAttribute('normal', new THREE.BufferAttribute(nn, 3));
      // 每片叶子一个随机数（抖动的相位、明暗）
      const lv = r(); q.setAttribute('aLeaf', new THREE.Float32BufferAttribute([lv, lv, lv, lv], 1));
      parts.push(q.toNonIndexed());
    }
  }

  // 阔叶树
  function broadleaf() {
    const wood = [], leaves = [];
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    const trunk = limb(wood, V(0, -0.3, 0), V(0.05, 1, 0.02), 3.4, 0.3, 0.17, 6, 9);
    // 根部隆起：几条短粗的根
    for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2 + r(); limb(wood, V(0, 0.35, 0), V(Math.cos(a), -0.55, Math.sin(a)), 0.7, 0.16, 0.05, 2, 5); }
    const tops = [];
    const nMain = 6;
    for (let k = 0; k < nMain; k++) {
      const a = (k / nMain) * Math.PI * 2 + r() * 0.6;
      const t = 0.62 + r() * 0.3;
      const base = trunk.curve.getPointAt(t);
      const up = 0.9 + r() * 0.7;
      const b = limb(wood, base, V(Math.cos(a), up, Math.sin(a)), 2.0 + r() * 1.1, 0.12, 0.045, 4, 6, 0.15);
      tops.push(b.end);
      for (let j = 0; j < 2; j++) {
        const bp = b.curve.getPointAt(0.45 + r() * 0.4);
        const a2 = a + (r() - 0.5) * 1.6;
        const sb = limb(wood, bp, V(Math.cos(a2), 0.7 + r() * 0.6, Math.sin(a2)), 1.0 + r() * 0.7, 0.045, 0.02, 3, 5, 0.1);
        tops.push(sb.end);
      }
    }
    tops.push(trunk.end.clone().add(V(0, 0.6, 0)));
    // 叶簇：枝头一团团，中间再补几团把树冠撑满
    const crownC = V(0, 5.3, 0);
    for (const tp of tops) cluster(leaves, tp, 0.95 + r() * 0.45, small ? 16 : 26, 0.95);
    for (let k = 0; k < 7; k++) {
      const a = r() * Math.PI * 2, d = r() * 1.3;
      cluster(leaves, crownC.clone().add(V(Math.cos(a) * d, (r() - 0.3) * 1.6, Math.sin(a) * d)), 1.1, small ? 14 : 22, 1.0);
    }
    return { wood, leaves, crown: crownC, crownR: 2.9 };
  }

  // 冷杉
  function spruce() {
    const wood = [], leaves = [];
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    limb(wood, V(0, -0.2, 0), V(0, 1, 0), 9.2, 0.24, 0.03, 6, 8);
    const tiers = 14;
    for (let i = 0; i < tiers; i++) {
      const t = i / tiers, y = 1.2 + t * 7.6, reach = 2.5 * (1 - t) + 0.35;
      const n = Math.max(4, Math.round(9 * (1 - t) + 4));
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2 + i * 0.7 + r() * 0.3;
        // 一片往外伸、末梢往下垂的针叶枝：用两张交叉的长叶片
        const len = reach * (0.8 + r() * 0.4);
        for (let c2 = 0; c2 < 2; c2++) {
          const q = new THREE.PlaneGeometry(len * 0.75, len);
          q.translate(0, len / 2, 0);
          q.rotateX(-Math.PI / 2 + 0.35 + r() * 0.2);          // 平伸、末梢略下垂
          if (c2) q.rotateZ(Math.PI / 2 * 0.6);
          q.rotateY(-a + Math.PI / 2);
          q.translate(0, y, 0);
          const nn = new Float32Array(12);
          const out = V(Math.cos(a) * 0.8, 0.55, Math.sin(a) * 0.8).normalize();
          for (let m = 0; m < 4; m++) { nn[m * 3] = out.x; nn[m * 3 + 1] = out.y; nn[m * 3 + 2] = out.z; }
          q.setAttribute('normal', new THREE.BufferAttribute(nn, 3));
          const lv = r(); q.setAttribute('aLeaf', new THREE.Float32BufferAttribute([lv, lv, lv, lv], 1));
          leaves.push(q.toNonIndexed());
        }
      }
    }
    return { wood, leaves, crown: V(0, 4.5, 0), crownR: 2.6 };
  }

  const merge = (list) => { const g = BGU.mergeGeometries(list.map((x) => { for (const k of Object.keys(x.attributes)) if (!['position', 'normal', 'uv', 'aLeaf'].includes(k)) x.deleteAttribute(k); return x; })); return g; };
  const bl = broadleaf(), sp = spruce();
  const woodBroad = merge(bl.wood); woodBroad.computeVertexNormals();
  const woodSpruce = merge(sp.wood); woodSpruce.computeVertexNormals();
  const leafBroad = merge(bl.leaves), leafSpruce = merge(sp.leaves);

  const texBroad = new THREE.CanvasTexture(paintLeaves('broad')); texBroad.colorSpace = THREE.SRGBColorSpace;
  const texNeedle = new THREE.CanvasTexture(paintLeaves('needle')); texNeedle.colorSpace = THREE.SRGBColorSpace;
  for (const t of [texBroad, texNeedle]) { t.generateMipmaps = true; t.anisotropy = 4; }

  // 共用的风：整棵树按高度弯，叶片自己抖
  const U = {
    uTime: { value: 0 }, uWind: { value: 0.8 }, uWindDir: { value: new THREE.Vector2(-0.62, 0.78).normalize() },
    uLeafA: { value: new THREE.Color('#2f6a1e') }, uLeafB: { value: new THREE.Color('#8cc03c') }, uSnow: { value: 0 },
  };
  const SWAY = `
    float wPh = dot(instanceMatrix[3].xz, vec2(0.13, 0.21));
    float wG = 0.55 + 0.45 * sin(uTime * 0.9 + wPh) * sin(uTime * 0.37 + wPh * 1.7);
    float wH = max(0.0, transformed.y) / 8.0;
    vec2 wOff = uWindDir * uWind * wG * wH * wH * 0.55;
    transformed.x += wOff.x; transformed.z += wOff.y;
    #ifdef IS_LEAF
      transformed += normal * sin(uTime * (6.0 + aLeaf * 5.0) + aLeaf * 30.0 + wPh) * 0.05 * uWind * (0.4 + wG);
    #endif
    transformed.y += gdH(instanceMatrix[3].x, instanceMatrix[3].z) / max(length(instanceMatrix[1].xyz), 0.01);
  `;
  function patch(mat, leaf, key) {
    const prev = mat.onBeforeCompile;
    mat.onBeforeCompile = (sh, rr) => {
      prev?.(sh, rr);
      Object.assign(sh.uniforms, U, groundUniforms);
      sh.vertexShader = groundGLSL + (leaf ? '#define IS_LEAF\nattribute float aLeaf; varying float vLeaf; varying vec3 vLN;\n' : '') + 'uniform float uTime, uWind; uniform vec2 uWindDir;\n' + sh.vertexShader
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + SWAY + (leaf ? '\nvLeaf = aLeaf; vLN = normal;' : ''));
      if (leaf && sh.fragmentShader.includes('#include <color_fragment>')) {
        sh.fragmentShader = 'varying float vLeaf; varying vec3 vLN; uniform vec3 uLeafA, uLeafB; uniform float uSnow;\n' + sh.fragmentShader
          .replace('#include <color_fragment>', `#include <color_fragment>
            // 叶色：暗绿到亮黄绿，按每片叶子的随机数和朝上的程度变
            float up = clamp(vLN.y * 0.5 + 0.5, 0.0, 1.0);
            vec3 lc = mix(uLeafA, uLeafB, clamp(up * 0.7 + vLeaf * 0.45 - 0.1, 0.0, 1.0));
            // 冬天：朝上的枝片压着雪
            lc = mix(lc, vec3(0.92, 0.94, 1.0), uSnow * smoothstep(0.55, 0.8, up + vLeaf * 0.15));
            diffuseColor.rgb *= lc;`)
          .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
            // 背光的叶子透一点光
            totalEmissiveRadiance += diffuseColor.rgb * 0.12 * (1.0 - uSnow);`);
      }
    };
    const pk = mat.customProgramCacheKey?.bind(mat);
    mat.customProgramCacheKey = () => (pk ? pk() : '') + '|' + key;
    return mat;
  }
  const leafMat = (tex) => patch(bendify(new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.45, side: THREE.DoubleSide, color: 0xffffff })), true, 'treeLeaf');
  const woodMat = () => patch(bendify(new THREE.MeshStandardMaterial({ color: '#4a3c30', roughness: 0.95 })), false, 'treeWood');
  const leafDepth = (tex) => patch(bendify(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.45 })), true, 'treeLeafDepth');
  const woodDepth = () => patch(bendify(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking })), false, 'treeWoodDepth');

  const kinds = {
    broad: { wood: woodBroad, leaf: leafBroad, tex: texBroad },
    spruce: { wood: woodSpruce, leaf: leafSpruce, tex: texNeedle },
  };
  // 季节的叶色
  const SEASON = {
    spring: ['#3f7a1e', '#a6d84a', 0], summer: ['#2a5a16', '#7fb032', 0], autumn: ['#8a3a12', '#f0a83a', 0], winter: ['#1d3e2c', '#3f6a44', 1],
  };
  return {
    kinds, U,
    woodMat, leafMat, leafDepth, woodDepth,
    setSeason(season) {
      const s = SEASON[season] || SEASON.summer;
      U.uLeafA.value.set(s[0]); U.uLeafB.value.set(s[1]); U.uSnow.value = s[2];
    },
    update(time, wind, windDir) { U.uTime.value = time; U.uWind.value = wind; if (windDir) U.uWindDir.value.copy(windDir); },
  };
}
