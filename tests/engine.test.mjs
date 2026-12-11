import test from 'node:test';
import assert from 'node:assert/strict';

import {
  VEHICLE_CATALOG,
  ORIGINS,
  GOLDEN_FINGERS,
  PREP_MARKETS,
  MONSTER_CATALOG,
  HIGHWAY_SHOPS,
  ASCENSION_TIERS,
  WASTELAND_FACTIONS,
  TECH_TREE,
  STORY_ARCS_META,
  CHASSIS_UPGRADES,
} from '../src/data/catalog.js';
import { getNextStoryArcEvent } from '../src/data/storyArcs.js';
import {
  TARGET_SANCTUARY_KM,
  createInitialMeta,
  createNewRun,
  abandonRunSafely,
  serializeRun,
  deserializeRun,
  getAscensionConfig,
  upgradeTechNode,
  getDailyHuntLimit,
  getMonsterMasteryBonus,
  getHighwayOfferCost,
  enterEndlessMode,
  getVehicleDisplay,
  getPrepNews,
  getEvolutionStatus,
  getT3Status,
  evolveVehicle,
  upgradeVehicleT3,
  computeVehicleStats,
  getFactionCounterInfo,
  armTacticalItem,
  useNanoRepairKit,
  getZoneMonsters,
  startMonsterHunt,
  buyHighwayShopOffer,
  setDrivingStance,
  recruitCrew,
  talkToCrew,
  giftCrew,
  challengeLeaderboardNpc,
  settleGrudge,
  claimMileagePass,
  buyPrepMarketItem,
  buyOrUpgradeVehicle,
  executeCashOut,
  depositCashToVault,
  doPrepAction,
  installChassisUpgrade,
  attachTrailer,
  moveTrailerOrder,
  isOriginUnlocked,
  isCarUnlocked,
  isFingerUnlocked,
  unlockOriginWithDiamonds,
  unlockCarWithDiamonds,
  unlockOrUpgradeFingerWithDiamonds,
  driveForward,
  generateRouteChoices,
  chooseRouteNode,
  startTacticalCombat,
  executeCombatTurn,
  autoResolveCombat,
  craftTacticalRecipe,
  getTodayFlashDeal,
  buyPrepFlashDeal,
  doPrepHustle,
  getPrepReadiness,
  getVehicleUltimate,
  scavengeStop,
  chooseEventOption,
  clearEventOutcome,
  dismissPendingEvent,
  getWorldChronicleState,
  refreshGlobalChat,
  sendGlobalChatAction,
  interactGlobalChatPost,
  getNpcConversation,
  chooseNpcTopic,
  sendGlobalChatMessage,
  sendNpcChatMessage,
  enterDungeon,
  resolveDungeonRoom,
  extractDungeon,
  rollGacha,
} from '../src/engine/gameEngine.js';
import { DUNGEONS_55 } from '../src/data/dungeons55.js';
import { STORY_ARCS_12_META, TOTAL_SAGA_CHAPTERS, SAGA_CHAPTER_SEEDS, getNextSagaChapter } from '../src/data/stories100.js';
import { ALL_WORLD_NPCS } from '../src/engine/worldSocialEngine.js';
import {
  PREP_EVENTS,
  HIGHWAY_EVENTS,
  PLAYER_MIRRORS,
  WRECK_NOTES,
  buildPrestigeCarEvent,
  buildDay8ClimaxEvent,
  buildZoneBossEvent,
  buildMirrorEncounterEvent,
  buildWreckEvent,
  buildMonsterEncounterEvent,
} from '../src/data/events.js';
import { HIGHWAY_ZONES } from '../src/data/catalog.js';


// 新局开场先弹主线序章，这里替玩家选掉，再做原来的检查
function newRunPastPrologue(meta, opts) {
  const run = createNewRun(meta, opts);
  if (run.pendingEvent?.id === 'main_prologue') chooseEventOption(run, meta, 0);
  return run;
}

test('v8.0 15款全系载具（含自行车/电动车/三轮车）与16金手指、6行动实景配置完整性', () => {
  assert.equal(VEHICLE_CATALOG.length, 19); // 15 台写实车 + 4 台跨次元像素车
  assert.equal(GOLDEN_FINGERS.length, 16);
  assert.equal(PREP_MARKETS.length, 6);
  assert.ok(VEHICLE_CATALOG.some((c) => c.id === 'bicycle' && c.category === 'starter'));
  assert.ok(VEHICLE_CATALOG.some((c) => c.id === 'ebike' && c.category === 'starter'));
  assert.ok(VEHICLE_CATALOG.some((c) => c.id === 'tricycle' && c.category === 'starter'));
  for (const car of VEHICLE_CATALOG) {
    if (!car.pixel) {
      assert.ok(car.stockImageUrl.endsWith('_stock.jpg'), `${car.id} 缺少原厂图`);
      assert.ok(car.evoImageUrl.endsWith('.jpg') && !car.evoImageUrl.endsWith('_stock.jpg'), `${car.id} 缺少进化图`);
    } else assert.ok(car.stockImageUrl.endsWith('.jpg'), `${car.id} 缺少写真图`);
    assert.equal(car.branches?.length, 2, `${car.id} 必须包含 2 条分支路线`);
    assert.ok(car.t3Upgrade && car.t3Upgrade.t3Title, `${car.id} 必须包含 T3 终极核心`);
  }
  assert.equal(MONSTER_CATALOG.length, 16);
  assert.equal(HIGHWAY_SHOPS.length, 5);
});

test('v3.0 和平前7天逻辑：原厂车、严禁武装与挂车、恐慌物价递增与防SL刷钱', () => {
  const meta = createInitialMeta();
  meta.vaultCash = 100000;
  const run = newRunPastPrologue(meta, { originId: 'demolition', fingerId: 'space', carId: 'cybertruck' });
  assert.equal(run.phase, 'prep');
  assert.equal(getVehicleDisplay(run).tierNum, 1);
  assert.ok(getVehicleDisplay(run).imageUrl.endsWith('car_cybertruck_stock.jpg'));

  // 和平期禁装末日武装/挂车/进化
  assert.equal(installChassisUpgrade(run, meta, 'flamethrower').ok, false);
  assert.equal(attachTrailer(run, meta, 'tr_greenhouse').ok, false);
  assert.equal(evolveVehicle(run, meta).ok, false);

  // 合法民用改装允许
  assert.equal(installChassisUpgrade(run, meta, 'heater').ok, true);

  // 恐慌物价递增
  assert.equal(getPrepNews(168).priceMult, 1.0);
  assert.equal(getPrepNews(96).priceMult, 1.15);
  assert.equal(getPrepNews(24).priceMult, 1.30);

  // 限次变现 + 防SL托管信托
  assert.equal(executeCashOut(run, meta, 'co_gadgets').ok, true);
  if (run.pendingEvent) chooseEventOption(run, meta, 0);
  assert.equal(executeCashOut(run, meta, 'co_gadgets').ok, false);
  assert.equal(depositCashToVault(run, meta, 30000).ok, true);
  assert.equal(meta.vaultCash, 0);
  abandonRunSafely(run, meta);
  assert.equal(meta.vaultCash, 100000);
});

test('v3.0 T1→T2双分支选择→T3终极车魂核心完整三阶进化链路', () => {
  const meta = createInitialMeta();
  meta.vaultCash = 420000;
  const run = newRunPastPrologue(meta, { originId: 'worker', fingerId: 'space', carId: 'supercar' });
  if (run.pendingEvent) chooseEventOption(run, meta, 0);
  doPrepAction(run, meta, 'skip_to_day8');
  chooseEventOption(run, meta, 0);

  assert.equal(computeVehicleStats(run, meta).hasLowClearanceRisk, true);
  run.scrap = 400;
  run.techChips = 10;
  run.bioCrystals = 10;

  assert.equal(installChassisUpgrade(run, meta, 'plow').ok, true);
  assert.equal(installChassisUpgrade(run, meta, 'rail_cannon').ok, true);
  assert.equal(getEvolutionStatus(run).canEvolve, true);

  // 选择分支 2: 暗夜幻影 · 脉冲超跑
  const evoRes = evolveVehicle(run, meta, 'sc_phantom');
  assert.equal(evoRes.ok, true);
  assert.equal(run.evolvedBranch, 'sc_phantom');
  assert.equal(getVehicleDisplay(run).tierNum, 2);
  assert.ok(getVehicleDisplay(run).imageUrl.endsWith('car_supercar.jpg'));
  assert.equal(computeVehicleStats(run, meta).hasLowClearanceRisk, false);

  // 突破 T3 终极车魂核心！
  assert.equal(getT3Status(run).canUnlock, true);
  const t3Res = upgradeVehicleT3(run, meta);
  assert.equal(t3Res.ok, true);
  assert.equal(run.t3Unlocked, true);
  assert.equal(getVehicleDisplay(run).tierNum, 3);
  assert.ok(meta.unlockedAchievements.includes('ach_t3_core'));
});

test('v3.0 四大怪物谱系弱点克制、战术炸弹装填、纳米修甲与主动区域狩猎（限2次/天）', () => {
  const meta = createInitialMeta();
  meta.vaultCash = 250000;
  const run = newRunPastPrologue(meta, { originId: 'sapper', fingerId: 'space', carId: 'cybertruck' });
  doPrepAction(run, meta, 'skip_to_day8');
  chooseEventOption(run, meta, 0);

  run.scrap = 300;
  run.fuel = 100;
  installChassisUpgrade(run, meta, 'rail_cannon'); // 克制 mech
  run.items.it_emp = 2;
  run.items.it_nanokit = 1;

  // 装填 EMP 脉冲雷 -> 对 mech 克制加成飙升
  const before = getFactionCounterInfo(run, meta, 'mech');
  assert.equal(armTacticalItem(run, 'it_emp').ok, true);
  const after = getFactionCounterInfo(run, meta, 'mech');
  assert.ok(after.bonusPct >= before.bonusPct + 45);

  // 发起区域狩猎（v5.0：直接切入多回合战术车战！）
  const z1Mons = getZoneMonsters(run.km);
  assert.ok(z1Mons.length >= 4);
  const mechMon = z1Mons.find((m) => m.faction === 'mech');
  assert.equal(startMonsterHunt(run, meta, mechMon.id).ok, true);
  assert.ok(run.activeCombat);
  // 战斗中投掷 EMP 脉冲雷清盾并瘫痪敌人，再托管收尾
  assert.equal(executeCombatTurn(run, meta, 'item', 'it_emp').ok, true);
  assert.equal(run.items.it_emp, 1);
  if (run.activeCombat) assert.equal(autoResolveCombat(run, meta).ok, true);
  assert.equal(run.activeCombat, null);

  // 第 2 次狩猎允许，拉烟脱离后，第 3 次（同天）被限次拦截！
  assert.equal(startMonsterHunt(run, meta, z1Mons[0].id).ok, true);
  assert.equal(executeCombatTurn(run, meta, 'flee').ok, true);
  assert.equal(startMonsterHunt(run, meta, z1Mons[1].id).ok, false);

  // 纳米速修贴片随时回血
  run.armor = 20;
  assert.equal(useNanoRepairKit(run, meta).ok, true);
  assert.ok(run.armor >= 100);
});

test('v3.0 废土五大特种商店交易（军火/商队/基因诊所/地堡工坊/黑匣典当）', () => {
  const meta = createInitialMeta();
  const run = newRunPastPrologue(meta, { originId: 'worker', fingerId: 'space', carId: 'wuling' });
  doPrepAction(run, meta, 'skip_to_day8');
  chooseEventOption(run, meta, 0);

  run.scrap = 200;
  run.goldLoot = 20;
  run.bioCrystals = 10;
  run.techChips = 10;

  // 1. 军火黑市买燃烧弹
  assert.equal(buyHighwayShopOffer(run, meta, 'shop_arms', 'arm_thermite').ok, true);
  assert.equal(run.items.it_thermite, 2);

  // 2. 基因诊所买永久战力强化
  const pow0 = computeVehicleStats(run, meta).combatPower;
  assert.equal(buyHighwayShopOffer(run, meta, 'shop_bio', 'bio_power').ok, true);
  assert.equal(computeVehicleStats(run, meta).combatPower, pow0 + 18);

  // 3. 地堡工坊买限量挂钩扩容（限1次）
  const maxTr0 = computeVehicleStats(run, meta).maxTrailers;
  assert.equal(buyHighwayShopOffer(run, meta, 'shop_garage', 'gar_hitch').ok, true);
  assert.equal(computeVehicleStats(run, meta).maxTrailers, maxTr0 + 1);
  assert.equal(buyHighwayShopOffer(run, meta, 'shop_garage', 'gar_hitch').ok, false);

  // 4. 黑匣典当行买跨世离岸黄金凭证写入托管信托
  const trust0 = run.pendingVaultDeposit;
  assert.equal(buyHighwayShopOffer(run, meta, 'shop_blackbox', 'bb_trust_bond').ok, true);
  assert.equal(run.pendingVaultDeposit, trust0 + 45000);

  // 5. 流浪商队买柴油并触发 5 次交易成就
  assert.equal(buyHighwayShopOffer(run, meta, 'shop_supply', 'sup_fuel_scrap').ok, true);
  assert.ok(meta.unlockedAchievements.includes('ach_shop_5'));
});

test('v3.0 单局序列化读档、公路防无限搜刮、羁绊与 S+ 真结局结算', () => {
  const meta = createInitialMeta();
  meta.vaultCash = 1100000;
  meta.fingerLevels.chrono = 1;
  meta.trailerBlueprints.tr_reactor = 1;
  meta.trailerBlueprints.tr_railgun = 1;
  meta.trailerBlueprints.tr_greenhouse = 1;

  const run = newRunPastPrologue(meta, { originId: 'professor', fingerId: 'chrono', carId: 'mining_rig' });
  assert.equal(run.carId, 'mining_rig');
  assert.ok(meta.unlockedAchievements.includes('ach_mining_rig'));
  if (run.pendingEvent) chooseEventOption(run, meta, 0);

  run.bioCrystals = 5;
  run.techChips = 4;
  const restored = deserializeRun(JSON.parse(JSON.stringify(serializeRun(run))));
  assert.equal(restored.bioCrystals, 5);
  assert.equal(restored.techChips, 4);

  doPrepAction(run, meta, 'skip_to_day8');
  chooseEventOption(run, meta, 0);
  run.fuel = 100;
  assert.equal(scavengeStop(run, meta).ok, true);
  assert.equal(scavengeStop(run, meta).ok, false);

  run.scrap = 300;
  assert.equal(attachTrailer(run, meta, 'tr_reactor').ok, true);
  assert.equal(attachTrailer(run, meta, 'tr_greenhouse').ok, true);
  assert.equal(attachTrailer(run, meta, 'tr_railgun').ok, true);
  moveTrailerOrder(run, meta, 2, -1);
  assert.ok(computeVehicleStats(run, meta).activeSynergies.some((s) => s.id === 'syn_overclock'));

  run.fuel = 500;
  run.food = 100;
  run.armor = 500;
  run.hasWeatherTruth = true;
  run.km = TARGET_SANCTUARY_KM - 5;
  run.defeatedBosses = HIGHWAY_ZONES.map((z) => z.id); // 五个守关都打过才算抵达终点
  run.pendingEvent = null;
  const fin = driveForward(run, meta);
  assert.equal(fin.ended, true);
  assert.equal(run.ending.grade, 'S+');
});

test('空投箱抽卡硬保底', () => {
  const meta = createInitialMeta();
  meta.supplyKeys = 40;
  assert.ok(rollGacha(meta, 'supply', 40).results.some((d) => d.rarity === 'gold' || d.rarity === 'red'));
  meta.blackboxKeys = 30;
  assert.ok(rollGacha(meta, 'blackbox', 30).results.some((d) => d.rarity === 'red' || d.rarity === 'gold'));
});

test('v4.0 6条连贯故事链前后因果记忆 + 势力声望折扣 + 跨世科技树 + 灾变解锁 + 无尽极夜远征', () => {
  assert.equal(ASCENSION_TIERS.length, 11);
  assert.equal(WASTELAND_FACTIONS.length, 4);
  assert.equal(TECH_TREE.length, 12);
  assert.equal(STORY_ARCS_META.length, 8);

  const meta = createInitialMeta();
  meta.runs = 2; // 触发第 2 世+ 的轮回故事链
  meta.blueprintPts = 30;
  assert.equal(upgradeTechNode(meta, 'tc_hunt_license').ok, true);
  assert.equal(getDailyHuntLimit(meta), 3);
  assert.equal(upgradeTechNode(meta, 'tc_rep_start').ok, true);

  const run = newRunPastPrologue(meta, { originId: 'demolition', fingerId: 'space', carId: 'wuling', ascension: 0 });
  assert.equal(run.rep.caravan, 8);
  doPrepAction(run, meta, 'skip_to_day8');
  chooseEventOption(run, meta, 0); // 溅黑雪 -> 设 worldFlags.ex_abandoned = true!
  assert.equal(run.worldFlags.ex_abandoned, true);

  // 验证商盟声望 >= 30 享受废土商店 8 折
  const armsOffer = HIGHWAY_SHOPS[0].offers[0];
  const costBefore = getHighwayOfferCost(run, meta, 'shop_arms', armsOffer);
  run.rep.caravan = 35;
  const costAfter = getHighwayOfferCost(run, meta, 'shop_arms', armsOffer);
  assert.ok(costAfter < costBefore);

  // 验证主线故事链 1→2→3 因果联动（前置线索解锁零伤破解选项）
  run.km = 100;
  const m1 = getNextStoryArcEvent(run, meta);
  assert.equal(m1.id, 'arc_meteor_s1');
  run.pendingEvent = m1;
  chooseEventOption(run, meta, 0);
  assert.equal(run.worldFlags.meteor_trace, true);

  run.km = 245;
  const m2 = getNextStoryArcEvent(run, meta);
  assert.equal(m2.id, 'arc_meteor_s2');
  assert.ok(m2.choices[0].label.includes('前置线索联动'));
  run.pendingEvent = m2;
  chooseEventOption(run, meta, 0);
  assert.equal(run.worldFlags.coldcore_freq, true);

  // 验证复仇链第 3 幕记住第 8 天放逐选择
  run.arcProgress.arc_bio = 1;
  run.arcProgress.arc_faction = 1;
  run.arcProgress.arc_loop = 1;
  run.km = 445;
  const g3 = getNextStoryArcEvent(run, meta);
  assert.equal(g3.id, 'arc_grudge_s3');
  assert.ok(g3.title.includes('林薇薇联手周豪设伏复仇'));

  // 验证通关 1000km 解锁灾变 1 级，并一键开启无尽极夜远征！
  run.fuel = 500;
  run.food = 100;
  run.armor = 500;
  run.km = TARGET_SANCTUARY_KM - 5;
  run.defeatedBosses = HIGHWAY_ZONES.map((z) => z.id); // 五个守关都打过才算抵达终点
  run.pendingEvent = null;
  const fin = driveForward(run, meta);
  assert.equal(fin.ended, true);
  assert.equal(run.ending.canEnterEndless, true);
  assert.equal(meta.maxAscensionUnlocked, 1);

  const endRes = enterEndlessMode(run, meta);
  assert.equal(endRes.ok, true);
  assert.equal(run.endlessMode, true);
  assert.equal(run.phase, 'highway');
  run.km = 1260;
  driveForward(run, meta);
  assert.equal(run.pendingEvent?.id, 'endless_boss_1');
});

test('v5.0 真实失温热力学、货舱超载、3选1分支路线、守关Boss不可绕过与多回合打断车战', () => {
  const meta = createInitialMeta();
  const run = newRunPastPrologue(meta, { originId: 'worker', fingerId: 'space', carId: 'wuling' });
  doPrepAction(run, meta, 'skip_to_day8');
  chooseEventOption(run, meta, 0);

  // 1. 裸车无柴暖在 -42℃ 下车内必零下失温！
  const coldStats = computeVehicleStats(run, meta);
  assert.ok(coldStats.insideTemp < 0, `裸五菱第8天车内温度应 < 0℃，实际 ${coldStats.insideTemp}`);

  // 2. 货舱超载物理惩罚（五菱 maxCargo=52，塞满废铁必触发超载 +25% 油耗！）
  const burnBefore = coldStats.fuelBurn;
  run.scrap = 300;
  const overStats = computeVehicleStats(run, meta);
  assert.equal(overStats.isOverloaded, true);
  assert.ok(overStats.fuelBurn > burnBefore, '超载必须增加油耗');

  // 3. 3选1 分支路线图生成与节点选择
  const nodes = generateRouteChoices(run, meta);
  assert.equal(nodes.length, 3);
  run.routeChoices = nodes;
  const rRes = chooseRouteNode(run, meta, 1); // 废弃油库
  assert.equal(rRes.ok, true);

  // 4. 守关 Boss 封锁线不可被避风驿站绕过
  run.pendingEvent = null;
  run.activeCombat = null;
  run.km = 175;
  run.fuel = 80;
  run.armor = 100;
  run.routeChoices = [
    { id: 'oasis', kind: 'oasis', title: '避风驿站', kmDelta: 10, fuelMult: 0.85, desc: 'test' },
  ];
  chooseRouteNode(run, meta, 0);
  assert.ok(run.pendingEvent && run.pendingEvent.isBoss, '即使选避风驿站也不可绕过 180km 战区守关 Boss！');

  // 5. 多回合战术车战：蓄力重击被【破冰冲撞】精准打断零掉血
  run.pendingEvent = null;
  startTacticalCombat(run, meta, {
    title: '测试机甲', enemyName: '测试炮蛛', faction: 'mech', isBoss: false, power: 50, rewards: { techChips: 2 },
  });
  run.activeCombat.intent = { type: 'heavy', dmg: 40, label: '蓄力重击' };
  run.installedUpgrades.push('plow'); // 撞角零反震
  const hpBefore = run.armor;
  const turnRes = executeCombatTurn(run, meta, 'ram');
  assert.equal(turnRes.ok, true);
  assert.equal(run.armor, hpBefore, '有撞角并打断蓄力重击时本回合应零掉血！');
});

test('v6.0 座驾过载绝技、异常状态(灼烧/感电/破绽)、Boss半血二阶段、车载工作台手搓与前7天捡漏急单', () => {
  const meta = createInitialMeta();
  const run = newRunPastPrologue(meta, { originId: 'worker', fingerId: 'space', carId: 'wuling' });

  // 1. 前7天生存体检、每日捡漏与急单包车货运
  const ready0 = getPrepReadiness(run, meta);
  assert.equal(ready0.hasWarmth, false);
  const deal = getTodayFlashDeal(run);
  assert.ok(deal && !deal.bought);
  const cashBeforeDeal = run.cash;
  assert.equal(buyPrepFlashDeal(run, meta).ok, true);
  assert.equal(cashBeforeDeal - run.cash, deal.cost, '限时捡漏应按原价*(1-折扣)扣款而非错误乘以0');
  assert.equal(getTodayFlashDeal(run).bought, true);

  const cash0 = run.cash;
  assert.equal(doPrepHustle(run, meta).ok, true);
  assert.ok(run.cash > cash0 + 9000);

  // 2. 进第8天：车载工作台手搓燃烧弹
  if (run.pendingEvent) chooseEventOption(run, meta, 0);
  doPrepAction(run, meta, 'skip_to_day8');
  chooseEventOption(run, meta, 0);
  run.scrap = 60;
  const th0 = run.items.it_thermite || 0;
  assert.equal(craftTacticalRecipe(run, meta, 'cr_thermite').ok, true);
  assert.equal(run.items.it_thermite, th0 + 2);

  // 3. 多回合车战：打断重击挂【破绽】 + 过载 100% 释放座驾专属绝技 + Boss 半血二阶段狂暴！
  assert.equal(getVehicleUltimate('supercar').id, 'drift_barrage');
  assert.equal(getVehicleUltimate('mining_rig').id, 'dreadnought_salvo');
  run.fuel = 50;
  run.armor = 100;
  startTacticalCombat(run, meta, {
    title: '测试Boss', enemyName: '测试霸主', faction: 'human', isBoss: true, power: 80, rewards: { goldLoot: 3 },
  });
  run.activeCombat.intent = { type: 'heavy', dmg: 30, label: '蓄力重击' };
  executeCombatTurn(run, meta, 'ram');
  assert.ok(run.activeCombat.statuses.exposed >= 1, '撞击打断重击必须挂上【破绽】状态');
  assert.ok(run.activeCombat.overdrive >= 40, '打断重击应充能 >= 40%');

  // 满充能释放绝技并把 Boss 打进半血触发二阶段狂暴！
  run.activeCombat.overdrive = 100;
  run.activeCombat.enemyHp = Math.round(run.activeCombat.enemyMaxHp * 0.55);
  executeCombatTurn(run, meta, 'ult');
  if (run.activeCombat) {
    assert.equal(run.activeCombat.phase2Triggered, true, 'Boss 半血以下必须触发二阶段狂暴');
    assert.equal(run.activeCombat.intent.type, 'heavy', 'Boss 二阶段应预告毁灭蓄力重击');
  }
});

test('v8.0 出身/载具/16金手指逐个解锁与钻石直购、真实买车扣款与汽修改装真实耗时', () => {
  const meta = createInitialMeta();
  assert.equal(meta.diamonds, 120);

  // 1. 初始仅解锁 1 个出身、4 辆入门载具、1 个金手指
  assert.equal(isOriginUnlocked(meta, 'worker'), true);
  assert.equal(isOriginUnlocked(meta, 'dealer'), false);
  assert.equal(isCarUnlocked(meta, 'bicycle'), true);
  assert.equal(isCarUnlocked(meta, 'ebike'), true);
  assert.equal(isCarUnlocked(meta, 'tricycle'), true);
  assert.equal(isCarUnlocked(meta, 'wuling'), true);
  assert.equal(isCarUnlocked(meta, 'supercar'), false);
  assert.equal(isFingerUnlocked(meta, 'space'), true);
  assert.equal(isFingerUnlocked(meta, 'blackbox'), false);
  assert.equal(isFingerUnlocked(meta, 'vip_blackcard'), false);

  // 2. 钻石直购出身、车辆与金手指，精准扣钻
  const uOrg = unlockOriginWithDiamonds(meta, 'dealer'); // 80钻
  assert.equal(uOrg.ok, true);
  assert.equal(meta.diamonds, 40);
  assert.equal(isOriginUnlocked(meta, 'dealer'), true);

  meta.diamonds = 2000;
  const uCar = unlockCarWithDiamonds(meta, 'supercar');
  assert.equal(uCar.ok, true);
  assert.equal(isCarUnlocked(meta, 'supercar'), true);

  const uFin = unlockOrUpgradeFingerWithDiamonds(meta, 'vip_blackcard');
  assert.equal(uFin.ok, true);
  assert.equal(isFingerUnlocked(meta, 'vip_blackcard'), true);

  // 3. 买车真实精准扣款：普通打工人 ¥26,000 买 雅迪电动车(¥3,800) → 精准剩 ¥22,200
  const meta2 = createInitialMeta();
  const runBike = newRunPastPrologue(meta2, { originId: 'worker', fingerId: 'space', carId: 'ebike' });
  assert.equal(runBike.carId, 'ebike');
  assert.equal(runBike.cash, 26000 - 3800);

  // 4. 4S 店置换新车：未解锁车型被拦截，已解锁车型精准扣净差价并耗 18h
  runBike.cash = 900000;
  assert.equal(buyOrUpgradeVehicle(runBike, meta2, 'supercar').ok, false, '未解锁车型不可在4S店购买');
  const cashBeforeUpgrade = runBike.cash;
  const hrsBeforeUpgrade = runBike.hoursLeft;
  const upRes = buyOrUpgradeVehicle(runBike, meta2, 'wuling');
  assert.equal(upRes.ok, true);
  assert.equal(runBike.carId, 'wuling');
  assert.equal(hrsBeforeUpgrade - runBike.hoursLeft, 18, '4S店提车必须耗时 18h');
  assert.ok(cashBeforeUpgrade - runBike.cash > 14000, '4S店置换五菱必须扣除净差价');

  // 5. 汽修改装必须扣除真实施工工时（驻车柴暖 = 12h，雪地胎 = 16h）且刷新天数
  const hrsBeforeMod = runBike.hoursLeft;
  const modRes = installChassisUpgrade(runBike, meta2, 'heater');
  assert.equal(modRes.ok, true);
  assert.equal(hrsBeforeMod - runBike.hoursLeft, 12, '安装驻车柴暖必须消耗 12h 施工时间');

  // 6. 剩 10h 时装需 16h 的雪地胎 → 精准归零并切入第 8 天大断电！
  runBike.hoursLeft = 10;
  const modTrans = installChassisUpgrade(runBike, meta2, 'snow_tires');
  assert.equal(modTrans.ok, true);
  assert.equal(modTrans.transitioned, true);
  assert.equal(runBike.phase, 'highway');
  assert.equal(runBike.hoursLeft, 0);

  // 7. 验证 6 个新增金手指运行稳定（如 极寒主宰 & 移动黑卡）
  const meta3 = createInitialMeta();
  meta3.fingerLevels.vip_blackcard = 1;
  meta3.fingerLevels.furnace_god = 1;
  const runVip = newRunPastPrologue(meta3, { originId: 'worker', fingerId: 'vip_blackcard', carId: 'wuling' });
  assert.equal(runVip.cash, 26000 + 35000 - 18000);
  const runFurnace = newRunPastPrologue(meta3, { originId: 'worker', fingerId: 'furnace_god', carId: 'wuling' });
  doPrepAction(runFurnace, meta3, 'skip_to_day8');
  chooseEventOption(runFurnace, meta3, 0);
  assert.ok(computeVehicleStats(runFurnace, meta3).insideTemp > 0, '永燃柴暖炉金手指应令裸车第8天保持温暖');
});

test('v8.1 全量零资源防卡死审计 + 决策得失结构化反馈 + 兜底安全撤离', () => {
  const zeroRun = {
    cash: 0, fuel: 0, food: 0, scrap: 0, med: 0, morale: 50, armor: 50,
    goldLoot: 0, bioCrystals: 0, techChips: 0, intel: new Set(), crew: [],
    grudges: [{ name: '林薇薇' }], installedUpgrades: [], trailers: [],
    worldFlags: {}, arcProgress: {}, rep: { caravan: 0, military: 0, survivor: 0, syndicate: 0 },
    items: {}, shopBuffs: {}, stance: 'normal', km: 500,
  };
  const allEvents = [
    ...PREP_EVENTS,
    buildPrestigeCarEvent('测试车'),
    buildDay8ClimaxEvent(zeroRun),
    ...HIGHWAY_EVENTS,
    ...HIGHWAY_ZONES.map((z) => buildZoneBossEvent(z)),
    ...PLAYER_MIRRORS.map((m) => buildMirrorEncounterEvent(m)),
    ...WRECK_NOTES.map((w) => buildWreckEvent(w)),
    ...MONSTER_CATALOG.map((m) => buildMonsterEncounterEvent(m, true)),
  ];
  for (const ev of allEvents) {
    const playable = ev.choices.filter((c) => !(c.costCash && zeroRun.cash < c.costCash) && !(c.check && !c.check(zeroRun)));
    assert.ok(playable.length >= 1, `事件 ${ev.id} (${ev.title}) 在零资源下无可选保底选项，存在卡死风险！`);
  }

  // 验证决策后自动生成精准得失清单（获得/失去）与反馈卡片
  const meta = createInitialMeta();
  const run = newRunPastPrologue(meta, { originId: 'worker', fingerId: 'space', carId: 'ebike' });
  run.cash = 10000;
  run.pendingEvent = PREP_EVENTS.find((e) => e.id === 'prep_mechanic');
  const res = chooseEventOption(run, meta, 1); // 花 ¥6,000 换 +28 废铁
  assert.equal(res.ok, true);
  assert.ok(res.deltas.some((d) => d.label === '现金' && d.kind === 'loss' && d.amountText === '-¥6,000'));
  assert.ok(res.deltas.some((d) => d.label === '废铁' && d.kind === 'gain' && d.amountText === '+28'));
  assert.ok(run.lastEventOutcome && run.lastEventOutcome.deltas.length >= 2);
  clearEventOutcome(run);
  assert.equal(run.lastEventOutcome, null);

  // 验证极端合成全锁事件可通过 dismissPendingEvent 安全退出
  run.cash = 0;
  run.pendingEvent = {
    id: 'synth_locked',
    title: '测试全锁事件',
    choices: [{ label: '花100万', costCash: 1000000, effect: () => 'x' }],
  };
  const dis = dismissPendingEvent(run);
  assert.equal(dis.ok, true);
  assert.equal(run.pendingEvent, null);
  assert.ok(run.lastEventOutcome);
});

test('v10.0 大世界编年史、全阶段全球短波聊天、深度NPC对话与五大极寒多层副本全链路', () => {
  const meta = createInitialMeta();
  const run = newRunPastPrologue(meta, { originId: 'worker', fingerId: 'space', carId: 'ebike' });

  // 1. 世界编年史 + 灾前全球频道
  const chr0 = getWorldChronicleState(run, meta);
  assert.equal(chr0.totalCount, 9);
  assert.ok(chr0.currentChapter.id === 'chr_d1');
  const prepMsgs = refreshGlobalChat(run, meta);
  assert.ok(prepMsgs.length >= 5);
  assert.equal(sendGlobalChatAction(run, meta, 'flex_car').ok, true);
  assert.equal(interactGlobalChatPost(run, meta, 'gci_prep_tip').ok, true);

  // 2. 深度 NPC 对话（4大势力首领随阶段动态适配）
  const convPrep = getNpcConversation(run, meta, 'npc_luchen');
  assert.ok(convPrep && convPrep.greeting.includes('囤'));
  assert.equal(chooseNpcTopic(run, meta, 'npc_luchen', 't_world').ok, true);
  assert.equal(chooseNpcTopic(run, meta, 'npc_luchen', 't_world').ok, false, '同话题不可无限重复刷');

  // 3. 切入第 8 天，验证全球频道与 NPC 对话自动切换至冰封死城阶段！
  doPrepAction(run, meta, 'skip_to_day8');
  chooseEventOption(run, meta, 0);
  const hwMsgs = refreshGlobalChat(run, meta);
  assert.equal(run.chatStageKey, 'zone1');
  assert.ok(hwMsgs.some((m) => m.interactiveId === 'gci_hw_sos' || m.sender.includes('死城') || m.sender.includes('老王') || m.highlight));
  const convZone1 = getNpcConversation(run, meta, 'npc_luchen');
  assert.ok(convZone1.greeting.includes('冰封死城'));

  // 4. 极寒多层副本全通关（普通 T1 -> 3层推进 -> 关底 Boss 战 -> 自动通关解锁 T2 困难 + 奖钻石/蓝图！）
  run.fuel = 80;
  run.armor = 500;
  run.shopBuffs.attack = 300;
  const diaBefore = meta.diamonds;
  assert.equal(enterDungeon(run, meta, 'dng_coldchain', 1).ok, true);
  assert.equal(run.activeDungeon.roomIdx, 0);
  assert.equal(resolveDungeonRoom(run, meta, 1).ok, true); // 第1层解密无伤
  assert.equal(run.activeDungeon.roomIdx, 1);
  assert.equal(resolveDungeonRoom(run, meta, 1).ok, true); // 第2层绕过
  assert.equal(run.activeDungeon.roomIdx, 2);
  assert.equal(resolveDungeonRoom(run, meta, 0).ok, true); // 第3层 Boss 战！
  assert.ok(run.activeCombat);
  autoResolveCombat(run, meta);
  assert.equal(run.activeDungeon, null, '击败副本关底 Boss 必须自动完成副本结算');
  assert.equal(meta.dungeonClears.dng_coldchain, 1, '通关 T1 必须解锁困难 T2 资格');
  assert.ok(meta.diamonds >= diaBefore + 25, '副本通关必须发放钻石奖励');

  // 5. 副本搜打撤安全撤离测试（进入 T2 困难搜完第1层后携宝撤离）
  assert.equal(enterDungeon(run, meta, 'dng_coldchain', 2).ok, true);
  assert.equal(resolveDungeonRoom(run, meta, 1).ok, true);
  assert.equal(extractDungeon(run, meta).ok, true);
  assert.equal(run.activeDungeon, null);
});

test('v11.0 55座深度副本完整性 + 110幕联通故事链防卡死 + 全球频道自由发言与NPC互怼 + 12位NPC自由深聊', () => {
  // 1. 55 座副本完整性与零破图验证
  assert.equal(DUNGEONS_55.length, 55);
  for (const d of DUNGEONS_55) {
    assert.ok(d.banner && !d.banner.includes('undefined'), `副本 ${d.id} 缺少 banner`);
    assert.ok(d.rooms.length >= 3, `副本 ${d.id} 至少 3 层`);
    for (const rm of d.rooms) {
      assert.ok(rm.choices.some((c) => !c.reqIntel && !c.reqFlag && !c.costFood && !c.costFuel), `副本 ${d.id} 房间缺少保底选项`);
    }
  }

  // 2. 12 条跨阶段联通故事链共 110 幕，且全部可顺序推进零卡死！
  assert.equal(STORY_ARCS_12_META.length, 12);
  assert.ok(TOTAL_SAGA_CHAPTERS >= 110, `应有 110+ 幕联通故事，实际 ${TOTAL_SAGA_CHAPTERS}`);
  assert.equal(SAGA_CHAPTER_SEEDS.length, 86);
  const meta = createInitialMeta();
  meta.runs = 2;
  const run = newRunPastPrologue(meta, { originId: 'worker', fingerId: 'space', carId: 'ebike' });
  doPrepAction(run, meta, 'skip_to_day8');
  chooseEventOption(run, meta, 0);
  run.km = 995;
  const saga1 = getNextSagaChapter(run, meta);
  assert.ok(saga1 && saga1.isStoryArc && saga1.choices.length >= 2);
  run.pendingEvent = saga1;
  assert.equal(chooseEventOption(run, meta, 0).ok, true);
  assert.ok(run.recentWorldEvents.length >= 1, '完成故事链必须记录最近世界动态供全服频道热议');

  // 3. 玩家在「全球短波频道」自由输入发言 → 多位 NPC 实时接话 + 互相 @对话！
  const chatBefore = run.globalChat.length;
  const gRes = sendGlobalChatMessage(run, meta, '@鸦爷 我刚打完剧情怎么快速暴富？');
  assert.equal(gRes.ok, true);
  assert.ok(run.globalChat.length >= chatBefore + 3, '玩家发言后必须产生玩家消息 + 至少2位NPC互相接话回复');
  assert.ok(run.globalChat.some((m) => m.isPlayer && m.text.includes('@鸦爷')));
  assert.ok(run.globalChat.some((m) => !m.isPlayer && m.text.includes('@鸦爷')));

  // 4. 12 位深度 NPC 自由输入聊天 + 低油紧急援助 + 持久聊天记录！
  assert.equal(ALL_WORLD_NPCS.length, 7); // + 5 车组专家 = 12 位
  run.fuel = 10;
  const nRes = sendNpcChatMessage(run, meta, 'npc_laowang', '老王我没油了怎么办！');
  assert.equal(nRes.ok, true);
  assert.ok(run.fuel >= 18, '低油向 NPC 求助应触发紧急 +8L 柴油援助');
  const convAfter = getNpcConversation(run, meta, 'npc_laowang');
  assert.ok(convAfter.chatLog.length >= 2, 'NPC 必须持久保留与玩家的自由聊天历史');
});

test('v11.1 55座极寒副本 100% 独立手写唯一性审计 + 改装件捷径门禁 + 零模板零卡死验证', () => {
  assert.equal(DUNGEONS_55.length, 55, '必须正好 55 座副本');
  const validUpgrades = new Set(CHASSIS_UPGRADES.map((u) => u.id));
  const ids = new Set();
  const names = new Set();
  const envEffects = new Set();
  const roomTitles = new Set();
  const roomDescs = new Set();
  const bossNames = new Set();
  let totalRooms = 0;
  let upgradeShortcutCount = 0;

  for (const d of DUNGEONS_55) {
    assert.ok(!ids.has(d.id), `重复副本 ID: ${d.id}`);
    ids.add(d.id);
    assert.ok(!names.has(d.name), `重复副本名: ${d.name}`);
    names.add(d.name);
    assert.ok(d.envEffect && d.envEffect.length >= 12, `副本 ${d.id} 缺少专属环境机制 envEffect`);
    assert.ok(!envEffects.has(d.envEffect), `重复环境机制: ${d.id} -> ${d.envEffect}`);
    envEffects.add(d.envEffect);
    assert.ok(d.banner && !d.banner.includes('undefined'), `副本 ${d.id} banner 非法`);

    let hasBoss = false;
    for (const rm of d.rooms) {
      totalRooms += 1;
      assert.ok(rm.banner && !rm.banner.includes('undefined'), `副本 ${d.id} 房间 ${rm.title} banner 非法`);
      assert.ok(!roomTitles.has(rm.title), `重复房间标题: ${d.id} -> ${rm.title}`);
      roomTitles.add(rm.title);
      assert.ok(!roomDescs.has(rm.desc), `重复房间文案: ${d.id} -> ${rm.title}`);
      roomDescs.add(rm.desc);

      // 每个房间必须至少有 1 个无前置条件、无消耗的保底选项，防止任何状态软锁！
      const hasSafeChoice = rm.choices.some((c) => !c.reqIntel && !c.reqFlag && !c.reqUpgrade && !c.costFood && !c.costFuel);
      assert.ok(hasSafeChoice, `副本 ${d.id} 房间「${rm.title}」缺少无条件保底选项`);

      for (const ch of rm.choices) {
        if (ch.reqUpgrade) {
          assert.ok(validUpgrades.has(ch.reqUpgrade), `副本 ${d.id} 引用无效改装件 reqUpgrade: ${ch.reqUpgrade}`);
          upgradeShortcutCount += 1;
        }
        if (ch.isBoss) {
          hasBoss = true;
          assert.ok(!bossNames.has(ch.enemyName), `重复关底 Boss 名: ${d.id} -> ${ch.enemyName}`);
          bossNames.add(ch.enemyName);
        }
      }
    }
    assert.ok(hasBoss, `副本 ${d.id} 缺少关底 Boss`);
  }

  assert.equal(envEffects.size, 55, '55 座副本必须拥有 55 种完全不同的环境机制');
  assert.equal(bossNames.size, 55, '55 座副本必须拥有 55 位完全不同的关底 Boss');
  assert.equal(roomTitles.size, totalRooms, '全部房间标题必须 100% 唯一');
  assert.equal(roomDescs.size, totalRooms, '全部房间文案必须 100% 唯一');
  assert.ok(totalRooms >= 167, `应有至少 167 个独立房间（含 2 座 4 层史诗团本），实际 ${totalRooms}`);
  assert.ok(upgradeShortcutCount >= 25, `应有充足改装件联动捷径，实际 ${upgradeShortcutCount}`);

  // 实测 reqUpgrade 改装件捷径门禁：未装紫外强光拦截，装上后放行！
  const meta = createInitialMeta();
  const run = newRunPastPrologue(meta, { originId: 'worker', fingerId: 'space', carId: 'wuling' });
  doPrepAction(run, meta, 'skip_to_day8');
  chooseEventOption(run, meta, 0);
  run.km = 20;
  run.fuel = 80;
  assert.equal(enterDungeon(run, meta, 'dng_02', 1).ok, true); // 地铁3号线停尸站，第1层选项0需要 searchlight
  const blocked = resolveDungeonRoom(run, meta, 0);
  assert.equal(blocked.ok, false, '未安装紫外强光时必须拦截改装捷径');
  assert.ok(blocked.msg.includes('紫外'), `拦截提示应包含具体改装件名，实际: ${blocked.msg}`);
  run.installedUpgrades.push('searchlight');
  const allowed = resolveDungeonRoom(run, meta, 0);
  assert.equal(allowed.ok, true, '安装紫外强光后应允许走零伤改装捷径');
  assert.equal(run.activeDungeon.roomIdx, 1);
});
