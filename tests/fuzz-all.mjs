// v7.0 上线级全量路径 Fuzz 压力审计：穷举所有事件分支、16怪物、5守关Boss、6故事链、12车魂模组、5专属绝技、5工作台配方、7捡漏与战中存档恢复！
import assert from 'node:assert/strict';
import {
  VEHICLE_CATALOG,
  HIGHWAY_ZONES,
  MONSTER_CATALOG,
  HIGHWAY_SHOPS,
  CRAFT_RECIPES,
  ROGUELITE_RELICS,
  RUN_BOUNTIES_DEF,
} from '../src/data/catalog.js';
import {
  PREP_EVENTS,
  HIGHWAY_EVENTS,
  PLAYER_MIRRORS,
  WRECK_NOTES,
  buildDay8ClimaxEvent,
  buildPrestigeCarEvent,
  buildZoneBossEvent,
  buildMirrorEncounterEvent,
  buildWreckEvent,
  buildMonsterEncounterEvent,
} from '../src/data/events.js';
import {
  createInitialMeta,
  createNewRun,
  serializeRun,
  deserializeRun,
  computeVehicleStats,
  chooseEventOption,
  startTacticalCombat,
  executeCombatTurn,
  autoResolveCombat,
  offerRelicDraft,
  chooseRelic,
  claimRunBounty,
  craftTacticalRecipe,
  buyHighwayShopOffer,
  buyPrepFlashDeal,
  doPrepAction,
  evolveVehicle,
  upgradeVehicleT3,
  installChassisUpgrade,
} from '../src/engine/gameEngine.js';

function assertRunClean(run, meta, label) {
  const fields = ['hoursLeft', 'day', 'km', 'cash', 'armor', 'fuel', 'food', 'scrap', 'med', 'morale', 'goldLoot', 'bioCrystals', 'techChips'];
  for (const f of fields) {
    assert.ok(Number.isFinite(run[f]) && run[f] >= 0, `[${label}] run.${f}=${run[f]} invalid`);
  }
  assert.ok(typeof run.lastResultText === 'string', `[${label}] lastResultText not string`);
  assert.ok(!run.lastResultText.includes('undefined') && !run.lastResultText.includes('NaN'), `[${label}] polluted text: ${run.lastResultText}`);
  assert.ok(Number.isFinite(meta.vaultCash) && meta.vaultCash >= 0, `[${label}] vaultCash invalid`);
}

function makeRichRun(carId = 'crawler', phase = 'highway') {
  const meta = createInitialMeta();
  meta.vaultCash = 1200000;
  meta.blueprintPts = 100;
  meta.reincarnationPts = 50;
  const run = createNewRun(meta, { originId: 'professor', fingerId: 'space', carId });
  run.pendingEvent = null;
  run.cash = 200000;
  run.fuel = 180;
  run.food = 40;
  run.scrap = 300;
  run.med = 12;
  run.goldLoot = 20;
  run.bioCrystals = 15;
  run.techChips = 15;
  run.intel.add('bunker_0714');
  run.intel.add('auction_scam');
  run.intel.add('tower_9901');
  if (phase === 'highway') {
    run.phase = 'highway';
    run.day = 18;
    run.km = 420;
    run.hoursLeft = 0;
  }
  return { meta, run };
}

let testedBranches = 0;

// 1. 穷举所有 PREP_EVENTS、HIGHWAY_EVENTS、Boss、镜像、路碑、怪物事件与高潮事件的每一个选项！
const allEvents = [
  ...PREP_EVENTS.map((e) => ({ ev: e, phase: 'prep' })),
  { ev: buildPrestigeCarEvent('兰博·飓风'), phase: 'prep' },
  { ev: buildDay8ClimaxEvent({ grudges: [{ name: '林薇薇', note: '' }] }), phase: 'highway' },
  ...HIGHWAY_EVENTS.map((e) => ({ ev: e, phase: 'highway' })),
  ...HIGHWAY_ZONES.map((z) => ({ ev: buildZoneBossEvent(z), phase: 'highway' })),
  ...PLAYER_MIRRORS.map((m) => ({ ev: buildMirrorEncounterEvent(m), phase: 'highway' })),
  ...WRECK_NOTES.map((w) => ({ ev: buildWreckEvent(w), phase: 'highway' })),
  ...MONSTER_CATALOG.map((m) => ({ ev: buildMonsterEncounterEvent(m, true), phase: 'highway' })),
];

for (const { ev, phase } of allEvents) {
  for (let idx = 0; idx < ev.choices.length; idx++) {
    const { meta, run } = makeRichRun('crawler', phase);
    run.pendingEvent = ev;
    const ch = ev.choices[idx];
    if (ch.check && !ch.check(run)) continue;
    const res = chooseEventOption(run, meta, idx);
    assert.equal(res.ok, true, `Event ${ev.id} choice ${idx} failed: ${res.msg}`);
    assertRunClean(run, meta, `${ev.id}#${idx}`);
    if (run.activeCombat) {
      autoResolveCombat(run, meta);
      assertRunClean(run, meta, `${ev.id}#${idx}:combat`);
    }
    testedBranches++;
  }
}

// 2. 穷举 12 辆车 × T2 双分支 × T3 终极形态 × 专属绝技 × 12 件车魂模组！
for (const car of VEHICLE_CATALOG) {
  for (const br of car.branches) {
    const { meta, run } = makeRichRun(car.id, 'highway');
    installChassisUpgrade(run, meta, 'plow');
    installChassisUpgrade(run, meta, 'turret');
    assert.equal(evolveVehicle(run, meta, br.id).ok, true, `${car.id}:${br.id} T2 failed`);
    assert.equal(upgradeVehicleT3(run, meta).ok, true, `${car.id} T3 failed`);
    // 挂满全部 12 件车魂模组开打一场多回合战，测试无任何冲突或 NaN！
    run.relics = ROGUELITE_RELICS.map((r) => r.id);
    startTacticalCombat(run, meta, {
      title: '压力测试', enemyName: '铁甲测试怪', faction: 'mech', isBoss: true, power: 180, rewards: { techChips: 2, goldLoot: 2 },
    });
    run.activeCombat.overdrive = 100;
    assert.equal(executeCombatTurn(run, meta, 'ult').ok, true, `${car.id} ult failed`);
    if (run.activeCombat) {
      run.activeCombat.intent = { type: 'heavy', dmg: 60, label: '蓄力重击' };
      executeCombatTurn(run, meta, 'ram');
    }
    if (run.activeCombat) executeCombatTurn(run, meta, 'brace');
    if (run.activeCombat) executeCombatTurn(run, meta, 'fire');
    if (run.activeCombat) autoResolveCombat(run, meta);
    assertRunClean(run, meta, `car:${car.id}:${br.id}`);
    testedBranches++;
  }
}

// 3. 穷举 5 大工作台配方、5 大废土商店全商品、7 天限时捡漏、车魂 3 选 1 与 4 项单局悬赏领奖！
{
  const { meta, run } = makeRichRun('mining_rig', 'highway');
  run.scrap = 999; run.goldLoot = 99; run.bioCrystals = 99; run.techChips = 99; run.med = 30;
  for (const rec of CRAFT_RECIPES) {
    assert.equal(craftTacticalRecipe(run, meta, rec.id).ok, true, `craft ${rec.id} failed`);
  }
  for (const shop of HIGHWAY_SHOPS) {
    for (const offer of shop.offers) {
      assert.equal(buyHighwayShopOffer(run, meta, shop.id, offer.id).ok, true, `shop ${shop.id}:${offer.id} failed`);
    }
  }
  assert.equal(offerRelicDraft(run), true);
  assert.equal(run.pendingRelicChoices.length, 3);
  assert.equal(chooseRelic(run, meta, run.pendingRelicChoices[0]).ok, true);
  assert.equal(run.relics.length, 1);

  for (const bDef of RUN_BOUNTIES_DEF) {
    const b = run.bounties.find((x) => x.id === bDef.id);
    b.progress = bDef.target;
    assert.equal(claimRunBounty(run, meta, bDef.id).ok, true, `bounty ${bDef.id} claim failed`);
  }
  assertRunClean(run, meta, 'craft_shop_relic_bounty');
}

// 4. 战中序列化/反序列化断线重连测试（防止刷新丢战斗/丢模组/SL逃课！）
{
  const { meta, run } = makeRichRun('supercar', 'highway');
  run.relics = ['rl_storm_cap', 'rl_vamp_ram'];
  startTacticalCombat(run, meta, {
    title: '断线重连Boss', enemyName: '暴雪巨兽', faction: 'mutant', isBoss: true, power: 150, rewards: { goldLoot: 5 },
  });
  executeCombatTurn(run, meta, 'fire');
  const hpMid = run.activeCombat.enemyHp;
  const odMid = run.activeCombat.overdrive;
  const restored = deserializeRun(JSON.parse(JSON.stringify(serializeRun(run))));
  assert.ok(restored.activeCombat, '刷新读档必须保留进行中的多回合战斗！');
  assert.equal(restored.activeCombat.enemyHp, hpMid);
  assert.equal(restored.activeCombat.overdrive, odMid);
  assert.deepEqual(restored.relics, ['rl_storm_cap', 'rl_vamp_ram']);
  assert.equal(executeCombatTurn(restored, meta, 'fire').ok, true);
}

// 5. 穷举 D1-D7 全部限时捡漏定价准确性！
for (let d = 1; d <= 7; d++) {
  const { meta, run } = makeRichRun('wuling', 'prep');
  run.day = d;
  run.cash = 50000;
  const before = run.cash;
  const res = buyPrepFlashDeal(run, meta);
  assert.equal(res.ok, true, `Flash deal day ${d} failed`);
  assert.ok(before - run.cash >= 4000, `Flash deal day ${d} cost bug: only deducted ${before - run.cash}`);
  assertRunClean(run, meta, `flash_d${d}`);
}

console.log(`=== V7.0 EXHAUSTIVE FUZZ AUDIT PASSED (${testedBranches} branches/builds verified, 0 errors, 0 NaN) ===`);
