// 生涯曲线测量（由 bot-100h-sim 改写）
// v4.0 机器人深度长线游玩测试（500+ 局模拟 + 100小时+ 游玩时长与难度曲线量化验证）
// 模拟真实玩家从零开号 → 征服灾变 0→10 级 → 收集 12 车 / 24 分支 / 12 T3 / 6 故事链 / 16 怪图鉴与大师 / 12 科技树 / 14 结局 / 无尽极夜深渊！
import assert from 'node:assert/strict';
// SEED=数字：固定随机数，前后改动可以对比（不设就是真随机）
if (process.env.SEED) {
  let a = Number(process.env.SEED) >>> 0;
  Math.random = () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
import {
  ORIGINS,
  GOLDEN_FINGERS,
  VEHICLE_CATALOG,
  CHASSIS_UPGRADES,
  TRAILER_CATALOG,
  TECH_TREE,
  HEIRLOOM_UPGRADES,
  MONSTER_CATALOG,
  STORY_ARCS_META,
  ENDINGS_CATALOG,
} from '../src/data/catalog.js';
import {
  createInitialMeta,
  createNewRun,
  computeVehicleStats,
  getEvolutionStatus,
  getT3Status,
  evolveVehicle,
  upgradeVehicleT3,
  upgradeTechNode,
  upgradeHeirloom,
  getDailyHuntLimit,
  armTacticalItem,
  useNanoRepairKit,
  getZoneMonsters,
  startMonsterHunt,
  buyHighwayShopOffer,
  buyPrepMarketItem,
  executeCashOut,
  depositCashToVault,
  doPrepAction,
  installChassisUpgrade,
  attachTrailer,
  driveForward,
  chooseRouteNode,
  chooseRelic,
  executeCombatTurn,
  scavengeStop,
  campRepair,
  chooseEventOption,
  setDrivingStance,
  enterEndlessMode,
  rollGacha,
  checkDefeat,
  reviveRun,
  autoDriveLeg,
  settleDrivingLeg,
  useAutoDriveCard,
  isCarUnlocked,
  isOriginUnlocked,
} from '../src/engine/gameEngine.js';

import { botResolveLeg } from '../src/ui/encounterUI.js?v=132';
import { rollSupplyPool } from '../src/engine/heroEngine.js?v=132';
import { HERO_WEAPONS, HERO_COATS, BEDDING } from '../src/data/heroItems.js?v=132';

function assertHealthy(run, meta, tag) {
  const nums = ['hoursLeft', 'day', 'km', 'cash', 'armor', 'fuel', 'food', 'scrap', 'med', 'morale', 'goldLoot', 'bioCrystals', 'techChips'];
  for (const k of nums) {
    assert.ok(Number.isFinite(run[k]) && run[k] >= 0, `[${tag}] run.${k}=${run[k]} 异常`);
  }
  assert.ok(Number.isFinite(meta.vaultCash) && meta.vaultCash >= 0, `[${tag}] vaultCash 异常`);
  assert.ok(typeof run.lastResultText === 'string' && !run.lastResultText.includes('undefined') && !run.lastResultText.includes('NaN'), `[${tag}] 文本异常: ${run.lastResultText}`);
}

// 真实人类阅读+决策耗时估算模型（秒）：
// - 阅读/抉择剧情或怪物事件：12s
// - 前七天超市/车行/金融操作：6s
// - 公路驾驶/搜刮/修甲/姿态操作：4s
// - 改装/分支进化/逛商店/抽卡/科技研发：9s
function playOneRun(meta, { originId, fingerId, carId, ascension, tryEndless = false, branchPickMode = 0 }) {
  const run = createNewRun(meta, { originId, fingerId, carId, ascension });
  let humanSec = 45; // 开局选出身/金手指/车/灾变难度
  let eventsResolved = 0;
  let storyArcsTriggered = 0;
  let huntsDone = 0;
  let shopBuys = 0;

  // 第一幕：前 7 天筹备
  let prepGuard = 0;
  while (run.phase === 'prep' && prepGuard < 40) {
    prepGuard++;
    if (run.pendingEvent) {
      const idx = run.pendingEvent.choices.findIndex((c) => (!c.costCash || run.cash >= c.costCash) && (!c.check || c.check(run)));
      assert.equal(chooseEventOption(run, meta, Math.max(0, idx)).ok, true);
      eventsResolved++;
      humanSec += 12;
      continue;
    }
    if (!run.usedCashOuts.includes('co_gadgets') && run.cash < 30000) { executeCashOut(run, meta, 'co_gadgets'); humanSec += 6; }
    else if (!run.usedCashOuts.includes('co_credit') && run.cash < 55000) { executeCashOut(run, meta, 'co_credit'); humanSec += 6; }
    else if (!run.usedCashOuts.includes('co_mortgage') && run.cash < 70000 && ascension >= 3) { executeCashOut(run, meta, 'co_mortgage'); humanSec += 6; }
    else if (!run.installedUpgrades.includes('heater') && run.cash >= 14000) { installChassisUpgrade(run, meta, 'heater'); humanSec += 8; }
    else if (!run.installedUpgrades.includes('snow_tires') && run.cash >= 18000) { installChassisUpgrade(run, meta, 'snow_tires'); humanSec += 8; }
    else if (run.fuel < 75 && run.cash >= 18000) { buyPrepMarketItem(run, meta, 'gas_hardware', 'gh_fuel_l'); humanSec += 6; }
    else if (run.food < 16 && run.cash >= 8000) { buyPrepMarketItem(run, meta, 'supermarket', 'sm_meat'); humanSec += 6; }
    else if (run.scrap < 65 && run.cash >= 18000) { buyPrepMarketItem(run, meta, 'gas_hardware', 'gh_scrap_l'); humanSec += 6; }
    else if (run.cash >= 40000) { depositCashToVault(run, meta, 20000); doPrepAction(run, meta, 'skip_to_day8'); humanSec += 8; }
    else { doPrepAction(run, meta, 'skip_to_day8'); humanSec += 5; }
    assertHealthy(run, meta, `A${ascension}:prep`);
  }

  // 第二幕：末日公路 + 故事链 + 商路 + 狩猎 + 进化 + 无尽模式
  let hwGuard = 0;
  let enteredEndless = false;
  for (;;) {
  while (run.phase === 'highway' && hwGuard < 800) {
    hwGuard++;
    if (run.activeCombat) {
      const c = run.activeCombat;
      const stats = computeVehicleStats(run, meta);
      const bomb = c.faction === 'mutant' ? 'it_thermite' : c.faction === 'mech' ? 'it_emp' : c.faction === 'eldritch' ? 'it_flare' : 'it_ap_shell';
      if (run.armor < stats.maxArmor * 0.3 && (run.items.it_nanokit || 0) > 0) executeCombatTurn(run, meta, 'item', 'it_nanokit');
      else if (c.isBoss && (run.items[bomb] || 0) > 0) executeCombatTurn(run, meta, 'item', bomb);
      else if (c.intent.type === 'heavy' && run.fuel >= 8) executeCombatTurn(run, meta, 'ram');
      else if (c.intent.type === 'heavy') executeCombatTurn(run, meta, 'brace');
      else executeCombatTurn(run, meta, 'fire');
      humanSec += 5;
      assertHealthy(run, meta, `A${ascension}:combat`);
      continue;
    }
    if (!run.pendingEvent && Array.isArray(run.pendingRelicChoices) && run.pendingRelicChoices.length > 0) {
      chooseRelic(run, meta, run.pendingRelicChoices[0]);
      humanSec += 10;
      continue;
    }
    if (run.pendingEvent) {
      if (run.pendingEvent.isStoryArc) storyArcsTriggered++;
      const fac = run.pendingEvent.faction;
      if (fac === 'mutant' && (run.items.it_thermite || 0) > 0) armTacticalItem(run, 'it_thermite');
      else if (fac === 'mech' && (run.items.it_emp || 0) > 0) armTacticalItem(run, 'it_emp');
      else if (fac === 'eldritch' && (run.items.it_flare || 0) > 0) armTacticalItem(run, 'it_flare');
      else if (fac === 'human' && (run.items.it_ap_shell || 0) > 0) armTacticalItem(run, 'it_ap_shell');

      const validIdxs = run.pendingEvent.choices
        .map((c, idx) => ({ c, idx }))
        .filter(({ c }) => (!c.onlyIfIntel || run.intel.has(c.onlyIfIntel)) && (!c.costCash || run.cash >= c.costCash) && (!c.check || c.check(run)));
      assert.ok(validIdxs.length > 0, `事件 ${run.pendingEvent.id} 无可选按钮`);
      // 智能机器人：优先选第 0 项（故事链/弱点联动/正面决战），若血量极低则尝试撤退项
      const stats = computeVehicleStats(run, meta);
      const lowHp = run.armor < stats.maxArmor * 0.28;
      const pick = lowHp && validIdxs.length > 1 ? validIdxs[validIdxs.length - 1] : validIdxs[0];
      assert.equal(chooseEventOption(run, meta, pick.idx).ok, true);
      eventsResolved++;
      humanSec += run.pendingEvent?.isStoryArc ? 18 : 12;
      assertHealthy(run, meta, `A${ascension}:hwEv`);
      continue;
    }

    const stats = computeVehicleStats(run, meta);

    // T2 分支进化（优先挑未收集过的分支！）
    if (getEvolutionStatus(run, meta).canEvolve) {
      const car = VEHICLE_CATALOG.find((c) => c.id === run.carId);
      const uncollected = car.branches.find((b) => !meta.unlockedBranches.includes(b.id));
      const br = uncollected || car.branches[branchPickMode % car.branches.length];
      evolveVehicle(run, meta, br.id);
      humanSec += 12;
    }

    // T3 终极核心突破
    if (getT3Status(run, meta).canUnlock) {
      upgradeVehicleT3(run, meta);
      humanSec += 10;
    }

    // 焊装武装 & 挂车厢
    // 真人看得到「距酷暑 N 天」的提示：酷暑前几天优先焊液氮冷却
    let milMods = CHASSIS_UPGRADES.filter((u) => u.phase === 'highway' && !run.installedUpgrades.includes(u.id));
    const sea = computeVehicleStats(run, meta).season;
    if (sea && ((sea.nextId === 'summer' && sea.daysToNext <= 5) || sea.id === 'summer')) milMods = [...milMods.filter((u) => u.id === 'coolant'), ...milMods.filter((u) => u.id !== 'coolant')];
    // 酷暑里车内太热、又有夜行这一招：切到熄灯潜行赶路
    if (sea?.id === 'summer' && computeVehicleStats(run, meta).heatRisk && run.stance !== 'stealth') run.stance = 'stealth';
    if (sea && sea.id !== 'summer' && run.stance === 'stealth' && run.__heatStealth) run.stance = 'cruise';
    if (sea?.id === 'summer' && run.stance === 'stealth') run.__heatStealth = true;
    if (milMods.length > 0 && run.scrap >= milMods[0].scrapCost) {
      installChassisUpgrade(run, meta, milMods[0].id);
      humanSec += 8;
    }
    if (run.trailers.length < stats.maxTrailers) {
      const availTr = TRAILER_CATALOG.find((t) => (meta.trailerBlueprints[t.id] || 0) > 0 && !run.trailers.includes(t.id) && run.scrap >= t.buildScrap);
      if (availTr) { attachTrailer(run, meta, availTr.id); humanSec += 9; }
    }

    // 逛五大废土商路（高灾变必须买基因血清 + 克制炸弹 + 挂钩扩容！）
    if ((run.bioCrystals || 0) >= 6 && run.t3Unlocked) {
      if (buyHighwayShopOffer(run, meta, 'shop_bio', 'bio_power').ok) { shopBuys++; humanSec += 9; }
    } else if ((run.techChips || 0) >= 4 && !run.boughtShopOffers.includes('gar_hitch') && run.t3Unlocked) {
      if (buyHighwayShopOffer(run, meta, 'shop_garage', 'gar_hitch').ok) { shopBuys++; humanSec += 9; }
    } else if (run.scrap >= 70 && (run.items.it_ap_shell || 0) < 1 && (run.goldLoot || 0) >= 3) {
      if (buyHighwayShopOffer(run, meta, 'shop_arms', 'arm_ap').ok) { shopBuys++; humanSec += 9; }
    } else if (run.scrap >= 75 && (run.items.it_emp || 0) < 1) {
      if (buyHighwayShopOffer(run, meta, 'shop_arms', 'arm_emp').ok) { shopBuys++; humanSec += 9; }
    } else if (run.fuel < 24 && run.scrap >= 30) {
      if (buyHighwayShopOffer(run, meta, 'shop_supply', 'sup_fuel_scrap').ok) { shopBuys++; humanSec += 8; }
    }

    // 主动区域狩猎（攒芯片/晶核 + 刷怪物大师专精！）
    const huntLimit = getDailyHuntLimit(meta);
    const huntsLeft = run.huntDay === run.day ? Math.max(0, huntLimit - (run.huntsToday || 0)) : huntLimit;
    if (huntsLeft > 0 && run.fuel >= 28 && run.armor > stats.maxArmor * 0.55 && (!run.t3Unlocked || hwGuard % 5 === 0)) {
      const mons = getZoneMonsters(run.km);
      const mPick = mons[hwGuard % mons.length];
      if (mPick && startMonsterHunt(run, meta, mPick.id).ok) {
        huntsDone++;
        humanSec += 6;
        continue;
      }
    }

    // 修甲 / 搜刮 / 推进
    if (run.armor < stats.maxArmor * 0.45 && (run.items.it_nanokit || 0) > 0) {
      useNanoRepairKit(run, meta);
      humanSec += 4;
    } else if (run.repairedDay !== run.day && run.armor < stats.maxArmor * 0.5 && (run.scrap >= 10 || (run.med >= 1 && run.morale < 100))) {
      campRepair(run, meta);
      humanSec += 4;
    } else if (run.scavengedDay !== run.day && run.fuel >= 4 && (run.fuel < 26 || run.scrap < 26)) {
      scavengeStop(run, meta);
      humanSec += 4;
    } else {
      if (hwGuard % 8 === 0) setDrivingStance(run, ['stealth', 'cruise', 'dominant'][hwGuard % 3]);
      chooseRouteNode(run, meta, hwGuard % 3 === 0 ? 1 : 0);
      humanSec += 4;
      // 每段路的开车层：DRIVE=skip 全程直接冲抵（有自动驾驶卡先用卡）；默认手动开，每处障碍约 6% 撞上，每段多花约 20 秒
      if (run.phase === 'highway') {
        if (process.env.DRIVE === 'skip') {
          if ((run.items.it_autodrive || 0) > 0) useAutoDriveCard(run, meta, 1); else autoDriveLeg(run, meta, 1);
          humanSec += 2;
        } else {
          const r = autoDriveLeg(run, meta, 1, Math.random, 0.06);
          if (!r.hits) settleDrivingLeg(run, meta, { hits: 0, dodged: 4 + Math.round(Math.random() * 4), near: 1 });
          humanSec += 20;
          // 路边遭遇：怪物下车打（托管水平）、箱子远远撬开；每件约 25 秒
          if (run.phase === 'highway') {
            const out = botResolveLeg(run, meta, Math.random, { skill: 0.6 });
            humanSec += out.length * 25;
            checkDefeat(run, meta);
          }
        }
      }
    }
    assertHealthy(run, meta, `A${ascension}:hwLoop`);
    if (process.env.STUCK && hwGuard > 780) console.error('卡住', hwGuard, run.km, run.day, run.armor, computeVehicleStats(run, meta).maxArmor, run.items.it_nanokit, run.repairedDay, run.scavengedDay, run.fuel, run.scrap, run.huntDay, run.huntsToday, run.activeCombat?.enemyName, run.pendingEvent?.id, String(run.lastResultText).slice(0, 90));

    // 若通关 1000km 且开启无尽模式试炼，继续冲进深渊直到 1800km 或战败！
    if (run.phase === 'ended' && run.ending?.canEnterEndless && tryEndless && !enteredEndless) {
      enteredEndless = true;
      enterEndlessMode(run, meta);
      humanSec += 20;
    }
    if (run.endlessMode && run.km >= 2100) {
      // 模拟玩家见好就收/战死上限防止无限循环
      run.armor = 0;
      driveForward(run, meta);
    }
  }
  // 战败后游戏会给一次「备用核电池原地复活」，真人都会用（NO_REVIVE=1 可关掉，测不复活的口径）
  if (run.phase === 'ended' && !run.ending?.victory && !run.reviveUsed && !run.endlessMode && process.env.NO_REVIVE !== '1' && hwGuard < 800) {
    reviveRun(run, meta);
    humanSec += 15;
    continue;
  }
  break;
  }

  return { run, humanSec, eventsResolved, storyArcsTriggered, huntsDone, shopBuys };
}

// ==========================================
// 生涯曲线：一个新号连续玩 N 局，按局数记录什么时候首通、每级灾变什么时候打过、各养成什么时候练满，
// 以及「最长连续多少局没有任何新东西解锁」（玩腻指标）。
// 用法：node tests/career-curve.mjs [局数，默认 300]
// ==========================================
const N_RUNS = Number(process.argv[2] || 300);
const careerMeta = createInitialMeta();
let careerHumanSec = 0;
const ascFirstClear = {};
const ascTries = {};
let firstWinRun = null;
const deathZones = [0, 0, 0, 0, 0];
let earlyDeaths = [0, 0, 0, 0, 0];
const unlockSig = (m) => [m.maxAscensionUnlocked, m.ownedCars.length, m.hero?.lv, Object.keys(m.hero?.weapons || {}).length, Object.keys(m.bedding || {}).length, Object.values(m.carStars || {}).reduce((a, b) => a + b, 0), m.unlockedBranches.length, (m.t3Cars || []).length,
  Object.values(m.techLevels).reduce((a, b) => a + b, 0), m.unlockedEndings.length, m.unlockedAchievements.length,
  m.discoveredMonsters.length, Object.values(m.heirlooms).reduce((a, b) => a + b, 0), Object.values(m.trailerBlueprints).reduce((a, b) => a + b, 0)].join(',');
let lastSig = unlockSig(careerMeta);
let drought = 0;
let longestDrought = 0;
let longestDroughtAt = 0;
const hoursAt = {};
let maxEndlessKm = 0;
const bestKmAtAsc = {};
const doneAt = {};
const powAt = {};
const winDays = [], loseDays = [];
let firstSummer = null, summerRuns = 0;
const seasonDeathCount = {};
const deathCause = {};
const pct = (a, q) => { if (!a.length) return null; const b = [...a].sort((x, y) => x - y); return b[Math.min(b.length - 1, Math.floor(q * b.length))]; };
for (let r = 0; r < N_RUNS; r++) {
  const targetAsc = (r % 5 === 4 && careerMeta.maxAscensionUnlocked >= 3)
    ? Math.max(0, careerMeta.maxAscensionUnlocked - 2)
    : careerMeta.maxAscensionUnlocked;
  // 只用已解锁的出身；冲最高一级灾变时挑起始现金最多的（真人冲关会挑最强组合），其余局轮换着玩
  const openOrigins = ORIGINS.filter((o) => isOriginUnlocked(careerMeta, o.id));
  // CASUAL=1：随便玩的玩家，出身和金手指都轮换着用，不专门挑最强组合
  const pushing = targetAsc === careerMeta.maxAscensionUnlocked && process.env.CASUAL !== '1';
  const origin = r === 0 ? ORIGINS[0] : pushing ? openOrigins.reduce((a, b) => (b.cash > a.cash ? b : a)) : openOrigins[r % openOrigins.length];
  const unlockedFingers = GOLDEN_FINGERS.filter((f) => (careerMeta.fingerLevels[f.id] || 0) > 0);
  // 冲最高灾变时带最强的金手指（有时间锚点表就带它），其余局轮换
  const bestFinger = unlockedFingers.find((f) => f.id === 'chrono');
  const finger = (pushing && bestFinger) ? bestFinger : unlockedFingers[r % unlockedFingers.length];
  const totalCash = origin.cash + careerMeta.vaultCash + (careerMeta.heirlooms.hl_trust || 0) * 45000;
  // 只能选已解锁提车资格的车（和游戏里开新一世的选车界面一致）
  const affordable = VEHICLE_CATALOG.filter((c) => isCarUnlocked(careerMeta, c.id) && totalCash >= c.price + 10000);
  const needCollect = affordable.filter((c) => !(careerMeta.t3Cars || []).includes(c.id) || c.branches.some((b) => !careerMeta.unlockedBranches.includes(b.id)));
  const pickCar = (needCollect.length > 0 && targetAsc < 7) ? needCollect[r % needCollect.length].id : (affordable[affordable.length - 1]?.id || 'wuling');
  const res = playOneRun(careerMeta, { originId: origin.id, fingerId: finger.id, carId: pickCar, ascension: targetAsc, tryEndless: r % 12 === 11, branchPickMode: r });
  careerHumanSec += res.humanSec;
  maxEndlessKm = Math.max(maxEndlessKm, res.run.km);
  ascTries[targetAsc] = (ascTries[targetAsc] || 0) + 1;
  if (process.env.TRACE && (r < 8 || r >= Number(process.env.TRACE))) console.error('第', r + 1, '局', pickCar, finger.id, origin.id, '灾变', targetAsc, res.run.ending?.victory ? '通关' : '死于' + res.run.km + 'km', '战力', computeVehicleStats(res.run, careerMeta).combatPower, '死因', res.run.lastDamageSource, res.run.ending?.id, '士气', res.run.morale, '车甲', res.run.armor, '外温', computeVehicleStats(res.run, careerMeta).outsideTemp, '车内', computeVehicleStats(res.run, careerMeta).insideTemp, '油', res.run.fuel, '粮', res.run.food);
  const won = !!res.run.ending?.victory;
  (won ? winDays : loseDays).push(res.run.day || 0);
  if (firstSummer === null && (res.run.day || 0) >= 33) firstSummer = { 局: r + 1, 小时: Math.round(careerHumanSec / 360) / 10, 阶位: res.run.t3Unlocked ? 'T3' : res.run.evolved ? 'T2' : 'T1', 车: res.run.carId };
  if ((res.run.day || 0) >= 33) summerRuns++;
  if (res.run.seasonDeaths) for (const [k, v] of Object.entries(res.run.seasonDeaths)) seasonDeathCount[k] = (seasonDeathCount[k] || 0) + v;
  if (!won && res.run.lastDamageSource) deathCause[res.run.lastDamageSource] = (deathCause[res.run.lastDamageSource] || 0) + 1;
  if (won && firstWinRun === null) firstWinRun = r + 1;
  if (won && ascFirstClear[targetAsc] === undefined) ascFirstClear[targetAsc] = r + 1;
  if (!won) {
    const z = Math.min(4, Math.floor(res.run.km / 200));
    deathZones[z]++;
    if (r < 10) earlyDeaths[z]++;
  }
  careerHumanSec += 30;
  while (careerMeta.supplyKeys >= 5) { rollGacha(careerMeta, 'supply', 5); careerHumanSec += 12; }
  while (careerMeta.blackboxKeys >= 1) { rollGacha(careerMeta, 'blackbox', 1); careerHumanSec += 8; }
  for (const hl of HEIRLOOM_UPGRADES) upgradeHeirloom(careerMeta, hl.id);
  // 物资券：攒够十连就轮流开四个物资箱；换上最好的武器外衣，床被铺最暖的
  const poolIds = ['gear', 'comfort', 'garage', 'pantry'];
  let pi = r % 4;
  while ((careerMeta.tickets || 0) >= 10) { rollSupplyPool(careerMeta, poolIds[pi % 4], 10); pi++; careerHumanSec += 15; }
  {
    const h = careerMeta.hero;
    const bestW = HERO_WEAPONS.filter((w) => h.weapons[w.id]).sort((a, b) => (b.atk * (1 + 0.12 * (h.weapons[b.id] - 1))) - (a.atk * (1 + 0.12 * (h.weapons[a.id] - 1))))[0];
    const bestC = HERO_COATS.filter((c) => h.coats[c.id]).sort((a, b) => (b.hp + b.def * 6 + b.warm * 3) - (a.hp + a.def * 6 + a.warm * 3))[0];
    if (bestW) h.weapon = bestW.id;
    if (bestC) h.coat = bestC.id;
    careerMeta.beddingLaid = BEDDING.filter((b) => careerMeta.bedding[b.id] > 0).sort((a, b) => b.warm - a.warm).slice(0, 4).map((b) => b.id);
  }
  for (const tc of TECH_TREE) upgradeTechNode(careerMeta, tc.id);
  // 在当前最高难度下刷新个人最远里程，也算有进展（这正是排行榜比的东西）
  const pb = res.run.km > (bestKmAtAsc[targetAsc] || 0);
  if (pb) bestKmAtAsc[targetAsc] = res.run.km;
  const sig = unlockSig(careerMeta) + (pb && targetAsc === careerMeta.maxAscensionUnlocked ? `|pb${r}` : '');
  if (sig === lastSig) { drought++; if (drought > longestDrought) { longestDrought = drought; longestDroughtAt = r + 1; } } else drought = 0;
  lastSig = sig;
  const tl = Object.values(careerMeta.techLevels).reduce((a, b) => a + b, 0);
  if (doneAt.科技树练满 === undefined && tl >= TECH_TREE.reduce((a, t) => a + t.maxLv, 0)) doneAt.科技树练满 = r + 1;
  if (doneAt.遗产练满 === undefined && HEIRLOOM_UPGRADES.every((h) => (careerMeta.heirlooms[h.id] || 0) >= (h.maxLv || 99))) doneAt.遗产练满 = r + 1;
  if (doneAt.车辆集齐 === undefined && careerMeta.ownedCars.length >= VEHICLE_CATALOG.length) doneAt.车辆集齐 = r + 1;
  if ([1, 5, 10, 20, 50, 100, 200].includes(r + 1)) powAt[r + 1] = `战力${computeVehicleStats(res.run, careerMeta).combatPower}·灾变${targetAsc}`;
  for (const h of [10, 25, 50, 75, 100]) if (hoursAt[h] === undefined && careerHumanSec / 3600 >= h) hoursAt[h] = r + 1;
}
const totalTech = Object.values(careerMeta.techLevels).reduce((a, b) => a + b, 0);
const maxTech = TECH_TREE.reduce((a, t) => a + t.maxLv, 0);
console.log(JSON.stringify({
  局数: N_RUNS,
  估算总时长小时: Number((careerHumanSec / 3600).toFixed(1)),
  每局平均分钟: Number((careerHumanSec / N_RUNS / 60).toFixed(1)),
  第几局首次通关: firstWinRun,
  前十局死在哪个战区: earlyDeaths,
  各级灾变第几局首次通关: ascFirstClear,
  各级灾变尝试局数: ascTries,
  最高解锁灾变: careerMeta.maxAscensionUnlocked,
  通关用了几天: { 最快: pct(winDays, 0), 中位: pct(winDays, 0.5), 九成以内: pct(winDays, 0.9), 最慢: pct(winDays, 1) },
  战败时第几天: { 中位: pct(loseDays, 0.5), 最慢: pct(loseDays, 1) },
  战败死因: deathCause,
  第一次遇到酷暑: firstSummer,
  遇到酷暑的局数: summerRuns,
  到达小时数时是第几局: hoursAt,
  最长连续没有新解锁的局数: longestDrought,
  发生在第几局: longestDroughtAt,
  科技树: `${totalTech}/${maxTech}`,
  车辆: `${careerMeta.ownedCars.length}/${VEHICLE_CATALOG.length}`,
  分支: `${careerMeta.unlockedBranches.length}/30`,
  结局: `${careerMeta.unlockedEndings.length}/${ENDINGS_CATALOG.length}`,
  无尽最远: maxEndlessKm,
  练满时间: doneAt,
  精通等级: careerMeta.masteryLv || 0,
  各局战力: powAt,
}, null, 1));
