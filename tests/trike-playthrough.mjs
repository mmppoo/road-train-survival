// 三轮车新号可玩性模拟：全新账号、普通打工人出身、默认金手指、灾变 0 级，只开货运三轮。
// 两种玩家各跑若干局，统计能不能通关、死在哪、开了几段路、何时进化，以及第一战区守关通过率。
// 用法：node tests/trike-playthrough.mjs [每种玩家的局数，默认 300]
import {
  ORIGINS, GOLDEN_FINGERS, CHASSIS_UPGRADES, VEHICLE_CATALOG, HIGHWAY_ZONES, MONSTER_CATALOG,
} from '../src/data/catalog.js';
import {
  createInitialMeta, createNewRun, computeVehicleStats, getEvolutionStatus, getT3Status,
  evolveVehicle, upgradeVehicleT3, installChassisUpgrade, buyPrepMarketItem, executeCashOut,
  doPrepAction, chooseRouteNode, chooseRelic, executeCombatTurn, scavengeStop, campRepair,
  chooseEventOption, getZoneMonsters, startMonsterHunt, getDailyHuntLimit, buyHighwayShopOffer,
  useNanoRepairKit,
} from '../src/engine/gameEngine.js';

const N = Number(process.argv[2] || 300);
const CAR = process.env.CAR || 'tricycle'; // 换车型：CAR=ebike node tests/trike-playthrough.mjs
const ZONE_BOSS_KM = HIGHWAY_ZONES.map((z) => z.bossKm);
// 试调参数：ZMULT=1.3,1.4,1.4,1.3 表示第 2~5 战区敌人战力乘的倍数（只在模拟里改，不动游戏数据）
// 注意：引擎引用的是带版本号的地址 catalog.js?v=131，必须改那一份才生效
const ENGINE_CATALOG = await import('../src/data/catalog.js?v=131');
if (process.env.ZMULT) {
  const { HIGHWAY_ZONES, MONSTER_CATALOG } = ENGINE_CATALOG;
  const mult = [1, ...process.env.ZMULT.split(',').map(Number)];
  for (const z of HIGHWAY_ZONES) z.bossPower = Math.round(z.bossPower * (mult[z.index - 1] || 1));
  for (const m of MONSTER_CATALOG) m.power = Math.round(m.power * (mult[m.zone - 1] || 1));
}

function pickEventIdx(run, meta) {
  const valid = run.pendingEvent.choices
    .map((c, idx) => ({ c, idx }))
    .filter(({ c }) => (!c.onlyIfIntel || run.intel?.has?.(c.onlyIfIntel)) && (!c.costCash || run.cash >= c.costCash) && (!c.check || c.check(run)));
  if (!valid.length) return -1;
  const st = computeVehicleStats(run, meta);
  const lowHp = run.armor < st.maxArmor * 0.3;
  return (lowHp && valid.length > 1 ? valid[valid.length - 1] : valid[0]).idx;
}

function playRun(style) {
  const meta = createInitialMeta();
  const origin = ORIGINS[0];
  const finger = GOLDEN_FINGERS.find((f) => (meta.fingerLevels[f.id] || 0) > 0) || GOLDEN_FINGERS[0];
  const run = createNewRun(meta, { originId: origin.id, fingerId: finger.id, carId: CAR, ascension: 0 });
  const rec = { zoneMinArmor: [1, 1, 1, 1, 1], powerAtBoss: [null, null, null, null, null], style, legs: 0, hunts: 0, huntWins: 0, events: 0, combats: 0, mods: [], evolveDay: null, evolveKm: null, t3Day: null, stuck: null, prepHeater: false };

  // ---------- 前七天 ----------
  let guard = 0;
  while (run.phase === 'prep' && guard++ < 60) {
    if (run.pendingEvent) {
      const i = pickEventIdx(run, meta);
      if (i < 0) { rec.stuck = 'prep 事件无可选项'; break; }
      chooseEventOption(run, meta, i); rec.events++; continue;
    }
    if (style === 'skip') { doPrepAction(run, meta, 'skip_to_day8'); continue; }
    if (!run.usedCashOuts.includes('co_gadgets') && run.cash < 30000) { executeCashOut(run, meta, 'co_gadgets'); continue; }
    if (!run.installedUpgrades.includes('heater') && run.cash >= 11000) { installChassisUpgrade(run, meta, 'heater'); rec.prepHeater = true; continue; }
    if (run.food < 20 && run.cash >= 7000 && buyPrepMarketItem(run, meta, 'supermarket', 'sm_meat').ok) continue;
    if (run.fuel < 60 && run.cash >= 4500) {
      const r = buyPrepMarketItem(run, meta, 'gas_hardware', 'gh_fuel_s');
      if (r.ok) continue;
    }
    doPrepAction(run, meta, 'skip_to_day8');
  }

  // ---------- 公路 ----------
  guard = 0;
  while (run.phase === 'highway' && guard++ < 1500) {
    if (!run.activeCombat) rec.curFight = 0;
    if (run.activeCombat) {
      const c = run.activeCombat;
      const st = computeVehicleStats(run, meta);
      if (run.armor < st.maxArmor * 0.3 && (run.items.it_nanokit || 0) > 0) executeCombatTurn(run, meta, 'item', 'it_nanokit');
      else if (c.intent?.type === 'heavy' && run.fuel >= 8) executeCombatTurn(run, meta, 'ram');
      else if (c.intent?.type === 'heavy') executeCombatTurn(run, meta, 'brace');
      else executeCombatTurn(run, meta, 'fire');
      rec.longestFight = Math.max(rec.longestFight || 0, ++rec.curFight);
      if (rec.curFight === 60) rec.fightSample = `${c.enemyName} 战力${c.enemyPower} 血${c.enemyHp}/${c.enemyMaxHp} 盾${c.enemyShield} 我方甲${run.armor} 油${run.fuel}`;
      continue;
    }
    if (!run.pendingEvent && run.pendingRelicChoices?.length) { chooseRelic(run, meta, run.pendingRelicChoices[0]); continue; }
    if (run.pendingEvent) {
      const i = pickEventIdx(run, meta);
      if (i < 0) { rec.stuck = `公路事件 ${run.pendingEvent.id} 无可选项`; break; }
      chooseEventOption(run, meta, i); rec.events++; continue;
    }
    const st = computeVehicleStats(run, meta);
    const zi = ZONE_BOSS_KM.findIndex((k) => run.km <= k);
    if (zi >= 0) {
      rec.zoneMinArmor[zi] = Math.min(rec.zoneMinArmor[zi], run.armor / st.maxArmor);
      if (run.km >= ZONE_BOSS_KM[zi] - 30 && rec.powerAtBoss[zi] == null) rec.powerAtBoss[zi] = st.combatPower;
    }
    if (getEvolutionStatus(run, meta).canEvolve) {
      const car = VEHICLE_CATALOG.find((c) => c.id === CAR);
      if (evolveVehicle(run, meta, car.branches[0].id).ok) { rec.evolveDay = run.day; rec.evolveKm = run.km; }
    }
    if (style !== 'casual' && getT3Status(run, meta).canUnlock && upgradeVehicleT3(run, meta).ok) rec.t3Day = run.day;
    // 普通玩家：只装够进化所需的两件武装，进化后不再刷改装
    const casualDone = style === 'casual' && (run.evolvedBranch || CHASSIS_UPGRADES.filter((u) => u.phase === 'highway' && run.installedUpgrades.includes(u.id)).length >= 2);
    const mods = CHASSIS_UPGRADES.filter((u) => u.phase === 'highway' && !run.installedUpgrades.includes(u.id)).sort((a, b) => a.scrapCost - b.scrapCost);
    if (!casualDone && mods.length && run.scrap >= mods[0].scrapCost + 10) {
      if (installChassisUpgrade(run, meta, mods[0].id).ok) rec.mods.push(`${mods[0].id}@D${run.day}`);
    }
    if (run.fuel < 20 && run.scrap >= 30) buyHighwayShopOffer(run, meta, 'shop_supply', 'sup_fuel_scrap');
    const huntLimit = getDailyHuntLimit(meta);
    const huntsLeft = run.huntDay === run.day ? Math.max(0, huntLimit - (run.huntsToday || 0)) : huntLimit;
    if (style === 'casual' && run.food < 3 && run.scrap >= 18) buyHighwayShopOffer(run, meta, 'shop_supply', 'sup_food_scrap');
    if (style !== 'casual' && huntsLeft > 0 && run.fuel >= 25 && run.armor > st.maxArmor * 0.6 && guard % 3 === 0) {
      const mons = getZoneMonsters(run.km);
      const m = mons[guard % mons.length];
      if (m) { const r = startMonsterHunt(run, meta, m.id); rec.lastAct = `狩猎:${r?.ok}:${r?.msg || ''}`; if (r.ok) { rec.hunts++; continue; } }
    }
    if (run.armor < st.maxArmor * 0.45 && (run.items.it_nanokit || 0) > 0) { useNanoRepairKit(run, meta); continue; }
    if (run.repairedDay !== run.day && run.armor < st.maxArmor * 0.55 && (run.scrap >= 10 || (run.med >= 1 && run.morale < 96))) { const r = campRepair(run, meta); rec.lastAct = `修车:${r?.ok}:${r?.msg || ''}`; continue; }
    if (run.scavengedDay !== run.day && run.fuel >= 4 && (run.fuel < 25 || run.scrap < 25)) { const r = scavengeStop(run, meta); rec.lastAct = `搜刮:${r?.ok}:${r?.msg || ''}:scavengedDay=${run.scavengedDay},day=${run.day}`; continue; }
    const before = run.km;
    chooseRouteNode(run, meta, 0);
    rec.legs++;
    if (run.km === before && !run.pendingEvent && !run.activeCombat && run.phase === 'highway') {
      rec.noProgress = (rec.noProgress || 0) + 1;
      if (rec.noProgress > 40) { rec.stuck = `第 ${run.km}km 连续 40 次推进无进展`; break; }
    }
  }
  if (guard >= 1500 && run.phase === 'highway') rec.stuck = rec.stuck || `超过 1500 步未结束（停在 ${run.km}km 第 ${run.day} 天，车甲 ${run.armor}，柴油 ${run.fuel}，口粮 ${run.food}，废铁 ${run.scrap}，已过守关 ${run.defeatedBosses.length}；最后动作 ${rec.lastAct}）`;
  if (run.phase === 'prep') rec.stuck = rec.stuck || '前七天没能结束';

  rec.km = run.km;
  rec.day = run.day;
  rec.win = run.phase === 'ended' && !!run.ending?.victory;
  rec.endingId = run.ending?.id;
  rec.cause = rec.win ? '通关' : (run.lastDamageSource || '未知');
  rec.bossesPassed = ZONE_BOSS_KM.filter((k) => run.km > k || (k === 1000 && rec.win)).length;
  rec.evolved = !!run.evolved;
  return rec;
}

function summarize(list) {
  const n = list.length;
  const pct = (x) => `${((x / n) * 100).toFixed(0)}%`;
  const avg = (f) => (list.reduce((s, r) => s + (f(r) ?? 0), 0) / n).toFixed(1);
  const evo = list.filter((r) => r.evolveDay);
  const causes = {};
  for (const r of list) causes[r.cause] = (causes[r.cause] || 0) + 1;
  const stuck = list.filter((r) => r.stuck);
  const passZ1 = list.filter((r) => r.km > 175 || r.win).length;
  const firstMods = {};
  for (const r of list) for (const m of r.mods.slice(0, 2)) { const id = m.split('@')[0]; firstMods[id] = (firstMods[id] || 0) + 1; }
  return {
    局数: n,
    通关率: pct(list.filter((r) => r.win).length),
    过第一战区守关: pct(passZ1),
    平均里程: avg((r) => r.km),
    平均天数: avg((r) => r.day),
    平均开路段数: avg((r) => r.legs),
    平均狩猎次数: avg((r) => r.hunts),
    进化率: pct(evo.length),
    进化平均天数: evo.length ? (evo.reduce((s, r) => s + r.evolveDay, 0) / evo.length).toFixed(1) : '无',
    进化平均里程: evo.length ? (evo.reduce((s, r) => s + r.evolveKm, 0) / evo.length).toFixed(0) : '无',
    T3率: pct(list.filter((r) => r.t3Day).length),
    死因分布: Object.fromEntries(Object.entries(causes).map(([k, v]) => [k, pct(v)])),
    最先装的改装件: Object.fromEntries(Object.entries(firstMods).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => [k, v])),
    分战区_守关前玩家战力: ZONE_BOSS_KM.map((k, i) => { const v = list.map((r) => r.powerAtBoss[i]).filter((x) => x != null); return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : '-'; }).join(' / '),
    分战区_守关Boss战力: ENGINE_CATALOG.HIGHWAY_ZONES.map((z) => z.bossPower).join(' / '),
    死在哪个战区: (() => { const d = [0, 0, 0, 0, 0]; for (const r of list) if (!r.win) d[Math.max(0, ZONE_BOSS_KM.findIndex((k) => r.km <= k))] += 1; return d.map((x) => pct(x)).join(' / '); })(),
    分战区_车甲最低平均: ZONE_BOSS_KM.map((k, i) => `${Math.round((list.reduce((a, r) => a + r.zoneMinArmor[i], 0) / n) * 100)}%`).join(' / '),
    卡死局数: stuck.length,
    卡死样例: stuck.slice(0, 3).map((r) => r.stuck),
  };
}

const STYLES = (process.env.STYLES || 'careful,casual,skip').split(',');
const STYLE_NAME = { careful: '认真新手（装柴暖、囤够口粮柴油、勤刷怪、见改装就装）', casual: '普通玩家（会进化、只装两件武装、低血修车、缺粮买粮，不刷怪）', skip: '跳过派（前七天直接跳到第 8 天）' };
for (const style of STYLES) {
  const list = [];
  for (let i = 0; i < N; i++) list.push(playRun(style));
  console.log(`\n===== ${STYLE_NAME[style]} =====`);
  console.log(JSON.stringify(summarize(list), null, 2));
}
