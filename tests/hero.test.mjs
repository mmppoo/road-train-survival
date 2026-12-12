// 人物、下车打怪、路边遭遇、物资与四个新物资箱的测试。
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialMeta, normalizeMeta, createNewRun, computeVehicleStats, serializeRun, deserializeRun,
} from '../src/engine/gameEngine.js?v=131';
import {
  heroStats, gainHeroXp, createFootFight, stepFootFight, footFightInput, autoResolveFootFight, settleFootFight,
  ramRoadMonster, openRoadChest, makeShopVisit, buyShopOffer, rollLegEncounters, rollSupplyPool, grantCarShards,
  useConsumable, layBedding, comfortBonus, scaledMonster,
} from '../src/engine/heroEngine.js?v=131';
import { ROAD_MONSTERS, ROADSIDE_SHOPS, SUPPLY_POOLS, CONSUMABLES, BEDDING, HERO_WEAPONS, HERO_COATS, heroXpNeed } from '../src/data/heroItems.js?v=131';
import { ORIGINS, GOLDEN_FINGERS } from '../src/data/catalog.js?v=131';

function seeded(seed = 7) {
  let x = seed;
  return () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; };
}
function fresh(carId = 'wuling', km = 60) {
  const meta = createInitialMeta();
  const finger = GOLDEN_FINGERS.find((f) => (meta.fingerLevels[f.id] || 0) > 0) || GOLDEN_FINGERS[0];
  const run = createNewRun(meta, { originId: ORIGINS[0].id, fingerId: finger.id, carId });
  run.phase = 'highway'; run.km = km; run.day = 8;
  return { meta, run };
}

test('新号自带人物、背包、物资券；读档后都还在', () => {
  const meta = createInitialMeta();
  assert.equal(meta.hero.lv, 1);
  assert.ok(meta.tickets > 0 && meta.stash.c_bandage > 0);
  const back = normalizeMeta(JSON.parse(JSON.stringify(meta)));
  assert.deepEqual(back.hero, meta.hero);
  assert.deepEqual(back.stash, meta.stash);
  const old = normalizeMeta({ runs: 5 }); // 老存档没有这些字段
  assert.equal(old.hero.weapon, 'crowbar');
  assert.ok(old.tickets >= 0 && old.bedding && old.carShards);
});

test('人物升级：经验够了自动升，属性跟着涨', () => {
  const { meta } = fresh();
  const a = heroStats(meta);
  const ups = gainHeroXp(meta, heroXpNeed(1) + heroXpNeed(2));
  assert.equal(ups, 2);
  const b = heroStats(meta);
  assert.ok(b.maxHp > a.maxHp && b.atk > a.atk);
});

test('不闪不打就会被怪物打倒；完美闪避后下一击必暴击', () => {
  const { meta, run } = fresh();
  const f = createFootFight(run, meta, 'rm_raider');
  const rnd = seeded(3);
  for (let i = 0; i < 2000 && !f.result; i++) stepFootFight(f, 0.05, rnd);
  assert.equal(f.result, 'lose', '站着不动应该输');
  // 完美闪避：在出招前 0.2 秒闪
  const g = createFootFight(run, meta, 'rm_raider');
  let perfect = false;
  for (let i = 0; i < 400 && !perfect; i++) {
    const m = g.monster;
    if (m.state === 'windup' && m.windup - m.t < 0.2 && m.windup - m.t > 0.05) footFightInput(g, 'dodgeL');
    stepFootFight(g, 0.05, rnd);
    perfect = g.events.some((e) => e.type === 'perfect');
    g.events.length = 0;
  }
  assert.ok(perfect, '应该能打出完美闪避');
  assert.equal(g.hero.critBuff, 2);
});

test('连击不会把怪物锁死：怪物照样出招', () => {
  const { meta, run } = fresh();
  const f = createFootFight(run, meta, 'rm_bear');
  const rnd = seeded(9);
  let strikes = 0;
  for (let i = 0; i < 600 && !f.result; i++) {
    footFightInput(f, 'attack');
    const before = f.monster.state;
    stepFootFight(f, 0.05, rnd);
    if (before !== 'strike' && f.monster.state === 'strike') strikes++;
  }
  assert.ok(strikes >= 2, `只按攻击时熊出招 ${strikes} 次`);
});

test('托管打怪：前期战区基本能赢，赢了有战利品和经验，输了车受损', () => {
  const { meta, run } = fresh();
  const rnd = seeded(5);
  let wins = 0;
  for (let i = 0; i < 40; i++) if (autoResolveFootFight(run, meta, 'rm_wolf', { skill: 0.6, rnd }).result === 'win') wins++;
  assert.ok(wins >= 36, `一战区托管打冰狼只赢了 ${wins}/40`);
  const f = autoResolveFootFight(run, meta, 'rm_wolf', { skill: 0.9, rnd });
  const food0 = run.food;
  const xp0 = meta.hero.xp + meta.hero.lv * 1000;
  const res = settleFootFight(run, meta, f, rnd);
  assert.ok(run.food > food0 && meta.hero.xp + meta.hero.lv * 1000 > xp0, res.text);
  const lost = createFootFight(run, meta, 'rm_bear');
  lost.result = 'lose';
  const armor0 = run.armor;
  settleFootFight(run, meta, lost, rnd);
  assert.ok(run.armor < armor0);
});

test('越往后的战区、越高的灾变，路上的怪越强', () => {
  const { run } = fresh();
  const a = scaledMonster(run, 'rm_bear');
  run.km = 700;
  const b = scaledMonster(run, 'rm_bear');
  run.ascension = 8;
  const c = scaledMonster(run, 'rm_bear');
  assert.ok(a.hp < b.hp && b.hp < c.hp && a.atk < b.atk);
});

test('开车撞怪：两轮车撞不死，大车车够硬能撞死', () => {
  const e = fresh('ebike');
  assert.equal(ramRoadMonster(e.run, e.meta, 'rm_wolf').kill, false);
  const t = fresh('mining_rig');
  t.run.carId = 'mining_rig';
  t.meta.masteryLv = 60; // 后期车改到够硬
  t.run.armor = computeVehicleStats(t.run, t.meta).maxArmor;
  assert.equal(ramRoadMonster(t.run, t.meta, 'rm_wolf').kill, true);
});

test('宝箱：有时是宝箱怪；普通箱子给东西', () => {
  const { meta, run } = fresh();
  const rnd = seeded(11);
  let mimic = 0;
  let loot = 0;
  for (let i = 0; i < 200; i++) { const r = openRoadChest(run, meta, { rnd }); if (r.mimic) mimic++; else loot++; }
  assert.ok(mimic > 20 && mimic < 80, `200 个箱子里 ${mimic} 个是宝箱怪`);
  assert.ok(loot > 0);
});

test('六家路边摊都能逛，买东西扣对应货币、东西进背包', () => {
  for (const shop of ROADSIDE_SHOPS) {
    const { meta, run } = fresh();
    run.scrap = 999; run.goldLoot = 99; run.bioCrystals = 99; run.techChips = 99;
    const v = makeShopVisit(run, meta, shop.id, seeded(2));
    assert.equal(v.offers.length, 4, `${shop.name} 摆货数不对`);
    for (let i = 0; i < 4; i++) {
      const before = run[v.offers[i].currency];
      const r = buyShopOffer(run, meta, v, i, seeded(i));
      assert.ok(r.ok, `${shop.name} 买 ${v.offers[i].label} 失败：${r.msg}`);
      assert.equal(run[v.offers[i].currency], before - v.offers[i].price);
      assert.ok(r.msg && !r.msg.includes('undefined'), r.msg);
    }
    assert.equal(buyShopOffer(run, meta, v, 0).ok, false, '同一件不能买两次');
  }
});

test('每段路的遭遇：新手第一段必碰一只怪；之后最多两件、按顺序排', () => {
  const { meta, run } = fresh();
  const first = rollLegEncounters(run, meta, seeded(1));
  assert.equal(first.length, 1);
  assert.equal(first[0].kind, 'monster');
  meta.hero.fights = 3;
  for (let s = 1; s < 60; s++) {
    const e = rollLegEncounters(run, meta, seeded(s));
    assert.ok(e.length <= 2);
    for (let i = 1; i < e.length; i++) assert.ok(e[i].at > e[i - 1].at);
    for (const x of e) if (x.kind === 'monster') assert.ok(ROAD_MONSTERS.some((m) => m.id === x.id));
  }
});

test('四个物资箱：扣物资券、发对种类的东西、保底生效', () => {
  for (const pool of Object.values(SUPPLY_POOLS)) {
    const { meta, run } = fresh();
    meta.tickets = 60;
    const r = rollSupplyPool(meta, pool.id, 50, { run, rnd: seeded(4) });
    assert.ok(r.ok);
    assert.ok(meta.tickets >= 10 && meta.tickets < 60, '五十抽应扣 50 张（满星装备会折回几张）');
    assert.ok(r.results.some((x) => x.rarity === 'gold' || x.rarity === 'red'), `${pool.name} 五十抽没出传说`);
    for (const x of r.results) assert.ok(x.name && !String(x.detail).includes('undefined'), `${pool.name} 结果有问题：${x.name}`);
  }
  const { meta } = fresh();
  meta.tickets = 0;
  assert.equal(rollSupplyPool(meta, 'pantry', 1).ok, false);
});

test('吃食药品生效；床被铺进车里让车更暖（有上限），不能超过铺位', () => {
  const { meta, run } = fresh('ebike', 300);
  meta.stash.c_hotpot = 1;
  const food0 = run.food;
  assert.ok(useConsumable(run, meta, 'c_hotpot').ok);
  assert.ok(run.food > food0 && run.warmBuff.warm === 4);
  assert.equal(useConsumable(run, meta, 'c_hotpot').ok, false);
  const t0 = computeVehicleStats(run, meta).insideTemp;
  for (const b of BEDDING) meta.bedding[b.id] = 1;
  assert.ok(layBedding(meta, run, 'b_stove').ok);
  assert.equal(layBedding(meta, run, 'b_quilt').ok, false, '电驴只铺得下一件');
  assert.ok(computeVehicleStats(run, meta).insideTemp >= t0);
  assert.ok(comfortBonus(run, meta).warm <= 14);
});

test('载具碎片：普通车升星加属性；像素车攒够碎片解锁', () => {
  const { meta, run } = fresh('wuling');
  const p0 = computeVehicleStats(run, meta).maxArmor;
  grantCarShards(meta, 'wuling', 10);
  assert.equal(meta.carStars.wuling, 1);
  assert.ok(computeVehicleStats(run, meta).maxArmor > p0);
  grantCarShards(meta, 'px_neon', 29);
  assert.ok(!(meta.unlockedCars || []).includes('px_neon'));
  grantCarShards(meta, 'px_neon', 1);
  assert.ok(meta.unlockedCars.includes('px_neon'));
});

test('人物血量和热食效果刷新页面后还在', () => {
  const { meta, run } = fresh();
  run.heroHp = 37;
  run.warmBuff = { warm: 3, untilDay: 9 };
  const back = deserializeRun(JSON.parse(JSON.stringify(serializeRun(run))));
  assert.equal(back.heroHp, 37);
  assert.deepEqual(back.warmBuff, { warm: 3, untilDay: 9 });
});

test('物品表文字齐全、没有英文和真实品牌', () => {
  const all = [...CONSUMABLES, ...BEDDING, ...HERO_WEAPONS, ...HERO_COATS, ...ROAD_MONSTERS, ...ROADSIDE_SHOPS];
  for (const x of all) {
    assert.ok(x.name && /[一-龥]/.test(x.name), `${x.id} 没有中文名`);
    const txt = `${x.name}${x.desc || ''}`;
    assert.ok(!/[A-Za-z]{3,}/.test(txt), `${x.id} 文字里有英文：${txt}`);
  }
});

test('铺进车里的床被会出现在车内视角里', async () => {
  const { buildLayout } = await import('../src/ui/interiorLayouts.js?v=131');
  const { meta, run } = fresh('rv');
  run.carId = 'rv';
  meta.bedding.b_stove = 1;
  meta.bedding.b_cot = 1;
  assert.ok(layBedding(meta, run, 'b_stove').ok);
  const lay = buildLayout(run);
  assert.ok(lay.props.some((p) => p.id === 'stove'), `车里没有煤油暖炉：${lay.props.map((p) => p.id)}`);
});

test('同一段路刷新重开：碰过的遭遇不再出现，剩下的也不会重新随机（防反复刷战利品）', async () => {
  const { createEncounterUI } = await import('../src/ui/encounterUI.js?v=131');
  const { meta, run } = fresh();
  meta.hero.fights = 5; // 过了新手段
  let journey = null;
  const noop = () => {};
  const renderer = { setEncounter: noop, setDriveState: noop, triggerBrake: noop, preloadEncounter: noop };
  const ui = createEncounterUI({ renderer, elTerminal: null, icon: () => '', SFX: { warn: noop, click: noop }, haptic: noop,
    getRun: () => run, getMeta: () => meta, getJourney: () => journey, persist: noop, toast: noop, rerenderPanel: noop, rerenderHud: noop });
  // 找一个会碰到两件事的随机结果
  let first = null;
  for (let i = 0; i < 80 && !(first && first.length === 2); i++) {
    run.legEnc = null;
    journey = { traveledKm: 0, totalKm: 10 };
    ui.schedule(journey);
    first = journey.encounters.slice();
  }
  assert.equal(first.length, 2);
  journey.traveledKm = 10; // 开到第一件事
  ui.maybeTrigger(journey);
  assert.equal(run.legEnc.done, 1);
  // 刷新页面：存档读回来，重开同一段路
  const back = deserializeRun(JSON.parse(JSON.stringify(serializeRun(run))));
  Object.assign(run, back);
  journey = { traveledKm: 0, totalKm: 10 };
  ui.schedule(journey);
  assert.deepEqual(journey.encounters, first.slice(1), '应该只剩没碰过的那一件，而且是原来那一件');
});
