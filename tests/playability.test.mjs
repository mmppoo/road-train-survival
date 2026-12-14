// 可玩性回归测试：每修一处体验问题，在这里留一条，防止以后改坏。
import test from 'node:test';
import assert from 'node:assert/strict';
import { ORIGINS, GOLDEN_FINGERS, HIGHWAY_ZONES } from '../src/data/catalog.js';
import { HIGHWAY_EVENTS } from '../src/data/events.js';
import {
  createInitialMeta, createNewRun, doPrepAction, serializeRun, deserializeRun, restorePendingEvent,
  chooseEventOption,
} from '../src/engine/gameEngine.js';

function newTrikeRun() {
  const meta = createInitialMeta();
  const finger = GOLDEN_FINGERS.find((f) => (meta.fingerLevels[f.id] || 0) > 0) || GOLDEN_FINGERS[0];
  const run = createNewRun(meta, { originId: ORIGINS[0].id, fingerId: finger.id, carId: 'tricycle', ascension: 0 });
  // 开场先弹主线序章，替玩家选掉
  if (run.pendingEvent?.id === 'main_prologue') chooseEventOption(run, meta, 0);
  return { meta, run };
}

function reload(run, meta) {
  const raw = JSON.parse(JSON.stringify(serializeRun(run)));
  const back = deserializeRun(raw);
  restorePendingEvent(back, meta);
  return back;
}

test('刷新页面后第 8 天关键抉择还在，不能靠刷新跳过', () => {
  const { meta, run } = newTrikeRun();
  doPrepAction(run, meta, 'skip_to_day8');
  assert.equal(run.pendingEvent?.id, 'day8_climax');
  const back = reload(run, meta);
  assert.equal(back.pendingEvent?.id, 'day8_climax');
  assert.ok(back.pendingEvent.choices.length >= 2);
  const r = chooseEventOption(back, meta, 0);
  assert.notEqual(r?.ok, false);
  assert.equal(back.pendingEvent, null);
});

test('刷新页面后守关 Boss 还在', () => {
  const { meta, run } = newTrikeRun();
  doPrepAction(run, meta, 'skip_to_day8');
  chooseEventOption(run, meta, 0);
  const z = HIGHWAY_ZONES[0];
  run.km = z.bossKm;
  run.pendingEvent = null;
  // 用引擎自己的路线推进触发守关
  return import('../src/engine/gameEngine.js').then(({ chooseRouteNode }) => {
    let guard = 0;
    while (!run.pendingEvent && guard++ < 5) chooseRouteNode(run, meta, 0);
    assert.ok(run.pendingEvent, '到守关里程应出现守关事件');
    const id = run.pendingEvent.id;
    const back = reload(run, meta);
    assert.equal(back.pendingEvent?.id, id);
  });
});

test('刷新页面后普通公路事件和剧情幕都能恢复', () => {
  const { meta, run } = newTrikeRun();
  doPrepAction(run, meta, 'skip_to_day8');
  chooseEventOption(run, meta, 0);
  run.pendingEvent = HIGHWAY_EVENTS.find((e) => !e.once);
  const back = reload(run, meta);
  assert.equal(back.pendingEvent?.id, run.pendingEvent.id);

  run.km = 120;
  run.pendingEvent = null;
  run.phase = 'highway';
  return import('../src/data/mainStory.js?v=136').then(({ getNextMainStory }) => {
    const arc = getNextMainStory(run, meta);
    assert.ok(arc, '120km 应有剧情幕可触发');
    run.pendingEvent = arc;
    const back2 = reload(run, meta);
    assert.equal(back2.pendingEvent?.id, arc.id);
  });
});

test('旧存档没有事件来源字段也能正常读', () => {
  const { meta, run } = newTrikeRun();
  const raw = JSON.parse(JSON.stringify(serializeRun(run)));
  delete raw.pendingEventRef;
  const back = deserializeRun(raw);
  assert.equal(restorePendingEvent(back, meta), false);
  assert.equal(back.pendingEvent, null);
});

test('所有奖励里引用的道具都真实存在（防止发出不存在的道具）', async () => {
  const { TACTICAL_ITEMS, DRIVE_CARDS } = await import('../src/data/catalog.js?v=136');
  const valid = new Set([...TACTICAL_ITEMS, ...DRIVE_CARDS].map((i) => i.id));
  const files = ['catalog', 'events', 'dungeons55', 'dungeons_s1', 'dungeons_s2', 'dungeons_s3', 'dungeons_s4', 'dungeons_s5', 'dungeons_s6', 'worldContent', 'storyArcs', 'stories100', 'mainStory'];
  const bad = [];
  const seen = new WeakSet();
  const walk = (v, path) => {
    if (!v || typeof v !== 'object' || seen.has(v)) return;
    seen.add(v);
    for (const key of ['item', 'giveItem']) {
      const it = v[key];
      if (it && typeof it === 'object' && typeof it.id === 'string' && it.id.startsWith('it_') && !valid.has(it.id)) bad.push(`${path}.${key} = ${it.id}`);
      if (typeof it === 'string' && it.startsWith('it_') && !valid.has(it)) bad.push(`${path}.${key} = ${it}`);
    }
    for (const [k, child] of Object.entries(v)) walk(child, `${path}.${k}`);
  };
  for (const f of files) {
    const mod = await import(`../src/data/${f}.js?v=136`);
    for (const [name, val] of Object.entries(mod)) walk(val, `${f}.${name}`);
  }
  assert.deepEqual(bad, []);
});

test('士气加到封顶时，结算标签注明「已满」', () => {
  const { meta, run } = newTrikeRun();
  doPrepAction(run, meta, 'skip_to_day8');
  run.morale = 90;
  const res = chooseEventOption(run, meta, 0);
  const d = (res.deltas || []).find((x) => x.label.startsWith('士气'));
  assert.equal(run.morale, 100);
  assert.equal(d?.label, '士气（已满）');
  assert.equal(d?.amountText, '+10');
});

test('前七天购物失败给出具体原因', async () => {
  const { buyPrepMarketItem } = await import('../src/engine/gameEngine.js');
  const { meta, run } = newTrikeRun();
  run.cash = 0;
  const r1 = buyPrepMarketItem(run, meta, 'supermarket', 'sm_meat');
  assert.match(r1.msg, /现金不足/);
  doPrepAction(run, meta, 'skip_to_day8');
  const r2 = buyPrepMarketItem(run, meta, 'supermarket', 'sm_meat');
  assert.match(r2.msg, /断电/);
});

test('停车整备：车甲没满但废铁不够时，不再谎称「车甲很健康」', async () => {
  const { campRepair, computeVehicleStats } = await import('../src/engine/gameEngine.js');
  const { meta, run } = newTrikeRun();
  doPrepAction(run, meta, 'skip_to_day8');
  chooseEventOption(run, meta, 0);
  run.armor = Math.round(computeVehicleStats(run, meta).maxArmor * 0.4);
  run.scrap = 3; run.med = 1; run.morale = 100; run.repairedDay = -1;
  const r = campRepair(run, meta);
  assert.equal(r.ok, false);
  assert.match(r.msg, /废铁/);
  assert.doesNotMatch(r.msg, /健康/);
});

test('战区守关的多回合车战选项带标记，胜算按车战实打估算', async () => {
  const { buildZoneBossEvent } = await import('../src/data/events.js?v=136');
  const { estimateTacticalOutcome } = await import('../src/engine/gameEngine.js');
  const z = HIGHWAY_ZONES[0];
  const ev = buildZoneBossEvent(z);
  const tacticalChoices = ev.choices.filter((c) => c.tactical);
  assert.ok(tacticalChoices.length >= 2, '全火齐开和夜袭两个选项都应标记为多回合车战');
  const { meta, run } = newTrikeRun();
  doPrepAction(run, meta, 'skip_to_day8');
  chooseEventOption(run, meta, 0);
  const out = estimateTacticalOutcome(run, meta, { enemyName: ev.title, faction: ev.faction, isBoss: true, power: tacticalChoices[1].combatNeed }, 8, { fuelCost: 20 });
  assert.ok(out.chance >= 0 && out.chance <= 100);
  assert.ok(out.armorLoss >= 0);
});

test('事件里程把车推过最终守关后，冲过 1000km 也必须先打第五战区守关', async () => {
  const { chooseRouteNode } = await import('../src/engine/gameEngine.js');
  const { HIGHWAY_ZONES: ZONES } = await import('../src/data/catalog.js?v=136');
  const { meta, run } = newTrikeRun();
  doPrepAction(run, meta, 'skip_to_day8');
  chooseEventOption(run, meta, 0);
  run.defeatedBosses = ZONES.filter((z) => z.index < 5).map((z) => z.id);
  run.km = 982; run.fuel = 300; run.food = 30; run.armor = 999;
  let guard = 0;
  while (run.phase === 'highway' && !run.pendingEvent?.id?.startsWith('boss_') && guard++ < 6) {
    run.pendingEvent = null; run.activeCombat = null;
    chooseRouteNode(run, meta, 0);
  }
  assert.equal(run.phase, 'highway', '不能未打最终 Boss 就通关');
  assert.equal(run.pendingEvent?.id, `boss_${ZONES.find((z) => z.index === 5).id}`);
  assert.equal(run.km, ZONES.find((z) => z.index === 5).bossKm);
});

test('五个守关全过后，路线可进入胜利结算并达成里程记录', async () => {
  const { chooseRouteNode, TARGET_SANCTUARY_KM } = await import('../src/engine/gameEngine.js');
  const { meta, run } = newTrikeRun();
  doPrepAction(run, meta, 'skip_to_day8');
  chooseEventOption(run, meta, 0);
  run.defeatedBosses = HIGHWAY_ZONES.map((z) => z.id);
  run.km = TARGET_SANCTUARY_KM - 1;
  run.fuel = 300;
  run.food = 30;
  run.armor = 999;
  const outcome = chooseRouteNode(run, meta, 0);
  assert.equal(outcome.ended, true);
  assert.equal(run.phase, 'ended');
  assert.equal(run.ending?.victory, true);
  assert.ok(meta.bestKm >= TARGET_SANCTUARY_KM);
});
