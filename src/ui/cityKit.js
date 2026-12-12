// 路边的楼：照复刻页面白城的做法，用几何体按真实尺寸一块块搭出细节（阳台、壁柱、线脚、檐口、窗台、屋顶设备），
// 不贴图片，只用干净的纯色；窗洞是深蓝紫、窗框浅色；朝上的面（阳台板、窗台、檐口、屋顶）冬天积雪；
// 朝太阳的面亮、背光面靠天光染成蓝紫；入夜少数窗亮灯。
// 每种楼型合并成一块几何体，用实例摆很多栋（手机上一种楼一次绘制）。
// 部件编号 aPart：0 墙面（画窗）、1 浅色线脚/窗框/阳台、2 深色（玻璃、阴影里的缝）、3 屋顶/设备、4 窗台（积雪）

export function createCityKit(THREE, { BGU, bendify }) {
  const parts = [];
  const box = (list, w, h, d, x, y, z, part, ry = 0) => {
    const g = new THREE.BoxGeometry(w, h, d);
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    g.deleteAttribute('uv');
    g.setAttribute('aPart', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(part), 1));
    list.push(g.toNonIndexed());
  };
  const cyl = (list, r, h, x, y, z, part, seg = 12) => {
    const g = new THREE.CylinderGeometry(r, r, h, seg);
    g.translate(x, y, z);
    g.deleteAttribute('uv');
    g.setAttribute('aPart', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(part), 1));
    list.push(g.toNonIndexed());
  };
  const merge = (list) => { const g = BGU.mergeGeometries(list); g.computeBoundingSphere(); return g; };
  const FL = 3.0;   // 层高

  // 屋顶设备：电梯机房、水箱（带支腿）、天线
  function roofKit(list, W, D, H, seed) {
    let s = seed;
    const r = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
    // 女儿墙
    box(list, W, 1.1, 0.3, 0, H + 0.55, D / 2 - 0.15, 1); box(list, W, 1.1, 0.3, 0, H + 0.55, -D / 2 + 0.15, 1);
    box(list, 0.3, 1.1, D, W / 2 - 0.15, H + 0.55, 0, 1); box(list, 0.3, 1.1, D, -W / 2 + 0.15, H + 0.55, 0, 1);
    box(list, W * 0.22, 3.2, D * 0.3, (r() - 0.5) * W * 0.4, H + 1.6, (r() - 0.5) * D * 0.2, 3);
    const tx = (r() - 0.5) * W * 0.5, tz = (r() - 0.5) * D * 0.4;
    cyl(list, 1.4, 2.2, tx, H + 3.4, tz, 3, 14);
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(list, 0.15, 2.3, 0.15, tx + a * 1.0, H + 1.15, tz + b * 1.0, 2);
    for (let k = 0; k < 2; k++) cyl(list, 0.05, 4 + r() * 4, (r() - 0.5) * W * 0.6, H + 3, (r() - 0.5) * D * 0.6, 2, 5);
  }

  // ---------- 板楼：长条住宅，每层每开间一个凸出的阳台 ----------
  const slab = [];
  {
    const W = 36, D = 13, H = 17 * FL, bay = 3.6;
    box(slab, W, H, D, 0, H / 2, 0, 0);
    box(slab, W + 0.4, 3.2, D + 0.4, 0, 1.6, 0, 2);                           // 底层：深色的一圈（底商、门洞）
    box(slab, W + 0.8, 0.35, D + 0.8, 0, 3.3, 0, 4);                          // 底层上面一道挑檐
    for (let f = 1; f < 17; f++) {
      const y = f * FL;
      for (let b = 0; b < W / bay - 0.5; b++) {
        const x = -W / 2 + bay * 0.5 + b * bay;
        for (const sz of [1, -1]) {
          const z = sz * (D / 2 + 0.6);
          box(slab, bay - 0.5, 0.16, 1.2, x, y + 0.08, z, 4);                    // 阳台板（顶面积雪）
          box(slab, bay - 0.5, 0.95, 0.08, x, y + 0.6, z + sz * 0.56, 1);        // 栏板
        }
      }
      box(slab, W + 0.2, 0.12, D + 0.2, 0, y, 0, 1);                            // 每层一道楼板线
    }
    // 山墙上的竖向分隔
    for (const sx of [1, -1]) box(slab, 0.4, H, 2.2, sx * (W / 2 + 0.2), H / 2, 0, 1);
    roofKit(slab, W, D, H, 11);
  }
  // ---------- 点式高层：竖向壁柱，每隔几层一道横线脚，顶上收进去 ----------
  const tower = [];
  {
    const W = 22, H = 28 * FL;
    box(tower, W, H, W, 0, H / 2, 0, 0);
    box(tower, W + 0.6, 4, W + 0.6, 0, 2, 0, 2);
    for (let k = 0; k < 7; k++) {
      const p = -W / 2 + 1 + k * (W - 2) / 6;
      for (const [nx, nz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
        const x = nz !== 0 ? p : nx * (W / 2 + 0.2), z = nz !== 0 ? nz * (W / 2 + 0.2) : p;
        box(tower, nz !== 0 ? 0.6 : 0.45, H - 4, nz !== 0 ? 0.45 : 0.6, x, (H - 4) / 2 + 4, z, 1);
      }
    }
    for (let f = 4; f <= 28; f += 4) box(tower, W + 1.0, 0.45, W + 1.0, 0, f * FL, 0, 4);
    // 顶部：收进去的两层 + 帽檐
    box(tower, W * 0.7, 2 * FL, W * 0.7, 0, H + FL, 0, 0);
    box(tower, W * 0.7 + 1.2, 0.5, W * 0.7 + 1.2, 0, H + 2 * FL + 0.25, 0, 4);
    roofKit(tower, W * 0.7, W * 0.7, H + 2 * FL + 0.5, 23);
  }
  // ---------- 办公楼：横向窗间墙一条条，上部退台 ----------
  const office = [];
  {
    const W = 30, D = 22, H1 = 16 * FL, H2 = 8 * FL;
    box(office, W, H1, D, 0, H1 / 2, 0, 2);                                   // 玻璃体（深色）
    for (let f = 1; f <= 16; f++) box(office, W + 0.5, 1.1, D + 0.5, 0, f * FL - 0.55, 0, 0);   // 窗间墙
    box(office, W + 1.2, 4.5, D + 1.2, 0, 2.25, 0, 1);                        // 大堂底座
    box(office, W * 0.72, H2, D * 0.72, 0, H1 + H2 / 2, 0, 2);
    for (let f = 1; f <= 8; f++) box(office, W * 0.72 + 0.5, 1.1, D * 0.72 + 0.5, 0, H1 + f * FL - 0.55, 0, 0);
    box(office, W + 0.8, 0.5, D + 0.8, 0, H1 + 0.25, 0, 4);
    for (const sx of [1, -1]) for (const sz of [1, -1]) box(office, 1.4, H1, 1.4, sx * W / 2, H1 / 2, sz * D / 2, 1);   // 四个角柱
    roofKit(office, W * 0.72, D * 0.72, H1 + H2, 37);
  }
  // ---------- 老砖楼：檐口带托石，窗上有窗楣、窗下有窗台 ----------
  const brick = [];
  {
    const W = 26, D = 16, H = 7 * 3.4;
    box(brick, W, H, D, 0, H / 2, 0, 0);
    box(brick, W + 0.3, 3.6, D + 0.3, 0, 1.8, 0, 1);                          // 石砌底层
    for (let f = 1; f < 7; f++) {
      const y = f * 3.4;
      for (let b = 0; b < 8; b++) {
        const x = -W / 2 + 1.6 + b * (W - 3.2) / 7;
        for (const sz of [1, -1]) {
          const z = sz * (D / 2 + 0.1);
          box(brick, 1.6, 0.14, 0.35, x, y + 0.75, z, 4);                      // 窗台
          box(brick, 1.7, 0.35, 0.25, x, y + 2.75, z, 1);                      // 窗楣
        }
      }
    }
    // 檐口和托石
    box(brick, W + 1.4, 0.6, D + 1.4, 0, H + 0.3, 0, 4);
    for (let k = 0; k < 14; k++) for (const sz of [1, -1]) box(brick, 0.35, 0.5, 0.6, -W / 2 + 0.9 + k * (W - 1.8) / 13, H - 0.25, sz * (D / 2 + 0.3), 1);
    box(brick, W + 0.6, 0.25, D + 0.6, 0, H * 0.5, 0, 1);
    for (const x of [-W * 0.3, W * 0.25]) box(brick, 1.2, 3, 1.2, x, H + 1.5, D * 0.2, 1);   // 烟囱
    roofKit(brick, W, D, H + 0.6, 41);
  }

  const geos = { slab: merge(slab), tower: merge(tower), office: merge(office), brick: merge(brick) };

  // ---------- 材质 ----------
  const U = { uDay: { value: 1 }, uSnow: { value: 1 }, uWinLit: { value: 0 }, uSun: { value: new THREE.Vector3(0.5, 0.62, 0.6).normalize() }, uSkyRef: { value: new THREE.Color('#9fb6f2') } };
  function material(kind) {
    const m = bendify(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, metalness: 0 }));
    const prev = m.onBeforeCompile;
    m.onBeforeCompile = (sh, r) => {
      prev(sh, r);
      Object.assign(sh.uniforms, U);
      sh.vertexShader = 'attribute float aPart; varying float vPart; varying vec3 vOP; varying vec3 vON; varying float vSeed;\n' + sh.vertexShader
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vPart = aPart; vOP = position; vON = normal;
          #ifdef USE_INSTANCING
            vSeed = fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898, 78.233))) * 43758.5453);
          #else
            vSeed = 0.0;
          #endif`);
      sh.fragmentShader = `varying float vPart; varying vec3 vOP; varying vec3 vON; varying float vSeed;
        uniform float uDay, uSnow, uWinLit; uniform vec3 uSun, uSkyRef;
        float cHash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
      ` + sh.fragmentShader
        .replace('#include <color_fragment>', `#include <color_fragment>
          vec3 base = diffuseColor.rgb;                       // 每栋楼自己的墙色（实例颜色）
          vec3 trim = mix(base, vec3(0.94, 0.93, 0.9), 0.6);
          vec3 deep = vec3(0.07, 0.09, 0.28);                 // 深蓝紫（玻璃、缝）
          vec3 roofC = vec3(0.46, 0.46, 0.5);
          vec3 col = base;
          float win = 0.0;
          vec2 cid = vec2(0.0);
          if (vPart < 0.5) {
            // 墙面上画窗：窗洞深蓝紫，四周一圈浅色窗框
            bool sideX = abs(vON.x) > 0.5;
            float up = abs(vON.y);
            float hz = sideX ? vOP.z : vOP.x;
            vec2 cs = vec2(${kind === 'office' ? '2.0' : kind === 'brick' ? '3.06' : '3.6'}, ${kind === 'brick' ? '3.4' : '3.0'});
            vec2 c = vec2(hz / cs.x, vOP.y / cs.y);
            vec2 f = fract(c); cid = floor(c);
            vec2 wx = ${kind === 'brick' ? 'vec2(0.3, 0.7)' : kind === 'office' ? 'vec2(0.0, 1.0)' : 'vec2(0.18, 0.82)'};
            vec2 wy = ${kind === 'brick' ? 'vec2(0.24, 0.8)' : kind === 'office' ? 'vec2(0.0, 1.0)' : 'vec2(0.3, 0.86)'};
            win = step(wx.x, f.x) * step(f.x, wx.y) * step(wy.x, f.y) * step(f.y, wy.y) * (1.0 - up) * step(3.5, vOP.y);
            float frame = step(wx.x - 0.04, f.x) * step(f.x, wx.y + 0.04) * step(wy.x - 0.04, f.y) * step(f.y, wy.y + 0.04) * (1.0 - win) * (1.0 - up) * step(3.5, vOP.y);
            ${kind === 'brick' ? `
            // 砖缝：一道道很淡的横线
            col *= 0.94 + 0.06 * step(0.12, fract(vOP.y / 0.09));` : ''}
            col = mix(col, trim, frame * 0.8);
            // 玻璃：深蓝紫，斜着看时映一点天色；有的窗帘拉着、有的窗碎了
            float rs = cHash(vec3(cid, vSeed * 7.0));
            vec3 glass = mix(deep, uSkyRef * 0.55, 0.25 + 0.35 * step(0.6, rs));
            glass = mix(glass, vec3(0.03, 0.03, 0.05), step(0.93, rs));
            col = mix(col, glass, win);
            // 墙脚脏一点、越往上越干净
            col *= mix(0.8, 1.0, smoothstep(0.0, 14.0, vOP.y));
          } else if (vPart < 1.5) col = trim;
          else if (vPart < 2.5) col = mix(deep, uSkyRef * 0.5, 0.2);
          else if (vPart < 3.5) col = roofC;
          else col = trim;
          // 朝上的面积雪（阳台板、窗台、檐口、屋顶、设备顶）
          float upN = smoothstep(0.6, 0.9, vON.y);
          col = mix(col, vec3(0.92, 0.94, 0.99), upN * uSnow * (vPart > 3.5 || vPart > 2.5 || vPart < 0.5 ? 1.0 : 0.7));
          diffuseColor.rgb = col;
          float lit = win * step(cHash(vec3(cid, vSeed * 3.0 + 1.0)), uWinLit);
          vec3 litCol = mix(vec3(1.0, 0.64, 0.32), vec3(1.0, 0.86, 0.62), cHash(vec3(cid, 9.0)));`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          // 照复刻白城：朝太阳的面亮白，背光面靠天光染成蓝紫
          vec3 cWN = normalize(inverseTransformDirection(normal, viewMatrix));
          totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.95, 0.88) * max(dot(cWN, uSun), 0.0) * 0.22 * uDay;
          totalEmissiveRadiance += litCol * lit * 1.3;`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
          roughnessFactor = mix(roughnessFactor, 0.15, win);`);
    };
    const pk = m.customProgramCacheKey?.bind(m);
    m.customProgramCacheKey = () => (pk ? pk() : '') + '|city_' + kind;
    return m;
  }
  // 墙色：几种干净的浅色（米白、浅灰、灰粉、浅灰蓝），老砖楼是砖红
  const PALETTE = {
    slab: ['#e6ddcc', '#d8d9dc', '#e2c9c0', '#c9d2de', '#ece6da'],
    tower: ['#dfe0e3', '#e8e1d2', '#cfd8e2', '#e4d6cc'],
    office: ['#c9cdd4', '#d6d2c8', '#bfc8d2'],
    brick: ['#a85a42', '#9a5040', '#b56b4c', '#8e4a3a'],
  };
  return { geos, material, U, PALETTE };
}
