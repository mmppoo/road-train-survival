// 亲自开车（躲障碍）和逆境加成的测试。
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialMeta, normalizeMeta, createNewRun, computeVehicleStats, serializeRun, deserializeRun,
  applyRoadHazard, settleDrivingLeg, autoDriveLeg, ROAD_HAZARDS, GRIT_MAX, GRIT_PER_STACK, gritStacksFor,
  checkMilestoneUnlocks, isCarUnlocked,
} from '../src/engine/gameEngine.js?v=134';
import { ORIGINS, GOLDEN_FINGERS, VEHICLE_CATALOG } from '../src/data/catalog.js?v=134';

function fresh(meta = createInitialMeta(), opts = {}) {
  const finger = GOLDEN_FINGERS.find((f) => (meta.fingerLevels[f.id] || 0) > 0) || GOLDEN_FINGERS[0];
  const run = createNewRun(meta, { originId: ORIGINS[0].id, fingerId: finger.id, carId: 'tricycle', ...opts });
  return { meta, run };
}

test('撞上弃车、路障、雪堆会掉车甲，冰面只打滑不掉甲；开车途中不会直接撞死', () => {
  const { meta, run } = fresh();
  const max = computeVehicleStats(run, meta).maxArmor;
  run.armor = max;
  for (const kind of ['wreck', 'barrier', 'drift']) {
    const before = run.armor;
    const dmg = applyRoadHazard(run, meta, kind);
    assert.ok(dmg >= 1 && run.armor === before - dmg, `${ROAD_HAZARDS[kind].name}应掉甲`);
  }
  assert.equal(applyRoadHazard(run, meta, 'ice'), 0);
  run.armor = 2;
  applyRoadHazard(run, meta, 'wreck');
  assert.equal(run.armor, 1, '车甲最低留 1，到站再结算');
});

test('一段路零失误、躲过 3 处以上有废铁和士气奖励；撞了就没有', () => {
  const { meta, run } = fresh();
  run.morale = 50;
  const s0 = run.scrap;
  const txt = settleDrivingLeg(run, meta, { hits: 0, dodged: 4, near: 1 });
  assert.ok(run.scrap > s0 && run.morale === 53 && txt.includes('零失误'));
  const s1 = run.scrap;
  settleDrivingLeg(run, meta, { hits: 1, dodged: 5 });
  assert.equal(run.scrap, s1);
});

test('「直接冲抵」= 自动驾驶：剩的路越多，撞上的障碍越多（总体比亲自开差）', () => {
  let total = 0;
  for (let i = 0; i < 200; i++) {
    const { meta, run } = fresh();
    run.armor = computeVehicleStats(run, meta).maxArmor;
    total += autoDriveLeg(run, meta, 1).hits;
  }
  assert.ok(total > 100 && total < 350, `200 段路自动驾驶撞了 ${total} 次，不在预期范围`);
  const { meta, run } = fresh();
  assert.equal(autoDriveLeg(run, meta, 0).n, 0, '已经开完的路不再算障碍');
});

test('逆境加成：在最高一级灾变连败会叠层（有上限），过关清零；低级灾变和每周挑战不吃加成', () => {
  const meta = createInitialMeta();
  meta.maxAscensionUnlocked = 4;
  for (let i = 0; i < GRIT_MAX + 3; i++) meta.ascGrit = { asc: 4, fails: Math.min(GRIT_MAX, (meta.ascGrit?.fails || 0) + 1) };
  assert.equal(gritStacksFor(meta, 4), GRIT_MAX);
  assert.equal(gritStacksFor(meta, 3), 0, '打低一级的灾变不给加成');
  assert.equal(gritStacksFor(meta, 4, true), 0, '每周挑战不给加成');
  const a = fresh(meta, { ascension: 4 });
  const b = fresh(createInitialMeta(), { ascension: 0 });
  assert.equal(a.run.grit, GRIT_MAX);
  const pa = computeVehicleStats(a.run, meta).maxArmor;
  a.run.grit = 0;
  const p0 = computeVehicleStats(a.run, meta).maxArmor;
  assert.ok(Math.abs(pa / p0 - (1 + GRIT_PER_STACK * GRIT_MAX)) < 0.03, `加成后车甲上限 ${pa}，原来 ${p0}`);
  a.run.grit = GRIT_MAX;
  const back = deserializeRun(JSON.parse(JSON.stringify(serializeRun(a.run))));
  assert.equal(back.grit, GRIT_MAX, '刷新页面后加成还在');
  assert.deepEqual(normalizeMeta(JSON.parse(JSON.stringify(meta))).ascGrit, meta.ascGrit, '读档后连败记录还在');
  void b;
});

test('后三台车要靠灾变 4、8、12 级解锁，集齐车库是长线目标', () => {
  const late = VEHICLE_CATALOG.filter((c) => c.milestoneAsc).map((c) => c.milestoneAsc).sort((x, y) => x - y);
  assert.deepEqual(late, [4, 8, 12]);
  const meta = createInitialMeta();
  meta.bestKm = 999; meta.bestAscensionCleared = 5;
  checkMilestoneUnlocks(meta);
  const top = VEHICLE_CATALOG.find((c) => c.milestoneAsc === 12);
  assert.equal(isCarUnlocked(meta, top.id), false, '灾变 5 级时最后一台车还不该解锁');
  meta.bestAscensionCleared = 12;
  checkMilestoneUnlocks(meta);
  assert.equal(isCarUnlocked(meta, top.id), true);
});

test('自动驾驶卡：比直接冲抵少撞很多；没卡用不了。自动拾取卡：跳过的路也能补捡物资', async () => {
  const { useAutoDriveCard, useAutoLootCard, autoLootLeg } = await import('../src/engine/gameEngine.js?v=134');
  let cardHits = 0;
  let skipHits = 0;
  for (let i = 0; i < 300; i++) {
    const a = fresh();
    a.run.items.it_autodrive = 1;
    cardHits += useAutoDriveCard(a.run, a.meta, 1).hits;
    assert.equal(a.run.items.it_autodrive, 0);
    const b = fresh();
    skipHits += autoDriveLeg(b.run, b.meta, 1).hits;
  }
  assert.ok(cardHits * 3 < skipHits, `用卡撞 ${cardHits} 次，直接冲抵撞 ${skipHits} 次`);
  const c = fresh();
  c.run.items.it_autodrive = 0;
  assert.equal(useAutoDriveCard(c.run, c.meta, 1).ok, false);
  c.run.items.it_autoloot = 1;
  assert.equal(useAutoLootCard(c.run).ok, true);
  assert.equal(useAutoLootCard(c.run).ok, false);
  const before = c.run.fuel + c.run.scrap + c.run.food;
  assert.ok(autoLootLeg(c.run, c.meta, 1, 0).length > 0);
  assert.ok(c.run.fuel + c.run.scrap + c.run.food > before);
  assert.equal(autoLootLeg(c.run, c.meta, 1, 2), '', '这段路已经捡满两个就不再补');
});

test('第一次通关前不送驾驶卡（前期必须自己开）；通关过以后每一世各送一张', () => {
  const rookie = fresh();
  assert.equal(rookie.run.items.it_autodrive || 0, 0);
  const vetMeta = createInitialMeta();
  vetMeta.bestAscensionCleared = 0;
  const vet = fresh(vetMeta);
  assert.equal(vet.run.items.it_autodrive, 1);
  assert.equal(vet.run.items.it_autoloot, 1);
});
