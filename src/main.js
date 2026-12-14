// 《这车我改定了 · 极寒前七天》v3.0 深度扩展主控制器
// 12 品牌车 × 24 分支进化 × 12 T3 终极核心 × 4 大怪物谱系 × 5 大末日废土商店 × 零 Emoji 工业 SVG 战术 UI

import {
  SCENE_ASSETS,
  VEHICLE_CATEGORIES,
  DRIVING_STANCES,
  CASH_OUT_OPTIONS,
  ORIGINS,
  VEHICLE_CATALOG,
  HIGHWAY_ZONES,
  GAME_TITLE,
  MONSTER_FACTIONS,
  MONSTER_CATALOG,
  TACTICAL_ITEMS,
  HIGHWAY_SHOPS,
  PREP_MARKETS,
  HEIRLOOM_UPGRADES,
  CREW_CATALOG,
  GOLDEN_FINGERS,
  CHASSIS_UPGRADES,
  TRAILER_CATALOG,
  TRAILER_SYNERGIES,
  DISASTER_TIMELINE,
  MILEAGE_PASS,
  LEADERBOARD_NPCS,
  ACHIEVEMENTS,
  ENDINGS_CATALOG,
  GACHA_POOLS,
  RARITY_META,
  ASCENSION_TIERS,
  WASTELAND_FACTIONS,
  TECH_TREE,
  STORY_ARCS_META,
  CRAFT_RECIPES,
  ROGUELITE_RELICS,
  RUN_BOUNTIES_DEF,
} from './data/catalog.js?v=136';
import {
  FACTION_LEADERS,
  DUNGEON_DIFFICULTIES,
  DUNGEON_CATALOG,
} from './data/worldContent.js?v=136';
import { DUNGEONS_55, DUNGEON_SECTORS } from './data/dungeons55.js?v=136';
import { STORY_ARCS_12_META, TOTAL_SAGA_CHAPTERS } from './data/stories100.js?v=136';
import { ALL_WORLD_NPCS } from './engine/worldSocialEngine.js?v=136';
import {
  TARGET_SANCTUARY_KM,
  normalizeMeta,
  serializeRun,
  deserializeRun,
  restorePendingEvent,
  isOriginUnlocked,
  isCarUnlocked,
  isFingerUnlocked,
  unlockOriginWithDiamonds,
  unlockCarWithDiamonds,
  unlockOrUpgradeFingerWithDiamonds,
  getAscensionConfig,
  techCost,
  heirloomCost,
  getTechLevel,
  upgradeTechNode,
  getDailyHuntLimit,
  getMonsterMasteryBonus,
  getScaledEnemyPower,
  getHighwayOfferCost,
  enterEndlessMode,
  getPrepNews,
  getVehicleDisplay,
  getCarPrice,
  getShopDiscount,
  getStartingTotalCash,
  upgradeHeirloom,
  claimMileagePass,
  createNewRun,
  abandonRunSafely,
  getStarterCar,
  talkToCrew,
  giftCrew,
  setDrivingStance,
  getEvolutionStatus,
  getT3Status,
  evolveVehicle,
  upgradeVehicleT3,
  computeVehicleStats,
  getFactionCounterInfo,
  getWinChancePreview,
  estimateTacticalWinChance,
  estimateTacticalOutcome,
  armTacticalItem,
  useNanoRepairKit,
  getZoneMonsters,
  startMonsterHunt,
  buyHighwayShopOffer,
  craftTacticalRecipe,
  getWeatherDef,
  getVehicleUltimate,
  chooseRelic,
  claimRunBounty,
  getTodayFlashDeal,
  buyPrepFlashDeal,
  doPrepHustle,
  getPrepReadiness,
  challengeLeaderboardNpc,
  settleGrudge,
  buyPrepMarketItem,
  buyOrUpgradeVehicle,
  executeCashOut,
  depositCashToVault,
  doPrepAction,
  addExtraPrepHours,
  installChassisUpgrade,
  attachTrailer,
  moveTrailerOrder,
  driveForward,
  generateRouteChoices,
  chooseRouteNode,
  executeCombatTurn,
  autoResolveCombat,
  scavengeStop,
  campRepair,
  chooseEventOption,
  clearEventOutcome,
  dismissPendingEvent,
  getWorldChronicleState,
  refreshGlobalChat,
  applyRedLight,
  applyRoadHorror,
  sendGlobalChatAction,
  interactGlobalChatPost,
  getNpcConversation,
  chooseNpcTopic,
  sendGlobalChatMessage,
  sendNpcChatMessage,
  findDungeonById,
  enterDungeon,
  resolveDungeonRoom,
  extractDungeon,
  reviveRun,
  doubleEndingRewards,
  rollGacha,
  isTechTreeMaxed,
  masteryXpNeed,
  MASTERY_PER_LEVEL,
  applyRoadHazard,
  settleDrivingLeg,
  autoDriveLeg,
  gritStacksFor,
  GRIT_PER_STACK,
  useAutoDriveCard,
  useAutoLootCard,
  autoLootLeg,
  hasCarWeapon, carWeapons, getEvoNextStatus, advanceEvolution, evoState,
} from './engine/gameEngine.js?v=136';
import { evoChildren, evoDirection, describeEffect, evoChoiceDelta, evoBaseDelta, evoBonus, EVO_MAX_LEVEL } from './data/evoTree.js?v=136';
import { lobbyTick, lobbyAct, lobbySay, lobbyLatest, lobbyAgo, lobbyCarTag, lobbyDm, lobbyDmAct, dmThreads, dmRead, dmUnreadTotal, lobbyProfile, relLabel, lobbySyncQuests, lobbyQuestDone, lobbyRules, RULE_STATUS, lobbyRoadsideFor } from './engine/lobbyChat.js?v=136';
import { GLOBAL_CHAT_INTERACTIVE } from './data/worldContent.js?v=136';
import { BOARDS, getBoard, myRanks, settleWeekly, weekIndex, weeklyMutator } from './engine/leaderboard.js?v=136';
import {
  MONETIZATION_MODES,
  initPlatform,
  getMonetizationMode,
  setMonetizationMode,
  hasMonthCard,
  activateMonthCard,
  getSettings,
  updateSettings,
  clearAllSaves,
  saveJson,
  loadJson,
  removeKey,
  haptic,
  requestRewardedAction,
} from './platform/platformBridge.js?v=136';
import { createVehicleRenderer } from './ui/vehicleCanvas.js?v=136';
import { hasInterior, openInterior } from './ui/interiorScene3d.js?v=136';
import { SFX, isMuted, setMuted, setVolume } from './ui/sfx.js?v=136';
import { icon } from './ui/icons.js?v=136';
import { createEncounterUI, ROLL_KMH } from './ui/encounterUI.js?v=136';
import { createWorldPlay } from './ui/worldPlay.js?v=136';
import { eventSceneFor } from './ui/eventScenes.js?v=136';
import { SUPPLY_POOLS } from './data/heroItems.js?v=136';
import { SEASONS, SEASON_START_DAY, SEASON_YEAR_DAYS, seasonOfDay, seasonDef } from './engine/seasons.js?v=136';

initPlatform();

const META_KEY = 'meta_v50';
const ACTIVE_RUN_KEY = 'active_run_v50';

// 兼容老存档平滑迁移
let meta = normalizeMeta(loadJson(META_KEY, null) || loadJson('meta_v40', null) || loadJson('meta_v30', null) || loadJson('meta_v20', null));
let savedActiveRun = deserializeRun(loadJson(ACTIVE_RUN_KEY, null) || loadJson('active_run_v40', null));
// 进游戏时结算上一周的挑战名次（只发一次），结果在开局页提示
let pendingWeeklySettle = settleWeekly(meta);
let run = null;
let userSettings = getSettings();

let startScreenMode = 'cover'; // 'cover' | 'wizard'
let wizFocus = {};
// 新的一局每一步正在看的那一项（看中的能用就直接算选上）
let wizScrollKeep = {};   // 新的一局每一步滚到哪了
let wizardStep = 1;            // 1 | 2 | 3
let showCombatItems = false;
const eventGuard = { ev: null, at: 0 };

let activeTab = 'terminal';    // 'terminal' | 'train' | 'social' | 'gacha' | 'blackbox'
let prepLocationId = null;     // null (都市行动地图) | 'supermarket' | 'pharmacy' | 'gas_hardware' | 'garage_mod' | 'dealership' | 'bank'
let hwSubTab = 'hub';          // 'hub' (公路行动大厅) | 'drive' | 'shops' | 'hunt' | 'craft'
let activeHwShopId = 'shop_arms';
let socialSubTab = 'chronicle'; // 'chronicle' | 'npc' | 'factions' | 'rank' | 'grudge'
let activeNpcId = 'npc_luchen';
let selectedDungeonTier = 1;
let selectedDungeonSector = 'all';
let bbSubTab = 'vault';        // 'vault' | 'tech' | 'codex' | 'bestiary' | 'intel'
let activeGachaPool = 'supply';
let viewportMode = 'live';     // 'live' (60fps实时公路) | 'art' (座驾立绘写真)
let activeJourney = null;      // { nodeIdx, node, startKm, totalKm, traveledKm, boosting, pickupsGot, rafId, lastTs, brakeTimer }
let carFilterCat = 'all';      // 'all' | 'starter' | 'entry' | 'offroad' | 'luxury' | 'heavy'
let dealerFilterCat = 'all';
let lastGachaDrops = [];
let showRateTable = false;

let selectedOrigin = 'worker';
let selectedFinger = 'space';
let selectedCar = 'ebike';
let selectedAscension = 0;
let selectedWeekly = false; // 开局时是否参加本周挑战
let rankBoardId = 'asc';    // 榜单页当前看哪张榜
let homeFxRaf = 0;

const elBrand = document.getElementById('brandPill');
const elStart = document.getElementById('startView');
const elCockpit = document.getElementById('cockpitView');
const elHud = document.getElementById('hudBar');
const elTerminal = document.getElementById('terminalBody');
const elTabs = document.getElementById('bottomTabs');
const elModal = document.getElementById('modalLayer');
const elToast = document.getElementById('toast');
const elViewportArtImg = document.getElementById('viewportArtImg');
const elViewportTopLeft = document.getElementById('viewportTopLeft');
const elViewportTelemetry = document.getElementById('viewportTelemetry');
const elViewportBadges = document.getElementById('viewportBadges');
const btnToggleView = document.getElementById('btnToggleView');
const btnCabin = document.getElementById('btnCabin');
const btnDiamondTop = document.getElementById('btnDiamondTop');
const btnHome = document.getElementById('btnHome');
const btnGuide = document.getElementById('btnGuide');
const btnSettings = document.getElementById('btnSettings');

elBrand.innerHTML = `${icon('truck', 16)} <span>${GAME_TITLE}</span> <span class="brand-badge">v11.1</span>`;
btnHome.innerHTML = `${icon('home', 15)} <span>封面</span>`;
btnGuide.innerHTML = `${icon('guide', 16)}`;
btnSettings.innerHTML = `${icon('settings', 16)}`;

function applySettings() {
  userSettings = getSettings();
  setMuted(!!userSettings.muted);
  setVolume(typeof userSettings.volume === 'number' ? userSettings.volume : 0.75);
  document.body.classList.toggle('font-large', userSettings.fontScale === 'large');
}
applySettings();

const renderer = createVehicleRenderer(document.getElementById('vehicleCanvas'), {
  onRoadPickup: (item) => {
    if (!run || !activeJourney || activeJourney.pickupsGot >= 2) return;
    activeJourney.pickupsGot += 1;
    const stats = computeVehicleStats(run, meta);
    if (item.kind === 'fuel') run.fuel = Math.min(stats.maxFuel + 140, run.fuel + item.qty);
    else if (item.kind === 'scrap') run.scrap += item.qty;
    else if (item.kind === 'food') run.food += item.qty;
    renderer.setDriveState({ pickupsCollected: activeJourney.pickupsGot });
    SFX.crateOpen('blue');
    haptic('light');
    showToast(`行驶中顺手捞起【${item.label}】：${item.popText}！`);
    renderHud();
  },
  // 路上的弃车、路障、雪堆、冰面：撞上掉车甲，躲开记一笔，到站结算
  onRoadSignal: (ev) => {
    if (!run || !activeJourney) return null;
    if (ev.type === 'ran') {
      const r = applyRedLight(run, meta, { ran: true });
      haptic('heavy'); SFX.hit?.(); renderHud(); persistState();
      showToast('闯了红灯。后座好像多了一个人。');
      if (r.rule) setTimeout(() => showToast(r.rule), 2200);
      return r;
    }
    if (ev.type === 'waited') {
      const r = applyRedLight(run, meta, { ran: false, count: ev.count });
      haptic('light'); renderHud(); persistState();
      if (r.rule) setTimeout(() => showToast(r.rule), 1600);
      return r;
    }
    if (ev.type === 'red') { haptic('medium'); showToast('前方红灯：踩住刹车，停在停止线后面'); }
    if (ev.type === 'hitch_seen') {
      showToast(ev.real ? `路边有人在招手。大厅里的 ${ev.who} 在 ${ev.km}km 求救过。踩住刹车停车。` : '路边有人在招手。大厅里没人报过这里。');
      return null;
    }
    if (ev.type === 'tunnel_dark') { haptic('medium'); showToast('隧道里的灯在一盏一盏地灭。'); return null; }
    if (ev.type === 'mirror_seen') { haptic('light'); showToast('旁边车道多了一辆和你一模一样的车。'); return null; }
    if (/^(hitch|mirror|straggler|tunnel)_/.test(ev.type)) {
      const r = applyRoadHorror(run, meta, ev.type, Math.random, ev);
      if ((r.real || r.it) && r.text) showToast(r.text);
      if (ev.type === 'tunnel_stop') showToast('它走到了挡风玻璃前面。');
      if (r.rule) setTimeout(() => showToast(r.rule), 1800);
      if (r.bad) { haptic('heavy'); SFX.hit?.(); }
      if (ev.type === 'mirror_block') showToast('它并到你前面了。');
      renderHud(); persistState();
      return r;
    }
    return null;
  },
  onRoadHazard: (ev) => {
    if (!run || !activeJourney) return null;
    if (ev.hit) {
      activeJourney.hits += 1;
      const dmg = applyRoadHazard(run, meta, ev.kind);
      haptic(dmg ? 'heavy' : 'light');
      if (dmg) SFX.hit?.();
      renderHud();
      updateDriveScoreDom();
      return { text: dmg ? `撞上${ev.label} 车甲 -${dmg}` : `${ev.label}打滑` };
    }
    activeJourney.dodged += 1;
    if (ev.near) activeJourney.near += 1;
    updateDriveScoreDom();
    return { text: ev.near ? '擦身而过' : '' };
  },
});

// 选择题事件和上方画面同步：底部弹出事件时，上方停车画面演出同一件事（结果卡还在时场景保留）
let lastSceneEv = null;
function syncEventStage() {
  if (activeJourney || !run || run.phase !== 'highway' || run.activeCombat) {
    if (!activeJourney && lastSceneEv) renderer.setEncounter?.(null);
    lastSceneEv = null; // 行驶中的遭遇由遭遇界面自己管
    return;
  }
  if (run.pendingEvent) lastSceneEv = run.pendingEvent;
  else if (!run.lastEventOutcome) lastSceneEv = null;
  if (!lastSceneEv && wpInst && wpInst.isOnFoot()) return;   // 人在车外走动：画面由 worldPlay 管
  renderer.setEncounter?.(lastSceneEv ? eventSceneFor(lastSceneEv, run) : null);
}

// 路边遭遇与人物界面（怪物拦路 / 宝箱 / 路边摊 / 下车打怪 / 人物背包 / 四个物资箱）
let encUIInst = null;
function encUI() {
  if (!encUIInst) {
    encUIInst = createEncounterUI({
      renderer, elTerminal, icon, SFX, haptic,
      getRun: () => run, getMeta: () => meta,
      // 停车下车走动时打怪也借用遭遇界面：那时的「这段路」是 worldPlay 给的
      getJourney: () => activeJourney || (wpInst && wpInst.isOnFoot() ? wpInst.journey : null),
      persist: () => persistState(), toast: (m) => showToast(m),
      rerenderPanel: () => { if (activeJourney) renderDrivingPanel(); else if (wpInst && wpInst.isOnFoot() && activeTab === 'terminal') renderMainTerminal(); },
      rerenderHud: () => renderHud(),
      onRoamResume: (e) => wpInst?.onFightDone(e),
    });
  }
  return encUIInst;
}

// 以 3D 世界为主界面时直接点画面：停车下车走动、车战点敌车开火
let wpInst = null;
let combatFireTap = null;
function worldPlay() {
  if (!wpInst) {
    wpInst = createWorldPlay({
      renderer, SFX, haptic,
      getRun: () => run, getMeta: () => meta,
      persist: () => persistState(), toast: (m) => showToast(m),
      rerenderHud: () => renderHud(),
      rerenderPanel: () => { if (activeTab === 'terminal' && !activeJourney) renderMainTerminal(); },
      encUI: () => encUI(),
      canRoam: () => !!run && !activeJourney && run.phase === 'highway' && !run.activeCombat && !run.pendingEvent && !run.lastEventOutcome
        && !run.activeDungeon && activeTab === 'terminal' && (document.body.dataset.sub || 'hub') === 'hub',
      combatOpen: () => activeTab === 'terminal' && !activeJourney,
      combatArmed: () => hasCarWeapon(run),
      combatTap: () => combatFireTap?.(),
    });
  }
  return wpInst;
}

// 实时 3D 驾驶时，一段路在巡航速度下大约开多少秒（要留出躲障碍、捡物资的时间）
const DRIVE_LEG_SECONDS = 24;

function updateDriveScoreDom() {
  const el = document.getElementById('tripScoreTxt');
  if (el && activeJourney) el.textContent = driveScoreText(activeJourney);
}
function driveScoreText(j) {
  return `躲过 ${j.dodged} · 撞上 ${j.hits}${j.near ? ` · 擦身 ${j.near}` : ''}`;
}

// 狩猎胜率缓存：车况、物资、改装不变时不重复模拟
const huntChanceCache = new Map();
// 事件里会进入多回合车战的选项（如战区守关）：同样用实打估算，和狩猎口径一致
function getTacticalChoicePreview(ev, c) {
  const key = ['ev', ev.id, c.combatNeed, c.fuelCost || 0, run.day, run.km, run.armor, run.fuel, run.installedUpgrades.length, run.evolved, run.t3Unlocked, (run.relics || []).length, run.armedItemId || '', run.stance].join('|');
  if (huntChanceCache.has(key)) return huntChanceCache.get(key);
  const out = estimateTacticalOutcome(run, meta, { enemyName: ev.title, faction: c.faction || ev.faction, isBoss: true, power: c.combatNeed }, 24, { fuelCost: c.fuelCost || 0 });
  if (huntChanceCache.size > 200) huntChanceCache.clear();
  huntChanceCache.set(key, out);
  return out;
}

function getHuntWinChance(m) {
  const key = [m.id, run.day, run.km, run.armor, run.fuel, run.installedUpgrades.length, run.evolved, run.t3Unlocked, (run.relics || []).length, run.armedItemId || '', run.stance].join('|');
  if (huntChanceCache.has(key)) return huntChanceCache.get(key);
  const out = estimateTacticalOutcome(run, meta, { enemyName: m.name, faction: m.faction, isBoss: !!m.elite, monsterId: m.id, power: m.power, rewards: m.loot });
  if (huntChanceCache.size > 200) huntChanceCache.clear();
  huntChanceCache.set(key, out);
  return out;
}

function cancelDrivingJourney() {
  if (!activeJourney) return;
  if (activeJourney.rafId) cancelAnimationFrame(activeJourney.rafId);
  if (activeJourney.brakeTimer) clearTimeout(activeJourney.brakeTimer);
  activeJourney = null;
  renderer.clearRoadPickups();
  renderer.setEncounter?.(null);
  encUI().hideHud();
  document.body.classList.remove('driving-mode');
  renderer.setDriveState({ driving: false, boosting: false, targetSpeedKmh: 0, legTotalKm: 0, legRemainKm: 0, rollKmh: 0 });
}

function updateLiveTelemetryDom() {
  if (!elViewportTelemetry || !run) return;
  const isPrep = run.phase === 'prep';
  const isWorldMain = document.body.classList.contains('world-main');
  if (isPrep || isWorldMain) {
    elViewportTelemetry.classList.add('hidden');
  } else {
    elViewportTelemetry.classList.remove('hidden');
  }
  const stats = computeVehicleStats(run, meta);
  const spd = activeJourney ? Math.max(0, renderer.getSpeedKmh()) : (run.activeCombat ? 32 : 0);
  const odo = activeJourney ? (activeJourney.startKm + activeJourney.traveledKm) : (run.km || 0);
  const remain = activeJourney ? Math.max(0, activeJourney.totalKm - activeJourney.traveledKm) : 0;
  const etaText = activeJourney
    ? (remain <= 0.1 ? `即将抵达 · ${activeJourney.node.title}` : `驶向 · ${activeJourney.node.title}`)
    : (run.activeCombat ? `交战中 · ${run.activeCombat.enemyName}` : `驻车待命`);

  if (!isWorldMain) {
    elViewportTelemetry.innerHTML = `
      <span class="speed-readout ${activeJourney?.boosting ? 'boosting' : ''}">${spd} <small>km/h</small></span>
      <span class="odo-readout">里程 ${odo.toFixed(1)}km</span>
      <span class="target-eta">${etaText}</span>
    `;
  }

  if (activeJourney) {
    const fill = document.getElementById('tripProgFill');
    const remEl = document.getElementById('tripRemainTxt');
    const spdEl = document.getElementById('tripSpeedTxt');
    const pct = Math.min(100, (activeJourney.traveledKm / Math.max(1, activeJourney.totalKm)) * 100);
    if (fill) fill.style.width = `${pct.toFixed(1)}%`;
    if (remEl) remEl.textContent = isWorldMain
      ? (remain <= 0.1 ? '减速停靠' : `${spd} km/h`)
      : (remain <= 0.1 ? '刹车入站中...' : `距目标 ${remain.toFixed(1)} km`);
    if (spdEl) spdEl.textContent = isWorldMain ? `实时车速 ${spd} km/h` : `实时车速 ${spd} km/h · 已推进 ${activeJourney.traveledKm.toFixed(1)}/${activeJourney.totalKm}km`;
  }
}

function completeDrivingJourney(instant = false, viaCard = false) {
  if (!activeJourney || !run || activeJourney.settling) return; // 刹车入站的 0.36 秒里再点也只结算一次
  activeJourney.settling = true;
  const { nodeIdx, node, startKm } = activeJourney;
  if (activeJourney.rafId) cancelAnimationFrame(activeJourney.rafId);
  activeJourney.rafId = 0;
  renderer.setThrottle?.(0);
  // 开车成绩：自己开完的按躲/撞结算；中途「直接冲抵」的，剩下的路交给自动驾驶（会撞上一部分障碍）
  const j0 = activeJourney;
  const leftFrac = 1 - j0.traveledKm / Math.max(1, j0.totalKm);
  let driveText = '';
  if (renderer.is3dActive()) {
    if (instant && leftFrac > 0.05) {
      driveText = viaCard ? useAutoDriveCard(run, meta, leftFrac).text : autoDriveLeg(run, meta, leftFrac).text;
      if (j0.hits || j0.dodged) driveText = `前段自己开：${driveScoreText(j0)}。${driveText}`;
      if (j0.autoLoot) driveText = [driveText, autoLootLeg(run, meta, leftFrac, j0.pickupsGot)].filter(Boolean).join('');
    } else {
      driveText = settleDrivingLeg(run, meta, { hits: j0.hits, dodged: j0.dodged, near: j0.near });
    }
  }

  const finalize = () => {
    const pickedNode = node;
    activeJourney = null;
    renderer.clearRoadPickups();
    renderer.setEncounter?.(null);
    encUI().hideHud();
  document.body.classList.remove('driving-mode');
    renderer.setDriveState({ driving: false, boosting: false, targetSpeedKmh: 0, legTotalKm: 0, legRemainKm: 0, rollKmh: 0 });
    // 用发车时的数：路上撞的、捡的、零失误奖励都算进这张到站结算卡
    const prevKm = run.km;
    const prevFuel = j0.atStart?.fuel ?? run.fuel;
    const prevArmor = j0.atStart?.armor ?? run.armor;
    const prevScrap = j0.atStart?.scrap ?? run.scrap;
    const prevFood = j0.atStart?.food ?? run.food;
    const prevMorale = j0.atStart?.morale ?? run.morale;

    const textBefore = run.lastResultText;
    chooseRouteNode(run, meta, nodeIdx);
    hwSubTab = 'hub';
    // 到站没产生新文字时，不要把上一次的旧文字拼进来
    const freshText = run.lastResultText !== textBefore ? run.lastResultText : '';

    // 如果抵达后没有弹出事件/战斗且没有结局，则展示清晰的「抵达站点结算卡」
    if (!run.pendingEvent && !run.activeCombat && run.phase !== 'ended') {
      const deltas = [];
      if (run.km > prevKm) deltas.push({ label: '推进里程', amountText: `+${run.km - prevKm}km`, kind: 'gain' });
      if (run.fuel !== prevFuel) deltas.push({ label: '柴油', amountText: `${run.fuel > prevFuel ? '+' : ''}${run.fuel - prevFuel}L`, kind: run.fuel > prevFuel ? 'gain' : 'loss' });
      if (run.scrap !== prevScrap) deltas.push({ label: '废铁', amountText: `${run.scrap > prevScrap ? '+' : ''}${run.scrap - prevScrap}`, kind: run.scrap > prevScrap ? 'gain' : 'loss' });
      if (run.food !== prevFood) deltas.push({ label: '口粮', amountText: `${run.food > prevFood ? '+' : ''}${run.food - prevFood}天`, kind: run.food > prevFood ? 'gain' : 'loss' });
      if (run.armor !== prevArmor) deltas.push({ label: '车甲', amountText: `${run.armor > prevArmor ? '+' : ''}${run.armor - prevArmor}`, kind: run.armor > prevArmor ? 'gain' : 'loss' });
      if (run.morale !== prevMorale) deltas.push({ label: '士气', amountText: `${run.morale > prevMorale ? '+' : ''}${run.morale - prevMorale}`, kind: run.morale > prevMorale ? 'gain' : 'loss' });
      run.lastEventOutcome = {
        title: `已抵达 · ${pickedNode?.title || '前方路段'}`,
        choiceLabel: `从 ${startKm}km 驾车行驶至 ${run.km}km`,
        banner: pickedNode?.banner || computeVehicleStats(run, meta).zone.banner,
        text: [driveText, freshText].filter(Boolean).join('\n') || run.lastResultText,
        deltas,
      };
    } else if (driveText) {
      run.lastResultText = [driveText, freshText].filter(Boolean).join('\n');
    }

    elTerminal.scrollTop = 0;
    persistState();
    render();
  };

  if (instant) {
    finalize();
    return;
  }
  renderer.triggerBrake();
  renderer.setDriveState({ targetSpeedKmh: 0, boosting: false, legRemainKm: 0, rollKmh: 0 });
  haptic('medium');
  activeJourney.brakeTimer = setTimeout(finalize, 360);
}

function startDrivingJourney(nodeIdx) {
  if (!run || run.phase !== 'highway' || run.pendingEvent || run.activeCombat || activeJourney) return;
  if (!Array.isArray(run.routeChoices) || run.routeChoices.length === 0) {
    run.routeChoices = generateRouteChoices(run, meta);
  }
  const node = run.routeChoices[nodeIdx] || run.routeChoices[0];
  if (!node) return;
  const stats = computeVehicleStats(run, meta);
  const rawKm = Math.max(12, Math.min(48, (node.kmDelta || 22) + (stats.speedBonus || 0)));
  const bossDist = !run.endlessMode && !run.defeatedBosses.includes(stats.zone.id)
    ? Math.max(8, stats.zone.bossKm - run.km)
    : rawKm;
  const totalKm = Math.min(rawKm, bossDist);

  viewportMode = 'live';
  document.body.classList.add('driving-mode');
  SFX.engine();
  haptic('light');

  activeJourney = {
    nodeIdx,
    node,
    startKm: run.km,
    totalKm,
    traveledKm: 0,
    boosting: false,
    pickupsGot: 0,
    hits: 0,
    dodged: 0,
    near: 0,
    atStart: { armor: run.armor, fuel: run.fuel, scrap: run.scrap, food: run.food, morale: run.morale },
    autoLoot: false,
    rafId: 0,
    brakeTimer: null,
    lastTs: performance.now(),
  };

  renderer.clearRoadPickups();
  // 大厅里有人在这段路上求救：开到他报的公里数，他就真的站在路边
  { const rs = lobbyRoadsideFor(run, totalKm); if (rs) renderer.planRoadside?.(rs); }
  // 路边遭遇要等 3D 画面启动后再排（发车那一刻 3D 可能还没切过来），见行驶循环里的补排
  activeJourney.encounters = [];
  activeJourney.encScheduled = false;
  renderer.setState(run, meta, 'live');
  renderer.setDriveState({
    driving: true,
    boosting: false,
    targetSpeedKmh: stats.cruiseSpeedKmh,
    displayKm: run.km,
    legTotalKm: totalKm,
    legRemainKm: totalKm,
    targetLabel: node.title,
    targetKind: node.kind,
    pickupsCollected: 0,
    pickupCooldown: 1.0,
    autoLoot: false,
  });

  renderViewportArt();
  renderMainTerminal();

  const tick = (now) => {
    if (!activeJourney || !run) return;
    const dt = Math.min(0.05, Math.max(0.008, (now - activeJourney.lastTs) / 1000));
    activeJourney.lastTs = now;
    // 属性每半秒刷新一次（切换档位会改巡航速度），不再每帧重算
    activeJourney.statsAge = (activeJourney.statsAge ?? 99) + dt;
    if (!activeJourney.curStats || activeJourney.statsAge > 0.5) {
      activeJourney.curStats = computeVehicleStats(run, meta);
      activeJourney.statsAge = 0;
    }
    const curStats = activeJourney.curStats;
    // 3D 画面刚启动：补排这段路的遭遇，并把驾驶面板换成 3D 版（踏板、道具卡）
    if (!activeJourney.encScheduled && renderer.is3dActive()) {
      activeJourney.encScheduled = true;
      encUI().schedule(activeJourney);
      renderDrivingPanel();
    }
    // 路边遭遇：打怪时车不停，按怠速慢慢推进里程（不会在打架中途到站）；开箱、逛摊停车不推进
    if (encUI().maybeTrigger(activeJourney)) {
      if (activeJourney.encounter?.kind === 'monster' && renderer.is3dActive()) {
        const crawl = (activeJourney.totalKm / DRIVE_LEG_SECONDS) * (ROLL_KMH / Math.max(20, curStats.cruiseSpeedKmh));
        activeJourney.traveledKm = Math.min(activeJourney.totalKm - 0.05, activeJourney.traveledKm + crawl * dt);
        renderer.setDriveState({ displayKm: activeJourney.startKm + activeJourney.traveledKm, legRemainKm: Math.max(0, activeJourney.totalKm - activeJourney.traveledKm) });
      }
      encUI().tick(dt);
      updateLiveTelemetryDom();
      activeJourney.rafId = requestAnimationFrame(tick);
      return;
    }
    const effKmh = curStats.cruiseSpeedKmh * (activeJourney.boosting ? 1.58 : 1.0);
    // 3D 画面下一段路约 DRIVE_LEG_SECONDS 秒（开氮气更快，冲出路面变慢）；2D 旧画面保持原来的快进节奏
    const kmPerSec = renderer.is3dActive()
      ? (activeJourney.totalKm / DRIVE_LEG_SECONDS) * (activeJourney.boosting ? 1.58 : 1.0) * renderer.getPaceFactor()
      : Math.max(3.6, effKmh * 0.088);
    activeJourney.traveledKm = Math.min(activeJourney.totalKm, activeJourney.traveledKm + kmPerSec * dt);
    const remain = Math.max(0, activeJourney.totalKm - activeJourney.traveledKm);

    renderer.setDriveState({
      driving: true,
      boosting: activeJourney.boosting,
      targetSpeedKmh: curStats.cruiseSpeedKmh,
      displayKm: activeJourney.startKm + activeJourney.traveledKm,
      legRemainKm: remain,
    });
    updateLiveTelemetryDom();

    if (remain <= 0) {
      completeDrivingJourney(false);
      return;
    }
    activeJourney.rafId = requestAnimationFrame(tick);
  };
  activeJourney.rafId = requestAnimationFrame(tick);
}

let toastTimer = null;
function showToast(msg) {
  elToast.textContent = msg;
  elToast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => elToast.classList.add('hidden'), 2800);
}

function persistState() {
  saveJson(META_KEY, meta);
  if (run && run.phase !== 'ended') {
    const ser = serializeRun(run);
    saveJson(ACTIVE_RUN_KEY, ser);
    savedActiveRun = deserializeRun(ser);
  } else if (run && run.phase === 'ended') {
    removeKey(ACTIVE_RUN_KEY);
    savedActiveRun = null;
  }
}

function updateTopBar() {
  btnHome.classList.toggle('hidden', !run && startScreenMode === 'cover');
  if (btnDiamondTop) {
    btnDiamondTop.innerHTML = `${icon('diamond', 13)} <span>${meta.diamonds || 0}</span>`;
  }
}

function stopHomeFx() {
  if (homeFxRaf) {
    cancelAnimationFrame(homeFxRaf);
    homeFxRaf = 0;
  }
}

function startHomeFxCanvas() {
  stopHomeFx();
  const cv = document.getElementById('homeFxCanvas');
  if (!cv) return;
  const ctx = cv.getContext('2d');
  const resize = () => {
    const r = cv.getBoundingClientRect();
    cv.width = Math.max(320, Math.round(r.width));
    cv.height = Math.max(480, Math.round(r.height));
  };
  resize();

  const flakes = Array.from({ length: 78 }, () => ({
    x: Math.random() * cv.width,
    y: Math.random() * cv.height,
    r: 1 + Math.random() * 2.4,
    vx: -1.1 - Math.random() * 1.8,
    vy: 1.2 + Math.random() * 2.4,
    a: 0.25 + Math.random() * 0.6,
  }));
  const embers = Array.from({ length: 24 }, () => ({
    x: cv.width * (0.2 + Math.random() * 0.6),
    y: cv.height * (0.55 + Math.random() * 0.45),
    r: 1.2 + Math.random() * 2,
    vx: -0.6 + Math.random() * 1.2,
    vy: -0.7 - Math.random() * 1.4,
    a: 0.4 + Math.random() * 0.55,
  }));

  let t = 0;
  const tick = () => {
    if (!document.getElementById('homeFxCanvas')) { stopHomeFx(); return; }
    t += 0.016;
    ctx.clearRect(0, 0, cv.width, cv.height);

    // 动态极光流动光带
    const g = ctx.createLinearGradient(0, 0, cv.width, cv.height * 0.42);
    const pulse = 0.09 + Math.sin(t * 0.9) * 0.04;
    g.addColorStop(0, `rgba(16, 185, 129, ${pulse})`);
    g.addColorStop(0.5, `rgba(121, 196, 242, ${pulse * 1.2})`);
    g.addColorStop(1, 'rgba(139, 92, 246, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, cv.width, cv.height * 0.45);

    // 暴雪斜飞粒子
    for (const f of flakes) {
      f.x += f.vx;
      f.y += f.vy;
      if (f.y > cv.height) { f.y = -6; f.x = Math.random() * cv.width * 1.2; }
      if (f.x < -8) f.x = cv.width + 6;
      ctx.beginPath();
      ctx.fillStyle = `rgba(224, 242, 254, ${f.a})`;
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 列车琥珀火星上升粒子
    for (const e of embers) {
      e.x += e.vx + Math.sin(t * 2 + e.y * 0.03) * 0.35;
      e.y += e.vy;
      if (e.y < cv.height * 0.32) {
        e.y = cv.height * (0.72 + Math.random() * 0.28);
        e.x = cv.width * (0.2 + Math.random() * 0.6);
      }
      ctx.beginPath();
      ctx.fillStyle = `rgba(229, 162, 62, ${e.a})`;
      ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
      ctx.fill();
    }
    homeFxRaf = requestAnimationFrame(tick);
  };
  homeFxRaf = requestAnimationFrame(tick);
}

function openDiamondModal() {
  elModal.classList.remove('hidden');
  const isHybrid = getMonetizationMode() === MONETIZATION_MODES.HYBRID;
  const draw = () => {
    elModal.innerHTML = `
      <div class="modal-box">
        <div class="sheet-handle"></div>
        <div class="modal-head">
          <div>
            <div class="event-speaker">钻石补给站</div>
            <h3 class="modal-title">持有 <span class="modal-num ice">${icon('diamond', 15)} ${meta.diamonds || 0}</span> 钻石</h3>
          </div>
          <button id="btnCloseDiaX" class="ios-icon-btn" aria-label="关闭">${icon('close', 16)}</button>
        </div>
        <div class="radio-feed" style="margin-bottom:10px">钻石用于提前解锁出身、座驾提车资格和金手指（含升阶）。每局结算、成就与里程碑都会发放钻石。</div>
        <div class="list-block">
          <div class="list-card">
            <div class="list-card-info">
              <div class="list-card-title">${icon('play', 12)} 激励补给 · 领 80 钻石</div>
              <div class="list-card-desc">观看 3 秒激励视频领取，开通月卡后免看直领</div>
            </div>
            <button id="btnAdDiamond" class="small-action-btn ice">+80 钻</button>
          </div>
          ${isHybrid ? `
            <div class="list-card">
              <div class="list-card-info">
                <div class="list-card-title">${icon('crown', 12)} 首充礼包 <span class="pick-tag">演示</span></div>
                <div class="list-card-desc">320 钻石 + 绝密黑盒钥匙 ×2</div>
              </div>
              <button class="small-action-btn" data-iap-dia="320" data-iap-bb="2">$0.99</button>
            </div>
            <div class="list-card">
              <div class="list-card-info">
                <div class="list-card-title">${icon('diamond', 12)} 钻石箱 <span class="pick-tag">演示</span></div>
                <div class="list-card-desc">1,280 钻石，足够解锁一项神话金手指或顶级座驾资格</div>
              </div>
              <button class="small-action-btn" data-iap-dia="1280" data-iap-bb="0">$4.99</button>
            </div>
          ` : ''}
        </div>
        <button id="btnCloseDia" class="btn-secondary modal-close-btn">返回</button>
      </div>
    `;
    const close = () => elModal.classList.add('hidden');
    document.getElementById('btnCloseDiaX').onclick = close;
    document.getElementById('btnCloseDia').onclick = close;
    document.getElementById('btnAdDiamond').onclick = () => {
      triggerReward('免费领取 80 钻石补给', () => {
        meta.diamonds = (meta.diamonds || 0) + 80;
        showToast('钻石 +80 已入账！');
      });
    };
    elModal.querySelectorAll('[data-iap-dia]').forEach((b) => {
      b.onclick = () => {
        const d = Number(b.dataset.iapDia);
        const bb = Number(b.dataset.iapBb || 0);
        meta.diamonds = (meta.diamonds || 0) + d;
        meta.blackboxKeys += bb;
        SFX.crateOpen('red');
        saveJson(META_KEY, meta);
        showToast(`海外演示充值成功：钻石 +${d}${bb > 0 ? `，绝密黑盒 +${bb}` : ''}！`);
        draw();
        render();
      };
    });
  };
  draw();
}

if (btnDiamondTop) {
  btnDiamondTop.addEventListener('click', () => { SFX.click(); openDiamondModal(); });
}

btnHome.addEventListener('click', () => {
  SFX.click();
  cancelDrivingJourney();
  if (run && run.phase !== 'ended') {
    persistState();
    showToast('已自动保存本局进度，可在封面随时继续驾驶');
  }
  run = null;
  startScreenMode = 'cover';
  renderer.setState(null, meta);
  render();
});
btnGuide.addEventListener('click', () => { SFX.click(); openGuideModal(); });
btnSettings.addEventListener('click', () => { SFX.click(); openSettingsModal(); });
elModal.addEventListener('click', (e) => {
  if (e.target === elModal && (!run || run.phase !== 'ended') && !document.getElementById('adCancel')) {
    elModal.classList.add('hidden');
  }
});
// 车内视角：行驶画面右上角与进化改装页都能进；打开时暂停 3D 公路渲染
let cabinOpen = false;
async function openCabin() {
  if (cabinOpen || !run) return;
  cabinOpen = true;
  SFX.click();
  renderer.setSuspended(true);
  const done = () => { cabinOpen = false; renderer.setSuspended(false); };
  const view = await openInterior(run, { stats: computeVehicleStats(run, meta), onClose: done })
    .catch((err) => { console.warn('车内视角打开失败：', err); return null; });
  if (!view) { done(); showToast('车内画面加载失败'); }
}
btnCabin.addEventListener('click', openCabin);
btnToggleView.addEventListener('click', () => {
  SFX.click();
  viewportMode = viewportMode === 'live' ? 'art' : 'live';
  renderViewportArt();
});

function openSimulatedAdModal({ reason, onComplete }) {
  let sec = 3;
  elModal.classList.remove('hidden');
  const draw = () => {
    elModal.innerHTML = `
      <div class="modal-box">
        <div class="sheet-handle"></div>
        <div class="event-speaker">本地 3 秒速播预览</div>
        <h3 class="modal-title">${reason}</h3>
        <p class="event-text">上线 TapTap H5 或海外 App Store 时此处拉起原生激励视频；开通海外「免广告月卡」后全部奖励免看直领。</p>
        <div style="text-align:center;font-family:var(--font-mono);font-size:19px;color:var(--amber-hi);margin:10px 0;">
          ${sec > 0 ? `奖励倒计时：${sec}s` : '观看完成，可领取奖励'}
        </div>
        <div class="start-actions">
          <button id="adCancel" class="btn-secondary">关闭</button>
          <button id="adClaim" class="btn-ignite" ${sec > 0 ? 'disabled' : ''}>${sec > 0 ? '请稍候…' : '领取奖励'}</button>
        </div>
      </div>
    `;
    document.getElementById('adCancel').onclick = () => { clearInterval(iv); elModal.classList.add('hidden'); };
    if (sec <= 0) {
      document.getElementById('adClaim').onclick = () => {
        elModal.classList.add('hidden');
        SFX.crateOpen('gold');
        onComplete();
        persistState();
        render();
      };
    }
  };
  draw();
  const iv = setInterval(() => { sec -= 1; if (sec <= 0) clearInterval(iv); draw(); }, 1000);
}

function triggerReward(reason, callback) {
  requestRewardedAction({
    reason,
    onShowModal: openSimulatedAdModal,
    onReward: (info) => {
      callback(info);
      if (info.skippedByMonthCard) showToast('免广告月卡生效：已直接领取奖励');
      persistState();
      render();
    },
  });
}

// 局外成长的两页（天赋、蓝图科技）互相切换
document.addEventListener('click', (ev) => {
  const b = ev.target.closest?.('[data-grow]');
  if (!b || b.classList.contains('on')) return;
  SFX.click();
  if (b.dataset.grow === 'tech') openTechTreeModal(); else openHeirloomModal();
});

function openRecordsModal() {
  elModal.classList.remove('hidden');
  const kills = meta.totalMonsterKills || 0;
  const rows = [
    ['打过的局数', `${meta.runs || 0} 局`],
    ['最远到过', `${meta.bestKm || 0} 公里`],
    ['最长撑过', `${meta.bestDay || 0} 天`],
    ['累计里程', `${(meta.totalKm || 0).toLocaleString()} 公里`],
    ['打倒的怪', `${kills} 只`],
    ['车战赢过别的车队', `${meta.pvpWins || 0} 次`],
    ['通关的最高灾变', meta.bestAscensionCleared != null && meta.bestAscensionCleared >= 0 ? `${meta.bestAscensionCleared} 级` : '还没通关'],
    ['已解锁的车', `${meta.unlockedCars?.length || 0} / ${VEHICLE_CATALOG.length}`],
  ];
  elModal.innerHTML = `
    <div class="modal-box">
      <div class="sheet-handle"></div>
      <h3 class="modal-title">战绩</h3>
      <dl class="rec-list">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
      <button id="btnCloseRec" class="btn-secondary" style="width:100%;min-height:42px">返回</button>
    </div>`;
  document.getElementById('btnCloseRec').onclick = () => elModal.classList.add('hidden');
}

function openHeirloomModal() {
  elModal.classList.remove('hidden');
  const draw = () => {
    elModal.innerHTML = `
      <div class="modal-box">
        <div class="sheet-handle"></div>
        <h3 class="modal-title">局外成长</h3>
        <div class="grow-switch"><button data-grow="hl" class="on">天赋<i>${meta.reincarnationPts || 0}</i></button><button data-grow="tech" class="">蓝图科技<i>${meta.blueprintPts || 0}</i></button></div>
        <div class="radio-feed" style="margin-bottom:10px">开局资金余额：<strong style="color:var(--amber-hi)">¥${(meta.vaultCash || 0).toLocaleString()}</strong><br/>每局结算的继承金与托管信托都会汇入这里，逐步攒够 <strong>兰博超跑（¥36 万）</strong>、<strong>乌尼莫克（¥62 万）</strong>与<strong>卡特彼勒矿山巨兽（¥98 万）</strong>的车款。</div>
        <div class="option-list" style="margin-bottom:12px">
          ${HEIRLOOM_UPGRADES.map((hl) => {
            const cur = meta.heirlooms[hl.id] || 0;
            const cost = heirloomCost(hl, cur);
            const maxed = cur >= hl.maxLv;
            return `
              <div class="list-card">
                <div class="list-card-info">
                  <div class="list-card-title">${hl.name} <span class="pick-tag">Lv.${cur}/${hl.maxLv}</span></div>
                  <div class="list-card-desc">${hl.desc}</div>
                </div>
                <button class="small-action-btn" data-hl-up="${hl.id}" ${maxed || (meta.reincarnationPts || 0) < cost ? 'disabled' : ''}>
                  ${maxed ? '已满级' : `升级 · ${cost}点`}
                </button>
              </div>
            `;
          }).join('')}
        </div>
        <button id="btnCloseHl" class="btn-ignite" style="width:100%">返回</button>
      </div>
    `;
    elModal.querySelectorAll('[data-hl-up]').forEach((b) => {
      b.onclick = () => {
        const res = upgradeHeirloom(meta, b.dataset.hlUp);
        if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
        SFX.crateOpen('gold');
        showToast(res.msg);
        saveJson(META_KEY, meta);
        draw();
        if (!run) renderStartView();
      };
    });
    document.getElementById('btnCloseHl').onclick = () => elModal.classList.add('hidden');
  };
  draw();
}

function openTechTreeModal() {
  elModal.classList.remove('hidden');
  const branchNames = { chassis: '重工底盘系', trade: '商贸外交系', tactics: '末日战术系' };
  const draw = () => {
    elModal.innerHTML = `
      <div class="modal-box">
        <div class="sheet-handle"></div>
        <h3 class="modal-title">局外成长</h3>
        <div class="grow-switch"><button data-grow="hl" class="">天赋<i>${meta.reincarnationPts || 0}</i></button><button data-grow="tech" class="on">蓝图科技<i>${meta.blueprintPts || 0}</i></button></div>
        <div class="radio-feed" style="margin-bottom:9px">通关赤道方舟、挑战更高灾变等级（0→10 级）、击败无尽极夜环带霸主、完成故事链成就，都能获得蓝图积分。</div>
        ${['chassis', 'trade', 'tactics'].map((br) => `
          <div class="section-label" style="margin-top:4px"><span>${branchNames[br]}</span><span>Lv.1→Lv.5</span></div>
          <div class="option-list" style="margin-bottom:8px">
            ${TECH_TREE.filter((t) => t.branch === br).map((node) => {
              const cur = getTechLevel(meta, node.id);
              const cost = techCost(node, cur);
              const maxed = cur >= node.maxLv;
              return `
                <div class="list-card">
                  <div class="list-card-info">
                    <div class="list-card-title">${node.name} <span class="pick-tag">Lv.${cur}/${node.maxLv}</span></div>
                    <div class="list-card-desc">${node.desc}</div>
                  </div>
                  <button class="small-action-btn" data-tc-up="${node.id}" ${maxed || (meta.blueprintPts || 0) < cost ? 'disabled' : ''}>
                    ${maxed ? '已满' : `${cost}分升`}
                  </button>
                </div>
              `;
            }).join('')}
          </div>
        `).join('')}
        <button id="btnCloseTc" class="btn-ignite" style="width:100%">返回</button>
      </div>
    `;
    elModal.querySelectorAll('[data-tc-up]').forEach((b) => {
      b.onclick = () => {
        const res = upgradeTechNode(meta, b.dataset.tcUp);
        if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
        SFX.crateOpen('gold');
        showToast(res.msg);
        saveJson(META_KEY, meta);
        draw();
        if (!run) renderStartView();
      };
    });
    document.getElementById('btnCloseTc').onclick = () => elModal.classList.add('hidden');
  };
  draw();
}

function openStartGachaModal() {
  elModal.classList.remove('hidden');
  const draw = () => {
    const pool = GACHA_POOLS[activeGachaPool];
    const isBB = activeGachaPool === 'blackbox';
    const keys = isBB ? meta.blackboxKeys : meta.supplyKeys;
    const goldPityLeft = pool.hardPityGold - (isBB ? meta.pity.blackboxGold : meta.pity.supplyGold);
    const crateImg = isBB ? SCENE_ASSETS.crateBlackbox : SCENE_ASSETS.crateMilitary;

    elModal.innerHTML = `
      <div class="modal-box">
        <div class="sheet-handle"></div>
        <div class="event-speaker">蓝图与金手指补给</div>
        <h3 class="modal-title" style="margin:0 0 10px">${pool.name}</h3>
        <div class="pool-tabs">
          <button class="rank-tab ${!isBB ? 'active' : ''}" id="mPoolSupply">军用空投箱<em class="pool-keys">${meta.supplyKeys || 0}</em></button>
          <button class="rank-tab ${isBB ? 'active' : ''}" id="mPoolBB">绝密黑盒<em class="pool-keys">${meta.blackboxKeys || 0}</em></button>
        </div>
        <div class="crate-stage" style="margin-bottom:10px">
          <img id="mCrateArt" class="crate-art-img" src="${crateImg}" alt="${pool.name}" style="width:112px;height:112px" />
          <div class="supply-ticket">
            钥匙 <strong>${keys}</strong> 把 · 距保底${isBB ? '红/金品' : '金品'}还差 <strong>${Math.max(1, goldPityLeft)}</strong> 抽
          </div>
          <div class="start-actions">
            <button id="mRoll1" class="btn-secondary" style="flex:1" ${keys < 1 ? 'disabled' : ''}>开启 1 次 · 1 把</button>
            <button id="mRoll5" class="btn-ignite" style="flex:1" ${keys < 5 ? 'disabled' : ''}>五连开启 · 5 把</button>
          </div>
          ${gachaDropsHtml(lastGachaDrops)}
        </div>
        <button id="btnCloseStartGacha" class="btn-secondary" style="width:100%">返回封面</button>
      </div>
    `;
    document.getElementById('mPoolSupply').onclick = () => { SFX.click(); activeGachaPool = 'supply'; draw(); };
    document.getElementById('mPoolBB').onclick = () => { SFX.click(); activeGachaPool = 'blackbox'; draw(); };
    const doModalRoll = (n) => {
      const res = rollGacha(meta, activeGachaPool, n);
      if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
      lastGachaDrops = res.results;
      const best = res.results.find((r) => r.rarity === 'red' || r.rarity === 'gold')?.rarity || 'purple';
      SFX.crateOpen(best);
      haptic(best === 'red' || best === 'gold' ? 'heavy' : 'medium');
      saveJson(META_KEY, meta);
      draw();
      renderStartView();
      const art = document.getElementById('mCrateArt');
      if (art) art.classList.add('shake');
    };
    document.getElementById('mRoll1').onclick = () => doModalRoll(1);
    document.getElementById('mRoll5').onclick = () => doModalRoll(5);
    document.getElementById('btnCloseStartGacha').onclick = () => { elModal.classList.add('hidden'); renderStartView(); };
  };
  draw();
}

// ==========================================
// v5.0 原生 iOS 系统设置抽屉（音效/音量/震动/大字/战斗倍速/自动托管/商业模式/存档导出导入/清空）
// ==========================================
function encodeSaveBundle() {
  const payload = {
    v: 50,
    ts: Date.now(),
    meta,
    activeRun: run && run.phase !== 'ended' ? serializeRun(run) : (savedActiveRun ? serializeRun(savedActiveRun) : null),
  };
  const json = JSON.stringify(payload);
  return btoa(unescape(encodeURIComponent(json)));
}

function importSaveBundle(code) {
  try {
    const raw = decodeURIComponent(escape(atob(code.trim())));
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.meta) return { ok: false, msg: '存档码格式无效' };
    meta = normalizeMeta(parsed.meta);
    saveJson(META_KEY, meta);
    if (parsed.activeRun) {
      saveJson(ACTIVE_RUN_KEY, parsed.activeRun);
      savedActiveRun = deserializeRun(parsed.activeRun);
    } else {
      removeKey(ACTIVE_RUN_KEY);
      savedActiveRun = null;
    }
    run = null;
    startScreenMode = 'cover';
    return { ok: true, msg: `成功导入第 ${meta.runs + 1} 局存档（开局资金 ¥${(meta.vaultCash || 0).toLocaleString()}）！` };
  } catch {
    return { ok: false, msg: '解析失败：请确认粘贴了完整的 Base64 存档码' };
  }
}

function openSettingsModal() {
  elModal.classList.remove('hidden');
  let confirmClear = false;
  let exportedCode = '';

  const draw = () => {
    const s = getSettings();
    const mode = getMonetizationMode();
    const volPct = Math.round((typeof s.volume === 'number' ? s.volume : 0.75) * 100);
    elModal.innerHTML = `
      <div class="modal-box">
        <div class="sheet-handle"></div>
        <div class="modal-head">
          <div>
            <div class="event-speaker">系统设置</div>
            <h3 class="modal-title">游戏设置与存档管理</h3>
          </div>
          <button id="btnCloseSetX" class="ios-icon-btn" aria-label="关闭">${icon('close', 16)}</button>
        </div>

        ${run ? `<div class="set-quick"><button id="btnSetHome" class="btn-secondary">保存并回到封面</button><button id="btnSetGuide" class="btn-secondary">玩法说明</button></div>` : ''}
        <div class="setting-group">
          <div class="setting-row">
            <div>
              <div class="setting-label">音效总开关</div>
              <div class="setting-sub">引擎、炮火、开箱与警报音效</div>
            </div>
            <button id="swSound" class="ios-switch ${!s.muted ? 'on' : ''}" aria-label="音效开关"></button>
          </div>
          <div class="setting-row">
            <div>
              <div class="setting-label">主音量 <span class="modal-num" id="volPctLabel">${volPct}%</span></div>
              <div class="setting-sub">拖动调节音效响度</div>
            </div>
            <input id="rngVol" class="ios-range" type="range" min="0" max="100" value="${volPct}" />
          </div>
          <div class="setting-row">
            <div>
              <div class="setting-label">触觉震动反馈</div>
              <div class="setting-sub">出炮、撞击打断与开出红/金品质时震动</div>
            </div>
            <button id="swHaptic" class="ios-switch ${s.haptics ? 'on' : ''}" aria-label="震动开关"></button>
          </div>
        </div>

        <div class="setting-group">
          <div class="setting-row">
            <div>
              <div class="setting-label">显示字号</div>
              <div class="setting-sub">大字护眼模式适合手机单手阅读剧情</div>
            </div>
            <div class="seg-ctrl">
              <button class="seg-btn ${s.fontScale !== 'large' ? 'active' : ''}" data-font="normal">标准</button>
              <button class="seg-btn ${s.fontScale === 'large' ? 'active' : ''}" data-font="large">大字护眼</button>
            </div>
          </div>
          <div class="setting-row">
            <div>
              <div class="setting-label">战斗节奏</div>
              <div class="setting-sub">切换动画与战报反馈速度</div>
            </div>
            <div class="seg-ctrl">
              <button class="seg-btn ${!s.fastMode ? 'active' : ''}" data-fast="0">标准</button>
              <button class="seg-btn ${s.fastMode ? 'active' : ''}" data-fast="1">极速</button>
            </div>
          </div>
          <div class="setting-row">
            <div>
              <div class="setting-label">商业化演示模式</div>
              <div class="setting-sub">${mode === MONETIZATION_MODES.HYBRID ? '当前：海外 App Store 混变（含月卡/礼包）' : '当前：TapTap H5 纯广告（零内购）'}</div>
            </div>
            <div class="seg-ctrl">
              <button class="seg-btn ${mode === MONETIZATION_MODES.IAA ? 'active' : ''}" data-mon="iaa">纯广告</button>
              <button class="seg-btn ${mode === MONETIZATION_MODES.HYBRID ? 'active' : ''}" data-mon="hybrid">海外混变</button>
            </div>
          </div>
        </div>

        <div class="setting-group">
          <div class="setting-row stack">
            <div class="setting-row-head">
              <div class="setting-label">${icon('download', 13)} 跨设备存档码</div>
              <span class="pick-tag">自动保存已开启</span>
            </div>
            <textarea id="txtSaveCode" class="save-code-area" placeholder="点「导出并复制」生成备份；或粘贴存档码后点「导入存档码」">${exportedCode}</textarea>
            <div class="setting-row-keys">
              <button id="btnExportSave" class="btn-secondary">${icon('download', 13)} 导出并复制</button>
              <button id="btnImportSave" class="btn-secondary">${icon('upload', 13)} 导入存档码</button>
            </div>
          </div>
          <div class="setting-row">
            <div>
              <div class="setting-label" style="color:var(--red-hi)">清除全部本地存档</div>
              <div class="setting-sub">清空开局资金、蓝图、成就与所有战绩记录</div>
            </div>
            <button id="btnClearAll" class="small-action-btn danger ${confirmClear ? 'armed' : ''}">${confirmClear ? '再点一次确认清空' : '重置存档'}</button>
          </div>
        </div>

        <button id="btnCloseSet" class="btn-ignite" style="width:100%">完成</button>
      </div>
    `;

    const close = () => elModal.classList.add('hidden');
    document.getElementById('btnCloseSetX').onclick = close;
    const bHome = document.getElementById('btnSetHome');
    if (bHome) bHome.onclick = () => { elModal.classList.add('hidden'); btnHome.click(); };
    const bGuide = document.getElementById('btnSetGuide');
    if (bGuide) bGuide.onclick = () => { openGuideModal(); };
    document.getElementById('btnCloseSet').onclick = close;

    document.getElementById('swSound').onclick = () => {
      updateSettings({ muted: !getSettings().muted });
      applySettings();
      if (!isMuted()) SFX.click();
      draw();
    };
    document.getElementById('rngVol').oninput = (e) => {
      const v = Number(e.target.value) / 100;
      updateSettings({ volume: v, muted: v === 0 });
      applySettings();
      const lbl = document.getElementById('volPctLabel');
      if (lbl) lbl.textContent = `${Math.round(v * 100)}%`;
      const sw = document.getElementById('swSound');
      if (sw) sw.classList.toggle('on', v > 0);
    };
    document.getElementById('swHaptic').onclick = () => {
      updateSettings({ haptics: !getSettings().haptics });
      applySettings();
      SFX.click();
      haptic('light');
      draw();
    };
    elModal.querySelectorAll('[data-font]').forEach((b) => {
      b.onclick = () => {
        SFX.click();
        updateSettings({ fontScale: b.dataset.font });
        applySettings();
        draw();
      };
    });
    elModal.querySelectorAll('[data-fast]').forEach((b) => {
      b.onclick = () => {
        SFX.click();
        updateSettings({ fastMode: b.dataset.fast === '1' });
        applySettings();
        draw();
      };
    });
    elModal.querySelectorAll('[data-mon]').forEach((b) => {
      b.onclick = () => {
        SFX.click();
        setMonetizationMode(b.dataset.mon === 'hybrid' ? MONETIZATION_MODES.HYBRID : MONETIZATION_MODES.IAA);
        showToast(b.dataset.mon === 'hybrid' ? '已切换为海外混变模式' : '已切换为纯广告模式');
        draw();
        render();
      };
    });
    document.getElementById('btnExportSave').onclick = () => {
      SFX.click();
      exportedCode = encodeSaveBundle();
      draw();
      const ta = document.getElementById('txtSaveCode');
      if (ta) { ta.select(); }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(exportedCode).then(() => showToast('存档码已复制到剪贴板！')).catch(() => showToast('已生成存档码，长按文本框可全选复制'));
      } else {
        showToast('已生成存档码，长按文本框可全选复制');
      }
    };
    document.getElementById('btnImportSave').onclick = () => {
      const val = document.getElementById('txtSaveCode')?.value || '';
      const res = importSaveBundle(val);
      if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
      SFX.crateOpen('gold');
      showToast(res.msg);
      elModal.classList.add('hidden');
      render();
    };
    document.getElementById('btnClearAll').onclick = () => {
      if (!confirmClear) {
        SFX.warn();
        confirmClear = true;
        draw();
        return;
      }
      clearAllSaves();
      cancelDrivingJourney();
      meta = normalizeMeta(null);
      savedActiveRun = null;
      run = null;
      startScreenMode = 'cover';
      applySettings();
      elModal.classList.add('hidden');
      showToast('本地存档已清空，从第 1 世重新开始');
      render();
    };
  };
  draw();
}

// ==========================================
// v10.0 全球短波聊天频道（全阶段动态适配 + 发言广播 + 可互动求救/交易帖！）
// ==========================================
function renderGlobalChatTickerHtml() {
  if (!run) return '';
  startLobbyClock();
  lobbyTick(run, meta, computeVehicleStats(run, meta));
  const top = lobbyLatest(run);
  const unread = run.lobby?.unread || 0;
  const open = (run.lobby?.posts || []).filter((p) => p.state === 'open' && ['help', 'team', 'trade', 'ask'].includes(p.kind)).length;
  return `
    <button class="chat-ticker-bar" id="btnOpenGlobalChat">
      <span class="chat-live-dot"></span>
      <span class="chat-ticker-text" id="lobbyTickerText">
        <strong>大厅</strong> · ${top ? `${escapeHtml(top.who)}：${escapeHtml(top.text)}` : '短波信号搜索中'}
      </span>
      <span class="chat-ticker-badge ${unread > 0 || dmUnreadTotal(run) ? 'hot' : ''}" id="lobbyTickerBadge">${dmUnreadTotal(run) ? `私信 ${dmUnreadTotal(run)}` : unread > 0 ? `${Math.min(99, unread)} 条新消息` : open ? `${open} 件待回应` : '打开'}</span>
    </button>
  `;
}
function escapeHtml(t) { return String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

// 大厅频道：真实时间里一直有人说话；关掉面板也在跑（顶上一行滚动）
let lobbyTimer = 0;
let lobbyRedraw = null;
let lobbySaveAt = 0;
function startLobbyClock() {
  if (lobbyTimer) return;
  lobbyTimer = setInterval(() => {
    if (!run || run.phase === 'ended' || document.hidden) return;
    const dm0 = dmUnreadTotal(run);
    const n = lobbyTick(run, meta, computeVehicleStats(run, meta));
    if (!n) return;
    // 有人私信你：面板没开着就弹一句提示
    const dm1 = dmUnreadTotal(run);
    if (dm1 > dm0 && !lobbyRedraw) {
      const th = dmThreads(run).find((x) => x.unread);
      if (th) showToast(th.last.ghost ? `${th.who}（已失联）给你发了一条私信` : `${th.who} 私信了你`);
    }
    if (lobbyRedraw) lobbyRedraw();
    const top = lobbyLatest(run);
    const tt = document.getElementById('lobbyTickerText');
    if (tt && top) tt.innerHTML = `<strong>大厅</strong> · ${escapeHtml(top.who)}：${escapeHtml(top.text)}`;
    const tb = document.getElementById('lobbyTickerBadge');
    if (tb) { const u = run.lobby?.unread || 0, d = dmUnreadTotal(run); tb.textContent = d > 0 ? `私信 ${d}` : u > 0 ? `${Math.min(99, u)} 条新消息` : '打开'; tb.classList.toggle('hot', u > 0 || d > 0); }
    const now = Date.now();
    if (now - lobbySaveAt > 20000) { lobbySaveAt = now; persistState(); }
  }, 3000);
}

const LOBBY_KIND = {
  help: ['求助', 'k-help'], ask: ['问询', 'k-ask'], team: ['组队', 'k-team'], trade: ['交易', 'k-trade'],
  sight: ['目击', 'k-sight'], chat: ['', ''], reply: ['', ''], convoy: ['车队', 'k-team'], me: ['', ''], sys: ['', ''],
};
let lobbyFilter = 'all';
function lobbyPostHtml(p, now) {
  if (p.kind === 'sys') return `<div class="lb-sys">${escapeHtml(p.text)}</div>`;
  const me = !!p.me;
  const [kname, kcls] = p.kind === 'quest' ? ['委托', 'k-quest'] : (LOBBY_KIND[p.kind] || ['', '']);
  const myName = run.lobby?.me || '';
  const toMe = !me && (p.toMe || (myName && p.text.includes('@' + myName)));
  const done = (run.lobby?.done || []).includes(p.id);
  let act = '';
  if (!me && p.state === 'open' && !done) {
    if (p.kind === 'help') act = `<button class="lb-act" data-lb="${p.id}" data-lb-act="help">援助 ${p.need.qty}${p.need.unit}${p.need.label}</button>`;
    else if (p.kind === 'ask') act = `<button class="lb-act" data-lb="${p.id}" data-lb-act="answer">回答</button>`;
    else if (p.kind === 'team') act = `<button class="lb-act" data-lb="${p.id}" data-lb-act="join">申请入队</button>`;
    else if (p.kind === 'trade') act = `<button class="lb-act" data-lb="${p.id}" data-lb-act="trade">成交</button>`;
    else if (p.kind === 'quest') act = `<button class="lb-act" data-lbquest="${p.id}" data-qid="${p.questId}">${escapeHtml(p.btnLabel || '接下')}</button>`;
  }
  const status = p.state === 'lost' ? '<span class="lb-st lost">已失联</span>' : (p.state === 'closed' && ['help', 'team', 'trade', 'ask', 'quest'].includes(p.kind)) ? '<span class="lb-st">已结束</span>' : '';
  const lost = !me && (run.lobby?.lost || []).includes(p.who);
  const who = me ? '我' : escapeHtml(p.who);
  return `
    <div class="lb-msg ${me ? 'me' : ''} ${toMe ? 'tome' : ''} ${p.kind === 'sight' ? 'eerie' : ''}">
      <div class="lb-av ${lost ? 'gone' : ''}" ${me ? '' : `data-lbwho="${escapeHtml(p.who)}"`}>${me ? '我' : escapeHtml(p.who.slice(0, 1))}</div>
      <div class="lb-body">
        <div class="lb-head">
          <span class="lb-who" ${me ? '' : `data-lbwho="${escapeHtml(p.who)}"`}>${who}</span>
          ${me ? '' : `<span class="lb-car">${escapeHtml(lobbyCarTag(p.who))}</span>`}
          <span class="lb-km">${p.km}km</span>
          ${kname ? `<span class="lb-kind ${kcls}">${kname}</span>` : ''}
          ${status}
          <span class="lb-ago">${lobbyAgo(p.at, now)}</span>
        </div>
        ${p.replyTo && !p.text.startsWith('@') ? (() => { const root = (run.lobby?.posts || []).find((x) => x.id === p.replyTo); return root ? `<div class="lb-quote">回复 ${root.me ? '我' : escapeHtml(root.who)}：${escapeHtml(root.text.slice(0, 22))}${root.text.length > 22 ? '…' : ''}</div>` : ''; })() : ''}
        <div class="lb-text">${escapeHtml(p.text)}</div>
        ${p.gain ? `<div class="lb-gain">收到：${escapeHtml(p.gain)}</div>` : ''}
        ${act ? `<div class="lb-acts">${act}</div>` : ''}
      </div>
    </div>`;
}

// 大厅面板：大厅（公共频道）/ 私信列表 / 某个人（资料 + 私信）
let lobbyView = { mode: 'feed', who: '' };
function openGlobalChatModal(view) {
  if (!run) return;
  startLobbyClock();
  if (view) lobbyView = view;
  const stats0 = computeVehicleStats(run, meta);
  lobbySyncQuests(run, GLOBAL_CHAT_INTERACTIVE);
  lobbyTick(run, meta, stats0);
  const tier = run.t3Unlocked ? 3 : run.evolved ? 2 : 1;
  const quick = run.phase === 'prep'
    ? ['有人吗', '第 8 天真的会断电吗', '哪里还能买到柴油', '出口粮，换柴油']
    : ['有人吗', `求组队，T${tier}，现在 ${Math.round(run.km)}km`, `${Math.round(run.km)}km 外面 ${stats0.outsideTemp}℃`, '红灯的规矩到底是什么', '车里太冷了怎么办'];
  const dmQuick = ['你在哪', '路上小心', '谢谢你', '一起走吗', '你见过那些东西吗'];
  elModal.classList.remove('hidden');
  elModal.innerHTML = `
    <div class="modal-box lobby-box">
      <div class="sheet-handle"></div>
      <div class="lb-top">
        <div>
          <div class="lb-title"><span class="chat-live-dot"></span> 短波公共频道</div>
          <div class="lb-sub" id="lbSub"></div>
        </div>
        <button id="btnCloseChatX" class="ios-icon-btn" aria-label="关闭">${icon('close', 16)}</button>
      </div>
      <div class="lb-tabs">
        <button class="lb-tab" data-lbtab="feed">大厅</button>
        <button class="lb-tab" data-lbtab="dms">私信 <span class="lb-badge" id="lbDmBadge"></span></button>
        <button class="lb-tab" data-lbtab="rules">规则 <span class="lb-cnt" id="lbRuleCnt"></span></button>
      </div>
      <div id="lbMain" class="lb-main"></div>
      <div class="lb-quick" id="lbQuick"></div>
      <div class="chat-input-row">
        <input id="inputGlobalChat" class="chat-input" type="text" maxlength="120" />
        <button id="btnSendGlobalChat" class="chat-send-btn">发送</button>
      </div>
    </div>
  `;
  const main = document.getElementById('lbMain');
  const inp = document.getElementById('inputGlobalChat');
  const now = () => Date.now();
  const wire = () => {
    main.querySelectorAll('[data-lbwho]').forEach((el) => { el.onclick = () => { SFX.click(); lobbyView = { mode: 'dm', who: el.dataset.lbwho }; draw(true); }; });
    main.querySelectorAll('[data-lb]').forEach((b) => {
      b.onclick = () => {
        const res = lobbyAct(run, meta, computeVehicleStats(run, meta), b.dataset.lb, b.dataset.lbAct);
        if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
        SFX.crateOpen('blue'); haptic('light'); showToast(res.msg); renderHud(); persistState(); draw(true);
      };
    });
    main.querySelectorAll('[data-lbquest]').forEach((b) => {
      b.onclick = () => {
        const res = interactGlobalChatPost(run, meta, b.dataset.qid);
        if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
        lobbyQuestDone(run, b.dataset.lbquest, res.msg);
        SFX.crateOpen('gold'); haptic('medium'); showToast(res.msg); renderHud(); persistState(); draw(true);
      };
    });
    main.querySelectorAll('[data-lbdm]').forEach((b) => {
      b.onclick = () => {
        const res = lobbyDmAct(run, meta, computeVehicleStats(run, meta), lobbyView.who, Number(b.dataset.lbdm), Date.now(), Math.random, Number(b.dataset.opt || 0));
        if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
        SFX.crateOpen('blue'); haptic('light'); showToast(res.msg); renderHud(); persistState(); draw(true);
      };
    });
    const back = document.getElementById('lbBack');
    if (back) back.onclick = () => { SFX.click(); lobbyView = { mode: dmThreads(run).some((x) => x.who === lobbyView.who) ? 'dms' : 'feed', who: '' }; draw(true); };
    main.querySelectorAll('[data-lbf]').forEach((b) => { b.onclick = () => { lobbyFilter = b.dataset.lbf; draw(true); }; });
  };
  const draw = (forceBottom) => {
    if (!run) return;
    const t = now();
    const feed = main.querySelector('.lb-feed');
    const atBottom = forceBottom || !feed || feed.scrollHeight - feed.scrollTop - feed.clientHeight < 60;
    const st = computeVehicleStats(run, meta);
    const online = run.phase === 'prep' ? 84210 - run.day * 1300 : Math.max(380, 18900 - run.day * 260 - Math.round(run.km * 3));
    document.getElementById('lbSub').textContent = `${run.phase === 'prep' ? `灾变前第 ${run.day} 天` : `第 ${run.day} 天 · ${Math.round(run.km)}km`} · 在线 ${online.toLocaleString()} · 我是 ${run.lobby?.me || ''}`;
    elModal.querySelectorAll('[data-lbtab]').forEach((b) => b.classList.toggle('on', b.dataset.lbtab === (lobbyView.mode === 'dm' ? 'dms' : lobbyView.mode)));
    if (lobbyView.mode === 'dm') dmRead(run, lobbyView.who);
    const rc = document.getElementById('lbRuleCnt'); if (rc) rc.textContent = String(lobbyRules(run).length || '');
    const dmN = dmUnreadTotal(run);
    const badge = document.getElementById('lbDmBadge'); badge.textContent = dmN ? String(dmN) : ''; badge.style.display = dmN ? '' : 'none';
    let html = '';
    if (lobbyView.mode === 'feed') {
      const all = (run.lobby?.posts || []).slice().reverse();
      const list = lobbyFilter === 'all' ? all : all.filter((p) => {
        if (p.kind === lobbyFilter || (lobbyFilter === 'trade' && p.kind === 'quest')) return true;
        if (p.replyTo) { const root = all.find((x) => x.id === p.replyTo); return root?.kind === lobbyFilter; }
        return false;
      });
      const cv = run.lobby?.convoy;
      html = `
        <div class="lb-filter">${[['all', '全部'], ['help', '求助'], ['ask', '问询'], ['team', '组队'], ['trade', '交易'], ['sight', '目击']].map(([k, n]) => `<button class="lb-f ${lobbyFilter === k ? 'on' : ''}" data-lbf="${k}">${n}</button>`).join('')}</div>
        ${cv ? `<div class="lb-convoy">${icon('route', 13)} 车队 · 跟着 <b data-lbwho="${escapeHtml(cv.leader)}">${escapeHtml(cv.leader)}</b> 开到 ${cv.untilKm}km · 同行 ${cv.mates.map(escapeHtml).join('、')}${cv.lost ? `（${escapeHtml(cv.lost)} 已掉队）` : ''}</div>` : ''}
        <div class="lb-feed">${list.length ? list.map((p) => lobbyPostHtml(p, t)).join('') : '<div class="lb-sys">这一类暂时没人说话</div>'}</div>`;
      run.lobby.unread = 0;
      inp.placeholder = '在大厅里说点什么';
      document.getElementById('lbQuick').innerHTML = quick.map((q) => `<button class="mention-chip" data-lbq="${escapeHtml(q)}">${escapeHtml(q)}</button>`).join('');
    } else if (lobbyView.mode === 'rules') {
      const rs = lobbyRules(run);
      const nT = rs.filter((r) => r.status === 'true' || r.status === 'half').length, nF = rs.filter((r) => r.status === 'false').length;
      html = `<div class="lb-feed">
        <div class="lb-rule-intro">频道里流传的规矩有真有假。照着做之前，想想是谁告诉你的。<br>已记下 ${rs.length} 条 · 证实 ${nT} 条 · 推翻 ${nF} 条</div>
        ${rs.length ? rs.map((r) => `
          <div class="lb-rule st-${r.status}">
            <div class="lb-rule-text">${escapeHtml(r.text)}</div>
            <div class="lb-rule-meta"><span class="lb-rule-st">${RULE_STATUS[r.status]}</span>${r.note ? escapeHtml(r.note) : r.from === '亲身经历' ? '亲身经历' : `听 ${escapeHtml(r.from)} 说的${(run.lobby?.lost || []).includes(r.from) ? '（此人已失联）' : ''}`}</div>
          </div>`).join('') : '<div class="lb-sys">还没记下任何规矩。多看看大厅里的目击帖。</div>'}
      </div>`;
      inp.placeholder = '在大厅里说点什么';
      document.getElementById('lbQuick').innerHTML = '';
    } else if (lobbyView.mode === 'dms') {
      const th = dmThreads(run);
      html = `<div class="lb-feed">${th.length ? th.map((x) => `
        <div class="lb-thread" data-lbwho="${escapeHtml(x.who)}">
          <div class="lb-av ${x.lost ? 'gone' : ''}">${escapeHtml(x.who.slice(0, 1))}</div>
          <div class="lb-body">
            <div class="lb-head"><span class="lb-who">${escapeHtml(x.who)}</span><span class="lb-rel">${x.rel.scammed ? '骗子' : relLabel(x.rel.s)}</span>${x.lost ? '<span class="lb-st lost">已失联</span>' : ''}<span class="lb-ago">${lobbyAgo(x.last.at, t)}</span></div>
            <div class="lb-text one">${x.last.me ? '我：' : ''}${escapeHtml(x.last.text)}</div>
          </div>
          ${x.unread ? `<span class="lb-badge">${x.unread}</span>` : ''}
        </div>`).join('') : '<div class="lb-sys">还没有人私信你。在大厅里帮过、回答过、同过车队的人，会记得你。</div>'}</div>`;
      inp.placeholder = '先选一个人';
      document.getElementById('lbQuick').innerHTML = '';
    } else {
      const who = lobbyView.who;
      const pf = lobbyProfile(run, st, who);
      dmRead(run, who);
      const msgs = run.lobby?.dms?.[who] || [];
      html = `
        <div class="lb-profile">
          <button class="lb-back" id="lbBack">‹ 返回</button>
          <div class="lb-pf-row">
            <div class="lb-av big ${pf.lost ? 'gone' : ''}">${escapeHtml(who.slice(0, 1))}</div>
            <div>
              <div class="lb-pf-name">${escapeHtml(who)} <span class="lb-rel">${pf.relName}</span>${pf.lost ? ' <span class="lb-st lost">已失联</span>' : ''}</div>
              <div class="lb-pf-sub">${pf.car ? `${escapeHtml(pf.car)} · T${pf.tier}` : '身份不明'}${pf.km != null ? ` · ${pf.lost ? '最后位置' : '现在'} ${pf.km}km（${pf.gap > 0 ? `在你前面 ${pf.gap}km` : pf.gap < 0 ? `在你后面 ${-pf.gap}km` : '和你同一段'}）` : ''}</div>
              ${pf.notes.length ? `<div class="lb-pf-notes">${pf.notes.map(escapeHtml).join(' · ')}</div>` : ''}
            </div>
          </div>
        </div>
        <div class="lb-feed dm">${msgs.length ? msgs.map((m, i) => `
          <div class="lb-dm ${m.me ? 'me' : ''} ${m.ghost ? 'ghost' : ''}">
            <div class="lb-dm-text">${escapeHtml(m.text)}</div>
            ${m.gain ? `<div class="lb-gain">收到：${escapeHtml(m.gain)}</div>` : ''}
            ${m.act === 'arc' && m.state === 'open' ? `<div class="lb-opts">${(m.opts || []).map((o, k) => `<button class="lb-act" data-lbdm="${i}" data-opt="${k}">${escapeHtml(o)}</button>`).join('')}</div>`
              : m.act && m.state === 'open' ? `<button class="lb-act" data-lbdm="${i}">${m.act === 'help' ? `给 ${m.need.qty}${m.need.unit}${m.need.label}` : '跟车队走'}</button>` : ''}
            <div class="lb-dm-time">${lobbyAgo(m.at, t)}</div>
          </div>`).join('') : `<div class="lb-sys">${pf.lost ? '对方已经很久没有信号了。' : '还没说过话。'}</div>`}</div>`;
      inp.placeholder = pf.lost ? '对方不在线' : `私信 ${who}`;
      document.getElementById('lbQuick').innerHTML = dmQuick.map((q) => `<button class="mention-chip" data-lbq="${escapeHtml(q)}">${escapeHtml(q)}</button>`).join('');
    }
    main.innerHTML = html;
    const f2 = main.querySelector('.lb-feed');
    if (f2 && atBottom) f2.scrollTop = f2.scrollHeight;
    wire();
    elModal.querySelectorAll('[data-lbq]').forEach((b) => { b.onclick = () => send(b.dataset.lbq); });
  };
  const send = (txt) => {
    if (lobbyView.mode === 'dms') { showToast('先在列表里选一个人'); return; }
    if (lobbyView.mode === 'rules') { lobbyView = { mode: 'feed', who: '' }; }
    const res = lobbyView.mode === 'dm'
      ? lobbyDm(run, meta, computeVehicleStats(run, meta), lobbyView.who, txt)
      : lobbySay(run, meta, computeVehicleStats(run, meta), txt);
    if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
    SFX.click(); haptic('light'); if (!/^(发出去了|已发送)$/.test(res.msg)) showToast(res.msg);
    inp.value = '';
    persistState(); draw(true);
  };
  lobbyRedraw = () => draw(false);
  const close = () => { lobbyRedraw = null; elModal.classList.add('hidden'); persistState(); render(); };
  document.getElementById('btnCloseChatX').onclick = close;
  document.getElementById('btnSendGlobalChat').onclick = () => send(inp.value);
  inp.onkeydown = (e) => { if (e.key === 'Enter') send(inp.value); };
  elModal.querySelectorAll('[data-lbtab]').forEach((b) => { b.onclick = () => { SFX.click(); lobbyView = { mode: b.dataset.lbtab, who: '' }; draw(true); }; });
  draw(true);
}

function openGuideModal() {
  elModal.classList.remove('hidden');
  elModal.innerHTML = `
    <div class="modal-box">
      <div class="sheet-handle"></div>
      <div class="modal-head">
        <div>
          <div class="event-speaker">玩法指南</div>
          <h3 class="modal-title">核心规则与战术要点</h3>
        </div>
        <button id="btnCloseGuideX" class="ios-icon-btn" aria-label="关闭">${icon('close', 16)}</button>
      </div>

      <div class="guide-card">
        <h4><b class="guide-no">01</b>${icon('clock', 14)} 灾变前七天：提车、囤货、改装</h4>
        <p>前 168 小时是和平期，钱还能买到东西，但物价逐天上涨。优先在汽修厂加装驻车柴暖防冻，在超市囤够口粮和柴油；多余现金可存入开局资金，留给下一局提更好的车。</p>
      </div>
      <div class="guide-card">
        <h4><b class="guide-no">02</b>${icon('temp', 14)} 失温与货舱载重</h4>
        <p>第 8 天气温骤降至 -42℃，车厢只有 +18℃ 的基础保暖，不做保暖改装上路会持续失温。货舱有载重上限，超载时油耗 +25%、车速下降；每挂一节拖挂车厢也会增加牵引油耗。</p>
      </div>
      <div class="guide-card">
        <h4><b class="guide-no">03</b>${icon('shield', 14)} 多回合车战：看预告、打断、克制</h4>
        <p>遭遇怪物、猎区精英或守关首领时进入多回合车战。留意红色的蓄力重击预告：破冰冲撞可以打断重击，护盾规避可减伤 65% 并回甲。投掷克制的炸弹（对机甲用电磁弹、对变异兽用燃烧弹）可清除护盾并打出弱点暴击。</p>
      </div>
      <div class="guide-card">
        <h4><b class="guide-no">04</b>${icon('map', 14)} 每天三选一的公路路线</h4>
        <p>高速主干道推进快，并会触发连贯故事链；废弃油库补油、补铁、补粮；高危猎区晶核与芯片掉率 1.5 倍；避风驿站回甲暖车。战区守关首领的封锁线无法绕过。</p>
      </div>
      <div class="guide-card">
        <h4><b class="guide-no">05</b>${icon('branch', 14)} 座驾进化与灾变等级</h4>
        <p>座驾装满两件武装后进化到 2 级，在两条专属路线中选一条；之后每升一级都是二选一，一直到 9 级，一台车共有 256 条不同的路。越往后越要废铁、军工芯片、变异晶核和里程。抵达 1000km 赤道方舟后可开启无尽极夜远征，并逐级解锁灾变 1～10 级与蓝图科技。</p>
      </div>
      <div class="guide-card">
        <h4><b class="guide-no">06</b>${icon('bolt', 14)} 车魂模组、过载绝技与工作台</h4>
        <p>第 8 天起，以及每次击破战区首领后，可从三个传奇车魂模组中选一个，共 12 种流派。战斗中过载充能满 100% 可释放座驾专属大招；工作台随时可以手搓弹药、炼油。</p>
      </div>

      <button id="btnCloseGuide" class="btn-ignite" style="width:100%;margin-top:12px">知道了</button>
    </div>
  `;
  const close = () => elModal.classList.add('hidden');
  document.getElementById('btnCloseGuideX').onclick = close;
  document.getElementById('btnCloseGuide').onclick = close;
}

function openGaragePreviewModal() {
  elModal.classList.remove('hidden');
  let filter = 'all';
  const draw = () => {
    const list = filter === 'all' ? VEHICLE_CATALOG : VEHICLE_CATALOG.filter((c) => c.category === filter);
    elModal.innerHTML = `
      <div class="modal-box">
        <div class="sheet-handle"></div>
        <div class="modal-head">
          <div>
            <div class="event-speaker">${VEHICLE_CATALOG.length} 款座驾 · 每款两条进化分支 · 一项终极核心</div>
            <h3 class="modal-title">车库展厅 <span class="modal-num">${meta.unlockedCars?.length || 4}/${VEHICLE_CATALOG.length}</span></h3>
          </div>
          <button id="btnCloseGarX" class="ios-icon-btn" aria-label="关闭">${icon('close', 16)}</button>
        </div>
        <div class="cat-filter-bar" style="margin-bottom:6px">
          ${VEHICLE_CATEGORIES.map((cat) => `
            <button class="cat-pill ${filter === cat.id ? 'active' : ''}" data-gar-cat="${cat.id}">${cat.label}</button>
          `).join('')}
        </div>
        <div class="pick-list" style="margin-bottom:12px">
          ${list.map((c) => {
            const hasEvo = meta.evolvedCars.includes(c.id);
            const hasT3 = meta.t3Cars.includes(c.id);
            const unlocked = isCarUnlocked(meta, c.id);
            return `
              <div class="pick-row car static ${!unlocked ? 'locked' : ''}">
                <div class="pick-thumb"><img src="${hasEvo ? c.evoImageUrl : c.stockImageUrl}" alt="${c.stockName}" loading="lazy" /></div>
                <div class="pick-main">
                  <div class="pick-head">
                    <span class="pick-name">${!unlocked ? icon('lock', 11) + ' ' : ''}${c.shortName}</span>
                    <span class="pick-tag">${meta.evoBest?.[c.id] ? `最高 ${meta.evoBest[c.id]} 级` : hasT3 ? '到过 3 级' : hasEvo ? '到过 2 级' : '原厂'}</span>
                  </div>
                  <div class="pick-desc">${c.stockName}</div>
                  <div class="pick-spec"><span>甲 ${c.maxArmor}</span><span>攻 ${c.baseAttack}</span><span>货舱 ${c.maxCargo}</span><span>挂钩 ${c.maxTrailers}</span></div>
                  <div class="pick-desc branch">进化：${c.branches.map((b) => b.name).join(' / ')}</div>
                </div>
                <div class="pick-side"><span class="pick-price"><b>¥${c.price.toLocaleString()}</b>${unlocked ? '已解锁' : '未解锁'}</span></div>
              </div>
            `;
          }).join('')}
        </div>
        <button id="btnCloseGar" class="btn-secondary modal-close-btn">返回</button>
      </div>
    `;
    elModal.querySelectorAll('[data-gar-cat]').forEach((b) => {
      b.onclick = () => { SFX.click(); filter = b.dataset.garCat; draw(); };
    });
    const close = () => elModal.classList.add('hidden');
    document.getElementById('btnCloseGarX').onclick = close;
    document.getElementById('btnCloseGar').onclick = close;
  };
  draw();
}

// ==========================================
// 主渲染入口
// ==========================================
function render() {
  updateTopBar();
  if (!run) {
    elStart.classList.remove('hidden');
    elCockpit.classList.add('hidden');
    renderStartView();
    return;
  }
  stopHomeFx();
  showCoverCoast(false); document.body.classList.remove('cover-coast-on', 'on-wizard'); wizCarRun = null;
  if (document.body.classList.contains('on-cover')) { document.body.classList.remove('on-cover'); coverRunCache = null; renderer.setDriveState({ rollKmh: 0 }); renderer.setCoverSpot?.(null); }
  elStart.classList.add('hidden');
  elCockpit.classList.remove('hidden');
  // 当前页签写到 body 上：资料类页签把 3D 画面收矮一些，留位置给清单
  document.body.dataset.tab = activeTab;
  // 进化页面的外观预览只在那一屏有效：重画界面就恢复
  if (activeTab !== 'train') evoPreviewIdx = null;
  // 出发前准备：车停在 GPT 世界「空城黎明」那段的路边（城里断电前的样子），场景本身不改
  const prep3d = run.phase === 'prep' && document.body.classList.contains('world-main');
  document.body.classList.toggle('prep-3d', prep3d);
  document.body.classList.toggle('pp-in-shop', prep3d && !!prepLocationId && activeTab === 'terminal');
  renderer.setCoverSpot?.(prep3d ? PREP_SPOT : null);
  if (prep3d) renderer.setDriveState({ driving: false, rollKmh: 0 });
  renderer.setState(run, meta, prep3d ? 'live' : null);
  syncEventStage();
  renderHud();
  renderViewportArt();
  renderTerminalTab();
  renderBottomTabs();
  worldPlay().sync();
  if (run.phase === 'ended') renderEndingModal();
}

// ==========================================
// v8.0 动态极光暴雪实景封面 + 3步逐级解锁/钻石直购开局向导
// ==========================================
// 封面用游戏里那条公路当背景：把 3D 画面（中控台里那一层）留着，只藏掉上面的界面；车慢慢往前开
function coverPreviewRun() {
  const base = savedActiveRun && savedActiveRun.phase !== 'prep'
    ? savedActiveRun
    : createNewRun(structuredClone(meta), { originId: 'worker', fingerId: 'space', carId: savedActiveRun?.carId || 'ebike', ascension: 0 });
  return { ...base, phase: 'highway', km: Math.max(8, base.km || 0), activeCombat: null, pendingEvent: null, roamStop: null };
}
let coverRunCache = null;
// 封面背景：GPT 世界里挑的一处（极光驿站段第 30 公里：雪山、极光、夜路上的车灯），场景本身不改；镜头微微抬起，多看一点天
const COVER_SPOT = { id: new URLSearchParams(location.search).get('coverZone') || 'night', km: Number(new URLSearchParams(location.search).get('coverKm')) || 30, len: 600, pitch: Number(new URLSearchParams(location.search).get('coverPitch') ?? -0.06) };
// 封面背景用 GPT 路线的第一段「悬崖海岸」原样画面（它是一个独立的页面，用内嵌框架放在封面底下）；
// 衔接表 coast-join.json 是按 GPT 世界算出来的，和 GPT 原版嵌入它时传的一样。地址加 ?coverZone=xxx 可退回在公路世界里取景。
const COVER_COAST = !new URLSearchParams(location.search).get('coverZone');
let coverCoastFrame = null;
async function showCoverCoast(on) {
  const host = document.getElementById('appShell');
  if (!on) { if (coverCoastFrame) { coverCoastFrame.remove(); coverCoastFrame = null; } return; }
  if (coverCoastFrame) return;
  const f = document.createElement('iframe');
  coverCoastFrame = f;
  f.className = 'cover-coast'; f.title = '封面背景'; f.tabIndex = -1; f.setAttribute('aria-hidden', 'true');
  host.prepend(f);
  let join = '';
  try { join = JSON.stringify(await fetch('./src/longhaul/coast-join.json').then((r) => r.json())); } catch (e) { /* 没有衔接表也能画，只是段尾不接后面的路 */ }
  if (coverCoastFrame !== f) return;
  const q = new URLSearchParams({ test: '', d: '8000', rate: '1', end: '108000' });
  if (join) q.set('join', join);
  f.src = `./src/longhaul/gpt/末日公路-Astra-远途/coast-atlas/?${q}`;
  // 海岸页面自己左下角有一个车速表，封面上藏掉
  f.addEventListener('load', () => {
    const hide = () => { const o = f.contentDocument?.querySelector('output'); if (o) o.style.visibility = 'hidden'; else setTimeout(hide, 300); };
    hide();
  });
}
const PREP_SPOT = { id: 'city', km: Number(new URLSearchParams(location.search).get('prepKm')) || 3, len: 40, pitch: Number(new URLSearchParams(location.search).get('prepPitch') ?? -0.3) };
// 新的一局选车那一步：车停在 GPT 世界里极光雪山那段路上，换一辆，画面里的车跟着换（场景本身不改）
const WIZ_CAR_SPOT = { id: 'night', km: 30, len: 600, pitch: -0.24 };
let wizCarRun = null;
function syncCoverStage() {
  const on = !run && startScreenMode === 'cover' && document.body.classList.contains('world-main');
  const onWiz = !run && startScreenMode !== 'cover' && document.body.classList.contains('world-main');
  document.body.classList.toggle('on-wizard', onWiz);
  if (onWiz) {
    const car3d = false;   // 三步都照最早版本用实色底和车图，不放海岸、也不跑 3D
    const coast = false;
    document.body.classList.add('on-cover');
    document.body.classList.toggle('cover-coast-on', coast);
    showCoverCoast(coast);
    elCockpit.classList.toggle('hidden', !car3d);
    if (car3d) {
      const carId = wizFocus[3] || selectedCar;
      if (!wizCarRun || wizCarRun.carId !== carId) {
        try { const r = createNewRun(structuredClone(meta), { originId: 'worker', fingerId: 'space', carId, ascension: 0 }); wizCarRun = { ...r, phase: 'highway', km: 8 }; } catch (e) { wizCarRun = null; }
      }
      if (wizCarRun) { renderer.setState(wizCarRun, meta, 'live'); renderer.setDriveState({ driving: false, rollKmh: 12 }); }   // 慢慢开着，车在路中间，不靠边停
      renderer.setCoverSpot?.(WIZ_CAR_SPOT);
    } else renderer.setState(null, meta);
    return;
  }
  if (COVER_COAST) {
    document.body.classList.toggle('on-cover', on);
    document.body.classList.toggle('cover-coast-on', on);
    elCockpit.classList.add('hidden');
    showCoverCoast(on);
    if (on) renderer.setState(null, meta);
    return;
  }
  document.body.classList.toggle('on-cover', on);
  elCockpit.classList.toggle('hidden', !on);
  if (on) {
    if (!coverRunCache || coverRunCache.carId !== (savedActiveRun?.carId || coverRunCache.carId) || (savedActiveRun && coverRunCache.km !== Math.max(8, savedActiveRun.km || 0))) {
      try { coverRunCache = coverPreviewRun(); } catch (e) { coverRunCache = null; }
    }
    if (coverRunCache) { renderer.setState(coverRunCache, meta, 'live'); renderer.setDriveState({ driving: false, rollKmh: 14 }); }
    renderer.setCoverSpot?.(COVER_SPOT);
  } else if (!run) {
    renderer.setDriveState({ rollKmh: 0 });
    renderer.setCoverSpot?.(null);
  }
}

function renderStartView() {
  syncCoverStage();
  if (pendingWeeklySettle) {
    const w = pendingWeeklySettle;
    pendingWeeklySettle = null;
    setTimeout(() => showToast(`上周挑战结算：第 ${w.rank} 名（共 ${w.total} 人），获得称号「${w.title}」${w.keys ? `、空投钥匙 ×${w.keys}` : ''}`), 400);
  }
  if (!isOriginUnlocked(meta, selectedOrigin)) selectedOrigin = 'worker';
  if (!isFingerUnlocked(meta, selectedFinger)) selectedFinger = 'space';
  const cashInfo = getStartingTotalCash(meta, selectedOrigin);
  const availWithVip = cashInfo.total + (selectedFinger === 'vip_blackcard' ? 35000 : 0);
  if (!isCarUnlocked(meta, selectedCar) || availWithVip < getCarPrice(selectedCar, selectedOrigin, meta, 168)) {
    const affordable = VEHICLE_CATALOG.filter((c) => isCarUnlocked(meta, c.id) && availWithVip >= getCarPrice(c.id, selectedOrigin, meta, 168));
    selectedCar = affordable.length > 0 ? affordable[affordable.length - 1].id : 'bicycle';
  }
  if (selectedAscension > (meta.maxAscensionUnlocked || 0)) selectedAscension = meta.maxAscensionUnlocked || 0;

  if (startScreenMode === 'cover') {
    // 封面：背景就是游戏里那条公路，车慢慢开着。上面是标题和一块「距方舟多少公里」的路牌，
    // 下面是这一局的进度（一把一千公里的里程尺，五关各占一段）、两个主操作和四个局外入口
    if (!document.getElementById('cvTitleFont')) {
      // 标题用思源黑体最重一档（浏览器只会下用到的那几片）；取不到就退回系统黑体
      const lk = document.createElement('link');
      lk.id = 'cvTitleFont'; lk.rel = 'stylesheet';
      lk.href = 'https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@900&display=swap';
      document.head.appendChild(lk);
    }
    const sv = savedActiveRun;
    const onRoad = !!sv && sv.phase !== 'prep';
    const svKm = onRoad ? Math.max(0, sv.km || 0) : 0;
    const svZone = HIGHWAY_ZONES.find((zz) => svKm <= zz.bossKm) || HIGHWAY_ZONES[HIGHWAY_ZONES.length - 1];
    let saveHtml = '';
    if (sv) {
      const carName = getVehicleDisplay(sv).shortName;
      const line = sv.phase === 'prep'
        ? `出发整备<i></i>剩余 ${sv.hoursLeft} 小时<i></i>¥${sv.cash.toLocaleString()}`
        : `${svZone.short}<i></i>第 ${sv.day} 天`;
      saveHtml = `
          <div class="cv-save">
            <div class="cv-save-txt"><b>${carName}</b><span>${line}</span></div>
            <button id="btnAbandonSaved" class="cv-abandon">放弃本局</button>
          </div>`;
    }
    const growPts = (meta.reincarnationPts || 0) + (meta.blueprintPts || 0);
    const keys = (meta.supplyKeys || 0) + (meta.blackboxKeys || 0);
    const firstTime = !sv && !((meta.runs || 0) > 0) && !((meta.bestKm || 0) > 0) && !((meta.totalKm || 0) > 0);
    const titleA = GAME_TITLE.slice(0, 2), titleB = GAME_TITLE.slice(2);
    elStart.innerHTML = `
      <div class="cv${sv ? '' : ' cv-fresh'}${firstTime ? ' cv-first' : ''}">
        <header class="cv-head">
          <p class="cv-sub">末日远途<i></i>极寒纪元</p>
          <h1 class="cv-title" aria-label="${GAME_TITLE}" style="--tl:${Math.max(4, titleB.length)}"><span>${titleA}</span><span>${titleB}</span></h1>
        </header>
        <footer class="cv-foot">
          ${firstTime ? `<p class="cv-intro">寒潮提前七天降临，城市正在断电。<br/>选好一辆车，驶向未知的远方。</p>` : ''}
          ${saveHtml}
          <div class="cv-acts">
            ${sv ? `
            <button id="btnResumeRun" class="cv-go"><span>继续旅程</span><svg viewBox="0 0 46 18" aria-hidden="true"><path d="M0 0h6l7 9-7 9H0l7-9z"/><path d="M16 0h6l7 9-7 9h-6l7-9z"/><path d="M32 0h6l7 9-7 9h-6l7-9z"/></svg></button>
            <button id="btnEnterWizard" class="cv-new"><span>新开一局</span></button>
            ` : `<button id="btnEnterWizard" class="cv-go"><span>${firstTime ? '踏上远途' : '新开一局'}</span><svg viewBox="0 0 46 18" aria-hidden="true"><path d="M0 0h6l7 9-7 9H0l7-9z"/><path d="M16 0h6l7 9-7 9h-6l7-9z"/><path d="M32 0h6l7 9-7 9h-6l7-9z"/></svg></button>`}
          </div>
          <a class="cv-roam" href="./src/longhaul/gpt/末日公路-Astra-远途/index.html">${icon('route', 14)} <span>自由漫游 · 15 个 3D 远途场景</span><em>进入 →</em></a>
          <nav class="cv-links"${firstTime ? ' hidden' : ''}>
            <button id="btnDockGarage"><b>${meta.unlockedCars?.length || 4}<small>/${VEHICLE_CATALOG.length}</small></b><span>车库</span></button>
            <button id="btnOpenHeirloom"><b class="${growPts ? 'hot' : ''}">${growPts}<small>点</small></b><span>成长</span></button>
            <button id="btnStartCrate"><b class="${keys ? 'hot' : ''}">${keys}<small>把</small></b><span>补给</span></button>
            <button id="btnOpenRecords"><b>${meta.runs || 0}<small>世</small></b><span>档案</span></button>
          </nav>
        </footer>
      </div>
    `;
    const btnResume = document.getElementById('btnResumeRun');
    if (btnResume && savedActiveRun) {
      btnResume.onclick = () => {
        SFX.engine();
        run = savedActiveRun;
        restorePendingEvent(run, meta);
        activeTab = 'terminal';
        prepLocationId = null;
        hwSubTab = 'hub';
        viewportMode = 'live';
        render();
      };
    }
    const btnAbandon = document.getElementById('btnAbandonSaved');
    if (btnAbandon && savedActiveRun) {
      btnAbandon.onclick = () => {
        SFX.click();
        const refunded = savedActiveRun.phase === 'prep' ? (savedActiveRun.vaultWithdrawn || 0) : 0;
        abandonRunSafely(savedActiveRun, meta);
        removeKey(ACTIVE_RUN_KEY);
        savedActiveRun = null;
        saveJson(META_KEY, meta);
        showToast(refunded > 0
          ? `已放弃这一局，开局资金 ¥${refunded.toLocaleString()} 已退回`
          : '已放弃这一局');
        renderStartView();
      };
    }
    document.getElementById('btnEnterWizard').onclick = () => {
      SFX.click();
      stopHomeFx();
      startScreenMode = 'wizard';
      wizardStep = 1;
      updateTopBar();
      renderStartView();
    };
    document.getElementById('btnDockGarage').onclick = () => { SFX.click(); openGaragePreviewModal(); };
    document.getElementById('btnOpenHeirloom').onclick = () => { SFX.click(); openHeirloomModal(); };
    document.getElementById('btnOpenRecords').onclick = () => { SFX.click(); openRecordsModal(); };
    document.getElementById('btnStartCrate').onclick = () => { SFX.click(); openStartGachaModal(); };
    return;
  }

  stopHomeFx();
  const ascCfg = getAscensionConfig(selectedAscension);
  const filteredCars = carFilterCat === 'all'
    ? VEHICLE_CATALOG
    : VEHICLE_CATALOG.filter((c) => c.category === carFilterCat);
  const curOriginName = ORIGINS.find((o) => o.id === selectedOrigin)?.name || '';
  const curFingerName = GOLDEN_FINGERS.find((f) => f.id === selectedFinger)?.name || '';
  const curCarObj = getStarterCar(selectedCar);
  const curCarCost = getCarPrice(selectedCar, selectedOrigin, meta, 168);
  const vipBonus = selectedFinger === 'vip_blackcard' ? 35000 : 0;
  const estRemain = Math.max(0, cashInfo.total + vipBonus - curCarCost);

  // ---------- 新的一局：出身 → 金手指 → 选车，一次只看一个，左右滑或点名单换 ----------
  const walletNow = cashInfo.total + vipBonus;
  const firstTimeWiz = !((meta.runs || 0) > 0) && !((meta.bestKm || 0) > 0) && !((meta.totalKm || 0) > 0);
  const arrow = '<svg viewBox="0 0 46 18" aria-hidden="true"><path d="M0 0h6l7 9-7 9H0l7-9z"/><path d="M16 0h6l7 9-7 9h-6l7-9z"/><path d="M32 0h6l7 9-7 9h-6l7-9z"/></svg>';
  const STEP_Q = { 1: '你原来是做什么的', 2: '你身上带着什么', 3: '挑一辆车上路' };
  const STEP_TIP = { 1: '出身决定你开局手里有多少钱，先选默认的也可以。', 2: '金手指是这一局的随身能力，先用已有的就行。', 3: '挑一辆买得起的车，剩下的钱留着出发前采购物资。' };
  // 这一步的名单、当前看的是哪个
  let list, focusId;
  if (wizardStep === 1) { list = ORIGINS; focusId = wizFocus[1] || selectedOrigin; }
  else if (wizardStep === 2) { list = GOLDEN_FINGERS; focusId = wizFocus[2] || selectedFinger; }
  else { list = VEHICLE_CATALOG; focusId = wizFocus[3] || selectedCar; }
  if (!list.some((x) => x.id === focusId)) focusId = list[0].id;
  const fx = list.find((x) => x.id === focusId);
  let name = '', note = '', price = '', trio = [], usable = true, lockHtml = '', railCls = () => '', goLabel = '下一步', goSmall = '';
  if (wizardStep === 1) {
    const unlocked = isOriginUnlocked(meta, fx.id);
    usable = unlocked;
    const cash = getStartingTotalCash(meta, fx.id).total;
    name = fx.name; note = unlocked ? fx.desc : fx.unlockText;
    trio = [[`¥${cash.toLocaleString()}`, '开局现金'], [`${fx.initFood ?? 0}<small> 天</small>`, '口粮'], [`${fx.initFuel ?? 0}<small> 升</small>`, '柴油']];
    if (unlocked) note = `${fx.desc}`;
    if (!unlocked) lockHtml = `<button class="wz-alt" data-buy-origin="${fx.id}"><span>用 ${fx.diamondCost} 钻石解锁<small>你有 ${meta.diamonds || 0} 钻石</small></span></button>`;
    railCls = (o) => (isOriginUnlocked(meta, o.id) ? '' : 'lock');
  } else if (wizardStep === 2) {
    const lv = meta.fingerLevels[fx.id] || 0;
    const rm = RARITY_META[fx.rarity] || RARITY_META.blue;
    usable = lv > 0;
    name = fx.name; note = lv > 0 ? (fx.desc || fx.tagline) : `${fx.tagline}。解锁条件：${fx.milestoneText || '开绝密黑盒或用钻石解锁'}`;
    trio = [[rm.label, '稀有度'], [lv > 0 ? `${lv}<small> / 5 级</small>` : '未解锁', '等级'], [`${GOLDEN_FINGERS.filter((f) => isFingerUnlocked(meta, f.id)).length}<small> / ${GOLDEN_FINGERS.length}</small>`, '已解锁']];
    const upCost = lv <= 0 ? (fx.diamondCost || 240) : Math.round((fx.diamondCost || 240) * (0.65 + lv * 0.45));
    if (lv <= 0) lockHtml = `<button class="wz-alt" data-buy-finger="${fx.id}"><span>用 ${upCost} 钻石解锁<small>你有 ${meta.diamonds || 0} 钻石</small></span></button>`;
    else if (lv < 5) lockHtml = `<button class="wz-txt" data-buy-finger="${fx.id}">用 ${upCost} 钻石升到 ${lv + 1} 级</button>`;
    railCls = (f) => (isFingerUnlocked(meta, f.id) ? '' : 'lock');
  } else {
    const unlocked = isCarUnlocked(meta, fx.id);
    const pr = getCarPrice(fx.id, selectedOrigin, meta, 168);
    const afford = walletNow >= pr;
    usable = unlocked && afford;
    name = fx.shortName;
    const evoTo = fx.branches?.map((br) => br.name).filter(Boolean)[0];
    note = !unlocked ? (fx.unlockType === 'shard' ? `抽卡集齐 30 片载具碎片解锁（现有 ${meta.carShards?.[fx.id] || 0} 片）` : fx.unlockText) : (evoTo ? `后期可以改成${evoTo}` : fx.stockName);
    price = `¥${pr.toLocaleString()}`;
    trio = [[fx.maxArmor, '车甲上限'], [fx.maxCargo, '货舱'], [afford ? `¥${(walletNow - pr).toLocaleString()}` : `差 ¥${(pr - walletNow).toLocaleString()}`, afford ? '买完还剩' : '钱不够']];
    if (!unlocked && fx.unlockType !== 'shard') lockHtml = `<button class="wz-alt" data-buy-car-unlock="${fx.id}"><span>用 ${fx.diamondCost} 钻石解锁<small>你有 ${meta.diamonds || 0} 钻石</small></span></button>`;
    else if (!unlocked) lockHtml = `<button class="wz-alt" disabled><span>还没解锁<small>碎片 ${meta.carShards?.[fx.id] || 0} / 30</small></span></button>`;
    else if (!afford) lockHtml = `<button class="wz-alt" disabled><span>买不起<small>还差 ¥${(pr - walletNow).toLocaleString()}</small></span></button>`;
    railCls = (c) => (isCarUnlocked(meta, c.id) && walletNow >= getCarPrice(c.id, selectedOrigin, meta, 168) ? '' : 'lock');
    goLabel = '提车'; goSmall = `付 ${price}，剩下的钱出发前采购`;
  }
  // 看中的这个能用，就直接算选上
  if (usable) { if (wizardStep === 1) selectedOrigin = fx.id; else if (wizardStep === 2) selectedFinger = fx.id; else selectedCar = fx.id; }
  const wm = weeklyMutator(weekIndex(Date.now()));
  const extraLine = wizardStep === 1 ? `
          <div class="wz-extra">
            ${(meta.maxAscensionUnlocked || 0) > 0 ? `<span>灾变难度</span>
            <button id="btnAscMinus" aria-label="降低灾变难度" ${selectedAscension <= 0 ? 'disabled' : ''}>−</button>
            <b>${selectedAscension}<small> / ${meta.maxAscensionUnlocked || 0} 级</small></b>
            <button id="btnAscPlus" aria-label="提高灾变难度" ${selectedAscension >= (meta.maxAscensionUnlocked || 0) ? 'disabled' : ''}>+</button>
            <i></i>` : ''}
            <button id="btnWeeklyToggle" class="wz-weekly ${selectedWeekly ? 'on' : ''}" aria-pressed="${selectedWeekly ? 'true' : 'false'}" title="${wm.desc}">本周挑战「${wm.name}」${selectedWeekly ? '已参加' : '不参加'}</button>
          </div>` : '';
  const stepCls = (n) => (n === wizardStep ? 'on' : n < wizardStep ? 'done' : '');
  // 新的一局三步：照最早版本（v7.0）的版式——顶上三步、已选组合条，正中是当前看中那一项的详情，下面所有选项一屏摆开直接比较
  const zh = (t) => String(t || '').replace(/4S店?/g, '车行').replace(/(\d)\s*km/g, '$1 公里').replace(/Lv\.?\s*/g, '');
  const num = (v) => `¥${Number(v || 0).toLocaleString()}`;
  const pips = (lv, color) => `<span class="o7-pips" style="--rc:${color}">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= lv ? 'on' : ''}"></i>`).join('')}</span>`;
  const okMark = `<span class="o7-ok">${icon('check', 11)}</span>`;
  let heroHtml = '', gridHtml = '', labelL = '', labelR = '', filterHtml = '', primary = '';
  if (wizardStep === 1) {
    const un = isOriginUnlocked(meta, fx.id);
    const c0 = getStartingTotalCash(meta, fx.id).total;
    heroHtml = `
      <div class="o7-hero">
        <div class="o7-hero-top"><b class="o7-hero-name">${fx.name}</b><span class="o7-chip">${un ? zh(fx.tag) : `${icon('lock', 10)} 未解锁`}</span></div>
        <p class="o7-hero-desc">${un ? fx.desc : zh(fx.unlockText)}</p>
        <div class="o7-stats"><div><b class="o7-amber">${num(c0)}</b>开局现金</div><div><b>${fx.initFood ?? 0}<small>天</small></b>口粮</div><div><b>${fx.initFuel ?? 0}<small>升</small></b>柴油</div><div><b>${fx.initMed ?? 0}<small>份</small></b>药品</div></div>
      </div>`;
    labelL = `选择出身　<em>${ORIGINS.filter((o) => isOriginUnlocked(meta, o.id)).length} / ${ORIGINS.length} 已解锁</em>`;
    labelR = '';
    gridHtml = `<div class="o7-grid">${ORIGINS.map((o) => {
      const u = isOriginUnlocked(meta, o.id);
      const perk = zh(String(o.bonusText || '').split('｜').slice(1).join('｜').trim() || o.tag);
      return `<button class="o7-card ${o.id === focusId ? 'sel' : ''} ${u ? '' : 'lock'}" data-focus="${o.id}">
        ${o.id === selectedOrigin ? okMark : ''}
        <span class="o7-card-name">${o.name}</span>
        ${u ? `<span class="o7-card-num">${num(getStartingTotalCash(meta, o.id).total)}</span><span class="o7-card-sub">${perk}</span>`
            : `<span class="o7-card-lock">${icon('lock', 11)} ${o.diamondCost} 钻石</span><span class="o7-card-sub">${zh(o.unlockText).replace(/或\s*\d+\s*钻石解锁/, '').replace(/解锁$/, '')}</span>`}
      </button>`;
    }).join('')}</div>
      <button id="btnWeeklyToggle" class="o7-weekly ${selectedWeekly ? 'on' : ''}" aria-pressed="${selectedWeekly ? 'true' : 'false'}">
        <span><b>本周挑战「${wm.name}」</b><small>${wm.desc}</small></span><em>${selectedWeekly ? '已参加' : '不参加'}</em>
      </button>`;
    primary = usable ? `<button id="btnWizNext" class="o7-go"><b>下一步：选金手指</b></button>`
      : `<button class="o7-go" data-buy-origin="${fx.id}"><b>${icon('diamond', 15)} 用 ${fx.diamondCost} 钻石解锁</b><small>你有 ${meta.diamonds || 0} 钻石</small></button>`;
  } else if (wizardStep === 2) {
    const lv = meta.fingerLevels[fx.id] || 0;
    const rm = RARITY_META[fx.rarity] || RARITY_META.blue;
    const upCost = lv <= 0 ? (fx.diamondCost || 240) : Math.round((fx.diamondCost || 240) * (0.65 + lv * 0.45));
    heroHtml = `
      <div class="o7-hero" style="--rc:${rm.color}">
        <div class="o7-hero-top"><b class="o7-hero-name" style="color:${rm.color}">${fx.name}</b><span class="o7-chip" style="color:${rm.color};background:${rm.bg};border-color:transparent">${rm.label}</span></div>
        <p class="o7-hero-desc">${lv > 0 ? (fx.desc || fx.tagline) : `${fx.tagline}。<br>解锁条件：${zh(fx.milestoneText || '开绝密黑盒或用钻石解锁')}`}</p>
        <div class="o7-hero-foot">${lv > 0 ? `${pips(lv, rm.color)}<span class="o7-dim">${lv} / 5 级</span>` : `<span class="o7-dim">${icon('lock', 11)} 还没解锁</span>`}
          ${lv > 0 && lv < 5 ? `<button class="o7-link" data-buy-finger="${fx.id}">${icon('diamond', 11)} ${upCost} 钻石升到 ${lv + 1} 级</button>` : ''}</div>
      </div>`;
    labelL = `选择金手指　<em>${GOLDEN_FINGERS.filter((f) => isFingerUnlocked(meta, f.id)).length} / ${GOLDEN_FINGERS.length} 已解锁</em>`;
    gridHtml = `<div class="o7-grid">${GOLDEN_FINGERS.map((f) => {
      const l = meta.fingerLevels[f.id] || 0;
      const r = RARITY_META[f.rarity] || RARITY_META.blue;
      return `<button class="o7-card o7-finger ${f.id === focusId ? 'sel' : ''} ${l > 0 ? '' : 'lock'}" style="--rc:${r.color}" data-focus="${f.id}">
        ${f.id === selectedFinger && l > 0 ? okMark : ''}
        <span class="o7-card-name" style="color:${r.color}">${f.name}</span>
        ${l > 0 ? `<span class="o7-card-row">${pips(l, r.color)}<span class="o7-rar">${r.label}</span></span><span class="o7-card-sub">${zh(f.tagline)}</span>`
          : `<span class="o7-card-lock">${icon('lock', 11)} ${r.label}</span><span class="o7-card-sub">${zh(f.milestoneText || '开绝密黑盒解锁')}</span>`}
      </button>`;
    }).join('')}</div>`;
    primary = usable ? `<button id="btnWizNext" class="o7-go"><b>下一步：选车</b></button>`
      : `<button class="o7-go" data-buy-finger="${fx.id}"><b>${icon('diamond', 15)} 用 ${upCost} 钻石解锁</b><small>你有 ${meta.diamonds || 0} 钻石</small></button>`;
  } else {
    const un = isCarUnlocked(meta, fx.id);
    const pr = getCarPrice(fx.id, selectedOrigin, meta, 168);
    const afford = walletNow >= pr;
    const branches = (fx.branches || []).map((br) => br.name).filter(Boolean);
    heroHtml = `
      <div class="o7-hero o7-car-hero">
        <div class="o7-car-pic"><img src="${fx.stockImageUrl || fx.evoImageUrl || ''}" alt="${fx.stockName || fx.shortName}" />
          <span class="o7-car-brand">${fx.brand || ''}</span>
          <div class="o7-car-cap"><b>${fx.shortName}</b><em class="${afford ? '' : 'bad'}">${num(pr)}</em></div>
        </div>
        <div class="o7-stats"><div><b>${fx.maxArmor}</b>车甲</div><div><b>${fx.baseAttack}</b>攻击</div><div><b>${fx.maxCargo}</b>货舱</div><div><b>${fx.maxTrailers}</b>挂车厢</div></div>
        <p class="o7-hero-desc">${!un ? (fx.unlockType === 'shard' ? `抽卡集齐 30 片载具碎片解锁（现有 ${meta.carShards?.[fx.id] || 0} 片）` : zh(fx.unlockText)) : branches.length ? `${icon('branch', 11)} 以后能改成：${branches.join(' 或 ')}` : (fx.stockName || '')}</p>
      </div>`;
    labelL = '选车';
    labelR = `手头 <b class="o7-amber">${num(walletNow)}</b>`;
    filterHtml = `<div class="o7-filter">${VEHICLE_CATEGORIES.map((cat) => `<button class="${carFilterCat === cat.id ? 'on' : ''}" data-car-cat="${cat.id}">${cat.id === 'all' ? '全部' : cat.label}</button>`).join('')}</div>`;
    gridHtml = `<div class="o7-grid o7-cars">${filteredCars.map((c) => {
      const u = isCarUnlocked(meta, c.id);
      const p2 = getCarPrice(c.id, selectedOrigin, meta, 168);
      const ok = u && walletNow >= p2;
      return `<button class="o7-card o7-carcard ${c.id === focusId ? 'sel' : ''} ${ok ? '' : 'lock'}" data-focus="${c.id}">
        ${c.id === selectedCar && ok ? okMark : ''}
        <span class="o7-thumb"><img loading="lazy" src="${c.stockImageUrl || c.evoImageUrl || ''}" alt="${c.shortName}" /></span>
        <span class="o7-card-name">${c.shortName}</span>
        <span class="o7-card-sub">${!u ? `${icon('lock', 10)} 未解锁` : ok ? `<b class="o7-amber">${num(p2)}</b>` : `<b class="o7-red">${num(p2)}</b>　钱不够`}</span>
      </button>`;
    }).join('')}</div>`;
    if (usable) primary = `<button id="btnIgnite" class="o7-go"><b>提车出发</b><small>付 ${num(pr)}，剩 ${num(walletNow - pr)} 出发前采购</small></button>`;
    else if (!un && fx.unlockType !== 'shard') primary = `<button class="o7-go" data-buy-car-unlock="${fx.id}"><b>${icon('diamond', 15)} 用 ${fx.diamondCost} 钻石解锁</b><small>你有 ${meta.diamonds || 0} 钻石</small></button>`;
    else if (!un) primary = `<button class="o7-go" disabled><b>还没解锁</b><small>碎片 ${meta.carShards?.[fx.id] || 0} / 30</small></button>`;
    else primary = `<button class="o7-go" disabled><b>买不起这辆</b><small>还差 ${num(pr - walletNow)}</small></button>`;
  }
  // 组合条按这一次刚选上的算（上面的现金和车价是选之前算的）
  const selOrigin = ORIGINS.find((o) => o.id === selectedOrigin) || {};
  const selFingerName = GOLDEN_FINGERS.find((f) => f.id === selectedFinger)?.name || '';
  const selCar = getStarterCar(selectedCar);
  const walletSel = getStartingTotalCash(meta, selectedOrigin).total + (selectedFinger === 'vip_blackcard' ? 35000 : 0);
  const leftSel = walletSel - getCarPrice(selectedCar, selectedOrigin, meta, 168);
  elStart.innerHTML = `
    <div class="o7-wizard-shell o7-s${wizardStep}">
      <div class="o7-wizard-header">
        <div class="o7-wizard-steps">
          ${['出身', '金手指', '选车'].map((t, i) => `<button class="o7-wizard-step-tab ${wizardStep === i + 1 ? 'o7-active' : ''} ${wizardStep > i + 1 ? 'o7-done' : ''}" data-wstep="${i + 1}"><i>${wizardStep > i + 1 ? icon('check', 10) : i + 1}</i>${t}</button>`).join('')}
        </div>
        <div class="o7-combo">
          <div><small>出身</small><b>${selOrigin.name || ''}</b></div>
          <div><small>金手指</small><b>${selFingerName}</b></div>
          <div><small>车</small><b>${selCar.shortName}</b></div>
          <div class="o7-combo-cash"><small>${wizardStep < 3 ? '开局资金' : '买完还剩'}</small><b>${wizardStep < 3 ? num(walletSel) : num(Math.max(0, leftSel))}</b></div>
        </div>
      </div>
      <div class="o7-wizard-body">
        ${firstTimeWiz ? `<div class="o7-tip">${STEP_TIP[wizardStep]}</div>` : ''}
        ${wizardStep === 1 && (meta.maxAscensionUnlocked || 0) > 0 ? `
        <div class="o7-asc-box">
          <div class="o7-asc-row">
            <div>
              <div style="font-size:13px;font-weight:900;color:#fda4af">${icon('flame', 14)} ${ascCfg.name}</div>
              <div style="font-size:11px;color:var(--text-dim);margin-top:2px">${ascCfg.desc}</div>
            </div>
            <div class="o7-asc-stepper">
              <button class="o7-asc-btn" id="btnAscMinus" aria-label="降低灾变难度" ${selectedAscension <= 0 ? 'disabled' : ''}>−</button>
              <span class="o7-asc-lv-val">${selectedAscension}/${meta.maxAscensionUnlocked || 0}</span>
              <button class="o7-asc-btn" id="btnAscPlus" aria-label="提高灾变难度" ${selectedAscension >= (meta.maxAscensionUnlocked || 0) ? 'disabled' : ''}>+</button>
            </div>
          </div>
        </div>` : ''}
        ${heroHtml}
        <div class="o7-label"><span>${labelL}</span><span>${labelR}</span></div>
        ${filterHtml}
        ${gridHtml}
      </div>
      <div class="o7-wizard-footer">
        <button id="btnWizBack" class="o7-back">${wizardStep === 1 ? '返回封面' : '上一步'}</button>
        ${primary}
      </div>
    </div>
  `;
  elStart.querySelectorAll('[data-car-cat]').forEach((b) => { b.onclick = () => { SFX.click(); carFilterCat = b.dataset.carCat; renderStartView(); }; });
  { const body = elStart.querySelector('.o7-wizard-body'); if (body && wizScrollKeep[wizardStep]) body.scrollTop = wizScrollKeep[wizardStep]; if (body) body.addEventListener('scroll', () => { wizScrollKeep[wizardStep] = body.scrollTop; }, { passive: true }); }
  // 名单滚到当前这个
  const onBtn = elStart.querySelector('.wz-rail .on');
  if (onBtn) onBtn.parentElement.scrollLeft = Math.max(0, onBtn.offsetLeft - onBtn.parentElement.clientWidth / 2 + onBtn.offsetWidth / 2);
  const focusTo = (id) => { if (!id || id === focusId) return; SFX.click(); wizFocus[wizardStep] = id; wizScrollKeep[wizardStep] = 0; renderStartView(); };   // 换了看中的那项就回到顶上看详情
  elStart.querySelectorAll('[data-focus]').forEach((b) => { b.onclick = () => focusTo(b.dataset.focus); });
  // 在画面上左右滑：换上一个 / 下一个
  const wz = elStart.querySelector('.wz');
  let sx = null, sy = 0;
  if (wz) wz.addEventListener('touchstart', (e) => { if (e.target.closest('.wz-rail')) return; sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  if (wz) wz.addEventListener('touchend', (e) => {
    if (sx === null) return;
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; sx = null;
    if (Math.abs(dx) < 50 || Math.abs(dy) > Math.abs(dx)) return;
    const i = list.findIndex((x) => x.id === focusId);
    const j = Math.max(0, Math.min(list.length - 1, i + (dx < 0 ? 1 : -1)));
    focusTo(list[j].id);
  }, { passive: true });

  elStart.querySelectorAll('[data-wstep]').forEach((b) => {
    b.onclick = () => { const n = Number(b.dataset.wstep); if (n > wizardStep) return; SFX.click(); wizardStep = n; renderStartView(); };
  });
  document.getElementById('btnWizBack').onclick = () => {
    SFX.click();
    if (wizardStep === 1) { startScreenMode = 'cover'; updateTopBar(); }
    else wizardStep -= 1;
    renderStartView();
  };
  const btnNext = document.getElementById('btnWizNext');
  if (btnNext) btnNext.onclick = () => { SFX.click(); wizardStep += 1; renderStartView(); };

  const btnAscM = document.getElementById('btnAscMinus');
  const btnAscP = document.getElementById('btnAscPlus');
  if (btnAscM) btnAscM.onclick = () => { if (selectedAscension > 0) { SFX.click(); selectedAscension -= 1; renderStartView(); } };
  if (btnAscP) btnAscP.onclick = () => { if (selectedAscension < (meta.maxAscensionUnlocked || 0)) { SFX.click(); selectedAscension += 1; renderStartView(); } };
  const btnWeekly = document.getElementById('btnWeeklyToggle');
  if (btnWeekly) btnWeekly.onclick = () => { SFX.click(); selectedWeekly = !selectedWeekly; showToast(selectedWeekly ? `已参加本周挑战：${wm.desc}` : '不参加本周挑战'); renderStartView(); };

  elStart.querySelectorAll('[data-buy-origin]').forEach((b) => {
    b.onclick = (e) => {
      e.stopPropagation();
      const res = unlockOriginWithDiamonds(meta, b.dataset.buyOrigin);
      if (!res.ok) { SFX.warn(); showToast(res.msg); openDiamondModal(); return; }
      SFX.crateOpen('gold'); haptic('medium'); showToast(res.msg);
      selectedOrigin = b.dataset.buyOrigin;
      saveJson(META_KEY, meta); updateTopBar(); renderStartView();
    };
  });
  elStart.querySelectorAll('[data-buy-finger]').forEach((b) => {
    b.onclick = (e) => {
      e.stopPropagation();
      const res = unlockOrUpgradeFingerWithDiamonds(meta, b.dataset.buyFinger);
      if (!res.ok) { SFX.warn(); showToast(res.msg); openDiamondModal(); return; }
      SFX.crateOpen('gold'); haptic('medium'); showToast(res.msg);
      selectedFinger = b.dataset.buyFinger;
      saveJson(META_KEY, meta); updateTopBar(); renderStartView();
    };
  });
  elStart.querySelectorAll('[data-buy-car-unlock]').forEach((b) => {
    b.onclick = (e) => {
      e.stopPropagation();
      const res = unlockCarWithDiamonds(meta, b.dataset.buyCarUnlock);
      if (!res.ok) { SFX.warn(); showToast(res.msg); openDiamondModal(); return; }
      SFX.crateOpen('gold'); haptic('medium'); showToast(res.msg);
      saveJson(META_KEY, meta); updateTopBar(); renderStartView();
    };
  });

  const btnIgnite = document.getElementById('btnIgnite');
  if (btnIgnite) {
    btnIgnite.onclick = () => {
      SFX.engine();
      haptic('medium');
      if (savedActiveRun) {
        abandonRunSafely(savedActiveRun, meta);
        removeKey(ACTIVE_RUN_KEY);
        savedActiveRun = null;
      }
      run = createNewRun(meta, { originId: selectedOrigin, fingerId: selectedFinger, carId: selectedCar, ascension: selectedAscension, weekly: selectedWeekly });
      startScreenMode = 'cover';
      wizFocus = {};
      activeTab = 'terminal';
      prepLocationId = null;
      hwSubTab = 'hub';
      viewportMode = 'live';
      persistState();
      render();
    };
  }
}

// ==========================================
// 顶部战术仪表 HUD（3D 沉浸精简版：不剧透终点公里数，把视野还给 15 个 3D 实景）
// ==========================================
function openScenePickerModal() {
  const scenes = renderer.getSceneList?.() || [];
  const cur = renderer.getCurrentScene?.();
  elModal.classList.remove('hidden');
  elModal.innerHTML = `
    <div class="modal-box">
      <div class="sheet-handle"></div>
      <div class="event-speaker">15 个 3D 远途建模实景</div>
      <h3 class="modal-title" style="margin:0 0 4px">远途地貌实景切换</h3>
      <p style="margin:0 0 12px;font-size:12px;color:#94a3b8;line-height:1.5">随行程推进将自然穿越全部 15 个 3D 建模场景；也可在此随时切换预览任意实景。</p>
      <div class="scene-picker-grid">
        ${scenes.map((sc) => `
          <button class="scene-pick-btn ${cur?.id === sc.id ? 'active' : ''}" data-pick-scene="${sc.id}">
            <span class="sp-idx">${String(sc.index).padStart(2, '0')}</span>
            <div class="sp-info">
              <b>${sc.label}</b>
              <small>${sc.subtitle || '3D 实景路段'}</small>
            </div>
          </button>
        `).join('')}
      </div>
      <div style="display:flex;gap:8px;margin-top:12px">
        <button id="btnSceneAuto" class="btn-secondary" style="flex:1">${cur?.overridden ? '恢复随行程自动切换' : '当前：随行程自动切换'}</button>
        <a class="btn-secondary" style="flex:1;text-decoration:none" href="./src/longhaul/gpt/末日公路-Astra-远途/index.html">进入纯自由漫游 →</a>
      </div>
      <button id="btnCloseScenePicker" class="btn-secondary" style="width:100%;margin-top:8px">关闭</button>
    </div>
  `;
  const hideSceneModal = () => { elModal.classList.add('hidden'); elModal.innerHTML = ''; };
  elModal.querySelectorAll('[data-pick-scene]').forEach((b) => {
    b.onclick = () => {
      SFX.click();
      renderer.setSceneOverride?.(b.dataset.pickScene);
      hideSceneModal();
      renderHud();
      showToast(`已切换至 3D 实景：${b.querySelector('b')?.textContent || ''}`);
    };
  });
  const btnAuto = document.getElementById('btnSceneAuto');
  if (btnAuto) btnAuto.onclick = () => { SFX.click(); renderer.setSceneOverride?.(null); hideSceneModal(); renderHud(); showToast('已恢复随行程自动穿越 15 个 3D 实景'); };
  document.getElementById('btnCloseScenePicker').onclick = () => { SFX.click(); hideSceneModal(); };
}

function renderHudWorld(stats) {
  const isPrep = run.phase === 'prep';
  const low = (v, n) => (v <= n ? ' low' : '');
  const fmtT = (t) => `${t > 0 ? '+' : t < 0 ? '−' : ''}${Math.abs(t)}°`;
  const todayW = getWeatherDef(run.weatherId);
  const gear = `<button class="wh-gear-btn" id="btnWhSettings" aria-label="系统设置">${icon('settings', 16)}</button>`;
  const isOpenVehicle = ['bicycle', 'ebike', 'tricycle'].includes(run.carId);
  let rowA;
  if (isPrep) {
    rowA = `
      <div class="wh-loc-pill prep"><span class="wh-day">第<span class="num">${run.day}</span>天</span><span class="wh-dot"></span><span>剩 <b class="num">${run.hoursLeft}h</b> 断电</span></div>
      <div class="wh-right">
        <span class="wh-cash-pill">¥<b class="num">${run.cash.toLocaleString()}</b></span>
        ${gear}
      </div>`;
  } else {
    const curScene = renderer.getCurrentScene?.();
    const sceneLabel = curScene?.label || stats.zone.short;
    const feelLabel = isOpenVehicle ? '体感' : '舱内';
    const tempDanger = stats.insideTemp < 0 || stats.heatRisk;
    rowA = `
      <button class="wh-loc-pill" id="btnOpenScenePicker" title="切换 15 个 3D 实景">
        <span class="wh-day">第<span class="num">${run.day}</span>天</span>
        <span class="wh-dot"></span>
        <span class="wh-scene-name">${sceneLabel}</span>
        <span class="wh-caret">▾</span>
      </button>
      <div class="wh-right">
        <span class="wh-temp-pill" title="${todayW.name}">
          <span class="num">${fmtT(stats.outsideTemp)}</span>
          <span class="wh-tick"></span>
          <span class="${tempDanger ? 'wh-red' : 'wh-ice'}">${feelLabel} <b class="num">${fmtT(stats.insideTemp)}</b></span>
        </span>
        ${gear}
      </div>`;
  }
  const fuelPct = Math.max(0, Math.min(100, Math.round((run.fuel / Math.max(1, stats.maxFuel)) * 100)));
  const armorPct = Math.max(0, Math.min(100, Math.round((run.armor / Math.max(1, stats.maxArmor)) * 100)));
  const foodPct = Math.max(0, Math.min(100, Math.round((run.food / 12) * 100)));
  elHud.innerHTML = `
    <div class="wh">
      <div class="wh-a">${rowA}</div>
      <div class="wh-res">
        <div class="wh-chip${low(run.fuel, 12)}"><span class="wc-lbl">油</span><b class="num">${run.fuel}<small>L</small></b><i style="--p:${fuelPct}%"></i></div>
        <div class="wh-chip${low(run.armor, Math.round(stats.maxArmor * 0.3))}"><span class="wc-lbl">甲</span><b class="num">${run.armor}<small>/${stats.maxArmor}</small></b><i style="--p:${armorPct}%"></i></div>
        <div class="wh-chip${low(run.food, 2)}"><span class="wc-lbl">粮</span><b class="num">${run.food}<small>天</small></b><i style="--p:${foodPct}%"></i></div>
        <div class="wh-chip"><span class="wc-lbl">铁</span><b class="num">${run.scrap}</b><i style="--p:100%"></i></div>
      </div>
    </div>`;
  const g = document.getElementById('btnWhSettings');
  if (g) g.onclick = () => { SFX.click(); openSettingsModal(); };
  const sp = document.getElementById('btnOpenScenePicker');
  if (sp) sp.onclick = () => { SFX.click(); openScenePickerModal(); };
}

function renderHud() {
  const stats = computeVehicleStats(run, meta);
  if (document.body.classList.contains('world-main')) { renderHudWorld(stats); return; }
  const isPrep = run.phase === 'prep';
  const armorPct = Math.max(0, Math.min(100, Math.round((run.armor / stats.maxArmor) * 100)));
  const fuelPct = Math.max(0, Math.min(100, Math.round((run.fuel / stats.maxFuel) * 100)));
  const kmPct = Math.min(100, (run.km / TARGET_SANCTUARY_KM) * 100);

  const ascTag = (run.ascension || 0) > 0 ? ` · 灾变 ${run.ascension}` : '';
  const endlessTag = run.endlessMode ? ` · 无尽第 ${(run.endlessRing || 0) + 1} 环` : '';

  // 季节：名称 + 距下一季天数；筹备期显示「灾变前夜」
  const season = stats.season || { id: 'prep', short: '深秋', color: '#c9a36b', daysToNext: 0, nextId: 'winter' };
  const nextSeason = seasonDef(season.nextId || 'winter');
  const seasonHtml = season.id === 'prep'
    ? `<span class="hud-season" style="--sc:${season.color}"><i></i><b>${season.short}</b><em>筹备第 <span class="num">${run.day}</span>/7 天</em></span>`
    : `<span class="hud-season" style="--sc:${season.color}"><i></i><b>${season.short}</b><em>距${nextSeason.short} <span class="num">${season.daysToNext}</span> 天</em></span>`;

  // 车内温度警示：寒冬车内低于 0℃、酷暑车内过热
  const coldWarn = !isPrep && stats.insideTemp < 0;
  const heatWarn = !isPrep && !!stats.heatRisk;
  const inCls = heatWarn ? 'warn-heat' : coldWarn ? 'warn-cold' : '';
  const fmtT = (t) => `${t > 0 ? '+' : ''}${t}℃`;

  let routeHtml;
  if (isPrep) {
    routeHtml = `
      <div class="hud-route">
        <span>手头 <b class="gold">¥${run.cash.toLocaleString()}</b></span>
        <div class="hud-ruler amber"><i style="width:${Math.min(100, (run.hoursLeft / 168) * 100).toFixed(1)}%"></i></div>
        <span>信托 <b class="ice">¥${(run.pendingVaultDeposit || 0).toLocaleString()}</b></span>
      </div>`;
  } else if (run.endlessMode) {
    routeHtml = `
      <div class="hud-route">
        <b>${run.km}km</b>
        <div class="hud-ruler violet"><i style="width:${Math.min(100, ((run.km - 1000) % 250) / 2.5)}%"></i></div>
        <span>深渊霸主 <b>${1000 + ((run.endlessRing || 0) + 1) * 250}km</b></span>
      </div>`;
  } else {
    routeHtml = `
      <div class="hud-route">
        <b>${run.km}km</b>
        <div class="hud-ruler"><i style="width:${kmPct.toFixed(1)}%"></i></div>
        <span>赤道方舟 <b>${TARGET_SANCTUARY_KM}km</b></span>
      </div>`;
  }

  const gauge = (ico, label, val, unit, pct, color, low) => `
    <div class="hud-g ${low ? 'low' : ''}" style="--gc:${color}">
      <label>${icon(ico, 11)}${label}</label>
      <b>${val}${unit ? `<small>${unit}</small>` : ''}</b>
      <s><i style="width:${pct}%"></i></s>
    </div>`;

  elHud.innerHTML = `
    <div class="hud-a">
      <span class="hud-day">${isPrep
        ? `<span>距断电</span><b class="prep"><span class="num">${run.hoursLeft}</span>h</b>${ascTag ? `<span>${ascTag.replace(/^ · /, '')}</span>` : ''}`
        : `<b>第<span class="num">${run.day}</span>天</b>${ascTag || endlessTag ? `<span>${(ascTag + endlessTag).replace(/^ · /, '')}</span>` : ''}`}</span>
      <span class="hud-sep"></span>
      ${seasonHtml}
      <span class="hud-temp">
        <span class="t-out ${stats.outsideTemp >= 35 ? 'hot' : ''}"><small>外</small>${fmtT(stats.outsideTemp)}</span>
        <span class="hud-temp-div"></span>
        <span class="t-in ${inCls}" title="${heatWarn ? '车内过热' : coldWarn ? '车内失温' : '车内温度'}"><small>${heatWarn ? '过热' : coldWarn ? '失温' : '内'}</small>${fmtT(stats.insideTemp)}</span>
      </span>
    </div>
    ${routeHtml}
    <div class="hud-gauges">
      ${gauge('fuel', '柴油', run.fuel, 'L', fuelPct, '#e5a23e', run.fuel < 15)}
      ${gauge('armor', '车甲', run.armor, `/${stats.maxArmor}`, armorPct, '#79c4f2', armorPct < 30)}
      ${gauge('food', '口粮', run.food, '天', Math.min(100, run.food * 4), '#5cbf86', run.food <= 2)}
      ${gauge('scrap', '废铁', run.scrap, '', Math.min(100, run.scrap * 2), '#a3adbb', false)}
    </div>
  `;
}

// ==========================================
// 顶部双视角高清实绘视窗（T1 原厂 → T2 分支重装 → T3 终极觉醒！）
// ==========================================
function renderViewportArt() {
  const disp = getVehicleDisplay(run);
  const stats = computeVehicleStats(run, meta);
  const isPrep = run.phase === 'prep';
  // 全屏主界面下准备期也是 3D（车停在空城路边），不再显示那张画
  const showLive = (!isPrep || document.body.classList.contains('prep-3d')) && viewportMode === 'live';
  const vpWrap = elViewportArtImg.closest('.viewport-wrap');
  if (vpWrap) {
    vpWrap.classList.toggle('in-combat', !!run.activeCombat);
    vpWrap.classList.toggle('live-road', showLive);
  }
  {
    const c = run.activeCombat;
    renderer.setCombat?.(c && showLive ? {
      key: `${c.enemyName}|${c.enemyMaxHp}|${c.enemyPower}`, faction: c.faction, name: c.enemyName, isBoss: !!c.isBoss,
      intent: c.intent?.type || 'attack', hpPct: Math.round((c.enemyHp / Math.max(1, c.enemyMaxHp)) * 100),
    } : null);
  }
  renderer.setState(run, meta, showLive ? 'live' : 'art');

  const imgSrc = disp.imageUrl;
  if (elViewportArtImg.getAttribute('src') !== imgSrc) {
    elViewportArtImg.setAttribute('src', imgSrc);
  }
  elViewportArtImg.classList.remove('driving');

  btnCabin.classList.toggle('hidden', !hasInterior(run));
  btnCabin.innerHTML = `${icon('crate', 12)} 车厢`;
  if (isPrep) {
    btnToggleView.classList.add('hidden');
  } else {
    btnToggleView.classList.remove('hidden');
    btnToggleView.innerHTML = showLive
      ? `${icon('truck', 12)} 座驾图`
      : `${icon('route', 12)} 回到公路`;
  }

  elViewportTopLeft.innerHTML = `
    <span class="v-stage-tag">${showLive
      ? `<span class="dim">${stats.zone.short}</span> · <b>${disp.tierLabel}</b> ${stats.stageName}`
      : `${isPrep ? '' : `<span class="dim">${stats.zone.short}</span> · `}<b>${disp.tierLabel}</b> ${stats.stageName} <span class="dim">· 战力 ${stats.combatPower}</span>`}</span>
  `;

  updateLiveTelemetryDom();

  const badges = [
    { html: `${icon('morale', 10)} 士气 ${run.morale}` },
    { html: `${icon('med', 10)} 药 ${run.med}` },
    { html: `${icon('cargo', 10)} 货舱 ${stats.cargoUsed}/${stats.maxCargo}${stats.isOverloaded ? ' 超载' : ''}`, cls: stats.isOverloaded ? 'overload' : '' },
    { html: `${icon('train', 10)} 车厢 ${run.trailers.length}/${stats.maxTrailers}` },
  ];
  if (run.goldLoot > 0) badges.push({ html: `${icon('gold', 10)} 黄金 ${run.goldLoot}`, cls: 'gold' });
  if ((run.bioCrystals || 0) > 0) badges.push({ html: `${icon('crystal', 10)} 晶核 ${run.bioCrystals}`, cls: 'green' });
  if ((run.techChips || 0) > 0) badges.push({ html: `${icon('chip', 10)} 芯片 ${run.techChips}`, cls: 'cyan' });
  if (stats.activeSynergies.length > 0) badges.push({ html: `${icon('bolt', 10)} 羁绊 ×${stats.activeSynergies.length}`, cls: 'purple' });
  if (!isPrep && stats.insideTemp < 0) {
    badges.push({ html: `${icon('temp', 10)} 失温 · 需加装柴暖`, cls: 'overload' });
  }
  if (!isPrep && stats.heatRisk) {
    badges.push({ html: `${icon('flame', 10)} 车内过热 · 需加装冷却`, cls: 'overload' });
  }
  if (!isPrep && stats.hasLowClearanceRisk) {
    badges.push({ html: `${icon('warn', 10)} 低趴易托底 · 需换雪地胎`, cls: 'warn' });
  }

  elViewportBadges.innerHTML = badges
    .map((b) => `<span class="v-badge ${b.cls || ''}">${b.html}</span>`)
    .join('');
}

// ==========================================
// 5 大中段功能页
// ==========================================
function renderTerminalTab() {
  if (activeTab === 'terminal') renderMainTerminal();
  else if (activeTab === 'train') renderTrainAssembly();
  else if (activeTab === 'social') renderSocialAndRank();
  else if (activeTab === 'gacha') renderGachaPanel();
  else if (activeTab === 'hero') encUI().renderHeroTab();
  else renderBlackboxPanel();
}

function renderCombatArena(stats) {
  const c = run.activeCombat;
  const fac = MONSTER_FACTIONS[c.faction] || MONSTER_FACTIONS.human;
  const cInfo = getFactionCounterInfo(run, meta, c.faction, { isBoss: c.isBoss, monsterId: c.monsterId });
  const hpPct = Math.max(0, Math.min(100, Math.round((c.enemyHp / c.enemyMaxHp) * 100)));
  const shieldPct = c.enemyShield > 0 ? Math.min(100, Math.round((c.enemyShield / Math.max(1, c.enemyMaxHp * 0.4)) * 100)) : 0;
  const isHeavy = c.intent.type === 'heavy';
  const totalItems = TACTICAL_ITEMS.reduce((sum, it) => sum + (run.items?.[it.id] || 0), 0);
  const od = Math.min(100, c.overdrive || 0);
  const ult = getVehicleUltimate(run.carId);
  const st = c.statuses || {};
  const statusPills = [
    c.phase2Triggered ? `<span class="status-pill p2">二阶段狂暴</span>` : '',
    st.burn > 0 ? `<span class="status-pill burn">灼烧 ${st.burn}回合</span>` : '',
    st.shock > 0 ? `<span class="status-pill shock">感电 +30%伤 (${st.shock})</span>` : '',
    st.exposed > 0 ? `<span class="status-pill exposed">破绽 +35%伤 (${st.exposed})</span>` : '',
  ].filter(Boolean).join('');

  const hitFb = c.lastHitFeedback;

  // 以 3D 世界为主界面：开火 / 侧撞直接点画面里的敌车，底部只留血量、意图和几样辅助操作
  if (document.body.classList.contains('world-main') && renderer.is3dActive()) {
    const armed = hasCarWeapon(run);
    const ramCost = Math.max(1, 4 - (stats.evo?.ramFuel || 0)), fleeCost = Math.max(2, 6 - (stats.evo?.fleeFuel || 0));
    const WNAME = { turret: '机枪塔', flamethrower: '喷火阵列', rail_cannon: '电磁炮' };
    elTerminal.innerHTML = `
      <div class="combat-arena wm-compact">
        <div class="cb-line"><span class="cb-name">${c.enemyName}${c.isBoss ? '<em>强敌</em>' : ''}</span><span class="cb-turn">第 ${c.turn} 回合</span></div>
        <div class="bar-track"><div class="bar-fill-hp" style="width:${hpPct}%"></div></div>
        ${c.enemyShield > 0 ? `<div class="bar-track shield"><div class="bar-fill-shield" style="width:${shieldPct}%"></div></div>` : ''}
        <div class="cb-intent ${c.intent.type}">下回合　${c.intent.label}</div>
        ${statusPills ? `<div class="status-pills-row">${statusPills}</div>` : ''}
        ${showCombatItems && totalItems > 0 ? `
          <div class="tactical-belt" style="margin:0">
            <div class="tactical-belt-title"><span>弱点：${fac.weaknessText}</span><button class="mini-btn" id="btnHideCbItems">收起</button></div>
            <div class="tactical-belt-grid">
              ${TACTICAL_ITEMS.map((it) => {
                const qty = run.items?.[it.id] || 0;
                return `<button class="bomb-btn ${it.counter === c.faction && qty > 0 ? 'recommended' : ''}" data-cb-item="${it.id}" ${qty <= 0 ? 'disabled' : ''}><span>${it.name}</span><span>×${qty}</span></button>`;
              }).join('')}
            </div>
          </div>` : `
          <div class="wm-fight-row cb-row">
            <button class="foot-btn small ${isHeavy ? 'on' : ''}" id="btnCbRam" ${run.fuel < ramCost ? 'disabled' : ''}>冲撞<small>-${ramCost}L 油</small></button>
            <button class="foot-btn small" id="btnCbBrace">护盾<small>减伤</small></button>
            <button class="foot-btn small" id="btnCbItems" ${totalItems <= 0 ? 'disabled' : ''}>弹药<small>${totalItems}</small></button>
            <button class="foot-btn skill" id="btnCbUlt" ${od < 100 ? 'disabled' : ''} style="--cd:${((100 - od) / 100).toFixed(3)}">绝技<small>${od}%</small></button>
            <button class="foot-btn small" id="btnCbFlee" ${run.fuel < fleeCost ? 'disabled' : ''}>撤退<small>-${fleeCost}L 油</small></button>
            <button class="foot-btn small" id="btnCbAuto">托管</button>
          </div>`}
        <div class="wm-hint">${armed
          ? `点画面里的敌车开火（${carWeapons(run).map((w) => WNAME[w]).join('、')}）`
          : '车上没装武器，点敌车只能打方向用车身侧撞。去「进化改装」装上机枪塔、喷火阵列或电磁炮，才能开火'}</div>
        ${c.logs?.[0] ? `<div class="cb-log">${c.logs[0]}</div>` : ''}
      </div>`;
    bindCombatArena(stats, c);
    return;
  }

  elTerminal.innerHTML = `
    <div class="combat-arena">
      ${viewportMode === 'live' && renderer.is3dActive() ? '' : `<div class="combat-banner-wrap compact"><img class="combat-banner-img" src="${c.banner}" alt="${c.enemyName}" /></div>`}
      <div class="combat-head ${hitFb ? 'hit-shake' : ''}">
        <div class="combat-top-row">
          <span class="combat-enemy-name">${c.enemyName}</span>
          <span class="combat-turn-pill">第 ${c.turn} 回合</span>
        </div>
        <div class="combat-top-row">
          <span class="faction-badge" style="color:${fac.color};background:rgba(8,12,18,0.86);border:1px solid ${fac.color}">
            ${icon(fac.icon, 11)} ${fac.name}${c.isBoss ? ' · 强敌' : ''}
          </span>
          <span class="combat-power">敌方战力 ${c.enemyPower} ｜ 我方实战 ${cInfo.effectivePower}${cInfo.bonusPct > 0 ? ` (克制 +${cInfo.bonusPct}%)` : ''}</span>
        </div>
      </div>

      <div class="combat-body">
        <div class="enemy-bars">
          <div class="bar-row">
            <span style="color:#f3938d">敌方耐久</span>
            <span>${c.enemyHp} / ${c.enemyMaxHp}</span>
          </div>
          <div class="bar-track"><div class="bar-fill-hp" style="width:${hpPct}%"></div></div>
          ${c.enemyShield > 0 ? `
            <div class="bar-row" style="margin-top:2px">
              <span style="color:#b4defa">${icon('shield', 11)} 能量护盾</span>
              <span style="color:#b4defa">${c.enemyShield}</span>
            </div>
            <div class="bar-track"><div class="bar-fill-shield" style="width:${shieldPct}%"></div></div>
          ` : ''}
        </div>

        ${statusPills ? `<div class="status-pills-row">${statusPills}</div>` : ''}

        <div class="intent-banner ${c.intent.type}">
          ${icon(isHeavy ? 'warn' : c.intent.type === 'shield' ? 'shield' : 'flame', 16)}
          <span>下回合意图：${c.intent.label}</span>
        </div>

        <button class="ult-btn ${od >= 100 ? 'ready' : ''}" id="btnCbUlt" ${od < 100 ? 'disabled' : ''}>
          <div class="ult-top">
            <span>${icon('bolt', 14)} ${od >= 100 ? `点击释放绝技：${ult.name}！` : `座驾绝技：${ult.name}`}</span>
            <span style="font-family:var(--font-mono);color:${od >= 100 ? '#f5c773' : '#a3adbb'}">${od}% / 100%</span>
          </div>
          <div style="font-size:10.5px;color:${od >= 100 ? '#f8e2b4' : '#a3adbb'}">${ult.tag}</div>
          <div class="ult-track"><div class="ult-fill" style="width:${od}%"></div></div>
        </button>

        <div class="combat-actions-grid" ${showCombatItems && totalItems > 0 ? 'hidden' : ''}>
          <button class="combat-btn fire" id="btnCbFire">
            <span class="combat-btn-title">${icon('flame', 14)} 主炮齐射</span>
            <span class="combat-btn-sub">稳定输出 · 充能+25% · 触发装备异常</span>
          </button>
          <button class="combat-btn ram ${isHeavy ? 'recommend' : ''}" id="btnCbRam" ${run.fuel < 4 ? 'disabled' : ''}>
            <span class="combat-btn-title">${icon('bolt', 14)} 破冰冲撞 (-4L油)</span>
            <span class="combat-btn-sub">${isHeavy ? '打断重击 + 挂破绽易伤35% + 充能40%！' : '1.55倍爆发破盾 · 撞角/老周零反震'}</span>
          </button>
          <button class="combat-btn brace" id="btnCbBrace">
            <span class="combat-btn-title">${icon('shield', 14)} 护盾规避</span>
            <span class="combat-btn-sub">减伤65% · 回甲+10 · 充能+25%</span>
          </button>
          <button class="combat-btn" id="btnCbItems" ${totalItems <= 0 ? 'disabled' : ''}>
            <span class="combat-btn-title">${icon('bomb', 14)} 战术弹药 (${totalItems})</span>
            <span class="combat-btn-sub">${totalItems > 0 ? '克制炸弹清盾挂灼烧/感电' : '去「工作台」手搓或黑市购买'}</span>
          </button>
        </div>

        ${showCombatItems && totalItems > 0 ? `
          <div class="tactical-belt" style="margin:0">
            <div class="tactical-belt-title">
              <span>选择立即使用的战术道具（弱点：${fac.weaknessText}）</span>
              <button class="mini-btn" id="btnHideCbItems">收起</button>
            </div>
            <div class="tactical-belt-grid">
              ${TACTICAL_ITEMS.map((it) => {
                const qty = run.items?.[it.id] || 0;
                const rec = it.counter === c.faction;
                return `
                  <button class="bomb-btn ${rec && qty > 0 ? 'recommended' : ''}" data-cb-item="${it.id}" ${qty <= 0 ? 'disabled' : ''}>
                    <span>${icon(it.icon, 11)} ${it.name}${rec ? '(克制)' : ''}</span>
                    <span style="font-family:var(--font-mono)">×${qty}</span>
                  </button>
                `;
              }).join('')}
            </div>
          </div>
        ` : ''}

        <div class="combat-util-row" ${showCombatItems && totalItems > 0 ? 'hidden' : ''}>
          <button class="btn-secondary" id="btnCbFlee" style="flex:1;min-height:40px" ${run.fuel < 6 ? 'disabled' : ''}>拉烟撤退 (-6L油)</button>
          <button class="btn-secondary" id="btnCbAuto" style="flex:1;min-height:40px;border-color:rgba(121, 196, 242,0.5);color:#b4defa">${icon('bolt', 12)} 自动托管本战</button>
        </div>

        <div class="combat-log-box">
          ${(c.logs || []).slice(0, 5).map((l) => `<div>${l}</div>`).join('')}
        </div>
      </div>
    </div>
  `;
  bindCombatArena(stats, c);
}

function bindCombatArena(stats, c) {
  const handleTurn = (action, itemId = null) => {
    const prevIntent = run.activeCombat?.intent?.type || 'attack';
    const res = executeCombatTurn(run, meta, action, itemId);
    if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
    // 上方 3D：你出手 → 敌人还击（被撞断蓄力就不还击）；打赢了敌人翻车落到后面
    renderer.combatBeat?.({ action, intent: prevIntent, stunned: run.activeCombat?.lastHitFeedback?.kind === 'interrupt', ended: !!res.ended, won: !!res.won, fled: !!res.fled });
    if (action === 'ult') SFX.crateOpen('gold');
    else if (action === 'brace') SFX.shield();
    else if (action === 'flee') SFX.engine();
    else SFX.hit();
    renderer.triggerCombatFx(action, run.activeCombat?.lastHitFeedback?.text || '');
    haptic(action === 'ult' ? 'heavy' : action === 'ram' || action === 'item' ? 'medium' : 'light');
    showCombatItems = false;
    if (res.ended && res.won) {
      SFX.crateOpen('gold');
      showToast(`击毁【${c.enemyName}】！战利品已入仓`);
    }
    persistState();
    render();
  };

  combatFireTap = () => handleTurn(hasCarWeapon(run) ? 'fire' : 'swipe');
  const onTap = (id, f) => { const b = document.getElementById(id); if (b) b.onclick = f; };
  onTap('btnCbUlt', () => handleTurn('ult'));
  onTap('btnCbFire', () => handleTurn(hasCarWeapon(run) ? 'fire' : 'swipe'));
  onTap('btnCbRam', () => handleTurn('ram'));
  onTap('btnCbBrace', () => handleTurn('brace'));
  onTap('btnCbItems', () => {
    SFX.click();
    showCombatItems = !showCombatItems;
    renderCombatArena(stats);
  });
  const btnHide = document.getElementById('btnHideCbItems');
  if (btnHide) btnHide.onclick = () => { showCombatItems = false; renderCombatArena(stats); };
  elTerminal.querySelectorAll('[data-cb-item]').forEach((b) => {
    b.onclick = () => handleTurn('item', b.dataset.cbItem);
  });
  onTap('btnCbFlee', () => handleTurn('flee'));
  onTap('btnCbAuto', () => {
    const res = autoResolveCombat(run, meta);
    showCombatItems = false;
    if (res.won) SFX.crateOpen('gold');
    else SFX.hit();
    haptic('medium');
    persistState();
    render();
  });
}

let pedalReleaseBound = false;
function boostLabel(on) {
  return on
    ? `${icon('flame', 15)} 涡轮增压中 <small>点按关闭</small>`
    : `${icon('flame', 15)} 涡轮增压 <small>1.58×</small>`;
}

function renderDrivingPanel() {
  if (!activeJourney || !run) return;
  const j = activeJourney;
  // 面板重画时按着的踏板按钮会被替换，收不到松手事件；统一复位，并在任何地方松手都复位
  renderer.setThrottle?.(0);
  if (!pedalReleaseBound) {
    pedalReleaseBound = true;
    window.addEventListener('pointerup', () => renderer.setThrottle?.(0));
    window.addEventListener('blur', () => renderer.setThrottle?.(0));
  }
  if (j.encounter) { encUI().renderPanel(); return; }
  const nDrive = run.items?.it_autodrive || 0;
  const nLoot = run.items?.it_autoloot || 0;
  const stats = computeVehicleStats(run, meta);
  const remain = Math.max(0, j.totalKm - j.traveledKm);
  const pct = Math.min(100, (j.traveledKm / Math.max(1, j.totalKm)) * 100);

  const live3d = renderer.is3dActive();
  const isWorldMain = document.body.classList.contains('world-main');
  const curSpd = Math.max(18, renderer.getSpeedKmh());
  elTerminal.innerHTML = `
    <div class="driving-cockpit">
      <div class="trip-radar-card">
        <div class="trip-head">
          <div class="trip-title">${icon('route', 14)}<em>驶向</em>${j.node.title}</div>
          <span class="trip-dist-pill" id="tripRemainTxt">${isWorldMain ? `${curSpd} km/h` : `距目标 ${remain.toFixed(1)} km`}</span>
        </div>
        <div class="trip-progress-track">
          <div class="trip-progress-fill" id="tripProgFill" style="width:${pct.toFixed(1)}%"></div>
        </div>
        <div class="trip-sub-row">
          ${live3d ? `<span id="tripScoreTxt">${driveScoreText(j)}</span>` : `<span id="tripSpeedTxt">实时车速 ${curSpd} km/h</span>`}
          <span>${isWorldMain ? '左右滑动画面变道' : `巡航 ${stats.cruiseSpeedKmh} km/h`}</span>
        </div>
      </div>

      ${live3d ? `
      <div class="drive-pedal-row main">
        <button class="pedal-btn" data-pedal="-1">${icon('shield', 16)} 刹车</button>
        <button class="pedal-btn" data-pedal="1">${icon('bolt', 16)} 油门</button>
      </div>` : ''}

      <div class="drive-action-row">
        <button class="btn-boost ${j.boosting ? 'active' : ''}" id="btnTurboBoost">${boostLabel(j.boosting)}</button>
        <button class="btn-arrive-now" id="btnArriveInstant">${icon('bolt', 13)} 自动抵达</button>
      </div>

      <div class="stance-bar">
        ${DRIVING_STANCES.map((st) => `
          <button class="stance-btn ${run.stance === st.id ? 'active' : ''}" data-live-stance="${st.id}">
            ${icon(st.icon, 13)} ${st.name}
          </button>
        `).join('')}
      </div>

      ${live3d ? `
      <div class="drive-pedal-row">
        <button class="pedal-btn card-btn" id="btnAutoDriveCard" ${nDrive ? '' : 'disabled'}>${icon('route', 14)} 自动驾驶卡 ×${nDrive}</button>
        <button class="pedal-btn card-btn ${j.autoLoot ? 'active' : ''}" id="btnAutoLootCard" ${nLoot && !j.autoLoot ? '' : 'disabled'}>${icon('star', 14)} ${j.autoLoot ? '自动拾取生效中' : `自动拾取卡 ×${nLoot}`}</button>
      </div>` : ''}

      <div class="drive-tip-bar">
        ${live3d
          ? '按住上方画面左右滑动变道（键盘 ← → / A D），避开路障并拾取路面补给。'
          : '行驶途中留意上方公路上的补给箱，点击路面即可拾取。'}
      </div>
    </div>
  `;

  elTerminal.querySelectorAll('[data-live-stance]').forEach((b) => {
    b.onclick = () => {
      SFX.click();
      setDrivingStance(run, b.dataset.liveStance);
      renderDrivingPanel();
    };
  });
  const btnBoost = document.getElementById('btnTurboBoost');
  if (btnBoost) {
    btnBoost.onclick = () => {
      if (!activeJourney) return;
      activeJourney.boosting = !activeJourney.boosting;
      btnBoost.classList.toggle('active', activeJourney.boosting);
      btnBoost.innerHTML = boostLabel(activeJourney.boosting);
      if (activeJourney.boosting) { SFX.engine(); haptic('medium'); }
      else { SFX.click(); }
    };
  }
  elTerminal.querySelectorAll('[data-pedal]').forEach((b) => {
    const v = Number(b.dataset.pedal);
    const down = (e) => { e.preventDefault(); renderer.setThrottle?.(v); b.classList.add('active'); };
    const up = () => { renderer.setThrottle?.(0); b.classList.remove('active'); };
    b.addEventListener('pointerdown', down);
    b.addEventListener('pointerup', up);
    b.addEventListener('pointerleave', up);
    b.addEventListener('pointercancel', up);
  });
  const btnCardDrive = document.getElementById('btnAutoDriveCard');
  if (btnCardDrive) btnCardDrive.onclick = () => {
    if (!activeJourney || (run.items?.it_autodrive || 0) <= 0) return;
    SFX.click();
    completeDrivingJourney(true, true);
  };
  const btnCardLoot = document.getElementById('btnAutoLootCard');
  if (btnCardLoot) btnCardLoot.onclick = () => {
    if (!activeJourney || activeJourney.autoLoot) return;
    const r = useAutoLootCard(run);
    if (!r.ok) { showToast(r.msg); return; }
    SFX.click();
    activeJourney.autoLoot = true;
    renderer.setDriveState({ autoLoot: true });
    showToast(r.msg);
    renderDrivingPanel();
  };
  const btnArrive = document.getElementById('btnArriveInstant');
  if (btnArrive) {
    btnArrive.onclick = () => {
      SFX.click();
      completeDrivingJourney(true);
    };
  }
}

function renderMainTerminal() {
  const stats = computeVehicleStats(run, meta);
  const isPrep = run.phase === 'prep';
  // 子页面（选路、狩猎、商路、工作台、副本）以清单为主，CSS 据此把 3D 画面收矮
  document.body.dataset.sub = 'hub';

  // v9.0 实时公路行驶进行中 → 展示实时驾驶控制台（开到了才触发事件！）
  if (activeJourney) {
    renderDrivingPanel();
    return;
  }

  // 停车下车走动时打起来了：底部换成打架面板（和路上下车打怪同一个）
  if (wpInst && wpInst.isOnFoot() && wpInst.journey.encounter) {
    encUI().renderPanel();
    return;
  }

  // v5.0 多回合战术车战优先接管中控台！
  if (run.activeCombat) {
    renderCombatArena(stats);
    return;
  }

  // v10.0 极寒多层副本探索中接管中控台（多房间推进 + 情报捷径 + 携宝撤离！）
  if (run.activeDungeon && !run.activeDungeon.waitingCombat) {
    const ad = run.activeDungeon;
    const dng = findDungeonById(ad.dungeonId);
    const diff = DUNGEON_DIFFICULTIES.find((x) => x.tier === ad.tier) || DUNGEON_DIFFICULTIES[0];
    const room = dng?.rooms?.[ad.roomIdx];
    if (dng && room) {
      document.body.dataset.sub = 'dungeon-room'; // 副本内以文字和选项为主，3D 画面收矮
      const bagPills = Object.entries(ad.lootBag || {}).map(([k, v]) => `<span class="delta-pill gain">${k} <strong>+${v}</strong></span>`).join('');
      elTerminal.innerHTML = `
        <div class="event-card story-arc">
          <div class="loc-detail-hero dng-room-hero">
            <img src="${room.banner || dng.banner}" alt="${room.title}" />
            <div class="loc-detail-overlay">
              <div class="dng-room-tags">
                <span class="pick-tag" style="color:${diff.color};border-color:${diff.color}">${dng.short} · ${diff.badge}</span>
                <span class="dng-room-floor">第 <b>${ad.roomIdx + 1}</b>/${dng.rooms.length} 层</span>
              </div>
              <div class="dng-room-title">${room.title}</div>
            </div>
          </div>
          <div class="event-body">
            ${dng.envEffect ? `<div class="dng-env"><b>环境机制</b>${dng.envEffect}</div>` : ''}
            <div class="delta-group-label gain" style="margin-top:2px">战利品袋</div>
            ${bagPills ? `<div class="delta-grid" style="margin-bottom:10px">${bagPills}</div>` : '<div class="dng-bag-empty">空。清剿房间即可装袋，随时可以安全撤离。</div>'}
            <div class="event-text">${room.desc}</div>
            <div class="option-list">
              ${room.choices.map((ch, idx) => {
                const lackIntel = ch.reqIntel && !run.intel.has(ch.reqIntel);
                const lackFlag = ch.reqFlag && !run.worldFlags?.[ch.reqFlag];
                const lackUpgrade = ch.reqUpgrade && !run.installedUpgrades.includes(ch.reqUpgrade);
                const reqUpName = lackUpgrade ? (CHASSIS_UPGRADES.find((u) => u.id === ch.reqUpgrade)?.name || ch.reqUpgrade) : '';
                const lackFood = ch.costFood && run.food < ch.costFood;
                const lackFuel = ch.costFuel && run.fuel < ch.costFuel;
                const disabled = lackIntel || lackFlag || lackUpgrade || lackFood || lackFuel;
                return `
                  <button class="opt-btn" data-dng-choice="${idx}" ${disabled ? 'disabled' : ''}>
                    <span class="opt-main">${ch.label}</span>
                    <span class="opt-sub">
                      <span class="opt-tag">${ch.tag}</span>
                      ${lackIntel ? '<span class="opt-lack">缺少对应黑匣密码或情报</span>' : ''}
                      ${lackFlag ? '<span class="opt-lack">需先触发前置故事链</span>' : ''}
                      ${lackUpgrade ? `<span class="opt-lack">需先加装「${reqUpName}」</span>` : ''}
                      ${lackFood ? `<span class="opt-lack">口粮不足 ${ch.costFood} 天</span>` : ''}
                      ${lackFuel ? `<span class="opt-lack">柴油不足 ${ch.costFuel}L</span>` : ''}
                    </span>
                  </button>
                `;
              }).join('')}
              <button class="btn-secondary dng-extract" id="btnExtractDungeon">${icon('exit', 14)} 见好就收 · 携战利品撤离</button>
            </div>
            ${ad.logs?.length ? `<div class="radio-feed" style="margin-top:10px">${ad.logs.slice(0, 3).join('\n')}</div>` : ''}
          </div>
        </div>
      `;
      elTerminal.querySelectorAll('[data-dng-choice]').forEach((b) => {
        b.onclick = () => {
          const res = resolveDungeonRoom(run, meta, Number(b.dataset.dngChoice));
          if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
          SFX.engine(); haptic('medium'); elTerminal.scrollTop = 0; persistState(); render();
        };
      });
      const exBtn = document.getElementById('btnExtractDungeon');
      if (exBtn) {
        exBtn.onclick = () => {
          const res = extractDungeon(run, meta);
          if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
          SFX.click(); elTerminal.scrollTop = 0; persistState(); render();
        };
      }
      return;
    }
  }

  // v7.0 传奇车魂模组 3选1 构筑抽选（进入第8天 & 每次击破守关 Boss！）
  if (!run.pendingEvent && Array.isArray(run.pendingRelicChoices) && run.pendingRelicChoices.length > 0) {
    const picks = run.pendingRelicChoices
      .map((id) => ROGUELITE_RELICS.find((r) => r.id === id))
      .filter(Boolean);
    if (picks.length > 0) {
      elTerminal.innerHTML = `
        <div class="relic-draft-box">
          <div class="loc-detail-hero" style="height:96px">
            <img src="${SCENE_ASSETS.relicForge}" alt="传奇车魂模组库" />
            <div class="loc-detail-overlay" style="justify-content:flex-end">
              <div class="event-speaker">肉鸽构筑 · 传奇车魂模组 · 3 选 1</div>
              <h3 class="event-title" style="margin:0;font-size:15.5px">选择一件流派核心模组（已装 ${run.relics?.length || 0} 件）</h3>
            </div>
          </div>
          <div class="option-list">
            ${picks.map((r) => {
              const rm = RARITY_META[r.rarity] || RARITY_META.gold;
              return `
                <button class="relic-choice-card ${r.rarity}" data-pick-relic="${r.id}">
                  <div class="pick-head">
                    <span style="font-size:14px;font-weight:900;color:${rm.color}">${icon('bolt', 13)} ${r.name}</span>
                    <span class="pick-tag" style="background:${rm.bg};color:${rm.color}">${r.tag}</span>
                  </div>
                  <div style="font-size:12px;color:#e4e8ee;line-height:1.45">${r.desc}</div>
                </button>
              `;
            }).join('')}
          </div>
        </div>
      `;
      elTerminal.querySelectorAll('[data-pick-relic]').forEach((b) => {
        b.onclick = () => {
          const res = chooseRelic(run, meta, b.dataset.pickRelic);
          if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
          SFX.crateOpen('gold');
          haptic('heavy');
          showToast(`已装配【${res.relic.name}】！`);
          persistState();
          render();
        };
      });
      return;
    }
  }

  if (run.pendingEvent) {
    const ev = run.pendingEvent;
    const cardClass = ev.isStoryArc ? 'story-arc' : ev.isBoss ? 'boss' : ev.isMirror ? 'mirror' : ev.isWreck ? 'wreck' : '';
    const visibleChoices = ev.choices
      .map((c, idx) => ({ c, idx }))
      .filter(({ c }) => !c.onlyIfIntel || run.intel.has(c.onlyIfIntel));
    const hasCombat = visibleChoices.some(({ c }) => !!c.combatNeed);
    const evFaction = ev.faction || visibleChoices.find(({ c }) => c.faction)?.faction || null;
    const facDef = evFaction ? MONSTER_FACTIONS[evFaction] : null;
    const combatBombs = TACTICAL_ITEMS.filter((it) => !it.isInstant);

    const bombBeltHtml = hasCombat ? `
      <div class="tactical-belt">
        <div class="tactical-belt-title">
          <span>${icon('bomb', 12)} 战前战术弹药装填（点击装填后开火）</span>
          ${facDef ? `<span class="faction-badge" style="color:${facDef.color};background:${facDef.bg}">${icon(facDef.icon, 10)} ${facDef.name}</span>` : ''}
        </div>
        <div class="tactical-belt-grid">
          ${combatBombs.map((it) => {
            const qty = run.items?.[it.id] || 0;
            const armed = run.armedItemId === it.id;
            const rec = evFaction && it.counter === evFaction;
            return `
              <button class="bomb-btn ${armed ? 'armed' : ''} ${rec && qty > 0 ? 'recommended' : ''}" data-arm-item="${it.id}" ${qty <= 0 ? 'disabled' : ''}>
                <span>${icon(it.icon, 11)} ${it.name}${rec ? '(克制)' : ''}</span>
                <span style="font-family:var(--font-mono)">${armed ? '已装填' : `×${qty}`}</span>
              </button>
            `;
          }).join('')}
        </div>
      </div>
    ` : '';

    const hasAnyValidChoice = visibleChoices.some(({ c }) => {
      if (c.costCash && run.cash < c.costCash) return false;
      if (c.check && !c.check(run)) return false;
      return true;
    });

    elTerminal.innerHTML = `
      <div class="event-card ${cardClass}">
        ${ev.banner ? `<img class="event-banner" src="${ev.banner}" alt="${ev.title}" />` : ''}
        <div class="event-body">
          <div class="event-speaker">${ev.speaker}</div>
          <h3 class="event-title">${ev.title}</h3>
          <div class="event-text">${ev.text}</div>
          ${bombBeltHtml}
          <div class="option-list">
            ${visibleChoices.map(({ c, idx }) => {
              const lackCash = c.costCash && run.cash < c.costCash;
              const lackCond = c.check && !c.check(run);
              const disabled = lackCash || lackCond;
              let chanceHtml = '';
              let counterHtml = '';
              if (c.combatNeed) {
                const cFac = c.faction || evFaction;
                const cOpts = { isBoss: ev.isBoss, monsterId: ev.monsterId };
                const cInfo = getFactionCounterInfo(run, meta, cFac, cOpts);
                const scaledNeed = getScaledEnemyPower(run, c.combatNeed);
                if (c.tactical) {
                  const { chance: pct, armorLoss } = getTacticalChoicePreview(ev, c);
                  chanceHtml = `<span class="opt-chance ${pct < 55 ? 'risk' : ''}">胜算 ${pct}%（实战 ${cInfo.effectivePower} vs 敌 ${scaledNeed}）</span><span class="opt-chance ${armorLoss >= run.armor * 0.5 ? 'risk' : ''}">托管约掉甲 ${armorLoss}</span>`;
                } else {
                  const pct = getWinChancePreview(run, meta, c.combatNeed, cFac, cOpts);
                  chanceHtml = `<span class="opt-chance ${pct < 55 ? 'risk' : ''}">胜算 ${pct}%（实战 ${cInfo.effectivePower} vs 敌 ${scaledNeed}）</span>`;
                }
                if (cInfo.bonusPct > 0) {
                  counterHtml = `<span class="counter-pill">${icon('bolt', 10)} 弱点克制 +${cInfo.bonusPct}%</span>`;
                }
              }
              return `
                <button class="opt-btn" data-choice-idx="${idx}" ${disabled ? 'disabled' : ''}>
                  <span class="opt-main">${c.label}</span>
                  <span class="opt-sub">
                    ${c.tag ? `<span class="opt-tag">${c.tag}</span>` : ''}
                    ${counterHtml}
                    ${chanceHtml}
                    ${lackCash ? `<span style="color:#f3938d">现金不足 ¥${c.costCash.toLocaleString()}</span>` : ''}
                    ${lackCond ? `<span style="color:#f3938d">${c.failText}</span>` : ''}
                  </span>
                </button>
              `;
            }).join('')}
            ${!hasAnyValidChoice ? `
              <button class="opt-btn fallback-exit" id="btnDismissLockedEvent">
                <span class="opt-main">资源/资金不足 · 暂时撤离（免费保底退出）</span>
                <span class="opt-sub"><span class="opt-tag">防卡死安全撤离 · 无额外损耗</span></span>
              </button>
            ` : ''}
          </div>
        </div>
      </div>
    `;
    elTerminal.querySelectorAll('[data-arm-item]').forEach((b) => {
      b.onclick = () => {
        const res = armTacticalItem(run, b.dataset.armItem);
        if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
        SFX.click();
        showToast(res.msg);
        renderMainTerminal();
      };
    });
    const btnDismiss = document.getElementById('btnDismissLockedEvent');
    if (btnDismiss) {
      btnDismiss.onclick = () => {
        const res = dismissPendingEvent(run);
        if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
        SFX.click();
        elTerminal.scrollTop = 0;
        persistState();
        render();
      };
    }
    // 误点保护：事件卡片刚顶替掉原来的列表时，连点的第二下会落在选项上，前 450ms 内的点击一律忽略
    if (eventGuard.ev !== ev) { eventGuard.ev = ev; eventGuard.at = performance.now(); }
    elTerminal.querySelectorAll('[data-choice-idx]').forEach((b) => {
      b.onclick = () => {
        if (performance.now() - eventGuard.at < 450) return;
        const res = chooseEventOption(run, meta, Number(b.dataset.choiceIdx));
        if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
        SFX.click();
        haptic('light');
        if (Array.isArray(res.deltas) && res.deltas.length > 0) {
          const brief = res.deltas.slice(0, 3).map((d) => `${d.label} ${d.amountText}`).join(' · ');
          showToast(brief);
        }
        elTerminal.scrollTop = 0;
        persistState();
        render();
      };
    });
    return;
  }

  // v8.1 决策结果即时反馈卡片（明确展示获得了什么 / 失去了什么！）
  if (run.lastEventOutcome) {
    const out = run.lastEventOutcome;
    const gains = (out.deltas || []).filter((d) => d.kind === 'gain');
    const losses = (out.deltas || []).filter((d) => d.kind === 'loss');
    const infos = (out.deltas || []).filter((d) => d.kind === 'info');
    elTerminal.innerHTML = `
      <div class="outcome-card">
        <div class="outcome-hero">
          <img src="${out.banner || SCENE_ASSETS.prepGarage}" alt="${out.title}" />
          <div class="outcome-hero-overlay">
            <span class="outcome-badge">${icon('check', 12)} 结算</span>
            <div class="outcome-title">${out.title}</div>
          </div>
        </div>
        <div class="outcome-body">
          <div class="outcome-choice-quote">你的决定：${out.choiceLabel}</div>

          ${(out.deltas && out.deltas.length > 0) ? `
            <div class="delta-section">
              ${gains.length > 0 ? `
                <div class="delta-group-label gain">获得</div>
                <div class="delta-grid">
                  ${gains.map((d) => `<span class="delta-pill gain">${d.label} <strong>${d.amountText}</strong></span>`).join('')}
                </div>
              ` : ''}
              ${losses.length > 0 ? `
                <div class="delta-group-label loss">消耗 / 失去</div>
                <div class="delta-grid">
                  ${losses.map((d) => `<span class="delta-pill loss">${d.label} <strong>${d.amountText}</strong></span>`).join('')}
                </div>
              ` : ''}
              ${infos.length > 0 ? `
                <div class="delta-group-label info">状态与线索变动</div>
                <div class="delta-grid">
                  ${infos.map((d) => `<span class="delta-pill info">${d.label} <strong>${d.amountText}</strong></span>`).join('')}
                </div>
              ` : ''}
            </div>
          ` : `
            <div class="delta-grid">
              <span class="delta-pill info">无直接资源增减</span>
            </div>
          `}

          <div class="outcome-text">${out.text}</div>

          <button class="btn-ignite" id="btnAckOutcome">
            ${icon('check', 15)} 确认，继续
          </button>
        </div>
      </div>
    `;
    document.getElementById('btnAckOutcome').onclick = () => {
      SFX.click();
      clearEventOutcome(run);
      elTerminal.scrollTop = 0;
      persistState();
      render();
    };
    return;
  }

  if (isPrep) {
    renderPrepMarketsView();
  } else {
    renderHighwayCockpit(stats);
  }
}

// ==========================================
// v8.0 末日公路实景行动中控：2×2 大图行动大厅 → 点进各专注子场景（零堆砌、零翻页！）
// ==========================================
function renderHighwayCockpit(stats) {
  const huntLimit = getDailyHuntLimit(meta);
  const huntsLeft = run.huntDay === run.day ? Math.max(0, huntLimit - (run.huntsToday || 0)) : huntLimit;
  const evoSt = getEvolutionStatus(run, meta);
  const t3St = getT3Status(run, meta);
  const nanoQty = run.items?.it_nanokit || 0;
  const todayW = getWeatherDef(run.weatherId);
  const nextW = getWeatherDef(run.nextWeatherId);
  const myRelics = (run.relics || []).map((id) => ROGUELITE_RELICS.find((r) => r.id === id)).filter(Boolean);
  const bounties = (run.bounties || []).map((b) => {
    const def = RUN_BOUNTIES_DEF.find((d) => d.id === b.id);
    return def ? { ...def, progress: b.progress || 0, claimed: !!b.claimed } : null;
  }).filter(Boolean);
  const claimableB = bounties.find((b) => !b.claimed && b.progress >= b.target);
  const nextB = claimableB || bounties.find((b) => !b.claimed);

  document.body.dataset.sub = hwSubTab;
  // 公路主行动大厅（一屏清爽 2×2 实景大图行动卡！）
  if (hwSubTab === 'hub') {
    if (!Array.isArray(run.routeChoices) || run.routeChoices.length === 0) {
      run.routeChoices = generateRouteChoices(run, meta);
    }
    const bossSoon = run.routeChoices.some((n) => n.kind === 'boss');
    const isWorldMain = document.body.classList.contains('world-main');
    if (isWorldMain) {
      elTerminal.innerHTML = `
        <div class="wm-hub-dock">
          <div class="wm-hub-primary">
            <button class="quick-drive-bar" id="btnQuickDriveNow">
              <div class="qd-main">
                <div class="qd-title">${bossSoon ? '驶向警戒路段' : '发车前行'}</div>
                <div class="qd-sub">${run.routeChoices[0]?.title || '驶向未知前方'} · ${todayW.name}</div>
              </div>
              <span class="qd-go">${icon('cruise', 16)}</span>
            </button>
            <button class="wm-route-pill ${bossSoon ? 'alert' : ''}" data-hw-tab="drive">
              ${icon('map', 15)}
              <span>选路</span>
            </button>
          </div>

          <div class="wm-quick-strip">
            <button class="wm-qbtn" data-hw-tab="hunt">
              ${icon('hunt', 14)}<span>狩猎</span>${huntsLeft > 0 ? `<em>${huntsLeft}</em>` : ''}
            </button>
            <button class="wm-qbtn" data-hw-tab="shops">
              ${icon('cart', 14)}<span>商路</span>${todayW.shopDisc > 0 ? '<em class="hot">折</em>' : ''}
            </button>
            <button class="wm-qbtn" data-hw-tab="craft">
              ${icon('wrench', 14)}<span>整备</span>${nanoQty > 0 ? `<em>${nanoQty}</em>` : ''}
            </button>
            <button class="wm-qbtn" id="btnOpenDungeonHub">
              ${icon('vault', 14)}<span>遗迹</span>
            </button>
          </div>

          ${renderGlobalChatTickerHtml()}

          <div class="wm-hub-extra">
            ${evoSt.canEvolve || t3St.canUnlock ? `
              <button class="act-btn primary" id="btnQuickGotoEvolve" style="min-height:40px">
                <span class="act-title">${icon(t3St.canUnlock ? 'crown' : 'branch', 14)} ${t3St.canUnlock ? `材料已齐，可进化至 ${t3St.level + 1} 级` : '武装已齐，座驾可进化'}</span>
              </button>
            ` : ''}
            ${nextB ? `
              <div class="bounty-banner ${claimableB ? 'claimable' : ''}">
                <div class="list-card-info">
                  <div>${icon('trophy', 12)} 悬赏 · ${nextB.title} <span class="num">${nextB.progress}/${nextB.target}</span></div>
                  <div>奖励：${nextB.rewardText}</div>
                </div>
                ${claimableB ? `<button class="small-action-btn" id="btnClaimBounty" data-bounty-id="${claimableB.id}" style="color:var(--green-hi)">领奖</button>` : `<span class="pick-tag">进行中</span>`}
              </div>
            ` : ''}
            ${myRelics.length > 0 ? `
              <div class="relic-strip">
                ${myRelics.map((r) => `<span class="relic-chip" title="${r.desc}">${icon('bolt', 10)} ${r.name}</span>`).join('')}
              </div>
            ` : ''}
            <div class="weather-strip">
              <div class="weather-row">
                <span style="color:${todayW.color}"><span class="weather-dot" style="background:${todayW.color}"></span>今日 · ${todayW.name}</span>
                <span>明日 · ${nextW.name}</span>
              </div>
              <div style="font-size:11px;color:#a8b5c7;line-height:1.45">${todayW.desc}</div>
            </div>
            <div class="radio-feed">${run.lastResultText}</div>
          </div>
        </div>
      `;
    } else {
      elTerminal.innerHTML = `
      <button class="quick-drive-bar" id="btnQuickDriveNow">
        <div class="qd-main">
          <div class="qd-title">${icon('play', 14)} 发车 · ${run.routeChoices[0]?.title || '继续南下'}</div>
          <div class="qd-sub">巡航 ${stats.cruiseSpeedKmh} km/h · 前方约 ${run.routeChoices[0]?.kmDelta || 26} km 抵达据点</div>
        </div>
        <span class="qd-go">${icon('cruise', 16)}</span>
      </button>

      ${renderGlobalChatTickerHtml()}
      ${myRelics.length > 0 ? `
        <div class="relic-strip">
          ${myRelics.map((r) => `<span class="relic-chip" title="${r.desc}">${icon('bolt', 10)} ${r.name}</span>`).join('')}
        </div>
      ` : ''}

      ${nextB ? `
        <div class="bounty-banner ${claimableB ? 'claimable' : ''}">
          <div class="list-card-info">
            <div>${icon('trophy', 12)} 悬赏 · ${nextB.title} <span class="num">${nextB.progress}/${nextB.target}</span></div>
            <div>奖励：${nextB.rewardText}</div>
          </div>
          ${claimableB ? `<button class="small-action-btn" id="btnClaimBounty" data-bounty-id="${claimableB.id}" style="color:var(--green-hi)">领奖</button>` : `<span class="pick-tag">进行中</span>`}
        </div>
      ` : ''}

      <div class="weather-strip">
        <div class="weather-row">
          <span style="color:${todayW.color}"><span class="weather-dot" style="background:${todayW.color}"></span>今日 · ${todayW.name}</span>
          <span>明日 · ${nextW.name}</span>
        </div>
        <div style="font-size:10.5px;color:#c3cad4;line-height:1.35">${todayW.desc}</div>
      </div>

      ${evoSt.canEvolve || t3St.canUnlock ? `
        <button class="act-btn primary" id="btnQuickGotoEvolve" style="min-height:42px">
          <span class="act-title">${icon(t3St.canUnlock ? 'crown' : 'branch', 14)} ${t3St.canUnlock ? `材料已齐，可以进化到 ${t3St.level + 1} 级` : '武装已齐，可以进化到 2 级'}</span>
        </button>
      ` : ''}

      <div class="loc-action-grid">
        <button class="loc-action-card tall ${bossSoon ? 'highlight' : ''}" data-hw-tab="drive">
          <img class="loc-card-img" src="${bossSoon ? SCENE_ASSETS.monBoss : stats.zone.banner}" alt="选路推进" />
          <div class="loc-card-scrim">
            <div class="loc-card-top">
              <span class="loc-pill ${bossSoon ? 'alert' : ''}">${bossSoon ? '守关Boss' : `耗油 ${stats.fuelBurn}L`}</span>
              <span class="loc-pill">3选1路线</span>
            </div>
            <div>
              <div class="loc-card-title">${icon('map', 15)} 选路推进</div>
              <div class="loc-card-sub">${stats.zone.short}</div>
            </div>
          </div>
        </button>

        <button class="loc-action-card tall" data-hw-tab="hunt">
          <img class="loc-card-img" src="${SCENE_ASSETS.monMutant}" alt="荒野狩猎" />
          <div class="loc-card-scrim">
            <div class="loc-card-top">
              <span class="loc-pill ${huntsLeft > 0 ? '' : 'alert'}">余 ${huntsLeft}/${huntLimit} 次</span>
              <span class="loc-pill">回合车战</span>
            </div>
            <div>
              <div class="loc-card-title">${icon('hunt', 15)} 荒野狩猎</div>
              <div class="loc-card-sub">刷晶核/芯片/黄金 · 4系弱点</div>
            </div>
          </div>
        </button>

        <button class="loc-action-card tall" data-hw-tab="shops">
          <img class="loc-card-img" src="${SCENE_ASSETS.shopCaravan}" alt="废土商路" />
          <div class="loc-card-scrim">
            <div class="loc-card-top">
              <span class="loc-pill">5大商店</span>
              ${todayW.shopDisc > 0 ? '<span class="loc-pill alert">今日8折</span>' : ''}
            </div>
            <div>
              <div class="loc-card-title">${icon('cart', 15)} 废土商路</div>
              <div class="loc-card-sub">军火黑市 / 基因诊所 / 典当行</div>
            </div>
          </div>
        </button>

        <button class="loc-action-card tall" data-hw-tab="craft">
          <img class="loc-card-img" src="${SCENE_ASSETS.workbench}" alt="工作台与整备" />
          <div class="loc-card-scrim">
            <div class="loc-card-top">
              <span class="loc-pill">手搓弹药</span>
              ${nanoQty > 0 ? `<span class="loc-pill">贴片×${nanoQty}</span>` : ''}
            </div>
            <div>
              <div class="loc-card-title">${icon('wrench', 15)} 工作台整备</div>
              <div class="loc-card-sub">造炸弹 / 炼油 / 搜废墟 / 焊修</div>
            </div>
          </div>
        </button>
      </div>

      <button class="quick-drive-bar alt" id="btnOpenDungeonHub">
        <div class="qd-main">
          <div class="qd-title">${icon('vault', 14)} 极寒遗迹副本 · 55 座</div>
          <div class="qd-sub">普通 / 困难 / 炼狱 · 已首通 ${Object.keys(meta.dungeonClears || {}).filter((k) => k.startsWith('dng_')).length}/55 · 累计 ${meta.totalDungeonClears || 0} 次</div>
        </div>
        <span class="qd-go">${icon('cruise', 14)}</span>
      </button>

      <div class="radio-feed">${run.lastResultText}</div>
    `;
    }

    const btnChatTicker = document.getElementById('btnOpenGlobalChat');
    if (btnChatTicker) btnChatTicker.onclick = () => { SFX.click(); openGlobalChatModal(); };
    const btnDngHub = document.getElementById('btnOpenDungeonHub');
    if (btnDngHub) btnDngHub.onclick = () => { SFX.click(); hwSubTab = 'dungeon'; elTerminal.scrollTop = 0; renderTerminalTab(); };

    const btnQuickDrive = document.getElementById('btnQuickDriveNow');
    if (btnQuickDrive) {
      btnQuickDrive.onclick = () => startDrivingJourney(0);
    }
    elTerminal.querySelectorAll('[data-hw-tab]').forEach((b) => {
      b.onclick = () => { SFX.click(); hwSubTab = b.dataset.hwTab; elTerminal.scrollTop = 0; renderTerminalTab(); };
    });
    const qEvo = document.getElementById('btnQuickGotoEvolve');
    if (qEvo) qEvo.onclick = () => { SFX.click(); activeTab = 'train'; render(); };
    const btnClaimB = document.getElementById('btnClaimBounty');
    if (btnClaimB) {
      btnClaimB.onclick = () => {
        const res = claimRunBounty(run, meta, btnClaimB.dataset.bountyId);
        if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
        SFX.crateOpen('gold'); haptic('heavy'); showToast(res.msg); persistState(); render();
      };
    }
    return;
  }

  let bodyHtml = '';
  let heroImg = stats.zone.banner;
  let heroTitle = '前方岔路抉择';
  let heroSub = '三条未知前路 · 凭直觉与补给状态择道前行';

  if (hwSubTab === 'drive') {
    const curStance = DRIVING_STANCES.find((s) => s.id === run.stance) || DRIVING_STANCES[1];
    if (!Array.isArray(run.routeChoices) || run.routeChoices.length === 0) {
      run.routeChoices = generateRouteChoices(run, meta);
    }
    bodyHtml = `
      <div>
        <div class="section-label"><span>行车姿态（切换油耗与隐蔽）</span><span>${curStance.name}</span></div>
        <div class="stance-bar">
          ${DRIVING_STANCES.map((st) => `
            <button class="stance-btn ${run.stance === st.id ? 'active' : ''}" data-stance="${st.id}">
              ${icon(st.icon, 13)} ${st.name}
            </button>
          `).join('')}
        </div>
      </div>

      <div class="route-grid">
        ${run.routeChoices.map((node, idx) => {
          const estBurn = Math.max(2, Math.round(stats.fuelBurn * (node.fuelMult || 1)));
          const kindIcon = node.kind === 'boss' ? 'flame' : node.kind === 'hazard' ? 'hunt' : node.kind === 'signal' ? 'radar' : node.kind === 'oasis' ? 'shield' : node.kind === 'salvage' ? 'cargo' : 'truck';
          const thumb = node.banner || stats.zone.banner;
          return `
            <button class="route-card route-card-rich ${node.kind}" data-route-idx="${idx}">
              <img class="route-thumb" src="${thumb}" alt="${node.title}" />
              <div class="route-info">
                <div class="route-head">
                  <span class="route-title">${icon(kindIcon, 13)} ${node.title}</span>
                </div>
                <div><span class="route-tag">${node.tag}</span></div>
                <div class="route-desc">${node.desc}</div>
                <div class="route-foot">
                  <span>前方 ${Math.max(12, (node.kmDelta || 22) + (stats.speedBonus || 0))}km · 耗油 ${estBurn}L${stats.isOverloaded ? '(超载)' : ''}</span>
                  <span style="color:var(--amber-hi);font-weight:800">踩油门出发 →</span>
                </div>
              </div>
            </button>
          `;
        }).join('')}
      </div>
    `;
  } else if (hwSubTab === 'shops') {
    const shop = HIGHWAY_SHOPS.find((s) => s.id === activeHwShopId) || HIGHWAY_SHOPS[0];
    heroImg = shop.banner;
    heroTitle = shop.name;
    heroSub = shop.desc;
    const curLabels = { scrap: '废铁', goldLoot: '黄金', med: '药品', bioCrystals: '晶核', techChips: '芯片' };

    bodyHtml = `
      <div class="wallet-strip">
        <span class="wallet-pill">${icon('scrap', 11)} 废铁 ${run.scrap}</span>
        <span class="wallet-pill" style="color:#f5c773">${icon('gold', 11)} 黄金 ${run.goldLoot}</span>
        <span class="wallet-pill" style="color:#9be0b6">${icon('crystal', 11)} 晶核 ${run.bioCrystals || 0}</span>
        <span class="wallet-pill" style="color:#b4defa">${icon('chip', 11)} 芯片 ${run.techChips || 0}</span>
        <span class="wallet-pill">${icon('med', 11)} 药 ${run.med}</span>
      </div>

      <div class="market-grid-tabs">
        ${HIGHWAY_SHOPS.map((s) => `
          <button class="market-pill ${activeHwShopId === s.id ? 'active' : ''}" data-hw-shop="${s.id}">${s.short}</button>
        `).join('')}
      </div>

      <div class="option-list">
        ${shop.offers.map((o) => {
          const bought = o.oncePerRun && run.boughtShopOffers.includes(o.id);
          const finalCost = getHighwayOfferCost(run, meta, shop.id, o);
          const hasDisc = finalCost < o.cost;
          const have = Number(run[o.costType] || 0);
          const canBuy = !bought && have >= finalCost;
          return `
            <div class="list-card" style="${bought ? 'opacity:0.5' : ''}">
              <div class="list-card-info">
                <div class="list-card-title">${o.name} ${o.oncePerRun ? '<span class="pick-tag">限1次</span>' : ''} ${hasDisc ? '<span class="counter-pill">折扣生效</span>' : ''}</div>
                <div class="list-card-desc">${o.desc}</div>
              </div>
              <button class="small-action-btn" data-buy-hw-shop="${shop.id}" data-buy-hw-offer="${o.id}" ${!canBuy ? 'disabled' : ''}>
                ${bought ? '已购' : `${finalCost} ${curLabels[o.costType] || o.costType}`}
              </button>
            </div>
          `;
        }).join('')}
      </div>
    `;
  } else if (hwSubTab === 'craft') {
    heroImg = SCENE_ASSETS.workbench;
    heroTitle = '车载战术工作台与驻车整备';
    heroSub = '战地零耗时手搓克制炸弹与炼油 · 废墟搜刮 · 焊修车甲';
    const costLabels = { scrap: '废铁', techChips: '芯片', bioCrystals: '晶核' };
    bodyHtml = `
      <div class="action-grid">
        <button class="act-btn" id="btnScavenge" ${run.scavengedDay === run.day ? 'disabled' : ''}>
          <span class="act-title">${icon('radar', 13)} ${run.scavengedDay === run.day ? '今日已搜空' : '废墟搜打撤'}</span>
          <span class="act-sub">耗油 4L · 每天限 1 次</span>
        </button>
        <button class="act-btn" id="btnRepair" ${run.repairedDay === run.day ? 'disabled' : ''}>
          <span class="act-title">${icon('wrench', 13)} ${run.repairedDay === run.day ? '今日已整备' : '停车焊甲休整'}</span>
          <span class="act-sub">10废铁修甲 / 1药回士气</span>
        </button>
        ${nanoQty > 0 ? `
          <button class="act-btn" id="btnUseNano" style="grid-column:span 2;border-color:var(--green);background:rgba(92, 191, 134,0.12)">
            <span class="act-title" style="color:#9be0b6">${icon('armor', 13)} 使用军用纳米速修贴片（×${nanoQty}）</span>
            <span class="act-sub">瞬回 +90 车甲与 +15 士气</span>
          </button>
        ` : ''}
        <button class="act-btn ad-btn" id="btnRoadAirdrop" style="grid-column:span 2">
          <span class="act-title">${hasMonthCard() ? `${icon('crown', 13)} 月卡直领` : `${icon('play', 12)} 截获低空军用补给`}</span>
          <span class="act-sub">柴油 +24L · 废铁 +16 · 空投钥匙 +1</span>
        </button>
      </div>

      <div class="section-label"><span>${icon('wrench', 12)} 战地手搓配方</span><span>废铁 ${run.scrap} · 晶核 ${run.bioCrystals || 0} · 芯片 ${run.techChips || 0}</span></div>
      <div class="option-list">
        ${CRAFT_RECIPES.map((rec) => {
          const canCraft = Object.entries(rec.cost).every(([k, v]) => (run[k] || 0) >= v);
          const costStr = Object.entries(rec.cost).map(([k, v]) => `${v}${costLabels[k] || k}`).join('+');
          return `
            <div class="list-card">
              <div class="list-card-info">
                <div class="list-card-title">${rec.name}</div>
                <div class="list-card-desc">${rec.desc}</div>
              </div>
              <button class="small-action-btn" data-craft-id="${rec.id}" ${!canCraft ? 'disabled' : ''}>${costStr}</button>
            </div>
          `;
        }).join('')}
      </div>
    `;
  } else if (hwSubTab === 'dungeon') {
    const uniqueCleared = DUNGEONS_55.filter((d) => (meta.dungeonClears?.[d.id] || 0) > 0).length;
    const filteredDngs = selectedDungeonSector === 'all'
      ? DUNGEONS_55
      : DUNGEONS_55.filter((d) => d.sector === selectedDungeonSector);
    heroImg = SCENE_ASSETS.zoneBlood;
    heroTitle = `遗迹副本 · 已首通 ${uniqueCleared}/${DUNGEONS_55.length}`;
    heroSub = '6 大战区 × 3 阶难度 · 密码与剧情捷径 · 随时可携宝撤离';
    bodyHtml = `
      <div class="sub-tabs" style="margin-bottom:4px">
        ${DUNGEON_DIFFICULTIES.map((df) => `
          <button class="sub-tab-btn dng-tier ${selectedDungeonTier === df.tier ? 'active' : ''}" data-dng-tier="${df.tier}" style="--dc:${df.color}">
            ${df.badge}<em>奖励 ×${df.rewardMult}</em>
          </button>
        `).join('')}
      </div>
      <div class="cat-filter-bar" style="margin-bottom:4px">
        ${DUNGEON_SECTORS.map((sec) => `
          <button class="cat-pill ${selectedDungeonSector === sec.id ? 'active' : ''}" data-dng-sec="${sec.id}">${sec.label}</button>
        `).join('')}
      </div>
      <div class="option-list">
        ${filteredDngs.map((dng) => {
          const clearedTier = meta.dungeonClears?.[dng.id] || 0;
          const kmUnlocked = (run.km || 0) >= dng.zoneReq;
          const tierUnlocked = selectedDungeonTier <= Math.min(3, clearedTier + 1);
          const diff = DUNGEON_DIFFICULTIES.find((x) => x.tier === selectedDungeonTier) || DUNGEON_DIFFICULTIES[0];
          const recPow = Math.round(dng.recommendedPower * diff.powerMult);
          const canEnter = kmUnlocked && tierUnlocked && run.fuel >= dng.fuelEntry;
          return `
            <div class="list-card dng-row ${!kmUnlocked ? 'off' : ''}">
              <img class="list-thumb" src="${dng.banner}" alt="${dng.name}" loading="lazy" />
              <div class="list-card-info">
                <div class="list-card-title">
                  <span>${dng.name}</span>
                  <span class="pick-tag">${dng.rooms.length} 层 · 推荐战力 ${recPow}</span>
                  ${clearedTier > 0 ? `<span class="pick-tag" style="color:var(--green-hi)">已破 T${clearedTier}</span>` : ''}
                </div>
                ${dng.envEffect ? `<div class="list-card-desc" style="color:var(--violet)">${dng.envEffect}</div>` : ''}
                <div class="list-card-desc" style="color:var(--ice-hi)">${dng.storyLink}</div>
                <div class="list-card-desc">掉落：${dng.dropSummary}</div>
              </div>
              <button class="small-action-btn" data-enter-dng="${dng.id}" ${!canEnter ? 'disabled' : ''}>
                ${!kmUnlocked ? `${dng.zoneReq}km` : !tierUnlocked ? `需破T${selectedDungeonTier - 1}` : `突袭 ${dng.fuelEntry}L`}
              </button>
            </div>
          `;
        }).join('')}
      </div>
    `;
  } else {
    heroImg = SCENE_ASSETS.monMutant;
    heroTitle = `${stats.zone.short} · 荒野悬赏围猎`;
    heroSub = `今日剩余出击 ${huntsLeft}/${huntLimit} 次（每次耗 5L 油 · 进多回合车战）`;
    const mons = getZoneMonsters(run.km);
    bodyHtml = `
      <div class="option-list">
        ${mons.map((m) => {
          const fac = MONSTER_FACTIONS[m.faction];
          const mOpts = { isBoss: m.elite, monsterId: m.id };
          const cInfo = getFactionCounterInfo(run, meta, m.faction, mOpts);
          const scaledPow = getScaledEnemyPower(run, m.power);
          // 狩猎是多回合车战：用自动托管在存档副本上实打的胜率，同一状态下复用结果
          const { chance: pct, armorLoss } = getHuntWinChance(m);
          const mastery = getMonsterMasteryBonus(meta, m.id);
          const lootStr = [
            m.loot.bioCrystals ? `晶核+${m.loot.bioCrystals}` : '',
            m.loot.techChips ? `芯片+${m.loot.techChips}` : '',
            m.loot.goldLoot ? `黄金+${m.loot.goldLoot}` : '',
            m.loot.supplyKeys ? `钥匙+${m.loot.supplyKeys}` : '',
            m.loot.blackboxKeys ? `黑盒+${m.loot.blackboxKeys}` : '',
            m.loot.scrap ? `废铁+${m.loot.scrap}` : '',
          ].filter(Boolean).join(' / ');
          return `
            <div class="hunt-card ${m.elite ? 'elite' : ''}">
              <div class="hunt-top">
                <img class="hunt-thumb" src="${m.banner}" alt="${m.name}" />
                <div class="list-card-info">
                  <div class="list-card-title">
                    <span>${m.name}</span>
                    ${m.elite ? '<span class="pick-tag" style="background:rgba(229, 162, 62,0.2);color:#f5c773">精英</span>' : ''}
                    <span class="faction-badge" style="color:${fac.color};background:${fac.bg}">${icon(fac.icon, 10)} ${fac.name}</span>
                  </div>
                  <div class="list-card-desc">${m.trait}</div>
                  <div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:4px">
                    <span class="opt-tag">战力 ${scaledPow}</span>
                    <span class="opt-chance ${pct < 55 ? 'risk' : ''}">胜算 ${pct}%</span>
                    <span class="opt-chance ${armorLoss >= run.armor * 0.5 ? 'risk' : ''}" title="按「自动托管」打法估算；蓄力重击不打断会掉得更多">托管约掉甲 ${armorLoss}</span>
                    ${cInfo.bonusPct > 0 ? `<span class="counter-pill">克制 +${cInfo.bonusPct}%</span>` : ''}
                    ${mastery.label ? `<span class="pick-tag">${mastery.label}</span>` : ''}
                  </div>
                </div>
              </div>
              <div class="hunt-foot">
                <span>掉落：${lootStr}</span>
                <button class="small-action-btn" data-hunt-mon="${m.id}" ${huntsLeft <= 0 || run.fuel < 5 ? 'disabled' : ''}>
                  ${huntsLeft <= 0 ? '今日已满' : '出击 5L油'}
                </button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  elTerminal.innerHTML = `
    <div class="loc-detail-hero">
      <img src="${heroImg}" alt="${heroTitle}" />
      <div class="loc-detail-overlay">
        <button class="loc-back-btn" id="btnHwBackHub">${icon('back', 13)} 返回公路中控</button>
        <div>
          <div style="font-size:15px;font-weight:900;color:#fff">${heroTitle}</div>
          <div style="font-size:10.5px;color:#d3dbe6;margin-top:2px">${heroSub}</div>
        </div>
      </div>
    </div>
    ${bodyHtml}
  `;

  document.getElementById('btnHwBackHub').onclick = () => { SFX.click(); hwSubTab = 'hub'; elTerminal.scrollTop = 0; renderTerminalTab(); };

  if (hwSubTab === 'drive') {
    elTerminal.querySelectorAll('[data-stance]').forEach((b) => {
      b.onclick = () => { SFX.click(); setDrivingStance(run, b.dataset.stance); persistState(); render(); };
    });
    elTerminal.querySelectorAll('[data-route-idx]').forEach((b) => {
      b.onclick = () => {
        startDrivingJourney(Number(b.dataset.routeIdx));
      };
    });
  } else if (hwSubTab === 'shops') {
    elTerminal.querySelectorAll('[data-hw-shop]').forEach((b) => {
      b.onclick = () => { SFX.click(); activeHwShopId = b.dataset.hwShop; renderTerminalTab(); };
    });
    elTerminal.querySelectorAll('[data-buy-hw-offer]').forEach((b) => {
      b.onclick = () => {
        const res = buyHighwayShopOffer(run, meta, b.dataset.buyHwShop, b.dataset.buyHwOffer);
        if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
        SFX.crateOpen('gold'); haptic('medium'); showToast(res.msg); persistState(); render();
      };
    });
  } else if (hwSubTab === 'craft') {
    document.getElementById('btnScavenge').onclick = () => {
      const res = scavengeStop(run, meta);
      if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
      SFX.click(); showToast(res.msg); persistState(); render();
    };
    document.getElementById('btnRepair').onclick = () => {
      const res = campRepair(run, meta);
      if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
      SFX.weld(); renderer.triggerWeldSparks(); showToast(res.msg); persistState(); render();
    };
    const nanoBtn = document.getElementById('btnUseNano');
    if (nanoBtn) {
      nanoBtn.onclick = () => {
        const res = useNanoRepairKit(run, meta);
        if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
        SFX.crateOpen('gold'); renderer.triggerWeldSparks(); showToast(res.msg); persistState(); render();
      };
    }
    document.getElementById('btnRoadAirdrop').onclick = () => {
      triggerReward('截获低空军用补给（柴油+24L、废铁+16、空投钥匙+1）', () => {
        run.fuel += 24; run.scrap += 16; meta.supplyKeys += 1;
        run.lastResultText = '军用补给箱精准落点！柴油 +24L、废铁 +16、军用空投钥匙 +1。';
      });
    };
    elTerminal.querySelectorAll('[data-craft-id]').forEach((b) => {
      b.onclick = () => {
        const res = craftTacticalRecipe(run, meta, b.dataset.craftId);
        if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
        SFX.weld(); haptic('light'); showToast(res.msg); persistState(); render();
      };
    });
  } else if (hwSubTab === 'dungeon') {
    elTerminal.querySelectorAll('[data-dng-tier]').forEach((b) => {
      b.onclick = () => { SFX.click(); selectedDungeonTier = Number(b.dataset.dngTier); renderTerminalTab(); };
    });
    elTerminal.querySelectorAll('[data-dng-sec]').forEach((b) => {
      b.onclick = () => { SFX.click(); selectedDungeonSector = b.dataset.dngSec; renderTerminalTab(); };
    });
    elTerminal.querySelectorAll('[data-enter-dng]').forEach((b) => {
      b.onclick = () => {
        const res = enterDungeon(run, meta, b.dataset.enterDng, selectedDungeonTier);
        if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
        SFX.engine(); haptic('heavy'); hwSubTab = 'hub'; elTerminal.scrollTop = 0; persistState(); render();
      };
    });
  } else {
    elTerminal.querySelectorAll('[data-hunt-mon]').forEach((b) => {
      b.onclick = () => {
        const res = startMonsterHunt(run, meta, b.dataset.huntMon);
        if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
        SFX.engine(); haptic('medium'); persistState(); render();
      };
    });
  }
}

// ==========================================
// v8.0 第一幕：前七天实景大图行动地图（去超市/去医院/油站/汽修改装/4S提车/金融货运）
// ==========================================
function renderPrepMarketsView() {
  const disc = getShopDiscount(run, meta);
  const news = getPrepNews(run.hoursLeft);
  const ready = getPrepReadiness(run, meta);
  const flashDeal = getTodayFlashDeal(run);
  const flashCost = flashDeal ? Math.max(500, Math.round(flashDeal.cost * (1 - disc))) : 0;
  const hustleLeft = Math.max(0, 3 - (run.prepHustleCount || 0));
  const prepStats = computeVehicleStats(run, meta);
  const hustleEarn = Math.round(11500 + prepStats.maxCargo * 85 + (run.day || 1) * 1400);

  // 主行动地图视图（一屏 2×3 实景行动大图卡，清爽无堆砌！）
  if (!prepLocationId) {
    const locMeta = [
      { id: 'supermarket', title: '去超市',   ico: 'shop',     pill: news.priceMult > 1 ? `10-22h·${news.label}` : '耗时10-22h', sub: '真空牛肉 / 自热火锅 / 睡袋', img: SCENE_ASSETS.supermarket, alert: !ready.hasFood },
      { id: 'pharmacy',    title: '去医院',   ico: 'hospital', pill: '耗时10-18h', sub: '抗生素 / 冻伤膏 / 手术箱', img: SCENE_ASSETS.hospital, alert: false },
      { id: 'gas_hardware',title: '油站五金', ico: 'fuel',     pill: '耗时10-20h', sub: '负35号柴油 / 特种钢板', img: SCENE_ASSETS.gasStation, alert: !ready.hasFuel },
      { id: 'garage_mod',  title: '汽修改装', ico: 'wrench',   pill: '施工12-20h', sub: '装柴暖 / 雪地胎 / 防撞梁', img: SCENE_ASSETS.garageMod, alert: !ready.hasWarmth },
      { id: 'dealership',  title: '4S店提车', ico: 'truck',    pill: '提车18h', sub: '换购原厂车（真实扣款）', img: SCENE_ASSETS.dealership, alert: false },
      { id: 'bank',        title: '金融货运', ico: 'vault',    pill: flashDeal && !flashDeal.bought ? '今天有便宜货' : `急单16h（剩 ${hustleLeft} 次）`, sub: '急单赚钱 / 捡漏 / 套现信托', img: SCENE_ASSETS.freight, alert: flashDeal && !flashDeal.bought },
    ];

    // 全屏主界面（Fable 05 屏）：一块绿底指路牌写六个去处，点哪个去哪个；底下一个「上路」，按钮上写还缺什么
    const PLACE = { supermarket: '仓储超市', pharmacy: '医院药房', gas_hardware: '加油站五金', garage_mod: '汽修改装', dealership: '车行车市', bank: '金融货运' };
    const lack = [!ready.hasFood && '口粮不够 10 天，先去超市', !ready.hasFuel && '柴油不到 45 升，先去加油站', !ready.hasWarmth && '车上还没有柴暖，先去汽修厂', !ready.noOverload && '货舱超载了，卖掉或扔掉一些'].filter(Boolean);
    const firstTimePrep = !((meta.runs || 0) > 0) && !((meta.bestKm || 0) > 0) && !((meta.totalKm || 0) > 0);
    const arrowSvg = '<svg viewBox="0 0 46 18" aria-hidden="true"><path d="M0 0h6l7 9-7 9H0l7-9z"/><path d="M16 0h6l7 9-7 9h-6l7-9z"/><path d="M32 0h6l7 9-7 9h-6l7-9z"/></svg>';
    elTerminal.innerHTML = `
      <div class="pp">
        ${firstTimePrep ? `<p class="pp-tip">七天后断电、寒潮到来。这七天里把油、口粮、柴暖备齐，再点「上路」出发。每去一个地方都要花掉几个小时。</p>` : ''}
        <div class="pp-sign">
          <span class="pp-sign-h">城里还开着的地方<em>${[!ready.hasWarmth && '缺柴暖', !ready.hasFood && '缺口粮', !ready.hasFuel && '缺柴油', !ready.noOverload && '超载'].filter(Boolean).join('　') || '物资齐了'}</em></span>
          <div class="pp-grid">
            ${locMeta.map((loc) => `<button data-open-loc="${loc.id}" class="${loc.alert ? 'want' : ''}"><b>${PLACE[loc.id] || loc.title}</b><small>${loc.pill.replace(/h/g, ' 小时').replace('耗时', '').replace('施工', '施工 ').replace('提车', '提车 ').replace('急单', '急单 ')}</small></button>`).join('')}
          </div>
        </div>
        <div class="pp-row">
          <button class="wz-go" data-prep="skip_to_day8"><span><b>上路</b><small>${lack.length ? lack[0] : '东西备齐了，现在出发'}</small></span>${arrowSvg}</button>
        </div>
        <div class="pp-more">
          <button id="btnExtraPrep" class="wz-txt" ${run.adExtraPrepUsed ? 'disabled' : ''}>${run.adExtraPrepUsed ? '已多拿过 24 小时' : hasMonthCard() ? '月卡：多拿 24 小时' : '看广告多拿 24 小时'}</button>
          <span>上路时剩下的钱，三成存进开局资金</span>
        </div>
      </div>
    `;

    const btnPrepChat = document.getElementById('btnOpenGlobalChat');
    if (btnPrepChat) btnPrepChat.onclick = () => { SFX.click(); openGlobalChatModal(); };
    elTerminal.querySelectorAll('[data-open-loc]').forEach((b) => {
      b.onclick = () => { SFX.click(); prepLocationId = b.dataset.openLoc; elTerminal.scrollTop = 0; render(); };
    });
    document.getElementById('btnExtraPrep').onclick = () => {
      if (run.adExtraPrepUsed) return;
      triggerReward('额外争取 24 小时灾前筹备时间', () => { addExtraPrepHours(run); });
    };
    elTerminal.querySelector('[data-prep="skip_to_day8"]').onclick = () => {
      const res = doPrepAction(run, meta, 'skip_to_day8');
      if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
      SFX.blackout(); haptic('heavy'); renderer.triggerBlackout();
      prepLocationId = null;
      hwSubTab = 'hub';
      persistState();
      render();
    };
    return;
  }

  // 进入某具体实景地点行动页！
  const market = PREP_MARKETS.find((m) => m.id === prepLocationId) || PREP_MARKETS[0];
  const oldCar = getStarterCar(run.carId);
  const tradeIn = Math.round(getCarPrice(oldCar.id, run.originId, meta, 168) * 0.8);
  const origin = ORIGINS.find((o) => o.id === run.originId);
  const wbDisc = run.fingerId === 'workbench' ? 0.25 : 0;
  const vipDisc = run.fingerId === 'vip_blackcard' ? 0.2 : 0;

  let bodyHtml = '';
  if (market.isGarageMod) {
    const legalMods = CHASSIS_UPGRADES.filter((u) => u.phase === 'any');
    bodyHtml = `
      <div class="section-label">
        <span>和平合法施工车间（改装消耗真实小时！）</span>
        <span style="color:#f5c773">现金 ¥${run.cash.toLocaleString()}</span>
      </div>
      <div class="option-list">
        ${legalMods.map((u) => {
          const done = run.installedUpgrades.includes(u.id);
          const cashCost = Math.max(500, Math.round(u.prepCostCash * (1 - (origin?.carDiscount || 0)) * (1 - wbDisc - vipDisc)));
          const hrs = u.prepHours || 5;
          return `
            <div class="list-card" style="${done ? 'opacity:0.55;border-color:var(--green)' : ''}">
              <div class="list-card-info">
                <div class="list-card-title">${u.name} <span class="pick-tag">施工 ${hrs} 小时</span></div>
                <div class="list-card-desc">${u.desc}</div>
              </div>
              <button class="small-action-btn" data-prep-mod="${u.id}" ${done || run.cash < cashCost ? 'disabled' : ''}>
                ${done ? '已装' : `¥${cashCost.toLocaleString()}`}
              </button>
            </div>
          `;
        }).join('')}
      </div>
    `;
  } else if (market.isDealership) {
    const dealerCars = dealerFilterCat === 'all'
      ? VEHICLE_CATALOG
      : VEHICLE_CATALOG.filter((c) => c.category === dealerFilterCat);

    bodyHtml = `
      <div class="section-label">
        <span>旧车抵扣 ¥${tradeIn.toLocaleString()} · 提车耗时 18h</span>
        <span class="pick-wallet cash">余 ¥${run.cash.toLocaleString()}</span>
      </div>
      <div class="cat-filter-bar">
        ${VEHICLE_CATEGORIES.map((cat) => `
          <button class="cat-pill ${dealerFilterCat === cat.id ? 'active' : ''}" data-dealer-cat="${cat.id}">${cat.label}</button>
        `).join('')}
      </div>
      <div class="pick-list">
        ${dealerCars.map((c) => {
          const isCur = run.carId === c.id;
          const unlocked = isCarUnlocked(meta, c.id);
          const buyP = getCarPrice(c.id, run.originId, meta, run.hoursLeft);
          const net = Math.max(0, buyP - tradeIn);
          const canBuy = !isCur && unlocked && run.cash >= net;
          let side;
          if (!unlocked) {
            side = c.unlockType === 'shard'
              ? `<span class="pick-price dim"><b>${meta.carShards?.[c.id] || 0}/30</b>碎片</span>`
              : `<button class="btn-diamond-unlock" data-dealer-unlock="${c.id}"><span>${icon('diamond', 11)} ${c.diamondCost}</span><small>解锁</small></button>`;
          } else if (isCur) {
            side = '<span class="pick-state">当前座驾</span>';
          } else {
            side = `<button class="small-action-btn dealer-buy" data-buy-car="${c.id}" ${!canBuy ? 'disabled' : ''}>${canBuy ? `<b>-¥${net.toLocaleString()}</b><small>提车 18h</small>` : `<b>差 ¥${(net - run.cash).toLocaleString()}</b><small>钱不够</small>`}</button>`;
          }
          return `
            <div class="pick-row car static ${isCur ? 'selected' : ''} ${!unlocked ? 'locked' : ''}">
              <div class="pick-thumb"><img src="${c.stockImageUrl}" alt="${c.stockName}" loading="lazy" /></div>
              <div class="pick-main">
                <div class="pick-head">
                  <span class="pick-name">${!unlocked ? icon('lock', 11) + ' ' : ''}${c.shortName}</span>
                  <span class="pick-tag">${!unlocked ? '未解锁' : `货舱 ${c.maxCargo}`}</span>
                </div>
                <div class="pick-desc">${c.stockName}</div>
                <div class="pick-spec"><span>甲 ${c.maxArmor}</span><span>攻 ${c.baseAttack}</span><span>油耗 ${c.fuelBurn} 升</span><span>挂钩 ${c.maxTrailers}</span></div>
              </div>
              <div class="pick-side">${side}</div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  } else if (market.isBank) {
    bodyHtml = `
      ${flashDeal ? `
        <div class="flash-deal-card ${flashDeal.bought ? 'bought' : ''}">
          <div class="list-card-info">
            <div class="list-card-title"><span class="flash-tag">今日捡漏</span><span style="color:var(--amber-hi)">${String(flashDeal.title).replace(/^【[^】]*】\s*/, '')}</span></div>
            <div class="list-card-desc">${flashDeal.desc}</div>
            <div class="list-card-desc mono">耗时 ${flashDeal.hours} 小时</div>
          </div>
          <button class="small-action-btn" id="btnBuyFlashDeal" ${flashDeal.bought || run.cash < flashCost ? 'disabled' : ''}>
            ${flashDeal.bought ? '已抢光' : `¥${flashCost.toLocaleString()}`}
          </button>
        </div>
      ` : ''}

      <button class="act-btn ad-btn hustle-btn" id="btnPrepHustle" ${hustleLeft <= 0 || run.hoursLeft < 16 ? 'disabled' : ''}>
        <span class="act-title">${icon('cargo', 13)} 接急单包车货运 <b class="mono">+¥${hustleEarn.toLocaleString()}</b></span>
        <span class="act-sub">${hustleLeft > 0 ? `耗时 16h · 按当前货舱运力 ${prepStats.maxCargo} 计价 · 剩余 ${hustleLeft}/3 次` : '前七天急单额度已跑满'}</span>
      </button>

      <div class="option-list">
        ${CASH_OUT_OPTIONS.map((co) => {
          const used = run.usedCashOuts.includes(co.id);
          const gain = co.gain + (co.demoBonus && run.originId === 'demolition' ? co.demoBonus : 0);
          return `
            <div class="list-card" style="${used ? 'opacity:0.52' : ''}">
              <div class="list-card-info">
                <div class="list-card-title">${co.name} <span class="pick-tag">要 ${co.hours} 小时 · 只能 1 次</span></div>
                <div class="list-card-desc">${co.desc}</div>
              </div>
              <button class="small-action-btn" data-cashout-id="${co.id}" ${used ? 'disabled' : ''}>
                ${used ? '已套空' : `+¥${gain.toLocaleString()}`}
              </button>
            </div>
          `;
        }).join('')}
      </div>

      <div class="action-grid">
        <button class="act-btn" data-vault-dep="20000" ${run.cash < 20000 ? 'disabled' : ''}>
          <span class="act-title">${icon('vault', 13)} 存 ¥20,000 进信托</span>
          <span class="act-sub">本局结算后留给下一局买豪车</span>
        </button>
        <button class="act-btn" data-vault-dep="${run.cash}" ${run.cash <= 0 ? 'disabled' : ''}>
          <span class="act-title">${icon('gold', 13)} 全部现金存入信托</span>
          <span class="act-sub">托管 ¥${run.cash.toLocaleString()}</span>
        </button>
      </div>
    `;
  } else {
    const asc = getAscensionConfig(run.ascension || 0);
    bodyHtml = `
      <div class="news-ticker ${news.priceMult > 1 ? 'surge' : ''}">
        <div>${news.text}</div>
        <span class="news-badge">${news.label}</span>
      </div>
      <div class="option-list">
        ${market.items.map((item) => {
          const cost = Math.max(500, Math.round(item.cost * (1 - disc) * news.priceMult * asc.priceMult));
          const canBuy = run.cash >= cost;
          return `
            <div class="list-card">
              <div class="list-card-info">
                <div class="list-card-title">${item.name} <span class="pick-tag">要 ${item.hours} 小时</span></div>
                <div class="list-card-desc">${item.desc}</div>
              </div>
              <button class="small-action-btn" data-buy-market="${market.id}" data-buy-item="${item.id}" ${!canBuy ? 'disabled' : ''}>
                ¥${cost.toLocaleString()}
              </button>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  elTerminal.innerHTML = document.body.classList.contains('world-main') ? `
    <div class="pp-shop">
      <div class="pp-shop-h"><h3>${market.name}</h3><button class="wz-txt" id="btnPrepBackMap">离开</button></div>
      <p class="pp-shop-d">${market.badge.replace(/(\d+)h/g, '$1 小时')}　手头 <b>¥${run.cash.toLocaleString()}</b>　距断电 <b>${run.hoursLeft}</b> 小时</p>
      ${bodyHtml}
    </div>
  ` : `
    <div class="loc-detail-hero">
      <img src="${market.banner}" alt="${market.name}" />
      <div class="loc-detail-overlay">
        <button class="loc-back-btn" id="btnPrepBackMap">${icon('back', 13)} 返回都市地图</button>
        <div>
          <div style="font-size:15px;font-weight:900;color:#fff">${market.name} <span class="pick-tag">${market.badge}</span></div>
          <div style="font-size:10.5px;color:#d3dbe6;margin-top:2px">${market.desc}</div>
        </div>
      </div>
    </div>
    ${bodyHtml}
  `;

  document.getElementById('btnPrepBackMap').onclick = () => { SFX.click(); prepLocationId = null; elTerminal.scrollTop = 0; render(); };

  const btnFlash = document.getElementById('btnBuyFlashDeal');
  if (btnFlash) {
    btnFlash.onclick = () => {
      const res = buyPrepFlashDeal(run, meta);
      if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
      if (res.transitioned) { SFX.blackout(); haptic('heavy'); renderer.triggerBlackout(); prepLocationId = null; hwSubTab = 'hub'; }
      else { SFX.crateOpen('gold'); haptic('medium'); }
      showToast(res.msg); persistState(); render();
    };
  }
  const btnHustle = document.getElementById('btnPrepHustle');
  if (btnHustle) {
    btnHustle.onclick = () => {
      const res = doPrepHustle(run, meta);
      if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
      if (res.transitioned) { SFX.blackout(); haptic('heavy'); renderer.triggerBlackout(); prepLocationId = null; hwSubTab = 'hub'; }
      else { SFX.engine(); haptic('light'); }
      showToast(res.msg); persistState(); render();
    };
  }
  elTerminal.querySelectorAll('[data-prep-mod]').forEach((b) => {
    b.onclick = () => {
      const res = installChassisUpgrade(run, meta, b.dataset.prepMod);
      if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
      if (res.transitioned) { SFX.blackout(); haptic('heavy'); renderer.triggerBlackout(); prepLocationId = null; hwSubTab = 'hub'; }
      else { SFX.weld(); renderer.triggerWeldSparks(); }
      showToast(res.msg); persistState(); render();
    };
  });
  elTerminal.querySelectorAll('[data-dealer-cat]').forEach((b) => {
    b.onclick = () => { SFX.click(); dealerFilterCat = b.dataset.dealerCat; renderTerminalTab(); };
  });
  elTerminal.querySelectorAll('[data-dealer-unlock]').forEach((b) => {
    b.onclick = () => {
      const res = unlockCarWithDiamonds(meta, b.dataset.dealerUnlock);
      if (!res.ok) { SFX.warn(); showToast(res.msg); openDiamondModal(); return; }
      SFX.crateOpen('gold'); haptic('medium'); showToast(res.msg); saveJson(META_KEY, meta); updateTopBar(); renderTerminalTab();
    };
  });
  elTerminal.querySelectorAll('[data-buy-item]').forEach((b) => {
    b.onclick = () => {
      const res = buyPrepMarketItem(run, meta, b.dataset.buyMarket, b.dataset.buyItem);
      if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
      if (res.transitioned) { SFX.blackout(); haptic('heavy'); renderer.triggerBlackout(); prepLocationId = null; hwSubTab = 'hub'; }
      else SFX.click();
      showToast(res.msg); persistState(); render();
    };
  });
  elTerminal.querySelectorAll('[data-buy-car]').forEach((b) => {
    b.onclick = () => {
      const res = buyOrUpgradeVehicle(run, meta, b.dataset.buyCar);
      if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
      if (res.transitioned) { SFX.blackout(); haptic('heavy'); renderer.triggerBlackout(); prepLocationId = null; hwSubTab = 'hub'; }
      else { SFX.engine(); haptic('heavy'); renderer.triggerWeldSparks(); }
      showToast(res.msg); persistState(); render();
    };
  });
  elTerminal.querySelectorAll('[data-cashout-id]').forEach((b) => {
    b.onclick = () => {
      const res = executeCashOut(run, meta, b.dataset.cashoutId);
      if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
      if (res.transitioned) { SFX.blackout(); haptic('heavy'); renderer.triggerBlackout(); prepLocationId = null; hwSubTab = 'hub'; }
      else SFX.crateOpen('gold');
      showToast(res.msg); persistState(); render();
    };
  });
  elTerminal.querySelectorAll('[data-vault-dep]').forEach((b) => {
    b.onclick = () => {
      const res = depositCashToVault(run, meta, Number(b.dataset.vaultDep));
      if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
      SFX.crateOpen('gold'); showToast(res.msg); persistState(); render();
    };
  });
}

// ---------- 九级进化路线：已走过的一条线 + 眼前这一个二选一 ----------
const EVO_PART_NAME = {
  turret: '车顶机枪塔', rail_cannon: '电磁炮管', flamethrower: '喷火阵列', searchlight: '探照灯架', solar: '太阳能板',
  emp_shield: '力场发生器', nitro: '氮气罐', heater: '锅炉烟囱', plow: '破冰撞角', bumper: '钉刺护杠', armor_plate: '侧装甲板', reactive_armor: '反应装甲块',
};
let evoPreviewIdx = null;
function renderEvoRoute(car, evoSt, isPrep) {
  const ev = evoState(run);
  const st = getEvoNextStatus(run, meta);
  const lv = ev.level;
  const branch = run.evolved ? car.branches?.[ev.branchIdx] : null;
  // 九站：1 级原厂、2 级分支、3 级起每级的节点名
  const names = [car.shortName, branch?.name || ''];
  for (let i = 1; i <= ev.path.length; i++) names.push(getVehicleDisplay({ ...run, evoPath: ev.path.slice(0, i), t3Unlocked: true }).shortName);
  const rail = Array.from({ length: EVO_MAX_LEVEL }, (_, i) => {
    const L = i + 1;
    const cls = L < lv ? 'done' : L === lv ? 'now' : L === lv + 1 ? 'next' : 'far';
    return `<li class="${cls}"><i>${L}</i><span>${L <= lv ? names[i] : L === lv + 1 ? '二选一' : ''}</span></li>`;
  }).join('');
  const nowEff = lv >= 3 ? describeEffect(computeVehicleStats(run, meta).evo || {}) : [];
  let next = '';
  const optHtml = (o) => `
    <div class="evo-opt ${evoPreviewIdx === o.idx ? 'pv' : ''}" data-evo-pv="${o.idx}">
      <div class="eo-dir">${o.dir}</div>
      <div class="eo-name">${o.name}</div>
      <div class="eo-desc">${o.desc}</div>
      ${o.eff.length ? `<ul class="eo-eff">${o.eff.map((x) => `<li>${x}</li>`).join('')}</ul>` : ''}
      ${o.after ? `<div class="eo-line">再往后　${o.after}</div>` : ''}
      <button class="eo-go" data-evo-go="${o.idx}" ${o.can ? '' : 'disabled'}>${o.btn}</button>
    </div>`;
  if (!run.evolved) {
    // 1 → 2 级：两条手写分支
    const opts = (car.branches || []).map((br, idx) => {
      const kids = evoChildren(car, idx, []) || [];
      return {
        idx, dir: br.tag, name: br.name, desc: br.desc, eff: [],
        part: '', after: kids.map((k) => evoDirection(k)?.name).join(' 或 '),
        can: evoSt.canEvolve, btn: isPrep ? '第 8 天后开放' : evoSt.canEvolve ? `走这条路　-${evoSt.scrapNeed} 废铁` : `需 ${evoSt.milNeed} 件武装改装 + ${evoSt.scrapNeed} 废铁`,
      };
    });
    next = `
      <div class="evo-next-head"><span>升到 2 级　二选一</span><span>武装改装 ${evoSt.milInstalled}/${evoSt.milNeed}　废铁 ${run.scrap}/${evoSt.scrapNeed}</span></div>
      <div class="evo-choices">${opts.map(optHtml).join('')}</div>`;
  } else if (st.maxed) {
    next = `<div class="evo-maxed">已经进化到 9 级。这台车在这一局走完了自己的路，换一条路要等下一局。</div>`;
  } else {
    const base = evoBaseDelta(car, lv);
    const opts = st.children.map((c) => {
      const d = evoDirection(c.dir);
      const grand = evoChildren(car, ev.branchIdx, [...ev.path, c.idx]);
      return {
        idx: c.idx, dir: d.name, name: c.name, desc: d.desc,
        eff: describeEffect(evoChoiceDelta(car, ev.dirs, c.dir)).slice(0, 5),
        part: EVO_PART_NAME[d.part] || '', after: grand ? grand.map((k) => evoDirection(k)?.name).join(' 或 ') : '这是最后一级',
        can: st.canAdvance, btn: st.canAdvance ? '走这条路' : isPrep ? '第 8 天后开放' : `还差 ${st.lack[0]}`,
      };
    });
    next = `
      <div class="evo-next-head"><span>升到 ${st.nextLevel} 级　二选一</span><span>废铁 ${run.scrap}/${st.scrapNeed}${st.chipNeed ? `　芯片 ${run.techChips || 0}/${st.chipNeed}` : ''}${st.crystalNeed ? `　晶核 ${run.bioCrystals || 0}/${st.crystalNeed}` : ''}${st.kmNeed && !st.kmOk ? `　开到 ${st.kmNeed} 公里（现在 ${run.km}）` : ''}</span></div>
      <div class="evo-base">两条路都有：底盘加固　车甲 +${base.maxArmor}　战力 +${base.attack}</div>
      <div class="evo-choices">${opts.map(optHtml).join('')}</div>
`;
  }
  return `
    <div class="evo-route">
      <div class="evo-head"><span>进化路线</span><span class="evo-lv"><b>${lv}</b> / ${EVO_MAX_LEVEL} 级</span></div>
      <ol class="evo-rail">${rail}</ol>
      ${nowEff.length ? `<div class="evo-now">${nowEff.join('　')}</div>` : ''}
      ${next}
      ${hasInterior(run) ? '<button id="btnEnterCabin" class="small-action-btn ice" style="width:100%;margin-top:8px">进入车厢</button>' : ''}
    </div>`;
}
function bindEvoRoute() {
  elTerminal.querySelectorAll('[data-evo-pv]').forEach((el) => {
    el.addEventListener('click', (ev) => {
      if (ev.target.closest('[data-evo-go]')) return;
      const idx = Number(el.dataset.evoPv);
      evoPreviewIdx = evoPreviewIdx === idx ? null : idx;
      elTerminal.querySelectorAll('[data-evo-pv]').forEach((x) => x.classList.toggle('pv', Number(x.dataset.evoPv) === evoPreviewIdx));
      SFX.click();
    });
  });
  elTerminal.querySelectorAll('[data-evo-go]').forEach((b) => {
    b.onclick = () => {
      const idx = Number(b.dataset.evoGo);
      const res = !run.evolved
        ? evolveVehicle(run, meta, getStarterCar(run.carId).branches[idx].id)
        : advanceEvolution(run, meta, idx);
      if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
      SFX.crateOpen('red');
      haptic('heavy');
      renderer.triggerWeldSparks();
      evoPreviewIdx = null;
      showToast(!run.evolved || res.branch ? `进化到 2 级：【${res.branch?.name}】` : res.msg);
      persistState();
      render();
    };
  });
}

// ==========================================
// Tab 2：3 阶专属分支进化树（T1→T2双路线→T3终极核心）· 14大改装 · 8车厢编组
// ==========================================
function renderTrainAssembly() {
  const stats = computeVehicleStats(run, meta);
  const car = getStarterCar(run.carId);
  const disp = getVehicleDisplay(run);
  const evoSt = getEvolutionStatus(run, meta);
  const t3St = getT3Status(run, meta);
  const isPrep = run.phase === 'prep';
  const emptySlots = Math.max(0, stats.maxTrailers - run.trailers.length);

  const origin = ORIGINS.find((o) => o.id === run.originId);
  const wbDiscount = run.fingerId === 'workbench' ? ([0, 0.25, 0.3, 0.35, 0.35, 0.4][run.fingerLevel] || 0.25) : 0;
  const zhouDisc = run.crew.some((c) => c.id === 'zhou') ? 0.1 : 0;
  const trailerWbDisc = run.fingerId === 'workbench' ? 0.25 : 0;

  const legalMods = CHASSIS_UPGRADES.filter((u) => u.phase === 'any');
  const militaryMods = CHASSIS_UPGRADES.filter((u) => u.phase === 'highway');

  const renderModCard = (up) => {
    const done = run.installedUpgrades.includes(up.id);
    const rm = RARITY_META[up.rarity];
    const lockedInPrep = isPrep && up.phase === 'highway';
    const prepCost = Math.round(up.prepCostCash * (1 - (origin?.carDiscount || 0)) * (1 - wbDiscount - zhouDisc));
    const hwCost = Math.max(6, Math.round(up.scrapCost * (1 - wbDiscount - zhouDisc)));
    const prepHours = up.prepHours || 12;
    const costText = isPrep ? `¥${prepCost.toLocaleString()} · ${prepHours}h` : `${hwCost}废铁`;
    const counterTags = (up.counterFactions || []).map((fid) => {
      const f = MONSTER_FACTIONS[fid];
      return f ? `<span class="faction-badge" style="color:${f.color};background:${f.bg}">克${f.name.slice(0, 3)}</span>` : '';
    }).join('');

    return `
      <div class="list-card" style="${lockedInPrep ? 'opacity:0.56' : ''}">
        <div class="list-card-info">
          <div class="list-card-title">
            <span style="color:${rm.color}">${up.name}</span>
            ${counterTags}
            ${done ? '<span class="pick-tag" style="background:rgba(92, 191, 134,0.18);color:#9be0b6">已装</span>' : isPrep && !lockedInPrep ? `<span class="pick-tag">施工 ${prepHours} 小时</span>` : ''}
            ${lockedInPrep ? '<span class="locked-tag">和平禁装</span>' : ''}
          </div>
          <div class="list-card-desc">${up.desc}</div>
        </div>
        <button class="small-action-btn" data-up-id="${up.id}" ${done || lockedInPrep ? 'disabled' : ''}>
          ${done ? '已装' : lockedInPrep ? '第8天解锁' : `${isPrep ? '加装' : '焊装'} · ${costText}`}
        </button>
      </div>
    `;
  };

  elTerminal.innerHTML = `
    ${renderEvoRoute(car, evoSt, isPrep)}
    <div class="section-label">
      <span>列车编组 · 相邻车厢触发羁绊</span>
      <span>${isPrep ? '第8天末日后可挂接' : `${run.trailers.length}/${stats.maxTrailers} 节`}</span>
    </div>
    <div class="train-strip">
      ${Array.from({ length: emptySlots }).map(() => `
        <div class="train-slot empty">
          <div class="train-slot-name">空挂钩</div>
          <div class="train-slot-sub">${isPrep ? '末日解锁' : '下方挂接车厢'}</div>
        </div>
      `).join('')}
      ${[...run.trailers].reverse().map((trId, revIdx) => {
        const realIdx = run.trailers.length - 1 - revIdx;
        const tr = TRAILER_CATALOG.find((t) => t.id === trId);
        const star = meta.trailerBlueprints[trId] || 1;
        return `
          <div class="train-slot" style="--tc:${tr.color}">
            <img class="train-slot-img" src="${tr.imageUrl}" alt="${tr.short}" />
            <div class="train-slot-body">
              <div class="train-slot-name">${tr.short}</div>
              <div class="train-slot-sub star">${'★'.repeat(Math.min(5, star))}<span>${star} 星</span></div>
              <div class="train-move-row">
                <button class="move-btn" data-move-idx="${realIdx}" data-move-dir="1" ${realIdx === run.trailers.length - 1 ? 'disabled' : ''}>左移</button>
                <button class="move-btn" data-move-idx="${realIdx}" data-move-dir="-1" ${realIdx === 0 ? 'disabled' : ''}>右移</button>
              </div>
            </div>
          </div>
        `;
      }).join('')}
      <div class="train-slot head">
        <img class="train-slot-img" src="${disp.imageUrl}" alt="${disp.shortName}" />
        <div class="train-slot-body">
          <div class="train-slot-name">${disp.tierLabel}</div>
          <div class="train-slot-sub">${disp.shortName}</div>
        </div>
      </div>
    </div>

    <div class="synergy-banner">
      ${stats.activeSynergies.length > 0
        ? stats.activeSynergies.map((s) => `<div style="color:${s.color};font-weight:800">${icon('bolt', 12)} 羁绊激活【${s.name}】：${s.desc}</div>`).join('')
        : `<div style="color:var(--text-dim)">相邻羁绊组合：<strong>温室车+医疗舱</strong>（生机循环）、<strong>熔炉车+炮塔车</strong>（无限弹链）、<strong>核电舱+轨道炮</strong>（高压超频）、<strong>酒馆车+兵营车</strong>（死忠铁卫）。</div>`
      }
    </div>

    <div class="section-label" style="margin-top:3px"><span>和平合法民用改装（前7天可装 · 5件）</span><span>${isPrep ? '汽修厂花现金' : '公路花废铁'}</span></div>
    ${legalMods.map(renderModCard).join('')}

    <div class="section-label" style="margin-top:4px"><span>末日武装黑科技（第8天后解锁 · 9件含四系克制）</span><span>${isPrep ? '和平年代禁装' : '满2件可分支进化'}</span></div>
    ${militaryMods.map(renderModCard).join('')}

    <div class="section-label" style="margin-top:4px"><span>拖挂功能车厢蓝图库（8种实绘）</span><span>${isPrep ? '第8天末日解锁挂接' : '撬空投箱抽取升星'}</span></div>
    ${TRAILER_CATALOG.map((tr) => {
      const star = meta.trailerBlueprints[tr.id] || 0;
      const attached = run.trailers.includes(tr.id);
      const rm = RARITY_META[tr.rarity];
      const pairedSyn = TRAILER_SYNERGIES.find((s) => s.pair.includes(tr.id));
      const trScrap = Math.max(10, Math.round(tr.buildScrap * (1 - trailerWbDisc)));
      return `
        <div class="list-card" style="${star === 0 || isPrep ? 'opacity:0.6' : ''}">
          <img class="list-thumb" src="${tr.imageUrl}" alt="${tr.name}" />
          <div class="list-card-info">
            <div class="list-card-title">
              <span style="color:${rm.color}">${tr.name}</span>
              <span class="pick-tag" style="background:${rm.bg};color:${rm.color}">${star > 0 ? `${star}星` : '未解锁'}</span>
              ${isPrep ? '<span class="locked-tag">第8天解锁</span>' : ''}
            </div>
            <div class="list-card-desc">${tr.desc}${pairedSyn ? ` ｜ 羁绊：【${pairedSyn.name}】` : ''}</div>
          </div>
          ${star > 0
            ? `<button class="small-action-btn" data-attach-tr="${tr.id}" ${attached || isPrep ? 'disabled' : ''}>${attached ? '已挂' : isPrep ? '末日解锁' : `挂接 ${trScrap}铁`}</button>`
            : `<button class="small-action-btn ice" data-goto-gacha="1">去撬箱</button>`
          }
        </div>
      `;
    }).join('')}
  `;

  const btnEnterCabin = elTerminal.querySelector('#btnEnterCabin');
  if (btnEnterCabin) btnEnterCabin.onclick = openCabin;
  bindEvoRoute();
  elTerminal.querySelectorAll('[data-up-id]').forEach((b) => {
    b.onclick = () => {
      const res = installChassisUpgrade(run, meta, b.dataset.upId);
      if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
      if (res.transitioned) { SFX.blackout(); haptic('heavy'); renderer.triggerBlackout(); prepLocationId = null; hwSubTab = 'hub'; }
      else { SFX.weld(); haptic('medium'); renderer.triggerWeldSparks(); }
      showToast(res.msg); persistState(); render();
    };
  });
  elTerminal.querySelectorAll('[data-attach-tr]').forEach((b) => {
    b.onclick = () => {
      const res = attachTrailer(run, meta, b.dataset.attachTr);
      if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
      SFX.weld(); haptic('heavy'); renderer.triggerWeldSparks(); showToast(res.msg); persistState(); render();
    };
  });
  elTerminal.querySelectorAll('[data-move-idx]').forEach((b) => {
    b.onclick = () => { SFX.click(); moveTrailerOrder(run, meta, Number(b.dataset.moveIdx), Number(b.dataset.moveDir)); persistState(); render(); };
  });
  elTerminal.querySelectorAll('[data-goto-gacha]').forEach((b) => {
    b.onclick = () => { SFX.click(); activeTab = 'gacha'; render(); };
  });
}

// ==========================================
// Tab 3：车组专家 · 榜单战令 · 恩怨清算
// ==========================================
function renderSocialAndRank() {
  const stats = computeVehicleStats(run, meta);

  let content = '';
  if (socialSubTab === 'chronicle') {
    const chr = getWorldChronicleState(run, meta);
    content = `
      ${renderGlobalChatTickerHtml()}
      <div class="section-label"><span>极寒大世界编年史（已解锁 ${chr.unlockedCount}/${chr.totalCount} 纪元）</span><span>当前：${chr.currentChapter.tempTag}</span></div>
      ${chr.chapters.map((ch) => `
        <div class="list-card" style="${ch.isCurrent ? 'border-color:rgba(229, 162, 62,0.65);background:rgba(229, 162, 62,0.08)' : !ch.unlocked ? 'opacity:0.52' : ''}">
          <img class="list-thumb" src="${ch.banner}" alt="${ch.title}" />
          <div class="list-card-info">
            <div class="list-card-title">
              <span style="color:${ch.isCurrent ? '#f5c773' : '#fff'}">${ch.era}</span>
              <span class="pick-tag">${ch.isCurrent ? '当前阶段' : ch.unlocked ? '已历经' : `第${ch.minDay}天`}</span>
            </div>
            <div style="font-size:12px;font-weight:800;color:#b4defa;margin:2px 0">${ch.title}</div>
            <div class="list-card-desc">${ch.unlocked ? ch.broadcast : '继续推进天数与里程，解锁此纪元绝密世界档案。'}</div>
            ${ch.unlocked ? `<div class="list-card-desc" style="color:#c3cad4;margin-top:3px;border-left:2px solid #79c4f2;padding-left:6px">${ch.secretArchive}</div>` : ''}
          </div>
        </div>
      `).join('')}

      <div class="section-label" style="margin-top:4px"><span>12 条跨阶段联通故事链（共 ${TOTAL_SAGA_CHAPTERS} 幕连贯剧情）</span></div>
      ${STORY_ARCS_12_META.map((arc) => {
        const cur = run.arcProgress?.[arc.id] || 0;
        const done = cur >= arc.stages;
        return `
          <div class="list-card" style="${done ? 'border-color:rgba(92, 191, 134,0.55)' : ''}">
            <div class="list-card-info">
              <div class="list-card-title">
                <span style="color:${done ? '#9be0b6' : '#f5c773'}">${arc.name}</span>
                <span class="pick-tag">${cur}/${arc.stages} 幕</span>
              </div>
              <div class="list-card-desc">${arc.desc}</div>
            </div>
          </div>
        `;
      }).join('')}
    `;
  } else if (socialSubTab === 'npc') {
    const npcList = [
      ...ALL_WORLD_NPCS.map((l) => ({ id: l.id, name: l.name, sub: l.role, portrait: l.portrait })),
      ...run.crew.map((c) => {
        const def = CREW_CATALOG.find((x) => x.id === c.id);
        return { id: c.id, name: c.name, sub: `车组·${c.role}`, portrait: def?.portrait || SCENE_ASSETS.prepGarage };
      }),
    ];
    if (!npcList.some((x) => x.id === activeNpcId)) activeNpcId = npcList[0].id;
    const conv = getNpcConversation(run, meta, activeNpcId);
    content = `
      <div class="section-label"><span>联络对象 · 可自由对话</span><span>${npcList.length} 人在线</span></div>
      <div class="cat-filter-bar">
        ${npcList.map((n) => `
          <button class="cat-pill ${activeNpcId === n.id ? 'active' : ''}" data-pick-npc="${n.id}">${n.name}</button>
        `).join('')}
      </div>
      ${conv ? `
        <div class="event-card npc-chat-card" style="margin-top:4px">
          <div class="event-body">
            <div class="npc-head">
              <img class="crew-avatar" src="${conv.portrait}" alt="${conv.name}" />
              <div>
                <div class="npc-name">${conv.name} <span class="pick-tag">${conv.badge}</span></div>
                <div class="npc-role">${conv.role}</div>
              </div>
            </div>
            <div class="outcome-choice-quote npc-greet">${conv.greeting}</div>

            ${conv.chatLog?.length > 0 ? `
              <div class="npc-chat-history" id="npcChatHistory">
                ${conv.chatLog.map((m) => `
                  <div class="chat-bubble ${m.isPlayer ? 'me' : ''}">
                    <div class="chat-bubble-head"><span class="chat-sender">${m.sender}</span><span class="chat-time">${m.timeTag || ''}</span></div>
                    <div class="chat-bubble-text">${m.text}</div>
                  </div>
                `).join('')}
              </div>
            ` : ''}

            <div class="mention-chips">
              ${['推荐打哪个副本？', '我油不够了怎么办', '评价下我现在这台车', '最近发生了什么大事？', '绝密密码有哪些线索', '谢谢你一直帮我！'].map((q) => `
                <button class="mention-chip" data-quick-nchat="${q}">${q}</button>
              `).join('')}
            </div>

            <div class="chat-input-row">
              <input id="inputNpcChat" class="chat-input" type="text" maxlength="120" placeholder="想对 ${conv.name} 说的话" />
              <button id="btnSendNpcChat" class="chat-send-btn">对话</button>
            </div>

            <div class="option-list" style="margin-top:6px">
              ${conv.topics.map((tp) => `
                <button class="opt-btn" data-npc-topic="${tp.id}" ${tp.done || tp.reqFail ? 'disabled' : ''}>
                  <span class="opt-main">${tp.label}</span>
                  <span class="opt-sub">
                    ${tp.done ? '<span class="opt-tag" style="color:var(--green-hi)">本局已深聊</span>' : tp.reqFail ? `<span style="color:var(--red-hi)">${tp.reqFail}</span>` : '<span class="opt-tag">专属话题 · 领情报或补给</span>'}
                  </span>
                </button>
              `).join('')}
            </div>
          </div>
        </div>
      ` : ''}

      <div class="section-label" style="margin-top:6px"><span>车组专家赠礼（${run.crew.length}/5 已招募）</span></div>
      ${CREW_CATALOG.map((def) => {
        const hired = run.crew.find((c) => c.id === def.id);
        return `
          <div class="list-card crew-row ${!hired ? 'off' : ''}">
            <img class="crew-avatar" src="${def.portrait}" alt="${def.name}" />
            <div class="list-card-info">
              <div class="list-card-title">
                <span>${def.name}</span>
                <span class="pick-tag">${def.role}</span>
                ${hired ? `<span class="pick-tag" style="color:var(--amber-hi)">好感 ${hired.bond}</span>` : '<span class="pick-tag">未招募</span>'}
              </div>
              <div class="list-card-desc">${def.bio}</div>
            </div>
            ${hired ? `<button class="small-action-btn" data-crew-gift="${def.id}" ${hired.giftedDay === run.day ? 'disabled' : ''}>${hired.giftedDay === run.day ? '已赠' : def.giftText}</button>` : ''}
          </div>
        `;
      }).join('')}
    `;
  } else if (socialSubTab === 'factions') {
    content = `
      <div class="section-label"><span>四大势力声望</span><span>30 信赖 · 60 崇拜</span></div>
      <div class="radio-feed" style="margin-bottom:2px">声望贯穿故事链，影响商店折扣，并决定能否解锁隐藏结局。</div>
      ${WASTELAND_FACTIONS.map((fac) => {
        const val = run.rep?.[fac.id] || 0;
        // 刻度条：-50 到 100，标出 30（信赖）与 60（崇拜）两道门槛
        const toPct = (v) => Math.max(0, Math.min(100, ((v + 50) / 150) * 100));
        const rankLabel = val >= 60 ? '崇拜' : val >= 30 ? '信赖' : val >= 0 ? '中立' : '敌对';
        const perkText = (t) => String(t || '').replace(/^声望\s*[≥>=]+\s*\d+\s*[:：]\s*/, '');
        return `
          <div class="rep-card ${val < 0 ? 'hostile' : ''}" style="--fc:${fac.color}">
            <div class="rep-head">
              <span class="rep-name">${icon(fac.icon, 13)} ${fac.name}</span>
              <span class="rep-val">${rankLabel}<b>${val}</b></span>
            </div>
            <div class="rep-bar-bg"><div class="rep-bar-fill" style="width:${toPct(val).toFixed(1)}%"></div><i style="left:${toPct(30).toFixed(1)}%"></i><i style="left:${toPct(60).toFixed(1)}%"></i></div>
            <div class="rep-perk ${val >= 30 ? 'on' : ''}"><b>30</b><span>${perkText(fac.perk30)}</span></div>
            <div class="rep-perk ${val >= 60 ? 'on' : ''}"><b>60</b><span>${perkText(fac.perk60)}</span></div>
          </div>
        `;
      }).join('')}
    `;
  } else if (socialSubTab === 'crew') {
    content = `
      <div class="section-label"><span>本局车组专家（${run.crew.length}/5）</span><span>好感越高属性加成越强</span></div>
      ${CREW_CATALOG.map((def) => {
        const hired = run.crew.find((c) => c.id === def.id);
        return `
          <div class="list-card crew-row ${!hired ? 'off' : ''}">
            <img class="crew-avatar" src="${def.portrait}" alt="${def.name}" />
            <div class="list-card-info">
              <div class="list-card-title">
                <span>${def.name}</span>
                <span class="pick-tag">${def.role}</span>
                ${hired ? `<span class="pick-tag" style="color:var(--amber-hi)">好感 ${hired.bond}/100</span>` : '<span class="pick-tag">未招募</span>'}
              </div>
              <div class="list-card-desc">${def.bio}</div>
              ${hired ? `
                <div style="display:flex;gap:5px;margin-top:6px">
                  <button class="small-action-btn ice" data-crew-talk="${def.id}">车内叙话</button>
                  <button class="small-action-btn" data-crew-gift="${def.id}" ${hired.giftedDay === run.day ? 'disabled' : ''}>${hired.giftedDay === run.day ? '今日已赠' : def.giftText}</button>
                </div>
              ` : ''}
            </div>
          </div>
        `;
      }).join('')}
    `;
  } else if (socialSubTab === 'rank') {
    const g = getBoard(rankBoardId, meta);
    const b = g.board;
    const rowHtml = (r) => `
      <div class="rank-row ${r.isMe ? 'me' : ''}">
        <span class="rank-no">${r.rank}</span>
        <span class="rank-name">${r.isMe ? `你${meta.activeTitle ? ` · ${meta.activeTitle}` : ''}` : r.name}</span>
        <span class="rank-car">${r.car || ''}</span>
        <span class="rank-score">${b.fmt(r.score)}</span>
      </div>`;
    const weeklyNote = b.id === 'weekly' ? `本周异变「${weeklyMutator(weekIndex(Date.now())).name}」，开局时勾选「参加本周挑战」才计分；下周一按名次发称号和空投钥匙。` : '';
    content = `
      <div class="section-label"><span>锚点排行榜 · 短波频道里所有带着黑匣子回来的人</span></div>
      <div class="rank-tabs">
        ${BOARDS.map((x) => `<button class="rank-tab ${x.id === rankBoardId ? 'active' : ''}" data-rank-board="${x.id}">${x.name}</button>`).join('')}
      </div>
      <div class="list-card rank-me">
        <div class="list-card-info">
          <div class="list-card-title">${g.me ? `你在「${b.name}」排第 ${g.me.rank} 名` : `你还没上「${b.name}」`} <span class="pick-tag">共 ${g.total.toLocaleString()} 人</span></div>
          <div class="list-card-desc">${b.desc}。${g.me ? `你的成绩：${b.fmt(g.me.score)}。` : ''}${weeklyNote}</div>
        </div>
      </div>
      <div class="rank-list">
        ${g.rows.map(rowHtml).join('')}
        ${g.near.length ? `<div class="rank-gap">⋯</div>${g.near.map(rowHtml).join('')}` : ''}
      </div>
      ${(meta.titles || []).length ? `<div class="section-label" style="margin-top:6px"><span>已获得的称号（点选佩戴）</span></div>
      <div class="rank-tabs">${meta.titles.map((t) => `<button class="rank-tab ${t === meta.activeTitle ? 'active' : ''}" data-wear-title="${t}">${t}</button>`).join('')}</div>` : ''}

      <div class="section-label" style="margin-top:6px"><span>废土里程战令（按历史最远 ${meta.bestKm}km 免费领奖）</span></div>
      ${MILEAGE_PASS.map((tier) => {
        const claimed = meta.claimedPassKm.includes(tier.km);
        const ready = meta.bestKm >= tier.km && !claimed;
        return `
          <div class="list-card">
            <div class="list-card-info">
              <div class="list-card-title">${tier.label} <span class="pick-tag">${tier.rewardText}</span></div>
            </div>
            <button class="small-action-btn" data-claim-pass="${tier.km}" ${!ready ? 'disabled' : ''}>
              ${claimed ? '已领' : ready ? '领取' : `${meta.bestKm}/${tier.km}`}
            </button>
          </div>
        `;
      }).join('')}

      <div class="section-label" style="margin-top:4px"><span>钢铁战力榜 · 异步镜像挑战（我方战力 ${stats.combatPower}）</span></div>
      ${LEADERBOARD_NPCS.map((npc, idx) => {
        const beaten = meta.defeatedLeaderboardIds.includes(npc.id);
        const pct = getWinChancePreview(run, meta, npc.power, 'human');
        return `
          <div class="list-card">
            <div class="list-card-info">
              <div class="list-card-title">
                <span style="color:var(--amber-hi);font-family:var(--font-mono)">#${idx + 1}</span>
                <span>${npc.name}</span>
                <span class="pick-tag">战力 ${npc.power}</span>
              </div>
              <div class="list-card-desc">${npc.car}（${npc.trailers}节）｜胜算 ${pct}%｜首胜奖空投钥匙+黄金${npc.lootGold}</div>
            </div>
            <button class="small-action-btn ${beaten ? 'ice' : ''}" data-chal-npc="${npc.id}" ${run.phase !== 'highway' ? 'disabled' : ''}>
              ${beaten ? '再战' : '挑战 8L油'}
            </button>
          </div>
        `;
      }).join('')}
    `;
  } else {
    content = `
      <div class="section-label"><span>恩怨簿（${run.grudges.length} 笔）</span><span>第 8 天后可雷达锁定清算</span></div>
      ${run.grudges.length > 0 ? run.grudges.map((g, idx) => `
        <div class="list-card">
          <div class="list-card-info">
            <div class="list-card-title" style="color:${g.cleared ? '#9be0b6' : '#f3938d'}">${g.name} <span class="pick-tag">${g.cleared ? '已清算' : `敌战力 ${g.power || 40}`}</span></div>
            <div class="list-card-desc">${g.note}</div>
          </div>
          <button class="small-action-btn" data-settle-g="${idx}" ${g.cleared || run.phase !== 'highway' ? 'disabled' : ''}>
            ${g.cleared ? '已了断' : '雷达清算'}
          </button>
        </div>
      `).join('') : '<div class="list-card"><div class="list-card-desc">前七天遇到前任林薇薇、极品大伯、富二代周豪、地库敞篷哥后将自动记入恩怨簿。</div></div>'}
    `;
  }

  elTerminal.innerHTML = `
    <div class="sub-tabs">
      <button class="sub-tab-btn ${socialSubTab === 'chronicle' ? 'active' : ''}" data-s-tab="chronicle">${icon('book', 11)} 编年史</button>
      <button class="sub-tab-btn ${socialSubTab === 'npc' ? 'active' : ''}" data-s-tab="npc">${icon('crew', 11)} NPC聊天</button>
      <button class="sub-tab-btn ${socialSubTab === 'factions' ? 'active' : ''}" data-s-tab="factions">${icon('crown', 11)} 势力</button>
      <button class="sub-tab-btn ${socialSubTab === 'rank' ? 'active' : ''}" data-s-tab="rank">${icon('trophy', 11)} 榜单</button>
      <button class="sub-tab-btn ${socialSubTab === 'grudge' ? 'active' : ''}" data-s-tab="grudge">${icon('crosshair', 11)} 恩怨</button>
    </div>
    ${content}
  `;

  const btnSocChat = document.getElementById('btnOpenGlobalChat');
  if (btnSocChat) btnSocChat.onclick = () => { SFX.click(); openGlobalChatModal(); };
  elTerminal.querySelectorAll('[data-s-tab]').forEach((b) => {
    b.onclick = () => { SFX.click(); socialSubTab = b.dataset.sTab; elTerminal.scrollTop = 0; renderTerminalTab(); };
  });
  elTerminal.querySelectorAll('[data-rank-board]').forEach((b) => {
    b.onclick = () => { SFX.click(); rankBoardId = b.dataset.rankBoard; renderTerminalTab(); };
  });
  elTerminal.querySelectorAll('[data-wear-title]').forEach((b) => {
    b.onclick = () => { SFX.click(); meta.activeTitle = b.dataset.wearTitle; persistState(); renderTerminalTab(); };
  });
  elTerminal.querySelectorAll('[data-pick-npc]').forEach((b) => {
    b.onclick = () => { SFX.click(); activeNpcId = b.dataset.pickNpc; renderTerminalTab(); };
  });
  elTerminal.querySelectorAll('[data-npc-topic]').forEach((b) => {
    b.onclick = () => {
      const res = chooseNpcTopic(run, meta, activeNpcId, b.dataset.npcTopic);
      if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
      SFX.crateOpen('blue'); haptic('light'); showToast(res.text); persistState(); render();
    };
  });
  const doSendNpc = (txt) => {
    const res = sendNpcChatMessage(run, meta, activeNpcId, txt);
    if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
    SFX.click(); haptic('light');
    if (res.bonusMsg) showToast(res.bonusMsg);
    persistState(); render();
    const box = document.getElementById('npcChatHistory');
    if (box) box.scrollTop = box.scrollHeight;
  };
  const npcInp = document.getElementById('inputNpcChat');
  const npcBtn = document.getElementById('btnSendNpcChat');
  if (npcBtn && npcInp) {
    npcBtn.onclick = () => doSendNpc(npcInp.value);
    npcInp.onkeydown = (e) => { if (e.key === 'Enter') doSendNpc(npcInp.value); };
  }
  elTerminal.querySelectorAll('[data-quick-nchat]').forEach((b) => {
    b.onclick = () => doSendNpc(b.dataset.quickNchat);
  });
  elTerminal.querySelectorAll('[data-crew-talk]').forEach((b) => {
    b.onclick = () => {
      const res = talkToCrew(run, meta, b.dataset.crewTalk);
      if (res.ok) { SFX.click(); showToast(res.text); persistState(); render(); }
    };
  });
  elTerminal.querySelectorAll('[data-crew-gift]').forEach((b) => {
    b.onclick = () => {
      const res = giftCrew(run, meta, b.dataset.crewGift);
      if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
      SFX.crateOpen('gold'); showToast(res.msg); persistState(); render();
    };
  });
  elTerminal.querySelectorAll('[data-claim-pass]').forEach((b) => {
    b.onclick = () => {
      const res = claimMileagePass(meta, Number(b.dataset.claimPass));
      if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
      SFX.crateOpen('gold'); showToast(res.msg); persistState(); render();
    };
  });
  elTerminal.querySelectorAll('[data-chal-npc]').forEach((b) => {
    b.onclick = () => {
      const res = challengeLeaderboardNpc(run, meta, b.dataset.chalNpc);
      if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
      SFX.engine(); showToast(res.won ? '异步车队挑战胜利！战利品已入账' : '挑战受挫，已撤回公路'); persistState(); render();
    };
  });
  elTerminal.querySelectorAll('[data-settle-g]').forEach((b) => {
    b.onclick = () => {
      const res = settleGrudge(run, meta, Number(b.dataset.settleG));
      if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
      SFX.crateOpen('gold'); showToast(res.msg); persistState(); render();
    };
  });
}

// ==========================================
// Tab 4：军用空投箱 & 绝密黑盒（双轨变现）
// ==========================================
// 物资抽卡页：顶上一排切换六个箱子（老的空投箱 / 黑盒 + 四个用物资券抽的新物资箱）
function renderGachaPanel() {
  const keyCount = { supply: meta.supplyKeys || 0, blackbox: meta.blackboxKeys || 0 };
  const poolTabs = `<div class="pool-tabs">${[['supply', '军用空投箱'], ['blackbox', '绝密黑盒'], ...Object.values(SUPPLY_POOLS).map((p) => [p.id, p.name])]
    .map(([id, n]) => `<button class="rank-tab ${activeGachaPool === id ? 'active' : ''}" data-pool="${id}">${n}${id in keyCount ? `<em class="pool-keys">${keyCount[id]}</em>` : ''}</button>`).join('')}</div>`;
  const bindPools = () => elTerminal.querySelectorAll('[data-pool]').forEach((b) => {
    b.onclick = () => { SFX.click(); activeGachaPool = b.dataset.pool; renderGachaPanel(); };
  });
  if (SUPPLY_POOLS[activeGachaPool]) {
    const draw = (results) => {
      elTerminal.innerHTML = poolTabs + encUI().renderSupplyGacha(activeGachaPool, results);
      bindPools();
      encUI().bindSupplyGacha(activeGachaPool, draw);
    };
    draw(null);
    return;
  }
  renderGachaPanelClassic();
  elTerminal.insertAdjacentHTML('afterbegin', poolTabs);
  bindPools();
}

// 开箱结果：按稀有度着色的清单行（与物资箱结果同一套样式）
function gachaDropsHtml(drops) {
  if (!drops || !drops.length) return '';
  return `<div class="supply-results">${drops.map((d) => {
    const rm = RARITY_META[d.rarity] || RARITY_META.blue;
    return `<div class="supply-res" style="--rar:${rm.color}"><strong>${rm.label} · ${d.name}${d.isNew ? '<em class="drop-new">新获得</em>' : ''}</strong><span>${d.detail || ''}</span></div>`;
  }).join('')}</div>`;
}

function renderGachaPanelClassic() {
  const pool = GACHA_POOLS[activeGachaPool];
  const isBB = activeGachaPool === 'blackbox';
  const keys = isBB ? meta.blackboxKeys : meta.supplyKeys;
  const goldPityLeft = pool.hardPityGold - (isBB ? meta.pity.blackboxGold : meta.pity.supplyGold);
  const mode = getMonetizationMode();
  const crateImg = isBB ? SCENE_ASSETS.crateBlackbox : SCENE_ASSETS.crateMilitary;

  elTerminal.innerHTML = `
    <div class="crate-stage">
      <div class="event-speaker">${pool.subtitle}</div>
      <img id="crateArt" class="crate-art-img" src="${crateImg}" alt="${pool.name}" />
      <div class="supply-ticket">
        ${isBB ? '黑盒钥匙' : '空投钥匙'} <strong>${keys}</strong> 把 · 距保底${isBB ? '红/金品' : '金品'}还差 <strong>${Math.max(1, goldPityLeft)}</strong> 抽
      </div>
      <div class="start-actions">
        <button id="btnRoll1" class="btn-secondary" style="flex:1" ${keys < 1 ? 'disabled' : ''}>开启 1 次 · 1 把</button>
        <button id="btnRoll5" class="btn-ignite" style="flex:1" ${keys < 5 ? 'disabled' : ''}>${icon('bolt', 14)} 五连开启 · 5 把</button>
      </div>
      <div>
        <button id="btnToggleRates" class="mini-btn">${icon('blackbox', 11)} 概率与保底公示</button>
      </div>
      ${showRateTable ? `
        <div class="rate-table">
          <strong>${pool.name} 公开掉率：</strong><br/>
          ${pool.rates.map((r) => `• ${r.label}：${r.pctText}`).join('<br/>')}<br/>
          <strong>硬保底：</strong>每 ${pool.softPityPurple} 抽必出史诗紫品及以上；每 ${pool.hardPityGold} 抽必出顶级金/红品。重复蓝图自动转碎片升星（满 5 星全属性 +72%）。
        </div>
      ` : ''}
      ${gachaDropsHtml(lastGachaDrops)}
    </div>

    ${mode === MONETIZATION_MODES.IAA ? `
      <div class="section-label" style="margin-top:2px"><span>激励补给</span><span>自愿观看</span></div>
      <div class="action-grid">
        <button class="act-btn ad-btn" id="btnAdSupplyKey">
          <span class="act-title">${icon('play', 12)} 领空投钥匙 ×2</span>
          <span class="act-sub">激励视频 · 立刻撬车厢蓝图</span>
        </button>
        <button class="act-btn ad-btn" id="btnAdBBKey">
          <span class="act-title">${icon('play', 12)} 领绝密黑盒 ×1</span>
          <span class="act-sub">激励视频 · 抽神话金手指</span>
        </button>
      </div>
    ` : `
      <div class="section-label" style="margin-top:2px"><span>补给商店（演示）</span><span>USD</span></div>
      <div class="list-card">
        <div class="list-card-info">
          <div class="list-card-title" style="color:var(--violet)">${icon('crown', 13)} 免广告特权月卡</div>
          <div class="list-card-desc">全部激励视频免看直领 + 立刻送空投钥匙 ×5、绝密黑盒 ×1</div>
        </div>
        <button class="small-action-btn" id="btnBuyMonthCard" ${hasMonthCard() ? 'disabled' : ''}>${hasMonthCard() ? '已生效' : '$3.99'}</button>
      </div>
      <div class="list-card">
        <div class="list-card-info">
          <div class="list-card-title" style="color:var(--amber-hi)">${icon('bolt', 13)} 新手破冰首充包</div>
          <div class="list-card-desc">空投钥匙 ×5 + 黑盒 ×2 + 开局资金立赠 ¥50,000</div>
        </div>
        <button class="small-action-btn" id="btnBuyFirst" ${meta.firstTopupClaimed ? 'disabled' : ''}>${meta.firstTopupClaimed ? '已购' : '$0.99'}</button>
      </div>
      <div class="list-card">
        <div class="list-card-info">
          <div class="list-card-title" style="color:var(--ice-hi)">${icon('crate', 13)} 军用空投十连补给箱</div>
          <div class="list-card-desc">军用空投钥匙 ×10 + 绝密黑盒 ×2</div>
        </div>
        <button class="small-action-btn" id="btnBuyTen">$4.99</button>
      </div>
    `}
  `;

  document.getElementById('btnToggleRates').onclick = () => { SFX.click(); showRateTable = !showRateTable; render(); };

  const doRoll = (n) => {
    const res = rollGacha(meta, activeGachaPool, n);
    if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
    lastGachaDrops = res.results;
    const best = res.results.find((r) => r.rarity === 'red' || r.rarity === 'gold')?.rarity || 'purple';
    SFX.crateOpen(best);
    haptic(best === 'red' || best === 'gold' ? 'heavy' : 'medium');
    persistState();
    render();
    const art = document.getElementById('crateArt');
    if (art) art.classList.add('shake');
  };
  document.getElementById('btnRoll1').onclick = () => doRoll(1);
  document.getElementById('btnRoll5').onclick = () => doRoll(5);

  if (mode === MONETIZATION_MODES.IAA) {
    document.getElementById('btnAdSupplyKey').onclick = () => triggerReward('领取军用空投钥匙 ×2', () => { meta.supplyKeys += 2; });
    document.getElementById('btnAdBBKey').onclick = () => triggerReward('领取绝密黑盒钥匙 ×1', () => { meta.blackboxKeys += 1; });
  } else {
    const mc = document.getElementById('btnBuyMonthCard');
    if (mc && !hasMonthCard()) {
      mc.onclick = () => { activateMonthCard(); meta.supplyKeys += 5; meta.blackboxKeys += 1; SFX.crateOpen('gold'); showToast('已开通免广告月卡，钥匙已到账'); persistState(); render(); };
    }
    const bf = document.getElementById('btnBuyFirst');
    if (bf && !meta.firstTopupClaimed) {
      bf.onclick = () => { meta.firstTopupClaimed = true; meta.supplyKeys += 5; meta.blackboxKeys += 2; meta.vaultCash += 50000; SFX.crateOpen('gold'); showToast('首充礼包与开局资金 ¥50,000 已到账'); persistState(); render(); };
    }
    document.getElementById('btnBuyTen').onclick = () => { meta.supplyKeys += 10; meta.blackboxKeys += 2; SFX.crateOpen('red'); showToast('十连补给箱钥匙已到账'); persistState(); render(); };
  }
}

// ==========================================
// Tab 5：行车黑匣子（开局资金 / 成就结局 / 怪物图鉴 / 情报日志）
// ==========================================
// 四季日历：从第 8 天起按季节分段，每季列出属于它的天灾，并标出玩家现在走到哪一天
const CHECK_NAMES = { heater: '柴暖', tires: '雪地胎', armor: '防爆装甲', cool: '隔热冷却', emp: '电磁防护' };
function renderSeasonCalendarHtml() {
  const today = run.day || 1;
  const lastDisasterDay = DISASTER_TIMELINE.reduce((mx, d) => Math.max(mx, d.day), 0);
  const horizon = Math.max(lastDisasterDay, today) + 1;
  // 依次排出各季的起止天
  const segs = [{ id: 'prep', name: '灾变前夜 · 筹备期', short: '筹备', color: '#c9a36b', from: 1, to: SEASON_START_DAY - 1,
    desc: '断电之前的最后七天。囤物资、改车、换车，都要在这七天里做完。', tip: '柴暖、口粮、柴油三样缺一不可。' }];
  let day = SEASON_START_DAY;
  let guard = 0;
  while (day <= horizon && guard++ < 40) {
    const so = seasonOfDay(day, 'highway');
    const def = seasonDef(so.id);
    segs.push({ id: so.id, name: so.name, short: so.short, color: so.color, from: day, to: day + so.len - 1, desc: def.desc, tip: def.tip, year: so.year });
    day += so.len;
  }
  const nextDisaster = DISASTER_TIMELINE.find((d) => d.day > today);
  return `
    <div class="season-cal">
      ${segs.map((sg) => {
        const isNow = today >= sg.from && today <= sg.to;
        const isPast = today > sg.to;
        const len = sg.to - sg.from + 1;
        const evs = DISASTER_TIMELINE.filter((d) => d.day >= sg.from && d.day <= sg.to);
        const yearTag = sg.year > 0 ? `第 ${sg.year + 1} 年 · ` : '';
        return `
          <div class="sc-season ${isNow ? 'now' : ''} ${isPast ? 'past' : ''}" style="--sc:${sg.color}">
            <div class="sc-head">
              <span class="sc-name">${sg.name}</span>
              <span class="sc-days">${yearTag}第 ${sg.from}–${sg.to} 天 · ${len} 天</span>
              ${isNow ? `<span class="sc-now">今天 · 本季第 ${today - sg.from + 1} 天</span>` : ''}
            </div>
            ${isNow ? `<div class="sc-track" style="--step:${(100 / len).toFixed(3)}%"><i style="width:${((today - sg.from + 1) / len * 100).toFixed(1)}%"></i><b style="left:${((today - sg.from + 0.5) / len * 100).toFixed(1)}%"></b></div>` : ''}
            <div class="sc-desc">${sg.desc}</div>
            ${sg.tip ? `<div class="sc-tip">${sg.tip}</div>` : ''}
            ${evs.length ? `<div class="sc-events">${evs.map((d) => `
              <div class="sc-ev ${today >= d.day ? 'done' : ''} ${nextDisaster && nextDisaster.day === d.day ? 'next' : ''}">
                <span class="sc-ev-day">第 ${d.day} 天</span>
                <span class="sc-ev-name">${d.name}${d.check && CHECK_NAMES[d.check] ? `<em class="sc-ev-check">考验 · ${CHECK_NAMES[d.check]}</em>` : ''}</span>
                <span class="sc-ev-temp ${d.outsideTemp > 30 ? 'hot' : ''}">${d.outsideTemp > 0 ? '+' : ''}${d.outsideTemp}℃</span>
                <span class="sc-ev-desc">${d.desc}</span>
              </div>`).join('')}</div>` : (sg.id === 'prep' ? '' : '<div class="sc-empty">本季暂无记载的大型天灾。</div>')}
          </div>`;
      }).join('')}
    </div>
  `;
}

function renderBlackboxPanel() {
  let content = '';
  if (bbSubTab === 'vault') {
    content = `
      <div class="list-card" style="border-color:rgba(229, 162, 62,0.55);background:rgba(229, 162, 62,0.08)">
        <div class="list-card-info">
          <div class="list-card-title" style="color:#f5c773">已存开局资金：¥${(meta.vaultCash || 0).toLocaleString()} ｜ 托管信托：¥${(run.pendingVaultDeposit || 0).toLocaleString()}</div>
          <div class="list-card-desc">成长点：${meta.reincarnationPts || 0} ｜ 黄金 ${run.goldLoot || 0}（每块结算 ¥2,800+）｜ 晶核 ${run.bioCrystals || 0} ｜ 芯片 ${run.techChips || 0}</div>
        </div>
      </div>
      <div class="section-label"><span>局外成长天赋（6项）</span><span>永久生效</span></div>
      ${HEIRLOOM_UPGRADES.map((hl) => {
        const cur = meta.heirlooms[hl.id] || 0;
        const cost = heirloomCost(hl, cur);
        const maxed = cur >= hl.maxLv;
        return `
          <div class="list-card">
            <div class="list-card-info">
              <div class="list-card-title">${hl.name} <span class="pick-tag">Lv.${cur}/${hl.maxLv}</span></div>
              <div class="list-card-desc">${hl.desc}</div>
            </div>
            <button class="small-action-btn" data-bb-hl="${hl.id}" ${maxed || (meta.reincarnationPts || 0) < cost ? 'disabled' : ''}>
              ${maxed ? '已满' : `${cost}点升`}
            </button>
          </div>
        `;
      }).join('')}
    `;
  } else if (bbSubTab === 'tech') {
    const branchNames = { chassis: '重工底盘系', trade: '商贸外交系', tactics: '末日战术系' };
    content = `
      <div class="list-card" style="border-color:rgba(121, 196, 242,0.55);background:rgba(121, 196, 242,0.08)">
        <div class="list-card-info">
          <div class="list-card-title" style="color:#b4defa">蓝图积分：${meta.blueprintPts || 0} ｜ 最高已通灾变：${(meta.bestAscensionCleared ?? -1) >= 0 ? `灾变 ${meta.bestAscensionCleared} 级` : '尚未首通'}</div>
          <div class="list-card-desc">12 项永久蓝图科技，越往上一级越贵。全部练满后开启「车魂精通」，之后每一局开的里程都会变成精通经验，没有上限。</div>
        </div>
      </div>
      ${(() => {
        const maxed = isTechTreeMaxed(meta);
        const lv = meta.masteryLv || 0;
        const need = masteryXpNeed(lv);
        const xp = meta.masteryXp || 0;
        return `
          <div class="list-card mastery-card ${maxed ? '' : 'locked'}">
            <div class="list-card-info">
              <div class="list-card-title">车魂精通 ${lv} 级 <span class="pick-tag">战力与车甲上限 +${Math.round(MASTERY_PER_LEVEL * lv * 1000) / 10}%</span></div>
              <div class="list-card-desc">${maxed ? `下一级还差 ${need - xp} 经验（每开 8 公里约 1 点，灾变越高攒得越快；多出来的蓝图积分也会折成经验）` : '十二项科技全部练满后开启'}</div>
              ${maxed ? `<div class="mastery-bar"><div style="width:${Math.min(100, Math.round((xp / need) * 100))}%"></div></div>` : ''}
            </div>
          </div>`;
      })()}
      ${['chassis', 'trade', 'tactics'].map((br) => `
        <div class="section-label" style="margin-top:3px"><span>${branchNames[br]}</span><span>永久生效</span></div>
        ${TECH_TREE.filter((t) => t.branch === br).map((node) => {
          const cur = getTechLevel(meta, node.id);
          const cost = techCost(node, cur);
          const maxed = cur >= node.maxLv;
          return `
            <div class="list-card">
              <div class="list-card-info">
                <div class="list-card-title">${node.name} <span class="pick-tag">Lv.${cur}/${node.maxLv}</span></div>
                <div class="list-card-desc">${node.desc}</div>
              </div>
              <button class="small-action-btn" data-bb-tc="${node.id}" ${maxed || (meta.blueprintPts || 0) < cost ? 'disabled' : ''}>
                ${maxed ? '已满' : `${cost}分升`}
              </button>
            </div>
          `;
        }).join('')}
      `).join('')}
    `;
  } else if (bbSubTab === 'codex') {
    content = `
      <div class="section-label"><span>结局图鉴（已解锁 ${meta.unlockedEndings.length}/${ENDINGS_CATALOG.length}）</span></div>
      ${ENDINGS_CATALOG.map((e) => {
        const got = meta.unlockedEndings.includes(e.id);
        return `
          <div class="list-card" style="${!got ? 'opacity:0.5' : 'border-color:rgba(229, 162, 62,0.45)'}">
            <div class="list-card-info">
              <div class="list-card-title">${got ? e.title : '未解锁结局'} <span class="pick-tag">${e.tier}级</span></div>
            </div>
            <span class="pick-tag" style="${got ? 'background:rgba(92, 191, 134,0.18);color:#9be0b6' : ''}">${got ? '已达成' : '待探索'}</span>
          </div>
        `;
      }).join('')}

      <div class="section-label" style="margin-top:4px"><span>成就殿堂（已点亮 ${meta.unlockedAchievements.length}/${ACHIEVEMENTS.length}）</span></div>
      ${ACHIEVEMENTS.map((a) => {
        const got = meta.unlockedAchievements.includes(a.id);
        return `
          <div class="list-card" style="${!got ? 'opacity:0.55' : 'border-color:rgba(121, 196, 242,0.45)'}">
            <div class="list-card-info">
              <div class="list-card-title">${a.name}</div>
              <div class="list-card-desc">${a.desc}</div>
            </div>
            <span class="pick-tag" style="${got ? 'background:rgba(92, 191, 134,0.18);color:#9be0b6' : ''}">${got ? '已领奖' : '未达成'}</span>
          </div>
        `;
      }).join('')}
    `;
  } else if (bbSubTab === 'bestiary') {
    content = `
      <div class="section-label"><span>四大谱系怪物图鉴（已击杀收录 ${meta.discoveredMonsters.length}/${MONSTER_CATALOG.length} · 累计击杀 ${meta.totalMonsterKills || 0}）</span></div>
      ${Object.values(MONSTER_FACTIONS).map((fac) => `
        <div class="list-card" style="border-color:${fac.color}55">
          <div class="list-card-info">
            <div class="list-card-title" style="color:${fac.color}">${icon(fac.icon, 13)} ${fac.name}</div>
            <div class="list-card-desc">核心弱点：${fac.weaknessText}</div>
          </div>
        </div>
      `).join('')}
      <div class="section-label" style="margin-top:4px"><span>具名怪物档案（16种）</span></div>
      ${MONSTER_CATALOG.map((m) => {
        const seen = meta.discoveredMonsters.includes(m.id);
        const fac = MONSTER_FACTIONS[m.faction];
        const mastery = getMonsterMasteryBonus(meta, m.id);
        return `
          <div class="list-card" style="${!seen ? 'opacity:0.55' : `border-color:${fac.color}66`}">
            <img class="list-thumb" src="${m.banner}" alt="${m.name}" />
            <div class="list-card-info">
              <div class="list-card-title">
                <span>${m.name}</span>
                <span class="faction-badge" style="color:${fac.color};background:${fac.bg}">${fac.name}</span>
                <span class="pick-tag">第${m.zone}战区 · 战力${m.power}</span>
              </div>
              <div class="list-card-desc">${m.trait}${mastery.kills > 0 ? ` ｜ 累计击杀 ${mastery.kills} 次${mastery.bonus > 0 ? `（${mastery.label}）` : ''}` : ''}</div>
            </div>
            <span class="pick-tag" style="${seen ? 'background:rgba(92, 191, 134,0.18);color:#9be0b6' : ''}">${seen ? (mastery.level >= 2 ? '大师' : mastery.level >= 1 ? '精通' : '已录') : '未录'}</span>
          </div>
        `;
      }).join('')}
    `;
  } else {
    content = `
      <div class="section-label"><span>本局 6 大连贯故事链追踪（历史通关 ${meta.completedArcs?.length || 0}/6）</span></div>
      ${STORY_ARCS_META.map((arc) => {
        const cur = run.arcProgress?.[arc.id] || 0;
        const done = cur >= arc.stages;
        return `
          <div class="arc-progress-card ${done ? 'done' : ''}">
            <div class="list-card-title" style="justify-content:space-between">
              <span style="color:${done ? '#9be0b6' : '#f5c773'}">${arc.name}</span>
              <span class="pick-tag">${done ? '已完结' : `进度 ${cur}/${arc.stages}`}</span>
            </div>
            <div class="list-card-desc">${arc.desc}</div>
          </div>
        `;
      }).join('')}
      <div class="section-label" style="margin-top:4px"><span>情报密钥（${meta.intel.length} 条）</span></div>
      <div class="radio-feed">${meta.intel.length > 0
          ? meta.intel.map((code) => {
              if (code === 'bunker_0714') return '• 战备防空洞门禁密码：【0714】（下一局路过零伤直开）';
              if (code === 'auction_scam') return '• 黑市情报：二楼黑衣男是托儿，抬价坑杀必胜';
              if (code === 'tower_9901') return '• 血雾气象实验塔密钥：【9901】（解锁 S+ 真结局铁证）';
              return `• ${code}`;
            }).join('\n')
          : '暂未收录隐藏密钥。公路上留意「荒野路碑」、去「黑匣典当行」或培养沈秋好感即可解锁。'}</div>
      <div class="section-label"><span>四季日历 · 天灾时间表</span><span>今天 第 ${run.day} 天</span></div>
      ${renderSeasonCalendarHtml()}
      <div class="section-label"><span>最近行车电台记录</span></div>
      <div class="radio-feed">${run.logs.slice(0, 14).join('\n')}</div>
    `;
  }

  elTerminal.innerHTML = `
    <div class="sub-tabs">
      <button class="sub-tab-btn ${bbSubTab === 'vault' ? 'active' : ''}" data-bb-tab="vault">${icon('vault', 11)} 开局资金</button>
      <button class="sub-tab-btn ${bbSubTab === 'tech' ? 'active' : ''}" data-bb-tab="tech">${icon('chip', 11)} 科技</button>
      <button class="sub-tab-btn ${bbSubTab === 'codex' ? 'active' : ''}" data-bb-tab="codex">${icon('star', 11)} 成就</button>
      <button class="sub-tab-btn ${bbSubTab === 'bestiary' ? 'active' : ''}" data-bb-tab="bestiary">${icon('book', 11)} 怪物</button>
      <button class="sub-tab-btn ${bbSubTab === 'intel' ? 'active' : ''}" data-bb-tab="intel">${icon('blackbox', 11)} 剧情</button>
    </div>
    ${content}
  `;

  elTerminal.querySelectorAll('[data-bb-tab]').forEach((b) => {
    b.onclick = () => { SFX.click(); bbSubTab = b.dataset.bbTab; renderTerminalTab(); };
  });
  elTerminal.querySelectorAll('[data-bb-hl]').forEach((b) => {
    b.onclick = () => {
      const res = upgradeHeirloom(meta, b.dataset.bbHl);
      if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
      SFX.crateOpen('gold'); showToast(res.msg); persistState(); render();
    };
  });
  elTerminal.querySelectorAll('[data-bb-tc]').forEach((b) => {
    b.onclick = () => {
      const res = upgradeTechNode(meta, b.dataset.bbTc);
      if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
      SFX.crateOpen('gold'); showToast(res.msg); persistState(); render();
    };
  });
}

// ==========================================
// 底部五键物理拨片 Tab（纯 SVG 无 Emoji）
// ==========================================
function renderBottomTabs() {
  const totalKeys = meta.supplyKeys + meta.blackboxKeys;
  const claimablePass = MILEAGE_PASS.filter((t) => meta.bestKm >= t.km && !meta.claimedPassKm.includes(t.km)).length;
  const evoSt = getEvolutionStatus(run, meta);
  const t3St = getT3Status(run, meta);
  const trainDot = evoSt.canEvolve ? '2' : t3St.canUnlock ? String(t3St.level + 1) : '';

  const hasBountyReady = (run.bounties || []).some((b) => {
    const def = RUN_BOUNTIES_DEF.find((d) => d.id === b.id);
    return def && !b.claimed && (b.progress || 0) >= def.target;
  });
  const termDot = run.activeCombat ? '战'
    : (run.pendingRelicChoices?.length > 0) ? '选'
    : run.pendingEvent ? '!'
    : hasBountyReady ? '奖' : '';

  const tabs = [
    { id: 'terminal', ico: run.phase === 'prep' ? 'shop' : 'radar', label: run.phase === 'prep' ? '城里' : '公路', dot: termDot },
    { id: 'train',    ico: 'wrench',   label: '座驾', dot: trainDot },
    { id: 'hero',     ico: 'human',    label: '角色', dot: '' },
    { id: 'gacha',    ico: 'crate',    label: '补给', dot: (totalKeys + (meta.tickets || 0)) > 0 ? String(totalKeys + (meta.tickets || 0)) : '' },
    { id: 'social',   ico: 'trophy',   label: '频道', dot: claimablePass > 0 ? String(claimablePass) : '' },
  ];
  if (!document.body.classList.contains('world-main')) {
    Object.assign(tabs[0], { label: run.phase === 'prep' ? '超市车行' : '公路商猎' }); tabs[1].label = '进化改装'; tabs[2].label = '人物背包'; tabs[3].label = '物资抽卡'; tabs[4].label = '势力榜单';
    tabs.push({ id: 'blackbox', ico: 'blackbox', label: '黑匣科技', dot: '' });
  }

  elTabs.innerHTML = tabs.map((t) => `
    <button class="tab-btn ${activeTab === t.id ? 'active' : ''}" data-tab="${t.id}">
      ${icon(t.ico, 16)}
      <span>${t.label}</span>
      ${t.dot ? `<span class="tab-dot">${t.dot}</span>` : ''}
    </button>
  `).join('');

  elTabs.querySelectorAll('[data-tab]').forEach((b) => {
    b.onclick = () => {
      if (activeJourney && b.dataset.tab !== 'terminal') {
        showToast('车辆正在高速行驶中！请先抵达前方站点或点「直接冲抵」');
        return;
      }
      SFX.click(); activeTab = b.dataset.tab; render();
    };
  });
}

// ==========================================
// 终局 / 重来清算弹窗
// ==========================================
function renderEndingModal() {
  const e = run.ending;
  if (!e) return;
  elModal.classList.remove('hidden');
  elModal.innerHTML = `
    <div class="modal-box" style="text-align:center">
      <div class="sheet-handle"></div>
      <div class="event-speaker">${e.victory ? '抵达赤道方舟 · 新纪元' : '黑匣子回传 · 资产清算'}</div>
      <div class="grade-badge">${e.grade} 级评定</div>
      <h3 class="modal-title">${e.title}</h3>
      <p class="event-text" style="text-align:left">${e.desc}</p>
      ${Array.isArray(e.epilogue) && e.epilogue.length ? `<div class="ending-epilogue">${e.epilogue.map((t) => `<p>${t}</p>`).join('')}</div>` : ''}
      ${(() => {
        // 战绩清单：只输出有内容的行，避免空行和换行符撑开行距
        const asc = run.ascension || 0;
        const grit = !e.victory ? gritStacksFor(meta, asc) : 0;
        const rankTxt = myRanks(meta).filter((x) => x.rank).map((x) => `${x.name}第 ${x.rank} 名`).join('，') || '还没上榜';
        const row = (label, val, cls = '') => `<div class="end-row"><span>${label}</span><b class="${cls}">${val}</b></div>`;
        const titles = [e.legacyTitle, ...(e.newTitles || [])].filter(Boolean);
        const loot = [
          `成长点 +${e.rewardReincarnationPts || 0}`,
          `蓝图点 +${e.rewardBlueprintPts || 0}`,
          `空投 +${e.rewardSupplyKeys || 0}`,
          e.rewardBlackboxKeys > 0 ? `黑盒 +${e.rewardBlackboxKeys}` : '',
          e.rewardTickets ? `物资券 +${e.rewardTickets}` : '',
        ].filter(Boolean).join(' · ');
        const runRows = [
          row('本局战绩', `灾变 ${asc} 级 · 第 ${run.day} 天 · ${run.km}km`),
          row('猎杀怪物', `${run.monsterKills || 0} 只`),
          row('锚点排行', rankTxt),
          e.masteryUps ? row('车魂精通', `${e.masteryLv} 级 <small>（+${e.masteryUps}）</small>`, 'ice') : '',
          titles.length ? row('获得称号', titles.join('、'), 'gold') : '',
        ].filter(Boolean).join('');
        const gainRows = [
          e.trustSettled > 0 ? row('托管信托回传', `+¥${e.trustSettled.toLocaleString()}`, 'ice') : '',
          row('开局继承金', `+¥${(e.rewardInheritanceCash || 0).toLocaleString()} <small>开局资金共 ¥${(meta.vaultCash || 0).toLocaleString()}</small>`, 'gold'),
          row('钻石', `+${e.rewardDiamonds || 0}`, 'ice'),
          row('其他', `${loot}${e.doubled ? ' <small>已翻倍</small>' : ''}`),
        ].filter(Boolean).join('');
        const notes = [
          e.unlockedNextAsc ? `<div class="end-note"><strong>新难度解锁：灾变 ${e.newMaxAsc} 级</strong></div>` : '',
          grit ? `<div class="end-note">逆境加成：下一局再挑战灾变 ${asc} 级，战力和车甲上限 +${Math.round(grit * GRIT_PER_STACK * 100)}%（过关后清零）</div>` : '',
        ].filter(Boolean).join('');
        return `
          <div class="end-sec"><div class="end-sec-label">本局战绩</div>${runRows}${notes}</div>
          <div class="end-sec"><div class="end-sec-label">带回下一局</div>${gainRows}</div>`;
      })()}
      <div class="option-list">
        ${e.canEnterEndless ? `
          <button id="btnEnterEndless" class="act-btn end-btn endless">
            <span class="act-title">${icon('flame', 13)} 冲破赤道巨门 · 开启无尽极夜远征</span>
            <span class="act-sub">满甲补油继续向深渊环带推进，累积蓝图积分与里程纪录</span>
          </button>
        ` : ''}
        ${!e.victory && !run.reviveUsed ? `
          <button id="btnRevive" class="act-btn ad-btn end-btn">
            <span class="act-title">${hasMonthCard() ? `${icon('crown', 13)} 月卡免看` : `${icon('play', 12)} 激励续命`} · 启动备用核电池原地复活</span>
            <span class="act-sub">每局限 1 次，恢复 65% 车甲与 28L 应急柴油</span>
          </button>
        ` : ''}
        ${!e.doubled ? `
          <button id="btnDoubleReward" class="act-btn ad-btn end-btn">
            <span class="act-title">${hasMonthCard() ? `${icon('crown', 13)} 月卡免看` : `${icon('play', 12)} 激励翻倍`} · 继承金 + 成长点 + 钥匙全部 ×2</span>
          </button>
        ` : ''}
        <button id="btnReincarnate" class="btn-ignite">${icon('bolt', 15)} 带着资金与黑匣子回到七天前</button>
      </div>
    </div>
  `;

  const endlessBtn = document.getElementById('btnEnterEndless');
  if (endlessBtn) {
    endlessBtn.onclick = () => {
      const res = enterEndlessMode(run, meta);
      if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
      SFX.crateOpen('red');
      haptic('heavy');
      elModal.classList.add('hidden');
      showToast('已冲破赤道巨门，正式进入无尽极夜深渊远征！');
      persistState();
      render();
    };
  }
  const revBtn = document.getElementById('btnRevive');
  if (revBtn) {
    revBtn.onclick = () => triggerReward('紧急启动备用核电池原地复活', () => { reviveRun(run, meta); elModal.classList.add('hidden'); });
  }
  const dblBtn = document.getElementById('btnDoubleReward');
  if (dblBtn) {
    dblBtn.onclick = () => triggerReward('开局继承金、成长点与空投钥匙全部翻倍', () => doubleEndingRewards(run, meta));
  }
  document.getElementById('btnReincarnate').onclick = () => {
    SFX.engine();
    cancelDrivingJourney();
    elModal.classList.add('hidden');
    run = null;
    removeKey(ACTIVE_RUN_KEY);
    savedActiveRun = null;
    renderer.setState(null, meta);
    saveJson(META_KEY, meta);
    render();
  };
}

render();
