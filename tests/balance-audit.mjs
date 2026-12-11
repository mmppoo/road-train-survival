// v5.0 4 类真实玩家策略 × 1000 局深度平衡性审计机器人
// 审计指标：胜率曲线（按策略 × 灾变等级）、真实死因分布（战死/冻死/饿死/叛变）、平均回合数、超载率、进化率、经济产出！
import assert from 'node:assert/strict';
import {
  VEHICLE_CATALOG,
  CHASSIS_UPGRADES,
  TRAILER_CATALOG,
  TECH_TREE,
  HEIRLOOM_UPGRADES,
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
  executeCombatTurn,
  chooseRouteNode,
  chooseRelic,
  buyPrepMarketItem,
  executeCashOut,
  doPrepAction,
  installChassisUpgrade,
  attachTrailer,
  scavengeStop,
  campRepair,
  chooseEventOption,
  buyHighwayShopOffer,
  useNanoRepairKit,
} from '../src/engine/gameEngine.js';

function buildMetaForProfile(profile, asc) {
  const m = createInitialMeta();
  m.maxAscensionUnlocked = 10;
  if (profile === 'casual') return m;
  if (profile === 'turtle' || profile === 'aggro') {
    m.runs = 3;
    m.vaultCash = 95000;
    m.trailerBlueprints.tr_medical = 2;
    m.trailerBlueprints.tr_mg_car = 2;
    m.blueprintPts = 16;
    upgradeTechNode(m, 'tc_hull_alloy');
    upgradeTechNode(m, 'tc_auto_weld');
    return m;
  }
  // master: 模拟中后期 30h~100h+ 玩家成长档位（按所挑战灾变等级匹配合理成长进度）
  m.runs = 15 + asc * 12;
  m.vaultCash = asc >= 6 ? 700000 : asc >= 3 ? 380000 : 180000;
  m.trailerBlueprints = {
    tr_greenhouse: Math.min(5, 1 + Math.floor(asc / 2)),
    tr_medical: Math.min(5, 1 + Math.floor(asc / 2)),
    tr_foundry: Math.min(5, 1 + Math.floor(asc / 2)),
    tr_mg_car: Math.min(5, 1 + Math.floor(asc / 2)),
    tr_reactor: Math.min(5, 1 + Math.floor(asc / 2)),
    tr_railgun: Math.min(5, 1 + Math.floor(asc / 2)),
    tr_tavern: Math.min(5, 1 + Math.floor(asc / 2)),
    tr_barracks: Math.min(5, 1 + Math.floor(asc / 2)),
  };
  m.fingerLevels.workbench = Math.min(5, 1 + Math.floor(asc / 2));
  m.fingerLevels.swarm = Math.min(5, 1 + Math.floor(asc / 2));
  m.reincarnationPts = 10 + asc * 6;
  for (const hl of HEIRLOOM_UPGRADES) {
    for (let k = 0; k < Math.min(hl.maxLv, Math.ceil(asc / 2)); k++) upgradeHeirloom(m, hl.id);
  }
  m.blueprintPts = 10 + asc * 26;
  for (let round = 0; round < Math.min(5, Math.ceil((asc + 1) / 2)); round++) {
    for (const tc of TECH_TREE) upgradeTechNode(m, tc.id);
  }
  return m;
}

function runSingleAudit(profile, asc) {
  const meta = buildMetaForProfile(profile, asc);
  const carId = profile === 'casual' ? 'wuling'
    : profile === 'turtle' ? 'rv'
    : profile === 'aggro' ? 'tank300'
    : (asc >= 8 ? 'mining_rig' : asc >= 5 ? 'crawler' : asc >= 3 ? 'supercar' : 'truck');
  const originId = profile === 'casual' ? 'worker' : profile === 'turtle' ? 'trucker' : profile === 'aggro' ? 'sapper' : 'professor';
  const fingerId = profile === 'master' ? (asc >= 5 ? 'swarm' : 'workbench') : 'space';

  const run = createNewRun(meta, { originId, fingerId, carId, ascension: asc });
  let combatTurns = 0;
  let overloadedDays = 0;
  let frozeDays = 0;

  // 第一幕：前 7 天差异化策略
  let pGuard = 0;
  while (run.phase === 'prep' && pGuard < 35) {
    pGuard++;
    if (run.pendingEvent) {
      const idx = run.pendingEvent.choices.findIndex((c) => (!c.costCash || run.cash >= c.costCash) && (!c.check || c.check(run)));
      chooseEventOption(run, meta, Math.max(0, idx));
      continue;
    }
    if (profile === 'casual') {
      // 新手常忘装柴暖，随便买点泡面柴油就走
      if (run.food < 10 && run.cash >= 3000) buyPrepMarketItem(run, meta, 'supermarket', 'sm_noodle');
      else if (run.fuel < 35 && run.cash >= 4200) buyPrepMarketItem(run, meta, 'gas_hardware', 'gh_fuel_s');
      else doPrepAction(run, meta, 'skip_to_day8');
    } else {
      if (!run.usedCashOuts.includes('co_gadgets') && run.cash < 30000) executeCashOut(run, meta, 'co_gadgets');
      else if (!run.usedCashOuts.includes('co_credit') && run.cash < 55000) executeCashOut(run, meta, 'co_credit');
      else if (!run.installedUpgrades.includes('heater') && run.cash >= 14000) installChassisUpgrade(run, meta, 'heater');
      else if (carId === 'supercar' && !run.installedUpgrades.includes('snow_tires') && run.cash >= 18000) installChassisUpgrade(run, meta, 'snow_tires');
      else if (run.fuel < 70 && run.cash >= 18000) buyPrepMarketItem(run, meta, 'gas_hardware', 'gh_fuel_l');
      else if (run.food < 14 && run.cash >= 8000) buyPrepMarketItem(run, meta, 'supermarket', 'sm_meat');
      else if (run.scrap < 65 && run.cash >= 18000) buyPrepMarketItem(run, meta, 'gas_hardware', 'gh_scrap_l');
      else doPrepAction(run, meta, 'skip_to_day8');
    }
  }

  // 第二幕：多回合战术车战 + 分支路线图选择
  let hwGuard = 0;
  while (run.phase === 'highway' && hwGuard < 220) {
    hwGuard++;
    // 1) 处理多回合战术战斗！
    if (run.activeCombat) {
      combatTurns++;
      const c = run.activeCombat;
      const stats = computeVehicleStats(run, meta);
      if (profile === 'casual') {
        // 新手不懂打断和护盾，无脑主炮齐射
        executeCombatTurn(run, meta, 'fire');
      } else {
        // 懂策略的玩家：看敌方意图！蓄力重击时用炸弹/撞击打断/护盾减伤！
        const counterBomb = c.faction === 'mutant' ? 'it_thermite'
          : c.faction === 'mech' ? 'it_emp'
          : c.faction === 'eldritch' ? 'it_flare' : 'it_ap_shell';
        if (run.armor < stats.maxArmor * 0.3 && (run.items.it_nanokit || 0) > 0) {
          executeCombatTurn(run, meta, 'item', 'it_nanokit');
        } else if ((c.overdrive || 0) >= 100) {
          executeCombatTurn(run, meta, 'ult');
        } else if (c.isBoss && (run.items[counterBomb] || 0) > 0) {
          executeCombatTurn(run, meta, 'item', counterBomb);
        } else if (c.intent.type === 'heavy') {
          if ((profile === 'aggro' || profile === 'master') && run.fuel >= 8) executeCombatTurn(run, meta, 'ram');
          else executeCombatTurn(run, meta, 'brace');
        } else if (run.armor < stats.maxArmor * 0.22 && run.fuel >= 6 && !c.isBoss) {
          executeCombatTurn(run, meta, 'flee');
        } else if (c.enemyShield > 25 && run.fuel >= 12) {
          executeCombatTurn(run, meta, 'ram');
        } else {
          executeCombatTurn(run, meta, 'fire');
        }
      }
      continue;
    }

    // 2) 处理剧情/奇遇事件 & 3选1车魂模组
    if (!run.pendingEvent && Array.isArray(run.pendingRelicChoices) && run.pendingRelicChoices.length > 0) {
      chooseRelic(run, meta, run.pendingRelicChoices[0]);
      continue;
    }
    if (run.pendingEvent) {
      const valid = run.pendingEvent.choices
        .map((ch, idx) => ({ ch, idx }))
        .filter(({ ch }) => (!ch.onlyIfIntel || run.intel.has(ch.onlyIfIntel)) && (!ch.costCash || run.cash >= ch.costCash) && (!ch.check || ch.check(run)));
      assert.ok(valid.length > 0);
      let pick = valid[0];
      if (run.pendingEvent.isBoss) {
        // 面对守关Boss：稳健流优先夜袭削弱25%，避免死循环后撤
        const raid = valid.find((v) => v.idx === 1);
        pick = (profile === 'turtle' && raid) ? raid : valid[0];
      } else if (profile === 'turtle' && valid.length > 1) {
        pick = valid[valid.length - 1];
      }
      chooseEventOption(run, meta, pick.idx);
      continue;
    }

    const stats = computeVehicleStats(run, meta);
    if (stats.isOverloaded) overloadedDays++;
    if (stats.insideTemp < 0) frozeDays++;

    // 3) 进化与改装
    if (profile !== 'casual') {
      if (getEvolutionStatus(run, meta).canEvolve) {
        const car = VEHICLE_CATALOG.find((c) => c.id === run.carId);
        evolveVehicle(run, meta, car.branches[0].id);
      }
      if (getT3Status(run, meta).canUnlock) upgradeVehicleT3(run, meta);

      const mil = CHASSIS_UPGRADES.find((u) => u.phase === 'highway' && !run.installedUpgrades.includes(u.id) && run.scrap >= u.scrapCost);
      if (mil) installChassisUpgrade(run, meta, mil.id);

      if (run.trailers.length < stats.maxTrailers) {
        const tr = TRAILER_CATALOG.find((t) => (meta.trailerBlueprints[t.id] || 0) > 0 && !run.trailers.includes(t.id) && run.scrap >= t.buildScrap);
        if (tr) attachTrailer(run, meta, tr.id);
      }

      if (profile === 'master') {
        if ((run.bioCrystals || 0) >= 3 && run.t3Unlocked) buyHighwayShopOffer(run, meta, 'shop_bio', 'bio_power');
        else if (run.scrap >= 60 && (run.items.it_ap_shell || 0) < 2 && (run.goldLoot || 0) >= 2) buyHighwayShopOffer(run, meta, 'shop_arms', 'arm_ap');
        else if (run.scrap >= 60 && (run.items.it_emp || 0) < 1) buyHighwayShopOffer(run, meta, 'shop_arms', 'arm_emp');
        else if (run.fuel < 26 && run.scrap >= 25) buyHighwayShopOffer(run, meta, 'shop_supply', 'sup_fuel_scrap');
      }
    }

    // 4) 整备或选择分支路线节点
    if (run.armor < stats.maxArmor * 0.45 && (run.items.it_nanokit || 0) > 0) {
      useNanoRepairKit(run, meta);
    } else if (run.repairedDay !== run.day && run.armor < stats.maxArmor * 0.5 && (run.scrap >= 10 || run.med >= 1)) {
      campRepair(run, meta);
    } else if (run.scavengedDay !== run.day && run.fuel >= 4 && (run.fuel < 22 || run.scrap < 22)) {
      scavengeStop(run, meta);
    } else {
      const choices = run.routeChoices || [];
      let routeIdx = 0;
      if (profile === 'turtle') {
        const safeIdx = choices.findIndex((n) => n.kind === 'oasis' || n.kind === 'salvage');
        if (safeIdx >= 0 && (run.armor < stats.maxArmor * 0.7 || run.fuel < 35)) routeIdx = safeIdx;
      } else if (profile === 'aggro' || profile === 'master') {
        const hazIdx = choices.findIndex((n) => n.kind === 'hazard');
        if (hazIdx >= 0 && run.armor > stats.maxArmor * 0.6) routeIdx = hazIdx;
      }
      chooseRouteNode(run, meta, routeIdx);
    }
  }

  return {
    victory: !!run.ending?.victory,
    km: run.km,
    day: run.day,
    evolved: !!run.evolved,
    t3: !!run.t3Unlocked,
    combatTurns,
    overloadedDays,
    frozeDays,
    deathCause: run.ending?.victory ? 'victory' : (run.morale <= 0 ? 'mutiny' : (run.lastDamageSource || 'combat')),
  };
}

const MATRIX = [
  { profile: 'casual', asc: 0, n: 120 },
  { profile: 'turtle', asc: 0, n: 120 },
  { profile: 'aggro',  asc: 0, n: 120 },
  { profile: 'master', asc: 0, n: 100 },
  { profile: 'master', asc: 3, n: 120 },
  { profile: 'master', asc: 6, n: 140 },
  { profile: 'master', asc: 8, n: 140 },
  { profile: 'master', asc: 10, n: 140 },
];

console.log('=== V5.0 1000-RUN 4-ARCHETYPE BALANCE AUDIT ===');
for (const row of MATRIX) {
  let wins = 0;
  let kmSum = 0;
  let turnSum = 0;
  let frozeSum = 0;
  let overSum = 0;
  let t2Sum = 0;
  let t3Sum = 0;
  const deaths = {};
  for (let i = 0; i < row.n; i++) {
    const r = runSingleAudit(row.profile, row.asc);
    if (r.victory) wins++;
    kmSum += r.km;
    turnSum += r.combatTurns;
    frozeSum += r.frozeDays;
    overSum += r.overloadedDays;
    if (r.evolved) t2Sum++;
    if (r.t3) t3Sum++;
    deaths[r.deathCause] = (deaths[r.deathCause] || 0) + 1;
  }
  console.log({
    profile: row.profile,
    asc: row.asc,
    runs: row.n,
    winRate: `${((wins / row.n) * 100).toFixed(1)}%`,
    avgKm: Math.round(kmSum / row.n),
    avgCombatTurns: Number((turnSum / row.n).toFixed(1)),
    avgFrozeDays: Number((frozeSum / row.n).toFixed(1)),
    avgOverloadDays: Number((overSum / row.n).toFixed(1)),
    t2Rate: `${((t2Sum / row.n) * 100).toFixed(0)}%`,
    t3Rate: `${((t3Sum / row.n) * 100).toFixed(0)}%`,
    outcomes: deaths,
  });
}
