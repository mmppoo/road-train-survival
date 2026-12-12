// 骑手：带辐条和棕色外胎的自行车、白衣白裤、棕发；腿按曲柄转动用两节骨头算出膝盖位置（真的在蹬车）；
// 红披风是布料模拟（质点 + 距离约束），肩上两排钉死，其余受重力和迎面风吹，会翻卷、拍打。
import * as THREE from '/vendor/three/three.module.min.js';

const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, ...o });

export function createRider(scene, riderLayer) {
  const root = new THREE.Group();
  scene.add(root);
  const add = (mesh, parent = root) => { mesh.castShadow = true; mesh.layers.enable(riderLayer); parent.add(mesh); return mesh; };

  // ---------- 自行车 ----------
  const WR = 0.35, WB = 1.05;
  const tireM = mat('#b9803c', { roughness: 0.85 }), rimM = mat('#d9dde6', { metalness: 0.6, roughness: 0.35 });
  const frameM = mat('#7f9ed8', { metalness: 0.3, roughness: 0.4 }), darkM = mat('#2a2d35');
  const wheels = [];
  for (const z of [-WB / 2, WB / 2]) {
    const w = new THREE.Group(); w.position.set(0, WR, z); root.add(w);
    add(new THREE.Mesh(new THREE.TorusGeometry(WR - 0.02, 0.028, 8, 40).rotateY(Math.PI / 2), tireM), w);
    add(new THREE.Mesh(new THREE.TorusGeometry(WR - 0.05, 0.008, 6, 40).rotateY(Math.PI / 2), rimM), w);
    const spokes = new THREE.Group(); w.add(spokes);
    for (let k = 0; k < 18; k++) {
      const s = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0025, WR - 0.05, 3), rimM);
      s.position.set(0, Math.cos((k / 18) * Math.PI * 2) * (WR - 0.05) / 2, Math.sin((k / 18) * Math.PI * 2) * (WR - 0.05) / 2);
      s.rotation.x = (k / 18) * Math.PI * 2;
      add(s, spokes);
    }
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.08, 10).rotateZ(Math.PI / 2), rimM), w);
    wheels.push(w);
  }
  const tube = (a, b, r = 0.018, m = frameM) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
    const len = A.distanceTo(B);
    const t = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 8), m);
    t.position.copy(A).add(B).multiplyScalar(0.5);
    t.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
    return add(t);
  };
  const BB = [0, 0.33, 0.02], SEAT = [0, 0.86, 0.2], HEAD = [0, 0.86, -0.4], HB = [0, 1.02, -0.45];
  tube(BB, SEAT); tube(BB, HEAD); tube(SEAT, HEAD);
  tube(BB, [0.05, WR, WB / 2]); tube(BB, [-0.05, WR, WB / 2]); tube(SEAT, [0.05, WR, WB / 2], 0.012); tube(SEAT, [-0.05, WR, WB / 2], 0.012);
  tube(HEAD, [0.04, WR, -WB / 2]); tube(HEAD, [-0.04, WR, -WB / 2]); tube(HEAD, HB, 0.02, darkM);
  tube([-0.25, 1.02, -0.47], [0.25, 1.02, -0.47], 0.014, darkM);
  add(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, 0.26), darkM)).position.set(0, 0.9, 0.22);
  const crank = new THREE.Group(); crank.position.set(...BB); root.add(crank);
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.012, 20).rotateZ(Math.PI / 2), rimM), crank);

  // ---------- 人 ----------
  const shirtM = mat('#f2f1ec', { roughness: 0.85 }), pantM = mat('#e9ebf0', { roughness: 0.85 }), skinM = mat('#e2a77e', { roughness: 0.6 }), hairM = mat('#7a4a24', { roughness: 0.9 }), shoeM = mat('#5b3a22');
  const limb = (r, m) => { const g = new THREE.CapsuleGeometry(r, 1, 4, 10); g.translate(0, -0.5, 0); return add(new THREE.Mesh(g, m)); };
  const hip = new THREE.Vector3(0, 0.98, 0.18);
  const torso = new THREE.Group(); torso.position.copy(hip); torso.rotation.x = -0.62; root.add(torso);
  const chest = add(new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.42, 6, 14), shirtM), torso);
  chest.position.y = 0.3; chest.scale.set(1.05, 1, 0.75);
  const pelvis = add(new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 10), pantM)); pelvis.position.copy(hip); pelvis.scale.set(1.05, 0.8, 0.9);
  const neck = add(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.12, 10), skinM), torso); neck.position.y = 0.66;
  const head = add(new THREE.Mesh(new THREE.SphereGeometry(0.115, 18, 14), skinM), torso); head.position.set(0, 0.8, -0.02);
  const hair = add(new THREE.Mesh(new THREE.SphereGeometry(0.128, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.62), hairM), torso);
  hair.position.set(0, 0.82, 0.01); hair.rotation.x = 0.5;
  const legs = [], arms = [];
  for (const sx of [-1, 1]) {
    legs.push({ sx, th: limb(0.075, pantM), sh: limb(0.06, pantM), foot: add(new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.07, 0.24), shoeM)) });
    arms.push({ sx, up: limb(0.05, shirtM), lo: limb(0.042, skinM) });
  }

  // 两节骨头：已知根、末端，求关节（膝 / 肘），弯向 bendDir
  const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _k = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  function ik(root_, end, l1, l2, bendDir, out) {
    _a.copy(end).sub(root_); const d = Math.min(_a.length(), l1 + l2 - 1e-3); _a.normalize();
    const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), hgt = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    _b.copy(bendDir).sub(_c.copy(_a).multiplyScalar(bendDir.dot(_a))).normalize();
    return out.copy(root_).addScaledVector(_a, x).addScaledVector(_b, hgt);
  }
  function place(seg, from, to) {
    const len = from.distanceTo(to);
    seg.position.copy(from);
    seg.scale.set(1, len, 1);
    seg.quaternion.setFromUnitVectors(UP, _k.copy(from).sub(to).normalize());
  }

  // ---------- 披风（布料模拟，世界坐标里算） ----------
  const CW = 11, CH = 16, cw = 0.85, ch = 1.35;
  const N = CW * CH;
  const P = new Float32Array(N * 3), Q = new Float32Array(N * 3);
  const capeGeo = new THREE.PlaneGeometry(cw, ch, CW - 1, CH - 1);
  const capeMat = new THREE.MeshStandardMaterial({ color: '#e5441a', roughness: 0.78, side: THREE.DoubleSide });
  capeMat.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(0.32, 0.08, 0.02);');   // 布被太阳照透的红
  };
  const cape = new THREE.Mesh(capeGeo, capeMat);
  cape.castShadow = true; cape.frustumCulled = false; cape.layers.enable(riderLayer);
  scene.add(cape);
  const cons = [];
  const id = (i, j) => j * CW + i;
  for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) {
    if (i < CW - 1) cons.push(id(i, j), id(i + 1, j), cw / (CW - 1));
    if (j < CH - 1) cons.push(id(i, j), id(i, j + 1), ch / (CH - 1));
    if (i < CW - 2) cons.push(id(i, j), id(i + 2, j), 2 * cw / (CW - 1));
    if (j < CH - 2) cons.push(id(i, j), id(i, j + 2), 2 * ch / (CH - 1));
  }
  let capeInit = false;
  const anchorL = new THREE.Vector3(), anchorR = new THREE.Vector3(), tmp = new THREE.Vector3();

  let crankA = 0;
  const pedal = new THREE.Vector3(), hipW = new THREE.Vector3(), knee = new THREE.Vector3(), sh = new THREE.Vector3(), hand = new THREE.Vector3(), elbow = new THREE.Vector3();
  const bend = new THREE.Vector3();

  return {
    root,
    /** pos: 车的地面位置，heading: 朝向（弧度，0 = -z），lean: 侧倾，speed: 米/秒 */
    update(dt, t, pos, heading, lean, speed, wind) {
      root.position.copy(pos);
      root.rotation.set(0, heading, 0);
      root.rotateZ(lean);
      root.updateMatrixWorld(true);
      for (const w of wheels) w.rotation.x -= (speed / WR) * dt;
      crankA -= (speed / WR) * dt * 0.42;
      crank.rotation.x = crankA;
      // 腿
      for (const L of legs) {
        const a = crankA + (L.sx > 0 ? 0 : Math.PI);
        pedal.set(L.sx * 0.12, BB[1] + Math.sin(a) * -0.17, BB[2] + Math.cos(a) * 0.17);
        hipW.set(L.sx * 0.1, hip.y - 0.02, hip.z);
        ik(hipW, pedal, 0.46, 0.44, bend.set(0, 0.3, -1), knee);
        place(L.th, hipW, knee); place(L.sh, knee, pedal);
        L.foot.position.copy(pedal).add(tmp.set(0, -0.02, -0.04));
        L.foot.rotation.x = Math.sin(a) * 0.3;
      }
      // 手臂：肩膀到车把
      torso.updateMatrix();
      for (const A of arms) {
        sh.set(A.sx * 0.2, 0.5, 0).applyMatrix4(torso.matrix);
        hand.set(A.sx * 0.22, 1.02, -0.46);
        ik(sh, hand, 0.3, 0.3, bend.set(A.sx * 0.6, -0.4, 0.4), elbow);
        place(A.up, sh, elbow); place(A.lo, elbow, hand);
      }
      head.rotation.y = Math.sin(t * 0.7) * 0.15;

      // 披风：肩上的两排固定点（世界坐标）
      const sdt = Math.min(dt, 1 / 30) / 3;
      for (let step = 0; step < 3; step++) {
        for (let i = 0; i < CW; i++) {
          const u = i / (CW - 1) - 0.5;
          // 搭在两肩、背后一点
          tmp.set(u * 0.42, 0.62 - Math.abs(u) * 0.05, 0.1 + Math.abs(u) * 0.03).applyMatrix4(torso.matrix).applyMatrix4(root.matrixWorld);
          const k = id(i, 0) * 3;
          if (!capeInit) for (let j = 0; j < CH; j++) { const kk = id(i, j) * 3; P[kk] = Q[kk] = tmp.x; P[kk + 1] = Q[kk + 1] = tmp.y - j * ch / (CH - 1); P[kk + 2] = Q[kk + 2] = tmp.z + 0.01 * j; }
          P[k] = tmp.x; P[k + 1] = tmp.y; P[k + 2] = tmp.z; Q[k] = tmp.x; Q[k + 1] = tmp.y; Q[k + 2] = tmp.z;
        }
        capeInit = true;
        // 迎面风（相对空气的速度）+ 一阵阵的湍流
        for (let n = CW; n < N; n++) {
          const k = n * 3;
          const vx = P[k] - Q[k], vy = P[k + 1] - Q[k + 1], vz = P[k + 2] - Q[k + 2];
          Q[k] = P[k]; Q[k + 1] = P[k + 1]; Q[k + 2] = P[k + 2];
          const j = Math.floor(n / CW), i = n % CW;
          const turb = Math.sin(t * 9 + j * 0.7 + i * 0.4) * 0.5 + Math.sin(t * 15.3 + j * 1.3) * 0.3;
          const ax = wind.x * 6 + turb * 5 * (j / CH), ay = -9.8 + wind.y * 6 + Math.cos(t * 11 + j) * 4 * (j / CH), az = wind.z * 6 + turb * 2;
          const damp = 0.985;
          P[k] += vx * damp + ax * sdt * sdt; P[k + 1] += vy * damp + ay * sdt * sdt; P[k + 2] += vz * damp + az * sdt * sdt;
        }
        for (let it = 0; it < 6; it++) {
          for (let c = 0; c < cons.length; c += 3) {
            const a = cons[c] * 3, b = cons[c + 1] * 3, rest = cons[c + 2];
            const dx = P[b] - P[a], dy = P[b + 1] - P[a + 1], dz = P[b + 2] - P[a + 2];
            const d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
            const diff = (d - rest) / d * 0.5;
            const fa = cons[c] < CW ? 0 : 1, fb = cons[c + 1] < CW ? 0 : 1;
            const wa = fa / Math.max(1, fa + fb) * 2, wb = fb / Math.max(1, fa + fb) * 2;
            P[a] += dx * diff * wa; P[a + 1] += dy * diff * wa; P[a + 2] += dz * diff * wa;
            P[b] -= dx * diff * wb; P[b + 1] -= dy * diff * wb; P[b + 2] -= dz * diff * wb;
          }
        }
      }
      const cp = capeGeo.attributes.position;
      for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) { const n = id(i, j), k = n * 3; cp.setXYZ(n, P[k], P[k + 1], P[k + 2]); }
      cp.needsUpdate = true;
      capeGeo.computeVertexNormals();
    },
  };
}
