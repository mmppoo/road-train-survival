// 车内布局测试：所有车型 × 形态 × 改装件 × 挂车厢，家具不重叠、不出墙、不顶天花板、模型文件都在。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildLayout, PROP_INFO, SURFACES, hasInteriorFor, interiorRooms } from '../src/ui/interiorLayouts.js';
import { VEHICLE_CATALOG, TRAILER_CATALOG } from '../src/data/catalog.js?v=126';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

function footprint(p) {
  const [sx, , sz] = PROP_INFO[p.id].size;
  const q = Math.round((p.rot || 0) / (Math.PI / 2)) % 2 !== 0;
  const [fx, fz] = q ? [sz, sx] : [sx, sz];
  return { x0: p.x - fx / 2, x1: p.x + fx / 2, z0: p.z - fz / 2, z1: p.z + fz / 2 };
}

function allRuns() {
  const runs = [];
  for (const c of VEHICLE_CATALOG) {
    runs.push({ carId: c.id });
    for (const b of c.branches || []) {
      runs.push({ carId: c.id, evolved: true, evolvedBranch: b.id });
      runs.push({ carId: c.id, evolved: true, evolvedBranch: b.id, t3Unlocked: true });
      runs.push({ carId: c.id, evolved: true, evolvedBranch: b.id, t3Unlocked: true, installedUpgrades: ['heater', 'solar', 'turret', 'armor_plate'] });
    }
  }
  return runs;
}

test('家具尺寸表与模型文件一致，模型都在', () => {
  for (const [id, info] of Object.entries(PROP_INFO)) {
    const dir = path.join(ROOT, 'assets/models/props', id);
    assert.ok(fs.existsSync(path.join(dir, 'model.glb')), `${id} 缺模型`);
    const s = JSON.parse(fs.readFileSync(path.join(dir, 'size.json'), 'utf8'));
    for (const [k, v] of [['x', 0], ['y', 1], ['z', 2]]) {
      assert.ok(Math.abs(s[k] - info.size[v]) < 0.02, `${id} 尺寸 ${k} 表里 ${info.size[v]}，文件 ${s[k]}`);
    }
  }
  for (const sf of Object.values(SURFACES)) {
    assert.ok(fs.existsSync(path.join(ROOT, 'assets/textures/interior', sf.tex + '.jpg')), `缺贴图 ${sf.tex}`);
  }
});

test('两轮车没有车厢，其余车型都有', () => {
  for (const c of VEHICLE_CATALOG) {
    const has = hasInteriorFor({ carId: c.id });
    assert.equal(has, !['bicycle', 'ebike'].includes(c.id), c.id);
  }
});

test('所有形态：家具不重叠、不出墙、不顶天花板，镜头前有空', () => {
  for (const run of allRuns()) {
    const lay = buildLayout(run);
    if (!hasInteriorFor(run)) { assert.equal(lay, null); continue; }
    const tag = `${run.carId}/${run.evolvedBranch || '原厂'}${run.t3Unlocked ? '/T3' : ''}`;
    const { L, W, H } = lay.room;
    const boxes = lay.props.map(footprint);
    lay.props.forEach((p, i) => {
      const b = boxes[i];
      assert.ok(b.x0 >= -L / 2 - 1e-6 && b.x1 <= L / 2 + 1e-6 && b.z0 >= -W / 2 - 1e-6 && b.z1 <= W / 2 + 1e-6, `${tag} ${p.id} 出墙`);
      assert.ok(PROP_INFO[p.id].size[1] < H, `${tag} ${p.id} 顶到天花板`);
      for (let j = 0; j < i; j++) {
        const o = boxes[j];
        const ov = b.x0 < o.x1 - 1e-6 && b.x1 > o.x0 + 1e-6 && b.z0 < o.z1 - 1e-6 && b.z1 > o.z0 + 1e-6;
        assert.ok(!ov, `${tag} ${p.id} 与 ${lay.props[j].id} 重叠`);
      }
      // 镜头所在位置不压家具
      const c = lay.camera;
      if (PROP_INFO[p.id].size[1] < c.y - 0.25) return; // 矮家具在镜头下方，不挡
      assert.ok(!(c.x > b.x0 && c.x < b.x1 && c.z > b.z0 && c.z < b.z1), `${tag} 镜头在 ${p.id} 里面`);
    });
    assert.ok(lay.props.length >= 1, `${tag} 车厢是空的`);
    assert.ok(lay.windows.length >= 1 && lay.lamps.length >= 1, `${tag} 没灯或没窗`);
  }
});

test('车厢随等级变大、家具变多；进化后都有睡的地方', () => {
  const sleep = new Set(['cot', 'bunk', 'bed', 'bed_double', 'med_bed']);
  for (const c of VEHICLE_CATALOG) {
    if (!hasInteriorFor({ carId: c.id })) continue;
    const s0 = buildLayout({ carId: c.id });
    for (const b of c.branches) {
      const s1 = buildLayout({ carId: c.id, evolved: true, evolvedBranch: b.id });
      const s2 = buildLayout({ carId: c.id, evolved: true, evolvedBranch: b.id, t3Unlocked: true });
      const area = (l) => l.room.L * l.room.W;
      assert.ok(area(s1) >= area(s0) && area(s2) > area(s1), `${b.id} 车厢没有随等级变大`);
      assert.ok(s2.props.length >= s1.props.length || c.id === 'tricycle', `${b.id} T3 家具反而变少`);
      if (c.id !== 'bus') {
        assert.ok(s1.props.some((p) => sleep.has(p.id)), `${b.id} 进化形态没有床`);
        assert.ok(s2.props.some((p) => sleep.has(p.id)), `${b.id} T3 没有床`);
      }
    }
  }
});

test('改装件进车内：柴暖、蓄电池、射手座椅与炮塔座圈', () => {
  const lay = buildLayout({ carId: 'rv', evolved: true, evolvedBranch: 'rv_haven', t3Unlocked: true, installedUpgrades: ['heater', 'solar', 'turret'] });
  const ids = lay.props.map((p) => p.id);
  assert.ok(ids.includes('diesel_heater'), '没有柴暖');
  assert.ok(ids.includes('battery_bank'), '没有蓄电池组');
  assert.ok(lay.turret, '没有炮塔座圈');
});

test('每节挂车厢各有一间屋，可在车内切换', () => {
  const trailers = TRAILER_CATALOG.map((t) => t.id);
  const run = { carId: 'truck', evolved: true, evolvedBranch: 'truck_6x6', trailers };
  const rooms = interiorRooms(run);
  assert.equal(rooms.length, trailers.length + 1);
  trailers.forEach((tid, i) => {
    const lay = buildLayout(run, `t${i}`);
    assert.ok(lay && lay.props.length >= 3, `${tid} 车厢太空`);
  });
});
