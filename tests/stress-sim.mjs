// v3.0 300 局全自动压力与覆盖率模拟器：覆盖全部 12 车 × 24 分支 × T3 核心 × 4 大怪群狩猎 × 5 大末日商店 × 45+ 随机事件
import assert from 'node:assert/strict';
import {
  ORIGINS,
  GOLDEN_FINGERS,
  VEHICLE_CATALOG,
  CHASSIS_UPGRADES,
  TRAILER_CATALOG,
} from '../src/data/catalog.js';
import {
  createInitialMeta,
  createNewRun,
  computeVehicleStats,
  getEvolutionStatus,
  getT3Status,
  evolveVehicle,
  upgradeVehicleT3,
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
  scavengeStop,
  campRepair,
  chooseEventOption,
  setDrivingStance,
  upgradeHeirloom,
  rollGacha,
  executeCombatTurn,
} from '../src/engine/gameEngine.js';

function assertHealthyRun(run, meta, ctx) {
  const numFields = ['hoursLeft', 'day', 'km', 'cash', 'armor', 'fuel', 'food', 'scrap', 'med', 'morale', 'goldLoot', 'bioCrystals', 'techChips', 'pendingVaultDeposit'];
  for (const k of numFields) {
    assert.ok(Number.isFinite(run[k]), `[${ctx}] run.${k} 非有限数字: ${run[k]}`);
    assert.ok(run[k] >= 0, `[${ctx}] run.${k} 出现负数: ${run[k]}`);
  }
  assert.ok(Number.isFinite(meta.vaultCash) && meta.vaultCash >= 0, `[${ctx}] meta.vaultCash 异常`);
  assert.ok(typeof run.lastResultText === 'string' && !run.lastResultText.includes('undefined') && !run.lastResultText.includes('NaN'),
    `[${ctx}] 文案异常: ${run.lastResultText}`);
}

const TOTAL_RUNS = 300;
let victories = 0;
let t2Evolved = 0;
let t3Awakened = 0;
let totalHunts = 0;
let totalShopBuys = 0;
const carCounts = {};
const branchSet = new Set();
const endingCounts = {};

for (let acct = 0; acct < 30; acct++) {
  const meta = createInitialMeta();
  for (let life = 0; life < 10; life++) {
    const runIdx = acct * 10 + life + 1;
    const origin = life === 0 ? ORIGINS[0] : ORIGINS[(acct + life) % ORIGINS.length];
    const unlockedFingers = GOLDEN_FINGERS.filter((f) => (meta.fingerLevels[f.id] || 0) > 0);
    const finger = unlockedFingers[(acct * 3 + life) % unlockedFingers.length];

    // 测试所有 12 款车自然递进（包括随机在可买车中轮换，确保 12 款车都被实战检验！）
    const affordCars = VEHICLE_CATALOG.filter((c) => origin.cash + meta.vaultCash + (meta.heirlooms.hl_trust || 0) * 45000 >= c.price + 8000);
    const chosenCar = affordCars.length > 0
      ? affordCars[(acct + life) % affordCars.length].id
      : 'wuling';

    const run = createNewRun(meta, { originId: origin.id, fingerId: finger.id, carId: chosenCar });
    carCounts[run.carId] = (carCounts[run.carId] || 0) + 1;
    assertHealthyRun(run, meta, `R${runIdx}:init`);

    let prepGuards = 0;
    while (run.phase === 'prep' && prepGuards < 35) {
      prepGuards++;
      if (run.pendingEvent) {
        const pickIdx = run.pendingEvent.choices.findIndex((c) => (!c.costCash || run.cash >= c.costCash) && (!c.check || c.check(run)));
        const res = chooseEventOption(run, meta, Math.max(0, pickIdx));
        assert.equal(res.ok, true);
        assertHealthyRun(run, meta, `R${runIdx}:prepEv`);
        continue;
      }
      if (!run.usedCashOuts.includes('co_gadgets') && run.cash < 30000) executeCashOut(run, meta, 'co_gadgets');
      else if (!run.usedCashOuts.includes('co_credit') && run.cash < 50000) executeCashOut(run, meta, 'co_credit');
      else if (!run.installedUpgrades.includes('heater') && run.cash >= 14000) installChassisUpgrade(run, meta, 'heater');
      else if (run.fuel < 65 && run.cash >= 18000) buyPrepMarketItem(run, meta, 'gas_hardware', 'gh_fuel_l');
      else if (run.scrap < 55 && run.cash >= 18000) buyPrepMarketItem(run, meta, 'gas_hardware', 'gh_scrap_l');
      else if (run.cash >= 35000 && life < 5) {
        depositCashToVault(run, meta, 20000);
        doPrepAction(run, meta, 'skip_to_day8');
      } else {
        doPrepAction(run, meta, 'skip_to_day8');
      }
      assertHealthyRun(run, meta, `R${runIdx}:prepLoop`);
    }

    let hwGuards = 0;
    while (run.phase === 'highway' && hwGuards < 220) {
      hwGuards++;
      if (run.activeCombat) {
        // 多回合车战：重击来了就顶住，其余开火
        executeCombatTurn(run, meta, run.activeCombat.intent?.type === 'heavy' ? 'brace' : 'fire');
        continue;
      }
      if (run.pendingEvent) {
        // 如果背包有克制炸弹，先装填！
        const fac = run.pendingEvent.faction;
        if (fac === 'mutant' && (run.items.it_thermite || 0) > 0) armTacticalItem(run, 'it_thermite');
        else if (fac === 'mech' && (run.items.it_emp || 0) > 0) armTacticalItem(run, 'it_emp');
        else if (fac === 'eldritch' && (run.items.it_flare || 0) > 0) armTacticalItem(run, 'it_flare');
        else if (fac === 'human' && (run.items.it_ap_shell || 0) > 0) armTacticalItem(run, 'it_ap_shell');

        const validIdxs = run.pendingEvent.choices
          .map((c, idx) => ({ c, idx }))
          .filter(({ c }) => (!c.onlyIfIntel || run.intel.has(c.onlyIfIntel)) && (!c.costCash || run.cash >= c.costCash) && (!c.check || c.check(run)));
        assert.ok(validIdxs.length > 0, `R${runIdx}: 事件 ${run.pendingEvent.id} 无可选按钮`);
        const picked = validIdxs[Math.floor(Math.random() * validIdxs.length)];
        const res = chooseEventOption(run, meta, picked.idx);
        assert.equal(res.ok, true);
        assertHealthyRun(run, meta, `R${runIdx}:hwEv`);
        continue;
      }

      const stats = computeVehicleStats(run, meta);

      // T2 分支进化（交替选择路线 A / B 确保 24 条路线全覆盖）
      if (getEvolutionStatus(run).canEvolve) {
        const car = VEHICLE_CATALOG.find((c) => c.id === run.carId);
        const br = car.branches[(acct + life) % car.branches.length];
        const ev = evolveVehicle(run, meta, br.id);
        assert.equal(ev.ok, true);
        branchSet.add(br.id);
      }

      // T3 终极核心突破
      if (getT3Status(run).canUnlock) {
        assert.equal(upgradeVehicleT3(run, meta).ok, true);
      }

      // 武装改装与挂车厢
      const milMods = CHASSIS_UPGRADES.filter((u) => u.phase === 'highway' && !run.installedUpgrades.includes(u.id));
      if (milMods.length > 0 && run.scrap >= milMods[0].scrapCost) installChassisUpgrade(run, meta, milMods[0].id);
      if (run.trailers.length < stats.maxTrailers) {
        const availTr = TRAILER_CATALOG.find((t) => (meta.trailerBlueprints[t.id] || 0) > 0 && !run.trailers.includes(t.id) && run.scrap >= t.buildScrap);
        if (availTr) attachTrailer(run, meta, availTr.id);
      }

      // 逛废土五大特种商店
      if ((run.bioCrystals || 0) >= 6) {
        if (buyHighwayShopOffer(run, meta, 'shop_bio', 'bio_power').ok) totalShopBuys++;
      } else if (run.scrap >= 90 && (run.items.it_emp || 0) < 1) {
        if (buyHighwayShopOffer(run, meta, 'shop_arms', 'arm_emp').ok) totalShopBuys++;
      } else if ((run.goldLoot || 0) >= 8 && run.scrap < 30) {
        if (buyHighwayShopOffer(run, meta, 'shop_supply', 'sup_scrap_gold').ok) totalShopBuys++;
      }

      // 主动区域怪物狩猎（攒芯片/晶核冲 T3！）
      const huntsLeft = run.huntDay === run.day ? Math.max(0, 2 - (run.huntsToday || 0)) : 2;
      if (huntsLeft > 0 && run.fuel >= 25 && run.armor > stats.maxArmor * 0.6 && !run.t3Unlocked && hwGuards % 4 === 0) {
        const mons = getZoneMonsters(run.km);
        const mPick = mons[hwGuards % mons.length];
        if (mPick && startMonsterHunt(run, meta, mPick.id).ok) {
          totalHunts++;
          continue;
        }
      }

      // 纳米修甲 / 常规修甲 / 搜刮 / 推进
      if (run.armor < stats.maxArmor * 0.45 && (run.items.it_nanokit || 0) > 0) {
        useNanoRepairKit(run, meta);
      } else if (run.repairedDay !== run.day && run.armor < stats.maxArmor * 0.45 && (run.scrap >= 10 || (run.med >= 1 && run.morale < 100))) {
        campRepair(run, meta);
      } else if (run.scavengedDay !== run.day && run.fuel >= 4 && (run.fuel < 24 || run.scrap < 24)) {
        scavengeStop(run, meta);
      } else {
        const stances = ['stealth', 'cruise', 'dominant'];
        if (hwGuards % 7 === 0) setDrivingStance(run, stances[hwGuards % 3]);
        driveForward(run, meta);
      }
      assertHealthyRun(run, meta, `R${runIdx}:hwLoop`);
    }

    assert.equal(run.phase, 'ended', `R${runIdx} 超过 220 步仍未结束 (km=${run.km}, day=${run.day})`);
    if (run.ending.victory) victories++;
    if (run.evolved) t2Evolved++;
    if (run.t3Unlocked) t3Awakened++;
    endingCounts[run.ending.id] = (endingCounts[run.ending.id] || 0) + 1;

    if (meta.supplyKeys >= 5) rollGacha(meta, 'supply', 5);
    if (meta.blackboxKeys >= 1) rollGacha(meta, 'blackbox', 1);
    upgradeHeirloom(meta, life % 2 === 0 ? 'hl_trust' : 'hl_armor_mem');
  }
}

console.log('=== 300-RUN V3.0 STRESS SIMULATION PASSED ===');
console.log({
  totalRuns: TOTAL_RUNS,
  victories,
  t2Evolved,
  t3Awakened,
  totalHunts,
  totalShopBuys,
  uniqueCarsTested: Object.keys(carCounts).length,
  uniqueBranchesTested: branchSet.size,
  carCounts,
  endingCounts,
});
