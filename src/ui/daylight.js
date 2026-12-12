// 白天的公路：蓝天、大朵积云、地平线上巨大的白色方舟城，还有骑手身后飘着的红围巾。
// 全部用代码生成（云的贴图在画布上画，城堡用几何体拼），不依赖图片和模型文件。
// 由 roadScene3d.js 调用；dayAmt：0 = 深夜，1 = 正午。

// ---------- 五个战区的白天配色（键和夜间主题一样，按 dayAmt 和夜间颜色混合） ----------
export const DAY_ZONE = [
  // 照参考视频取色：天顶浓群青、地平线亮天蓝；环境光是很浓的蓝紫（阴影就是天空色），阳光是暖白
  { skyTop: '#2348d8', skyHorizon: '#7ba7f6', fog: '#93b4f2', fogDensity: 0.0016, hemiSky: '#6f86ea', hemiGround: '#9aa6d8', hemiIntensity: 1.7, moon: '#fff0d8', moonIntensity: 3.6, ground: '#eef2fb', lampColor: '#ffb066' },   // 冰封死城
  { skyTop: '#1f45d6', skyHorizon: '#78a8f6', fog: '#8fb3f2', fogDensity: 0.0014, hemiSky: '#6d88ee', hemiGround: '#8fa8dc', hemiIntensity: 1.75, moon: '#fff2e0', moonIntensity: 3.7, ground: '#cfe2f6', lampColor: '#cfe3ff' },   // 冰桥
  { skyTop: '#2a4fd2', skyHorizon: '#86b0ee', fog: '#9fbbe8', fogDensity: 0.0018, hemiSky: '#7488e0', hemiGround: '#8c9a70', hemiIntensity: 1.6, moon: '#fff0d0', moonIntensity: 3.5, ground: '#dfe6d0', lampColor: '#c6f26b' },  // 荒原
  { skyTop: '#3a40c0', skyHorizon: '#e2a6c0', fog: '#d6a2c2', fogDensity: 0.0024, hemiSky: '#8a7ae0', hemiGround: '#a07a98', hemiIntensity: 1.5, moon: '#ffe4d2', moonIntensity: 3.2, ground: '#ecdbe4', lampColor: '#ff6b6b' },  // 血雾区：天是紫的，地平线泛粉
  { skyTop: '#1a3fd6', skyHorizon: '#8cb6fa', fog: '#a0c0f6', fogDensity: 0.0012, hemiSky: '#6a86f0', hemiGround: '#a2b0e0', hemiIntensity: 1.8, moon: '#fff4e6', moonIntensity: 3.8, ground: '#f2f5fc', lampColor: '#ffd28a' },  // 方舟前线：最透亮
];
// 季节在白天的颜色（weight 越大越接近这一季）：春夏秋的地面是浓绿、金绿、琥珀，不是灰白
export const DAY_SEASON = {
  // 冬天（自己设计的）：太阳压得很低、颜色偏金，雪的受光面是暖桃色，背光面是透着天光的蓝紫；天更深更冷
  winter: { weight: 0.85, moon: '#ffd4a0', moonIntensity: 3.3, hemiSky: '#5f74e6', hemiIntensity: 1.55, skyTop: '#1838c8', skyHorizon: '#9ab6f2', ground: '#f4f0f6' },
  spring: { weight: 0.9, ground: '#4e9a26', hemiGround: '#5f8a3a', fog: '#9cbcf0' },
  summer: { weight: 0.9, ground: '#7fa22c', hemiGround: '#8a8a3a', skyHorizon: '#9cc0f6', moon: '#fff0c8', moonIntensity: 4.0 },
  autumn: { weight: 0.9, ground: '#b08436', hemiGround: '#9a7a4a', skyHorizon: '#a6c2f0' },
};

// ---------- 积云：在画布上一团一团画出来，顶亮底暗，边缘带一点笔触 ----------
function paintCloud(seed) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const g = c.getContext('2d');
  let s = seed * 9301 + 49297;
  const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  const base = 196;
  // 云团：底部平，越往中间越高
  const blobs = [];
  const n = 9 + Math.floor(rnd() * 6);
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n;
    const x = 40 + u * 432 + (rnd() - 0.5) * 30;
    const hump = Math.sin(u * Math.PI);
    const r = 34 + hump * (50 + rnd() * 34);
    blobs.push({ x, y: base - r * (0.45 + rnd() * 0.25) - hump * 26, r });
  }
  for (let i = 0; i < 7; i++) blobs.push({ x: 120 + rnd() * 270, y: base - 110 - rnd() * 40, r: 28 + rnd() * 34 });
  for (const b of blobs) {
    const gr = g.createRadialGradient(b.x, b.y, b.r * 0.15, b.x, b.y, b.r);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.72, 'rgba(255,255,255,0.96)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(b.x, b.y, b.r, 0, Math.PI * 2); g.fill();
  }
  // 平平的云底
  g.globalCompositeOperation = 'destination-out';
  const cut = g.createLinearGradient(0, base - 6, 0, base + 14);
  cut.addColorStop(0, 'rgba(0,0,0,0)'); cut.addColorStop(1, 'rgba(0,0,0,1)');
  g.fillStyle = cut; g.fillRect(0, base - 6, 512, 80);
  // 明暗：顶上暖白，底下带蓝灰的阴影
  g.globalCompositeOperation = 'source-atop';
  const sh = g.createLinearGradient(0, 40, 0, base + 4);
  sh.addColorStop(0, 'rgba(255,250,240,0)'); sh.addColorStop(0.55, 'rgba(170,186,214,0.35)'); sh.addColorStop(1, 'rgba(118,136,170,0.75)');
  g.fillStyle = sh; g.fillRect(0, 0, 512, 256);
  // 笔触：一些淡淡的亮斑和暗斑，让它像画出来的
  for (let i = 0; i < 70; i++) {
    const b = blobs[Math.floor(rnd() * blobs.length)];
    const x = b.x + (rnd() - 0.5) * b.r * 1.4, y = b.y + (rnd() - 0.6) * b.r;
    g.fillStyle = rnd() < 0.6 ? `rgba(255,255,255,${0.12 + rnd() * 0.2})` : `rgba(150,166,200,${0.08 + rnd() * 0.12})`;
    g.beginPath(); g.ellipse(x, y, 6 + rnd() * 16, 3 + rnd() * 8, rnd() * Math.PI, 0, Math.PI * 2); g.fill();
  }
  g.globalCompositeOperation = 'source-over';
  return c;
}

export function createDaylight(THREE, { scene, BGU }) {
  // ---------- 云 ----------
  const cloudTex = [1, 2, 3, 4].map((k) => { const t = new THREE.CanvasTexture(paintCloud(k)); t.colorSpace = THREE.SRGBColorSpace; return t; });
  const clouds = [];
  const CL_N = 16;
  for (let i = 0; i < CL_N; i++) {
    const m = new THREE.SpriteMaterial({ map: cloudTex[i % 4], transparent: true, depthWrite: false, fog: false, opacity: 0 });
    const sp = new THREE.Sprite(m);
    const front = i < 12;
    const az = front ? -1.5 + (i / 11) * 3.0 + (Math.random() - 0.5) * 0.18 : Math.PI + (Math.random() - 0.5) * 2;
    const w = 170 + Math.random() * 190;
    sp.scale.set(w, w * 0.5, 1);
    sp.renderOrder = -5;
    scene.add(sp);
    clouds.push({ sp, az, y: 52 + Math.random() * 120, r: 620 + Math.random() * 120, drift: 0.004 + Math.random() * 0.006 });
  }

  // ---------- 方舟城：地平线上的巨构（白石城墙、塔楼、拱门、尖顶，压在一座大山崖上） ----------
  const stone = new THREE.MeshStandardMaterial({ color: '#eef1f6', roughness: 0.9, metalness: 0, fog: false });
  const roof = new THREE.MeshStandardMaterial({ color: '#b9c8e0', roughness: 0.85, fog: false });
  const rock = new THREE.MeshStandardMaterial({ color: '#7c8799', roughness: 1, fog: false });
  const slit = new THREE.MeshBasicMaterial({ color: '#3c4a62', fog: false });
  const ark = new THREE.Group();
  const add = (geo, mat, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.y = ry; ark.add(m); return m; };
  {
    // 山崖：一块顶上削平的巨石
    const cg = new THREE.IcosahedronGeometry(1, 5);
    const p = cg.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      // 几层起伏叠在一起：大的山势 + 竖向的岩脊
      const n = 1 + 0.16 * Math.sin(x * 5.1 + z * 3.7) + 0.08 * Math.sin(y * 9.3 + x * 4.1) + 0.05 * Math.sin(Math.atan2(z, x) * 23) * (1 - Math.abs(y));
      p.setXYZ(i, x * n, Math.min(y, 0.55) * n, z * n);
    }
    cg.computeVertexNormals();
    add(cg, rock, 0, 10, 0, 150, 70, 110);
    // 城墙主体：一圈分层的白石台基
    add(new THREE.BoxGeometry(1, 1, 1), stone, 0, 56, 0, 170, 26, 120);
    add(new THREE.BoxGeometry(1, 1, 1), stone, -6, 80, -8, 120, 24, 84);
    add(new THREE.BoxGeometry(1, 1, 1), stone, -10, 101, -12, 74, 22, 54);
    // 正面的大拱门（一个半圆环 + 两侧门柱）
    const arch = add(new THREE.TorusGeometry(26, 6, 8, 24, Math.PI), stone, 6, 112, 30, 1, 1.25, 1);
    arch.rotation.y = 0;
    add(new THREE.BoxGeometry(12, 40, 12), stone, -20, 96, 30);
    add(new THREE.BoxGeometry(12, 40, 12), stone, 32, 96, 30);
    for (let i = -7; i <= 7; i++) for (let row = 0; row < 2; row++) add(new THREE.BoxGeometry(3.2, 7, 0.6), slit, i * 10.5, 50 + row * 24, 60.4);
    // 城垛：顶沿一排小方块
    for (let i = -8; i <= 8; i++) add(new THREE.BoxGeometry(5, 5, 5), stone, i * 10, 71.5, 60);
    // 塔楼和尖顶：高低错落
    const towers = [[-70, 40, 9, 70], [-48, 46, 7, 96], [-26, -20, 8, 120], [-2, -30, 10, 150], [24, -10, 7, 118], [48, 30, 8, 86], [72, 44, 9, 66], [-40, -40, 6, 104], [40, -38, 6, 110], [10, 14, 5, 132]];
    for (const [x, z, r, h] of towers) {
      add(new THREE.CylinderGeometry(r, r * 1.08, h, 14), stone, x, 43 + h / 2, z);
      add(new THREE.ConeGeometry(r * 1.25, r * 3.2, 14), roof, x, 43 + h + r * 1.6, z);
      // 塔身上一列列细长的窗缝（暗色），让它看得出有多高
      for (let q = 0; q < Math.floor(h / 16); q++) for (let wv = 0; wv < 3; wv++) {
        const aa = -0.9 + wv * 0.9;
        add(new THREE.BoxGeometry(r * 0.16, 4.2, 0.6), slit, x + Math.sin(aa) * r * 1.01, 50 + q * 16, z + Math.cos(aa) * r * 1.01, 1, 1, 1, aa);
      }
      for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; add(new THREE.BoxGeometry(r * 0.45, r * 0.55, r * 0.45), stone, x + Math.cos(a) * r, 43 + h + r * 0.1, z + Math.sin(a) * r); }
    }
    // 城墙：从城下斜着伸向公路这边，每隔一段一座圆塔（透视线把人的视线引向城门）
    const wallLen = 230, wa = 0.55;
    const S = { x: 70, z: 40 }, D = { x: Math.sin(wa), z: Math.cos(wa) };
    const wall = add(new THREE.BoxGeometry(14, 30, wallLen), stone, S.x + D.x * wallLen / 2, 15, S.z + D.z * wallLen / 2);
    wall.rotation.y = wa;
    for (let k = 0; k <= 8; k++) {
      const d = k * (wallLen / 8);
      const x = S.x + D.x * d, z = S.z + D.z * d;
      add(new THREE.CylinderGeometry(11, 12, 44, 14), stone, x, 22, z);
      add(new THREE.CylinderGeometry(13, 11, 6, 14), stone, x, 47, z);
      for (let q = 0; q < 6; q++) { const aa = q / 6 * Math.PI * 2; add(new THREE.BoxGeometry(4, 5, 4), stone, x + Math.cos(aa) * 12, 52, z + Math.sin(aa) * 12); }
    }
  }
  // 一百多块几何体按材质合并成三块：手机上一座城只多三次绘制
  if (BGU?.mergeGeometries) {
    ark.updateMatrixWorld(true);
    const byMat = new Map();
    for (const m of [...ark.children]) {
      const g2 = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
      g2.applyMatrix4(m.matrix);
      for (const k of Object.keys(g2.attributes)) if (k !== 'position' && k !== 'normal') g2.deleteAttribute(k);
      if (!byMat.has(m.material)) byMat.set(m.material, []);
      byMat.get(m.material).push(g2);
      ark.remove(m); m.geometry.dispose();
    }
    for (const [mat, list] of byMat) { const merged = BGU.mergeGeometries(list, false); if (merged) ark.add(new THREE.Mesh(merged, mat)); }
  }
  ark.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; o.frustumCulled = false; } });
  scene.add(ark);
  const stoneBase = new THREE.Color('#eef1f6'), roofBase = new THREE.Color('#b9c8e0'), rockBase = new THREE.Color('#7c8799'), slitBase = new THREE.Color('#3c4a62');
  const tmp = new THREE.Color();

  // ---------- 红围巾：两轮车骑手身后，随风飘 ----------
  const SEG = 16;
  const scarfGeo = new THREE.PlaneGeometry(0.16, 1, 1, SEG);
  const scarfMat = new THREE.MeshStandardMaterial({ color: '#b8231a', roughness: 0.8, side: THREE.DoubleSide });
  const scarf = new THREE.Mesh(scarfGeo, scarfMat);
  scarf.castShadow = true; scarf.frustumCulled = false; scarf.visible = false;
  scene.add(scarf);
  const sPos = scarfGeo.attributes.position;
  const sBase = Float32Array.from(sPos.array);

  return {
    scarf,
    /**
     * ctx: { camera, heading, time, dayAmt, tv(混合后的主题颜色), km, speedMs, rider: {x,y,z}|null, eerie }
     */
    update(ctx) {
      const { camera, heading, time, dayAmt, tv } = ctx;
      // 云：白天雪白，黄昏染成粉橙，夜里只剩暗灰的影子
      const dusk = Math.max(0, 1 - Math.abs(dayAmt - 0.45) / 0.3);
      for (const c of clouds) {
        c.az += c.drift * 0.016;
        const a = c.az - heading * 0.35;
        c.sp.position.set(camera.position.x + Math.sin(a) * c.r, c.y, camera.position.z - Math.cos(a) * c.r);
        tmp.setRGB(1, 1, 1).lerp(tv.skyHorizon, 0.12);
        if (dusk > 0) tmp.lerp(new THREE.Color(1.0, 0.72, 0.62), dusk * 0.6);
        tmp.multiplyScalar(0.25 + 0.75 * dayAmt);
        c.sp.material.color.copy(tmp);
        c.sp.material.opacity = (0.18 + 0.82 * dayAmt) * (1 - 0.6 * (ctx.overcast || 0));
        c.sp.visible = !ctx.noClouds;
      }
      // 方舟城：开得越远越近（0km 时在 900 米外，快到 1000km 时 360 米），始终在前方偏左
      const km = ctx.km || 0;
      const dist = 720 - Math.min(1, km / 1000) * 230;   // 最近也在近五百米外
      const a = -0.16 - heading * 0.5;   // 稍偏左，压在公路尽头的上方
      ark.position.set(camera.position.x + Math.sin(a) * dist, -6, camera.position.z - Math.cos(a) * dist);
      ark.rotation.y = -a + 0.35;
      const sc = 1.5 + Math.min(1, km / 1000) * 0.25;   // 巨大：城墙比楼群还高，人在它下面很小
      ark.scale.setScalar(sc);
      // 空气透视：越远越融进天色（夜里一起暗下去）
      const haze = Math.min(0.62, 0.22 + dist / 2000);
      stone.color.copy(stoneBase).lerp(tv.skyHorizon, haze);
      roof.color.copy(roofBase).lerp(tv.skyHorizon, haze * 0.9);
      rock.color.copy(rockBase).lerp(tv.skyHorizon, haze * 0.8);
      slit.color.copy(slitBase).lerp(tv.skyHorizon, haze * 0.7).multiplyScalar(0.35 + 0.65 * dayAmt);
      ark.visible = (ctx.visibleArk ?? true);
      // 围巾
      const r = ctx.rider;
      scarf.visible = !!r;
      if (r) {
        scarf.position.set(r.x, r.y, r.z);
        const sp = Math.min(1, (ctx.speedMs || 0) / 18);
        const len = 0.42 + sp * 0.5;
        for (let i = 0; i < sPos.count; i++) {
          const bx = sBase[i * 3], by = sBase[i * 3 + 1];
          const u = 0.5 - by;                                 // 0 = 系在脖子上，1 = 末梢
          const wave = Math.sin(time * (7 + sp * 8) - u * 7);
          // 车开得越快，围巾越平地往后飘；慢下来就垂下去
          const droop = (1 - sp) * 0.5 + 0.06;
          const tw = u * 1.6 + wave * 0.5;                    // 围巾在风里打着转：侧面、背面都看得见
          const w = bx * (1 - u * 0.3);
          // 侧风把它往一边吹开（从背后看是斜着飘出去的一条，不会挡住头）
          sPos.setXYZ(i, w * Math.cos(tw) + wave * 0.07 * u * (0.4 + sp) + u * len * 0.55, w * Math.sin(tw) - u * len * (0.26 + droop * u) + wave * 0.05 * u, /* 一直往下斜着飘，不会翘到头顶上 */ u * len * (0.45 + 0.4 * sp));
        }
        sPos.needsUpdate = true;
        scarfGeo.computeVertexNormals();
      }
    },
  };
}
